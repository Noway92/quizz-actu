"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Accessoire } from "../../config/tenues";
import { Booster } from "@/components/Booster";
import { PigeonSite, type PosePigeonSite } from "@/components/PigeonSite";
import { comparerDefi, decoderDefi, encoderDefi, type Defi } from "@/lib/defi";
import type { QuestionSite } from "@/lib/donnees";
import {
  chargerProfilLocal,
  enregistrerBooster,
  enregistrerPartieProfil,
  gradeDuJoueur,
  PROFIL_VIDE,
  REGLES_ACCESSOIRES,
  sauvegarderProfilLocal,
  tirerBooster,
  type CarteScoop,
  type ProfilJoueur,
} from "@/lib/profil";
import { texteDePartage } from "@/lib/score";

const LETTRES = ["A", "B", "C", "D"];
const NOM_ACCESSOIRE = new Map(REGLES_ACCESSOIRES.map((r) => [r.id, r.nom]));

function poseDeFin(score: number, total: number): PosePigeonSite {
  if (score >= Math.ceil(total * 0.7)) return "content";
  if (score >= Math.ceil(total * 0.4)) return "salut";
  return "surpris";
}

function poseDeQuestion(repondu: boolean, bonne: boolean, restant: number): PosePigeonSite {
  if (repondu) return bonne ? "content" : "surpris";
  return restant <= 3 ? "stresse" : "reflechit";
}

function titreDuel(gagnant: "moi" | "adversaire" | "egalite", pseudoAdversaire: string): string {
  if (gagnant === "moi") return `Victoire contre ${pseudoAdversaire} !`;
  if (gagnant === "adversaire") return `${pseudoAdversaire} remporte le duel !`;
  return `Égalité parfaite avec ${pseudoAdversaire} !`;
}

function etatChoix(repondu: boolean, indexChoix: number, bonneReponse: number, choisi: number | null): string {
  if (!repondu) return "";
  if (indexChoix === bonneReponse) return "bon";
  if (indexChoix === choisi) return "faux";
  return "eteint";
}

function messageReponse(choisi: number | null, bonneReponse: number): string {
  if (choisi === bonneReponse) return "Bonne réponse !";
  if (choisi === null) return "Temps écoulé !";
  return "Raté !";
}

type Props = {
  date: string;
  questions: QuestionSite[];
  couleurs: Record<string, string>;
  dureeChrono: number;
  dernierQuiz: string;
  autresDates?: string[];
};

