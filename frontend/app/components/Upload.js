"use client";
import { useState } from "react";
import { call, download, friendly, parseCsv, parseNotes } from "../lib";

const SESSION_TEMPLATE = "subject,study_date,start_hour,duration_min,focus,score\nPhysics,2026-11-01,9,90,4,72\nMathematics,2026-11-02,20,60,3,\n";
const CARD_TEMPLATE = "front,back\nPowerhouse of the cell?,Mitochondria\nSI unit of force?,Newton\n";

function mapSession(r) {
  const score = r.score === undefined || r.score === "" ? null : Number(r.score);
  return {
    subject: r.subject,
    study_date: r.study_date || r.date,
    start_hour: Number(r.start_hour ?? r.hour),
    duration_min: Number(r.duration_min ?? r.minutes),
    focus: Number(r.focus),
    score
  };
}

function Importer({ title, help, template, templateName, accept, parse, endpoint, token, onDone, extra }) {
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const pick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) return setMsg({ type: "error", text: "File is larger than 1 MB." });
    try {
      const parsed = parse(await file.text(), file.name);
      if (!parsed.length) return setMsg({ type: "error", text: "No rows found. Check the file against the template." });
      if (parsed.length > 500) return setMsg({ type: "error", text: `Found ${parsed.length} rows. The limit is 500 per upload.` });
      setItems(parsed);
      setMsg({ type: "", text: "" });
    } catch { setMsg({ type: "error", text: "Could not read this file." }); }
  };

  const send = async () => {
    setBusy(true);
    try {
      const res = await call(endpoint, token, { method: "POST", body: JSON.stringify({ items }) });
      setMsg({ type: "ok", text: `Imported ${res.imported} rows.` });
      setItems([]);
      onDone();
    } catch (err) { setMsg({ type: "error", text: friendly(err) }); }
    setBusy(false);
  };

  return (
    <section className="card space-y-3">
      <h2 className="text-xl font-black">{title}</h2>
      <p className="text-sm text-ink/70">{help}</p>
      {extra}
      <div className="flex flex-wrap items-center gap-3">
        <input type="file" accept={accept} onChange={pick} className="text-sm" aria-label={title} />
        <button onClick={() => download(templateName, template)} className="text-sm font-bold text-deep underline">Download template</button>
      </div>
      {items.length > 0 && (
        <div className="space-y-2 rounded-xl bg-cream p-3 text-sm">
          <p className="font-bold">{items.length} rows ready. Preview:</p>
          <ul className="space-y-1 text-ink/80">{items.slice(0, 3).map((x, i) => <li key={i} className="truncate">{Object.values(x).filter((v) => v !== null && v !== "").join(" | ")}</li>)}</ul>
          <button disabled={busy} onClick={send} className="btn btn-primary">{busy ? "Importing" : `Import ${items.length} rows`}</button>
        </div>
      )}
      {msg.text && <p className={`text-sm font-bold ${msg.type === "ok" ? "text-mint" : "text-coral"}`}>{msg.text}</p>}
    </section>
  );
}

export default function Upload({ token, reload, subjects }) {
  const [subject, setSubject] = useState("");

  const parseCards = (text, name) => {
    if (name.toLowerCase().endsWith(".csv")) {
      return parseCsv(text).map((r) => ({
        subject: r.subject || subject,
        front: r.front || r.term || r.question,
        back: r.back || r.definition || r.answer
      })).filter((c) => c.front && c.back);
    }
    return parseNotes(text).map((c) => ({ ...c, subject }));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-4xl font-black text-deep">Upload your subject data</h1>
        <p className="text-ink/70">Bring in what you already have. Each upload takes up to 500 rows.</p>
      </div>

      <Importer
        title="Study sessions (CSV)"
        help="Columns: subject, study_date (YYYY-MM-DD), start_hour (0-23), duration_min, focus (1-5), score (optional). Imported sessions appear in your dashboard and insights."
        template={SESSION_TEMPLATE} templateName="edupulse-sessions-template.csv" accept=".csv"
        parse={(text) => parseCsv(text).map(mapSession)}
        endpoint="/sessions/bulk" token={token} onDone={reload}
      />

      <Importer
        title="Notes to flashcards (CSV or TXT)"
        help="CSV with front and back columns, or a TXT file with one card per line written as term: definition. Cards go into the subject below unless the CSV has a subject column."
        template={CARD_TEMPLATE} templateName="edupulse-flashcards-template.csv" accept=".csv,.txt"
        parse={parseCards} endpoint="/flashcards/bulk" token={token} onDone={reload}
        extra={
          <>
            <input className="field" list="upload-subjects" placeholder="Subject for these cards" value={subject} onChange={(e) => setSubject(e.target.value)} />
            <datalist id="upload-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
          </>
        }
      />
    </div>
  );
}
