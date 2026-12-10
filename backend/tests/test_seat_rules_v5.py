import pytest
from backend.services.seat_rule_service import (
    calculate_seat_price,
    calculate_promo_discount,
    validate_no_orphan_seats,
)

def make_row(statuses):
    return [
        {"id": i + 1, "seat_row": "A", "seat_number": i + 1, "seat_type": "STANDARD", "status": st}
        for i, st in enumerate(statuses)
    ]

def test_seat_pricing_tiers():
    assert calculate_seat_price(75000, "STANDARD") == 75000
    assert calculate_seat_price(75000, "VIP") == 100000
    assert calculate_seat_price(75000, "COUPLE") == 135000

def test_promo_discount_calculation():
    promo_pct = {"code": "GIAM20", "discount_type": "PERCENT", "discount_value": 20, "min_order_amount": 150000}
    assert calculate_promo_discount(200000, promo_pct) == 40000
    with pytest.raises(ValueError):
        calculate_promo_discount(100000, promo_pct)

def test_orphan_seat_blocked_at_aisle():
    row = make_row(["AVAILABLE", "AVAILABLE", "AVAILABLE", "AVAILABLE"])
    with pytest.raises(ValueError, match="A1"):
        validate_no_orphan_seats(row, [2])

def test_orphan_seat_blocked_between_seats():
    row = make_row(["BOOKED", "AVAILABLE", "AVAILABLE", "AVAILABLE"])
    with pytest.raises(ValueError, match="A2"):
        validate_no_orphan_seats(row, [3])

def test_valid_contiguous_seat_selection():
    row = make_row(["BOOKED", "AVAILABLE", "AVAILABLE", "AVAILABLE", "AVAILABLE"])
    validate_no_orphan_seats(row, [2, 3])
def test_couple_row_skips_orphan_seat_validation():
    couple_row = [
        {"id": 101, "seat_row": "D", "seat_number": 1, "seat_type": "COUPLE", "status": "AVAILABLE"},
        {"id": 102, "seat_row": "D", "seat_number": 2, "seat_type": "COUPLE", "status": "BOOKED"},
        {"id": 103, "seat_row": "D", "seat_number": 3, "seat_type": "COUPLE", "status": "AVAILABLE"},
        {"id": 104, "seat_row": "D", "seat_number": 4, "seat_type": "COUPLE", "status": "AVAILABLE"},
    ]

    # Chọn 1 ghế lẻ sát lối đi hoặc cạnh ghế đã đặt ở hàng ghế đôi vẫn hợp lệ
    validate_no_orphan_seats(couple_row, [101])
    validate_no_orphan_seats(couple_row, [103])
