# Simulation propagation zombie — SPEC v1 (verrouillée par gauthier le 2026-12-30)

## Objectif / question precise
Carte de phase a terme (vitesse zombie x defense humaine) ; sortie v1 : **temps avant effondrement**.
Critere d'effondrement (verrouille) : **> 60 % de la population neutralisee ET services essentiels HS**,
et **detail final complet par zone dans tous les cas**.
Interpretation retenues (a valider par expert scientifique) : « infectee ou morte » = **neutralisee**
(transformee, en transformation, ou morte) — sinon en mode TWD (tous infectes des t0) le critere serait
rempli instantanement. Le detail final distingue infectes au sens large et neutralises.

## Carte (2 pays jumeaux)
Chaque pays : une **grande ile** (zones : ville tres peuplee, banlieue peu peuplee, foret europeenne,
montagne, ville de campagne adossée a la montagne) + une **petite ile** (foret equatoriale + village).
- Pays A : reference.
- Pays B (jumeau, « ici pareil mais different ») : identique **sauf une zone « deni » en banlieue B**
  (attachement aux proches : neutralisation quasi nulle dans les foyers) — proposition par defaut de
  l'agent, gauthier n'avait pas d'idee de difference ; modifiable a tout moment.

## Populations (provisoires acceptees, a corriger)
| Zone | Pop |
|---|---|
| Ville | 60 000 |
| Banlieue | 25 000 |
| Ville de campagne | 5 000 |
| Montagne | 1 000 |
| Forets | 300 |
| Petite ile | 2 000 |

## Liaisons (graphe valide « RAS »)
- Routes intra-grande ile : ville<->banlieue, banlieue<->foret, banlieue<->montagne, montagne<->ville de campagne.
- Autoroute : ville <-> ville de campagne (adossée a la montagne).
- Bateau : grande ile <-> sa petite ile, **3/j**.
- Avion : entre les deux grandes iles, **2/j**.
- Capacites (passagers/jour) : provisoires, a calibrer.
- **Coupure (quarantaine)** : declenchee par un seuil de % de contamination et/ou services essentiels non
  rendus ; **ordre : avions -> bateaux -> routes/autoroutes** (verrouille). Seuils provisoires :
  avion 10 %, bateau 20 %, routes 35 % de neutralises globaux. Toggles manuels aussi.

## Parametres (statuts)
- **Presets** (verrouille) : TWD / 28 Days Later / personnalise.
- **Delai de transformation** : choix utilisateur, **defaut 1 h** (verrouille) ; le preset 28 Days Later
  propose 0,25 h canonique, modifiable.
- **Vitesses zombie** : lent 3,6 km/h (1 m/s), rapide 14,4 km/h (4 m/s) — bornes de arXiv:2412.05444
  [speculatif fiction].
- **Mobilite zombie en 3 tiers** (demande gauthier, remplace « cause de mort ») : a la mort/transformation,
  la categorie du decede determine le tier — cerveau detruit (ex. headshot) → **elimine d'office** (pas de
  transformation, canon TWD) ; decede **fragile** (age, nourisson, blesse grave) → **zombie a performance
  reduite** ; sinon zombie standard. Parts provisoires : 30 % cerveau detruit, 25 % fragiles, perf reduite x0,4.
  [speculatif / calibre — pas de donnees publiques a ce niveau, assume]
- **Apprentissage** : mortalite des infectes decroissante avec le temps + part « cerveau detruit »
  croissante (les gens apprennent). [provisoire]
- **Attachement / culte** : neutralisation reduite dans les foyers ; zone « deni » : quasi nulle. [provisoire]
- Humain (etabli, biomecanique) : marche ~5 km/h, course tenue 8-13 km/h, reaction ~0,2-1 s.
- modele : compartimental par zone type **SIZR** (Munz et al. 2009, invasion si R0 > 1) + migrations sur liens.
  References : Munz et al. 2009 (PDF math.uchicago.edu/~shmuel) ; Leicester 2017 (le.ac.uk) ;
  arXiv:2412.05444 (modele a forces sociales, zombies lents 1 m/s vs rapides 4 m/s).

