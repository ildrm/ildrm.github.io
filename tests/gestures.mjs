import assert from 'node:assert/strict';
import {createGestureInterpreter} from '../hand-gestures.js';
// Camera coordinates are unmirrored. MediaPipe returns selfie-oriented labels.
// Landmark 9: middle knuckle; 4: thumb; 8: index; 12: middle.
function hand(x,y,gesture){
 const h=Array.from({length:21},()=>({x,y}));
 h[0]={x,y:y+.16};h[9]={x,y};h[4]={x:x-.12,y:y-.06};h[8]={x:x-.02,y:y-.19};h[12]={x:x+.045,y:y-.2};
 if(gesture==='select')h[8]={x:h[4].x+.012,y:h[4].y};
 if(gesture==='back')h[12]={x:h[4].x+.012,y:h[4].y};
 return h;
}
const pair=(move,look,reverse=false)=>{const hs=[move,look],labels=['Right','Left'];return {landmarks:reverse?hs.reverse():hs,handedness:(reverse?labels.reverse():labels).map(categoryName=>[{categoryName}])}}
const g=createGestureInterpreter();
g.update(pair(hand(.7,.5),hand(.3,.5)),0);
let o=g.update(pair(hand(.52,.3),hand(.18,.7),true),100);
assert(o.axes.moveX>.5&&o.axes.moveY>.5&&o.axes.lookX>.2&&o.axes.lookY>.5,'independent movement and camera despite reordered detection');
o=g.update(pair(hand(.52,.3),hand(.18,.7)),140,'inspector');
assert.deepEqual(o.axes,{moveX:0,moveY:0,lookX:0,lookY:0});
o=g.update(pair(hand(.52,.3),hand(.18,.86)),200,'inspector');assert(o.scroll>.4);
g.update(pair(hand(.52,.3),hand(.18,.86,'back')),300,'inspector');
o=g.update(pair(hand(.52,.3),hand(.18,.86,'back')),460,'inspector');assert.equal(o.action,'back');
o=g.update(pair(hand(.52,.3),hand(.18,.86,'back')),1000,'world');assert.equal(o.action,null,'held pinch does not exit second time');
g.update(pair(hand(.52,.3),hand(.18,.86)),1100,'world');
g.update(pair(hand(.52,.3,'back'),hand(.18,.86)),1200,'world');
assert.equal(g.update(pair(hand(.52,.3,'back'),hand(.18,.86)),1400,'world').action,'back');
g.update(pair(hand(.52,.3),hand(.18,.86)),1500);
g.update(pair(hand(.52,.3,'select'),hand(.18,.86)),1900);
assert.equal(g.update(pair(hand(.52,.3,'select'),hand(.18,.86)),2100).action,'select');
assert.equal(g.update({landmarks:[]},2150).axes.moveX,0);
g.swap();g.update(pair(hand(.7,.5),hand(.3,.5)),2500);
o=g.update(pair(hand(.52,.3),hand(.18,.7)),2600);assert(o.axes.moveX>.2&&o.axes.moveY<-.5&&o.axes.lookX>.5&&o.axes.lookY<-.5);
g.reset();
const one=(h)=>({landmarks:[h],handedness:[[{categoryName:'Right'}]]});
g.update(one(hand(.7,.5)),2700);
o=g.update(one(hand(.53,.3)),2800);assert.equal(o.axes.moveX,0);assert(o.axes.lookX>.4); // swapped remains active
console.log('PASS: independent axes, modal scrolling, back and select, hold/release, hand loss, single hand, swap.');
