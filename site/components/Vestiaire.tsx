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

const POSES: { id: PosePigeonSite; nom: string }[] = [
  { id: "salut", nom: "Salut" },
  { id: "content", nom: "Content" },
  { id: "reflechit", nom: "Réfléchit" },
  { id: "surpris", nom: "Surpris" },
  { id: "stresse", nom: "Stressé" },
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

const BADGE_EMPLACEMENT: Record<Accroche, string> = {
  tete: "🎩 Tête",
  cou: "🧣 Cou",
  torse: "🎖️ Torse",
  mainDroite: "✋ Main",
  mainGauche: "✋ Main",
  dos: "🎒 Dos",
  sol: "🌍 Sol",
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
  const [pseudoSaisi, setPseudoSaisi] = useState(PROFIL_VIDE.pseudo);
  const [pose, setPose] = useState<PosePigeonSite>("salut");
  const [onglet, setOnglet] = useState<Onglet>("tous");
  const [apercu, setApercu] = useState<Accessoire | null>(null);
  const [rebond, setRebond] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, lx: 50, ly: 30 });
  const [codeImport, setCodeImport] = useState("");
  const [messageTransfert, setMessageTransfert] = useState<string | null>(null);
  const [pseudoSauve, setPseudoSauve] = useState(false);
  const timerRebondRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerPseudoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const p = chargerProfilLocal();
    setProfil(p);
    setPseudoSaisi(p.pseudo);
    return () => {
      if (timerRebondRef.current) clearTimeout(timerRebondRef.current);
      if (timerPseudoRef.current) clearTimeout(timerPseudoRef.current);
    };
  }, []);

  const declencherRebond = () => {
    setRebond(true);
    if (timerRebondRef.current) clearTimeout(timerRebondRef.current);
    timerRebondRef.current = setTimeout(() => setRebond(false), 650);
  };

  const enregistrerPseudo = (e: React.FormEvent) => {
    e.preventDefault();
    const maj: ProfilJoueur = { ...profil, pseudo: nettoyerPseudo(pseudoSaisi) };
    sauvegarderProfilLocal(maj);
    setProfil(maj);
    setPseudoSaisi(maj.pseudo);
    setPseudoSauve(true);
    if (timerPseudoRef.current) clearTimeout(timerPseudoRef.current);
    timerPseudoRef.current = setTimeout(() => setPseudoSauve(false), 1800);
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
  };

  const bougerCabine = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setTilt({
      rx: Math.round(-ny * 14 * 10) / 10,
      ry: Math.round(nx * 16 * 10) / 10,
      lx: Math.round(((nx + 1) / 2) * 100),
      ly: Math.round(((ny + 1) / 2) * 100),
    });
  };

  const quitterCabine = () => {
    setTilt({ rx: 0, ry: 0, lx: 50, ly: 30 });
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

  const reglesFiltrees = useMemo(
    () => REGLES_ACCESSOIRES.filter((r) => correspondOnglet(r, onglet)),
    [onglet],
  );

  const nbQuiz = Object.keys(profil.scores).length;
  const regleApercu = apercu ? REGLE_PAR_ID.get(apercu) ?? null : null;
  const poseAffichee: PosePigeonSite = rebond ? "content" : pose;

  const styleFigurine = {
    transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
    "--lx": `${tilt.lx}%`,
    "--ly": `${tilt.ly}%`,
    "--px": `${-tilt.ry * 0.7}px`,
    "--py": `${tilt.rx * 0.7}px`,
  } as React.CSSProperties;

  return (
    <div className="pile">
      <div className="vestiaire-grille">
        {/* Cabine d'essayage 2.5D interactive mise en valeur */}
        <section className="carte centre cabine-colonne">
          <div
            className="cabine-scene"
            onPointerMove={bougerCabine}
            onPointerLeave={quitterCabine}
            onClick={declencherRebond}
            role="button"
            tabIndex={0}
            aria-label="Incliner ou faire sauter ton Pigeon"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                declencherRebond();
              }
            }}
          >
            <div className={`cabine-carte-25d ${rebond ? "rebond" : ""}`} style={styleFigurine}>
              <div className="cabine-rayons" aria-hidden="true" />
              <div className="cabine-lumiere" aria-hidden="true" />
              <div className="cabine-pigeon-couche">
                <PigeonSite pose={poseAffichee} taille={240} accessoires={accessoiresAffiches} className="mascotte-25d" />
              </div>
              <span className="cabine-indice">2.5D · Incline ou clique</span>
            </div>
          </div>

          {regleApercu ? (
            <div className="bandeau-apercu">
              <div>
                <strong>👁 Aperçu : {regleApercu.nom}</strong>
                <p className="petit">{regleApercu.condition}</p>
              </div>
              <button type="button" className="bouton-secondaire" onClick={() => setApercu(null)}>
                Quitter
              </button>
            </div>
          ) : null}

          <div className="poses-ligne" aria-label="Choisir une pose">
            {POSES.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`puce ${pose === p.id ? "actif" : ""}`}
                onClick={() => setPose(p.id)}
              >
                {p.nom}
              </button>
            ))}
          </div>

          <p className="badge-profil">{profil.pseudo} · {gradeDuJoueur(profil)}</p>

          <form onSubmit={enregistrerPseudo} className="formulaire-ligne">
            <label htmlFor="pseudo" className="sr-only">Ton pseudo</label>
            <input
              id="pseudo"
              type="text"
              maxLength={20}
              value={pseudoSaisi}
              onChange={(e) => setPseudoSaisi(e.target.value)}
              placeholder="Ton pseudo"
              className="champ"
            />
            <button type="submit" className="bouton-secondaire">
              {pseudoSauve ? "✓ OK" : "Renommer"}
            </button>
          </form>

          <div className="stats-grille">
            <div className="stat-boite">
              <strong>{nbQuiz}</strong>
              <span className="petit">Quiz</span>
            </div>
            <div className="stat-boite">
              <strong>{profil.serie} j</strong>
              <span className="petit">Série</span>
            </div>
            <div className="stat-boite">
              <strong>{profil.meilleurScore}/10</strong>
              <span className="petit">Record</span>
            </div>
            <div className="stat-boite">
              <strong>{profil.cartes.length}</strong>
              <span className="petit">Cartes</span>
            </div>
          </div>
        </section>

        {/* Garde-robe illustrée épurée */}
        <section className="carte garde-robe-colonne">
          <div className="garde-robe-entete">
            <h2>Garde-robe</h2>
            <p className="petit">
              {profil.accessoiresDebloques.length}/{REGLES_ACCESSOIRES.length} débloqués · Clique sur un objet verrouillé pour l&apos;essayer.
            </p>
          </div>

          {/* 2 slots actifs */}
          <div className="slots-actifs">
            {Array.from({ length: MAX_ACCESSOIRES }, (_, i) => {
              const id = profil.accessoiresEquipes[i];
              if (!id) {
                return (
                  <div key={`vide-${i}`} className="slot-item vide">
                    <span className="petit">Emplacement {i + 1} libre</span>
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
                  title="Cliquer pour retirer"
                >
                  <VignetteAccessoire id={id} taille={34} />
                  <span className="slot-nom">{regle?.nom ?? id}</span>
                  <span className="slot-retirer" aria-hidden="true">✕</span>
                </button>
              );
            })}
          </div>

          {/* Onglets par emplacement */}
          <div className="onglets-garde-robe" role="tablist" aria-label="Filtrer par emplacement">
            {ONGLETS.map((o) => (
              <button
                key={o.id}
                type="button"
                role="tab"
                aria-selected={onglet === o.id}
                className={`onglet-bouton ${onglet === o.id ? "actif" : ""}`}
                onClick={() => setOnglet(o.id)}
              >
                <span aria-hidden="true">{o.icone}</span> {o.nom}
              </button>
            ))}
          </div>

          {/* Grille de vignettes SVG */}
          <div className="grille-accessoires-visuelle">
            {reglesFiltrees.map((regle) => {
              const debloque = profil.accessoiresDebloques.includes(regle.id);
              const equipe = profil.accessoiresEquipes.includes(regle.id);
              const enApercu = apercu === regle.id;
              const actuel = regle.categorie ? profil.bonnesParCategorie[regle.categorie] ?? 0 : 0;
              const objectif = regle.objectif ?? 0;
              const pct = objectif > 0 ? Math.min(100, Math.round((actuel / objectif) * 100)) : 0;

              let classeEtat = "verrouille";
              if (equipe) classeEtat = "equipe";
              else if (debloque) classeEtat = "debloque";
              if (enApercu) classeEtat += " en-apercu";

              let texteBadge = "🔒 Essayer";
              if (equipe) texteBadge = "✓ Équipé";
              else if (debloque) texteBadge = "Équiper";
              else if (enApercu) texteBadge = "👁 Aperçu";

              return (
                <button
                  key={regle.id}
                  type="button"
                  onClick={() => cliquerAccessoire(regle)}
                  className={`carte-objet ${classeEtat}`}
                >
                  <div className="carte-objet-haut">
                    <span className="objet-slot">{BADGE_EMPLACEMENT[ACCROCHES[regle.id]]}</span>
                    <span className="objet-badge">{texteBadge}</span>
                  </div>
                  <div className={`objet-vignette ${debloque ? "" : "silhouette"}`}>
                    <VignetteAccessoire id={regle.id} taille={72} />
                  </div>
                  <span className="acc-nom">{regle.nom}</span>
                  {!debloque ? (
                    <div className="objet-condition">
                      <span className="acc-statut">{regle.condition}</span>
                      {objectif > 0 ? (
                        <div className="barre-progres-bloc">
                          <div className="barre-progres">
                            <div className="barre-progres-rempli" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="barre-progres-chiffre">{Math.min(actuel, objectif)}/{objectif}</span>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Transfert de profil discret en accordéon */}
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
