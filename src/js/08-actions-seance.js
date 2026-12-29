/* ══════════ Gestes : exercices ══════════ */
const A = {};                                         /* toutes les actions, par nom */
A.fermerFeuille = () => fermerFeuille();
A.dire = el => { const t = el.dataset.t; if (el.dataset.q) Voix.replique(t, el.dataset.q, { el }); else Voix.dire(t, { lent: !!el.dataset.lent, el, fr: !!el.dataset.fr, c: el.dataset.c }); };
A.suivant = () => Seance.suivant();
A.vuMot = () => { Seance.chrono(); Seance.e.note = true; Seance.suivant(); };
A.quitterSeance = async () => {
  const a = Seance.a; if (!a) { $('#seance').hidden = true; return; }
  if ((a.type === 'lecon' || a.type === 'serie') && a.i > 0 && !a.fini) { if (!await confirmer(a.type === 'lecon' ? 'Quitter la leçon ?' : 'Quitter la série ?', 'Ta place est gardée : tu pourras reprendre au même endroit.', 'Quitter')) return; }
  else if (a.i > 0 && !a.fini && !await confirmer('Quitter la séance ?', a.type === 'revision' ? 'Les mots déjà révisés sont enregistrés.' : 'Cette séance ne sera pas gardée.', 'Quitter')) return;
  sortirSeance();
};
function sortirSeance() { const r = (Seance.a && Seance.a.retour) || '#/apprendre'; Seance.fermer(); if (location.hash === '#/seance') location.replace(r); peindre(); }
A.finSeance = () => sortirSeance();
A.revoirErreurs = () => {
  const a = Seance.a, D = a.rates.slice(); const exos = []; D.forEach(k => { const it = motDe(k); if (!it) return; exos.push({ t: 'decouvre', k }); exos.push(it.phrase && ordonnable(it) ? exoOrdre(it) : exoQcm(it, 'cible')); });
  Seance.lancer({ type: 'erreurs', titre: 'Mes erreurs', exos, retour: a.retour });
};
A.optionsSeance = () => {
  const a = Seance.a, il = (k, t, d, v) => '<button class="ligne-r" role="switch" aria-checked="' + v + '" data-a="' + k + '"><span><b>' + fr(t) + '</b><small>' + fr(d) + '</small></span><i class="inter"></i></button>';
  feuille('<div class="groupe">' + il('basculeMicro', 'Je peux parler', 'Garder les exercices à voix haute', !a.sansMicro) + il('basculeSon', 'Je peux écouter', 'Garder les exercices d\'écoute et le son', !a.sansSon) + '</div><p class="doux">Vitesse des voix</p>' + segment('vitesse', [[.7, 'Lente'], [.85, 'Posée'], [1, 'Normale'], [1.15, 'Rapide']], E.reglages.vitesse) + (Seance.exo() && Seance.exo().k ? '<div class="pile"><button class="btn lien" data-a="signaler" data-k="' + Seance.exo().k + '">Signaler une erreur dans cette phrase</button></div>' : ''), { titre: 'Options de la séance' });
};
A.basculeMicro = el => { Seance.a.sansMicro = !Seance.a.sansMicro; el.setAttribute('aria-checked', !Seance.a.sansMicro); if (Seance.a.sansMicro && Seance.exo() && Seance.exo().t === 'oral') { fermerFeuille(); Seance.poser(); } };
A.basculeSon = el => { Seance.a.sansSon = !Seance.a.sansSon; el.setAttribute('aria-checked', !Seance.a.sansSon); if (Seance.a.sansSon) Voix.stop(); };
function segment(cle, opts, val) { return '<div class="segment" role="radiogroup">' + opts.map(o => '<button role="radio" aria-checked="' + (String(o[0]) === String(val)) + '" data-a="regler" data-c="' + cle + '" data-v="' + ech(o[0]) + '">' + fr(o[1]) + '</button>').join('') + '</div>'; }

