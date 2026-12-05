import { Composition, registerRoot } from "remotion";
import { Quiz } from "./Quiz";
import { ComparaisonPigeon } from "./composants/ComparaisonPigeon";
import { PhotoProfil } from "./composants/PhotoProfil";
import { Intro } from "./composants/Ecrans";
import { IntroJournal25D } from "./composants/IntroJournal25D";
import { IntroMurLiege } from "./composants/IntroMurLiege";
import { IntroChrono, IntroDepeche, IntroGrille, IntroLiege, IntroRotative, PROPS_DEMO } from "./composants/IntrosPropositions";
import { IntroCafe3D } from "./composants/IntroCafe3D";
import { ProtoIntro1Une, ProtoIntro2Tunnel, ProtoIntro3Studio } from "./composants/ProtosIntro3D";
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
  <Composition
    id="IntroJournal25D"
    component={IntroJournal25D}
    width={LARGEUR}
    height={HAUTEUR}
    fps={FPS}
    durationInFrames={115}
    defaultProps={{
      date: "2026-11-29",
      accroche: "Le Stade Rennais enchaîne les défaites… mais combien ?",
      questions: [
        { question: "Combien de défaites d'affilée le Stade Rennais vient-il d'enchaîner ?", categorie: "sport", image: "images/q1.jpg" },
        { question: "Quelle nouvelle mission spatiale vient de quitter la Terre cette semaine ?", categorie: "tech", image: "images/q3.jpg" },
        { question: "Quel record insolite vient d'être battu en France ce matin ?", categorie: "insolite", image: "images/q7.jpg" },
        { question: "Quelle grande ville européenne lance un nouveau pass transports ?", categorie: "monde" },
      ],
    }}
  />
  <Composition id="IntroMurLiege" component={IntroMurLiege} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={115} defaultProps={{ ...PROPS_DEMO }} />
  <Composition id="Intro1Rotative" component={IntroRotative} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={115} defaultProps={PROPS_DEMO} />
  <Composition id="Intro2Depeche" component={IntroDepeche} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={115} defaultProps={PROPS_DEMO} />
  <Composition id="Intro3Liege" component={IntroLiege} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={115} defaultProps={PROPS_DEMO} />
  <Composition id="Intro4Grille" component={IntroGrille} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={115} defaultProps={PROPS_DEMO} />
  <Composition id="Intro5Chrono" component={IntroChrono} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={115} defaultProps={PROPS_DEMO} />
  <Composition id="Intro" component={Intro} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={FPS * 3} defaultProps={{ date: "2026-11-28" }} />
  <Composition id="IntroCafe3D" component={IntroCafe3D} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={105} defaultProps={{ date: "2026-12-02" }} />
  <Composition id="ProtoIntro1Une" component={ProtoIntro1Une} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={105} defaultProps={{ date: "2026-12-02" }} />
  <Composition id="ProtoIntro2Tunnel" component={ProtoIntro2Tunnel} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={105} defaultProps={{ date: "2026-12-02" }} />
  <Composition id="ProtoIntro3Studio" component={ProtoIntro3Studio} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={105} defaultProps={{ date: "2026-12-02" }} />
  <Composition id="ComparaisonPigeon" component={ComparaisonPigeon} width={LARGEUR} height={HAUTEUR} fps={FPS} durationInFrames={FPS * 4} />
  <Composition id="PhotoProfil" component={PhotoProfil} width={1080} height={1080} fps={FPS} durationInFrames={1} />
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
