/* ══════════ Parler : conversations, dialogues, prononciation ══════════ */
Vues.parler = () => {
  const D = cours(), t = T(), mode = Micro.mode(), dl = Object.keys(t.lecons).map(Number).filter(n => n < 50).sort((a, b) => b - a);
  return tete('Parler', null, puceLangue()) + (mode === 'reco' ? '' : '<aside class="avis"><p>' + fr(mode === 'comparer' ? 'Ton téléphone n\'offre pas la reconnaissance vocale ici : tu t\'enregistres, puis tu compares avec le modèle.' : 'Le micro est désactivé. Tu peux répondre par écrit, ou le réactiver dans les réglages.') + '</p></aside>') +
    '<h2>Conversations</h2><p class="doux">' + fr('Ton interlocuteur parle, tu réponds avec tes mots, à l\'oral ou par écrit.') + '</p><div class="scenes">' + D.scenes.map(s => { const r = t.scenes[s.id]; return '<a href="#/scene/' + s.id + '"><span class="em">' + s.em + '</span><span><b>' + fr(s.titre) + '</b><small>' + fr('Niveau ' + s.niv + (r ? ', meilleur résultat ' + r.s + ' sur 5' : ', 5 échanges')) + '</small></span>' + ic('suite') + '</a>'; }).join('') + '</div>' +
    '<h2>Prononciation</h2><nav class="liens"><button data-a="prononcer">' + ic('micro') + '<span><b>Dix phrases à voix haute</b><small>' + fr('Choisies dans tes leçons, corrigées mot par mot') + '</small></span>' + ic('suite') + '</button><a href="#/episode/0">' + ic('casque') + '<span><b>' + fr(D.episodes[0].titre) + '</b><small>' + fr(D.episodes[0].sous) + '</small></span>' + ic('suite') + '</a></nav>' +
    '<h2>Rejouer un dialogue</h2>' + (dl.length ? '<nav class="liens">' + dl.slice(0, 6).map(n => '<a href="#/dialogues/' + n + '"><span class="em">' + SQ.lecons[n].em + '</span><span><b>' + fr(SQ.lecons[n].titre) + '</b><small>Choisis ton rôle</small></span>' + ic('suite') + '</a>').join('') + '</nav>' + (dl.length > 6 ? '<p class="doux">' + fr('Les autres dialogues sont dans la fiche de chaque leçon.') + '</p>' : '') : '<p class="vide">Les dialogues des leçons terminées apparaîtront ici.</p>');
};
A.prononcer = () => {
  if (Micro.mode() === 'non') return toast('Active d\'abord le micro dans les réglages.');
  const t = T(), D = cours(); let l = motsActifs().map(k => motDe(k)).filter(m => m.phrase && m.nb >= 2); if (l.length < 10) for (let n = 1; n <= 6; n++) D.lecons[n].items.forEach(m => { if (m.phrase && m.nb >= 2 && !l.includes(m)) l.push(m); });
  Seance.lancer({ type: 'oral', titre: 'Prononciation', exos: melange(l).slice(0, 10).map(m => ({ t: 'oral', k: m.k })), retour: '#/parler' });
};

