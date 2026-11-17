import { LARGEUR_UTILE, MARGE_GAUCHE } from "../theme";

export const BarreProgression = ({ index, avancement, total = 10 }: { index: number; avancement: number; total?: number }) => {
  const ecart = 8;
  const largeur = (LARGEUR_UTILE - ecart * (total - 1)) / total;
  return (
    <div style={{ position: "absolute", top: 64, left: MARGE_GAUCHE, display: "flex", gap: ecart }}>
      {Array.from({ length: total }, (_, i) => {
        const rempli = i < index ? 1 : i === index ? Math.min(1, Math.max(0, avancement)) : 0;
        return (
          <div key={i} style={{ width: largeur, height: 14, borderRadius: 7, background: "rgba(255,255,255,0.28)", overflow: "hidden" }}>
            <div style={{ width: `${rempli * 100}%`, height: "100%", background: "#fff", borderRadius: 7 }} />
          </div>
        );
      })}
    </div>
  );
};
