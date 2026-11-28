"use client";

import { useCallback, useEffect, useState } from "react";
import type { QuestionSite } from "@/lib/donnees";
import { enregistrerPartie, lireProgression, texteDePartage, type Progression } from "@/lib/score";

const CLE_STOCKAGE = "quiz-actu-progression";
const LETTRES = ["A", "B", "C", "D"];

type Props = { date: string; questions: QuestionSite[]; couleurs: Record<string, string>; dureeChrono: number; dernierQuiz: string };

export function Jeu({ date, questions, couleurs, dureeChrono, dernierQuiz }: Props) {
  const [index, setIndex] = useState(-1);
  const [reponses, setReponses] = useState<(number | null)[]>([]);
  const [restant, setRestant] = useState(dureeChrono);
  const [progression, setProgression] = useState<Progression | null>(null);
  const [copie, setCopie] = useState(false);

  const q = questions[index];
  const repondu = index >= 0 && reponses.length > index;
  const fini = index >= questions.length;
  const resultats = reponses.map((r, i) => r === questions[i].bonneReponse);

  const repondre = useCallback(
    (choix: number | null) => {
      if (repondu) return;
      setReponses((r) => [...r, choix]);
    },
    [repondu],
  );

  useEffect(() => {
    if (index < 0 || fini || repondu) return;
    if (restant <= 0) return repondre(null);
    const t = setTimeout(() => setRestant((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [index, fini, repondu, restant, repondre]);

  useEffect(() => {
    if (!fini) return;
    const p = enregistrerPartie(lireProgression(localStorage.getItem(CLE_STOCKAGE)), date, resultats.filter(Boolean).length, dernierQuiz);
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(p));
    setProgression(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fini]);

  const suivante = () => {
    setIndex((i) => i + 1);
    setRestant(dureeChrono);
  };

  const partager = async () => {
    const texte = texteDePartage(date, resultats, window.location.origin);
    if (navigator.share) {
      await navigator.share({ text: texte }).catch(() => undefined);
    } else {
      await navigator.clipboard.writeText(texte);
      setCopie(true);
    }
  };

  if (index < 0) {
    return (
      <section className="carte centre">
        <img src="/pigeon.svg" alt="" className="mascotte" />
        <p className="gros">{questions.length} questions sur l&apos;actu. Tu fais combien ?</p>
        <p>{dureeChrono} secondes par question.</p>
        <button className="bouton" onClick={suivante}>Jouer</button>
      </section>
    );
  }

  if (fini) {
    const score = resultats.filter(Boolean).length;
    return (
      <section className="carte centre">
        <img src="/pigeon.svg" alt="" className="mascotte" />
        <p className="score">{score}/{questions.length}</p>
        <p className="cases">{resultats.map((ok) => (ok ? "🟩" : "🟥")).join("")}</p>
        {progression ? (
          <p>Série : {progression.serie} jour{progression.serie > 1 ? "s" : ""} · Meilleur score : {progression.meilleurScore}/{questions.length}</p>
        ) : null}
        <button className="bouton" onClick={partager}>{copie ? "Copié !" : "Partager mon score"}</button>
        <p className="petit">Dis-le aussi en commentaire sur TikTok !</p>
      </section>
    );
  }

  const couleur = couleurs[q.categorie] ?? "#2563eb";
  const choisi = reponses[index];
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
      <h2>{q.texte}</h2>
      <div className="choix">
        {q.choix.map((c, i) => {
          const etat = !repondu ? "" : i === q.bonneReponse ? "bon" : i === choisi ? "faux" : "eteint";
          return (
            <button key={i} className={`choix-bouton ${etat}`} disabled={repondu} onClick={() => repondre(i)}>
              <b>{LETTRES[i]}</b> {c}
            </button>
          );
        })}
      </div>
      {repondu ? (
        <div className="explication">
          <p className="gros">{choisi === q.bonneReponse ? "Bonne réponse !" : choisi === null ? "Temps écoulé !" : "Raté !"}</p>
          <p>{q.explication}</p>
          {q.sourceUrl ? (
            <a href={q.sourceUrl} target="_blank" rel="noopener noreferrer">Lire l&apos;article source</a>
          ) : null}
          <button className="bouton" onClick={suivante}>{index + 1 < questions.length ? "Question suivante" : "Voir mon score"}</button>
        </div>
      ) : null}
    </section>
  );
}
