/* ══════════ État enregistré sur le téléphone ══════════ */
const CLE_ETAT = 'bagou_v1', VERSION = '__VERSION__';
const PALIERS = [0, 1, 4, 7, 14, 60, 180];           /* jours avant la prochaine révision, par niveau */
const NOMS_NIV = ['', 'Nouveau', 'Vu', 'Familier', 'Solide', 'Acquis', 'Ancré'];

const REGLAGES_DEFAUT = { theme: 'auto', taille: 'm', sons: true, autoSon: true, vitesse: 1, oral: 'auto', suite: true, strict: false, translit: true, tailleRev: 15, aide: true, frClavier: true };
function etatNeuf() {
  return { v: 1, cree: Date.now(), profil: { nom: '', avatar: '🙂', motifs: [] }, langue: null, langues: {}, jours: {}, objectif: 5, jokers: { stock: 1, uses: [], palier: 0 }, badges: {}, attest: {}, reglages: Object.assign({}, REGLAGES_DEFAUT), pret: false, conseils: {} };
}
let E = etatNeuf();
function chargerEtat() {
  try {
    const t = localStorage.getItem(CLE_ETAT);
    if (t) { const o = JSON.parse(t); if (o && o.v === 1) E = completer(o); }
  } catch (e) { console.warn('Bagou : état illisible', e); }
}
function completer(o) {
  const n = etatNeuf(), r = Object.assign(n, o);
  r.reglages = Object.assign({}, REGLAGES_DEFAUT, o.reglages || {});
  r.profil = Object.assign({ nom: '', avatar: '🙂', motifs: [] }, o.profil || {});
  r.jokers = Object.assign({ stock: 1, uses: [], palier: 0 }, o.jokers || {});
  for (const c in r.langues) { if (!LANGUES[c]) { delete r.langues[c]; continue; } r.langues[c] = Object.assign(langueNeuve(), r.langues[c]); }
  if (r.langue && !LANGUES[r.langue]) r.langue = Object.keys(r.langues)[0] || null;
  return r;
}
let alerteSauv = false;
function sauver() {
  try { localStorage.setItem(CLE_ETAT, JSON.stringify(E)); alerteSauv = false; return true; }
  catch (e) { if (!alerteSauv) { alerteSauv = true; toast('Le téléphone refuse d\'enregistrer ta progression. Libère de la place ou quitte la navigation privée.', 'ko'); } return false; }
}
function langueNeuve() { return { depart: 1, lecons: {}, mots: {}, perso: [], notes: {}, histoires: {}, episodes: {}, scenes: {}, jeux: {}, accent: null, voix: null, encours: null, encserie: null, test: null, sec: 0 }; }
const T = () => E.langues[E.langue];                 /* parcours de la langue active */
const cours = () => langue(E.langue);
function choisirLangue(c) { if (!E.langues[c]) E.langues[c] = langueNeuve(); E.langue = c; sauver(); peindre(); }

/* ── Mots : cours + ajouts personnels ── */
function motDe(k, c) {
  c = c || E.langue;
  if (k[0] === 'p') { const p = E.langues[c].perso.find(x => x.id === k); return p ? { k, l: 0, t: p.t, alt: [], fr: p.fr, em: '', nb: p.t.split(' ').length, phrase: /[.!?]$/.test(p.t) || p.t.split(' ').length > 4, perso: true } : null; }
  return langue(c).index[k] || null;
}
function ajouterMots(cles) { const t = T(), j = numJour(); let n = 0; cles.forEach(k => { if (!t.mots[k]) { t.mots[k] = { n: 1, du: j + 1, ok: 0, ko: 0 }; n++; } else if (t.mots[k].x) { delete t.mots[k].x; n++; } }); return n; }
/* Résultat d'une révision : le niveau ne monte que si le mot était à revoir */
function noterMot(k, bon) {
  const t = T(), j = numJour(); let m = t.mots[k];
  if (!m) return null;
  const du = m.du <= j, avant = m.n;
  if (bon) { m.ok++; if (du) { m.n = Math.min(6, m.n + 1); m.du = j + PALIERS[m.n]; } }
  else { m.ko++; m.n = Math.max(1, m.n - 2); m.du = j + 1; }
  m.vu = j;
  return { avant, apres: m.n };
}
const motsActifs = c => { const t = E.langues[c || E.langue]; return Object.keys(t.mots).filter(k => !t.mots[k].x && motDe(k, c)); };
const motsDus = c => { const t = E.langues[c || E.langue], j = numJour(); return motsActifs(c).filter(k => t.mots[k].du <= j).sort((a, b) => t.mots[a].du - t.mots[b].du || t.mots[a].n - t.mots[b].n); };

