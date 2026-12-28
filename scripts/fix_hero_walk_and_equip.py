"""
胖老鼠《魔塔 V1.12》勇者行走步态修复 + 独立阶位装备移动贴图 + 清晰空手挥拳战斗贴图生成器
1. 修复 hero_left_3 / hero_right_3 迈同一只腿、伸同一只胳膊的问题（左右迈步与双臂摆动严格交替！）
2. 为 6 阶武器(0..5) × 6 阶护盾(0..5) × 4 方向 × 4 帧，烘焙 576 张独立像素级手持剑盾移动贴图（public/sprites/hero_eq/w{w}_s{s}_{dir}_{f}.png），
   彻底取代 Three.js 中悬空穿模的 3D 武器平面，严格做到右手持剑、左手持盾且随步态自然摆动！
3. 重绘空手格斗 4 帧（hero_fist_windup / smear / follow / guard + hero_g0），让蓄拳与全力直拳突进动作清晰有力！
4. 强化 1~5 阶持剑战斗贴图（hero_w1..5_{windup,smear,follow}）的剑刃与斩击弧光区分度！
"""
from __future__ import annotations

import os
import numpy as np
from PIL import Image, ImageDraw

ROOT = "/Users/luopeichun/Projects/magic-tower"
OUT_DIR = os.path.join(ROOT, "public", "sprites")
EQ_DIR = os.path.join(OUT_DIR, "hero_eq")
os.makedirs(EQ_DIR, exist_ok=True)


def load(name: str) -> Image.Image:
    return Image.open(os.path.join(OUT_DIR, f"{name}.png")).convert("RGBA")


def save(name: str, im: Image.Image) -> None:
    im.save(os.path.join(OUT_DIR, f"{name}.png"))


