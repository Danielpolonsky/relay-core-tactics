"""Cut the approved 1448x1086 Relay concept sheet #4 into physical UI sprites.
Usage: python tools/extract-pause-rope-art.py /path/to/approved-concepts-4-5.png
No board content is retained outside each physical art silhouette.
"""
from PIL import Image,ImageDraw
from pathlib import Path
import sys
if len(sys.argv)!=2: raise SystemExit(__doc__)
src=Image.open(sys.argv[1]).convert('RGBA')
if src.size != (1448,1086): raise ValueError("Expected the original concept sheet dimensions")
out=Path(__file__).resolve().parents[1]/'dist'/'pause-rope';out.mkdir(exist_ok=True)
# Exact hand-painted approved art, cut around each physical element. No board pixels
# outside silhouette are included; the original game supplies the stationary pond.
items={
'title':[(154,344),(157,326),(151,318),(162,306),(178,299),(175,283),(181,270),(195,268),(198,257),(216,257),(229,251),(245,250),(263,253),(284,248),(302,259),(333,248),(346,241),(360,240),(374,245),(397,228),(418,247),(441,241),(460,245),(486,259),(507,251),(529,266),(548,253),(562,249),(579,258),(595,261),(611,269),(620,285),(629,294),(639,307),(626,313),(638,329),(640,340),(618,334),(609,326),(607,353),(599,374),(580,391),(558,394),(536,386),(511,389),(489,386),(467,381),(436,384),(397,391),(369,383),(344,383),(314,385),(284,389),(263,388),(244,396),(219,392),(202,379),(192,367),(182,350),(179,337),(168,338)],
'saved':[(266,413),(281,396),(514,395),(528,413),(514,437),(280,437)],
'resume':[(137,524),(147,511),(171,507),(177,493),(188,479),(209,468),(234,463),(552,463),(577,468),(597,477),(613,489),(620,505),(636,505),(650,512),(636,523),(634,534),(642,552),(644,563),(632,560),(619,551),(610,560),(608,574),(598,585),(592,574),(575,573),(550,572),(237,571),(212,570),(190,563),(181,553),(174,573),(160,583),(153,563),(150,548),(156,533)],
'menu':[(220,641),(240,609),(253,600),(555,600),(570,608),(587,642),(567,671),(551,684),(255,684),(240,674)],
'prefs':[(200,741),(202,729),(218,720),(208,710),(203,703),(219,696),(237,698),(252,706),(543,705),(559,698),(581,699),(592,707),(578,720),(590,731),(599,746),(582,746),(589,766),(580,778),(570,767),(552,774),(251,774),(233,767),(217,747),(198,749)],
'concede':[(220,830),(220,815),(234,801),(249,793),(552,793),(567,803),(578,820),(581,833),(576,845),(565,860),(548,867),(252,867),(237,861),(225,848)],
'rope':[(225,54),(240,54),(239,65),(240,81),(239,97),(240,112),(239,127),(240,143),(238,159),(238,177),(235,183),(224,183),(223,170),(224,151),(223,133),(224,117),(223,99),(224,83),(223,66)],
'knot':[(216,185),(228,183),(238,187),(244,198),(244,209),(247,220),(242,232),(238,245),(235,263),(219,264),(216,254),(222,238),(220,221),(216,210),(213,200)],
}
def cut(name,points):
 x0=min(x for x,y in points)-2;y0=min(y for x,y in points)-2;x1=max(x for x,y in points)+3;y1=max(y for x,y in points)+3
 box=(x0,y0,x1,y1);im=src.crop(box);m=Image.new('L',(im.width*4,im.height*4))
 ImageDraw.Draw(m).polygon([((x-x0)*4,(y-y0)*4) for x,y in points],fill=255)
 im.putalpha(m.resize(im.size,Image.Resampling.LANCZOS));im.save(out/(name+'.webp'),lossless=True)
 return im,box
def blank(name,im,box,rect):
 # Sample the uninterrupted painted surface in the same rows, preserving wood
 # grain and gold bevels outside the dynamic lettering area.
 x0,y0,x1,y1=rect;x0-=box[0];x1-=box[0];y0-=box[1];y1-=box[1]
 a=im.copy()
 for y in range(y0,y1):
  for x in range(x0,x1):
   f=(x-x0)/max(1,x1-x0-1);l=a.getpixel((x0-4,y));r=a.getpixel((x1+4,y));
   # Original texture sampled along the row; blend toward its nearest end.
   a.putpixel((x,y),tuple(round(l[i]*(1-f)+r[i]*f) for i in range(4)))
 a.save(out/(name+'-blank.webp'),lossless=True)
for n,pts in items.items():
 im,box=cut(n,pts)
 if n=='title':blank(n,im,box,(329,275,467,302))
 if n=='saved':
  blank(n,im,box,(296,402,498,427))
  a=Image.open(out/(n+'-blank.webp')).convert('RGBA')
  lx,ly=box[:2]
  for y in range(402,427):
   for x in range(296,498):
    u=im.getpixel((x-lx,401-ly));v=im.getpixel((x-lx,428-ly));t=(y-402)/25
    # preserve the painted horizontal grain with uninterrupted interior colors
    a.putpixel((x-lx,y-ly),tuple(round(u[i]*(1-t)+v[i]*t) for i in range(4)))
  a.save(out/(n+'-blank.webp'),lossless=True)
 if n=='resume':blank(n,im,box,(292,487,578,542))
 if n=='menu':blank(n,im,box,(342,613,519,668))
 if n=='prefs':blank(n,im,box,(323,721,533,757))
print([(p.name,Image.open(p).size) for p in out.glob('*.webp')])
