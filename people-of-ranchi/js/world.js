// Terrain, roads, buildings, landmarks, trees and water.
import * as THREE from 'three';
import {mergeGeometries, toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import * as D from './data.js';
import {statueGeo} from './actors.js';

/* ---------- small helpers ---------- */
export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=rng(834001), rr=(a,b)=>a+R()*(b-a), pick=a=>a[R()*a.length|0];
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function noise(x,y){const xi=Math.floor(x),yi=Math.floor(y),f=x-xi,g=y-yi,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(xi,yi),hash(xi+1,yi),u),lerp(hash(xi,yi+1),hash(xi+1,yi+1),u),v)}
export const fbm=(x,y,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*noise(x,y);x=x*2.03+17;y=y*2.03+9;a*=.5}return s};

/* ---------- height ---------- */
const lakeE=(l,x,z)=>Math.pow(Math.pow(Math.abs((x-l.x)/l.rx),l.p)+Math.pow(Math.abs((z-l.z)/l.rz),l.p),1/l.p);
const F=D.FALLS, fs=(x,z)=>(x-F.x)*F.dx+(z-F.z)*F.dz, ft=(x,z)=>-(x-F.x)*F.dz+(z-F.z)*F.dx;
function rawH(x,z){
  if(D.LAND)return coastH(x,z);
  let y=4*Math.sin(x*.0041+1)*Math.cos(z*.0036)+2.4*Math.sin(x*.009+z*.007)+3;
  y+=(fbm(x*.006,z*.006,3)-.45)*5*ss(350,900,Math.hypot(x-100,z+100));
  for(const f of D.FLATS){const d=Math.max(Math.abs(x-f.x)-f.rx,Math.abs(z-f.z)-f.rz);if(d<f.f)y=lerp(f.y,y,ss(0,f.f,d))}
  y=lerp(1.4,y,ss(12,70,Math.abs(z-D.RAIL_Z)));
  for(const h of D.HILLS){const d=Math.hypot(x-h.x,z-h.z);if(d<h.r){const s=ss(h.r,h.r0,d);y+=h.h*s+(d>h.r0?(fbm(x*.05,z*.05,3)-.5)*9*s*(1-s)*4*.5:0)}}
  for(const l of D.LAKES){const e=lakeE(l,x,z),m=Math.min(l.rx,l.rz);if(e<1+60/m){y=lerp(l.y+.9,y,ss(1.02,1+60/m,e));if(e<1.03)y=lerp(l.y-5,y,ss(.9,1.03,e))}}
  // Hundru: a plateau that ends in a cliff, with the river along its foot
  const s=fs(x,z),t=ft(x,z);
  if(s>-140&&Math.abs(t)<330){
    const side=ss(330,190,Math.abs(t)),cl=s+(fbm(x*.03,z*.03)-.5)*22*ss(8,40,Math.abs(t));
    y=lerp(y,-2+ss(-70,-120,s)*3,side*ss(-140,-75,s)*(s<20?1:1));
    y+=side*F.h*ss(-3,7,cl)+side*(fbm(x*.02+4,z*.02,4)-.4)*22*ss(20,90,s);
    if(s>-4)y-=side*3.2*ss(13,6,Math.abs(t+Math.sin(s*.03)*8*ss(10,60,s)));
    const e=Math.hypot((s+34)/27,t/115);y-=5*ss(1.15,.75,e);
  }
  const e=Math.max(Math.abs(x),Math.abs(z));
  if(e>1470)y+=ss(1470,2000,e)*(70+190*fbm(x*.0028+3,z*.0028+8,4));
  return y;
}
/* a coast city: flat land inside the LAND outlines, sea bed outside, dunes in the desert */
const LN=501,LS=8;let SD=null;
function buildCoast(){const P=D.LAND.map(p=>p.map(([x,z])=>[Math.abs(x)>=1590?Math.sign(x)*2200:x,Math.abs(z)>=1590?Math.sign(z)*2200:z]));SD=new Float32Array(LN*LN);
  for(let j=0;j<LN;j++)for(let i=0;i<LN;i++){const x=-2000+i*LS,z=-2000+j*LS;let best=-1e9;for(const p of P){let d=1e18,inn=false;for(let a=0,b=p.length-1;a<p.length;b=a++){const[x1,z1]=p[a],[x2,z2]=p[b];if((z1>z)!=(z2>z)&&x<(x2-x1)*(z-z1)/(z2-z1)+x1)inn=!inn;const ex=x2-x1,ez=z2-z1,t=clamp(((x-x1)*ex+(z-z1)*ez)/(ex*ex+ez*ez),0,1),dx=x-x1-ex*t,dz=z-z1-ez*t;d=Math.min(d,dx*dx+dz*dz)}d=Math.sqrt(d)*(inn?1:-1);if(d>best)best=d}SD[j*LN+i]=best}}
export function shore(x,z){const u=clamp((x+2000)/LS,0,LN-1.001),v=clamp((z+2000)/LS,0,LN-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*LN+i;return(SD[k]*(1-f)+SD[k+1]*f)*(1-g)+(SD[k+LN]*(1-f)+SD[k+LN+1]*f)*g}
export const DUNE={x:-820,z:1150,r:420,h:30,top:46};
function coastH(x,z){const s=shore(x,z)+(fbm(x*.02,z*.02,3)-.45)*10;let y=s>0?lerp(-.15,2.2,ss(0,16,s)):lerp(-.15,-7,ss(0,42,-s));
  const d=Math.hypot(x-DUNE.x,z-DUNE.z);if(d<DUNE.r&&s>0){const t=ss(DUNE.r,DUNE.r*.55,d),wx=x*.86+z*.5+(noise(x*.006,z*.006)-.5)*90,r=1-Math.abs(((wx*.0098)%1+1)%1*2-1),rg=Math.pow(r,1.7);y+=t*(DUNE.h*(.25*fbm(x*.009+3,z*.009,3)+.75*rg*(.45+.75*noise(x*.005+9,z*.007))));const c=Math.exp(-(d*d)/(2*88*88));y=Math.max(y,2.2+DUNE.top*c)+.6*(noise(x*.05,z*.05)-.5)*t}
  for(const f of D.FLATS){const e=Math.max(Math.abs(x-f.x)-f.rx,Math.abs(z-f.z)-f.rz);if(e<f.f)y=lerp(f.y,y,ss(0,f.f,e))}
  if(z>1420||x>1470)y=Math.max(y,y+ss(1420,1900,Math.max(z,x-50))*34*fbm(x*.004,z*.004,3)*(s>0?1:0));return y}
const GN=1001,GS=4,G0=-2000,HG=new Float32Array(GN*GN);
export function H(x,z){const u=clamp((x-G0)/GS,0,GN-1.001),v=clamp((z-G0)/GS,0,GN-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*GN+i;
  return (HG[k]*(1-f)+HG[k+1]*f)*(1-g)+(HG[k+GN]*(1-f)+HG[k+GN+1]*f)*g}
export function slope(x,z){return Math.hypot(H(x+2,z)-H(x-2,z),H(x,z+2)-H(x,z-2))/4}
export function waterAt(x,z){if(D.LAND)return H(x,z)<.05?0:-1e3;for(const l of D.LAKES)if(lakeE(l,x,z)<1.02)return l.y;const s=fs(x,z),t=ft(x,z);if(Math.hypot((s+34)/27,t/115)<1.05)return -3.6;return -1e3}
export const falls={s:fs,t:ft};

/* ---------- 2 m map of what is where ---------- */
const MN=1600,MS=2,mask=new Uint8Array(MN*MN);
export const M={FREE:0,ROAD:1,STREET:2,BLD:3,WATER:4,KEEP:5,RAIL:6,PAVE:7};
const mi=(x,z)=>{const i=(x+D.WORLD)/MS|0,j=(z+D.WORLD)/MS|0;return i<0||j<0||i>=MN||j>=MN?-1:j*MN+i};
export const maskAt=(x,z)=>{const k=mi(x,z);return k<0?M.KEEP:mask[k]};
const paint=(x,z,v,over)=>{const k=mi(x,z);if(k>=0&&(over||!mask[k]))mask[k]=v};
const disc=(x,z,r,v,over)=>{for(let a=-r;a<=r;a+=1.5)for(let b=-r;b<=r;b+=1.5)if(a*a+b*b<=r*r)paint(x+a,z+b,v,over)};

/* ---------- colliders: upright boxes, hashed ---------- */
const CS=16,cells=new Map();
export const colliders=[];
export function addBox(x,z,w,d,ry,y0,y1,tag){const c={x,z,hw:w/2,hd:d/2,c:Math.cos(ry),s:Math.sin(ry),y0,y1,tag};colliders.push(c);const r=Math.hypot(w,d)/2;
  for(let i=Math.floor((x-r)/CS);i<=Math.floor((x+r)/CS);i++)for(let j=Math.floor((z-r)/CS);j<=Math.floor((z+r)/CS);j++){const k=i*4096+j;let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push(c)}return c}
export function near(x,z){return cells.get(Math.floor(x/CS)*4096+Math.floor(z/CS))||[]}
const near4=(x,z,r)=>{const s=new Set();for(const a of[-r,r])for(const b of[-r,r])for(const c of near(x+a,z+b))s.add(c);return s};
// push a circle out of boxes; returns the push normal when something was hit
export function collide(p,r,y,h){let hit=null;for(const c of near4(p.x,p.z,r)){if(y>c.y1-.55||y+h<c.y0)continue;
  const dx=p.x-c.x,dz=p.z-c.z,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,qx=clamp(lx,-c.hw,c.hw),qz=clamp(lz,-c.hd,c.hd);let ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez);
  if(d>=r)continue;let ox,oz;if(d>1e-4){ox=ex/d*(r-d);oz=ez/d*(r-d)}else{const px=c.hw-Math.abs(lx),pz=c.hd-Math.abs(lz);if(px<pz){ox=Math.sign(lx||1)*(px+r);oz=0}else{ox=0;oz=Math.sign(lz||1)*(pz+r)}}
  const wx=ox*c.c+oz*c.s,wz=-ox*c.s+oz*c.c,l=Math.hypot(wx,wz)||1;p.x+=wx;p.z+=wz;hit={x:wx/l,z:wz/l,tag:c.tag}}return hit}
export function groundAt(x,z,y=1e9){let g=H(x,z);const b=bridgeY(x,z);if(b>g&&y>b-1.6)g=b;
  for(const c of near(x,z)){if(c.y1<=g||y<c.y1-.6)continue;const dx=x-c.x,dz=z-c.z;if(Math.abs(dx*c.c-dz*c.s)<=c.hw&&Math.abs(dx*c.s+dz*c.c)<=c.hd)g=c.y1}return g}
export function blocked(x,y,z){if(H(x,z)>y)return true;const b=bridgeY(x,z);if(b>-900&&y<b+.2&&y>b-1.2)return true;for(const c of near(x,z)){if(y<c.y0||y>c.y1)continue;const dx=x-c.x,dz=z-c.z;if(Math.abs(dx*c.c-dz*c.s)<c.hw&&Math.abs(dx*c.s+dz*c.c)<c.hd)return true}return false}

/* ---------- textures drawn on canvases ---------- */
export function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tex(c,{rep=true,srgb=true,an=8}={}){const t=new THREE.CanvasTexture(c);if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=an;return t}
function speckle(g,w,h,n,cols,a,s=2){for(let i=0;i<n;i++){g.globalAlpha=a*R();g.fillStyle=pick(cols);const q=1+R()*s;g.fillRect(R()*w,R()*h,q,q)}g.globalAlpha=1}
function blotch(g,w,h,n,col,a,r0,r1){for(let i=0;i<n;i++){const x=R()*w,y=R()*h,r=rr(r0,r1);for(const ox of[-w,0,w])for(const oy of[-h,0,h]){if(x+ox+r<0||x+ox-r>w||y+oy+r<0||y+oy-r>h)continue;const q=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);q.addColorStop(0,col);q.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=a;g.fillStyle=q;g.fillRect(x+ox-r,y+oy-r,2*r,2*r)}}g.globalAlpha=1}
function normalFrom(c,k){const w=c.width,h=c.height,s=c.getContext('2d').getImageData(0,0,w,h).data,o=new Uint8Array(w*h*4),L=(x,y)=>s[((y+h)%h*w+(x+w)%w)*4];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(L(x-1,y)-L(x+1,y))*k/255,dy=(L(x,y+1)-L(x,y-1))*k/255,l=Math.hypot(dx,dy,1),i=((h-1-y)*w+x)*4;o[i]=(dx/l*.5+.5)*255;o[i+1]=(-dy/l*.5+.5)*255;o[i+2]=(1/l*.5+.5)*255;o[i+3]=255}
  const t=new THREE.DataTexture(o,w,h);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}

export const mats={};
export const shared={night:{value:0},wet:{value:0},time:{value:0},wind:{value:1}};
const FT=12.8; // a facade tile is 4 bays by 4 floors, 3.2 m each
function facade(kind){
  const S=1024,q=S/4,col=document.createElement('canvas'),hgt=document.createElement('canvas'),em=document.createElement('canvas'),ro=document.createElement('canvas');for(const c of[col,hgt,em,ro])c.width=c.height=S;const rg=ro.getContext('2d');rg.fillStyle='#e0e0e0';rg.fillRect(0,0,S,S);
  const g=col.getContext('2d'),h=hgt.getContext('2d'),e=em.getContext('2d');
  g.fillStyle=kind=='glass'?'#6f8a96':'#f2eee6';g.fillRect(0,0,S,S);h.fillStyle='#999';h.fillRect(0,0,S,S);e.fillStyle='#000';e.fillRect(0,0,S,S);
  if(kind!='glass'){speckle(g,S,S,9000,['#fff','#b9ae9c','#8d8478'],.16,3);blotch(g,S,S,16,'rgba(110,95,75,1)',.13,40,170)}
  const rect=(x,y,w,hh,c,l)=>{g.fillStyle=c;g.fillRect(x,y,w,hh);h.fillStyle=`rgb(${l},${l},${l})`;h.fillRect(x,y,w,hh)};
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*q,y=j*q,lit=R();
    const glow=(a,b,w,hh)=>{rg.fillStyle=kind=='glass'?'#181818':'#262626';rg.fillRect(a,b,w,hh);if(lit<.5){const c=pick(['#ffd08a','#ffe2b0','#fff0d0','#ffc070','#bfe0ff']);e.globalAlpha=rr(.45,1);e.fillStyle=c;e.fillRect(a,b,w,hh);e.globalAlpha=.35;e.fillStyle='#200';if(R()<.6)e.fillRect(a,b,w*rr(.2,.5),hh);e.globalAlpha=1}};
    if(kind=='glass'){const s=g.createLinearGradient(x,y,x+q,y+q);const t=rr(-12,12);s.addColorStop(0,`rgb(${88+t},${118+t},${132+t})`);s.addColorStop(1,`rgb(${48+t},${72+t},${86+t})`);g.fillStyle=s;g.fillRect(x,y,q,q);rect(x,y,q,20,'#c9ced1',220);rect(x,y,7,q,'#aab2b6',210);rect(x+q/2-3,y,6,q,'#aab2b6',200);glow(x+8,y+24,q-16,q-30);continue}
    rect(x,y,q,12,'#d9d2c4',190); // slab edge
    if(kind=='com'){ // wide strip windows
      rect(x+16,y+56,q-32,130,'#5b5f63',90);const s=g.createLinearGradient(0,y+60,0,y+180);s.addColorStop(0,'#3d5462');s.addColorStop(1,'#1c2830');g.fillStyle=s;g.fillRect(x+22,y+62,q-44,118);for(const k of[.33,.66])rect(x+22+(q-44)*k-3,y+62,6,118,'#c8c8c4',160);glow(x+22,y+62,q-44,118);
      if(R()<.4){rect(x+rr(30,120),y+194,66,42,'#e6e6e2',235);g.strokeStyle='#999';g.lineWidth=2;for(let k=0;k<5;k++)g.strokeRect(x+40,y+200+k*7,1,1)}continue}
    if(kind=='hut'){continue}
    const door=kind=='apt'?i%2==0:R()<.28,w=door?92:112,hh=door?196:126,wx=x+(q-w)/2,wy=y+(door?q-hh-4:58);
    rect(wx-9,wy-9,w+18,hh+18,'#cfc6b4',185);rect(wx-3,wy-3,w+6,hh+6,pick(['#5b3b22','#6b4a2c','#3d4a42','#7d7f80']),70);
    const s=g.createLinearGradient(0,wy,0,wy+hh);s.addColorStop(0,'#46525a');s.addColorStop(1,'#161c21');g.fillStyle=s;g.fillRect(wx+4,wy+4,w-8,hh-8);glow(wx+4,wy+4,w-8,hh-8);
    if(R()<.7){g.globalAlpha=.5;g.fillStyle=pick(['#b33a2e','#d8b35a','#dfe5e8','#4c7a78','#c76b8a']);g.fillRect(wx+4,wy+4,(w-8)*rr(.25,.5),hh-8);g.globalAlpha=1}
    g.fillStyle='#d6d6cf';h.fillStyle='#bbb';for(let k=1;k<7;k++){g.fillRect(wx+k*w/7-1.5,wy,3,hh);h.fillRect(wx+k*w/7-1.5,wy,3,hh)}for(let k=1;k<(door?4:3);k++){g.fillRect(wx,wy+k*hh/(door?4:3)-1.5,w,3)}
    if(!door){rect(wx-20,wy-26,w+40,14,'#e3dccd',240);g.globalAlpha=.25;g.fillStyle='#3a3226';for(let k=0;k<5;k++)g.fillRect(wx+R()*w,wy+hh+8,rr(2,6),rr(20,70));g.globalAlpha=1}
    if(R()<.25){rect(wx+w+14,wy+40,44,34,'#eceae4',230);g.fillStyle='#777';g.beginPath();g.arc(wx+w+32,wy+57,12,0,7);g.fill()}
  }
  const m=new THREE.MeshStandardMaterial({map:tex(col),normalMap:normalFrom(hgt,2.2),vertexColors:true,roughness:1,roughnessMap:tex(ro,{srgb:false}),metalness:kind=='glass'?.55:0,emissiveMap:tex(em),emissive:0xffffff,emissiveIntensity:0});
  m.userData.night=kind=='glass'?.55:1.15;return m}

const SHOPS=D.CITY.shops||[['जोहार टी स्टॉल','#b3161f','#fff'],['Litti Chokha Corner','#f0b11a','#5a1208'],['माँ मिष्ठान भंडार','#fff3d6','#b0121b'],['Dhuska Point','#17613c','#fff'],['Mobile Repairing','#1a2f86','#ffe14a'],['Sal Leaf Kitchen','#2d5b2f','#fbe9b8'],['New Medical Hall','#fff','#c1121f'],['छोटानागपुर बुक डिपो','#6a1a4a','#ffe9c9'],
['Tribal Weaves','#d0131c','#fff'],['Plateau Coffee','#2a1a12','#f6dcb0'],['साइकिल मरम्मत','#0f6d8a','#fff'],['Hill View Hotel','#f4f0e4','#17406b'],['Bright Tailors','#e9427a','#fff'],['Ranchi Hardware','#ffcf2f','#1c1c1c'],['गुप्ता किराना','#ff6a1f','#fff'],['Coaching Centre: SSC, Bank','#0d2d5e','#ffd93b'],
['Rugra & Mushroom Mart','#6b4a2c','#fff1d0'],['Star Electronics','#111','#43d2ff'],['चिल्का रोटी घर','#fff','#1a7a3c'],['Royal Bike Point','#8c0f14','#fff'],['Photo Studio','#fcfcfc','#222'],['Handia? No, Lassi','#ffe9f0','#b01656'],['पान भंडार','#0c5a2c','#ffe04a'],['Dr. Sample Dental','#d9f2f7','#0a5a75']];
function signTex(){const c=cv(2048,1024,(g,W,Hh)=>{SHOPS.forEach((s,i)=>{const x=(i%3)*682,y=(i/3|0)*128;g.fillStyle=s[1];g.fillRect(x,y,682,128);g.strokeStyle=s[2];g.lineWidth=5;g.strokeRect(x+9,y+9,664,110);g.fillStyle=s[2];g.textAlign='center';g.textBaseline='middle';let z=74;do{g.font=`700 ${z}px "Mukta","Noto Kufi Arabic","Noto Sans Devanagari",sans-serif`;z-=3}while(z>20&&g.measureText(s[0]).width>610);g.fillText(s[0],x+341,y+68)})});
  const t=tex(c,{rep:false});return t}
