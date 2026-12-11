import { useId, useMemo, useState } from "react";
import { normKey } from "../../lib/format.js";

/**
 * Free-text input with a suggestion list (products or customers).
 * options: [{ name, meta? }] — the user can still type a new name.
 */
export function Combobox({ value, onValue, options, placeholder, id, size, ariaLabel }) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const matches = useMemo(() => {
    const q = normKey(value);
    const list = (options || []).filter(o => !q || normKey(o.name).includes(q));
    return list.filter(o => normKey(o.name) !== q).slice(0, 8);
  }, [value, options]);
  const show = open && matches.length > 0;
  const choose = o => { onValue(o.name); setOpen(false); };

  return (
    <div className="combo">
      <input id={id} className={`input${size ? ` input--${size}` : ""}`} value={value} placeholder={placeholder} aria-label={ariaLabel}
        role="combobox" aria-expanded={show} aria-controls={listId} aria-autocomplete="list" autoComplete="off"
        onChange={e => { onValue(e.target.value); setOpen(true); setActive(0); }}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={e => {
          if (!show) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive(a => (a + 1) % matches.length); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive(a => (a - 1 + matches.length) % matches.length); }
          else if (e.key === "Enter") { e.preventDefault(); choose(matches[active]); }
          else if (e.key === "Escape") setOpen(false);
        }} />
      {show && (
        <ul className="combo__list" id={listId} role="listbox">
          {matches.map((o, i) => (
            <li key={o.name} role="option" aria-selected={i === active} className="combo__opt"
              onMouseDown={e => { e.preventDefault(); choose(o); }} onMouseEnter={() => setActive(i)}>
              <span>{o.name}</span>{o.meta && <span className="combo__meta">{o.meta}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
