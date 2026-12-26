// Everything drawn over the city: buttons, panels, map, name tags.
import * as THREE from 'three';
import * as D from './data.js';
import {W,mapPx,H,groundAt,clamp,along,streets,roads} from './world.js';
import {folk,peds,cars,dancers} from './sim.js';
import {gps,run,start,stop,setGPS,clearGPS} from './missions.js';
import {teleport,nearestRide,use,view,keys,pad} from './play.js';
import {audio,toggleSound,setStation,STATIONS,play} from './audio.js';
import {G} from './state.js';
export const $=i=>document.getElementById(i);
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const I={walk:'<circle cx="13" cy="4" r="2"/><path d="M7 21l3-7 3 2v5M10 14l1-5 4 3 3 0M11 9L7 11l-1 3"/>'};
let tt=0,bt=0,subT=0,popT=0,cam,tags=[],says=[],dlg=null,tab='places';
export const ui={
  toast(s){const e=$('toast');e.textContent=s;e.classList.add('on');tt=3.4},
  sub(s){if(!s)return;const e=$('sub');e.textContent=s;e.classList.add('on');subT=4.6},
  pop(s,small){const e=$('pop');e.textContent=s;e.className='';void e.offsetWidth;e.className='on'+(small?' small':'');popT=.9},
  banner(a,b,k){$('banner').className='on '+k;$('bt').textContent=a;$('bd').textContent=b;bt=5},
  job(a){$('job').hidden=false;$('jt').textContent=a;$('jo').textContent='';$('jc').textContent=''},jobOff(){$('job').hidden=true},obj(s){$('jo').textContent=s},clock(s,hot){const e=$('jc');if(e.textContent!=s)e.textContent=s;e.classList.toggle('hot',!!hot)},
  beat(k,v){const e=$('beat');e.hidden=!k;if(k){e.dataset.k=k;$('bring').style.transform=`scale(${1+(v??1)*1.9})`;$('bring').style.opacity=v>=1?.25:1}},
};
Object.assign(G.events,{toast:ui.toast});
export function shut(){for(const p of document.querySelectorAll('.panel'))p.hidden=true;dlg=null;$('dlg').hidden=true;if(!run.id||!['bat','drum'].includes(run.id))G.lock=false;G.paused=false;G.talk=null}
function open(id){const was=!$(id).hidden;shut();if(was)return false;$(id).hidden=false;G.lock=true;play.ui();return true}
/* ---------- people ---------- */
export function talk(){if(dlg)return dlg.next();if(G.veh||run.id)return false;const p=G.player;let b=null,bd=3.6;for(const q of folk){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<bd){bd=d;b=q}}if(!b)return false;
  const L=[...b.say],m=b.m&&D.MISSIONS[b.m];let i=0;const first=!G.met.has(b.i);G.lock=true;G.talk=b;p.yaw=Math.atan2(b.x-p.x,b.z-p.z);const show=()=>{$('dlg').hidden=false;$('dn').textContent=b.n;$('dj').textContent=b.job;$('dt').textContent=L[i];const o=$('do');o.innerHTML='';const last=i==L.length-1;const btn=(t,f,c)=>{const e=el('button',c);e.textContent=t;e.onclick=f;o.append(e)};if(last&&m){btn(`Take the job · ₹${m.pay}`,()=>{end();start(b.m)},'go');btn('Later',end)}else btn(last?'Johar!':'Next',()=>dlg.next(),'go')};
  const end=()=>{dlg=null;$('dlg').hidden=true;G.lock=false;G.talk=null};dlg={next(){if(i<L.length-1){i++;play.ui();show()}else if(m){end();start(b.m)}else end();return true}};
  if(first){G.met.add(b.i);G.cash+=50;play.coin();ui.toast(`Met ${b.n} · ${G.met.size} of ${D.PEOPLE.length}`);G.events.save?.()}show();return true}
