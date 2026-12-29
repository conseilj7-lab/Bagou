/* ══════════ Comparer ce qui est écrit ou dit ══════════ */
const CONTRACTIONS = [[/\blet's\b/g, 'let us'], [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/n't\b/g, ' not'], [/\bi'm\b/g, 'i am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/'d\b/g, ' would'], [/\b(it|he|she|that|there|here|what|where|who|how|when)'s\b/g, '$1 is']];
function normer(s, c) {
  s = String(s || '').normalize('NFC').replace(/[’ʼ`´‘]/g, "'").replace(/[«»„“”"‚]/g, ' ');
  s = c === 'tr' ? s.toLocaleLowerCase('tr') : s.toLowerCase();
  if (c === 'ru') s = s.replace(/ё/g, 'е');
  if (c === 'en') CONTRACTIONS.forEach(x => { s = s.replace(x[0], x[1]); });
  return s.replace(/[.,!?¿¡;:…()\[\]\/]/g, ' ').replace(/[-–—]/g, ' ').replace(/(^|\s)'+|'+(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim();
}
const SPECIAUX = { 'ß': 'ss', 'ø': 'o', 'æ': 'ae', 'ł': 'l', 'ı': 'i', 'đ': 'd', 'œ': 'oe', 'ð': 'd' };
function plier(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ßøæłıđœð]/g, x => SPECIAUX[x]); }
function sansArticle(s, c) {
  const a = ARTICLES[c] || [];
  const m = s.match(/^(l'|un')(.+)$/); if (m && c === 'it') return { r: m[2], a: m[1] };
  const i = s.indexOf(' '); if (i > 0 && a.includes(s.slice(0, i))) return { r: s.slice(i + 1), a: s.slice(0, i) };
  return { r: s, a: '' };
}
function distance(a, b) {
  if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
  let p = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return p[n];
}
/* Réponse tapée : juste, presque juste (accent, article oublié, faute de frappe) ou fausse */
function verifierEcrit(saisie, cibles, c) {
  const n = normer(saisie, c), D = langue(c); if (!n) return { ok: false, vide: true };
  for (const x of cibles) if (normer(x, c) === n) return { ok: true, juste: true, cible: x };
  const strict = E.reglages.strict;
  for (const x of cibles) if (plier(normer(x, c)) === plier(n)) return { ok: !strict, note: 'accents', cible: x };
  for (const x of cibles) { const a = sansArticle(normer(x, c), c), b = sansArticle(n, c); if (a.a && !b.a && plier(a.r) === plier(b.r)) return { ok: true, note: 'article', cible: x }; }
  if (!strict) for (const x of cibles) {
    const a = normer(x, c).split(' '), b = n.split(' '); if (a.length !== b.length) continue;
    let f = 0, ok = true;
    for (let i = 0; i < a.length && ok; i++) {
      if (plier(a[i]) === plier(b[i])) continue;
      if (a[i].length >= 4 && distance(plier(a[i]), plier(b[i])) === 1 && !D.mots.has(b[i])) f++; else ok = false;
    }
    if (ok && f && f <= (a.length > 4 ? 2 : 1)) return { ok: true, note: 'frappe', cible: x };
  }
  return { ok: false, cible: cibles[0] };
}
/* Remplace les nombres écrits en lettres par des chiffres, pour comparer avec la dictée vocale */
function enChiffres(s, c) {
  let t = ' ' + plier(s) + ' ';
  langue(c).nombres.forEach(x => { if (x[0].length > 2 || !'un en et ei een ett een a'.split(' ').includes(x[0])) t = t.split(' ' + x[0] + ' ').join(' ' + x[1] + ' '); });
  return t.trim();
}
const proche = (a, b) => a === b ? 1 : 1 - distance(a, b) / Math.max(a.length, b.length);
/* Compare une phrase attendue et ce que le téléphone a entendu, mot par mot */
function comparerOral(cible, entendu, c) {
  const brutMots = cible.split(/\s+/).filter(m => normer(m, c)), eA = enChiffres(normer(cible, c), c), eB = enChiffres(normer(entendu, c), c);
  let A = eA.split(' '), B = eB.split(' ').filter(Boolean);
  const art = sansArticle(eA, c); let depart = 0;
  const colle = /'$/.test(art.a);
  if (art.a && (colle ? !B.some(x => x.startsWith(art.a)) : !B.includes(plier(art.a)))) { A = art.r.split(' '); depart = colle ? 0 : 1; }
  if (!B.length) return { score: 0, mots: brutMots.map(m => ({ m, ok: false })) };
  if (B.join('') === A.join('')) return { score: 1, mots: brutMots.map(m => ({ m, ok: true })) };
  const m = A.length, n = B.length, S = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) { const p = proche(A[i], B[j]); S[i][j] = Math.max(S[i + 1][j], S[i][j + 1], S[i + 1][j + 1] + (p >= .62 ? p : 0)); }
  const ok = new Array(m).fill(false); let i = 0, j = 0;
  while (i < m && j < n) { const p = proche(A[i], B[j]); if (p >= .62 && Math.abs(S[i][j] - (S[i + 1][j + 1] + p)) < 1e-9) { ok[i] = true; i++; j++; } else if (S[i + 1][j] >= S[i][j + 1]) i++; else j++; }
  const lg = A.map(x => x.length), tot = lg.reduce((a, b) => a + b, 0); let gagne = 0; ok.forEach((v, x) => { if (v) gagne += lg[x]; });
  const global = proche(A.join(''), B.join(''));
  /* Couleur de chaque mot affiché, même si les nombres ou les contractions changent le découpage */
  const mots = brutMots.map((mot, x) => { if (depart && x === 0) return { m: mot, ok: true }; const parts = (colle && x === 0 && A[0] === art.r.split(' ')[0] ? A[0] : enChiffres(normer(mot, c), c)).split(' '); return { m: mot, ok: parts.some(p => { const q = A.indexOf(p); return q >= 0 ? ok[q] : B.some(b => proche(p, b) >= .62); }) }; });
  return { score: Math.max(gagne / tot, m === 1 ? global : 0), mots };
}
function meilleurOral(cibles, entendus, c) {
  let best = { score: -1 };
  cibles.forEach(x => entendus.forEach(y => { const r = comparerOral(x, y, c); if (r.score > best.score) best = Object.assign(r, { cible: x, entendu: y }); }));
  return best;
}
/* Lecture à la française d'un mot russe */
const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'ié', ё: 'io', ж: 'j', з: 'z', и: 'i', й: 'ï', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'ou', ф: 'f', х: 'kh', ц: 'ts', ч: 'tch', ш: 'ch', щ: 'chtch', ъ: '', ы: 'y', ь: '’', э: 'e', ю: 'iou', я: 'ia' };
function translit(s) { return s.replace(/[а-яё]/gi, x => { const b = x.toLowerCase(), v = CYR[b]; return x === b ? v : v.charAt(0).toUpperCase() + v.slice(1); }); }
