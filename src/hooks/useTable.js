import { useCallback, useEffect, useState } from "react";
import { byDateDesc } from "../lib/format.js";
import { friendlyError } from "../lib/db.js";

/** Adds or replaces a row by id and keeps the list newest-first. */
export const upsertSorted = (list, row) => {
  const exists = list.some(r => r.id === row.id);
  return [...(exists ? list.map(r => (r.id === row.id ? row : r)) : [row, ...list])].sort(byDateDesc);
};

/**
 * Loads one Supabase table once and exposes local mutations.
 * rows === null while loading. onError receives a friendly message.
 */
export function useTable(db, onError) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    let live = true;
    db.fetchAll()
      .then(r => { if (live) setRows(r); })
      .catch(e => { console.error(e); if (live) { setRows([]); onError?.(friendlyError(e, `load ${db.name.replace("_", " ")}`)); } });
    return () => { live = false; };
  }, [db]); // eslint-disable-line react-hooks/exhaustive-deps

  const upsert = useCallback(row => setRows(prev => upsertSorted(prev || [], row)), []);
  const upsertMany = useCallback(list => setRows(prev => list.reduce(upsertSorted, prev || [])), []);
  const removeIds = useCallback(ids => { const s = new Set(ids); setRows(prev => (prev || []).filter(r => !s.has(r.id))); }, []);
  const patchLocal = useCallback((ids, fields) => { const s = new Set(ids); setRows(prev => (prev || []).map(r => (s.has(r.id) ? { ...r, ...fields } : r))); }, []);

  return { rows, upsert, upsertMany, removeIds, patchLocal };
}
