# Generates the ornate UI kit (Stormbound pass 5) as CSS custom properties holding SVG data URIs.
# Usage: python3 tools/make-ornate-kit.py > kit.css, then replace the ":root{--orn-gold:..." line in dist/match-sheets.css.
import urllib.parse,sys
INK='#0d1c22'
def uri(svg):return 'url("data:image/svg+xml,'+urllib.parse.quote(svg,safe=' =:/,.()-')+'")'
def hexpts(cx,cy,r,ry=None):
    ry=ry or r
    return f'{cx-r},{cy} {cx-r/2},{cy-ry} {cx+r/2},{cy-ry} {cx+r},{cy} {cx+r/2},{cy+ry} {cx-r/2},{cy+ry}'
def chev(x0,x1,y0,y1,tip):  # chevron-ended bar: tips at x0/x1, body between x0+tip..x1-tip
    m=(y0+y1)/2
    return f'{x0},{m} {x0+tip},{y0} {x1-tip},{y0} {x1},{m} {x1-tip},{y1} {x0+tip},{y1}'
def button(fill,line,inner,shine,stud,studc):
    W,H=240,60
    g=''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o,c in fill)
    s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1">{g}</linearGradient></defs>'
    # tip studs (hex gems) sit just outside each chevron tip
    for cx in (9,W-9):
        s+=f'<polygon points="{hexpts(cx,30,8.5,8)}" fill="{INK}"/><polygon points="{hexpts(cx,30,5,4.6)}" fill="{stud}"/><polygon points="{hexpts(cx,28.6,2.4,2)}" fill="{studc}"/>'
    s+=f'<polygon points="{chev(13,W-13,3,57,22)}" fill="{INK}"/>'          # outer ink
    s+=f'<polygon points="{chev(18,W-18,7,53,19)}" fill="{line}"/>'          # brass rim
    s+=f'<polygon points="{chev(22,W-22,10,50,17)}" fill="{inner}"/>'        # inner ink hairline
    s+=f'<polygon points="{chev(24,W-24,12,48,15.5)}" fill="url(#f)"/>'      # face
    s+=f'<path d="M{24+15.5} 14.5H{W-24-15.5}" stroke="{shine}" stroke-width="2.2" stroke-linecap="round"/>'
    s+='</svg>'
    return uri(s)
gold=button([(0,'#fff4c4'),(.16,'#ffe37f'),(.58,'#f4c443'),(1,'#d48f1c')],'#f7e7b4','#5b3d0c','#fffbe6cc','#f4c443','#fff7d6')
cream=button([(0,'#fffbea'),(.5,'#fbf0cc'),(1,'#e9d7a4')],'#e8d39a','#7d6430','#ffffffcc','#e8d39a','#fffbea')
red=button([(0,'#f08a80'),(.2,'#e2615c'),(.7,'#c8393f'),(1,'#9e2630')],'#f3d9b5','#5c1218','#ffd0c844','#e2615c','#ffe3dc')
slate=button([(0,'#5b7a82'),(.55,'#3f5f68'),(1,'#2c474f')],'#9fb6b0','#13262c','#ffffff33','#6f8d94','#c9d9d4')
# panel frame (9-slice, 30px corners): dark edge, navy body, brass hairline with notched corners
def frame():
    W=H=120;c=30
    s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><rect x="1" y="1" width="{W-2}" height="{H-2}" fill="#1a3a46" stroke="{INK}" stroke-width="2"/>'
    s+=f'<rect x="4" y="4" width="{W-8}" height="{H-8}" fill="none" stroke="#2c5866" stroke-width="2"/>'
    # brass line inset 9 with 7px square notches at the corners
    i,n=9,7
    d=f'M{i+n} {i}H{W-i-n}V{i+n}H{W-i}V{H-i-n}H{W-i-n}V{H-i}H{i+n}V{H-i-n}H{i}V{i+n}H{i+n}Z'
    s+=f'<path d="{d}" fill="none" stroke="#e9d9a6" stroke-width="2"/>'
    for x,y in ((i,i),(W-i,i),(i,H-i),(W-i,H-i)):
        s+=f'<polygon points="{hexpts(x,y,3.2,3)}" fill="#e9d9a6"/>'
    s+='</svg>';return uri(s)
