import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const root=new URL('../',import.meta.url);
const site=existsSync(new URL('dist/chat-voice-core.mjs',root))?new URL('dist/',root):root;
const {VOICE,voiceLanguages,voicePack,mergePCM,resamplePCM,wordsToText,appendTranscript}=await import(new URL('chat-voice-core.mjs',site));
const {LANGUAGES}=await import(new URL('preferences.mjs',site));
const {VOICE_KEYS,voiceGlossary}=await import(new URL('voice-language.mjs',site));
const {createTinyEngine}=await import(new URL('tinyasr-engine.mjs',site));
assert.equal(VOICE.maxSeconds,60);
assert.equal(VOICE.sampleRate,16000);
assert.deepEqual([...voiceLanguages].sort(),LANGUAGES.map(l=>l.code).sort());
for(const lang of voiceLanguages){
 const p=voicePack(lang);
 assert.ok(p.sizeMB>30&&p.sizeMB<40);
 assert.ok(p.url.includes(VOICE.revision)&&p.url.endsWith('/'+p.id+'.tzf.gz'));
 const dict=voiceGlossary(lang);
 for(const k of VOICE_KEYS){assert.ok(dict[k]);if(lang!=='en')assert.notEqual(dict[k],k);}
}
assert.throws(()=>voicePack('he'));assert.throws(()=>voicePack('toString'));
assert.equal(voicePack('fa').id,'fa');assert.equal(voicePack('zh-CN').lang,'zh-Hans');
assert.equal(voicePack('ru').id,voicePack('en').id);
assert.deepEqual([...mergePCM([Float32Array.of(1,2),Float32Array.of(3,4)],3)],[1,2,3]);
assert.deepEqual([...resamplePCM(Float32Array.of(1,1,-1,-1),32000)],[1,-1]);
assert.deepEqual([...resamplePCM(Float32Array.of(Infinity,NaN,-2,2),16000)],[0,0,-1,1]);
assert.equal(resamplePCM(new Float32Array(44100),44100).length,16000);
assert.equal(resamplePCM(new Float32Array(8000),8000).length,16000);
assert.throws(()=>resamplePCM(new Float32Array(10),NaN));
assert.equal(wordsToText([{text:'سلام'},{text:'دنیا'},{text:'!',join:true}]),'سلام دنیا!');
assert.equal(wordsToText([{text:'你好'},{text:'世界',join:true}]),'你好世界');
assert.equal(appendTranscript('Draft','سلام').text,'Draft سلام');
assert.deepEqual(appendTranscript('123','45',4),{text:'123 ',truncated:true});
assert.equal(appendTranscript('Draft',' ').text,'Draft');
const engine=createTinyEngine(readFileSync(new URL('vendor/tinyasr/tinyasr.wasm',site)));
const dir=process.env.TINYASR_TEST_DIR;
if(dir){
 const file=n=>readFileSync(dir+'/'+n);
 const vad=gunzipSync(file('silero_vad.onnx.gz'));
 engine.load(gunzipSync(file('en-ru-uk.tzf.gz')),vad);
 const speech=file('en-speech.f32');
 const pcm=new Float32Array(speech.buffer.slice(speech.byteOffset,speech.byteOffset+speech.byteLength));
 const text=engine.transcribe(pcm,'en');
 assert.match(text,/hello world.*python/i);
 console.log('Actual English speech:',text);
 engine.load(gunzipSync(file('fa.tzf.gz')),vad);
 assert.equal(engine.transcribe(new Float32Array(16000*2),'fa'),'');
 console.log('Actual Persian model loaded; silence returns no transcript.');
 engine.release();
}
console.log('TinyASR voice tests passed: 20 languages, translations, audio, draft and WASM v10.');