function shopTex(){const S=1024,em=document.createElement('canvas');em.width=S;em.height=256;const e=em.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,S,256);
  const c=cv(S,256,g=>{g.fillStyle='#b9b2a4';g.fillRect(0,0,S,256);for(let i=0;i<4;i++){const x=i*256;if(i==2){g.fillStyle=pick(['#8b98a3','#4d7a8c']);g.fillRect(x+14,30,228,226);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;for(let y=36;y<256;y+=11){g.beginPath();g.moveTo(x+14,y);g.lineTo(x+242,y);g.stroke()}}
    else{const s=g.createLinearGradient(0,30,0,256);s.addColorStop(0,'#6e4a26');s.addColorStop(1,'#241812');g.fillStyle=s;g.fillRect(x+14,30,228,226);for(let r=0;r<4;r++)for(let k=0;k<13;k++){g.fillStyle=pick(['#e8452c','#f3c23a','#3f8f5a','#eee','#2f64b0','#d56fa0','#f08a2a']);g.fillRect(x+20+k*17,48+r*36,13,rr(12,24))}g.fillStyle='#d8c9a8';g.fillRect(x+14,196,150,60);g.fillStyle='#fff6d8';g.fillRect(x+60,34,130,7);
      const q=e.createLinearGradient(0,30,0,256);q.addColorStop(0,'#ffe0a8');q.addColorStop(1,'#a8682a');e.fillStyle=q;e.fillRect(x+14,30,228,226);e.globalAlpha=.5;for(let k=0;k<30;k++){e.fillStyle='#421';e.fillRect(x+16+R()*210,48+R()*140,12,16)}e.globalAlpha=1}
    g.fillStyle='#8f887a';g.fillRect(x,0,12,256)}});
  const m=new THREE.MeshStandardMaterial({map:tex(c),emissiveMap:tex(em),emissive:0xffffff,emissiveIntensity:0,vertexColors:true,roughness:.8});m.userData.night=1.5;return m}
function sohraiTex(){return tex(cv(1024,512,(g,w,h)=>{g.fillStyle='#9c4a26';g.fillRect(0,0,w,h);speckle(g,w,h,8000,['#7d3518','#b5603a','#5e2712'],.35,3);g.fillStyle='#e9dcc3';g.fillRect(0,0,w,26);g.fillStyle='#1c1512';g.fillRect(0,h-70,w,70);
  g.lineWidth=7;g.lineCap='round';const cow=(x,y,s,c)=>{g.save();g.translate(x,y);g.scale(s,1);g.strokeStyle=c;g.fillStyle=c;g.beginPath();g.ellipse(0,0,78,40,0,0,7);g.fill();g.beginPath();g.moveTo(66,-14);g.quadraticCurveTo(106,-54,112,-34);g.quadraticCurveTo(116,-12,82,2);g.fill();for(const k of[-52,-30,34,54]){g.beginPath();g.moveTo(k,24);g.lineTo(k+4,84);g.stroke()}g.beginPath();g.moveTo(104,-46);g.quadraticCurveTo(110,-86,84,-84);g.moveTo(108,-46);g.quadraticCurveTo(136,-80,120,-94);g.stroke();g.beginPath();g.moveTo(-76,-12);g.quadraticCurveTo(-112,10,-96,52);g.stroke();g.strokeStyle='#9c4a26';g.lineWidth=4;for(let k=-50;k<60;k+=18){g.beginPath();g.arc(k,0,9,0,7);g.stroke()}g.restore()};
  cow(170,240,1,'#f0e4cc');cow(430,250,-1,'#1c1512');cow(850,240,1,'#f0e4cc');g.strokeStyle='#f0e4cc';g.lineWidth=5;for(const x of[620,660,700]){g.beginPath();g.moveTo(x,440);g.lineTo(x,130);g.stroke();for(let y=150;y<420;y+=34)for(const s of[-1,1]){g.beginPath();g.ellipse(x+s*15,y,15,6,s*.6,0,7);g.stroke()}}for(let x=20;x<w;x+=40){g.fillStyle='#d98b2b';g.beginPath();g.arc(x,56,9,0,7);g.fill()}}))}

/* ---------- geometry batches ---------- */
const col0=new THREE.Color();
export class Batch{
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
  vert(x,y,z,nx,ny,nz,u,v,c){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.u.push(u,v);this.c.push(c.r,c.g,c.b);return this.p.length/3-1}
  quad(a,b,c,d,col,uv=[0,0,1,0,1,1,0,1]){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);const q=col0.set(col);
    const s=[a,b,c,d].map((p,k)=>this.vert(p[0],p[1],p[2],n[0],n[1],n[2],uv[k*2],uv[k*2+1],q));this.i.push(s[0],s[1],s[2],s[0],s[2],s[3])}
  // y is the bottom. uv scale k tiles per metre. faces: string of f b l r t
  box(x,y,z,w,h,d,ry=0,col='#fff',o={}){const C=Math.cos(ry),S=Math.sin(ry),P=(a,b,c)=>[x+a*C+c*S,y+b,z-a*S+c*C],k=o.k||.25,ou=o.ou||0,ov=o.ov||0,hw=w/2,hd=d/2,f=o.f||'fblrtu',t=o.taper||1,tw=hw*t,td=hd*t;
    const uv=(a,b)=>[ou,ov,ou+a*k,ov,ou+a*k,ov+b*k,ou,ov+b*k];
    if(f.includes('f'))this.quad(P(-hw,0,hd),P(hw,0,hd),P(tw,h,td),P(-tw,h,td),col,uv(w,h));
    if(f.includes('b'))this.quad(P(hw,0,-hd),P(-hw,0,-hd),P(-tw,h,-td),P(tw,h,-td),col,uv(w,h));
    if(f.includes('l'))this.quad(P(-hw,0,-hd),P(-hw,0,hd),P(-tw,h,td),P(-tw,h,-td),col,uv(d,h));
    if(f.includes('r'))this.quad(P(hw,0,hd),P(hw,0,-hd),P(tw,h,-td),P(tw,h,td),col,uv(d,h));
    if(f.includes('t'))this.quad(P(-tw,h,td),P(tw,h,td),P(tw,h,-td),P(-tw,h,-td),col,uv(w,d));
    if(f.includes('u'))this.quad(P(-hw,0,-hd),P(hw,0,-hd),P(hw,0,hd),P(-hw,0,hd),col,uv(w,d))}
  geo(g,m,col='#fff'){if(!g.index){const n=g.attributes.position.count;g.setIndex([...Array(n).keys()])}const o=this.p.length/3,v=new THREE.Vector3(),nm=new THREE.Matrix3().getNormalMatrix(m),q=new THREE.Color(col),P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,K=g.attributes.color;
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.u.push(U?U.getX(i):0,U?U.getY(i):0);if(K)this.c.push(K.getX(i)*q.r,K.getY(i)*q.g,K.getZ(i)*q.b);else this.c.push(q.r,q.g,q.b)}
    const I=g.index.array;for(let i=0;i<I.length;i++)this.i.push(I[i]+o)}
  put(g,x,y,z,col,sx=1,sy=sx,sz=sx,ry=0,rx=0,rz=0){this.geo(g,new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz)),col)}
  mesh(mat,sh=true){if(!this.i.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);const m=new THREE.Mesh(g,mat);m.castShadow=sh;m.receiveShadow=true;m.matrixAutoUpdate=false;this.p=this.n=this.u=this.c=this.i=null;return m}
}
const CYL=new THREE.CylinderGeometry(1,1,1,14),CYL8=new THREE.CylinderGeometry(1,1,1,8),CONE=new THREE.ConeGeometry(1,1,14),CONE4=new THREE.ConeGeometry(1,1,4,1).rotateY(Math.PI/4),SPH=new THREE.SphereGeometry(1,18,12),TOR=new THREE.TorusGeometry(1,.14,8,24),SPH6=new THREE.SphereGeometry(1,6,5);
CYL.translate(0,.5,0);CYL8.translate(0,.5,0);CONE.translate(0,.5,0);CONE4.translate(0,.5,0);

/* ---------- roads ---------- */
export const roads=[],streets=[],edges=[],adj={};
const bridge=[]; // samples of Main Road over the railway
const bRise=z=>8*ss(112,34,Math.abs(z-D.RAIL_Z));
const decks=new Map(),DK=16,spans=[];
function buildDecks(){for(const b of D.BRIDGES){const r=roads.find(r=>r.name==b.road);if(!r){console.warn('no road for bridge',b.road);continue}const at=p=>{let q=r.pts[0],m=1e9;for(const t of r.pts){const d=(t.x-p[0])**2+(t.z-p[1])**2;if(d<m){m=d;q=t}}return q.s};let s0=at(b.a),s1=at(b.b);if(s0>s1)[s0,s1]=[s1,s0];const p0=along(r,s0),p1=along(r,s1),y0=H(p0.x,p0.z),y1=H(p1.x,p1.z),n=Math.max(4,Math.round((s1-s0)/3)),S=[];
    for(let i=0;i<=n;i++){const t=i/n,p=along(r,s0+(s1-s0)*t),q={x:p.x,z:p.z,tx:p.tx,tz:p.tz,w:r.w/2+2.9,y:lerp(y0,y1,t)+(b.rise||6)*ss(0,.4,t)*ss(1,.6,t),s:s0+(s1-s0)*t};S.push(q)}
    S.forEach((q,i)=>{q.n=S[i+1]||null;const e=S[i+1]||S[i-1];for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){const k=(Math.floor(q.x/DK)+a)*4096+Math.floor(q.z/DK)+c;let l=decks.get(k);if(!l)decks.set(k,l=[]);l.push(q)}});spans.push({r,s0,s1,S})}}
function deckY(x,z){const l=decks.get(Math.floor(x/DK)*4096+Math.floor(z/DK));if(!l)return-1e3;let b=null,m=1e9;for(const q of l){const d=(x-q.x)**2+(z-q.z)**2;if(d<m){m=d;b=q}}const dx=x-b.x,dz=z-b.z,al=dx*b.tx+dz*b.tz,la=Math.abs(dx*b.tz-dz*b.tx);if(la>b.w||Math.abs(al)>3.2)return-1e3;const n=b.n;return n&&al>0?lerp(b.y,n.y,Math.min(1,al/3)):b.y}
export function bridgeY(x,z){if(D.LAND)return deckY(x,z);if(Math.abs(z-D.RAIL_Z)>112||x<205||x>240)return-1e3;const i=clamp((z-(D.RAIL_Z-114))/3|0,0,bridge.length-1),b=bridge[i];return b&&Math.abs(x-b.x)<8.6?b.y:-1e3}
function polyline(pts){let L=0;pts[0].s=0;for(let i=1;i<pts.length;i++){L+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);pts[i].s=L}return{pts,len:L}}
export function along(e,s,out={}){const p=e.pts;s=clamp(s,0,e.len-.001);let a=0,b=p.length-1;while(b-a>1){const m=a+b>>1;p[m].s<=s?a=m:b=m}const q=p[a],r=p[b],t=(s-q.s)/((r.s-q.s)||1),l=(r.s-q.s)||1;out.x=lerp(q.x,r.x,t);out.z=lerp(q.z,r.z,t);out.tx=(r.x-q.x)/l;out.tz=(r.z-q.z)/l;return out}
// how green a spot is: watered lawns by the landmarks, the seafront and the streets, bare sand elsewhere
export function lush(x,z){if(Math.hypot(x-DUNE.x,z-DUNE.z)<DUNE.r+60)return 0;let k=ss(.1,.4,D.URBAN.at(x,z))*.55;for(const p of D.PLACES){const q=p.at||[p.x,p.z],d=Math.hypot(x-q[0],z-q[1]);if(d<230)k=Math.max(k,ss(230,110,d))}const c=shore(x,z);if(c>8&&c<60&&k>.02)k=Math.max(k,.8);return k*ss(.36,.52,fbm(x*.022+7,z*.022,3)+.08)}
export const prom=[];
// the seafront walk: follow the Corniche road, step toward the sea, stop 17 m short of the water
function promenade(){const r=roads.find(r=>r.name==D.CITY.prom);if(!r)return;const q=[];for(let s=0;s<r.len;s+=9){const p=along(r,s);if(p.x<-800)continue;for(const d of[1,-1]){const at=o=>[p.x-p.tz*o*d,p.z+p.tx*o*d];if(shore(...at(110))>-4)continue;let o=r.w/2+9;while(o<110&&shore(...at(o))>17)o+=1;q.push(at(o))}}
  const pts=q.map((_,i)=>{let a=0,b=0,n=0;for(let k=-3;k<=3;k++){const e=q[i+k];if(e){a+=e[0];b+=e[1];n++}}return{x:a/n,z:b/n}});if(pts.length<4)return;const e={...polyline(pts),w:5.4,name:'promenade'};prom.push(e);for(let s=0;s<e.len;s+=1.5){const a=along(e,s);for(let o=-5;o<=5;o+=1.5)paint(a.x-a.tz*o,a.z+a.tx*o,M.PAVE)}}
