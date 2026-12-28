"""
胖老鼠《魔塔 V1.12》原版贴图精细化 HD-2D 像素重制管线（v3 · Scale2x 像素精细化）
- 100% 基于魔塔V1.12.swf 提取的无损原版 32x32 贴图精细化，不重头设计人设
- 采用专为像素画设计的 Scale2x (EPX) 边缘自适应 2 倍精细化算法（32x32 -> 64x64），
  将原版生硬斜线锯齿转化为圆润锐利的 64x64 高精像素曲线，绝不模糊、100% 保留原版五官与配色
- 叠加 Octopath HD-2D 立体受光（顶部暖光、底部冷影、左上高光、右下暗面与 1px 深靛轮廓线）
- 基于原版右向勇者（bmp_479/481/483）+ 原版宝剑（bmp_136）+ 原版盾牌（bmp_121）合成 4 帧同人设战斗动作
"""
from __future__ import annotations

import os
from collections import deque
import numpy as np
from PIL import Image, ImageEnhance

ROOT = "/Users/luopeichun/Projects/magic-tower"
BMP_DIR = os.path.join(ROOT, "swf_extracted", "bitmaps")
OUT_DIR = os.path.join(ROOT, "public", "sprites")
os.makedirs(OUT_DIR, exist_ok=True)

BG_221 = np.array(
    Image.open(os.path.join(BMP_DIR, "bmp_221_32x32.png")).convert("RGBA"),
    dtype=np.int16,
)


def load_bmp(bid: int) -> np.ndarray:
    path = os.path.join(BMP_DIR, f"bmp_{bid:03d}_32x32.png")
    return np.array(Image.open(path).convert("RGBA"), dtype=np.uint8)


