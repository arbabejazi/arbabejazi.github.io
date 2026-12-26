// The landmarks of Abu Dhabi, built by hand from simple parts.
// build(api) is called once by world.js. Every landmark is written in local metres:
// a = to the right, b = toward the front, y = up. A frame turns that into world space.

export function build(api){
  const K=toolbox(api);
  api.W.screen=null;
  K.crescents=true;grandMosque(K);K.crescents=false;
  etihadTowers(K);
  louvre(K);
  emiratesPalace(K);
  capitalGate(K);bahr(K);
  qasrAlHosn(K);
  bridgeArches(K);
  qasrAlWatan(K);
  worldTradeCenter(K);
  alMaryah(K);
  yasCircuit(K);
  ferrariWorld(K);
  airport(K);
  cricketStadium(K);
  heritageVillage(K);
  mangroveWalk(K);
  bedouinCamp(K);
  duneFlag(K);
  K.flush();
}

/* ================================================================== tools */

const CEIL=[1.05,1.3,1.6];
const STONE='#f3f1ec',STONE2='#e2ded5',DOMEW='#f9f8f5',GOLD='#e3ae3c',SAND='#dcb58c',TAU=Math.PI*2;

function toolbox(api){
  const {THREE,Batch,W,H,mats,std,tex,cv,addBox,CYL8,CONE,lerp,rng}=api;
  const R=rng(971001),rr=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0];
  const K={...api,R,rr,pick};

  /* materials with a day look and a night glow; the sky code drives emissiveIntensity.
     The cache key keeps three.js from sharing one patched shader between them */
  const glow=(name,o,night)=>{const m=std({emissive:0xffffff,emissiveIntensity:0,...o});m.userData.night=night;m.customProgramCacheKey=()=>'ad_'+name;mats['ad_'+name]=m;return m};
  // replace shader chunks; vWP and vWN are the world position and normal
  const patch=(m,frag)=>{m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position;vWN=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;');
    for(const k in frag)s.fragmentShader=s.fragmentShader.replace(`#include <${k}>`,frag[k])}};

  // polished marble: fine panel joints close up, washed with cool light at night
  const marble=glow('marble',{vertexColors:true,roughness:.42,emissive:0xa9bfff},.52);
  patch(marble,{color_fragment:`#include <color_fragment>
{vec3 an=abs(vWN);vec2 q=an.y>.7?vWP.xz:vec2(an.x>an.z?vWP.z:vWP.x,vWP.y);vec2 c=q/vec2(1.5,.75);c.x+=.5*mod(floor(c.y),2.);vec2 w=fwidth(c),g=abs(fract(c-.5)-.5);
float j=max(1.-smoothstep(0.,.012+w.x,g.x),1.-smoothstep(0.,.02+w.y,g.y))*(1.-smoothstep(.12,.4,max(w.x,w.y)));float t=fract(sin(dot(floor(c),vec2(12.9,78.2)))*43758.5);
float fl=step(vColor.r,.93)*smoothstep(.96,.985,max(an.x,max(an.y,an.z)));j*=fl;t*=fl; // no joints on the domes
if(an.y<.7||vWN.y>.9)diffuseColor.rgb*=1.-.13*j-.045*t*(1.-smoothstep(.12,.5,max(w.x,w.y)));
diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,1.25,1.5),smoothstep(-.6,-.95,vWN.y));}`, // cool bounce light on ceilings
  emissivemap_fragment:`totalEmissiveRadiance*=vColor.rgb*(.55+.45*smoothstep(.4,-1.,vWN.y))*mix(1.,.6,smoothstep(8.,46.,vWP.y));`});
  const gold=glow('gold',{vertexColors:true,roughness:.24,metalness:.88,emissive:0xffb648},.42);
  // stone front with two rows of arched windows; one tile is 8 x 8 m
  const facade=glow('facade',{...archTextures(),vertexColors:true,roughness:.8},1.0);
  patch(facade,{emissivemap_fragment:'vec3 wash=totalEmissiveRadiance*vColor.rgb*vec3(.2,.21,.27);\n#include <emissivemap_fragment>\ntotalEmissiveRadiance+=wash;'}); // floodlit at night
  // tall windows filled with a gilded star lattice
  const pane=glow('pane',{...paneTextures(),vertexColors:true,roughness:.25,metalness:.2},1.05);
  // star lattice, open work
  const lattice=glow('lattice',{vertexColors:true,side:THREE.DoubleSide,alphaMap:tex(latticeCanvas(),{srgb:false}),alphaTest:.42,roughness:.5,metalness:.1,emissive:0xffd9a0},.05);
  patch(lattice,{color_fragment:'#include <color_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb*=vec3(1.3,1.85,2.7);'}); // the shaded underside stays silver
  const diagrid=glow('diagrid',{...diagridTextures(),vertexColors:true,roughness:.16,metalness:.55},.6);
  const steel=glow('steel',{vertexColors:true,roughness:.38,metalness:.25},.55);
  patch(steel,{emissivemap_fragment:`{float k=.5+.5*sin(vWP.x*.035+vWP.y*.05);totalEmissiveRadiance*=mix(vec3(.16,.34,1.),vec3(.62,.2,.95),k)*(1.15-.6*smoothstep(0.,40.,vWP.y));}`});
  const pool=poolMaterial();

  const lots={};   // one batch per material and landmark group, so far ones can be culled
  const lot=(name,mat,shadow=true)=>(lots[name]??={b:new Batch(),mat,shadow}).b;
  Object.assign(K,{glow,patch,lot,m:{marble,gold,facade,pane,lattice,diagrid,steel,pool},
    marble:lot('marble',marble),gold:lot('gold',gold),arch:lot('arch',facade),pane:lot('pane',pane,false),lattice:lot('lattice',lattice),towers:lot('towers',mats.glass)});
  K.pools=[];K.flush=()=>{poolMesh(K,K.pools);for(const n in lots){const l=lots[n],m=l.b.mesh(l.mat,l.shadow);if(m){m.geometry.computeBoundingSphere();W.group.add(m)}}};

  const cc=new Map(),C=h=>{let c=cc.get(h);if(!c)cc.set(h,c=Array.isArray(h)?new THREE.Color(...h):new THREE.Color(h));return c}; // colours are parsed once; arrays may be brighter than white

  /* a smooth sheet through a grid of points. rows go up, columns go to the right seen from outside.
     under = colour for faces that look down, which the warm ground light would turn brown */
  K.sheet=(b,rows,col,{k=1/12.8,uv,closed,both,flip,under}={})=>{
    const n=rows.length,m=rows[0].length,d=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],len=v=>Math.hypot(v[0],v[1],v[2]);
    const mid=[];{let s=0;const r=rows[n>>1];for(let j=0;j<m;j++)mid.push(j?s+=len(d(r[j],r[j-1])):0)}
    const make=s=>{const id=[];for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const p=rows[i][j],jl=j?j-1:closed?m-2:0,jh=j<m-1?j+1:closed?1:j;let du=d(rows[i][jh],rows[i][jl]);
      if(len(du)<1e-3){const q=i?i-1:1;du=d(rows[q][jh],rows[q][jl])}
      const dv=d(rows[Math.min(n-1,i+1)][j],rows[Math.max(0,i-1)][j]);
      let N=[du[1]*dv[2]-du[2]*dv[1],du[2]*dv[0]-du[0]*dv[2],du[0]*dv[1]-du[1]*dv[0]];const l=(len(N)||1)*s;N=N.map(v=>v/l);
      const t=uv?uv(i,j,p):[mid[j]*k,p[1]*k];id.push(b.vert(p[0],p[1],p[2],N[0],N[1],N[2],t[0],t[1],C(under&&N[1]<-.2?under:typeof col=='function'?col(i,j):col)))}
      for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){const a=id[i*m+j],e=a+1,f=a+m,g=f+1;s>0?b.i.push(a,e,g,a,g,f):b.i.push(a,g,e,a,f,g)}};
    make(flip?-1:1);if(both)make(flip?1:-1)};

  /* turn a little drawing into one reusable geometry */
  K.tpl=f=>{const b=new Batch();f(b);return b.mesh(null,false).geometry};

  /* local frame */
  K.frame=(x,z,ry=0)=>{const Cs=Math.cos(ry),S=Math.sin(ry),at=(a,b)=>[x+a*Cs+b*S,z-a*S+b*Cs],p3=p=>{const q=at(p[0],p[2]);return[q[0],p[1],q[1]]};
    return{x,z,ry,at,p3,
      box:(t,a,y,b,w,h,d,col,o,r=0)=>{const q=at(a,b);t.box(q[0],y,q[1],w,h,d,ry+r,col,o)},
      put:(t,g,a,y,b,col,sx=1,sy=sx,sz=sx,r=0,rx=0,rz=0)=>{const q=at(a,b);t.put(g,q[0],y,q[1],col,sx,sy,sz,ry+r,rx,rz)},
      quad:(t,a,b,c,d,col,uv)=>t.quad(p3(a),p3(b),p3(c),p3(d),col,uv),
      quad2:(t,a,b,c,d,col)=>{const q=[a,b,c,d].map(p3);t.quad(q[0],q[1],q[2],q[3],col);t.quad(q[1],q[0],q[3],q[2],col)},
      sheet:(t,rows,col,o)=>K.sheet(t,rows.map(r=>r.map(p3)),col,o),
      solid:(a,b,w,d,y0,y1,r=0)=>{const q=at(a,b);addBox(q[0],q[1],w,d,ry+r,y0,y1)}}};

  /* geometry made once */
  const lathe=K.lathe=(p,seg)=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),seg);
  K.TUBE=new THREE.CylinderGeometry(1,1,1,8,1,true).translate(0,.5,0);
  K.TUBE16=new THREE.CylinderGeometry(1,1,1,16,1,true).translate(0,.5,0);
  const ONION=[[1,0],[1.045,.14],[1.06,.3],[1.03,.48],[.95,.68],[.81,.88],[.62,1.05],[.42,1.18],[.23,1.27],[.09,1.33],[0,1.37]];
  K.DOME=lathe(ONION,32);
  K.DOMELET=lathe([0,2,4,5,6,8,10].map(i=>ONION[i]),12);
  K.CAPITAL=lathe([[.3,0],[.34,.14],[.42,.42],[.66,.8]],8);
  // finial: stacked balls, a spike and, on the mosque only, an open crescent
  const FIN=lathe([[.16,0],[.34,.2],[.09,.44],[.24,.66],[.05,.9],[.04,1.5]],7),CRES=new THREE.TorusGeometry(.26,.05,4,10,4.6).rotateZ(.86+Math.PI/2);
  K.CRES=CRES;K.finial=(x,y,z,s)=>{K.gold.put(FIN,x,y,z,GOLD,s);if(K.crescents)K.gold.put(CRES,x,y+1.76*s,z,GOLD,s)};

  /* flat-sided drum */
  K.prism=(b,x,y,z,r0,r1,h,n,col,rot=0,top=true)=>{const P=(r,i,yy)=>{const a=rot+i/n*TAU;return[x+r*Math.cos(a),yy,z-r*Math.sin(a)]};
    for(let i=0;i<n;i++){b.quad(P(r0,i,y),P(r0,i+1,y),P(r1,i+1,y+h),P(r1,i,y+h),col);if(top)b.quad(P(r1,i,y+h),P(r1,i+1,y+h),[x,y+h,z],[x,y+h,z],col)}};

  /* a bay of wall w x h with a pointed horseshoe opening of half-width a that springs at y=0 */
  const cache=new Map(),memo=(k,f)=>{let g=cache.get(k);if(!g)cache.set(k,g=f());return g};
  const arcPts=(a,Rk,n)=>{const r=a*Rk,cx=a-r,f0=-.22,f1=Math.acos((r-a)/r),o=[];for(let i=0;i<=n;i++){const t=lerp(f0,f1,i/n);o.push([cx+r*Math.cos(t),r*(Math.sin(t)-Math.sin(f0))])}o[n][0]=0;return o};
  K.archBay=(w,h,a,dep,Rk=1.3,n=6)=>memo(['a',w,h,a,dep,Rk,n].join(),()=>K.tpl(b=>{const P=arcPts(a,Rk,n),m=n>>1,Q=P.map((_,i)=>i<=m?[w/2,h*i/m]:[w/2*(1-(i-m)/(n-m)),h]),d=dep/2,z=(p,s)=>[p[0],p[1],s],f=(p,s)=>[-p[0],p[1],s],c='#fff';
    for(let i=0;i<n;i++){const p=P[i],q=Q[i],p1=P[i+1],q1=Q[i+1];
      b.quad(z(p,d),z(q,d),z(q1,d),z(p1,d),c);b.quad(f(q,d),f(p,d),f(p1,d),f(q1,d),c);
      b.quad(z(q,-d),z(p,-d),z(p1,-d),z(q1,-d),c);b.quad(f(p,-d),f(q,-d),f(q1,-d),f(p1,-d),c);
      b.quad(z(p,d),z(p1,d),z(p1,-d),z(p,-d),c);b.quad(f(p1,d),f(p,d),f(p,-d),f(p1,-d),c)}
    for(const s of[-1,1]){const x0=s>0?P[0][0]:-w/2,x1=s>0?w/2:-P[0][0];b.quad([x0,0,-d],[x1,0,-d],[x1,0,d],[x0,0,d],c)}}));
  /* the glass that fills such an opening, with straight legs below the spring line */
  K.archPane=(a,leg,Rk=1.3,n=6)=>memo(['p',a,leg,Rk,n].join(),()=>K.tpl(b=>{const P=arcPts(a,Rk,n),u=p=>[p[0]/4+.5,(p[1]+leg)/4],strip=[[a*.96,-leg],...P];
    for(let i=0;i<strip.length-1;i++){const p=strip[i],q=strip[i+1],l=[-p[0],p[1]],m=[-q[0],q[1]];b.quad([l[0],l[1],0],[p[0],p[1],0],[q[0],q[1],0],[m[0],m[1],0],'#fff',[...u(l),...u(p),...u(q),...u(m)])}}));

  /* date palm: a rough trunk and drooping fronds */
  const palm=[0,1].map(v=>K.tpl(b=>{const h=7+v*2.2,e=v?1:-1;for(let i=0;i<3;i++)b.put(K.TUBE,Math.sin(i*.6)*.12*e,h*i/3,0,i%2?'#8a6b48':'#7a5d3e',.24-.03*i,h/3,.24-.03*i);b.put(CONE,.1*e,h-.8,0,'#8f8a4a',.42,1.3,.42);
    // each frond is a folded blade: up, over and down in three narrowing lengths
    for(let i=0;i<13;i++){const t=i*2.4,lift=i<6?1.15:i<10?.45:-.1,L=3.9+(i%3)*.4,c=['#7d9f50','#6a8c44','#8fae5e'][i%3],q=(r,y,s)=>[Math.cos(t)*r-Math.sin(t)*s,h+y,Math.sin(t)*r+Math.cos(t)*s],P=[[.1,0,.1],[L*.42,lift,.42],[L*.78,lift*.55-.35,.34],[L,lift*.1-1.35,.03]];
      for(let k=0;k<3;k++)for(const s of[-1,1]){const[r0,y0,w0]=P[k],[r1,y1,w1]=P[k+1],A=q(r0,y0,0),D=q(r0,y0-w0*.45,w0*s),E=q(r1,y1-w1*.45,w1*s),G=q(r1,y1,0);s>0?b.quad(A,D,E,G,c):b.quad(D,A,G,E,c);if(k<2)s>0?b.quad(D,A,G,E,c):b.quad(A,D,E,G,c)}}}));
  K.palm=(x,z,s=1,y=H(x,z))=>{K.B.put(palm[R()*2|0],x,y-.2,z,pick(['#fff','#f2f5e4','#e6ecd6']),s,s*rr(.88,1.15),s,R()*TAU);addBox(x,z,.45,.45,0,y-1,y+6*s)};

  /* small dome on a drum, used by the hundred */
  K.domelet=(b,x,y,z,r,{col=STONE,trim=STONE2,n=12}={})=>{K.prism(b,x,y,z,r*1.12,r*1.12,r*.34,8,trim,.39);K.prism(b,x,y+r*.34,z,r,r,r*.38,n,col,0,false);b.put(CYL8,x,y+r*.66,z,trim,r*1.1,r*.12,r*1.1);b.put(K.DOMELET,x,y+r*.76,z,col==STONE?DOMEW:col,r);K.finial(x,y+r*2.1,z,r*.3)};

  /* low table of steps you can walk up */
  K.plinth=(F,t,a,b,w,d,y,n,col,step=.42,run=1.6)=>{for(let i=0;i<n;i++){const e=(n-1-i)*run*2;F.box(t,a,y-2.5,b,w+e,2.5+step*(i+1),d+e,col,{f:'fblrt'});F.solid(a,b,w+e,d+e,y-2.5,y+step*(i+1))}return y+step*n};

  /* a free-standing row of columns with arches over them */
  K.arcade=(F,t,{a0,b0,a1,b1,n,y,spring,h,open,dep=.8,col=STONE,pair=0,colR=.27,Rk=1.3})=>{
    const L=Math.hypot(a1-a0,b1-b0),w=L/n,ry=Math.atan2(-(b1-b0),a1-a0),g=K.archBay(+w.toFixed(3),h,open*w/2,dep,Rk),ux=(a1-a0)/L,uz=(b1-b0)/L;
    for(let i=0;i<=n;i++){const a=a0+ux*w*i,b=b0+uz*w*i;
      if(i<n)F.put(t,g,a+ux*w/2,y+spring,b+uz*w/2,col,1,1,1,ry);
      for(const s of pair?[-1,1]:[0]){const pa=a-uz*s*pair,pb=b+ux*s*pair;F.box(t,pa,y,pb,colR*3.1,.32,colR*3.1,STONE2,{f:'fblrt'},ry);F.put(t,K.TUBE,pa,y+.32,pb,col,colR,spring-1.2,colR);F.put(K.gold,K.CAPITAL,pa,y+spring-.98,pb,GOLD,colR/.3*.95,1,colR/.3*.95);F.box(t,pa,y+spring-.2,pb,colR*4,.22,colR*4,col,{},ry)}
      F.solid(a,b,colR*3,colR*3+pair*2,y-1,y+spring+h,ry)}};
  /* little teeth along the top of a wall */
  K.teeth=(F,t,a0,b0,a1,b1,y,col,gap=1.3,s=.75,hh=1)=>{const L=Math.hypot(a1-a0,b1-b0),n=Math.max(1,Math.round(L/gap)),ry=Math.atan2(-(b1-b0),a1-a0);for(let i=0;i<n;i++){const k=(i+.5)/n;F.box(t,lerp(a0,a1,k),y,lerp(b0,b1,k),s,hh,.3,col,{taper:.32,f:'fblr'},ry)}};
  /* block of the arched-window stone, whole tiles wide */
  K.block=(F,a,y,b,w,h,d,col,trim=STONE2,solid=true)=>{F.box(K.arch,a,y,b,w,h,d,col,{k:.125,f:'fblr'});F.box(K.B,a,y+h,b,w+.8,.55,d+.8,trim);if(solid)F.solid(a,b,w,d,y-2,y+h+.55)};
  K.lamp=(x,z,y,h=4)=>api.lampAt(K.B,x,z,y,h);
  return K;

  /* ---------------------------------------------------- canvases */
  function archTextures(){const S=1024,k=S/8,mk=bg=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,S,S);return[c,g]};
    const[c,g]=mk('#f2ede2'),[hc,h]=mk('#909090'),[ec,e]=mk('#000');api.speckle(g,S,S,5000,['#fff','#d8cdb8','#c9bda6'],.22,3);
    for(let y=0;y<16;y++){g.fillStyle='rgba(90,70,45,.13)';g.fillRect(0,y*S/16,S,2);h.fillStyle='#707070';h.fillRect(0,y*S/16,S,3)}
    const arch=(q,x,y,w,hh)=>{q.beginPath();q.moveTo(x-w/2,y);q.lineTo(x-w/2,y-hh+w*.62);q.quadraticCurveTo(x-w/2,y-hh+w*.12,x,y-hh);q.quadraticCurveTo(x+w/2,y-hh+w*.12,x+w/2,y-hh+w*.62);q.lineTo(x+w/2,y);q.closePath()};
    for(let j=0;j<2;j++)for(let i=0;i<2;i++){const x=(i+.5)*4*k,y=S-j*4*k;
      g.fillStyle='#fbf8f1';g.fillRect(x-2*k,y-4*k,.32*k,4*k);g.fillRect(x+1.68*k,y-4*k,.32*k,4*k);h.fillStyle='#e0e0e0';h.fillRect(x-2*k,y-4*k,.32*k,4*k);h.fillRect(x+1.68*k,y-4*k,.32*k,4*k);
      g.fillStyle='rgba(70,50,30,.2)';g.fillRect(x-1.68*k,y-4*k,.06*k,4*k);
      g.fillStyle='#fffdf6';g.fillRect(x-2*k,y-4*k,4*k,.3*k);h.fillStyle='#f4f4f4';h.fillRect(x-2*k,y-4*k,4*k,.3*k);g.fillStyle='rgba(70,50,30,.25)';g.fillRect(x-1.68*k,y-3.7*k,3.36*k,.07*k);
      g.fillStyle='#e7dcc6';arch(g,x,y-.42*k,2.3*k,3.1*k);g.fill();h.fillStyle='#c4c4c4';arch(h,x,y-.42*k,2.3*k,3.1*k);h.fill();
      const s=g.createLinearGradient(0,y-3.2*k,0,y);s.addColorStop(0,'#57747f');s.addColorStop(1,'#1e2f38');g.fillStyle=s;arch(g,x,y-.42*k,1.75*k,2.75*k);g.fill();h.fillStyle='#303030';arch(h,x,y-.42*k,1.75*k,2.75*k);h.fill();
      if((i+j)%2==0||j){e.fillStyle=['#ffd69a','#ffe3b8','#ffc987'][i+j];arch(e,x,y-.42*k,1.75*k,2.75*k);e.fill()}
      const bars=(q,col,lw)=>{q.strokeStyle=col;q.lineWidth=lw;q.beginPath();q.moveTo(x,y-.42*k);q.lineTo(x,y-3.1*k);for(const t of[1.1,1.9]){q.moveTo(x-.87*k,y-t*k);q.lineTo(x+.87*k,y-t*k)}q.stroke()};bars(g,'#efe6d2',5);bars(h,'#a0a0a0',5);bars(e,'#000',6);
      g.fillStyle='#f7f1e4';g.fillRect(x-1.2*k,y-.5*k,2.4*k,.16*k);h.fillStyle='#eee';h.fillRect(x-1.2*k,y-.5*k,2.4*k,.16*k)}
    return{map:tex(c),bumpMap:tex(hc,{srgb:false}),bumpScale:4,emissiveMap:tex(ec)}}
  // eight-point stars joined by crosses: two overlaid square nets
  function starGrid(g,S,n,lw,col){const q=S/n;g.strokeStyle=col;g.lineWidth=lw;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i+.5)*q,y=(j+.5)*q,r=q*.36;g.strokeRect(x-r*.72,y-r*.72,r*1.44,r*1.44);g.beginPath();for(let a=0;a<4;a++){const t=a*Math.PI/2;g[a?'lineTo':'moveTo'](x+Math.cos(t)*r*1.02,y+Math.sin(t)*r*1.02)}g.closePath();g.stroke();
      g.beginPath();for(const[dx,dy]of[[1,0],[0,1],[-1,0],[0,-1]]){g.moveTo(x+dx*r*1.02,y+dy*r*1.02);g.lineTo(x+dx*q/2,y+dy*q/2)}g.stroke()}}
  function paneTextures(){const S=512,mk=(bg,ln)=>cv(S,S,g=>{const s=g.createLinearGradient(0,0,S,S);bg.forEach((c,i)=>s.addColorStop(i/(bg.length-1),c));g.fillStyle=s;g.fillRect(0,0,S,S);starGrid(g,S,5,9,ln)});
    return{map:tex(mk(['#35606f','#1f3f52','#3a6a70'],'#d8b25c')),emissiveMap:tex(mk(['#ffd592','#ffbf6b','#ffe0ab'],'#1a0f04'))}}
  function latticeCanvas(){return cv(1024,1024,(g,S)=>{g.fillStyle='#000';g.fillRect(0,0,S,S);g.strokeStyle='#fff';
    // each family of lines repeats exactly across the tile
    const lines=(dx,dy,n,lw,o=0)=>{g.lineWidth=lw;for(let i=-n*3;i<=n*4;i++){const t=(i+o)*S/n,x=dy?t:0,y=dy?0:t;g.beginPath();g.moveTo(x-dx*S*3,y-dy*S*3);g.lineTo(x+dx*S*3,y+dy*S*3);g.stroke()}};
    lines(1,0,4,30);lines(0,1,4,30);lines(1,1,4,24,.5);lines(1,-1,4,24,.5);lines(1,2,4,13,.25);lines(-1,2,4,13,.25);lines(2,1,2,13,.25);lines(-2,1,2,13,.25);lines(1,0,8,9,.5);lines(0,1,8,9,.5)})}
  function diagridTextures(){const S=512,q=S/4,cell=(g,f)=>{for(let j=-1;j<9;j++)for(let i=-1;i<5;i++){const x=(i+(j%2?.5:0))*q+q/2,y=j*q/2;f(y,((i+8)%4)*31+((j+8)%8)*17);g.beginPath();g.moveTo(x,y-q/2);g.lineTo(x+q/2,y);g.lineTo(x,y+q/2);g.lineTo(x-q/2,y);g.closePath();g.fill();g.stroke()}},rnd=n=>{const t=Math.sin(n*12.98)*43758.5;return t-Math.floor(t)};
    const map=cv(S,S,g=>{g.strokeStyle='#dde4e8';g.lineWidth=9;cell(g,(y,n)=>{const v=rnd(n)*34|0,s=g.createLinearGradient(0,y-q/2,0,y+q/2);s.addColorStop(0,`rgb(${118+v},${156+v},${176+v})`);s.addColorStop(1,`rgb(${58+v},${92+v},${116+v})`);g.fillStyle=s})});
    const em=cv(S,S,g=>{g.strokeStyle='#0a0f18';g.lineWidth=10;cell(g,(y,n)=>{g.fillStyle=rnd(n+3)<.4?['#ffd9a0','#ffe9c8','#cfe2ff'][n%3]:'#05070a'})});return{map:tex(map),emissiveMap:tex(em)}}

  /* still water that mirrors the wall beside it: each pool vertex knows the wall it faces */
  function poolMaterial(){const m=glow('pool',{color:'#1b6f93',roughness:.05,envMapIntensity:.6,emissive:0x1c5f9c},.22),t0=performance.now();
    m.onBeforeCompile=s=>{s.uniforms.uNight={get value(){return m.emissiveIntensity/.22}};s.uniforms.uT={get value(){return(performance.now()-t0)/1000}};
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 wall;attribute vec2 bay;varying vec4 vWall;varying vec2 vBay;varying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position;vWall=wall;vBay=bay;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight,uT;varying vec4 vWall;varying vec2 vBay;varying vec3 vWP;')
      .replace('#include <opaque_fragment>',`{vec3 V=normalize(vWP-cameraPosition);vec2 rp=vec2(sin(vWP.x*3.1+uT*.9)+sin(vWP.z*4.3-uT*.7),sin(vWP.z*3.7+uT*.8)+sin(vWP.x*5.1+uT*.6))*.004;vec3 Rf=reflect(V,normalize(vec3(rp.x,1.,rp.y)));
float dn=dot(Rf.xz,vWall.xy),F=clamp(.16+.84*pow(1.-clamp(-V.y,0.,1.),3.),0.,1.);
if(vBay.x>0.&&dn>.001){float t=(vWall.z-dot(vWP.xz,vWall.xy))/dn,h=t*Rf.y;if(t>0.&&h<vBay.x){vec2 q=vWP.xz+Rf.xz*t;float u=dot(q,abs(vWall.yx))-vWall.w;u=abs(fract(u/vBay.y)-.5)*vBay.y;float sp=vBay.x*.52,a=vBay.y*.39;
float op=h<sp?a:a*sqrt(max(0.,1.-pow((h-sp)/(vBay.x*.24),1.6)));float e=min(fwidth(u),1.)+.05,hole=(1.-smoothstep(op-e,op+e,u))*step(h,sp+vBay.x*.24);
vec3 sunL=vec3(0.);
#if NUM_DIR_LIGHTS>0
sunL=directionalLights[0].color*max(dot((viewMatrix*vec4(-vWall.x,0.,-vWall.y,0.)).xyz,directionalLights[0].direction),0.)*.3;
#endif
vec3 w=vec3(.95,.94,.92)*(sunL+vec3(.42,.47,.55)*(1.-uNight*.9)+uNight*vec3(.3,.37,.6));w=mix(w,vec3(.07,.2,.27)*(.4+sunL+(1.-uNight)*.5),hole);outgoingLight=mix(outgoingLight,w,F*.82);}}}
#include <opaque_fragment>`)};return m}
}