function coastPaint(){promenade();for(let x=-1600;x<1600;x+=2)for(let z=-1600;z<1600;z+=2){const h=H(x+1,z+1);if(h<.1)paint(x+1,z+1,M.WATER,1);else if(h<1.7)paint(x+1,z+1,M.KEEP,1)}disc(DUNE.x,DUNE.z,DUNE.r*.97,M.KEEP,1);for(const[a,b,c,d]of D.CITY.keepRects||[[970,585,1575,655],[1150,360,1310,545],[1060,440,1160,545]])for(let x=a;x<=c;x+=2)for(let z=b;z<=d;z+=2)paint(x,z,M.KEEP,1)}
function buildRoadNet(){
  for(const r of D.ROADS){const P=r.ids.map(i=>new THREE.Vector3(D.NODES[i][0],0,D.NODES[i][1])),c=new THREE.CatmullRomCurve3(P,!!r.loop,'centripetal'),n=r.ids.length,segs=r.loop?n:n-1,all=[];
    for(let k=0;k<segs;k++){const a=r.ids[k],b=r.ids[(k+1)%n],L=P[k].distanceTo(P[(k+1)%n]),m=Math.max(4,Math.round(L/5)),pts=[];for(let i=0;i<=m;i++){const v=c.getPoint((k+i/m)/segs);pts.push({x:v.x,z:v.z})}
      const e={...polyline(pts),a,b,w:r.w,name:r.name,id:edges.length};edges.push(e);(adj[a]??=[]).push({e,d:1,to:b});(adj[b]??=[]).push({e,d:-1,to:a});pts.forEach((p,i)=>{if(i||!k)all.push({x:p.x,z:p.z})})}
    roads.push({...polyline(all),w:r.w,name:r.name})}
  if(D.LAND){buildDecks();coastPaint()}else{
  const mr=roads[0];for(let z=D.RAIL_Z-114;z<=D.RAIL_Z+114;z+=3){let b=mr.pts[0];for(let i=1;i<mr.pts.length;i++)if(mr.pts[i].z>=z){const p=mr.pts[i-1],q=mr.pts[i];b={x:lerp(p.x,q.x,(z-p.z)/((q.z-p.z)||1))};break}bridge.push({x:b.x,z,y:H(b.x,z)+bRise(z)})}
  // paint roads, then grow a grid of side streets in the built-up areas
  for(const l of D.LAKES)for(let x=l.x-l.rx-8;x<l.x+l.rx+8;x+=2)for(let z=l.z-l.rz-8;z<l.z+l.rz+8;z+=2){const e=lakeE(l,x,z);if(e<1)paint(x,z,M.WATER,1);else if(e<1+5/l.rz)paint(x,z,M.KEEP,1)}
  for(let x=1080;x<1420;x+=2)for(let z=-1010;z<-640;z+=2){const s=fs(x,z),t=ft(x,z);if(s>-110&&Math.abs(t)<230)paint(x,z,Math.hypot((s+34)/27,t/115)<1?M.WATER:s>-68&&s<16?M.KEEP:0,1)}
  for(let x=-1600;x<1600;x+=2)for(let z=D.RAIL_Z-9;z<=D.RAIL_Z+9;z+=2)paint(x,z,M.RAIL,1);
  for(const h of D.HILLS)disc(h.x,h.z,h.r*(h.id=='tagore'||h.id=='rock'?.86:.9),M.KEEP,1);
  const rect=(x0,z0,x1,z1)=>{for(let x=x0;x<=x1;x+=2)for(let z=z0;z<=z1;z+=2)paint(x,z,M.KEEP,1)};rect(-320,722,790,985);rect(100,695,250,725)}

  for(const p of D.PLACES)if(p.keep)disc(p.at[0],p.at[1],p.keep,M.KEEP,1);
  if(!D.LAND)disc(200,-330,17,M.KEEP,1);
  for(const r of roads)for(let s=0;s<r.len;s+=1.5){const p=along(r,s);for(let o=-r.w/2-3;o<=r.w/2+3;o+=1.5)paint(p.x-p.tz*o,p.z+p.tx*o,Math.abs(o)<=r.w/2?M.ROAD:M.PAVE,1)}
  // a crossing road's pavement must not cover the lanes painted before it
  if(D.LAND)for(const r of roads)for(let s=0;s<r.len;s+=1){const p=along(r,s);for(let o=-r.w/2;o<=r.w/2;o+=1)paint(p.x-p.tz*o,p.z+p.tx*o,M.ROAD,1)}
  if(D.RAIL_Z!=null)for(let z=D.RAIL_Z-120;z<D.RAIL_Z+120;z+=2)for(let o=-14;o<=14;o+=2){const k=maskAt(222+o,z);if(k==0)paint(222+o,z,M.KEEP,1)}
  for(const p of[...D.PEOPLE,...D.PLACES])disc(p.x,p.z,5,M.KEEP);for(const k in D.MISSIONS){const m=D.MISSIONS[k];if(m.at)disc(...m.at,5,M.KEEP);for(const s of m.stops||[])disc(s[0],s[1],5,M.KEEP)}for(const[x,z]of D.CLEAR)disc(x,z,5,M.KEEP);for(const f of D.FLOWERS)disc(f[0],f[1],2.5,M.KEEP);
  const U=(x,z)=>{let u=0;for(const a of D.URBAN)u=Math.max(u,a[3]*ss(a[2],a[2]*.55,Math.hypot(x-a[0],z-a[1])));return u};D.URBAN.at=U;D.URBAN.style=(x,z)=>{let u=0,k='mid';for(const a of D.URBAN){const q=a[3]*ss(a[2],a[2]*.4,Math.hypot(x-a[0],z-a[1]));if(q>u){u=q;k=a[4]||'mid'}}return k};
  const S=D.LAND?82:74,gr=D.LAND?(D.CITY.grid??.62):0,gc=Math.cos(gr),gs=Math.sin(gr),NG=D.LAND?26:20,V=(i,j)=>{if(D.LAND){const a=i*S,b=j*S;return[a*gc-b*gs+(noise(a*.01,b*.01)-.5)*14,a*gs+b*gc+(noise(a*.01+50,b*.01)-.5)*14]}const x=i*S,z=j*S;return[x+(noise(x*.006,z*.006)-.5)*70+8,z+(noise(x*.006+50,z*.006)-.5)*70]};
  for(let i=-NG;i<NG;i++)for(let j=-NG;j<NG;j++)for(const[k,l]of[[1,0],[0,1]]){if(R()<.13)continue;const a=V(i,j),b=V(i+k,j+l);if(Math.min(U(...a),U(...b))<.3)continue;
    let ok=true,hits=0;for(let t=0;t<=1;t+=.04){const m=maskAt(lerp(a[0],b[0],t),lerp(a[1],b[1],t));if(m==M.WATER||m==M.KEEP||m==M.RAIL){ok=false;break}if(m==M.ROAD||m==M.PAVE)hits++}
    if(!ok||hits>11)continue;const pts=[];for(let t=0;t<=10;t++)pts.push({x:lerp(a[0],b[0],t/10),z:lerp(a[1],b[1],t/10)});streets.push({...polyline(pts),w:6,name:'side'})}
  for(const r of streets)for(let s=0;s<r.len;s+=1.5){const p=along(r,s);for(let o=-4.6;o<=4.6;o+=1.5){const x=p.x-p.tz*o,z=p.z+p.tx*o,m=maskAt(x,z);if(m==0||m==M.PAVE)paint(x,z,Math.abs(o)<=3?M.STREET:M.PAVE,1)}}
}
function ribbon(list,off,extra,vs,rise){const p=[],n=[],u=[],ix=[];for(const r of list){const w=r.w/2+(D.LAND&&extra?Math.min(extra,2.8):extra),step=Math.max(1,Math.round(r.len/4)),o0=p.length/3;for(let i=0;i<=step;i++){const s=i/step*r.len,a=along(r,s);
    for(let k=0;k<3;k++){const b=rise?bRiseAt(r,a):0,o=(k-1)*(D.LAND&&rise&&extra&&b<.4?w+1.6:w),x=a.x-a.tz*o,z=a.z+a.tx*o;p.push(x,(b?H(a.x,a.z):H(x,z))+off+b,z);n.push(0,1,0);u.push(k/2,s/vs)}
    if(i){const q=o0+(i-1)*3;for(let k=0;k<2;k++)ix.push(q+k,q+k+1,q+k+3,q+k+1,q+k+4,q+k+3)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g}
const bRiseAt=(r,a)=>{if(D.LAND){const y=deckY(a.x,a.z);return y>-900?Math.max(0,y-H(a.x,a.z)):0}return r.name=='Main Road'?bRise(a.z):0};
function asphalt(main,plain){return tex(cv(512,512,(g,w,h)=>{g.fillStyle=main?'#4a494b':'#59564f';g.fillRect(0,0,w,h);speckle(g,w,h,26000,['#77757a','#2c2b2d','#605e60','#8b8781'],.35,2);blotch(g,w,h,10,'rgba(25,24,24,1)',.22,20,90);blotch(g,w,h,8,main?'rgba(150,110,80,1)':'rgba(165,105,70,1)',.18,20,80);
  g.strokeStyle='rgba(20,20,20,.5)';g.lineWidth=1.4;for(let i=0;i<7;i++){g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=0;k<8;k++){x+=rr(-18,18);y+=rr(4,24);g.lineTo(x,y)}g.stroke()}
  const e=g.createLinearGradient(0,0,w,0);if(!plain)e.addColorStop(0,'rgba(150,105,75,.6)');if(!plain){e.addColorStop(.06,'rgba(150,105,75,0)');e.addColorStop(.94,'rgba(150,105,75,0)');e.addColorStop(1,'rgba(150,105,75,.6)');g.fillStyle=e;g.fillRect(0,0,w,h)}
  if(main&&!plain){g.fillStyle='rgba(238,234,222,.86)';g.fillRect(26,0,6,h);g.fillRect(w-32,0,6,h);g.fillStyle='rgba(240,190,60,.9)';g.fillRect(w/2-8,0,5,h);g.fillRect(w/2+3,0,5,h);g.fillStyle='rgba(238,234,222,.75)';for(const x of[w*.27,w*.73])g.fillRect(x-3,60,6,h*.42)}}))}

/* ---------- the world object ---------- */
export const W={group:new THREE.Group(),lamps:[],flags:[],waters:[],anim:[],bigMap:null,detail:[],poi:{}};
const std=o=>new THREE.MeshStandardMaterial(o);
function wetPatch(m,k=1){m.onBeforeCompile=s=>{s.uniforms.uWet=shared.wet;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uWet;varying vec3 vWP;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
float pud=smoothstep(.5,.72,n2(vWP.xz*.16)*.65+n2(vWP.xz*.6)*.35)*uWet;roughnessFactor=mix(roughnessFactor,mix(.42,.04,pud),uWet*${k.toFixed(2)});diffuseColor.rgb*=mix(1.,.55,uWet*${k.toFixed(2)});diffuseColor.rgb*=.86+.28*n2(vWP.xz*.05);`)}}
function terrain(){
  const soil=tex(cv(512,512,(g,w,h)=>{g.fillStyle='#8f8f8f';g.fillRect(0,0,w,h);speckle(g,w,h,30000,['#b8b8b8','#666','#a2a2a2','#7a7a7a'],.45,3);blotch(g,w,h,22,'rgba(60,60,60,1)',.2,14,60);blotch(g,w,h,18,'rgba(200,200,200,1)',.16,14,60);for(let i=0;i<260;i++){g.fillStyle=`rgba(70,70,70,.5)`;g.beginPath();g.ellipse(R()*w,R()*h,rr(1,4),rr(1,3),0,0,7);g.fill()}}),{srgb:true});
  const m=mats.ground=std({map:soil,vertexColors:true,roughness:.96});
  m.onBeforeCompile=s=>{s.uniforms.uWet=shared.wet;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uWet;varying vec3 vWP;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <map_fragment>',`vec3 d1=texture2D(map,vWP.xz*.23).rgb,d2=texture2D(map,vWP.xz*.041+.3).rgb;float mac=n2(vWP.xz*.045)*.6+n2(vWP.xz*.17)*.4;diffuseColor.rgb*=1.85*(d1*.55+d2*.55)*(.8+.42*mac);`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
float pud=smoothstep(.56,.74,mac)*uWet;roughnessFactor=mix(roughnessFactor,.06,pud*.9);diffuseColor.rgb*=mix(1.,.6,uWet*.8);`)};
  const gr=new THREE.Color('#62763c'),gr2=new THREE.Color('#8b8a4a'),so=new THREE.Color('#a4684a'),so2=new THREE.Color('#bd8c69'),pv=new THREE.Color('#a69c8c'),rk=new THREE.Color('#7b7168'),c=new THREE.Color();
  if(D.LAND){gr.set('#cdb48a');gr2.set('#d9c49c');so.set('#c9a877');so2.set('#d8c7a6');pv.set('#cfc7b8');rk.set('#d6a56c')}
  const gn=new THREE.Color('#6d8a3c'),TL=8,TS=4000/TL;for(let a=0;a<TL;a++)for(let b=0;b<TL;b++){const x0=G0+a*TS,z0=G0+b*TS;let lo=1e9,hi=-1e9;for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){const y=H(x0+i*TS/20,z0+j*TS/20);lo=Math.min(lo,y);hi=Math.max(hi,y)}
    if(D.LAND&&hi<-6.4)continue;const inner=Math.abs(x0+TS/2)<1500&&Math.abs(z0+TS/2)<1500,st=D.LAND?(inner?(hi>12?5:10):25):inner&&hi-lo>9?4:inner?10:20,n=TS/st,p=[],k=[],nn=[],ix=[];
    for(let j=-1;j<=n+1;j++)for(let i=-1;i<=n+1;i++){const x=x0+clamp(i,0,n)*st,z=z0+clamp(j,0,n)*st,sk=i<0||j<0||i>n||j>n;p.push(x,H(x,z)-(sk?5:0),z);const e=3,dx=H(x-e,z)-H(x+e,z),dz=H(x,z-e)-H(x,z+e),l=Math.hypot(dx,2*e,dz);nn.push(dx/l,2*e/l,dz/l);
      const sl=Math.hypot(dx,dz)/(2*e),u=D.URBAN.at(x,z),f=fbm(x*.012,z*.012),mk=maskAt(x,z);c.copy(gr).lerp(gr2,ss(.3,.6,fbm(x*.03+9,z*.03)));c.lerp(so,ss(.42,.62,f)*.85+u*.28);if(u>.3)c.lerp(so2,(u-.3)*.8*noise(x*.05,z*.05)+.12);if(mk==M.PAVE||mk==M.BLD)c.lerp(pv,.7);if(D.LAND){const h=H(x,z);if(h<1.5)c.set('#e6d6b2').multiplyScalar(lerp(1,.5,ss(0,-6,h)));else if(h<3.5){const k=lush(x,z);if(k>0&&mk!=M.BLD)c.lerp(gn,k*.85)}else c.set('#d9a566').lerp(gr2,.25*noise(x*.02,z*.02))}else{if(mk==M.WATER)c.lerp(so,.7).multiplyScalar(.6);c.lerp(rk,ss(.5,1,sl))}k.push(c.r,c.g,c.b)}
    const q=n+3;for(let j=0;j<n+2;j++)for(let i=0;i<n+2;i++){const o=j*q+i;ix.push(o,o+q,o+1,o+1,o+q,o+q+1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(k,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);const me=new THREE.Mesh(g,m);me.receiveShadow=true;me.castShadow=hi-lo>20&&inner;W.group.add(me)}
}
function roadMeshes(){
  const off=(m,u)=>{m.polygonOffset=true;m.polygonOffsetFactor=-u;m.polygonOffsetUnits=-u*4;return m};
  const add=(g,m)=>{const me=new THREE.Mesh(g,m);me.receiveShadow=true;W.group.add(me);return me};
  const pav=tex(cv(256,256,(g,w,h)=>{g.fillStyle='#b3a894';g.fillRect(0,0,w,h);speckle(g,w,h,7000,['#d1c7b5','#8b8171','#a07a5c'],.4,2);g.strokeStyle='rgba(60,50,40,.45)';g.lineWidth=2;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke();g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,h);g.stroke()}}));pav.repeat.set(6,1);
  mats.pave=off(std({map:pav,roughness:.92}),1);wetPatch(mats.pave,.7);mats.street=off(std({map:asphalt(false),roughness:.93}),2);wetPatch(mats.street);mats.road=off(std({map:asphalt(true),roughness:.9}),3);wetPatch(mats.road);
  add(ribbon(streets,.06,1.4,2.4),mats.pave);add(ribbon(roads,.08,2.8,2.4,1),mats.pave);if(prom.length)add(ribbon(prom,.07,0,2.4),mats.pave);add(ribbon(streets,.11,0,6),mats.street);roads.forEach((r,i)=>add(ribbon([r],.15+i*.004,0,12,1),mats.road));
  // paved forecourts, draped on the ground
  const patch=(x0,z0,x1,z1,ro=0)=>{const n=Math.ceil((x1-x0)/4),m=Math.ceil((z1-z0)/4),p=[],u=[],ix=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){let x=lerp(x0,x1,i/n),z=lerp(z0,z1,j/m);if(ro){const a=i/n*6.2832,r=lerp(ro[2],ro[3],j/m);x=ro[0]+Math.cos(a)*r;z=ro[1]+Math.sin(a)*r}p.push(x,H(x,z)+.055,z);u.push(x/14.4,z/2.4);for(const a of[-1.9,0,1.9])for(const b of[-1.9,0,1.9])paint(x+a,z+b,M.PAVE)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const o=j*(n+1)+i;ro?ix.push(o,o+1,o+n+1,o+1,o+n+2,o+n+1):ix.push(o,o+n+1,o+1,o+1,o+n+1,o+n+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();add(g,mats.pave)};
  for(const q of D.CITY.patches||[])patch(...q);
  if(D.CITY.id=='ranchi'){patch(355,76,490,121);patch(452,-466,532,-404);patch(250,-240,330,-172);patch(118,700,226,748);patch(970,745,1060,872);patch(0,0,200,36,[-900,1020,74,128]);patch(0,0,96,24,[300,-545,12,30]);patch(-645,740,-618,810);patch(-94,-436,-74,-414);patch(-470,440,-430,520)}
  // junction discs hide the overlapping lane paint
  const b=new Batch(),seen={},zb=new Batch();for(const n in adj)if(adj[n].length>2&&!(D.CITY.noJunction||[]).includes(n)){const[x,z]=D.NODES[n],r=Math.max(...adj[n].map(e=>e.e.w))/2+2.5,y0=.27;if(bridgeY(x,z)>H(x,z)+.5)continue;const g=new THREE.CircleGeometry(r,28).rotateX(-Math.PI/2),P=g.attributes.position;for(let i=0;i<P.count;i++)P.setY(i,H(x+P.getX(i),z+P.getZ(i))+y0);const U=g.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,U.getX(i)*2,U.getY(i)*2);b.put(g,x,0,z,'#fff');for(const q of adj[n]){const e=q.e,s=q.d>0?r+.4:e.len-r-3.2,o0=e.w/2-1.1;if(e.len<r*2+12)continue;for(let o=-o0;o<=o0;o+=1.05){const a=along(e,s),c=along(e,s+2.8),P=(t,k)=>{const X=t.x-t.tz*k,Z=t.z+t.tx*k;return[X,H(X,Z)+.24,Z]};zb.quad(P(a,o-.26),P(a,o+.26),P(c,o+.26),P(c,o-.26),'#e6e2d6')}}}
  mats.junction=off(std({map:asphalt(true,true),vertexColors:true,roughness:.92}),4);wetPatch(mats.junction);const jm=b.mesh(mats.junction,false);W.group.add(jm);const zm=off(std({vertexColors:true,roughness:.8,side:THREE.DoubleSide}),5);W.group.add(zb.mesh(zm,false));
  if(D.LAND){deckMeshes();return}
  // bridge walls
  const w=new Batch();for(let i=0;i<bridge.length-1;i++){const p=bridge[i],q=bridge[i+1];for(const s of[-1,1]){const a=[p.x+s*8.4,p.z],c=[q.x+s*8.4,q.z],ya=p.y,yc=q.y,ga=H(...a)-1,gc=H(...c)-1,open=Math.abs(p.z-D.RAIL_Z)<13;
      if(ya-ga<1.35)continue;const lo=open?ya-1.2:ga,lo2=open?yc-1.2:gc;const A=[a[0],lo,a[1]],B=[c[0],lo2,c[1]],C=[c[0],yc+1,c[1]],Dd=[a[0],ya+1,a[1]];s>0?w.quad(B,A,Dd,C,'#cfc6b4'):w.quad(A,B,C,Dd,'#cfc6b4');const I=.35*s;const A2=[a[0]-I,ya,a[1]],B2=[c[0]-I,yc,c[1]],C2=[c[0]-I,yc+1,c[1]],D2=[a[0]-I,ya+1,a[1]];s>0?w.quad(A2,B2,C2,D2,'#e2b13a'):w.quad(B2,A2,D2,C2,'#e2b13a');w.quad(...(s>0?[D2,C2,C,Dd]:[C2,D2,Dd,C]),'#eee6d4');
      addBox((a[0]+c[0])/2,(a[1]+c[1])/2,.6,3.2,0,open?ya-1.2:ga,Math.max(ya,yc)+1)}}
    for(let i=0;i<bridge.length-1;i++){const p=bridge[i],q=bridge[i+1];if(Math.abs(p.z-D.RAIL_Z)<13)w.quad([p.x-8.4,p.y-1.2,p.z],[p.x+8.4,p.y-1.2,p.z],[q.x+8.4,q.y-1.2,q.z],[q.x-8.4,q.y-1.2,q.z],'#8d8576')}
  for(const z of[D.RAIL_Z-14,D.RAIL_Z+14]){const y=bridgeY(222,z);w.box(222,H(222,z)-1,z,17,y-H(222,z),1.6,0,'#bdb39f')}
  W.group.add(w.mesh(mats.plain));
  // railway
  const t=new Batch(),y=1.45;for(let x=-1590;x<1590;x+=60)t.box(x+30,y-.4,D.RAIL_Z,60,.45,11,0,'#8b7f72',{f:'fbt'});for(const z of[D.RAIL_Z-2.6,D.RAIL_Z+2.6]){for(let x=-1590;x<1590;x+=1.3)if(x>-600&&x<900)t.box(x,y,z,.26,.12,2.5,0,'#6d6358',{f:'lrt'});for(const o of[-.8,.8])for(let x=-1590;x<1590;x+=60)t.box(x+30,y+.1,z+o,60,.17,.09,0,'#a5a09a',{f:'fbt'})}
  for(let x=-1500;x<1500;x+=50){if(Math.abs(x-222)<16)continue;t.box(x,y,D.RAIL_Z-6.2,.25,7,.25,0,'#8d9296');t.box(x,y+6.6,D.RAIL_Z-3,.12,.12,6.4,0,'#8d9296')}t.box(0,y+6.2,D.RAIL_Z-2.6,3000,.05,.05,0,'#333');W.group.add(t.mesh(mats.plain,false))
}
// lamps, benches, a cycle lane and beach shades on the seafront walk
function seafront(B){for(const e of prom){let sea=1;{const a=along(e,e.len/2);sea=shore(a.x-a.tz*9,a.z+a.tx*9)<shore(a.x+a.tz*9,a.z-a.tx*9)?1:-1}
    const P=(a,o,dy)=>{const x=a.x-a.tz*o,z=a.z+a.tx*o;return[x,H(x,z)+dy,z]};for(let s=0;s<e.len-3;s+=3){const a={...along(e,s)},b={...along(e,s+3)},o0=-sea*4.6,o1=-sea*6.8,q=[P(a,o0,.1),P(b,o0,.1),P(b,o1,.1),P(a,o1,.1)];if(sea<0)q.reverse();B.quad(q[3],q[2],q[1],q[0],'#5d8f98');B.quad(q[0],q[1],q[2],q[3],'#5d8f98')}
    for(let s=8,k=0;s<e.len-8;s+=22,k++){const a=along(e,s),l=P(a,-sea*3.4,0);lampAt(B,l[0],l[2],l[1],5);addBox(l[0],l[2],.3,.3,0,l[1]-1,l[1]+5);const b=along(e,s+11),c=P(b,-sea*1.9,.08),ry=Math.atan2(b.tz,-b.tx)+(sea>0?Math.PI:0);B.box(c[0],c[1]+.42,c[2],2,.08,.55,ry,'#8a5a34');B.box(c[0],c[1],c[2],1.8,.42,.4,ry,'#e9e4da');addBox(c[0],c[2],2,.6,ry,c[1]-.5,c[1]+.5)}
    for(let s=20;s<e.len-20;s+=6.5){const a=along(e,s);if(Math.hypot(a.x+640,a.z+500)>130||R()<.18)continue;const u=P(a,sea*rr(6.5,12.5),0),h=2.3,cc=pick(['#f4f1ea','#f4f1ea','#2ec4b6','#e2571c']);B.put(CYL8,u[0],u[1]-.3,u[2],'#c9b48c',.05,h+.4,.05);B.put(CONE,u[0],u[1]+h-.15,u[2],cc,1.7,.75,1.7);const ry=Math.atan2(-a.tz*sea,a.tx*sea);for(const k of[-.7,.7]){const x=u[0]+a.tx*k,z=u[2]+a.tz*k;B.box(x,u[1]+.22,z,.62,.09,1.7,ry,'#f7f4ec')}}}}
