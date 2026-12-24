# thumbs.py DIR   the pictures of tools/thumbs.cjs, as small as they are shown
import sys,glob,os
from PIL import Image
for f in sorted(glob.glob(sys.argv[1]+'/th_*.png')):
    k=os.path.basename(f)[:-4];w=1200 if k=='th_gondola' else 640;o=os.path.join(os.path.dirname(__file__),'../web/data',k+'.webp')
    Image.open(f).convert('RGB').resize((w,w*5//8),Image.LANCZOS).save(o,quality=80,method=6);print(k,os.path.getsize(o)//1024,'KB')
