import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { resolveAssetUrl, spriteRegistry, spriteUrl } from './engine/spriteLoader';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// 单文件离线版启动加载遮罩：预解码标题封面与核心精灵后平滑淡出
const splash = document.getElementById('boot-splash');
if (splash) {
  const bar = document.getElementById('boot-bar');
  const status = document.getElementById('boot-status');
  const setProgress = (pct: number, text: string) => {
    if (bar) bar.style.width = `${pct}%`;
    if (status) status.textContent = text;
  };

  spriteRegistry.init();
  const keyUrls = [
    resolveAssetUrl('/sprites/title_bg.jpg?v=1'),
    spriteUrl('hero_down_0'),
    spriteUrl('tile_wall'),
    spriteUrl('tile_floor'),
    spriteUrl('npc_fairy'),
  ];

  let done = 0;
  setProgress(65, '正在解码核心贴图与场景资源…');

  const preloadOne = (url: string) =>
    new Promise<void>((resolve) => {
      const img = new Image();
      const finish = () => {
        done += 1;
        setProgress(65 + Math.round((done / keyUrls.length) * 35), `正在解码核心贴图 (${done}/${keyUrls.length})…`);
        resolve();
      };
      img.onload = finish;
      img.onerror = finish;
      img.src = url;
    });

  const dismiss = () => {
    setProgress(100, '准备就绪');
    window.setTimeout(() => {
      splash.style.opacity = '0';
      window.setTimeout(() => splash.remove(), 460);
    }, 180);
  };

  Promise.race([
    Promise.all(keyUrls.map(preloadOne)),
    new Promise<void>((resolve) => window.setTimeout(resolve, 1800)),
  ]).then(dismiss);
}
