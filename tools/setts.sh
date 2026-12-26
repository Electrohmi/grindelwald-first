#!/bin/sh
# Granite setts for the edge of the pavements (web/data/t_setts.webp): no photograph, grown by Matsynth (github.com/xirtus/Matsynth, MPL-2.0, commit 43de6b6).
# sh tools/setts.sh PATH_TO_MATSYNTH   (cargo 1.95 or later, python3 with numpy and Pillow)
set -e
out=$(mktemp -d); here=$(cd "$(dirname "$0")/.." && pwd)
(cd "$1" && cargo run --release -- preset cobblestone_square --size 2048 --out "$out")
python3 - "$out" "$here/web/data/t_setts.webp" <<'PY'
import sys, numpy as np
from PIL import Image
o = lambda k: np.asarray(Image.open(f'{sys.argv[1]}/cobblestone_square_{k}_2k.png').convert('RGB').resize((512, 512), Image.LANCZOS))
n, l = o('nor_gl'), o('diff').astype('f4') @ np.array([.3, .59, .11], 'f4')
# slope in red and green, brightness about its mean in blue
Image.fromarray(np.dstack([n[..., 0], n[..., 1], np.clip(128 + l - l.mean(), 0, 255).astype('u1')])).save(sys.argv[2], quality=75, method=6)
PY
rm -r "$out"