/* pools share one mesh: list of [x,z,w,d,y, nx,nz,plane,offset,top,bay]; the last six describe the wall they mirror */
function poolMesh(K,list){const {THREE,W}=K,p=[],n=[],w=[],b=[],ix=[];for(const[x,z,ww,d,y,nx=0,nz=0,pl=0,off=0,top=0,bay=5]of list){const o=p.length/3;for(const[s,t]of[[-1,1],[1,1],[1,-1],[-1,-1]]){p.push(x+s*ww/2,y,z+t*d/2);n.push(0,1,0);w.push(nx,nz,pl,off);b.push(top,bay)}ix.push(o,o+1,o+2,o,o+2,o+3)}
  const g=new THREE.BufferGeometry();for(const[k,a,s]of[['position',p,3],['normal',n,3],['wall',w,4],['bay',b,2]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));g.setIndex(ix);const m=new THREE.Mesh(g,K.m.pool);m.receiveShadow=true;m.matrixAutoUpdate=false;W.group.add(m)}

/* ================================================================== Sheikh Zayed Grand Mosque */
function grandMosque(K){
  const X=560,Z=560,{THREE,H,W,marble:M,gold:Au,pane:Pn,B,prism,std,tex,cv}=K,F=K.frame(X,Z),g0=H(X,Z),pools=K.pools;
  const Y=K.plinth(F,M,0,0,196,138,g0,2,'#efede7',.4,1.8);
  /* extents: court arcades a -88..7, b +-55; prayer hall a 7..87, b +-50 */
  const BAY=5,T0=5.4,AH=4.5,TOP=T0+AH;
  // outer arcade and inner arcade round the court, on paired columns
  const outer=[[-88,-55,7,-55,19],[7,55,-88,55,19],[-88,55,-88,-55,21]],inner=[[-78,-45,2,-45,16],[2,45,-78,45,16],[-78,45,-78,-45,17]];
  for(const[a0,b0,a1,b1,n]of outer)K.arcade(F,M,{a0,b0,a1,b1,n,y:Y,spring:T0,h:AH,open:.76,dep:1,pair:.42});
  for(const[a0,b0,a1,b1,n]of inner)K.arcade(F,M,{a0,b0,a1,b1,n,y:Y,spring:T0,h:AH,open:.76,dep:.9,pair:.4});
  // roofs, cornices and parapets
  const roof=(a0,b0,a1,b1)=>{const w=a1-a0,d=b1-b0,a=(a0+a1)/2,b=(b0+b1)/2;F.box(M,a,Y+TOP,b,w+1.4,.5,d+1.4,STONE);F.box(M,a,Y+TOP+.5,b,w+2,.35,d+2,STONE2);F.solid(a,b,w+1.4,d+1.4,Y+TOP-.2,Y+TOP+.85)};
  roof(-88,-55,7,-45);roof(-88,45,7,55);roof(-88,-45,-78,45);
  for(const[a0,b0,a1,b1]of[...outer,...inner])K.teeth(F,M,a0,b0,a1,b1,Y+TOP+.85,STONE,1.25,.8,.95);
  // domes on the arcades
  const small=(a,b,y,r)=>{const q=F.at(a,b);K.domelet(M,q[0],y,q[1],r)};
  for(let i=0;i<9;i++)for(const s of[-1,1])if(!(i==4&&s<0))small(-73+i*8.4,s*50,Y+TOP+.85,2.75);
  for(let i=0;i<9;i++)if(i!=4)small(-83,-38+i*9.5,Y+TOP+.85,2.75);

  /* prayer hall */
  const h=15.5;F.box(M,47,Y-.5,0,80,h+.5,100,STONE,{f:'fblr'});F.box(M,47,Y+h,0,81.6,.6,101.6,STONE2);F.box(M,47,Y+h+.6,0,80.4,.3,100.4,STONE);F.solid(47,0,80,100,Y-1,Y+h+.9);
  for(const[a0,b0,a1,b1]of[[7,-50,87,-50],[87,50,7,50],[7,50,7,-50],[87,-50,87,50]])K.teeth(F,M,a0,b0,a1,b1,Y+h+.9,STONE,1.6,1.05,1.35);
  F.box(M,47,Y,0,80.7,1,100.7,STONE2,{f:'fblrt'});F.box(M,47,Y+11.9,0,80.5,.35,100.5,STONE2);
  // tall windows between slim pilasters
  const wall=(a0,b0,a1,b1,n)=>{const L=Math.hypot(a1-a0,b1-b0),w=L/n,ry=Math.atan2(-(b1-b0),a1-a0),ux=(a1-a0)/L,uz=(b1-b0)/L,nx=-uz,nz=ux,fr=K.archBay(+w.toFixed(3),5.3,w*.29,.5,1.35),pn=K.archPane(w*.29,5.6,1.35);
    for(let i=0;i<=n;i++){const a=a0+ux*w*i,b=b0+uz*w*i;F.box(M,a+nx*.2,Y+1,b+nz*.2,1,14.5,.9,STONE,{},ry);if(i==n)continue;const ca=a+ux*w/2,cb=b+uz*w/2;
      F.put(M,fr,ca+nx*.27,Y+6.6,cb+nz*.27,STONE,1,1,1,ry);for(const s of[-1,1])F.box(M,ca+ux*s*w*.395+nx*.27,Y+1,cb+uz*s*w*.395+nz*.27,w*.21,5.6,.5,STONE,{f:'fblr'},ry);
      F.put(Pn,pn,ca+nx*.05,Y+6.6,cb+nz*.05,'#fff',1,1,1,ry);F.box(Au,ca+nx*.45,Y+12.45,cb+nz*.45,w*.5,.16,.12,GOLD,{},ry)}};
  wall(87,-50,7,-50,10);wall(7,50,87,50,10);wall(87,50,87,-50,12);
  // portico of taller arches between the court and the hall, with a great doorway
  for(const[b0,b1]of[[45,9],[-9,-45]])K.arcade(F,M,{a0:2,b0,a1:2,b1,n:6,y:Y,spring:7.2,h:5.2,open:.72,dep:1,pair:.42,colR:.34});
  for(const s of[-1,1]){F.box(M,4.3,Y+12.4,s*27.5,6,.6,37,STONE);F.box(M,4.3,Y+13,s*27.5,6.6,.35,37.4,STONE2);
    for(let i=0;i<5;i++){const cb=s*(13+i*7.2);F.put(Pn,K.archPane(1.7,4.6),6.93,Y+5.4,cb,'#fff',1,1,1,-Math.PI/2);F.put(M,K.archBay(5,4.4,1.7,.4),6.85,Y+5.4,cb,STONE,1,1,1,-Math.PI/2);for(const t of[-1,1])F.box(M,6.85,Y,cb+t*2.1,.4,5.4,.8,STONE)}}
  F.put(M,K.archBay(17,9.4,6.2,5,1.28,10),1.6,Y+8.6,0,STONE,1,1,1,-Math.PI/2);
  for(const s of[-1,1]){F.box(M,1.6,Y,s*7.35,5,8.6,2.3,STONE);F.solid(1.6,s*7.35,5,2.3,Y-1,Y+18);F.box(M,-1.1,Y,s*8.1,.5,17.8,.9,STONE2);F.put(M,K.TUBE16,-1.2,Y,s*9.2,STONE,.75,19.4,.75);const q=F.at(-1.2,s*9.2);prism(M,q[0],Y+19.4,q[1],.8,1.15,.6,10,STONE2);K.domelet(M,q[0],Y+20,q[1],.95)}
  F.box(M,1.6,Y+18,0,6,.7,19.4,STONE2);F.box(M,1.6,Y+18.7,0,5.2,.4,18.4,STONE);K.teeth(F,M,-1,9,-1,-9,Y+19.1,STONE,1.3,.85,1.2);F.box(Au,-1.02,Y+16.9,0,.14,.3,15.4,GOLD);
  F.put(Pn,K.archPane(5,7.4,1.28,10),6.7,Y+7.4,0,'#fff',1,1,1,-Math.PI/2);F.solid(4.3,0,6,18,Y+15,Y+19.1);

  /* domes over the hall: square base with teeth, eight-sided plinth, windowed drum, dome */
  const great=(a,b,y,r,base,bh,dh,win)=>{const q=F.at(a,b),x=q[0],z=q[1],e=base/2;F.box(M,a,y,b,base,bh,base,STONE);F.box(M,a,y+bh,b,base+1,.4,base+1,STONE2);
    for(const[p,s,t,u]of[[-e,e,e,e],[e,e,e,-e],[e,-e,-e,-e],[-e,-e,-e,e]])K.teeth(F,M,a+p,b+s,a+t,b+u,y+bh+.4,STONE,1.6,.9,.9);
    grandDome(K,x,y+bh+.4,z,r,{col:'#f8f7f3',trim:STONE2,win,h:dh,frames:true});return y+bh+.4};
  const top=Y+h+.9,by=great(47,0,top,12,31,3.6,5.6,20);for(const s of[-1,1])great(47,s*33,top,8.2,21,1.8,4.4,16);
  for(const s of[-1,1]){for(const t of[-1,1])small(47+s*13,t*13,by,1.9);for(let i=0;i<8;i++)small(12+i*10,s*46.6,top,2.2);for(const a of[24,70])small(a,s*19,top,2.7)}
  for(const a of[12,82])for(let i=-3;i<=3;i++)small(a,i*11.4,top,2.5);

  /* minarets */
  const parts=[new K.Batch(),new K.Batch()];minaret(K,...parts);const mg=parts.map(b=>b.mesh(null,false).geometry);
  for(const[a,b]of[[-84.5,-51.5],[-84.5,51.5],[3.5,-51.5],[3.5,51.5]]){F.put(M,mg[0],a,Y,b,'#fff');F.put(Au,mg[1],a,Y,b,'#fff');F.solid(a,b,6.4,6.4,Y-1,Y+22);F.solid(a,b,4.4,4.4,Y+22,Y+56)}

  /* gate houses in the north and west arcades */
  const gate=(a,b,ry)=>{const q=F.at(a,b),N=K.frame(q[0],q[1],ry);N.put(M,K.archBay(12,7.2,4,4.4,1.28,10),0,Y+6.4,1.6,STONE);for(const s of[-1,1]){N.box(M,s*5,Y,1.6,2,6.4,4.4,STONE);N.solid(s*5,1.6,2,4.4,Y-1,Y+14);N.box(M,s*5,Y,3.95,1.3,13,.3,STONE2)}
    N.box(M,0,Y+13.6,1.6,13,.6,5.4,STONE2);K.teeth(N,M,-6,4,6,4,Y+14.2,STONE,1.2,.8,1.05);N.box(Au,0,Y+12.7,3.86,10.8,.22,.1,GOLD);N.solid(0,1.6,13,5.4,Y+12.6,Y+14.2);const c=N.at(0,-1.6);prism(M,c[0],Y+13,c[1],5.6,5.6,2.2,8,STONE,.39);K.domelet(M,c[0],Y+15,c[1],4.4,{n:16})};
  gate(-40.5,-55,Math.PI);gate(-88,0,-Math.PI/2);

  /* court floor: white marble with coloured vines growing in from the edges */
  {const t=tex(cv(1536,1728,g=>{g.scale(1.5,1.5);courtyard(K,g,1024,1152)}),{rep:false}),q=F.at(-38,0),me=new THREE.Mesh(new THREE.PlaneGeometry(78.6,88.4).rotateX(-Math.PI/2),std({map:t,roughness:.3}));me.position.set(q[0],Y+.03,q[1]);me.receiveShadow=true;W.group.add(me)}

  /* reflecting pools beside the arcades and the hall */
  const pool=(a,b,w,d,nx,nz,plane,off,topH,bay)=>{const q=F.at(a,b);pools.push([q[0],q[1],w,d,Y+.22,nx,nz,plane,off,topH,bay]);for(const s of[-1,1]){F.box(M,a,Y,b+s*(d/2+.2),w+.8,.32,.4,'#dcdad4');F.box(M,a+s*(w/2+.2),Y,b,.4,.32,d,'#dcdad4')}};
  for(const s of[-1,1]){if(s<0){pool(-68.5,-62.5,39,8,0,1,Z-55,X-88,TOP+.8,BAY);pool(-13,-62.5,38,8,0,1,Z-55,X-88,TOP+.8,BAY)}else pool(-40.5,62.5,93,8,0,-1,-(Z+55),X-88,TOP+.8,BAY);
    pool(50,s*60,72,13,0,-s,-s*(Z+s*50),X+7,h+1,8);pool(-93.6,s*31,5,46,1,0,X-88,Z-55,TOP+.8,110/21)}

  /* the approach from the north, with palms and lamps */
  F.box(B,-40.5,g0-1.5,-92,26,1.56,42,'#e9e5da');
  for(const s of[-1,1]){for(let i=0;i<4;i++){const q=F.at(-40.5+s*10.5,-79-i*9.5);K.palm(q[0],q[1],1)}for(const b of[-76,-96]){const q=F.at(-40.5+s*6.5,b);K.lamp(q[0],q[1],g0+.05,4.5)}}
  for(let i=0;i<9;i++){const a=-6+i*10.6,q=F.at(a,-78);if(Math.hypot(a,78)<122)K.palm(q[0],q[1],1);const e=-90+i*20.5,p=F.at(e,79);if(Math.hypot(e,79)<122)K.palm(p[0],p[1],1)}
  for(const[a,b]of[[-60,-67.8],[-20,-67.8],[14,-67.8],[60,-67.8],[-60,67.8],[0,67.8],[60,67.8],[-97,60],[-97,-60],[96.5,30],[96.5,-30]]){const q=F.at(a,b);K.lamp(q[0],q[1],Y,4)}
  for(const s of[-1,1])for(let i=0;i<4;i++){const q=F.at(-70+i*20,s*50);W.lamps.push([q[0],Y+7.6,q[1],-99,1])}
}
/* a big dome on its drum; h = drum height */
function grandDome(K,x,y,z,r,{col,trim,win=16,h=r*.45,lot=K.marble,fin=.24,frames}){const h0=h*.3,h1=h*.7,d=r*1.02,aw=d*Math.PI/win*.52,pn=K.archPane(aw,h*.28),fr=frames&&K.archBay(+(aw*3).toFixed(3),h*.36,aw,.35);
  K.prism(lot,x,y,z,r*1.2,r*1.2,h0,8,trim,Math.PI/8);K.prism(lot,x,y+h0,z,d,d,h1,win,col,0,false);
  for(let i=0;i<win;i++){const t=(i+.5)/win*TAU,q=d*Math.cos(Math.PI/win)+.06,yy=y+h0+h*.34;K.pane.put(pn,x+Math.cos(t)*q,yy,z-Math.sin(t)*q,'#fff',1,1,1,t+Math.PI/2);if(fr)lot.put(fr,x+Math.cos(t)*(q+.05),yy,z-Math.sin(t)*(q+.05),col,1,1,1,t+Math.PI/2)}
  const y1=y+h;lot.put(K.TUBE16,x,y1-.25,z,trim,r*1.1,.5,r*1.1);K.prism(lot,x,y1+.25,z,r*1.1,r*1.02,.35,24,col);lot.put(K.DOME,x,y1+.5,z,col,r);
  for(let i=0;i<24;i++){const t=i/24*TAU;lot.box(x+Math.cos(t)*r*1.035,y1+.5,z-Math.sin(t)*r*1.035,r*.17,r*.17,.18,t+Math.PI/2,trim,{taper:.25,f:'fblr'})} // carved hem
  K.finial(x,y1+.5+r*1.35,z,r*fin)}
