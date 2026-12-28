import os
from PIL import Image, ImageDraw, ImageEnhance

SPRITES_DIR = '/Users/luopeichun/Projects/magic-tower/public/sprites'

def clamp(v):
    return max(0, min(255, int(v)))

def polish_wall_and_floor():
    # 1. 地板：压暗、降噪、偏冷深炭蓝灰，作为沉稳舞台底色，与墙体彻底拉开明暗层次！
    floor_path = os.path.join(SPRITES_DIR, 'tile_floor.png')
    if os.path.exists(floor_path):
        img = Image.open(floor_path).convert('RGBA')
        img = ImageEnhance.Brightness(img).enhance(0.54)
        img = ImageEnhance.Contrast(img).enhance(0.85)
        px = img.load()
        for y in range(img.height):
            for x in range(img.width):
                r, g, b, a = px[x, y]
                # 微微偏冷深石板色调
                px[x, y] = (clamp(r * 0.88), clamp(g * 0.92), clamp(b * 1.05), a)
        # 四周极细微接缝暗线
        d = ImageDraw.Draw(img)
        d.rectangle([0, 0, 63, 63], outline=(14, 16, 24, 150), width=1)
        img.save(floor_path)

    # 2. 墙体：提亮、偏暖岩灰棕、加强立体厚石顶盖与底部深色墙基，一眼区分墙与地！
    wall_path = os.path.join(SPRITES_DIR, 'tile_wall.png')
    if os.path.exists(wall_path):
        img = Image.open(wall_path).convert('RGBA')
        img = ImageEnhance.Brightness(img).enhance(1.22)
        img = ImageEnhance.Contrast(img).enhance(1.18)
        px = img.load()
        for y in range(img.height):
            for x in range(img.width):
                r, g, b, a = px[x, y]
                # 偏暖古堡石材色调（暖灰褐 vs 地板冷炭蓝，色相+明度双分离！）
                r2 = clamp(r * 1.10 + 10)
                g2 = clamp(g * 1.03 + 5)
                b2 = clamp(b * 0.90)
                # 顶部 9px 做石墙顶面高光帽檐
                if y < 9:
                    boost = 1.28 if y < 3 else 1.15
                    r2 = clamp(r2 * boost)
                    g2 = clamp(g2 * boost)
                    b2 = clamp(b2 * boost)
                # 底部 6px 做厚重墙基阴影
                elif y >= 58:
                    r2 = clamp(r2 * 0.58)
                    g2 = clamp(g2 * 0.58)
                    b2 = clamp(b2 * 0.62)
                px[x, y] = (r2, g2, b2, a)
        d = ImageDraw.Draw(img)
        # 顶盖亮边线 + 顶盖下沿刻槽 + 底部深描边
        d.line([(0, 0), (63, 0)], fill=(215, 205, 190, 230), width=2)
        d.line([(0, 9), (63, 9)], fill=(28, 24, 22, 220), width=2)
        d.line([(0, 63), (63, 63)], fill=(12, 10, 14, 255), width=2)
        img.save(wall_path)

    print('✅ Polished wall (warm bright stone cap) vs floor (deep cool slate)!')

def enhance_hero_stride_frames():
    """
    让侧身行走的帧 1 与帧 3 在下半身腿部与披风有清晰可辨的交替迈腿差异，
    同时确保正面/背面迈步帧与站立帧保持流畅一致的步态过渡。
    """
    for direction in ('left', 'right'):
        f1_path = os.path.join(SPRITES_DIR, f'hero_{direction}_1.png')
        f3_path = os.path.join(SPRITES_DIR, f'hero_{direction}_3.png')
        f0_path = os.path.join(SPRITES_DIR, f'hero_{direction}_0.png')
        if not (os.path.exists(f1_path) and os.path.exists(f0_path)):
            continue

        # 帧 1：大步前迈（下半身略微拉开步幅）
        # 帧 3：反脚迈步（基于站立帧的上半身 + 水平镜像下半身腿部，形成真实的左右脚交替视觉！）
        base = Image.open(f0_path).convert('RGBA')
        stride = Image.open(f1_path).convert('RGBA')

        # 提取 stride 的下半身 (y=44..64) 做水平镜像作为反脚迈步帧
        f3 = base.copy()
        legs = stride.crop((0, 44, 64, 64)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        # 上半身微降 1px 配合迈步重心
        upper = stride.crop((0, 0, 64, 44))
        f3 = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
        f3.paste(upper, (0, 1), upper)
        f3.paste(legs, (0, 44), legs)
        f3.save(f3_path)

    # 正面/背面：用帧 0（带完整宝剑）的上半身 + 帧 1/3 的左右迈腿下半身，彻底补回缺失的宝剑且保留清晰迈腿！
    for direction in ('down', 'up'):
        f0_path = os.path.join(SPRITES_DIR, f'hero_{direction}_0.png')
        f1_path = os.path.join(SPRITES_DIR, f'hero_{direction}_1.png')
        f3_path = os.path.join(SPRITES_DIR, f'hero_{direction}_3.png')
        if not (os.path.exists(f0_path) and os.path.exists(f1_path) and os.path.exists(f3_path)):
            continue
        f0 = Image.open(f0_path).convert('RGBA')
        f1 = Image.open(f1_path).convert('RGBA')
        f3 = Image.open(f3_path).convert('RGBA')

        # 帧 1：f0 完整持剑上半身（下沉 1px）+ f1 迈左腿下半身
        new_f1 = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
        new_f1.paste(f0.crop((0, 0, 64, 45)), (0, 1))
        new_f1.paste(f1.crop((0, 45, 64, 64)), (0, 45))
        new_f1.save(f1_path)

        # 帧 3：f0 完整持剑上半身（下沉 1px）+ f1 下半身镜像（明确迈右腿！）
        new_f3 = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
        new_f3.paste(f0.crop((0, 0, 64, 45)), (0, 1))
        right_leg = f1.crop((0, 45, 64, 64)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        new_f3.paste(right_leg, (0, 45))
        new_f3.save(f3_path)

    print('✅ Enhanced 4-direction hero alternating leg-stride frames with consistent sword!')

if __name__ == '__main__':
    polish_wall_and_floor()
