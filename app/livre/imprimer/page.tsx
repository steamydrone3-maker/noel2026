"use client";

import Link from "next/link";
import { BookCover } from "@/components/BookCover";
import { Drawing } from "@/components/Drawing";
import { Center, LoadError, NoBook } from "@/components/ui";
import { ALL_PAGES, type Page } from "@/content/book";
import { useRows } from "@/lib/entries";
import type { Drop, Photo, Row, Session, Stroke, Texts } from "@/lib/types";
import { useBook } from "@/lib/useBook";
import { usePhotoUrls } from "@/lib/usePhotoUrls";

export default function PrintPage() {
  const { state, reload } = useBook();
  if (state.status === "loading") return <Center>Mise en page du livre…</Center>;
  if (state.status === "error") return <Center><LoadError message={state.message} retry={reload} /></Center>;
  if (state.status === "nobook") return <NoBook />;
  return <PrintBook session={state.session} />;
}

function PrintBook({ session }: { session: Session }) {
  const { rows, loaded, error, refresh } = useRows(session.bookId);
  const photos = rows.flatMap((r) => (r.data.photos as Photo[]) ?? []);
  const urls = usePhotoUrls(photos.map((p) => p.path));
  if (!loaded) return <Center>{error ? <LoadError message={error} retry={refresh} /> : "Mise en page du livre…"}</Center>;
  return (
    <main className="print-root">
      <div className="no-print">
        <Link className="btn border border-[#ead9bc] bg-white" href="/livre">← Sommaire</Link>
        <button className="btn btn-primary" onClick={() => print()}>Imprimer ou enregistrer en PDF</button>
      </div>
      <section className="print-page print-cover"><BookCover names={session.partner ? `${session.me.display_name} & ${session.partner.display_name}` : undefined} /></section>
      {ALL_PAGES.map((page) => (
        <section key={page.id} className="print-page">
          <h1>{page.title}</h1>
          <PrintContent page={page} rows={rows.filter((r) => r.page_id === page.id)} session={session} urls={urls} />
        </section>
      ))}
      <style>{`
        .print-root { background:#eee; padding:16px 8px; }
        .no-print { display:flex; flex-wrap:wrap; justify-content:center; gap:12px; margin-bottom:16px; }
        .print-page { max-width:148mm; min-height:210mm; margin:0 auto 8mm; padding:12mm; background:#fffdf8; box-shadow:0 4px 20px #0002; }
        .print-page h1 { text-align:center; font-size:24px; margin-bottom:7mm; }
        .print-item { margin-bottom:3.6mm; break-inside:avoid; font-size:12px; }
        .print-answer { margin-top:1.5mm; padding-left:3mm; border-left:2px solid #f2b33d; overflow-wrap:anywhere; white-space:pre-wrap; }
        .print-answer .handwritten { font-size:17px; line-height:1.2; }
        .print-photos { display:grid; gap:6mm; grid-template-columns:1fr 1fr; }
        .print-photos img { width:100%; max-height:85mm; object-fit:contain; }
        .print-photos figcaption { text-align:center; font-size:17px; }
        @page { size:A5; margin:12mm; }
        @media print {
          body { background:white; }
          .no-print { display:none; }
          .print-root { background:white; padding:0; }
          .print-page { max-width:none; min-height:0; margin:0; padding:0; box-shadow:none; background:none; break-after:page; }
          .print-page:last-of-type { break-after:auto; }
          .print-cover .cover { width:118mm; margin:8mm auto 0; box-shadow:none; print-color-adjust:exact; -webkit-print-color-adjust:exact; }
        }
      `}</style>
    </main>
  );
}

function PrintContent({ page, rows, session, urls }: { page: Page; rows: Row[]; session: Session; urls: Record<string, string> }) {
  const shared = rows.find((r) => r.slot === "shared")?.data ?? {};
  const people = [session.me, session.partner].flatMap((m) => (m ? [{ name: m.display_name, row: rows.find((r) => r.slot === m.user_id) }] : []));
  const items = page.items ?? [];
  const both = people.length === 2 && people.every((p) => p.row?.sealed);
  const allPicked = people.length === 2 && people.every((p) => Object.keys((p.row?.data.picks as object) ?? {}).length >= items.length);
  const line = (name: string, text?: string) => <div className="print-answer" key={name}><strong>{name} :</strong> <span className="handwritten">{text?.trim() || "…"}</span></div>;
  const list = (render: (item: string, i: number) => React.ReactNode, label = (item: string, i: number) => `${i + 1}. ${item}`) =>
    items.map((item, i) => <div className="print-item" key={item}><strong>{label(item, i)}</strong>{render(item, i)}</div>);
  const secret = <p className="print-item" style={{ textAlign: "center" }}>🔒 Cette page est encore secrète.</p>;
  const text = (row: Row | undefined, field: string, i: number) => ((row?.data[field] as Texts) ?? {})[i];

  switch (page.type) {
    case "questions": return list((_, i) => people.map((p) => line(p.name, text(p.row, "answers", i))));
    case "pourtoi": return both ? list((_, i) => people.map((p) => line(p.name, text(p.row, "answers", i))), (item) => item) : secret;
    case "guess": return both ? list((_, i) => people.map((p) => line(p.name, text(p.row, "mine", i)))) : secret;
    case "rather": return allPicked ? list((item, i) => people.map((p) => line(p.name, item.split("|")[Number(text(p.row, "picks", i))])), (item) => item.replace("|", "ou")) : secret;
    case "whoofus": return allPicked ? list((_, i) => people.map((p, n) => line(p.name, people[text(p.row, "picks", i) === "me" ? n : 1 - n].name)), (item, i) => `${i + 1}. Qui de nous deux${item.replace(/^…/, "")}`) : secret;
    case "bingo": case "advent": return list((_, i) => text({ data: shared } as Row, "notes", i) ? <div className="print-answer"><span className="handwritten">{text({ data: shared } as Row, "notes", i)}</span></div> : null,
      (item, i) => `${(shared.checked as Record<string, boolean>)?.[i] ? "🍯" : "○"} ${item}`);
    case "honeyjar": return ((shared.drops as Drop[]) ?? []).map((d) => <div className="print-item" key={d.id}>{line(d.by, d.text)}</div>);
    case "photo": return <div className="print-photos">{((shared.photos as Photo[]) ?? []).map((p) => (
      // eslint-disable-next-line @next/next/no-img-element
      <figure key={p.path}>{urls[p.path] && <img src={urls[p.path]} alt={p.caption} />}<figcaption className="handwritten">{p.caption}</figcaption></figure>))}</div>;
    case "drawing": return people.map((p) => <div className="print-item" key={p.name}><strong>{p.name}</strong><Drawing strokes={(p.row?.data.strokes as Stroke[]) ?? []} label={`Dessin de ${p.name}`} /></div>);
    case "letter": return people.map((p) => <div className="print-item" key={p.name}>{p.row?.sealed && new Date() >= new Date(page.unlockAt ?? 0) ? line(p.name, String(p.row.data.text ?? "")) : line(p.name, "💌 Lettre à ouvrir à Noël 2027")}</div>);
  }
}
