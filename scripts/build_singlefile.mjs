import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const publicDir = path.join(root, 'public');
const releaseDir = path.join(root, 'release');
const outFile = path.join(releaseDir, 'MagicTower-HD2D-v1.1.html');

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
const cssPath = path.join(distDir, cssMatch[1].replace(/^\.?\//, ''));
const jsPath = path.join(distDir, jsMatch[1].replace(/^\.?\//, ''));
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

// 4. Assemble standalone offline HTML (with instant 0ms gothic boot splash before parsing the asset bundle)
const assetsJson = JSON.stringify(assets).replace(/<\/script>/gi, '<\\/script>');
const standaloneHtml = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
    <meta name="theme-color" content="#0a0808" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <title>魔塔 · HD-2D v1.1</title>
    <style>
      html,body{margin:0;padding:0;background:#0a0808;color:#e8d7b4;overflow:hidden}
      #boot-splash{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(circle at 50% 42%,#1e1513 0%,#0b0808 72%);transition:opacity .45s ease;font-family:'Songti SC','Noto Serif SC',Georgia,serif}
      #boot-title{font-size:44px;letter-spacing:14px;color:#f3dca2;text-shadow:0 4px 24px rgba(0,0,0,.9),0 0 18px rgba(235,194,96,.28);margin:0;padding-left:14px}
      #boot-sub{font-size:12px;letter-spacing:4px;color:#9f8c70;text-transform:uppercase;margin-top:-10px}
      #boot-track{width:260px;height:6px;background:rgba(255,245,220,.08);border:1px solid rgba(196,162,98,.38);padding:1px;box-shadow:0 4px 16px rgba(0,0,0,.65)}
      #boot-bar{height:100%;width:18%;background:linear-gradient(90deg,#9c6b22 0%,#f2cf74 100%);transition:width .28s ease}
      #boot-status{font-family:-apple-system,'PingFang SC',sans-serif;font-size:12px;color:#bca98c;letter-spacing:1px}
    </style>
    <style>${cssCode}</style>
  </head>
  <body>
    <div id="boot-splash">
      <h1 id="boot-title">魔 塔</h1>
      <div id="boot-sub">HD-2D · v1.1</div>
      <div id="boot-track"><div id="boot-bar"></div></div>
      <div id="boot-status">正在解析离线地牢资源…</div>
    </div>
    <div id="root"></div>
    <script>window.__EMBEDDED_ASSETS__=${assetsJson};</script>
    <script>(function(){var b=document.getElementById('boot-bar'),s=document.getElementById('boot-status');if(b)b.style.width='55%';if(s)s.textContent='正在初始化 3D 渲染引擎…';})();</script>
    <script type="module">${jsCode}</script>
  </body>
</html>
`;

fs.mkdirSync(releaseDir, { recursive: true });
fs.writeFileSync(outFile, standaloneHtml, 'utf8');
const mb = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
console.log(`Built standalone single-file HTML (${count} embedded assets): ${outFile} (${mb} MB)`);
