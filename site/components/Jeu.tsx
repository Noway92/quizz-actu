"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Accessoire } from "../../config/tenues";
import { Booster } from "@/components/Booster";
import { ChronoAnneau } from "@/components/ChronoAnneau";
import { PigeonSite, type PosePigeonSite } from "@/components/PigeonSite";
import {
  bonusRaretePourSerie,
  CHRONO_JOUR_SECONDES,
  CHRONO_SURVIE_SECONDES,
  EMOJIS_CATEGORIES,
  NOMS_CATEGORIES,
  PALIERS_SERIE,
  RYTHMES_NORMAL,
  type ModeJeu,
  type RythmeNormal,
} from "@/lib/constantes";
import { comparerDefi, decoderDefi, encoderDefi, type Defi } from "@/lib/defi";
import type { QuestionSite } from "@/lib/donnees";
import {
  chargerProfilLocal,
  enregistrerBooster,
  enregistrerModeJour,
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
const CONFETTIS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  gauche: `${(i * 4.5 + 3) % 96}%`,
  delai: `${(i % 7) * 0.12}s`,
  duree: `${1.8 + (i % 4) * 0.3}s`,
  couleur: ["#ffc61a", "#16a34a", "#2563eb", "#f97316", "#ec4899"][i % 5],
}));

function poseDeFin(score: number, total: number): PosePigeonSite {
  if (score >= Math.ceil(total * 0.7)) return "content";
  if (score >= Math.ceil(total * 0.4)) return "salut";
  return "surpris";
}

