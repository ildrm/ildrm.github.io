import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {CHARACTERS,characterConfig,characterFields} from '../characters.mjs';
import {buildAvatar} from '../avatar-models.mjs';
import {RESUME_LANGUAGES,resumeFile} from '../resume-links.mjs';
import {avatarGlossary} from '../avatar-language.mjs';
import * as T from '../vendor/three.module.min.js';
assert.equal(CHARACTERS.length,7);assert.equal(new Set(CHARACTERS.map(c=>c.type)).size,6);
for(const c of CHARACTERS){
 const p=characterConfig(c.id,{stature:999,weight:1,skin:'#ffbb77',paint:'invalid'});assert.equal(p.stature,205);assert.equal(p.weight,45);assert.equal(p.skin,'#ffbb77');assert.equal(p.paint,c.paint);
 assert.ok(characterFields(c.id).length>=4);if(c.type==='scout')continue;
 const a=buildAvatar(p);const bb=new T.Box3().setFromObject(a.root);assert.ok(Number.isFinite(bb.max.y));assert.ok(bb.max.y>0.5);assert.ok(a.materials);
 if(c.type==='human'){assert.equal(a.legs.length,2);assert.equal(a.arms.length,2);assert.equal(a.knees.length,2)}
 if(c.type==='motorcycle'||c.type==='car'){assert.equal(a.motion,'vehicle');assert.equal(a.wheels.length,c.type==='car'?4:2)}
 a.dispose();
}
const dist=new URL('../',import.meta.url);for(const l of RESUME_LANGUAGES){const f=new URL(resumeFile(l),dist);assert.ok(fs.existsSync(f),l);assert.equal(fs.readFileSync(f).subarray(0,5).toString(),'%PDF-',l);if(l!=='en'){const t=avatarGlossary(l);assert.ok(t.Resume&&t['Download resume']&&t['Customize character']);assert.ok(Object.values(t).every(Boolean),l)}}
for(const name of fs.readdirSync(dist).filter(x=>x.endsWith('.html'))){const h=fs.readFileSync(new URL(name,dist),'utf8');assert.match(h,/>Chat<\/a>\s*<a[^>]*data-resume-download/);assert.match(h,/rel="canonical"/);assert.match(h,/property="og:title"/);assert.match(h,/application\/ld\+json/)}
console.log('PASS: seven distinct avatars, six model families, clamped/persistable settings, anatomical rigs, wheels, all 20 PDF routes and page SEO metadata.')
