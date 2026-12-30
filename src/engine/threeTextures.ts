import * as THREE from 'three';
import { spriteUrl } from './spriteLoader';

const loader = new THREE.TextureLoader();
const textureCache = new Map<string, THREE.Texture>();

/**
 * 加载像素风 Three.js 贴图（NearestFilter 绝对锐利不模糊 + 正确 sRGB 色彩空间）
 * 标记 userData.loaded 防止 Safari 在异步加载期间切换到空白透明帧导致角色闪烁消失
 */
export function getPixelTexture(key: string, repeat = false): THREE.Texture {
  const cacheKey = repeat ? `${key}__rep` : key;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const tex = loader.load(spriteUrl(key), (loaded) => {
    loaded.userData.loaded = true;
    loaded.needsUpdate = true;
  });
  // 单文件离线版 dataURI 或同步缓存图片可能立刻完成
  const img = tex.image as HTMLImageElement | undefined;
  tex.userData.loaded = Boolean(img && img.complete && img.naturalWidth > 0);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  textureCache.set(cacheKey, tex);
  return tex;
}

/** 获取指定剑盾阶位的全部 12 张勇者步态贴图键名 */
export function getHeroPoseKeys(wTier: number, sTier: number): string[] {
  const dirs = ['down', 'up', 'left', 'right'];
  const frames = [0, 1, 3];
  const keys: string[] = [];
  for (const d of dirs) {
    for (const f of frames) {
      keys.push(`hero_eq/w${wTier}_s${sTier}_${d}_${f}`);
    }
  }
  return keys;
}

/** 预加载指定剑盾阶位的全部 12 张勇者步态贴图（4朝向 × 0/1/3帧），彻底杜绝移动端 Safari 走路闪隐 */
export function preloadHeroPoseTextures(wTier: number, sTier: number): void {
  for (const k of getHeroPoseKeys(wTier, sTier)) {
    getPixelTexture(k);
  }
}

/**
 * 并发预加载全部 Three.js 像素贴图到 textureCache（带进度回调与并发限流），
 * 确保进入游戏前全部地形、门、楼梯、道具、NPC 与魔物贴图已解码就绪，杜绝游玩途中逐张加载闪现
 */
export async function preloadPixelTextures(
  keys: string[],
  onProgress?: (done: number, total: number) => void,
  concurrency = 12
): Promise<void> {
  const unique = Array.from(new Set(keys));
  const total = unique.length;
  if (total === 0) return;

  let done = 0;
  let cursor = 0;

  const loadOne = (key: string) =>
    new Promise<void>((resolve) => {
      const existing = textureCache.get(key);
      if (existing && existing.userData.loaded) {
        done += 1;
        onProgress?.(done, total);
        resolve();
        return;
      }

      const finish = () => {
        done += 1;
        onProgress?.(done, total);
        resolve();
      };

      const tex = loader.load(
        spriteUrl(key),
        (loaded) => {
          loaded.userData.loaded = true;
          loaded.needsUpdate = true;
          finish();
        },
        undefined,
        () => finish()
      );
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      const img = tex.image as HTMLImageElement | undefined;
      tex.userData.loaded = Boolean(img && img.complete && img.naturalWidth > 0);
      textureCache.set(key, tex);
      if (tex.userData.loaded) {
        // 同步命中（如单文件 dataURI）时避免等待回调卡住
        queueMicrotask(() => {
          if (done < total) {
            // onLoad 会触发 finish，这里仅标记无需额外处理
          }
        });
      }
    });

  const workers = Array.from({ length: Math.min(concurrency, total) }, async () => {
    while (cursor < total) {
      const nextKey = unique[cursor++];
      await loadOne(nextKey);
    }
  });
  await Promise.all(workers);
}

let bgEqWarmupStarted = false;

