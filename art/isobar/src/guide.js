import {fieldNotes} from './conditions.js';
import {swatches} from './swatches.js';
import {mark} from './type.js';
import {$} from './ui.js';

// Product design brief. Dimensions are pattern targets, not measurements of a sample.
// Display lettering stays aligned to the original art in either language.
const sizes={
  XS:[108,75,87], S:[114,77,89], M:[120,79,91], L:[126,81,93], XL:[132,83,95]
};
const layers=[
  {
    name:['Nylon face','尼龙面布'],
    text:['A water-repellent finish helps rain form beads and roll off the face. Denier (D) is the weight in grams of 9,000 metres of yarn. The higher the number, the heavier the yarn.',
      '表面防泼水整理让雨水聚成水珠滚落。D 表示纱线的线密度，数值越大，同样长度的纱线越重。']
  },
  {
    name:['PU membrane','聚氨酯薄膜'],
    text:['The polyurethane membrane is the continuous barrier to liquid water. Tape on the inside closes the needle holes along each seam.',
      '聚氨酯薄膜位于面布与衬里之间，负责阻隔液态水。接缝内侧的压胶带封住缝纫时留下的针孔。']
  },
  {
    name:['Tricot backer','经编衬里'],
    text:['A fine knit is bonded directly to the membrane. It takes the friction from a moving midlayer and lets a fleece sleeve slide through the shell.',
      '细密的经编衬里直接贴合薄膜，承受中层衣物活动时的摩擦，让抓绒袖子更容易穿过外壳。']
  }
];
const pages=[
  {
    title:['Face fabric & seams','面料与接缝'],
    heading:['Under a pack strap','肩带下的面料'],
    text:[
      'The pack rubs hardest at the shoulder. S–01 pairs a 70D nylon weave there and on the forearms with lighter 40D ripstop through the torso. This keeps bulk down where the shell folds under a harness.',
      '肩带反复摩擦肩头，前臂经常蹭到岩面。S–01 在这两处选用 70D 尼龙，躯干改用更轻的 40D 防撕裂尼龙，减少衣摆压在安全带下的堆叠。'
    ],
    rows:[
      [['Face','外层'],['Nylon with a water-repellent finish','尼龙 · 表面防泼水整理']],
      [['Membrane','中层'],['Polyurethane (PU)','聚氨酯薄膜（PU）']],
      [['Backer','里层'],['Knit tricot','经编针织衬里']],
      [['Seams','接缝'],['Fully taped on the inside','内侧全缝压胶']]
    ],
    note:[
      'Water beads on the treated face. The membrane and seam tape form the barrier below it. Water pressure and vapour transfer ratings await sample testing.',
      '水珠滚落展示的是表面防泼水整理。内侧薄膜和压胶负责阻水。静水压和透湿率需在样衣测试后确认。'
    ]
  },
  {
    title:['Venting & movement','通风与活动空间'],
    heading:['Climb with the front zipped','迎风上坡时怎样散热'],
    text:[
      'On a steep approach, open the underarm vents from below to shed heat while the front stays closed against the wind. A shaped elbow and a gusset under each arm give the sleeve room to reach above a harness.',
      '逆风爬升时，可从下端拉开腋下通风拉链散热，前襟仍保持闭合。立体肘部与腋下插片给抬臂留出余量，减少衣摆被安全带向上牵动。'
    ],
    rows:[
      [['Pit zips','腋下通风'],['2 × 28 cm · two-way','两侧各 28 cm · 双向拉链']],
      [['Pockets','储物'],['2 high front pockets','2 个高位前袋']],
      [['Hem','下摆'],['Dual drawcords · longer back','两侧抽绳 · 后摆加长']],
      [['Cuffs','袖口'],['Adjustable over gloves','可调节，覆盖手套口']]
    ],
    note:[
      'With your pack fastened, check that you can reach both pockets above the hip belt. A high step should leave the back hem in place.',
      '试穿时扣紧背包腰带，确认双手能从腰带上方进出口袋。做一次高抬腿，检查后摆是否仍覆盖腰部。'
    ]
  },
  {
    title:['Hood & collar','风帽与领口'],
    heading:['A clear view on the traverse','横切时的侧向视野'],
    text:[
      'A rear drawcord takes up volume around a climbing helmet. The paired front cords set the opening around goggles. Turn your head to look across the slope and check that the brim follows.',
      '后脑抽绳调节帽围，给攀登头盔留出空间。前部双抽绳收紧雪镜四周的开口。试戴时向两侧转头，确认帽檐随头转动，侧向视野清晰。'
    ],
    rows:[
      [['Adjustment','风帽调节'],['2 axes · volume and opening','双向 · 帽围和面部开口']],
      [['Peak','帽檐'],['Laminated, shaped brim','定型贴合帽檐']],
      [['Chin','下巴'],['High collar with zip guard','高领与拉链护片']],
      [['Insulation','保温层'],['Uninsulated shell','硬壳，无保温填充']]
    ],
    note:[
      'For a cold belay, allow room for insulation beneath the shell. Check the collar with your own helmet and goggles before choosing a size.',
      '冷天在保护站停留时，需要给保温中层留出空间。选码前，带上自己的头盔和雪镜试戴，检查领口与面罩的贴合。'
    ]
  },
  {
    title:['Fit & measurements','版型与尺码'],
    heading:['Room for a midlayer','给中层留出空间'],
    text:[
      'A regular alpine cut with room for a fleece. Compare these target garment dimensions with a zipped shell that fits over your usual layers.',
      '常规登山版型，预留抓绒中层空间。下表为成衣设计尺寸，可与自己穿着合适的冲锋衣拉好拉链后对照。'
    ],
    note:[
      'Double the flat width just below the armholes for chest circumference. Measure back length from the collar seam to the hem, and sleeve length from the centre back neck over the shoulder to the cuff.',
      '胸围按腋下平铺宽度的两倍计算。后中长从后领接缝量至下摆，袖长从后领中点经肩头量至袖口。'
    ]
  }
];
const intro=[
  'A three-layer alpine shell for long approaches with a loaded pack. The uninsulated cut leaves room for a fleece underneath.',
  '为负重攀登设计的三层硬壳。肩部加强，版型可容纳抓绒中层。保暖由内搭提供。'
];

