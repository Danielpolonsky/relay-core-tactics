"""Compile normalized font metrics from the exact canonical content and shipped Grandstander Black.
No browsers or game state needed to generate; final native browser QA follows.
"""
import json,math
from pathlib import Path
from PIL import ImageFont
root=Path(__file__).resolve().parents[2];font=ImageFont.truetype(str(root/'dist/fonts/grandstander-black.ttf'),1000)
manifestPath=root/'tools/regal-detail/merged-art-manifest.json';m=json.loads(manifestPath.read_text());canonical={x['id']:x for x in json.loads((root/'tools/regal-detail/art-inventory.json').read_text())['items']}
ratio=1293/851;defaultDynamic={'title':[25,8.8,75,16.15],'rarity':[34.5,60.45,66.6,64.75],'price':[34.5,67.25,66.6,72],'facts':[25.3,84.5,74.7,93.1],'rule':[10.7,73.75,89.3,83.4]};defaultBaked={'title':[24.4,9.3,75.6,14.75],'rarity':[43.55,60.35,66.55,64.55],'price':[44.18,67.45,66.18,71.65],'facts':[20.5,84.5,79.5,93.1],'rule':[10.7,75.15,89.3,82.45]};length=lambda s:font.getlength(s)/1000;f=lambda x:math.floor(x*100)/100;w=lambda b:b[2]-b[0];h=lambda b:b[3]-b[1]
def lines(text,fontSize,maxWidth):
 count=1;line=''
 for word in text.split():
  candidate=(line+' '+word).strip()
  if line and length(candidate)*fontSize>maxWidth:count+=1;line=word
  else:line=candidate
 return count
runtime={}
for id,a in sorted(m['assets'].items()):
 c=canonical[id];kind=c['kind'];name=c['name'];a['priceIcon']='health' if kind=='general' else 'dynamic';baked=a['priceIcon']=='health';L={**(defaultBaked if baked else defaultDynamic),**a.get('layout',{})};rarity=a['rarity'];facts='Structure facts' if kind=='built-structure' else 'Crew facts' if kind in ('crew','general') else 'Card facts'
 # 5% width tolerance protects browser font rasterization, center and painted edges.
 title=f(min(7.4,(w(L['title'])-2.5)*.98/length(name),h(L['title'])*ratio*.92));factsSize=f(min(5.25,(w(L['facts'])-12.4)*.98/length(facts)));raritySize=f(min(4.3 if baked else 4.05,(w(L['rarity'])-(.9 if baked else 5.6))*.98/(length(rarity)+(0 if baked else 1.12))));keep={k:a[k] for k in ('id','faction','kind','rarity','priceIcon','paint','paper','width','height','layout') if k in a};
 text=c['behavior'];ruleBox=L['rule']
 if baked and len(text)>63 and 'rule' not in a.get('layout',{}):ruleBox=[10.7,73.8,89.3,83.5]
 ruleMax=5.1 if len(text)<=63 else 4.65 if len(text)<=100 else 4.15
 ruleSize=3.7
 for step in range(int(ruleMax*100),369,-5):
  size=step/100
  if lines(text,size,w(ruleBox)-2.0)*size*1.12<=h(ruleBox)*ratio-1.2:ruleSize=size;break
 maxRuleLines=max(1,int((h(ruleBox)*ratio-.5)/(ruleSize*1.12)))
 scroll=lines(text,ruleSize,w(ruleBox)-3)>maxRuleLines
 keep.update(name=name,titleFont=title,factsFont=factsSize,rarityFont=raritySize,ruleFont=ruleSize,ruleLines=maxRuleLines,ruleScroll=scroll)
 keep['paper']='regal-detail-assets/paper.webp';runtime[id]=keep
(root/'dist/regal-detail-manifest.js').write_text('// Generated from validated independent art manifests; no game rules.\nexport const REGAL_DETAIL_ART = Object.freeze('+json.dumps(runtime,separators=(',',':'))+');\n')
manifestPath.write_text(json.dumps(m,indent=2)+'\n');print('Measured canonical title bounds:',min(x['titleFont'] for x in runtime.values()),max(x['titleFont'] for x in runtime.values()),'all',len(runtime))
