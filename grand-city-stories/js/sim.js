// Everything that lives in the city without you: traffic, walkers, trains, planes, dancers, cows.
import * as THREE from 'three';
import * as D from './data.js';
import {W,H,edges,adj,streets,roads,along,bridgeY,groundAt,maskAt,M,lerp,clamp,waterAt,shared} from './world.js';
import {Human,MAKE,plane,train,cow,dog,camel,cat,VM} from './actors.js';
import {G} from './state.js';
const R=Math.random,rr=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0],dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const cars=[],peds=[],folk=[],beasts=[],dancers=[];
let scene,trainCars,trainX=-900,trainWait=0,jet,jetT=30,T={};
const COL=['#f4f4f0','#c9ccd0','#8a1a1f','#1d2f52','#2b2d30','#d8d2c4','#5e7d8c','#b3541e','#efe9da','#3a5a44'];
export const roadY=(x,z)=>{const b=bridgeY(x,z),h=H(x,z);return Math.max(b,h)};
export function initSim(sc,q){scene=sc;const n=q.cars,mix=D.CITY.traffic;
  for(let i=0;i<n;i++){const t=mix[i%mix.length],v=MAKE[t](t=='auto'?pick(['#f0b81c','#f0b81c','#2f8f4a']):t=='bus'?pick(['#b3202e','#1f6d8a','#2f7a45']):t=='truck'?pick(['#e2571c','#1f4f8f','#c98a1c']):t=='taxi'?(D.CITY.taxi||'#f4f4f0'):pick(COL));scene.add(v.g);const c={v,s:0,sp:0,want:rr(8,14)*(t=='bus'||t=='truck'?.75:t=='auto'?.72:1),x:0,z:0,yaw:0,push:[0,0],id:i,r:Math.max(v.L*.42,.8)};if(v.two||t=='auto'){const h=new Human(pick([D.LOOKS.check,D.LOOKS.tee,D.LOOKS.khaki||D.LOOKS.check,{...D.LOOKS.blue,f:0,helmet:'#c3161f'},{...D.LOOKS.midnight,helmet:'#222'}]),i);h.o.position.set(...v.seat);h.pose(v.pose,0,0,0);v.g.add(h.o);c.h=h}cars.push(c);placeCar(c,true)}
  const looks=D.CITY.pedLooks.map(k=>D.LOOKS[k]);
  for(let i=0;i<q.peds;i++){const h=new Human(looks[i%looks.length],i+3);scene.add(h.o);const p={h,x:0,z:0,yaw:0,sp:rr(1,1.5),hi:0,dodge:0,id:i};peds.push(p);placePed(p,true)}
  D.PEOPLE.forEach((p,i)=>{const h=new Human(D.LOOKS[p.look],i+20);h.o.position.set(p.x,groundAt(p.x,p.z,H(p.x,p.z)+3),p.z);scene.add(h.o);folk.push({...p,i,h,yaw:R()*6})});
  // dancers and drummers at Morabadi
  for(let i=0;i<11;i++){const d=i>8,h=new Human(d?D.LOOKS.drummer:D.LOOKS.dancer,i+40);scene.add(h.o);dancers.push({h,d,i});if(d){const m=new THREE.Mesh(new THREE.CylinderGeometry(.17,.13,.75,14),new THREE.MeshStandardMaterial({color:'#8a3a1c',roughness:.6}));m.rotation.z=Math.PI/2;m.position.set(0,1.0,.28);h.o.add(m);const e=new THREE.Mesh(new THREE.CylinderGeometry(.171,.171,.03,14),new THREE.MeshStandardMaterial({color:'#efe0c0'}));e.position.y=.37;m.add(e)}else if(D.CITY.dance=='ayyala'){const s=new THREE.Mesh(new THREE.CylinderGeometry(.012,.014,1,6),new THREE.MeshStandardMaterial({color:'#7a5230',roughness:.7}));s.position.set(0,-.55,.42);s.rotation.x=1.35;h.b[8].add(s)}}
  D.CITY.beasts.forEach(([x,z,k],i)=>{const o=k=='camel'?camel():k=='cat'?cat(pick(['#c98a4a','#6b6258','#e8dcc8','#2b2622'])):k=='dog'?dog(pick(['#b98a52','#e6d3b0','#4a3626'])):cow(i%4==1?'#6b4a34':i%4==2?'#2b2422':'#efe6d6',k=='goat');scene.add(o);beasts.push({o,x,z,yaw:R()*6,t:rr(0,5),go:0,hx:x,hz:z})});
  trainCars=D.RAIL_Z==null?[]:train();for(const c of trainCars)scene.add(c.g);jet=plane();jet.done('#f6f6f2',{});scene.add(jet.g);for(const[x,y,z,r,c]of D.CITY.planes){const p=plane();p.done(c,{});p.g.position.set(x,y,z);p.g.rotation.y=r;scene.add(p.g)}
}
const me=()=>G.focus||{x:0,z:0};
function placeCar(c,first){const f=me();for(let k=0;k<30;k++){const e=pick(edges),s=R()*e.len,p=along(e,s),d=Math.hypot(p.x-f.x,p.z-f.z);if(d<(first?25:120)||d>(first?300:320))continue;if(!first&&G.camDir&&d<260&&((p.x-f.x)*G.camDir.x+(p.z-f.z)*G.camDir.z)/d>.35)continue;if(cars.some(o=>o!==c&&o.e&&Math.hypot(o.x-p.x,o.z-p.z)<14))continue;c.e=e;c.d=R()<.5?1:-1;c.s=s;c.sp=c.want*.6;const l=lane(c);c.x=p.x+p.tz*l*c.d;c.z=p.z-p.tx*l*c.d;c.yaw=Math.atan2(p.tx*c.d,p.tz*c.d);c.push=[0,0];c.stuck=0;return}c.e??=edges[0]}
const LH=D.CITY.right?-1:1;  // which side of the road traffic keeps to
const lane=c=>(c.v.two||c.v.type=='auto'?c.e.w*.32:c.e.w*.22)*LH;
export function targetOf(c,ah){let e=c.e,d=c.d,s=c.s+ah*d;if(s>e.len||s<0){if(!c.nx){const n=d>0?e.b:e.a,o=(adj[n]||[]).filter(q=>q.e!==e);c.nx=o.length?pick(o):{e,d:-d}}const ov=s>e.len?s-e.len:-s;e=c.nx.e;d=c.nx.d;s=d>0?ov:e.len-ov}const p=along(e,s,T),l=(c.v.two||c.v.type=='auto'?e.w*.32:e.w*.22)*LH;return[p.x+p.tz*l*d,p.z-p.tx*l*d]}
function stepCar(c,dt){
  const f=me(),d0=Math.hypot(c.x-f.x,c.z-f.z);if(d0>350){placeCar(c);return}
  c.s+=c.sp*dt*c.d;if(c.s>c.e.len||c.s<0){const ov=c.s<0?-c.s:c.s-c.e.len;if(!c.nx)targetOf(c,ov+1);c.e=c.nx.e;c.d=c.nx.d;c.s=c.d>0?ov:c.e.len-ov;c.nx=null}
  const la=4+c.sp*.45+c.v.L*.4,[tx,tz]=targetOf(c,la),fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);let want=c.want;
  const ty=Math.atan2(tx-c.x,tz-c.z);let da=Math.atan2(Math.sin(ty-c.yaw),Math.cos(ty-c.yaw));want*=1-clamp(Math.abs(da)*.9,0,.65);
  const see=(x,z,r)=>{const dx=x-c.x,dz=z-c.z,a=dx*fx+dz*fz,b=Math.abs(dx*fz-dz*fx);if(a>0&&a<c.v.L*.5+r+5+c.sp*.9&&b<c.v.Wd*.5+r*.55+.35)want=Math.min(want,Math.max(0,(a-c.v.L*.5-r-1.6)*1.1))};
  if(d0<260){for(const o of cars)if(o!==c&&Math.abs(o.x-c.x)<22&&Math.abs(o.z-c.z)<22)see(o.x,o.z,o.v.L*.42);const P=G.player;if(P){if(G.veh)see(G.veh.x,G.veh.z,G.veh.v.L*.45);else if(Math.abs(P.y-c.y)<3)see(P.x,P.z,.8)}for(const b of beasts)if(Math.abs(b.x-c.x)<16&&Math.abs(b.z-c.z)<16)see(b.x,b.z,.8)}
  if(want<.4&&c.sp<.4){c.stuck=(c.stuck||0)+dt;if(c.stuck>4&&R()<dt*.3)G.events.honk?.(c.x,c.z,c.v.horn);if(c.stuck>16&&d0>70)placeCar(c)}else c.stuck=0;
  c.sp+=clamp(want-c.sp,-9*dt,3.2*dt);c.yaw+=clamp(da,-1.9*dt*(1+c.sp*.12),1.9*dt*(1+c.sp*.12))*(c.sp>.3?1:0);
  // track the true position: heading times speed, pulled gently to the lane
  c.x+=Math.sin(c.yaw)*c.sp*dt+c.push[0]*dt;c.z+=Math.cos(c.yaw)*c.sp*dt+c.push[1]*dt;c.push[0]*=Math.exp(-4*dt);c.push[1]*=Math.exp(-4*dt);const p=along(c.e,c.s,T),l=lane(c);const ex=p.x+p.tz*l*c.d-c.x,ez=p.z-p.tx*l*c.d-c.z,el=Math.hypot(ex,ez);if(el>9){c.x+=ex*dt;c.z+=ez*dt}
  const y=roadY(c.x,c.z)+.17,hl=c.v.wb/2,yf=roadY(c.x+Math.sin(c.yaw)*hl,c.z+Math.cos(c.yaw)*hl),yb=roadY(c.x-Math.sin(c.yaw)*hl,c.z-Math.cos(c.yaw)*hl);c.y=y;const g=c.v.g;g.visible=d0<360;g.position.set(c.x,(yf+yb)/2+.17,c.z);g.rotation.set(-Math.atan2(yf-yb,2*hl),c.yaw,c.v.two?-da*.35:0,'YXZ');for(const w of c.v.wheels){w.m.rotation.x+=c.sp*dt/w.r;if(w.steer)w.h.rotation.y=clamp(da,-.5,.5)}if(c.v.steerG)c.v.steerG.rotation.y=clamp(da*.4,-.3,.3)}
