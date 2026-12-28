import struct
import zlib

SWF_PATH = '/Users/luopeichun/Downloads/魔塔V1.12.swf'
with open(SWF_PATH, 'rb') as f:
    raw = f.read()

body = zlib.decompress(raw[8:]) if raw[:3] == b'CWS' else raw[8:]
pos = (5 + (body[0] >> 3) * 4 + 7) // 8 + 4

fonts = {}  # font_id -> list of chars
texts = []  # (cid, text)

class BitReader:
    def __init__(self, data, byte_pos=0):
        self.data = data
        self.byte_pos = byte_pos
        self.bit_pos = 0

    def read_bits(self, n):
        val = 0
        for _ in range(n):
            val = (val << 1) | ((self.data[self.byte_pos] >> (7 - self.bit_pos)) & 1)
            self.bit_pos += 1
            if self.bit_pos == 8:
                self.bit_pos = 0
                self.byte_pos += 1
        return val

    def read_sbits(self, n):
        v = self.read_bits(n)
        if n > 0 and (v & (1 << (n - 1))):
            v -= (1 << n)
        return v

    def align(self):
        if self.bit_pos != 0:
            self.bit_pos = 0
            self.byte_pos += 1

def skip_rect(buf, p):
    nbits = buf[p] >> 3
    total_bits = 5 + nbits * 4
    return p + (total_bits + 7) // 8

def skip_matrix(buf, p):
    br = BitReader(buf, p)
    if br.read_bits(1):
        nb = br.read_bits(5)
        br.read_bits(nb * 2)
    if br.read_bits(1):
        nb = br.read_bits(5)
        br.read_bits(nb * 2)
    nb = br.read_bits(5)
    br.read_bits(nb * 2)
    br.align()
    return br.byte_pos

def parse_define_font2(data):
    cid = struct.unpack('<H', data[:2])[0]
    flags = data[2]
    wide_offsets = bool(flags & 0x08)
    wide_codes = bool(flags & 0x04)
    p = 4
    name_len = data[p]
    p += 1 + name_len
    num_glyphs = struct.unpack('<H', data[p:p+2])[0]
    p += 2
    if num_glyphs == 0:
        fonts[cid] = []
        return
    offset_table_start = p
    if wide_offsets:
        code_table_offset = struct.unpack('<I', data[offset_table_start + num_glyphs * 4 : offset_table_start + (num_glyphs + 1) * 4])[0]
    else:
        code_table_offset = struct.unpack('<H', data[offset_table_start + num_glyphs * 2 : offset_table_start + (num_glyphs + 1) * 2])[0]
    cp = offset_table_start + code_table_offset
    chars = []
    for _ in range(num_glyphs):
        if wide_codes:
            code = struct.unpack('<H', data[cp:cp+2])[0]
            cp += 2
        else:
            code = data[cp]
            cp += 1
        chars.append(chr(code))
    fonts[cid] = chars

def parse_define_text(data, is_text2=False):
    cid = struct.unpack('<H', data[:2])[0]
    p = 2
    p = skip_rect(data, p)
    p = skip_matrix(data, p)
    glyph_bits = data[p]
    advance_bits = data[p + 1]
    p += 2

    cur_font = None
    out_chars = []
    while p < len(data):
        flags = data[p]
        p += 1
        if flags == 0:
            break
        if flags & 0x80:  # StyleChangeRecord
            has_font = bool(flags & 0x08)
            has_color = bool(flags & 0x04)
            has_y = bool(flags & 0x02)
            has_x = bool(flags & 0x01)
            if has_font:
                cur_font = struct.unpack('<H', data[p:p+2])[0]
                p += 2
            if has_color:
                p += 4 if is_text2 else 3
            if has_x:
                p += 2
            if has_y:
                out_chars.append('\n')
                p += 2
            if has_font:
                p += 2  # TextHeight
        else:
            count = flags & 0x7F
            br = BitReader(data, p)
            table = fonts.get(cur_font, [])
            for _ in range(count):
                gidx = br.read_bits(glyph_bits)
                br.read_sbits(advance_bits)
                if 0 <= gidx < len(table):
                    out_chars.append(table[gidx])
            br.align()
            p = br.byte_pos
    txt = ''.join(out_chars).strip()
    if txt:
        texts.append((cid, txt))

p = pos
n = len(body)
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
    elif t == 48:
        parse_define_font2(data)
    elif t == 11:
        parse_define_text(data, is_text2=False)
    elif t == 33:
        parse_define_text(data, is_text2=True)

print(f'Fonts parsed: {len(fonts)}, Texts extracted: {len(texts)}')
for cid, txt in texts:
    print(f'\n=== TEXT cid={cid} ===')
    print(txt)
