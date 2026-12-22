#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <string>
using namespace std;
constexpr float P=3.14159265f,T=2*P;
float sq(float f){return f*f;}
float sat(float x){return clamp(x,0.f,1.f);}
float ease(float u){u=sat(u);return u*u*(3-2*u);}
float e(float t,float a,float b){return ease((t-a)/(b-a));}
float gate(float t,float a,float b,float c,float d){return e(t,a,b)-e(t,c,d);}
struct V{
 float x=0,y=0,z=0;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float f)const{return{x*f,y*f,z*f};}
 V operator*(V f)const{return{x*f.x,y*f.y,z*f.z};}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float mag(V a){return sqrt(dot(a,a));}
V unit(V a){return a*(1.f/max(.00001f,mag(a)));}
template<class U>U mix(U a,U b,float f){return a+(b-a)*f;}
const V X{1,0,0},Y{0,1,0},Z{0,0,1},white{1,1,1};
struct F{
 V p={},x=X,y=Y,z=Z;
 V dir(V q)const{return x*q.x+y*q.y+z*q.z;}
 V operator()(V q)const{return p+dir(q);}
 F move(V q)const{return {(*this)(q),x,y,z};}
 F yaw(float a)const{return {p,x*cos(a)-z*sin(a),y,x*sin(a)+z*cos(a)};}
 F pitch(float a)const{return {p,x,y*cos(a)+z*sin(a),z*cos(a)-y*sin(a)};}
 F roll(float a)const{return {p,x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),z};}
};
F axis(V p,V up,V ref=Z){up=unit(up);if(abs(dot(up,ref))>.99)ref=X;V x=unit(cross(up,ref));return {p,x,up,cross(x,up)};}
enum M{Gold,Brass,Milk,Cream,Trim,Emerald,Velvet,Aqua,Ink,Lens,Eye,Wood,Bark,Line,Orange,Fin,White,Red,Iron,Sole,Pelt};
V col[]={{255,172,32},{173,91,16},{255,227,177},{255,242,202},{247,197,118},{0,146,135},{6,112,105},{0,214,191},{55,28,17},{34,29,28},{70,255,255},{157,77,22},{97,48,17},{251,248,206},{252,114,18},{255,175,21},{255,252,239},{247,63,19},{54,45,38},{123,78,36},{255,236,202}};
constexpr int S=3,W=360*S,H=328*S,B=800;
struct Q{V p,n;};
struct Tri{Q a,b,c;M m;};
vector<Tri> tris;
void tri(Q a,Q b,Q c,M m){tris.push_back({a,b,c,m});}
void flat(V a,V b,V d,M m){V n=unit(cross(b-a,d-a));tri({a,n},{b,n},{d,n},m);}
template<class A>void mesh(int nx,int ny,M m,A fn){
 vector<Q> buf((nx+1)*(ny+1));
 for(int j=0;j<=ny;j++)for(int i=0;i<=nx;i++){
  int h=j*(nx+1)+i;buf[h]=fn(float(i)/nx,float(j)/ny);
  if(i&&j){tri(buf[h-nx-2],buf[h-nx-1],buf[h],m);tri(buf[h-nx-2],buf[h],buf[h-1],m);}
 }
}
void oval(F f,V r,M m,int d=20){
 mesh(d,d/2,m,[&](float u,float v){
  float a=T*u,b=(v-.5f)*P;
  V n={sin(a)*cos(b),sin(b),cos(a)*cos(b)};
  return Q{f(n*r),f.dir(unit({n.x/r.x,n.y/r.y,n.z/r.z}))};
 });
}
void ball(V p,float r,M m,int d=12){oval({p},{r,r,r},m,d);}
void cyl(F f,float a,float b,float h,M m,int d=18){
 mesh(d,1,m,[&](float u,float v){
  V n{sin(T*u),0,cos(T*u)};
  return Q{f(n*mix(a,b,v)+Y*(v*h)),f.dir(unit(n+Y*((a-b)/h)))};
 });
 for(int j=0;j<2;j++){
  V p=f.p+f.y*(j*h),n=f.y*(j?1.f:-1.f);
  auto a1=[&](int i){return p+(f.x*sin(T*i/d)+f.z*cos(T*i/d))*(j?b:a);};
  for(int i=0;i<d;i++)tri({p,n},{a1(i),n},{a1(i+1),n},m);
 }
}
void tube(V a,V b,float r,M m,int d=10){if(mag(a-b)>.01)cyl(axis(a,b-a),r,r,mag(a-b),m,d);}
void ring(F f,float r,float t,M m,int d=36){
 mesh(d,10,m,[&](float u,float v){
  V a{sin(T*u),0,cos(T*u)},n=a*cos(T*v)+Y*sin(T*v);
  return Q{f(a*r+n*t),f.dir(n)};
 });
}
void jewel(F f,float w,float h,M m){
 V a[]={f(Y*h),f(X*w),f(Y*-h),f(X*-w)};
 for(int i=0;i<4;i++){
  V l=a[i],r=a[(i+1)%4];
  flat(l,r,f({-.17f*w,.17f*h,w*.55f}),m);
  tube(l,r,w*.17f,Gold);ball(l,w*.17f,Gold);
 }
}
void gear(F f,float r){
 ring(f,r*.74f,r*.153f,Gold,40);
 for(int j=0;j<8;j++){
  auto k=f.yaw(j*T/8);
  cyl(k.move({0,0,r*.76f}).pitch(P/2),r*.14f,r*.128f,r*.28f,Gold,6);
  if(j%2==0)tube(k.p,k({0,0,r*.68f}),r*.08f,Gold);
 }
 cyl(f.move(Y*(-r*.13f)),r*.36f,r*.36f,r*.28f,Gold);
 oval(f.move(Y*(r*.14f)),{r*.24f,r*.14f,r*.24f},Aqua);
}
// Orthographic camera and directional shadow map.
V eye=unit({0,.302f,1}),up=cross(eye,X),sun=unit({-.58f,1,.62f}),sx=unit(cross(Y,sun)),sy=cross(sun,sx);
V view(V p){return {(122+p.x)*S,(288-dot(p,up))*S,dot(p,eye)};}
V sh(V p){return {B*.5f+dot(p,sx)*2,B*.5f+208-dot(p,sy)*2,dot(p,sun)};}
float depth[H][W],zmap[B][B];
V normal[H][W];M ids[H][W];unsigned char pixels[H][W][4];
template<bool light>void draw(const Tri& tr){
 V a=light?sh(tr.a.p):view(tr.a.p),b=light?sh(tr.b.p):view(tr.b.p),d=light?sh(tr.c.p):view(tr.c.p);
 const int w=light?B:W,h=light?B:H;
 int x0=max(0,int(ceil(min({a.x,b.x,d.x})))),x1=min(w-1,int(max({a.x,b.x,d.x})));
 int y0=max(0,int(ceil(min({a.y,b.y,d.y})))),y1=min(h-1,int(max({a.y,b.y,d.y})));
 b=b-a;d=d-a;float det=b.x*d.y-b.y*d.x;if(abs(det)<.00001)return;
 float ux=d.y/det,uy=-d.x/det,vx=-b.y/det,vy=b.x/det;
 for(int y=y0;y<=y1;y++){
  float u=ux*(x0-a.x)+uy*(y-a.y),v=vx*(x0-a.x)+vy*(y-a.y);
  for(int x=x0;x<=x1;x++,u+=ux,v+=vx){
   if(u<-.0001||v<-.0001||u+v>1.0001)continue;
   float z=a.z+u*b.z+v*d.z;
   if(light){zmap[y][x]=max(z,zmap[y][x]);continue;}
   if(z<depth[y][x])continue;
   depth[y][x]=z;ids[y][x]=tr.m;
   normal[y][x]=tr.a.n*(1-u-v)+tr.b.n*u+tr.c.n*v;
  }
 }
}
V shade(int x,int y){
 float z=depth[y][x];V p=eye*z+up*(288-y/float(S))+X*(x/float(S)-122);
 M m=ids[y][x];V c=col[m],n=unit(normal[y][x]);
 if(dot(eye,n)<0)n=n*-1;
 float facing=sat(dot(n,eye)),nl=dot(n,sun);
 if(m==Eye)return {157,255,255};
 if(m==Line)return {255,251,220};
 V s=sh(p+n*.75f);float shadow=0,ao=0;
 for(int j=0;j<12;j++){
  float a=j*2.4f,dx=cos(a),dy=sin(a),r=1.1f+j*.39f;
  int i=int(s.x+dx*r),k=int(s.y+dy*r);
  if(i>=0&&i<B&&k>=0&&k<B&&zmap[k][i]>s.z+r*.46f+.24f)shadow+=1.f/12;
  int u=x+int(dx*r*4.4f),v=y+int(dy*r*4.4f);
  if(u>=0&&u<W&&v>=0&&v<H){
   float dz=depth[v][u]-z;
   if(dz>0&&dz<39){
    V L=X*((u-x)/float(S))+up*((y-v)/float(S))+eye*dz;
    ao+=sat(dot(unit(L),n)-.05f)*(1-dz/49.f)/12;
   }
  }
 }
 float key=1-.76f*shadow,ambient=.61f+.16f*n.y-.41f*ao;
 float edge=pow(1-facing,3.f);
 float shine=sat(dot(n,unit(eye+sun)));
 bool metal=m==Gold||m==Brass||m==Aqua;
 V lit=c*(V{1,.92f,.87f}*ambient+V{.59f,.59f,.54f}*(sat(nl+.1f)*key));
 if(metal){
  float ry=(n*(2*facing)-eye).y;
  lit=lit*(.84f+.1f*ry+.18f*cos(ry*6)) + V{255,231,148}*(.65f*pow(sat(1-abs(ry-.54f)),15.f)*key);
  lit=lit+V{255,241,191}*((pow(shine,19.f)+pow(shine,85.f))*key*.93f+edge*.48f);
 }else if(m==Lens){
  lit=V{23,19,18}+V{24,20,13}*edge+V{59,46,32}*pow(shine,9.f);
 }else{
  lit=lit+V{255,246,201}*(key*pow(shine,24.f)*(m==Pelt?.09f:.31f)+edge*.26f);
 }
 float rim=sat(dot(n,unit({.7f,.8f,-.4f})));
 lit=lit+V{255,254,185}*(.65f*pow(rim,5.f));
 if(m==Pelt)lit=lit*(.984f+.024f*sin(p.x*4+p.z*2+p.y*.34f));
 return lit*((.98f-.48f*ao)*(1-.15f*pow(1-facing,6.f)));
}
void render(const string& file){
 fill_n(&depth[0][0],W*H,-1e5f);fill_n(&zmap[0][0],B*B,-1e5f);
 for(auto &tr:tris){draw<true>(tr);draw<false>(tr);}
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  unsigned char* b=pixels[y][x];
  if(depth[y][x]<-500){b[0]=b[1]=b[2]=b[3]=0;continue;}
  V c=shade(x,y);b[0]=min(255.f,c.x);b[1]=min(255.f,c.y);b[2]=min(255.f,c.z);b[3]=255;
 }
 for(int y=0;y<H;y++)for(int x=0;x<W;x++)if(ids[y][x]==Eye&&depth[y][x]>-500&&x%5==0&&y%5==0){
 for(int j=-44;j<=44;j++)for(int i=-44;i<=44;i++)if(y+j>=0&&y+j<H&&x+i>=0&&x+i<W){auto b=pixels[y+j][x+i];float a=exp(-(i*i+j*j)/640.f);for(int k=0;k<3;k++)b[k]=min(255.f,b[k]+a*(k==0?1.3f:5.f));}}
 FILE* fp=fopen(file.c_str(),"wb");if(!fp)exit(1);fwrite(pixels,1,sizeof pixels,fp);fclose(fp);
}

