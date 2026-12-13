// JAMBOX characters: toy-like 3D figures made of rounded shapes (three.js, the copy GRIDLOCK already has).
// buildChar(cfg) gives a figure standing on y=0, about 2.5 tall, facing +z. cfg.kind null = the plain human symbol.
import * as THREE from '../gridlock/vendor/three.min.js';
export {THREE};

const geoCache=new Map();
const G=(key,make)=>{if(!geoCache.has(key))geoCache.set(key,make());return geoCache.get(key)};
const sphere=r=>G('s'+r,()=>new THREE.SphereGeometry(r,32,20));
const capsule=(r,l)=>G('c'+r+':'+l,()=>new THREE.CapsuleGeometry(r,l,8,20));
const cone=(r,h,n=24)=>G('k'+r+':'+h+':'+n,()=>new THREE.ConeGeometry(r,h,n));
const cyl=(a,b,h,n=28)=>G('y'+a+':'+b+':'+h+':'+n,()=>new THREE.CylinderGeometry(a,b,h,n));
const torus=(r,t,arc=Math.PI*2)=>G('t'+r+':'+t+':'+arc,()=>new THREE.TorusGeometry(r,t,12,36,arc));
const box=(x,y,z)=>G('b'+x+':'+y+':'+z,()=>new THREE.BoxGeometry(x,y,z));
function star(){return G('star',()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.06:.15;
  i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}s.closePath();
  return new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2})})}

const mats=new Map();
function M(col,o={}){const k=col+JSON.stringify(o);if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial({color:col,roughness:.5,metalness:0,...o}));return mats.get(k)}
function part(g,m,x=0,y=0,z=0,parent){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;if(parent)parent.add(o);return o}

// head size and height for each kind
const HEAD={person:[.5,1.95],cat:[.5,1.93],fox:[.5,1.93],bear:[.52,1.93],bunny:[.48,1.92],owl:[.56,1.9],robot:[.45,1.97],alien:[.56,2.0],monster:[.55,1.93],none:[.48,1.95]};
const lighten=(hex,k)=>{const c=new THREE.Color(hex);c.lerp(new THREE.Color('#ffffff'),k);return'#'+c.getHexString()};
const darken=(hex,k)=>{const c=new THREE.Color(hex);c.lerp(new THREE.Color('#000000'),k);return'#'+c.getHexString()};

