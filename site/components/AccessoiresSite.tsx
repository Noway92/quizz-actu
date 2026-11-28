import type { ReactNode } from "react";
import type { Accessoire, Accroche } from "../../config/tenues";

// Points d'accroche du squelette (coordonnées de assets/mascotte/pigeon.svg) ; chaque dessin est relatif à son point.
export const POINTS: Record<Accroche, [number, number]> = {
  tete: [610, 105],
  cou: [660, 520],
  torse: [690, 680],
  mainGauche: [300, 800],
  mainDroite: [1150, 410],
  dos: [900, 760],
  sol: [600, 1030],
};

export const DESSINS: Record<Accessoire, ReactNode> = {
  "bonnet-noel": (
    <g>
      <path d="M-210 55 C-190 -80 -60 -190 120 -190 C220 -190 300 -150 330 -90 C260 -120 180 -110 140 -60 C180 -10 200 20 210 40 Z" fill="#E8374B" />
      <rect x="-240" y="15" width="470" height="76" rx="38" fill="#FFFFFF" />
      <circle cx="335" cy="-85" r="48" fill="#FFFFFF" />
    </g>
  ),
  "chapeau-sorciere": (
    <g>
      <ellipse cx="0" cy="50" rx="300" ry="48" fill="#4B2A7B" />
      <path d="M-150 45 C-80 -60 -20 -200 60 -330 C70 -250 110 -200 170 -170 C140 -100 140 -20 150 45 Z" fill="#5B3A99" />
      <path d="M-140 0 L148 0 L150 45 L-150 45 Z" fill="#FFC61A" />
    </g>
  ),
  "chapeau-fete": (
    <g transform="rotate(12)">
      <path d="M-120 40 L30 -300 L170 30 Z" fill="#FFC61A" />
      <path d="M-70 -70 L100 -40 M-20 -180 L60 -170" fill="none" stroke="#F4492B" strokeWidth={22} />
      <circle cx="30" cy="-300" r="34" fill="#F4492B" />
    </g>
  ),
  bandeau: (
    <g>
      <path d="M-170 45 L-250 10 L-240 75 Z M-170 55 L-230 105 L-180 120 Z" fill="#F4492B" />
      <path d="M-140 15 C-50 -5 50 -5 140 15 L175 70 C60 45 -60 45 -178 75 Z" fill="#F4492B" />
      <path d="M-150 45 C-50 25 50 25 155 40" fill="none" stroke="#FFFFFF" strokeWidth={10} />
    </g>
  ),
  "casque-audio": (
    <g>
      <path d="M-255 190 C-260 -70 270 -70 270 180" fill="none" stroke="#2E3A59" strokeWidth={34} />
      <rect x="-295" y="140" width="70" height="120" rx="30" fill="#22D3EE" />
      <rect x="240" y="130" width="70" height="120" rx="30" fill="#22D3EE" />
    </g>
  ),
  beret: (
    <g>
      <path d="M-230 50 C-260 -40 -100 -110 60 -100 C220 -90 300 -20 250 50 C150 80 -150 80 -230 50 Z" fill="#2E3A59" />
      <path d="M40 -100 L52 -145" fill="none" strokeWidth={16} />
    </g>
  ),
  "chapeau-detective": (
    <g>
      <ellipse cx="0" cy="45" rx="250" ry="34" fill="#8A6230" />
      <path d="M-200 45 C-200 -130 200 -130 210 45 Z" fill="#B8864B" />
      <path d="M-120 -60 L-60 40 M0 -95 L0 40 M120 -60 L60 40 M-185 -10 L190 -10" fill="none" stroke="#8A6230" strokeWidth={9} />
      <path d="M0 -95 L0 -125" fill="none" strokeWidth={14} />
    </g>
  ),
  sifflet: (
    <g>
      <path d="M-130 -10 C-90 60 20 70 60 30" fill="none" stroke="#F4492B" strokeWidth={16} />
      <rect x="20" y="20" width="90" height="50" rx="25" fill="#D1D5DB" />
      <rect x="95" y="28" width="45" height="24" rx="6" fill="#D1D5DB" />
    </g>
  ),
  medaille: (
    <g>
      <path d="M-120 -20 L-10 80 L30 80 L120 -30 L80 -30 L10 50 L-80 -20 Z" fill="#3B82F6" />
      <circle cx="10" cy="120" r="55" fill="#FFC61A" />
      <path d="M-10 120 L10 95 L30 120 L10 145 Z" fill="#E5A400" stroke="none" />
    </g>
  ),
  "noeud-papillon": (
    <g transform="rotate(-20)">
      <path d="M0 0 L-75 -45 L-75 45 Z M0 0 L75 -45 L75 45 Z" fill="#16A34A" />
      <circle cx="0" cy="0" r="22" fill="#16A34A" />
    </g>
  ),
  cocarde: (
    <g>
      <circle r="58" fill="#1E40AF" />
      <circle r="38" fill="#FFFFFF" />
      <circle r="18" fill="#E8374B" />
    </g>
  ),
  casquette: (
    <g>
      <path d="M-210 55 C-200 -95 160 -115 215 35 Z" fill="#F4492B" />
      <path d="M-215 45 C-60 20 120 18 310 52 C275 86 150 92 -215 62 Z" fill="#C8321C" />
      <rect x="-85" y="-32" width="170" height="58" rx="8" fill="#FFFFFF" />
      <text x="0" y="12" textAnchor="middle" fontFamily="'Arial Black','Roboto',Impact,sans-serif" fontWeight={900} fontSize={40} fill="#0E1A3D" stroke="none" textLength={140} lengthAdjust="spacingAndGlyphs">PRESSE</text>
      <circle cx="5" cy="-98" r="18" fill="#FFC61A" />
    </g>
  ),
  "casque-astronaute": (
    <g>
      <path d="M-295 160 L-335 30" fill="none" stroke="#64748B" strokeWidth={14} />
      <circle cx="-338" cy="20" r="22" fill="#FFC61A" />
      <path
        d="M-285 235 C-285 45 -155 -85 15 -85 C185 -85 315 45 315 235 C315 315 280 380 225 425 L165 395 C215 358 248 298 248 232 C248 92 145 -18 15 -18 C-115 -18 -218 92 -218 232 C-218 298 -185 358 -135 395 L-195 425 C-250 380 -285 315 -285 235 Z"
        fill="#FFFFFF"
      />
      <path d="M-45 -80 C-5 -88 35 -88 75 -80 L65 -20 C32 -25 -2 -25 -35 -20 Z" fill="#F4492B" />
      <rect x="-318" y="165" width="54" height="125" rx="24" fill="#CBD5E1" />
      <circle cx="-291" cy="227" r="14" fill="#22D3EE" />
      <rect x="294" y="165" width="54" height="125" rx="24" fill="#CBD5E1" />
      <ellipse cx="15" cy="225" rx="245" ry="230" fill="#BAE6FD" fillOpacity={0.22} stroke="#475569" strokeWidth={12} />
      <path d="M-155 115 C-115 42 -35 12 45 20" fill="none" stroke="#FFFFFF" strokeWidth={20} strokeOpacity={0.85} />
      <circle cx="-178" cy="158" r="12" fill="#FFFFFF" stroke="none" fillOpacity={0.85} />
      <path d="M-210 405 C-80 448 110 448 240 405 L228 455 C105 495 -75 495 -198 455 Z" fill="#E2E8F0" />
      <path d="M-192 432 C-70 470 100 470 222 432" fill="none" stroke="#F4492B" strokeWidth={12} />
    </g>
  ),
  globe: (
    <g>
      <circle r="200" fill="#3B82F6" />
      <path d="M-135 -95 C-70 -140 10 -125 25 -65 C40 -10 -15 35 -65 15 C-115 -5 -165 -50 -135 -95 Z" fill="#22C55E" strokeWidth={10} />
      <path d="M55 -85 C115 -105 170 -50 155 25 C140 95 75 115 45 65 C15 15 15 -65 55 -85 Z" fill="#22C55E" strokeWidth={10} />
      <path d="M-95 75 C-45 60 15 95 5 145 C-25 175 -95 160 -115 115 C-122 98 -112 80 -95 75 Z" fill="#22C55E" strokeWidth={10} />
      <path d="M-170 105 C-85 185 85 185 170 105 C135 170 65 200 0 200 C-65 200 -135 170 -170 105 Z" fill="#1D4ED8" fillOpacity={0.35} stroke="none" />
      <ellipse rx="95" ry="200" fill="none" stroke="#1E3A8A" strokeOpacity={0.35} strokeWidth={8} />
      <path d="M-198 0 C-90 42 90 42 198 0" fill="none" stroke="#1E3A8A" strokeOpacity={0.35} strokeWidth={8} />
      <path d="M-135 -115 C-105 -150 -55 -168 -10 -168" fill="none" stroke="#FFFFFF" strokeOpacity={0.65} strokeWidth={14} />
      <circle r="200" fill="none" />
    </g>
  ),
  loupe: (
    <g transform="rotate(-20)">
      <path d="M-28 0 L105 0" fill="none" stroke="#7A4E2D" strokeWidth={34} />
      <circle cx="200" cy="0" r="98" fill="#D6F0FF" fillOpacity={0.85} strokeWidth={18} />
      <path d="M155 -48 C176 -66 205 -70 226 -62" fill="none" stroke="#FFFFFF" strokeWidth={12} />
    </g>
  ),
  coeur: (
    <g transform="rotate(70)">
      <path d="M0 0 C-118 -78 -132 -156 -72 -184 C-32 -200 -6 -170 0 -144 C6 -170 32 -200 72 -184 C132 -156 118 -78 0 0 Z" fill="#E8374B" />
    </g>
  ),
  crayon: (
    <g transform="rotate(-20)">
      <rect x="-110" y="-32" width="230" height="64" fill="#FFC61A" />
      <path d="M120 -32 L195 0 L120 32 Z" fill="#F5D6A8" />
      <path d="M168 -12 L195 0 L168 12 Z" fill="#0E1A3D" />
      <rect x="-148" y="-32" width="42" height="64" rx="10" fill="#F9A8D4" />
    </g>
  ),
  parapluie: (
    <g transform="rotate(-20)">
      <path d="M-26 32 C-58 32 -58 -12 -22 -12 L175 -12" fill="none" stroke="#7A4E2D" strokeWidth={22} />
      <path d="M165 -195 C265 -140 265 116 165 171 C185 115 185 55 165 12 C185 -22 185 -62 165 -98 C185 -132 185 -165 165 -195 Z" fill="#3B82F6" />
      <path d="M240 -12 L272 -12" fill="none" stroke="#FFC61A" strokeWidth={18} />
    </g>
  ),
};

