"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SaveStatus } from "@/lib/types";
import { SaveBadge } from "./SaveBadge";

export function Center({ children }: { children: React.ReactNode }) {
  return <main className="grid min-h-screen place-items-center px-4 text-center">{children}</main>;
}

export function NoBook() {
  return <Center><div className="card p-8"><h1 className="text-3xl">Notre livre vous attend</h1><Link className="btn btn-primary mt-5" href="/onboarding">Créer ou rejoindre le livre</Link></div></Center>;
}

export function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="card mx-auto max-w-lg p-6 text-center" role="alert">
      <p className="font-bold">Impossible de charger vos réponses pour l’instant.</p>
      <p className="mt-2 text-sm text-[#8a5a2b]">{message}</p>
      <button className="btn btn-honey mt-4" onClick={retry}>Réessayer</button>
    </div>
  );
}

/** On n'affiche les champs qu'une fois les réponses chargées : sinon on risquerait de les écraser. */
export function Loadable({ entry, children }: {
  entry: { loaded: boolean; error: string; refresh: () => void; status: SaveStatus }; children: React.ReactNode;
}) {
  if (!entry.loaded) return entry.error ? <LoadError message={entry.error} retry={entry.refresh} /> : <p className="text-center">On ouvre la page…</p>;
  return <div><div className="sticky top-2 z-10 mb-4 flex justify-end"><SaveBadge status={entry.status} /></div>{children}</div>;
}

/** Zone de texte qui grandit toute seule. */
export function GrowingText({ value, onChange, label, placeholder = "Écris ici…", className = "" }: {
  value: string; onChange: (v: string) => void; label: string; placeholder?: string; className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return <textarea ref={ref} aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)}
    className={`handwritten block min-h-20 w-full resize-none overflow-hidden rounded-xl bg-transparent text-2xl leading-snug ${className}`} />;
}

/** Texte d'une page commune : envoyé après une pause, pour ne pas gêner la saisie. */
export function CommitText({ value, onCommit, ...rest }: {
  value: string; onCommit: (v: string) => void; label: string; placeholder?: string; className?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commit = useRef(onCommit);
  useEffect(() => { commit.current = onCommit; });
  const send = () => {
    if (timer.current) clearTimeout(timer.current);
    if (pending.current === null) return;
    commit.current(pending.current);
    pending.current = null;
    setDraft(null);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (pending.current !== null) commit.current(pending.current);
  }, []);
  return (
    <div onBlur={send}>
      <GrowingText {...rest} value={draft ?? value} onChange={(v) => {
        setDraft(v); pending.current = v;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(send, 900);
      }} />
    </div>
  );
}

/** Bouton définitif : demande une confirmation avant de sceller. */
export function SealButton({ label, warning, disabled, onSeal }: { label: string; warning: string; disabled?: boolean; onSeal: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button className="btn btn-primary mt-6 w-full" disabled={disabled} onClick={() => setAsking(true)}>{label}</button>;
  return (
    <div className="card mt-6 p-5 text-center">
      <p className="font-bold">{warning}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <button className="btn border border-[#ead9bc] bg-white" onClick={() => setAsking(false)}>Pas encore</button>
        <button className="btn btn-primary" onClick={onSeal}>Oui, c’est prêt</button>
      </div>
    </div>
  );
}