export function buildChar(cfg){
  const kind=cfg&&cfg.kind||'none',g=new THREE.Group(),[hr,hy]=HEAD[kind]||HEAD.none;
  const plain=kind==='none',fur=plain?'#9aa0b4':cfg.body||'#888888';
  const skin=kind==='person'?cfg.skin:fur,shirt=plain?'#9aa0b4':cfg.shirt||'#4cc9f0',pants=plain?'#8a90a4':(kind==='robot'?darken(fur,.35):'#2b2d42');
  const outfit=plain?'tee':cfg.outfit||'tee',metal=kind==='robot'?{metalness:.55,roughness:.3}:{};
  // legs and shoes
  for(const s of[-1,1]){part(capsule(.17,.34),M(kind==='person'||plain?pants:fur,metal),s*.2,.42,0,g);
    part(sphere(.2),M(plain?'#8a90a4':kind==='person'?'#f7f7f7':darken(fur,.15),metal),s*.2,.13,.06,g).scale.set(1,.6,1.35)}
  // body: the outfit
  const torso=part(capsule(.42,.42),outfit==='sparkle'?M(shirt,{metalness:.75,roughness:.22,emissive:new THREE.Color(shirt).multiplyScalar(.12)}):M(shirt),0,1.08,0,g);
  torso.scale.set(1,1,.82);
  if(outfit==='hoodie'){part(torus(.3,.1),M(darken(shirt,.12)),0,1.5,-.12,g).rotation.x=Math.PI/2.4;
    part(box(.46,.2,.06),M(darken(shirt,.12)),0,.92,.33,g);for(const s of[-1,1])part(cyl(.012,.012,.22),M('#ffffff'),s*.08,1.38,.36,g)}
  if(outfit==='jacket'){part(box(.26,.62,.05),M('#f7f7f7'),0,1.12,.33,g);
    for(const s of[-1,1]){const c=part(box(.14,.26,.05),M(darken(shirt,.2)),s*.18,1.36,.31,g);c.rotation.z=s*.5}
    part(cyl(.012,.012,.6),M('#cfcfcf',{metalness:.8,roughness:.2}),0,1.1,.36,g)}
  if(outfit==='sparkle')for(let i=0;i<26;i++){const a=i*2.4,y=.75+((i*37)%70)/100;
    part(G('ico',()=>new THREE.IcosahedronGeometry(.035,0)),M('#ffffff',{metalness:1,roughness:.05,emissive:new THREE.Color('#ffffff').multiplyScalar(.5)}),
      Math.sin(a)*.4,y,Math.cos(a)*.34,g)}
  // arms (sleeves) and hands
  for(const s of[-1,1]){const arm=new THREE.Group();arm.position.set(s*.47,1.38,0);g.add(arm);arm.name=s<0?'armL':'armR';
    const sl=part(capsule(.12,.42),outfit==='sparkle'?M(shirt,{metalness:.75,roughness:.22}):M(outfit==='jacket'?darken(shirt,.05):shirt),0,-.3,0,arm);
    part(sphere(.13),M(kind==='person'?skin:kind==='robot'?'#c9d1dc':fur,metal),0,-.6,0,arm);arm.rotation.z=s*.28;sl.castShadow=true}
  // head
  const head=new THREE.Group();head.position.y=hy;head.name='head';g.add(head);
  if(kind==='robot'){part(box(.92,.78,.78),M(fur,metal),0,0,0,head);part(box(.72,.48,.05),M('#10131c',{roughness:.2}),0,0,.39,head);
    for(const s of[-1,1])part(capsule(.06,.08),M('#4cf0ff',{emissive:new THREE.Color('#4cf0ff')}),s*.17,.04,.42,head).rotation.z=Math.PI/2;
    part(torus(.09,.02,Math.PI),M('#4cf0ff',{emissive:new THREE.Color('#4cf0ff')}),0,-.1,.42,head).rotation.z=Math.PI;
    part(cyl(.025,.025,.28),M('#c9d1dc',{metalness:.8,roughness:.2}),0,.52,0,head);
    part(sphere(.07),M('#ff5d8f',{emissive:new THREE.Color('#ff5d8f')}),0,.68,0,head);
    for(const s of[-1,1])part(cyl(.1,.1,.08),M(darken(fur,.2),metal),s*.5,0,0,head).rotation.z=Math.PI/2}
  else{const h=part(sphere(hr),M(skin),0,0,0,head);if(kind==='alien')h.scale.set(1.12,1,1);if(kind==='owl')h.scale.set(1,.95,.95)}
  const face=(eyeY=.06,eyeX=.17,eyeR=.075)=>{if(plain)return;for(const s of[-1,1]){part(sphere(eyeR),M('#14101c',{roughness:.2}),s*eyeX,eyeY,hr*.9,head);
      part(sphere(eyeR*.35),M('#ffffff'),s*eyeX+.025,eyeY+.03,hr*.9+eyeR*.8,head);
      part(sphere(.08),M('#ff8fab',{transparent:true,opacity:.55}),s*.3,-.08,hr*.78,head).scale.set(1,.6,.4)}
    const m=part(torus(.1,.022,Math.PI),M('#14101c'),0,-.1,hr*.93,head);m.rotation.z=Math.PI};
  if(kind==='person'){face();const hc=fur,st=cfg.hair||'short';
    if(st!=='none'){const cap=part(G('hair',()=>new THREE.SphereGeometry(hr*1.06,32,16,0,Math.PI*2,0,Math.PI*.55)),M(hc),0,.02,-.02,head);cap.rotation.x=-.25}
    if(st==='long'){part(capsule(.32,.5),M(hc),0,-.42,-.22,head).scale.set(1.3,1,.6)}
    if(st==='curly')for(let i=0;i<14;i++){const a=i/14*Math.PI*2;part(sphere(.14),M(hc),Math.cos(a)*hr*.95,.22+Math.sin(i*1.7)*.12,Math.sin(a)*hr*.8-.08,head)}
    if(st==='bun')part(sphere(.2),M(hc),0,hr+.08,-.12,head);
    for(const s of[-1,1])part(sphere(.09),M(skin),s*hr*.98,0,0,head)}
  if(kind==='cat'||kind==='fox'){face();const big=kind==='fox';
    for(const s of[-1,1]){const e=part(cone(big?.2:.17,big?.42:.32,4),M(fur),s*.3,hr*.78,0,head);e.rotation.z=-s*.35;e.rotation.y=Math.PI/4;
      const ei=part(cone(big?.11:.09,big?.26:.2,4),M(big?'#2b2d42':'#ff9eb5'),s*.3,hr*.76,.05,head);ei.rotation.z=-s*.35;ei.rotation.y=Math.PI/4}
    if(big){const sn=part(cone(.2,.42,24),M('#fff4e6'),0,-.12,hr*.9,head);sn.rotation.x=Math.PI/2;part(sphere(.06),M('#14101c'),0,-.12,hr*.9+.22,head);
      part(sphere(.3),M('#fff4e6'),0,1.2,.2,g).scale.set(1,1.2,.6)}
    else{part(sphere(.05),M('#ff8fab'),0,-.04,hr*.98,head);for(const s of[-1,1])for(const t of[-.04,.04]){const w=part(cyl(.006,.006,.34,4),M('#ffffff'),s*.3,-.06+t,hr*.85,head);w.rotation.z=Math.PI/2+s*t*3}}
    const tail=new THREE.Mesh(G('tail'+big,()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0,.8,-.3),new THREE.Vector3(0,.7,-.7),
      new THREE.Vector3(.15,1.1,-.85),new THREE.Vector3(.1,1.45,-.75)]),24,big?.13:.07,12)),M(fur));g.add(tail);
    if(big)part(sphere(.13),M('#fff4e6'),.1,1.47,-.74,g)}
  if(kind==='bear'){face();for(const s of[-1,1]){part(sphere(.16),M(fur),s*.36,hr*.78,0,head);part(sphere(.09),M(lighten(fur,.4)),s*.36,hr*.78,.08,head)}
    part(sphere(.2),M(lighten(fur,.45)),0,-.12,hr*.8,head).scale.set(1.2,.8,.7);part(sphere(.06),M('#14101c'),0,-.06,hr*.98,head)}
  if(kind==='bunny'){face();for(const s of[-1,1]){const e=part(capsule(.1,.5),M(fur),s*.17,hr+.3,0,head);e.rotation.z=-s*.15;
      const i=part(capsule(.05,.4),M('#ffb3c7'),s*.17,hr+.3,.06,head);i.rotation.z=-s*.15}
    part(sphere(.05),M('#ff8fab'),0,-.05,hr*.98,head);part(box(.09,.08,.02),M('#ffffff'),0,-.2,hr*.95,head);
    part(sphere(.16),M('#ffffff'),0,.72,-.38,g)}
  if(kind==='owl'){for(const s of[-1,1]){part(cyl(.19,.19,.04),M('#ffffff'),s*.2,.08,hr*.88,head).rotation.x=Math.PI/2;
      part(torus(.19,.035),M('#ffd166'),s*.2,.08,hr*.9,head);part(sphere(.09),M('#14101c',{roughness:.2}),s*.2,.08,hr*.92,head);
      part(sphere(.03),M('#ffffff'),s*.2+.03,.11,hr*.92+.08,head);const t=part(cone(.1,.26,12),M(fur),s*.32,hr*.85,0,head);t.rotation.z=-s*.5}
    const b=part(cone(.07,.18,12),M('#ffa62b'),0,-.1,hr*.95,head);b.rotation.x=Math.PI;part(sphere(.32),M(lighten(fur,.45)),0,1.1,.22,g).scale.set(1,1.25,.5)}
  if(kind==='alien'){for(const s of[-1,1]){const e=part(sphere(.13),M('#0b0b12',{roughness:.1}),s*.2,.05,hr*.85,head);e.scale.set(1,1.5,.5);e.rotation.z=s*.4;
      part(cyl(.015,.015,.4),M(fur),s*.18,hr+.15,0,head).rotation.z=-s*.3;part(sphere(.07),M('#ffd166',{emissive:new THREE.Color('#ffd166').multiplyScalar(.6)}),s*.24,hr+.34,0,head)}
    const m=part(torus(.07,.02,Math.PI),M('#14101c'),0,-.2,hr*.92,head);m.rotation.z=Math.PI}
  if(kind==='monster'){part(sphere(.2),M('#ffffff'),0,.1,hr*.82,head);part(sphere(.1),M('#14101c',{roughness:.2}),0,.1,hr*.82+.12,head);
    part(sphere(.035),M('#ffffff'),.04,.14,hr*.82+.2,head);
    for(const s of[-1,1]){const h=part(cone(.09,.32,16),M('#fff1d0'),s*.3,hr*.85,0,head);h.rotation.z=-s*.4;
      const t=part(cone(.04,.1,8),M('#ffffff'),s*.08,-.2,hr*.9,head);t.rotation.x=Math.PI}
    part(box(.32,.04,.02),M('#14101c'),0,-.16,hr*.95,head);
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2;part(sphere(.1),M(fur),Math.cos(a)*hr*.9,hr*.45+Math.sin(i)*.05,Math.sin(a)*hr*.6-.1,head)}}
  // hat
  const top=kind==='robot'?.39:hr,hat=plain?'none':cfg.hat||'none';
  if(hat==='cap'){part(G('capd',()=>new THREE.SphereGeometry(.52,32,16,0,Math.PI*2,0,Math.PI/2)),M('#ef476f'),0,top*.55,0,head).scale.set(hr/.5,.85,hr/.5);
    part(cyl(.3,.3,.04),M('#d63a5f'),0,top*.6,hr*.75,head).scale.set(1,1,.7);part(sphere(.05),M('#ef476f'),0,top*.55+.45,0,head)}
  if(hat==='beanie'){part(G('bean',()=>new THREE.SphereGeometry(.55,32,16,0,Math.PI*2,0,Math.PI/2)),M('#4cc9f0',{roughness:.9}),0,top*.45,0,head).scale.set(hr/.5,1,hr/.5);
    part(torus(.5,.08),M('#3aa8cc',{roughness:.9}),0,top*.47,0,head).rotation.x=Math.PI/2;part(sphere(.13),M('#ffffff',{roughness:1}),0,top*.45+.58,0,head)}
  if(hat==='party'){const c=part(cone(.22,.55,24),M('#ffd166'),0.08,top+.22,0,head);c.rotation.z=-.15;part(sphere(.08),M('#ff5d8f'),.12,top+.5,0,head);
    part(torus(.2,.03),M('#ff5d8f'),.05,top+.06,0,head).rotation.x=Math.PI/2}
  if(hat==='phones'){part(torus(hr*1.08,.05,Math.PI),M('#22202e'),0,0,0,head);for(const s of[-1,1])part(cyl(.16,.16,.14),M('#ff5d8f'),s*hr*1.05,0,0,head).rotation.z=Math.PI/2}
  if(hat==='cowboy'){part(cyl(.75,.75,.05),M('#8b5a2b'),0,top*.62,0,head).scale.set(hr/.5,1,hr/.5);part(cyl(.34,.4,.4),M('#8b5a2b'),0,top*.62+.22,0,head);
    part(cyl(.405,.405,.07),M('#3d2614'),0,top*.62+.07,0,head)}
  if(hat==='crown'){const gold=M('#ffd166',{metalness:.9,roughness:.2});part(G('crownR',()=>new THREE.CylinderGeometry(.32,.3,.18,28,1,true)),gold,0,top+.02,0,head);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;part(cone(.07,.18,12),gold,Math.cos(a)*.3,top+.19,Math.sin(a)*.3,head);
      part(sphere(.035),M(['#ef476f','#4cc9f0','#06d6a0'][i%3],{metalness:.3,roughness:.1}),Math.cos(a)*.315,top+.02,Math.sin(a)*.315,head)}}
  // glasses
  const gl=plain?'none':cfg.glasses||'none',gy=kind==='owl'?.08:.06,gz=(kind==='robot'?.42:hr*.93)+.04;
  if(gl==='round'){for(const s of[-1,1])part(torus(.12,.018),M('#14101c'),s*.18,gy,gz,head);part(box(.12,.02,.02),M('#14101c'),0,gy+.02,gz,head)}
  if(gl==='sun'){for(const s of[-1,1]){const l=part(cyl(.13,.13,.03),M('#101018',{metalness:.6,roughness:.1}),s*.18,gy,gz,head);l.rotation.x=Math.PI/2;l.scale.set(1.15,1,.9)}
    part(box(.5,.03,.03),M('#101018'),0,gy+.08,gz,head)}
  if(gl==='star')for(const s of[-1,1])part(star(),M('#ff5d8f',{metalness:.3,roughness:.3}),s*.18,gy,gz-.01,head);
  g.userData={head,armL:g.getObjectByName('armL'),armR:g.getObjectByName('armR')};
  return g}

