// Original, independently shaped avatars; all settings are validated before use.
const common={hair:'short',hairColor:'#32231a',skin:'#bb865f',stature:175,weight:70,build:'average',shirt:'#2b738e',jacket:'#243340',trousers:'#29333d',shoes:'#b5c3ca',helmet:'#25323a',plate:'#b4c7d0',suit:'#3e5261',visor:'#75c7df',accent:'#ff9a4e',paint:'#1b91cd',trim:'#161f27',wheel:'#3a424b'};
const entry=(id,name,description,type,settings={})=>Object.freeze({...common,id,name,description,type,...settings});
export const CHARACTERS=Object.freeze([
 entry('scout','Nexus Scout','Standard explorer with balanced armor.','scout'),
 entry('guardian','Atlas Guardian','Heavy armored industrial exosuit.','guardian',{accent:'#ffd15e',plate:'#6c788e',suit:'#344250',visor:'#ffdf81'}),
 entry('engineer','Pulse Engineer','Floating spherical maintenance drone.','drone',{accent:'#40e5b3',plate:'#e6edf2',suit:'#316079',visor:'#53ffdc'}),
 entry('woman','Woman','Customizable human explorer.','human',{hair:'long',stature:165,weight:60,shirt:'#a16fb4',jacket:'#2f4055',trousers:'#353443'}),
 entry('man','Man','Customizable human explorer.','human',{stature:180,weight:78,shirt:'#588fb5'}),
 entry('ninja','Kawasaki Ninja','Sport motorcycle with a helmeted rider.','motorcycle',{paint:'#83d22f',accent:'#edf5db',shirt:'#18222c',helmet:'#222b31',trousers:'#333a45'}),
 entry('chiron','Bugatti Chiron','Low-slung hypercar with a visible driver.','car',{wheel:'#a5b8cc',paint:'#2963cf',trim:'#202b37',accent:'#dae8f4',shirt:'#d0ad76',helmet:'#282d35'})
]);
export function characterFor(id){return CHARACTERS.find(c=>c.id===id)||CHARACTERS[0]}
export const COLOR_FIELDS=['hairColor','skin','shirt','jacket','trousers','shoes','helmet','plate','suit','visor','accent','paint','trim','wheel'];
export const HAIR=['short','long','curly','bun','bald'], BUILDS=['slim','average','athletic','broad'];
export function characterConfig(id,options={}){
 const p=characterFor(id),next={...p};if(!options||typeof options!=='object')return next;
 for(const k of COLOR_FIELDS)if(typeof options[k]==='string'&&/^#[a-f0-9]{6}$/i.test(options[k]))next[k]=options[k];
 for(const [k,lo,hi] of [['stature',145,205],['weight',45,120]])if(Number.isFinite(Number(options[k])))next[k]=Math.round(Math.max(lo,Math.min(hi,Number(options[k]))));
 if(HAIR.includes(options.hair))next.hair=options.hair;if(BUILDS.includes(options.build))next.build=options.build;return next;
}
export const FIELDS={hair:'Hair style',hairColor:'Hair color',skin:'Skin tone',stature:'Height (cm)',weight:'Weight (kg)',build:'Body build',shirt:'Shirt color',jacket:'Jacket color',trousers:'Trouser color',shoes:'Footwear color',helmet:'Helmet color',plate:'Armor color',suit:'Suit color',visor:'Visor color',accent:'Accent color',paint:'Body paint',trim:'Trim color',wheel:'Wheel color'};
export function characterFields(id){const c=characterFor(id);const human=['hair','hairColor','skin','stature','weight','build','shirt','jacket','trousers','shoes'];return c.type==='human'?human:c.type==='motorcycle'?['paint','trim','wheel','accent','helmet',...human.filter(x=>!['hair','hairColor'].includes(x))]:c.type==='car'?['paint','trim','wheel','accent',...human]:['plate','suit','visor','accent']}
