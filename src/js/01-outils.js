'use strict';
/* ══════════ Outils ══════════ */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const ech = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const pause = ms => new Promise(r => setTimeout(r, ms));

/* Typographie française : apostrophes courbes et espaces insécables */
function typo(s) {
  return String(s == null ? '' : s).replace(/'/g, '’').replace(/ ([!?;])/g, '\u202F$1').replace(/ :/g, '\u00A0:')
    .replace(/« /g, '«\u00A0').replace(/ »/g, '\u00A0»').replace(/(\d) (€|%|h\b)/g, '$1\u00A0$2');
}
const fr = s => ech(typo(s));
/* Même soin pour les textes écrits directement dans les gabarits */
const bas1 = t => t.charAt(0).toLowerCase() + t.slice(1);
function soigner(z) {
  const w = document.createTreeWalker(z, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const t = n.nodeValue; if (/['?!:;%]/.test(t) && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) { const u = n.parentNode.closest && n.parentNode.closest('.cib') ? t.replace(/'/g, '’') : typo(t); if (u !== t) n.nodeValue = u; } }
  return z;
}

function melange(t) {
  const a = t.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const auHasard = t => t[Math.floor(Math.random() * t.length)];
const pluriel = (n, un, des) => n + '\u00A0' + (Math.abs(n) >= 2 ? des : un);

/* ── Dates (jours locaux) ── */
const JOUR = 86400000;
function cleJour(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function numJour(d) { d = d || new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / JOUR); }
function jourDepuisNum(n) { const u = new Date(n * JOUR); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); }
function lundi(d) { const n = numJour(d || new Date()); const j = (jourDepuisNum(n).getDay() + 6) % 7; return n - j; }
const dateFr = d => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
function dureeFr(s) { const m = Math.round(s / 60); if (m < 60) return m + '\u00A0min'; return Math.floor(m / 60) + '\u00A0h\u00A0' + String(m % 60).padStart(2, '0'); }

/* ── Couleurs ── */
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgbHex = c => '#' + c.map(v => Math.round(borne(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const teinte = (a, b, p) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v * (1 - p) + y[i] * p)); };

/* ── Icônes dessinées pour Bagou ── */
const TRACES = {
  bulle: '<path d="M4 5.5h16v10.5H11l-4.5 4v-4H4z"/>',
  cartes: '<path d="M8 3.5h12v13H8z"/><path d="M5 7.5v13h11"/>',
  micro: '<path d="M9 4.8a3 3 0 0 1 6 0v6.4a3 3 0 0 1-6 0z"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  boussole: '<circle cx="12" cy="12" r="8.6"/><path d="m15.4 8.6-2 4.8-4.8 2 2-4.8z"/>',
  moi: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.700 2 7.5 6"/>',
  son: '<path d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  lent: '<path d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4z"/><path d="M15.500 12h5"/>',
  fermer: '<path d="M6 6l12 12M18 6 6 18"/>',
  retour: '<path d="M14.500 5.500 8 12l6.500 6.500"/>',
  suite: '<path d="M9.500 5.500 16 12l-6.500 6.500"/>',
  bas: '<path d="m6 9.500 6 6 6-6"/>',
  oui: '<path d="m5 12.500 4.500 4.500L19 7"/>',
  etoile: '<path d="m12 3.800 2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8z"/>',
  reglages: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  cadenas: '<path d="M6 11h12v9H6z"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
  chercher: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  flamme: '<path d="M12 3c.5 3.500 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3.200 2-4.200.300 1.200.900 1.900 1.600 2.200C10.400 8.500 10.500 5.500 12 3z"/>',
  livre: '<path d="M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V19"/>',
  casque: '<path d="M4.500 14v-2a7.500 7.500 0 0 1 15 0v2"/><path d="M4.500 14h3v5.500h-3zM16.500 14h3v5.500h-3z"/>',
  jeu: '<path d="M7.500 8h9a4 4 0 0 1 4 4.300l-.3 3.200a2.300 2.300 0 0 1-4.300.9L15 15H9l-.9 1.400a2.300 2.300 0 0 1-4.300-.9l-.3-3.200A4 4 0 0 1 7.500 8z"/><path d="M8.500 10.500v2.500M7.200 11.800h2.600M15.500 11.800h.1"/>',
  regle: '<path d="M5 4h14v16H5z"/><path d="M8.500 8.500h7M8.500 12h7M8.500 15.500h4"/>',
  monde: '<circle cx="12" cy="12" r="8.600"/><path d="M3.500 12h17M12 3.400c2.600 2.500 3.600 5.400 3.600 8.600s-1 6.100-3.600 8.600c-2.600-2.500-3.600-5.400-3.600-8.600s1-6.100 3.600-8.600z"/>',
  lettre: '<path d="m5 19 6-14h2l6 14M7.500 14h9"/>',
  cloche: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15z"/><path d="M10 20.500h4"/>',
  partager: '<path d="M12 14.500V3.500M8 7l4-3.500L16 7M6.500 11H5v9.500h14V11h-1.500"/>',
  lecture: '<path d="M8 5.500v13l11-6.500z"/>',
  arret: '<path d="M8 6v12M16 6v12"/>',
  avant: '<path d="M6 6.500v11l8-5.500zM17.500 6.500v11"/>',
  arriere: '<path d="M18 6.500v11l-8-5.500zM6.500 6.500v11"/>',
  corbeille: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7"/>',
  crayon: '<path d="m5 19 .8-4L16 4.800l3.200 3.200L9 18.200z"/>',
  ampoule: '<path d="M9 16.500c-2-1.300-3-3.200-3-5.500a6 6 0 0 1 12 0c0 2.300-1 4.200-3 5.500V19H9z"/><path d="M10 21.500h4"/>',
  telephone: '<path d="M7 3h10v18H7z"/><path d="M11 18h2"/>'
};
const ic = (n, t) => '<svg class="ic' + (t ? ' ' + t : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (TRACES[n] || '') + '</svg>';

/* ── Messages brefs ── */
let minuteurToast;
function toast(msg, genre) {
  let t = $('#toast');
  t.innerHTML = fr(msg); t.className = 'vu ' + (genre || '');
  clearTimeout(minuteurToast); minuteurToast = setTimeout(() => { t.className = ''; }, 2600 + msg.length * 28);
}

/* ── Feuille qui monte du bas ── */
let feuilleRetour = null;
function feuille(html, opt) {
  opt = opt || {};
  const f = $('#feuille');
  if (f.hidden) feuilleRetour = document.activeElement;
  f.innerHTML = '<div class="f-fond" data-a="fermerFeuille"></div><div class="f-corps" role="dialog" aria-modal="true" aria-label="' + ech(typo(opt.titre || 'Choix')) + '">' +
    '<div class="f-tete">' + (opt.titre ? '<h2>' + fr(opt.titre) + '</h2>' : '<span></span>') + '<button class="rond" data-a="fermerFeuille" aria-label="Fermer">' + ic('fermer') + '</button></div>' +
    '<div class="f-suite">' + html + '</div></div>';
  soigner(f); f.hidden = false; document.body.classList.add('fige');
  requestAnimationFrame(() => f.classList.add('la'));
  f._fermer = opt.fermer || null;
}
function fermerFeuille() {
  const f = $('#feuille'); if (f.hidden) return;
  f.classList.remove('la'); f.hidden = true; f.innerHTML = ''; document.body.classList.remove('fige');
  const cb = f._fermer; f._fermer = null; if (cb) cb();
  try { if (feuilleRetour && document.contains(feuilleRetour)) feuilleRetour.focus({ preventScroll: true }); } catch (e) { }
}
/* Demande de confirmation */
function confirmer(titre, texte, oui, genre) {
  return new Promise(res => {
    let rep = false;
    feuille('<p class="doux">' + fr(texte) + '</p><div class="pile"><button class="btn ' + (genre || '') + '" id="conf-oui">' + fr(oui) + '</button><button class="btn creux" id="conf-non">Annuler</button></div>',
      { titre, fermer: () => res(rep) });
    $('#conf-oui').onclick = () => { rep = true; fermerFeuille(); };
    $('#conf-non').onclick = () => fermerFeuille();
  });
}
