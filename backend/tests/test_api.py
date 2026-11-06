import os
import sys
import tempfile
from pathlib import Path

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient

import main

client = TestClient(main.app)


def signup(email, name="Test"):
    r = client.post("/auth/register", json={"name": name, "email": email, "password": "password123"})
    assert r.status_code == 201
    return {"Authorization": f"Bearer {r.json()['token']}"}


def session(subject="Math", **extra):
    body = {"subject": subject, "study_date": "2026-11-01", "start_hour": 9, "duration_min": 60, "focus": 4}
    body.update(extra)
    return body


def test_requires_login():
    assert client.get("/sessions").status_code == 401
    assert client.get("/insights", headers={"Authorization": "Bearer junk"}).status_code == 401


def test_register_login_duplicate():
    signup("a@x.com")
    dup = client.post("/auth/register", json={"name": "A", "email": "A@x.com", "password": "password123"})
    assert dup.status_code == 409
    assert client.post("/auth/login", json={"email": "a@x.com", "password": "password123"}).status_code == 200
    assert client.post("/auth/login", json={"email": "a@x.com", "password": "wrongpass"}).status_code == 401


def test_validation():
    h = signup("v@x.com")
    for bad in ({"focus": 9}, {"start_hour": 24}, {"duration_min": 1}, {"score": 150}, {"subject": ""}):
        assert client.post("/sessions", json=session(**bad), headers=h).status_code == 422
    weak = client.post("/auth/register", json={"name": "A", "email": "w@x.com", "password": "short"})
    assert weak.status_code == 422


def test_users_are_isolated():
    a, b = signup("iso1@x.com"), signup("iso2@x.com")
    sid = client.post("/sessions", json=session(), headers=a).json()["id"]
    assert client.get("/sessions", headers=b).json() == []
    assert client.delete(f"/sessions/{sid}", headers=b).status_code == 404
    assert client.delete(f"/sessions/{sid}", headers=a).status_code == 200


def test_empty_insights_and_predict():
    h = signup("empty@x.com")
    assert client.get("/insights", headers=h).json()["empty"] is True
    p = client.post("/predict", json={"subject": "Math", "start_hour": 9, "duration_min": 60, "focus": 4}, headers=h)
    assert p.json()["ready"] is False


def test_insights_and_prediction_with_data():
    h = signup("data@x.com")
    assert client.post("/seed", headers=h).status_code == 200
    data = client.get("/insights", headers=h).json()
    assert data["empty"] is False and data["summary"]["sessions"] == 40
    assert data["clusters"] and data["recommendations"]
    p = client.post("/predict", json={"subject": "Physics", "start_hour": 9, "duration_min": 90, "focus": 5}, headers=h).json()
    assert p["ready"] is True and 0 <= p["predicted_score"] <= 100


def test_single_session_does_not_crash():
    h = signup("one@x.com")
    client.post("/sessions", json=session(), headers=h)
    data = client.get("/insights", headers=h).json()
    assert data["summary"]["sessions"] == 1 and data["clusters"] == []


def card(**extra):
    body = {"subject": "Bio", "front": "Powerhouse of the cell?", "back": "Mitochondria"}
    body.update(extra)
    return body


def test_flashcards_crud_and_isolation():
    a, b = signup("fc1@x.com"), signup("fc2@x.com")
    cid = client.post("/flashcards", json=card(), headers=a).json()["id"]
    assert len(client.get("/flashcards", headers=a).json()) == 1
    assert client.get("/flashcards", headers=b).json() == []
    assert client.delete(f"/flashcards/{cid}", headers=b).status_code == 404
    assert client.delete(f"/flashcards/{cid}", headers=a).status_code == 200
    assert client.post("/flashcards", json=card(front=""), headers=a).status_code == 422


def test_bulk_imports():
    h = signup("bulk@x.com")
    ok = client.post("/flashcards/bulk", json={"items": [card(front=f"Q{i}", back=f"A{i}") for i in range(5)]}, headers=h)
    assert ok.status_code == 201 and ok.json()["imported"] == 5
    assert client.post("/sessions/bulk", json={"items": [session(), session("Phy")]}, headers=h).json()["imported"] == 2
    bad = client.post("/sessions/bulk", json={"items": [session(), session(focus=9)]}, headers=h)
    assert bad.status_code == 422
    assert len(client.get("/sessions", headers=h).json()) == 2
    assert client.post("/flashcards/bulk", json={"items": []}, headers=h).status_code == 422
    too_many = {"items": [card() for _ in range(501)]}
    assert client.post("/flashcards/bulk", json=too_many, headers=h).status_code == 422