/* one minaret at the origin: square, octagonal and round stages, then a lantern. 55 m */
function minaret(K,M,Au){
  const {prism,TUBE16}=K;M.box(0,-.3,0,6.8,1.5,6.8,0,STONE2);M.box(0,1.2,0,5.6,19.6,5.6,0,STONE);
  for(const s of[-1,1])for(const t of[-1,1])M.box(s*2.6,1.2,t*2.6,.9,19.6,.9,0,STONE);
  const bay=K.archBay(4.2,2.7,1.15,.3,1.35),pn=K.archPane(1.15,3.2,1.35);
  for(let f=0;f<4;f++){const r=f*Math.PI/2,sx=Math.sin(r),cz=Math.cos(r);for(const y of[2.6,11.4]){const o=2.95;M.put(bay,sx*o,y+4,cz*o,STONE,1,1,1,r);for(const s of[-1,1])M.box(sx*o+cz*s*1.62,y+.5,cz*o-sx*s*1.62,.96,3.5,.3,r,STONE);M.box(sx*o,y+6.7,cz*o,4.4,.4,.45,r,STONE2);M.put(pn,sx*2.83,y+4,cz*2.83,'#cfd6e2',1,1,1,r)}}
  // flared gallery with a railing
  const gallery=(y,r,n,rot)=>{prism(M,0,y,0,r,r+.45,.5,n,STONE,rot,false);prism(M,0,y+.5,0,r+.45,r+.95,.5,n,STONE2,rot,false);prism(M,0,y+1,0,r+1.05,r+1.05,.3,n,STONE,rot);const q=r+1,m=n==4?20:16;for(let i=0;i<m;i++){const a=i/m*TAU+rot,k=n==4?q*Math.SQRT1_2/Math.max(Math.abs(Math.cos(a-rot-Math.PI/4+Math.PI/4+Math.PI/4)),Math.abs(Math.sin(a-rot+Math.PI/4))):q*.96;M.box(Math.cos(a)*k,y+1.3,-Math.sin(a)*k,.22,.95,.22,0,STONE,{f:'fblr'})}prism(M,0,y+2.2,0,r+1.05,r+1.05,.18,n,STONE2,rot)};
  gallery(20.8,3.95,4,Math.PI/4);
  prism(M,0,22.1,0,2.35,2.25,11.6,8,STONE,Math.PI/8);for(let i=0;i<8;i++){const a=i/8*TAU+Math.PI/8,b=i/8*TAU;M.box(Math.cos(a)*2.28,22.1,-Math.sin(a)*2.28,.3,11.6,.3,a,STONE);for(const y of[25.8,30])M.put(K.archPane(.42,2.2),Math.cos(b)*2.19,y,-Math.sin(b)*2.19,'#b9c0cc',1,1,1,b+Math.PI/2)}
  gallery(33.6,2.2,8,Math.PI/8);
  M.put(TUBE16,0,34.9,0,STONE,1.62,9.2,1.62);for(let i=0;i<5;i++)M.put(TUBE16,0,36.4+i*1.6,0,STONE2,1.72,.22,1.72);
  gallery(43.9,1.6,16,0);
  M.put(TUBE16,0,45.2,0,STONE,.75,3.8,.75);for(let i=0;i<8;i++){const a=i/8*TAU;M.put(K.TUBE,Math.cos(a)*1.4,45.2,Math.sin(a)*1.4,STONE,.15,3.5,.15);Au.put(K.CAPITAL,Math.cos(a)*1.4,48.4,Math.sin(a)*1.4,GOLD,.45)}
  prism(M,0,48.75,0,1.6,1.95,.5,16,STONE2);Au.put(K.DOMELET,0,49.25,0,GOLD,1.5,1.7,1.5);Au.put(K.lathe([[.3,0],[.45,.3],[.12,.7],[.32,1.05],[.08,1.4],[.2,1.7],[.05,2],[.03,3.1]],8),0,51.5,0,GOLD,1);Au.put(K.CRES,0,54.9,0,GOLD,1.3);
}
function courtyard(K,g,w,h){
  const R=K.rng(5150),rr=(a,b)=>a+R()*(b-a);g.fillStyle='#f4f2ec';g.fillRect(0,0,w,h);g.strokeStyle='rgba(150,145,135,.22)';g.lineWidth=1;for(let i=0;i<=29;i++){g.beginPath();g.moveTo(i*w/26,0);g.lineTo(i*w/26,h);g.moveTo(0,i*h/29);g.lineTo(w,i*h/29);g.stroke()}
  const leaf=(x,y,a,l,c)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.45,-l*.32,l,0);g.quadraticCurveTo(l*.45,l*.32,0,0);g.fill();g.restore()};
  const flower=(x,y,r,c,c2)=>{const n=6+(R()*3|0),o=R()*6;for(let i=0;i<n;i++){g.save();g.translate(x,y);g.rotate(o+i/n*TAU);g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(r*.3,-r*.55,r*.95,-r*.5,r,0);g.bezierCurveTo(r*.95,r*.5,r*.3,r*.55,0,0);g.fill();g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=r*.04;g.stroke();g.fillStyle=c2;g.beginPath();g.ellipse(r*.45,0,r*.25,r*.09,0,0,7);g.fill();g.restore()}g.fillStyle='#d9a63c';g.beginPath();g.arc(x,y,r*.2,0,7);g.fill()};
  const tones=[['#b23a4a','#7a1d30'],['#5a6fae','#33457f'],['#c9793c','#8f4a1e'],['#8a5a9a','#5b3569'],['#c4586e','#8a2f45'],['#d8a63f','#a5742a']];
  const vine=(p,s)=>{let L=null;const n=46,at=(t,i)=>{const u=1-t;return u*u*u*p[0][i]+3*u*u*t*p[1][i]+3*u*t*t*p[2][i]+t*t*t*p[3][i]};g.strokeStyle='#5d7a45';g.lineCap='round';g.lineWidth=7*s;g.beginPath();for(let i=0;i<=n;i++)g[i?'lineTo':'moveTo'](at(i/n,0),at(i/n,1));g.stroke();
    for(let i=1;i<=n;i++){const x=at(i/n,0),y=at(i/n,1);if(L&&i%2){const a=Math.atan2(y-L[1],x-L[0]);for(const q of[-1,1])leaf(x,y,a+q*rr(.6,1.2),rr(24,48)*s,['#6d8f4e','#4f7440','#8aa860'][R()*3|0])}L=[x,y];if(i%11==0)flower(x+rr(-14,14),y+rr(-14,14),rr(38,66)*s,...tones[R()*tones.length|0])}};
  // mirrored gardens along the edges, open white in the middle
  const half=()=>{vine([[0,h*.06],[w*.3,h*.02],[w*.12,h*.3],[w*.42,h*.2]],1.15);vine([[0,h*.3],[w*.2,h*.2],[w*.16,h*.5],[w*.34,h*.42]],1);vine([[w*.1,0],[w*.4,h*.12],[w*.6,h*.02],[w*.62,h*.2]],1);vine([[w,h*.1],[w*.74,h*.03],[w*.86,h*.3],[w*.66,h*.27]],1.1);vine([[w,h*.36],[w*.82,h*.26],[w*.9,h*.48],[w*.76,h*.42]],.9)};
  half();g.save();g.translate(0,h);g.scale(1,-1);half();g.restore();for(let i=0;i<10;i++){const a=i/10*TAU;leaf(w*.5+Math.cos(a)*46,h*.5+Math.sin(a)*46,a,44,i%2?'#6d8f4e':'#4f7440')}flower(w*.5,h*.5,56,'#b23a4a','#7a1d30');
  g.strokeStyle='#9aa88c';g.lineWidth=5;g.strokeRect(9,9,w-18,h-18);g.strokeStyle='#c9a24a';g.lineWidth=2;g.strokeRect(17,17,w-34,h-34)}

/* ================================================================== curved glass towers */
/* lens plan: two curved faces that meet at sharp edges, top cut in a sweep */
function sailTower(K,F,{a,b,ry=0,L,T,h,cut=.2,lean=1,back=.45,seg=12,rows=12,tint=[1.55,1.7,1.85]}){
  const q=F.at(a,b),N=K.frame(q[0],q[1],F.ry+ry),y0=K.H(q[0],q[1]),G=K.G,up=s=>h*(1-cut*Math.pow(1-(s*lean*.5+.5),1.7));
  const pt=(s,side,t)=>{const k=(1+.07*Math.sin(t*3.1))*(1-.16*t*t),d=Math.pow(Math.max(0,1-s*s),.8);return[s*L/2*k,y0-.5+t*(up(s)+.5),(side>0?T*d:-T*back*d)*k]};
  for(const side of[1,-1]){const g=[];for(let i=0;i<=rows;i++){const r=[];for(let j=0;j<=seg;j++)r.push(pt((j/seg*2-1)*side,side,i/rows));g.push(r)}N.sheet(K.towers,g,tint)}
  for(let j=0;j<seg;j++){const s=j/seg*2-1,e=(j+1)/seg*2-1;const c=[pt(s,1,1),pt(e,1,1),pt(e,-1,1),pt(s,-1,1)];if(!j)c.push(c.shift());N.quad(K.B,...c,'#dfe6ea')}
  // bright blades down both edges, rising past the roof
  for(const e of[-1,1])for(let i=0;i<rows;i++){const p=pt(e,1,i/rows),r=pt(e,1,(i+1)/rows),o=e*.9,w=.35;if(i==rows-1)r[1]+=2.2;for(const z of[w,-w]){const c=[[p[0]-e*.5,p[1],z],[p[0]+o,p[1],z],[r[0]+o,r[1],z],[r[0]-e*.5,r[1],z]];e*z>0?N.quad(G,...c,'#e8eef2'):N.quad(G,c[1],c[0],c[3],c[2],'#e8eef2')}N.quad(G,[p[0]+o,p[1],e*w],[p[0]+o,p[1],-e*w],[r[0]+o,r[1],-e*w],[r[0]+o,r[1],e*w],'#f4f8fa')}
  const c=(T-T*back)*.35;N.solid(0,c,L*.62,T*(1+back)*.86,y0-1,y0+h*.9);N.solid(0,c*.6,L*.94,T*(1+back)*.45,y0-1,y0+h*.85);return y0}

