/* ══════════ Les cinq onglets ══════════ */
const ONGLETS = [['apprendre', 'Apprendre', 'bulle'], ['reviser', 'Réviser', 'cartes'], ['parler', 'Parler', 'micro'], ['explorer', 'Explorer', 'boussole'], ['moi', 'Moi', 'moi']];
const Vues = {};
function habiller() {
  const c = E.langue ? LANGUES[E.langue].coul : '#241C5C', sombre = E.reglages.theme === 'sombre' || (E.reglages.theme === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches), r = document.documentElement;
  r.dataset.theme = sombre ? 'sombre' : 'clair'; r.dataset.taille = E.reglages.taille;
  const v = sombre ? { '--l': c, '--l-t': teinte(c, '#ffffff', .52), '--l-d': teinte(c, '#17132E', .72), '--l-f': teinte(c, '#000000', .22), '--l-l': teinte(c, '#17132E', .45) } : { '--l': c, '--l-t': teinte(c, '#000000', .12), '--l-d': teinte(c, '#ffffff', .88), '--l-f': teinte(c, '#000000', .2), '--l-l': teinte(c, '#ffffff', .62) };
  for (const k in v) r.style.setProperty(k, v[k]); const m = $('meta[name="theme-color"]'); if (m) m.content = c;
}
function peindre() {
  habiller(); if (!E.pret) { $('#nav').hidden = true; return Accueil1.peindre(); }
  const h = location.hash || '#/apprendre', p = h.slice(2).split('/'); let v = p[0] || 'apprendre';
  if (v === 'seance') { if (Seance.a) return; v = 'apprendre'; }
  if (!Vues[v]) v = 'apprendre'; const onglet = ONGLETS.some(o => o[0] === v) ? v : ({ mots: 'reviser', dico: 'reviser', scene: 'parler', dialogues: 'parler', reglages: 'moi', badges: 'moi', aide: 'moi' }[v] || 'explorer');
  $('#nav').hidden = false; $('#nav').innerHTML = ONGLETS.map(o => '<a href="#/' + o[0] + '"' + (o[0] === onglet ? ' aria-current="page"' : '') + '>' + ic(o[2]) + '<span>' + o[1] + '</span>' + (o[0] === 'reviser' && motsDus().length ? '<b class="pastille">' + Math.min(99, motsDus().length) + '</b>' : '') + '</a>').join('');
  const z = $('#vue'), meme = z.dataset.h === h; z.innerHTML = Vues[v](p.slice(1).map(decodeURIComponent)); soigner(z); z.dataset.h = h; z.className = 'v-' + v; if (!meme) window.scrollTo(0, 0); if (Vues[v].apres) Vues[v].apres(p.slice(1));
}
const tete = (t, retour, plus) => '<header class="tete">' + (retour ? '<a class="rond nu" href="' + retour + '" aria-label="Retour">' + ic('retour') + '</a>' : '') + '<h1>' + fr(t) + '</h1>' + (plus || '') + '</header>';
const puceLangue = () => '<button class="puce-l" data-a="langues" aria-label="Changer de langue"><span class="em">' + drapeau(E.langue) + '</span>' + LANGUES[E.langue].nom + ic('bas') + '</button>';
function drapeau(c) { const a = Voix.accent(c); return { 'en-US': '🇺🇸', 'es-MX': '🇲🇽', 'pt-PT': '🇵🇹', 'nl-BE': '🇧🇪' }[a] || LANGUES[c].flag; }

