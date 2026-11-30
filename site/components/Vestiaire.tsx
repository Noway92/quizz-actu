"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ACCROCHES, MAX_ACCESSOIRES, type Accessoire, type Accroche } from "../../config/tenues";
import { VignetteAccessoire } from "@/components/AccessoiresSite";
import { PigeonSite, type PosePigeonSite } from "@/components/PigeonSite";
import {
  chargerProfilLocal,
  equiperAccessoire,
  exporterProfil,
  gradeDuJoueur,
  importerProfil,
  nettoyerPseudo,
  PROFIL_VIDE,
  REGLES_ACCESSOIRES,
  sauvegarderProfilLocal,
  type ProfilJoueur,
  type RegleAccessoire,
} from "@/lib/profil";

const POSES: { id: PosePigeonSite; icone: string; nom: string }[] = [
  { id: "salut", icone: "👋", nom: "Salut" },
  { id: "content", icone: "😄", nom: "Content" },
  { id: "reflechit", icone: "🤔", nom: "Réfléchit" },
  { id: "surpris", icone: "😮", nom: "Surpris" },
  { id: "stresse", icone: "😰", nom: "Stressé" },
];

type Onglet = "tous" | "tete" | "cou-torse" | "main" | "sol" | "saisons";

const ONGLETS: { id: Onglet; icone: string; nom: string }[] = [
  { id: "tous", icone: "✨", nom: "Tous" },
  { id: "tete", icone: "🎩", nom: "Tête" },
  { id: "cou-torse", icone: "🧣", nom: "Cou" },
  { id: "main", icone: "✋", nom: "Main" },
  { id: "sol", icone: "🌍", nom: "Sol" },
  { id: "saisons", icone: "🎉", nom: "Saisons" },
];

const NOM_EMPLACEMENT: Record<Accroche, string> = {
  tete: "Tête",
  cou: "Cou",
  torse: "Torse",
  mainDroite: "Main",
  mainGauche: "Main",
  dos: "Dos",
  sol: "Sol",
};

const REGLE_PAR_ID = new Map(REGLES_ACCESSOIRES.map((r) => [r.id, r]));

function correspondOnglet(regle: RegleAccessoire, onglet: Onglet): boolean {
  if (onglet === "tous") return true;
  if (onglet === "saisons") return Boolean(regle.evenement);
  const accroche = ACCROCHES[regle.id];
  if (onglet === "tete") return accroche === "tete";
  if (onglet === "cou-torse") return accroche === "cou" || accroche === "torse";
  if (onglet === "main") return accroche === "mainDroite" || accroche === "mainGauche";
  return accroche === "sol";
}

function construireApercu(equipes: Accessoire[], apercu: Accessoire | null): Accessoire[] {
  if (!apercu) return equipes;
  const accroche = ACCROCHES[apercu];
  const sansConflit = equipes.filter((a) => ACCROCHES[a] !== accroche);
  return [...sansConflit, apercu].slice(-MAX_ACCESSOIRES);
}

