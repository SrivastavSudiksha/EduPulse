import os
import random
import sys
from datetime import date, timedelta
from pathlib import Path
from typing import List, Optional

import pandas as pd
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

sys.path.append(str(Path(__file__).resolve().parent.parent / "ml-models"))
from analyzer import analyze, predict_score
from auth import current_user, hash_password, make_token, verify_password
from db import Base, Flashcard, StudySession, User, engine, get_db

Base.metadata.create_all(bind=engine)

app = FastAPI(title="EduPulse API")
origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",")]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])

EMAIL = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(pattern=EMAIL, max_length=255)
    password: str = Field(min_length=8, max_length=128)


class LoginIn(BaseModel):
    email: str = Field(pattern=EMAIL, max_length=255)
    password: str = Field(min_length=1, max_length=128)


class SessionIn(BaseModel):
    subject: str = Field(min_length=1, max_length=100)
    study_date: date
    start_hour: int = Field(ge=0, le=23)
    duration_min: int = Field(ge=5, le=720)
    focus: int = Field(ge=1, le=5)
    score: Optional[float] = Field(default=None, ge=0, le=100)


class PredictIn(BaseModel):
    subject: str = Field(min_length=1, max_length=100)
    start_hour: int = Field(ge=0, le=23)
    duration_min: int = Field(ge=5, le=720)
    focus: int = Field(ge=1, le=5)


def serialize(s):
    return {
        "id": s.id,
        "subject": s.subject,
        "study_date": s.study_date.isoformat(),
        "start_hour": s.start_hour,
        "duration_min": s.duration_min,
        "focus": s.focus,
        "score": s.score,
    }


def user_frame(db, user):
    rows = db.query(StudySession).filter(StudySession.user_id == user.id).all()
    return pd.DataFrame([serialize(r) for r in rows])


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/auth/register", status_code=201)
def register(body: RegisterIn, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(409, "Email already registered")
    user = User(name=body.name.strip(), email=email, password_hash=hash_password(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Email already registered")
    return {"token": make_token(user.id), "name": user.name}


@app.post("/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.strip().lower()).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return {"token": make_token(user.id), "name": user.name}


@app.get("/sessions")
def list_sessions(db: Session = Depends(get_db), user: User = Depends(current_user)):
    rows = (
        db.query(StudySession)
        .filter(StudySession.user_id == user.id)
        .order_by(StudySession.study_date.desc(), StudySession.id.desc())
        .all()
    )
    return [serialize(r) for r in rows]


@app.post("/sessions", status_code=201)
def add_session(body: SessionIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    row = StudySession(user_id=user.id, **body.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return serialize(row)


@app.delete("/sessions/{session_id}")
def delete_session(session_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    row = db.query(StudySession).filter(StudySession.id == session_id, StudySession.user_id == user.id).first()
    if not row:
        raise HTTPException(404, "Session not found")
    db.delete(row)
    db.commit()
    return {"deleted": session_id}


@app.get("/insights")
def insights(db: Session = Depends(get_db), user: User = Depends(current_user)):
    return analyze(user_frame(db, user))


@app.post("/predict")
def predict(body: PredictIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    return predict_score(user_frame(db, user), **body.model_dump())


@app.post("/seed")
def seed(db: Session = Depends(get_db), user: User = Depends(current_user)):
    if os.getenv("ALLOW_SEED", "1") != "1":
        raise HTTPException(403, "Sample data is disabled")
    base = {"Mathematics": 62, "Physics": 70, "Chemistry": 78, "Programming": 85}
    today = date.today()
    for _ in range(40):
        ago = random.randint(0, 20)
        subject = random.choice(list(base))
        hour = random.choice([6, 7, 9, 10, 14, 16, 19, 20, 22, 23])
        focus = max(1, min(5, round(4.5 - abs(hour - 9) / 6 + random.uniform(-1, 1))))
        duration = random.choice([30, 45, 60, 90, 120, 150])
        score = None
        if random.random() < 0.6:
            score = round(min(100, max(0, base[subject] + (20 - ago) * 0.4 + focus * 1.5 + random.uniform(-4, 4))), 1)
        db.add(StudySession(user_id=user.id, subject=subject, study_date=today - timedelta(days=ago),
                            start_hour=hour, duration_min=duration, focus=focus, score=score))
    db.commit()
    return {"seeded": 40}


class CardIn(BaseModel):
    subject: str = Field(min_length=1, max_length=100)
    front: str = Field(min_length=1, max_length=500)
    back: str = Field(min_length=1, max_length=1000)


class BulkCards(BaseModel):
    items: List[CardIn] = Field(min_length=1, max_length=500)


class BulkSessions(BaseModel):
    items: List[SessionIn] = Field(min_length=1, max_length=500)


def card_out(c):
    return {"id": c.id, "subject": c.subject, "front": c.front, "back": c.back}


@app.get("/flashcards")
def list_cards(db: Session = Depends(get_db), user: User = Depends(current_user)):
    rows = db.query(Flashcard).filter(Flashcard.user_id == user.id).order_by(Flashcard.subject, Flashcard.id).all()
    return [card_out(r) for r in rows]


@app.post("/flashcards", status_code=201)
def add_card(body: CardIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    row = Flashcard(user_id=user.id, subject=body.subject.strip(), front=body.front.strip(), back=body.back.strip())
    db.add(row)
    db.commit()
    db.refresh(row)
    return card_out(row)


@app.post("/flashcards/bulk", status_code=201)
def bulk_cards(body: BulkCards, db: Session = Depends(get_db), user: User = Depends(current_user)):
    for c in body.items:
        db.add(Flashcard(user_id=user.id, subject=c.subject.strip(), front=c.front.strip(), back=c.back.strip()))
    db.commit()
    return {"imported": len(body.items)}


@app.delete("/flashcards/{card_id}")
def delete_card(card_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    row = db.query(Flashcard).filter(Flashcard.id == card_id, Flashcard.user_id == user.id).first()
    if not row:
        raise HTTPException(404, "Flashcard not found")
    db.delete(row)
    db.commit()
    return {"deleted": card_id}


@app.post("/sessions/bulk", status_code=201)
def bulk_sessions(body: BulkSessions, db: Session = Depends(get_db), user: User = Depends(current_user)):
    for s in body.items:
        db.add(StudySession(user_id=user.id, **s.model_dump()))
    db.commit()
    return {"imported": len(body.items)}