/* ── Leçons ── */
const faite = (n, c) => !!E.langues[c || E.langue].lecons[n];
function prochaineLecon(c) {
  const t = E.langues[c || E.langue], d = (t.depart - 1) * 10 + 1;
  for (let n = d; n <= NB_LECONS; n++) if (!t.lecons[n]) return n;
  for (let n = 1; n < d; n++) if (!t.lecons[n]) return n;
  return null;
}

/* ── Séries de mots : deux séances de dix mots, chacune avec une phrase ── */
function etatSerie(n, c) {
  const t = E.langues[c || E.langue], it = langue(c || E.langue).series[n].items, m = it.filter(x => !x.phrase), p = it.filter(x => x.phrase), h = Math.ceil(m.length / 2);
  const parts = [m.slice(0, h).concat(p.slice(0, 1)), m.slice(h).concat(p.slice(1))], su = m.filter(x => t.mots[x.k]).length;
  return { parts, su, total: m.length, suite: parts.findIndex(q => q.some(x => !x.phrase && !t.mots[x.k])) };
}
/* Série à proposer : celle qui est commencée, sinon la suivante, dans le thème choisi ou dans l'ordre conseillé */
function prochaineSerie(theme) {
  let r = null; for (const n of (theme ? themeMots(theme).series : ORDRE_SERIES)) { const s = etatSerie(n); if (s.suite < 0) continue; if (s.su > 0) return n; r = r || n; }
  return r || (theme ? prochaineSerie() : null);
}
const nbSuite = n => { const s = etatSerie(n); return s.suite < 0 ? 0 : s.parts[s.suite].filter(x => !x.phrase).length; };
const nbMotsSus = c => { const t = E.langues[c || E.langue], s = new Set(); Object.keys(t.mots).forEach(k => { const m = k[0] !== 'p' && motDe(k, c); if (m && !m.phrase && m.l !== 50) s.add(normer(m.t, c || E.langue)); }); return s.size; };

