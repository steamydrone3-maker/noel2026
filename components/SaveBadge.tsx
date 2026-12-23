import type { SaveStatus } from "@/lib/types";

export function SaveBadge({ status }: { status: SaveStatus }) {
  const labels: Record<SaveStatus, string> = {
    idle: "Prêt à écrire",
    saving: "✍️ Enregistrement…",
    saved: "🍯 Enregistré",
    offline: "📴 Hors ligne – sera envoyé plus tard",
    error: "⚠️ Pas enregistré – nouvel essai en cours",
  };
  return <span role="status" className="rounded-full bg-[#fffdf8] px-3 py-1 text-sm font-bold text-[#8a5a2b] shadow">{labels[status]}</span>;
}
