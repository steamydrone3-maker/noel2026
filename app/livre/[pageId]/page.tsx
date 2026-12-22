"use client";

import { useEffect, useState } from "react";
import { ALL_PAGES } from "@/content/book";
import { createClient } from "@/lib/supabase/client";
import { PageShell } from "@/components/PageShell";
import { QuestionPage } from "@/components/QuestionPage";
import { useAutosave } from "@/lib/useAutosave";
import { SaveBadge } from "@/components/SaveBadge";
import { GenericGame } from "@/components/GenericGame";

export default function Page() {
  const [pageId, setPageId] = useState("");
  useEffect(() => {
    setPageId(decodeURIComponent(window.location.pathname.split("/").pop() ?? ""));
  }, []);
  if (!pageId) return <main className="grid min-h-screen place-items-center">Préparation de la page…</main>;
  const pageIndex = ALL_PAGES.findIndex(p => p.id === pageId);
  const page = ALL_PAGES[pageIndex];
  const supabase = createClient();
  const [bookId, setBookId] = useState("");
  const [userId, setUserId] = useState("");
  const [names, setNames] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setUserId(user.id);
      const { data: membership } = await supabase.from("book_members").select("book_id").limit(1).maybeSingle();
      if (!membership) return;
      setBookId(membership.book_id);
      const { data: members } = await supabase.from("book_members").select("display_name").eq("book_id", membership.book_id);
      setNames((members ?? []).map(m => m.display_name));
    })();
  }, [supabase]);

  if (!page) return <main className="grid min-h-screen place-items-center">Page introuvable.</main>;
  const previous = pageIndex > 0 ? `/livre/${ALL_PAGES[pageIndex - 1].id}` : undefined;
  const next = pageIndex < ALL_PAGES.length - 1 ? `/livre/${ALL_PAGES[pageIndex + 1].id}` : undefined;

  if (!bookId || !userId) return <PageShell title={page.title} intro={page.intro} variant={page.variant} previous={previous} next={next}><p>Préparation de la page…</p></PageShell>;

  if (page.type === "questions") {
    return (
      <PageShell title={page.title} intro={page.intro} variant={page.variant} previous={previous} next={next}>
        <QuestionPage bookId={bookId} pageId={page.id} items={page.items ?? []} userId={userId} names={names} />
      </PageShell>
    );
  }

  return (
    <PageShell title={page.title} intro={page.intro} variant={page.variant} previous={previous} next={next}>
      <SpecialPage pageId={page.id} pageType={page.type} items={page.items ?? []} bookId={bookId} userId={userId} names={names} />
    </PageShell>
  );
}

function SpecialPage({ pageId, pageType, items, bookId, userId, names }: {
  pageId: string; pageType: string; items: string[]; bookId: string; userId: string; names: string[];
}) {
  const shared = ["bingo", "advent", "honeyjar"].includes(pageType);
  const slot = shared ? "shared" : userId;
  const { save, status } = useAutosave(bookId, pageId, slot);
  const [values, setValues] = useState<Record<string, boolean>>({});
  const [text, setText] = useState<Record<string, string>>({});

  useEffect(() => {
    const local = localStorage.getItem(`nh-${bookId}-${pageId}-${slot}`);
    if (!local) return;
    const data = JSON.parse(local);
    setValues(data.checked ?? data.picks ?? {});
    setText(data.notes ?? data.answers ?? {});
  }, [bookId, pageId, slot]);

  const toggle = (i: number) => {
    const next = { ...values, [i]: !values[i] };
    setValues(next);
    save({ checked: next, notes: text });
  };

  const note = (i: number, value: string) => {
    const next = { ...text, [i]: value };
    setText(next);
    save({ checked: values, notes: next });
  };

  if (pageType === "pourtoi") {
    return <SecretQuestionPage bookId={bookId} pageId={pageId} userId={userId} items={items} save={save} status={status} />;
  }
  if (pageType === "honeyjar") {
    return <HoneyJar bookId={bookId} pageId={pageId} userId={userId} names={names} save={save} status={status} />;
  }
  if (pageType === "bingo" || pageType === "advent") {
    return (
      <div>
        <div className="mb-4 flex justify-end"><SaveBadge status={status} /></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, i) => (
            <article key={item} className={`card min-h-36 p-4 transition ${values[i] ? "border-4 border-[#f2b33d] bg-[#fff2d7]" : ""}`}>
              <button className="w-full text-left" onClick={() => toggle(i)}>
                <span className="mr-2 text-xl">{values[i] ? "🍯" : "○"}</span>
                {pageType === "advent" && <strong className="mr-2 text-[#c8323c]">{i + 1}</strong>}
                <strong>{item}</strong>
              </button>
              {pageType === "advent" && <textarea className="handwritten mt-3 min-h-16 w-full rounded-xl bg-white/70 p-2 text-lg" placeholder="Un souvenir…" value={text[i] ?? ""} onChange={e => note(i, e.target.value)} />}
            </article>
          ))}
        </div>
      </div>
    );
  }
  return (
    <GenericGame pageType={pageType} items={items} names={names} bookId={bookId} pageId={pageId} userId={userId} save={save} status={status} />
  );
}