export function dispose(o){o.traverse(x=>{/* geometries and materials are shared and cached: nothing to free */})}

export function lights(scene){scene.add(new THREE.HemisphereLight(0xffffff,0x5a3d6e,1.6));
  const d=new THREE.DirectionalLight(0xffffff,2.2);d.position.set(2.5,5,4);scene.add(d);
  const r=new THREE.DirectionalLight(0x88ccff,1.1);r.position.set(-3,2,-3);scene.add(r);return d}

// little pictures for lists: the head and shoulders, cached by look
const pics=new Map();let snapR=null,snapS=null,snapC=null;
export function picture(cfg,size=128){const k=JSON.stringify(cfg)+size;if(pics.has(k))return pics.get(k);
  if(!snapR){snapR=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});snapS=new THREE.Scene();lights(snapS);
    snapC=new THREE.PerspectiveCamera(30,1,.1,50)}
  snapR.setSize(size,size,false);const c=buildChar(cfg);snapS.add(c);c.rotation.y=-.35;
  snapC.position.set(0,1.85,4.6);snapC.lookAt(0,1.62,0);snapR.render(snapS,snapC);const url=snapR.domElement.toDataURL('image/png');snapS.remove(c);
  pics.set(k,url);return url}

// the turning preview in the character maker
export function preview(canvas){
  const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});const s=new THREE.Scene();lights(s);
  const cam=new THREE.PerspectiveCamera(32,1,.1,50);cam.position.set(0,1.45,6.4);cam.lookAt(0,1.25,0);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(1.3,48),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.12}));floor.rotation.x=-Math.PI/2;s.add(floor);
  let fig=null,spin=-.4,drag=null,raf=0,t0=performance.now();
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,s:spin};canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(drag)spin=drag.s+(e.clientX-drag.x)*.012});
  for(const ev of['pointerup','pointercancel'])canvas.addEventListener(ev,()=>drag=null);
  function size(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;r.setPixelRatio(Math.min(2,devicePixelRatio||1));r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
  function loop(){raf=requestAnimationFrame(loop);if(!canvas.isConnected||!canvas.offsetParent)return;size();const t=(performance.now()-t0)/1000;
    if(fig){if(!drag)spin+=.004;fig.rotation.y=spin;fig.position.y=Math.abs(Math.sin(t*2.2))*.05;const{head,armL,armR}=fig.userData;
      head.rotation.z=Math.sin(t*2.2)*.06;armL.rotation.x=Math.sin(t*2.2)*.25;armR.rotation.x=-Math.sin(t*2.2)*.25}
    r.render(s,cam)}
  loop();
  return{set(cfg){if(fig)s.remove(fig);fig=buildChar(cfg);s.add(fig)},stop(){cancelAnimationFrame(raf)}}}