/* ── Activité, série et jokers ── */
function jourActif(k) { const j = E.jours[k]; return !!j && ((j.l || 0) + (j.r || 0) + (j.a || 0) > 0 || (j.s || 0) >= 180); }
function noterActivite(o) {
  const k = cleJour(), j = E.jours[k] || (E.jours[k] = { s: 0, l: 0, r: 0, a: 0, ok: 0, ko: 0 });
  for (const x in o) j[x] = (j[x] || 0) + o[x];
  if (o.s && T()) T().sec = (T().sec || 0) + o.s;
  verifierJokers(); sauver();
}
function serie() {
  let n = 0, d = numJour(); const uses = E.jokers.uses;
  const actif = x => jourActif(cleJour(jourDepuisNum(x)));
  if (!actif(d)) d--;
  for (; ;) { if (actif(d)) { n++; d--; } else if (uses.includes(cleJour(jourDepuisNum(d)))) d--; else break; }
  return n;
}
function record() {
  const js = Object.keys(E.jours).filter(jourActif).sort(); let best = 0, cur = 0, prec = null;
  js.forEach(k => { const a = k.split('-').map(Number), x = numJour(new Date(a[0], a[1] - 1, a[2])); let ok = prec !== null && x - prec === 1; if (!ok && prec !== null) { ok = true; for (let y = prec + 1; y < x; y++) if (!E.jokers.uses.includes(cleJour(jourDepuisNum(y)))) { ok = false; break; } } cur = ok ? cur + 1 : 1; prec = x; best = Math.max(best, cur); });
  return Math.max(best, serie());
}
/* Un joker protège automatiquement un jour manqué ; on en gagne un tous les 7 jours de série (2 au maximum) */
function verifierJokers() {
  const h = numJour() - 1, act = x => jourActif(cleJour(jourDepuisNum(x))) || E.jokers.uses.includes(cleJour(jourDepuisNum(x)));
  if (!act(h)) {
    let trous = [], x = h;
    while (!act(x) && trous.length < 3) { trous.push(cleJour(jourDepuisNum(x))); x--; }
    if (act(x) && trous.length <= E.jokers.stock) { E.jokers.stock -= trous.length; E.jokers.uses = E.jokers.uses.concat(trous).slice(-40); E.jokers.dernier = trous.length; }
  }
  const s = serie(), p = Math.floor(s / 7);
  if (s < 7) E.jokers.palier = 0;
  else if (p > E.jokers.palier) { E.jokers.palier = p; E.jokers.stock = Math.min(2, E.jokers.stock + 1); }
}
function semaine(decal) {
  const d = lundi() + (decal || 0) * 7, r = [];
  for (let i = 0; i < 7; i++) { const k = cleJour(jourDepuisNum(d + i)); r.push(Object.assign({ k, n: d + i }, E.jours[k] || { s: 0, l: 0, r: 0 })); }
  return r;
}
const seancesSemaine = () => semaine().reduce((s, j) => s + (j.l || 0) + (j.r || 0), 0);
const total = ch => Object.values(E.jours).reduce((s, j) => s + (j[ch] || 0), 0);

/* ── Badges ── */
const BADGES = [
  ['premiere', 'Premier mot', 'Terminer une première leçon', '🌱', () => total('l') >= 1],
  ['dix', 'Bien lancé', 'Terminer 10 leçons', '🚀', () => total('l') >= 10],
  ['trente', 'Assidu', 'Terminer 30 leçons', '🏔️', () => total('l') >= 30],
  ['cent', 'Infatigable', 'Terminer 100 leçons', '🏆', () => total('l') >= 100],
  ['s3', 'Trois jours de suite', 'Pratiquer 3 jours de suite', '🔥', () => record() >= 3],
  ['s7', 'Une semaine entière', 'Pratiquer 7 jours de suite', '📅', () => record() >= 7],
  ['s30', 'Un mois sans faute', 'Pratiquer 30 jours de suite', '🌕', () => record() >= 30],
  ['m50', 'Cinquante mots', 'Apprendre 50 mots ou phrases', '🧺', () => nbMotsTous() >= 50],
  ['m200', 'Deux cents mots', 'Apprendre 200 mots ou phrases', '📚', () => nbMotsTous() >= 200],
  ['m500', 'Cinq cents mots', 'Apprendre 500 mots ou phrases', '🧠', () => nbMotsTous() >= 500],
  ['m1000', 'Mille mots', 'Apprendre 1 000 mots ou phrases', '🗝️', () => nbMotsTous() >= 1000],
  ['m3000', 'Trois mille mots', 'Apprendre 3 000 mots ou phrases', '👑', () => nbMotsTous() >= 3000],
  ['ancre', 'Mémoire longue', 'Amener un mot au dernier niveau', '⚓', () => CODES.some(c => E.langues[c] && Object.values(E.langues[c].mots).some(m => m.n >= 6))],
  ['parfait', 'Sans faute', 'Finir une leçon sans erreur', '💎', () => CODES.some(c => E.langues[c] && Object.values(E.langues[c].lecons).some(l => l.s >= 100))],
  ['poly', 'Polyglotte', 'Commencer 3 langues', '🌍', () => CODES.filter(c => E.langues[c] && Object.keys(E.langues[c].lecons).length).length >= 3],
  ['bavard', 'Bavard', 'Terminer 3 conversations', '💬', () => CODES.reduce((s, c) => s + (E.langues[c] ? Object.keys(E.langues[c].scenes).length : 0), 0) >= 3],
  ['lecteur', 'Lecteur', 'Lire les 3 histoires d\'une langue', '📖', () => CODES.some(c => E.langues[c] && Object.keys(E.langues[c].histoires).length >= 3)],
  ['joueur', 'Joueur', 'Essayer les 5 jeux', '🎲', () => CODES.some(c => E.langues[c] && Object.keys(E.langues[c].jeux).length >= 5)],
  ['niveau', 'Palier franchi', 'Terminer un niveau complet', '🎓', () => CODES.some(c => E.langues[c] && SQ.niveaux.some(v => v.lecons.every(n => E.langues[c].lecons[n])))]
];
const nbMotsTous = () => CODES.reduce((s, c) => s + (E.langues[c] ? Object.keys(E.langues[c].mots).filter(k => !E.langues[c].mots[k].x).length : 0), 0);
function verifierBadges() { const neufs = []; BADGES.forEach(b => { if (!E.badges[b[0]] && b[4]()) { E.badges[b[0]] = Date.now(); neufs.push(b); } }); if (neufs.length) sauver(); return neufs; }

