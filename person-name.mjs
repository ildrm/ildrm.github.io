// Owner-confirmed Persian and Arabic spelling. The other non-Latin spellings
// are phonetic transliterations, not new personal or legal identities.
// Latin-script locales retain the official English spelling, except Turkish.
const latin=['Shahin','Ilderemi',' '];
export const PERSON_NAMES=Object.freeze(Object.fromEntries(Object.entries({
 en:latin, fa:['شاهین','ایلدرمی',' '], ar:['شاهین','ایلدرمی',' '],
 bn:['শাহীন','ইলদেরেমি',' '], ur:['شاہین','ایلدرمی',' '],
 tr:['Şahin','İlderemi',' '], de:latin, fr:latin, es:latin, it:latin,
 pt:latin, nl:latin, ru:['Шахин','Илдереми',' '],
 uk:['Шахін','Ілдеремі',' '], pl:latin,
 'zh-CN':['沙欣','伊尔德雷米','·'], ja:['シャヒーン','イルデレミ','・'],
 ko:['샤힌','일데레미',' '], hi:['शाहीन','इल्देरेमी',' '], id:latin
}).map(([code,[given,family,separator]])=>[code,Object.freeze({given,family,full:given+separator+family})])));
export function personName(locale){return PERSON_NAMES[locale]||PERSON_NAMES.en;}
export function nameGlossary(locale){
 const n=personName(locale);
 return {'Shahin':n.given,'Ilderemi':n.family,'Shahin Ilderemi':n.full,'| Shahin Ilderemi':'| '+n.full};
}
// Normalize only copy about the portfolio owner, never arbitrary project names,
// repository identifiers, source code, chat messages or visitor input.
export function normalizeOwnerName(source,translated,locale){
 if(!/\bShahin\b/i.test(source))return translated;
 const n=personName(locale);
 let result=translated;
 // Correct the known transliteration variants in the bundled draft packs.
 const aliases={
  fa:[/شاه[یي]ن[\s‌]+[اآإأ]?[یي]?لدر[یي]?م[یي]/gu],
  ar:[/شاه[یي]ن\s+[اآإأ]?[یي]?لدر[یي]?م[یي]/gu],
  ur:[/شاہین\s+(?:الدرمی|یلدرمی|ایلدرمی)/gu],
  bn:[/শাহ[ীি]ন\s+(?:ইলদে[রড়]েমি|ইল্ডেরেমি|ইলডেরেমি|ইলদেরেমি)/gu],
  hi:[/शाहीन\s+इल(?:्द|्ड)ेरेमी/gu],
  'zh-CN':[/沙欣\s*[·・‧.\s]?\s*(?:伊尔德雷米|伊德雷米)/gu],
  ja:[/シャ(?:ー)?ヒ(?:ー)?ン[・·\s]*イルデレミ/gu,/シャ(?:ー)?ヒ(?:ー)?ン/gu],
  ko:[/샤힌\s+일데레미/gu],
  ru:[/ШАИН\s+ИЛДЕРЕМИ/gu,/Шахин([ауом]*)\s+Ильдереми/gu],
  uk:[/Шахін([ауом]*)\s+Ільдеремі/gu],
  tr:[/Şahin\s+[İI]lderemi/gu,/ŞAHİN\s+İLDEREMİ/gu],
  nl:[/Sjahin\s+Ilderemi/giu,/Shain\s+Ilderemi/giu],
  pl:[/Szahin\s+Ilderemi/giu],
 };
 for(const pattern of aliases[locale]||[]){
  // Preserve Cyrillic inflection in descriptive prose (e.g. a portrait of Shahin).
  if(locale==='ru'||locale==='uk')result=result.replace(pattern,(_,ending)=>n.given+(ending||'')+' '+n.family);
  else if(locale==='ja'&&pattern.source.endsWith('ン'))result=result.replace(pattern,n.given);
  else result=result.replace(pattern,n.full);
 }
 result=result.replace(/\bShahin\s+Ilderemi\b/gi,n.full);
 // Leave correct grammatical endings in languages which use inflection.
 if(locale!=='en')result=result.replace(/\bShahin\b/gi,n.given);
 return result;
}
