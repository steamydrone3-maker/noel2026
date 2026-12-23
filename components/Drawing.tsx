import { getStroke } from "perfect-freehand";
import type { Stroke } from "@/lib/types";

function outline(s: Stroke) {
  const pts = getStroke(s.p, { size: s.s, thinning: 0.4, smoothing: 0.6, streamline: 0.4 });
  if (!pts.length) return "";
  return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
}

export function Drawing({ strokes, label, ...rest }: { strokes: Stroke[]; label: string } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 1000 750" role="img" aria-label={label} className="block w-full rounded-2xl border border-[#ead9bc] bg-white" {...rest}>
      {strokes.map((s, i) => <path key={i} d={outline(s)} fill={s.c} />)}
    </svg>
  );
}