/* ── Apprendre : le parcours est une conversation qui s'allonge ── */
const TRISTE = /malade|\bmal\b|fièvre|volé|perdu|accident|secours|urgent|police|ambulance|problème|peur|ennuyeux|rembours|marche pas|fonctionne pas|allergique|vide|fumer|oublié|médicament/i;
function phraseDuJour() {
  const p = prochaineLecon() || NB_LECONS, haut = Math.max(4, Math.min(NB_LECONS, p + 2)), bas = Math.max(1, haut - 14), l = []; for (let n = bas; n <= haut; n++) cours().lecons[n].items.forEach(i => { if (i.phrase && i.nb >= 2 && !TRISTE.test(i.fr)) l.push(i); });
  return l[(numJour() * 7 + CODES.indexOf(E.langue)) % l.length];
}
Vues.apprendre = () => {
  const t = T(), ph = phraseDuJour(), suiv = prochaineLecon(), dus = motsDus().length, sem = seancesSemaine(), s = serie(), D = cours(), enc = t.encours;
  const fil = SQ.niveaux.map(v => {
    const nf = v.lecons.filter(n => t.lecons[n]).length, acquis = v.n < t.depart;
    return '<li class="jalon" id="niv-' + v.n + '"><h2>Niveau ' + v.n + '\u00A0: ' + fr(v.titre.charAt(0).toLowerCase() + v.titre.slice(1)) + '</h2><p>' + v.cecr + ', ' + (nf === v.lecons.length ? 'terminé' : (nf ? nf + ' leçons sur ' + v.lecons.length : (acquis ? 'passé grâce au test' : v.lecons.length + ' leçons'))) + '</p>' + (nf === v.lecons.length ? '<button class="btn petit creux" data-a="attestation" data-n="' + v.n + '">Mon attestation</button>' : '') + '</li>' +
      v.lecons.map(n => { const S = SQ.lecons[n], l = t.lecons[n], k = phraseCle(E.langue, n);
        if (l) return '<li class="msg moi"><button class="bulle" data-a="lecon" data-n="' + n + '">' + cib(k.t, { nu: 1 }) + '<span class="sous">' + fr(S.titre) + '</span></button></li>';
        if (n === suiv) return '<li class="msg eux suivante" id="suivante"><button class="bulle" data-a="lecon" data-n="' + n + '"><span class="em">' + S.em + '</span><span class="tit">' + fr(S.titre) + '</span><span class="sous">' + fr(pluriel(D.lecons[n].items.length, 'mot', 'mots et phrases') + ', environ 8 minutes') + '</span></button></li>';
        return '<li class="msg eux a-venir"><button class="bulle" data-a="lecon" data-n="' + n + '"><span class="em">' + S.em + '</span><span class="tit">' + fr(S.titre) + '</span></button></li>'; }).join('');
  }).join('');
  return '<section class="hero"><div class="h-barre">' + puceLangue() + '<a class="h-serie" href="#/moi" aria-label="' + s + ' jours de suite">' + ic('flamme') + s + '</a><a class="h-obj" href="#/moi" aria-label="' + sem + ' séances sur ' + E.objectif + ' cette semaine">' + anneau(sem / E.objectif) + sem + '/' + E.objectif + '</a></div>' +
    '<button class="h-phrase" data-a="dire" data-t="' + ech(ph.t) + '">' + cib(ph.t) + '<span class="h-trad">' + fr(ph.fr) + '</span><span class="h-son">' + ic('son') + 'La phrase du jour</span></button></section>' +
    bandeauInstall() + bandeauCode() +
    '<section class="agir">' + (enc ? '<button class="btn plein" data-a="reprendre">Reprendre «\u00A0' + fr(enc.titre) + '\u00A0»</button>' : (suiv ? '<button class="btn plein" data-a="jouerLecon" data-n="' + suiv + '">' + (Object.keys(t.lecons).length ? 'Continuer\u00A0: ' : 'Commencer\u00A0: ') + fr(SQ.lecons[suiv].titre.charAt(0).toLowerCase() + SQ.lecons[suiv].titre.slice(1)) + '</button>' : '<p class="doux">Tu as terminé toutes les leçons. Bravo ! Garde le rythme avec les révisions et les conversations.</p>')) +
    (dus ? '<button class="btn creux" data-a="reviser">Réviser ' + pluriel(Math.min(dus, E.reglages.tailleRev), 'mot', 'mots') + (dus > E.reglages.tailleRev ? ' sur ' + dus : '') + '</button>' : '') + boutonSerie('creux') + '</section><ol class="fil">' + fil + '</ol>';
};
function boutonSerie(cl) {
  if (!aDesSeries()) return ''; const e = T().encserie, n = prochaineSerie();
  if (e) return '<button class="btn ' + cl + '" data-a="reprendreSerie">Reprendre «\u00A0' + fr(e.titre) + '\u00A0»</button>';
  return n ? '<button class="btn ' + cl + '" data-a="jouerSerie" data-n="' + n + '">' + nbSuite(n) + ' mots de plus\u00A0: ' + fr(bas1(SM.series[n].titre)) + '</button>' : '';
}
const anneau = p => { p = borne(p, 0, 1); return '<svg class="anneau" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle class="p" cx="12" cy="12" r="9" stroke-dasharray="' + (56.55 * p).toFixed(1) + ' 57"/></svg>'; };
function bandeauInstall() { if (!IOS || INSTALLEE() || E.conseils.install) return ''; return '<aside class="avis"><p><b>Installe Bagou sur ton écran d\'accueil</b> pour l\'ouvrir en plein écran et garder ta progression au même endroit.</p><div><button class="btn petit" data-a="guideInstall">Voir comment</button><button class="btn petit lien" data-a="masquer" data-c="install">Plus tard</button></div></aside>'; }
function bandeauCode() { const s = lireSec(); if (!s.actif || s.h || E.conseils.code || !total('l')) return ''; return '<aside class="avis"><p><b>Tu utilises encore le code de départ.</b> Choisis le tien, cela prend dix secondes.</p><div><button class="btn petit" data-a="changerCode">Changer le code</button><button class="btn petit lien" data-a="masquer" data-c="code">Plus tard</button></div></aside>'; }
A.masquer = el => { E.conseils[el.dataset.c] = 1; sauver(); peindre(); };
A.langues = () => {
  const miennes = CODES.filter(c => E.langues[c]), autres = CODES.filter(c => !E.langues[c]);
  const li = c => { const t = E.langues[c], n = t ? Object.keys(t.lecons).length : 0; return '<button class="ligne-l' + (c === E.langue ? ' ici' : '') + '" data-a="prendreLangue" data-c="' + c + '" style="--c:' + LANGUES[c].coul + '"><span class="em">' + drapeau(c) + '</span><span><b>' + LANGUES[c].nom + '</b><small>' + (t ? (n ? pluriel(n, 'leçon faite', 'leçons faites') : 'Pas encore commencé') : LANGUES[c].soi + (aDesSeries(c) ? ', 3\u202F000 mots' : '')) + '</small></span>' + (c === E.langue ? ic('oui') : '') + '</button>'; };
  feuille('<div class="langues">' + miennes.map(li).join('') + '</div>' + (autres.length ? '<h3>Ajouter une langue</h3><div class="langues">' + autres.map(li).join('') + '</div>' : ''), { titre: 'Mes langues' });
};
A.prendreLangue = el => { const c = el.dataset.c, neuve = !E.langues[c]; fermerFeuille(); choisirLangue(c); if (neuve) proposerTest(); };
function proposerTest() { feuille('<p class="doux">' + fr('Si tu as déjà des bases, un petit test te place au bon endroit. Il s\'arrête dès que ça devient trop difficile.') + '</p><div class="pile"><button class="btn plein" data-a="debutant">Je débute</button><button class="btn creux" data-a="lancerTest">J\'ai des bases, je fais le test</button></div>', { titre: LANGUES[E.langue].nom + ' : par où commencer ?' }); }
A.debutant = () => { T().depart = 1; sauver(); fermerFeuille(); peindre(); };
/* Fiche d'une leçon */
function ficheLecon(n) {
  const S = SQ.lecons[n], L = cours().lecons[n], l = T().lecons[n], v = niveauDe(n), g = cours().notes.filter(x => x.lecon === n), enc = T().encours && T().encours.lecon === n;
  feuille('<p class="doux">' + (l ? fr('Terminée le ' + dateFr(l.f) + ', meilleur score ' + l.s + ' %.') : fr('Niveau ' + v.n + ', ' + THEMES[S.theme][0].toLowerCase() + (g.length ? '. Point de grammaire : ' + g.map(x => x.titre.charAt(0).toLowerCase() + x.titre.slice(1)).join(' ; ') : '') + '.')) + '</p><div class="pile">' + (enc ? '<button class="btn plein" data-a="reprendre">Reprendre où j\'en étais</button>' : '') + '<button class="btn ' + (enc ? 'creux' : 'plein') + '" data-a="jouerLecon" data-n="' + n + '">' + (l ? 'Refaire la leçon' : (enc ? 'Recommencer au début' : 'Commencer la leçon')) + '</button><button class="btn creux" data-a="mainsLibres" data-n="' + n + '">' + ic('casque') + ' Écouter sans les mains</button></div><h3>Dans cette leçon</h3><ul class="liste-mots">' + L.items.map(i => '<li>' + btnSon(i.t) + '<div>' + cib(i.t) + '<span class="trad">' + fr(i.fr) + '</span></div></li>').join('') + '</ul>' + (l && L.dial.length ? '<h3>Le dialogue</h3><ol class="tchat">' + L.dial.map(d => '<li class="msg ' + (d.q === 'A' ? 'moi' : 'eux') + '"><button class="bulle" data-a="dire" data-q="' + d.q + '" data-t="' + ech(d.t) + '">' + cib(d.t) + '</button><span class="trad">' + fr(d.fr) + '</span></li>').join('') + '</ol>' : ''), { titre: S.titre });
}

