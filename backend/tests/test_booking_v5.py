import pytest
from backend.services.booking_service import BookingService


class _DummyUserRepo:
    def get_by_id(self, user_id: int):
        return {"id": user_id, "hold_blocked_until": None}


class _BaseDummyBookingRepo:
    def __init__(self, history=None, promos=None):
        self.history = list(history) if history else []
        self.promos = dict(promos) if promos else {}
        self.created_calls = []

    def count_active_holds_by_user(self, user_id: int) -> int:
        return 0

    def get_showtime_by_id(self, showtime_id: int):
        return {"id": showtime_id, "status": "ACTIVE", "base_price": 100000}

    def get_seat_map_by_showtime(self, showtime_id: int):
        return [
            {"id": 1, "seat_row": "A", "seat_number": 1, "seat_type": "STANDARD", "status": "AVAILABLE"},
            {"id": 2, "seat_row": "A", "seat_number": 2, "seat_type": "STANDARD", "status": "AVAILABLE"},
            {"id": 3, "seat_row": "A", "seat_number": 3, "seat_type": "STANDARD", "status": "AVAILABLE"},
            {"id": 4, "seat_row": "A", "seat_number": 4, "seat_type": "STANDARD", "status": "AVAILABLE"},
        ]

    def get_combos_by_ids(self, combo_ids):
        return []

    def get_promo_by_code(self, code: str):
        return self.promos.get(code)

    def get_user_booking_history(self, user_id: int):
        return [b for b in self.history if b["user_id"] == user_id]

    def count_promo_usage_by_user(self, user_id: int, promo_code_id: int) -> int:
        return sum(
            1
            for b in self.history
            if b["user_id"] == user_id
            and b.get("promo_code_id") == promo_code_id
            and str(b.get("status", "")).upper() in {"PENDING", "HOLDING", "PAID"}
        )

    def create_booking_with_lock(self, **kwargs):
        booking_id = len(self.created_calls) + 100
        self.created_calls.append(kwargs)
        self.history.append(
            {
                "booking_id": booking_id,
                "user_id": kwargs["user_id"],
                "status": "HOLDING",
                "promo_code_id": kwargs["promo_code_id"],
            }
        )
        return {"booking_id": booking_id}


def _promos_map():
    return {
        "GIAM50K": {
            "id": 11,
            "code": "GIAM50K",
            "discount_type": "FIXED",
            "discount_value": 50000,
            "min_order_amount": 0,
            "is_active": 1,
            "max_uses_per_user": 1,
        },
        "GIAM20K": {
            "id": 12,
            "code": "GIAM20K",
            "discount_type": "FIXED",
            "discount_value": 20000,
            "min_order_amount": 150000,
            "is_active": 1,
            "max_uses_per_user": 1,
        },
    }


def test_giam50k_first_time_only_and_giam20k_above_150k():
    repo = _BaseDummyBookingRepo(promos=_promos_map())
    service = BookingService(repo=repo, user_repo=_DummyUserRepo())

    first_50k = service.hold_seats(user_id=10, showtime_id=1, seat_ids=[1], discount_code="GIAM50K")
    assert first_50k["subtotal_amount"] == 100000.0
    assert first_50k["discount_amount"] == 50000.0
    assert first_50k["total_amount"] == 50000.0

    with pytest.raises(ValueError, match="het luot uu dai"):
        service.hold_seats(user_id=10, showtime_id=1, seat_ids=[1], discount_code="GIAM50K")

    with pytest.raises(ValueError):
        service.hold_seats(user_id=11, showtime_id=1, seat_ids=[1], discount_code="GIAM20K")

    order_20k = service.hold_seats(user_id=11, showtime_id=1, seat_ids=[1, 2], discount_code="GIAM20K")
    assert order_20k["subtotal_amount"] == 200000.0
    assert order_20k["discount_amount"] == 20000.0
    assert order_20k["total_amount"] == 180000.0


def test_promo_reusable_if_previous_booking_was_cancelled():
    repo = _BaseDummyBookingRepo(
        history=[{"booking_id": 50, "user_id": 1, "status": "CANCELLED", "promo_code_id": 11}],
        promos=_promos_map(),
    )
    service = BookingService(repo=repo, user_repo=_DummyUserRepo())

    res = service.hold_seats(user_id=1, showtime_id=1, seat_ids=[1], discount_code="GIAM50K")
    assert res["discount_amount"] == 50000.0