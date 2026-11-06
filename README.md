# EduPulse

AI-powered study pattern analyzer. Students log study sessions, and EduPulse finds productive hours, tracks consistency and score trends, predicts exam scores, and generates personalized recommendations.

## Features

- Account system with JWT login, each student sees only their own data
- Flashcards, multiple choice quiz mode, and CSV/notes upload for your own subject data
- Study analytics dashboard with charts for focus by hour and daily minutes
- ML pattern detection (KMeans) that groups sessions into Deep focus, Steady and Low focus
- Score trend analysis (Linear Regression) and exam score prediction (Random Forest)
- Subject-wise strengths, weak areas and rule-based recommendations

## Tech stack

Frontend: Next.js, React, Tailwind CSS, Recharts
Backend: FastAPI, SQLAlchemy, PyJWT
Database: Oracle SQL (SQLite for local development)
ML: scikit-learn, pandas, NumPy
Deployment: Docker, AWS EC2

## Structure

```
EduPulse/
├── frontend/       Next.js app
├── backend/        FastAPI API, auth and tests
├── ml-models/      Pattern analysis and score prediction
├── database/       Oracle schema
├── assets/         Images and resources
└── docker-compose.yml
```

## Run locally

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

Open http://localhost:3000, create an account and use "Load sample data".

## Tests

```bash
cd backend && pytest
```

## Oracle

Run `database/schema.sql`, then set `DATABASE_URL=oracle+oracledb://USER:PASSWORD@HOST:1521/?service_name=XEPDB1` in `backend/.env`.

## Docker and AWS EC2

```bash
cp backend/.env.example backend/.env
NEXT_PUBLIC_API_URL=http://<ec2-public-ip>:8000 docker compose up -d --build
```

Open ports 3000 and 8000 in the EC2 security group. Set a long random `SECRET_KEY`, restrict `ALLOWED_ORIGINS` to your frontend URL, and set `ALLOW_SEED=0` in production.

## Future enhancements

AI Study Assistant, Smart Timetable Generator, Real-Time Productivity Tracking, Learning Goal Recommendation System

## Author

Sudiksha Srivastava, B.Tech Student, AI & Machine Learning Enthusiast
GitHub: https://github.com/SrivastavSudiksha
