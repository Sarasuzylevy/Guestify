import os
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client, Client

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SUPABASE_URL = os.environ["SUPABASE_URL"]
SUPABASE_KEY = os.environ["SUPABASE_KEY"]
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)


@app.get("/api/invitations/pending")
def get_pending_invitations(authorization: str | None = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Bearer token")

    token = authorization.replace("Bearer ", "", 1).strip()

    user_res = supabase.auth.get_user(token)
    if not user_res or not user_res.user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user_id = user_res.user.id
    user_email = (user_res.user.email or "").lower()

    response = (
        supabase.table("invitations")
        .select(
            "id, wedding_id, status, "
            "weddings(id, couple_names, wedding_date, city, venue_name)"
        )
        .eq("status", "pending")
        .or_(f"guest_uid.eq.{user_id},guest_email.eq.{user_email}")
        .execute()
    )

    rows = response.data or []
    return [
        {
            "id": row["id"],
            "weddingId": row["wedding_id"],
            "status": row["status"],
            "wedding": {
                "id": row["weddings"]["id"],
                "coupleNames": row["weddings"]["couple_names"],
                "weddingDate": row["weddings"]["wedding_date"],
                "city": row["weddings"].get("city"),
                "venueName": row["weddings"].get("venue_name"),
            },
        }
        for row in rows
        if row.get("weddings")
    ]