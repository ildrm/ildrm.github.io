export const MODEL = Object.freeze({
  id: 'onnx-community/Qwen3.5-0.8B-ONNX-OPT',
  label: 'Qwen3.5 0.8B',
  revision: '9a4c21d8f724176b0a7edaaed36303044451886e',
  runtime: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2',
  cache: 'nexus-qwen35-08b-v1',
  legacyCache: 'nexus-gemma3-270m-q4f16-v1',
  // Text-only sessions: decoder and token embeddings. No audio/vision downloads.
  variants: Object.freeze({
    webgpu: Object.freeze({dtype:'q4f16',weights:583481873,estimate:'620–680 MB'}),
    wasm: Object.freeze({dtype:'q4',weights:647131078,estimate:'680–750 MB'}),
  }),
});
export const MAX_INPUT = 3200;
export const MAX_OUTPUT_TOKENS = 384;
export const MAX_REASONING_TOKENS = 768;
const PORTFOLIO_CONTEXT = "Shahin Ilderemi is a senior software engineer and technical lead. His portfolio covers backend, frontend, DevOps, data engineering, databases, Linux infrastructure, Python, integrations and open-source software. Public links: ildrm.com and github.com/ildrm.";
const SYSTEM = 'You are a helpful assistant. Answer concisely in the language requested by the user. If unsure, say so. You have no live data. Use Markdown for code.';
const PERSIAN_SYSTEM = 'دستیار مفیدی هستی. به زبان درخواستی کاربر پاسخ کوتاه و دقیق بده. اگر مطمئن نیستی، بگو نمی‌دانم. به داده‌های زنده دسترسی نداری.';
function languageInstruction(text) {
  // Avoid putting Persian examples into every English prompt. Only bias toward
  // Persian when the user's own text contains mostly Arabic-script letters.
  const letters = text.match(/\p{L}/gu) || [];
  const arabic = text.match(/\p{Script=Arabic}/gu) || [];
  if (letters.length && arabic.length / letters.length > 0.6 && /[پچژگکی]/.test(text)) return PERSIAN_SYSTEM;
  return SYSTEM;
}
export function boundedMessages(history) {
  const valid = history.filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim());
  let chars = 0;
  const recent = [];
  for (const m of valid.slice(-13).reverse()) {
    let content = m.content.slice(0, m.role === 'user' ? MAX_INPUT : 3200);
    if (chars + content.length > 9600) break;
    recent.unshift({role:m.role, content});
    chars += content.length;
  }
  while (recent.length && recent[0].role !== 'user') recent.shift();
  const last = recent.at(-1);
  const isPortfolio = last?.role === 'user' && /\b(shahin|portfolio|ildrm|nexus district|ilderemi)\b/i.test(last.content);
  return [{role:'system', content:languageInstruction(last?.content || '')+(isPortfolio?'\nPortfolio facts: '+PORTFOLIO_CONTEXT:'')}, ...recent];
}
export function normalizeMode(mode) { return mode === 'reasoning' ? 'reasoning' : 'fast'; }
// Current weather is a live-data request, not something an offline language model can know.
export function weatherQuestion(input) {
  const s = String(input).trim().toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ');
  if (/\b(weather api|weathering|what is weather|define weather|how does weather work|weather forecast model)\b/.test(s)||/هواشناسی\s*(چیست|یعنی\s*چه)|آب\s*و\s*هوا\s*(چیست|یعنی\s*چه)/.test(s)) return null;
  if (/هواشناسی|آب\s*و\s*هوا|آب\s*هوا|وضعیت\s*هوا|هوا\s*(چطور|چگونه|چطوره|چه\s*طور|چجور|چند\s*درجه)|دمای\s*(امروز|فعلی|هوا)/.test(s)) return 'fa';
  if (/^(weather|weather forecast|current weather)[?.!]*$/.test(s))return 'en';
  if (/\b(weather|forecast|temperature)\b/.test(s) && /\b(today|tomorrow|now|current|currently|this week|outside|right now|what.s|what is|how.s|how is|in|at|like|look up)\b/.test(s)) return 'en';
  return null;
}
export function weatherReply(lang) {
  return lang==='fa'
    ? 'من به اطلاعات زندهٔ آب‌وهوا دسترسی ندارم. برای بررسی آب‌وهوای فعلی، روی **Weather** بزنید و شهر موردنظرتان را وارد کنید. بدون دریافت دادهٔ زنده نمی‌توانم دما یا شرایط فعلی را اعلام کنم.'
    : 'I cannot know current weather without live data. Choose **Weather** and enter a city to retrieve current conditions from Open-Meteo. I will not invent the temperature or forecast.';
}
// Separate optional reasoning from the visible answer, including split markers in streamed chunks.
export function visibleAnswer(raw, reasoning=false, final=false) {
  let s=String(raw);
  if (reasoning) {
    const end=s.indexOf('</think>');
    if(end<0)return '';
    s=s.slice(end+8);
  } else if (!final && s.trimStart().length>=2 && '<think>'.startsWith(s.trimStart())) {
    return '';
  } else if (s.trimStart().startsWith('<think>')) {
    const end=s.indexOf('</think>');
    if(end<0)return '';
    s=s.slice(end+8);
  }
  // Remove model control markers, but preserve ordinary Markdown, code and HTML text.
  const markers=['<|im_end|>','<|im_start|>','<|endoftext|>'];
  for(const marker of markers)s=s.replaceAll(marker,'');
  if(!final){
    for(const marker of markers){
      for(let n=marker.length-1;n>=2;n--){
        if(s.endsWith(marker.slice(0,n))){s=s.slice(0,-n);break;}
      }
    }
  }
  return s.trimStart();
}
export function normalizeProgress(event) {
  const loaded = Number(event.loaded), total = Number(event.total);
  return {
    status: String(event.status || ''),
    file: String(event.file || event.name || '').split('/').pop(),
    loaded: Number.isFinite(loaded) && loaded >= 0 ? loaded : null,
    total: Number.isFinite(total) && total > 0 ? total : null,
    percent: Number.isFinite(loaded) && loaded >= 0 && total > 0 ? Math.min(100, loaded / total * 100) : null,
  };
}
// One worker per explicitly authorized session. Stale events cannot revive a canceled session.
export class ChatSession {
  constructor({workerFactory,onEvent}) {
    this.workerFactory = workerFactory;
    this.onEvent = onEvent;
    this.state = 'consent';
    this.worker = null;
    this.request = 0;
  }
  emit(type, payload={}) { this.onEvent({type, state:this.state, ...payload}); }
  setState(state, payload={}) { this.state = state; this.emit('state',payload); }
  dispose() {
    const old = this.worker;
    this.worker = null;
    if (old) old.terminate();
    this.request++;
  }
  ask() { this.dispose(); this.setState('consent'); }
  decline(reason='declined') {
    this.dispose();
    this.setState('unavailable',{reason});
  }
  start(device='auto') {
    if (this.state !== 'consent') return false;
    this.dispose();
    this.setState('loading');
    try {
      const worker = this.workerFactory();
      this.worker = worker;
      const fail = err => {
        if (worker !== this.worker) return;
        this.dispose();
        this.setState('unavailable',{reason:'error', error:String(err || 'The runtime could not start.')});
      };
      worker.onerror = event => { event.preventDefault?.(); fail(event.message); };
      worker.onmessageerror = () => fail('The browser could not communicate with the local worker.');
      worker.onmessage = event => {
        if (worker !== this.worker) return;
        const m = event.data || {};
        if (m.type === 'fatal') { fail(m.error); return; }
        if (this.state === 'loading') {
          if (m.type === 'ready') this.setState('ready',{device:m.device, dtype:m.dtype, cache:m.cache});
          else if (['progress','stage','notice'].includes(m.type)) this.emit(m.type,m);
          return;
        }
        if (this.state === 'generating' && m.id === this.request) {
          if (m.type === 'token') this.emit('token',m);
          else if (m.type === 'done' || m.type === 'generation-error') {
            this.emit(m.type,m);
            this.setState('ready');
          }
        }
      };
      worker.postMessage({type:'init',device});
      return true;
    } catch (error) {
      this.dispose();
      this.setState('unavailable',{reason:'error',error:String(error?.message || error)});
      return false;
    }
  }
  generate(history,mode='fast') {
    if (this.state !== 'ready' || !this.worker) return false;
    this.request++;
    this.setState('generating');
    try {
      this.worker.postMessage({type:'generate',id:this.request,messages:boundedMessages(history),mode:normalizeMode(mode)});
      return true;
    } catch (error) {
      this.emit('generation-error',{error:String(error?.message || error)});
      this.setState('ready');
      return false;
    }
  }
  stop() {
    if (this.state !== 'generating' || !this.worker) return false;
    this.worker.postMessage({type:'stop',id:this.request});
    return true;
  }
  unload() { this.dispose(); this.setState('unavailable',{reason:'unloaded'}); }
}
