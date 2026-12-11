"""2.20.1 · Pozele din fișele de prezentare la rezoluție mare.

Pașii folosiți (o singură dată, pe calculatorul de lucru):
  1. realesrgan-ncnn-vulkan -i <poze> -o <mărite> -n realesr-animevideov3-x4 -s 4 -f png   (Real-ESRGAN, mărire ×4)
  2. python3 whiten_upscaled.py <mărite> <ieșire> 1800   (fond alb curat, accentuare ușoară, JPG calitate 91)
Rezultatul se copiază în resources/ppwr-res (aceleași nume: can-*.jpg, cap-*.jpg, pers-*.jpg, aparat-sertizare.jpg)."""
import sys, glob, os
import numpy as np
from PIL import Image, ImageFilter
src, dst, maxh = sys.argv[1], sys.argv[2], int(sys.argv[3])
for f in sorted(glob.glob(os.path.join(src, '*.png'))):
    im = Image.open(f).convert('RGB')
    a = np.asarray(im).astype(np.float32)
    border = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    a = np.clip(a * (255.0 / np.maximum(bg, 1)), 0, 255)
    # aproape alb → alb (fără să atingă reflexiile dozei)
    lum = a.mean(axis=2, keepdims=True)
    t = np.clip((lum - 253.5) / 1.5, 0, 1)
    a = a * (1 - t) + 255 * t
    im = Image.fromarray(a.round().astype(np.uint8))
    if im.height > maxh:
        im = im.resize((round(im.width * maxh / im.height), maxh), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=55, threshold=2))
    name = os.path.splitext(os.path.basename(f))[0] + '.jpg'
    im.save(os.path.join(dst, name), quality=91, optimize=True)
    print(name, im.size, 'bg', bg.round(1))
