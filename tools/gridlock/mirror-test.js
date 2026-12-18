const { chromium } = require('playwright');
// Glass mazes (they were halls of mirrors): every wall is clear glass; Medium 4, Hard 4 and a few Endless levels also have
// a few short mirrors.
const D=require('os').tmpdir()+'/';  // run with: python3 -m http.server 8765 (repo root), then node tools/gridlock/mirror-test.js
let ok=0,bad=0;const t=(c,m)=>{c?ok++:bad++;console.log((c?'PASS ':'FAIL ')+m)};
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 for(const phone of [false,true]){
  const ctx=await b.newContext(phone?{serviceWorkers:'block',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{serviceWorkers:'block',viewport:{width:1100,height:700}});
  await ctx.route(/supabase|cdnjs/,r=>r.abort());const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  const ids=['easy-1','easy-2','easy-3','easy-4','easy-5','medium-1','medium-2','medium-3','medium-4','medium-5','hard-1','hard-2','hard-3','hard-4','hard-5','endless-1','endless-2'];
  await p.addInitScript(ids=>{localStorage.setItem('gridlock-progress',JSON.stringify({done:ids,best:{}}));localStorage.setItem('gridlock-met','["friendly","curious","explorer","competitive","careful"]')},ids);
  await p.goto('http://127.0.0.1:8765/games/gridlock/index.html');await p.waitForTimeout(1500);
  const tag=phone?'phone ':'desk ';
  const lvls=await p.evaluate(()=>{document.querySelector('[data-lv="0"]').click();return null});await p.waitForTimeout(1500);
  const m0=await p.evaluate(()=>gridlock.__mirror());
  console.log(tag+'mirror levels:',m0.levels.join(','));
  t(!m0.on&&!m0.mirrors.length&&!m0.glass.length,tag+'easy-1 is an ordinary level');
  t(m0.levels.includes('easy-4')&&!m0.levels.includes('easy-1')&&!m0.levels.includes('easy-2'),tag+'easy-4 is a glass maze, easy-1/2 are not');
  await p.evaluate(()=>{document.querySelector('#levelsBtn').click()});await p.waitForTimeout(600);
  t((await p.innerText('#easy')).includes('🪟 Glass maze')&&!(await p.innerText('#easy')).includes('Hall of mirrors'),tag+'level list shows the 🪟 Glass maze badge');
  t((await p.innerText('#medium')).includes('Glass maze with a few mirrors'),tag+'Medium 4 is marked as having a few mirrors');
  for(const lv of [3,8,12,13]){
   await p.evaluate(i=>document.querySelector(`[data-lv="${i}"]`).click(),lv);await p.waitForTimeout(1800);
   const m=await p.evaluate(()=>gridlock.__mirror());const id=await p.evaluate(()=>gridlock.state.id||gridlock.state.level);
   if(!m.on){console.log(tag+'level '+lv+' not a mirror level, skip');await p.evaluate(()=>document.querySelector('#levelsBtn').click());await p.waitForTimeout(600);continue}
   const few=lv===8||lv===13;
   t(few?m.mirrors.length>=2&&m.mirrors.length<=4&&m.mirrors.every(q=>q.len<=3*3.6):m.mirrors.length===0,tag+`level ${lv}: ${few?'a few short mirrors':'no mirrors'} (${m.mirrors.length}, lengths ${m.mirrors.map(q=>q.len.toFixed(1)).join(' ')})`);
   t(m.glass.length>=40,tag+`level ${lv}: the walls are glass (${m.glass.length} glass walls)`);
   t(/glass/i.test(await p.innerText('#hint'))&&(few?/mirror/i.test(await p.innerText('#hint')):true),tag+`level ${lv}: the hint explains glass${few?' and mirrors':''}`);
   // glass: put the ball beside a glass wall and push into it
   const g=await p.evaluate(()=>{const e=gridlock.state.exit;return gridlock.__mirror().glass.find(q=>q.from&&Math.hypot(q.from.x-e.x,q.from.z-e.z)>8)});
   const f=g.from,dx=Math.sign(Math.round((f.x-g.x)*100)),dz=Math.sign(Math.round((f.z-g.z)*100));
   await p.evaluate(([f,dx,dz])=>gridlock.__set({x:f.x,z:f.z,y:0,vy:0,air:false,speed:0,yaw:Math.atan2(dx,dz)}),[f,dx,dz]);await p.waitForTimeout(250);
   const s0=await p.evaluate(()=>gridlock.state);const before=Math.hypot(s0.x-f.x,s0.z-f.z)<.02?{dx,dz}:null;
   await p.screenshot({path:D+`glass-${phone?'phone':'desk'}-${lv}.png`});
   await p.keyboard.down("ArrowUp");await p.waitForTimeout(1500);await p.keyboard.up('ArrowUp');
   const st=await p.evaluate(()=>({x:gridlock.state.x,z:gridlock.state.z}));
   const crossed=before&&((before.dx&&Math.sign(st.x-g.x)!==Math.sign(before.dx))||(before.dz&&Math.sign(st.z-g.z)!==Math.sign(before.dz)));const moved=before&&Math.hypot(st.x-f.x,st.z-f.z),side=before&&Math.abs((before.dx?st.z-g.z:st.x-g.x))<.6;
   t(before&&!crossed&&side&&moved>.2,tag+`level ${lv}: glass stops the ball (${JSON.stringify(before)} → ${st.x.toFixed(2)},${st.z.toFixed(2)} glass ${g.x.toFixed(2)},${g.z.toFixed(2)})`);
   if(!few){await p.evaluate(()=>document.querySelector('#levelsBtn').click());await p.waitForTimeout(600);continue}
   // stand in front of the closest mirror, facing it
   const pos=await p.evaluate(()=>{const m=gridlock.__mirror().mirrors[0];const x=m.x+m.nx*1.6,z=m.z+m.nz*1.6;
     const yaw=Math.atan2(m.nx,m.nz);gridlock.__set({x,z,y:0,vy:0,air:false,speed:0,yaw});return {x,z,yaw}});
   await p.waitForTimeout(700);
   const m2=await p.evaluate(()=>gridlock.__mirror());
   t(m2.mirrors.some(q=>q.on),tag+`level ${lv}: a mirror in front of you is rendering a reflection`);
   await p.screenshot({path:D+`mir-${phone?'phone':'desk'}-${lv}.png`});
   await p.evaluate(()=>document.querySelector('#levelsBtn').click());await p.waitForTimeout(600);
  }
  t(!errs.length,tag+'no page errors '+errs.join(' | '));await ctx.close()}
 console.log(bad?bad+' FAILED':'ALL '+ok+' PASS');await b.close()})();
