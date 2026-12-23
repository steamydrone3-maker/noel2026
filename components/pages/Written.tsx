"use client";

import { useEffect, useState } from "react";
import type { Page } from "@/content/book";
import { useMyEntry } from "@/lib/entries";
import type { Session, Texts } from "@/lib/types";
import { GrowingText, Loadable, SealButton } from "../ui";

export type PageProps = { page: Page; session: Session };
const otherName = (s: Session) => s.partner?.display_name ?? "Ton amour";

function Zone({ name, mine, children }: { name: string; mine?: boolean; children: React.ReactNode }) {
  return (
    <div className={`rounded-2xl p-3 ${mine ? "bg-[#fff8ec] ring-1 ring-[#f2b33d]" : "bg-[#f7f2ea]"}`}>
      <span className={`mb-2 block text-sm font-black ${mine ? "text-[#c8323c]" : "text-[#8a5a2b]"}`}>🐻 {name}</span>
      {children}
    </div>
  );
}

export function QuestionPage({ page, session }: PageProps) {
  const entry = useMyEntry<{ answers: Texts }>(session, page.id, { answers: {} });
  return (
    <Loadable entry={entry}>
      <div className="space-y-4">
        {page.items?.map((item, i) => (
          <article key={item} className="card p-4 md:p-5">
            <p className="mb-3 font-extrabold">{i + 1}. {item}</p>
            <div className="grid gap-3 md:grid-cols-2">
              <Zone name={session.me.display_name} mine>
                <GrowingText label={`Ma réponse : ${item}`} value={entry.data.answers[i] ?? ""} onChange={(v) => entry.save({ answers: { ...entry.data.answers, [i]: v } })} />
              </Zone>
              <Zone name={otherName(session)}>
                {entry.other.answers[i]?.trim()
                  ? <p className="handwritten whitespace-pre-wrap break-words text-2xl leading-snug">{entry.other.answers[i]}</p>
                  : <p className="text-sm text-[#8a7458]">Pas encore de réponse.</p>}
              </Zone>
            </div>
          </article>
        ))}
      </div>
    </Loadable>
  );
}

export function PourToiPage({ page, session }: PageProps) {
  const entry = useMyEntry<{ answers: Texts }>(session, page.id, { answers: {} });
  const open = entry.sealed && entry.otherSealed;
  const written = Object.values(entry.data.answers).some((v) => v.trim());
  return (
    <Loadable entry={entry}>
      {open && <p className="reveal mb-5 text-center text-2xl">💌 Vos mots se dévoilent…</p>}
      {entry.sealed && !open && <p className="mb-5 rounded-2xl bg-[#fff2d7] p-4 text-center font-bold">Tes réponses sont scellées 💌 On attend celles de {otherName(session)}.</p>}
      {!entry.sealed && entry.otherSealed && <p className="mb-5 rounded-2xl bg-[#fff2d7] p-4 text-center font-bold">{otherName(session)} a scellé ses réponses. À toi !</p>}
      <div className="space-y-4">
        {page.items?.map((item, i) => (
          <article key={item} className={`card p-4 md:p-5 ${open ? "reveal" : ""}`} style={open ? { animationDelay: `${i * 80}ms` } : undefined}>
            <p className="mb-3 font-extrabold">{item}</p>
            <div className="grid gap-3 md:grid-cols-2">
              <Zone name={session.me.display_name} mine>
                {entry.sealed
                  ? <p className="handwritten whitespace-pre-wrap break-words text-2xl leading-snug">{entry.data.answers[i] || "…"}</p>
                  : <GrowingText label={item} value={entry.data.answers[i] ?? ""} onChange={(v) => entry.save({ answers: { ...entry.data.answers, [i]: v } })} />}
              </Zone>
              <Zone name={otherName(session)}>
                {open
                  ? <p className="handwritten whitespace-pre-wrap break-words text-2xl leading-snug">{entry.other.answers[i] || "…"}</p>
                  : <p className="grid min-h-20 place-items-center font-bold text-[#8a7458]">🔒 Pas encore dévoilé</p>}
              </Zone>
            </div>
          </article>
        ))}
      </div>
      {!entry.sealed && <SealButton label="Je scelle mes réponses 💌" disabled={!written} warning="Une fois scellées, tes réponses ne pourront plus être modifiées. On y va ?" onSeal={() => entry.save(entry.data, true)} />}
    </Loadable>
  );
}

export function LetterPage({ page, session }: PageProps) {
  const entry = useMyEntry<{ text: string }>(session, page.id, { text: "" });
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  const unlock = new Date(page.unlockAt ?? 0).getTime();
  const open = now >= unlock;
  const left = Math.max(0, unlock - now);
  const countdown = `${Math.floor(left / 864e5)} jours, ${Math.floor((left % 864e5) / 36e5)} h et ${Math.floor((left % 36e5) / 6e4)} min`;

  const envelope = (sealed: boolean) => (
    <div className="grid min-h-56 place-items-center rounded-2xl bg-[#f3dfb8] p-5 text-center">
      <div><span className="text-6xl" aria-hidden>{sealed ? "💌" : "✉️"}</span><p className="mt-3 font-bold">{sealed ? "Lettre scellée" : "Lettre pas encore scellée"}</p>{sealed && <p className="mt-1 text-sm">Ouverture dans {countdown}</p>}</div>
    </div>
  );
  const letter = (text: string) => <p className="handwritten reveal min-h-56 whitespace-pre-wrap break-words text-2xl leading-snug">{text || "…"}</p>;

  return (
    <Loadable entry={entry}>
      <div className="grid gap-4 md:grid-cols-2">
        <Zone name={session.me.display_name} mine>
          {!entry.sealed ? <GrowingText className="min-h-56" label="Ma lettre" placeholder="Mon amour…" value={entry.data.text} onChange={(text) => entry.save({ text })} /> : open ? letter(entry.data.text) : envelope(true)}
        </Zone>
        <Zone name={otherName(session)}>{entry.otherSealed && open ? letter(entry.other.text) : envelope(entry.otherSealed)}</Zone>
      </div>
      {!entry.sealed && <SealButton label="Je scelle ma lettre 💌" disabled={!entry.data.text.trim()} warning="Une fois scellée, ta lettre ne pourra plus être lue ni modifiée avant le 24 décembre 2027. On y va ?" onSeal={() => entry.save(entry.data, true)} />}
    </Loadable>
  );
}