function SecretQuestionPage({
  bookId, pageId, userId, items, save, status,
}: {
  bookId: string; pageId: string; userId: string; items: string[];
  save: (data: unknown, sealed?: boolean) => void; status: "idle" | "saving" | "saved" | "offline" | "error";
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sealed, setSealed] = useState(false);

  useEffect(() => {
    const local = localStorage.getItem(`nh-${bookId}-${pageId}-${userId}`);
    if (local) {
      const data = JSON.parse(local);
      setAnswers(data.answers ?? {});
      setSealed(data.sealed ?? false);
    }
  }, [bookId, pageId, userId]);

  const update = (i: number, value: string) => {
    if (sealed) return;
    const next = { ...answers, [i]: value };
    setAnswers(next);
    save({ answers: next, sealed });
  };

  const seal = () => {
    setSealed(true);
    save({ answers, sealed: true }, true);
  };

  return (
    <div>
      <div className="mb-4 flex justify-end"><SaveBadge status={status} /></div>
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((item, i) => (
          <article key={item} className="card p-4">
            <p className="mb-3 font-bold">{i + 1}. {item}</p>
            {sealed ? (
              <div className="grid min-h-24 place-items-center rounded-2xl bg-[#4a2e16] text-center text-white"><span>🔒<br />Réponse scellée</span></div>
            ) : (
              <textarea className="handwritten input min-h-24 text-xl" value={answers[i] ?? ""} onChange={e => update(i, e.target.value)} />
            )}
          </article>
        ))}
      </div>
      {!sealed && <button className="btn btn-primary mt-6 w-full" onClick={seal}>Je scelle mes réponses 💌</button>}
    </div>
  );
}

function HoneyJar({
  bookId, pageId, userId, names, save, status,
}: {
  bookId: string; pageId: string; userId: string; names: string[];
  save: (data: unknown, sealed?: boolean) => void; status: "idle" | "saving" | "saved" | "offline" | "error";
}) {
  const [drops, setDrops] = useState<{ text: string; by: string; at: string }[]>([]);
  const [text, setText] = useState("");

  useEffect(() => {
    const local = localStorage.getItem(`nh-${bookId}-${pageId}-shared`);
    if (local) setDrops(JSON.parse(local).drops ?? []);
  }, [bookId, pageId]);

  const add = () => {
    if (!text.trim()) return;
    const next = [...drops, { text: text.trim(), by: names[0] ?? "Moi", at: new Date().toISOString() }];
    setDrops(next);
    setText("");
    save({ drops: next });
  };

  const level = Math.min(100, (drops.length / 30) * 100);
  return (
    <div className="grid gap-6 md:grid-cols-[250px_1fr]">
      <div className="text-center">
        <div className="relative mx-auto h-72 w-56 overflow-hidden rounded-[45%_45%_35%_35%] border-[10px] border-[#c9821c] bg-[#fff2d7]">
          <div className="absolute inset-x-0 bottom-0 bg-[#f2b33d] transition-all duration-700" style={{ height: `${level}%` }} />
          <div className="absolute inset-0 grid place-items-center"><strong className="rounded-full bg-white/80 px-4 py-2 text-2xl">{drops.length}/30</strong></div>
        </div>
      </div>
      <div>
        <div className="mb-3 flex justify-end"><SaveBadge status={status} /></div>
        <div className="flex gap-2">
          <input className="input" placeholder="Un petit bonheur partagé…" value={text} onChange={e => setText(e.target.value)} />
          <button className="btn btn-honey" onClick={add}>Ajouter</button>
        </div>
        <ul className="mt-4 space-y-2">{drops.map((drop, i) => <li key={`${drop.at}-${i}`} className="card flex gap-3 p-3"><span>🍯</span><span><strong>{drop.by}</strong> · {drop.text}</span></li>)}</ul>
      </div>
    </div>
  );
}