/* Fiche d'une série de mots */
function ficheSerie(n) {
  const S = SM.series[n], s = etatSerie(n), it = cours().series[n].items, enc = T().encserie && T().encserie.serie === n, nb = s.suite >= 0 ? s.parts[s.suite].filter(x => !x.phrase).length : 0;
  feuille('<p class="doux">' + fr(s.su ? (s.su >= s.total ? 'Les ' + s.total + ' mots sont dans tes révisions.' : s.su + ' mots sur ' + s.total + ' sont dans tes révisions.') : s.total + ' mots et ' + (it.length - s.total) + ' phrases, en deux séances de cinq minutes.') + '</p><div class="pile">' +
    (enc ? '<button class="btn plein" data-a="reprendreSerie">Reprendre où j\'en étais</button>' : '') + (s.suite >= 0 ? '<button class="btn ' + (enc ? 'creux' : 'plein') + '" data-a="jouerSerie" data-n="' + n + '">Apprendre ' + (s.suite ? 'les ' + nb + ' suivants' : nb + ' mots') + '</button>' : '<button class="btn plein" data-a="jouerSerie" data-n="' + n + '" data-p="0">Refaire la première moitié</button><button class="btn creux" data-a="jouerSerie" data-n="' + n + '" data-p="1">Refaire la seconde moitié</button>') +
    '<button class="btn creux" data-a="mainsLibres" data-n="' + n + '">' + ic('casque') + ' Écouter sans les mains</button></div><h3>Dans cette série</h3><ul class="liste-mots">' + it.map(i => '<li>' + btnSon(i.t) + '<div>' + cib(i.t) + '<span class="trad">' + fr(i.fr) + '</span></div>' + (i.em ? '<span class="em">' + i.em + '</span>' : '') + '</li>').join('') + '</ul>', { titre: S.titre });
}
/* Vocabulaire par thème */
Vues.vocab = p => {
  if (!aDesSeries()) return Vues.explorer(); const th = themeMots(p[0]);
  if (th) return tete(th.titre, '#/vocab') + '<nav class="liens">' + th.series.map(n => { const s = etatSerie(n); return '<button data-a="serie" data-n="' + n + '"><span class="em">' + SM.series[n].em + '</span><span><b>' + fr(SM.series[n].titre) + '</b><small>' + (s.su ? s.su + ' sur ' + s.total + ' appris' : s.total + ' mots') + '</small></span>' + ic(s.suite < 0 ? 'oui' : 'suite') + '</button>'; }).join('') + '</nav>';
  const su = nbMotsSus(), nb = motsDe(E.langue).size;
  return tete('Vocabulaire', '#/explorer') + '<section class="compte"><p class="gros">' + milliers(su) + '</p><p>' + (su > 1 ? 'mots appris' : 'mot appris') + ' sur ' + milliers(nb) + ', ' + enLangue() + '</p><div class="barre"><i style="width:' + (100 * su / nb).toFixed(1) + '%"></i></div>' + boutonSerie('plein') + '</section><h2>Choisir un thème</h2><div class="themes">' +
    SM.themes.map(x => { const e = x.series.map(n => etatSerie(n)), a = e.reduce((s, y) => s + y.su, 0), b = e.reduce((s, y) => s + y.total, 0); return '<a href="#/vocab/' + x.id + '"><span class="em">' + x.em + '</span><b>' + fr(x.titre) + '</b><small>' + (a ? a + ' sur ' + b : b + ' mots') + '</small></a>'; }).join('') + '</div>';
};

