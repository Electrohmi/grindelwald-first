"""The grain of asphalt and of plaster (web/data/t_detail.webp), from the scans the game already has (Poly Haven, CC0).
python3 tools/detail.py      (numpy and Pillow)
red: asphalt and concrete, green: plaster and stone walls; both as heights about a middle grey, without anything larger than a finger, so that no pattern repeats before the eye."""
import numpy as np
from pathlib import Path
from PIL import Image
D = Path(__file__).resolve().parent.parent / 'web/data'
def grain(name, lo, hi, gain):
    """what lies between two sizes (pixels) of a picture that tiles, evened out"""
    a = np.asarray(Image.open(D / name).convert('RGB')).astype('f4') @ np.array([.3, .59, .11], 'f4')
    n = a.shape[0]; f = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None])
    blur = lambda s: np.exp(-2 * (np.pi * f * s) ** 2)
    g = np.fft.ifft2(np.fft.fft2(a) * (blur(lo) - blur(hi))).real
    return np.clip(128 + np.tanh(g / g.std() / 2.5) * gain, 0, 255).astype('u1')
r, g = grain('t_gravel.webp', .5, 7, 110), grain('t_rock.webp', 1.1, 26, 100)
Image.fromarray(np.dstack([r, g, np.full_like(r, 128)])).save(D / 't_detail.webp', quality=82, method=6)
