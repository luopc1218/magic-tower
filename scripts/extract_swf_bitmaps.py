import os
import struct
import zlib
from PIL import Image, ImageDraw

SWF_PATH = '/Users/luopeichun/Downloads/魔塔V1.12.swf'
OUT_DIR = '/Users/luopeichun/Projects/magic-tower/swf_extracted/bitmaps'
os.makedirs(OUT_DIR, exist_ok=True)

with open(SWF_PATH, 'rb') as f:
    raw = f.read()

body = zlib.decompress(raw[8:]) if raw[:3] == b'CWS' else raw[8:]
pos = (5 + (body[0] >> 3) * 4 + 7) // 8 + 4

p = pos
n = len(body)
extracted = []

def decode_lossless(data, has_alpha):
    cid, fmt, w, h = struct.unpack('<HBHH', data[:7])
    zdata = data[7:]
    if fmt == 3:  # 8-bit colormapped
        color_table_size = data[7] + 1
        raw_pixels = zlib.decompress(data[8:])
        entry_size = 4 if has_alpha else 3
        palette = []
        idx = 0
        for _ in range(color_table_size):
            if has_alpha:
                r, g, b, a = raw_pixels[idx:idx+4]
                palette.append((r, g, b, a))
            else:
                r, g, b = raw_pixels[idx:idx+3]
                palette.append((r, g, b, 255))
            idx += entry_size
        stride = (w + 3) & ~3
        img = Image.new('RGBA', (w, h))
        px = img.load()
        for y in range(h):
            row_start = idx + y * stride
            for x in range(w):
                cidx = raw_pixels[row_start + x]
                px[x, y] = palette[cidx] if cidx < len(palette) else (0, 0, 0, 0)
        return cid, img
    elif fmt == 5:  # 32-bit ARGB / XRGB
        raw_pixels = zlib.decompress(zdata)
        img = Image.new('RGBA', (w, h))
        px = img.load()
        idx = 0
        for y in range(h):
            for x in range(w):
                a, r, g, b = raw_pixels[idx:idx+4]
                idx += 4
                px[x, y] = (r, g, b, a if has_alpha else 255)
        return cid, img
    return cid, None

while p + 2 <= n:
    hdr = struct.unpack('<H', body[p:p+2])[0]
    p += 2
    t = hdr >> 6
    l = hdr & 0x3F
    if l == 0x3F:
        l = struct.unpack('<I', body[p:p+4])[0]
        p += 4
    data = body[p:p+l]
    p += l
    if t == 0:
        break
    if t in (20, 36):
        cid, img = decode_lossless(data, has_alpha=(t == 36))
        if img is not None:
            img.save(os.path.join(OUT_DIR, f'bmp_{cid:03d}_{img.width}x{img.height}.png'))
            extracted.append((cid, img))

print(f'Extracted {len(extracted)} lossless bitmaps!')

# 把所有 32x32 左右的经典小图拼成一张高清总览参考图 original_atlas.png
tiles = [(cid, im) for cid, im in extracted if im.width <= 64 and im.height <= 64]
cols = 14
rows = (len(tiles) + cols - 1) // cols
cell = 44
atlas = Image.new('RGBA', (cols * cell, rows * cell), (22, 24, 34, 255))
draw = ImageDraw.Draw(atlas)

for i, (cid, im) in enumerate(tiles):
    r = i // cols
    c = i % cols
    x0 = c * cell
    y0 = r * cell
    draw.rectangle([x0, y0, x0 + cell - 1, y0 + cell - 1], outline=(55, 60, 80, 255))
    im_show = im.resize((32, 32), Image.Resampling.NEAREST)
    atlas.paste(im_show, (x0 + 6, y0 + 2), im_show)
    draw.text((x0 + 4, y0 + 34), str(cid), fill=(240, 220, 120, 255))

atlas_path = '/Users/luopeichun/Projects/magic-tower/swf_extracted/original_atlas.png'
atlas.save(atlas_path)
print(f'Saved visual atlas ({len(tiles)} tiles) to {atlas_path}')
