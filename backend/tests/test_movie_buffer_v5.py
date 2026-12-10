import pytest
import pytest
MovieService = pytest.importorskip("backend.services.movie_service").MovieService

class FakeCinemaMovieRepo:
    def get_movie_by_id(self, movie_id: int):
        return {"id": movie_id, "duration_minutes": 120}

    def get_room_showtimes_around(self, room_id: int):
        return [{"id": 1, "start_time": "2026-12-20 19:00:00", "end_time": "2026-12-20 21:00:00", "cleaning_buffer_minutes": 15}]

    def create_showtime_with_seats(self, *args):
        return 99

def test_reject_showtime_violating_cleaning_buffer():
    service = MovieService(repo=FakeCinemaMovieRepo())
    with pytest.raises(ValueError, match="khoang dem don phong"):
        service.add_showtime({"movie_id": 1, "room_id": 1, "start_time": "2026-12-20 21:10:00", "base_price": 80000})

def test_accept_showtime_after_cleaning_buffer():
    service = MovieService(repo=FakeCinemaMovieRepo())
    res = service.add_showtime({"movie_id": 1, "room_id": 1, "start_time": "2026-12-20 21:15:00", "base_price": 80000})
    assert res["id"] == 99
