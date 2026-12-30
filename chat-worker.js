import { MODEL, MAX_OUTPUT_TOKENS, MAX_REASONING_TOKENS, normalizeProgress, visibleAnswer } from './chat-core.mjs';

let engine, library, criteria, current = null, initialized = false, initializing = false;
let cacheAvailable = false, cacheWarning = false;
const post = (type, extra={}) => self.postMessage({type,...extra});
const messageOf = e => String(e?.message || e || 'Unknown error').slice(0,450);
async function getDevice(preference) {
  if (preference === 'wasm') return 'wasm';
  let supported = false;
  try {
    const adapter = await navigator.gpu?.requestAdapter();
    supported = Boolean(adapter?.features?.has('shader-f16'));
  } catch {}
  if (supported) return 'webgpu';
  if (preference === 'webgpu') throw new Error('WebGPU with shader-f16 is not available. Choose Automatic or CPU mode.');
  return 'wasm';
}
async function initialize(preference) {
  if (initialized || initializing) return;
  initializing = true;
  try {
    if (!self.WebAssembly) throw new Error('WebAssembly is not available in this browser.');
    const device = await getDevice(preference);
    const variant=MODEL.variants[device];
    post('stage',{message:device === 'webgpu' ? 'Starting WebGPU runtime…' : 'Starting CPU runtime (WebAssembly)…',device});
    // This is the first external request; the page creates the worker only after consent.
    library = await import(MODEL.runtime);
    const { env, pipeline } = library;
    env.allowLocalModels = false;
    env.allowRemoteModels = true;
    env.useBrowserCache = false;
    env.useFSCache = false;
    env.useCustomCache = false;
    // Dedicated cache allows users to delete the model without touching other site files.
    try {
      const storage = await caches.open(MODEL.cache);
      env.customCache = {
        match: (...args) => storage.match(...args),
        put: async (...args) => {
          try { await storage.put(...args); }
          catch {
            if (!cacheWarning) { cacheWarning = true; cacheAvailable = false; post('notice',{message:'Browser storage is limited; some files may need to download again next time.'}); }
          }
        },
      };
      env.useCustomCache = true;
      cacheAvailable = true;
    } catch {
      post('notice',{message:'Model caching is unavailable in this browser. You may need to download it again next time.'});
    }
    // Browser WASM threads require cross-origin isolation; GitHub Pages does not supply COOP/COEP.
    if (env.backends?.onnx?.wasm) {
      env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.max(1,Math.min(4,navigator.hardwareConcurrency || 1)) : 1;
      // The WebGPU-oriented asyncify build omits certain CPU quantized kernels.
      // Select the full CPU WASM build matching the exact bundled ORT web version.
      if (device === 'wasm' && env.backends.onnx.versions?.web) {
        const base = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${env.backends.onnx.versions.web}/dist/`;
        env.backends.onnx.wasm.wasmPaths = {
          mjs: base + 'ort-wasm-simd-threaded.mjs',
          wasm: base + 'ort-wasm-simd-threaded.wasm',
        };
      }
    }
    env.useWasmCache = false;
    post('stage',{message:'Downloading or restoring model files…',device});
    engine = await pipeline('text-generation', MODEL.id, {
      device, dtype:variant.dtype, revision:MODEL.revision,
      progress_callback:event => post('progress',normalizeProgress(event)),
    });
    // The generation loop awaits forward(), but CPU/WASM can resolve its promises
    // without yielding to the worker task queue. Give Stop messages a chance to run
    // between tokens. No model weights or inference math are changed.
    const forward = engine.model.forward.bind(engine.model);
    engine.model.forward = async (...args) => {
      await new Promise(resolve => setTimeout(resolve,0));
      return forward(...args);
    };
    post('stage',{message:'Initializing the language model. This may take a moment…',device});
    // A real, text-only inference catches missing sessions or incompatible kernels.
    const check = await runModel([{role:'system',content:'Reply briefly.'},{role:'user',content:'Say hello.'}], {max_new_tokens:8,do_sample:false},false);
    if (!check.trim()) throw new Error('The model could not generate a test response.');
    initialized = true;
    post('ready',{device,dtype:variant.dtype,cache:cacheAvailable && !cacheWarning});
  } catch (e) {
    post('fatal',{error:messageOf(e)});
  } finally { initializing = false; }
}
async function runModel(messages, options, reasoning) {
  // Explicit chat template and token-based output slicing avoid leaking prompt or template tags.
  const prompt = engine.tokenizer.apply_chat_template(messages,{
    tokenize:false, add_generation_prompt:true, enable_thinking:reasoning,
  });
  const inputs = engine.tokenizer(prompt,{add_special_tokens:false});
  const result = await engine.model.generate({...inputs,...options});
  return engine.tokenizer.batch_decode(result.slice(null,[inputs.input_ids.dims.at(-1),null]),{
    skip_special_tokens:false,
  })[0] || '';
}
async function generate(msg) {
  if (!initialized || current !== null) return;
  current = msg.id;
  const reasoning=msg.mode==='reasoning';
  let raw='', last='', stopped=false, phaseSent=false;
  try {
    criteria = new library.InterruptableStoppingCriteria();
    const streamer = new library.TextStreamer(engine.tokenizer,{
      skip_prompt:true, skip_special_tokens:false,
      callback_function: token => {
        raw+=token;
        const clean=visibleAnswer(raw,reasoning);
        if(reasoning&&!phaseSent&&raw.includes('</think>')){phaseSent=true;post('answering',{id:msg.id});}
        if(clean.startsWith(last)){
          const delta=clean.slice(last.length);
          if(delta)post('token',{id:msg.id, token:delta});
          last=clean;
        }
      },
    });
    const output=await runModel(msg.messages,{
      max_new_tokens:reasoning?MAX_REASONING_TOKENS:MAX_OUTPUT_TOKENS,
      do_sample:reasoning, ...(reasoning?{temperature:0.6,top_p:0.95,top_k:20}:{}),
      repetition_penalty:1.04, streamer, stopping_criteria:criteria,
    },reasoning);
    stopped=Boolean(criteria.interrupted);
    const answer=visibleAnswer(output,reasoning,true)||visibleAnswer(raw,reasoning,true);
    post('done',{id:msg.id,text:answer,stopped,reasoningIncomplete:reasoning&&!answer&&!stopped});
  } catch(e) {
    post('generation-error',{id:msg.id,error:messageOf(e)});
  } finally {current=null;criteria=null;}
}
self.onmessage = ({data:msg}) => {
  if (msg.type === 'init') void initialize(msg.device);
  if (msg.type === 'generate') void generate(msg);
  if (msg.type === 'stop' && msg.id === current) criteria?.interrupt();
};
