// Opt-in, local camera tracking. No microphone, uploads or persistent video.
import {createGestureInterpreter,neutral} from './hand-gestures.js';
export function createHandControls(api){
 let stream=null,detector=null,video=null,panel=null,frame=0,last=0,lastVideo=-1,lastFrame=0,active=false,starting=false,epoch=0,status=null,errorNotice=null;
 const gestures=createGestureInterpreter();
 const release=()=>api.input(neutral());
 function stop(){epoch++;active=false;starting=false;cancelAnimationFrame(frame);release();stream?.getTracks().forEach(t=>t.stop());stream=null;detector?.close();detector=null;panel?.remove();panel=null;video=null;gestures.reset();lastVideo=-1;}
 function tick(now){
  if(!active)return;frame=requestAnimationFrame(tick);
  if(now-lastFrame>300)release();
  if(now-last<65||!video||video.readyState<2||video.currentTime===lastVideo)return;
  last=now;lastVideo=video.currentTime;const dt=Math.min(.12,(now-lastFrame)/1000||.065);lastFrame=now;
  try{
   const context=api.context();const output=gestures.update(detector.detectForVideo(video,now),now,context);
   api.input(output.axes);
   if(output.action==='back')api.back();else if(output.action==='select'&&context==='world')api.interact();
   if(context!=='world'&&output.scroll)api.scroll(output.scroll*dt*510);
   status.textContent=(output.move?'Move hand ✓':'Move hand —')+'  ·  '+(output.look?'Camera hand ✓':'Camera hand —')+(output.action?'  ·  '+(output.action==='back'?'Back':'Select'):'');
   panel.dataset.context=context;
  }catch(err){console.warn('Hand tracking stopped',err);stop();errorNotice?.();}
 }
 async function start(){
  if(active||starting)return;
  if(!isSecureContext||!navigator.mediaDevices?.getUserMedia)throw Error('A secure HTTPS page and camera-capable browser are required.');
  starting=true;const session=++epoch;
  try{
   const {FilesetResolver,HandLandmarker}=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
   const files=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
   const localDetector=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55});
   if(session!==epoch){localDetector.close();return}detector=localDetector;
   const localStream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:480},height:{ideal:360},facingMode:'user'},audio:false});
   if(session!==epoch){localStream.getTracks().forEach(t=>t.stop());return}stream=localStream;
   panel=document.createElement('aside');panel.className='hand-panel';panel.setAttribute('aria-label','Two-hand control');
   const title=document.createElement('strong');title.textContent='TWO-HAND CONTROL · LOCAL';
   video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream;video.setAttribute('aria-label','Mirrored camera preview');
   const info=document.createElement('small');const roles=document.createElement('small');
   const roleText=()=>{roles.textContent=gestures.swapped?'Right hand: move · Left hand: look / scroll':'Left hand: move · Right hand: look / scroll';};roleText();
   info.textContent='Thumb + index: interact. Thumb + middle: back / exit. Move open palms away from neutral; hold a pinch briefly, then release.';
   status=document.createElement('small');status.className='hand-status';status.textContent='Hold both open hands to calibrate.';
   const buttons=document.createElement('div');buttons.className='hand-buttons';
   const calibrate=document.createElement('button');calibrate.textContent='Recenter';calibrate.onclick=()=>{gestures.recenter();release()};
   const swap=document.createElement('button');swap.textContent='Swap hands';swap.onclick=()=>{gestures.swap();release();roleText()};
   const finish=document.createElement('button');finish.textContent='Stop';finish.onclick=stop;
   buttons.append(calibrate,swap,finish);panel.append(title,video,roles,info,status,buttons);document.body.append(panel);
   await video.play();if(session!==epoch)return;
   active=true;starting=false;lastVideo=-1;lastFrame=performance.now();last=0;frame=requestAnimationFrame(tick);
   stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{if(session===epoch)stop()}));
  }catch(err){if(session===epoch)stop();throw err}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});window.addEventListener('pagehide',stop);
 return {start,stop,get active(){return active}};
}