void crown(F f){
 ring(f,48,3.4,Gold,64);ring(f.move(Y*5),48.6,1.55,Brass,56);
 auto h=[](float u){float a=u*8;return 15+pow(1.f-abs(a-round(a))*2,1.35f)*(17+11*pow(sat(cos(T*u)),9.f));};
 for(int j:{-1,1})mesh(128,5,Gold,[&](float u,float v){
  V n{sin(T*u),0,cos(T*u)};float y=h(u)*v;
  return Q{f(n*(47.5f+y*.275f+j*1.52f)+Y*y),f.dir(unit(n-Y*.275f))};
 });
 auto edge=[&](float u){return f({sin(T*u)*(48+h(u)*.275f),h(u),cos(T*u)*(48+h(u)*.275f)});};
 for(int i=0;i<80;i++)tube(edge(i/80.f),edge((i+1)/80.f),2.12,Gold,8);
 for(int j=0;j<8;j++){
  F k=f.yaw(j*T/8);
  float height=j?15:21;
  jewel(k.move({0,height,50.4f+.275f*height}).pitch(.25f),j?6:10,j?8:15,Aqua);
  ball(edge(j/8.f),j?3.9f:3,Gold);
 }
}
void head(F f,float blink,float look){
 oval(f,{54,48,51},Milk,48);
 for(int j:{-1,1}){
  F k=f.yaw(j*1.5f).move({0,-3,49}).pitch(P/2);
  cyl(k,16,14,6,Brass);ring(k.move(Y*6),12,3,Gold);
  oval(k.move(Y*6),{10,4,10},Emerald);oval(k.move(Y*7),{8,4,8},Aqua);
 }
 // Curved inset visor, surrounded by a raised ceramic bezel.
 auto glass=[&](float a,float rho,float off){
  float x=40*cos(a)*rho,y=(sin(a)>0?27:19)*sin(a)*rho-5;
  x*=1-.12f*(y/27);
  V v{x,y,51*sqrt(max(.01f,1-sq(x/54)-sq(y/48)))};
  V n=unit(v);return Q{f(v+n*off),f.dir(n)};
 };
 mesh(64,15,Lens,[&](float u,float v){return glass(T*u,v,2.5f);});
 for(int j=0;j<2;j++)mesh(64,10,j?Cream:Brass,[&](float u,float v){
  auto a=glass(T*u,j?1.085f:1.02f,1.7f);
  V b=unit(glass(T*u,1.05f,1).p-glass(T*u,.97f,1).p);
  V n=b*sin(T*v)+a.n*cos(T*v);
  return Q{a.p+n*(j?2.4f:1.8f),unit(n)};
 });
 for(int j:{-1,1}){
  float a=j*.255f+look;
  F b=f.yaw(a).move({0,-2,53.5f});
  oval(b,{4.6f,9.35f*blink,2.25f},Aqua);
  oval(b.move(Z*1.25f),{3.1f,8.4f*blink,2.1f},Eye);
 }
 crown(f.move(Y*29).roll(.158f).pitch(-.06f));
}
void cloak(F f,float sway){
 // Open at the front, pronounced folds around the back, bound with ermine.
 auto edge=[&](float u,float v){
  float a=1.44f+u*(T-2.88f)+(.5f-u)*v*.31f;
  float r=36+v*23+v*v*(9+5.4f*cos(9*a)+sway*3);
  return V{r*sin(a)-v*v*(4+sway*5),89-65*v+v*v*(3*cos(a*5)+2*sway),r*cos(a)-6-v*6};
 };
 auto fn=[&](float u,float v){
  V pos=edge(u,v),a=edge(u+.001f,v)-pos,b=edge(u,v+.001f)-pos;
  return Q{f(pos),f.dir(unit(cross(b,a)))};
 };
 mesh(88,15,Velvet,fn);
 auto hem=[&](float u,float v,float r){auto a=fn(u,v);return a.p+a.n*r;};
 for(int j=0;j<72;j++){
  float u=j/72.f;
  V a=hem(u,.95,0),b=hem((j+1)/72.f,.95,0);
  tube(a,b,5.6,Pelt,8);ball(a,5.68,Pelt,8);
  tube(hem(u,.83,1),hem((j+1)/72.f,.83,1),1.3,Gold,7);
 }
 for(int s:{0,1})for(int j=0;j<16;j++){
  float v=j/16.f;V a=hem(float(s),v,0),b=hem(float(s),v+.0625f,0);
  tube(a,b,5.6,Pelt);ball(a,5.6,Pelt,8);
 }
 for(int j=0;j<12;j++){
  float u=(j+.5f)/12;V a=hem(u,.96,5.2);
  oval(F{a}.roll(sin(j)*.5f),{1.1f,2.2f,1.1f},Sole,8);
 }
 F brooch=f.move({-1,62,-60}).pitch(-P/2+.28f);
 gear(brooch,14);
}
void torso(F f,float sway){
 cloak(f,sway);
 oval(f.move(Y*63),{42,41,34},Emerald,36);
 cyl(f.move({0,31,0}),45,36,53,Milk,36);
 ring(f.move(Y*32),44,2,Gold);ring(f.move(Y*39),43,1.3,Trim);
 for(int j:{-1,1}){
  V p=f({j*26.f,68,28}),b=f({0,26,43});
  tube(p,b,2,Trim);tube(f({.01f*j,69,39}),b,1.3,Gold);
 }
 for(int i=0;i<18;i++){
  float a=T*i/18;F k=f.yaw(a).move({0,91+3*cos(a),38}).pitch(.2f);
  oval(k,{15,11.4f+cos(3*a),12.7f},Pelt,18);
  if(i%2==0){
   oval(k.move({1,5,11}).roll(-.5f),{1.9f,3,1.5f},Sole,10);
   oval(k.move({7,1,11}).roll(-.5f),{1.1f,2.1f,1.1f},Sole,8);
  }
 }
 gear(f.move({0,75,43}).pitch(P*.5f),19.5);
}
void boot(F f){
 oval(f.move({0,5,4}),{18,5,22},Sole);
 oval(f.move({0,8,5}),{18,4,22},Trim);
 oval(f.move({0,12,4}),{17.5f,11,21},Milk,24);
 cyl(f.move(Y*15),14,16,9,Trim);ring(f.move(Y*24),15,1.8,Gold);
}
V joint(V a,V b,float l,V hint){
 V mid=(a+b)*.5f,dir=unit(b-a),pole=unit(hint-dir*dot(dir,hint));
 return mid+pole*sqrt(max(0.f,l*l-dot(b-a,b-a)*.25f));
}
void limb(V a,V b,float r,M m){
 float h=mag(b-a);F f=axis(a,b-a);
 cyl(f,r,r*.94f,h,m);ball(a,r,m,16);ball(b,r*.94f,m);
}
void arm(F f,int j,V hand,float grip,V tilt){
 V a=f({j*40.f,78,6}),el=joint(a,hand,30,f.dir({j*.78f,-.76f,-.42f}));
 limb(a,el,11.8,Velvet);ball(el,11.5,Brass);
 V dir=unit(hand-el);F u=axis(el,dir);
 limb(el,hand-dir*8,10,Emerald);
 F cuff=axis(hand-dir*15,dir);
 cyl(cuff,11.7,12.6,7,Trim);ring(cuff,11,1.58,Gold,18);ring(cuff.move(Y*7),12.25f,1.6f,Gold,18);
 F g=axis(hand,unit(mix(dir,tilt,grip*.84f)),f.z);
 oval(g,{12,13,11.5},Milk);
 for(int n=-1;n<=1;n++)oval(g.move({n*5.f,5.2f,4.7f}),{5,8,7.2f},Milk,14);
 oval(g.move({-j*8.5f,1,6}).roll(j*.46f),{6.3f,9,6},Cream,14);
}

