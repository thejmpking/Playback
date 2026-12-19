interface EqualizerBarsProps {
  active: boolean;
  className?: string;
}

export function EqualizerBars({ active, className = '' }: EqualizerBarsProps) {
  if (!active) {
    return (
      <span className={`inline-flex items-end gap-[2px] h-3.5 w-3.5 ${className}`} aria-hidden="true">
        <span className="w-[2.5px] h-1.5 bg-[#1ED760] rounded-full opacity-75" />
        <span className="w-[2.5px] h-2.5 bg-[#1ED760] rounded-full opacity-75" />
        <span className="w-[2.5px] h-1.5 bg-[#1ED760] rounded-full opacity-75" />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-end gap-[2px] h-3.5 w-4 ${className}`} aria-hidden="true">
      <span className="w-[2.5px] h-full bg-[#1ED760] rounded-full eq-bar-1" />
      <span className="w-[2.5px] h-full bg-[#1ED760] rounded-full eq-bar-2" />
      <span className="w-[2.5px] h-full bg-[#1ED760] rounded-full eq-bar-3" />
      <span className="w-[2.5px] h-full bg-[#1ED760] rounded-full eq-bar-4" />
    </span>
  );
}
