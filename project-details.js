let snapshot=null,pending;
export async function loadHexaDetails(){if(snapshot)return snapshot;if(!pending)pending=fetch(new URL('./hexa-project-details.json',import.meta.url),{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(data=>snapshot=data).catch(()=>null).finally(()=>pending=null);return pending}
export function getProjectDetail(node){const hit=snapshot?.records?.[node.name?.toLowerCase()];return hit&&(!node.repositoryId||String(node.repositoryId)===String(hit.repositoryId))?hit:null}
const E=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=String(text);if(cls)e.className=cls;return e};
const list=items=>{const ul=E('ul');for(const item of items||[]){if(item)ul.append(E('li',item))}return ul};
const titleCase=s=>String(s||'').toLowerCase()==='mvp'?'MVP':String(s||'').replace(/\b\w/g,c=>c.toUpperCase());
const date=s=>s?String(s).slice(0,10):'Not recorded';
function section(title,...parts){const e=E('section',null,'drawer-section project-detail-section');e.append(E('h3',title),...parts.filter(Boolean));return e}
function link(text,href){const a=E('a',text,'button-link secondary-link mini-link');a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function dataRows(entries){const dl=E('dl',null,'detail-facts');for(const [label,value] of entries){if(value!=null&&value!==''){const div=E('div');const cell=E('dd',value);if(['Repository','Primary language','License','Technology stack','Reviewed revision'].includes(label))cell.dataset.noTranslate='';div.append(E('dt',label),cell);dl.append(div)}}return dl}
function progressBar(label,score){const row=E('div',null,'readiness-row');const top=E('div');top.append(E('span',label),E('strong',score+' / 100'));const bar=E('progress');bar.max=100;bar.value=score;bar.setAttribute('aria-label',label);row.append(top,bar);return row}
export function projectDetails(node){
 const detail=getProjectDetail(node),parts=[],meta=[['Repository',node.name],['Status',node.archived?'Archived · historical source':'Public · original repository'],['Primary language',node.language],['License',node.license||detail?.license||'Not listed'],['Stars',node.stars],['Forks',node.forks],['Open issues & pull requests',node.openIssues],['Last GitHub update',node.updated?date(node.updated):null],['Last code push',date(node.pushed||detail?.sourceActivity)]];
 parts.push(section('Repository at a glance',dataRows(meta)));
 if(!detail){parts.push(section('Project scope & status',E('p','This repository is included dynamically from GitHub. No matching HEXA assessment is available in the bundled source snapshot; no progress score or business model is assumed.'),E('p','Open the README below for the latest documented purpose, features, setup instructions and limitations.')));return parts}
 if(detail.description){const translated=E('p',detail.description);translated.dataset.publicCopy='';parts.push(section('Project overview',translated,detail.problem?E('p',detail.problem,'helper'):null));}
 const scope=section('Implementation & technical scope',dataRows([['Category',detail.category],['Project stage',titleCase(detail.stage)],['Documentation',titleCase(detail.documentation)],['Technology stack',detail.technologies.join(' · ')]]));
 if(detail.capabilities.length)scope.append(E('h4','Documented capabilities'),list(detail.capabilities));
 if(detail.objectives.length)scope.append(E('h4','Implementation objectives'),list(detail.objectives));parts.push(scope);
 const assessment=detail.assessment;
 const progress=section('Project progress',assessment?progressBar('HEXA code-readiness estimate',assessment.score):E('p',detail.sourceKind==='github'?'GitHub README release status · no matching HEXA readiness score.':'No assessment score is available.'));
 if(assessment){
  const grid=E('div',null,'readiness-grid');const labels={functionality:'Functionality',reliability:'Reliability',verification:'Verification',operations:'Operations'};for(const [k,v] of Object.entries(assessment.areas||{}))if(Number.isFinite(v))grid.append(progressBar(labels[k]||titleCase(k),v));
  progress.append(grid,dataRows([['Assessed',date(assessment.date)],['Source checked',date(assessment.checkedAt)],['Assessment confidence',titleCase(assessment.confidence)],['Tests executed by reviewer',assessment.testsExecuted?'Yes':'No'],['Reviewed revision',assessment.commit?.slice(0,12)]]),E('p','Scores describe observed code readiness, not a confirmed percentage of completion, customer delivery or production deployment. They may change as the repository evolves.','helper'));
 }
 if(detail.progressNote)progress.append(E('p',detail.progressNote));
 if(detail.limitations.length)progress.append(E('h4','Known limitations'),list(detail.limitations));parts.push(progress);
 const audience=section('Practical applications',detail.audience?E('p','Potential audience: '+detail.audience):null,E('p','Category-level use cases to evaluate, not claims about existing deployments.','helper'),list(detail.useCases));
 if(detail.customization.length)audience.append(E('h4','Customization opportunities'),list(detail.customization));parts.push(audience);
 const canvas=E('details',null,'business-canvas');canvas.open=true;canvas.append(E('summary','Business model canvas'),E('p',detail.sourceKind==='github'?'Proposed commercial evaluation, based on the documented repository scope; not evidence of an operating business.':snapshot.canvasNote,'helper'));
 const grid=E('div',null,'canvas-grid');for(const item of detail.canvas){const card=E('article');card.append(E('h4',item.label),E('p',item.text));grid.append(card)}canvas.append(grid);
 parts.push(section('Commercial potential',E('p',detail.commercial||'HEXA describes project customization and implementation engagements. Pricing, licensing, delivery and support require a project-specific agreement; no current revenue or fixed offer is inferred.'),canvas,detail.sourceKind==='github'?null:link('Explore HEXA portfolio / request a quote',snapshot.source)));
 parts.push(section('Sources',E('p',detail.sourceKind==='github'?'GitHub README reviewed':'HEXA public portfolio source','helper'),E('p',date(detail.sourceChecked),'helper'),E('p','Business canvas proposals and code estimates are not independently verified.','helper'),detail.sourceKind==='github'?null:link('HEXA website',snapshot.source),detail.sourceKind==='github'?null:link('HEXA source catalogue',snapshot.sourceCatalogue),link('GitHub source & credits',node.href),E('p','The original README and source code remain in their published language.','helper translation-quality-note')));
 return parts;
}
