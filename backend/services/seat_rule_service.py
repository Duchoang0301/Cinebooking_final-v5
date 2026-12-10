from collections import defaultdict


def calculate_seat_price(base_price: float, seat_type: str) -> float:
    seat_type = (seat_type or "STANDARD").upper()
    if seat_type == "VIP":
        return float(base_price) + 25000.0
    if seat_type == "COUPLE":
        return float(base_price) + 60000.0
    return float(base_price)


def calculate_promo_discount(subtotal: float, promo: dict) -> float:
    if not promo or not promo.get("is_active", 1):
        raise ValueError("Ma giam gia khong hoat dong")
    min_order = float(promo.get("min_order_amount") or 0)
    if float(subtotal) < min_order:
        raise ValueError(f"Don hang toi thieu {int(min_order):,}d moi duoc ap dung ma")

    discount_type = (promo.get("discount_type") or "").upper()
    val = float(promo.get("discount_value") or 0)
    if discount_type == "PERCENT":
        discount = float(subtotal) * (val / 100.0)
    elif discount_type == "FIXED":
        discount = val
    else:
        raise ValueError("Loai khuyen mai khong hop le")

    return min(float(subtotal), max(0.0, discount))


def validate_no_orphan_seats(all_room_seats: list[dict], selected_seat_ids: list[int]) -> None:
    selected_set = set(selected_seat_ids)
    rows = defaultdict(list)
    for s in all_room_seats:
        rows[s["seat_row"]].append(s)

    for row_name, row_seats in rows.items():
        if not any(s["id"] in selected_set for s in row_seats):
            continue

        # Hàng ghế đôi (COUPLE) không áp dụng luật lọc ghế mồ côi
        if all((s.get("seat_type") or "").upper() == "COUPLE" for s in row_seats):
            continue

        ordered = sorted(row_seats, key=lambda x: x["seat_number"])
        seat_by_num = {s["seat_number"]: s for s in ordered}
        max_num = ordered[-1]["seat_number"]
        min_num = ordered[0]["seat_number"]

        occupied = {
            s["seat_number"]
            for s in ordered
            if s["status"] in ("BOOKED", "HOLDING") or s["id"] in selected_set
        }
        available = {s["seat_number"] for s in ordered if s["seat_number"] not in occupied}

        for num in sorted(available):
            seat_info = seat_by_num.get(num, {})
            if (seat_info.get("seat_type") or "").upper() == "COUPLE":
                continue

            if num == min_num and (num + 1) in occupied:
                raise ValueError(f"Khong duoc de trong 1 ghe don le sat loi di ({row_name}{num})")
            if num == max_num and (num - 1) in occupied:
                raise ValueError(f"Khong duoc de trong 1 ghe don le sat loi di ({row_name}{num})")
            if (num - 1) in occupied and (num + 1) in occupied:
                raise ValueError(f"Khong duoc de trong 1 ghe don le giua 2 ghe ({row_name}{num})")