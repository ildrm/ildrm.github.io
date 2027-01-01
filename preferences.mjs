import {syncResumeLinks} from './resume-links.mjs';
import {avatarGlossary} from './avatar-language.mjs';
import {academicGlossary} from './academic-language.mjs';
import {voiceGlossary} from './voice-language.mjs';
import {projectStates} from './project-states.mjs';
import {sourceLabels} from './source-labels.mjs';
import {runtimePhrases} from './runtime-phrases.mjs';
import {faReviewed} from './fa-reviewed.mjs';
import {reviewedUI} from './ui-language.mjs';
import {nameGlossary,normalizeOwnerName} from './person-name.mjs';
import {reviewedGlossary,technicalGlossary} from './localization-glossary.mjs';

export const LANGUAGES=Object.freeze([
 ['en','English','ltr','Inter'], ['fa','فارسی','rtl','Estedad'],
 ['ar','العربية','rtl','Noto Sans Arabic'], ['bn','বাংলা','ltr','Noto Sans Bengali'],
 ['ur','اردو','rtl','Noto Nastaliq Urdu'], ['tr','Türkçe','ltr','Manrope'],
 ['de','Deutsch','ltr','Source Sans 3'], ['fr','Français','ltr','Inter'],
 ['es','Español','ltr','Montserrat'], ['it','Italiano','ltr','Lato'],
 ['pt','Português','ltr','Nunito Sans'], ['nl','Nederlands','ltr','Source Sans 3'],
 ['ru','Русский','ltr','Noto Sans'], ['uk','Українська','ltr','Noto Sans'],
 ['pl','Polski','ltr','Lato'], ['zh-CN','简体中文','ltr','Noto Sans SC'],
 ['ja','日本語','ltr','Noto Sans JP'], ['ko','한국어','ltr','Noto Sans KR'],
 ['hi','हिन्दी','ltr','Noto Sans Devanagari'], ['id','Bahasa Indonesia','ltr','Plus Jakarta Sans'],
].map(([code,name,dir,font])=>Object.freeze({code,name,dir,font})));
const supported = new Map(LANGUAGES.map(l=>[l.code,l]));
const KEY='nexus-preferences-v1';
const storage={
 read(key){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}},
 write(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}},
};
const persisted=storage.read(KEY)||{};
let lang=supported.has(persisted.lang)?persisted.lang:'en',theme=persisted.theme==='light'?'light':'dark';
let packReady=false;let ticket=0,dict={},reviewed=reviewedGlossary(lang),folded=new Map(),reviewedFolded=new Map(),templates=[],languageSelect,themeToggle,translatorNotice;
const dictionaries=new Map();
const roots=new WeakMap(), attributes=new WeakMap();
const normalize=s=>String(s).normalize('NFC').trim().replace(/\s+/g,' ').replace(/[’‘]/g,"'").replace(/[–—]/g,'—');
const escapeRegex=s=>s.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');
const primaryRoles={
 en:['Senior Software Engineer &','Technical Lead','Explore the world I build in.'],
 fa:['مهندس ارشد نرم‌افزار و','سرپرست فنی','دنیای مهندسی من را کاوش کنید.'],
 ar:['مهندس برمجيات أول و','قائد تقني','استكشف عالمي الهندسي.'],
 bn:['সিনিয়র সফটওয়্যার ইঞ্জিনিয়ার ও','প্রযুক্তিগত নেতৃত্ব','আমার প্রকৌশলের জগৎ ঘুরে দেখুন।'],
 ur:['سینئر سافٹ ویئر انجینئر اور','تکنیکی سربراہ','میری انجینئرنگ کی دنیا دریافت کریں۔'],
 tr:['Kıdemli Yazılım Mühendisi ve','Teknik Lider','Mühendislik dünyamı keşfedin.'],
 de:['Senior-Softwareentwickler und','Technischer Leiter','Erkunde meine Engineering-Welt.'],
 fr:['Ingénieur logiciel senior et','Responsable technique','Explorez mon univers d’ingénierie.'],
 es:['Ingeniero de software sénior y','Líder técnico','Explora mi mundo de la ingeniería.'],
 it:['Ingegnere software senior e','Responsabile tecnico','Esplora il mio mondo dell’ingegneria.'],
 pt:['Engenheiro de software sênior e','Líder técnico','Explore meu mundo da engenharia.'],
 nl:['Senior software-engineer en','Technisch leider','Verken mijn technische wereld.'],
 ru:['Старший инженер-программист и','Технический руководитель','Исследуйте мой мир инженерии.'],
 uk:['Старший інженер-програміст і','Технічний керівник','Дослідіть мій світ інженерії.'],
 pl:['Starszy inżynier oprogramowania i','Lider techniczny','Odkryj mój świat inżynierii.'],
 'zh-CN':['高级软件工程师及','技术负责人','探索我的技术世界。'],
 ja:['シニアソフトウェアエンジニア兼','テクニカルリード','私のエンジニアリングの世界を探索してください。'],
 ko:['시니어 소프트웨어 엔지니어 및','기술 리드','저의 엔지니어링 세계를 탐험하세요.'],
 hi:['वरिष्ठ सॉफ़्टवेयर इंजीनियर और','तकनीकी प्रमुख','मेरी इंजीनियरिंग की दुनिया का अन्वेषण करें।'],
 id:['Insinyur Perangkat Lunak Senior dan','Pemimpin Teknis','Jelajahi dunia rekayasa saya.'],
};
const faCorrections={
 'Backend':'بک‌اند','Frontend':'فرانت‌اند','Data engineering':'مهندسی داده','Databases':'پایگاه‌های داده','Database engineering':'مهندسی پایگاه داده',
 'AI & Automation':'هوش مصنوعی و اتوماسیون','DevOps & Linux':'دواپس و لینوکس','Commerce':'تجارت الکترونیک',
 'Technical Lead':'سرپرست فنی','Backend & API engineering':'مهندسی بک‌اند و رابط برنامه‌نویسی',
 'Frontend & product interfaces':'فرانت‌اند و رابط کاربری محصولات','Data engineering & pipelines':'مهندسی داده و خط لوله‌های پردازش',
 'AI integration & automation':'یکپارچه‌سازی هوش مصنوعی و اتوماسیون','WordPress & commerce systems':'وردپرس و سامانه‌های تجارت الکترونیک',
 'Project progress':'وضعیت پیشرفت پروژه','Implementation & technical scope':'پیاده‌سازی و دامنه فنی',
 'Project overview':'معرفی پروژه','Project stage':'مرحله توسعه پروژه','Readiness':'آمادگی',
 'Repository at a glance':'نمای کلی مخزن کد','Business model canvas':'بوم مدل کسب‌وکار',
 'HEXA code-readiness estimate':'برآورد آمادگی کد از سوی HEXA','Original public projects':'پروژه‌های عمومی و غیرفورک',
 'Public · original repository':'عمومی · مخزن اصلی (غیرفورک)','Senior Software Engineer':'مهندس ارشد نرم‌افزار',
 'Senior Full-Stack/WordPress Developer':'توسعه‌دهنده ارشد فول‌استک / وردپرس',
 'Data Engineer':'مهندس داده','Open to remote work':'آماده همکاری از راه دور',
 'Load the language model?':'مدل زبان بارگذاری شود؟','Awaiting download permission':'در انتظار مجوز دانلود',
 'Model not loaded':'مدل بارگذاری نشده است','Not loaded':'بارگذاری نشده','AI terminal':'پایانه هوش مصنوعی',
 'Private by design':'حریم خصوصی در اولویت است','Compute mode':'حالت پردازش','Ready':'آماده',
 'Fast · concise answers':'سریع · پاسخ‌های کوتاه','Reasoning · slower, more tokens':'استدلالی · کندتر با توکن‌های بیشتر',
 'Move forward':'حرکت به جلو','Move backward':'حرکت به عقب','Move left':'حرکت به چپ','Move right':'حرکت به راست',
 'Find a project…':'یافتن پروژه…','All sectors':'همه بخش‌ها','Technology stack':'پشته فناوری',
 'Game controls':'کنترل‌های بازی','Game settings':'تنظیمات بازی','Graphics quality':'کیفیت گرافیک',
 'Reset your position':'بازنشانی موقعیت شما','Official website':'وب‌سایت رسمی',
 'Nexus home':'صفحه اصلی نکسوس','Nexus District':'منطقه نکسوس',
 'Recently synced from GitHub':'همگام‌سازی اخیر با GitHub','Saved public catalogue · live sync unavailable':'فهرست عمومی ذخیره‌شده · همگام‌سازی آنلاین در دسترس نیست',
 'Public · original':'عمومی · غیرفورک','Last GitHub update':'آخرین به‌روزرسانی در GitHub','Mvp':'MVP',
 'Assessment confidence':'میزان اطمینان ارزیابی','Reviewed revision':'نسخه بررسی‌شده','Source checked':'تاریخ بررسی منبع','Assessed':'تاریخ ارزیابی','Tests executed by reviewer':'اجرای آزمون‌ها توسط ارزیاب',
 'Use movement controls to take over.':'برای کنترل دستی از کلیدهای حرکت استفاده کنید.',
 'Press E, pinch thumb + index, or choose Enter.':'کلید E را بزنید، شست و اشاره را به هم نزدیک کنید یا «ورود» را انتخاب کنید.',
 'Press E, pinch thumb + index, or choose Inspect.':'کلید E را بزنید، شست و اشاره را به هم نزدیک کنید یا «بررسی» را انتخاب کنید.',
 '3D environment. Use WASD or arrow keys to walk, drag to look, click a destination, or press E to interact.':'محیط سه‌بعدی. با WASD یا کلیدهای جهت حرکت کنید؛ برای تغییر زاویه دید بکشید، مقصد انتخاب کنید یا E را برای تعامل بزنید.',
 'Model downloads: Hugging Face · Runtime: Transformers.js':'دانلود مدل: Hugging Face · محیط اجرا: Transformers.js',
 '{count} original public projects':'{count} پروژه عمومی و غیرفورک','{count} matching projects':'{count} پروژه مطابق جست‌وجو','{count} matching project':'{count} پروژه مطابق جست‌وجو',
 'Enter {name}':'ورود به {name}','Inspect {name}':'بررسی {name}','Explore {name}':'کاوش {name}','Traveling to {name}':'در حال حرکت به‌سوی {name}',
 'Page {current} / {total}':'صفحه {current} از {total}','/ WASD Move':'/ WASD حرکت','Thinking…':'در حال پردازش…',
 'Original English':'متن اصلی انگلیسی','Translation is a machine-assisted draft; verify technical details with the original.':'ترجمه با کمک ماشین تهیه شده است؛ جزئیات فنی را با متن اصلی مقایسه کنید.',
};
function glossary(){
 const labels=primaryRoles[lang]||primaryRoles.en;
 return {...reviewedGlossary(lang),...technicalGlossary(lang),...nameGlossary(lang),...reviewedUI(lang),...runtimePhrases(lang),...sourceLabels(lang),...projectStates(lang),...voiceGlossary(lang),'Senior Software Engineer &':labels[0],'Technical Lead':labels[1],'Explore the world I build in.':labels[2],...(lang==='fa'?{...faCorrections,...faReviewed}:{}),...academicGlossary(lang),...avatarGlossary(lang)};
}
function refreshIndex(){
 reviewed=glossary();folded=new Map();reviewedFolded=new Map();
 // Last write wins: reviewed labels intentionally override machine-translated drafts.
 for(const source of [dict,reviewed])for(const [k,v] of Object.entries(source))if(typeof v==='string'&&v.trim())folded.set(normalize(k).toLocaleLowerCase('en'),v);
 reviewedFolded=new Map(Object.entries(reviewed).map(([k,v])=>[normalize(k).toLocaleLowerCase('en'),v]));
 templates=[];
 for(const k of [...new Set([...Object.keys(dict),...Object.keys(reviewed)])].filter(k=>/\{\w+\}/.test(k))){
  const keys=[...k.matchAll(/\{(\w+)\}/g)].map(m=>m[1]);
  const pattern=normalize(k).split(/\{\w+\}/).map(escapeRegex).join('(.+?)');
  templates.push({k,keys,re:new RegExp('^'+pattern+'$','i')});
 }
 templates.sort((a,b)=>b.k.length-a.k.length);
}
refreshIndex();
function exact(s){const key=normalize(s);return reviewed[key]??reviewedFolded.get(key.toLocaleLowerCase('en'))??dict[key]??folded.get(key.toLocaleLowerCase('en'));}
function interpolate(source,translated,keys,values){
 let s=translated,idx=0;const groups=[...s.matchAll(/\{[^}]+\}/g)];
 if(groups.length!==keys.length)return null;
 const allNamed=groups.every(m=>keys.includes(m[0].slice(1,-1).toLowerCase()));
 if(!allNamed&&keys.length>1)return null;
 return s.replace(/\{([^}]+)\}/g,(_,name)=>{
  const key=allNamed?name.toLowerCase():keys[idx++];
  return tr(String(values[key]??''),false);
 });
}
const preserved=/^(?:https?:\/\/|mailto:|tel:|[+#]?\d[\d\s.:/–—%+-]*$|[A-Za-z0-9-]+\.(?:js|mjs|json|html|onnx)$)/;
export function tr(value,composed=true){
 const str=String(value??'');if(lang==='en'||!str.trim()||preserved.test(str.trim()))return str;
 const clean=normalize(str);const hit=exact(clean); if(hit!==undefined&&!/\{\w+\}/.test(clean))return str.replace(str.trim(),normalizeOwnerName(str,hit,lang));
 if(composed){
  for(const {k,keys,re} of templates){const m=clean.match(re);if(!m)continue;
   const translated=interpolate(k,exact(k),keys,Object.fromEntries(keys.map((key,i)=>[key,m[i+1]])));
   if(translated)return translated;
  }
  // Dynamic counters, source-name headings and composed sector labels use stable separators.
  for(const sep of [' · ',' / ',' | ',' — '])if(clean.includes(sep)){
   const parts=clean.split(sep),translated=parts.map(p=>tr(p,true));
   if(parts.some((p,i)=>p!==translated[i]))return translated.join(sep);
  }
  // Menu labels placed after a fixed action word. Do not alter repository identifiers.
  const m=clean.match(/^(✓ |○ |← |↗ )(.+)$/);
  if(m){const converted=tr(m[2],false);if(converted!==m[2])return m[1]+converted}
 }
 return normalizeOwnerName(str,str,lang);
}
export const currentLanguage=()=>supported.get(lang);
export const currentTheme=()=>theme;
function persist(){storage.write(KEY,{lang,theme})}
function fire(name){window.dispatchEvent(new CustomEvent(name,{detail:{lang,theme}}));}
function updateRoot(){
 const l=currentLanguage(),root=document.documentElement;
 syncResumeLinks(l.code);root.lang=l.code;root.dir=l.dir;root.dataset.language=l.code;root.dataset.theme=theme;
 root.style.setProperty('--locale-font',`"${l.font}"`);
 const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=theme==='light'?'#eef3f6':'#11181e';
}
function loadFont(){
 const l=currentLanguage();
 // One language font stylesheet is fetched at a time; the browser caches each.
 let link=document.getElementById('locale-font');
 const href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(l.font).replace(/%20/g,'+')+':wght@400;500;600;700&display=swap';
 if(link?.getAttribute('href')===href)return;
 if(!link){link=document.createElement('link');link.id='locale-font';link.rel='stylesheet';document.head.append(link)}
 const expected=lang;
 link.onload=()=>{document.fonts?.ready.then(()=>{if(lang===expected)fire('nexus:fonts')})};
 link.href=href;
}
const attrNames=['title','aria-label','placeholder','alt'];
const skip='script,style,noscript,code,pre,.message-text,.readme-preview,.repo-name,[data-no-translate],#locale-select,#weather-results,.weather-report,.brand .logo > span';
function excluded(el){return !el||!!el.closest(skip)||el.isContentEditable;}
function translateText(node){
 if(excluded(node.parentElement)||node.parentElement?.closest('textarea'))return;
 const value=node.nodeValue||'';if(!value.trim())return;
 let record=roots.get(node);
 if(!record||value!==record.rendered){record={source:value,rendered:value};roots.set(node,record)}
 let converted=tr(record.source);
 if(packReady&&lang!=='en'&&node.parentElement?.hasAttribute('data-public-copy')&&converted===record.source&&record.source.trim().length>30){converted=tr('No localized description has been prepared for this repository. Open GitHub to read its original description.');}
 if(converted!==value){record.rendered=converted;node.nodeValue=converted}
 else record.rendered=value;
 if(node.parentElement?.hasAttribute('data-public-copy')){
  if(converted!==record.source||lang==='en'){node.parentElement.removeAttribute('lang');node.parentElement.removeAttribute('dir');node.parentElement.removeAttribute('data-original-copy')}
  else if(packReady&&lang!=='en'){node.parentElement.setAttribute('lang','en');node.parentElement.setAttribute('dir','ltr');node.parentElement.setAttribute('data-original-copy','')}
 }
}
function translateAttrs(element){
 if(!element||excluded(element))return;
 let record=attributes.get(element);if(!record){record=new Map();attributes.set(element,record)}
 for(const attr of attrNames){let v=element.getAttribute(attr);if(!v)continue;let pair=record.get(attr);if(!pair||pair.rendered!==v){pair={source:v,rendered:v};record.set(attr,pair)}
  const translation=tr(pair.source);if(translation!==v){pair.rendered=translation;element.setAttribute(attr,translation)}
 }
}
function translateTree(root){
 if(root.nodeType===Node.TEXT_NODE){translateText(root);return}
 if(root.nodeType!==Node.ELEMENT_NODE||excluded(root))return;
 translateAttrs(root);const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
 for(let n=walker.nextNode();n;n=walker.nextNode()){if(n.nodeType===Node.TEXT_NODE)translateText(n);else translateAttrs(n)}
}
let observer;
function translateDocument(){
 if(!document.body)return;
 translateTree(document.body);
 const title=document.querySelector('title');if(title)translateTree(title);
}
function updateControl(){
 document.documentElement.style.setProperty('--thinking-label',JSON.stringify(tr('Thinking…')));
 if(!languageSelect)return;
 languageSelect.value=lang;
 languageSelect.setAttribute('aria-label',tr('Language'));
 languageSelect.title=tr('Language');
 const next=theme==='dark'?'Light theme':'Dark theme';
 themeToggle.setAttribute('aria-label',tr(next));themeToggle.title=tr(next);
 themeToggle.setAttribute('aria-pressed',String(theme==='light'));
 themeToggle.dataset.theme=theme;
}
export function changeTheme(next){if(!['dark','light'].includes(next))return;theme=next;updateRoot();persist();updateControl();fire('nexus:theme')}
export async function loadLocalePack(next){if(next==='en')return {};if(!supported.has(next))throw Error('Unsupported locale');const mod=await import(new URL('./locales/'+next+'.mjs',import.meta.url).href);return mod.default}
export async function changeLanguage(next){
 if(!supported.has(next))return;
 if(translatorNotice)translatorNotice.hidden=true;
 const revision=++ticket;packReady=false;lang=next;dict={};refreshIndex();updateRoot();persist();loadFont();updateControl();translateDocument();fire('nexus:locale');
 if(next!=='en'){
  try{
   let pack=dictionaries.get(next);if(!pack){pack=await loadLocalePack(next);dictionaries.set(next,pack)}
   if(revision!==ticket)return;dict=pack;packReady=true;refreshIndex();translateDocument();updateControl();fire('nexus:locale');
  }catch{if(revision===ticket){if(translatorNotice){translatorNotice.hidden=false;translatorNotice.textContent=tr('Translation files are missing from the installed site.')}}}
 }
}
function attach(){
 const bar=document.querySelector('.topbar')||document.querySelector('body>header nav');
 if(!bar)return;
 const controls=document.createElement('div');controls.className='site-preferences';controls.dataset.noTranslate='';
 themeToggle=document.createElement('button');themeToggle.type='button';themeToggle.className='theme-toggle';
 themeToggle.innerHTML='<svg class="sun-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><svg class="moon-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M20.9 14.2A8.7 8.7 0 0 1 9.8 3.1 9.1 9.1 0 1 0 20.9 14.2Z"/></svg>';
 themeToggle.onclick=()=>changeTheme(theme==='dark'?'light':'dark');
 languageSelect=document.createElement('select');languageSelect.id='locale-select';languageSelect.className='locale-select';languageSelect.dir='auto';
 for(const l of LANGUAGES){const o=document.createElement('option');o.value=l.code;o.lang=l.code;o.dir=l.dir;o.textContent=l.name;languageSelect.append(o)}
 languageSelect.onchange=()=>{translatorNotice.hidden=true;void changeLanguage(languageSelect.value)};
 controls.append(themeToggle,languageSelect);bar.append(controls);
 translatorNotice=document.createElement('p');translatorNotice.className='translation-notice';translatorNotice.hidden=true;translatorNotice.setAttribute('role','status');document.body.append(translatorNotice);
 // Keep the game HUD below a wrapping and multilingual navigation bar.
 if(bar.classList.contains('topbar'))new ResizeObserver(()=>document.documentElement.style.setProperty('--header-height',bar.getBoundingClientRect().height+'px')).observe(bar);
 updateControl();
}
function start(){
 updateRoot();attach();try{localStorage.removeItem('nexus-public-translations-v1')}catch{};observer=new MutationObserver(records=>{
  for(const m of records){if(m.type==='childList'){m.addedNodes.forEach(n=>translateTree(n))}
   else if(m.type==='characterData')translateText(m.target);
   else if(m.type==='attributes')translateAttrs(m.target)}
 });
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrNames});
 if(document.head.querySelector('title'))observer.observe(document.head.querySelector('title'),{childList:true,characterData:true,subtree:true});
 void changeLanguage(lang);
}
if(typeof document!=='undefined'){updateRoot();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();}
