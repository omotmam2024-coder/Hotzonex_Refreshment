// Number, money, name and date helpers — the single home for every formatter in the app.
export const nv = v => Number(v) || 0;
export const fmt = v => nv(v).toLocaleString();
export const money = v => `SSP ${fmt(v)}`;
export const signed = v => `${nv(v) >= 0 ? "+" : ""}${fmt(v)}`;
export const pct = r => `${(r * 100).toFixed(1)}%`;
export const compact = v => { const a = Math.abs(v); return a >= 1e6 ? `${(v / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M` : a >= 1e3 ? `${Math.round(v / 1e3)}K` : `${v}`; };
export const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;

// match item/customer names case-insensitively and tolerant of extra spaces ("South  Beer" == "South Beer")
export const normKey = s => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
// tidy a name for display (collapses accidental double spaces) without lower-casing
export const cleanName = s => String(s || "").trim().replace(/\s+/g, " ");
export const uid = () => Math.random().toString(36).slice(2, 9);

const asDate = s => new Date(s + "T00:00:00");
export const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** "Mon, 9 Jun" — used in lists */
export const niceDate = s => s ? asDate(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "No date";
/** "09 Jun 2026" — used on printed reports and tables */
export const dmy = s => s ? asDate(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";
/** "9 Jun" — chart axis */
export const shortDate = s => asDate(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
/** sort helper: newest date first */
export const byDateDesc = (a, b) => String(b.date || "").localeCompare(String(a.date || ""));
