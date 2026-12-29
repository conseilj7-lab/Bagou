/* ══════════ Voix du téléphone, micro et petits sons ══════════ */
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const INSTALLEE = () => window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
const FANTAISIE = /eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph/i;
const SEXE_F = /lena|anna|m[oó]nica|paulina|alice|federica|luciana|joana|ellen|claire|alva|nora|sara|zosia|milena|katya|yelda|damayanti|samantha|kate|serena|karen|moira|audrey|marie|am[eé]lie|petra|helena/i;

const Voix = {
  dispo: typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined', garde: null, tour: 0, muet: 0, prete: false,
  liste() { try { return speechSynthesis.getVoices() || []; } catch (e) { return []; } },
  accent(c) { const t = E.langues[c]; return (t && t.accent) || LANGUES[c].accents[0][0]; },
  pour(tag) {
    const n = x => x.replace('_', '-').toLowerCase(), b = tag.toLowerCase(), l = this.liste();
    let r = l.filter(v => n(v.lang) === b); if (!r.length) r = l.filter(v => n(v.lang).slice(0, 2) === b.slice(0, 2) || (b.slice(0, 2) === 'nb' && n(v.lang).slice(0, 2) === 'no'));
    return r;
  },
  note(v) { let s = 0; if (/premium/i.test(v.name + v.voiceURI)) s += 6; if (/enhanced|am[eé]lior|optimis/i.test(v.name + v.voiceURI)) s += 4; if (/siri/i.test(v.name)) s += 3; if (v.localService) s += 1; if (FANTAISIE.test(v.name)) s -= 9; if (/compact/i.test(v.voiceURI)) s -= 1; return s; },
  choisir(tag, uri) { const l = this.pour(tag); if (uri) { const v = l.find(x => x.voiceURI === uri); if (v) return v; } return l.slice().sort((a, b) => this.note(b) - this.note(a))[0] || null; },
  /* Un premier énoncé vide, lancé par un toucher, autorise ensuite la lecture automatique sur iPhone */
  amorcer() { if (this.prete || !this.dispo) return; this.prete = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { } },
  stop() { this.tour++; if (this.fin) { const f = this.fin; this.fin = null; f(false); } try { if (this.dispo && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); } catch (e) { } $$('.parle').forEach(x => x.classList.remove('parle')); },
  /* Lit un texte ; la promesse se termine toujours, même si le téléphone reste muet */
  dire(texte, o) {
    o = o || {}; const c = o.c || E.langue, francais = o.fr, tag = francais ? 'fr-FR' : this.accent(c);
    const occupe = this.dispo && (speechSynthesis.speaking || speechSynthesis.pending); this.stop(); const moi = this.tour;
    if (!this.dispo) return Promise.resolve(false);
    return new Promise(res => {
      const lancer = () => {
        if (moi !== this.tour) return res(false);
        const u = new SpeechSynthesisUtterance(texte.replace(/[«»„“”"]/g, '')); u.lang = tag;
        const v = this.choisir(tag, francais ? null : (E.langues[c] || {}).voix); if (v) { u.voice = v; u.lang = v.lang.replace('_', '-'); }
        u.rate = borne((o.lent ? .55 : 1) * (E.reglages.vitesse || 1) * (o.vitesse || 1), .3, 1.6); u.pitch = o.ton || 1;
        let fini = false, chien;
        const fin = ok => { if (fini) return; fini = true; clearTimeout(chien); if (this.fin === fin) this.fin = null; if (o.el) o.el.classList.remove('parle'); if (ok) this.muet = 0; res(ok); };
        this.fin = fin; this.garde = u;
        const dMax = 2500 + texte.length * 130 / u.rate; let parti = false;
        u.onstart = () => { parti = true; clearTimeout(chien); chien = setTimeout(() => fin(true), dMax); };
        u.onend = () => fin(true); u.onerror = () => fin(false);
        chien = setTimeout(() => { if (!parti) { this.muet++; if (this.muet === 3) toast('Pas de son ? Vérifie le volume et le mode silencieux de l\'iPhone.'); } fin(false); }, 2600);
        if (o.el) o.el.classList.add('parle');
        try { if (speechSynthesis.paused) speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) { fin(false); }
      };
      occupe ? setTimeout(lancer, 90) : lancer();
    });
  },
  /* Deux personnages d'un dialogue : timbre plus aigu pour A, plus grave pour B */
  replique(t, q, o) { return this.dire(t, Object.assign({ ton: q === 'A' ? 1.12 : .82 }, o || {})); }
};
if (Voix.dispo) { try { Voix.liste(); if ('onvoiceschanged' in speechSynthesis) speechSynthesis.onvoiceschanged = () => { }; } catch (e) { } }

/* ── Petits sons ── */
let ctxAudio = null;
function bip(genre) {
  if (!E.reglages.sons) return;
  try {
    ctxAudio = ctxAudio || new (window.AudioContext || window.webkitAudioContext)(); if (ctxAudio.state !== 'running') { const p = ctxAudio.resume(); if (p && p.catch) p.catch(() => { }); }
    const N = { bon: [[660, 0, .09], [990, .08, .16]], faux: [[240, 0, .16], [190, .12, .2]], fin: [[523, 0, .12], [659, .11, .12], [784, .22, .12], [1047, .33, .3]], tic: [[880, 0, .04]] }[genre] || [];
    const t0 = ctxAudio.currentTime + .01;
    N.forEach(([f, d, l]) => { const o = ctxAudio.createOscillator(), g = ctxAudio.createGain(); o.type = genre === 'faux' ? 'triangle' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(.16, t0 + d + .012); g.gain.exponentialRampToValueAtTime(.0008, t0 + d + l); o.connect(g).connect(ctxAudio.destination); o.start(t0 + d); o.stop(t0 + d + l + .02); });
  } catch (e) { }
}

/* ── Reconnaissance vocale ──
   Sur iPhone, elle peut se taire dans l'appli installée (défaut connu de Safari). Chaque écoute est donc
   surveillée ; au premier silence anormal, l'exercice passe à « enregistre-toi et compare ». */
const RecVocale = window.SpeechRecognition || window.webkitSpeechRecognition;
const Micro = {
  enCours: null, sourd: 0, repli: false,
  mode() { const m = E.reglages.oral; if (m === 'non') return 'non'; if (m === 'comparer' || this.repli || !RecVocale) return this.peutEnregistrer() ? 'comparer' : (RecVocale && !this.repli ? 'reco' : 'non'); return 'reco'; },
  peutEnregistrer() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); },
  async ecouter(o) {
    Voix.stop();
    if (this.enCours) { try { this.enCours.abort(); } catch (e) { } await pause(250); }
    return new Promise(res => {
      let r, fini = false, sortie = null, vus = [], stable, chien, final = false;
      /* On rend la main une fois le micro vraiment coupé : sinon l'iPhone garde un son étouffé pour la voix qui suit */
      const clos = () => { if (this.enCours === r) this.enCours = null; if (sortie) { const x = sortie; sortie = null; res(x); } };
      const fin = x => { if (fini) return; fini = true; clearTimeout(stable); clearTimeout(chien); this.arreter = null; sortie = x; if (this.enCours !== r) return clos(); setTimeout(clos, 400); try { r.abort(); } catch (e) { clos(); } };
      try { r = new RecVocale(); } catch (e) { return res({ erreur: 'absent' }); }
      this.enCours = r; r.lang = o.tag; r.continuous = false; r.interimResults = true; r.maxAlternatives = 5;
      r.onresult = e => {
        vus = []; for (const q of Array.from(e.results)) { Array.from(q).forEach((a, i) => { vus[i] = ((vus[i] || (i ? vus[0] || '' : '')) + ' ' + a.transcript).trim(); }); if (q.isFinal) final = true; }
        this.sourd = 0; if (o.partiel && vus[0]) o.partiel(vus[0]);
        clearTimeout(stable); stable = setTimeout(() => fin({ textes: vus.filter(Boolean) }), final ? 60 : (o.assez && o.assez(vus) ? 450 : 1700));
      };
      r.onerror = e => { if (e.error === 'service-not-allowed') fin({ erreur: 'dictee' }); else if (e.error === 'not-allowed') fin({ erreur: 'refus' }); else if (e.error === 'no-speech') fin({ erreur: 'rien' }); else if (e.error === 'network' || e.error === 'language-not-supported' || e.error === 'audio-capture') fin({ erreur: e.error }); };
      r.onend = () => { if (this.enCours === r) this.enCours = null; if (fini) clos(); else fin(vus.filter(Boolean).length ? { textes: vus.filter(Boolean) } : { erreur: 'rien' }); };
      this.arreter = () => { if (vus.filter(Boolean).length) fin({ textes: vus.filter(Boolean) }); else { try { r.stop(); } catch (e) { } setTimeout(() => fin({ erreur: 'rien' }), 700); } };
      chien = setTimeout(() => { if (vus.filter(Boolean).length) return fin({ textes: vus.filter(Boolean) }); this.sourd++; fin({ erreur: 'sourd' }); }, o.max || 9000);
      try { r.start(); } catch (e) { this.enCours = null; fin({ erreur: 'refus' }); }
    });
  },
  /* Enregistre la voix, puis renvoie une adresse à réécouter */
  async enregistrer() {
    Voix.stop(); let flux;
    try { flux = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return { erreur: 'refus' }; }
    const type = ['audio/mp4', 'audio/webm', 'audio/ogg'].find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } });
    let r; try { r = new MediaRecorder(flux, type ? { mimeType: type } : undefined); } catch (e) { flux.getTracks().forEach(t => t.stop()); return { erreur: 'absent' }; }
    const bouts = []; r.ondataavailable = e => { if (e.data && e.data.size) bouts.push(e.data); };
    const fini = new Promise(res => { r.onstop = () => { flux.getTracks().forEach(t => t.stop()); res(bouts.length ? { url: URL.createObjectURL(new Blob(bouts, { type: r.mimeType || type || 'audio/mp4' })) } : { erreur: 'rien' }); }; });
    r.start(); const max = setTimeout(() => { if (r.state !== 'inactive') r.stop(); }, 9000);
    return { stop: () => { clearTimeout(max); if (r.state !== 'inactive') r.stop(); }, fini };
  }
};
/* Garder l'écran allumé pendant une écoute sans les mains */
const Eveil = {
  verrou: null,
  async garder() { try { if (navigator.wakeLock && !this.verrou) { this.verrou = await navigator.wakeLock.request('screen'); this.verrou.addEventListener('release', () => { this.verrou = null; }); } } catch (e) { } },
  laisser() { try { if (this.verrou) this.verrou.release(); } catch (e) { } this.verrou = null; }
};
let lecteurVoix = null;
function ecouterUrl(url) { return new Promise(res => { try { if (lecteurVoix) lecteurVoix.pause(); lecteurVoix = new Audio(url); lecteurVoix.onended = () => res(true); lecteurVoix.onerror = () => res(false); const p = lecteurVoix.play(); if (p && p.catch) p.catch(() => res(false)); } catch (e) { res(false); } }); }
