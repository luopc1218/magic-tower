import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CombatFlash,
  DialogueState,
  Direction,
  DoorAnimation,
  FloatingEffect,
  GameSnapshot,
  KeyColor,
  ShopType,
} from './types/game';
import { cloneInitialFloors, INITIAL_FLOORS } from './data/floors';
import { getEffectiveMonster } from './data/monsters';
import { ITEMS } from './data/items';
import { V112_DIALOGUES } from './data/dialogues';
import { calculateCombat } from './engine/combat';
import { sound } from './engine/sound';
import { GameSettings, loadSettings, saveSettings } from './engine/settings';
import {
  listSaveSlots,
  loadAutoSnapshot,
  loadFromSlot,
  saveAutoSnapshot,
  saveToSlot,
} from './engine/storage';
import { HeroMotion } from './components/GameCanvas';
import { GameCanvas3D } from './components/GameCanvas3D';
import { StatusPanel } from './components/StatusPanel';
import { ActiveBattle, BattleOverlay, BattleResult } from './components/BattleOverlay';
import { TitleScreen } from './components/TitleScreen';
import { SettingsModal } from './components/SettingsModal';
import {
  BestiaryModal,
  DialogueBox,
  FloorJumpModal,
  SaveLoadModal,
  ShopModal,
  VictoryModal,
} from './components/Modals';

function createInitialSnapshot(): GameSnapshot {
  return {
    hero: {
      level: 1,
      hp: 1000,
      atk: 10,
      def: 10,
      gold: 0,
      exp: 0,
      keys: { yellow: 0, blue: 0, red: 0 },
      hasBook: false,
      hasFlyer: false,
      hasCross: false,
      hasHammer: false,
      hasIceWand: false,
      hasFireWand: false,
      hasHeartWand: false,
      weaponTier: 0,
      shieldTier: 0,
      weaponName: '空手',
      shieldName: '无盾',
      x: 5,
      y: 9,
      facing: 'up',
    },
    currentFloor: 0,
    floors: cloneInitialFloors(),
    flags: {
      fairyIntroDone: false,
      crossDelivered: false,
      thief2fOpened: false,
      thief18fOpened: false,
      princessMet: false,
      boss16Defeated: false,
      boss19Defeated: false,
      boss21Defeated: false,
      finalBossDefeated: false,
      elder15Bought: false,
      merchant15Bought: false,
      elder16Done: false,
      playSeconds: 0,
      visitedFloors: [0],
      maxFloorReached: 0,
      steps: 0,
      monstersDefeated: 0,
      gameCleared: false,
    },
  };
}

function deepCloneSnapshot(snap: GameSnapshot): GameSnapshot {
  return JSON.parse(JSON.stringify(snap));
}

