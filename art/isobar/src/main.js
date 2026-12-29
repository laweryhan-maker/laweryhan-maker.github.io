import {createClimb,layout,clamp,ease,ramp,mobile} from './climb.js';
import {simpleMode} from './fallback.js';
import {conditions} from './conditions.js';
import {createTrail,altitude} from './trail.js';
import {$,label,announce,chinese,trailGuidance} from './ui.js';
import {setupGuide} from './guide.js';

const canvas=$('#world');
const context=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
const simple=!context;
const climb=simple?simpleMode($('#simple'),layout):createClimb(canvas,context);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const menu=$('#chapters');
const control={ascent:0,pace:0,progress:0,time:0,dt:0,wind:.16,press:false,rainPoint:null,px:0,py:0,scrub:0,reduced:motion.matches};
const chapters=climb.chapters;
const damp=(x,to,rate,dt)=>to+(x-to)*Math.exp(-rate*dt);
const soundButton=$('#sound');
let enabled=false,contextAudio=null,sound=null,loadingSound=null;
let active=-1,travel=null,dirty=true;
let gesture=null,demonstration=null,keyWind=null;
let cursorX=0,cursorY=0;
let lastFrame=null;
let announced=-1;
const action=$('#action');
const waypoint=$('#waypoint');
const updateWeather=conditions($('#conditions'));
const trail=createTrail($('#route'),waypoint,$('#elevation'));
let lastProgress=-1,raw=0,wheeling=false;
let previousWheel=0;
const header=$('header');
const feature=$('#feature');
const brand=$('#brand');
const site=$('#site');
const elevation=$('#elevation');
const heightLabel=$('#metadata').lastElementChild;
const guidance=trailGuidance(trail);
function soundLabel(){
  soundButton.lastChild.textContent=active===0&&chinese()?(enabled?'声音开启':'声音关闭'):(enabled?'Sound on':'Sound off');
}
async function toggleAudio(){
  enabled=!enabled;
  soundButton.setAttribute('aria-pressed',enabled);
  soundLabel();
  if(!enabled)return;
  contextAudio ||= new AudioContext();
  const resumed=contextAudio.resume();
  loadingSound ||= import('./sound.js');
  const audio=await loadingSound;
  sound ||= audio.createSound(contextAudio);
  await resumed;
}
function actualWind(){
  if(control.progress<=1||control.progress>=3)return control.wind;
  return chapters[2]?.status?.wind??control.wind;
}
function audioState(){
  const status=chapters[1]?.status;
  return {...control,wind:actualWind(),intensity:status?.intensity||0,hitCount:status?.hitCount||0,
    snowTime:chapters[3]?.time||0,enabled};
}
soundButton.addEventListener('click',toggleAudio);
function resetInput(){
  control.press=false;
  control.rainPoint=null;
  chapters[3]?.clearPreview?.();
  keyWind=demonstration=null;
  chapters[3]?.end?.();
  waypoint.classList.remove('held');
  const previous=gesture;
  gesture=null;
  if(previous?.target.hasPointerCapture(previous.id))previous.target.releasePointerCapture(previous.id);
}

