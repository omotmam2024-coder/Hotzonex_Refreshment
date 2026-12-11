import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { compact, fmt } from "../../lib/format.js";
import { useChartColors } from "../../hooks/useTheme.jsx";
import { useIsMobile, useMedia } from "../../hooks/useMedia.js";
import { EmptyState } from "./Feedback.jsx";

function Tip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <div className="chart-tip__label">{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} className="chart-tip__row">
          <i className="chart-tip__dot" style={{ background: p.color }} />{p.name}: <strong>SSP {fmt(p.value)}</strong>
        </div>
      ))}
    </div>
  );
}

/**
 * Two-series bar chart in a card — used for daily sales, cash and stock batches.
 * series: [{ key, name, color: "teal"|"blue"|"amber"|"coral" }]
 */
export function BarChartCard({ title, data, series, empty }) {
  const C = useChartColors();
  const isMobile = useIsMobile();
  const still = useMedia("(prefers-reduced-motion: reduce)");
  return (
    <div className="card card--pad">
      <div className="card__head">
        <h3 className="card__title">{title}</h3>
        <div className="legend">{series.map(s => <span key={s.key}><i style={{ background: C[s.color] }} />{s.name}</span>)}</div>
      </div>
      {data.length === 0 ? <EmptyState inline>{empty}</EmptyState> : (
        <div className="chart-box"><ResponsiveContainer width="100%" height={isMobile ? 220 : 260}>
          <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: isMobile ? 28 : 8 }} barGap={3}>
            <CartesianGrid stroke={C.grid} vertical={false} />
            <XAxis dataKey="name" tick={{ fill: C.axis, fontSize: 11 }} axisLine={false} tickLine={false}
              angle={isMobile ? -30 : 0} textAnchor={isMobile ? "end" : "middle"} interval={isMobile ? "preserveStartEnd" : 0} height={isMobile ? 44 : 24} />
            <YAxis tick={{ fill: C.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={48} tickFormatter={compact} />
            <Tooltip content={<Tip />} cursor={{ fill: C.cursor }} />
            {series.map(s => <Bar key={s.key} dataKey={s.key} name={s.name} fill={C[s.color]} radius={[3, 3, 0, 0]} maxBarSize={24} isAnimationActive={!still} />)}
          </BarChart>
        </ResponsiveContainer></div>
      )}
    </div>
  );
}
