from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from backend.services.booking_service import BookingService
from backend.services.checkin_report_service import CheckinReportService
from backend.routers.auth_router import get_current_user

router = APIRouter(prefix="/api", tags=["Bookings, Check-in & Reports"])
booking_service = BookingService()
ops_service = CheckinReportService()

class ComboOrderItem(BaseModel):
    combo_id: int
    quantity: int

class HoldSeatRequest(BaseModel):
    showtime_id: int
    seat_ids: list[int]
    combos: Optional[list[ComboOrderItem]] = []
    discount_code: Optional[str] = None

class PaymentRequest(BaseModel):
    payment_method: str = "QR_BANKING"
    simulate_fail: bool = False

class CheckinRequest(BaseModel):
    ticket_code: str

class CancelShowtimeRequest(BaseModel):
    reason: str

@router.get("/showtimes/{showtime_id}/seats")
def get_seats(showtime_id: int):
    return booking_service.get_seat_map(showtime_id)

@router.post("/bookings/hold")
def hold_seats(req: HoldSeatRequest, user: dict = Depends(get_current_user)):
    try:
        combo_dicts = [c.model_dump() for c in (req.combos or [])]
        return booking_service.hold_seats(user["id"], req.showtime_id, req.seat_ids, combo_dicts, req.discount_code)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/bookings/{booking_id}/pay")
def pay_booking(booking_id: int, req: PaymentRequest, user: dict = Depends(get_current_user)):
    try:
        return booking_service.process_payment(booking_id, req.payment_method, req.simulate_fail)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/bookings/my-history")
def my_bookings(user: dict = Depends(get_current_user)):
    return booking_service.get_my_bookings(user["id"])

@router.post("/staff/checkin")
def staff_checkin(req: CheckinRequest, user: dict = Depends(get_current_user)):
    if user["role"] not in ("STAFF", "ADMIN"):
        raise HTTPException(status_code=403, detail="Chi nhan vien soat ve hoac Admin moi duoc quyen quet ve")
    try:
        return ops_service.scan_ticket(req.ticket_code)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/admin/showtimes/{showtime_id}/emergency-cancel")
def emergency_cancel(showtime_id: int, req: CancelShowtimeRequest, user: dict = Depends(get_current_user)):
    if user["role"] != "ADMIN":
        raise HTTPException(status_code=403, detail="Chi Admin moi co quyen huy suat chieu khan cap")
    try:
        return ops_service.cancel_showtime_emergency(showtime_id, req.reason)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/admin/revenue-report")
def revenue_report(user: dict = Depends(get_current_user)):
    if user["role"] != "ADMIN":
        raise HTTPException(status_code=403, detail="Chi Admin moi co quyen xem bao cao doanh thu")
    return ops_service.get_revenue_summary()
