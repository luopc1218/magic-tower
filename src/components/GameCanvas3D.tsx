import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  CombatFlash,
  Direction,
  DoorAnimation,
  FloatingEffect,
  HeroState,
  NpcDef,
  TileCell,
} from '../types/game';
import { getEffectiveMonster } from '../data/monsters';
import { calculateCombat } from '../engine/combat';
import {
  createLavaShaderMaterial,
  createStarryWaterShaderMaterial,
  getPixelTexture,
  getSoftParticleTexture,
  preloadHeroPoseTextures,
  TiltShiftShader,
} from '../engine/threeTextures';
import type { GraphicsQuality } from '../engine/settings';
import { getLanguage } from '../engine/i18n';
import type { HeroMotion } from './GameCanvas';

const GRID_SIZE = 11;

const ITEM_SPRITE_KEY: Record<string, string> = {
  key_yellow: 'i_key_yellow',
  key_blue: 'i_key_blue',
  key_red: 'i_key_red',
  key_bundle: 'i_key_bundle',
  gem_red: 'i_gem_red',
  gem_blue: 'i_gem_blue',
  potion_red: 'i_potion_red',
  potion_blue: 'i_potion_blue',
  sword_iron: 'i_sword_iron',
  sword_steel: 'i_sword_steel',
  sword_azure: 'i_sword_azure',
  sword_holy: 'i_sword_holy',
  sword_star: 'i_sword_star',
  shield_iron: 'i_shield_iron',
  shield_steel: 'i_shield_steel',
  shield_gold: 'i_shield_gold',
  shield_star: 'i_shield_star',
  shield_radiant: 'i_shield_radiant',
  book: 'i_book',
  flyer: 'i_flyer',
  holy_water: 'i_holy_water',
  cross: 'i_cross',
  gold_bar: 'i_lucky_coin',
  hammer: 'i_pickaxe',
  feather: 'i_feather',
  big_feather: 'i_big_feather',
  wand_ice: 'i_wand_ice',
  wand_fire: 'i_wand_fire',
  wand_heart: 'i_wand_heart',
  gem_abyss_red: 'i_gem_abyss_red',
  gem_abyss_blue: 'i_gem_abyss_blue',
  potion_abyss: 'i_potion_abyss',
  abyss_chest_gold: 'i_abyss_gold',
  abyss_keyring: 'i_abyss_keyring',
  abyss_chalice: 'i_abyss_chalice',
  abyss_pickaxe: 'i_abyss_pickaxe',
  sword_godslayer: 'i_sword_godslayer',
  shield_eternal: 'i_shield_eternal',
};

const NPC_SPRITE_KEY: Record<string, string> = {
  fairy: 'npc_fairy',
  elder: 'npc_elder',
  merchant: 'npc_merchant',
  merchant_buy: 'npc_merchant',
  merchant_sell: 'npc_merchant',
  thief: 'npc_thief',
  princess: 'npc_princess',
};

function inferStairDir(grid: TileCell[][], gx: number, gy: number): Direction {
  const blocked = (k: TileCell['kind']) => k === 'wall' || k === 'lava' || k === 'starry';
  const dirs: Array<{ dir: Direction; dx: number; dy: number }> = [
    { dir: 'down', dx: 0, dy: 1 },
    { dir: 'up', dx: 0, dy: -1 },
    { dir: 'left', dx: -1, dy: 0 },
    { dir: 'right', dx: 1, dy: 0 },
  ];
  for (const d of dirs) {
    const nx = gx + d.dx;
    const ny = gy + d.dy;
    if (nx >= 0 && nx < 11 && ny >= 0 && ny < 11 && !blocked(grid[ny][nx].kind)) {
      return d.dir;
    }
  }
  return 'down';
}

/** 统一门朝向判定（覆盖砖墙、暗墙、岩浆、星海、祭坛边界，确保所有 27 层桥梁与走廊门都严格垂直截断通路） */
function isDoorVertical(grid: TileCell[][], gx: number, gy: number): boolean {
  const isBarrier = (cx: number, cy: number) => {
    if (cx < 0 || cx >= GRID_SIZE || cy < 0 || cy >= GRID_SIZE) return true;
    const k = grid[cy][cx].kind;
    return (
      k === 'wall' ||
      k === 'fake_wall' ||
      k === 'lava' ||
      k === 'starry' ||
      k === 'shop_left' ||
      k === 'shop_center' ||
      k === 'shop_right'
    );
  };
  const lrBarriers = (isBarrier(gx - 1, gy) ? 1 : 0) + (isBarrier(gx + 1, gy) ? 1 : 0);
  const udBarriers = (isBarrier(gx, gy - 1) ? 1 : 0) + (isBarrier(gx, gy + 1) ? 1 : 0);
  if (udBarriers !== lrBarriers) return udBarriers > lrBarriers;
  // 极少数四周无贴身墙体的独立门（如 23F/24F/25F 入口），向外看 2 格判断通道走向
  const lrFar = (isBarrier(gx - 2, gy) ? 1 : 0) + (isBarrier(gx + 2, gy) ? 1 : 0);
  const udFar = (isBarrier(gx, gy - 2) ? 1 : 0) + (isBarrier(gx, gy + 2) ? 1 : 0);
  return udFar > lrFar;
}

interface AnimatedEntity {
  mesh: THREE.Mesh;
  kind: 'slime' | 'flying' | 'humanoid' | 'boss' | 'npc_fairy' | 'npc' | 'item';
  baseY: number;
  baseX: number;
  baseZ: number;
  phase: number;
}

interface TorchRig {
  light: THREE.PointLight;
  flame: THREE.Mesh;
  baseIntensity: number;
  phase: number;
  x: number;
  y: number;
  z: number;
}

interface WallEntry {
  mesh: THREE.Mesh;
  gx: number;
  gz: number;
  baseY: number;
}

interface GameCanvas3DProps {
  currentFloor: number;
  grid: TileCell[][];
  theme: 'entrance' | 'dungeon' | 'crypt' | 'sanctum';
  hero: HeroState;
  monsterFlags?: { boss16Defeated?: boolean; boss19Defeated?: boolean };
  cameraYawStep: number;
  graphicsQuality: GraphicsQuality;
  heroMotion: HeroMotion | null;
  showDamageOverlay: boolean;
  doorAnimations: DoorAnimation[];
  floatingEffects: FloatingEffect[];
  combatFlashes: CombatFlash[];
  onTileTap?: (x: number, y: number) => void;
}

