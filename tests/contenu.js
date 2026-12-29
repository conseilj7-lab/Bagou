/* Contrôle du contenu et de l'affichage : 13 langues, 50 leçons chacune, 145 séries de mots dans 4 langues, plusieurs largeurs d'écran.
   Lancer : BAGOU_CODE=xxxx node tests/contenu.js [rapide] */
const T = require('./outils.js'), J = require('./joueur.js');
let ok = 0; const ko = []; const v = (n, c, d) => { if (c) { ok++; } else { ko.push(n + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 700) : '')); console.log('  ✗ ' + n + ' ' + (d !== undefined ? JSON.stringify(d).slice(0, 700) : '')); } };
const rapide = process.argv.includes('rapide');
const preparer = (p, lg, o) => p.evaluate(([lg, o]) => {
  const j = numJour(); E = etatNeuf(); E.profil.nom = 'Camille'; E.pret = true; E.langue = lg; E.langues[lg] = langueNeuve(); E.conseils = { install: 1, code: 1 }; Object.assign(E.reglages, o || {});
  for (let n = 1; n <= 11; n++) { T().lecons[n] = { f: Date.now(), n: 1, s: 90 }; cours().lecons[n].items.forEach((i, x) => { T().mots[i.k] = { n: 1 + (x % 6), du: j - 1, ok: 1, ko: x % 2 }; }); } E.jours[cleJour()] = { s: 900, l: 2, r: 1, a: 0, ok: 20, ko: 2 }; sauver(); location.hash = '#/apprendre'; peindre();
}, [lg, o]);

