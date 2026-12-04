/* every arrow on the site, in one style: thin straight strokes with
   square ends and sharp corners, drawn in currentColor. use these
   instead of arrow characters (→ ← ↗), which take the look of
   whatever font they land in.

     arrow("right" | "left" | "up-right", size, extra classes)
       a link or button arrow: "go", "back", "out to another site"
     chevron("up" | "down" | "left" | "right", size, extra classes)
       a control's direction (the snake d-pad, a row hint)

   size is the box in px. the line is 1.5px, or an eighth of the box
   once that's bigger, so small and large arrows keep the same weight.
   returns markup: <Fragment set:html={...} /> in .astro, innerHTML in
   scripts. the svg carries class "arrow" (see global.css) */

type ArrowDir = "right" | "left" | "up-right";
type ChevronDir = "up" | "down" | "left" | "right";

/* drawn in a 16 unit box */
const ARROWS: Record<ArrowDir, string> = {
  right: "M1.5 8h12M9 3.5 13.5 8 9 12.5",
  left: "M14.5 8h-12M7 3.5 2.5 8 7 12.5",
  "up-right": "M2.4 13.6 13.6 2.4M4.8 2.4h8.8v8.8",
};
const CHEVRONS: Record<ChevronDir, string> = {
  up: "M3.5 10.5 8 6l4.5 4.5",
  down: "M3.5 5.5 8 10l4.5-4.5",
  left: "M10 3.5 5.5 8l4.5 4.5",
  right: "M6 3.5 10.5 8 6 12.5",
};

function svg(d: string, size: number, cls: string): string {
  const line = Math.max(1.5, size / 8);
  const sw = ((line * 16) / size).toFixed(2);
  return `<svg class="arrow${cls ? ` ${cls}` : ""}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="square" stroke-linejoin="miter"><path d="${d}"/></svg>`;
}

export const arrow = (dir: ArrowDir, size = 12, cls = "") => svg(ARROWS[dir], size, cls);
export const chevron = (dir: ChevronDir, size = 14, cls = "") => svg(CHEVRONS[dir], size, cls);
