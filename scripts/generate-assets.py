import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "public"
FONT = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "J": ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
    "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    ".": ["00000", "00000", "00000", "00000", "00000", "00110", "00110"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    ":": ["00000", "00110", "00110", "00000", "00110", "00110", "00000"],
    " ": ["00000"] * 7,
}


class Canvas:
    def __init__(self, width, height, color=(255, 245, 247, 255)):
        self.width, self.height = width, height
        self.pixels = bytearray(color * (width * height))

    def pixel(self, x, y, color):
        if 0 <= x < self.width and 0 <= y < self.height:
            i = (y * self.width + x) * 4
            self.pixels[i:i + 4] = bytes(color)

    def rect(self, x, y, w, h, color):
        for yy in range(max(0, y), min(self.height, y + h)):
            start = (yy * self.width + max(0, x)) * 4
            end = (yy * self.width + min(self.width, x + w)) * 4
            self.pixels[start:end] = bytes(color) * ((end - start) // 4)

    def round_rect(self, x, y, w, h, radius, color):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                dx = max(x + radius - xx, 0, xx - (x + w - radius - 1))
                dy = max(y + radius - yy, 0, yy - (y + h - radius - 1))
                if dx * dx + dy * dy <= radius * radius:
                    self.pixel(xx, yy, color)

    def text(self, x, y, value, scale, color):
        cursor = x
        for letter in value.upper():
            glyph = FONT.get(letter, FONT[" "])
            for row, pattern in enumerate(glyph):
                for col, bit in enumerate(pattern):
                    if bit == "1":
                        self.rect(cursor + col * scale, y + row * scale, scale, scale, color)
            cursor += 6 * scale

    def png(self):
        rows = []
        width_bytes = self.width * 4
        for y in range(self.height):
            rows.append(b"\x00" + self.pixels[y * width_bytes:(y + 1) * width_bytes])

        def chunk(name, data):
            return struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data) & 0xFFFFFFFF)

        return (
            b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", struct.pack(">2I5B", self.width, self.height, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(b"".join(rows), 9))
            + chunk(b"IEND", b"")
        )


def gift_box(canvas, x, y, size, color):
    canvas.round_rect(x, y + size // 4, size, size * 3 // 4, size // 12, color)
    canvas.rect(x + size * 43 // 100, y + size // 4, size * 14 // 100, size * 3 // 4, (255, 255, 255, 230))
    canvas.round_rect(x - size // 16, y + size // 5, size + size // 8, size // 6, size // 18, (255, 184, 0, 255))
    canvas.round_rect(x + size * 31 // 100, y, size * 19 // 100, size // 4, size // 10, (255, 184, 0, 255))
    canvas.round_rect(x + size * 50 // 100, y, size * 19 // 100, size // 4, size // 10, (255, 184, 0, 255))


def make_icon(size=512):
    s = size / 512
    scale = lambda value: max(1, round(value * s))
    c = Canvas(size, size, (255, 45, 85, 255))
    c.round_rect(scale(28), scale(28), scale(456), scale(456), scale(104), (255, 45, 85, 255))
    gift_box(c, scale(84), scale(150), scale(175), (22, 163, 74, 255))
    gift_box(c, scale(258), scale(203), scale(166), (255, 184, 0, 255))
    c.round_rect(scale(211), scale(210), scale(94), scale(24), scale(12), (255, 255, 255, 255))
    c.round_rect(scale(246), scale(175), scale(24), scale(94), scale(12), (255, 255, 255, 255))
    return c.png()


def make_og():
    c = Canvas(1200, 630)
    for y in range(c.height):
        t = y / c.height
        col = (int(255 - 4 * t), int(245 - 13 * t), int(247 - 8 * t), 255)
        c.rect(0, y, c.width, 1, col)
    c.round_rect(66, 54, 1068, 522, 42, (255, 255, 255, 235))
    c.round_rect(716, 88, 352, 438, 44, (255, 240, 216, 255))
    gift_box(c, 756, 254, 176, (255, 45, 85, 255))
    gift_box(c, 895, 190, 130, (22, 163, 74, 255))
    c.text(140, 171, "GIFTMATE.", 12, (11, 11, 20, 255))
    c.text(140, 303, "FIND YOUR", 8, (255, 45, 85, 255))
    c.text(140, 383, "GIFTMATE.", 8, (255, 45, 85, 255))
    c.round_rect(140, 489, 102, 8, 4, (255, 184, 0, 255))
    c.text(260, 483, "THE CREATIVE QUBE STUDIOS", 2, (94, 91, 100, 255))
    return c.png()


OUT.mkdir(parents=True, exist_ok=True)
icon_png = make_icon()
(OUT / "icon.png").write_bytes(icon_png)
(OUT / "og-image.png").write_bytes(make_og())
favicon_png = make_icon(256)
ico_header = struct.pack("<HHH", 0, 1, 1)
ico_entry = struct.pack("<BBBBHHII", 0, 0, 0, 0, 1, 32, len(favicon_png), 22)
(OUT / "favicon.ico").write_bytes(ico_header + ico_entry + favicon_png)