/* ---------- the stage: the band's characters at their instruments, bouncing on the beat ---------- */
const HELD={guitar:1,bass:1,strings:1,brass:1,kalimba:1};
function keyboard(col,synth){const g=new THREE.Group(),dark=M('#1c1a26',{roughness:.4});
  part(box(1.5,.1,.5),M(synth?col:'#22202e',{roughness:.35}),0,.98,.55,g);
  for(let i=0;i<14;i++)part(box(.095,.03,.3),M('#f7f7f7'),-.66+i*.102,1.045,.62,g);
  for(const i of[0,1,3,4,5,7,8,10,11,12])part(box(.06,.04,.17),dark,-.61+i*.102,1.07,.55,g);
  if(synth)for(let i=0;i<5;i++)part(cyl(.035,.035,.04,12),M('#ffffff'),-.55+i*.12,1.05,.41,g);
  for(const s of[-1,1]){const l=part(box(.05,.95,.05),dark,s*.4,.5,.55,g);l.rotation.z=s*.45;const m=part(box(.05,.95,.05),dark,s*.4,.5,.55,g);m.rotation.z=-s*.45}
  return g}
function guitar(col,big){const g=new THREE.Group(),k=big?1.15:1,m=M(col,{roughness:.3,metalness:.1});
  part(sphere(.2*k),m,0,0,0,g).scale.set(1,1,.35);part(sphere(.15*k),m,0,.2*k,0,g).scale.set(1,1,.35);
  part(cyl(.05,.05,.02,16),M('#14101c'),0,.06,.07,g).rotation.x=Math.PI/2;part(box(.07,.75*k,.04),M('#5a3b22'),0,.6*k,0,g);
  part(box(.11,.14,.05),M('#2b1d14'),0,1.02*k,0,g);g.rotation.z=.95;g.position.set(.05,1.02,.42);return g}
function violin(col){const g=guitar(col,false);g.scale.setScalar(.62);g.rotation.set(-.3,0,-1.25);g.position.set(-.35,1.5,.32);return g}
function trumpet(col){const g=new THREE.Group(),gold=M('#ffd166',{metalness:.85,roughness:.2});
  const t=part(cyl(.035,.035,.6,12),gold,0,0,.3,g);t.rotation.x=Math.PI/2;const b=part(cone(.13,.22,24,true),gold,0,0,.66,g);b.rotation.x=-Math.PI/2;
  for(let i=0;i<3;i++)part(cyl(.025,.025,.12,8),gold,-.03+i*.035,.07,.25,g);g.position.set(0,1.82,.35);return g}
function mic(col){const g=new THREE.Group(),dark=M('#1c1a26',{metalness:.6,roughness:.3});
  part(cyl(.18,.22,.04,24),dark,0,.02,.62,g);part(cyl(.02,.02,1.4,10),dark,0,.72,.62,g);     // the mic sits at chin height so the singer's face shows
  part(cyl(.035,.03,.22,12),dark,0,1.44,.55,g).rotation.x=.9;part(sphere(.07),M('#c9d1dc',{metalness:.8,roughness:.35}),0,1.53,.47,g);
  part(torus(.075,.012),M(col,{emissive:new THREE.Color(col).multiplyScalar(.6)}),0,1.5,.5,g).rotation.x=-.65;return g}
