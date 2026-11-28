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
  globe: (
    <g transform="scale(1.5)">
      <circle r="85" fill="#3B82F6" />
      <path d="M-55 -45 C-20 -60 10 -30 -10 -5 C-30 15 -60 0 -55 -45 Z M20 10 C50 0 70 30 50 60 C30 75 10 50 20 10 Z" fill="#22C55E" strokeWidth={6} />
      <ellipse rx="40" ry="85" fill="none" strokeWidth={6} />
    </g>
  ),
  loupe: (
    <g transform="scale(1.5)">
      <path d="M45 45 L130 130" fill="none" stroke="#7A4E2D" strokeWidth={30} />
      <circle r="72" fill="#D6F0FF" fillOpacity={0.85} strokeWidth={16} />
      <path d="M-35 -30 C-20 -45 0 -50 15 -45" fill="none" stroke="#FFFFFF" strokeWidth={10} />
    </g>
  ),
  coeur: (
    <path transform="scale(1.6)" d="M0 60 C-90 0 -100 -60 -55 -80 C-25 -92 -5 -70 0 -50 C5 -70 25 -92 55 -80 C100 -60 90 0 0 60 Z" fill="#E8374B" />
  ),
  crayon: (
    <g transform="rotate(-40) scale(1.4)">
      <rect x="-30" y="-120" width="60" height="200" fill="#FFC61A" />
      <path d="M-30 80 L0 140 L30 80 Z" fill="#F5D6A8" />
      <path d="M-10 120 L0 140 L10 120 Z" fill="#0E1A3D" />
      <rect x="-30" y="-150" width="60" height="34" rx="8" fill="#F9A8D4" />
    </g>
  ),
};
