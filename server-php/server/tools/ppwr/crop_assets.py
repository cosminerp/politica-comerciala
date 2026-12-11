"""Imaginile comune ale fișelor de prezentare (capacele, personalizarea, aparatul de sertizare), decupate din fișele primite."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

RAW = 'raw'  # paginile JPEG extrase cu: pdfimages -j Fisa_Produs_Doza_PET_202_-_250ml.pdf raw/202-250ml
OUT = str(__import__('pathlib').Path(__file__).resolve().parents[2] / 'resources' / 'ppwr-res')


def obj(path, box, name, thr=250, keep_all=False, min_frac=0.02, pad=0):
    im = Image.open(path).convert('RGB')
    W, H = im.size
    reg = np.asarray(im.crop((int(W * box[0]), int(H * box[1]), int(W * box[2]), int(H * box[3])))).astype(int)
    mask = reg.min(2) < thr
    lab, n = ndimage.label(mask, structure=np.ones((3, 3)))
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    big = int(np.argmax(sizes)) + 1
    sel = lab == big
    if keep_all:
        for i, s in enumerate(sizes):
            if s > sizes.max() * min_frac:
                sel |= lab == i + 1
    sel = ndimage.binary_fill_holes(ndimage.binary_closing(sel, iterations=3))
    sel = ndimage.binary_dilation(sel, iterations=2 + pad)
    ys, xs = np.where(sel)
    out = reg.copy()
    out[~sel] = 255
    out = out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    img = Image.fromarray(out.astype('uint8'))
    img.save(f'{OUT}/{name}.jpg', quality=90, optimize=True)
    print(name, img.size, os.path.getsize(f'{OUT}/{name}.jpg'))
    return img


s202 = RAW + '/202-250ml-000.jpg'
s211 = RAW + '/211-250ml-000.jpg'
# Capacele (rândul „Capace compatibile”)
obj(s202, (.06, .525, .17, .595), 'cap-202-epe')
obj(s202, (.36, .525, .46, .595), 'cap-202-fa')
obj(s202, (.65, .525, .75, .595), 'cap-202-sot')
obj(s211, (.06, .525, .19, .600), 'cap-211-epe')
obj(s211, (.50, .525, .63, .600), 'cap-211-fa')
# Personalizarea (6 imagini, fără legendă)
xs = [(.06, .21), (.205, .355), (.355, .505), (.505, .655), (.655, .805), (.805, .955)]
names = ['serigrafie-1', 'serigrafie-2', 'eticheta', 'sticker', 'sleeve-slim', 'sleeve-integral']
for (a, b), n in zip(xs, names):
    obj(s202, (a, .638, b, .775), 'pers-' + n)
# Aparatul de sertizare
obj(s202, (.76, .815, .93, .926), 'aparat-sertizare', keep_all=True, min_frac=.05)
