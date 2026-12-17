// Jump ramps (they replaced the bounce pads). Run with: python3 -m http.server 8765 (repo root), then node tools/gridlock/ramp-test.js
const { chromium } = require('playwright');
const D=require('os').tmpdir()+'/';
let ok=0,bad=0;const t=(c,m)=>{c?ok++:bad++;console.log((c?'PASS ':'FAIL ')+m)};
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1000,height:640}});
  await ctx.route(/supabase|cdnjs/,r=>r.abort());const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  const done=['easy-1','easy-2','easy-3','easy-4','easy-5','medium-1','medium-2','medium-3','medium-4','medium-5','hard-1','hard-2','hard-3','hard-4','hard-5','endless-1','endless-2','endless-3','endless-4','endless-5','endless-6'];
  await p.addInitScript(ids=>{localStorage.setItem('gridlock-progress',JSON.stringify({done:ids,best:{}}));localStorage.setItem('gridlock-met','["friendly","curious","explorer","competitive","careful"]');
    localStorage.setItem('gridlock-settings',JSON.stringify({ai:false}))},done);
  await p.goto('http://127.0.0.1:8765/games/gridlock/index.html');await p.waitForSelector('[data-lv]');await p.waitForTimeout(800);
  const S=()=>p.evaluate(()=>gridlock.state),R=()=>p.evaluate(()=>gridlock.__ramps());
  const open=async i=>{await p.evaluate(i=>document.querySelector(`[data-lv="${i}"]`).click(),i);await p.waitForTimeout(1500)};
  for(const i of [5,6,7,8,9,20]){await open(i);const r=await R(),id=(await p.evaluate(()=>gridlock.__lay(gridlock.state.level).id));
    t(r.pads===0&&r.tall===0&&r.jumps.length===r.Bs&&r.Bs>0,`${id}: ${r.jumps.length} jump ramps, no bounce pads or tall blocks left`)}
  await open(5);const J=(await R()).jumps[0];
  // roll at it: from two cells back at full speed, and from the bottom of its slope at rest
  const along=J.uz?'z':'x',u=J.uz||J.ux,yaw=Math.atan2(-J.ux,-J.uz),mid=J.uz?(J.x0+J.x1)/2:(J.z0+J.z1)/2;
  const at=d=>J.uz?{x:mid,z:J.a0-u*d}:{x:J.a0-u*d,z:mid};
  const run=async(d,sp)=>{await p.evaluate(([q,yaw,sp])=>gridlock.__set({...q,y:0,vy:0,air:false,speed:sp,yaw,lookPitch:0,lookYaw:0}),[at(d),yaw,sp]);
    await p.keyboard.down('ArrowUp');let wasAir=false,take=null,land=null,maxY=0;const t0=Date.now();
    while(Date.now()-t0<30000&&!land){const s=await S();maxY=Math.max(maxY,s.y);const v=s[along];if(s.air&&!wasAir&&!take)take={v,y:s.y,sp:s.speed};if(!s.air&&wasAir&&take)land={v,y:s.y};wasAir=s.air;await p.waitForTimeout(25)}
    await p.keyboard.up('ArrowUp');return{take,land,maxY,fly:take&&land?Math.abs(land.v-take.v):0}};
  const fast=await run(7,7),slow=await run(-1.2,0);
  console.log('fast',JSON.stringify(fast),'\nslow',JSON.stringify(slow));
  t(fast.maxY>J.hi-.3,`you roll right up the slope (${fast.maxY.toFixed(2)} of ${J.hi.toFixed(2)} m)`);
  t(fast.take&&fast.land&&(fast.land.v-J.a1)*u>0,'fast: you fly off the end and land past the ramp');
  t(slow.take&&slow.land&&(slow.land.v-J.a1)*u>0,'slow: you drop off the end and land past it too');
  t(fast.fly>slow.fly+.8,`the faster you roll, the further you fly (${fast.fly.toFixed(2)} m fast, ${slow.fly.toFixed(2)} m slow)`);
  // from the other side: a tall straight wall, even with a jump
  const back=J.uz?{x:mid,z:J.a1+u*4.7}:{x:J.a1+u*4.7,z:mid};
  await p.evaluate(([q,yaw])=>gridlock.__set({...q,y:0,vy:0,air:false,speed:0,yaw,lookPitch:.1}),[back,yaw+Math.PI]);await p.waitForTimeout(200);
  await p.screenshot({path:D+'ramp-back.png'});
  await p.keyboard.down('ArrowUp');await p.waitForTimeout(1500);await p.keyboard.press('Space');await p.waitForTimeout(400);await p.keyboard.press('Space');await p.waitForTimeout(1200);await p.keyboard.up('ArrowUp');
  const s=await S();t((s[along]-J.a1)*u>0&&s.y<.1,'from the other side the tall straight end stops you, even jumping');
  await p.evaluate(([q,yaw])=>gridlock.__set({...q,y:0,vy:0,air:false,speed:0,yaw,lookPitch:.05}),[at(6),yaw]);await p.waitForTimeout(250);await p.screenshot({path:D+'ramp-front.png'});
  t(/ramp/i.test(await p.innerText('#howBox')),'How to Play explains the jump ramps');
  t(!errs.length,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  console.log(`\n${ok} passed, ${bad} failed`);await b.close();process.exit(bad?1:0)})();