# ============================================================
# 1. 修复左右行走第 3 帧（严格左右交替迈腿与摆臂，彻底消除顺拐/同腿）
# ============================================================
def fix_side_walk_alternation() -> None:
    """
    原图 hero_left_1 与 hero_left_3 几乎完全一致（都是前臂向前、同侧腿向前）。
    修复方案：基于 hero_left_0（64x64 站立侧面）和 hero_left_1（跨步 A），
    在 32x32 逻辑像素网格上重绘 hero_left_3（跨步 B）：
      - 头部与躯干微降 1 格保持步态弹性
      - 近侧手臂（左臂棕色手套）明显向后（右）摆动，远侧手臂（右臂）微向前（左）探出
      - 近侧腿向前（左）迈出、远侧腿向后（右）蹬出，与第 1 帧形成完全相反的交叉步态！
    然后水平镜像生成 hero_right_3，保证左右对称且绝不顺拐。
    """
    l0 = load("hero_left_0").resize((32, 32), Image.Resampling.NEAREST)
    l1 = load("hero_left_1").resize((32, 32), Image.Resampling.NEAREST)

    a0 = np.array(l0, dtype=np.uint8)
    a1 = np.array(l1, dtype=np.uint8)

    # 先拷贝 l0 的上半身（y=0..21），整体下移 1px 产生真实迈步重心起伏
    a3 = np.zeros_like(a0)
    a3[1:22, :] = a0[0:21, :]

    # 1) 腿部区域 (y=22..31)：将 l1 的腿部水平翻转（以角色中心 x=16 为轴），使前后腿严格对调！
    #    这样第 1 帧迈左腿/蹬右腿，第 3 帧迈右腿/蹬左腿，步幅与画风 100% 统一！
    legs_l1 = a1[22:32, :].copy()
    legs_flipped = np.zeros_like(legs_l1)
    for y in range(legs_l1.shape[0]):
        for x in range(32):
            fx = 31 - x
            # 稍微左移 1px 匹配侧面角色重心（角色中心约 x=15.5）
            if 0 <= fx < 32 and legs_l1[y, fx, 3] > 0:
                legs_flipped[y, x] = legs_l1[y, fx]
    # 对调后把脚底贴齐 y=31
    a3[22:32, :] = legs_flipped

    # 2) 手臂摆动（与腿部严格反向！）：
    #    l1 中棕色近侧手套向前伸（x=9..13, y=17..22），
    #    因此 l3 中近侧手臂改为向后摆（x=19..23, y=17..22），远侧护手略向前探（x=11..13, y=18..21）
    #    先清理 l3 躯干两侧可能残留的垂直垂臂手套像素
    glove_dark = (68, 30, 22, 255)
    glove_mid = (132, 62, 38, 255)
    glove_hi = (176, 92, 52, 255)
    armor_sh = (118, 126, 146, 255)
    armor_hi = (188, 196, 214, 255)

    # 擦除 l3 近侧垂直下垂的旧手套（x=15..19, y=19..22 处替换为护甲腰带过渡）
    for y in range(18, 23):
        for x in range(15, 20):
            if a3[y, x, 0] > a3[y, x, 2] + 35 and a3[y, x, 3] > 0:
                a3[y, x] = armor_sh if x >= 17 else armor_hi

    # 绘制向后摆动的近侧手臂与棕色皮手套（右后方 x=19..23, y=17..22）
    back_arm = [
        (19, 17, armor_hi), (20, 17, armor_sh),
        (19, 18, armor_sh), (20, 18, glove_hi), (21, 18, glove_dark),
        (20, 19, glove_hi), (21, 19, glove_mid), (22, 19, glove_dark),
        (20, 20, glove_mid), (21, 20, glove_mid), (22, 20, glove_dark),
        (21, 21, glove_dark), (22, 21, glove_dark),
    ]
    for px, py, col in back_arm:
        a3[py, px] = col

    # 远侧手臂略向前探出（左前方 x=11..13, y=18..21，深色阴影层次）
    front_far_arm = [
        (12, 18, glove_dark), (11, 19, glove_mid), (12, 19, glove_dark),
        (11, 20, glove_dark), (12, 20, glove_dark),
    ]
    for px, py, col in front_far_arm:
        if a3[py, px, 3] == 0:
            a3[py, px] = col

    l3_img = Image.fromarray(a3, mode="RGBA").resize((64, 64), Image.Resampling.NEAREST)
    save("hero_left_3", l3_img)
    save("hero_right_3", l3_img.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
    print("✓ Fixed hero_left_3 & hero_right_3 alternating stride & arm swing!")


# ============================================================
# 2. 烘焙 6 阶武器 × 6 阶护盾 × 4 方向 × 4 帧 独立移动贴图
# ============================================================
WEAPON_PALETTES = {
    # (outline, dark, mid, bright, hilt_gold)
    1: ((34, 38, 48, 255), (120, 130, 148, 255), (182, 192, 208, 255), (235, 242, 252, 255), (156, 114, 52, 255)),  # 铁剑
    2: ((28, 40, 62, 255), (115, 148, 192, 255), (186, 216, 248, 255), (242, 250, 255, 255), (196, 152, 62, 255)),  # 钢剑
    3: ((18, 52, 78, 255), (42, 148, 206, 255), (108, 212, 252, 255), (218, 248, 255, 255), (212, 174, 68, 255)),   # 青锋剑
    4: ((16, 62, 46, 255), (38, 162, 112, 255), (96, 228, 168, 255), (218, 255, 232, 255), (234, 186, 64, 255)),    # 圣光/翡翠剑
    5: ((82, 46, 14, 255), (206, 142, 28, 255), (250, 206, 78, 255), (255, 248, 196, 255), (244, 63, 94, 255)),     # 黄金/神圣剑
}

SHIELD_PALETTES = {
    # (outline, rim, face_dark, face_light, emblem)
    1: ((36, 38, 46, 255), (138, 146, 162, 255), (86, 94, 110, 255), (168, 176, 192, 255), (212, 218, 230, 255)),   # 铁盾
    2: ((26, 42, 66, 255), (156, 188, 224, 255), (78, 114, 158, 255), (192, 220, 248, 255), (244, 200, 74, 255)),   # 钢盾
    3: ((78, 48, 16, 255), (236, 186, 62, 255), (168, 112, 24, 255), (252, 224, 118, 255), (236, 248, 255, 255)),   # 金盾
    4: ((32, 24, 72, 255), (164, 134, 248, 255), (76, 56, 152, 255), (206, 186, 255, 255), (252, 226, 96, 255)),    # 星光盾
    5: ((84, 34, 18, 255), (254, 214, 86, 255), (194, 96, 32, 255), (255, 244, 168, 255), (56, 224, 255, 255)),     # 神圣盾
}


def draw_pixel_sword(arr: np.ndarray, hx: int, hy: int, angle: str, tier: int, tilt: int = 0) -> None:
    """
    在 32x32 逻辑像素网格上，以握柄点 (hx, hy) 为基准绘制精致像素长剑。
    tilt = -1 (后摆压低) / 0 (自然站立) / +1 (前摆扬起)，让剑身随手臂真实摆动旋转！
    """
    out, dk, mid, hi, hilt = WEAPON_PALETTES[tier]

    def put(x: int, y: int, c: tuple[int, int, int, int]) -> None:
        if 0 <= x < 32 and 0 <= y < 32:
            arr[y, x] = c

    # 护手与剑柄
    put(hx, hy, hilt)
    if angle == "down_right":
        put(hx - 1, hy - 1, hilt)
        put(hx + 1, hy + 1, hilt)
        # tilt=+1 前摆时剑尖更向下垂，tilt=-1 后摆时剑尖略向外扬
        dy_scale = 1.0 if tilt == 0 else (1.15 if tilt > 0 else 0.72)
        for i in range(1, 8):
            bx = hx - i
            by = hy + int(round(i * dy_scale))
            put(bx, by, hi if i < 6 else mid)
            put(bx - 1, by, dk)
            put(bx, by + 1, out)
            put(bx - 1, by - 1, out)
    elif angle == "up_right":
        put(hx - 1, hy + 1, hilt)
        put(hx + 1, hy - 1, hilt)
        dy_scale = 1.0 if tilt == 0 else (1.18 if tilt > 0 else 0.68)
        for i in range(1, 8):
            bx = hx + i
            by = hy - int(round(i * dy_scale))
            put(bx, by, hi if i < 6 else mid)
            put(bx + 1, by, dk)
            put(bx, by - 1, out)
            put(bx + 1, by + 1, out)
    elif angle == "right_fwd":
        put(hx, hy - 1, hilt)
        put(hx, hy + 1, hilt)
        # 前摆(tilt=+1)剑尖明显向上扬起，后摆(tilt=-1)剑尖向下压低！
        slope = -0.35 if tilt == 0 else (-0.72 if tilt > 0 else 0.28)
        for i in range(1, 9):
            bx = hx + i
            by = hy + int(round(i * slope))
            put(bx, by, hi if i < 7 else mid)
            put(bx, by + 1, dk)
            put(bx, by - 1, out)
            if i == 8:
                put(bx + 1, by, out)
    elif angle == "left_back":
        put(hx, hy - 1, hilt)
        put(hx, hy + 1, hilt)
        slope = -0.35 if tilt == 0 else (-0.72 if tilt > 0 else 0.28)
        for i in range(1, 9):
            bx = hx - i
            by = hy + int(round(i * slope))
            put(bx, by, hi if i < 7 else mid)
            put(bx, by + 1, dk)
            put(bx, by - 1, out)
            if i == 8:
                put(bx - 1, by, out)


def draw_pixel_shield(arr: np.ndarray, cx: int, cy: int, facing: str, tier: int) -> None:
    """在 32x32 逻辑像素网格上绘制紧凑立体盾牌（严格挎在左臂上）。"""
    out, rim, dk, hi, emb = SHIELD_PALETTES[tier]

    def put(x: int, y: int, c: tuple[int, int, int, int]) -> None:
        if 0 <= x < 32 and 0 <= y < 32:
            arr[y, x] = c

    if facing in ("down", "up"):
        # 正/背面看到的盾牌（7x8 紧凑骑士盾）
        pattern = [
            ".OOOOO.",
            "ORHHHR0",
            "ORHEHR0",
            "ORHEHR0",
            "ORDDDR0",
            ".ORDRO.",
            "..ORO..",
            "...O...",
        ]
    else:
        # 侧面看到的盾牌（略窄 6x8，立体感强）
        pattern = [
            ".OOOO.",
            "ORHHR0",
            "ORHER0",
            "ORHER0",
            "ORDDR0",
            ".ORRO.",
            "..OO..",
        ]

    cmap = {"O": out, "0": out, "R": rim, "H": hi, "D": dk, "E": emb}
    gh, gw = len(pattern), len(pattern[0])
    ox, oy = cx - gw // 2, cy - gh // 2
    for gy, row in enumerate(pattern):
        for gx, ch in enumerate(row):
            if ch != ".":
                put(ox + gx, oy + gy, cmap[ch])


def bake_all_walk_equip_sprites() -> None:
    """生成 6×6×4×4 = 576 张 64x64 独立像素级移动装备贴图。"""
    dirs = ["down", "up", "left", "right"]
    bases: dict[tuple[str, int], np.ndarray] = {}
    for d in dirs:
        for f in range(4):
            im = load(f"hero_{d}_{f}").resize((32, 32), Image.Resampling.NEAREST)
            bases[(d, f)] = np.array(im, dtype=np.uint8)

    count = 0
    for w_tier in range(6):
        for s_tier in range(6):
            for d in dirs:
                for f in range(4):
                    base = bases[(d, f)]
                    # 步态手臂摆动微调（严格匹配每帧手部位置）
                    swing = 0 if f in (0, 2) else (1 if f == 1 else -1)
                    bob = 1 if f in (1, 3) else 0

                    canvas = np.zeros((32, 32, 4), dtype=np.uint8)

                    # 1) 远侧装备（画在勇者身体背面）
                    if d == "left" and w_tier > 0:
                        # 面向左：右手在远侧。f=1 时近侧左臂前摆故远侧右臂后摆(x=14,tilt=-1)；f=3 时远侧右臂前摆(x=10,tilt=+1)
                        sx = 12 if f in (0, 2) else (14 if f == 1 else 10)
                        sy = 20 if f in (0, 2) else (21 if f == 1 else 19)
                        tilt = 0 if f in (0, 2) else (-1 if f == 1 else 1)
                        draw_pixel_sword(canvas, sx, sy, "left_back", w_tier, tilt)
                    if d == "right" and s_tier > 0:
                        # 面向右：左手在远侧，随远侧手臂前后错位
                        shx = 20 if f in (0, 2) else (18 if f == 1 else 22)
                        draw_pixel_shield(canvas, shx, 20 + bob, "right", s_tier)
                    if d == "up":
                        # 面向背：右手剑在右侧，左手盾在左侧，严格随双臂前后摆动错位
                        if w_tier > 0:
                            sy = 20 if f in (0, 2) else (18 if f == 1 else 22)
                            tilt = 0 if f in (0, 2) else (1 if f == 1 else -1)
                            draw_pixel_sword(canvas, 22, sy, "up_right", w_tier, tilt)
                        if s_tier > 0:
                            shy = 20 if f in (0, 2) else (22 if f == 1 else 18)
                            draw_pixel_shield(canvas, 9, shy, "up", s_tier)

                    # 2) 合成勇者本体
                    mask = base[:, :, 3] > 0
                    canvas[mask] = base[mask]

                    # 3) 近侧装备（画在勇者身体正面，紧贴每帧真实手套像素！）
                    if d == "down":
                        # 面向前：右手在屏幕左侧，左手在屏幕右侧
                        if w_tier > 0:
                            sy = 20 if f in (0, 2) else (18 if f == 1 else 22)
                            tilt = 0 if f in (0, 2) else (-1 if f == 1 else 1)
                            draw_pixel_sword(canvas, 9, sy, "down_right", w_tier, tilt)
                        if s_tier > 0:
                            shy = 21 if f in (0, 2) else (23 if f == 1 else 19)
                            draw_pixel_shield(canvas, 23, shy, "down", s_tier)
                    elif d == "right" and w_tier > 0:
                        # 面向右：右手在近侧！f=1 时近侧右臂明显前摆(x=20,tilt=+1)，f=3 时后摆(x=11,tilt=-1)
                        sx = 15 if f in (0, 2) else (20 if f == 1 else 11)
                        sy = 20 if f in (0, 2) else (19 if f == 1 else 20)
                        tilt = 0 if f in (0, 2) else (1 if f == 1 else -1)
                        draw_pixel_sword(canvas, sx, sy, "right_fwd", w_tier, tilt)
                    elif d == "left" and s_tier > 0:
                        # 面向左：左手在近侧！f=1 时近侧左臂前摆(x=11)，f=3 时后摆(x=20)
                        shx = 16 if f in (0, 2) else (12 if f == 1 else 20)
                        draw_pixel_shield(canvas, shx, 20 + bob, "left", s_tier)

                    out_im = Image.fromarray(canvas, mode="RGBA").resize((64, 64), Image.Resampling.NEAREST)
                    out_im.save(os.path.join(EQ_DIR, f"w{w_tier}_s{s_tier}_{d}_{f}.png"))
                    count += 1
    print(f"✓ Baked {count} dedicated tiered weapon/shield walk sprites into public/sprites/hero_eq/")


# ============================================================
# 3. 重绘极具打击感的空手挥拳 4 帧 + 高辨识度 1~5 阶战斗贴图
# ============================================================
def draw_arm_and_fist(arr: np.ndarray, shoulder: tuple[int, int], fist: tuple[int, int], scale: int = 2) -> None:
    """在 128x128 战斗画布上绘制清晰伸展的铠甲手臂 + 硕大棕色护手重拳。"""
    im = Image.fromarray(arr, mode="RGBA")
    draw = ImageDraw.Draw(im)
    sx, sy = shoulder
    fx, fy = fist
    # 手臂深色轮廓 + 银甲护臂
    draw.line([(sx, sy), (fx, fy)], fill=(38, 30, 36, 255), width=14)
    draw.line([(sx, sy), (fx, fy)], fill=(154, 166, 188, 255), width=10)
    draw.line([(sx, sy - 2), (fx, fy - 2)], fill=(214, 224, 240, 255), width=4)
    arr[:] = np.array(im, dtype=np.uint8)

    # 8x7 清晰大号棕色皮拳（scale=2 => 16x14 px，极具力量感！）
    grid = [
        "..OOOOOO",
        ".ODMMMHO",
        "SSOMMMHO",
        "SSOMMMHO",
        "SSOMMDMO",
        ".OODDDDO",
        "..OOOOOO",
    ]
    palette = {
        "O": (38, 18, 14, 255),
        "D": (108, 52, 26, 255),
        "M": (164, 88, 44, 255),
        "H": (218, 138, 76, 255),
        "S": (182, 196, 218, 255),
    }
    gh, gw = len(grid), len(grid[0])
    ox = fx - (gw * scale) // 2
    oy = fy - (gh * scale) // 2
    for gy, row in enumerate(grid):
        for gx, ch in enumerate(row):
            if ch == ".":
                continue
            y0, y1 = oy + gy * scale, oy + (gy + 1) * scale
            x0, x1 = ox + gx * scale, ox + (gx + 1) * scale
            if 0 <= y0 and y1 <= 128 and 0 <= x0 and x1 <= 128:
                arr[y0:y1, x0:x1] = palette[ch]


def draw_bent_arm_fist(
    arr: np.ndarray,
    shoulder: tuple[int, int],
    elbow: tuple[int, int],
    fist: tuple[int, int],
    scale: int = 2,
    darker: bool = False,
) -> None:
    """绘制自然弯曲的铠甲上臂 + 前臂 + 棕色护手重拳（绝不僵硬，也不残留旧手臂）。"""
    im = Image.fromarray(arr, mode="RGBA")
    draw = ImageDraw.Draw(im)
    out_c = (32, 24, 30, 255)
    mid_c = (118, 128, 150, 255) if darker else (158, 170, 192, 255)
    hi_c = (164, 174, 196, 255) if darker else (218, 228, 244, 255)

    for p0, p1 in [(shoulder, elbow), (elbow, fist)]:
        draw.line([p0, p1], fill=out_c, width=13)
        draw.line([p0, p1], fill=mid_c, width=9)
        draw.line([(p0[0], p0[1] - 2), (p1[0], p1[1] - 2)], fill=hi_c, width=3)
    # 肘部圆润关节衔接
    ex, ey = elbow
    draw.ellipse([ex - 5, ey - 5, ex + 5, ey + 5], fill=mid_c, outline=out_c)
    arr[:] = np.array(im, dtype=np.uint8)

    grid = [
        "..OOOOOO",
        ".ODMMMHO",
        "SSOMMMHO",
        "SSOMMMHO",
        "SSOMMDMO",
        ".OODDDDO",
        "..OOOOOO",
    ]
    palette = {
        "O": (36, 18, 14, 255),
        "D": (88, 42, 22, 255) if darker else (108, 52, 26, 255),
        "M": (132, 68, 34, 255) if darker else (168, 90, 46, 255),
        "H": (176, 106, 58, 255) if darker else (222, 142, 78, 255),
        "S": (146, 158, 180, 255) if darker else (186, 200, 222, 255),
    }
    gh, gw = len(grid), len(grid[0])
    ox = fist[0] - (gw * scale) // 2
    oy = fist[1] - (gh * scale) // 2
    for gy, row in enumerate(grid):
        for gx, ch in enumerate(row):
            if ch == ".":
                continue
            y0, y1 = oy + gy * scale, oy + (gy + 1) * scale
            x0, x1 = ox + gx * scale, ox + (gx + 1) * scale
            if 0 <= y0 and y1 <= 128 and 0 <= x0 and x1 <= 128:
                arr[y0:y1, x0:x1] = palette[ch]


def build_clear_punch_and_combat_sprites() -> None:
    """
    极简、自然、解剖结构 100% 正确的 32x32 格斗姿态 + 出拳 4 帧动画：
    - 彻底清除原站姿下垂手臂（x=10..12, y=18..22）与跨步后垂手臂，避免“三只手/一手在前一手在后”
    - 所有手臂均从勇者真实肩甲（x=11..14, y=15..17）自然弯折/前伸，保持原生 2px 纤细手臂比例
    - 4 帧分别为：格斗护架(guard) -> 收拳蓄力(windup) -> 向前直拳(smear) -> 出拳收势(follow)
    """
    r0 = np.array(load("hero_right_0").resize((32, 32), Image.Resampling.NEAREST), dtype=np.uint8)
    r1 = np.array(load("hero_right_1").resize((32, 32), Image.Resampling.NEAREST), dtype=np.uint8)

    out_c = (44, 26, 26, 255)
    arm_dk = (116, 126, 148, 255)
    arm_md = (158, 168, 188, 255)
    arm_hi = (204, 214, 232, 255)
    glv_dk = (88, 40, 24, 255)
    glv_md = (148, 74, 42, 255)
    glv_hi = (196, 114, 64, 255)
    fx_wh = (255, 252, 236, 255)
    fx_gd = (252, 200, 56, 255)

    def put(arr: np.ndarray, pts: list[tuple[int, int]], c: tuple[int, int, int, int]) -> None:
        for x, y in pts:
            if 0 <= x < 32 and 0 <= y < 32:
                arr[y, x] = c

    def shift(src: np.ndarray, dx: int, dy: int) -> np.ndarray:
        dst = np.zeros_like(src)
        for y in range(32):
            for x in range(32):
                nx, ny = x + dx, y + dy
                if 0 <= nx < 32 and 0 <= ny < 32:
                    dst[ny, nx] = src[y, x]
        return dst

    def draw_fist_3x3(arr: np.ndarray, x: int, y: int, darker: bool = False) -> None:
        """绘制紧凑自然的 3x3 棕色皮拳（与勇者本体手套比例完全一致）。"""
        hi = glv_md if darker else glv_hi
        md = glv_dk if darker else glv_md
        dk = out_c if darker else glv_dk
        put(arr, [(x, y), (x + 1, y)], hi)
        put(arr, [(x + 2, y), (x, y + 1), (x + 1, y + 1)], md)
        put(arr, [(x + 2, y + 1), (x, y + 2), (x + 1, y + 2), (x + 2, y + 2)], dk)

    # 准备干净无垂臂的 r0 站立基底（擦除 x=9..12, y=18..22 处垂直下垂的旧近侧手臂）
    r0_clean = r0.copy()
    r0_clean[18:23, 9:13] = 0

    # 准备干净无残影的 r1 前冲弓步基底（擦除前后垂手，保留完整前冲双腿与躯干）
    r1_clean = r1.copy()
    r1_clean[17:23, 9:13] = 0
    r1_clean[18:23, 17:23] = 0

    # 1) 格斗待机 / 格挡姿态（hero_g0 & hero_fist_guard）：
    #    双脚稳立微蹲，远侧左拳抬在胸前(x=20,y=15)，近侧右臂从肩(12,16)弯肘(13,18)架拳于胸口(16,16)
    f_guard = shift(r0_clean, -1, 0)
    # 远侧前手护拳（略微探出胸前）
    draw_fist_3x3(f_guard, 19, 15, darker=True)
    # 近侧手臂弯肘架起（肩11,16 -> 肘12,19 -> 护拳15,16）
    put(f_guard, [(11, 17), (12, 18), (13, 18), (14, 17)], arm_hi)
    put(f_guard, [(11, 18), (12, 19), (13, 19), (14, 18)], arm_dk)
    draw_fist_3x3(f_guard, 15, 16, darker=False)
    save("hero_fist_guard", Image.fromarray(f_guard, mode="RGBA").resize((128, 128), Image.Resampling.NEAREST))
    save("hero_g0", Image.fromarray(f_guard, mode="RGBA").resize((128, 128), Image.Resampling.NEAREST))

    # 2) 收拳蓄力（hero_fist_windup）：
    #    整体后撤 1px 微蹲，远侧左拳保持前护(19,15)，近侧右肘向后拉紧、右拳蓄于腰侧(12,18)
    f_wind = shift(r0_clean, -2, 1)
    draw_fist_3x3(f_wind, 18, 16, darker=True)
    put(f_wind, [(10, 17), (10, 18), (11, 18)], arm_hi)
    put(f_wind, [(9, 18), (10, 19), (11, 19)], arm_dk)
    draw_fist_3x3(f_wind, 11, 18, darker=False)
    save("hero_fist_windup", Image.fromarray(f_wind, mode="RGBA").resize((128, 128), Image.Resampling.NEAREST))

    # 3) 向前直拳出击（hero_fist_smear）：
    #    前冲弓步(r1_clean 右移 2px)，左拳收于胸侧，右臂从肩(15,16)自然向前笔直伸出(纤细 2px 护臂 + 3x3 棕色拳) + 轻巧拳风弧
    f_punch = shift(r1_clean, 2, 0)
    # 纤细自然的 2px 银甲直臂（x=16..22, y=16..17）
    put(f_punch, [(16, 16), (17, 16), (18, 16), (19, 16), (20, 16), (21, 16), (22, 16)], arm_hi)
    put(f_punch, [(16, 17), (17, 17), (18, 17), (19, 17), (20, 17), (21, 17), (22, 17)], arm_md)
    put(f_punch, [(16, 18), (18, 18), (20, 18), (22, 18)], arm_dk)
    draw_fist_3x3(f_punch, 23, 15, darker=False)
    # 拳锋前方利落小巧的金白冲击弧（不夸张、不挡人）
    put(f_punch, [(27, 14), (28, 15), (28, 16), (28, 17), (27, 18)], fx_gd)
    put(f_punch, [(27, 15), (27, 16), (27, 17)], fx_wh)
    save("hero_fist_smear", Image.fromarray(f_punch, mode="RGBA").resize((128, 128), Image.Resampling.NEAREST))

    # 4) 出拳命中余势（hero_fist_follow）：
    #    弓步微收 1px，拳头微回收至 x=21，两颗细微命中火花
    f_follow = shift(r1_clean, 1, 0)
    put(f_follow, [(15, 16), (16, 16), (17, 16), (18, 16), (19, 16), (20, 16)], arm_hi)
    put(f_follow, [(15, 17), (16, 17), (17, 17), (18, 17), (19, 17), (20, 17)], arm_md)
    draw_fist_3x3(f_follow, 21, 15, darker=False)
    put(f_follow, [(25, 14), (26, 16), (25, 18)], fx_gd)
    save("hero_fist_follow", Image.fromarray(f_follow, mode="RGBA").resize((128, 128), Image.Resampling.NEAREST))

    # 5. 强化 1~5 阶持剑战斗贴图辨识度
    tiers = {
        1: ((0.88, 0.90, 0.96), (226, 232, 240)),   # 铁剑：冷灰银
        2: ((0.85, 1.02, 1.25), (186, 230, 255)),   # 钢剑：钢蓝白
        3: ((0.32, 0.96, 1.38), (56, 215, 255)),    # 青锋剑：寒冰青蓝
        4: ((0.36, 1.32, 0.72), (74, 248, 162)),    # 圣光/翡翠剑：苍翠魔光
        5: ((1.35, 1.05, 0.35), (254, 215, 86)),    # 黄金/神圣剑：炽烈圣金
    }
    for tier, (blade_rgb, arc_rgb) in tiers.items():
        for pose in ("windup", "smear", "follow"):
            im = load(f"hero_combat_{pose}")
            arr = np.array(im, dtype=np.float32)
            h, w = arr.shape[:2]
            a = arr[:, :, 3] > 128
            r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

            if pose == "smear":
                arc_mask = a & (np.arange(w)[None, :] > 74) & ((b > 165) | ((r > 175) & (g > 195)))
                luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0
                arr[arc_mask, 0] = np.clip(luma[arc_mask] * arc_rgb[0], 0, 255)
                arr[arc_mask, 1] = np.clip(luma[arc_mask] * arc_rgb[1], 0, 255)
                arr[arc_mask, 2] = np.clip(luma[arc_mask] * arc_rgb[2], 0, 255)

            xx = np.arange(w)[None, :]
            yy = np.arange(h)[:, None]
            if pose == "windup":
                blade_zone = a & (yy < 54) & ((xx + yy) < 86) & (xx < 68)
            elif pose == "smear":
                blade_zone = a & (xx > 74) & (yy > 70)
            else:
                blade_zone = a & (xx > 74) & (yy > 74)

            bright_metal = blade_zone & ((r + g + b) > 250)
            if np.any(bright_metal):
                arr[bright_metal, 0] = np.clip(arr[bright_metal, 0] * blade_rgb[0], 0, 255)
                arr[bright_metal, 1] = np.clip(arr[bright_metal, 1] * blade_rgb[1], 0, 255)
                arr[bright_metal, 2] = np.clip(arr[bright_metal, 2] * blade_rgb[2], 0, 255)

            save(f"hero_w{tier}_{pose}", Image.fromarray(arr.astype(np.uint8), mode="RGBA"))
    print("✓ Rebuilt clear bare-handed punch 4 frames & high-contrast 1-5 tier weapon combat sprites!")


def main() -> None:
    fix_side_walk_alternation()
    bake_all_walk_equip_sprites()
    build_clear_punch_and_combat_sprites()


if __name__ == "__main__":
    main()