const walks=[],WP=new Map();
function placePed(p,first){if(!walks.length){for(const r of roads)walks.push({r,o:r.w/2+(D.LAND?3.6:1.7)});for(const r of streets)walks.push({r,o:3.9});for(const w of walks)for(let s=4;s<w.r.len-4;s+=9){const q=along(w.r,s);if(D.URBAN.at(q.x,q.z)<.15)continue;const k=Math.floor(q.x/40)+','+Math.floor(q.z/40);let l=WP.get(k);if(!l)WP.set(k,l=[]);l.push([w,s]);if(w.o>4)l.push([w,s])}}const f=me();for(let k=0;k<26;k++){const l=WP.get(Math.floor(f.x/40+rr(-2.7,2.7))+','+Math.floor(f.z/40+rr(-2.7,2.7)));if(!l)continue;const[w,s]=pick(l),q=along(w.r,s),d=Math.hypot(q.x-f.x,q.z-f.z);if(d>105||d<(first?6:45)||D.URBAN.at(q.x,q.z)<.15)continue;p.w=w;p.s=s;p.sd=R()<.5?1:-1;p.d=R()<.5?1:-1;p.dodge=0;p.off=0;p.on=true;return}p.on=false;p.x=1e5;p.t=rr(.5,3)}
function stepPed(p,dt,t){const f=me();if(!p.on){p.h.o.visible=false;p.t-=dt;if(p.t<0)placePed(p);return}
  const d=Math.hypot(p.x-f.x,p.z-f.z);let mode='walk',sp=p.sp;const q=along(p.w.r,p.s,T);let o=p.w.o*p.sd+(p.off||0);if(D.LAND&&p.w.o>5&&bridgeY(q.x,q.z)>H(q.x,q.z)+.6)o-=1.7*p.sd;if(p.x>9e4||p.nw!==p.w){p.nw=p.w}
  p.x=q.x-q.tz*o;p.z=q.z+q.tx*o;if(Math.hypot(p.x-f.x,p.z-f.z)>130){placePed(p);return}
  let yaw=Math.atan2(q.tx*p.d,q.tz*p.d);const m=maskAt(p.x+q.tx*p.d*1.5,p.z+q.tz*p.d*1.5);if(m==M.BLD||m==M.WATER)p.d*=-1;
  const V=G.veh;if(V&&!V.v.heli&&V.sp>4){const a=p.x-V.x,b=p.z-V.z,e=Math.hypot(a,b);if(e<9&&(a*V.vx+b*V.vz)>0&&!p.dodge){p.dodge=1.6;G.events.say?.(p,pick(D.CITY.shouts));if(e<4.5)G.events.scare?.()}}
  if(p.dodge>0){p.dodge-=dt;mode='run';sp=0;p.off=clamp((p.off||0)+p.sd*dt*3.4,-3,3);yaw=Math.atan2(-q.tz*p.sd,q.tx*p.sd)}else if(p.off)p.off*=Math.exp(-dt);
  if(p.hi>0){p.hi-=dt;mode=p.h.f&&D.CITY.id=='ranchi'?'namaste':'wave';sp=0;yaw=Math.atan2(f.x-p.x,f.z-p.z)}
  p.s+=sp*p.d*dt;if(p.s<2||p.s>p.w.r.len-2){p.d*=-1;p.s=clamp(p.s,2,p.w.r.len-2)}
  p.y=roadY(p.x,p.z)+.12;p.yaw+=Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw))*Math.min(1,dt*7);const g=p.h.o;g.visible=true;g.position.set(p.x,p.y,p.z);g.rotation.y=p.yaw;if(d<70||(p.id+G.frame)%3==0)p.h.pose(mode,t,sp||3,d<70?dt:dt*3)}
