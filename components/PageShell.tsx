"use client";

import Link from "next/link";
import { pageSvg, svgToDataUrl, type Variant } from "@/lib/art/svg";

export function PageShell({
  title, intro, variant, children, previous, next,
}: {
  title: string; intro?: string; variant: Variant; children: React.ReactNode;
  previous?: string; next?: string;
}) {
  const background = svgToDataUrl(pageSvg(variant));
  return (
    <main className="relative isolate min-h-screen px-3 py-4 md:px-8 md:py-8">
      <div aria-hidden className="fixed inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `url("${background}")` }} />
      <div className="mx-auto max-w-5xl rounded-[28px] bg-[#fffdf8]/95 px-4 py-6 shadow-2xl md:px-10 md:py-10">
        <header className="mb-6 text-center">
          <Link href="/livre" className="mb-4 inline-block text-sm font-black text-[#c8323c]">← Sommaire</Link>
          <h1 className="text-3xl md:text-5xl">{title}</h1>
          {intro && <p className="mx-auto mt-3 max-w-2xl text-[#7a5737]">{intro}</p>}
        </header>
        {children}
        <nav className="mt-8 flex justify-between gap-3">
          {previous ? <Link className="btn border border-[#ead9bc] bg-white" href={previous}>← Précédent</Link> : <span />}
          {next ? <Link className="btn btn-primary" href={next}>Suivant →</Link> : <Link className="btn btn-primary" href="/livre">Terminer 📖</Link>}
        </nav>
      </div>
    </main>
  );
}
