"""
胖老鼠《魔塔 V1.12》多阶装备外观战斗精灵生成器
- 生成 0 阶空手拳击 4 帧（hero_fist_windup / smear / follow / guard）
- 生成 1~5 阶不同宝剑的 3 帧攻击动作（hero_w{1..5}_{windup,smear,follow}），
  每阶拥有独特的剑刃色彩与专属挥斩剑光弧（铁剑银白、钢剑寒银、青锋青蓝、圣光翠金、星光金紫）
- 生成 0~5 阶防具格挡动作（hero_g{0..5}）：0 阶双臂格挡无盾，1~5 阶举起对应阶位的真实重制盾牌！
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


def build_fist_sprites() -> None:
    """基于同人设右向 HD-2D 勇者（80x80 -> 128x128 统一比例基线），构建 4 帧空手拳击动作。"""
    stand = load("hero_right_0")
    stride_a = load("hero_right_1")
    stride_b = load("hero_right_3")

    def place_hero(src: Image.Image, dx: int = 0, dy: int = 0) -> Image.Image:
        # 80x80 精灵放大 1.3x -> 104x104，脚底对齐在 y=120，与 128x128 持剑战斗勇者头身比一致
        up = src.resize((104, 104), Image.Resampling.NEAREST)
        canvas = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
        canvas.alpha_composite(up, (12 + dx, 18 + dy))
        return canvas

    # 1. 空手蓄力（略微后撤收拳）
    c_wind = place_hero(stride_a, dx=-6, dy=2)
    save("hero_fist_windup", c_wind)

    # 2. 空手重拳突进 + 锐利像素拳风冲击波（直接从前伸的棕色皮手套发出，自然不生硬）
    c_smear = place_hero(stride_b, dx=10, dy=0)
    arr = np.array(c_smear, dtype=np.uint8)
    yy, xx = np.ogrid[:128, :128]
    dist = np.sqrt((xx - 86) ** 2 + (yy - 70) ** 2)
    ang = np.degrees(np.arctan2(yy - 70, xx - 86))
    outer = (dist >= 12) & (dist <= 22) & (ang >= -55) & (ang <= 55)
    inner = (dist >= 15) & (dist <= 19) & (ang >= -45) & (ang <= 45)
    arr[outer] = [251, 191, 36, 210]
    arr[inner] = [254, 249, 195, 248]
    save("hero_fist_smear", Image.fromarray(arr, mode="RGBA"))

    # 3. 空手收拳
    c_follow = place_hero(stride_b, dx=4, dy=1)
    save("hero_fist_follow", c_follow)

    # 4. 空手无盾格挡（稳固自然防御架势，干净无盾）
    c_guard = place_hero(stand, dx=-4, dy=2)
    save("hero_fist_guard", c_guard)
    save("hero_g0", c_guard)


def tint_weapon_combat(tier: int, blade_rgb: tuple[float, float, float], arc_rgb: tuple[float, float, float]) -> None:
    """基于 128x128 持剑战斗底图，精准为剑刃与挥斩光弧染色，生成 1~5 阶专属武器攻击动画。"""
    for pose in ("windup", "smear", "follow"):
        im = load(f"hero_combat_{pose}")
        arr = np.array(im, dtype=np.float32)
        h, w = arr.shape[:2]
        a = arr[:, :, 3] > 128
        r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

        # 精准定位剑光弧（smear 右侧青白高亮弧）
        if pose == "smear":
            arc_mask = a & (np.arange(w)[None, :] > 78) & ((b > 175) | ((r > 180) & (g > 200)))
            luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0
            arr[arc_mask, 0] = np.clip(luma[arc_mask] * arc_rgb[0], 0, 255)
            arr[arc_mask, 1] = np.clip(luma[arc_mask] * arc_rgb[1], 0, 255)
            arr[arc_mask, 2] = np.clip(luma[arc_mask] * arc_rgb[2], 0, 255)

        # 定位伸出体外的剑刃区域进行阶位材质着色
        xs = np.arange(w)[None, :]
        ys = np.arange(h)[:, None]
        if pose == "windup":
            # 严格限定在头顶左上方斜剑刃区域，绝不沾染头发与脸部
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
        # 缩放到与原格挡盾牌一致的 44x48 尺寸并精准覆盖原盾位
        sh_resized = sh.resize((44, 48), Image.Resampling.NEAREST)
        canvas.alpha_composite(sh_resized, (66, 46))
        save(f"hero_g{tier}", canvas)


def main() -> None:
    build_fist_sprites()
    # 1: 铁剑（冷铁灰） 2: 钢剑（亮钢银） 3: 青锋剑（青蓝剑气） 4: 圣光剑（翠金圣光） 5: 星光神剑（星辉金紫）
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
    print("✓ Built Tier 0 bare-handed fist poses + Tier 1-5 weapon combat poses + Tier 0-5 shield guard poses")


if __name__ == "__main__":
    main()