function deckMeshes(){const w=new Batch();for(const{r,S}of spans){const hw=r.w/2+3;for(let i=0;i<S.length-1;i++){const p=S[i],q=S[i+1],P=(a,o,dy)=>[a.x-a.tz*o,a.y+dy,a.z+a.tx*o],low=p.y-H(p.x,p.z)<1.3&&q.y-H(q.x,q.z)<1.3;if(low)continue;for(const s of[-1,1]){const o=s*hw,A=P(p,o,-1.5),B=P(q,o,-1.5),C=P(q,o,.95),E=P(p,o,.95),A2=P(p,o-s*.3,0),B2=P(q,o-s*.3,0),C2=P(q,o-s*.3,.95),E2=P(p,o-s*.3,.95);if(s>0){w.quad(B,A,E,C,'#e9e4d8');w.quad(A2,B2,C2,E2,'#f4f1ea');w.quad(E2,C2,C,E,'#fff')}else{w.quad(A,B,C,E,'#e9e4d8');w.quad(B2,A2,E2,C2,'#f4f1ea');w.quad(C2,E2,E,C,'#fff')}const m=P(p,o,0),n=P(q,o,0);addBox((m[0]+n[0])/2,(m[2]+n[2])/2,.5,3.3,Math.atan2(q.x-p.x,q.z-p.z),Math.min(p.y,q.y)-1.4,Math.max(p.y,q.y)+.95)}w.quad(P(p,-hw,-1.5),P(p,hw,-1.5),P(q,hw,-1.5),P(q,-hw,-1.5),'#bdb6a8');w.quad(P(p,hw,-1.5),P(p,-hw,-1.5),P(q,-hw,-1.5),P(q,hw,-1.5),'#bdb6a8');if(i%12==6&&p.y-H(p.x,p.z)>3){const g=H(p.x,p.z);for(const o of[-hw*.55,hw*.55]){const c=P(p,o,0);w.put(CYL,c[0],g-1,c[2],'#d5cfc2',1.1,p.y-g-.4,1.1);addBox(c[0],c[2],2,2,0,g-1,p.y-1.4)}}}}const m=w.mesh(mats.plain);if(m)W.group.add(m)}
/* ---------- ordinary buildings ---------- */
const WALL=D.LAND?['#f6f1e6','#efe6d2','#e8dcc2','#f4eee0','#e3d6bd','#dfe6e8','#f1e9da','#d9cdb6','#ece9e2','#cfdadd','#f7f4ec','#e6d3b8']:['#efdcbd','#e2bfa8','#d9e0cc','#f3eee2','#cfdbe0','#ead0a0','#dcae94','#dad0df','#efe3b8','#d2ddd2','#ece4d6','#cf9f84','#c2d2cf','#ecd8d8','#f4f1ea','#e9e4d8'];
const CH=200,chunks=new Map();const chunk=(x,z)=>{const k=Math.floor(x/CH)+','+Math.floor(z/CH);let c=chunks.get(k);if(!c)chunks.set(k,c={x:(Math.floor(x/CH)+.5)*CH,z:(Math.floor(z/CH)+.5)*CH,b:{}});return c};
const cb=(c,n)=>c.b[n]??=new Batch();
export const footprints=[];
function fits(x,z,w,d,ry,pad){const C=Math.cos(ry),S=Math.sin(ry);for(let a=-w/2-pad;a<=w/2+pad+.01;a+=Math.min(2,(w+2*pad)/3))for(let b=-d/2-pad;b<=d/2+pad+.01;b+=Math.min(2,(d+2*pad)/3))if(maskAt(x+a*C+b*S,z-a*S+b*C))return false;return true}
function stamp(x,z,w,d,ry,v){const C=Math.cos(ry),S=Math.sin(ry);for(let a=-w/2;a<=w/2;a+=1)for(let b=-d/2;b<=d/2;b+=1)paint(x+a*C+b*S,z-a*S+b*C,v,1)}
function building(x,z,w,d,ry,kind,main){
  const c=chunk(x,z),C=Math.cos(ry),S=Math.sin(ry),L=(a,b)=>[x+a*C+b*S,z-a*S+b*C];stamp(x,z,w,d,ry,M.BLD);
  let lo=1e9;for(const a of[-1,1])for(const b of[-1,1])lo=Math.min(lo,H(...L(a*w/2,b*d/2)));const y=Math.max(lo,H(...L(0,d/2))-.4);
  if(kind=='hut'){const h=2.6,wc=pick(['#c98a5a','#b56a42','#d8b48a','#e8ddc8']);cb(c,'hut').box(x,y-1,z,w,h+1,d,ry,'#fff',{k:1/6.4,f:'fb'});cb(c,'plain').box(x,y-1,z,w,h+1,d,ry,wc,{f:'lr'});
    const r=1.9,q=L,A=(a,yy,b)=>{const[p,s]=q(a,b);return[p,yy,s]},o=.7;const til=cb(c,'tile');for(const s of[1,-1]){const e=[A(-s*(w/2+o),y+h-.35,s*(d/2+o)),A(s*(w/2+o),y+h-.35,s*(d/2+o)),A(s*(w/2+o),y+h+r,0),A(-s*(w/2+o),y+h+r,0)];til.quad(...e,pick(['#fff','#e8d8c8']),[0,0,w/2.4,0,w/2.4,d/4,0,d/4])}
    for(const s of[1,-1]){const a=A(s*w/2,y+h,-d/2),b=A(s*w/2,y+h,d/2),t=A(s*w/2,y+h+r*.92,0);cb(c,'plain').quad(...(s>0?[b,a,t,t]:[a,b,t,t]),wc)}
    cb(c,'plain').box(...[L(0,d/2+.03)[0],y,L(0,d/2+.03)[1]],1,1.9,.1,ry,'#4a2f1c');addBox(x,z,w,d,ry,y-2,y+h+1.5);footprints.push([x,z,w,d,ry]);return}
  const fl=kind=='glass'?rr(5,9)|0:kind=='apt'?rr(5,9)|0:kind=='com'?rr(3,6.9)|0:kind=='quarter'?2:rr(2,4.6)|0,g=main&&kind!='quarter'&&kind!='apt'?3.8:0,h=g+fl*3.2,wall=kind=='glass'?'#fff':kind=='quarter'?pick(['#efd9a0','#eccb8e','#e7dcc2']):pick(WALL),ou=(R()*4|0)/4,ov=(R()*4|0)/4,fm=kind=='glass'?'glass':kind=='apt'?'apt':kind=='com'?'com':'house';
  const P=cb(c,'plain'),dt=cb(c,'detail');
  // snap width to whole bays so windows never get cut
  const bays=Math.max(2,Math.round(w/3.2)),W2=w,ku=1/FT;
  const fb=cb(c,fm),box=(yy,hh)=>{const o={k:ku,ou,ov};const n=bays*3.2/W2;const hw=W2/2,hd=d/2,p=(a,b,cc)=>{const[q,s]=L(a,cc);return[q,yy+b,s]};const db=Math.max(2,Math.round(d/3.2))*3.2;const uv=(a,b)=>[ou,ov,ou+a*ku,ov,ou+a*ku,ov+b*ku,ou,ov+b*ku];
    const c0=fb.c.length;fb.quad(p(-hw,0,hd),p(hw,0,hd),p(hw,hh,hd),p(-hw,hh,hd),wall,uv(bays*3.2,hh));fb.quad(p(hw,0,-hd),p(-hw,0,-hd),p(-hw,hh,-hd),p(hw,hh,-hd),wall,uv(bays*3.2,hh));fb.quad(p(-hw,0,-hd),p(-hw,0,hd),p(-hw,hh,hd),p(-hw,hh,-hd),wall,uv(db,hh));fb.quad(p(hw,0,hd),p(hw,0,-hd),p(hw,hh,-hd),p(hw,hh,hd),wall,uv(db,hh));for(let i=c0;i<fb.c.length;i+=12)for(let k=0;k<6;k++)fb.c[i+k]*=g?.86:.7};
  P.box(x,y-3,z,w+.3,3.25,d+.3,ry,'#8f8576',{f:'fblr'});
  if(g){cb(c,'shop').box(x,y,z,w,g,d,ry,'#fff',{k:1/12.8,ou,f:'f'});P.box(x,y,z,w,g,d,ry,wall,{f:'blr'});
    let a=-w/2+.2;while(a<w/2-2.5){const sw=Math.min(w/2-a-.2,rr(3.6,6.6));if(sw<2.4)break;const i=R()*SHOPS.length|0,u=(i%3)*682/2048,v=1-((i/3|0)+1)*128/1024,[sx,sz]=L(a+sw/2,d/2+.22);P.box(sx,g+y-.75,sz,sw-.1,1.05,.3,ry,'#3a3530',{f:'lrtu'});const p=(q,yy)=>{const[m,n]=L(a+q,d/2+.38);return[m,yy,n]};cb(c,'sign').quad(p(.05,y+g-.75),p(sw-.05,y+g-.75),p(sw-.05,y+g+.3),p(.05,y+g+.3),'#fff',[u+.002,v+.004,u+.331,v+.004,u+.331,v+.121,u+.002,v+.121]);
      if(R()<.45){const cc=pick(['#c8321f','#1f6d8a','#e6a51f','#2f7a45','#f0ead8']);const A=(q,yy,b)=>{const[m,n]=L(a+q,d/2+b);return[m,yy,n]};dt.quad(A(.1,y+g-1.3,1.7),A(sw-.1,y+g-1.3,1.7),A(sw-.1,y+g-.8,.1),A(.1,y+g-.8,.1),cc);dt.quad(A(sw-.1,y+g-1.32,1.7),A(.1,y+g-1.32,1.7),A(.1,y+g-.82,.1),A(sw-.1,y+g-.82,.1),cc)}a+=sw+.1}}
  box(y+g,h-g);const top=y+h;
  if(kind=='quarter'){const til=cb(c,'tile'),A=(a,yy,b)=>{const[p,s]=L(a,b);return[p,yy,s]};for(const s of[1,-1])til.quad(A(-s*(w/2+.6),top-.2,s*(d/2+.6)),A(s*(w/2+.6),top-.2,s*(d/2+.6)),A(s*(w/2+.6),top+2.2,0),A(-s*(w/2+.6),top+2.2,0),'#ddd',[0,0,w/2.4,0,w/2.4,d/4,0,d/4]);for(const s of[1,-1]){const a=A(s*w/2,top,-d/2),b=A(s*w/2,top,d/2),t=A(s*w/2,top+2,0);P.quad(...(s>0?[b,a,t,t]:[a,b,t,t]),wall)}}
  else{P.box(x,top-.05,z,w,.1,d,ry,pick(['#a59a8a','#b3a793','#8f8a82','#b8785a']),{f:'t'});const pc='#e8e0d0';for(const s of[-1,1]){let[a,b]=L(0,s*(d/2-.1));P.box(a,top-.15,b,w+.3,1.05,.28,ry,s>0?wall:pc);[a,b]=L(s*(w/2-.1),0);P.box(a,top-.15,b,.28,1.05,d,ry,pc)}
    if(R()<.75){const[a,b]=L(rr(-.25,.25)*w,-d*.24);P.box(a,top,b,3,2.6,2.8,ry,wall)}const nt=1+(R()*2.4|0);for(let i=0;i<nt;i++){const[a,b]=L(rr(-.36,.36)*w,rr(-.3,.3)*d);dt.put(CYL8,a,top,b,pick(D.LAND?['#f2f2ee','#e6e2d8','#d8dcdc']:['#17181a','#17181a','#f2f2ee','#2b5d9a']),.62,1.35,.62)}
    if(R()<.3){const[a,b]=L(rr(-.3,.3)*w,d*.2);dt.box(a,top+.6,b,2,.08,1.2,ry,'#1d2c4a');}
    if(main&&R()<(D.LAND?.1:.42)){const hw=Math.min(w-.6,rr(6,10)),hh=hw*.36,i=R()*SHOPS.length|0,u=(i%3)*682/2048,v=1-((i/3|0)+1)*128/1024,q=(a,yy)=>{const[m,n]=L(a,d/2-.7);return[m,yy,n]},bb=L(0,d/2-.86);P.box(bb[0],top+1.5,bb[1],hw+.3,hh+.3,.2,ry,'#3b3a38');for(const s of[-.38,0,.38]){const[a,b]=L(hw*s,d/2-1);P.box(a,top,b,.14,1.7,.14,ry,'#55524e')}cb(c,'sign').quad(q(-hw/2,top+1.65),q(hw/2,top+1.65),q(hw/2,top+1.65+hh),q(-hw/2,top+1.65+hh),'#fff',[u+.002,v+.004,u+.331,v+.004,u+.331,v+.121,u+.002,v+.121])}
    if(R()<.12){const[a,b]=L(w*.3,-d*.3);dt.put(CYL8,a,top,b,'#999',.05,6,.05);const cc=pick(['#e2571c','#fff','#c3161f']);dt.box(a,top+5,b,1.6,.9,.04,ry,cc,{f:'fb'})}}
  if(kind=='house'||kind=='apt')for(let f=0;f<fl;f++)for(let b=0;b<bays;b++){const bw=w/bays,off=-w/2+(b+.5)*bw,yy=y+g+f*3.2;if(kind=='apt'?(Math.floor(ou*4)+b)%2==0:R()<.2){if(f||g){const[a,e]=L(off,d/2+.62);P.box(a,yy-.1,e,bw*.92,.16,1.25,ry,'#ded6c6',{f:'flrtu'});dt.box(L(off,d/2+1.2)[0],yy+.06,L(off,d/2+1.2)[1],bw*.92,.95,.07,ry,kind=='apt'?wall:'#5b6a72',{f:'fbt'});
        if(R()<.35){const cc=pick(['#d8432f','#f0c23c','#3f78b5','#eee','#d56fa0','#2f7a45']);dt.box(L(off+rr(-.5,.5),d/2+1.27)[0],yy+.25,L(off,d/2+1.27)[1],.8,.8,.03,ry,cc,{f:'fb'})}}}}
  addBox(x,z,w,d,ry,y-4,top+.02);footprints.push([x,z,w,d,ry])}
// a downtown tower: podium with shops, a glass or stone shaft in one or two steps, and a crown
function tower(x,z,w,d,ry,main,big){const c=chunk(x,z),C=Math.cos(ry),S=Math.sin(ry),L=(a,b)=>[x+a*C+b*S,z-a*S+b*C];stamp(x,z,w,d,ry,M.BLD);const y=H(...L(0,0))-.1,P=cb(c,'plain'),k=R(),fm=k<.58?'glass':k<.8?'com':'apt',col=fm=='glass'?pick(['#fff','#cfe6ee','#e9dcc0','#bcd6d2']):pick(WALL),h=(big?rr(16,34):rr(10,20)|0)*3.2,ph=main?6.4:3.2,o={k:1/FT,f:'fblr',ou:(R()*4|0)/4};
  P.box(x,y-2,z,w+.4,2.2,d+.4,ry,'#b9b0a0',{f:'fblr'});if(main)cb(c,'shop').box(x,y,z,w,3.8,d,ry,'#fff',{k:1/12.8,f:'fblr'});P.box(x,y+(main?3.8:0),z,w+.6,ph-(main?3.8:0),d+.6,ry,'#efe9dc',{f:'fblrtu'});
  if(main){const i=R()*SHOPS.length|0,u=(i%3)*682/2048,v=1-((i/3|0)+1)*128/1024,sw=Math.min(w*.7,9),q=(a,yy)=>{const[m,n]=L(a,d/2+.36);return[m,yy,n]};cb(c,'sign').quad(q(-sw/2,y+4.4),q(sw/2,y+4.4),q(sw/2,y+4.4+sw*.187),q(-sw/2,y+4.4+sw*.187),'#fff',[u+.002,v+.004,u+.331,v+.004,u+.331,v+.121,u+.002,v+.121])}
  const st=R()<.45,h1=st?h*rr(.6,.8):h,w2=w*.94,d2=d*.94;cb(c,fm).box(x,y+ph,z,w2,h1,d2,ry,col,o);P.box(x,y+ph+h1,z,w2+.3,.9,d2+.3,ry,'#e9e4da',{f:'fblrt'});let top=y+ph+h1+.9;if(st){cb(c,fm).box(x,top,z,w2*.72,h-h1,d2*.72,ry,col,o);top+=h-h1;P.box(x,top,z,w2*.74,.8,d2*.74,ry,'#e9e4da',{f:'fblrt'});top+=.8}
  if(fm!='glass'||R()<.4)for(const s of[-1,1]){const[a,b]=L(s*(w2/2+.12),0);P.box(a,y+ph,b,.5,h1+1.4,1.6,ry,'#dcd6ca')}const cr=R();if(cr<.35)P.put(CYL8,x,top,z,'#c9ced2',.22,rr(8,16),.12);else if(cr<.6)P.box(x,top,z,w2*.4,4,d2*.4,ry,'#d6d0c4');else if(cr<.7)P.put(CYL,x,top,z,'#e9e4da',w2*.34,1,w2*.34);
  addBox(x,z,w+.4,d+.4,ry,y-3,y+ph);addBox(x,z,w2,d2,ry,y,y+ph+h1+.9);if(st)addBox(x,z,w2*.72,d2*.72,ry,y,top);footprints.push([x,z,w,d,ry])}
function city(){
  const all=[...roads.map(r=>({r,main:true})),...streets.map(r=>({r,main:false}))];
  for(const{r,main}of all)for(const sd of[-1,1]){let s=main?8:5;while(s<r.len-6){const p=along(r,s),u=D.URBAN.at(p.x,p.z);
      if(u<.18){if(!D.LAND&&R()<.055){const w=rr(6,9),d=rr(4.6,6),b=r.w/2+rr(7,16),x=p.x-p.tz*sd*(b+d/2),z=p.z+p.tx*sd*(b+d/2),ry=Math.atan2(p.tz*sd,-p.tx*sd);if(fits(x,z,w,d,ry,1.5)&&slope(x,z)<.25)building(x,z,w,d,ry,'hut')}s+=9;continue}
      if(R()>.62+u*.5){s+=8;continue}
      if(D.LAND){const ty=D.URBAN.style(p.x,p.z),big=ty=='tower',tw=big?R()<(main?.72:.34):ty=='mid'?R()<(main?.36:.1):false,w=tw?(rr(5,8)|0)*3.2:ty=='villa'?(rr(3,5)|0)*3.2:(rr(3,7)|0)*3.2,d=tw?rr(16,24):ty=='villa'?rr(9,12):rr(11,17),b=r.w/2+(main?5:2.4)+(ty=='villa'?rr(2,5):rr(0,2)),c=along(r,s+w/2),x=c.x-c.tz*sd*(b+d/2),z=c.z+c.tx*sd*(b+d/2),ry=Math.atan2(c.tz*sd,-c.tx*sd);
        if(s+w<r.len-3&&fits(x,z,w,d,ry,.8)){tw?tower(x,z,w,d,ry,main,big):building(x,z,w,d,ry,ty=='villa'?'house':R()<.55?'apt':main?'com':'house',main&&ty!='villa');s+=w+rr(3,main?12:8)}else s+=4;continue}
      const q=(p.x<-250&&p.z>480)?'quarter':main?(R()<.05*u?'glass':R()<.66?'com':R()<.16?'apt':'house'):R()<.16*u?'apt':'house';
      const bays=q=='glass'||q=='apt'?rr(4,7)|0:q=='com'?rr(2,6)|0:rr(2,4.5)|0,w=bays*3.2,d=q=='house'?rr(8,12):q=='quarter'?8:rr(10,16),b=r.w/2+(main?3.2:1.8)+(q=='quarter'?4:rr(0,1.4)),c=along(r,s+w/2),x=c.x-c.tz*sd*(b+d/2),z=c.z+c.tx*sd*(b+d/2),ry=Math.atan2(c.tz*sd,-c.tx*sd);
      if(s+w<r.len-2&&fits(x,z,w,d,ry,.4)&&slope(x,z)<.35){building(x,z,w,d,ry,q,main);s+=w+rr(.3,3.2)}else s+=3.5}}
  // back plots
  for(let i=0;i<2600;i++){const a=pick(D.URBAN),x=a[0]+rr(-1,1)*a[2],z=a[1]+rr(-1,1)*a[2];if(D.URBAN.at(x,z)<.3+R()*.3)continue;const w=(rr(2,4)|0)*3.2,d=rr(7,10),ry=(R()*4|0)*Math.PI/2+noise(x*.01,z*.01)*.5;if(fits(x,z,w,d,ry,1.6)&&slope(x,z)<.3)building(x,z,w,d,ry,'house')}
}
function flushChunks(){for(const c of chunks.values())for(const n in c.b){const m=c.b[n].mesh(mats[n],n!='sign');if(!m)continue;m.geometry.computeBoundingSphere();W.group.add(m);if(n=='detail'||n=='sign')W.detail.push({m,x:c.x,z:c.z,d:n=='sign'?.62:.48})}chunks.clear()}

