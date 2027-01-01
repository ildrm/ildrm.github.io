import {LANGUAGES,currentLanguage,tr} from './preferences.mjs';
import {VOICE,voicePack,mergePCM,appendTranscript} from './chat-voice-core.mjs';
import {MAX_INPUT} from './chat-core.mjs';

export function installVoiceUI({prompt,onDraft}) {
  const $=id=>document.getElementById(id);
  const e=Object.fromEntries(['voice-open','voice-dialog','voice-language','voice-estimate','voice-status','voice-detail','voice-progress','voice-bytes','voice-load','voice-record','voice-stop','voice-close','voice-delete-cache','voice-timer','voice-meter'].map(k=>[k,$(k)]));
  const dialog=e['voice-dialog'],lang=e['voice-language'];
  let chatState='consent',phase='idle',worker=null,loaded=null,recording=null,revision=0,disposed=false;
  let selectedVoice;
  try{selectedVoice=localStorage.getItem('nexus-voice-language');}catch{}
  for(const l of LANGUAGES){const o=document.createElement('option');o.value=l.code;o.textContent=l.name;o.lang=l.code;o.dir=l.dir;lang.append(o);}
  lang.value=LANGUAGES.some(l=>l.code===selectedVoice)?selectedVoice:currentLanguage().code;
  const supports=()=>Boolean(window.isSecureContext&&navigator.mediaDevices?.getUserMedia&&(window.AudioContext||window.webkitAudioContext)&&window.AudioWorkletNode&&window.Worker&&window.WebAssembly&&window.DecompressionStream);
  function status(value,detail=''){e['voice-status'].textContent=value;e['voice-detail'].textContent=detail;e['voice-detail'].hidden=!detail;}
  function progress(value=null,label=''){
    e['voice-progress'].hidden=value===null&&label==='';
    if(value===null)e['voice-progress'].removeAttribute('value');else e['voice-progress'].value=Math.max(0,Math.min(100,value));
    e['voice-bytes'].textContent=label;e['voice-bytes'].hidden=!label;
  }
  function meter(value=0){e['voice-meter'].value=Math.max(0,Math.min(1,value));}
  const busy=()=>['loading','permission','recording','transcribing','deleting'].includes(phase);
  function update(){
    const supported=supports(),pack=voicePack(lang.value);
    const ready=Boolean(worker&&loaded===pack.id);
    e['voice-open'].disabled=disposed||chatState==='loading'||chatState==='generating';
    lang.disabled=busy();
    e['voice-estimate'].textContent='~'+Math.ceil(pack.sizeMB+2.85)+' MB';
    e['voice-load'].hidden=ready||busy();
    e['voice-load'].disabled=!supported;
    e['voice-record'].hidden=!ready||busy();
    e['voice-record'].disabled=!supported;
    e['voice-stop'].hidden=phase!=='recording';
    e['voice-delete-cache'].disabled=busy()||!globalThis.caches;
    e['voice-timer'].hidden=phase!=='recording';
    e['voice-meter'].hidden=phase!=='recording';
    dialog.dataset.phase=phase;
  }
  function resetPanel(){
    phase=worker&&loaded===voicePack(lang.value).id?'ready':'idle';progress();meter();
    if(!supports())status('Voice input requires HTTPS, microphone access and a modern browser.');
    else if(phase==='ready')status('Voice model ready. Start recording.');
    else status('Load the voice model to enable microphone recording.');
    update();
  }
  function terminate(){if(worker){worker.terminate();worker=null;}loaded=null;}
  // Release tracks immediately; late permission results are rejected by revision.
  function cleanup(rec){
    if(!rec)return;
    clearTimeout(rec.timeout);clearInterval(rec.timer);
    if(rec.node){rec.node.port.onmessage=null;try{rec.node.disconnect();}catch{}}
    try{rec.source?.disconnect();}catch{}
    rec.stream?.getTracks().forEach(t=>t.stop());
    if(rec.context&&rec.context.state!=='closed')void rec.context.close().catch(()=>{});
    rec.chunks.length=0;
  }
  function cancelActive(){
    revision++;
    if(recording){const rec=recording;recording=null;rec.flush?.();cleanup(rec);}
    if(phase==='loading'||phase==='transcribing')terminate();
    resetPanel();
  }
  function close(){
    if(busy())cancelActive();
    if(dialog.open)dialog.close();
  }
  function open(){
    if(disposed||chatState==='loading'||chatState==='generating'||dialog.open)return;
    if(!selectedVoice){lang.value=currentLanguage().code;}
    resetPanel();dialog.showModal();
  }
  function error(message,detail=''){
    phase=loaded&&worker?'ready':'idle';progress();status(message,detail);update();
  }
  function requestWorker(){
    const w=new Worker(new URL('./chat-voice-worker.js',import.meta.url),{type:'module',name:'nexus-tinyasr'});
    w.onmessage=({data})=>{
      if(worker!==w||!dialog.open)return;
      if(data.type==='stage'&&phase==='loading'){
        const messages={runtime:'Preparing the voice runtime…',model:'Downloading the speech model…',initialize:'Initializing TinyASR on your device…'};
        status(messages[data.stage]||messages.runtime);progress(null,'');
      }else if(data.type==='progress'&&phase==='loading'){
        const loadedMB=(data.loaded/1e6).toFixed(1), totalMB=data.total?(data.total/1e6).toFixed(1):null;
        progress(data.total?100*data.loaded/data.total:null,totalMB?loadedMB+' / '+totalMB+' MB':loadedMB+' MB');
      }else if(data.type==='ready'&&phase==='loading'){
        loaded=data.pack;resetPanel();
      }else if(data.type==='recognizing'&&phase==='transcribing'){
        progress(data.value*100,Math.round(data.value*100)+'%');
      }else if(data.type==='transcript'&&phase==='transcribing'){
        const text=String(data.text||'').trim();resetPanel();
        if(!text){status('No speech was recognized. Try recording again.');return;}
        const result=appendTranscript(prompt.value,text,MAX_INPUT);
        prompt.value=result.text;
        prompt.dispatchEvent(new Event('input',{bubbles:true}));
        onDraft(result.truncated?'Transcript added; some text exceeded the message limit.':chatState==='ready'?'Transcript added. Review the text before sending.':'Transcript added to your draft. Load Qwen before sending.');
        close();
        if(!prompt.disabled)prompt.focus({preventScroll:true});
      }else if(data.type==='error'){
        if(data.phase==='load'){terminate();error('Voice model could not be loaded. Try again on a stable connection.',data.message);}
        else error('Transcription failed. Try recording again.',data.message);
      }
    };
    w.onerror=event=>{if(worker!==w)return;event.preventDefault();cancelActive();terminate();error('Voice runtime failed. Try loading it again.',event.message||'');};
    w.onmessageerror=()=>{if(worker===w){cancelActive();terminate();error('Voice runtime failed. Try loading it again.');}};
    return w;
  }
  function load(){
    if(!supports()||busy())return;
    terminate();phase='loading';status('Preparing the voice runtime…');progress(null,'');update();
    try{worker=requestWorker();worker.postMessage({type:'load',locale:lang.value});}
    catch(err){terminate();error('Voice runtime failed. Try loading it again.',String(err.message||err));}
  }
  function updateTime(rec){
    if(recording!==rec||phase!=='recording')return;
    const t=Math.max(0,Math.min(VOICE.maxSeconds,Math.floor((performance.now()-rec.start)/1000)));
    e['voice-timer'].textContent=(t===60?'1:00':'0:'+String(t).padStart(2,'0'))+' / 1:00';
  }
  async function start(){
    if(!supports()||phase!=='ready'||!worker||loaded!==voicePack(lang.value).id)return;
    const ticket=++revision, rec={context:null,stream:null,node:null,source:null,chunks:[],samples:0,rate:0,flush:null,timeout:null,timer:null,start:0,locale:lang.value};
    recording=rec;phase='permission';status('Waiting for microphone permission…');update();
    try{
      const Context=window.AudioContext||window.webkitAudioContext;rec.context=new Context({latencyHint:'interactive'});
      const resume=rec.context.resume();resume.catch(()=>{});
      rec.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
      if(ticket!==revision||recording!==rec||!dialog.open){cleanup(rec);return;}
      await resume;await rec.context.audioWorklet.addModule(new URL('./chat-voice-capture.js',import.meta.url));
      if(ticket!==revision||recording!==rec||!dialog.open){cleanup(rec);return;}
      rec.rate=rec.context.sampleRate;rec.source=rec.context.createMediaStreamSource(rec.stream);
      rec.node=new AudioWorkletNode(rec.context,'nexus-microphone',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
      rec.node.port.onmessage=({data})=>{
        if(recording!==rec||ticket!==revision)return;
        if(data.type==='flushed'){rec.flush?.();return;}
        if(data.type!=='pcm'||!(data.data instanceof Float32Array))return;
        const left=Math.ceil(rec.rate*VOICE.maxSeconds)-rec.samples;
        if(left<=0)return;
        const chunk=data.data.subarray(0,left);rec.chunks.push(chunk);rec.samples+=chunk.length;
        let sum=0;for(const s of chunk)sum+=s*s;meter(Math.min(1,Math.sqrt(sum/Math.max(1,chunk.length))*5));
        if(rec.samples>=rec.rate*VOICE.maxSeconds&&phase==='recording')void stop();
      };
      rec.node.onprocessorerror=()=>{if(recording===rec){cancelActive();error('Microphone recording failed. Try again.');}};
      rec.stream.getAudioTracks().forEach(t=>t.addEventListener('ended',()=>{if(recording===rec&&phase==='recording')void stop();},{once:true}));
      rec.source.connect(rec.node);rec.node.connect(rec.context.destination);
      rec.start=performance.now();phase='recording';status('Recording… speak now.');update();
      updateTime(rec);rec.timer=setInterval(()=>updateTime(rec),200);
      rec.timeout=setTimeout(()=>{if(recording===rec&&phase==='recording')void stop();},VOICE.maxSeconds*1000);
    }catch(err){
      if(recording!==rec||ticket!==revision){cleanup(rec);return;}
      recording=null;cleanup(rec);
      const denied=err?.name==='NotAllowedError'||err?.name==='PermissionDeniedError';
      error(denied?'Microphone permission was denied. Allow access or type instead.':'Microphone recording failed. Try again.',denied?'':String(err?.message||err));
    }
  }
  async function stop(){
    const rec=recording,ticket=revision;
    if(!rec||phase!=='recording')return;
    phase='transcribing';status('Transcribing speech locally…');progress(null,'');update();
    clearTimeout(rec.timeout);clearInterval(rec.timer);
    // Flush the final partial worklet chunk before releasing the microphone.
    await new Promise(resolve=>{
      const timer=setTimeout(resolve,350);rec.flush=()=>{clearTimeout(timer);resolve();};
      try{rec.node.port.postMessage('flush');}catch{rec.flush();}
    });
    if(recording!==rec||ticket!==revision)return;
    const pcm=mergePCM(rec.chunks,Math.ceil(rec.rate*VOICE.maxSeconds)),rate=rec.rate,locale=rec.locale;
    recording=null;cleanup(rec);
    if(pcm.length<rate*.25){error('No speech was recognized. Try recording again.');return;}
    try{worker.postMessage({type:'recognize',locale,rate,pcm},[pcm.buffer]);}
    catch(err){error('Transcription failed. Try recording again.',String(err.message||err));}
  }
  e['voice-open'].addEventListener('click',open);
  e['voice-close'].addEventListener('click',close);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.addEventListener('close',()=>{if(busy())cancelActive();});
  lang.addEventListener('change',()=>{selectedVoice=lang.value;try{localStorage.setItem('nexus-voice-language',selectedVoice);}catch{};if(loaded&&loaded!==voicePack(lang.value).id)terminate();resetPanel();});
  e['voice-load'].addEventListener('click',load);
  e['voice-record'].addEventListener('click',()=>void start());
  e['voice-stop'].addEventListener('click',()=>void stop());
  e['voice-delete-cache'].addEventListener('click',async()=>{
    if(busy())return;terminate();phase='deleting';update();
    try{await caches.delete(VOICE.cache);resetPanel();status('Cached voice models deleted.');}
    catch{resetPanel();status('The browser could not delete the cached files.');}
  });
  // Mic is available for drafting independently; no chat can be sent until Qwen is ready.
  function setChatState(state){chatState=state;if((state==='loading'||state==='generating')&&dialog.open)close();update();}
  function dispose(){disposed=true;close();terminate();revision++;update();}
  function resume(){disposed=false;update();}
  window.addEventListener('nexus:locale',()=>{if(!selectedVoice&&!dialog.open){lang.value=currentLanguage().code;update();}});
  resetPanel();
  return {setChatState,close,dispose,resume};
}
