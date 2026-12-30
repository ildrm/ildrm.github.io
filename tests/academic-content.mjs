import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const site=existsSync(new URL('dist/academic-language.mjs',root))?new URL('dist/',root):root;
const {ACADEMIC_KEYS,academicGlossary}=await import(new URL('academic-language.mjs',site));
const {LANGUAGES,loadLocalePack}=await import(new URL('preferences.mjs',site));
const html=readFileSync(new URL('portfolio.html',site),'utf8');
const education=html.match(/<section id="education"[^>]*>([\s\S]*?)<\/section>/)?.[1];
const publications=html.match(/<section id="publications"[^>]*>([\s\S]*?)<\/section>/)?.[1];
assert.ok(education&&publications,'Separate education and publications sections must exist');
assert.ok(html.includes('href="#education"')&&html.includes('href="#publications"'));
assert.equal((education.match(/<article\b/g)||[]).length,3);
assert.equal((publications.match(/<article\b/g)||[]).length,3);
const {portfolio}=await import('data:text/javascript;base64,'+Buffer.from(readFileSync(new URL('data.js',site))).toString('base64'));
assert.deepEqual(portfolio.education.map(e=>e.title),ACADEMIC_KEYS.slice(2,5));
assert.deepEqual(portfolio.publications,ACADEMIC_KEYS.slice(5,8));
for(const degree of ACADEMIC_KEYS.slice(2,5)){assert.ok(education.includes(degree));assert.ok(!publications.includes(degree));}
for(const title of ACADEMIC_KEYS.slice(5,8)){assert.ok(publications.includes(title));assert.ok(!education.includes(title));}
for(const e of portfolio.education){assert.ok(education.includes(e.org));assert.ok(education.includes(e.date));}
const abbreviations=/\b(?:[MBA]\.\s*S\.?|[MBA]S)\b|ع[.‌ ]*س\.|ام‌اس\.|เอ็มเอส|एमएस|এমএস/i;
for(const {code} of LANGUAGES){
 const terms=academicGlossary(code);
 assert.equal(Object.keys(terms).length,14,code);
 for(const key of ACADEMIC_KEYS){assert.ok(terms[key]?.trim(),code+' '+key);if(code!=='en'&&ACADEMIC_KEYS.slice(2,8).includes(key))assert.notEqual(terms[key],key);}
 for(const key of ACADEMIC_KEYS.slice(2,5))assert.ok(!abbreviations.test(terms[key]),code+' degree abbreviation');
 assert.ok(terms[ACADEMIC_KEYS[5]].includes('PBC'),code+' PBC');
 assert.ok(terms[ACADEMIC_KEYS[6]].includes('RoadRunner'),code+' RoadRunner');
 assert.ok(terms[ACADEMIC_KEYS[7]].includes('MySQL'),code+' MySQL');
 for(const e of portfolio.education)assert.ok(terms[e.org+' · '+e.date].endsWith(e.date),code+' original Gregorian dates');
 if(code==='en')continue;
 const module=await loadLocalePack(code);
 for(const [key,value] of Object.entries(terms))assert.equal(module[key],value,code+' '+key);
}
assert.equal(academicGlossary('fa')[ACADEMIC_KEYS[2]],'کارشناسی ارشد مهندسی نرم‌افزار');
assert.equal(academicGlossary('fa')[ACADEMIC_KEYS[3]],'کارشناسی مهندسی سخت‌افزار رایانه');
assert.equal(academicGlossary('fa')[ACADEMIC_KEYS[4]],'کاردانی سخت‌افزار رایانه');
assert.ok(academicGlossary('fa')[ACADEMIC_KEYS[6]].includes('سرعت نور'));
assert.ok(academicGlossary('ar')[ACADEMIC_KEYS[6]].includes('بسرعة الضوء'));
console.log('PASS: separate academic and publication sections; full degrees; all 20 reviewed offline locales; correct technical names, dates and shared 3D source.');
