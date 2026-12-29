import {mark} from './type.js';
import {altitude,trailLight} from './trail.js';
import {clamp,ramp} from './climb.js';
export const $=selector=>document.querySelector(selector);
export const chinese=()=>document.documentElement.lang==='zh-CN';
const names=['ISOBAR','Rain','Wind','Snow','Summit'];
const hints=['','Hold to intensify','Drag to shift wind','Drag to clear snow'];
const features=['','70D shoulder fabric','28 cm pit zips','Two-way hood'];
const commands=['← → to climb · Space for demo','Hold Space for rain','Use ← and → to steer the wind','Space to clear the shoulder','Drag back to descend'];

export function announce(index,simple){
  if(index===0&&chinese()){
    $('#summary').textContent='ISOBAR，海拔 2,840 米。左右键沿线移动，空格示范。上下键切换场景。';
    return;
  }
  const description=simple?'Simplified view':commands[index];
  $('#summary').textContent=names[index]+', '+altitude(index).slice(0,-2)+' metres. '+description+'. Use up and down to navigate.';
}

export function label(index,simple){
  const zh=chinese()&&index===0;
  const summit=index===4;
  const field=index>0&&!summit;
  $('#site').lang=zh?'zh-CN':'en';
  $('#site').dataset.index=index;
  $('#menu span').textContent=zh?'产品手册':'Product guide';
  $('#menu').setAttribute('aria-label',zh?'打开 S–01 产品手册与导航':'Open S–01 product guide and menu');
  $('#brand').setAttribute('aria-label',zh?'ISOBAR 返回首页':'ISOBAR — Return home');
  $('#title').innerHTML=mark(summit?0:index)+'<span class="sr">'+names[index]+'</span>';
  $('#brand').innerHTML=mark(0);
  $('#shell').hidden=index!==0;
  $('#shell').textContent='S–01  /  ALPINE SHELL';
  $('#metadata').hidden=summit;
  $('#metadata').style.display=summit?'none':'';
  $('#shell').nextElementSibling.textContent=field?'FIELD TEST   0'+index+'/03':'';
  $('#metadata').lastElementChild.textContent=field?altitude(index):'';
  $('#finish').hidden=!summit;
  $('#action').hidden=summit;
  $('#action').style.display=summit?'none':'';
  if(!summit){
    const icon=['<path d="M2 27L25 4M10 4H25V19"/>','<circle cx="15" cy="15" r="12.5"/>',
      '<path d="M8 8L1 15L8 22M1 15H41M34 8L41 15L34 22"/>'][Math.min(2,index)];
    const climbHint=matchMedia('(pointer: coarse)').matches?'Tap or drag to climb':'Click or drag to climb';
    const hint=simple?(zh?'继续攀登':'Continue climb'):index?hints[index]:(zh?'点选或拖动攀登':climbHint);
    $('#action').innerHTML=`<svg aria-hidden="true" viewBox="0 0 ${[28,30,42,42][index]} 31" fill="none" stroke="currentColor" stroke-width="${index>1?2:2.75}">${icon}</svg>${hint}`;
    $('#key-help').textContent=zh?'左右键沿线移动 · 上下键切换场景':(simple?'Space to continue':commands[index])+'  ·  ↑ ↓ to navigate';
  }
  $('#feature').hidden=!field;
  $('#feature').textContent=features[index]||'';
  $('#stops').setAttribute('aria-label',zh?'选择路线停靠点':'Choose a route stop');
  const handle=$('#waypoint');
  const target=summit?'Drag back to descend':('Next stop, '+names[index+1]+' at '+altitude(index+1));
  handle.setAttribute('aria-label',zh?'点选节点或沿路线拖动，左右键调整进度，下一站 Rain，海拔 3,600 米':
    'Drag the ring or use left and right arrows. '+target);
  handle.dataset.hint=summit?'Drag back to descend':'';
  document.querySelectorAll('nav button').forEach((el,i)=>el.setAttribute('aria-current',i===index));
}

// Time is measured by the page's animation clock, so a background tab,
// suspended frame or offline recording cannot advance a cue on its own.
export function trailGuidance(trail){
  const handle=$('#waypoint');
  const sign=$('#trail-sign');
  sign.hidden=true;
  const sweep=trailLight(trail);
  let idle=0,hovered=false,focused=false;
  let remaining=0;
  let previousOpacity=0;
  let arrival=null;
  handle.addEventListener('pointerenter',event=>{
    if(event.pointerType==='mouse'&&!event.buttons)hovered=true;
  });
  handle.addEventListener('pointerleave',()=>{hovered=false;});
  handle.addEventListener('focus',()=>{focused=handle.matches(':focus-visible');});
  handle.addEventListener('blur',()=>{focused=false;});
  function tap(){remaining=2.45;}

  // Measure only when the label is about to appear. The local slope and the
  // length of the translated station name both vary with the camera crop.
  function place(p){
    const next=Math.min(4,Math.floor(p+.06)+1);
    const zh=p<.5&&chinese();
    sign.firstElementChild.textContent=zh?'沿线拖动攀登':'CONTINUE ASCENT';
    sign.lastElementChild.textContent=names[next].toUpperCase()+'  '+altitude(next);
    const width=sign.offsetWidth;
    const x=Number(trail.pin.getAttribute('cx'));
    const y=Number(trail.pin.getAttribute('cy'));
    const align=[.68,.29,.56,.77,.5][Math.round(p)];
    const left=clamp(x-width*align,12,innerWidth-width-12);
    let bottom=y-(Math.abs(p-Math.round(p))>.16?54:32);
    for(const path of [trail.past,trail.future]){
      const length=path.getTotalLength();
      for(let k=0;k<=128;k++){
        const pt=path.getPointAtLength(length*k/128);
        if(pt.x>left-10&&pt.x<left+width+10)bottom=Math.min(bottom,pt.y-16);
      }
    }
    sign.style.left=left+'px';
    sign.style.top=Math.max(sign.offsetHeight+8,bottom)+'px';
  }
  function update(control,part,busy){
    const {progress,dt,reduced}=control;
    const atPeak=progress===4;
    if(!atPeak)arrival=null;
    else if(arrival===null)arrival=0;
    else if(!busy)arrival+=dt;
    else if(arrival>0)arrival=2;
    if(busy||atPeak){
      idle=0;
      remaining=0;
      hovered=focused=false;
    }else{
      idle+=dt;
      remaining=Math.max(0,remaining-dt);
    }
    const prompt=hovered||focused||remaining>0;
    const scheduled=ramp(6.15,6.55,idle)*(1-ramp(9.05,9.45,idle));
    let opacity=prompt?1:scheduled;
    if(!busy&&!atPeak&&!reduced){
      opacity=clamp(opacity,previousOpacity-4*dt,previousOpacity+7*dt);
    }
    if(opacity!==previousOpacity){
      sign.hidden=!opacity;
      if(!previousOpacity)place(progress);
      sign.style.opacity=opacity;
      handle.classList.toggle('cue',opacity>.25);
      previousOpacity=opacity;
    }
    let phase=0;
    if(!reduced&&!busy){
      if(atPeak)phase=(arrival-.20)/.78;
      else if(idle>=2&&progress<3.72)phase=((idle-2)%5)/1.55;
    }
    sweep(phase,part,atPeak);
  }
  return {update,tap};
}

