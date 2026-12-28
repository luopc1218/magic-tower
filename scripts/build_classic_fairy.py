"""
绘制古典暗黑奇幻 / 八方旅人 16-bit 像素风格的守护仙子（npc_fairy.png）
- 彻底去除二次元大眼萌系画风，回归经典魔塔/暗黑奇幻的空灵圣洁精灵造型：
  修长身姿、淡金象牙白长袍、半透明虹彩蝉翼双翅、微光光环与古典像素五官
"""
from __future__ import annotations

import os
import numpy as np
from PIL import Image

OUT = "/Users/luopeichun/Projects/magic-tower/public/sprites/npc_fairy.png"


def main() -> None:
    # 40x40 精细像素画布 -> NEAREST 放大到 80x80，与全套角色像素粒度完全一致
    w, h = 40, 40
    arr = np.zeros((h, w, 4), dtype=np.uint8)

    def px(x: int, y: int, c: tuple[int, int, int, int]) -> None:
        if 0 <= x < w and 0 <= y < h:
            arr[y, x] = c

    def rect(x0: int, y0: int, x1: int, y1: int, c: tuple[int, int, int, int]) -> None:
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px(x, y, c)

    # 调色板（古典暗黑奇幻精灵：月银/淡金光翼 + 象牙白圣袍 + 暗紫古铜轮廓）
    INK = (24, 18, 28, 255)
    WING_OUT = (165, 190, 225, 225)
    WING_MID = (212, 228, 248, 210)
    WING_HI = (248, 246, 232, 235)
    WING_VEIN = (118, 142, 182, 230)

    HAIR_DK = (128, 86, 56, 255)
    HAIR_MD = (176, 128, 82, 255)
    HAIR_HI = (224, 188, 128, 255)

    SKIN_SH = (196, 152, 124, 255)
    SKIN = (232, 198, 170, 255)

    ROBE_DK = (112, 102, 118, 255)
    ROBE_MD = (178, 168, 174, 255)
    ROBE_HI = (232, 224, 212, 255)
    GOLD_DK = (148, 108, 46, 255)
    GOLD_HI = (234, 198, 112, 255)
    ORB_GLOW = (255, 240, 176, 255)

    # 1. 优雅修长的对称蝉翼/灵翼（左翼 x=5..17，右翼 x=22..34）
    left_upper_wing = [
        (6, 11), (7, 10), (8, 10), (9, 10), (10, 11), (11, 11), (12, 12), (13, 13), (14, 14), (15, 15),
        (7, 11), (8, 11), (9, 11), (10, 12), (11, 12), (12, 13), (13, 14), (14, 15), (15, 16), (16, 16),
        (8, 12), (9, 12), (10, 13), (11, 13), (12, 14), (13, 15), (14, 16), (15, 17),
        (9, 13), (10, 14), (11, 14), (12, 15), (13, 16), (14, 17),
        (10, 15), (11, 15), (12, 16), (13, 17),
    ]
    left_lower_wing = [
        (11, 18), (12, 18), (13, 18), (14, 18), (15, 18),
        (10, 19), (11, 19), (12, 19), (13, 19), (14, 19), (15, 19),
        (10, 20), (11, 20), (12, 20), (13, 20), (14, 20),
        (11, 21), (12, 21), (13, 21),
        (12, 22), (13, 22),
    ]
    for x, y in left_upper_wing + left_lower_wing:
        c = WING_HI if (x + y) % 5 == 0 else WING_MID
        px(x, y, c)
        px(w - 1 - x, y, c)
    # 翼脉与外缘淡青边
    for x, y in [(6, 11), (7, 10), (8, 10), (9, 10), (10, 11), (12, 13), (14, 15), (10, 19), (11, 21), (12, 22)]:
        px(x, y, WING_VEIN)
        px(w - 1 - x, y, WING_VEIN)
    for x, y in [(7, 11), (9, 11), (11, 12), (13, 14), (11, 19), (12, 20)]:
        px(x, y, WING_OUT)
        px(w - 1 - x, y, WING_OUT)

    # 2. 顶部圣洁细光环
    for x in range(17, 23):
        px(x, 4, GOLD_HI if x in (19, 20) else GOLD_DK)

    # 3. 头部与古典垂发（小头身比、优雅自然，绝非大眼二次元！）
    rect(17, 7, 22, 12, HAIR_MD)
    rect(18, 6, 21, 7, HAIR_HI)
    px(16, 9, HAIR_DK); px(23, 9, HAIR_DK)
    px(16, 10, HAIR_DK); px(23, 10, HAIR_DK)
    px(16, 11, HAIR_DK); px(23, 11, HAIR_DK)
    px(16, 12, HAIR_DK); px(23, 12, HAIR_DK)
    px(16, 13, HAIR_MD); px(23, 13, HAIR_MD)
    px(17, 13, HAIR_DK); px(22, 13, HAIR_DK)

    # 脸部（古典 1px 像素点眼，含蓄沉静）
    rect(18, 9, 21, 12, SKIN)
    px(18, 12, SKIN_SH); px(21, 12, SKIN_SH)
    px(18, 10, INK); px(21, 10, INK)  # 简洁古典 1px 眼
    px(19, 7, GOLD_HI); px(20, 7, GOLD_HI)  # 额饰

    # 4. 修长圣洁长袍（象牙白与古铜金边，飘逸下摆）
    rect(18, 13, 21, 14, SKIN_SH)
    rect(17, 14, 22, 20, ROBE_MD)
    rect(18, 14, 21, 20, ROBE_HI)
    # 金色束腰与胸饰
    rect(17, 19, 22, 19, GOLD_DK)
    px(19, 19, GOLD_HI); px(20, 19, GOLD_HI)
    px(19, 15, GOLD_HI); px(20, 15, GOLD_HI)

    # 优雅长裙摆（y=20..33，微风向左下轻拂）
    for y in range(20, 34):
        spread = (y - 20) // 4
        x0 = 17 - spread
        x1 = 22 + spread
        for x in range(x0, x1 + 1):
            if x == x0 or x == x1:
                c = ROBE_DK
            elif abs(x - 19.5) <= 1.2:
                c = ROBE_HI
            else:
                c = ROBE_MD
            px(x, y, c)
    # 裙摆底金边
    for x in range(15, 25):
        px(x, 33, GOLD_DK if x % 2 == 0 else GOLD_HI)

    # 双臂轻捧微光圣珠
    px(16, 15, ROBE_MD); px(15, 16, ROBE_MD); px(16, 17, SKIN)
    px(23, 15, ROBE_MD); px(24, 16, ROBE_MD); px(23, 17, SKIN)
    # 胸前悬浮暖金灵光微粒
    px(19, 17, ORB_GLOW); px(20, 17, ORB_GLOW)

    # 5. 外轮廓加 1px 极细暗紫哥特描边（保证在 3D 暗黑地牢中轮廓清晰）
    alpha = arr[:, :, 3] > 180
    pad = np.pad(alpha, 1, mode="constant", constant_values=False)
    dilated = pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]
    edge = dilated & (~alpha) & (arr[:, :, 3] == 0)
    arr[edge] = INK

    Image.fromarray(arr, mode="RGBA").resize((80, 80), Image.Resampling.NEAREST).save(OUT)
    print("✓ Generated classical dark-fantasy ethereal Fairy sprite ->", OUT)


if __name__ == "__main__":
    main()
