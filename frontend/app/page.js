"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { call, friendly, readToken, writeToken } from "./lib";
import Dashboard from "./components/Dashboard";
import Flashcards from "./components/Flashcards";
import Landing from "./components/Landing";
import LogSession from "./components/LogSession";
import Navbar from "./components/Navbar";
import Quiz from "./components/Quiz";
import Upload from "./components/Upload";

function Shell({ auth, onLogout }) {
  const token = auth.token;
  const [view, setView] = useState("home");
  const [data, setData] = useState({ sessions: [], insights: null, cards: [] });
  const [error, setError] = useState("");

  const fail = useCallback((err) => {
    if (err.status === 401) return onLogout();
    setError(friendly(err));
  }, [onLogout]);

  const reload = useCallback(async () => {
    try {
      const [sessions, insights, cards] = await Promise.all([call("/sessions", token), call("/insights", token), call("/flashcards", token)]);
      setData({ sessions, insights, cards });
      setError("");
    } catch (err) { fail(err); }
  }, [token, fail]);

  useEffect(() => { reload(); }, [reload]);

  const subjects = useMemo(
    () => [...new Set([...data.sessions.map((s) => s.subject), ...data.cards.map((c) => c.subject)])],
    [data]
  );

  return (
    <>
      <Navbar view={view} setView={setView} name={auth.name} onLogout={onLogout} />
      <main className="mx-auto max-w-6xl space-y-4 px-5 py-8">
        {error && <p className="rounded-xl bg-coral/10 px-4 py-3 text-sm font-bold text-coral">{error}</p>}
        {view === "home" && <Dashboard data={data} token={token} name={auth.name} setView={setView} reload={reload} fail={fail} />}
        {view === "flashcards" && <Flashcards cards={data.cards} token={token} reload={reload} fail={fail} />}
        {view === "quiz" && <Quiz cards={data.cards} setView={setView} />}
        {view === "upload" && <Upload token={token} reload={reload} subjects={subjects} />}
        {view === "log" && <LogSession token={token} reload={reload} fail={fail} subjects={subjects} />}
      </main>
    </>
  );
}

export default function Home() {
  const [auth, setAuth] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = readToken();
    let name = "";
    try { name = localStorage.getItem("edupulse_name") || ""; } catch {}
    if (token) setAuth({ token, name });
    setReady(true);
  }, []);

  const login = (data) => {
    writeToken(data.token);
    try { localStorage.setItem("edupulse_name", data.name); } catch {}
    setAuth(data);
  };
  const logout = useCallback(() => { writeToken(""); setAuth(null); }, []);

  if (!ready) return null;
  return auth ? <Shell auth={auth} onLogout={logout} /> : <Landing onAuth={login} />;
}