/* ══════════ Code d'accès ══════════ */
const CLE_SEC = 'bagou_sec', DEFAUT = { sel: '__SEL__', h: '__EMPREINTE__' }, TOURS = 120000;
const hexa = b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
async function empreinte(code, sel) {
  const te = new TextEncoder(), k = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
  return hexa(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(sel), iterations: TOURS }, k, 256));
}
function lireSec() { let s = {}; try { s = JSON.parse(localStorage.getItem(CLE_SEC) || '{}') || {}; } catch (e) { } return Object.assign({ actif: true, quand: 'ouverture', type: 'pin', lg: 4, rates: 0, bloque: 0 }, s); }
function ecrireSec(s) { try { localStorage.setItem(CLE_SEC, JSON.stringify(s)); } catch (e) { } }
async function codeBon(code) { const s = lireSec(); return (await empreinte(code, s.sel || DEFAUT.sel)) === (s.h || DEFAUT.h); }
const selNeuf = () => hexa(crypto.getRandomValues(new Uint8Array(12)));
function secoursNeuf() { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(10)); const t = Array.from(r).map(x => a[x % a.length]).join(''); return t.slice(0, 5) + '-' + t.slice(5); }
/* L'appli est-elle déjà ouverte pour cette session ? */
function sessionOuverte() {
  const s = lireSec(); if (!s.actif) return true;
  try {
    const j = +(sessionStorage.getItem('bagou_ouvert') || 0); if (j > Date.now()) return true;
    const p = +(localStorage.getItem('bagou_ouvert') || 0);
    if ((s.quand === 'jour' || s.quand === 'semaine') && p > Date.now()) return true;
  } catch (e) { }
  return false;
}
function ouvrirSession() {
  const s = lireSec(); s.rates = 0; s.bloque = 0; ecrireSec(s);
  try {
    sessionStorage.setItem('bagou_ouvert', Date.now() + 8 * 3600000);
    if (s.quand === 'jour' || s.quand === 'semaine') localStorage.setItem('bagou_ouvert', Date.now() + (s.quand === 'jour' ? 1 : 7) * JOUR); else localStorage.removeItem('bagou_ouvert');
  } catch (e) { }
}
function fermerSession() { try { sessionStorage.removeItem('bagou_ouvert'); localStorage.removeItem('bagou_ouvert'); } catch (e) { } }
