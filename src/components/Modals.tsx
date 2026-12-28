import React, { useEffect, useState } from 'react';
import { Trophy, Sparkles, ArrowRight } from 'lucide-react';
import {
  DialogueState,
  HeroState,
  MonsterDef,
  SaveSlotMeta,
  ShopType,
  TileCell,
} from '../types/game';
import { getEffectiveMonster } from '../data/monsters';
import { calculateCombat } from '../engine/combat';
import { spriteUrl } from '../engine/spriteLoader';

/* ================= 怪物图鉴（纯键盘 L / Esc 关闭） ================= */
export const BestiaryModal: React.FC<{
  grid: TileCell[][];
  hero: HeroState;
  floor: number;
  monsterFlags?: { boss16Defeated?: boolean; boss19Defeated?: boolean };
  onClose: () => void;
}> = ({ grid, hero, floor, monsterFlags }) => {
  const uniqueIds = Array.from(
    new Set(
      grid
        .flat()
        .filter((c) => c.kind === 'monster' && c.id)
        .map((c) => c.id!)
    )
  );

  const list: MonsterDef[] = uniqueIds
    .map((id) => getEffectiveMonster(id, monsterFlags))
    .filter((m): m is MonsterDef => Boolean(m))
    .sort((a, b) => a.hp + a.atk * 3 - (b.hp + b.atk * 3));

  return (
    <div className="modal-backdrop">
      <div className="modal-card wide">
        <div className="modal-header">
          <h3>圣光徽 · {floor}F</h3>
          <span className="kbd-hint">L / Esc 关闭</span>
        </div>

        {list.length === 0 ? (
          <div className="empty-state">本层已无存活魔物</div>
        ) : (
          <div className="bestiary-table-wrap">
            <table className="bestiary-table">
              <thead>
                <tr>
                  <th>魔物</th>
                  <th>生命</th>
                  <th>攻击</th>
                  <th>防御</th>
                  <th>金/经</th>
                  <th>战损</th>
                  <th>攻击临界</th>
                  <th>无伤需防</th>
                </tr>
              </thead>
              <tbody>
                {list.map((m) => {
                  const prev = calculateCombat(hero, m);
                  const dmgClass = !prev.canWin
                    ? 'dmg-fatal'
                    : prev.damage === 0
                      ? 'dmg-zero'
                      : prev.damage < hero.hp * 0.2
                        ? 'dmg-low'
                        : 'dmg-high';
                  return (
                    <tr key={m.id}>
                      <td className="m-name">
                        <div className="m-name-cell">
                          <img src={spriteUrl(m.spriteKey)} alt={m.name} className="bestiary-icon" />
                          <span>{m.name}</span>
                          {m.tier === 4 && <span className="boss-tag">BOSS</span>}
                        </div>
                      </td>
                      <td>{m.hp}</td>
                      <td>{m.atk}</td>
                      <td>{m.def}</td>
                      <td>
                        {m.gold} / {m.exp}
                      </td>
                      <td className={dmgClass}>
                        {prev.damage === Infinity ? '无法破防' : prev.damage}
                      </td>
                      <td className="crit-cell">
                        {prev.damage === Infinity && prev.nextCritAtkNeeded ? (
                          <span className="crit-break">攻 +{prev.nextCritAtkNeeded} 破防</span>
                        ) : prev.nextCritAtkNeeded ? (
                          <span>
                            攻 <strong>+{prev.nextCritAtkNeeded}</strong>{' '}
                            <span className="crit-save">(省 {prev.nextCritDmgSaved})</span>
                          </span>
                        ) : (
                          <span className="muted-txt">-</span>
                        )}
                      </td>
                      <td>
                        {prev.defForZeroDamage === 0 ? (
                          <span className="dmg-zero">0</span>
                        ) : (
                          `+${prev.defForZeroDamage}`
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* ================= 商店弹窗（纯键盘 ↑↓ 选择 / Enter 购买 / Esc 离开） ================= */
export const ShopModal: React.FC<{
  shopType: ShopType;
  hero: HeroState;
  onBuy: (action: string) => void;
  onClose: () => void;
}> = ({ shopType, hero, onBuy, onClose }) => {
  const configs: Record<
    ShopType,
    {
      title: string;
      options: { id: string; label: string; costText: string; canAfford: boolean }[];
    }
  > = {
    gold_altar_3f: {
      title: '3F 贪婪祭坛',
      options: [
        { id: 'g3_hp', label: '生命 +800', costText: '25 金币', canAfford: hero.gold >= 25 },
        { id: 'g3_atk', label: '攻击 +4', costText: '25 金币', canAfford: hero.gold >= 25 },
        { id: 'g3_def', label: '防御 +4', costText: '25 金币', canAfford: hero.gold >= 25 },
      ],
    },
    gold_altar_11f: {
      title: '11F 高级祭坛',
      options: [
        { id: 'g11_hp', label: '生命 +4000', costText: '100 金币', canAfford: hero.gold >= 100 },
        { id: 'g11_atk', label: '攻击 +20', costText: '100 金币', canAfford: hero.gold >= 100 },
        { id: 'g11_def', label: '防御 +20', costText: '100 金币', canAfford: hero.gold >= 100 },
      ],
    },
    exp_elder_5f: {
      title: '5F 经验老人',
      options: [
        { id: 'e5_lv', label: '提升 1 级（血+1000 攻+7 防+7）', costText: '100 经验', canAfford: hero.exp >= 100 },
        { id: 'e5_atk', label: '攻击 +5', costText: '30 经验', canAfford: hero.exp >= 30 },
        { id: 'e5_def', label: '防御 +5', costText: '30 经验', canAfford: hero.exp >= 30 },
      ],
    },
    exp_elder_13f: {
      title: '13F 高级经验老人',
      options: [
        { id: 'e13_lv', label: '提升 3 级（血+3000 攻+20 防+20）', costText: '270 经验', canAfford: hero.exp >= 270 },
        { id: 'e13_atk', label: '攻击 +17', costText: '95 经验', canAfford: hero.exp >= 95 },
        { id: 'e13_def', label: '防御 +17', costText: '95 经验', canAfford: hero.exp >= 95 },
      ],
    },
    key_buyer_5f: {
      title: '5F 钥匙商人',
      options: [
        { id: 'buy_y', label: '购买 黄钥匙 ×1', costText: '10 金币', canAfford: hero.gold >= 10 },
        { id: 'buy_b', label: '购买 蓝钥匙 ×1', costText: '50 金币', canAfford: hero.gold >= 50 },
        { id: 'buy_r', label: '购买 红钥匙 ×1', costText: '100 金币', canAfford: hero.gold >= 100 },
      ],
    },
    key_seller_12f: {
      title: '12F 钥匙回收商人',
      options: [
        { id: 'sell_y', label: '出售 黄钥匙 ×1（+7 金币）', costText: '1 黄', canAfford: hero.keys.yellow >= 1 },
        { id: 'sell_b', label: '出售 蓝钥匙 ×1（+35 金币）', costText: '1 蓝', canAfford: hero.keys.blue >= 1 },
        { id: 'sell_r', label: '出售 红钥匙 ×1（+70 金币）', costText: '1 红', canAfford: hero.keys.red >= 1 },
      ],
    },
    elder_15f_sword: {
      title: '15F 神秘老人',
      options: [
        { id: 'buy_holy_sword', label: '圣光剑（攻击 +120）', costText: '500 经验', canAfford: hero.exp >= 500 },
      ],
    },
    merchant_15f_shield: {
      title: '15F 神秘商人',
      options: [
        { id: 'buy_star_shield', label: '星光盾（防御 +120）', costText: '500 金币', canAfford: hero.gold >= 500 },
      ],
    },
  };

  const cfg = configs[shopType];
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [shopType]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        setIdx((i) => (i - 1 + cfg.options.length) % cfg.options.length);
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        setIdx((i) => (i + 1) % cfg.options.length);
      } else if (k === 'enter' || k === ' ') {
        e.preventDefault();
        const opt = cfg.options[idx];
        if (opt) onBuy(opt.id);
      } else if (k === 'escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cfg.options, idx, onBuy, onClose]);

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="modal-header">
          <h3>{cfg.title}</h3>
          <span className="kbd-hint">↑↓ 选择 · Enter 购买 · Esc 离开</span>
        </div>

        <div className="shop-wallet">
          <span>金币：<strong>{hero.gold}</strong></span>
          <span>经验：<strong>{hero.exp}</strong></span>
          <span>钥匙：{hero.keys.yellow} / {hero.keys.blue} / {hero.keys.red}</span>
        </div>

        <div className="shop-options">
          {cfg.options.map((opt, i) => (
            <div
              key={opt.id}
              className={`shop-opt-btn ${i === idx ? 'kbd-selected' : ''} ${!opt.canAfford ? 'is-disabled' : ''}`}
            >
              <span>{opt.label}</span>
              <span className="shop-cost">{opt.costText}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ================= 风之罗盘（纯键盘 ↑↓←→ 选层 / Enter 传送） ================= */
export const FloorJumpModal: React.FC<{
  visitedFloors: number[];
  currentFloor: number;
  onJump: (floor: number) => void;
  onClose: () => void;
}> = ({ visitedFloors, currentFloor, onJump, onClose }) => {
  const sorted = [...visitedFloors].sort((a, b) => a - b);
  const [idx, setIdx] = useState(() => Math.max(0, sorted.indexOf(currentFloor)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        setIdx((i) => (i - 1 + sorted.length) % sorted.length);
      } else if (k === 'arrowright' || k === 'd') {
        e.preventDefault();
        setIdx((i) => (i + 1) % sorted.length);
      } else if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        setIdx((i) => (i - 5 + sorted.length) % sorted.length);
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        setIdx((i) => (i + 5) % sorted.length);
      } else if (k === 'enter' || k === ' ') {
        e.preventDefault();
        if (sorted[idx] !== undefined) {
          onJump(sorted[idx]);
          onClose();
        }
      } else if (k === 'escape' || k === 'g') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sorted, idx, onJump, onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>跳层传送（开发全层解锁）</h3>
          <span className="kbd-hint">点击或方向键选层 · Esc 关</span>
        </div>
        <div className="floor-grid">
          {sorted.map((fl, i) => (
            <button
              key={fl}
              type="button"
              className={`floor-jump-btn ${fl === currentFloor ? 'current' : ''} ${
                i === idx ? 'kbd-selected' : ''
              }`}
              onMouseEnter={() => setIdx(i)}
              onClick={() => {
                onJump(fl);
                onClose();
              }}
            >
              {fl === 24 ? 'B1' : `${fl}F`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ================= 存档管理（支持键盘与鼠标点击） ================= */
export const SaveLoadModal: React.FC<{
  slots: (SaveSlotMeta | null)[];
  allowSave?: boolean;
  onSave: (slot: number) => void;
  onLoad: (slot: number) => void;
  onClose: () => void;
}> = ({ slots, allowSave = true, onSave, onLoad, onClose }) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        setIdx((i) => (i - 1 + slots.length) % slots.length);
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        setIdx((i) => (i + 1) % slots.length);
      } else if (k === 'enter' || k === ' ') {
        e.preventDefault();
        if (allowSave) onSave(idx + 1);
        else if (slots[idx]) onLoad(idx + 1);
      } else if (k === 'r') {
        e.preventDefault();
        if (slots[idx]) onLoad(idx + 1);
      } else if (k === 'escape' || k === 'f') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slots, idx, allowSave, onSave, onLoad, onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{allowSave ? '存档 / 读档' : '读取存档'}</h3>
          <span className="kbd-hint">
            {allowSave ? '点击或 Enter 存入 · R 读取 · Esc 关' : '点击或 Enter 读取 · Esc 关'}
          </span>
        </div>

        <div className="save-list">
          {slots.map((meta, i) => (
            <div
              key={i + 1}
              className={`save-row ${i === idx ? 'kbd-selected' : ''}`}
              onMouseEnter={() => setIdx(i)}
              onClick={() => {
                if (allowSave) onSave(i + 1);
                else if (meta) onLoad(i + 1);
              }}
            >
              <div className="save-info">
                <div className="save-slot-title">存档 #{i + 1}</div>
                {meta ? (
                  <div className="save-meta">
                    {meta.floor}F · Lv.{meta.level} · HP {meta.hp} · {meta.atk}/{meta.def}
                    <span className="save-time">{meta.savedAt}</span>
                  </div>
                ) : (
                  <div className="save-empty">空白</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ================= 对话框（纯键盘 Space / Enter 推进，每句独立切换说话人与立绘） ================= */
export const DialogueBox: React.FC<{
  dialogue: DialogueState;
}> = ({ dialogue }) => {
  const isLast = dialogue.currentIndex >= dialogue.lines.length - 1;
  const currentLine = dialogue.lines[dialogue.currentIndex];
  const portraitMap: Record<DialogueState['lines'][number]['sprite'], string> = {
    fairy: spriteUrl('npc_fairy'),
    elder: spriteUrl('npc_elder'),
    merchant: spriteUrl('npc_merchant'),
    thief: spriteUrl('npc_thief'),
    princess: spriteUrl('npc_princess'),
    hero: spriteUrl('hero_down_0'),
    boss: spriteUrl('m_nether_lord'),
  };
  return (
    <div className="dialogue-overlay">
      <div className="dialogue-box">
        <div className="dialogue-body-row">
          <div className="dialogue-portrait-frame">
            <img src={portraitMap[currentLine.sprite]} alt={currentLine.speaker} />
          </div>
          <div className="dialogue-content-col">
            <div className="dialogue-speaker">
              <Sparkles size={14} />
              <span>{currentLine.speaker}</span>
            </div>
            <div className="dialogue-text">{currentLine.text}</div>
          </div>
        </div>
        <div className="dialogue-footer">
          <span className="dialogue-progress">
            {dialogue.currentIndex + 1} / {dialogue.lines.length}
          </span>
          <span className="dialogue-next">
            {isLast ? 'Space / Enter 继续' : 'Space / Enter 下一句'} <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </div>
  );
};

function formatDuration(totalSec = 0): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hh > 0 ? `${pad(hh)}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`;
}

/* ================= 通关结算（纯键盘 Enter 重开 / Esc 继续） ================= */
export const VictoryModal: React.FC<{
  hero: HeroState;
  steps: number;
  monstersDefeated: number;
  playSeconds?: number;
  dragonAwakened?: boolean;
  onContinue: () => void;
  onRestart: () => void;
}> = ({ hero, steps, monstersDefeated, playSeconds, dragonAwakened, onContinue, onRestart }) => {
  const score = hero.hp + (hero.atk + hero.def) * 20 + hero.gold * 5;
  const rank = score >= 120000 ? 'SSS' : score >= 70000 ? 'S' : score >= 40000 ? 'A' : 'B';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onRestart();
      } else if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onContinue, onRestart]);

  return (
    <div className="modal-backdrop">
      <div className="modal-card victory-card">
        <div className="victory-icon">
          <Trophy size={42} />
        </div>
        <h2>{dragonAwakened ? '究极真结局 · 屠龙通关！' : '真结局 · 斩灭血影！'}</h2>

        <div className="victory-stats">
          <div>
            <span>评级</span>
            <strong className="rank-badge">{rank}</strong>
          </div>
          <div>
            <span>生命</span>
            <strong>{hero.hp}</strong>
          </div>
          <div>
            <span>攻 / 防</span>
            <strong>
              {hero.atk} / {hero.def}
            </strong>
          </div>
          <div>
            <span>讨伐</span>
            <strong>{monstersDefeated}</strong>
          </div>
          <div>
            <span>步数 / 用时</span>
            <strong>
              {steps} · {formatDuration(playSeconds)}
            </strong>
          </div>
          <div>
            <span>评分</span>
            <strong>{score}</strong>
          </div>
        </div>

        <div className="kbd-hint">Enter 重新挑战 · Esc 继续探索</div>
      </div>
    </div>
  );
};
