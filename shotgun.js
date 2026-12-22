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
  copySlot('coreRear',{tags:[...(SLOTS.coreRear?.tags||[]),'S12-CORE']});
  copySlot('coreForward',{tags:[...(SLOTS.coreForward?.tags||[]),'S12-CORE']});
  copySlot('chassisDash');
  copySlot('chassisSub');
  for(const id of AMMO_SLOTS)copySlot(id,{parent:'magazine'});

  // 64 Curated Elite Shotgun-exclusive B-movie attachments (~135 total with shared parts; ZERO filler!)
  const exclusiveSpecs=[
    // --- Core Shotgun Chambers, Pumps, Triggers & Chokes (16) ---
    ['magazine','buck','산탄 증량 약실','c',[['projectiles',2],['fan',.16]],['multishot','sweep']],
    ['magazine','slug','대구경 슬러그 약실','r',[['damage',.24],['width',.70]],['impact','ballistic']],
    ['magazine','flare','용숨결 소이 약실','e','near/spreadFire',.82,['burn','sweep'],[['fan',.20]]],
    ['magazine','flechette','철갑 플레셰트 약실','e','full/pierce',2,['pierce','precision'],[['crit',.14]]],
    ['magazine','thunder','고압 뇌격 약실','l','crowd/arc',1.05,['shock','multishot'],[['projectiles',2]]],
    ['magazineBase','heavy','강철 참호 펌프','c','near/force',.22,['impact','ballistic'],[['width',.55]]],
    ['magazineBase','spike','못박이 파편 펌프','r','near/splinters',.46,['explosion','pierce']],
    ['magazineBase','cryo','질소 냉각 펌프','e','near/spreadIce',.78,['chill','explosion'],[['crit',.14]]],
    ['magazineBase','breach','공성 브리칭 펌프','l','near/echoBlast',.95,['explosion','impact'],[['damage',.22]]],
    ['trigger','heavy','헤비 해머 방아쇠','c',[['rate',.16],['crit',.12]],['barrage','precision']],
    ['trigger','hair','더블 시어 방아쇠','r',[['projectiles',1],['velocity',.18]],['multishot','ballistic']],
    ['trigger','crit','초정밀 격발기','e','near/critShot',.28,['precision','pierce']],
    ['trigger','doom','심판의 해머 트리거','l','critical/nova',1.05,['explosion','barrage'],[['rate',.22]]],
    ['muzzle','duck','덕빌 와이드 초크','r',[['fan',.32],['projectiles',2]],['sweep','multishot']],
    ['muzzle','full','풀초크 집중 총구','e','full/pierce',2,['precision','pierce'],[['spread',-.36],['velocity',.24]]],
    ['muzzle','breach','톱니 파편 초크','l','near/splinters',.70,['explosion','pierce'],[['damage',.22]]],

    // --- Sweep (광역) Elite Line (8) ---
    ['barrel','funnel','나팔관 광역 총열','r',[['fan',.32],['range',.28]],['sweep','ballistic']],
    ['barrel','megaphone','확성기 초장거리 포신','e',[['fan',.44],['range',.42],['projectiles',1]],['sweep','multishot']],
    ['muzzle','sprinkler','스프링클러 확산 초크','e','crowd/fan',.48,['sweep','multishot'],[['fan',.36]]],
    ['magazine','horizon','지평선 장거리 약실','r','far/force',.36,['sweep','ballistic'],[['range',.38]]],
    ['scope','fisheye','어안 광각 조준경','e',[['fan',.34],['range',.36],['crit',.12]],['sweep','precision']],
    ['control','blower','송풍기 확산 제어기','e',[['fan',.36],['range',.32],['velocity',.18]],['sweep','ballistic']],
    ['warhead','glider','활공 광역 산탄두','e','full/pierce',1,['sweep','pierce'],[['range',.42],['fan',.28]]],
    ['propellant','gale','태풍 추진 장약','l',[['range',.52],['fan',.46],['velocity',.24]],['sweep','ballistic']],

    // --- Crew (협공) Elite Line (8) ---
    ['barrel','squadpierce','분대 철갑 유도 포신','e','crewHit/pierceHit',3,['crew','pierce'],[['damage',.16]]],
    ['muzzle','syncchoke','화력 동기화 초크','e','always/crew',.42,['crew','barrage'],[['rate',.18]]],
    ['magazine','squadbuck','분대 다발 약실','e','crewHit/fan',.50,['crew','multishot'],[['projectiles',2]]],
    ['magazineBase','whistle','호루라기 지휘 펌프','r','kill/crew',.42,['crew','barrage']],
    ['trigger','rally12','집결 사격 트리거','r','crewHit/critShot',.26,['crew','precision']],
    ['scope','spotter12','관측병 표적 조준경','e','always/mark',.34,['crew','sweep'],[['range',.28]]],
    ['grip','bullhorn','확성기 보조 손잡이','r','crowd/crew',.42,['crew','sweep'],[['fan',.24]]],
    ['core','commander12','전술 지휘 산탄 코어','l','always/crew',.56,['crew','barrage'],[['rate',.22]]],

    // --- Pierce (관통) Elite Line (7) ---
    ['barrel','railpipe','철근 레일 관통 포신','r','shock/pierceHit',2,['pierce','shock'],[['velocity',.22]]],
    ['muzzle','drillchoke','드릴 관통 초크','r','near/pierceHit',2,['pierce','impact']],
    ['magazine','rebar12','철근 묶음 약실','r','full/pierce',2,['pierce','barrage'],[['rate',.16]]],
    ['trigger','harpoon','작살 격발 트리거','r','near/pierceHit',2,['pierce','ballistic'],[['velocity',.18]]],
    ['scope','xray','투시 철갑 조준경','e','elite/pierceHit',2,['pierce','reaction']],
    ['warhead','tungsten12','텅스텐 못뭉치 산탄두','e','full/pierce',2,['pierce','multishot'],[['projectiles',1]]],
    ['core','lancer','창기병 초관통 코어','l','full/pierce',3,['pierce','sweep'],[['range',.40]]],

    // --- Multishot & Barrage Elite Line (9) ---
    ['barrel','triple12','삼열 수도관 산탄포','e','crowd/push',36,['multishot','sweep'],[['projectiles',2]]],
    ['magazine','quadtube','4발 묶음 산탄 약실','e','repeat/fan',.56,['multishot','barrage'],[['rate',.16]]],
    ['magazineBase','twinfeed','이중 장전 펌프','r',[['projectiles',2]],['multishot','crew']],
    ['trigger','slamfire','슬램파이어 연사 해머','r',[['rate',.24]],['barrage','impact']],
    ['grip','ratchet','라쳇 고속 펌프 그립','e',[['rate',.28],['fan',.20]],['barrage','sweep']],
    ['warhead','bbstorm','쇠구슬 폭풍 산탄두','e','near/fan',.55,['multishot','explosion'],[['projectiles',2]]],
    ['casing','birdshot','버드샷 초다발 탄피','e',[['projectiles',3],['range',.22]],['multishot','sweep']],
    ['core','hydra12','히드라 다발 코어','l','crewHit/fan',.68,['multishot','crew'],[['projectiles',3]]],
    ['core','overclock','오버클럭 펌프 코어','l',[['rate',.38],['projectiles',2]],['barrage','multishot']],

    // --- Elemental & Reaction Elite Line (16) ---
    ['barrel','torch12','토치 가열 산탄 포신','c','always/burn',.38,['burn','sweep'],[['fan',.18]]],
    ['magazineBase','lighter12','지포라이터 점화 펌프','r','always/burn',.46,['burn','barrage'],[['rate',.14]]],
    ['propellant','napalm12','네이팜 겔 장약','e','fire/spreadFire',.82,['burn','sweep'],[['range',.28]]],
    ['core','hellfire12','지옥불 용광로 코어','l','crowd/spreadFire',.96,['burn','reaction'],[['fan',.26]]],
    ['barrel','frost12','냉매관 서리 포신','c','always/chill',.44,['chill','sweep'],[['range',.20]]],
    ['muzzle','icechoke','고드름 분사 초크','c','near/spreadIce',.58,['chill','explosion']],
    ['grip','glaciergrip','빙하 흡인 그립','r','ice/pull',42,['chill','explosion']],
    ['core','zero12','절대영도 쇄빙 코어','l','ice/spreadIce',.96,['chill','reaction'],[['range',.30]]],
    ['muzzle','taserchoke','테이저 방전 초크','c','always/arc',.54,['shock','multishot'],[['projectiles',1]]],
    ['magazine','voltmag','폐배터리 직결 약실','r','always/arc',.62,['shock','reaction']],
    ['control','tesla12','고압 축전기 제어기','e','crowd/arc',.86,['shock','explosion']],
    ['core','storm12','뇌전 폭풍 산탄 코어','l','crowd/spreadShock',.96,['shock','barrage'],[['rate',.22]]],
    ['barrel','alchemy12','고물상 화학 혼합 포신','c','fire/spreadIce',.60,['reaction','chill']],
    ['trigger','thermal12','열충격 융합 트리거','e','fire/arc',.82,['reaction','shock']],
    ['primer','plasma12','과전압 점화 뇌관','e','shock/spreadFire',.84,['reaction','burn']],
    ['core','singularity12','원소 특이점 산탄 코어','l','crowd/vortex',.98,['reaction','sweep'],[['fan',.32],['range',.34]]]
  ];

  const icons={magazine:'▥',magazineBase:'▰',trigger:'⊕',muzzle:'≋',barrel:'▬',stock:'◧',scope:'⌖',control:'◈',grip:'⟐',core:'✦',warhead:'▸',casing:'▯',propellant:'⚡',primer:'◎'};
  exclusiveSpecs.forEach((row,index)=>{
    const [kind,key,name,tier,spec,arg5,arg6,arg7]=row;
    const isAction=typeof spec==='string';
    const [when,action]=isAction?spec.split('/'):[];
    const power=isAction?arg5:0;
    const synergies=isAction?arg6:arg5;
    const stats=isAction?(arg7?arg7.slice():[]):spec.slice();
    const id='shotgun_'+kind+'_'+key,rarity=rarities[tier],color=colors[tier];
    const mount=kind==='magazine'?['S12-TUBE']:kind==='magazineBase'?['S12-BASE']:kind==='trigger'?['S12-TRIG']:kind==='barrel'?['M01-B']:kind==='stock'?['M01-STOCK']:kind==='scope'?['TOP-S12-WIDE']:kind==='control'?['PIC-R']:kind==='grip'?['UB-40']:kind==='core'?['S12-CORE']:['warhead','casing','propellant','primer'].includes(kind)?['20mm']:['M20','M28'];
    const tags=kind==='magazine'?['20mm','20mm-S','S12-BASE']:kind==='barrel'?['M20','M28','UB-40']:kind==='stock'?['PAD-LIGHT']:[];
    const p={
      name,short:name,code:'S-12 / '+key.toUpperCase(),kind,weapon:'shotgun',effect:id,rarity,color,
      icon:kind==='scope'?'optic':kind,mount,tags,variant:index,finish:index,synergies,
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
    if(p.kind==='chassisDash'||p.kind==='chassisSub')return true;
    if(p.weapon==='pistol'||p.weapon==='chainsaw')return false;
    if(p.weapon==='shotgun')return true;
    if(p.kind==='magazine'||p.kind==='magazineBase'||p.kind==='trigger')return false;
    if(GRENADE_KINDS.has(p.kind))return false;
    if(p.effect&&isBlockedForShotgun(id,p))return false;
    return true;
  }

  globalThis.IronShotgun={slots:shotgunSlots,defaults,MODULES,supportsPart};
})();
