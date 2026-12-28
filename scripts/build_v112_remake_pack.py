"""
胖老鼠《魔塔 V1.12》全新统一 HD-2D 像素重制包裁切与像素化管线（v4）
- 7 张全套同画风原版重设计 HD-2D 精灵表（勇者行走 4x4、勇者战斗 2x2、NPC/祭坛 4x2、
  低中阶魔物 4x4、高阶魔物与魔王 4x4、3x3 巨型血影/魔龙 2x1、全套道具 4x4 + 4x2）
- 精准品红抠图 + 边缘去紫边 + 勇者全局统一比例基线对齐 + Octopath HD-2D 锐利像素网格化
- 清理旧版 _f1.png，彻底杜绝两种风格闪烁
"""
from __future__ import annotations

import glob
import os
import shutil
import numpy as np
from PIL import Image

ARTIFACT_DIR = "/Users/luopeichun/.gemini/antigravity/brain/b0cf7bd0-5e73-4392-8464-184e7427e6eb"
ROOT = "/Users/luopeichun/Projects/magic-tower"
RAW_DIR = os.path.join(ROOT, "raw_assets", "remake_v4")
OUT_DIR = os.path.join(ROOT, "public", "sprites")
os.makedirs(RAW_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)

SHEETS = {
    "hero_walk": "v112_remake_hero_walk_v2_1798420118714.jpg",
    "hero_combat": "v112_remake_hero_combat_1798420205075.jpg",
    "npcs_altar": "v112_remake_npcs_altar_1798420244741.jpg",
    "monsters_low": "v112_remake_monsters_low_1798420289056.jpg",
    "monsters_high": "v112_remake_monsters_high_1798420346286.jpg",
    "giant_bosses": "v112_remake_giant_bosses_1798420437894.jpg",
    "items_a": "v112_remake_items_a_1798420506575.jpg",
    "items_b": "v112_remake_items_b_1798420557788.jpg",
}


def copy_sheets() -> dict[str, str]:
    paths: dict[str, str] = {}
    for k, fname in SHEETS.items():
        src = os.path.join(ARTIFACT_DIR, fname)
        dst = os.path.join(RAW_DIR, f"{k}.jpg")
        shutil.copy2(src, dst)
        paths[k] = dst
    return paths


