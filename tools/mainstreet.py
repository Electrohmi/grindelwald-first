"""The middle line of Dorfstrasse (swissTLM3D): along the trottibike course into the village, then on past the First station. Game x,z.
STREET in web/js/street.js is the same list."""
import json,numpy as np
WEST=[(-735.1,2155.5),(-745.3,2158.2),(-756.2,2160.6),(-764.9,2161.7),(-781.7,2162.8),(-801.1,2162.6),(-809.9,2162.8),(-822.2,2164.5),(-832.5,2167.4),(-839.7,2171),(-848.1,2177.9),(-857.3,2188),(-869.8,2200.7),(-877.2,2208.1),(-884.4,2213.9),(-892.4,2219.3),(-899.6,2223.2),(-916.4,2229.4),(-942.4,2236),(-971.8,2243),(-1004.2,2250),(-1037.4,2257.2)]
def line(out):
    b=json.load(open(out+'/world.json'))['routes']['bike'];return join(np.array(b['x']),np.array(b['z']))
def join(x,z):
    i=np.hypot(x+530,z-2076).argmin();k=len(x)-300+np.hypot(x[-300:]+733,z[-300:]-2154.8).argmin()
    return np.array(list(zip(x[i:k:3],z[i:k:3]))+WEST)
