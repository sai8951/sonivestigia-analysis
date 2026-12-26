// IEEE float WAV, mono, little endian; no normalization or quantization.
export function encodeWav(pcm, rate) {
  const bytes = pcm.length * 4;
  if (!Number.isInteger(rate) || rate <= 0 || rate > 0x3fffffff || bytes > 0xffffffff - 48) throw new RangeError('WAV size or sample rate out of range');
  const buffer = new ArrayBuffer(56 + bytes);
  const v = new DataView(buffer);
  const tag = (offset, value) => { for (let i=0;i<4;i++) v.setUint8(offset+i,value.charCodeAt(i)); };
  const u32 = (offset,value) => v.setUint32(offset,value,true);
  const u16 = (offset,value) => v.setUint16(offset,value,true);
  tag(0,'RIFF'); u32(4,48+bytes); tag(8,'WAVE');
  tag(12,'fmt '); u32(16,16); u16(20,3); u16(22,1);
  u32(24,rate); u32(28,rate*4); u16(32,4); u16(34,32);
  tag(36,'fact'); u32(40,4); u32(44,pcm.length);
  tag(48,'data'); u32(52,bytes);
  for(let i=0;i<pcm.length;i++) v.setFloat32(56+i*4,pcm[i],true);
  return buffer;
}
export function downloadWav(pcm, rate) {
  const blob = new Blob([encodeWav(pcm,rate)],{type:'audio/wav'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href=url;
  a.download='sonivestigia-mic-'+new Date().toISOString().replace(/[:.]/g,'-')+'.wav';
  document.body.append(a);
  try { a.click(); } finally { a.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000); }
}
