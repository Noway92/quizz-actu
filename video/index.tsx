import { Composition, registerRoot } from "remotion";
import { Quiz } from "./Quiz";
import { Intro } from "./composants/Ecrans";
import { PlanchePoses, PlanchePriseEnMain, PlancheTenues } from "./PlanchePoses";
import { calculerMinutage, FPS, HAUTEUR, LARGEUR } from "./minutage";
import type { DonneesVideo } from "./types";

const audio = { fichier: "audio/intro.wav", duree: 3 };
const exemple: DonneesVideo = {
  date: "2026-11-28",
  couleurs: { sport: "#16a34a" },
  dureeChrono: 5,
  musique: null,
  audioIntro: audio,
  audioOutro: audio,
  questions: [],
};

const Racine = () => (
  <>
  <Composition id="Intro" component={Intro} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={FPS * 3} defaultProps={{ date: "2026-11-28" }} />
  <Composition id="Poses" component={PlanchePoses} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={FPS * 4} />
  <Composition id="Tenues" component={PlancheTenues} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={FPS * 4} />
  <Composition id="PriseEnMain" component={PlanchePriseEnMain} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={FPS * 4} />
  <Composition
    id="Quiz"
    component={Quiz}
    width={LARGEUR}
    height={HAUTEUR}
    fps={FPS}
    durationInFrames={FPS * 10}
    defaultProps={exemple}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(FPS, calculerMinutage(props).total) })}
  />
  </>
);

registerRoot(Racine);