/* ── Conversation : un scénario écrit, des réponses libres ── */
let Conv = null;
const VIDES = { en: 'a an the to is am are i you we it in on at of for and my please do would like', es: 'el la los las un una de a en y es soy por para que me con mi favor quiero', it: 'il la lo i le un una di a in e è per che mi con mio favore vorrei sono', de: 'der die das ein eine einen ich sie du ist und in zu bitte möchte mit', pt: 'o a os as um uma de em e é por para que me com meu favor eu queria', nl: 'de het een ik u je is en in van graag wil alstublieft voor', sv: 'en ett jag du är och i på för tack vill ha skulle vilja', no: 'en et ei jeg du er og i på for takk vil gjerne ha', da: 'en et jeg du er og i på for tak vil gerne have', pl: 'i w na z do proszę jest to nie się mam', ru: 'и в на с у я вы это не пожалуйста мне', tr: 'bir ve bu mi mı lütfen ben için', id: 'dan di ke yang saya itu ini tolong mau ada' };
Vues.scene = p => {
  const s = cours().scenes[+p[0]]; if (!s) return Vues.parler();
  if (!Conv || Conv.id !== s.id || Conv.c !== E.langue) Conv = { id: s.id, c: E.langue, i: -1, fil: [], aide: E.reglages.aide, bons: 0, essais: 0, fini: false };
  const c = Conv, tour = s.tours[c.i];
  if (c.i < 0) return tete(s.titre, '#/parler') + '<div class="scene"><div class="image">' + s.em + '</div><p class="doux">' + fr('Tu parles avec : ' + s.qui.charAt(0).toLowerCase() + s.qui.slice(1) + '. Réponds avec tes mots : plusieurs réponses sont acceptées.') + '</p></div>' + segment('aide', [[true, 'Avec des idées de réponse'], [false, 'Sans aide']], E.reglages.aide) + '<div class="pile"><button class="btn plein" data-a="convDebut">Commencer</button></div><p class="doux note">' + fr('Les conversations suivent des scénarios écrits à l\'avance. Ce n\'est pas une intelligence artificielle : elle reconnaît les réponses qui ont du sens dans la situation.') + '</p>';
  return tete(s.titre, '#/parler', '<button class="rond nu" data-a="convRecommencer" aria-label="Recommencer">' + ic('arriere') + '</button>') + '<ol class="tchat conv" id="tchat">' + c.fil.map(m => '<li class="msg ' + (m.moi ? 'moi' : 'eux') + (m.genre ? ' ' + m.genre : '') + '"><button class="bulle" data-a="dire" data-q="' + (m.moi ? 'A' : 'B') + '" data-t="' + ech(m.t) + '">' + cib(m.t) + '</button>' + (m.fr ? '<span class="trad">' + fr(m.fr) + '</span>' : '') + (m.note ? '<span class="note-conv">' + m.note + '</span>' : '') + '</li>').join('') + '</ol>' +
    (c.fini ? '<div class="bulle-fin"><p class="b-score">' + c.bons + ' sur ' + s.tours.length + '</p><p>réponses comprises du premier coup</p></div><div class="pile"><button class="btn plein" data-a="convGarder">Garder ces phrases dans mes révisions</button><button class="btn creux" data-a="convRecommencer">Recommencer</button><a class="btn lien" href="#/parler">Terminer</a></div>' :
      '<div class="repondre"><p class="but">' + ic('ampoule') + fr(tour.but) + '</p>' + (E.reglages.aide || c.indice ? '<div class="idees">' + tour.r.map((r, i) => '<button data-a="convIdee" data-i="' + i + '">' + cib(r.t, { nu: 1 }) + '<small>' + fr(r.fr) + '</small></button>').join('') + '</div>' : '<button class="btn lien" data-a="convIndice">Montre-moi des idées</button>') + '<div class="saisie-conv"><input class="champ" id="saisie-conv" lang="' + Voix.accent(E.langue) + '" placeholder="' + ech(typo('Écris ta réponse')) + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send">' + (Micro.mode() === 'reco' ? '<button class="rond plein" data-a="convMicro" aria-label="Répondre à voix haute">' + ic('micro') + '</button>' : '') + '<button class="rond" data-a="convEnvoyer" aria-label="Envoyer">' + ic('suite') + '</button></div>' + (E.langue === 'ru' && E.reglages.frClavier ? barreLettres() : '') + '<div id="oral" class="oral" aria-live="polite"></div></div>');
};
Vues.scene.apres = () => { const z = $('#tchat'); if (z && z.lastElementChild) z.lastElementChild.scrollIntoView({ block: 'nearest' }); };
function convDire(t, f) { Conv.fil.push({ t, fr: f }); }
function convSuite() {
  const s = cours().scenes[Conv.id]; Conv.i++; Conv.essais = 0; Conv.indice = false; let t;
  if (Conv.i >= s.tours.length) { t = s.fin; Conv.fini = true; Conv.i = s.tours.length; const r = T().scenes[s.id] || { s: 0 }; T().scenes[s.id] = { s: Math.max(r.s, Conv.bons), f: Date.now() }; noterActivite({ a: 1, s: Math.min(600, Math.round((Date.now() - Conv.t0) / 1000)) }); const b = verifierBadges(); if (b.length) toast('Nouveau badge : ' + b[0][1]); bip('fin'); convDire(t.t, t.fr); }
  else { t = s.tours[Conv.i]; convDire(t.p, t.pfr); t = { t: t.p }; }
  peindre(); return Voix.replique(t.t, 'B');
}
A.convDebut = () => { Conv.t0 = Date.now(); convSuite(); };
A.convRecommencer = () => { Voix.stop(); Conv = null; peindre(); };
A.convIndice = () => { Conv.indice = true; peindre(); };
A.convIdee = el => { const r = cours().scenes[Conv.id].tours[Conv.i].r[+el.dataset.i]; convRepondre([r.t], 'idee'); };
A.convEnvoyer = () => { const z = $('#saisie-conv'); if (z && z.value.trim()) convRepondre([z.value.trim()], 'ecrit'); };
A.convMicro = async el => {
  if (Conv.occupe) return; Conv.occupe = true; el.classList.add('actif'); const z = $('#oral'), s = cours().scenes[Conv.id], tour = s.tours[Conv.i]; z.innerHTML = '<p class="entendu">Je t\'écoute…</p>';
  const r = await Micro.ecouter({ tag: Voix.accent(E.langue), max: 11000, partiel: t => { if (document.contains(z)) z.innerHTML = '<p class="entendu">' + cib(t, { nu: 1 }) + '</p>'; }, assez: v => meilleurOral(tour.r.map(x => x.t), v.filter(Boolean), E.langue).score >= .85 });
  if (!Conv) return; Conv.occupe = false; if (document.contains(el)) el.classList.remove('actif');
  if (r.erreur) { if (r.erreur === 'refus') toast('Le micro est bloqué. Tu peux répondre par écrit.'); else if (r.erreur === 'rien') toast('Je n\'ai rien entendu. Réessaie, ou écris ta réponse.'); else { Micro.repli = true; toast(r.erreur === 'dictee' ? 'Vérifie que la dictée est active dans Réglages, Général, Clavier. En attendant, écris ta réponse.' : 'L\'iPhone n\'a rien transmis. Écris ta réponse, ou ouvre Bagou dans Safari pour parler.'); } return peindre(); }
  convRepondre(r.textes, 'oral');
};
/* La réponse a-t-elle du sens ici ? Modèle reconnu, sinon mots utiles du thème */
function comprendre(textes, s, tour) {
  const c = E.langue, b = meilleurOral(tour.r.map(r => r.t), textes, c); if (b.score >= .62) return { ok: true, fin: b.score >= .9, cible: b.cible, texte: b.entendu };
  const vides = new Set((VIDES[c] || '').split(' ').map(x => plier(normer(x, c)))), utiles = new Set(), D = cours();
  const met = t => plier(normer(t, c)).split(/[\s']/).forEach(m => { if (m.length >= 2 && !vides.has(m)) utiles.add(m); }); tour.r.forEach(r => met(r.t));
  const ferme = /^(Dis si|Réponds|Donne le nombre|Accepte)/.test(tour.but); if (ferme) { [6, 7].forEach(i => met(D.lecons[1].items[i].t)); if (/nombre/.test(tour.but)) D.lecons[4].items.forEach(i => met(i.t)); } else s.refs.forEach(n => D.lecons[n].items.forEach(i => { if (!i.phrase) met(i.t); }));
  /* Question ouverte (prénom, métier, loisir...) : on accepte toute réponse bâtie comme le modèle */
  if (/prénom|viens\.|travail ou|loisir|parcours|raison|qualit|Pose une question/.test(tour.but)) {
    const tous = new Set([].concat(...tour.r.map(r => plier(normer(r.t, c)).split(/[\s']/)))), non = plier(normer(D.lecons[1].items[7].t, c));
    for (const t of textes) { const m = plier(normer(t, c)).split(/[\s']/).filter(Boolean); if (m[0] !== non && ((m.length >= 2 && m.some(x => tous.has(x))) || (m.length <= 2 && /prénom|viens|loisir|qualit/.test(tour.but)))) return { ok: true, fin: false, cible: tour.r[0].t, texte: t }; }
  }
  for (const t of textes) { const m = plier(normer(t, c)).split(/[\s']/).filter(x => x.length >= 2 && !vides.has(x)); if (m.some(x => utiles.has(x) || [...utiles].some(u => u.length >= 5 && proche(u, x) >= .8))) return { ok: true, fin: false, cible: tour.r[0].t, texte: t }; }
  return { ok: false, cible: b.cible || tour.r[0].t, texte: textes[0] };
}
function convRepondre(textes, voie) {
  const s = cours().scenes[Conv.id], tour = s.tours[Conv.i], r = voie === 'idee' ? { ok: true, fin: true, cible: textes[0], texte: textes[0] } : comprendre(textes, s, tour), mod = tour.r.find(x => x.t === r.cible) || tour.r[0]; Voix.stop();
  if (r.ok) {
    if (Conv.essais === 0 && voie !== 'idee') Conv.bons++; const pareil = normer(r.texte, E.langue) === normer(mod.t, E.langue);
    Conv.fil.push({ moi: true, t: pareil ? mod.t : r.texte, fr: pareil ? mod.fr : '', note: pareil ? '' : fr(r.fin ? 'Très bien. Modèle : ' : 'Compris ! On peut aussi dire : ') + cib(mod.t, { nu: 1 }) }); bip('bon'); return convSuite();
  }
  Conv.essais++; const pard = cours().lecons[10].items[3]; Conv.fil.push({ moi: true, t: r.texte, genre: 'rate' }); bip('faux');
  if (Conv.essais >= 2) { Conv.indice = true; Conv.fil.push({ t: pard.t, fr: pard.fr, note: fr('Essaie par exemple : ') + cib(mod.t, { nu: 1 }) }); } else Conv.fil.push({ t: pard.t, fr: pard.fr });
  peindre(); Voix.replique(pard.t, 'B');
}
A.convGarder = () => { const t = T(); let n = 0; cours().scenes[Conv.id].tours.forEach(x => x.r.forEach(r => { if (!t.perso.some(p => p.t === r.t) && !Object.values(cours().index).some(i => normer(i.t, E.langue) === normer(r.t, E.langue))) { const id = 'p' + (Date.now() + n).toString(36); t.perso.push({ id, t: r.t, fr: r.fr }); t.mots[id] = { n: 1, du: numJour() + 1, ok: 0, ko: 0 }; n++; } })); sauver(); toast(n ? pluriel(n, 'phrase ajoutée', 'phrases ajoutées') + ' à ton vocabulaire.' : 'Tu les as déjà toutes.'); };

/* ── Rejouer un dialogue de leçon en choisissant son rôle ── */
let Role = null;
Vues.dialogues = p => {
  const n = +p[0], L = cours().lecons[n] && cours().lecons[n].dial; if (!L || !L.length) return Vues.parler();
  if (!Role || Role.n !== n || Role.c !== E.langue) Role = { n, c: E.langue, q: null, i: 0, notes: [] };
  const r = Role; if (!r.q) return tete(SQ.lecons[n].titre, '#/parler') + '<ol class="tchat">' + L.map(d => '<li class="msg ' + (d.q === 'A' ? 'moi' : 'eux') + '"><button class="bulle" data-a="dire" data-q="' + d.q + '" data-t="' + ech(d.t) + '">' + cib(d.t) + '</button><span class="trad">' + fr(d.fr) + '</span></li>').join('') + '</ol><p class="doux">Quel rôle veux-tu jouer ?</p><div class="deux-btn"><button class="btn plein" data-a="role" data-q="A">Je commence</button><button class="btn creux" data-a="role" data-q="B">Je réponds</button></div>';
  return tete(SQ.lecons[n].titre, '#/parler') + '<ol class="tchat" id="tchat">' + L.slice(0, r.i + 1).map((d, i) => '<li class="msg ' + (d.q === r.q ? 'moi' : 'eux') + '"><button class="bulle" data-a="dire" data-q="' + d.q + '" data-t="' + ech(d.t) + '">' + cib(d.t) + '</button><span class="trad">' + fr(d.fr) + (r.notes[i] !== undefined ? ' <b class="' + (r.notes[i] >= .6 ? 'vert' : 'rouge') + '">' + (r.notes[i] >= .8 ? 'Bien dit' : r.notes[i] >= .6 ? 'Compris' : 'À retravailler') + '</b>' : '') + '</span></li>').join('') + '</ol>' +
    (r.i >= L.length ? '<div class="pile"><button class="btn plein" data-a="roleFin">Changer de rôle</button><a class="btn creux" href="#/parler">Terminer</a></div>' : (L[r.i].q === r.q ? '<div class="repondre"><p class="but">À toi : lis ta réplique.</p>' + (Micro.mode() === 'non' ? '' : '<button class="micro" data-a="roleParler" aria-label="Parler">' + ic('micro') + '</button>') + '<div id="oral" class="oral" aria-live="polite"></div><button class="btn creux" data-a="roleSuite">Réplique suivante</button></div>' : ''));
};
Vues.dialogues.apres = () => { const z = $('#tchat'); if (z && z.lastElementChild) z.lastElementChild.scrollIntoView({ block: 'nearest' }); };
async function roleAvancer() { const r = Role, L = cours().lecons[r.n].dial; peindre(); while (Role === r && r.i < L.length && L[r.i].q !== r.q) { await Voix.replique(L[r.i].t, L[r.i].q); if (Role !== r) return; r.i++; peindre(); } if (Role === r && r.i >= L.length) { noterActivite({ a: 1, s: 45 }); bip('fin'); } }
A.role = el => { Role.q = el.dataset.q; Role.i = 0; Role.notes = []; roleAvancer(); };
A.roleSuite = () => { Role.i++; roleAvancer(); };
A.roleFin = () => { Role = { n: Role.n, c: E.langue, q: Role.q === 'A' ? 'B' : 'A', i: 0, notes: [] }; roleAvancer(); };
A.roleParler = async el => { const r = Role, i = r.i, d = cours().lecons[r.n].dial[i], x = await epreuveOrale([d.t], $('#oral'), el); if (Role !== r || r.i !== i || x.enCours) return; if (x.erreur) return; if (x.score !== undefined) { r.notes[i] = x.score; if (x.score >= .6) { await pause(900); if (Role === r && r.i === i) A.roleSuite(); } } };
