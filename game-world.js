import {drawRig} from './rig-raster.mjs';
import {attachRig,moveRig,driveStep} from './rig-motion.mjs';
import {characterFor,characterConfig} from './characters.mjs';
import {buildAvatar} from './avatar-models.mjs';
import * as T from './vendor/three.module.min.js';
import {tr,currentTheme,currentLanguage} from './preferences.mjs';

const C={
 graphite:0x303740,black:0x171d24,dark:0x222930,steel:0x65727c,light:0x95a3b0,orange:0xf47b39,amber:0xffae6d,blue:0x77b5dc,white:0xbdd5e1,ground:0x14191f
};
const M={
 graphite:new T.MeshStandardMaterial({color:C.graphite,metalness:.65,roughness:.48}),
 dark:new T.MeshStandardMaterial({color:C.dark,metalness:.6,roughness:.5}),
 black:new T.MeshStandardMaterial({color:C.black,metalness:.45,roughness:.66}),
 steel:new T.MeshStandardMaterial({color:C.steel,metalness:.65,roughness:.38}),
 light:new T.MeshStandardMaterial({color:C.light,metalness:.55,roughness:.42}),
 orange:new T.MeshStandardMaterial({color:C.orange,metalness:.45,roughness:.3,emissive:0xf65a15,emissiveIntensity:.23}),
 glow:new T.MeshStandardMaterial({color:C.amber,emissive:0xff7025,emissiveIntensity:2,metalness:.1,roughness:.36}),
 blue:new T.MeshStandardMaterial({color:C.blue,emissive:0x416b94,emissiveIntensity:.6,metalness:.4,roughness:.33}),
 glass:new T.MeshStandardMaterial({color:0x344c61,metalness:.6,roughness:.16,transparent:true,opacity:.8,emissive:0x1d3145,emissiveIntensity:.4}),
 screen:new T.MeshStandardMaterial({color:0x142431,metalness:.2,roughness:.22,emissive:0x172d40,emissiveIntensity:.65}),
 white:new T.MeshStandardMaterial({color:0xc2d1d7,emissive:0x51677c,emissiveIntensity:.25,roughness:.4,metalness:.35})
};
const geoCache=new Map();
const geo=(k,fn)=>{if(!geoCache.has(k))geoCache.set(k,fn());return geoCache.get(k)};
const boxGeo=(w,h,d)=>geo('b'+[w,h,d],()=>new T.BoxGeometry(w,h,d));
const cylGeo=(rt,rb,h,s)=>geo('c'+[rt,rb,h,s],()=>new T.CylinderGeometry(rt,rb,h,s));
function mesh(g,m,p,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
const box=(p,w,h,d,x,y,z,m=M.graphite)=>mesh(boxGeo(w,h,d),m,p,x,y,z);
const cyl=(p,rt,rb,h,x,y,z,m=M.graphite,s=32)=>mesh(cylGeo(rt,rb,h,s),m,p,x,y,z);
function torus(p,r,t,x,y,z,m=M.glow,flat=true){const o=mesh(geo('t'+[r,t],()=>new T.TorusGeometry(r,t,8,56)),m,p,x,y,z);if(flat)o.rotation.x=Math.PI/2;return o}
function sphere(p,r,x,y,z,m=M.glow){return mesh(geo('s'+r,()=>new T.SphereGeometry(r,16,12)),m,p,x,y,z)}
function tube(p,pts,r=.035,m=M.steel){
 const points=pts.map(v=>v.isVector3?v:new T.Vector3(...v)); if(points.length<2)return;
 const path=new T.CatmullRomCurve3(points,false,'centripetal');return mesh(new T.TubeGeometry(path,Math.max(8,points.length*7),r,6,false),m,p);
}
function rod(p,a,b,r=.04,m=M.steel){const av=new T.Vector3(...a),bv=new T.Vector3(...b),v=bv.clone().sub(av);const o=mesh(cylGeo(r,r,v.length(),8),m,p,...av.clone().add(bv).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
function lineLoop(p,pts,color=0x5b6570,opacity=.45){const g=new T.BufferGeometry().setFromPoints(pts.map(v=>new T.Vector3(...v)));const l=new T.LineLoop(g,new T.LineBasicMaterial({color,transparent:true,opacity}));p.add(l);return l}
function hexOutline(p,r,y,color=0x68717b,opacity=.6){return lineLoop(p,Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3)*r,y,Math.sin(i*Math.PI/3)*r]),color,opacity)}
function led(p,x,y,z,m=M.glow){return box(p,.055,.065,.035,x,y,z,m)}
function screen(p,w,h,x,y,z,variant=0){
 box(p,w+.13,h+.13,.12,x,y,z,M.black);box(p,w,h,.025,x,y,z+.073,M.screen);
 box(p,w,.055,.035,x,y+h*.45,z+.091,M.orange);
 for(let i=0;i<5;i++){let len=w*(.24+((i*3+variant)%6)*.1);box(p,len,.035,.038,x-w*.4+len/2,y+h*.24-i*h*.12,z+.099,i===1||i===4?M.orange:M.blue)}
}
function serverStack(p,x,z,height=2.6,wide=.88){
 box(p,wide,height,.93,x,height/2,z,M.black);
 box(p,wide+.09,.12,1.02,x,height+.06,z,M.steel);
 for(let y=.22;y<height-.05;y+=.29){
 box(p,wide-.08,.21,.08,x,y,z+.49,M.graphite);box(p,wide*.51,.035,.04,x-.09,y,z+.55,M.steel);
 led(p,x+wide*.28,y+.025,z+.55,Math.round(y*10)%3===0?M.blue:M.glow);
 }
 for(const sx of [-1,1])box(p,.055,height,.055,x+sx*(wide/2+.015),height/2,z+.49,M.light);
}
function makeBase(p,style='hex',r=2.25){
 const b=new T.Group();p.add(b);
 if(style==='hex'){
 const a=cyl(b,r,r*.87,.42,0,-.32,0,M.black,6);a.rotation.y=Math.PI/6;
 const q=cyl(b,r*1.04,r,.18,0,-.02,0,M.steel,6);q.rotation.y=Math.PI/6;
 const top=cyl(b,r*.96,r*.98,.18,0,.12,0,M.dark,6);top.rotation.y=Math.PI/6;
 for(let a=0;a<6;a++){const ang=a*Math.PI/3+Math.PI/6;const o=box(b,.4,.055,.09,Math.cos(ang)*r*.85,.235,Math.sin(ang)*r*.85,M.orange);o.rotation.y=-ang+Math.PI/2;}
 hexOutline(b,r*.86,.235,0xa9bbc4,.45).rotation.y=Math.PI/6;
 }else{
 box(b,r*1.86,.42,r*1.64,0,-.3,0,M.black);box(b,r*1.92,.1,r*1.7,0,-.04,0,M.steel);box(b,r*1.83,.19,r*1.61,0,.1,0,M.dark);
 for(let sx of [-1,1]){box(b,.09,.04,r*1.38,sx*r*.83,.217,0,M.orange);box(b,r*.29,.045,.09,sx*r*.64,.22,r*.76,M.glow)}
 lineLoop(b,[[-r*.87,.213,-r*.76],[r*.87,.213,-r*.76],[r*.87,.213,r*.76],[-r*.87,.213,r*.76]],0x93a2b1,.38)
 }
 // small ventilation marks along platform perimeter
 for(let i=0;i<5;i++)box(b,.13,.08,.045,(i-2)*.27,-.2,r*.76,M.steel)
 return b;
}
function buildModel(parent,kind){
 const p=new T.Group();p.position.y=.23;parent.add(p);let height=3.0;
 switch(kind){
 case 'server':{
  serverStack(p,-.77,0,2.1,.72);serverStack(p,.05,-.2,2.9,.8);serverStack(p,.92,.19,2.5,.75);
  box(p,2.7,.1,.76,0,.08,.92,M.steel);for(let i=0;i<5;i++)box(p,.17,.045,.29,(i-2)*.4,.155,.96,M.orange);
  tube(p,[[-1,-.01,-.65],[-1.45,.1,-.8],[-1.45,1.2,-.8],[-.7,1.2,-.8]],.045,M.orange);
  height=3.3;break;}
 case 'code':{
  box(p,1.3,2.65,.85,-.35,1.325,-.25,M.black);box(p,1.4,.12,.95,-.35,2.68,-.25,M.steel);
  screen(p,1.02,2.04,-.35,1.37,.2,1);
  box(p,.62,1.55,.7,.85,.77,-.28,M.graphite);
  for(let i=0;i<5;i++)box(p,.37,.09,.045,.85,.22+i*.23,.09,i%2?M.blue:M.glow);
  const terminal=new T.Group();terminal.position.set(.56,.75,.66);terminal.rotation.y=-.2;p.add(terminal);screen(terminal,.83,.68,0,0,0,3);box(p,1.02,.08,.58,.56,.14,.67,M.steel);for(let i=0;i<4;i++)box(p,.7,.025,.05,.56,.195,.49+i*.09,M.black);
  height=3.05;break;}
 case 'interface':{
  box(p,2.8,.14,1.25,0,.08,0,M.black);box(p,.17,.9,.16,-.6,.55,-.15,M.steel);box(p,.7,.075,.5,-.6,.18,-.15,M.steel);
  screen(p,2.05,1.37,-.44,1.54,-.22,2);
  screen(p,.55,1.02,1.08,.72,.44,1);
  box(p,.9,.07,.45,-.5,.18,.61,M.graphite);for(let i=0;i<4;i++)box(p,.74,.025,.045,-.5,.232,.47+i*.08,M.steel);
  height=2.7;break;}
 case 'database':{
  for(const [x,z,r,h] of [[-.65,.02,.72,2.5],[.92,-.42,.51,1.76]]){
    cyl(p,r,r,.14,x,.1,z,M.steel,32);
    let count=Math.floor(h/.49);for(let i=0;i<count;i++){const y=.36+i*.49;cyl(p,r,r,.42,x,y,z,M.graphite,32);cyl(p,r*1.01,r*1.01,.065,x,y+.226,z,i%2?M.orange:M.glow,32);}
    cyl(p,r*.96,r*.96,.14,x,h+.06,z,M.light,32);cyl(p,r*.64,r*.64,.035,x,h+.146,z,M.black,32);torus(p,r*.50,.024,x,h+.17,z,M.glow);
  }
  tube(p,[[-.65,.2,.77],[-.65,.2,1.04],[.92,.2,1.04],[.92,.2,.1]],.045,M.blue);
  height=3.05;break;}
 case 'pipeline':{
  const xs=[-1.05,0,1.05];
  for(let i=0;i<3;i++){let h=1.05+i*.34;box(p,.76,h,.84,xs[i],h/2,-.05,M.graphite);box(p,.86,.12,.94,xs[i],h+.06,-.05,M.steel);box(p,.62,.48,.045,xs[i],h*.62,.4,M.screen);for(let j=0;j<3;j++)box(p,.38,.04,.05,xs[i],h*.62-.13+j*.11,.428,j===1?M.glow:M.blue);}
  for(let i=0;i<2;i++){tube(p,[[xs[i],1.22+i*.34,-.05],[xs[i],1.59+i*.34,-.05],[xs[i+1],1.59+i*.34,-.05],[xs[i+1],1.55+i*.34,-.05]],.065,M.orange);sphere(p,.085,(xs[i]+xs[i+1])/2,1.59+i*.34,-.05,M.glow)}
  box(p,2.9,.12,.42,0,.075,.85,M.black);for(let i=0;i<10;i++)box(p,.13,.04,.29,-1.23+i*.27,.15,.85,i%3===0?M.glow:M.steel);
  height=2.6;break;}
 case 'neural':{
  const center=mesh(new T.IcosahedronGeometry(.63,1),M.orange,p,0,1.53,0);center.rotation.set(.3,.4,.2);
  const ring=torus(p,.92,.039,0,1.53,0,M.glow);ring.rotation.x=Math.PI/2.5;ring.rotation.y=.35;
  const ring2=torus(p,.97,.027,0,1.53,0,M.blue,false);ring2.rotation.set(.75,.7,.3);
  const points=[[-1.18,.7,-.36],[1.18,.75,-.38],[-.92,1.93,.62],[.98,2.26,.37],[0,2.92,-.14],[0,.46,.9]];
  for(let i=0;i<points.length;i++){const [x,y,z]=points[i];rod(p,[x,y,z],[0,1.53,0],.024,M.steel);sphere(p,.15,x,y,z,i%2?M.glow:M.blue);}
  cyl(p,.6,.87,.19,0,.14,0,M.steel,8);torus(p,.73,.027,0,.26,0,M.orange);
  height=3.3;break;}
 case 'cargo':{
  for(const [x,z,col] of [[-.58,-.35,M.graphite],[.53,-.35,M.orange],[-.58,.59,M.steel]]){
    box(p,.94,.68,1.1,x,.37,z,col);for(let i=0;i<5;i++)box(p,.03,.54,1.11,x-.36+i*.18,.36,z,M.black);box(p,.94,.075,1.1,x,.73,z,col);
  }
  box(p,.94,.66,1.1,-.58,1.1,-.35,M.steel);for(let i=0;i<5;i++)box(p,.03,.54,1.12,-.94+i*.18,1.1,-.35,M.black);
  box(p,1.05,.32,.6,.72,.18,.85,M.graphite);box(p,.43,.48,.6,1.09,.42,.85,M.orange);box(p,.3,.2,.035,1.09,.55,1.17,M.glass);for(let x of [.33,1.06])for(let z of [.57,1.1])sphere(p,.12,x,.12,z,M.black);
  box(p,.13,2.25,.13,-1.38,1.12,-.77,M.steel);box(p,2.65,.14,.14,-.12,2.23,-.77,M.orange);rod(p,[.1,2.22,-.77],[.1,1.6,-.77],.025,M.steel);
  height=2.8;break;}
 case 'market':{
  for(let i=0;i<2;i++){const x=i*.99-.5;box(p,.9,1.1,.94,x,.55,-.12,M.graphite);box(p,.99,.14,1.2,x,1.14,.02,M.orange);box(p,.69,.65,.045,x,.52,.37,M.screen);box(p,.76,.1,.18,x,.21,.46,M.steel);for(let k=0;k<4;k++)box(p,.11,.08,.5,x-.34+k*.23,1.2,.36,k%2?M.black:M.glow)}
  box(p,2.2,.08,.45,0,.06,.92,M.steel);box(p,.15,1.9,.15,1.24,.95,-.62,M.steel);box(p,.6,.36,.15,1.02,1.78,-.62,M.orange);
  height=2.35;break;}
 case 'radar':case 'signal':{
  cyl(p,.72,.85,.12,0,.09,0,M.steel,16);cyl(p,.29,.45,.45,0,.35,0,M.graphite,12);cyl(p,.1,.13,1.5,0,1.2,0,M.steel,12);
  const dish=new T.Group();dish.position.set(0,1.92,0);dish.rotation.set(-.65,.3,.12);p.add(dish);
  const profile=[];for(let i=0;i<=12;i++){const r=i*.092;profile.push(new T.Vector2(r, r*r*.48));}const par=mesh(new T.LatheGeometry(profile,40),new T.MeshStandardMaterial({color:0x919ba4,metalness:.74,roughness:.29,side:T.DoubleSide}),dish);par.rotation.x=Math.PI;
  const rim=torus(dish,1.103,.04,0,-.57,0,M.orange);
  rod(dish,[0,0,0],[0,-1.04,0],.046,M.steel);sphere(dish,.09,0,-1.04,0,M.glow);
  for(let i=0;i<3;i++){const r=.32+i*.24;torus(p,r,.022,0,2.7+i*.045,.34,i===2?M.blue:M.glow,false);}
  if(kind==='radar'){screen(p,.55,.44,.92,.4,.38,1);box(p,.74,.1,.59,.92,.05,.32,M.steel);}
  height=3.25;break;}
 case 'network':{
  const pts=[[-1,1.06,-.1],[0,2.45,-.12],[1.06,1.23,0],[0,.71,.85],[0,1.57,.14],[-.75,2.1,.3]];
  for(let i=0;i<pts.length;i++){const p2=pts[i];sphere(p,i===4?.31:.24,...p2,i===4?M.glow:M.steel);if(i!==4)rod(p,p2,pts[4],.043,M.blue);}
  for(let i=0;i<pts.length-1;i++)rod(p,pts[i],pts[i+1],.026,M.orange);
  cyl(p,.93,1.12,.18,0,.12,0,M.dark,6);height=3.1;break;}
 case 'workstation':{
  box(p,2.7,.13,1.12,0,.94,-.04,M.steel);for(let x of [-1.12,1.12])box(p,.13,.94,.13,x,.47,-.02,M.steel);
  box(p,1.25,1.02,.46,-.38,1.52,-.12,M.graphite);screen(p,1.03,.82,-.38,1.53,.125,2);box(p,1.05,.055,.38,-.38,1.04,.5,M.black);
  serverStack(p,.96,-.24,1.38,.55);height=2.45;break;}
 default:{serverStack(p,0,0,2.3);height=2.8}
 }
 return height;
}


