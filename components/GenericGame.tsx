"use client";

import { useState } from "react";
import { SaveBadge } from "./SaveBadge";

type Props = {
  pageType: string; items: string[]; names: string[]; bookId: string; pageId: string; userId: string;
  save: (data: unknown, sealed?: boolean) => void; status: "idle" | "saving" | "saved" | "offline" | "error";
};

export function GenericGame({ pageType, items, names, save, status }: Props) {
  const [picks, setPicks] = useState<Record<string, string>>({});
  const update = (i: number, value: string) => {
    const next = { ...picks, [i]: value };
    setPicks(next);
    save(pageType === "rather" ? { picks: next } : pageType === "guess" ? { mine: next, guessOther: {} } : { picks: next });
  };

  if (pageType === "rather") {
    return <GameGrid items={items} names={names} status={status} render={(item, i) => {
      const parts = item.split("|").map(x => x.trim());
      return <><ChoiceButtons parts={parts} selected={picks[i]} onSelect={v => update(i, v)} />{picks[i] && <p className="handwritten mt-2 text-center text-lg">Votre choix est enregistré 🍯</p>}</>;
    }} />;
  }
  if (pageType === "whoofus") {
    return <GameGrid items={items} names={names} status={status} render={(item, i) => (
      <div className="grid grid-cols-2 gap-2">
        {[names[0] ?? "Moi", names[1] ?? "L'autre"].map((name, n) => <button key={name} onClick={() => update(i, n ? "partner" : "me")} className={`btn ${picks[i] === (n ? "partner" : "me") ? "btn-honey" : "border border-[#ead9bc] bg-white"}`}>{name}</button>)}
      </div>
    )} />;
  }
  if (pageType === "guess") {
    return <GameGrid items={items} names={names} status={status} render={(item, i) => (
      <div className="grid gap-2">
        <input className="input" placeholder="Ma réponse" onChange={e => update(i, `mine:${e.target.value}`)} />
        <input className="input" placeholder={`Je pense que ${names[1] ?? "l'autre"} répondra…`} />
      </div>
    )} />;
  }
  return (
    <div>
      <div className="mb-4 flex justify-end"><SaveBadge status={status} /></div>
      <div className="grid gap-3 md:grid-cols-2">{items.map((item, i) => <article key={item} className="card p-5"><p className="mb-3 font-bold">{i + 1}. {item}</p><textarea className="handwritten input min-h-20 text-xl" onChange={e => update(i, e.target.value)} /></article>)}</div>
    </div>
  );
}

function GameGrid({ items, status, render }: { items: string[]; names: string[]; status: Props["status"]; render: (item: string, i: number) => React.ReactNode }) {
  return <div><div className="mb-4 flex justify-end"><SaveBadge status={status} /></div><div className="grid gap-3 md:grid-cols-2">{items.map((item, i) => <article key={item} className="card p-5"><p className="mb-4 font-bold">{i + 1}. {item}</p>{render(item, i)}</article>)}</div></div>;
}

function ChoiceButtons({ parts, selected, onSelect }: { parts: string[]; selected?: string; onSelect: (v: string) => void }) {
  return <div className="grid grid-cols-2 gap-2">{parts.map((part, i) => <button key={part} onClick={() => onSelect(String(i))} className={`btn min-h-20 ${selected === String(i) ? "btn-honey" : "border border-[#ead9bc] bg-white"}`}>{part}</button>)}</div>;
}