/* A. Chaque exercice généré est faisable, sans réponse en double */
const controle = (lg, tours) => {
  const D = langue(lg), pb = [], c = lg, u = l => new Set(l).size === l.length, dit = (n, m, x) => { if (pb.length < 40) pb.push('L' + n + ' ' + m + ' ' + JSON.stringify(x).slice(0, 160)); }; let nb = 0;
  if (Object.keys(D.lecons).length !== 50 || D.notes.length !== 12 || D.scenes.length !== 6 || D.histoires.length !== 3 || D.episodes.length !== 3 || D.culture.length !== 4) dit(0, 'contenu incomplet', [Object.keys(D.lecons).length, D.notes.length, D.scenes.length]);
  const unites = []; for (let n = 1; n <= 50; n++) unites.push(n); Object.keys(D.series).forEach(n => unites.push(+n));
  for (const n of unites) {
    const L = unite(D, n); if (n <= 50 && !phraseCle(c, n).t) dit(n, 'phrase clé absente', '');
    if (n > 50) { const m = L.items.filter(i => !i.phrase), p = L.items.filter(i => i.phrase); if (m.length < 18 || p.length !== 2) dit(n, 'série incomplète', [m.length, p.length]); if (!u(m.map(i => normer(i.fr, 'fr')))) dit(n, 'même français deux fois', ''); p.forEach(i => { if (!ordonnable(i) && !trouable(i)) dit(n, 'phrase sans exercice', i.t); }); }
    L.items.forEach(i => {
      if (!i.t || !i.fr || /[{}|~]|undefined/.test(i.t + i.fr + i.alt.join())) dit(n, 'texte suspect', i);
      [i.t].concat(i.alt).forEach(a => { const r = verifierEcrit(a, [i.t].concat(i.alt), c); if (!r.ok || !r.juste) dit(n, 'réponse exacte refusée', [a, r]); if (!verifierEcrit(plier(normer(a, c)), [i.t].concat(i.alt), c).ok) dit(n, 'réponse sans accent refusée', a); const o = comparerOral(a, a.toLowerCase().replace(/[.!?¿¡,]/g, ''), c); if (o.score < .999) dit(n, 'oral exact mal noté', [a, o.score]); });
      if (verifierEcrit('zzzz', [i.t], c).ok) dit(n, 'réponse absurde acceptée', i.t);
    });
    const plans = () => n <= 50 ? planLecon(n) : [].concat(...etatSerie(n, c).parts.map(planSerie));
    for (let q = 0; q < (n > 50 ? Math.ceil(tours / 2) : tours); q++) for (const x of plans()) {
      nb++; const it = x.k && motDe(x.k);
      if (x.t === 'qcm') { const ch = x.choix.map(k => motDe(k)); if (!x.choix.includes(x.k) || x.choix.length < 3) dit(n, 'qcm sans assez de choix', x); if (!u(ch.map(y => x.sens === 'image' ? y.em : normer(x.sens === 'fr' ? y.fr : y.t, x.sens === 'fr' ? 'fr' : c)))) dit(n, 'qcm avec doublon', ch.map(y => y.t + '=' + y.fr)); ch.forEach(y => { if (y.k !== x.k && [it.t].concat(it.alt).some(a => normer(a, c) === normer(y.t, c))) dit(n, 'mauvaise réponse pourtant juste', [it.t, y.t]); if (y.k !== x.k && normer(y.fr, 'fr') === normer(it.fr, 'fr')) dit(n, 'même traduction', [it.fr, y.fr]); }); }
      if (x.t === 'lettres') { const l = x.tuiles.slice(); [...motNu(it, c).mot].forEach(z => { const i = l.indexOf(z); if (i < 0) dit(n, 'lettre manquante', x); else l.splice(i, 1); }); }
      if (x.t === 'ordre') { const l = x.tuiles.slice(), b = jetons(it.t).map(nettoie); b.forEach(z => { const i = l.indexOf(z); if (i < 0) dit(n, 'mot manquant', [it.t, x.tuiles]); else l.splice(i, 1); }); if (normer(b.join(' '), c) !== normer(it.t, c)) dit(n, 'ordre invérifiable', [it.t, b.join(' ')]); }
      if (x.t === 'trou') { if (!x.choix.includes(x.bon) || x.choix.length !== 3 || !u(x.choix.map(z => normer(z, c)))) dit(n, 'trou mal construit', x); if (!jetons(it.t)[x.i].includes(x.bon)) dit(n, 'trou mal placé', [it.t, x.bon]); }
      if (x.t === 'dial') { if (!x.trous.length) dit(n, 'dialogue sans trou', ''); x.trous.forEach(z => { if (!jetons(D.lecons[n].dial[z.li].t)[z.i].includes(z.bon) || z.choix.length !== 3 || !u(z.choix.map(y => normer(y, c)))) dit(n, 'trou de dialogue', z); }); }
      if (x.t === 'paires' && x.ks.length < 4) dit(n, 'trop peu de paires', x);
    }
  }
  D.scenes.forEach((s, i) => { if (s.tours.length !== 5 || !s.fin) dit(0, 'scène', i); s.tours.forEach(t => { t.r.forEach(r => { if (!comprendre([r.t], s, t).ok) dit(0, 'réponse modèle non comprise', [i, r.t]); }); if (comprendre(['zzz qqq'], s, t).ok && !/prénom|viens|loisir|qualit/.test(t.but)) dit(0, 'charabia compris', [i, t.but]); }); });
  D.histoires.forEach((h, i) => { if (h.phrases.length !== 8 || h.phrases.some(p => !p.t || !p.fr)) dit(0, 'histoire', i); });
  for (let k = 0; k < 6; k++) for (let n = 1; n <= 5; n++) planTest(n).forEach(x => { if (x.t === 'qcm' && !u(x.choix)) dit(0, 'test', x); });
  if (aDesSeries(c)) { if (motsDe(c).size < 3000) dit(0, 'moins de 3 000 mots', motsDe(c).size); if (Object.keys(D.series).length !== Object.keys(SM.series).length || !u(ORDRE_SERIES) || ORDRE_SERIES.length !== Object.keys(SM.series).length) dit(0, 'séries ou ordre incomplets', ''); }
  return { pb, nb, items: Object.keys(D.index).length, mots: motsDe(c).size };
};

