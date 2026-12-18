# EduPulse

Study Pattern Analyzer using Artificial Intelligence. Study logs recorded by students, and EduPulse analyses their optimal times for studying, consistency, predict exam scores and give recommendations.

## Features

- Authentication using JWT where only the user-specific data is visible to him/her
- Flashcards, Quiz and CSV Notes import for your own subjects
- Graphs on dashboard showing your concentration pattern per hour and daily minutes studied
- KMeans algorithm groups your study session into three categories, Deep, Steady and Low concentration
- Linear regression analysis to find score trend, Random forest for exam score prediction
- Strengths, weaknesses and recommendations for all subjects

## Made with

Next.js, React, Tailwind CSS, Recharts · FastAPI, SQLAlchemy, PyJWT · Oracle SQL (SQLite locally) · scikit-learn, pandas, NumPy · Docker, AWS EC2

## Architecture

![EduPulse Architecture](docs/architecture.png)

## Running it locally

```bash
### Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

### Frontend
cd frontend
cp .env.local.example .env.local
npm install
npm run dev

```

Navigate to http://localhost:3000, sign up for an account and click on "Load sample data". Tests can be executed using `cd backend && pytest`.

## Deployment

Copy `backend/.env.example` to `backend/.env`, and execute the following command:

```bash
NEXT_PUBLIC_API_URL=http://<ec2-public-ip>:8000 docker compose up -d --build
```

Ensure that you open ports 3000 and 8000, use a long random `SECRET_KEY`, configure `ALLOWED_ORIGINS` to your frontend URL and `ALLOW_SEED=0` in production environment. Use `database/schema.sql` in case of Oracle, and set `DATABASE_URL` in `backend/.env`.

## Future Work

AI study assistant, smart timetable creator, real-time productivity monitor, learning goals suggestions.

Created by Sudiksha Srivastav · [GitHub](https://github.com/SrivastavSudiksha)a
