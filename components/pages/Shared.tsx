"use client";

import { useState } from "react";
import { useSharedEntry } from "@/lib/entries";
import { HONEY_GOAL } from "@/lib/progress";
import { createClient } from "@/lib/supabase/client";
import type { Drop, Photo, Texts } from "@/lib/types";
import { usePhotoUrls } from "@/lib/usePhotoUrls";
import { CommitText, Loadable } from "../ui";
import type { PageProps } from "./Written";

type Checks = { checked: Record<string, boolean>; notes: Texts };
const LINES = [0, 1, 2, 3].flatMap((r) => [[0, 1, 2, 3].map((c) => r * 4 + c), [0, 1, 2, 3].map((c) => c * 4 + r)]).concat([[0, 5, 10, 15], [3, 6, 9, 12]]);

export function BingoPage({ page, session }: PageProps) {
  const entry = useSharedEntry<Checks>(session, page.id, { checked: {}, notes: {} });
  const { checked } = entry.data;
  const won = LINES.filter((l) => l.every((i) => checked[i]));
  const full = page.items?.every((_, i) => checked[i]);
  return (
    <Loadable entry={entry}>
      {won.length > 0 && <p key={won.length} className="reveal mb-5 text-center text-2xl font-bold">{full ? "Carton plein ! Un câlin d’ourson de 2 minutes 🐻💛" : `${won.length} ligne${won.length > 1 ? "s" : ""} complète${won.length > 1 ? "s" : ""} = ${won.length} bisou${won.length > 1 ? "s" : ""} 💋`}</p>}
      <div className="grid grid-cols-4 gap-1.5 md:gap-3">
        {page.items?.map((item, i) => (
          <button key={item} aria-pressed={!!checked[i]} onClick={() => { const v = !checked[i]; entry.change((d) => ({ ...d, checked: { ...d.checked, [i]: v } })); }}
            className={`flex min-h-28 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl p-1 text-center text-[11px] font-bold leading-tight hyphens-auto md:min-h-36 md:p-3 md:text-base ${checked[i] ? "bg-[#f2b33d]" : "border border-[#ead9bc] bg-white"} ${won.some((l) => l.includes(i)) ? "ring-4 ring-[#c8323c]" : ""}`}>
            {checked[i] && <span className="reveal text-2xl md:text-4xl" aria-hidden>🍯</span>}{item}
          </button>
        ))}
      </div>
    </Loadable>
  );
}

export function AdventPage({ page, session }: PageProps) {
  const entry = useSharedEntry<Checks>(session, page.id, { checked: {}, notes: {} });
  const [open, setOpen] = useState<number | null>(null);
  const { checked, notes } = entry.data;
  return (
    <Loadable entry={entry}>
      <div className="grid grid-cols-4 gap-2 md:grid-cols-6 md:gap-3">
        {page.items?.map((item, i) => (
          <button key={item} aria-expanded={open === i} aria-label={`Défi ${i + 1}${checked[i] ? ", fait" : ""}`} onClick={() => setOpen(open === i ? null : i)}
            className={`relative grid aspect-square place-items-center rounded-2xl border-4 text-2xl font-black md:text-3xl ${checked[i] ? "border-[#c9821c] bg-[#f2b33d]" : "border-[#8a5a2b] bg-[#d9a566] text-[#4a2e16]"} ${open === i ? "ring-4 ring-[#c8323c]" : ""}`}>
            {i + 1}{checked[i] && <span className="absolute right-0.5 top-0 text-base md:text-xl" aria-hidden>🍯</span>}
          </button>
        ))}
      </div>
      {open === null ? <p className="mt-6 text-center font-bold text-[#8a5a2b]">Ouvrez une case pour découvrir le défi.</p> : (
        <article key={open} className="card reveal mt-6 p-5">
          <h2 className="text-2xl">Défi {open + 1}</h2>
          <p className="mt-2 text-lg font-bold">{page.items?.[open]}</p>
          <button className={`btn mt-4 ${checked[open] ? "btn-honey" : "btn-primary"}`} aria-pressed={!!checked[open]} onClick={() => { const i = open, v = !checked[i]; entry.change((d) => ({ ...d, checked: { ...d.checked, [i]: v } })); }}>{checked[open] ? "🍯 Fait !" : "C’est fait !"}</button>
          <CommitText className="mt-4 bg-[#fff8ec] p-3" label="Un souvenir de ce défi" placeholder="Un souvenir de ce défi…" value={notes[open] ?? ""} onCommit={(v) => entry.change((d) => ({ ...d, notes: { ...d.notes, [open]: v } }))} />
        </article>
      )}
    </Loadable>
  );
}