function etihadTowers(K){
  const F=K.frame(-850,-60,Math.PI),{B,H,lerp}=K,y=H(-850,-60);
  for(const[a,b,ry,h,L,lean]of[[-37,-4,.62,107,25,-1],[-18,-17,.3,125,27,-1],[7,-21,0,114,27,1],[30,-13,-.34,97,25,1],[43,9,-.75,90,22,1]])sailTower(K,F,{a,b,ry,h,L,T:10.5,lean,cut:.17});
  // shared podium: a low curved glass hall with a white roof, and a forecourt with palms
  const arc=(r,t)=>[Math.sin(t)*r*1.35,-14+Math.cos(t)*r],n=16,ang=j=>lerp(-.95,.95,j/n),face=[-1,7.5].map(yy=>{const r=[];for(let j=0;j<=n;j++){const p=arc(34,ang(j));r.push([p[0],y+yy,p[1]])}return r});F.sheet(K.towers,face,[1.4,1.5,1.6]);
  for(let j=0;j<n;j++){const s=ang(j),e=ang(j+1),P=(r,t,yy)=>{const p=arc(r,t);return[p[0],y+yy,p[1]]};F.quad(B,P(36.5,s,7.6),P(36.5,e,7.6),P(36.5,e,8.6),P(36.5,s,8.6),'#f4f3ee');F.quad(B,P(36.5,s,8.6),P(36.5,e,8.6),P(14,e,8.6),P(14,s,8.6),'#e4e2da');F.quad(B,P(36.5,e,7.6),P(36.5,s,7.6),P(14,s,7.6),P(14,e,7.6),'#cfd0cc');
    const m=arc(24,(s+e)/2);F.solid(m[0],m[1],8,21,y-1,y+8.6,(s+e)/2*.8);if(j%2==0){const c=arc(35.6,s);F.put(B,K.CYL8,c[0],y-.5,c[1],'#f4f3ee',.3,8.2,.3)}}
  for(let i=0;i<7;i++){const p=arc(42,-.8+i*.265),q=F.at(p[0],p[1]);if(Math.hypot(p[0],p[1])<57)K.palm(q[0],q[1],.95)}for(const a of[-22,0,22]){const q=F.at(a,33);K.lamp(q[0],q[1],y,6)}
}

/* ring-plan tower with a soft triangle or oval outline and a tilted crown */
function ringTower(K,F,{a,b,ry=0,rx,rz,h,tri=0,cut=.1,seg=28,rows=14,tint=[1.5,1.62,1.72]}){
  const q=F.at(a,b),N=K.frame(q[0],q[1],F.ry+ry),y0=K.H(q[0],q[1]);
  const pt=(th,t,o=0,lift=0)=>{const k=(1+.05*Math.sin(t*3.1)-.1*t*t)*(1+tri*Math.cos(3*th)),top=h*(1-cut*(1+Math.cos(th-.6))/2);return[Math.cos(th)*(rx*k+o),y0-.5+t*(top+.5)+lift,-Math.sin(th)*(rz*k+o)]},ring=(t,o,l,n=seg)=>{const r=[];for(let j=0;j<=n;j++)r.push(pt(j/n*TAU,t,o,l));return r};
  const g=[];for(let i=0;i<=rows;i++)g.push(ring(i/rows));N.sheet(K.towers,g,tint,{closed:true});
  const c=[ring(1,.35,-.6),ring(1,.35,1.6)],m=[0,y0+h*(1-cut/2)+1.2,0];N.sheet(K.G,c,'#e8edf0',{closed:true});for(let j=0;j<seg;j++)N.quad(K.B,c[1][j],c[1][j+1],m,m,'#cdd5d9');
  N.solid(0,0,rx*1.45,rz*1.45,y0-1,y0+h);N.solid(0,0,rx*1.9,rz*.9,y0-1,y0+h*.96);N.solid(0,0,rx*.9,rz*1.9,y0-1,y0+h*.96);return{N,ring}}

function worldTradeCenter(K){
  const X=-300,Z=-520,F=K.frame(X,Z),{B,H,lattice:Lt}=K,y=H(X,Z);
  // two smooth towers wrapped in pale sun-shading bands
  for(const[o,h]of[[{a:-18,b:-14,ry:.4,rx:15,rz:12,tri:.07,cut:.1,rows:18},150],[{a:24,b:-20,ry:-.5,rx:13,rz:11,tri:.08,cut:.13},110]]){const t=ringTower(K,F,{...o,h});for(let i=1;i<h/6.4-1;i++)t.N.sheet(B,[t.ring(i*6.4/h,.38,0,24),t.ring(i*6.4/h,.38,1.05,24)],'#e9edee',{closed:true})}
  F.box(B,2,y-1,-17,72,6.5,34,'#d8d2c6');F.solid(2,-17,72,34,y-1,y+5.5);
  // Central Market: warm timber screens, open lanes and a planted roof
  for(const[a,b,w,d,h]of[[-22,20,26,24,11],[8,22,24,26,14],[33,18,16,22,10]]){F.box(B,a,y-1,b,w,h+1,d,'#7a4d2b');F.solid(a,b,w,d,y-1,y+h);F.box(B,a,y+h,b,w+1.6,.5,d+1.6,'#8a5a34');F.box(B,a,y+h+.5,b,w-2,.5,d-2,'#6f8a45');
    for(const s of[-1,1]){F.box(Lt,a,y+3.6,b+s*(d/2+.25),w,h-3.8,.02,'#c98f55',{k:.2,f:'f'});F.box(Lt,a+s*(w/2+.25),y+3.6,b,.02,h-3.8,d,'#c98f55',{k:.2,f:'r'});F.box(K.pane,a,y,b+s*(d/2+.06),w-2,3.3,.02,'#fff',{k:.25,f:s>0?'f':'b'});for(let i=0;i<=w/4;i++)F.box(B,a-w/2+i*4,y,b+s*(d/2+.35),.4,h,.35,'#a06a3a');for(let i=0;i<=d/4;i++)F.box(B,a+s*(w/2+.35),y,b-d/2+i*4,.35,h,.4,'#a06a3a');F.box(B,a,y+3.3,b+s*(d/2+.9),w,.25,1.8,'#a06a3a')}
    for(let i=0;i<3;i++){const q=F.at(a+(i-1)*w*.3,b);B.put(K.SPH,q[0],y+h+1.6,q[1],'#5f8a3c',1.5,1.1,1.5)}}
  for(const a of[-37,-7,22,38]){const q=F.at(a,36);if(Math.hypot(a,36)<54)K.palm(q[0],q[1],.9)}{const q=F.at(-7.5,40);K.lamp(q[0],q[1],y,5)}
  K.board(X+8,y+11.4,Z+36.1,0,15,2,'CENTRAL MARKET  السوق المركزي','#3d2413','#f3d9a4',1);
}

function alMaryah(K){
  const X=180,Z=-740,F=K.frame(X,Z),{B,G,H,glassBox}=K,y=H(X,Z);
  // four sister towers round a square, wrapped in white blades
  for(const[a,b,h]of[[-31,-22,104],[31,-22,110],[-31,24,98],[31,24,92]]){const w=26,d=17,q=F.at(a,b);glassBox(q[0],y-1,q[1],w,h+1,d,0);F.solid(a,b,w,d,y-1,y+h);
    for(let i=0;i<=8;i++)for(const s of[-1,1])F.box(B,a-w/2+i*w/8,y,b+s*(d/2+.45),.3,h+(i%2?2:4),.9,'#f1f3f3',{f:'fblr'});for(const s of[-1,1])for(let i=1;i<5;i++)F.box(B,a+s*(w/2+.35),y,b-d/2+i*d/5,.7,h+2,.3,'#e4e8ea',{f:'fblr'});
    for(let k=1;k<4;k++)F.box(G,a,y+h*k/4,b,w+.7,2.6,d+.7,'#33464f');F.box(B,a,y+h,b,w+2,.8,d+2,'#f6f6f3');F.box(G,a,y+h+.8,b,w*.6,4,d*.55,'#5c7582');F.box(B,a,y-1,b,w+2,1.3,d+2,'#d9d7d0')}
  // the exchange: a glass hall held up on four great legs under a wide roof
  glassBox(X,y+9,Z,26,9,26,0);F.solid(0,0,26,26,y+9,y+20);F.box(B,0,y+8.2,0,28,.8,28,'#f4f4f1');F.box(B,0,y+18,0,37,1.1,37,'#f8f8f5');F.box(G,0,y+19.1,0,24,1,24,'#7d929c');for(const s of[-1,1])for(const t of[-1,1]){F.box(B,s*10.5,y-1,t*10.5,4.4,9.6,4.4,'#e9e7e0');F.solid(s*10.5,t*10.5,4.4,4.4,y-1,y+9);F.put(B,K.CYL8,s*17,y,t*17,'#f4f4f1',.4,18,.4);F.solid(s*17,t*17,.8,.8,y,y+18)}
  F.box(B,0,y-1,0,35,1.1,40,'#dfdcd3');F.solid(0,0,35,40,y-1,y+.1);
  // a rounded hotel on the north shore, a long glass arcade on the south
  sailTower(K,F,{a:0,b:-55,ry:Math.PI,L:32,T:11,h:62,cut:.1,tint:[1.7,1.66,1.55]});
  const rows=[-1,1].map(s=>{const r=[];for(let i=0;i<=10;i++){const t=i/10*Math.PI;r.push([s*34,y+4+Math.sin(t)*6,54+Math.cos(t)*7])}return r});F.sheet(G,rows,'#a9c3cc',{both:true});F.box(B,0,y-1,54,68,5.2,14,'#f0eee7');for(let i=0;i<9;i++)F.box(B,-34+i*8.5,y+3.8,54,.5,6.4,14.4,'#fff',{taper:.62,f:'fb'});for(const s of[-1,1])for(let i=0;i<8;i++)F.box(K.pane,-30+i*8.5,y,54+s*7.05,6,3.4,.02,'#fff',{k:.25,f:s>0?'f':'b'});F.solid(0,54,68,14,y-1,y+9);
  for(let i=0;i<6;i++){const q=F.at(-25+i*10,66);K.palm(q[0],q[1],.9)}
}

/* ================================================================== Capital Gate */
function capitalGate(K){
  const F=K.frame(120,240),{B,G,H,lerp,ss}=K,y=H(120,240),h=82,seg=32,rows=26,D=K.lot('gate',K.m.diagrid);
  // floors stay flat while the whole stack slides west; upper floors swell, then draw in
  const off=t=>[-27*Math.pow(t,1.75),4*Math.sin(t*3.1)*t],rad=t=>[11.5+3.2*Math.sin(t*2.7)-2.6*t*t,8.4+1.8*Math.sin(t*3)-.6*t],pt=(th,t)=>{const c=off(t),r=rad(t),s=1+.16*Math.cos(3*th+1+t*1.4);return[c[0]+Math.cos(th)*r[0]*s+3,y-.5+t*(h+.5)-(t>.94?(t-.94)*60*(1+Math.cos(th))*.5:0),c[1]-Math.sin(th)*r[1]*s]};
  const g=[];for(let i=0;i<=rows;i++){const r=[];for(let j=0;j<=seg;j++)r.push(pt(j/seg*TAU,i/rows));g.push(r)}F.sheet(D,g,'#fff',{closed:true,uv:(i,j)=>[j/seg*5,i/rows*6]});
  const m=off(1),c=[m[0]+3,y+h-1.6,m[1]];for(let j=0;j<seg;j++)F.quad(B,g[rows][j],g[rows][j+1],c,c,'#cfd8dc');
  for(let k=0;k<8;k++){const t=(k+.5)/8,c=off(t),r=rad(t);F.solid(c[0]+3,c[1],r[0]*1.62,r[1]*1.62,y+k*h/8-(k?0:1),y+(k+1)*h/8)}
  // the steel "splash": a mesh sheet that pours from the 19th floor and turns into a canopy
  const sp=[],sr=16;for(let i=0;i<=sr;i++){const r=[],t=i/sr;for(let j=0;j<=12;j++){const w=j/12*2-1,yy=lerp(44,9,Math.pow(t,.55))-(t>.75?(t-.75)*8:0),out=lerp(9.6,33,t*t);r.push([w*lerp(6,17,ss(0,1,t))+lerp(-7,2,t)+1,y+yy+Math.sin(w*2.2+t*3)*1.2*t,out*(1-.22*w*w*(1-t*.4))])}sp.push(r)}F.sheet(K.lattice,sp,'#dfe5e8',{uv:(i,j)=>[j/12*4.4,i/sr*6.5],flip:true});
  for(const[a,b]of[[-9,24],[4,28],[15,24]]){F.put(B,K.CYL8,a,y-.5,b,'#e6eaec',.35,10.8,.35);F.solid(a,b,.7,.7,y-1,y+10)}
  F.put(B,K.CYL,3,y-1.5,2,'#dcd8cd',18,1.8,16);F.solid(3,2,25,22,y-1,y+.3);
  // entrance hall
  F.box(G,3,y,12.5,14,5,6,'#54707e');F.box(B,3,y+5,12.5,16,.5,8,'#f2f2ee');F.solid(3,12.5,14,6,y-1,y+5.5);
  for(const[a,b]of[[-24,20],[-26,6],[28,14],[30,-4],[-18,32],[24,28]]){const q=F.at(a,b);K.palm(q[0],q[1],.9)}for(const a of[-14,20]){const q=F.at(a,32);K.lamp(q[0],q[1],y,5)}
}

/* ================================================================== Al Bahr Towers */
// two rounded glass towers wearing a skin of folding shades, more of them open on the shady side
function bahr(K){
  const F=K.frame(219,-126),{B,G,H,W,R}=K,y=H(219,-126),h=74,D=K.lot('bahr',K.m.diagrid);
  F.put(B,K.CYL,0,y-1.5,0,'#e2dccd',23,1.8,17);F.solid(0,0,33,24,y-1,y+.3);
  for(const s of[-1,1]){const cx=s*11.5,cz=s*3,rad=t=>7.4+2.3*Math.sin(Math.min(1,t*1.02)*Math.PI*.86+.25),P=(a,t,o=0)=>[cx+Math.cos(a)*(rad(t)+o),y+.2+t*h,cz-Math.sin(a)*(rad(t)+o)*.92],g=[];
    for(let i=0;i<=22;i++){const r=[];for(let j=0;j<=28;j++)r.push(P(j/28*TAU,i/22));g.push(r)}F.sheet(D,g,'#9fc3cc',{closed:true,uv:(i,j)=>[j/28*4,i/22*7]});
    const c=[cx,y+h+2.2,cz];for(let j=0;j<28;j++)F.quad(B,g[22][j],g[22][j+1],c,c,'#d8d2c2');
    // shades: small pyramids of three folds
    const NR=26,NS=26;for(let i=1;i<NR;i++)for(let j=0;j<NS;j++){const m=(j+.5)/NS*TAU,sun=-Math.sin(m);if(sun<-.72)continue;const up=(i+j)&1,t0=i/NR,t1=(i+.96)/NR,w=TAU/NS*.98,a0=m-w,a1=m+w,o=.55+.9*(R()<.5?R()*.4:.55+R()*.3),A=up?P(a0,t0,.35):P(a0,t1,.35),C=up?P(a1,t0,.35):P(a1,t1,.35),E=up?P(m,t1,.35):P(m,t0,.35),X=P(m,(t0+t1)/2+(up?-.004:.004),.35+o),k=['#d9b777','#e6cb93','#c9a462'];const T=up?[[A,C,X],[C,E,X],[E,A,X]]:[[C,A,X],[E,C,X],[A,E,X]];T.forEach((q,n)=>F.quad(B,q[0],q[1],q[2],q[2],k[n]))}
    F.solid(cx,cz,15,14,y-1,y+h);F.box(G,cx,y+.2,cz+9,7,4.4,5,'#4e6a74');F.box(B,cx,y+4.6,cz+9,8.4,.4,6.4,'#f2eee2');F.solid(cx,cz+9,7,5,y-1,y+5)}
  for(const[a,b]of[[-22,-8],[-21,12],[22,-10],[23,14],[0,17],[0,-16]]){const q=F.at(a,b);K.palm(q[0],q[1],.9)}for(const a of[-8,8]){const q=F.at(a,17);K.lamp(q[0],q[1],y,5)}
}

/* ================================================================== Louvre Abu Dhabi */
function louvre(K){
  const X=420,Z=-1110,F=K.frame(X,Z),{B,G,H,W,R,rr,marble:M}=K,y0=H(X,Z),Rm=45,y=y0+.35,L=K.lattice;
  // pale quay with channels of still water between the galleries
  F.box(B,0,y0-2.5,0,118,2.85,96,'#e6e3da');F.solid(0,0,118,96,y0-2.5,y);
  const cap=(rim,rise,rad,rot,t0,scale,col)=>{const g=[],nr=9,ns=56,c=Math.cos(rot),s=Math.sin(rot);for(let i=0;i<=nr;i++){const r=[],k=(1-i/nr)*rad;for(let j=0;j<=ns;j++){const a=j/ns*TAU;r.push([Math.cos(a)*k,rim+rise*(1-Math.pow(k/rad,2.05)),-Math.sin(a)*k])}g.push(r)}F.sheet(L,g,col,{closed:true,uv:(i,j)=>{const p=g[i][j];return[(p[0]*c-p[2]*s)/scale+t0,(p[0]*s+p[2]*c)/scale+t0*.7]}})};
  const rim=y+8.2;cap(rim,11.6,Rm,0,0,15,'#c3c8cb');cap(rim-.9,11.2,Rm-1.4,.55,.31,11,'#a9afb4');
  // the dome is solid from above: stacked slabs that follow its curve
  for(let i=0;i<7;i++){const r=Rm*(1-i/7.5),h=rim+11.6*(1-Math.pow(r/Rm,2.05));for(const a of[0,Math.PI/8,Math.PI/4,Math.PI*.375])K.addBox(X,Z,r*1.41,r*1.41,a,h-1.4,h+.35)}
  // rim band
  const band=[[],[]];for(let j=0;j<=64;j++){const c=Math.cos(j/64*TAU),s=Math.sin(j/64*TAU);band[0].push([c*(Rm-.4),rim-1.5,-s*(Rm-.4)]);band[1].push([c*(Rm+.15),rim+.25,-s*(Rm+.15)])}F.sheet(G,band,'#b4babe',{closed:true,both:true});
  // four hidden piers
  for(const a of[.6,2.3,3.9,5.4]){F.box(B,Math.cos(a)*36,y-1,-Math.sin(a)*36,4.6,rim-y+2.2,3.2,'#f4f3ef',{},a);F.solid(Math.cos(a)*36,-Math.sin(a)*36,4.6,3.2,y-1,rim,a)}
  // the museum town: white cubes, set square but never quite in line
  const cubes=[[-30,-22,14,10,6.4],[-12,-30,16,9,7.2],[8,-27,13,12,6.1],[27,-24,14,9,7],[-36,-3,9,15,5.6],[-20,-8,11,10,7.6],[36,-4,10,14,6.2],[20,-6,10,11,7.4],[-28,15,15,10,6.6],[-9,18,11,9,5.2],[25,14,13,11,6.8],[-6,-11,8,8,5],[10,33,12,8,4.6],[-24,32,12,8,5.2],[-52,-20,12,16,5],[-53,2,10,13,6.2],[52,-22,12,14,5.6],[53,0,9,16,4.6],[-51,22,13,12,4.4],[50,24,14,12,5.4],[-3,-42,14,7,4.8],[24,-42,12,8,5.4],[-30,-41,13,8,5],[31,36,11,9,4.4]],slit='#2b3a42';
  for(const[a,b,w,d,h]of cubes){const r=(R()-.5)*.09,C=K.frame(X+a,Z+b,r);C.box(M,0,y-1,0,w,h+1,d,'#f5f4f0');C.box(M,0,y+h,0,w-.8,.25,d-.8,'#e8e6df');C.solid(0,0,w,d,y-1,y+h);for(const s of[-1,1]){if(R()<.7)C.box(G,rr(-.25,.25)*w,y+(R()<.5?0:1.2),s*(d/2+.03),rr(1,2.6),rr(2.6,h-1.6),.12,slit,{f:s>0?'f':'b'});if(R()<.5)C.box(G,s*(w/2+.03),y+.8,rr(-.2,.2)*d,.12,rr(1.6,3),rr(1,2.2),slit,{f:s>0?'r':'l'})}}
  // still water inside and outside, ankle deep
  K.pools.push(...[[2,4,15,9],[-15,4.6,9,8],[8,17,16,8],[-38,41,34,9],[40,42,14,8]].map(([a,b,w,d])=>{for(const s of[-1,1]){F.box(B,a,y,b+s*(d/2+.15),w+.6,.2,.3,'#d3d0c6');F.box(B,a+s*(w/2+.15),y,b,.3,.2,d,'#d3d0c6')}return[X+a,Z+b,w,d,y+.14]}));
  for(const[a,b]of[[-7,6],[12,10],[-41,24],[40,20],[0,40],[-44,-34],[44,-36]]){W.lamps.push([X+a,y+3.4,Z+b,y,.8]);F.box(B,a,y,b,.16,3.4,.16,'#8d9296');F.solid(a,b,.2,.2,y,y+3.4)}
  for(const[a,b]of[[-56,38],[-57,46],[56,40],[57,14],[-58,-8]]){const q=F.at(a,b);K.palm(q[0],q[1],.9,y)}
}