export function Jeu({ date, questions, couleurs, dureeChrono, dernierQuiz, autresDates = [] }: Props) {
  const [index, setIndex] = useState(-1);
  const [reponses, setReponses] = useState<(number | null)[]>([]);
  const [tempsReponses, setTempsReponses] = useState<number[]>([]);
  const [restant, setRestant] = useState(dureeChrono);
  const [profil, setProfil] = useState<ProfilJoueur>(PROFIL_VIDE);
  const [nouveauxAccessoires, setNouveauxAccessoires] = useState<Accessoire[]>([]);
  const [dejaOuvertAvant, setDejaOuvertAvant] = useState(false);
  const [defi, setDefi] = useState<Defi | null>(null);
  const [copie, setCopie] = useState(false);
  const [defiCopie, setDefiCopie] = useState(false);

  useEffect(() => {
    const p = chargerProfilLocal();
    setProfil(p);
    setDejaOuvertAvant(p.boostersOuverts.includes(date));
    const params = new URLSearchParams(window.location.search);
    setDefi(decoderDefi(params.get("defi"), questions.length));
  }, [date, questions.length]);

  const q = questions[index];
  const repondu = index >= 0 && reponses.length > index;
  const fini = index >= questions.length;
  const resultats = useMemo(
    () => reponses.map((r, i) => r === questions[i].bonneReponse),
    [reponses, questions],
  );

  const repondre = useCallback(
    (choix: number | null) => {
      if (repondu) return;
      const ecoule = Math.max(1, dureeChrono - restant);
      setReponses((r) => [...r, choix]);
      setTempsReponses((t) => [...t, choix === null ? dureeChrono : ecoule]);
    },
    [repondu, dureeChrono, restant],
  );

  useEffect(() => {
    if (index < 0 || fini || repondu) return;
    if (restant <= 0) return repondre(null);
    const t = setTimeout(() => setRestant((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [index, fini, repondu, restant, repondre]);

  useEffect(() => {
    if (!fini) return;
    const actuel = chargerProfilLocal();
    const { profil: maj, nouveauxAccessoires: debloques } = enregistrerPartieProfil(
      actuel,
      date,
      questions,
      resultats,
      dernierQuiz,
    );
    sauvegarderProfilLocal(maj);
    setProfil(maj);
    setNouveauxAccessoires(debloques);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fini]);

  const cartesBooster = useMemo(
    () => (fini ? tirerBooster(date, questions, resultats, tempsReponses) : []),
    [fini, date, questions, resultats, tempsReponses],
  );

  const dateRevanche = useMemo(() => {
    if (!autresDates.length) return null;
    const nonJouee = autresDates.find((d) => !(d in profil.scores));
    return nonJouee ?? autresDates[0];
  }, [autresDates, profil.scores]);

  const suivante = () => {
    setIndex((i) => i + 1);
    setRestant(dureeChrono);
  };

  const onBoosterOuvert = (cartes: CarteScoop[]) => {
    const actuel = chargerProfilLocal();
    const maj = enregistrerBooster(actuel, date, cartes);
    sauvegarderProfilLocal(maj);
    setProfil(maj);
  };

  const partager = async () => {
    const texte = texteDePartage(date, resultats, window.location.origin);
    if (navigator.share) {
      await navigator.share({ text: texte }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(texte);
      setCopie(true);
    } catch {
      // Presse-papiers indisponible dans ce contexte.
    }
  };

  const copierLienDefi = async () => {
    const code = encoderDefi({
      pseudo: profil.pseudo,
      accessoires: profil.accessoiresEquipes,
      resultats,
      temps: tempsReponses,
    });
    const url = `${window.location.origin}/quiz/${date}?defi=${code}`;
    const texte = `${profil.pseudo} te défie sur le Quiz Actu ! Peux-tu battre son ${resultats.filter(Boolean).length}/${questions.length} ?`;
    if (navigator.share) {
      await navigator.share({ title: "Duel Quiz Actu", text: texte, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setDefiCopie(true);
    } catch {
      // Presse-papiers indisponible dans ce contexte.
    }
  };

  if (index < 0) {
    return (
      <section className="carte centre">
        {defi ? (
          <div className="bandeau-defi">
            <PigeonSite pose="salut" taille={84} accessoires={defi.accessoires} className="mascotte-mini" />
            <div>
              <p className="gros">{defi.pseudo} t&apos;a défié !</p>
              <p className="petit">Mêmes {questions.length} questions, comparaison à la fin.</p>
            </div>
          </div>
        ) : null}
        <PigeonSite pose="salut" taille={180} accessoires={profil.accessoiresEquipes} />
        <p className="badge-profil">
          {profil.pseudo} · {gradeDuJoueur(profil)}
        </p>
        <p className="gros">Tu te crois à l&apos;affût de l&apos;actu ? Prouve-le en {questions.length} questions !</p>
        <p>{dureeChrono} secondes par question.</p>
        <button className="bouton" onClick={suivante}>
          {defi ? "Relever le défi" : "Jouer"}
        </button>
      </section>
    );
  }

  if (fini) {
    const score = resultats.filter(Boolean).length;
    const poseFin = poseDeFin(score, questions.length);
    const duel = defi ? comparerDefi(resultats, tempsReponses, defi) : null;

    return (
      <section className="carte centre">
        <PigeonSite pose={poseFin} taille={165} accessoires={profil.accessoiresEquipes} />
        <p className="score">{score}/{questions.length}</p>
        <p className="cases">{resultats.map((ok) => (ok ? "🟩" : "🟥")).join("")}</p>
        <p>
          Série : {profil.serie} jour{profil.serie > 1 ? "s" : ""} · Meilleur score : {profil.meilleurScore}/{questions.length}
        </p>

        {duel && defi ? (
          <div className="duel-bilan">
            <p className="gros">{titreDuel(duel.gagnant, defi.pseudo)}</p>
            <div className="duel-face">
              <div className="duel-joueur">
                <PigeonSite pose={duel.gagnant === "moi" ? "content" : "neutre"} taille={86} accessoires={profil.accessoiresEquipes} className="mascotte-mini" />
                <strong>{profil.pseudo}</strong>
                <span>{duel.monScore}/{questions.length} ({duel.monTemps} s)</span>
              </div>
              <span className="duel-vs">VS</span>
              <div className="duel-joueur">
                <PigeonSite pose={duel.gagnant === "adversaire" ? "content" : "neutre"} taille={86} accessoires={defi.accessoires} className="mascotte-mini" />
                <strong>{defi.pseudo}</strong>
                <span>{duel.scoreAdversaire}/{questions.length} ({duel.tempsAdversaire} s)</span>
              </div>
            </div>
            <div className="duel-details">
              {questions.map((question, i) => (
                <div key={question.position} className="duel-ligne">
                  <span>Q{question.position}</span>
                  <span>{resultats[i] ? "🟩" : "🟥"}</span>
                  <span>{defi.resultats[i] ? "🟩" : "🟥"}</span>
                </div>
              ))}
            </div>
            {dateRevanche ? (
              <Link href={`/quiz/${dateRevanche}`} className="bouton-secondaire">
                Prendre ma revanche sur un autre quiz
              </Link>
            ) : null}
          </div>
        ) : null}

        {nouveauxAccessoires.length > 0 ? (
          <div className="deblocage-bloc">
            <p className="gros">
              Nouvel accessoire débloqué : {nouveauxAccessoires.map((a) => NOM_ACCESSOIRE.get(a) ?? a).join(", ")} !
            </p>
            <Link href="/pigeon" className="lien-accent">Habiller mon Pigeon</Link>
          </div>
        ) : null}

        <Booster
          cartes={cartesBooster}
          couleurs={couleurs}
          dejaOuvert={dejaOuvertAvant}
          onOuvert={onBoosterOuvert}
        />

        <div className="actions-fin">
          <button className="bouton" onClick={partager}>
            {copie ? "Copié !" : "Partager mon score"}
          </button>
          <button className="bouton bouton-alt" onClick={copierLienDefi}>
            {defiCopie ? "Lien de défi copié !" : "Défier un ami"}
          </button>
        </div>
        <p className="petit">Dis-le aussi en commentaire sur TikTok !</p>
      </section>
    );
  }

  const couleur = couleurs[q.categorie] ?? "#2563eb";
  const choisi = reponses[index];
  const poseQuestion = poseDeQuestion(repondu, choisi === q.bonneReponse, restant);

  return (
    <section className="carte" style={{ borderTopColor: couleur }}>
      <div className="entete">
        <span>Question {index + 1}/{questions.length}</span>
        <span className="categorie" style={{ color: couleur }}>{q.categorie.toUpperCase()}</span>
        <span className={`chrono ${restant <= 3 && !repondu ? "urgent" : ""}`}>{repondu ? "" : `${restant} s`}</span>
      </div>
      {q.image ? (
        <figure>
          <img src={q.image} alt="" className="image" />
          {q.creditImage ? <figcaption>{q.creditImage}</figcaption> : null}
        </figure>
      ) : null}
      <div className="question-ligne">
        <h2>{q.texte}</h2>
        <PigeonSite pose={poseQuestion} taille={76} accessoires={profil.accessoiresEquipes} className="mascotte-mini" />
      </div>
      <div className="choix">
        {q.choix.map((c, i) => {
          const etat = etatChoix(repondu, i, q.bonneReponse, choisi);
          return (
            <button key={i} className={`choix-bouton ${etat}`} disabled={repondu} onClick={() => repondre(i)}>
              <b>{LETTRES[i]}</b> {c}
            </button>
          );
        })}
      </div>
      {repondu ? (
        <div className="explication">
          <p className="gros">{messageReponse(choisi, q.bonneReponse)}</p>
          <p>{q.explication}</p>
          {q.sourceUrl ? (
            <a href={q.sourceUrl} target="_blank" rel="noopener noreferrer">Lire l&apos;article source</a>
          ) : null}
          <div>
            <button className="bouton" onClick={suivante}>
              {index + 1 < questions.length ? "Question suivante" : "Voir mon score"}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