/* ---------- map ---------- */
let mz=1,mx=0,my=0;
function layout(){const b=$('mapbox'),m=$('mapin'),s=Math.max(b.clientWidth,b.clientHeight)*mz,w=b.clientWidth,h=b.clientHeight;mx=clamp(mx,w-s,0);my=clamp(my,h-s,0);m.style.width=m.style.height=s+'px';m.style.transform=`translate(${mx}px,${my}px)`;$('mapin').classList.toggle('close',s>1150)}
export function openMap(t){if(!open('map'))return;if(t)tab=t;if(!$('mapc').firstChild){const c=W.bigMap;c.setAttribute('aria-hidden','true');$('mapc').append(c)}const f=G.focus,b=$('mapbox');mz=innerWidth<800?2.4:1.7;const s=Math.max(b.clientWidth,b.clientHeight)*mz;mx=b.clientWidth/2-s*(f.x+1600)/3200;my=b.clientHeight/2-s*(f.z+1600)/3200;layout();pins();list()}
const pc=v=>(v+1600)/32+'%';
function pins(){const o=$('pins');o.innerHTML='';for(const p of D.PLACES){const e=el('button','pin');e.style.left=pc(p.at[0]);e.style.top=pc(p.at[1]);e.append(el('i'),el('span','',p.name));e.onclick=()=>choose(p);o.append(e)}
  D.PEOPLE.forEach((p,i)=>{const e=el('button','pin per'+(G.met.has(i)?' met':''));e.style.left=pc(p.x);e.style.top=pc(p.z);e.title=p.n;e.setAttribute('aria-label',p.n);e.append(el('i'));e.onclick=()=>choose({name:p.n,hi:p.job,x:p.x+2,z:p.z+1.5,note:G.met.has(i)?p.say[0]:'You have not met yet.',m:p.m});o.append(e)});const m=el('div','me');m.style.left=pc(G.focus.x);m.style.top=pc(G.focus.z);m.style.setProperty('--r',-(G.focus.yaw*57.3)+180+'deg');o.append(m)}
function choose(p){play.ui();const c=$('mcard');c.hidden=false;c.innerHTML='';c.append(el('h3','',''),el('p','hi',''),el('p','',''));c.children[0].textContent=p.name;c.children[1].textContent=p.hi||'';c.children[2].textContent=p.note||'';const r=el('div','row');const a=el('button','go','Set GPS'),b=el('button','','Go there now');a.onclick=()=>{setGPS(p.x,p.z,p.name,1);shut();ui.toast('GPS set: '+p.name)};b.onclick=()=>{if(run.id)stop();shut();fade(()=>teleport(p.x,p.z,p.at?Math.atan2(p.at[0]-p.x,p.at[1]-p.z):null))};r.append(a,b);if(p.m){const d=el('button','','Start job');d.onclick=()=>{shut();fade(()=>start(p.m))};r.append(d)}c.append(r)}
export function fade(f){$('fade').classList.add('on');setTimeout(()=>{f();setTimeout(()=>$('fade').classList.remove('on'),160)},260)}
function list(){const o=$('mlist');o.innerHTML='';for(const b of $('mtabs').children)b.setAttribute('aria-pressed',b.dataset.t==tab);$('mcard').hidden=true;const add=(a,b,f,c)=>{const e=el('button','li'+(c?' '+c:''));e.append(el('b'),el('span'));e.children[0].textContent=a;e.children[1].textContent=b;e.onclick=f;o.append(e)};
  if(tab=='places')for(const p of D.PLACES)add(p.name,p.hi,()=>choose(p));
  if(tab=='jobs')for(const k in D.MISSIONS){const m=D.MISSIONS[k],g=D.PEOPLE.find(p=>p.m==k);add(m.t,`₹${m.pay} · ${g.n}`+(G.done[k]?' · done':''),()=>choose({name:m.t,hi:'From '+g.n,x:g.x+2,z:g.z+1.5,note:m.d,m:k}),G.done[k]&&'done')}
  if(tab=='people')D.PEOPLE.forEach((p,i)=>add(p.n,p.job,()=>choose({name:p.n,hi:p.job,x:p.x+2,z:p.z+1.5,note:G.met.has(i)?p.say[0]:'You have not met yet.',m:p.m}),G.met.has(i)&&'done'))}
