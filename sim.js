/* sim.js — Propagation zombie sur graphe de zones (2 pays jumeaux).
   Modèle compartimental par zone (type SIZR, cf. Munz et al. 2009) + migrations sur liens.
   Statuts des paramètres : voir SPEC.md (établi / spéculatif / provisoire). */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ZombieSim = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Public service units per zone (requested by gauthier): own units (healthcare workers, energy,
  // water, rescue), state 0..1, out of service (HS) if < 0.3. PROVISIONAL units, to calibrate.
  function servicesPour(type, pop) {
    const f = Math.max(1, Math.round(pop / 1000));
    switch (type) {
      case 'ville': return [
        { type: 'healthcare', nom: 'Hospital', unites: 40 * f, etat: 1 },
        { type: 'energy', nom: 'Power plant', unites: 8 * f, etat: 1 },
        { type: 'water', nom: 'Water tower', unites: 3 * f, etat: 1 },
        { type: 'rescue', nom: 'Fire station', unites: 6 * f, etat: 1 },
      ];
      case 'banlieue': return [
        { type: 'healthcare', nom: 'Clinic', unites: 8 * f, etat: 1 },
        { type: 'energy', nom: 'Power substation', unites: 2 * f, etat: 1 },
        { type: 'water', nom: 'Water tower', unites: 1 * f, etat: 1 },
      ];
      case 'campagne': case 'village': return [
        { type: 'healthcare', nom: 'Medical practice', unites: Math.max(2, 1 * f), etat: 1 },
        { type: 'energy', nom: 'Power substation', unites: Math.max(1, Math.round(0.5 * f)), etat: 1 },
      ];
      default: return [
        { type: 'healthcare', nom: 'Rescue post', unites: Math.max(1, Math.round(0.2 * f)), etat: 1 },
        { type: 'energy', nom: 'Power relay', unites: 1, etat: 1 },
      ];
    }
  }

  // Populations provisoires acceptées par gauthier (à corriger). x,y = position relative dans l'île,
  // relief = hauteur (préparation 3D). Noms en anglais (UI anglaise demandée).
  const ZONES_DEFAUT = [
    { id: 'VA', pays: 'A', nom: 'City A', type: 'ville', pop: 60000, couleur: '#111111', x: 0.30, y: 0.62, relief: 20, services: servicesPour('ville', 60000) },
    { id: 'BA', pays: 'A', nom: 'Suburb A', type: 'banlieue', pop: 25000, couleur: '#808080', x: 0.20, y: 0.42, relief: 30, services: servicesPour('banlieue', 25000) },
    { id: 'VLA', pays: 'A', nom: 'Village A', type: 'village', pop: 800, couleur: '#ffd700', x: 0.08, y: 0.28, relief: 40, services: servicesPour('village', 800) },
    { id: 'FA', pays: 'A', nom: 'European forest A', type: 'foret', pop: 300, couleur: '#2e8b57', x: 0.62, y: 0.22, relief: 60, services: servicesPour('foret', 300) },
    { id: 'MA', pays: 'A', nom: 'Mountain A', type: 'montagne', pop: 1000, couleur: '#cd853f', x: 0.42, y: 0.42, relief: 900, services: servicesPour('montagne', 1000) },
    { id: 'CA', pays: 'A', nom: 'Countryside town A', type: 'campagne', pop: 5000, couleur: '#ffb6c1', x: 0.55, y: 0.55, relief: 200, services: servicesPour('campagne', 5000) },
    { id: 'IA', pays: 'A', nom: 'Small island A (equatorial forest)', type: 'ile', pop: 2000, couleur: '#006400', x: 0.08, y: 0.88, relief: 10, services: servicesPour('ile', 2000) },
    { id: 'VB', pays: 'B', nom: 'City B (very dense)', type: 'ville', pop: 200000, couleur: '#111111', x: 0.30, y: 0.62, relief: 20, services: servicesPour('ville', 200000) },
    { id: 'BB', pays: 'B', nom: 'Suburb B (denial zone)', type: 'banlieue', pop: 25000, couleur: '#808080', x: 0.20, y: 0.42, relief: 30, deni: true, services: servicesPour('banlieue', 25000) },
    { id: 'VLB', pays: 'B', nom: 'Village B', type: 'village', pop: 800, couleur: '#ffd700', x: 0.08, y: 0.28, relief: 40, services: servicesPour('village', 800) },
    { id: 'FB', pays: 'B', nom: 'European forest B', type: 'foret', pop: 300, couleur: '#2e8b57', x: 0.62, y: 0.22, relief: 60, services: servicesPour('foret', 300) },
    { id: 'MB', pays: 'B', nom: 'Mountain B', type: 'montagne', pop: 1000, couleur: '#cd853f', x: 0.42, y: 0.42, relief: 900, services: servicesPour('montagne', 1000) },
    { id: 'CB', pays: 'B', nom: 'Countryside town B', type: 'campagne', pop: 5000, couleur: '#ffb6c1', x: 0.55, y: 0.55, relief: 200, services: servicesPour('campagne', 5000) },
    { id: 'IB', pays: 'B', nom: 'Small island B (equatorial forest)', type: 'ile', pop: 2000, couleur: '#006400', x: 0.08, y: 0.88, relief: 10, services: servicesPour('ile', 2000) },
  ];

  // Graphe validé par gauthier (« RAS ») + villages reliés aux banlieues (demande 31/12).
  // capaciteJour = passagers/jour (provisoire).
  const LIENS_DEFAUT = [
    { a: 'VA', b: 'BA', type: 'route', capaciteJour: 8000 },
    { a: 'BA', b: 'VLA', type: 'route', capaciteJour: 600 },
    { a: 'BA', b: 'FA', type: 'route', capaciteJour: 400 },
    { a: 'BA', b: 'MA', type: 'route', capaciteJour: 1500 },
    { a: 'MA', b: 'CA', type: 'route', capaciteJour: 1500 },
    { a: 'VA', b: 'CA', type: 'autoroute', capaciteJour: 20000 },
    { a: 'VA', b: 'IA', type: 'bateau', capaciteJour: 300, frequenceJour: 3 },
    { a: 'VB', b: 'BB', type: 'route', capaciteJour: 8000 },
    { a: 'BB', b: 'VLB', type: 'route', capaciteJour: 600 },
    { a: 'BB', b: 'FB', type: 'route', capaciteJour: 400 },
    { a: 'BB', b: 'MB', type: 'route', capaciteJour: 1500 },
    { a: 'MB', b: 'CB', type: 'route', capaciteJour: 1500 },
    { a: 'VB', b: 'CB', type: 'autoroute', capaciteJour: 20000 },
    { a: 'VB', b: 'IB', type: 'bateau', capaciteJour: 300, frequenceJour: 3 },
    { a: 'VA', b: 'VB', type: 'avion', capaciteJour: 180, frequenceJour: 2 },
  ];

  const PRESETS = {
    twd: {
      nom: 'Walking Dead (TWD)',
      mode: 'twd',                 // tout le monde infecté dès t0, transformation à la mort
      patientZero: 'VA',
      delaiTransformationH: 1,     // défaut utilisateur : 1 h (délai post-mortem en mode TWD)
      vitesseZombieKmh: 3.6,       // lent — borne arXiv:2412.05444 (1 m/s) [spéculatif fiction]
      betaJour: 0.05,              // par jour (fourchette experte 0,01–1/j ; ancre Munz β=0,0095/j)
      attaqueJour: 0.05,           // par jour (provisoire)
      attaqueLetaleJour: 0.8,      // morsure létale / jour (fourchette 0,01–1/j) — moteur TWD
      transmissionMorsure: 1.0,    // quasi 100 % dans les fictions [spéculatif]
      mortaliteInfecteJour: 0.000022, // mortality de fond (≈ 0,8 %/an, ONU WPP 2024)
      partCerveauDetruit: 0.30,    // part des morts éliminés d'office (provisoire)
      partDecesFragiles: 0.25,     // âgés/nourrissons/blessés graves → zombie réduit (provisoire)
      performanceReduite: 0.4,     // zombie réduit : efficacité x 0,4 (provisoire)
      defenseBaseJour: 0.1,        // neutralisation / jour (fourchette 0,005–3/j ; ancre Munz α=0,005/j)
      attachementFoyer: 0.5,       // neutralisation réduite dans les foyers (provisoire)
      apprentissageJour: 0.03,     // apprentissage (provisoire)
      erranceZombieJour: 0.05,     // errance des zombies sur routes / jour (spéculatif)
      fuiteJour: 0.3,              // fuite des sains hors zones contaminées / jour (provisoire)
    },
    '28dl': {
      nom: '28 Days Later',
      mode: 'morsure',             // patient zéro, transformation en vivant
      patientZero: 'VA',
      delaiTransformationH: 0.25,  // écart canon assumé (canon film : 10-20 s) [spéculatif fiction]
      vitesseZombieKmh: 14.4,      // rapide — borne arXiv:2412.05444 (4 m/s)
      betaJour: 0.15,              // par jour (×facteurVitesse 4 → transJour ≈ 1/j, ancre Leicester)
      attaqueJour: 0.1,            // par jour (provisoire)
      attaqueLetaleJour: 0,        // non utilisé en mode morsure (l'infection est le mécanisme)
      transmissionMorsure: 1.0,
      mortaliteInfecteJour: 0.000022, // ramenée au fond (canon : transformation en 10-20 s, pas une mortalité)
      partCerveauDetruit: 0.30,
      partDecesFragiles: 0.25,
      performanceReduite: 0.4,
      defenseBaseJour: 0.1,        // R0éq comparable au preset TWD (~9–10) pour comparaison à R0 égal
      attachementFoyer: 0.5,
      apprentissageJour: 0.03,
      erranceZombieJour: 0.05,
      fuiteJour: 0.3,
    },
  };

  const PARAM_DEFAUT = {
    seuilCoupureAvion: 0.10,    // neutralisés globaux → coupe les avions (provisoire ; seuils locaux en v2)
    seuilCoupureBateau: 0.20,   // → coupe les bateaux (provisoire)
    seuilCoupureRoute: 0.35,    // → coupe les routes/autoroutes (provisoire)
    seuilEffondrementPop: 0.60, // > 60 % neutralisés (verrouillé ; sensibilité 40/60/80 % en v2)
    seuilServicesHSPop: 0.50,   // services HS globaux si > 50 % de la pop en zones HS (provisoire)
    serviceHSLevel: 0.30,       // zone HS si serviceLevel < 0,30 (provisoire)
    mortaliteFondJour: 0.000022, // ≈ 0,8 %/an (ONU WPP 2024, taux brut mondial)
    seedInitialFrac: 0.00002,  // TWD : 1er mort en transformation (harmonisé avec patient zéro = 1)
    dureeMaxJours: 60,
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function totalZone(z) { return z.S + z.I + z.P + z.Zstd + z.Zred + z.D + z.E; }
  function neutralisesZone(z) { return z.P + z.Zstd + z.Zred + z.D + z.E; }

  function partNeutraliseeGlobale(sim) {
    let n = 0, t = 0;
    for (const z of sim.zones) { n += neutralisesZone(z); t += z.pop; }
    return t ? n / t : 0;
  }
  function partInfecteeGlobale(sim) { // infectés au sens large (incubation comprise), pour info
    let n = 0, t = 0;
    for (const z of sim.zones) { n += z.I + neutralisesZone(z); t += z.pop; }
    return t ? n / t : 0;
  }
  function partPopServicesHS(sim) {
    let hs = 0, t = 0;
    for (const z of sim.zones) {
      const tot = totalZone(z) || z.pop;
      t += tot;
      if (z.serviceLevel < sim.params.serviceHSLevel) hs += tot;
    }
    return t ? hs / t : 0;
  }
  function partServicesHS(sim) {
    let hs = 0, total = 0;
    for (const z of sim.zones) for (const svc of z.services) {
      total += svc.unites;
      if (svc.etat < sim.params.serviceHSLevel) hs += svc.unites;
    }
    return { unitesHS: hs, unitesTotal: total, part: total ? hs / total : 0 };
  }
  function estEffondre(sim) {
    return partNeutraliseeGlobale(sim) > sim.params.seuilEffondrementPop &&
           partServicesHS(sim).part > sim.params.seuilServicesHSPop;
  }

  function createSim(presetKey, overrides) {
    const preset = clone(PRESETS[presetKey] || PRESETS.twd);
    Object.assign(preset, (overrides && overrides.preset) || {});
    const params = Object.assign(clone(PARAM_DEFAUT), (overrides && overrides.params) || {});
    const zones = clone(ZONES_DEFAUT).map(z => Object.assign(z, {
      S: 0, I: 0, P: 0, Zstd: 0, Zred: 0, E: 0, D: 0, serviceLevel: 1,
    }));
    const byId = {};
    zones.forEach(z => { byId[z.id] = z; });
    if (preset.mode === 'twd') {
      // tous infectés dès t0 + premiers morts en transformation DANS CHAQUE zone
      // (canon TWD : l'épidémie est déjà mondiale au début de la série — sinon les zombies
      // restent piégés dans la zone seedée, l'errance allant vers les centres peuplés)
      zones.forEach(z => {
        z.I = z.pop;
        const n0 = Math.max(1, Math.round(z.pop * params.seedInitialFrac));
        z.I -= n0; z.P += n0;
      });
    } else {
      zones.forEach(z => { z.S = z.pop; });
      const z0 = byId[preset.patientZero || 'VA'];
      const n0 = 1; // patient zéro = 1 individu (déterministe : pas d'extinction stochastique)
      z0.I = n0; z0.S -= n0;
    }
    const liens = clone(LIENS_DEFAUT).map(l => Object.assign(l, { coupe: false, prochainDepartH: 0 }));
    return {
      presetKey, preset, params, zones, byId, liens,
      tH: 0, effondrementH: null,
      autoQuarantaine: true,
      coupe: { avion: false, bateau: false, route: false },
      manuel: { avion: false, bateau: false, route: false },
    };
  }

  function deplacer(from, to, pax) {
    const dispo = from.S + from.I; // seuls les sains et infectés voyagent
    if (dispo <= 0 || pax <= 0) return;
    const part = Math.min(0.5, pax / dispo); // garde-fou : max 50 % des mobiles par pas
    const s = from.S * part, i = from.I * part;
    from.S -= s; from.I -= i;
    to.S += s; to.I += i;
    from.pop -= (s + i); to.pop += (s + i); // la population présente suit les voyageurs
  }

  function deplacerZombies(from, to, frac) {
    const z = from.Zstd + from.Zred;
    if (z <= 0 || frac <= 0) return;
    const f = Math.min(0.5, frac);
    const zs = from.Zstd * f, zr = from.Zred * f;
    from.Zstd -= zs; from.Zred -= zr;
    to.Zstd += zs; to.Zred += zr;
    from.pop -= (zs + zr); to.pop += (zs + zr);
  }

  function deplacerS(from, to, frac) {
    if (from.S <= 0 || frac <= 0) return;
    const f = Math.min(0.5, frac);
    const s = from.S * f;
    from.S -= s; to.S += s;
    from.pop -= s; to.pop += s;
  }

  function step(sim, dtH) {
    if (sim.effondrementH !== null) return;
    const p = sim.preset, pa = sim.params;
    sim.tH += dtH;
    const tJ = sim.tH / 24;
    const fv = sim.preset.vitesseZombieKmh / 3.6; // facteurVitesse unique (step ET diagnostic)

    // Quarantaine automatique — ordre verrouillé : avions → bateaux → routes
    const c = partNeutraliseeGlobale(sim);
    const hsGlobal = partServicesHS(sim).part > pa.seuilServicesHSPop;
    if (sim.autoQuarantaine) {
      if (!sim.coupe.avion && (c > pa.seuilCoupureAvion || hsGlobal)) sim.coupe.avion = true;
      if (!sim.coupe.bateau && (c > pa.seuilCoupureBateau || hsGlobal)) sim.coupe.bateau = true;
      if (!sim.coupe.route && (c > pa.seuilCoupureRoute || hsGlobal)) sim.coupe.route = true;
    }
    if (sim.manuel.avion) sim.coupe.avion = true;
    if (sim.manuel.bateau) sim.coupe.bateau = true;
    if (sim.manuel.route) sim.coupe.route = true;
    for (const l of sim.liens) {
      l.coupe = (l.type === 'avion' && sim.coupe.avion) ||
                (l.type === 'bateau' && sim.coupe.bateau) ||
                ((l.type === 'route' || l.type === 'autoroute') && sim.coupe.route);
    }

    const cerveauDetruit = p.partCerveauDetruit; // v1.2.1 : paramètre fixe — l'apprentissage agit sur la défense et la mortalité, pas sur ce partage (sinon il étrangle la production de zombies)
    const defenseJour = Math.min(3, p.defenseBaseJour * (1 + p.apprentissageJour * tJ)); // borné (fourchette experte 0,01–3/j)

    for (const z of sim.zones) {
      const N = totalZone(z);
      if (N <= 0) continue;
      const Zeff = z.Zstd + p.performanceReduite * z.Zred;
      // unités : tous les taux en par JOUR → par heure (dtH en heures) ; fv = facteurVitesse unique
      const betaH = (p.betaJour / 24) * fv;
      const attaqueH = (p.attaqueJour / 24) * fv;

      // 1) transmissions intra-zone (contacts + morsures)
      const tauxH = (betaH + attaqueH * p.transmissionMorsure) * Zeff / N;
      const nouvelles = Math.min(z.S, z.S * tauxH * dtH);
      z.S -= nouvelles; z.I += nouvelles;

      // 2) incubation → transformation en vivant (mode morsure)
      if (p.mode === 'morsure' && p.delaiTransformationH > 0) {
        const turn = Math.min(z.I, z.I * (1 - Math.exp(-dtH / p.delaiTransformationH)));
        z.I -= turn;
        z.Zstd += turn * (1 - p.partDecesFragiles);
        z.Zred += turn * p.partDecesFragiles;
      }

      // 3) mortalité (taux en par jour → par heure)
      const mS = Math.min(z.S, z.S * (pa.mortaliteFondJour / 24) * dtH);
      z.S -= mS; z.D += mS;
      const mI = Math.min(z.I, z.I * (p.mortaliteInfecteJour / 24) * dtH * Math.max(0.05, 1 - p.apprentissageJour * tJ));
      z.I -= mI;
      const mIE = mI * cerveauDetruit; // éliminés d'office (cerveau détruit)
      z.E += mIE;
      if (p.mode === 'twd') z.P += (mI - mIE); else z.D += (mI - mIE);

      // 3b) mortalité par contact zombie (morsure létale) — mode twd : moteur de l'épidémie
      // (canon TWD : on se transforme à sa mort, quelle qu'en soit la cause ; les zombies tuent)
      if (p.mode === 'twd' && p.attaqueLetaleJour > 0) {
        const si = z.S + z.I;
        const mortsContact = Math.min(si, si * (p.attaqueLetaleJour / 24) * fv * Zeff / N * dtH);
        if (si > 0 && mortsContact > 0) {
          const mCI = mortsContact * (z.I / si);
          const mCS = mortsContact - mCI;
          z.S -= mCS; z.I -= mCI;
          const mCE = mortsContact * cerveauDetruit;
          z.E += mCE;
          z.P += mortsContact - mCE; // morts infectés → en transformation
        }
      }

      // 4) transformation des corps (mode twd)
      if (p.mode === 'twd' && p.delaiTransformationH > 0) {
        const conv = Math.min(z.P, z.P * (1 - Math.exp(-dtH / p.delaiTransformationH)));
        z.P -= conv;
        z.Zstd += conv * (1 - p.partDecesFragiles);
        z.Zred += conv * p.partDecesFragiles;
      }

      // 5) neutralisation (défense humaine ; foyers : réduite ; zone déni : quasi nulle)
      const facteur = z.deni ? 0.1 : (1 - p.attachementFoyer * 0.5);
      const zTot = z.Zstd + z.Zred;
      const neuZ = Math.min(zTot, zTot * defenseJour * facteur * dtH / 24);
      if (zTot > 0) {
        const partStd = z.Zstd / zTot;
        z.Zstd -= neuZ * partStd; z.Zred -= neuZ * (1 - partStd);
      }
      z.E += neuZ; // cerveau détruit (canon)
      // v1.2 : pas d'élimination des infectés VIVANTS par la défense (canon TWD : on ne chasse pas
      // les infectés vivants, ils se transforment à leur mort) — neuI supprimé (divergence R0/dynamique)

      // 6) services essentiels : unités propres par zone (demande gauthier) — dégradation avec la part
      // neutralisée locale, les coupures d'approvisionnement et la perte de travailleurs sains.
      // Latence et chaîne de dépendances (électricité→eau→secours) restent en v2 (review experte).
      const partNeut = neutralisesZone(z) / N;
      const approCoupes = sim.coupe.route && sim.coupe.bateau;
      const partSains = z.S / N;
      z.serviceLevel = Math.max(0, Math.min(1, 1 - partNeut * 1.5 - (approCoupes ? 0.3 : 0)));
      for (const svc of z.services) {
        const mult = svc.type === 'healthcare' ? 1.2 : (svc.type === 'energy' ? (approCoupes ? 1.5 : 1.0) : 0.8);
        const degradation = partNeut * 1.3 * mult + (1 - partSains) * 0.4 + (approCoupes && svc.type !== 'healthcare' ? 0.2 : 0);
        svc.etat = Math.max(0, Math.min(1, svc.etat - degradation * dtH / 24));
      }
    }

    // 7) migrations sur liens
    for (const l of sim.liens) {
      if (l.coupe) continue;
      const A = sim.byId[l.a], B = sim.byId[l.b];
      if (l.type === 'route' || l.type === 'autoroute') {
        const flux = (l.capaciteJour / 24) * dtH / 2; // chaque sens
        deplacer(A, B, flux); deplacer(B, A, flux);
        // errance des zombies sur routes (spéculatif ; canon TWD : les hordes vont vers les centres peuplés)
        const errH = (sim.preset.erranceZombieJour / 24) * fv * dtH;
        if (A.pop >= B.pop) deplacerZombies(B, A, errH); else deplacerZombies(A, B, errH);
        // fuite directionnelle des sains hors des zones contaminées (évacuation — comportement établi, paramètres provisoires)
        const pNA = neutralisesZone(A) / Math.max(1, totalZone(A));
        const pNB = neutralisesZone(B) / Math.max(1, totalZone(B));
        const diff = pNA - pNB;
        if (diff > 0.05) deplacerS(A, B, (sim.preset.fuiteJour / 24) * diff * dtH);
        else if (diff < -0.05) deplacerS(B, A, (sim.preset.fuiteJour / 24) * (-diff) * dtH);
      } else {
        let garde = 0;
        while (sim.tH >= l.prochainDepartH && garde++ < 100) {
          const pax = l.capaciteJour / l.frequenceJour;
          deplacer(A, B, pax); deplacer(B, A, pax);
          l.prochainDepartH += 24 / l.frequenceJour;
        }
      }
    }

    if (estEffondre(sim)) sim.effondrementH = sim.tH;
  }

  function runHeadless(sim, dtH, maxJours) {
    dtH = dtH || 0.25;
    const maxH = (maxJours || sim.params.dureeMaxJours) * 24;
    let garde = 0;
    while (sim.effondrementH === null && sim.tH < maxH && garde++ < 200000) step(sim, dtH);
    return sim;
  }

  function diagnosticR0(sim) {
    const p = sim.preset;
    const tJ = sim.tH / 24;
    const fv = p.vitesseZombieKmh / 3.6;
    let transJour = (p.betaJour + p.attaqueJour * p.transmissionMorsure) * fv;
    if (p.mode === 'twd') transJour += p.attaqueLetaleJour * fv;
    const defenseJour = Math.min(3, p.defenseBaseJour * (1 + p.apprentissageJour * tJ));
    const dureeVieJ = defenseJour > 0 ? 1 / defenseJour : Infinity;
    return { transJour: transJour, defenseJour: defenseJour, dureeVieJ: dureeVieJ, r0: transJour * dureeVieJ };
  }

  function formatDetail(sim) {
    const L = [];
    L.push('Preset: ' + sim.preset.nom + ' | mode: ' + sim.preset.mode +
      ' | transformation delay: ' + sim.preset.delaiTransformationH + ' h' +
      ' | zombie speed: ' + sim.preset.vitesseZombieKmh + ' km/h');
    const r0 = diagnosticR0(sim);
    L.push('R0 equivalent: ' + (isFinite(r0.r0) ? r0.r0.toFixed(1) : 'inf') +
      ' (transmissions/zombie/day ' + r0.transJour.toFixed(2) + ' x zombie lifetime ' +
      (isFinite(r0.dureeVieJ) ? r0.dureeVieJ.toFixed(1) : 'inf') + ' d, defense ' + r0.defenseJour.toFixed(3) +
      '/day) — rates per day; R0eq = UPPER BOUND at S/N≈1 (ignores brain-destroyed share, reduced zombies x' + sim.preset.performanceReduite + ', household/denial factors)');
    L.push('Simulated time: ' + (sim.tH / 24).toFixed(1) + ' d' +
      (sim.effondrementH !== null
        ? ' | COLLAPSE at day ' + (sim.effondrementH / 24).toFixed(1) +
          ' (criterion: > ' + Math.round(sim.params.seuilEffondrementPop * 100) + '% neutralized AND essential services out of service)'
        : ' | no collapse (criterion not met within ' + sim.params.dureeMaxJours + ' d)'));
    const svc = partServicesHS(sim);
    L.push('Neutralized (global): ' + (partNeutraliseeGlobale(sim) * 100).toFixed(1) + '%' +
      ' | infected (broad sense): ' + (partInfecteeGlobale(sim) * 100).toFixed(1) + '%' +
      ' | service units out of service: ' + svc.unitesHS + '/' + svc.unitesTotal + ' (' + (svc.part * 100).toFixed(1) + '%)' +
      ' | pop in HS zones: ' + (partPopServicesHS(sim) * 100).toFixed(1) + '%');
    L.push('Cuts: plane=' + sim.coupe.avion + ' boat=' + sim.coupe.bateau + ' road=' + sim.coupe.route);
    L.push('');
    L.push('Final detail per zone:');
    L.push('zone | healthy | infected | transforming | zombies std | zombies reduced | eliminated | dead | services (state, units left/total)');
    for (const z of sim.zones) {
      const svcTxt = z.services.map(function (s) {
        return s.nom + ' ' + s.etat.toFixed(2) + (s.etat < sim.params.serviceHSLevel ? ' HS' : '') +
          ' (' + Math.round(s.unites * s.etat) + '/' + s.unites + ')';
      }).join(', ');
      L.push([
        z.nom,
        Math.round(z.S), Math.round(z.I), Math.round(z.P),
        Math.round(z.Zstd), Math.round(z.Zred), Math.round(z.E), Math.round(z.D),
        svcTxt,
      ].join(' | '));
    }
    L.push('');
    L.push('Reminder: PROVISIONAL game parameters (beta, mortalities, defense, thresholds, capacities) — speculative, anchored to fiction/literature. Publish ranges, not single numbers. See SPEC.md.');
    return L.join('\n');
  }

  return {
    ZONES_DEFAUT, LIENS_DEFAUT, PRESETS, PARAM_DEFAUT,
    createSim, step, runHeadless, formatDetail, diagnosticR0,
    partNeutraliseeGlobale, partInfecteeGlobale, partPopServicesHS, partServicesHS, estEffondre,
    totalZone, neutralisesZone,
  };
});
