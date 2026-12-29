// Fictional field conditions. The classes describe the weather, never a
// certified garment limit. GB/T 28591-2012 and GB/T 28592-2012, 24 h column.
const windLimits=[.3,1.6,3.4,5.5,8,10.8,13.9,17.2];
const details=[
  '',
  'A PU membrane and taped seams keep rain out.',
  'Adjustable cuffs and twin hem cords close off drafts.',
  'A shaped brim and high collar shed spindrift.'
];
export const fieldNotes=[
  ['Rain scenario · 36–78 mm in 24 h','模拟大雨至暴雨 · 24 小时降雨量 36–78 mm',
   'The figure describes rainfall. Water resistance at the shoulder and sewn seams still needs pressure testing.',
   '降雨量描述环境。肩部面料和接缝的耐水压仍需样衣测试。'],
  ['Crosswind scenario · up to force 8 at 19 m/s','模拟侧风 · 峰值 8 级，19 m/s',
   'The membrane limits air flow through the panels. Cuff and hem adjustments control gaps. A wind limit for the complete shell awaits testing.',
   '薄膜减少面料透风，袖口和下摆调节开口。整衣能承受的最高风级有待实测。'],
  ['Snowstorm scenario · 12 mm water equivalent in 24 h','模拟暴雪 · 24 小时降雪量折水 12 mm',
   'This is the water depth after the snow melts. The hood and collar are designed to keep drifting snow out. Snow ingress around the openings awaits testing.',
   '降雪量按雪融化后的水深计算。帽檐和高领用于减少飞雪进入，领口与袖口的防灌雪能力有待实测。']
];

export function conditions(element){
  const reading=element.querySelector('strong');
  const note=element.querySelector('span');
  let last='',lastNote='';
  return function(index,intensity,wind){
    element.hidden=index===0||index===4;
    if(element.hidden)return;
    let text;
    if(index===1){
      const rain=Math.round(36+42*intensity);
      const level=rain<50?'heavy rain':'rainstorm';
      text='Simulated '+level+'  ·  '+rain+' mm / 24 h';
    }else if(index===2){
      const speed=Math.round(190*Math.abs(wind)**.25)/10;
      const force=windLimits.filter(limit=>speed>=limit).length;
      const direction=speed===0?'':wind<0?' ←':' →';
      text='Simulated wind  ·  Force '+force+'  ·  '+speed.toFixed(1)+' m/s'+direction;
    }else{
      text='Simulated snowstorm · 12 mm SWE / 24 h';
    }
    if(text!==last){reading.textContent=text;last=text;}
    const description=details[index];
    if(description!==lastNote){note.textContent=description;lastNote=description;}
  };
}
