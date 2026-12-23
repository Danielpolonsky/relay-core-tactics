"""Extract the approved Matriarch scene/wooden silhouette, keeping the painted
hero, ornament, icons and gold details; replace ONLY baked lettering with
neighboring texture so game values and controls can be real HTML. Original
approved mockup is never rewritten. Reproduce with the immutable Library PNG.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from scipy.ndimage import gaussian_filter1d
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
original=Image.open(src).convert('RGB');assert original.size==(899,1749)
x=np.array(original,dtype=np.float32)
# All regions are tightly constrained to the mockup's painted label interiors.
# Grain resynthesis interpolates two untouched strips from the same physical
# plaque, preserving its true directional light and wood/paper texture.
def erase(box,axis,bef,aft,feather=7):
 x0,y0,x1,y1=box;w=x1-x0;h=y1-y0
 if axis=='x':
  a=x[y0:y1,bef[0]:bef[1]];b=x[y0:y1,aft[0]:aft[1]]
  c0=gaussian_filter1d(np.median(a,axis=1),1.7,axis=0);c1=gaussian_filter1d(np.median(b,axis=1),1.7,axis=0)
  t=np.linspace(0,1,w)[None,:,None];fill=c0[:,None,:]*(1-t)+c1[:,None,:]*t
  # Repeating small texture residual; source strip is itself actual painted grain.
  noise=a-gaussian_filter1d(a,3,axis=1);fill+=np.tile(noise,(1,(w+noise.shape[1]-1)//noise.shape[1],1))[:,:w]*.08
 else:
  a=x[bef[0]:bef[1],x0:x1];b=x[aft[0]:aft[1],x0:x1]
  c0=gaussian_filter1d(np.median(a,axis=0),2,axis=0);c1=gaussian_filter1d(np.median(b,axis=0),2,axis=0)
  t=np.linspace(0,1,h)[:,None,None];fill=c0[None,:,:]*(1-t)+c1[None,:,:]*t
  noise=a-gaussian_filter1d(a,3,axis=0);fill+=np.tile(noise,((h+noise.shape[0]-1)//noise.shape[0],1,1))[:h]*.08
 # Feather outside source lettering by a few pixels, never hide neighboring
 # crown, heart, flourish, inset edge or button bevel.
 yy,xx=np.mgrid[0:h,0:w];m=np.minimum.reduce([yy,xx,h-1-yy,w-1-xx]);alpha=np.minimum(1,m/feather)[...,None]
 x[y0:y1,x0:x1]=x[y0:y1,x0:x1]*(1-alpha)+fill*alpha
# Title, rarity, health, ability rule, Crew facts plus its chevron.
erase((300,317,609,384),'y',(308,316),(385,392),6)
erase((384,975,580,1027),'x',(376,383),(580,585),4)
erase((397,1068,576,1120),'x',(389,396),(576,584),5)
erase((139,1169,764,1229),'y',(1148,1165),(1233,1250),7)
erase((301,1310,596,1366),'x',(274,295),(601,625),6)
# Carefully traced silhouette of the actual wooden frame, including leaf tips,
# the crown finial and distinctive attached Close control (not the old board).
# Exterior antialiasing is derived at 2x then reduced to the exact source size.
contour=[(448,196),(461,209),(478,229),(489,241),(505,235),(526,235),(540,241),(545,254),(541,267),(562,254),(586,245),(611,240),(638,241),(662,247),(677,257),(679,265),(661,259),(640,264),(614,275),(596,282),(628,281),(659,278),(686,283),(711,294),(723,309),(735,294),(751,282),(773,275),(793,275),(816,283),(834,296),(847,317),(855,339),(855,363),(850,382),(837,399),(822,408),(808,409),(828,431),(847,470),(863,512),(866,553),(858,589),(861,640),(858,716),(858,812),(859,911),(858,1007),(858,1100),(863,1200),(862,1308),(850,1368),(835,1400),(807,1430),(778,1446),(739,1455),(685,1460),(626,1462),(571,1457),(530,1448),(495,1445),(451,1483),(412,1446),(366,1453),(304,1461),(244,1462),(186,1457),(132,1448),(91,1424),(58,1394),(38,1362),(31,1314),(32,1261),(32,1160),(35,1071),(36,968),(36,875),(34,778),(33,703),(30,641),(26,600),(22,575),(28,555),(29,533),(29,498),(34,470),(44,444),(66,415),(94,392),(91,383),(101,367),(81,372),(66,367),(61,358),(73,351),(99,347),(114,334),(99,322),(79,326),(64,328),(64,321),(81,310),(111,300),(143,299),(168,296),(181,279),(169,276),(166,264),(180,254),(207,248),(231,247),(257,252),(279,264),(297,264),(278,246),(262,236),(256,224),(271,213),(297,212),(323,217),(351,226),(369,239),(383,239),(415,230),(436,210)]
m=Image.new('L',(1798,3498));draw=ImageDraw.Draw(m);draw.polygon([(a*2,b*2) for a,b in contour],fill=255)
m=m.resize(original.size,Image.Resampling.LANCZOS)
# Preserve original artwork only within the traced mask.
im=Image.fromarray(np.clip(x,0,255).astype(np.uint8),'RGB').convert('RGBA');im.putalpha(m)
box=(19,194,870,1487);im=im.crop(box);im.save(out/'matriarch.webp',quality=97,method=4)
# Genuine paper texture from the blank lower approved sheet, used for expanded facts.
paper=original.crop((96,1147,799,1165));paper=paper.resize((703,145),Image.Resampling.BICUBIC);paper.save(out/'paper.webp',quality=90,method=4)
print(im.size,(out/'matriarch.webp').stat().st_size)
