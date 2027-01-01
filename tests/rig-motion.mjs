import assert from 'node:assert/strict';
import {playerModel} from '../game-world.js';
import {RIGS,moveRig,driveStep,footPath} from '../rig-motion.mjs';
import * as T from '../vendor/three.module.min.js';
const near=(a,b,tol=.0001)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
for(const [id,s] of Object.entries(RIGS)){
 const actor=playerModel(id);
 assert.equal(actor.motion,s.motion);
 if(s.motion==='walk'){
  for(const height of [145,175,205])for(const run of [0,1])for(const fps of [15,30,60,120]){
   const a=playerModel(id,{stature:height}),stride=s.stride+run*.66;
   const speed=(run?s.run:s.speed)*a.unit,travel=speed/fps;
   a.anim.run=run;a.anim.blend=1;
   let steps=0;
   for(let i=0;i<fps*2;i++){
    moveRig(a,travel,1/fps,0,i/fps,()=>steps++);
    a.root.updateMatrixWorld(true);
    for(const j of [0,1]){
     const hip=a.legs[j],knee=a.knees[j],ankle=a.feet[j],p=footPath((a.anim.phase+j*.5)%1,stride,run);
     near(knee.position.y,-s.thigh);near(ankle.position.y,-s.calf);
     assert(knee.rotation.x<=0);assert(knee.rotation.x> -Math.PI);
     const pt=ankle.getWorldPosition(new T.Vector3());
     near(pt.z/a.unit,p.z);near(pt.y/a.unit,p.lift+s.sole);
     if(p.ground)near(hip.rotation.x+knee.rotation.x+ankle.rotation.x,0)
    }
   }
   near(a.anim.phase,2*speed/(a.unit*stride)%1);
   assert.equal(steps,Math.floor(4*speed/(a.unit*stride)));
   for(let i=0;i<fps;i++)moveRig(a,0,1/fps,0,0);
   near(a.anim.blend,0);a.dispose?.();
  }
 }else if(s.motion==='vehicle'){
  const a=actor;
  moveRig(a,1,.25,0,1);
  assert(a.root.getObjectByName(id==='chiron'?'driver':'rider'));
  for(const [i,w] of a.wheels.entries()){
   near(w.userData.radius,s.radii[i]);near(w.rotation.x,-1/(s.radii[i]*a.vehicleScale))
  }
  let previous=0;
  for(let i=0;i<60;i++){
   const d=driveStep(a,0,-1,1/60,s.speed);assert(d.advance>=previous&&d.advance<=s.speed/60+.001);previous=d.advance;
   moveRig(a,Math.abs(d.advance),1/60,d.steer,0)
  }
  const c=driveStep(a,1,0,1/60,s.speed);assert(Math.abs(c.x)<.05);assert(c.z<-.9);
  moveRig(a,c.advance,1/60,c.steer,0);assert(a.steering[0].rotation.y<0);
  for(let i=0;i<60;i++)driveStep(a,0,0,1/60,s.speed);
  near(a.anim.drive,0);
  const reverse=driveStep(a,0,1,1/60,s.speed);assert(reverse.advance<0);
 }else{
  moveRig(actor,.1,.05,0,1);
  assert.equal(actor.fans.length,2);assert(actor.fans[0].rotation.y>0)
 }
 actor.dispose?.();
}
console.log('PASS: seven rigs, forward knee flexion, planted feet, step counts, walking and running across four frame rates and three heights, steering, braking, reverse, wheel radii and drone rotors.');
// Approach from all headings, including a target very close beside the car.
for(const id of ['ninja','chiron']){
 const actor=playerModel(id);
 for(const fps of [8,15,30,60])for(let i=0;i<72;i++)for(const d of [.25,1,4,10,15]){
  let x=d*Math.sin(i*Math.PI/36),z=-d*Math.cos(i*Math.PI/36);
  actor.root.rotation.y=0;actor.anim.drive=0;actor.anim.gear=1;
  for(let j=0;j<fps*7;j++){
   let len=Math.hypot(x,z);if(len<.16)break;
   const step=driveStep(actor,x/len,z/len,1/fps,actor.spec.run,len);
   x-=step.x*step.advance;z-=step.z*step.advance
  }
  assert(Math.hypot(x,z)<.16,[id,fps,i,d,x,z].join(' '))
 }
 actor.dispose()
}
console.log('PASS: 2,880 waypoint approaches in open space.');
