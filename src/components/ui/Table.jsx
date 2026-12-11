/**
 * One table component for every list in the app.
 * columns: [{ key, label, align:"r", lead, className, cell:(row,i)=>node, foot:node }]
 * On phones, `stack` turns rows into labelled records.
 */
export function DataTable({ columns, rows, rowKey = r => r.id, onRowClick, foot, stack = true, minWidth, className = "" }) {
  const cls = c => [c.align === "r" && "r", c.lead && "lead", c.className].filter(Boolean).join(" ") || undefined;
  return (
    <div className="table-wrap">
      <table className={`table${stack ? " table--stack" : ""} ${className}`} style={minWidth ? { minWidth } : undefined}>
        <thead>
          <tr>{columns.map(c => <th key={c.key} className={c.align === "r" ? "r" : undefined}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={rowKey(row, i)} className={onRowClick ? "clickable" : undefined} onClick={onRowClick ? () => onRowClick(row) : undefined}>
              {columns.map(c => (
                <td key={c.key} className={cls(c)} data-label={c.lead || !c.label ? undefined : c.label}>{c.cell(row, i)}</td>
              ))}
            </tr>
          ))}
        </tbody>
        {foot && (
          <tfoot>
            <tr>{columns.map(c => <td key={c.key} className={cls(c)} data-label={c.lead || !c.label || c.foot == null ? undefined : c.label}>{c.foot}</td>)}</tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
