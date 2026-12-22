"use client";

import { useEffect, useState } from "react";
import { useAutosave } from "@/lib/useAutosave";
import { SaveBadge } from "./SaveBadge";

export function QuestionPage({
  bookId, pageId, items, userId, names,
}: { bookId: string; pageId: string; items: string[]; userId: string; names: string[] }) {
  const slot = userId;
  const { save, status } = useAutosave(bookId, pageId, slot);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  useEffect(() => {
    const local = localStorage.getItem(`nh-${bookId}-${pageId}-${slot}`);
    if (local) setAnswers(JSON.parse(local).answers ?? {});
  }, [bookId, pageId, slot]);

  const update = (index: number, value: string) => {
    const next = { ...answers, [index]: value };
    setAnswers(next);
    save({ answers: next });
  };

  return (
    <div>
      <div className="mb-5 flex justify-end"><SaveBadge status={status} /></div>
      <div className="space-y-4">
        {items.map((item, i) => (
          <article key={item} className="card p-4 md:p-5">
            <p className="mb-3 font-extrabold">{i + 1}. {item}</p>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="rounded-2xl bg-[#fff8ec] p-3">
                <span className="mb-2 block text-sm font-black text-[#c8323c]">🐻 {names[0] ?? "Moi"}</span>
                <textarea
                  className="handwritten min-h-24 w-full resize-y border-0 bg-transparent text-xl outline-none"
                  value={answers[i] ?? ""}
                  onChange={(e) => update(i, e.target.value)}
                  placeholder="Écris ici…"
                />
              </label>
              <div className="rounded-2xl bg-white p-3">
                <span className="mb-2 block text-sm font-black text-[#8a5a2b]">🐻 {names[1] ?? "L'autre"}</span>
                <p className="handwritten text-xl text-[#8a7458]">La réponse de l’autre apparaîtra ici…</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
