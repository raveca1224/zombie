/* Attachment families, their shared bonuses, and the per-sortie draft filter. */
(() => {
  'use strict';
  const {PARTS,SLOTS,supports,maxRank,number,percent}=IronArmory;
  const LIMIT=3,THRESHOLDS=[6,12,18,25];
  const attachmentThresholds={multishot:[5,10,15]};
  const effectText={
    damage:n=>`탄환 피해 +${percent(n)}`,
    elite:n=>`강한 적·보스 피해 +${percent(n)}`,
    opener:n=>`체력 70% 이상 적에게 첫 타격 강타 +${percent(n)}`,
    execute:n=>`체력 30% 미만 적 처형 피해 +${percent(n)}`,
    heavySlam:p=>`⚡ 각성 [분쇄 폭발]: ${p.hits}타마다 폭발 (반경 ${p.radius} · ${percent(p.damage)})${p.shred?' · 방어 파쇄':''}`,
    spread:n=>`탄 퍼짐 −${percent(n)}`,
    crit:n=>`치명타 확률 +${percent(n)}p`,
    critDmg:n=>`치명타 피해 배율 +${percent(n)}`,
    weakMark:p=>`치명타 시 ${p.duration}초간 약점 표식(받는 피해 +${percent(p.bonus)})`,
    critSeeker:p=>`⚡ 각성 [정밀 사선]: 치명타 시 주변 적에게 저격 추적탄 ${p.count}발(피해 ${percent(p.damage)})`,
    rate:n=>`연사 속도 +${percent(n)}`,
    heat:n=>`발사당 탄 퍼짐 누적 −${percent(n)}`,
    tempoShot:n=>`연속 사격 ${n}발마다 가속탄 1발 추가 발사`,
    fireMove:n=>`사격 중 이동속도 +${percent(n)}`,
    bulletStorm:p=>`⚡ 각성 [탄막 폭풍]: ${p.every}발마다 부채꼴 네온 예광탄 ${p.count}발(피해 ${percent(p.damage)})`,
    reload:n=>`재장전 시간 −${percent(n)}`,
    clip:n=>`기본 탄창 용량 +${percent(n)}`,
    freshRounds:p=>`장전 직후 ${p.count}발 피해 +${percent(p.bonus)}`,
    reloadNova:p=>`${p.apex?'⚡ 각성 [재장전 노바]: ':''}재장전 완료 시 360° 관통 탄환 ${p.count}발(피해 ${percent(p.damage)})${p.haste?` · 연사 +${percent(p.haste)}`:''}`,
    killRefill:n=>`처치 시 ${percent(n)} 확률 탄창 2발 즉시 회복`,
    pierce:n=>`관통 +${n}`,
    pierceRamp:n=>`관통할 때마다 피해 +${percent(n)} 증폭`,
    railBeam:p=>`⚡ 각성 [${p.omega?'오메가 레일':'레일 빔'}]: ${p.every}발마다 직선 관통 레일 빔(피해 ${percent(p.damage)})${p.omega?' + 경로 감전':''}`,
    velocity:n=>`탄속 +${percent(n)}`,
    width:n=>`탄환 크기 +${percent(n)}`,
    longShot:n=>`원거리 명중 시 피해 +${percent(n)}`,
    wakePull:n=>`탄환 궤적 주변 적을 안쪽으로 흡인(반경 ${n})`,
    sonicBoom:p=>`⚡ 각성 [음속 폭발]: ${p.every}발마다 폭발 (반경 ${p.radius} · ${percent(p.damage)})`,
    blast:n=>`파편·폭발 피해 +${percent(n)}`,
    pulse:p=>`${p.hits}타마다 폭발 (반경 ${p.radius} · ${percent(p.damage)})`,
    shatterBurst:p=>`⚡ 각성 [파편 폭포]: 폭발 시 사방 파편 ${p.count}발 (${percent(p.damage)})`,
    projectiles:IronArmory.projectileText,
    fan:n=>`확산각 +${percent(n)}`,
    range:n=>`사거리 +${percent(n)}`,
    cleaveRange:n=>`공격 범위 +${percent(n)}`,
    cleaveArc:n=>`휘두름 각도 +${percent(n)}`,
    cleaveWave:p=>`⚡ 각성 [거대 톱날 참격]: ${p.every}회마다 사거리 ×${number(p.reachMult)} 거대 검기 파동 (피해 ${percent(p.damage)})`,
    cleaveSpin:p=>`⚡ 각성 [360° 초광역 대절단]: ${p.every}회마다 전방위 360° 대절단 (범위 ×${number(p.reachMult)} · 피해 ${percent(p.damage)})`,
    hullMove:n=>`차체 이동속도 +${percent(n)}`,
    hullDashCd:n=>`돌진 쿨타임 −${percent(n)}`,
    hullRam:n=>`차체 충돌 피해 +${percent(n)}`,
    hullArmor:n=>`받는 피해 −${percent(n)}`,
    chassisCharge:p=>`⚡ 각성 [${p.omega?'불침 공성 전차':'장갑 파쇄 돌진'}]: 돌진 중 주변 반경 ${p.radius} 충격파(피해 ${percent(p.damage)}) + 종료 시 방벽 +${p.shield}${p.omega?' + 상시 주행 압사':''}`,
    synergyDrone:p=>`★ 특수 시너지 드론 [${p.name}] ${p.desc}`,
    droneDamage:n=>`전 드론 화력 +${percent(n)}`,
    droneRate:n=>`전 드론 비행·공속 +${percent(n)}`,
    droneOverdrive:p=>`⚡ 각성 [편대 과부하]: 권총 사격 시 전 드론 연사 +${percent(p.bonus)}`,
    droneReinforce:p=>`⚡ 각성 [긴급 증원]: 처치·재장전 시 임시 요격기 +${p.count}기 사출`,
    droneArmada:p=>`⚡ 각성 [아르마다 폭격]: ${number(p.cooldown)}초마다 전 드론·모선 화면 전역 황금 일제 폭격!`,
    meleeFlurry:p=>`⚡ 각성 [광속 연참]: ${p.every}회마다 0.08초 뒤 고속 추가 절단 (피해 ${percent(p.damage)})`,
    sweepWave:p=>`⚡ 각성 [${p.pierce?'초광역 소탕파':'광역 소탕파'}]: ${p.every}발마다 전방 부채꼴 충격탄 ${p.count}발 (사거리 +${percent(p.rangeBoost)} · 피해 ${percent(p.damage)})${p.pierce?' · 관통':''}`,
    multiBoost:n=>`동시 사격 추가 탄환 피해 +${percent(n)}`,
    homingVolley:p=>`⚡ 각성 [집속 탄막]: ${p.every}발마다 유도 추적탄 ${p.count}발(피해 ${percent(p.damage)})`,
    explosionDamage:n=>`폭발 피해 +${percent(n)}`,
    explosionRadius:n=>`폭발 반경 +${percent(n)}`,
    clusterBombs:p=>`⚡ 각성 [집속 자탄]: 폭발 시 소형 자탄 ${p.count}발 연쇄 기폭(피해 ${percent(p.damage)})`,
    crewFocusMark:()=>'직격 적에게 뒷좌석 집중 표식 자동 지정',
    crewRate:n=>`뒷좌석 공격 대기 회복 +${percent(n)}`,
    crewHit:n=>`승무원 표적에게 직격 피해 +${percent(n)}`,
    crewTempo:n=>`치명타·처치 시 뒷좌석 쿨타임 ${number(n)}초 단축`,
    crewBarrage:p=>`⚡ 각성 [일제 포화]: ${number(p.cooldown)}초마다 뒷좌석 전원 과충전 연사(피해 +${percent(p.bonus)})`,
    grenadeDamage:n=>`유탄 피해 +${percent(n)}`,
    grenadeRadius:n=>`유탄 반경 +${percent(n)}`,
    grenadeCd:n=>`유탄 재장전 −${percent(n)}`,
    grenadeNapalm:n=>`유탄 착탄 시 ${number(n)}초 소이 지대 자동 생성`,
    extraGrenades:n=>`⚡ 각성 [다연장 포격]: 유탄 발사 시 추가 자탄 유탄 +${n}발 동시 투하`,
    burnDps:n=>`화상 지속 피해 +${percent(n)}`,
    burnHit:n=>`화상 적 직격 피해 +${percent(n)}`,
    infernoPillar:p=>`⚡ 각성 [인페르노 기둥]: 화상 적 처치 시 반경 ${p.radius} 화염 기둥 폭발(피해 ${percent(p.damage)}) + 불장판`,
    chillHit:n=>`냉기 적 직격 피해 +${percent(n)}`,
    frost:p=>`냉기 적 처치 시 반경 ${p.radius} 최대 ${p.targets}명 ${number(p.duration)}초 감속 −${percent(p.slow)}`,
    iceShatter:p=>`⚡ 각성 [절대영도]: 냉기 적 처치 시 ${p.count}방향 얼음 파편 사출(피해 ${percent(p.damage)})${p.critBonus?` · 빙결 치명타 +${percent(p.critBonus)}p`:''}`,
    shockHit:n=>`감전 적 직격 피해 +${percent(n)}`,
    arc:p=>`감전 적 직격 시 반경 ${p.radius} 최대 ${p.targets}명에게 ${percent(p.damage)} 전격 연쇄`,
    thunderDrop:p=>`⚡ 각성 [뇌우 낙뢰]: 전격 연쇄 시 하늘에서 수직 벼락 ${p.count}발(반경 ${p.radius}, 피해 ${percent(p.damage)})`,
    reactionHit:n=>`2중 이상 상태이상 적 직격 +${percent(n)}`,
    ailmentDuration:n=>`상태이상 지속시간 +${percent(n)}`,
    relay:p=>`2중 상태이상 적 직격 시 주변 ${p.targets}명에게 상태이상 복제`,
    singularity:p=>`⚡ 각성 [원소 특이점]: 2중 상태이상 적 타격 시 반경 ${p.radius} 흡인 + ${percent(p.damage)} 원소 폭발`
  };
  const definitions=[
    ['impact','직격','#e6b47b','강타·처형과 분쇄 충격파로 적을 부숩니다.',
      {damage:.12,opener:.25},
      {damage:.18,elite:.28,opener:.30,execute:.45},
      {damage:.26,elite:.45,opener:.35,execute:.55,heavySlam:{hits:6,radius:125,damage:1.6,shred:false}},
      {damage:.40,elite:.70,opener:.45,execute:.75,heavySlam:{hits:4,radius:155,damage:2.4,shred:true}}],
    ['precision','정밀','#a9e0c9','치명타 약점 표식과 자동 저격 추적탄을 발사합니다.',
      {spread:.18,crit:.08,critDmg:.25},
      {spread:.26,crit:.15,critDmg:.45,weakMark:{duration:3,bonus:.20}},
      {spread:.34,crit:.22,critDmg:.60,weakMark:{duration:3.5,bonus:.25},critSeeker:{count:1,damage:1.15,cooldown:.55}},
      {spread:.44,crit:.30,critDmg:.85,weakMark:{duration:4,bonus:.35},critSeeker:{count:2,damage:1.45,cooldown:.40}}],
    ['barrage','속사','#efcc7a','가속탄과 네온 탄막 폭풍으로 전장을 제압합니다.',
      {rate:.12,heat:.22,tempoShot:10},
      {rate:.24,heat:.34,tempoShot:6,fireMove:.12},
      {rate:.38,heat:.46,tempoShot:5,fireMove:.18,bulletStorm:{every:5,count:3,damage:.65}},
      {rate:.55,heat:.58,tempoShot:4,fireMove:.24,bulletStorm:{every:4,count:5,damage:.80}}],
    ['feed','급탄','#b5d2f3','초고속 장전과 360° 재장전 노바로 역습합니다.',
      {reload:.14,clip:.25,freshRounds:{count:3,bonus:.35}},
      {reload:.25,clip:.45,freshRounds:{count:4,bonus:.45},reloadNova:{count:8,damage:1.1,haste:0,apex:false}},
      {reload:.36,clip:.70,freshRounds:{count:5,bonus:.55},reloadNova:{count:14,damage:1.45,haste:.30,apex:true}},
      {reload:.46,clip:.95,freshRounds:{count:6,bonus:.70},reloadNova:{count:20,damage:1.85,haste:.45,apex:true},killRefill:.15}],
    ['pierce','관통','#b6dba0','관통 피해 증폭과 직선 고출력 레일 빔을 쏩니다.',
      {pierce:1,pierceRamp:.15},
      {pierce:2,pierceRamp:.25,railBeam:{every:5,damage:2.1,width:26,omega:false}},
      {pierce:3,pierceRamp:.35,railBeam:{every:4,damage:2.8,width:34,omega:false}},
      {pierce:5,pierceRamp:.45,railBeam:{every:3,damage:3.8,width:44,omega:true}}],
    ['ballistic','탄도','#9ad1eb','초고속 거대 탄환과 음속 충격 붐을 일으킵니다.',
      {velocity:.20,width:.65,longShot:.25},
      {velocity:.36,width:1.40,longShot:.35,wakePull:82},
      {velocity:.54,width:2.60,longShot:.48,wakePull:105,sonicBoom:{every:3,radius:135,damage:1.40}},
      {velocity:.75,width:4.50,longShot:.65,wakePull:128,sonicBoom:{every:2,radius:165,damage:2.00}}],
    ['multishot','동시 사격','#8fdebf','다발 탄막과 자동 유도 추적탄을 쏟아붓습니다.',
      {projectiles:1,multiBoost:.12},
      {projectiles:2,multiBoost:.20,homingVolley:{every:3,count:2,damage:.90}},
      {projectiles:3,multiBoost:.30,homingVolley:{every:2,count:3,damage:1.15}}],
    ['sweep','광역','#72e0d4','탄을 더 넓게 퍼뜨리고 멀리 날려 전방 광범위를 한 번에 제압합니다.',
      {fan:.25,range:.24},
      {fan:.48,range:.46,projectiles:2},
      {fan:.74,range:.72,projectiles:3,sweepWave:{every:3,count:7,rangeBoost:.45,damage:1.20,pierce:false}},
      {fan:1.05,range:1.05,projectiles:5,sweepWave:{every:2,count:11,rangeBoost:.75,damage:1.75,pierce:true}}],
    ['cleave','거대 참격','#ff9e64','전기톱의 절단 사거리와 휘두름 각도를 대폭 확장해 광범위의 적을 한 번에 베어 넘깁니다.',
      {cleaveRange:.24,cleaveArc:.18},
      {cleaveRange:.48,cleaveArc:.36,damage:.20},
      {cleaveRange:.78,cleaveArc:.56,damage:.35,cleaveWave:{every:3,reachMult:1.55,damage:1.45}},
      {cleaveRange:1.15,cleaveArc:.82,damage:.55,cleaveSpin:{every:2,reachMult:1.35,damage:1.85}}],
    ['chassis','돌격 차체','#8ecae6','차체 돌진기와 장갑·구동 부품을 연동해 기동력·방어력·돌진 압사 화력을 극대화합니다.',
      {hullMove:.12,hullDashCd:.16,hullRam:.40},
      {hullMove:.22,hullDashCd:.28,hullRam:.85,hullArmor:.12},
      {hullMove:.32,hullDashCd:.38,hullRam:1.40,hullArmor:.20,chassisCharge:{radius:135,damage:1.45,shield:10,omega:false}},
      {hullMove:.45,hullDashCd:.50,hullRam:2.20,hullArmor:.30,chassisCharge:{radius:185,damage:2.30,shield:20,omega:true}}],
    ['drone','드론','#7ce8ff','스타워즈·스타크래프트·건담 피규어 드론이 출격하며, 시너지 단계에 따라 특수 기함 피규어가 4단계로 진화합니다.',
      {synergyDrone:{tier:1,name:'Mk.I 프로토스 인터셉터 피규어',count:2,desc:'2기 출격 (황금·청색 인터셉터 피규어 · 트윈 펄스)'},droneDamage:.20,droneRate:.12},
      {synergyDrone:{tier:2,name:'Mk.II X-윙 편대장 피규어',count:3,desc:'3기 진화 (X자 쌍익 파이터 피규어 · 3점사+어뢰 폭격)'},droneDamage:.45,droneRate:.26,droneOverdrive:{bonus:.40,duration:1.5}},
      {synergyDrone:{tier:3,name:'Mk.III 뉴건담 핀 판넬 기함 피규어',count:3,desc:'3기 진화 (황금 V자 뿔 건프라+회전 판넬 · 관통 메가 빔)'},droneDamage:.80,droneRate:.44,droneOverdrive:{bonus:.55,duration:1.8},droneReinforce:{count:3,duration:6}},
      {synergyDrone:{tier:4,name:'Mk.IV 황금 캐리어 모선 피규어',count:5,desc:'초대형 황금 캐리어 1기+인터셉터 4기 (회전 에너지 링 · 화면 전역 폭격!)'},droneDamage:1.25,droneRate:.65,droneOverdrive:{bonus:.75,duration:2.2},droneReinforce:{count:5,duration:7},droneArmada:{cooldown:3.6,damage:2.3,twin:true}}],
    ['explosion','폭발','#f1a085','타수 충격 폭발·사방 파편 폭포·연쇄 집속 자탄으로 전장을 초토화합니다.',
      {explosionDamage:.25,explosionRadius:.18,pulse:{hits:5,radius:100,damage:.60}},
      {explosionDamage:.42,explosionRadius:.30,pulse:{hits:4,radius:120,damage:.75},shatterBurst:{count:5,damage:.60}},
      {explosionDamage:.60,explosionRadius:.42,pulse:{hits:3,radius:138,damage:.90},shatterBurst:{count:7,damage:.78},clusterBombs:{count:3,damage:.55,radius:62,cooldown:.75}},
      {explosionDamage:.85,explosionRadius:.56,pulse:{hits:2,radius:160,damage:1.10},shatterBurst:{count:9,damage:.95},clusterBombs:{count:5,damage:.72,radius:76,cooldown:.50}}],
    ['crew','협공','#9fbaf8','직격 적을 자동 집중 표식하고, 뒷좌석 사수와 실시간 쿨타임 연동·일제 포화를 펼칩니다.',
      {crewFocusMark:true,crewRate:.20,crewHit:.25},
      {crewRate:.35,crewHit:.40,crewTempo:.45},
      {crewRate:.50,crewHit:.55,crewTempo:.65,crewBarrage:{cooldown:6,bonus:.55}},
      {crewRate:.70,crewHit:.75,crewTempo:.85,crewBarrage:{cooldown:4,bonus:.95}}],
    ['ordnance','유탄','#e8b57d','소이 유탄과 다연장 자탄 포격을 퍼붓습니다.',
      {grenadeDamage:.24,grenadeRadius:.26,grenadeCd:.12},
      {grenadeDamage:.45,grenadeRadius:.40,grenadeCd:.22,grenadeNapalm:2.8},
      {grenadeDamage:.70,grenadeRadius:.52,grenadeCd:.30,grenadeNapalm:3.5,extraGrenades:2},
      {grenadeDamage:1.00,grenadeRadius:.65,grenadeCd:.40,grenadeNapalm:4.5,extraGrenades:3}],
    ['burn','화상','#ffa978','화상 증폭과 거대 인페르노 화염 기둥을 폭발시킵니다.',
      {burnDps:.30,burnHit:.24},
      {burnDps:.50,burnHit:.36,infernoPillar:{radius:112,damage:1.40,cooldown:.9}},
      {burnDps:.75,burnHit:.48,infernoPillar:{radius:140,damage:2.10,cooldown:.65}},
      {burnDps:1.10,burnHit:.65,infernoPillar:{radius:172,damage:3.00,cooldown:.45}}],
    ['chill','냉기','#98e3f2','빙결 확산과 절대영도 얼음 파편 폭발을 일으킵니다.',
      {chillHit:.20,frost:{radius:110,targets:3,duration:2.2,slow:.42,cooldown:1.6}},
      {chillHit:.35,frost:{radius:130,targets:4,duration:2.5,slow:.48,cooldown:1.3},iceShatter:{count:6,damage:1.00,critBonus:0,cooldown:.9}},
      {chillHit:.52,frost:{radius:150,targets:5,duration:2.8,slow:.55,cooldown:1.0},iceShatter:{count:8,damage:1.35,critBonus:.12,cooldown:.65}},
      {chillHit:.75,frost:{radius:175,targets:7,duration:3.2,slow:.62,cooldown:.8},iceShatter:{count:12,damage:1.80,critBonus:.25,cooldown:.45}}],
    ['shock','감전','#c9b3f6','전격 연쇄와 하늘에서 떨어지는 뇌우 낙뢰를 부릅니다.',
      {shockHit:.20,arc:{radius:135,targets:2,damage:.50,cooldown:1.3}},
      {shockHit:.35,arc:{radius:155,targets:3,damage:.65,cooldown:1.0},thunderDrop:{count:2,radius:72,damage:1.45,cooldown:1.4}},
      {shockHit:.52,arc:{radius:178,targets:4,damage:.82,cooldown:.8},thunderDrop:{count:3,radius:88,damage:1.95,cooldown:1.0}},
      {shockHit:.75,arc:{radius:205,targets:5,damage:1.05,cooldown:.6},thunderDrop:{count:5,radius:105,damage:2.60,cooldown:.75}}],
    ['reaction','상태 연계','#d7b5dc','상태이상 복제와 주변을 집어삼키는 원소 특이점을 생성합니다.',
      {reactionHit:.24,ailmentDuration:.25},
      {reactionHit:.40,ailmentDuration:.38,relay:{radius:130,targets:2,cooldown:1.4}},
      {reactionHit:.60,ailmentDuration:.50,relay:{radius:155,targets:3,cooldown:1.1},singularity:{radius:145,damage:1.85,cooldown:1.6,tri:false}},
      {reactionHit:.90,ailmentDuration:.65,relay:{radius:185,targets:4,cooldown:.85},singularity:{radius:185,damage:2.75,cooldown:1.1,tri:true}}]
  ];
  const APEX_KEYS=['heavySlam','critSeeker','bulletStorm','reloadNova','railBeam','sonicBoom','shatterBurst','homingVolley','sweepWave','cleaveWave','cleaveSpin','chassisCharge','droneOverdrive','droneReinforce','droneArmada','meleeFlurry','clusterBombs','crewBarrage','extraGrenades','infernoPillar','iceShatter','thunderDrop','singularity'];
  function compileSteps(upgrades,thresholds=THRESHOLDS){
    let bonus={};
    return upgrades.map((upgrade,index)=>{
      bonus={...bonus,...upgrade};
      const effects=Object.entries(bonus).map(([key,value])=>effectText[key]?effectText[key](value):'').filter(Boolean);
      const apex=Object.keys(upgrade).some(k=>APEX_KEYS.includes(k)&&(k!=='reloadNova'||upgrade[k]?.apex));
      return {count:thresholds[index],bonus,effects,text:effects.join(' · '),apex};
    });
  }
  const TAGS=Object.fromEntries(definitions.map(([id,name,color,description,...upgrades])=>
    [id,{id,name,color,description,steps:compileSteps(upgrades,attachmentThresholds[id])}]));
  const pistolTags=Object.fromEntries(Object.entries({
    ...TAGS,
    precision:{...TAGS.precision,description:'탄환 크기·치명타 약점 표식과 자동 저격 추적탄을 발사합니다.',
      steps:compileSteps([
        {width:.50,crit:.08,critDmg:.25},
        {width:1.00,crit:.15,critDmg:.45,weakMark:{duration:3,bonus:.20}},
        {width:1.80,crit:.22,critDmg:.60,weakMark:{duration:3.5,bonus:.25},critSeeker:{count:1,damage:1.15,cooldown:.55}},
        {width:3.00,crit:.30,critDmg:.85,weakMark:{duration:4,bonus:.35},critSeeker:{count:2,damage:1.45,cooldown:.40}}
      ])},
    barrage:{...TAGS.barrage,description:'연사·재장전 가속과 네온 탄막 폭풍을 쏟아붓습니다.',
      steps:compileSteps([
        {rate:.12,reload:.10,tempoShot:8},
        {rate:.24,reload:.18,tempoShot:5,fireMove:.12},
        {rate:.38,reload:.26,tempoShot:4,fireMove:.18,bulletStorm:{every:4,count:3,damage:.65}},
        {rate:.55,reload:.34,tempoShot:3,fireMove:.24,bulletStorm:{every:3,count:5,damage:.80}}
      ])}
  }).filter(([id])=>id!=='cleave'&&id!=='chassis'));
  const shotgunTags=Object.fromEntries(Object.entries(TAGS).filter(([id])=>id!=='feed'&&id!=='ordnance'&&id!=='cleave'&&id!=='chassis'&&id!=='drone'));
  const chainsawTags=Object.fromEntries(Object.entries(TAGS).filter(([id])=>!['pierce','feed','ordnance','ballistic','multishot','sweep','drone'].includes(id)));
  chainsawTags.precision={...TAGS.precision,description:'치명타 약점 표식과 자동 저격 추적탄으로 절단 화력을 극대화합니다.',
    steps:compileSteps([
      {crit:.10,critDmg:.28},
      {crit:.18,critDmg:.48,weakMark:{duration:3,bonus:.22}},
      {crit:.26,critDmg:.66,weakMark:{duration:3.5,bonus:.28},critSeeker:{count:1,damage:1.20,cooldown:.50}},
      {crit:.35,critDmg:.92,weakMark:{duration:4,bonus:.38},critSeeker:{count:2,damage:1.50,cooldown:.36}}
    ])};
  chainsawTags.barrage={...TAGS.barrage,description:'전기톱 휘두름 공격 속도와 기동력을 극대화하고 광속 연참을 펼칩니다.',
    steps:compileSteps([
      {rate:.14,fireMove:.10},
      {rate:.28,fireMove:.16,meleeFlurry:{every:4,damage:.70}},
      {rate:.44,fireMove:.22,meleeFlurry:{every:3,damage:.88}},
      {rate:.64,fireMove:.30,meleeFlurry:{every:2,damage:1.10}}
    ])};
  const rifleTags=Object.fromEntries(Object.entries(TAGS).filter(([id])=>id!=='cleave'&&id!=='chassis'&&id!=='drone'));
  const rawTagsForWeapon=weapon=>weapon==='pistol'?pistolTags:weapon==='shotgun'?shotgunTags:weapon==='chainsaw'?chainsawTags:rifleTags;
  let tunedWeaponTags=null;
  const layoutFor=weapon=>weapon==='pistol'?globalThis.IronPistol?.slots:weapon==='shotgun'?globalThis.IronShotgun?.slots:weapon==='chainsaw'?globalThis.IronChainsaw?.slots:SLOTS;
  const defaultsFor=weapon=>weapon==='pistol'?globalThis.IronPistol?.defaults:weapon==='shotgun'?globalThis.IronShotgun?.defaults:weapon==='chainsaw'?globalThis.IronChainsaw?.defaults:IronArmory.DEFAULTS;
  const GRENADE_SLOTS=new Set(['underbarrel','grenadeAmmo','grenadeBarrel','grenadeSight','grenadeSightForward','grenadeChamber','grenadeCollar','grenadeLiner','grenadeFuse']);

  function maxReachable(weapon,tagId,includeVeteran=false){
    const layout=layoutFor(weapon)||SLOTS,defs=defaultsFor(weapon)||{};
    const slots=Object.keys(layout);
    const bySlot={};
    for(const s of slots){
      const d=layout[s];
      bySlot[s]=Object.entries(PARTS).filter(([id,p])=>p.effect&&supports(weapon,id)&&d.kinds.includes(p.kind)).map(([id])=>id);
    }
    const matched=[];
    for(const s of slots){
      const d=layout[s];
      const cands=bySlot[s].filter(id=>{
        const p=PARTS[id];
        if(!includeVeteran&&p.veteran)return false;
        if(!of(id).includes(tagId))return false;
        if(!d.parent)return true;
        const pDef=layout[d.parent];
        if(!pDef)return false;
        const pCands=bySlot[d.parent].concat(defs[d.parent]?[defs[d.parent]]:[]);
        return pCands.some(pid=>PARTS[pid]?.tags?.some(t=>p.mount?.includes(t)));
      });
      if(cands.length)matched.push({s,cands,best:Math.max(...cands.map(id=>maxRank(id)))});
    }
    const paired=new Set();
    let pairSum=0;
    for(const [a,b] of [['coreRear','coreForward'],['control','controlForward']]){
      const ma=matched.find(x=>x.s===a),mb=matched.find(x=>x.s===b);
      if(ma&&mb){
        paired.add(a);paired.add(b);
        const u=new Set([...ma.cands,...mb.cands]);
        pairSum+=u.size>=2?(ma.best+mb.best):ma.best;
      }
    }
    let nonUb=0;
    for(const x of matched){
      if(paired.has(x.s)||GRENADE_SLOTS.has(x.s))continue;
      nonUb+=x.best;
    }
    const ub=matched.find(x=>x.s==='underbarrel');
    const gripVal=ub&&ub.cands.some(id=>PARTS[id].kind==='grip')?5:0;
    let launcherVal=0;
    if(weapon==='rifle'){
      const ga=matched.find(x=>x.s==='grenadeSight'),gb=matched.find(x=>x.s==='grenadeSightForward');
      const gPaired=new Set();
      if(ga&&gb){
        gPaired.add('grenadeSight');gPaired.add('grenadeSightForward');
        const u=new Set([...ga.cands,...gb.cands]);
        launcherVal+=u.size>=2?(ga.best+gb.best):ga.best;
      }
      for(const x of matched){
        if(!GRENADE_SLOTS.has(x.s)||gPaired.has(x.s))continue;
        if(x.s==='underbarrel'){if(x.cands.some(id=>PARTS[id].kind==='launcher'))launcherVal+=5;}
        else launcherVal+=x.best;
      }
    }
    const total=nonUb+pairSum+Math.max(gripVal,launcherVal);
    return (!includeVeteran&&total===0)?maxReachable(weapon,tagId,true):total;
  }

  function scaledThresholds(stepCount,maxReach,baseCounts){
    const targetCap=baseCounts[baseCounts.length-1];
    // Tight & hard-earned max tier: ~85-92% of true reachable ceiling, capped at targetCap, NEVER impossible!
    const margin=maxReach>=28?2:maxReach>=16?1:0;
    const tMax=Math.max(stepCount,Math.min(targetCap,maxReach-margin));
    const ratios=stepCount===3?[.36,.68,1]:[.25,.50,.75,1];
    const out=[];
    for(let i=0;i<stepCount;i++){
      let v=i===stepCount-1?tMax:Math.max(1,Math.round(tMax*ratios[i]));
      if(i>0)v=Math.max(v,out[i-1]+1);
      out.push(v);
    }
    // Pull down backwards if clamping pushed past tMax
    out[stepCount-1]=Math.min(out[stepCount-1],maxReach);
    for(let i=stepCount-2;i>=0;i--)out[i]=Math.min(out[i],Math.max(1,out[i+1]-1));
    return out;
  }

  function buildTunedTags(){
    tunedWeaponTags={};
    for(const weapon of ['rifle','shotgun','chainsaw','pistol']){
      const raw=rawTagsForWeapon(weapon),out={};
      for(const [id,tag] of Object.entries(raw)){
        const reach=maxReachable(weapon,id,false);
        const baseCounts=tag.steps.map(s=>s.count);
        const counts=reach>0?scaledThresholds(tag.steps.length,reach,baseCounts):baseCounts;
        out[id]={...tag,maxReach:reach,steps:tag.steps.map((s,i)=>({...s,count:counts[i]}))};
      }
      tunedWeaponTags[weapon]=out;
    }
  }
  const tagsForWeapon=weapon=>{
    if(!tunedWeaponTags)buildTunedTags();
    return tunedWeaponTags[weapon]||tunedWeaponTags.rifle;
  };
  const auditAll=()=>{
    if(!tunedWeaponTags)buildTunedTags();
    const report={};
    for(const w of ['rifle','shotgun','chainsaw','pistol']){
      report[w]=Object.values(tunedWeaponTags[w]).map(t=>({
        id:t.id,name:t.name,steps:t.steps.map(s=>s.count),maxReach:t.maxReach,
        ok:t.steps[t.steps.length-1].count<=t.maxReach
      }));
    }
    return report;
  };
  const activeStep=(tag,count)=>tag.steps.findLast(step=>count>=step.count);
  const nextStep=(tag,count)=>tag.steps.find(step=>count<step.count);
  const stats={
    damage:'impact',velocity:'ballistic',rate:'barrage',crit:'precision',spread:'precision',heat:'barrage',
    recovery:'precision',reload:'feed',width:'ballistic',clip:'feed',gdmg:'ordnance',gvelocity:'ballistic',
    gspread:'precision',grange:'ballistic',cd:'feed',radius:'explosion',projectiles:'multishot',range:'sweep',fan:'sweep'
  };
  const actions={
    force:'impact',pierce:'pierce',pierceHit:'pierce',burn:'burn',chill:'chill',shock:'shock',
    echo:'explosion',splinters:'explosion',nova:'explosion',echoBlast:'explosion',arc:'shock',refill:'feed',
    crew:'crew',mark:'crew',feedCrew:'crew',reloadNext:'feed',push:'impact',pull:'explosion',
    spreadFire:'explosion',spreadIce:'explosion',spreadShock:'explosion',rateShot:'barrage',heatShot:'barrage',
    critShot:'precision',spreadShot:'precision',velocityShot:'ballistic',widthShot:'ballistic',
    meteor:'explosion',vortex:'explosion',fan:'multishot'
  };
  const conditions={
    still:'precision',hot:'barrage',opening:'precision',
    last:'feed',lastKill:'feed',low:'feed',reloadShot:'feed',emptyReload:'feed',full:'feed',
    cycle:'barrage',near:'impact',far:'precision',elite:'impact',boss:'impact',
    crowd:'explosion',critical:'precision',repeat:'impact',double:'impact',crewHit:'crew',
    fire:'burn',ice:'chill',shock:'shock',kill:'impact',direct:'ordnance',rim:'ordnance'
  };
  const fixed={
    burst:['barrage'],multi:['multishot','barrage'],split:['explosion'],pierce:['pierce'],bounce:['explosion','ballistic'],
    explosive:['explosion'],cryo:['chill'],chain:['shock'],range:['ballistic','impact'],
    power:['explosion','impact'],rapid:['barrage'],critical:['precision'],knockback:['impact'],
    proximity:['explosion'],burn:['burn'],frostburst:['explosion','chill'],stun:['shock'],volley:['barrage','multishot'],
    shatter:['chill','impact'],echo:['barrage','explosion'],timerSplit:['explosion'],residue:['burn','explosion'],
    expanding:['ballistic','impact'],colossus:['ballistic'],ramp:['ballistic','impact'],deathNova:['explosion'],
    trigger_early:['feed'],trigger_active:['feed','barrage'],stock_precision:['crew','precision'],
    stock_balanced:['precision'],barrel_fluted:['crew','shock'],barrel_ceramic:['barrage','impact'],
    barrel_lumen:['shock','ballistic'],mag_light:['crew','feed'],mag_surge:['pierce','feed'],
    mag_dense:['pierce','feed'],mag_twin:['multishot','feed'],mag_ram:['shock','impact'],
    mag_base_dash:['multishot'],mag_base_ram:['explosion','shock'],mag_base_pull:['feed','impact'],
    grip_guard:['chill','impact'],grip_lamp:['burn','explosion'],grip_salvage:['feed'],grip_dash:['shock','ballistic'],
    grip_smoke:['chill','feed'],fuse_frost:['explosion','chill']
  };
  const veteranTags={
    triage:['feed','chill'],breachMark:['impact'],reserve:['feed','crew'],
    salvo:['explosion','barrage'],rail:['pierce','precision'],breach:['explosion','impact'],
    cluster:['explosion','ordnance'],siege:['explosion','ordnance'],gravity:['explosion','ordnance'],
    mines:['explosion','ordnance'],salvoAir:['explosion','precision'],drone:['explosion','crew'],grid:['shock','reaction'],
    fireline:['burn','reaction'],whiteout:['chill','reaction'],trail:['precision','impact'],
    bulwark:['explosion','impact'],turret:['feed','barrage']
  };
  const elemental=type=>['burn','chill','shock'].includes(type)?type:null;
  function classify(id,part){
    if(fixed[id])return fixed[id];
    if(part.veteran)return veteranTags[part.veteran.action];
    const scores=new Map();
    const add=(tag,value)=>{if(tag)scores.set(tag,Math.max(value,scores.get(tag)||0));};
    const f=part.forge,d=part.combatData,s=part.stockData,g=part.launcherData,a=part.ailment;
    const grenade=part.kind==='launcher'||part.kind.startsWith('grenade');
    if(grenade)add('ordnance',12);
    if(['nova','echoBlast','meteor','vortex','spreadFire','spreadIce','spreadShock'].includes(f?.action)||['splash','burst'].includes(a?.mode)||['launcher','grenadeAmmo','grenadeFuse'].includes(part.kind)||
      g?.radius||g?.damage||g?.directBonus||f?.stats.some(([key,value])=>['gdmg','radius'].includes(key)&&value>0))add('explosion',13);
    if(part.combo||part.statusOffense||['any','random','cycle'].includes(a?.type))add('reaction',10);
    const element=elemental(part.theme)||elemental(IronStatus.partType(id,part))||elemental(a?.type);
    add(element,11);
    if(f){
      add(actions[f.action],9);
      for(const [key,delta] of f.stats){
        const lower=['reload','cd','spread','gspread','heat'].includes(key);
        if(lower?delta<0:delta>0)add(stats[key],key==='projectiles'?12:8);
      }
      if(f.action)add(conditions[f.tagWhen??f.when],6);
    }
    if(d?.damage||d?.hotDamage||g?.directBonus)add('impact',7);
    if(d?.velocity||d?.width||s?.width||g?.speed||g?.range)add('ballistic',7);
    if(d?.coldPierce)add('pierce',9);
    if(d?.rate>0||s?.heat<1||d?.conduction)add('barrage',7);
    if(d?.crit||d?.spread<1||d?.recovery||s?.crit||s?.spread<1||s?.recovery||part.critStep)add('precision',7);
    if(part.capacityStep>0||part.reloadStep<0||s?.reload<1||g?.cooldown<0)add('feed',7);
    if(part.fragmentStep||g?.radius>1||g?.emberField||g?.pull||g?.shrapnel||g?.aftershock||g?.splitCluster)add('explosion',13);
    if(g?.burn||g?.burnAddon||g?.emberField)add('burn',11);
    if(g?.slow||g?.slowAddon)add('chill',11);
    if(g?.stun)add('shock',11);
    if(!scores.size)add(grenade?'ordnance':['magazine','magazineBase','baseLatch','trigger','triggerContact'].includes(part.kind)?'feed':'precision',1);
    const tags=[...scores].sort((a,b)=>b[1]-a[1]).map(([tag])=>tag);
    if(tags[0]==='explosion'&&tags[1]==='ordnance'&&['burn','chill','shock'].includes(tags[2]))return [tags[0],tags[2]];
    return tags.slice(0,2);
  }

  for(const [id,part] of Object.entries(PARTS)){
    if(part.effect)part.synergies??=classify(id,part);
  }
  const of=id=>PARTS[id]?.synergies||[];
  const available=weapon=>Object.values(tagsForWeapon(weapon)).filter(({id})=>
    Object.entries(PARTS).some(([part,p])=>supports(weapon,part)&&p.synergies?.includes(id)));
  function exclusions(values,weapon){
    if(!(Array.isArray(values)||values instanceof Set))return [];
    if(!(values.length||values.size))return [];
    const tags=new Set(available(weapon).map(t=>t.id));
    return [...new Set(values)].filter(id=>tags.has(id)).slice(0,LIMIT);
  }
  function evaluate(model){
    const counts={},bonuses={},active=[],tags=tagsForWeapon(model.weapon);
    for(const [slot,part] of Object.entries(model.slots)){
      if(!part||!of(part).length||!model.active(slot))continue;
      const lv=Math.max(1,model.level(part,slot)||1);
      for(const tag of of(part))counts[tag]=(counts[tag]||0)+lv;
    }
    for(const [tag,count] of Object.entries(counts)){
      if(!tags[tag])continue;
      const step=activeStep(tags[tag],count);
      if(!step)continue;
      active.push({tag:tags[tag],count,step});
      for(const [key,value] of Object.entries(step.bonus)){
        bonuses[key]=typeof value==='number'?(bonuses[key]||0)+value:value;
      }
    }
    return {counts,bonuses,active};
  }
  function earnedSteps(before,after,weapon){
    return Object.values(tagsForWeapon(weapon)).flatMap(tag=>{
      const prev=before[tag.id]||0,count=after[tag.id]||0,step=activeStep(tag,count);
      if(!step||step.count<=prev)return [];
      const tier=tag.steps.indexOf(step)+1,upgraded=!!activeStep(tag,prev);
      return [{tag,step,tier,upgraded}];
    });
  }
  function chip(tag,label,active=false){
    return `<span class="synergy-chip${active?' synergy-chip-active':''}" style="--tag-color:${tag.color}">${label}</span>`;
  }
  function chips(id,before=null,after=null,previous=null,weapon=null){
    const allowed=weapon?tagsForWeapon(weapon):TAGS;
    return [...new Set([...of(id),...of(previous)])].filter(key=>allowed[key]).map(key=>{
      const tag=allowed[key];
      if(!before)return chip(tag,tag.name);
      const current=before[key]||0,count=after?(after[key]||0):current;
      const label=`${tag.name} ${current===count?'Lv.'+count:'Lv.'+current+' → '+count}`;
      return chip(tag,label,!!activeStep(tag,count));
    }).join('');
  }
  const symbols={
    impact:'◆',precision:'⌖',barrage:'≋',feed:'▤',pierce:'↠',ballistic:'»',
    multishot:'⋮',sweep:'⪨',cleave:'◔',chassis:'⛨',drone:'❖',explosion:'✷',crew:'⋈',ordnance:'✹',burn:'♨',chill:'❄',shock:'ϟ',reaction:'⛓'
  };
  function traitRow(tag,count,detailsId){
    const tier=tag.steps.filter(step=>count>=step.count).length;
    const marks=tag.steps.map((step,i)=>`<b class="${i<tier?'reached':i===tier?'next':''}">${step.count}</b>`).join('');
    return `<button type="button" class="synergy-tracker-row" data-synergy="${tag.id}" data-tier="${tier}" style="--tag-color:${tag.color}"
      aria-label="${tag.name} Lv.${count}${tier===tag.steps.length?' · 최대 단계':''}" aria-controls="${detailsId}" aria-expanded="false">
      <span class="synergy-emblem" aria-hidden="true">${symbols[tag.id]}</span>
      <span class="synergy-row-main"><strong>${tag.name}</strong><span class="synergy-breakpoints" aria-hidden="true">${marks}</span></span>
      <b class="synergy-count" aria-hidden="true">${count}</b>
    </button>`;
  }
  function traitDetails(tag,count,model){
    const active=activeStep(tag,count),next=nextStep(tag,count);
    const parts=Object.entries(model.slots).filter(([slot,id])=>of(id).includes(tag.id)&&model.active(slot)).map(([slot,id])=>({id,lv:Math.max(1,model.level(id,slot)||1)}));
    return `<div class="synergy-inspect-head" style="--tag-color:${tag.color}"><strong>${tag.name} · Lv.${count}</strong><button type="button" data-synergy-close aria-label="시너지 상세 닫기">×</button></div>
      <p>${tag.description}</p><ol class="synergy-effects">${tag.steps.map(step=>{
        const state=step===active?'current':step===next?'next':step.count<count?'reached':'locked';
        const status=step===active?'현재 적용 중':step===next?`${step.count-count}레벨 필요`:'';
        return `<li data-step="${state}"><b>Lv.${step.count}</b><div>${status?`<strong>${status}</strong>`:''}<span>${step.text}</span></div></li>`;
      }).join('')}</ol>
      <div class="synergy-part-label">장착 부품 (레벨 총합)</div><ul class="synergy-contributors">${parts.map(({id,lv})=>`<li>${PARTS[id].name} <b style="color:var(--tag-color)">Lv.${lv}</b></li>`).join('')}</ul>`;
  }
  class Tracker {
    constructor(root){
      this.root=root;
      this.pinned=null;
      this.detailId=null;
      root.addEventListener('click',e=>{
        if(e.target.closest('[data-synergy-close]')){
          const row=root.querySelector(`[data-synergy="${this.detailId}"]`);
          row?.focus({preventScroll:true});
          this.close();
        }else{
          const id=e.target.closest('[data-synergy]')?.dataset.synergy;
          if(id){
            if(this.pinned===id)this.close();
            else{
              this.pinned=id;this.inspect(id);
              this.details?.scrollIntoView({block:'nearest'});
            }
          }
        }
      });
      root.addEventListener('keydown',e=>{
        if(e.code==='Escape'&&this.detailId){
          e.preventDefault();e.stopPropagation();
          root.querySelector(`[data-synergy="${this.detailId}"]`)?.focus({preventScroll:true});
          this.close();
        }else if(e.code==='Space'&&e.target.closest('button')&&!e.repeat){
          e.preventDefault();e.stopPropagation();e.target.closest('button').click();
        }
      });
    }
    render(model){
      const snapshot=model.synergies();
      if(model===this.model&&snapshot===this.snapshot)return;
      if(this.model!==model)this.pinned=null;
      this.model=model;
      this.snapshot=snapshot;
      const {counts}=snapshot;
      this.tags=tagsForWeapon(model.weapon);
      const tags=Object.values(this.tags).filter(tag=>counts[tag.id]).sort((a,b)=>counts[b.id]-counts[a.id]);
      const active=tags.filter(tag=>activeStep(tag,counts[tag.id])).length;
      const {id}=this.root,detailsId=id+'Details';
      const summary=`<strong>장착 시너지</strong><span>활성 ${active}개</span>`;
      const header=`<div class="synergy-panel-heading">${summary}</div>`;
      const rows=tags.length?tags.map(tag=>traitRow(tag,counts[tag.id],detailsId)).join(''):
        '<p class="build-synergy-empty">같은 태그의 부품을 장착·강화해 레벨 총합을 채우면 단계별 효과가 열립니다.</p>';
      this.root.innerHTML=header+`<div class="synergy-tracker-list">${rows}</div><section class="synergy-inspect" id="${detailsId}" aria-label="시너지 상세" hidden></section>`;
      this.details=this.root.querySelector('.synergy-inspect');
      this.detailId=null;
      if(!counts[this.pinned])this.pinned=null;
      if(this.pinned)this.inspect(this.pinned);
    }
    inspect(id){
      if(!this.details||this.detailId===id)return;
      const tag=id?this.tags[id]:null;
      this.detailId=tag?id:null;
      this.details.hidden=!tag;
      this.details.innerHTML=tag?traitDetails(tag,this.snapshot.counts[id],this.model):'';
      for(const row of this.root.querySelectorAll('[data-synergy]')){
        row.setAttribute('aria-expanded',String(row.dataset.synergy===this.detailId));
      }
    }
    close(){
      this.pinned=null;this.inspect(null);
    }
  }
  globalThis.IronSynergy={TAGS,THRESHOLDS,LIMIT,symbols,of,available,exclusions,evaluate,activeStep,nextStep,earnedSteps,chips,tagsForWeapon,maxReachable,auditAll,Tracker};
})();
