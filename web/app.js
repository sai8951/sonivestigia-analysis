import { text, LANGUAGE_CHANGE } from './language.js?v=gain1'
import { downloadWav, encodeWav } from './wav.js'
import { describe } from './metrics.js'
import { cursor, setup, show, playbackRange } from './plots.js?v=loop1'
let microphoneInput=false, resultReady=false
function refreshDownload(){
 const button=$('download-wav')
 button.hidden=!microphoneInput || !resultReady
 button.disabled=busy || button.hidden
}
const $=id=>document.getElementById(id)
const worker=new Worker('./worker.js',{type:'module'})
let audio,buffer,source,start,time=0,mode,busy=true,recording,stop,history=[]
let message='empty', detail=''
function status(key, suffix=''){
 message=key
 detail=suffix
 $('status').textContent=text(key)+suffix
}
function refreshLabels(){
  $('mic').dataset.active=String(Boolean(recording))
  const label=$('mic-label')
  label.dataset.i18n=recording ? 'stopMic' : 'startMic'
  label.textContent=text(label.dataset.i18n)
  status(message,detail)
}
document.addEventListener(LANGUAGE_CHANGE,refreshLabels)
function lock(value){
 busy=value
 refreshDownload()
 for(const id of ['pick','mic','batch','stream'])$(id).disabled=value
}
function fail(e){
 console.error(e)
 stop?.(true)
 lock(false)
 status('error',' · '+e)
}
worker.onerror=e=>fail(e.message)
worker.onmessage=({data:r})=>{
 if(r.error)return fail(r.error)
 if(r.values){
   const pcm=buffer.getChannelData(0)
   $('controls').hidden=false
   show(pcm,buffer.sampleRate,r.values)
   cursor(time)
   history.push(describe(mode,r,buffer.duration))
   $('metrics').textContent=history.join('\n\n')
   $('controls').hidden=false
   resultReady=true
 }
 lock(false)
 status('empty')
}
function send(cmd,pcm){
 worker.postMessage({cmd,pcm,rate:buffer?.sampleRate??audio?.sampleRate})
}
function analyze(kind){
 pause()
 lock(true)
 mode=kind
 status('analyzing')
 const x=buffer.getChannelData(0)
 if(kind==='Batch')send('batch',x)
 else{
   send('begin')
   for(let i=0;i<x.length;i+=4096)send('push',x.slice(i,i+4096))
   send('end')
 }
}
let animation, playbackRate=1, playbackOffset=0
let mediaPlayer, mediaSource, mediaUrl, mediaBuffer, mediaKey, mediaStart=0
let playbackGain, gainDb=0
const MIN_GAIN_DB=-24, MAX_GAIN_DB=24, GAIN_STEP_DB=3
const gainLinear=db=>10**(db/20)
function gainNode(){
 if(!playbackGain){
   playbackGain=audio.createGain()
   playbackGain.gain.value=gainLinear(gainDb)
   playbackGain.connect(audio.destination)
 }
 return playbackGain
}
function setGain(db){
 gainDb=Math.min(MAX_GAIN_DB,Math.max(MIN_GAIN_DB,db))
 const label=(gainDb>0?'+':'')+gainDb+' dB'
 $('gain-reset').textContent=label
 $('gain-value').textContent=label
 $('gain-down').disabled=gainDb===MIN_GAIN_DB
 $('gain-up').disabled=gainDb===MAX_GAIN_DB
 if(playbackGain){
   const now=audio.currentTime, param=playbackGain.gain
   param.cancelScheduledValues(now)
   param.setTargetAtTime(gainLinear(gainDb),now,.005)
 }
}
let activeRange
function releaseMedia(){
 if(mediaPlayer){mediaPlayer.pause();mediaPlayer.removeAttribute('src');mediaPlayer.load()}
 if(mediaSource){mediaSource.disconnect();mediaSource=null}
 if(mediaUrl)URL.revokeObjectURL(mediaUrl)
 mediaPlayer=mediaUrl=mediaBuffer=mediaKey=null
}
function bounds(){
 const r=playbackRange(), rate=buffer.sampleRate
 const first=Math.min(buffer.length-1,Math.max(0,Math.round(r.left*rate)))
 const last=Math.min(buffer.length,Math.max(first+1,Math.round(r.right*rate)))
 return {left:first/rate,right:last/rate,first,last,loop:$('loop-range').checked}
}
function pitchPlayer(r){
 const key=r.first+':'+r.last
 if(mediaBuffer!==buffer||mediaKey!==key){
   releaseMedia()
   mediaPlayer=new Audio()
   mediaPlayer.preload='auto'
   mediaUrl=URL.createObjectURL(new Blob([encodeWav(buffer.getChannelData(0).subarray(r.first,r.last),buffer.sampleRate)],{type:'audio/wav'}))
   mediaSource=audio.createMediaElementSource(mediaPlayer)
   mediaSource.connect(gainNode())
   mediaPlayer.src=mediaUrl
   mediaBuffer=buffer;mediaKey=key;mediaStart=r.left
 }
 return mediaPlayer
}
function playbackTime(){
 const r=activeRange
 if(source===mediaPlayer && source)return Math.min(r.right,mediaStart+source.currentTime)
 const t=playbackOffset+(audio.currentTime-start)*playbackRate
 return r.loop?r.left+((t-r.left)%(r.right-r.left)):Math.min(r.right,t)
}
function tick(){
 if(!source)return
 time=playbackTime()
 display()
 animation=requestAnimationFrame(tick)
}
function display(){
 $('clock').value=time.toFixed(3)+' / '+buffer.duration.toFixed(2)+' s'
 cursor(time)
}
function pause(update=true){
 cancelAnimationFrame(animation)
 if(source){
   time=playbackTime()
   const previous=source
   source=null
   previous.onended=null
   if(previous===mediaPlayer){previous.pause();previous.onerror=null}
   else {previous.stop();previous.disconnect()}
   if(update)display()
 }
 $('play').textContent='▶'
}
function play(){
 if(!buffer||$('controls').hidden)return
 const r=activeRange=bounds()
 if(time<r.left||time>=r.right)time=r.left
 const ended=player=>{if(source!==player)return;if(player!==mediaPlayer)player.disconnect();source=null;cancelAnimationFrame(animation);time=r.right;display();pause()}
 const resumed=audio.resume()
 if($('preserve-pitch').checked && playbackRate!==1){
   const player=pitchPlayer(r)
   player.preservesPitch=true
   player.webkitPreservesPitch=true
   player.playbackRate=playbackRate
   player.loop=r.loop
   player.currentTime=time-r.left
   source=player
   player.onended=()=>ended(player)
   const failed=e=>{if(source!==player)return;pause();status('error',' · '+e)}
   player.onerror=()=>failed(player.error?.message||'Media playback failed')
   $('play').textContent='Ⅱ'
   resumed.catch(failed)
   player.play().catch(failed)
   tick()
   return
 }
 const player=source=audio.createBufferSource()
 player.buffer=buffer
 player.playbackRate.value=playbackRate
 player.loop=r.loop
 player.loopStart=r.left;player.loopEnd=r.right
 player.connect(gainNode())
 player.onended=()=>ended(player)
 resumed.catch(e=>{if(source===player){pause();status('error',' · '+e)}})
 playbackOffset=time
 start=audio.currentTime
 if(r.loop)player.start(start,time)
 else player.start(start,time,r.right-time)
 $('play').textContent='Ⅱ'
 tick()
}
function seek(t){
 if(!buffer||$('controls').hidden)return
 const playing=Boolean(source)
 pause(false)
 const r=bounds()
 time=Math.max(r.left,Math.min(t,r.right))
 display()
 if(playing&&time<r.right)play()
}
function changeRange(){
 if(!buffer||$('controls').hidden)return
 const playing=Boolean(source)
 pause(false)
 const r=bounds()
 time=Math.max(r.left,Math.min(time,r.right))
 display()
 if(playing)play()
}
function begin(){
 pause()
 releaseMedia()
 lock(true)
 audio??=new AudioContext()
 setGain(0)
 return audio.resume()
}
function info(name,channels,extra=''){
 history=[]
 $('metrics').textContent=''
 $('name').textContent=name
 $('input').textContent='PCM · '+buffer.sampleRate+' Hz · '+channels+' ch · '+buffer.duration.toFixed(5)+' s\n'+extra
 $('info').hidden=false
 time=0
 display()
}
async function load(file){
 if(!file||busy)return
 try{
   await begin()
   microphoneInput=false
   resultReady=false
   refreshDownload()
   status('readingAudio')
   const bytes=await file.arrayBuffer()
   const view=new DataView(bytes)
   const wav=bytes.byteLength>=28&&view.getUint32(0)===0x52494646&&view.getUint32(8)===0x57415645&&view.getUint32(12)===0x666d7420
   const rate=wav?view.getUint32(24,true):audio.sampleRate
   const originalChannels=wav?view.getUint16(22,true):null
   const decoded=await new OfflineAudioContext(1,1,rate).decodeAudioData(bytes)
   const n=decoded.numberOfChannels
   const channels=Array.from({length:n},(_,i)=>decoded.getChannelData(i))
   buffer=audio.createBuffer(1,decoded.length,decoded.sampleRate)
   const x=buffer.getChannelData(0)
   for(let i=0;i<x.length;i++){
     let sum=0
     for(const c of channels)sum+=c[i]
     x[i]=sum/n
   }
   $('controls').hidden=true
   info(file.name,n,wav?'WAV fmt · '+rate+' Hz · '+originalChannels+' ch':'Original Hz / ch · ?')
   analyze('Batch')
 }catch(e){fail(e)}
}
async function mic(){
 if(recording)return stop(false)
 let media
 try{
   await begin()
   microphoneInput=false
   resultReady=false
   refreshDownload()
   media=await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,noiseSuppression:false,echoCancellation:false}})
   await audio.audioWorklet.addModule('./capture.js')
   const track=media.getAudioTracks()[0], settings=track.getSettings()
   const extra='MediaStreamTrack\n'+['sampleRate','channelCount','autoGainControl','noiseSuppression','echoCancellation'].map(k=>k+' = '+(settings[k]??'?')).join('\n')
   const input=audio.createMediaStreamSource(media)
   const node=new AudioWorkletNode(audio,'capture')
   const chunks=[]
   let length=0,channels=0
   mode='Live Stream · 4096'
   $('controls').hidden=$('info').hidden=true
   worker.postMessage({cmd:'begin',rate:audio.sampleRate})
   stop=abort=>{
     recording=false
     $('mic').disabled=true
     track.stop()
     if(abort){
       node.port.onmessage=null
       input.disconnect();node.disconnect()
       stop=null
     }else node.port.postMessage('stop')
     refreshLabels()
   }
   track.onended=()=>stop?.(false)
   node.port.onmessage=({data})=>{
     if(typeof data==='number'){channels=data;return}
     if(data){
       chunks.push(data)
       length+=data.length
       send('push',data)
       status('empty','● '+(length/audio.sampleRate).toFixed(1)+' s')
       return
     }
     input.disconnect();node.disconnect()
     stop=null
     if(!length)return fail('No PCM')
     buffer=audio.createBuffer(1,length,audio.sampleRate)
     let offset=0
     for(const block of chunks){buffer.copyToChannel(block,0,offset);offset+=block.length}
     microphoneInput=true
     info('Microphone',channels,extra)
     status('analyzing')
     send('end')
   }
   input.connect(node).connect(audio.destination)
   recording=true
   $('mic').disabled=false
   refreshLabels()
 }catch(e){media?.getTracks().forEach(t=>t.stop());fail(e)}
}
setup(seek,changeRange)
$('pick').onclick=()=>$('file').click()
$('file').onchange=e=>{load(e.target.files[0]);e.target.value=''}
$('drop').ondragover=e=>e.preventDefault()
$('drop').ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0])}
$('mic').onclick=mic
$('batch').onclick=()=>analyze('Batch')
$('stream').onclick=()=>analyze('Stream')
$('download-wav').onclick=()=>{
 if(!microphoneInput || !resultReady || busy || !buffer)return
 try{downloadWav(buffer.getChannelData(0),buffer.sampleRate)}catch(e){fail(e)}
}
$('play').onclick=()=>source?pause():play()
$('gain-down').onclick=()=>setGain(gainDb-GAIN_STEP_DB)
$('gain-up').onclick=()=>setGain(gainDb+GAIN_STEP_DB)
$('gain-reset').onclick=()=>setGain(0)
setGain(0)
$('seek').oninput=e=>seek(+e.target.value)
$('speed').onchange=e=>{
 const playing=Boolean(source)
 if(playing)pause()
 playbackRate=Number(e.target.value)
 if(playing&&time<buffer.duration)play()
}
$('loop-range').onchange=changeRange
$('preserve-pitch').onchange=()=>{
 const playing=Boolean(source)
 if(playing){pause();if(time<buffer.duration)play()}
}
lock(true)
status('loadingEngine')
send('ready')
