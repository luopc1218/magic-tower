"""
胖老鼠《魔塔 V1.12》暗黑哥特恐怖风像素着色管线（v8）
- 基于当前全套 HD-2D 重制高清底图，统一施加 Darkest Dungeon / 恶魔城风格的阴森哥特着色：
  1. 地形（砖墙/石地板/三色门/铁门/熔岩/星海/四方向楼梯）：压暗明度、拉深缝隙阴影、冷酷暗青石板 vs 焦褐血锈砖墙
  2. 全部 33 种魔物 + 3x3 血影/魔龙：去除糖果亮色、压深暗部轮廓、增强血红/森白/幽绿与邪恶发光瞳孔
  3. 保持勇者、NPC、道具高辨识度，同时微微融入暗黑地牢光影基调
"""
from __future__ import annotations

import os
import numpy as np
from PIL import Image, ImageEnhance

ROOT = "/Users/luopeichun/Projects/magic-tower"
OUT_DIR = os.path.join(ROOT, "public", "sprites")


def apply_curves(rgb: np.ndarray, gamma: float = 1.25, shadow_crush: float = 0.06) -> np.ndarray:
    x = np.clip(rgb / 255.0, 0.0, 1.0)
    x = np.clip((x - shadow_crush) / max(1e-5, 1.0 - shadow_crush), 0.0, 1.0)
    x = np.power(x, gamma)
    return x * 255.0


def horror_grade_tile(name: str, mode: str) -> None:
    path = os.path.join(OUT_DIR, f"{name}.png")
    if not os.path.exists(path):
        return
    im = Image.open(path).convert("RGBA")
    arr = np.array(im, dtype=np.float32)
    rgb = arr[:, :, :3]
    a = arr[:, :, 3]

    if mode == "wall":
        # 焦褐锈暗哥特砖墙：保留与冷灰地板的暖/冷强对比，但显著压暗做旧更阴森
        rgb = apply_curves(rgb, gamma=1.42, shadow_crush=0.08)
        rgb[:, :, 0] *= 0.88
        rgb[:, :, 1] *= 0.72
        rgb[:, :, 2] *= 0.64
    elif mode == "floor":
        # 潮湿阴冷深炭灰石板：压低亮度并偏冷蓝黑，突出诡异氛围与角色轮廓
        rgb = apply_curves(rgb, gamma=1.50, shadow_crush=0.10)
        rgb[:, :, 0] *= 0.68
        rgb[:, :, 1] *= 0.72
        rgb[:, :, 2] *= 0.84
    elif mode == "door":
        # 诅咒古铜/寒铁/血封大门：深沉高对比，暗部发黑、金属纹路阴冷发亮
        rgb = apply_curves(rgb, gamma=1.35, shadow_crush=0.07)
        rgb[:, :, 0] *= 0.90
        rgb[:, :, 1] *= 0.82
        rgb[:, :, 2] *= 0.84
    elif mode == "lava":
        # 地狱焦黑黑曜石岩壳 + 灼热猩红血浆岩浆
        rgb = apply_curves(rgb, gamma=1.30, shadow_crush=0.09)
        hot = rgb[:, :, 0] > 140
        rgb[hot, 0] = np.clip(rgb[hot, 0] * 1.18, 0, 255)
        rgb[hot, 1] *= 0.74
        rgb[hot, 2] *= 0.55
        rgb[~hot] *= 0.55
    elif mode == "starry":
        # 虚空黑渊 + 诡异幽紫/寒青星雾
        rgb = apply_curves(rgb, gamma=1.55, shadow_crush=0.12)
        rgb[:, :, 0] *= 0.78
        rgb[:, :, 1] *= 0.70
        rgb[:, :, 2] *= 1.05
    elif mode == "stairs_up":
        # 阴森古塔石阶：收掉刺眼阳光，改为幽暗烛光/惨白月光阶梯
        rgb = apply_curves(rgb, gamma=1.36, shadow_crush=0.07)
        rgb[:, :, 0] *= 0.88
        rgb[:, :, 1] *= 0.84
        rgb[:, :, 2] *= 0.78
    elif mode == "stairs_down":
        # 深渊下楼梯：极深冷灰石阶沉入纯黑深渊
        rgb = apply_curves(rgb, gamma=1.48, shadow_crush=0.10)
        rgb[:, :, 0] *= 0.72
        rgb[:, :, 1] *= 0.76
        rgb[:, :, 2] *= 0.88

    out = np.dstack([np.clip(rgb, 0, 255), a]).astype(np.uint8)
    Image.fromarray(out, mode="RGBA").save(path)


