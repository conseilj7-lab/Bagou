/* ══════════ Langues et cours ══════════ */
const LANGUES = {
  en: { nom: 'Anglais', bas: 'anglais', flag: '🇬🇧', coul: '#2B55D4', soi: 'English', accents: [['en-GB', 'Royaume-Uni'], ['en-US', 'États-Unis']] },
  es: { nom: 'Espagnol', bas: 'espagnol', flag: '🇪🇸', coul: '#C93A17', soi: 'Español', accents: [['es-ES', 'Espagne'], ['es-MX', 'Mexique']] },
  it: { nom: 'Italien', bas: 'italien', flag: '🇮🇹', coul: '#2B7A1E', soi: 'Italiano', accents: [['it-IT', 'Italie']] },
  de: { nom: 'Allemand', bas: 'allemand', flag: '🇩🇪', coul: '#876000', soi: 'Deutsch', accents: [['de-DE', 'Allemagne']] },
  pt: { nom: 'Portugais', bas: 'portugais', flag: '🇧🇷', coul: '#00785A', soi: 'Português', accents: [['pt-BR', 'Brésil'], ['pt-PT', 'Portugal']] },
  nl: { nom: 'Néerlandais', bas: 'néerlandais', flag: '🇳🇱', coul: '#B34F00', soi: 'Nederlands', accents: [['nl-NL', 'Pays-Bas'], ['nl-BE', 'Belgique']] },
  sv: { nom: 'Suédois', bas: 'suédois', flag: '🇸🇪', coul: '#006AA8', soi: 'Svenska', accents: [['sv-SE', 'Suède']] },
  no: { nom: 'Norvégien', bas: 'norvégien', flag: '🇳🇴', coul: '#4B3FC9', soi: 'Norsk', accents: [['nb-NO', 'Norvège']] },
  da: { nom: 'Danois', bas: 'danois', flag: '🇩🇰', coul: '#C4183C', soi: 'Dansk', accents: [['da-DK', 'Danemark']] },
  pl: { nom: 'Polonais', bas: 'polonais', flag: '🇵🇱', coul: '#A81E8A', soi: 'Polski', accents: [['pl-PL', 'Pologne']] },
  ru: { nom: 'Russe', bas: 'russe', flag: '🇷🇺', coul: '#7A35C9', soi: 'Русский', accents: [['ru-RU', 'Russie']] },
  tr: { nom: 'Turc', bas: 'turc', flag: '🇹🇷', coul: '#00737B', soi: 'Türkçe', accents: [['tr-TR', 'Turquie']] },
  id: { nom: 'Indonésien', bas: 'indonésien', flag: '🇮🇩', coul: '#9C3D52', soi: 'Bahasa Indonesia', accents: [['id-ID', 'Indonésie']] }
};
const CODES = Object.keys(LANGUES);
const THEMES = {
  base: ['Les bases', '👋'], nombres: ['Nombres et dates', '🔢'], table: ['À table', '🍽️'], proches: ['Famille et amis', '🎉'], quotidien: ['Vie quotidienne', '🏠'],
  voyage: ['En voyage', '🧳'], achats: ['Achats', '🛍️'], sante: ['Santé et urgences', '🩺'], travail: ['Travail et démarches', '💼'], recit: ['Raconter', '⏪'], avis: ['Donner son avis', '💬'], expressions: ['Expressions', '🗣️']
};
const MOTIFS = { voyage: ['Voyager', '🧳', ['voyage', 'table', 'achats']], travail: ['Travailler', '💼', ['travail', 'avis']], proches: ['Parler avec mes proches', '👨‍👩‍👧', ['proches', 'quotidien']], etudes: ['Mes études', '🎓', ['base', 'recit']], culture: ['La culture', '🎭', ['avis', 'proches']], plaisir: ['Le plaisir', '✨', ['quotidien', 'expressions']] };
const NB_LECONS = 50;

const brut = id => { const e = document.getElementById(id); return e ? e.textContent.replace(/^\n/, '') : ''; };

