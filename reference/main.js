import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const V=(x,y,z)=>new T.Vector3(x,y,z), PI=Math.PI, W=1200,H=1500;
let sd=7; const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const ren=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
ren.setSize(W,H);document.body.append(ren.domElement);
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
const S={
 puppe:{skin:'#ffd0b4',hair:'#7a3b1e',dress:'#ff4fa3',dress2:'#ff86c4',trim:'#fff2f8',gold:'#ffc94d',shoe:'#ff4fa3',wall:'#a83a86',floor:'#ffe3f1',bg:'#5b1d57',crowd:['#7d3a86','#9b4a8f','#6a3b94'],light:'#fff0d8',bloom:[.16,.35,1.15],eye:'#3f8fd8',head:1},
 cartoon:{skin:'#ffd2b0',hair:'#ff7a1f',dress:'#ff2f7d',dress2:'#ff5c9c',trim:'#ffffff',gold:'#ffd21f',shoe:'#ff2f7d',wall:'#2f6bff',floor:'#fff3c4',bg:'#1d3fc4',crowd:['#3a2fb8','#5a34cf','#2549c9'],light:'#ffe94d',bloom:[0,0,1],eye:'#17b37a',head:1.22,big:1},
 kloetzchen:{skin:'#f2b58c',hair:'#5a3220',dress:'#f0418f',dress2:'#ff74b1',trim:'#fff0f7',gold:'#ffc62e',shoe:'#d92b78',wall:'#4a9bd8',floor:'#e9eef5',bg:'#2f6ea8',crowd:['#e8743b','#5fb560','#8a62c9','#e3b93c'],light:'#fff6c9',bloom:[.06,.4,1],eye:'#2d2018',head:1},
 lowpoly:{skin:'#fbc7a4',hair:'#8c3b2a',dress:'#e8437f',dress2:'#f7739f',trim:'#ffd9e4',gold:'#f5b93a',shoe:'#c22d66',wall:'#2b8a8f',floor:'#f3dcc0',bg:'#17575f',crowd:['#1f6d78','#256f6a','#2c5f86'],light:'#ffe2a0',bloom:[.08,.4,1],eye:'#2f8fa8',head:1.05},
 pastell:{skin:'#ffe6da',hair:'#cdb2f2',dress:'#ffc2dc',dress2:'#d9ccff',trim:'#ffffff',gold:'#ffe7a8',shoe:'#c4e6ff',wall:'#d4ccff',floor:'#f3ecff',bg:'#dccfff',crowd:['#c9b8f2','#f2c0dc','#b9d8f5'],light:'#ffffff',bloom:[.22,.7,1.0],eye:'#8f7be0',head:1.1,big:1}};
function run(id){
sd=7;const s=S[id],toon=id=='cartoon',low=id=='lowpoly',blk=id=='kloetzchen',pas=id=='pastell',doll=id=='puppe';
const sc=new T.Scene();sc.background=new T.Color(s.bg);sc.fog=new T.Fog(s.bg,pas?5:7,pas?15:20);
const grad=new T.DataTexture(new Uint8Array([120,120,120,255,195,195,195,255,255,255,255,255]),3,1);grad.needsUpdate=true;grad.magFilter=grad.minFilter=T.NearestFilter;
const mat=(c,k='')=>{let m;const o={color:c,side:T.DoubleSide};
 if(toon)m=new T.MeshToonMaterial({...o,gradientMap:grad});
 else if(low)m=new T.MeshStandardMaterial({...o,flatShading:true,roughness:.85,metalness:k=='gold'?.3:0});
 else if(blk)m=new T.MeshStandardMaterial({...o,roughness:.55,metalness:k=='gold'?.4:0});
 else if(pas){m=new T.MeshStandardMaterial({...o,roughness:.75});m.onBeforeCompile=h=>{h.fragmentShader=h.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.5);totalEmissiveRadiance+=vec3(1.,.85,1.)*fr*.4;')}}
 else m=new T.MeshPhysicalMaterial({...o,roughness:k=='gold'?.18:k=='skin'?.38:k=='cloth'?.42:k=='bg'?.65:.34,metalness:k=='gold'?1:0,clearcoat:k=='bg'?0:.7,clearcoatRoughness:.15,sheen:k=='cloth'?.25:0,sheenColor:new T.Color('#ffd0ea')});
 return m};
const glow=(c,i=1)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)});
const fig=new T.Group();sc.add(fig);
const ol=(m,t)=>{if(!toon||!t)return;const o=new T.Mesh(m.geometry,new T.ShaderMaterial({side:T.BackSide,uniforms:{t:{value:t}},vertexShader:'uniform float t;void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.xyz+=normalize(normalMatrix*normal)*t;gl_Position=projectionMatrix*p;}',fragmentShader:'void main(){gl_FragColor=vec4(.07,.03,.12,1.);}'}));m.add(o)};
const add=(g,m,p,par=fig,t=.007)=>{const x=new T.Mesh(g,m);if(p)x.position.copy(p);x.castShadow=x.receiveShadow=true;par.add(x);ol(x,t);return x};
const q=(hi,lo)=>low?lo:hi;
const surf=(f,nu,nv)=>{const p=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++){const v=f(i/nu,j/nv);p.push(v.x,v.y,v.z)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*nu+i,b=j*nu+(i+1)%nu,c=a+nu,d=b+nu;ix.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g};
const tube=(pts,rad,nu=q(16,5),nv=q(40,6),flat=1)=>{const c=new T.CatmullRomCurve3(pts),f=c.computeFrenetFrames(nv,false);
 return surf((u,v)=>{const j=Math.round(v*nv),a=-u*2*PI;return c.getPointAt(v).addScaledVector(f.normals[j],Math.cos(a)*rad(v)).addScaledVector(f.binormals[j],Math.sin(a)*rad(v)*flat)},nu,nv)};
