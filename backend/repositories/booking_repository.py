import uuid
import mysql.connector
from backend.database import get_db_connection

class BookingRepository:
    def _release_expired_holds(self, cursor, showtime_id: int = None):
        filter_sql = "AND ss.showtime_id = %s" if showtime_id else ""
        params = (showtime_id,) if showtime_id else ()

        cursor.execute(f"""
            UPDATE users u
            JOIN (
                SELECT DISTINCT held_by_user_id AS uid
                FROM showtime_seats ss
                WHERE ss.status = 'HOLDING' AND ss.hold_expires_at < NOW() AND ss.held_by_user_id IS NOT NULL {filter_sql}
            ) exp ON u.id = exp.uid
            SET u.expired_hold_streak = u.expired_hold_streak + 1,
                u.hold_blocked_until = CASE
                    WHEN u.expired_hold_streak + 1 >= 3 THEN DATE_ADD(NOW(), INTERVAL 15 MINUTE)
                    ELSE u.hold_blocked_until
                END
        """, params)

        cursor.execute(f"""
            UPDATE showtime_seats ss
            SET ss.status = 'AVAILABLE', ss.held_by_user_id = NULL, ss.hold_expires_at = NULL
            WHERE ss.status = 'HOLDING' AND ss.hold_expires_at < NOW() {filter_sql}
        """, params)

        if showtime_id:
            cursor.execute("""
                UPDATE bookings
                SET status = 'CANCELLED'
                WHERE showtime_id = %s AND status = 'PENDING' AND hold_expires_at < NOW()
            """, (showtime_id,))
        else:
            cursor.execute("""
                UPDATE bookings
                SET status = 'CANCELLED'
                WHERE status = 'PENDING' AND hold_expires_at < NOW()
            """)

    def get_showtime_by_id(self, showtime_id: int):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute("""
                SELECT st.*, m.title AS movie_title, r.name AS room_name, c.name AS cinema_name
                FROM showtimes st
                JOIN movies m ON st.movie_id = m.id
                JOIN rooms r ON st.room_id = r.id
                JOIN cinemas c ON r.cinema_id = c.id
                WHERE st.id = %s
            """, (showtime_id,))
            return cursor.fetchone()
        finally:
            cursor.close()
            conn.close()

    def get_seat_map_by_showtime(self, showtime_id: int):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            self._release_expired_holds(cursor, showtime_id)
            conn.commit()
            cursor.execute("""
                SELECT s.id, s.seat_row, s.seat_number, s.seat_type,
                       ss.status, ss.held_by_user_id, ss.hold_expires_at
                FROM showtime_seats ss
                JOIN seats s ON ss.seat_id = s.id
                WHERE ss.showtime_id = %s
                ORDER BY s.seat_row ASC, s.seat_number ASC
            """, (showtime_id,))
            return cursor.fetchall()
        finally:
            cursor.close()
            conn.close()

    def get_promo_by_code(self, code: str):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute("""
                SELECT * FROM promo_codes
                WHERE code = %s AND is_active = TRUE AND expires_at >= NOW() AND used_count < max_uses
            """, (code,))
            return cursor.fetchone()
        finally:
            cursor.close()
            conn.close()

    def get_combos_by_ids(self, combo_ids: list[int]):
        if not combo_ids:
            return []
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            placeholders = ",".join(["%s"] * len(combo_ids))
            cursor.execute(f"SELECT * FROM combos WHERE id IN ({placeholders}) AND is_available = TRUE", tuple(combo_ids))
            return cursor.fetchall()
        finally:
            cursor.close()
            conn.close()

    def count_active_holds_by_user(self, user_id: int):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            self._release_expired_holds(cursor)
            conn.commit()
            cursor.execute(
                "SELECT COUNT(*) AS cnt FROM showtime_seats WHERE held_by_user_id = %s AND status = 'HOLDING'",
                (user_id,)
            )
            return cursor.fetchone()["cnt"]
        finally:
            cursor.close()
            conn.close()

    def create_booking_with_lock(
        self,
        user_id: int,
        showtime_id: int,
        seat_ids: list[int],
        promo_code_id: int,
        subtotal_amount: float,
        discount_amount: float,
        total_amount: float,
        seat_prices: dict,
        combo_items: list[dict]
    ):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            conn.start_transaction()
            self._release_expired_holds(cursor, showtime_id)

            placeholders = ",".join(["%s"] * len(seat_ids))
            cursor.execute(
                f"SELECT id, seat_id, status FROM showtime_seats WHERE showtime_id = %s AND seat_id IN ({placeholders}) FOR UPDATE",
                (showtime_id, *seat_ids)
            )
            locked_rows = cursor.fetchall()
            if len(locked_rows) != len(seat_ids):
                conn.rollback()
                raise ValueError("Co ghe khong thuoc suat chieu nay")

            for row in locked_rows:
                if row["status"] != "AVAILABLE":
                    conn.rollback()
                    raise ValueError("Ghe da co nguoi dat hoac dang duoc giu cho")

            cursor.execute("""
                UPDATE showtime_seats
                SET status = 'HOLDING', held_by_user_id = %s, hold_expires_at = DATE_ADD(NOW(), INTERVAL 10 MINUTE)
                WHERE showtime_id = %s AND seat_id IN ({})
            """.format(placeholders), (user_id, showtime_id, *seat_ids))

            cursor.execute("""
                INSERT INTO bookings (user_id, showtime_id, promo_code_id, subtotal_amount, discount_amount, total_amount, status, hold_expires_at)
                VALUES (%s, %s, %s, %s, %s, %s, 'PENDING', DATE_ADD(NOW(), INTERVAL 10 MINUTE))
            """, (user_id, showtime_id, promo_code_id, subtotal_amount, discount_amount, total_amount))
            booking_id = cursor.lastrowid

            for item in combo_items:
                cursor.execute("""
                    INSERT INTO booking_combos (booking_id, combo_id, quantity, unit_price)
                    VALUES (%s, %s, %s, %s)
                """, (booking_id, item["combo_id"], item["quantity"], item["unit_price"]))

            conn.commit()
            return {"booking_id": booking_id, "seat_prices": seat_prices}
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    def confirm_payment(self, booking_id: int, payment_method: str = "QR_BANKING", simulate_fail: bool = False):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            conn.start_transaction()
            cursor.execute("SELECT * FROM bookings WHERE id = %s FOR UPDATE", (booking_id,))
            booking = cursor.fetchone()
            if not booking:
                conn.rollback()
                raise ValueError("Khong tim thay don dat ve")

            tx_ref = f"TX-{booking_id}-{uuid.uuid4().hex[:8].upper()}"

            if simulate_fail:
                cursor.execute("UPDATE bookings SET status = 'FAILED' WHERE id = %s", (booking_id,))
                cursor.execute("""
                    UPDATE showtime_seats
                    SET status = 'AVAILABLE', held_by_user_id = NULL, hold_expires_at = NULL
                    WHERE showtime_id = %s AND held_by_user_id = %s AND status = 'HOLDING'
                """, (booking["showtime_id"], booking["user_id"]))
                cursor.execute("""
                    INSERT INTO payments (booking_id, user_id, amount, payment_method, transaction_ref, status, note)
                    VALUES (%s, %s, %s, %s, %s, 'FAILED', 'Giao dich loi - da giai phong ghe')
                """, (booking_id, booking["user_id"], booking["total_amount"], payment_method, tx_ref))
                conn.commit()
                return {"booking_id": booking_id, "status": "FAILED", "transaction_ref": tx_ref, "message": "Giao dich loi: da giai phong ghe"}

            cursor.execute("""
                UPDATE bookings
                SET status = 'PAID'
                WHERE id = %s AND status = 'PENDING' AND hold_expires_at >= NOW()
            """, (booking_id,))
            if cursor.rowcount == 0:
                conn.rollback()
                raise ValueError("Don dat ve da het han giu cho hoac da thanh toan")

            cursor.execute("""
                SELECT ss.seat_id, s.seat_type, st.base_price
                FROM showtime_seats ss
                JOIN seats s ON ss.seat_id = s.id
                JOIN showtimes st ON ss.showtime_id = st.id
                WHERE ss.showtime_id = %s AND ss.held_by_user_id = %s AND ss.status = 'HOLDING'
                FOR UPDATE
            """, (booking["showtime_id"], booking["user_id"]))
            held_seats = cursor.fetchall()

            cursor.execute("""
                UPDATE showtime_seats
                SET status = 'BOOKED', hold_expires_at = NULL
                WHERE showtime_id = %s AND held_by_user_id = %s AND status = 'HOLDING'
            """, (booking["showtime_id"], booking["user_id"]))

            created_tickets = []
            for hs in held_seats:
                surcharge = 25000 if hs["seat_type"] == "VIP" else (60000 if hs["seat_type"] == "COUPLE" else 0)
                price = float(hs["base_price"]) + surcharge
                t_code = f"CB-{booking_id}-{hs['seat_id']}-{uuid.uuid4().hex[:6].upper()}"
                qr_payload = f"CINEBOOKING|TICKET:{t_code}|SHOWTIME:{booking['showtime_id']}|SEAT:{hs['seat_id']}"
                cursor.execute("""
                    INSERT INTO tickets (booking_id, showtime_id, seat_id, ticket_code, qr_payload, price, checkin_status)
                    VALUES (%s, %s, %s, %s, %s, %s, 'UNUSED')
                """, (booking_id, booking["showtime_id"], hs["seat_id"], t_code, qr_payload, price))
                created_tickets.append({"ticket_code": t_code, "qr_payload": qr_payload, "seat_id": hs["seat_id"], "price": price})

            if booking["promo_code_id"]:
                cursor.execute("UPDATE promo_codes SET used_count = used_count + 1 WHERE id = %s", (booking["promo_code_id"],))

            cursor.execute("UPDATE users SET expired_hold_streak = 0 WHERE id = %s", (booking["user_id"],))
            cursor.execute("""
                INSERT INTO payments (booking_id, user_id, amount, payment_method, transaction_ref, status, note)
                VALUES (%s, %s, %s, %s, %s, 'SUCCESS', 'Thanh toan ve thanh cong')
            """, (booking_id, booking["user_id"], booking["total_amount"], payment_method, tx_ref))

            conn.commit()
            return {"booking_id": booking_id, "status": "PAID", "transaction_ref": tx_ref, "tickets": created_tickets}
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    def verify_and_checkin_ticket(self, ticket_code: str):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            conn.start_transaction()
            cursor.execute("""
                SELECT t.*, b.status AS booking_status, s.seat_row, s.seat_number,
                       m.title AS movie_title, st.start_time
                FROM tickets t
                JOIN bookings b ON t.booking_id = b.id
                JOIN seats s ON t.seat_id = s.id
                JOIN showtimes st ON t.showtime_id = st.id
                JOIN movies m ON st.movie_id = m.id
                WHERE t.ticket_code = %s FOR UPDATE
            """, (ticket_code,))
            ticket = cursor.fetchone()
            if not ticket:
                conn.rollback()
                raise ValueError("Ma ve QR khong ton tai")
            if ticket["booking_status"] != "PAID" or ticket["checkin_status"] == "VOID":
                conn.rollback()
                raise ValueError("Ve khong hop le hoac da bi huy")
            if ticket["checkin_status"] == "CHECKED_IN":
                conn.rollback()
                raise ValueError(f"Canh bao: Ve da duoc soat vao cua luc {ticket['checked_in_at']}")

            cursor.execute(
                "UPDATE tickets SET checkin_status = 'CHECKED_IN', checked_in_at = NOW() WHERE id = %s",
                (ticket["id"],)
            )
            conn.commit()
            return {
                "ticket_code": ticket["ticket_code"],
                "movie_title": ticket["movie_title"],
                "seat": f"{ticket['seat_row']}{ticket['seat_number']}",
                "status": "CHECKED_IN"
            }
        finally:
            cursor.close()
            conn.close()

    def emergency_cancel_showtime(self, showtime_id: int, reason: str):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            conn.start_transaction()
            cursor.execute("SELECT * FROM showtimes WHERE id = %s FOR UPDATE", (showtime_id,))
            showtime = cursor.fetchone()
            if not showtime:
                conn.rollback()
                raise ValueError("Khong tim thay suat chieu")
            if showtime["status"] == "CANCELLED":
                conn.rollback()
                raise ValueError("Suat chieu nay da bi huy truoc do")

            cursor.execute("UPDATE showtimes SET status = 'CANCELLED' WHERE id = %s", (showtime_id,))
            cursor.execute("SELECT * FROM bookings WHERE showtime_id = %s AND status IN ('PAID', 'PENDING') FOR UPDATE", (showtime_id,))
            affected_bookings = cursor.fetchall()

            refunded_count = 0
            for b in affected_bookings:
                if b["status"] == "PAID":
                    cursor.execute("UPDATE bookings SET status = 'REFUNDED' WHERE id = %s", (b["id"],))
                    ref_code = f"REF-{b['id']}-{uuid.uuid4().hex[:8].upper()}"
                    cursor.execute("""
                        INSERT INTO payments (booking_id, user_id, amount, payment_method, transaction_ref, status, note)
                        VALUES (%s, %s, %s, 'SYSTEM_REFUND', %s, 'REFUNDED', %s)
                    """, (b["id"], b["user_id"], b["total_amount"], ref_code, f"Hoan tien huy suat: {reason}"))
                    refunded_count += 1
                else:
                    cursor.execute("UPDATE bookings SET status = 'CANCELLED' WHERE id = %s", (b["id"],))

            cursor.execute("UPDATE tickets SET checkin_status = 'VOID' WHERE showtime_id = %s", (showtime_id,))
            cursor.execute("UPDATE showtime_seats SET status = 'AVAILABLE', held_by_user_id = NULL, hold_expires_at = NULL WHERE showtime_id = %s", (showtime_id,))
            conn.commit()
            return {"showtime_id": showtime_id, "cancelled_bookings": len(affected_bookings), "refunded_bookings": refunded_count}
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    def get_user_booking_history(self, user_id: int):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute("""
                SELECT b.id AS booking_id, b.status, b.total_amount, b.created_at,
                       m.title AS movie_title, st.start_time, r.name AS room_name, c.name AS cinema_name
                FROM bookings b
                JOIN showtimes st ON b.showtime_id = st.id
                JOIN movies m ON st.movie_id = m.id
                JOIN rooms r ON st.room_id = r.id
                JOIN cinemas c ON r.cinema_id = c.id
                WHERE b.user_id = %s
                ORDER BY b.created_at DESC
            """, (user_id,))
            bookings = cursor.fetchall()
            for b in bookings:
                cursor.execute("""
                    SELECT t.ticket_code, t.qr_payload, t.checkin_status, s.seat_row, s.seat_number, s.seat_type
                    FROM tickets t
                    JOIN seats s ON t.seat_id = s.id
                    WHERE t.booking_id = %s
                """, (b["booking_id"],))
                b["tickets"] = cursor.fetchall()
            return bookings
        finally:
            cursor.close()
            conn.close()

    def get_revenue_report(self):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute("""
                SELECT m.id, m.title,
                       COALESCE(b_agg.total_orders, 0) AS total_orders,
                       COALESCE(t_agg.tickets_sold, 0) AS tickets_sold,
                       COALESCE(b_agg.revenue, 0) AS revenue
                FROM movies m
                LEFT JOIN (
                    SELECT st.movie_id, COUNT(b.id) AS total_orders, SUM(b.total_amount) AS revenue
                    FROM showtimes st
                    JOIN bookings b ON b.showtime_id = st.id AND b.status = 'PAID'
                    GROUP BY st.movie_id
                ) b_agg ON b_agg.movie_id = m.id
                LEFT JOIN (
                    SELECT st.movie_id, COUNT(t.id) AS tickets_sold
                    FROM showtimes st
                    JOIN bookings b ON b.showtime_id = st.id AND b.status = 'PAID'
                    JOIN tickets t ON t.booking_id = b.id
                    GROUP BY st.movie_id
                ) t_agg ON t_agg.movie_id = m.id
                ORDER BY revenue DESC
            """)
            return cursor.fetchall()
        finally:
            cursor.close()
            conn.close()
    def count_promo_usage_by_user(self, user_id: int, promo_code_id: int) -> int:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            query = """
                SELECT COUNT(*) AS cnt
                FROM bookings
                WHERE user_id = %s
                  AND promo_code_id = %s
                  AND status IN ('PENDING', 'HOLDING', 'PAID')
            """
            cursor.execute(query, (user_id, promo_code_id))
            row = cursor.fetchone()
            return int(row["cnt"] if row else 0)
        finally:
            cursor.close()
            conn.close()
