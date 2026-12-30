// Original game avatars sharing the existing articulated locomotion rig.
export const CHARACTERS=Object.freeze([
 {id:'scout',name:'Nexus Scout',description:'Standard explorer with balanced armor.',accent:'#ff9a4e',plate:'#b4c7d0',suit:'#3e5261',visor:'#75c7df',width:1,depth:1,height:1},
 {id:'guardian',name:'Atlas Guardian',description:'Heavy engineering suit with reinforced armor.',accent:'#ffd15e',plate:'#6c788e',suit:'#344250',visor:'#ffdf81',width:1.16,depth:1.09,height:1.04},
 {id:'engineer',name:'Pulse Engineer',description:'Lightweight technical suit with compact equipment.',accent:'#40e5b3',plate:'#e6edf2',suit:'#316079',visor:'#53ffdc',width:.90,depth:.91,height:.97}
].map(Object.freeze));
export function characterFor(id){return CHARACTERS.find(c=>c.id===id)||CHARACTERS[0]}