const VIEWBOX_VIGNETTE: Record<Accessoire, string> = {
  "bonnet-noel": "-265 -220 680 350",
  "chapeau-sorciere": "-330 -360 660 490",
  "chapeau-fete": "-160 -360 400 450",
  bandeau: "-280 -40 490 200",
  "casque-audio": "-330 -70 675 370",
  beret: "-275 -175 570 285",
  "chapeau-detective": "-280 -155 560 265",
  sifflet: "-160 -45 335 155",
  medaille: "-155 -55 310 265",
  "noeud-papillon": "-110 -85 220 170",
  cocarde: "-85 -85 170 170",
  casquette: "-245 -145 590 265",
  "casque-astronaute": "-385 -115 765 635",
  globe: "-230 -230 460 460",
  loupe: "-70 -185 410 310",
  coeur: "-40 -145 270 290",
  crayon: "-185 -125 420 250",
  parapluie: "-85 -235 410 445",
};

export function VignetteAccessoire({ id, taille = 64 }: { id: Accessoire; taille?: number }) {
  return (
    <svg viewBox={VIEWBOX_VIGNETTE[id]} width={taille} height={taille} aria-hidden="true">
      <g stroke="#0E1A3D" strokeWidth={12} strokeLinejoin="round" strokeLinecap="round">
        {DESSINS[id]}
      </g>
    </svg>
  );
}
