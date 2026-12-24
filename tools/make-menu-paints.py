"""Bundle first-paint renditions of the real art. Re-run after changing menu/card art.
One request, started by the HTML preload scanner; full art streams independently.
The use of independent WebPs (not a single huge decoded texture) bounds GPU memory.
"""
from pathlib import Path
from io import BytesIO
import json,struct,re,base64
from PIL import Image
dist=Path(__file__).resolve().parents[1]/'dist'
assets={'garden/dock.webp':400,'garden/factions.webp':475,'garden/learn.webp':475,'lagoon/home-wide.webp':475,'lagoon/home-garden.webp':220,'deck-catalog-assets/decks-approved.webp':440,'garden/deck-kit.webp':270,'garden/foundry.webp':264,'garden/boards.webp':200,'lagoon/home-canopy.webp':260,'lagoon/decks-canopy.webp':260,'lagoon/factions-canopy.webp':260}
for faction,sheet in [('robots','circuit'),('aliens','bloom'),('squirrels','bramble'),('frost','frost')]:
    assets['garden/gallery-'+faction+'.webp']=305
    assets['garden/scene-'+faction+'.webp']=270
    assets['lagoon/'+sheet+'.webp']=400 if sheet=='circuit' else 272
for card in json.loads((dist/'content.json').read_text())['cards']:
    src='foliage-atmosphere/'+card['id']+'.svg'
    if (dist/src).exists(): assets[src]=76
# Critical plates and the initially visible catalog must have precisely the
# same pixels on Retina as the settled screen; reuse original compressed bytes.
# The sparse sheet keeps the original Mechanarch cell, without duplicating the
# other 15 full-resolution figures that are not on the Factions landing.
priority='cmd_dash sig_patch_up sig_willow_trail sig_rimeguard_shell cmd_strike cmd_shove cmd_swap cmd_guard cmd_mark cmd_bolt cmd_repair cmd_jam'.split()
cards=json.loads((dist/'content.json').read_text())['cards']
first=priority+[c['id'] for c in sorted(cards,key=lambda c:c['name'].lower()) if c['id'] not in priority][:8]
exact={k for k in assets if not k.startswith('foliage-atmosphere/') and '/gallery-' not in k and '/scene-' not in k and k not in ('lagoon/circuit.webp','lagoon/bloom.webp','lagoon/bramble.webp','lagoon/frost.webp')}
exact.update('foliage-atmosphere/'+id+'.svg' for id in first);exact.add('garden/first-mechanarch.webp')
for id in first:
    k='foliage/locked/'+id+'.webp'
    if (dist/k).exists(): assets[k]=330;exact.add(k)
assets['garden/first-mechanarch.webp']=0
files={};parts=[];offset=0
for src,w in assets.items():
    buf=BytesIO()
    if src=='garden/first-mechanarch.webp':
        sheet=Image.open(dist/'lagoon/circuit.webp').convert('RGBA')
        sparse=Image.new('RGBA',sheet.size)
        box=(3*sheet.width//4,3*sheet.height//4,sheet.width,sheet.height)
        sparse.paste(sheet.crop(box),box);sparse.save(buf,'WEBP',lossless=True,method=6)
    elif src in exact:
        buf.write((dist/src).read_bytes())
    elif src.startswith('foliage-atmosphere/'):
        # Reuse the complete vector backdrop, but embed a lightweight source
        # thumbnail for offscreen cards. The same SVG geometry and colors are
        # available on first paint and never flash the old bright art.
        svg=(dist/src).read_text()
        original=dist/'foliage'/(Path(src).stem+'.webp')
        im=Image.open(original);im.thumbnail((w,round(w*im.height/im.width)),Image.Resampling.LANCZOS)
        thumb=BytesIO();im.save(thumb,'WEBP',quality=60,method=4)
        svg=re.sub(r'data:image/webp;base64,[A-Za-z0-9+/=]+','data:image/webp;base64,'+base64.b64encode(thumb.getvalue()).decode('ascii'),svg,count=1)
        buf.write(svg.encode('utf-8'))
    else:
        im=Image.open(dist/src);im.thumbnail((w,round(w*im.height/im.width)),Image.Resampling.LANCZOS)
        im.save(buf,'WEBP',quality=61 if w>100 else 50,method=4)
    data=buf.getvalue();files[src]=[offset,len(data),int(src in exact)];parts.append(data);offset+=len(data)
header=json.dumps(files,separators=(',',':')).encode()
out=dist/'garden/menu-first-paint.bin';out.write_bytes(struct.pack('>I',len(header))+header+b''.join(parts))
print(out.name,len(files),'paintings,',out.stat().st_size,'bytes')