const cap=(a,b,ra,rb)=>tube([a,a.clone().lerp(b,.5),b],v=>(ra+(rb-ra)*v)*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(2*v-1),q(14,8)))),q(20,6),q(30,5));
const sph=(r,k=1)=>low?new T.IcosahedronGeometry(r,k):new T.SphereGeometry(r,48,32);
const M={skin:mat(s.skin,'skin'),hair:mat(s.hair,'hair'),d:mat(s.dress,'cloth'),d2:mat(s.dress2,'cloth'),trim:mat(s.trim,'cloth'),gold:mat(s.gold,'gold'),shoe:mat(s.shoe)};
function face(w,h){const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');const big=s.big?1.25:1;
 const el=(x,y,a,b,f)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()};
 g.lineCap=g.lineJoin='round';
 for(const k of[-1,1]){const x=512+k*(s.big?205:190),y=520;
  if(blk){g.save();g.translate(x,y);g.scale(1.25,1.3);g.translate(-x,-y);g.fillStyle='#fff';g.fillRect(x-75,y-75,150,150);g.fillStyle='#3b86c9';g.fillRect(x-k*0-45,y-65,100,140);g.fillStyle='#1c1420';g.fillRect(x-20,y-40,50,90);g.fillStyle='#fff';g.fillRect(x-35,y-55,32,32);
   g.fillStyle='#2a1820';g.fillRect(x-75,y-93,150,18);g.fillRect(x+(k>0?75:-97),y-113,22,38);g.fillStyle=s.hair;g.fillRect(x-45,y-165,90,16);g.fillStyle='rgba(255,90,130,.45)';g.fillRect(x+k*85-55,y+125,110,50);g.restore();continue}
  const a=104*(s.big?1.08:1),b=(s.big?142:106)*(s.big?1.05:1);
  g.save();g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fillStyle='#fff';g.fill();g.clip();
  const gr=g.createLinearGradient(0,y-b,0,y+b);const ec=new T.Color(s.eye);gr.addColorStop(0,'#'+ec.clone().multiplyScalar(.3).getHexString());gr.addColorStop(1,'#'+ec.clone().lerp(new T.Color('#fff'),.35).getHexString());
  el(x-k*8,y+4,a*.72,b*(s.big?.82:.8),gr);el(x-k*8,y+2,a*.36,b*.42,'#120a1c');
  el(x-k*8-a*.25,y-b*.32,a*.22,b*.2,'#fff');el(x-k*8+a*.25,y+b*.35,a*.11,b*.1,'rgba(255,255,255,.9)');
  g.fillStyle='rgba(60,20,60,.22)';g.fillRect(x-a,y-b,2*a,b*.35);g.restore();
  g.strokeStyle=pas?'#7a5a9a':'#24121c';g.lineWidth=toon?26:20;g.beginPath();g.ellipse(x,y+4,a+4,b+4,0,PI*1.06,PI*1.94);g.stroke();
  g.lineWidth=13;for(let i=0;i<3;i++){const t=k>0?-.12-i*.27:PI+.12+i*.27;const ex=x+Math.cos(t)*(a+4),ey=y+Math.sin(t)*(b+4);g.beginPath();g.moveTo(ex,ey);g.quadraticCurveTo(ex+k*26,ey-6,ex+k*(42-i*6),ey-28-i*6);g.stroke()}
  g.strokeStyle='#'+new T.Color(s.hair).multiplyScalar(.65).getHexString();g.lineWidth=toon?20:16;g.beginPath();g.moveTo(x-k*70,y-b-46);g.quadraticCurveTo(x+k*20,y-b-84,x+k*88,y-b-42);g.stroke();
  const bl=g.createRadialGradient(x+k*50,y+190,5,x+k*50,y+190,95);bl.addColorStop(0,'rgba(255,85,130,.5)');bl.addColorStop(1,'rgba(255,85,130,0)');el(x+k*50,y+190,100,95,bl);
 }
 if(blk){g.fillStyle='#d8335f';g.fillRect(420,735,184,38);g.fillRect(385,705,40,38);g.fillRect(599,705,40,38)}
 else{const y=790;g.save();g.translate(512,y);g.scale(1.45,1.35);g.translate(-512,-y);g.fillStyle=toon?'#b3123f':pas?'#f58fb0':'#d92f62';
  g.beginPath();g.moveTo(420,y-14);g.quadraticCurveTo(470,y-24,492,y-22);g.quadraticCurveTo(512,y-10,532,y-22);g.quadraticCurveTo(554,y-24,604,y-14);g.quadraticCurveTo(512,y+88,420,y-14);g.fill();
  g.fillStyle='#fff';g.beginPath();g.moveTo(448,y-3);g.quadraticCurveTo(512,y+8,576,y-3);g.quadraticCurveTo(512,y+42,448,y-3);g.fill();g.restore();
  g.strokeStyle='rgba(150,60,50,.45)';g.lineWidth=9;g.beginPath();g.arc(512,695,20,.5,PI-.5);g.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 return toon?new T.MeshBasicMaterial({map:t,transparent:true}):new T.MeshStandardMaterial({map:t,transparent:true,roughness:.35,polygonOffset:true,polygonOffsetFactor:-2})}
