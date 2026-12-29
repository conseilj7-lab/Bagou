/* ══════════ Démarrage ══════════ */
document.addEventListener('click', ev => {
  Voix.amorcer(); const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return; const f = A[el.dataset.a]; if (!f) return;
  if (el.tagName !== 'A') ev.preventDefault(); f(el, ev);
});
document.addEventListener('input', ev => { if (ev.target.id === 'saisie') { const b = $('#b-ver'); if (b) b.disabled = !ev.target.value.trim(); } });
document.addEventListener('keydown', ev => {
  if (!$('#verrou').hidden && $('#feuille').hidden) { if (/^\d$/.test(ev.key) || ev.key === 'Backspace') { const b = $('.pave [data-v="' + (ev.key === 'Backspace' ? '⌫' : ev.key) + '"]'); if (b) b.click(); } return; }
  if (ev.key === 'Escape') { if (!$('#feuille').hidden) fermerFeuille(); else if (!$('#seance').hidden) A.quitterSeance(); }
  if (ev.key === 'Enter') { if (ev.target.id === 'saisie') { ev.preventDefault(); A.verifierEcrit(); } else if (ev.target.id === 'saisie-conv') { ev.preventDefault(); A.convEnvoyer(); } else if (ev.target.id === 'd-nom') A.debutSuite(); }
});
window.addEventListener('hashchange', () => {
  const h = location.hash; if ($('#cadre').hidden) return; Jeux.arreter(); if (h !== '#/seance') { fermerFeuille(); Voix.stop(); if (Lect) Lect.joue = false; if (Hist) Hist.lit = false; Eveil.laisser(); }
  if (h === '#/seance') { if (Seance.a) { Seance.montrer(); return; } return location.replace('#/apprendre'); }
  if (Seance.a) Seance.fermer(); $('#seance').hidden = true; if (!/^#\/scene/.test(h)) Conv = null; if (!/^#\/dialogues/.test(h)) Role = null; if (!/^#\/episode/.test(h)) Lect = null; if (!/^#\/mots/.test(h)) texteMots = ''; peindre();
});
/* Garder le bouton « Vérifier » au-dessus du clavier de l'iPhone */
if (window.visualViewport) { const v = window.visualViewport, m = () => { const r = document.documentElement.style, k = v.scale < 1.05 && window.innerHeight - v.height > 140; r.setProperty('--vh', k ? v.height + 'px' : '100%'); r.setProperty('--vt', k ? v.offsetTop + 'px' : '0px'); document.body.classList.toggle('clavier', k); document.body.classList.toggle('serre', k && v.height < 500); }; v.addEventListener('resize', m); v.addEventListener('scroll', m); m(); }
if (window.matchMedia) { const q = matchMedia('(prefers-color-scheme: dark)'); (q.addEventListener ? q.addEventListener.bind(q, 'change') : q.addListener.bind(q))(() => habiller()); }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { Voix.stop(); if (Lect && Lect.joue) { Lect.joue = false; } if (prise) prise.stop(); if (Seance.a) Seance.chrono && !Seance.e.note && Seance.chrono(); }
  else { if (Seance.a) Seance.t0 = Date.now(); if (!sessionOuverte() && $('#verrou').hidden) { $('#cadre').hidden = true; Verrou.montrer(); } else if (E.pret && $('#verrou').hidden && !Seance.a && $('#feuille').hidden) peindre(); }
});
/* Mise à jour silencieuse : la nouvelle version est prête, on propose de la charger */
let regSW = null;
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const avait = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r => { regSW = r; r.addEventListener('updatefound', () => { const n = r.installing; if (n) n.addEventListener('statechange', () => { if (n.state === 'installed' && avait) proposerMaj(); }); }); if (r.waiting && avait) proposerMaj(); }).catch(() => { });
}
function proposerMaj() { const z = $('#maj'); z.innerHTML = '<span>Une nouvelle version est prête.</span><button class="btn petit mimosa" data-a="appliquerMaj">Mettre à jour</button>'; z.hidden = false; }
A.appliquerMaj = () => { sauver(); if (regSW && regSW.waiting) { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); regSW.waiting.postMessage('maintenant'); setTimeout(() => location.reload(), 2500); } else location.reload(); };
A.chercherMaj = async () => { if (!regSW) return toast('Les mises à jour demandent une connexion et une adresse https.'); toast('Recherche en cours…'); try { await regSW.update(); } catch (e) { return toast('Pas de connexion : réessaie plus tard.'); } await pause(1500); if (regSW.waiting || regSW.installing) proposerMaj(); else toast('Tu as la dernière version.'); };

chargerEtat(); habiller(); if (E.pret) verifierJokers();
if (sessionOuverte()) { $('#cadre').hidden = false; peindre(); } else Verrou.montrer();
if (location.hash === '#/seance') location.replace('#/apprendre');
if (E.jokers.dernier) { const n = E.jokers.dernier; delete E.jokers.dernier; sauver(); setTimeout(() => toast(n > 1 ? n + ' jokers ont protégé ta série.' : 'Un joker a protégé ta série hier.'), 900); }
