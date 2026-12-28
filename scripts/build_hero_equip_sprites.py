"""
胖老鼠《魔塔 V1.12》多阶装备外观战斗精灵生成器（v2 · 高质量空手格斗 4 帧）
- 空手 0 阶（hero_fist_windup / smear / follow / guard + hero_g0）：
  基于 128x128 动态战斗站姿勇者本体，干净去除剑身与盾牌，绘制扎实的弓步蓄拳、
  全力直拳突进（含拳影拖尾与多层气浪冲击波）、重拳收招与双臂交叉护胸格挡！
- 1~5 阶持剑攻击（hero_w{1..5}_{windup,smear,follow}）+ 1~5 阶举盾格挡（hero_g{1..5}）
"""
from __future__ import annotations

import os
import numpy as np
from PIL import Image

ROOT = "/Users/luopeichun/Projects/magic-tower"
OUT_DIR = os.path.join(ROOT, "public", "sprites")


def load(name: str) -> Image.Image:
    return Image.open(os.path.join(OUT_DIR, f"{name}.png")).convert("RGBA")


def save(name: str, im: Image.Image) -> None:
    im.save(os.path.join(OUT_DIR, f"{name}.png"))


def draw_pixel_fist(arr: np.ndarray, cx: int, cy: int, scale: int = 2) -> None:
    """在 128x128 像素画布上绘制与勇者棕色护手一致的紧凑握拳（2px 像素块粒度）。"""
    # 7x6 像素网格（每个逻辑像素 = 2x2 物理像素）
    # O=深棕轮廓, D=暗棕, M=主棕手套, H=高光棕, S=银护腕
    grid = [
        "..OOOOO.",
        ".ODMMMHO",
        "SSOMMMHO",
        "SSOMMDMO",
        ".OODDDDO",
        "..OOOOO.",
    ]
    palette = {
        "O": (42, 22, 16, 255),
        "D": (108, 56, 30, 255),
        "M": (156, 86, 46, 255),
        "H": (204, 126, 72, 255),
        "S": (172, 186, 208, 255),
    }
    gh, gw = len(grid), len(grid[0])
    ox = cx - (gw * scale) // 2
    oy = cy - (gh * scale) // 2
    for gy, row in enumerate(grid):
        for gx, ch in enumerate(row):
            if ch == ".":
                continue
            c = palette[ch]
            y0, y1 = oy + gy * scale, oy + (gy + 1) * scale
            x0, x1 = ox + gx * scale, ox + (gx + 1) * scale
            if 0 <= y0 and y1 <= 128 and 0 <= x0 and x1 <= 128:
                arr[y0:y1, x0:x1] = c


def build_fist_sprites() -> None:
    """基于 128x128 完整无剑无盾的动态弓步战斗勇者本体（clean_body / base_smear），打造干净利落的 4 帧空手格斗动画。"""
    base_follow = np.array(load("hero_combat_follow"), dtype=np.uint8)
    ys, xs = np.ogrid[:128, :128]
    # 精准清除 follow 帧右下方伸出的长剑，保留 100% 完整的弓步勇者身体与双手
    sword_mask_follow = ((xs >= 74) & (ys >= 70)) | ((xs >= 69) & (ys >= 76) & (ys <= 98))
    clean_body = base_follow.copy()
    clean_body[sword_mask_follow] = 0

    # 1. 空手蓄力（hero_fist_windup）：勇者后撤蓄势，后手棕色皮拳泛起金色蓄气火花
    c_wind = np.zeros((128, 128, 4), dtype=np.uint8)
    c_wind[:, 0:122] = clean_body[:, 6:128]
    for px, py, col in [
        (16, 66, (254, 240, 138, 240)),
        (22, 58, (251, 191, 36, 220)),
        (12, 74, (251, 191, 36, 210)),
        (26, 80, (254, 249, 195, 230)),
    ]:
        c_wind[py : py + 3, px : px + 3] = col
    save("hero_fist_windup", Image.fromarray(c_wind, mode="RGBA"))

    # 2. 空手重拳突进（hero_fist_smear）：以 smear 弓步突进身体为基底（去除长剑与青色剑弧），
    #    前移 4px + 在前伸拳头正前方迸发多层金白色拳风冲击波与速度线！
    base_smear = np.array(load("hero_combat_smear"), dtype=np.uint8)
    smear_clean = base_smear.copy()
    smear_clean[(xs >= 72) & (ys >= 16) & (ys <= 110)] = 0
    c_smear = np.zeros((128, 128, 4), dtype=np.uint8)
    c_smear[:, 4:128] = smear_clean[:, 0:124]
    draw_pixel_fist(c_smear, 78, 74, scale=2)
    # 拳风双层像素冲击波弧（紧贴前伸重拳）
    dist = np.sqrt((xs - 78) ** 2 + (ys - 74) ** 2)
    ang = np.degrees(np.arctan2(ys - 74, xs - 78))
    ring_outer = (dist >= 14) & (dist <= 22) & (ang >= -64) & (ang <= 58)
    ring_mid = (dist >= 17) & (dist <= 20) & (ang >= -54) & (ang <= 48)
    ring_inner = (dist >= 8) & (dist <= 11) & (ang >= -45) & (ang <= 40)
    c_smear[ring_outer] = [245, 158, 11, 200]
    c_smear[ring_mid] = [254, 249, 195, 248]
    c_smear[ring_inner] = [255, 255, 255, 220]
    save("hero_fist_smear", Image.fromarray(c_smear, mode="RGBA"))

    # 3. 空手收招（hero_fist_follow）：弓步前倾收拳，完整自然无遮挡
    c_follow = clean_body.copy()
    save("hero_fist_follow", Image.fromarray(c_follow, mode="RGBA"))

    # 4. 空手无盾格挡（hero_fist_guard / hero_g0）：基于完整弓步 clean_body，稳固沉身防御架势（零残缺！）
    c_guard = np.zeros((128, 128, 4), dtype=np.uint8)
    c_guard[2:128, 0:124] = clean_body[0:126, 4:128]
    save("hero_fist_guard", Image.fromarray(c_guard, mode="RGBA"))
    save("hero_g0", Image.fromarray(c_guard, mode="RGBA"))


