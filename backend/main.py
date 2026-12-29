import os
import smtplib
from email.message import EmailMessage
from workspace_seed import seed_user_workspace

import bcrypt
from dotenv import load_dotenv
from fastapi import BackgroundTasks, FastAPI, HTTPException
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


class RegisterCredentials(BaseModel):
    first_name: str
    last_name: str
    email: str
    password: str


def send_welcome_email(to_email: str, first_name: str, last_name: str) -> None:
    """Task #100: Send a personalized welcome email after successful registration."""
    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
    smtp_port = int(os.getenv("SMTP_PORT", "587").strip())
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_password = os.getenv("SMTP_PASSWORD", "").replace(" ", "").strip()
    smtp_from = os.getenv("SMTP_FROM", smtp_user).strip()

    full_name = f"{first_name} {last_name}".strip()
    subject = f"Welcome to Guestify, {first_name}!"
    body = (
        f"Hello {full_name},\n\n"
        f"Thank you {full_name} for signing up with Guestify!\n"
        "Your account has been created. You can now log in "
        "and start planning your wedding and managing your guests.\n\n"
        "See you soon,\n"
        "The Guestify Team"
    )

    if not smtp_user or not smtp_password:
        print(
            f"[WELCOME EMAIL - DEV MODE] Would send to {to_email} | "
            f"Subject: {subject} | Body: {body}"
        )
        return

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = smtp_from
    msg["To"] = to_email
    msg.set_content(body)

    try:
        if smtp_port == 465:
            with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15) as server:
                server.login(smtp_user, smtp_password)
                server.send_message(msg)
        else:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                server.ehlo()
                server.starttls()
                server.ehlo()
                server.login(smtp_user, smtp_password)
                server.send_message(msg)
        print(f"[WELCOME EMAIL] Sent successfully to {to_email}")
    except Exception as exc:
        print(f"[WELCOME EMAIL ERROR] Failed to send to {to_email}: {exc}")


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
    if user_id:
        seed_user_workspace(supabase, user_id)

    return {"message": "Registration successful", "user_id": user_id}

@app.get("/api/services")
def list_services():
    result = (
        supabase.table("services")
        .select("id, name")
        .order("sort_order")
        .execute()
    )
    return {"services": result.data}


# ---------------------------------------------------------------------------
# Vendors (User Story #45, Task #110)
# A vendor must pick at least one service, and only from the official list.
# The rule is checked here AND in the database function save_vendor().
# ---------------------------------------------------------------------------

class VendorForm(BaseModel):
    user_id: str
    business_name: str
    area: str
    service_ids: list[int]


def _official_service_ids() -> set[int]:
    result = supabase.table("services").select("id").execute()
    return {row["id"] for row in result.data}


@app.get("/api/vendors/me")
def get_my_vendor(user_id: str):
    """Return the vendor profile of this account, so the form can be reopened."""
    vendor = (
        supabase.table("vendors")
        .select("id, business_name, area")
        .eq("owner_user_id", user_id)
        .execute()
    )
    if not vendor.data:
        return {"vendor": None}

    profile = vendor.data[0]
    links = (
        supabase.table("vendor_services")
        .select("service_id")
        .eq("vendor_id", profile["id"])
        .execute()
    )
    profile["service_ids"] = [row["service_id"] for row in links.data]
    return {"vendor": profile}


@app.post("/api/vendors")
def save_vendor(form: VendorForm):
    business_name = form.business_name.strip()
    area = form.area.strip()
    service_ids = sorted(set(form.service_ids))

    if not form.user_id.strip():
        raise HTTPException(status_code=401, detail="Please sign in first")
    if len(business_name) < 2 or len(area) < 2:
        raise HTTPException(status_code=400, detail="Business name and area are required")
    if not service_ids:
        raise HTTPException(status_code=400, detail="Please select at least one service")
    if not set(service_ids) <= _official_service_ids():
        raise HTTPException(
            status_code=400,
            detail="Only services from the official list can be selected",
        )

    try:
        result = supabase.rpc(
            "save_vendor",
            {
                "p_owner_user_id": form.user_id.strip(),
                "p_business_name": business_name,
                "p_area": area,
                "p_service_ids": service_ids,
            },
        ).execute()
    except Exception as exc:
        raise HTTPException(status_code=400, detail="The vendor profile could not be saved") from exc

    return {"message": "Vendor profile saved", "vendor_id": result.data}


# ---------------------------------------------------------------------------
# Vendor matching (User Story #46, Task #113)
# Returns only the vendors whose services include this exact task.
# ---------------------------------------------------------------------------

@app.get("/api/vendors")
def list_vendors_for_service(service_id: int):
    result = (
        supabase.table("vendors")
        .select(
            "id, business_name, area,"
            " match:vendor_services!inner(service_id),"
            " offers:vendor_services(services(name))"
        )
        .eq("match.service_id", service_id)
        .order("business_name")
        .execute()
    )
    return {
        "vendors": [
            {
                "id": row["id"],
                "business_name": row["business_name"],
                "area": row["area"],
                "services": [
                    offer["services"]["name"]
                    for offer in (row.get("offers") or [])
                    if offer.get("services")
                ],
            }
            for row in (result.data or [])
        ]
    }


# ---------------------------------------------------------------------------
# Received invitations (User Story #20)
# Returns received invitations ordered from most recent to oldest.
# ---------------------------------------------------------------------------

@app.get("/api/invitations/received")
def list_received_invitations(email: str):
    normalized_email = email.strip().lower()
    if not normalized_email:
        raise HTTPException(status_code=400, detail="Email is required")

    try:
        result = (
            supabase.table("invitations")
            .select("id, guest_email, event_name, event_date, status")
            .eq("guest_email", normalized_email)
            .order("event_date", desc=True)
            .order("id", desc=True)
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Unable to load received invitations",
        ) from exc

    return {"invitations": result.data or []}
