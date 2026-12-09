"""Regenerates the app icons from assets/brand/logo.png: white square, logo centred with padding (maskable gets a larger safe zone)."""
from PIL import Image

base = 'D:/ccpl team b/UI-UX/assets/'
logo = Image.open(base + 'brand/logo.png').convert('RGBA')


def make(size, pad, name):
    canvas = Image.new('RGBA', (size, size), (255, 255, 255, 255))
    inner = int(size * (1 - 2 * pad))
    mark = logo.resize((inner, inner), Image.LANCZOS)
    canvas.alpha_composite(mark, ((size - inner) // 2, (size - inner) // 2))
    canvas.convert('RGB').save(base + 'icons/' + name, optimize=True)
    print('wrote', name, size)


for size, name, pad in [(32, 'icon-32.png', 0.06), (180, 'icon-180.png', 0.10), (192, 'icon-192.png', 0.10), (512, 'icon-512.png', 0.10), (512, 'maskable-512.png', 0.22), (256, 'logo-mark.png', 0.04)]:
    make(size, pad, name)
