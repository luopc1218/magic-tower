import { Direction, NpcDef, TileCell } from '../types/game';
import { spriteRegistry } from './spriteLoader';
import { MONSTERS } from '../data/monsters';

/**
 * HD-2D 高清像素精灵渲染引擎 v2
 * - 差异化活体待机动画：史莱姆果冻弹跳、飞行系双翼扑扇弧线悬停、人形呼吸+武器寒光闪烁
 * - 勇者行走动画：迈步左右交替倾摆、轻盈跳跃步态、四方向区分与脚步扬尘
 */

export function drawFloorTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  theme: 'entrance' | 'dungeon' | 'crypt' | 'sanctum',
  gx: number,
  gy: number
) {
  const hash = (gx * 37 + gy * 73 + gx * gy * 11) % 29;
  const variantKey =
    hash === 3 || hash === 17
      ? 'tile_floor_blood'
      : hash === 9
        ? 'tile_floor_bones'
        : hash === 22
          ? 'tile_floor_chain'
          : 'tile_floor';
  const floorImg = spriteRegistry.get(variantKey) ?? spriteRegistry.get('tile_floor');
  if (floorImg) {
    // 棋盘格极微弱明暗变化，让每一块地砖都有手工铺设的自然层次
    ctx.drawImage(floorImg, x, y, size, size);
    if ((gx + gy) % 2 === 1) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
      ctx.fillRect(x, y, size, size);
    }
    const tint: Record<typeof theme, string | null> = {
      entrance: 'rgba(56, 189, 248, 0.05)',
      dungeon: null,
      crypt: 'rgba(16, 185, 129, 0.06)',
      sanctum: 'rgba(153, 27, 27, 0.08)',
    };
    const t = tint[theme];
    if (t) {
      ctx.fillStyle = t;
      ctx.fillRect(x, y, size, size);
    }
    return;
  }
  ctx.fillStyle = '#262734';
  ctx.fillRect(x, y, size, size);
}

export function drawWallTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  theme: 'entrance' | 'dungeon' | 'crypt' | 'sanctum',
  isFake = false,
  gx = 0,
  gy = 0
) {
  const isGoreWall = !isFake && (gx * 19 + gy * 41) % 13 === 5;
  const wallImg =
    (isGoreWall ? spriteRegistry.get('tile_wall_gore') : undefined) ??
    spriteRegistry.get('tile_wall');
  if (wallImg) {
    ctx.drawImage(wallImg, x, y, size, size);
    const tint: Record<typeof theme, string | null> = {
      entrance: 'rgba(99, 102, 241, 0.11)',
      dungeon: null,
      crypt: 'rgba(20, 184, 166, 0.13)',
      sanctum: 'rgba(192, 38, 211, 0.14)',
    };
    const t = tint[theme];
    if (t) {
      ctx.fillStyle = t;
      ctx.fillRect(x, y, size, size);
    }
    if (isFake) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + size * 0.45, y + size * 0.25);
      ctx.lineTo(x + size * 0.53, y + size * 0.5);
      ctx.lineTo(x + size * 0.44, y + size * 0.74);
      ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = '#474659';
  ctx.fillRect(x, y, size, size);
}

