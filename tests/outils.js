/* Aides communes aux tests : petit serveur local, iPhone simulé, fausses voix et faux micro */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const RACINE = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ics': 'text/calendar; charset=utf-8', '.json': 'application/json' };
function servir(racine) {
  racine = racine || RACINE;
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0].split('#')[0]).replace(/^\/Bagou/, ''); if (p === '' || p === '/') p = '/index.html';
      const f = path.join(racine, p); if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('404'); }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); fs.createReadStream(f).pipe(r);
    }).listen(0, '127.0.0.1', () => res({ url: 'http://localhost:' + s.address().port + '/Bagou/', fermer: () => s.close() }));
  });
}
/* Voix et micro simulés : on enregistre ce qui est lu, on choisit ce qui est « entendu » */
const SIMULATION = `(() => {
  const V = []; const M = [['en-GB','Daniel'],['en-US','Samantha'],['es-ES','Mónica'],['es-MX','Paulina'],['it-IT','Alice'],['de-DE','Anna'],['pt-BR','Luciana'],['pt-PT','Joana'],['nl-NL','Xander'],['nl-BE','Ellen'],['sv-SE','Alva'],['nb-NO','Nora'],['da-DK','Sara'],['pl-PL','Zosia'],['ru-RU','Milena'],['tr-TR','Yelda'],['id-ID','Damayanti'],['fr-FR','Thomas'],['en-US','Grandma'],['fr-FR','Eddy']];
  M.forEach(([l,n]) => V.push({ lang:l, name:n, voiceURI:'com.apple.'+n+'.'+l, localService:true, default:false }));
  window.__dits = []; window.__muet = false; window.__duree = 5;
  class U { constructor(t){ this.text=t; this.lang=''; this.rate=1; this.pitch=1; this.volume=1; this.voice=null; } }
  const S = { speaking:false, pending:false, paused:false, getVoices:()=>V, _t:null,
    speak(u){ if(window.__mic&&u.volume!==0) window.__melange=(window.__melange||0)+1; if(window.__muet) return; if(u.volume!==0) window.__dits.push({ t:u.text, l:u.lang, v:u.voice&&u.voice.name, r:u.rate, p:u.pitch }); this.speaking=true; clearTimeout(this._t); setTimeout(()=>u.onstart&&u.onstart({}),1); this._u=u; this._t=setTimeout(()=>{ this.speaking=false; u.onend&&u.onend({}); }, window.__duree); },
    cancel(){ clearTimeout(this._t); const u=this._u; if(this.speaking&&u&&u.onerror) u.onerror({error:'interrupted'}); this.speaking=false; }, resume(){}, pause(){} };
  Object.defineProperty(window,'speechSynthesis',{ value:S, configurable:true }); window.SpeechSynthesisUtterance=U;
  /* __entendre : fonction(langue) => textes, ou 'sourd', 'refus', 'rien' */
  window.__entendre = null; window.__ecoutes = 0;
  if (!window.__sansReco) {
    class R { _fin(){ window.__mic = 0; this.onend&&this.onend({}); } start(){ window.__ecoutes++; window.__mic = 1; const x = window.__entendre ? window.__entendre(this.lang) : 'rien'; if(x==='sourd') return; if(x==='dictee') return setTimeout(()=>{ this.onerror&&this.onerror({error:'service-not-allowed'}); this._fin(); },10); if(x==='refus') return setTimeout(()=>{ this.onerror&&this.onerror({error:'not-allowed'}); this._fin(); },10); if(x==='rien') return setTimeout(()=>{ this.onerror&&this.onerror({error:'no-speech'}); this._fin(); },10);
        const l=[].concat(x); const res=[Object.assign(l.map(t=>({transcript:t,confidence:.9})),{isFinal:true})]; setTimeout(()=>{ this.onresult&&this.onresult({results:res}); setTimeout(()=>this._fin(),20); },15); } stop(){ this._fin(); } abort(){ setTimeout(()=>{ this._fin(); },90); } }
    window.webkitSpeechRecognition = R; delete window.SpeechRecognition; try { Object.defineProperty(window,'SpeechRecognition',{value:undefined,configurable:true}); } catch(e){}
  }
})();`;
const IPHONE = Object.assign({}, devices['iPhone 14'], { defaultBrowserType: undefined });
async function ouvrir(nav, url, o) {
  o = o || {}; const ctx = await nav.newContext(Object.assign({}, IPHONE, { locale: 'fr-FR', timezoneId: 'Europe/Paris', permissions: o.permissions || [], serviceWorkers: o.sw ? 'allow' : 'block', colorScheme: o.sombre ? 'dark' : 'light', acceptDownloads: true }, o.contexte || {}));
  if (o.avant) await ctx.addInitScript(o.avant); await ctx.addInitScript(SIMULATION); const page = await ctx.newPage(); page.erreurs = [];
  page.on('pageerror', e => page.erreurs.push(String(e.stack || e).slice(0, 400))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.erreurs.push('console : ' + m.text().slice(0, 300)); });
  page.on('response', r => { if (r.status() >= 400) page.erreurs.push(r.status() + ' ' + r.url()); }); await page.goto(url); return { ctx, page };
}
const CODE = process.env.BAGOU_CODE || '';
async function taperCode(page, code) { for (const c of String(code || CODE)) await page.click('.pave [data-v="' + c + '"]'); await page.waitForTimeout(500); }
module.exports = { servir, ouvrir, chromium, taperCode, CODE, RACINE };
