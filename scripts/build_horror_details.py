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
    """在 32x32 像素网格上为地板和墙体绘制精致的哥特恐怖细节（血迹、头骨枯骨、铁镣铐与血渍）。"""
    floor_32 = Image.open(os.path.join(OUT_DIR, "tile_floor.png")).convert("RGBA").resize((32, 32), Image.Resampling.NEAREST)
    wall_32 = Image.open(os.path.join(OUT_DIR, "tile_wall.png")).convert("RGBA").resize((32, 32), Image.Resampling.NEAREST)

    def put_px(arr: np.ndarray, pts: list[tuple[int, int]], rgba: tuple[int, int, int, int]) -> None:
        for x, y in pts:
            if 0 <= x < 32 and 0 <= y < 32:
                arr[y, x] = rgba

    # 1. tile_floor_blood: 干涸暗红血迹 + 飞溅血点 + 拖拽血痕
    fb = np.array(floor_32, dtype=np.uint8)
    dark_blood = (88, 16, 20, 255)
    mid_blood = (132, 24, 28, 255)
    edge_blood = (58, 12, 16, 255)
    put_px(fb, [
        (7, 19), (8, 19), (9, 19), (10, 19),
        (6, 20), (7, 20), (8, 20), (9, 20), (10, 20), (11, 20),
        (7, 21), (8, 21), (9, 21), (10, 21), (11, 21), (12, 21),
        (8, 22), (9, 22), (10, 22), (11, 22),
        (9, 23), (10, 23),
        # 拖拽细血痕
        (13, 18), (14, 17), (15, 17), (16, 16), (18, 15),
        # 溅射血点
        (22, 10), (23, 10), (23, 11), (19, 24), (20, 24),
    ], dark_blood)
    put_px(fb, [
        (8, 20), (9, 20), (8, 21), (9, 21), (10, 21), (14, 17), (22, 10),
    ], mid_blood)
    put_px(fb, [
        (6, 21), (7, 22), (11, 19), (12, 20), (11, 22),
    ], edge_blood)
    Image.fromarray(fb, mode="RGBA").resize((64, 64), Image.Resampling.NEAREST).save(
        os.path.join(OUT_DIR, "tile_floor_blood.png")
    )

    # 2. tile_floor_bones: 角落散落的森白头骨与枯骨残骸
    fn = np.array(floor_32, dtype=np.uint8)
    bone_hi = (224, 214, 194, 255)
    bone_mid = (176, 164, 146, 255)
    bone_sh = (72, 62, 58, 255)
    eye_dk = (24, 18, 22, 255)
    # 小型像素头骨（右上角 x=19..25, y=6..12）
    put_px(fn, [(20, 6), (21, 6), (22, 6), (23, 6), (24, 6),
                (19, 7), (20, 7), (21, 7), (22, 7), (23, 7), (24, 7), (25, 7),
                (19, 8), (20, 8), (21, 8), (22, 8), (23, 8), (24, 8), (25, 8),
                (20, 9), (21, 9), (22, 9), (23, 9), (24, 9),
                (20, 10), (21, 10), (22, 10), (23, 10), (24, 10),
                (21, 11), (22, 11), (23, 11)], bone_mid)
    put_px(fn, [(20, 6), (21, 6), (22, 6), (20, 7), (21, 7), (22, 7), (23, 7), (22, 8), (22, 10)], bone_hi)
    put_px(fn, [(20, 8), (21, 8), (23, 8), (24, 8), (22, 9)], eye_dk)
    put_px(fn, [(20, 11), (24, 11), (21, 12), (22, 12), (23, 12)], bone_sh)
    # 散落腿骨与肋骨（左下 x=6..14, y=21..26）
    put_px(fn, [(7, 22), (8, 23), (9, 23), (10, 24), (11, 24), (12, 25), (13, 25)], bone_hi)
    put_px(fn, [(6, 22), (7, 21), (13, 24), (14, 25), (13, 26)], bone_mid)
    put_px(fn, [(8, 24), (9, 24), (10, 25), (11, 25), (12, 26)], bone_sh)
    # 血渍点缀在枯骨旁
    put_px(fn, [(15, 24), (16, 25), (15, 25)], (94, 18, 22, 255))
    Image.fromarray(fn, mode="RGBA").resize((64, 64), Image.Resampling.NEAREST).save(
        os.path.join(OUT_DIR, "tile_floor_bones.png")
    )

    # 3. tile_floor_chain: 断链与生锈铁环
    fc = np.array(floor_32, dtype=np.uint8)
    iron_dk = (48, 44, 48, 255)
    iron_hi = (118, 114, 122, 255)
    rust = (112, 54, 34, 255)
    put_px(fc, [(6, 10), (7, 10), (8, 11), (7, 12), (6, 11),
                (9, 12), (10, 12), (11, 13), (10, 14), (9, 13),
                (12, 14), (13, 14), (14, 15), (13, 16), (12, 15)], iron_dk)
    put_px(fc, [(7, 10), (10, 12), (13, 14)], iron_hi)
    put_px(fc, [(8, 11), (11, 13), (14, 15)], rust)
    Image.fromarray(fc, mode="RGBA").resize((64, 64), Image.Resampling.NEAREST).save(
        os.path.join(OUT_DIR, "tile_floor_chain.png")
    )

    # 4. tile_wall_gore: 砖墙上的锈铁镣铐 + 垂落铁链 + 暗红血痕
    wg = np.array(wall_32, dtype=np.uint8)
    # 墙面血痕（左侧砖缝流下）
    put_px(wg, [(6, 12), (7, 12), (6, 13), (7, 13), (7, 14), (7, 15), (6, 16), (7, 16), (7, 17), (7, 18)], (96, 18, 20, 255))
    put_px(wg, [(7, 13), (7, 15)], (138, 26, 30, 255))
    # 墙面锈铁镣铐圆环与垂链（右侧）
    put_px(wg, [(21, 13), (22, 13), (23, 13), (20, 14), (24, 14), (20, 15), (24, 15), (21, 16), (22, 16), (23, 16),
                (22, 17), (22, 18), (22, 19), (21, 20), (23, 20), (22, 21), (22, 22)], (40, 38, 44, 255))
    put_px(wg, [(21, 13), (22, 13), (22, 18), (22, 21)], (124, 120, 130, 255))
    put_px(wg, [(23, 16), (22, 19)], (118, 56, 36, 255))
    Image.fromarray(wg, mode="RGBA").resize((64, 64), Image.Resampling.NEAREST).save(
        os.path.join(OUT_DIR, "tile_wall_gore.png")
    )
    print("✓ Built gothic horror tile variants: blood, bones, chain, wall_gore")


def main() -> None:
    restore_comfortable_tiles()
    build_horror_tile_variants()


if __name__ == "__main__":
    main()
