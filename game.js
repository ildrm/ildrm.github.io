import {applyPageSEO} from './seo.mjs';
import {tr,currentTheme,currentLanguage} from './preferences.mjs';
import {resumeLink} from './resume-links.mjs';
import {portfolio} from './data.js';
import {levels} from './game-data.js';
import {createGame} from './game-world.js';
import {sound} from './audio-engine.js';
import {installExtras,markRoom,markObject} from './extras.js';
import {demoFor,repositoryDetails} from './project-demos.js';
import {loadHexaDetails,getProjectDetail,projectDetails} from './project-details.js';
import {exhibitDetail} from './exhibit-details.js';
const $=s=>document.querySelector(s);
const el=(tag,attrs={},children=[])=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else n.setAttribute(k,v)}for(const c of children){if(c!=null)n.append(c)}return n;};
const routeFile=id=>id==='home'?'index.html':id+'.html';
const routeFromURL=()=>{const file=location.pathname.split('/').filter(Boolean).pop()?.replace(/\.html$/,'')||'home';return levels[file]?file:'home'};
const tags=(items,isProject=false)=>el('div',{class:'tags'},items.map((t,i)=>el('span',{text:t,...(isProject&&i>0&&!['Archived','Public · original'].includes(t)?{'data-no-translate':''}:{})})));
const action=(text,href,secondary=false)=>el('a',{class:'button-link'+(secondary?' secondary-link':''),href,text,...(href.startsWith('http')?{target:'_blank',rel:'noopener noreferrer'}:{})});
let level=routeFromURL(),engine,selected=null,nearby=null,traveling=null,transitioning=false,drawMapState=null,drawerState=null;
let extrasInstalled=false;let originalFocus=null,projectCatalog=null,catalogModule=null,directorySector='',directoryQuery='';
function projectStatus(){return projectCatalog?.source==='live'?'Live from GitHub':projectCatalog?.source==='cache'?'Recently synced from GitHub':projectCatalog?.source==='snapshot'?'Saved public catalogue · live sync unavailable':'Catalogue unavailable'}
async function prepareProjects(force=false){catalogModule||=await import('./project-catalog.js');const [fresh]=await Promise.all([catalogModule.loadProjectCatalog({force}),loadHexaDetails()]);projectCatalog=fresh;levels.projects.nodes=fresh.nodes;levels.projects.sectors=catalogModule.sectors;return fresh;}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const labels=$('#world-labels');
function renderDirectory(){const data=levels[level],items=$('#directory-items');items.replaceChildren();if(level==='projects'){const query=directoryQuery.toLowerCase().trim();for(const zone of levels.projects.sectors){const matches=data.nodes.filter(n=>n.sector===zone.id&&(!directorySector||zone.id===directorySector)&&(!query||(n.name+' '+n.description+' '+tr(n.description)+' '+n.language+' '+(n.tags||[]).join(' ')).toLowerCase().includes(query)));if(!matches.length)continue;const h=el('div',{class:'sector-heading'},[el('span',{class:'sector-dot',style:'--sector-color:'+zone.color}),el('strong',{text:zone.name}),el('button',{type:'button',class:'sector-travel',text:'Visit','aria-label':'Travel to '+zone.name})]);h.querySelector('button').onclick=()=>{closeInspector(false);engine.travelZone(zone.id);toggleDirectory(false)};items.append(h);for(const n of matches){const button=el('button',{class:'directory-item','data-node':n.id,type:'button',title:n.name},[el('b',{style:'background:'+n.color,'aria-hidden':'true'}),el('span',{text:n.name,class:'repo-name'})]);button.onclick=()=>{closeInspector(false);engine.go(n.id);toggleDirectory(false)};items.append(button)}}if(!items.children.length)items.append(el('p',{class:'helper',text:'No matching projects.'}))}else for(const n of data.nodes){const button=el('button',{class:'directory-item','data-node':n.id,type:'button'},[el('b',{'aria-hidden':'true'}),el('span',{text:n.destination?n.title:n.label})]);button.onclick=()=>{closeInspector(false);engine.go(n.id);if(innerWidth<760)toggleDirectory(false)};items.append(button)}updateActive()}
function setLocation(id){markRoom(id);const levelData=levels[id];document.body.dataset.level=id;$('#exit-room').hidden=id==='home';applyPageSEO(id);$('#location').textContent=levelData.title.toUpperCase();$('#district-title').replaceChildren();if(id==='home'){$('#district-title').append('Shahin',el('br'),'Ilderemi',el('span',{text:'.'}));$('#district-subtitle').replaceChildren('Senior Software Engineer &',el('br'),'Technical Lead');$('#district-description').textContent='Explore the world I build in.'}else{$('#district-title').append(levelData.title,el('span',{text:'.'}));$('#district-subtitle').textContent=levelData.subtitle;$('#district-description').textContent=levelData.description}document.querySelectorAll('#nav a').forEach(a=>{if(a.dataset.route===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});$('#directory-count').textContent=String(levelData.nodes.length).padStart(2,'0');$('#list-header').textContent=id==='home'?'TRAVEL TO':id==='projects'?'FIND A PROJECT':'INSPECT AN EXHIBIT';$('#project-controls')?.remove();$('#project-status')?.remove();const map=$('#minimap');map.width=270;map.height=id==='projects'?230:180;$('.map-heading span').textContent=id==='projects'?'FOUNDRY MAP':'LOCAL MAP';if(id==='projects'){$('#district-subtitle').textContent=levelData.nodes.length+' original public projects';$('#district-description').textContent='Explore eight engineering sectors, or use the directory to travel directly to a project.';$('#identity').append(el('div',{id:'project-status',class:'project-status',text:projectStatus()}));const search=el('input',{id:'directory-search',type:'search',placeholder:'Find a project…','aria-label':'Find a project'}),select=el('select',{'aria-label':'Project sector'},[el('option',{value:'',text:'All sectors'}),...levelData.sectors.filter(z=>levelData.nodes.some(n=>n.sector===z.id)).map(z=>el('option',{value:z.id,text:z.name}))]);const refresh=el('button',{type:'button',class:'catalog-refresh',text:'Refresh from GitHub'});refresh.onclick=async()=>{refresh.disabled=true;refresh.textContent='Syncing…';closeInspector(false);engine.setLocked(true);await prepareProjects(true);if(level==='projects'){engine.load('projects',levels.projects);selected=null;nearby=null;traveling=null;setLocation('projects');updatePrompt();engine.setLocked(false);toggleDirectory(true)}};directorySector='';directoryQuery='';search.oninput=()=>{directoryQuery=search.value;renderDirectory()};select.onchange=()=>{directorySector=select.value;renderDirectory()};$('#directory-items').before(el('div',{id:'project-controls',class:'project-controls'},[search,select,refresh]))}renderDirectory();const browse=$('#browse-records');browse.hidden=id==='home'||id==='contact'||!['projects','experience','skills'].includes(id);browse.textContent=id==='projects'?'Search all projects':id==='experience'?'All roles & education':'All technologies';browse.onclick=()=>openRecords(id);toggleDirectory(false)}
function toggleDirectory(requested){const panel=$('#directory'),open=requested===undefined?panel.hidden:requested;panel.hidden=!open;$('#directory-toggle').setAttribute('aria-expanded',String(open))}
$('#directory-toggle').onclick=()=>toggleDirectory();
function setTarget(node){
 if(node)sound.select();traveling=node||null;
 if(node)selected=node.id;
 updateActive();updatePrompt();
}
function updateActive(){document.querySelectorAll('.directory-item').forEach(b=>b.classList.toggle('active',b.dataset.node===selected))}
function setProximity(node){nearby=node||null;updatePrompt()}
function updatePrompt(){
 const key=$('#prompt-key'),title=$('#prompt-title'),info=$('#prompt-info'),btn=$('#interact');
 if(traveling){key.textContent='···';title.textContent='Traveling to '+traveling.label;info.textContent='Use movement controls to take over.';btn.hidden=true;}
 else if(nearby){key.textContent='E';title.textContent=nearby.destination?'Enter '+nearby.title:'Inspect '+nearby.label;info.textContent=nearby.destination?'Press E, pinch thumb + index, or choose Enter.':'Press E, pinch thumb + index, or choose Inspect.';btn.textContent=nearby.destination?'Enter':'Inspect';btn.hidden=false;}
 else{key.textContent='E';title.textContent=level==='home'?'Choose a destination':'Explore '+levels[level].title;info.textContent=level==='home'?'Click a gate or walk toward it.':'Approach an exhibit to illuminate it, then press E to inspect.';btn.hidden=true;}
}
$('#interact').onclick=()=>engine.interact();
async function navigate(id,{history=true,instant=false,after=null}={}){if(!levels[id]||transitioning)return;if(id===level&&engine.getWorld()){closeInspector(false);if(after)after();else engine.reset();return}transitioning=true;closeInspector(false);engine.setLocked(true);nearby=null;traveling=null;selected=null;const trans=$('#transition');$('#transition-text').textContent=id==='projects'?'Connecting to GitHub…':levels[id].title;trans.classList.add('on');if(id==='projects')await prepareProjects();const change=()=>{level=id;if(history)window.history.pushState({level:id},'',routeFile(id));setLocation(id);engine.load(id,levels[id]);updatePrompt();engine.setLocked(false);setTimeout(()=>{trans.classList.remove('on');transitioning=false;$('#view').focus({preventScroll:true});after?.()},reduced?0:170)};setTimeout(change,instant||reduced?0:270)}
function onArrival(node){
 sound.select();traveling=null;selected=node.id;updateActive();updatePrompt();
 if(node.destination){navigate(node.destination);return}
 openNode(node);
}
function openDrawer(title,context,content,isRepo=false){
 const ins=$('#inspector');originalFocus=document.activeElement;$('#inspector-title').toggleAttribute('data-no-translate',isRepo);$('#inspector-title').textContent=title;$('#inspector-context').textContent=context.toUpperCase();$('#inspector-copy').replaceChildren(...content);ins.hidden=false;ins.querySelector('.inspector-body').scrollTop=0;engine.setLocked(true);$('#close-inspector').focus({preventScroll:true});
}
function closeInspector(refocus=true){
 const ins=$('#inspector');if(ins.hidden)return;ins.hidden=true;drawerState=null;engine?.setLocked(transitioning||!$('#help').hidden||($('#extras')&&!$('#extras').hidden));if(refocus)$('#view').focus({preventScroll:true});
}
$('#close-inspector').onclick=()=>closeInspector(true);
function jobCard(j){return el('article',{class:'record'},[el('h3',{text:j.title}),el('small',{text:j.org+' · '+j.date}),el('p',{text:j.meta}),j.details.length?el('ul',{},j.details.map(d=>el('li',{text:d}))):null,j.tech?el('p',{text:'Technologies: '+j.tech}):null])}
function educationContent(){return [el('div',{class:'drawer-section'},[el('h3',{text:'Education'}),...portfolio.education.map(e=>el('article',{class:'record'},[el('h3',{text:e.title}),el('small',{text:e.org+' · '+e.date}),e.details?el('p',{text:e.details}):null]))]),el('div',{class:'drawer-section'},[el('h3',{text:'Publications'}),...portfolio.publications.map(p=>el('article',{class:'record'},[el('h3',{text:p})]))])]}
function openNode(node){
 markObject(level,node);drawerState=node;const content=[el('p',{text:node.description,...(level==='projects'?{'data-public-copy':''}:{})})];if(node.tags?.length)content.push(tags(node.tags,level==='projects'));const detail=exhibitDetail(level,node);if(detail)content.push(el('section',{class:'drawer-section'},[el('h3',{text:detail[0]}),...detail.slice(1).map(t=>el('p',{text:t}))]));
 if(['skills','devops','data','ai','architecture','innovation'].includes(level)&&node.tags?.length){const linked=el('section',{class:'drawer-section'},[el('h3',{text:'Explore related projects'})]);const terms=node.tags.slice(0,4);for(const term of terms){const b=el('button',{class:'button-link secondary-link mini-link',text:term,type:'button'});b.onclick=()=>{closeInspector(false);navigate('projects',{after:()=>{directoryQuery=term;const field=$('#directory-search');if(field)field.value=term;renderDirectory();toggleDirectory(true)}})};linked.append(b)}content.push(linked);}

 if(node.href&&level!=='experience')content.push(action(node.action,node.href));
 if(level==='experience'&&node.jobs){content.push(el('div',{class:'drawer-section'},[el('h3',{text:'Professional record'}),...node.jobs.map(i=>jobCard(portfolio.jobs[i]))]));}
 if(node.id==='education')content.push(...educationContent());
 if(level==='contact'&&(node.id==='email'||node.id==='phone')){
  const copy=el('button',{class:'button-link secondary-link',type:'button',text:'Copy details'});copy.onclick=async()=>{try{await navigator.clipboard.writeText(node.tags[0]);copy.textContent='Copied';}catch{copy.textContent='Copy unavailable';}};content.push(copy);
 }
 if(node.id==='profile'){const photo=el('img',{src:'assets/shahin-portrait.webp',alt:'Portrait of Shahin Ilderemi',class:'profile-photo'});content.unshift(photo);content.push(action('Classic portfolio','portfolio.html'),resumeLink(currentLanguage().code));}
 if(level==='library'&&['academic','publications'].includes(node.id))content.push(...educationContent());
 if(node.related?.length){const related=el('section',{class:'drawer-section'},[el('h3',{text:'Related public projects'})]);for(const name of node.related){const b=el('button',{class:'button-link secondary-link',text:name,type:'button'});b.onclick=()=>{closeInspector(false);navigate('projects',{after:()=>engine.go('repo-'+name.toLowerCase())})};related.append(b)}content.push(related);}
 if(level==='innovation'&&node.id==='prototype-terminal')content.push(el('div',{class:'demo-panel'},[el('h3',{text:'Hidden signal discovered'}),el('p',{text:'You found the Innovation Hangar terminal. Your achievement has been added to the field log.'})]));
 if(level==='projects'){content.push(...projectDetails(node));const demo=demoFor(node);if(demo)content.push(demo);content.push(repositoryDetails(node,{autoRead:!getProjectDetail(node)}));}
 if(level==='projects'){if(node.stars!==null||node.updated){const line=[node.stars!==null?node.stars+' '+(node.stars===1?'star':'stars'):null,node.updated?'Updated '+new Date(node.updated).toLocaleDateString(document.documentElement.lang,{year:'numeric',month:'short',day:'numeric'}):null].filter(Boolean).join(' · ');content.push(el('p',{class:'helper',text:line}));}const b=el('button',{class:'button-link secondary-link',text:'Find another project',type:'button'});b.onclick=()=>openRecords('projects');content.push(b);}
 openDrawer(node.title,levels[level].title,content,level==='projects');
}
function openRecords(id){
 if(id==='projects'){const projects=levels.projects.nodes,sectors=levels.projects.sectors;const search=el('input',{type:'search',placeholder:'Search projects','aria-label':'Search projects'}),lang=el('select',{'aria-label':'Language'},[el('option',{value:'',text:'All languages'}),...[...new Set(projects.map(r=>r.language))].filter(Boolean).sort().map(l=>el('option',{value:l,text:l}))]),sector=el('select',{'aria-label':'Sector'},[el('option',{value:'',text:'All sectors'}),...sectors.map(z=>el('option',{value:z.id,text:z.name}))]);const count=el('div',{class:'repo-count',role:'status'}),rows=el('div',{}),previous=el('button',{type:'button',text:'Previous'}),next=el('button',{type:'button',text:'Next'}),position=el('span'),per=10;let page=1;function refresh(){const q=search.value.toLowerCase().trim(),filtered=projects.filter(r=>(!q||(r.name+' '+r.description+' '+tr(r.description)+' '+(r.tags||[]).join(' ')).toLowerCase().includes(q))&&(!lang.value||r.language===lang.value)&&(!sector.value||r.sector===sector.value)).sort((a,b)=>a.name.localeCompare(b.name));const pages=Math.max(1,Math.ceil(filtered.length/per));page=Math.min(page,pages);count.textContent=filtered.length+' matching '+(filtered.length===1?'project':'projects');rows.replaceChildren(...filtered.slice((page-1)*per,page*per).map(r=>{const visit=el('button',{class:'button-link secondary-link mini-link',type:'button',text:'Visit exhibit'});visit.onclick=()=>{closeInspector(false);engine.go(r.id)};return el('article',{class:'record'},[el('h3',{},[el('a',{href:r.href,text:r.name,class:'repo-name',target:'_blank',rel:'noopener noreferrer'})]),el('small',{text:(r.language||'Open source')+' · '+sectors.find(z=>z.id===r.sector).name}),el('p',{text:r.description,'data-public-copy':''}),visit])}));if(!filtered.length)rows.append(el('p',{text:'No matching projects.'}));position.textContent='Page '+page+' / '+pages;previous.disabled=page<=1;next.disabled=page>=pages}search.oninput=()=>{page=1;refresh()};lang.onchange=sector.onchange=()=>{page=1;refresh()};previous.onclick=()=>{page--;refresh()};next.onclick=()=>{page++;refresh()};refresh();openDrawer('Project directory','Project Foundry',[el('p',{text:projects.length+' eligible public original repositories. Every project has a physical exhibit in the Foundry.'}),el('div',{class:'search'},[search,el('div',{class:'filters'},[lang,sector])]),count,rows,el('div',{class:'pager'},[previous,position,next]),action('Live GitHub repositories','https://github.com/ildrm?tab=repositories')]);
 }else if(id==='experience'){openDrawer('Professional record','Career Archive',[...portfolio.jobs.map(jobCard),...educationContent()]);}
 else if(id==='skills'){openDrawer('Engineering capabilities','Systems Lab',levels.skills.nodes.map(n=>el('article',{class:'record'},[el('h3',{text:n.title}),el('p',{text:n.description}),tags(n.tags)])))}
}
function drawMap(world,position,yaw,active){
 const canvas=$('#minimap'),ctx=canvas.getContext('2d');const w=canvas.width,h=canvas.height,b=world.bounds;const scale=Math.min((w-32)/(b.maxX-b.minX),(h-24)/(b.maxZ-b.minZ));const scaleX=world.project?(w-36)/(b.maxX-b.minX):scale,scaleY=world.project?(h-24)/(b.maxZ-b.minZ):scale;const offX=(w-(b.maxX-b.minX)*scaleX)/2,offY=(h-(b.maxZ-b.minZ)*scaleY)/2;
 const px=x=>offX+(x-b.minX)*scaleX,py=z=>offY+(z-b.minZ)*scaleY;
 const light=currentTheme()==='light';drawMapState={scaleX,scaleY,offX,offY,b,world,px,py};ctx.clearRect(0,0,w,h);ctx.fillStyle=light?'#e4edf3':'#13202b';ctx.fillRect(0,0,w,h);
 if(world.project){for(const zone of world.zones){const a=py(zone.back),zz=py(zone.front);ctx.fillStyle=zone.color+'1c';ctx.fillRect(px(b.minX),a,(b.maxX-b.minX)*scaleX,zz-a);ctx.strokeStyle=zone.color+'8c';ctx.strokeRect(px(b.minX),a,(b.maxX-b.minX)*scaleX,zz-a)}}ctx.strokeStyle=light?'#adbfc9':'#405362';ctx.lineWidth=1;ctx.beginPath();
 for(let x=b.minX;x<=b.maxX;x+=world.project?10:4){ctx.moveTo(px(x),py(b.minZ));ctx.lineTo(px(x),py(b.maxZ))}
 for(let z=b.minZ;z<=b.maxZ;z+=world.project?19:4){ctx.moveTo(px(b.minX),py(z));ctx.lineTo(px(b.maxX),py(z))}
 ctx.stroke();ctx.strokeStyle=light?'#607e8d':'#718793';ctx.lineWidth=1.5;ctx.strokeRect(px(b.minX),py(b.minZ),(b.maxX-b.minX)*scaleX,(b.maxZ-b.minZ)*scaleY);
 for(const ob of world.project?[]:world.solids){ctx.fillStyle=light?'#a1b6c2':'#536875';ctx.fillRect(px(ob.x-ob.w/2),py(ob.z-ob.d/2),ob.w*scale,ob.d*scale)}
 for(const st of world.stations){const x=px(st.target.x),y=py(st.target.z);ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle=active===st.node.id?'#fff1d6':st.node.color||'#ed873f';const radius=world.project?2.0:3.4;ctx.fillRect(-radius,-radius,radius*2,radius*2);if(active===st.node.id){ctx.strokeStyle='#ffce9d';ctx.lineWidth=1.5;ctx.strokeRect(-6,-6,12,12)}ctx.restore()}
 const x=px(position.x),y=py(position.z);ctx.save();ctx.translate(x,y);ctx.rotate(yaw);ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(5.5,6.5);ctx.lineTo(0,3.8);ctx.lineTo(-5.5,6.5);ctx.closePath();ctx.fillStyle=light?'#1b5470':'#d9f3ff';ctx.fill();ctx.strokeStyle=light?'#f8fbfd':'#09141b';ctx.lineWidth=1;ctx.stroke();ctx.restore();
 ctx.font='600 12px monospace';ctx.fillStyle=light?'#355569':'#bacad5';ctx.fillText('N',w-15,15);ctx.beginPath();ctx.moveTo(w-10,19);ctx.lineTo(w-10,28);ctx.strokeStyle=light?'#355569':'#bacad5';ctx.stroke();
}
$('#minimap').onclick=e=>{
 if(!drawMapState||!$('#inspector').hidden)return;const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*e.currentTarget.width,y=(e.clientY-r.top)/r.height*e.currentTarget.height;
 const m=drawMapState;const near=m.world.stations.map(st=>({st,d:Math.hypot(m.px(st.target.x)-x,m.py(st.target.z)-y)})).sort((a,b)=>a.d-b.d)[0];if(near&&near.d<(m.world.project?5.5:12)){engine.go(near.st.node.id);return}
 engine.goPoint((x-m.offX)/m.scaleX+m.b.minX,(y-m.offY)/m.scaleY+m.b.minZ);
};
$('#recenter').onclick=()=>{closeInspector(false);selected=null;traveling=null;engine.reset();updateActive();updatePrompt()};
function help(open){$('#help').hidden=!open;engine?.setLocked(open||!$('#inspector').hidden||($('#extras')&&!$('#extras').hidden));if(open)$('#close-help').focus();else $('#view').focus({preventScroll:true})}
$('#info-toggle').onclick=()=>help(true);$('#close-help').onclick=$('#start-game').onclick=()=>help(false);
document.querySelectorAll('[data-route]').forEach(a=>a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate(a.dataset.route)}));
window.addEventListener('popstate',()=>navigate(routeFromURL(),{history:false,instant:true}));
function goBack(){
 if(transitioning)return;
 if(!$('#extras')?.hidden){$('#extras .extra-close')?.click();return}
 if(!$('#help').hidden){help(false);return}
 if(!$('#inspector').hidden){closeInspector();return}
 if(!$('#directory').hidden){toggleDirectory(false);return}
 if(level!=='home')navigate('home');
}
$('#exit-room').onclick=()=>{if(!transitioning)navigate('home')};
const handContext=()=>transitioning?'transition':!$('#extras')?.hidden?'extras':!$('#help').hidden?'help':!$('#inspector').hidden?'inspector':'world';
function handScroll(dy){const context=handContext(),panel=context==='inspector'?$('.inspector-body'):context==='extras'?$('.extra-body'):context==='help'?$('.help-box'):null;if(panel)panel.scrollTop+=dy}
const physical={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyE:'e',ArrowUp:'arrowup',ArrowDown:'arrowdown',ArrowLeft:'arrowleft',ArrowRight:'arrowright',ShiftLeft:'shift',ShiftRight:'shift'};
const keyName=e=>physical[e.code]||e.key.toLowerCase();
document.addEventListener('keydown',e=>{
 const k=keyName(e);
 if(k==='escape'){e.preventDefault();if(!e.repeat)goBack();return}
 if(!$('#help').hidden||!$('#inspector').hidden||!$('#extras')?.hidden||transitioning||e.target.matches('input,select,textarea,[contenteditable="true"]'))return;
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){e.preventDefault();engine.key(k,true)}
 if(k==='e'){e.preventDefault();if(!e.repeat)engine.interact()}
});
document.addEventListener('keyup',e=>engine?.key(keyName(e),false));window.addEventListener('blur',()=>['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].forEach(k=>engine?.key(k,false)));
document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);engine.key(b.dataset.move,true)});b.addEventListener('pointerup',()=>engine.key(b.dataset.move,false));b.addEventListener('pointercancel',()=>engine.key(b.dataset.move,false));});
try{
 engine=createGame({host:$('#view'),labels,onArrival,onTarget:setTarget,onProximity:setProximity,onMap:drawMap,onStep:()=>sound.step()});if(level==='projects')await prepareProjects();setLocation(level);engine.load(level,levels[level]);updatePrompt();
 document.body.dataset.renderer=engine.renderer;
 installExtras({travel:id=>navigate(id),visit:(id,node)=>navigate(id,{after:()=>node&&engine.go(node)}),current:()=>level,lock:value=>engine.setLocked(value||!$('#inspector').hidden||!$('#help').hidden),quality:q=>engine.setQuality(q),character:(id,config)=>engine.setCharacter(id,config),capture:()=>engine.capture(),prepare:()=>levels.projects.nodes.length?Promise.resolve():prepareProjects(),input:axes=>engine.setHandInput(handContext()==='world'?axes:{}),back:goBack,scroll:handScroll,context:handContext,interact:()=>{if(handContext()==='world')engine.interact()},isLocked:()=>handContext()!=='world'});extrasInstalled=true;

 $('#loading').hidden=true;$('#view').focus({preventScroll:true});
}catch(error){
 console.error('Unable to initialize the game',error);
 $('#loading').hidden=true;$('body').classList.add('no3d');
 const msg=el('div',{class:'help-box',style:'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:5'},[el('h2',{text:'The 3D view is unavailable'}),el('p',{text:'Your browser cannot render the game. Browse the portfolio directly.'}),...Object.keys(levels).filter(x=>x!=='home').map(id=>action(levels[id].short,routeFile(id)))]);
 $('#game').append(msg);
}