export function stepSim(dt,t){
  for(const c of cars)stepCar(c,dt);for(const p of peds)stepPed(p,dt,t);const f=me();
  for(const p of folk){const d=Math.hypot(p.x-f.x,p.z-f.z);p.h.o.visible=d<220;if(d>220)continue;const y=d<9?Math.atan2(f.x-p.x,f.z-p.z):p.yaw+Math.sin(t*.1+p.i)*.6;p.a??=y;p.a+=Math.atan2(Math.sin(y-p.a),Math.cos(y-p.a))*Math.min(1,dt*4);p.h.o.rotation.y=p.a;p.h.pose(p.act||(d<7&&!G.met.has(p.i)?'wave':'idle'),t,0,dt)}
  const[dx,dy,dz]=W.dance;const dd=Math.hypot(dx-f.x,dz-f.z);for(const d of dancers){d.h.o.visible=dd<260;if(dd>260)continue;if(D.CITY.dance=='ayyala'){const row=d.i%2?1:-1,k=d.d?0:((d.i>>1)-2)*1.35+(row>0?.4:0),s=Math.sin(t*1.5)*.35;d.h.o.position.set(d.d?dx+(d.i-9.5)*1.6:dx+k,dy+.05,d.d?dz:dz+row*(3+s));d.h.o.rotation.y=d.d?0:row>0?Math.PI:0;d.h.pose(d.d?'drum':'ayyala',t,0,dt);continue}if(d.d){const a=(d.i-9)*.9+.6;d.h.o.position.set(dx+Math.cos(a)*1.7,dy+.05,dz+Math.sin(a)*1.7);d.h.o.rotation.y=Math.PI/2-a;d.h.pose('drum',t,0,dt)}else{const a=d.i/9*4.6+t*.16+Math.sin(t*1.6)*.05,r=4.8+Math.sin(t*1.6)*.35;d.h.o.position.set(dx+Math.cos(a)*r,dy+.05,dz+Math.sin(a)*r);d.h.o.rotation.y=-Math.PI/2-a;d.h.pose('dance',t,0,dt)}}
  for(const b of beasts){b.t-=dt;if(b.t<0){b.go=b.go?0:1;b.t=b.go?rr(3,7):rr(5,14);if(b.go)b.yaw=Math.hypot(b.x-b.hx,b.z-b.hz)>14?Math.atan2(b.hx-b.x,b.hz-b.z):R()*6.28}if(b.go){const nx=b.x+Math.sin(b.yaw)*dt*.7,nz=b.z+Math.cos(b.yaw)*dt*.7,m=maskAt(nx,nz);if(m==M.BLD||m==M.WATER)b.yaw+=2;else{b.x=nx;b.z=nz}}const d=Math.hypot(b.x-f.x,b.z-f.z);b.o.visible=d<200;b.a??=b.yaw;b.a+=Math.atan2(Math.sin(b.yaw-b.a),Math.cos(b.yaw-b.a))*dt*2;b.o.position.set(b.x,roadY(b.x,b.z)+.08,b.z);b.o.rotation.y=b.a;b.o.legs.forEach((l,i)=>l.rotation.x=b.go?Math.sin(t*4+(i%3?0:3.14))*.35:0)}
  // the train stops at Ranchi Junction, then goes on
  if(D.RAIL_Z!=null){G.train??={v:20};const tr=G.train;let tv=26;const stop=420+85;if(trainX<stop&&!tr.left){const q=stop-trainX;tv=Math.min(26,Math.sqrt(Math.max(0,2*2.2*q)));if(q<.6){tv=0;trainWait+=dt;if(trainWait>16){tr.left=true;trainWait=0;G.events.trainHorn?.()}}}tr.v+=clamp(tv-tr.v,-6*dt,1.6*dt);if(tv==0)tr.v=0;trainX+=tr.v*dt;if(trainX>1900){trainX=-1750;tr.left=false;tr.v=26}tr.x=trainX;let x=trainX;for(const c of trainCars){c.g.position.set(x-c.len/2,1.72,D.RAIL_Z+2.6);c.g.rotation.y=Math.PI/2;for(const w of c.wheels)w.m.rotation.x+=tr.v*dt/w.r;c.g.visible=Math.abs(x)<1650;x-=c.len+.7}tr.len=trainX-x}
  // a jet takes off now and then
  jetT+=dt;const J=jetT%75;const JX=D.CITY.jet.x;let jx,jy=2.1,jp=0;if(J<12)jx=JX;else{const s=J-12,a=Math.min(s,20);jx=JX+.5*4.4*a*a+(s>20?(s-20)*88:0);if(s>16.5){const k=s-16.5;jy+=k*k*1.5;jp=Math.min(.26,k*.09)}}jet.g.position.set(jx,Math.min(jy,900),D.CITY.jet.z);jet.g.rotation.set(-jp,Math.PI/2,0,'YXZ');jet.g.visible=jx<3200;G.jet={x:jx,y:jy,on:J>12};
}
export function greet(){const f=me();let n=0;for(const p of peds)if(p.on&&Math.hypot(p.x-f.x,p.z-f.z)<16){p.hi=2.6;n++;G.events.say?.(p,pick(D.CITY.replies))}return n}
