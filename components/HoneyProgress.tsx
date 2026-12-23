export function HoneyProgress({ value, label }: { value: number; label: string }) {
  const pct = value > 0 && value < 0.01 ? 1 : Math.round(value * 100);
  return (
    <div className="flex items-center gap-2" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <span aria-hidden>🍯</span>
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#fff2d7]"><div className="h-full rounded-full bg-[#f2b33d] transition-all duration-700" style={{ width: `${pct}%` }} /></div>
      <span className="w-11 text-right text-sm font-black text-[#8a5a2b]">{pct}%</span>
    </div>
  );
}
