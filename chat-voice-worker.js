import {VOICE,voicePack,resamplePCM} from './chat-voice-core.mjs';
import {createTinyEngine} from './tinyasr-engine.mjs';
let engine=null,loaded=null,busy=false;
const local=(name)=>new URL('./vendor/tinyasr/'+name,import.meta.url);
const emit=(type,payload={})=>postMessage({type,...payload});
const LIMIT=55*1024*1024;
async function unpack(buffer) {
  const view=new Uint8Array(buffer);
  if(view[0]!==0x1f||view[1]!==0x8b)throw Error('Expected a gzip-compressed model');
  const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}
async function download(url,max,expected,cacheName=null){
  let cache;
  if(cacheName){try{cache=await caches.open(cacheName);const hit=await cache.match(url);if(hit){const cached=await hit.arrayBuffer();if(cached.byteLength>0&&cached.byteLength<=max){emit('progress',{loaded:cached.byteLength,total:cached.byteLength});return {buffer:cached,cache};}await cache.delete(url);}}catch{cache=null;}}
  const same=new URL(url).origin===self.location.origin;
  const response=await fetch(url,{credentials:same?'same-origin':'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('Download failed ('+response.status+')');
  const total=Number(response.headers.get('Content-Length'))||expected||0;
  if(total>max)throw Error('Model exceeds download limit');
  if(!response.body){const buffer=await response.arrayBuffer();if(buffer.byteLength>max)throw Error('Model exceeds download limit');return {buffer,cache};}
  const reader=response.body.getReader(),chunks=[];let loaded=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;loaded+=value.byteLength;if(loaded>max)throw Error('Model exceeds download limit');chunks.push(value);emit('progress',{loaded,total});}}
  finally{try{await reader.cancel();}catch{}reader.releaseLock();}
  const array=new Uint8Array(loaded);let offset=0;for(const c of chunks){array.set(c,offset);offset+=c.byteLength;}
  return {buffer:array.buffer,cache};
}
self.onmessage=async ({data})=>{
  if(busy)return;
  busy=true;let pack,cache,url;
  try{
    if(data.type==='load'){
      pack=voicePack(data.locale);url=pack.url;
      if(loaded===pack.id&&engine){emit('ready',{pack:loaded});return;}
      if(engine)engine.release();engine=null;loaded=null;
      emit('stage',{stage:'runtime'});
      const wasm=await download(local('tinyasr.wasm').href,3*1024*1024,900000);
      const vad=await download(local('silero_vad.onnx.gz').href,4*1024*1024,1940000);
      emit('stage',{stage:'model'});
      const result=await download(url,LIMIT,Math.round(pack.sizeMB*1e6),VOICE.cache);
      cache=result.cache;
      emit('stage',{stage:'initialize'});
      engine=createTinyEngine(wasm.buffer);
      engine.load(await unpack(result.buffer),await unpack(vad.buffer));
      loaded=pack.id;
      // Cache only a complete pack that TinyASR actually accepted. No recordings are stored.
      if(cache){try{await cache.put(url,new Response(result.buffer,{headers:{'Content-Type':'application/gzip'}}));}catch{}}
      emit('ready',{pack:loaded});
    }else if(data.type==='recognize'){
      pack=voicePack(data.locale);
      if(!engine||loaded!==pack.id)throw Error('Selected speech model is not loaded');
      if(!(data.pcm instanceof Float32Array)||data.pcm.length>Math.ceil(data.rate*VOICE.maxSeconds))throw Error('Invalid recording');
      const pcm=resamplePCM(data.pcm,data.rate);
      const transcript=engine.transcribe(pcm,pack.lang,value=>emit('recognizing',{value}));
      emit('transcript',{text:transcript});
    }
  }catch(error){
    if(data.type==='load'){if(cache&&url)try{await cache.delete(url);}catch{};try{engine?.release();}catch{}engine=null;loaded=null;}
    emit('error',{phase:data.type,message:String(error?.message||error)});
  }finally{busy=false;}
};