def key_magenta(im: Image.Image) -> Image.Image:
    """
    外边界泛洪品红（#FF00FF）精准抠图 + 仅对相邻外缘去紫边：
    绝不误伤精灵内部的紫色翅膀（如小蝙蝠/大蝙蝠）、粉红衣裙或紫水晶！
    """
    from collections import deque

    arr = np.array(im.convert("RGBA"), dtype=np.int16)
    h, w = arr.shape[:2]
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # 严格的亮品红背景判定（绝不包含暗紫/蓝紫蝙蝠翅膀）
    magenta_score = np.minimum(r, b) - g
    is_bg_cand = (magenta_score > 85) & (r > 165) & (b > 165) & (g < 120)

    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg_cand[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg_cand[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_cand[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    # 也清理完全封闭在角色手臂/腿间的大块纯亮品红空隙（如双腿间背景）
    inner_pure = (magenta_score > 140) & (r > 215) & (b > 215) & (g < 65) & (~visited)
    visited |= inner_pure

    # 仅对紧贴透明背景 1px 的边缘过渡品红噪点做去紫边
    pad = np.pad(visited, 1, mode="constant", constant_values=True)
    adj_bg = pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]
    fringe = adj_bg & (~visited) & (magenta_score > 50) & (r > 140) & (b > 140) & (g < 130)
    visited |= fringe

    out = arr.astype(np.uint8)
    out[visited, 3] = 0

    # 对最外 1px 轮廓的轻微品红溢色去色
    pad2 = np.pad(visited, 1, mode="constant", constant_values=True)
    adj_bg2 = pad2[:-2, 1:-1] | pad2[2:, 1:-1] | pad2[1:-1, :-2] | pad2[1:-1, 2:]
    soft_spill = adj_bg2 & (~visited) & (magenta_score > 25) & (g < 120) & (r > 110) & (b > 110)
    if np.any(soft_spill):
        pull = np.clip((magenta_score[soft_spill] - 25) * 1.1, 0, 70).astype(np.int16)
        out[soft_spill, 0] = np.clip(r[soft_spill] - pull, 0, 255).astype(np.uint8)
        out[soft_spill, 2] = np.clip(b[soft_spill] - pull, 0, 255).astype(np.uint8)

    return Image.fromarray(out, mode="RGBA")


def pixelize_hd2d(im: Image.Image, pixel_w: int, pixel_h: int, out_w: int, out_h: int, max_colors: int = 40) -> Image.Image:
    """将抠好图的精灵收敛到锐利 HD-2D 像素网格（硬透明通道 + 适量色板量化 + NEAREST 放大）。"""
    small = im.resize((pixel_w, pixel_h), Image.Resampling.BILINEAR)
    arr = np.array(small, dtype=np.uint8)
    alpha_mask = arr[:, :, 3] >= 120

    # 量化 RGB 色彩以获得纯正 16/32-bit Octopath 像素色块感
    rgb = Image.fromarray(arr[:, :, :3], mode="RGB")
    q_rgb = rgb.quantize(colors=max_colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    q_arr = np.array(q_rgb, dtype=np.uint8)

    out = np.zeros((pixel_h, pixel_w, 4), dtype=np.uint8)
    out[alpha_mask, :3] = q_arr[alpha_mask]
    out[alpha_mask, 3] = 255

    # 为透明外缘补充 1px 极细深色像素轮廓，防止浅色精灵边缘发虚
    pad = np.pad(alpha_mask, 1, mode="constant", constant_values=False)
    dilated = pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]
    edge = dilated & (~alpha_mask)
    # 仅给非纯深边补轻微轮廓（原图本身已有深色像素描边，这里保持极干净不做多余加粗）
    _ = edge

    return Image.fromarray(out, mode="RGBA").resize((out_w, out_h), Image.Resampling.NEAREST)


def slice_grid(
    sheet_path: str,
    cols: int,
    rows: int,
    names: list[str],
    pixel_size: tuple[int, int] = (40, 40),
    out_size: tuple[int, int] = (80, 80),
    pad_frac: float = 0.06,
    uniform_scale: bool = False,
    align_bottom: bool = True,
    max_colors: int = 40,
) -> None:
    im = Image.open(sheet_path).convert("RGBA")
    w, h = im.size
    cw, ch = w / cols, h / rows
    pw, ph = pixel_size
    ow, oh = out_size

    cells: list[tuple[str, Image.Image, tuple[int, int, int, int] | None]] = []
    max_bw, max_bh = 1, 1

    for idx, name in enumerate(names):
        if not name:
            continue
        r, c = divmod(idx, cols)
        x0 = int(round(c * cw))
        y0 = int(round(r * ch))
        x1 = int(round((c + 1) * cw))
        y1 = int(round((r + 1) * ch))
        cell = key_magenta(im.crop((x0, y0, x1, y1)))
        bbox = cell.getbbox()
        if bbox:
            max_bw = max(max_bw, bbox[2] - bbox[0])
            max_bh = max(max_bh, bbox[3] - bbox[1])
        cells.append((name, cell, bbox))

    inner_w = pw * (1.0 - pad_frac * 2)
    inner_h = ph * (1.0 - pad_frac * 2)
    global_scale = min(inner_w / max_bw, inner_h / max_bh)

    for name, cell, bbox in cells:
        if not bbox:
            continue
        cropped = cell.crop(bbox)
        bw, bh = cropped.size
        scale = global_scale if uniform_scale else min(inner_w / bw, inner_h / bh)
        nw = max(1, int(round(bw * scale)))
        nh = max(1, int(round(bh * scale)))
        resized = cropped.resize((nw, nh), Image.Resampling.BILINEAR)

        canvas = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
        ox = (pw - nw) // 2
        if align_bottom:
            oy = ph - int(round(ph * pad_frac)) - nh
        else:
            oy = (ph - nh) // 2
        oy = max(0, min(ph - nh, oy))
        canvas.alpha_composite(resized, (ox, oy))

        final_im = pixelize_hd2d(canvas, pw, ph, ow, oh, max_colors=max_colors)
        final_im.save(os.path.join(OUT_DIR, f"{name}.png"))


def main() -> None:
    paths = copy_sheets()

    # 清理旧版 _f1.png（彻底杜绝与原版 32x32 混播闪烁）
    removed = 0
    for old_f1 in glob.glob(os.path.join(OUT_DIR, "*_f1.png")):
        os.remove(old_f1)
        removed += 1
    print(f"✓ Removed {removed} old _f1.png files")

    # 1. 勇者 4x4 行走帧（全局统一比例 + 脚底基线对齐，头身比 100% 锁定）
    hero_walk_names = [
        "hero_down_0", "hero_down_1", "hero_down_2", "hero_down_3",
        "hero_left_0", "hero_left_1", "hero_left_2", "hero_left_3",
        "hero_right_0", "hero_right_1", "hero_right_2", "hero_right_3",
        "hero_up_0", "hero_up_1", "hero_up_2", "hero_up_3",
    ]
    slice_grid(
        paths["hero_walk"], 4, 4, hero_walk_names,
        pixel_size=(40, 40), out_size=(80, 80), pad_frac=0.04,
        uniform_scale=True, align_bottom=True, max_colors=36,
    )
    shutil.copy2(os.path.join(OUT_DIR, "hero_down_0.png"), os.path.join(OUT_DIR, "hero.png"))
    print("✓ Sliced Hero 4x4 walk frames (uniform scale)")

    # 2. 勇者 2x2 战斗帧（全局统一比例 + 脚底基线对齐）
    slice_grid(
        paths["hero_combat"], 2, 2,
        ["hero_combat_windup", "hero_combat_smear", "hero_combat_follow", "hero_combat_guard"],
        pixel_size=(64, 64), out_size=(128, 128), pad_frac=0.04,
        uniform_scale=True, align_bottom=True, max_colors=42,
    )
    print("✓ Sliced Hero 2x2 combat frames (uniform scale)")

    # 3. 5 位 NPC + 贪婪祭坛 + 十字架 + 风之罗盘
    slice_grid(
        paths["npcs_altar"], 4, 2,
        ["npc_fairy", "npc_elder", "npc_merchant", "npc_thief", "npc_princess", "", "i_cross", "i_flyer"],
        pixel_size=(40, 40), out_size=(80, 80), pad_frac=0.05,
        uniform_scale=False, align_bottom=True, max_colors=40,
    )
    # 贪婪祭坛单独按宽幅裁切，让 3 格宽神像气势十足
    slice_grid(
        paths["npcs_altar"], 4, 2,
        ["", "", "", "", "", "shop_altar", "", ""],
        pixel_size=(72, 48), out_size=(144, 96), pad_frac=0.03,
        uniform_scale=False, align_bottom=True, max_colors=40,
    )
    print("✓ Sliced 5 NPCs + Greed God Altar + Cross + Wind Compass")

    # 4. 前 16 种低中阶魔物
    slice_grid(
        paths["monsters_low"], 4, 4,
        [
            "m_green_slime", "m_red_slime", "m_black_slime", "m_king_slime",
            "m_small_bat", "m_big_bat", "m_red_bat", "m_skeleton",
            "m_skeleton_soldier", "m_skeleton_captain", "m_orc", "m_orc_warrior",
            "m_stone_golem", "m_junior_guard", "m_senior_guard", "m_junior_mage",
        ],
        pixel_size=(40, 40), out_size=(80, 80), pad_frac=0.05,
        uniform_scale=False, align_bottom=True, max_colors=40,
    )
    print("✓ Sliced 16 low/mid V1.12 monsters")

    # 5. 后 15 种高阶魔物与魔王 + 圣光徽
    slice_grid(
        paths["monsters_high"], 4, 4,
        [
            "m_hemp_mage", "m_red_mage", "m_senior_mage", "m_spirit_mage",
            "m_gold_guard", "m_gold_captain", "m_white_samurai", "m_spirit_warrior",
            "m_dual_swordsman", "m_nether_guard", "m_nether_warrior", "m_nether_captain",
            "m_shadow_warrior", "m_red_demon_lord", "m_nether_lord", "i_book",
        ],
        pixel_size=(40, 40), out_size=(80, 80), pad_frac=0.05,
        uniform_scale=False, align_bottom=True, max_colors=42,
    )
    print("✓ Sliced 15 high-tier monsters & lords + Holy Book")

    # 6. 3x3 巨型最终 Boss（血影 & 魔龙）高精 96x96 -> 192x192
    slice_grid(
        paths["giant_bosses"], 2, 1,
        ["m_blood_shadow", "m_magic_dragon"],
        pixel_size=(96, 96), out_size=(192, 192), pad_frac=0.03,
        uniform_scale=False, align_bottom=True, max_colors=48,
    )
    print("✓ Sliced 3x3 Giant Bosses (Blood Shadow & Magic Dragon)")

    # 7. 全套道具（16 + 8）
    slice_grid(
        paths["items_a"], 4, 4,
        [
            "i_key_yellow", "i_key_blue", "i_key_red", "i_key_bundle",
            "i_gem_red", "i_gem_blue", "i_potion_red", "i_potion_blue",
            "i_sword_iron", "i_sword_holy", "i_sword_star", "i_shield_iron",
            "i_shield_gold", "i_shield_radiant", "i_holy_water", "i_pickaxe",
        ],
        pixel_size=(32, 32), out_size=(64, 64), pad_frac=0.06,
        uniform_scale=False, align_bottom=False, max_colors=36,
    )
    # 钢剑/钢盾由铁剑/铁盾的精炼色或直接复用，同时 items_b 提供全部其余 8 件独特道具
    shutil.copy2(os.path.join(OUT_DIR, "i_sword_iron.png"), os.path.join(OUT_DIR, "i_sword_steel.png"))
    shutil.copy2(os.path.join(OUT_DIR, "i_shield_iron.png"), os.path.join(OUT_DIR, "i_shield_steel.png"))

    slice_grid(
        paths["items_b"], 4, 2,
        [
            "i_lucky_coin", "i_feather", "i_big_feather", "i_sword_azure",
            "i_wand_ice", "i_wand_fire", "i_wand_heart", "i_shield_star",
        ],
        pixel_size=(32, 32), out_size=(64, 64), pad_frac=0.06,
        uniform_scale=False, align_bottom=False, max_colors=36,
    )
    print("✓ Sliced all 29 V1.12 HD-2D item icons")


if __name__ == "__main__":
    main()
