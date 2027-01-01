// Use the gameplay meshes and rig. Share one graphics context between previews.
import * as T from './vendor/three.module.min.js';
import {playerModel,SoftwareRenderer} from './game-world.js';
import {moveRig} from './rig-motion.mjs';
let renderer,frame=0,current;
function release(actor){
 if(actor.dispose)return actor.dispose();
 actor.root.traverse(o=>{if(o.isMesh&&o.userData.floorOrder===5)o.geometry.dispose()});
 for(const m of Object.values(actor.materials))m.dispose()
}
export function closePreview(){
 cancelAnimationFrame(frame);
 if(current)release(current);
 current=null;renderer?.renderLists?.dispose();
}
function draw(actor,canvas,angle){
 if(!renderer){
  try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}
  catch{renderer=new SoftwareRenderer()}
 }
 const w=canvas.width,h=canvas.height,scene=new T.Scene(),aspect=w/h;
 const sun=new T.DirectionalLight(0xfff5ed,2.7),rim=new T.DirectionalLight(0xc6eeff,3.7);
 sun.position.set(3,5,-4);rim.position.set(-3,4,2);
 scene.add(new T.HemisphereLight(0xf6fcff,0xbcd6e8,2.0),sun,rim,actor.root);
 const car=actor.id==='chiron',bike=actor.id==='ninja',drone=actor.motion==='hover';
 const center=car?.42:bike?.87:drone?1.42:actor.id==='guardian'?1.08:actor.id==='scout'?1.14:actor.unit*.965;
 const span=car?Math.max(2.12,3.98/aspect):bike?Math.max(2.19,2.97/aspect):drone?Math.max(1.9,2.36/aspect):actor.id==='guardian'?2.54:actor.id==='scout'?2.68:2.27*actor.unit;
 const tilt=car?.32:bike?.16:.095,d=span*2.83,cam=new T.PerspectiveCamera(20,aspect,.05,40);
 cam.position.set(d*Math.sin(angle)*Math.cos(tilt),center+d*Math.sin(tilt),-d*Math.cos(angle)*Math.cos(tilt));
 cam.lookAt(0,center,0);cam.updateMatrixWorld();
 renderer.setSize(w,h,false);renderer.render(scene,cam);
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,w,h);ctx.drawImage(renderer.domElement,0,0,w,h);
 scene.remove(actor.root)
}
const pose=id=>id==='chiron'?.91:id==='ninja'?1.11:.42;
export function thumbnails(items){
 function next(){
  if(!items.length)return;
  const [canvas,config]=items.shift();
  if(!canvas.isConnected||canvas.closest('[hidden]'))return;
  const actor=playerModel(config.id,config);
  canvas.width=420;canvas.height=352;
  moveRig(actor,0,.05,0,0);draw(actor,canvas,pose(actor.id));release(actor);
  frame=requestAnimationFrame(next)
 }
 frame=requestAnimationFrame(next)
}
export function editPreview(canvas,form,draft){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 canvas.width=850;canvas.height=600;
 let angle=pose(draft.id),last=0,start,auto=!reduce,dirty=true,signature='';
 const update=()=>{dirty=true};
 form.addEventListener('input',update);form.addEventListener('change',update);
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=e.clientX;auto=false};
 canvas.onpointermove=e=>{if(start!==undefined){angle+=(e.clientX-start)*.018;start=e.clientX;dirty=true}};
 canvas.onpointercancel=canvas.onlostpointercapture=()=>start=undefined;
 canvas.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();e.stopPropagation();angle+=(e.key==='ArrowRight'?1:-1)*.25;auto=false;dirty=true}};
 function loop(t){
  if(!canvas.isConnected||canvas.closest('[hidden]')){closePreview();return}
  frame=requestAnimationFrame(loop);
  if(!dirty&&(reduce||t-last<(renderer?.software?95:42)))return;
  const dt=last?Math.min(.12,(t-last)/1000):.016;last=t;
  const key=JSON.stringify(draft);
  if(signature!==key){
   const prev=current;current=playerModel(draft.id,draft);signature=key;
   if(prev){current.anim=prev.anim;release(prev)}
  }
  if(auto)angle+=dt*.38;
  moveRig(current,reduce?0:dt*current.unit*current.spec.speed,dt,0,t*.001,undefined,reduce);
  draw(current,canvas,angle);dirty=false
 }
 frame=requestAnimationFrame(loop)
}
