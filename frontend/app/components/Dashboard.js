import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { call } from "../lib";

function Stat({ label, value, tone }) {
  return (
    <div className={`rounded-2xl p-4 ${tone}`}>
      <p className="text-sm font-bold text-ink/70">{label}</p>
      <p className="mt-1 text-3xl font-black">{value}</p>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section className="card">
      <h2 className="mb-4 text-lg font-black">{title}</h2>
      {children}
    </section>
  );
}

const TILES = [
  ["flashcards", "Make flashcards", "bg-pink/20"],
  ["quiz", "Take a quiz", "bg-sun/30"],
  ["upload", "Upload subject data", "bg-mint/20"],
  ["log", "Log a session", "bg-brand/10"]
];

export default function Dashboard({ data, token, name, setView, reload, fail }) {
  const { sessions, insights } = data;
  const s = insights && !insights.empty ? insights.summary : null;
  const act = (fn) => async () => { try { await fn(); reload(); } catch (err) { fail(err); } };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-black text-deep">Hi {name}, what are you learning today?</h1>
        <p className="text-ink/70">Pick something to start, or check how your study time is going.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {TILES.map(([view, label, tone]) => (
          <button key={view} onClick={() => setView(view)} className={`rounded-2xl p-5 text-left text-lg font-black shadow-[0_4px_0_0_#e7ddf5] transition hover:-translate-y-0.5 ${tone}`}>{label}</button>
        ))}
      </div>

      {s && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <Stat tone="bg-brand/10" label="Total hours" value={s.total_hours} />
          <Stat tone="bg-sun/30" label="Sessions" value={s.sessions} />
          <Stat tone="bg-mint/20" label="Average focus" value={`${s.avg_focus} / 5`} />
          <Stat tone="bg-pink/20" label="Consistency" value={`${s.consistency}%`} />
          <Stat tone="bg-mist" label="Score trend" value={s.score_trend_per_week === null ? "n/a" : `${s.score_trend_per_week > 0 ? "+" : ""}${s.score_trend_per_week}/wk`} />
        </div>
      )}

      <Panel title="Recommendations">
        {insights?.recommendations?.length ? (
          <ul className="list-disc space-y-2 pl-5">{insights.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ul>
        ) : <p className="text-ink/60">Log a few sessions to get recommendations.</p>}
        {!s && (
          <button onClick={act(() => call("/seed", token, { method: "POST" }))} className="btn btn-light mt-4">Load sample data</button>
        )}
      </Panel>

      {s && (
        <div className="grid gap-6 md:grid-cols-2">
          <Panel title="Focus by start hour">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={insights.hourly}><CartesianGrid strokeDasharray="3 3" stroke="#e7ddf5" /><XAxis dataKey="start_hour" /><YAxis domain={[0, 5]} /><Tooltip /><Bar dataKey="focus" fill="#8854c0" radius={[6, 6, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </Panel>
          <Panel title="Minutes studied per day">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={insights.daily}><CartesianGrid strokeDasharray="3 3" stroke="#e7ddf5" /><XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} /><YAxis /><Tooltip /><Bar dataKey="minutes" fill="#ffc83d" radius={[6, 6, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </Panel>
          <Panel title="Subjects">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-ink/60"><th>Subject</th><th>Hours</th><th>Focus</th><th>Avg score</th></tr></thead>
              <tbody>{insights.subjects.map((x) => (
                <tr key={x.subject} className="border-t-2 border-mist"><td className="py-2 font-bold">{x.subject}</td><td>{(x.minutes / 60).toFixed(1)}</td><td>{x.focus}</td><td>{x.score ?? "n/a"}</td></tr>
              ))}</tbody>
            </table>
          </Panel>
          <Panel title="Study patterns found">
            {insights.clusters.length ? (
              <ul className="space-y-3">{insights.clusters.map((c) => (
                <li key={c.label} className="rounded-xl bg-cream p-3 text-sm">
                  <p className="font-black">{c.label}</p>
                  <p className="text-ink/70">{c.sessions} sessions, usually around {Math.round(c.avg_hour)}:00, {c.avg_duration} min, focus {c.avg_focus}</p>
                </li>
              ))}</ul>
            ) : <p className="text-ink/60">Log at least 6 sessions to detect patterns.</p>}
          </Panel>
        </div>
      )}

      <Panel title="Recent sessions">
        {sessions.length === 0 ? <p className="text-ink/60">No sessions yet. Log one or upload a CSV.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-ink/60"><th>Date</th><th>Subject</th><th>Start</th><th>Minutes</th><th>Focus</th><th>Score</th><th></th></tr></thead>
              <tbody>{sessions.slice(0, 15).map((x) => (
                <tr key={x.id} className="border-t-2 border-mist"><td className="py-2">{x.study_date}</td><td className="font-bold">{x.subject}</td><td>{String(x.start_hour).padStart(2, "0")}:00</td><td>{x.duration_min}</td><td>{x.focus}</td><td>{x.score ?? "-"}</td>
                  <td><button onClick={act(() => call(`/sessions/${x.id}`, token, { method: "DELETE" }))} className="font-bold text-coral hover:underline">Delete</button></td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
