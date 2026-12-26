// Sun, sky, weather, lamps and the picture-finishing passes.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {W,H,mats,shared,clamp,lerp,ss,groundAt,waterAt,cv} from './world.js';
import {VM} from './actors.js';
import {cars} from './sim.js';
import {G} from './state.js';

/* fog that glows toward the sun and thins with height; shared by reference with every material */
THREE.ShaderChunk.shadowmap_pars_fragment=THREE.ShaderChunk.shadowmap_pars_fragment.replace('return mix( 1.0, shadow, shadowIntensity );','vec2 edg=abs(shadowCoord.xy-.5)*2.;return mix(1.,shadow,shadowIntensity*(1.-smoothstep(.78,.98,max(edg.x,edg.y))));');
export const fogS={dir:{x:0,y:1,z:0},col:{x:1,y:1,z:1}};
for(const k in THREE.ShaderLib){const u=THREE.ShaderLib[k].uniforms;if(u.fogColor){u.fogSunDir={value:fogS.dir};u.fogSunCol={value:fogS.col}}}
THREE.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_vertex='#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogW=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor,fogSunDir,fogSunCol;uniform float fogDensity;varying float vFogDepth;varying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
{float hy=exp(-max(cameraPosition.y+vFogW.y*.5,0.)*.0045);float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*hy);float sa=pow(max(dot(normalize(vFogW),fogSunDir),0.),7.);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,fogSunCol,sa*.75),ff);}
#endif`;

