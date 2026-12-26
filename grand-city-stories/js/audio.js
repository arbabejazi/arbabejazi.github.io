// All sound is synthesised here. The tunes are original and made up as they go.
import {G} from './state.js';
let ac,out,mus,sfx,eng,engF,engG,windG,rainG,fallG,noiseB,on=true,station=0,next=0,step=0,verb;
import {CITY} from './data.js';
export const STATIONS=CITY.stations;const AD=CITY.id=='abudhabi';
export const audio={get on(){return on},get station(){return station}};
const mt=n=>440*Math.pow(2,(n-69)/12);
export function startAudio(){if(ac)return ac.resume?.();try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  out=ac.createGain();out.gain.value=on?.8:0;const cp=ac.createDynamicsCompressor();out.connect(cp);cp.connect(ac.destination);mus=ac.createGain();mus.gain.value=.34;mus.connect(out);sfx=ac.createGain();sfx.gain.value=.8;sfx.connect(out);
  noiseB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseB.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){d[i]=Math.random()*2-1}
  const ir=ac.createBuffer(2,ac.sampleRate*1.8,ac.sampleRate);for(let c=0;c<2;c++){const q=ir.getChannelData(c);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,3)}verb=ac.createConvolver();verb.buffer=ir;const vg=ac.createGain();vg.gain.value=.22;verb.connect(vg);vg.connect(out);mus.connect(verb);
  const nz=(f,q,type)=>{const s=ac.createBufferSource();s.buffer=noiseB;s.loop=true;const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=ac.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(sfx);s.start();return g};windG=nz(420,.6,'bandpass');rainG=nz(2600,.4,'highpass');fallG=nz(700,.3,'lowpass');
  eng=[ac.createOscillator(),ac.createOscillator(),ac.createOscillator()];eng[0].type='sawtooth';eng[1].type='square';eng[2].type='triangle';engF=ac.createBiquadFilter();engF.type='lowpass';engF.frequency.value=300;engG=ac.createGain();engG.gain.value=0;eng.forEach((o,i)=>{const g=ac.createGain();g.gain.value=[.5,.22,.6][i];o.connect(g);g.connect(engF);o.start()});engF.connect(engG);engG.connect(sfx)}
