import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import MAP_KEY
from routes.fires import router

app = FastAPI()

origins = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(router)

@app.get("/")
def health_check():
    return {"status": "ok"}