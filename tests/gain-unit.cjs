const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const els=new Map();
const $=id=>{if(!els.has(id))els.set(id,{value:'',checked:false,hidden:false,dataset:{}});return els.get(id)};
const connected=[];
class Node {
 constructor(){this.gain={value:1,cancelScheduledValues(){},setTargetAtTime(v){this.value=v}};this.playbackRate={value:1};}
 connect(to){this.target=to;connected.push(this);return to}
 disconnect(){this.target=null}
 start(){this.started=true}
 stop(){this.stopped=true}
}
class AudioContext {
 constructor(){this.destination={};this.currentTime=1;}
 resume(){return Promise.resolve()}
 createGain(){return new Node()}
 createBufferSource(){return new Node()}
 createMediaElementSource(element){const n=new Node();n.element=element;return n}
}
class Audio {
 constructor(){this.currentTime=0}
 play(){this.played=true;return Promise.resolve()}
 pause(){this.played=false}
 load(){}
 removeAttribute(){}
}
const sandbox={document:{getElementById:$,addEventListener(){}},Worker:class{postMessage(){}},AudioContext,Audio,Blob,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},console,requestAnimationFrame:()=>1,cancelAnimationFrame(){},setup(){},cursor(){},playbackRange:()=>({left:0,right:2}),text:k=>k,LANGUAGE_CHANGE:'languagechange',encodeWav:p=>p,connected,assert};
const code=fs.readFileSync('web/app.js','utf8').replace(/^import .*$/gm,'');
vm.createContext(sandbox);vm.runInContext(code,sandbox);
vm.runInContext(`
 audio=new AudioContext()
 const original=new Float32Array([.1,.2,.1,.2])
 buffer={sampleRate:2, length:4, duration:2,getChannelData:()=>original}
 assert.equal($('gain-reset').textContent,'0 dB')
 for(let i=0;i<20;i++)$('gain-up').onclick()
 assert.equal(gainDb,24);assert.equal($('gain-up').disabled,true)
 for(let i=0;i<30;i++)$('gain-down').onclick()
 assert.equal(gainDb,-24);assert.equal($('gain-down').disabled,true)
 $('gain-reset').onclick();assert.equal(gainDb,0)
 $('gain-up').onclick();$('gain-up').onclick()
 play()
 const first=source
 assert.equal(first.target,playbackGain)
 assert.equal(playbackGain.target,audio.destination)
 assert.equal(playbackGain.gain.value,10**(.3))
 $('gain-down').onclick()
 assert.equal(source,first);assert.equal(playbackGain.gain.value,10**(.15))
 pause()
 assert.equal(first.target,null)
 playbackRate=.5;$('preserve-pitch').checked=true
 play()
 const media=source, node=mediaSource
 assert.equal(node.element,media);assert.equal(node.target,playbackGain)
 $('gain-up').onclick()
 assert.equal(source,media);assert.equal(playbackGain.gain.value,10**(.3))
 pause();play()
 assert.equal(source,media);assert.equal(mediaSource,node)
 begin()
 assert.equal(node.target,null);assert.equal(mediaSource,null)
 assert.equal(gainDb,0);assert.equal(playbackGain.gain.value,1)
 assert.deepEqual(Array.from(original),Array.from(new Float32Array([.1,.2,.1,.2])))
`,sandbox);
console.log('Gain limits, routing, reset, playback continuity and PCM isolation: PASS (mock Web Audio)');
