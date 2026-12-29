import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { resolveAssetUrl, spriteRegistry, spriteUrl } from './engine/spriteLoader';
import { sound } from './engine/sound';
import { getLanguage } from './engine/i18n';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// 提前预解码首曲 BGM 与核心短音效（开发模式与单文件版均生效，确保首次点击 0ms 出声）
const audioWarmupPromise = sound.warmup();

// 单文件离线版启动加载遮罩：并行预解码核心贴图与首曲音频后平滑淡出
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
  let audioReady = false;
  const totalTasks = keyUrls.length + 1;
  const updateBar = (text: string) => {
    const completed = done + (audioReady ? 1 : 0);
    setProgress(65 + Math.round((completed / totalTasks) * 35), text);
  };

  const bootLang = getLanguage();
  const bootTxt =
    bootLang === 'en'
      ? {
          decodingAll: 'Pre-decoding sprites and BGM…',
          decodingSprites: (d: number, t: number) => `Decoding core sprites (${d}/${t})…`,
          audioReady: 'Audio ready…',
          ready: 'Ready',
        }
      : bootLang === 'ja'
        ? {
            decodingAll: 'スプライトとBGMを準備中…',
            decodingSprites: (d: number, t: number) => `コアスプライト読込中 (${d}/${t})…`,
            audioReady: 'BGM準備完了…',
            ready: '準備完了',
          }
        : {
            decodingAll: '正在预解码贴图与首曲背景音乐…',
            decodingSprites: (d: number, t: number) => `正在解码核心贴图 (${d}/${t})…`,
            audioReady: '背景音乐已就绪…',
            ready: '准备就绪',
          };

  setProgress(65, bootTxt.decodingAll);

  const preloadOne = (url: string) =>
    new Promise<void>((resolve) => {
      const img = new Image();
      const finish = () => {
        done += 1;
        updateBar(audioReady ? bootTxt.decodingSprites(done, keyUrls.length) : bootTxt.decodingAll);
        resolve();
      };
      img.onload = finish;
      img.onerror = finish;
      img.src = url;
    });

  const audioStage = audioWarmupPromise.then(() => {
    audioReady = true;
    updateBar(bootTxt.audioReady);
  });

  const dismiss = () => {
    setProgress(100, bootTxt.ready);
    window.setTimeout(() => {
      splash.style.opacity = '0';
      (window as unknown as { __BOOT_READY__?: boolean }).__BOOT_READY__ = true;
      window.dispatchEvent(new Event('mt:boot-ready'));
      window.setTimeout(() => splash.remove(), 460);
    }, 160);
  };

  Promise.race([
    Promise.all([...keyUrls.map(preloadOne), audioStage]),
    new Promise<void>((resolve) => window.setTimeout(resolve, 2200)),
  ]).then(dismiss);
} else {
  // 开发模式无 boot-splash 时直接标记就绪，保留 Press Any Key 标题仪式感
  (window as unknown as { __BOOT_READY__?: boolean }).__BOOT_READY__ = true;
  window.dispatchEvent(new Event('mt:boot-ready'));
}
