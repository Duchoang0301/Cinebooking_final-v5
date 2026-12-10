import mysql.connector
from backend.database import get_db_connection

class CinemaMovieRepository:
    def get_all_cinemas_and_rooms(self):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute("""
                SELECT r.id AS room_id, r.name AS room_name, r.total_seats,
                       c.id AS cinema_id, c.name AS cinema_name, c.city, c.address
                FROM rooms r
                JOIN cinemas c ON r.cinema_id = c.id
                ORDER BY c.id ASC, r.id ASC
            """)
            return cursor.fetchall()
        finally:
            cursor.close()
            conn.close()

    def get_all_movies(self, genre: str = None):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            if genre:
                cursor.execute("SELECT * FROM movies WHERE genre = %s ORDER BY id ASC", (genre,))
            else:
                cursor.execute("SELECT * FROM movies ORDER BY id ASC")
            return cursor.fetchall()
        finally:
            cursor.close()
            conn.close()

    def get_movie_by_id(self, movie_id: int):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute("SELECT * FROM movies WHERE id = %s", (movie_id,))
            return cursor.fetchone()
        finally:
            cursor.close()
            conn.close()

    def create_movie(self, title: str, genre: str, duration_minutes: int, release_date: str, poster_url: str, description: str):
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("""
                INSERT INTO movies (title, genre, duration_minutes, release_date, poster_url, description)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (title, genre, duration_minutes, release_date, poster_url, description))
            conn.commit()
            return cursor.lastrowid
        finally:
            cursor.close()
            conn.close()

    def get_showtimes_by_movie(self, movie_id: int, cinema_id: int = None):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            query = """
                SELECT s.id, s.movie_id, s.room_id, r.name AS room_name,
                       c.id AS cinema_id, c.name AS cinema_name,
                       s.start_time, s.end_time, s.cleaning_buffer_minutes, s.base_price, s.status
                FROM showtimes s
                JOIN rooms r ON s.room_id = r.id
                JOIN cinemas c ON r.cinema_id = c.id
                WHERE s.movie_id = %s AND s.status = 'SCHEDULED'
            """
            params = [movie_id]
            if cinema_id:
                query += " AND c.id = %s"
                params.append(cinema_id)
            query += " ORDER BY s.start_time ASC"
            cursor.execute(query, tuple(params))
            return cursor.fetchall()
        finally:
            cursor.close()
            conn.close()

    def get_room_showtimes_around(self, room_id: int):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute("""
                SELECT id, start_time, end_time, cleaning_buffer_minutes
                FROM showtimes
                WHERE room_id = %s AND status = 'SCHEDULED'
            """, (room_id,))
            return cursor.fetchall()
        finally:
            cursor.close()
            conn.close()

    def create_showtime_with_seats(self, movie_id: int, room_id: int, start_time: str, end_time: str, buffer_minutes: int, base_price: float):
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            conn.start_transaction()
            cursor.execute("""
                INSERT INTO showtimes (movie_id, room_id, start_time, end_time, cleaning_buffer_minutes, base_price, status)
                VALUES (%s, %s, %s, %s, %s, %s, 'SCHEDULED')
            """, (movie_id, room_id, start_time, end_time, buffer_minutes, base_price))
            showtime_id = cursor.lastrowid

            cursor.execute("""
                INSERT INTO showtime_seats (showtime_id, seat_id, status)
                SELECT %s, id, 'AVAILABLE' FROM seats WHERE room_id = %s AND is_active = TRUE
            """, (showtime_id, room_id))
            conn.commit()
            return showtime_id
        except mysql.connector.IntegrityError:
            conn.rollback()
            raise ValueError("Phim hoac phong chieu khong ton tai")
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    def get_combos_and_promos(self):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute("SELECT * FROM combos WHERE is_available = TRUE ORDER BY id ASC")
            combos = cursor.fetchall()
            cursor.execute("SELECT * FROM promo_codes WHERE is_active = TRUE AND expires_at >= NOW() AND used_count < max_uses")
            promos = cursor.fetchall()
            return {"combos": combos, "promo_codes": promos}
        finally:
            cursor.close()
            conn.close()
            
    def update_movie(self, movie_id: int, title: str, genre: str, duration_minutes: int, release_date: str, poster_url: str, description: str):
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            query = """
                UPDATE movies
                SET title = %s, genre = %s, duration_minutes = %s, release_date = %s, poster_url = %s, description = %s
                WHERE id = %s
            """
            cursor.execute(query, (title, genre, duration_minutes, release_date, poster_url, description, movie_id))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            cursor.close()
            conn.close()
