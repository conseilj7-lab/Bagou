/* Joue une séance entière avec de vrais touchers, comme le ferait une personne */
async function lire(page) {
  return page.evaluate(() => {
    if (!Seance.a) return { fin: 'fermee' }; const a = Seance.a; if (a.fini) return { fin: 'bilan', pct: a.pct };
    const x = Seance.exo(), it = x.k ? motDe(x.k) : null, o = { i: a.i, n: a.exos.length, x: JSON.parse(JSON.stringify(x)), it: it && { t: it.t, fr: it.fr, em: it.em, alt: it.alt }, note: !!Seance.e.note };
    if (x.t === 'lettres') o.mot = motNu(it, E.langue).mot; if (x.t === 'ordre') o.ordre = jetons(it.t).map(nettoie); if (x.t === 'dial') { const t = x.trous.find(t => t.li === Seance.e.li); o.trou = t && Seance.e.rep ? t.bon : null; } if (x.t === 'verbe') o.bon = cours().verbes.liste[x.v].f[x.p]; if (x.t === 'alpha') o.bon = ALPHABET.find(z => z[0] === x.l)[1]; return o;
  });
}
const parIndex = (page, sel, i) => page.locator(sel).nth(i).click();
async function repondre(page, e, juste) {
  const x = e.x, clic = (sel, f) => page.locator(sel).evaluateAll((l, f) => { const g = new Function('b', 'return ' + f); const b = l.find(z => !z.disabled && g(z)); if (!b) throw new Error('bouton introuvable : ' + f); b.setAttribute('data-test', '1'); }, f).then(() => page.click('[data-test="1"]')).then(() => page.evaluate(() => document.querySelectorAll('[data-test]').forEach(b => b.removeAttribute('data-test'))));
  switch (x.t) {
    case 'decouvre': return page.click('[data-a="vuMot"]');
    case 'regle': return page.click('.s-pied [data-a="suivant"]');
    case 'qcm': return clic('[data-a="choisir"]', 'b.dataset.k ' + (juste ? '===' : '!==') + ' ' + JSON.stringify(x.k));
    case 'trou': return clic('[data-a="remplir"]', 'b.dataset.m ' + (juste ? '===' : '!==') + ' ' + JSON.stringify(x.bon));
    case 'quiz': return clic('[data-a="quiz"]', 'b.dataset.i ' + (juste ? '===' : '!==') + ' "0"');
    case 'verbe': return clic('[data-a="forme"]', 'b.dataset.m ' + (juste ? '===' : '!==') + ' ' + JSON.stringify(e.bon));
    case 'alpha': return clic('[data-a="alpha"]', 'b.dataset.m ' + (juste ? '===' : '!==') + ' ' + JSON.stringify(e.bon));
    case 'paires': for (const k of x.ks) { if (!juste && k === x.ks[0]) for (let r = 0; r < 2; r++) { await page.click('.paires [data-cote="g"][data-k="' + x.ks[0] + '"]'); await page.click('.paires [data-cote="d"][data-k="' + x.ks[1] + '"]'); await page.waitForTimeout(480); } await page.click('.paires [data-cote="g"][data-k="' + k + '"]'); await page.click('.paires [data-cote="d"][data-k="' + k + '"]'); } return;
    case 'lettres': { const L = juste ? [...e.mot] : [...e.mot].reverse(), pris = []; for (const l of L) { const i = x.tuiles.findIndex((t, j) => t === l && !pris.includes(j)); pris.push(i); await parIndex(page, '.tuiles .tuile', i); } return; }
    case 'ordre': { const L = juste ? e.ordre : e.ordre.slice().reverse(), pris = []; for (const l of L) { const i = x.tuiles.findIndex((t, j) => t === l && !pris.includes(j)); pris.push(i); await parIndex(page, '.tuiles .tuile', i); } return page.click('[data-a="verifierOrdre"]'); }
    case 'ecrire': case 'dictee': await page.evaluate(v => { const z = document.querySelector('#saisie'); z.value = v; z.dispatchEvent(new Event('input', { bubbles: true })); }, juste ? e.it.t : 'zzzz'); return page.click('[data-a="verifierEcrit"]');
    case 'oral': await page.evaluate(v => { window.__entendre = () => v; }, juste ? e.it.t.replace(/[.!?¿¡,]/g, '') : 'xyz'); await page.click('.s-pied [data-a="parler"]'); await page.waitForTimeout(250); if (!juste) await page.click('[data-a="oralFin"]'); return;
    case 'carte': await page.click('[data-a="retourner"]'); return page.click('[data-a="jugeCarte"][data-v="' + (juste ? 1 : 0) + '"]');
    case 'dial': for (let g = 0; g < 60; g++) { const s = await lire(page); if (s.fin || s.i !== e.i || s.note) return; if (s.trou) { if (!juste && g < 40 && !repondre.faux) { repondre.faux = 1; await clic('[data-a="trouDialogue"]', 'b.dataset.m !== ' + JSON.stringify(s.trou)); } await clic('[data-a="trouDialogue"]', 'b.dataset.m === ' + JSON.stringify(s.trou)); } await page.waitForTimeout(40); } repondre.faux = 0; return;
  }
  throw new Error('type inconnu ' + x.t);
}
/* juste : true, false, ou fonction(exercice) => booléen */
async function jouer(page, juste, suivi) {
  const vus = []; let garde = 0; const J = typeof juste === 'function' ? juste : () => juste !== false;
  while (garde++ < 220) {
    const e = await lire(page); if (e.fin) return { fin: e.fin, pct: e.pct, vus };
    if (e.note) { const b = page.locator('#b-suite'); if (await b.count()) await b.click({ timeout: 1500 }).catch(() => { }); else await page.waitForTimeout(30); continue; }
    const j = J(e); vus.push({ t: e.x.t, sens: e.x.sens, k: e.x.k, j, rev: !!e.x.rev }); if (suivi) await suivi(e, page); await repondre(page, e, j); await page.waitForTimeout(25);
  }
  throw new Error('séance sans fin');
}
module.exports = { jouer, lire, repondre };