## Sorties exigees
- Temps avant effondrement + **detail final complet par zone** (sains / infectes / en transformation /
  zombies standards / zombies reduits / elimines / morts / services rendus ou HS) — « dans tous les cas ».

## 3D
Le modele de donnees porte **coordonnees (x, y) et relief** par zone des la v1 : la 3D (Three.js) sera un
changement de rendu, pas une reecriture. Rendu 2D canvas d'abord (prouver la theorie), 3D ensuite
(delegue Web Builder / agents 3D).

## Fichiers
- `sim.js` — modele (navigateur et node ; node non installe sur ce poste, verification faite via navigateur).
- `index.html` — prototype 2D animee (canvas + controles + detail final + calcul headless au chargement).

## Changelog v1.1 (après review expert scientifique du 2026-12-30)
- Bloquant 1 corrige : mode TWD — ajout de la mortalite par contact zombie (morsure letale, attaqueLetaleJour)
  + seed initial de morts en transformation ; mortalite des infectes ramenee vers la mortalite de fond.
- Bloquant 2 corrige : tous les taux uniformises en par JOUR (conversion /24 dans le code) + diagnostic
  R0 equivalent affiche (transmissions/zombie/j x duree de vie zombie) + defense bornee a 3/j et exposee
  a l'utilisateur (curseur 0,01-5/j) pour que la carte de phase traverse R0=1.
- Ajoutes : errance des zombies sur les liens routiers (vers les zones les plus peuplees, canon TWD),
  fuite directionnelle des sains hors des zones contaminees, patient zero = 1 individu,
  mortalite de fond ≈ 0,8 %/an (ONU WPP 2024).
- Reste en v2 (signale par l'expert) : transmission densite-dependante (surfaces par zone), seuils de
  coupure locaux (par zone/pays) plutot que globaux, services essentiels avec latence + chaine de
  dependances electricite->eau->secours (Rinaldi et al. 2001) + assise sur les travailleurs sains,
  capacites des liens sourcees sur donnees reelles, analyses de sensibilite (seuil 40/60/80 %, ET vs OU),
  scenario « cure » (Munz), alignement canon 28DL (10-20 s) — ecart assume en v1.

## Changelog v1.2 (après 2e review experte du 2026-12-30, runs headless reproduits)
- neuI supprime : plus d'elimination des infectes VIVANTS par la defense en mode TWD (canon : on ne chasse
  pas les infectes vivants, ils se transforment a leur mort) — corrige le faux effondrement J1,5 a defense=3/j
  et la divergence diagnostic R0 / dynamique.
- facteurVitesse unique (vitesse/3,6) applique a beta, attaque, morsure letale ET errance, dans le step ET
  le diagnostic — en TWD la vitesse a maintenant un effet reel (slow vs fast simule dans les deux presets).
- Presets recalibres sur les fourchettes experte (unites /jour) : transJour ≈ 1/j (ancre Leicester),
  defenseBaseJour = 0,1/j (fourchette 0,005–3/j, ancre Munz alpha=0,005/j), R0eq comparables ≈ 9–10 entre
  les deux presets (comparaison a R0 egal ; conditions initiales differentes par canon : 100 % infectes vs 1).
- Mineurs : seed TWD = 1 corps (harmonise patient zero), mortalite infectee 28DL ramenee au fond,
  curseur defense aligne sur le cap 3/j, R0eq documente « a S/N≈1, hors facteurs locaux (foyer/deni) ».
- Cibles R0 etablies pour la carte de phase : COVID-19 R0=2,2 (Li et al. NEJM 2020), rougeole 12–18 (CDC),
  Munz SZR ≈ 2. Reste en v2 : seuils de coupure sur prevalence ACTIVE locale (I+Z)/N 1–10 % (pratique
  etablie ; les seuils cumulés globaux 10/20/35 % declenchent tard), capacites sourcees (HCM 2200 veh/h/voie),
  transmission densite-dependante, services latence + chaine de dependances, sensibilites, scenario cure.

