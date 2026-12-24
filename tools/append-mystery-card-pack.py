"""Append only initially visible exact mystery faces to the existing critical paint pack.
All existing entries and bytes are unchanged. Remaining cards load lazily from
lossless standalone assets and can be cached by the release service worker.
"""
from pathlib import Path
import struct,json,hashlib
D=Path(__file__).resolve().parents[1]/'dist';p=D/'garden/menu-first-paint.bin'
raw=p.read_bytes();n=struct.unpack('>I',raw[:4])[0];table=json.loads(raw[4:4+n]);payload=raw[4+n:]
priority='cmd_dash sig_patch_up sig_willow_trail sig_rimeguard_shell cmd_strike cmd_shove cmd_swap cmd_guard cmd_mark cmd_bolt cmd_repair cmd_jam'.split()
cards=json.loads((D/'content.json').read_text())['cards']
ids=priority+[c['id'] for c in sorted(cards,key=lambda c:c['name'].lower()) if c['id'] not in priority][:8]
count=0
for id in ids:
 k='foliage/locked/'+id+'.webp';data=(D/k).read_bytes()
 if k in table:
  a,b,exact=table[k];assert exact==1 and payload[a:a+b]==data,k
  continue
 table[k]=[len(payload),len(data),1];payload+=data;count+=1
h=json.dumps(table,separators=(',',':')).encode()
new=struct.pack('>I',len(h))+h+payload
if count:p.write_bytes(new)
print(json.dumps({'added':count,'exactLocked':len(ids),'oldSHA256':hashlib.sha256(raw).hexdigest(),'newSHA256':hashlib.sha256(new).hexdigest(),'bytes':len(new)}))
