import os
import smtplib
from email.message import EmailMessage
from workspace_seed import seed_user_workspace

import bcrypt
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import Client, create_client

from auth_utils import assert_record_owner, require_user_id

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


class TaskCreate(BaseModel):
    user_id: str
    title: str
    category: str = "General"


class TaskUpdate(BaseModel):
    user_id: str
    is_completed: bool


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


@app.get("/api/tasks/categories")
def list_task_categories(user_id: str = Query(...)):
    owner_id = require_user_id(user_id)
    result = (
        supabase.table("user_tasks")
        .select("category")
        .eq("user_id", owner_id)
        .execute()
    )
    categories = sorted({row["category"] for row in (result.data or []) if row.get("category")})
    return {"categories": categories}


@app.get("/api/tasks")
def list_user_tasks(
    user_id: str = Query(...),
    category: str | None = Query(default=None),
):
    owner_id = require_user_id(user_id)
    query = (
        supabase.table("user_tasks")
        .select("id, user_id, title, category, is_completed, sort_order")
        .eq("user_id", owner_id)
    )

    cleaned_category = (category or "").strip()
    if cleaned_category and cleaned_category.lower() != "all":
        query = query.eq("category", cleaned_category)

    result = query.order("sort_order").execute()
    return {"tasks": result.data}


@app.post("/api/tasks")
def create_user_task(payload: TaskCreate):
    owner_id = require_user_id(payload.user_id)
    title = payload.title.strip()
    if not title:
        raise HTTPException(status_code=400, detail="Task title is required")

    inserted = (
        supabase.table("user_tasks")
        .insert({
            "user_id": owner_id,
            "title": title,
            "category": payload.category.strip() or "General",
        })
        .execute()
    )
    return {"task": inserted.data[0] if inserted.data else None}


@app.patch("/api/tasks/{task_id}")
def update_user_task(task_id: int, payload: TaskUpdate):
    owner_id = require_user_id(payload.user_id)
    existing = (
        supabase.table("user_tasks")
        .select("id, user_id")
        .eq("id", task_id)
        .execute()
    )
    if not existing.data:
        raise HTTPException(status_code=404, detail="Task not found")

    assert_record_owner(existing.data[0].get("user_id"), owner_id)

    updated = (
        supabase.table("user_tasks")
        .update({"is_completed": payload.is_completed})
        .eq("id", task_id)
        .eq("user_id", owner_id)
        .execute()
    )
    return {"task": updated.data[0] if updated.data else None}


