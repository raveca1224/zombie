/* P-08 sidearm. Values and attachment rules are specific to the game. */
(() => {
  'use strict';
  const {PARTS,SLOTS}=IronArmory;
  const MODULES={},shared=[
    'scope_reflex','scope_holo','scope_dual',
    'stock_skeleton','stock_light','stock_precision',
    'trigger_assist','trigger_empty','trigger_active','trigger_early'
  ];
  const familyNames={
    slide:'슬라이드',barrel:'총열',muzzle:'총구',scope:'조준경',frame:'전환 프레임',
    stock:'개머리판',gripPanel:'손잡이',trigger:'트리거',magazine:'탄창',magazineBase:'탄창 밑판',
    warhead:'탄두',casing:'탄피',propellant:'장약',primer:'뇌관',core:'코어'
  };
  const icons={slide:'═',barrel:'═',muzzle:'≋',scope:'⌖',frame:'▱',stock:'⊏',gripPanel:'◩',
    trigger:'⊕',magazine:'▥',magazineBase:'▰',warhead:'◇',casing:'▧',propellant:'✦',primer:'○',core:'⬡'};
  const rarities={c:'common',r:'rare',e:'epic',l:'legendary'};
  const colors={c:'#bcc4bb',r:'#84c7df',e:'#c7a5f3',l:'#f3c277'};
  const commonAmmo='IC-P',specialCasing='IC-PX',magMount='P08-MAG',compact='P08-FLAT',extended='P08-TAIL';
  const originalSynergies={
    slide_patrol:['precision'],slide_steady:['precision'],
    muzzle_baffle:['precision','barrage'],scope_dot:['precision'],frame_bridge:['precision'],
    frame_compact:['impact','precision'],gripPanel_mesh:['precision','feed'],
    magazineBase_rubber:['feed','precision'],casing_smooth:['precision','barrage'],propellant_pulse:['ballistic','precision']
  };
  // Passive rows list a pair of stats at most. Active rows name a trigger and an action.
  const families={
    slide:[
      ['patrol','순찰 거포 슬라이드','c',[['width',.75],['crit',.16]]],
      ['steady','안정 대구경 슬라이드','c','still/widthShot',.95],
      ['snap','충격 슬라이드','r','opening/force',.23],
      ['duet','쌍격 슬라이드','r','double/nova',.42],
      ['relay','교대 엄호 슬라이드','e','crewHit/echo',.46],
      ['rally','분대 정렬 슬라이드','e','reloadShot/crew',.5],
      ['rupture','연격 파쇄 슬라이드','l','double/echoBlast',.82]
    ],
    barrel:[
      ['watch','초소 강타 총열','c',[['damage',.12],['crit',.16]]],
      ['hold','정차 사격 총열','c','still/force',.13],
      ['drive','분기 사격 총열','r',[['projectiles',1]]],
      ['point','근접 돌파 총열','r','near/force',.23],
      ['cut','관통 절삭 총열','e','opening/pierce',1],
      ['watchman','거점 파수 총열','l','boss/force',.45]
    ],
    muzzle:[
      ['baffle','확장 대구경 총구','c',[['width',.85]]],
      ['taper','집속 폭압 총구','c',[['velocity',.18],['width',.55]]],
      ['fork','쐐기 총구','r','near/splinters',.22],
      ['stamp','돌파 표식 총구','r','opening/mark',.18],
      ['ring','원형 파쇄 총구','e','crowd/nova',.48],
      ['double','이중 타격 총구','l','last/echoBlast',.95]
    ],
    scope:[
      ['dot','점표 반사 조준기','c','opening/critShot',.11],
      ['corner','사각 근접 조준기','r','near/critShot',.20],
      ['prism','균열 프리즘 조준기','r','far/force',.25],
      ['twin','교차 배율 조준기','e','crewHit/force',.40],
      ['overlook','감시선 조준기','e','boss/mark',.34]
    ],
    frame:[
      ['bridge','교량형 전환 프레임','c',[['reload',-.09],['crit',.15]],'stock'],
      ['sling','다발 전환 프레임','r',[['projectiles',1]],'stock'],
      ['rest','지지형 전환 프레임','r','still/force',.25,'stock'],
      ['compact','접속 밀폐 프레임','e',[['damage',.19],['clip',2]]]
    ],
    stock:[
      ['control','분기 보정 개머리판','r',[['projectiles',1]]],
      ['team','동시 관측 개머리판','e','far/mark',.29],
      ['anchor','말뚝 지지 개머리판','l','still/echoBlast',.70]
    ],
    gripPanel:[
      ['mesh','격자 속사 손잡이','c',[['rate',.09],['reload',-.06]]],
      ['drift','동시 사격 손잡이','r',[['projectiles',1]]],
      ['impact','집속 사격 손잡이','r',[['projectiles',1],['damage',.08]]],
      ['tandem','엄호 교대 손잡이','e',[['projectiles',1],['rate',.08]]],
      ['charge','쐐기 초대구경 손잡이','l',[['projectiles',1],['width',1.15]]]
    ],
    trigger:[
      ['pace','순차 트리거','c',[['rate',.10]]],
      ['tap','속사 트리거','r','opening/rateShot',.24],
      ['end','마무리 트리거','r','lastKill/reloadNext',.28],
      ['chase','추격 트리거','e','reloadShot/rateShot',.38],
      ['coup','종결 트리거','l','last/force',.72]
    ],
    magazine:[
      ['square','순정 확장 탄창','c',[['clip',2]],'extended'],
      ['stub','교대 단축 탄창','c',[['clip',-1],['reload',-.14]],'compact'],
      ['stack','겹단 탄창','r',[['clip',3],['reload',.035]],'extended'],
      ['cadet','동료 보급 탄창','r','reloadShot/feedCrew',.30,'compact'],
      ['vent','빈칸 가속 탄창','e','emptyReload/rateShot',.52,'compact'],
      ['set','예비 케이스 탄창','e',[['clip',4]],'extended']
    ],
    magazineBase:[
      ['rubber','흡수 탄창 밑판','c',[['reload',-.075],['clip',1]]],
      ['pull','지휘용 회수 고리','r','emptyReload/crew',.45,'compact'],
      ['floor','급탄 밑판','r','reloadShot/refill',1,'extended'],
      ['plate','정밀 받침판','r','last/critShot',.24,'extended'],
      ['reserve','분대 보급 밑판','e','lastKill/feedCrew',.72],
      ['press','신속 교대 밑판','l','lastKill/reloadNext',.50]
    ],
    warhead:[
      ['flat','평두 거포 탄두','c',[['damage',.12],['width',.85]]],
      ['bore','단층 관통 탄두','r','full/pierce',1],
      ['wedge','쐐기 집중 탄두','r','near/force',.27],
      ['anvil','모루 타격 탄두','e','elite/force',.31],
      ['bloom','꽃잎 산개 탄두','e','critical/splinters',.37],
      ['hammer','분쇄 철퇴 탄두','l','critical/nova',.88],
      ['burst','충격 기폭 탄두','c','always/nova',.28]
    ],
    casing:[
      ['smooth','매끈 대구경 탄피','c',[['rate',.10],['width',.65]]],
      ['bolt','연동 탄피','r','cycle/echo',.32],
      ['fork','개방 분기 탄피','r','full/splinters',.25],
      ['join','교대 분기 탄피','e','crewHit/splinters',.40,'special'],
      ['gate','관통 급탄 탄피','e','low/pierce',2,'special'],
      ['horizon','수평 확산 탄피','l','crowd/splinters',.53,'special']
    ],
    propellant:[
      ['pulse','고압 거포 장약','c',[['velocity',.18],['width',.75]]],
      ['load','추진 강타 장약','c',[['damage',.14],['crit',.16]]],
      ['primer','경량 순압 장약','r','reloadShot/velocityShot',.33],
      ['reserve','잔량 증압 장약','r','low/force',.17],
      ['spear','급속 분기 장약','e',[['projectiles',1],['velocity',.09]]],
      ['coil','압축 파쇄 장약','l','emptyReload/nova',.92]
    ],
    primer:[
      ['clean','초치명 균일 뇌관','c',[['crit',.18]]],
      ['mark','인계 신호 뇌관','r','critical/mark',.25],
      ['surge','파괴 반향 뇌관','r','kill/nova',.28],
      ['break','이차 충격 뇌관','e','kill/echoBlast',.53],
      ['breach','관문 돌파 뇌관','l','boss/echo',.65]
    ],
    core:[
      ['sync','분대 합주 코어','r','crewHit/force',.23],
      ['lane','사로 공유 코어','r','near/mark',.23],
      ['exchange','교환 사격 코어','r','kill/crew',.45],
      ['same','교대 급탄 코어','e','crewHit/refill',1],
      ['battery','연동 재장전 코어','e','emptyReload/feedCrew',.62],
      ['plane','교차 관통 코어','e','double/pierceHit',1],
      ['cover','엄호 증폭 코어','l','boss/crew',.86],
      ['drum','협공 집중 코어','l','crewHit/nova',.96]
    ]
  };

  const {AMMO_SLOTS}=IronArmory;
  const pistolSlots={};
  const slot=(id,kind,tags,parent=null)=>{
    const original=SLOTS[id];
    pistolSlots[id]={...original,name:familyNames[kind],kinds:[kind],tags,parent,depth:parent?1:0,
      branch:original?.branch||'weapon',code:original?.code||({slide:'31',frame:'32',gripPanel:'33'}[id])};
  };
  slot('slide','slide',['P08-S']);slot('barrel','barrel',['P08-B']);slot('muzzle','muzzle',['P08-M'],'barrel');
  slot('scope','scope',[...families.scope.map(([key])=>mount('scope',key)[0]),...shared.filter(id=>PARTS[id].kind==='scope').flatMap(id=>PARTS[id].mount)]);
  slot('frame','frame',['P08-F']);
  slot('stock','stock',['P08-ST','M01-STOCK'],'frame');
  slot('gripPanel','gripPanel',['P08-G']);slot('trigger','trigger',['P08-T','M01-T']);
  slot('magazine','magazine',[magMount]);slot('magazineBase','magazineBase',[compact,extended],'magazine');
  for(const id of AMMO_SLOTS)slot(id,SLOTS[id].kinds[0],[commonAmmo,specialCasing],'magazine');
  slot('coreRear','core',['P08-CORE']);slot('coreForward','core',['P08-CORE']);
  pistolSlots.coreRear.name='후방 협공 코어';pistolSlots.coreForward.name='전방 협공 코어';

  const mountByKind={
    slide:['P08-S'],barrel:['P08-B'],muzzle:['P08-M'],frame:['P08-F'],
    stock:['P08-ST'],gripPanel:['P08-G'],trigger:['P08-T'],magazine:[magMount],core:['P08-CORE']
  };
  function mount(kind,key,option){
    if(kind==='scope')return ['P08-OPTIC-'+key];
    if(kind==='magazineBase')return option?[option==='compact'?compact:extended]:[compact,extended];
    return mountByKind[kind]||[option==='special'?specialCasing:commonAmmo];
  }
  function parentTags(kind,option){
    if(kind==='barrel')return ['P08-M'];
    if(kind==='frame'&&option==='stock')return ['P08-ST','M01-STOCK'];
    if(kind==='magazine')return option==='extended'?[commonAmmo,extended,specialCasing]:[commonAmmo,compact];
    return [];
  }
  function register(kind,row,index){
    const [key,name,tier,spec,modifier,extra]=row;
    const option=Array.isArray(spec)?modifier:extra;
    const id='pistol_'+kind+'_'+key, rarity=rarities[tier],color=colors[tier];
    if(id==='pistol_trigger_chase')return;
    const [when,action]=typeof spec==='string'?spec.split('/'):[];
    const stats=Array.isArray(spec)?spec.slice():[];
    if(when==='critical')stats.push(['crit',.06]);
    if(when==='crewHit')stats.push(['damage',.035]);
    const p={name,short:name,code:'P-08 / '+key.toUpperCase(),kind,weapon:'pistol',effect:id,rarity,color,
      icon:kind==='scope'?'optic':kind==='warhead'?'payload':kind,mount:mount(kind,key,option),
      tags:parentTags(kind,option),variant:index,finish:index,forge:{grenade:false,stats,when:IronVariants.firingWindow(when),tagWhen:when,action,power:action?modifier:0}};
    const synergies=originalSynergies[kind+'_'+key];
    if(synergies)p.synergies=synergies;
    if(kind==='scope')p.combatData={};
    if(kind==='stock')p.stockData={};
    if(kind==='barrel')p.combatData={};
    const detail=rank=>IronVariants.detail(p,rank);
    p.desc=detail(1);
    PARTS[id]=p;MODULES[id]={name,short:name,icon:icons[kind],color,detail};
  }
  for(const [kind,rows] of Object.entries(families))rows.forEach((row,index)=>register(kind,row,index));
  const defaults={};
  for(const [id,name,family,code,mount,tags] of [
    ['barrel','P-08 기본 총열','barrel','barrel',['P08-B'],['P08-M']],
    ['magazine','P-08 기본 탄창','magazine','magazine',[magMount],[commonAmmo,compact,extended]],
    ['ammoHead','권총 표준 탄두','warhead','payload',[commonAmmo],[]],
    ['ammoCase','권총 표준 탄피','casing','ammo',[commonAmmo],[]],
    ['ammoPowder','권총 표준 장약','propellant','core',[commonAmmo],[]],
    ['ammoPrimer','권총 표준 뇌관','primer','core',[commonAmmo],[]]
  ]){
    const key='pistol_default_'+id;
    const part={name,short:name,kind:family,icon:code,code:'P-08 / STANDARD',weapon:'pistol',variant:0,mount,tags,
      color:'#91a7a7',desc:id==='magazine'?'기본 장탄수 12발':'P-08 기본 부품'};
    if(id==='barrel')part.combatData={};
    PARTS[key]=part;defaults[id]=key;
  }
  globalThis.IronPistol={slots:pistolSlots,defaults,MODULES,shared};
})();
