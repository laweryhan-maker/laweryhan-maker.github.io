import {clamp, mobile, ramp} from './climb.js';

// Each photograph is a local chart of the same trail. The join of each
// incoming / outgoing pair is a surveyed landmark in the 1672 x 941 art.
const charts=[
  ['M-5 846Q55 815 102 780',
   'M102 780C136 746 159 772 233 712Q299 660 337 675Q385 687 399 655Q429 616 463 604C507 599 493 592 530 574C560 569 565 592 638 573Q668 567 682 537Q700 531 720 527'],
  ['M37 694Q126 645 156 640Q184 638 216 620C288 596 267 600 302 567Q332 539 405 555Q460 568 477 580L518 605',
   'M518 605C562 598 588 586 633 574Q680 562 730 543C760 533 802 533 839 520S901 495 941 477Q965 467 1015 466Q1096 460 1150 465'],
  ['M-5 852C82 823 60 802 106 796Q136 795 187 775C235 767 190 804 264 776Q308 778 344 745C372 728 395 744 478 700C506 697 536 730 568 729Q590 745 622 725C657 711 663 730 727 703Q785 682 830 675',
   'M830 675Q886 661 918 677Q951 693 981 668C1010 641 1043 662 1078 623S1148 594 1180 563Q1252 511 1320 509'],
  ['M-6 814C46 796 65 809 112 770Q136 749 165 746C244 743 230 725 268 704Q299 691 320 686C344 681 345 656 379 642',
   'M379 642Q432 613 477 624C531 636 552 602 608 591S684 550 719 525Q744 504 784 494T870 452'],
  ['M-4 800Q100 752 232 682Q285 628 370 621C520 617 520 573 592 544Q660 511 706 505C760 500 763 472 836 442']
];
const elevations=[2840,3600,4200,5600,5680];
export function altitude(p){
  const i=Math.floor(p);
  const next=elevations[i+1]??elevations[i];
  const metres=Math.round(elevations[i]+(next-elevations[i])*(p-i));
  return metres.toLocaleString('en-US')+' M';
}
const mix=(a,b,t)=>a+(b-a)*t;
function svg(tag,attributes){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value);
  return el;
}

// Cache the arc lengths once on resize. Adjacent charts interpolate the
// same trail coordinates, including the material on both sides of the ring.
function samplePath(d){
  const path=svg('path',{d});
  const total=path.getTotalLength();
  const n=128;
  const points=Array.from({length:n+1},(_,i)=>path.getPointAtLength(i*total/n));
  return t=>{
    const k=clamp(Math.floor(t*n),0,n-1);
    const a=points[k], b=points[k+1];
    return [mix(a.x,b.x,t*n-k),mix(a.y,b.y,t*n-k)];
  };
}
function chart(index,portrait){
  let [approach,departure]=charts[index];
  if(portrait){
    if(index===0)departure=departure.split('C560')[0]+'Q540 572 548 574';
    if(index===3)departure='M379 642C421 626 414 606 466 588Q509 581 548 559Q588 532 623 516';
  }
  const enter=samplePath(approach);
  const leave=departure?samplePath(departure):null;
  const forward=[.65,.56,.53,.53,0][index];
  return {
    forward,
    project(part,p){
      const view=part.route;
      const home=index===0;
      const base=index===2?part.layout.view:part.layout.background;
      // The orange line runs along the rock in wide shots and on the
      // outer seam in close-up. Compress deep macro perspective for legibility.
      const scale=Math.min(1.48,base.w/view.w);
      const [x0,y0]=enter(1);
      const station=[(x0-base.x)/base.w,(y0-base.y)/base.h];
      // Portrait crops the valley and jacket independently. Rejoin the
      // rock to the actual taped seam and leave room for a full thumb drag.
      const cloth=part.layout.view;
      const rain=index===1&&part.joint;
      const anchorX=portrait?Math.min(station[0],.55):station[0];
      const originX=cloth.x+cloth.w*anchorX;
      if(rain&&portrait){
        station[0]=anchorX;
        station[1]=(part.joint(originX)-cloth.y)/cloth.h;
      }
      const local=s=>{
        const d=s-index;
        const [x,y]=d<=0||!leave?enter(1+d/(home?.16:1)):leave(d/forward);
        if(rain&&d>0){
          // Run a few yarns below the reflective edge for steady contrast.
          const span=portrait?cloth.w*.41:632;
          const dx=(x-x0)*span/632;
          const seamX=originX+dx;
          const smooth=(part.joint(seamX-19)+2*part.joint(seamX)+part.joint(seamX+19))*.25;
          const seamY=mix(part.joint(seamX),smooth,ramp(0,30,dx));
          const startY=cloth.y+station[1]*cloth.h;
          const offset=mix(startY-part.joint(originX),12,ramp(0,128,dx));
          const dy=seamY-startY+offset;
          return [dx*scale/cloth.w,dy*scale/cloth.h];
        }
        if(rain&&portrait){
          const dx=(x/x0-1)*station[0];
          const surface=part.joint(originX+cloth.w*dx)-part.joint(originX);
          const clearance=28*ramp(0,.16,-d);
          const dy=Math.min((y-y0)/base.h,(surface-clearance)/cloth.h);
          return [dx*scale,dy*scale];
        }
        return [(x-x0)*scale/base.w,(y-y0)*scale/base.h];
      };
      const center=local(p);
      return {local,center,station};
    }
  };
}

