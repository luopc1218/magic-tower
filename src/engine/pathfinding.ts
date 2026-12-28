import { TileCell } from '../types/game';

export interface Point {
  x: number;
  y: number;
}

const DIRS: Point[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

export function isPassableForWalk(cell: TileCell): boolean {
  return cell.kind === 'floor' || cell.kind === 'stairs_up' || cell.kind === 'stairs_down';
}

export function isInteractable(cell: TileCell): boolean {
  return (
    cell.kind === 'monster' ||
    cell.kind === 'item' ||
    cell.kind === 'npc' ||
    cell.kind === 'door_yellow' ||
    cell.kind === 'door_blue' ||
    cell.kind === 'door_red' ||
    cell.kind === 'door_iron' ||
    cell.kind === 'shop_center' ||
    cell.kind === 'fake_wall'
  );
}

/**
 * BFS 自动寻路（增强版）：
 * - 点击任意可达的地板、道具、怪物、门、NPC、楼梯、暗墙、商店均可精准寻路
 * - 中间点只经过纯 floor，绝不误触发途中怪物、道具或楼梯
 * - 若点击的是相邻格（哪怕是暗墙/门/怪），直接返回单步路径立即触发交互
 */
export function findPath(
  grid: TileCell[][],
  start: Point,
  target: Point
): Point[] | null {
  const height = grid.length;
  const width = grid[0].length;
  if (target.x < 0 || target.x >= width || target.y < 0 || target.y >= height) {
    return null;
  }
  if (start.x === target.x && start.y === target.y) return [];

  const targetCell = grid[target.y][target.x];
  const canEndOnTarget = isPassableForWalk(targetCell) || isInteractable(targetCell);
  if (!canEndOnTarget) return null;

  // 如果就在相邻 1 格，直接走过去交互
  if (Math.abs(start.x - target.x) + Math.abs(start.y - target.y) === 1) {
    return [{ x: target.x, y: target.y }];
  }

  const visited = new Set<string>();
  const parent = new Map<string, Point>();
  const queue: Point[] = [start];
  visited.add(`${start.x},${start.y}`);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const d of DIRS) {
      const nx = curr.x + d.x;
      const ny = curr.y + d.y;
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;

      const isTarget = nx === target.x && ny === target.y;
      const cell = grid[ny][nx];

      if (!isTarget && cell.kind !== 'floor') continue;

      visited.add(key);
      parent.set(key, curr);

      if (isTarget) {
        const path: Point[] = [];
        let p: Point | undefined = { x: nx, y: ny };
        while (p && !(p.x === start.x && p.y === start.y)) {
          path.push(p);
          p = parent.get(`${p.x},${p.y}`);
        }
        return path.reverse();
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}
