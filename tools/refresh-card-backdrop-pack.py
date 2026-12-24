"""Repack only changed illustrated card backdrops, preserving every other
paint entry byte-for-byte and preserving each existing off-screen foreground
thumbnail. Input: current complete dist pack and updated card SVGs.
"""
from pathlib import Path
import json,re,struct,hashlib
dist=Path(__file__).resolve().parents[1]/'dist'
pack=dist/'garden/menu-first-paint.bin'
old=pack.read_bytes();n=struct.unpack('>I',old[:4])[0];table=json.loads(old[4:4+n]);parts=[];next_table={};offset=0;stats={'cards':0,'exactCards':0,'thumbnailsPreserved':0,'unrelatedPreserved':0}
image=re.compile(rb'data:image/webp;base64,[A-Za-z0-9+/=]+')
for src,(at,length,exact) in table.items():
    previous=old[4+n+at:4+n+at+length]
    if src.startswith('foliage-atmosphere/') and src.endswith('.svg'):
        updated=(dist/src).read_bytes()
        if exact: data=updated;stats['exactCards']+=1
        else:
            match=image.search(previous);assert match,src
            data=image.sub(lambda _:match.group(0),updated,count=1)
            assert image.search(data).group(0)==match.group(0),src
            stats['thumbnailsPreserved']+=1
        assert data!=previous,src
        stats['cards']+=1
    else:
        data=previous;stats['unrelatedPreserved']+=1
    next_table[src]=[offset,len(data),exact];parts.append(data);offset+=len(data)
assert stats['cards']==143,stats
header=json.dumps(next_table,separators=(',',':')).encode()
result=struct.pack('>I',len(header))+header+b''.join(parts);pack.write_bytes(result)
stats.update(oldBytes=len(old),newBytes=len(result),oldSHA256=hashlib.sha256(old).hexdigest(),newSHA256=hashlib.sha256(result).hexdigest())
print(json.dumps(stats,indent=2))
