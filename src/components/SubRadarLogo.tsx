interface SubRadarLogoProps {
  size?: number;
}

export function SubRadarLogo({ size = 38 }: SubRadarLogoProps) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" width={size - 10} height={size - 10} fill="none">
        <path
          d="M41 20C38.8 15.6 34 13.6 28.8 14.8C22.8 16.2 19 20.6 19.8 26C20.6 31.2 25.4 32.8 32.2 34.4C39.8 36.2 44.6 38.6 44.2 44.6C43.8 50.8 38.2 54.4 30.8 54.2C24.8 54 20.4 51.4 18.4 47"
          stroke="var(--color-accent)"
          strokeWidth="6.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="46" cy="15" r="6" fill="var(--color-trial)" fillOpacity="0.28" />
        <circle cx="46" cy="15" r="3.2" fill="var(--color-trial)" />
      </svg>
    </div>
  );
}