/* Squelette français commun à toutes les langues */
const SQ = (() => {
  const S = { niveaux: [], lecons: {} }; let niv, lec, part;
  for (const l of brut('d-fr').split('\n')) {
    if (!l.trim()) continue;
    if (l[0] === '@') { const a = l.slice(1).split('|'); niv = { n: +a[0].slice(1), titre: a[1], cecr: a[2], lecons: [] }; S.niveaux.push(niv); }
    else if (l[0] === '#') { const a = l.slice(1).split('|'); lec = { n: +a[0], titre: a[1], theme: a[2], em: a[3], niv: niv.n, items: [], dial: [] }; S.lecons[lec.n] = lec; niv.lecons.push(lec.n); part = 'i'; }
    else if (l === '-') part = 'd';
    else if (part === 'i') { const a = l.split('|'); lec.items.push({ fr: a[0], em: a[1] || '' }); }
    else lec.dial.push(l);
  }
  return S;
})();
const SQP = (() => {
  const P = { scenes: [], histoires: [] }; let sec, cur;
  for (const l of brut('d-frplus').split('\n')) {
    if (!l.trim()) continue;
    if (l[0] === '@') { sec = l[1]; continue; }
    if (sec === 'R') {
      if (l[0] === '>') { const a = l.slice(1).split('|'); cur = { titre: a[0], em: a[1], niv: a[2], refs: a[3].split(',').map(Number), qui: a[4], tours: [], fin: '' }; P.scenes.push(cur); }
      else { const a = l.split('|'); if (a.length === 4) cur.tours.push({ p: a[0], but: a[1], r: [a[2], a[3]] }); else cur.fin = l; }
    } else if (sec === 'H') {
      if (l[0] === '>') { const a = l.slice(1).split('|'); cur = { titre: a[0], em: a[1], niv: a[2], phrases: [], q: [] }; P.histoires.push(cur); }
      else if (l[0] === '?') { const a = l.slice(1).split('|'); cur.q.push({ q: a[0], bon: a[1], faux: a.slice(2) }); }
      else cur.phrases.push(l);
    }
  }
  return P;
})();

