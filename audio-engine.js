const key='nexus-audio-settings';let config={enabled:false,music:.12,effects:.36,steps:true};try{Object.assign(config,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
let music,stepPool=[],selectPool=[],stepIndex=0,selectIndex=0;
const save=()=>{try{localStorage.setItem(key,JSON.stringify(config))}catch{}};
function init(){if(music)return;music=new Audio('assets/ambient.mp3');music.loop=true;music.preload='none';stepPool=Array.from({length:4},()=>new Audio('assets/step.mp3'));selectPool=Array.from({length:3},()=>new Audio('assets/select.mp3'));for(const a of [...stepPool,...selectPool])a.preload='auto';}
function refresh(){if(!music)return;music.volume=Math.max(0,Math.min(1,config.music));if(config.enabled&&!document.hidden)music.play().catch(()=>{});else music.pause();}
function play(pool,i,factor=1){if(!config.enabled||!pool.length||document.hidden)return;const a=pool[i%pool.length];a.volume=Math.max(0,Math.min(1,config.effects*factor));a.currentTime=0;a.play().catch(()=>{});}
export const sound={config,enable(value){config.enabled=!!value;init();save();refresh();},set(key,value){config[key]=value;save();refresh()},step(){if(config.steps)play(stepPool,stepIndex++,.7)},select(){play(selectPool,selectIndex++,1)},resume(){if(config.enabled){init();refresh();}}};
document.addEventListener('visibilitychange',refresh);
document.addEventListener('pointerdown',()=>sound.resume(),{once:true});
document.addEventListener('keydown',()=>sound.resume(),{once:true});
