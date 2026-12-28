import os
import struct
import zlib
from collections import Counter

SWF_PATH = '/Users/luopeichun/Downloads/魔塔V1.12.swf'
OUT_DIR = '/Users/luopeichun/Projects/magic-tower/swf_extracted'
os.makedirs(OUT_DIR, exist_ok=True)

with open(SWF_PATH, 'rb') as f:
    raw = f.read()

sig = raw[:3].decode('ascii', errors='replace')
version = raw[3]
file_len = struct.unpack('<I', raw[4:8])[0]
print(f'SWF sig={sig}, version={version}, uncompressed_len={file_len}')

if sig == 'CWS':
    body = zlib.decompress(raw[8:])
elif sig == 'FWS':
    body = raw[8:]
else:
    raise RuntimeError(f'Unsupported SWF signature: {sig}')

# 解析 RECT
nbits = body[0] >> 3
total_bits = 5 + nbits * 4
rect_bytes = (total_bits + 7) // 8
pos = rect_bytes
frame_rate = struct.unpack('<H', body[pos:pos+2])[0] / 256.0
frame_count = struct.unpack('<H', body[pos+2:pos+4])[0]
pos += 4
print(f'frame_rate={frame_rate}, frame_count={frame_count}')

tag_counts = Counter()
action_blocks = []
export_names = {}

def parse_tags(buf, start_pos, sprite_id=None):
    p = start_pos
    n = len(buf)
    while p + 2 <= n:
        tag_code_and_len = struct.unpack('<H', buf[p:p+2])[0]
        p += 2
        tag_type = tag_code_and_len >> 6
        tag_len = tag_code_and_len & 0x3F
        if tag_len == 0x3F:
            tag_len = struct.unpack('<I', buf[p:p+4])[0]
            p += 4
        tag_data = buf[p:p+tag_len]
        p += tag_len
        tag_counts[tag_type] += 1

        if tag_type == 0:
            break
        elif tag_type == 12:  # DoAction
            action_blocks.append((f'root_DoAction_pos{p}', tag_data))
        elif tag_type == 59:  # DoInitAction
            cid = struct.unpack('<H', tag_data[:2])[0]
            action_blocks.append((f'DoInitAction_cid{cid}', tag_data[2:]))
        elif tag_type == 39:  # DefineSprite
            cid = struct.unpack('<H', tag_data[:2])[0]
            parse_tags(tag_data, 4, sprite_id=cid)
        elif tag_type == 56:  # ExportAssets
            cnt = struct.unpack('<H', tag_data[:2])[0]
            ep = 2
            for _ in range(cnt):
                cid = struct.unpack('<H', tag_data[ep:ep+2])[0]
                ep += 2
                end = tag_data.index(b'\x00', ep)
                name = tag_data[ep:end].decode('gb18030', errors='replace')
                ep = end + 1
                export_names[cid] = name

parse_tags(body, pos)
print('Tag counts:', dict(tag_counts))
print(f'Found {len(action_blocks)} action blocks, {len(export_names)} exported assets')

# 反汇编 AVM1 字节码并输出文本，重点保留 ConstantPool、Push、SetVariable、DefineFunction、InitArray 等
OP_NAMES = {
    0x00: 'END',
    0x04: 'NextFrame',
    0x05: 'PrevFrame',
    0x06: 'Play',
    0x07: 'Stop',
    0x0A: 'Add',
    0x0B: 'Subtract',
    0x0C: 'Multiply',
    0x0D: 'Divide',
    0x0E: 'Equals',
    0x0F: 'Less',
    0x10: 'And',
    0x11: 'Or',
    0x12: 'Not',
    0x17: 'Pop',
    0x1C: 'GetVariable',
    0x1D: 'SetVariable',
    0x21: 'StringAdd',
    0x26: 'Trace',
    0x3C: 'DefineLocal',
    0x3D: 'CallFunction',
    0x3E: 'Return',
    0x40: 'NewObject',
    0x42: 'InitArray',
    0x43: 'InitObject',
    0x47: 'Add2',
    0x48: 'Less2',
    0x49: 'Equals2',
    0x4E: 'GetMember',
    0x4F: 'SetMember',
    0x50: 'Increment',
    0x51: 'Decrement',
    0x52: 'CallMethod',
    0x53: 'NewMethod',
    0x88: 'ConstantPool',
    0x96: 'Push',
    0x99: 'Jump',
    0x9D: 'If',
    0x9B: 'DefineFunction',
    0x8E: 'DefineFunction2',
}