/* ---------- wiring ---------- */
export function initUI(c){cam=c;const on=(i,f)=>$(i).onclick=e=>{f(e);e.currentTarget.blur?.()};
  on('b-info',()=>open('about'));on('b-snd',()=>{const o=toggleSound();$('b-snd').classList.toggle('off',!o);$('b-snd').setAttribute('aria-pressed',o)});on('b-look',()=>{if(open('look'))looks()});on('b-sky',()=>G.events.sky());on('b-time',()=>{if(open('time'))sync()});on('b-keys',()=>open('keys'));on('mini',()=>openMap());on('people',()=>openMap('people'));on('cash',()=>openMap('jobs'));on('b-talk',()=>talk()||G.events.greet());on('b-use',()=>use());on('b-view',()=>G.events.sky());on('jx',()=>stop('You gave up the job.'));on('b-radio',()=>radio());
  for(const b of document.querySelectorAll('[data-x]'))b.onclick=shut;for(const b of $('mtabs').children)b.onclick=()=>{tab=b.dataset.t;list();play.ui()};
  const L=$('looks');D.OUTFITS.forEach(k=>{const l=D.LOOKS[k],b=el('button','sw');b.dataset.k=k;b.innerHTML=`<i style="background:linear-gradient(${l.top} 55%,${l.edge||l.bot} 55%)"></i>`;b.append({palash:'Palash',sal:'Sal green',midnight:'Midnight',kurta:'Kurta',kurtaRed:'Red kurta',runner:'Runner',hoodie:'Hoodie',blue:'Office blue',saree:'White and red saree',saree3:'Teal saree'}[k]);b.onclick=()=>{G.outfit=k;G.player.h.relook(D.LOOKS[k]);looks();play.ui();G.events.save?.()};L.append(b)});
  $('tod').oninput=e=>{G.time=+e.target.value;G.flow=false;$('flow').checked=false;sync()};$('flow').onchange=e=>G.flow=e.target.checked;for(const b of $('wx').children)b.onclick=()=>{G.weather=b.dataset.w;sync();play.ui()};for(const b of $('ts').children)b.onclick=()=>{G.time=+b.dataset.h;sync();play.ui()};for(const b of $('ql').children)b.onclick=()=>{try{localStorage.ranchiPic=b.dataset.q}catch{}G.events.quality(+b.dataset.q);qs()};qs();
  // map dragging
  const mb=$('mapbox'),pt=new Map();let mv=0;mb.addEventListener('pointerdown',e=>{pt.set(e.pointerId,[e.clientX,e.clientY]);mv=0});addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];if(pt.size==2){const o=[...pt.entries()].find(q=>q[0]!=e.pointerId)[1],a=Math.hypot(p[0]-o[0],p[1]-o[1]),b=Math.hypot(e.clientX-o[0],e.clientY-o[1]);zoom(b/a,(e.clientX+o[0])/2,(e.clientY+o[1])/2)}else{mx+=dx;my+=dy;mv+=Math.abs(dx)+Math.abs(dy)}pt.set(e.pointerId,[e.clientX,e.clientY]);layout()});for(const k of['pointerup','pointercancel'])addEventListener(k,e=>pt.delete(e.pointerId));
  const zoom=(k,X,Y)=>{const r=mb.getBoundingClientRect(),a=X-r.left,b=Y-r.top,o=mz;mz=clamp(mz*k,1,5);const q=mz/o;mx=a-(a-mx)*q;my=b-(b-my)*q;layout()};mb.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.18:.85,e.clientX,e.clientY)},{passive:false});mb.addEventListener('dblclick',e=>{if(e.target.closest('button'))return;const r=$('mapin').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*3200-1600,z=(e.clientY-r.top)/r.height*3200-1600;setGPS(x,z,'your pin',1);shut();ui.toast('GPS set to your pin')});on('mzi',()=>zoom(1.4,innerWidth/3,innerHeight/2));on('mzo',()=>zoom(.7,innerWidth/3,innerHeight/2));addEventListener('resize',()=>$('map').hidden||layout());
  for(let i=0;i<7;i++){const e=el('div','tag');$('tags').append(e);tags.push(e)}G.events.say=(p,s)=>{if(says.length>3)return;const e=el('div','say');e.textContent=s;$('tags').append(e);says.push({p,e,t:2.3})}}