/* Phrases douteuses : notées sur le téléphone, à partager quand on veut les faire corriger */
A.signaler = el => { const m = motDe(el.dataset.k); if (!m) return; E.signale = (E.signale || []).filter(x => x.k !== m.k || x.c !== E.langue).concat([{ c: E.langue, k: m.k, t: m.t, fr: m.fr, d: Date.now() }]).slice(-200); sauver(); fermerFeuille(); toast('C\'est noté. La liste est dans Moi, Aide.'); };
A.partagerSignale = async () => { const t = 'Phrases à vérifier dans Bagou :\n' + (E.signale || []).map(x => '- ' + LANGUES[x.c].nom + ', ' + bas1(nomUnite(+x.k.split('.')[0])) + ' : « ' + x.t + ' » pour « ' + x.fr + ' »').join('\n'); try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(t); toast('Liste copiée.'); } catch (e) { toast('Copie impossible sur cet appareil.', 'ko'); } };
A.viderSignale = () => { E.signale = []; sauver(); peindre(); };
/* Choix multiples */
function marquer(sel, bon, choisi) { $$(sel).forEach(b => { b.disabled = true; if (bon(b)) b.classList.add('juste'); else if (b === choisi) b.classList.add('faux'); else b.classList.add('pale'); }); }
A.choisir = el => { const x = Seance.exo(); if (Seance.e.note) return; const it = motDe(x.k), ok = el.dataset.k === x.k; if (Seance.a.type !== 'test') marquer('[data-a="choisir"]', b => b.dataset.k === x.k, el); Seance.noter(ok, { dire: it.t, corps: ok && x.sens === 'fr' ? '' : corps(it) }); };
A.quiz = el => { const x = Seance.exo(); if (Seance.e.note) return; const q = cours().notes[x.g].q[x.q], ok = el.dataset.i === '0', plein = q.t.replace('___', q.bon); if (Seance.a.type !== 'test') { marquer('[data-a="quiz"]', b => b.dataset.i === '0', el); $('#trou').textContent = q.bon; $('#trou').classList.add('plein'); } Seance.noter(ok, { dire: plein, corps: '<p class="r-b">' + cib(plein) + '</p>' }); };
A.remplir = el => { const x = Seance.exo(); if (Seance.e.note) return; const it = motDe(x.k), ok = el.dataset.m === x.bon; marquer('[data-a="remplir"]', b => b.dataset.m === x.bon, el); $('#trou').textContent = x.bon; $('#trou').classList.add('plein'); Seance.noter(ok, { dire: it.t, corps: ok ? '' : corps(it) }); };
A.forme = el => { const x = Seance.exo(); if (Seance.e.note) return; const V = cours().verbes, v = V.liste[x.v], bon = v.f[x.p], ok = el.dataset.m === bon; marquer('[data-a="forme"]', b => b.dataset.m === bon, el); $('#trou').textContent = bon; $('#trou').classList.add('plein'); const t = V.type === 'P' ? V.tetes[x.p].split(',')[0] + ' ' + bon : bon; Seance.noter(ok, { dire: t, corps: '<p class="r-b">' + cib(t) + '</p>' }); };
A.alpha = el => { const x = Seance.exo(); if (Seance.e.note) return; const l = ALPHABET.find(z => z[0] === x.l), ok = el.dataset.m === l[1]; marquer('[data-a="alpha"]', b => b.dataset.m === l[1], el); Seance.noter(ok, { dire: l[2], corps: '<p class="r-b">' + cib(l[2]) + '</p><p class="r-f">' + fr(l[3]) + '</p>' }); };
A.saispas = () => { const x = Seance.exo(); if (Seance.e.note) return; if (x.t === 'quiz') return Seance.noter(false, { corps: '' }); const it = motDe(x.k); $$('.choix button,.images button').forEach(b => { b.disabled = true; }); Seance.noter(false, { titre: 'La réponse :', dire: it.t, corps: corps(it) }); };