## Changelog v1.3 (après verdict final expert du 2026-12-30 : v1.2 validée pour la 3D, partage sous 3 conditions)
- Bouton « Grille sensibilité (vitesse x défense) » dans index.html : grille TWD 3 vitesses (3,6/7,2/14,4 km/h)
  x 4 défenses (0,05/0,1/0,3/3 par j) avec J effondrement + R0 à t0 — reproduit la grille de l ex expert
  (0,1/j : J24,7/11,5/5,8 ; 3/j : contenu partout). Sert à publier des FOURCHETTES pour le post X.
- R0éq documenté comme borne supérieure (ignore part cerveau détruit, zombies réduits, facteur foyer/déni).
- Écart J5,8 vs 6,5 résolu : le 6,5 datait d un code antérieur aux correctifs ; code actuel = J5,8 (conforme expert).
- Conditions de partage (expert) : (1) publier des fourchettes pas des points uniques ; (2) pas d affirmation
  sur « l instant d effondrement » tant que le modèle de services est arbitraire (OK si le post ne parle que
  de dynamique infectieuse) ; (3) étiqueter les paramètres spéculatifs dans le post et l UI.
- Règle de comparaison : ne pas comparer les presets entre eux (conditions initiales différentes) ; le
  slow/fast propre est INTRA-preset (TWD 3,6→14,4 km/h = J24,7→J5,8, soit ÷~4 pour ×4 de vitesse) ;
  « contact ∝ vitesse » = hypothèse de modelling. Conclusion soutenue : tant que R0éq>1 l effondrement
  finit par arriver — les zombies lents submergent plus lentement ; c est la défense qui fixe R0=1 (Munz 2009).

## Changelog v1.4 (demandes gauthier du 31/12)
- UI completement en anglais (labels, stats, detail final, grille) ; panneau de controles a DROITE ;
  responsive mobile (media query 900px, viewport meta, canvas scalable) — reponse a « comment faire pour le mobile ».
- Reset corrige : reinitialise la situation ET tous les filtres/options aux valeurs par defaut.
- Nouveau slider « Zombie speed (km/h) » (1-30) + slider playback renomme avec valeur affichee (sim-days/s).
- Infobulles (title) sur : mode virus, R0eq/stats, defense, quarantaine, delai, vitesse zombie, reset, grille.
- Toggle « Virus mode » : Dormant (tous infectes, transformation a la mort) vs Bite-only (patient zero) —
  reconstruit la simulation car les conditions initiales different.
- Nouveau zone « Village A/B » (pop 800 provisoire, or) reliee par route a chaque banlieue (capacite 600/j).
- Services publics = unites propres par zone sur la carte (hospital/clinic/medical practice/rescue post,
  power plant/substation/relay, water tower, fire station) avec etat 0..1 et unites restantes ; pastilles
  colorees sur la carte (vert/orange/rouge) ; critere d effondrement desormais : >60 % neutralises ET
  >50 % des UNITES de services HS (au lieu de pop en zones HS) ; detail final liste les services par zone.
- Label clarify : « pop in HS zones » = population dans les zones Hors Service (out of service).
- README.md anglais ajoute (run, controles, modele, notes d honnetete, references) pour le repo GitHub.
- « Pas tres organique » note : causes probables = transmission frequence-dependante + flux symetriques ;
  la v2 densite-dependante + seuils locaux rendra la propagation plus organique (pas implemente ici).

## Changelog v1.5 (choix gauthier via carte du 31/12)
- Pays B : City B tres dense — population 200 000 (au lieu de 60 000), services mis a l echelle
  automatiquement (Hospital 8000 unites, etc.). Valeur provisoire, modifiable.
- Publication approuvee par carte : repo GitHub PUBLIC (index.html, sim.js, README.md) + deploiement
  du site sur zombie.poulethq.com via Web Builder (DNS CNAME eventuellement a faire par gauthier
  chez son registrar).
