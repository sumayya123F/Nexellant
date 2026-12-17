// Nets and venomous mushrooms. Run with: python3 -m http.server 8765 (repo root), then node tools/gridlock/hazard-test.js
const { chromium } = require('playwright');
const D=require('os').tmpdir()+'/';
let ok=0,bad=0;const t=(c,m)=>{c?ok++:bad++;console.log((c?'PASS ':'FAIL ')+m)};
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1000,height:640}});
  await ctx.route(/supabase|cdnjs/,r=>r.abort());const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  const done=['easy-1','easy-2','easy-3','easy-4','easy-5','medium-1','medium-2','medium-3','medium-4','medium-5','hard-1','hard-2','hard-3','hard-4','hard-5','endless-1','endless-2','endless-3','endless-4','endless-5','endless-6'];
  await p.addInitScript(ids=>{localStorage.setItem('gridlock-progress',JSON.stringify({done:ids,best:{}}));localStorage.setItem('gridlock-met','["friendly","curious","explorer","competitive","careful"]')},done);
  await p.goto('http://127.0.0.1:8765/games/gridlock/index.html');await p.waitForSelector('[data-lv]');await p.waitForTimeout(800);
  const H=()=>p.evaluate(()=>gridlock.__hazards()),S=()=>p.evaluate(()=>gridlock.state);
  const until=async(fn,arg,ms=15000)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await p.evaluate(fn,arg))return true;await p.waitForTimeout(80)}return false};
  const open=async i=>{await p.evaluate(()=>{for(const id of ['done','pause'])document.getElementById(id).classList.remove('show');document.getElementById('menu').style.display=''});
    await p.evaluate(i=>{const b=document.querySelector(`[data-lv="${i}"]`);if(b)b.click()},i);await p.waitForTimeout(1500)};

  // where they are
  const lay=await p.evaluate(()=>{const o=[];for(let i=0;i<15+40;i++)o.push(gridlock.__lay(i));return o});
  t(lay.filter(l=>l.difficulty==='Easy').every(l=>!l.nets.length),'no nets in the Easy levels');
  t(lay.filter(l=>l.difficulty==='Medium').every(l=>l.nets.length===2),'two nets in each Medium level');
  t(lay.filter(l=>l.difficulty==='Hard').every(l=>l.nets.length===3),'three nets in each Hard level');
  t(lay.filter(l=>l.difficulty==='Endless').every(l=>l.nets.length>=1&&l.nets.length<=3),'one to three nets in the Endless levels');
  t(lay.every(l=>(l.shrooms.length>0)===(l.world==='forest')),'mushrooms only in the pine forest levels: '+lay.filter(l=>l.shrooms.length).map(l=>l.id).join(', '));
  t(lay.filter(l=>l.world==='forest').every(l=>l.shrooms.length>=6),'forest levels have plenty of mushrooms');
  const cellsOK=lay.every(l=>{const k=new Set();for(const [f,r,c] of [...l.nets,...l.shrooms]){const q=f+':'+r+':'+c;if(k.has(q))return false;k.add(q)}return true});
  t(cellsOK,'never a net and a mushroom (or two of either) in the same cell');

  // Easy 1: nothing
  await open(0);let h=await H();t(h.nets.length===0&&h.shrooms.length===0,'easy-1 has no nets or mushrooms');

  // Medium 1: a net drops on you -> back to the start
  await open(5);h=await H();t(h.nets.length===2,'medium-1 has 2 nets in the world');
  const n=h.nets[0],M=h.map,alongZ=M[n.r-1][n.c]!=='#';
  console.log('net',n.r,n.c,alongZ?'along z':'along x','up',n.up);
  await p.screenshot({path:D+'hz-start.png'});
  const N=h.timing,setCy=cy=>p.evaluate(([cy,ph,P])=>gridlock.__setT(((cy-ph)%P+P)%P+90),[cy,n.ph,N.P]);
  t(N.P<=6&&N.LAND-N.DROP<=.25,`the nets go fast: round every ${N.P} s, falling in ${(N.LAND-N.DROP).toFixed(2)} s`);
  // look at it from two cells away while it's up
  const back=alongZ?{x:n.x,z:n.z+9.4,yaw:0}:{x:n.x+9.4,z:n.z,yaw:Math.PI/2};
  await setCy(1);await p.evaluate(b=>gridlock.__set({x:b.x,z:b.z,y:0,vy:0,air:false,speed:0,yaw:b.yaw,lookPitch:.15,lookYaw:0}),back);await p.waitForTimeout(400);
  await p.screenshot({path:D+'hz-net-up.png'});
  await setCy(N.DROP-.2);await p.evaluate(n=>gridlock.__set({x:n.x,z:n.z,y:0,vy:0,air:false,speed:0,lookPitch:.6}),n);
  t(await until(()=>gridlock.__hazards().trapped>0,null,8000),'the net drops on the ball and holds it');
  await p.screenshot({path:D+'hz-caught.png'});
  t(/caught in a net/i.test(await p.innerText('#hint')),'hint: caught in a net');
  t(await until(()=>{const h=gridlock.__hazards(),s=gridlock.state;return !h.trapped&&Math.hypot(s.x-h.start.x,s.z-h.start.z)<.5},null,8000),'then the ball is back at the start');
  // a net on the floor blocks the way
  const from=alongZ?{x:n.x,z:n.z+4.7,yaw:0}:{x:n.x+4.7,z:n.z,yaw:Math.PI/2};
  await setCy(N.LAND+.15);await p.evaluate(b=>gridlock.__set({x:b.x,z:b.z,y:0,vy:0,air:false,speed:0,yaw:b.yaw,lookPitch:0}),from);
  await p.keyboard.down('ArrowUp');await p.waitForTimeout(1300);
  let s=await S();await p.keyboard.up('ArrowUp');
  const gapTo=st=>alongZ?st.z-n.z:st.x-n.x;
  t(gapTo(s)>n.hw+.5,`a net lying on the floor blocks the way (stopped ${gapTo(s).toFixed(2)} from its middle)`);
  // and while it's up high you can roll right under it
  await setCy(N.SAFE+.1);await p.evaluate(b=>gridlock.__set({x:b.x,z:b.z,y:0,vy:0,air:false,speed:0,yaw:b.yaw}),from);
  await p.keyboard.down('ArrowUp');const passed=await until(([n,z])=>{const s=gridlock.state;return(z?s.z-n.z:s.x-n.x)<-n.hw-.5},[n,alongZ],8000);await p.keyboard.up('ArrowUp');
  h=await H();s=await S();t(passed&&!h.trapped,`while it is up you roll under it and out the other side (${gapTo(s).toFixed(2)}, t ${h.t.toFixed(1)})`);

  // a computer ball is caught too, and goes back to where it started
  const aiN=(await S()).ai.length;
  if(aiN){await p.evaluate(()=>gridlock.__ai(0,{trapT:0}));const home=(await H()).ai[0].home;t(home!=null,'the computer ball remembers its home');
    await setCy(N.DROP-.2);await p.evaluate(n=>gridlock.__ai(0,{x:n.x,z:n.z,y:0,vy:0,air:false,speed:0,path:null,timer:9,live:true}),n);
    t(await until(()=>gridlock.__hazards().ai[0].trapped>0,null,8000),'a computer ball under a dropping net is caught');
    t(await until(n=>{const a=gridlock.state.ai[0];return gridlock.__hazards().ai[0].trapped===0&&Math.hypot(a.x-n.x,a.z-n.z)>2.5},n,8000),'and goes back home');}
  else console.log('(no computer balls in medium-1)');

  // Medium 3, Pine Trail: venomous mushrooms
  await open(7);h=await H();t(h.shrooms.length===7,'Pine Trail has 7 mushrooms');t(h.nets.length===2,'and 2 nets');
  const m=h.shrooms[0],cc=await p.evaluate(m=>gridlock.__cellCenter(m.r,m.c),m),dx=m.x-cc.x,dz=m.z-cc.z;
  // roll from the cell centre towards it (it grows against the wall)
  await p.evaluate(([c,dx,dz])=>gridlock.__set({x:c.x-dx*1.2,z:c.z-dz*1.2,y:0,vy:0,air:false,speed:0,yaw:Math.atan2(-dx,-dz),lookPitch:.35}),[cc,dx,dz]);
  await p.waitForTimeout(300);await p.screenshot({path:D+'hz-mushroom.png'});
  await p.keyboard.down('ArrowUp');const got=await until(()=>gridlock.__hazards().poison>0,null,6000);await p.keyboard.up('ArrowUp');
  t(got,'touching a mushroom poisons you');
  t(/venomous mushroom/i.test(await p.innerText('#hint')),'hint: venomous mushroom');
  await p.waitForTimeout(500);await p.screenshot({path:D+'hz-poisoned.png'});
  t(+(await p.evaluate(()=>getComputedStyle(document.getElementById('poisonFx')).opacity))>.3,'the screen turns green while poisoned');
  // slower: on the longest clear straight, poisoned top speed vs. normal
  const run=await p.evaluate(()=>{const h=gridlock.__hazards(),M=h.map,bad=new Set([...h.shrooms.map(s=>s.r+','+s.c),...h.nets.map(n=>n.r+','+n.c)]);let best=null;
    for(let r=1;r<M.length;r+=2)for(let c=1;c<M[0].length;c+=2)if(M[r][c]===' ')for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){let k=0;
      while(M[r+dr*(2*k+1)]&&M[r+dr*(2*k+1)][c+dc*(2*k+1)]===' '&&M[r+dr*(2*k+2)][c+dc*(2*k+2)]===' '&&!bad.has((r+dr*(2*k+2))+','+(c+dc*(2*k+2)))&&!bad.has(r+','+c))k++;
      if(!best||k>best.k)best={r,c,dr,dc,k}}return best});
  console.log('straight run',run);
  const top=async poison=>{await p.evaluate(([r,poison])=>{const c=gridlock.__cellCenter(r.r,r.c),T=gridlock.__hazards().t;gridlock.__set({x:c.x,z:c.z,y:0,vy:0,air:false,speed:0,yaw:Math.atan2(-r.dc,-r.dr),poison:poison?T+5:0,inShroom:false})},[run,poison]);
    let mx=0;await p.keyboard.down('ArrowUp');const t0=(await H()).t;
    while((await H()).t-t0<2.2){const s=await S();mx=Math.max(mx,s.speed);await p.waitForTimeout(60)}await p.keyboard.up('ArrowUp');return mx};
  const fast=await top(false),slow=await top(true);
  t(run.k>=2&&slow<3.4&&fast>slow+1,`poisoned you roll slower (top speed ${slow.toFixed(2)} poisoned, ${fast.toFixed(2)} normal)`);
  // it wears off
  await p.evaluate(()=>{const T=gridlock.__hazards().t;gridlock.__set({poison:T+.5})});
  t(await until(()=>gridlock.__hazards().poison===0,null,6000),'the poison wears off');
  t(+(await p.evaluate(()=>getComputedStyle(document.getElementById('poisonFx')).opacity))<.05,'and the green goes away');
  // computer balls are poisoned too
  if((await S()).ai.length){await p.evaluate(m=>gridlock.__ai(0,{x:m.x+.9,z:m.z,y:0,speed:0,path:null,timer:9,live:true,inShroom:false}),m);
    t(await until(()=>gridlock.__hazards().ai[0].poison>0,null,5000),'a computer ball touching a mushroom is poisoned');}

  // Endless 7 (a pine forest): it builds, mushrooms and nets both
  await open(21);h=await H();t(h&&h.shrooms.length>=6&&h.nets.length>=1,`endless-7 (forest): ${h.shrooms.length} mushrooms, ${h.nets.length} nets`);
  // let the computer balls roam a level with nets for a while: no errors
  await open(10);await p.keyboard.down('ArrowUp');await p.waitForTimeout(4000);await p.keyboard.up('ArrowUp');
  await p.click('#miniMap').catch(()=>{});await p.waitForTimeout(600);await p.screenshot({path:D+'hz-map.png'});
  t(!errs.length,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  console.log(`\n${ok} passed, ${bad} failed`);await b.close();process.exit(bad?1:0)})();
