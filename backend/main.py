import os
import smtplib
from email.message import EmailMessage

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
        f"Bonjour {full_name},\n\n"
        f"Merci {full_name} d'avoir souscrit chez Guestify !\n"
        "Votre compte a bien été créé. Vous pouvez dès maintenant vous connecter "
        "et commencer à organiser votre mariage et gérer vos invités.\n\n"
        "À très bientôt,\n"
        "L'équipe Guestify"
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
def register(credentials: RegisterCredentials, background_tasks: BackgroundTasks):
    first_name = credentials.first_name.strip()
    last_name = credentials.last_name.strip()
    email = credentials.email.strip().lower()
    password = credentials.password

    if not first_name or not last_name:
        raise HTTPException(
            status_code=400,
            detail="First name and last name are required",
        )

    # Task #17: Check if the email already exists in the Supabase 'users' table
    existing = (
        supabase.table("users")
        .select("id")
        .ilike("email", email)
        .execute()
    )
    if existing.data:
        raise HTTPException(status_code=400, detail="Email address is already registered")

    password_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

    try:
        inserted = (
            supabase.table("users")
            .insert(
                {
                    "first_name": first_name,
                    "last_name": last_name,
                    "email": email,
                    "password_hash": password_hash,
                }
            )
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

    # Task #100: Trigger personalized welcome email in the background
    background_tasks.add_task(send_welcome_email, email, first_name, last_name)

    return {"message": "Registration successful", "user_id": user_id}


@app.post("/api/login")
def login(credentials: UserCredentials):
    email = credentials.email.strip().lower()
    password = credentials.password

    result = (
        supabase.table("users")
        .select("id, email, password_hash, first_name, last_name")
        .eq("email", email)
        .execute()
    )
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

    return {
        "message": "Login successful",
        "user_id": user["id"],
        "email": user["email"],
        "first_name": user.get("first_name"),
        "last_name": user.get("last_name"),
    }


@app.get("/api/invitations/pending")
def get_pending_invitations(email: str):
    """
    Récupère les invitations en attente (status = 'pending') pour un invité donné.
    """
    try:
        response = (
            supabase.table("invitations")
            .select("*")
            .eq("guest_email", email)
            .eq("status", "pending")
            .execute()
        )
        invitations = response.data or []
        return {
            "count": len(invitations),
            "invitations": invitations,
        }
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch pending invitations: {exc}",
        )