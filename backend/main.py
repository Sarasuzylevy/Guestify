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

ALLOWED_RSVP_STATUSES = {"confirmed", "declined", "maybe", "pending"}


class UserCredentials(BaseModel):
    email: str
    password: str


class RsvpUpdateRequest(BaseModel):
    rsvp_status: str


@app.get("/")
def health_check():
    return {"status": "Backend Guestify connected to Supabase"}


@app.post("/api/register")
def register(credentials: UserCredentials):
    email = credentials.email.strip().lower()
    password = credentials.password

    # Task #17: Check if the email already exists in the Supabase 'users' table
    existing = (
        supabase.table("users")
        .select("id")
        .ilike("email", email)
        .execute()
    )
    if existing.data:
        raise HTTPException(
            status_code=400,
            detail="Email address is already registered",
        )

    password_hash = bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt(),
    ).decode("utf-8")

    try:
        inserted = (
            supabase.table("users")
            .insert({"email": email, "password_hash": password_hash})
            .execute()
        )
    except Exception as exc:
        error_message = str(exc).lower()
        if "duplicate" in error_message or "unique" in error_message or "23505" in error_message:
            raise HTTPException(
                status_code=400,
                detail="Email address is already registered",
            ) from exc
        raise HTTPException(status_code=500, detail="Failed to register user") from exc

    user_id = inserted.data[0]["id"] if inserted.data else None
    return {"message": "Registration successful", "user_id": user_id}


@app.post("/api/login")
def login(credentials: UserCredentials):
    email = credentials.email.strip().lower()
    password = credentials.password

    result = supabase.table("users").select("id, email, password_hash").eq("email", email).execute()
    if not result.data:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    user = result.data[0]
    password_hash = user.get("password_hash")
    if not password_hash:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    password_matches = bcrypt.checkpw(
        password.encode("utf-8"),
        password_hash.encode("utf-8"),
    )
    if not password_matches:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return {"message": "Login successful", "user_id": user["id"], "email": user["email"]}


@app.patch("/api/invitations/{invitation_id}/rsvp")
def update_rsvp_status(invitation_id: str, payload: RsvpUpdateRequest):
    new_status = payload.rsvp_status.strip().lower()
    if new_status not in ALLOWED_RSVP_STATUSES:
        raise HTTPException(
            status_code=400,
            detail="Invalid rsvp_status. Allowed values: confirmed, declined, maybe, pending",
        )

    existing = (
        supabase.table("invitations")
        .select("id, rsvp_status")
        .eq("id", invitation_id)
        .execute()
    )
    if not existing.data:
        raise HTTPException(status_code=404, detail="Invitation not found")

    try:
        updated = (
            supabase.table("invitations")
            .update({"rsvp_status": new_status})
            .eq("id", invitation_id)
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Failed to update RSVP status",
        ) from exc

    if not updated.data:
        raise HTTPException(status_code=404, detail="Invitation not found")

    return {
        "message": "RSVP status updated successfully",
        "invitation": updated.data[0],
    }