/* ── Réviser ── */
Vues.reviser = () => {
  const d = motsDus().length, a = motsActifs(), t = T(), par = [0, 0, 0, 0, 0, 0, 0]; a.forEach(k => par[t.mots[k].n]++); const mx = Math.max(1, ...par), mic = Micro.mode() !== 'non';
  const modes = [['cartes', 'cartes', 'Cartes', 'Retourne, puis juge-toi'], ['ecoute', 'son', 'Écoute', 'Reconnais ce que tu entends'], ['oral', 'micro', 'Oral', mic ? 'Dis-le à voix haute' : 'Micro désactivé'], ['ecriture', 'crayon', 'Écriture', 'Écris de mémoire']];
  const demain = a.filter(k => t.mots[k].du === numJour() + 1).length;
  return tete('Réviser', null, puceLangue()) + '<section class="compte"><p class="gros">' + d + '</p><p>' + (d ? (d > 1 ? 'mots et phrases à revoir aujourd\'hui' : 'mot à revoir aujourd\'hui') : (a.length ? 'Rien à revoir aujourd\'hui.' + (demain ? ' Demain : ' + demain + '.' : '') : 'Tes mots arriveront ici après la première leçon.')) + '</p><button class="btn plein" data-a="reviser" data-m="melange"' + (a.length ? '' : ' disabled') + '>' + (d ? 'Réviser maintenant' : 'S\'entraîner quand même') + '</button></section>' +
    '<h2>Choisir une compétence</h2><div class="modes">' + modes.map(m => '<button data-a="reviser" data-m="' + m[0] + '"' + (a.length ? '' : ' disabled') + '>' + ic(m[1]) + '<b>' + m[2] + '</b><small>' + fr(m[3]) + '</small></button>').join('') + '</div>' +
    '<h2>Mots par séance</h2>' + segment('tailleRev', [[10, '10'], [15, '15'], [25, '25'], [40, '40']], E.reglages.tailleRev) +
    '<h2>Solidité de ma mémoire</h2><div class="niveaux" role="img" aria-label="Répartition des mots par niveau">' + par.slice(1).map((n, i) => '<div><i style="height:' + Math.round(4 + 104 * n / mx) + 'px"></i><b>' + n + '</b><span>' + NOMS_NIV[i + 1] + '</span></div>').join('') + '</div><p class="doux">' + fr('Chaque bonne réponse éloigne la prochaine révision : 1, 4, 7, 14, 60, puis 180 jours.') + '</p>' +
    '<nav class="liens"><a href="#/mots">' + ic('livre') + '<span><b>Mon vocabulaire</b><small>' + pluriel(a.length, 'entrée', 'entrées') + '</small></span>' + ic('suite') + '</a><a href="#/dico">' + ic('chercher') + '<span><b>Dictionnaire</b><small>Tout le contenu des cours</small></span>' + ic('suite') + '</a></nav>';
};
let filtreMots = 'tous', texteMots = '', limiteMots = 300;
Vues.mots = () => {
  const t = T(), n = numJour(); let l = Object.keys(t.mots).filter(k => motDe(k)).filter(k => filtreMots === 'masques' ? t.mots[k].x : !t.mots[k].x);
  const F = { tous: () => true, dus: k => t.mots[k].du <= n, favoris: k => t.mots[k].fav, fragiles: k => t.mots[k].n <= 2, ancres: k => t.mots[k].n >= 5, perso: k => k[0] === 'p', masques: () => true }; l = l.filter(F[filtreMots]);
  if (texteMots) { const q = plier(normer(texteMots, E.langue)); l = l.filter(k => { const m = motDe(k); return plier(normer(m.t, E.langue)).includes(q) || plier(normer(m.fr, 'fr')).includes(q); }); }
  l.sort((a, b) => motDe(a).l - motDe(b).l);
  return tete('Mon vocabulaire', '#/reviser', '<button class="rond nu" data-a="nouveauMot" aria-label="Ajouter un mot">' + ic('plus') + '</button>') + '<div class="recherche">' + ic('chercher') + '<input class="champ" id="q-mots" type="search" placeholder="Chercher un mot" value="' + ech(texteMots) + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div><div class="filtres">' + [['tous', 'Tous'], ['dus', 'À revoir'], ['favoris', 'Favoris'], ['fragiles', 'Fragiles'], ['ancres', 'Solides'], ['perso', 'Mes ajouts'], ['masques', 'Masqués']].map(f => '<button data-a="filtrer" data-f="' + f[0] + '" aria-pressed="' + (filtreMots === f[0]) + '">' + f[1] + '</button>').join('') + '</div><div id="res">' +
    (l.length ? '<ul class="liste-mots cliquable">' + l.slice(0, limiteMots).map(k => { const m = motDe(k), s = t.mots[k]; return '<li>' + btnSon(m.t) + '<button data-a="ficheMot" data-k="' + k + '">' + cib(m.t, { nu: 1 }) + '<span class="trad">' + fr(m.fr) + '</span></button><span class="jauge" aria-label="Niveau ' + s.n + ' sur 6">' + [1, 2, 3, 4, 5, 6].map(i => '<i' + (i <= s.n ? ' class="p"' : '') + '></i>').join('') + '</span></li>'; }).join('') + '</ul>' + (l.length > limiteMots ? '<div class="pile"><button class="btn creux" data-a="plusDeMots">Voir les suivants (' + milliers(l.length - limiteMots) + ')</button></div>' : '') : '<p class="vide">' + fr(texteMots ? 'Aucun mot ne correspond.' : ({ tous: 'Termine une leçon, ou ajoute un mot avec le bouton plus.', dus: 'Rien à revoir aujourd\'hui.', favoris: 'Ouvre un mot et touche l\'étoile pour le retrouver ici.', perso: 'Ajoute tes propres mots avec le bouton plus.' }[filtreMots] || 'Rien ici pour le moment.')) + '</p>') + '</div>';
};
/* Change la liste sans recréer le champ : le clavier de l'iPhone reste ouvert */
const relister = v => { const d = document.createElement('div'); d.innerHTML = Vues[v]([]); const n = d.querySelector('#res'), a = $('#res'); if (n && a) { soigner(n); a.replaceWith(n); } };
Vues.mots.apres = () => { const q = $('#q-mots'); if (q) q.oninput = () => { texteMots = q.value; relister('mots'); }; };
A.filtrer = el => { filtreMots = el.dataset.f; limiteMots = 300; peindre(); };
A.plusDeMots = () => { limiteMots += 300; relister('mots'); };
A.ficheMot = el => {
  const k = el.dataset.k, m = motDe(k), s = T().mots[k], j = s ? s.du - numJour() : 0;
  feuille('<div class="scene">' + image(m) + '<div class="bulle grande">' + cib(m.t) + '</div><p class="trad-g">' + fr(m.fr) + '</p>' + (m.lit ? '<p class="doux">' + fr('Mot à mot : ' + m.lit) + '</p>' : '') + '<div class="outils">' + btnSon(m.t) + btnSon(m.t, { lent: 1 }) + '</div></div>' + (m.alt.length ? '<p class="doux">On dit aussi : ' + m.alt.map(x => cib(x, { nu: 1 })).join(', ') + '</p>' : '') + (s ? '<p class="doux">' + fr('Niveau ' + s.n + ' sur 6, ' + NOMS_NIV[s.n].toLowerCase() + '. ' + (s.x ? 'Masqué des révisions.' : (j <= 0 ? 'À revoir aujourd\'hui.' : 'À revoir ' + (j === 1 ? 'demain' : 'dans ' + j + ' jours') + '.')) + (s.ok + s.ko ? ' ' + pluriel(s.ok, 'réussite', 'réussites') + ', ' + pluriel(s.ko, 'erreur', 'erreurs') + '.' : '')) + '</p><div class="pile"><button class="btn creux" data-a="favori" data-k="' + k + '">' + ic('etoile') + (s.fav ? ' Retirer des favoris' : ' Mettre en favori') + '</button><button class="btn creux" data-a="masquerMot" data-k="' + k + '">' + (s.x ? 'Remettre dans les révisions' : 'Masquer des révisions') + '</button>' + (m.perso ? '<button class="btn lien danger" data-a="supprimerMot" data-k="' + k + '">Supprimer ce mot</button>' : '<button class="btn lien" data-a="signaler" data-k="' + k + '">Signaler une erreur</button>') + '</div>' : '<div class="pile"><button class="btn plein" data-a="apprendreMot" data-k="' + k + '">Ajouter à mes révisions</button></div>'), { titre: m.perso ? 'Mon mot' : (m.l > 1000 ? SM.series[m.l].titre : 'Leçon ' + m.l + ' : ' + SQ.lecons[m.l].titre) });
};
A.favori = el => { const s = T().mots[el.dataset.k]; s.fav = !s.fav; sauver(); fermerFeuille(); toast(s.fav ? 'Ajouté aux favoris.' : 'Retiré des favoris.'); peindre(); };
A.masquerMot = el => { const s = T().mots[el.dataset.k]; if (s.x) delete s.x; else s.x = 1; sauver(); fermerFeuille(); toast(s.x ? 'Masqué. Tu le retrouveras dans « Masqués ».' : 'De retour dans tes révisions.'); peindre(); };
A.apprendreMot = el => { ajouterMots([el.dataset.k]); T().mots[el.dataset.k].du = numJour(); sauver(); fermerFeuille(); toast('Ajouté à tes révisions.'); peindre(); };
A.supprimerMot = async el => { const k = el.dataset.k; if (!await confirmer('Supprimer ce mot ?', 'Il disparaîtra de ton vocabulaire et de tes révisions.', 'Supprimer', 'danger')) return; T().perso = T().perso.filter(p => p.id !== k); delete T().mots[k]; sauver(); peindre(); };
A.nouveauMot = () => { feuille('<label class="etiq" for="n-t">Le mot ou la phrase ' + enLangue() + '</label><input class="champ" id="n-t" lang="' + Voix.accent(E.langue) + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><label class="etiq" for="n-f">Sa traduction en français</label><input class="champ" id="n-f" autocomplete="off"><div class="pile"><button class="btn plein" data-a="enregistrerMot">Ajouter à mon vocabulaire</button></div>', { titre: 'Ajouter un mot' }); };
A.enregistrerMot = () => { const t = $('#n-t').value.trim(), f = $('#n-f').value.trim(); if (!t || !f) return toast('Remplis les deux cases.'); const id = 'p' + Date.now().toString(36); T().perso.push({ id, t: t.slice(0, 160), fr: f.slice(0, 160) }); T().mots[id] = { n: 1, du: numJour(), ok: 0, ko: 0 }; sauver(); fermerFeuille(); toast('Mot ajouté. Il arrive dès ta prochaine révision.'); filtreMots = 'perso'; if (location.hash !== '#/mots') location.hash = '#/mots'; else peindre(); };
let texteDico = '';
Vues.dico = () => {
  const D = cours(), q = plier(normer(texteDico, E.langue)); let l = [];
  if (q.length >= 1) { l = Object.values(D.index).filter(m => plier(normer(m.t, E.langue)).includes(q) || plier(normer(m.fr, 'fr')).includes(q) || m.alt.some(a => plier(normer(a, E.langue)).includes(q))); const p = m => { const a = plier(normer(m.fr, 'fr')).replace(/^(le|la|les|un|une|l') ?/, ''), b = plier(sansArticle(normer(m.t, E.langue), E.langue).r); return a === q || b === q ? 0 : (a.startsWith(q) || b.startsWith(q) ? 1 : 2); }; l.sort((a, b) => p(a) - p(b)); }
  const lec = q.length >= 2 ? Object.values(SQ.lecons).filter(x => plier(normer(x.titre, 'fr')).includes(q)) : [];
  return tete('Dictionnaire', '#/reviser') + '<div class="recherche">' + ic('chercher') + '<input class="champ" id="q-dico" type="search" placeholder="' + ech(typo('En français ou ' + enLangue())) + '" value="' + ech(texteDico) + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div><div id="res">' + (lec.length ? '<nav class="liens">' + lec.map(x => '<button data-a="lecon" data-n="' + x.n + '"><span class="em">' + x.em + '</span><span><b>' + fr(x.titre) + '</b><small>Leçon ' + x.n + '</small></span>' + ic('suite') + '</button>').join('') + '</nav>' : '') + (l.length ? '<ul class="liste-mots cliquable">' + l.slice(0, 60).map(m => '<li>' + btnSon(m.t) + '<button data-a="ficheMot" data-k="' + m.k + '">' + cib(m.t, { nu: 1 }) + '<span class="trad">' + fr(m.fr) + '</span></button></li>').join('') + '</ul>' : '<p class="vide">' + fr(q ? 'Rien trouvé dans les cours. Tu peux l\'ajouter toi-même dans « Mon vocabulaire ».' : pluriel(Object.keys(D.index).length, 'entrée', 'entrées') + ' à explorer : tape un mot, par exemple « gare ».') + '</p>') + '</div>';
};
Vues.dico.apres = () => { const q = $('#q-dico'); if (!q) return; q.oninput = () => { texteDico = q.value; relister('dico'); }; };