export function drawStarryOrLava(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  kind: 'lava' | 'starry',
  now: number,
  gx: number,
  gy: number
) {
  const pulse = Math.sin(now * 0.0035 + gx * 1.1 + gy * 0.9) * 0.5 + 0.5;
  const img = spriteRegistry.get(kind === 'lava' ? 'tile_lava' : 'tile_starry');

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();

  if (img) {
    // 缓慢流动偏移（熔岩与星河真正动起来！）
    const flow = kind === 'lava' ? (now * 0.01) % size : (now * 0.007) % size;
    const shift = Math.floor(flow);
    ctx.drawImage(img, x + shift, y, size, size);
    ctx.drawImage(img, x + shift - size, y, size, size);

    if (kind === 'lava') {
      // 熔岩热浪脉动 + 周期性亮黄岩浆气泡 + 上升火星
      ctx.fillStyle = `rgba(254, 240, 138, ${0.06 + pulse * 0.14})`;
      ctx.fillRect(x, y, size, size);

      const bubbleT = ((now * 0.0014 + gx * 0.37 + gy * 0.61) % 1);
      const bx = x + ((gx * 17 + gy * 29) % 30) + 10;
      const by = y + ((gx * 23 + gy * 13) % 30) + 10;
      const br = Math.sin(bubbleT * Math.PI) * 4.5;
      if (br > 0.8) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.floor(bx - br / 2), Math.floor(by - br / 2), Math.ceil(br), Math.ceil(br));
      }
      // 上升火星微粒
      const emberY = y + size - ((now * 0.025 + gx * 19 + gy * 31) % size);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.fillRect(Math.floor(x + ((gx * 13 + gy * 7) % 36) + 8), Math.floor(emberY), 2, 2);
    } else {
      // 星河/暗河流动水波高光 + 周期闪烁十字星芒
      const waveY = y + ((gx * 11 + gy * 17) % 24) + 12;
      const waveX = x + ((now * 0.018 + gx * 23 + gy * 13) % (size + 16)) - 16;
      ctx.fillStyle = `rgba(125, 211, 252, ${0.15 + pulse * 0.2})`;
      ctx.fillRect(Math.floor(waveX), Math.floor(waveY), 12, 2);

      if (pulse > 0.72) {
        const sx = x + ((gx * 29 + gy * 19) % 34) + 8;
        const sy = y + ((gx * 13 + gy * 37) % 34) + 8;
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(sx, sy - 2, 2, 6);
        ctx.fillRect(sx - 2, sy, 6, 2);
      }
    }
    ctx.restore();
    return;
  }

  ctx.fillStyle = kind === 'lava' ? '#b91c1c' : '#0f172a';
  ctx.fillRect(x, y, size, size);
  ctx.restore();
}

/** 墙面动态跳动壁灯烛火（像素铁艺托架 + 摇曳火舌 + 上升火星 + 暖光晕） */
export function drawWallTorch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  now: number,
  seed: number
) {
  const cx = Math.floor(x + size / 2);
  const cy = Math.floor(y + size * 0.56);
  const flick = Math.sin(now * 0.014 + seed * 2.1);
  const sway = Math.round(Math.cos(now * 0.01 + seed) * 1.2);

  // 铁艺壁灯支架
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(cx - 2, cy + 2, 4, 10);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(cx - 4, cy, 8, 3);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(cx - 3, cy - 2, 6, 2);

  // 像素火焰（外焰橙红 + 内焰亮黄 + 火芯纯白）
  const flameH = Math.round(7 + flick * 2);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(cx - 3 + sway, cy - flameH - 2, 6, flameH);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx - 2 + sway, cy - flameH, 4, Math.max(3, flameH - 2));
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(cx - 1, cy - 4, 2, 3);

  // 飘散火星
  const sparkT = (now * 0.002 + seed * 0.43) % 1;
  ctx.fillStyle = `rgba(253, 224, 71, ${1 - sparkT})`;
  ctx.fillRect(cx + sway * 2, Math.floor(cy - 8 - sparkT * 14), 2, 2);

  // 动态暖光晕
  const glowR = size * (0.95 + flick * 0.08);
  const g = ctx.createRadialGradient(cx, cy - 2, 2, cx, cy - 2, glowR);
  g.addColorStop(0, 'rgba(253, 224, 71, 0.24)');
  g.addColorStop(0.45, 'rgba(249, 115, 22, 0.1)');
  g.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - glowR, cy - glowR, glowR * 2, glowR * 2);
}

export function drawDoor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  kind: 'door_yellow' | 'door_blue' | 'door_red' | 'door_iron'
) {
  const img = spriteRegistry.get(kind);
  if (img) {
    ctx.drawImage(img, x, y, size, size);
  }
}

/**
 * 勇者绘制（严格遵循 2D 像素 RPG 4-Frame Contact/Passing 步态规范）
 * - 每走 1 格播放半个步态循环（每帧 ~95ms，落在 100-150ms 专业黄金区间，绝不抽搐）
 * - 奇数步：Contact L (帧1) -> Passing L (帧2, 身体下沉 1.5px 体现落地重量感)
 * - 偶数步：Contact R (帧3) -> Passing R (帧0, 身体下沉 1.5px)
 */
const WEAPON_SPRITE_BY_TIER: Record<number, string> = {
  1: 'i_sword_iron',
  2: 'i_sword_steel',
  3: 'i_sword_azure',
  4: 'i_sword_holy',
  5: 'i_sword_star',
};

