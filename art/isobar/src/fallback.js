// Static layered reading mode only when no WebGL2 context is available.

const groups=[
  [['home-bg',0,0,1672,941],['home-shell',624,-420,1048,1361],['home-cord',956,474,112,128]],
  [['rain-valley',0,0,1672,941],['rain-shell',0,0,1672,941]],
  [['wind-bg',0,0,1672,941],['wind-ledge',220,640,1452,711],['wind-body',830,110],['wind-hem',1156,348]],
  [['snow-bg',0,0,1672,941],['snow-crown',880,-510,792,510],['snow-shell',392,0,1280,941]],
  [['summit-fallback',0,0,1672,941]]
];
export function simpleMode(target,layout){
  const chapters=[];
  let shown=-1;
  target.hidden=false;
  function prepare(index){
    const {view,background}=layout(index);
    chapters[index]={view,layout:{view,background},route:index===2?view:background,time:0};
  }
  function draw({progress}){
    const i=Math.round(progress);
    if(shown===i)return;
    const {view,background}=layout(i);
    shown=i;
    const fragment=document.createDocumentFragment();
    groups[i].forEach(([name,x,y,w,h],k)=>{
      const frame=k?view:background;
      const img=new Image();
      img.src='assets/'+name+'.webp';
      img.alt='';
      img.onload=()=>{
        img.style.width=(w||img.naturalWidth)/frame.w*100+'%';
        img.style.height=(h||img.naturalHeight)/frame.h*100+'%';
      };
      img.style.position='absolute';
      img.style.left=(x-frame.x)/frame.w*100+'%';
      img.style.top=(y-frame.y)/frame.h*100+'%';
      fragment.append(img);
    });
    target.replaceChildren(fragment);
  }
  return {prepare,draw,chapters,resize(){shown=-1;chapters.forEach((_,i)=>prepare(i));}};
}
