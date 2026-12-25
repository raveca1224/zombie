/* Attachment families, their shared bonuses, and the per-sortie draft filter. */
(() => {
  'use strict';
  const {PARTS,SLOTS,supports,maxRank,number,percent}=IronArmory;
  const LIMIT=3,THRESHOLDS=[4,8,13,18];
  const attachmentThresholds={multishot:[4,8,12]};
  const effectText={
    // 1) 직격 — TFT 처형자 / 단두대
    guillotine:p=>`${p.prism?'✦ 프리즘 [단두대 심판]: ':''}체력 ${percent(p.threshold)}↓ 적 황금 단두대 표식 · 타격 시 즉시 처형${p.wave?` + 처형 파동(${percent(p.waveDmg)})`:''}${p.cross?' + 거대 십자 참격':''}`,
    heavySlam:p=>`${p.hits}타마다 대지 분쇄 충격파 (반경 ${p.radius} · ${percent(p.damage)})${p.shred?' · 방어 파쇄':''}`,
    elite:n=>`보스·강한 적 피해 +${percent(n)}`,
    // 2) 정밀 — TFT 저격수 / 위성 조준
    weakMark:p=>`치명타 시 붉은 저격 표식(${p.duration}초 · 받는 피해 +${percent(p.bonus)})`,
    critSeeker:p=>`치명타 시 유도 저격탄 ${p.count}발 자동 발사 (${percent(p.damage)})`,
    orbitalSniper:p=>`${p.prism?'✦ 프리즘 [궤도 저격망]: ':''}${number(p.cooldown)}초마다 강적 ${p.targets}체 궤도 레이저 락온 → 천공 포격(${percent(p.damage)})`,
    width:n=>`탄환 크기 +${percent(n)}`,
    // 3) 속사 — TFT 결투가 / 오버드라이브
    duelist:p=>`사격마다 가속 중첩(최대 ${p.max} · 스택당 연사+${percent(p.perRate)}, 이속+${percent(p.perMove)})${p.hyper?' · 풀스택 황금 하이퍼 모드!':''}`,
    bulletStorm:p=>`${p.prism?'✦ 프리즘 [불릿 타임 폭주]: ':''}${p.every}발마다 네온 예광탄 ${p.count}발 부채꼴 난사 (${percent(p.damage)})`,
    meleeFlurry:p=>`${p.prism?'✦ 프리즘 [광속 폭풍 연참]: ':''}${p.every}회마다 고속 추가 절단 ${p.hits||1}연참 (${percent(p.damage)})`,
    // 4) 급탄 — TFT 시간술사 / 크로노 탄창
    reloadNova:p=>`${p.prism?'✦ 프리즘 [크로노 탄창]: ':''}재장전 시 360° 은빛 관통 노바 ${p.count}발(${percent(p.damage)})${p.haste?` · 연사 +${percent(p.haste)}`:''}${p.stasis?` · 주변 ${number(p.stasis)}초 시간 정지!`:''}`,
    killRefill:n=>`처치 시 ${percent(n)} 확률 탄창 2발 즉시 리필`,
    lastMega:n=>`탄창 마지막 발 초대형 크로노 메가샷 (피해 ×${number(1+n)})`,
    // 5) 관통 — TFT 레이저단 / 오메가 레일건
    pierce:n=>`관통 +${n}`,
    pierceRamp:n=>`관통할 때마다 피해 +${percent(n)} 눈덩이 증폭`,
    railBeam:p=>`${p.prism?'✦ 프리즘 [오메가 레일캐논]: ':''}${p.every}발마다 직선 에메랄드 레일 빔${p.tri?' 3갈래':''}(${percent(p.damage)})${p.wall?' + 잔류 레이저 장벽':''}${p.omega?' + 경로 감전·폭발':''}`,
    // 6) 탄도 — TFT 중력자 / 행성탄
    velocity:n=>`탄속 +${percent(n)}`,
    wakePull:n=>`비행 궤적 주변 적을 안쪽으로 흡인(반경 ${n})`,
    sonicBoom:p=>`${p.prism?'✦ 프리즘 [행성 붕괴탄]: ':''}${p.every}발마다 ${p.blackhole?'블랙홀 ':''}음속 폭발 (반경 ${p.radius} · ${percent(p.damage)})`,
    // 7) 동시 사격 — TFT 탄막 지옥 / 유도 미사일
    projectiles:IronArmory.projectileText,
    homingVolley:p=>`${p.prism?'✦ 프리즘 [탄막 지옥]: ':''}${p.every}발마다 민트 유도 미사일 ${p.count}발 자동 발사 (${percent(p.damage)})`,
    // 8) 광역 — TFT 쓰나미 파동
    fan:n=>`확산각 +${percent(n)}`,
    range:n=>`사거리 +${percent(n)}`,
    sweepWave:p=>`${p.prism?'✦ 프리즘 [쓰나미 파동포]: ':''}${p.every}발마다 ${p.full360?'360° 전방위 ':''}청록 초승달 소탕파 ${p.count}발 (${percent(p.damage)})${p.pierce?' · 관통':''}`,
    // 9) 거대 참격 — TFT 검성 / 톱날 검기
    cleaveRange:n=>`절단 사거리 +${percent(n)}`,
    cleaveArc:n=>`휘두름 각도 +${percent(n)}`,
    cleaveWave:p=>`${p.every}회마다 사거리 +${percent(p.reachMult-1)} 거대 검기 파동 투사 (${percent(p.damage)})`,
    cleaveSpin:p=>`${p.prism?'✦ 프리즘 [천하무쌍 검기폭풍]: ':''}${p.every}회마다 ${p.double?'2연속 ':''}360° 초광역 대절단 (${percent(p.damage)})${p.orbitSaws?` + 상시 회전 검기 톱날 ${p.orbitSaws}기!`:''}`,
    // 10) 돌격 차체 — TFT 저거너트 / 공성 전차
    hullMove:n=>`차체 이동속도 +${percent(n)}`,
    hullDashCd:n=>`돌진 쿨타임 −${percent(n)}`,
    hullArmor:n=>`받는 피해 −${percent(n)}`,
    chassisCharge:p=>`${p.prism?'✦ 프리즘 [불침 공성 전차]: ':''}청색 강철 방벽 오라 · 돌진 충격파(반경 ${p.radius} · ${percent(p.damage)}) + 방벽 +${p.shield}${p.omega?' + 주행 상시 압사':''}${p.spikes?' + 3초마다 스파이크 폭격!':''}`,
    // 11) 드론 — TFT 캐리어 / 피규어 함대
    synergyDrone:p=>`★ 특수 기함 피규어 [${p.name}] ${p.desc}`,
    droneOverdrive:p=>`사격 시 전 드론 과부하 연사 +${percent(p.bonus)}`,
    droneReinforce:p=>`처치·재장전 시 긴급 요격기 +${p.count}기 사출`,
    droneArmada:p=>`✦ 프리즘 [황금 아르마다 폭격]: ${number(p.cooldown)}초마다 전 함대 화면 전역 황금 일제 폭격!`,
    // 12) 폭발 — TFT 포병대 / 핵연쇄 기폭
    explosionRadius:n=>`폭발 반경 +${percent(n)}`,
    pulse:p=>`${p.hits}타마다 화염 충격 폭발 (반경 ${p.radius} · ${percent(p.damage)})`,
    shatterBurst:p=>`폭발 시 사방 화염 파편 ${p.count}발 분산 (${percent(p.damage)})`,
    clusterBombs:p=>`폭발 시 연쇄 집속 자탄 ${p.count}발 2차 기폭 (${percent(p.damage)})`,
    nukeStrike:p=>`✦ 프리즘 [핵연쇄 초토화]: ${number(p.cooldown)}초마다 적 밀집지에 대형 핵미사일 낙하!`,
    // 13) 협공 — TFT 빌지워터 / 총사령관
    crewFocusMark:()=>'직격 적에 청색 지휘 표식 · 뒷좌석 집중 사격',
    crewTempo:n=>`치명타·처치 시 뒷좌석 쿨타임 ${number(n)}초 단축`,
    crewBarrage:p=>`${p.prism?'✦ 프리즘 [총사령관 일제 폭격]: ':''}${number(p.cooldown)}초마다 뒷좌석 전원 과충전 일제 포화(피해 +${percent(p.bonus)})${p.airstrike?` + 지원 포격 ${p.airstrike}연발 낙하!`:''}`,
    // 14) 유탄 — TFT 융단폭격 포병
    grenadeRadius:n=>`유탄 반경 +${percent(n)}`,
    grenadeNapalm:n=>`유탄 착탄 시 ${number(n)}초 불타는 네이팜 지대 생성`,
    extraGrenades:n=>`유탄 발사 시 추가 자탄 유탄 +${n}발 동시 투하`,
    autoBarrage:p=>`${p.prism?'✦ 프리즘 [융단폭격 사령부]: ':''}${number(p.cooldown)}초마다 적 밀집지에 소이 유탄 ${p.count}발 자동 유도 폭격!`,
    // 15) 화상 — TFT 지옥불 / 태양 유성
    infernoPillar:p=>`화상 적 처치 시 화염 기둥 폭발 (반경 ${p.radius} · ${percent(p.damage)}) + 불장판`,
    fireTrail:p=>`주행 중 차량 뒤에 화염 궤적 불장판 자동 생성`,
    fireMeteor:p=>`${p.prism?'✦ 프리즘 [태양 붕괴 지옥불]: ':''}${number(p.cooldown)}초마다 거대 화염 유성 ${p.count}발 낙하${p.sunAura?' + 상시 태양 연소 오라!':''}`,
    // 16) 냉기 — TFT 서리 군주 / 절대영도
    frost:p=>`냉기 적 처치 시 주변 빙결 확산 + 얼음 파편 ${p.shards||5}발 사출`,
    frostAura:p=>`차량 주위 서리 눈보라 영역 (반경 ${p.radius} · 접근 적 자동 감속·빙결)`,
    deepFreeze:p=>`${p.prism?'✦ 프리즘 [절대영도 빙하기]: ':''}${number(p.cooldown)}초마다 주변 적 ${number(p.duration)}초 완전 빙결 석화 + 처치 시 쇄빙 폭발!`,
    // 17) 감전 — TFT 폭풍술사 / 테슬라 폭풍
    arc:p=>`감전 적 타격 시 연쇄 번개 ${p.targets}체 (${percent(p.damage)})`,
    thunderDrop:p=>`감전 시 하늘에서 수직 벼락 ${p.count}발 낙하 (${percent(p.damage)})`,
    teslaAura:p=>`${p.prism?'✦ 프리즘 [뇌신의 폭풍 영역]: ':''}차량 테슬라 코일 오라 (${number(p.cooldown)}초마다 주변 ${p.targets}체 자동 번개${p.storm?' + 6연발 뇌우 낙뢰!':''})`,
    // 18) 상태 연계 — TFT 공허 / 삼원소 특이점
    relay:p=>`2중 상태이상 적 타격 시 주변 ${p.targets}체로 상태이상 전염 + 원소 파동`,
    singularity:p=>`${p.prism?'✦ 프리즘 [삼원소 대붕괴 특이점]: ':''}2중 상태이상 시 흡인 블랙홀(반경 ${p.radius} · ${percent(p.damage)})${p.tri?' + 3원소 동시 폭파·초신성!':''}`,
    elementOrbs:p=>`차량 주위 화·냉·전 3원소 오브 ${p.count}기 회전 (접촉 적에게 원소 자동 부여)`
  };
  const definitions=[
    ['impact','직격','#f5b762','TFT 처형자 컨셉: 황금 단두대 즉시 처형과 대지 분쇄 충격파로 전장을 압도합니다.',
      {guillotine:{threshold:.18,wave:false}},
      {guillotine:{threshold:.24,wave:false},heavySlam:{hits:5,radius:120,damage:1.55,shred:false},elite:.25},
      {guillotine:{threshold:.30,wave:true,waveDmg:1.35},heavySlam:{hits:4,radius:145,damage:2.05,shred:true},elite:.45},
      {guillotine:{threshold:.36,wave:true,waveDmg:2.10,cross:true,prism:true},heavySlam:{hits:3,radius:170,damage:2.75,shred:true},elite:.70}],
    ['precision','정밀','#7bf5cf','TFT 저격수 컨셉: 붉은 조준 표식, 유도 저격탄, 하늘에서 내리꽂히는 위성 궤도 포격!',
      {weakMark:{duration:3,bonus:.22},critSeeker:{count:1,damage:1.05,cooldown:.65}},
      {weakMark:{duration:3.5,bonus:.28},critSeeker:{count:1,damage:1.30,cooldown:.50},orbitalSniper:{cooldown:4.2,targets:1,damage:3.2}},
      {weakMark:{duration:4,bonus:.35},critSeeker:{count:2,damage:1.55,cooldown:.40},orbitalSniper:{cooldown:2.8,targets:2,damage:4.2}},
      {weakMark:{duration:5,bonus:.45},critSeeker:{count:3,damage:1.90,cooldown:.30},orbitalSniper:{cooldown:1.7,targets:4,damage:5.4,prism:true}}],
    ['barrage','속사','#ffe066','TFT 결투가 컨셉: 사격할수록 차량 황금 가속 링이 차오르며 네온 탄막 폭풍으로 폭주합니다.',
      {duelist:{max:10,perRate:.035,perMove:.015}},
      {duelist:{max:16,perRate:.04,perMove:.018},bulletStorm:{every:5,count:3,damage:.70}},
      {duelist:{max:22,perRate:.045,perMove:.02,hyper:true},bulletStorm:{every:4,count:5,damage:.90}},
      {duelist:{max:30,perRate:.05,perMove:.022,hyper:true},bulletStorm:{every:3,count:7,damage:1.15,prism:true}}],
    ['feed','급탄','#a8d8ff','TFT 시간술사 컨셉: 재장전이 360° 은빛 노바와 광역 시간 정지를 여는 필살기로 변합니다.',
      {reloadNova:{count:8,damage:1.15,haste:0}},
      {reloadNova:{count:12,damage:1.45,haste:.28},killRefill:.15},
      {reloadNova:{count:16,damage:1.80,haste:.40,stasis:1.3},killRefill:.22,lastMega:.85},
      {reloadNova:{count:24,damage:2.35,haste:.55,stasis:2.1,prism:true},killRefill:.30,lastMega:1.40}],
    ['pierce','관통','#9ef59a','TFT 레이저단 컨셉: 화면 끝까지 꿰뚫는 네온 에메랄드 레일 빔과 잔류 레이저 장벽!',
      {pierce:1,railBeam:{every:5,damage:1.9,width:24,omega:false}},
      {pierce:2,pierceRamp:.25,railBeam:{every:4,damage:2.5,width:32,omega:false}},
      {pierce:3,pierceRamp:.38,railBeam:{every:3,damage:3.2,width:38,wall:true,omega:false}},
      {pierce:5,pierceRamp:.55,railBeam:{every:2,damage:4.2,width:46,wall:true,tri:true,omega:true,prism:true}}],
    ['ballistic','탄도','#8ce0ff','TFT 중력자 컨셉: 거대 발광 행성탄이 적을 끌어당기며 음속 블랙홀 붕괴를 일으킵니다.',
      {velocity:.22,width:.85,wakePull:82},
      {velocity:.38,width:1.75,wakePull:110,sonicBoom:{every:4,radius:125,damage:1.40}},
      {velocity:.56,width:3.00,wakePull:138,sonicBoom:{every:3,radius:155,damage:1.95}},
      {velocity:.78,width:4.80,wakePull:170,sonicBoom:{every:2,radius:190,damage:2.65,blackhole:true,prism:true}}],
    ['multishot','동시 사격','#7ef2cc','TFT 탄막 지옥 컨셉: 다발 탄막과 곡선 궤도 민트 유도 미사일이 전장을 가득 채웁니다.',
      {projectiles:1,homingVolley:{every:4,count:2,damage:.85}},
      {projectiles:2,homingVolley:{every:3,count:4,damage:1.10}},
      {projectiles:4,homingVolley:{every:2,count:6,damage:1.45,prism:true}}],
    ['sweep','광역','#5ef0e0','TFT 쓰나미 컨셉: 청록 초승달 파동이 전방과 전방위 화면을 물결처럼 쓸어버립니다.',
      {fan:.28,range:.26,sweepWave:{every:4,count:5,rangeBoost:.35,damage:1.05,pierce:false}},
      {fan:.52,range:.48,sweepWave:{every:3,count:8,rangeBoost:.55,damage:1.35,pierce:false}},
      {fan:.78,range:.72,sweepWave:{every:2,count:11,rangeBoost:.75,damage:1.70,pierce:true}},
      {fan:1.10,range:1.05,sweepWave:{every:2,count:16,rangeBoost:1.05,damage:2.20,pierce:true,full360:true,prism:true}}],
    ['cleave','거대 참격','#ff9e54','TFT 검성 컨셉: 화염 검기 투사, 360° 대절단, 차량 주위 상시 회전 검기 톱날!',
      {cleaveRange:.25,cleaveArc:.20,cleaveWave:{every:4,reachMult:1.45,damage:1.25}},
      {cleaveRange:.50,cleaveArc:.38,cleaveWave:{every:3,reachMult:1.65,damage:1.65}},
      {cleaveRange:.80,cleaveArc:.58,cleaveSpin:{every:2,reachMult:1.35,damage:1.90}},
      {cleaveRange:1.15,cleaveArc:.85,cleaveSpin:{every:2,reachMult:1.55,damage:2.45,double:true,orbitSaws:3,prism:true}}],
    ['chassis','돌격 차체','#76d4ff','TFT 공성 전차 컨셉: 강철 방벽 오라, 돌진 충격파, 주행만으로 적을 압사하는 이동 요새!',
      {hullMove:.12,hullDashCd:.16,chassisCharge:{radius:110,damage:1.20,shield:8,omega:false}},
      {hullMove:.22,hullDashCd:.28,hullArmor:.15,chassisCharge:{radius:140,damage:1.65,shield:14,omega:false}},
      {hullMove:.32,hullDashCd:.38,hullArmor:.24,chassisCharge:{radius:170,damage:2.15,shield:20,omega:true}},
      {hullMove:.45,hullDashCd:.50,hullArmor:.34,chassisCharge:{radius:210,damage:2.85,shield:28,omega:true,spikes:true,prism:true}}],
    ['drone','드론','#7ce8ff','TFT 캐리어 함대 컨셉: 스타워즈·스타크래프트·건담 피규어 기함이 4단계로 진화해 화면을 지배합니다.',
      {synergyDrone:{tier:1,name:'Mk.I 프로토스 인터셉터 피규어',count:2,desc:'2기 출격 (황금·청색 인터셉터 · 트윈 펄스)'}},
      {synergyDrone:{tier:2,name:'Mk.II X-윙 편대장 피규어',count:3,desc:'3기 진화 (X자 쌍익 파이터 · 3점사+어뢰)'},droneOverdrive:{bonus:.45,duration:1.6}},
      {synergyDrone:{tier:3,name:'Mk.III 뉴건담 핀 판넬 기함 피규어',count:3,desc:'3기 진화 (건프라+회전 판넬 · 관통 메가 빔)'},droneOverdrive:{bonus:.60,duration:1.9},droneReinforce:{count:3,duration:6}},
      {synergyDrone:{tier:4,name:'Mk.IV 황금 캐리어 모선 피규어',count:5,desc:'초대형 황금 캐리어 1기+인터셉터 4기 (화면 전역 폭격!)'},droneOverdrive:{bonus:.85,duration:2.4},droneReinforce:{count:5,duration:7},droneArmada:{cooldown:3.2,damage:2.6,twin:true}}],
    ['explosion','폭발','#ff8e6b','TFT 포병대 컨셉: 연쇄 파편, 2차 집속 자탄, 하늘에서 떨어지는 대형 핵미사일까지!',
      {explosionRadius:.20,pulse:{hits:4,radius:108,damage:.75},shatterBurst:{count:4,damage:.55}},
      {explosionRadius:.34,pulse:{hits:3,radius:128,damage:.95},shatterBurst:{count:6,damage:.72},clusterBombs:{count:3,damage:.58,radius:65,cooldown:.70}},
      {explosionRadius:.48,pulse:{hits:2,radius:148,damage:1.15},shatterBurst:{count:8,damage:.88},clusterBombs:{count:4,damage:.72,radius:76,cooldown:.52}},
      {explosionRadius:.64,pulse:{hits:2,radius:175,damage:1.40},shatterBurst:{count:10,damage:1.05},clusterBombs:{count:6,damage:.88,radius:86,cooldown:.38},nukeStrike:{cooldown:4.8,radius:215,damage:4.2}}],
    ['crew','협공','#90b8ff','TFT 총사령관 컨셉: 전술 링크 광선, 뒷좌석 일제 과충전 포화, 공중 지원 포격 낙하!',
      {crewFocusMark:true,crewBarrage:{cooldown:6.5,bonus:.45}},
      {crewFocusMark:true,crewTempo:.45,crewBarrage:{cooldown:5.0,bonus:.65}},
      {crewFocusMark:true,crewTempo:.70,crewBarrage:{cooldown:3.8,bonus:.85,airstrike:2}},
      {crewFocusMark:true,crewTempo:1.00,crewBarrage:{cooldown:2.6,bonus:1.25,airstrike:5,prism:true}}],
    ['ordnance','유탄','#f2b068','TFT 융단폭격 컨셉: 착탄 네이팜 불바다, 다연장 자탄, 자동 유도 융단폭격 사령부!',
      {grenadeRadius:.26,grenadeNapalm:2.8},
      {grenadeRadius:.42,grenadeNapalm:3.5,extraGrenades:1},
      {grenadeRadius:.56,grenadeNapalm:4.2,extraGrenades:2,autoBarrage:{cooldown:4.8,count:2,damage:2.2}},
      {grenadeRadius:.72,grenadeNapalm:5.2,extraGrenades:4,autoBarrage:{cooldown:3.0,count:4,damage:3.0,prism:true}}],
    ['burn','화상','#ff8647','TFT 지옥불 컨셉: 화염 기둥, 주행 화염 궤적, 하늘에서 쏟아지는 거대 화염 유성과 태양 오라!',
      {infernoPillar:{radius:105,damage:1.35,cooldown:.85}},
      {infernoPillar:{radius:130,damage:1.85,cooldown:.65},fireTrail:{radius:54,dps:.75}},
      {infernoPillar:{radius:155,damage:2.40,cooldown:.48},fireTrail:{radius:68,dps:1.05},fireMeteor:{cooldown:3.4,count:1,radius:125,damage:3.2}},
      {infernoPillar:{radius:185,damage:3.10,cooldown:.35},fireTrail:{radius:82,dps:1.40},fireMeteor:{cooldown:1.9,count:3,radius:145,damage:4.0,sunAura:true,prism:true}}],
    ['chill','냉기','#82ebff','TFT 서리 군주 컨셉: 빙결 확산 파편, 차량 주위 눈보라 영역, 광역 석화 빙하기!',
      {frost:{radius:115,targets:4,duration:2.4,slow:.45,cooldown:1.1,shards:5,shardDmg:.90}},
      {frost:{radius:135,targets:5,duration:2.7,slow:.52,cooldown:.85,shards:7,shardDmg:1.15},frostAura:{radius:145,slow:.48}},
      {frost:{radius:155,targets:6,duration:3.0,slow:.58,cooldown:.65,shards:10,shardDmg:1.45},frostAura:{radius:175,slow:.55},deepFreeze:{cooldown:4.2,radius:230,duration:1.7,shatterDmg:1.8}},
      {frost:{radius:185,targets:8,duration:3.4,slow:.65,cooldown:.45,shards:14,shardDmg:1.85},frostAura:{radius:215,slow:.64},deepFreeze:{cooldown:2.8,radius:295,duration:2.3,shatterDmg:2.6,prism:true}}],
    ['shock','감전','#caa6ff','TFT 폭풍술사 컨셉: 연쇄 번개, 차량 고압 테슬라 코일 오라, 화면 전역 수직 뇌우 낙뢰!',
      {arc:{radius:150,targets:3,damage:.58,cooldown:.95},thunderDrop:{count:1,radius:72,damage:1.40,cooldown:1.3}},
      {arc:{radius:172,targets:4,damage:.75,cooldown:.75},thunderDrop:{count:2,radius:86,damage:1.85,cooldown:1.0},teslaAura:{cooldown:1.8,targets:3,damage:1.35}},
      {arc:{radius:195,targets:5,damage:.95,cooldown:.58},thunderDrop:{count:4,radius:100,damage:2.35,cooldown:.80},teslaAura:{cooldown:1.2,targets:4,damage:1.85}},
      {arc:{radius:225,targets:6,damage:1.20,cooldown:.42},thunderDrop:{count:6,radius:118,damage:3.00,cooldown:.55},teslaAura:{cooldown:.85,targets:5,damage:2.45,storm:true,prism:true}}],
    ['reaction','상태 연계','#e39eff','TFT 공허 특이점 컨셉: 원소 전염, 흡인 블랙홀, 차량 주위 회전 3원소 오브와 초신성 붕괴!',
      {relay:{radius:140,targets:3,cooldown:1.1,waveDmg:.85}},
      {relay:{radius:165,targets:4,cooldown:.85,waveDmg:1.15},singularity:{radius:140,damage:1.80,cooldown:1.45,tri:false}},
      {relay:{radius:190,targets:5,cooldown:.65,waveDmg:1.50},singularity:{radius:168,damage:2.35,cooldown:1.10,tri:false},elementOrbs:{count:3,radius:118,damage:1.10}},
      {relay:{radius:220,targets:6,cooldown:.48,waveDmg:1.95},singularity:{radius:210,damage:3.30,cooldown:.78,tri:true,prism:true},elementOrbs:{count:6,radius:138,damage:1.65}}]
  ];
  const APEX_KEYS=['guillotine','heavySlam','orbitalSniper','critSeeker','bulletStorm','reloadNova','railBeam','sonicBoom','shatterBurst','homingVolley','sweepWave','cleaveWave','cleaveSpin','chassisCharge','droneOverdrive','droneReinforce','droneArmada','meleeFlurry','clusterBombs','nukeStrike','crewBarrage','extraGrenades','autoBarrage','infernoPillar','fireMeteor','deepFreeze','thunderDrop','teslaAura','singularity','elementOrbs'];
  function compileSteps(upgrades,thresholds=THRESHOLDS){
    let bonus={};
    return upgrades.map((upgrade,index)=>{
      bonus={...bonus,...upgrade};
      const effects=Object.entries(bonus).map(([key,value])=>effectText[key]?effectText[key](value):'').filter(Boolean);
      const apex=index===upgrades.length-1||Object.keys(upgrade).some(k=>APEX_KEYS.includes(k));
      return {count:thresholds[index],bonus,effects,text:effects.join(' · '),apex,prismatic:index===upgrades.length-1};
    });
  }
  const TAGS=Object.fromEntries(definitions.map(([id,name,color,description,...upgrades])=>
    [id,{id,name,color,description,steps:compileSteps(upgrades,attachmentThresholds[id])}]));
  const pistolTags=Object.fromEntries(Object.entries({
    ...TAGS,
    precision:{...TAGS.precision,description:'TFT 저격수 컨셉: 탄환 거대화 + 붉은 저격 표식·유도 저격탄·천공 궤도 레이저 포격!',
      steps:compileSteps([
        {width:.50,weakMark:{duration:3,bonus:.22},critSeeker:{count:1,damage:1.05,cooldown:.65}},
        {width:1.10,weakMark:{duration:3.5,bonus:.28},critSeeker:{count:1,damage:1.30,cooldown:.50},orbitalSniper:{cooldown:4.2,targets:1,damage:3.2}},
        {width:1.85,weakMark:{duration:4,bonus:.35},critSeeker:{count:2,damage:1.55,cooldown:.40},orbitalSniper:{cooldown:2.8,targets:2,damage:4.2}},
        {width:3.00,weakMark:{duration:5,bonus:.45},critSeeker:{count:3,damage:1.90,cooldown:.30},orbitalSniper:{cooldown:1.7,targets:4,damage:5.4,prism:true}}
      ])},
    barrage:{...TAGS.barrage,description:'TFT 결투가 컨셉: 사격마다 황금 가속 링 중첩 + 네온 예광탄 폭풍으로 폭주합니다.',
      steps:compileSteps([
        {duelist:{max:10,perRate:.035,perMove:.015}},
        {duelist:{max:16,perRate:.04,perMove:.018},bulletStorm:{every:4,count:3,damage:.72}},
        {duelist:{max:22,perRate:.045,perMove:.02,hyper:true},bulletStorm:{every:3,count:5,damage:.95}},
        {duelist:{max:30,perRate:.05,perMove:.022,hyper:true},bulletStorm:{every:3,count:7,damage:1.20,prism:true}}
      ])}
  }).filter(([id])=>!['cleave','chassis','shock','reaction','burn','chill','sweep','ordnance'].includes(id)));
  const shotgunTags=Object.fromEntries(Object.entries(TAGS).filter(([id])=>id!=='feed'&&id!=='ordnance'&&id!=='cleave'&&id!=='chassis'&&id!=='drone'));
  const chainsawTags=Object.fromEntries(Object.entries(TAGS).filter(([id])=>!['pierce','feed','ordnance','ballistic','multishot','sweep','drone'].includes(id)));
  chainsawTags.precision={...TAGS.precision,description:'TFT 저격수 컨셉: 절단 치명타 표식·유도 검기탄·하늘에서 내리꽂히는 궤도 레이저 포격!',
    steps:compileSteps([
      {weakMark:{duration:3,bonus:.24},critSeeker:{count:1,damage:1.15,cooldown:.60}},
      {weakMark:{duration:3.5,bonus:.30},critSeeker:{count:1,damage:1.40,cooldown:.46},orbitalSniper:{cooldown:4.0,targets:1,damage:3.4}},
      {weakMark:{duration:4,bonus:.38},critSeeker:{count:2,damage:1.68,cooldown:.36},orbitalSniper:{cooldown:2.6,targets:2,damage:4.4}},
      {weakMark:{duration:5,bonus:.48},critSeeker:{count:3,damage:2.05,cooldown:.28},orbitalSniper:{cooldown:1.6,targets:4,damage:5.6,prism:true}}
    ])};
  chainsawTags.barrage={...TAGS.barrage,description:'TFT 결투가 컨셉: 휘두를수록 황금 가속 링 중첩 + 광속 추가 연참 폭풍!',
    steps:compileSteps([
      {duelist:{max:10,perRate:.04,perMove:.018}},
      {duelist:{max:16,perRate:.045,perMove:.02},meleeFlurry:{every:4,damage:.75,hits:1}},
      {duelist:{max:22,perRate:.05,perMove:.022,hyper:true},meleeFlurry:{every:3,damage:.95,hits:1}},
      {duelist:{max:30,perRate:.055,perMove:.025,hyper:true},meleeFlurry:{every:2,damage:1.15,hits:2,prism:true}}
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
    const ratios=stepCount===3?[.34,.67,1]:[.22,.45,.72,1];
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