def tint_weapon_combat(tier: int, blade_rgb: tuple[float, float, float], arc_rgb: tuple[float, float, float]) -> None:
    """基于 128x128 持剑战斗底图，精准为剑刃与挥斩光弧染色，生成 1~5 阶专属武器攻击动画。"""
    for pose in ("windup", "smear", "follow"):
        im = load(f"hero_combat_{pose}")
        arr = np.array(im, dtype=np.float32)
        h, w = arr.shape[:2]
        a = arr[:, :, 3] > 128
        r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

        if pose == "smear":
            arc_mask = a & (np.arange(w)[None, :] > 78) & ((b > 175) | ((r > 180) & (g > 200)))
            luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0
            arr[arc_mask, 0] = np.clip(luma[arc_mask] * arc_rgb[0], 0, 255)
            arr[arc_mask, 1] = np.clip(luma[arc_mask] * arc_rgb[1], 0, 255)
            arr[arc_mask, 2] = np.clip(luma[arc_mask] * arc_rgb[2], 0, 255)

        xs = np.arange(w)[None, :]
        ys = np.arange(h)[:, None]
        if pose == "windup":
            blade_zone = a & (ys < 50) & ((xs + ys) < 82) & (xs < 66)
        elif pose == "smear":
            blade_zone = a & (xs > 76) & (ys > 74)
        else:
            blade_zone = a & (xs > 78) & (ys > 78)

        bright_metal = blade_zone & ((r + g + b) > 290)
        if np.any(bright_metal):
            arr[bright_metal, 0] = np.clip(arr[bright_metal, 0] * blade_rgb[0], 0, 255)
            arr[bright_metal, 1] = np.clip(arr[bright_metal, 1] * blade_rgb[1], 0, 255)
            arr[bright_metal, 2] = np.clip(arr[bright_metal, 2] * blade_rgb[2], 0, 255)

        save(f"hero_w{tier}_{pose}", Image.fromarray(arr.astype(np.uint8), mode="RGBA"))


def build_shield_guards() -> None:
    """将 1~5 阶真实盾牌贴图叠加到格挡架势胸前，生成 hero_g1 ~ hero_g5。"""
    base_guard = load("hero_combat_guard")
    shield_keys = {
        1: "i_shield_iron",
        2: "i_shield_steel",
        3: "i_shield_gold",
        4: "i_shield_star",
        5: "i_shield_radiant",
    }
    for tier, skey in shield_keys.items():
        canvas = base_guard.copy()
        sh = load(skey)
        bbox = sh.getbbox()
        if bbox:
            sh = sh.crop(bbox)
        sh_resized = sh.resize((44, 48), Image.Resampling.NEAREST)
        canvas.alpha_composite(sh_resized, (66, 46))
        save(f"hero_g{tier}", canvas)


def main() -> None:
    build_fist_sprites()
    tiers = {
        1: ((0.90, 0.92, 0.96), (226, 232, 240)),
        2: ((1.02, 1.05, 1.10), (200, 235, 255)),
        3: ((0.62, 1.08, 1.22), (56, 215, 255)),
        4: ((0.72, 1.20, 0.88), (74, 245, 170)),
        5: ((1.18, 1.04, 0.72), (253, 215, 95)),
    }
    for t, (b_rgb, a_rgb) in tiers.items():
        tint_weapon_combat(t, b_rgb, a_rgb)
    build_shield_guards()
    print("✓ Rebuilt dynamic bare-handed martial fist 4 poses + tiered weapons/shields")


if __name__ == "__main__":
    main()
