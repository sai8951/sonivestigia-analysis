const pw = require('playwright');
const assert = require('node:assert/strict');
const near = (a,b,t,msg) => assert.ok(Math.abs(a-b)<=t, `${msg}: ${a} vs ${b}`);
async function run(engine){
 const browser=await pw[engine].launch(engine==='chromium'?(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'}):{});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(30000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const original=AudioContext.prototype.createGain;
   AudioContext.prototype.createGain=function(){
    const node=original.call(this),analyser=this.createAnalyser();
    node.connect(analyser);
    window.gainProbe={node,analyser};
    return node;
   };
   const post=Worker.prototype.postMessage;
   Worker.prototype.postMessage=function(data,...args){
    if(data.cmd==='batch'&&data.pcm)window.lastBatchPCM=Array.from(data.pcm);
    return post.call(this,data,...args);
   };
  });
  await p.goto('http://127.0.0.1:8147/');
  await p.waitForSelector('#pick:enabled');
  async function load(){
   await p.setInputFiles('#file','build/test.wav');
   await p.waitForSelector('#controls:visible');
   await p.waitForSelector('#pick:enabled');
   assert.equal(await p.innerText('#status'),'');
  }
  await load();
  const initialPCM=await p.evaluate(()=>window.lastBatchPCM);
  const label=()=>p.innerText('#gain-reset');
  const click=id=>p.click('#gain-'+id);
  assert.equal(await label(),'0 dB');
  await p.click('#en');
  assert.equal(await p.getAttribute('#gain-up','aria-label'),'Increase playback gain by 3 dB');
  await p.click('#ja');
  assert.equal(await p.getAttribute('#gain-up','aria-label'),'再生音量を3 dB上げる');
  assert.ok(await p.locator('#gain-up').boundingBox().then(b=>b.width>=44&&b.height>=44));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // The zoom buttons must stay on one row, regardless of toolbar wrapping.
  for(const lang of ['ja','en']){
   await p.click('#'+lang);
   for(const width of [390, 768, 1000, 1260, 1600]){
    await p.setViewportSize({width,height:844});
    const boxes=await Promise.all(['minus','plus','all'].map(id=>p.locator('#'+id).boundingBox()));
    assert.ok(boxes.every(Boolean));
    for(const box of boxes)near(box.y,boxes[0].y,1,'zoom button row');
   }
  }
  await p.setViewportSize({width:390,height:844});
  await p.click('#ja');
  console.log('Zoom control group stays together: PASS');
  for(let i=0;i<8;i++)await click('up');
  assert.equal(await label(),'+24 dB');assert.ok(await p.locator('#gain-up').isDisabled());
  for(let i=0;i<16;i++)await click('down');
  assert.equal(await label(),'-24 dB');assert.ok(await p.locator('#gain-down').isDisabled());
  await click('reset');assert.equal(await label(),'0 dB');
  console.log('Gain controls and mobile layout: PASS');
  await p.selectOption('#speed','0.5');
  await p.check('#loop-range');
  const rms=()=>p.evaluate(()=>{
   const a=window.gainProbe.analyser,x=new Float32Array(a.fftSize);
   a.getFloatTimeDomainData(x);
   return Math.sqrt(x.reduce((s,y)=>s+y*y,0)/x.length);
  });
  for(const preserve of [false,true]){
   await p.locator('#preserve-pitch').setChecked(preserve);
   await p.click('#all');await click('reset');
   await p.click('#play');
   await p.waitForFunction(()=>{const a=window.gainProbe?.analyser;if(!a)return false;const x=new Float32Array(a.fftSize);a.getFloatTimeDomainData(x);return x.some(y=>Math.abs(y)>.001);});
   await p.waitForTimeout(200);
   const a=await rms(),t=await p.$eval('#clock',e=>parseFloat(e.value));
   await click('up');await click('up');await p.waitForTimeout(200);
   const b=await rms(),u=await p.$eval('#clock',e=>parseFloat(e.value));
   near(b/a,10**(.3),.35,'actual RMS gain ratio (+6 dB)');
   assert.ok(u>t,'playback does not restart on gain change');
   assert.equal(await p.innerText('#play'),'Ⅱ');
   await click('reset');await p.waitForTimeout(100);
   near((await rms())/a,1,.20,'actual RMS after reset');
   await p.click('#play');
   console.log(`Playback gain, preserve pitch ${preserve}: PASS`);
  }
  await click('up');await p.click('#batch');await p.waitForSelector('#pick:enabled');
  assert.deepEqual(await p.evaluate(()=>window.lastBatchPCM),initialPCM);
  assert.equal(await label(),'+3 dB');
  await load();
  assert.equal(await label(),'0 dB');
  assert.deepEqual(errors,[]);
  console.log('Original PCM unchanged and new recording resets gain: PASS');
 }finally{await browser.close()}
}
(async()=>{for(const e of process.argv.slice(2).length?process.argv.slice(2):['chromium','webkit'])await run(e)})().catch(e=>{console.error(e);process.exitCode=1});
