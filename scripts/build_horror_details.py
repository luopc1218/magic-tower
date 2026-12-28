"""
胖老鼠《魔塔 V1.12》舒适亮度 + 暗黑哥特细节贴图管线（v10）
- 从 raw_assets 无损底图重新生成舒适护眼亮度的地形与魔物（绝不压黑伤眼）
- 在保持清晰可读性的前提下，为地板与墙体手工绘制像素级阴森细节变体：
  * tile_floor_blood.png: 石板缝隙间的干涸暗红血迹与拖拽血痕
  * tile_floor_bones.png: 角落散落的森白像素头骨与枯骨残骸
  * tile_floor_chain.png: 断裂锈铁链与暗裂纹
  * tile_wall_gore.png: 挂着锈蚀铁镣铐与暗红血渍的古旧地牢砖墙
"""
from __future__ import annotations

import os
import shutil
import numpy as np
from PIL import Image, ImageEnhance

ROOT = "/Users/luopeichun/Projects/magic-tower"
RAW_V4 = os.path.join(ROOT, "raw_assets", "remake_v4")
OUT_DIR = os.path.join(ROOT, "public", "sprites")


def restore_comfortable_tiles() -> None:
    """从 raw_assets/v112_tiles_sheet.jpg 与 stairs_4dir.jpg 重新提取舒适护眼亮度的基础地形。"""
    # 1. 基础地形（8 格：wall, floor, yellow, blue, red, iron, lava, starry）
    tiles_src = os.path.join(ROOT, "raw_assets", "v112_tiles_sheet.jpg")
    im = Image.open(tiles_src).convert("RGBA")
    w, h = im.size
    names = [
        ["tile_wall", "tile_floor", "door_yellow", "door_blue"],
        ["door_red", "door_iron", "tile_lava", "tile_starry"],
    ]
    for r in range(2):
        for c in range(4):
            cell = im.crop((c * w // 4, r * h // 2, (c + 1) * w // 4, (r + 1) * h // 2))
            arr = np.array(cell, dtype=np.int16)
            rr, gg, bb = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
            is_bg = (np.minimum(rr, bb) - gg > 80) & (rr > 160) & (bb > 160) & (gg < 120)
            ys, xs = np.where(~is_bg)
            x0, y0, x1, y1 = int(xs.min()) + 2, int(ys.min()) + 2, int(xs.max()) - 2, int(ys.max()) - 2
            tile = cell.crop((x0, y0, x1, y1)).convert("RGB")
            small = tile.resize((32, 32), Image.Resampling.BILINEAR)

            # 舒适护眼的暗黑奇幻色调（不过暗、清晰区分墙体与地面）
            k = names[r][c]
            sarr = np.array(small, dtype=np.float32)
            if k == "tile_wall":
                # 古旧暗褐石砖（保留温暖棕红与冷灰地板的清晰对比，亮度舒适）
                sarr[:, :, 0] *= 0.90
                sarr[:, :, 1] *= 0.80
                sarr[:, :, 2] *= 0.76
            elif k == "tile_floor":
                # 清晰可读的冷灰石板（微降明度到舒适区间，绝不发黑）
                sarr[:, :, 0] *= 0.86
                sarr[:, :, 1] *= 0.88
                sarr[:, :, 2] *= 0.94
            elif k == "tile_lava":
                sarr[:, :, 0] = np.clip(sarr[:, :, 0] * 1.08, 0, 255)
                sarr[:, :, 1] *= 0.84
                sarr[:, :, 2] *= 0.72

            small = Image.fromarray(np.clip(sarr, 0, 255).astype(np.uint8), mode="RGB")
            q = small.quantize(colors=36, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
            q.resize((64, 64), Image.Resampling.NEAREST).save(os.path.join(OUT_DIR, f"{k}.png"))

    # 2. 四方向楼梯（从 stairs_4dir.jpg 重新提取，保持清晰舒适亮度）
    st_src = os.path.join(RAW_V4, "stairs_4dir.jpg")
    sim = Image.open(st_src).convert("RGBA")
    sw, sh = sim.size
    st_names = [
        ["stairs_up_down", "stairs_up_up", "stairs_up_left", "stairs_up_right"],
        ["stairs_down_down", "stairs_down_up", "stairs_down_left", "stairs_down_right"],
    ]
    for r in range(2):
        for c in range(4):
            cell = sim.crop((c * sw // 4, r * sh // 2, (c + 1) * sw // 4, (r + 1) * sh // 2))
            arr = np.array(cell, dtype=np.int16)
            rr, gg, bb = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
            is_bg = (np.minimum(rr, bb) - gg > 80) & (rr > 160) & (bb > 160) & (gg < 120)
            ys, xs = np.where(~is_bg)
            x0, y0, x1, y1 = int(xs.min()) + 2, int(ys.min()) + 2, int(xs.max()) - 2, int(ys.max()) - 2
            tile = cell.crop((x0, y0, x1, y1)).convert("RGB")
            small = tile.resize((40, 40), Image.Resampling.BILINEAR)
            small = ImageEnhance.Brightness(small).enhance(0.92)
            q = small.quantize(colors=40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
            q.resize((80, 80), Image.Resampling.NEAREST).save(os.path.join(OUT_DIR, f"{st_names[r][c]}.png"))
    shutil.copy2(os.path.join(OUT_DIR, "stairs_up_down.png"), os.path.join(OUT_DIR, "stairs_up.png"))
    shutil.copy2(os.path.join(OUT_DIR, "stairs_down_down.png"), os.path.join(OUT_DIR, "stairs_down.png"))
    print("✓ Restored comfortable-brightness tiles & 4-dir stairs")


def build_horror_tile_variants() -> None:
    """在 32x32 像素网格上为地板和墙体绘制更血腥阴森的哥特残骸细节（大片血泊、拖拽血印、肋骨头骨尸体残骸、墙面血手印与流血砖缝）。"""
    floor_32 = Image.open(os.path.join(OUT_DIR, "tile_floor.png")).convert("RGBA").resize((32, 32), Image.Resampling.NEAREST)
    wall_32 = Image.open(os.path.join(OUT_DIR, "tile_wall.png")).convert("RGBA").resize((32, 32), Image.Resampling.NEAREST)

    def put_px(arr: np.ndarray, pts: list[tuple[int, int]], rgba: tuple[int, int, int, int]) -> None:
        for x, y in pts:
            if 0 <= x < 32 and 0 <= y < 32:
                arr[y, x] = rgba

    dark_blood = (74, 10, 14, 255)
    mid_blood = (128, 18, 24, 255)
    bright_blood = (168, 28, 34, 255)
    edge_blood = (48, 8, 12, 255)

    # 1. tile_floor_blood: 大片凝结猩红血泊 + 飞溅血点 + 宽拖拽血痕
    fb = np.array(floor_32, dtype=np.uint8)
    for y in range(14, 26):
        for x in range(4, 18):
            d = ((x - 10.5) / 6.2) ** 2 + ((y - 20.0) / 4.8) ** 2
            if d <= 1.0:
                fb[y, x] = dark_blood if d > 0.55 else mid_blood
                if d < 0.22 and (x + y) % 2 == 0:
                    fb[y, x] = bright_blood
    # 宽拖拽血痕延伸向右上
    put_px(fb, [
        (16, 17), (17, 16), (18, 16), (19, 15), (20, 14), (21, 14), (22, 13), (23, 12),
        (17, 18), (18, 17), (19, 17), (20, 16), (21, 15), (22, 15), (24, 11),
        # 飞溅血点
        (24, 7), (25, 7), (25, 8), (6, 8), (7, 8), (8, 9), (22, 23), (23, 24), (24, 24), (26, 19), (27, 19),
    ], dark_blood)
    put_px(fb, [(17, 16), (19, 15), (21, 14), (24, 7), (23, 24), (7, 8)], mid_blood)
    put_px(fb, [(4, 21), (5, 23), (15, 22), (14, 24)], edge_blood)
    Image.fromarray(fb, mode="RGBA").resize((64, 64), Image.Resampling.NEAREST).save(
        os.path.join(OUT_DIR, "tile_floor_blood.png")
    )

    # 2. tile_floor_bones: 血泊中的森白头骨 + 胸腔肋骨残骸 + 断肢腿骨
    fn = np.array(floor_32, dtype=np.uint8)
    bone_hi = (232, 222, 202, 255)
    bone_mid = (182, 170, 150, 255)
    bone_sh = (76, 62, 58, 255)
    eye_dk = (22, 10, 14, 255)
    # 底层暗红血泊
    for y in range(11, 27):
        for x in range(8, 25):
            if ((x - 16) / 8.0) ** 2 + ((y - 19) / 7.0) ** 2 <= 1.0:
                fn[y, x] = dark_blood if (x + y) % 3 else mid_blood
    # 像素头骨（右上 x=18..25, y=5..12）
    put_px(fn, [(19, 5), (20, 5), (21, 5), (22, 5), (23, 5), (24, 5),
                (18, 6), (19, 6), (20, 6), (21, 6), (22, 6), (23, 6), (24, 6), (25, 6),
                (18, 7), (19, 7), (20, 7), (21, 7), (22, 7), (23, 7), (24, 7), (25, 7),
                (19, 8), (20, 8), (21, 8), (22, 8), (23, 8), (24, 8),
                (19, 9), (20, 9), (21, 9), (22, 9), (23, 9), (24, 9),
                (20, 10), (21, 10), (22, 10), (23, 10)], bone_mid)
    put_px(fn, [(20, 5), (21, 5), (22, 5), (19, 6), (20, 6), (21, 6), (21, 7), (21, 9)], bone_hi)
    put_px(fn, [(19, 7), (20, 7), (23, 7), (24, 7), (21, 8), (22, 8)], eye_dk)
    put_px(fn, [(20, 11), (21, 11), (22, 11), (23, 11)], bone_sh)
    # 胸腔脊柱与弯曲肋骨残骸（中下 x=10..20, y=14..23）
    for y in (15, 17, 19, 21):
        put_px(fn, [(15, y), (16, y)], bone_hi)
        put_px(fn, [(12, y), (13, y), (14, y), (17, y), (18, y), (19, y)], bone_mid)
        put_px(fn, [(11, y + 1), (20, y + 1)], bone_sh)
    # 散落染血腿骨（左下）
    put_px(fn, [(5, 22), (6, 23), (7, 23), (8, 24), (9, 24), (10, 25), (11, 25)], bone_hi)
    put_px(fn, [(4, 22), (5, 21), (11, 24), (12, 25), (11, 26)], bone_mid)
    Image.fromarray(fn, mode="RGBA").resize((64, 64), Image.Resampling.NEAREST).save(
        os.path.join(OUT_DIR, "tile_floor_bones.png")
    )

    # 3. tile_floor_chain: 染血断链、生锈刑具铁环与暗红溅血
    fc = np.array(floor_32, dtype=np.uint8)
    iron_dk = (44, 38, 42, 255)
    iron_hi = (118, 112, 120, 255)
    rust = (116, 48, 28, 255)
    put_px(fc, [(14, 15), (15, 15), (16, 16), (17, 16), (18, 17), (15, 16), (16, 17), (17, 17), (18, 18), (19, 18), (16, 18)], dark_blood)
    put_px(fc, [(16, 16), (17, 17), (18, 17)], mid_blood)
    put_px(fc, [(5, 9), (6, 9), (7, 10), (6, 11), (5, 10),
                (8, 11), (9, 11), (10, 12), (9, 13), (8, 12),
                (11, 13), (12, 13), (13, 14), (12, 15), (11, 14),
                (20, 20), (21, 20), (22, 21), (21, 22), (20, 21)], iron_dk)
    put_px(fc, [(6, 9), (9, 11), (12, 13), (21, 20)], iron_hi)
    put_px(fc, [(7, 10), (10, 12), (13, 14), (22, 21)], rust)
    Image.fromarray(fc, mode="RGBA").resize((64, 64), Image.Resampling.NEAREST).save(
        os.path.join(OUT_DIR, "tile_floor_chain.png")
    )

    # 4. tile_wall_gore: 砖墙流淌的成片血渍 + 血手印 + 染血锈铁镣铐垂链
    wg = np.array(wall_32, dtype=np.uint8)
    # 左侧从墙顶流下的多道血柱与暗红血块
    put_px(wg, [
        (4, 7), (5, 7), (6, 7), (7, 7), (8, 7), (9, 7),
        (5, 8), (6, 8), (7, 8), (8, 8),
        (5, 9), (6, 9), (7, 9), (8, 9), (9, 9),
        (5, 10), (6, 10), (7, 10), (8, 10),
        (6, 11), (7, 11), (8, 11),
        (6, 12), (7, 12), (6, 13), (7, 13), (7, 14), (7, 15), (7, 16), (6, 17), (7, 17), (7, 18), (7, 19), (7, 20),
        (10, 10), (10, 11), (10, 12), (10, 13), (10, 14),
        # 血手印（中下 x=12..16, y=16..22）
        (13, 16), (14, 16), (15, 16), (12, 17), (16, 17),
        (13, 18), (14, 18), (15, 18), (13, 19), (14, 19), (15, 19), (13, 20), (14, 20), (14, 21),
    ], dark_blood)
    put_px(wg, [(6, 8), (7, 8), (6, 10), (7, 12), (7, 15), (14, 18), (14, 19)], mid_blood)
    put_px(wg, [(7, 9), (7, 13)], bright_blood)
    # 右侧锈铁镣铐与染血垂链
    put_px(wg, [(21, 11), (22, 11), (23, 11), (20, 12), (24, 12), (20, 13), (24, 13), (21, 14), (22, 14), (23, 14),
                (22, 15), (22, 16), (22, 17), (21, 18), (23, 18), (22, 19), (22, 20), (22, 21), (22, 22), (22, 23)], (38, 34, 40, 255))
    put_px(wg, [(21, 11), (22, 11), (22, 16), (22, 20)], (126, 120, 130, 255))
    put_px(wg, [(23, 14), (22, 17), (22, 22), (21, 23), (23, 23)], dark_blood)
    Image.fromarray(wg, mode="RGBA").resize((64, 64), Image.Resampling.NEAREST).save(
        os.path.join(OUT_DIR, "tile_wall_gore.png")
    )
    print("✓ Built intensely bloody/macabre gothic horror tile variants!")


def main() -> None:
    build_horror_tile_variants()


if __name__ == "__main__":
    main()
