"""Slice the user's approved paint. Every changing field is removed from its
painted texture; actual game state is overlaid by DOM. Static labels are only
used if their semantic action/identity matches, never for sample balances."""
from PIL import Image, ImageDraw, ImageOps, ImageFilter
from pathlib import Path
import sys
src=Image.open(sys.argv[1]).convert('RGB')
out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
def crop(box):return src.crop(box)
def save(i,name):i.save(out/(name+'.webp'),lossless=True)
def rect_fill(i,b, sample=None):
    # Repaint a text-only rectangle from neighboring pixels in the same
    # reference texture; blend the 2pixel crop edge so no obvious seam remains.
    x0,y0,x1,y1=b;w=x1-x0;h=y1-y0
    if sample:
        patch=i.crop(sample).resize((w,h),Image.Resampling.LANCZOS)
    else:
        patch=Image.new('RGB',(w,h))
        for y in range(h):
            l=i.getpixel((max(0,x0-3),y0+y));r=i.getpixel((min(i.width-1,x1+2),y0+y))
            for x in range(w):
                t=(x+1)/(w+1);patch.putpixel((x,y),tuple(round(a*(1-t)+b*t) for a,b in zip(l,r)))
    mask=Image.new('L',(w,h));d=ImageDraw.Draw(mask);d.rectangle((1,1,w-2,h-2),fill=255);mask=mask.filter(ImageFilter.GaussianBlur(.7))
    i.paste(patch,(x0,y0),mask)
    return i
def ink_fill(i,b,sample,light=False):
    x0,y0,x1,y1=b;w=x1-x0;h=y1-y0
    patch=i.crop(sample).resize((w,h),Image.Resampling.BICUBIC)
    source=i.crop(b);m=Image.new('L',(w,h))
    for y in range(h):
      for x in range(w):
       r,g,b=source.getpixel((x,y));ink=(r>180 and g>185 and b>130) if light else (r<200 and g<180)
       if ink:m.putpixel((x,y),255)
    m=m.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.7));i.paste(patch,(x0,y0),m);return i
def whole_clean_panel(img):
    w,h=img.size
    clean=up.crop((22,111,294,124)).resize((w,h),Image.Resampling.BICUBIC)
    # Keep only exact gold painting rim and the genuine leaves in their
    # narrow bottom corners; no CTA, frozen counters, or bitmapped text.
    m=Image.new('L',(w,h))
    for y in range(h):
      for x in range(w):
       dist=min(x,w-1-x,y,h-1-y)
       # fade gold edge into exact paper texture.
       q=max(0,min(255,round(255*(10-dist)/4)))
       if y>h-55 and (x<58 or x>w-59):
        r,g,b=img.getpixel((x,y))
        if g>r*.91 and g>b*1.4 and g>35:q=255
       m.putpixel((x,y),q)
    m=m.filter(ImageFilter.GaussianBlur(.45));clean.paste(img,(0,0),m);return clean
def glyph(i,name):
    # Isolate only approved lettering, leaving the real parchment visible
    # underneath. Slight edge antialiasing keeps the original printed shape.
    im=i.convert('RGBA')
    for y in range(im.height):
      for x in range(im.width):
       r,g,b,_=im.getpixel((x,y));a=max(0,min(255,round((229-r)*2.8)))
       if r>225 and g>195:a=0
       if a and a<255:
        af=a/255;r=max(0,min(255,round((r-250*(1-af))/af)));g=max(0,min(255,round((g-231*(1-af))/af)));b=max(0,min(255,round((b-190*(1-af))/af)))
       im.putpixel((x,y),(r,g,b,a))
    save(im,name)
def pill(i,name,erase=None):
    i=i.copy()
    if erase:rect_fill(i,erase)
    w,h=i.size
    mask=Image.new('L',(w*4,h*4));d=ImageDraw.Draw(mask);d.rounded_rectangle((1,1,w*4-2,h*4-2),radius=h*2,fill=255)
    i=i.convert('RGBA');i.putalpha(mask.resize((w,h),Image.Resampling.LANCZOS));save(i,name)
# Exact shared summary. Original reference x14..330 y1084..1220; baked data
# erases numeric glyphs and passive name/description, not decorative pixels.
summary=crop((14,1084,330,1220))
# Fill the printed values from a narrow, unobstructed cream gradient of the
# neighboring level badge. The original icons and raised pill rims remain.
for b in [(125,14,144,31),(178,14,197,31),(231,14,249,31),(284,14,302,31)]:
  rect_fill(summary,b,(116,49,123,66))
rect_fill(summary,(58,45,122,71),(51,45,57,71))
rect_fill(summary,(207,39,299,58),(193,39,204,58))
# common badge is static when common; non-common uses themed actual rarity chip.
# preserve golden meter trim; fill its inner green width with paper track texture.

# reference bar boundaries x185..306; erase interior green only
rect_fill(summary,(187,58,304,71),(190,42,202,54))
# erase passive text from blank parchment extension to its right; keep both gold stars.
# Replace the complete passive paper region (not a rectangular text-shaped
# strip); then restore its genuine gold painted star from the untouched crop.
original=crop((14,1084,330,1220))
patch=original.crop((281,79,306,136)).resize((305,57),Image.Resampling.BICUBIC)
m=Image.new('L',patch.size,255);d=ImageDraw.Draw(m);d.rectangle((0,0,patch.width-1,patch.height-1),outline=0,width=2);m=m.filter(ImageFilter.GaussianBlur(1.5))
summary.paste(patch,(5,79),m)
summary.paste(original.crop((10,79,63,132)),(10,79))

