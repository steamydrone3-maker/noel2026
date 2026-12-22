export function SaveBadge({ status }: { status: "idle" | "saving" | "saved" | "offline" | "error" }) {
  const labels = {
    idle: "Prêt à écrire",
    saving: "✍️ Enregistrement…",
    saved: "🍯 Enregistré",
    offline: "📴 Hors ligne – sera envoyé plus tard",
    error: "Impossible d'enregistrer pour l'instant",
  };
  return <span className="text-sm font-bold text-[#8a5a2b]">{labels[status]}</span>;
}
