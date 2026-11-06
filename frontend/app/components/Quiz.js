"use client";
import { useMemo, useState } from "react";
import { shuffle } from "../lib";

function build(pool) {
  const answers = [...new Set(pool.map((c) => c.back))];
  return shuffle(pool).slice(0, 10).map((c) => ({
    q: c.front,
    subject: c.subject,
    answer: c.back,
    options: shuffle([c.back, ...shuffle(answers.filter((a) => a !== c.back)).slice(0, 3)])
  }));
}

export default function Quiz({ cards, setView }) {
  const [subject, setSubject] = useState("All");
  const [quiz, setQuiz] = useState(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);

  const subjects = useMemo(() => [...new Set(cards.map((c) => c.subject))], [cards]);
  const pool = subject === "All" ? cards : cards.filter((c) => c.subject === subject);
  const variety = new Set(pool.map((c) => c.back)).size;
  const start = () => { setQuiz(build(pool)); setI(0); setPicked(null); setScore(0); };

  if (!quiz) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <h1 className="text-4xl font-black text-deep">Quiz</h1>
        <div className="card space-y-4">
          <p>Answer multiple choice questions built from your flashcards.</p>
          <label className="block text-sm font-bold">Subject
            <select className="field mt-1" value={subject} onChange={(e) => setSubject(e.target.value)}>
              {["All", ...subjects].map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          {variety < 4 ? (
            <div className="space-y-3">
              <p className="rounded-xl bg-sun/30 p-3 text-sm font-bold">You need at least 4 cards with different answers in this selection to build a quiz. You have {variety}.</p>
              <button onClick={() => setView("flashcards")} className="btn btn-light">Add flashcards</button>
            </div>
          ) : <button onClick={start} className="btn btn-primary w-full">Start quiz</button>}
        </div>
      </div>
    );
  }

  const done = i >= quiz.length;
  if (done) {
    const pct = Math.round((score / quiz.length) * 100);
    return (
      <div className="mx-auto max-w-xl space-y-4 text-center">
        <h1 className="text-4xl font-black text-deep">{pct >= 70 ? "Great work" : "Keep practising"}</h1>
        <div className="card space-y-2">
          <p className="text-6xl font-black text-brand">{pct}%</p>
          <p>{score} of {quiz.length} correct</p>
        </div>
        <div className="flex justify-center gap-3">
          <button onClick={start} className="btn btn-primary">Play again</button>
          <button onClick={() => setQuiz(null)} className="btn btn-light">Change subject</button>
        </div>
      </div>
    );
  }

  const q = quiz[i];
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between text-sm font-bold">
        <span>Question {i + 1} of {quiz.length}</span>
        <span>Score {score}</span>
      </div>
      <div className="h-2 rounded-full bg-mist"><div className="h-2 rounded-full bg-brand transition-all" style={{ width: `${(i / quiz.length) * 100}%` }} /></div>
      <div className="card space-y-4">
        <p className="text-xs font-bold text-ink/60">{q.subject}</p>
        <h2 className="text-2xl font-black">{q.q}</h2>
        <div className="grid gap-3">
          {q.options.map((o) => {
            const state = picked === null ? "border-mist hover:border-brand" : o === q.answer ? "border-mint bg-mint/20" : o === picked ? "border-coral bg-coral/10" : "border-mist opacity-60";
            return (
              <button key={o} disabled={picked !== null} onClick={() => { setPicked(o); if (o === q.answer) setScore(score + 1); }}
                className={`rounded-xl border-2 px-4 py-3 text-left font-bold transition ${state}`}>{o}</button>
            );
          })}
        </div>
        {picked !== null && <button onClick={() => { setI(i + 1); setPicked(null); }} className="btn btn-primary w-full">{i + 1 === quiz.length ? "See results" : "Next question"}</button>}
      </div>
    </div>
  );
}
