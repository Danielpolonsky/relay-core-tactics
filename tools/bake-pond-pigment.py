#!/usr/bin/env python3
"""Generate/check the immutable, lossless visual-only lily atlas from the live art.
The RGB mapping comes directly from pond-visual.js (no second palette to drift).
Run with Pillow and Node; --check verifies decoded RGBA, including crystal slots.
"""
import argparse,json,subprocess,hashlib
from pathlib import Path
from PIL import Image
R=Path(__file__).resolve().parent.parent
src=R/'dist/lagoon/pond-leaves.webp';dest=R/'dist/lagoon/pond-leaves-olive.webp'
parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
code="import {LEAF_PIGMENT,pigmentChannel} from './dist/pond-visual.js';console.log(JSON.stringify(Object.fromEntries(Object.entries(LEAF_PIGMENT).map(([k,c])=>[k,Array.from({length:256},(_,i)=>pigmentChannel(i,c))]))))"
t=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=R,text=True))
orig=Image.open(src).convert('RGBA');w,h=orig.size
assert (w,h)==(1008,868),orig.size
raw=orig.tobytes();a=bytearray(raw);rock={16,19,20,28,29,32};checks={'alpha_all':True,'crystal_rgba_all':True,'changed_opaque_leaf_pixels':0,'total_opaque_leaf_pixels':0}
for y in range(h):
 for x in range(w):
  p=(y*w+x)*4;k=(y//124)*7+x//144
  if not raw[p+3] or k in rock:continue
  a[p]=t['R'][raw[p]];a[p+1]=t['G'][raw[p+1]];a[p+2]=t['B'][raw[p+2]]
  checks['total_opaque_leaf_pixels']+=1
  checks['changed_opaque_leaf_pixels']+=a[p:p+3]!=raw[p:p+3]
if not args.check:Image.frombytes('RGBA',(w,h),bytes(a)).save(dest,format='WEBP',lossless=True,method=6,exact=True)
b=Image.open(dest).convert('RGBA');assert b.size==(w,h);actual=b.tobytes();assert actual==bytes(a),'decoded baked atlas differs from live pigment mapping'
for y in range(h):
 for x in range(w):
  p=(y*w+x)*4;k=(y//124)*7+x//144
  checks['alpha_all'] &= actual[p+3]==raw[p+3]
  if k in rock:checks['crystal_rgba_all'] &= actual[p:p+4]==raw[p:p+4]
assert checks['alpha_all'] and checks['crystal_rgba_all']
print(json.dumps({'original_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'baked_sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'baked_bytes':dest.stat().st_size,'size':[w,h],**checks},indent=2))
