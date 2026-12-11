// Regenerates the SVG favicon and app icon from the same geometry the in-app logo uses.
// Usage: node scripts/make-icons.mjs
import { writeFileSync } from "node:fs";
import { markSvg } from "../src/components/brand/mark.js";

writeFileSync(new URL("../public/favicon.svg", import.meta.url), markSvg());
writeFileSync(new URL("../public/icon.svg", import.meta.url), markSvg({ bg: "#0A1622", size: 512 }));
console.log("Wrote public/favicon.svg and public/icon.svg");
