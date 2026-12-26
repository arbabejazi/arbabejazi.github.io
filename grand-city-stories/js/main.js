// Boot, quality, controls and the loop.
import * as THREE from 'three';
import * as D from './data.js';
import {STEPS,W,H,makeGrass,groundAt,waterAt,mats,shared,clamp} from './world.js';
import {initVehicleMats} from './actors.js';
import {initSim,stepSim,greet,cars} from './sim.js';
import {initSky,stepSky,Post,sky} from './sky.js';
import {initPlay,stepPlay,stepCam,view,keys,pad,use,teleport,leave} from './play.js';
import {initMissions,stepMissions,run,start,stop,action} from './missions.js';
import {initUI,stepUI,ui,talk,openMap,shut,$,radio,mallScreen} from './ui.js';
import {startAudio,stepAudio,play,audio,setStation,toggleSound} from './audio.js';
import {G} from './state.js';
const touch=matchMedia('(pointer:coarse)').matches;
const Q=[{far:480,dpr:.75,shadow:1024,sr:60,msaa:0,ao:0,rays:0,lights:2,cars:14,peds:14,grass:0,rain:900},{far:720,dpr:1,shadow:1536,sr:70,msaa:0,ao:0,rays:1,lights:3,cars:20,peds:28,grass:9000,rain:1600},{far:1000,dpr:1.25,shadow:2048,sr:85,msaa:4,ao:1,rays:1,lights:4,cars:28,peds:44,grass:26000,rain:2600},{far:1700,dpr:1.75,shadow:4096,sr:110,msaa:4,ao:1,rays:1,lights:5,cars:36,peds:60,grass:52000,rain:3600}];
let ren,scene,cam,post,q;const SK=D.CITY.id+'1',C0=D.CITY,TT=C0.title;
const save=()=>{try{localStorage[SK]=JSON.stringify({met:[...G.met],flowers:[...G.flowers],done:G.done,cash:G.cash,outfit:G.outfit})}catch{}};
try{const s=JSON.parse(localStorage[SK]||'null');if(s){G.met=new Set(s.met);G.flowers=new Set(s.flowers);G.done=s.done||{};G.cash=s.cash??200;G.outfit=D.LOOKS[s.outfit]?s.outfit:undefined}}catch{}
G.events.save=save;
const paint=()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;r()}};requestAnimationFrame(()=>setTimeout(f,0));setTimeout(f,120)});
async function boot(){
  const cv=$('c');try{ren=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',stencil:false})}catch(e){return fail('This browser cannot open a 3D view. Try Chrome or Edge with graphics acceleration switched on.')}
  const gl=ren.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),name=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';G.soft=/swiftshader|llvmpipe|software|basic render/i.test(name);const weak=/Intel|Radeon\(TM\) Graphics|Radeon Graphics|Vega|UHD|Iris|Mali|Adreno/i.test(name)&&!/Arc/i.test(name);let L=touch||weak?1:2,saved;try{saved=localStorage.ranchiPic}catch{}if(saved!=null&&Q[+saved])L=+saved;else if(G.soft)L=0;else if(/RTX|RX [67]|M[1-9] (Pro|Max|Ultra)/i.test(name))L=3;G.q=L;q=Q[L];G.auto=saved==null;
  ren.toneMapping=THREE.ACESFilmicToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.info.autoReset=false;
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(58,1,.3,4200);cam.rotation.order='YXZ';
  try{await Promise.race([Promise.all([document.fonts.load('700 40px Mukta','राँची Ranchi'),document.fonts.load('700 40px "Noto Kufi Arabic"','أبوظبي'),document.fonts.load('400 40px "Rozha One"','राँची')]),new Promise(r=>setTimeout(r,2500))])}catch{}
  const jobs=[...STEPS.map((s,i)=>[C0.loading?.[i]||s[0],s[1]]),['Waking the neighbourhood',()=>{initVehicleMats();scene.add(W.group);initSim(scene,q)}],['Finding your scooter keys',()=>{initPlay(scene,cam);initMissions(scene);if(q.grass&&!D.LAND){G.grass=makeGrass(q.grass);scene.add(G.grass)}}],['Lighting the lamps',()=>{initSky(scene,cam,ren,q);post=new Post(ren,q);initUI(cam);resize()}]];
  for(let i=0;i<jobs.length;i++){bar(jobs[i][0],i/(jobs.length+1));await paint();jobs[i][1]()}
  bar(C0.loading?.[11]||'Pouring the chai',jobs.length/(jobs.length+1));await paint();title(0);G.snap=1;stepSky(.1,0,G.focus);stepSim(.02,0);ren.setRenderTarget(post.s);ren.compile(scene,cam);ren.setRenderTarget(null);post.render(scene,cam,0);G.snap=0;bar(C0.greet,1);G.ready=true;document.body.classList.add('ready');if(G.soft)$('soft').hidden=false;$('enter').disabled=false;$('enter').focus({preventScroll:true});last=performance.now();requestAnimationFrame(loop)}
