// Right-handed, Y up, -Z forward. Distances are measured between joint centres.
const walker=(hip,thigh,calf,sole,stride,speed,run)=>({motion:'walk',hip,thigh,calf,sole,stride,speed,run});
export const RIGS=Object.freeze({
 scout:walker(1,.415,.43,.171,1.34,2.05,4.25),
 guardian:walker(.97,.43,.41,.14,1.16,1.65,3.25),
 engineer:{motion:'hover',speed:4.6,run:7.5},
 woman:walker(.98,.445,.425,.113,1.37,1.95,4.5),
 man:walker(.98,.445,.425,.113,1.37,1.95,4.5),
 ninja:{motion:'vehicle',wheelbase:1.44,radii:[.305,.315],speed:5.1,run:9.2,turn:3.9},
 chiron:{motion:'vehicle',wheelbase:2.71,radii:[.355,.365,.355,.365],speed:4.7,run:8.4,turn:3}
});
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),smooth=x=>x*x*(3-2*x),tau=Math.PI*2;
export function solveLeg(up,z,a,b){
 const d=clamp(Math.hypot(up,z),Math.abs(a-b)+1e-6,a+b-1e-6);
 const hip=Math.atan2(-z,up)+Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1));
 const knee=-Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1));
 return [hip,knee,-hip-knee];
}
export function footPath(phase,stride,run){
 const stance=.6-.22*run,extent=stance*stride*.5;
 if(phase<stance)return {z:phase*stride-extent,lift:0,pitch:0,ground:true};
 const u=(phase-stance)/(1-stance),sin=Math.sin(Math.PI*u),cos=Math.cos(Math.PI*u);
 // Preserve foot velocity at both ends of the swing so contact is continuous.
 return {z:extent*(1-2*smooth(u))+stride*(1-stance)*u*(1-u)*(1-2*u),lift:sin*sin*(.145+.14*run)*(1.1+.37*cos),pitch:sin*sin*(.14-.3*cos),ground:false};
}
export function attachRig(actor,config){
 const spec=RIGS[config.id];actor.spec=spec;actor.id=config.id;actor.motion=spec.motion;
 actor.unit=config.type==='human'?config.stature/175:1;
 actor.anim={speed:0,phase:0,blend:0,turn:0,run:0,brake:0,drive:0,gear:1,yawStep:0};
 actor.root.traverse(o=>{if(o.isMesh)o.userData.avatar=true});actor.root.name=config.id;actor.body.name='body';actor.head.name='head';
 for(const [key,name] of [['legs','hip'],['knees','knee'],['feet','ankle'],['arms','shoulder'],['elbows','elbow']])actor[key].forEach((g,i)=>g.name=name+(i?'_R':'_L'));
 return actor
}
export function moveRig(actor,distance,dt,turn,time,onStep=()=>{},reduced=false){
 const a=actor.anim,s=actor.spec,unit=actor.unit,speed=distance/Math.max(dt,.0001),moving=distance>1e-6;
 const blend=1-Math.exp(-dt*14),prev=a.speed;
 a.speed+=(speed-a.speed)*blend;a.turn+=(turn-a.turn)*blend;
 if(s.motion==='vehicle'){
  const brake=prev-speed>.32;
  a.brake+=((brake?1:0)-a.brake)*(1-Math.exp(-dt*(brake?24:6)));
  const curvature=a.turn*.42*a.gear;
  for(const hub of actor.steering)hub.rotation.y=clamp(Math.atan2(curvature*s.wheelbase,1+curvature*hub.position.x),-.51,.51);
  for(const wheel of actor.wheels){
   const hub=wheel.parent,angle=hub.rotation.y,yaw=a.yawStep;
   const along=(distance*a.gear+yaw*hub.position.x*actor.vehicleScale)*Math.cos(angle)-yaw*hub.position.z*actor.vehicleScale*Math.sin(angle);
   wheel.rotation.x-=along/(wheel.userData.radius*actor.vehicleScale)
  }
  const lean=clamp(a.turn,-1,1)*clamp(a.speed/4,0,1)*a.gear;
  actor.body.rotation.z=lean*(actor.id==='ninja'?.39:-.034);
  actor.chassis.rotation.x=(clamp(speed-prev,-3,3)*.007-a.brake*.03)*a.gear;
  actor.chassis.position.y=-a.brake*.012;
  actor.rearLight.emissiveIntensity=.7+2.4*a.brake;
  return
 }
 if(s.motion==='hover'){
  actor.body.position.y=reduced?0:.052*Math.sin(time*2.25);actor.body.rotation.x=-.15*Math.min(1,a.speed/4);actor.body.rotation.z=a.turn*.16;
  actor.head.rotation.y=reduced?0:.14*Math.sin(time*1.3);for(const fan of actor.fans)fan.rotation.y+=dt*(reduced?0:4+a.speed);return
 }
 a.blend+=((moving?1:0)-a.blend)*(1-Math.exp(-dt*21));if(a.blend<.002)a.blend=0;
 const w=a.blend;a.run+=(clamp((speed/unit-s.speed)/(s.run-s.speed),0,1)-a.run)*blend;
 const run=a.run,stride=s.stride+run*.66,old=a.phase;
 a.phase=(old+distance/(stride*unit))%1;
 if(moving&&(old<.5&&a.phase>=.5||old>a.phase))onStep();
 const paths=[0,.5].map(o=>footPath((a.phase+o)%1,stride,run));
 const reach=s.thigh+s.calf-.003;
 let pelvis=s.hip-s.sole-.012;
 for(const p of paths)pelvis=Math.min(pelvis,Math.sqrt(Math.max(.01,reach*reach-p.z*p.z))+p.lift);
 const angle=tau*a.phase,drop=pelvis-(s.hip-s.sole)-.012*(1+Math.cos(2*angle));
 actor.body.position.y=(drop*w-.008*(1-w))*unit;
 actor.body.position.x=-.021*Math.sin(angle)*w*unit;
 actor.head.rotation.y=.035*Math.sin(angle)*w;actor.head.rotation.x=-.02*w;
 if(actor.chest){actor.chest.rotation.y=.105*Math.cos(angle)*w;actor.chest.rotation.x=-(.045+.11*run)*w;actor.chest.rotation.z=.026*Math.sin(angle)*w;}
 for(let i=0;i<2;i++){
  const p=paths[i],h=s.hip-s.sole+actor.body.position.y/unit-p.lift*w;
  const [hip,knee,ankle]=solveLeg(Math.hypot(h,actor.body.position.x/unit),p.z*w,s.thigh,s.calf);
  // Compensate for the pelvis moving sideways so a planted sole stays still.
  const roll=-Math.atan2(actor.body.position.x/unit,h);
  actor.legs[i].rotation.order='ZXY';actor.legs[i].rotation.z=roll;
  actor.feet[i].rotation.z=-roll;
  actor.legs[i].rotation.x=hip;actor.knees[i].rotation.x=knee;actor.feet[i].rotation.x=ankle+p.pitch*w;
  actor.arms[i].rotation.x=-(i?-1:1)*Math.cos(angle)*(.38+.27*run)*w-.06;
  actor.arms[i].rotation.z=(i?1:-1)*(.092+.065*run);
  actor.elbows[i].rotation.x=.18+w*(.18+run*.75+.09*Math.sin(angle+i*Math.PI))
 }
}
// Steering assist at low speed allows a vehicle to leave narrow galleries.
// Brake before reversing. Rotate the chassis and move along the resulting arc.
export function driveStep(actor,x,z,dt,topSpeed,remaining=Infinity){
 const a=actor.anim,s=actor.spec,yaw=actor.root.rotation.y;
 const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v)),strength=Math.min(1,Math.hypot(x,z));
 const bearing=strength?Math.atan2(-x,-z):yaw,behind=Math.abs(wrap(bearing-yaw));
 const gear=!strength?a.gear:behind>1.92?-1:behind<1.34?1:a.gear;
 const brake=13,accel=actor.id==='ninja'?9:6.8;
 if(a.drive<.12)a.gear=gear;
 const error=strength?wrap(bearing-yaw+(a.gear<0?Math.PI:0)):0;
 const target=a.gear===gear?Math.min(topSpeed*strength*Math.max(.12,Math.cos(error)),Math.sqrt(2*brake*remaining)):0;
 a.drive+=clamp(target-a.drive,-dt*brake,dt*accel);
 const rate=Math.min(s.turn,1.58+a.drive*.54),step=clamp(error,-dt*rate,dt*rate);
 actor.root.rotation.y+=step;a.yawStep=step;
 const heading=yaw+step*.5;
 // An arc cannot converge if the turning radius exceeds the approach
 // distance. Govern speed near a waypoint and stop before a sharp turn.
 if(Number.isFinite(remaining)){
  const limit=remaining*rate*.52/Math.max(.007,Math.abs(Math.sin(error)));
  a.drive=Math.min(a.drive,limit,Math.max(0,Math.cos(error))*topSpeed);
 }
 return {x:-Math.sin(heading),z:-Math.cos(heading),advance:Math.min(remaining,a.drive*dt)*a.gear,steer:step/(rate*dt||1)}
}