// The same two paths carry the colour and a fine lower edge, so the
// reflection never separates from the white ring on a reverse camera move.
function thread(){
  const defs=svg('defs',{});
  const paint=svg('linearGradient',{id:'thread',gradientUnits:'userSpaceOnUse'});
  const shade=svg('linearGradient',{id:'thread-depth',gradientUnits:'userSpaceOnUse'});
  const orange=svg('stop',{offset:0,'stop-color':'#ff5105'});
  const ivory=svg('stop',{offset:1,'stop-color':'#fff3db'});
  const relief=svg('stop',{offset:1,'stop-color':'#40160b'});
  paint.append(orange,ivory);
  shade.append(svg('stop',{offset:0,'stop-opacity':0}),relief);
  defs.append(paint,shade);
  const lit=svg('g',{fill:'none',stroke:'url(#thread)'});
  const shadow=svg('g',{fill:'none',stroke:'url(#thread-depth)',transform:'translate(0 .6)'});
  const future=svg('path',{id:'trail-ahead'});
  const past=svg('path',{id:'trail-behind'});
  lit.append(future,past);
  shadow.append(svg('use',{href:'#trail-ahead'}),svg('use',{href:'#trail-behind'}));

  let weight;
  function size(width){
    weight=width;
    shadow.setAttribute('stroke-width',width+1.4);
  }
  function tint(start,span,amount){
    for(const gradient of [paint,shade]){
      gradient.setAttribute('x1',start);
      gradient.setAttribute('x2',start+span);
    }
    const color='rgb(255,'+Math.round(mix(81,243,amount))+','+Math.round(mix(5,219,amount))+')';
    ivory.setAttribute('stop-color',color);
    relief.setAttribute('stop-opacity',.56*amount);
    future.setAttribute('opacity',.73+.16*amount);
    lit.setAttribute('stroke-width',weight+amount*.26);
  }
  return {defs,lit,shadow,future,past,size,tint};
}

// The landmarks sit on the camera rail, away from the overlap of the
// two weather scenes. Their positions never depend on the viewport.
const landings=[
  0, .14, .31, .69,
  1, 1.18, 1.33, 1.67, // Taped seam, refraction in the bead, open pass
  2, 2.14, 2.30, 2.68,
  3, 3.14, 3.31, 3.70, 4
];

