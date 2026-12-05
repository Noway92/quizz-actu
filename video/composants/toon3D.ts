import * as THREE from "three";

const TRAIT = "#0E1A3D";

// Trois paliers de lumière : ombres franches comme dans un dessin animé.
const degrade = (() => {
  const t = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

export const matToon = (couleur: string | THREE.Color, map: THREE.Texture | null = null) =>
  new THREE.MeshToonMaterial({ color: couleur, map, gradientMap: degrade });

// Contour « coque inversée » : épaisseur constante à l'écran, quelle que soit l'échelle de l'objet.
const matContour = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { epaisseur: { value: 0.0045 }, couleur: { value: new THREE.Color(TRAIT) } },
  vertexShader: `
    uniform float epaisseur;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vec3 n = normalize(normalMatrix * normal);
      mv.xyz += n * epaisseur * max(-mv.z, 0.3);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform vec3 couleur;
    void main() { gl_FragColor = vec4(couleur, 1.0); }`,
});

const SANS_CONTOUR = "sansContour";

const ajouterContours = (racine: THREE.Object3D) => {
  const meshes: THREE.Mesh[] = [];
  racine.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.userData[SANS_CONTOUR]) meshes.push(o);
  });
  for (const m of meshes) m.add(new THREE.Mesh(m.geometry, matContour));
};

const ajouter = (
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  couleur: string,
  pos: [number, number, number],
  echelle: [number, number, number] = [1, 1, 1],
  rot: [number, number, number] = [0, 0, 0],
  nom = "",
) => {
  const m = new THREE.Mesh(geo, matToon(couleur));
  m.position.set(...pos);
  m.scale.set(...echelle);
  m.rotation.set(...rot);
  m.name = nom;
  parent.add(m);
  return m;
};

const groupe = (parent: THREE.Object3D, nom: string, pos: [number, number, number]) => {
  const g = new THREE.Group();
  g.name = nom;
  g.position.set(...pos);
  parent.add(g);
  return g;
};

/**
 * Pigeon calqué sur la mascotte 2D (Pigeon.tsx) : corps en poire bleu clair, tête fondue dans le corps,
 * grands yeux, sourcils, bec jaune, houppette, pattes jaunes, sacoche rouge « PRESSE ».
 * Pieds à y = 0, regard vers +z. Noms conservés pour l'animation : WingLeft, WingRight, Head, BeakLower, LegLeft, LegRight.
 */
