export const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export const today = () => new Date().toISOString().slice(0, 10);

export const readToken = () => { try { return localStorage.getItem("edupulse_token") || ""; } catch { return ""; } };
export const writeToken = (t) => { try { t ? localStorage.setItem("edupulse_token", t) : localStorage.removeItem("edupulse_token"); } catch {} };

function describe(detail) {
  if (!Array.isArray(detail)) return detail;
  return detail.slice(0, 3).map((d) => {
    const i = (d.loc || []).findIndex((x) => typeof x === "number");
    return i >= 0 ? `Row ${d.loc[i] + 1} ${d.loc[i + 1] ?? ""}: ${d.msg}` : d.msg;
  }).join(". ");
}

export async function call(path, token, options = {}) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(describe(data.detail) || "Request failed");
    err.status = res.status;
    throw err;
  }
  return data;
}

export const friendly = (err) => (err.message === "Failed to fetch" ? "Cannot reach the API. Start the backend on port 8000." : err.message);

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); cell = ""; rows.push(row); row = []; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  const kept = rows.filter((r) => r.some((x) => x.trim() !== ""));
  if (!kept.length) return [];
  const head = kept[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  return kept.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
}

export function parseNotes(text) {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const m = line.match(/^(.+?)\s*(?:[:\t]|\s[-–—]\s)\s*(.+)$/);
    return m ? { front: m[1].trim(), back: m[2].trim() } : null;
  }).filter(Boolean);
}

export function download(name, content) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
