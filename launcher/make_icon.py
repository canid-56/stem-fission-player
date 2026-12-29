"""Draws launcher/app.ico: one waveform splitting into four coloured stems.  uv run --with pillow python launcher/make_icon.py"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

COLORS = ["#f472b6", "#f59e0b", "#a78bfa", "#94a3b8"]   # vocals, drums, bass, other (as in the UI)
S = 1024
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle((32, 32, S - 32, S - 32), radius=200, fill="#151821")
# left: the mixture (white bars), right: four coloured lanes
cx, cy = 330, S // 2
for i in range(7):
    x = 120 + i * 34
    h = 60 + 220 * abs(math.sin(i * 1.3 + 0.4))
    d.rounded_rectangle((x, cy - h / 2, x + 20, cy + h / 2), radius=10, fill="#e8eaf0")
for k, c in enumerate(COLORS):
    y = 230 + k * 188
    d.line([(cx + 40, cy), (cx + 170, y)], fill=c, width=26)
    for i in range(6):
        x = cx + 200 + i * 62
        h = 34 + 90 * abs(math.sin(i * (1.1 + k * 0.5) + k))
        d.rounded_rectangle((x, y - h / 2, x + 34, y + h / 2), radius=16, fill=c)
out = Path(__file__).with_name("app.ico")
img.save(out, sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
img.resize((256, 256), Image.LANCZOS).save(Path(__file__).with_name("app.png"))
print(out)
