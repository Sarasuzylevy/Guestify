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


class UserCredentials(BaseModel):
    email: str
    password: str

@app.get("/")
def health_check():
    return {"status": "Backend Guestify connected to Supabase"}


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
    # One round trip to the database (criterion: list displayed within 2 seconds):
    # "match" keeps only vendors linked to this exact service (inner join),
    # "offers" brings all their services to display on the card.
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
                "services": sorted(o["services"]["name"] for o in row["offers"]),
            }
            for row in result.data
        ]
    }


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
