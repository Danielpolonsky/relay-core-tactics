"""Build Relay's code-native atmospheric card presentation.
The original approved WebP is embedded verbatim. Only a vector background
aperture, found from the source's contiguous flat paper color, is repainted.
The character, handwritten name, energy plaque, rarity and frame remain original.
No source raster is edited. The generated SVG is a self-contained card view.
"""
from pathlib import Path
from collections import Counter
from hashlib import sha256
from base64 import b64encode
import json
import numpy as np
from PIL import Image
from scipy import ndimage
import contourpy

dist=Path(__file__).resolve().parents[1]/'dist'
cards=json.loads((dist/'content.json').read_text())['cards']
# C's deep vignette dominates; muted complementary tones provide B's variation.
# Interior highlights never become bright pastel. Per-faction palette relationships
# remain distinguishable, and action type selects an authored variant.
palettes={
 'neutral':[('#655331','#211e15'),('#405e48','#1b302c'),('#645042','#302221'),('#475d4f','#26322b')],
 'robots':[('#28564e','#102324'),('#39596b','#172a35'),('#755442','#322720'),('#546449','#29372d')],
 'squirrels':[('#70591c','#252b12'),('#58653b','#293820'),('#805134','#39291c'),('#71653b','#333025')],
 'frost':[('#304f75','#14202c'),('#466a78','#24313f'),('#535980','#24283e'),('#385f66','#173138')],
 'aliens':[('#673050','#211322'),('#51486e','#221e38'),('#74465b','#311d2c'),('#48465f','#242539')],
}
special={'cmd_dash':0,'sig_patch_up':0,'sig_willow_trail':0,'sig_rimeguard_shell':0,'sig_eclipse_nova':0}
palette_index={}
def colors(c):
 f=c.get('faction') or 'neutral'
 if f not in palettes: f='neutral'
 # Category-aware palette rather than rarity or power coding.
 ops=' '.join(str(o.get('type','')) for o in c['effect'].get('ops',[]))
 e=c['effect']['handler']+' '+ops
 if any(s in e.lower() for s in ('heal','cleanse','repair','shield','protect','shelter')): k=0
 elif any(s in e.lower() for s in ('move','push','swap','teleport','slide','pull','lunge')): k=1
 elif any(s in e.lower() for s in ('hit','damage','strike','attack','blast','emp','burst')): k=2
 else: k=int(sha256(c['id'].encode()).hexdigest()[:4],16)%4
 roll=int(sha256((c['id']+'C').encode()).hexdigest()[:6],16)%100
 if roll<48:k=0
 elif roll<68 and k in (2,3): k=1
 k=special.get(c['id'],k)
 palette_index[c['id']]=(f,k)
 return palettes[f][k]