function bar(s,v){$('ls').textContent=s;$('lp').textContent=Math.round(v*100)+'%';$('lb').style.width=v*100+'%'}
function fail(s){$('load').innerHTML='';$('load').textContent=s}
addEventListener('error',e=>{if(!G.ready)fail('Something stopped the city from loading: '+e.message)});addEventListener('unhandledrejection',e=>{if(!G.ready)fail('Something stopped the city from loading: '+(e.reason?.message||e.reason))});
function resize(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,q.dpr);ren.setPixelRatio(d);ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();setScale(G.scale||1)}
addEventListener('resize',()=>post&&resize());
G.events.quality=i=>{G.auto=false;G.q=i;const n=Q[i];q={...n,lights:q.lights};post.dispose();post=new Post(ren,q);G.scale=1;settle=0;const s=sky.sun;s.castShadow=n.shadow>0;s.shadow.mapSize.setScalar(n.shadow);s.shadow.map?.dispose();s.shadow.map=null;const S=s.shadow.camera;S.left=S.bottom=-n.sr;S.right=S.top=n.sr;sky.q0=n.sr;S.updateProjectionMatrix();if(G.grass){scene.remove(G.grass);G.grass=null}if(n.grass&&!D.LAND){G.grass=makeGrass(n.grass);scene.add(G.grass)}resize();G.events.qs()};
/* ---------- the opening shot ---------- */
function title(t){const h=TT,a=t*.045+TT.a,r=TT.r*(1+Math.sin(t*.09)*.12);view.fixed=null;const y=H(h.x,h.z)+TT.h+Math.sin(t*.07)*8;cam.position.set(h.x+Math.cos(a)*r,Math.max(y,H(h.x+Math.cos(a)*r,h.z+Math.sin(a)*r)+8),h.z+Math.sin(a)*r);const s=innerWidth>800?TT.s:0;cam.lookAt(h.x+Math.sin(a)*s,H(h.x,h.z)+(innerWidth>800?TT.look:TT.look*.5),h.z-Math.cos(a)*s);cam.fov=innerWidth>800?56:70;cam.updateProjectionMatrix()}
function enterCity(){if(!G.ready||G.mode=='play')return;startAudio();G.mode='play';document.body.classList.add('in');view.yaw=G.player.yaw=C0.start.yaw;view.pitch=.15;view.snap=1;G.flow=true;ui.toast(touch?'Left thumb walks, right thumb looks around':'WASD to walk · drag to look · E to talk · F to ride');setTimeout(()=>{if(!run.id&&G.met.size==0)ui.sub(C0.firstHint)},4200)}
$('enter').onclick=enterCity;
/* ---------- controls ---------- */
G.events.use=use;G.events.talk=()=>talk()||bellOr();G.events.greet=()=>bellOr();
function bellOr(){if(G.bell){D.LAND?play.gate():play.bell();G.player.act='wave';G.player.actT=1;return}if(!G.veh){G.player.act=G.player.h.f&&C0.id=='ranchi'?'namaste':'wave';G.player.actT=2;const n=greet();if(!n)ui.sub(C0.greet)}}
G.events.sky=()=>{if(view.fixed)return;G.skyView=!G.skyView};
G.events.honk=(x,z,k)=>{const d=Math.hypot(x-G.focus.x,z-G.focus.z);if(d<70)play.horn(k,(1-d/70)*.5)};G.events.thunder=v=>play.thunder(v);G.events.trainHorn=()=>{if(Math.hypot(G.focus.x-505,G.focus.z-190)<400)play.train()};
let fine=0;G.events.crash=()=>{if(performance.now()-fine<5000)return;fine=performance.now();const c=Math.min(G.cash,50);G.cash-=c;ui.toast(c?`${C0.fine||'Traffic fine'}: ${D.money(c)}`:'You are too broke to be fined.')};G.events.scare=()=>{};G.events.dunk=()=>ui.toast('Fished out and towed back to the road');G.events.entered=o=>{if(G.mode=='play')ui.sub(touch?'':{heli:'Space to climb, Shift to come down, W to go forward.',boat:'W for throttle. '+(C0.boat||'Mind the ghats.'),bike:'Space is the rear brake.',scooter:'Space is the brake. H for horn.'}[o.v.type]||(o._s?'':'Space for handbrake. H for horn. R changes the radio.'))};G.events.left=()=>{};G.events.recycle=()=>{};
addEventListener('keydown',e=>{if(e.target.matches?.('input[type=text]'))return;const k=e.code;if(G.mode!='play'){if(k=='Enter'&&document.activeElement!==$('enter'))enterCity();return}if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(k)&&!e.target.matches?.('input,button.li,.pin'))e.preventDefault();if(e.repeat)return;
  if(k=='Escape'){if(document.querySelector('.panel:not([hidden])')||!$('dlg').hidden)shut();else if(G.photo)photo();return}if(k=='Space'&&action())return;keys[k]=1;
  if(k=='KeyM')$('map').hidden?openMap():shut();else if(k=='KeyJ')openMap('jobs');else if(!document.querySelector('.panel:not([hidden])')){if(k=='KeyE'||k=='Enter'){if(!talk()&&k=='KeyE')bellOr()}else if(k=='KeyF'&&!G.lock)use();else if(k=='KeyG')bellOr();else if(k=='KeyC')G.events.sky();else if(k=='KeyH'&&G.veh)play.horn(G.veh.v.horn);else if(k=='KeyR'&&G.veh)radio();else if(k=='KeyP')photo();else if(k=='KeyV')view.zoom=view.zoom>1.3?.62:view.zoom<.8?1:1.7;else if(k=='KeyL')$('c').requestPointerLock?.()?.catch?.(()=>{})}});
addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
function photo(){G.photo=!G.photo;document.body.classList.toggle('photo',G.photo);if(!G.photo)ui.toast('Photo mode off')}
const c=$('c');const P=new Map();const turn=(dx,dy,k)=>{view.yaw-=dx*k;view.pitch=clamp(view.pitch+dy*k*.8,-.62,1.35);view.idle=0};
c.addEventListener('pointerdown',e=>{if(G.mode!='play')return;if(action())return;document.activeElement?.blur?.();c.setPointerCapture(e.pointerId);const j=e.pointerType=='touch'&&e.clientX<innerWidth*.45&&e.clientY>innerHeight*.3;P.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,j});view.drag=true;if(j){const s=$('joy');s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.classList.add('on');pad.touch=1}});
c.addEventListener('pointermove',e=>{if(document.pointerLockElement===c){turn(e.movementX,e.movementY,.0026);return}const p=P.get(e.pointerId);if(!p)return;if(p.j){let x=(e.clientX-p.x0)/52,y=(p.y0-e.clientY)/52;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}pad.x=x;pad.y=y;pad.run=l>1.35&&!G.veh?.v.heli;$('joy').firstElementChild.style.transform=`translate(${x*34}px,${-y*34}px)`}else{turn(e.clientX-p.x,e.clientY-p.y,e.pointerType=='touch'?.0062:.0044);p.x=e.clientX;p.y=e.clientY}});
const up=e=>{const p=P.get(e.pointerId);if(p?.j){pad.x=pad.y=0;pad.run=false;$('joy').classList.remove('on');$('joy').firstElementChild.style.transform=''}P.delete(e.pointerId);view.drag=[...P.values()].some(p=>!p.j);view.idle=0};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
c.addEventListener('wheel',e=>{e.preventDefault();view.zoom=clamp(view.zoom*(e.deltaY>0?1.12:.89),.3,3.2)},{passive:false});c.addEventListener('contextmenu',e=>e.preventDefault());
for(const[i,k]of[['t-jump','jump'],['t-run','run']]){const b=$(i),s=v=>e=>{e.preventDefault();if(v&&k=='jump'&&action())return;pad[k]=v};b.addEventListener('pointerdown',s(true));for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,s(false))}$('t-horn').onclick=()=>G.veh&&play.horn(G.veh.v.horn);$('beat').onpointerdown=e=>{e.preventDefault();action()};
if(touch)document.body.classList.add('touch');
document.addEventListener('visibilitychange',()=>{last=performance.now()});
/* ---------- loop ---------- */
function cull(){const p=cam.position,h=clamp((p.y-H(p.x,p.z)-25)/120,0,1),f=q.far*(1+h*1.1);for(const o of W.detail)o.m.visible=Math.hypot(o.x-p.x,o.z-p.z)-150<f*(o.tree?o.d:o.d*(1+h*.4))}
let last=0,T=0,acc=0,fr=0;
export function tick(dt){T+=dt;G.frame=(G.frame||0)+1;if(G.flow&&G.mode=='play')G.time=(G.time+dt/52)%24;
  if(G.mode=='title')title(T);else{const n=dt>.034?2:1;for(let i=0;i<n;i++)stepPlay(dt/n,T);stepMissions(dt,T);stepCam(dt,T)}
  if(G.frame%8==1)cull();stepSim(dt,T);stepSky(dt,T,G.mode=='title'?{x:TT.focus[0],y:TT.focus[1],z:TT.focus[2]}:G.focus);if(G.mode=='play')stepUI(dt,T);mallScreen(dt,T);const f=G.focus;stepAudio(dt,{veh:G.veh,thr:Math.abs(G.I?.gas??G.I?.y??0),speed:Math.abs(f.sp||0),radio:!!G.veh,title:G.mode=='title',wind:sky.wx.wind,rain:sky.wx.rain,alt:f.y-H(f.x,f.z),fall:D.FALLS?Math.hypot(f.x-D.FALLS.x,f.z-D.FALLS.z):999,sea:!!D.LAND,day:sky.night<.5&&sky.wx.rain<.2,dance:Math.hypot(f.x-W.dance[0],f.z-W.dance[2])})}
