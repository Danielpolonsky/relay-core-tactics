"""Extract only approved painted chrome and static labels, never sample player data.
Usage: python tools/crop-approved-top-three.py /path/to/approved.jpg
"""
import sys
from pathlib import Path
from PIL import Image,ImageFilter,ImageOps,ImageDraw
import json
src=Image.open(sys.argv[1]).convert('RGB')
assert src.size==(1024,1536)
out=Path('dist/progression-card-assets')
out.mkdir(exist_ok=True)
def crop(b):return src.crop(b)
def put(name,im):im.save(out/(name+'.webp'),quality=98,method=6)
# A true 316 × 736 view crop: frame excluded; the top 18 pixels covered by
# the reference's black hardware island are reconstructed with existing art.
C=(15,331);S=(353,671);E=(695,1014);Y0=15;Y1=751;H=Y1-Y0
canopy=Image.open('dist/lagoon/decks-canopy.webp').convert('RGB')
def header(x):
 a,b=x;im=crop((a,Y0,b,104));# Keep real reference leaves and sun rays outside the masked hardware.
 band=canopy.resize((b-a,round(canopy.height*(b-a)/canopy.width)),Image.Resampling.LANCZOS).crop((0,0,b-a,26))
 mask=Image.new('L',band.size);px=mask.load()
 for y in range(mask.height):
  for x in range(mask.width):
   cx=max(0,min(1,(x-78)/11,(240-x)/11))
   cy=max(0,min(1,(26-y)/8))
   edge=max(0,min(1,(13-x)/6,(12-y)/5),min(1,(x-(b-a-13))/6,(12-y)/5))
   px[x,y]=round(255*max(cx*cy,edge))
 im.paste(band,(0,0),mask)
 return im
def erase(im,rect,material,feather=3):
 """Rectangular sample-label removal from approved painted material.
 Copy texture from an unlettered patch within the same control, feather
 a few pixels so the original carved border, shading, and grain survive."""
 x,y,X,Y=rect;m=im.crop(material).resize((X-x,Y-y),Image.Resampling.BICUBIC);mask=Image.new('L',m.size,255)
 if feather:
  for xx in range(m.width):
   for yy in range(m.height):
    d=min(xx,yy,m.width-1-xx,m.height-1-yy)
    if d<feather:mask.putpixel((xx,yy),round(255*d/feather))
 im.paste(m,(x,y),mask)
 return im