/* ---------- landmarks ---------- */
const wave=(w,h,map,sx=18)=>{const g=new THREE.PlaneGeometry(w,h,sx,8);g.translate(w/2,0,0);const m=std({map,side:THREE.DoubleSide,roughness:.8});m.onBeforeCompile=s=>{s.uniforms.uT=shared.time;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;float k=position.x/${w.toFixed(1)};transformed.z+=sin(k*9.-uT*4.2)*k*${(w*.075).toFixed(2)}+sin(k*5.+position.y*.2-uT*2.6)*k*${(w*.05).toFixed(2)};transformed.y-=k*k*${(h*.05).toFixed(2)};`)};const me=new THREE.Mesh(g,m);me.castShadow=true;me.customDepthMaterial=undefined;return me};
function tricolour(){return tex(cv(600,400,(g)=>{['#ff9933','#ffffff','#138808'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*400/3,600,134)});g.translate(300,200);g.strokeStyle=g.fillStyle='#000080';g.lineWidth=6;g.beginPath();g.arc(0,0,54,0,7);g.stroke();g.beginPath();g.arc(0,0,9,0,7);g.fill();g.lineWidth=2.4;for(let i=0;i<24;i++){g.rotate(Math.PI/12);g.beginPath();g.moveTo(0,0);g.lineTo(0,54);g.stroke()}}),{rep:false})}
// curved north-Indian spire
function shikhara(b,x,y,z,w,h,col,ry=0,trim='#d9a441'){const N=16;for(let i=0;i<N;i++){const t=i/N,k=Math.pow(1-Math.pow(t,1.9)*.74,1),s=w*k,hh=h/N;b.box(x,y+i*hh,z,s,hh*.82,s,ry,col,{});b.box(x,y+i*hh+hh*.78,z,s*1.05,hh*.24,s*1.05,ry,i%4==3?trim:col);b.box(x,y+i*hh,z,s*1.1,hh*.7,s*.42,ry,col);b.box(x,y+i*hh,z,s*.42,hh*.7,s*1.1,ry,col)}
  b.put(SPH,x,y+h+w*.04,z,trim,w*.2,w*.09,w*.2);b.put(SPH,x,y+h+w*.17,z,'#e8b23a',w*.09);b.put(CONE,x,y+h+w*.22,z,'#e8b23a',w*.04,w*.22,w*.04)}
function pillars(b,x,z,y,w,d,h,nx,nz,col,ry=0,r=.28){const C=Math.cos(ry),S=Math.sin(ry);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){if(i&&j&&i<nx-1&&j<nz-1)continue;const a=(i/(nx-1)-.5)*w,c=(j/(nz-1)-.5)*d;b.put(CYL8,x+a*C+c*S,y,z-a*S+c*C,col,r,h,r)}}
const lampAt=(b,x,z,y,h=8,arm=0,ry=0)=>{b.put(CYL8,x,y,z,'#6c7276',.09,h,.09);const ax=x+Math.sin(ry)*arm,az=z+Math.cos(ry)*arm;if(arm)b.box((x+ax)/2,y+h-.1,(z+az)/2,.1,.1,arm,ry,'#6c7276');b.box(ax,y+h-.16,az,.34,.14,.7,ry,'#d8d8d8');W.lamps.push([ax,y+h-.25,az,H(ax,az)])};
function person(b,o,x,y,z,s,col,ry){b.put(statueGeo(o),x,y,z,col,s,s,s,ry)}
function landmarks(){
  const B=new Batch(),G=new Batch(),add=(m)=>{if(m)W.group.add(m)};
  W.fallMats=[];W.mist=[];
  if(D.LANDMARKS){const glassBox=(x,y,z,w,h,d,ry=0)=>cbx('glass',x,y,z,w,h,d,ry);W.summit=W.bell=[DUNE.x,H(DUNE.x,DUNE.z),DUNE.z];
    D.LANDMARKS.build({THREE,B,G,Batch,W,H,D,mats,std,tex,cv,addBox,lampAt,person,board,pillars,wave,glassBox,CYL,CYL8,CONE,CONE4,SPH,TOR,clamp,lerp,ss,rng,rr,pick,toCreasedNormals,mergeGeometries,speckle,blotch,normalFrom});for(const[a,b]of D.CITY.stalls||[])stall(B,a,H(a,b)+.05,b,R()*6.28);add(B.mesh(mats.plain));add(G.mesh(mats.shiny));return}
  {// Pahari Mandir
    const h=D.HILLS[0],y=H(h.x,h.z),x=h.x,z=h.z;W.poi.pahari=[x,y,z];
    B.box(x,y-3,z,44,3.3,40,0,'#d8c6b0');addBox(x,z,44,40,0,y-3,y+.3);const Y=y+.3;for(const s of[-1,1]){B.box(x,Y,z+s*19.6,44,1,.4,0,'#f2e7d8');B.box(x-21.6,Y,z+s*12,.4,1,16,0,'#f2e7d8');B.box(x+21.6,Y,z+s*12,.4,1,16,0,'#f2e7d8');addBox(x,z+s*19.6,44,.4,0,Y,Y+1);addBox(x+21.6,z+s*12,.4,16,0,Y,Y+1)}addBox(x-21.6,z,.4,40,0,Y,Y+1);
    B.box(x-7,Y,z,13,5.2,13,0,'#fbf3e8');B.box(x-7,Y+5.2,z,14.4,.6,14.4,0,'#e07b3a');shikhara(B,x-7,Y+5.8,z,10.5,17,'#fdf6ec',0,'#e8913c');addBox(x-7,z,13,13,0,Y,Y+24);
    B.box(x+5,Y+4.6,z,11.5,.6,12,0,'#fbf3e8');B.box(x+5,Y+5.2,z,12.4,.35,12.8,0,'#e07b3a');pillars(B,x+5,z,Y,10.4,10.8,4.6,4,4,'#f7dcc0',0,.3);B.put(SPH,x+5,Y+5.5,z,'#fdf6ec',3.2,2.6,3.2);B.put(CONE,x+5,Y+8,z,'#e8b23a',.3,1.4,.3);
    B.box(x-.45,Y,z,.2,3.4,3,0,'#7a3b1c');for(const s of[-1,1])person(B,'sit',x+13,Y+1.1,z+s*7,1,'#e6dfd2',Math.PI/2),B.box(x+13,Y,z+s*7,1.3,1.1,1.3,0,'#cbb9a0');
    W.bell=[x+9.5,Y,z];B.box(x+9.5,Y+3.9,z,.1,.8,.1,0,'#7a5a20');G.put(CONE,x+9.5,Y+3,z,'#d9a02c',.55,1.1,.55);G.put(SPH,x+9.5,Y+3.05,z,'#b98220',.16);
    B.put(CYL,x-14,Y,z-13,'#e9ecee',.75,89,.42);B.put(CYL,x-14,Y,z-13,'#b9ada0',2.6,1.2,2.6);B.put(SPH,x-14,Y+89.4,z-13,'#e8b23a',.7);addBox(x-14,z-13,2.4,2.4,0,Y,Y+20);const f=wave(30,20,tricolour(),26);f.position.set(x-14+.6,Y+78,z-13);f.rotation.y=1.02;W.group.add(f);W.flags.push(f);
    // stairs from the east gate
    const x1=h.x+118,x0=h.x+22;for(let a=x1;a>x0;a-=1.05){const yy=Math.max(H(a,z),H(a-.5,z))+.12;B.box(a,yy-1.4,z,1.12,1.4,5.4,0,((x1-a)/1.05|0)%2?'#cdb79c':'#e4d3bb',{f:'rflbt'})}
    for(let a=x1;a>x0;a-=4)for(const s of[-1,1]){const yy=H(a,z);B.box(a,yy-1,z+s*2.9,.24,2.1,.24,0,'#d9822e');const y2=H(a-4,z);B.quad([a,yy+.85,z+s*2.9],[a-4,y2+.85,z+s*2.9],[a-4,y2+1.05,z+s*2.9],[a,yy+1.05,z+s*2.9],'#d9822e');B.quad([a-4,y2+.85,z+s*2.9],[a,yy+.85,z+s*2.9],[a,yy+1.05,z+s*2.9],[a-4,y2+1.05,z+s*2.9],'#d9822e')}
    const gx=x1+3,gy=H(gx,z);for(const s of[-1,1]){B.box(gx,gy-1,z+s*4.6,1.8,7.5,1.8,0,'#f4a24a');addBox(gx,z+s*4.6,1.8,1.8,0,gy-1,gy+7);B.box(gx,gy+6.5,z+s*4.6,2.2,.5,2.2,0,'#fff2dd');B.put(CONE,gx,gy+7,z+s*4.6,'#e8b23a',.7,1.6,.7)}B.box(gx,gy+5,z,1.4,1.7,8,0,'#fff2dd');board(gx+.75,gy+5.85,z,Math.PI/2,7,1.3,'पहाड़ी मंदिर','#a3202c','#fff2dd')}
  {// Ranchi Lake: ghats and the statue island
    const l=D.LAKES[0],y=l.y+.95;for(let a=0;a<Math.PI*2;a+=.045){const c=Math.cos(a),s=Math.sin(a),k=1/Math.pow(Math.pow(Math.abs(c),4)+Math.pow(Math.abs(s),4),.25),x=l.x+c*k*(l.rx+.6),z=l.z+s*k*(l.rz+.6);B.box(x,y-3,z,6.4,3.35,2.6,Math.PI/2-a,'#c9b79c');if((a/.045|0)%2)B.box(l.x+c*k*(l.rx+1.6),y,l.z+s*k*(l.rz+1.6),.2,1.2,.2,0,'#e8e0d0')}
    B.put(CYL,l.x,l.y-6,l.z,'#cdb99c',15,7.1,15);B.put(CYL,l.x,l.y+1.1,l.z,'#7c9a4c',13.6,.12,13.6);addBox(l.x,l.z,24,24,0,l.y-6,l.y+1.2);B.box(l.x,l.y+1.1,l.z,6,3.4,6,0,'#e9e2d4');B.box(l.x,l.y+4.5,l.z,5,.5,5,0,'#b5573a');addBox(l.x,l.z,6,6,0,l.y,l.y+4.6);person(B,'monk',l.x,l.y+5,l.z,5.8,'#c08a4a',Math.PI);for(let i=0;i<8;i++){const a=i/8*6.283;lampAt(B,l.x+Math.cos(a)*12,l.z+Math.sin(a)*12,l.y+1.1,4)}}
  {// Albert Ekka Chowk
    const x=200,z=-330,y=H(x,z);B.put(CYL,x,y-.6,z,'#e4ddcf',7,1.2,7);B.put(CYL,x,y+.55,z,'#5f8a3c',6.4,.12,6.4);B.put(CYL,x,y+.6,z,'#7a2f22',3,.9,3);B.box(x,y+1.4,z,2.5,3.2,2.5,0,'#efe8da');B.box(x,y+4.5,z,2.9,.35,2.9,0,'#7a2f22');person(B,'soldier',x,y+4.85,z,2.3,'#a9803f',Math.PI);addBox(x,z,9.6,9.6,0,y-1,y+.6);addBox(x,z,9.6,9.6,Math.PI/4,y-1,y+.6);addBox(x,z,3,3,0,y,y+8);for(let i=0;i<20;i++){const a=i/20*6.283;B.put(CYL8,x+Math.cos(a)*6.7,y+.6,z+Math.sin(a)*6.7,i%2?'#111':'#f2c02c',.09,.8,.09)}for(let i=0;i<4;i++){const a=i/4*6.283+.78;lampAt(B,x+Math.cos(a)*5.4,z+Math.sin(a)*5.4,y+.6,9)}}
  {// GEL Church
    const x=292,z=-205,y=H(x,z)-.2,w='#f2e2c4',t='#c9a878';B.box(x+6,y-2,z,32,11,14,0,w);addBox(x+6,z,32,14,0,y-2,y+11);for(const s of[1,-1])mats&&B.quad([x+6-s*16,y+9,z+s*7.6],[x+6+s*16,y+9,z+s*7.6],[x+6+s*16,y+16,z],[x+6-s*16,y+16,z],'#8e4a35');B.quad([x+22,y+9,z+7],[x+22,y+9,z-7],[x+22,y+15.6,z],[x+22,y+15.6,z],w);
    B.box(x-13,y-2,z,8,22,8,0,w);addBox(x-13,z,8,8,0,y-2,y+30);for(const h of[8,14,20])B.box(x-13,y+h,z,8.7,.5,8.7,0,t);for(const a of[-1,1])for(const b of[-1,1]){B.box(x-13+a*3.8,y+20,z+b*3.8,1.3,3,1.3,0,w);B.put(CONE4,x-13+a*3.8,y+23,z+b*3.8,t,1,2.6,1)}B.put(CONE4,x-13,y+20.4,z,'#8e4a35',4.6,16,4.6);B.box(x-13,y+36,z,.18,2.4,.18,0,'#eee');B.box(x-13,y+37.3,z,.18,.18,1.3,0,'#eee');
    const win=(X,Y,Z,ry,s=1)=>{G.box(X,Y,Z,1.3*s,2.6*s,.12,ry,'#3a5f8a',{f:'fb'});B.put(CYL8,X,Y+2.6*s,Z,'#3a5f8a',.65*s,.12,.65*s,ry,Math.PI/2)};for(let i=0;i<7;i++)for(const s of[-1,1]){win(x-6+i*4.2,y+3,z+s*7.06,0);B.box(x-8.1+i*4.2,y-1,z+s*7.4,.7,8.6,1,0,t)}win(x-17.05,y+9,z,Math.PI/2,1.3);win(x-17.05,y+15,z,Math.PI/2);B.box(x-17.1,y,z,.2,4.4,2.6,0,'#5b351d');W.clock=1;B.put(CYL,x-17.0,y+18.7,z,'#fff',1.2,.2,1.2,0,0,Math.PI/2);
    for(const s of[-1,1]){B.box(x-22,y-1,z+s*14,.4,2.4,20,0,'#e6d6b8');addBox(x-22,z+s*14,.4,20,0,y-1,y+1.4)}}
  {// Ranchi Junction
    const x=420,z=126,y=H(x,z-14);B.box(x,y-3,z,84,12,17,0,'#f1dfc0');addBox(x,z,84,17,0,y-3,y+9);B.box(x,y+8.6,z,87,.9,20,0,'#a8472e');B.box(x,y-3,z-3,22,17,22,0,'#f7ead2');addBox(x,z-3,22,22,0,y-3,y+14);B.box(x,y+14,z-3,24,.9,24,0,'#a8472e');B.put(SPH,x,y+14.6,z-3,'#f7ead2',7,6,7);B.put(CONE,x,y+20,z-3,'#e8b23a',.5,3,.5);for(const s of[-1,1]){B.box(x+s*38,y-3,z-1,9,16,19,0,'#f7ead2');B.put(CONE4,x+s*38,y+13,z-1,'#a8472e',8.6,5,8.6)}
    for(let i=-6;i<=6;i++){if(Math.abs(i)<2)continue;G.box(x+i*5.4,y+.6,z-8.56,3,4.6,.1,0,'#28404e',{f:'fb'});B.put(CYL,x+i*5.4,y+5.2,z-8.54,'#28404e',1.5,.1,1.5,0,Math.PI/2)}for(const k of[-6,0,6])G.box(x+k,y,z-14.06,4,5,.1,0,'#1d2c36',{f:'fb'});B.box(x,y+5.6,z-18,30,.5,9,0,'#e9d3ac');pillars(B,x,z-18,y,28,7,5.6,6,2,'#fff3dc',0,.3);board(x,y+10.6,z-14.2,Math.PI,18,2.3,'राँची जंक्शन  RANCHI JUNCTION','#f2c21c','#111');
    B.box(x,-1,170,240,3.4,16,0,'#c4b8a4');addBox(x,170,240,16,0,-2,2.4);B.box(x,2.4,177.4,240,.02,.7,0,'#f2c21c');B.box(x,6.6,169,200,.35,12,0,'#4f7f97');for(let i=-9;i<=9;i++)B.box(x+i*10.5,2.4,169,.35,4.3,.35,0,'#d8d2c4');B.box(x,-1,212,240,3.4,10,0,'#c4b8a4');addBox(x,212,240,10,0,-2,2.4);for(let i=-3;i<=3;i++)board(x+i*30,4.9,174.6,0,5,1.1,'राँची · RANCHI','#f2c21c','#111'),B.box(x+i*30,2.4,174.5,4,.45,.6,0,'#7a4a26');
    // steps from forecourt to platform sides
    for(const s of[-1,1])for(let i=0;i<8;i++){const yy=lerp(H(x+s*52,152),2.4,(i+1)/8);B.box(x+s*52,yy-1.5,154+i,12,1.5,1.05,0,'#b5a994');addBox(x+s*52,154+i,12,1.05,0,yy-2,yy)}}
  {// Nucleus Mall
    const x=492,z=-425,y=H(x,z)-.3;cbx('glass',x,y,z,52,24,34,0);addBox(x,z,52,34,0,y-2,y+24);B.box(x,y-2,z,53,2.6,35,0,'#ddd');B.box(x,y+24,z,54,1,36,0,'#f0eee8');B.box(x-10,y+5,z-17.4,34,17,1.2,0,'#b3202e');B.box(x+18,y,z-17.8,9,24,2,0,'#e9e4da');board(x-10,y+18,z-18.1,Math.PI,24,3.6,'NUCLEUS MALL','#b3202e','#fff',1);B.box(x,y+4.4,z-20,40,.5,6,0,'#f0eee8');for(const s of[-18,-6,6,18])B.put(CYL8,x+s,y,z-22.4,'#ddd',.25,4.5,.25);W.screen=screen(x-10,y+10.5,z-18.15,Math.PI,18,8)}
  {// Birsa Munda memorial park
    const x=300,z=-545,y=H(x,z);B.put(CYL,x,y-1,z,'#d8c8ac',13,1.3,13);B.put(CYL,x,y,z,'#b5573a',7,1,7);B.box(x,y+.9,z,4,4.4,4,0,'#efe6d6');addBox(x,z,9,9,0,y-1,y+1);addBox(x,z,4,4,0,y,y+9);person(B,'birsa',x,y+5.3,z,4,'#9c7440',0);for(let i=0;i<12;i++){const a=i/12*6.283;B.box(x+Math.cos(a)*24,y-1,z+Math.sin(a)*24,1.6,1.5,.6,-a+Math.PI/2,'#a8472e')}for(let i=0;i<6;i++){const a=i/6*6.283;lampAt(B,x+Math.cos(a)*17,z+Math.sin(a)*17,H(x+Math.cos(a)*17,z+Math.sin(a)*17),5)}
    // old jail wall
    for(let i=-3;i<=3;i++){if(!i)continue;B.box(x+i*11,H(x+i*11,z-36)-1,z-36,11,5.4,1,0,'#c98d6a');addBox(x+i*11,z-36,11,1,0,y-2,y+4)}}
  {// Morabadi Ground: haat and dancing ring
    const x=430,z=-690,y=H(x,z);for(let i=0;i<14;i++){const a=x-60+i*8.6,b=z+48,yy=H(a,b);const c=pick(['#d0321f','#e8a51f','#2c6f8f','#3b7d47','#f3ead6','#a3306a']);B.box(a,yy,b,5,.9,2,0,'#8a5a30');for(let k=0;k<12;k++)B.put(SPH,a-2+(k%6)*.8,yy+1,b-.5+(k/6|0),pick(['#d8432f','#f0c23c','#3f8f4a','#7a3b8a','#f08a2a']),.26);for(const s of[-2.6,2.6])for(const q of[-1.4,1.4])B.put(CYL8,a+s,yy,b+q,'#7a5a3a',.05,2.7,.05);const e=[[a-3,yy+2.3,b-2],[a+3,yy+2.3,b-2],[a+3,yy+3.1,b],[a-3,yy+3.1,b]];B.quad(e[1],e[0],e[3],e[2],c);B.quad([a-3,yy+2.3,b+2],[a+3,yy+2.3,b+2],[a+3,yy+3.1,b],[a-3,yy+3.1,b],c);B.quad([a+3,yy+2.28,b+2],[a-3,yy+2.28,b+2],[a-3,yy+3.08,b],[a+3,yy+3.08,b],c);B.quad(e[0],e[1],[a+3,yy+3.08,b],[a-3,yy+3.08,b],c);addBox(a,b,5,2,0,yy,yy+1)}
    W.dance=[x-18,y,z];B.put(CYL,x-18,y-.4,z,'#c98a5a',8,.45,8);for(let i=0;i<3;i++)B.put(CYL8,x-18+i*.5-.5,y,z,'#8a5a30',.05,5+i*.6,.05);const f=[['#c3161f','#fff']];for(let i=0;i<3;i++)B.box(x-18+i*.5+.4,y+4.2+i*.6,z,1.3,.7,.03,0,i%2?'#fff':'#c3161f',{f:'fb'});for(const s of[-1,1]){B.box(x+52,y,z+s*3.6,.14,2.6,.14,0,'#fff')}B.box(x+52,y+2.5,z,.14,.14,7.3,0,'#fff')}
  {// Tagore Hill
    const h=D.HILLS[1],x=h.x,z=h.z,y=H(x,z);B.put(CYL,x,y-2,z,'#d9cbb4',9,2.4,9);addBox(x,z,15,15,0,y-2,y+.4);pillars(B,x,z,y+.4,7,7,4.2,3,3,'#f7ecd8',0,.32);B.box(x,y+4.6,z,9.6,.6,9.6,0,'#c96f42');B.put(CONE4,x,y+5.2,z,'#c96f42',6,3.2,6);B.put(CONE,x,y+8.2,z,'#e8b23a',.25,1.2,.25);B.box(x,y+.4,z,1.6,1.1,1.6,0,'#fff');for(let a=0;a<1;a+=.02){const g=lerp(98,10,a),t=Math.PI*1.02-a*1.4,px=x+Math.cos(t)*g,pz=z+Math.sin(t)*g,yy=H(px,pz)+.14;B.box(px,yy-1,pz,2.6,1,3.4,-t,'#cdbb9d')}}
  {// Rock Garden sculptures
    const h=D.HILLS[2],y=H(h.x,h.z);for(let i=0;i<9;i++){const a=i/9*6.283,r=16,x=h.x+Math.cos(a)*r,z=h.z+Math.sin(a)*r,g=H(x,z);B.put(CYL8,x,g-.5,z,'#9a8878',.9,2,.9);person(B,i%2?'sit':'stand',x,g+1.5,z,1.5,'#a4917c',-a+Math.PI/2)}B.put(CYL,h.x,y-.5,h.z,'#b5a48c',5,.8,5);pillars(B,h.x,h.z,y+.3,5,5,3.4,3,3,'#8a7460',0,.25);B.put(CONE4,h.x,y+3.6,h.z,'#a8573a',5,2.6,5);
    // jetty
    const jx=-196,jz=-1080,wy=D.LAKES[1].y;for(let i=0;i<12;i++){B.box(jx-i*2.2,wy+.55,jz-i*.7,2.3,.22,3.4,.31,'#9a7348');B.put(CYL8,jx-i*2.2,wy-4,jz-i*.7+1.5,'#6b4a2c',.13,4.7,.13)}addBox(jx-12,jz-3.9,28,3.4,.31,wy,wy+.77);W.jetty=[jx-24,jz-13]}
  {// Airport
    const x=170,z=755,y=2;cbx('glass',x,y,z,96,11,22,0);addBox(x,z,96,22,0,y-2,y+13);B.box(x,y-1,z,97,1.6,23,0,'#ccc');for(let i=0;i<16;i++){const a=x-52+i*7,h0=11+Math.sin(i/16*Math.PI*2)*1.8,h1=11+Math.sin((i+1)/16*Math.PI*2)*1.8;const q=[[a,y+h0+1,z+16],[a+7,y+h1+1,z+16],[a+7,y+h1+2.4,z-17],[a,y+h0+2.4,z-17]];B.quad(...q,'#f4f4f0');B.quad(q[1],q[0],q[3],q[2],'#c9d4d8')}for(let i=0;i<7;i++)B.put(CYL8,x-45+i*15,y,z-15,'#eee',.35,13,.35);board(x,y+9,z-13.2,Math.PI,40,2.6,'BIRSA MUNDA AIRPORT  बिरसा मुंडा हवाई अड्डा','#1b3f63','#fff',1);
    B.put(CYL,x+75,y,z+8,'#eee6d8',2.6,24,2.2);B.put(CYL,x+75,y+24,z+8,'#2c4452',3.6,3.6,5,0);B.put(CYL,x+75,y+27.6,z+8,'#f4f4f0',5.3,.8,5.3);addBox(x+75,z+8,5,5,0,y,y+28);
    const rw=tex(cv(1024,64,(g,w,h)=>{g.fillStyle='#3f4043';g.fillRect(0,0,w,h);speckle(g,w,h,5000,['#555','#2d2d2f'],.4);g.fillStyle='#eee';for(let i=0;i<40;i++)g.fillRect(40+i*24,31,13,2);g.fillRect(0,4,w,1);g.fillRect(0,59,w,1);for(const e of[8,996])for(let k=0;k<6;k++)g.fillRect(e,10+k*8,20,4);g.font='bold 20px sans-serif';}),{rep:false});const rm=std({map:rw,roughness:.85});const run=new THREE.Mesh(new THREE.PlaneGeometry(1000,46).rotateX(-Math.PI/2),rm);run.position.set(250,2.1,930);run.receiveShadow=true;W.group.add(run);
    const ap=new Batch();ap.box(170,2,815,300,.09,92,0,'#9a9890');ap.box(-60,2,880,14,.1,70,0,'#77767a');ap.box(420,2,880,14,.1,70,0,'#77767a');add(ap.mesh(mats.plain,false));B.put(CYL,70,2.1,795,'#5a5a5c',9,.05,9);for(const s of[-1,1])B.box(70+s*2.4,2.15,795,.8,.04,8,0,'#fff');B.box(70,2.15,795,4.6,.04,.8,0,'#fff');
    for(let i=0;i<20;i++)for(const s of[-1,1])G.put(SPH,-240+i*51,2.3,930+s*24.5,'#ffe9a0',.2)}
  {// HEC works
    const x=-560,z=460,y=2;for(let k=0;k<3;k++){const X=x-50+k*42;B.box(X,y-1,z+10,38,15,90,0,'#b98c66');addBox(X,z+10,38,90,0,y-1,y+15);for(let i=0;i<9;i++){const a=z-34+i*10;B.quad([X-19,y+14,a+5],[X+19,y+14,a+5],[X+19,y+19,a-5],[X-19,y+19,a-5],'#8d9aa0');G.quad([X+19,y+14,a-5],[X-19,y+14,a-5],[X-19,y+19,a-5],[X+19,y+19,a-5],'#9fc3cf')}}
    for(let i=0;i<3;i++){const X=x-70+i*18,Z=z-62;B.put(new THREE.CylinderGeometry(1.5,2.6,46,16).translate(0,23,0),X,y,Z,'#c56a48');for(let k=0;k<3;k++)B.put(new THREE.CylinderGeometry(1.72-.05*k,1.78-.05*k,3,16),X,y+43-k*7,Z,'#f2ece0');addBox(X,Z,4,4,0,y,y+46)}W.smoke=[[x-70,y+47,z-62],[x-52,y+47,z-62],[x-34,y+47,z-62]];B.box(x+60,y,z-60,26,9,14,0,'#e8dcc2');addBox(x+60,z-60,26,14,0,y,y+9);board(x+60,y+7.4,z-67.2,Math.PI,18,2,'HEC · एचईसी','#17406b','#fff')}
  {// Jagannath Temple
    const h=D.HILLS[3],x=h.x,z=h.z,y=H(x,z);B.box(x,y-3,z,50,3.4,42,0,'#d8cbb6');addBox(x,z,50,42,0,y-3,y+.4);const Y=y+.4;for(const s of[-1,1]){B.box(x,Y,z+s*20.6,50,3,.7,0,'#f3ecdc');addBox(x,z+s*20.6,50,.7,0,Y,Y+3)}B.box(x-24.6,Y,z,.7,3,42,0,'#f3ecdc');addBox(x-24.6,z,.7,42,0,Y,Y+3);for(const s of[-1,1]){B.box(x+24.6,Y,z+s*13,.7,3,16,0,'#f3ecdc');addBox(x+24.6,z+s*13,.7,16,0,Y,Y+3);B.box(x+24.6,Y,z+s*4.6,2.2,6,2.2,0,'#f0b24a')}B.box(x+24.6,Y+6,z,2.6,1.4,11.6,0,'#c3402a');
    B.box(x-9,Y,z,12,5,12,0,'#fffaf0');shikhara(B,x-9,Y+5,z,11,21,'#fffaf0',0,'#d8432f');addBox(x-9,z,12,12,0,Y,Y+28);B.box(x+4,Y,z,12,5,11,0,'#fff4e0');for(let i=0;i<5;i++)B.box(x+4,Y+5+i*1.1,z,12.6-i*2.3,1.1,11.6-i*2.2,0,i%2?'#f0b24a':'#fffaf0');B.put(CONE,x+4,Y+10.5,z,'#e8b23a',.4,1.6,.4);addBox(x+4,z,12,11,0,Y,Y+10);B.box(x+10.05,Y,z,.2,3.6,2.6,0,'#6b2f16');const f=wave(5,2.2,solid('#d8231f'),8);f.position.set(x-9,Y+32.5,z);W.group.add(f);B.put(CYL8,x-9,Y+28,z,'#e8b23a',.07,6,.07);
    const x1=x+100;for(let a=x1;a>x+25;a-=1.1){const yy=Math.max(H(a,z),H(a-.5,z))+.12;B.box(a,yy-1.4,z,1.16,1.4,7,0,((x1-a)/1.1|0)%2?'#cdb79c':'#e4d3bb')}
    // the chariot, parked at the bottom
    const cx=x1+8,cz=z+22,cy=H(cx,cz);B.box(cx,cy+1.6,cz,6,2,8,0,'#b3202e');for(const a of[-1,1])for(const b of[-2.6,0,2.6]){B.put(CYL,cx+a*3,cy+1.1,cz+b,'#e8a51f',1.1,.3,1.1,0,0,Math.PI/2);B.put(TOR,cx+a*3.2,cy+1.1,cz+b,'#5b2a12',1.1,1.1,1.1,Math.PI/2)}pillars(B,cx,cz,cy+3.6,4.6,6,3.6,3,3,'#f0c23c',0,.14);for(let i=0;i<6;i++)B.box(cx,cy+7.2+i*1.2,cz,6-i*.9,1.2,7.4-i*1.15,0,i%2?'#f0c23c':'#c3161f');B.put(CONE,cx,cy+14.4,cz,'#e8b23a',.4,1.8,.4);addBox(cx,cz,6.4,8.4,0,cy,cy+14)}
  stadium(B);
  {// Sun Temple: a chariot of 18 wheels and seven horses, facing north to the road
    const x=1010,z=838,y=3;B.box(x,y-1,z,30,1.6,64,0,'#d8cdb8');addBox(x,z,30,64,0,y-1,y+.6);const Y=y+.6;B.box(x,Y+1.6,z+4,17,4.4,40,0,'#f6efe2');addBox(x,z+4,17,40,0,Y,Y+6);B.box(x,Y+6,z+4,18.4,.6,41.4,0,'#d9a441');
    for(const s of[-1,1])for(let i=0;i<9;i++){const wz=z-13+i*4.3,wx=x+s*9;B.put(TOR,wx,Y+2,wz,'#c98a3a',1.75,1.75,2.2,Math.PI/2);B.put(CYL,wx-s*.15,Y+2,wz,'#e8c98a',.45,.8,.45,0,0,Math.PI/2);for(let k=0;k<8;k++)B.put(CYL8,wx,Y+2,wz,'#c98a3a',.09,1.75,.09,0,k/8*6.283)}
    B.box(x,Y+6.6,z+12,13,6,14,0,'#fffaf0');addBox(x,z+12,13,14,0,Y+6,Y+30);shikhara(B,x,Y+12.6,z+12,11.5,18,'#fffaf0',0,'#e0702a');B.box(x,Y+6.6,z-5,12,5,13,0,'#fff4e0');for(let i=0;i<5;i++)B.box(x,Y+11.6+i*1.1,z-5,12.6-i*2.3,1.1,13.6-i*2.4,0,i%2?'#e0702a':'#fffaf0');B.put(CONE,x,Y+17,z-5,'#e8b23a',.4,1.8,.4);
    for(let i=0;i<7;i++)horse(B,x+(i-3)*3.4,Y+.0,z-27+Math.abs(i-3)*1.1,'#fffdf6');for(let i=0;i<14;i++){const yy=lerp(2.9,Y+6.6,i/13);}}
  // Hundru viewpoint: railings and steps
  {const x=1122,z=-716,y=H(x,z);B.put(CYL,x+8,y-3,z-10,'#c9b79c',9,3.3,9);addBox(x+8,z-10,14,14,.78,y-3,y+.3);for(let i=0;i<14;i++){const a=-2.3+i/13*2.6;B.put(CYL8,x+8+Math.cos(a)*8.6,y+.3,z-10+Math.sin(a)*8.6,'#e0702a',.09,1.1,.09)}board(x-13,H(x-13,z-9)+3.2,z-9,-.78,8,1.5,'हुंडरू जलप्रपात · HUNDRU FALLS','#17503a','#fff')}
  // tea stalls and carts
  for(const[a,b]of[[158,-304],[232,-318],[62,-318],[340,44],[500,48],[228,-160],[232,410],[-68,566],[-130,-120],[414,-436],[356,-655],[-104,-416],[-622,752],[-770,962],[1120,-700],[1000,756],[-80,-960],[600,-228],[-240,316],[300,-480]]){const y=H(a,b);stall(B,a,y,b,R()*6.28)}
  const boardMat={};function solid(c){return tex(cv(8,8,g=>{g.fillStyle=c;g.fillRect(0,0,8,8)}),{rep:false})}
  function board(x,y,z,ry,w,h,s,bg,fg,glow){const c=cv(1024,Math.round(1024*h/w),(g,W0,H0)=>{g.fillStyle=bg;g.fillRect(0,0,W0,H0);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';let f=H0*.62;do{g.font=`700 ${f}px "Mukta","Noto Kufi Arabic","Noto Sans Devanagari",sans-serif`;f-=3}while(g.measureText(s).width>W0*.92);g.fillText(s,W0/2,H0*.54)}),t=tex(c,{rep:false});const m=std({map:t,roughness:.6,emissiveMap:t,emissive:0xffffff,emissiveIntensity:0});m.userData.night=glow?1.1:.5;mats['board'+Object.keys(mats).length]=m;const me=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);me.position.set(x,y,z);me.rotation.y=ry;W.group.add(me);const bk=new Batch();bk.box(x-Math.sin(ry)*.08,y-h/2-.08,z-Math.cos(ry)*.08,w+.2,h+.16,.1,ry,'#333');add(bk.mesh(mats.plain))}
  function screen(x,y,z,ry,w,h){const c=cv(512,228,()=>{}),t=tex(c,{rep:false}),m=new THREE.MeshBasicMaterial({map:t});m.color.setScalar(1.3);const me=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);me.position.set(x,y,z);me.rotation.y=ry;W.group.add(me);return{c,t}}
  function cbx(n,x,y,z,w,h,d,ry){const c=chunk(x,z);cb(c,n).box(x,y,z,w,h,d,ry,'#fff',{k:1/FT,f:'fblr'})}
  add(B.mesh(mats.plain));add(G.mesh(mats.shiny))
}
function horse(b,x,y,z,c){b.put(SPH,x,y+1.9,z,c,.55,.62,1.25);b.put(CYL8,x,y+2.1,z-.9,c,.28,1.5,.34,0,-.7);b.put(SPH,x,y+3.3,z-2.05,c,.22,.27,.55,0,.5);for(const s of[-1,1]){b.put(CYL8,x+s*.3,y,z+.8,c,.13,1.6,.13);b.put(CYL8,x+s*.3,y+.95,z-.9,c,.13,.95,.13,0,-.9);b.put(CYL8,x+s*.3,y+.55,z-1.6,c,.1,.95,.1,0,.5);b.put(CONE,x+s*.1,y+3.45,z-1.85,c,.07,.25,.07)}b.put(SPH,x,y+1.9,z+1.35,'#c98a3a',.14,.6,.2,0,-.4);b.box(x,y+2.3,z,1.2,.12,.5,0,'#c3161f')}
function stall(B,x,y,z,r){const C=Math.cos(r),S=Math.sin(r),L=(a,b)=>[x+a*C+b*S,z-a*S+b*C],c=pick(['#d0321f','#1f6d8a','#e8a51f','#3b7d47']);B.box(x,y+.1,z,2.6,.95,1.3,r,pick(['#3f78b5','#7a4a26','#b3202e']));B.box(x,y+1.05,z,2.8,.08,1.5,r,'#c9b48c');for(const a of[-1.25,1.25])for(const b of[-.6,.6]){const p=L(a,b);B.put(CYL8,p[0],y,p[1],'#8a8a86',.04,2.5,.04)}B.box(x,y+2.45,z,3.2,.1,2.1,r,c);for(let i=0;i<4;i++){const p=L(-.9+i*.6,.1);B.put(CYL8,p[0],y+1.13,p[1],pick(['#c9ccd0','#d9a02c','#c9ccd0']),.19,rr(.2,.42),.19)}const p=L(0,1.9);B.box(p[0],y,p[1],1.9,.42,.4,r,'#7a5a3a');addBox(x,z,2.6,1.3,r,y-.5,y+1.1);W.lamps.push([x,y+2.3,z,y,.5])}
function stadium(B){const x=-900,z=1020,y=1;W.pitch=[x,y+.1,z];const seat=new Batch(),N=72,gap=a=>{const t=Math.atan2(Math.sin(a-(-.33)),Math.cos(a-(-.33)));return Math.abs(t)<.1};
  const P=(r,a,h)=>[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r];
  for(let i=0;i<N;i++){const a=i/N*6.283,b=(i+1)/N*6.283,m=(a+b)/2;if(gap(m))continue;const c=['#1f5fa8','#e9e9e4','#e2571c','#1f5fa8'][(i/4|0)%4];
    const u=[0,0,2,0,2,3,0,3];seat.quad(P(72,b,1.4),P(72,a,1.4),P(92,a,10),P(92,b,10),c,u);seat.quad(P(93,b,12.5),P(93,a,12.5),P(110,a,23),P(110,b,23),c,u);
    B.quad(P(72,b,0),P(72,a,0),P(72,a,1.4),P(72,b,1.4),'#f2f2ee');B.quad(P(93,b,10),P(93,a,10),P(93,a,12.5),P(93,b,12.5),'#d9d4c8');B.quad(P(111,a,0),P(111,b,0),P(111,b,24),P(111,a,24),i%2?'#e9dfcb':'#d9cbb0');
    if(i%2)for(const h of[4,9,14,19])B.quad(P(111.1,a+.012,h),P(111.1,b-.012,h),P(111.1,b-.012,h+2.6),P(111.1,a+.012,h+2.6),'#40566a');
    const south=Math.sin(m)>.55||Math.sin(m)<-.55;if(south){const q=[P(86,b,29),P(86,a,29),P(114,a,33),P(114,b,33)];B.quad(...q,'#fbfbf8');B.quad(q[1],q[0],q[3],q[2],'#dcdcd6');if(i%3==0){const p=P(110,a,23);B.put(CYL8,p[0],p[1],p[2],'#dcdcd6',.3,10,.3)}}
    const p=P(101,m,0);addBox(p[0],p[2],22,9.2,-m,y-1,y+24)}
  for(let i=0;i<4;i++){const a=i/4*6.283+.78,p=P(124,a,0);B.put(CYL,p[0],y,p[2],'#cfd3d5',1,50,.8);B.box(p[0],y+48,p[2],15,9,.8,-a+Math.PI/2,'#6d7276');addBox(p[0],p[2],2,2,0,y,y+50);for(let k=0;k<15;k++){const ra=-a+Math.PI/2,o=(k%5-2)*2.8,h=50+(k/5|0)*2.7;W.lamps.push([p[0]+Math.cos(ra)*o-Math.cos(a)*.8,y+h,p[2]-Math.sin(ra)*o-Math.sin(a)*.8,-99,1.6])}}
  const gt=tex(cv(1024,1024,(g,w)=>{const s=w/144;g.fillStyle='#4e8a35';g.fillRect(0,0,w,w);for(let i=0;i<18;i++){g.fillStyle=i%2?'rgba(120,175,70,.35)':'rgba(30,80,20,.12)';g.fillRect(i*w/18,0,w/18,w)}speckle(g,w,w,30000,['#6fae4a','#2f6a22'],.3);g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(w/2,w/2,66*s,0,7);g.stroke();g.setLineDash([10,10]);g.lineWidth=2;g.beginPath();g.arc(w/2,w/2,27*s,0,7);g.stroke();g.setLineDash([]);g.fillStyle='#c9a26c';g.fillRect(w/2-1.7*s,w/2-12*s,3.4*s,24*s);g.fillStyle='#fff';for(const q of[-1,1]){g.fillRect(w/2-1.6*s,w/2+q*8.8*s-1,3.2*s,2);g.fillRect(w/2-1.6*s,w/2+q*10*s-1,3.2*s,2)}}),{rep:false});
  const f=new THREE.Mesh(new THREE.CircleGeometry(72,64).rotateX(-Math.PI/2),std({map:gt,roughness:.95}));f.position.set(x,y+.12,z);f.receiveShadow=true;W.group.add(f);for(const s of[-1,1])for(const k of[-.12,0,.12])B.put(CYL8,x+k,y+.12,z+s*10,'#f0c23c',.025,.72,.025);
  mats.seat=std({vertexColors:true,roughness:.7,side:THREE.DoubleSide,map:tex(cv(256,256,(g,w)=>{g.fillStyle='#fff';g.fillRect(0,0,w,w);for(let r=0;r<16;r++){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,r*16,w,4);for(let i=0;i<20;i++)if(R()<.55){g.fillStyle=pick(['#e8452c','#f0c23c','#2f64b0','#fff','#222','#3f8f5a','#c98a5a']);g.fillRect(i*13+2,r*16+5,8,9);g.fillStyle='#6b4226';g.fillRect(i*13+4,r*16+3,4,4)}}}))});W.group.add(seat.mesh(mats.seat,true))}

/* ---------- street furniture ---------- */
// is the kerb free of other roads and side-street mouths for `half` metres each way?
function clearSide(r,s,sd,half){for(let t=-half;t<=half;t+=1.2){const p=along(r,clamp(s+t,0,r.len));for(const o of[2,3.2,4.4]){const m=maskAt(p.x-p.tz*(r.w/2+o)*sd,p.z+p.tx*(r.w/2+o)*sd);if(m==M.ROAD||m==M.STREET)return false}}const p=along(r,s);return!Object.values(D.NODES).some(n=>Math.hypot(p.x-n[0],p.z-n[1])<13+half)}
function furniture(){const B=new Batch();
  for(const r of roads){const city=s=>{const p=along(r,s);return D.URBAN.at(p.x,p.z)>.12||r.name=='Main Road'||D.LAND};let k=0;for(let s=14;s<r.len-8;s+=30,k++){if(!city(s)||(D.LAND&&(s<20||s>r.len-20||Object.values(D.NODES).some(n=>{const p=along(r,s);return Math.hypot(p.x-n[0],p.z-n[1])<19}))))continue;const p=along(r,s),sd=k%2?1:-1,o=r.w/2+(D.LAND?2.8:1.1),x=p.x-p.tz*o*sd,z=p.z+p.tx*o*sd,m=maskAt(x,z);if(m==M.ROAD||m==M.STREET||m==M.BLD)continue;const b=bridgeY(p.x,p.z);if(b>H(p.x,p.z)+1)continue;lampAt(B,x,z,H(x,z),8.4,2.4,Math.atan2(p.tz*sd,-p.tx*sd));addBox(x,z,.3,.3,0,H(x,z)-1,H(x,z)+8)}}
  if(D.LAND){seafront(B);for(const[x,z,n]of D.CITY.crates||[])for(let i=0;i<n;i++){const a=x+(i%4)*1.5+rr(-.1,.1),b=z+(i>>2&1)*1.4,y=H(a,b)+(i>>3)*.95,c=pick(['#3f78b5','#e8e2d2','#c9853a','#1f7f86']);B.box(a,y,b,1.3,.9,1.05,rr(-.06,.06),c);B.box(a,y+.62,b,1.1,.3,.85,0,pick(['#cfe3ea','#f2a65a','#d9dcd4']));if(i<8)addBox(a,b,1.3,1.1,0,y-1,y+1+(n>8+i?.95:0))}}
  W.group.add(B.mesh(mats.plain));
  // parked two-wheelers, hawkers' carts, chairs and drums along the pavements
  for(const r of roads){for(let s=9;s<r.len-6;s+=rr(3.5,11))for(const sd of[-1,1]){if(R()<.42)continue;const p=along(r,s),u=D.URBAN.at(p.x,p.z);if(u<.3||R()>u+.15||bridgeY(p.x,p.z)>H(p.x,p.z)+.6)continue;const o=r.w/2+rr(1.5,2.4),x=p.x-p.tz*o*sd,z=p.z+p.tx*o*sd,m=maskAt(x,z);if(m!=M.PAVE&&m!=0||D.LAND&&!clearSide(r,s,sd,5))continue;const y=H(x,z)+.09,c=chunk(x,z),b=cb(c,'detail'),out=Math.atan2(p.tz*sd,-p.tx*sd),k=R();
      if(D.LAND&&k<.72){const o2=r.w/2+1.25,X=p.x-p.tz*o2*sd,Z=p.z+p.tx*o2*sd,a=Math.atan2(p.tx,p.tz),Y=H(X,Z)+.12,cc=pick(['#f6f6f2','#f6f6f2','#e6e6e2','#1c1e22','#8d9298','#c9b99a','#5a1a1c','#24384f']),S=Math.sin(a),K=Math.cos(a);b.box(X,Y+.32,Z,1.76,.5,4.3,a,cc,{taper:.97});b.box(X-S*.25,Y+.8,Z-K*.25,1.6,.56,2.5,a,'#1a2228',{taper:.82});b.box(X-S*.25,Y+1.34,Z-K*.25,1.28,.05,1.95,a,cc);for(const e of[-1.3,1.3])for(const f of[-.8,.8])b.put(CYL8,X+S*e+K*f,Y+.32,Z+K*e-S*f,'#141414',.32,.2,.32,a,0,Math.PI/2);addBox(X,Z,1.8,4.3,a,Y,Y+1.3)}
      else if(k<.6){const n=1+(R()*4|0);for(let i=0;i<n;i++){const q=along(r,Math.min(r.len,s+i*.85)),X=q.x-q.tz*o*sd,Z=q.z+q.tx*o*sd;if(maskAt(X,Z)==M.ROAD||maskAt(X,Z)==M.BLD||maskAt(X,Z)==M.STREET)continue;const a=out+rr(-.25,.25)+.5,cc=pick(['#1b1c1f','#8a1a1f','#1f4f8f','#d8d8d4','#2b2d30','#c9962a','#3a5a44']),S=Math.sin(a),K=Math.cos(a),Y=H(X,Z)+.09;b.put(CYL8,X+S*.62,Y+.28,Z+K*.62,'#161616',.28,.09,.28,a,0,Math.PI/2);b.put(CYL8,X-S*.58,Y+.28,Z-K*.58,'#161616',.28,.11,.28,a,0,Math.PI/2);b.box(X-S*.3,Y+.42,Z-K*.3,.26,.36,.8,a,cc,{taper:.8});b.box(X-S*.34,Y+.78,Z-K*.34,.24,.09,.66,a,'#141210');b.box(X+S*.42,Y+.3,Z+K*.42,.3,.62,.09,a,cc);b.box(X+S*.46,Y+.9,Z+K*.46,.62,.06,.06,a,'#222');b.box(X+S*.5,Y+.82,Z+K*.5,.17,.16,.12,a,'#ddd')}}
      else if(k<.8){const cc=pick(['#d0321f','#1f6d8a','#e8a51f','#3b7d47','#e9427a']),c2=pick(['#fff','#f0c23c']);b.box(x,y+.6,z,1.9,.14,1.1,out,'#8a5a30');for(const q of[-.7,.7])b.put(CYL8,x+Math.cos(out)*q,y+.3,z-Math.sin(out)*q,'#2a211a',.3,.05,.3,out,0,Math.PI/2);const fr=pick([['#f08a2a','#f0c23c'],['#d8432f','#8a1a1f'],['#6fae4a','#3f8f4a'],['#e9e0b8','#d9b45a']]);for(let i=0;i<14;i++){const a=rr(-.8,.8),e=rr(-.4,.4);b.put(SPH6,x+Math.cos(out)*a+Math.sin(out)*e,y+.84,z-Math.sin(out)*a+Math.cos(out)*e,pick(fr),.13)}b.put(CYL8,x,y+.7,z,'#aaa',.025,1.7,.025);for(let i=0;i<8;i++){const a=i/8*6.283,e=(i+1)/8*6.283,P=q=>[x+Math.cos(q)*1.35,y+2.1,z+Math.sin(q)*1.35],t=[x,y+2.55,z];b.quad(P(e),P(a),t,t,i%2?cc:c2);b.quad(P(a),P(e),t,t,i%2?cc:c2)}addBox(x,z,1.9,1.1,out,y-.5,y+.8)}
      else if(k<.9){for(let i=0;i<3;i++){const X=x+p.tx*i*.7,Z=z+p.tz*i*.7,cc=pick(['#c3161f','#1f6d8a','#f4f4f0']);b.box(X,y+.4,Z,.42,.05,.42,out,cc);b.box(X-Math.sin(out)*.2,y+.42,Z-Math.cos(out)*.2,.42,.45,.05,out,cc);for(const e of[-.17,.17])b.box(X+e,y,Z+e,.05,.42,.05,out,cc)}}
      else{const h=rr(.7,1.1);b.put(CYL8,x,y,z,pick(['#1f5fa8','#8a3a1c','#2f7a45']),.3,h,.3)}}}
  const C=new Batch(),wire=[];for(const r of D.LAND?[]:streets){let prev=null;for(let s=6;s<r.len;s+=28){const p=along(r,s),x=p.x-p.tz*3.7,z=p.z+p.tx*3.7,m=maskAt(x,z);if(m==M.ROAD||m==M.STREET||m==M.BLD){prev=null;continue}const y=H(x,z),ry=Math.atan2(p.tx,p.tz);C.put(CYL8,x,y-.5,z,'#a39c90',.13,8.6,.1);C.box(x,y+7.4,z,1.7,.12,.12,ry,'#6d665c');if(R()<.2)C.box(x,y+4.4,z,.6,.8,.5,ry,'#6f8a86');if(prev)for(const o of[-.7,-.25,.25,.7])for(const q of[0,-.9]){if(q&&Math.abs(o)<.5)continue;const a=[prev[0]+Math.cos(ry)*o,prev[1]+7.55+q,prev[2]-Math.sin(ry)*o],b=[x+Math.cos(ry)*o,y+7.55+q,z-Math.sin(ry)*o];let l=a;for(let i=1;i<=6;i++){const t=i/6,c=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-Math.sin(t*Math.PI)*.55,lerp(a[2],b[2],t)];wire.push(...l,...c);l=c}}prev=[x,y,z];addBox(x,z,.3,.3,0,y-1,y+8)}}
  const cm=C.mesh(mats.plain);if(cm)W.group.add(cm);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(wire,3));W.group.add(W.wires=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#1b1a1a'})));flushChunks()}

/* ---------- trees, rocks, grass ---------- */
function leafTex(flower){return tex(cv(256,256,(g,w)=>{g.translate(w/2,w/2);for(let i=0;i<150;i++){const a=R()*6.283,r=Math.sqrt(R())*104,x=Math.cos(a)*r,y=Math.sin(a)*r;g.save();g.translate(x,y);g.rotate(a+rr(-.8,.8));const l=flower&&R()<.62?`hsl(${rr(8,24)},${rr(85,95)}%,${rr(46,58)}%)`:`hsl(${rr(72,104)},${rr(34,52)}%,${rr(22,44)}%)`;g.fillStyle=l;g.beginPath();g.ellipse(0,0,rr(11,19),rr(5,8.5),0,0,7);g.fill();g.strokeStyle='rgba(255,255,200,.16)';g.beginPath();g.moveTo(-12,0);g.lineTo(12,0);g.stroke();g.restore()}}),{rep:false})}
function sway(m,k){m.onBeforeCompile=s=>{s.uniforms.uT=shared.time;s.uniforms.uW=shared.wind;s.vertexShader='uniform float uT,uW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 ip=instanceMatrix[3].xyz;float sw=max(position.y-1.5,0.)*${k}*uW;transformed.x+=(sin(uT*1.3+ip.x*.2+position.y*.4)+.5*sin(uT*3.1+position.x*2.+ip.z))*sw;transformed.z+=(cos(uT*1.1+ip.z*.2+position.y*.5)+.4*sin(uT*3.7+position.z*2.))*sw;
#endif`)}}
function foliage(n,sh,size){const P=[],N=[],U=[],I=[],v=new THREE.Vector3(),q=new THREE.Quaternion(),e=new THREE.Euler();for(let i=0;i<n;i++){const b=pick(sh),a=R()*6.283,c=rr(-1,1),r=Math.cbrt(rr(.25,1)),s=Math.sqrt(1-c*c),cx=b[0]+Math.cos(a)*s*r*b[3],cy=b[1]+c*r*b[4],cz=b[2]+Math.sin(a)*s*r*b[3];const nx=cx,ny=(cy-sh[0][1])*1.1+.7,nz=cz,l=Math.hypot(nx,ny,nz)||1;e.set(rr(-.9,.9),R()*6.283,rr(-.9,.9));q.setFromEuler(e);const o=P.length/3,z=size*rr(.75,1.25);for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(x*z,y*z,0).applyQuaternion(q);P.push(cx+v.x,cy+v.y,cz+v.z);N.push(nx/l,ny/l,nz/l);U.push(x*.5+.5,y*.5+.5)}I.push(o,o+1,o+2,o,o+2,o+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g}
function trunk(h,r,br){const g=[];const t=new THREE.CylinderGeometry(r*.55,r,h,7,4);const P=t.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i)/h+.5;P.setX(i,P.getX(i)+Math.sin(y*3)*r*.7)}t.translate(0,h/2,0);g.push(t);for(const b of br){const c=new THREE.CylinderGeometry(r*.16,r*.42,b[1],5);c.translate(0,b[1]/2,0);c.rotateZ(b[2]);c.rotateY(b[3]);c.translate(0,b[0],0);g.push(c)}const m=mergeGeometries(g);m.computeVertexNormals();return m}
// date palms: a scaly trunk and a crown of arched fronds
function palms(){const ft=tex(cv(256,64,(g,w,h)=>{g.strokeStyle='#8a8f4a';g.lineWidth=3;g.beginPath();g.moveTo(0,32);g.lineTo(250,32);g.stroke();for(let i=0;i<56;i++){const x=8+i*4.3,l=25*Math.sin(Math.min(1,(i+4)/12)*1.57)*(1-Math.pow(i/57,3));for(const s of[-1,1]){g.strokeStyle=`hsl(${rr(74,96)},${rr(26,42)}%,${rr(26,44)}%)`;g.lineWidth=3.6;g.beginPath();g.moveTo(x,32);g.lineTo(Math.min(249,x+11),32+s*l);g.stroke()}}}),{rep:false}),m=std({map:ft,alphaTest:.4,side:THREE.DoubleSide,roughness:.75});sway(m,.006);{const f=m.onBeforeCompile;m.onBeforeCompile=(s,q)=>{f(s,q);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;if(!gl_FrontFacing)diffuseColor.rgb*=.62;')};m.customProgramCacheKey=()=>'frond'}mats.frond=m;
  const mk=(h,n,L)=>{const P=[],N=[],U=[],I=[];for(let i=0;i<n;i++){const a=i*2.39996+rr(-.1,.1),el=lerp(1.15,-.35,i/n),c=Math.cos(a),s=Math.sin(a),o=P.length/3,q=6,W=.62;for(let j=0;j<=q;j++){const t=j/q,r=L*t*Math.cos(el*(1-t*.4))*.98,y=h+L*(Math.sin(el)*t-(.62-.2*el)*t*t);for(const k of[-1,1]){P.push(c*r-s*k*W*.5,y-Math.abs(k)*.1*t,s*r+c*k*W*.5);N.push(c*.3,.9,s*.3);U.push(t,k*.5+.5)}if(j){const e=o+j*2;I.push(e-2,e-1,e,e-1,e+1,e)}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g},
  tk=h=>{const l=[];for(let i=0;i<7;i++){const y=h*i/7,g=new THREE.CylinderGeometry(.2,.155,h/7+.05,8);g.translate(0,y+h/14,0);l.push(g)}l.push(new THREE.SphereGeometry(.3,8,6).translate(0,h,0));return mergeGeometries(l)};
  return[{t:tk(6.4),l:mk(6.4,26,3.3),m},{t:tk(9),l:mk(9,24,3.6),m}]}
function coastTrees(put){const free=(x,z)=>{const m=maskAt(x,z);return(m==0||m==M.PAVE)&&!near(x,z).some(c=>Math.hypot(c.x-x,c.z-z)<Math.max(1.8,Math.min(c.hw,c.hd)+1))};
  for(const r of roads)for(const sd of[-1,1])for(let s=8;s<r.len-6;s+=11){const p=along(r,s),o=r.w/2+2.8,x=p.x-p.tz*o*sd,z=p.z+p.tx*o*sd;if(bridgeY(p.x,p.z)>-900||R()<.12||!free(x,z)||H(x,z)<1.6||!clearSide(r,s,sd,1.2))continue;put(R()<.75?4:5,x,z,rr(.85,1.12))}
  for(let i=0;i<9000;i++){const x=rr(-1480,1480),z=rr(-1480,1480);if(maskAt(x,z)||!free(x,z))continue;const u=D.URBAN.at(x,z),lu=lush(x,z);if(lu>.45&&R()<.62)put(R()<.55?4:R()<.4?0:3,x,z,rr(.8,1.1));else if(u>.2){if(R()<.3)put(R()<.62?4:R()<.5?0:3,x,z,rr(.75,1.05))}else if(z<700&&R()<.16)put(R()<.6?4:3,x,z,rr(.7,1));else if(R()<.035)put(R()<.3?0:3,x,z,rr(.6,1))}
  // mangroves stand in the shallows
  for(let i=0;i<5200;i++){const x=rr(480,860),z=rr(-820,-500),s=shore(x,z);if(s>-26&&s<14&&R()<.7&&bridgeY(x,z)<-900&&!near(x,z).some(c=>Math.hypot(c.x-x,c.z-z)<3)&&maskAt(x,z)!=M.ROAD&&maskAt(x,z)!=M.PAVE)put(R()<.45?0:3,x,z,R()<.45?rr(.42,.62):rr(1,1.7))}}
function nature(){
  const lm=std({map:leafTex(),alphaTest:.45,side:THREE.DoubleSide,roughness:.8}),fm=std({map:leafTex(true),alphaTest:.45,side:THREE.DoubleSide,roughness:.8}),bark=std({color:'#6f5a47',roughness:.95});sway(lm,.018);sway(fm,.018);mats.leaf=lm;mats.flower=fm;
  const T=[{t:trunk(4.2,.3,[[2.8,2.6,.8,0],[3.2,2.4,-.8,1],[3,2.4,.8,2.4],[3.4,2,.7,4]]),l:foliage(58,[[0,6,0,2.6,1.7],[1.5,5.2,.8,1.8,1.2],[-1.4,5.4,-.8,1.8,1.3],[.2,7,-.3,1.7,1.1]],1.15),m:lm},
    {t:trunk(9,.26,[[6,2.2,.6,0],[7,2,-.6,1]]),l:foliage(50,[[0,9.5,0,1.7,3],[0,7,0,1.9,1.8],[0,12,0,1.1,1.5]],1.0),m:lm},
    {t:trunk(3.6,.26,[[2.2,2.8,.95,0],[2.5,2.8,-.95,.6],[2.4,2.6,.9,2.2],[2.8,2.4,.9,4]]),l:foliage(50,[[0,5,0,3,1],[1.6,4.7,1,1.8,.8],[-1.6,4.8,-1,1.8,.8]],1.05),m:fm},
    {t:null,l:foliage(16,[[0,.6,0,.9,.5]],.62),m:lm}];if(D.LAND)T.push(...palms());
  const N=16,S=200,cl=T.map(()=>new Map()),cap=[];const put=(k,x,z,s)=>{const id=Math.floor((x+1600)/S)+','+Math.floor((z+1600)/S);let l=cl[k].get(id);if(!l)cl[k].set(id,l=[]);l.push([x,H(x,z)-.1,z,s,R()*6.283]);if(k<3)addBox(x,z,.6*s,.6*s,0,H(x,z)-1,H(x,z)+4,'tree')};
  const ok=(x,z)=>{const m=maskAt(x,z);return m==0&&maskAt(x+2,z)!=3&&maskAt(x-2,z)!=3&&maskAt(x,z+2)!=3&&maskAt(x,z-2)!=3};
  if(D.LAND)coastTrees(put);
  else{for(let i=0;i<21000;i++){const x=rr(-1580,1580),z=rr(-1580,1580),u=D.URBAN.at(x,z),f=fbm(x*.007+3,z*.007);if(!ok(x,z)||R()>(u>.25?.62:ss(.34,.56,f)*.8+.2))continue;const k=R();put(k<.5?0:k<.74?1:k<.83?2:3,x,z,rr(.75,1.35))}
  for(const h of D.HILLS)for(let i=0;i<(h.id=='jagan'?300:430);i++){const a=R()*6.283,r=rr(h.r0+6,h.r),x=h.x+Math.cos(a)*r,z=h.z+Math.sin(a)*r;if(maskAt(x,z)!=5||(h.id!='tagore'&&h.id!='rock'&&x>h.x&&Math.abs(z-h.z)<6))continue;const k=R();put(k<.5?0:k<.62?2:3,x,z,rr(.65,1.1))}
  for(let i=0;i<420;i++){const s=rr(18,200),t=rr(-200,200);if(Math.abs(t)<17)continue;const x=F.x+s*F.dx-t*F.dz,z=F.z+s*F.dz+t*F.dx;put(R()<.6?0:R()<.6?1:3,x,z,rr(.8,1.4))}
  for(let i=0;i<260;i++){const s=rr(-112,-70),t=rr(-230,230),x=F.x+s*F.dx-t*F.dz,z=F.z+s*F.dz+t*F.dx;if(Math.hypot(x-1125,z+716)<34||Math.abs(t)<24||maskAt(x,z)==1||maskAt(x,z)==7)continue;put(R()<.35?0:R()<.4?2:3,x,z,rr(.7,1.3))}
  for(const r of roads)for(let s=16;s<r.len;s+=rr(13,26))for(const sd of[-1,1]){if(R()<.35)continue;const p=along(r,s),o=r.w/2+2.6,x=p.x-p.tz*o*sd,z=p.z+p.tx*o*sd,m=maskAt(x,z);if((m!=M.PAVE&&m!=0)||bridgeY(p.x,p.z)>H(p.x,p.z)+.6||near(x,z).some(c=>Math.hypot(c.x-x,c.z-z)<Math.max(2.2,Math.min(c.hw,c.hd)+1.2)))continue;put(R()<.68?0:R()<.5?2:1,x,z,rr(.62,.95))}
  for(let i=0;i<60;i++){const a=i/60*6.283,l=D.LAKES[0],k=1/Math.pow(Math.pow(Math.abs(Math.cos(a)),4)+Math.pow(Math.abs(Math.sin(a)),4),.25),x=l.x+Math.cos(a)*k*(l.rx+6),z=l.z+Math.sin(a)*k*(l.rz+6);if(maskAt(x,z)!=1&&maskAt(x,z)!=3&&i%2)put(i%6==1?2:0,x,z,.8)}
  for(let i=0;i<34;i++){const a=i/34*6.283,x=300+Math.cos(a)*34,z=-545+Math.sin(a)*34;if(maskAt(x,z)==5)put(i%3?0:2,x,z,.85)}for(let i=0;i<26;i++){const x=365+i*5.2,z=-752;if(ok(x,z)||maskAt(x,z)==5)put(i%4?0:2,x,z,.9)}}
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),c=new THREE.Color();
  T.forEach((t,k)=>{for(const l of cl[k].values()){const L=new THREE.InstancedMesh(t.l,t.m,l.length),B=t.t&&new THREE.InstancedMesh(t.t,bark,l.length);l.forEach((p,i)=>{m4.compose(new THREE.Vector3(p[0],p[1],p[2]),q.setFromAxisAngle(Y,p[4]),new THREE.Vector3(p[3],p[3]*rr(.9,1.15),p[3]));L.setMatrixAt(i,m4);B&&B.setMatrixAt(i,m4);L.setColorAt(i,c.setHSL(k==2?.06:k>3?.17:rr(.2,.27),k==2?.15:.25,rr(.72,.98)))});for(const e of[L,B])if(e){e.castShadow=k!=3;e.receiveShadow=true;e.computeBoundingSphere();W.group.add(e);const s=e.boundingSphere.center;W.detail.push({m:e,x:s.x,z:s.z,d:e==B?.45:k==3?.4:1,tree:1})}}});
  // rocks
  const rg=new THREE.IcosahedronGeometry(1,2),P=rg.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),n=.72+.5*fbm(x*1.6+5,y*1.6+z*1.3+3,3);P.setXYZ(i,x*n,y*n*.85,z*n)}const rgeo=toCreasedNormals(rg,.5);const rk=[];
  const rock=(x,z,s,sq=1,dy=0)=>rk.push([x,H(x,z)+dy,z,s,sq]);
  if(D.LAND)for(let i=0;i<520;i++){const x=rr(-1450,1450),z=rr(-1450,1450),s=shore(x,z);if(Math.abs(s+4)<7&&bridgeY(x,z)<-900)rock(x,z,rr(.6,1.7),.8,-.1)}
  else{for(let i=0;i<70;i++){const t=rr(-200,200),s=rr(-20,-13);if(Math.abs(t)<16)continue;const x=F.x+s*F.dx-t*F.dz,z=F.z+s*F.dz+t*F.dx,sz=rr(1.6,5);rk.push([x,rr(-4,0),z,sz,rr(.7,1.1)])}
  for(let i=0;i<70;i++){const a=R()*6.283,r=rr(.9,1.25),s=-34+Math.cos(a)*27*r,t=Math.sin(a)*115*r;rock(F.x+s*F.dx-t*F.dz,F.z+s*F.dz+t*F.dx,rr(.8,3))}for(let i=0;i<16;i++){const t=rr(-13,13),s=rr(-10,-3);rk.push([F.x+s*F.dx-t*F.dz,rr(-4,2),F.z+s*F.dz+t*F.dx,rr(1.5,3.4),1])}
  for(const h of D.HILLS){const n=h.id=='rock'?110:h.id=='tagore'?90:46;for(let i=0;i<n;i++){const a=R()*6.283,r=rr(h.r0+2,h.r*.95),x=h.x+Math.cos(a)*r,z=h.z+Math.sin(a)*r;if(x>h.x&&Math.abs(z-h.z)<9)continue;rock(x,z,rr(.8,h.id=='pahari'?3:4.2),1,-.3)}}
  for(let i=0;i<160;i++){const x=rr(-1500,1500),z=rr(-1500,1500);if(maskAt(x,z)==0&&D.URBAN.at(x,z)<.1)rock(x,z,rr(.4,2.2),.8,-.2)}
  cliff()}const rt=tex(cv(256,256,(g,w)=>{g.fillStyle='#9b8f84';g.fillRect(0,0,w,w);speckle(g,w,w,16000,['#b9ada0','#6d635a','#8a7364'],.5,3);blotch(g,w,w,16,'rgba(70,60,52,1)',.3,14,50)}));const RI=new THREE.InstancedMesh(rgeo,mats.rock=std({map:rt,roughness:.93}),rk.length);wetPatch(mats.rock,.5);rk.forEach((p,i)=>{m4.compose(new THREE.Vector3(p[0],p[1],p[2]),q.setFromEuler(new THREE.Euler(R()*.6,R()*6.283,R()*.6)),new THREE.Vector3(p[3],p[3]*p[4],p[3]));RI.setMatrixAt(i,m4);RI.setColorAt(i,c.setHSL(rr(.05,.09),rr(.08,.26),rr(.5,.84)));if(p[3]>1.3&&p[1]-H(p[0],p[2])<2)addBox(p[0],p[2],p[3]*1.35,p[3]*1.35,0,p[1]-3,p[1]+p[3]*p[4]*.6)});RI.castShadow=RI.receiveShadow=true;RI.frustumCulled=false;W.group.add(RI);
}
function cliff(){ // a wall of broken granite: blocky columns, ledges, wet streaks
  const p=[],k=[],ix=[],c=new THREE.Color(),NT=230,NV=30,a=new THREE.Color('#8b7a6a'),b=new THREE.Color('#5d5148'),r=new THREE.Color('#a56c48'),g=new THREE.Color('#5c6b34'),w=new THREE.Color('#38332f');
  for(let i=0;i<=NT;i++){const t0=lerp(-250,250,i/NT);for(let j=0;j<=NV;j++){const v=j/NV,col=Math.floor(t0/7+noise(t0*.1,3)*2),led=Math.floor(v*7+noise(col*1.7,5)*3),bl=hash(col,led),n=fbm(t0*.06+9,v*6,4),fade=ss(250,205,Math.abs(t0)),mid=ss(15,6,Math.abs(t0));
      const t=t0+(noise(t0*.4,v*14)-.5)*2.4,out=(3.4+bl*6.2+n*8+(1-v)*5)*(1-.62*mid)*(j==NV?.0:1),s=3-out,top=(F.h-1.4)*fade+2;const y=lerp(-6,Math.min(top,H(F.x+9*F.dx-t*F.dz,F.z+9*F.dz+t*F.dx)+.6),v)+(j&&j<NV?(noise(t0*.3+20,v*20)-.5)*1.3:0);
      p.push(F.x+s*F.dx-t*F.dz,y,F.z+s*F.dz+t*F.dx);c.copy(a).lerp(b,ss(.3,.7,noise(t0*.25,v*9)));c.lerp(r,ss(.5,.8,noise(col*.9,led*1.3+4))*.6);c.lerp(w,ss(.45,.75,noise(t0*.8,v*1.2+30))*.55+ss(34,16,Math.abs(t0))*.35);c.lerp(g,ss(.55,.8,noise(t0*.22+7,v*5+2))*.6*v);k.push(c.r,c.g,c.b);
      if(i&&j){const o=i*(NV+1)+j,q=o-NV-1;ix.push(q-1,o-1,q,q,o-1,o)}}}
  let m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(p,3));m.setAttribute('color',new THREE.Float32BufferAttribute(k,3));m.setIndex(ix);m=toCreasedNormals(m,.55);const P=m.attributes.position,u=new Float32Array(P.count*2);for(let i=0;i<P.count;i++){u[i*2]=ft(P.getX(i),P.getZ(i))*.12;u[i*2+1]=P.getY(i)*.12}m.setAttribute('uv',new THREE.BufferAttribute(u,2));
  const me=new THREE.Mesh(m,std({vertexColors:true,roughness:.9,side:THREE.DoubleSide,map:tex(cv(512,512,(g,w)=>{g.fillStyle='#d8d2ca';g.fillRect(0,0,w,w);speckle(g,w,w,40000,['#fff','#a39a90','#8d8379'],.4,2);blotch(g,w,w,20,'rgba(90,80,70,1)',.3,14,70);g.strokeStyle='rgba(40,34,30,.5)';for(let i=0;i<26;i++){g.lineWidth=rr(1,2.6);g.beginPath();let x=R()*w,y=R()*w;g.moveTo(x,y);for(let q=0;q<7;q++){x+=rr(-14,14);y+=rr(10,40);g.lineTo(x,y)}g.stroke()}}))}));me.castShadow=me.receiveShadow=true;W.group.add(me)}
