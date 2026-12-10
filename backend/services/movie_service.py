from datetime import datetime, timedelta
from backend.repositories.cinema_movie_repository import CinemaMovieRepository

class MovieService:
    def __init__(self, repo=None):
        self.repo = repo or CinemaMovieRepository()

    def list_cinemas_and_rooms(self):
        return self.repo.get_all_cinemas_and_rooms()

    def list_movies(self, genre: str = None):
        return self.repo.get_all_movies(genre)

    def add_movie(self, data: dict):
        if data["duration_minutes"] <= 0:
            raise ValueError("Thoi luong phim phai lon hon 0")
        movie_id = self.repo.create_movie(
            data["title"],
            data["genre"],
            data["duration_minutes"],
            data["release_date"],
            data.get("poster_url", ""),
            data.get("description", "")
        )
        return {"id": movie_id, **data}

    def list_showtimes(self, movie_id: int, cinema_id: int = None):
        return self.repo.get_showtimes_by_movie(movie_id, cinema_id)

    def _parse_dt(self, value) -> datetime:
        if isinstance(value, datetime):
            return value
        return datetime.fromisoformat(str(value).replace("T", " "))

    def add_showtime(self, data: dict):
        if data["base_price"] <= 0:
            raise ValueError("Gia ve co ban phai lon hon 0")

        movie = self.repo.get_movie_by_id(data["movie_id"])
        if not movie:
            raise ValueError("Khong tim thay phim")

        buffer_minutes = int(data.get("cleaning_buffer_minutes", 15))
        new_start = self._parse_dt(data["start_time"])
        new_end = new_start + timedelta(minutes=int(movie["duration_minutes"]))
        new_end_buffered = new_end + timedelta(minutes=buffer_minutes)

        existing_list = self.repo.get_room_showtimes_around(data["room_id"])
        for st in existing_list:
            ex_start = self._parse_dt(st["start_time"])
            ex_end = self._parse_dt(st["end_time"]) + timedelta(minutes=int(st.get("cleaning_buffer_minutes", 15)))
            if new_start < ex_end and new_end_buffered > ex_start:
                raise ValueError(f"Trung lich hoac vi pham khoang dem don phong {buffer_minutes} phut")

        start_str = new_start.strftime("%Y-%m-%d %H:%M:%S")
        end_str = new_end.strftime("%Y-%m-%d %H:%M:%S")
        showtime_id = self.repo.create_showtime_with_seats(
            data["movie_id"], data["room_id"], start_str, end_str, buffer_minutes, data["base_price"]
        )
        return {"id": showtime_id, "start_time": start_str, "end_time": end_str, **data}

    def list_combos_and_promos(self):
        return self.repo.get_combos_and_promos()
    def edit_movie(self, movie_id: int, data: dict):
        if data["duration_minutes"] <= 0:
            raise ValueError("Thoi luong phim phai lon hon 0")
        movie = self.repo.get_movie_by_id(movie_id)
        if not movie:
            raise ValueError("Khong tim thay phim")
        updated = self.repo.update_movie(
            movie_id,
            data["title"],
            data["genre"],
            data["duration_minutes"],
            data["release_date"],
            data.get("poster_url", ""),
            data.get("description", "")
        )
        if not updated:
            raise ValueError("Khong cap nhat duoc phim")
        return {"id": movie_id, **data}
