import os
from typing import Literal, Optional
import bcrypt
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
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


class UserCredentials(BaseModel):
    email: str
    password: str


class RsvpUpdate(BaseModel):
    invitation_id: Optional[str] = None
    user_id: Optional[str | int] = None
    status: Literal["confirmed", "pending", "maybe", "declined"]
    wedding_side: Optional[str] = None
    decline_reason: Optional[str] = None


@app.get("/")
def health_check():
    return {"status": "Backend Guestify connected to Supabase"}


@app.post("/api/register")
def register(credentials: UserCredentials):
    email = credentials.email.strip().lower()
    existing = supabase.table("users").select("id").eq("email", email).execute()
    if existing.data:
        raise HTTPException(status_code=400, detail="Email is already registered")

    password_hash = bcrypt.hashpw(
        credentials.password.encode("utf-8"), bcrypt.gensalt()
    ).decode("utf-8")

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
    result = supabase.table("users").select("*").eq("email", email).execute()
    if not result.data:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    user = result.data[0]
    password_matches = bcrypt.checkpw(
        credentials.password.encode("utf-8"),
        user["password_hash"].encode("utf-8"),
    )
    if not password_matches:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return {
        "message": f"Logged in as {email}",
        "user_id": user["id"],
        "email": user["email"],
        "rsvp_status": user.get("rsvp_status"),
    }


@app.patch("/api/rsvp")
def update_rsvp(payload: RsvpUpdate):
    try:
        # אם יש invitation_id (כמו באב-טיפוס) מעדכנים בטבלת invitations
        if payload.invitation_id:
            update_data = {"status": payload.status}
            if payload.status == "confirmed":
                update_data["wedding_side"] = payload.wedding_side
                update_data["decline_reason"] = None
            elif payload.status == "declined":
                update_data["decline_reason"] = payload.decline_reason
                update_data["wedding_side"] = None

            result = (
                supabase.table("invitations")
                .update(update_data)
                .eq("id", payload.invitation_id)
                .execute()
            )
            if not result.data:
                raise HTTPException(status_code=404, detail="Invitation not found")
            return {"message": f"RSVP updated to '{payload.status}'", "invitation": result.data[0]}

        # גיבוי לטבלת users אם עדיין לא יצרתן טבלת invitations
        if payload.user_id is None:
            raise HTTPException(status_code=400, detail="Provide invitation_id or user_id")

        result = (
            supabase.table("users")
            .update({"rsvp_status": payload.status})
            .eq("id", payload.user_id)
            .execute()
        )
        if not result.data:
            raise HTTPException(status_code=404, detail="User not found")
        return {
            "message": f"RSVP updated to '{payload.status}'",
            "user_id": payload.user_id,
            "rsvp_status": payload.status,
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to update RSVP: {exc}")


# === TASK 82: GET /api/invitations/pending ===
@app.get("/api/invitations/pending")
def get_pending_invitations(
    guest_uid: Optional[str] = Query(default=None),
    guest_email: Optional[str] = Query(default=None),
):
    if not guest_uid and not guest_email:
        raise HTTPException(
            status_code=400,
            detail="Please provide guest_uid or guest_email",
        )

    try:
        rows = []
        if guest_uid:
            res_uid = (
                supabase.table("invitations")
                .select("*")
                .eq("guest_uid", guest_uid)
                .eq("status", "pending")
                .execute()
            )
            rows.extend(res_uid.data or [])

        if guest_email:
            res_email = (
                supabase.table("invitations")
                .select("*")
                .eq("guest_email", guest_email.strip().lower())
                .eq("status", "pending")
                .execute()
            )
            rows.extend(res_email.data or [])

        # הסרת כפילויות לפי id (בדיוק כמו ה-Map ב-App.tsx של האב-טיפוס)
        unique_by_id = {row["id"]: row for row in rows if "id" in row}
        pending = list(unique_by_id.values())

        return {"count": len(pending), "pending_invitations": pending}
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch pending invitations: {exc}",
        )