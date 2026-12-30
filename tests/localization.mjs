import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const site=existsSync(join(root,'dist','preferences.mjs'))?join(root,'dist'):root;
const {LANGUAGES}=await import(new URL((site===root?'':'dist/')+'preferences.mjs',new URL('../',import.meta.url)));
const {reviewedGlossary,technicalGlossary,glossaryKeys,technicalKeys}=await import(new URL((site===root?'':'dist/')+'localization-glossary.mjs',new URL('../',import.meta.url)));
assert.equal(LANGUAGES.length,20);
assert.equal(new Set(LANGUAGES.map(l=>l.code)).size,20);
assert.deepEqual(LANGUAGES.filter(l=>l.dir==='rtl').map(l=>l.code),['fa','ar','ur']);
assert.equal(LANGUAGES.find(l=>l.code==='fa').font,'Estedad');
assert.equal(LANGUAGES.find(l=>l.code==='bn').font,'Noto Sans Bengali');
assert.ok(!LANGUAGES.some(l=>l.code==='he'));
const {loadLocalePack}=await import(new URL((site===root?'':'dist/')+'preferences.mjs',new URL('../',import.meta.url)));
const {reviewedUI,UI_KEYS}=await import(new URL((site===root?'':'dist/')+'ui-language.mjs',new URL('../',import.meta.url)));
let count=0;
for(const l of LANGUAGES){
 assert.ok(l.font&&l.name);
 const glossary=reviewedGlossary(l.code),technical=technicalGlossary(l.code);
 assert.ok(glossaryKeys.every(k=>typeof glossary[k]==='string'&&glossary[k].length));
 assert.ok(technicalKeys.every(k=>typeof technical[k]==='string'&&technical[k].length));
 if(l.code==='en')continue;
 const dict=await loadLocalePack(l.code);
 assert.ok(UI_KEYS.every(k=>reviewedUI(l.code)[k]),l.code+' reviewed UI');
 assert.ok(Object.keys(dict).length>=2508,l.code+' dictionary coverage');
 assert.ok(Object.values(dict).every(v=>typeof v==='string'&&v.trim()),l.code);
 for(const k of ['Language','Light theme','Dark theme','Business model canvas','Original English'])assert.ok(dict[k],l.code+' '+k);
 count+=Object.keys(dict).length;
}
assert.equal(technicalGlossary('fa').Forks,'فورک‌ها');
for(const p of readdirSync(site).filter(x=>x.endsWith('.html'))){
 const html=readFileSync(join(site,p),'utf8');
 assert.ok(html.includes('preferences.mjs')&&html.includes('preferences.css'),p);
}
console.log('Localization checks passed:',LANGUAGES.length,'languages,',count,'bundled phrases, three RTL locales');
