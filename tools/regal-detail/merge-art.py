"""Validate independent art lanes against exact public canonical content inventory.
Only known reviewed per-ID art is registered; no guesses/duplicate subjects.
Usage: merge-art.py MANIFEST ASSET_DIR [MANIFEST ASSET_DIR ...]
"""
import sys,json,hashlib,shutil
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[2];dest=root/'dist/regal-detail-assets';inv=json.loads((root/'tools/regal-detail/art-inventory.json').read_text());identity={x['id']:x for x in inv['items']};
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
records={}
# Exact owner-approved Matriarch and newly generated Circuit General.
for id in ('matriarch','mechanarch'):
 expected=identity[id];p=dest/(id+'.webp');assert p.exists()
 records[id]={'id':id,'name':expected['name'],'faction':expected['faction'],'kind':'general','rarity':'Legendary','priceIcon':'health','paint':'regal-detail-assets/'+p.name,'paper':'regal-detail-assets/paper.webp','width':851,'height':1293,'sha256':digest(p),'source':'Approved Matriarch crop' if id=='matriarch' else 'ImageGen official Mechanarch portrait + approved blank Matriarch reference, durable source Library libfile_fde3_f-d1918686d1988191b20b1e86dbd6ebc9_ef6aee8b983881918795e1e01ac74a77'}
for f,base in zip(sys.argv[1::2],sys.argv[2::2]):
 manifest=json.loads(Path(f).read_text());assets=manifest['assets'];assets=assets.values() if isinstance(assets,dict) else assets
 for row in assets:
  id=row['id'];assert id in identity and id not in records,(f,id)
  expected=identity[id];assert expected['faction']==row['faction'],(id,expected,row)
  assert row['rarity'].lower()==expected['rarity'].lower(),(id,row['rarity'],expected['rarity'])
  assert row['width']==851 and row['height']==1293
  p=Path(row['paint']);assert p.parent.as_posix()=='regal-detail-assets' and p.suffix=='.webp'
  src=Path(base)/p.name;assert src.is_file(),src
  h=digest(src);declared=row.get('webpSHA256') or row.get('webp_sha256') or row.get('sha256');assert not declared or h==declared,(id,h,declared)
  im=Image.open(src);assert im.mode=='RGBA' and im.size==(851,1293) and im.getchannel('A').getextrema()[0]==0,id
  dst=dest/p.name
  if dst.exists():assert digest(dst)==h,(id,dst)
  else:shutil.copy2(src,dst)
  records[id]={**row,'sha256':h}
# Reject shared pixels across unrelated art identities. The only legitimate
# shared file is the corresponding exact card/field constructed building art.
seen={}
for id,a in records.items():
 h=a['sha256'];expect=identity[id];other=seen.get(h)
 if other and identity[other]['artIdentity']!=expect['artIdentity']:raise ValueError(f'Unrelated duplicated scene {id}/{other}')
 seen[h]=id
runtime={}
for id,a in sorted(records.items()):
 # Preserve measured per-ID layout wherever art lane supplied it. Defaults are
 # carefully derived from the approved 851x1293 plate geometry.
 keep={k:a[k] for k in ('id','faction','kind','rarity','priceIcon','paint','paper','width','height','layout') if k in a}
 keep['paper']='regal-detail-assets/paper.webp';runtime[id]=keep
(root/'dist/regal-detail-manifest.js').write_text('// Generated from validated independent art manifests; no game rules.\nexport const REGAL_DETAIL_ART = Object.freeze('+json.dumps(runtime,separators=(',',':'))+');\n')
missing=[i for i in identity if i not in records]
(root/'tools/regal-detail/merged-art-manifest.json').write_text(json.dumps({'base':'b9d806016d7e2d970b855862b0a2b9697c07d3c4','publicTree':'11a55fc804ad6329a4b3d5cd8da634f3faeab0e9','ready':len(records),'unique':len(seen),'remaining':missing,'assets':records},indent=2)+'\n')
print(json.dumps({'readyViews':len(records),'uniqueScenes':len(seen),'missingViews':len(missing),'missingGroups':{f:sum(identity[i]['faction']==f for i in missing) for f in sorted({identity[i]['faction'] for i in missing})}},indent=2))

# Measure typography and correct icon treatment from canonical entity kind.
import subprocess
subprocess.run([sys.executable,str(root/'tools/regal-detail/fit-native-labels.py')],check=True)
