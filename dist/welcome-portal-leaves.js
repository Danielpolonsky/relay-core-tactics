// Individual source-registered leaf sprites. No rectangular scenery patch
// ever moves. Each leaf has its own silhouette, stem pivot and static clean
// plate, sampled from pixels just outside that exact contour.
const defs=[
 // upper left hanging leaves, beneath the daisies
 {pivot:[79,93],p:'M79 92 Q60 94 57 111 Q52 129 67 143 L77 151 Q92 139 94 119 Q96 101 79 92Z',box:[51,87,49,67],a:.077},
 {pivot:[105,71],p:'M100 70 Q111 68 120 76 Q131 89 128 105 Q125 117 121 124 Q112 111 101 104 Q91 94 93 82 Q95 74 100 70Z',box:[89,65,44,63],a:.092},
 {pivot:[161,43],p:'M157 43 Q172 49 176 61 Q179 70 171 84 Q164 77 153 64 Q144 51 157 43Z',box:[141,38,40,51],a:.064},
 // right upper leaves; fixed blossoms and branch stay outside masks
 {pivot:[433,48],p:'M431 47 Q453 42 466 58 Q478 71 467 91 Q457 79 447 76 Q430 68 431 47Z',box:[426,41,53,55],a:.095},
 {pivot:[497,89],p:'M498 87 Q510 88 510 102 Q510 119 470 139 Q466 118 474 103 Q482 91 498 87Z',box:[462,82,52,62],a:.082},
 // narrow side fronds with individually fixed stem roots
 {pivot:[19,231],p:'M19 230 Q32 229 48 242 Q56 249 60 259 Q44 256 33 249 Q21 241 19 230Z',box:[15,226,49,37],a:.10},
 {pivot:[19,304],p:'M19 303 Q37 303 41 318 Q43 330 35 339 Q21 326 19 303Z',box:[15,299,30,44],a:.11},
 {pivot:[539,226],p:'M539 224 Q524 219 511 232 Q501 240 496 253 Q518 248 530 237 Q536 232 539 224Z',box:[492,217,51,40],a:.096},
 {pivot:[536,265],p:'M535 265 Q516 266 510 282 Q503 302 514 318 Q526 296 534 281 Q538 270 535 265Z',box:[499,261,43,61],a:.11},
 // foreground blades. Near foliage sways more than the canopy.
 {pivot:[1,822],p:'M1 822 Q18 789 36 780 Q62 772 83 781 Q62 785 47 795 Q20 814 1 822Z',box:[0,768,88,59],a:.084},
 {only:'base',pivot:[1,850],p:'M1 850 Q13 826 38 819 Q75 809 106 831 Q120 842 127 854 Q105 844 85 848 Q49 859 1 850Z',box:[0,809,132,54],a:.074},
 {only:'base',pivot:[551,870],p:'M551 868 Q539 835 508 831 Q458 826 416 861 Q444 853 465 866 Q500 883 551 881Z',box:[411,825,146,56],a:.07},
 {pivot:[552,842],p:'M552 842 Q522 828 507 803 Q495 788 490 779 Q527 786 542 812 Q550 828 552 842Z',box:[485,774,72,73],a:.085},
 // Tall outpaint foliage has its own independently registered geometry.
 // Values here are native tall coordinates converted below to original scene y.
 {only:'tall',tall:true,pivot:[112,0],p:'M112 0 Q133 0 142 12 Q142 31 130 45 Q117 35 114 20 Q112 9 112 0Z',box:[108,0,38,49],a:.10},
 {only:'tall',tall:true,pivot:[510,3],p:'M510 2 Q494 2 485 18 Q477 28 476 41 Q493 35 505 25 Q517 12 510 2Z',box:[472,0,49,45],a:.095},
 {only:'tall',tall:true,pivot:[2,1115],p:'M2 1113 Q21 1071 54 1059 Q105 1035 146 1069 Q110 1059 84 1084 Q41 1115 2 1113Z',box:[0,1042,151,77],a:.060},
 {only:'tall',tall:true,pivot:[552,1115],p:'M552 1115 Q541 1080 511 1074 Q479 1068 450 1080 Q483 1085 506 1103 Q529 1121 552 1126Z',box:[445,1066,112,65],a:.068},
 {only:'tall',tall:true,pivot:[553,1180],p:'M553 1181 Q540 1133 507 1121 Q447 1108 402 1162 Q436 1147 468 1156 Q516 1182 553 1181Z',box:[397,1114,160,72],a:.057}
];
function canvas(w,h){const a=document.createElement('canvas');a.width=w;a.height=h;return a;}
function prepare(def,art,off){
 const [x,y,w,h]=def.box,dy=def.tall?-off:0,sourceY=y+(def.tall?0:off);
 if(x+w>art.naturalWidth||sourceY<0||sourceY+h>art.naturalHeight)return null;
 const original=canvas(w,h),oc=original.getContext('2d',{willReadFrequently:true});oc.drawImage(art,x,sourceY,w,h,0,0,w,h);
 const src=oc.getImageData(0,0,w,h),mask=canvas(w,h),mc=mask.getContext('2d',{willReadFrequently:true});mc.translate(-x,-y);mc.fillStyle='#fff';mc.fill(new Path2D(def.p));const alpha=mc.getImageData(0,0,w,h).data;
 const sprite=canvas(w,h),sc=sprite.getContext('2d');sc.drawImage(original,0,0);sc.globalCompositeOperation='destination-in';sc.drawImage(mask,0,0);
 // Build a static edge-matched underpainting from nearest true exterior
 // pixels. Only the original silhouette is covered; no surrounding scene
 // is pulled, shifted or continually redrawn as a moving rectangle.
 const owners=new Int32Array(w*h).fill(-1),queue=new Int32Array(w*h);let front=0,back=0;
 for(let i=0;i<w*h;i++)if(!alpha[i*4+3]){
  const X=i%w,Y=Math.floor(i/w);let safe=true;
  for(let j=-2;j<=2&&safe;j++)for(let k=-2;k<=2;k++){if(X+k>=0&&X+k<w&&Y+j>=0&&Y+j<h&&alpha[((Y+j)*w+X+k)*4+3]>0){safe=false;break;}}
  if(safe){owners[i]=i;queue[back++]=i;}
 }
 if(!back)return null;
 while(front<back){const i=queue[front++],X=i%w,Y=Math.floor(i/w);
  for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){const j=(Y+b)*w+X+a;if(X+a<0||X+a>=w||Y+b<0||Y+b>=h||owners[j]>=0)continue;owners[j]=owners[i];queue[back++]=j;}
 }
 const under=canvas(w,h),uc=under.getContext('2d'),out=uc.createImageData(w,h);
 for(let i=0;i<w*h;i++){const o=i*4;if(!alpha[o+3])continue;const si=owners[i]*4;out.data[o]=src.data[si];out.data[o+1]=src.data[si+1];out.data[o+2]=src.data[si+2];out.data[o+3]=alpha[o+3];}
 uc.putImageData(out,0,0);
 return {sprite,under,x,y:y+dy,pivot:[def.pivot[0],def.pivot[1]+dy],amp:def.a,w,h};
}
export function createPortalLeaves(){
 let key='',sprites=[];
 return (c,t,art,off)=>{
  const id=art.currentSrc+':'+off;if(id!==key){
   const tall=!!off;try{sprites=defs.filter(d=>!d.only||d.only===(tall?'tall':'base')).map(d=>prepare(d,art,off)).filter(Boolean);key=id;}catch{return;}
  }
  const gust=.35*Math.sin(t*.77)+.18*Math.sin(t*1.48+.3);
  for(let i=0;i<sprites.length;i++){
   const a=sprites[i],phase=i*1.813,angle=a.amp*(gust+.60*Math.sin(t*(1.45+i%4*.14)+phase)+.20*Math.sin(t*2.83+phase*1.4));
   c.drawImage(a.under,a.x,a.y);
   c.save();c.translate(...a.pivot);c.rotate(angle);c.translate(-a.pivot[0],-a.pivot[1]);c.drawImage(a.sprite,a.x,a.y);c.restore();
  }
 };
}

export const portalLeafMaskSpecs=()=>defs.map(d=>({...d,pivot:[...d.pivot],box:[...d.box]}));
