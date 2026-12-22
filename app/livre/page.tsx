"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ALL_PAGES, BOOK } from "@/content/book";

export default function LivrePage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [book, setBook] = useState<{ id: string; invite_code: string } | null>(null);
  const [members, setMembers] = useState<{ display_name: string }[]>([]);

  useEffect(() => {
    (async () => {
      const { data: membership } = await supabase.from("book_members").select("book_id").limit(1).maybeSingle();
      if (!membership) { setLoading(false); return; }
      const [bookRes, membersRes] = await Promise.all([
        supabase.from("books").select("id, invite_code").eq("id", membership.book_id).single(),
        supabase.from("book_members").select("display_name").eq("book_id", membership.book_id),
      ]);
      setBook(bookRes.data);
      setMembers(membersRes.data ?? []);
      setLoading(false);
    })();
  }, [supabase]);

  async function logout() {
    await supabase.auth.signOut();
    location.href = "/";
  }

  if (loading) return <main className="grid min-h-screen place-items-center">Préparation de notre histoire…</main>;
  if (!book) return <main className="grid min-h-screen place-items-center px-4"><div className="card p-8 text-center"><h1 className="text-3xl">Notre livre vous attend</h1><Link className="btn btn-primary mt-5" href="/onboarding">Créer ou rejoindre le livre</Link></div></main>;

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8">
      <header className="mb-7 flex items-start justify-between gap-4">
        <div><p className="text-sm font-black uppercase tracking-[.2em] text-[#c8323c]">Notre histoire</p><h1 className="text-4xl md:text-5xl">Sommaire</h1></div>
        <button className="btn border border-[#ead9bc] bg-white" onClick={logout}>Se déconnecter</button>
      </header>
      {members.length < 2 && (
        <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 border-l-4 border-[#f2b33d] p-4">
          <p><strong>Il manque la deuxième moitié du duo.</strong> Partagez le code d'invitation.</p>
          <button className="btn btn-honey" onClick={() => navigator.clipboard.writeText(book.invite_code)}>{book.invite_code} · Copier</button>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {BOOK.map((chapter, chapterIndex) => (
          <section key={chapter.id} className="card p-5">
            <div className="flex items-start gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fff2d7] text-2xl">{chapter.emoji}</span>
              <div><h2 className="text-2xl">{chapterIndex + 1}. {chapter.title}</h2><p className="text-sm text-[#8a5a2b]">{chapter.pages.length} page{chapter.pages.length > 1 ? "s" : ""}</p></div>
            </div>
            <div className="mt-4 space-y-2">
              {chapter.pages.map(page => (
                <Link key={page.id} href={`/livre/${page.id}`} className="flex items-center justify-between rounded-2xl border border-[#efe2c8] bg-white px-4 py-3 font-bold hover:border-[#f2b33d]">
                  <span>{page.title}</span><span aria-hidden>→</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