function poseDeQuestion(repondu: boolean, bonne: boolean, restant: number, zen: boolean): PosePigeonSite {
  if (repondu) return bonne ? "content" : "surpris";
  if (!zen && restant <= 3) return "stresse";
  return "reflechit";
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

function texteTampon(choisi: number | null, bonneReponse: number, elimineSurvie: boolean): string {
  if (choisi === bonneReponse) return "BON !";
  if (elimineSurvie) return "ÉLIMINÉ !";
  if (choisi === null) return "TEMPS ÉCOULÉ !";
  return "RATÉ !";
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
  const estQuizDuJour = date === dernierQuiz && !date.startsWith("deck-");
  const [index, setIndex] = useState(-1);
  const [mode, setMode] = useState<ModeJeu>("normal");
  const [rythme, setRythme] = useState<RythmeNormal>("rapide");
  const [reponses, setReponses] = useState<(number | null)[]>([]);
  const [tempsReponses, setTempsReponses] = useState<number[]>([]);
  const [elimineSurvie, setElimineSurvie] = useState(false);
  const [restant, setRestant] = useState(dureeChrono);
  const [profil, setProfil] = useState<ProfilJoueur>(PROFIL_VIDE);
  const [nouveauxAccessoires, setNouveauxAccessoires] = useState<Accessoire[]>([]);
  const [dejaOuvertAvant, setDejaOuvertAvant] = useState(false);
  const [defi, setDefi] = useState<Defi | null>(null);
  const [survolJouer, setSurvolJouer] = useState(false);
  const [copie, setCopie] = useState(false);
  const [defiCopie, setDefiCopie] = useState(false);

  useEffect(() => {
    const p = chargerProfilLocal();
    setProfil(p);
    setDejaOuvertAvant(p.boostersOuverts.includes(date));
    if (estQuizDuJour && p.modesParDate[date]) {
      setMode(p.modesParDate[date]);
    }
    const params = new URLSearchParams(window.location.search);
    setDefi(decoderDefi(params.get("defi"), questions.length));
  }, [date, estQuizDuJour, questions.length]);

  const modeVerrouille: ModeJeu | null = estQuizDuJour ? profil.modesParDate[date] ?? null : null;

  const dureeActive: number | null = useMemo(() => {
    if (mode === "survie") return CHRONO_SURVIE_SECONDES;
    if (estQuizDuJour) return CHRONO_JOUR_SECONDES;
    const option = RYTHMES_NORMAL.find((r) => r.id === rythme);
    return option ? option.secondes : dureeChrono;
  }, [mode, estQuizDuJour, rythme, dureeChrono]);

  const apercuCategories = useMemo(() => {
    const compte = new Map<string, number>();
    for (const q of questions) {
      compte.set(q.categorie, (compte.get(q.categorie) ?? 0) + 1);
    }
    return Array.from(compte.entries()).sort((a, b) => b[1] - a[1]);
  }, [questions]);

  const q = questions[index];
  const repondu = index >= 0 && reponses.length > index;
  const partieTerminee = index >= questions.length;

  const resultats = useMemo(
    () => questions.map((question, i) => (i < reponses.length ? reponses[i] === question.bonneReponse : false)),
    [reponses, questions],
  );

  const repondre = useCallback(
    (choix: number | null) => {
      if (repondu || !q) return;
      const ecoule = dureeActive === null ? 0 : Math.max(1, dureeActive - restant);
      const bonne = choix === q.bonneReponse;
      setReponses((r) => [...r, choix]);
      setTempsReponses((t) => [...t, dureeActive === null ? 0 : choix === null ? dureeActive : ecoule]);
      if (mode === "survie" && !bonne) {
        setElimineSurvie(true);
      }
    },
    [repondu, q, dureeActive, restant, mode],
  );

  const suivante = useCallback(() => {
    if (elimineSurvie) {
      setIndex(questions.length);
      return;
    }
    setIndex((i) => i + 1);
    setRestant(dureeActive ?? 0);
  }, [elimineSurvie, questions.length, dureeActive]);

  const demarrerPartie = () => {
    const modeFinal: ModeJeu = modeVerrouille ?? (estQuizDuJour ? mode : "normal");
    if (estQuizDuJour && !modeVerrouille) {
      const actuel = chargerProfilLocal();
      const maj = enregistrerModeJour(actuel, date, modeFinal);
      sauvegarderProfilLocal(maj);
      setProfil(maj);
    }
    const dureeDepart =
      modeFinal === "survie"
        ? CHRONO_SURVIE_SECONDES
        : estQuizDuJour
          ? CHRONO_JOUR_SECONDES
          : (RYTHMES_NORMAL.find((r) => r.id === rythme)?.secondes ?? dureeChrono);
    setMode(modeFinal);
    setReponses([]);
    setTempsReponses([]);
    setElimineSurvie(false);
    setRestant(dureeDepart ?? 0);
    setIndex(0);
  };

  // Décompte du chrono (désactivé en mode Zen)
  useEffect(() => {
    if (index < 0 || partieTerminee || repondu || dureeActive === null) return;
    if (restant <= 0) {
      repondre(null);
      return;
    }
    const t = setTimeout(() => setRestant((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [index, partieTerminee, repondu, restant, dureeActive, repondre]);

  // Raccourcis clavier (#56) : 1-4 / A-D pour répondre, Entrée / Espace pour continuer
  useEffect(() => {
    if (index < 0 || partieTerminee) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement | null;
      if (cible && (cible.tagName === "INPUT" || cible.tagName === "TEXTAREA" || cible.tagName === "SELECT")) return;
      if (!repondu) {
        const k = e.key.toLowerCase();
        const mapClavier: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
        if (k in mapClavier && q && mapClavier[k] < q.choix.length) {
          e.preventDefault();
          repondre(mapClavier[k]);
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        suivante();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index, partieTerminee, repondu, q, repondre, suivante]);

  // Enregistrement fin de partie
  const scoreFinal = resultats.filter(Boolean).length;
  const survieReussie = mode === "survie" && !elimineSurvie && scoreFinal === questions.length;

  useEffect(() => {
    if (!partieTerminee) return;
    const actuel = chargerProfilLocal();
    const { profil: maj, nouveauxAccessoires: debloques } = enregistrerPartieProfil(
      actuel,
      date,
      questions,
      resultats,
      dernierQuiz,
      { mode: estQuizDuJour ? mode : undefined, survieReussie },
    );
    sauvegarderProfilLocal(maj);
    setProfil(maj);
    setNouveauxAccessoires(debloques);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partieTerminee]);

  const bonusRarete = bonusRaretePourSerie(profil.serie) + (survieReussie ? 0.15 : 0);

  const cartesBooster = useMemo(
    () => (partieTerminee && estQuizDuJour ? tirerBooster(date, questions, resultats, tempsReponses, Math.random, bonusRarete) : []),
    [partieTerminee, estQuizDuJour, date, questions, resultats, tempsReponses, bonusRarete],
  );

  const dateRevanche = useMemo(() => {
    if (!autresDates.length) return null;
    const nonJouee = autresDates.find((d) => !(d in profil.scores));
    return nonJouee ?? autresDates[0];
  }, [autresDates, profil.scores]);

  const prochainPalier = useMemo(
    () => PALIERS_SERIE.find((p) => p.jours > profil.serie) ?? PALIERS_SERIE[PALIERS_SERIE.length - 1],
    [profil.serie],
  );

  const onBoosterOuvert = (cartes: CarteScoop[]) => {
    if (!estQuizDuJour) return;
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
      // Presse-papiers indisponible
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
    const texte = `${profil.pseudo} te défie sur le Quiz Actu ! Peux-tu battre son ${scoreFinal}/${questions.length} ?`;
    if (navigator.share) {
      await navigator.share({ title: "Duel Quiz Actu", text: texte, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setDefiCopie(true);
    } catch {
      // Presse-papiers indisponible
    }
  };

  // Pose du Pigeon dans le panneau compagnon
  let poseCompagnon: PosePigeonSite = "salut";
  if (partieTerminee) {
    poseCompagnon = poseDeFin(scoreFinal, questions.length);
  } else if (index >= 0 && q) {
    poseCompagnon = poseDeQuestion(repondu, reponses[index] === q.bonneReponse, restant, dureeActive === null);
  }

  // Panneau compagnon (colonne droite sur PC, en dessous sur mobile)
  const panneauCompagnon = (
    <aside className="carte carte-jaune panneau-compagnon">
      <div className="compagnon-pigeon">
        <PigeonSite
          pose={poseCompagnon}
          taille={210}
          accessoires={profil.accessoiresEquipes}
          suivreSouris={index < 0 || (!partieTerminee && !repondu)}
          enthousiaste={index < 0 && survolJouer}
          className="mascotte-compagnon"
        />
      </div>

      <p className="badge-profil">
        {profil.pseudo} · {gradeDuJoueur(profil)}
      </p>

      {index >= 0 && !partieTerminee ? (
        <div className="compagnon-progression">
          <div className="compagnon-mode-pill">
            {mode === "survie"
              ? "🛡️ Mode Survie · 6 s"
              : dureeActive === null
                ? "🍃 Mode Zen"
                : `⏱️ Mode Normal · ${dureeActive} s`}
          </div>
          <div className="points-progression" aria-label="Progression des questions">
            {questions.map((_, i) => {
              let cls = "point-avenir";
              if (i < reponses.length) cls = resultats[i] ? "point-bon" : "point-faux";
              else if (i === index) cls = "point-actuel";
              return <span key={i} className={`point-q ${cls}`} />;
            })}
          </div>
        </div>
      ) : (
        <div className="compagnon-stats">
          <div className="compagnon-stat">
            <strong>🔥 {profil.serie} j</strong>
            <span className="petit">Série</span>
          </div>
          <div className="compagnon-stat">
            <strong>{profil.meilleurScore}/10</strong>
            <span className="petit">Record</span>
          </div>
          <div className="compagnon-stat">
            <strong>{profil.cartes.length}</strong>
            <span className="petit">Cartes</span>
          </div>
        </div>
      )}

      <div className="compagnon-palier">
        <div className="compagnon-palier-haut">
          <span className="petit">Prochain palier : <strong>{prochainPalier.badge}</strong></span>
          <span className="petit">{Math.min(profil.serie, prochainPalier.jours)}/{prochainPalier.jours}</span>
        </div>
        <div className="barre-progres">
          <div
            className="barre-progres-rempli"
            style={{ width: `${Math.min(100, Math.round((profil.serie / prochainPalier.jours) * 100))}%` }}
          />
        </div>
      </div>

      <div className="compagnon-liens">
        <Link href="/pigeon" className="lien-accent">Habiller mon Pigeon</Link>
        <Link href="/archives" className="lien-accent">Calendrier</Link>
      </div>
    </aside>
  );

  // 1. ÉCRAN D'ACCUEIL
  if (index < 0) {
    return (
      <div className="disposition-2col">
        <section className="carte accueil-carte">
          {defi ? (
            <div className="bandeau-defi">
              <PigeonSite pose="salut" taille={76} accessoires={defi.accessoires} className="mascotte-mini" />
              <div>
                <p className="gros" style={{ margin: 0 }}>{defi.pseudo} t&apos;a défié !</p>
                <p className="petit" style={{ margin: "2px 0 0" }}>
                  Mêmes {questions.length} questions, comparaison des scores à la fin.
                </p>
              </div>
            </div>
          ) : null}

          <div className="accueil-hero">
            <h2 className="accueil-titre">
              Prêt à tester ta culture actu en {questions.length} questions ?
            </h2>
            <p className="petit" style={{ margin: 0 }}>
              Au programme aujourd&apos;hui (sans spoiler) :
            </p>
            <div className="apercu-themes" aria-label="Thèmes du quiz">
              {apercuCategories.map(([cat, nb]) => (
                <span
                  key={cat}
                  className="pastille-theme"
                  style={{ borderColor: couleurs[cat] ?? "#141414" }}
                >
                  <span className="pastille-theme-point" style={{ background: couleurs[cat] ?? "#2563eb" }} />
                  <span aria-hidden="true">{EMOJIS_CATEGORIES[cat] ?? "📰"}</span>
                  <strong>{nb}</strong> {NOMS_CATEGORIES[cat] ?? cat}
                </span>
              ))}
            </div>
          </div>

          {/* Sélecteur de mode exclusif sur le quiz du jour (#58) */}
          {estQuizDuJour ? (
            <div className="selecteur-bloc">
              <div className="selecteur-entete">
                <span className="selecteur-label">Mode du jour</span>
                <span className="petit">
                  {modeVerrouille ? "Verrouillé pour aujourd'hui" : "Choix unique pour cette édition"}
                </span>
              </div>
              {modeVerrouille ? (
                <div className="mode-verrouille-bandeau">
                  <span>
                    {modeVerrouille === "survie"
                      ? "🛡️ Mode Survie verrouillé (1 erreur = fin, 6 s)"
                      : "🎯 Mode Normal verrouillé pour le quiz du jour"}
                  </span>
                </div>
              ) : (
                <div className="modes-grille" role="radiogroup" aria-label="Choisir le mode du quiz du jour">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={mode === "normal"}
                    className={`mode-option ${mode === "normal" ? "actif" : ""}`}
                    onClick={() => setMode("normal")}
                  >
                    <strong>🎯 Normal</strong>
                    <span className="petit">10 questions · {CHRONO_JOUR_SECONDES} s</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={mode === "survie"}
                    className={`mode-option mode-survie ${mode === "survie" ? "actif" : ""}`}
                    onClick={() => setMode("survie")}
                  >
                    <strong>🛡️ Survie</strong>
                    <span className="petit">1 erreur = fin · 6 s · bonus rareté</span>
                  </button>
                </div>
              )}
            </div>
          ) : null}

          {/* Le rythme se choisit uniquement sur les archives (le quiz du jour est à 10 s en normal, 6 s en survie) */}
          {mode === "normal" && !estQuizDuJour ? (
            <div className="selecteur-bloc">
              <span className="selecteur-label">Rythme du chrono</span>
              <div className="rythmes-ligne" role="radiogroup" aria-label="Rythme du chrono">
                {RYTHMES_NORMAL.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={rythme === opt.id}
                    className={`rythme-pilule ${rythme === opt.id ? "actif" : ""}`}
                    onClick={() => setRythme(opt.id)}
                  >
                    <strong>{opt.nom}</strong>
                    <span>{opt.description}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="accueil-cta">
            <button
              type="button"
              className="bouton bouton-large"
              onClick={demarrerPartie}
              onMouseEnter={() => setSurvolJouer(true)}
              onMouseLeave={() => setSurvolJouer(false)}
            >
              {defi
                ? "Relever le défi"
                : mode === "survie"
                  ? "🛡️ Lancer la Survie"
                  : "Jouer au quiz"}
            </button>
          </div>
        </section>

        {panneauCompagnon}
      </div>
    );
  }

  // 2. ÉCRAN DE FIN DE PARTIE
  if (partieTerminee) {
    const duel = defi ? comparerDefi(resultats, tempsReponses, defi) : null;
    const parfait = scoreFinal === questions.length;

    return (
      <div className="disposition-2col">
        <section className="carte centre fin-carte">
          {parfait ? (
            <div className="confettis-couche" aria-hidden="true">
              {CONFETTIS.map((c) => (
                <span
                  key={c.id}
                  className="confetti-brin"
                  style={{
                    left: c.gauche,
                    background: c.couleur,
                    animationDelay: c.delai,
                    animationDuration: c.duree,
                  }}
                />
              ))}
            </div>
          ) : null}

          {survieReussie ? (
            <div className="badge-survie-victoire">
              🛡️ SURVIE SANS FAUTE · Bonus rareté +15 % activé !
            </div>
          ) : mode === "survie" && elimineSurvie ? (
            <div className="badge-survie-fin">
              🛡️ Fin de la Survie à la question {reponses.length}/{questions.length}
            </div>
          ) : null}

          <p className="score">{scoreFinal}/{questions.length}</p>
          <p className="cases">{resultats.map((ok) => (ok ? "🟩" : "🟥")).join("")}</p>
          <p className="petit">
            Série : <strong>{profil.serie} jour{profil.serie > 1 ? "s" : ""}</strong> · Record : <strong>{profil.meilleurScore}/{questions.length}</strong>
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
              <p className="gros" style={{ margin: "0 0 4px" }}>
                🎉 Nouvel accessoire débloqué : {nouveauxAccessoires.map((a) => NOM_ACCESSOIRE.get(a) ?? a).join(", ")} !
              </p>
              <Link href="/pigeon" className="lien-accent">Habiller mon Pigeon →</Link>
            </div>
          ) : null}

          {estQuizDuJour ? (
            <Booster
              cartes={cartesBooster}
              couleurs={couleurs}
              dejaOuvert={dejaOuvertAvant}
              onOuvert={onBoosterOuvert}
            />
          ) : (
            <div className="bloc-secondaire">
              <p className="petit">
                {date.startsWith("deck-")
                  ? "Mode deck : les boosters sont réservés au quiz du jour."
                  : "Mode archive : les boosters sont réservés au quiz du jour."}
              </p>
              <Link href="/" className="lien-accent">Jouer au quiz du jour →</Link>
            </div>
          )}

          <div className="actions-barre" style={{ marginTop: "14px" }}>
            <button type="button" className="bouton" onClick={partager}>
              {copie ? "✓ Copié !" : "Partager mon score"}
            </button>
            <button type="button" className="bouton-secondaire" onClick={copierLienDefi}>
              {defiCopie ? "✓ Lien copié !" : "Défier un ami"}
            </button>
          </div>
        </section>

        {panneauCompagnon}
      </div>
    );
  }

  // 3. QUESTION EN COURS
  const couleur = couleurs[q.categorie] ?? "#2563eb";
  const choisi = reponses[index];
  const bonneReponse = choisi === q.bonneReponse;
  const nomCat = NOMS_CATEGORIES[q.categorie] ?? q.categorie;
  const emojiCat = EMOJIS_CATEGORIES[q.categorie] ?? "📰";

  return (
    <div className="disposition-2col">
      <section key={index} className="carte carte-question-animee" style={{ borderTopColor: couleur }}>
        <div className="entete-question">
          <div className="entete-gauche">
            <span className="numero-question">Question {index + 1}/{questions.length}</span>
            <span className="badge-cat" style={{ background: couleur }}>
              {emojiCat} {nomCat}
            </span>
          </div>
          <ChronoAnneau restant={restant} total={dureeActive} arrete={repondu} />
        </div>

        <div className="question-bloc">
          {q.image ? (
            <figure className="question-vignette">
              <img src={q.image} alt="" className="image" />
              {q.creditImage ? <figcaption>{q.creditImage}</figcaption> : null}
            </figure>
          ) : null}
          <h2 className="question-titre">{q.texte}</h2>
        </div>

        <div className="choix">
          {q.choix.map((c, i) => {
            const etat = etatChoix(repondu, i, q.bonneReponse, choisi);
            return (
              <button
                key={i}
                type="button"
                className={`choix-bouton ${etat}`}
                disabled={repondu}
                onClick={() => repondre(i)}
              >
                <span className="choix-lettre">{LETTRES[i]}</span>
                <span className="choix-texte">{c}</span>
              </button>
            );
          })}
        </div>

        {!repondu ? (
          <p className="indice-clavier">Raccourcis clavier : touches 1–4 ou A–D</p>
        ) : null}

        {/* Explication façon Post-it à côté du Pigeon agrandi (#51, #54) */}
        {repondu ? (
          <div className="postit-zone">
            <div className="postit-pigeon">
              <PigeonSite
                pose={bonneReponse ? "content" : "surpris"}
                taille={116}
                accessoires={profil.accessoiresEquipes}
                className="mascotte-mini"
              />
            </div>
            <div className="postit-carte">
              <span className={`tampon ${bonneReponse ? "tampon-bon" : "tampon-rate"}`}>
                {texteTampon(choisi, q.bonneReponse, elimineSurvie)}
              </span>
              <p className="postit-texte">{q.explication}</p>
              <div className="postit-actions">
                <button type="button" className="bouton" onClick={suivante}>
                  {elimineSurvie
                    ? "Voir mon bilan"
                    : index + 1 < questions.length
                      ? "Question suivante →"
                      : "Voir mon score"}
                </button>
                {q.sourceUrl ? (
                  <a href={q.sourceUrl} target="_blank" rel="noopener noreferrer" className="lien-accent">
                    Article source ↗
                  </a>
                ) : null}
              </div>
              <p className="indice-clavier" style={{ margin: "6px 0 0", textAlign: "left" }}>
                Appuie sur Entrée pour continuer
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {panneauCompagnon}
    </div>
  );
}
