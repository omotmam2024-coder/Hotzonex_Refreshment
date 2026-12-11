import { useIsMobile } from "../../hooks/useMedia.js";
import { fmt } from "../../lib/format.js";
import { Combobox } from "../ui/Combobox.jsx";
import { Field, Input } from "../ui/Field.jsx";
import { Button, IconButton } from "../ui/Button.jsx";
import { Readout } from "../ui/Stat.jsx";

/**
 * One editor for every list of line items in the app (stock bought, items sold,
 * items taken on credit, customers put on credit).
 *
 * fields:  [{ key, label, kind: "name"|"number", options?, placeholder?, width? }]
 * results: item => [{ label, value, tone? }]   read-only figures under/after each line
 * notes:   item => node                          hints under a line (cards only)
 * onPick:  (item, key, value) => item            optional, e.g. fill the price when a product is picked
 * table:   render as a spreadsheet on tablets/desktops (stock purchases)
 * totals:  [{ label, value, tone? }]             footer row (table mode)
 */
export function LineItemsEditor({ items, onChange, blank, fields, results, notes, onPick, table, totals, addLabel = "Add another item", tone }) {
  const isMobile = useIsMobile();
  const set = (id, key, value) => onChange(items.map(it => {
    if (it.id !== id) return it;
    return onPick ? onPick(it, key, value) : { ...it, [key]: value };
  }));
  const remove = id => onChange(items.filter(it => it.id !== id));
  const add = () => onChange([...items, blank()]);

  const control = (it, f, id, size) => f.kind === "name"
    ? <Combobox id={id} size={size} value={it[f.key]} options={f.options} placeholder={f.placeholder} ariaLabel={f.label} onValue={v => set(it.id, f.key, v)} />
    : <Input id={id} size={size} number={f.kind === "number"} value={it[f.key]} placeholder={f.placeholder} aria-label={f.label} onValue={v => set(it.id, f.key, v)} />;

  const addButton = <Button variant="dashed" className={tone === "warn" ? "btn--warn" : ""} icon="add" onClick={add}>{addLabel}</Button>;

  if (table && !isMobile) {
    return (
      <div className="stack">
        <div className="table-wrap">
          <table className="table table--edit" style={{ minWidth: 880 }}>
            <thead>
              <tr>
                <th style={{ width: 36 }}>#</th>
                {fields.map(f => <th key={f.key} className={f.kind === "number" ? "r" : undefined}>{f.label}</th>)}
                {results(items[0] || blank()).map(r => <th key={r.label} className="r">{r.label}</th>)}
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={it.id}>
                  <td className="t-muted">{i + 1}</td>
                  {fields.map(f => <td key={f.key} style={{ minWidth: f.kind === "name" ? 170 : 96 }}>{control(it, f, undefined, "cell")}</td>)}
                  {results(it).map(r => <td key={r.label} className={`r strong${r.tone ? ` t-${r.tone}` : ""}`}>{fmt(r.value)}</td>)}
                  <td className="actions"><IconButton icon="trash" label="Remove line" danger onClick={() => remove(it.id)} /></td>
                </tr>
              ))}
            </tbody>
            {totals && (
              <tfoot>
                <tr>
                  <td /><td>Totals</td><td colSpan={fields.length - 1} />
                  {totals.map(t => <td key={t.label} className={`r${t.tone ? ` t-${t.tone}` : ""}`}>{fmt(t.value)}</td>)}
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        {addButton}
      </div>
    );
  }

  const [nameField, ...rest] = fields;
  return (
    <div className="stack">
      {items.map((it, i) => (
        <div key={it.id} className="card line">
          <div className="line__head">
            <span className="line__index">{i + 1}</span>
            {control(it, nameField)}
            <IconButton icon="trash" label="Remove line" danger onClick={() => remove(it.id)} />
          </div>
          {rest.length > 0 && (
            <div className="line__fields">
              {rest.map(f => <Field key={f.key} label={f.label}>{id => control(it, f, id)}</Field>)}
            </div>
          )}
          {results && (
            <div className="line__results">
              {results(it).map(r => <Readout key={r.label} label={r.label} value={r.value} tone={r.tone} />)}
            </div>
          )}
          {notes?.(it)}
        </div>
      ))}
      {addButton}
    </div>
  );
}
