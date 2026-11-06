"use client";
import { useMemo, useState } from "react";
import { call, shuffle } from "../lib";

function FlipCard({ card, onDelete }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setFlipped(!flipped)} aria-label={flipped ? "Show question" : "Show answer"}
        className={`h-44 w-full rounded-2xl border-2 p-5 text-left transition ${flipped ? "border-brand bg-brand text-white" : "border-mist bg-white hover:border-brand"}`}>
        <span className="text-xs font-bold opacity-70">{card.subject}</span>
        <p className="mt-2 line-clamp-4 text-lg font-extrabold">{flipped ? card.back : card.front}</p>
        <span className="absolute bottom-3 left-5 text-xs opacity-60">{flipped ? "Answer" : "Tap to flip"}</span>
      </button>
      <button onClick={() => onDelete(card.id)} className={`absolute bottom-3 right-4 text-xs font-bold underline ${flipped ? "text-white" : "text-coral"}`}>Delete</button>
    </div>
  );
}

export default function Flashcards({ cards, token, reload, fail }) {
  const [subject, setSubject] = useState("All");
  const [form, setForm] = useState({ subject: "", front: "", back: "" });
  const [study, setStudy] = useState(null);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const subjects = useMemo(() => [...new Set(cards.map((c) => c.subject))], [cards]);
  const shown = subject === "All" ? cards : cards.filter((c) => c.subject === subject);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const add = async (e) => {
    e.preventDefault();
    try { await call("/flashcards", token, { method: "POST", body: JSON.stringify(form) }); setForm({ ...form, front: "", back: "" }); reload(); } catch (err) { fail(err); }
  };
  const remove = async (id) => { try { await call(`/flashcards/${id}`, token, { method: "DELETE" }); reload(); } catch (err) { fail(err); } };
  const go = (n) => { setIdx(n); setFlipped(false); };

  if (study) {
    const card = study[idx];
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <div className="flex items-center justify-between">
          <button onClick={() => setStudy(null)} className="btn btn-light">Back to deck</button>
          <p className="font-bold">{idx + 1} / {study.length}</p>
        </div>
        <button onClick={() => setFlipped(!flipped)} className={`grid h-72 w-full place-items-center rounded-3xl border-2 p-8 text-center text-2xl font-extrabold transition ${flipped ? "border-brand bg-brand text-white" : "border-mist bg-white"}`}>
          {flipped ? card.back : card.front}
        </button>
        <p className="text-center text-sm text-ink/60">{flipped ? "Answer" : "Tap the card to see the answer"} · {card.subject}</p>
        <div className="flex justify-center gap-3">
          <button disabled={idx === 0} onClick={() => go(idx - 1)} className="btn btn-light">Previous</button>
          <button onClick={() => { setStudy(shuffle(study)); go(0); }} className="btn btn-light">Shuffle</button>
          <button disabled={idx === study.length - 1} onClick={() => go(idx + 1)} className="btn btn-primary">Next</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl font-black text-deep">Flashcards</h1>
        <button disabled={!shown.length} onClick={() => { setStudy(shuffle(shown)); go(0); }} className="btn btn-primary">Study {shown.length} cards</button>
      </div>

      <form onSubmit={add} className="card grid gap-3 md:grid-cols-4">
        <input className="field" list="deck-subjects" required placeholder="Subject" value={form.subject} onChange={set("subject")} />
        <datalist id="deck-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
        <input className="field" required maxLength={500} placeholder="Front (question or term)" value={form.front} onChange={set("front")} />
        <input className="field" required maxLength={1000} placeholder="Back (answer)" value={form.back} onChange={set("back")} />
        <button className="btn btn-primary">Add card</button>
      </form>

      <div className="flex flex-wrap gap-2">
        {["All", ...subjects].map((s) => (
          <button key={s} onClick={() => setSubject(s)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${subject === s ? "bg-brand text-white" : "border-2 border-mist bg-white text-deep hover:border-brand"}`}>{s}</button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="card text-ink/70">No cards yet. Add one above, or go to Upload data to import your notes.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{shown.map((c) => <FlipCard key={c.id} card={c} onDelete={remove} />)}</div>
      )}
    </div>
  );
}
