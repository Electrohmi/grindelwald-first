"""Wrap web/models/*.glb as JSON (base64): the host serves .glb only as a download, which public-link visitors do not get."""
import base64,glob,json,os
for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../web/models/*.glb')):
    json.dump({'glb':base64.b64encode(open(f,'rb').read()).decode()},open(f[:-4]+'.json','w')); os.remove(f)
