// Gera site/index.html a partir do HTML do artifact do Planner 2027.
// Uso: node tools/build.mjs <artifact.html> [pasta-do-site]
// Mantém o CSS e o código do app iguais; só troca o salvamento (Claude → Supabase, via sync.js)
// e NÃO copia os dados pessoais (o estado vem do banco depois do login).
import fs from 'node:fs';
import path from 'node:path';

const [src, outDir = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'site')] = process.argv.slice(2);
if (!src) { console.error('uso: node tools/build.mjs <artifact.html> [site]'); process.exit(1); }
const html = fs.readFileSync(src, 'utf8');

const pick = (re, name) => { const m = html.match(re); if (!m) throw new Error('não achei ' + name); return m[1]; };
const css = pick(/<style id="css">([\s\S]*?)<\/style>/, 'css');
const app = pick(/<script id="app">([\s\S]*?)<\/script><\/body>/, 'app');
const fonts = pick(/<link href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)" rel="stylesheet">/, 'fonts');
if (!app.includes("use('artifact')")) throw new Error('o app mudou: não achei use(\'artifact\')');
if (app.includes('</script')) throw new Error('app contém </script');

const gateCss = fs.readFileSync(path.join(outDir, 'gate.css'), 'utf8');
const out = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Planner 2027</title>
<meta name="theme-color" content="#fffdf8">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Planner">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="icon" type="image/png" href="favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${fonts}" rel="stylesheet">
<style id="css">${css}</style>
<style>${gateCss}</style>
</head><body><div id="root"></div>
<div id="gate" hidden></div>
<script type="application/json" id="state">{}</script>
<script type="text/plain" id="app">${app}</script>
<script src="supabase.js"></script>
<script src="config.js"></script>
<script src="sync.js"></script>
</body></html>
`;
fs.writeFileSync(path.join(outDir, 'index.html'), out);
console.log('ok:', path.join(outDir, 'index.html'), out.length, 'bytes');