let scene,cam,ren,sun,hemi,dome,domeEnv,envScene,pmrem,envRT,lastEnv=-9,lastW='',halo,pool,carPool,points=[],spot,rain,flash=0,thunder=8;
const wx={cloud:.35,fog:.00085,wet:0,rain:0,dark:0,wind:1};
const PRE={clear:{cloud:.38,fog:.00075,wet:0,rain:0,dark:0,wind:1},haze:{cloud:.3,fog:.0021,wet:0,rain:0,dark:.12,wind:.6},fog:{cloud:.62,fog:.0085,wet:.25,rain:0,dark:.22,wind:.25},rain:{cloud:.95,fog:.0026,wet:1,rain:.65,dark:.5,wind:2.1},storm:{cloud:1.15,fog:.0032,wet:1,rain:1,dark:.72,wind:3.4}};
const SKY=`uniform vec3 top,mid,hor,sunD,sunC,fogSun;uniform float cloud,uT,night,dark,env,flash;varying vec3 vD;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.22,y));c=mix(c,top,smoothstep(.12,.75,y));float sd=max(dot(d,sunD),0.);
c=mix(c,fogSun,pow(sd,7.)*.75*(1.-smoothstep(0.,.5,y)));c+=sunC*(pow(sd,900.)*18.*(1.-env)+pow(sd,60.)*.28+pow(sd,8.)*.06)*(1.-dark);
if(night>.02){vec2 q=d.xz/(d.y+.35)*90.;vec2 i=floor(q);float r=h(i);vec2 o=fract(q)-.5-(vec2(h(i+7.),h(i+13.))-.5)*.6;c+=night*(1.-dark)*step(.965,r)*smoothstep(.12,.0,length(o))*(.5+.5*sin(uT*2.+r*400.))*1.2*smoothstep(.02,.2,d.y);}
if(d.y>.015){vec2 p=d.xz/(d.y+.12)*1.15+uT*.0045;float f=fb(p+fb(p*1.7)*.35),cv=smoothstep(1.02-cloud*.72,1.32-cloud*.66,f+.18);float f2=fb(p*1.08+sunD.xz*.16+.02);float li=clamp((f-f2)*2.4+.55,0.,1.);vec3 dk=mix(hor*.62,mid*.62,.4)*(1.-dark*.45),lt=mix(sunC*.95+hor*.35,hor*1.12,clamp(dark+.12,0.,1.));vec3 cc=mix(dk,lt,li)+sunC*pow(sd,24.)*.5*(1.-cv)*(1.-dark);cc+=flash*vec3(.8,.85,1.2)*f;c=mix(c,cc,cv*smoothstep(.015,.16,d.y)*.94);}
c+=flash*.12;gl_FragColor=vec4(c,1.);}`;
const col=(...a)=>a.map(c=>new THREE.Color(c));
// keyed on sun height: night, blue hour, horizon, gold, day
const K=[[-.3,...col('#040814','#0a1226','#141d34','#8fa6d8')],[-.08,...col('#101b40','#33406e','#8a5f6c','#d07a5a')],[.03,...col('#2c4a86','#7f88a8','#f0995a','#ff7a30')],[.22,...col('#2f66b0','#86aed0','#f3cf9e','#ffc27a')],[.6,...col('#2263b8','#6aa6dc','#cfe0e6','#fff0d8')]];
const cT=new THREE.Color(),cM=new THREE.Color(),cH=new THREE.Color(),cS=new THREE.Color();
export const sky={night:0,sunDir:new THREE.Vector3(0,1,0),exposure:1,wx};
function mk(){return new THREE.Mesh(new THREE.SphereGeometry(1,40,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,uniforms:{top:{value:cT},mid:{value:cM},hor:{value:cH},sunD:{value:sky.sunDir},sunC:{value:cS},fogSun:{value:new THREE.Color()},cloud:{value:.4},uT:shared.time,night:{value:0},dark:{value:0},env:{value:0},flash:{value:0}},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:SKY}))}
export function initSky(s,c,r,q){scene=s;cam=c;ren=r;scene.fog=new THREE.FogExp2('#cfe0e6',.0009);dome=mk();dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);envScene=new THREE.Scene();domeEnv=mk();for(const n of['top','mid','hor'])domeEnv.material.uniforms[n].value=new THREE.Color();domeEnv.material.uniforms.env.value=1;domeEnv.scale.setScalar(50);envScene.add(domeEnv);const gd=new THREE.Mesh(new THREE.CircleGeometry(40,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#6b5a45'}));gd.position.y=-3;envScene.add(gd);sky.gd=gd;pmrem=new THREE.PMREMGenerator(r);
  sun=new THREE.DirectionalLight('#fff',3);sun.castShadow=q.shadow>0;sun.shadow.mapSize.setScalar(q.shadow||512);const S=sun.shadow.camera;S.left=S.bottom=-q.sr;S.right=S.top=q.sr;S.near=1;S.far=700;sun.shadow.bias=-.00009;sun.shadow.normalBias=.1*(q.sr/85);scene.add(sun,sun.target);sky.sun=sun;hemi=new THREE.HemisphereLight('#cfe0ff','#8a6a4a',.35);scene.add(hemi);
  for(let i=0;i<q.lights;i++){const l=new THREE.PointLight('#ffc98a',0,24,1.7);scene.add(l);points.push(l)}spot=new THREE.SpotLight('#fff0d0',0,60,.5,.6,1.3);scene.add(spot,spot.target);
  // lamp halos and pools of light on the road
  const glow=new THREE.CanvasTexture(cv(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.06,'rgba(255,255,255,.42)');q.addColorStop(.2,'rgba(255,255,255,.12)');q.addColorStop(.5,'rgba(255,255,255,.03)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}));sky.glow=glow;
  const P=[],n=W.lamps.length,Z=[];for(const l of W.lamps){P.push(l[0],l[1],l[2]);Z.push(l[4]||1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('z',new THREE.Float32BufferAttribute(Z,1));halo=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{m:{value:glow},o:{value:0},s:{value:600}},vertexShader:'attribute float z;uniform float s;varying float a;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(s*z*3.4/-p.z,2.,260.);a=z;gl_Position=projectionMatrix*p;gl_Position.z-=.02;}',fragmentShader:'uniform sampler2D m;uniform float o;varying float a;void main(){gl_FragColor=vec4(mix(vec3(1.,.72,.4),vec3(1.,.97,.9),step(1.3,a))*texture2D(m,gl_PointCoord).a*o*1.7,1.);}'}));halo.frustumCulled=false;scene.add(halo);
  const pg=new THREE.PlaneGeometry(17,17).rotateX(-Math.PI/2),pm=new THREE.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:'#ff9d4a',opacity:0,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-30,fog:false});const L=W.lamps.filter(l=>l[3]>-50);pool=new THREE.InstancedMesh(pg,pm,L.length);const m=new THREE.Matrix4();L.forEach((l,i)=>pool.setMatrixAt(i,m.makeTranslation(l[0],l[3]+.4,l[2])));pool.frustumCulled=false;scene.add(pool);
  const cg=new THREE.PlaneGeometry(6.5,15).rotateX(-Math.PI/2).translate(0,0,8.5);carPool=new THREE.InstancedMesh(cg,pm.clone(),cars.length+1);carPool.material.color.set('#ffe9c0');carPool.frustumCulled=false;scene.add(carPool);
  const N=q.rain,rp=new Float32Array(N*6);for(let i=0;i<N;i++){const x=Math.random()*50,y=Math.random()*30,z=Math.random()*50;rp.set([x,y,z,x,y+.001,z],i*6)}const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));const e=new Float32Array(N*2);for(let i=0;i<N;i++)e[i*2+1]=1;rg.setAttribute('e',new THREE.BufferAttribute(e,1));rain=new THREE.LineSegments(rg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:shared.time,c:{value:new THREE.Vector3()},o:{value:0},l:{value:new THREE.Color()},w:shared.wind},vertexShader:'uniform float uT,w;uniform vec3 c;attribute float e;varying float a;void main(){vec3 p=position;p.y-=uT*24.;p.x+=uT*w*1.6;p=mod(p-c,vec3(50.,30.,50.))+c-vec3(25.,12.,25.);p.y+=e*.75;p.x-=e*.05*w;a=e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform vec3 l;uniform float o;varying float a;void main(){gl_FragColor=vec4(l,o*(.12+.4*a));}'}));rain.frustumCulled=false;scene.add(rain)}