def key_out_floor_221(arr: np.ndarray, tol: int = 8) -> np.ndarray:
    """用原版地板 bmp_221 从外边界泛洪扣图，同时清理封闭背景空隙，绝不挖穿暗色披风/铠甲。"""
    out = arr.copy()
    h, w = out.shape[:2]
    diff = np.abs(out[:, :, :3].astype(np.int16) - BG_221[:h, :w, :3]).max(axis=2)
    is_bg = diff <= tol

    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    exact_bg = (diff <= 1) & (~visited)
    seen = np.zeros((h, w), dtype=bool)
    for y in range(h):
        for x in range(w):
            if exact_bg[y, x] and not seen[y, x]:
                comp: list[tuple[int, int]] = []
                cq: deque[tuple[int, int]] = deque([(y, x)])
                seen[y, x] = True
                while cq:
                    cy, cx = cq.popleft()
                    comp.append((cy, cx))
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and exact_bg[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            cq.append((ny, nx))
                if len(comp) >= 4:
                    for cy, cx in comp:
                        visited[cy, cx] = True

    out[:, :, 3] = np.where(visited, 0, 255).astype(np.uint8)
    return out


def key_out_white_exterior(arr: np.ndarray, thresh: int = 244) -> np.ndarray:
    """从四条边缘向外泛洪去除勇者原图的纯白背景，100% 保留角色内部白色盔甲高光与袖子。"""
    out = arr.copy()
    h, w = out.shape[:2]
    is_white = (
        (out[:, :, 0] >= thresh)
        & (out[:, :, 1] >= thresh)
        & (out[:, :, 2] >= thresh)
    )
    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_white[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_white[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_white[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))
    out[:, :, 3] = np.where(visited, 0, 255).astype(np.uint8)
    return out


def scale2x_rgba(arr: np.ndarray) -> np.ndarray:
    """
    经典 EPX / Scale2x 像素画边缘自适应精细化（向量化实现）：
    将 32x32 像素图精准细化为 64x64 锐利像素画，消除斜线阶梯锯齿的同时 100% 保持原版像素质感与配色。
    """
    h, w = arr.shape[:2]
    # 透明像素统一清零 RGB，避免透明边颜色干扰相等判断
    clean = arr.copy()
    clean[clean[:, :, 3] < 128] = 0

    pad = np.pad(clean, ((1, 1), (1, 1), (0, 0)), mode="edge")
    # 对透明边界用 0 填充
    pad[0, :, :] = 0
    pad[-1, :, :] = 0
    pad[:, 0, :] = 0
    pad[:, -1, :] = 0

    P = pad[1:-1, 1:-1]
    A = pad[:-2, 1:-1]   # top
    B = pad[1:-1, 2:]    # right
    C = pad[1:-1, :-2]   # left
    D = pad[2:, 1:-1]    # bottom

    def eq(x: np.ndarray, y: np.ndarray) -> np.ndarray:
        return np.all(x == y, axis=2)

    eq_CA = eq(C, A)
    eq_CD = eq(C, D)
    eq_AB = eq(A, B)
    eq_BD = eq(B, D)

    # EPX 核心判定：仅当相邻两方向相同且不形成三向交叉时进行平滑拐角
    cond1 = eq_CA & (~eq_CD) & (~eq_AB)
    cond2 = eq_AB & (~eq_CA) & (~eq_BD)
    cond3 = eq_CD & (~eq_BD) & (~eq_CA)
    cond4 = eq_BD & (~eq_AB) & (~eq_CD)

    out = np.empty((h * 2, w * 2, 4), dtype=np.uint8)
    out[0::2, 0::2] = np.where(cond1[:, :, None], C, P)
    out[0::2, 1::2] = np.where(cond2[:, :, None], B, P)
    out[1::2, 0::2] = np.where(cond3[:, :, None], C, P)
    out[1::2, 1::2] = np.where(cond4[:, :, None], D, P)
    return out


def hd2d_refine(
    rgba_arr: np.ndarray,
    use_scale2x: bool = True,
    outline: bool = True,
    sat: float = 1.20,
    contrast: float = 1.12,
) -> Image.Image:
    """
    原版像素精细化 HD-2D 着色管线：
    1. Scale2x 边缘自适应精细化（32x32 -> 64x64 锐利圆润像素）
    2. 鲜明 JRPG 色域增强（保留原版配色，告别发灰发白）
    3. 柔和顶光-底影体积感 + 1px 左上暖光/右下暗面边缘受光
    4. 1px 深靛紫黑像素描边，确保在 HD-2D 场景上立体清晰
    """
    up_arr = scale2x_rgba(rgba_arr) if use_scale2x else np.array(
        Image.fromarray(rgba_arr, mode="RGBA").resize(
            (rgba_arr.shape[1] * 2, rgba_arr.shape[0] * 2), Image.Resampling.NEAREST
        ),
        dtype=np.uint8,
    )

    im = Image.fromarray(up_arr, mode="RGBA")
    r, g, b, a = im.split()
    rgb = Image.merge("RGB", (r, g, b))
    rgb = ImageEnhance.Color(rgb).enhance(sat)
    rgb = ImageEnhance.Contrast(rgb).enhance(contrast)
    im = Image.merge("RGBA", (*rgb.split(), a))

    arr = np.array(im, dtype=np.float32)
    h, w = arr.shape[:2]
    alpha = arr[:, :, 3] > 128

    # 柔和顶光-底影体积渐变（上亮 +5%，下暗 -6%）
    ys = np.linspace(1.05, 0.93, h, dtype=np.float32)[:, None]
    arr[alpha, 0] = np.clip(arr[alpha, 0] * (ys * np.ones((1, w)))[alpha], 0, 255)
    arr[alpha, 1] = np.clip(arr[alpha, 1] * (ys * np.ones((1, w)))[alpha], 0, 255)
    arr[alpha, 2] = np.clip(arr[alpha, 2] * (ys * np.ones((1, w)))[alpha] * 1.01, 0, 255)

    # 1px 左上暖色火把高光 + 右下冷色阴影边缘
    pad = np.pad(alpha, 1, mode="constant", constant_values=False)
    top_empty = ~pad[:-2, 1:-1]
    left_empty = ~pad[1:-1, :-2]
    bot_empty = ~pad[2:, 1:-1]
    right_empty = ~pad[1:-1, 2:]

    rim_light = alpha & (top_empty | left_empty) & ~(bot_empty & right_empty)
    rim_shadow = alpha & (bot_empty | right_empty)

    arr[rim_light, 0] = np.clip(arr[rim_light, 0] * 1.11 + 10, 0, 255)
    arr[rim_light, 1] = np.clip(arr[rim_light, 1] * 1.08 + 7, 0, 255)
    arr[rim_light, 2] = np.clip(arr[rim_light, 2] * 1.03 + 3, 0, 255)

    arr[rim_shadow, 0] = np.clip(arr[rim_shadow, 0] * 0.82, 0, 255)
    arr[rim_shadow, 1] = np.clip(arr[rim_shadow, 1] * 0.80, 0, 255)
    arr[rim_shadow, 2] = np.clip(arr[rim_shadow, 2] * 0.88, 0, 255)

    if outline:
        dilated = (
            pad[:-2, 1:-1]
            | pad[2:, 1:-1]
            | pad[1:-1, :-2]
            | pad[1:-1, 2:]
        )
        edge = dilated & (~alpha)
        arr[edge, 0] = 20
        arr[edge, 1] = 16
        arr[edge, 2] = 32
        arr[edge, 3] = 248

    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGBA")


def save_sprite(name: str, img: Image.Image) -> None:
    img.save(os.path.join(OUT_DIR, f"{name}.png"))


def build_grid_sprite(grid: list[list[int]], frame_offset: int = 0) -> Image.Image:
    rows, cols = len(grid), len(grid[0])
    canvas = np.zeros((rows * 32, cols * 32, 4), dtype=np.uint8)
    for r in range(rows):
        for c in range(cols):
            bid = grid[r][c] + frame_offset
            canvas[r * 32 : (r + 1) * 32, c * 32 : (c + 1) * 32] = load_bmp(bid)

    rgb = canvas[:, :, :3].astype(np.int16)
    chroma = rgb.max(axis=2) - rgb.min(axis=2)
    luma = rgb.mean(axis=2)
    is_stone = (chroma <= 22) & (luma <= 122)

    h, w = canvas.shape[:2]
    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_stone[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_stone[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_stone[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    canvas[:, :, 3] = np.where(visited, 0, 255).astype(np.uint8)
    return hd2d_refine(canvas, use_scale2x=True, outline=True, sat=1.24, contrast=1.14)


def build_original_hero_combat_sprites() -> None:
    """
    100% 基于原版右向勇者（bmp_479/481/483）+ 原版银钢宝剑（bmp_136）+ 原版秘银盾（bmp_121），
    合成 4 帧完全统一比例、统一画风、统一原版人设的战斗动作（96x96 HD-2D 像素画）：
    - hero_combat_windup: 蓄力高举原版宝剑
    - hero_combat_smear: 突进挥剑 + 锐利像素剑光弧
    - hero_combat_follow: 斩击收招
    - hero_combat_guard: 举起原版银盾格挡
    """
    hero_stand = hd2d_refine(key_out_white_exterior(load_bmp(479)), use_scale2x=True, outline=True)
    hero_brace = hd2d_refine(key_out_white_exterior(load_bmp(481)), use_scale2x=True, outline=True)
    hero_lunge = hd2d_refine(key_out_white_exterior(load_bmp(483)), use_scale2x=True, outline=True)

    sword_raw = hd2d_refine(key_out_floor_221(load_bmp(136)), use_scale2x=True, outline=True)
    shield_raw = hd2d_refine(key_out_floor_221(load_bmp(121)), use_scale2x=True, outline=True)

    # 裁剪并缩放剑与盾，使其与 64x64 勇者身材比例协调
    sword_crop = sword_raw.crop(sword_raw.getbbox())
    sword_m = sword_crop.resize((36, 36), Image.Resampling.NEAREST)

    shield_crop = shield_raw.crop(shield_raw.getbbox())
    shield_m = shield_crop.resize((28, 32), Image.Resampling.NEAREST)

    def make_canvas() -> Image.Image:
        return Image.new("RGBA", (96, 96), (0, 0, 0, 0))

    # 1. Windup: 勇者略后倾，剑举过肩后
    c_wind = make_canvas()
    sw_up = sword_m.rotate(55, resample=Image.Resampling.NEAREST, expand=True)
    c_wind.alpha_composite(sw_up, (2, 8))
    c_wind.alpha_composite(hero_brace, (14, 24))
    save_sprite("hero_combat_windup", c_wind)

    # 2. Smear: 勇者前冲，剑向前挥斩 + 像素级亮白青色剑弧
    c_smear = make_canvas()
    c_smear.alpha_composite(hero_lunge, (18, 24))
    sw_fwd = sword_m.rotate(-35, resample=Image.Resampling.NEAREST, expand=True)
    c_smear.alpha_composite(sw_fwd, (44, 20))
    # 绘制干净的像素风剑光残影弧（不模糊）
    arr = np.array(c_smear, dtype=np.uint8)
    yy, xx = np.ogrid[:96, :96]
    cx, cy = 44, 48
    dist = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    angle = np.degrees(np.arctan2(yy - cy, xx - cx))
    arc_outer = (dist >= 34) & (dist <= 43) & (angle >= -70) & (angle <= 38)
    arc_inner = (dist >= 38) & (dist <= 41) & (angle >= -62) & (angle <= 30)
    arr[arc_outer] = [125, 211, 252, 185]
    arr[arc_inner] = [248, 250, 252, 240]
    save_sprite("hero_combat_smear", Image.fromarray(arr, mode="RGBA"))

    # 3. Follow: 斩击收招，剑尖斜指前下方
    c_follow = make_canvas()
    c_follow.alpha_composite(hero_lunge, (18, 24))
    sw_low = sword_m.rotate(-72, resample=Image.Resampling.NEAREST, expand=True)
    c_follow.alpha_composite(sw_low, (42, 42))
    save_sprite("hero_combat_follow", c_follow)

    # 4. Guard: 稳固站姿，原版银盾牢牢举在胸前
    c_guard = make_canvas()
    sw_back = sword_m.rotate(18, resample=Image.Resampling.NEAREST, expand=True)
    c_guard.alpha_composite(sw_back, (6, 26))
    c_guard.alpha_composite(hero_stand, (14, 24))
    c_guard.alpha_composite(shield_m, (48, 42))
    save_sprite("hero_combat_guard", c_guard)


def main() -> None:
    # 1. 勇者四方向行走帧（Scale2x 精细化）
    hero_dirs = {
        "down": [415, 469, 415, 471],
        "left": [473, 475, 473, 477],
        "right": [479, 481, 479, 483],
        "up": [485, 487, 485, 489],
    }
    for d, ids in hero_dirs.items():
        for idx, bid in enumerate(ids):
            keyed = key_out_white_exterior(load_bmp(bid))
            img = hd2d_refine(keyed, use_scale2x=True, outline=True, sat=1.22, contrast=1.13)
            save_sprite(f"hero_{d}_{idx}", img)
            if d == "down" and idx == 0:
                save_sprite("hero", img)

    # 1b. 同人设原版勇者 4 帧战斗动作
    build_original_hero_combat_sprites()
    print("✓ Hero walk (16 frames) + original-hero combat (4 poses) refined via Scale2x HD-2D")

    # 2. 全部 5 位 NPC（2 帧动画）+ 3 格贪婪祭坛
    npcs = {
        "npc_fairy": (460, 462),
        "npc_merchant": (653, 655),
        "npc_elder": (663, 665),
        "npc_thief": (721, 723),
        "npc_princess": (746, 748),
    }
    for key, (f0, f1) in npcs.items():
        save_sprite(key, hd2d_refine(key_out_floor_221(load_bmp(f0)), use_scale2x=True, outline=True))
        save_sprite(f"{key}_f1", hd2d_refine(key_out_floor_221(load_bmp(f1)), use_scale2x=True, outline=True))

    altar_arr = np.zeros((32, 96, 4), dtype=np.uint8)
    altar_arr[:, 0:32] = key_out_floor_221(load_bmp(142))
    altar_arr[:, 32:64] = load_bmp(637)
    altar_arr[:, 64:96] = key_out_floor_221(load_bmp(145))
    save_sprite("shop_altar", hd2d_refine(altar_arr, use_scale2x=True, outline=True, sat=1.18, contrast=1.15))
    print("✓ All 5 NPCs + 3-tile Greed God Altar refined")

    # 3. 全部 33 种独立怪物（2 帧动画，Scale2x 精细化）
    monsters = {
        "m_green_slime": (364, 366),
        "m_red_slime": (359, 361),
        "m_black_slime": (349, 351),
        "m_king_slime": (309, 311),
        "m_small_bat": (354, 356),
        "m_big_bat": (324, 326),
        "m_red_bat": (319, 321),
        "m_skeleton": (344, 346),
        "m_skeleton_soldier": (339, 341),
        "m_skeleton_captain": (289, 291),
        "m_orc": (334, 336),
        "m_orc_warrior": (244, 246),
        "m_stone_golem": (329, 331),
        "m_junior_guard": (314, 316),
        "m_senior_guard": (269, 271),
        "m_nether_guard": (264, 266),
        "m_gold_guard": (299, 301),
        "m_gold_captain": (294, 296),
        "m_junior_mage": (259, 261),
        "m_hemp_mage": (274, 276),
        "m_red_mage": (304, 306),
        "m_senior_mage": (254, 256),
        "m_spirit_mage": (249, 251),
        "m_white_samurai": (234, 236),
        "m_spirit_warrior": (229, 231),
        "m_dual_swordsman": (239, 241),
        "m_nether_warrior": (279, 281),
        "m_nether_captain": (284, 286),
        "m_shadow_warrior": (224, 226),
        "m_red_demon_lord": (771, 773),
        "m_nether_lord": (781, 783),
    }
    for key, (f0, f1) in monsters.items():
        save_sprite(key, hd2d_refine(key_out_floor_221(load_bmp(f0)), use_scale2x=True, outline=True))
        save_sprite(f"{key}_f1", hd2d_refine(key_out_floor_221(load_bmp(f1)), use_scale2x=True, outline=True))

    dragon_grid = [[62, 57, 52], [47, 42, 37], [32, 27, 22]]
    save_sprite("m_magic_dragon", build_grid_sprite(dragon_grid, 0))
    save_sprite("m_magic_dragon_f1", build_grid_sprite(dragon_grid, 2))

    blood_grid = [[107, 102, 97], [92, 87, 82], [77, 72, 67]]
    save_sprite("m_blood_shadow", build_grid_sprite(blood_grid, 0))
    save_sprite("m_blood_shadow_f1", build_grid_sprite(blood_grid, 2))
    print("✓ All 33 unique monsters + 3x3 giant bosses refined")

    # 4. 全部 29 种独立原版道具图标（Scale2x 精细化）
    items = {
        "i_key_yellow": 196,
        "i_key_blue": 193,
        "i_key_red": 190,
        "i_key_bundle": 378,
        "i_gem_red": 184,
        "i_gem_blue": 187,
        "i_potion_red": 181,
        "i_potion_blue": 178,
        "i_sword_iron": 139,
        "i_sword_steel": 136,
        "i_sword_azure": 133,
        "i_sword_holy": 130,
        "i_sword_star": 127,
        "i_shield_iron": 124,
        "i_shield_steel": 121,
        "i_shield_gold": 118,
        "i_shield_star": 115,
        "i_shield_radiant": 112,
        "i_book": 384,
        "i_flyer": 381,
        "i_holy_water": 387,
        "i_cross": 390,
        "i_lucky_coin": 369,
        "i_pickaxe": 372,
        "i_feather": 393,
        "i_big_feather": 398,
        "i_wand_ice": 156,
        "i_wand_fire": 164,
        "i_wand_heart": 160,
    }
    for key, bid in items.items():
        save_sprite(key, hd2d_refine(key_out_floor_221(load_bmp(bid)), use_scale2x=True, outline=True, sat=1.24, contrast=1.14))
    print("✓ All 29 unique V1.12 item icons refined")


if __name__ == "__main__":
    main()