@app.delete("/api/tasks/{task_id}")
def delete_user_task(task_id: int, user_id: str = Query(...)):
    owner_id = require_user_id(user_id)
    existing = (
        supabase.table("user_tasks")
        .select("id, user_id")
        .eq("id", task_id)
        .execute()
    )
    if not existing.data:
        raise HTTPException(status_code=404, detail="Task not found")

    assert_record_owner(existing.data[0].get("user_id"), owner_id)

    (
        supabase.table("user_tasks")
        .delete()
        .eq("id", task_id)
        .eq("user_id", owner_id)
        .execute()
    )
    return {"message": "Task deleted"}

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
    owner_id = require_user_id(user_id)
    vendor = (
        supabase.table(import os
import smtplib
from email.message import EmailMessage
from workspace_seed import seed_user_workspace

import bcrypt
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import Client, create_client

from auth_utils import assert_record_owner, require_user_id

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


class TaskCreate(BaseModel):
    user_id: str
    title: str
    category: str = "General"


class TaskUpdate(BaseModel):
    user_id: str
    is_completed: bool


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


@app.get("/api/tasks/prepopulated")
def list_prepopulated_tasks():
    result = (
        supabase.table("services")
        .select("id, name, sort_order")
        .order("sort_order")
        .execute()
    )
    return {
        "tasks": [
            {
                "id": row["id"],
                "title": row["name"],
                "category": "Wedding Services",
                "sort_order": row.get("sort_order", 0),
            }
            for row in (result.data or [])
        ]
    }


@app.get("/api/tasks/categories")
def list_task_categories(user_id: str = Query(...)):
    owner_id = require_user_id(user_id)
    result = (
        supabase.table("user_tasks")
        .select("category")
        .eq("user_id", owner_id)
        .execute()
    )
    categories = sorted({row["category"] for row in (result.data or []) if row.get("category")})
    return {"categories": categories}


@app.get("/api/tasks")
def list_user_tasks(
    user_id: str = Query(...),
    category: str | None = Query(default=None),
):
    owner_id = require_user_id(user_id)
    query = (
        supabase.table("user_tasks")
        .select("id, user_id, title, category, is_completed, sort_order")
        .eq("user_id", owner_id)
    )

    cleaned_category = (category or "").strip()
    if cleaned_category and cleaned_category.lower() != "all":
        query = query.eq("category", cleaned_category)

    result = query.order("sort_order").execute()
    return {"tasks": result.data}


@app.post("/api/tasks")
def create_user_task(payload: TaskCreate):
    owner_id = require_user_id(payload.user_id)
    title = payload.title.strip()
    if not title:
        raise HTTPException(status_code=400, detail="Task title is required")

    inserted = (
        supabase.table("user_tasks")
        .insert({
            "user_id": owner_id,
            "title": title,
            "category": payload.category.strip() or "General",
        })
        .execute()
    )
    return {"task": inserted.data[0] if inserted.data else None}


@app.patch("/api/tasks/{task_id}")
def update_user_task(task_id: int, payload: TaskUpdate):
    owner_id = require_user_id(payload.user_id)
    existing = (
        supabase.table("user_tasks")
        .select("id, user_id")
        .eq("id", task_id)
        .execute()
    )
    if not existing.data:
        raise HTTPException(status_code=404, detail="Task not found")

    assert_record_owner(existing.data[0].get("user_id"), owner_id)

    updated = (
        supabase.table("user_tasks")
        .update({"is_completed": payload.is_completed})
        .eq("id", task_id)
        .eq("user_id", owner_id)
        .execute()
    )
    return {"task": updated.data[0] if updated.data else None}


@app.delete("/api/tasks/{task_id}")
def delete_user_task(task_id: int, user_id: str = Query(...)):
    owner_id = require_user_id(user_id)
    existing = (
        supabase.table("user_tasks")
        .select("id, user_id")
        .eq("id", task_id)
        .execute()
    )
    if not existing.data:
        raise HTTPException(status_code=404, detail="Task not found")

    assert_record_owner(existing.data[0].get("user_id"), owner_id)

    (
        supabase.table("user_tasks")
        .delete()
        .eq("id", task_id)
        .eq("user_id", owner_id)
        .execute()
    )
    return {"message": "Task deleted"}


@app.get("/api/services")
def list_services():
    result = (
        supabase.table("services")
        .select("id, name")
        .order("sort_order")
        .execute()
    )
    return {"services": result.data}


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
    owner_id = require_user_id(user_id)
    vendor = (
        supabase.table("vendors")
        .select("id, business_name, area")
        .eq("owner_user_id", owner_id)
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
    owner_id = require_user_id(form.user_id)
    business_name = form.business_name.strip()
    area = form.area.strip()
    service_ids = sorted(set(form.service_ids))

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
                "p_owner_user_id": owner_id,
                "p_business_name": business_name,
                "p_area": area,
                "p_service_ids": service_ids,
            },
        ).execute()
    except Exception as exc:
        raise HTTPException(status_code=400, detail="The vendor profile could not be saved") from exc

    return {"message": "Vendor profile saved", "vendor_id": result.data}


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
                "services": sorted(o["services"]["name"] for o in row["offers"]),
            }
            for row in result.data
        ]
    }"vendors")
        .select("id, business_name, area")
        .eq("owner_user_id", owner_id)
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
    owner_id = require_user_id(form.user_id)
    business_name = form.business_name.strip()
    area = form.area.strip()
    service_ids = sorted(set(form.service_ids))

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
                "p_owner_user_id": owner_id,
                "p_business_name": business_name,
                "p_area": area,
                "p_service_ids": service_ids,
            },
        ).execute()
    except Exception as exc:
        raise HTTPException(status_code=400, detail="The vendor profile could not be saved") from exc

    return {"message": "Vendor profile saved", "vendor_id": result.data}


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
                "services": sorted(o["services"]["name"] for o in row["offers"]),
            }
            for row in result.data
        ]
    }
