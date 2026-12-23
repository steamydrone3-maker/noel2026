import QRCode from "qrcode";
import { BookCover } from "@/components/BookCover";

export const instant = false;

/** Adresse publique du site : jamais localhost, ni l'exemple du brief, sinon le QR code mènerait ailleurs. */
function siteUrl() {
  const set = process.env.NEXT_PUBLIC_SITE_URL;
  if (set && !/localhost|127\.0\.0\.1|\/\/notre-histoire\.vercel\.app/.test(set)) return set;
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return production ? `https://${production}` : "https://noel2026agl.vercel.app";
}

export default async function QrPage() {
  const url = siteUrl();
  const qr = await QRCode.toDataURL(url, {
    width: 600,
    margin: 2,
    color: { dark: "#4A2E16", light: "#FFF8EC" },
  });
  return (
    <main className="grid min-h-screen place-items-center bg-[#FFF8EC] p-6 print:p-0">
      <div className="w-full max-w-[420px] rounded-3xl bg-white p-6 text-center shadow-xl">
        <BookCover />
        <h1 className="mt-4 text-3xl">Joyeux Noël mon amour 🎄</h1>
        <p className="mt-1 text-[#8A5A2B]">Scanne-moi pour ouvrir notre livre</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="QR code vers Notre Histoire" className="mx-auto mt-4 w-56" />
      </div>
    </main>
  );
}