export function Vestiaire() {
  const [profil, setProfil] = useState<ProfilJoueur>(PROFIL_VIDE);
  const [editionPseudo, setEditionPseudo] = useState(false);
  const [pseudoSaisi, setPseudoSaisi] = useState(PROFIL_VIDE.pseudo);
  const [pose, setPose] = useState<PosePigeonSite>("salut");
  const [onglet, setOnglet] = useState<Onglet>("tous");
  const [apercu, setApercu] = useState<Accessoire | null>(null);
  const [rebond, setRebond] = useState(false);
  const [codeImport, setCodeImport] = useState("");
  const [messageTransfert, setMessageTransfert] = useState<string | null>(null);
  const timerRebondRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const p = chargerProfilLocal();
    setProfil(p);
    setPseudoSaisi(p.pseudo);
    return () => {
      if (timerRebondRef.current) clearTimeout(timerRebondRef.current);
    };
  }, []);

  const declencherRebond = () => {
    setRebond(true);
    if (timerRebondRef.current) clearTimeout(timerRebondRef.current);
    timerRebondRef.current = setTimeout(() => setRebond(false), 550);
  };

  const enregistrerPseudo = (e: React.FormEvent) => {
    e.preventDefault();
    const maj: ProfilJoueur = { ...profil, pseudo: nettoyerPseudo(pseudoSaisi) };
    sauvegarderProfilLocal(maj);
    setProfil(maj);
    setPseudoSaisi(maj.pseudo);
    setEditionPseudo(false);
  };

  const cliquerAccessoire = (regle: RegleAccessoire) => {
    const debloque = profil.accessoiresDebloques.includes(regle.id);
    if (!debloque) {
      setApercu((actuel) => (actuel === regle.id ? null : regle.id));
      declencherRebond();
      return;
    }
    setApercu(null);
    const maj = equiperAccessoire(profil, regle.id);
    sauvegarderProfilLocal(maj);
    setProfil(maj);
    declencherRebond();
  };

  const retirerAccessoire = (id: Accessoire) => {
    const maj = equiperAccessoire(profil, id);
    sauvegarderProfilLocal(maj);
    setProfil(maj);
    declencherRebond();
  };

  const copierSauvegarde = async () => {
    const code = exporterProfil(profil);
    try {
      await navigator.clipboard.writeText(code);
      setMessageTransfert("Code de sauvegarde copié ! Colle-le sur ton autre appareil.");
    } catch {
      setMessageTransfert(`Copie ce code manuellement : ${code}`);
    }
  };

  const validerImport = (e: React.FormEvent) => {
    e.preventDefault();
    const importe = importerProfil(codeImport);
    if (!importe) {
      setMessageTransfert("Code invalide. Vérifie que tu as tout copié (il commence par QA1.).");
      return;
    }
    sauvegarderProfilLocal(importe);
    setProfil(importe);
    setPseudoSaisi(importe.pseudo);
    setApercu(null);
    setCodeImport("");
    setMessageTransfert("Profil importé avec succès !");
  };

  const accessoiresAffiches = useMemo(
    () => construireApercu(profil.accessoiresEquipes, apercu),
    [profil.accessoiresEquipes, apercu],
  );

  // Débloqués (et équipés) toujours en premier pour valoriser la collection du joueur.
  const reglesFiltrees = useMemo(() => {
    const liste = REGLES_ACCESSOIRES.filter((r) => correspondOnglet(r, onglet));
    const rang = (id: Accessoire) => {
      if (profil.accessoiresEquipes.includes(id)) return 0;
      if (profil.accessoiresDebloques.includes(id)) return 1;
      return 2;
    };
    return [...liste].sort((a, b) => rang(a.id) - rang(b.id));
  }, [onglet, profil.accessoiresEquipes, profil.accessoiresDebloques]);

  const nbQuiz = Object.keys(profil.scores).length;
  const nbDebloques = profil.accessoiresDebloques.length;
  const totalAccessoires = REGLES_ACCESSOIRES.length;
  const pctCollection = totalAccessoires > 0 ? Math.round((nbDebloques / totalAccessoires) * 100) : 0;
  const regleApercu = apercu ? REGLE_PAR_ID.get(apercu) ?? null : null;
  const poseAffichee: PosePigeonSite = rebond ? "content" : pose;

  const progressionApercu = useMemo(() => {
    if (!regleApercu || !regleApercu.objectif || !regleApercu.categorie) return null;
    const actuel = profil.bonnesParCategorie[regleApercu.categorie] ?? 0;
    const pct = Math.min(100, Math.round((actuel / regleApercu.objectif) * 100));
    return { actuel: Math.min(actuel, regleApercu.objectif), objectif: regleApercu.objectif, pct };
  }, [regleApercu, profil.bonnesParCategorie]);

  return (
    <div className="pile">
      {/* 1. Bandeau Carte de Presse */}
      <header className="carte carte-presse">
        <div className="presse-identite">
          <span className="presse-tampon">PRESSE</span>
          <div className="presse-nom-bloc">
            {editionPseudo ? (
              <form onSubmit={enregistrerPseudo} className="presse-form-pseudo">
                <label htmlFor="pseudo" className="sr-only">Ton pseudo</label>
                <input
                  id="pseudo"
                  type="text"
                  maxLength={20}
                  value={pseudoSaisi}
                  onChange={(e) => setPseudoSaisi(e.target.value)}
                  placeholder="Ton pseudo"
                  className="champ champ-compact"
                  autoFocus
                />
                <button type="submit" className="bouton-mini">OK</button>
                <button
                  type="button"
                  className="bouton-mini bouton-mini-clair"
                  aria-label="Annuler"
                  title="Annuler"
                  onClick={() => {
                    setPseudoSaisi(profil.pseudo);
                    setEditionPseudo(false);
                  }}
                >
                  ✕
                </button>
              </form>
            ) : (
              <div className="presse-ligne-nom">
                <strong className="presse-pseudo">{profil.pseudo}</strong>
                <button
                  type="button"
                  className="presse-editer"
                  onClick={() => setEditionPseudo(true)}
                  title="Changer mon pseudo"
                  aria-label="Changer mon pseudo"
                >
                  ✏️
                </button>
              </div>
            )}
            <span className="presse-grade">{gradeDuJoueur(profil)}</span>
          </div>
        </div>

        <div className="presse-stats" aria-label="Tes statistiques">
          <div className="presse-stat">
            <strong>{nbQuiz}</strong>
            <span>Quiz</span>
          </div>
          <div className="presse-stat">
            <strong>🔥 {profil.serie} j</strong>
            <span>Série</span>
          </div>
          <div className="presse-stat">
            <strong>{profil.meilleurScore}/10</strong>
            <span>Record</span>
          </div>
          <div className="presse-stat">
            <strong>{profil.cartes.length}</strong>
            <span>Cartes</span>
          </div>
        </div>
      </header>

      {/* 2. Studio + Garde-robe */}
      <div className="vestiaire-grille">
        {/* Studio du Pigeon */}
        <section className="carte studio-colonne" aria-label="Studio du Pigeon">
          <div
            className={`studio-scene ${rebond ? "rebond" : ""}`}
            onClick={declencherRebond}
            role="button"
            tabIndex={0}
            aria-label="Faire sauter ton Pigeon"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                declencherRebond();
              }
            }}
          >
            <div className="studio-halo" aria-hidden="true" />
            <div className="studio-pigeon">
              <PigeonSite
                pose={poseAffichee}
                taille={250}
                accessoires={accessoiresAffiches}
                suivreSouris={!rebond}
                className="studio-svg"
              />
            </div>
            <div className="studio-socle" aria-hidden="true" />

            {regleApercu ? (
              <span className="studio-badge-apercu">👁 Aperçu</span>
            ) : null}
          </div>

          {/* Sélecteur de pose compact */}
          <div className="studio-poses" role="radiogroup" aria-label="Expression du Pigeon">
            {POSES.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={pose === p.id}
                title={p.nom}
                aria-label={p.nom}
                className={`pose-pastille ${pose === p.id ? "actif" : ""}`}
                onClick={() => setPose(p.id)}
              >
                <span aria-hidden="true">{p.icone}</span>
              </button>
            ))}
          </div>

          {/* Emplacements équipés */}
          <div className="studio-slots">
            <span className="studio-slots-label">Tenue équipée ({profil.accessoiresEquipes.length}/{MAX_ACCESSOIRES})</span>
            <div className="slots-actifs">
              {Array.from({ length: MAX_ACCESSOIRES }, (_, i) => {
                const id = profil.accessoiresEquipes[i];
                if (!id) {
                  return (
                    <div key={`vide-${i}`} className="slot-item vide">
                      <span className="slot-plus" aria-hidden="true">+</span>
                      <span className="petit">Emplacement libre</span>
                    </div>
                  );
                }
                const regle = REGLE_PAR_ID.get(id);
                return (
                  <button
                    key={id}
                    type="button"
                    className="slot-item actif"
                    onClick={() => retirerAccessoire(id)}
                    title={`Retirer ${regle?.nom ?? id}`}
                  >
                    <span className="slot-icone">
                      <VignetteAccessoire id={id} taille={30} />
                    </span>
                    <span className="slot-nom">{regle?.nom ?? id}</span>
                    <span className="slot-retirer" aria-hidden="true">✕</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fiche d'inspection quand on essaie un objet verrouillé */}
          {regleApercu ? (
            <div className="fiche-apercu">
              <div className="fiche-apercu-haut">
                <span className="fiche-apercu-icone">
                  <VignetteAccessoire id={regleApercu.id} taille={40} />
                </span>
                <div className="fiche-apercu-texte">
                  <div className="fiche-apercu-titre">
                    <strong>{regleApercu.nom}</strong>
                    <span className="fiche-apercu-slot">{NOM_EMPLACEMENT[ACCROCHES[regleApercu.id]]}</span>
                  </div>
                  <p className="petit">{regleApercu.condition}</p>
                </div>
                <button
                  type="button"
                  className="fiche-apercu-fermer"
                  onClick={() => setApercu(null)}
                  aria-label="Quitter l'aperçu"
                  title="Quitter l'aperçu"
                >
                  ✕
                </button>
              </div>
              {progressionApercu ? (
                <div className="barre-progres-bloc">
                  <div className="barre-progres">
                    <div className="barre-progres-rempli" style={{ width: `${progressionApercu.pct}%` }} />
                  </div>
                  <span className="barre-progres-chiffre">
                    {progressionApercu.actuel}/{progressionApercu.objectif}
                  </span>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        {/* Garde-robe moderne */}
        <section className="carte garde-robe-colonne" aria-label="Garde-robe">
          <div className="garde-robe-haut">
            <div>
              <h2>Garde-robe</h2>
              <p className="petit">Clique pour équiper ou essayer un accessoire verrouillé.</p>
            </div>
            <div className="garde-robe-compteur" aria-label={`${nbDebloques} accessoires débloqués sur ${totalAccessoires}`}>
              <div className="garde-robe-compteur-texte">
                <strong>{nbDebloques}</strong>
                <span>/{totalAccessoires}</span>
              </div>
              <div className="garde-robe-jauge">
                <div className="garde-robe-jauge-remplie" style={{ width: `${pctCollection}%` }} />
              </div>
            </div>
          </div>

          {/* Barre d'onglets segmentée */}
          <div className="onglets-segment" role="tablist" aria-label="Filtrer par emplacement">
            {ONGLETS.map((o) => (
              <button
                key={o.id}
                type="button"
                role="tab"
                aria-selected={onglet === o.id}
                className={`onglet-seg-btn ${onglet === o.id ? "actif" : ""}`}
                onClick={() => setOnglet(o.id)}
              >
                <span aria-hidden="true">{o.icone}</span>
                <span>{o.nom}</span>
              </button>
            ))}
          </div>

          {/* Grille de tuiles carrées épurées */}
          <div className="grille-dressing">
            {reglesFiltrees.map((regle) => {
              const debloque = profil.accessoiresDebloques.includes(regle.id);
              const equipe = profil.accessoiresEquipes.includes(regle.id);
              const enApercu = apercu === regle.id;
              const actuel = regle.categorie ? profil.bonnesParCategorie[regle.categorie] ?? 0 : 0;
              const objectif = regle.objectif ?? 0;
              const pct = objectif > 0 ? Math.min(100, Math.round((actuel / objectif) * 100)) : 0;

              let etat = "verrouille";
              if (equipe) etat = "equipe";
              else if (debloque) etat = "debloque";
              if (enApercu) etat += " en-apercu";

              let pastille = null;
              if (equipe) {
                pastille = <span className="tuile-etat tuile-etat-equipe" aria-label="Équipé">✓</span>;
              } else if (enApercu) {
                pastille = <span className="tuile-etat tuile-etat-apercu" aria-label="En aperçu">👁</span>;
              } else if (!debloque) {
                pastille = <span className="tuile-etat tuile-etat-verrou" aria-label="Verrouillé">🔒</span>;
              }

              return (
                <button
                  key={regle.id}
                  type="button"
                  onClick={() => cliquerAccessoire(regle)}
                  className={`tuile-item ${etat}`}
                  title={debloque ? regle.nom : `${regle.nom} — ${regle.condition}`}
                  aria-pressed={equipe || enApercu}
                >
                  {/* Indicateur minimaliste en coin */}
                  {pastille}

                  <div className="tuile-visuel">
                    <VignetteAccessoire id={regle.id} taille={66} />
                  </div>

                  <span className="tuile-nom">{regle.nom}</span>

                  {!debloque && objectif > 0 ? (
                    <span className="tuile-jauge" aria-hidden="true">
                      <span className="tuile-jauge-remplie" style={{ width: `${pct}%` }} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* 3. Transfert de profil discret */}
      <details className="carte transfert-details">
        <summary className="transfert-resume">Transférer mon profil sur un autre appareil (sans compte)</summary>
        <div className="transfert-corps">
          <p className="petit">
            Ton profil est enregistré dans ce navigateur. Copie ton code <code>QA1.</code> pour le restaurer ailleurs.
          </p>
          <button type="button" className="bouton-secondaire" onClick={copierSauvegarde}>
            Copier mon code de sauvegarde
          </button>
          <form onSubmit={validerImport} className="formulaire-import">
            <label htmlFor="code-import" className="petit">Importer un code existant :</label>
            <div className="formulaire-ligne" style={{ justifyContent: "flex-start" }}>
              <input
                id="code-import"
                type="text"
                value={codeImport}
                onChange={(e) => setCodeImport(e.target.value)}
                placeholder="Colle ici le code QA1...."
                className="champ"
              />
              <button type="submit" className="bouton-secondaire">Importer</button>
            </div>
          </form>
          {messageTransfert ? <p className="message-info">{messageTransfert}</p> : null}
        </div>
      </details>
    </div>
  );
}