/** 进入标题页后在后台低并发静默预热其余所有剑盾组合步态与战斗动作贴图 */
export function preloadRemainingHeroEquipmentInBackground(): void {
  if (bgEqWarmupStarted || typeof window === 'undefined') return;
  bgEqWarmupStarted = true;
  const extraKeys: string[] = [];
  for (let w = 0; w <= 5; w++) {
    for (let s = 0; s <= 5; s++) {
      extraKeys.push(...getHeroPoseKeys(w, s));
    }
  }
  // 战斗动作帧（静态 img 预热到浏览器缓存）
  const combatKeys = [
    'hero_combat_guard',
    'hero_combat_windup',
    'hero_combat_smear',
    'hero_combat_follow',
    'hero_fist_windup',
    'hero_fist_smear',
    'hero_fist_follow',
    'hero_g0', 'hero_g1', 'hero_g2', 'hero_g3', 'hero_g4', 'hero_g5',
    'hero_w1_windup', 'hero_w1_smear', 'hero_w1_follow',
    'hero_w2_windup', 'hero_w2_smear', 'hero_w2_follow',
    'hero_w3_windup', 'hero_w3_smear', 'hero_w3_follow',
    'hero_w4_windup', 'hero_w4_smear', 'hero_w4_follow',
    'hero_w5_windup', 'hero_w5_smear', 'hero_w5_follow',
  ];
  window.setTimeout(() => {
    void preloadPixelTextures(extraKeys, undefined, 4);
    for (const ck of combatKeys) {
      const img = new Image();
      img.src = spriteUrl(ck);
    }
  }, 400);
}

let softParticleTex: THREE.CanvasTexture | null = null;

/**
 * 生成柔和圆形辉光粒子贴图（替代生硬方块点），实现八方旅人级梦幻光尘、火星与星尘散景
 */
export function getSoftParticleTexture(): THREE.CanvasTexture {
  if (softParticleTex) return softParticleTex;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.22, 'rgba(255, 250, 230, 0.85)');
  g.addColorStop(0.52, 'rgba(255, 220, 150, 0.28)');
  g.addColorStop(1.0, 'rgba(255, 200, 120, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  softParticleTex = new THREE.CanvasTexture(c);
  softParticleTex.colorSpace = THREE.SRGBColorSpace;
  return softParticleTex;
}

/**
 * 程序化像素感 GLSL 地狱熔岩材质：
 * 焦黑浮岩硬壳 + 龟裂流动炽热岩浆脉络 + 沸腾脉动（高光自动触发 UnrealBloom 泛光）
 */
export function createLavaShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          v += amp * noise(p);
          p *= 2.03;
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        // 像素化世界坐标采样，保持 HD-2D 像素统一感同时呈现高级流动质感
        vec2 wp = floor(vWorldPos.xz * 26.0) / 26.0;
        vec2 flow1 = wp * 1.45 + vec2(uTime * 0.14, uTime * 0.06);
        vec2 flow2 = wp * 2.4 - vec2(uTime * 0.09, -uTime * 0.11);

        float n1 = fbm(flow1);
        float n2 = fbm(flow2 + n1 * 1.35);
        float ridge = 1.0 - abs(n2 * 2.0 - 1.0);
        float magma = pow(ridge, 2.2) + sin(uTime * 1.8 + n1 * 6.0) * 0.06;

        // 焦黑玄武岩岩壳 -> 暗血红 -> 炽橙 -> 熔融白黄核心
        vec3 crust = vec3(0.09, 0.04, 0.04);
        vec3 deepRed = vec3(0.55, 0.07, 0.03);
        vec3 hotOrange = vec3(1.15, 0.36, 0.04);
        vec3 coreYellow = vec3(1.55, 0.92, 0.28);

        vec3 col = mix(crust, deepRed, smoothstep(0.28, 0.52, magma));
        col = mix(col, hotOrange, smoothstep(0.50, 0.76, magma));
        col = mix(col, coreYellow, smoothstep(0.78, 0.96, magma));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * 程序化像素感 GLSL 深渊星海/幽暗水面材质：
 * 双层波纹焦散反光 + 深邃星云暗流 + 闪烁深空星光
 */