# Catalog: exact static title, default preset strip, tabs and original dock.
# Dynamic active deck, card count, filter, card energy, level and copy amounts
# remain runtime controls/labels.
put('exact-catalog-header',header(C))
strip=crop((C[0],104,C[1],158));put('exact-catalog-deck',strip)
blank=strip.copy()
erase(blank,(54,15,157,37),(146,15,156,37),1)
put('exact-catalog-deck-blank',blank)
put('exact-catalog-tabs',crop((C[0],158,C[1],195)))
filt=crop((C[0],195,C[1],232))
# Keep drawn arrow & all moulded wood, remove only the two sample texts.
erase(filt,(17,7,115,27),(104,7,113,27),2)
erase(filt,(224,6,303,28),(205,6,220,28),2)
put('exact-catalog-filter',filt)
put('exact-catalog-dock',crop((C[0],655,C[1],Y1)))
# Wood visible between actual scrollable cards. Use genuine approved grain.
wood=crop((C[0],232,C[1],237)).resize((316,45),Image.Resampling.BICUBIC)
put('exact-catalog-wood',wood)
# Footer is painted but label/copy counts must always come from actual viewItem.
plate=crop((21,322,94,341))
# Remove sample numbers and green ready badge with blank original wooden grain;
# mirror the left carved end to the right so there is never a pre-painted badge.
plate.paste(ImageOps.mirror(plate.crop((0,0,14,19))),(59,0))
put('exact-ready-arrow',crop((78,323,94,340)))
blank=crop((171,204,205,222)).resize((65,14),Image.Resampling.BICUBIC)
plate.paste(blank,(4,2))
put('exact-level-plate',plate)
# Spell detail: independent darker original header, not the Catalog header.
spHead=header(S)
# Original sample card intrudes into the last 9 pixels of the header; cover
# its small cap with the nearby real lagoon texture before drawing the live card.
spHead.paste(spHead.crop((45,80,80,89)).resize((144,9),Image.Resampling.BICUBIC),(85,80))
put('exact-sp-header',spHead)
hero=crop((S[0],104,S[1],250))
# Remove the card baked into the reference; actual selected card overlaps this
# masked area. Preserve the light rays, left/right leaves, and carved plaque.
patch=hero.crop((28,0,65,146)).resize((142,146),Image.Resampling.BICUBIC)
hero.paste(patch,(86,0))
put('exact-sp-hero',hero)
put('exact-sp-dock',crop((S[0],663,S[1],Y1)))
# The approved outer carved frame, top parchment and foliage are extracted as
# blank artwork. Build the interior from the actual reference paper margin,
# eliminating its original card name, rarity, rule, buttons and sample numbers.
frame=crop((S[0],249,S[1],668));w,h=frame.size
paper=crop((373,303,394,371)).resize((w,h),Image.Resampling.BICUBIC)
# Horizontally blend the source parchment into a broad drawn surface.
paper=Image.blend(paper,ImageOps.mirror(paper),.35)
mask=Image.new('L',(w,h));mp=mask.load()
def clamp(x):return max(0,min(1,x))
for y in range(h):
 for x in range(w):
  side=max(clamp((15-x)/6),clamp((x-(w-15))/6))
  top=clamp((30-y)/10)*max(clamp((78-x)/15),clamp((x-(w-78))/15))
  bottom=clamp((y-(h-45))/13)*max(clamp((48-x)/12),clamp((x-(w-48))/12))
  # lower margin leaves widen toward the base; do not copy sample button ends
  if y>h-20:bottom=max(bottom,clamp((65-x)/9),clamp((x-(w-65))/9))
  rim=clamp((y-(h-9))/5)
  mp[x,y]=round(255*max(side,top,bottom,rim))
panel=Image.composite(frame,paper,mask)
put('exact-sp-paper',panel)
# Inner region has the distinct double gold contour of the approved mockup.
# The central fill is source-paper texture; preserve exact border strips using
# a thin feather, keeping all text/counts/branch artwork out of the frame.
inner=crop((356,410,668,668));iw,ih=inner.size
innerPaper=crop((373,303,394,371)).resize((iw,ih),Image.Resampling.BICUBIC)
innerPaper=Image.blend(innerPaper,ImageOps.mirror(innerPaper),.45)
m=Image.new('L',(iw,ih));px=m.load()
for y in range(ih):
 for x in range(iw):
  side=max(clamp((13-x)/5),clamp((x-(iw-13))/5))
  top=clamp((13-y)/4)
  # The frame does not own the outer bottom foliage (which stays in panel).
  bottom=clamp((y-(ih-8))/4)
  # The approved foliage rises at the bottom corners; retain it but never
  # copy the sample button or owner line from the center.
  corner=clamp((y-(ih-45))/12)*max(clamp((47-x)/10),clamp((x-(iw-47))/10))
  if y>ih-18:corner=max(corner,clamp((65-x)/9),clamp((x-(iw-65))/9))
  px[x,y]=round(255*max(side,top,bottom,corner))
put('exact-sp-inner',Image.composite(inner,innerPaper,m))
# Two real tabs, copied separately from their selected and unselected reference.
put('exact-sp-tabs-upgrade',crop((373,374,648,412)))
put('exact-sp-tabs-evolution',crop((713,374,991,412)))
# Accurate carved plates for dynamic current/next values and milestone pills.
def clean_pill(im,green=False):
 w,h=im.size
 # Sample pristine colors before the text from the left/right inner edge
 # and retain carved gold rim; no lettering anywhere in this blank plate.
 for y in range(5,h-5):
  a=im.getpixel((7,y));b=im.getpixel((w-8,y))
  for x in range(8,w-8):
   t=(x-8)/max(1,w-16);im.putpixel((x,y),tuple(round(A*(1-t)+B*t) for A,B in zip(a,b)))
 return im
