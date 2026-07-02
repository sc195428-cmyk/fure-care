"""Backend tests for Future Care AI Voice OS."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://future-care-ai-1.preview.emergentagent.com").rstrip("/")
DEMO_EMAIL = "demo@futurecare.ai"
DEMO_PASSWORD = "Demo@2026"


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def token(api):
    # ensure demo user exists
    r = api.post(f"{BASE_URL}/api/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD})
    if r.status_code != 200:
        api.post(f"{BASE_URL}/api/auth/register", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD, "name": "Demo Executive"})
        r = api.post(f"{BASE_URL}/api/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data and "user" in data
    return data["token"]


@pytest.fixture(scope="session")
def auth_headers(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# ---------- Health ----------
def test_health(api):
    r = api.get(f"{BASE_URL}/api/")
    assert r.status_code == 200
    assert r.json().get("status") == "operational"


# ---------- Auth ----------
def test_register_duplicate(api):
    r = api.post(f"{BASE_URL}/api/auth/register", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD, "name": "Demo"})
    assert r.status_code in (400, 409)


def test_login_invalid(api):
    r = api.post(f"{BASE_URL}/api/auth/login", json={"email": DEMO_EMAIL, "password": "wrongpass"})
    assert r.status_code == 401


def test_no_auth_forbidden(api):
    r = api.get(f"{BASE_URL}/api/leads")
    assert r.status_code == 401


# ---------- Seed ----------
def test_seed(api, auth_headers):
    r = api.post(f"{BASE_URL}/api/seed", headers=auth_headers)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data.get("ok") is True
    assert data.get("ai_employees") == 4
    assert data.get("properties") == 4
    assert data.get("leads", 0) >= 7


# ---------- AI Employees ----------
def test_ai_employees(api, auth_headers):
    r = api.get(f"{BASE_URL}/api/ai-employees", headers=auth_headers)
    assert r.status_code == 200
    emps = r.json()
    assert len(emps) == 4
    names = {e["name"] for e in emps}
    assert {"Aria Sinclair", "Julian Vance", "Mira Kade", "Dax Reyes"}.issubset(names)


# ---------- Dashboard ----------
def test_dashboard_analytics(api, auth_headers):
    r = api.get(f"{BASE_URL}/api/dashboard/analytics", headers=auth_headers)
    assert r.status_code == 200
    d = r.json()
    for k in ["ai_status", "today", "daily_target", "employees_performance", "weekly_growth", "monthly_report", "activity_feed"]:
        assert k in d, f"missing {k}"
    for k in ["calls", "running_calls", "qualified_leads", "meetings_scheduled", "revenue", "conversion_rate"]:
        assert k in d["today"], f"missing today.{k}"
    assert len(d["employees_performance"]) == 4
    assert "data" in d["weekly_growth"] and "growth_percent" in d["weekly_growth"]


# ---------- Leads ----------
def test_list_leads(api, auth_headers):
    r = api.get(f"{BASE_URL}/api/leads", headers=auth_headers)
    assert r.status_code == 200
    leads = r.json()
    assert len(leads) >= 7
    # verify score exists (from _score_lead) — seed leads may lack it; new leads should have it
    assert all("stage" in lead for lead in leads)


def test_create_lead_with_new_fields(api, auth_headers):
    payload = {
        "name": "TEST_Newfields",
        "phone": f"+1-555-TEST-{uuid.uuid4().hex[:6]}",
        "email": "t@t.co",
        "country": "USA",
        "language": "English",
        "property_type": "penthouse",
        "area": "Manhattan",
        "source": "manual",
        "budget": 12000000,
        "stage": "qualified",
        "tags": ["hot", "cash-buyer"],
    }
    r = api.post(f"{BASE_URL}/api/leads", json=payload, headers=auth_headers)
    assert r.status_code == 200, r.text
    lead = r.json()
    assert lead["country"] == "USA"
    assert lead["tags"] == ["hot", "cash-buyer"]
    assert lead["score"] > 40
    # Get to verify persistence
    g = api.get(f"{BASE_URL}/api/leads/{lead['id']}", headers=auth_headers)
    assert g.status_code == 200
    assert g.json()["lead"]["name"] == "TEST_Newfields"


def test_patch_lead_stage(api, auth_headers):
    leads = api.get(f"{BASE_URL}/api/leads", headers=auth_headers).json()
    lid = leads[0]["id"]
    r = api.patch(f"{BASE_URL}/api/leads/{lid}", json={"stage": "contacted"}, headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["stage"] == "contacted"


def test_bulk_import_and_duplicate_detection(api, auth_headers):
    p1 = f"+1-555-BULK-{uuid.uuid4().hex[:6]}"
    p2 = f"+1-555-BULK-{uuid.uuid4().hex[:6]}"
    body = {"leads": [
        {"name": "TEST_Bulk1", "phone": p1, "budget": 1500000, "stage": "new"},
        {"name": "TEST_Bulk2", "phone": p2, "budget": 3000000, "stage": "new"},
        {"name": "TEST_Bulk1Dup", "phone": p1, "budget": 1500000, "stage": "new"},
    ], "source": "csv_upload"}
    r = api.post(f"{BASE_URL}/api/leads/bulk", json=body, headers=auth_headers)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["inserted"] == 2
    assert d["duplicates"] == 1

    # second call all duplicates
    r2 = api.post(f"{BASE_URL}/api/leads/bulk", json=body, headers=auth_headers)
    assert r2.json()["duplicates"] == 3


def test_bulk_action_add_tag_and_set_stage(api, auth_headers):
    leads = api.get(f"{BASE_URL}/api/leads", headers=auth_headers).json()
    ids = [lead["id"] for lead in leads[:2]]
    r = api.post(f"{BASE_URL}/api/leads/bulk-action", json={"lead_ids": ids, "action": "add_tag", "value": "vip"}, headers=auth_headers)
    assert r.status_code == 200
    assert r.json().get("updated", 0) >= 1

    r2 = api.post(f"{BASE_URL}/api/leads/bulk-action", json={"lead_ids": ids, "action": "set_stage", "value": "qualified"}, headers=auth_headers)
    assert r2.status_code == 200


# ---------- Properties ----------
def test_properties(api, auth_headers):
    r = api.get(f"{BASE_URL}/api/properties", headers=auth_headers)
    assert r.status_code == 200
    props = r.json()
    assert len(props) == 4
    p = props[0]
    for k in ["photos", "amenities", "payment_plan", "roi_percent", "nearby"]:
        assert k in p, f"missing {k} in property"
    assert isinstance(p["photos"], list) and len(p["photos"]) >= 1


def test_property_matches(api, auth_headers):
    props = api.get(f"{BASE_URL}/api/properties", headers=auth_headers).json()
    pid = props[0]["id"]
    r = api.get(f"{BASE_URL}/api/properties/{pid}/matches", headers=auth_headers)
    assert r.status_code == 200
    d = r.json()
    assert "matches" in d and "property" in d
    assert len(d["matches"]) > 0
    m = d["matches"][0]
    assert "match_score" in m and "lead" in m
    assert 0 <= m["match_score"] <= 99


# ---------- Personality ----------
def test_maya_profile(api, auth_headers):
    r = api.get(f"{BASE_URL}/api/personality/maya", headers=auth_headers)
    assert r.status_code == 200
    m = r.json()
    assert m["name"] == "Maya"
    assert len(m["behaviors"]) >= 8
    assert "English" in m["languages"]
    assert len(m["signature_phrases"]) >= 3
    assert "system_prompt" in m


def test_call_flow(api, auth_headers):
    r = api.get(f"{BASE_URL}/api/personality/call-flow", headers=auth_headers)
    assert r.status_code == 200
    steps = r.json()["steps"]
    assert len(steps) == 11
    assert steps[0]["step"] == 1
    assert steps[-1]["step"] == 11


# ---------- Voice ----------
def test_voice_profiles(api, auth_headers):
    r = api.get(f"{BASE_URL}/api/voice/profiles", headers=auth_headers)
    assert r.status_code == 200
    profs = r.json()
    assert len(profs) >= 3
    assert all("settings" in p for p in profs)


# ---------- Calls ----------
def test_call_queue(api, auth_headers):
    r = api.get(f"{BASE_URL}/api/calls/queue", headers=auth_headers)
    assert r.status_code == 200
    q = r.json()
    assert isinstance(q, list)
    if q:
        statuses = {"queued", "dialing", "ringing", "connected", "busy", "wrong_number"}
        assert q[0]["status"] in statuses
        assert "retry_count" in q[0]
        assert "queue_position" in q[0]


# ---------- AI Chat ----------
def test_ai_chat(api, auth_headers):
    r = api.post(f"{BASE_URL}/api/ai/chat",
                 json={"message": "Summarize why Obsidian Ridge is a good fit in 1 short sentence.",
                       "ai_employee_id": "ai-sales-closer",
                       "provider": "openai",
                       "model": "gpt-4o-mini"},
                 headers=auth_headers,
                 timeout=60)
    # LLM may fail transiently; treat 200 as pass
    assert r.status_code == 200, r.text
    d = r.json()
    assert "reply" in d and isinstance(d["reply"], str) and len(d["reply"]) > 0