/* ================================================================== palaces */
function emiratesPalace(K){
  const F=K.frame(-1030,-40,Math.PI),{B:P,G,H,arch:A,marble:B}=K,g=H(-1030,-40),S=SAND,T='#efd8b8',D='#e6c49c',dm={col:D,trim:T};
  const y=K.plinth(F,B,0,-14,146,46,g,2,'#e4d2b6',.42,1.6),small=(a,b,yy,r)=>{const p=F.at(a,b);K.domelet(B,p[0],yy,p[1],r,dm)},dome=(a,b,yy,r,o)=>{const p=F.at(a,b);grandDome(K,p[0],yy,p[1],r,{...dm,lot:B,...o})};
  // wings in steps, ending in domed pavilions
  for(const s of[-1,1]){K.block(F,s*34,y,-16,40,16,24,S,T);K.block(F,s*60,y,-12,16,20,32,S,T);K.block(F,s*34,y+16.5,-20,32,4,16,S,T,false);
    dome(s*60,-12,y+20.5,5.6,{win:12});for(const a of[-6,6])for(const b of[-14,14])small(s*60+a,-12+b,y+20.5,1.5);
    for(let i=0;i<4;i++){small(s*(19.5+i*9.6),-6,y+16.5,1.7);small(s*(23+i*7.4),-20,y+21,1.5)}
    // shaded walk along the front
    const e=s<0?[-52,-14]:[14,52];K.arcade(F,B,{a0:e[0],b0:1.6,a1:e[1],b1:1.6,n:9,y,spring:3.7,h:2.6,open:.74,col:S,colR:.26});F.box(B,s*33,y+6.3,-1,39,.45,6.6,T);K.teeth(F,B,e[0],1.9,e[1],1.9,y+6.75,S,1.4,.8,.7)}
  // centre block, great dome and the entrance arch
  K.block(F,0,y,-14,28,24,32,S,T);K.block(F,0,y+24.5,-16,20,4,22,S,T,false);dome(0,-16,y+29,9.4,{col:'#e9c9a0',win:20,fin:.3});for(const s of[-1,1])for(const b of[-28,-1])small(s*12,b,y+24.5,2.1);
  F.put(B,K.archBay(16,9,5.2,4,1.28,10),0,y+8,4,S);for(const s of[-1,1]){F.box(B,s*6.55,y,4,2.9,8,4,S);F.solid(s*6.55,4,2.9,4,y-1,y+17);F.box(B,s*7.4,y,6.1,1,17.2,.4,T)}F.box(B,0,y+17,4,17.2,.7,5,T);K.teeth(F,B,-8,6.2,8,6.2,y+17.7,S,1.3,.85,1.1);F.put(K.pane,K.archPane(4.6,7.2,1.28,10),0,y+7.2,2.12,'#fff');F.box(K.gold,0,y+16.1,6.06,13.6,.25,.1,GOLD);
  // forecourt: paving, fountain, lawns and palms
  F.box(P,0,g-1.4,26,46,1.46,34,'#e3d6c0');const f=F.at(0,26);B.put(K.TUBE16,f[0],g,f[1],'#efe0c6',9,.6,9);B.put(K.CYL,f[0],g,f[1],'#efe0c6',8.96,.3,8.96);K.pools.push([f[0],f[1],12.4,12.4,g+.42]);for(let k=0;k<24;k++){const t=k/24*TAU;B.box(f[0]+Math.cos(t)*8.8,g,f[1]-Math.sin(t)*8.8,.5,.66,2.4,t,'#efe0c6')}F.solid(0,26,12.6,12.6,g-1,g+.4);F.solid(0,26,12.6,12.6,g-1,g+.4,.785);
  B.put(K.CYL,f[0],g+.3,f[1],'#efe0c6',2.6,1.1,2.6);B.put(K.CYL,f[0],g+1.4,f[1],'#efe0c6',.5,1.6,.5);B.put(K.lathe([[.4,0],[1.2,.25],[1.9,.8],[1.75,.8],[0,.5]],14),f[0],g+2.8,f[1],'#efe0c6');F.solid(0,26,4.4,4.4,g,g+2);
  for(let k=0;k<16;k++){const t=k/16*TAU;G.put(K.CONE,f[0]+Math.cos(t)*5,g+.4,f[1]+Math.sin(t)*5,'#eaf6fb',.1,2.2,.1)}G.put(K.CONE,f[0],g+3.3,f[1],'#eaf6fb',.25,3.4,.25);
  for(const s of[-1,1]){F.box(P,s*36,g-1.4,30,24,1.5,22,'#7f9f55');for(let i=0;i<4;i++){const q=F.at(s*(27+i*6),20);K.palm(q[0],q[1],1.05);const p=F.at(s*(25+i*7),41);if(Math.hypot(25+i*7,41)<66)K.palm(p[0],p[1],1)}for(let i=0;i<3;i++){const q=F.at(s*11.5,20+i*13);K.lamp(q[0],q[1],g,5)}}
  // triumphal gate
  F.put(B,K.archBay(14,8,4.4,5,1.28,10),0,g+7,62,S);for(const s of[-1,1]){F.box(B,s*5.7,g-1,62,2.6,8,5,S);F.solid(s*5.7,62,2.6,5,g-1,g+16);F.box(A,s*12,g,62,8,10,5,S,{k:.125});F.solid(s*12,62,8,5,g-1,g+10);F.box(B,s*12,g+10,62,8.8,.5,5.8,T);small(s*12,62,g+10.5,2.1)}F.box(B,0,g+15,62,15.4,.7,6,T);K.teeth(F,B,-7,64.4,7,64.4,g+15.7,S,1.3,.85,1);dome(0,62,g+15.7,3.4,{win:12});
}

function qasrAlWatan(K){
  const F=K.frame(-1290,60,Math.PI/2),{B,H,marble:M}=K,g=H(-1290,60),S='#f6f2e8',T='#e6dfcf',dm={col:'#fbf9f3',trim:T};
  const y=K.plinth(F,M,0,-23.25,145,61.5,g,3,'#ece8de',.42,1.6),small=(a,b,yy,r)=>{const p=F.at(a,b);K.domelet(M,p[0],yy,p[1],r,dm)},dome=(a,b,yy,r,o)=>{const p=F.at(a,b);grandDome(K,p[0],yy,p[1],r,{...dm,...o})};
  // long white palace: stepped wings, corner pavilions, a high centre
  for(const s of[-1,1]){K.block(F,s*40,y,-28,40,16,44,S,T);K.block(F,s*64,y,-26,16,20,52,S,T);for(const b of[-8,-26,-44])dome(s*64,b,y+20.5,b==-26?5:3.6,{win:12});
    for(let i=0;i<4;i++)for(const b of[-9,-46])small(s*(24+i*9.6),b,y+16.5,2);dome(s*40,-28,y+16.5,6.6);
    const e=s<0?[-56,-16]:[16,56];K.arcade(F,M,{a0:e[0],b0:-1.4,a1:e[1],b1:-1.4,n:8,y,spring:4.6,h:3.1,open:.74,dep:.9,col:S,colR:.3,pair:.36});F.box(M,s*36,y+7.7,-3.4,41,.5,5.6,T);K.teeth(F,M,e[0],-1,e[1],-1,y+8.2,S,1.4,.85,.85);K.teeth(F,M,e[0]+s*4,-6,e[1]+s*4,-6,y+16.55,S,1.4,.85,.9)}
  K.block(F,0,y,-26,32,24,56,S,T);K.block(F,0,y+24.5,-26,26,4,26,S,T,false);dome(0,-26,y+29,12,{col:'#fdfbf6',win:24,h:5,fin:.26,frames:true});for(const s of[-1,1])for(const b of[-3,-49])small(s*13,b,y+24.5,2.4);
  // three-arched entrance
  for(const[a,w,o,h,sp]of[[0,13,4.6,8.6,8.6],[-10.6,8,2.7,5.4,6.4],[10.6,8,2.7,5.4,6.4]]){F.put(M,K.archBay(w,h,o,4.6,1.28,10),a,y+sp,4.2,S);F.put(K.pane,K.archPane(o,sp,1.28,10),a,y+sp,2.1,'#fff');F.box(M,a,y+sp+h,4.2,w+.8,.6,5.4,T);K.teeth(F,M,a-w/2,6.6,a+w/2,6.6,y+sp+h+.6,S,1.3,.85,1)}
  for(const[a,w,h]of[[-13.95,1.3,6.4],[-7.25,1.3,6.4],[7.25,1.3,6.4],[13.95,1.3,6.4],[-5.55,1.9,8.6],[5.55,1.9,8.6]]){F.box(M,a,y,4.2,w,h,4.6,S);F.solid(a,4.2,w,4.6,y-1,y+13)}F.box(K.gold,0,y+16.3,6.55,11,.25,.1,GOLD);
  // great court: paving, long canals, lamps and palms
  F.box(M,0,g-1.4,49,64,1.48,66,'#e9e5da');const pools=K.pools;for(const s of[-1,1]){F.box(B,s*22,g+.06,49,5,.06,60,'#cdb98f');const q=F.at(s*12,48);pools.push([q[0],q[1],38,7,g+.22]);for(const b of[28.8,67.2])F.box(M,s*12,g,b,7.8,.3,.4,T);for(const t of[-1,1])F.box(M,s*12+t*3.7,g,48,.4,.3,38.6,T);for(let i=0;i<4;i++){const l=F.at(s*18,30+i*13);K.lamp(l[0],l[1],g+.08,5);const p=F.at(s*28,28+i*13);K.palm(p[0],p[1],1)}for(let i=0;i<5;i++){const a=s*(40+i*7);if(Math.hypot(a,22)<80){const p=F.at(a,22);K.palm(p[0],p[1],1)}}}
  // gate piers and gilded railings
  for(const s of[-1,1]){for(const a of[8,20]){F.box(M,s*a,g-1,82,2.6,8,2.6,S);F.solid(s*a,82,2.6,2.6,g-1,g+7);small(s*a,82,g+7,1.3)}for(let i=0;i<9;i++)F.box(K.gold,s*(9.8+i*1.05),g,82,.1,3.6,.1,GOLD);F.box(K.gold,s*14,g+3.3,82,9.4,.14,.14,GOLD);F.solid(s*14,82,9.4,.3,g,g+3.6)}
}

/* ================================================================== Qasr Al Hosn */
function qasrAlHosn(K){
  const X=-430,Z=-330,F=K.frame(X,Z),{B,H,CYL,CYL8,R,THREE,lerp}=K,g=H(X,Z),w='#f3ece0',w2='#e6dccb',co='#c9b390',dark='#5b4a36';
  F.box(B,0,g-1.5,0,84,1.6,72,'#dccbab');
  // curtain wall with teeth and loopholes, round corner towers
  const h=6.4,wa=30,wb=25,run=(a0,b0,a1,b1)=>{const L=Math.hypot(a1-a0,b1-b0),r=Math.atan2(-(b1-b0),a1-a0),a=(a0+a1)/2,b=(b0+b1)/2;F.box(B,a,g-1,b,L,h+1,1.5,w,{},r);F.solid(a,b,L,1.5,g-1,g+h,r);F.box(B,a,g+h-1.1,b,L,.25,1.75,w2,{},r);K.teeth(F,B,a0,b0,a1,b1,g+h,w,1.25,.95,1.05);const n=Math.round(L/3.4);for(let i=0;i<n;i++){const k=(i+.5)/n;F.box(B,lerp(a0,a1,k),g+h-2.6,lerp(b0,b1,k),.28,.9,1.56,dark,{f:'fb'},r)}};
  run(-wa,wb,-5,wb);run(5,wb,wa,wb);run(wa,wb,wa,-wb);run(wa,-wb,-wa,-wb);run(-wa,-wb,-wa,wb);
  const tower=(a,b,r,hh,c,c2)=>{const[x,z]=F.at(a,b);B.put(new THREE.CylinderGeometry(r*.88,r,hh+1,18,1,true).translate(0,(hh+1)/2,0),x,g-1,z,c);B.put(CYL,x,g+hh-.4,z,c2,r*.96,.4,r*.96);const at=(n,k,y,...s)=>{for(let i=0;i<n;i++){const t=i/n*TAU;B.box(x+Math.cos(t)*r*k,g+y,z-Math.sin(t)*r*k,s[0],s[1],s[2],t+Math.PI/2,s[3],{taper:s[4]||1})}};at(12,.86,hh,r*.3,1.1,.32,c,.45);at(7,.93,hh*.66,.4,1,.3,dark);F.solid(a,b,r*1.75,r*1.75,g-1,g+hh);F.solid(a,b,r*1.75,r*1.75,g-1,g+hh,.785)};
  for(const[a,b]of[[-wa,wb],[wa,wb],[wa,-wb]])tower(a,b,3.7,9.4,w,w2);
  // the oldest part: a bare coral-stone watchtower
  tower(-wa,-wb,4.4,13.5,co,'#b89e78');for(let i=0;i<110;i++){const t=R()*TAU,yy=R()*12.4,r=4.4*(1-.12*(yy+1)/14.5)+.01;B.box(X-wa+Math.cos(t)*r,g+yy,Z-wb-Math.sin(t)*r,K.rr(.35,.8),K.rr(.25,.5),.12,t+Math.PI/2,K.pick(['#d9c6a4','#b59a74','#a88c66','#cbb48e']))}
  // gate house with its timber doors standing open
  F.put(B,K.archBay(10,5.2,2.3,4,1.2,8),0,g+3.6,wb+.6,w);for(const s of[-1,1]){F.box(B,s*3.65,g-1,wb+.6,2.7,4.6,4,w);F.solid(s*3.65,wb+.6,2.7,4,g-1,g+9);F.box(B,s*2.1,g,wb-2.4,.18,3.7,2,'#6b4425',{},s*.2);F.solid(s*2.1,wb-2.4,.3,2,g,g+3.7,s*.2)}F.box(B,0,g+8.8,wb+.6,10.4,.35,4.4,w2);K.teeth(F,B,-5,wb+2.5,5,wb+2.5,g+9.15,w,1.25,.95,1.05);F.solid(0,wb+.6,10,4,g+7.4,g+9.1);
  // inner palace: two storeys of galleries round the back, a taller keep to one side
  K.block(F,0,g,-15,40,8,12,'#fbf6ec',w2);K.teeth(F,B,-20,-8.8,20,-8.8,g+8.55,w,1.3,.9,.9);K.arcade(F,B,{a0:-14,b0:-6,a1:20,b1:-6,n:9,y:g,spring:2.8,h:1.9,open:.74,dep:.7,col:w,colR:.22,Rk:1.2});F.box(B,3,g+4.7,-7.4,35,.35,4,w2);
  K.block(F,-19,g,4,8,8,24,'#fbf6ec',w2);K.teeth(F,B,-14.8,16,-14.8,-8,g+8.55,w,1.3,.9,.9);
  F.box(B,16,g-1,4,9,12.5,9,w);F.solid(16,4,9,9,g-1,g+11.5);F.box(B,16,g+11.5,4,9.6,.3,9.6,w2);for(const s of[-1,1]){K.teeth(F,B,11.6,4+s*4.5,20.4,4+s*4.5,g+11.8,w,1.25,.9,1);K.teeth(F,B,16+s*4.5,-.5,16+s*4.5,8.5,g+11.8,w,1.25,.9,1);for(const yy of[4,8])for(const a of[-2.4,0,2.4])F.box(B,16+a,g+yy,4+s*4.53,.7,1.5,.1,dark)}
  // the well, palms and lamps
  F.put(B,CYL,1,g,8,'#d8c39c',1.6,.9,1.6);F.put(B,CYL8,1,g+.88,8,'#23343c',1.25,.06,1.25);F.solid(1,8,3,3,g,g+.9);for(const s of[-1,1])F.box(B,1+s*1.5,g,8,.14,2.8,.14,'#7a5535');F.box(B,1,g+2.7,8,3.3,.14,.14,'#7a5535');
  for(const[a,b]of[[-8,10],[8,15],[-9,-1],[-38,33],[-20,33],[20,33],[38,33],[38,0]]){const q=F.at(a,b);K.palm(q[0],q[1],1)}for(const[a,b]of[[-8,32],[8,32],[-7,15],[6,-1]]){const q=F.at(a,b);K.lamp(q[0],q[1],g+.1,4.5)}
}

