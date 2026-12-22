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
    warhead:'탄두',casing:'탄피',propellant:'장약',primer:'뇌관',core:'코어',
    droneBay:'드론 격납고',droneWing:'요격기 모듈',droneCore:'드론 관제 칩',droneRig:'드론 보강 프레임'
  };
  const icons={slide:'═',barrel:'═',muzzle:'≋',scope:'⌖',frame:'▱',stock:'⊏',gripPanel:'◩',
    trigger:'⊕',magazine:'▥',magazineBase:'▰',warhead:'◇',casing:'▧',propellant:'✦',primer:'○',core:'⬡',
    droneBay:'❖',droneWing:'✧',droneCore:'◈',droneRig:'◇'};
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
  if(SLOTS.chassisDash)pistolSlots.chassisDash={...SLOTS.chassisDash};
  if(SLOTS.chassisSub)pistolSlots.chassisSub={...SLOTS.chassisSub};
  pistolSlots.droneBay={name:'드론 격납고',code:'34',parent:null,kinds:['droneBay'],tags:['P08-BAY'],depth:0,branch:'drone'};
  pistolSlots.droneWing={name:'요격기 모듈',code:'35',parent:'droneBay',kinds:['droneWing'],tags:['P08-WING'],depth:1,branch:'drone'};
  pistolSlots.droneCore={name:'드론 관제 칩',code:'36',parent:'droneBay',kinds:['droneCore'],tags:['P08-DCHIP'],depth:1,branch:'drone'};
  pistolSlots.droneRig={name:'드론 보강 프레임',code:'37',parent:'droneWing',kinds:['droneRig'],tags:['P08-DRIG'],depth:2,branch:'drone'};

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

  /* =========================================================================
   * SCI-FI MODEL KIT & FIGURE DRONE SWARM — 18 Elite Pistol-Exclusive Drone Parts
   * Motifs: Star Wars (X-Wing, TIE, Falcon, R2-D2, Death Star),
   *         StarCraft (Carrier, Probe, Mutalisk, Scourge, Wraith, Vessel, Arbiter, Battlecruiser),
   *         Gundam (RX-78 Gundam, Zaku II, Haro, Fin Funnel, Sazabi)!
   * Each attachment deploys 1-2 unique figure drones with its own attack pattern;
   * attachment level (Lv.1-5) scales THAT figure drone's own combat specs directly!
   * ========================================================================= */
  const DRONE_PARTS=[
    // 5 Drone Bays (Carrier Hangars -> unlock droneWing & droneCore)
    ['droneBay','parcel','X-윙 프라모델 격납고','c',['drone','barrage'],{
      count:2,pattern:'pulseTwin',figureSprite:'fig_xwing',figureModel:'xwing',
      unitName:'미니 X-윙 피규어',color:'#ff7a8a',dmg:.42,rate:1.25,desc:'빠른 2연발 X-윙 펄스 레이저'
    }],
    ['droneBay','rocket','자쿠 II 바주카 피규어 도크','r',['drone','explosion'],{
      count:1,pattern:'rocket',figureSprite:'fig_zaku',figureModel:'zaku',
      unitName:'자쿠 모노아이 피규어',color:'#98c977',dmg:.88,rate:.84,splash:78,desc:'착탄 광역 자쿠 바주카 로켓'
    }],
    ['droneBay','taser','프로토스 프로브 피규어 도크','r',['drone','shock'],{
      count:2,pattern:'taser',figureSprite:'fig_probe',figureModel:'probe',
      unitName:'프로브 피규어',color:'#7ce8ff',dmg:.50,rate:1.05,chain:3,desc:'다중 연쇄 감전 채광 빔 방전'
    }],
    ['droneBay','freezer','타이파이터 냉각 피규어 도크','e',['drone','chill'],{
      count:2,pattern:'frost',figureSprite:'fig_tie',figureModel:'tie',
      unitName:'타이파이터 피규어',color:'#90f0a8',dmg:.52,rate:1.05,slow:.45,splash:74,desc:'광역 냉기 둔화 이온 레이저 폭발'
    }],
    ['droneBay','carrier','황금 캐리어 한정판 도크','l',['drone','crew'],{
      count:2,pattern:'interceptor',figureSprite:'fig_carrier',figureModel:'interceptor',
      unitName:'황금 인터셉터 피규어',color:'#ffd670',dmg:.68,rate:1.35,burst:3,desc:'고속 급강하 3연발 황금 플라즈마'
    }],
    // 5 Drone Wing Modules (each deploys 1-2 unique wingman figure drones!)
    ['droneWing','fan','하로 회전 피규어 날개','c',['drone','barrage'],{
      count:2,pattern:'bladeOrbit',figureSprite:'fig_haro',figureModel:'haro',
      unitName:'하로 돌격 피규어',color:'#7ef28d',dmg:.58,rate:1.30,desc:'적 무리를 고속으로 베고 지나가는 회전 칼날 돌격'
    }],
    ['droneWing','twin','뮤탈리스크 피규어 포드','r',['drone','multishot'],{
      count:1,pattern:'shotgun',figureSprite:'fig_mutalisk',figureModel:'mutalisk',
      unitName:'뮤탈리스크 피규어',color:'#d18cff',dmg:.42,rate:.96,pellets:5,desc:'근접 5발 부채꼴 쐐기 산탄 일제 사격'
    }],
    ['droneWing','kamikaze','스커지 자폭 피규어 칩','e',['drone','explosion'],{
      count:2,pattern:'kamikaze',figureSprite:'fig_scourge',figureModel:'scourge',
      unitName:'스커지 자폭 피규어',color:'#ff7a4f',dmg:1.45,rate:1.0,splash:96,desc:'적 무리에 급강하 자폭 대폭발 후 즉시 재출격'
    }],
    ['droneWing','target','RX-78 건프라 저격 피규어','e',['drone','precision'],{
      count:1,pattern:'sniper',figureSprite:'fig_gundam',figureModel:'gundam',
      unitName:'건담 빔라이플 피규어',color:'#fff0b8',dmg:1.35,rate:.72,pierce:3,crit:.25,desc:'보스·엘리트 우선 초장거리 관통 빔 라이플'
    }],
    ['droneWing','armada','뉴건담 핀 판넬 피규어 랙','l',['drone','pierce'],{
      count:2,pattern:'pierceBeam',figureSprite:'fig_funnel',figureModel:'funnel',
      unitName:'핀 판넬 피규어',color:'#ffe084',dmg:.76,rate:1.05,pierce:4,desc:'일직선 다중 관통 사이코 빔 광선'
    }],
    // 8 Pistol-Body Drone Parts (every part deploys 1-2 unique sci-fi figure drones + pistol stat!)
    ['slide','radar','R2 드로이드 피규어 슬라이드','c',['drone','crew'],{
      count:1,pattern:'marker',figureSprite:'fig_r2d2',figureModel:'r2d2',
      unitName:'R2 드로이드 피규어',color:'#80d4ff',dmg:.48,rate:1.15,focusBonus:.25,desc:'적 약점 표식 + 집중 전기 충격 사격'
    },[['crit',.08]]],
    ['barrel','beacon','붉은 혜성 사자비 피규어 총열','r',['drone','precision'],{
      count:1,pattern:'laserSweep',figureSprite:'fig_sazabi',figureModel:'sazabi',
      unitName:'사자비 판넬 피규어',color:'#ff5e6c',dmg:.62,rate:1.40,desc:'적에게 붉은 메가 입자포 레이저 연속 조사'
    },[['damage',.10]]],
    ['muzzle','flare','테란 레이스 피규어 총구','r',['drone','burn'],{
      count:1,pattern:'napalm',figureSprite:'fig_wraith',figureModel:'wraith',
      unitName:'레이스 전투기 피규어',color:'#ffa45b',dmg:.56,rate:.92,splash:70,desc:'적 발밑에 불타는 화염 네이팜 장판 투하'
    },[['rate',.10]]],
    ['magazine','battery','사이언스 베슬 피규어 탄창','r',['drone','feed'],{
      count:1,pattern:'empPulse',figureSprite:'fig_vessel',figureModel:'vessel',
      unitName:'사이언스 베슬 피규어',color:'#b9a4ff',dmg:.64,rate:.88,splash:110,desc:'원형 EMP 충격파로 주변 적 감전·기절'
    },[['clip',3]]],
    ['trigger','salvo','밀레니엄 팔콘 피규어 트리거','e',['drone','barrage'],{
      count:2,pattern:'microMissile',figureSprite:'fig_falcon',figureModel:'falcon',
      unitName:'미니 팔콘 피규어',color:'#9ae6ff',dmg:.46,rate:.95,missiles:3,desc:'유도 진동 미사일 3발 일제 사격'
    },[['rate',.14]]],
    ['scope','uplink','데스스타 모형 궤도 조준경','e',['drone','precision'],{
      count:1,pattern:'orbital',figureSprite:'fig_deathstar',figureModel:'deathstar',
      unitName:'미니 데스스타 피규어',color:'#84ff8c',dmg:1.55,rate:.64,splash:112,desc:'상공에서 적 머리 위로 녹색 슈퍼레이저 궤도 폭격'
    },[['crit',.14]]],
    ['warhead','tag','프로토스 아비터 피규어 탄두','e',['drone','impact'],{
      count:1,pattern:'vortex',figureSprite:'fig_arbiter',figureModel:'arbiter',
      unitName:'아비터 피규어',color:'#c9a0ff',dmg:.68,rate:.85,splash:118,desc:'주변 적을 한가운데로 끌어모으는 스테이시스 중력 펄스'
    },[['damage',.16]]],
    ['core','mothership','배틀크루저 야마토 피규어 코어','l',['drone','explosion'],{
      count:2,pattern:'prism',figureSprite:'fig_battlecruiser',figureModel:'battlecruiser',
      unitName:'배틀크루저 피규어',color:'#98e8ff',dmg:.72,rate:1.12,splinters:5,desc:'야마토포 명중 시 사방으로 관통 파편탄 사출'
    },[['damage',.18]]]
  ];

  const {percent,number}=IronArmory;
  function droneUnitStats(d,rank=1){
    const r=Math.max(1,Math.min(5,rank));
    return {
      count:d.count||1,
      pattern:d.pattern,
      figureModel:d.figureModel||'interceptor',
      unitName:d.unitName,
      color:d.color||'#7ce8ff',
      dmg:(d.dmg||.5)*(1+.34*(r-1)),
      rate:(d.rate||1)*(1+.14*(r-1)),
      splash:d.splash?Math.round(d.splash+10*(r-1)):0,
      chain:d.chain?d.chain+(r-1):0,
      slow:d.slow?Math.min(.75,d.slow+.06*(r-1)):0,
      burst:d.burst?d.burst+Math.floor((r-1)/2):1,
      pellets:d.pellets?d.pellets+(r-1):0,
      pierce:d.pierce?d.pierce+Math.floor((r-1)/2):0,
      crit:(d.crit||.08)+.04*(r-1),
      focusBonus:d.focusBonus?d.focusBonus*(1+.30*(r-1)):0,
      missiles:d.missiles?d.missiles+Math.floor((r-1)/2):0,
      splinters:d.splinters?d.splinters+(r-1):0
    };
  }

  function droneDetail(d,rank=1){
    const s=droneUnitStats(d,rank);
    const extras=[];
    if(s.splash)extras.push(`반경 ${s.splash}`);
    if(s.chain)extras.push(`${s.chain}연쇄`);
    if(s.pellets)extras.push(`${s.pellets}발 산탄`);
    if(s.missiles)extras.push(`${s.missiles}발 미사일`);
    if(s.pierce)extras.push(`관통 ${s.pierce}`);
    if(s.splinters)extras.push(`파편 ${s.splinters}발`);
    if(s.focusBonus)extras.push(`집중 피해 +${percent(s.focusBonus)}`);
    return `${s.unitName} ${s.count}기 소환 (${d.desc}) · 위력 ${percent(s.dmg)} · 연사 ×${number(s.rate)}${extras.length?' · '+extras.join(' · '):''}`;
  }

  DRONE_PARTS.forEach(([kind,key,name,tier,synergies,droneData,extraStats],idx)=>{
    const id='pistol_'+kind+'_'+key,rarity=rarities[tier],color=colors[tier];
    const isBay=kind==='droneBay',isWing=kind==='droneWing';
    const mnt=isBay?['P08-BAY']:isWing?['P08-WING']:mount(kind,key);
    const tgs=isBay?['P08-WING','P08-DCHIP']:isWing?['P08-DRIG']:kind==='barrel'?['P08-M']:kind==='magazine'?[commonAmmo,extended,specialCasing]:[];
    if(kind==='scope')pistolSlots.scope.tags.push(mnt[0]);
    const stats=(extraStats||[]).slice();
    const p={
      name,short:name,code:'FIGURE / '+key.toUpperCase(),kind,weapon:'pistol',effect:id,rarity,color,
      icon:isBay?'core':isWing?'extension':kind==='scope'?'optic':kind==='warhead'?'payload':kind,
      mount:mnt,tags:tgs,variant:idx,finish:idx,synergies,droneData,
      figureSprite:droneData.figureSprite,
      forge:{grenade:false,stats,when:'always',tagWhen:'always',action:null,power:0}
    };
    if(kind==='scope'||kind==='barrel')p.combatData={};
    const detail=rank=>[droneDetail(droneData,rank),stats.length?IronVariants.detail(p,rank):''].filter(Boolean).join(' · ');
    p.desc=detail(1);
    PARTS[id]=p;
    MODULES[id]={name,short:name,icon:icons[kind]||'❖',color,detail};
  });

  /* Global Drone Enhancer Sub-Attachments (Epic or lower, mounted on droneBay/droneWing like grenade sub-parts)
   * Summon ZERO drones themselves — instead they power up ALL active figure drones globally!
   */
  const DRONE_ENHANCERS=[
    // Mounted on droneBay (droneCore slot)
    ['droneCore','amp','광선검 손잡이 출력 칩','c',['drone','impact'],{dmgBonus:.24,rangeBonus:.14},'fig_lightsaber'],
    ['droneCore','overclock','뉴타입 사이코프레임 칩','r',['drone','barrage'],{rateBonus:.20,speedBonus:.18},'fig_psycho'],
    ['droneCore','critlink','다스 베이더 헬멧 연산 칩','e',['drone','precision'],{critBonus:.14,focusBonus:.34,dmgBonus:.14},'fig_vader'],
    // Mounted on droneWing (droneRig slot)
    ['droneRig','capacitor','미니 파일런 수정탑 프레임','c',['drone','explosion'],{splashBonus:.20,dmgBonus:.16},'fig_pylon'],
    ['droneRig','piercer','황금 건프라 V자 뿔 프레임','r',['drone','pierce'],{pierceBonus:1,dmgBonus:.18},'fig_vfin'],
    ['droneRig','twinpod','프리덤 쌍익 피규어 보강 랙','e',['drone','multishot'],{dmgBonus:.30,rateBonus:.16,twinPod:true},'fig_freedom']
  ];

  function enhancerDetail(e,rank=1){
    const r=Math.max(1,Math.min(5,rank)),lines=[];
    if(e.twinPod)lines.push('전 피규어 드론 쌍열 강화 사격');
    if(e.dmgBonus)lines.push(`전 드론 화력 +${percent(e.dmgBonus*r)}`);
    if(e.rateBonus)lines.push(`전 드론 연사 +${percent(e.rateBonus*r)}`);
    if(e.speedBonus)lines.push(`전 드론 비행속도 +${percent(e.speedBonus*r)}`);
    if(e.rangeBonus)lines.push(`전 드론 작전 반경 +${percent(e.rangeBonus*r)}`);
    if(e.critBonus)lines.push(`전 드론 치확 +${percent(e.critBonus*r)}p`);
    if(e.focusBonus)lines.push(`표적 집중 피해 +${percent(e.focusBonus*r)}`);
    if(e.splashBonus)lines.push(`전 드론 폭발·충격 반경 +${percent(e.splashBonus*r)}`);
    if(e.pierceBonus)lines.push(`전 드론 관통 +${e.pierceBonus+Math.floor((r-1)/2)}`);
    return lines.join(' · ');
  }

  DRONE_ENHANCERS.forEach(([kind,key,name,tier,synergies,enhancerData,figureSprite],idx)=>{
    const id='pistol_'+kind+'_'+key,rarity=rarities[tier],color=colors[tier];
    const mnt=kind==='droneCore'?['P08-DCHIP']:['P08-DRIG'];
    const p={
      name,short:name,code:'FIG-MOD / '+key.toUpperCase(),kind,weapon:'pistol',effect:id,rarity,color,
      icon:'extension',mount:mnt,tags:[],variant:idx,finish:idx+18,synergies,droneEnhancer:enhancerData,
      figureSprite,
      forge:{grenade:false,stats:[],when:'always',tagWhen:'always',action:null,power:0}
    };
    const detail=rank=>enhancerDetail(enhancerData,rank);
    p.desc=detail(1);
    PARTS[id]=p;
    MODULES[id]={name,short:name,icon:icons[kind]||'◈',color,detail};
  });

  function droneStats(model){
    const out={
      units:[],count:0,dmgMult:1,rateMult:1,speedMult:1,rangeMult:1,splashMult:1,
      critBonus:0,pierceBonus:0,focusBonus:0,twinPod:false,
      synergyDrone:null,overdrive:null,reinforce:null,armada:null
    };
    if(!model||model.weapon!=='pistol')return out;
    for(const [slot,id] of Object.entries(model.slots)){
      if(!id||!model.active(slot))continue;
      const part=PARTS[id];
      const rank=model.level(id,slot);
      if(part?.droneData){
        const spec=droneUnitStats(part.droneData,rank);
        out.units.push({key:slot+':'+id,id,slot,rank,...spec});
        out.count+=spec.count;
        if(spec.focusBonus)out.focusBonus+=spec.focusBonus;
      }
      if(part?.droneEnhancer){
        const e=part.droneEnhancer;
        if(e.dmgBonus)out.dmgMult+=e.dmgBonus*rank;
        if(e.rateBonus)out.rateMult+=e.rateBonus*rank;
        if(e.speedBonus)out.speedMult+=e.speedBonus*rank;
        if(e.rangeBonus)out.rangeMult+=e.rangeBonus*rank;
        if(e.splashBonus)out.splashMult+=e.splashBonus*rank;
        if(e.critBonus)out.critBonus+=e.critBonus*rank;
        if(e.focusBonus)out.focusBonus+=e.focusBonus*rank;
        if(e.pierceBonus)out.pierceBonus+=e.pierceBonus+Math.floor((rank-1)/2);
        if(e.twinPod)out.twinPod=true;
      }
    }
    const syn=model.synergies?.().bonuses||{};
    if(syn.synergyDrone){
      out.synergyDrone=syn.synergyDrone;
      out.count+=syn.synergyDrone.count;
    }
    if(syn.droneDamage)out.dmgMult+=syn.droneDamage;
    if(syn.droneRate){out.rateMult+=syn.droneRate;out.speedMult+=syn.droneRate*.65;}
    if(syn.droneOverdrive)out.overdrive=syn.droneOverdrive;
    if(syn.droneReinforce)out.reinforce=syn.droneReinforce;
    if(syn.droneArmada)out.armada=syn.droneArmada;
    return out;
  }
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
  globalThis.IronPistol={slots:pistolSlots,defaults,MODULES,shared,droneStats,droneDetail};
})();
