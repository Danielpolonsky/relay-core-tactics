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
enum M{Gold,Brass,Milk,Cream,Trim,Emerald,Velvet,Aqua,Ink,Lens,Eye,Wood,Bark,Line,Orange,Fin,White,Red,Iron,Sole,Pelt,Amethyst};
V col[]={{255,172,32},{173,91,16},{255,227,177},{255,242,202},{247,197,118},{0,146,135},{6,112,105},{0,214,191},{55,28,17},{34,29,28},{70,255,255},{157,77,22},{97,48,17},{251,248,206},{252,114,18},{255,175,21},{255,252,239},{247,63,19},{54,45,38},{123,78,36},{255,236,202},{175,72,255}};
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
 if(m==Amethyst)lit=lit+V{76,47,97}+V{106,156,219}*pow(shine,11.f);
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
 FILE* fp=fopen(file.c_str(),"wb");fwrite(pixels,1,sizeof pixels,fp);fclose(fp);
}

// Cloth is anchored at the collar. Wind travels diagonally down the folds.
// follow is the angular displacement over the previous fraction of a second.
float phase,follow,heave,flutter,settle,focus;
void dynamics(float t,float lag,float rise,float kick){
 phase=t*T/3.2f;follow=lag;heave=rise;flutter=kick;
 settle=.018f*sin(2*phase+.3f)+.075f*kick;
 focus=0;
}
V relaxed(F f,int side){
 return f({side*(51.f+1.9f*sin(phase+.43f*side)),41.5f+.5f*side+2.2f*sin(phase-.5f*side),27.5f-.5f*side+3.2f*cos(phase+.63f*side)});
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
  F b=f.yaw(a).move({0,-2+focus,53.5f});
  oval(b,{4.6f,9.35f*blink,2.25f},Aqua);
  oval(b.move(Z*1.25f),{3.1f,8.4f*blink,2.1f},Eye);
 }
 crown(f.move(Y*29).roll(.158f+settle).pitch(-.06f-.5f*settle));
}
void cloak(F f){
 // Open at the front, pronounced folds around the back, bound with ermine.
 auto edge=[&](float u,float v){
  float s=v*v,delay=phase-2.8f*v+u*1.4f;
  float wave=sin(delay)+.48f*sin(2*delay-4*u+.63f)+.24f*sin(3*delay+7*u);
  float curl=sin(phase*2-5*v+9*u)+.42f*sin(phase*3-6*v-11*u);
  float gust=flutter+abs(follow)*.6f;
  float a=1.43f+u*(T-2.86f)+(.5f-u)*v*.32f;
  float billow=wave*.17f+.25f*gust;
  float fold=cos(9*a+.83f*wave*v+.47f*curl*s);
  float r=36+22*v+s*(14+5.5f*fold+3.5f*wave+7*gust);
  float sweep=a+s*(-follow*.76f+billow*.46f+.052f*curl);
  float height=89-66*v+s*(4*cos(5*a+.4f*wave)+5*wave+3.7f*curl+heave+12*gust);
  V p{r*sin(sweep)-s*(7+wave*5),height,r*cos(sweep)-6-v*7-s*(4+5*wave+10*gust)};
  // The hem slides outward instead of passing through the pad.
  float clearance=f(p).y-6;
  float lift=(sqrt(sq(clearance)+18)-clearance)*.5f;
  return p+Y*lift-Z*(.53f*lift);
 };
 auto fn=[&](float u,float v){
  V pos=edge(u,v),a=edge(u+.001f,v)-pos,b=edge(u,v+.001f)-pos;
  return Q{f(pos),f.dir(unit(cross(b,a)))};
 };
 mesh(96,22,Velvet,fn);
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
 V pin=edge(.5f,.406f);
 F brooch=f.move(pin-Z*5).pitch(-P/2+.28f).roll(-follow*.28f+.07f*sin(phase));
 gear(brooch,14);
}
void torso(F f){
 cloak(f);
 oval(f.move(Y*63),{42,41,34},Emerald,36);
 cyl(f.move({0,31,0}),45,36,53,Milk,36);
 ring(f.move(Y*32),44,2,Gold);ring(f.move(Y*39),43,1.3,Trim);
 for(int j:{-1,1}){
  V p=f({j*26.f,68,28}),b=f({0,26,43});
  tube(p,b,2,Trim);tube(f({.01f*j,69,39}),b,1.3,Gold);
 }
 for(int i=0;i<18;i++){
  float a=T*i/18;F k=f.yaw(a).move({0,91+3*cos(a)+1.24f*sin(phase+a)+1.5f*settle*cos(3*a),38+.76f*sin(phase-.6f+a)}).pitch(.2f);
  oval(k,{15,11.4f+cos(3*a),12.7f},Pelt,18);
  if(i%2==0){
   oval(k.move({1,5,11}).roll(-.5f),{1.9f,3,1.5f},Sole,10);
   oval(k.move({7,1,11}).roll(-.5f),{1.1f,2.1f,1.1f},Sole,8);
  }
 }
 gear(f.move({1.75f*sin(phase)*.65f+3*follow,74+cos(phase),43}).pitch(P*.5f).yaw(.12f*sin(phase)+follow*.45f),19.5);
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
void arm(F f,int j,V hand,float grip,V tilt,float open=0){
 V a=f({j*40.f,78,6}),el=joint(a,hand,30,f.dir({j*.78f,-.76f,-.42f}));
 limb(a,el,11.8,Velvet);ball(el,11.5,Brass);
 V dir=unit(hand-el);F u=axis(el,dir);
 limb(el,hand-dir*8,10,Emerald);
 F cuff=axis(hand-dir*15,dir);
 cyl(cuff,11.7,12.6,7,Trim);ring(cuff,11,1.58,Gold,18);ring(cuff.move(Y*7),12.25f,1.6f,Gold,18);
 V palm=unit(mix(dir,tilt,grip*.84f));
 F g=axis(hand,palm,unit(f.z+f.x*(.21f*j)));
 oval(g,{12,13,11.5},Milk);
 for(int n=-1;n<=1;n++){
  float curl=.52f*sin(phase+n*.72f)*(1-grip);
  oval(g.move({n*(5.f+open*1.2f),5.2f+curl+open*5,4.7f-open*3}).roll(-n*open*.22f),{4.7f,8+open*2,6.9f-open*1.7f},Milk,14);
 }
 oval(g.move({-j*(8.5f+2*open),1+2*grip,6}).roll(j*.46f),{6.3f,9,6},Cream,14);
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
float heading(float t){
 return .32f+1.91f*gate(t,3.2,4.82,21.8,23.6)-.21f*(gate(t,4.56,5.65,5.95,7.15)+gate(t,19.45,20.59,20.89,21.95))
 -.34f*gate(t,7.12,7.93,7.99,8.47)+.12f*gate(t,7.97,8.51,8.51,9.26)
 -.29f*gate(t,14.98,15.88,16.12,16.85)-.8f*gate(t,15.95,16.8,17.37,18.03)+.28f*gate(t,17.29,17.83,18.20,19.08);
}
void fishing(float t){
 float ph=t*T/3.2f,breath=cos(ph);
 float turn=gate(t,3.2,4.82,21.8,23.6);
 float crouch=gate(t,4.56,5.65,5.95,7.15)+gate(t,19.45,20.59,20.89,21.95);
 float pull=gate(t,7.12,7.93,7.99,8.47),cast=gate(t,7.97,8.51,8.51,9.26);
 float snag=gate(t,12.38,12.75,12.75,13.36);
 float reel=gate(t,12.55,13.06,14.76,15.3);
 float reach=gate(t,14.98,15.88,16.12,16.85);
 float admire=gate(t,15.95,16.8,17.37,18.03);
 float toss=gate(t,17.29,17.83,18.20,19.08);
 float held=gate(t,5.95,7.15,19.45,20.59);
 float yaw=heading(t);
 float lag=yaw-heading(t-.26f)+.26f*(heading(t-.34f)-heading(t-.58f));
 float kick=.55f*cast+.35f*snag+.56f*toss+.16f*reel*sin(9*t);
 dynamics(t,lag,6*crouch+3*pull,kick);
 float look=gate(t,2.35,3.55,21.74,23.13);
 focus=-1.8f*look+1.2f*pull+.8f*sin(ph);
 float lean=.38f*crouch-.14f*pull+.19f*cast-.14f*snag+.13f*reach+.13f*gate(t,17.29,17.83,17.84,18.7);
 float bob=2.6f*(sin(P*turn*2)*sin(P*turn*2));
 V root={11*turn+5*crouch+11*reach+9*admire+13*toss,breath*1.42f-22*crouch+bob-4*cast-2*reach,0};
 F base=F{root}.yaw(yaw),f=base.move(Y*53).roll(.018f*sin(ph-.5f)+.045f*lag).pitch(lean).move(Y*-53);

 float headYaw=.22f*look-.60f*admire+.12f*toss+.042f*sin(ph);
 float nod=.16f*look+.22f*crouch-.31f*pull-.17f*snag+.04f*reel*sin(t*6.4f)+.075f*reach+.18f*admire-.12f*toss+.022f*sin(ph);
 F h=f.move(Y*105).yaw(headYaw).pitch(nod).move(Y*33).roll(-.064f+.014f*breath+.032f*sin(ph)+.08f*lag+.08f*admire);
 for(int j:{-1,1}){
  float step=j<0?gate(t,3.1,4.02,22.52,23.52):gate(t,3.91,4.85,21.71,22.64);
  float a=.32f+step*1.91f-.45f*admire;
  F foot=F{{11*step,10*sin(step*P),0}}.yaw(a).move({j*25.f,0,5}).yaw(.18f*j).pitch(.18f*sin(step*T));
  V hip=base({j*22.f,47,0}),ankle=foot(Y*18),knee=joint(hip,ankle,18.5,base.z);
  limb(hip,knee,12,Velvet);limb(knee,ankle,12,Emerald);
  boot(foot);
 }
 torso(f);
 float blink=0;
 for(float b:{1.64f,4.39f,6.65f,10.26f,12.61f,16.94f,18.62f,21.55f,24.53f})blink+=gate(t,b-.1f,b,b+.03f,b+.15f);
 head(h,1-.92f*blink,.048f*sin(ph)+.072f*look);
 V restR=relaxed(f,-1),restL=relaxed(f,1);
 V R=restR,L=restL;
 float close=gate(t,4.69,5.66,20.89,21.84);
 V grip=mix(V{66,22,14},V{58,72+breath*1.2f,-13},held);
 grip=grip+V{8,17,24}*pull+V{7,-8,-10}*cast+V{-6,15,4}*snag;
 float raise=gate(t,12.67,15.08,18.96,19.66);
 grip=mix(grip,{53,71,-24},raise)+V{13,-4,-8}*(admire+.5f*toss);
 float angle=.006f+.028f*gate(t,9.26,9.91,12.25,12.56)*sin(t*4.2f)+held*(.26f+.011f*breath)+1.18f*pull-.15f*cast+.57f*snag+.72f*raise-.21f*admire+.39f*toss;
 float az=.84f*held+1.1f*(1-held)-.42f*raise;
 V dir=unit({cos(angle)*cos(az),sin(angle),-cos(angle)*sin(az)});
 V assist=grip-dir*20;
 float crankPhase=T*(2.4f*ease((t-12.62f)/2.54f)-.4f*e(t,24,25.19));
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
 arm(f,-1,R,close,unit({.7f,.38f,-.45f}),.46f*gate(t,4.51,5.31,5.35,5.73)+.52f*gate(t,17.63,17.89,18.15,18.72));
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

// Short interludes share the same breathing cycle and resting rod as fishing.
F actor(float t,float yaw,float lean,float roll,V delta,float step,float lift,float rock){
 float ph=t*T/3.2f;
 V root=delta+Y*(1.42f*cos(ph));
 F base=F{root}.yaw(yaw);
 F f=base.move(Y*53).roll(.018f*sin(ph-.5f)+roll).pitch(lean).move(Y*-53);
 for(int j:{-1,1}){
  float stride=j*step;
  F foot=F{{delta.x*.28f,lift+max(0.f,stride)*7,0}}.yaw(.32f+rock).move({j*25.f,-min(0.f,stride)*.45f,5+stride*7}).yaw(.18f*j).pitch(.13f*stride);
  V hip=base({j*22.f,47,0}),ankle=foot(Y*18),knee=joint(hip,ankle,18.5,base.z);
  limb(hip,knee,12,Velvet);limb(knee,ankle,12,Emerald);boot(foot);
 }
 torso(f);
 V tip=pole({66,22,14},unit({cos(.006f)*cos(1.1f),sin(.006f),-cos(.006f)*sin(1.1f)}),0,.7f);
 V cork=tip+V{0,-9,5};
 stringTo(tip,cork,2);
 ball(cork,5.55,Red);oval(F{cork-Y*1.5f},{5.6f,2,5.6f},White);
 tube(cork+Y*4,cork+Y*9,1.4,Ink);ball(cork+Y*9,2.1,Fin);
 return f;
}
F face(F f,float yaw,float nod,float roll,float blink,float look){
 F h=f.move(Y*105).yaw(yaw+.042f*sin(phase)).pitch(nod+.022f*sin(phase)).move(Y*33).roll(-.064f+.014f*cos(phase)+.032f*sin(phase)+roll);
 head(h,1-.92f*blink,.048f*sin(phase)+look);
 return h;
}
float blinkAt(float t,float b){return gate(t,b-.10f,b,b+.026f,b+.16f);}
void songbird(F perch,float time,float flight,float sing,float peck){
 float beat=sin(35*time+.86f*sin(5*time));
 float bob=1.25f*sin(7*time)+1.4f*flight*beat-2*peck;
 F f=perch.move({0,14+bob,0}).roll(.07f*sin(8*time)+.22f*flight-.5f*peck);
 for(int j:{-1,1}){
  V toe=perch({1,flight*7+1,3.f*j});
  tube(f({0,-6,3.f*j}),toe,1.08f,Brass);
  tube(toe-X*3,toe+X*4,1.25f,Gold);
  oval(f.move({-15,4,2.f*j}).roll(-.4f-.22f*sin(8*time)),{11,3.6f,2.5f},Velvet);
 }
 oval(f,{14,10.7f,9.6f},Emerald);
 oval(f.move({4,-2,0}),{10.6f,9.3f,8.3f},Milk);
 ring(f.move(Y*6),9,1.5,Gold);
 for(int j:{-1,1}){
  // Each brass shoulder carries four independently fanned, edged feathers.
  F wing=f.move({-1,3,j*7.5f}).pitch(-j*(.1f+flight*(1.48f+1.04f*beat)));
  for(int k=0;k<4;k++){
   F vane=wing.roll(.25f+k*(.18f+.13f*flight)+.38f*flight*(1-beat));
   float l=9.8f-k*.62f+flight*5;
   oval(vane.move(X*(-l*.8f)),{l,3.3f,2},k==0?Gold:Velvet);
   oval(vane.move({-l*.8f,.55f,j*1.f}),{l*.87f,2.1f,1.55f},k==0?Fin:Aqua);
  }
  gear(f.move({-1,2,j*10.f}).pitch(j*P*.5f).yaw(beat*.24f*flight),5.3f);
 }
 F skull=f.move({7,9,0}).roll(-.54f*peck+.24f*sing);
 oval(skull,{10.8f,10,10.7f},Emerald,24);
 for(int j:{-1,1}){
  ball(skull({4,1,8.f*j}),4.4f,Cream);
  ball(skull({5,1,9.9f*j}),3.2f,Ink);
  ball(skull({5.5f,2,12.55f*j}),1,Line);
  oval(skull.move({-3,9,j*2.f}).roll(-.7f),{6,2.3f,2.3f},Gold);
 }
 for(int j:{-1,1}){
  F beak=skull.move({9,-2+j*1.f,0}).roll(j*.28f*sing);
  cyl(axis(beak.p,beak.x),3.1f,.35f,8.7f,Fin,10);
 }
}
V bezier(V a,V b,V c,V d,float t){
 float s=1-t;
 return a*(s*s*s)+b*(3*s*s*t)+c*(3*s*t*t)+d*(t*t*t);
}
void visitBird(float t){
 float ph=t*T/3.2f;
 float watch=gate(t,.57,1.77,2.07,3.17),upward=gate(t,1.66,2.75,5.37,6.59);
 float offer=gate(t,4.32,5.34,9.69,10.6),peer=gate(t,5.43,6.8,8.4,9.53);
 float startle=gate(t,3.38,3.61,3.64,4.06),launch=gate(t,8.55,9.12,9.14,9.76);
 float bye=gate(t,9.03,9.89,10.45,11.52);
 float rush=gate(t,8.55,8.88,8.89,9.17);
 float bounce=gate(t,6.24,6.42,6.46,6.79);
 float tilt=sin(t*4.3f)*gate(t,3.85,4.19,5.11,5.36);
 float wind=-.46f*watch+.41f*peer+.68f*bye;
 dynamics(t,.35f*wind,2*peer,.38f*launch+.22f*startle);
 focus=.8f*sin(ph)+3*upward-2*peer+2*bye;
 float yaw=.32f-.48f*watch+.28f*peer+.68f*bye;
 float roll=.11f*watch-.085f*offer+.09f*launch;
 F f=actor(t,yaw,.105f*peer-.11f*upward-.15f*launch,roll,
  {-5*watch+7*peer+8*bye,-9*startle-4*bounce-4*peer+4*launch,0},sin(t*6)*startle+.77f*launch,0,.17f*bye);
 float blink=blinkAt(t,.87)+blinkAt(t,3.54)+blinkAt(t,6.47)+blinkAt(t,9.23)+blinkAt(t,11.67);
 F h=face(f,-.43f*watch-.16f*upward+.27f*peer+.44f*bye,
  -.19f*upward+.14f*peer-.22f*bye+.085f*tilt,.13f*startle+.17f*tilt-.12f*peer,blink,
  -.08f*watch+.085f*peer+.13f*bye);
 V hand=mix(relaxed(f,1),V{92+3*sin(ph)+7*launch,79+2*cos(ph)-5*bounce+23*launch-14*rush,39+6*peer},offer);
 V right=mix(relaxed(f,-1),f({-63,68,38}),.7f*startle+.37f*offer);
 arm(f,1,hand,offer,unit({.76f,.37f,.5f}),.83f*offer);
 arm(f,-1,right,.25f*startle,Y,startle);
 if(t<.5f||t>=11.42f)return;
 // Launch and landing points are evaluated on the moving crown and glove.
 V gem=h.move(Y*29).roll(.158f+settle).pitch(-.06f)({0,44,59});
 V palm=hand+V{7,12,3};
 float in=e(t,.5,2.08),land=e(t,2.08,3.55),hop=e(t,5.23,6.38);
 float depart=e(t,9,10.34),dive=e(t,10.34,11.42);
 V p=bezier({0,104,-118},{-68,105,-108},{-99,156,-63},{-76,195,14},in);
 if(t>=2.08)p=bezier({-76,195,14},{-57,245,48},gem+V{-20,34,17},gem,land);
 p=mix(p,palm,hop)+Y*(44*sin(P*hop))+X*(38*sin(P*hop));
 if(t>9)p=bezier(palm,{155,163,39},{199,166,-59},{158,195,-91},depart);
 if(t>10.34)p=bezier({158,195,-91},{111,213,-104},{55,116,-136},{0,102,-145},dive);
 float flying=gate(t,.5,.7,3.43,3.67)+gate(t,5.08,5.32,6.27,6.52)+gate(t,8.84,9.12,11.18,11.42);
 float yawBird=-P+P*e(t,1.49,2.17)-P*e(t,5.58,6.32)+P*e(t,8.35,8.87)+P*e(t,9.82,10.42);
 float sing=sq(sin(t*12))*gate(t,3.96,4.17,4.95,5.14);
 float peck=gate(t,6.99,7.24,7.27,7.48)+gate(t,7.56,7.77,7.79,8.07);
 songbird(F{p}.yaw(yawBird),t,flying,sing,peck);
}
// A three-gem cascade. Each catch feeds the next throw from that hand.
// The same wrist path supplies both ends of the free-flight parabola.
constexpr float beat=.46f,firstBeat=2.32f,flight=1.08f;
float lastBeat=firstBeat+13*beat;
float cycle(float t,float length){return t-length*floor(t/length);}
V palmAt(float t,int side){
 float q=cycle(t-firstBeat-(side>0?beat:0),2*beat);
 float wait=2*beat-.30f;
 V p{42,84,57},catching{69,85,54},low{58,58,55};
 if(q<wait)p=bezier(p,{33,123,55},{73,113,49},catching,q/wait);
 else if(q<wait+.16f)p=bezier(catching,{64,67,53},{61,58,53},low,(q-wait)/.16f);
 else p=bezier(low,{48,58,55},{40,74,55},p,(q-wait-.16f)/.14f);
 p.x*=side;
 return p;
}
V orbAt(float t,int side){return palmAt(t,side)+V{-side*1.f,23,6};}
void orb(V p,float t,int index,float size){
 M m=index%3==0?Aqua:(index%3==1?Red:Amethyst);
 F k=F{p}.roll(index*1.27f+3*t).yaw(t*5).pitch(t*1.7f);
 float r=12.7f*size;
 ball(p,r,m,24);
 ring(k,r,.12f*r,Gold,24);
 for(int side:{-1,1}){
  V q=p+k.y*(side*.933f*r);
  ball(q,.41f*r,Gold);ball(q+k.y*(side*.27f*r),.255f*r,Line);
 }
 for(int j=0;j<6;j++){
  V q=k.yaw(j*T/6).move(Z*r).p;
  ball(q,.15f*r,Line,8);
 }
 // Short-lived pinpricks of light as the gems appear and dissolve.
 if(size<.97f)for(int j=0;j<7;j++){
  float a=T*j/7+.66f*t;
  V q=p+V{cos(a),sin(a),.23f*sin(3*a)}*((1-size)*(28+13*sin(4*a)));
  ball(q,1.85f*sin(P*size),j%2?Line:m,8);
 }
}
void juggle(float t){
 float ph=t*T/3.2f;
 float prep=gate(t,.86,1.57,9.51,10.26);
 float act=gate(t,1.66,2.29,lastBeat+.31f,lastBeat+1.12f);
 float pulse=(t-firstBeat)*P/beat;
 float shift=cos(pulse-.6f)*act;
 float dip=sq(sin(pulse+.28f))*act;
 float bow=gate(t,10.27,10.97,11.24,12.22);
 float salute=gate(t,9.52,10.16,10.24,10.81);
 float deep=gate(t,9.44,9.71,9.71,9.91)+.55f*gate(t,10.24,10.38,10.38,10.62);
 float hop=sat((t-9.83f)/.49f),height=4*hop*(1-hop)*22;
 float rise=height/22;
 float lean=.47f*bow+.086f*deep-.092f*salute-.047f*act;
 float lag=-.13f*act*sin(pulse)+.26f*salute-.23f*bow;
 dynamics(t,lag,4*bow+4*deep,1.18f*rise+.23f*act+.46f*bow);
 focus=.8f*sin(ph)+act*2.85f-1.55f*bow;
 float blink=blinkAt(t,1.18)+blinkAt(t,3.89)+blinkAt(t,6.67)+blinkAt(t,9.67)+blinkAt(t,11.03);
 F f=actor(t,.32f-.32f*prep+.078f*shift-.29f*bow,lean,.064f*shift+.07f*salute,
  {4.5f*shift,-4.3f*dip-12*deep-8*bow+height,0},.39f*shift+.85f*rise,height,-.19f*prep);
 face(f,.16f*shift,-.26f*act+.16f*bow+.09f*prep-.21f*salute,-.086f*shift+.10f*bow,blink,.073f*shift);
 for(int j:{-1,1}){
  float engage=gate(t,1.32f+(j>0?.46f:0),1.95f+(j>0?.46f:0),lastBeat+flight+(j>0?.16f:-.22f),9.84);
  V hand=mix(relaxed(f,j),palmAt(t,j),engage);
  hand=mix(hand,f({j*75.f,111,23}),salute);
  hand=mix(hand,j<0?f({-70,50,19}):f({14,69,52}),bow);
  arm(f,j,hand,min(1.f,engage+.4f*salute),unit({-j*.15f,.98f,.4f}),.60f*engage+.95f*salute);
 }
 for(int n=0;n<14;n++){
  float start=firstBeat+n*beat;
  float age=t-start;
  int side=n%2?1:-1;
  float duration=flight;
  if(age<-.36f||age>duration+.30f)continue;
  if(n>=3&&age<0)continue;
  if(n<11&&age>=duration+.30f)continue;
  float value=n<3?e(age,-.36f,-.095f):1;
  if(n>=11)value*=1-e(age,duration,duration+.22f);
  if(value<.015f)continue;
  float q=sat(age/duration);
  V p=mix(orbAt(start,side),orbAt(start+duration,-side),q);
  p.y+=4*q*(1-q)*(177+6*cos(n*1.7f)+(n==13?10:0));
  p.z+=4*q*(1-q)*18;
  if(age<0)p=orbAt(t,side);
  if(age>=duration)p=orbAt(t,-side);
  orb(p,t,n%3,value);
 }
}
void frame(float t){ if(t<25.6f)fishing(t);else if(t<38.4f)visitBird(t-25.6f);else juggle(t-38.4f); }
int main(int argc,char** argv){
 tris.reserve(130000);
 for(int i=1;i<argc;i++){
  if(string(argv[i]).find_first_not_of("0123456789.")!=string::npos)return 2;
  tris.clear();frame(float(atof(argv[i])));render(string(argv[i])+".raw");
 }
}