/* ================================================================== Sheikh Zayed Bridge */
function bridgeArches(K){
  // follow the bridge in the city data if there is one near here
  const {D,H,B,lerp}=K;let P=[800,480],Q=[955,430],k=1.04;for(const b of D.BRIDGES||[]){const mx=(b.a[0]+b.b[0])/2,mz=(b.a[1]+b.b[1])/2;if(Math.hypot(mx-877,mz-455)<70){P=b.a;Q=b.b;k=.96}}
  const len=Math.hypot(Q[0]-P[0],Q[1]-P[1]),F=K.frame((P[0]+Q[0])/2,(P[1]+Q[1])/2,Math.atan2(-(Q[1]-P[1]),Q[0]-P[0])),S=K.lot('bridge',K.m.steel),L=len*k,deck=8,W0=13.4;
  /* three humps, the middle one highest; each side of the road carries its own wave, a little out of step */
  const humps=[[-.5,-.2,15],[-.24,.23,34],[.19,.5,19]],hump=(t,hh)=>-3+(hh+3)*Math.pow(Math.sin(Math.PI*t),.72);
  for(const[s0,s1,hh]of humps){for(const side of[-1,1]){const n=22,rows=[[],[],[],[],[]];
    const C=t=>{const u=t+Math.sin(t*Math.PI)*side*.06,y=hump(t,hh);return[lerp(s0,s1,u)*L,y,side*(W0-3.4*Math.pow(K.clamp((y-9)/(hh-9),0,1),1.3))]};
    for(let i=0;i<=n;i++){const t=i/n,c=C(t),e=C(Math.min(1,t+.01)),d=C(Math.max(0,t-.01)),tl=Math.hypot(e[0]-d[0],e[1]-d[1])||1,nx=-(e[1]-d[1])/tl,ny=(e[0]-d[0])/tl,k=Math.sin(Math.PI*t),th=lerp(2.1,.95,k),w=lerp(1.35,.8,k);
      // box section, wider on top: outer edge, across the top, inner edge, underneath
      [[-th,w*.7],[th,w],[th,-w],[-th,-w*.7],[-th,w*.7]].forEach(([p,q],j)=>rows[j].push([c[0]+nx*p,c[1]+ny*p,c[2]+q]));
      if(c[1]<9&&i%2==0&&i&&i<n)F.solid(c[0],c[2],3.2,3,c[1]-5,c[1]+3)}
    for(let k=0;k<4;k++)F.sheet(S,[rows[k],rows[k+1]],'#eef1f3');
    // hangers down to the edge of the deck
    for(let i=2;i<n-1;i++){const c=C(i/n);if(c[1]<deck+4)continue;const b=side*W0*.95,dy=c[1]-1-deck,dz=c[2]-b;F.put(B,K.TUBE,c[0],deck-.6,b,'#dfe4e8',.07,Math.hypot(dy,dz),.07,0,Math.atan2(dz,dy))}}
    // ties across the crown of the wave
    for(const t of[.36,.5,.64]){const y=hump(t,hh);if(y>17)F.box(S,lerp(s0,s1,t)*L,y-.4,0,1,.8,2*(W0-3.2),'#e6eaed')}}
  // footings in the water
  for(const s of[-.49,-.21,.2,.49])for(const side of[-1,1]){const q=F.at(s*L,side*W0);B.put(K.CYL,q[0],-7,q[1],'#cfcabd',3,8,3);F.solid(s*L,side*W0,4.4,4.4,-7,1)}
}

/* ================================================================== Yas Island */
function yasCircuit(K){
  const X=1130,Z=-330,F=K.frame(X,Z),{B,G,H,THREE,tex,cv}=K,g=H(X,Z);
  // hotel: two long rounded blocks, a bridge between them, and a net of glass scales thrown over both
  const slab=(a,b,rx,rz,h)=>{const seg=28,ring=(o,y)=>{const r=[];for(let j=0;j<=seg;j++){const c=Math.cos(j/seg*TAU),s=Math.sin(j/seg*TAU);r.push([a+Math.sign(c)*Math.pow(Math.abs(c),.62)*(rx+o),y,b-Math.sign(s)*Math.pow(Math.abs(s),.62)*(rz+o)])}return r};
    for(let f=0;f<Math.round(h/3.6);f++){const y=g+f*3.6;F.sheet(K.towers,[ring(0,y),ring(0,y+2.5)],'#cfdde4',{closed:true});const r=[ring(.7,y+2.5),ring(.7,y+3.6)],m=[a,y+3.6,b],n=[a,y+2.5,b];F.sheet(B,r,'#f5f5f2',{closed:true});for(let j=0;j<seg;j++){F.quad(B,r[1][j],r[1][j+1],m,m,'#e9e9e4');F.quad(B,r[0][j+1],r[0][j],n,n,'#d8d8d3')}}F.solid(a,b,rx*1.8,rz*1.75,g-1,g+h)};
  slab(-22,-15,24,8.5,21.6);slab(24,-14,20,8,25.2);F.box(G,1,g+12,-14.5,14,4.5,6,'#7d9aa8');F.box(B,1,g+16.5,-14.5,14.6,.4,6.8,'#f5f5f2');F.solid(1,-14.5,14,6,g+12,g+17);
  const N=44,M=18,rows=[];for(let i=0;i<=M;i++){const r=[],v=i/M*2-1;for(let j=0;j<=N;j++){const u=j/N*2-1,edge=Math.pow(Math.abs(v),2.6),hump=30.5+3.6*Math.sin(u*5.2+.6)+2.2*Math.cos(u*2.3);r.push([u*(50-3*v*v),g+hump-edge*(19+3*Math.sin(u*6+v*2))-Math.pow(Math.abs(u),4)*7,-14.5-v*(17.5+2.5*Math.sin(u*4+1))*(1-.12*u*u)])}rows.push(r)}
  const net=(bg,f)=>cv(256,256,(c,S)=>{c.fillStyle=bg;c.fillRect(0,0,S,S);const q=S/4;for(let j=-1;j<9;j++)for(let i=-1;i<5;i++)f(c,(i+(j%2?.5:0))*q+q/2,j*q/2,q,(i+8)%4+((j+8)%8)*3)}),dia=(c,x,y,r)=>{c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath()},scale=cols=>(c,x,y,q,n)=>{c.fillStyle=cols[n%4];dia(c,x,y,q*.36);c.fill()};
  const al=net('#000',(c,x,y,q)=>{c.fillStyle=c.strokeStyle='#fff';dia(c,x,y,q*.36);c.fill();c.lineWidth=6;dia(c,x,y,q*.5);c.stroke()}),mp=net('#c5ccd1',scale(['#dcebf2','#c3dbe6','#ecf5f8','#b4d0de'])),em=net('#000',scale(['#fff','#c9c9c9','#e4e4e4','#aaa']));
  const sm=K.glow('scales',{map:tex(mp),alphaMap:tex(al,{srgb:false}),emissiveMap:tex(em),alphaTest:.45,side:THREE.DoubleSide,roughness:.2,metalness:.3},.95);K.patch(sm,{emissivemap_fragment:`#include <emissivemap_fragment>
{float k=.5+.5*sin(vWP.x*.07+vWP.z*.09);totalEmissiveRadiance*=mix(vec3(.12,.3,1.),vec3(.85,.16,.9),k);}`});
  F.sheet(K.lot('scales',sm),rows,'#fff',{uv:(i,j)=>[j/N*11,i/M*5.5]});
  for(let i=0;i<9;i++)for(const s of[1,M-1]){const p=rows[s][Math.round((i+.5)/9*N)];F.put(B,K.CYL8,p[0],g-.5,p[2],'#e4e8ea',.28,p[1]-g+.4,.28);F.solid(p[0],p[2],.6,.6,g-1,p[1])}
  // pit lane building: garages below, terraces and a wing roof above, control tower at one end
  const b=25;F.box(B,-4,g-1,b,84,5.2,12,'#f1f1ee');F.solid(-4,b,84,12,g-1,g+12);for(let i=0;i<14;i++){const a=-43+i*6;F.box(G,a,g,b+6.05,4.8,3.4,.1,'#20282d',{f:'f'});F.box(G,a,g,b-6.05,4.8,3.4,.1,'#39474f',{f:'b'});F.box(B,a+3,g,b+6.1,.7,4.2,.3,i%2?'#1f6d8a':'#e8eef0')}
  F.box(G,-4,g+4.2,b,82,3.4,9,'#6f8b99');F.box(B,-4,g+7.6,b,85,.5,12.6,'#f7f7f4');F.box(G,-4,g+8.1,b,78,3.2,8,'#5f7c8a');const wing=[[7.8,.9],[7.8,1.2],[-7.4,2.6],[-7.4,2.2]].map(([d,o])=>{const r=[];for(let i=0;i<=20;i++)r.push([-48+i*4.4,g+12+Math.sin(i/20*TAU)*.9+o,b+d]);return r});F.sheet(B,wing,'#fbfbf8',{both:true,under:CEIL});for(let i=0;i<8;i++)for(const s of[-1,1])F.put(B,K.CYL8,-42+i*11,g+8,b+s*5.6,'#dfe3e4',.18,5.2,.18);
  F.box(B,44,g-1,b,7,17,7,'#f4f4f1');F.box(G,44,g+16,b,9.5,4.4,9.5,'#37505d');F.box(B,44,g+20.4,b,11,.7,11,'#f7f7f4');F.solid(44,b,8,8,g-1,g+21);
  // small grandstand facing the pits
  for(let r=0;r<7;r++){F.box(B,-6,g-1,42+r*1.15,45,1.45+r*.62,1.15,r%2?'#2f7f97':'#e6ecee');F.solid(-6,42+r*1.15,45,1.15,g-1,g+.45+r*.62)}F.box(B,-6,g-1,50.4,46,10,.6,'#dfe3e4');F.solid(-6,50.4,46,.6,g-1,g+9);F.quad2(B,[-30,g+9.6,42],[18,g+9.6,42],[18,g+11,51],[-30,g+11,51],'#fbfbf8');for(let i=0;i<6;i++)F.box(B,-28+i*8.8,g+3,49.8,.35,8,.35,'#cfd5d7');for(let i=0;i<=10;i++)F.box(B,-28.5+i*4.5,g-1,50.9,.5,10.6,.5,'#f4f6f6');for(let i=0;i<10;i++){F.box(B,-26.25+i*4.5,g+4.6,50.72,3.8,3.6,.1,i%2?'#2f7f97':'#3f94ab',{f:'f'});F.box(G,-26.25+i*4.5,g,50.72,3.1,3,.1,'#28343b',{f:'f'})}
  for(const a of[-44,-20,8,30]){const q=F.at(a,36);K.lamp(q[0],q[1],g,7)}
}

function ferrariWorld(K){
  const F=K.frame(1180,-620,.35),{B,G,H,THREE,cv,tex,lerp}=K,g=H(1180,-620),N=96;
  // three long claws round a sunken glass funnel
  const claw=t=>Math.pow((1+Math.cos(3*t))/2,1.5),rad=t=>46+43*claw(t),edge=t=>5.4-4.6*claw(t),ht=(t,p)=>{const e=edge(t);return g+e+(15.5-e)*Math.pow(1-Math.pow(p,2.1),.85)-(p<.24?Math.pow(1-p/.24,1.4)*7:0)+.8*Math.cos(3*t)*Math.sin(p*3.1)},at=(t,r,y)=>[Math.cos(t)*r,y,-Math.sin(t)*r],round=(n,f)=>{const r=[];for(let j=0;j<=n;j++)r.push(f(j/n*TAU));return r};
  const map=tex(cv(1024,512,(c,w,h)=>{c.fillStyle='#c5141d';c.fillRect(0,0,w,h);const s=c.createLinearGradient(0,0,0,h);s.addColorStop(0,'rgba(255,90,70,.18)');s.addColorStop(1,'rgba(70,0,8,.25)');c.fillStyle=s;c.fillRect(0,0,w,h);c.strokeStyle='rgba(80,0,8,.5)';c.lineWidth=2;for(let i=0;i<48;i++){c.beginPath();c.moveTo(i*w/48,0);c.lineTo(i*w/48,h);c.stroke()}for(let i=1;i<14;i++){c.beginPath();c.moveTo(0,i*h/14);c.lineTo(w,i*h/14);c.stroke()}}));
  const L=K.lot('ferrari',K.glow('red',{map,roughness:.24,metalness:.12,side:THREE.DoubleSide,emissive:0xff2a20,emissiveMap:map},.16));
  const rows=[];for(let i=0;i<=16;i++){const p=lerp(1,.1,i/16);rows.push(round(N,t=>at(t,rad(t)*p,ht(t,p))))}F.sheet(L,rows,'#fff',{closed:true,uv:(i,j)=>[j/N*2,i/16]});
  F.sheet(G,[round(N,t=>at(t,rad(t)-.9,ht(t,1)-1.1)),round(N,t=>at(t,rad(t)+.05,ht(t,1)+.1))],'#e6e6e4',{closed:true,both:true});
  // glass walls set back under the eaves, and the funnel
  const gr=t=>Math.min(rad(t)*.9,58);F.sheet(K.towers,[round(N,t=>at(t,gr(t),g-.5)),round(N,t=>at(t,gr(t),ht(t,gr(t)/rad(t))+.1))],'#dfe9ee',{closed:true});
  F.sheet(G,[round(24,t=>[0,g+4,0]),round(24,t=>at(t,rad(t)*.1,ht(t,.1)))],'#8fb6c6',{closed:true,both:true});
  for(let j=0;j<24;j++){const t=(j+.5)/24*TAU,r=gr(t);F.solid(Math.cos(t)*(r-6),-Math.sin(t)*(r-6),12,r*.3,g-1,g+11,t)}F.solid(0,0,56,56,g-1,g+14);for(let k=0;k<3;k++){const t=k/3*TAU;for(const[r,w,d,h]of[[62,14,22,7],[74,12,13,4.4],[83,8,7,2.6]])F.solid(Math.cos(t)*r,-Math.sin(t)*r,w,d,g-1,g+h,t)}
  // entrance canopy between two claws, paving and palms
  const t=Math.PI/3,c=F.at(Math.cos(t)*46,-Math.sin(t)*46),E=K.frame(c[0],c[1],F.ry+t+Math.PI/2);E.box(B,0,g-1.2,10,34,1.3,26,'#ddd9cf');E.box(B,0,g+5,4.5,24,.5,11,'#f6f6f3');for(const a of[-10,-3.5,3.5,10]){E.put(B,K.CYL8,a,g,9,'#f6f6f3',.28,5,.28);E.solid(a,9,.5,.5,g,g+5);const q=E.at(a*1.5,19);K.palm(q[0],q[1],.95);if(a>0&&a<5)for(const s of[-1,1]){const l=E.at(s*8,14);K.lamp(l[0],l[1],g+.1,4.5)}}
}