def regions(a):
 # The source card templates share their 330x490 frame. Detect the paper color
 # robustly from the upper opening and the two side strips. This excludes art
 # and avoids assuming a single RGB, since the original surface is textured.
 sample=np.concatenate([a[46:92,148:246].reshape(-1,3),a[105:383,34:44].reshape(-1,3),a[105:383,286:296].reshape(-1,3)])
 q=(sample//10).astype(int); code=q[:,0]*10000+q[:,1]*100+q[:,2]
 peak=sample[code==np.bincount(code).argmax()].mean(0)
 # compare direction / chroma as well as luminance: same paper at different
 # illumination stays eligible but outlines and gold rails are protected.
 distance=np.linalg.norm(a-peak,axis=2)
 hue=a-a.mean(axis=2,keepdims=True); ph=peak-peak.mean()
 cd=np.linalg.norm(hue-ph,axis=2)
 chroma=np.linalg.norm(hue,axis=2)
 cosine=(hue*ph).sum(axis=2)/(np.maximum(chroma,1)*np.linalg.norm(ph))
 wide=(distance<93)&(cosine>.970)&(chroma>np.linalg.norm(ph)*.40)
 eligible=(distance<46)&(cosine>.985)&(chroma>np.linalg.norm(ph)*.58)
 aperture=np.zeros(eligible.shape,dtype=bool);aperture[39:387,31:300]=True
 # Explicitly preserve cost and rarity badges (including their dark shadows).
 yy,xx=np.indices(aperture.shape)
 # Keep the actual curved badge silhouette, not its surrounding paper.
 # Most of the badge sits outside the aperture; the source-color model
 # distinguishes the remaining interior from paper.
 aperture&=~((yy<86)&(xx<133)&((xx<125)|(yy<72)))
 aperture&=~((yy<85)&(xx>261)&((xx>273)|(yy<70)))
 eligible&=aperture;wide&=aperture
 seeds=np.zeros_like(aperture);seeds[104:385,32:43]=True;seeds[104:385,286:299]=True;seeds[39:94,147:248]=True;seeds[376:387,33:298]=True
 # Border-connected paper is the primary mask; only high-confidence enclosed
 # holes that are substantially larger than image compression noise are added.
 lab,n=ndimage.label(eligible); ids=np.unique(lab[seeds&eligible]);ids=ids[ids>0]
 main=np.isin(lab,ids)
 # Fill tiny holes in paper (texture/compression), but no large foreground shapes.
 holes=ndimage.binary_fill_holes(main)&~main
 hl,hn=ndimage.label(holes)
 hcounts=np.bincount(hl.ravel());small=np.where((hcounts<=90)&(hcounts>0))[0];small=small[small>0]
 main|=np.isin(hl,small)
 # Select isolated paper windows inside a drawing only when color is nearly exact
 # and connected area is large enough to be intentional negative space.
 counts=np.bincount(lab.ravel()); islands=[]
 for i in range(1,n+1):
  if i in ids or counts[i]<330:continue
  v=(lab==i)
  if np.percentile(cd[v],90)<9 and np.percentile(distance[v],90)<24:islands.append(i)
 if islands: main|=np.isin(lab,islands)
 # One small closing pass suppresses isolated paper flecks and preserves outer
 # foreground silhouettes; retain the source shape at the contour.
 main|=ndimage.binary_closing(main,iterations=1)
 # Restore the small source-color antialias rim without allowing permissive
 # thresholds to flood a similar-colored foreground component.
 rim=ndimage.binary_dilation(main,iterations=2)&wide
 main|=rim
 # On the narrow inner rails only, fill paper gradients that meet the frame.
 rail=aperture&((xx<38)|(xx>292)|(yy<45)|(yy>380))
 main|=wide&rail&ndimage.binary_dilation(main,iterations=7)
 
 # Keep gold/title/rarity geometry fixed; sub-pixel path follows actual ink.
 main&=aperture
 # 1px antialias approximates the printed ink edge rather than a hard pixel stair.
 return main,peak

def simplify(points,epsilon=.65):
 # Douglas-Peucker keeps the printed boundary within one physical pixel.
 if len(points)<4:return points
 keep={0,len(points)-1};stack=[(0,len(points)-1)]
 while stack:
  i,j=stack.pop();p=points[i];v=points[j]-p
  if j-i<2:continue
  x=points[i+1:j]-p;vv=np.dot(v,v)
  d=np.linalg.norm(x-np.clip((x@v)/max(vv,1e-8),0,1)[:,None]*v,axis=1)
  k=int(np.argmax(d))
  if d[k]>epsilon:
   k+=i+1;keep.add(k);stack.extend([(i,k),(k,j)])
 return points[sorted(keep)]

def path(mask):
 # contourpy gives vector apertures with holes. The original outline is
 # preserved at rendered card scale while removing thousands of collinear points.
 a=np.pad(mask.astype(float),1)
 g=contourpy.contour_generator(x=np.arange(a.shape[1])-1,y=np.arange(a.shape[0])-1,z=a,fill_type='OuterCode')
 pp,cc=g.filled(.5,1.1);out=[]
 for vertices,codes in zip(pp,cc):
  starts=np.flatnonzero(codes==1);ends=np.flatnonzero(codes==79)
  for i,j in zip(starts,ends):
   v=vertices[i:j+1]
   if len(v)<5:continue
   w=simplify(v)
   if len(w)<4:continue
   out.append('M'+f'{w[0,0]:g},{w[0,1]:g}'+'L'+' '.join(f'{x:g},{y:g}' for x,y in w[1:-1])+'Z')
 return ''.join(out)

def svg(c,orig,p,hi,lo):
 # Source art is original bytes; native vector overlay has a soft, low-key
 # center and darker edges, mixed with the paper's grain.
 enc=b64encode(orig).decode('ascii')
 return f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="330" height="490" viewBox="0 0 330 490"><defs><radialGradient id="paper" gradientUnits="userSpaceOnUse" cx="165" cy="195" r="215" gradientTransform="translate(0 -35) scale(1 1.18)"><stop offset="0" stop-color="{hi}"/><stop offset=".48" stop-color="{hi}"/><stop offset="1" stop-color="{lo}"/></radialGradient></defs><image width="330" height="490" xlink:href="data:image/webp;base64,{enc}"/><path d="{p}" fill="url(#paper)" fill-rule="evenodd" opacity=".96"/></svg>'
out=dist/'foliage-atmosphere';out.mkdir(exist_ok=True)
records={}
for c in cards:
 src=dist/'foliage'/f"{c['id']}.webp";orig=src.read_bytes()
 a=np.asarray(Image.open(src).convert('RGB')).astype(float)
 mask,peak=regions(a); p=path(mask);hi,lo=colors(c)
 (out/f"{c['id']}.svg").write_text(svg(c,orig,p,hi,lo))
 records[c['id']]={'paperColor':peak.round().astype(int).tolist(),'pixels':int(mask.sum()),'sourceSHA256':sha256(orig).hexdigest(),'palette':palette_index[c['id']],'center':hi,'edge':lo}
print('Generated',len(records),'SVG face presentations; aperture coverage range:',min(x['pixels'] for x in records.values()),max(x['pixels'] for x in records.values()))
(out/'manifest.json').write_text(json.dumps(records,separators=(',',':'))+'\n')
