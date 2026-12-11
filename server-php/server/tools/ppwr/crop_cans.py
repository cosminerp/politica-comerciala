"""Decupează fotografia dozei din fișele primite (pagina JPEG 300 dpi): doar doza (cea mai mare formă),
fără cotele roșii, textele și liniile punctate; fundal alb, margini strânse pe conturul dozei."""
import glob, os
import numpy as np
from PIL import Image
from scipy import ndimage

RAW = 'raw'  # paginile JPEG extrase cu: pdfimages -j Fisa_Produs_Doza_PET_202_-_250ml.pdf raw/202-250ml
OUT = str(__import__('pathlib').Path(__file__).resolve().parents[2] / 'resources' / 'ppwr-res')

for f in sorted(glob.glob(RAW + '/2*-*ml-000.jpg')):
    name = os.path.basename(f).replace('-000.jpg', '').replace('ml', '')
    im = Image.open(f).convert('RGB')
    W, H = im.size
    reg = np.asarray(im.crop((int(W * .05), int(H * .16), int(W * .42), int(H * .475)))).astype(int)
    r, g, b = reg[..., 0], reg[..., 1], reg[..., 2]
    reddish = (r - g > 25) & (r - b > 20)
    mask = (reg.min(2) < 252) & ~reddish
    lab, n = ndimage.label(mask, structure=np.ones((3, 3)))
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    can = lab == (int(np.argmax(sizes)) + 1)
    can = ndimage.binary_fill_holes(ndimage.binary_closing(can, iterations=3))
    can = ndimage.binary_dilation(can, iterations=2)
    ys, xs = np.where(can)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    out = reg.copy()
    out[~can] = 255
    out = out[y0:y1, x0:x1]
    img = Image.fromarray(out.astype('uint8'))
    img.save(f'{OUT}/can-{name}.jpg', quality=92, optimize=True)
    print(name, img.size, os.path.getsize(f'{OUT}/can-{name}.jpg'), 'raport', round(img.size[1] / img.size[0], 3))
