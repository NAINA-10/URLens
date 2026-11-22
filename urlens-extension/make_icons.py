import os
import struct
import zlib

def write_shield_png(path: str, size: int):
    rows = []
    cx, cy = size / 2.0, size / 2.0
    for y in range(size):
        row = bytearray([0])  # Filter type 0
        ny = (y - cy) / (size * 0.44)
        for x in range(size):
            nx = abs(x - cx) / (size * 0.42)
            # Shield silhouette math
            in_shield = (
                -0.88 <= ny <= 0.92
                and nx <= (0.88 if ny < 0.05 else max(0.0, 0.88 * (1.0 - ((ny - 0.05) / 0.87) ** 1.35)))
            )
            # Inner emerald checkmark badge
            in_core = in_shield and nx <= 0.45 and -0.45 <= ny <= 0.45
            if in_core:
                row.extend([16, 185, 129, 255])   # Emerald #10b981
            elif in_shield:
                row.extend([99, 102, 241, 255])   # Indigo #6366f1
            else:
                row.extend([0, 0, 0, 0])          # Transparent
        rows.append(bytes(row))

    raw = b"".join(rows)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack("!IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)

os.makedirs("icons", exist_ok=True)
for s in (16, 48, 128):
    write_shield_png(f"icons/icon{s}.png", s)
print("Generated icons/icon16.png, icons/icon48.png, and icons/icon128.png")