function loop(now){requestAnimationFrame(loop);if(G.stop)return;const raw=Math.max(0,now-last)/1000;last=now;const dt=clamp(raw,.001,.06);tick(dt);ren.info.reset();{const n=G.q>1||G.frame%2==0;ren.shadowMap.autoUpdate=false;if(n)ren.shadowMap.needsUpdate=true}post.render(scene,cam,T);if(fr>5)G.fps=Math.round(fr/acc);G.perf=(G.fps||'…')+' fps · '+Math.round((G.scale||1)*100)+'% resolution';
  // keep the frame rate by trimming the 3D resolution a little, and give it back when there is room
  if(raw<.25&&!document.hidden&&G.mode=='play'){ft.push(raw*1000);acc+=raw;fr++;if(acc>2){ft.sort((a,b)=>a-b);const m=ft[ft.length>>1];acc=fr=0;ft=[];adapt(m)}}}
let ft=[],calm=0,low=0,settle=0,m0=0,hold=0;
export function adapt(ms){ // ms: the median frame over two seconds, so single hitches don't count
  if(settle<2){settle++;return}if(!G.auto)return;const s=G.scale||1;if(hold>0){hold--;return}
  if(ms>31){calm=0;if(s==1){m0=ms;low=0;setScale(.8);settle=1;return}
    // Fewer pixels didn't help, so something else is the limit (battery saver, another app). Give the sharp picture back.
    if(ms>m0*.88){setScale(1);hold=60;return}
    if(ms>50&&++low>5&&G.q>0){low=0;G.events.quality(G.q-1);G.auto=true;settle=0;ui.toast('Picture set to '+['Low','Medium','High'][G.q]+' to keep it smooth. Change it under the sun button.')}}
  else{low=0;if(s<1&&ms<22){if(++calm>4){calm=0;setScale(1)}}else calm=0}}
function setScale(s){G.scale=s;post.size(Math.round(ren.domElement.width*s),Math.round(ren.domElement.height*s))}
window.ranchi={adapt,G,THREE,view,keys,W,start,stop,teleport,tick,run,use,H,groundAt,get scene(){return scene},get cam(){return cam},get ren(){return ren},draw(){ren.shadowMap.needsUpdate=true;ren.info.reset();post.render(scene,cam,T)},enterCity};
addEventListener('hashchange',()=>location.reload());
boot();