function drums(col){const g=new THREE.Group(),shell=M(col,{roughness:.25,metalness:.15}),head=M('#f4f1ea',{roughness:.6}),chrome=M('#c9d1dc',{metalness:.9,roughness:.2});
  const kick=part(cyl(.38,.38,.32,28),shell,0,.4,.85,g);kick.rotation.x=Math.PI/2;part(cyl(.33,.33,.01,28),head,0,.4,1.02,g).rotation.x=Math.PI/2;
  for(const[x,y,z,r]of[[-.48,.82,.62,.2],[.42,.95,.55,.17],[.12,1.02,.6,.15]]){part(cyl(r,r,.16,24),shell,x,y,z,g);part(cyl(r*.98,r*.98,.01,24),head,x,y+.085,z,g);
    part(cyl(.015,.015,y,8),chrome,x,y/2,z,g)}
  for(const[x,y]of[[.78,1.38],[-.82,1.25]]){part(cyl(.015,.015,y,8),chrome,x,y/2,.4,g);const c=part(cyl(.28,.02,.02,28),M('#e8c35a',{metalness:.9,roughness:.25}),x,y,.4,g);c.rotation.x=.15}
  part(cyl(.2,.2,.08,16),M('#22202e'),0,.55,-.1,g);part(cyl(.03,.03,.5,8),chrome,0,.27,-.1,g);return g}
function bars(col,metal){const g=new THREE.Group(),wood=M('#6b4423',{roughness:.6});
  for(let i=0;i<8;i++)part(box(.14,.04,.5-i*.035),metal?M('#dfe6ee',{metalness:.85,roughness:.25}):M('#b5743a',{roughness:.5}),-.6+i*.17,.98,.6,g);
  for(const z of[.42,.78])part(box(1.45,.05,.04),M(col),0,.94,z,g);for(const x of[-.65,.65])for(const z of[.42,.78])part(cyl(.025,.025,.94,8),wood,x,.47,z,g);return g}
function pan(col){const g=new THREE.Group(),chrome=M('#dfe6ee',{metalness:.9,roughness:.2});
  part(cyl(.42,.4,.22,32),chrome,0,.98,.62,g);part(cyl(.38,.38,.01,32),M('#c4ccd6',{metalness:.7,roughness:.35}),0,1.06,.62,g);
  part(torus(.41,.02),M(col),0,1.09,.62,g).rotation.x=Math.PI/2;for(const s of[-1,1])part(cyl(.02,.02,.95,8),M('#1c1a26'),s*.3,.48,.62,g);return g}
function kalimba(col){const g=new THREE.Group();part(box(.36,.06,.26),M('#a0673a',{roughness:.5}),0,0,0,g);
  for(let i=0;i<7;i++)part(box(.025,.01,.16-Math.abs(i-3)*.02),M('#e6e6e6',{metalness:.9,roughness:.2}),-.12+i*.04,.04,.02,g);
  part(torus(.04,.008),M(col),0,.035,-.07,g).rotation.x=Math.PI/2;g.position.set(0,1.0,.42);g.rotation.x=.5;return g}
export function propFor(inst,col){switch(inst){
  case'keys':return keyboard(col,false);case'synth':return keyboard(col,true);case'drums':return drums(col);
  case'vocals':case'choir':return mic(col);case'guitar':return guitar(col,false);case'bass':return guitar(col,true);
  case'strings':return violin(col);case'brass':return trumpet(col);case'marimba':return bars(col,false);case'bells':return bars(col,true);
  case'steeldrum':return pan(col);case'kalimba':return kalimba(col);default:return keyboard(col,false)}}
function label(text,col){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
  x.font='bold 30px system-ui,sans-serif';const w=Math.min(240,x.measureText(text).width+28);x.fillStyle='rgba(13,10,28,.75)';
  x.beginPath();x.roundRect?x.roundRect(128-w/2,10,w,44,22):x.rect(128-w/2,10,w,44);x.fill();x.fillStyle=col;x.textAlign='center';x.textBaseline='middle';x.fillText(text,128,33);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthWrite:false}));sp.scale.set(1.4,.35,1);return sp}
function sign(text){const c=document.createElement('canvas');c.width=1024;c.height=160;const x=c.getContext('2d');
  x.font='900 104px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#ff5d8f';x.shadowBlur=30;x.fillStyle='#ffe3ee';
  x.fillText(text.toUpperCase().slice(0,22),512,84);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(9,1.4),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));return m}

