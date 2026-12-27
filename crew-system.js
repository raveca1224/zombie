/* Three fixed crew seats, character passives and the twenty-minute campaign. */
(() => {
  'use strict';
  const CHARACTERS=[
    {id:'mira',name:'미라',role:'덕테이프 야전 간호사',color:'#93d9da',gear:'repair',passive:'빨간약 응급처치',effect:'초당 체력 1.0 회복 · 처치 시 0.3 회복',stats:{regen:1.0,killRepair:.3},
      quote:'어머, 긁혔네요? 가만 계세요, 빨간약 한 통 붓고 덕테이프로 감아드릴게요!',thanks:'구해줘서 고마워요! 고무장갑 꼈으니 이제 차든 사람이든 다 고쳐줄게요!'},
    {id:'leon',name:'레온',role:'동네 카센터 사장님',color:'#e7b76f',gear:'breacher',passive:'스패너 충격 정비',effect:'대시 대기 −25% · 근거리 피해 +14%',stats:{dash:.75,nearDamage:.14},
      quote:'어이, 엔진에서 잡소리 나네? 일단 파이프렌치로 세 대 때려보자고!',thanks:'딱 맞게 왔군! 공임비는 무료로 해줄 테니 좀비나 실컷 밟고 다니자고!'},
    {id:'hana',name:'하나',role:'중2병 첩보 스나이퍼',color:'#bac5f3',gear:'sentinel',passive:'스카우터 약점 스캔',effect:'치명타 확률 +14%p · 보스 피해 +22%',stats:{crit:.14,bossDamage:.22},
      quote:'크큭… 코드네임 [붉은 혜성], 합류를 허가한다. 내 스카우터가 전투력을 측정했다…!',thanks:'운명의 톱니바퀴가 맞물렸군… 아니, 구해줘서 고맙다는 뜻이야! 오해 마!'},
    {id:'luca',name:'루카',role:'마감세일 사재기왕',color:'#b8cfa4',gear:'anchor',passive:'1+1 보급 챙기기',effect:'재장전 −24% · 탄창 +6발',stats:{reload:.76,capacity:6},
      quote:'잠깐! 두루마리 휴지 30롤이랑 반값 통조림 먼저 싣고 출발하자고!',thanks:'살았다! 이거 유통기한 3일 지난 건데, 공짜니까 일단 챙겨 둬!'},
    {id:'jaemin',name:'재민',role:'형광조끼 자율방범대장',color:'#a6c6db',gear:'triad',passive:'호루라기 질서 유지',effect:'연사 +14% · 보스 피해 +18%',stats:{fireRate:1.14,bossDamage:.18},
      quote:'삐이익—!! 거기 좀비들, 야간 무단횡단 금지입니다! 전부 줄 서세요!',thanks:'신고 접수하고 출동해 주셔서 감사합니다! 오늘 방범 순찰 같이 돌죠!'},
    {id:'nari',name:'나리',role:'삼선 추리닝 백수 러너',color:'#8de0d7',gear:'sprint',passive:'출근 없는 질주 본능',effect:'탄 퍼짐 −18% · 보스전 연사 +22% · 대시 속도 +14%',stats:{spread:.82,bossRate:.22,dashSpeed:.14},
      quote:'와아! 종말 와서 월요일 출근 안 해도 된다! 추리닝 바람으로 달려볼까?!',thanks:'히히, 차 태워줘서 고마워요! 워크맨 볼륨 최대로 올리고 가보자고!'},
    {id:'otto',name:'오토',role:'강태공 낚시꾼 저격수',color:'#d4c499',gear:'widow',passive:'월척 기다리기',effect:'치명타 확률 +12%p · 원거리 피해 +18% · 보스 피해 +24%',stats:{crit:.12,farDamage:.18,bossDamage:.24},
      quote:'허허, 저기 멀리 덩치 큰 월척이 한 마리 떴구먼. 찌 올릴 때까지 기다려 보세.',thanks:'어이구 고맙네. 구해준 답례로 제일 큰 놈 대가리부터 낚아 올려 주지.'},
    {id:'sena',name:'세나',role:'분노의 프라이팬 셰프',color:'#e0a6b4',gear:'doublefang',passive:'주방 출입금지',effect:'재장전 −16% · 근거리 피해 +20%',stats:{reload:.84,nearDamage:.20},
      quote:'내 냉장고 삼겹살 훔쳐 먹은 좀비 누구야?! 프라이팬으로 다져버릴 거야!',thanks:'고마워요! 가까이 오는 놈들은 내가 샷건이랑 무쇠 팬으로 볶아드릴게요!'},
    {id:'iris',name:'아이리스',role:'홈런 폭죽 야구소녀',color:'#edc982',gear:'frag',passive:'9회말 끝내기 투구',effect:'유탄 재장전 −24% · 유탄 피해 +20%',stats:{grenadeReload:.76,grenadeDamage:.20},
      quote:'스트라이크 존 확인! 스마일 수류탄 초구 직구로 꽂아 넣습니다—!!',thanks:'세이프!! 태워줘서 고마워요! 이제부터 만루 홈런 폭죽 파티 시작이에요!'},
    {id:'dante',name:'단테',role:'80년대 람보 빙의남',color:'#efa88a',gear:'rocket',passive:'액션영화 주인공 보정',effect:'주무기 피해 +16% · 강한 적 피해 +16%',stats:{damage:1.16,eliteDamage:.16},
      quote:'흥… 폭발은 절대 뒤돌아보지 않는다. 카메라 돌고 있나? 지금이 클라이맥스다.',thanks:'놈들은 건드리지 말아야 할 남자를 건드렸다… 아, 선글라스 떨어졌네. 고맙다!'},
    {id:'boris',name:'보리스',role:'목욕탕 수건 근육 거한',color:'#dfa977',gear:'bazooka',passive:'냉탕·온탕 맷집',effect:'받는 피해 −14% · 유탄 반경 +20% · 주무기 피해 +10%',stats:{armor:.86,grenadeRadius:.20,damage:1.10},
      quote:'으음, 이 사태 끝나면 뜨끈한 열탕에 몸 담그고 바나나우유 한 병 마시고 싶군…',thanks:'고맙네 친구! 여기 내 분홍 수건이랑 바주카 좀 같이 실어도 되겠나?'},
    {id:'mina',name:'미나',role:'고양이귀 겜순이 폭탄마',color:'#f2aac9',gear:'mine',passive:'지뢰 리듬게임 풀콤보',effect:'유탄 반경 +24% · 뒷좌석 속도 +16%',stats:{grenadeRadius:.24,allyRate:1.16},
      quote:'구독과 좋아요~ 오늘의 챌린지! 고양이 스티커 지뢰로 좀비 100연쇄 터뜨리기!',thanks:'우와 버스 태워주셔서 감사합니당! 지금부터 빡겜 모드 켤게요 냥!'},
    {id:'yuri',name:'유리',role:'야근 콜센터 미사일 관제사',color:'#c5b4ee',gear:'missile',passive:'카페인 과다 복용',effect:'치명타 확률 +12%p · 강한 적 피해 +18%',stats:{crit:.12,eliteDamage:.18},
      quote:'네~ 고객님, 요청하신 유도 미사일 폭격 지금 즉시 발사 처리 도와드리겠습니다~',thanks:'구출 감사드립니다… 일단 아아 한 모금만 마시고 포괄임금제 분노를 쏴드릴게요.'},
    {id:'rin',name:'린',role:'드론 로켓배달 라이더',color:'#a0e6bf',gear:'drone',passive:'총알 배송 시스템',effect:'뒷좌석 작동 속도 +22% · 상태이상 적 피해 +16%',stats:{allyRate:1.22,statusDamage:.16},
      quote:'딩동! 좀비님 머리 위로 폭탄 특급 배달 왔습니다~ 리뷰 별 5개 부탁드려요!',thanks:'태워주셔서 감사해요! 배달통 안 식게 위쪽 하늘은 제 드론이 싹 정리할게요!'},
    {id:'kane',name:'케인',role:'감전 헤어 미친 과학자',color:'#c2b2fc',gear:'arc',passive:'자가 감전 과충전',effect:'집탄 회복 +28% · 연사 +12% · 상태이상 적 피해 +14%',stats:{recovery:1.28,fireRate:1.12,statusDamage:.14},
      quote:'크하하! 머리가 삐죽 섰다고? 이건 12V 배터리 패션이다! 만지면 찌릿할 걸?!',thanks:'오오, 완벽한 이동식 실험실이군! 내 자동차 배터리 점퍼선 좀 꽂아도 되지?!'},
    {id:'morgan',name:'모건',role:'캠핑 바비큐 불멍 아재',color:'#eba579',gear:'thermal',passive:'미디엄 레어 화력 조절',effect:'탄속 +22% · 주무기 피해 +12% · 상태이상 적 피해 +16%',stats:{velocity:1.22,damage:1.12,statusDamage:.16},
      quote:'어허, 불 조절이 생명이야! 좀비는 바싹 웰던으로, 삼겹살은 노릇하게!',thanks:'고마워! 이따 쉬는 시간에 내 화염방사기로 마시멜로 구워 줄게!'},
    {id:'sora',name:'소라',role:'수면안대 귀차니즘 냉각천재',color:'#a9e2f1',gear:'cryo',passive:'이불 밖은 위험해',effect:'대시 대기 −18% · 집탄 회복 +20% · 상태이상 적 피해 +18%',stats:{dash:.82,recovery:1.20,statusDamage:.18},
      quote:'하암… 이불 밖은 너무 시끄럽네요. 다 얼려버리면 조용히 잘 수 있겠죠…?',thanks:'태워주셔서 감사해요… 에어컨 틀어드릴 테니까 좀 덜 흔들리게 운전해 주세요…'},
    {id:'jin',name:'진',role:'사탕 무는 느와르 탐정',color:'#dbc791',gear:'mark',passive:'범인은 이 안에 있다',effect:'치명타 확률 +14%p · 탄 퍼짐 −12% · 원거리 피해 +16%',stats:{crit:.14,spread:.88,farDamage:.16},
      quote:'흠… 이 비린내, 이 발자국… 틀림없어. 범인은 좀비다. (딸기맛 사탕을 굴리며)',thanks:'운명의 의뢰인이 나타났군. 보수는 딸기맛 막대사탕 한 봉지면 충분하다.'},
    {id:'yuna',name:'유나',role:'STOP 표지판 도로 성기사',color:'#efd18c',gear:'barrier',passive:'일시정지(STOP)의 성물',effect:'받는 피해 −15% · 근거리 피해 +20% · 저체력 회복 +1.2',stats:{armor:.85,nearDamage:.20,lowRegen:1.2},
      quote:'물러서라 사악한 망자들이여! 이 신성한 [STOP] 표지판 앞에서 멈추어라!!',thanks:'그대의 용기에 경의를 표하노라! 내 안전모와 방패로 그대의 등 뒤를 수호하리라!'},
    {id:'rowan',name:'로언',role:'TV 리모컨 자동포 영감',color:'#b5cf9e',gear:'turret',passive:'채널 돌리기 자동사격',effect:'재장전 −14% · 연사 +12% · 뒷좌석 속도 +14%',stats:{reload:.86,fireRate:1.12,allyRate:1.14},
      quote:'요즘 것들은 총도 직접 쏘더구먼. 난 TV 만능 리모컨 음소거 버튼으로 끝내네!',thanks:'어이구 다리 아파 죽겠네. 자, 리모컨 건전지 새 거로 갈았으니 밟아 보게!'}
  ];
  const look=(fit,gear,coat,vest,trim,hair,shade,skin,pants)=>({fit,gear,coat,vest,trim,hair,shade,skin,pants});
  const APPEARANCE={
    mira:look(.91,'medic','#556573','#367c79','#98d6cf','#e1e3ec','#a4adbe','#f0c9ba','#3e4f5d'),
    leon:look(1.16,'hood','#c68232','#584c45','#f2bd63','#302824','#58413a','#bc8869','#574f44'),
    hana:look(.89,'visor','#3a4e78','#293952','#758cb8','#141c35','#4f6094','#e8c2b7','#343d5d'),
    luca:look(1.02,'scarf','#62684d','#7d8057','#b9b585','#a0613e','#d19060','#e3b49a','#4b5242'),
    jaemin:look(1.02,'scarf','#687883','#475968','#b6cad8','#1f2633','#596475','#e2bda3','#465765'),
    nari:look(.86,'braid','#4a4e8b','#313e66','#74ddd0','#37a39d','#82e2d3','#e9bfad','#393d61'),
    otto:look(1,'aviator','#947e59','#685d49','#d5c3a0','#d1d6d6','#969fac','#e0bb9f','#655943'),
    sena:look(.95,'swept','#8d4b63','#4d4359','#d78ca3','#e9cd8c','#bca574','#edbfac','#58415b'),
    iris:look(1,'curls','#b89548','#5a5a62','#efd380','#2a2427','#684638','#ad7656','#4d4743'),
    dante:look(1.06,'bandanna','#596270','#4b4c58','#d8997d','#29292f','#59565a','#cca186','#42484d'),
    boris:look(1.24,'beard','#ad6d47','#69584a','#e3ac81','#604039','#9a6653','#dfaf9b','#615045'),
    mina:look(.86,'headset','#a16989','#5a485e','#e6a8c5','#4f2e52','#f27fb8','#f1c2b4','#5c4661'),
    yuri:look(.94,'goggles','#596193','#3d476b','#b6a7eb','#e3dedf','#b1aec7','#e4bdb2','#494671'),
    rin:look(.86,'braid','#4a6f7b','#32485d','#a5deb4','#223943','#a4d88d','#e3b8a2','#3c5667'),
    kane:look(1.08,'goggles','#3f405e','#332d45','#a993f6','#25242e','#5d5268','#a87455','#363247'),
    morgan:look(1.02,'aviator','#625d56','#49494d','#eda46c','#b18a52','#cfac72','#cd9c7e','#554e49'),
    sora:look(.9,'scarf','#456e91','#47758d','#c2f1f6','#8ab8d4','#c4e6f4','#edc4b6','#476b86'),
    jin:look(1.02,'visor','#666c50','#4b554c','#adba95','#292e33','#646e6f','#dbb198','#4e5346'),
    yuna:look(.95,'headset','#a28c65','#6f6955','#f0c772','#bd774f','#eaa875','#edbea3','#695746'),
    rowan:look(1.15,'beard','#657258','#576453','#b5c79c','#a5aaa7','#d0d1c4','#d4ac96','#535b4c')
  };
  const PLAYER_APPEARANCE=look(1,'commander','#33475b','#26323f','#eab863','#232833','#4f5f75','#e8c4aa','#333b47');
  const MAX_LEVEL=16;
  const SEATS=[
    {id:'rearLeft',name:'왼쪽 뒷좌석',side:-1,x:-35,y:-14},
    {id:'rearRight',name:'오른쪽 뒷좌석',side:1,x:-35,y:14},
    {id:'front',name:'조수석',side:0,x:13,y:15}
  ];
  const character=id=>CHARACTERS.find(c=>c.id===id)||CHARACTERS[0];
  const portrait=id=>{
    const person=character(id);
    return 'assets/crew/'+person.id+'.png?v=12';
  };
  const loadout=id=>IronCrewGear.GEAR[character(id).gear];
  const basePassives={
    regen:0,dash:1,crit:0,reload:1,fireRate:1,spread:1,velocity:1,damage:1,armor:1,magnet:1,vision:0,allyRate:1,recovery:1,grenadeReload:1,
    nearDamage:0,farDamage:0,statusDamage:0,eliteDamage:0,lowRegen:0,reloadRepair:0,killRepair:0,pickupRepair:0,
    capacity:0,dashAmmo:0,dashPierce:0,dashSpeed:0,grenadeRadius:0,grenadeDamage:0,grenadeStun:0,bossDamage:0,bossRate:0
  };
  const level=npc=>Math.max(1,Math.min(MAX_LEVEL,Math.floor(npc.level)||1));
  const passiveRanks=new Map();
  function passiveAt(id,rank){
    const key=id+'/'+rank;
    if(!passiveRanks.has(key)){
      const stats={...basePassives};
      for(const [name,value] of Object.entries(character(id).stats)){
        const base=basePassives[name];
        stats[name]=rank===1?value:base+(value-base)*(1+.07*(rank-1));
      }
      const perks=globalThis.IronCrewPerks?.bonuses(character(id).gear,rank,true)||{};
      for(const [name,value] of Object.entries(perks))stats[name]+=value;
      for(const name of ['reload','dash','armor','grenadeReload','spread'])stats[name]=Math.max(.4,stats[name]);
      passiveRanks.set(key,Object.freeze(stats));
    }
    return passiveRanks.get(key);
  }
  function passive(crew){
    const passenger=crew.find(n=>n.seat==='front');
    return passenger?passiveAt(passenger.characterId,level(passenger)):basePassives;
  }
  const passiveLabels={regen:'초당 체력 회복',killRepair:'처치 시 회복',lowRegen:'저체력 초당 회복',capacity:'탄창 증가',dash:'대시 대기 감소',dashSpeed:'대시 속도 증가',crit:'치명타 확률 증가',reload:'재장전 단축',fireRate:'연사 증가',spread:'탄 퍼짐 감소',velocity:'탄속 증가',damage:'주무기 피해 증가',nearDamage:'근거리 피해 증가',farDamage:'원거리 피해 증가',armor:'받는 피해 감소',magnet:'회수 반경 증가',eliteDamage:'강한 적 피해 증가',statusDamage:'상태이상 적 피해 증가',grenadeRadius:'유탄 범위 증가',grenadeDamage:'유탄 피해 증가',allyRate:'뒷좌석 속도 증가',recovery:'집탄 회복 증가',grenadeReload:'유탄 재장전 단축',bossDamage:'보스 피해 증가',bossRate:'보스전 연사 증가'};
  const compact=value=>Number(value.toFixed(1));
  function passiveStats(id,rank){
    const stats=passiveAt(id,rank);
    return Object.keys(character(id).stats).map(name=>{
      const value=Math.abs(stats[name]-basePassives[name]);
      const formatted=['regen','killRepair','lowRegen'].includes(name)?compact(value)+' HP':name==='capacity'?Math.round(value)+'발':compact(value*100)+(name==='crit'?'%p':'%');
      return [passiveLabels[name]||name,formatted];
    });
  }
  function milestones(npc){
    return IronCrewPerks.perks(character(npc.characterId).gear,npc.seat==='front');
  }
  function statsFor(npc,rank=level(npc)){
    if(npc.seat==='front')return passiveStats(npc.characterId,rank);
    return IronCrewGear.upgradeStats(IronCrewGear.ranked(npc.weapon,rank));
  }
  function pose(vehicle,seat){
    const {x,y}=SEATS.find(s=>s.id===seat)||SEATS[2],h=vehicle.hull;
    return {x:vehicle.x+x*Math.cos(h)-y*Math.sin(h),y:vehicle.y+x*Math.sin(h)+y*Math.cos(h)};
  }
  function seatIcon(selected,crew){return `<svg viewBox="0 0 80 92" aria-hidden="true"><path d="M15 15 22 5h36l7 10v65l-7 7H22l-7-7Z" fill="#263747" stroke="#7b91a3" stroke-width="2"/><path d="M23 17h34v17H23Z" fill="#152532" stroke="#678ba3"/>${[[18,48,'rearLeft'],[45,48,'rearRight'],[45,22,'front']].map(([x,y,id])=>`<rect x="${x}" y="${y}" width="17" height="21" rx="3" fill="${id===selected?'#f3bc62':crew.some(n=>n.seat===id)?'#5f7b87':'#15212c'}" stroke="${id===selected?'#ffe6b0':'#849aa9'}"/>`).join('')}</svg>`;}
  function cargoReward(xpNeeded,paid){
    return {xp:Math.max(7,Math.ceil(xpNeeded*.2)),credits:paid?15:0};
  }
  function dialog(rescue,crew,reward,cargoStatus={used:0,capacity:2}){
    const c=character(rescue.characterId),gear=loadout(c.id);
    const seats=SEATS.map((seat,i)=>{
      const occupied=crew.find(n=>n.seat===seat.id),front=seat.id==='front';
      const description=occupied?character(occupied.characterId).name+' 탑승 중':front?c.passive+' · '+c.effect:gear.name;
      const detail=occupied?'사용할 수 없는 좌석':front?'조수석 패시브 활성화':gear.desc||IronCrewGear.modeLabel(gear)+' · 자동 사격';
      return `<button class="crew-seat-choice" data-crew-seat="${seat.id}" ${occupied?'disabled':''}>${seatIcon(seat.id,crew)}<span class="crew-seat-copy"><strong>${seat.name}</strong><span>${description}</span><small>${detail}</small></span><kbd>${i+1}</kbd></button>`;
    }).join('');
    const cargo=`<button class="crew-seat-choice crew-cargo-choice" id="stowRescue" ${cargoStatus.used>=cargoStatus.capacity?'disabled':''}><span class="crew-cargo-icon" aria-hidden="true">▣</span><span class="crew-seat-copy"><strong>짐칸에 태우기 · ${cargoStatus.used}/${cargoStatus.capacity}</strong><span>구조 보상 · +${reward.xp} XP${reward.credits?` · +${reward.credits} C`:''}</span><small>${cargoStatus.used>=cargoStatus.capacity?'짐칸이 가득 찼습니다.':'기지까지 안전하게 데려갑니다.'}</small></span><kbd>4</kbd></button>`;
    return `<div class="crew-dialog" style="--crew-accent:${c.color}"><figure class="crew-portrait"><img src="${portrait(c.id)}" alt="${c.name} 캐릭터 일러스트"><figcaption><small>${c.role}</small><strong>${c.name}</strong><span>${gear.name}</span></figcaption></figure><section class="crew-conversation"><p class="crew-eyebrow">생존자 조우 · 승무원 ${crew.length} / 3</p><h2 id="modalTitle">생존자를 구조하세요.</h2><p class="crew-quote">“${c.quote}”</p><div class="crew-seat-choices">${seats}${cargo}</div><p class="crew-placement-note">뒷좌석은 전용 장비, 조수석은 패시브로 지원합니다.</p><button class="crew-later" id="deferRescue">지금은 지나가기 <kbd>ESC</kbd></button></section></div>`;
  }
  const RUN_SECONDS=1200,FIRST_RESCUE=30,RESCUE_INTERVAL=[120,180],BOSS_TIMES=[240,480,720,960];
  function difficulty(time){
    const t=Math.max(0,Math.min(RUN_SECONDS,time)),tier=Math.min(3,Math.floor(t/300)),factor=[1,1.35,2,3.1][tier];
    const late=Math.max(0,(t-300)/(RUN_SECONDS-300)),ramp=Math.max(0,Math.min(1,(t-60)/180));
    return {
      tier,name:['격리 구역','진화 개체','장갑 변이','최종 포위'][tier],
      hp:(1+t/420)*factor*(1+.64*late**1.5),
      size:[1,1.1,1.23,1.38][tier],speed:1+.26*t/RUN_SECONDS,
      waves:2*(t<60?2:t<240?3+Math.floor(ramp*3):6+Math.floor(Math.min(t,1199)/300)),
      interval:t<60?1.05-t*(.17/60):t<240?.88-ramp*.3:Math.max(.28,.58-(t-240)*.00031)
    };
  }
  function enemyHpScale(time){
    // Steady, escalating HP curve from 0:00 -> 10:00 (600s: ~3.6x time mult on top of 14x stronger normal zombie tiers!), continuing smoothly past 10m
    const p10=Math.max(0,Math.min(1,time/600));
    const overtime=Math.max(0,(time-600)/600);
    return 1+2.6*(p10**1.35)+overtime*2.2;
  }
  function expectedPlayerDps(time){
    const m=Math.max(0,time)/60;
    return 160*(1+.25*m+.075*m*m+.0115*m*m*m);
  }
  function bossHp(time,finale=false){
    return Math.round(expectedPlayerDps(time)*(finale?35:30));
  }
  function enemyForm(kind,time){
    const d=difficulty(time),hpMult=enemyHpScale(time);
    return {
      ...d,
      hp:kind==='roller'?2:d.hp*(kind==='boss'?.46:.74*hpMult),
      size:kind==='boss'?1+d.tier*.06:kind==='roller'?1:d.size
    };
  }
  const appearance=id=>APPEARANCE[id]||APPEARANCE.mira;
  globalThis.IronCrew={CHARACTERS,SEATS,MAX_LEVEL,character,appearance,playerAppearance:PLAYER_APPEARANCE,portrait,loadout,level,passive,statsFor,milestones,pose,dialog,cargoReward};
  globalThis.IronCampaign={RUN_SECONDS,FIRST_RESCUE,RESCUE_INTERVAL,BOSS_TIMES,difficulty,enemyHpScale,expectedPlayerDps,bossHp,enemyForm};
})();
