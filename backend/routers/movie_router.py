from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from backend.services.movie_service import MovieService
from backend.routers.auth_router import get_current_user

router = APIRouter(prefix="/api", tags=["Cinemas, Movies & Showtimes"])
service = MovieService()

class MovieCreate(BaseModel):
    title: str
    genre: str
    duration_minutes: int
    release_date: str
    poster_url: Optional[str] = ""
    description: Optional[str] = ""

class ShowtimeCreate(BaseModel):
    movie_id: int
    room_id: int
    start_time: str
    cleaning_buffer_minutes: int = 15
    base_price: float

@router.get("/cinemas-rooms")
def get_cinemas_and_rooms():
    return service.list_cinemas_and_rooms()

@router.get("/catalog-extras")
def get_combos_and_promos():
    return service.list_combos_and_promos()

@router.get("/movies")
def get_movies(genre: Optional[str] = None):
    return service.list_movies(genre)

@router.post("/movies")
def create_movie(movie: MovieCreate, user: dict = Depends(get_current_user)):
    if user["role"] != "ADMIN":
        raise HTTPException(status_code=403, detail="Chi Admin moi co quyen them phim")
    try:
        return service.add_movie(movie.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/movies/{movie_id}/showtimes")
def get_showtimes(movie_id: int, cinema_id: Optional[int] = None):
    return service.list_showtimes(movie_id, cinema_id)

@router.post("/showtimes")
def create_showtime(showtime: ShowtimeCreate, user: dict = Depends(get_current_user)):
    if user["role"] != "ADMIN":
        raise HTTPException(status_code=403, detail="Chi Admin moi co quyen tao suat chieu")
    try:
        return service.add_showtime(showtime.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

import os
import uuid
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from pydantic import BaseModel
from typing import Optional
from backend.services.movie_service import MovieService
from backend.routers.auth_router import get_current_user

router = APIRouter(prefix="/api", tags=["Cinemas, Movies & Showtimes"])
service = MovieService()

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads", "posters")
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

class MovieCreate(BaseModel):
    title: str
    genre: str
    duration_minutes: int
    release_date: str
    poster_url: Optional[str] = ""
    description: Optional[str] = ""

class MovieUpdate(BaseModel):
    title: str
    genre: str
    duration_minutes: int
    release_date: str
    poster_url: Optional[str] = ""
    description: Optional[str] = ""

class ShowtimeCreate(BaseModel):
    movie_id: int
    room_id: int
    start_time: str
    cleaning_buffer_minutes: int = 15
    base_price: float

@router.post("/upload/poster")
async def upload_poster(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    if user["role"] != "ADMIN":
        raise HTTPException(status_code=403, detail="Chi Admin moi co quyen tai anh len")
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Chi chap nhan file anh JPG, JPEG, PNG, WEBP")
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    content = await file.read()
    with open(filepath, "wb") as f:
        f.write(content)
    return {"poster_url": f"http://127.0.0.1:8000/uploads/posters/{filename}"}

@router.get("/cinemas-rooms")
def get_cinemas_and_rooms():
    return service.list_cinemas_and_rooms()

@router.get("/catalog-extras")
def get_combos_and_promos():
    return service.list_combos_and_promos()

@router.get("/movies")
def get_movies(genre: Optional[str] = None):
    return service.list_movies(genre)

@router.post("/movies")
def create_movie(movie: MovieCreate, user: dict = Depends(get_current_user)):
    if user["role"] != "ADMIN":
        raise HTTPException(status_code=403, detail="Chi Admin moi co quyen them phim")
    try:
        return service.add_movie(movie.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.put("/movies/{movie_id}")
def update_movie(movie_id: int, movie: MovieUpdate, user: dict = Depends(get_current_user)):
    if user["role"] != "ADMIN":
        raise HTTPException(status_code=403, detail="Chi Admin moi co quyen sua phim")
    try:
        return service.edit_movie(movie_id, movie.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/movies/{movie_id}/showtimes")
def get_showtimes(movie_id: int, cinema_id: Optional[int] = None):
    return service.list_showtimes(movie_id, cinema_id)

@router.post("/showtimes")
def create_showtime(showtime: ShowtimeCreate, user: dict = Depends(get_current_user)):
    if user["role"] != "ADMIN":
        raise HTTPException(status_code=403, detail="Chi Admin moi co quyen tao suat chieu")
    try:
        return service.add_showtime(showtime.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
