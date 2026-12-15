/* Five fixed perks per signature loadout. Both seats support the same specialty. */
(() => {
  'use strict';
  const LEVELS=[4,7];
  const SPECIALTIES={
    repair:['차량 생존',[
      ['응급 출력',{heal:5},{regen:.35}],
      ['출혈 차단',{cooldown:-.7},{armor:-.06}]
    ]],
    breacher:['근접 돌파',[
      ['넓은 견착',{pellets:2},{nearDamage:.12}],
      ['압축 산탄',{spread:-.024},{spread:-.08}]
    ]],
    sentinel:['정밀 장거리',[
      ['고배율 보정',{range:120},{farDamage:.12}],
      ['긴 호흡',{crit:.14},{crit:.07}]
    ]],
    anchor:['지속 제압',[
      ['예비 탄띠',{capacity:24},{capacity:8}],
      ['냉각 덮개',{spread:-.023},{recovery:.16}]
    ]],
    triad:['점사 집중',[
      ['선행 보정',{spread:-.006},{fireRate:.08}],
      ['탄착 교차',{pierce:1},{statusDamage:.13}]
    ]],
    sprint:['기동 연사',[
      ['가벼운 셔틀',{rate:2.4},{dashSpeed:.14}],
      ['짧은 제동',{spread:-.026},{spread:-.10}]
    ]],
    widow:['장거리 관통',[
      ['먼지 렌즈',{range:150},{farDamage:.16}],
      ['견고한 탄착',{pierce:1},{velocity:.17}]
    ]],
    doublefang:['근접 산탄',[
      ['산탄 확장',{pellets:2},{nearDamage:.16}],
      ['비상 약실',{capacity:1},{reload:-.08}]
    ]],
    frag:['투척과 유탄 범위',[
      ['충격 파편',{radius:23},{grenadeRadius:.13}],
      ['짧은 퓨즈',{flight:-.15},{grenadeReload:-.065}]
    ]],
    rocket:['직선 폭발',[
      ['탄두 안정',{radius:20},{grenadeDamage:.14}],
      ['충돌 파쇄',{push:32},{damage:.075}]
    ]],
    bazooka:['대형 적 제압',[
      ['대형 표적',{elite:.34},{eliteDamage:.15}],
      ['후폭풍',{push:55},{armor:-.065}]
    ]],
    mine:['영역 통제와 회수',[
      ['민감한 센서',{trigger:18},{grenadeRadius:.12}],
      ['속성 기폭',{arm:-.34},{statusDamage:.15}]
    ]],
    missile:['장거리 화력 관제',[
      ['고속 표적 교신',{flight:-.23},{grenadeDamage:.12}],
      ['위성 조준',{elite:.40},{eliteDamage:.15}]
    ]],
    drone:['전장 순찰 폭격',[
      ['두 번째 기체',{count:1},{allyRate:.12}],
      ['세 번째 기체',{count:1},{farDamage:.12}]
    ]],
    arc:['연쇄 감전',[
      ['전격 분기',{chain:1},{statusDamage:.14}],
      ['고압 절연',{jump:65},{recovery:.18}]
    ]],
    thermal:['근거리 화상',[
      ['큰 불길',{halfAngle:.17},{statusDamage:.14}],
      ['잔불 유지',{duration:1.15},{nearDamage:.13}]
    ]],
    cryo:['감속과 쇄빙',[
      ['냉각 지대',{radius:24},{statusDamage:.15}],
      ['심냉 유지',{duration:1.30},{recovery:.18}]
    ]],
    mark:['강한 적 감전',[
      ['잔류 전류',{stun:.22},{crit:.07}],
      ['이중 교신',{marks:1},{statusDamage:.16}]
    ]],
    barrier:['장갑과 방벽',[
      ['복합 판재',{shield:15},{armor:-.075}],
      ['방벽 정착',{duration:1.55},{lowRegen:.65}]
    ]],
    turret:['설치 화력과 급탄',[
      ['예비 전원',{duration:2.4},{capacity:6}],
      ['다발 사격',{pierce:1},{fireRate:.14}]
    ]]
  };
  const rearLabels={
    heal:'수리량',cooldown:'재사용 대기',pulse:'사용 시 충격파',radius:'효과 반경',shield:'방벽 흡수량',
    pellets:'산탄 수',spread:'탄 퍼짐',pierce:'관통 횟수',reload:'재장전',damagePct:'장비 피해',
    range:'사거리',crit:'치명타 확률',elite:'강한 적 피해',capacity:'탄창 용량',rate:'공격 속도',
    burst:'점사 탄수',flight:'착탄 대기',push:'밀치기',stun:'감전 중 정지 강도',speed:'투사체 속도',count:'순찰 드론',
    trigger:'감지 반경',arm:'준비 시간',duration:'지속 시간',cadence:'사격 간격',shots:'지원사격 탄수',
    chain:'전격 대상',jump:'전이 거리',halfAngle:'분사 범위',burn:'초당 화상',slow:'감속량',marks:'감전 대상'
  };
  const frontLabels={
    regen:'초당 회복',armor:'방어',lowRegen:'저체력 초당 회복',reloadRepair:'빈 탄창 재장전 수리',killRepair:'소총 처치 수리',
    nearDamage:'근거리 피해',spread:'집탄',dashAmmo:'대시 탄약',dashPierce:'대시 후 추가 관통',farDamage:'원거리 피해',
    crit:'치명타 확률',recovery:'집탄 회복',capacity:'플레이어 탄창',statusDamage:'상태이상 적 피해',reload:'소총 재장전 단축',
    fireRate:'연사',damage:'소총 피해',dashSpeed:'대시 속도',velocity:'탄속',eliteDamage:'강한 적 피해',grenadeRadius:'유탄 반경',
    grenadeReload:'유탄 재장전 단축',grenadeStun:'유탄 감전',grenadeDamage:'유탄 피해',magnet:'크레딧 회수 반경',
    pickupRepair:'크레딧 회수 수리',vision:'가시 반경',allyRate:'뒷좌석 장비 작동 속도',dash:'대시 대기 단축'
  };
  const frontFlat=new Set(['regen','lowRegen','reloadRepair','killRepair','pickupRepair','capacity','dashAmmo','dashPierce','grenadeStun']);
  const rearPercent=new Set(['damagePct','elite','slow','crit','spread']);
  const seconds=new Set(['cooldown','reload','flight','stun','arm','duration','cadence']);
  function describe(delta,front){
    return Object.entries(delta).map(([id,value])=>{
      const label=(front?frontLabels:rearLabels)[id];
      if(id==='pulse')return label;
      if(id==='count')return label+' +'+value+'대';
      const percent=front?!frontFlat.has(id):rearPercent.has(id);
      const secondsValue=front?id==='grenadeStun':seconds.has(id);
      const format=Number((Math.abs(value)*(percent?100:id==='halfAngle'?180/Math.PI:1)).toFixed(1));
      return label+' '+(!front&&value<0?'−':'+')+format+(percent?id==='crit'?'%p':'%':secondsValue?'초':id==='halfAngle'?'°':'');
    }).join(' · ');
  }
  function perks(gearId,front=false){
    const specialty=SPECIALTIES[gearId];
    return [...specialty[1].map(([name,rear,passive],i)=>({level:LEVELS[i],name,description:describe(front?passive:rear,front),delta:front?passive:rear})), ...IronCrewTactics.perks(gearId,front)];
  }
  function bonuses(gearId,level,front=false){
    const result={};
    for(const [index,[,rear,passive]] of SPECIALTIES[gearId][1].entries()){
      if(level<LEVELS[index])break;
      for(const [key,value] of Object.entries(front?passive:rear))result[key]=(result[key]||0)+value;
    }
    return result;
  }
  globalThis.IronCrewPerks={LEVELS:[...LEVELS,...IronCrewTactics.LEVELS],perks,bonuses,focus:gearId=>SPECIALTIES[gearId][0]};
})();