export function toggleSound(){on=!on;if(out)out.gain.setTargetAtTime(on?.8:0,ac.currentTime,.05);return on}
export function setStation(i){station=i;step=0;if(ac)next=ac.currentTime+.1}
const env=(g,t,a,d,v)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+a+d)};
function tone(f,t,d,v,type='sine',to=mus,f2,a=.005){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);env(g,t,a,d,v);o.connect(g);g.connect(to);o.start(t);o.stop(t+d+a+.05);return o}
function hit(t,d,v,f,q=1,to=mus,type='bandpass'){const s=ac.createBufferSource();s.buffer=noiseB;const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=ac.createGain();env(g,t,.002,d,v);s.connect(b);b.connect(g);g.connect(to);s.start(t,Math.random());s.stop(t+d+.1)}
const lowD=(t,v=1,to=mus)=>{tone(118,t,.3,.9*v,'sine',to,62);hit(t,.05,.25*v,300,1,to)},hiD=(t,v=1,to=mus)=>{tone(310,t,.11,.5*v,'triangle',to,230);hit(t,.05,.35*v,1900,1.4,to)};
export const drum=(hi)=>{if(ac)(hi?hiD:lowD)(ac.currentTime,1,sfx)};
let flN=0;const PENT=[62,64,67,69,71,74,76,79];
function flute(n,t,d,v=.16){const o=ac.createOscillator(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.type='triangle';o.frequency.value=mt(n);l.frequency.value=5.4;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(5,t+d*.7);l.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.06);g.gain.setValueAtTime(v*.85,t+d*.75);g.gain.linearRampToValueAtTime(0,t+d);o.connect(g);g.connect(mus);o.start(t);l.start(t);o.stop(t+d+.05);l.stop(t+d+.05)}
let gate=0;
function music(){if(station==3)return;const bpm=[AD?96:132,78,118][station],s=60/bpm/ (station==0?3:4);while(next<ac.currentTime+.18){const t=next,i=step;
  if(station==0&&AD){const b=i%12,HJ=[62,63,66,67,69,70,72,74];if([0,6].includes(b))lowD(t,.8);if([3,8,9,11].includes(b))hiD(t,b==9?.55:.3);if(i%3==0)hit(t,.05,.05,6500,2);if(i%3==0&&Math.random()<.78&&i%96<78){flN=Math.max(0,Math.min(7,flN+((Math.random()*5|0)-2)));const n=HJ[flN];tone(mt(n-12),t,.7,.2,'triangle',mus,0,.003);tone(mt(n),t,.35,.07,'sawtooth',mus,0,.003);if(Math.random()<.3)tone(mt(n-12),t+s*1.5,.4,.12,'triangle',mus,0,.003)}if(i%24==0)tone(mt(38),t,2.4,.17,'sine')}
  else if(station==0){const b=i%12;if([0,5,6].includes(b))lowD(t,.75);if([2,3,8,9,11].includes(b))hiD(t,b==3||b==9?.6:.38);if(b%6==0)hit(t,.03,.06,7000,2);if(i%6==0&&Math.random()<.72&&i%96<72){flN=Math.max(0,Math.min(7,flN+((Math.random()*5|0)-2)));flute(PENT[flN]+(Math.random()<.1?12:0),t,s*(Math.random()<.4?6:Math.random()<.6?3:9))}if(i%24==0)tone(mt(38),t,1.9,.16,'triangle')}
  else if(station==1){const c=[[50,57,60,65,69],[43,53,59,64,69],[48,55,59,64,67],[45,55,60,64,67]][(i/16|0)%4],sw=i%2?.05:0;if(i%16==0)c.forEach((n,k)=>tone(mt(n),t+k*.02,2.6,k?.07:.17,k?'triangle':'sine',mus,0,.03));if(i%16==0||i%16==7||i%16==10)tone(95,t+sw,.24,.6,'sine',mus,44);if(i%8==4)hit(t+sw,.16,.24,1700,.7);if(i%2==0)hit(t+sw,.03,.05,8000,1);if(Math.random()<.17)tone(mt(c[2+(Math.random()*3|0)]+12),t+sw,.8,.07,'sine',mus,0,.01)}
  else{const r=[45,45,41,43][(i/16|0)%4];if(i%4==0)tone(120,t,.2,.8,'sine',mus,42);if(i%8==4)hit(t,.13,.3,2100,.8);if(i%4==2)hit(t,.04,.13,8200,1);if(i%2==0||i%16==7)tone(mt(r-12+(i%8==6?12:0)),t,.16,.24,'sawtooth',mus);const a=[0,3,7,10,12,10,7,3];if(i%64>31||i%2==0)tone(mt(r+24+a[i%8]),t,.13,.055,'square',mus);if(i%16==0)[0,3,7].forEach(n=>tone(mt(r+12+n),t,1.7,.045,'sawtooth',mus,0,.2))}
  next+=s;step++}}
export function stepAudio(dt,o){if(!ac||ac.state!='running')return;if(next<ac.currentTime)next=ac.currentTime+.05;const want=o.radio?.4:o.title?.36:0;gate+=(want-gate)*Math.min(1,dt*2.5);mus.gain.value=gate;if(gate>.01)music();
  const T=ac.currentTime,v=o.veh;if(v){const k=v.v.type,b={scooter:62,bike:44,auto:52,car:40,suv:36,taxi:40,bus:27,truck:26,boat:50,heli:22}[k]||40,sp=Math.abs(v.sp),gear=k=='heli'||k=='boat'?0:Math.floor(sp/7.5),r=v.v.heli?1+(o.thr||0)*.2:.9+(sp-gear*7.5)/7.5*.95+gear*.16+(o.thr||0)*.16;const f=b*r;eng[0].frequency.setTargetAtTime(f,T,.05);eng[1].frequency.setTargetAtTime(f*.5,T,.05);eng[2].frequency.setTargetAtTime(f*2.01,T,.05);engF.frequency.setTargetAtTime(220+sp*18+(o.thr||0)*330,T,.06);engG.gain.setTargetAtTime(v.v.heli?.34+.12*Math.sin(T*70):.13+(o.thr||0)*.12,T,.06)}else engG.gain.setTargetAtTime(0,T,.12);
  windG.gain.setTargetAtTime(Math.min(.22,.012*(o.wind||1)+(o.speed||0)*.0038+Math.max(0,o.alt-40)*.0006),T,.2);rainG.gain.setTargetAtTime((o.rain||0)*.13,T,.4);fallG.gain.setTargetAtTime(Math.max(0,1-o.fall/330)**2*.75,T,.3);
  if(o.day&&Math.random()<dt*.35&&!v){const f=2300+Math.random()*1900,n=2+(Math.random()*4|0);for(let i=0;i<n;i++)tone(f*(1+.1*Math.random()),T+i*.11,.07,.018,'sine',sfx,f*1.25)}
  if(o.dance<120&&!o.radio){const p=60/132/3*12;if((T%p)<dt)[0,5,6].forEach(b=>lowD(T+b*p/12,(1-o.dance/120)*.7,sfx)),[2,3,8,9,11].forEach(b=>hiD(T+b*p/12,(1-o.dance/120)*.55,sfx))}}
