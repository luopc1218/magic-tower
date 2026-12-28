import os
import struct
import zlib

SWF_PATH = '/Users/luopeichun/Downloads/魔塔V1.12.swf'
OUT_DIR = '/Users/luopeichun/Projects/magic-tower/public/sfx'
os.makedirs(OUT_DIR, exist_ok=True)

with open(SWF_PATH, 'rb') as f:
    raw = f.read()

body = zlib.decompress(raw[8:]) if raw[:3] == b'CWS' else raw[8:]
nbits = body[0] >> 3
pos = (5 + nbits * 4 + 7) // 8 + 4

sounds = {}
exports = {}

p = pos
n = len(body)
while p + 2 <= n:
    tag_code_and_len = struct.unpack('<H', body[p:p+2])[0]
    p += 2
    tag_type = tag_code_and_len >> 6
    tag_len = tag_code_and_len & 0x3F
    if tag_len == 0x3F:
        tag_len = struct.unpack('<I', body[p:p+4])[0]
        p += 4
    data = body[p:p+tag_len]
    p += tag_len
    if tag_type == 0:
        break
    elif tag_type == 14:  # DefineSound
        cid = struct.unpack('<H', data[:2])[0]
        flags = data[2]
        fmt = (flags >> 4) & 0x0F
        rate_code = (flags >> 2) & 0x03
        is_16bit = (flags >> 1) & 0x01
        is_stereo = flags & 0x01
        sample_count = struct.unpack('<I', data[3:7])[0]
        payload = data[7:]
        sounds[cid] = (fmt, rate_code, is_16bit, is_stereo, sample_count, payload)
    elif tag_type == 56:  # ExportAssets
        cnt = struct.unpack('<H', data[:2])[0]
        ep = 2
        for _ in range(cnt):
            cid = struct.unpack('<H', data[ep:ep+2])[0]
            ep += 2
            end = data.index(b'\x00', ep)
            name = data[ep:end].decode('gb18030', errors='replace')
            ep = end + 1
            exports[cid] = name

FMT_NAMES = {0: 'raw', 1: 'adpcm', 2: 'mp3', 3: 'uncompressed_le', 6: 'nellymoser'}
RATES = {0: 5512, 1: 11025, 2: 22050, 3: 44100}

for cid, info in sorted(sounds.items()):
    fmt, rate_code, is_16bit, is_stereo, sample_count, payload = info
    name = exports.get(cid, f'sound_{cid}')
    rate = RATES.get(rate_code, 22050)
    dur = sample_count / float(rate) if rate else 0
    print(f'cid={cid:2d} name={name:10s} fmt={FMT_NAMES.get(fmt, fmt)} rate={rate}Hz ch={2 if is_stereo else 1} dur={dur:.2f}s bytes={len(payload)}')
    if fmt == 2:  # MP3 (skip 2-byte SeekSamples)
        out_path = os.path.join(OUT_DIR, f'{name}.mp3')
        with open(out_path, 'wb') as out:
            out.write(payload[2:])
    elif fmt in (0, 3):  # PCM -> WAV
        import wave
        out_path = os.path.join(OUT_DIR, f'{name}.wav')
        with wave.open(out_path, 'wb') as wf:
            wf.setnchannels(2 if is_stereo else 1)
            wf.setsampwidth(2 if is_16bit else 1)
            wf.setframerate(rate)
            wf.writeframes(payload)