// opt.size [w,h]: a fixed size (for videos); opt.manual: no loop of its own, call frame() to draw; opt.mv: music-video scenes
export function stage(canvas,getBeat,opt={}){
  const r=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:!!opt.manual});r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  const s=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,2,.1,80);
  const hemi=new THREE.HemisphereLight(0xffffff,0x5a3d6e,1.1);s.add(hemi);const key=new THREE.DirectionalLight(0xffffff,1.7);key.position.set(3,7,6);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-9,right:9,top:6,bottom:-4});s.add(key);
  const rim=new THREE.DirectionalLight(0x88ccff,.6);rim.position.set(-2,4,-5);s.add(rim);
  const floorM=new THREE.MeshStandardMaterial({color:0x1b1530,roughness:.8,metalness:0});const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,30),floorM);
  floor.rotation.x=-Math.PI/2;floor.position.y=-.32;floor.receiveShadow=true;s.add(floor);
  const deckM=new THREE.MeshStandardMaterial({color:0x2a2148,roughness:.45,metalness:.1});const deck=new THREE.Mesh(new THREE.BoxGeometry(20,.3,7.5),deckM);
  deck.position.set(0,-.15,-.6);deck.receiveShadow=true;s.add(deck);
  const edge=new THREE.Mesh(new THREE.BoxGeometry(20,.05,.06),new THREE.MeshBasicMaterial({color:0xff5d8f}));edge.position.set(0,-.02,3.16);s.add(edge);
  const wallM=new THREE.MeshStandardMaterial({color:0x17122b,roughness:.9});const wall=new THREE.Mesh(new THREE.PlaneGeometry(40,14),wallM);wall.position.set(0,5,-4.4);s.add(wall);
  let signM=null,slots=[],key0='',lightTheme=false,t0=performance.now(),raf=0,frameN=0;
  function clear(){for(const x of slots){s.remove(x.root)}slots=[]}
  function set(list,o={}){const k=JSON.stringify([list,o.sign,o.names]);if(k===key0)return;key0=k;clear();
    if(signM)s.remove(signM);signM=sign(o.sign||'JAMBOX');signM.position.set(0,4.15,-4.35);s.add(signM);
    // the singer stands in front in the middle; everyone else in a curve behind
    const front=list.filter(x=>x.inst==='vocals'),back=list.filter(x=>x.inst&&x.inst!=='vocals'),side=list.filter(x=>!x.inst);
    const mi=back.findIndex(x=>x.me);if(mi>=0){const me=back.splice(mi,1)[0];back.splice(Math.floor(back.length/2),0,me)}   // you in the middle
    // with a singer in front, leave the middle of the back row free so nobody hides behind them
    const m=back.length+(front.length&&back.length%2?1:0),place=[];back.forEach((x,i)=>{const u=m<2?0:i/(m-1)-.5;place.push([x,u*Math.min(10.5,3.3*(m-1)),-1.2+Math.abs(u)*.9,-u*.45])});
    front.forEach((x,i)=>place.push([x,(i-(front.length-1)/2)*2,1.15,0]));
    side.forEach((x,i)=>place.push([x,(i%2?1:-1)*(5.6+Math.floor(i/2)*1.3),1.9,(i%2?-1:1)*.5]));
    for(const[x,px,pz,ry]of place){const root=new THREE.Group();root.position.set(px,0,pz);root.rotation.y=ry;s.add(root);
      const col=x.col||'#ffffff',glow=new THREE.Mesh(new THREE.CircleGeometry(.75,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.18,depthWrite:false}));
      glow.rotation.x=-Math.PI/2;glow.position.y=.01;root.add(glow);
      let fig=null,prop=null;if(!x.empty){fig=buildChar(x.cfg);fig.traverse(m=>{if(m.isMesh)m.castShadow=true});root.add(fig)}
      if(x.inst){prop=propFor(x.inst,col);prop.traverse(m=>{if(m.isMesh)m.castShadow=true});(HELD[x.inst]&&fig?fig:root).add(prop);
        if(HELD[x.inst]&&!fig){prop.rotation.set(-.15,0,.12);prop.position.set(0,x.inst==='brass'||x.inst==='kalimba'?.55:.45,.2);     // waiting on a stand
          const st=M('#1c1a26',{metalness:.5,roughness:.4});for(const a of[-1,1]){const l=part(cyl(.02,.02,.6,8),st,a*.14,.27,.25,root);l.rotation.z=a*.35}}}
      if(fig&&o.names&&x.name){const lb=label(x.name,col);lb.position.set(0,3.05,0);root.add(lb)}
      slots.push({root,fig,prop,glow,inst:x.inst,hitT:-9,hits:0,seed:Math.random()*6})}
    resize(true)}
  function hit(inst){const now=performance.now()/1000;for(const x of slots)if(x.inst===inst){x.hitT=now;x.hits++}}
  function theme(lt){if(lt===lightTheme)return;lightTheme=lt;r.setClearColor(lt?0xffe9dc:0x0d0a1c);floorM.color.set(lt?0xf3d6c6:0x1b1530);
    deckM.color.set(lt?0xfff4ec:0x2a2148);wallM.color.set(lt?0xffd9c7:0x17122b);hemi.intensity=lt?1.6:1.1}
  r.setClearColor(0x0d0a1c);
  let lw=0,lh=0;function resize(force){const w=opt.size?opt.size[0]:canvas.clientWidth,h=opt.size?opt.size[1]:canvas.clientHeight;if(!w||!h)return;if(!force&&w===lw&&h===lh)return;lw=w;lh=h;
    r.setPixelRatio(opt.size?1:Math.min(1.5,devicePixelRatio||1));r.setSize(w,h,false);cam.aspect=w/h;
    const xs=slots.map(x=>Math.abs(x.root.position.x)),half=Math.max(1.8,...xs)+1.5;let d=Math.max(5.6,half/(Math.tan(cam.fov*Math.PI/360)*cam.aspect));
    // step back until the neon sign (top 4.55, at the wall) and the front feet both fit, then aim between them
    const hv=cam.fov*Math.PI/360,front=slots.some(x=>x.root.position.z>.5)?1.9:.2;let cy,cz,top,bot;
    for(let k=0;k<30;k++){cy=1.9+d*.12;cz=d+.6;top=Math.atan2(4.55-cy,cz+4.35);bot=Math.atan2(-cy,cz-front);if(top-bot<2*hv-.06)break;d+=.3}
    const pitch=Math.min(bot+hv-.02,Math.max(Math.atan2(1.25-cy,cz+.2),Math.min(top-hv+.03,(top+bot)/2)));cam.position.set(0,cy,cz);
    cam.lookAt(0,cy+Math.tan(pitch)*(cz+.2),-.2);cam.updateProjectionMatrix()}
  function loop(){raf=requestAnimationFrame(loop);if(!canvas.isConnected||!canvas.offsetParent)return;if(++frameN%2)return;frame()}
  function frame(){resize();
    const now=performance.now()/1000,b=getBeat?getBeat():{on:false},ph=b.on?((b.a%4)+4)%4/4:((now-t0)*.5)%1,bounce=Math.abs(Math.sin(ph*Math.PI));
    for(const x of slots){const since=now-x.hitT,h=Math.max(0,1-since/.28);x.glow.material.opacity=.16+h*.5;
      if(!x.fig){if(x.prop)x.prop.position.y=h*.05;continue}
      const{head,armL,armR}=x.fig.userData,amp=b.on?1:.35;x.fig.position.y=bounce*.07*amp;head.rotation.z=Math.sin((ph+x.seed)*Math.PI*2)*.07*amp;
      head.rotation.x=x.inst==='vocals'||x.inst==='choir'?-.12-h*.15:0;
      const reach={keys:-1,synth:-1,drums:-.95,marimba:-1,bells:-1,steeldrum:-1,kalimba:-.95,brass:-1.35,guitar:-.7,bass:-.7,strings:-.9,vocals:-.25,choir:-.25}[x.inst];
      if(reach===undefined){const c=Math.sin(now*9+x.seed);armL.rotation.set(-.9,0,.5+c*.25);armR.rotation.set(-.9,0,-.5-c*.25);continue}   // listeners clap
      let l=reach,rr=reach;if(x.inst==='drums'){if(x.hits%2)l+=h*.45;else rr+=h*.45}else if(x.inst==='guitar'||x.inst==='bass'){rr=-.45+h*.5;l=-.95}
      else if(x.inst==='strings'){l=-1.6;rr=-.7+Math.sin(now*6)*h*.4}else if(x.inst!=='vocals'&&x.inst!=='choir'){l+=h*.25;rr+=h*.25}
      else{rr=-.3-h*.9}
      armL.rotation.x=l;armR.rotation.x=rr;armL.rotation.z=-.28*(x.inst==='guitar'||x.inst==='bass'?-1:1)*(reach<-.5?.2:1);armR.rotation.z=.28*(reach<-.5?.2:1)}
    if(mv)mv.frame(now,b);
    r.render(s,cam)}
  const mv=opt.mv?musicVideo(s,cam,{hemi,key,rim,hide:[floor,deck,edge,wall],r,slots:()=>slots,sign:()=>signM,size:()=>[lw,lh]}):null;
  if(!opt.manual)loop();
  return{set,hit,theme,frame,stop(){cancelAnimationFrame(raf)},dispose(){cancelAnimationFrame(raf);r.dispose()}}}