const A=()=>ac&&ac.state=='running';
export const play={
  step(r){if(A())hit(ac.currentTime,.05,r?.09:.05,500+Math.random()*300,.8,sfx)},
  horn(k,v=1){if(!A())return;const t=ac.currentTime,f=k=='bus'?[233,294,349]:k=='pom'?[330]:[415,523];f.forEach(q=>{tone(q,t,k=='pom'?.16:.36,.13*v,'square',sfx,0,.01);if(k=='pom')tone(q,t+.22,.16,.13*v,'square',sfx,0,.01)})},
  bell(){if(!A())return;const t=ac.currentTime;[1,2.01,2.76,4.1,5.4].forEach((m,i)=>tone(520*m,t,3.2/(1+i*.6),.26/(1+i),'sine',verb),0);[1,2.01,2.76].forEach((m,i)=>tone(520*m,t,2.6/(1+i*.6),.2/(1+i),'sine',sfx))},
  hit(v=1){if(!A())return;const t=ac.currentTime;hit(t,.18,.5*v,420,.6,sfx);tone(95,t,.2,.5*v,'sine',sfx,40);hit(t+.03,.22,.12*v,3400,1,sfx)},
  splash(){if(A())hit(ac.currentTime,.7,.4,900,.4,sfx)},
  coin(){if(!A())return;const t=ac.currentTime;[784,1047,1319].forEach((f,i)=>tone(f,t+i*.07,.28,.14,'triangle',sfx))},
  win(){if(!A())return;const t=ac.currentTime;[523,659,784,1047,1319].forEach((f,i)=>tone(f,t+i*.11,.6,.17,'triangle',sfx));lowD(t,.8,sfx);lowD(t+.33,.8,sfx);hiD(t+.44,.8,sfx)},
  fail(){if(!A())return;const t=ac.currentTime;[392,349,294].forEach((f,i)=>tone(f,t+i*.17,.4,.15,'triangle',sfx))},
  ui(){if(A())tone(680,ac.currentTime,.06,.06,'triangle',sfx,900)},
  gate(){if(!A())return;const t=ac.currentTime;tone(880,t,.2,.14,'triangle',sfx);tone(1320,t+.06,.3,.12,'triangle',sfx)},
  bat(v){if(!A())return;const t=ac.currentTime;hit(t,.05,.7*v,1400,1.4,sfx);tone(520,t,.07,.4*v,'triangle',sfx,300)},
  crowd(v){if(!A())return;const t=ac.currentTime;const s=ac.createBufferSource();s.buffer=noiseB;s.loop=true;const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=950;b.Q.value=.5;const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3*v,t+.35);g.gain.linearRampToValueAtTime(0,t+2.8);s.connect(b);b.connect(g);g.connect(sfx);s.start();s.stop(t+3)},
  thunder(v){if(!A())return;const t=ac.currentTime;hit(t,2.8,Math.min(1,.8*v),120,.4,sfx,'lowpass');hit(t+.1,1.4,.35*v,300,.4,sfx,'lowpass')},
  train(){if(!A())return;const t=ac.currentTime;[277,330,415].forEach(f=>{tone(f,t,1.5,.1,'sawtooth',sfx,0,.08)})},
  skid(){if(A()&&!this._s){this._s=1;hit(ac.currentTime,.2,.13,1500,4,sfx);setTimeout(()=>this._s=0,110)}},
};
