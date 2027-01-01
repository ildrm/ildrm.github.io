import {attachRig} from './rig-motion.mjs';
import {coachwork} from './coachwork.mjs';
import * as T from './vendor/three.module.min.js';
const C=(color,metalness=0,roughness=.56)=>new T.MeshStandardMaterial({color,metalness,roughness});
export function buildAvatar(p){
 let chassis,steering,rearLight,vehicleScale,chest;const fans=[];const root=new T.Group(),body=new T.Group(),head=new T.Group(),legs=[],knees=[],feet=[],arms=[],elbows=[],wheels=[],materials={};root.add(body);body.add(head);
 const m=(key,col,metal=0)=>materials[key]||=(C(col,metal));
 const skin=m('skin',p.skin),hair=m('hair',p.hairColor),shirt=m('shirt',p.shirt),jacket=m('jacket',p.jacket),pants=m('trousers',p.trousers),shoe=m('shoes',p.shoes),black=m('black','#192127',.25),accent=m('accent',p.accent,.35),steel=m('steel',p.plate,.65),suit=m('suit',p.suit,.3),visor=m('visor',p.visor,.5),white=m('white','#faf8f1'),paint=m('paint',p.paint,.65),trim=m('trim',p.trim,.45),rim=m('wheel',p.wheel,.6),helmet=m('helmet',p.helmet,.45);
 const g=(parent,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o};
 const mesh=(parent,geom,mat,x,y,z)=>{const o=new T.Mesh(geom,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
 const box=(parent,x,y,z,w,h,d,mat)=>mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);
 const ball=(parent,x,y,z,a,b,c,mat)=>{const o=mesh(parent,new T.SphereGeometry(1,16,10),mat,x,y,z);o.scale.set(a,b,c);return o};
 const cyl=(parent,x,y,z,r1,r2,h,mat,n=14)=>mesh(parent,new T.CylinderGeometry(r1,r2,h,n),mat,x,y,z);
 const limb=(parent,a,b,r1,r2,mat)=>{const av=new T.Vector3(...a),bv=new T.Vector3(...b),v=bv.clone().sub(av),mid=av.clone().add(bv).multiplyScalar(.5),o=cyl(parent,mid.x,mid.y,mid.z,r1,r2,v.length(),mat);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o};
 const torus=(parent,x,y,z,r,t,mat)=>mesh(parent,new T.TorusGeometry(r,t,8,28),mat,x,y,z);
 function face(parent,withHelmet=false){
  if(withHelmet){ball(parent,0,0,0,.18,.215,.18,helmet);ball(parent,0,.012,-.143,.163,.086,.06,visor);ball(parent,0,-.101,-.102,.152,.082,.121,helmet);
   for(const s of [-1,1]){ball(parent,s*.165,.019,-.036,.024,.046,.046,steel);limb(parent,[s*.03,.181,.01],[s*.05,.177,-.116],.018,.01,accent)}
   box(parent,0,-.093,-.214,.109,.027,.016,black);return}
  ball(parent,0,0,0,.149,.188,.142,skin);ball(parent,0,-.014,-.137,.023,.036,.028,skin);
  if(p.hair!=='bald')for(const s of [-1,1]){
   ball(parent,s*.127,.064,.011,.038,.079,.089,hair);
   for(let k=0;k<4;k++)ball(parent,s*(.027+k*.025),.137-.011*k,-.065,.053,.05,.055,hair)
  }
  for(const s of [-1,1]){ball(parent,s*.144,-.003,0,.025,.048,.031,skin);ball(parent,s*.058,.028,-.126,.034,.017,.016,white);ball(parent,s*.058,.028,-.14,.013,.013,.01,black);box(parent,s*.058,.063,-.131,.061,.008,.011,hair)}
  ball(parent,0,-.071,-.128,.041,.009,.012,m('lips','#934f45'));
  if(p.hair!=='bald'){ball(parent,0,.093,.025,.155,.115,.145,hair);if(p.hair==='long'||p.hair==='bun'){ball(parent,0,-.02,.112,.155,.235,.09,hair);if(p.hair==='bun')ball(parent,0,.16,.13,.085,.08,.085,hair);else for(const s of [-1,1])ball(parent,s*.135,-.13,.045,.049,.18,.071,hair)}if(p.hair==='curly'){for(let i=0;i<11;i++){const a=i*Math.PI*2/11;ball(parent,.126*Math.cos(a),.113,.11*Math.sin(a),.06,.063,.06,hair)}}}
 }
 function human(parent){
  const height=p.stature/175,mass=Math.sqrt(p.weight/70),shape={slim:.86,average:1,athletic:1.08,broad:1.19}[p.build],female=p.id==='woman';
  const waist=.62+.38*mass*shape,shoulder=shape*(female?.88:1)*(.71+.29*mass);
  const bod=g(parent);bod.scale.setScalar(height);chest=g(bod,0,.98,0);
  const seam=m('seam','#182432'),lace=m('lace','#dae4eb');
  function section(parent,rows,mat){
   const pts=[],idx=[],n=16;
   for(const [y,w,d,z=0] of rows)for(let j=0;j<n;j++){
    const t=j*Math.PI*2/n;pts.push(w*Math.cos(t),y,z+d*Math.sin(t))
   }
   for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++){
    const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;idx.push(a,a+n,b,b,a+n,b+n)
   }
   const end=(rows.length-1)*n;for(let i=1;i<n-1;i++)idx.push(0,i,i+1,end,end+i+1,end+i);
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();mesh(parent,geo,mat,0,0,0)
  }
  head.position.set(0,.715,-.014);head.scale.set(.769,.792,.805);chest.add(head);face(head);
  cyl(chest,0,.553,0,.061,.073,.155,skin);
  section(chest,[[.031,.195*waist,.139*waist],[.154,.168*waist,.121*waist],[.322,.201*shoulder,.138*waist],[.448,.22*shoulder,.105],[.494,.161*shoulder,.099],[.53,.079,.08]],jacket);
  section(chest,[[.034,.051,.01,-.134*waist],[.16,.048,.011,-.121*waist],[.325,.067,.015,-.133*waist],[.454,.093,.015,-.099],[.503,.061,.011,-.089]],shirt);
  section(bod,[[.867,.155*waist,.09],[.939,.201*waist,.139*waist],[1.011,.186*waist,.135*waist]],pants);
  cyl(bod,0,.995,0,.19*waist,.192*waist,.041,seam).scale.z=.713;box(bod,0,.99,-.135*waist,.073,.042,.017,steel);
  for(const side of [-1,1]){
   limb(chest,[side*.052,.279,-.136*waist],[side*.095,.481,-.095],.024,.008,seam);
   limb(chest,[side*.074,.406,-.113],[side*.065,.514,-.061],.028,.018,jacket);
   const hip=g(bod,side*.107*waist,.98,0);legs.push(hip);
   section(hip,[[-.445,.068*mass,.067],[-.36,.074*mass,.079],[-.189,.09*mass,.094],[-.064,.097*mass,.107],[0,.089*mass,.093]],pants);
   const knee=g(hip,0,-.445,0);knees.push(knee);ball(knee,0,0,0,.068*mass,.071,.07,pants);
   section(knee,[[-.42,.055,.061],[-.37,.057,.057],[-.253,.067*mass,.068,.013],[-.135,.076*mass,.082,.011],[-.04,.064*mass,.07],[0,.068*mass,.068]],pants);
   cyl(knee,0,-.378,0,.063,.063,.031,seam);
   const foot=g(knee,0,-.425,0);feet.push(foot);
   ball(foot,0,-.047,-.053,.073,.056,.138,shoe);ball(foot,0,-.016,.004,.069,.066,.078,shoe);
   ball(foot,0,-.092,-.055,.075,.021,.144,seam);for(let j=0;j<3;j++)box(foot,0,-.002-.007*j,-.071-.021*j,.077,.008,.01,lace);
   const a=g(chest,side*.211*shoulder,.436,0);arms.push(a);
   ball(a,0,-.011,0,.079,.067,.081,jacket);section(a,[[-.282,.057,.062],[-.118,.071,.072],[-.03,.078,.081],[.017,.07,.068]],jacket);
   const e=g(a,0,-.284,0);elbows.push(e);ball(e,0,0,0,.057,.062,.062,jacket);
   section(e,[[-.238,.042,.045],[-.096,.057,.065],[0,.056,.058]],jacket);cyl(e,0,-.234,0,.045,.046,.04,seam);
   ball(e,0,-.298,0,.037,.061,.047,skin);ball(e,-side*.025,-.31,-.035,.019,.038,.018,skin);
   for(let k=0;k<4;k++)ball(e,0,-.345+.004*k,(k-1.5)*.019,.015,.039,.012,skin)
  }
 }
 let motion='walk';
 if(p.type==='human')human(body);
 else if(p.type==='guardian'){
  // Heavy block chassis, broad power shoulders and articulated industrial limbs.
  head.position.set(0,1.97,0);box(head,0,0,0,.47,.32,.38,steel);box(head,0,.003,-.204,.405,.10,.035,visor);box(head,0,.18,0,.34,.08,.30,black);box(body,0,1.42,0,.85,.62,.49,steel);box(body,0,1.42,-.26,.47,.36,.05,black);for(let j=0;j<4;j++)box(body,0,1.29+j*.075,-.30,.35,.03,.028,accent);
  box(body,0,1.02,0,.49,.22,.38,suit);for(const s of [-1,1]){const a=g(body,s*.54,1.62,0);arms.push(a);box(a,0,-.10,0,.37,.35,.42,steel);cyl(a,0,-.33,0,.12,.12,.23,black);const e=g(a,0,-.38,0);elbows.push(e);box(e,0,-.19,0,.29,.36,.34,suit);box(e,0,-.39,-.03,.24,.19,.22,steel);const h=g(body,s*.23,.97,0);legs.push(h);box(h,0,-.21,0,.34,.4,.37,suit);const k=g(h,0,-.43,0);knees.push(k);box(k,0,-.18,0,.30,.36,.36,steel);box(k,0,-.025,-.21,.22,.12,.055,accent);const f=g(k,0,-.41,0);feet.push(f);box(f,0,-.075,-.09,.39,.13,.55,black)}
 }else if(p.type==='drone'){
  motion='hover';head.position.set(0,1.43,0);ball(head,0,0,0,.53,.47,.52,steel);ball(head,0,-.03,-.39,.42,.24,.20,suit);ball(head,0,.015,-.51,.29,.133,.071,visor);const ring=torus(head,0,-.08,0,.55,.04,accent);ring.rotation.x=Math.PI/2;for(const s of [-1,1]){const pod=ball(head,s*.55,-.12,.04,.19,.25,.26,suit);cyl(head,s*.55,-.35,.04,.115,.14,.065,accent);box(head,s*.59,.05,-.17,.18,.07,.07,steel)}limb(head,[0,.42,0],[.10,.72,.02],.021,.025,black);ball(head,.10,.74,.02,.055,.055,.055,accent);ball(body,0,.69,0,.19,.07,.19,accent);

 }else{
  motion='vehicle';({chassis,steering,rearLight,vehicleScale}=coachwork({p,body,g,box,cyl,ball,limb,mesh,torus,paint,trim,rim,black,steel,accent,visor,m,face,shirt,jacket,pants,shoe,skin,wheels}));
 }
 if(p.type==='guardian')for(let i=0;i<2;i++){
  const side=i?1:-1;
  for(const z of [-.14,.14]){limb(legs[i],[side*.145,-.03,z],[side*.164,-.404,z],.023,.031,steel);limb(knees[i],[side*.13,0,z],[side*.14,-.34,z],.029,.024,suit)}
  cyl(knees[i],side*.17,0,0,.102,.102,.036,accent).rotation.z=Math.PI/2;
  cyl(arms[i],side*.187,-.12,0,.113,.113,.04,suit).rotation.z=Math.PI/2;
  for(let j=0;j<3;j++){box(elbows[i],side*.072*(j-1),-.475,-.115,.052,.11,.121,black);box(arms[i],0,-.04-j*.059,-.22,.274,.022,.027,accent)}
  cyl(body,side*.268,1.414,.302,.113,.113,.54,suit);cyl(body,side*.268,1.494,.302,.12,.12,.051,accent);
  box(head,side*.243,.018,0,.052,.239,.189,black);box(head,side*.252,.032,-.102,.052,.16,.021,accent)
 }
 if(p.type==='drone')for(const s of [-1,1]){
  const pod=g(head,s*.763,-.117,.026),ring=torus(pod,0,0,0,.233,.036,steel);ring.rotation.x=Math.PI/2;
  const fan=g(pod);fans.push(fan);cyl(fan,0,0,0,.056,.049,.103,accent);
  for(let j=0;j<3;j++){const blade=g(fan);blade.rotation.y=j*Math.PI*2/3;box(blade,.112,0,0,.194,.021,.068,black).rotation.x=.21}
  limb(head,[s*.261,-.33,.027],[s*.30,-.56,-.137],.047,.035,steel);
  for(const t of [-1,1])limb(head,[s*.301,-.56,-.137],[s*.301+t*.059,-.69,-.21],.018,.025,suit)
 }
 const shadowMat=m('shadow','#111820');shadowMat.transparent=true;shadowMat.opacity=.20;const shadow=mesh(root,new T.CircleGeometry(1,24),shadowMat,0,.03,0);shadow.rotation.x=-Math.PI/2;shadow.scale.set(p.type==='car'?.86:p.type==='motorcycle'?.35:.48,motion==='vehicle'?(p.type==='car'?1.56:1.22):.34,1);shadow.userData.floorOrder=5;shadow.castShadow=false;
 return attachRig({chest,fans,vehicleScale,chassis,steering,rearLight,root,body,head,legs,knees,feet,arms,elbows,wheels,materials,motion,clearance:motion==='vehicle'?(p.type==='car'?.66:.45):p.type==='guardian'?.6:.39,dispose(){root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});for(const mat of Object.values(materials))mat.dispose()}},p);
}