const star=(r,d=.02)=>{const p=new T.Shape();for(let i=0;i<10;i++){const a=PI/2+i*PI/5,R=i%2?r*.48:r;p[i?'lineTo':'moveTo'](Math.cos(a)*R,Math.sin(a)*R)}return new T.ExtrudeGeometry(p,{depth:d,bevelEnabled:false})};
if(!blk){
 for(const k of[-1,1]){const z=k>0?.1:-.04;add(cap(V(k*.075,.93,0),V(k*.075,.07,z),.075,.042),M.skin);
  const sh=add(sph(.07),M.shoe,V(k*.078,.05,z+.05));sh.scale.set(.75,.62,1.55);
  add(new T.CylinderGeometry(.022,.012,.07,q(12,5)),M.shoe,V(k*.078,.03,z-.045));
  const b=add(star(.032,.012),M.gold,V(k*.078,.1,z+.1));b.rotation.x=-.7}
 // skirt tiers
 const tier=(y0,y1,r0,r1,n,amp,m,ph)=>{const R=(u,v)=>{const pr=v<.85?Math.pow(Math.sin(v/.85*PI/2),.75):1-.06*(v-.85)/.15;const a=low?0:Math.sin(u*2*PI*n+ph);return (r0+(r1-r0)*pr)*(1+amp*v*(low?(Math.round(u*22)%2?1:-1)*1.2:a+.25*Math.sin(u*2*PI*(n*2+1)+ph*2)))};
  const P=(u,v)=>{const a=u*2*PI,r=R(u,v);return V(Math.sin(a)*r,y0+(y1-y0)*(v*v*.55+v*.45),Math.cos(a)*r*.94)};
  add(surf(P,q(320,22),q(40,4)),m);
  add(surf((u,v)=>{const p=P(u,.97),a=u*2*PI,w=low?0:Math.sin(a*n*2.5+ph)*.013*v;const e=v*.06+w;p.x+=Math.sin(a)*e;p.z+=Math.cos(a)*e;p.y-=v*.045-(low?0:Math.cos(a*n*2.5+ph)*.006*v);return p},q(480,22),q(6,1)),M.trim,null,fig,.005);return P};
 const P3=tier(.535,.33,.27,.545,13,.06,M.d,0),P2=tier(.735,.54,.19,.45,11,.065,M.d2,1),P1=tier(1.0,.74,.1,.34,9,.07,M.d,2);
 // glitter
 if(doll||pas){const im=new T.InstancedMesh(new T.OctahedronGeometry(.0055),pas?glow('#fff',1.3):new T.MeshStandardMaterial({color:'#fff',metalness:1,roughness:.1,emissive:'#ffd8ec',emissiveIntensity:.7}),1500);const o=new T.Object3D();for(let i=0;i<1500;i++){const P=[P1,P2,P3][i%3],u=rnd(),v=.12+rnd()*.8;const p=P(u,v);const a=u*2*PI;o.position.set(p.x+Math.sin(a)*.004,p.y,p.z+Math.cos(a)*.004);o.scale.setScalar(.4+rnd()*rnd()*1.3);o.rotation.set(rnd()*6,rnd()*6,0);o.updateMatrix();im.setMatrixAt(i,o.matrix)}fig.add(im)}
 const prof=[[1.0,.108],[1.05,.112],[1.12,.132],[1.18,.15],[1.23,.15],[1.27,.135]];
 const pr=(L,v)=>{const x=v*(L.length-1),i=Math.min(L.length-2,x|0),t=x-i,e=t*t*(3-2*t);return[L[i][0]+(L[i+1][0]-L[i][0])*t,L[i][1]+(L[i+1][1]-L[i][1])*(low?t:e*.5+t*.5)]};
 const lathe=(L,z)=>surf((u,v)=>{const[y,r]=pr(L,1-v),a=u*2*PI;return V(Math.sin(a)*r,y,Math.cos(a)*r*z)},q(64,10),q(40,L.length-1));
 add(lathe(prof,.8),M.d);
 add(lathe([[1.24,.13],[1.3,.142],[1.335,.115],[1.36,.055],[1.46,.045]],.78),M.skin);
 add(surf((u,v)=>{const a=u*2*PI,r=.142+v*.022+(low?0:Math.sin(a*22)*.005*v);return V(Math.sin(a)*r,1.262+v*.028,Math.cos(a)*r*.82)},q(300,10),q(5,1)),M.trim,null,fig,.004);
 const belt=add(new T.CylinderGeometry(.114,.112,.045,q(48,10)),M.gold,V(0,1.012,0));belt.scale.z=.84;
 // bow
 for(const k of[-1,1]){const b=add(sph(.05),M.trim,V(k*.05,1.012,.115));b.scale.set(1.05,.72,.42);b.rotation.z=k*.3;add(tube([V(k*.01,1.0,.12),V(k*.05,.95,.24),V(k*.075,.85,.355)],v=>.012+.012*v,q(12,4),q(20,4),.4),M.trim)}
 add(sph(.02),M.gold,V(0,1.012,.14));
 for(let i=0;i<q(19,9);i++){const a=-1.35+2.7*i/(q(19,9)-1);add(sph(.011,0),doll||pas?M.trim:M.gold,V(Math.sin(a)*.085,1.345-Math.cos(a)*.035,Math.cos(a)*.075+.012),fig,.003)}
 // arms
 const arm=(a,b,c,k)=>{add(tube([a,a.clone().lerp(b,.6),b.clone().lerp(a,.12).lerp(c,.12),b.clone().lerp(c,.4),c],v=>(.044-.017*v)*Math.sqrt(Math.max(0,1-Math.pow(2*v-1,24))),q(20,6),q(60,9)),M.skin);
  const sl=add(low?sph(.1):surf((u,v)=>{const A=u*2*PI,B=v*PI,r=.1*(1+.07*Math.sin(A*11)*Math.sin(B));return V(Math.sin(B)*Math.sin(A)*r,Math.cos(B)*r,Math.sin(B)*Math.cos(A)*r)},160,30),M.d2,a.clone().add(V(k*.012,.005,0)));sl.scale.set(1,.92,.95);sl.rotation.z=k*.8;};
 arm(V(-.17,1.275,0),V(-.36,1.09,-.03),V(-.18,1.0,.09),-1);
 const hh=add(sph(.036),M.skin,V(-.155,.985,.1));hh.scale.set(1.2,.6,1);
 arm(V(.17,1.275,0),V(.37,1.17,.03),V(.45,1.4,.08),1);
 const hd=new T.Group();hd.position.set(.458,1.43,.085);hd.rotation.z=-.15;fig.add(hd);
 const pm=add(sph(.036),M.skin,V(0,.01,0),hd);pm.scale.set(1,1.1,.55);
 for(let i=0;i<4;i++){const a=(i-1.5)*-.2;add(cap(V((i-1.5)*.017,.03,0),V((i-1.5)*.017+Math.sin(-a)*.065,.088-Math.abs(i-1.4)*.006,0),.0105,.009),M.skin,null,hd,.004)}
 add(cap(V(-.025,.005,0),V(-.065,.04,.01),.012,.01),M.skin,null,hd,.004);
 for(const w of[V(.445,1.385,.077)]){const t=add(new T.TorusGeometry(.032,.008,q(12,4),q(32,7)),M.gold,w,fig,.003);t.rotation.x=PI/2-.2;t.rotation.y=-.3}
 // head
 const h=new T.Group();h.position.set(0,1.42,.01);h.scale.setScalar(s.head);h.rotation.z=-.05;h.rotation.y=.06;fig.add(h);
 const R=.17,c=V(0,.155,0);const hg=new T.Group();hg.position.copy(c);hg.scale.set(.97,1.06,.95);h.add(hg);
 const skull=(d)=>{const j=ss(0,-1,d.y);return V(d.x*(1-.3*j*j-.06*j),d.y*(1-.02*j),d.z*(1-.1*j))};
 const def=(g,m=1)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const d=V().fromBufferAttribute(p,i).normalize(),v=skull(d).multiplyScalar(R*m);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g};
 add(def(low?new T.IcosahedronGeometry(1,3):new T.SphereGeometry(1,64,48)),M.skin,null,hg);
 const fm=new T.Mesh(def(new T.SphereGeometry(1,64,48,PI/2-1.05,2.1,PI/2-.8,1.75),low?1.012:1.006),face());fm.renderOrder=2;hg.add(fm);
 for(const k of[-1,1]){const e=add(sph(.028),M.skin,V(k*.16,-.02,0),hg,.004);e.scale.set(.6,1,.8);add(sph(.013,0),M.gold,V(k*.168,-.062,.012),hg,.003)}
 // hair cap
 const hc=low?new T.IcosahedronGeometry(1,3):new T.SphereGeometry(1,128,96);{const p=hc.attributes.position;for(let i=0;i<p.count;i++){const d=V().fromBufferAttribute(p,i).normalize();const e=Math.hypot(d.x/.88,(d.y+.42)/.9)+(d.z<.12?(.12-d.z)*2:0);const m=.86+.27*ss(.9,1.12,e);const st=low?0:.006*Math.sin(Math.atan2(d.x,d.z-.2)*34);const v=skull(d).multiplyScalar(R*(m+st*(m>1.05?1:0)));p.setXYZ(i,v.x,v.y,v.z)}hc.computeVertexNormals()}
 add(hc,M.hair,null,hg);
 const lock=(pts,r,fl=.6)=>add(tube(pts.map(p=>V(...p)),v=>r*Math.pow(Math.sin(Math.min(1,v*.88+.12)*PI),.6)*(1-.25*v)+.0005,q(18,5),q(60,7),fl),M.hair,null,h);
 // swept fringe
 lock([[.045,.345,.07],[-.03,.315,.155],[-.115,.255,.158],[-.178,.15,.105]],.05,.6);
 lock([[.03,.34,.05],[-.09,.31,.09],[-.165,.21,.075],[-.19,.09,.05]],.045,.6);
 lock([[.03,.345,.07],[.09,.315,.14],[.145,.25,.135],[.18,.14,.095]],.045,.6);
 lock([[.03,.34,.04],[.11,.305,.07],[.172,.2,.065],[.19,.09,.045]],.042,.6);
 // long waves
 for(const k of[-1,1]){lock([[k*.15,.2,.02],[k*.205,.08,.03],[k*.175,-.03,.07],[k*.215,-.13,.09],[k*.17,-.25,.12]],.052,.8);
  lock([[k*.14,.22,-.04],[k*.23,.06,-.03],[k*.2,-.06,.0],[k*.25,-.17,.02],[k*.2,-.3,.03]],.058,.8)}
 for(let i=0;i<7;i++){const x=(i-3)*.055;lock([[x*.8,.26,-.1],[x*1.1,.1,-.17],[x*1.25+.02,-.08,-.16],[x*1.35-.02,-.22,-.17],[x*1.3,-.36,-.13]],.06,.8)}
 // tiara
 const ti=new T.Group();ti.position.set(0,low?.31:.325,.045);ti.rotation.x=-.12;h.add(ti);const n=7;
 const arc=add(new T.TorusGeometry(.135,.012,q(12,4),q(60,12),PI),M.gold,null,ti,.004);arc.rotation.x=PI/2;
 for(let i=0;i<n;i++){const a=PI*(i+.5)/n,m=1-Math.abs(i-3)/3.6,hh=.035+.06*m;const co=add(new T.ConeGeometry(.016,hh,q(16,4)),M.gold,V(Math.cos(a)*.135,hh/2,Math.sin(a)*.135),ti,.004);
  add(low?new T.OctahedronGeometry(.013):sph(.011),mat(i%2?s.trim:s.dress),V(Math.cos(a)*.135,hh+.006,Math.sin(a)*.135),ti,.003)}
}else{
 const bx=(w,h,d,m,x,y,z,p=fig)=>add(new RoundedBoxGeometry(w,h,d,3,.008),m,V(x,y,z),p);
 for(const k of[-1,1]){bx(.13,.5,.13,M.skin,k*.085,.33,k*.03);bx(.15,.1,.23,M.shoe,k*.085,.05,k*.03+.04);bx(.05,.03,.02,M.gold,k*.085,.09,k*.03+.16)}
 [[.40,.94,M.d],[.56,.84,M.d2],[.72,.74,M.d],[.88,.64,M.d2],[1.02,.54,M.d]].forEach(([w,y,m],i)=>{bx(w,.1,w*.8,m,0,y,0);
  const c=Math.round(w/.09)|1,st=w/c;for(let j=0;j<c;j++)if(j%2==0)for(const zz of[1,-1])bx(st,.045,.03,M.trim,(j-(c-1)/2)*st,y-.045,zz*(w*.4+.005))});
 bx(.34,.36,.2,M.d,0,1.16,0);bx(.36,.05,.22,M.gold,0,1.01,0);bx(.36,.045,.22,M.trim,0,1.325,0);
 bx(.1,.08,.05,M.trim,-.075,1.01,.13);bx(.1,.08,.05,M.trim,.075,1.01,.13);bx(.05,.05,.06,M.gold,0,1.01,.135);
 bx(.06,.06,.03,M.gold,0,1.2,.105);
 const arm=(k,rz)=>{const g=new T.Group();g.position.set(k*.25,1.27,0);g.rotation.z=rz;fig.add(g);bx(.18,.17,.2,M.d2,0,-.02,0,g);bx(.19,.035,.21,M.trim,0,-.11,0,g);bx(.12,.36,.13,M.skin,0,-.28,0,g);bx(.135,.04,.145,M.gold,0,-.41,0,g)};
 arm(-1,-.42);arm(1,2.45);
 const h=new T.Group();h.position.set(0,1.56,0);h.rotation.y=.08;fig.add(h);
 bx(.12,.08,.12,M.skin,0,-.21,0,h);bx(.4,.38,.36,M.skin,0,0,0,h);
 const f=new T.Mesh(new T.PlaneGeometry(.4,.4),face());f.position.set(0,-.02,.183);h.add(f);
 bx(.46,.12,.42,M.hair,0,.2,-.005,h);bx(.46,.62,.12,M.hair,0,-.05,-.19,h);
 for(const k of[-1,1]){bx(.06,.6,.24,M.hair,k*.215,-.1,-.06,h);bx(.075,.46,.09,M.hair,k*.2,-.12,.13,h);bx(.09,.1,.1,M.hair,k*.215,-.36,.13,h)}
 bx(.2,.075,.05,M.hair,-.1,.145,.19,h);bx(.1,.05,.05,M.hair,.15,.155,.19,h);bx(.09,.06,.05,M.hair,-.17,.1,.19,h);
 bx(.36,.045,.05,M.gold,0,.275,.12,h);[.06,.1,.15,.1,.06].forEach((e,i)=>{bx(.045,e,.045,M.gold,(i-2)*.078,.28+e/2,.12,h);bx(.032,.032,.05,i%2?M.trim:M.d,(i-2)*.078,.27+e,.125,h)});
}
fig.rotation.y=-.12;fig.position.y=.0;
// ---- stage
const st=new T.Group();sc.add(st);const box=(w,h,d,m,x,y,z,t=.012)=>add(blk?new RoundedBoxGeometry(w,h,d,2,.01):new T.BoxGeometry(w,h,d),m,V(x,y,z),st,t);
const fmat=mat(s.floor,'bg');
if(doll||pas){const rf=fig.clone();rf.scale.y=-1;rf.traverse(o=>{o.castShadow=false});sc.add(rf);fmat.transparent=true;fmat.opacity=doll?.8:.84;fmat.depthWrite=false;const f=new T.Mesh(new T.PlaneGeometry(1.7,10),fmat);f.rotation.x=-PI/2;f.position.z=-2.6;f.receiveShadow=true;st.add(f);for(const k of[-1,1])box(.03,.4,10,mat(s.wall,'bg'),k*.86,-.21,-2.6)}
else if(blk){for(let i=0;i<5;i++)for(let j=0;j<24;j++){const b=box(.33,.3,.33,mat((i+j)%2?s.floor:'#ffc9df','bg'),(i-2)*.34,-.15,2-j*.34)}}
else if(low){const g=new T.PlaneGeometry(1.7,10,4,20).toNonIndexed();const col=[];for(let i=0;i<g.attributes.position.count/3;i++){const c=new T.Color(s.floor).offsetHSL(0,0,(rnd()-.5)*.09);for(let j=0;j<3;j++)col.push(c.r,c.g,c.b)}g.setAttribute('color',new T.Float32BufferAttribute(col,3));const m=mat('#fff');m.vertexColors=true;const f=new T.Mesh(g,m);f.rotation.x=-PI/2;f.position.z=-2.6;f.receiveShadow=true;st.add(f);for(const k of[-1,1])box(.05,.4,10,mat(s.wall),k*.86,-.21,-2.6)}
else{box(1.7,.4,10,fmat,0,-.2,-2.6);for(let j=0;j<6;j++){const t=new T.Mesh(star(.2,.001),mat('#ffb3d1'));t.rotation.x=-PI/2;t.position.set(j%2?.45:-.45,.004,1-j*1.1);t.receiveShadow=true;st.add(t)}}
for(const k of[-1,1])for(let j=0;j<18;j++){add(blk?new T.BoxGeometry(.09,.07,.09):sph(.04,0),glow(s.light,doll||pas?1.7:1),V(k*.8,.035,1.8-j*.42),st,.008).castShadow=false}
box(30,.1,30,mat(new T.Color(s.bg).multiplyScalar(pas?1:.7),'bg'),0,-.6,-5,0);
// curtain
if(blk){for(let i=0;i<26;i++)for(let j=0;j<11;j++)box(.5,.5,.3+rnd()*.12,mat(new T.Color(s.wall).offsetHSL(0,0,(rnd()-.5)*.08)),(i-12.5)*.5,-.3+j*.5,-6.4,0)}
else{const g=new T.PlaneGeometry(16,8,q(500,44),q(4,6)).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,low?Math.sin(x*4.1+y*2.3)*.25+Math.cos(y*3.7+x)*.2:Math.sin(x*7)*.16+Math.sin(x*2.3)*.12)}g.computeVertexNormals();const c=new T.Mesh(g,mat(s.wall,'bg'));c.position.set(0,2.6,-6.6);c.receiveShadow=true;st.add(c)}
// arch
if(blk){const am=mat(s.dress2);for(let i=0;i<11;i++)for(const k of[-1,1]){box(.24,.24,.3,am,k*1.5,.12+i*.27,-3.6);add(new T.BoxGeometry(.1,.1,.06),glow(s.light,1.1),V(k*1.5,.12+i*.27,-3.43),st,0)}for(let i=-5;i<=5;i++){box(.24,.24,.3,am,i*.27,2.98,-3.6);add(new T.BoxGeometry(.1,.1,.06),glow(s.light,1.1),V(i*.27,2.98,-3.43),st,0)}}
else for(const[r,m]of[[1.55,M.gold],[1.8,mat(s.dress2)]]){const a=add(new T.TorusGeometry(r,.075,q(16,5),q(100,20),PI*1.24),m,V(0,1.25,-3.6-(r-1.5)),st,.014);a.rotation.z=-PI*.12;if(r<1.7)for(let i=0;i<27;i++){const t=-PI*.12+PI*1.24*i/26;add(sph(.045,0),glow(s.light,doll||pas?1.8:1),V(Math.cos(t)*r,1.25+Math.sin(t)*r,-3.52),st,.007).castShadow=false}}
// crowd
for(const k of[-1,1])for(let row=0;row<3;row++)for(let i=0;i<9;i++){const x=k*(1.25+row*.5+rnd()*.1),z=.9-i*.62-row*.2,y=.12+row*.16+rnd()*.08,m=mat(s.crowd[(rnd()*s.crowd.length)|0],'bg');
 if(blk){box(.36,.7,.26,m,x,y-.25,z);box(.26,.26,.26,mat(['#f2b58c','#a86b45','#f7cfa8'][(rnd()*3)|0]),x,y+.25,z);box(.29,.1,.29,mat(['#3a2418','#d9a441','#222'][(rnd()*3)|0]),x,y+.4,z)}
 else{const b=add(sph(.2),m,V(x,y-.2,z),st,.01);b.scale.y=1.9;add(sph(.135),m,V(x,y+.28,z),st,.01)}
 if(rnd()<.6)for(const e of[-1,1]){if(blk)box(.09,.4,.09,m,x+e*.22,y+.3,z);else add(cap(V(x+e*.16,y+.02,z),V(x+e*.2-k*.04,y+.52,z+.03),.045,.04),m,null,st,.01)}}
