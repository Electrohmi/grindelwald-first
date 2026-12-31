"""The ground of the cart track and the grain of the asphalt (web/data/t_road.webp), from the gravel scan the game already has (Poly Haven, CC0).
python3 tools/stones.py      (numpy, scipy, scikit-image and Pillow)
red, green: the slope of the scan as in t_gravel.webp, whose green points the wrong way and is turned round here; blue: how pale the ground is, dark earth to white stone. The scan keeps only its shape, so the
stones are found again in it (slope -> height -> one basin for each stone) and every stone gets a shade of its own, as limestone and slate lie mixed on the real track."""
import numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
from skimage.segmentation import watershed
from skimage.feature import peak_local_max
D = Path(__file__).resolve().parent.parent / 'web/data'
a = np.asarray(Image.open(D / 't_gravel.webp').convert('RGB')).astype('f8'); n = a.shape[0]
nx, nz, lum = a[..., 0] / 255 - .5, a[..., 1] / 255 - .5, a[..., 2] / 255
# slope to height, on a tile without edges
fx, fy = np.fft.fftfreq(n)[None] * 2j * np.pi, np.fft.fftfreq(n)[:, None] * 2j * np.pi
q = np.abs(fx) ** 2 + np.abs(fy) ** 2; q[0, 0] = 1
h = np.fft.ifft2((np.conj(fx) * np.fft.fft2(nx.mean() - nx) + np.conj(fy) * np.fft.fft2(nz - nz.mean())) / q).real
blur = lambda v, s: nd.gaussian_filter(v, s, mode='wrap')
r = np.random.default_rng(7); pale = np.full((n, n), .30)
for lo, hi, cut, gap, share in ((.8, 5, .45, 3, .55), (1.6, 18, .75, 7, .8)): # grit first, then the stones that lie over it
    b = blur(h, lo) - blur(h, hi); b /= b.std(); w = np.pad(b, 40, mode='wrap')
    pk = peak_local_max(w, min_distance=gap, threshold_abs=cut); m = np.zeros(w.shape, int)
    m[tuple(pk.T)] = 1 + (((pk[:, 0] - 40) % n) * n + (pk[:, 1] - 40) % n) # the same stone on both sides of the tile's edge
    L = watershed(-w, m, mask=w > cut * .35)[40:-40, 40:-40]
    tone = np.r_[0, r.choice([.34, .48, .66, .92], n * n, p=[.28, .32, .26, .14]) + r.normal(0, .04, n * n)]
    k = blur((L > 0).astype('f8'), .5) * (r.random(n * n + 1) < share)[L]
    pale += (tone[L] - pale) * k
pale = np.clip(pale * (1 + (lum - .5) * 1.5) , .04, 1)
Image.fromarray(np.dstack([a[..., 0], 255 - a[..., 1], pale * 255]).astype('u1')).save(D / 't_road.webp', quality=88, method=6)
print('mean', pale.mean().round(3), 'spread', pale.std().round(3))
if __import__('sys').argv[1:]: Image.fromarray((pale * 255).astype('u1')).save(__import__('sys').argv[1])