const tmp=new THREE.Color(),v3=new THREE.Vector3(),gray=new THREE.Color();
export function stepSky(dt,t,focus){
  shared.time.value=t;const p=PRE[G.weather]||PRE.clear,k=1-Math.exp(-dt*(G.snap?99:.55));for(const n in wx)wx[n]+=(p[n]-wx[n])*k;shared.wet.value=wx.wet;shared.wind.value=wx.wind;
  const a=(G.time-6)/12*Math.PI,el=Math.sin(a)*.98-.0;sky.sunDir.set(Math.cos(a),Math.max(-1,el)*.92,.42).normalize();const e=sky.sunDir.y;let i=0;while(i<K.length-2&&e>K[i+1][0])i++;const A=K[i],Bk=K[i+1],f=clamp((e-A[0])/(Bk[0]-A[0]),0,1);cT.lerpColors(A[1],Bk[1],f);cM.lerpColors(A[2],Bk[2],f);cH.lerpColors(A[3],Bk[3],f);cS.lerpColors(A[4],Bk[4],f);
  const day=ss(-.1,.16,e);sky.night=1-ss(-.1,.1,e);const dk=wx.dark;for(const c of[cT,cM,cH]){const l=c.r*.3+c.g*.55+c.b*.15;gray.setRGB(l*.86,l*.9,l*.96);c.lerp(gray,clamp(dk*1.25,0,.92)).multiplyScalar(1-dk*.42)}
  const isDay=e>-.045,ld=isDay?sky.sunDir:v3.set(-Math.cos(a)*.6,.75,.35).normalize();
  // lightning
  if(G.weather=='storm'){thunder-=dt;if(thunder<0){thunder=5+Math.random()*11;flash=1;const d=.4+Math.random()*2.4;setTimeout(()=>G.events.thunder?.(1.2/d),d*900)}}flash*=Math.exp(-dt*5.5);const fl=flash*(.55+.45*Math.sin(t*70));
  const hi=clamp((cam.position.y-focus.y-12)/70,0,1),nr=(sky.q0??=sun.shadow.camera.right)+(330-(sky.q0||85))*hi*hi*(3-2*hi),cs=sun.shadow.camera;if(Math.abs(cs.right-nr)>nr*.08||(hi==0&&cs.right!=sky.q0)){cs.left=cs.bottom=-nr;cs.right=cs.top=nr;cs.updateProjectionMatrix();sun.shadow.normalBias=.1*nr/85;sun.shadow.bias=-.00009*Math.sqrt(nr/85)}
  const I=(isDay?ss(-.045,.3,e)*3.3+.12*ss(-.045,.0,e):.34)*(1-dk*.9);sun.color.copy(isDay?cS:tmp.set('#8fa9e0'));sun.intensity=I+fl*2.2;const q=sky.sr=sun.shadow.camera.right,sn=q*2/sun.shadow.mapSize.x*4;const F=v3.clone?new THREE.Vector3(Math.round(focus.x/sn)*sn,focus.y,Math.round(focus.z/sn)*sn):0;sun.target.position.copy(F);sun.position.copy(F).addScaledVector(ld,320);
  hemi.intensity=.3+.75*day+.42*sky.night+fl*2;hemi.color.copy(cM).lerp(tmp.set('#ffffff'),.4);hemi.groundColor.set('#7a5236').multiplyScalar(.25+.75*day);
  const fc=scene.fog.color.copy(cH).multiplyScalar(.96);scene.fog.density=wx.fog*(1+.55*ss(.3,0,Math.abs(e)));fogS.dir.x=sky.sunDir.x;fogS.dir.y=sky.sunDir.y;fogS.dir.z=sky.sunDir.z;tmp.copy(cS).multiplyScalar(1.15*(1-dk)).lerp(cH,dk);if(!isDay)tmp.copy(cH);fogS.col.x=tmp.r;fogS.col.y=tmp.g;fogS.col.z=tmp.b;
  for(const d of[dome,domeEnv]){const u=d.material.uniforms;u.fogSun.value.copy(tmp);u.cloud.value=wx.cloud;u.night.value=sky.night;u.dark.value=dk;u.flash.value=fl}
  for(const[n,c]of[['top',cT],['mid',cM],['hor',cH]]){const l=c.r*.3+c.g*.55+c.b*.15;domeEnv.material.uniforms[n].value.copy(c).lerp(gray.setRGB(l*1.02,l,l*.95),.5)}
  dome.position.copy(cam.position);sky.gd.material.color.copy(cH).multiply(gray.set('#8a6a4c'));
  if(Math.abs(G.time-lastEnv)>.12||lastW!=G.weather+wx.dark.toFixed(1)){lastEnv=G.time;lastW=G.weather+wx.dark.toFixed(1);const o=envRT;envRT=pmrem.fromScene(envScene,.02,.1,100);scene.environment=envRT.texture;o?.dispose()}
  scene.environmentIntensity=lerp(1.1,1.25,day);sky.exposure=lerp(1.55,.92,day)*(1+dk*.35);
  // lamps, windows, headlights
  const nt=clamp(sky.night+dk*.55,0,1),on=ss(.25,.6,nt);sky.on=on;for(const n in mats){const m=mats[n];if(m.userData?.night)m.emissiveIntensity=m.userData.night*on}
  halo.material.uniforms.o.value=on*.85;halo.material.uniforms.s.value=innerHeight*ren.getPixelRatio()*.62;halo.visible=on>.02;pool.visible=on>.02;pool.material.opacity=on*.55;carPool.visible=on>.02;carPool.material.opacity=on*.8;VM.head.emissiveIntensity=.25+on*4.5;VM.tail.emissiveIntensity=.35+on*2;
  if(on>.02){const m=new THREE.Matrix4(),e3=new THREE.Euler();let j=0;for(const c of cars)m.makeRotationY(c.yaw).setPosition(c.x,c.y+.22,c.z),carPool.setMatrixAt(j++,m);const V=G.veh;if(V&&!V.v.heli)m.makeRotationFromEuler(e3.set(V.v.g.rotation.x,V.yaw,0,'YXZ')).setPosition(V.x,V.y+.25,V.z);else m.makeScale(0,0,0);carPool.setMatrixAt(j,m);carPool.instanceMatrix.needsUpdate=true;
    if((G.frame||0)%12==0){const L=[];for(const l of W.lamps){const d=(l[0]-focus.x)**2+(l[2]-focus.z)**2;if(d<4900&&l[1]-focus.y<16)L.push([d,l])}L.sort((a,b)=>a[0]-b[0]);points.forEach((p,i)=>{const l=L[i]?.[1];p.userData.on=!!l;if(l)p.position.set(l[0],l[1]-.3,l[2])})}}
  for(const p of points)p.intensity=p.userData.on?on*42:0;const V=G.veh;if(V&&on>.05){spot.intensity=on*130;const s=Math.sin(V.yaw),c=Math.cos(V.yaw);spot.position.set(V.x+s*V.v.L*.45,V.y+.9,V.z+c*V.v.L*.45);spot.target.position.set(V.x+s*22,V.y-.6,V.z+c*22)}else spot.intensity=0;
  rain.visible=wx.rain>.03;const ru=rain.material.uniforms;ru.o.value=wx.rain*.55;ru.c.value.copy(cam.position);ru.l.value.copy(cH).lerp(tmp.set('#fff'),.35);
  const lit=tmp.copy(cS).multiplyScalar(I*.2).add(gray.copy(cM).multiplyScalar(.75));for(const m of W.fallMats){m.uniforms.lit.value.copy(lit);m.uniforms.fogColor.value.copy(fc);m.uniforms.fogDensity.value=scene.fog.density}
  if(G.grass){const u=G.grass.material.uniforms;u.cam.value.copy(cam.position);u.sun.value.copy(sun.color).multiplyScalar(sun.intensity);u.amb.value.copy(cM).multiplyScalar(.5).addScalar(.06);u.fogColor.value.copy(fc);u.fogDensity.value=scene.fog.density}
  const FD=(cam.position.x-1235)**2+(cam.position.z+832)**2<250000;for(const s of W.mist){s.visible=FD;if(!FD)continue;const d=s.userData,q=(t*d.v+d.p)%1;s.position.set(1235+d.s*.707+d.t*.707,-3+q*13,-832-d.s*.707+d.t*.707);s.scale.setScalar(d.z*(.5+q));s.material.opacity=Math.sin(q*Math.PI)*.3;s.material.color.copy(lit)}
}

