import {tr} from './preferences.mjs';
import { ChatSession, MODEL, MAX_INPUT, weatherQuestion, weatherReply } from './chat-core.mjs';
import { renderMessage } from './chat-format.mjs';
import { installWeatherUI } from './chat-weather.mjs';
import { installVoiceUI } from './chat-voice.js';
const $ = id => document.getElementById(id);
const el = Object.fromEntries(['consent','loading','unavailable','conversation','consent-title','consent-description','accept','decline','device','cache-state','loading-stage','download-progress','download-file','download-bytes','cancel','unavailable-title','unavailable-message','reconsider','terminal-status','execution','connection','new-chat','unload','welcome','messages','chat-form','prompt','send','stop','composer-hint','chat-notice','clear-cache','precision','download-estimate','compute-estimate','hardware-check','weather-open','response-controls','response-mode'].map(id=>[id,$(id)]));
let history = [], pending = null, streamed = '', stopped = false, execution = '', notice = '', readiness = false;
let renderFrame = null, supportsGPU=null;
const weather=installWeatherUI();
const voice=installVoiceUI({prompt:el.prompt,onDraft:(message)=>{setNotice(message);updateButtons(session.state);}});
function cancelRender() { if (renderFrame !== null) cancelAnimationFrame(renderFrame); renderFrame = null; }
function nearBottom() { return el.conversation.scrollHeight - el.conversation.scrollTop - el.conversation.clientHeight < 72; }
function scheduleStreamRender() {
  if (renderFrame !== null) return;
  const message=pending;
  renderFrame=requestAnimationFrame(()=>{
    renderFrame=null; if (!message || pending!==message) return;
    const follow=nearBottom();
    renderMessage(message.content,streamed,{streaming:true});
    if(follow)scrollChat();
  });
}
const formatBytes = n => n >= 1e6 ? (n/1e6).toFixed(1)+' MB' : (n/1e3).toFixed(0)+' KB';
function setNotice(text) { notice=text; el['chat-notice'].textContent=text; el['chat-notice'].hidden=!text; }
function updateConnection(text) {
  const dot = document.createElement('i'); dot.className='status-dot';
  el.connection.replaceChildren(dot,document.createTextNode(' '+text));
}
function resetConversation({keepDraft=false}={}) {
  cancelRender(); history=[]; pending=null; streamed=''; stopped=false;
  el.messages.replaceChildren(); el.welcome.hidden=false; if(!keepDraft)el.prompt.value='';
}
function scrollChat() { el.conversation.scrollTop=el.conversation.scrollHeight; }
function addMessage(role,text,labelText=null) {
  const article=document.createElement('article');
  article.className='message '+role;
  const label=document.createElement('span'); label.className='message-label'; label.textContent=labelText||(role==='user'?'You':MODEL.label);
  const content=document.createElement('div'); content.className='message-text'; content.dir='auto'; renderMessage(content,text,{streaming:role==='assistant'&&!text});
  article.append(label,content); el.messages.append(article); el.welcome.hidden=true; scrollChat();
  return {article,content};
}
function updateButtons(state) {
  const ready = state==='ready', generating = state==='generating';
  voice.setChatState(state);
  el.prompt.disabled=generating||state==='loading'; el.send.disabled=!ready || !el.prompt.value.trim();
  el['new-chat'].disabled=!ready;
  el['weather-open'].hidden=!ready;
  el['response-controls'].hidden=!(ready||generating);
  el['response-mode'].disabled=!ready;
  el.unload.hidden=!(ready||generating);
  el.stop.hidden=!generating; el.stop.disabled=stopped;
  el.send.hidden=generating;
  el['clear-cache'].disabled=state==='loading'||ready||generating;
  el.prompt.placeholder=ready?'Ask Qwen a question…':generating?'Qwen is responding…':'Compose a draft; load Qwen to send…';
  el['composer-hint'].textContent=ready?'Enter to send · Shift + Enter for a new line':generating?'Generating locally…':'Local inference · no chat server';
}
function renderState(event) {
  const state=event.state;
  document.body.dataset.state=state;
  el.consent.hidden=state!=='consent';
  el.loading.hidden=state!=='loading';
  el.unavailable.hidden=state!=='unavailable';
  el.conversation.hidden=!(state==='ready'||state==='generating');
  if (state==='consent') {
    execution=''; readiness=false; weather.close(); setNotice(''); resetConversation({keepDraft:true});
    el.precision.textContent='Q4F16 / Q4 · ONNX';
    el['terminal-status'].textContent='Awaiting download permission';
    el.execution.textContent='On your device'; updateConnection('Not loaded');
    el['consent-title'].focus({preventScroll:true}); void refreshCache();
  } else if (state==='loading') {
    setNotice(''); resetConversation({keepDraft:true}); readiness=false;
    el['terminal-status'].textContent='Loading model on your device';
    el['loading-stage'].textContent='Starting local runtime…';
    el['download-progress'].removeAttribute('value');
    el['download-file'].textContent='Connecting to model source';
    el['download-bytes'].textContent='';
    el.execution.textContent='Preparing'; updateConnection('Loading');
    el.cancel.focus({preventScroll:true});
  } else if (state==='unavailable') {
    readiness=false; weather.close(); resetConversation({keepDraft:event.reason!=='unloaded'}); execution='';
    el.execution.textContent='On your device'; updateConnection('Not loaded');
    el['terminal-status'].textContent='Model not loaded';
    const copy={
      declined:['Chat unavailable','The language model has not been downloaded in this session. Chatting is not possible until you load it.'],
      canceled:['Model loading canceled','The model is not fully loaded. Chatting is not possible. Any completed files may remain in your browser cache.'],
      unloaded:['Model unloaded','Qwen has been released from memory. Chatting is not possible until you load it again. Cached files may still be available.'],
      error:['Unable to load Qwen','The language model could not be loaded, so chatting is not possible. Try again on a stable connection, or choose CPU mode if WebGPU failed.'],
    }[event.reason] || ['Chat unavailable','Load the model to start chatting.'];
    el['unavailable-title'].textContent=copy[0];
    el['unavailable-message'].textContent=copy[1];
    if (event.reason==='error') setNotice('Details: '+(event.error||'Unknown runtime error'));
    el['unavailable-title'].focus({preventScroll:true});
  } else {
    if (event.device) {
      execution=event.device==='webgpu'?'WebGPU':'CPU · WASM';
      el.execution.textContent=execution;
      el.precision.textContent=(event.dtype||MODEL.variants[event.device]?.dtype||'Q4').toUpperCase()+' · ONNX';
    }
    if (state==='ready') {
      el['terminal-status'].textContent='Ready · '+execution;
      updateConnection('Ready');
      if (!readiness) { readiness=true; if (event.cache) setNotice('Model loaded. Cached files can be reused on a future visit.'); }
      stopped=false;
      el.prompt.focus({preventScroll:true});
    } else {
      el['terminal-status'].textContent=(el['response-mode'].value==='reasoning'?'Reasoning · ':'Generating · ')+execution;
      updateConnection('Running');
    }
  }
  updateButtons(state);
}
function onEvent(event) {
  if (event.type==='state') { renderState(event); return; }
  if (event.type==='stage') {
    el['loading-stage'].textContent=event.message; el['download-progress'].removeAttribute('value');
    el['download-file'].textContent=''; el['download-bytes'].textContent='';
    if(event.device){el.execution.textContent=event.device==='webgpu'?'WebGPU':'CPU · WASM';}
  }
  if (event.type==='progress') {
    const {status,file,loaded,total,percent}=event;
    // File-level, not a misleading total across multiple model/runtime files.
    if (status==='progress' && percent!==null) {
      el['download-progress'].value=percent;
      el['download-file'].textContent=file||'Downloading file';
      el['download-bytes'].textContent=formatBytes(loaded)+' / '+formatBytes(total);
    } else if (status==='initiate' || status==='download') {
      el['download-progress'].removeAttribute('value');
      el['download-file'].textContent=file||'Preparing file'; el['download-bytes'].textContent='';
    } else if (status==='done') {
      el['download-progress'].value=100;
      el['download-file'].textContent=file||'File complete'; el['download-bytes'].textContent='Complete';
    }
  }
  if (event.type==='notice') setNotice(event.message);
  if (event.type==='answering') el['terminal-status'].textContent='Answering · '+execution;
  if (event.type==='token' && pending) {
    streamed+=String(event.token??''); scheduleStreamRender();
  }
  if (event.type==='done' && pending) {
    cancelRender(); const follow=nearBottom();
    const answer=typeof event.text==='string'&&event.text.trim()?event.text:streamed;
    pending.article.classList.remove('pending');
    renderMessage(pending.content,answer.trim()?answer:(event.stopped?'Response stopped.':event.reasoningIncomplete?'The reasoning token limit was reached before an answer. Try Fast mode or a shorter question.':'No text was generated. Try a different question.'));
    if (answer.trim()) history.push({role:'assistant',content:answer});
    else if(history.at(-1)?.role==='user') history.pop();
    if (event.stopped) setNotice('Generation stopped.');
    pending=null; streamed=''; if(follow)scrollChat();
  }
  if (event.type==='generation-error' && pending) {
    cancelRender(); pending.article.classList.remove('pending');
    if(streamed.trim()) renderMessage(pending.content,streamed);
    else { pending.article.classList.add('error'); renderMessage(pending.content,'Generation failed. Please try again or unload and reload the model.'); }
    if(history.at(-1)?.role==='user') history.pop();
    setNotice('Details: '+(event.error||'Unknown generation error')); pending=null; streamed='';
  }
}
const session=new ChatSession({workerFactory:()=>new Worker(new URL('./chat-worker.js',import.meta.url),{type:'module',name:'nexus-qwen'}),onEvent});
async function refreshCache() {
  try {
    if (!globalThis.caches || !(await caches.has(MODEL.cache))) {el['cache-state'].textContent=''; return;}
    const cached=await caches.open(MODEL.cache), keys=await cached.keys();
    el['cache-state'].textContent=keys.length?'Previously cached files detected. Load to reuse them; missing files will be downloaded.':'';
  } catch {el['cache-state'].textContent='Browser cache availability could not be checked.';}
}
function send(text) {
  const content=String(text).slice(0,MAX_INPUT);
  if (!content.trim() || session.state!=='ready') return;
  setNotice(''); el.prompt.value=''; stopped=false;
  addMessage('user',content);
  const cityRequest=weatherQuestion(content);
  if(cityRequest){
    // No model inference and no network request until a visitor opens Weather and searches.
    addMessage('assistant',weatherReply(cityRequest),'Local weather assistant');
    updateButtons(session.state);return;
  }
  history.push({role:'user',content});
  pending=addMessage('assistant',''); pending.article.classList.add('pending'); streamed='';
  session.generate(history,el['response-mode'].value);

}
function refreshEstimate(){
  const requested=el.device.value;
  const mode=requested==='auto'?(supportsGPU===null?'auto':supportsGPU?'webgpu':'wasm'):requested;
  el['download-estimate'].textContent=MODEL.variants[mode]?.estimate||'620–750 MB';
  el['compute-estimate'].textContent=mode==='webgpu'?'WebGPU · Q4F16':mode==='wasm'?'CPU · Q4':'WebGPU / CPU';
  el['hardware-check'].textContent=supportsGPU===null?'Checking local WebGPU support…':supportsGPU?'Shader-f16 WebGPU available; Automatic will use it.':'Shader-f16 WebGPU not available; Automatic will use CPU mode.';
  el.device.querySelector('option[value="webgpu"]').disabled=supportsGPU===false;
}
async function detectHardware(){
  try{const adapter=await navigator.gpu?.requestAdapter();supportsGPU=Boolean(adapter?.features?.has('shader-f16'));}
  catch{supportsGPU=false;}
  if(supportsGPU===false&&el.device.value==='webgpu')el.device.value='auto';
  refreshEstimate();
}
el.device.addEventListener('change',refreshEstimate);
el.accept.addEventListener('click',()=>{
  const mode=el.device.value==='auto'&&supportsGPU!==null?(supportsGPU?'webgpu':'wasm'):el.device.value;
  session.start(mode);
});
el.decline.addEventListener('click',()=>session.decline());
el.cancel.addEventListener('click',()=>session.decline('canceled'));
el.reconsider.addEventListener('click',()=>session.ask());
el.unload.addEventListener('click',()=>{if(confirm('Unload Qwen and clear this conversation? Cached model files will be kept.'))session.unload();});
el['new-chat'].addEventListener('click',()=>{resetConversation();setNotice('');updateButtons(session.state);el.prompt.focus();});
el['chat-form'].addEventListener('submit',e=>{e.preventDefault();send(el.prompt.value);});
el.prompt.addEventListener('input',()=>updateButtons(session.state));
el.prompt.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(el.prompt.value);}});
el.stop.addEventListener('click',()=>{stopped=true;if(session.stop()){el.stop.disabled=true;el['terminal-status'].textContent='Stopping generation…';}});
document.querySelectorAll('[data-prompt]').forEach(button=>button.addEventListener('click',()=>send(tr(button.dataset.prompt))));
el['clear-cache'].addEventListener('click',async()=>{
  if (!['consent','unavailable'].includes(session.state)) return;
  if (!globalThis.caches) {setNotice('Cache Storage is unavailable in this browser.'); return;}
  if (!confirm('Delete cached Qwen and old Gemma model files? They may need to be downloaded again next time.')) return;
  el['clear-cache'].disabled=true; el.accept.disabled=true;
  try {const removed=await Promise.all([caches.delete(MODEL.cache),caches.delete(MODEL.legacyCache)]); setNotice(removed.some(Boolean)?'Cached model files deleted.':'There are no cached language-model files to delete.'); await refreshCache();}
  catch {setNotice('The browser could not delete the cached files.');}
  finally {el.accept.disabled=false;updateButtons(session.state);}
});
// A navigation away stops all local computation (including bfcache page restores).
window.addEventListener('pagehide',()=>{voice.dispose();weather.close();cancelRender();session.dispose();});
window.addEventListener('pageshow',event=>{if(event.persisted){voice.resume();session.ask();}});
document.body.dataset.state='consent';
updateButtons('consent'); refreshEstimate(); void detectHardware(); void refreshCache();
