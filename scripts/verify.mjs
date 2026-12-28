import fs from 'node:fs';
import path from 'node:path';

const src = fs.readFileSync(
  path.resolve('/Users/luopeichun/Projects/magic-tower/src/data/floors.ts'),
  'utf8'
);

// 提取所有楼层 grid 与 spawn
const floorBlocks = [...src.matchAll(/floor:\s*(\d+),[\s\S]*?upSpawn:\s*\{\s*x:\s*(\d+),\s*y:\s*(\d+)\s*\},[\s\S]*?downSpawn:\s*\{\s*x:\s*(\d+),\s*y:\s*(\d+)\s*\},[\s\S]*?parseGrid\(\[([\s\S]*?)\]\)/g)];

const stats = {
  keys: { yellow: 1, blue: 1, red: 1 }, // 0F 仙子初始赠送 1/1/1
  doors: { yellow: 0, blue: 0, red: 0 },
  gems: { red: 0, blue: 0 },
  potions: { red: 0, blue: 0 },
};

let hasError = false;

for (const m of floorBlocks) {
  const floor = Number(m[1]);
  const upSpawn = { x: Number(m[2]), y: Number(m[3]) };
  const downSpawn = { x: Number(m[4]), y: Number(m[5]) };
  const rows = [...m[6].matchAll(/'([^']+)'/g)].map((r) => r[1]);

  if (rows.length !== 11 || rows.some((r) => r.length !== 11)) {
    console.error(`[ERROR] ${floor}F 网格尺寸异常!`);
    hasError = true;
    continue;
  }

  const blocked = new Set(['#', '~', '*', '[', ']']);
  const upChar = rows[upSpawn.y][upSpawn.x];
  const downChar = rows[downSpawn.y][downSpawn.x];

  if (blocked.has(upChar)) {
    console.error(`[ERROR] ${floor}F upSpawn (${upSpawn.x},${upSpawn.y}) 落在不可通行格 "${upChar}"!`);
    hasError = true;
  }
  if (blocked.has(downChar)) {
    console.error(`[ERROR] ${floor}F downSpawn (${downSpawn.x},${downSpawn.y}) 落在不可通行格 "${downChar}"!`);
    hasError = true;
  }

  // BFS 连通性检查（忽略门/怪物/暗墙，看是否存在完全被实心墙封死的物品/NPC/楼梯）
  const visited = Array.from({ length: 11 }, () => Array(11).fill(false));
  const q = [upSpawn];
  visited[upSpawn.y][upSpawn.x] = true;

  while (q.length) {
    const { x, y } = q.shift();
    for (const [dx, dy] of [[0,1],[0,-1],[1,0],[-1,0]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= 11 || ny < 0 || ny >= 11) continue;
      if (visited[ny][nx]) continue;
      const ch = rows[ny][nx];
      if (blocked.has(ch)) continue;
      visited[ny][nx] = true;
      q.push({ x: nx, y: ny });
    }
  }

  for (let y = 0; y < 11; y++) {
    for (let x = 0; x < 11; x++) {
      const ch = rows[y][x];
      if (!blocked.has(ch) && !visited[y][x]) {
        console.error(`[ERROR] ${floor}F (${x},${y}) 符号 "${ch}" 处于孤立区域，永远无法到达!`);
        hasError = true;
      }
      if (ch === 'y') stats.keys.yellow++;
      if (ch === 'b') stats.keys.blue++;
      if (ch === 'r') stats.keys.red++;
      if (ch === 'k') { stats.keys.yellow++; stats.keys.blue++; stats.keys.red++; }
      if (ch === 'Y') stats.doors.yellow++;
      if (ch === 'B') stats.doors.blue++;
      if (ch === 'R') stats.doors.red++;
      if (ch === 'g') stats.gems.red++;
      if (ch === 'd') stats.gems.blue++;
      if (ch === 'p') stats.potions.red++;
      if (ch === 'P') stats.potions.blue++;
    }
  }
}

console.log(`已检验楼层数: ${floorBlocks.length}`);
console.log('钥匙供给（含0F仙子）:', stats.keys);
console.log('各色门总数:', stats.doors);
console.log('宝石总数（红/蓝）:', stats.gems);
console.log('血瓶总数（红/蓝）:', stats.potions);

if (hasError) {
  process.exit(1);
}
console.log('✅ 所有楼层连通性与落点校验通过！');