export function HoneyJarPage({ page, session }: PageProps) {
  const entry = useSharedEntry<{ drops: Drop[] }>(session, page.id, { drops: [] });
  const [text, setText] = useState("");
  const { drops } = entry.data;
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const drop: Drop = { id: crypto.randomUUID(), text: text.trim(), by: session.me.display_name, at: new Date().toISOString() };
    setText("");
    entry.change((d) => (d.drops.some((x) => x.id === drop.id) ? d : { drops: [...d.drops, drop] }));
  };
  return (
    <Loadable entry={entry}>
      <div className="grid gap-6 md:grid-cols-[250px_1fr]">
        <div className="relative mx-auto h-72 w-56 overflow-hidden rounded-[45%_45%_35%_35%] border-[10px] border-[#c9821c] bg-[#fff2d7]">
          <div className="absolute inset-x-0 bottom-0 bg-[#f2b33d] transition-all duration-700" style={{ height: `${Math.min(100, (drops.length / HONEY_GOAL) * 100)}%` }} />
          <div className="absolute inset-0 grid place-items-center"><strong className="rounded-full bg-white/90 px-4 py-2 text-2xl">{drops.length}/{HONEY_GOAL}</strong></div>
        </div>
        <div className="min-w-0">
          <form className="flex flex-wrap gap-2" onSubmit={add}>
            <input className="input min-w-0 flex-1 basis-52" aria-label="Un petit bonheur" placeholder="Ajoute un petit bonheur…" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn btn-honey">Ajouter</button>
          </form>
          {drops.length >= HONEY_GOAL && <p className="reveal mt-4 text-center text-xl font-bold">Le pot est plein de bonheur ! 🍯💛</p>}
          <ul className="mt-4 space-y-2">
            {[...drops].reverse().map((drop) => (
              <li key={drop.id} className="card flex items-start gap-3 p-3"><span aria-hidden>🍯</span><span className="min-w-0 flex-1 break-words"><strong>{drop.by}</strong> · {drop.text}</span>
                <button aria-label={`Retirer « ${drop.text} »`} className="px-2 font-bold text-[#8a5a2b]" onClick={() => entry.change((d) => ({ drops: d.drops.filter((x) => x.id !== drop.id) }))}>×</button></li>
            ))}
          </ul>
        </div>
      </div>
    </Loadable>
  );
}

async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error("compression"))), "image/jpeg", 0.85));
}

export function PhotoPage({ page, session }: PageProps) {
  const entry = useSharedEntry<{ photos: Photo[] }>(session, page.id, { photos: [] });
  const { photos } = entry.data;
  const slots = page.photoSlots ?? 1;
  const urls = usePhotoUrls(photos.map((p) => p.path));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function add(file?: File) {
    if (!file) return;
    setBusy(true); setMessage("");
    try {
      const blob = await compress(file);
      const path = `${session.bookId}/${crypto.randomUUID()}.jpg`;
      const { error } = await createClient().storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
      if (error) setMessage(`La photo n'a pas pu être envoyée : ${error.message}`);
      else entry.change((d) => (d.photos.some((p) => p.path === path) ? d : { photos: [...d.photos, { path, caption: "" }] }));
    } catch { setMessage("Cette image n'est pas lisible ici. Essaie avec une photo JPG ou PNG."); }
    setBusy(false);
  }
  async function remove(path: string) {
    if (!confirm("Retirer cette photo du livre ?")) return;
    entry.change((d) => ({ photos: d.photos.filter((p) => p.path !== path) }));
    await createClient().storage.from("photos").remove([path]);
  }

  return (
    <Loadable entry={entry}>
      {message && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{message}</p>}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo, i) => (
          <figure key={photo.path} className={`bg-white p-3 pb-5 shadow-xl ${i % 2 ? "rotate-1" : "-rotate-1"}`}>
            <div className="grid aspect-square place-items-center overflow-hidden bg-[#f3e7d0]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {urls[photo.path] ? <img src={urls[photo.path]} alt={photo.caption || "Photo de nous deux"} className="h-full w-full object-contain" /> : "🐻"}
            </div>
            <CommitText className="mt-3 text-center" label="Légende" placeholder="Une légende…" value={photo.caption} onCommit={(caption) => entry.change((d) => ({ photos: d.photos.map((p) => (p.path === photo.path ? { ...p, caption } : p)) }))} />
            <button className="mt-1 w-full text-sm font-bold text-[#8a5a2b] underline" onClick={() => void remove(photo.path)}>Retirer</button>
          </figure>
        ))}
        {Array.from({ length: Math.max(0, slots - photos.length) }, (_, i) => (
          <label key={`vide-${i}`} className={`grid aspect-square place-items-center border-4 border-dashed border-[#ead9bc] bg-white p-4 text-center font-bold focus-within:border-[#f2b33d] ${busy ? "opacity-60" : "cursor-pointer hover:border-[#f2b33d]"}`}>
            <span><span className="text-4xl" aria-hidden>📷</span><br />{busy ? "Envoi…" : "Ajouter une photo"}</span>
            <input className="sr-only" type="file" accept="image/*" disabled={busy} onChange={(e) => { void add(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        ))}
      </div>
    </Loadable>
  );
}