/* C. Rien ne déborde, rien d'illisible ni de trop petit à toucher */
const mesurer = () => {
  const W = document.documentElement.clientWidth, P = []; const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  if (document.scrollingElement.scrollWidth > W + 1) P.push('page trop large ' + document.scrollingElement.scrollWidth);
  const z = !document.querySelector('#seance').hidden ? document.querySelector('#seance') : document.querySelector('#cadre');
  z.querySelectorAll('button,a,p,h1,h2,span,li,input').forEach(e => { if (!vis(e) || e.closest('.filtres') || e.closest('#maj')) return; const r = e.getBoundingClientRect(); if (r.right > W + 1.5 || r.left < -1.5) P.push('déborde : ' + e.tagName + '.' + e.className + ' « ' + e.textContent.slice(0, 40) + ' » ' + Math.round(r.left) + '-' + Math.round(r.right)); if (/^(BUTTON|A)$/.test(e.tagName) && !e.closest('.clavier-ru') && !e.closest('.bulle') && r.height < 39) P.push('trop petit : ' + e.className + ' ' + (e.dataset.a || '') + ' ' + Math.round(r.height)); if (/^(BUTTON)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 2) P.push('texte coupé : ' + e.className + ' « ' + e.textContent.slice(0, 40) + ' »'); });
  const t = z.innerText; const m = t.match(/undefined|NaN|\[object|\{L\}|null/); if (m) P.push('texte anormal : ' + m[0] + ' ' + t.slice(Math.max(0, m.index - 30), m.index + 30)); const q = t.match(/.{0,20}\w'\w.{0,20}/); if (q) P.push('apostrophe droite : ' + q[0]);
  return [...new Set(P)].slice(0, 12);
};

(async () => {
  const s = await T.servir(), nav = await T.chromium.launch({ args: ['--no-sandbox'] }), codes = ['en', 'es', 'it', 'de', 'pt', 'nl', 'sv', 'no', 'da', 'pl', 'ru', 'tr', 'id'];
  const { page, ctx } = await T.ouvrir(nav, s.url); await T.taperCode(page);
  console.log('A. Exercices générés'); for (const lg of codes) { await preparer(page, lg); const r = await page.evaluate(([f, lg, n]) => new Function('return (' + f + ')')()(lg, n), [controle.toString(), lg, rapide ? 2 : 8]); v(lg + ' : exercices valides', r.pb.length === 0, r.pb); console.log('  ' + lg + ' : ' + r.items + ' entrées, ' + r.mots + ' mots différents, ' + r.nb + ' exercices contrôlés, ' + r.pb.length + ' défaut(s)'); }
  v('pas d\'erreur (A)', page.erreurs.length === 0, page.erreurs); await ctx.close();

  console.log('B. Leçons jouées dans chaque langue'); const file = codes.slice(), lecons = rapide ? [16, 50] : [5, 16, 27, 38, 42, 50];
  await Promise.all([0, 1, 2, 3].map(async () => { while (file.length) { const lg = file.shift(), o = await T.ouvrir(nav, s.url), p = o.page; await T.taperCode(p); await preparer(p, lg); const res = [];
    for (const n of lecons) { await p.evaluate(n => { window.__dits = []; lancerLecon(n); }, n); let r; try { r = await J.jouer(p, true); } catch (e) { r = { fin: 'bloquée', pct: String(e.message).slice(0, 200) }; } res.push(r.pct); v(lg + ' leçon ' + n + ' : 100 %', r.fin === 'bilan' && r.pct === 100, r.pct); const l = await p.evaluate(() => [...new Set(window.__dits.map(d => d.l))]); v(lg + ' leçon ' + n + ' : bonne voix', l.length === 1 && l[0].slice(0, 2) === { no: 'nb' }[lg] || l[0].slice(0, 2) === lg, l); if (r.fin === 'bilan') await p.click('[data-a=finSeance] >> nth=0'); else break; }
    for (let i = 0; i < 6; i++) { await p.evaluate(i => { location.hash = '#/scene/' + i; }, i); await p.waitForTimeout(60); await p.click('[data-a=convDebut]'); for (let k = 0; k < 5; k++) { await p.waitForTimeout(40); await p.click('[data-a=convIdee] >> nth=' + ((i + k) % 2)); } await p.waitForTimeout(60); v(lg + ' conversation ' + (i + 1), await p.locator('.b-score').count() === 1); }
    v(lg + ' : pas d\'erreur', p.erreurs.length === 0, p.erreurs); console.log('  ' + lg + ' : ' + res.join(' ')); await o.ctx.close(); } }));

  console.log('B2. Séries de mots jouées'); const lots = []; for (const lg of ['en', 'es', 'de', 'pt']) for (const n of (rapide ? [134, 52] : [134, 135, 139, 29, 52, 91, 105, 127, 136])) lots.push([lg, n + 1000]);
  await Promise.all([0, 1, 2, 3].map(async () => { const o = await T.ouvrir(nav, s.url), p = o.page; await T.taperCode(p); while (lots.length) { const [lg, n] = lots.shift(); await preparer(p, lg);
    for (const q of [0, 1]) { await p.evaluate(([n, q]) => { window.__dits = []; lancerSerie(n, q); }, [n, q]); let r; try { r = await J.jouer(p, true); } catch (e) { r = { fin: 'bloquée', pct: String(e.message).slice(0, 300) }; } v(lg + ' série ' + n + ' partie ' + (q + 1) + ' : 100 %', r.fin === 'bilan' && r.pct === 100, r.pct); if (r.fin === 'bilan') await p.click('[data-a=finSeance] >> nth=0'); }
    v(lg + ' série ' + n + ' : tous les mots appris', await p.evaluate(n => etatSerie(n).suite === -1, n)); } v('séries : pas d\'erreur', p.erreurs.length === 0, p.erreurs); await o.ctx.close(); }));

  console.log('C. Affichage'); const routes = ['apprendre', 'reviser', 'mots', 'dico', 'parler', 'scene/2', 'dialogues/3', 'explorer', 'theme/base', 'histoires', 'histoire/2', 'audio', 'episode/1', 'jeux', 'grammaire', 'note/4', 'verbes', 'culture', 'moi', 'badges', 'reglages', 'aide'];
  for (const [w, h, taille, lg, sombre] of [[320, 568, 'm', 'de', false], [375, 667, 'l', 'ru', true], [390, 844, 'm', 'id', false], [430, 932, 'l', 'pl', false], [320, 568, 'l', 'pt', true], [375, 667, 'm', 'en', false]]) {
    const o = await T.ouvrir(nav, s.url, { sombre, contexte: { viewport: { width: w, height: h }, screen: { width: w, height: h } } }), p = o.page; const V = await p.evaluate(mesurer).catch(() => []); v(w + ' px : écran de code', V.length === 0, V); await T.taperCode(p); await preparer(p, lg, { taille }); const mes = async n => { const r = await p.evaluate(mesurer); v(w + ' px ' + lg + ' ' + n, r.length === 0, r); };
    for (const r of routes) { await p.evaluate(r => { location.hash = '#/' + r; }, r); await p.waitForTimeout(70); await mes(r); }
    if (['de', 'pt', 'en'].includes(lg)) { for (const r of ['vocab', 'vocab/cuisine', 'vocab/argent', 'vocab/liaisons', 'vocab/verbes', 'episode/l/1091']) { await p.evaluate(r => { location.hash = '#/' + r; }, r); await p.waitForTimeout(80); await mes(r); }
      for (const n of [1091, 1046, 1127]) { await p.evaluate(n => { location.hash = '#/vocab'; ficheSerie(n); }, n); await p.waitForTimeout(320); const F = await p.evaluate(() => { const W = document.documentElement.clientWidth, P = []; document.querySelectorAll('.f-corps *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1.5 || r.left < -1.5)) P.push(e.tagName + ' ' + e.textContent.slice(0, 40)); }); return P.slice(0, 5); }); v(w + ' px ' + lg + ' fiche ' + n, F.length === 0, F); await p.evaluate(() => fermerFeuille()); await p.waitForTimeout(280); }
      const vs = new Set(); for (const n of [1091, 1046, 1127]) for (const q of [0, 1]) { await p.evaluate(([n, q]) => lancerSerie(n, q), [n, q]); await J.jouer(p, x => x.x.t !== 'ecrire' || x.x.rev, async x => { const k = n + x.x.t + (x.x.sens || ''); if (vs.has(k)) return; vs.add(k); await mes('série ' + k); }).catch(e => v(w + ' px série ' + n, false, e.message.slice(0, 200))); await p.waitForTimeout(80); await mes('bilan ' + n); await p.click('[data-a=finSeance] >> nth=0'); } }
    if (lg === 'ru') { await p.evaluate(() => { location.hash = '#/alphabet'; }); await p.waitForTimeout(70); await mes('alphabet'); }
    for (const g of ['paires', 'vraifaux', 'lettres', 'pluie', 'oreille']) { await p.evaluate(g => { location.hash = '#/jeu/' + g; }, g); await p.waitForTimeout(90); await mes('jeu ' + g); }
    const vus = new Set(); for (const n of [3, 8, 34, 42]) { await p.evaluate(n => lancerLecon(n), n); await J.jouer(p, x => !(x.x.t === 'trou' || x.x.t === 'ecrire') || x.x.rev, async x => { const k = x.x.t + (x.x.sens || ''); if (vus.has(k + n)) return; vus.add(k + n); await mes('leçon ' + n + ' ' + k); }).catch(e => v(w + ' px leçon ' + n, false, e.message.slice(0, 200))); await p.waitForTimeout(80); await mes('bilan ' + n); await p.click('[data-a=finSeance] >> nth=0'); }
    v(w + ' px : pas d\'erreur', p.erreurs.length === 0, p.erreurs); console.log('  ' + w + ' px, ' + lg + ' : ' + (routes.length + vus.size) + ' écrans mesurés'); await o.ctx.close();
  }
  await nav.close(); s.fermer(); console.log('\n' + ok + ' vérifications réussies, ' + ko.length + ' échouées'); process.exit(ko.length ? 1 : 0);
})().catch(e => { console.error('ARRÊT', e.message.slice(0, 1200)); process.exit(2); });
