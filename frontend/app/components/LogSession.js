"use client";
import { useState } from "react";
import { call, friendly, today } from "../lib";

const blank = { subject: "", study_date: today(), start_hour: 9, duration_min: 60, focus: 3, score: "" };

export default function LogSession({ token, reload, fail, subjects }) {
  const [form, setForm] = useState(blank);
  const [pred, setPred] = useState(null);
  const [note, setNote] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const nums = () => ({ start_hour: Number(form.start_hour), duration_min: Number(form.duration_min), focus: Number(form.focus) });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await call("/sessions", token, { method: "POST", body: JSON.stringify({ ...form, ...nums(), score: form.score === "" ? null : Number(form.score) }) });
      setForm({ ...blank, subject: form.subject });
      setNote("Session saved.");
      reload();
    } catch (err) { setNote(""); fail(err); }
  };

  const predict = async () => {
    if (!form.subject) return setNote("Enter a subject to predict a score.");
    try {
      setPred(await call("/predict", token, { method: "POST", body: JSON.stringify({ subject: form.subject, ...nums() }) }));
      setNote("");
    } catch (err) { setNote(friendly(err)); }
  };

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-4xl font-black text-deep">Log a study session</h1>
      <form onSubmit={submit} className="card space-y-3">
        <input className="field" list="subjects" required placeholder="Subject" value={form.subject} onChange={set("subject")} />
        <datalist id="subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
        <input className="field" type="date" required value={form.study_date} onChange={set("study_date")} />
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-bold">Start hour (0-23)<input className="field" type="number" min="0" max="23" value={form.start_hour} onChange={set("start_hour")} /></label>
          <label className="text-xs font-bold">Minutes<input className="field" type="number" min="5" max="720" value={form.duration_min} onChange={set("duration_min")} /></label>
          <label className="text-xs font-bold">Focus (1-5)<input className="field" type="number" min="1" max="5" value={form.focus} onChange={set("focus")} /></label>
          <label className="text-xs font-bold">Test score<input className="field" type="number" min="0" max="100" placeholder="optional" value={form.score} onChange={set("score")} /></label>
        </div>
        <button className="btn btn-primary w-full">Save session</button>
        <button type="button" onClick={predict} className="btn btn-light w-full">Predict score for these values</button>
        {note && <p className="text-sm font-bold text-deep">{note}</p>}
        {pred && (
          <p className="rounded-xl bg-cream p-3 text-sm">
            {pred.ready ? `Expected score about ${pred.predicted_score} (typically off by ${pred.typical_error}).${pred.subject_known ? "" : " This subject is new, so treat it as a rough guess."}` : pred.message}
          </p>
        )}
      </form>
    </div>
  );
}