export const GameCanvas3D: React.FC<GameCanvas3DProps> = (props) => {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const webglHostRef = useRef<HTMLDivElement | null>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewSizeRef = useRef({ width: 960, height: 720 });

  // 用 ref 持有最新 props，避免每帧重建 WebGL 渲染器
  const propsRef = useRef(props);
  propsRef.current = props;

  // 场景持久对象引用
  const levelGroupRef = useRef<THREE.Group | null>(null);
  const animEntitiesRef = useRef<AnimatedEntity[]>([]);
  const torchesRef = useRef<TorchRig[]>([]);
  const wallsRef = useRef<WallEntry[]>([]);
  const lavaTilesRef = useRef<Array<{ x: number; z: number }>>([]);
  const starryTilesRef = useRef<Array<{ x: number; z: number }>>([]);
  const lavaMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const starryMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const heroGroupRef = useRef<THREE.Group | null>(null);
  const heroMeshRef = useRef<THREE.Mesh | null>(null);
  const heroLightRef = useRef<THREE.PointLight | null>(null);
  const doorFxGroupRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const pointerDownRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const billboardMatCacheRef = useRef<Map<string, THREE.MeshStandardMaterial>>(new Map());
  const torchLightPoolRef = useRef<THREE.PointLight[]>([]);

  // 初始化 Three.js 场景、灯光、后期（Bloom + 移轴景深）与自适应全窗口主循环
  useEffect(() => {
    const frame = frameRef.current;
    const host = webglHostRef.current;
    if (!frame || !host) return;

    const initW = Math.max(320, frame.clientWidth || 960);
    const initH = Math.max(320, frame.clientHeight || 720);
    viewSizeRef.current = { width: initW, height: initH };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c090a');
    scene.fog = new THREE.FogExp2('#0e0b0c', 0.020);

    // 八方旅人固定斜俯视透视相机（支持 Q/E 90° 平滑轨道旋转 + 紧贴跟随勇者）
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.5, 65);
    cameraRef.current = camera;
    const CAM_OFFSET_Y = 9.8;
    const CAM_RADIUS = 10.2;
    const camTarget = new THREE.Vector3(propsRef.current.hero.x, 0, propsRef.current.hero.y);
    let currentYaw = propsRef.current.cameraYawStep * (Math.PI / 2);
    camera.position.set(
      camTarget.x + Math.sin(currentYaw) * CAM_RADIUS,
      CAM_OFFSET_Y,
      camTarget.z + Math.cos(currentYaw) * CAM_RADIUS
    );
    camera.lookAt(camTarget);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    rendererRef.current = renderer;
    const isCoarsePointer =
      typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    const initQ = propsRef.current.graphicsQuality;
    const maxDpr = isCoarsePointer ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, initQ === 'low' ? 1 : initQ === 'medium' ? 1.5 : maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(initW, initH, false);
    // 移动端关闭实时阴影贴图，极大加速 Safari WebGL 切层与渲染帧率（PC 保持原设置）
    renderer.shadowMap.enabled = initQ !== 'low' && !isCoarsePointer;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    // 后期管线：主渲染 -> UnrealBloom 强泛光 -> 八方旅人移轴景深 -> sRGB 输出
    // 移动端显式采用 UnsignedByteType + samples:0 帧缓冲，100% 兼容 iOS Safari（零黑屏）且完整保留 PC 同款 Bloom 与移轴景深！
    const mobileRenderTarget = isCoarsePointer
      ? new THREE.WebGLRenderTarget(initW, initH, {
          type: THREE.UnsignedByteType,
          samples: 0,
        })
      : undefined;
    const composer = new EffectComposer(renderer, mobileRenderTarget);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(isCoarsePointer ? Math.round(initW * 0.75) : initW, isCoarsePointer ? Math.round(initH * 0.75) : initH),
      isCoarsePointer ? 0.42 : 0.46,
      0.52,
      0.72
    );
    composer.addPass(bloomPass);
    const tiltShiftPass = new ShaderPass(TiltShiftShader);
    tiltShiftPass.enabled = initQ === 'high';
    composer.addPass(tiltShiftPass);
    composer.addPass(new OutputPass());

    const syncViewportSize = (w: number, h: number) => {
      const safeW = Math.max(320, Math.floor(w));
      const safeH = Math.max(320, Math.floor(h));
      viewSizeRef.current = { width: safeW, height: safeH };
      camera.aspect = safeW / safeH;
      camera.updateProjectionMatrix();
      renderer.setSize(safeW, safeH, false);
      composer.setSize(safeW, safeH);
      bloomPass.setSize(safeW, safeH);
      const hud = hudCanvasRef.current;
      if (hud) {
        const curDpr = Math.min(window.devicePixelRatio || 1, 2);
        hud.width = Math.round(safeW * curDpr);
        hud.height = Math.round(safeH * curDpr);
      }
    };
    syncViewportSize(initW, initH);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          syncViewportSize(width, height);
        }
      }
    });
    resizeObserver.observe(frame);
    const onOrientationChange = () => {
      window.setTimeout(() => {
        if (frame.clientWidth > 0 && frame.clientHeight > 0) {
          syncViewportSize(frame.clientWidth, frame.clientHeight);
        }
      }, 120);
    };
    window.addEventListener('orientationchange', onOrientationChange);

    // 3D 光影体系：护眼冷暖半球底光 + 斜向实时阴影主光 + 勇者火把动态点光
    const hemiLight = new THREE.HemisphereLight('#c8d4f0', '#382a24', 0.92);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#ffecd2', 1.15);
    dirLightRef.current = dirLight;
    dirLight.position.set(11, 18, 12);
    dirLight.castShadow = initQ !== 'low';
    const smSize = initQ === 'high' ? 2048 : 1024;
    dirLight.shadow.mapSize.set(smSize, smSize);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 42;
    dirLight.shadow.camera.left = -9;
    dirLight.shadow.camera.right = 9;
    dirLight.shadow.camera.top = 9;
    dirLight.shadow.camera.bottom = -9;
    dirLight.shadow.bias = -0.0008;
    scene.add(dirLight);

    // 柔和暗红背补光，突出 3D 砖墙边缘轮廓与暗黑哥特氛围
    const rimLight = new THREE.DirectionalLight('#9f3a48', 0.35);
    rimLight.position.set(-8, 10, -8);
    scene.add(rimLight);

    // 关卡建筑与静态/动态实体容器
    const levelGroup = new THREE.Group();
    scene.add(levelGroup);
    levelGroupRef.current = levelGroup;

    const doorFxGroup = new THREE.Group();
    scene.add(doorFxGroup);
    doorFxGroupRef.current = doorFxGroup;

    // 3D 勇者纸片人（使用烘焙好的独立阶位武器+护盾移动贴图，零浮空穿模）
    const heroGroup = new THREE.Group();
    const heroGeo = new THREE.PlaneGeometry(1.12, 1.12);
    const heroMat = new THREE.MeshStandardMaterial({
      map: getPixelTexture('hero_eq/w0_s0_down_0'),
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const heroMesh = new THREE.Mesh(heroGeo, heroMat);
    heroMesh.position.set(0, 0.56, 0);
    heroMesh.rotation.x = -0.22; // 微微后仰迎向斜俯视相机，防止透视压扁（八方旅人经典技巧）
    heroMesh.castShadow = true;
    heroMesh.receiveShadow = true;
    heroGroup.add(heroMesh);

    const heroLight = new THREE.PointLight('#ffaa55', 2.4, 6.2, 1.6);
    heroLight.position.set(0, 1.05, 0.25);
    heroGroup.add(heroLight);

    // 固定数量火把点光源池（常驻 4 盏，切层只移坐标不增删光源 -> 保留摇曳壁灯光影同时彻底杜绝 Safari Shader 重编译！）
    const torchPool: THREE.PointLight[] = [];
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight('#ff9a3c', 0, 5.8, 1.65);
      pl.position.set(0, -10, 0);
      scene.add(pl);
      torchPool.push(pl);
    }
    torchLightPoolRef.current = torchPool;
    preloadHeroPoseTextures(propsRef.current.hero.weaponTier ?? 0, propsRef.current.hero.shieldTier ?? 0);

    scene.add(heroGroup);
    heroGroupRef.current = heroGroup;
    heroMeshRef.current = heroMesh;
    heroLightRef.current = heroLight;

    const softGlowTex = getSoftParticleTexture();

    // 粒子系统 A：柔和圆形辉光金色地牢光尘（八方旅人梦幻散景光斑）
    const dustCount = 120;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = Math.random() * 12 - 1;
      dustPos[i * 3 + 1] = 0.22 + Math.random() * 2.8;
      dustPos[i * 3 + 2] = Math.random() * 12 - 1;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      map: softGlowTex,
      color: '#ffe4a8',
      size: 0.24,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(dustGeo, dustMat));

    // 粒子系统 B：仅从真实熔岩与壁灯火把/祭坛火盆升腾的柔和火星（绝不从勇者头上冒火！）
    const emberCount = 85;
    const emberPos = new Float32Array(emberCount * 3);
    const emberLife = new Float32Array(emberCount);
    for (let i = 0; i < emberCount; i++) {
      emberPos[i * 3 + 1] = -10;
      emberLife[i] = Math.random();
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    const emberMat = new THREE.PointsMaterial({
      map: softGlowTex,
      color: '#ff7b29',
      size: 0.26,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(emberGeo, emberMat));

    // 粒子系统 C：星海深渊柔和幽蓝星尘
    const starCount = 70;
    const starPos = new Float32Array(starCount * 3);
    const starLife = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3 + 1] = -10;
      starLife[i] = Math.random();
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      map: softGlowTex,
      color: '#a5b4fc',
      size: 0.22,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    // 初始化程序化 GLSL 熔岩与深渊星海波纹材质
    lavaMatRef.current = createLavaShaderMaterial();
    starryMatRef.current = createStarryWaterShaderMaterial();

    const tmpProj = new THREE.Vector3();
    let lastHeroTexKey = '';
    let rafId = 0;

    const animate = (now: number) => {
      const p = propsRef.current;
      const t = now * 0.001;

      // 1. 驱动 GLSL 地狱熔岩与深渊星海水波着色器时间
      if (lavaMatRef.current) {
        lavaMatRef.current.uniforms.uTime.value = t;
      }
      if (starryMatRef.current) {
        starryMatRef.current.uniforms.uTime.value = t;
      }

      // 2. 多层 3D 粒子动画（光尘 + 熔岩/火把火星 + 星海星尘）
      const dAttr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        let y = dAttr.getY(i) + 0.0045;
        if (y > 3.0) y = 0.18;
        dAttr.setY(i, y);
        dAttr.setX(i, dAttr.getX(i) + Math.sin(t * 0.9 + i) * 0.002);
      }
      dAttr.needsUpdate = true;

      // 熔岩 + 墙壁火把/祭坛火盆上升火星（不从勇者头上生成）
      const eAttr = emberGeo.getAttribute('position') as THREE.BufferAttribute;
      const lavaList = lavaTilesRef.current;
      const torchList = torchesRef.current;
      const fireSources = lavaList.length + torchList.length;
      for (let i = 0; i < emberCount; i++) {
        if (fireSources === 0) {
          eAttr.setY(i, -10);
          continue;
        }
        emberLife[i] += 0.011 + (i % 5) * 0.0022;
        if (emberLife[i] >= 1) {
          emberLife[i] = 0;
          const pick = i % fireSources;
          if (pick < lavaList.length) {
            const lt = lavaList[pick];
            eAttr.setXYZ(i, lt.x + (Math.random() - 0.5) * 0.85, -0.05, lt.z + (Math.random() - 0.5) * 0.85);
          } else {
            const tr = torchList[pick - lavaList.length];
            eAttr.setXYZ(i, tr.x + (Math.random() - 0.5) * 0.14, tr.y + 0.06, tr.z + (Math.random() - 0.5) * 0.14);
          }
        } else {
          eAttr.setY(i, eAttr.getY(i) + 0.016);
          eAttr.setX(i, eAttr.getX(i) + Math.sin(t * 4.2 + i) * 0.0045);
        }
      }
      eAttr.needsUpdate = true;

      // 星海幽蓝星尘粒子
      const sAttr = starGeo.getAttribute('position') as THREE.BufferAttribute;
      const starList = starryTilesRef.current;
      for (let i = 0; i < starCount; i++) {
        if (starList.length === 0) {
          sAttr.setY(i, -10);
          continue;
        }
        starLife[i] += 0.008 + (i % 4) * 0.002;
        if (starLife[i] >= 1) {
          starLife[i] = 0;
          const st = starList[i % starList.length];
          sAttr.setXYZ(i, st.x + (Math.random() - 0.5) * 0.85, -0.1, st.z + (Math.random() - 0.5) * 0.85);
        } else {
          sAttr.setY(i, sAttr.getY(i) + 0.011);
          sAttr.setX(i, sAttr.getX(i) + Math.cos(t * 2.2 + i) * 0.004);
        }
      }
      sAttr.needsUpdate = true;

      // 3. 勇者 3D 平滑插值步进 + 4 帧步态 + 实时装备剑盾
      let hx = p.hero.x;
      let hz = p.hero.y;
      let walkProgress = 0;
      let stepIndex = 0;
      if (p.heroMotion && p.heroMotion.toX === p.hero.x && p.heroMotion.toY === p.hero.y) {
        const rawT = (now - p.heroMotion.startTime) / p.heroMotion.duration;
        if (rawT >= 0 && rawT < 1) {
          hx = p.heroMotion.fromX + (p.heroMotion.toX - p.heroMotion.fromX) * rawT;
          hz = p.heroMotion.fromY + (p.heroMotion.toY - p.heroMotion.fromY) * rawT;
          walkProgress = rawT;
          stepIndex = p.heroMotion.stepIndex;
        }
      }

      const isWalking = walkProgress > 0 && walkProgress < 1;
      let frameIdx = 0;
      let bobY = 0;
      if (isWalking) {
        frameIdx = walkProgress < 0.62 ? (stepIndex % 2 === 0 ? 1 : 3) : 0;
        bobY = Math.sin(walkProgress * Math.PI) * 0.04;
      } else {
        bobY = Math.sin(t * 4) * 0.012;
      }

      const wTier = Math.max(0, Math.min(5, p.hero.weaponTier ?? 0));
      const sTier = Math.max(0, Math.min(5, p.hero.shieldTier ?? 0));
      const heroTexKey = `hero_eq/w${wTier}_s${sTier}_${p.hero.facing}_${frameIdx}`;
      if (heroTexKey !== lastHeroTexKey && heroMeshRef.current) {
        const candidateTex = getPixelTexture(heroTexKey);
        // 仅在目标帧贴图已完全加载就绪时切换，彻底杜绝 Safari 异步加载期间切换到空白透明帧导致勇者“一会有一会无”！
        const img = candidateTex.image as HTMLImageElement | undefined;
        const isReady = Boolean(candidateTex.userData.loaded || (img && img.complete && img.naturalWidth > 0));
        if (isReady) {
          lastHeroTexKey = heroTexKey;
          const m = heroMeshRef.current.material as THREE.MeshStandardMaterial;
          m.map = candidateTex;
          m.needsUpdate = true;
        }
      }

      if (heroGroupRef.current) {
        heroGroupRef.current.position.set(hx, bobY, hz);
        // 勇者纸片人随 Q/E 相机旋转始终正对镜头
        heroGroupRef.current.rotation.y = currentYaw;
      }
      if (heroLightRef.current) {
        heroLightRef.current.intensity = 2.25 + Math.sin(t * 9.5) * 0.28 + Math.cos(t * 15.2) * 0.12;
      }

      // 4. 魔物 / NPC / 道具 / 祭坛 3D 纸片人待机动画 + 全角度自动朝向镜头
      for (const e of animEntitiesRef.current) {
        e.mesh.rotation.y = currentYaw;
        if (e.kind === 'slime') {
          const b = Math.sin(t * 6.0 + e.phase);
          e.mesh.scale.set(1 + b * 0.08, 1 - b * 0.08, 1);
          e.mesh.position.y = e.baseY - b * 0.03;
        } else if (e.kind === 'flying') {
          e.mesh.position.y = e.baseY + Math.sin(t * 8.5 + e.phase) * 0.08;
          e.mesh.position.x = e.baseX + Math.cos(t * 4.2 + e.phase) * 0.05;
        } else if (e.kind === 'boss') {
          e.mesh.position.y = e.baseY + Math.sin(t * 3.8 + e.phase) * 0.09;
          const s = 1 + Math.sin(t * 3.8 + e.phase) * 0.03;
          e.mesh.scale.set(s, s, 1);
        } else if (e.kind === 'npc_fairy') {
          e.mesh.position.y = e.baseY + Math.sin(t * 4.8 + e.phase) * 0.07;
        } else if (e.kind === 'item') {
          e.mesh.position.y = e.baseY + Math.sin(t * 4.2 + e.phase) * 0.055;
        } else {
          const br = Math.sin(t * 4.0 + e.phase);
          e.mesh.scale.set(1 - br * 0.02, 1 + br * 0.03, 1);
        }
      }

      // 5. 火把动态闪烁
      for (const tr of torchesRef.current) {
        const fl = 0.88 + Math.sin(t * 11 + tr.phase) * 0.14 + Math.cos(t * 17 + tr.phase) * 0.08;
        tr.light.intensity = tr.baseIntensity * fl;
        tr.flame.scale.setScalar(0.85 + fl * 0.25);
      }

      // 5.5 3D 门板平滑下沉开启演出（doorAnimations）
      const fxGrp = doorFxGroupRef.current;
      if (fxGrp) {
        const activeIds = new Set<number>();
        for (const da of p.doorAnimations) {
          const age = now - da.startTime;
          if (age < 0 || age >= da.duration) continue;
          activeIds.add(da.id);
          let mesh = fxGrp.children.find((c) => c.userData.animId === da.id) as THREE.Mesh | undefined;
          if (!mesh) {
            const vertical = isDoorVertical(p.grid, da.x, da.y);
            const colMap: Record<string, string> = {
              door_yellow: '#9e7830',
              door_blue: '#335c8a',
              door_red: '#8a2626',
              door_iron: '#5a6370',
            };
            const fMat = new THREE.MeshStandardMaterial({
              map: getPixelTexture(da.kind),
              transparent: true,
              alphaTest: 0.2,
              roughness: 0.7,
              metalness: 0.3,
            });
            const eMat = new THREE.MeshStandardMaterial({
              color: colMap[da.kind] ?? '#5a4a3a',
              transparent: true,
              roughness: 0.76,
              metalness: 0.35,
            });
            mesh = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.70, 0.26), [eMat, eMat, eMat, eMat, fMat, fMat]);
            mesh.position.set(da.x, 0.35, da.y);
            if (vertical) mesh.rotation.y = Math.PI / 2;
            mesh.userData.animId = da.id;
            fxGrp.add(mesh);
          }
          const prog = Math.min(1, age / da.duration);
          // 门板平稳沉入地下并渐隐
          mesh.position.y = 0.35 - prog * 0.72;
          mesh.scale.y = Math.max(0.05, 1 - prog * 0.92);
        }
        for (let i = fxGrp.children.length - 1; i >= 0; i--) {
          const ch = fxGrp.children[i];
          if (!activeIds.has(ch.userData.animId)) {
            fxGrp.remove(ch);
          }
        }
      }

      // 6. Q/E 90° 平滑旋转轨道相机 + 紧贴跟随勇者
      const targetYaw = p.cameraYawStep * (Math.PI / 2);
      currentYaw += (targetYaw - currentYaw) * 0.14;

      const desiredX = THREE.MathUtils.clamp(hx, 2.0, 8.0);
      const desiredZ = THREE.MathUtils.clamp(hz, 2.0, 8.0);
      // 跨楼层或瞬移（距离 > 2.5 格或切层重置回 0°）时直接对齐镜头与角度，配合黑屏过渡彻底消除拉扯感
      if (Math.hypot(desiredX - camTarget.x, desiredZ - camTarget.z) > 2.5) {
        camTarget.set(desiredX, 0, desiredZ);
        currentYaw = targetYaw;
      } else {
        camTarget.x += (desiredX - camTarget.x) * 0.14;
        camTarget.z += (desiredZ - camTarget.z) * 0.14;
      }

      const activeFlash = p.combatFlashes.find((f) => now - f.createdAt < 180);
      const shakeAmp = activeFlash ? (1 - (now - activeFlash.createdAt) / 180) * 0.18 : 0;
      const curAspect = viewSizeRef.current.width / Math.max(1, viewSizeRef.current.height);
      // 仅竖屏窄屏（aspect < 1）适度拉远镜头保证地图完整入镜；PC 宽屏严格为 1.0 零变化
      const portraitZoom = curAspect < 1 ? Math.min(1.58, 0.94 / Math.max(0.55, curAspect)) : 1;
      const effRadius = CAM_RADIUS * portraitZoom;
      const effY = CAM_OFFSET_Y * portraitZoom;
      camera.position.set(
        camTarget.x + Math.sin(currentYaw) * effRadius + (Math.random() - 0.5) * shakeAmp,
        effY,
        camTarget.z + Math.cos(currentYaw) * effRadius + (Math.random() - 0.5) * shakeAmp
      );
      camera.lookAt(camTarget);

      // 移轴景深焦点自动锁定在勇者所在屏幕高度
      tmpProj.set(hx, 0.5, hz).project(camera);
      tiltShiftPass.uniforms.uFocusY.value = THREE.MathUtils.clamp((tmpProj.y + 1) * 0.5, 0.22, 0.78);

      // 7. 根据画质等级渲染 3D HD-2D 场景（移动端现已采用 UnsignedByteType 安全帧缓冲，完整支持 Bloom 与移轴景深！）
      if (p.graphicsQuality === 'low') {
        renderer.render(scene, camera);
      } else {
        tiltShiftPass.enabled = p.graphicsQuality === 'high';
        composer.render();
      }

      // 8. 叠加视网膜级锐利 2D 投影 HUD（实时显伤、斩击弧光、飘字——绝不被景深模糊）
      const hud = hudCanvasRef.current;
      if (hud) {
        const ctx = hud.getContext('2d');
        if (ctx) {
          const { width: vw, height: vh } = viewSizeRef.current;
          const curDpr = Math.min(window.devicePixelRatio || 1, 2);
          ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
          ctx.clearRect(0, 0, vw, vh);

          const projectTile = (gx: number, gy: number, wy: number) => {
            tmpProj.set(gx, wy, gy).project(camera);
            return {
              sx: (tmpProj.x * 0.5 + 0.5) * vw,
              sy: (-tmpProj.y * 0.5 + 0.5) * vh,
            };
          };

          // 实时显伤
          if (p.hero.hasBook && p.showDamageOverlay) {
            ctx.font = 'bold 11px "JetBrains Mono", "SF Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let y = 0; y < GRID_SIZE; y++) {
              for (let x = 0; x < GRID_SIZE; x++) {
                const cell = p.grid[y][x];
                if (cell.kind !== 'monster' || !cell.id) continue;
                const monster = getEffectiveMonster(cell.id, p.monsterFlags);
                if (!monster) continue;
                const prev = calculateCombat(p.hero, monster);
                let label = '???';
                let color = '#ef4444';
                if (!prev.canWin && prev.damage === Infinity) {
                  const curLang = getLanguage();
                label = curLang === 'en' ? 'NO DMG' : curLang === 'ja' ? '貫通×' : '破防×';
                  color = '#fb7185';
                } else if (!prev.canWin) {
                  label = `${prev.damage}`;
                  color = '#f43f5e';
                } else if (prev.damage === 0) {
                  label = '0';
                  color = '#4ade80';
                } else if (prev.damage < p.hero.hp * 0.2) {
                  label = `${prev.damage}`;
                  color = '#fde047';
                } else {
                  label = `${prev.damage}`;
                  color = '#fb923c';
                }

                const { sx, sy } = projectTile(x, y + 0.35, 0.1);
                const w = ctx.measureText(label).width + 8;
                ctx.fillStyle = 'rgba(10, 8, 9, 0.86)';
                ctx.fillRect(Math.round(sx - w / 2), Math.round(sy - 7), Math.round(w), 14);
                ctx.strokeStyle = 'rgba(78, 61, 43, 0.65)';
                ctx.lineWidth = 1;
                ctx.strokeRect(Math.round(sx - w / 2) + 0.5, Math.round(sy - 7) + 0.5, Math.round(w) - 1, 13);
                ctx.fillStyle = color;
                ctx.fillText(label, sx, sy + 0.5);
              }
            }
          }

          // 斩击弧光
          for (const flash of p.combatFlashes) {
            const age = now - flash.createdAt;
            if (age > 260) continue;
            const prog = age / 260;
            const { sx, sy } = projectTile(flash.x, flash.y, 0.55);
            ctx.save();
            ctx.globalAlpha = 1 - prog;
            ctx.strokeStyle = '#fef08a';
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 12;
            ctx.lineWidth = 4 * (1 - prog) + 1.5;
            ctx.beginPath();
            ctx.arc(sx, sy, 18 + prog * 10, -Math.PI * 0.75, Math.PI * 0.25);
            ctx.stroke();
            ctx.restore();
          }

          // 飘字特效
          ctx.font = 'bold 13px "JetBrains Mono", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          for (const fx of p.floatingEffects) {
            const age = now - fx.createdAt;
            if (age > 950) continue;
            const prog = age / 950;
            const { sx, sy } = projectTile(fx.x, fx.y, 0.9 + prog * 0.65);
            ctx.save();
            ctx.globalAlpha = prog < 0.7 ? 1 : (1 - prog) / 0.3;
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#070607';
            ctx.strokeText(fx.text, sx, sy);
            ctx.fillStyle = fx.color;
            ctx.fillText(fx.text, sx, sy);
            ctx.restore();
          }
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('orientationchange', onOrientationChange);
      composer.dispose();
      renderer.dispose();
    };
  }, []);

  // 武器/护盾升级时提前预加载新阶位全部 12 张勇者步态贴图，切换装备也零闪烁
  useEffect(() => {
    preloadHeroPoseTextures(
      Math.max(0, Math.min(5, props.hero.weaponTier ?? 0)),
      Math.max(0, Math.min(5, props.hero.shieldTier ?? 0))
    );
  }, [props.hero.weaponTier, props.hero.shieldTier]);

  // 画质等级热切换：实时调整像素比与阴影开关（低端设备立即可见帧率提升）
  useEffect(() => {
    const renderer = rendererRef.current;
    const dirLight = dirLightRef.current;
    if (renderer) {
      const q = props.graphicsQuality;
      const isCoarsePointer =
        typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)').matches);
      const maxDpr = isCoarsePointer ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, q === 'low' ? 1 : q === 'medium' ? 1.5 : maxDpr);
      renderer.setPixelRatio(dpr);
      renderer.shadowMap.enabled = q !== 'low' && !isCoarsePointer;
      renderer.shadowMap.needsUpdate = true;
    }
    if (dirLight) {
      const isCoarse =
        typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)').matches);
      dirLight.castShadow = props.graphicsQuality !== 'low' && !isCoarse;
    }
  }, [props.graphicsQuality]);

  // 每当地图格子、主题或画质变化时，重建 3D 关卡建筑与 2D 纸片人实体
  useEffect(() => {
    const group = levelGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
    animEntitiesRef.current = [];
    torchesRef.current = [];
    // 先把常驻火把点光源池全部归零，再按新楼层位置复用（光源数永不变 -> 0 次 Shader 重编译）
    for (const pl of torchLightPoolRef.current) {
      pl.intensity = 0;
    }
    let poolIdx = 0;
    wallsRef.current = [];
    lavaTilesRef.current = [];
    starryTilesRef.current = [];

    const { grid, theme } = props;

    // 共享几何体：外围/背侧高墙保持宏伟 1.18 高度，仅会挡住北侧通路的南侧墙采用 0.42 矮墙切面
    const floorGeo = new THREE.BoxGeometry(1, 0.16, 1);
    const liquidGeo = new THREE.PlaneGeometry(1, 1);
    const wallGeo = new THREE.BoxGeometry(1, 0.72, 1);
    const doorPanelGeo = new THREE.BoxGeometry(0.98, 0.70, 0.26);
    const doorColorSpec: Record<string, { edge: string; emissive: string; intensity: number }> = {
      door_yellow: { edge: '#9e7830', emissive: '#3d2a08', intensity: 0.14 },
      door_blue: { edge: '#335c8a', emissive: '#0e2442', intensity: 0.16 },
      door_red: { edge: '#8a2626', emissive: '#380a0a', intensity: 0.16 },
      door_iron: { edge: '#5a6370', emissive: '#141922', intensity: 0.10 },
    };
    const entityGeo = new THREE.PlaneGeometry(1.08, 1.08);
    const bossGeo = new THREE.PlaneGeometry(2.85, 2.85);
    const itemGeo = new THREE.PlaneGeometry(0.68, 0.68);
    const flameGeo = new THREE.SphereGeometry(0.085, 8, 8);

    const themeTint: Record<typeof theme, string> = {
      entrance: '#d8e2f5',
      dungeon: '#ffffff',
      crypt: '#d4ece4',
      sanctum: '#f0d8dc',
    };

    const wallTopMat = new THREE.MeshStandardMaterial({
      color: '#261e1a',
      roughness: 0.95,
      metalness: 0.05,
    });

    const getFloorMat = (key: string) =>
      new THREE.MeshStandardMaterial({
        map: getPixelTexture(key),
        color: themeTint[theme],
        roughness: 0.92,
        metalness: 0.04,
      });

    const floorMat = getFloorMat('tile_floor');

    const wallSideMat = new THREE.MeshStandardMaterial({
      map: getPixelTexture('tile_wall'),
      color: themeTint[theme],
      roughness: 0.9,
      metalness: 0.05,
    });
    const wallGoreMat = new THREE.MeshStandardMaterial({
      map: getPixelTexture('tile_wall_gore'),
      color: themeTint[theme],
      roughness: 0.9,
      metalness: 0.05,
    });

    const wallCubeMats = [wallSideMat, wallSideMat, wallTopMat, wallTopMat, wallSideMat, wallSideMat];
    const wallGoreCubeMats = [wallGoreMat, wallGoreMat, wallTopMat, wallTopMat, wallGoreMat, wallGoreMat];

    const lavaMat = lavaMatRef.current ?? createLavaShaderMaterial();
    const starryMat = starryMatRef.current ?? createStarryWaterShaderMaterial();

    // 墙面垂链共享几何体与材质（地面保持洁净，不放易误导拾取的装饰物）
    const chainLinkGeo = new THREE.BoxGeometry(0.045, 0.28, 0.045);
    const ironChainMat = new THREE.MeshStandardMaterial({ color: '#423c3a', roughness: 0.7, metalness: 0.55 });

    const isMobileOrSafari =
      typeof navigator !== 'undefined' &&
      (Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
        (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)));

    const addBillboard = (
      texKey: string,
      gx: number,
      gz: number,
      geo: THREE.PlaneGeometry,
      yPos: number,
      animKind: AnimatedEntity['kind'],
      emissiveHex?: string,
      emissiveIntensity = 0
    ) => {
      const cacheKey = `${texKey}|${emissiveHex ?? ''}|${emissiveIntensity}`;
      let mat = billboardMatCacheRef.current.get(cacheKey);
      if (!mat) {
        const tex = getPixelTexture(texKey);
        mat = new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.45,
          roughness: 0.82,
          metalness: 0.06,
          side: THREE.DoubleSide,
          ...(emissiveHex
            ? { emissive: new THREE.Color(emissiveHex), emissiveMap: tex, emissiveIntensity }
            : {}),
        });
        billboardMatCacheRef.current.set(cacheKey, mat);
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(gx, yPos, gz);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.x = -0.22;
      mesh.castShadow = !isMobileOrSafari;
      mesh.receiveShadow = !isMobileOrSafari;
      group.add(mesh);
      animEntitiesRef.current.push({
        mesh,
        kind: animKind,
        baseX: gx,
        baseY: yPos,
        baseZ: gz,
        phase: (gx * 0.9 + gz * 1.7) % 6.28,
      });
    };

    let torchBudget = 0;

    // 地图外围一圈平顶血渍石砌边界外墙（无墙顶石柱，保持利落视野）
    for (let by = -1; by <= GRID_SIZE; by++) {
      for (let bx = -1; bx <= GRID_SIZE; bx++) {
        if (bx >= 0 && bx < GRID_SIZE && by >= 0 && by < GRID_SIZE) continue;
        const borderGore = ((bx + 5) * 17 + (by + 5) * 31) % 4 === 0;
        const borderWall = new THREE.Mesh(wallGeo, borderGore ? wallGoreCubeMats : wallCubeMats);
        borderWall.position.set(bx, 0.36, by);
        borderWall.castShadow = true;
        borderWall.receiveShadow = true;
        group.add(borderWall);
      }
    }

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const cell = grid[y][x];

        // 1. 底层地面或下沉岩浆/星海
        if (cell.kind === 'lava' || cell.kind === 'starry') {
          const liq = new THREE.Mesh(liquidGeo, cell.kind === 'lava' ? lavaMat : starryMat);
          liq.rotation.x = -Math.PI / 2;
          liq.position.set(x, -0.18, y);
          group.add(liq);
          if (cell.kind === 'lava') lavaTilesRef.current.push({ x, z: y });
          else starryTilesRef.current.push({ x, z: y });
          continue;
        }

        // 立体地砖（厚 0.16，顶面 y=0；地下层下行楼梯向更深处散发幽暗紫光，上行楼梯保持暖金光）
        const isBasementFloor = props.currentFloor >= 27;
        const stairSpriteKind =
          cell.kind === 'stairs_up' || cell.kind === 'stairs_down' ? cell.kind : null;
        const fMat = stairSpriteKind
          ? new THREE.MeshStandardMaterial({
              map: getPixelTexture(
                `${stairSpriteKind}_${cell.dir ?? inferStairDir(grid, x, y)}`
              ),
              roughness: 0.88,
              ...(stairSpriteKind === 'stairs_up'
                ? { emissive: new THREE.Color('#d4a040'), emissiveIntensity: 0.16 }
                : isBasementFloor
                  ? { emissive: new THREE.Color('#7c3aed'), emissiveIntensity: 0.18 }
                  : {}),
            })
          : floorMat;

        const floorMesh = new THREE.Mesh(floorGeo, fMat);
        floorMesh.position.set(x, -0.08, y);
        floorMesh.receiveShadow = true;
        group.add(floorMesh);

        // 2. 统一高度的 3D 砖墙与暗墙（整体微矮至 0.72，高频血渍墙面与锈铁垂链）
        if (cell.kind === 'wall' || cell.kind === 'fake_wall') {
          const isGore = cell.kind === 'wall' && (x * 19 + y * 41) % 3 === 1;
          const wallH = 0.72;
          const wallMesh = new THREE.Mesh(
            wallGeo,
            isGore ? wallGoreCubeMats : wallCubeMats
          );
          wallMesh.position.set(x, wallH / 2, y);
          wallMesh.castShadow = true;
          wallMesh.receiveShadow = true;
          group.add(wallMesh);
          wallsRef.current.push({ mesh: wallMesh, gx: x, gz: y, baseY: wallH / 2 });

          // 血渍墙面或部分地牢墙加挂 3D 立体锈铁垂链
          const southWalkable = y + 1 < GRID_SIZE && grid[y + 1][x].kind !== 'wall' && grid[y + 1][x].kind !== 'fake_wall';
          if (isGore && southWalkable) {
            const chain = new THREE.Mesh(chainLinkGeo, ironChainMat);
            chain.position.set(x + 0.22, 0.36, y + 0.52);
            group.add(chain);
          }

          // 墙面朝通道处挂 3D 锻铁壁灯火把（高画质 8 盏 / 中画质 4 盏 / 低画质仅挂火把模型不加额外点光源）
          const maxTorches = props.graphicsQuality === 'high' ? 8 : props.graphicsQuality === 'medium' ? 4 : 3;
          if (southWalkable && cell.kind === 'wall' && (x * 5 + y * 7) % 4 === 0 && torchBudget < maxTorches) {
            torchBudget += 1;
            const handle = new THREE.Mesh(
              new THREE.CylinderGeometry(0.03, 0.02, 0.24, 6),
              new THREE.MeshStandardMaterial({ color: '#3b2b20', roughness: 0.9, metalness: 0.3 })
            );
            handle.position.set(x, 0.48, y + 0.54);
            handle.rotation.x = 0.32;
            group.add(handle);

            const flameMat = new THREE.MeshBasicMaterial({ color: '#ffd978' });
            const flame = new THREE.Mesh(flameGeo, flameMat);
            flame.position.set(x, 0.62, y + 0.59);
            group.add(flame);

            // 优先复用常驻 4 盏火把点光源池（Safari/移动端零 Shader 重编译且完整保留壁灯暖光！PC 高画质超出 4 盏再补加）
            if (props.graphicsQuality !== 'low') {
              let tLight: THREE.PointLight | null = null;
              if (poolIdx < torchLightPoolRef.current.length) {
                tLight = torchLightPoolRef.current[poolIdx++];
                tLight.color.set('#ff9a3c');
                tLight.distance = 5.8;
                tLight.decay = 1.65;
                tLight.intensity = 2.4;
                tLight.position.set(x, 0.78, y + 0.76);
              } else if (!isMobileOrSafari) {
                tLight = new THREE.PointLight('#ff9a3c', 2.4, 5.8, 1.65);
                tLight.position.set(x, 0.78, y + 0.76);
                group.add(tLight);
              }
              if (tLight) {
                torchesRef.current.push({
                  light: tLight,
                  flame,
                  baseIntensity: 2.4,
                  phase: x * 1.3 + y * 2.1,
                  x,
                  y: 0.62,
                  z: y + 0.59,
                });
              }
            }
          }
          continue;
        }

        // 3. 无门框高辨识度 3D 立体彩门（高度同步为 0.70，按通路/墙体/水面/岩浆方向自动 0° / 90° 摆放）
        if (
          cell.kind === 'door_yellow' ||
          cell.kind === 'door_blue' ||
          cell.kind === 'door_red' ||
          cell.kind === 'door_iron'
        ) {
          const isVerticalDoor = isDoorVertical(grid, x, y);

          const spec = doorColorSpec[cell.kind];
          const faceMat = new THREE.MeshStandardMaterial({
            map: getPixelTexture(cell.kind),
            transparent: cell.kind === 'door_iron',
            alphaTest: 0.35,
            emissive: new THREE.Color(spec.emissive),
            emissiveIntensity: spec.intensity,
            roughness: cell.kind === 'door_iron' ? 0.5 : 0.65,
            metalness: cell.kind === 'door_iron' ? 0.5 : 0.25,
          });
          const edgeMat = new THREE.MeshStandardMaterial({
            color: spec.edge,
            emissive: new THREE.Color(spec.emissive),
            emissiveIntensity: spec.intensity,
            roughness: 0.76,
            metalness: 0.35,
          });
          const doorPanel = new THREE.Mesh(doorPanelGeo, [
            edgeMat,
            edgeMat,
            edgeMat,
            edgeMat,
            faceMat,
            faceMat,
          ]);
          doorPanel.position.set(x, 0.35, y);
          if (isVerticalDoor) {
            doorPanel.rotation.y = Math.PI / 2;
          }
          doorPanel.castShadow = true;
          doorPanel.receiveShadow = true;
          group.add(doorPanel);
          continue;
        }

        // 4. 3 格宽立体贪婪神像祭坛 + 双火盆真实火光
        if (cell.kind === 'shop_center') {
          const ped = new THREE.Mesh(
            new THREE.BoxGeometry(2.8, 0.28, 0.9),
            new THREE.MeshStandardMaterial({ color: '#2b242c', roughness: 0.9 })
          );
          ped.position.set(x, 0.14, y);
          ped.castShadow = true;
          ped.receiveShadow = true;
          group.add(ped);

          const altarMat = new THREE.MeshStandardMaterial({
            map: getPixelTexture('shop_altar'),
            transparent: true,
            alphaTest: 0.45,
            roughness: 0.8,
            side: THREE.DoubleSide,
          });
          const altarMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.45), altarMat);
          altarMesh.position.set(x, 0.85, y);
          altarMesh.rotation.x = -0.22;
          altarMesh.castShadow = true;
          group.add(altarMesh);

          for (const ox of [-1.05, 1.05]) {
            const flame = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: '#ffd966' }));
            flame.position.set(x + ox, 0.58, y + 0.18);
            group.add(flame);
            if (!isMobileOrSafari) {
              const bLight = new THREE.PointLight('#ff8822', 1.9, 4.5, 1.7);
              bLight.position.set(x + ox, 0.75, y + 0.35);
              group.add(bLight);
              torchesRef.current.push({
                light: bLight,
                flame,
                baseIntensity: 1.9,
                phase: ox * 3,
                x: x + ox,
                y: 0.58,
                z: y + 0.18,
              });
            }
          }
          continue;
        }

        // 5. 道具（竖立纸片 + 轻微自发光触发 Bloom）
        if (cell.kind === 'item' && cell.id) {
          const sk = ITEM_SPRITE_KEY[cell.id];
          if (sk) {
            const glow =
              cell.id.includes('gem') ||
              cell.id.includes('wand') ||
              cell.id === 'cross' ||
              cell.id === 'holy_water' ||
              cell.id === 'potion_abyss' ||
              cell.id === 'abyss_chest_gold' ||
              cell.id === 'abyss_keyring' ||
              cell.id === 'abyss_chalice' ||
              cell.id === 'abyss_pickaxe' ||
              cell.id === 'sword_godslayer' ||
              cell.id === 'shield_eternal'
                ? '#ffffff'
                : undefined;
            addBillboard(sk, x, y, itemGeo, 0.38, 'item', glow, glow ? 0.24 : 0);
          }
          continue;
        }

        // 6. NPC
        if (cell.kind === 'npc' && cell.id) {
          const sp = cell.id as NpcDef['sprite'];
          addBillboard(
            NPC_SPRITE_KEY[sp] ?? 'npc_elder',
            x,
            y,
            entityGeo,
            0.48,
            sp === 'fairy' ? 'npc_fairy' : 'npc',
            sp === 'fairy' ? '#f472b6' : undefined,
            sp === 'fairy' ? 0.22 : 0
          );
          continue;
        }

        // 7. 魔物与 3×3 巨型最终 Boss
        if (cell.kind === 'monster' && cell.id) {
          const m = getEffectiveMonster(cell.id, props.monsterFlags);
          if (!m) continue;
          const isGiant = cell.id === 'm_31' || cell.id === 'm_32' || cell.id === 'm_39';
          const isSlime = ['m_0', 'm_1', 'm_3', 'm_11'].includes(cell.id);
          const isFlying = ['m_2', 'm_8', 'm_9'].includes(cell.id);
          addBillboard(
            m.spriteKey,
            x,
            isGiant ? y - 1 : y,
            isGiant ? bossGeo : entityGeo,
            isGiant ? 1.45 : 0.48,
            isGiant ? 'boss' : isSlime ? 'slime' : isFlying ? 'flying' : 'humanoid',
            m.tier === 4 ? '#b91c1c' : undefined,
            m.tier === 4 ? 0.24 : 0
          );
        }
      }
    }
  }, [props.grid, props.theme, props.graphicsQuality, props.monsterFlags?.boss16Defeated, props.monsterFlags?.boss19Defeated]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!propsRef.current.onTileTap) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerDownRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerDownRef.current;
    pointerDownRef.current = null;
    const onTileTap = propsRef.current.onTileTap;
    const camera = cameraRef.current;
    const frame = frameRef.current;
    if (!start || !onTileTap || !camera || !frame) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 14) return;
    if (performance.now() - start.time > 450) return;

    const rect = frame.getBoundingClientRect();
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.08);
    const hitPoint = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
      const gx = Math.round(hitPoint.x);
      const gy = Math.round(hitPoint.z);
      if (gx >= 0 && gx <= 10 && gy >= 0 && gy <= 10) {
        onTileTap(gx, gy);
      }
    }
  };

  return (
    <div
      ref={frameRef}
      className="canvas-frame canvas-3d-frame"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      <div ref={webglHostRef} className="webgl-host" />
      <canvas ref={hudCanvasRef} className="hud-overlay-canvas" />
    </div>
  );
};
