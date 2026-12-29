/* ══════════ Le lecteur de séance ══════════ */
/* Texte dans la langue apprise */
function cib(t, o) {
  o = o || {}; const c = o.c || E.langue, x = ech(String(t).replace(/'/g, '’'));
  return '<span class="cib' + (o.cl ? ' ' + o.cl : '') + '" lang="' + Voix.accent(c) + '">' + x + '</span>' + (c === 'ru' && E.reglages.translit && !o.nu ? '<span class="translit" aria-hidden="true">' + ech(translit(t)) + '</span>' : '');
}
const btnSon = (t, o) => { o = o || {}; return '<button class="rond' + (o.cl ? ' ' + o.cl : '') + '" data-a="dire" data-t="' + ech(t) + '"' + (o.lent ? ' data-lent="1"' : '') + (o.q ? ' data-q="' + o.q + '"' : '') + ' aria-label="' + (o.lent ? 'Écouter lentement' : 'Écouter') + '">' + ic(o.lent ? 'lent' : 'son') + '</button>'; };
const enLangue = () => 'en ' + LANGUES[E.langue].bas;
const BRAVO = ['Exact !', 'Bien vu !', 'C\'est ça !', 'Parfait !', 'Très bien !'];

const Seance = {
  a: null, minuteur: null,
  lancer(p) {
    this.a = Object.assign({ i: 0, bons: 0, notes: 0, rates: [], sec: 0, vus: {}, langue: E.langue, sansMicro: false, sansSon: false, combo: 0 }, p);
    if (!this.a.exos.length) { this.a = null; toast('Rien à travailler ici pour le moment.'); return; }
    this.a.total = this.a.total || this.a.exos.length; this.e = { note: true };
    if (location.hash !== '#/seance') location.hash = '#/seance'; else this.montrer();
  },
  reprendre(o) { this.lancer(o); },
  montrer() { const s = $('#seance'); s.hidden = false; document.body.classList.add('fige'); this.poser(); },
  /* Fermer en gardant la progression de la leçon */
  fermer() {
    clearTimeout(this.minuteur); Voix.stop(); Jeux.arreter && Jeux.arreter(); const a = this.a; this.a = null; $('#seance').hidden = true; $('#seance').innerHTML = ''; document.body.classList.remove('fige');
    if (a && a.type === 'lecon' && !a.fini && a.i > 0 && E.langues[a.langue]) { E.langues[a.langue].encours = { lecon: a.lecon, titre: a.titre, type: 'lecon', exos: a.exos, i: a.i, total: a.total, bons: a.bons, notes: a.notes, rates: a.rates, sec: a.sec, vus: a.vus }; }
    if (a && a.type === 'serie' && !a.fini && a.i > 0 && E.langues[a.langue]) { const o = {}; ['type', 'serie', 'voie', 'cles', 'titre', 'retour', 'exos', 'i', 'total', 'bons', 'notes', 'rates', 'sec', 'vus'].forEach(x => { o[x] = a[x]; }); E.langues[a.langue].encserie = o; }
    if (a && !a.fini && a.sec > 20) noterActivite({ s: Math.round(a.sec - (a.secNote || 0)) }); else sauver();
  },
  exo() { return this.a.exos[this.a.i]; },
  poser() {
    const a = this.a, x = this.exo(); clearTimeout(this.minuteur); if (!x) return this.finir();
    if ((x.t === 'oral' && (a.sansMicro || Micro.mode() === 'non')) || (x.t === 'carte' && !motDe(x.k))) { a.exos.splice(a.i, 1); a.total = Math.max(1, a.total - 1); return this.poser(); }
    if (a.sansSon && x.t === 'dictee') x.t = 'ecrire'; if (a.sansSon && x.t === 'qcm' && x.sens === 'ecoute') x.sens = 'fr';
    this.t0 = Date.now(); this.e = {};
    const v = Exos[x.t](x, this.e), s = $('#seance');
    const p = Math.round(100 * a.i / a.exos.length);
    s.innerHTML = '<div class="s-tete"><button class="rond nu" data-a="quitterSeance" aria-label="Quitter">' + ic('fermer') + '</button><div class="barre" role="progressbar" aria-label="Avancement" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><i style="width:' + p + '%"></i></div><button class="rond nu" data-a="optionsSeance" aria-label="Options">' + ic('reglages') + '</button></div>' +
      '<div class="s-corps" id="s-corps"><h1 class="cons">' + (x.rev ? '<span class="encore">On y revient.</span> ' : '') + fr(v.cons) + '</h1>' + v.html + '</div><div class="s-pied" id="s-pied">' + (v.pied || '') + '</div>';
    soigner(s); $('#s-corps').scrollTop = 0; if (v.apres) v.apres(s);
  },
  pied(h) { $('#s-pied').innerHTML = h; soigner($('#s-pied')); enVue($('#oral')); },
  chrono() { this.a.sec += Math.min(75, (Date.now() - this.t0) / 1000); this.t0 = Date.now(); },
  /* Réponse donnée : retour coloré, mémorisation, reprise des erreurs en fin de séance */
  noter(ok, o) {
    o = o || {}; const a = this.a, x = this.exo(); if (this.e.note) return; this.e.note = true; this.chrono();
    if (!x.rev && !o.neutre) { a.notes++; if (ok) { a.bons++; a.combo++; } else { a.combo = 0; } }
    if (x.k && !x.rev && !o.neutre) { a.vus[x.k] = (a.vus[x.k] === undefined ? true : a.vus[x.k]) && ok; if (a.type === 'revision') { noterMot(x.k, ok); sauver(); } }
    if (!ok && !o.neutre) { if (x.k && !a.rates.includes(x.k)) a.rates.push(x.k); if (!x.rev && a.type !== 'test' && x.t !== 'oral' && x.t !== 'carte') a.exos.push(Object.assign({}, x, { rev: true })); }
    if (a.type === 'test') { a.reponses.push({ niv: x.niv, ok }); return this.suivant(); }
    if (o.direct) return this.suivant();
    bip(ok ? 'bon' : 'faux');
    const titre = o.titre || (ok ? (a.combo > 0 && a.combo % 5 === 0 && !x.rev ? a.combo + ' bonnes réponses de suite !' : auHasard(BRAVO)) : 'Pas tout à fait.');
    this.pied('<div class="retour ' + (ok ? 'ok' : 'ko') + '" role="status"><div class="r-txt"><p class="r-t">' + fr(titre) + '</p>' + (o.corps || '') + '</div>' + (o.dire ? btnSon(o.dire, { cl: 'clair' }) : '') + '</div><button class="btn plein ' + (ok ? 'b-ok' : 'b-ko') + '" data-a="suivant" id="b-suite">Continuer</button>');
    const auto = ok && E.reglages.suite && !o.lire;
    const son = o.dire && !a.sansSon && E.reglages.autoSon ? Voix.dire(o.dire) : pause(500);
    if (auto) { const j = a.i; const t = Date.now(); son.then(() => { this.minuteur = setTimeout(() => { if (this.a === a && a.i === j && this.e.note) this.suivant(); }, Math.max(350, 1100 - (Date.now() - t))); }); }
    try { if (!('ontouchstart' in window)) $('#b-suite').focus({ preventScroll: true }); } catch (e) { }
  },
  suivant() { const a = this.a; if (!a) return; clearTimeout(this.minuteur); Voix.stop(); if (!this.e.note) this.chrono(); a.i++; if (a.i >= a.exos.length) this.finir(); else this.poser(); },
  finir() {
    const a = this.a; if (a.fini) return; a.fini = true; const t = T(), pct = a.notes ? Math.round(100 * a.bons / a.notes) : 100, sec = Math.round(a.sec - (a.secNote || 0)); a.pct = pct;
    if (a.type === 'test') return Test.suite(a);
    a.avant = { serie: serie(), sem: seancesSemaine() }; let neufs = 0;
    if (a.type === 'lecon') {
      const l = t.lecons[a.lecon] || { n: 0, s: 0 }; t.lecons[a.lecon] = { f: Date.now(), n: l.n + 1, s: Math.max(l.s, pct) };
      neufs = ajouterMots(cours().lecons[a.lecon].items.map(i => i.k)); a.rates.forEach(k => { const m = t.mots[k]; if (m && m.n > 1) { m.n = Math.max(1, m.n - 1); m.du = numJour() + 1; } }); t.encours = null;
      noterActivite({ l: 1, s: sec, ok: a.bons, ko: a.notes - a.bons });
    } else if (a.type === 'serie') { neufs = ajouterMots(a.cles); if (t.encserie && t.encserie.serie === a.serie) t.encserie = null; noterActivite({ l: 1, s: sec, ok: a.bons, ko: a.notes - a.bons }); }
    else if (a.type === 'revision') noterActivite({ r: 1, s: sec, ok: a.bons, ko: a.notes - a.bons });
    else if (a.type === 'regle') { t.notes[a.note] = Math.max(t.notes[a.note] || 0, pct); noterActivite({ a: 1, s: sec }); }
    else noterActivite({ a: 1, s: sec });
    a.neufs = neufs; a.badges = verifierBadges(); bip('fin'); this.bilan();
  },
  bilan() {
    const a = this.a, s = $('#seance'), obj = E.objectif, sem = seancesSemaine(), se = serie(), D = cours();
    const lec = a.type === 'lecon' || a.type === 'serie', cles = a.type === 'lecon' ? D.lecons[a.lecon].items.map(i => i.k) : (a.type === 'serie' ? a.cles : [...new Set(Object.keys(a.vus))]);
    const titre = a.type === 'lecon' ? (a.pct === 100 ? 'Leçon sans faute !' : 'Leçon terminée') : (a.type === 'serie' ? a.cles.filter(k => !motDe(k).phrase).length + (a.pct === 100 ? ' mots sans faute !' : ' mots de plus') : a.type === 'revision' ? 'Révision terminée' : 'C\'est fait !');
    const suiv = a.type === 'lecon' ? prochaineLecon() : null, sser = a.type === 'serie' ? (etatSerie(a.serie).suite >= 0 ? a.serie : prochaineSerie(a.voie === 'theme' ? SM.series[a.serie].theme : null)) : null, ligne = cles.map(k => { const m = motDe(k); if (!m) return ''; const rate = a.rates.includes(k); return '<li class="' + (rate ? 'rate' : '') + '">' + btnSon(m.t) + '<div>' + cib(m.t) + '<span class="trad">' + fr(m.fr) + '</span></div>' + (rate ? '<span class="puce">à revoir</span>' : '') + '</li>'; }).join('');
    s.innerHTML = '<div class="s-tete"><button class="rond nu" data-a="finSeance" aria-label="Fermer">' + ic('fermer') + '</button><span></span></div><div class="s-corps bilan"><div class="bulle-fin"><p class="b-score">' + a.pct + '\u00A0%</p><p>de bonnes réponses du premier coup</p></div><h1>' + fr(titre) + '</h1>' +
      '<p class="doux">' + (a.neufs ? fr(pluriel(a.neufs, 'nouvelle entrée rejoint', 'nouvelles entrées rejoignent') + ' ton vocabulaire. Première révision demain.') : (a.type === 'revision' ? 'Les mots réussis reviendront plus tard, les autres dès demain.' : '')) + '</p>' +
      (lec || a.type === 'revision' ? '<div class="deux"><div><b>' + sem + ' sur ' + obj + '</b><span>séances cette semaine</span><div class="barre fine"><i style="width:' + Math.min(100, 100 * sem / obj) + '%"></i></div></div><div><b>' + pluriel(se, 'jour', 'jours') + '</b><span>de suite</span></div></div>' : '') +
      (a.badges || []).map(b => '<div class="badge-neuf"><span class="em">' + b[3] + '</span><div><b>' + fr(b[1]) + '</b><span>' + fr(b[2]) + '</span></div></div>').join('') + (a.extra || '') +
      (cles.length ? '<h2 class="petit">' + (lec ? 'Ce que tu sais dire maintenant' : 'Travaillé dans cette séance') + '</h2><ul class="liste-mots">' + ligne + '</ul>' : '') + '</div><div class="s-pied pile">' +
      (a.rates.length ? '<button class="btn creux" data-a="revoirErreurs">Reprendre ' + (a.rates.length > 1 ? 'mes ' + a.rates.length + ' erreurs' : 'mon erreur') + '</button>' : '') +
      (suiv ? '<button class="btn plein" data-a="lecon" data-n="' + suiv + '" data-direct="1">Leçon suivante</button>' : (sser ? '<button class="btn plein" data-a="jouerSerie" data-n="' + sser + '">Encore ' + nbSuite(sser) + ' mots : ' + fr(bas1(SM.series[sser].titre)) + '</button>' : '<button class="btn plein" data-a="finSeance">Terminer</button>')) + '</div>'; soigner(s);
  }
};

/* ── Barre de lettres spéciales, et clavier russe complet ── */
const CLAVIER_RU = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбюё'];
function barreLettres() {
  const c = E.langue; if (c === 'ru') return !E.reglages.frClavier ? '' : '<div class="clavier-ru" aria-label="Clavier russe">' + CLAVIER_RU.map((r, i) => '<div>' + [...r].map(x => '<button data-a="lettre" data-t="' + x + '" tabindex="-1">' + x + '</button>').join('') + (i === 2 ? '<button class="large" data-a="lettre" data-t="⌫" aria-label="Effacer" tabindex="-1">⌫</button>' : '') + '</div>').join('') + '<div><button class="espace" data-a="lettre" data-t=" " tabindex="-1">espace</button></div></div>';
  const L = cours().lettres; return L.length ? '<div class="lettres-sp" style="--n:' + (L.length > 10 ? Math.ceil(L.length / 2) : L.length) + '">' + L.map(x => '<button data-a="lettre" data-t="' + x + '" tabindex="-1">' + x + '</button>').join('') + '</div>' : '';
}
function inserer(ch, el) {
  const z = el || $('#saisie'); if (!z) return; let a = z.selectionStart, b = z.selectionEnd; if (a == null) a = b = z.value.length;
  if (ch === '⌫') { if (a === b && a > 0) a--; z.value = z.value.slice(0, a) + z.value.slice(b); } else { z.value = z.value.slice(0, a) + ch + z.value.slice(b); a += ch.length; }
  try { z.setSelectionRange(a, a); } catch (e) { } z.dispatchEvent(new Event('input', { bubbles: true }));
}
const champ = ph => '<input id="saisie" class="champ cib-champ" type="text" lang="' + Voix.accent(E.langue) + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="' + ech(typo(ph)) + '"' + (E.langue === 'ru' && E.reglages.frClavier ? ' inputmode="none"' : '') + ' aria-label="' + ech(typo(ph)) + '">' + barreLettres();
const image = it => it.em ? '<div class="image" aria-hidden="true">' + it.em + '</div>' : '';
const corps = (it) => '<p class="r-b">' + cib(it.t) + '</p><p class="r-f">' + fr(it.fr) + '</p>' + (it.lit ? '<p class="r-f">' + fr('Mot à mot : ' + it.lit) + '</p>' : '');

/* ══════════ Les exercices ══════════ */
const Exos = {
  decouvre(x) {
    const it = motDe(x.k), mic = Micro.mode() !== 'non' && !Seance.a.sansMicro;
    return {
      cons: it.phrase ? 'Une nouvelle phrase' : 'Un nouveau mot',
      html: '<div class="scene">' + image(it) + '<button class="bulle grande" data-a="dire" data-t="' + ech(it.t) + '">' + cib(it.t) + '</button><p class="trad-g">' + fr(it.fr) + '</p>' + (it.lit ? '<p class="doux">' + fr('Mot à mot : ' + it.lit) + '</p>' : '') + '<div class="outils">' + btnSon(it.t) + btnSon(it.t, { lent: 1 }) + (mic ? '<button class="rond" data-a="repeter" aria-label="Répéter à voix haute">' + ic('micro') + '</button>' : '') + '</div><div id="oral" class="oral" aria-live="polite"></div></div>',
      pied: '<button class="btn plein" data-a="vuMot">Continuer</button>',
      apres() { if (E.reglages.autoSon && !Seance.a.sansSon) Voix.dire(it.t); }
    };
  },
  qcm(x, e) {
    const it = motDe(x.k), s = x.sens, ch = x.choix.map(k => motDe(k)).filter(Boolean);
    const cons = { image: 'Choisis la bonne image', fr: it.phrase ? 'Que veut dire cette phrase ?' : 'Que veut dire ce mot ?', cible: 'Comment dit-on ' + enLangue() + ' ?', ecoute: 'Qu\'as-tu entendu ?' }[s];
    const tete = s === 'cible' ? '<p class="question">' + fr(it.fr) + '</p>' : (s === 'ecoute' ? '<div class="outils grand">' + btnSon(it.t, { cl: 'geant' }) + btnSon(it.t, { lent: 1 }) + '</div>' : '<button class="bulle" data-a="dire" data-t="' + ech(it.t) + '">' + cib(it.t) + '</button>');
    return {
      cons, html: tete + '<div class="' + (s === 'image' ? 'images' : 'choix') + '">' + ch.map(k => '<button data-a="choisir" data-k="' + k.k + '">' + (s === 'image' ? '<span class="em">' + k.em + '</span><span class="lg">' + fr(k.fr) + '</span>' : (s === 'fr' ? fr(k.fr) : cib(k.t))) + '</button>').join('') + '</div>',
      pied: Seance.a.type === 'test' ? '<button class="btn creux" data-a="saispas">Je ne sais pas</button>' : '',
      apres() { if (s !== 'cible' && (s === 'ecoute' || E.reglages.autoSon) && !Seance.a.sansSon) Voix.dire(it.t); }
    };
  },
  paires(x, e) {
    e.faits = 0; e.err = 0; e.g = null; e.d = null;
    const li = (k, cote) => { const m = motDe(k); return '<button data-a="paire" data-cote="' + cote + '" data-k="' + k + '">' + (cote === 'g' ? cib(m.t, { nu: 1 }) : fr(m.fr)) + '</button>'; };
    return { cons: 'Associe les paires', html: '<div class="paires"><div>' + x.g.map(k => li(k, 'g')).join('') + '</div><div>' + x.d.map(k => li(k, 'd')).join('') + '</div></div>' };
  },
  lettres(x, e) {
    const it = motDe(x.k), m = motNu(it, E.langue); e.pose = []; e.mot = m.mot; e.nb = [...m.mot].length;
    return { cons: 'Écris le mot avec les lettres', html: image(it) + '<p class="question">' + fr(it.fr) + '</p><div class="ligne-lettres">' + (m.art ? '<span class="art cib">' + ech(m.art) + '</span>' : '') + '<span id="cases">' + '<i class="case"></i>'.repeat(e.nb) + '</span></div><div class="tuiles">' + x.tuiles.map((l, i) => '<button class="tuile cib" data-a="tuile" data-i="' + i + '">' + ech(l) + '</button>').join('') + '</div>', pied: '<button class="btn creux" data-a="effacerLettres">Recommencer</button>' };
  },
  ordre(x, e) {
    const it = motDe(x.k); e.pose = [];
    return { cons: 'Remets la phrase dans l\'ordre', html: '<p class="question">' + fr(it.fr) + '</p><div class="ligne-mots" id="ligne" aria-live="polite"></div><div class="tuiles mots">' + x.tuiles.map((l, i) => '<button class="tuile cib" data-a="jeton" data-i="' + i + '">' + ech(l.replace(/'/g, '’')) + '</button>').join('') + '</div>', pied: '<button class="btn plein" data-a="verifierOrdre" id="b-ver" disabled>Vérifier</button>' };
  },
  trou(x) {
    const it = motDe(x.k), J = jetons(it.t);
    return { cons: 'Complète la phrase', html: '<div class="bulle phrase-trou">' + J.map((j, i) => i === x.i ? cib(j.replace(x.bon, '\u0001'), { nu: 1 }).replace('\u0001', '<span class="trou" id="trou">\u00A0</span>') : cib(j, { nu: 1 })).join(' ') + '</div><p class="trad-g">' + fr(it.fr) + '</p><div class="choix en-ligne">' + x.choix.map(m => '<button data-a="remplir" data-m="' + ech(m) + '">' + cib(m, { nu: 1 }) + '</button>').join('') + '</div>' };
  },
  ecrire(x) { const it = motDe(x.k); return { cons: 'Écris ' + enLangue(), html: image(it) + '<p class="question">' + fr(it.fr) + '</p>' + champ('Ta réponse'), pied: '<button class="btn plein" data-a="verifierEcrit" id="b-ver" disabled>Vérifier</button><button class="btn lien" data-a="saispas">Je ne sais pas</button>', apres() { focusSaisie(); } }; },
  dictee(x) { const it = motDe(x.k); return { cons: 'Écris ce que tu entends', html: '<div class="outils grand">' + btnSon(it.t, { cl: 'geant' }) + btnSon(it.t, { lent: 1 }) + '</div>' + champ('Ce que tu entends'), pied: '<button class="btn plein" data-a="verifierEcrit" id="b-ver" disabled>Vérifier</button><button class="btn lien" data-a="saispas">Je ne sais pas</button>', apres() { Voix.dire(it.t); focusSaisie(); } }; },
  oral(x, e) {
    const it = motDe(x.k); e.essais = 0;
    return {
      cons: x.cache ? 'Dis-le ' + enLangue() : 'Écoute, puis répète', html: '<div class="scene">' + image(it) + (x.cache ? '<p class="question">' + fr(it.fr) + '</p><button class="btn petit creux" data-a="voirModele">Voir la réponse</button><div id="modele" hidden>' : '<div id="modele">') + '<button class="bulle grande" data-a="dire" data-t="' + ech(it.t) + '">' + cib(it.t) + '</button>' + (x.cache ? '' : '<p class="trad-g">' + fr(it.fr) + '</p>') + '<div class="outils">' + btnSon(it.t) + btnSon(it.t, { lent: 1 }) + '</div></div><div id="oral" class="oral" aria-live="polite"></div></div>',
      pied: piedOral(), apres() { if (!x.cache && !Seance.a.sansSon) Voix.dire(it.t); }
    };
  },
  carte(x) {
    const it = motDe(x.k), m = T().mots[x.k] || { n: 1 };
    return { cons: 'Tu te souviens ?', html: '<div class="carte" id="carte"><div class="c-face">' + image(it) + '<p class="question">' + fr(it.fr) + '</p></div><div class="c-dos" id="c-dos" hidden><div class="bulle grande">' + cib(it.t) + '</div>' + (it.lit ? '<p class="doux">' + fr('Mot à mot : ' + it.lit) + '</p>' : '') + '<div class="outils">' + btnSon(it.t) + btnSon(it.t, { lent: 1 }) + '</div></div><p class="doux">Niveau ' + m.n + ' sur 6, ' + NOMS_NIV[m.n].toLowerCase() + '</p></div>', pied: '<button class="btn plein" data-a="retourner">Voir la réponse</button>' };
  },
  regle(x) {
    const g = cours().notes[x.g];
    return { cons: g.titre, html: '<div class="regle"><p>' + fr(g.texte) + '</p><ul>' + g.ex.map(v => '<li>' + btnSon(v.t) + '<div>' + cib(v.t) + '<span class="trad">' + fr(v.fr) + '</span></div></li>').join('') + '</ul></div>', pied: '<button class="btn plein" data-a="suivant">J\'ai compris</button>' };
  },
  quiz(x) {
    const q = cours().notes[x.g].q[x.q], ch = [q.bon].concat(q.faux);
    return { cons: 'Choisis ce qui convient', html: '<div class="bulle phrase-trou">' + cib(q.t, { nu: 1 }).replace('___', '<span class="trou" id="trou">\u00A0</span>') + '</div><p class="trad-g">' + fr(q.fr) + '</p><div class="choix en-ligne">' + x.ordre.map(i => '<button data-a="quiz" data-i="' + i + '">' + cib(ch[i], { nu: 1 }) + '</button>').join('') + '</div>', pied: Seance.a.type === 'test' ? '<button class="btn creux" data-a="saispas">Je ne sais pas</button>' : '' };
  },
  verbe(x) {
    const V = cours().verbes, v = V.liste[x.v], bon = v.f[x.p]; const tete = V.type === 'P' ? V.tetes[x.p] : V.tetes[x.p];
    return { cons: 'Trouve la bonne forme', html: '<p class="question">' + cib(v.inf) + '<span class="trad">' + fr(v.fr) + '</span></p><div class="bulle phrase-trou">' + (V.type === 'P' ? cib(tete, { nu: 1 }) : '<span>' + fr(tete) + '</span>') + ' <span class="trou" id="trou">\u00A0</span></div><div class="choix en-ligne">' + x.choix.map(m => '<button data-a="forme" data-m="' + ech(m) + '">' + cib(m, { nu: 1 }) + '</button>').join('') + '</div>' };
  },
  alpha(x) {
    const l = ALPHABET.find(z => z[0] === x.l);
    return { cons: 'Comment se lit cette lettre ?', html: '<div class="bulle geante">' + cib(l[0] + ' ' + l[0].toLowerCase(), { nu: 1 }) + '</div><div class="choix">' + x.choix.map(m => '<button data-a="alpha" data-m="' + ech(m) + '">' + fr(m) + '</button>').join('') + '</div>' };
  },
  dial(x, e) {
    const L = cours().lecons[x.l].dial; e.li = 0; e.err = 0;
    return { cons: 'Complète le dialogue', html: '<ol class="tchat" id="tchat"></ol><div id="dial-choix"></div>', apres() { avancerDialogue(x, e, L); } };
  }
};
function focusSaisie() { const z = $('#saisie'); if (z && !IOS) z.focus({ preventScroll: true }); }

/* ── Dialogue : les répliques arrivent une à une ── */
async function avancerDialogue(x, e, L) {
  const a = Seance.a, i = a.i, vivant = () => Seance.a === a && a.i === i && !e.note;
  while (vivant() && e.li < L.length) {
    const l = L[e.li], tr = x.trous.find(t => t.li === e.li), J = jetons(l.t);
    const ligne = document.createElement('li'); ligne.className = 'msg ' + (l.q === 'A' ? 'moi' : 'eux');
    ligne.innerHTML = '<button class="bulle" data-a="dire" data-q="' + l.q + '" data-t="' + ech(l.t) + '">' + (tr ? J.map((j, y) => y === tr.i ? cib(j.replace(tr.bon, '\u0001'), { nu: 1 }).replace('\u0001', '<span class="trou" id="trou">\u00A0</span>') : cib(j, { nu: 1 })).join(' ') : cib(l.t)) + '</button><span class="trad">' + fr(l.fr) + '</span>';
    $('#tchat').appendChild(ligne); ligne.scrollIntoView({ block: 'nearest' });
    if (tr) {
      const z = $('#dial-choix'); z.innerHTML = '<div class="choix en-ligne">' + tr.choix.map(m => '<button data-a="trouDialogue" data-m="' + ech(m) + '">' + cib(m, { nu: 1 }) + '</button>').join('') + '</div>'; z.scrollIntoView({ block: 'nearest' });
      await new Promise(r => { e.rep = r; }); if (!vivant()) return; z.innerHTML = '';
    }
    if (!a.sansSon) await Voix.replique(l.t, l.q); else await pause(700);
    e.li++;
  }
  if (vivant()) Seance.noter(e.err === 0, { titre: e.err ? 'Dialogue complété.' : 'Dialogue sans faute !', lire: true, corps: '<p class="r-f">Touche une réplique pour la réécouter.</p>' });
}

/* ── Exercices à voix haute ── */
function piedOral() {
  const comp = Micro.mode() === 'comparer';
  return '<button class="micro" data-a="parler" id="b-micro" aria-label="' + (comp ? 'Enregistrer ma voix' : 'Parler') + '">' + ic('micro') + '</button><p class="doux" id="aide-micro">' + (comp ? 'Touche, parle, puis touche encore' : 'Touche et parle') + '</p><button class="btn lien" data-a="pasMicro">Je ne peux pas parler maintenant</button>';
}
/* Le résultat d'un exercice oral doit rester visible au-dessus du bouton */
function enVue(z) { if (z && z.textContent.trim()) try { z.scrollIntoView({ block: 'nearest' }); } catch (e) { } }
/* Écoute ou enregistre, puis montre le résultat dans #oral. Renvoie {score} ou {auto} ou {erreur} */
async function epreuveOrale(cibles, zone, bouton) {
  if (Micro.mode() === 'comparer') return epreuveComparer(cibles[0], zone, bouton);
  bouton.classList.add('actif'); zone.innerHTML = '<p class="entendu">Je t\'écoute…</p>';
  const c = E.langue, r = await Micro.ecouter({ tag: Voix.accent(c), partiel: t => { if (document.contains(zone)) zone.innerHTML = '<p class="entendu">' + cib(t, { nu: 1 }) + '</p>'; }, assez: v => meilleurOral(cibles, v.filter(Boolean), c).score >= .8 });
  if (document.contains(bouton)) bouton.classList.remove('actif');
  if (r.erreur) {
    const m = { dictee: 'La reconnaissance vocale n\'est pas disponible. Vérifie que la dictée est active dans Réglages, Général, Clavier. En attendant, on passe à l\'enregistrement.', refus: 'Le micro est bloqué. Autorise-le dans les réglages de l\'iPhone, ou passe cet exercice.', rien: 'Je n\'ai rien entendu. Rapproche le téléphone et réessaie.', sourd: 'L\'iPhone n\'a rien transmis. On passe à l\'enregistrement : écoute-toi et compare.', network: 'La reconnaissance vocale demande une connexion. On passe à l\'enregistrement.', 'audio-capture': 'Aucun micro trouvé.', absent: 'La reconnaissance vocale n\'est pas disponible ici.' }[r.erreur] || 'La reconnaissance vocale n\'est pas disponible pour cette langue. On passe à l\'enregistrement.';
    if (!['refus', 'rien'].includes(r.erreur)) Micro.repli = true;
    zone.innerHTML = '<p class="alerte">' + fr(m) + '</p>'; enVue(zone); return { erreur: r.erreur };
  }
  const b = meilleurOral(cibles, r.textes, c);
  zone.innerHTML = '<p class="mots-oraux">' + b.mots.map(m => '<span class="' + (m.ok ? 'bon' : 'rate') + '">' + cib(m.m, { nu: 1 }) + '</span>').join(' ') + '</p><p class="doux">Entendu : ' + cib(b.entendu, { nu: 1 }) + '</p>'; enVue(zone);
  return { score: b.score, cible: b.cible };
}
let prise = null;
async function epreuveComparer(cible, zone, bouton) {
  if (prise) { prise.stop(); return { enCours: true }; }
  const p = await Micro.enregistrer(); if (p.erreur) { zone.innerHTML = '<p class="alerte">' + fr(p.erreur === 'refus' ? 'Le micro est bloqué. Autorise-le dans les réglages de l\'iPhone, ou passe cet exercice.' : 'L\'enregistrement n\'est pas possible ici.') + '</p>'; return { erreur: p.erreur }; }
  prise = p; bouton.classList.add('actif'); zone.innerHTML = '<p class="entendu">J\'enregistre… touche encore pour arrêter.</p>';
  const r = await p.fini; prise = null; if (document.contains(bouton)) bouton.classList.remove('actif'); if (r.erreur) { zone.innerHTML = '<p class="alerte">Rien n\'a été enregistré. Réessaie.</p>'; return { erreur: 'rien' }; }
  zone.innerHTML = '<div class="compare"><button class="btn petit" data-a="dire" data-t="' + ech(cible) + '">' + ic('son') + ' Le modèle</button><button class="btn petit" data-a="ecouterPrise" data-u="' + ech(r.url) + '">' + ic('son') + ' Ma voix</button></div>'; enVue(zone);
  pause(300).then(() => { if (!document.contains(zone)) return; const p = Voix.dire(cible), moi = Voix.tour; p.then(() => { if (Voix.tour === moi && document.contains(zone)) ecouterUrl(r.url); }); }); return { auto: true };
}
