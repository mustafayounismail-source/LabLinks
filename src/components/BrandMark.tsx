interface BrandMarkProps {
  compact?: boolean;
  light?: boolean;
}

export function BrandMark({ compact = false, light = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <img
        src="/assets/aistudio/LabLinks-logo_a77770e2.png"
        alt="LabLinks"
        width={28}
        height={28}
        className="w-7 h-7 shrink-0 object-contain"
      />
      {!compact && (
        <span
          className={`font-display text-[17px] font-bold tracking-tight ${
            light ? 'text-white' : 'text-slate-900'
          }`}
        >
          LabLinks
        </span>
      )}
    </span>
  );
}