// spot cones
for(const[x,r]of[[-2.6,.5],[2.6,-.5],[-1.1,.2],[1.1,-.2]]){if(blk||low)break;const g=new T.ConeGeometry(.75,5.5,toon?40:64,1,true);g.translate(0,-2.75,0);const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:pas?T.NormalBlending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(pas?'#ffffff':toon?'#6f9bff':'#ffb0e0')}},vertexShader:'varying float y;void main(){y=-position.y/5.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 c;varying float y;void main(){gl_FragColor=vec4(c,${toon?'.16':'.09*(1.-y)'});}`});const o=new T.Mesh(g,m);o.position.set(x,4.6,-4.4);o.rotation.z=r;st.add(o)}
// confetti
const cf=[s.dress,s.gold,s.trim,s.dress2,pas?'#bfe6ff':'#5fd3ff'];for(let i=0;i<110;i++){const x=(rnd()-.5)*4.4,y=rnd()*3,z=-3+rnd()*3.6;if(Math.abs(x)<.68&&z>-.9)continue;const g=pas||toon&&i%3==0?star(.035,.006):blk?new T.BoxGeometry(.045,.045,.045):low?new T.TetrahedronGeometry(.035):new T.PlaneGeometry(.04,.026);const m=add(g,pas?glow(cf[i%5],1.15):mat(cf[i%5]),V(x,y,z),st,0);m.castShadow=false;m.rotation.set(pas?0:rnd()*6,pas?0:rnd()*6,rnd()*6)}
// lights
const hemi=(a,b,i)=>sc.add(new T.HemisphereLight(a,b,i));
const dl=(c,i,x,y,z,sh)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);if(sh){l.castShadow=true;l.shadow.mapSize.set(4096,4096);Object.assign(l.shadow.camera,{left:-3.5,right:3.5,top:4,bottom:-3,near:.1,far:16});l.shadow.radius=toon?1:pas?9:5;l.shadow.bias=-.0004;l.shadow.normalBias=toon?.03:.015}sc.add(l)};
ren.toneMapping=toon||blk||low?T.NoToneMapping:T.NeutralToneMapping;ren.toneMappingExposure=.95;
if(toon){hemi('#fff','#ffd9ec',1.2);dl('#fff',2.2,1.6,3.6,4,1)}
else if(doll){const pm=new T.PMREMGenerator(ren);sc.environment=pm.fromScene(new RoomEnvironment(),.03).texture;sc.environmentIntensity=.32;hemi('#ffe6f4','#c060a0',.35);dl('#fff3e2',1.9,1.8,4,4,1);dl('#ff8ad0',2,-3,2,-3);dl('#9ab0ff',1.6,3,2.4,-3)}
else if(pas){ren.toneMapping=T.NoToneMapping;hemi('#fff','#ffc8ea',1.15);dl('#fff4ec',1.35,1.4,4,4,1);dl('#c9b8ff',.8,-3,2,-2)}
else if(low){hemi('#fff1dc','#c98a7c',1.35);dl('#fff0d4',2.6,2.4,3.6,3.2,1);dl('#ff9ab8',.8,-3,1,1)}
else{hemi('#fff','#8fb4d8',1.6);dl('#fff6e4',2.3,2,4,3.6,1)}
if(!toon)dl('#fff4ee',doll?1.1:blk?.5:.8,-1.2,.9,5);const cam=new T.PerspectiveCamera(27,W/H,.1,60);cam.position.set(.28,1.2,4.6);cam.lookAt(0,.95,0);
const rt=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4});const co=new EffectComposer(ren,rt);co.addPass(new RenderPass(sc,cam));if(s.bloom[0])co.addPass(new UnrealBloomPass(new T.Vector2(W/2,H/2),...s.bloom));co.addPass(new OutputPass());co.render();
return ren.domElement.toDataURL('image/png')}
window.run=run;