def decode_str(b):
    for enc in ('utf-8', 'gb18030'):
        try:
            return b.decode(enc)
        except Exception:
            pass
    return b.decode('latin1', errors='replace')

def disasm_avm1(data):
    p = 0
    n = len(data)
    pool = []
    lines = []
    while p < n:
        op = data[p]
        p += 1
        if op == 0:
            break
        length = 0
        payload = b''
        if op >= 0x80:
            if p + 2 > n:
                break
            length = struct.unpack('<H', data[p:p+2])[0]
            p += 2
            payload = data[p:p+length]
            p += length

        if op == 0x88:  # ConstantPool
            cnt = struct.unpack('<H', payload[:2])[0]
            cp = 2
            pool = []
            for _ in range(cnt):
                end = payload.find(b'\x00', cp)
                if end == -1:
                    break
                pool.append(decode_str(payload[cp:end]))
                cp = end + 1
            lines.append(f'ConstantPool({len(pool)}): {pool}')
        elif op == 0x96:  # Push
            pp = 0
            vals = []
            while pp < len(payload):
                t = payload[pp]
                pp += 1
                if t == 0:  # string
                    end = payload.find(b'\x00', pp)
                    vals.append(repr(decode_str(payload[pp:end])))
                    pp = end + 1
                elif t == 1:  # float
                    vals.append(str(struct.unpack('<f', payload[pp:pp+4])[0]))
                    pp += 4
                elif t == 2:
                    vals.append('null')
                elif t == 3:
                    vals.append('undefined')
                elif t == 4:
                    vals.append(f'reg({payload[pp]})')
                    pp += 1
                elif t == 5:
                    vals.append('true' if payload[pp] else 'false')
                    pp += 1
                elif t == 6:  # double (SWF middle-endian)
                    dbytes = payload[pp+4:pp+8] + payload[pp:pp+4]
                    vals.append(str(struct.unpack('<d', dbytes)[0]))
                    pp += 8
                elif t == 7:  # int32
                    vals.append(str(struct.unpack('<i', payload[pp:pp+4])[0]))
                    pp += 4
                elif t == 8:  # pool8
                    idx = payload[pp]
                    pp += 1
                    vals.append(repr(pool[idx]) if idx < len(pool) else f'pool[{idx}]')
                elif t == 9:  # pool16
                    idx = struct.unpack('<H', payload[pp:pp+2])[0]
                    pp += 2
                    vals.append(repr(pool[idx]) if idx < len(pool) else f'pool[{idx}]')
                else:
                    break
            lines.append('Push ' + ', '.join(vals))
        elif op == 0x9B:  # DefineFunction
            end = payload.find(b'\x00')
            fname = decode_str(payload[:end])
            lines.append(f'DefineFunction {fname}')
        else:
            name = OP_NAMES.get(op, f'OP_0x{op:02x}')
            lines.append(name)
    return lines

with open(os.path.join(OUT_DIR, 'exports.txt'), 'w', encoding='utf-8') as f:
    for cid, name in sorted(export_names.items()):
        f.write(f'{cid}: {name}\n')

summary = []
for idx, (label, data) in enumerate(action_blocks):
    lines = disasm_avm1(data)
    if len(lines) > 5:
        out_file = os.path.join(OUT_DIR, f'action_{idx:03d}_{label}.txt')
        with open(out_file, 'w', encoding='utf-8') as f:
            f.write('\n'.join(lines))
        summary.append((idx, label, len(data), len(lines)))

print('Largest action blocks:')
for item in sorted(summary, key=lambda x: -x[2])[:15]:
    print(' ', item)
