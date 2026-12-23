"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookCover } from "@/components/BookCover";
import { HoneyProgress } from "@/components/HoneyProgress";
import { Center, LoadError, NoBook } from "@/components/ui";
import { ALL_PAGES, BOOK } from "@/content/book";
import { useRows } from "@/lib/entries";
import { pageProgress } from "@/lib/progress";
import { createClient } from "@/lib/supabase/client";
import type { Session } from "@/lib/types";
import { useBook } from "@/lib/useBook";

export default function LivrePage() {
  const { state, reload } = useBook();
  if (state.status === "loading") return <Center>Préparation de notre histoire…</Center>;
  if (state.status === "error") return <Center><LoadError message={state.message} retry={reload} /></Center>;
  if (state.status === "nobook") return <NoBook />;
  return <Contents session={state.session} inviteCode={state.inviteCode} />;
}

function Contents({ session, inviteCode }: { session: Session; inviteCode: string }) {
  const { rows, loaded, error, refresh } = useRows(session.bookId);
  const [last, setLast] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture du navigateur au premier affichage
    try { setLast(localStorage.getItem("nh-last-page") ?? ""); } catch {}
  }, []);
  const resume = ALL_PAGES.find((p) => p.id === last) ?? ALL_PAGES[0];
  const progress = Object.fromEntries(ALL_PAGES.map((p) => [p.id, pageProgress(p, rows, session)]));
  const average = (ids: string[]) => ids.reduce((t, id) => t + progress[id], 0) / ids.length;

  async function logout() {
    await createClient().auth.signOut();
    location.href = "/";
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8">
      <header className="mb-7 grid items-center gap-6 md:grid-cols-[260px_1fr]">
        <BookCover className="mx-auto w-full max-w-[260px]" names={session.partner ? `${session.me.display_name} & ${session.partner.display_name}` : undefined} />
        <div>
          <h1 className="text-4xl md:text-5xl">Notre sommaire</h1>
          <div className="mt-4 max-w-md"><HoneyProgress value={average(ALL_PAGES.map((p) => p.id))} label="Avancement du livre" /></div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link className="btn btn-primary" href={`/livre/${resume.id}`}>{last ? "Reprendre" : "Commencer"} : {resume.title}</Link>
            <Link className="btn btn-honey" href="/livre/imprimer">Imprimer le livre</Link>
            <button className="btn border border-[#ead9bc] bg-white" onClick={logout}>Se déconnecter</button>
          </div>
        </div>
      </header>
      {!session.partner && (
        <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
          <p><strong>Il manque la deuxième moitié du duo.</strong> Partage le code d’invitation.</p>
          <button className="btn btn-honey" onClick={() => void navigator.clipboard.writeText(inviteCode).then(() => setCopied(true))}>{inviteCode} · {copied ? "Copié !" : "Copier"}</button>
        </div>
      )}
      {!loaded && error && <LoadError message={error} retry={refresh} />}
      <div className="grid gap-4 md:grid-cols-2">
        {BOOK.map((chapter, i) => (
          <section key={chapter.id} className="card p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#fff2d7] text-2xl" aria-hidden>{chapter.emoji}</span>
              <h2 className="text-2xl">{i + 1}. {chapter.title}</h2>
            </div>
            <div className="mt-3"><HoneyProgress value={average(chapter.pages.map((p) => p.id))} label={`Avancement : ${chapter.title}`} /></div>
            <div className="mt-4 space-y-2">
              {chapter.pages.map((page) => (
                <Link key={page.id} href={`/livre/${page.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-[#efe2c8] bg-white px-4 py-3 font-bold hover:border-[#f2b33d]">
                  <span>{page.title}</span><span className="shrink-0 text-sm text-[#8a5a2b]">{progress[page.id] >= 1 ? "✅" : progress[page.id] > 0 ? `${Math.max(1, Math.round(progress[page.id] * 100))}%` : "→"}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
