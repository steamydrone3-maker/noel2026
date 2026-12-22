import Link from "next/link";
import { coverSvg, svgToDataUrl } from "@/lib/art/svg";

export default function Home() {
  const cover = svgToDataUrl(coverSvg({ nameA: "Toi", nameB: "Moi", year: 2026 }));
  return (
    <main className="relative min-h-screen overflow-hidden px-5 py-10 md:grid md:grid-cols-[1fr_1fr] md:items-center md:px-16">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_70%_20%,#f2b33d33,transparent_30%)]" />
      <section className="mx-auto max-w-lg">
        <p className="mb-3 text-sm font-black uppercase tracking-[0.28em] text-[#c8323c]">Notre livre à deux</p>
        <h1 className="text-5xl leading-[.95] md:text-7xl">Notre Histoire</h1>
        <p className="mt-5 max-w-md text-lg leading-8 text-[#7a5737]">
          160 questions, nos souvenirs, nos jeux et nos rêves… écrits ensemble, au chaud sous un plaid.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/login" className="btn btn-primary px-7">Commencer l'aventure 🎁</Link>
          <Link href="/qr" className="btn btn-honey">Voir le QR code</Link>
        </div>
      </section>
      <section className="mt-10 flex justify-center md:mt-0">
        <img src={cover} alt="Couverture illustrée de Notre Histoire" className="max-h-[78vh] w-full max-w-[510px] rounded-[28px] shadow-[0_30px_80px_rgba(74,46,22,.28)]" />
      </section>
    </main>
  );
}