const SHIELD_SPRITE_BY_TIER: Record<number, string> = {
  1: 'i_shield_iron',
  2: 'i_shield_steel',
  3: 'i_shield_gold',
  4: 'i_shield_star',
  5: 'i_shield_radiant',
};

export function drawHero(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  facing: Direction,
  now: number,
  walkProgress: number,
  stepIndex: number,
  weaponTier = 0,
  shieldTier = 0
) {
  const isWalking = walkProgress > 0 && walkProgress < 1;

  let frameIdx = 0;
  let weightSinkY = 0;
  if (isWalking) {
    // RPG Maker / 宝可梦标准步态循环：1 -> 0 -> 3 -> 0
    const strideFrame = stepIndex % 2 === 0 ? 1 : 3;
    if (walkProgress < 0.62) {
      frameIdx = strideFrame;
      weightSinkY = 0;
    } else {
      frameIdx = 0;
      weightSinkY = 1; // Passing 落地过中点 1px 重心微沉
    }
  }

  const directedImg = spriteRegistry.get(`hero_${facing}_${frameIdx}`) ?? spriteRegistry.get(`hero_${facing}_0`);
  const img = directedImg ?? spriteRegistry.get('hero');
  const swordImg = weaponTier > 0 ? spriteRegistry.get(WEAPON_SPRITE_BY_TIER[weaponTier]) : undefined;
  const shieldImg = shieldTier > 0 ? spriteRegistry.get(SHIELD_SPRITE_BY_TIER[shieldTier]) : undefined;

  const idleBreath = Math.sin(now * 0.004);
  const scaleX = isWalking ? 1 : 1 - idleBreath * 0.015;
  const scaleY = isWalking ? 1 : 1 + idleBreath * 0.02;
  const swing = isWalking ? Math.sin(walkProgress * Math.PI) * 0.16 * (stepIndex % 2 === 0 ? 1 : -1) : idleBreath * 0.04;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(x + size / 2, y + size * 0.89, size * 0.3, size * 0.095, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isWalking && walkProgress < 0.55) {
    const dustAlpha = (1 - walkProgress / 0.55) * 0.35;
    ctx.fillStyle = `rgba(203, 213, 225, ${dustAlpha})`;
    const dx = facing === 'right' ? -11 : facing === 'left' ? 11 : 0;
    const dy = facing === 'down' ? -5 : facing === 'up' ? 4 : 0;
    ctx.beginPath();
    ctx.arc(x + size / 2 + dx, y + size * 0.87 + dy, 2.6 * (1 - walkProgress * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }

  if (img) {
    ctx.save();
    ctx.translate(x + size / 2, y + size * 0.91 + weightSinkY);
    const flipX = !directedImg && facing === 'left' ? -1 : 1;
    ctx.scale(flipX * scaleX, scaleY);

    const drawSwordOverlay = (ox: number, oy: number, rot: number, mirrorX = false) => {
      if (!swordImg) return;
      ctx.save();
      ctx.translate(ox, oy);
      if (mirrorX) ctx.scale(-1, 1);
      ctx.rotate(rot);
      const sw = size * 0.44;
      // 精准锚定剑柄握把像素（u=0.22, v=0.78）至勇者掌心坐标，确保剑牢牢握在手中
      ctx.drawImage(swordImg, -sw * 0.22, -sw * 0.78, sw, sw);
      ctx.restore();
    };

    const drawShieldOverlay = (ox: number, oy: number) => {
      if (!shieldImg) return;
      const sh = size * 0.34;
      ctx.drawImage(shieldImg, ox - sh * 0.5, oy - sh * 0.5, sh, sh);
    };

    // 背面朝左/朝右时，远离镜头一侧的装备在身体后侧绘制
    if (facing === 'left') {
      drawSwordOverlay(-size * 0.11, -size * 0.33, 0.12 + swing, true);
    } else if (facing === 'right') {
      drawShieldOverlay(size * 0.10, -size * 0.33);
    }

    ctx.drawImage(img, -size * 0.48, -size * 0.92, size * 0.96, size * 0.96);

    // 前景手持武器与防具（基于 80x80 实测手套像素坐标精准贴合掌心）
    if (facing === 'down') {
      drawSwordOverlay(-size * 0.19, -size * 0.33, -0.32 + swing, true);
      drawShieldOverlay(size * 0.17, -size * 0.32);
    } else if (facing === 'up') {
      drawSwordOverlay(size * 0.15, -size * 0.33, 0.28 + swing, false);
      drawShieldOverlay(-size * 0.18, -size * 0.32);
    } else if (facing === 'right') {
      drawSwordOverlay(size * 0.05, -size * 0.32, 0.22 + swing, false);
    } else if (facing === 'left') {
      drawShieldOverlay(-size * 0.05, -size * 0.32);
    }

    const glintCycle = (now % 3200) / 3200;
    if (!isWalking && facing !== 'up' && weaponTier > 0 && glintCycle > 0.88) {
      const a = Math.sin(((glintCycle - 0.88) / 0.12) * Math.PI);
      const glintColors = ['#ffffff', '#e2e8f0', '#e0f2fe', '#38bdf8', '#4ade80', '#fde047'];
      ctx.fillStyle = glintColors[weaponTier] || '#ffffff';
      ctx.globalAlpha = a * 0.9;
      ctx.beginPath();
      ctx.arc(-size * 0.24, -size * 0.52, 2.8 * a + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}

export function drawNpc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  sprite: NpcDef['sprite'],
  now: number
) {
  const isFairy = sprite === 'fairy';
  const floatY = isFairy ? Math.sin(now * 0.0045 + x) * 3.5 : 0;
  const swayX = isFairy ? Math.cos(now * 0.0025 + y) * 1.8 : 0;
  const breath = Math.sin(now * 0.0038 + x) * 0.024;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x + size / 2 + swayX * 0.4, y + size * 0.88, size * 0.28, size * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  // 仙子自带青粉微光魔法环
  if (isFairy) {
    const g = ctx.createRadialGradient(
      x + size / 2 + swayX,
      y + size * 0.45 + floatY,
      2,
      x + size / 2 + swayX,
      y + size * 0.45 + floatY,
      size * 0.5
    );
    g.addColorStop(0, 'rgba(244, 114, 182, 0.28)');
    g.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 6, y - 6, size + 12, size + 12);
  }

  const keyMap: Record<NpcDef['sprite'], string> = {
    fairy: 'npc_fairy',
    elder: 'npc_elder',
    merchant: 'npc_merchant',
    thief: 'npc_thief',
    princess: 'npc_princess',
  };
  const baseKey = keyMap[sprite];
  const img = spriteRegistry.get(baseKey);
  if (img) {
    ctx.save();
    ctx.translate(x + size / 2 + swayX, y + size * 0.9 + floatY);
    ctx.scale(1 - breath * 0.5, 1 + breath);
    ctx.drawImage(img, -size * 0.46, -size * 0.9, size * 0.92, size * 0.92);
    ctx.restore();
  }
}

/**
 * 魔物差异化活体待机动画（不再傻傻上下平移！）
 */
export function drawMonster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  monsterId: string,
  now: number
) {
  const def = MONSTERS[monsterId];
  if (!def) return;
  const phase = (x * 0.9 + y * 1.7) % 6.28;
  const isGiantBoss = monsterId === 'm_31' || monsterId === 'm_32';

  // 按怪物生态分类驱动活体动画
  const isSlime = ['m_0', 'm_1', 'm_3', 'm_11'].includes(monsterId);
  const isFlying = ['m_2', 'm_8', 'm_9', 'm_31', 'm_32'].includes(monsterId);

  let sx = 1;
  let sy = 1;
  let offsetX = 0;
  let offsetY = 0;
  let rot = 0;

  if (isSlime) {
    // 史莱姆：Q 弹果冻挤压拉伸（底面贴地，宽窄与高矮反相弹性形变）
    const bounce = Math.sin(now * 0.006 + phase);
    sx = 1 + bounce * 0.08;
    sy = 1 - bounce * 0.08;
  } else if (isFlying) {
    // 飞行系（蝙蝠/血影/魔龙）：扑翼悬停 + 左右八字微漂
    const flap = Math.sin(now * 0.009 + phase);
    offsetY = flap * 4;
    offsetX = Math.cos(now * 0.0045 + phase) * 2.5;
    sx = 1 + Math.abs(flap) * 0.04;
    rot = Math.cos(now * 0.0045 + phase) * 0.04;
  } else {
    // 人形战士/法师/魔王：沉稳战姿呼吸 + 轻微戒备摇摆
    const breath = Math.sin(now * 0.0042 + phase);
    sx = 1 - breath * 0.025;
    sy = 1 + breath * 0.035;
    rot = Math.sin(now * 0.0022 + phase) * 0.028;
  }

  if (def.tier === 4) {
    const pulse = 0.42 + Math.sin(now * 0.005) * 0.16;
    const glow = ctx.createRadialGradient(
      x + size / 2,
      y + size * (isGiantBoss ? 0.1 : 0.78),
      4,
      x + size / 2,
      y + size * (isGiantBoss ? 0.1 : 0.78),
      size * (isGiantBoss ? 1.7 : 0.62)
    );
    glow.addColorStop(0, `rgba(239, 68, 68, ${pulse})`);
    glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - size * 1.5, y - size * 2, size * 4, size * 3.5);
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(x + size / 2 + offsetX * 0.4, y + size * 0.88, size * 0.31 * sx, size * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const img = spriteRegistry.get(def.spriteKey);
  if (img) {
    ctx.save();
    ctx.translate(x + size / 2 + offsetX, y + size * 0.9 + offsetY);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    const drawSize = isGiantBoss ? size * 2.85 : def.tier === 4 ? size * 1.06 : size * 0.94;
    ctx.drawImage(img, -drawSize / 2, -drawSize * 0.94, drawSize, drawSize);
    ctx.restore();
  }
}

const ITEM_SPRITE_ALIAS: Record<string, string> = {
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

export function drawItem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  itemId: string,
  now: number
) {
  const floatY = Math.sin(now * 0.0045 + x + y) * 2.5;
  const cx = x + size / 2;
  const cy = y + size / 2 + floatY;

  const glowColors: Record<string, string> = {
    gem_red: 'rgba(239, 68, 68, 0.35)',
    gem_blue: 'rgba(59, 130, 246, 0.35)',
    sword_star: 'rgba(250, 204, 21, 0.5)',
    shield_radiant: 'rgba(250, 204, 21, 0.5)',
    sword_holy: 'rgba(125, 211, 252, 0.45)',
    shield_star: 'rgba(125, 211, 252, 0.45)',
    cross: 'rgba(253, 224, 71, 0.5)',
    holy_water: 'rgba(56, 189, 248, 0.5)',
    wand_ice: 'rgba(56, 189, 248, 0.55)',
    wand_fire: 'rgba(249, 115, 22, 0.55)',
    wand_heart: 'rgba(244, 114, 182, 0.55)',
    book: 'rgba(250, 204, 21, 0.35)',
    flyer: 'rgba(56, 189, 248, 0.38)',
  };
  if (glowColors[itemId]) {
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.46);
    g.addColorStop(0, glowColors[itemId]);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, size, size);
  }

  const spriteKey = ITEM_SPRITE_ALIAS[itemId];
  const img = spriteKey ? spriteRegistry.get(spriteKey) : undefined;
  if (img) {
    ctx.drawImage(img, x + 5, y + 5 + floatY, size - 10, size - 10);
    return;
  }

  ctx.save();
  ctx.translate(cx, cy);
  if (itemId === 'cross') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.fillRect(-3.5, -14, 7, 28);
    ctx.strokeRect(-3.5, -14, 7, 28);
    ctx.fillRect(-11, -7, 22, 7);
    ctx.strokeRect(-11, -7, 22, 7);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(-1.5, -12, 3, 24);
  } else if (itemId === 'holy_water') {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-4, -14, 8, 5);
    const g = ctx.createRadialGradient(-2, 2, 2, 0, 4, 12);
    g.addColorStop(0, '#e0f2fe');
    g.addColorStop(1, '#0284c7');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'feather' || itemId === 'big_feather') {
    const isBig = itemId === 'big_feather';
    ctx.rotate(-0.4);
    const g = ctx.createLinearGradient(0, -14, 0, 14);
    g.addColorStop(0, isBig ? '#fef08a' : '#e0f2fe');
    g.addColorStop(1, isBig ? '#f59e0b' : '#38bdf8');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, isBig ? 9 : 6.5, isBig ? 15 : 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (itemId.startsWith('wand_')) {
    const gemColor =
      itemId === 'wand_ice' ? '#38bdf8' : itemId === 'wand_fire' ? '#f97316' : '#f472b6';
    ctx.rotate(-0.55);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-2, -6, 4, 22);
    ctx.fillStyle = gemColor;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function inferDynamicStairDir(grid: TileCell[][] | undefined, gx: number, gy: number): Direction {
  if (!grid) return 'down';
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

/** Pass 1：仅绘制底层地形（地板、墙体、熔岩、星海、四方向楼梯、门） */
export function drawTerrainCell(
  ctx: CanvasRenderingContext2D,
  cell: TileCell,
  x: number,
  y: number,
  size: number,
  theme: 'entrance' | 'dungeon' | 'crypt' | 'sanctum',
  gx: number,
  gy: number,
  now: number,
  grid?: TileCell[][]
) {
  drawFloorTile(ctx, x, y, size, theme, gx, gy);

  switch (cell.kind) {
    case 'wall':
      drawWallTile(ctx, x, y, size, theme, false, gx, gy);
      break;
    case 'fake_wall':
      drawWallTile(ctx, x, y, size, theme, true, gx, gy);
      break;
    case 'lava':
    case 'starry':
      drawStarryOrLava(ctx, x, y, size, cell.kind, now, gx, gy);
      break;
    case 'stairs_up': {
      const dir = cell.dir ?? inferDynamicStairDir(grid, gx, gy);
      const img = spriteRegistry.get(`stairs_up_${dir}`) ?? spriteRegistry.get('stairs_up');
      if (img) ctx.drawImage(img, x, y, size, size);
      break;
    }
    case 'stairs_down': {
      const dir = cell.dir ?? inferDynamicStairDir(grid, gx, gy);
      const img = spriteRegistry.get(`stairs_down_${dir}`) ?? spriteRegistry.get('stairs_down');
      if (img) ctx.drawImage(img, x, y, size, size);
      break;
    }
    case 'door_yellow':
    case 'door_blue':
    case 'door_red':
    case 'door_iron':
      drawDoor(ctx, x, y, size, cell.kind);
      break;
    case 'shop_left':
    case 'shop_center':
    case 'shop_right': {
      // 3 格宽的祭坛统一深紫石台基座
      ctx.fillStyle = 'rgba(24, 18, 38, 0.72)';
      ctx.fillRect(x, y + 6, size, size - 8);
      ctx.fillStyle = 'rgba(212, 175, 55, 0.35)';
      ctx.fillRect(x, y + 6, size, 2);
      ctx.fillRect(x, y + size - 3, size, 2);
      break;
    }
    default:
      break;
  }
}

/** Pass 2：绘制立体实体（横跨 3 格的贪婪祭坛、道具、NPC、魔物、3x3 巨型 Boss） */
export function drawEntityCell(
  ctx: CanvasRenderingContext2D,
  cell: TileCell,
  x: number,
  y: number,
  size: number,
  now: number
) {
  switch (cell.kind) {
    case 'shop_center': {
      // 横跨 3 格大气渲染整个恶魔祭坛与两侧火盆，绝不被两侧格遮挡！
      const img = spriteRegistry.get('shop_altar');
      const flick = 0.22 + Math.sin(now * 0.01) * 0.08;
      // 两侧火盆动态暖光
      for (const ox of [-size * 0.65, size * 1.65]) {
        const g = ctx.createRadialGradient(x + ox, y + size * 0.45, 2, x + ox, y + size * 0.45, size * 0.75);
        g.addColorStop(0, `rgba(253, 224, 71, ${flick + 0.15})`);
        g.addColorStop(0.5, `rgba(249, 115, 22, ${flick})`);
        g.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x + ox - size, y - size * 0.5, size * 2, size * 2);
      }
      if (img) {
        const w = size * 2.5;
        const h = size * 1.15;
        ctx.drawImage(img, x + size / 2 - w / 2, y + size - h + 2, w, h);
      }
      break;
    }
    case 'item':
      if (cell.id) drawItem(ctx, x, y, size, cell.id, now);
      break;
    case 'monster':
      if (cell.id) drawMonster(ctx, x, y, size, cell.id, now);
      break;
    case 'npc':
      if (cell.id) {
        drawNpc(ctx, x, y, size, cell.id as NpcDef['sprite'], now);
      }
      break;
    default:
      break;
  }
}
