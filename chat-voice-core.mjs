// Only the explicitly selected speech-language pack is downloaded.
export const VOICE = Object.freeze({
  revision:'0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239',
  runtimeRevision:'c2e03f26442ab2e4b9e14c3919a85eede2f86d84',
  cache:'nexus-tinyasr-v10-0b8ad96',
  sampleRate:16000,
  maxSeconds:60,
  beam:4,
});
const PACKS = {
  en:['en-ru-uk',33.4,'en'], ru:['en-ru-uk',33.4,'ru'], uk:['en-ru-uk',33.4,'uk'],
  fa:['fa',35.8,'fa'], ar:['ar',31.3,'ar'], bn:['bn',35.8,'bn'],
  ur:['hi-mr-ur',31.8,'ur'], hi:['hi-mr-ur',31.8,'hi'],
  tr:['tr-az',31.3,'tr'], de:['fr-de',32.3,'de'], fr:['fr-de',32.3,'fr'],
  es:['en-es-it-pt',32.2,'es'], it:['en-es-it-pt',32.2,'it'], pt:['en-es-it-pt',32.2,'pt'],
  nl:['nl-sv-no-da-is-af',38.3,'nl'], pl:['pl-cs-sk',31.8,'pl'],
  'zh-CN':['zh',37.2,'zh-Hans'], ja:['ja',38.8,'ja'], ko:['ko',37.8,'ko'], id:['id-ms',31.3,'id'],
};
export const voiceLanguages=Object.freeze(Object.keys(PACKS));
export function voicePack(locale) {
  const row=Object.hasOwn(PACKS,locale)?PACKS[locale]:null;
  if(!row)throw new Error('Unsupported speech language');
  return {id:row[0],sizeMB:row[1],lang:row[2],url:'https://huggingface.co/TelegramMessenger/TinyASR/resolve/'+VOICE.revision+'/models/'+row[0]+'.tzf.gz'};
}
// Capture is bounded and resampled to the mono float PCM expected by tinyasr.
export function mergePCM(chunks, maxSamples) {
  const n=Math.min(maxSamples,chunks.reduce((sum,a)=>sum+a.length,0)), out=new Float32Array(n);
  let at=0;for(const chunk of chunks){if(at>=n)break;const take=chunk.subarray(0,n-at);out.set(take,at);at+=take.length;}return out;
}
const sample=(v)=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0;
export function resamplePCM(input, rate, target=VOICE.sampleRate) {
  if(!(input instanceof Float32Array) || !Number.isFinite(rate) || rate<8000 || rate>384000 || target<8000)throw Error('Invalid PCM');
  if(rate===target)return Float32Array.from(input,sample);
  const ratio=rate/target, n=Math.floor(input.length/ratio), out=new Float32Array(n);
  for(let i=0;i<n;i++){
    const start=i*ratio,end=Math.min(input.length,(i+1)*ratio);
    if(ratio<1){const at=Math.floor(start),f=start-at;out[i]=sample(input[at])*(1-f)+sample(input[Math.min(at+1,input.length-1)])*f;continue;}
    let sum=0;
    for(let j=Math.floor(start);j<end;j++){sum+=sample(input[j])*Math.max(0,Math.min(end,j+1)-Math.max(start,j));}
    out[i]=sum/(end-start);
  }
  return out;
}
export function wordsToText(words) {
  let text='';
  for(const word of words){
    if(typeof word?.text!=='string' || !word.text)continue;
    if(/^\n+$/.test(word.text)){text+=word.text;continue;}
    text+=(text&&!/\s$/.test(text)&&!word.join?' ':'')+word.text;
  }
  return text.trim();
}
export function appendTranscript(draft, transcript, limit=3200){
  const current=String(draft), addition=String(transcript).trim();
  if(!addition)return {text:current,truncated:false};
  const prefix=current+(current&&!/\s$/.test(current)?' ':'');
  const next=prefix+addition;
  return {text:next.slice(0,limit).replace(/[\uD800-\uDBFF]$/,''),truncated:next.length>limit};
}
