const pw = require('playwright');
const assert = require('node:assert/strict');
const near = (a,b,t,msg) => assert.ok(Math.abs(a-b)<=t, `${msg}: ${a} vs ${b} (tolerance ${t})`);
async function run(engine){
 const browser=await pw[engine].launch(engine==='chromium'?{channel:'chrome'}:{});
 try{
  const p=await browser.newPage({viewport:{width:1260,height:900}});
  p.setDefaultTimeout(30000);
  const errors=[]; p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:8147/');
  await p.waitForSelector('#pick:enabled');
  await p.setInputFiles('#file','build/test.wav');
  await p.waitForSelector('#controls:visible');
  await p.waitForSelector('#pick:enabled');
  assert.equal(await p.innerText('#status'),'');
  const clock=()=>p.$eval('#clock',e=>parseFloat(e.value));
  const set= (id,value)=>p.$eval('#'+id,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},value);
  const state=()=>p.evaluate(()=>{const s=document.querySelector('#seek');return {lo:+s.min,hi:+s.max,t:+s.value,full:+document.querySelector('#range-end').max};});
  const geometry=()=>p.evaluate(()=>{
   const s=document.querySelector('#seek'),r=document.querySelector('#range-track'),c=document.querySelector('canvas');
   const a=s.getBoundingClientRect(),b=r.getBoundingClientRect(),g=c.getBoundingClientRect();
   const f=(+s.value-+s.min)/(+s.max-+s.min);
   return {thumb:a.left+7+f*(a.width-14),cursor:g.left+parseFloat(c.style.getPropertyValue('--x')),visible:c.classList.contains('cursor'),left:a.left+7,right:a.right-7,rangeLeft:b.left,rangeRight:b.right,graphLeft:g.left+62,graphRight:g.right-16};
  });
  async function aligned(){const g=await geometry();assert.ok(g.visible);near(g.thumb,g.cursor,2,'thumb / cursor');near(g.left,g.rangeLeft,2,'left tracks');near(g.right,g.rangeRight,2,'right tracks');near(g.left,g.graphLeft,2,'left graph');near(g.right,g.graphRight,2,'right graph');}
  await p.uncheck('#loop-range'); await p.uncheck('#preserve-pitch');
  await p.click('#all'); await set('seek',0); await aligned();
  for(const rate of [.25,.5,.75,1,1.5,2]){
   await set('seek',0); await p.selectOption('#speed',String(rate));
   await p.click('#play'); await p.waitForTimeout(100);
   const a=await clock(), start=Date.now();
   await p.waitForTimeout(400);
   const b=await clock(), elapsed=(Date.now()-start)/1000;
   await p.click('#play');
   near(b-a,elapsed*rate,.10+rate*.08,`rate ${rate}`);
   assert.ok(b>a,`clock advances at ${rate}`); await aligned();
   console.log(`Rate ${rate}: PASS`);
  }
  await set('seek',0); await p.selectOption('#speed','0.25'); await p.click('#play'); await p.waitForTimeout(250);
  const before=await clock(); await p.selectOption('#speed','1'); const after=await clock();
  near(after,before,.15,'rate change continuity'); await p.waitForTimeout(250); assert.ok(await clock()>after); await p.click('#play');
  console.log('Rate change: PASS');
  await p.click('#all'); await set('seek',0); await set('range-start',.4);
  let s=await state(); near(s.lo,.4,.001,'left handle');near(s.t,.4,.002,'clamp left'); await aligned();
  await set('seek',1.8); await set('range-end',1.4); s=await state();near(s.hi,1.4,.001,'right handle');near(s.t,1.4,.002,'clamp right'); await aligned();
  async function guides(){const s=await state();assert.ok(await p.locator('#zoom-guides').isVisible());near(+(await p.getAttribute('#guide-start','x2')),100*s.lo/s.full,.01,'left guide');near(+(await p.getAttribute('#guide-end','x2')),100*s.hi/s.full,.01,'right guide');}
  await guides();
  const selection=await p.locator('#range-selection').boundingBox(), track=await p.locator('#range-track').boundingBox();
  await p.mouse.move(selection.x+selection.width/2,selection.y+selection.height/2); await p.mouse.down(); await p.mouse.move(selection.x+selection.width/2+track.width*.1,selection.y+selection.height/2,{steps:10}); await p.mouse.up();
  s=await state();near(s.lo,.6,.03,'drag start');near(s.hi,1.6,.03,'drag end');await aligned();await guides();
  await p.click('#plus');s=await state();near(s.hi-s.lo,.5,.03,'zoom in');await aligned();await guides();
  await p.click('#minus');s=await state();near(s.hi-s.lo,1,.03,'zoom out');await aligned();
  await p.click('#all');s=await state();near(s.lo,0,.001,'fit start');near(s.hi,s.full,.001,'fit end');assert.ok(!(await p.locator('#zoom-guides').isVisible()));await aligned();
  await set('seek',s.full-.15);await p.selectOption('#speed','1');await p.click('#play');await p.waitForFunction(()=>document.querySelector('#play').textContent==='▶');near(await clock(),s.full,.002,'end clock');await aligned();
  // Exercise both playback implementations, including full-range loops.
  const playing=()=>p.$eval('#play',e=>e.textContent!=='▶');
  const stopped=()=>p.waitForFunction(()=>document.querySelector('#play').textContent==='▶');
  async function region(partial){
   await p.click('#all');
   if(partial){await set('range-start',.4);await set('range-end',1.4);}
   return state();
  }
  for(const preserve of [false,true]){
   await p.locator('#preserve-pitch').setChecked(preserve);
   await p.selectOption('#speed','0.5');
   for(const partial of [false,true]){
    const r=await region(partial);
    await p.check('#loop-range');await set('seek',r.hi-.15);await p.click('#play');
    await p.waitForFunction(({lo,hi})=>{const t=parseFloat(document.querySelector('#clock').value);return t>=lo-.002&&t<lo+(hi-lo)*.6&&document.querySelector('#play').textContent!=='▶';},r);
    await p.waitForTimeout(150);assert.ok(await playing());
    let q=await state();near(q.lo,r.lo,.001,'loop left');near(q.hi,r.hi,.001,'loop right');await aligned();
    await p.click('#play');await p.uncheck('#loop-range');await set('seek',r.hi-.15);await p.click('#play');await stopped();near(await clock(),r.hi,.002,'nonloop end');await aligned();
    console.log(`Pitch ${preserve}, ${partial?'partial':'full'} loop / stop: PASS`);
   }
  }
  await region(true);await p.check('#loop-range');await p.uncheck('#preserve-pitch');await set('seek',.5);await p.click('#play');await p.waitForTimeout(150);
  const t0=await clock();await p.check('#preserve-pitch');near(await clock(),t0,.15,'pitch switch continuity');await p.waitForTimeout(200);assert.ok(await playing());await p.uncheck('#preserve-pitch');assert.ok(await playing());await p.click('#play');
  console.log('Pitch switch during playback: PASS');
  await set('seek',.8);
  for(const width of [1920,1280,1000,1600]){
   await p.setViewportSize({width,height:900});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await aligned();await guides();
   console.log(`Resize ${width}: PASS`);
  }
  assert.equal(await p.innerText('#status'),'');
  assert.deepEqual(errors,[]); console.log(`${engine}: ALL PASS`);
 }finally{await browser.close();}
}
(async()=>{for(const e of process.argv.slice(2).length?process.argv.slice(2):['chromium','webkit'])await run(e);})().catch(e=>{console.error(e);process.exitCode=1;});
