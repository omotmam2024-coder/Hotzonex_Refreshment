// Supabase REST access. One generic table factory replaces the three copy-pasted CRUD objects.
const SUPA_URL = import.meta.env.VITE_SUPABASE_URL || "https://tpeffpenponsufclvyvo.supabase.co";
const SUPA_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRwZWZmcGVucG9uc3VmY2x2eXZvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyMTk3NDQsImV4cCI6MjA5Njc5NTc0NH0.g_qr4rzg7pojunRetY_0Jbw5BfqrB8GAL31X9DMjdZw";

const HEADERS = {
  "Content-Type": "application/json",
  apikey: SUPA_KEY,
  Authorization: `Bearer ${SUPA_KEY}`,
  Prefer: "return=representation",
};

export async function sbFetch(path, opts = {}) {
  let res;
  try {
    res = await fetch(`${SUPA_URL}/rest/v1${path}`, { ...opts, headers: { ...HEADERS, ...opts.headers } });
  } catch {
    // fetch only rejects on a real network/DNS/CORS failure
    throw new Error("Network error: could not reach the database. Check your internet connection.");
  }
  const body = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} — ${body || res.statusText || "request failed"}`);
  return body ? JSON.parse(body) : [];
}
export const enc = encodeURIComponent;

/** CRUD for one table, newest first. */
export const table = (name) => ({
  name,
  fetchAll: ()        => sbFetch(`/${name}?order=date.desc,created_at.desc`),
  insert:   (row)     => sbFetch(`/${name}`, { method: "POST", body: JSON.stringify(row) }),
  patch:    (id, row) => sbFetch(`/${name}?id=eq.${id}`, { method: "PATCH", body: JSON.stringify(row) }),
  remove:   (id)      => sbFetch(`/${name}?id=eq.${id}`, { method: "DELETE", headers: { Prefer: "" } }),
});

export const stockDb  = table("stock_batches");   // purchases: {name, date, capital, expenses, items[]}
export const dailyDb  = table("daily_sales");     // one row per trading day: {date, note, expenses, items[]}
export const creditDb = table("credit_entries");  // customer ledger: kind 'credit' | 'payment'

/** Returns the saved row from a PostgREST insert/patch response, or the fallback. */
export const firstRow = (rows, fallback) => (Array.isArray(rows) ? rows[0] : rows) || fallback;

/** Turns a raw database error into a sentence that says what to do. */
export function friendlyError(e, verb = "save") {
  const msg = String((e && e.message) || "");
  if (/Network error|Failed to fetch/i.test(msg)) return "Can't reach the database. Check your internet connection, or whether the Supabase project is paused.";
  if (/(exist|relation|schema cache)/i.test(msg)) {
    const t = (msg.match(/(stock_batches|daily_sales|credit_entries|app_users)/) || [])[1];
    if (/capital/i.test(msg)) return 'The "capital" column is missing. In Supabase run: alter table public.stock_batches add column if not exists capital numeric not null default 0;';
    return t ? `The ${t} table isn't set up in Supabase. Run schema.sql in the SQL editor.` : "A database table or column is missing. Run the latest schema.sql in Supabase.";
  }
  if (/row-level security|policy/i.test(msg)) return `Supabase blocked the ${verb} (row-level security). Add the anon policies from schema.sql.`;
  if (/jwt|expired|invalid.*key|HTTP 401|HTTP 403|apikey/i.test(msg)) return "Supabase rejected the key. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.";
  return msg ? `Could not ${verb}: ${msg.replace(/\s+/g, " ").slice(0, 180)}` : `Could not ${verb}. Check your connection and try again.`;
}
