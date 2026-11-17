import { useCurrentFrame } from "remotion";

export type EtatMascotte = "neutre" | "parle" | "stresse" | "content";

// Mascotte provisoire (étape 5) : un rond avec yeux et bouche, pour réserver la place et tester les poses.
export const Mascotte = ({ x, y, taille = 200, etat }: { x: number; y: number; taille?: number; etat: EtatMascotte }) => {
  const frame = useCurrentFrame();
  const respiration = Math.sin(frame / 12) * 5;
  const saut = etat === "content" ? -Math.abs(Math.sin(frame / 5)) * 40 : 0;
  const tremble = etat === "stresse" ? Math.sin(frame * 2.5) * 4 : 0;
  const clignement = frame % 96 > 90;
  const bouche = etat === "parle" ? 6 + Math.abs(Math.sin(frame / 2.5)) * 22 : etat === "content" ? 22 : etat === "stresse" ? 10 : 4;

  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 200 200"
      style={{ position: "absolute", left: x, top: y, transform: `translate(${tremble}px, ${respiration + saut}px)` }}
    >
      <ellipse cx="100" cy="188" rx="60" ry="8" fill="rgba(0,0,0,0.25)" />
      <circle cx="100" cy="100" r="82" fill="#fbbf24" stroke="#111827" strokeWidth="8" />
      <g fill="#111827">
        {clignement ? (
          <>
            <rect x="58" y="80" width="30" height="6" rx="3" />
            <rect x="112" y="80" width="30" height="6" rx="3" />
          </>
        ) : (
          <>
            <circle cx="74" cy="84" r={etat === "stresse" ? 14 : 11} />
            <circle cx="126" cy="84" r={etat === "stresse" ? 14 : 11} />
          </>
        )}
      </g>
      <ellipse cx="100" cy="130" rx={etat === "content" ? 30 : 22} ry={bouche} fill="#111827" />
      {etat === "stresse" ? <path d="M158 52 q10 18 0 26 q-10 -8 0 -26" fill="#60a5fa" /> : null}
    </svg>
  );
};