def horror_grade_monster(name: str) -> None:
    path = os.path.join(OUT_DIR, f"{name}.png")
    if not os.path.exists(path):
        return
    im = Image.open(path).convert("RGBA")
    arr = np.array(im, dtype=np.float32)
    h, w = arr.shape[:2]
    rgb = arr[:, :, :3]
    a = arr[:, :, 3]
    mask = a > 128

    # 1. 哥特明暗对比（压暗中暗部，保留高光锐度）
    graded = apply_curves(rgb, gamma=1.32, shadow_crush=0.06)

    # 2. 分类针对性邪恶调色（保留 100% 原版配色关系，去掉可爱糖果感）
    r, g, b = graded[:, :, 0], graded[:, :, 1], graded[:, :, 2]
    if "slime" in name:
        # 毒液绿 / 凝血红 / 焦油黑 / 腐王绿：压低粉嫩亮度，拉出湿冷黏液阴影
        graded = apply_curves(rgb, gamma=1.40, shadow_crush=0.08)
        if "green" in name or "king" in name:
            graded[:, :, 0] *= 0.76
            graded[:, :, 1] *= 0.88
            graded[:, :, 2] *= 0.68
        elif "red" in name:
            graded[:, :, 0] *= 0.96
            graded[:, :, 1] *= 0.56
            graded[:, :, 2] *= 0.58
        elif "black" in name:
            graded[:, :, 0] *= 0.68
            graded[:, :, 1] *= 0.68
            graded[:, :, 2] *= 0.78
    elif "blood_shadow" in name or "magic_dragon" in name or "red_demon" in name or "red_bat" in name:
        # 血红系魔王/巨 Boss：深猩红血肉感 + 暗黑冷影
        graded[:, :, 0] = np.clip(graded[:, :, 0] * 1.04, 0, 255)
        graded[:, :, 1] *= 0.72
        graded[:, :, 2] *= 0.74
    elif "shadow_warrior" in name:
        # 幽灵绿：诡异鬼火青绿 + 漆黑斗篷
        graded[:, :, 0] *= 0.66
        graded[:, :, 1] = np.clip(graded[:, :, 1] * 1.05, 0, 255)
        graded[:, :, 2] *= 0.88
    else:
        # 骷髅/蝙蝠/兽人/卫兵/法师/冥灵魔王：冷峻暗黑奇幻色调（微降暖黄、偏阴冷暗蓝/锈红）
        graded[:, :, 0] *= 0.88
        graded[:, :, 1] *= 0.82
        graded[:, :, 2] *= 0.90

    # 3. 底部阴影压重（从脚底向上渐暗，营造从黑暗中浮现的压迫感）
    y_grad = np.linspace(1.04, 0.74, h, dtype=np.float32)[:, None, None]
    graded = np.clip(graded * y_grad, 0, 255)

    # 4. 强化邪恶红眼/鬼火眼高光（上半身纯红或高饱和亮红像素点亮为猩红邪瞳）
    orig_r, orig_g, orig_b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    upper = np.zeros((h, w), dtype=bool)
    upper[: int(h * 0.58), :] = True
    evil_red_eye = mask & upper & (orig_r > 165) & (orig_g < 85) & (orig_b < 85)
    if np.any(evil_red_eye) and "red_" not in name and "blood_" not in name and "dragon" not in name:
        graded[evil_red_eye, 0] = 255
        graded[evil_red_eye, 1] = 36
        graded[evil_red_eye, 2] = 48

    # 5. 对深色轮廓进一步压实为哥特墨黑
    luma = graded.mean(axis=2)
    dark_ink = mask & (luma < 42)
    graded[dark_ink] *= 0.65

    out = np.dstack([np.clip(graded, 0, 255), a]).astype(np.uint8)
    res = Image.fromarray(out, mode="RGBA")
    # 轻微锐化对比
    rr, gg, bb, aa = res.split()
    c_rgb = ImageEnhance.Contrast(Image.merge("RGB", (rr, gg, bb))).enhance(1.12)
    Image.merge("RGBA", (*c_rgb.split(), aa)).save(path)


def main() -> None:
    # 1. 地形与四方向楼梯暗黑哥特化
    horror_grade_tile("tile_wall", "wall")
    horror_grade_tile("tile_floor", "floor")
    for d in ("door_yellow", "door_blue", "door_red", "door_iron"):
        horror_grade_tile(d, "door")
    horror_grade_tile("tile_lava", "lava")
    horror_grade_tile("tile_starry", "starry")
    for s in ("stairs_up", "stairs_up_down", "stairs_up_up", "stairs_up_left", "stairs_up_right"):
        horror_grade_tile(s, "stairs_up")
    for s in ("stairs_down", "stairs_down_down", "stairs_down_up", "stairs_down_left", "stairs_down_right"):
        horror_grade_tile(s, "stairs_down")
    horror_grade_tile("shop_altar", "door")
    print("✓ Applied Gothic Horror grading to all terrain, doors, altar & 4-dir stairs")

    # 2. 全部 33 种魔物暗黑恐怖化
    monsters = [
        "m_green_slime", "m_red_slime", "m_black_slime", "m_king_slime",
        "m_small_bat", "m_big_bat", "m_red_bat", "m_skeleton",
        "m_skeleton_soldier", "m_skeleton_captain", "m_orc", "m_orc_warrior",
        "m_stone_golem", "m_junior_guard", "m_senior_guard", "m_nether_guard",
        "m_gold_guard", "m_gold_captain", "m_junior_mage", "m_hemp_mage",
        "m_red_mage", "m_senior_mage", "m_spirit_mage", "m_white_samurai",
        "m_spirit_warrior", "m_dual_swordsman", "m_nether_warrior", "m_nether_captain",
        "m_shadow_warrior", "m_red_demon_lord", "m_nether_lord", "m_blood_shadow", "m_magic_dragon",
    ]
    for m in monsters:
        horror_grade_monster(m)
    print(f"✓ Applied Gothic Horror shading to all {len(monsters)} monsters & giant bosses")


if __name__ == "__main__":
    main()