export function makeGrass(n){ // blades that follow the camera; height and mask come from textures
  const hs=501,hd=new Float32Array(hs*hs);for(let j=0;j<hs;j++)for(let i=0;i<hs;i++)hd[j*hs+i]=H(-2000+i*8,-2000+j*8);const ht=new THREE.DataTexture(hd,hs,hs,THREE.RedFormat,THREE.FloatType);ht.needsUpdate=true;
  const md=new Uint8Array(MN*MN);for(let i=0;i<md.length;i++)md[i]=mask[i]==0?255:0;const mt=new THREE.DataTexture(md,MN,MN,THREE.RedFormat);mt.magFilter=mt.minFilter=THREE.LinearFilter;mt.needsUpdate=true;
  const b=[];for(let k=0;k<5;k++){const a=k*1.256,w=.035,dx=Math.cos(a)*.11,dz=Math.sin(a)*.11,l=Math.cos(a*2+1)*.14,m=Math.sin(a*3)*.14;b.push(dx-w,0,dz,dx+w,0,dz,dx+l,.3+.08*Math.sin(k*3),dz+m)}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b,3));const o=new Float32Array(n*3);for(let i=0;i<n;i++){o[i*3]=Math.random()*80;o[i*3+1]=Math.random()*80;o[i*3+2]=Math.random()}g.setAttribute('o',new THREE.InstancedBufferAttribute(o,3));g.instanceCount=n;
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{hT:{value:ht},mT:{value:mt},uT:shared.time,uW:shared.wind,cam:{value:new THREE.Vector3()},sun:{value:new THREE.Color()},amb:{value:new THREE.Color()},fogColor:{value:new THREE.Color()},fogDensity:{value:.001}},
   vertexShader:`uniform sampler2D hT,mT;uniform float uT,uW;uniform vec3 cam;attribute vec3 o;varying float vH,vF;varying vec3 vC;
float hh(ivec2 p){return texelFetch(hT,clamp(p,ivec2(0),ivec2(500)),0).r;}
void main(){vec2 p=mod(o.xy-cam.xz,80.)-40.+cam.xz;vec2 u=(p+2000.)/8.;ivec2 i=ivec2(floor(u));vec2 f=fract(u);float y=mix(mix(hh(i),hh(i+ivec2(1,0)),f.x),mix(hh(i+ivec2(0,1)),hh(i+ivec2(1,1)),f.x),f.y);
float d=distance(p,cam.xz),s=smoothstep(39.,24.,d)*step(.9,texture2D(mT,(p+1600.)/3200.).r)*(.55+o.z*.9);float a=o.z*6.28;vec3 q=position*s;q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;vH=position.y*2.7;
float w=(sin(uT*2.+p.x*.35+p.y*.2)+.5*sin(uT*4.3+p.x))*.09*uW*vH;q.x+=w;q.z+=w*.6;vC=mix(vec3(.16,.23,.05),vec3(.36,.36,.10),fract(o.z*7.3));vec4 mv=viewMatrix*vec4(p.x+q.x,y+q.y-.02,p.y+q.z,1.);vF=-mv.z;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform vec3 sun,amb,fogColor;uniform float fogDensity;varying float vH,vF;varying vec3 vC;void main(){vec3 c=vC*(.35+.8*vH)*(sun*.32+amb);float f=1.-exp(-fogDensity*fogDensity*vF*vF);gl_FragColor=vec4(mix(c,fogColor,f),1.);}`});
  const me=new THREE.Mesh(g,m);me.frustumCulled=false;return me}

