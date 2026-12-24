from pathlib import Path
import re, json, sys
from PIL import Image
import numpy as np
D=Path(sys.argv[1]);O=Path(sys.argv[2]);O.mkdir(exist_ok=True,parents=True)
meta=json.loads((D/'foliage-atmosphere/manifest.json').read_text())
colors={'neutral':'#211d1a','robots':'#102a2a','squirrels':'#202718','frost':'#10263b','aliens':'#24182d'}
# This is the fixed interior of the actual painted card, with original cost
# and rarity cutout excluded. The approved aperture paths paint back the
# exact existing environmental scene, leaving the original subject silhouette.
inside='M143 39H256V70Q256 86 271 94L285 102H299V{bottom}H31V96H117Q139 96 143 73Z'
lock='''<defs><linearGradient id="lockgold" x2="0" y2="1"><stop stop-color="#fff4b7"/><stop offset=".35" stop-color="#ffd06a"/><stop offset=".7" stop-color="#ef9e29"/><stop offset="1" stop-color="#b86713"/></linearGradient><linearGradient id="blank" x2="0" y2="1"><stop stop-color="#fbe7b7"/><stop offset=".43" stop-color="#fff2ce"/><stop offset="1" stop-color="#f1d49b"/></linearGradient></defs>
<g transform="translate(137 {lockY})" stroke-linejoin="round"><path d="M11 20V13a17 17 0 0 1 34 0v7" fill="none" stroke="#231c10" stroke-width="13"/><path d="M11 20V13a17 17 0 0 1 34 0v7" fill="none" stroke="#b46f1a" stroke-width="9"/><path d="M11 20V13a17 17 0 0 1 34 0v7" fill="none" stroke="#ffdb81" stroke-width="5"/><rect x="1.5" y="19" width="53" height="39" rx="11" fill="url(#lockgold)" stroke="#3c2913" stroke-width="3.5"/><rect x="5" y="22.5" width="46" height="32" rx="8" fill="none" stroke="#ffeb9f" stroke-width="2"/><path d="M28 29a6 6 0 0 0-3 11l-2 8h10l-2-8a6 6 0 0 0-3-11z" fill="#452610"/><path d="M8 29Q11 24 18 25" fill="none" stroke="#fff8cd" stroke-width="2.5" stroke-linecap="round"/></g>
<rect x="26" y="{plaqueY}" width="279" height="{plaqueH}" rx="19" fill="url(#blank)"/>'''
for p in sorted((D/'foliage-atmosphere').glob('*.svg')):
 s=p.read_text();f=meta[p.stem]['distantWorlds']['faction'];a=s.find('<path d='); assert a>0
 # The original title art uses either a one-line or a two-line plaque.
 # Identify it from a bright cream band on both sides, never assume a title
 # height based on spelling. Neither the original lettering nor plaque edge
 # should survive inside the concealed title/artwork aperture.
 rgb=np.asarray(Image.open(D/'foliage'/(p.stem+'.webp')).convert('RGB'))
 cream=(rgb[:,:,0]>238)&(rgb[:,:,1]>207)&(rgb[:,:,2]>115)
 band=(cream[:,44:56].mean(1)>.7)&(cream[:,274:286].mean(1)>.7)
 y=next(y for y in range(340,410) if band[y:y+5].all())
 assert 369<=y<=396,(p.stem,y)
 top=363 if y<380 else 387
 plaqueY=top+9 if top==363 else top+12
 bottom=top-1

 # Invert only the existing candidate background paths inside the printed
 # aperture. Paint the silhouette AFTER the original rendered scene so the
 # approved scenery's pixels stay unchanged, except antialiasing at the edge.
 paths=re.findall(r'<path[^>]* fill="url\(#candidate\)"[^>]*/>',s)
 assert paths and len(paths)<=2,p.stem
 holes=''.join(re.sub(r' opacity="[^"]+"','',x.replace('fill="url(#candidate)"','fill="#000"')) for x in paths)
 mask=f'<defs><mask id="mystery-foreground" maskUnits="userSpaceOnUse" x="0" y="0" width="330" height="490" style="mask-type:luminance"><rect width="330" height="490" fill="#000"/><path d="{inside.format(bottom=bottom)}" fill="#fff"/>{holes}</mask></defs><rect width="330" height="490" fill="{colors[f]}" mask="url(#mystery-foreground)"/>'
 s=s.rsplit('</svg>',1)[0]+mask+lock.format(lockY=top-64,plaqueY=plaqueY,plaqueH=464-plaqueY)+'</svg>'
 (O/(p.stem+'.svg')).write_text(s)
