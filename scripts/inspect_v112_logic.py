import glob
import re

with open('/Users/luopeichun/Projects/magic-tower/swf_extracted/action_069_root_DoAction_pos1681643.txt', 'r', encoding='utf-8') as f:
    lines = f.read().splitlines()

print('=== Tile ID switch cases in action_069 ===')
for i, line in enumerate(lines):
    if line == 'Equals2' and i >= 2:
        prev = lines[i-1]
        m = re.match(r"Push (\d+(?:\.\d+)?)$", prev)
        if m:
            tid = int(float(m.group(1)))
            if tid in (0, 1) and 'mt_line' not in lines[max(0, i-6):i]:
                pass
            # 查看后面 40 行找关键行为
            snippet = lines[i+1:i+50]
            clues = []
            for s in snippet:
                if any(k in s for k in ('得到', 'mt_say', 'mtsay', 'mt_buy', 'list_flag', 'jump_flag', 'big_clean', 'my_love', 'mt_other_list', 'boss_man', 'Open_room', 'Now_yellow', 'Now_blue', 'Now_red', 'Now_hp', 'Now_gong', 'Now_fang', 'Now_money', 'Now_life', 'mt_line_')):
                    if s not in clues:
                        clues.append(s)
            if clues and tid >= 2:
                print(f'L{i+1:4d} ID={tid:3d} -> ' + ' ; '.join(clues[:5]))

print('\n=== Scanning all action files for Chinese strings (dialogues & shops) ===')
for path in sorted(glob.glob('/Users/luopeichun/Projects/magic-tower/swf_extracted/action_*.txt')):
    with open(path, 'r', encoding='utf-8') as f:
        first = f.readline()
    zh = re.findall(r"'([^']*[\u4e00-\u9fff][^']*)'", first)
    if zh and 'action_068' not in path and 'action_069' not in path and 'action_072' not in path:
        print(f'\n[{path.split("/")[-1]}] ({len(zh)} strings):')
        for s in zh[:15]:
            print('  ', s)
