type StatBarProps = {
  percent: number;
  className?: string;
  trackClassName?: string;
};

export default function StatBar({
  percent,
  className = "bg-[#22C55E]",
  trackClassName = "bg-foreground/10",
}: StatBarProps) {
  const clamped = Math.max(0, Math.min(percent, 100));

  return (
    <div
      className={`mt-3 h-2 w-full overflow-hidden ${trackClassName}`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full transition-all duration-500 ease-out ${className}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}