save(summary,'exact-summary')
# Shared exact dock, real navigation hit areas remain the actual buttons.
save(crop((14,1458,330,1521)),'exact-dock')
# Each source crop aligned by its rendered paper frame.
up=crop((14,1250,330,1458));ev=crop((355,1243,669,1458));re=crop((695,1243,1009,1458))
# Panel-specific frame/backdrop. Remove dynamic content only by source-local paper
# samples; leave original corners, painted edge, foliage exactly as approved.
for name,img,boxes in [
('upgrade',up,[(69,20,253,58),(18,61,299,108),(57,127,258,180)]),
('evolution',ev,[(36,9,279,40),(64,40,256,57),(11,57,303,178),(71,179,242,214)]),
('research',re,[(21,11,306,103),(61,103,292,129),(8,130,306,166),(58,170,255,212)])]:
 bg=whole_clean_panel(img)
 if name!='upgrade':
   # The reference button hugs the bottom inside edge on these two panels.
   # Preserve the unobscured authentic lower edge from the Upgrade print.
   bg.paste(up.crop((0,up.height-12,up.width,up.height)).resize((img.width,12),Image.Resampling.BICUBIC),(0,img.height-12))
 save(bg,'exact-panel-'+name)
# Level badges (same paint, dynamic number removed).
p=up.crop((74,25,146,57));rect_fill(p,(12,5,60,28),(6,5,11,28));pill(p,'exact-level-cream')
# use exact painted arrow and growth row. Clear values and label, leave original border.
arrow=up.crop((150,31,174,49))
mask=Image.new('L',arrow.size)
for y in range(arrow.height):
 for x in range(arrow.width):
  r,g,b=arrow.getpixel((x,y));alpha=int(max(0,min(255,(g-r)*10))) if g>b+15 else 0;mask.putpixel((x,y),alpha)
arrow=arrow.convert('RGBA');arrow.putalpha(mask);save(arrow,'exact-arrow')
# Immutable title lettering from the approved print. This is only drawn when
# the actual title matches the artwork; no numeric game state is baked.
glyph(crop((79,1164,179,1182)),'exact-quick-cover-title')
glyph(crop((80,1182,160,1196)),'exact-always-active')
glyph(ev.crop((36,113,139,130)),'exact-rift-shadow-title')
glyph(ev.crop((190,113,280,130)),'exact-veil-walk-title')
glyph(re.crop((114,16,241,36)),'exact-wisp-research-title')
row=up.crop((19,62,298,108))
rect_fill(row,(8,5,row.width-8,row.height-5),(125,5,135,row.height-5))
save(row,'exact-growth-row')
# Shield cropped direct from approved grow row.
save(up.crop((35,67,70,102)),'exact-shield')
# Full reference CTA buttons, plus blank version preserving bevel and shading.
for n,img,b in [('upgrade',up,(59,128,258,180)),('choose',ev,(73,179,241,215)),('pin-wisp',re,(59,171,254,213))]:
 p=img.crop(b);pill(p,'exact-'+n)
 if n=='upgrade':
    blank=p.copy();rect_fill(blank,(45,9,158,46),(29,9,43,46));pill(blank,'exact-button-blank')
# Milestone cream/selected badges, use dynamic real milestone text.
m=ev.crop((40,10,101,39));rect_fill(m,(13,5,49,25),(7,5,12,25));pill(m,'exact-milestone-on')
m=ev.crop((129,11,187,39));rect_fill(m,(10,4,49,25),(5,4,9,25));pill(m,'exact-milestone-off')
# Exact illustrated evolution choice parchment frame.
for n,box in [('left',(14,58,155,178)),('right',(160,58,301,178))]:
 z=ev.crop(box);rect_fill(z,(4,3,z.width-4,z.height-2),(126,55,136,108));save(z,'exact-branch-'+n)
save(ev.crop((41,129,57,143)),'exact-link')
save(ev.crop((19,63,151,110)),'exact-rift-shadow')
save(ev.crop((164,63,296,110)),'exact-veil-walk')
# Research visual exact rows and matching purple stamp.
save(re.crop((23,10,105,103)),'exact-wisp-stamp')
save(re.crop((116,44,149,75)),'exact-research-stamp')
save(re.crop((229,74,261,104)),'exact-research-empty')
save(re.crop((65,106,87,129)),'exact-gift')
for n,b in [('win',(10,131,156,165)),('loss',(162,131,303,165))]:
 z=re.crop(b)
 # Use the exact blank reference growth parchment gradient; no text-bearing
 # sample strip can accidentally replicate a number or word.
 x0,y0,x1,y1=(42,2,z.width-4,z.height-1)
 patch=row.crop((123,5,134,row.height-5)).resize((x1-x0,y1-y0),Image.Resampling.BICUBIC)
 z.paste(patch,(x0,y0))
 # Clean and preserve the gold lower edge without any text descenders.
 edge=z.crop((29,z.height-2,38,z.height)).resize((x1-x0,2),Image.Resampling.BICUBIC);z.paste(edge,(x0,z.height-2))
 save(z,'exact-result-'+n)
# Exact title plaque and quick-cover ribbon for Bloom crew. Remove Wisp's
# changing title, role, and deployment number; retain decorative gold/paint.
p=crop((34,1009,307,1083))

# The title art has a purple ornamental silhouette; preserve only cutout.
w,h=p.size;mask=Image.new('L',(w*4,h*4));d=ImageDraw.Draw(mask)
d.rounded_rectangle((1,1,w*4-2,54*4),radius=22*4,fill=255)
d.rounded_rectangle((39*4,43*4,235*4,h*4-1),radius=16*4,fill=255)
p=p.convert('RGBA');p.putalpha(mask.resize((w,h),Image.Resampling.LANCZOS));save(p,'exact-bloom-plaque')
