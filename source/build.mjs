// Build: bundle src/app.js and src/worker.js, inline CSS, the worker source and
// (unless ART=original) the official Light & Wonder marketing images into one
// index.html in site/ (the GitHub Pages folder), plus sw.js + manifest.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const d = new Date(), pad = (n) => String(n).padStart(2, '0');
const BUILD = d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes());
const ART = process.env.ART === 'original' ? 'original' : 'official';
const common = { bundle: true, format: 'iife', target: ['safari15', 'edge100'], write: false, legalComments: 'inline', define: { __BUILD__: JSON.stringify(BUILD), __ART__: JSON.stringify(ART) }, minify: true };
const app = await build({ ...common, entryPoints: ['src/app.js'] });
const wk = await build({ ...common, entryPoints: ['src/worker.js'] });
const b64 = (f, mime) => 'data:' + mime + ';base64,' + readFileSync(f).toString('base64');
const art = ART === 'official' ? { more: { logo: b64('art/more-logo.jpg', 'image/jpeg') }, lots: { logo: b64('art/lots-logo.jpg', 'image/jpeg') } } : null;
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
let html = readFileSync('src/index.html', 'utf8');
html = html.replace('/*__CSS__*/', () => readFileSync('src/styles.css', 'utf8'))
  .replace('</head>', () => '<meta name="build" content="' + BUILD + '">\n</head>')
  .replace('/*__ART__*/null', () => JSON.stringify(art))
  .replace('/*__WORKER__*/""', () => safe(JSON.stringify(wk.outputFiles[0].text)))
  .replace('/*__JS__*/', () => safe(app.outputFiles[0].text));
mkdirSync('site', { recursive: true });
writeFileSync('site/index.html', html);
writeFileSync('site/manifest.webmanifest', JSON.stringify({ name: "Huff N' Puff Slot Trainer", short_name: 'Huff Trainer', start_url: './', scope: './', display: 'standalone', background_color: '#0f2a17', theme_color: '#123d1f', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] }, null, 1));
writeFileSync('site/sw.js', "// Offline cache (versioned by build stamp). Network-first for the page so updates arrive.\nconst V='hpt-" + BUILD + "';const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];\nself.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)));self.skipWaiting();});\nself.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))));self.clients.claim();});\nself.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r;}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));});\n");
console.log('build', BUILD, 'art=' + ART, 'site/index.html', (html.length / 1024).toFixed(0) + ' KB');