const qs=()=>{for(const b of $('ql').children)b.setAttribute('aria-pressed',+b.dataset.q==G.q)};G.events.qs=qs;
const looks=()=>{for(const b of $('looks').children)b.setAttribute('aria-pressed',b.dataset.k==(G.outfit||'palash'))};
const clock=h=>{h=(h%24+24)%24;const m=Math.floor(h%1*60);return`${(h|0)%12||12}:${String(m).padStart(2,'0')} ${h<12?'am':'pm'}`};
function sync(){$('tod').value=G.time;$('tv').textContent=clock(G.time);for(const b of $('wx').children)b.setAttribute('aria-pressed',b.dataset.w==G.weather)}
export function radio(){const i=(audio.station+1)%4;setStation(i);ui.toast('♪ '+STATIONS[i]);$('rn').textContent=STATIONS[i]}
/* ---------- each frame ---------- */
const v=new THREE.Vector3(),proj=(x,y,z)=>{v.set(x,y,z).project(cam);return v.z<1?[(v.x*.5+.5)*innerWidth,(-v.y*.5+.5)*innerHeight]:null};
let mt=0,area='',ms=null;const set=(i,s)=>{const e=$(i);if(e.textContent!=s)e.textContent=s};
export function stepUI(dt,t){for(const[k,id]of[['tt','toast'],['s','sub']]){}tt-=dt;if(tt<0)$('toast').classList.remove('on');subT-=dt;if(subT<0)$('sub').classList.remove('on');bt-=dt;if(bt<0)$('banner').classList.remove('on');popT-=dt;if(popT<0)$('pop').className='';
  const f=G.focus,V=G.veh,p=G.player;
  // floating names
  let n=0;if(!G.skyView&&!view.fixed&&!V?.v.heli)for(const q of folk){if(n>5)break;const d=Math.hypot(q.x-f.x,q.z-f.z);if(d>38)continue;const h=q.h.o.position.y+2.08,s=proj(q.x,h,q.z);if(!s)continue;const e=tags[n++];const k=q.n+'|'+(d<14)+G.met.has(q.i);if(e._k!=k){e._k=k;e.textContent='';e.append(el('b','',q.n));if(d<14)e.append(el('span','',q.job));e.classList.toggle('new',!G.met.has(q.i))}e.style.transform=`translate(${s[0]|0}px,${s[1]|0}px) translate(-50%,-100%)`;e.style.opacity=clamp((38-d)/8,0,1)}for(;n<tags.length;n++)tags[n].style.opacity=0;
  says=says.filter(s=>{s.t-=dt;const q=s.p.h.o.position,c=proj(q.x,q.y+2.05,q.z);if(s.t<0){s.e.remove();return false}if(c)s.e.style.transform=`translate(${c[0]|0}px,${c[1]|0}px) translate(-50%,-100%)`;s.e.style.opacity=c?Math.min(1,s.t*2):0;return true});
  mt-=dt;if(mt>0)return;mt=.05;mini(f);
  set('metn',G.met.size);set('cashn',G.cash.toLocaleString('en-IN'));set('clk',clock(G.time));let a='Ranchi',b=1;for(const q of D.AREAS){const d=Math.hypot(q[0]-f.x,q[1]-f.z)/q[2];if(d<b){b=d;a=q[3]}}if(a!=area){area=a;set('area',a);const e=$('area');e.classList.remove('pulse');void e.offsetWidth;e.classList.add('pulse')}
  // what the buttons say
  let near=null,nd=3.6;if(!V)for(const q of folk){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<nd){nd=d;near=q}}const R=!V&&nearestRide(),B=W.bell,bell=!V&&Math.hypot(B[0]-p.x,B[2]-p.z)<3&&p.y>B[1]-2;G.bell=bell;const busy=!!dlg||view.fixed;$('b-talk').hidden=!!V||busy;set('talkl',near?'Talk to '+near.n.split(' ')[0]:bell?'Ring the bell':'Say johar');$('b-talk').classList.toggle('hot',!!near||bell);$('b-use').hidden=!(V||R)||busy;set('usel',V?(V.v.heli?'Get out':V.v.boat?'Step off':'Get off'):R?(R.push?'Borrow ':'Ride ')+R.v.name.toLowerCase():'');
  $('spd').hidden=!V;$('b-radio').hidden=!V;if(V){const s=Math.abs(V.sp)*3.6;set('spn',V.v.heli?String(Math.max(0,Math.round(V.y-H(V.x,V.z)))):String(Math.round(s)));set('spu',V.v.heli?'metres up':'km/h');$('arc').style.strokeDashoffset=(189*(1-clamp(V.v.heli?V.y/300:Math.abs(V.sp)/V.v.max,0,1))).toFixed(0)}
  if(!$('time').hidden)set('perf',G.perf||'');const g=$('gps');g.hidden=!gps.to;if(gps.to){set('gpsn',gps.to.name);set('gpsd',gps.len>950?(gps.len/1000).toFixed(1)+' km':Math.round(gps.len/10)*10+' m')}
  document.body.classList.toggle('drv',!!V);document.body.classList.toggle('fly',!!V?.v.heli)}
