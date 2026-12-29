#!/usr/bin/env python3
"""Assemble l'appli : src/ -> index.html, sw.js, manifest.webmanifest et rappels/.
Usage : python3 outils/construire.py [version]"""
import base64, glob, hashlib, json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
lire = lambda p: open(R + p, encoding='utf8').read()
def ecrire(p, t):
    os.makedirs(os.path.dirname(R + p) or R, exist_ok=True); open(R + p, 'w', encoding='utf8').write(t)
version = sys.argv[1] if len(sys.argv) > 1 else json.loads(lire('src/version.json'))['version']
codes = ['en', 'es', 'it', 'de', 'pt', 'nl', 'sv', 'no', 'da', 'pl', 'ru', 'tr', 'id']

def bloc(ident, t):
    assert '</script' not in t.lower(), ident
    return '<script type="text/plain" id="%s">\n%s</script>' % (ident, re.sub(r'\n{2,}', '\n', t.strip()) + '\n')
donnees = [bloc('d-fr', lire('src/fr.txt')), bloc('d-frplus', lire('src/fr.plus.txt'))]
for c in codes:
    donnees += [bloc('d-' + c, lire('src/langues/%s.txt' % c)), bloc('d-' + c + 'plus', lire('src/langues/%s.plus.txt' % c))]
# Vocabulaire par thème (src/mots/*.txt) : français, image, puis une colonne par langue
LMOTS = ['en', 'es', 'de', 'pt']; mfr = []; mlg = {c: [] for c in LMOTS}; numeros = []
for p in sorted(glob.glob(R + 'src/mots/*.txt')):
    for nl, l in enumerate(open(p, encoding='utf8').read().split('\n'), 1):
        l = l.rstrip()
        if not l: continue
        ou = '%s:%d' % (os.path.basename(p), nl)
        if l[0] in '@#':
            assert l.count('|') == 2, ou; mfr.append(l)
            if l[0] == '#':
                numeros.append(int(l[1:].split('|')[0]))
                for c in LMOTS: mlg[c].append('#%d' % numeros[-1])
        elif l[0] == '=':
            a = l[1:].split('|'); assert len(a) == 1 + len(LMOTS), ou; mfr.append('=' + a[0])
            for c, x in zip(LMOTS, a[1:]): mlg[c].append(x)
        else:
            a = l.split('|'); assert len(a) == 2 + len(LMOTS), ou; mfr.append(a[0] + ('|' + a[1] if a[1] else ''))
            for c, x in zip(LMOTS, a[2:]): mlg[c].append(x)
assert numeros == list(range(1, len(numeros) + 1)), 'numéros de séries'
donnees.append(bloc('m-fr', '\n'.join(mfr)))
donnees += [bloc('m-' + c, '\n'.join(mlg[c])) for c in LMOTS]
acces = json.loads(lire('src/acces.json'))
style = lire('src/style.css').replace('__POLICE__', base64.b64encode(open(R + 'src/police/bitter.woff2', 'rb').read()).decode())
code = '\n'.join(lire(p[len(R):]) for p in sorted(glob.glob(R + 'src/js/*.js')))
code = code.replace('__SEL__', acces['sel']).replace('__EMPREINTE__', acces['empreinte']).replace('__VERSION__', version)
assert '</script' not in code.lower()
page = lire('src/page.html').replace('__STYLE__', style).replace('__DONNEES__', '\n'.join(donnees)).replace('__CODE__', code)
ecrire('index.html', page)

ecrire('manifest.webmanifest', json.dumps({
    'name': 'Bagou, apprendre plusieurs langues', 'short_name': 'Bagou', 'lang': 'fr', 'start_url': './', 'scope': './', 'id': './', 'display': 'standalone', 'orientation': 'portrait',
    'background_color': '#241C5C', 'theme_color': '#241C5C', 'description': 'Leçons, révisions et conversations dans 13 langues.',
    'icons': [{'src': 'icons/icone-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icons/icone-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'icons/masque-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, ensure_ascii=False, indent=1) + '\n')

marque = hashlib.sha256(page.encode()).hexdigest()[:12]
ecrire('sw.js', '''/* Bagou hors ligne. Fichier produit par outils/construire.py */
const CACHE = 'bagou-%s';
const FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'icons/icone-180.png', 'icons/icone-192.png', 'icons/icone-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => { if (!self.registration.active) return self.skipWaiting(); }));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('bagou-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'maintenant') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.ics')) return;
  if (e.request.mode === 'navigate') { e.respondWith(caches.match('index.html').then(r => r || fetch(e.request))); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
''' % marque)

for i in range(12, 47):
    h, m = i // 2, (i % 2) * 30
    L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bagou//Rappel//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:bagou-%02d%02d@bagou' % (h, m), 'DTSTAMP:20261229T200000Z',
         'DTSTART:20270101T%02d%02d00' % (h, m), 'DURATION:PT10M', 'RRULE:FREQ=DAILY', 'SUMMARY:Bagou\\, dix minutes de langue', 'DESCRIPTION:Ouvre Bagou et fais une petite séance.', 'TRANSP:TRANSPARENT',
         'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Bagou', 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR']
    p = R + 'rappels/%02d%02d.ics' % (h, m); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf8', newline='').write('\r\n'.join(L) + '\r\n')
open(R + '.nojekyll', 'w').close()
print('index.html : %d Ko, version %s, cache %s' % (len(page.encode()) // 1024, version, marque))