/* Paires */
A.paire = el => {
  const e = Seance.e, x = Seance.exo(), c = el.dataset.cote; if (el.disabled || e.note) return;
  if (e[c]) e[c].classList.remove('pris'); if (e[c] === el) { e[c] = null; return; }
  e[c] = el; el.classList.add('pris'); if (c === 'g' && !Seance.a.sansSon) Voix.dire(motDe(el.dataset.k).t);
  if (!e.g || !e.d) return; const g = e.g, d = e.d; e.g = e.d = null;
  if (g.dataset.k === d.dataset.k) { [g, d].forEach(b => { b.classList.remove('pris'); b.classList.add('juste'); b.disabled = true; }); e.faits++; bip('tic'); if (e.faits === x.ks.length) Seance.noter(e.err <= 1, { titre: e.err ? pluriel(e.err, 'hésitation', 'hésitations') + ', toutes les paires sont trouvées.' : 'Toutes les paires du premier coup !' }); }
  else { e.err++; [g, d].forEach(b => { b.classList.remove('pris'); b.classList.add('faux'); setTimeout(() => b.classList.remove('faux'), 450); }); }
};

/* Lettres et mots à placer */
function dessinerLettres() { const e = Seance.e, x = Seance.exo(); $('#cases').innerHTML = Array.from({ length: e.nb }, (_, i) => i < e.pose.length ? '<button class="case pleine cib" data-a="oterLettre" data-i="' + i + '">' + ech(x.tuiles[e.pose[i]]) + '</button>' : '<i class="case"></i>').join(''); $$('.tuiles .tuile').forEach((b, i) => { b.disabled = e.pose.includes(i); }); }
A.tuile = el => {
  const e = Seance.e, x = Seance.exo(); if (e.note || e.pose.length >= e.nb) return; e.pose.push(+el.dataset.i); dessinerLettres(); if (e.pose.length < e.nb) return;
  const it = motDe(x.k), mot = e.pose.map(i => x.tuiles[i]).join(''), ok = normer(mot, E.langue) === normer(e.mot, E.langue); $$('.case').forEach(c => { c.classList.add(ok ? 'juste' : 'faux'); c.disabled = true; }); $$('.tuile').forEach(b => { b.disabled = true; }); Seance.noter(ok, { dire: it.t, corps: ok ? '' : corps(it) });
};
A.oterLettre = el => { if (Seance.e.note) return; Seance.e.pose.splice(+el.dataset.i, 1); dessinerLettres(); };
A.effacerLettres = () => { if (Seance.e.note) return; Seance.e.pose = []; dessinerLettres(); };
function dessinerOrdre() { const e = Seance.e, x = Seance.exo(); $('#ligne').innerHTML = e.pose.map((t, i) => '<button class="tuile cib" data-a="oterJeton" data-i="' + i + '">' + ech(x.tuiles[t].replace(/'/g, '’')) + '</button>').join(''); $$('.tuiles .tuile').forEach((b, i) => { b.disabled = e.pose.includes(i); }); $('#b-ver').disabled = !e.pose.length; }
A.jeton = el => { if (Seance.e.note) return; Seance.e.pose.push(+el.dataset.i); dessinerOrdre(); };
A.oterJeton = el => { if (Seance.e.note) return; Seance.e.pose.splice(+el.dataset.i, 1); dessinerOrdre(); };
A.verifierOrdre = () => { const e = Seance.e, x = Seance.exo(), it = motDe(x.k), c = E.langue, s = normer(e.pose.map(i => x.tuiles[i]).join(' '), c), ok = [it.t].concat(it.alt).some(t => normer(t, c) === s); $$('.tuile').forEach(b => { b.disabled = true; }); $('#ligne').classList.add(ok ? 'juste' : 'faux'); Seance.noter(ok, { dire: it.t, corps: ok ? '' : corps(it) }); };

/* Réponses tapées */
A.lettre = el => inserer(el.dataset.t);
A.verifierEcrit = () => {
  const x = Seance.exo(), it = motDe(x.k), z = $('#saisie'); if (!z || Seance.e.note) return; const r = verifierEcrit(z.value, [it.t].concat(it.alt), E.langue); if (r.vide) return; z.disabled = true; z.classList.add(r.ok ? 'juste' : 'faux'); z.blur();
  const N = { accents: 'Juste, mais regarde bien les accents.', article: 'Juste. Pense aussi à l\'article.', frappe: 'Juste, à une lettre près.' };
  const autre = r.ok && normer(r.cible, E.langue) !== normer(it.t, E.langue);
  Seance.noter(r.ok, { dire: r.ok ? r.cible : it.t, titre: r.note ? (r.ok ? N[r.note] : 'Les accents comptent en mode strict.') : null, lire: !!r.note || autre, corps: r.juste ? (autre ? '<p class="r-f">On dit aussi : ' + cib(it.t) + '</p>' : '') : (r.ok ? '<p class="r-b">' + cib(r.cible) + '</p>' : corps(it)) });
};

/* Oral */
A.repeter = async el => { const it = motDe(Seance.exo().k); await epreuveOrale([it.t].concat(it.alt), $('#oral'), el); };
A.voirModele = el => { $('#modele').hidden = false; el.remove(); Seance.e.vu = true; Voix.dire(motDe(Seance.exo().k).t); };
A.parler = async el => {
  const e = Seance.e, x = Seance.exo(), a = Seance.a, i = a.i, it = motDe(x.k), z = $('#oral'); if (e.note || e.occupe) return;
  if (Micro.mode() !== 'comparer') e.occupe = true; const r = await epreuveOrale([it.t].concat(it.alt), z, el); if (Seance.a !== a || a.i !== i || e.note) return; e.occupe = false; if (r.enCours) return;
  if (r.erreur) { if (Micro.mode() !== 'non') Seance.pied(piedOral()); else Seance.pied('<button class="btn plein" data-a="pasMicro">Continuer sans parler</button>'); return; }
  if ($('#modele')) $('#modele').hidden = false;
  if (r.auto) { Seance.pied('<div class="deux-btn"><button class="btn creux" data-a="oralFin" data-v="0">À retravailler</button><button class="btn plein" data-a="oralFin" data-v="1">C\'est ressemblant</button></div><button class="btn lien" data-a="parler">Recommencer</button>'); return; }
  e.essais++;
  if (r.score >= .8) return Seance.noter(true, { titre: r.score > .97 ? 'Prononciation très claire !' : 'Bien prononcé !', lire: true, corps: '' });
  Seance.pied('<p class="verdict">' + fr(r.score >= .5 ? 'Presque ! Reprends les mots soulignés.' : 'Ce n\'est pas encore ça. Écoute encore une fois.') + '</p><div class="deux-btn"><button class="btn creux" data-a="oralFin" data-v="' + (r.score >= .5 ? 1 : 0) + '">Continuer</button><button class="btn plein" data-a="parler">Réessayer</button></div>');
};
A.oralFin = el => { const it = motDe(Seance.exo().k), ok = el.dataset.v === '1'; Seance.noter(ok, { titre: ok ? 'Continue comme ça !' : 'On la retravaillera.', corps: '', dire: it.t }); };
A.pasMicro = () => { Seance.a.sansMicro = true; toast('Exercices à voix haute mis de côté pour cette séance.'); Seance.poser(); };
A.ecouterPrise = el => { Voix.stop(); ecouterUrl(el.dataset.u); };

/* Cartes */
A.retourner = () => { const it = motDe(Seance.exo().k); $('#c-dos').hidden = false; $('#carte').classList.add('dos'); if (E.reglages.autoSon && !Seance.a.sansSon) Voix.dire(it.t); Seance.pied('<div class="deux-btn"><button class="btn b-ko" data-a="jugeCarte" data-v="0">À revoir</button><button class="btn b-ok" data-a="jugeCarte" data-v="1">Je savais</button></div>'); };
A.jugeCarte = el => Seance.noter(el.dataset.v === '1', { direct: true });

/* Dialogue */
A.trouDialogue = el => { const x = Seance.exo(), e = Seance.e, tr = x.trous.find(t => t.li === e.li); if (!e.rep) return; if (el.dataset.m === tr.bon) { const z = $('#trou'); z.textContent = tr.bon; z.classList.add('plein'); z.removeAttribute('id'); bip('tic'); const r = e.rep; e.rep = null; r(); } else { e.err++; el.classList.add('faux'); el.disabled = true; bip('faux'); } };

/* ── Lancer les séances ── */
A.lecon = el => { const n = +el.dataset.n; if (el.dataset.direct || !$('#seance').hidden) return lancerLecon(n); ficheLecon(n); };
function lancerLecon(n) { fermerFeuille(); const l = SQ.lecons[n]; Seance.lancer({ type: 'lecon', lecon: n, titre: l.titre, exos: planLecon(n) }); }
A.jouerLecon = el => lancerLecon(+el.dataset.n);
/* Séries de mots */
const nomUnite = n => n > 1000 ? themeMots(SM.series[n].theme).titre + ', ' + bas1(SM.series[n].titre) : 'Leçon ' + n + ', ' + bas1(SQ.lecons[n].titre);
function lancerSerie(n, moitie) {
  fermerFeuille(); const s = etatSerie(n), q = s.parts[moitie !== undefined ? moitie : Math.max(0, s.suite)], p = Seance.a, h = location.hash, th = SM.series[n].theme;
  /* On enchaîne dans le thème ouvert par l'utilisateur, ou dans l'ordre conseillé s'il vient de l'accueil */
  const enchaine = h === '#/seance' && p && p.type === 'serie', voie = enchaine ? p.voie : (/^#\/vocab\/./.test(h) ? 'theme' : 'conseil');
  T().encserie = null; Seance.lancer({ type: 'serie', serie: n, voie, cles: q.map(x => x.k), titre: SM.series[n].titre, exos: planSerie(q), retour: voie === 'theme' ? '#/vocab/' + th : (enchaine ? p.retour : (h === '#/vocab' ? h : '#/apprendre')) });
}
A.jouerSerie = el => lancerSerie(+el.dataset.n, el.dataset.p === undefined ? undefined : +el.dataset.p);
A.serie = el => ficheSerie(+el.dataset.n);
A.reprendreSerie = () => { const r = T().encserie; if (!r) return; fermerFeuille(); T().encserie = null; r.secNote = r.sec; Seance.lancer(r); };
A.reprendre = () => { const r = T().encours; if (!r) return; fermerFeuille(); T().encours = null; r.secNote = r.sec; Seance.lancer(r); };
A.reviser = el => { const mode = el.dataset.m || 'melange', d = motsDus(); let k = d.slice(0, E.reglages.tailleRev), avance = false; if (!k.length) { avance = true; const t = T(); k = motsActifs().sort((a, b) => t.mots[a].n - t.mots[b].n || t.mots[a].du - t.mots[b].du).slice(0, E.reglages.tailleRev); } if (!k.length) return toast('Termine une première leçon : ses mots arriveront ici.'); if (mode === 'oral' && Micro.mode() === 'non') return toast('Le mode oral a besoin du micro. Active-le dans les réglages.'); fermerFeuille(); if (avance) toast('Rien à revoir aujourd\'hui : on s\'entraîne un peu en avance.'); Seance.lancer({ type: 'revision', mode, titre: 'Révision', exos: planRevision(melange(k), mode), retour: '#/reviser' }); };