export default function App() {
  const [inTitle, setInTitle] = useState(true);
  const [game, setGame] = useState<GameSnapshot>(() => {
    const auto = loadAutoSnapshot();
    return auto ?? createInitialSnapshot();
  });
  const gameRef = useRef(game);
  gameRef.current = game;

  const [undoStack, setUndoStack] = useState<GameSnapshot[]>([]);
  const [actionLogs, setActionLogs] = useState<
    Array<{ id: number; floor: number; text: string; kind: 'combat' | 'item' | 'shop' | 'event' | 'system' }>
  >(() => [{ id: 1, floor: 0, text: '踏入魔塔，与上方仙子对话开始冒险', kind: 'event' }]);
  const [screenPopups, setScreenPopups] = useState<
    Array<{ id: number; text: string; kind: 'combat' | 'item' | 'shop' | 'event' | 'system' | 'warn' }>
  >([]);
  const logIdRef = useRef(2);
  const setToast = useCallback((text: string) => {
    const fl = gameRef.current.currentFloor;
    const isWarn =
      text.includes('无法') ||
      text.includes('缺少') ||
      text.includes('打不过') ||
      text.includes('不足') ||
      text.includes('紧闭') ||
      text.includes('封锁');
    const kind: 'combat' | 'item' | 'shop' | 'event' | 'system' =
      text.includes('讨伐') || text.includes('击败') || text.includes('打不过') || text.includes('无法对')
        ? 'combat'
        : text.includes('获得') || text.includes('拾取') || text.includes('赠予')
          ? 'item'
          : text.includes('购得') || text.includes('出售') || text.includes('消耗') || text.includes('金币') || text.includes('经验')
            ? 'shop'
            : text.includes('抵达') || text.includes('打开') || text.includes('发现') || text.includes('传送') || text.includes('封印')
              ? 'event'
              : 'system';
    const id = logIdRef.current++;
    setActionLogs((prev) => [
      ...prev.slice(-79),
      { id, floor: fl, text, kind },
    ]);
    // 同步在屏幕中央偏上方弹出一次醒目提示，2.6 秒后自动淡出消失
    const popupKind = isWarn ? 'warn' : kind;
    setScreenPopups((prev) => [...prev.slice(-2), { id, text, kind: popupKind }]);
    window.setTimeout(() => {
      setScreenPopups((prev) => prev.filter((p) => p.id !== id));
    }, 2600);
  }, []);
  const [dialogue, setDialogue] = useState<DialogueState | null>(null);
  const [activeShop, setActiveShop] = useState<ShopType | null>(null);
  const [activeBattle, setActiveBattle] = useState<ActiveBattle | null>(null);
  const [showBestiary, setShowBestiary] = useState(false);
  const [showFlyer, setShowFlyer] = useState(false);
  const [showSaveLoad, setShowSaveLoad] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showVictory, setShowVictory] = useState(false);
  const [floorCurtain, setFloorCurtain] = useState<{
    phase: 'in' | 'out';
    title: string;
    subtitle: string;
  } | null>(null);
  const curtainTimerRef = useRef<number[]>([]);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const showDamageOverlay = settings.showDamage;
  const updateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    sound.setAudioProfile(next.audioProfile);
  }, []);
  const [muted, setMuted] = useState(false);
  const [cameraYawStep, setCameraYawStep] = useState(0);
  const cameraYawRef = useRef(0);
  cameraYawRef.current = cameraYawStep;
  const [saveSlots, setSaveSlots] = useState(() => listSaveSlots(5));

  const [floatingEffects, setFloatingEffects] = useState<FloatingEffect[]>([]);
  const [combatFlashes, setCombatFlashes] = useState<CombatFlash[]>([]);
  const [doorAnimations, setDoorAnimations] = useState<DoorAnimation[]>([]);
  const [heroMotion, setHeroMotion] = useState<HeroMotion | null>(null);

  const effectIdRef = useRef(1);
  const stepCountRef = useRef(0);
  // 有序方向按键栈：松开旧方向键时绝不打断已按下的新方向键，彻底杜绝转弯突然停住！
  const heldKeysRef = useRef<Direction[]>([]);
  const motionEndAtRef = useRef(0);
  const STEP_MS = 175;

  const currentFloorDef =
    INITIAL_FLOORS.find((f) => f.floor === game.currentFloor) ?? INITIAL_FLOORS[0];
  const currentGrid = game.floors[game.currentFloor];

  // 对话框弹出或翻页时播放对话音效
  useEffect(() => {
    if (dialogue) {
      sound.dialogue();
    }
  }, [dialogue?.lines, dialogue?.currentIndex]);

  // 初始化并同步统一音频方案（重制版 / 改编版 / 原版）
  useEffect(() => {
    sound.setAudioProfile(settings.audioProfile);
  }, [settings.audioProfile]);

  // 仅在进入游戏后按楼层自动切换 BGM
  useEffect(() => {
    if (!inTitle) {
      sound.playFloorBgm(game.currentFloor);
    }
  }, [inTitle, game.currentFloor]);

  // 每次状态变更自动持久化，确保刷新页面点击“继续游戏”100% 精确还原现场
  useEffect(() => {
    if (!inTitle) {
      saveAutoSnapshot(game);
    }
  }, [game, inTitle]);

  // 原版通关计时器（NowGameTime）：仅在局内探索期间每秒累加
  useEffect(() => {
    if (inTitle || showVictory) return;
    const id = window.setInterval(() => {
      setGame((prev) => ({
        ...prev,
        flags: { ...prev.flags, playSeconds: (prev.flags.playSeconds ?? 0) + 1 },
      }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [inTitle, showVictory]);

  const spawnFloat = useCallback((x: number, y: number, text: string, color: string) => {
    const id = effectIdRef.current++;
    const now = performance.now();
    setFloatingEffects((prev) => [
      ...prev.filter((e) => now - e.createdAt < 950),
      { id, x, y, text, color, createdAt: now },
    ]);
  }, []);

  const spawnFlash = useCallback((x: number, y: number) => {
    const id = effectIdRef.current++;
    const now = performance.now();
    setCombatFlashes((prev) => [
      ...prev.filter((e) => now - e.createdAt < 300),
      { id, x, y, createdAt: now },
    ]);
  }, []);

  const spawnDoorAnim = useCallback(
    (x: number, y: number, kind: DoorAnimation['kind']) => {
      const id = effectIdRef.current++;
      const now = performance.now();
      setDoorAnimations((prev) => [
        ...prev.filter((d) => now - d.startTime < d.duration),
        { id, x, y, kind, startTime: now, duration: 280 },
      ]);
    },
    []
  );

  const pushUndo = useCallback((prev: GameSnapshot) => {
    setUndoStack((stack) => [...stack.slice(-49), deepCloneSnapshot(prev)]);
  }, []);

  const anyModalOpen = Boolean(
    inTitle ||
      dialogue ||
      activeShop ||
      activeBattle ||
      showBestiary ||
      showFlyer ||
      showSaveLoad ||
      showSettings ||
      showVictory ||
      floorCurtain
  );

  // 经典 JRPG 上下层黑屏过渡演出：淡入纯黑 -> 黑屏期间静默切换 3D 楼层并居中镜头 -> 淡出展现新楼层
  const runFloorTransition = useCallback(
    (title: string, subtitle: string, commitFloor: () => void) => {
      curtainTimerRef.current.forEach((id) => window.clearTimeout(id));
      curtainTimerRef.current = [];
      heldKeysRef.current = [];
      motionEndAtRef.current = performance.now() + 520;
      setFloorCurtain({ phase: 'in', title, subtitle });

      const t1 = window.setTimeout(() => {
        cameraYawRef.current = 0;
        setCameraYawStep(0);
        commitFloor();
      }, 150);
      const t2 = window.setTimeout(() => {
        setFloorCurtain((cur) => (cur ? { ...cur, phase: 'out' } : null));
      }, 280);
      const t3 = window.setTimeout(() => {
        setFloorCurtain(null);
      }, 500);
      curtainTimerRef.current = [t1, t2, t3];
    },
    []
  );

  // 统一战斗结算（支持完整战斗演出 & 跳过战斗瞬间结算，均采用原版 V1.12 真实暴击）
  const resolveBattleOutcome = useCallback(
    (battle: ActiveBattle, result: BattleResult) => {
      setActiveBattle(null);

      const prev = gameRef.current;
      const { monster, targetX: nx, targetY: ny, totalDamage: baseDamage } = battle;
      const { actualDamage, critCount } = result;
      const savedHp = Math.max(0, baseDamage - actualDamage);
      pushUndo(prev);
      const next = deepCloneSnapshot(prev);

      const fromX = prev.hero.x;
      const fromY = prev.hero.y;
      next.hero.hp = Math.max(1, next.hero.hp - actualDamage);
      next.hero.gold += monster.gold;
      next.hero.exp += monster.exp;
      next.hero.x = nx;
      next.hero.y = ny;
      next.flags.steps += 1;
      next.flags.monstersDefeated += 1;
      next.floors[next.currentFloor][ny][nx] = { kind: 'floor' };

      stepCountRef.current += 1;
      const now = performance.now();
      motionEndAtRef.current = now + 130;
      setHeroMotion({
        fromX,
        fromY,
        toX: nx,
        toY: ny,
        startTime: now,
        duration: 130,
        stepIndex: stepCountRef.current,
      });

      spawnFlash(nx, ny);
      spawnFloat(
        nx,
        ny,
        actualDamage === 0
          ? `无伤！+${monster.gold}金`
          : critCount > 0 && savedHp > 0
            ? `暴击省${savedHp}血! -${actualDamage}`
            : `-${actualDamage} HP`,
        actualDamage === 0 ? '#4ade80' : critCount > 0 ? '#fde047' : '#fb923c'
      );

      // 16F 红衣魔王击败 -> 原版 Set_man_01：高层 4 种魔物（红衣魔王/灵法师/灵武士/冥队长）全属性 +1/3
      if (next.currentFloor === 16 && monster.id === 'm_13' && !next.flags.boss16Defeated) {
        next.flags.boss16Defeated = true;
        sound.bossVictory();
        setToast('击败 16F 红衣魔王！魔气震荡，高层精锐魔物全属性提升了 1/3！');
      } else if (next.currentFloor === 19 && monster.id === 'm_19' && !next.flags.boss19Defeated) {
        // 19F 冥灵魔王击败 -> 原版 Set_man_02：21F 真·冥灵魔王大幅强化（血攻防 +1/2，金经 +1/4）
        next.flags.boss19Defeated = true;
        sound.bossVictory();
        setToast('击败 19F 冥灵魔王！21F 王座的真·冥灵魔王已全面觉醒强化！');
      } else if (next.currentFloor === 21 && monster.id === 'm_19') {
        next.flags.boss21Defeated = true;
        next.floors[21][0][5] = { kind: 'stairs_up' };
        sound.bossVictory();
        setDialogue({
          lines: V112_DIALOGUES.boss_21f_defeated,
          currentIndex: 0,
        });
      } else if (monster.id === 'm_31' || monster.id === 'm_32') {
        for (let r = 0; r < 11; r++) {
          for (let c = 0; c < 11; c++) {
            if (next.floors[next.currentFloor][r][c].kind === 'boss_part') {
              next.floors[next.currentFloor][r][c] = { kind: 'floor' };
            }
          }
        }
        next.flags.finalBossDefeated = true;
        next.flags.gameCleared = true;
        sound.bossVictory();
        setShowVictory(true);
        saveAutoSnapshot(next);
      } else {
        if (next.currentFloor === 20 && next.floors[20][7][5].kind === 'floor') {
          const hasBoss20 = next.floors[20]
            .flat()
            .some((c) => c.kind === 'monster' && c.id === 'm_19');
          if (!hasBoss20) {
            next.floors[20][7][5] = { kind: 'stairs_up' };
          }
        }
        const critNote =
          critCount > 0
            ? savedHp > 0
              ? ` · 暴击×${critCount}(省血${savedHp})`
              : ` · 暴击×${critCount}`
            : '';
        setToast(
          `击败「${monster.name}」战损 ${actualDamage}${critNote} · 金+${monster.gold} 经+${monster.exp}`
        );
      }

      setGame(next);
    },
    [pushUndo, spawnFlash, spawnFloat, setToast]
  );

  const handleBattleComplete = useCallback(
    (result: BattleResult) => {
      if (!activeBattle) return;
      resolveBattleOutcome(activeBattle, result);
    },
    [activeBattle, resolveBattleOutcome]
  );

  // 核心单步移动与交互（纯同步读取 gameRef，screenFacing 用于在 Q/E 旋转视角后保持角色朝向与屏幕一致）
  const tryStep = useCallback(
    (dx: number, dy: number, screenFacing?: Direction): boolean => {
      if (anyModalOpen) return false;

      const prev = gameRef.current;
      const facing: Direction =
        screenFacing ?? (dx === 1 ? 'right' : dx === -1 ? 'left' : dy === 1 ? 'down' : 'up');
      const nx = prev.hero.x + dx;
      const ny = prev.hero.y + dy;
      const grid = prev.floors[prev.currentFloor];

      if (nx < 0 || nx >= 11 || ny < 0 || ny >= 11) {
        heldKeysRef.current = heldKeysRef.current.filter((d) => d !== facing);
        setGame({ ...prev, hero: { ...prev.hero, facing } });
        return false;
      }

      const cell = grid[ny][nx];

      if (
        cell.kind === 'wall' ||
        cell.kind === 'lava' ||
        cell.kind === 'starry' ||
        cell.kind === 'shop_left' ||
        cell.kind === 'shop_right' ||
        cell.kind === 'boss_part'
      ) {
        heldKeysRef.current = heldKeysRef.current.filter((d) => d !== facing);
        if (prev.hero.facing !== facing) {
          setGame({ ...prev, hero: { ...prev.hero, facing } });
        }
        return false;
      }

      if (cell.kind === 'shop_center') {
        heldKeysRef.current = [];
        setGame({ ...prev, hero: { ...prev.hero, facing } });
        setActiveShop(prev.currentFloor === 11 ? 'gold_altar_11f' : 'gold_altar_3f');
        return false;
      }

      if (cell.kind === 'fake_wall') {
        heldKeysRef.current = [];
        pushUndo(prev);
        const next = deepCloneSnapshot(prev);
        next.floors[next.currentFloor][ny][nx] = { kind: 'floor' };
        next.hero.facing = facing;
        sound.secret();
        spawnFloat(nx, ny, '发现暗道！', '#fde047');
        setToast('发现了隐藏通道');
        setGame(next);
        return false;
      }

      if (cell.kind === 'event_trigger' && cell.id) {
        pushUndo(prev);
        const next = deepCloneSnapshot(prev);
        next.floors[next.currentFloor][ny][nx] = { kind: 'floor' };
        next.hero.x = nx;
        next.hero.y = ny;
        next.hero.facing = facing;
        next.flags.steps += 1;
        stepCountRef.current += 1;
        const now = performance.now();
        motionEndAtRef.current = now + STEP_MS;
        setHeroMotion({
          fromX: prev.hero.x,
          fromY: prev.hero.y,
          toX: nx,
          toY: ny,
          startTime: now,
          duration: STEP_MS,
          stepIndex: stepCountRef.current,
        });
        sound.step();
        setGame(next);
        if (cell.id === 'boss_16f_intro') {
          setDialogue({ lines: V112_DIALOGUES.boss_16f_intro, currentIndex: 0 });
        } else if (cell.id === 'boss_19f_intro') {
          setDialogue({ lines: V112_DIALOGUES.boss_19f_intro, currentIndex: 0 });
        }
        return true;
      }

      if (cell.kind === 'door_iron') {
        if (
          prev.currentFloor === 24 &&
          prev.hero.hasIceWand &&
          prev.hero.hasFireWand &&
          prev.hero.hasHeartWand
        ) {
          pushUndo(prev);
          const next = deepCloneSnapshot(prev);
          next.floors[24][ny][nx] = { kind: 'floor' };
          // 原地开门：勇者停在门前等待 3D 门开启完毕，绝不抢跑抽搐
          next.hero.facing = facing;
          next.flags.dragonAwakened = true;
          // 唤醒 26F 最终圣域的隐藏究极 Boss【魔龙】（191..199，中心战斗格 3,5）
          for (let r = 1; r <= 3; r++) {
            for (let c = 4; c <= 6; c++) {
              next.floors[26][r][c] =
                r === 3 && c === 5
                  ? { kind: 'monster', id: 'm_32' }
                  : { kind: 'boss_part', id: 'm_32' };
            }
          }
          heldKeysRef.current = [];
          spawnDoorAnim(nx, ny, 'door_iron');
          motionEndAtRef.current = performance.now() + 290;
          setHeroMotion(null);
          sound.openDoor();
          sound.secret();
          spawnFloat(nx, ny, '太古封印开启！', '#fde047');
          setToast('三灵杖破开了 24F 机关铁门！26F 隐藏终极 Boss【魔龙】已苏醒！');
          setDialogue({ lines: V112_DIALOGUES.dragon_seal_24f, currentIndex: 0 });
          setGame(next);
          return false;
        }
        heldKeysRef.current = [];
        sound.blocked();
        setToast(
          prev.currentFloor === 24
            ? '24F 机关铁门紧闭着，需集齐【冰/炎/心】三支灵杖才能开启！'
            : '机关铁门无法直接打开（去第 4 层找小偷帮忙）'
        );
        setGame({ ...prev, hero: { ...prev.hero, facing } });
        return false;
      }

      if (cell.kind === 'door_yellow' || cell.kind === 'door_blue' || cell.kind === 'door_red') {
        const colorMap: Record<string, { key: KeyColor; label: string }> = {
          door_yellow: { key: 'yellow', label: '黄钥匙' },
          door_blue: { key: 'blue', label: '蓝钥匙' },
          door_red: { key: 'red', label: '红钥匙' },
        };
        const info = colorMap[cell.kind];
        if (prev.hero.keys[info.key] <= 0) {
          heldKeysRef.current = [];
          sound.blocked();
          setToast(`缺少${info.label}`);
          setGame({ ...prev, hero: { ...prev.hero, facing } });
          return false;
        }
        pushUndo(prev);
        const next = deepCloneSnapshot(prev);
        next.hero.keys[info.key] -= 1;
        next.floors[next.currentFloor][ny][nx] = { kind: 'floor' };
        // 原地先开门：勇者保持在门前，待 3D 门完全开启（290ms）后再继续移动
        next.hero.facing = facing;
        heldKeysRef.current = [];
        spawnDoorAnim(nx, ny, cell.kind);
        motionEndAtRef.current = performance.now() + 290;
        setHeroMotion(null);
        sound.openDoor();
        spawnFloat(nx, ny, `${info.label} -1`, '#fbbf24');
        setToast(`使用${info.label}打开了大门`);
        setGame(next);
        return false;
      }

      // NPC 对话与商店
      if (cell.kind === 'npc' && cell.id) {
        heldKeysRef.current = [];
        setGame({ ...prev, hero: { ...prev.hero, facing } });
        const fl = prev.currentFloor;
        const npcType = cell.id;

        if (npcType === 'fairy') {
          if (fl === 0) {
            if (!prev.flags.fairyIntroDone) {
              setDialogue({
                lines: V112_DIALOGUES.fairy_0f_intro,
                currentIndex: 0,
                onCompleteAction: 'fairy_0f_intro',
              });
            } else if (prev.hero.hasCross && !prev.flags.crossDelivered) {
              setDialogue({
                lines: V112_DIALOGUES.fairy_0f_cross,
                currentIndex: 0,
                onCompleteAction: 'fairy_0f_cross',
              });
            } else {
              setDialogue({
                lines: V112_DIALOGUES.fairy_0f_repeat,
                currentIndex: 0,
              });
            }
          } else if (fl === 22) {
            if (prev.hero.hasIceWand && prev.hero.hasFireWand && prev.hero.hasHeartWand) {
              setDialogue({
                lines: prev.flags.dragonAwakened
                  ? V112_DIALOGUES.fairy_22f_dragon_ready
                  : V112_DIALOGUES.fairy_22f_ready,
                currentIndex: 0,
                onCompleteAction: 'enter_26f',
              });
            } else {
              setDialogue({
                lines: V112_DIALOGUES.fairy_22f_need_wands,
                currentIndex: 0,
              });
            }
          }
          return false;
        }

        if (npcType === 'thief') {
          if (!prev.flags.thief2fOpened) {
            setDialogue({
              lines: V112_DIALOGUES.thief_4f_intro,
              currentIndex: 0,
              onCompleteAction: 'thief_open_2f',
            });
          } else if (prev.hero.hasHammer && !prev.flags.thief18fOpened) {
            setDialogue({
              lines: V112_DIALOGUES.thief_4f_hammer,
              currentIndex: 0,
              onCompleteAction: 'thief_open_18f',
            });
          } else {
            setDialogue({
              lines: V112_DIALOGUES.thief_4f_wait,
              currentIndex: 0,
            });
          }
          return false;
        }

        if (npcType === 'princess') {
          setDialogue({
            lines: V112_DIALOGUES.princess_18f,
            currentIndex: 0,
            onCompleteAction: 'princess_open_19f',
          });
          return false;
        }

        if (npcType === 'elder') {
          if (fl === 2) {
            setDialogue({
              lines: V112_DIALOGUES.elder_2f_sword,
              currentIndex: 0,
              onCompleteAction: 'elder_2f_steel_sword',
            });
          } else if (fl === 5) {
            setActiveShop('exp_elder_5f');
          } else if (fl === 13) {
            setActiveShop('exp_elder_13f');
          } else if (fl === 15) {
            if (!prev.flags.elder15Bought) setActiveShop('elder_15f_sword');
            else setToast('15F 神秘老人已将圣光剑交给你');
          } else if (fl === 16) {
            setDialogue({
              lines: V112_DIALOGUES.elder_16f_wand,
              currentIndex: 0,
              onCompleteAction: 'elder_16f_ice_wand',
            });
          } else {
            setDialogue({
              lines: [{ speaker: '神秘老人', sprite: 'elder', text: '继续前行吧，魔塔的真相就在前方！' }],
              currentIndex: 0,
            });
          }
          return false;
        }

        if (npcType === 'merchant') {
          if (fl === 2) {
            setDialogue({
              lines: V112_DIALOGUES.merchant_2f_shield,
              currentIndex: 0,
              onCompleteAction: 'merchant_2f_steel_shield',
            });
          } else if (fl === 5) {
            setActiveShop('key_buyer_5f');
          } else if (fl === 12) {
            setActiveShop('key_seller_12f');
          } else if (fl === 15) {
            if (!prev.flags.merchant15Bought) setActiveShop('merchant_15f_shield');
            else setToast('15F 神秘商人已将星光盾卖给你');
          }
          return false;
        }
        return false;
      }

      // 战斗触发 -> 进入胖老鼠经典双人对决演出！
      if (cell.kind === 'monster' && cell.id) {
        const monster = getEffectiveMonster(cell.id, prev.flags);
        if (!monster) return false;
        const preview = calculateCombat(prev.hero, monster);
        setGame({ ...prev, hero: { ...prev.hero, facing } });

        if (!preview.canWin) {
          heldKeysRef.current = [];
          sound.blocked();
          if (preview.damage === Infinity) {
            setToast(`无法对「${monster.name}」破防（需要攻击 > ${monster.def}）！`);
          } else {
            setToast(`生命不足以击败「${monster.name}」（预计战损 ${preview.damage}）！`);
          }
          spawnFloat(nx, ny, '打不过！', '#f43f5e');
          return false;
        }

        heldKeysRef.current = [];
        const battlePayload: ActiveBattle = {
          monster,
          targetX: nx,
          targetY: ny,
          heroStartHp: prev.hero.hp,
          heroLevel: prev.hero.level,
          heroAtk: prev.hero.atk,
          heroDef: prev.hero.def,
          weaponTier: prev.hero.weaponTier,
          shieldTier: prev.hero.shieldTier,
          heroDmgPerHit: preview.heroDmgPerHit,
          monsterDmgPerHit: preview.monsterDmgPerHit,
          totalDamage: preview.damage,
          rounds: preview.rounds,
        };

        // 设置开启「跳过战斗演出」时：瞬间完成原版 Lv/200 暴击结算，流畅刷塔！
        if (settingsRef.current.skipBattle) {
          let mHp = monster.hp;
          let actualDamage = 0;
          let critCount = 0;
          let guard = 0;
          while (mHp > 0 && guard++ < 2000) {
            const isCrit = Math.floor(Math.random() * 200) < prev.hero.level;
            if (isCrit) critCount += 1;
            mHp = Math.max(0, mHp - (isCrit ? preview.heroDmgPerHit * 2 : preview.heroDmgPerHit));
            if (mHp > 0) actualDamage += preview.monsterDmgPerHit;
          }
          sound.heroAttack(prev.hero.weaponTier ?? 0, monster.id, critCount > 0);
          resolveBattleOutcome(battlePayload, { actualDamage, critCount });
          return true;
        }

        setActiveBattle(battlePayload);
        return false;
      }

      // 拾取物品
      if (cell.kind === 'item' && cell.id) {
        const item = ITEMS[cell.id];
        pushUndo(prev);
        const next = deepCloneSnapshot(prev);
        next.floors[next.currentFloor][ny][nx] = { kind: 'floor' };
        next.hero.x = nx;
        next.hero.y = ny;
        next.hero.facing = facing;
        next.flags.steps += 1;

        stepCountRef.current += 1;
        const now = performance.now();
        motionEndAtRef.current = now + STEP_MS;
        setHeroMotion({
          fromX: prev.hero.x,
          fromY: prev.hero.y,
          toX: nx,
          toY: ny,
          startTime: now,
          duration: STEP_MS,
          stepIndex: stepCountRef.current,
        });

        switch (cell.id) {
          case 'key_yellow':
            next.hero.keys.yellow += 1;
            sound.pickupKey();
            spawnFloat(nx, ny, '黄钥匙 +1', '#fde047');
            break;
          case 'key_blue':
            next.hero.keys.blue += 1;
            sound.pickupKey();
            spawnFloat(nx, ny, '蓝钥匙 +1', '#38bdf8');
            break;
          case 'key_red':
            next.hero.keys.red += 1;
            sound.pickupKey();
            spawnFloat(nx, ny, '红钥匙 +1', '#f87171');
            break;
          case 'key_bundle':
            next.hero.keys.yellow += 1;
            next.hero.keys.blue += 1;
            next.hero.keys.red += 1;
            sound.pickupKey();
            spawnFloat(nx, ny, '全钥匙 +1', '#fde047');
            break;
          case 'gem_red':
            next.hero.atk += 3;
            sound.pickupGem();
            spawnFloat(nx, ny, '攻击 +3', '#f87171');
            break;
          case 'gem_blue':
            next.hero.def += 3;
            sound.pickupGem();
            spawnFloat(nx, ny, '防御 +3', '#60a5fa');
            break;
          case 'potion_red':
            next.hero.hp += 200;
            sound.drinkPotion();
            spawnFloat(nx, ny, '生命 +200', '#4ade80');
            break;
          case 'potion_blue':
            next.hero.hp += 500;
            sound.drinkPotion();
            spawnFloat(nx, ny, '生命 +500', '#38bdf8');
            break;
          case 'gold_bar':
            next.hero.gold += 300;
            sound.pickupKey();
            spawnFloat(nx, ny, '金币 +300', '#facc15');
            break;
          case 'sword_iron':
            next.hero.atk += 10;
            if (next.hero.weaponTier < 1) {
              next.hero.weaponTier = 1;
              next.hero.weaponName = '铁剑 (+10)';
            }
            sound.equip();
            spawnFloat(nx, ny, '铁剑 攻+10', '#fde047');
            break;
          case 'sword_steel':
            next.hero.atk += 40;
            if (next.hero.weaponTier < 2) {
              next.hero.weaponTier = 2;
              next.hero.weaponName = '钢剑 (+40)';
            }
            sound.equip();
            spawnFloat(nx, ny, '钢剑 攻+40', '#fde047');
            break;
          case 'sword_azure':
            next.hero.atk += 70;
            if (next.hero.weaponTier < 3) {
              next.hero.weaponTier = 3;
              next.hero.weaponName = '青锋剑 (+70)';
            }
            sound.equip();
            spawnFloat(nx, ny, '青锋剑 攻+70', '#7dd3fc');
            break;
          case 'sword_holy':
            next.hero.atk += 110;
            if (next.hero.weaponTier < 4) {
              next.hero.weaponTier = 4;
              next.hero.weaponName = '圣光剑 (+110)';
            }
            sound.equip();
            spawnFloat(nx, ny, '圣光剑 攻+110', '#bae6fd');
            break;
          case 'sword_star':
            next.hero.atk += 150;
            if (next.hero.weaponTier < 5) {
              next.hero.weaponTier = 5;
              next.hero.weaponName = '星光神剑 (+150)';
            }
            sound.equip();
            spawnFloat(nx, ny, '星光神剑 攻+150', '#fef08a');
            break;
          case 'shield_iron':
            next.hero.def += 10;
            if (next.hero.shieldTier < 1) {
              next.hero.shieldTier = 1;
              next.hero.shieldName = '铁盾 (+10)';
            }
            sound.equip();
            spawnFloat(nx, ny, '铁盾 防+10', '#93c5fd');
            break;
          case 'shield_steel':
            next.hero.def += 30;
            if (next.hero.shieldTier < 2) {
              next.hero.shieldTier = 2;
              next.hero.shieldName = '钢盾 (+30)';
            }
            sound.equip();
            spawnFloat(nx, ny, '钢盾 防+30', '#93c5fd');
            break;
          case 'shield_gold':
            next.hero.def += 85;
            if (next.hero.shieldTier < 3) {
              next.hero.shieldTier = 3;
              next.hero.shieldName = '黄金盾 (+85)';
            }
            sound.equip();
            spawnFloat(nx, ny, '黄金盾 防+85', '#facc15');
            break;
          case 'shield_star':
            next.hero.def += 120;
            if (next.hero.shieldTier < 4) {
              next.hero.shieldTier = 4;
              next.hero.shieldName = '星光盾 (+120)';
            }
            sound.equip();
            spawnFloat(nx, ny, '星光盾 防+120', '#bae6fd');
            break;
          case 'shield_radiant':
            next.hero.def += 190;
            if (next.hero.shieldTier < 5) {
              next.hero.shieldTier = 5;
              next.hero.shieldName = '光芒神盾 (+190)';
            }
            sound.equip();
            spawnFloat(nx, ny, '光芒神盾 防+190', '#fef08a');
            break;
          case 'book':
            next.hero.hasBook = true;
            sound.levelUp();
            spawnFloat(nx, ny, '获得圣光徽！', '#fde047');
            break;
          case 'flyer':
            next.hero.hasFlyer = true;
            sound.levelUp();
            spawnFloat(nx, ny, '获得风之罗盘！', '#38bdf8');
            break;
          case 'holy_water':
            next.hero.hp *= 2;
            sound.levelUp();
            spawnFloat(nx, ny, '圣水 · 生命翻倍！', '#7dd3fc');
            break;
          case 'cross':
            next.hero.hasCross = true;
            sound.levelUp();
            spawnFloat(nx, ny, '获得十字架！', '#fde047');
            break;
          case 'hammer':
            next.hero.hasHammer = true;
            sound.levelUp();
            spawnFloat(nx, ny, '获得星光神榔！', '#fde047');
            break;
          case 'feather':
            next.hero.level += 1;
            next.hero.hp += 1000;
            next.hero.atk += 7;
            next.hero.def += 7;
            sound.levelUp();
            spawnFloat(nx, ny, '小飞羽 Lv+1！', '#fde047');
            break;
          case 'big_feather':
            next.hero.level += 3;
            next.hero.hp += 3000;
            next.hero.atk += 21;
            next.hero.def += 21;
            sound.levelUp();
            spawnFloat(nx, ny, '大飞羽 Lv+3！', '#facc15');
            break;
          case 'wand_ice':
            next.hero.hasIceWand = true;
            sound.levelUp();
            spawnFloat(nx, ny, '获得冰之灵杖！', '#38bdf8');
            break;
          case 'wand_fire':
            next.hero.hasFireWand = true;
            sound.levelUp();
            spawnFloat(nx, ny, '获得炎之灵杖！', '#fb923c');
            break;
          case 'wand_heart':
            next.hero.hasHeartWand = true;
            sound.levelUp();
            spawnFloat(nx, ny, '获得心之灵杖！', '#f472b6');
            break;
        }

        if (item) setToast(`获得【${item.name}】：${item.effectText}`);
        setGame(next);
        return true;
      }

      // 上下楼梯
      if (cell.kind === 'stairs_up' || cell.kind === 'stairs_down') {
        let targetFloor = cell.kind === 'stairs_up' ? prev.currentFloor + 1 : prev.currentFloor - 1;
        let customSpawn: { x: number; y: number } | null = null;

        if (prev.currentFloor === 22 && cell.kind === 'stairs_up') {
          if (nx === 0 && ny === 5) targetFloor = 23;
          else if (nx === 10 && ny === 5) targetFloor = 25;
          else if (nx === 5 && ny === 10) targetFloor = 24;
        } else if (prev.currentFloor === 23 && cell.kind === 'stairs_down') {
          targetFloor = 22;
          customSpawn = { x: 1, y: 5 };
        } else if (prev.currentFloor === 25 && cell.kind === 'stairs_down') {
          targetFloor = 22;
          customSpawn = { x: 9, y: 5 };
        } else if (prev.currentFloor === 24 && cell.kind === 'stairs_down') {
          targetFloor = 22;
          customSpawn = { x: 5, y: 9 };
        }

        const floorDef = INITIAL_FLOORS.find((f) => f.floor === targetFloor);
        if (!floorDef) return false;

        pushUndo(prev);
        const next = deepCloneSnapshot(prev);
        next.currentFloor = targetFloor;
        const spawn =
          customSpawn ?? (cell.kind === 'stairs_up' ? floorDef.upSpawn : floorDef.downSpawn);
        next.hero.x = spawn.x;
        next.hero.y = spawn.y;
        next.hero.facing = facing;
        next.flags.steps += 1;
        if (!next.flags.visitedFloors.includes(targetFloor)) {
          next.flags.visitedFloors.push(targetFloor);
        }
        next.flags.maxFloorReached = Math.max(next.flags.maxFloorReached, targetFloor);

        if (targetFloor === 20 && next.floors[20][7][5].kind === 'floor') {
          next.floors[20][7][5] = { kind: 'stairs_up' };
        }

        // 切层瞬间清空持续按键栈并播放黑屏过渡（在纯黑瞬间静默切换 3D 场景，绝无跳帧穿帮）
        heldKeysRef.current = [];
        sound.stairs();
        runFloorTransition(floorDef.name, floorDef.subtitle, () => {
          gameRef.current = next;
          setHeroMotion(null);
          saveAutoSnapshot(next);
          setToast(`抵达 ${floorDef.name} · ${floorDef.subtitle}`);
          setGame(next);
        });
        return false;
        return false;
      }

      // 普通地板平滑行走（严格记录 motionEndAtRef，绝不在中途被二次打断导致动画错乱）
      const next = deepCloneSnapshot(prev);
      next.hero.x = nx;
      next.hero.y = ny;
      next.hero.facing = facing;
      next.flags.steps += 1;
      stepCountRef.current += 1;
      const now = performance.now();
      motionEndAtRef.current = now + STEP_MS;
      setHeroMotion({
        fromX: prev.hero.x,
        fromY: prev.hero.y,
        toX: nx,
        toY: ny,
        startTime: now,
        duration: STEP_MS,
        stepIndex: stepCountRef.current,
      });
      sound.step();
      setGame(next);
      return true;
    },
    [anyModalOpen, pushUndo, spawnDoorAnim, spawnFloat]
  );

  // 将屏幕方向键按当前 Q/E 视角旋转（0°/90°/180°/270°）映射为实际地图网格增量
  const screenDirToGridDelta = useCallback((dir: Direction): { dx: number; dy: number } => {
    const yawMod = ((cameraYawRef.current % 4) + 4) % 4;
    const base =
      dir === 'up'
        ? { x: 0, y: -1 }
        : dir === 'down'
          ? { x: 0, y: 1 }
          : dir === 'left'
            ? { x: -1, y: 0 }
            : { x: 1, y: 0 };
    if (yawMod === 1) return { dx: base.y, dy: -base.x };
    if (yawMod === 2) return { dx: -base.x, dy: -base.y };
    if (yawMod === 3) return { dx: -base.y, dy: base.x };
    return { dx: base.x, dy: base.y };
  }, []);

  // 纯键盘无缝主步进循环
  useEffect(() => {
    let rafId = 0;

    const loop = () => {
      const now = performance.now();
      if (!anyModalOpen && now >= motionEndAtRef.current && heldKeysRef.current.length > 0) {
        const dir = heldKeysRef.current[heldKeysRef.current.length - 1];
        const { dx, dy } = screenDirToGridDelta(dir);
        tryStep(dx, dy, dir);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [anyModalOpen, tryStep, screenDirToGridDelta]);

  const handleAdvanceDialogue = useCallback(() => {
    if (!dialogue) return;
    if (dialogue.currentIndex < dialogue.lines.length - 1) {
      setDialogue({ ...dialogue, currentIndex: dialogue.currentIndex + 1 });
      return;
    }

    const action = dialogue.onCompleteAction;
    setDialogue(null);
    if (!action) return;

    const prev = gameRef.current;
    pushUndo(prev);
    const next = deepCloneSnapshot(prev);

    if (action === 'fairy_0f_intro') {
      next.flags.fairyIntroDone = true;
      next.hero.keys.yellow += 1;
      next.hero.keys.blue += 1;
      next.hero.keys.red += 1;
      if (next.floors[0][8][5].kind === 'npc') {
        next.floors[0][8][5] = { kind: 'floor' };
        next.floors[0][8][4] = { kind: 'npc', id: 'fairy' };
      }
      sound.levelUp();
      saveAutoSnapshot(next);
      setToast('仙子赠予黄、蓝、红钥匙各 1 把，并让开了道路！');
    } else if (action === 'fairy_0f_cross') {
      next.flags.crossDelivered = true;
      next.hero.hp = Math.floor((next.hero.hp * 4) / 3);
      next.hero.atk = Math.floor((next.hero.atk * 4) / 3);
      next.hero.def = Math.floor((next.hero.def * 4) / 3);
      sound.bossVictory();
      setToast('仙子祝福生效！生命、攻击、防御全部提升 1/3！');
    } else if (action === 'thief_open_2f') {
      next.flags.thief2fOpened = true;
      next.floors[2][6][1] = { kind: 'floor' };
      next.floors[2][7][7] = { kind: 'floor' };
      next.floors[2][7][9] = { kind: 'floor' };
      sound.secret();
      setToast('小偷帮你打开了第 2 层的铁门与密室暗门！快回去救出老人与商人吧！');
    } else if (action === 'thief_open_18f') {
      next.flags.thief18fOpened = true;
      next.floors[18][8][5] = { kind: 'floor' };
      next.floors[18][9][5] = { kind: 'floor' };
      next.floors[18][5][5] = { kind: 'floor' };
      sound.secret();
      setToast('小偷用星光神榔凿开了第 18 层公主房间的隐藏通道！');
    } else if (action === 'elder_2f_steel_sword') {
      next.hero.atk += 30;
      if (next.hero.weaponTier < 2) {
        next.hero.weaponTier = 2;
        next.hero.weaponName = '钢剑 (+30)';
      }
      next.floors[2][10][7] = { kind: 'floor' };
      sound.equip();
      setToast('2F 老人赠予【钢剑】：攻击 +30！');
    } else if (action === 'merchant_2f_steel_shield') {
      next.hero.def += 30;
      if (next.hero.shieldTier < 2) {
        next.hero.shieldTier = 2;
        next.hero.shieldName = '钢盾 (+30)';
      }
      next.floors[2][10][9] = { kind: 'floor' };
      sound.equip();
      setToast('2F 商人赠予【钢盾】：防御 +30！');
    } else if (action === 'elder_16f_ice_wand') {
      next.flags.elder16Done = true;
      next.hero.hasIceWand = true;
      next.floors[16][4][4] = { kind: 'floor' };
      sound.levelUp();
      setToast('获得【冰之灵杖】！');
    } else if (action === 'princess_open_19f') {
      next.flags.princessMet = true;
      next.floors[18][10][10] = { kind: 'stairs_up' };
      sound.secret();
      setToast('18F 右下角出现了通往第 19 层的隐藏阶梯！');
    } else if (action === 'enter_26f') {
      next.currentFloor = 26;
      next.hero.x = 5;
      next.hero.y = 10;
      if (!next.flags.visitedFloors.includes(26)) {
        next.flags.visitedFloors.push(26);
      }
      next.flags.maxFloorReached = Math.max(next.flags.maxFloorReached, 26);
      sound.stairs();
      runFloorTransition(
        '最终圣域',
        next.flags.dragonAwakened ? '太古魔龙决战' : '深渊血影决战',
        () => {
          gameRef.current = next;
          setHeroMotion(null);
          saveAutoSnapshot(next);
          setToast(
            next.flags.dragonAwakened
              ? '已传送至【最终圣域】！直面太古魔龙！'
              : '已传送至【最终圣域】！直面深渊血影！'
          );
          setGame(next);
        }
      );
      return;
    }

    setGame(next);
  }, [dialogue, pushUndo]);

  const handleShopBuy = useCallback(
    (action: string) => {
      const prev = gameRef.current;
      const next = deepCloneSnapshot(prev);
      let msg = '';

      if (action === 'g3_hp' && next.hero.gold >= 25) {
        next.hero.gold -= 25;
        next.hero.hp += 800;
        msg = '生命 +800！';
      } else if (action === 'g3_atk' && next.hero.gold >= 25) {
        next.hero.gold -= 25;
        next.hero.atk += 4;
        msg = '攻击 +4！';
      } else if (action === 'g3_def' && next.hero.gold >= 25) {
        next.hero.gold -= 25;
        next.hero.def += 4;
        msg = '防御 +4！';
      } else if (action === 'g11_hp' && next.hero.gold >= 100) {
        next.hero.gold -= 100;
        next.hero.hp += 4000;
        msg = '生命 +4000！';
      } else if (action === 'g11_atk' && next.hero.gold >= 100) {
        next.hero.gold -= 100;
        next.hero.atk += 20;
        msg = '攻击 +20！';
      } else if (action === 'g11_def' && next.hero.gold >= 100) {
        next.hero.gold -= 100;
        next.hero.def += 20;
        msg = '防御 +20！';
      } else if (action === 'e5_lv' && next.hero.exp >= 100) {
        next.hero.exp -= 100;
        next.hero.level += 1;
        next.hero.hp += 1000;
        next.hero.atk += 7;
        next.hero.def += 7;
        msg = '等级 +1（血+1000 攻+7 防+7）！';
      } else if (action === 'e5_atk' && next.hero.exp >= 30) {
        next.hero.exp -= 30;
        next.hero.atk += 5;
        msg = '攻击 +5！';
      } else if (action === 'e5_def' && next.hero.exp >= 30) {
        next.hero.exp -= 30;
        next.hero.def += 5;
        msg = '防御 +5！';
      } else if (action === 'e13_lv' && next.hero.exp >= 270) {
        next.hero.exp -= 270;
        next.hero.level += 3;
        next.hero.hp += 3000;
        next.hero.atk += 20;
        next.hero.def += 20;
        msg = '等级 +3（血+3000 攻+20 防+20）！';
      } else if (action === 'e13_atk' && next.hero.exp >= 95) {
        next.hero.exp -= 95;
        next.hero.atk += 17;
        msg = '攻击 +17！';
      } else if (action === 'e13_def' && next.hero.exp >= 95) {
        next.hero.exp -= 95;
        next.hero.def += 17;
        msg = '防御 +17！';
      } else if (action === 'buy_y' && next.hero.gold >= 10) {
        next.hero.gold -= 10;
        next.hero.keys.yellow += 1;
        msg = '购得黄钥匙 ×1';
      } else if (action === 'buy_b' && next.hero.gold >= 50) {
        next.hero.gold -= 50;
        next.hero.keys.blue += 1;
        msg = '购得蓝钥匙 ×1';
      } else if (action === 'buy_r' && next.hero.gold >= 100) {
        next.hero.gold -= 100;
        next.hero.keys.red += 1;
        msg = '购得红钥匙 ×1';
      } else if (action === 'sell_y' && next.hero.keys.yellow >= 1) {
        next.hero.keys.yellow -= 1;
        next.hero.gold += 7;
        msg = '出售黄钥匙，获得 7 金币';
      } else if (action === 'sell_b' && next.hero.keys.blue >= 1) {
        next.hero.keys.blue -= 1;
        next.hero.gold += 35;
        msg = '出售蓝钥匙，获得 35 金币';
      } else if (action === 'sell_r' && next.hero.keys.red >= 1) {
        next.hero.keys.red -= 1;
        next.hero.gold += 70;
        msg = '出售红钥匙，获得 70 金币';
      } else if (action === 'buy_holy_sword' && next.hero.exp >= 500) {
        next.hero.exp -= 500;
        next.hero.atk += 120;
        if (next.hero.weaponTier < 4) {
          next.hero.weaponTier = 4;
          next.hero.weaponName = '圣光剑 (+120)';
        }
        next.flags.elder15Bought = true;
        next.floors[15][3][4] = { kind: 'floor' };
        setActiveShop(null);
        msg = '购得【圣光剑】：攻击 +120！';
      } else if (action === 'buy_star_shield' && next.hero.gold >= 500) {
        next.hero.gold -= 500;
        next.hero.def += 120;
        if (next.hero.shieldTier < 4) {
          next.hero.shieldTier = 4;
          next.hero.shieldName = '星光盾 (+120)';
        }
        next.flags.merchant15Bought = true;
        next.floors[15][3][6] = { kind: 'floor' };
        setActiveShop(null);
        msg = '购得【星光盾】：防御 +120！';
      } else {
        sound.blocked();
        return;
      }

      pushUndo(prev);
      sound.shopBuy();
      setToast(msg);
      setGame(next);
    },
    [pushUndo]
  );

  const handleJumpFloor = useCallback(
    (targetFloor: number) => {
      const prev = gameRef.current;
      const floorDef = INITIAL_FLOORS.find((f) => f.floor === targetFloor);
      if (!floorDef) return;
      pushUndo(prev);
      const next = deepCloneSnapshot(prev);
      next.currentFloor = targetFloor;
      next.hero.x = floorDef.upSpawn.x;
      next.hero.y = floorDef.upSpawn.y;
      if (!next.flags.visitedFloors.includes(targetFloor)) {
        next.flags.visitedFloors = [...next.flags.visitedFloors, targetFloor];
      }
      setShowFlyer(false);
      sound.stairs();
      runFloorTransition(floorDef.name, floorDef.subtitle, () => {
        gameRef.current = next;
        setHeroMotion(null);
        saveAutoSnapshot(next);
        setToast(`已传送至 ${floorDef.name}`);
        setGame(next);
      });
    },
    [pushUndo, runFloorTransition, setToast]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0 || activeBattle) return;
    setHeroMotion(null);
    const last = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setGame(last);
    sound.step();
    setToast('已撤回上一步');
  }, [undoStack, activeBattle]);

  const handleRestart = useCallback(() => {
    setHeroMotion(null);
    setActiveBattle(null);
    const fresh = createInitialSnapshot();
    setGame(fresh);
    setUndoStack([]);
    setShowVictory(false);
    setDialogue(null);
    setActiveShop(null);
    saveAutoSnapshot(fresh);
    setToast('与上方仙子对话开始冒险');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (inTitle || activeBattle) return;
      if (dialogue) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          handleAdvanceDialogue();
        }
        return;
      }
      if (activeShop || showFlyer || showSaveLoad || showVictory) {
        return; // 这些弹窗拥有独立键盘导航
      }
      if (showBestiary) {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'l') {
          e.preventDefault();
          setShowBestiary(false);
        }
        return;
      }

      const k = e.key.toLowerCase();
      const keyToDir: Record<string, Direction> = {
        arrowup: 'up',
        w: 'up',
        arrowdown: 'down',
        s: 'down',
        arrowleft: 'left',
        a: 'left',
        arrowright: 'right',
        d: 'right',
      };
      const dir = keyToDir[k];
      if (dir) {
        if (k === 's' && (e.ctrlKey || e.metaKey)) return;
        e.preventDefault();
        // 仅在首次按下（非键盘长按 repeat）时入栈，确保触发过阻挡/事件后必须松开重按才再次触发
        if (!e.repeat) {
          if (!heldKeysRef.current.includes(dir)) {
            heldKeysRef.current = [...heldKeysRef.current, dir];
          }
          if (performance.now() >= motionEndAtRef.current) {
            const { dx, dy } = screenDirToGridDelta(dir);
            tryStep(dx, dy, dir);
          }
        }
      } else if (k === 'q' && !e.repeat) {
        e.preventDefault();
        heldKeysRef.current = [];
        setCameraYawStep((y) => y - 1);
      } else if (k === 'e' && !e.repeat) {
        e.preventDefault();
        heldKeysRef.current = [];
        setCameraYawStep((y) => y + 1);
      } else if (k === 'l' && game.hero.hasBook) {
        e.preventDefault();
        setShowBestiary(true);
      } else if (k === 'g' && !e.repeat) {
        e.preventDefault();
        heldKeysRef.current = [];
        setShowFlyer(true);
      } else if (k === 'f' || k === 'f5') {
        e.preventDefault();
        setSaveSlots(listSaveSlots(5));
        setShowSaveLoad(true);
      } else if (k === 'o' && !e.repeat) {
        e.preventDefault();
        heldKeysRef.current = [];
        setShowSettings(true);
      } else if (k === 'v' && game.hero.hasBook) {
        e.preventDefault();
        updateSettings({ ...settingsRef.current, showDamage: !settingsRef.current.showDamage });
      } else if (k === 'm') {
        e.preventDefault();
        setMuted((prev) => {
          const next = !prev;
          sound.setMuted(next);
          return next;
        });
      } else if (k === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (k === 'escape') {
        e.preventDefault();
        heldKeysRef.current = [];
        saveAutoSnapshot(gameRef.current);
        sound.stopBgm();
        setInTitle(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const keyToDir: Record<string, Direction> = {
        arrowup: 'up',
        w: 'up',
        arrowdown: 'down',
        s: 'down',
        arrowleft: 'left',
        a: 'left',
        arrowright: 'right',
        d: 'right',
      };
      const dir = keyToDir[k];
      if (dir) {
        heldKeysRef.current = heldKeysRef.current.filter((d) => d !== dir);
      }
    };
    const onBlur = () => {
      heldKeysRef.current = [];
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    inTitle,
    activeBattle,
    dialogue,
    activeShop,
    showBestiary,
    showFlyer,
    showSaveLoad,
    showSettings,
    showVictory,
    game.hero.hasBook,
    game.hero.hasFlyer,
    handleAdvanceDialogue,
    tryStep,
    handleUndo,
    updateSettings,
  ]);

  if (inTitle) {
    const autoSave = loadAutoSnapshot();
    const enterWithSnapshot = (snap: GameSnapshot, statusMsg: string) => {
      heldKeysRef.current = [];
      motionEndAtRef.current = 0;
      cameraYawRef.current = 0;
      setCameraYawStep(0);
      gameRef.current = snap;
      setGame(snap);
      setUndoStack([]);
      setHeroMotion(null);
      setActiveBattle(null);
      setDialogue(null);
      setActiveShop(null);
      setShowBestiary(false);
      setShowFlyer(false);
      setShowSaveLoad(false);
      setShowVictory(false);
      setFloatingEffects([]);
      setCombatFlashes([]);
      setDoorAnimations([]);
      setActionLogs([{ id: logIdRef.current++, floor: snap.currentFloor, text: statusMsg, kind: 'event' }]);
      saveAutoSnapshot(snap);
      setInTitle(false);
      sound.playFloorBgm(snap.currentFloor);
    };

    return (
      <>
        <TitleScreen
          autoSave={autoSave}
          settings={settings}
          muted={muted}
          disabled={showSaveLoad || showSettings}
          onStartNew={() => {
            const fresh = createInitialSnapshot();
            enterWithSnapshot(fresh, '与上方仙子对话开始冒险');
          }}
          onContinue={() => {
            const latest = loadAutoSnapshot();
            if (latest) {
              enterWithSnapshot(latest, `继续 ${latest.currentFloor}F`);
            }
          }}
          onOpenLoad={() => {
            setSaveSlots(listSaveSlots(5));
            setShowSaveLoad(true);
          }}
          onOpenSettings={() => setShowSettings(true)}
          onToggleMute={() => {
            const next = !muted;
            sound.setMuted(next);
            setMuted(next);
          }}
        />
        {showSaveLoad && (
          <SaveLoadModal
            slots={saveSlots}
            allowSave={false}
            onSave={() => {}}
            onLoad={(slot) => {
              const loaded = loadFromSlot(slot);
              if (loaded) {
                sound.saveLoad();
                enterWithSnapshot(loaded, `读取存档 #${slot}`);
              }
            }}
            onClose={() => setShowSaveLoad(false)}
          />
        )}
        {showSettings && (
          <SettingsModal
            settings={settings}
            onChange={updateSettings}
            onClose={() => setShowSettings(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="fullscreen-game-root">
      <div className="fullscreen-stage">
        <GameCanvas3D
          grid={currentGrid}
          theme={currentFloorDef.theme}
          hero={game.hero}
          monsterFlags={game.flags}
          cameraYawStep={cameraYawStep}
          graphicsQuality={settings.graphicsQuality}
          heroMotion={heroMotion}
          showDamageOverlay={showDamageOverlay}
          doorAnimations={doorAnimations}
          floatingEffects={floatingEffects}
          combatFlashes={combatFlashes}
        />

        <StatusPanel
          floor={game.currentFloor}
          floorName={currentFloorDef.name}
          floorSubtitle={currentFloorDef.subtitle}
          hero={game.hero}
          steps={game.flags.steps}
          playSeconds={game.flags.playSeconds ?? 0}
          canUndo={undoStack.length > 0 && !activeBattle}
          showDamageOverlay={showDamageOverlay}
          muted={muted}
          logs={actionLogs}
        />

        {screenPopups.length > 0 && (
          <div className="screen-popup-stack" aria-live="polite">
            {screenPopups.map((p) => (
              <div key={p.id} className={`screen-popup-item kind-${p.kind}`}>
                <span className="screen-popup-diamond">◆</span>
                <span className="screen-popup-text">{p.text}</span>
              </div>
            ))}
          </div>
        )}

        {dialogue && <DialogueBox dialogue={dialogue} />}
        {activeBattle && (
          <BattleOverlay
            battle={activeBattle}
            fastMode={false}
            onComplete={handleBattleComplete}
          />
        )}
        {floorCurtain && (
          <div className={`floor-curtain phase-${floorCurtain.phase}`}>
            <div className="floor-curtain-title">{floorCurtain.title}</div>
            <div className="floor-curtain-sub">{floorCurtain.subtitle}</div>
          </div>
        )}
      </div>

      {showBestiary && (
        <BestiaryModal
          grid={currentGrid}
          hero={game.hero}
          floor={game.currentFloor}
          monsterFlags={game.flags}
          onClose={() => setShowBestiary(false)}
        />
      )}

      {activeShop && (
        <ShopModal
          shopType={activeShop}
          hero={game.hero}
          onBuy={handleShopBuy}
          onClose={() => setActiveShop(null)}
        />
      )}

      {showFlyer && (
        <FloorJumpModal
          visitedFloors={INITIAL_FLOORS.map((f) => f.floor)}
          currentFloor={game.currentFloor}
          onJump={handleJumpFloor}
          onClose={() => setShowFlyer(false)}
        />
      )}

      {showSaveLoad && (
        <SaveLoadModal
          slots={saveSlots}
          allowSave={true}
          onSave={(slot) => {
            saveToSlot(slot, game);
            setSaveSlots(listSaveSlots(5));
            sound.saveLoad();
            setToast(`已存入存档 #${slot}`);
          }}
          onLoad={(slot) => {
            const loaded = loadFromSlot(slot);
            if (loaded) {
              setHeroMotion(null);
              setActiveBattle(null);
              setGame(loaded);
              setUndoStack([]);
              setShowSaveLoad(false);
              sound.saveLoad();
              setToast(`已读取存档 #${slot}`);
            }
          }}
          onClose={() => setShowSaveLoad(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={updateSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showVictory && (
        <VictoryModal
          hero={game.hero}
          steps={game.flags.steps}
          monstersDefeated={game.flags.monstersDefeated}
          playSeconds={game.flags.playSeconds ?? 0}
          dragonAwakened={Boolean(game.flags.dragonAwakened)}
          onContinue={() => setShowVictory(false)}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}
