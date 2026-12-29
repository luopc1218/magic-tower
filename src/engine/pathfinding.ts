import { Direction, TileCell } from '../types/game';

const DIRS: Array<{ dx: number; dy: number; dir: Direction }> = [
  { dx: 0, dy: -1, dir: 'up' },
  { dx: 0, dy: 1, dir: 'down' },
  { dx: -1, dy: 0, dir: 'left' },
  { dx: 1, dy: 0, dir: 'right' },
];

function isWalkableMidCell(cell: TileCell): boolean {
  return cell.kind === 'floor';
}

/**
 * 移动端/点击寻路（BFS）：
 * - 点击相邻格：直接返回一步移动（正常触发开门/战斗/对话/拾取/上下楼）
 * - 点击远处地板/道具/楼梯/NPC/商店：沿纯空地自动寻路走过去（对 NPC/商店自动执行最后一步交互）
 * - 点击远处怪物/未开锁的门：自动走到最近相邻安全格停下，防止手滑误撞高伤怪或误耗钥匙
 */
export function findPathToTile(
  grid: TileCell[][],
  startX: number,
  startY: number,
  targetX: number,
  targetY: number
): Direction[] {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  if (targetX < 0 || targetY < 0 || targetX >= w || targetY >= h) return [];
  if (startX === targetX && startY === targetY) return [];

  const manhattan = Math.abs(targetX - startX) + Math.abs(targetY - startY);
  if (manhattan === 1) {
    const dx = targetX - startX;
    const dy = targetY - startY;
    const hit = DIRS.find((d) => d.dx === dx && d.dy === dy);
    return hit ? [hit.dir] : [];
  }

  const targetCell = grid[targetY]?.[targetX];
  if (!targetCell) return [];
  if (targetCell.kind === 'wall' || targetCell.kind === 'lava' || targetCell.kind === 'starry') {
    return [];
  }

  const stopAdjacent =
    targetCell.kind === 'monster' ||
    targetCell.kind === 'boss_part' ||
    targetCell.kind.startsWith('door_');

  const visited = new Set<string>([`${startX},${startY}`]);
  const queue: Array<{ x: number; y: number; path: Direction[] }> = [
    { x: startX, y: startY, path: [] },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const { dx, dy, dir } of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;

      if (nx === targetX && ny === targetY) {
        return stopAdjacent ? cur.path : [...cur.path, dir];
      }

      const cell = grid[ny][nx];
      if (!isWalkableMidCell(cell)) continue;
      visited.add(key);
      queue.push({ x: nx, y: ny, path: [...cur.path, dir] });
    }
  }

  return [];
}