put('exact-sp-level',clean_pill(crop((429,430,497,461))))
put('exact-sp-milestone',clean_pill(crop((825,423,885,453))))
active=crop((736,423,802,453));active.paste(crop((747,430,751,445)).resize((49,16),Image.Resampling.BICUBIC),(9,7));put('exact-sp-milestone-active',active)
# Row contour and texture from reference, with every sample label, numeric
# growth, icon, arrow, progress fill and copies count removed.
# Fill with unlettered source parchment and preserve the carved row border.
def row_plate(im):
 w,h=im.size;mat=crop((373,307,394,370)).resize((w-10,h-8),Image.Resampling.BICUBIC)
 im.paste(mat,(5,4));return im
put('exact-sp-stat-row',row_plate(crop((374,467,647,509))))
put('exact-sp-copy-row',row_plate(crop((373,527,647,575))))
# Keep the specific real Heal / stacked-cards icons and exact green arrow.
def cutout(im,kind):
 im=im.convert('RGBA');w,h=im.size
 if kind=='heal':
  mask=Image.new('L',(w*4,h*4));ImageDraw.Draw(mask).ellipse((2,2,w*4-3,h*4-3),fill=255);mask=mask.resize((w,h),Image.Resampling.LANCZOS);im.putalpha(mask);return im
 if kind=='copies':
  mask=Image.new('L',(w*4,h*4));ImageDraw.Draw(mask).polygon([(1*4,6*4),(21*4,1*4),(38*4,2*4),(42*4,7*4),(40*4,33*4),(34*4,36*4),(19*4,31*4),(9*4,36*4),(4*4,30*4)],fill=255);mask=mask.resize((w,h),Image.Resampling.LANCZOS);im.putalpha(mask);return im
 for y in range(h):
  for x in range(w):
   r,g,b,_=im.getpixel((x,y));alpha=round(255*max(0,min(1,(g-r+8)/28,(g-b+5)/30))) if g>r-4 and g>b else 0
   im.putpixel((x,y),(r,g,b,alpha))
 return im
put('exact-sp-heal',cutout(crop((385,473,416,505)),'heal'))
put('exact-sp-copies',cutout(crop((392,533,435,570)),'copies'))
put('exact-sp-arrow',cutout(crop((502,434,528,455)),'arrow'))
# Exact action artwork: these are static functionality labels, not player data.
put('exact-sp-upgrade-button',crop((406,584,616,634)))
put('exact-sp-choose-button',crop((761,622,938,660)))
# Blank branch chrome with round gilded border and rich drawn paper. Preserve
# corner contour, remove both mockup names/gates/rules/illustrations; runtime art
# and text are inserted on top of this one shared plaque.
branch=crop((707,478,850,616));bw,bh=branch.size
mat=crop((373,303,394,371)).resize((bw,bh),Image.Resampling.BICUBIC)
ma=Image.new('L',(bw,bh));bpx=ma.load()
for y in range(bh):
 for x in range(bw):
  bpx[x,y]=round(255*max(clamp((8-x)/4),clamp((x-(bw-8))/4),clamp((7-y)/3),clamp((y-(bh-7))/3)))
put('exact-sp-branch',Image.composite(branch,mat,ma))
# Measured screen coordinates from native, excluding handset border.
anchors={'reference_size':[316,736],'catalog':{'header':[15,104],'strip':[104,158],'tabs':[158,195],'filter':[195,232],'grid':[232,647],'dock':[647,751],'tile':[21,237,94,341],'row2_y':347,'row3_y':458,'row4_y':566},
 'spell':{'header':[15,104],'hero':[104,249],'card':[438,95,581,267],'paper':[249,668],'title_y':272,'rarity_y':301,'rule_y':331,'tabs':[374,412],'inner':[412,668],'level_pills':[430,461],'stat':[467,509],'copies':[527,575],'upgrade_button':[584,634],'owner_y':640,'evolution_milestones':[423,453],'evolution_caption_y':458,'branches':[478,616],'choose':[620,663],'dock':[667,751]}}
Path('tools/approved-top-three-anchors.json').write_text(json.dumps(anchors,indent=2)+'\n')
