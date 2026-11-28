"use client";

import { useEffect, useState } from "react";
import { MAX_ACCESSOIRES, type Accessoire } from "../../config/tenues";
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
} from "@/lib/profil";

const POSES: { id: PosePigeonSite; nom: string }[] = [
  { id: "salut", nom: "Salut" },
  { id: "content", nom: "Content" },
  { id: "reflechit", nom: "Réfléchit" },
  { id: "surpris", nom: "Surpris" },
  { id: "stresse", nom: "Stressé" },
];

export function Vestiaire() {
  const [profil, setProfil] = useState<ProfilJoueur>(PROFIL_VIDE);
  const [pseudoSaisi, setPseudoSaisi] = useState(PROFIL_VIDE.pseudo);
  const [pose, setPose] = useState<PosePigeonSite>("salut");
  const [codeImport, setCodeImport] = useState("");
  const [messageTransfert, setMessageTransfert] = useState<string | null>(null);
  const [pseudoSauve, setPseudoSauve] = useState(false);

  useEffect(() => {
    const p = chargerProfilLocal();
    setProfil(p);
    setPseudoSaisi(p.pseudo);
  }, []);

  const enregistrerPseudo = (e: React.FormEvent) => {
    e.preventDefault();
    const maj: ProfilJoueur = { ...profil, pseudo: nettoyerPseudo(pseudoSaisi) };
    sauvegarderProfilLocal(maj);
    setProfil(maj);
    setPseudoSaisi(maj.pseudo);
    setPseudoSauve(true);
    setTimeout(() => setPseudoSauve(false), 1800);
  };

  const basculerAccessoire = (id: Accessoire) => {
    const maj = equiperAccessoire(profil, id);
    sauvegarderProfilLocal(maj);
    setProfil(maj);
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
    setCodeImport("");
    setMessageTransfert("Profil importé avec succès !");
  };

  const nbQuiz = Object.keys(profil.scores).length;

  return (
    <div className="pile">
      <section className="carte centre">
        <PigeonSite pose={pose} taille={210} accessoires={profil.accessoiresEquipes} />
        <p className="badge-profil">{gradeDuJoueur(profil)}</p>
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
            {pseudoSauve ? "Enregistré !" : "Changer"}
          </button>
        </form>
        <div className="poses-ligne">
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
        <div className="stats-grille">
          <div className="stat-boite">
            <strong>{nbQuiz}</strong>
            <span className="petit">Quiz joués</span>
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

      <section className="carte">
        <h2>
          Garde-robe ({profil.accessoiresDebloques.length}/{REGLES_ACCESSOIRES.length})
        </h2>
        <p className="petit">
          Équipe jusqu&apos;à {MAX_ACCESSOIRES} accessoires en même temps (un seul sur la tête, le cou ou la main).
        </p>
        <div className="grille-accessoires">
          {REGLES_ACCESSOIRES.map((regle) => {
            const debloque = profil.accessoiresDebloques.includes(regle.id);
            const equipe = profil.accessoiresEquipes.includes(regle.id);
            const progres = regle.categorie && regle.objectif
              ? `${Math.min(profil.bonnesParCategorie[regle.categorie] ?? 0, regle.objectif)}/${regle.objectif}`
              : null;
            let statut = `${regle.condition}${progres ? ` (${progres})` : ""}`;
            if (equipe) statut = "Équipé";
            else if (debloque) statut = "Cliquer pour équiper";
            return (
              <button
                key={regle.id}
                type="button"
                disabled={!debloque}
                onClick={() => basculerAccessoire(regle.id)}
                className={`case-accessoire ${debloque ? "debloque" : "verrouille"} ${equipe ? "equipe" : ""}`}
              >
                <span className="acc-nom">{regle.nom}</span>
                <span className="acc-statut">{statut}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="carte">
        <h2>Transférer mon profil (sans compte)</h2>
        <p className="petit">
          Ton profil est enregistré dans ce navigateur. Pour le retrouver sur un autre appareil, copie ton code de sauvegarde.
        </p>
        <button type="button" className="bouton-secondaire" onClick={copierSauvegarde}>
          Copier mon code de sauvegarde
        </button>
        <form onSubmit={validerImport} className="formulaire-import">
          <label htmlFor="code-import" className="petit">Importer un code existant :</label>
          <div className="formulaire-ligne">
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
      </section>
    </div>
  );
}