/* ---------- finishing passes ---------- */
const VS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{constructor(r,q){this.r=r;this.q=q;const rt=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,...o});this.s=rt({samples:q.msaa,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});this.b=[0,1,2,3,4].map(()=>rt({depthBuffer:false}));this.ao=q.ao?new THREE.WebGLRenderTarget(4,4,{depthBuffer:false}):null;
    const sm=(f,u)=>new FullScreenQuad(new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false}));
    this.down=sm(`uniform sampler2D t;uniform vec2 p;uniform float f;varying vec2 vU;void main(){vec3 c=texture2D(t,vU).rgb*4.;c+=texture2D(t,vU+p*vec2(1.,1.)).rgb+texture2D(t,vU+p*vec2(-1.,1.)).rgb+texture2D(t,vU+p*vec2(1.,-1.)).rgb+texture2D(t,vU+p*vec2(-1.,-1.)).rgb;c/=8.;if(f>.5){c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.,2.2,l);}gl_FragColor=vec4(c,1.);}`,{t:{value:null},p:{value:new THREE.Vector2()},f:{value:0}});
    this.up=sm(`uniform sampler2D t;uniform vec2 p;varying vec2 vU;void main(){vec3 c=(texture2D(t,vU+p*vec2(0.,2.)).rgb+texture2D(t,vU+p*vec2(0.,-2.)).rgb+texture2D(t,vU+p*vec2(2.,0.)).rgb+texture2D(t,vU+p*vec2(-2.,0.)).rgb)+2.*(texture2D(t,vU+p).rgb+texture2D(t,vU-p).rgb+texture2D(t,vU+p*vec2(1.,-1.)).rgb+texture2D(t,vU+p*vec2(-1.,1.)).rgb);gl_FragColor=vec4(c/12.*.85,1.);}`,{t:{value:null},p:{value:new THREE.Vector2()}});this.up.material.blending=THREE.AdditiveBlending;this.up.material.transparent=true;
    const DP=`uniform sampler2D d;uniform float nr,fr;float lz(vec2 u){float z=texture2D(d,u).r;return nr*fr/(fr-z*(fr-nr));}`;
    this.aoq=sm(DP+`uniform vec2 px,tn;varying vec2 vU;vec3 ps(vec2 u){float z=lz(u);return vec3((u*2.-1.)*tn*z,-z);}
void main(){vec3 p=ps(vU);float z=-p.z;if(z>160.){gl_FragColor=vec4(1.);return;}vec3 r=ps(vU+vec2(px.x,0.)),l=ps(vU-vec2(px.x,0.)),u=ps(vU+vec2(0.,px.y)),b=ps(vU-vec2(0.,px.y));vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(u.z-p.z)<abs(p.z-b.z)?u-p:p-b;vec3 n=normalize(cross(dx,dy));
float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,o=0.;float R=1.25;for(int i=0;i<11;i++){float k=(float(i)+.6)/11.;a+=2.4;vec2 s=vec2(cos(a),sin(a))*k*R/(tn*z)*.5;s=clamp(s,-.12,.12);vec3 q=ps(vU+s)-p;float dl=length(q)+1e-4;o+=max(0.,dot(n,q)/dl-.12)*smoothstep(R*1.6,R*.3,dl);}
gl_FragColor=vec4(vec3(clamp(1.-o/11.*2.3*smoothstep(160.,60.,z),0.,1.)),1.);}`,{d:{value:this.s.depthTexture},nr:{value:.3},fr:{value:4000},px:{value:new THREE.Vector2()},tn:{value:new THREE.Vector2()}});
    this.fin=sm(`uniform sampler2D t,b,o;uniform vec2 px,sp;uniform float ao,rays,ti,sat,warm,vig,hurt;varying vec2 vU;
void main(){vec2 u=vU;vec3 c=texture2D(t,u).rgb;if(ao>.5){vec2 q=px*1.5;float a=(texture2D(o,u+q).r+texture2D(o,u-q).r+texture2D(o,u+vec2(q.x,-q.y)).r+texture2D(o,u+vec2(-q.x,q.y)).r+texture2D(o,u).r)*.2;float l=dot(c,vec3(.3,.5,.2));c*=mix(a,1.,smoothstep(.9,2.2,l)*.8);}
vec3 bl=texture2D(b,u).rgb;c+=bl*.16;if(rays>.01){vec2 d=(sp-u)/18.;vec3 s=vec3(0.);float w=1.;vec2 q=u+d*fract(sin(dot(u,vec2(12.9,78.2)))*4e4);for(int i=0;i<16;i++){q+=d;s+=texture2D(b,q).rgb*w;w*=.93;}c+=s*.0085*rays;}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
c=gl_FragColor.rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.22);c*=mix(vec3(1.),vec3(1.035,1.,.955),warm);vec2 v=u-.5;c*=1.-dot(v,v)*vig;gl_FragColor.rgb=c;
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(sin(dot(u+ti,vec2(12.9898,78.233)))*43758.5)-.5)*.014;}`,{t:{value:this.s.texture},b:{value:this.b[0].texture},o:{value:this.ao?.texture||null},px:{value:new THREE.Vector2()},sp:{value:new THREE.Vector2()},ao:{value:q.ao?1:0},rays:{value:0},ti:{value:0},sat:{value:1.02},warm:{value:1},vig:{value:.42},hurt:{value:0}})}
  size(w,h){this.s.setSize(w,h);let a=w,b=h;for(const r of this.b){a=Math.max(2,a>>1);b=Math.max(2,b>>1);r.setSize(a,b)}if(this.ao)this.ao.setSize(w>>1,h>>1);this.w=w;this.h=h}
  render(sc,cam,t){const r=this.r;r.setRenderTarget(this.s);r.clear();r.render(sc,cam);const go=(q,to,cl=true)=>{r.setRenderTarget(to);if(cl)r.clear();q.render(r)};
    if(this.ao){const u=this.aoq.material.uniforms;u.nr.value=cam.near;u.fr.value=cam.far;const k=Math.tan(cam.fov*Math.PI/360);u.tn.value.set(k*cam.aspect,k);u.px.value.set(1/this.w,1/this.h);go(this.aoq,this.ao)}
    const d=this.down.material.uniforms;let src=this.s;this.b.forEach((b,i)=>{d.t.value=src.texture;d.p.value.set(1/src.width,1/src.height);d.f.value=i?0:1;go(this.down,b);src=b});const U=this.up.material.uniforms;r.autoClear=false;for(let i=4;i>0;i--){U.t.value=this.b[i].texture;U.p.value.set(.5/this.b[i].width,.5/this.b[i].height);go(this.up,this.b[i-1],false)}r.autoClear=true;
    const f=this.fin.material.uniforms;f.px.value.set(1/this.w,1/this.h);f.ti.value=t%7;v3.copy(sky.sunDir).multiplyScalar(1000).add(cam.position).project(cam);const vis=v3.z<1&&Math.abs(v3.x)<1.4&&Math.abs(v3.y)<1.4&&sky.sunDir.y>-.03;f.sp.value.set(v3.x*.5+.5,v3.y*.5+.5);f.rays.value+=((vis&&this.q.rays?(1-wx.dark)*(.4+.9*ss(.5,0,sky.sunDir.y)):0)-f.rays.value)*.1;f.sat.value=1.03-wx.dark*.2;f.warm.value=1-wx.dark;r.setRenderTarget(null);r.toneMappingExposure=sky.exposure;this.fin.render(r)}
  dispose(){this.s.dispose();this.b.forEach(b=>b.dispose());this.ao?.dispose()}}
