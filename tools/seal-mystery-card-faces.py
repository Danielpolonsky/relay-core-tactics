"""Lossless raster export and no-visible-name verification for the approved lock faces."""
from PIL import Image,ImageDraw
from pathlib import Path
import json, hashlib, numpy as np,sys
D=Path(sys.argv[1]);S=Path(sys.argv[2]);Q=Path(sys.argv[3]);Q.mkdir(exist_ok=True,parents=True)
O=D/'foliage'/'locked';O.mkdir(exist_ok=True,parents=True)
content=json.loads((D/'content.json').read_text());fa={x['id']:x['faction'] for x in content['characters']};rows=sorted(content['cards'],key=lambda x:(x.get('faction') or fa.get(x.get('actor'),'neutral'),x['name']))
manifest={}
for c in rows:
 id=c['id'];p=S/(id+'.png');im=Image.open(p).convert('RGBA')
 f=O/(id+'.webp');im.save(f,'WEBP',lossless=True,method=4)
 rgb=np.asarray(Image.open(D/'foliage'/(id+'.webp')).convert('RGB'));cream=(rgb[:,:,0]>238)&(rgb[:,:,1]>207)&(rgb[:,:,2]>115);band=(cream[:,44:56].mean(1)>.7)&(cream[:,274:286].mean(1)>.7)
 y=next(y for y in range(340,410) if band[y:y+5].all());top=363 if y<380 else 387
 a=np.array(im);core=a[top+18:455,34:297,:3];dark=(core[:,:,0]<161)&(core[:,:,1]<127)&(core[:,:,2]<100)
 assert dark.sum()==0,(id,dark.sum())
 assert np.array_equal(np.array(Image.open(f).convert('RGBA'))[a[:,:,3]>0],a[a[:,:,3]>0]),id
 manifest[id]={'width':330,'height':490,'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'sourceSVG':hashlib.sha256((D/'foliage-atmosphere'/(id+'.svg')).read_bytes()).hexdigest(),'plaqueTop':top,'darkNamePixels':int(dark.sum())}
(O/'manifest.json').write_text(json.dumps(manifest,separators=(',',':'))+'\n')
for i in range(0,len(rows),24):
 group=rows[i:i+24];sheet=Image.new('RGB',(6*174,4*270),(35,32,29));draw=ImageDraw.Draw(sheet)
 for j,c in enumerate(group):
  x=j%6*174;y=j//6*270;f=Image.open(O/(c['id']+'.webp')).convert('RGBA').resize((155,230),Image.Resampling.LANCZOS);sheet.paste(f,(x+9,y+8),f);draw.text((x+8,y+243),c['name'][:22],fill='white')
 sheet.save(Q/('mystery-sheet-'+str(i//24+1)+'.png'))
print(len(manifest),'assets',sum(p.stat().st_size for p in O.glob('*.webp')))