/* ---------- water ---------- */
function water(){
  const nc=cv(256,256,(g,w)=>{const d=g.createImageData(w,w);for(let y=0;y<w;y++)for(let x=0;x<w;x++){let v=0;for(let k=0;k<12;k++){const a=k*2.4,f=[1,2,3,4,5,7][k%6]+(k>5?3:0);v+=Math.sin((Math.round(Math.cos(a)*f)*x+Math.round(Math.sin(a)*f)*y)/w*6.283+k*1.7)/(1+k*.35)}const c=128+v*22;d.data.set([c,c,c,255],(y*w+x)*4)}g.putImageData(d,0,0)}),n=normalFrom(nc,5);
  const m=mats.water=std({color:'#2b4a45',roughness:.07,metalness:.05,normalMap:n,normalScale:new THREE.Vector2(.35,.35),transparent:true,opacity:.93});
  m.onBeforeCompile=s=>{s.uniforms.uT=shared.time;s.uniforms.uWet=shared.wet;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform float uT,uWet;').replace('#include <normal_fragment_maps>',`vec3 n1=texture2D(normalMap,vWP.xz*.045+uT*vec2(.012,.008)).xyz*2.-1.,n2=texture2D(normalMap,vWP.zx*.11-uT*vec2(.016,.011)).xyz*2.-1.,n3=texture2D(normalMap,vWP.xz*.4+uT*vec2(.05,-.04)).xyz*2.-1.;vec2 nn=(n1.xy*.5+n2.xy*.4+n3.xy*(.18+uWet*.6))*.22;normal=normalize((viewMatrix*vec4(nn.x,1.,nn.y,0.)).xyz);`).replace('#include <opaque_fragment>','if(!(dot(outgoingLight,vec3(1.))<90.))outgoingLight=vec3(dot(outgoingLight,vec3(1.))>=90.?12.:.0);\n#include <opaque_fragment>')};
  const add=(g,x,y,z)=>{const me=new THREE.Mesh(g,m);me.position.set(x,y,z);me.receiveShadow=true;W.group.add(me);W.waters.push(me);return me};
  if(D.LAND){m.color.set('#1f7480');m.opacity=.9;add(new THREE.PlaneGeometry(9000,9000).rotateX(-Math.PI/2),0,0,0);{const f=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000).rotateX(-Math.PI/2),std({color:'#4a6660',roughness:1}));f.position.y=-6.6;W.group.add(f)}W.puff=tex(cv(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}),{rep:false});return}
  for(const l of D.LAKES)add(new THREE.PlaneGeometry(l.rx*2.1,l.rz*2.1,1,1).rotateX(-Math.PI/2),l.x,l.y,l.z);
  const r=add(new THREE.PlaneGeometry(74,250).rotateX(-Math.PI/2),F.x-34*F.dx,-3.6,F.z-34*F.dz);r.rotation.y=Math.atan2(F.dx,F.dz)+Math.PI/2;
  // upper river
  const p=[],ix=[];for(let i=0;i<=40;i++){const s=1+i*5,t0=-Math.sin(s*.03)*8*ss(10,60,s);for(const k of[-1,1]){const t=t0+k*11,x=F.x+s*F.dx-t*F.dz,z=F.z+s*F.dz+t*F.dx;const cx=F.x+s*F.dx-t0*F.dz,cz=F.z+s*F.dz+t0*F.dx;p.push(x,H(cx,cz)+1.5,z)}if(i){const o=i*2;ix.push(o-2,o,o-1,o-1,o,o+1)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix.concat(ix.map((v,i)=>ix[i-i%3+2-i%3])));g.computeVertexNormals();for(let i=0;i<g.attributes.normal.count;i++)g.attributes.normal.setXYZ(i,0,1,0);add(g,0,0,0);
  // falling water: three sheets
  const vs=`varying vec2 vU;varying float vF;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vF=-m.z;gl_Position=projectionMatrix*m;}`,fsH=`uniform float uT;uniform vec3 lit,fogColor;uniform float fogDensity,seed;varying vec2 vU;varying float vF;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
  W.fallMats=[];const top=F.h-3.4;for(const[t,w,off,sd]of[[0,24,2.6,1],[-5,12,3.8,5],[7,10,4.4,9],[-19,6,4.6,13],[18,5,4.4,17]]){const g=new THREE.PlaneGeometry(w,top+5,14,26),P=g.attributes.position;for(let i=0;i<P.count;i++){const v=.5-P.getY(i)/(top+5);P.setZ(i,off+1.5+Math.sqrt(v)*9+Math.sin(P.getX(i)*1.3+sd)*.5)}const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:shared.time,seed:{value:sd},lit:{value:new THREE.Color(1,1,1)},fogColor:{value:new THREE.Color()},fogDensity:{value:.001}},vertexShader:vs,fragmentShader:fsH+`void main(){float y=vU.y*3.+uT*(1.5+seed*.02);float a=n(vec2(vU.x*26.+seed,y*2.2))*.6+n(vec2(vU.x*60.+seed,y*6.))*.4;float e=smoothstep(0.,.14,vU.x+n(vec2(seed,y*2.))*.05)*smoothstep(1.,.86,vU.x);float al=e*(.42+.75*smoothstep(.3,.7,a));vec3 c=mix(vec3(.62,.76,.78),vec3(1.),smoothstep(.35,.75,a))*lit;float f=1.-exp(-fogDensity*fogDensity*vF*vF);gl_FragColor=vec4(mix(c,fogColor,f),min(al,.96));}`});W.fallMats.push(m);const me=new THREE.Mesh(g,m);me.position.set(F.x-t*F.dz,top/2-3.4+.8,F.z+t*F.dx);me.rotation.y=Math.atan2(-F.dx,-F.dz);W.group.add(me)}
  // mist
  const mist=tex(cv(128,128,(g)=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}),{rep:false});W.puff=mist;const N=46;W.mist=[];for(let i=0;i<N;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:mist,transparent:true,depthWrite:false,opacity:.3}));s.userData={t:rr(-20,20),s:rr(-26,-8),p:R()*6,v:rr(.12,.3),z:rr(7,17)};W.group.add(s);W.mist.push(s)}
}
/* ---------- map picture ---------- */
export const mapPx=p=>(p+D.WORLD)/(2*D.WORLD)*2048;
function drawMap(){W.bigMap=cv(2048,2048,(g,w)=>{const X=mapPx,k=w/3200;g.fillStyle='#e9dfc9';g.fillRect(0,0,w,w);const im=g.getImageData(0,0,w,w),d=im.data;for(let j=0;j<w;j++)for(let i=0;i<w;i++){const x=i/k-1600,z=j/k-1600,f=noise(x*.012,z*.012)*.6+noise(x*.004+7,z*.004)*.6,u=(i+j)%2&&0;const q=(j*w+i)*4,sl=H(x+3,z)-H(x-3,z);let c=f>.55?[196,205,150]:[228,214,184];if(D.LAND){const h=H(x,z);c=h<.1?[118,184,190]:h>5?[226,190,132]:f>.62?[232,222,196]:[240,231,210]}const s=clamp(1+sl*.05,.75,1.2);d[q]=c[0]*s;d[q+1]=c[1]*s;d[q+2]=c[2]*s;const m=maskAt(x,z);if(m==4&&!D.LAND){d[q]=108;d[q+1]=168;d[q+2]=178}}g.putImageData(im,0,0);
  g.fillStyle='#b99c80';for(const[x,z,a,b,r]of footprints){g.save();g.translate(X(x),X(z));g.rotate(-r);g.fillRect(-a*k/2,-b*k/2,a*k,b*k);g.restore()}
  g.lineCap=g.lineJoin='round';const line=(l,c,e)=>{for(const r of l){g.strokeStyle=c;g.lineWidth=(r.w+e)*k;g.beginPath();r.pts.forEach((p,i)=>i?g.lineTo(X(p.x),X(p.z)):g.moveTo(X(p.x),X(p.z)));g.stroke()}};if(D.RAIL_Z!=null){g.strokeStyle='#6b5a4c';g.lineWidth=4;g.setLineDash([10,5]);g.beginPath();g.moveTo(0,X(190));g.lineTo(w,X(190));g.stroke();g.setLineDash([])}line(streets,'#fffaf0',1);line(roads,'#a8472e',9);line(roads,'#ffd79a',3);
  g.fillStyle='#8d8a86';if(D.LAND)g.fillRect(X(980),X(597),580*k,46*k);else{g.fillRect(X(-250),X(907),1000*k,46*k);g.strokeStyle='#8d4a35';g.lineWidth=6;g.beginPath();g.arc(X(-900),X(1020),100*k,0,7);g.stroke()}
  g.font='600 17px "Mukta",sans-serif';g.textAlign='center';g.fillStyle='#5a2c1c';g.strokeStyle='rgba(255,250,240,.9)';g.lineWidth=4;for(const r of roads){const n=r.len>900?2:1;for(let i=0;i<n;i++){const p=along(r,r.len*(i+.5)/n);let a=Math.atan2(p.tz,p.tx);if(Math.abs(a)>Math.PI/2)a+=Math.PI;g.save();g.translate(X(p.x),X(p.z));g.rotate(a);g.strokeText(r.name,0,6);g.fillText(r.name,0,6);g.restore()}}})}

/* ---------- build, one step at a time so the bar can move ---------- */
export const STEPS=[
  ['Raising the plateau',()=>{if(D.LAND)buildCoast();for(let j=0;j<GN;j++)for(let i=0;i<GN;i++)HG[j*GN+i]=rawH(G0+i*GS,G0+j*GS)}],
  ['Laying Main Road',buildRoadNet],
  ['Mixing distemper',()=>{const grunge=tex(cv(256,256,(g,w)=>{g.fillStyle='#e6e6e6';g.fillRect(0,0,w,w);speckle(g,w,w,16000,['#fff','#cfcbc3','#bbb7af'],.3,1);blotch(g,w,w,9,'rgba(150,140,125,1)',.05,30,90)}));mats.plain=std({vertexColors:true,map:grunge,roughness:.86});wetPatch(mats.plain,.25);mats.detail=std({vertexColors:true,roughness:.7});mats.shiny=std({vertexColors:true,roughness:.2,metalness:.35});mats.house=facade('house');mats.apt=facade('apt')}],
  ['Painting shop signs',()=>{mats.com=facade('com');mats.glass=facade('glass');mats.shop=shopTex();const s=signTex();mats.sign=std({map:s,emissiveMap:s,emissive:0xffffff,emissiveIntensity:0,vertexColors:true,roughness:.6});mats.sign.userData.night=.85;mats.hut=std({map:sohraiTex(),vertexColors:true,roughness:.95});mats.tile=std({vertexColors:true,roughness:.9,map:tex(cv(256,256,(g,w)=>{g.fillStyle='#a04c2c';g.fillRect(0,0,w,w);for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=`hsl(${rr(10,20)},${rr(45,60)}%,${rr(30,46)}%)`;g.beginPath();g.ellipse(x*32+16,y*32+10,15,24,0,0,Math.PI);g.fill()}}))})}],
  ['Filling the bazaars',city],
  ['Climbing Pahari',landmarks],
  ['Setting the bricks',flushChunks],
  ['Rolling the asphalt',()=>{terrain();roadMeshes()}],
  ['Stringing the wires',furniture],
  ['Planting sal and palash',nature],
  ['Opening the dam gates',water],
  ['Folding the map',drawMap],
];
