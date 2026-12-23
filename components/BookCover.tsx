/** Couverture : illustration des oursons + titre écrit par le site (toujours net et sans faute). */
export function BookCover({ names, className = "" }: { names?: string; className?: string }) {
  return (
    <div className={`cover ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/art/couverture-oursons.jpg" width={1086} height={1448} alt="Deux oursons amoureux dans la neige, devant leur petite maison" />
      <div className="cover-title">
        <strong>Notre histoire</strong>
        <span>{names ? `Le livre de ${names} – Noël 2026` : "Notre livre à deux – Noël 2026"}</span>
      </div>
    </div>
  );
}
