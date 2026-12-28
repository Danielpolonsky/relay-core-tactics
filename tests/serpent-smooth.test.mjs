// The head between its painted views, and the painting work shared out between refreshes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {turned} from '../dist/ferry/leviathan.js'
const V=5.625*Math.PI/180,W=1.36,ct=Math.cos(.27),st=Math.sin(.27),cast=(y,[a,b,z])=>{const c=Math.cos(y),s=Math.sin(y),X=a-.2;return [(c*X-s*z)/W+.5,.5-(ct*b-st*(s*X+c*z)-.03)/W]},go=(m,[u,v])=>[m[0]*u+m[2]*v+m[4],m[1]*u+m[3]*v+m[5]]
test('a painted view turned to its own angle is untouched',()=>{for(const p of [[.28,0,-.34],[.05,-.2,-.3]])turned(p,.4,.4).forEach((v,i)=>assert(Math.abs(v-[1,0,0,1,0,0][i])<1e-12))})
test('a point on the measured surface lands exactly where that angle would paint it',()=>{
 for(let y=-1.5;y<1.5;y+=.23)for(const d of [-V,-.03,.05,V])for(const [cx,sy] of [[-.4,.1],[.3,-.2],[.1,.25]]){const p=[.25,.1,-.35],zc=p[0]+p[1]*cx+p[2]*sy,b=(sy+st*zc)/ct,X=Math.cos(y)*cx+Math.sin(y)*zc,z=-Math.sin(y)*cx+Math.cos(y)*zc,q=[X+.2,b,z],a=go(turned(p,y,y+d),cast(y,q)),e=cast(y+d,q);assert(Math.hypot(a[0]-e[0],a[1]-e[1])<1e-9)}
})