function createStops(){
  const layer=document.querySelector('#stops');
  const caption=document.querySelector('#stop-altitude');
  let hover=null;
  let lit=null;
  function clear(){
    hover?.dot.classList.remove('pointed');
    hover=null;
    caption.hidden=true;
  }
  function locate(stop){
    caption.style.left=clamp(stop.x,49,innerWidth-49)+'px';
    caption.style.top=stop.y+'px';
  }
  function show(stop){
    if(stop.button.disabled||stop.button.hidden)return;
    clear();
    hover=stop;
    stop.dot.classList.add('pointed');
    caption.textContent=stop.height;
    caption.hidden=false;
    locate(stop);
  }
  const marks=landings.map(position=>{
    const dot=svg('circle',{'data-position':position,class:'trail-dot',fill:'url(#thread)'});
    const button=document.createElement('button');
    button.className='trail-stop';
    button.dataset.position=position;
    button.type='button';
    button.hidden=true;
    const height=altitude(position);
    button.setAttribute('aria-label',height);
    const mark={position,height,dot,button};
    button.addEventListener('pointerenter',e=>{
      if(!e.buttons&&e.pointerType==='mouse')show(mark);
    });
    button.addEventListener('focus',()=>{
      if(button.matches(':focus-visible'))show(mark);
    });
    function leave(){if(hover===mark)clear();}
    button.addEventListener('pointerleave',leave);
    button.addEventListener('blur',leave);
    layer.append(button);
    return mark;
  });
  function illuminate(pt,range){
    const near=pt&&marks.find(m=>m.visible&&Math.hypot(m.x-pt.x,m.y-pt.y)<range);
    if(lit===near)return;
    lit?.dot.classList.remove('lit');
    lit=near;
    lit?.dot.classList.add('lit');
  }
  function render(p,target,from,to,point,ringX,ringY){
    const used=[];
    // In a tight crop, prefer the next stop to a more distant landmark.
    const nearest=marks.slice().sort((a,b)=>Math.abs(a.position-p)-Math.abs(b.position-p));
    for(const marker of nearest){
      const {position:s,dot,button}=marker;
      const chosen=s===target;
      const inPath=s>=from&&s<=to;
      let opacity=0;
      let selectable=false;
      if(inPath){
        const [x,y]=point(s);
        marker.x=x;
        marker.y=y;
        const distance=Math.hypot(x-ringX,y-ringY);
        const inFrame=x>10&&x<innerWidth-10&&y>32&&y<innerHeight-Math.max(55,innerHeight*.09);
        const free=used.every(other=>Math.hypot(x-other.x,y-other.y)>=34);
        if(inFrame&&(free||chosen)&&distance>15){
          const entering=s===4?ramp(3.47,3.60,p):ramp(0,.062,to-s);
          const edge=chosen?1:ramp(0,.06,s-from)*entering;
          opacity=edge*ramp(15,34,distance)*(s<p?.78:1);
          selectable=opacity>.15&&distance>26;
          if(selectable)used.push(marker);
        }
        dot.setAttribute('cx',x);
        dot.setAttribute('cy',y);
        button.style.left=x+'px';
        button.style.top=y+'px';
      }
      button.classList.toggle('target',chosen);
      dot.classList.toggle('target',chosen);
      button.hidden=!inPath;
      button.disabled=!selectable;
      button.setAttribute('aria-hidden',!selectable);
      button.style.opacity=opacity;
      dot.setAttribute('opacity',opacity);
      marker.visible=selectable;
      if(hover===marker){
        if(selectable&&!chosen)locate(marker);
        else clear();
      }
    }
  }
  return {layer,marks,clear,illuminate,render,get hovered(){return !!hover;}};
}

