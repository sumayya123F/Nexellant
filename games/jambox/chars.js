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
