import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import StandardScaler


def clean(value):
    if value is None or (isinstance(value, float) and np.isnan(value)):
        return None
    return float(value)


def cluster_sessions(df):
    if len(df) < 6:
        return []
    features = StandardScaler().fit_transform(df[["start_hour", "duration_min", "focus"]])
    k = 3 if len(df) >= 9 else 2
    labels = KMeans(n_clusters=k, n_init=10, random_state=42).fit_predict(features)
    work = df.assign(cluster=labels)
    summary = work.groupby("cluster").agg(
        sessions=("id", "count"),
        avg_hour=("start_hour", "mean"),
        avg_duration=("duration_min", "mean"),
        avg_focus=("focus", "mean"),
    ).sort_values("avg_focus", ascending=False).reset_index(drop=True)
    names = ["Deep focus", "Steady", "Low focus"][:k]
    summary["label"] = names
    return [
        {
            "label": r["label"],
            "sessions": int(r["sessions"]),
            "avg_hour": round(float(r["avg_hour"]), 1),
            "avg_duration": round(float(r["avg_duration"])),
            "avg_focus": round(float(r["avg_focus"]), 2),
        }
        for _, r in summary.iterrows()
    ]


def score_trend(df):
    scored = df.dropna(subset=["score"])
    if len(scored) < 3 or scored["study_date"].nunique() < 2:
        return None
    x = scored["study_date"].map(pd.Timestamp.toordinal).to_numpy().reshape(-1, 1)
    model = LinearRegression().fit(x, scored["score"].to_numpy())
    return round(float(model.coef_[0]) * 7, 2)


def analyze(df):
    if df.empty:
        return {"empty": True, "recommendations": ["Add your first study session to unlock insights."]}

    df = df.copy()
    df["study_date"] = pd.to_datetime(df["study_date"])
    latest = df["study_date"].max()
    recent = df[df["study_date"] > latest - pd.Timedelta(days=14)]
    days_studied = int(recent["study_date"].dt.date.nunique())
    consistency = round(days_studied / 14 * 100)

    hourly = (
        df.groupby("start_hour")
        .agg(focus=("focus", "mean"), minutes=("duration_min", "sum"), sessions=("id", "count"))
        .reset_index()
    )
    hourly["focus"] = hourly["focus"].round(2)
    best_hours = hourly.sort_values(["focus", "minutes"], ascending=False).head(3)["start_hour"].astype(int).tolist()

    subjects = (
        df.groupby("subject")
        .agg(minutes=("duration_min", "sum"), focus=("focus", "mean"), score=("score", "mean"))
        .reset_index()
    )
    subjects["focus"] = subjects["focus"].round(2)
    subject_rows = [
        {"subject": r["subject"], "minutes": int(r["minutes"]), "focus": float(r["focus"]), "score": clean(round(r["score"], 1)) if pd.notna(r["score"]) else None}
        for _, r in subjects.iterrows()
    ]

    daily = (
        df.groupby(df["study_date"].dt.strftime("%Y-%m-%d"))["duration_min"].sum().reset_index()
        .rename(columns={"study_date": "date", "duration_min": "minutes"})
    )

    slope = score_trend(df)
    avg_focus = round(float(df["focus"].mean()), 2)
    avg_duration = round(float(df["duration_min"].mean()))

    recs = []
    if consistency < 50:
        recs.append(f"You studied on {days_studied} of the last 14 days. Aim for at least 8 days to build a steady rhythm.")
    else:
        recs.append(f"You studied on {days_studied} of the last 14 days. Keep the streak going.")
    if best_hours:
        recs.append("Your focus is highest when you start around " + ", ".join(f"{h:02d}:00" for h in best_hours) + ". Put your hardest subjects there.")
    if avg_duration > 120 and avg_focus < 3.5:
        recs.append("Long sessions are lowering your focus. Split them into 50 minute blocks with 10 minute breaks.")
    ranked = [s for s in subject_rows if s["score"] is not None]
    if ranked:
        weakest = min(ranked, key=lambda s: s["score"])
        recs.append(f"{weakest['subject']} has your lowest average score ({weakest['score']}). Add two focused sessions per week and revise past mistakes.")
    else:
        weakest = min(subject_rows, key=lambda s: s["focus"])
        recs.append(f"{weakest['subject']} has your lowest focus rating. Try studying it earlier in the day.")
    if slope is not None:
        direction = "rising" if slope > 0.5 else "falling" if slope < -0.5 else "flat"
        recs.append(f"Your scores are {direction} at {slope:+.1f} points per week.")

    return {
        "empty": False,
        "summary": {
            "total_hours": round(float(df["duration_min"].sum()) / 60, 1),
            "sessions": int(len(df)),
            "avg_focus": avg_focus,
            "avg_duration": avg_duration,
            "consistency": consistency,
            "score_trend_per_week": slope,
            "best_hours": best_hours,
        },
        "hourly": hourly.to_dict(orient="records"),
        "subjects": subject_rows,
        "daily": daily.to_dict(orient="records"),
        "clusters": cluster_sessions(df),
        "recommendations": recs,
    }


def predict_score(df, subject, start_hour, duration_min, focus, minimum=8):
    from sklearn.ensemble import RandomForestRegressor
    from sklearn.model_selection import cross_val_score

    scored = df.dropna(subset=["score"]) if not df.empty else df
    if len(scored) < minimum:
        return {"ready": False, "have": int(len(scored)), "needed": minimum,
                "message": f"Log {minimum - len(scored)} more sessions with a test score to enable predictions."}
    features = pd.get_dummies(scored[["subject", "start_hour", "duration_min", "focus"]], columns=["subject"])
    target = scored["score"].to_numpy()
    model = RandomForestRegressor(n_estimators=200, min_samples_leaf=2, random_state=42)
    folds = min(5, len(scored))
    mae = -float(cross_val_score(model, features, target, cv=folds, scoring="neg_mean_absolute_error").mean())
    model.fit(features, target)
    row = pd.DataFrame([{"subject": subject, "start_hour": start_hour, "duration_min": duration_min, "focus": focus}])
    row = pd.get_dummies(row, columns=["subject"]).reindex(columns=features.columns, fill_value=0)
    value = float(np.clip(model.predict(row)[0], 0, 100))
    return {"ready": True, "predicted_score": round(value, 1), "typical_error": round(mae, 1),
            "samples": int(len(scored)), "subject_known": bool(subject in set(scored["subject"]))}