// District architecture and renderer. All content is actual Three.js scene geometry.
const mat=(color,emissive=0,roughness=.55,metalness=.5)=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity:emissive?.65:0,roughness,metalness});
const A={
 wall:mat(0x27343f),wall2:mat(0x3c4c58),roof:mat(0x19252c),pillar:mat(0x4c5c67),frame:mat(0x101920),orange:mat(0xdb723d,0xc64b16),amber:mat(0xffac67,0xff6d22),cyan:mat(0x5ca4bc,0x1d7f9e),white:mat(0xbdd4dd,0x5d8493),floor:mat(0x34434c,0,.85,.2),tile:mat(0x283640,0,.88,.18),road:mat(0x202c35,0,.84,.2),rail:mat(0x576a75),glass:mat(0x24434e,0x154252,.21,.6),shadow:new T.MeshBasicMaterial({color:0x18232a}),sky:mat(0x1a303e)
};
// Theme materials are shared between cached rooms; updates never rebuild collision geometry.
const darkArchitecture=Object.fromEntries(Object.entries(A).map(([k,m])=>[k,m.color?.getHex()]));
const darkModels=Object.fromEntries(Object.entries(M).map(([k,m])=>[k,m.color?.getHex()]));
const daylightArchitecture={wall:0xa9bcc8,wall2:0xc7d5df,roof:0x91a7b5,pillar:0x8198a7,frame:0x314958,orange:0xc16737,amber:0xf4a15c,cyan:0x4f859d,white:0xf2f7f8,floor:0x9baeb9,tile:0xabbfc9,road:0x718997,rail:0x788e9c,glass:0x5b879c,shadow:0x71818b,sky:0x819eae};
const daylightModels={graphite:0x526876,dark:0x3b5361,black:0x273d4c,steel:0x9eb7c4,light:0xd3e1e8,orange:0xc56a36,glow:0xffad6b,blue:0x588ea8,glass:0x557a8c,screen:0x203b4e,white:0xe6f3f7};
const themedFloorMaterials=new Set(),floorCache=new Map();
let panelTexture;
function getPanelTexture(){
 if(panelTexture)return panelTexture;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#e3e5e6';ctx.fillRect(0,0,256,256);
 let seed=239;
 for(let i=0;i<19000;i++){seed=(seed*16807)%2147483647;const x=seed%256;seed=(seed*16807)%2147483647;const y=seed%256;const v=211+seed%35;ctx.fillStyle='rgb('+v+','+(v+1)+','+(v+2)+')';ctx.fillRect(x,y,1,1)}
 ctx.strokeStyle='#b7bec2';ctx.lineWidth=2;ctx.strokeRect(1,1,254,254);ctx.strokeStyle='#f4f5f5';ctx.lineWidth=1;ctx.strokeRect(4,4,248,248);
 for(const x of [12,244])for(const y of [12,244]){ctx.fillStyle='#a7b1b7';ctx.beginPath();ctx.arc(x,y,2.5,0,Math.PI*2);ctx.fill()}
 for(let i=0;i<8;i++){ctx.fillStyle='#cfd6d8';ctx.fillRect(22+i*7,11,4,1);ctx.fillRect(22+i*7,244,4,1)}
 panelTexture=new T.CanvasTexture(canvas);panelTexture.colorSpace=T.SRGBColorSpace;panelTexture.wrapS=panelTexture.wrapT=T.RepeatWrapping;panelTexture.anisotropy=4;return panelTexture;
}
function floorMaterial(w,l){
 const key=w.toFixed(2)+':'+l.toFixed(2);if(floorCache.has(key))return floorCache.get(key);
 const map=getPanelTexture().clone();map.repeat.set(w/3.1,l/3.1);map.needsUpdate=true;
 const material=A.floor.clone();material.map=map;material.bumpMap=map;material.bumpScale=.028;material.roughness=.70;material.metalness=.25;floorCache.set(key,material);themedFloorMaterials.add(material);return material;
}
function applyMaterials(theme){
 const light=theme==='light',arch=light?daylightArchitecture:darkArchitecture,models=light?daylightModels:darkModels;
 for(const [k,c] of Object.entries(arch))if(A[k]?.color)A[k].color.setHex(c);
 for(const [k,c] of Object.entries(models))if(M[k]?.color)M[k].color.setHex(c);
 for(const m of themedFloorMaterials)m.color.copy(A.floor.color);
 A.glass.roughness=light?.26:.20;A.floor.roughness=.70;
}
function themeWorld(world,theme){
 const light=theme==='light';world.scene.userData.theme=theme;
 world.scene.background=new T.Color(light?0xc4d5df:0x263542);
 if(world.scene.fog)world.scene.fog.color.setHex(light?0xc4d5df:0x263542);
 world.ambient.color.setHex(light?0xe8f5ff:0xbfddeb);world.ambient.groundColor.setHex(light?0x8399a8:0x35434c);
 world.warm.color.setHex(light?0xfff3e0:0xffdec0);
 world.lightLevels=light?[2.5,3.15,1.65]:[1.65,3.15,1.9];
}
const v3=(x,y,z)=>new T.Vector3(x,y,z);
function b(p,w,h,d,x,y,z,m=A.wall2){return box(p,w,h,d,x,y,z,m)}
function groundBox(p,w,d,x,z,m=A.tile,order=1,y=.012,rot=0){const o=b(p,w,.036,d,x,y,z,m);o.rotation.y=rot;o.userData.floorOrder=order;o.castShadow=false;return o}
function beam(p,a,c,w=.25,d=.32,m=A.rail){const aa=v3(...a),bb=v3(...c),delta=bb.clone().sub(aa);const o=b(p,w,delta.length(),d,...aa.clone().add(bb).multiplyScalar(.5).toArray(),m);o.quaternion.setFromUnitVectors(v3(0,1,0),delta.normalize());return o}
function sign(p,text,x,y,z,w=4,h=.7,color='#ffb178'){
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=192;
 const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const draw=()=>{const light=currentTheme()==='light',locale=currentLanguage(),label=tr(text);
  ctx.clearRect(0,0,960,192);
  const bg=ctx.createLinearGradient(0,0,0,192);bg.addColorStop(0,light?'#eef5f8':'#233541');bg.addColorStop(1,light?'#d5e0e7':'#101c26');ctx.fillStyle=bg;ctx.fillRect(0,0,960,192);
  ctx.fillStyle=light?'#a75124':'#c6814b';ctx.fillRect(0,0,960,5);ctx.fillRect(0,187,960,5);ctx.fillRect(18,19,8,154);ctx.fillRect(934,19,8,154);
  ctx.strokeStyle=light?'#a9bec9':'#426574';ctx.lineWidth=2;ctx.strokeRect(34,16,892,160);
  ctx.font='700 70px "'+locale.font+'", system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.direction=locale.dir;
  ctx.fillStyle=light?'#183848':color;ctx.fillText(label,480,100,865);texture.needsUpdate=true;
 };
 draw();b(p,w+.14,h+.13,.14,x,y,z-.07,A.frame);
 const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}),p,x,y,z+.01);
 o.userData.sign=canvas;o.userData.redrawSign=draw;o.castShadow=false;return o;
}
function shadow(p,w,d,x,z){const g=new T.CircleGeometry(1,28);const o=mesh(g,A.shadow,p,x,.039,z);o.rotation.x=-Math.PI/2;o.scale.set(w,d,1);o.userData.floorOrder=3;o.castShadow=false;return o}
function floor(room,width,length,zCenter){
  const f=b(room,width,.22,length,0,-.12,zCenter,floorMaterial(width,length));f.userData.floorOrder=0;f.castShadow=false;
  // Embedded floor expansion joints and directional guide strips.
  for(let x=-width/2+3;x<width/2;x+=3)groundBox(room,.035,length-.2,x,zCenter,A.road,1,.005);
  for(let z=zCenter-length/2+3;z<zCenter+length/2;z+=3)groundBox(room,width-.2,.035,0,z,A.road,1,.007);
  groundBox(room,5.2,length-.2,0,zCenter,A.road,1,.019);
  for(const x of [-2.57,2.57]){
    groundBox(room,.07,length-.2,x,zCenter,A.rail,2,.037);
    for(let z=zCenter-length/2+2;z<zCenter+length/2-1;z+=3.4)groundBox(room,.13,1.7,x,z,A.orange,2,.045);
  }
  for(let z=zCenter-length/2+2;z<zCenter+length/2;z+=4){
  groundBox(room,.12,1.4,0,z,A.rail,2,.041);
  for(const side of [-1,1]){groundBox(room,.085,.55,side*2.13,z,A.cyan,2,.048);groundBox(room,.36,.085,side*1.96,z-.2,A.rail,2,.048)}
 }
 for(const side of [-1,1]){groundBox(room,.23,length-.35,side*(width/2-.68),zCenter,A.frame,2,.028);groundBox(room,.055,length-.4,side*(width/2-.78),zCenter,A.cyan,2,.046)}
}
function pillar(p,x,z,h=10){
  b(p,1.3,h,1.25,x,h/2,z,A.wall);b(p,1.6,.38,1.52,x,.19,z,A.frame);b(p,1.6,.35,1.52,x,h-.18,z,A.pillar);
  b(p,.065,h-1.6,.075,x-.47,h/2,z+.65,A.orange);
  b(p,.065,h-1.6,.075,x+.47,h/2,z+.65,A.cyan);
  b(p,1.0,.22,1.42,x,h-1,z,A.rail);
}
function facade(room,x,z,w,h,depth=1){
  const p=new T.Group();p.position.set(x,0,z);room.add(p);
  b(p,w,h,depth,0,h/2,0,A.wall);
  for(let ix=-w/2+1;ix<w/2;ix+=2.4){b(p,1.25,h*.47,.11,ix,h*.58,depth/2+.1,A.glass);b(p,.09,h*.46,.1,ix-.57,h*.58,depth/2+.17,A.rail);b(p,1.19,.07,.1,ix,h*.8,depth/2+.19,A.cyan);}
  b(p,w+.1,.22,depth+.26,0,h-.3,0,A.pillar);b(p,w+.1,.09,depth+.2,0,h+.04,0,A.orange);
  return p;
}
function wallSide(room,x,z,length,h=8){
 const p=new T.Group();p.position.set(x,0,z);p.rotation.y=x<0?Math.PI/2:-Math.PI/2;room.add(p);
 b(p,length,h,.8,0,h/2,0,A.wall);
 for(let i=-length/2+2.6;i<length/2;i+=5.2){
  b(p,4.35,h*.46,.12,i,h*.6,.45,A.glass);
  b(p,.12,h*.50,.18,i-2.15,h*.60,.52,A.pillar);b(p,.12,h*.50,.18,i+2.15,h*.60,.52,A.pillar);
  b(p,4.35,.055,.12,i,h*.82,.56,A.cyan);
  b(p,4.35,.15,.25,i,h*.35,.49,A.rail);
  b(p,4.5,.17,.34,i,h*.84,.54,A.frame);b(p,.075,h*.45,.14,i,h*.60,.56,A.rail);
  b(p,3.90,.09,.07,i,h*.43,.58,A.cyan);
  b(p,3.15,.40,.14,i,h*.19,.52,A.frame);
  for(let k=0;k<4;k++)b(p,.56,.045,.06,i-1.06+k*.70,h*.19,.61,A.rail);
  b(p,.16,h,.9,i+2.5,h/2,.29,A.frame);
  for(let k=0;k<3;k++)b(p,1.1,.09,.16,i-1.1+k*.9,.82,.59,A.orange);
 }
 b(p,length,.2,.91,0,h-.35,0,A.pillar);
}
function decorativeMachine(room,x,z,kind='server',scale=1.5){
 const g=new T.Group();g.position.set(x,.22,z);g.scale.setScalar(scale);room.add(g);buildModel(g,kind);b(room,scale*2.7,.29,scale*2.2,x,.145,z,A.frame);
}
function skyline(room){
 const pos=[[-26,-34,11],[-20,-41,18],[-13,-46,24],[-6,-38,17],[2,-45,27],[11,-48,20],[19,-43,25],[27,-36,15],[-29,-16,13],[29,-18,14]];
 for(const [x,z,h] of pos){
  b(room,5,h,5,x,h*.5-1.5,z,A.sky);b(room,5.3,.28,5.3,x,h-1.5,z,A.wall2);b(room,3,.12,3,x,h-1.29,z,A.orange);
  for(let y=2;y<h-2;y+=3){
   b(room,3.8,.14,.06,x,y,z+2.55,A.glass);
   b(room,.05,.14,3.8,x+2.55,y,z,A.glass);
  }
 }
}
function gate(room,node,x,z,rotation=0){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;room.add(g);
 const w=3.45,h=6.9;
 shadow(room,3.8,1.7,x,z);
 // Portal doorway: recessed inner opening framed with beveled shipyard girders.
 b(g,7.65,7.6,1.9,0,3.8,-1.2,A.wall);
 b(g,5.8,6.05,.20,0,3.05,-.10,A.frame);
 b(g,5.25,5.65,.18,0,2.85,.02,A.glass);
 b(g,.10,5.55,.15,0,2.86,.15,A.rail);
 for(const side of [-1,1]){b(g,.14,4.9,.13,side*2.42,2.84,.18,A.cyan);b(g,2.10,.065,.09,side*1.17,5.48,.17,A.white);}
 b(g,4.95,.14,.12,0,.54,.2,A.frame);
 for(let i=0;i<5;i++){b(g,5.26,.044,.08,0,.55+i*1.04,.18,A.cyan)}
 const pts=[[-w,0,0],[-w,5.45,0],[-2.15,h,0],[2.15,h,0],[w,5.45,0],[w,0,0]];
 for(let i=0;i<pts.length-1;i++){beam(g,pts[i],pts[i+1],.66,.82,A.frame);beam(g,pts[i].map((v,j)=>j===2?v+.47:v),pts[i+1].map((v,j)=>j===2?v+.47:v),.12,.10,A.amber)}
 b(g,7.95,.25,2.9,0,.12,.3,A.frame);b(g,5.2,.06,2.3,0,.28,.74,A.orange);
 for(let side of [-1,1]){
  b(g,1.02,4.7,1.4,side*3.67,2.35,.12,A.pillar);
  b(g,.65,.82,.13,side*3.67,2.2,.89,A.glass);
  for(let i=0;i<3;i++)b(g,.41,.075,.11,side*3.67,1.98+i*.18,.99,i===1?A.amber:A.cyan);
  b(g,.07,4.4,.08,side*4.12,2.4,.89,A.orange);
 }
 sign(g,node.label,0,6.25,.49,4.55,.65);
 if(!rotation){const pathZ=(z+9)/2;
 groundBox(room,.09,Math.abs(z-9),x-1.34,pathZ,A.orange,2,.04);
 groundBox(room,.09,Math.abs(z-9),x+1.34,pathZ,A.orange,2,.04);
 for(let zz=z+4;zz<9;zz+=5)groundBox(room,1.9,.13,x,zz,A.rail,2,.043);
 }const trans=(a,b,c)=>v3(a,b,c).applyAxisAngle(v3(0,1,0),rotation).add(v3(x,0,z));const solid=trans(0,0,-1);return {group:g,anchor:trans(0,7.65,.6),target:trans(0,0,3.1),node,solid:{x:solid.x,z:solid.z,w:rotation?3:7.9,d:rotation?7.9:3}};
}
function exhibit(room,node,x,z,orientation,scale,style){
 const grp=new T.Group();grp.position.set(x,0,z);grp.rotation.y=orientation;room.add(grp);
 const baseW=style==='career'?5.4:5.7,baseD=3.7;
 shadow(room,3,2,x,z);
 b(grp,baseW,.34,baseD,0,.17,0,A.frame);
 b(grp,baseW-.18,.13,baseD-.12,0,.40,0,A.rail);
 b(grp,baseW-.44,.14,baseD-.28,0,.53,0,A.tile);
 for(const side of [-1,1]){b(grp,baseW*.23,.075,.09,side*baseW*.32,.405,baseD/2+.015,A.cyan);for(let k=0;k<4;k++)b(grp,.12,.045,.045,side*(baseW*.17+k*.16),.205,baseD/2+.025,A.rail);}
 for(const side of [-1,1]){b(grp,.085,.11,baseD-.5,side*(baseW*.43),.56,0,A.amber);b(grp,.76,.08,.08,side*(baseW*.35),.61,baseD/2-.17,A.orange)}
 const model=new T.Group();model.position.set(0,.57,-.3);model.scale.setScalar(scale);grp.add(model);let h;if(node.kind==='portrait'){b(model,2.65,3.45,.22,0,1.8,0,A.frame);const imageCanvas=document.createElement('canvas');imageCanvas.width=480;imageCanvas.height=620;const portraitCtx=imageCanvas.getContext('2d');portraitCtx.fillStyle='#162832';portraitCtx.fillRect(0,0,480,620);const map=new T.CanvasTexture(imageCanvas);map.colorSpace=T.SRGBColorSpace;const picture=mesh(new T.PlaneGeometry(2.4,3.1),new T.MeshBasicMaterial({map}),model,0,1.8,.14);picture.castShadow=false;picture.userData.sign=imageCanvas;const portrait=new Image();portrait.onload=()=>{portraitCtx.drawImage(portrait,0,70,480,480);map.needsUpdate=true;document.body.dataset.textureReady='1'};portrait.src='./assets/shahin-portrait.webp';h=4.1*scale;}else h=buildModel(model,node.kind)*scale+.65;
 // Holographic control desk placed toward the aisle, with integrated readouts.
 const consoleG=new T.Group();consoleG.position.set(1.75,.52,1.05);grp.add(consoleG);
 b(consoleG,.65,.77,.59,0,.38,0,A.frame);const deck=b(consoleG,1.18,.16,.75,0,.82,.02,A.wall2);deck.rotation.x=-.24;
 b(consoleG,.95,.055,.48,0,.91,.032,A.glass).rotation.x=-.24;
 for(let i=0;i<4;i++)b(consoleG,.17,.027,.055,-.33+i*.20,.95,.2,i%2?A.cyan:A.amber);
 sign(grp,node.label,0,.91,baseD/2+.04,3.15,.42);
 const local=v3(0,0,baseD/2+1.1).applyAxisAngle(v3(0,1,0),orientation);const target=v3(x+local.x,0,z+local.z);
 return {group:grp,anchor:v3(x,Math.max(h+.15,3.95),z),target,node,solid:{x,z,w:orientation===0||Math.abs(orientation)===Math.PI?baseW:baseD,d:orientation===0||Math.abs(orientation)===Math.PI?baseD:baseW}};
}
function shell(room,width,length,zc,theme){
 floor(room,width,length,zc);
 const back=zc-length/2,front=zc+length/2;
 facade(room,0,back-.5,width,theme==='career'?8:10,1.1);
 wallSide(room,-width/2-.25,zc,length,theme==='career'?7.5:9);
 wallSide(room,width/2+.25,zc,length,theme==='career'?7.5:9);
 for(let z=back+3;z<front-1;z+=10){
  pillar(room,-width/2+.4,z,10.6);pillar(room,width/2-.4,z,10.6);
  // Upper gantry and suspended utility lights, leaving a clear floor.
  b(room,width-1,.46,.64,0,10.5,z,A.frame);b(room,width-2,.09,.35,0,10.21,z,A.cyan);
  for(const side of [-1,1]){
   beam(room,[side*(width/2-.8),8.25,z],[side*(width/2-3.2),10.2,z],.34,.5,A.rail);
   b(room,Math.min(5,width*.15),.18,1.02,side*width*.22,10.05,z,A.frame);
   b(room,Math.min(4.7,width*.14),.08,.76,side*width*.22,9.92,z,A.white);
  }
  for(const x of [-width*.31,width*.31]){b(room,.2,9.0,.27,x,5.4,z,A.pillar).visible=false}
 }
}
// Expandable Foundry: all projects have a physical address, with local detail streaming.
const sectorMaterials=new Map();function projectMaterial(color){if(!sectorMaterials.has(color))sectorMaterials.set(color,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.22,metalness:.35,roughness:.37}));return sectorMaterials.get(color)}
function projectNamePlate(p,name,x,y,z,w,h,color,sub=''){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;const c=canvas.getContext('2d');c.fillStyle='#0d1822';c.fillRect(0,0,768,192);c.strokeStyle=color;c.lineWidth=6;c.strokeRect(3,3,762,186);c.fillStyle=color;c.fillRect(18,18,7,156);
 const words=name.replace(/-/g,'- ').split(' ');let lines=[''];for(const word of words){const i=lines.length-1,next=lines[i]+word;if(next.length>29&&lines[i]&&lines.length<3)lines.push(word);else lines[i]=next;}lines=lines.map(x=>x.trim());const max=Math.max(...lines.map(x=>x.length)),size=Math.max(23,Math.min(58,Math.floor(670/(max*.56)),Math.floor((sub?129:164)/lines.length*.76)));c.font=`700 ${size}px system-ui,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#edf4f5';lines.forEach((l,i)=>c.fillText(l,384,(sub?76:96)+(i-(lines.length-1)/2)*size*1.15,700));if(sub){c.font='600 23px monospace';c.fillStyle=color;c.fillText(sub.toUpperCase(),384,159,690)}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),p,x,y,z);o.userData.sign=canvas;o.castShadow=false;return o;
}
function projectIcon(p,node,lit){const seed=node.seed||0,v=seed%5,d=(seed>>>8)%3,line=(a,b,r=.05,m=lit)=>rod(p,a,b,r,m);
 switch(node.kind){
 case 'database':case 'storage':{const n=3+d;for(let i=0;i<n;i++){let y=.37+i*.36;cyl(p,.78,.78,.29,0,y,0,i%2?M.steel:M.graphite,16);cyl(p,.80,.80,.052,0,y+.16,0,lit,16)}cyl(p,.74,.74,.12,0,.32+n*.36,0,M.light,16);if(node.kind==='storage')box(p,.4,1,.52,.98,.7,0,M.dark);break}
 case 'finance':case 'ledger':{for(let i=0;i<3;i++){let h=.58+((seed>>>i*3)&3)*.35+i*.26;box(p,.49,h,.62,(i-1)*.69,h/2+.1,0,i===2?lit:M.steel);box(p,.52,.065,.65,(i-1)*.69,h+.13,0,lit)}const coin=cyl(p,.53,.53,.21,0,1.96,-.15,lit,16);coin.rotation.x=Math.PI/2;torus(p,.38,.035,0,1.96,-.01,M.dark,false);break}
 case 'market':{if(v%3===0){box(p,1.94,1.06,1.22,0,.61,0,M.dark);box(p,1.99,.14,1.34,0,1.2,0,lit);box(p,1.52,.68,.07,0,.68,.66,M.screen);for(let i=0;i<5;i++)box(p,.32,.13,.57,(i-2)*.38,1.30,.54,i%2?M.light:lit);box(p,.25,1.65,.26,-.94,.89,-.47,M.steel);box(p,.75,.30,.17,-.65,1.73,-.47,lit)}else if(v%3===1){for(let x of [-.58,.58]){box(p,.85,.73,.89,x,.56,0,x<0?lit:M.steel);for(let i=0;i<3;i++)box(p,.05,.61,.94,x-.28+i*.27,.56,0,M.dark)}box(p,1.78,.13,1.05,0,1.03,0,lit);for(let x of [-.65,.65])for(let z of [-.46,.46])sphere(p,.16,x,.19,z,M.black);line([.78,1.10,0],[1.04,1.64,0]);line([1.04,1.64,-.42],[1.04,1.64,.42])}else{box(p,1.55,1.10,1.21,0,.63,0,M.dark);box(p,1.65,.13,1.26,0,1.23,0,lit);screen(p,.98,.73,0,1.65,-.19,v)}break}
 case 'cargo':{for(let i=0;i<3;i++){const x=i===2?-.53:(i-.5)*1.06,y=i===2?1.24:.43;box(p,.97,.73,1.05,x,y,0,i===v%3?lit:M.steel);for(let j=0;j<3;j++)box(p,.035,.60,1.07,x-.3+j*.3,y,0,M.black)}box(p,.15,1.85,.15,1.21,.95,-.5,M.steel);box(p,1.75,.14,.15,.44,1.88,-.5,lit);break}
 case 'camera':case 'video':case 'audio':{if(node.kind==='audio'){cyl(p,.33,.46,1.3,0,1.10,0,lit,12);cyl(p,.46,.46,.24,0,.59,0,M.dark,12);for(let i=0;i<3;i++)torus(p,.51+i*.09,.027,0,1.33,0,lit,false);box(p,1.1,.12,.65,0,.15,0,M.steel)}else{box(p,1.63,1.12,.75,0,1.23,0,M.graphite);let lens=cyl(p,.53,.64,.68,0,1.25,.53,M.steel,16);lens.rotation.x=Math.PI/2;cyl(p,.45,.45,.07,0,1.25,.90,lit,16).rotation.x=Math.PI/2;torus(p,.38,.035,0,1.25,.957,M.black,false);box(p,.65,.36,.47,-.27,1.91,0,lit);for(let x of [-.57,.57])line([0,.75,0],[x,.08,.48],.055,M.steel)}break}
 case 'shield':{const shape=new T.Shape();shape.moveTo(-.8,.65);shape.lineTo(-.8,1.78);shape.lineTo(0,2.10);shape.lineTo(.8,1.78);shape.lineTo(.8,.65);shape.lineTo(0,.12);shape.closePath();mesh(new T.ExtrudeGeometry(shape,{depth:.25,bevelEnabled:false}),lit,p,0,0,-.14);box(p,.76,.59,.19,0,1.03,.20,M.dark);torus(p,.26,.075,0,1.38,.22,M.steel,false);cyl(p,.45,.70,.15,0,.12,0,M.steel,8);break}
 case 'qr':{box(p,1.72,1.72,.18,0,1.05,0,M.light);for(let j=0;j<7;j++)for(let i=0;i<7;i++){let corner=(i<3&&j<3)||(i>3&&j<3)||(i<3&&j>3);if(corner?(i%4!==1||j%4!==1):(Math.imul(seed^(i+j*7),2654435761)>>>28)%2===0)box(p,.19,.19,.035,(i-3)*.222,1.05+(j-3)*.222,.115,corner?M.black:lit)}box(p,1.83,.09,.31,0,.13,0,lit);break}
 case 'document':{let n=2+d;for(let i=0;i<n;i++){let g=new T.Group();g.position.set((i-(n-1)/2)*.59,.98,0);g.rotation.z=(i-1)*.09;p.add(g);box(g,.45,1.66,.87,0,0,0,i===v%n?lit:M.steel);box(g,.32,1.45,.83,0,0,.035,M.light);box(g,.44,.11,.89,0,.57,0,lit);box(g,.44,.11,.89,0,-.57,0,M.dark)}break}
 case 'globe':case 'radar':{let globe=mesh(geo('project-globe',()=>new T.IcosahedronGeometry(.82,1)),M.steel,p,0,1.28,0);globe.rotation.y=seed%7;let ring=torus(p,.94,.055,0,1.28,0,lit,false);ring.rotation.y=(v-2)*.36;torus(p,.96,.036,0,1.28,0,lit);cyl(p,.23,.63,.75,0,.42,0,M.dark,12);if(node.kind==='radar')line([0,1.28,0],[.93,1.9,.42]);break}
 case 'pipeline':{for(let i=0;i<3;i++){let x=(i-1)*.88,h=.78+((seed>>>i*3)&3)*.22;box(p,.67,h,.69,x,h/2+.13,0,M.graphite);box(p,.75,.11,.77,x,h+.20,0,lit);box(p,.44,.26,.06,x,h*.65,.38,lit);if(i<2){line([x,h+.26,0],[x,1.86,-.18],.05,M.steel);line([x,1.86,-.18],[x+.88,1.86,-.18])}}break}
 case 'signal':{box(p,1.57,1.05,.55,0,1.15,0,lit);box(p,1.34,.85,.075,0,1.15,.31,M.screen);for(let i=0;i<3;i++)sphere(p,.105,(i-1)*.36,1.15,.39,M.light);mesh(geo('chat-tail',()=>new T.ConeGeometry(.28,.50,4)),lit,p,.58,.50,0).rotation.z=Math.PI;torus(p,.91,.055,0,1.2,0,lit,false);box(p,.2,.65,.27,0,.35,0,M.steel);break}
 case 'neural':case 'network':{let core=mesh(geo('project-core-'+v,()=>v%2?new T.OctahedronGeometry(.46):new T.IcosahedronGeometry(.49,0)),lit,p,0,1.25,0);core.rotation.y=seed%7;let n=4+d;for(let i=0;i<n;i++){let a=i/n*Math.PI*2+v*.18,x=Math.cos(a)*.92,z=Math.sin(a)*.66,y=.77+(i%3)*.48;line([0,1.25,0],[x,y,z],.043,M.steel);mesh(geo('project-node',()=>new T.OctahedronGeometry(.22)),i%2?lit:M.light,p,x,y,z)}if(node.kind==='neural'){torus(p,.98,.036,0,1.25,0,lit);torus(p,1.02,.023,0,1.25,0,M.blue,false).rotation.set(.6,.5,.3)}cyl(p,.54,.78,.20,0,.14,0,M.dark,8);break}
 case 'calendar':{box(p,1.62,1.66,.25,0,1,0,M.light);box(p,1.70,.33,.27,0,1.7,0,lit);for(let x of [-.47,.47])torus(p,.16,.044,x,1.94,0,M.steel,false);for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(p,.23,.20,.04,(i-1.5)*.32,.44+j*.30,.16,i+j*4===v+3?lit:M.graphite);break}
 case 'printer':{box(p,1.80,.9,1.08,0,.66,0,M.graphite);box(p,1.89,.16,1.13,0,1.19,0,lit);box(p,1.34,.21,.08,0,.89,.58,M.black);box(p,1.2,.08,.66,0,.63,.79,M.steel);box(p,.91,.06,.66,0,.68,.80,M.light).rotation.x=.30;box(p,.9,.79,.065,-.03,1.58,-.2,M.light);for(let i=0;i<4;i++)box(p,.58,.034,.03,-.03,1.8-i*.13,-.147,i===0?lit:M.dark);break}
 case 'server':{for(let i=0;i<2;i++){let h=1.8+(i===v%2?.24:0),x=i===0?-.49:.49;box(p,.79,h,.85,x,h/2,0,M.graphite);box(p,.86,.12,.94,x,h+.06,0,lit);for(let j=0;j<4;j++){box(p,.60,.18,.06,x,.25+j*.36,.45,M.black);box(p,.11,.06,.09,x+.20,.25+j*.36,.48,lit)}}break}
 default:{let w=node.kind==='interface'?1.85:1.48;box(p,w,1.48,.28,0,1.27,0,M.graphite);box(p,w-.13,1.31,.05,0,1.27,.17,M.screen);if(node.kind==='code'){for(let k of [-1,1]){line([k*.22,1.66,.23],[k*.58,1.27,.23]);line([k*.58,1.27,.23],[k*.22,.88,.23])}line([-.135,.86,.23],[.135,1.68,.23],.035,M.light)}else{box(p,w-.30,.12,.065,0,1.81,.225,lit);for(let i=0;i<3;i++)box(p,.22+((seed>>>i*4)&3)*.16,.14,.065,-.27,1.45-i*.28,.225,i%2?M.steel:lit);box(p,.43,.70,.065,.46,1.24,.225,lit)}box(p,.19,.43,.23,0,.32,0,M.steel);box(p,1.22,.09,.63,0,.10,0,M.dark)}
 }}
function buildProjectExhibit(st,room){const {node,x,z}=st,accent=projectMaterial(node.color),v=node.seed%4;const grp=new T.Group();grp.position.set(x,0,z);room.add(grp);st.group=grp;const n=v%2===0?6:8;cyl(grp,2.36,2.45,.41,0,.22,0,A.frame,n).rotation.y=Math.PI/6;cyl(grp,2.25,2.32,.105,0,.49,0,accent,n).rotation.y=Math.PI/6;cyl(grp,2.15,2.19,.12,0,.60,0,A.tile,n).rotation.y=Math.PI/6;const model=new T.Group();model.position.set(0,.72,-.13);model.rotation.y=((node.seed>>>4)%9-4)*.085;model.scale.setScalar(.92+((node.seed>>>11)%5)*.055);grp.add(model);projectIcon(model,node,accent);
 const rim=torus(grp,2.19,.035,0,.64,0,accent);rim.castShadow=false;
 for(const side of [-1,1]){box(grp,.86,.07,.065,side*1.05,.29,2.09,A.rail);box(grp,.25,.06,.07,side*1.32,.29,2.11,accent)}projectNamePlate(grp,node.name,0,.88,1.95,4.2,.80,node.color,node.language||'OPEN SOURCE').rotation.x=-.06;torus(grp,1.65,.020,0,3.63,0,accent);const orbit=new T.Group(),carrier=new T.Group();grp.add(orbit);orbit.add(carrier);carrier.position.set(0,3.98,1.65);projectNamePlate(carrier,node.name,0,0,0,3.65,.63,node.color);st.orbit=orbit;st.carrier=carrier;st.phase=((node.seed>>>5)%100)/100*Math.PI*2;orbit.visible=false;for(let i=0;i<2+v%3;i++){let a=i*Math.PI*2/(2+v%3)+st.phase;box(grp,.095,.16,.095,Math.cos(a)*1.98,.74,Math.sin(a)*1.98,accent)}st.meshes=[];grp.traverse(o=>{if(o.isMesh){o.userData.station=node.id;o.castShadow=false;st.meshes.push(o)}});return st}
function buildProjectHall(room,spec){const stations=[],chunks=[],zones=[],cols=[-25,-15,-5.6,5.6,15,25],pitch=9.5,width=63;let z=8;for(const sector of spec.sectors||[]){const group=spec.nodes.filter(n=>n.sector===sector.id);if(!group.length)continue;const rows=Math.ceil(group.length/cols.length),front=z+6,back=z-(rows-1)*pitch-5;zones.push({...sector,front,back,count:group.length,entrance:v3(0,0,front-1)});group.forEach((node,i)=>{let x=cols[i%cols.length],zz=z-Math.floor(i/cols.length)*pitch;stations.push({node,x,z:zz,group:null,anchor:v3(x,3.45,zz),target:v3(x,0,zz+3.3),solid:{x,z:zz,w:4.9,d:4.5}})});z=back-8}
 const back=z+2,front=22,bounds={minX:-29.8,maxX:29.8,minZ:back+1.5,maxZ:20},spawn=v3(0,0,17);
 for(let edge=front;edge>back;edge-=23){const lo=Math.max(back,edge-23),len=edge-lo,mid=(edge+lo)/2,g=new T.Group();room.add(g);floor(g,width,len,mid);wallSide(g,-width/2-.3,mid,len,8);wallSide(g,width/2+.3,mid,len,8);for(let x of [-30,30])pillar(g,x,mid,9.8);b(g,width-1,.35,.62,0,9.5,mid,A.frame);b(g,width-3,.08,.24,0,9.24,mid,A.cyan);
 for(const side of [-1,1]){beam(g,[side*30,7.3,mid],[side*27,9.2,mid],.32,.46,A.rail);b(g,6.2,.15,.88,side*14,9.06,mid,A.frame);b(g,5.9,.08,.68,side*14,8.95,mid,A.white)}
 chunks.push({group:g,z:mid,span:len/2})}
 for(const zone of zones){const g=new T.Group();g.position.z=zone.front-1.1;room.add(g);const m=projectMaterial(zone.color);b(g,width-2,.38,.65,0,8.8,0,A.frame);b(g,width-3,.055,.25,0,8.53,0,m);sign(g,zone.short+' / '+zone.count+' projects',0,7.45,.25,8.2,.72,zone.color);for(let x of [-29.3,29.3]){b(g,.4,8.5,.4,x,4.25,0,A.frame);b(g,.1,7.6,.10,x,4.3,.28,m)}groundBox(g,width-2,.22,0,1.05,m,2,.048);chunks.push({group:g,z:zone.front-1.1,span:1})}const tail=new T.Group();tail.position.z=back;room.add(tail);facade(tail,0,-.65,width,9,1);sign(tail,'END OF PROJECT FOUNDRY',0,7.6,0,16,1.1);chunks.push({group:tail,z:back,span:2});return {stations,chunks,zones,bounds,spawn}}

function makeEnvironment(level,spec){
 const s=new T.Scene();s.fog=new T.FogExp2(0x263542,.0135);
 const ambient=new T.HemisphereLight(0xbfddeb,0x35434c,2.05);s.add(ambient);
 const warm=new T.DirectionalLight(0xffdec0,3.3);warm.position.set(-11,20,13);warm.castShadow=true;warm.shadow.camera.left=-28;warm.shadow.camera.right=28;warm.shadow.camera.top=28;warm.shadow.camera.bottom=-40;warm.shadow.camera.near=.1;warm.shadow.camera.far=92;warm.shadow.mapSize.set(2048,2048);warm.shadow.normalBias=.04;warm.shadow.bias=-.0002;s.add(warm);
 const cool=new T.DirectionalLight(({devops:0x8bbbe9,data:0x72d1cf,ai:0xab9bf1,architecture:0x9bc7dc,library:0xa1c8df,innovation:0x7ed9c7})[level]||0x82c9ed,1.55);cool.position.set(16,12,-20);s.add(cool);
 const room=new T.Group();s.add(room);
 let stations=[],bounds,spawn,chunks=[],zones=[];
 if(level==='home'){
  const width=61,length=62;shell(room,width,length,-1,'home');bounds={minX:-29,maxX:29,minZ:-30,maxZ:29};spawn=v3(0,0,19);
  skyline(room);sign(room,'NEXUS  /  ENGINEERING DISTRICT',0,9.25,-31.1,23,1.1,'#d7eaf0');
  const gates=[[-16,-25,0],[-5.3,-25,0],[5.3,-25,0],[16,-25,0],[-25,-14,Math.PI/2],[25,-14,-Math.PI/2],[-25,0,Math.PI/2],[25,0,-Math.PI/2],[-25,14,Math.PI/2],[25,14,-Math.PI/2]];
  spec.nodes.forEach((n,i)=>{if(i<gates.length)stations.push(gate(room,n,...gates[i]));else stations.push(exhibit(room,n,0,-5,0,1.05,'profile'))});
  for(let x=-23;x<=23;x+=2.3)groundBox(room,.85,.15,x,-19,A.orange,2,.045);
  for(const side of [-1,1]){groundBox(room,.09,49,side*19,-1,A.orange,2,.045);for(let z=-18;z<23;z+=7)groundBox(room,4,.12,side*20,z,A.cyan,2,.046)}
  for(const x of [-11,11]){groundBox(room,8,.09,x,4,A.orange,2,.046);decorativeMachine(room,x,-7,'server',.9)}
  for(let i=0;i<16;i++){const a=i*Math.PI/8;groundBox(room,.12,1.75,Math.sin(a)*7,-5+Math.cos(a)*7,A.rail,2,.048,a)}
 }else if(level==='projects'){const hall=buildProjectHall(room,spec);({stations,bounds,spawn,chunks,zones}=hall);warm.castShadow=false;s.fog=new T.FogExp2(0x263542,.0205);
 }else if(level==='experience'){
  const width=26,length=67,zc=-12;shell(room,width,length,zc,'career');
  bounds={minX:-11.8,maxX:11.8,minZ:-43,maxZ:19};spawn=v3(0,0,15);
  // Chronological track, with one marker on each side per date, leads to the education archive.
  for(let i=0;i<spec.nodes.length;i++){const x=i%2?-8:8,z=7-i*7.0;const rot=x<0?Math.PI/2:-Math.PI/2;stations.push(exhibit(room,spec.nodes[i],x,z,rot,1.15,'career'));const tick=groundBox(room,8,.13,0,z,A.orange,2,.045);for(let n=0;n<3;n++)groundBox(room,.18,1.1,x*.42,z-.68+n*.68,A.cyan,2,.046)}
  sign(room,'CAREER ARCHIVE',0,7.0,-44.3,11,1.05,'#e3cfb8');
 }else if(level==='contact'){
  shell(room,39,40,-1,'contact');bounds={minX:-18,maxX:18,minZ:-19,maxZ:18};spawn=v3(0,0,14);
  sign(room,'COMMUNICATIONS  /  RELAY ARRAY',0,8.2,-20.8,17,1.0,'#d9e8ef');
  const antenna=new T.Group();antenna.position.set(0,.2,-15.0);antenna.scale.setScalar(1.5);room.add(antenna);buildModel(antenna,'signal');b(room,4.3,.25,3.2,0,.12,-15,A.frame);
  for(let i=0;i<spec.nodes.length;i++){const x=i%2?10:-10,z=i<2?2:-10;stations.push(exhibit(room,spec.nodes[i],x,z,x<0?Math.PI/2:-Math.PI/2,1.45,'contact'));}
  for(const x of [-4,4]){b(room,2.6,.85,1.9,x,.43,-10,A.wall2);screen(room,1.45,.74,x,1.22,-9.6,2)}
 }else if(spec.theme){
  const themes={rack:{w:33,l:55,mode:'rows'},flow:{w:37,l:56,mode:'flow'},ring:{w:47,l:48,mode:'ring'},studio:{w:49,l:38,mode:'studio'},vault:{w:34,l:47,mode:'vault'},hangar:{w:54,l:43,mode:'hangar'}};
  const {w,l,mode}=themes[spec.theme];shell(room,w,l,0,mode);bounds={minX:-w/2+1,maxX:w/2-1,minZ:-l/2+1,maxZ:l/2-1};spawn=v3(0,0,l/2-6);
  sign(room,spec.title.toUpperCase(),0,8.6,-l/2-.1,Math.min(w-5,19),1.05,'#d9e8ef');
  const rows=spec.nodes.length,positions=[];
  if(mode==='ring'){for(let i=0;i<rows;i++){const a=Math.PI+(i+.25)*Math.PI*1.85/(rows-1);positions.push([Math.cos(a)*14,Math.sin(a)*14,Math.atan2(-Math.cos(a),-Math.sin(a))]);}torus(room,9,.055,0,.065,0,A.cyan).userData.floorOrder=2;torus(room,11,.065,0,.068,0,A.orange).userData.floorOrder=2;}
  else if(mode==='flow'){for(let i=0;i<rows;i++){let x=i%2?-11:11,z=14-i*6.8;positions.push([x,z,x<0?Math.PI/2:-Math.PI/2]);groundBox(room,Math.abs(x),.14,x*.5,z,A.cyan,2,.045);if(i)groundBox(room,.14,6.8,0,z+3.4,A.orange,2,.046);}}
  else if(mode==='studio'||mode==='hangar'){const xs=[-w*.30,0,w*.30];for(let i=0;i<rows;i++)positions.push([xs[i%3],i<3?-10:5,i<3?0:Math.PI]);for(let x=-w/2+4;x<w/2-3;x+=4)groundBox(room,.12,l-8,x,0,A.rail,2,.045);if(mode==='hangar')for(const x of [-w*.42,w*.42])for(const z of [-12,0,12]){b(room,2.5,.17,5,x,.08,z,A.frame);b(room,2.5,3.5,.3,x,3,z,A.orange);}}
  else {for(let i=0;i<rows;i++){const x=i%2?w*.28:-w*.28,z=l*.29-Math.floor(i/2)*12;positions.push([x,z,x<0?Math.PI/2:-Math.PI/2]);}for(const x of [-w*.45,w*.45])for(let z=-l/2+4;z<l/2-3;z+=4.8){if(mode==='rack')serverStack(room,x,z,3.4,1.3);else {b(room,1.3,4.1,3.6,x,2.05,z,A.frame);for(let h=.5;h<4;h+=.66){b(room,1.6,.13,3.7,x,h,z,A.rail);for(let j=0;j<5;j++)b(room,.65,.48,.34,x,h+.32,z-1.35+j*.62,j%3?A.wall2:A.amber);}}}groundBox(room,.12,l-7,0,0,A.orange,2,.045);}
  for(let i=0;i<rows;i++){const [x,z,rotation]=positions[i];stations.push(exhibit(room,spec.nodes[i],x,z,rotation,1.22,mode));}
 }else{
  const lab=level==='skills';shell(room,41,46,-1,level);
  bounds={minX:-19,maxX:19,minZ:-22,maxZ:21};spawn=v3(0,0,16);
  sign(room,lab?'SYSTEMS LAB  /  ARCHITECTURE':'PROJECT FOUNDRY  /  OPEN SOURCE',0,8.7,-23.3,18,1.0,'#d9e8ef');
  // Side exhibits sit around a central open aisle; each machine is linked to its real content.
  const positions=[[-10,7],[10,7],[-10,-3],[10,-3],[-10,-13],[10,-13],[0,-19]];
  for(let i=0;i<spec.nodes.length;i++){
    const [x,z]=positions[i];const rot=x===0?0:x<0?Math.PI/2:-Math.PI/2;
    stations.push(exhibit(room,spec.nodes[i],x,z,rot,lab?1.35:1.55,level));
    groundBox(room,Math.abs(x),.085,x*.5,z,A.orange,2,.045);
    groundBox(room,Math.abs(x)*.63,.045,x*.52,z+.25,A.cyan,2,.047);
    if(!lab){const gantry=new T.Group();gantry.position.set(x,0,z);room.add(gantry);for(const dz of [-2.75,2.75])b(gantry,.25,6.5,.25,x<0?-2.8:2.8,3.25,dz,A.frame);b(gantry,.25,.25,5.8,x<0?-2.8:2.8,6.35,0,A.orange);}
  }
  // Equipment racks and conduit mounted against the outer bulkheads.
  for(let x of [-17,17])for(let z of [11,1,-9,-19]){b(room,1.8,2.4,2.4,x,1.2,z,A.frame);for(let j=0;j<5;j++)b(room,.075,.12,1.75,x+(x<0?.95:-.95),.52+j*.35,z,j%2?A.cyan:A.rail)}
 }
 // A coherent visual signature per district, high above the walkable space.
 if(level!=='projects'){
  const accentColors={home:0x88b8d9,skills:0x83b5cb,devops:0x65a7e9,data:0x59cbbb,ai:0xa7a2e9,architecture:0x9cbccc,experience:0xd6a16c,library:0xb7bbde,innovation:0x72d1b8,contact:0x70b9db};
  const tone=accentColors[level]||0x76acbe;
  const signal=new T.MeshStandardMaterial({color:tone,emissive:tone,emissiveIntensity:.72,metalness:.35,roughness:.4});
  const centerZ=(bounds.minZ+bounds.maxZ)/2,range=bounds.maxZ-bounds.minZ;
  for(const side of [-1,1]){const x=side<0?bounds.minX+.08:bounds.maxX-.08;
   b(room,.12,.105,Math.max(4,range-4),x,7.15,centerZ,signal);
   for(let zz=bounds.minZ+5;zz<bounds.maxZ-2;zz+=12){b(room,.18,.60,2.0,x,7.5,zz,A.frame);b(room,.22,.08,1.68,x,7.66,zz,signal)}
  }
  if(level==='ai'){const ring=torus(room,8.0,.07,0,8.4,-1,signal);ring.castShadow=false;torus(room,6.5,.025,0,8.4,-1,A.rail)}
  if(level==='data'){for(let i=-1;i<=1;i++)b(room,.09,.12,range*.62,i*.36,9.6,centerZ,signal)}
  if(level==='home'){const halo=torus(room,7.0,.08,0,8.5,-5,signal);halo.castShadow=false;torus(room,6.5,.028,0,8.5,-5,A.rail)}
 }
 const solids=stations.map(x=>x.solid);
 if(level==='home')solids.push(...[-11,11].map(x=>({x,z:-7,w:3,d:3})));
 if(level==='contact')solids.push({x:0,z:-15,w:4.6,d:3.5},...[-4,4].map(x=>({x,z:-10,w:2.8,d:2.2})));
 const pick=[];
 for(const st of stations){
  st.group?.traverse(o=>{if(o.isMesh){o.userData.station=st.node.id;pick.push(o)}});
  // Ground waypoint, positioned where the avatar can approach an exhibit.
  st.marker=new T.Group();st.marker.position.copy(st.target);st.marker.position.y=.054;
  st.marker.visible=false;const ring=torus(st.marker,.62,.034,0,0,0,A.amber);ring.castShadow=false;ring.userData.floorOrder=4;
  const inner=torus(st.marker,.37,.017,0,.005,0,A.cyan);inner.userData.floorOrder=4;inner.castShadow=false;room.add(st.marker);
 }
 const spot=new T.SpotLight(0xffe2b9,0,30,Math.PI/4.8,.63,2);spot.position.set(0,9,0);s.add(spot,spot.target);return {scene:s,stations,pick,bounds,spawn,solids,room,chunks,zones,ambient,warm,cool,spot,project:level==='projects',focus:0,focusStation:null};
}
export function playerModel(id='scout',config={}){
 const preset=characterConfig(id,config);if(preset.type!=='scout')return buildAvatar(preset);const color=v=>parseInt(v.slice(1),16);
 const root=new T.Group(),body=new T.Group();root.add(body);
 const graphite=mat(0x202e38,0,.42,.63),suit=mat(color(preset.suit),0,.55,.35),titanium=mat(color(preset.plate),0,.27,.75),joint=mat(0x14222c,0,.61,.28),visor=mat(color(preset.visor),color(preset.visor),.14,.66),amber=mat(color(preset.accent),color(preset.accent),.24,.55),ice=mat(color(preset.visor),color(preset.visor),.25,.4);
 // Chamfered composite plates keep the silhouette sculpted without heavy geometry.
 const plateGeo=(w,h,d,c)=>geo('armor-'+[w,h,d,c],()=>{
  const x=w/2,y=h/2,r=Math.min(c,x*.6,y*.6),shape=new T.Shape();
  shape.moveTo(-x+r,-y);shape.lineTo(x-r,-y);shape.lineTo(x,-y+r);shape.lineTo(x,y-r);shape.lineTo(x-r,y);shape.lineTo(-x+r,y);shape.lineTo(-x,y-r);shape.lineTo(-x,-y+r);shape.closePath();
  const shapeGeo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:r*.24,bevelThickness:r*.24,curveSegments:1});
  shapeGeo.translate(0,0,-d/2);return shapeGeo;
 });
 const armor=(p,w,h,d,x,y,z,m=titanium,c=.065)=>mesh(plateGeo(w,h,d,c),m,p,x,y,z);
 const oval=(p,x,y,z,sx,sy,sz,m)=>{const o=mesh(geo('robot-oval',()=>new T.SphereGeometry(1,12,8)),m,p,x,y,z);o.scale.set(sx,sy,sz);return o};
 const pivot=(p,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
 // Pelvis, abdominal suspension and suit-shaped chest.
 oval(body,0,1.04,0,.29,.19,.20,joint);
 armor(body,.46,.20,.30,0,1.04,0,graphite,.045);armor(body,.48,.64,.32,0,1.40,0,suit,.10);
 armor(body,.69,.40,.39,0,1.58,0,titanium,.11);
 armor(body,.43,.34,.35,0,1.30,0,graphite,.065);
 for(const side of [-1,1]){
  const rib=armor(body,.16,.30,.08,side*.22,1.37,-.17,graphite,.045);rib.rotation.z=side*.23;
  const chest=armor(body,.26,.19,.045,side*.16,1.58,-.225,titanium,.045);chest.rotation.z=side*.12;
  armor(body,.055,.14,.05,side*.20,1.42,-.215,ice,.01);
 }
 armor(body,.20,.16,.04,0,1.52,-.258,amber,.035);
 // Backplate and miniature engineering power cell, visible in third-person view.
 armor(body,.49,.50,.15,0,1.45,.25,graphite,.06);
 armor(body,.33,.41,.19,0,1.45,.34,titanium,.065);
 armor(body,.19,.24,.045,0,1.46,.455,graphite,.045);
 for(const side of [-1,1]){armor(body,.065,.28,.055,side*.118,1.46,.46,amber,.017);armor(body,.10,.37,.08,side*.225,1.48,.29,graphite,.025);}
 for(let i=0;i<3;i++)armor(body,.13,.028,.025,0,1.40+i*.07,.486,ice,.006);
 // Neck and sculpted helmet: secure segmented jaw, panoramic visor, sensor lines.
 cyl(body,.105,.125,.16,0,1.81,0,joint,12);
 const head=pivot(body,0,2.03,0);
 oval(head,0,.015,0,.239,.254,.225,titanium);
 armor(head,.39,.23,.33,0,-.095,0,graphite,.075);
 const face=armor(head,.404,.153,.080,0,.035,-.206,visor,.035);
 armor(head,.34,.032,.027,0,.045,-.258,ice,.012);
 armor(head,.265,.065,.05,0,-.13,-.195,titanium,.026);
 armor(head,.22,.063,.065,0,.055,.21,graphite,.02);
 armor(head,.17,.025,.03,0,.055,.248,amber,.008);
 for(const side of [-1,1]){const ear=cyl(head,.112,.112,.075,side*.227,.005,0,graphite,12);ear.rotation.z=Math.PI/2;const cap=cyl(head,.077,.077,.083,side*.244,.005,0,titanium,12);cap.rotation.z=Math.PI/2;}
 const legs=[],knees=[],feet=[],arms=[],elbows=[];
 for(const side of [-1,1]){
  const hip=pivot(body,side*.158,1.00,0);legs.push(hip);
  oval(hip,0,-.02,0,.138,.135,.14,joint);
  armor(hip,.24,.35,.24,0,-.22,0,suit,.05);
  armor(hip,.18,.26,.065,0,-.22,-.157,titanium,.038);
  armor(hip,.11,.23,.06,side*.125,-.20,.01,graphite,.018).rotation.y=Math.PI/2;
  const knee=pivot(hip,0,-.415,0);knees.push(knee);
  oval(knee,0,0,0,.124,.105,.13,joint);
  armor(knee,.21,.14,.07,0,-.014,-.148,amber,.04);
  armor(knee,.215,.31,.23,0,-.205,0,graphite,.05);
  armor(knee,.16,.25,.055,0,-.20,-.135,titanium,.035);
  armor(knee,.13,.25,.055,0,-.20,.142,suit,.032);
  const foot=pivot(knee,0,-.43,0);feet.push(foot);
  armor(foot,.26,.13,.39,0,-.075,-.055,graphite,.035);
  armor(foot,.23,.08,.29,0,-.015,-.08,titanium,.038);
  armor(foot,.17,.028,.036,0,-.04,-.255,ice,.008);
  armor(foot,.28,.042,.40,0,-.145,-.055,joint,.025);
  const arm=pivot(body,side*.39,1.64,0);arms.push(arm);
  oval(arm,0,0,0,.132,.12,.13,joint);
  const pauldron=armor(arm,.28,.22,.28,side*.035,.003,0,titanium,.07);pauldron.rotation.z=side*.16;
  armor(arm,.18,.28,.185,0,-.19,0,suit,.045);
  armor(arm,.12,.16,.055,0,-.19,.12,graphite,.026);
  const elbow=pivot(arm,0,-.34,0);elbows.push(elbow);
  oval(elbow,0,0,0,.103,.105,.105,joint);
  armor(elbow,.19,.27,.205,0,-.17,0,titanium,.055);
  armor(elbow,.13,.14,.055,0,-.17,.126,graphite,.022);
  armor(elbow,.12,.035,.055,0,-.055,.125,amber,.01);
  const hand=pivot(elbow,0,-.335,0);armor(hand,.15,.13,.16,0,-.025,0,graphite,.028);
  for(let f=0;f<3;f++)armor(hand,.039,.086,.079,-.049+f*.049,-.103,-.025,titanium,.01);
  armor(hand,.050,.087,.09,-side*.086,-.025,-.045,joint,.01).rotation.z=-side*.28;
 }
 const feetShadow=mesh(new T.CircleGeometry(1,32),A.shadow,root,0,.065,0);feetShadow.rotation.x=-Math.PI/2;feetShadow.scale.set(.54,.39,1);feetShadow.userData.floorOrder=5;feetShadow.castShadow=false;
 return attachRig({root,body,head,legs,knees,feet,arms,elbows,materials:{graphite,suit,titanium,joint,visor,amber,ice}},preset);
}

// CPU-mode rendering retains the same Three.js scene graph, perspective camera, and ray picking.
export class SoftwareRenderer {
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:true});this.shadowMap={};this.software=true;this.cache=new WeakMap();this.ratio=1;this.mv=new T.Matrix4();this.normal=new T.Matrix3();this.n=new T.Vector3();this.light=v3(-.44,.78,.42).normalize();}
 setPixelRatio(ratio){this.ratio=Math.max(.55,Math.min(1.2,ratio*.82));this.width=0;this.height=0}
 setClearColor(){}
 setSize(w,h){if(this.width===w&&this.height===h)return;this.width=w;this.height=h;this.domElement.width=Math.round(w*this.ratio);this.domElement.height=Math.round(h*this.ratio)}
 render(scene,camera){
  const ctx=this.ctx,w=this.width,h=this.height;if(!w||!h||!ctx)return;
  ctx.setTransform(this.ratio,0,0,this.ratio,0,0);ctx.clearRect(0,0,w,h);
  const daylight=scene.userData.theme==='light';const fogRGB=daylight?[183,203,215]:[42,58,70];
  const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,daylight?'#eff5f7':'#172b39');bg.addColorStop(.47,daylight?'#bcced9':'#5b7585');bg.addColorStop(1,daylight?'#8da6b5':'#152631');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);const af=scene.userData.projectFocus?.amount||0;if(af>.01){ctx.fillStyle=`rgba(5,12,20,${af*.48})`;ctx.fillRect(0,0,w,h);}
  scene.updateMatrixWorld(true);
  const surfaces=[],rig=[],ground=[],near=-.35,focus=scene.userData.projectFocus;
  const pr=camera.projectionMatrix.elements;
  const project=v=>[(v[0]*pr[0]/-v[2]*.5+.5)*w,(-v[1]*pr[5]/-v[2]*.5+.5)*h,v[2]];
  const clip=pts=>{
    if(pts.every(p=>p[2]<=near))return pts;
    if(pts.every(p=>p[2]>near))return [];
    const result=[];
    for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],ia=a[2]<=near,ib=b[2]<=near;if(ia)result.push(a);if(ia!==ib){const t=(near-a[2])/(b[2]-a[2]);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near]);}}
    return result;
  };
  const srgb=v=>Math.round(255*T.MathUtils.clamp(v<=.0031308?v*12.92:1.055*Math.pow(Math.max(0,v),1/2.4)-.055,0,1));
  scene.traverseVisible(o=>{
   if(!o.isMesh)return;
   const g=o.geometry,mat=o.material;if(!g?.attributes.position||!mat||Array.isArray(mat))return;
   this.mv.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
   const p=g.attributes.position,m=this.mv.elements;
   const pts=[];
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);pts.push([m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]])}
   if(pts.every(p=>p[2]>near))return;
   let faces=this.cache.get(g);
   if(!faces){
    faces=[];const idx=g.index;const at=i=>idx?idx.getX(i):i;
    if(g.type==='BoxGeometry'&&idx?.count===36){for(let i=0;i<36;i+=6)faces.push([at(i),at(i+1),at(i+4),at(i+2)])}
    else if(g.type==='PlaneGeometry'&&idx?.count===6)faces.push([at(0),at(1),at(4),at(2)]);
    else{for(let i=0;i<(idx?idx.count:p.count);i+=3)faces.push([at(i),at(i+1),at(i+2)])}
    this.cache.set(g,faces);
   }
   this.normal.getNormalMatrix(o.matrixWorld);
   const lightForMesh=focus?1-focus.amount*.61*(1-Math.exp(-((o.matrixWorld.elements[12]-focus.x)**2+(o.matrixWorld.elements[14]-focus.z)**2)/28)):1;const norm=g.attributes.normal;const col=mat.color||new T.Color(0x687078),em=mat.emissive,emI=mat.emissiveIntensity||0;
   for(const face of faces){
    const cpts=clip(face.map(i=>pts[i]));if(cpts.length<3)continue;
    const points=cpts.map(project);const a=points[0],b=points[1],c=points[2];
    const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(area>0.015&&mat.side!==T.DoubleSide)continue;
    if(Math.abs(area)<.017)continue;
    if(points.every(p=>p[0]<-15)||points.every(p=>p[0]>w+15)||points.every(p=>p[1]<-15)||points.every(p=>p[1]>h+15))continue;
    const z=points.reduce((s,p)=>s+p[2],0)/points.length;
    this.n.set(norm?.getX(face[0])||0,norm?.getY(face[0])||0,norm?.getZ(face[0])||0).applyMatrix3(this.normal).normalize();
    const diff=(mat.isMeshBasicMaterial?1:.54+Math.max(0,this.n.dot(this.light))*.88)*lightForMesh;const emiss=em?Math.min(emI,1.2)*.57*lightForMesh:0;const fog=Math.min(.57,Math.max(0,(-z-16)/85));
    const color='rgb('+Math.round(srgb(col.r*diff+(em?.r||0)*emiss)*(1-fog)+fogRGB[0]*fog)+','+Math.round(srgb(col.g*diff+(em?.g||0)*emiss)*(1-fog)+fogRGB[1]*fog)+','+Math.round(srgb(col.b*diff+(em?.b||0)*emiss)*(1-fog)+fogRGB[2]*fog)+')';
    if(o.userData.avatar&&o.userData.floorOrder===undefined){
     const rgb=[srgb(col.r*diff+(em?.r||0)*emiss),srgb(col.g*diff+(em?.g||0)*emiss),srgb(col.b*diff+(em?.b||0)*emiss)];
     rig.push({pts:points,rgb,alpha:mat.transparent?mat.opacity:1,z});continue;
    }
    const poly={pts:points,color,z,order:o.userData.floorOrder??0,sign:o.userData.sign,light:lightForMesh};
    if(o.userData.floorOrder!==undefined)ground.push(poly);else surfaces.push(poly);
   }
  });
  const draw=p=>{
   if(p.avatar){drawRig(ctx,rig,w,h,this);return}
   ctx.beginPath();ctx.moveTo(p.pts[0][0],p.pts[0][1]);for(let i=1;i<p.pts.length;i++)ctx.lineTo(p.pts[i][0],p.pts[i][1]);ctx.closePath();
   if(p.sign&&p.pts.length===4){
    // Affine texture projection is an approximation in the CPU fallback.
    const [a,b,c,d]=p.pts;ctx.save();ctx.clip();ctx.transform((d[0]-a[0])/p.sign.width,(d[1]-a[1])/p.sign.width,(b[0]-a[0])/p.sign.height,(b[1]-a[1])/p.sign.height,a[0],a[1]);ctx.drawImage(p.sign,0,0);if(p.light<.98){ctx.fillStyle=`rgba(3,9,15,${1-p.light})`;ctx.fillRect(0,0,p.sign.width,p.sign.height)}ctx.restore();
   }else{ctx.fillStyle=p.color;ctx.fill();ctx.strokeStyle=p.color;ctx.lineWidth=.35;ctx.stroke();}
  };
  ground.sort((a,b)=>a.order-b.order||a.z-b.z).forEach(draw);if(focus?.amount>.02){const v=v3(focus.x,.12,focus.z).project(camera);if(v.z<1&&v.z>-1){const px=(v.x*.5+.5)*w,py=(-v.y*.5+.5)*h,r=Math.max(35,Math.min(210,1700/camera.position.distanceTo(v3(focus.x,0,focus.z))));ctx.save();ctx.translate(px,py);ctx.scale(1,.53);const grad=ctx.createRadialGradient(0,0,0,0,0,r);grad.addColorStop(0,`rgba(255,219,169,${.28*focus.amount})`);grad.addColorStop(1,'rgba(255,219,169,0)');ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.restore()}}if(rig.length)surfaces.push({avatar:true,z:rig.reduce((z,f)=>z+f.z,0)/rig.length});surfaces.sort((a,b)=>a.z-b.z).forEach(draw);
 }
}

export function createGame({host,labels,onArrival,onTarget,onProximity,onMap,onStep=()=>{}}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let renderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});}catch{renderer=new SoftwareRenderer();}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setClearColor(0x283a49,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 host.append(renderer.domElement);
 applyMaterials(currentTheme());const canvas=renderer.domElement,levelsCache=new Map(),camera=new T.PerspectiveCamera(60,1,.25,140);let player=playerModel(),characterId='scout',characterSignature='';
 let level=null,world=null,w=1,h=1,yaw=0,goalYaw=0,pitch=0,goalPitch=0,target=null,path=[],position=v3(0,0,0),nearby=null,walking=false,active=null,last=0,lastDraw=0,lastKey='',keys=new Set(),locked=false;
 let handInput={moveX:0,moveY:0,lookX:0,lookY:0};
 function setHandInput(axes={}){for(const k of Object.keys(handInput))handInput[k]=locked?0:T.MathUtils.clamp(Number.isFinite(axes[k])?axes[k]:0,-1,1)}
 const fwd=()=>v3(Math.sin(yaw),0,-Math.cos(yaw));
 const ray=new T.Raycaster(),ptr=new T.Vector2(),plane=new T.Plane(v3(0,1,0),0);
 const map={};
 function resize(){w=Math.max(1,host.clientWidth);h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.fov=w<h?74:58;camera.updateProjectionMatrix();renderer.setSize(w,h,false);lastKey='';}
 new ResizeObserver(resize).observe(host);resize();
 function setCamera(){
  const vehicle=player.motion==='vehicle',forward=fwd(),distance=w<h?9.8:8.9,camY=(w<h?6.4:5.7)-(vehicle?1.05:0);
  camera.position.copy(position).addScaledVector(forward,-distance).add(v3(0,camY+pitch,0));if(world){camera.position.x=T.MathUtils.clamp(camera.position.x,world.bounds.minX+.3,world.bounds.maxX-.3);camera.position.z=Math.max(world.bounds.minZ+.4,camera.position.z);}
  const look=position.clone().addScaledVector(forward,vehicle?3.65:5.05).add(v3(0,vehicle?1.18:1.87,0));camera.lookAt(look);camera.updateMatrixWorld();
 }
 function allowed(x,z){if(!world)return true;const b=world.bounds;if(x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ)return false;return !world.solids.some(o=>Math.abs(x-o.x)<o.w/2+(player.clearance||.39)&&Math.abs(z-o.z)<o.d/2+(player.clearance||.39))}
 function segment(a,b){const n=Math.max(1,Math.ceil(a.distanceTo(b)/.48));for(let i=1;i<=n;i++){const p=a.clone().lerp(b,i/n);if(!allowed(p.x,p.z))return false;}return true}
 function findPath(a,b){
  if(segment(a,b))return [b.clone()];
  const u=1.05,bb=world.bounds;const grid=p=>[Math.round((p.x-bb.minX)/u),Math.round((p.z-bb.minZ)/u)];const pt=(x,z)=>v3(bb.minX+x*u,0,bb.minZ+z*u);
  const [sx,sz]=grid(a),[tx,tz]=grid(b),key=(x,z)=>x+','+z;
  const start=key(sx,sz),goal=key(tx,tz),queue=[{x:sx,z:sz}],came=new Map([[start,null]]);let closest=start,min=Infinity,cursor=0;
  while(cursor<queue.length&&cursor<8000){const {x,z}=queue[cursor++];const q=key(x,z),d=Math.hypot(x-tx,z-tz);if(d<min){min=d;closest=q}if(q===goal){closest=q;break}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
     const nx=x+dx,nz=z+dz,k=key(nx,nz),p=pt(nx,nz);
     if(came.has(k)||!allowed(p.x,p.z))continue;if(dx&&dz&&(!allowed(pt(nx,z).x,pt(nx,z).z)||!allowed(pt(x,nz).x,pt(x,nz).z)))continue;
     came.set(k,q);queue.push({x:nx,z:nz});
    }
  }
  const route=[];for(let k=closest;k&&k!==start;k=came.get(k)){const [x,z]=k.split(',').map(Number);route.unshift(pt(x,z))}
  route.push(b.clone());const compact=[];let from=a;
  for(let i=0;i<route.length;){let j=route.length-1;while(j>i&&!segment(from,route[j]))j--;if(!segment(from,route[j]))break;compact.push(route[j]);from=route[j];i=j+1}
  return compact;
 }
 function pointAt(station){
  if(!station||locked)return;
  active=station.node.id;target=station;if(world.project&&position.distanceTo(station.target)>46){const staging=station.target.clone();staging.z+=3.6;position.copy(allowed(staging.x,staging.z)?staging:station.target);yaw=goalYaw=0;lastKey='';labelLayoutKey='';}
  path=findPath(position,station.target);
  if(!path.length&&position.distanceTo(station.target)<1.9){arrive();return}
  if(!path.length){position.copy(station.target);arrive();return}
  const angle=Math.atan2(station.target.x-position.x,-(station.target.z-position.z));goalYaw=yaw+Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw));
  onTarget(station.node);updateLabels();
 }
 function arrive(){
  const st=target;target=null;path=[];walking=false;if(!st)return;
  active=st.node.id;const dx=st.anchor.x-position.x,dz=st.anchor.z-position.z;const theta=Math.atan2(dx,-dz);goalYaw=yaw+Math.atan2(Math.sin(theta-yaw),Math.cos(theta-yaw));
  onArrival(st.node);onTarget(null);
 }
 function load(id,spec){
  level=id;document.body.style.setProperty('--exhibit-focus','0');if(id==='projects'&&levelsCache.get(id)?.catalog!==spec.nodes){const old=levelsCache.get(id);if(old){old.scene.remove(player.root);old.scene.traverse(o=>{if(o.isMesh&&o.material?.map){o.material.map.dispose();o.material.dispose()}});levelsCache.delete(id)}}if(!levelsCache.has(id)){const next=makeEnvironment(id,spec);next.catalog=spec.nodes;levelsCache.set(id,next)}world=levelsCache.get(id);themeWorld(world,currentTheme());
  world.scene.add(player.root);position.copy(world.spawn);player.root.position.copy(position);player.anim.drive=0;player.anim.gear=1;player.root.rotation.y=0;yaw=goalYaw=0;pitch=goalPitch=0;target=null;path=[];active=null;nearby=null;keys.clear();setHandInput();walking=false;lastKey='';labelLayoutKey='';
  labels.replaceChildren();
  for(const st of world.stations){const label=document.createElement('button');label.className='world-label'+(st.node.destination?' portal':'');if(world.project)label.style.setProperty('--project-color',st.node.color);label.type='button';label.dataset.node=st.node.id;label.setAttribute('aria-label',(st.node.destination?'Enter ':'Inspect ')+st.node.title);const diamond=document.createElement('span');diamond.className='diamond';const name=document.createElement('span');name.className='world-label-name';if(world.project)name.dataset.noTranslate='';name.textContent=st.node.label;label.title=st.node.title;label.append(diamond,name);label.addEventListener('click',()=>pointAt(st));labels.append(label);st.label=label}
  setCamera();updateProjectWorld(0,0);updateLabels();onProximity(null);onMap(world,position,yaw,null);
 }
 let labelLayoutKey='';
 function updateProjectWorld(now,dt){if(!world)return;if(world.project){const radius=renderer.software?26:44;let picks=[];for(const ch of world.chunks)ch.group.visible=Math.abs(ch.z-position.z)<radius+ch.span+9;for(const st of world.stations){const dist=Math.hypot(st.x-position.x,st.z-position.z),visible=dist<radius+8;if(visible&&!st.group)buildProjectExhibit(st,world.room);if(st.group){st.group.visible=visible;if(visible)picks.push(...st.meshes);const animate=dist<9.2||(active===st.node.id&&dist<17);st.orbit.visible=visible&&animate;if(visible&&animate){st.orbit.rotation.y=reduced?0:now*.00032*(st.node.seed%2?1:-1)+st.phase;st.carrier.lookAt(camera.position)}}}world.pick=picks;}let nearest=null,distance=Infinity;for(const st of world.stations){let d=st.target.distanceTo(position);if(d<distance){nearest=st;distance=d}}const desired=nearest&&distance<4.2?1-T.MathUtils.smoothstep(distance,1.1,4.2):0;world.focus+=(desired-world.focus)*(reduced?1:1-Math.exp(-dt*4));if(desired>.01)world.focusStation=nearest;const f=world.focus,fs=world.focusStation;const base=world.lightLevels||[1.65,3.15,1.9];world.ambient.intensity=base[0]*(1-f*.65);world.warm.intensity=base[1]*(1-f*.8);world.cool.intensity=base[2]*(1-f*.64);if(fs){const x=fs.x??fs.solid.x,z=fs.z??fs.solid.z,gate=!!fs.node.destination;world.spot.position.set(x,gate?12:8.4,z+1.1);world.spot.target.position.set(x,gate?3.2:.25,z);world.spot.intensity=(gate?450:275)*f;world.scene.userData.projectFocus={x,z,amount:f}}document.body.style.setProperty('--exhibit-focus',f.toFixed(2))}
 function updateLabels(){
  if(!world)return;
  const stamp=[level,position.x.toFixed(2),position.z.toFixed(2),yaw.toFixed(3),pitch.toFixed(2),active,nearby,w,h,document.querySelector('#directory')?.hidden,document.querySelector('#browse-records')?.hidden].join(':');
  if(stamp===labelLayoutKey)return;labelLayoutKey=stamp;
  const reserved=[document.querySelector('#identity'),document.querySelector('.travel-panel')].filter(Boolean).map(e=>{const r=e.getBoundingClientRect();return {l:r.left-7,r:r.right+7,t:r.top-7,b:r.bottom+7}});
  const overlaps=(a,b)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t;
  const items=[];
  world.stations.forEach(st=>{
    if(world.project&&Math.hypot(st.x-position.x,st.z-position.z)>(renderer.software?33:47)&&active!==st.node.id){st.label.style.display='none';st.marker.visible=false;return;}
    const v=st.anchor.clone().project(camera),x=(v.x*.5+.5)*w,y=(-v.y*.5+.5)*h;
    const dist=st.anchor.distanceTo(camera.position);const headerHeight=document.querySelector('.topbar')?.offsetHeight||80;const vis=(!world.project||dist<(renderer.software?29:42)||active===st.node.id)&&v.z>-1&&v.z<1&&x>25&&x<w-25&&y>headerHeight+15&&y<h-110;
    st.label.style.display=vis?'flex':'none';if(vis)items.push({st,x,y,dist});
    st.label.classList.toggle('active',active===st.node.id);st.marker.visible=active===st.node.id||nearby===st.node.id;
  });
  items.sort((a,b)=>(a.st.node.id===active?-1000:a.dist)-(b.st.node.id===active?-1000:b.dist));
  for(const [index,item] of items.entries()){if(world.project&&index>6&&item.st.node.id!==active){item.st.label.style.display='none';continue;}
   const {st,x,y}=item,label=st.label,lw=label.offsetWidth||120,lh=label.offsetHeight||34;
   const opts=[[0,-14],[0,30],[0,-58],[0,73],[-80,-14],[80,-14],[-80,34],[80,34],[-50,110],[50,110]];
   let chosen=null;
   for(const [dx,dy] of opts){
    const cx=T.MathUtils.clamp(x+dx,lw/2+12,w-lw/2-12),cy=T.MathUtils.clamp(y+dy,lh+(document.querySelector('.topbar')?.offsetHeight||80)+15,h-115);
    const rect={l:cx-lw/2-5,r:cx+lw/2+5,t:cy-lh-5,b:cy+5};if(reserved.some(r=>overlaps(r,rect)))continue;
    chosen={cx,cy,rect};break;
   }
   if(!chosen){label.style.display='none';continue;}
   reserved.push(chosen.rect);label.style.left=chosen.cx+'px';label.style.top=chosen.cy+'px';label.style.zIndex=String(Math.floor(200-item.dist));
   const dx=x-chosen.cx,dy=y-chosen.cy;label.style.setProperty('--leader-length',Math.max(3,Math.hypot(dx,dy))+'px');label.style.setProperty('--leader-angle',Math.atan2(dy,dx)+'rad');
  }
 }
 let pointerDown=null;
 function clickWorld(e){
  const rect=canvas.getBoundingClientRect();ptr.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);ray.setFromCamera(ptr,camera);
  const hit=ray.intersectObjects(world.pick,false)[0];if(hit){pointAt(world.stations.find(s=>s.node.id===hit.object.userData.station));return}
  const p=new T.Vector3();if(ray.ray.intersectPlane(plane,p)&&allowed(p.x,p.z)){path=findPath(position,p);target=null;active=null;onTarget(null)}
 }
 canvas.addEventListener('pointerdown',e=>{if(locked||!world)return;pointerDown={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,drag:false};canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(!pointerDown||locked)return;const dx=e.clientX-pointerDown.lastX,dy=e.clientY-pointerDown.lastY;if(Math.hypot(e.clientX-pointerDown.x,e.clientY-pointerDown.y)>5)pointerDown.drag=true;if(pointerDown.drag){goalYaw-=dx*.006;goalPitch=T.MathUtils.clamp(goalPitch+dy*.018,-2.5,4.0)}pointerDown.lastX=e.clientX;pointerDown.lastY=e.clientY;});
 canvas.addEventListener('pointerup',e=>{if(pointerDown&&!pointerDown.drag&&!locked)clickWorld(e);pointerDown=null});canvas.addEventListener('pointercancel',()=>pointerDown=null);
 function key(k,down=true){if(down)keys.add(k);else keys.delete(k)}
 function interact(){if(!world||locked)return;const st=world.stations.find(s=>s.node.id===nearby);if(st){target=st;arrive()}else if(active){pointAt(world.stations.find(s=>s.node.id===active))}}
 function frame(now){
  requestAnimationFrame(frame);if(!world||document.hidden)return;
  if(renderer.software&&now-lastDraw<68)return;
  const dt=Math.min(renderer.software?.125:.075,(now-last)/1000||.016);last=now;lastDraw=now;
  if(!locked){goalYaw+=handInput.lookX*dt*1.9;goalPitch=T.MathUtils.clamp(goalPitch+handInput.lookY*dt*2.7,-2.5,4.0)}
  const k=reduced?1:1-Math.pow(.0006,dt);yaw+=(goalYaw-yaw)*k;pitch+=(goalPitch-pitch)*k;
  const start=position.clone();let dir=v3(),steer=0;const vehicle=player.motion==="vehicle";player.anim.yawStep=0;
  if(!locked){
   const f=fwd(),r=v3(Math.cos(yaw),0,Math.sin(yaw));
   if(keys.has('w')||keys.has('arrowup'))dir.add(f);if(keys.has('s')||keys.has('arrowdown'))dir.sub(f);
   if(keys.has('a')||keys.has('arrowleft'))dir.sub(r);if(keys.has('d')||keys.has('arrowright'))dir.add(r);
   dir.addScaledVector(f,handInput.moveY).addScaledVector(r,handInput.moveX);
   const manual=dir.lengthSq()>0;
   if(manual&&(target||path.length)){target=null;path=[];active=null;onTarget(null)}
   if(vehicle){
    const next=path[0],speed=next||keys.has('shift')?player.spec.run:player.spec.speed;
    const dist=next?next.distanceTo(position):Infinity;
    if(next)dir.copy(next).sub(position).normalize();
    const drive=driveStep(player,dir.x,dir.z,dt,speed,dist);steer=drive.steer;
    const delta=v3(drive.x,0,drive.z).multiplyScalar(drive.advance);
    const count=Math.max(1,Math.ceil(delta.length()/.12));
    if(next&&Math.abs(steer)>.001&&!segment(position.clone().add(delta),next))delta.copy(dir).multiplyScalar(Math.abs(drive.advance));
    delta.divideScalar(count);
    for(let i=0;i<count;i++){
     const x=position.x+delta.x,z=position.z+delta.z;
     const tip=player.spec.wheelbase*player.vehicleScale*.48*Math.sign(drive.advance);
     if(!allowed(x,z)||(!next&&!allowed(x+tip*drive.x,z+tip*drive.z))){
      if(next&&segment(position,next))position.addScaledVector(dir,Math.min(delta.length(),position.distanceTo(next)));
      else player.anim.drive=0;
      break
     }
     position.set(x,0,z);
    }
    if(next&&position.distanceTo(next)<.16){path.shift();if(!path.length){player.anim.drive=0;if(target)arrive()}}
   }
   else if(manual){
    const delta=dir.clampLength(0,1).multiplyScalar(dt*player.unit*(keys.has('shift')?player.spec.run:player.spec.speed));
    const steps=Math.max(1,Math.ceil(delta.length()/.38));delta.divideScalar(steps);
    for(let i=0;i<steps;i++){if(allowed(position.x+delta.x,position.z))position.x+=delta.x;if(allowed(position.x,position.z+delta.z))position.z+=delta.z;}
   }
   else if(path.length){
    const next=path[0];dir=next.clone().sub(position);const distance=dir.length(),advance=dt*player.unit*player.spec.run;
    if(distance<=advance){position.copy(next);path.shift();if(!path.length&&target)arrive();}
    else if(distance>0){const d=dir.normalize().multiplyScalar(advance);position.add(d);}
   }
  }
  const velocity=position.clone().sub(start);walking=velocity.lengthSq()>.00001;
  if(walking&&!vehicle){
   const angle=Math.atan2(-velocity.x,-velocity.z),delta=Math.atan2(Math.sin(angle-player.root.rotation.y),Math.cos(angle-player.root.rotation.y));
   steer=T.MathUtils.clamp(delta,-1,1);
   player.root.rotation.y+=T.MathUtils.clamp(delta*(1-Math.exp(-dt*17)),-11*dt,11*dt);
  }
  moveRig(player,velocity.length(),dt,steer,now/1000,onStep,reduced);
  player.root.position.copy(position);
  const closest=world.stations.map(s=>({s,d:s.target.distanceTo(position)})).sort((a,b)=>a.d-b.d)[0];const nid=closest&&closest.d<2.2?closest.s.node.id:null;
  if(nid!==nearby){nearby=nid;onProximity(closest?.d<2.2?closest.s.node:null)}
  setCamera();updateProjectWorld(now,dt);updateLabels();
  const stamp=[level,document.body.dataset.textureReady,position.x.toFixed(2),position.z.toFixed(2),yaw.toFixed(3),pitch.toFixed(2),active,nearby,w,h,player.root.rotation.y.toFixed(2),player.anim.phase.toFixed(3),player.anim.blend.toFixed(3),player.anim.brake.toFixed(2),player.anim.turn.toFixed(2),world.project&&!reduced?Math.floor(now/125):0,world.focus.toFixed(2),player.motion==='hover'?Math.floor(now/150):0].join(':');
  if(!renderer.software||stamp!==lastKey){renderer.render(world.scene,camera);lastKey=stamp;onMap(world,position,yaw,active)}
 }
 function refreshVisuals(){applyMaterials(currentTheme());for(const value of levelsCache.values()){themeWorld(value,currentTheme());value.scene.traverse(o=>o.userData?.redrawSign?.())}labelLayoutKey='';lastKey='';if(world){updateLabels();onMap(world,position,yaw,active)}}
 window.addEventListener('nexus:theme',refreshVisuals);window.addEventListener('nexus:locale',refreshVisuals);window.addEventListener('nexus:fonts',refreshVisuals);
 requestAnimationFrame(frame);
 return {
  load,go(id){const st=world?.stations.find(s=>s.node.id===id);if(st)pointAt(st)},interact,key,setHandInput,
  setLocked(value){locked=value;if(value){player.anim.drive=0;keys.clear();setHandInput();target=null;path=[];walking=false;}else lastKey=''},
  reset(){if(!world)return;player.anim.drive=0;position.copy(world.spawn);yaw=goalYaw=0;goalPitch=pitch=0;target=null;path=[];active=null;keys.clear();setHandInput();onTarget(null);lastKey=''},
  goPoint(x,z){if(world&&allowed(x,z)){target=null;active=null;path=findPath(position,v3(x,0,z));onTarget(null)}},
  travelZone(id){if(!world?.project)return;const zone=world.zones.find(z=>z.id===id);if(zone){player.anim.drive=0;position.copy(zone.entrance);yaw=goalYaw=0;active=null;target=null;path=[];keys.clear();setHandInput();onTarget(null);lastKey='';labelLayoutKey='';}},
  setCharacter(id,config={}){const next=characterFor(id).id,normalized=characterConfig(next,config),signature=JSON.stringify(normalized);if(signature===characterSignature)return;const old=player,rotation=old.root.rotation.y;world?.scene.remove(old.root);if(old.dispose)old.dispose();else {old.root.traverse(o=>{if(o.isMesh&&o.geometry?.type==='CircleGeometry'&&o.userData.floorOrder===5)o.geometry.dispose()});for(const m of Object.values(old.materials))m.dispose()}player=playerModel(next,normalized);characterId=next;characterSignature=signature;player.root.position.copy(position);player.root.rotation.y=rotation;world?.scene.add(player.root);document.body.dataset.character=next;lastKey='';},
  getCharacter:()=>characterId,
  setQuality(q){const high=q==='high';renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,high?2:q==='low'?.8:1.35));renderer.shadowMap.enabled=q!=='low';renderer.toneMappingExposure=high?1.35:1.27;renderer.setSize(w,h,false);lastKey='';},
  capture(){renderer.render(world.scene,camera);return canvas.toDataURL('image/png')},
  getWorld:()=>world, getPosition:()=>position.clone(),renderer:renderer.software?'software':'webgl'
 };
}
