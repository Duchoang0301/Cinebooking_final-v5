from datetime import datetime
from backend.repositories.booking_repository import BookingRepository
from backend.repositories.user_repository import UserRepository
from backend.services.seat_rule_service import (
    calculate_seat_price,
    calculate_promo_discount,
    validate_no_orphan_seats,
)

ACTIVE_PROMO_BOOKING_STATUSES = {"PENDING", "HOLDING", "PAID"}


class BookingService:
    def __init__(self, repo=None, user_repo=None):
        self.repo = repo or BookingRepository()
        self.user_repo = user_repo or UserRepository()

    def get_seat_map(self, showtime_id: int):
        return self.repo.get_seat_map_by_showtime(showtime_id)

    def _has_used_promo_before(self, user_id: int, promo_id: int) -> bool:
        if not hasattr(self.repo, "get_user_booking_history"):
            return False
        history = self.repo.get_user_booking_history(user_id) or []
        for booking in history:
            status = str(booking.get("status", "")).upper()
            if status not in ACTIVE_PROMO_BOOKING_STATUSES:
                continue
            booking_promo_id = booking.get("promo_code_id")
            if booking_promo_id is not None and int(booking_promo_id) == int(promo_id):
                return True
        return False

    def hold_seats(
        self,
        user_id: int,
        showtime_id: int,
        seat_ids: list[int],
        combos: list[dict] = None,
        discount_code: str = None,
    ):
        if not seat_ids:
            raise ValueError("Vui long chon it nhat 1 ghe")
        if len(seat_ids) != len(set(seat_ids)):
            raise ValueError("Danh sach ghe chon bi trung lap")

        user = self.user_repo.get_by_id(user_id)
        if not user:
            raise ValueError("Tai khoan khong ton tai")
        if user.get("hold_blocked_until") and user["hold_blocked_until"] > datetime.now():
            raise ValueError("Tai khoan tam khoa giu ghe 15 phut do giam ghe qua han nhieu lan")

        active_holds = self.repo.count_active_holds_by_user(user_id)
        if active_holds + len(seat_ids) > 4:
            raise ValueError("Moi tai khoan chi duoc giu toi da 4 ghe cung luc")

        showtime = self.repo.get_showtime_by_id(showtime_id)
        if not showtime or showtime.get("status") == "CANCELLED":
            raise ValueError("Suat chieu khong ton tai hoac da bi huy")

        all_seats = self.repo.get_seat_map_by_showtime(showtime_id)
        seat_lookup = {s["id"]: s for s in all_seats}
        for sid in seat_ids:
            if sid not in seat_lookup:
                raise ValueError("Co ghe khong hop le trong suat chieu")
            if seat_lookup[sid]["status"] != "AVAILABLE":
                raise ValueError("Ghe da co nguoi dat hoac dang duoc giu cho")

        validate_no_orphan_seats(all_seats, seat_ids)

        seat_prices = {}
        ticket_subtotal = 0.0
        for sid in seat_ids:
            price = calculate_seat_price(float(showtime["base_price"]), seat_lookup[sid]["seat_type"])
            seat_prices[sid] = price
            ticket_subtotal += price

        combo_items = []
        combo_subtotal = 0.0
        if combos:
            valid_combos = {c["id"]: c for c in self.repo.get_combos_by_ids([c["combo_id"] for c in combos])}
            for item in combos:
                qty = int(item.get("quantity", 0))
                if qty <= 0:
                    continue
                c_info = valid_combos.get(item["combo_id"])
                if not c_info:
                    raise ValueError("Combo khong ton tai hoac da ngung ban")
                unit_price = float(c_info["price"])
                combo_subtotal += unit_price * qty
                combo_items.append({"combo_id": c_info["id"], "quantity": qty, "unit_price": unit_price})

        subtotal = ticket_subtotal + combo_subtotal
        promo_id = None
        discount_amount = 0.0
        promo_id = None
        discount_amount = 0.0
        if discount_code:
            promo = self.repo.get_promo_by_code(discount_code.strip().upper())
            if not promo:
                raise ValueError("Ma giam gia khong hop le hoac da het luot su dung")

            if hasattr(self.repo, "count_promo_usage_by_user"):
                used_count = int(self.repo.count_promo_usage_by_user(user_id, promo["id"]))
            elif hasattr(self.repo, "get_user_booking_history"):
                history = self.repo.get_user_booking_history(user_id) or []
                used_count = sum(
                    1
                    for b in history
                    if str(b.get("status", "")).upper() in {"PENDING", "HOLDING", "PAID"}
                    and b.get("promo_code_id") is not None
                    and int(b.get("promo_code_id")) == int(promo["id"])
                )
            else:
                used_count = 0

            max_uses_per_user = int(promo.get("max_uses_per_user") or 1)
            if used_count >= max_uses_per_user:
                raise ValueError("Ban da su dung het luot uu dai cho tai khoan nay")

            discount_amount = calculate_promo_discount(subtotal, promo)
            promo_id = promo["id"]

        total_amount = max(0.0, subtotal - discount_amount)

        created = self.repo.create_booking_with_lock(
            user_id=user_id,
            showtime_id=showtime_id,
            seat_ids=seat_ids,
            promo_code_id=promo_id,
            subtotal_amount=subtotal,
            discount_amount=discount_amount,
            total_amount=total_amount,
            seat_prices=seat_prices,
            combo_items=combo_items,
        )
        return {
            "booking_id": created["booking_id"],
            "status": "PENDING",
            "subtotal_amount": subtotal,
            "discount_amount": discount_amount,
            "total_amount": total_amount,
            "seat_count": len(seat_ids),
        }

    def process_payment(self, booking_id: int, payment_method: str = "QR_BANKING", simulate_fail: bool = False):
        return self.repo.confirm_payment(booking_id, payment_method, simulate_fail)

    def get_my_bookings(self, user_id: int):
        return self.repo.get_user_booking_history(user_id)