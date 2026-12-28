import os
import random
from PIL import Image, ImageDraw

OUT_DIR = '/Users/luopeichun/Projects/magic-tower/public/sprites'
os.makedirs(OUT_DIR, exist_ok=True)
S = 64

def clamp(v):
    return max(0, min(255, int(v)))

def add_noise(img, amount=10, seed=42):
    rng = random.Random(seed)
    px = img.load()
    for y in range(S):
        for x in range(S):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            n = rng.randint(-amount, amount)
            px[x, y] = (clamp(r + n), clamp(g + n), clamp(b + n), a)

def gen_floor():
    img = Image.new('RGBA', (S, S), (34, 35, 46, 255))
    d = ImageDraw.Draw(img)
    # 4 块错落石板，带倒角高光与阴影缝隙
    stones = [
        (1, 1, 30, 30, (44, 46, 60)),
        (33, 1, 62, 30, (40, 42, 56)),
        (1, 33, 22, 62, (39, 41, 54)),
        (25, 33, 62, 62, (45, 47, 62)),
    ]
    for x0, y0, x1, y1, base in stones:
        d.rectangle([x0, y0, x1, y1], fill=base + (255,))
        # 顶左高光
        hi = tuple(clamp(c + 12) for c in base) + (255,)
        sh = tuple(clamp(c - 14) for c in base) + (255,)
        d.line([(x0, y0), (x1, y0)], fill=hi)
        d.line([(x0, y0), (x0, y1)], fill=hi)
        d.line([(x0, y1), (x1, y1)], fill=sh)
        d.line([(x1, y0), (x1, y1)], fill=sh)
    # 细微石纹裂痕与青苔点缀
    d.line([(10, 14), (16, 19), (14, 24)], fill=(26, 27, 36, 255))
    d.line([(44, 45), (50, 48), (53, 55)], fill=(26, 27, 36, 255))
    d.rectangle([30, 30, 33, 33], fill=(42, 68, 52, 255))
    add_noise(img, 6, seed=101)
    img.save(os.path.join(OUT_DIR, 'tile_floor.png'))

def gen_wall():
    img = Image.new('RGBA', (S, S), (20, 21, 30, 255))
    d = ImageDraw.Draw(img)
    # 3 层厚重立体石砖，顶面更亮，侧面略暗，营造 HD-2D 砖墙纵深
    rows = [
        (1, 19, [(1, 29), (32, 62)]),
        (22, 41, [(1, 15), (18, 46), (49, 62)]),
        (44, 62, [(1, 34), (37, 62)]),
    ]
    rng = random.Random(202)
    for y0, y1, segs in rows:
        for x0, x1 in segs:
            tone = rng.randint(-6, 8)
            base = (clamp(78 + tone), clamp(76 + tone), clamp(96 + tone))
            hi = tuple(clamp(c + 24) for c in base) + (255,)
            mid = base + (255,)
            sh = tuple(clamp(c - 26) for c in base) + (255,)
            d.rectangle([x0, y0, x1, y1], fill=mid)
            d.rectangle([x0, y0, x1, y0 + 2], fill=hi)
            d.line([(x0, y0), (x0, y1)], fill=hi)
            d.rectangle([x0, y1 - 2, x1, y1], fill=sh)
            d.line([(x1, y0), (x1, y1)], fill=sh)
    # 砖缝青苔与风化裂纹
    d.line([(24, 26), (29, 32), (27, 38)], fill=(30, 30, 42, 255))
    d.rectangle([47, 19, 51, 22], fill=(46, 82, 56, 255))
    add_noise(img, 8, seed=203)
    img.save(os.path.join(OUT_DIR, 'tile_wall.png'))

def gen_door(name, palette):
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 外门框
    d.rounded_rectangle([5, 2, 58, 61], radius=5, fill=palette['frame'], outline=(15, 16, 24, 255), width=2)
    # 门体
    d.rounded_rectangle([10, 7, 53, 58], radius=3, fill=palette['main'])
    # 四块浮雕凹板
    for (x0, y0, x1, y1) in [(14, 11, 29, 28), (34, 11, 49, 28), (14, 34, 29, 53), (34, 34, 49, 53)]:
        d.rectangle([x0, y0, x1, y1], fill=palette['dark'], outline=palette['hi'])
    # 金属装饰横梁与铆钉
    d.rectangle([10, 29, 53, 33], fill=palette['trim'])
    for rx in (13, 22, 41, 50):
        d.rectangle([rx, 30, rx + 1, 31], fill=palette['lock'])
    # 中央发光宝石锁孔
    d.ellipse([26, 25, 37, 36], fill=palette['frame'], outline=palette['lock'], width=2)
    d.ellipse([29, 28, 34, 33], fill=palette['lock'])
    add_noise(img, 5, seed=hash(name) % 1000)
    img.save(os.path.join(OUT_DIR, f'{name}.png'))

def gen_iron_gate():
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([5, 2, 58, 61], fill=(24, 28, 38, 220), outline=(10, 12, 18, 255), width=2)
    # 粗钢栅栏
    for bx in range(11, 56, 9):
        d.rectangle([bx, 4, bx + 4, 59], fill=(95, 108, 128, 255))
        d.line([(bx, 4), (bx, 59)], fill=(165, 180, 202, 255))
        d.line([(bx + 4, 4), (bx + 4, 59)], fill=(45, 52, 66, 255))
    for by in (16, 44):
        d.rectangle([6, by, 57, by + 5], fill=(75, 86, 104, 255))
        d.line([(6, by), (57, by)], fill=(155, 170, 192, 255))
    # 中央封印金徽
    d.ellipse([24, 24, 39, 39], fill=(127, 29, 29, 255), outline=(250, 204, 21, 255), width=2)
    d.ellipse([29, 29, 34, 34], fill=(253, 224, 71, 255))
    add_noise(img, 4, seed=404)
    img.save(os.path.join(OUT_DIR, 'door_iron.png'))

gen_floor()
gen_wall()
gen_door('door_yellow', {
    'frame': (102, 54, 14, 255),
    'main': (196, 122, 24, 255),
    'dark': (146, 82, 16, 255),
    'hi': (245, 192, 66, 255),
    'trim': (120, 68, 18, 255),
    'lock': (254, 240, 138, 255),
})
gen_door('door_blue', {
    'frame': (23, 42, 92, 255),
    'main': (45, 102, 206, 255),
    'dark': (30, 68, 152, 255),
    'hi': (118, 178, 252, 255),
    'trim': (35, 62, 125, 255),
    'lock': (224, 242, 254, 255),
})
gen_door('door_red', {
    'frame': (92, 18, 26, 255),
    'main': (188, 38, 48, 255),
    'dark': (132, 22, 32, 255),
    'hi': (248, 118, 124, 255),
    'trim': (128, 32, 24, 255),
    'lock': (254, 226, 226, 255),
})
gen_iron_gate()
print('✅ Generated HD-2D 64x64 stone walls, flagstones, and embossed doors!')