// The notches are part of the distance curve, not a timer. There is no
// animated snap or background continuation when a pointer is released.
function distanceToProgress(distance){
  const leg=Math.floor(distance);
  const t=clamp((distance-leg-.03)/.94);
  const resistance=[0,.024,.042,.053,0][leg];
  return leg+t-resistance*Math.sin(2*Math.PI*t);
}
function progressToDistance(progress){
  if(Number.isInteger(progress))return progress;
  let low=Math.floor(progress), high=low+1;
  for(let n=0;n<28;n++){
    const mid=(low+high)*.5;
    if(distanceToProgress(mid)<progress)low=mid;
    else high=mid;
  }
  return (low+high)*.5;
}
function interrupt(){
  if(travel)dirty=true;
  travel=null;
  wheeling=false;
  raw=progressToDistance(control.progress);
  resetInput();
}
function navigate(to,stop=false){
  to=clamp(to,0,4);
  if(travel?.to===to)return;
  const previousSpeed=travel?.speed??0;
  interrupt();
  const from=control.progress;
  const distance=Math.abs(to-from);
  if(distance<.000001)return;
  const length=stop?Math.min(2.4,.59+1.84*distance):Math.max(.38,1.8*distance**.72);
  const duration=control.reduced||simple?0:length;
  // Cubic Hermite interpolation preserves velocity on a retarget. Limit
  // the braking distance when the new selection is behind the ring.
  const slope=clamp(previousSpeed*duration/(to-from),-Math.min(1,.24/distance),2.35);
  travel={from,to,stop,age:0,duration,slope,speed:previousSpeed};
  dirty=true;
}
function advance(dt){
  if(travel){
    if(gesture?.mode==='stop'||!chapters[Math.ceil(Math.max(travel.from,travel.to))])return;
    travel.age+=dt;
    const {from,to,duration,slope}=travel;
    const t=duration?clamp(travel.age/duration):1;
    const position=ease(t)+slope*t*(1-t)*(1-t);
    control.progress=clamp(from+(to-from)*position,0,4);
    if(t===1){
      control.progress=to;
      raw=progressToDistance(to);
      if(travel.stop){
        $('#summary').textContent=altitude(to);
        if(Number.isInteger(to))announced=-1;
      }
      travel=null;
      dirty=true;
    }else{
      travel.speed=(to-from)*(1-t)*(6*t+slope*(1-3*t))/duration;
    }
    return;
  }
  if(!chapters[Math.ceil(raw)])return;
  const target=distanceToProgress(raw);
  if(Math.abs(control.progress-target)<.000004&&!Number.isInteger(target)){
    wheeling=false;
    return;
  }
  if(wheeling&&!control.reduced){
    const next=damp(control.progress,target,23,dt);
    const maxStep=dt*1.65;
    control.progress+=clamp(next-control.progress,-maxStep,maxStep);
    if(Math.abs(control.progress-target)>.00045)return;
  }
  wheeling=false;
  control.progress=target;
}
function changeLabel(i){
  active=i;
  label(i,simple);
  soundLabel();
  canvas.style.cursor=['default','crosshair','ew-resize','default','default'][i];
  dirty=true;
}
function acceptsAction(){
  const range=active===1?.345:.305;
  return active>=0&&!menu.open&&Math.abs(control.progress-active)<range&&
    (!travel||!travel.stop&&travel.to===active);
}
function displayRoute(){
  const p=control.progress, next=Math.round(p);
  if(next!==active)changeLabel(next);
  updateWeather(next,chapters[1]?.status?.intensity||0,actualWind());
  if(!travel&&!wheeling&&!gesture&&announced!==next&&Math.abs(p-next)<.1){
    announced=next;
    announce(next,simple);
  }
  if(!dirty&&lastProgress===p)return;
  dirty=false;
  const offset=Math.abs(p-next);
  const alpha=1-ramp(.182,.278,offset);
  const ready=acceptsAction();
  header.style.opacity=alpha;
  header.style.transform='translateY('+(-14*(1-alpha))+'px)';
  const hasControls=ready&&alpha>.1;
  action.style.opacity=alpha;
  action.style.pointerEvents=hasControls?'auto':'none';
  action.setAttribute('aria-disabled',!hasControls);
  action.tabIndex=hasControls?0:-1;
  feature.style.opacity=alpha;
  header.inert=!hasControls&&!menu.open;
  feature.inert=!hasControls&&!menu.open;
  brand.style.opacity=ramp(.5,.68,p)*(1-ramp(3.32,3.5,p));
  brand.inert=p<.53||p>3.47;
  const moving=offset>.01;
  site.classList.toggle('moving',moving);
  if(next>0&&next<4)heightLabel.textContent=altitude(p);
  elevation.style.opacity=next===0||next===4?1:ramp(.182,.278,offset);
  waypoint.hidden=false;
  const pin=trail.render(p,chapters,travel?.stop?travel.to:null);
  if(lastProgress<0||lastProgress===p||simple||control.reduced)return;
  for(let i=Math.floor(p);i<=Math.ceil(p);i++){
    const part=chapters[i];
    if(!part.trailContact)continue;
    const view=part.view;
    const power=control.pace*(1-ramp(.31,.62,Math.abs(p-i)));
    if(power<.01)continue;
    const scrub=part.trailContact(view.x+pin.x*view.w,view.y+pin.y*view.h,power);
    if(scrub)control.scrub=Math.max(control.scrub,scrub);
  }
}
function position(e){
  const rect=chapters[active].view;
  return {x:rect.x+rect.w*e.clientX/innerWidth,y:rect.y+rect.h*e.clientY/innerHeight};
}
function wipe(x,y){
  control.scrub=chapters[3].brush(x,y,mobile()?55:61);
}
function simulate(){
  if(!acceptsAction())return;
  if(active===4){$('#explore').click();return;}
  if(!active||simple){navigate(active+1);return;}
  demonstration={age:0};
}
function demos(dt){
  if(!demonstration)return;
  const t=demonstration.age+=dt;
  if(active===1){
    control.press=t<(demonstration.duration||.16);
    if(!control.press)resetInput();
    return;
  }
  if(active===2)control.wind=.94*Math.sin(t*3.66);
  if(active===3){
    const u=clamp(t/1.18);
    wipe(579+365*u,715-148*Math.sin(u*2.29));
  }
  if(t>(active===3?1.27:1.82))resetInput();
}
function startRain(point){
  control.rainPoint=point;
  control.press=true;
  if(gesture)gesture.mode='rain';
}
function startSnow(point){
  gesture.mode='snow';
  chapters[3].clearPreview();
  wipe(point.x,point.y);
}
function down(e){
  if(menu.open||gesture||!e.isPrimary||e.button!==0)return;
  if(e.currentTarget===waypoint){
    e.preventDefault();
    trail.stops.clear();
    interrupt();
    gesture={mode:'trail',id:e.pointerId,target:waypoint,age:0,x:e.clientX,y:e.clientY,from:raw};
    waypoint.setPointerCapture(e.pointerId);
    waypoint.classList.remove('cue');
    waypoint.classList.add('held');
    return;
  }
  if(travel?.stop){
    // Catch a tap anywhere in the scene without triggering rain or snow.
    interrupt();
    gesture={mode:'pause',target:e.currentTarget,id:e.pointerId,x:e.clientX,y:e.clientY,from:raw,age:0};
    e.currentTarget.setPointerCapture(e.pointerId);
    return;
  }
  if(travel&&!acceptsAction())interrupt();
  if(wheeling)interrupt();
  const button=e.currentTarget===action;
  if(button&&(simple||active!==1))return;
  resetInput();
  const point=position(e);
  const touch=e.pointerType==='touch';
  const interactive=acceptsAction()&&!simple;
  const onFabric=interactive&&!!chapters[active].hit?.(point.x,point.y);
  gesture={mode:touch?'pending':'direct',id:e.pointerId,target:e.currentTarget,
    x:e.clientX,y:e.clientY,lastX:e.clientX,age:0,onFabric,point,from:raw};
  e.currentTarget.setPointerCapture(e.pointerId);
  if(!interactive)return;
  if(active===1&&(!touch||button))startRain(button?null:point);
  if(active===3&&onFabric){
    if(touch)chapters[3].preview(point.x,point.y);
    else startSnow(point);
  }
}
function dragDistance(delta,span){
  const target=gesture.from+delta/span;
  raw=clamp(target,0,4);
  // Discard overshoot so the first pixel of a reversal always has effect.
  gesture.from+=raw-target;
}
function move(e){
  if(menu.open)return;
  cursorX=2*e.clientX/innerWidth-1;
  cursorY=2*e.clientY/innerHeight-1;
  if(!gesture&&active===3&&!simple&&e.pointerType!=='touch'){
    const {x,y}=position(e);
    const snow=chapters[3];
    const over=e.target===canvas&&acceptsAction()&&snow.hit(x,y);
    canvas.style.cursor=over?'crosshair':'default';
    if(over)snow.preview(x,y);
    else snow.clearPreview();
  }
  if(!gesture||gesture.id!==e.pointerId)return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  if(gesture.mode==='stop'||gesture.mode==='pause'){
    if(Math.hypot(dx,dy)<8)return;
    if(travel)dirty=true;
    travel=null;
    gesture.mode='trail';
    raw=gesture.from;
    waypoint.classList.add('held');
  }
  if(gesture.mode==='trail'){
    if(!gesture.axis&&Math.hypot(dx,dy)<3)return;
    // A path may begin steeply before flattening. Follow its dominant
    // direction when both components move up the ridge (or both retreat).
    if(!gesture.axis||dx*dy<0)gesture.axis=Math.abs(dx/innerWidth)>=Math.abs(dy/innerHeight)?'x':'y';
    if(gesture.axis==='x')dragDistance(dx,innerWidth*.375);
    else dragDistance(-dy,innerHeight*.38);
    return;
  }
  if(gesture.mode==='pending'&&Math.hypot(dx,dy)>9){
    const verticalRatio=active===3&&gesture.onFabric?1.9:1.15;
    if(Math.abs(dy)>Math.abs(dx)*verticalRatio){
      gesture.mode='scroll';
      if(travel){
        travel=null;
        gesture.from=progressToDistance(control.progress);
      }
      chapters[3]?.clearPreview?.();
    }else if(acceptsAction()&&!simple&&active===3){
      startSnow(gesture.point);
    }else if(!simple&&active===1&&gesture.onFabric){
      startRain(gesture.point);
    }else if(active===2)gesture.mode='direct';
  }
  if(gesture.mode==='scroll'){
    dragDistance(-dy,innerHeight*.46);
    return;
  }
  if(!acceptsAction())return;
  if(gesture.mode==='snow'||(!simple&&active===3&&gesture.mode==='direct')){
    const {x,y}=position(e);
    wipe(x,y);
  }else if(active===2&&gesture.mode==='direct'){
    // Rebase at every sample, even when the wind has saturated.
    const delta=e.clientX-gesture.lastX;
    control.wind=clamp(control.wind+delta/(innerWidth*.21),-1,1);
    gesture.lastX=e.clientX;
  }
}
function up(e){
  if(e.pointerId!==gesture?.id)return;
  if(gesture.mode==='stop'){
    const to=gesture.to;
    resetInput();
    navigate(to,true);
    return;
  }
  if(gesture.mode==='trail'){
    if(!gesture.axis)guidance.tap();
    resetInput();
    return;
  }
  const {mode,point,onFabric,age}=gesture;
  const rainPoint=control.rainPoint;
  resetInput();
  if(mode==='rain'&&age===0){
    startRain(rainPoint);
    demonstration={age:0};
  }
  if(mode==='pending'&&onFabric){
    if(active===1){
      startRain(point);
      demonstration={age:0};
    }else if(active===3){wipe(point.x,point.y);chapters[3].end();}
  }
}
// Remember the hit on pointerdown, before the camera moves the button.
// A swipe from a node can become a continuous drag instead of a click.
const stopLayer=trail.stops.layer;
stopLayer.addEventListener('pointerdown',e=>{
  const button=e.target.closest('.trail-stop');
  if(!button||button.disabled||menu.open||gesture||!e.isPrimary||e.button!==0)return;
  e.preventDefault();
  if(wheeling)interrupt();
  resetInput();
  trail.stops.clear();
  gesture={mode:'stop',id:e.pointerId,target:stopLayer,age:0,x:e.clientX,y:e.clientY,
    from:progressToDistance(control.progress),to:Number(button.dataset.position)};
  stopLayer.setPointerCapture(e.pointerId);
});
stopLayer.addEventListener('click',e=>{
  const button=e.target.closest('.trail-stop');
  if(!button||button.disabled||e.detail!==0||menu.open||gesture)return;
  trail.stops.clear();
  waypoint.focus({preventScroll:true});
  navigate(Number(button.dataset.position),true);
});
for(const target of [canvas,action,waypoint,stopLayer]){
  if(target!==stopLayer)target.addEventListener('pointerdown',down);
  target.addEventListener('pointercancel',resetInput);
  target.addEventListener('lostpointercapture',e=>{if(e.pointerId===gesture?.id)resetInput();});
}
window.addEventListener('pointermove',move);
window.addEventListener('pointerup',up);
window.addEventListener('blur',resetInput);
document.addEventListener('pointerleave',resetInput);
action.addEventListener('click',e=>{
  if(active!==1||simple){simulate();return;}
  // Assistive technology can send a click without any preceding pointer event.
  if(e.detail===0&&!control.press&&acceptsAction())demonstration={age:0,duration:1.76};
});
$('#brand').addEventListener('click',()=>navigate(0));
$('#restart').addEventListener('click',()=>navigate(0));
waypoint.addEventListener('click',e=>{
  if(e.detail===0)navigate(active===4?3:Math.floor(control.progress)+1);
});
waypoint.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  e.stopPropagation();
  interrupt();
  const step=e.key==='ArrowRight'?.05:-.05;
  raw=progressToDistance(clamp(Math.round((control.progress+step)*1000)/1000,0,4));
  if(chapters[Math.ceil(raw)])control.progress=distanceToProgress(raw);
});
setupGuide({
  navigate,
  current:()=>Math.max(0,active),
  localize:()=>{
    announced=-1;
    if(active>=0)changeLabel(active);
  },
  pause:interrupt,
  resume:()=>{dirty=true;}
});

