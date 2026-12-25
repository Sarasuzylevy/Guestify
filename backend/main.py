import os
import bcrypt
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import Client, create_client

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

supabase_url = os.getenv("SUPABASE_URL", "")
supabase_key = os.getenv("SUPABASE_KEY", "")
supabase: Client = create_client(supabase_url, supabase_key)

INVALID_CREDENTIALS_DETAIL = "Invalid email or password"


def unauthorized_login_error() -> HTTPException:
    return HTTPException(
        status_code=401,
        detail=INVALID_CREDENTIALS_DETAIL,
        headers={"WWW-Authenticate": "Bearer"},
    )


class UserCredentials(BaseModel):
    email: str
    password: str


@app.get("/")
def health_check():
    return {"status": "Backend Guestify connected to Supabase"}


@app.post("/api/register")
def register(credentials: UserCredentials):
    email = credentials.email.strip().lower()
    password = credentials.password

    existing = supabase.table("users").select("id").eq("email", email).execute()
    if existing.data:
        raise HTTPException(status_code=400, detail="Email address is already registered")

    password_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

    inserted = (
        supabase.table("users")
        .insert({"email": email, "password_hash": password_hash})
        .execute()
    )
    user_id = inserted.data[0]["id"] if inserted.data else None
    return {"message": "Registration successful", "user_id": user_id}


@app.post("/api/login")
def login(credentials: UserCredentials):
    email = credentials.email.strip().lower()
    password = credentials.password

    result = supabase.table("users").select("id, email, password_hash").eq("email", email).execute()
    if not result.data:
        raise unauthorized_login_error()

    user = result.data[0]
    password_hash = user.get("password_hash")
    if not password_hash:
        raise unauthorized_login_error()

    password_matches = bcrypt.checkpw(
        password.encode("utf-8"),
        password_hash.encode("utf-8"),
    )
    if not password_matches:
        raise unauthorized_login_error()

    return {"message": "Login successful", "user_id": user["id"], "email": user["email"]}