/* ---------- music video: the band in changing scenes, the camera cutting on the bar ---------- */
function gradTex(stops,w=16,h=256){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,h);
  for(const[o,col]of stops)g.addColorStop(o,col);x.fillStyle=g;x.fillRect(0,0,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function dome(stops){return new THREE.Mesh(new THREE.SphereGeometry(70,32,16),new THREE.MeshBasicMaterial({map:gradTex(stops),side:THREE.BackSide,depthWrite:false}))}
function windowsTex(){const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,64,128);
  for(let i=0;i<4;i++)for(let j=0;j<8;j++)if(Math.random()<.45){x.fillStyle=['#ffd27a','#fff1c4','#9fd8ff'][Math.floor(Math.random()*3)];x.fillRect(6+i*15,6+j*15,8,9)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function musicVideo(s,cam,o){
  for(const m of o.hide)m.visible=false;
  const sets={},add=(name,g)=>{g.visible=false;s.add(g);sets[name]=g;return g};
  // city at night
  {const g=add('city',new THREE.Group());g.add(dome([[0,'#0b0f2e'],[.5,'#2b1d5c'],[.56,'#6a3b8f'],[1,'#0b0f2e']]));
    const tex=windowsTex();for(let i=0;i<28;i++){const w=1.6+Math.random()*2.2,h=3+Math.random()*10,t=tex.clone();t.needsUpdate=true;t.repeat.set(Math.max(1,Math.round(w/1.4)),Math.max(1,Math.round(h/1.8)));
      const b=new THREE.Mesh(box(w,h,w),new THREE.MeshStandardMaterial({color:0x141833,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.85,roughness:.8}));
      b.position.set(-26+i*1.9+Math.random(),h/2-.3,-9-Math.random()*12);g.add(b)}
    const road=new THREE.Mesh(new THREE.PlaneGeometry(90,40),new THREE.MeshStandardMaterial({color:0x17192b,roughness:.6}));road.rotation.x=-Math.PI/2;road.position.y=-.3;road.receiveShadow=true;g.add(road);
    for(let i=0;i<10;i++){const l=new THREE.Mesh(box(1.4,.02,.14),new THREE.MeshBasicMaterial({color:0xffd27a}));l.position.set(-18+i*4,-.28,4.2);g.add(l)}
    const moon=new THREE.Mesh(new THREE.CircleGeometry(2.4,40),new THREE.MeshBasicMaterial({color:0xfff4d6}));moon.position.set(16,18,-50);g.add(moon);
    g.userData={hemi:[0x8fa2ff,0x2a1d4d,1.2],key:2.2,fog:0x120f2e}}
  // beach at sunset
  {const g=add('beach',new THREE.Group());g.add(dome([[0,'#2a1b5e'],[.36,'#c2457a'],[.47,'#ff8a5b'],[.5,'#ffd27a'],[1,'#ffd27a']]));
    const sun=new THREE.Mesh(new THREE.CircleGeometry(5,48),new THREE.MeshBasicMaterial({color:0xffe9a8}));sun.position.set(0,2.5,-60);g.add(sun);
    const sea=new THREE.Mesh(new THREE.PlaneGeometry(220,90),new THREE.MeshStandardMaterial({color:0x2d5d93,roughness:.25,metalness:.35}));sea.rotation.x=-Math.PI/2;sea.position.set(0,-.36,-40);g.add(sea);
    const sand=new THREE.Mesh(new THREE.PlaneGeometry(140,40),new THREE.MeshStandardMaterial({color:0xe7c58c,roughness:.95}));sand.rotation.x=-Math.PI/2;sand.position.set(0,-.3,4);sand.receiveShadow=true;g.add(sand);
    const trunk=M('#8a5a36'),leaf=M('#2f9e5b');for(const[x,z,lean]of[[-8,-3,.15],[-10.5,0,-.1],[8.5,-2.5,-.18],[11,.5,.12]]){const p=new THREE.Group();
      const t=part(cyl(.16,.26,4.6,10),trunk,0,2.3,0,p);t.rotation.z=lean;for(let k=0;k<7;k++){const l=part(box(2.2,.05,.5),leaf,0,0,0,p);l.position.set(Math.sin(lean)*-2.3,4.6,0);
        l.rotation.set(0,k/7*Math.PI*2,-.45);l.translateX(1)}p.position.set(x,-.3,z);g.add(p)}
    g.userData={hemi:[0xffd2a8,0x7a4a6e,1.5],key:2.6,fog:0xff9e7a}}
  // space
  {const g=add('space',new THREE.Group());const n=1600,pos=new Float32Array(n*3);for(let i=0;i<n;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(55);pos.set([v.x,v.y,v.z],i*3)}
    const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));g.add(new THREE.Points(pg,new THREE.PointsMaterial({color:0xffffff,size:.18})));
    const planet=part(sphere(7),M('#6b5bd6',{roughness:.7}),-16,9,-38,g);planet.castShadow=false;
    const ring=new THREE.Mesh(torus(10.5,.35),M('#d9ccff',{emissive:new THREE.Color('#6b5bd6'),emissiveIntensity:.4}));ring.position.copy(planet.position);ring.rotation.set(1.25,.3,0);g.add(ring);
    const plat=new THREE.Mesh(cyl(6.5,6,.5,48),M('#262338',{roughness:.6}));plat.position.y=-.55;plat.receiveShadow=true;g.add(plat);
    const edgeR=new THREE.Mesh(torus(6.5,.06),new THREE.MeshBasicMaterial({color:0x3ad7ff}));edgeR.rotation.x=Math.PI/2;edgeR.position.y=-.3;g.add(edgeR);
    g.userData={hemi:[0xb9b2ff,0x120f2e,1.1],key:2,fog:null,spin:ring}}
  // neon club
  {const g=add('club',new THREE.Group());g.add(dome([[0,'#05040c'],[1,'#120a26']]));const tiles=[];
    for(let i=-6;i<=6;i++)for(let j=-3;j<=2;j++){const m=new THREE.MeshStandardMaterial({color:0x111018,emissive:new THREE.Color().setHSL(((i*3+j*5)%12+12)%12/12,.9,.5),emissiveIntensity:.15,roughness:.4});
      const t=new THREE.Mesh(box(1.9,.1,1.9),m);t.position.set(i*2,-.35,j*2);t.receiveShadow=true;g.add(t);tiles.push(t)}
    const ball=part(sphere(.75),M('#e8e8f0',{metalness:1,roughness:.15}),0,6.2,-1.5,g);
    const beams=[];for(const[col,x]of[[0xff5d8f,-5],[0x3ad7ff,0],[0xa7f432,5]]){const c=new THREE.Mesh(new THREE.ConeGeometry(1.6,9,24,1,true),
      new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
      c.position.set(x,4.2,-1);g.add(c);beams.push(c)}
    g.userData={hemi:[0xc9a7ff,0x1a0f2e,.7],key:1.3,fog:null,tiles,ball,beams}}
  const order=['city','beach','space','club'],SHOTS=[0,1,3,2,1,4,0,3];let curSet=null;
  function lead(){const L=o.slots();const v=L.find(x=>x.inst==='vocals'&&x.fig)||L.find(x=>x.fig)||L[0];return v?v.root.position:new THREE.Vector3()}
  function frame(now,b){const bar=b.on?Math.max(0,Math.floor(b.a/16)):Math.floor(now/2),u=b.on?((b.a%16)+16)%16/16:(now/2)%1,beat=b.on?((b.a%4)+4)%4/4:0;
    const name=order[Math.floor(bar/2)%order.length];if(name!==curSet){if(curSet)sets[curSet].visible=false;curSet=name;const g=sets[name];g.visible=true;
      const[h1,h2,hi]=g.userData.hemi;o.hemi.color.set(h1);o.hemi.groundColor.set(h2);o.hemi.intensity=hi;o.key.intensity=g.userData.key;
      s.fog=g.userData.fog?new THREE.Fog(g.userData.fog,30,90):null;const sg=o.sign();if(sg)sg.visible=name==='club'}
    const g=sets[curSet],d=g.userData,pulse=Math.pow(1-beat,3);
    if(d.tiles)d.tiles.forEach((t,i)=>{t.material.emissiveIntensity=.12+(((i+Math.floor(b.a||0))%5)===0?pulse*.9:0)});
    if(d.ball)d.ball.rotation.y=now*.8;if(d.beams)d.beams.forEach((c,i)=>{c.rotation.z=Math.sin(now*.9+i*2)*.5;c.rotation.x=Math.cos(now*.7+i)*.25});
    if(d.spin)d.spin.rotation.z=now*.05;
    // the camera: a new shot every bar
    const[w,h]=o.size(),asp=w/(h||1),far=Math.max(1,1.25/asp),L=lead(),shot=SHOTS[bar%SHOTS.length],t=new THREE.Vector3();
    if(shot===0){cam.position.set(0,2.4,(9.5-u*1.4)*far);t.set(0,1.4,0)}
    else if(shot===1){cam.position.set(L.x+1.1-u*1.4,2.1,L.z+4.8*far);t.set(L.x,1.55,L.z)}
    else if(shot===2){cam.position.set((-6.5+u*2.5)*far,.9,5.5*far);t.set(0,1.7,0)}
    else if(shot===3){const a=-.9+u*1.8;cam.position.set(Math.sin(a)*8.5*far,3.2,Math.cos(a)*8.5*far);t.set(0,1.3,0)}
    else{cam.position.set(0,7.5-u,(7.5-u)*far);t.set(0,.9,0)}
    cam.fov=34;cam.aspect=asp;cam.updateProjectionMatrix();cam.lookAt(t)}
  return{frame}}