void fish(V mouth,float angle,float wiggle,float size){
 F f=F{mouth}.roll(angle);
 f.x=f.x*size; f.y=f.y*size; f.z=f.z*size;
 f=f.move(X*-20);
 F tail=f.move(X*-15).roll(.43f*wiggle);
 for(int j:{-1,1}){
  oval(tail.roll(-.57f*j).move(X*-10),{13,4.6f,2.4f},Fin);
  oval(tail.roll(-.59f*j).move(X*-7),{9,3,3},Orange);
 }
 oval(f.move({-3,10,0}).roll(.22f),{10,5,2.5},Fin);
 oval(f,{20,12,9},Orange,28);
 oval(f.move({3,-4.4,0}),{16,8,8.3},Cream,24);
 oval(f.move({-5,1,0}),{4.5,11.4,9.1},Cream);
 oval(f.move({-11,.6,0}),{4.4,9.8,7.55},Red);
 oval(f.move({11,1,0}),{10.3,9.2,8.4},Fin);
 oval(f.move({19,0,0}),{3,3.4,4},Orange);
 for(int j:{-1,1}){
  oval(f.move({11,3,j*6.9f}),{5,5,2.55},White);
  ball(f({11.9f,3,j*8.7f}),3.42,Ink);
  ball(f({12.6f,4.2f,j*11.6f}),1.18,Line);
  oval(f.move({-4,-3,j*8.f}).roll(.54f+.18f*wiggle),{9,4.2f,2.6f},Fin);
 }
}
V pole(V grip,V dir,float phase,float bend){
 V side=unit(cross(dir,Z));
 auto spine=[&](float u){return grip+dir*(u*133.f)+side*(u*u*u*bend);};
 tube(grip-dir*31,grip+dir*14,5.3,Bark);
 ball(grip-dir*31,5.96,Gold);
 for(int i=0;i<16;i++){
  float u=i/16.f;V p=spine(u),q=spine(u+.0625f);
  cyl(axis(p,q-p),3.7f-2.22f*u,3.7f-2.22f*(u+.0625f),mag(q-p)+.2f,i<2?Bark:Wood);
  if(i%4==2||i==15)tube(p,mix(p,q,.56f),4.52f-2.27f*u,Gold);
 }
 V wheel=grip+V{6,-13,3};
 tube(grip,wheel,3,Gold);
 tube(wheel-Z*6,wheel+Z*5,11,Brass);
 tube(wheel+Z*5,wheel+Z*7,9,Emerald);
 gear(F{wheel+Z*8}.pitch(1.57f).yaw(-phase),10);
 V k=wheel+Z*10+V{cos(phase)*8,sin(phase)*8,0};
 tube(wheel+Z*10,k,2,Gold);tube(k,k+Z*6,2,Bark);ball(k+Z*6,3.1,Gold);
 ball(spine(1),2.7,Gold);
 return spine(1);
}
void stringTo(V p,V q,float slack){
 V a=p;
 for(int j=1;j<=24;j++){
  float v=j/24.f;V b=mix(p,q,v)-Y*(slack*4*v*(1-v));
  tube(a,b,.84f,Line,7);a=b;
 }
}
void frame(float t){
 float ph=t*T/3.2f,breath=cos(ph);
 float turn=gate(t,3.2,4.82,21.8,23.6);
 float pivot=gate(t,3.02,4.7,21.65,23.42);
 float crouch=gate(t,4.56,5.65,5.95,7.15)+gate(t,19.45,20.59,20.89,21.95);
 float pull=gate(t,7.12,7.93,7.99,8.47),cast=gate(t,7.97,8.51,8.51,9.26);
 float snag=gate(t,12.38,12.75,12.75,13.36);
 float reel=gate(t,12.55,13.06,14.76,15.3);
 float reach=gate(t,14.98,15.88,16.12,16.85);
 float admire=gate(t,15.95,16.8,17.37,18.03);
 float toss=gate(t,17.29,17.83,18.20,19.08);
 float held=gate(t,5.95,7.15,19.45,20.59);
 float yaw=.32f+turn*1.91f-.21f*crouch-.34f*pull+.12f*cast-.29f*reach-.8f*admire+.28f*toss;
 float lean=.38f*crouch-.14f*pull+.19f*cast-.14f*snag+.13f*reach+.13f*gate(t,17.29,17.83,17.84,18.7);
 float bob=2.6f*(sin(P*turn*2)*sin(P*turn*2));
 V root={11*turn+5*crouch+11*reach+9*admire+13*toss,breath*1.42f-22*crouch+bob-4*cast-2*reach,0};
 F base=F{root}.yaw(yaw),f=base.move(Y*53).pitch(lean).move(Y*-53);
 float look=gate(t,2.35,3.55,21.74,23.13);
 float headYaw=.22f*look-.60f*admire+.12f*toss+.042f*sin(ph);
 float nod=.16f*look+.22f*crouch-.31f*pull-.17f*snag+.075f*reach+.18f*admire-.12f*toss+.022f*sin(ph);
 F h=f.move(Y*105).yaw(headYaw).pitch(nod).move(Y*33).roll(-.064f+.014f*breath+.08f*admire);
 for(int j:{-1,1}){
  float step=j<0?gate(t,3.1,4.02,22.52,23.52):gate(t,3.91,4.85,21.71,22.64);
  float a=.32f+step*1.91f-.45f*admire;
  F foot=F{{11*step,10*sin(step*P),0}}.yaw(a).move({j*25.f,0,5}).yaw(.18f*j);
  V hip=base({j*22.f,47,0}),ankle=foot(Y*18),knee=joint(hip,ankle,18.5,base.z);
  limb(hip,knee,12,Velvet);limb(knee,ankle,12,Emerald);
  boot(foot);
 }
 torso(f,.8f*sin(ph)*.25f+sin(turn*T)+.75f*cast-.7f*pull);
 float blink=0;
 for(float b:{1.64f,4.39f,6.65f,10.26f,12.61f,16.94f,18.62f,21.55f,24.53f})blink+=gate(t,b-.1f,b,b+.03f,b+.15f);
 head(h,1-.92f*blink,.048f*sin(ph)+.072f*look);
 V restR=f({-51,41,28}),restL=f({51,42,27});
 V R=restR,L=restL;
 float close=gate(t,4.69,5.66,20.89,21.84);
 V grip=mix(V{66,22,14},V{58,72+breath*1.2f,-13},held);
 grip=grip+V{8,17,24}*pull+V{7,-8,-10}*cast+V{-6,15,4}*snag;
 float raise=gate(t,12.67,15.08,18.96,19.66);
 grip=mix(grip,{53,71,-24},raise)+V{13,-4,-8}*(admire+.5f*toss);
 float angle=.006f+held*(.26f+.011f*breath)+1.18f*pull-.15f*cast+.57f*snag+.72f*raise-.21f*admire+.39f*toss;
 float az=.84f*held+1.1f*(1-held)-.42f*raise;
 V dir=unit({cos(angle)*cos(az),sin(angle),-cos(angle)*sin(az)});
 V assist=grip-dir*20;
 float crankPhase=2.4f*T*ease((t-12.62f)/2.54f);
 V crank=grip+V{cos(crankPhase)*8+6,-13+sin(crankPhase)*8,16};
 float transfer=gate(t,11.98,12.74,19.35,19.98);
 float swap=gate(t,12.49,13.03,19.16,19.45);
 V take={95,82,-5};
 V show=mix(take,{82,90,48},e(t,16,16.83));
 show=mix(show,{66,83,62},e(t,17.08,17.46));
 show=mix(show,{98,100,12},e(t,17.45,17.87));
 V hf=mix(crank,show,gate(t,15,15.93,17.89,18.86));
 R=mix(restR,mix(grip,hf,swap),close);
 L=mix(restL,assist,transfer);
 arm(f,-1,R,close,unit({.7f,.38f,-.45f}));
 arm(f,1,L,transfer,dir);
 float fight=gate(t,12.26,12.65,14.94,15.65);
 float strain=fight*(16+5*sin(t*13))+.7f+pull*9-cast*7;
 V tip=pole(grip,dir,crankPhase,strain);
 V water{189,0,-384};
 float swing=gate(t,5.82,6.89,19.55,20.5);
 V anchor=tip+V{swing*(4*sin(t*5)-pull*21),-9-34*swing,5+pull*31};
 float fly=e(t,8.25,9.18);
 float bite=gate(t,11.85,12.44,12.51,12.78);
 float jitter=gate(t,10.45,11.94,12.34,12.9);
 V floatPos=mix(anchor,water+V{2*sin(t*5),3+sin(t*4)+jitter*3*sin(t*16)-bite*8,0},fly)+Y*(54*sin(fly*P));
 float haul=e(t,12.66,15.16),land=e(t,15.05,15.93);
 V lip=mix(water-Y*7,V{130,96,-63},haul)+V{6,7,3}*(sin(t*13)*fight);
 lip.y+=31*gate(t,12.77,13.12,13.12,13.52)+39*gate(t,13.38,14.34,14.4,15.32);
 lip.x+=16*gate(t,13.3,14.2,14.2,15.05);
 lip=mix(lip,take+V{5,-4,3},land);
 float latch=gate(t,12.37,12.75,15.91,16.39);
 V lineEnd=mix(floatPos,lip,latch);
 if(t>15.91)lineEnd=mix(anchor,lip,latch);
 stringTo(tip,lineEnd,2+fly*9*(1-latch)*(1-e(t,15.9,16.4))+sin(P*fly)*9);
 V cork=mix(lineEnd,tip,.15f*latch);
 ball(cork,5.55,Red);oval(F{cork-Y*1.5f},{5.6f,2,5.6f},White);
 tube(cork+Y*4,cork+Y*9,1.4,Ink);ball(cork+Y*9,2.1,Fin);
 if(t>=12.82f && t<18.75f){
  float u=sat((t-17.79f)/.89f),flick=e(t,17.64,17.92);
  V release={96,98,17};
  V endPoint={186,1,-365};
  if(t>15.93f)lip=show+V{5,-4,3};
  V tossed=mix(release,endPoint,u)+Y*(224*u*(1-u));
  lip=mix(lip,tossed,e(t,17.79,17.87));
  float a=1.44f+(.17f-.11f*admire)*sin(18*t)-.33f*admire-2.42f*pow(u,1.18f)-.22f*flick;
  
  int first=tris.size();
  if(t>18.68f)lip=lip-Y*((t-18.68f)*610);
  fish(lip,a,sin(23*t),(.74f+.26f*haul-.22f*u));
  if(t<14.33f||t>18.55f)for(int i=first;i<tris.size();i++)for(Q* v:{&tris[i].a,&tris[i].b,&tris[i].c}){float level=t<15?111.f-31*e(t,13.85,14.33):105.f;v->p=v->p+up*max(0.f,level-dot(up,v->p));}
 }
}

int main(int argc,char** argv){
 tris.reserve(130000);
 for(int i=1;i<argc;i++){
  if(string(argv[i]).find_first_not_of("0123456789.")!=string::npos)return 2;
  tris.clear();frame(float(atof(argv[i])));render(string(argv[i])+".raw");
 }
}