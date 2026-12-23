"use client";

import { useRef, useState } from "react";
import { useMyEntry } from "@/lib/entries";
import { PALETTE } from "@/lib/art/svg";
import type { Stroke } from "@/lib/types";
import { Drawing } from "../Drawing";
import { Loadable } from "../ui";
import type { PageProps } from "./Written";

const COLORS = [["Brun", PALETTE.brunFonce], ["Rouge", PALETTE.rouge], ["Miel", PALETTE.miel], ["Sapin", PALETTE.sapin], ["Nuit", PALETTE.nuit], ["Rose", PALETTE.rose]];
const ERASER = "#ffffff";

export function DrawingPage({ page, session }: PageProps) {
  const entry = useMyEntry<{ strokes: Stroke[] }>(session, page.id, { strokes: [] });
  const [color, setColor] = useState(PALETTE.brunFonce);
  const [size, setSize] = useState(10);
  const [current, setCurrent] = useState<Stroke | null>(null);
  const live = useRef<Stroke | null>(null);
  const { strokes } = entry.data;

  const point = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return [Math.round(((e.clientX - box.left) / box.width) * 1000), Math.round(((e.clientY - box.top) / box.height) * 750), Math.round((e.pressure || 0.5) * 100) / 100];
  };
  const set = (s: Stroke | null) => { live.current = s; setCurrent(s); };
  const end = () => {
    const s = live.current;
    if (!s) return;
    set(null);
    entry.save({ strokes: [...strokes, s] });
  };

  return (
    <Loadable entry={entry}>
      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-xl">🐻 {session.me.display_name}</h2>
          <Drawing strokes={current ? [...strokes, current] : strokes} label="Mon dessin" style={{ touchAction: "none", cursor: "crosshair" }}
            onPointerDown={(e) => { if (live.current) return; e.currentTarget.setPointerCapture(e.pointerId); set({ c: color, s: color === ERASER ? size * 3 : size, p: [point(e)] }); }}
            onPointerMove={(e) => { if (live.current && e.isPrimary) set({ ...live.current, p: [...live.current.p, point(e)] }); }}
            onPointerUp={end} onPointerCancel={end} />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {COLORS.map(([name, c]) => <button key={c} aria-label={name} aria-pressed={color === c} onClick={() => setColor(c)} className={`h-10 w-10 rounded-full border-4 ${color === c ? "border-[#4a2e16]" : "border-white shadow"}`} style={{ background: c }} />)}
            <button aria-pressed={color === ERASER} onClick={() => setColor(ERASER)} className={`btn ${color === ERASER ? "btn-honey" : "border border-[#ead9bc] bg-white"}`}>Gomme</button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm font-bold">Taille <input type="range" min={4} max={40} value={size} onChange={(e) => setSize(+e.target.value)} /></label>
            <button className="btn border border-[#ead9bc] bg-white" disabled={!strokes.length} onClick={() => entry.save({ strokes: strokes.slice(0, -1) })}>Annuler</button>
            <button className="btn border border-[#ead9bc] bg-white" disabled={!strokes.length} onClick={() => { if (confirm("Effacer tout ton dessin ?")) entry.save({ strokes: [] }); }}>Effacer</button>
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-xl">🐻 {session.partner?.display_name ?? "Ton amour"}</h2>
          <Drawing strokes={entry.other.strokes} label="Le dessin de l'autre" />
          {!entry.other.strokes.length && <p className="mt-3 text-sm text-[#8a7458]">Pas encore de dessin.</p>}
        </section>
      </div>
    </Loadable>
  );
}