const ARTICLES = { en: ['the', 'a', 'an', 'to'], es: ['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas'], it: ['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', "l'", "un'"], de: ['der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'einen'], pt: ['o', 'a', 'os', 'as', 'um', 'uma'], nl: ['de', 'het', 'een'], sv: ['en', 'ett', 'att'], no: ['en', 'ei', 'et', 'å'], da: ['en', 'et', 'at'], pl: [], ru: [], tr: [], id: [] };

const LG = {};
/* Analyse les cours d'une langue, une seule fois */
function langue(c) {
  if (LG[c]) return LG[c];
  const D = LG[c] = { c, lecons: {}, notes: [], verbes: null, scenes: [], histoires: [], episodes: [], culture: [], lettres: [], index: {}, mots: new Set() };
  const nomL = LANGUES[c].bas; let n = 0, part, i, d;
  const L = s => s.replace(/\{L\}/g, nomL);
  for (const l of brut('d-' + c).split('\n')) {
    if (!l.trim()) continue;
    if (l[0] === '#') { n = +l.slice(1); part = 'i'; i = d = 0; D.lecons[n] = { n, items: [], dial: [] }; continue; }
    if (l === '-') { part = 'd'; continue; }
    const S = SQ.lecons[n], X = D.lecons[n];
    if (part === 'i') {
      let t, alt = [], f, em = '', lit = '';
      if (n === 50) { const a = l.split('|'); t = a[0]; f = a[1]; lit = a[2]; }
      else { const a = l.split(' ~ '); t = a[0]; alt = a.slice(1); f = L(S.items[i].fr); em = S.items[i].em; }
      const it = { k: n + '.' + i, l: n, t, alt, fr: f, em, lit, nb: t.split(' ').length, phrase: /[.!?,:]$/.test(t) || t.split(' ').length > 4 };
      X.items.push(it); D.index[it.k] = it; i++;
    } else {
      const a = l.split('|');
      X.dial.push({ q: d % 2 ? 'B' : 'A', t: a[0], fr: n === 50 ? a[1] : L(S.dial[d]) }); d++;
    }
  }
  let sec, cur;
  for (const l of brut('d-' + c + 'plus').split('\n')) {
    if (!l.trim()) continue;
    if (/^@[A-Z]/.test(l)) { sec = l[1]; if (sec === 'L') D.lettres = l.slice(2).trim().split(/\s+/).filter(Boolean); if (sec === 'R' || sec === 'H') cur = -1; continue; }
    const a = l.slice(1).split('|');
    if (sec === 'G') {
      if (l[0] === '>') { cur = { id: D.notes.length, lecon: +a[0], titre: a[1], texte: '', ex: [], q: [] }; D.notes.push(cur); }
      else if (l[0] === '=') cur.ex.push({ t: a[0], fr: a[1] });
      else if (l[0] === '?') cur.q.push({ t: a[0], bon: a[1], faux: [a[2], a[3]], fr: a[4] });
      else cur.texte = l;
    } else if (sec === 'V') {
      if (l[0] === ':') D.verbes = { type: l[1], tetes: a.slice(1), liste: [] };
      else { const v = l.split('|'); D.verbes.liste.push({ inf: v[0], fr: v[1], f: D.verbes.type === 'P' ? v.slice(2) : [v[0]].concat(v.slice(2)) }); }
    } else if (sec === 'R') {
      if (l === '>') { cur++; const s = SQP.scenes[cur]; D.scenes.push({ id: cur, titre: s.titre, em: s.em, niv: s.niv, refs: s.refs, qui: s.qui, tours: [], fin: null }); }
      else { const s = SQP.scenes[cur], o = D.scenes[cur], v = l.split('|'); if (v.length === 3) { const t = s.tours[o.tours.length]; o.tours.push({ p: v[0], pfr: t.p, but: t.but, r: [{ t: v[1], fr: t.r[0] }, { t: v[2], fr: t.r[1] }] }); } else o.fin = { t: l, fr: s.fin }; }
    } else if (sec === 'H') {
      if (l[0] === '>') { cur++; const s = SQP.histoires[cur]; D.histoires.push({ id: cur, titre: l.slice(1), tfr: s.titre, em: s.em, niv: s.niv, phrases: [], q: s.q }); }
      else { const o = D.histoires[cur]; o.phrases.push({ t: l, fr: SQP.histoires[cur].phrases[o.phrases.length] }); }
    } else if (sec === 'E') {
      if (l[0] === '>') { cur = { id: D.episodes.length, titre: a[0], sous: a[1], seg: [] }; D.episodes.push(cur); }
      else if (l[0] === '=') cur.seg.push({ t: a[0], fr: a[1] });
      else cur.seg.push({ voix: l });
    } else if (sec === 'C') {
      if (l[0] === '>') { cur = { em: a[0], titre: a[1], texte: '' }; D.culture.push(cur); } else cur.texte = l;
    }
  }
  /* Vocabulaire connu de la langue : sert à distinguer une faute de frappe d'un autre mot */
  const ajoute = t => normer(t, c).split(' ').forEach(m => { if (m) D.mots.add(m); });
  for (const k in D.lecons) { D.lecons[k].items.forEach(x => { ajoute(x.t); x.alt.forEach(ajoute); }); D.lecons[k].dial.forEach(x => ajoute(x.t)); }
  D.notes.forEach(x => x.q.forEach(q => { ajoute(q.bon); q.faux.forEach(ajoute); }));
  if (D.verbes) D.verbes.liste.forEach(v => v.f.forEach(ajoute));
  /* Nombres en toutes lettres : la dictée vocale écrit souvent des chiffres */
  D.nombres = [];
  const N = [[4, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]], [20, [11, 12, 20, 30, 50, 100, 1000]]];
  N.forEach(([lec, vals]) => vals.forEach((v, j) => { const it = D.lecons[lec].items[j]; [it.t].concat(it.alt).forEach(t => D.nombres.push([plier(normer(t, c), c), String(v)])); }));
  D.nombres.sort((x, y) => y[0].length - x[0].length);
  return D;
}
/* Phrase qui résume une leçon (affichée dans le fil) */
function phraseCle(c, n) {
  const it = langue(c).lecons[n].items, p = it.filter(x => x.phrase && x.nb >= 2);
  if (p.length) return p.reduce((a, b) => Math.abs(b.t.length - 18) < Math.abs(a.t.length - 18) ? b : a);
  const q = it.slice(0, 3); return { t: q.map(x => x.t).join(', '), fr: q.map(x => x.fr).join(', '), k: null };
}
const niveauDe = n => SQ.niveaux.find(v => v.lecons.includes(n));
