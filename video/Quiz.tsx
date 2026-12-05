import { useEffect, useState } from "react";
import { Audio, continueRender, delayRender, Sequence, staticFile } from "remotion";
import { Outro } from "./composants/Ecrans";
import { IntroMurLiege } from "./composants/IntroMurLiege";
import { Question } from "./composants/Question";
import { calculerMinutage, volumeMusique } from "./minutage";
import { chargerPolices } from "./theme";
import { planifierTenues, tenueDeLaQuestion } from "./tenues";
import type { DonneesVideo } from "./types";

const COULEUR_ACCUEIL = "#2563eb";

export const Quiz = (donnees: DonneesVideo) => {
  const [pret] = useState(() => delayRender("polices"));
  useEffect(() => {
    chargerPolices().then(() => continueRender(pret));
  }, [pret]);

  const m = calculerMinutage(donnees);
  const plan = planifierTenues(donnees.date, donnees.questions);
  return (
    <>
      {donnees.musique ? <Audio src={staticFile(donnees.musique.fichier)} volume={(frame) => volumeMusique(frame, m, donnees)} loop /> : null}
      <Sequence from={m.intro.debut} durationInFrames={m.intro.duree}>
        <IntroMurLiege
          date={donnees.date}
          audio={donnees.audioIntro}
          accroche={donnees.accroche}
          editionSpeciale={donnees.editionSpeciale}
          questions={donnees.questions}
          couleurs={donnees.couleurs}
        />
      </Sequence>
      {donnees.questions.map((q, i) => (
        <Sequence key={i} from={m.questions[i].debut} durationInFrames={m.questions[i].duree}>
          <Question
            q={q}
            m={m.questions[i]}
            index={i}
            total={donnees.questions.length}
            couleur={donnees.couleurs[q.categorie] ?? COULEUR_ACCUEIL}
            dureeChrono={donnees.dureeChrono}
            tenue={tenueDeLaQuestion(plan, i)}
            tenuePrecedente={i > 0 ? tenueDeLaQuestion(plan, i - 1) : plan.base}
            relais={plan.relais[i]}
            editionSpeciale={donnees.editionSpeciale}
          />
        </Sequence>
      ))}
      <Sequence from={m.outro.debut} durationInFrames={m.outro.duree}>
        <Outro
          date={donnees.date}
          couleur={COULEUR_ACCUEIL}
          audio={donnees.audioOutro}
          editionSpeciale={donnees.editionSpeciale}
          tenue={tenueDeLaQuestion(plan, donnees.questions.length - 1)}
        />
      </Sequence>
    </>
  );
};
