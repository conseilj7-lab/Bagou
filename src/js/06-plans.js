/* ══════════ Composer les séances ══════════ */
/* Mot seul, sans son article, en gardant majuscules et accents */
function motNu(it, c) {
  const a = ARTICLES[c] || [], t = it.t.replace(/[.!?¿¡,:]/g, '').trim();
  const m = t.match(/^(l'|un')(.+)$/i); if (c === 'it' && m) return { art: m[1], mot: m[2] };
  const i = t.indexOf(' '); if (i > 0 && a.includes(t.slice(0, i).toLowerCase())) return { art: t.slice(0, i) + ' ', mot: t.slice(i + 1) };
  return { art: '', mot: t };
}
const epelable = (it, c) => { if (it.phrase) return false; const m = motNu(it, c).mot; return !/[\s'-]/.test(m) && m.length >= 3 && m.length <= 11; };
const jetons = t => t.split(/\s+/).filter(x => /[\p{L}\d]/u.test(x));
const nettoie = x => x.replace(/^[^\p{L}\d']+|[^\p{L}\d']+$/gu, '');
const ordonnable = it => { const n = jetons(it.t).length; return n >= 3 && n <= 9; };
const trouable = it => it.phrase && jetons(it.t).length >= 3 && indicesTrou(it).length > 0;
function indicesTrou(it) { return jetons(it.t).map((x, i) => ({ i, m: nettoie(x) })).filter(x => x.m.length >= 3 && !/^(Lena|Alex|Max|Paris|París|Parigi|Paryżu|Париже|Parijs|merci|M)$/i.test(x.m) && !/^\d+$/.test(x.m)).map(x => x.i); }

/* Où chercher d'autres mots : même leçon ou série, puis voisines, puis plus loin */
function voisins(b) {
  if (b <= 1000) return [[b], [b - 1, b + 1, b - 2, b + 2], [b - 3, b + 3, b - 4, b + 4, b - 5, b + 5, 1, 2, 3, 5, 6, 8]];
  return [[b], melange(themeMots(SM.series[b].theme).series.filter(n => n !== b)), melange(ORDRE_SERIES.filter(n => n !== b)).slice(0, 12)];
}
/* Mauvaises réponses crédibles : même type, même leçon ou leçons voisines, sans doublon de sens */
function leurres(it, nb, ch, c) {
  c = c || E.langue; const D = langue(c), vus = new Set([normer(it[ch], ch === 't' ? c : 'fr')]), pris = [];
  const alt = new Set([it.t].concat(it.alt).map(x => normer(x, c))), ok = x => {
    if (x.k === it.k || x.phrase !== it.phrase) return false; const n = normer(x[ch], ch === 't' ? c : 'fr');
    if (vus.has(n) || alt.has(normer(x.t, c)) || normer(x.fr, 'fr') === normer(it.fr, 'fr') || x.alt.some(a => alt.has(normer(a, c)))) return false; vus.add(n); return true;
  };
  for (const z of voisins(it.l || 5)) { const cand = []; z.forEach(n => { if (n > 0 && n !== 50 && unite(D, n)) cand.push(...unite(D, n).items); }); for (const x of melange(cand)) { if (pris.length >= nb) break; if (ok(x)) pris.push(x); } if (pris.length >= nb) break; }
  return pris;
}
function exoQcm(it, sens, nb) {
  let l = sens === 'image' ? leurresImage(it, 3) : leurres(it, nb || 3, sens === 'fr' ? 'fr' : 't');
  return { t: 'qcm', sens, k: it.k, choix: melange([it.k].concat(l.map(x => x.k))) };
}
function leurresImage(it, nb) {
  const D = cours(), vus = new Set([it.em]), r = [], c = E.langue, a = new Set([it.t].concat(it.alt).map(x => normer(x, c)));
  const cand = melange(unite(D, it.l).items).concat(melange([].concat(...[5, 6, 8, 9, 13, 14, 17, 18, 27, 28].filter(n => n !== it.l).map(n => D.lecons[n].items))));
  for (const x of cand) { if (r.length >= nb) break; if (x.em && !x.phrase && !vus.has(x.em) && ![x.t].concat(x.alt).some(y => a.has(normer(y, c)))) { vus.add(x.em); r.push(x); } }
  return r;
}
function exoTrou(it) {
  const c = E.langue, J = jetons(it.t), I = indicesTrou(it), i = I.reduce((a, b) => { const w = x => nettoie(J[x]).length + (x === 0 ? -3 : 0) + Math.random() * 3; return w(b) > w(a) ? b : a; });
  const bon = nettoie(J[i]), maj = /^\p{Lu}/u.test(bon), vus = new Set([normer(bon, c)]), autres = [];
  it.alt.forEach(a => jetons(a).forEach(x => vus.add(normer(nettoie(x), c))));
  const D = langue(c), src = melange([].concat(...(it.l > 1000 ? [it.l].concat(voisins(it.l)[1].slice(0, 4)) : [it.l, it.l - 1, it.l + 1, it.l - 2, it.l + 2, 3, 8, 13, 19].filter(n => n > 0 && n < 50)).map(n => unite(D, n).items)));
  for (const x of src) for (const y of jetons(x.t)) { const m = nettoie(y), n = normer(m, c); if (autres.length < 2 && m.length >= 3 && Math.abs(m.length - bon.length) <= 4 && !vus.has(n) && /^\p{Lu}/u.test(m) === maj) { vus.add(n); autres.push(m); } }
  let k = 0; const secours = [...D.mots].filter(m => m.length > 3); while (autres.length < 2 && k++ < 200) { const m = auHasard(secours); if (!vus.has(m)) { vus.add(m); autres.push(maj ? m[0].toUpperCase() + m.slice(1) : m); } }
  return { t: 'trou', k: it.k, i, bon, choix: melange([bon].concat(autres)) };
}
function exoLettres(it) {
  const c = E.langue, m = motNu(it, c).mot, L = [...m], pool = [...new Set([...langue(c).mots].join('').match(/\p{L}/gu))].filter(x => !L.some(y => y.toLowerCase() === x));
  const plus = melange(pool).slice(0, L.length > 7 ? 1 : 2); return { t: 'lettres', k: it.k, tuiles: melange(L.concat(plus)) };
}
function exoOrdre(it) {
  const J = jetons(it.t).map(nettoie), plus = []; if (it.l > 10) { const x = leurres(it, 3, 't').map(y => jetons(y.t).map(nettoie)); const vus = new Set(J.map(j => normer(j, E.langue))); it.alt.forEach(a => jetons(a).forEach(y => vus.add(normer(nettoie(y), E.langue)))); for (const y of melange([].concat(...x))) if (plus.length < (it.l > 25 ? 2 : 1) && !vus.has(normer(y, E.langue))) { vus.add(normer(y, E.langue)); plus.push(y); } }
  let m = melange(J.concat(plus)), g = 0; while (m.join(' ') === J.join(' ') && g++ < 5) m = melange(m); return { t: 'ordre', k: it.k, tuiles: m };
}
function exoPaires(items) {
  const c = E.langue, vt = new Set(), vf = new Set(), r = [];
  for (const x of items) { const a = normer(x.t, c), b = normer(x.fr, 'fr'); if (!vt.has(a) && !vf.has(b)) { vt.add(a); vf.add(b); r.push(x.k); } if (r.length === 5) break; }
  return { t: 'paires', ks: r, g: melange(r), d: melange(r) };
}
function exoDialogue(n) {
  const c = E.langue, L = langue(c).lecons[n].dial, tr = [];
  const mots = [].concat(...langue(c).lecons[n].items.map(x => jetons(x.t).map(y => normer(nettoie(y), c)))).filter(m => m.length >= 3), D = langue(c);
  L.forEach((x, li) => {
    const J = jetons(x.t), I = J.map((y, i) => i).filter(i => nettoie(J[i]).length >= 3 && !/^(Lena|Alex|Max|Martin|Berlin)$/i.test(nettoie(J[i]))); if (!I.length) return;
    const pref = I.filter(i => mots.includes(normer(nettoie(J[i]), c))), i = auHasard(pref.length ? pref : I), bon = nettoie(J[i]), maj = /^\p{Lu}/u.test(bon), vus = new Set([normer(bon, c)]), faux = [];
    const src = melange([].concat(...L.filter(y => y !== x).map(y => jetons(y.t)), ...D.lecons[n].items.map(y => jetons(y.t)), ...(D.lecons[n - 1] || D.lecons[n]).items.map(y => jetons(y.t))));
    for (const y of src) { const m = nettoie(y), q = normer(m, c); if (faux.length < 2 && m.length >= 3 && !vus.has(q)) { vus.add(q); faux.push(maj ? m[0].toUpperCase() + m.slice(1) : m[0].toLowerCase() + m.slice(1)); } }
    if (faux.length === 2) tr.push({ li, i, bon, choix: melange([bon].concat(faux)) });
  });
  let g = tr.length > 3 ? melange(tr).slice(0, 3).sort((a, b) => a.li - b.li) : tr; return { t: 'dial', l: n, trous: g };
}

/* Une leçon : découvrir, reconnaître, comprendre la règle, produire, parler, dialoguer */
function planLecon(n) {
  const D = cours(), it = D.lecons[n].items, F = [], c = E.langue, facile = n <= 20;
  const groupes = []; for (let i = 0; i < it.length; i += 3) groupes.push(it.slice(i, i + 3)); if (groupes.length > 1 && groupes[groupes.length - 1].length === 1) groupes[groupes.length - 2].push(groupes.pop()[0]);
  groupes.forEach((g, gi) => {
    g.forEach(x => F.push({ t: 'decouvre', k: x.k }));
    melange(g).slice(0, gi === 0 ? 3 : 2).forEach((x, j) => F.push(x.em && !x.phrase && leurresImage(x, 3).length === 3 && j === 0 ? exoQcm(x, 'image') : exoQcm(x, j % 2 ? 'ecoute' : (gi % 2 ? 'cible' : 'fr'))));
    if (gi === 1) F.push(exoPaires(melange(it.slice(0, 6))));
  });
  D.notes.filter(g => g.lecon === n).forEach(g => { F.push({ t: 'regle', g: g.id }); melange(g.q.map((_, q) => q)).slice(0, 2).forEach(q => F.push({ t: 'quiz', g: g.id, q, ordre: melange([0, 1, 2]) })); });
  /* On fait tourner les mots : chaque exercice prend d'abord ceux qu'on a le moins travaillés */
  const vu = {}, prendre = (l, nb) => { const r = melange(l).sort((a, b) => (vu[a.k] || 0) - (vu[b.k] || 0)).slice(0, nb); r.forEach(x => { vu[x.k] = (vu[x.k] || 0) + 1; }); return r; };
  prendre(it.filter(x => epelable(x, c)), 2).forEach(x => F.push(exoLettres(x)));
  prendre(it.filter(ordonnable), 2).forEach(x => F.push(exoOrdre(x)));
  prendre(it.filter(trouable), 2).forEach(x => F.push(exoTrou(x)));
  const parler = it.filter(x => x.phrase).length >= 2 ? it.filter(x => x.phrase) : it, ecrits = it.filter(x => x.nb <= (facile ? 4 : 7));
  prendre(parler, 1).forEach(x => F.push({ t: 'oral', k: x.k }));
  prendre(ecrits, 2).forEach(x => F.push({ t: 'ecrire', k: x.k }));
  if (ecrits.length > 2) prendre(ecrits, 1).forEach(x => F.push({ t: 'dictee', k: x.k }));
  prendre(parler, 1).forEach(x => F.push({ t: 'oral', k: x.k }));
  F.push(exoPaires(melange(it)));
  if (D.lecons[n].dial.length) F.push(exoDialogue(n));
  return F;
}
/* Une série : dix mots par paquets de quatre, puis on écrit, on écoute, on parle, et une phrase pour finir */
function planSerie(its) {
  const c = E.langue, mots = its.filter(x => !x.phrase), ph = its.filter(x => x.phrase), F = [], paq = [], vu = {};
  const prendre = (l, nb) => { const r = melange(l).sort((a, b) => (vu[a.k] || 0) - (vu[b.k] || 0)).slice(0, nb); r.forEach(x => { vu[x.k] = (vu[x.k] || 0) + 1; }); return r; }, court = mots.filter(x => x.nb <= 4);
  for (let i = 0; i < mots.length; i += 4) paq.push(mots.slice(i, i + 4)); if (paq.length > 1 && paq[paq.length - 1].length === 1) paq[paq.length - 2].push(paq.pop()[0]);
  paq.forEach((g, gi) => {
    g.forEach(x => F.push({ t: 'decouvre', k: x.k }));
    prendre(g, 2).forEach((x, j) => F.push(j === 0 && x.em && leurresImage(x, 3).length === 3 ? exoQcm(x, 'image') : exoQcm(x, ['fr', 'cible', 'ecoute'][gi % 3])));
    if (gi === 1) F.push(exoPaires(melange(paq[0].concat(g))));
  });
  prendre(mots.filter(x => epelable(x, c)), 2).forEach(x => F.push(exoLettres(x)));
  prendre(mots, 2).forEach((x, j) => F.push(exoQcm(x, j ? 'ecoute' : 'cible')));
  F.push(exoPaires(prendre(mots, 5).concat(melange(mots))));
  prendre(court, 2).forEach(x => F.push({ t: 'ecrire', k: x.k }));
  ph.forEach(x => { F.push({ t: 'decouvre', k: x.k }); F.push(ordonnable(x) ? exoOrdre(x) : (trouable(x) ? exoTrou(x) : exoQcm(x, 'cible'))); });
  prendre(mots, 1).forEach(x => F.push({ t: 'oral', k: x.k }));
  if (court.length) { F.push({ t: 'dictee', k: prendre(court, 1)[0].k }); F.push({ t: 'ecrire', k: prendre(court, 1)[0].k }); }
  ph.forEach(x => F.push({ t: 'oral', k: x.k }));
  return F;
}
/* Exercice de révision selon la compétence choisie et la solidité du mot */
function exoRevision(k, mode) {
  const it = motDe(k), n = (T().mots[k] || {}).n || 1, c = E.langue; if (!it) return null;
  if (mode === 'cartes') return { t: 'carte', k };
  if (mode === 'ecoute') return n >= 3 && it.nb <= 4 ? { t: 'dictee', k } : exoQcm(it, 'ecoute');
  if (mode === 'oral') return { t: 'oral', k, cache: n >= 3 };
  if (mode === 'ecriture') return { t: 'ecrire', k };
  if (n === 1) return Math.random() < .5 ? exoQcm(it, 'fr') : exoQcm(it, 'cible');
  if (n === 2) return epelable(it, c) ? exoLettres(it) : (ordonnable(it) ? exoOrdre(it) : exoQcm(it, 'cible'));
  if (n === 3) return trouable(it) ? exoTrou(it) : exoQcm(it, 'ecoute');
  if (n === 4) return it.nb <= 7 ? { t: 'ecrire', k } : exoOrdre(it);
  if (n === 5) return { t: 'oral', k, cache: true };
  return it.nb <= 7 ? { t: 'ecrire', k } : { t: 'dictee', k };
}
function planRevision(cles, mode) { return cles.map(k => exoRevision(k, mode)).filter(Boolean); }

/* Test de niveau : quatre questions par palier */
function planTest(niv) {
  const D = cours(), F = [], L = SQ.niveaux[niv - 1].lecons.filter(n => n < 50), its = melange([].concat(...L.map(n => D.lecons[n].items)));
  const mots = its.filter(x => !x.phrase && x.nb <= 3), ph = its.filter(x => x.phrase && x.nb >= 3), notes = melange(D.notes.filter(g => L.includes(g.lecon) && g.q.length));
  if (mots[0]) F.push(exoQcm(mots[0], 'fr')); if (ph[0]) F.push(exoQcm(ph[0], 'cible')); if (ph[1]) F.push(exoQcm(ph[1], 'fr'));
  if (notes[0]) F.push({ t: 'quiz', g: notes[0].id, q: Math.floor(Math.random() * notes[0].q.length), ordre: melange([0, 1, 2]) }); else if (mots[1]) F.push(exoQcm(mots[1], 'cible'));
  return F.map(x => Object.assign(x, { niv }));
}
