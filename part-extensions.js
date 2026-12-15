/* Optional subparts share a fitting across several parent parts. */
(() => {
  'use strict';
  const {PARTS,SLOTS}=IronArmory,{TYPES}=IronStatus;
  const LENS_CRIT_STEP=.15;
  const TYPES_OF_MOUNT={
    scopeLens:{name:'조준경 보조 렌즈',code:'21',parent:'scope',depth:1,groups:{
      'LENS-CLOSE':['scope_reflex','scope_holo','scope_pursuit'],
      'LENS-LONG':['scope_assault','scope_precision'],
      'LENS-ELEMENT':['scope_ember','scope_frost','scope_arc']
    }},
    stockPad:{name:'개머리판 패드',code:'22',parent:'stock',depth:1,groups:{
      'PAD-LIGHT':['stock_skeleton','stock_light'],
      'PAD-BRACED':['stock_balanced','stock_buffer']
    }},
    triggerContact:{name:'트리거 접점',code:'23',parent:'trigger',depth:1,groups:{
      'CONTACT-QUICK':['trigger_assist','trigger_tactical','trigger_active'],
      'CONTACT-HEAVY':['trigger_servo','trigger_empty']
    }},
    baseLatch:{name:'밑판 보조 래치',code:'24',parent:'magazineBase',depth:2,groups:{
      'LATCH-GUIDE':['mag_base_flip','mag_base_weight'],
      'LATCH-SPRING':['mag_base_dash','mag_base_ram','mag_base_tracer']
    }},
    grenadeFuse:{name:'유탄 신관',code:'25',parent:'grenadeAmmo',depth:3,groups:{
      'FUSE-BLAST':['gl_he','gl_hedp'],
      'FUSE-ELEM':['gl_incendiary','gl_cryo','gl_emp']
    }}
  };
  const families=Object.entries(TYPES_OF_MOUNT);
  for(const [slot,{name,code,parent,depth,groups}] of families){
    SLOTS[slot]={name,code,parent,depth,kinds:[slot],tags:Object.keys(groups),branch:slot==='grenadeFuse'?'grenade':'extension'};
    for(const [tag,parents] of Object.entries(groups))for(const id of parents)PARTS[id].tags.push(tag);
  }
  const parts=[
    ['lens_ember','OR 화염 주기 렌즈','화염 주기','scopeLens',['LENS-CLOSE','LENS-ELEMENT'],'burn','일정 격발마다 화상탄을 쏩니다.','cycle'],
    ['lens_frost','BL 원거리 쇄빙 렌즈','원거리 쇄빙','scopeLens',['LENS-LONG','LENS-ELEMENT'],'chill','멀리 있는 냉기 상태의 적에게 추가 피해를 줍니다.','bonus'],
    ['lens_arc','VR 자색 프리즘','치명 감전','scopeLens',['LENS-CLOSE','LENS-LONG','LENS-ELEMENT'],'shock','치명타 확률을 높이며 치명타 직격에 감전을 더합니다.','critical'],
    ['pad_ember','TP 열응축 패드','과열 발화','stockPad',['PAD-BRACED'],'burn','연사로 분산이 쌓인 상태에서 발사한 탄이 적을 태웁니다.','heated'],
    ['pad_frost','FP 정지 냉각 패드','정차 냉기','stockPad',['PAD-LIGHT'],'chill','정차하거나 아주 느린 상태에서 쏜 탄이 적을 둔화시킵니다.','still'],
    ['pad_arc','CP 다발 견착 패드','다발 견착','stockPad',['PAD-LIGHT','PAD-BRACED'],null,IronArmory.projectileText(1),'multishot'],
    ['contact_heat','HC 합선 점화 접점','합선 점화','triggerContact',['CONTACT-HEAVY'],'burn','연사가 과열되면 본탄으로 화상을 입힙니다.','heated'],
    ['contact_frost','FC 냉각 접점','명중 냉기','triggerContact',['CONTACT-QUICK'],'chill','명중한 적에게 냉기를 겁니다.','always'],
    ['contact_arc','AC 교번 접점','주기 감전','triggerContact',['CONTACT-QUICK','CONTACT-HEAVY'],'shock','일정 횟수마다 감전 사격을 합니다.','cycle'],
    ['latch_heat','HL 잔탄 불씨 래치','잔탄 불씨','baseLatch',['LATCH-GUIDE'],'burn','잔탄이 절반 이하일 때 본탄으로 화상을 입힙니다.','low'],
    ['latch_frost','DL 잔탄 냉각 래치','잔탄 냉기','baseLatch',['LATCH-SPRING'],'chill','탄창이 절반 이하로 줄어들면 적을 느리게 합니다.','low'],
    ['latch_arc','PL 충전 급탄 래치','명중 감전','baseLatch',['LATCH-GUIDE','LATCH-SPRING'],'shock','명중한 적을 감전시킵니다.','always'],
    ['fuse_ember','IF 소이 분산 신관','화상 신관','grenadeFuse',['FUSE-BLAST'],'burn','유탄이 폭발하면 범위 안에 화상 피해를 남깁니다.','blast'],
    ['fuse_frost','CF 서리 파쇄 신관','서리 파쇄','grenadeFuse',['FUSE-ELEM'],'chill','이미 냉기에 걸린 적에게 유탄 폭발의 추가 피해를 줍니다.','bonus'],
    ['fuse_arc','EF 전격 분산 신관','감전 신관','grenadeFuse',['FUSE-BLAST','FUSE-ELEM'],'shock','유탄 폭발 범위에서 적의 이동을 잠시 멈춥니다.','blast']
  ];
  const MODULES={},COLORS={};
  const rifleSlots=families.filter(([slot])=>slot!=='grenadeFuse').map(([slot])=>slot);
  for(const [variant,[id,name,short,kind,mount,element,desc,condition]] of parts.entries()){
    PARTS[id]={name,short,code:mount.join(' / '),kind,element,mount,tags:[],icon:'extension',effect:id,desc,condition,variant:variant%3};
    if(condition==='multishot')PARTS[id].forge={grenade:false,stats:[['projectiles',1]]};
    COLORS[id]=TYPES[element]?.color||'#8fdebf';
    MODULES[id]={name,short,color:COLORS[id],icon:'◇',desc,detail:rank=>detail(PARTS[id],rank)};
  }
  const effect=(type,rank)=>type==='burn'?{type,seconds:3,power:.14+.08*rank}:
    type==='chill'?{type,seconds:1.8+.22*rank,power:Math.min(.80,.31+.08*rank)}:
    {type,seconds:Math.min(1.15,.26+.15*rank),power:0};
  function detail(part,rank){
    if(part.condition==='multishot')return IronArmory.projectileText(rank);
    if(part.condition==='bonus')return part.kind==='grenadeFuse'?
      IronArmory.statText('냉기 적 폭발 피해',IronStatusCombos.fuseBonus(rank)):part.desc;
    const {type,power,seconds}=effect(part.element,rank),head={
      critical:'치명타 시',heated:'과열 시',still:'정차 시',
      always:'명중 시',cycle:`${Math.max(2,8-rank)}발마다`,low:'잔탄 절반 이하',
      blast:'유탄 폭발 시'
    }[part.condition];
    const result=IronStatus.describe(type,seconds,power,part.kind==='grenadeFuse'?'유탄':'피해');
    return [head+' '+result,part.condition==='critical'?IronArmory.statText('치명타 확률',LENS_CRIT_STEP*rank):''].filter(Boolean).join(' · ');
  }
  function match(condition,shot,rank){
    switch(condition){
      case 'heated':return shot.bloom>=.55;
      case 'still':return shot.speed<=30;
      case 'cycle':return shot.cycle%Math.max(2,8-rank)===0;
      case 'low':return shot.remaining<=shot.capacity*.5;
      default:return true;
    }
  }
  function ammoEffects(model,shot){
    const effects=[];
    for(const slot of rifleSlots){
      if(!model.active(slot))continue;
      const id=model.slots[slot],part=PARTS[id],rank=model.level(id,slot);
      if(!part.forge&&!part.ailment&&part.condition!=='bonus'&&match(part.condition,shot,rank))effects.push({...effect(part.element,rank),condition:part.condition});
    }
    return effects;
  }
  function applyImpact(e,extras,{damage,critical,owner}){
    for(const extra of extras){
      const {condition,type,seconds,power}=extra;
      if(condition==='critical'&&!critical)continue;
      IronStatus.apply(e,type,seconds,type==='burn'?damage*power:power,owner);
    }
  }
  function grenadeEffect(model){
    const slot='grenadeFuse',id=model.slots[slot];
    if(!model.active(slot)||PARTS[id].forge)return null;
    const rank=model.level(id,slot);
    if(PARTS[id].ailment)return null;
    return PARTS[id].condition==='bonus'?{type:'chill',chilledBonus:IronStatusCombos.fuseBonus(rank)}:effect(PARTS[id].element,rank);
  }
  const critical=model=>model.slots.scopeLens==='lens_arc'&&model.active('scopeLens')?LENS_CRIT_STEP*model.level('lens_arc','scopeLens'):0;
  function branchInfo(id){
    const parent=PARTS[id];
    for(const [slot,layout] of families){
      if(!SLOTS[layout.parent].kinds.includes(parent?.kind))continue;
      const choices=Object.keys(PARTS).filter(key=>PARTS[key].kind===slot&&PARTS[key].mount.some(tag=>parent.tags.includes(tag)));
      return {slot,name:layout.name,choices};
    }
    return null;
  }
  globalThis.IronExtensions={MODULES,COLORS,ammoEffects,applyImpact,grenadeEffect,critical,branchInfo};
})();