export function createTrail(route,handle,tag){
  const ink=thread();
  const {future,past}=ink;
  const stops=createStops();
  const pin=svg('circle',{id:'pin',fill:'#ff5105',stroke:'white'});
  route.replaceChildren(ink.defs,ink.shadow,ink.lit,...stops.marks.map(mark=>mark.dot),pin);
  let profiles,width,height,portrait;
  function resize(){
    width=innerWidth;
    height=innerHeight;
    portrait=mobile();
    profiles=charts.map((_,i)=>chart(i,portrait));
    route.setAttribute('viewBox','0 0 '+width+' '+height);
    route.setAttribute('stroke-linecap','round');
    route.setAttribute('stroke-linejoin','round');
    const stroke=portrait?1.68:clamp(width*.00154,1.4,3.6);
    ink.size(stroke);
    pin.setAttribute('stroke-width',Math.max(2.2,stroke*1.22));
    pin.setAttribute('r',Math.max(7,stroke*3.65));
    for(const {dot} of stops.marks)dot.setAttribute('r',Math.max(4.75,stroke*2.44));
  }
  resize();
  function render(p,chapters,target){
    const i=Math.floor(p), t=p-i;
    const a=profiles[i].project(chapters[i],p);
    const b=t?profiles[i+1].project(chapters[i+1],p):a;
    const blend=ramp(.21,.84,t);
    // Screen-space dolly targets prevent the next chart's off-screen
    // approach from dragging the ring backwards during a long lens pull.
    const entry=a.station, exit=b.station;
    const crestX=portrait?[.64,.55,.39,.31]:[.404,.52,.578,.365];
    const crestY=portrait?[.61,.515,.55,.58]:[.565,.424,.535,.56];
    const through=[.50,.465,.365,.67,.5][i];
    const move=ramp(0,through,t);
    const settle=i===3?ramp(.68,1,t)**1.6:ramp(through,1,t);
    const x=mix(mix(entry[0],crestX[i]??exit[0],move),exit[0],settle);
    let y=mix(mix(entry[1],crestY[i]??exit[1],move),exit[1],settle);
    if(i===1&&chapters[1].joint){
      const {view,joint}=chapters[1];
      const seam=(joint(view.x+x*view.w)+9-view.y)/view.h;
      y=mix(y,seam,ramp(0,.12,t)*(1-ramp(.18,.32,t)));
    }
    const sx=clamp(x,.058,.92)*width;
    // The first return point sits above the bottom-left action in landscape.
    const lift=clamp(80-height*.14,0,40)*(1-ramp(.16,.40,p));
    const sy=clamp(y,.32,.865)*height-lift;
    const offset=s=>{
      const first=a.local(s), second=b.local(s);
      const dx=mix(first[0]-a.center[0],second[0]-b.center[0],blend);
      const dy=mix(first[1]-a.center[1],second[1]-b.center[1],blend);
      return [width*dx,height*dy];
    };
    // Compress the local arc on a narrow crop, leaving a full tap radius
    // on both sides. Distant nodes follow the same curve out of frame.
    const back=offset(Math.max(0,p-.415));
    const ahead=offset(Math.min(4,p+.415));
    const backScale=Math.min(1,Math.max(1,sx-22)/Math.max(1,-back[0]));
    const frontScale=Math.min(1,Math.max(1,width-sx-22)/Math.max(1,ahead[0]));
    const point=s=>{
      const [dx,dy]=offset(s);
      const scale=s<p?backScale:frontScale;
      const u=sx+dx*scale;
      const descent=s<p?(1-backScale)*(p-s)*Math.min(230,height*.27):0;
      const v=sy+dy*scale+descent;
      if(i!==3||s<=p)return [u,v];
      // The last visible piece ends on the crest even while the view
      // pulls out. Keep the intervening slope as the remaining arc shrinks.
      const factor=(s-p)/(4-p);
      const join=ramp(.30,.68,t);
      return [mix(u,mix(sx,exit[0]*width,factor),join),
        mix(v,mix(sy,exit[1]*height,factor),join)];
    };
    const from=Math.max(-.16,p-1);
    const length=i===3?profiles[i].forward:mix(profiles[i].forward,profiles[i+1]?.forward??0,blend);
    const to=Math.min(4,p+length);
    function line(node,start,end){
      let d='';
      for(let k=0;k<=96;k++){
        const [u,v]=point(mix(start,end,k/96));
        d+=(k?'L':'M')+u.toFixed(2)+' '+v.toFixed(2);
      }
      node.setAttribute('d',d);
    }
    // Blend to ivory only where the path runs onto the garment. In the
    // snow close-up the coat is on a separate plane from the distant peak.
    const rain=ramp(.45,.83,p)*(1-ramp(1.29,1.57,p));
    const snow=ramp(2.5,2.84,p)*(1-ramp(3.12,3.44,p));
    let start=width;
    const fade=clamp(width*.032,22,64);
    if(rain>0)start=point(1)[0]-fade*.21;
    if(snow>0){
      const view=chapters[3].view;
      const edge=portrait?880:750;
      start=(edge-view.x)/view.w*width-fade*.5;
    }
    ink.tint(start,fade,rain+snow);
    line(past,from,p);
    line(future,p,to);
    stops.render(p,target,from,to,point,sx,sy);
    pin.setAttribute('cx',sx);
    pin.setAttribute('cy',sy);
    handle.style.left=sx+'px';
    handle.style.top=sy+'px';
    handle.style.setProperty('--offset',Math.min(0,width-sx-260)+'px');
    const baseOffset=1-ramp(0,.10,p);
    const peakOffset=ramp(3.78,4,p);
    const side=baseOffset+peakOffset;
    const summitShift=portrait?20*ramp(3.46,3.65,p)*(1-ramp(3.88,3.97,p)):0;
    tag.style.left=(sx+Math.max(19,width*.016)*side-summitShift)+'px';
    tag.style.top=(sy-22*(1-side)-peakOffset*5)+'px';
    tag.style.transform='translate('+(-50*(1-side))+'%,'+(-100+50*baseOffset)+'%)';
    tag.textContent=altitude(p);
    return {x:sx/width,y:sy/height};
  }
  return {resize,render,future,past,pin,stops};
}