def toggle(on):
    s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">'
    s+=f'<polygon points="{hexpts(20,20,18,17)}" fill="{INK}"/><polygon points="{hexpts(20,20,15.5,14.6)}" fill="#e9d9a6"/><polygon points="{hexpts(20,20,13,12.2)}" fill="{INK}"/>'
    s+=f'<polygon points="{hexpts(20,20,11.2,10.5)}" fill="{"#f4c443" if on else "#4a3a2c"}"/>'
    if on: s+=f'<polygon points="{hexpts(20,17.5,6,4.2)}" fill="#fff3bf"/><path d="M13.5 20.5l4.5 4.5 8.5-9.5" fill="none" stroke="{INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'
    else: s+=f'<polygon points="{hexpts(20,18,6,4)}" fill="#5c4836"/>'
    s+='</svg>';return uri(s)
def closebtn():
    s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">'
    s+=f'<polygon points="{hexpts(24,24,22,20)}" fill="{INK}"/><polygon points="{hexpts(24,24,19,17.3)}" fill="#e9d9a6"/><polygon points="{hexpts(24,24,16.5,15)}" fill="#fff6d6"/>'
    s+=f'<path d="M17 17l14 14M31 17L17 31" stroke="{INK}" stroke-width="5" stroke-linecap="round"/></svg>';return uri(s)
def crystal():
    # faceted hex crystal for energy: light top facets, darker lower facets
    s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 56">'
    s+=f'<polygon points="{hexpts(30,28,28,26)}" fill="{INK}"/><polygon points="{hexpts(30,28,24.5,22.6)}" fill="#e9d9a6"/>'
    cx,cy,r,ry=30,28,21.5,19.8
    P=[(cx-r,cy),(cx-r/2,cy-ry),(cx+r/2,cy-ry),(cx+r,cy),(cx+r/2,cy+ry),(cx-r/2,cy+ry)]
    C=(cx,cy-3);cols=['#7fe3d4','#b8f4ea','#9cebdf','#3fb8a8','#24917f','#2fa494']
    for k in range(6):
        a,b=P[k],P[(k+1)%6]
        s+=f'<polygon points="{a[0]},{a[1]} {b[0]},{b[1]} {C[0]},{C[1]}" fill="{cols[k]}"/>'
    s+=f'<polygon points="{hexpts(30,25,12,10)}" fill="#ffffff" fill-opacity=".18"/>'
    s+='</svg>';return uri(s)
def cost():
    s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 36">'
    s+=f'<polygon points="{hexpts(20,18,19,17)}" fill="{INK}"/>'
    cx,cy,r,ry=20,18,15.5,14
    P=[(cx-r,cy),(cx-r/2,cy-ry),(cx+r/2,cy-ry),(cx+r,cy),(cx+r/2,cy+ry),(cx-r/2,cy+ry)];C=(cx,cy-2)
    cols=['#ffd95e','#fff0b0','#ffe48a','#e9ad2f','#c98a18','#dc9e26']
    for k in range(6):
        a,b=P[k],P[(k+1)%6];s+=f'<polygon points="{a[0]},{a[1]} {b[0]},{b[1]} {C[0]},{C[1]}" fill="{cols[k]}"/>'
    s+='</svg>';return uri(s)
print(':root{--orn-gold:'+gold+';--orn-cream:'+cream+';--orn-red:'+red+';--orn-slate:'+slate+';--orn-frame:'+frame()+';--orn-toggle-off:'+toggle(False)+';--orn-toggle-on:'+toggle(True)+';--orn-close:'+closebtn()+';--orn-crystal:'+crystal()+';--orn-cost:'+cost()+'}')
