"use client";

type Props = {
  restant: number;
  total: number | null;
  arrete?: boolean;
};

export function ChronoAnneau({ restant, total, arrete = false }: Props) {
  if (total === null) {
    return (
      <div className="chrono-zen" title="Mode Zen (sans chrono)">
        <span aria-hidden="true">∞</span>
        <span>Zen</span>
      </div>
    );
  }

  const ratio = total > 0 ? Math.max(0, Math.min(1, restant / total)) : 0;
  const rayon = 22;
  const circonference = 2 * Math.PI * rayon;
  const offset = circonference * (1 - ratio);

  let couleur = "#16a34a";
  if (ratio <= 0.28 || restant <= 2) couleur = "#ef4444";
  else if (ratio <= 0.55) couleur = "#f97316";

  const urgent = !arrete && (restant <= 3 || ratio <= 0.25);

  return (
    <div
      className={`chrono-anneau ${urgent ? "urgent" : ""} ${arrete ? "arrete" : ""}`}
      aria-label={arrete ? "Chrono arrêté" : `${restant} secondes restantes`}
    >
      <svg viewBox="0 0 56 56" width={54} height={54} aria-hidden="true">
        <circle cx="28" cy="28" r={rayon} fill="#fffdf7" stroke="rgba(20, 20, 20, 0.14)" strokeWidth="6" />
        <circle
          cx="28"
          cy="28"
          r={rayon}
          fill="none"
          stroke={arrete ? "#94a3b8" : couleur}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circonference}
          strokeDashoffset={offset}
          transform="rotate(-90 28 28)"
          style={{ transition: "stroke-dashoffset 0.35s linear, stroke 0.25s ease" }}
        />
        <text
          x="28"
          y="33"
          textAnchor="middle"
          fontSize="16"
          fontWeight="900"
          fill={urgent ? "#ef4444" : "#141414"}
        >
          {arrete ? "✓" : restant}
        </text>
      </svg>
    </div>
  );
}
