import mysql.connector
from backend.database import get_db_connection

class UserRepository:
    def get_by_email(self, email: str):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
            return cursor.fetchone()
        finally:
            cursor.close()
            conn.close()

    def get_by_id(self, user_id: int):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                "SELECT id, full_name, email, role, expired_hold_streak, hold_blocked_until, created_at FROM users WHERE id = %s",
                (user_id,)
            )
            return cursor.fetchone()
        finally:
            cursor.close()
            conn.close()

    def create_user(self, full_name: str, email: str, password_hash: str, role: str = "MEMBER"):
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO users (full_name, email, password_hash, role) VALUES (%s, %s, %s, %s)",
                (full_name, email, password_hash, role)
            )
            conn.commit()
            return cursor.lastrowid
        except mysql.connector.IntegrityError:
            conn.rollback()
            raise ValueError("Email da duoc su dung")
        finally:
            cursor.close()
            conn.close()
