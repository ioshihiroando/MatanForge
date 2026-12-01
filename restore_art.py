"""Restore original reference resolution using the aligned transparent masks.
Run from an environment containing the four original illustrations in /mnt/data.
Other sprites retain their original resolution and are animated by CSS, not resampling.
"""
from pathlib import Path
from PIL import Image
import numpy as np
P=Path(__file__).parent/'assets'
for name,source,x,y in [('hero','перс.jpg',30,6),('guard','страж1.jpg',9,0),('mage','страж2.jpg',61,0),('boss','босс.jpg',0,2)]:
    prev=Image.open(P/f'{name}.webp').convert('RGBA')
    scale=.5425
    w,h=prev.size
    W,H=round(w/scale),round(h/scale)
    rgb=Image.open(Path('/mnt/data')/source).convert('RGB').transform((W,H),Image.Transform.EXTENT,(x/scale,y/scale,(x+w)/scale,(y+h)/scale),Image.Resampling.BICUBIC)
    a=prev.getchannel('A').resize((W,H),Image.Resampling.LANCZOS)
    # Preserve the old alpha silhouette and remove the source's neutral backdrop from edge pixels.
    raw=np.array(rgb,dtype=np.float32); alpha=np.array(a,dtype=np.float32)/255
    bg=np.array(Image.open(Path('/mnt/data')/source).convert('RGB'))
    bg=np.median(np.concatenate([bg[:10].reshape(-1,3),bg[:,:10].reshape(-1,3)],axis=0),axis=0)
    edge=(alpha>.05)&(alpha<.98)
    raw[edge]=np.clip((raw[edge]-(1-alpha[edge,None])*bg)/np.maximum(alpha[edge,None],.12),0,255)
    result=Image.fromarray(np.dstack((raw.astype('uint8'),np.array(a))), 'RGBA')
    result.save(P/f'{name}.webp',lossless=True,method=6)
    print(name,prev.size,'→',result.size)
