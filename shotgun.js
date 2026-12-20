/* S-12 Pump-Action Shotgun: short-range, strict 1-shell fast pump, high-damage multi-pellet blast.
 * Excludes all reload-reducing attachments, capacity-increasing attachments, and the `feed` (급탄) synergy!
 */
(() => {
  'use strict';
  const {PARTS,SLOTS,AMMO_SLOTS}=IronArmory;
  const MODULES={};
  const rarities={c:'common',r:'rare',e:'epic',l:'legendary'};
  const colors={c:'#c4bdb0',r:'#84c7df',e:'#c7a5f3',l:'#f3c277'};

  // Dedicated shotgun layout: S12-TUBE, S12-BASE, S12-TRIG keep reload/clip-altering rifle parts completely out
  const shotgunSlots={};
  const copySlot=(id,overrides={})=>{
    const base=SLOTS[id];
    if(!base)return;
    shotgunSlots[id]={...base,...overrides};
  };
  copySlot('stock');
  copySlot('barrel');
  copySlot('muzzle');
  copySlot('scope',{tags:[...(SLOTS.scope?.tags||[]),'TOP-S12-WIDE']});
  copySlot('magazine',{name:'산탄 약실',kinds:['magazine'],tags:['S12-TUBE']});
  copySlot('magazineBase',{name:'펌프 손잡이',parent:'magazine',kinds:['magazineBase'],tags:['S12-BASE'],depth:1});
  copySlot('trigger',{name:'격발 해머',kinds:['trigger'],tags:['S12-TRIG']});
  copySlot('control');
  copySlot('controlForward');
  copySlot('underbarrel');
  copySlot('coreRear');
  copySlot('coreForward');
  for(const id of AMMO_SLOTS)copySlot(id,{parent:'magazine'});

  // 16 Shotgun-exclusive B-movie attachments: ZERO reload reduction, ZERO clip increase, ZERO `feed` synergy!
  const exclusiveSpecs=[
    // San-tan chamber (S12-TUBE)
    ['magazine','buck','산탄 증량 약실','c',[['projectiles',2],['spread',.08]],['multishot']],
    ['magazine','slug','대구경 슬러그 약실','r',[['damage',.24],['width',.70]],['impact','ballistic']],
    ['magazine','flare','용숨결 소이 약실','e','near/nova',.85,['burn','explosion'],[['damage',.16]]],
    ['magazine','flechette','철갑 플레셰트 약실','e','full/pierce',2,['pierce','precision'],[['crit',.14]]],
    ['magazine','thunder','고압 뇌격 약실','l','crowd/arc',1.05,['shock','shatter'],[['projectiles',2]]],
    // Pump forend (S12-BASE)
    ['magazineBase','heavy','강철 참호 펌프','c','near/force',.22,['impact'],[['width',.55]]],
    ['magazineBase','spike','못박이 파쇄 펌프','r','near/splinters',.38,['shatter','impact'],[['damage',.16]]],
    ['magazineBase','cryo','질소 냉각 펌프','e','near/spreadIce',.78,['chill','shatter'],[['crit',.14]]],
    ['magazineBase','breach','공성 브리칭 펌프','l','near/echoBlast',.95,['explosion','impact'],[['damage',.24]]],
    // Shotgun triggers (S12-TRIG)
    ['trigger','heavy','헤비 해머 방아쇠','c',[['damage',.18],['crit',.12]],['impact']],
    ['trigger','hair','더블 시어 방아쇠','r',[['projectiles',1],['velocity',.16]],['multishot','ballistic']],
    ['trigger','crit','초정밀 격발기','e','near/critShot',.28,['precision'],[['damage',.16]]],
    ['trigger','doom','심판의 해머 트리거','l','critical/nova',1.05,['explosion','impact'],[['damage',.22]]],
    // Shotgun chokes (M20 / M28)
    ['muzzle','duck','덕빌 와이드 초크','r',[['fan',.32],['projectiles',2]],['sweep','multishot']],
    ['muzzle','full','풀초크 집중 총구','e','full/pierce',2,['precision','pierce'],[['spread',-.36],['velocity',.24]]],
    ['muzzle','breach','톱니 브리칭 초크','l','near/echoBlast',.85,['impact','explosion'],[['damage',.22]]],
    // Wide-Spread & Long-Range (`광역` sweep) B-Movie Shotgun attachments!
    ['barrel','funnel','나팔관 광역 총열','r',[['fan',.32],['range',.28]],['sweep','ballistic']],
    ['barrel','megaphone','확성기 초장거리 포신','e',[['fan',.44],['range',.42],['projectiles',1]],['sweep','multishot']],
    ['muzzle','sprinkler','스프링클러 확산 초크','e',[['fan',.40],['range',.32]],['sweep','multishot']],
    ['magazine','horizon','지평선 장거리 약실','r',[['range',.34],['fan',.24]],['sweep','ballistic']],
    ['magazineBase','widepump','부채꼴 와이드 펌프','c',[['fan',.26],['range',.22]],['sweep']],
    ['trigger','sweep','광역 소탕 트리거','r',[['fan',.24],['range',.30]],['sweep','impact']],
    ['stock','wing','활공 날개 개머리판','r',[['range',.30],['fan',.26]],['sweep']],
    ['scope','fisheye','어안 광각 조준경','e',[['fan',.34],['range',.36],['crit',.12]],['sweep','precision']],
    ['control','blower','송풍기 확산 제어기','e',[['fan',.36],['range',.32],['velocity',.18]],['sweep','ballistic']],
    ['warhead','glider','활공 광역 산탄두','e','full/pierce',1,['sweep','pierce'],[['range',.42],['fan',.28]]],
    ['propellant','gale','태풍 추진 장약','l',[['range',.52],['fan',.46],['velocity',.24]],['sweep','ballistic']]
  ];

  const icons={magazine:'▥',magazineBase:'▰',trigger:'⊕',muzzle:'≋',barrel:'▬',stock:'◧',scope:'⌖',control:'◈',warhead:'▸',propellant:'⚡'};
  exclusiveSpecs.forEach((row,index)=>{
    const [kind,key,name,tier,spec,arg5,arg6,arg7]=row;
    const isAction=typeof spec==='string';
    const [when,action]=isAction?spec.split('/'):[];
    const power=isAction?arg5:0;
    const synergies=isAction?arg6:arg5;
    const stats=isAction?(arg7?arg7.slice():[]):spec.slice();
    const id='shotgun_'+kind+'_'+key,rarity=rarities[tier],color=colors[tier];
    const mount=kind==='magazine'?['S12-TUBE']:kind==='magazineBase'?['S12-BASE']:kind==='trigger'?['S12-TRIG']:kind==='barrel'?['M01-B']:kind==='stock'?['M01-STOCK']:kind==='scope'?['TOP-S12-WIDE']:kind==='control'?['PIC-R']:kind==='warhead'||kind==='propellant'?['20mm']:['M20','M28'];
    const tags=kind==='magazine'?['20mm','20mm-S','S12-BASE']:kind==='barrel'?['M20','M28','UB-40']:kind==='stock'?['PAD-LIGHT']:[];
    const p={
      name,short:name,code:'S-12 / '+key.toUpperCase(),kind,weapon:'shotgun',effect:id,rarity,color,
      icon:kind,mount,tags,variant:index,finish:index,synergies,
      forge:{grenade:false,stats,when:IronVariants.firingWindow(when),tagWhen:when,action,power}
    };
    if(kind==='barrel'||kind==='scope')p.combatData={};
    if(kind==='stock')p.stockData={};
    const detail=rank=>IronVariants.detail(p,rank);
    p.desc=detail(1);
    PARTS[id]=p;
    MODULES[id]={name,short:name,icon:icons[kind]||'▥',color,detail};
  });

  // Shotgun defaults (strict 1-shell chamber + standard 12G baselines)
  const defaults={
    barrel:'barrel_service',
    magazine:'shotgun_default_magazine',
    ammoHead:'ammo_ball',
    ammoCase:'case_standard',
    ammoPowder:'powder_standard',
    ammoPrimer:'primer_standard'
  };
  PARTS.shotgun_default_magazine={
    name:'12G 단발 약실',short:'12G 약실',code:'S12 / CHAMBER',kind:'magazine',weapon:'shotgun',
    icon:'magazine',variant:0,mount:['S12-TUBE'],tags:['20mm','20mm-S','S12-BASE'],
    color:'#c76c5b',desc:'고정 장탄수 1발 · 초고속 펌프 액션'
  };

  // Strictly block any attachment that reduces reload time, increases clip capacity, requires overheat (`과열 시`), or carries the `feed` (급탄) synergy!
  const BLOCKED_ACTIONS=new Set(['refill','reloadNext','feedCrew']);
  const BLOCKED_WHEN=new Set(['last','lastKill','low','reloadShot','emptyReload','hot','heated']);
  const GRENADE_KINDS=new Set(['launcher','grenadeAmmo','grenadeBarrel','grenadeSight','grenadeFuse','grenadeChamber','grenadeCollar','grenadeLiner','baseLatch','stockPad','triggerContact','scopeLens']);

  function isBlockedForShotgun(id,p){
    if(p.reloadStep<0||p.capacityStep>0||p.activeReload||p.dashReload)return true;
    if(p.combatData?.hotDamage||p.ailment?.hot||p.ailment?.low||p.condition==='heated'||p.condition==='low'||p.trigger==='heated')return true;
    if(p.stockData&&p.stockData.reload<1)return true;
    const synStock=globalThis.IronSynthesis?.STOCKS?.[id];
    if(synStock&&synStock.reload<1)return true;
    const f=p.forge;
    if(f){
      if(Array.isArray(f.stats)&&f.stats.some(([k,v])=>(k==='reload'&&v<0)||(k==='clip'&&v>0)))return true;
      if(BLOCKED_ACTIONS.has(f.action)||BLOCKED_WHEN.has(f.tagWhen)||BLOCKED_WHEN.has(f.when))return true;
    }
    if(Array.isArray(p.synergies)&&p.synergies.includes('feed'))return true;
    const tags=globalThis.IronSynergy?.of?.(id);
    if(Array.isArray(tags)&&tags.includes('feed'))return true;
    return false;
  }

  function supportsPart(id){
    const p=PARTS[id];
    if(!p)return false;
    if(p.weapon==='pistol')return false;
    if(p.weapon==='shotgun')return true;
    if(p.kind==='magazine'||p.kind==='magazineBase'||p.kind==='trigger')return false;
    if(GRENADE_KINDS.has(p.kind))return false;
    if(p.effect&&isBlockedForShotgun(id,p))return false;
    return true;
  }

  globalThis.IronShotgun={slots:shotgunSlots,defaults,MODULES,supportsPart};
})();