/* ================================================================== airport */
function airport(K){
  const {B,G,H,W,THREE,std,tex,cv,lerp,glassBox}=K,X=1230,Z=405,F=K.frame(X,Z),g=H(X,Z),L=132;
  glassBox(X,g-1,Z,L,13,34,0);F.box(B,0,g-1.5,0,L+2,2.1,36,'#d5d2c9');F.solid(0,0,L+1,35,g-1.5,g+13);
  // roof: long low waves that arch over the building and shade both sides
  const NU=48,NV=10,ry=(u,v)=>g+13.4+7.5*(1-v*v)*(1-.55*u*u)+1.7*Math.cos(u*Math.PI*5)*(1-.4*v*v)-Math.pow(Math.abs(u),6)*3,grid=o=>{const r=[];for(let i=0;i<=NV;i++){const v=i/NV*2-1,q=[];for(let j=0;j<=NU;j++){const u=j/NU*2-1;q.push([u*(L/2+9),ry(u,v)+o,-v*27])}r.push(q)}return r},top=grid(.7),bot=grid(0);
  F.sheet(B,top,'#f3efe6');F.sheet(B,bot,CEIL,{flip:true});for(const v of[0,NV])F.sheet(B,[bot[v],top[v]],'#fffdf8',{both:true});for(const e of[0,NU])F.sheet(B,[bot.map(r=>r[e]),top.map(r=>r[e])],'#fffdf8',{both:true});
  for(let i=0;i<9;i++)for(const s of[-1,1]){const a=-60+i*15;F.put(B,K.CYL8,a,g-.5,s*23.5,'#f4f1ea',.5,ry(a/(L/2+9),23.5/27)-g+.8,.5);F.solid(a,s*23.5,1,1,g-1,g+14)}
  // glazed upper wall and gables under the arch of the roof
  for(const s of[-1,1]){const r=[[],[]];for(let j=0;j<=NU;j++){const a=(j/NU*2-1)*L/2*s,y=ry(a/(L/2+9),17/27);r[0].push([a,g+11.5,s*17]);r[1].push([a,y+.2,s*17])}F.sheet(K.towers,r,'#eaf2f5');const e=[[],[]];for(let j=0;j<=12;j++){const b=(j/12*2-1)*-17*s;e[0].push([s*L/2,g+11.5,b]);e[1].push([s*L/2,ry(s*L/2/(L/2+9),b/27)+.2,b])}F.sheet(K.towers,e,'#eaf2f5')}
  K.board(X,g+9.6,Z-17.7,Math.PI,46,2.7,'ZAYED INTERNATIONAL AIRPORT  مطار زايد الدولي','#14303f','#ffffff',1);
  // kerb palms and lamps, covered gates to the apron
  for(let i=0;i<8;i++){const a=-56+i*16,q=F.at(a,-29);K.palm(q[0],q[1],1);if(i<7){const p=F.at(a+8,-28);K.lamp(p[0],p[1],g,6)}}for(const a of[-40,0,40]){F.box(G,a,g+4.6,24,3,2.9,16,'#c9d3d8');F.box(B,a,g+4.2,24,3.3,.4,16,'#f1f1ee');F.box(B,a,g,31,1.2,4.6,1.2,'#aab2b6');F.box(B,a,g+4.2,33.5,4.4,3.8,3.6,'#e6e8e6');F.solid(a,31,1.4,1.4,g-1,g+4)}
  // control tower: a tall blade with a curved back, cab near the top
  const T=K.frame(1332,424),ty=H(1332,424),hh=52,g1=[];for(let i=0;i<=14;i++){const t=i/14,r=[],a=lerp(5.4,1.2,Math.pow(t,1.3)),b=lerp(3.6,1.5,t);for(let j=0;j<=16;j++){const th=j/16*TAU;r.push([2.2-7.5*t*t+Math.cos(th)*a,ty-1+t*(hh+1),-Math.sin(th)*b])}g1.push(r)}T.sheet(B,g1,'#f4f2ec',{closed:true});T.solid(0,0,9,7,ty-1,ty+hh);
  const cx=-.6;T.put(B,new THREE.CylinderGeometry(5,2.4,3,18,1),cx,ty+37.5,0,'#e9e6de');T.put(G,new THREE.CylinderGeometry(5.6,4.8,3.6,18,1,true),cx,ty+40.8,0,'#2d4653');T.put(B,K.CYL,cx,ty+42.6,0,'#f7f5ef',6,.8,6);T.put(B,K.CYL8,cx+2,ty+43,0,'#d0342a',.1,9,.1);
  // apron, taxiways and runway
  const ap=B,ay=H(1240,490),yel='#e8c53a';ap.box(1240,ay-1.4,490,380,1.46,100,0,'#a5a196');for(const x of[1066,1414]){ap.box(x,ay-1.4,568,16,1.44,60,0,'#8e8c86');ap.box(x,ay+.06,568,.4,.03,60,0,yel)}ap.box(1240,ay+.07,524,376,.03,.4,0,yel);for(let i=0;i<5;i++){const x=1150+i*45;ap.box(x,ay+.07,490,.4,.03,66,0,yel);ap.box(x,ay+.07,462,6,.03,.4,0,yel)}
  const rw=tex(cv(2048,128,(c,w,h)=>{c.fillStyle='#434447';c.fillRect(0,0,w,h);K.speckle(c,w,h,7000,['#5a5a5c','#2f2f32'],.4);c.fillStyle='#ececec';for(let i=0;i<44;i++)c.fillRect(150+i*40,62,22,4);c.fillRect(0,8,w,2);c.fillRect(0,h-10,w,2);for(const e of[14,w-54])for(let k=0;k<10;k++)c.fillRect(e,14+k*10.4,40,6);for(const e of[110,w-140])for(const s of[34,82])c.fillRect(e,s,30,12);c.fillStyle='rgba(20,20,22,.3)';c.fillRect(170,40,260,48);c.fillRect(w-430,40,260,48)}),{rep:false});
  const ryy=H(1270,620),run=new THREE.Mesh(new THREE.PlaneGeometry(580,46).rotateX(-Math.PI/2),std({map:rw,roughness:.88}));run.position.set(1270,ryy+.1,620);run.receiveShadow=true;W.group.add(run);for(let i=0;i<24;i++)for(const s of[-1,1])G.box(985+i*24.8,ryy,620+s*24.2,.4,.35,.4,0,'#ffe9a0');
  // helipad
  const hy=ay+.06;B.put(K.CYL,1090,hy-.5,480,'#4d4f52',9,.56,9);B.put(new THREE.RingGeometry(7.6,8.3,40).rotateX(-Math.PI/2),1090,hy+.1,480,'#f2f2ee');for(const s of[-1,1])B.box(1090+s*2.2,hy+.07,480,.9,.03,7,0,'#f2f2ee');B.box(1090,hy+.07,480,3.6,.03,.9,0,'#f2f2ee');for(let i=0;i<10;i++){const t=i/10*TAU;G.box(1090+Math.cos(t)*8.7,hy+.06,480+Math.sin(t)*8.7,.25,.1,.25,0,'#8fffb0')}
}

/* ================================================================== Zayed Cricket Stadium */
function cricketStadium(K){
  const X=260,Z=1190,{B,G,H,W,THREE,std,tex,cv,addBox,Batch,R,pick,lerp}=K,y=H(X,Z);W.pitch=[X,y+.1,Z];
  const N=80,GAP=-1.18,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),P=(r,a,h)=>[X+Math.cos(a)*r,y+h,Z+Math.sin(a)*r],seat=new Batch();
  for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU,mid=(a+b)/2;if(Math.abs(wrap(mid-GAP))<.1)continue;
    const main=Math.abs(wrap(mid-Math.PI))<.86,small=Math.abs(wrap(mid))<.62,u=[0,0,2,0,2,3,0,3];
    B.quad(P(72,a,-.5),P(72,b,-.5),P(72,b,1.2),P(72,a,1.2),'#f3f3ef');
    if(main||small){const c=['#1f7f86','#eceae2','#d9a441','#1f7f86'][(i/3|0)%4],top=main?25:15;
      seat.quad(P(73,b,1.4),P(73,a,1.4),P(90,a,9),P(90,b,9),c,u);B.quad(P(90,a,9),P(90,b,9),P(90,b,11.5),P(90,a,11.5),'#ddd8cc');
      if(main)seat.quad(P(90,b,12),P(90,a,12),P(107,a,23),P(107,b,23),c,u);else B.quad(P(90,a,11.5),P(90,b,11.5),P(108,b,15),P(108,a,15),'#e9e4d8');
      B.quad(P(108,b,-1),P(108,a,-1),P(108,a,top),P(108,b,top),i%2?'#eadfca':'#ded0b4');B.quad(P(107.9,a,-1),P(107.9,b,-1),P(107.9,b,top),P(107.9,a,top),'#cfc4ac');
      for(const h of main?[3,8,13,18]:[3,8])B.quad(P(108.12,b-.013,h),P(108.12,a+.013,h),P(108.12,a+.013,h+3),P(108.12,b-.013,h+3),'#3c5566');
      const q=P(91,mid,0);addBox(q[0],q[2],34,8.6,-mid,y-1,y+top)}
    else{ // grass bank
      B.quad(P(73,a,1.2),P(73,b,1.2),P(100,b,7.5),P(100,a,7.5),i%2?'#7f9d54':'#769449');B.quad(P(110,b,-.4),P(110,a,-.4),P(100,a,7.5),P(100,b,7.5),'#8da565');B.quad(P(72,a,1.2),P(72,b,1.2),P(73,b,1.2),P(73,a,1.2),'#f3f3ef');const q=P(90,mid,0);addBox(q[0],q[2],34,8.6,-mid,y-1,y+4.5)}}
  // sweeping roofs, like wings, over the two stands
  const arch=u=>.62+.38*Math.cos(u*1.35),roof=(c,half,r0,r1,lo,hi)=>{const rows=[];for(let i=0;i<=5;i++){const v=i/5,r=[];for(let j=0;j<=30;j++){const u=j/15-1;r.push(P(lerp(r0+(1-Math.cos(u*1.35))*10,r1,v),c-u*half,lerp(hi,lo,v)*arch(u)+Math.sin(v*3.14)*2.2))}rows.push(r)}K.sheet(B,rows,'#faf9f5',{both:true,k:.2,under:CEIL})};
  roof(Math.PI,.98,78,113,28,42);roof(0,.72,84,112,18,27);
  for(let i=-3;i<=3;i++){const q=P(110,Math.PI+i*.26,0);B.put(K.CYL8,q[0],y-1,q[2],'#e4e2da',.5,29.5*arch(i*.26/.98)+1.5,.5);if(Math.abs(i)<3){const s=P(109.4,i*.23,0);B.put(K.CYL8,s[0],y-1,s[2],'#e4e2da',.4,19*arch(i*.23/.72)+1.5,.4)}}
  // floodlights
  for(let i=0;i<4;i++){const a=i/4*TAU+.72,p=P(125,a,0),ra=-a+Math.PI/2;B.put(K.CYL,p[0],y-1,p[2],'#d5d8d8',.95,50,.75);B.box(p[0],y+48,p[2],15,9,.8,ra,'#70767a');addBox(p[0],p[2],2,2,0,y-1,y+50);for(let k=0;k<15;k++){const o=(k%5-2)*2.8,h=50+(k/5|0)*2.7,lx=p[0]+Math.cos(ra)*o-Math.cos(a)*.8,lz=p[2]-Math.sin(ra)*o-Math.sin(a)*.8;W.lamps.push([lx,y+h,lz,-99,1.6]);G.box(lx,y+h-.9,lz,1.9,1.8,.3,ra,'#eef2f4')}}
  // scoreboard on the south bank
  const s=P(103,1.5708,0);B.box(s[0],y+5,s[2],20,10,1.2,0,'#263038');B.box(s[0],y+7,s[2]-.65,18,7,.1,0,'#0d1418',{f:'b'});for(let i=0;i<6;i++)for(let k=0;k<2;k++)G.box(s[0]-7+i*2.8,y+8+k*2.8,s[2]-.72,1.7,1.9,.06,0,'#f0c23c',{f:'b'});for(const k of[-8,8])B.box(s[0]+k,y,s[2],.8,6,.8,0,'#8b9296');
  // field, stumps and seats
  const gt=tex(cv(1024,1024,(g,w)=>{const s=w/144;g.fillStyle='#4f8c37';g.fillRect(0,0,w,w);for(let i=0;i<18;i++){g.fillStyle=i%2?'rgba(125,180,75,.35)':'rgba(30,80,20,.12)';g.fillRect(i*w/18,0,w/18,w)}K.speckle(g,w,w,16000,['#6fae4a','#2f6a22'],.3);g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(w/2,w/2,66*s,0,7);g.stroke();g.setLineDash([10,10]);g.lineWidth=2;g.beginPath();g.arc(w/2,w/2,27*s,0,7);g.stroke();g.setLineDash([]);g.fillStyle='#cfae7c';g.fillRect(w/2-1.7*s,w/2-12*s,3.4*s,24*s);g.fillStyle='#fff';for(const q of[-1,1]){g.fillRect(w/2-1.6*s,w/2+q*8.8*s-1,3.2*s,2);g.fillRect(w/2-1.6*s,w/2+q*10*s-1,3.2*s,2)}}),{rep:false});
  const f=new THREE.Mesh(new THREE.CircleGeometry(72,64).rotateX(-Math.PI/2),std({map:gt,roughness:.95}));f.position.set(X,y+.12,Z);f.receiveShadow=true;W.group.add(f);for(const e of[-1,1])for(const k of[-.12,0,.12])B.put(K.CYL8,X+k,y+.12,Z+e*10,'#f0c23c',.025,.72,.025);
  W.group.add(seat.mesh(std({vertexColors:true,roughness:.75,side:THREE.DoubleSide,map:tex(cv(256,256,(g,w)=>{g.fillStyle='#fff';g.fillRect(0,0,w,w);for(let r=0;r<16;r++){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,r*16,w,4);for(let i=0;i<20;i++)if(R()<.42){g.fillStyle=pick(['#e8452c','#f0c23c','#2f64b0','#fff','#222','#3f8f5a','#e9e6dc']);g.fillRect(i*13+2,r*16+5,8,9);g.fillStyle=pick(['#6b4226','#c98a5a','#8a5a3a']);g.fillRect(i*13+4,r*16+3,4,4)}}}))}),true));
  // way in
  const e=P(92,GAP,0),r=-GAP;B.box(e[0],y-1,e[2],40,1.1,14,r,'#dcd5c5');for(const k of[-1,1]){const q=P(109,GAP+k*.088,0);B.box(q[0],y-1,q[2],1.6,9,1.6,r,'#eadfca');addBox(q[0],q[2],1.6,1.6,r,y-1,y+8)}const c=P(109,GAP,0);K.board(c[0],y+9,c[2],Math.PI/2-GAP,20,2.3,'ZAYED CRICKET STADIUM','#17505a','#fff',1);
}

/* ================================================================== flags */
/* red band at the hoist, then green, white and black. Length is twice the height. */
function uaeFlag(K){return K._flag??=K.tex(K.cv(800,400,g=>{['#00843d','#ffffff','#000000'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*400/3,800,134)});g.fillStyle='#ee161f';g.fillRect(0,0,200,400)}),{rep:false})}
function raise(K,x,y,z,pole,w,r){const {W,B,G,CYL}=K,h=w/2;B.put(CYL,x,y,z,'#eceeef',r,pole,r);G.put(K.SPH,x,y+pole+r*.7,z,GOLD,r*1.4);const f=K.wave(w,h,uaeFlag(K),Math.max(10,Math.round(w*.8)));f.position.set(x+r*.9,y+pole-h/2-r,z);f.rotation.y=.95;W.group.add(f);W.flags.push(f)}
function duneFlag(K){const s=K.W.summit;if(!s)return;const[x,y,z]=s;K.B.put(K.CYL,x,y-1.2,z,'#cbb592',1.1,1.5,1.1);raise(K,x,y+.2,z,8,4,.09);K.addBox(x,z,.3,.3,0,y,y+8)}

