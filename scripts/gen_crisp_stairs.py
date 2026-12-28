import os
from PIL import Image, ImageDraw

OUT_DIR = '/Users/luopeichun/Projects/magic-tower/public/sprites'

def draw_angled_stairs_up():
    """经典《勇者斗恶龙》/ 日式 JRPG 45° 斜向立体上楼梯（32x32 -> 64x64）"""
    img = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 底部石板底座阴影
    d.rectangle([2, 26, 30, 30], fill=(16, 18, 28, 220))

    # 右侧厚重立体石壁侧墙（从左下斜向右上逐级升高，极具三维透视感！）
    # 5 级斜向右上方爬升的厚重暖砂岩台阶
    steps = [
        (3, 22, 11, 28),   # 最低阶
        (7, 18, 16, 28),
        (11, 14, 21, 28),
        (15, 10, 26, 28),
        (19, 6, 30, 28),   # 最高阶平台
    ]
    for i, (x0, y0, x1, y1) in enumerate(steps):
        # 台阶侧面石壁（由下到上渐亮，带砖纹）
        side_col = (88 + i * 12, 78 + i * 10, 68 + i * 8, 255)
        front_col = (128 + i * 14, 114 + i * 12, 94 + i * 9, 255)
        top_col = (198 + i * 12, 180 + i * 12, 138 + i * 10, 255)
        hi_col = (248, 234, 186, 255)

        # 侧面主体
        d.rectangle([x0, y0 + 3, x1, y1], fill=side_col, outline=(22, 20, 28, 255))
        # 正面立面
        d.rectangle([x0, y0 + 2, x0 + 6, y1 - 1], fill=front_col)
        # 顶面踏板
        d.rectangle([x0, y0, x1, y0 + 3], fill=top_col, outline=(28, 24, 30, 255))
        # 踏板高光边
        d.line([(x0 + 1, y0 + 1), (x1 - 1, y0 + 1)], fill=hi_col)

    # 最高平台上的金色圣光微辉 + 栏杆装饰柱
    d.rectangle([20, 3, 29, 5], fill=(254, 240, 138, 200))
    d.rectangle([22, 1, 27, 3], fill=(255, 251, 220, 160))
    # 底部砖缝点缀
    for bx in (10, 16, 22, 27):
        d.line([(bx, 20), (bx, 27)], fill=(48, 42, 46, 180))

    final = img.resize((64, 64), Image.Resampling.NEAREST)
    final.save(os.path.join(OUT_DIR, 'stairs_up.png'))

def draw_angled_stairs_down():
    """经典《勇者斗恶龙》/ 日式 JRPG 立体下沉暗黑地牢石阶（32x32 -> 64x64）"""
    img = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 外部厚重暗石井框（像真正挖进地面的地下入口！）
    d.rectangle([2, 2, 29, 29], fill=(12, 16, 28, 255), outline=(8, 10, 18, 255))
    # 顶边与左边石砌框沿（厚重立体石沿）
    d.rectangle([2, 2, 29, 6], fill=(96, 104, 124, 255))
    d.line([(2, 2), (29, 2)], fill=(156, 166, 188, 255))
    d.line([(2, 6), (29, 6)], fill=(38, 44, 58, 255))

    d.rectangle([2, 2, 6, 29], fill=(82, 90, 110, 255))
    d.line([(2, 2), (2, 29)], fill=(142, 152, 174, 255))
    d.line([(6, 6), (6, 29)], fill=(32, 38, 52, 255))

    # 右边与底边矮石沿
    d.rectangle([26, 6, 29, 29], fill=(64, 72, 90, 255))
    d.rectangle([6, 26, 29, 29], fill=(72, 80, 98, 255))

    # 内部从左上向右下逐级深入黑暗的 5 级斜向阶梯！
    for i in range(5):
        x0 = 7 + i * 3
        y0 = 7 + i * 3
        x1 = 25
        y1 = 25
        shade = max(14, 110 - i * 20)
        d.rectangle([x0, y0, x1, y1], fill=(shade, shade + 10, shade + 26, 255))
        d.line([(x0, y0), (x1, y0)], fill=(shade + 35, shade + 45, shade + 65, 255))
        d.line([(x0, y0), (x0, y1)], fill=(shade + 25, shade + 35, shade + 55, 255))

    # 最深处幽蓝黑暗洞口
    d.rectangle([20, 20, 25, 25], fill=(8, 14, 28, 255))
    d.rectangle([21, 21, 24, 24], fill=(22, 56, 102, 255))

    final = img.resize((64, 64), Image.Resampling.NEAREST)
    final.save(os.path.join(OUT_DIR, 'stairs_down.png'))

draw_angled_stairs_up()
draw_angled_stairs_down()
print('✅ Generated classic Dragon-Quest style 45° angled stairs_up.png & stairs_down.png!')
