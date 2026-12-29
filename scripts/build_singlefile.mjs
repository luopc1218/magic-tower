import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const publicDir = path.join(root, 'public');
const releaseDir = path.join(root, 'release');
const outFile = path.join(releaseDir, 'MagicTower-HD2D-v1.0.html');

// 1. Clean dist and run production build
fs.rmSync(distDir, { recursive: true, force: true });
execSync('npm run build', { cwd: root, stdio: 'inherit' });

// 2. Read built HTML, CSS, and JS
const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const cssMatch = indexHtml.match(/<link[^>]+href="([^"]+\.css)"[^>]*>/);
const jsMatch = indexHtml.match(/<script[^>]+src="([^"]+\.js)"[^>]*><\/script>/);
if (!cssMatch || !jsMatch) {
  throw new Error('Could not locate built CSS or JS in dist/index.html');
}
const cssPath = path.join(distDir, cssMatch[1].replace(/^\//, ''));
const jsPath = path.join(distDir, jsMatch[1].replace(/^\//, ''));
const cssCode = fs.readFileSync(cssPath, 'utf8');
const jsCode = fs.readFileSync(jsPath, 'utf8').replace(/<\/script>/gi, '<\\/script>');

// 3. Collect and embed all public sprites & sfx (compressing large remixed BGMs to 112k MP3 for lean single-file size)
const assets = {};
const tmpAudioDir = '/tmp/mt_singlefile_bgm';
fs.rmSync(tmpAudioDir, { recursive: true, force: true });
fs.mkdirSync(tmpAudioDir, { recursive: true });

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walk(full));
    else results.push(full);
  }
  return results;
}

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
};

const allFiles = walk(publicDir);
let count = 0;
for (const file of allFiles) {
  const ext = path.extname(file).toLowerCase();
  const mime = MIME_MAP[ext];
  if (!mime) continue;
  const rel = '/' + path.relative(publicDir, file).split(path.sep).join('/');
  let buf;
  if (rel.startsWith('/sfx/remixed/') && ext === '.mp3') {
    const tmpOut = path.join(tmpAudioDir, path.basename(file));
    execSync(`ffmpeg -y -v error -i "${file}" -c:a libmp3lame -b:a 112k -ar 44100 -ac 2 "${tmpOut}"`);
    buf = fs.readFileSync(tmpOut);
  } else {
    buf = fs.readFileSync(file);
  }
  assets[rel] = `data:${mime};base64,${buf.toString('base64')}`;
  count++;
}

fs.rmSync(tmpAudioDir, { recursive: true, force: true });

// 4. Assemble standalone offline HTML
const assetsJson = JSON.stringify(assets).replace(/<\/script>/gi, '<\\/script>');
const standaloneHtml = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>魔塔 · HD-2D v1.0</title>
    <style>${cssCode}</style>
    <script>window.__EMBEDDED_ASSETS__=${assetsJson};</script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module">${jsCode}</script>
  </body>
</html>
`;

fs.mkdirSync(releaseDir, { recursive: true });
fs.writeFileSync(outFile, standaloneHtml, 'utf8');
const mb = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
console.log(`Built standalone single-file HTML (${count} embedded assets): ${outFile} (${mb} MB)`);
