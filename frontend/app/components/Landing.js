"use client";
import { useState } from "react";
import Logo from "./Logo";
import { call, friendly } from "../lib";

const FEATURES = [
  { key: "Analytics", title: "See how you really study", text: "Charts show your focus by hour, minutes per day, consistency and score trend, so you know what is working.", tiles: ["Focus by hour", "Daily minutes", "Score trend"] },
  { key: "Flashcards", title: "Flashcards for every subject", text: "Make cards by hand or import your notes. Tap to flip, shuffle and study one deck at a time.", tiles: ["Create decks", "Flip to reveal", "Shuffle study"] },
  { key: "Quiz", title: "Quiz yourself in seconds", text: "Turn any deck into a multiple choice quiz and see your score right away.", tiles: ["Multiple choice", "Instant feedback", "Score at the end"] },
  { key: "Upload", title: "Bring your own subject data", text: "Upload a CSV of study sessions or a notes file and EduPulse does the rest.", tiles: ["Sessions CSV", "Notes to cards", "Templates included"] },
  { key: "Predict", title: "Predict your next score", text: "A model learns from your scored sessions and estimates your result for a planned session.", tiles: ["Random Forest", "Typical error shown", "Gets better with data"] }
];
const COLORS = ["bg-brand/10", "bg-sun/30", "bg-mint/20", "bg-pink/20", "bg-mist"];

function AuthCard({ onAuth, initial }) {
  const [mode, setMode] = useState(initial);
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      const body = mode === "login" ? { email: f.email, password: f.password } : f;
      onAuth(await call(`/auth/${mode}`, "", { method: "POST", body: JSON.stringify(body) }));
    } catch (err) { setError(friendly(err)); }
  };

  return (
    <form onSubmit={submit} id="auth" className="card space-y-3 shadow-[0_6px_0_0_#e7ddf5]">
      <h2 className="text-2xl font-black">{mode === "login" ? "Welcome back" : "Create your free account"}</h2>
      {mode === "register" && <input className="field" required placeholder="Name" value={f.name} onChange={set("name")} />}
      <input className="field" required type="email" placeholder="Email" value={f.email} onChange={set("email")} />
      <input className="field" required type="password" minLength={mode === "register" ? 8 : 1} placeholder="Password (8+ characters)" value={f.password} onChange={set("password")} />
      {error && <p className="text-sm font-semibold text-coral">{error}</p>}
      <button className="btn btn-primary w-full">{mode === "login" ? "Log in" : "Sign up free"}</button>
      <button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }} className="w-full text-sm font-bold text-deep underline">
        {mode === "login" ? "New here? Create an account" : "Have an account? Log in"}
      </button>
    </form>
  );
}

export default function Landing({ onAuth }) {
  const [tab, setTab] = useState(0);
  const [mode, setMode] = useState("register");
  const [key, setKey] = useState(0);
  const go = (m) => { setMode(m); setKey(key + 1); document.getElementById("auth")?.scrollIntoView({ behavior: "smooth", block: "center" }); };
  const feature = FEATURES[tab];

  return (
    <div>
      <header className="border-b-2 border-mist bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Logo />
          <div className="flex gap-2">
            <button onClick={() => go("login")} className="btn btn-light">Log in</button>
            <button onClick={() => go("register")} className="btn btn-primary">Sign up</button>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 md:grid-cols-2">
        <div className="space-y-5">
          <h1 className="text-5xl font-black leading-tight text-deep md:text-6xl">What are you learning today?</h1>
          <p className="max-w-lg text-lg text-ink/80">Track your study sessions, make flashcards, take quizzes and let EduPulse show you when you focus best.</p>
          <button onClick={() => go("register")} className="btn btn-primary text-lg">Start studying free</button>
        </div>
        <AuthCard key={key} onAuth={onAuth} initial={mode} />
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16">
        <h2 className="mb-5 text-3xl font-black text-deep">One place for everything you study with</h2>
        <div className="flex flex-wrap gap-2" role="tablist">
          {FEATURES.map((x, i) => (
            <button key={x.key} role="tab" aria-selected={tab === i} onClick={() => setTab(i)}
              className={`rounded-full px-5 py-2 font-bold ${tab === i ? "bg-brand text-white" : "bg-white text-deep border-2 border-mist hover:border-brand"}`}>{x.key}</button>
          ))}
        </div>
        <div className="mt-5 grid gap-6 rounded-3xl border-2 border-mist bg-white p-6 md:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-2xl font-black">{feature.title}</h3>
            <p className="text-ink/80">{feature.text}</p>
          </div>
          <div className="grid gap-3">
            {feature.tiles.map((t, i) => <div key={t} className={`rounded-2xl p-4 font-bold ${COLORS[(tab + i) % COLORS.length]}`}>{t}</div>)}
          </div>
        </div>
      </section>
    </div>
  );
}
