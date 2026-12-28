import React, { useEffect, useRef } from 'react';
import { CombatFlash, DoorAnimation, FloatingEffect, HeroState, TileCell } from '../types/game';
import { drawEntityCell, drawHero, drawTerrainCell, drawWallTorch } from '../engine/sprites';
import { spriteRegistry } from '../engine/spriteLoader';
import { getEffectiveMonster } from '../data/monsters';
import { calculateCombat } from '../engine/combat';

export interface HeroMotion {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  startTime: number;
  duration: number;
  stepIndex: number;
}

interface GameCanvasProps {
  grid: TileCell[][];
  theme: 'entrance' | 'dungeon' | 'crypt' | 'sanctum';
  hero: HeroState;
  monsterFlags?: { boss16Defeated?: boolean; boss19Defeated?: boolean };
  heroMotion: HeroMotion | null;
  showDamageOverlay: boolean;
  doorAnimations: DoorAnimation[];
  floatingEffects: FloatingEffect[];
  combatFlashes: CombatFlash[];
}

const GRID_SIZE = 11;
const TILE_SIZE = 52;
const CANVAS_PX = GRID_SIZE * TILE_SIZE;

const DUST_PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  baseX: ((i * 79) % 100) / 100,
  baseY: ((i * 53 + 17) % 100) / 100,
  speed: 0.008 + (i % 5) * 0.004,
  size: 1.5 + (i % 3) * 0.7,
  phase: i * 1.3,
}));

