import QRCode from "qrcode";
import { coverSvg, svgToDataUrl } from "@/lib/art/svg";

export const instant = false;

export default async function QrPage() {
  const url = process.env.NEXT_PUBLIC_SITE_URL || "https://notre-histoire.vercel.app";
  const qr = await QRCode.toDataURL(url, {
    width: 600,
    margin: 2,
    color: { dark: "#4A2E16", light: "#FFF8EC" },
  });
  return (
    <main className="grid min-h-screen place-items-center bg-[#FFF8EC] p-6 print:p-0">
      <div className="w-full max-w-[420px] rounded-3xl bg-white p-6 text-center shadow-xl">
        <img src={svgToDataUrl(coverSvg({ nameA: "Toi", nameB: "Moi", year: 2026 }))} alt="" className="rounded-2xl" />
        <h1 className="mt-4 text-3xl">Joyeux Noël mon amour 🎄</h1>
        <p className="mt-1 text-[#8A5A2B]">Scanne-moi pour ouvrir notre livre</p>
        <img src={qr} alt="QR code vers Notre Histoire" className="mx-auto mt-4 w-56" />
      </div>
    </main>
  );
}
