"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PALIERS_SERIE } from "@/lib/constantes";
import { chargerProfilLocal, PROFIL_VIDE, type ProfilJoueur } from "@/lib/profil";
import { dateLongue } from "@/lib/score";

const JOURS_SEMAINE = ["L", "M", "M", "J", "V", "S", "D"];
const MOIS_NOMS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

function formaterIso(annee: number, moisIndex: number, jour: number): string {
  const m = String(moisIndex + 1).padStart(2, "0");
  const j = String(jour).padStart(2, "0");
  return `${annee}-${m}-${j}`;
}

function classeScore(score: number): string {
  if (score >= 10) return "cal-parfait";
  if (score >= 7) return "cal-bon";
  if (score >= 4) return "cal-moyen";
  return "cal-faible";
}

export function CalendrierSerie({ datesDisponibles }: { datesDisponibles: string[] }) {
  const [profil, setProfil] = useState<ProfilJoueur>(PROFIL_VIDE);

  const dateInitiale = datesDisponibles[0] ?? new Date().toISOString().slice(0, 10);
  const [anneeInit, moisInit] = dateInitiale.split("-").map(Number);
  const [annee, setAnnee] = useState(anneeInit || 2026);
  const [mois, setMois] = useState((moisInit ? moisInit - 1 : 10));

  useEffect(() => {
    setProfil(chargerProfilLocal());
  }, []);

  const setDisponibles = useMemo(() => new Set(datesDisponibles), [datesDisponibles]);
  const nbJoues = Object.keys(profil.scores).length;

  const cellules = useMemo(() => {
    const premierJour = new Date(Date.UTC(annee, mois, 1));
    const decalage = (premierJour.getUTCDay() + 6) % 7; // Lundi = 0
    const nbJours = new Date(Date.UTC(annee, mois + 1, 0)).getUTCDate();
    const resultat: (number | null)[] = Array(decalage).fill(null);
    for (let j = 1; j <= nbJours; j++) resultat.push(j);
    return resultat;
  }, [annee, mois]);

  const moisPrecedent = () => {
    if (mois === 0) {
      setMois(11);
      setAnnee((a) => a - 1);
    } else {
      setMois((m) => m - 1);
    }
  };

  const moisSuivant = () => {
    if (mois === 11) {
      setMois(0);
      setAnnee((a) => a + 1);
    } else {
      setMois((m) => m + 1);
    }
  };

  return (
    <div className="disposition-2col">
      {/* Colonne principale : Calendrier + Paliers de régularité */}
      <div className="pile">
        <section className="carte">
          <div className="cal-entete">
            <div>
              <h2 style={{ margin: 0 }}>Calendrier de série</h2>
              <p className="petit" style={{ margin: "2px 0 0" }}>
                🔥 Série actuelle : <strong>{profil.serie} jour{profil.serie > 1 ? "s" : ""}</strong> · {nbJoues} quiz joué{nbJoues > 1 ? "s" : ""}
              </p>
            </div>
            <div className="cal-nav">
              <button type="button" className="bouton-secondaire" onClick={moisPrecedent} aria-label="Mois précédent">
                ◀
              </button>
              <span className="cal-mois">{MOIS_NOMS[mois]} {annee}</span>
              <button type="button" className="bouton-secondaire" onClick={moisSuivant} aria-label="Mois suivant">
                ▶
              </button>
            </div>
          </div>

          <div className="cal-grille-entete" aria-hidden="true">
            {JOURS_SEMAINE.map((j, i) => (
              <span key={`${j}-${i}`}>{j}</span>
            ))}
          </div>

          <div className="cal-grille">
            {cellules.map((jour, idx) => {
              if (jour === null) return <span key={`vide-${idx}`} className="cal-case-vide" />;
              const iso = formaterIso(annee, mois, jour);
              const score = profil.scores[iso];
              const joue = score !== undefined;
              const disponible = setDisponibles.has(iso);
              const survieOk = profil.surviesReussies.includes(iso);

              const contenu = (
                <>
                  <span className="cal-jour">{jour}</span>
                  {joue ? (
                    <span className="cal-score">
                      {survieOk ? "🛡️" : ""}{score}
                    </span>
                  ) : disponible ? (
                    <span className="cal-dispo-point" aria-hidden="true" />
                  ) : null}
                </>
              );

              if (disponible) {
                return (
                  <Link
                    key={iso}
                    href={`/quiz/${iso}`}
                    className={`cal-case cal-lien ${joue ? classeScore(score) : "cal-dispo"}`}
                    title={joue ? `Quiz du ${dateLongue(iso)} : ${score}/10` : `Jouer au quiz du ${dateLongue(iso)}`}
                  >
                    {contenu}
                  </Link>
                );
              }

              return (
                <div
                  key={iso}
                  className={`cal-case ${joue ? classeScore(score) : "cal-inactif"}`}
                  title={joue ? `Quiz du ${dateLongue(iso)} : ${score}/10` : undefined}
                >
                  {contenu}
                </div>
              );
            })}
          </div>

          <div className="cal-legende">
            <span><i className="cal-pastille cal-parfait" /> 10/10</span>
            <span><i className="cal-pastille cal-bon" /> 7–9</span>
            <span><i className="cal-pastille cal-moyen" /> 4–6</span>
            <span><i className="cal-pastille cal-dispo" /> À jouer</span>
          </div>
        </section>

        {/* Paliers de régularité */}
        <section className="carte">
          <h2 style={{ margin: "0 0 10px" }}>Paliers de régularité</h2>
          <div className="paliers-liste">
            {PALIERS_SERIE.map((palier) => {
              const atteint = profil.serie >= palier.jours;
              const pct = Math.min(100, Math.round((profil.serie / palier.jours) * 100));
              return (
                <div key={palier.jours} className={`palier-carte ${atteint ? "atteint" : ""}`}>
                  <div className="palier-haut">
                    <span className="palier-badge">{palier.badge}</span>
                    <strong>{palier.titre}</strong>
                    <span className="palier-statut">{atteint ? "✓ Débloqué" : `${profil.serie}/${palier.jours} j`}</span>
                  </div>
                  <p className="petit" style={{ margin: "4px 0 8px" }}>{palier.recompense}</p>
                  <div className="barre-progres">
                    <div className="barre-progres-rempli" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Colonne de droite : Liste des quiz archivés */}
      <aside className="carte">
        <h2 style={{ margin: "0 0 12px" }}>Quiz disponibles</h2>
        {datesDisponibles.length ? (
          <ul className="archives-liste">
            {datesDisponibles.map((d) => {
              const score = profil.scores[d];
              const joue = score !== undefined;
              return (
                <li key={d}>
                  <Link href={`/quiz/${d}`} className={`archive-item ${joue ? "joue" : ""}`}>
                    <span>Quiz du {dateLongue(d)}</span>
                    <span className="archive-badge">
                      {joue ? `${score}/10` : "Jouer →"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="petit">Aucun quiz disponible pour l&apos;instant.</p>
        )}
      </aside>
    </div>
  );
}
