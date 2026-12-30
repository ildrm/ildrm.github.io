import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
const base=existsSync(fileURLToPath(new URL('dist/person-name.mjs',root)))?new URL('dist/',root):root;
const {PERSON_NAMES,personName,normalizeOwnerName}=await import(new URL('person-name.mjs',base));
assert.equal(personName('fa').full,'شاهین ایلدرمی');
assert.equal(personName('ar').full,'شاهین ایلدرمی');
assert.equal(Object.keys(PERSON_NAMES).length,20);
assert.equal(personName('en').full,'Shahin Ilderemi');
const keys=['Chat | Shahin Ilderemi — Nexus District','Shahin Ilderemi | Engineering Portfolio','Shahin Ilderemi ·','Shahin Ilderemi — Nexus home','Shahin Ilderemi — senior software engineer and technical lead. Explore software engineering, data, integrations and technical delivery.'];
for(const [code,name] of Object.entries(PERSON_NAMES)){
 globalThis.localStorage={getItem:key=>key==='nexus-preferences-v1'?JSON.stringify({lang:code}):null};
 const {tr,currentLanguage}=await import(new URL('preferences.mjs?test='+code,base));
 assert.equal(currentLanguage().code,code);
 assert.equal(tr('Shahin'),name.given);
 assert.equal(tr('Ilderemi'),name.family);
 assert.equal(tr('Shahin Ilderemi'),name.full);
 assert.equal(tr('SHAHIN ILDEREMI'),code==='en'?'SHAHIN ILDEREMI':name.full);
 assert.ok(tr('Projects | Shahin Ilderemi — Nexus District').includes(name.full));
 assert.equal(tr('Ilderemi Advanced Slider'),'Ilderemi Advanced Slider');
 assert.equal(tr('https://github.com/ildrm'),'https://github.com/ildrm');
 if(code==='en')continue;
 const dict=(await import(new URL('locales/'+code+'.mjs',base))).default;
 for(const k of keys)assert.ok(normalizeOwnerName(k,dict[k]||k,code).includes(name.full),code+' '+k);
}
delete globalThis.localStorage;
console.log('Owner-name checks passed: all 20 languages; exact Persian and Arabic; protected project names; profile and title normalization.');
