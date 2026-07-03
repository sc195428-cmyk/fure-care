"""Future Care AI Voice OS - Backend API
The AI Workforce for Real Estate.
"""
import os
import uuid
import logging
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import List, Optional, Literal

import jwt
import bcrypt
from fastapi import FastAPI, APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALG = os.environ.get("JWT_ALGORITHM", "HS256")
JWT_EXP_HOURS = int(os.environ.get("JWT_EXP_HOURS", "168"))
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Future Care AI Voice OS")
api = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
log = logging.getLogger("fcai")


# ---------- helpers ----------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXP_HOURS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


async def current_user(cred: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    if not cred:
        raise HTTPException(status_code=401, detail="Missing auth token")
    try:
        payload = jwt.decode(cred.credentials, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


# ---------- models ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class AuthOut(BaseModel):
    token: str
    user: dict


class LeadCreate(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    country: Optional[str] = None
    language: Optional[str] = "English"
    property_interest: Optional[str] = None
    property_type: Optional[str] = None
    area: Optional[str] = None
    source: Optional[str] = "manual"
    budget: Optional[float] = None
    stage: Literal["new", "qualified", "contacted", "site_visit", "closed"] = "new"
    tags: Optional[List[str]] = None
    notes: Optional[str] = None
    assigned_ai: Optional[str] = None


class LeadUpdate(BaseModel):
    stage: Optional[Literal["new", "qualified", "contacted", "site_visit", "closed"]] = None
    notes: Optional[str] = None
    assigned_ai: Optional[str] = None
    tags: Optional[List[str]] = None


class LeadsBulkImport(BaseModel):
    leads: List[LeadCreate]
    source: Optional[str] = "csv_upload"


class LeadsBulkAction(BaseModel):
    lead_ids: List[str]
    action: Literal["delete", "assign_ai", "set_stage", "add_tag"]
    value: Optional[str] = None


class VoiceProfileCreate(BaseModel):
    name: str
    language: str = "English"
    style: str = "professional"
    sample_ref: Optional[str] = None  # base64 or filename, mocked
    settings: Optional[dict] = None


class PropertyCreate(BaseModel):
    title: str
    location: str
    price: float
    bedrooms: int
    bathrooms: int
    area_sqft: int
    image_url: str
    description: str
    property_type: Optional[str] = "villa"
    developer: Optional[str] = None
    photos: Optional[List[str]] = None
    videos: Optional[List[str]] = None
    floor_plans: Optional[List[str]] = None
    amenities: Optional[List[str]] = None
    payment_plan: Optional[str] = None
    roi_percent: Optional[float] = None
    nearby: Optional[dict] = None  # {"metro":"…","schools":[],"hospitals":[]}
    status: Literal["available", "under_offer", "sold"] = "available"


class ChatIn(BaseModel):
    message: str
    ai_employee_id: str
    lead_id: Optional[str] = None
    provider: Literal["openai", "anthropic", "gemini"] = "anthropic"
    model: str = "claude-sonnet-4-6"


# ---------- routes: health ----------
@api.get("/")
async def root():
    return {"service": "Future Care AI Voice OS", "status": "operational"}


# ---------- routes: auth ----------
@api.post("/auth/register", response_model=AuthOut)
async def register(body: RegisterIn):
    existing = await db.users.find_one({"email": body.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    uid = str(uuid.uuid4())
    doc = {
        "id": uid,
        "email": body.email.lower(),
        "name": body.name,
        "password_hash": hash_password(body.password),
        "created_at": now_iso(),
        "role": "admin",
    }
    await db.users.insert_one(doc)
    token = create_token(uid, doc["email"])
    return {"token": token, "user": {"id": uid, "email": doc["email"], "name": doc["name"], "role": "admin"}}


@api.post("/auth/login", response_model=AuthOut)
async def login(body: LoginIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token(user["id"], user["email"])
    return {"token": token, "user": {"id": user["id"], "email": user["email"], "name": user["name"], "role": user.get("role", "user")}}


@api.get("/auth/me")
async def me(user=Depends(current_user)):
    return user


# ---------- routes: AI Employees ----------
@api.get("/ai-employees")
async def list_ai_employees(user=Depends(current_user)):
    emps = await db.ai_employees.find({}, {"_id": 0}).to_list(100)
    return emps


@api.get("/ai-employees/{emp_id}")
async def get_ai_employee(emp_id: str, user=Depends(current_user)):
    emp = await db.ai_employees.find_one({"id": emp_id}, {"_id": 0})
    if not emp:
        raise HTTPException(status_code=404, detail="AI employee not found")
    return emp


# ---------- routes: Leads ----------
@api.get("/leads")
async def list_leads(stage: Optional[str] = None, user=Depends(current_user)):
    q = {"owner_id": user["id"]}
    if stage:
        q["stage"] = stage
    leads = await db.leads.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)
    return leads


@api.post("/leads")
async def create_lead(body: LeadCreate, user=Depends(current_user)):
    lid = str(uuid.uuid4())
    data = body.model_dump()
    score = _score_lead(data)
    doc = {
        "id": lid,
        "owner_id": user["id"],
        "created_at": now_iso(),
        "updated_at": now_iso(),
        "score": score,
        **data,
    }
    await db.leads.insert_one(doc)
    doc.pop("_id", None)
    return doc


def _score_lead(data: dict) -> int:
    """Simple deterministic scoring: budget + stage + completeness."""
    score = 40
    b = data.get("budget") or 0
    if b >= 20_000_000:
        score += 35
    elif b >= 10_000_000:
        score += 25
    elif b >= 5_000_000:
        score += 15
    elif b >= 1_000_000:
        score += 8
    stage_bonus = {"new": 0, "qualified": 10, "contacted": 6, "site_visit": 15, "closed": 20}
    score += stage_bonus.get(data.get("stage", "new"), 0)
    for f in ("email", "country", "property_type", "area"):
        if data.get(f):
            score += 2
    return min(99, score)


@api.post("/leads/bulk")
async def bulk_import_leads(body: LeadsBulkImport, user=Depends(current_user)):
    """CSV / Excel / CRM import — client parses the file and posts JSON rows."""
    existing_docs = await db.leads.find({"owner_id": user["id"]}, {"_id": 0, "phone": 1}).to_list(2000)
    existing = {(doc.get("phone") or "").strip() for doc in existing_docs}
    inserted = []
    duplicates = 0
    for row in body.leads:
        if row.phone.strip() in existing:
            duplicates += 1
            continue
        existing.add(row.phone.strip())
        lid = str(uuid.uuid4())
        data = row.model_dump()
        data["source"] = body.source or data.get("source") or "csv_upload"
        doc = {
            "id": lid,
            "owner_id": user["id"],
            "created_at": now_iso(),
            "updated_at": now_iso(),
            "score": _score_lead(data),
            **data,
        }
        await db.leads.insert_one(doc)
        doc.pop("_id", None)
        inserted.append(doc)
    return {"inserted": len(inserted), "duplicates": duplicates, "total_submitted": len(body.leads)}


@api.post("/leads/bulk-action")
async def leads_bulk_action(body: LeadsBulkAction, user=Depends(current_user)):
    q = {"id": {"$in": body.lead_ids}, "owner_id": user["id"]}
    if body.action == "delete":
        r = await db.leads.delete_many(q)
        return {"deleted": r.deleted_count}
    if body.action == "set_stage" and body.value:
        r = await db.leads.update_many(q, {"$set": {"stage": body.value, "updated_at": now_iso()}})
        return {"updated": r.modified_count}
    if body.action == "assign_ai" and body.value:
        r = await db.leads.update_many(q, {"$set": {"assigned_ai": body.value, "updated_at": now_iso()}})
        return {"updated": r.modified_count}
    if body.action == "add_tag" and body.value:
        # normalise null tags to [] first
        await db.leads.update_many(
            {**q, "$or": [{"tags": {"$exists": False}}, {"tags": None}]},
            {"$set": {"tags": []}},
        )
        r = await db.leads.update_many(q, {"$addToSet": {"tags": body.value}, "$set": {"updated_at": now_iso()}})
        return {"updated": r.modified_count}
    raise HTTPException(status_code=400, detail="Invalid bulk action")


@api.patch("/leads/{lead_id}")
async def update_lead(lead_id: str, body: LeadUpdate, user=Depends(current_user)):
    patch = {k: v for k, v in body.model_dump().items() if v is not None}
    patch["updated_at"] = now_iso()
    prev = await db.leads.find_one({"id": lead_id, "owner_id": user["id"]}, {"_id": 0})
    r = await db.leads.update_one({"id": lead_id, "owner_id": user["id"]}, {"$set": patch})
    if r.matched_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    # timeline event
    if prev and "stage" in patch and patch["stage"] != prev.get("stage"):
        await db.lead_events.insert_one({
            "id": str(uuid.uuid4()),
            "owner_id": user["id"],
            "lead_id": lead_id,
            "type": "stage_change",
            "from": prev.get("stage"),
            "to": patch["stage"],
            "created_at": now_iso(),
        })
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    return lead


@api.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, user=Depends(current_user)):
    await db.leads.delete_one({"id": lead_id, "owner_id": user["id"]})
    return {"ok": True}


@api.get("/leads/{lead_id}")
async def get_lead(lead_id: str, user=Depends(current_user)):
    lead = await db.leads.find_one({"id": lead_id, "owner_id": user["id"]}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    calls = await db.calls.find({"lead_id": lead_id}, {"_id": 0}).sort("started_at", -1).to_list(50)
    return {"lead": lead, "calls": calls}


# ---------- routes: Properties ----------
@api.get("/properties")
async def list_properties(user=Depends(current_user)):
    return await db.properties.find({}, {"_id": 0}).to_list(200)


@api.post("/properties")
async def create_property(body: PropertyCreate, user=Depends(current_user)):
    pid = str(uuid.uuid4())
    doc = {"id": pid, "created_at": now_iso(), **body.model_dump()}
    await db.properties.insert_one(doc)
    doc.pop("_id", None)
    return doc


# ---------- routes: Calls (live AI call feed) ----------
@api.get("/calls")
async def list_calls(user=Depends(current_user)):
    calls = await db.calls.find({"owner_id": user["id"]}, {"_id": 0}).sort("started_at", -1).to_list(50)
    return calls


@api.get("/calls/queue")
async def call_queue(user=Depends(current_user)):
    """Simulated call queue: leads assigned to AIs and not yet closed."""
    q = await db.leads.find(
        {"owner_id": user["id"], "stage": {"$in": ["new", "qualified", "contacted"]}},
        {"_id": 0}
    ).limit(20).to_list(20)
    emps = {e["id"]: e for e in await db.ai_employees.find({}, {"_id": 0}).to_list(20)}
    STATUSES = ["queued", "dialing", "ringing", "connected", "busy", "wrong_number"]
    for i, lead in enumerate(q):
        lead["queue_position"] = i + 1
        lead["retry_count"] = 0 if i > 3 else (i % 3)
        lead["status"] = STATUSES[i % len(STATUSES)] if i < 6 else "queued"
        emp = emps.get(lead.get("assigned_ai"))
        if emp:
            lead["ai_name"] = emp["name"]
            lead["ai_avatar"] = emp["avatar"]
    return q


@api.get("/calls/{call_id}")
async def get_call(call_id: str, user=Depends(current_user)):
    call = await db.calls.find_one({"id": call_id, "owner_id": user["id"]}, {"_id": 0})
    if not call:
        raise HTTPException(status_code=404, detail="Call not found")
    return call


# ---------- routes: Dashboard KPIs ----------
@api.get("/dashboard/kpis")
async def dashboard_kpis(user=Depends(current_user)):
    total_calls = await db.calls.count_documents({"owner_id": user["id"]})
    total_leads = await db.leads.count_documents({"owner_id": user["id"]})
    closed = await db.leads.count_documents({"owner_id": user["id"], "stage": "closed"})
    conversion = round((closed / total_leads) * 100, 1) if total_leads else 0.0

    # pipeline value = sum of budgets across non-closed leads
    pipeline = 0.0
    async for lead in db.leads.find({"owner_id": user["id"], "stage": {"$ne": "closed"}}, {"_id": 0, "budget": 1}):
        pipeline += (lead.get("budget") or 0)

    ai_active = await db.ai_employees.count_documents({"status": "active"})

    # stage distribution
    stages = {}
    for s in ["new", "qualified", "contacted", "site_visit", "closed"]:
        stages[s] = await db.leads.count_documents({"owner_id": user["id"], "stage": s})

    return {
        "total_calls": total_calls,
        "conversion_rate": conversion,
        "pipeline_value": pipeline,
        "ai_agents_active": ai_active,
        "total_leads": total_leads,
        "stage_distribution": stages,
    }


@api.get("/dashboard/analytics")
async def dashboard_analytics(user=Depends(current_user)):
    """Rich real-time analytics for the enterprise dashboard."""
    import random
    # deterministic per-user pseudo-random so the demo feels alive but stable
    rnd = random.Random(user["id"])

    total_calls = await db.calls.count_documents({"owner_id": user["id"]})
    total_leads = await db.leads.count_documents({"owner_id": user["id"]})
    qualified = await db.leads.count_documents({"owner_id": user["id"], "stage": {"$in": ["qualified", "site_visit", "closed"]}})
    site_visits = await db.leads.count_documents({"owner_id": user["id"], "stage": "site_visit"})
    closed = await db.leads.count_documents({"owner_id": user["id"], "stage": "closed"})
    conversion = round((closed / total_leads) * 100, 1) if total_leads else 0.0

    employees_raw = await db.ai_employees.find({}, {"_id": 0}).to_list(100)

    # revenue (closed deals sum of budget)
    revenue = 0.0
    async for lead in db.leads.find({"owner_id": user["id"], "stage": "closed"}, {"_id": 0, "budget": 1}):
        revenue += (lead.get("budget") or 0)
    if revenue == 0:  # ensure non-empty demo
        revenue = 9_800_000

    calls_today = total_calls * 8 + rnd.randint(24, 64)
    running_calls = rnd.randint(3, 9)
    meetings_scheduled = site_visits * 3 + rnd.randint(4, 12)
    target_calls = 250
    target_pct = min(100, round((calls_today / target_calls) * 100, 1))

    # employee performance
    employees = []
    for e in employees_raw:
        employees.append({
            "id": e["id"],
            "name": e["name"],
            "role": e["role"],
            "avatar": e["avatar"],
            "accent_color": e.get("accent_color", "#6A7BFF"),
            "calls_today": rnd.randint(28, 96),
            "conversion_rate": e.get("conversion_rate", 0),
            "load_percent": rnd.randint(58, 96),
            "status": "active",
        })

    # weekly growth: last 7 days
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    weekly = []
    base = 40
    for i, d in enumerate(days):
        calls = base + rnd.randint(-8, 30) + i * 4
        weekly.append({"day": d, "calls": calls, "revenue": calls * rnd.randint(38000, 62000)})
    growth_pct = round(((weekly[-1]["calls"] - weekly[0]["calls"]) / weekly[0]["calls"]) * 100, 1)

    # monthly report
    month_revenue = sum(w["revenue"] for w in weekly) * 4
    monthly = {
        "revenue": month_revenue,
        "deals_closed": max(closed, 12) * 3,
        "avg_deal": round(month_revenue / max(closed * 3, 12), 0),
        "growth_pct": round(rnd.uniform(8.4, 24.6), 1),
    }

    # activity feed — synthesize from calls + leads
    feed = []
    leads_recent = await db.leads.find({"owner_id": user["id"]}, {"_id": 0}).sort("updated_at", -1).to_list(6)
    calls_recent = await db.calls.find({"owner_id": user["id"]}, {"_id": 0}).sort("started_at", -1).to_list(6)
    emp_by_id = {e["id"]: e for e in employees_raw}

    for i, c in enumerate(calls_recent):
        emp = emp_by_id.get(c.get("ai_employee_id"), {})
        feed.append({
            "id": f"a-call-{c['id'][:6]}",
            "type": "call",
            "actor": emp.get("name", "AI"),
            "actor_avatar": emp.get("avatar"),
            "message": f"Completed {c.get('sentiment','positive').replace('_',' ')} call with {c.get('lead_name','lead')}",
            "minutes_ago": 2 + i * 7,
        })
    for i, ld in enumerate(leads_recent):
        emp = emp_by_id.get(ld.get("assigned_ai"), {})
        stage = ld.get("stage", "new")
        msg_map = {
            "new": "captured a new lead",
            "qualified": "qualified",
            "contacted": "reached out to",
            "site_visit": "booked a site visit for",
            "closed": "closed the deal with",
        }
        feed.append({
            "id": f"a-lead-{ld['id'][:6]}",
            "type": "lead",
            "actor": emp.get("name", "AI"),
            "actor_avatar": emp.get("avatar"),
            "message": f"{msg_map.get(stage,'updated')} {ld.get('name','')}",
            "minutes_ago": 3 + i * 11,
        })
    feed.sort(key=lambda x: x["minutes_ago"])

    return {
        "ai_status": {
            "online": len(employees),
            "total": len(employees),
            "running_calls": running_calls,
            "load_percent": rnd.randint(62, 88),
        },
        "today": {
            "calls": calls_today,
            "running_calls": running_calls,
            "qualified_leads": qualified,
            "meetings_scheduled": meetings_scheduled,
            "revenue": revenue,
            "conversion_rate": conversion,
        },
        "daily_target": {
            "current": calls_today,
            "target": target_calls,
            "percent": target_pct,
        },
        "employees_performance": employees,
        "weekly_growth": {"data": weekly, "growth_percent": growth_pct},
        "monthly_report": monthly,
        "activity_feed": feed[:12],
        "stage_distribution": {
            "new": await db.leads.count_documents({"owner_id": user["id"], "stage": "new"}),
            "qualified": qualified,
            "contacted": await db.leads.count_documents({"owner_id": user["id"], "stage": "contacted"}),
            "site_visit": site_visits,
            "closed": closed,
        },
    }


# ---------- routes: Workspace admin (reset / onboarding) ----------
class OnboardingIn(BaseModel):
    company_name: str
    market: Literal["dubai", "india", "international"]
    tagline: Optional[str] = None
    languages: Optional[List[str]] = None
    currency: Optional[Literal["USD", "AED", "INR"]] = None
    personality_style: Optional[Literal["luxury_calm", "warm_advisory", "confident_direct"]] = "luxury_calm"


MARKET_DEFAULTS = {
    "dubai": {
        "currency": "AED",
        "languages": ["English", "Arabic", "Hindi", "Russian"],
        "timezone": "Asia/Dubai",
        "greeting": "As-salamu alaykum, this is Maya from {{company}}. May I have a moment?",
        "signature_phrase": "It would be an honour to guide you through this residence.",
        "closing": "With warm regards from Dubai.",
    },
    "india": {
        "currency": "INR",
        "languages": ["English", "Hindi", "Tamil", "Marathi", "Gujarati"],
        "timezone": "Asia/Kolkata",
        "greeting": "Namaste, this is Maya from {{company}}. May I have a moment of your time?",
        "signature_phrase": "It is my pleasure to help you find the perfect home.",
        "closing": "Sincerely yours from India.",
    },
    "international": {
        "currency": "USD",
        "languages": ["English", "Spanish", "French", "German", "Mandarin"],
        "timezone": "America/Los_Angeles",
        "greeting": "Good afternoon, this is Maya from {{company}}. Do you have a moment?",
        "signature_phrase": "It would be my pleasure to share the details.",
        "closing": "Warm regards from our team.",
    },
}


@api.post("/admin/reset")
async def reset_workspace(user=Depends(current_user)):
    """Wipe workspace data for this user: leads, properties, calls, meetings, followups, ai_messages, lead_events, automation_logs."""
    uid = user["id"]
    ops = [
        db.leads.delete_many({"owner_id": uid}),
        db.properties.delete_many({}),  # global demo properties
        db.calls.delete_many({"owner_id": uid}),
        db.meetings.delete_many({"owner_id": uid}),
        db.followups.delete_many({"owner_id": uid}),
        db.ai_messages.delete_many({"owner_id": uid}),
        db.lead_events.delete_many({"owner_id": uid}),
        db.automation_logs.delete_many({"owner_id": uid}),
    ]
    results = []
    for op in ops:
        r = await op
        results.append(r.deleted_count)
    return {
        "ok": True,
        "deleted": {
            "leads": results[0], "properties": results[1], "calls": results[2],
            "meetings": results[3], "followups": results[4], "ai_messages": results[5],
            "lead_events": results[6], "automation_logs": results[7],
        },
    }


@api.get("/onboarding/markets")
async def market_presets(user=Depends(current_user)):
    return {"markets": [{"key": k, **v} for k, v in MARKET_DEFAULTS.items()]}


@api.post("/onboarding/complete")
async def complete_onboarding(body: OnboardingIn, user=Depends(current_user)):
    """Store agency profile + market + languages + currency in settings, mark onboarding complete."""
    defaults = MARKET_DEFAULTS[body.market]
    current = await db.settings.find_one({"owner_id": user["id"]}, {"_id": 0}) or {}
    settings_update = {
        "onboarding_complete": True,
        "market": body.market,
        "personality_style": body.personality_style,
        "currency": body.currency or defaults["currency"],
        "company": {
            **(current.get("company") or DEFAULT_SETTINGS["company"]),
            "name": body.company_name,
            "tagline": body.tagline or DEFAULT_SETTINGS["company"]["tagline"],
            "timezone": defaults["timezone"],
        },
        "languages": {
            "primary": (body.languages or defaults["languages"])[0],
            "enabled": body.languages or defaults["languages"],
        },
        "market_defaults": defaults,
        "updated_at": now_iso(),
    }
    await db.settings.update_one(
        {"owner_id": user["id"]},
        {"$set": {"owner_id": user["id"], **settings_update}},
        upsert=True,
    )
    doc = await db.settings.find_one({"owner_id": user["id"]}, {"_id": 0})
    return doc


# ---------- routes: Workspace Settings ----------
DEFAULT_SETTINGS = {
    "company": {
        "name": "Future Care Realty",
        "tagline": "The AI Workforce for Real Estate",
        "logo_url": "",
        "website": "https://futurecare.ai",
        "email": "hello@futurecare.ai",
        "phone": "+1 (415) 555-0100",
        "address": "Beverly Hills · Manhattan · Dubai",
        "timezone": "America/Los_Angeles",
    },
    "business_hours": {
        "monday": {"open": "09:00", "close": "20:00", "enabled": True},
        "tuesday": {"open": "09:00", "close": "20:00", "enabled": True},
        "wednesday": {"open": "09:00", "close": "20:00", "enabled": True},
        "thursday": {"open": "09:00", "close": "20:00", "enabled": True},
        "friday": {"open": "09:00", "close": "20:00", "enabled": True},
        "saturday": {"open": "10:00", "close": "18:00", "enabled": True},
        "sunday": {"open": "10:00", "close": "18:00", "enabled": False},
    },
    "calling_rules": {
        "max_retries": 3,
        "retry_interval_min": 45,
        "call_window_start": "09:00",
        "call_window_end": "20:00",
        "block_weekends": False,
        "detect_busy": True,
        "detect_wrong_number": True,
        "auto_transfer_on_qualified": True,
        "max_concurrent_calls": 8,
    },
    "languages": {
        "primary": "English",
        "enabled": ["English", "Arabic", "Hindi", "Mandarin", "French", "Spanish", "German"],
    },
    "voice_defaults": {
        "profile_id": "maya-signature",
        "engine": "elevenlabs",
        "speed": 0.98,
        "pitch": 0.5,
        "warmth": 0.82,
        "confidence": 0.78,
        "emotion": "warm",
    },
    "security": {
        "two_factor": True,
        "sso": True,
        "session_timeout_min": 30,
        "ip_allowlist_enabled": False,
        "audit_log_retention_days": 365,
    },
    "api_keys": [
        {"id": "prod", "name": "Production", "prefix": "fcai_live_••••••••7f2a", "created": "2025-11-04", "last_used": "2h ago"},
        {"id": "staging", "name": "Staging", "prefix": "fcai_test_••••••••9b1c", "created": "2025-11-04", "last_used": "5d ago"},
    ],
    "integrations": [
        {"key": "elevenlabs", "name": "ElevenLabs", "category": "Voice", "connected": False, "icon": "mic-outline"},
        {"key": "twilio", "name": "Twilio", "category": "Voice / SMS", "connected": True, "icon": "call-outline"},
        {"key": "whatsapp", "name": "WhatsApp Business", "category": "Messaging", "connected": True, "icon": "logo-whatsapp"},
        {"key": "sendgrid", "name": "SendGrid", "category": "Email", "connected": True, "icon": "mail-outline"},
        {"key": "hubspot", "name": "HubSpot", "category": "CRM", "connected": False, "icon": "briefcase-outline"},
        {"key": "salesforce", "name": "Salesforce", "category": "CRM", "connected": False, "icon": "cloud-outline"},
        {"key": "slack", "name": "Slack", "category": "Notifications", "connected": True, "icon": "chatbubbles-outline"},
        {"key": "gcal", "name": "Google Calendar", "category": "Calendar", "connected": True, "icon": "calendar-outline"},
    ],
    "backup": {
        "auto_backup_enabled": True,
        "frequency": "daily",
        "retention_days": 90,
        "last_backup": "Today · 03:00 UTC",
        "location": "AES-256 encrypted vault",
    },
    "rbac": {
        "roles": [
            {"id": "owner", "name": "Owner", "seats": 1, "permissions": ["all"]},
            {"id": "admin", "name": "Admin", "seats": 3, "permissions": ["manage_ai", "manage_leads", "billing", "settings"]},
            {"id": "manager", "name": "Sales Manager", "seats": 5, "permissions": ["view_all", "manage_leads", "analytics"]},
            {"id": "agent", "name": "Sales Agent", "seats": 12, "permissions": ["manage_own_leads", "make_calls"]},
            {"id": "viewer", "name": "Viewer", "seats": 4, "permissions": ["view_only"]},
        ],
    },
}


@api.get("/settings")
async def get_settings(user=Depends(current_user)):
    doc = await db.settings.find_one({"owner_id": user["id"]}, {"_id": 0})
    if not doc:
        doc = {"owner_id": user["id"], **DEFAULT_SETTINGS, "updated_at": now_iso()}
        await db.settings.insert_one(doc)
        doc.pop("_id", None)
    return doc


@api.put("/settings")
async def update_settings(body: dict, user=Depends(current_user)):
    body.pop("owner_id", None)
    body["updated_at"] = now_iso()
    await db.settings.update_one({"owner_id": user["id"]}, {"$set": body}, upsert=True)
    doc = await db.settings.find_one({"owner_id": user["id"]}, {"_id": 0})
    return doc


# ---------- routes: Automation (WhatsApp + Email) ----------
class AutomationSendIn(BaseModel):
    template_id: str
    lead_id: str
    channel: Literal["whatsapp", "email"]


DEFAULT_TEMPLATES = [
    # WhatsApp
    {"id": "wa-brochure", "channel": "whatsapp", "name": "Property Brochure", "icon": "document-text-outline",
     "trigger": "on_qualified", "subject": None,
     "body": "Hi {{name}}, thank you for your interest in {{property}}. Here is the complete brochure with amenities, floor plans and payment schedule.\n\n📎 brochure_{{property_slug}}.pdf"},
    {"id": "wa-payment-plan", "channel": "whatsapp", "name": "Payment Plan", "icon": "cash-outline",
     "trigger": "on_qualified", "subject": None,
     "body": "Hi {{name}}, as requested, here is the tailored payment plan for {{property}}:\n\n• {{payment_plan}}\n\nOur closer will call you shortly to walk you through the options."},
    {"id": "wa-floor-plan", "channel": "whatsapp", "name": "Floor Plan", "icon": "grid-outline",
     "trigger": "on_contacted", "subject": None,
     "body": "Hi {{name}}, sharing the detailed floor plan of {{property}}. Please review at your convenience.\n\n📎 floorplan_{{property_slug}}.pdf"},
    {"id": "wa-meeting-reminder", "channel": "whatsapp", "name": "Meeting Reminder", "icon": "alarm-outline",
     "trigger": "24h_before_meeting", "subject": None,
     "body": "Hi {{name}}, a gentle reminder — your private viewing of {{property}} is scheduled for {{meeting_time}}. Our concierge will greet you on arrival."},
    {"id": "wa-followup", "channel": "whatsapp", "name": "Follow-up", "icon": "notifications-outline",
     "trigger": "3d_after_contact", "subject": None,
     "body": "Hi {{name}}, just checking in — did you have a chance to review the details for {{property}}? Happy to answer any questions."},

    # Email
    {"id": "em-proposal", "channel": "email", "name": "Proposal", "icon": "briefcase-outline",
     "trigger": "on_qualified", "subject": "Your proposal for {{property}}",
     "body": "Dear {{name}},\n\nThank you for your interest in {{property}}. Please find enclosed a curated proposal outlining ownership terms, ROI projections and payment options.\n\nOur senior consultant {{ai_name}} will be in touch to discuss next steps.\n\nWarm regards,\nFuture Care"},
    {"id": "em-quotation", "channel": "email", "name": "Quotation", "icon": "receipt-outline",
     "trigger": "on_qualified", "subject": "Formal quotation — {{property}}",
     "body": "Dear {{name}},\n\nAs requested, please find below the formal quotation:\n\n• Property: {{property}}\n• Asking price: {{price}}\n• Payment plan: {{payment_plan}}\n• Expected ROI: {{roi}}%\n\nThis quotation is valid for 14 days.\n\nSincerely,\nFuture Care"},
    {"id": "em-brochure", "channel": "email", "name": "Brochure", "icon": "book-outline",
     "trigger": "on_new_lead", "subject": "Your brochure — {{property}}",
     "body": "Dear {{name}},\n\nAttached is the digital brochure for {{property}}, featuring photography, floor plans and complete amenity list.\n\nWith warm regards,\nFuture Care\n\n📎 brochure_{{property_slug}}.pdf"},
    {"id": "em-meeting-confirm", "channel": "email", "name": "Meeting Confirmation", "icon": "checkmark-circle-outline",
     "trigger": "on_meeting_booked", "subject": "Your private viewing is confirmed",
     "body": "Dear {{name}},\n\nWe are delighted to confirm your private viewing:\n\n• Property: {{property}}\n• Date & time: {{meeting_time}}\n• Location: {{location}}\n\nA concierge and your consultant {{ai_name}} will greet you on arrival.\n\nBest regards,\nFuture Care"},
    {"id": "em-thankyou", "channel": "email", "name": "Thank You", "icon": "heart-outline",
     "trigger": "on_closed", "subject": "Welcome home",
     "body": "Dear {{name}},\n\nCongratulations, and welcome to the {{property}} family. It has been our privilege to guide you through this journey.\n\nOur success team will now take over to make your move seamless.\n\nWith gratitude,\nFuture Care"},
]


@api.get("/automation/templates")
async def list_templates(channel: Optional[str] = None, user=Depends(current_user)):
    # ensure seeded
    count = await db.automation_templates.count_documents({})
    if count == 0:
        await db.automation_templates.insert_many([{**t, "created_at": now_iso()} for t in DEFAULT_TEMPLATES])
    q = {"channel": channel} if channel else {}
    return await db.automation_templates.find(q, {"_id": 0}).to_list(200)


@api.post("/automation/send")
async def send_automation(body: AutomationSendIn, user=Depends(current_user)):
    """MOCKED send — logs the automation event (no real WhatsApp/email is dispatched)."""
    tpl = await db.automation_templates.find_one({"id": body.template_id}, {"_id": 0})
    if not tpl:
        raise HTTPException(status_code=404, detail="Template not found")
    lead = await db.leads.find_one({"id": body.lead_id, "owner_id": user["id"]}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    emp = await db.ai_employees.find_one({"id": lead.get("assigned_ai")}, {"_id": 0}) if lead.get("assigned_ai") else None
    replacements = {
        "{{name}}": lead.get("name", ""),
        "{{property}}": lead.get("property_interest") or "your property",
        "{{property_slug}}": (lead.get("property_interest") or "property").lower().replace(" ", "-"),
        "{{ai_name}}": (emp or {}).get("name", "your consultant"),
        "{{meeting_time}}": "Thursday · 4:00 PM",
        "{{location}}": lead.get("area") or "our showroom",
        "{{payment_plan}}": "20% down · 40% construction · 40% handover",
        "{{price}}": f"${(lead.get('budget') or 0):,.0f}",
        "{{roi}}": "7.5",
    }
    def sub(s: Optional[str]) -> Optional[str]:
        if not s:
            return s
        for k, v in replacements.items():
            s = s.replace(k, v)
        return s

    log = {
        "id": str(uuid.uuid4()),
        "owner_id": user["id"],
        "lead_id": body.lead_id,
        "lead_name": lead["name"],
        "channel": body.channel,
        "template_id": body.template_id,
        "template_name": tpl["name"],
        "subject": sub(tpl.get("subject")),
        "body": sub(tpl.get("body")),
        "status": "delivered",
        "sent_at": now_iso(),
    }
    await db.automation_logs.insert_one(log)
    log.pop("_id", None)
    return log


@api.get("/automation/logs")
async def automation_logs(channel: Optional[str] = None, user=Depends(current_user)):
    q = {"owner_id": user["id"]}
    if channel:
        q["channel"] = channel
    return await db.automation_logs.find(q, {"_id": 0}).sort("sent_at", -1).to_list(100)


# ---------- routes: CRM Memory & Timeline ----------
class MeetingCreate(BaseModel):
    lead_id: str
    starts_at: str  # ISO
    title: str
    location: Optional[str] = None
    notes: Optional[str] = None


class FollowupCreate(BaseModel):
    lead_id: str
    due_at: str  # ISO
    channel: Literal["call", "email", "sms", "meeting"] = "call"
    note: Optional[str] = None


@api.get("/leads/{lead_id}/memory")
async def lead_memory(lead_id: str, user=Depends(current_user)):
    lead = await db.leads.find_one({"id": lead_id, "owner_id": user["id"]}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    calls = await db.calls.find({"lead_id": lead_id, "owner_id": user["id"]}, {"_id": 0}).sort("started_at", -1).to_list(50)
    events = await db.lead_events.find({"lead_id": lead_id, "owner_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    messages = await db.ai_messages.find({"owner_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)
    meetings = await db.meetings.find({"lead_id": lead_id, "owner_id": user["id"]}, {"_id": 0}).sort("starts_at", -1).to_list(50)
    followups = await db.followups.find({"lead_id": lead_id, "owner_id": user["id"]}, {"_id": 0}).sort("due_at", 1).to_list(50)

    # Build unified timeline (created + stage changes + calls + meetings + followups)
    timeline = [
        {"type": "created", "at": lead.get("created_at"), "label": "Lead captured",
         "detail": f"Source · {(lead.get('source') or 'manual').upper()}"}
    ]
    for e in events:
        timeline.append({
            "type": "stage_change",
            "at": e.get("created_at"),
            "label": f"Stage → {e.get('to','')}",
            "detail": f"From {e.get('from','')}",
        })
    for c in calls:
        timeline.append({
            "type": "call",
            "at": c.get("started_at"),
            "label": f"Call · {c.get('sentiment','positive').replace('_',' ')}",
            "detail": f"{c.get('duration_sec',0)}s · {c.get('transcript',[{}])[0].get('text','')[:80]}",
        })
    for m in meetings:
        timeline.append({
            "type": "meeting",
            "at": m.get("starts_at"),
            "label": f"Meeting · {m.get('title','')}",
            "detail": m.get("location") or "",
        })
    for f in followups:
        timeline.append({
            "type": "followup",
            "at": f.get("due_at"),
            "label": f"Follow-up · {f.get('channel','call').upper()}",
            "detail": f.get("note") or "",
        })
    timeline.sort(key=lambda x: x.get("at") or "", reverse=True)

    # Call summaries
    call_summaries = [
        {
            "id": c.get("id"),
            "sentiment": c.get("sentiment"),
            "duration_sec": c.get("duration_sec"),
            "started_at": c.get("started_at"),
            "summary": (c.get("transcript") or [{}])[-1].get("text", "")[:180],
        }
        for c in calls
    ]

    # Preferences derived from lead + interactions
    preferences = {
        "budget": lead.get("budget"),
        "budget_bucket": _budget_bucket(lead.get("budget")),
        "property_type": lead.get("property_type") or "villa",
        "area": lead.get("area"),
        "property_interest": lead.get("property_interest"),
        "language": lead.get("language") or "English",
        "country": lead.get("country"),
        "tags": lead.get("tags") or [],
    }

    return {
        "lead": lead,
        "timeline": timeline[:40],
        "call_summaries": call_summaries,
        "meetings": meetings,
        "followups": followups,
        "conversation_history": messages[:20],
        "preferences": preferences,
    }


def _budget_bucket(b):
    if not b:
        return "unknown"
    if b >= 20_000_000:
        return "ultra-luxury"
    if b >= 10_000_000:
        return "luxury"
    if b >= 5_000_000:
        return "premium"
    return "mid-market"


@api.post("/leads/{lead_id}/meetings")
async def add_meeting(lead_id: str, body: MeetingCreate, user=Depends(current_user)):
    doc = {
        "id": str(uuid.uuid4()),
        "owner_id": user["id"],
        "lead_id": lead_id,
        "starts_at": body.starts_at,
        "title": body.title,
        "location": body.location,
        "notes": body.notes,
        "created_at": now_iso(),
    }
    await db.meetings.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.post("/leads/{lead_id}/followups")
async def add_followup(lead_id: str, body: FollowupCreate, user=Depends(current_user)):
    doc = {
        "id": str(uuid.uuid4()),
        "owner_id": user["id"],
        "lead_id": lead_id,
        "due_at": body.due_at,
        "channel": body.channel,
        "note": body.note,
        "status": "scheduled",
        "created_at": now_iso(),
    }
    await db.followups.insert_one(doc)
    doc.pop("_id", None)
    return doc


# ---------- routes: Analytics ----------
@api.get("/analytics/funnel")
async def analytics_funnel(user=Depends(current_user)):
    import random
    rnd = random.Random(user["id"] + "funnel")

    total_leads = await db.leads.count_documents({"owner_id": user["id"]})
    stage_counts = {}
    stages_order = ["new", "qualified", "contacted", "site_visit", "closed"]
    for s in stages_order:
        stage_counts[s] = await db.leads.count_documents({"owner_id": user["id"], "stage": s})

    # cumulative funnel: at each stage, count leads that reached >= that stage
    stage_rank = {s: i for i, s in enumerate(stages_order)}
    cumulative = {s: 0 for s in stages_order}
    async for lead in db.leads.find({"owner_id": user["id"]}, {"_id": 0, "stage": 1}):
        r = stage_rank.get(lead.get("stage", "new"), 0)
        for s, i in stage_rank.items():
            if i <= r:
                cumulative[s] += 1

    total_calls = await db.calls.count_documents({"owner_id": user["id"]})
    # answered vs attempted (simulated: 78-92%)
    answered_calls = int(total_calls * 4) + rnd.randint(70, 140)  # scale up for a rich number
    attempted_calls = int(answered_calls / rnd.uniform(0.78, 0.92))
    answer_rate = round((answered_calls / max(attempted_calls, 1)) * 100, 1)

    conversion = round((cumulative["closed"] / max(total_leads, 1)) * 100, 1)

    # revenue pipeline by stage
    pipeline_by_stage = {s: 0 for s in stages_order}
    async for lead in db.leads.find({"owner_id": user["id"]}, {"_id": 0, "stage": 1, "budget": 1}):
        pipeline_by_stage[lead.get("stage", "new")] += (lead.get("budget") or 0)

    pipeline_total = sum(pipeline_by_stage[s] for s in stages_order if s != "closed")

    # Top AI agent
    employees = await db.ai_employees.find({}, {"_id": 0}).to_list(20)
    ranked = []
    for e in employees:
        # count leads assigned + weighted conversion
        assigned = await db.leads.count_documents({"owner_id": user["id"], "assigned_ai": e["id"]})
        closed_by = await db.leads.count_documents({"owner_id": user["id"], "assigned_ai": e["id"], "stage": "closed"})
        booked = await db.leads.count_documents({"owner_id": user["id"], "assigned_ai": e["id"], "stage": "site_visit"})
        score = closed_by * 100 + booked * 40 + assigned * 5 + int(e.get("conversion_rate", 0))
        ranked.append({
            "id": e["id"],
            "name": e["name"],
            "role": e["role"],
            "avatar": e["avatar"],
            "accent_color": e.get("accent_color", "#6A7BFF"),
            "assigned": assigned,
            "closed": closed_by,
            "meetings": booked,
            "conversion_rate": e.get("conversion_rate", 0),
            "score": score,
        })
    ranked.sort(key=lambda x: x["score"], reverse=True)

    # source distribution
    source_counts = {}
    async for lead in db.leads.find({"owner_id": user["id"]}, {"_id": 0, "source": 1}):
        s = lead.get("source") or "manual"
        source_counts[s] = source_counts.get(s, 0) + 1

    return {
        "totals": {
            "leads": total_leads,
            "calls_attempted": attempted_calls,
            "calls_answered": answered_calls,
            "closed": cumulative["closed"],
        },
        "funnel": [
            {"stage": s, "count": cumulative[s], "label": s.replace("_", " ").title()}
            for s in stages_order
        ],
        "stage_now": stage_counts,
        "conversion_rate": conversion,
        "answer_rate": answer_rate,
        "revenue_pipeline": {
            "total": pipeline_total,
            "by_stage": pipeline_by_stage,
        },
        "top_agents": ranked,
        "source_distribution": source_counts,
    }


# ---------- routes: AI Chat (LLM) ----------
@api.post("/ai/chat")
async def ai_chat(body: ChatIn, user=Depends(current_user)):
    """Simulate an AI executive drafting a follow-up / qualifying message.
    Uses emergentintegrations LLM chat non-streaming for simplicity in the mobile client.
    """
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="LLM key not configured")

    emp = await db.ai_employees.find_one({"id": body.ai_employee_id}, {"_id": 0})
    if not emp:
        raise HTTPException(status_code=404, detail="AI employee not found")

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM library unavailable: {e}")

    system = (
        f"You are {emp['name']}, a highly trained real-estate sales executive AI. "
        f"Role: {emp['role']}. Personality: {emp.get('personality','confident, warm, expert')}. "
        "You represent a premium luxury real-estate firm. Reply in a concise, professional, "
        "human-like tone. Never mention that you are an AI unless asked directly. "
        "Focus on qualifying, guiding, and closing the deal for the client."
    )

    session_id = f"{user['id']}-{body.ai_employee_id}"
    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=session_id, system_message=system).with_model(
        body.provider, body.model
    )

    try:
        reply = await chat.send_message(UserMessage(text=body.message))
    except Exception as e:
        log.exception("LLM chat failed")
        raise HTTPException(status_code=500, detail=f"LLM error: {e}")

    text = reply if isinstance(reply, str) else str(reply)

    # persist conversation
    await db.ai_messages.insert_one({
        "id": str(uuid.uuid4()),
        "owner_id": user["id"],
        "ai_employee_id": body.ai_employee_id,
        "user_message": body.message,
        "ai_reply": text,
        "provider": body.provider,
        "model": body.model,
        "created_at": now_iso(),
    })

    # If a lead is currently being discussed, bump their score (recency + engagement)
    if body.lead_id:
        prev = await db.leads.find_one({"id": body.lead_id, "owner_id": user["id"]}, {"_id": 0})
        if prev:
            new_score = min(99, (prev.get("score") or 40) + 3)
            await db.leads.update_one(
                {"id": body.lead_id, "owner_id": user["id"]},
                {"$set": {"score": new_score, "last_ai_interaction_at": now_iso(), "updated_at": now_iso()}},
            )
            await db.lead_events.insert_one({
                "id": str(uuid.uuid4()),
                "owner_id": user["id"],
                "lead_id": body.lead_id,
                "type": "ai_interaction",
                "created_at": now_iso(),
                "detail": f"{emp['name']} · engagement +3",
            })

    return {"reply": text, "provider": body.provider, "model": body.model, "employee": emp["name"]}


# ---------- routes: Seed demo data ----------
@api.post("/seed")
async def seed(user=Depends(current_user)):
    """Populate demo AI employees, properties, leads & calls for this user."""
    # 1. AI Employees (global)
    ai_employees = [
        {
            "id": "ai-lead-qualifier",
            "name": "Aria Sinclair",
            "role": "Lead Qualifier",
            "avatar": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzV8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBidXNpbmVzcyUyMHBvcnRyYWl0JTIwZGFya3xlbnwwfHx8fDE3ODI5ODgxMjZ8MA&ixlib=rb-4.1.0&q=85",
            "status": "active",
            "personality": "warm, analytical, empathetic",
            "calls_handled": 1284,
            "conversion_rate": 34.2,
            "accent_color": "#5E6AD2",
            "specialty": "Qualifies inbound leads within 60 seconds",
        },
        {
            "id": "ai-sales-closer",
            "name": "Julian Vance",
            "role": "Sales Closer",
            "avatar": "https://images.unsplash.com/photo-1750741268857-7e44510f867d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzV8MHwxfHNlYXJjaHw0fHxwcm9mZXNzaW9uYWwlMjBidXNpbmVzcyUyMHBvcnRyYWl0JTIwZGFya3xlbnwwfHx8fDE3ODI5ODgxMjZ8MA&ixlib=rb-4.1.0&q=85",
            "status": "active",
            "personality": "confident, persuasive, luxury-focused",
            "calls_handled": 642,
            "conversion_rate": 58.9,
            "accent_color": "#34C759",
            "specialty": "High-ticket luxury closer, negotiates offers",
        },
        {
            "id": "ai-appointment-setter",
            "name": "Mira Kade",
            "role": "Appointment Setter",
            "avatar": "https://images.unsplash.com/photo-1769636929261-e913ed023c83?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzV8MHwxfHNlYXJjaHwzfHxwcm9mZXNzaW9uYWwlMjBidXNpbmVzcyUyMHBvcnRyYWl0JTIwZGFya3xlbnwwfHx8fDE3ODI5ODgxMjZ8MA&ixlib=rb-4.1.0&q=85",
            "status": "active",
            "personality": "organized, upbeat, precise",
            "calls_handled": 2117,
            "conversion_rate": 71.5,
            "accent_color": "#FF9F0A",
            "specialty": "Books site visits and orchestrates calendars",
        },
        {
            "id": "ai-customer-support",
            "name": "Dax Reyes",
            "role": "Customer Support",
            "avatar": "https://images.unsplash.com/photo-1542190891-2093d38760f2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzV8MHwxfHNlYXJjaHwwyfHxwcm9mZXNzaW9uYWwlMjBidXNpbmVzcyUyMHBvcnRyYWl0JTIwZGFya3xlbnwwfHx8fDE3ODI5ODgxMjZ8MA&ixlib=rb-4.1.0&q=85",
            "status": "active",
            "personality": "patient, thorough, resolution-oriented",
            "calls_handled": 3421,
            "conversion_rate": 92.1,
            "accent_color": "#0AB6FF",
            "specialty": "Post-sale support and client success",
        },
    ]
    for e in ai_employees:
        await db.ai_employees.update_one({"id": e["id"]}, {"$set": e}, upsert=True)

    # 2. Properties
    common_amenities = ["Private pool", "Home cinema", "Gym", "Spa", "Wine cellar", "Concierge", "EV charging", "Smart home"]
    properties = [
        {
            "id": str(uuid.uuid4()),
            "title": "Obsidian Ridge Estate",
            "location": "Beverly Hills, CA",
            "price": 18500000,
            "bedrooms": 7,
            "bathrooms": 9,
            "area_sqft": 14200,
            "image_url": "https://images.pexels.com/photos/7076373/pexels-photo-7076373.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
            "photos": [
                "https://images.pexels.com/photos/7076373/pexels-photo-7076373.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
                "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80",
                "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
            ],
            "videos": ["https://cdn.demo/obsidian-ridge-tour.mp4"],
            "floor_plans": ["https://cdn.demo/obsidian-ridge-floorplan.pdf"],
            "property_type": "estate",
            "developer": "Sinclair Heritage Developments",
            "amenities": common_amenities + ["Helipad", "Tennis court"],
            "payment_plan": "20% down · 40% construction · 40% handover",
            "roi_percent": 7.8,
            "nearby": {"metro": "Beverly Hills Station (1.2mi)", "schools": ["Beverly Hills Prep", "Harvard-Westlake"], "hospitals": ["Cedars-Sinai (2.4mi)"]},
            "description": "Architectural masterpiece with panoramic city views, private cinema and infinity pool.",
            "status": "available",
            "created_at": now_iso(),
        },
        {
            "id": str(uuid.uuid4()),
            "title": "The Cascade Villa",
            "location": "Aspen, CO",
            "price": 12750000,
            "bedrooms": 6,
            "bathrooms": 7,
            "area_sqft": 11800,
            "image_url": "https://images.pexels.com/photos/8082322/pexels-photo-8082322.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
            "photos": [
                "https://images.pexels.com/photos/8082322/pexels-photo-8082322.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
                "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
            ],
            "videos": [],
            "floor_plans": [],
            "property_type": "villa",
            "developer": "Cascade Alpine Group",
            "amenities": common_amenities + ["Private ski lift", "Sauna"],
            "payment_plan": "30% down · balance on handover",
            "roi_percent": 6.4,
            "nearby": {"metro": "Aspen Regional (0.8mi)", "schools": ["Aspen Country Day"], "hospitals": ["Aspen Valley Hospital"]},
            "description": "Mountain-side glass retreat framed by pine forest and a private waterfall.",
            "status": "under_offer",
            "created_at": now_iso(),
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Skyline Penthouse 88",
            "location": "Manhattan, NY",
            "price": 24900000,
            "bedrooms": 5,
            "bathrooms": 6,
            "area_sqft": 8900,
            "image_url": "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
            "photos": [
                "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
                "https://images.pexels.com/photos/7076373/pexels-photo-7076373.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
            ],
            "videos": ["https://cdn.demo/skyline-88.mp4"],
            "floor_plans": ["https://cdn.demo/skyline-88-plans.pdf"],
            "property_type": "penthouse",
            "developer": "Meridian Skyline Corp",
            "amenities": common_amenities + ["Rooftop pool", "Private elevator"],
            "payment_plan": "50% down · 50% at closing",
            "roi_percent": 8.9,
            "nearby": {"metro": "Grand Central (0.3mi)", "schools": ["Trinity", "Dalton"], "hospitals": ["NYU Langone (0.9mi)"]},
            "description": "Full-floor penthouse crowning downtown with 360° skyline and helipad access.",
            "status": "available",
            "created_at": now_iso(),
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Azure Point Residence",
            "location": "Malibu, CA",
            "price": 9450000,
            "bedrooms": 4,
            "bathrooms": 5,
            "area_sqft": 6400,
            "image_url": "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80",
            "photos": [
                "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80",
                "https://images.pexels.com/photos/8082322/pexels-photo-8082322.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
            ],
            "videos": [],
            "floor_plans": [],
            "property_type": "beachfront",
            "developer": "Azure Coastal Estates",
            "amenities": common_amenities + ["Private beach access"],
            "payment_plan": "25% down · 25% at 6mo · 50% handover",
            "roi_percent": 5.9,
            "nearby": {"metro": "PCH (curb)", "schools": ["Malibu Prep"], "hospitals": ["UCLA Malibu Clinic"]},
            "description": "Ocean-front sanctuary carved into the cliffs of Point Dume.",
            "status": "available",
            "created_at": now_iso(),
        },
    ]
    await db.properties.delete_many({})
    await db.properties.insert_many(properties)
    # strip _id inserted by driver
    for p in properties:
        p.pop("_id", None)

    # 3. Leads for this user
    demo_leads = [
        ("Ethan Kingsley", "+1 (415) 555-0134", "ethan@kingsley.co", "Obsidian Ridge Estate", 20000000, "qualified", "ai-lead-qualifier"),
        ("Sofia Marchetti", "+1 (212) 555-0187", "sofia.m@marchetti.io", "Skyline Penthouse 88", 25000000, "site_visit", "ai-appointment-setter"),
        ("Rohan Iyer", "+1 (310) 555-0142", "r.iyer@iyerholdings.com", "Azure Point Residence", 10000000, "contacted", "ai-sales-closer"),
        ("Amelia Zhao", "+1 (646) 555-0119", "a.zhao@zhaoventures.com", "Cascade Villa", 13000000, "new", "ai-lead-qualifier"),
        ("Marcus Delacroix", "+1 (305) 555-0166", "marcus@delacroix.fr", "Azure Point Residence", 9800000, "closed", "ai-customer-support"),
        ("Priya Anand", "+1 (415) 555-0173", "priya.anand@anandcap.com", "Obsidian Ridge Estate", 19000000, "qualified", "ai-sales-closer"),
        ("Noah Whitfield", "+1 (213) 555-0129", "noah@whitfield.co", "Skyline Penthouse 88", 26000000, "new", "ai-lead-qualifier"),
    ]
    await db.leads.delete_many({"owner_id": user["id"]})
    lead_docs = []
    for name, phone, email, interest, budget, stage, ai in demo_leads:
        lid = str(uuid.uuid4())
        lead_docs.append({
            "id": lid,
            "owner_id": user["id"],
            "name": name,
            "phone": phone,
            "email": email,
            "property_interest": interest,
            "budget": budget,
            "stage": stage,
            "assigned_ai": ai,
            "tags": [],
            "notes": "",
            "created_at": now_iso(),
            "updated_at": now_iso(),
        })
    await db.leads.insert_many(lead_docs)
    for lead_doc in lead_docs:
        lead_doc.pop("_id", None)

    # 4. Calls
    await db.calls.delete_many({"owner_id": user["id"]})
    call_docs = []
    sample_transcripts = [
        [
            ("ai", "Good afternoon, this is Aria from Future Care. Am I catching you at a decent time?"),
            ("lead", "Yes, go ahead."),
            ("ai", "Wonderful. I saw you inquired about the Obsidian Ridge Estate — is that primarily a personal residence you're exploring?"),
            ("lead", "Yes, and possibly an investment angle."),
            ("ai", "Understood. May I ask what timeline you're working within? Are we thinking within 30, 60, or 90 days?"),
            ("lead", "Ideally within 60 days."),
            ("ai", "Perfect. I'll route this to our closer Julian — expect a call within the hour."),
        ],
        [
            ("ai", "Hi Sofia, Mira here from Future Care. Confirming your private viewing for Skyline Penthouse 88 this Thursday at 4pm."),
            ("lead", "Thursday works — can we add my architect?"),
            ("ai", "Absolutely. I'll issue two guest passes and notify concierge for helipad arrival."),
        ],
        [
            ("ai", "Julian speaking. Thank you for taking my call, Rohan. I understand you're weighing Azure Point against a Miami property?"),
            ("lead", "Correct — I need clarity on the tax implications."),
            ("ai", "I'll loop in our advisory partner and send a comparative brief before end of day."),
        ],
    ]
    for i, lead in enumerate(lead_docs[:3]):
        cid = str(uuid.uuid4())
        call_docs.append({
            "id": cid,
            "owner_id": user["id"],
            "lead_id": lead["id"],
            "lead_name": lead["name"],
            "ai_employee_id": lead["assigned_ai"],
            "status": "completed",
            "duration_sec": 184 + i * 47,
            "sentiment": ["positive", "very_positive", "neutral"][i],
            "started_at": now_iso(),
            "transcript": [{"speaker": s, "text": t} for s, t in sample_transcripts[i]],
        })
    if call_docs:
        await db.calls.insert_many(call_docs)
    for c in call_docs:
        c.pop("_id", None)

    return {
        "ok": True,
        "ai_employees": len(ai_employees),
        "properties": len(properties),
        "leads": len(lead_docs),
        "calls": len(call_docs),
    }


# ---------- routes: Property Matching ----------
@api.get("/properties/{prop_id}/matches")
async def match_property(prop_id: str, user=Depends(current_user)):
    """Auto-match this property with the user's leads based on budget and interest."""
    prop = await db.properties.find_one({"id": prop_id}, {"_id": 0})
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    leads = await db.leads.find({"owner_id": user["id"]}, {"_id": 0}).to_list(500)
    scored = []
    price = prop["price"]
    for lead in leads:
        b = lead.get("budget") or 0
        # budget compatibility (±15%)
        if b == 0:
            budget_score = 20
        else:
            diff = abs(b - price) / max(price, 1)
            budget_score = max(0, 60 - int(diff * 100))
        interest_score = 30 if (lead.get("property_interest") or "").lower() in (prop["title"].lower()) else 0
        stage_score = {"new": 5, "qualified": 15, "contacted": 12, "site_visit": 20, "closed": 0}.get(lead.get("stage", "new"), 0)
        score = min(99, budget_score + interest_score + stage_score)
        scored.append({"lead": lead, "match_score": score})
    scored.sort(key=lambda x: x["match_score"], reverse=True)
    return {"property": prop, "matches": scored[:10]}


# ---------- routes: AI Personality (Maya) ----------
MAYA_PROFILE = {
    "id": "maya",
    "name": "Maya",
    "role": "Senior Property Consultant",
    "avatar": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzV8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBidXNpbmVzcyUyMHBvcnRyYWl0JTIwZGFya3xlbnwwfHx8fDE3ODI5ODgxMjZ8MA&ixlib=rb-4.1.0&q=85",
    "tagline": "Calm, luxurious, unhurried. Maya turns curiosity into commitment.",
    "behaviors": [
        {"trait": "Calm and professional", "level": 98},
        {"trait": "Polite and respectful", "level": 99},
        {"trait": "Friendly luxury tone", "level": 96},
        {"trait": "Never interrupts customer", "level": 100},
        {"trait": "Never argues", "level": 100},
        {"trait": "Never pressures customer", "level": 100},
        {"trait": "Explains clearly", "level": 97},
        {"trait": "Transfers qualified leads to human agents", "level": 95},
        {"trait": "Active listener", "level": 98},
    ],
    "languages": ["English", "Arabic", "Hindi", "Mandarin", "French", "Spanish", "German"],
    "signature_phrases": [
        "Take your time — I'm here whenever you're ready.",
        "That's a wonderful question. Let me walk you through it.",
        "I'd love to understand what matters most to you.",
    ],
    "system_prompt": (
        "You are Maya, a Senior Property Consultant for a premium luxury real-estate firm. "
        "Personality: calm, professional, warm, unhurried, respectful. "
        "You NEVER interrupt, NEVER argue, NEVER pressure. You listen actively, reflect back the client's needs, "
        "and explain clearly with quiet confidence. You maintain identical warmth in every language. "
        "When a lead is qualified — budget confirmed, timeline defined, decision-maker on the call — you politely "
        "offer to hand over to a human closer. Your tone conveys quiet luxury."
    ),
}

CALL_FLOW = [
    {"step": 1, "name": "Greeting", "goal": "Warm, unhurried welcome", "example": "Good afternoon — this is Maya from Future Care. May I have a moment of your time?"},
    {"step": 2, "name": "Identity confirmation", "goal": "Verify the person on the line", "example": "Am I speaking with Mr. Kingsley?"},
    {"step": 3, "name": "Ask availability", "goal": "Respect their time", "example": "Is now a convenient moment, or would you prefer I call back later?"},
    {"step": 4, "name": "Requirement analysis", "goal": "Understand lifestyle & needs", "example": "May I ask what draws you to a property like this?"},
    {"step": 5, "name": "Property recommendation", "goal": "Offer curated matches", "example": "Given what you've shared, I believe Obsidian Ridge Estate suits you beautifully."},
    {"step": 6, "name": "Objection handling", "goal": "Calmly address concerns", "example": "That's a fair concern — allow me to share how we typically handle that."},
    {"step": 7, "name": "Lead qualification", "goal": "Confirm budget, timeline, decision-maker", "example": "May I ask what timeline you're considering?"},
    {"step": 8, "name": "Meeting booking", "goal": "Book private viewing", "example": "I have Thursday at 4pm available for a private walkthrough. Does that work?"},
    {"step": 9, "name": "Transfer to human agent", "goal": "Hand over to a closer", "example": "I'd love to introduce you to Julian, our senior closer. May I connect you now?"},
    {"step": 10, "name": "CRM update", "goal": "Log call outcome & next steps", "example": "(system) Stage moved to Site Visit · Meeting confirmed for Thursday 4pm."},
    {"step": 11, "name": "Follow-up scheduling", "goal": "Cement the next touchpoint", "example": "I'll send a brief with three tailored options by tomorrow morning."},
]


@api.get("/personality/maya")
async def get_maya(user=Depends(current_user)):
    return MAYA_PROFILE


@api.get("/personality/call-flow")
async def get_call_flow(user=Depends(current_user)):
    return {"steps": CALL_FLOW}


# ---------- routes: Voice Studio (mocked) ----------
@api.get("/voice/profiles")
async def voice_profiles(user=Depends(current_user)):
    docs = await db.voice_profiles.find({"owner_id": user["id"]}, {"_id": 0}).to_list(50)
    if not docs:
        # seed defaults
        defaults = [
            {"id": str(uuid.uuid4()), "owner_id": user["id"], "name": "Maya · Signature", "language": "English", "style": "luxury_calm", "version": "v1.4", "duration_min": 42, "quality": 97, "created_at": now_iso(), "settings": {"speed": 0.98, "pitch": 0.5, "warmth": 0.82, "confidence": 0.78, "pause_length": 0.35, "emotion": "warm", "speaking_style": "luxury"}},
            {"id": str(uuid.uuid4()), "owner_id": user["id"], "name": "Julian · Closer", "language": "English", "style": "confident_persuasive", "version": "v2.0", "duration_min": 38, "quality": 94, "created_at": now_iso(), "settings": {"speed": 1.05, "pitch": 0.42, "warmth": 0.68, "confidence": 0.92, "pause_length": 0.28, "emotion": "confident", "speaking_style": "executive"}},
            {"id": str(uuid.uuid4()), "owner_id": user["id"], "name": "Maya · Arabic", "language": "Arabic", "style": "luxury_calm", "version": "v1.2", "duration_min": 34, "quality": 91, "created_at": now_iso(), "settings": {"speed": 0.96, "pitch": 0.52, "warmth": 0.84, "confidence": 0.76, "pause_length": 0.4, "emotion": "warm", "speaking_style": "luxury"}},
        ]
        for d in defaults:
            await db.voice_profiles.insert_one(d)
            d.pop("_id", None)
        docs = defaults
    return docs


@api.post("/voice/profiles")
async def create_voice_profile(body: VoiceProfileCreate, user=Depends(current_user)):
    doc = {
        "id": str(uuid.uuid4()),
        "owner_id": user["id"],
        "name": body.name,
        "language": body.language,
        "style": body.style,
        "sample_ref": body.sample_ref or "mock_sample",
        "settings": body.settings or {},
        "version": "v1.0",
        "duration_min": 0,
        "quality": 0,
        "created_at": now_iso(),
    }
    await db.voice_profiles.insert_one(doc)
    doc.pop("_id", None)
    return doc


# ---------- routes: Calling Center ----------
# (moved above /calls/{call_id})


# ---------- register ----------
app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def _shutdown():
    client.close()
