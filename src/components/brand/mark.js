// Geometry for the Hotzonex mark: a 21-crimp crown cork (bottle cap) with an HX monogram
// and a heat-shimmer line. Shared by <Logo/> and scripts/make-icons.mjs so the favicon,
// app icons and in-app logo can never drift apart.
const crimps = 21, outer = 22.3, inner = 20.2, c = 24;
const pts = [];
for (let i = 0; i < crimps * 2; i++) {
  const r = i % 2 ? inner : outer, a = (Math.PI * i) / crimps - Math.PI / 2;
  pts.push(`${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`);
}
export const CAP_PATH = `M${pts.join("L")}Z`;
export const DISC = { cx: 24, cy: 24, r: 16.8 };
/** Rounds the crimps like a real pressed cap. */
export const CAP_STROKE = { strokeWidth: 1.6, strokeLinejoin: "round" };
export const MONOGRAM = "M14.5 16.5V26.5M21 16.5V26.5M14.5 21.5H21M26 16.5L33.5 26.5M33.5 16.5L26 26.5";
export const SHIMMER = "M14.5 31.2q2.38 -1.9 4.75 0t4.75 0t4.75 0t4.75 0";

/** Full SVG markup (used for favicon / PWA icons). */
export const markSvg = ({ cap = "#19D3B5", disc = "#0A1622", ink = "#19D3B5", size = 48, bg } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 48 48">` +
  (bg ? `<rect width="48" height="48" rx="10" fill="${bg}"/><g transform="translate(24 24) scale(0.8) translate(-24 -24)">` : "") +
  `<path d="${CAP_PATH}" fill="${cap}" stroke="${cap}" stroke-width="1.6" stroke-linejoin="round"/>` +
  `<circle cx="${DISC.cx}" cy="${DISC.cy}" r="${DISC.r}" fill="${disc}"/>` +
  `<path d="${MONOGRAM}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>` +
  `<path d="${SHIMMER}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round" opacity="0.75"/>` +
  (bg ? "</g>" : "") + `</svg>`;
