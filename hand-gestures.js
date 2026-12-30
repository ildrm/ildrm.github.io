// Pure, deterministic two-hand gesture state machine. Camera pixels never leave the browser.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const axis=d=>Math.abs(d)<.055?0:Math.sign(d)*Math.min(1,(Math.abs(d)-.055)/.17);
export const neutral=()=>({moveX:0,moveY:0,lookX:0,lookY:0});
function center(h){return {x:1-h[9].x,y:h[9].y}}
function fingers(h){
 const scale=Math.max(.035,distance(h[0],h[9])),index=distance(h[4],h[8])/scale,middle=distance(h[4],h[12])/scale;
 if(Math.min(index,middle)>.36)return null;
 if(Math.abs(index-middle)<.10)return 'ambiguous';
 return index<middle?'select':'back';
}
export function createGestureInterpreter(){
 let slots={move:{},look:{}},swapped=false,sideRoles=null,lastAction=-Infinity,gestureHeld=false,missingSince=null,lastContext='';
 function clearAnchors(){for(const s of Object.values(slots)){s.anchor=null;s.candidate=null;s.since=0}}
 function reset(){clearAnchors();slots={move:{},look:{}};gestureHeld=false;missingSince=null;sideRoles=null;lastAction=-Infinity;lastContext=''}
 function update(result,now,context='world'){
  const output={axes:neutral(),action:null,move:false,look:false,scroll:0,gesture:null};
  const detected=(result?.landmarks||[]).filter(h=>h?.length>=21);
  const handed=result?.handedness||result?.handednesses||[];
  const hands=detected.map((h,i)=>({h,p:center(h),side:String(handed[i]?.[0]?.categoryName||handed[i]?.[0]?.displayName||'').toLowerCase()}));
  if(context!==lastContext){clearAnchors();lastContext=context}
  if(!hands.length){clearAnchors();missingSince??=now;if(now-missingSince>400)gestureHeld=false;return output}
  missingSince=null;
  // Stable physical roles from handedness; use mirrored screen position when labels are missing or duplicate.
  const roles={},roleFor=side=>(side==='left')!==swapped?'move':'look';
  if(!sideRoles&&hands.length===2&&hands.every(h=>h.side==='left'||h.side==='right')&&hands[0].side!==hands[1].side){const sorted=[...hands].sort((a,b)=>a.p.x-b.p.x);sideRoles={[sorted[0].side]:'left',[sorted[1].side]:'right'}};
  // MediaPipe receives unmirrored video; handedness convention assumes a mirrored selfie.
  for(const hand of hands){if(hand.side==='left'||hand.side==='right'){const physical=sideRoles?.[hand.side]||(hand.side==='left'?'right':'left');const role=roleFor(physical);if(!roles[role])roles[role]=hand}}
  if(hands.length===2&&(!roles.move||!roles.look)){const sorted=[...hands].sort((a,b)=>a.p.x-b.p.x);roles[swapped?'look':'move']=sorted[0];roles[swapped?'move':'look']=sorted[1]}
  if(hands.length===1&&!Object.keys(roles).length){roles[(hands[0].p.x<.5)!==swapped?'move':'look']=hands[0]}
  let gesture=null;let anyPinch=false;
  for(const role of ['move','look']){
   const s=slots[role],hand=roles[role];if(!hand){s.anchor=null;s.candidate=null;continue}
   output[role]=true;const pin=fingers(hand.h);
   if(pin){anyPinch=true;if(pin!=='ambiguous'){if(s.candidate!==pin){s.candidate=pin;s.since=now}if(now-s.since>=140&&(!gesture||pin==='back'))gesture=pin}else s.candidate=null;continue}
   s.candidate=null;
   if(!s.anchor){s.anchor=hand.p;continue}
   const x=axis(hand.p.x-s.anchor.x),y=axis(hand.p.y-s.anchor.y);
   if(role==='move'&&context==='world'){output.axes.moveX=x;output.axes.moveY=-y}
   if(role==='look'){if(context==='world'){output.axes.lookX=x;output.axes.lookY=y}else output.scroll=y}
  }
  if(!anyPinch)gestureHeld=false;
  output.gesture=gesture;
  if(gesture&&!gestureHeld&&now-lastAction>=400){gestureHeld=true;lastAction=now;clearAnchors();output.axes=neutral();output.scroll=0;output.action=gesture}
  return output;
 }
 return {update,reset,recenter:clearAnchors,swap(){swapped=!swapped;reset();return swapped},get swapped(){return swapped}};
}
