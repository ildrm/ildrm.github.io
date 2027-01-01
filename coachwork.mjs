import * as T from './vendor/three.module.min.js';
export function coachwork(v){
 const {p,body,g,box,cyl,ball,limb,mesh,torus,paint,trim,rim,black,steel,accent,visor,m,face,shirt,jacket,pants,shoe,skin,wheels}=v;
 const bike=p.type==='motorcycle',vehicleScale=bike?1.17:.68;
 body.scale.setScalar(vehicleScale);
 const chassis=g(body),steering=[],glass=m('glass','#5992ab',.2);
 glass.transparent=true;glass.opacity=.23;glass.depthWrite=false;glass.side=T.DoubleSide;
 const lamp=m('lamp','#d4f6ff'),rearLight=m('brake','#ff2337'),silver=m('alloy','#bfcbd5',.48),gold=m('gold','#d9a74a',.42),rubber=m('rubber','#101319',.06);
 for(const light of [lamp,rearLight]){light.emissive.copy(light.color);light.emissiveIntensity=.86}
 paint.metalness=.31;paint.roughness=.22;trim.metalness=.32;trim.roughness=.28;
 const pipe=(parent,pts,r,mat,n=18)=>mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),n,r,6,false),mat,0,0,0);
 function surface(parent,pts,index,mat){
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pts,3));geom.setIndex(index);geom.computeVertexNormals();return mesh(parent,geom,mat,0,0,0)
 }
 function panel(vs,mat){
  const idx=[];for(let i=1;i<vs.length-1;i++)idx.push(0,i,i+1);mat.side=T.DoubleSide;return surface(chassis,vs.flat(),idx,mat)
 }
 // Superellipse loft. Each frame specifies z, half-beam, keel and crown in metres.
 function shell(sections,mat,offset=0){
  const pts=[],idx=[],N=20;
  for(const [z,w,lo,hi] of sections)for(let j=0;j<N;j++){
   const a=j*2*Math.PI/N,x=Math.cos(a),y=Math.sin(a);
   pts.push(offset+w*Math.sign(x)*Math.pow(Math.abs(x),.65),lo+(hi-lo)*(.5+.5*Math.sign(y)*Math.pow(Math.abs(y),.75)),z);
  }
  for(let k=0;k<sections.length-1;k++)for(let j=0;j<N;j++){const a=k*N+j,b=k*N+(j+1)%N;idx.push(a,b,a+N,b,b+N,a+N)}
  const last=(sections.length-1)*N;for(let i=1;i<N-1;i++)idx.push(0,i+1,i,last,last+i,last+i+1);
  return surface(chassis,pts,idx,mat)
 }
 function wheel(x,z,r,width,front){
  const hub=g(body,x,r,z);hub.name=(front?'front':'rear')+(bike?'':x<0?'_L':'_R');if(front)steering.push(hub);
  const spin=g(hub);spin.name='axle';spin.userData.radius=r;wheels.push(spin);
  const ring=(parent,X,R,t,mat)=>{const o=torus(parent,X,0,0,R,t,mat);o.rotation.y=Math.PI/2;return o};
  const disc=(parent,X,R,W,mat)=>{const o=cyl(parent,X,0,0,R,R,W,mat,32);o.rotation.z=Math.PI/2;return o};
  const tire=ring(spin,0,r*.865,r*.135,rubber);tire.scale.z=width/(.27*r);
  if(!bike)disc(spin,0,r*.893,width*.8,rubber);
  for(const side of (bike?[-1,1]:[Math.sign(x)])){
   const X=side*width*.45;
   ring(spin,X,r*.735,.014,rim);ring(spin,X*1.02,r*.77,.006,bike?paint:silver);
   if(bike){ring(spin,X*.6,r*.483,.028,steel);ring(spin,X*.62,r*.542,.006,silver)}
   else disc(spin,X*.72,r*.57,.018,steel);disc(spin,X*.89,r*.18,.035,rim);
   for(let j=0;j<(bike?6:10);j++){
    const t=j*2*Math.PI/(bike?6:10);
    limb(spin,[X*.87,r*.14*Math.sin(t),r*.14*Math.cos(t)],[X,r*.73*Math.sin(t+.19),r*.73*Math.cos(t+.19)],bike?.013:.018,bike?.009:.012,rim);
   }
   box(hub,X*.81,r*.13,r*.46,.032,r*.49,.055,bike?gold:accent);
   disc(spin,X*1.13,r*.075,.018,silver)
  }
  if(bike&&front)for(const s of [-1,1]){
   limb(hub,[s*.095,0,0],[s*.105,.62,.25],.026,.022,silver);
   limb(hub,[s*.1,.31,.125],[s*.105,.65,.27],.034,.031,gold);
   pipe(hub,[[s*.074,.16,-.265],[s*.074,.315,-.075],[s*.074,.31,.1],[s*.074,.215,.245]],.026,paint)
  }
 }
 function occupant(){
  const height=Math.max(.89,Math.min(1.09,p.stature/175));
  const width=Math.sqrt(p.weight/70)*({slim:.9,average:1,athletic:1.06,broad:1.14}[p.build]||1);
  const person=g(chassis,bike?0:-.355,bike?.87:.47,bike?.24:.258);person.name=bike?'rider':'driver';
  const torso=g(person);torso.rotation.x=bike?-.83:.16;torso.scale.set(width,height,width);
  const scale=bike?1:.76;torso.scale.multiplyScalar(scale);
  ball(torso,0,.254,0,.203,.319,.144,jacket);ball(torso,0,.31,-.115,.126,.221,.05,shirt);
  cyl(torso,0,.548,0,.073,.073,.14,skin);
  const head=g(torso,0,bike?.707:.676,-.04);head.rotation.x=bike?.74:-.16;head.scale.setScalar(bike?.89:.81);face(head,bike);
  for(const s of [-1,1]){
   const shoulder=[s*.18*width*scale,height*(bike?.315:.353),bike?-.346*height:.05];
   const elbow=bike?[s*.302,.131,-.427]:[s*.207,.177,-.186],hand=bike?[s*.265,.047,-.677]:[s*.142,.268,-.418];
   limb(person,shoulder,elbow,.077,.086,jacket);ball(person,...elbow,.072,.073,.072,jacket);
   limb(person,elbow,hand,.05,.073,jacket);ball(person,...hand,.051,.051,.063,bike?black:skin);
   const knee=bike?[s*.248,-.285,-.313]:[s*.124,-.026,-.436],ankle=bike?[s*.227,-.516,.084]:[s*.149,-.224,-.549];
   limb(person,[s*.12,-.002,0],knee,.088,.118,pants);ball(person,...knee,.089,.095,.097,pants);
   limb(person,knee,ankle,.062,.087,pants);ball(person,ankle[0],ankle[1]-.021,ankle[2]-.058,.072,.065,.143,shoe)
  }
 }
 if(bike){
  wheel(0,-.72,.305,.123,true);wheel(0,.72,.315,.193,false);
  shell([[-.65,.063,.7,.83],[-.49,.227,.48,.95],[-.28,.238,.22,.94],[-.08,.223,.172,.88],[.25,.183,.19,.74],[.42,.10,.63,.78]],trim);
  shell([[-.46,.125,.65,.89],[-.28,.229,.66,1.02],[-.115,.224,.69,1.035],[.105,.156,.72,.865],[.22,.121,.76,.817]],paint);
  shell([[.025,.14,.77,.87],[.235,.159,.776,.858],[.48,.131,.86,.967],[.755,.096,.94,1.008],[.865,.041,.991,1.009]],paint);
  shell([[.053,.113,.82,.864],[.253,.14,.818,.886],[.452,.125,.91,.985],[.655,.10,.963,1.014]],rubber);
  shell([[-.866,.061,.776,.823],[-.747,.199,.735,.91],[-.61,.228,.716,.97],[-.45,.215,.735,.982]],paint);
  shell([[-.73,.121,.90,.915],[-.57,.181,.929,1.075],[-.417,.129,1.027,1.142]],glass);
  box(chassis,0,.974,.834,.136,.038,.04,rearLight);box(chassis,0,.824,-.853,.089,.069,.032,black);
  limb(chassis,[-.315,.915,-.435],[.315,.915,-.435],.024,.024,rubber);
  for(const s of [-1,1]){
   const side=pts=>pts.map(([x,y,z])=>[s*x,y,z]);
   limb(chassis,[s*.139,.315,.72],[s*.155,.425,.033],.047,.063,silver);
   limb(chassis,[s*.136,.315,.72],[s*.125,.533,.263],.022,.028,trim);
   for(let i=0;i<4;i++)box(chassis,s*.213,.37+i*.047,.012,.046,.019,.29,steel);
   const casing=cyl(chassis,s*.215,.36,.135,.111,.111,.071,black);casing.rotation.z=Math.PI/2;
   panel(side([[.207,.924,-.61],[.252,.787,-.263],[.232,.632,.027],[.23,.509,-.253],[.18,.615,-.445]]),paint);
   panel(side([[.258,.724,-.376],[.263,.723,-.163],[.254,.627,-.216]]),rubber);
   panel(side([[.234,.533,-.332],[.245,.208,.282],[.208,.157,-.126]]),paint);
   pipe(chassis,side([[.25,.534,-.357],[.251,.395,-.208],[.252,.239,.242]]),.009,accent);
   pipe(chassis,side([[.044,.782,-.849],[.133,.80,-.807],[.194,.842,-.752]]),.014,lamp);
   limb(chassis,[s*.16,.924,-.612],[s*.334,1.047,-.534],.012,.018,trim);ball(chassis,s*.339,1.058,-.54,.066,.039,.042,black);
   limb(chassis,[s*.135,.354,.351],[s*.265,.354,.351],.02,.02,trim);
  }
  pipe(chassis,[[.17,.36,-.27],[.214,.178,.083],[.219,.27,.416],[.237,.446,.657]],.031,silver);
  limb(chassis,[.223,.29,.46],[.258,.533,.754],.072,.049,steel);limb(chassis,[.256,.53,.751],[.266,.552,.782],.048,.051,black)
 }else{
  for(const s of [-1,1]){wheel(s*.892,-1.355,.355,.268,true);wheel(s*.881,1.355,.365,.31,false)}
  // Recessed wheel wells and a low beltline leave room for the rotating rims.
  shell([[-2.24,.63,.145,.432],[-2.11,.911,.138,.52],[-1.77,.962,.15,.61],[-1.32,.913,.17,.66],[-.94,.979,.15,.67],[-.52,.947,.135,.68],[.37,.935,.135,.655],[1.04,.941,.165,.718],[1.52,.921,.16,.715],[1.86,.982,.16,.711],[2.08,.925,.168,.694],[2.24,.836,.226,.617]],paint);
  shell([[-2.265,.767,.101,.153],[-2.09,.96,.10,.17],[-1.67,.935,.115,.17],[.92,.94,.107,.17],[2.21,.90,.121,.235]],trim);
  shell([[-.88,.715,.607,.64],[-.205,.659,.62,1.097],[.24,.65,.637,1.148],[.67,.64,.65,1.045],[1.46,.613,.66,.75]],glass);
  shell([[-.292,.595,1.026,1.066],[-.13,.623,1.063,1.146],[.329,.622,1.091,1.188],[.639,.59,1.015,1.126],[1.47,.448,.713,.802],[1.91,.311,.661,.711]],trim);
  // Recessed dark sill, far-side window shade, bucket seats and dash.
  shell([[-.825,.667,.64,.672],[-.46,.658,.643,.686],[.63,.657,.644,.689],[1.29,.57,.67,.727]],rubber);
  box(chassis,0,.777,.684,1.218,.228,.102,trim).rotation.x=-.47;
  const horseshoe=[[-.165,.119,-2.27],[-.198,.349,-2.271],[-.149,.464,-2.253],[0,.51,-2.252],[.149,.464,-2.253],[.198,.349,-2.271],[.165,.119,-2.27]];
  panel(horseshoe,rubber);pipe(chassis,horseshoe,.019,silver);ball(chassis,0,.421,-2.28,.058,.029,.012,rearLight);
  for(let i=-3;i<=3;i++)box(chassis,i*.04,.271,-2.276,.006,.239,.01,steel);
  pipe(chassis,[[0,.516,-2.228],[0,.66,-1.15],[0,.683,-.85]],.011,accent);
  pipe(chassis,[[0,1.072,-.24],[0,1.196,.31],[0,.839,1.48],[0,.716,2.03]],.018,paint);
  box(chassis,0,.49,2.232,1.624,.206,.048,rubber);box(chassis,0,.535,2.269,1.655,.027,.017,rearLight);
  for(const s of [-1,1]){
   const vs=pts=>pts.map(([x,y,z])=>[s*x,y,z]);
   for(const z of [-1.355,1.355]){
    const arch=Array.from({length:15},(_,i)=>[s*.99,.35+.391*Math.sin(i*Math.PI/14),z+.393*Math.cos(i*Math.PI/14)]);
    pipe(chassis,arch,.026,z>0?trim:paint,24);
    shell([[z-.59,.064,.48,.59],[z-.31,.166,.56,.73],[z,.191,.602,.777],[z+.32,.165,.546,.721],[z+.56,.081,.41,.621]],z<0?paint:trim,s*.79);
   }
   panel(vs([[.953,.201,-.67],[.956,.48,-.351],[.979,.686,.798],[.972,.577,.923],[.976,.32,.785],[.961,.201,.47]]),trim);
   panel(vs([[.961,.598,.266],[.983,.658,.825],[.979,.36,.757],[.968,.224,.116],[.977,.421,.378]]),rubber);
   pipe(chassis,vs([[.745,.668,-.892],[.665,.943,-.526],[.615,1.075,-.234]]),.027,trim);
   pipe(chassis,vs([[.612,1.079,-.243],[.633,1.125,.331],[.733,1.019,.709],[.952,.728,.922],[.992,.398,.831],[.977,.225,.376],[.973,.176,-.793]]),.027,accent,36);
   limb(chassis,[s*.811,.712,-.606],[s*1.008,.806,-.61],.017,.023,trim);ball(chassis,s*1.032,.812,-.604,.098,.052,.074,paint);
   const light=box(chassis,s*.581,.49,-2.196,.531,.104,.066,trim);light.rotation.y=-s*.226;
   for(let j=0;j<4;j++){const led=box(chassis,s*(.399+j*.117),.49+j*.009,-2.261+j*.027,.083,.048,.048,lamp);led.rotation.y=-s*.226}
   panel(vs([[.24,.16,-2.256],[.277,.368,-2.25],[.843,.336,-2.161],[.829,.166,-2.19]]),rubber);
   for(let j=0;j<3;j++)box(chassis,s*.51,.188+j*.055,-2.241,.467,.012,.018,trim).rotation.y=-s*.112;
   box(chassis,s*.355,.723,.49,.331,.42,.159,black).rotation.x=.21;ball(chassis,s*.355,.905,.483,.129,.134,.074,trim);
   for(let i=0;i<6;i++)box(chassis,s*.574,.739-i*.006,1.383+.087*i,.31,.028,.045,black);
   box(chassis,s*.197,.256,2.242,.336,.087,.079,silver);box(chassis,s*.197,.256,2.266,.309,.067,.062,rubber);
  }
  const wheelRing=torus(chassis,-.355,.731,-.163,.145,.016,rubber);wheelRing.rotation.x=-.31;
  box(chassis,0,.669,-.513,1.276,.098,.225,trim)
 }
 occupant();return {vehicleScale,chassis,steering,rearLight}
}