window.addEventListener('wheel',e=>{
  if(menu.open||e.ctrlKey||!e.deltaY)return;
  e.preventDefault();
  if(gesture?.mode==='trail')return;
  if(travel||gesture||demonstration||wheeling&&e.deltaY*previousWheel<0)interrupt();
  previousWheel=e.deltaY;
  const pixels=e.deltaY*(e.deltaMode===1?24:e.deltaMode===2?innerHeight*.8:1);
  raw=clamp(raw+pixels/Math.max(440,innerHeight*.8),0,4);
  wheeling=true;
},{passive:false});
window.addEventListener('keydown',e=>{
  if(menu.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(['ArrowDown','PageDown','ArrowUp','PageUp','Home','End'].includes(e.key)){
    e.preventDefault();
    if(e.repeat)return;
    if(e.target.closest?.('button'))waypoint.focus({preventScroll:true});
    const p=travel?.to??control.progress;
    if(e.key==='Home'||e.key==='End')navigate(e.key==='Home'?0:4);
    else navigate(/Down/.test(e.key)?Math.floor(p)+1:Math.ceil(p)-1);
  }else if(active===2&&acceptsAction()&&['ArrowLeft','ArrowRight'].includes(e.key)){
    keyWind=e.key==='ArrowLeft'?-1:1;
  }else if((e.code==='Space'||e.key==='Enter')&&e.target===action&&active===1&&!simple){
    e.preventDefault();
    if(acceptsAction()&&!e.repeat)startRain(null);
  }else if(e.code==='Space'&&!e.target.closest?.('button')){
    e.preventDefault();
    if(e.repeat)return;
    if(!acceptsAction())return;
    if(active===1&&!simple)startRain(null);
    else simulate();
  }else if(e.key==='Escape')interrupt();
});
window.addEventListener('keyup',e=>{
  if((e.code==='Space'||e.key==='Enter')&&!gesture){
    if(e.target===action&&active===1)e.preventDefault();
    control.press=false;
    control.rainPoint=null;
  }
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')keyWind=null;
});
function resize(){
  resetInput();
  if(active>=0)changeLabel(active);
  climb.resize();
  dirty=true;
  trail.resize();
}
window.addEventListener('resize',resize);
motion.addEventListener('change',()=>control.reduced=motion.matches);
document.addEventListener('visibilitychange',()=>{
  lastFrame=null;
  if(document.hidden){
    resetInput();
    contextAudio?.suspend();
  }else if(enabled)contextAudio?.resume();
});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();resetInput();});
canvas.addEventListener('webglcontextrestored',resize);