export const creerPigeonToon = () => {
  const racine = new THREE.Group();
  const sphere = new THREE.SphereGeometry(1, 40, 28);
  const BLEU = "#A9C4E4";
  const BLEU_FONCE = "#8AA8D4";
  const JAUNE = "#FFC61A";

  const profil = [
    [0.0, 0.07], [0.22, 0.09], [0.31, 0.2], [0.335, 0.36], [0.31, 0.52],
    [0.27, 0.66], [0.255, 0.78], [0.21, 0.9], [0.12, 0.97], [0.0, 0.99],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  ajouter(racine, new THREE.LatheGeometry(new THREE.SplineCurve(profil).getPoints(40), 48), BLEU, [0, 0, 0], [1, 1, 0.92], [0, 0, 0], "Corps");

  const tete = groupe(racine, "Head", [0, 0.62, 0]);
  // Yeux comme sur le dessin : le gauche plus grand, légèrement asymétriques
  ([[-0.1, 0.17, 0.105, 0.125], [0.1, 0.15, 0.09, 0.11]] as const).forEach(([x, y, rx, ry]) => {
    const z = 0.2;
    ajouter(tete, sphere, "#FFFFFF", [x, y, z], [rx, ry, 0.06]);
    ajouter(tete, sphere, TRAIT, [x + 0.02, y - 0.01, z + 0.048], [rx * 0.5, ry * 0.58, 0.02]);
    ajouter(tete, sphere, "#FFFFFF", [x + 0.035, y + 0.035, z + 0.066], [0.018, 0.018, 0.008]);
    ajouter(tete, new THREE.CapsuleGeometry(0.012, rx * 1.2, 4, 8), TRAIT, [x, y + ry + 0.04, z + 0.02], [1, 1, 1], [0, 0, Math.PI / 2 + (x < 0 ? -0.2 : 0.2)]);
  });

  ajouter(tete, new THREE.ConeGeometry(0.07, 0.16, 24), JAUNE, [0.02, 0.02, 0.31], [1, 1, 0.7], [Math.PI / 2 + 0.25, 0, 0]);
  const becBas = groupe(tete, "BeakLower", [0.02, -0.01, 0.25]);
  ajouter(becBas, new THREE.ConeGeometry(0.05, 0.11, 20), JAUNE, [0, -0.02, 0.05], [1, 1, 0.6], [Math.PI / 2 - 0.2, 0, 0]);

  [-0.4, 0, 0.4].forEach((a, i) =>
    ajouter(tete, sphere, BLEU, [-0.03 + a * 0.12, 0.38 + (i === 1 ? 0.02 : 0), -0.02], [0.045, 0.09, 0.045], [0, 0, -a]),
  );

  for (const [nom, sx] of [["WingLeft", -1], ["WingRight", 1]] as const) {
    const aile = groupe(racine, nom, [sx * 0.29, 0.5, 0]);
    ajouter(aile, sphere, BLEU, [sx * 0.03, -0.13, 0.02], [0.07, 0.19, 0.15], [0, 0, sx * 0.15]);
    ajouter(aile, sphere, BLEU_FONCE, [sx * 0.04, -0.27, 0.0], [0.05, 0.08, 0.11], [0, 0, sx * 0.25]);
  }

  for (const [nom, sx] of [["LegLeft", -1], ["LegRight", 1]] as const) {
    const patte = groupe(racine, nom, [sx * 0.12, 0.1, 0.02]);
    ajouter(patte, new THREE.CylinderGeometry(0.025, 0.025, 0.1, 12), JAUNE, [0, -0.04, 0]);
    ajouter(patte, sphere, JAUNE, [0, -0.085, 0.05], [0.09, 0.025, 0.11]);
  }

  // Bretelle en travers du torse, puis la sacoche sur le ventre
  ajouter(racine, new THREE.BoxGeometry(0.07, 0.3, 0.03), "#F4492B", [0.1, 0.48, 0.27], [1, 1, 1], [-0.12, 0, -0.8]);
  const sac = groupe(racine, "Sacoche", [-0.1, 0.27, 0.3]);
  sac.rotation.set(0, -0.25, 0.05);
  ajouter(sac, new THREE.CapsuleGeometry(0.1, 0.16, 6, 16), "#F4492B", [0, 0, 0], [1, 1, 0.45], [0, 0, Math.PI / 2]);
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  badge.name = "PresseBadge";
  badge.userData[SANS_CONTOUR] = true;
  badge.position.set(0.02, -0.01, 0.047);
  badge.rotation.z = -0.1;
  sac.add(badge);

  ajouterContours(racine);
  return racine;
};

const aleatoire = (graine: number) => {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

const sansContour = <T extends THREE.Object3D>(o: T) => {
  o.userData[SANS_CONTOUR] = true;
  return o;
};

const NIVEAU_PELOUSE = -0.75;

const arbre = (parent: THREE.Object3D, x: number, z: number, taille: number) => {
  const a = groupe(parent, "Arbre", [x, NIVEAU_PELOUSE, z]);
  a.scale.setScalar(taille);
  ajouter(a, new THREE.CylinderGeometry(0.22, 0.32, 2.2, 14), "#8B5A2B", [0, 1.1, 0]);
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  ([[0, 2.9, 0, 1.3], [-0.9, 2.4, 0.2, 0.9], [0.9, 2.5, -0.1, 0.95], [0.2, 3.6, -0.2, 0.85]] as const).forEach(([sx, sy, sz, r], i) =>
    ajouter(a, sphere, i % 2 ? "#4CAF50" : "#3E9B47", [sx, sy, sz], [r, r * 0.9, r]),
  );
  return a;
};

const buisson = (parent: THREE.Object3D, x: number, z: number, r: number) => {
  const sphere = new THREE.SphereGeometry(1, 20, 14);
  ajouter(parent, sphere, "#4BAE4F", [x, NIVEAU_PELOUSE + r * 0.5, z], [r, r * 0.8, r]);
  ajouter(parent, sphere, "#5DBB55", [x + r * 0.8, NIVEAU_PELOUSE + r * 0.35, z + 0.1], [r * 0.7, r * 0.6, r * 0.7]);
};

const ecureuil = (parent: THREE.Object3D, x: number, z: number) => {
  const e = groupe(parent, "Ecureuil", [x, NIVEAU_PELOUSE, z]);
  e.userData.baseY = NIVEAU_PELOUSE;
  e.rotation.y = 0.6;
  const s = new THREE.SphereGeometry(1, 20, 14);
  const ROUX = "#D9782D";
  ajouter(e, s, ROUX, [0, 0.22, 0], [0.13, 0.18, 0.12]);
  ajouter(e, s, "#F3D2A2", [0, 0.2, 0.08], [0.08, 0.12, 0.06]);
  ajouter(e, s, ROUX, [0, 0.44, 0.05], [0.1, 0.1, 0.1]);
  ajouter(e, s, TRAIT, [0.045, 0.47, 0.13], [0.018, 0.022, 0.01]);
  ajouter(e, s, TRAIT, [-0.045, 0.47, 0.13], [0.018, 0.022, 0.01]);
  ajouter(e, new THREE.ConeGeometry(0.035, 0.08, 10), ROUX, [0.06, 0.55, 0.02], [1, 1, 1], [0, 0, -0.3]);
  ajouter(e, new THREE.ConeGeometry(0.035, 0.08, 10), ROUX, [-0.06, 0.55, 0.02], [1, 1, 1], [0, 0, 0.3]);
  // Grosse queue en panache, enroulée vers le haut dans le dos
  ([[0, 0.15, -0.16, 0.1], [0, 0.32, -0.24, 0.13], [0, 0.5, -0.22, 0.13], [0, 0.62, -0.12, 0.1]] as const).forEach(([qx, qy, qz, r]) =>
    ajouter(e, s, "#C96A22", [qx, qy, qz], [r, r, r]),
  );
};

const lapin = (parent: THREE.Object3D, x: number, z: number) => {
  const l = groupe(parent, "Lapin", [x, NIVEAU_PELOUSE, z]);
  l.userData.baseY = NIVEAU_PELOUSE;
  l.rotation.y = -0.5;
  const s = new THREE.SphereGeometry(1, 20, 14);
  ajouter(l, s, "#F2F2F2", [0, 0.2, 0], [0.18, 0.17, 0.22]);
  ajouter(l, s, "#F2F2F2", [0, 0.38, 0.15], [0.12, 0.11, 0.11]);
  ajouter(l, s, "#FFFFFF", [0, 0.24, -0.22], [0.06, 0.06, 0.06]);
  ajouter(l, s, TRAIT, [0.05, 0.41, 0.25], [0.017, 0.02, 0.01]);
  ajouter(l, s, TRAIT, [-0.05, 0.41, 0.25], [0.017, 0.02, 0.01]);
  for (const sx of [-1, 1]) {
    ajouter(l, new THREE.CapsuleGeometry(0.035, 0.18, 4, 10), "#F2F2F2", [sx * 0.05, 0.6, 0.12], [1, 1, 0.6], [-0.2, 0, sx * -0.15]);
    ajouter(l, new THREE.CapsuleGeometry(0.018, 0.13, 4, 8), "#FFB4C4", [sx * 0.05, 0.6, 0.145], [1, 1, 0.4], [-0.2, 0, sx * -0.15]);
  }
};

const canard = (parent: THREE.Object3D, x: number, z: number, rotY: number, nom: string) => {
  const c = groupe(parent, nom, [x, NIVEAU_PELOUSE + 0.02, z]);
  c.userData.baseY = NIVEAU_PELOUSE + 0.02;
  c.rotation.y = rotY;
  const s = new THREE.SphereGeometry(1, 20, 14);
  ajouter(c, s, "#FFFFFF", [0, 0.1, 0], [0.16, 0.11, 0.22]);
  ajouter(c, s, "#2E8B57", [0, 0.28, 0.13], [0.08, 0.08, 0.08]);
  ajouter(c, new THREE.ConeGeometry(0.035, 0.09, 12), "#FF9A1F", [0, 0.27, 0.24], [1, 1, 0.5], [Math.PI / 2, 0, 0]);
  ajouter(c, s, TRAIT, [0.05, 0.31, 0.18], [0.012, 0.015, 0.008]);
  ajouter(c, s, TRAIT, [-0.05, 0.31, 0.18], [0.012, 0.015, 0.008]);
};

/**
 * Décor extérieur en style dessin animé : petite terrasse en bois (sol à y = 0) avec des marches,
 * puis une pelouse avec arbres, mare, canards, écureuil, lapin, fleurs et collines.
 * Le journal du jour est posé sur la terrasse (mesh « NewspaperTop », texture appliquée ensuite).
 */
export const creerDecorJardin = () => {
  const racine = new THREE.Group();
  const hasard = aleatoire(7);

  // Terrasse : lames de bois, de z = -1.6 (bord côté pelouse) à z = 6
  const lame = new THREE.BoxGeometry(0.38, 0.12, 7.6);
  for (let i = 0; i < 16; i++) {
    ajouter(racine, lame, i % 2 ? "#C98B4F" : "#BC7E44", [-3 + i * 0.4, -0.06, 2.2]);
  }
  sansContour(ajouter(racine, new THREE.BoxGeometry(6.4, 0.1, 7.6), "#7A4A22", [-0.0, -0.1, 2.2]));
  // Marches qui descendent vers la pelouse
  for (let k = 0; k < 3; k++) {
    ajouter(racine, new THREE.BoxGeometry(6.4, 0.25, 0.4), k % 2 ? "#B5773E" : "#A86E39", [0.0, -0.245 - k * 0.25, -1.8 - k * 0.4]);
  }
  // Pots de fleurs aux coins de la terrasse
  for (const x of [-2.6, 2.6]) {
    ajouter(racine, new THREE.CylinderGeometry(0.28, 0.2, 0.45, 18), "#D9643A", [x, 0.22, -1.2]);
    ajouter(racine, new THREE.SphereGeometry(0.32, 18, 12), "#4BAE4F", [x, 0.55, -1.2]);
    [0, 2, 4].forEach((a) =>
      ajouter(racine, new THREE.SphereGeometry(0.07, 10, 8), "#FF6FA8", [x + Math.cos(a) * 0.2, 0.75, -1.2 + Math.sin(a) * 0.2]),
    );
  }

  // Journal posé sur la terrasse : feuille de dessous + page du jour
  const dessous = ajouter(racine, new THREE.BoxGeometry(1.4, 0.012, 1.62), "#E4DCCB", [-0.06, 0.008, 0.32], [1, 1, 1], [0, -0.03, 0]);
  sansContour(dessous);
  const page = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.6), matToon("#F3EEE2"));
  page.material.name = "NewspaperTop";
  page.name = "NewspaperTop";
  page.rotation.order = "YXZ";
  page.rotation.set(-Math.PI / 2, -0.04, 0);
  page.position.set(-0.06, 0.023, 0.32);
  racine.add(sansContour(page));

  // Pelouse et mare
  const pelouse = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), matToon("#7BC950"));
  pelouse.rotation.x = -Math.PI / 2;
  pelouse.position.set(0, NIVEAU_PELOUSE, -50);
  racine.add(sansContour(pelouse));
  const mare = new THREE.Mesh(new THREE.CircleGeometry(1, 48), matToon("#4FB3E8"));
  mare.rotation.x = -Math.PI / 2;
  mare.scale.set(2.6, 1.5, 1);
  mare.position.set(2.8, NIVEAU_PELOUSE + 0.01, -7);
  racine.add(sansContour(mare));
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    ajouter(racine, new THREE.SphereGeometry(1, 12, 8), "#A9A39A", [2.8 + Math.cos(a) * 2.7, NIVEAU_PELOUSE + 0.03, -7 + Math.sin(a) * 1.6], [0.18, 0.1, 0.15]);
  }
  canard(racine, 2.2, -6.8, 0.8, "Canard1");
  canard(racine, 3.5, -7.4, -2.2, "Canard2");

  // Touffes d'herbe et fleurs dispersées
  const touffe = new THREE.ConeGeometry(0.05, 0.22, 6);
  const fleur = new THREE.SphereGeometry(0.06, 10, 8);
  const couleursFleurs = ["#FFFFFF", "#FFD93B", "#FF6FA8", "#B48CFF"];
  for (let i = 0; i < 70; i++) {
    const x = (hasard() - 0.5) * 16;
    const z = -2.8 - hasard() * 14;
    if (Math.hypot((x - 2.8) / 2.9, (z + 7) / 1.8) < 1) continue;
    if (i % 3 === 0) {
      sansContour(ajouter(racine, fleur, couleursFleurs[i % 4], [x, NIVEAU_PELOUSE + 0.06, z]));
    } else {
      sansContour(ajouter(racine, touffe, "#5DAE3F", [x, NIVEAU_PELOUSE + 0.1, z], [1, 1, 1], [0, 0, (hasard() - 0.5) * 0.5]));
    }
  }

  arbre(racine, -3.6, -6.5, 1);
  arbre(racine, 6.5, -13, 1.3);
  arbre(racine, -8, -16, 1.5);
  buisson(racine, -1.6, -4.2, 0.55);
  buisson(racine, 5.5, -5.5, 0.6);
  buisson(racine, -5.5, -9, 0.7);
  ecureuil(racine, -1.2, -5.2);
  lapin(racine, 0.9, -9.5);

  // Collines et nuages au loin
  const colline = new THREE.SphereGeometry(1, 32, 16);
  ([[-14, -34, 12, "#6DBE45"], [6, -40, 16, "#62B33F"], [22, -32, 10, "#73C44B"]] as const).forEach(([x, z, r, c]) =>
    sansContour(ajouter(racine, colline, c, [x, NIVEAU_PELOUSE - r * 0.55, z], [r, r * 0.7, r])),
  );
  const nuage = new THREE.SphereGeometry(1, 18, 12);
  ([[-6, 9, -28], [7, 10.5, -32], [0, 12, -40]] as const).forEach(([x, y, z]) => {
    [-1.2, 0, 1.2].forEach((dx, i) => sansContour(ajouter(racine, nuage, "#FFFFFF", [x + dx, y + (i === 1 ? 0.5 : 0), z], [1.4, 1, 1])));
  });

  ajouterContours(racine);
  return racine;
};