export const GameCanvas: React.FC<GameCanvasProps> = ({
  grid,
  theme,
  hero,
  monsterFlags,
  heroMotion,
  showDamageOverlay,
  doorAnimations,
  floatingEffects,
  combatFlashes,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    spriteRegistry.init();
  }, []);

  useEffect(() => {
    let rafId = 0;

    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, CANVAS_PX, CANVAS_PX);

          let shakeX = 0;
          let shakeY = 0;
          const activeFlash = combatFlashes.find((f) => now - f.createdAt < 180);
          if (activeFlash) {
            const intensity = (1 - (now - activeFlash.createdAt) / 180) * 3.5;
            shakeX = (Math.random() - 0.5) * intensity * 2;
            shakeY = (Math.random() - 0.5) * intensity * 2;
          }

          ctx.save();
          ctx.translate(shakeX, shakeY);

          // 1. Pass 1：底层地形
          for (let y = 0; y < GRID_SIZE; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
              drawTerrainCell(
                ctx,
                grid[y][x],
                x * TILE_SIZE,
                y * TILE_SIZE,
                TILE_SIZE,
                theme,
                x,
                y,
                now,
                grid
              );
            }
          }

          // 1.5 路面与岩浆/星海水面之间的立体石砌护岸间隔
          const isLiquid = (k: TileCell['kind']) => k === 'lava' || k === 'starry';
          const isWalkableLand = (k: TileCell['kind']) =>
            k !== 'lava' && k !== 'starry' && k !== 'wall' && k !== 'fake_wall';

          for (let y = 0; y < GRID_SIZE; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
              if (!isLiquid(grid[y][x].kind)) continue;
              const px = x * TILE_SIZE;
              const py = y * TILE_SIZE;

              if (y > 0 && isWalkableLand(grid[y - 1][x].kind)) {
                ctx.fillStyle = '#94a3b8';
                ctx.fillRect(px, py, TILE_SIZE, 2);
                ctx.fillStyle = '#475569';
                ctx.fillRect(px, py + 2, TILE_SIZE, 5);
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(px, py + 7, TILE_SIZE, 2);
                ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                ctx.fillRect(px, py + 9, TILE_SIZE, 4);
              }
              if (y < GRID_SIZE - 1 && isWalkableLand(grid[y + 1][x].kind)) {
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(px, py + TILE_SIZE - 5, TILE_SIZE, 2);
                ctx.fillStyle = '#64748b';
                ctx.fillRect(px, py + TILE_SIZE - 3, TILE_SIZE, 3);
              }
              if (x > 0 && isWalkableLand(grid[y][x - 1].kind)) {
                ctx.fillStyle = '#94a3b8';
                ctx.fillRect(px, py, 2, TILE_SIZE);
                ctx.fillStyle = '#475569';
                ctx.fillRect(px + 2, py, 4, TILE_SIZE);
                ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
                ctx.fillRect(px + 6, py, 3, TILE_SIZE);
              }
              if (x < GRID_SIZE - 1 && isWalkableLand(grid[y][x + 1].kind)) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
                ctx.fillRect(px + TILE_SIZE - 9, py, 3, TILE_SIZE);
                ctx.fillStyle = '#475569';
                ctx.fillRect(px + TILE_SIZE - 6, py, 4, TILE_SIZE);
                ctx.fillStyle = '#94a3b8';
                ctx.fillRect(px + TILE_SIZE - 2, py, 2, TILE_SIZE);
              }
            }
          }

          // 2. 墙体立体投影
          for (let y = 0; y < GRID_SIZE - 1; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
              const curr = grid[y][x];
              const below = grid[y + 1][x];
              const isSolidWall = curr.kind === 'wall' || curr.kind === 'fake_wall';
              const belowIsOpen =
                below.kind !== 'wall' &&
                below.kind !== 'fake_wall' &&
                below.kind !== 'starry' &&
                below.kind !== 'lava';
              if (isSolidWall && belowIsOpen) {
                const sy = (y + 1) * TILE_SIZE;
                const shGrad = ctx.createLinearGradient(0, sy, 0, sy + 15);
                shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
                shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = shGrad;
                ctx.fillRect(x * TILE_SIZE, sy, TILE_SIZE, 15);
              }
            }
          }

          // 2.2 Pass 2：立体实体层
          for (let y = 0; y < GRID_SIZE; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
              drawEntityCell(ctx, grid[y][x], x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, now);
            }
          }

          // 2.3 墙面动态壁灯烛火
          for (let y = 0; y < GRID_SIZE - 1; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
              if (
                grid[y][x].kind === 'wall' &&
                grid[y + 1][x].kind === 'floor' &&
                (x * 3 + y * 5) % 7 === 0
              ) {
                drawWallTorch(ctx, x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, now, x * 11 + y);
              }
            }
          }

          // 2.5 双扇门对开动画
          for (const anim of doorAnimations) {
            const elapsed = now - anim.startTime;
            if (elapsed < 0 || elapsed > anim.duration) continue;
            const t = elapsed / anim.duration;
            const ease = 1 - Math.pow(1 - t, 3);
            const dx = anim.x * TILE_SIZE;
            const dy = anim.y * TILE_SIZE;
            const doorImg = spriteRegistry.get(anim.kind);

            ctx.save();
            ctx.beginPath();
            ctx.rect(dx, dy, TILE_SIZE, TILE_SIZE);
            ctx.clip();

            if (doorImg) {
              const halfSrc = doorImg.width / 2;
              const halfDst = TILE_SIZE / 2;
              const slide = ease * halfDst;
              ctx.globalAlpha = Math.max(0, 1 - t * 0.7);
              ctx.drawImage(doorImg, 0, 0, halfSrc, doorImg.height, dx - slide, dy, halfDst, TILE_SIZE);
              ctx.drawImage(
                doorImg,
                halfSrc,
                0,
                halfSrc,
                doorImg.height,
                dx + halfDst + slide,
                dy,
                halfDst,
                TILE_SIZE
              );
            }

            const glowColor =
              anim.kind === 'door_yellow'
                ? '#fde047'
                : anim.kind === 'door_blue'
                  ? '#38bdf8'
                  : anim.kind === 'door_red'
                    ? '#fb7185'
                    : '#e2e8f0';
            ctx.globalAlpha = 1 - t;
            ctx.fillStyle = glowColor;
            for (let i = 0; i < 6; i++) {
              const angle = (i / 6) * Math.PI * 2 + t * 2.5;
              const dist = 4 + ease * 20;
              const px = dx + TILE_SIZE / 2 + Math.cos(angle) * dist;
              const py = dy + TILE_SIZE / 2 + Math.sin(angle) * dist;
              ctx.beginPath();
              ctx.arc(px, py, 2.5 * (1 - t) + 0.8, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // 3. 勇者匀速平滑插值绘制
          let drawHeroX = hero.x * TILE_SIZE;
          let drawHeroY = hero.y * TILE_SIZE;
          let walkProgress = 0;
          let stepIndex = 0;

          if (heroMotion && heroMotion.toX === hero.x && heroMotion.toY === hero.y) {
            const rawT = (now - heroMotion.startTime) / heroMotion.duration;
            if (rawT >= 0 && rawT < 1) {
              drawHeroX = Math.round(
                (heroMotion.fromX + (heroMotion.toX - heroMotion.fromX) * rawT) * TILE_SIZE
              );
              drawHeroY = Math.round(
                (heroMotion.fromY + (heroMotion.toY - heroMotion.fromY) * rawT) * TILE_SIZE
              );
              walkProgress = rawT;
              stepIndex = heroMotion.stepIndex;
            }
          }

          drawHero(
            ctx,
            drawHeroX,
            drawHeroY,
            TILE_SIZE,
            hero.facing,
            now,
            walkProgress,
            stepIndex,
            hero.weaponTier,
            hero.shieldTier
          );

          // 4. 火把暖光 + 光尘 + 暗角
          const hx = drawHeroX + TILE_SIZE / 2;
          const hy = drawHeroY + TILE_SIZE / 2;
          const torchPulse = Math.sin(now * 0.006) * 8;
          const torchGrad = ctx.createRadialGradient(hx, hy, 12, hx, hy, 165 + torchPulse);
          torchGrad.addColorStop(0, 'rgba(255, 214, 130, 0.14)');
          torchGrad.addColorStop(0.55, 'rgba(251, 146, 60, 0.05)');
          torchGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = torchGrad;
          ctx.fillRect(0, 0, CANVAS_PX, CANVAS_PX);

          for (const d of DUST_PARTICLES) {
            const px = (d.baseX * CANVAS_PX + now * d.speed * 0.6) % CANVAS_PX;
            const py = ((d.baseY * CANVAS_PX - now * d.speed) % CANVAS_PX + CANVAS_PX) % CANVAS_PX;
            const alpha = 0.18 + (Math.sin(now * 0.003 + d.phase) * 0.5 + 0.5) * 0.35;
            ctx.fillStyle =
              theme === 'sanctum'
                ? `rgba(216, 180, 254, ${alpha})`
                : `rgba(254, 240, 138, ${alpha})`;
            ctx.beginPath();
            ctx.arc(px, py, d.size, 0, Math.PI * 2);
            ctx.fill();
          }

          const vig = ctx.createRadialGradient(
            CANVAS_PX / 2,
            CANVAS_PX / 2,
            CANVAS_PX * 0.36,
            CANVAS_PX / 2,
            CANVAS_PX / 2,
            CANVAS_PX * 0.72
          );
          vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
          vig.addColorStop(0.72, 'rgba(10, 6, 8, 0.10)');
          vig.addColorStop(1, 'rgba(8, 5, 6, 0.28)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, CANVAS_PX, CANVAS_PX);

          // 4.5 极淡地牢漂浮薄雾（保留清晰舒适亮度，仅点缀阴森气息）
          ctx.save();
          for (let i = 0; i < 3; i++) {
            const mx = ((now * (0.007 + i * 0.003) + i * 190) % (CANVAS_PX + 200)) - 100;
            const my = ((i * 157 + Math.sin(now * 0.0005 + i) * 28) % CANVAS_PX);
            const mg = ctx.createRadialGradient(mx, my, 8, mx, my, 95);
            mg.addColorStop(0, 'rgba(20, 14, 16, 0.09)');
            mg.addColorStop(1, 'rgba(20, 14, 16, 0)');
            ctx.fillStyle = mg;
            ctx.fillRect(mx - 95, my - 95, 190, 190);
          }
          ctx.restore();

          // 5. 实时显伤叠加层
          if (hero.hasBook && showDamageOverlay) {
            ctx.font = 'bold 11px "JetBrains Mono", "SF Mono", monospace';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'bottom';

            for (let y = 0; y < GRID_SIZE; y++) {
              for (let x = 0; x < GRID_SIZE; x++) {
                const cell = grid[y][x];
                if (cell.kind !== 'monster' || !cell.id) continue;
                const monster = getEffectiveMonster(cell.id, monsterFlags);
                if (!monster) continue;
                const preview = calculateCombat(hero, monster);

                let label = '???';
                let color = '#ef4444';
                if (!preview.canWin && preview.damage === Infinity) {
                  label = '破防×';
                  color = '#fb7185';
                } else if (!preview.canWin) {
                  label = `${preview.damage}`;
                  color = '#f43f5e';
                } else if (preview.damage === 0) {
                  label = '0';
                  color = '#4ade80';
                } else if (preview.damage < hero.hp * 0.2) {
                  label = `${preview.damage}`;
                  color = '#fde047';
                } else {
                  label = `${preview.damage}`;
                  color = '#fb923c';
                }

                const tx = (x + 1) * TILE_SIZE - 2;
                const ty = (y + 1) * TILE_SIZE - 2;
                const w = ctx.measureText(label).width + 7;
                ctx.fillStyle = 'rgba(7, 10, 19, 0.88)';
                ctx.beginPath();
                ctx.roundRect(tx - w + 1, ty - 14, w, 14, 3);
                ctx.fill();
                ctx.fillStyle = color;
                ctx.fillText(label, tx - 2, ty - 1);
              }
            }
          }

          // 6. 斩击弧光
          for (const flash of combatFlashes) {
            const age = now - flash.createdAt;
            if (age > 260) continue;
            const progress = age / 260;
            const cx = flash.x * TILE_SIZE + TILE_SIZE / 2;
            const cy = flash.y * TILE_SIZE + TILE_SIZE / 2;
            ctx.save();
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = '#fef08a';
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 10;
            ctx.lineWidth = 4 * (1 - progress) + 1.5;
            ctx.beginPath();
            ctx.arc(cx, cy, 18 + progress * 8, -Math.PI * 0.75, Math.PI * 0.25);
            ctx.stroke();
            ctx.restore();
          }

          // 7. 飘字特效
          ctx.font = 'bold 13px "JetBrains Mono", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          for (const fx of floatingEffects) {
            const age = now - fx.createdAt;
            if (age > 950) continue;
            const progress = age / 950;
            const px = fx.x * TILE_SIZE + TILE_SIZE / 2;
            const py = fx.y * TILE_SIZE + 14 - progress * 28;
            ctx.save();
            ctx.globalAlpha = progress < 0.7 ? 1 : (1 - progress) / 0.3;
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#07090f';
            ctx.strokeText(fx.text, px, py);
            ctx.fillStyle = fx.color;
            ctx.fillText(fx.text, px, py);
            ctx.restore();
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [grid, theme, hero, monsterFlags, heroMotion, showDamageOverlay, doorAnimations, floatingEffects, combatFlashes]);

  return (
    <div className="canvas-frame">
      <canvas ref={canvasRef} width={CANVAS_PX} height={CANVAS_PX} className="game-canvas" />
    </div>
  );
};
