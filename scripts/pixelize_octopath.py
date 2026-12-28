import os
from PIL import Image, ImageEnhance

SPRITES_DIR = '/Users/luopeichun/Projects/magic-tower/public/sprites'

def pixelize_sprite(path: str, pixel_grid: int, out_size: int, max_colors: int, is_tile: bool):
    """
    将高清贴图转化为《八方旅人》风格的锐利像素艺术：
    1. 下采样至逻辑像素分辨率（如 32x32），提取清晰像素块结构
    2. 硬二值化透明边缘（杜绝半透明模糊毛边）
    3. 复古有限调色板量化（Median Cut），增强像素美术的色块质感与锐利度
    4. 使用 NEAREST 整数倍放大输出，保留每一个清晰像素颗粒
    """
    img = Image.open(path).convert('RGBA')
    img = ImageEnhance.Contrast(img).enhance(1.12)
    img = ImageEnhance.Color(img).enhance(1.08)

    # 下采样到逻辑像素网格
    small = img.resize((pixel_grid, pixel_grid), Image.Resampling.BILINEAR)

    # 提取硬边缘 Alpha 遮罩（非 tile 角色/道具/怪物彻底清除半透明抗锯齿）
    r, g, b, a = small.split()
    if is_tile:
        hard_a = Image.new('L', (pixel_grid, pixel_grid), 255)
    else:
        hard_a = a.point(lambda v: 255 if v >= 115 else 0)

    # RGB 量化到有限复古色板（保留丰富明暗层次但形成明显像素色阶）
    rgb = Image.merge('RGB', (r, g, b))
    quantized = rgb.quantize(colors=max_colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')

    qr, qg, qb = quantized.split()
    pixel_rgba = Image.merge('RGBA', (qr, qg, qb, hard_a))

    # NEAREST 锐利放大，绝不模糊
    final_img = pixel_rgba.resize((out_size, out_size), Image.Resampling.NEAREST)
    final_img.save(path)

def main():
    count = 0
    for fname in sorted(os.listdir(SPRITES_DIR)):
        if not fname.endswith('.png'):
            continue
        path = os.path.join(SPRITES_DIR, fname)

        if fname.startswith('hero_combat_'):
            # 战斗大图：48x48 逻辑像素 -> 144x144 (3x 锐利像素块)
            pixelize_sprite(path, pixel_grid=48, out_size=144, max_colors=28, is_tile=False)
        elif fname.startswith(('tile_', 'door_', 'stairs_')):
            # 场景砖墙/地板/门/熔岩/星海/楼梯：32x32 逻辑像素 -> 64x64 (2x 锐利像素块)
            pixelize_sprite(path, pixel_grid=32, out_size=64, max_colors=22, is_tile=True)
        elif fname.startswith('i_'):
            # 道具：24x24 逻辑像素 -> 48x48 (更紧凑经典的 16-bit 像素图标感)
            pixelize_sprite(path, pixel_grid=24, out_size=48, max_colors=18, is_tile=False)
        else:
            # 角色、NPC、魔物、祭坛、楼梯：32x32 逻辑像素 -> 64x64 (2x 锐利像素块)
            pixelize_sprite(path, pixel_grid=32, out_size=64, max_colors=24, is_tile=False)
        count += 1

    print(f'✅ Converted {count} sprites to crisp Octopath-style HD-2D pixel art!')

if __name__ == '__main__':
    main()