// A local reflection runs on a short arc of the actual projected route.
// The head also supplies the contact position for the three weather scenes.
export function trailLight({future,past,pin,stops}){
  const light=svg('g',{id:'trail-glint',opacity:0,'pointer-events':'none'});
  const sheen=svg('radialGradient',{id:'sheen'});
  sheen.append(svg('stop',{offset:0,'stop-color':'#fff'}),
    svg('stop',{offset:.36,'stop-color':'#fff2c8','stop-opacity':.72}),
    svg('stop',{offset:1,'stop-color':'#ffcf86','stop-opacity':0}));
  const glow=svg('ellipse',{rx:18,ry:10,fill:'url(#sheen)',opacity:.77});
  const streak=svg('ellipse',{rx:29,ry:2.95,fill:'url(#sheen)'});
  const glint=svg('ellipse',{rx:4,ry:1.65,fill:'#fff'});
  light.append(sheen,glow,streak,glint);
  pin.before(light);
  let visible=false;
  let start=0,reach=0;
  return function sweep(phase,chapter,arrived){
    if(phase<=0||phase>=1){
      if(visible){
        light.setAttribute('opacity',0);
        stops.illuminate(null);
      }
      visible=false;
      return;
    }
    const line=arrived?past:future;
    if(!visible){
      const length=line.getTotalLength();
      start=arrived?Math.max(0,length-Math.min(innerWidth*.15,130)):12;
      reach=arrived?length:Math.min(length*.9,clamp(innerWidth*.32,175,546));
      visible=true;
    }
    const power=ramp(0,.15,phase)*(1-ramp(.76,1,phase));
    const distance=mix(start,reach,.58*phase+.42*ramp(0,1,phase));
    const pt=line.getPointAtLength(distance);
    const tangent=line.getPointAtLength(distance+5);
    const angle=Math.atan2(tangent.y-pt.y,tangent.x-pt.x)*180/Math.PI;
    const scale=clamp(innerWidth/1460,.76,1.45);
    light.setAttribute('transform','translate('+pt.x+' '+pt.y+') rotate('+angle+') scale('+scale+')');
    light.setAttribute('opacity',power);
    stops.illuminate(pt,23*scale);
    if(chapter.guideContact){
      const {x,y,w,h}=chapter.view;
      chapter.guideContact(x+pt.x*w/innerWidth,y+pt.y*h/innerHeight,power);
    }
  };
}



