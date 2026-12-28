import os
from collections import deque
from PIL import Image

RAW_DIR = '/Users/luopeichun/Projects/magic-tower/raw_assets'
OUT_DIR = '/Users/luopeichun/Projects/magic-tower/public/sprites'
os.makedirs(OUT_DIR, exist_ok=True)

TARGET_SIZE = 64

def is_magenta_like(r, g, b, tol=70):
    # 检测品红/洋红背景色（高 R、低 G、高 B）
    return (r > 155 and b > 140 and g < 125 and abs(r - b) < 95) or (
        abs(r - 255) < tol and g < tol and abs(b - 255) < tol
    )

def remove_background_floodfill(img: Image.Image) -> Image.Image:
    """从四条边缘进行容差洪水填充去背，绝不误删精灵内部颜色，并清理边缘品红紫边"""
    rgba = img.convert('RGBA')
    w, h = rgba.size
    px = rgba.load()

    # 采样四个角颜色作为辅助背景参考
    corners = [px[0, 0][:3], px[w - 1, 0][:3], px[0, h - 1][:3], px[w - 1, h - 1][:3]]
    bg_r = sum(c[0] for c in corners) // 4
    bg_g = sum(c[1] for c in corners) // 4
    bg_b = sum(c[2] for c in corners) // 4

    def is_bg(r, g, b):
        if is_magenta_like(r, g, b):
            return True
        dist = abs(r - bg_r) + abs(g - bg_g) + abs(b - bg_b)
        return dist < 110

    visited = [[False] * w for _ in range(h)]
    q = deque()

    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_bg(r, g, b) and not visited[y][x]:
                visited[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            r, g, b, _ = px[x, y]
            if is_bg(r, g, b) and not visited[y][x]:
                visited[y][x] = True
                q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                r, g, b, _ = px[nx, ny]
                if is_bg(r, g, b):
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # 全局清理封闭空洞内的纯正亮品红背景 + 清理紧邻透明像素的紫边
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if r > 185 and b > 175 and g < 85 and abs(r - b) < 70:
                px[x, y] = (0, 0, 0, 0)
                continue
            touches_transparent = False
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                    touches_transparent = True
                    break
            if touches_transparent and (r > 130 and b > 120 and g < 110):
                px[x, y] = (0, 0, 0, 0)

    return rgba

def slice_sheet(
    base_name: str,
    cols: int,
    rows: int,
    names: list[str],
    fill_tile=False,
    padding=3,
    target_size=TARGET_SIZE,
    uniform_scale=False,
):
    path = None
    for ext in ('.png', '.jpg', '.jpeg', '.webp'):
        candidate = os.path.join(RAW_DIR, base_name + ext)
        if os.path.exists(candidate):
            path = candidate
            break
    if not path:
        print(f'[SKIP] Missing {base_name}.*')
        return

    sheet = Image.open(path).convert('RGBA')
    sw, sh = sheet.size
    cw = sw / cols
    ch = sh / rows

    # 预先去背并收集所有格子的 bbox，用于 uniform_scale 模式保持角色头身比 100% 统一！
    cells = []
    max_h = 1
    max_w = 1
    for idx, name in enumerate(names):
        if not name:
            cells.append((name, None, None))
            continue
        r = idx // cols
        c = idx % cols
        x0 = int(round(c * cw))
        y0 = int(round(r * ch))
        x1 = int(round((c + 1) * cw))
        y1 = int(round((r + 1) * ch))
        cleaned = remove_background_floodfill(sheet.crop((x0, y0, x1, y1)))
        bbox = cleaned.getbbox()
        if bbox:
            max_w = max(max_w, bbox[2] - bbox[0])
            max_h = max(max_h, bbox[3] - bbox[1])
        cells.append((name, cleaned, bbox))

    global_scale = min((target_size - padding * 2) / max_w, (target_size - padding * 2) / max_h)

    for name, cleaned, bbox in cells:
        if not name or cleaned is None or not bbox:
            if name:
                print(f'[WARN] Empty sprite: {name}')
            continue

        cropped = cleaned.crop(bbox)
        out = Image.new('RGBA', (target_size, target_size), (0, 0, 0, 0))

        if fill_tile and name in ('tile_wall', 'tile_floor', 'tile_lava', 'tile_starry', 'door_yellow', 'door_blue', 'door_red', 'door_iron', 'stairs_up', 'stairs_down'):
            resized = cropped.resize((target_size, target_size), Image.Resampling.LANCZOS)
            out.paste(resized, (0, 0))
        else:
            if uniform_scale:
                scale = global_scale
            else:
                max_dim = target_size - padding * 2
                scale = min(max_dim / cropped.width, max_dim / cropped.height)
            nw = max(1, int(round(cropped.width * scale)))
            nh = max(1, int(round(cropped.height * scale)))
            resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
            ox = (target_size - nw) // 2
            # 统一脚底基线对齐，杜绝帧间上下抖动与头身缩放跳变！
            oy = (target_size - padding - nh) if uniform_scale else (target_size - nh) // 2
            out.paste(resized, (ox, oy), resized)

        out_path = os.path.join(OUT_DIR, f'{name}.png')
        out.save(out_path)
        print(f'[OK] {name}.png ({cropped.width}x{cropped.height} -> {nw if not fill_tile else target_size}x{nh if not fill_tile else target_size} in {target_size}x{target_size})')

def main():
    slice_sheet(
        'monsters_sheet',
        4,
        3,
        [
            'm_green_slime', 'm_red_slime', 'm_black_slime', 'm_small_bat',
            'm_skeleton', 'm_skeleton_soldier', 'm_junior_mage', 'm_big_bat',
            'm_orc', 'm_stone_golem', 'm_junior_guard', 'm_skeleton_captain',
        ],
    )
    slice_sheet(
        'chars_sheet',
        4,
        2,
        [
            'hero', 'npc_fairy', 'npc_elder', 'npc_merchant',
            'npc_thief', 'shop_altar', 'stairs_up', 'stairs_down',
        ],
    )
    slice_sheet(
        'items_sheet',
        4,
        4,
        [
            'i_key_yellow', 'i_key_blue', 'i_key_red', 'i_key_bundle',
            'i_gem_red', 'i_gem_blue', 'i_potion_red', 'i_potion_blue',
            'i_sword_iron', 'i_shield_iron', 'i_sword_steel', 'i_shield_steel',
            'i_book', 'i_flyer', 'i_lucky_coin', 'i_pickaxe',
        ],
        padding=6,
    )
    slice_sheet(
        'bosses_sheet',
        4,
        3,
        [
            'm_red_bat', 'm_white_samurai', 'm_gold_guard', 'm_red_mage',
            'm_dual_swordsman', 'm_nether_warrior', 'm_gold_captain', 'm_shadow_warrior',
            'm_red_demon_lord', 'm_nether_lord', 'm_blood_shadow', 'm_magic_dragon',
        ],
    )
    slice_sheet(
        'hero_walk_sheet',
        4,
        4,
        [
            'hero_down_0', 'hero_down_1', 'hero_down_2', 'hero_down_3',
            'hero_left_0', 'hero_left_1', 'hero_left_2', 'hero_left_3',
            'hero_right_0', 'hero_right_1', 'hero_right_2', 'hero_right_3',
            'hero_up_0', 'hero_up_1', 'hero_up_2', 'hero_up_3',
        ],
        padding=2,
        uniform_scale=True,
    )
    slice_sheet(
        'hero_combat_sheet',
        2,
        2,
        [
            'hero_combat_windup',
            'hero_combat_smear',
            'hero_combat_follow',
            'hero_combat_guard',
        ],
        padding=4,
        target_size=128,
        uniform_scale=True,
    )
    slice_sheet(
        'tiles_sheet',
        4,
        2,
        [
            'tile_wall', 'tile_floor', 'door_yellow', 'door_blue',
            'door_red', 'door_iron', 'tile_lava', 'tile_starry',
        ],
        fill_tile=True,
        padding=1,
    )
    slice_sheet(
        'v112_tiles_sheet',
        4,
        2,
        [
            'tile_wall', 'tile_floor', 'door_yellow', 'door_blue',
            'door_red', 'door_iron', 'stairs_up', 'stairs_down',
        ],
        fill_tile=True,
        padding=1,
    )
    slice_sheet(
        'v112_npcs_sheet',
        4,
        2,
        [
            'hero', 'npc_fairy', 'npc_elder', 'npc_merchant',
            'npc_thief', 'npc_princess', 'shop_altar', 'i_cross',
        ],
        padding=2,
    )

if __name__ == '__main__':
    main()