export function setupGuide({navigate,current,pause,resume,localize}){
  const fabric=swatches();
  const dialog=$('#chapters');
  const content=$('#guide-content');
  const buttons=Array.from(dialog.querySelectorAll('nav button'));
  const language=Array.from(dialog.querySelectorAll('[data-lang]'));
  let opener,languageIndex=0,section=0,size='M';
  const tr=pair=>pair[languageIndex];
  try{ languageIndex=Number(sessionStorage.getItem('isobar.language')==='zh-CN'); }catch{}
  function applyLanguage(){
    document.documentElement.lang=language[languageIndex].lang;
    $('#close').setAttribute('aria-label',tr(['Close menu','关闭产品手册']));
    $('#guide-brand').setAttribute('aria-label',tr(['ISOBAR — Return home','ISOBAR 返回首页']));
    localize();
  }
  applyLanguage();
  const metric=(label,value)=>`<div><dt>${tr(label)}</dt><dd>${value}</dd></div>`;
  const row=([label,value])=>`<div><dt>${tr(label)}</dt><dd>${tr(value)}</dd></div>`;
  const fitRows=()=>[['Chest circumference','成衣胸围'],['Centre back','后中长'],['Sleeve from neck','连肩袖长']]
    .map((name,i)=>row([name,[sizes[size][i]+' cm',sizes[size][i]+' cm']])).join('');
  const selector=()=>`<div class="grade" role="group" aria-label="${tr(['Garment size','成衣尺码'])}">
      ${Object.keys(sizes).map(s=>`<button data-size="${s}" aria-pressed="${s===size}">${s}</button>`).join('')}
    </div>`;

  function layerView(){
    return `<div class="assembly">
      <div id="weave" aria-hidden="true"></div>
      <div role="group" aria-label="${tr(['Explore the three layers','查看三层面料结构'])}">
        ${layers.map((l,i)=>`<button aria-pressed="${i===0}" data-layer="${i}">${tr(l.name)}</button>`).join('')}
      </div>
    </div>
    <p id="layer-copy" aria-live="polite">${tr(layers[0].text)}</p>`;
  }
  function showSection(focus=false){
    fabric.detach();
    const page=pages[section];
    const field=fieldNotes[section];
    const tabs=content.querySelectorAll('button[data-topic]');
    tabs.forEach((tab,i)=>{
      tab.tabIndex=i===section?0:-1;
      tab.setAttribute('aria-selected',i===section);
    });
    const detail=$('#guide-detail');
    detail.setAttribute('aria-labelledby','topic-'+section);
    detail.innerHTML=`
      <h3>${tr(page.heading)}</h3>
      <p>${tr(page.text)}</p>
      ${section===0?layerView():''}
      ${page.rows?'':selector()}
      <dl class="detail-rows" aria-live="polite">${page.rows?page.rows.map(row).join(''):fitRows()}</dl>
      <p class="field-note">${tr(page.note)}</p>
      ${field?`<div class="prototype-conditions"><strong>${field[languageIndex]}</strong><p>${field[languageIndex+2]}</p></div>`:''}`;
    $('#sample-photo').dataset.photo=section;
    if(section===0)fabric.attach($('#weave'));
    if(focus)tabs[section].focus({preventScroll:true});
  }
  function render(){
    content.lang=language[languageIndex].lang;
    language.forEach((button,index)=>button.setAttribute('aria-pressed',index===languageIndex));
    const tabNames=[['Fabric','面料'],['Venting','通风'],['Hood','风帽'],['Sizing','尺码']];
    content.innerHTML=`
      <div id="sample-photo">
        <h2 id="product-title">S–01 Alpine Shell</h2>
        <span>${tr(['Ember orange','余烬橙'])}</span>
      </div>
      <div class="guide-body">
        <p class="guide-intro">${tr(intro)}</p>
        <div class="target-caption">${tr(['Design targets  /  Size M','原型设计目标  /  M 码'])}</div>
        <dl class="metrics">
          ${metric(['Shell weight','整衣重量'],'445 g')}
          ${metric(['Body / shoulder','躯干 / 肩部'],'40D / 70D')}
          ${metric(['Back length','后中长'],'79 cm')}
        </dl>
        <div class="topics" role="tablist" aria-label="${tr(['Shell details','产品细节'])}">
          ${tabNames.map((name,i)=>`<button id="topic-${i}" data-topic="${i}" role="tab" aria-controls="guide-detail" aria-label="${tr(pages[i].title)}">${tr(name)}</button>`).join('')}
        </div>
        <section id="guide-detail" role="tabpanel" tabindex="0"></section>
      </div>`;
    showSection();
    dialog.querySelector('nav span').textContent=tr(['Field tests','场景']);
    const navTitles=[['Home','首页'],['Rain','雨'],['Wind','风'],['Snow','雪'],['Summit','山顶']];
    buttons.forEach((button,i)=>button.textContent=tr(navTitles[i]));
  }

  function open(e){
    opener=e.currentTarget;
    pause();
    section=current()===4?0:Math.max(current()-1,0);
    render();
    buttons.forEach((button,i)=>button.setAttribute('aria-current',i===current()));
    dialog.showModal();
    $('#menu').setAttribute('aria-expanded','true');
    $('#close').focus({preventScroll:true});
    content.scrollTop=0;
  }
  function visit(index){
    dialog.close();
    navigate(index);
  }
  $('#guide-brand').innerHTML=mark(0);
  $('#guide-brand').addEventListener('click',()=>visit(0));
  $('#menu').addEventListener('click',open);
  $('#feature').addEventListener('click',open);
  $('#shell').addEventListener('click',open);
  $('#explore').addEventListener('click',open);
  $('#close').addEventListener('click',()=>dialog.close());
  buttons.forEach((b,i)=>b.addEventListener('click',()=>visit(i)));
  dialog.addEventListener('click',e=>{
    if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close();
  });
  dialog.addEventListener('close',()=>{
    $('#menu').setAttribute('aria-expanded','false');
    fabric.detach();
    (opener.hidden?$('#menu'):opener).focus({preventScroll:true});
    resume();
  });
  language.forEach((languageButton,i)=>languageButton.addEventListener('click',()=>{
    languageIndex=i;
    try{ sessionStorage.setItem('isobar.language',language[i].lang); }catch{}
    applyLanguage();
    render();
  }));
  function select(index){
    section=index;
    showSection(true);
    const tabs=$('.topics');
    const start=tabs.getBoundingClientRect().top-content.getBoundingClientRect().top;
    if(content.clientHeight-start<330)content.scrollTop+=start;
  }
  content.addEventListener('click',e=>{
    const {topic,size:chosen,layer}=e.target.dataset;
    if(layer!=null){
      for(const node of content.querySelectorAll('[data-layer]')){
        node.setAttribute('aria-pressed',node.dataset.layer===layer);
      }
      fabric.select(Number(layer));
      $('#layer-copy').textContent=tr(layers[Number(layer)].text);
    }
    if(topic!=null)select(Number(topic));
    if(chosen){
      size=chosen;
      for(const node of content.querySelectorAll('[data-size]')){
        node.setAttribute('aria-pressed',node.dataset.size===size);
      }
      $('.detail-rows').innerHTML=fitRows();
    }
  });
  content.addEventListener('keydown',e=>{
    if(!e.target.matches('[data-topic]'))return;
    const keys={ArrowLeft:(section+3)%4,ArrowRight:(section+1)%4,Home:0,End:3};
    if(keys[e.key]==null)return;
    e.preventDefault();
    select(keys[e.key]);
  });
}
