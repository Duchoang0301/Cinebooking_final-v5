from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import auth_router, movie_router, booking_router

app = FastAPI(title="CineBooking API v5.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(movie_router.router)
app.include_router(booking_router.router)

@app.get("/")
def health_check():
    return {"status": "ok", "version": "5.0", "message": "CineBooking v5.0 API is running"}
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from backend.routers import auth_router, movie_router, booking_router

app = FastAPI(title="CineBooking API v5.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_ROOT = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(os.path.join(UPLOAD_ROOT, "posters"), exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_ROOT), name="uploads")

app.include_router(auth_router.router)
app.include_router(movie_router.router)
app.include_router(booking_router.router)

@app.get("/")
def health_check():
    return {"status": "ok", "version": "5.0", "message": "CineBooking v5.0 API is running"}
