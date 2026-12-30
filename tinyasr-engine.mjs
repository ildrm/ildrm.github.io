// Thin browser/Node adapter for the upstream tinyasr v10 C ABI, Apache-2.0.
// Upstream reference: github.com/dkaraush/tinyasr (pinned revision in chat-voice-core.mjs).
import {VOICE,wordsToText} from './chat-voice-core.mjs';
export function createTinyEngine(wasm) {
  const instance=new WebAssembly.Instance(new WebAssembly.Module(wasm),{env:{now:()=>performance.now()/1000}});
  const x=instance.exports;
  if(x.tinyasr_version()!==10)throw Error('Incompatible TinyASR runtime');
  let model=0, active=false;
  const bytes=()=>new Uint8Array(x.memory.buffer);
  const alloc=n=>{const p=x.tinyasr_alloc(n);if(!p&&n)throw Error('TinyASR memory allocation failed');return p;};
  function cString(p, bound=4*1024*1024) {
    if(!p)return '';
    const m=bytes(), limit=Math.min(m.length,p+bound);let end=p;
    while(end<limit&&m[end])end++;
    if(end===limit)throw Error('Invalid TinyASR string');
    return new TextDecoder().decode(m.subarray(p,end));
  }
  function put(buffer){const b=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer);const p=alloc(b.length);bytes().set(b,p);return [p,b.length];}
  const free=pair=>{if(pair?.[0])x.tinyasr_dealloc(pair[0],pair[1]);};
  function release(){if(active)throw Error('Recognition is active');if(model)x.tinyasr_free(model);model=0;}
  return {
    load(weights,vad){
      release();
      let a,v,e;
      try{a=put(weights);v=put(vad);e=alloc(512);bytes().fill(0,e,e+512);
        model=x.tinyasr_load(a[0],a[1],v[0],v[1],e,512);
        if(!model)throw Error(cString(e,512)||'TinyASR could not load the selected model');
      }finally{free(a);free(v);if(e)x.tinyasr_dealloc(e,512);}
    },
    transcribe(pcm,lang,onProgress=()=>{}){
      if(!model||active)throw Error('TinyASR is not ready');
      if(!(pcm instanceof Float32Array)||pcm.length>VOICE.maxSeconds*VOICE.sampleRate||!pcm.length)throw Error('Invalid recording length');
      active=true;let f=0,l,e,p=0;const words=[];
      const drain=()=>{for(let r;(r=x.tinyasr_file_next(f));){const result=JSON.parse(cString(r));if(!Array.isArray(result))throw Error('Invalid TinyASR transcript');words.push(...result);}};
      try{
        l=put(new TextEncoder().encode(lang+'\0'));e=alloc(512);bytes().fill(0,e,e+512);
        f=x.tinyasr_file_new(model,l[0],VOICE.beam,e,512);
        if(!f)throw Error(cString(e,512)||'TinyASR could not start recognition');
        // Feed the full-context recognizer five seconds at a time.
        const chunk=80000;p=alloc(chunk*4);
        for(let off=0;off<pcm.length;off+=chunk){
          const a=pcm.subarray(off,off+chunk);new Float32Array(x.memory.buffer,p,a.length).set(a);
          x.tinyasr_file_push(f,p,a.length);drain();onProgress(Math.min(.95,(off+a.length)/pcm.length*.95));
        }
        x.tinyasr_file_finish(f);drain();onProgress(1);
        return wordsToText(words);
      }finally{if(f)x.tinyasr_file_free(f);if(p)x.tinyasr_dealloc(p,80000*4);free(l);if(e)x.tinyasr_dealloc(e,512);active=false;}
    },
    release,
  };
}