function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden)return;
  const dt=lastFrame===null?0:clamp((now-lastFrame)*.001,0,.05);
  lastFrame=now;
  control.dt=dt;
  control.time+=dt;
  advance(dt);
  if(gesture){
    gesture.age+=dt;
    if(gesture.mode==='pending'&&gesture.age>.18&&gesture.onFabric){
      if(active===1)startRain(gesture.point);
      if(active===3)startSnow(gesture.point);
    }
  }
  control.px=damp(control.px,cursorX,6,dt);
  control.py=damp(control.py,cursorY,6,dt);
  control.scrub*=Math.exp(-dt*10);
  if((!gesture||gesture.mode==='trail'||gesture.mode==='scroll')&&!demonstration)control.wind=damp(control.wind,keyWind??.16,keyWind?13:4.5,dt);
  demos(dt);
  const p=control.progress;
  control.ascent=clamp(p*2);
  const speed=lastProgress<0||!dt?0:clamp(Math.abs(p-lastProgress)/dt*2.4);
  control.pace=damp(control.pace,speed,speed>control.pace?18:6,dt);
  climb.draw(control);
  const redraw=dirty||p!==lastProgress;
  displayRoute();
  const busy=redraw||travel||wheeling||gesture||demonstration||control.press||keyWind||menu.open||trail.stops.hovered;
  guidance.update(control,chapters[active],busy);
  lastProgress=p;
  if(sound)sound.update(audioState(),contextAudio.currentTime);
}
async function start(){
  if(simple)$('#notice').hidden=false;
  await climb.prepare(0);
  requestAnimationFrame(frame);
  await new Promise(resolve=>requestAnimationFrame(resolve));
  for(let i=1;i<=4;i++)await climb.prepare(i);
  document.documentElement.dataset.ready='true';
}
start().catch(error=>{
  console.error(error);
  $('#notice').textContent='Could not load local textures. Reload to retry.';
  $('#notice').hidden=false;
});

// The QA and recording scripts read the same state as the visible interface.
export function sample(){
  return {...audioState(),rain:chapters[1]?.status,flow:chapters[2]?.status,
    view:chapters[active]?.view,drawCalls:climb.renderer?.info.render.calls,
    triangles:climb.renderer?.info.render.triangles,mode:simple?'simple':'webgl2'};
}



