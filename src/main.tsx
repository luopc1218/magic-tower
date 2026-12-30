import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import {
  ALL_PRELOAD_SPRITE_KEYS,
  resolveAssetUrl,
  spriteRegistry,
} from './engine/spriteLoader';
import {
  getHeroPoseKeys,
  preloadPixelTextures,
  preloadRemainingHeroEquipmentInBackground,
} from './engine/threeTextures';
import { loadAutoSnapshot } from './engine/storage';
import { sound } from './engine/sound';
import { getLanguage } from './engine/i18n';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// 提前预解码首曲 BGM 与核心短音效（在线版与单文件版均生效，确保首次点击 0ms 出声）
const audioWarmupPromise = sound.warmup();

// 统一启动预加载遮罩（GitHub Pages 在线版与单文件离线版一致）：
// 启动阶段一次性将全部地形、门、楼梯、道具、NPC、魔物及当前存档勇者贴图预解码入 Three.js 缓存，杜绝局内逐张加载闪现
const splash = document.getElementById('boot-splash');
if (splash) {
  const bar = document.getElementById('boot-bar');
  const status = document.getElementById('boot-status');
  const isEmbedded = Boolean(
    (window as unknown as { __EMBEDDED_ASSETS__?: Record<string, string> }).__EMBEDDED_ASSETS__
  );
  const basePct = isEmbedded ? 55 : 10;
  const setProgress = (pct: number, text: string) => {
    if (bar) bar.style.width = `${Math.min(100, Math.max(basePct, pct))}%`;
    if (status) status.textContent = text;
  };

  spriteRegistry.init();

  // 收集全部核心贴图 + 初始勇者(0,0) + 当前自动存档剑盾阶位步态贴图
  const preloadKeys = [...ALL_PRELOAD_SPRITE_KEYS, ...getHeroPoseKeys(0, 0)];
  try {
    const saved = loadAutoSnapshot();
    if (saved) {
      preloadKeys.push(...getHeroPoseKeys(saved.hero.weaponTier, saved.hero.shieldTier));
    }
  } catch {
    // 忽略读取异常
  }

  const bootLang = getLanguage();
  const bootTxt =
    bootLang === 'en'
      ? {
          loading: (d: number, t: number) => `Preloading sprites & audio (${d}/${t})…`,
          ready: 'Ready',
        }
      : bootLang === 'ja'
        ? {
            loading: (d: number, t: number) => `テクスチャと音声を事前読込中 (${d}/${t})…`,
            ready: '準備完了',
          }
        : {
            loading: (d: number, t: number) => `正在预加载全部贴图与音频 (${d}/${t})…`,
            ready: '准备就绪',
          };

  const uniqueCount = new Set(preloadKeys).size;
  const totalTasks = uniqueCount + 2; // 全部精灵 + 标题背景图 + 音频预热
  let completedTasks = 0;

  const tick = () => {
    completedTasks += 1;
    const pct = basePct + Math.round((completedTasks / totalTasks) * (100 - basePct));
    setProgress(pct, bootTxt.loading(Math.min(completedTasks, totalTasks), totalTasks));
  };

  setProgress(basePct, bootTxt.loading(0, totalTasks));

  const titleBgStage = new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => {
      tick();
      resolve();
    };
    img.onerror = () => {
      tick();
      resolve();
    };
    img.src = resolveAssetUrl('/sprites/title_bg.jpg?v=1');
  });

  const audioStage = audioWarmupPromise.then(() => {
    tick();
  });

  const texturesStage = preloadPixelTextures(
    preloadKeys,
    () => {
      tick();
    },
    isEmbedded ? 24 : 12
  );

  let dismissed = false;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    setProgress(100, bootTxt.ready);
    window.setTimeout(() => {
      splash.style.opacity = '0';
      (window as unknown as { __BOOT_READY__?: boolean }).__BOOT_READY__ = true;
      window.dispatchEvent(new Event('mt:boot-ready'));
      preloadRemainingHeroEquipmentInBackground();
      window.setTimeout(() => splash.remove(), 460);
    }, 160);
  };

  Promise.race([
    Promise.all([titleBgStage, audioStage, texturesStage]),
    new Promise<void>((resolve) => window.setTimeout(resolve, 12000)),
  ]).then(dismiss);
} else {
  (window as unknown as { __BOOT_READY__?: boolean }).__BOOT_READY__ = true;
  window.dispatchEvent(new Event('mt:boot-ready'));
  preloadRemainingHeroEquipmentInBackground();
}