/* ================================================================== Heritage Village */
const WOVEN=['#c8a46a','#b98f55','#d3b27c','#ab8450'];
function heritageVillage(K){
  const F=K.frame(-1000,-480),{B,G,H,CYL,CYL8,rr,pick,W,addBox}=K,at=(a,b)=>{const q=F.at(a,b);return[q[0],H(q[0],q[1]),q[1]]};
  // giant flag on its round terrace
  {const[x,y,z]=at(38,-36);B.put(CYL,x,y-1.5,z,'#e6dfcf',9,1.9,9);for(const r of[0,.785])addBox(x,z,14,14,r,y-1,y+.4);B.put(CYL,x,y+.4,z,'#d8cfba',4,.9,4);addBox(x,z,5.6,5.6,0,y,y+1.3);raise(K,x,y+1.2,z,92,38,.8);addBox(x,z,2,2,0,y,y+92);for(let i=0;i<6;i++){const t=i/6*TAU,px=x+Math.cos(t)*7.6,pz=z+Math.sin(t)*7.6;W.lamps.push([px,y+1,pz,y+.4,1.2]);B.box(px,y+.4,pz,.4,.6,.4,t,'#4a4d50')}}
  // stage for the dancers: a swept circle of pale clay with low benches round it, open to the south
  {const[x,y,z]=at(15,25);W.dance=[x,y+.06,z];B.put(new K.THREE.CylinderGeometry(9.4,9.4,.66,40).translate(0,.33,0),x,y-.6,z,'#d9bd8e');addBox(x,z,13.2,13.2,0,y-1,y+.06);addBox(x,z,13.2,13.2,.785,y-1,y+.06);for(let i=0;i<14;i++){const t=i/14*TAU;if(Math.abs(Math.atan2(Math.sin(t-1.57),Math.cos(t-1.57)))<.5)continue;const px=x+Math.cos(t)*10.8,pz=z+Math.sin(t)*10.8,r=-t+Math.PI/2;B.box(px,y,pz,3.4,.42,.9,r,'#a2714a');B.box(px,y+.42,pz,3.4,.12,1,r,i%2?'#a3262c':'#c9a24a');addBox(px,pz,3.4,.9,r,y-1,y+.5)}
    for(const t of[.3,2.7,4,5.2]){const px=x+Math.cos(t)*13,pz=z+Math.sin(t)*13;B.put(CYL8,px,y,pz,'#7a5535',.08,3.2,.08);G.put(K.SPH,px,y+3.3,pz,'#ffd58a',.24);W.lamps.push([px,y+3.3,pz,y,.7])}}
  // arish: palm-frond houses, each slat its own shade
  const arish=(a,b,ry,w,d)=>{const[x,y,z]=at(a,b),N=K.frame(x,z,ry),h=2.7,t=1.5,n=Math.round(w/.42),m=Math.round(d/.42),e=d/2+.5;
    for(const s of[-1,1]){for(let i=0;i<n;i++){const p=-w/2+(i+.5)*w/n;if(s>0&&Math.abs(p)<.75)continue;N.box(B,p,y,s*d/2,w/n*.94,h+rr(-.1,.12),.1,pick(WOVEN))}for(let i=0;i<m;i++){const p=-d/2+(i+.5)*d/m;N.box(B,s*w/2,y,p,.1,h+t*(1-Math.abs(p)/(d/2))+rr(-.08,.05),d/m*.94,pick(WOVEN))}
      for(let k=0;k<4;k++){const u=k/4,v=(k+1.15)/4,j=w/2+.4;N.quad2(B,[-j,y+h+t*u-.12+k*.03,s*e*(1-u)],[j,y+h+t*u-.12+k*.03,s*e*(1-u)],[j,y+h+t*v+k*.03,s*e*(1-v)],[-j,y+h+t*v+k*.03,s*e*(1-v)],WOVEN[(k+(s>0?1:0))%4])}
      for(const yy of[.8,1.9])N.box(B,s*(w/2+.75)/2,y+yy,d/2+.08,(w-1.5)/2,.07,.06,'#7a5535');N.solid(s*w/2,0,.3,d,y-1,y+4);N.solid(s*(w/2+.75)/2,d/2,(w-1.5)/2,.3,y-1,y+4)}
    N.box(B,0,y+h+t-.05,0,w+1,.16,.3,'#7a5535');N.box(B,0,y,-.1,w-.3,.05,d-.3,'#8f2f33');N.solid(0,-d/2,w,.3,y-1,y+4)};
  arish(-14,-22,0,7,5);arish(-3,-24,.12,6,4.6);arish(-26,-14,.5,7,5);arish(8,-24,-.15,6,4.6);
  // coral-stone merchant house with a wind tower
  {const[x,y,z]=at(-36,14),N=K.frame(x,z,Math.PI/2),c='#e3cfa9',c2='#d3ba8c',wd='#6b4425';N.box(B,0,y-1,0,18,6.4,12,c);N.solid(0,0,18,12,y-1,y+5.4);N.box(B,0,y+5.4,0,18.6,.35,12.6,c2);K.teeth(N,B,-9,6,9,6,y+5.75,c,1.3,.9,.8);for(let i=0;i<5;i++){if(i==2)continue;N.put(K.pane,K.archPane(.62,1.5),-7.2+i*3.6,y+2.6,6.04,'#e8d8b8');N.box(B,-7.2+i*3.6,y+.9,6.1,1.7,.16,.2,c2)}N.box(B,0,y,6.05,2,3,.16,wd);N.box(B,0,y+3,6.1,2.6,.3,.3,c2);
    const tx=-6,tz=-2;N.box(B,tx,y+5.4,tz,4,5.6,4,c);for(const s of[-1,1]){for(const t of[-1.2,0,1.2]){N.box(B,tx+t,y+11,tz+s*1.85,.34,3.4,.34,c);N.box(B,tx+s*1.85,y+11,tz+t,.34,3.4,.34,c);for(const h of[8,9.4]){N.box(B,tx+t,y+h,tz+s*2.3,.12,.12,.8,wd);N.box(B,tx+s*2.3,y+h,tz+t,.8,.12,.12,wd)}}for(const t of[-1,1])N.box(B,tx+s*1.85,y+11,tz+t*1.85,.42,3.4,.42,c);N.box(B,tx,y+11,tz,4.4,3.4,.16,c2,{},s*.785)}N.box(B,tx,y+14.4,tz,4.4,.4,4.4,c2);K.teeth(N,B,tx-2.1,tz+2.1,tx+2.1,tz+2.1,y+14.8,c,1,.7,.7);N.solid(tx,tz,4,4,y+5,y+15)}
  // round watchtower
  {const[x,y,z]=at(-52,-22),c='#dcc59c';B.put(new K.THREE.CylinderGeometry(2.7,3.4,9.5,16,1,true).translate(0,4.75,0),x,y-.5,z,c);B.put(CYL,x,y+8.7,z,'#cbb083',2.9,.35,2.9);for(let i=0;i<10;i++){const t=i/10*TAU,C=Math.cos(t),S=Math.sin(t);B.box(x+C*2.6,y+9,z-S*2.6,1,1,.3,t+Math.PI/2,c,{taper:.5});if(i%2)B.box(x+C*2.9,y+6.2,z-S*2.9,.3,.8,.3,t+Math.PI/2,'#4c3b28')}for(const r of[0,.785])addBox(x,z,5.8,5.8,r,y-1,y+9)}
  // souk lane: stalls with woven roofs, pots, baskets and spices
  for(let i=0;i<8;i++){const row=i%2,[x,y,z]=at(-22+(i>>1)*6.4,row?10:1),N=K.frame(x,z,row?Math.PI:0);if(Math.hypot(x-W.dance[0],z-W.dance[2])<15)continue;for(const s of[-1,1])for(const t of[-1,1])N.put(B,CYL8,s*2.5,y,t*1.4,'#7a5535',.09,2.9,.09);N.quad2(B,[-2.9,y+2.7,1.9],[2.9,y+2.7,1.9],[2.9,y+3.2,-1.7],[-2.9,y+3.2,-1.7],pick(WOVEN));N.box(B,0,y,.6,4.6,.8,1,'#9a6f45');N.box(B,0,y+.8,.6,4.7,.06,1.1,pick(['#a3262c','#1f6d6a','#c9a24a','#3a4f86']));N.solid(0,.6,4.6,1,y-1,y+.85);
    for(let k=0;k<6;k++){const a=-1.9+k*.76,m=(i>>1)%3;if(m==0)N.put(B,K.SPH,a,y+1.05,.6,pick(['#b5673a','#9c4f2a','#c98a5a']),.22,.26,.22);else if(m==1)N.put(B,CYL8,a,y+.86,.6,pick(['#c8a46a','#a3262c','#3a6f5a']),.24,.22,.24);else N.put(B,K.CONE,a,y+.86,.6,pick(['#d9a02c','#b3341f','#7a3b1c','#c9b23a']),.24,.34,.24)}N.box(B,0,y+.9,-1.5,4.6,1.7,.06,pick(['#8f2f33','#1f5a66','#b98f35','#efe6d2']))}
  {const[x,y,z]=at(6,52);dhow(K,x,y,z,.18)}
  for(const[a,b]of[[-24,30],[-46,30],[-30,-34],[20,-8],[-6,-38],[46,4],[34,36],[-60,0],[18,-46]]){const q=at(a,b);K.palm(q[0],q[2],1)}for(const[a,b]of[[-25,5.5],[-6,5.5],[-10,-15]]){const q=at(a,b);W.lamps.push([q[0],q[1]+2.6,q[2],q[1],.6]);B.put(CYL8,q[0],q[1],q[2],'#7a5535',.06,2.6,.06)}
  const b=at(-14,44);K.board(b[0],b[1]+3,b[2],0,9,1.5,'HERITAGE VILLAGE  القرية التراثية','#5a3216','#f4e2bd');for(const s of[-1,1])B.box(b[0]+s*4,b[1]-.5,b[2]-.2,.22,3.6,.22,0,'#6b4425');addBox(b[0],b[2],9,.4,0,b[1],b[1]+4);
}
/* a wooden dhow resting on props: lofted hull, raked mast, long yard with the sail furled */
function dhow(K,x,y,z,ry){const F=K.frame(x,z,ry),{B,lerp}=K,n=18,y0=y+1,wd='#6b4425',sec=t=>{const s=t*2-1,e=Math.abs(s);return{a:s*8.2,w:2.4*Math.pow(Math.max(0,1-Math.pow(e,2.6)),.75),sh:2.6+1.9*Math.pow(e,2.4)*(s>0?1.25:.9),k:.25*e}};
  for(const side of[-1,1]){const rows=[];for(let i=0;i<=5;i++){const v=i/5,r=[];for(let j=0;j<=n;j++){const q=sec(side>0?j/n:1-j/n);r.push([q.a*(1+.1*v),y0+lerp(q.k,q.sh,Math.pow(v,1.15)),side*q.w*Math.pow(v,.55)])}rows.push(r)}F.sheet(B,rows,i=>i>4?'#d8b67e':i%2?'#7a4a28':'#8a5a34',{both:true,k:.25})}
  for(let j=0;j<n;j++){const p=sec(j/n),q=sec((j+1)/n),h=y0+1.9,c=[[p.a,h,p.w*.85],[q.a,h,q.w*.85],[q.a,h,-q.w*.85],[p.a,h,-p.w*.85]];if(!j)c.push(c.shift());F.quad(B,...c,j%2?'#a37a4c':'#b0875a')}
  F.put(B,K.CYL8,1.5,y0+1.5,0,wd,.16,10,.16,0,0,-.1);F.put(B,K.CYL8,-5.2,y0+6.6,0,wd,.09,16,.09,0,0,-1.12);F.put(B,K.CYL8,-4.6,y0+6.6,0,'#efe6d2',.26,14,.2,0,0,-1.12);F.box(B,-6,y0+1.9,0,3,1.3,2.6,'#8a5a34');for(const a of[-5,-1.5,2,5.4])for(const s of[-1,1])F.box(B,a,y-.3,s*1.7,.2,2.6,.2,'#5b3b22');F.solid(0,0,15,4.6,y-1,y+4.6)}

/* ================================================================== mangroves */
function mangroveWalk(K){
  const {B,H,D,R,rr,pick,addBox,W}=K,CX=650,CZ=-650;
  // keep the walk clear of any road that crosses the islet
  const segs=[];for(const r of D.ROADS||[]){const n=r.ids.map(k=>new K.THREE.Vector3(D.NODES[k][0],0,D.NODES[k][1])),p=new K.THREE.CatmullRomCurve3(n,!!r.loop,'centripetal').getPoints(n.length*8);for(let i=1;i<p.length;i++)segs.push([[p[i-1].x,p[i-1].z],[p[i].x,p[i].z],r.w/2])}
  const road=(x,z)=>{let m=1e9;for(const[a,b,w]of segs){const dx=b[0]-a[0],dz=b[1]-a[1],t=K.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);m=Math.min(m,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)-w)}return m};
  const n=64,walk=[],spur=[];for(let i=0;i<n;i++){const t=i/n*TAU,r=1+.13*Math.sin(3*t+1)+.06*Math.sin(5*t);walk.push([CX+Math.cos(t)*52*r,CZ+Math.sin(t)*40*r])}for(let i=1;i<=12;i++)spur.push([walk[8][0]+i*2.6,walk[8][1]+i*4.4]);
  const top=(x,z)=>Math.max(H(x,z),1.6)+.42,wood=['#a9835a','#9c774f','#b48f66','#a07c56'],end=spur[11];
  /* one bay of planks, beams, posts and rails; open = no rail on that side */
  const deck=(P,Q,k,open=0)=>{const dx=Q[0]-P[0],dz=Q[1]-P[1],L=Math.hypot(dx,dz),x=(P[0]+Q[0])/2,z=(P[1]+Q[1])/2;if(road(x,z)<5)return;const y=top(x,z),F=K.frame(x,z,Math.atan2(-dz,dx)),m=Math.round(L/.62);for(let i=0;i<m;i++)F.box(B,-L/2+(i+.5)*L/m,y-.1,0,L/m*.9,.1,2.7,wood[(i+k)%4],{f:'fblrt'});
    for(const s of[-1,1]){F.box(B,0,y-.32,s*1.1,L+.1,.22,.16,'#7a5b3c');F.box(B,-L/2,-2,s*1.1,.18,y+1.9,.18,'#6b4f34',{f:'fblr'});if(s==open)continue;F.box(B,0,y+1,s*1.32,L+.12,.1,.13,'#8a6a47');F.box(B,0,y+.52,s*1.32,L+.12,.06,.06,'#8a6a47');F.box(B,-L/2,y-.1,s*1.32,.12,1.15,.12,'#7a5b3c');F.solid(0,s*1.32,L,.14,y-.2,y+1.05)}F.solid(0,0,L+.4,2.7,y-.5,y)};
  // the ring, open on its outer side at four places and where the look-out path leaves
  for(let i=0;i<n;i++)deck(walk[i],walk[(i+1)%n],i,[7,8,23,24,39,40,55,56].includes(i)?-1:0);let p=walk[8];spur.forEach((q,i)=>{if(i)deck(p,q,i);else deck([p[0]+1,p[1]+1.6],q,i);p=q});
  // look-out with a woven shade roof
  if(road(...end)>9){const[x,z]=end,y=top(x,z),F=K.frame(x,z,.52);F.box(B,0,y-.14,0,8,.14,8,'#a9835a');F.solid(0,0,8,8,y-.5,y);for(const s of[-1,1])for(const t of[-1,1])F.box(B,s*3.6,-2,t*3.6,.24,y+5,.24,'#6b4f34');for(let i=0;i<4;i++){const c=[[-4.6,4.6],[4.6,4.6],[4.6,-4.6],[-4.6,-4.6]],a=c[i],b=c[(i+1)%4];F.quad2(B,[a[0],y+3,a[1]],[b[0],y+3,b[1]],[0,y+5,0],[0,y+5,0],WOVEN[i])}F.box(B,0,y,0,2.4,.45,.6,'#8a6a47');F.solid(0,0,2.4,.6,y,y+.45);W.lamps.push([x,y+2.7,z,y,.6])}
  // mangroves: stilt roots and a dark tangled crown
  const blob=n=>{const g=new K.THREE.IcosahedronGeometry(1,n),P=g.attributes.position;for(let i=0;i<P.count;i++){const k=1+.26*Math.sin(P.getX(i)*7+P.getY(i)*5)*Math.cos(P.getZ(i)*6);P.setXYZ(i,P.getX(i)*k,P.getY(i)*k*.62,P.getZ(i)*k)}P.needsUpdate=true;g.setAttribute('normal',P.clone());return g},crown=blob(1),root=new K.THREE.CylinderGeometry(1,1,1,3,1,true).translate(0,.5,0);
  const tree=[0,1].map(v=>K.tpl(b=>{for(let i=0;i<6;i++){const t=i/6*TAU;b.put(root,Math.cos(t)*.85,-.5,Math.sin(t)*.85,'#8a735c',.05,1.9,.05,-t-Math.PI/2,.5)}b.put(root,0,.9,0,'#8a735c',.12,1.6,.12);for(const[x,y,z,s,c]of v?[[0,3,0,1.7,'#fff'],[1.1,2.5,.4,1.2,'#dfe8d8'],[-.9,2.6,-.7,1.3,'#eef2e6']]:[[.3,2.7,0,1.5,'#fff'],[-1,2.4,.6,1.15,'#e2ead8']])b.put(crown,x,y,z,c,s,s,s,x*3)}));
  for(let i=0,k=0;i<900&&k<130;i++){const x=CX+rr(-95,95),z=CZ+rr(-90,90),h=H(x,z);if(h<-1.4||road(x,z)<6||Math.hypot(x-end[0],z-end[1])<8)continue;let d=1e9;for(const q of[...walk,...spur])d=Math.min(d,Math.hypot(x-q[0],z-q[1]));if(d<4.4)continue;k++;const s=rr(.85,1.5);B.put(tree[k%2],x,Math.max(h,-.3),z,pick(['#5f7f3f','#527238','#6c8a48','#4b6a38']),s,s,s,R()*TAU);if(k%2==0)addBox(x,z,.8,.8,0,h-1,h+3)}
}

/* ================================================================== Bedouin camp */
function bedouinCamp(K){
  const F=K.frame(-560,960),{B,G,H,CYL8,W,pick}=K,y0=H(-560,960);
  // long dark goat-hair tents: humped roof on three rows of poles, open at the front, rugs and cushions inside
  const tent=(a,b,ry,w)=>{const q=F.at(a,b),N=K.frame(q[0],q[1],ry),y=H(q[0],q[1]),d=5.4,n=Math.round(w/3),ks=6,m=n*4,bk=-.45*d,fr=.55*d;
    // u along the tent, v from the front edge (0) over the ridge to the back (1)
    const Y=(u,v)=>{const p=Math.abs(((u*n)%1+1)%1-.5)*2,ridge=v<.45?.38+.62*v/.45:1-(v-.45)/.55;return y+1.25+1.75*ridge-.24*(1-p)*(1-Math.abs(v-.45))};
    const rows=[];for(let i=0;i<=ks;i++){const r=[],v=i/ks;for(let j=0;j<=m;j++)r.push([(j/m-.5)*w,Y(j/m,v),fr+(bk-fr)*v]);rows.push(r)}N.sheet(B,rows,i=>i==0||i==ks?'#d9cdb4':['#2a211d','#332823','#241c19'][i%3],{both:true,k:.3});
    N.quad2(B,[-w/2,y,bk],[w/2,y,bk],[w/2,Y(1,1),bk],[-w/2,Y(0,1),bk],'#3a2d27');for(const s of[-1,1]){N.quad2(B,[s*w/2,y,bk],[s*w/2,y,.4*d],[s*w/2,y+1.7,.4*d],[s*w/2,Y(1,1),bk],'#8f2f33');N.solid(s*w/2,0,.3,d*.85,y-1,y+2.6)}N.solid(0,bk,w,.3,y-1,y+2.6);
    for(let i=0;i<=n;i++){const p=-w/2+i*w/n;N.put(B,CYL8,p,y,.1*d,'#7a5a3a',.06,3,.06);N.put(B,CYL8,p,y,fr,'#7a5a3a',.05,1.9,.05);N.put(B,CYL8,p,y,fr+1.9,'#c9b48c',.02,2.65,.02,0,-.8)}
    N.box(B,0,y,0,w-.6,.05,d*.8,'#8f2430');for(let i=0;i<n;i++)N.box(B,-w/2+(i+.5)*w/n,y+.05,0,w/n*.7,.02,d*.6,i%2?'#c9a24a':'#22485a');for(let i=0;i<n*2;i++){const p=-w/2+(i+.5)*w/(n*2),e=w/(n*2);N.box(B,p,y+.05,-.34*d,e*.86,.3,.8,pick(['#a3262c','#22485a','#c9a24a']));N.box(B,p,y+.3,-.42*d,e*.8,.5,.22,pick(['#a3262c','#efe0c0','#22485a']))}};
  tent(0,-14,0,15);tent(-17,-3,Math.PI/2+.25,12);tent(17,-2,-Math.PI/2-.2,12);
  // fire ring, coffee pots, rugs to sit on
  const q=F.at(0,3);for(let i=0;i<12;i++){const t=i/12*TAU;B.put(K.SPH,q[0]+Math.cos(t)*1.1,y0+.1,q[1]+Math.sin(t)*1.1,pick(['#8b7a66','#a08c74','#75675a']),.24,.18,.24)}for(let i=0;i<5;i++){const t=i*1.26;B.put(CYL8,q[0]+Math.cos(t)*.55,y0+.05,q[1]+Math.sin(t)*.55,'#3b2a1e',.08,1.05,.08,-t-Math.PI/2,.62)}for(let i=0;i<4;i++)G.put(K.CONE,q[0]+Math.cos(i*1.7)*.2,y0+.2,q[1]+Math.sin(i*1.7)*.2,i%2?'#ff9a3c':'#ffcf5a',.2,.75+i*.12,.2);W.lamps.push([q[0],y0+.8,q[1],y0,.9]);K.addBox(q[0],q[1],1.8,1.8,0,y0-1,y0+.7);
  const pot=K.lathe([[.34,0],[.4,.12],[.3,.5],[.16,.75],[.2,.95],[.06,1.05],[.05,1.25],[0,1.3]],10);K.gold.put(pot,q[0]+1.5,y0,q[1]+.5,GOLD,.55);K.gold.put(pot,q[0]+1.7,y0,q[1]-.1,'#cfa24a',.45);
  for(let i=0;i<7;i++){const t=.5+i*.9,px=q[0]+Math.cos(t)*3.6,pz=q[1]+Math.sin(t)*3.6,r=-t+Math.PI/2;B.box(px,y0,pz,2.4,.06,1.4,r,i%2?'#8f2430':'#22485a');B.box(px,y0+.06,pz,2.1,.02,1,r,'#c9a24a');B.put(K.SPH,px,y0+.2,pz,pick(['#efe0c0','#a3262c']),.42,.2,.3,r)}
  // water jars, firewood, lanterns on posts
  for(let i=0;i<5;i++){const p=F.at(-9.5+i*.8,-7.6+(i%2)*.6);B.put(K.SPH,p[0],y0+.42,p[1],'#b5764a',.36,.45,.36);B.put(CYL8,p[0],y0+.78,p[1],'#a3653b',.15,.22,.15)}for(let i=0;i<8;i++){const p=F.at(9+(i%4)*.3,8);B.put(CYL8,p[0],y0+.15+(i>>2)*.24,p[1]-1,'#6b4f34',.12,2,.12,0,Math.PI/2)}
  for(const[a,b]of[[-9,9],[9,12],[-11,-13],[11,-13]]){const p=F.at(a,b),y=H(p[0],p[1]);B.put(CYL8,p[0],y,p[1],'#6b4f34',.06,2.3,.06);B.box(p[0],y+2.2,p[1],.28,.4,.28,0,'#caa04a');W.lamps.push([p[0],y+2.4,p[1],y,.6])}
  for(const[a,b]of[[-26,-18],[26,-19],[-28,14],[28,15]]){const p=F.at(a,b);K.palm(p[0],p[1],.95)}
}
