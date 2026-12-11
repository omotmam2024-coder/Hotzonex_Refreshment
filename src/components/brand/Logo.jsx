import { CAP_PATH, CAP_STROKE, DISC, MONOGRAM, SHIMMER } from "./mark.js";

/** The Hotzonex crown-cork mark. mono = single ink colour for print. */
export function Mark({ size = 36, mono = false, className, title = "Hotzonex" }) {
  const cap = mono ? "currentColor" : "var(--brand)";
  const disc = mono ? "#fff" : "var(--bg)";
  const ink = mono ? "currentColor" : "var(--brand)";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <path d={CAP_PATH} fill={cap} stroke={cap} {...CAP_STROKE} />
      <circle {...DISC} fill={disc} />
      <path d={MONOGRAM} fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
      <path d={SHIMMER} fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
}

/** Mark + wordmark. */
export function Logo({ size = 36, sub = "Refreshment Centre", mono = false }) {
  return (
    <div className="logo">
      <Mark size={size} mono={mono} title="" />
      <div>
        <div className="logo__name">Hotzonex</div>
        {sub && <div className="logo__sub">{sub}</div>}
      </div>
    </div>
  );
}
