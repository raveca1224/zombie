/* Weapon designs unlocked by a survivor's personal quest milestones. */
(() => {
  'use strict';
  const {PARTS}=IronArmory;
  const FINAL_LEVEL=10;
  // The last entry is the crew unlock. Old saves use the former levels to keep earned rewards.
  const v40Levels=[1,5,8,6];
  function rollStages(random=Math.random,completed=0){
    const remaining=Array.from({length:FINAL_LEVEL-1},(_,i)=>i+1);
    return v40Levels.map(previous=>{
      const earned=previous<=completed;
      const candidates=remaining.filter(level=>(level<=completed)===earned);
      const level=candidates[Math.floor(random()*candidates.length)];
      remaining.splice(remaining.indexOf(level),1);
      return level;
    });
  }
  function savedStages(id,stages,completed){
    if(Array.isArray(stages)&&stages.length===v40Levels.length&&new Set(stages).size===stages.length&&
      stages.every(level=>Number.isInteger(level)&&level>0&&level<FINAL_LEVEL))return [...stages];
    // This keeps a v40 save's migration stable even before its next write.
    let seed=2166136261;
    for(const char of id)seed=Math.imul(seed^char.charCodeAt(0),16777619);
    return rollStages(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32),completed);
  }
  // Parts are listed in reward order. Four rows include a replacement for the original starter.
  // Template, name, rule, effect strength (or legendary action), optional stat and value.
  const designs={
    mira:[
      ['stock_skeleton','미라의 냉각 응급 개머리판','reloadShot/spreadIce',.52,'reload',-.08],
      ['mag_base_flip','미라의 응급 급탄 밑판','reloadShot/crew',1.15,'clip',10],
      ['mag_base_pull','미라의 생명선 밑판','emptyReload','triage',7,'reload',-.09]
    ],
    leon:[
      ['barrel_match','레온의 진동 절삭 포신','near/fan',.50,'projectiles',1],
      ['stock_hydraulic','레온의 유압 거포 견착대','projectiles',1,'width',.85],
      ['trigger_assist','레온의 과부하 점화 트리거','critical/fan',.65,'projectiles',1]
    ],
    hana:[
      ['control_overclock','하나의 관측 사격 제어기','far/critShot',.28,'crit',.16],
      ['scope_precision','하나의 새벽 관측 조준경','elite/meteor',.95,'crit',.18],
      ['scope_precision','하나의 거대변이 관측 조준경','boss','breachMark',2.8,'crit',.18]
    ],
    luca:[
      ['pistol_magazine_stack','루카의 순환 탄창','reloadShot/fan',.42,'clip',4],
      ['pistol_core_same','루카의 긴급 보급 코어','reloadShot/refill',2,'reload',-.08],
      ['pistol_magazineBase_rubber','루카의 선입선출 급탄 밑판','emptyReload/feedCrew',.85,'clip',4],
      ['pistol_magazine_set','루카의 이중 보급 탄창','emptyReload','reserve','clip',5]
    ],
    jaemin:[
      ['pistol_trigger_tap','재민의 교대 트리거','emptyReload/fan',.48,'rate',.08],
      ['pistol_slide_steady','재민의 순찰 슬라이드','cycle/echo',.48,'rate',.10],
      ['pistol_barrel_hold','재민의 교대 엄호 총열','repeat/crew',1.25,'damage',.12],
      ['pistol_slide_rupture','재민의 삼중 격파 슬라이드','repeat','salvo','rate',.09]
    ],
    nari:[
      ['pistol_primer_surge','나리의 분기 점화 뇌관','kill/fan',.45,'projectiles',1],
      ['pistol_gripPanel_drift','나리의 산개 보정 손잡이','projectiles',1,'width',.75],
      ['pistol_muzzle_taper','나리의 길잡이 총구','cycle/echo',.55,'projectiles',1],
      ['pistol_frame_sling','나리의 이중 사격 프레임','critical/fan',.65,'projectiles',1]
    ],
    otto:[
      ['pistol_scope_prism','오토의 지평선 조준기','far/echo',.52,'crit',.16],
      ['pistol_propellant_load','오토의 장거리 순압 장약','far/meteor',.88,'crit',.16],
      ['pistol_barrel_cut','오토의 정찰 총열','opening/pierce',2,'damage',.14],
      ['pistol_scope_dot','오토의 망루 조준기','far','rail','crit',.18]
    ],
    sena:[
      ['barrel_short','세나의 진입 단포신','near/fan',.55,'reload',-.08],
      ['muzzle_cone','세나의 문턱 파쇄 포구','near/nova',1.50,'width',.85],
      ['grip_guard','세나의 돌입 충격 손잡이','near','breach',3,'damage',.16]
    ],
    iris:[
      ['gl_he','아이리스의 신호 파편 유탄','crowd/echoBlast',.58,'radius',.16],
      ['gl_collar_wide','아이리스의 확산 총구 링','rim/meteor',.82,'radius',.18],
      ['gl_he','아이리스의 삼단 불꽃 유탄','grenade','cluster',.75,'radius',.20]
    ],
    dante:[
      ['gl_chamber_punch','단테의 추진 약실','direct/nova',.75,'gvelocity',.18],
      ['gl_collar_wide','단테의 직격 안정 링','elite/meteor',1.10,'gdmg',.18],
      ['gl_chamber_punch','단테의 공성 약실','grenade','siege',1.48,'gdmg',.26]
    ],
    boris:[
      ['gl_collar_wide','보리스의 장벽 포구 링','rim/vortex',.62,'radius',.18],
      ['gl_tube_long','보리스의 방책용 연장 총열','crowd/meteor',.95,'radius',.18],
      ['gl_collar_wide','보리스의 중력 차단 링','grenade','gravity',.80,'radius',.24]
    ],
    mina:[
      ['fuse_frost','미나의 경계 감지 신관','crowd/arc',.65,'cd',-.09],
      ['gl_tube_long','미나의 접근 경보 총열','rim/vortex',.60,'gdmg',.16],
      ['stock_buffer','미나의 매설 견착대','reload','mines',3.5,'reload',-.09]
    ],
    yuri:[
      ['gl_sight_holo','유리의 관제 유탄 조준기','far/meteor',.90,'gdmg',.18],
      ['gl_liner_arc','유리의 표적 측정 코팅','crowd/arc',.72,'radius',.16],
      ['control_overclock','유리의 표적 동시 관제기','crit','salvoAir',3.9,'crit',.18]
    ],
    rin:[
      ['stock_precision','린의 교신 개머리판','kill/crew',.82,'crit',.15],
      ['trigger_assist','린의 드론 엄호 트리거','kill/fan',.56,'rate',.10],
      ['grip_lamp','린의 순찰 드론 접속 손잡이','kill','drone',3.6,'damage',.14]
    ],
    kane:[
      ['range','케인의 저전압 장약','cycle/arc',.62,'damage',.12],
      ['chain','케인의 연쇄 방전 뇌관','shock/spreadShock',.65,'velocity',.20],
      ['chain','케인의 과전압 삼상 뇌관','shock','grid',3.8,'damage',.15]
    ],
    morgan:[
      ['burn','모건의 발화 탄두','hot/meteor',.88,'damage',.12],
      ['muzzle_cone','모건의 역풍 차단 포구','fire/nova',.72,'damage',.14],
      ['powder_standard','모건의 화재선 장약','burnKill','fireline',1.75,'damage',.16]
    ],
    sora:[
      ['case_standard','소라의 냉각 순환 탄피','reloadShot/spreadIce',.62,'recovery',.15],
      ['cryo','소라의 얼음결 탄두','ice/vortex',.68,'damage',.12],
      ['case_standard','소라의 백야 냉각 탄피','chill','whiteout',3.9,'damage',.15]
    ],
    jin:[
      ['scope_reflex','진의 흔적 판독 조준경','opening/critShot',.32,'crit',.16],
      ['control_overclock','진의 경로 인계 제어기','critical/fan',.56,'crit',.17],
      ['scope_assault','진의 이중 추적 조준경','farCrit','trail',4.8,'crit',.18]
    ],
    yuna:[
      ['stock_buffer','유나의 방벽 거포 개머리판','still/widthShot',1.05,'heat',-.12],
      ['pad_frost','유나의 구조 엄호 패드','near/vortex',.66,'recovery',.16],
      ['stock_buffer','유나의 최후 방벽 개머리판','hurt','bulwark',9,'width',.80]
    ],
    rowan:[
      ['pistol_magazineBase_rubber','로언의 박동 받침','reloadShot/rateShot',.32,'reload',-.09],
      ['pistol_casing_smooth','로언의 연속 급탄 탄피','cycle/fan',.48,'rate',.10],
      ['pistol_magazineBase_rubber','로언의 고속 연결 밑판','low/widthShot',.95,'clip',4],
      ['pistol_magazineBase_rubber','로언의 자동포 연결 밑판','reload','turret','rate',.10]
    ]
  };
  const specialText={
    triage:'빈 탄창을 재장전하면 차체가 수리되고 가까운 적에게 냉기 충격파가 퍼집니다.',
    breachMark:'보스나 강한 적을 직접 맞히면 추가 피해를 주고 약점을 드러냅니다. 잠시 후속 공격에 더 큰 피해를 받습니다.',
    reserve:'빈 탄창을 재장전하면 처음 몇 발은 탄약을 소모하지 않습니다. 뒷좌석 무기도 즉시 재장전합니다.',
    salvo:'같은 적을 연속으로 맞히면 추가 직격 피해를 주고 근처의 적에게 파편을 퍼뜨립니다.',
    rail:'먼 적을 직접 맞히면 그 뒤의 적까지 관통하는 강력한 추가 탄이 나갑니다.',
    breach:'가까운 적을 직접 맞히면 큰 충격파로 주변의 적을 밀어내고 잠시 보호막을 얻습니다.',
    cluster:'유탄이 터지면 주변 세 지점에서 추가 폭발이 차례로 일어납니다.',
    siege:'유탄이 보스나 강한 적에 직접 맞으면 본 폭발에 더해 공성 타격으로 큰 추가 피해를 줍니다.',
    gravity:'유탄이 터질 때 주변 적을 끌어당깁니다. 모인 적은 잠시 뒤 두 번째 폭발에 맞습니다.',
    mines:'재장전을 끝내면 차량 뒤에 충격 지뢰를 매설합니다. 가까이 온 적을 폭발로 공격합니다.',
    salvoAir:'치명타가 터지면 주변 강한 적을 우선해 여러 표적에 관제 타격을 가합니다.',
    drone:'소총 직격으로 적을 쓰러뜨리면 한동안 맵을 순찰하며 폭격하는 드론을 띄웁니다.',
    grid:'감전된 적을 맞히면 전기가 크게 번져 주변 적에게 피해를 주고 감전시킵니다.',
    fireline:'불타는 적을 직접 맞혀 쓰러뜨리면 불바닥이 생깁니다. 밟은 적이 피해를 받고 화상에 걸립니다.',
    whiteout:'냉기 상태의 적을 맞히면 눈보라가 일어나 주변 적에게 피해를 주고 냉기를 겁니다.',
    trail:'먼 거리에서 치명타로 맞히면 표적에 추가 피해를 주고 주변 적의 약점도 드러냅니다.',
    bulwark:'내구도가 낮을 때 피격되면 큰 보호막을 얻고 주변 적을 밀어내는 충격파를 일으킵니다.',
    turret:'재장전을 끝내면 잠시 남아 주변 적을 자동 공격하는 포탑을 설치합니다.'
  };
  const ammoKinds=new Set(['warhead','casing','propellant','primer']);
  const originalSynergies={
    veteran_jaemin_5:['barrage','precision'],magazineBase_spur:['feed','precision'],
    veteran_rowan_5:['barrage','precision'],veteran_rowan_8:['barrage','feed']
  };
  const COLORS={},MODULES={},byContact={};
  for(const [id,entries] of Object.entries(designs)){
    const first=IronContacts.CONTACTS[id].quest.unlock;
    const replacesStarter=entries.length===4;
    if(!replacesStarter)PARTS[first].rarity='rare';
    byContact[id]=replacesStarter?[]:[first];
    for(const [i,[art,name,rule,power,extra,n]] of entries.entries()){
      const level=(replacesStarter?[1,5,8,10]:[5,8,10])[i];
      const partId=level===1?first:`veteran_${id}_${level}`,original=PARTS[art];
      if(!original)throw new Error('Unknown veteran part template '+art);
      const {kind,weapon}=original,pistol=weapon==='pistol',legendary=level===10;
      const grenade=kind==='launcher'||kind.startsWith('grenade');
      const [when,action]=rule.split('/');
      const special=legendary&&typeof power==='string';
      const stats=special||action?[]:[[when,power]];
      if(typeof extra==='string')stats.push([extra,n]);
      const mount=!pistol&&ammoKinds.has(kind)?['20mm']:original.mount,tags=[...original.tags];
      if(!pistol&&kind==='barrel')tags.push('M20','UB-40');
      if(!pistol&&kind==='magazine')tags.push('20mm','20mm-S');
      const title=name.replace(/^.*?의 /,'');
      const p={
        name,short:title,kind,weapon,mount:[...new Set(mount)],tags:[...new Set(tags)],
        code:`${pistol?'P-08':'IC'} / ${id.toUpperCase()}-${level}`,
        icon:original.icon,artOf:art,variant:original.variant??0,finish:level+i,rarity:legendary?'legendary':level<=5?'rare':'epic',
        effect:partId,quest:id,color:legendary?'#f6c676':level<=5?'#9ed1e4':'#c6a8e9',
        demerit:special?globalThis.IronVeteranCombat?.demerits?.[power]:(action&&IronVariants.actionDemerit?.[action]?{...IronVariants.actionDemerit[action]}:undefined),
        forge:{grenade,stats,when:IronVariants.firingWindow(when),tagWhen:when,action,power}
      };
      if(originalSynergies[partId])p.synergies=originalSynergies[partId];
      if(kind==='stock')p.stockData={};
      if(kind==='barrel'||kind==='scope')p.combatData={};
      if(grenade)p.launcherData=kind==='grenadeAmmo'?{damage:1,radius:1}:{};
      if(special)p.veteran={when,action:power,color:p.color};
      const detail=rank=>special?[
        globalThis.IronVeteranCombat?.detail(power,rank)||specialText[power],
        IronVariants.detail({...p,demerit:undefined},rank)
      ].filter(Boolean).join(' · '):IronVariants.detail(p,rank);
      p.desc=detail(1);
      PARTS[partId]=p;COLORS[partId]=p.color;
      MODULES[partId]={name,short:title,color:p.color,icon:legendary?'✦':'◇',child:ammoKinds.has(kind),detail};
      byContact[id].push(partId);
    }
  }
  globalThis.IronContactRewards={FINAL_LEVEL,byContact,rollStages,savedStages,COLORS,MODULES};
})();