function mini(f){const c=$('minic'),g=c.getContext('2d'),S=c.width,k=S/ (G.veh?330:210),m=2048/3200;g.setTransform(1,0,0,1,0,0);g.fillStyle='#d9cfb8';g.fillRect(0,0,S,S);g.translate(S/2,S/2);const yaw=view.yaw+Math.PI;g.rotate(yaw);const r=S/k*.75,x0=(f.x-r+1600)*m,z0=(f.z-r+1600)*m;g.drawImage(W.bigMap,x0,z0,2*r*m,2*r*m,-r*k,-r*k,2*r*k,2*r*k);const P=(x,z)=>[(x-f.x)*k,(z-f.z)*k];
  if(gps.path){g.strokeStyle='#e0301a';g.lineWidth=7;g.lineJoin='round';g.beginPath();gps.path.forEach((p,i)=>{const q=P(p[0],p[1]);i?g.lineTo(...q):g.moveTo(...q)});g.stroke()}
  const R=S/2-10,dot=(x,z,c,r,edge)=>{let[a,b]=P(x,z);const d=Math.hypot(a,b);if(d>R){if(!edge)return;a*=R/d;b*=R/d}g.fillStyle='#fff';g.beginPath();g.arc(a,b,r+2.5,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(a,b,r,0,7);g.fill()};for(const v of G.vehicles)if(v!==G.veh)dot(v.x,v.z,'#1f6d8a',4);for(const p of folk)dot(p.x,p.z,G.met.has(p.i)?'#8d8074':'#ff5a1f',5.5);if(gps.to)dot(gps.to.x,gps.to.z,'#e0301a',8,1);if(run.id=='boat'&&run.pts?.[run.i])dot(...run.pts[run.i],'#e0301a',7,1);if(run.id=='heli'){const q=D.MISSIONS.heli.pts[run.i];q&&dot(q[0],q[1],'#e0301a',8,1)}
  g.setTransform(1,0,0,1,S/2,S/2);g.rotate(yaw-f.yaw+Math.PI*0);g.rotate(Math.PI);g.fillStyle='#2a120a';g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(0,-15);g.lineTo(10,11);g.lineTo(0,5);g.lineTo(-10,11);g.closePath();g.stroke();g.fill();$('north').style.transform=`rotate(${yaw}rad)`}
let scT=0,scX=0;export function mallScreen(dt,t){scT-=dt;if(scT>0||!W.screen)return;scT=.12;const{c,t:tx}=W.screen,g=c.getContext('2d'),k=Math.floor(t/5)%4;const q=[['#c3161f','#fff','जोहार राँची'],['#f0b11a','#4a1006','PALASH SALE'],['#0f5a6d','#fff','LITTI 24×7'],['#2b1a4a','#ffb0d8','Tusu Mela']][k];g.fillStyle=q[0];g.fillRect(0,0,512,228);g.globalAlpha=.25;g.fillStyle=q[1];for(let i=0;i<12;i++){g.beginPath();g.arc((i*61+t*40)%560-20,114+Math.sin(t*2+i)*70,14+i%4*6,0,7);g.fill()}g.globalAlpha=1;g.fillStyle=q[1];g.font='700 78px "Mukta","Noto Sans Devanagari",sans-serif';g.textAlign='center';g.fillText(q[2],256,142);tx.needsUpdate=true}
