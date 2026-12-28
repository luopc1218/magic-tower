import json
import re

with open('/Users/luopeichun/Projects/magic-tower/swf_extracted/action_068_root_DoAction_pos1650877.txt', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. 提取 mt_line_00 ~ mt_line_26
# 在 AVM1 中 new Array(a, b, ..., k) 的 Push 顺序是逆序压栈！
# 等等：在 action_068 中 Push 0.0, 1, 20, 20, 20, 20, 13, 20, 20, 20, 20, 1, 11, 'Array'
# 第一个数是行索引 row_idx，后面 11 个数是逆序的列 [col10, col9, ..., col0]！
# 我们核对一下 mt_line_01 第 0 行：Push 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 40, 41, 40, 6, 98, 13, 11, 'Array'
# 胖老鼠 1F 第 0 行最左侧 (col 0) 是上楼梯 (13)，然后是落点 (98)，然后是黄钥匙 (6)，然后 40,41,40(绿红绿史莱姆)，然后 5 个空地 (0)！
# 所以确实是 [col10 .. col0]，反转后即为 [col0 .. col10]！

floors = {}
pattern = re.compile(
    r"Push '(mt_line_\d+)'\nGetVariable\nPush ([^\n]+), 11, 'Array'\nNewObject\nSetMember"
)

for m in pattern.finditer(text):
    fname = m.group(1)
    raw_nums = [int(float(x.strip())) for x in m.group(2).split(',')]
    row_idx = raw_nums[0]
    row_vals = list(reversed(raw_nums[1:]))
    assert len(row_vals) == 11, f'{fname} row {row_idx} len={len(row_vals)}'
    floors.setdefault(fname, {})[row_idx] = row_vals

# 整理为按行排序的 11x11 矩阵
ordered_floors = {}
used_ids = set()
for fname in sorted(floors.keys()):
    grid = [floors[fname][r] for r in range(11)]
    ordered_floors[fname] = grid
    for row in grid:
        for v in row:
            used_ids.add(v)

# 2. 提取 boss_man 怪物数组
# Push 'boss_man'\nGetVariable\nPush idx, exp, gold, def, atk, hp, 'name', 6, 'Array'\nNewObject\nSetMember
monsters = {}
m_pat = re.compile(
    r"Push 'boss_man'\nGetVariable\nPush ([^\n]+), 'Array'\nNewObject\nSetMember"
)
for m in m_pat.finditer(text):
    parts = [p.strip() for p in m.group(1).split(',')]
    idx = int(float(parts[0]))
    # 逆序压栈，最后是 count
    cnt = int(float(parts[-1]))
    vals = list(reversed(parts[1:-1]))
    parsed = [x.strip("'") if x.startswith("'") else int(float(x)) for x in vals]
    monsters[idx] = {'id': idx, 'fields': parsed}

print(f'Extracted {len(ordered_floors)} floors: {list(ordered_floors.keys())}')
print(f'Extracted {len(monsters)} monsters')
print(f'Unique tile IDs across all floors ({len(used_ids)}): {sorted(used_ids)}')

# 打印 1F 检验方向是否正确
print('\n--- 1F Preview (mt_line_01) ---')
for r in ordered_floors['mt_line_01']:
    print(' '.join(f'{v:3d}' for v in r))

print('\n--- Monsters ---')
for k in sorted(monsters.keys()):
    print(f'  {k:2d}: {monsters[k]}')

with open('/Users/luopeichun/Projects/magic-tower/swf_extracted/v112_parsed.json', 'w', encoding='utf-8') as f:
    json.dump({
        'floors': ordered_floors,
        'monsters': monsters,
        'used_ids': sorted(used_ids),
    }, f, ensure_ascii=False, indent=2)