export function createStarryWaterShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 p = vWorldPos.xz;

        // 沉静深邃的夜空镜面水波（亮度严格控制在 Bloom 阈值以下，彻底杜绝发白浑浊的光斑虫纹）
        float s1 = sin(p.x * 2.1 + p.y * 5.2 + uTime * 0.95);
        float s2 = sin(p.x * 3.4 - p.y * 4.1 - uTime * 0.75);
        float fineRipple = sin(p.y * 14.0 + s1 * 0.9 + uTime * 1.45) * 0.5 + 0.5;
        float wave = (s1 * 0.55 + s2 * 0.45) * 0.5 + 0.5;

        // 深邃午夜靛蓝 -> 暗宝石蓝渐变（通透安静、不抢主场景焦点）
        vec3 deepIndigo = vec3(0.016, 0.042, 0.095);
        vec3 midNavy    = vec3(0.032, 0.088, 0.175);
        vec3 softSheen  = vec3(0.085, 0.215, 0.345);

        vec3 col = mix(deepIndigo, midNavy, wave * 0.85);
        // 细腻微弱的水面横向涟漪反光
        float shimmer = pow(fineRipple, 5.0) * smoothstep(0.35, 0.9, wave);
        col += softSheen * shimmer * 0.42;

        // 柔和深水微星倒影（极细锐利星点，克制优雅）
        vec2 starGrid = p * 4.8;
        vec2 cell = floor(starGrid);
        float rnd = hash21(cell);
        if (rnd > 0.91) {
          vec2 jitter = vec2(hash21(cell + 17.3), hash21(cell + 41.7)) - 0.5;
          vec2 local = fract(starGrid) - 0.5 - jitter * 0.55;
          float d = length(local);
          float twinkle = 0.45 + 0.55 * sin(uTime * 2.6 + rnd * 60.0);
          float star = smoothstep(0.085, 0.01, d) * twinkle;
          col += vec3(0.42, 0.58, 0.78) * star * 0.75;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * 八方旅人（Octopath Traveler）强移轴景深（双环 17 采样散景）+ 柔和暗角后期 Shader
 * - 焦点带（uFocusY）实时锁定勇者屏幕纵坐标：勇者周围 100% 锐利，远景（上方）与近景（下方）呈现强烈微缩模型散景虚化
 */
export const TiltShiftShader = {
  uniforms: {
    tDiffuse: { value: null },
    uFocusY: { value: 0.50 },
    uBlurAmount: { value: 0.0056 },
    uVignette: { value: 0.22 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uFocusY;
    uniform float uBlurAmount;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      float dist = abs(vUv.y - uFocusY);
      // 紧致清晰焦带（0.13 内绝对清晰），外部迅速过渡为强烈八方旅人移轴散景
      float blurFactor = smoothstep(0.13, 0.44, dist);
      float r1 = uBlurAmount * blurFactor;
      float r2 = r1 * 0.52;

      vec4 col = texture2D(tDiffuse, vUv) * 0.14;

      // 内环 8 采样
      col += texture2D(tDiffuse, vUv + vec2( r2,  0.0)) * 0.065;
      col += texture2D(tDiffuse, vUv + vec2(-r2,  0.0)) * 0.065;
      col += texture2D(tDiffuse, vUv + vec2(0.0,  r2)) * 0.065;
      col += texture2D(tDiffuse, vUv + vec2(0.0, -r2)) * 0.065;
      col += texture2D(tDiffuse, vUv + vec2( r2 * 0.707,  r2 * 0.707)) * 0.055;
      col += texture2D(tDiffuse, vUv + vec2(-r2 * 0.707,  r2 * 0.707)) * 0.055;
      col += texture2D(tDiffuse, vUv + vec2( r2 * 0.707, -r2 * 0.707)) * 0.055;
      col += texture2D(tDiffuse, vUv + vec2(-r2 * 0.707, -r2 * 0.707)) * 0.055;

      // 外环 8 采样（强景深微缩散景感）
      col += texture2D(tDiffuse, vUv + vec2( r1,  0.0)) * 0.05;
      col += texture2D(tDiffuse, vUv + vec2(-r1,  0.0)) * 0.05;
      col += texture2D(tDiffuse, vUv + vec2(0.0,  r1)) * 0.05;
      col += texture2D(tDiffuse, vUv + vec2(0.0, -r1)) * 0.05;
      col += texture2D(tDiffuse, vUv + vec2( r1 * 0.707,  r1 * 0.707)) * 0.045;
      col += texture2D(tDiffuse, vUv + vec2(-r1 * 0.707,  r1 * 0.707)) * 0.045;
      col += texture2D(tDiffuse, vUv + vec2( r1 * 0.707, -r1 * 0.707)) * 0.045;
      col += texture2D(tDiffuse, vUv + vec2(-r1 * 0.707, -r1 * 0.707)) * 0.045;

      // 柔和暗角（舒适不过暗）
      vec2 centered = vUv - 0.5;
      float vig = 1.0 - dot(centered, centered) * uVignette * 2.0;
      col.rgb *= clamp(vig, 0.72, 1.0);

      gl_FragColor = col;
    }
  `,
};
