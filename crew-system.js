/* Three fixed crew seats, character passives and the twenty-minute campaign. */
(() => {
  'use strict';
  const CHARACTERS=[
    {id:'mira',name:'미라',role:'전투 의무병',color:'#93d9da',gear:'repair',passive:'응급 처치',effect:'초당 체력 1.0 회복 · 처치 시 0.3 회복',stats:{regen:1.0,killRepair:.3},
      quote:'상처는 제가 돌볼게요. 어디에 앉으면 될까요?',thanks:'구해줘서 고마워요. 이제 제가 여러분을 돌볼게요.'},
    {id:'leon',name:'레온',role:'현장 정비사',color:'#e7b76f',gear:'breacher',passive:'부스터 정비',effect:'대시 대기 −25% · 근거리 피해 +14%',stats:{dash:.75,nearDamage:.14},
      quote:'엔진 소리는 괜찮군. 자리를 정해 줘.',thanks:'딱 좋은 때 왔군. 구해줘서 고마워.'},
    {id:'hana',name:'하나',role:'전술 관측병',color:'#bac5f3',gear:'sentinel',passive:'약점 관측',effect:'치명타 확률 +14%p · 보스 피해 +22%',stats:{crit:.14,bossDamage:.22},
      quote:'포위망에 틈이 있어요. 함께 빠져나가죠.',thanks:'구해주셔서 감사해요. 이제 앞길은 제가 살펴볼게요.'},
    {id:'luca',name:'루카',role:'보급 담당관',color:'#b8cfa4',gear:'anchor',passive:'신속 보급',effect:'재장전 −24% · 탄창 +6발',stats:{reload:.76,capacity:6},
      quote:'탄창은 충분해. 내 자리를 골라 줘.',thanks:'살았네. 들러줘서 고마워. 보급은 맡겨.'},
    {id:'jaemin',name:'재민',role:'순찰대 사수',color:'#a6c6db',gear:'triad',passive:'사격 호흡',effect:'연사 +14% · 보스 피해 +18%',stats:{fireRate:1.14,bossDamage:.18},
      quote:'순찰대 재민입니다. 아직 교전할 수 있어요.',thanks:'구해주셔서 감사합니다. 이번엔 제가 엄호하죠.'},
    {id:'nari',name:'나리',role:'기동 정찰병',color:'#8de0d7',gear:'sprint',passive:'기동 엄호',effect:'탄 퍼짐 −18% · 보스전 연사 +22% · 대시 속도 +14%',stats:{spread:.82,bossRate:.22,dashSpeed:.14},
      quote:'바퀴 달린 구원이라니. 자리 하나 있어요?',thanks:'와, 진짜 와줬네요. 고마워요!'},
    {id:'otto',name:'오토',role:'장거리 저격수',color:'#d4c499',gear:'widow',passive:'정밀 관측',effect:'치명타 확률 +12%p · 원거리 피해 +18% · 보스 피해 +24%',stats:{crit:.12,farDamage:.18,bossDamage:.24},
      quote:'멀리 있는 것부터 치울 수 있지.',thanks:'도움 잊지 않겠네. 고맙소.'},
    {id:'sena',name:'세나',role:'돌입 사수',color:'#e0a6b4',gear:'doublefang',passive:'돌입 화력',effect:'재장전 −16% · 근거리 피해 +20%',stats:{reload:.84,nearDamage:.20},
      quote:'가까이 붙은 놈들은 내가 떼어낼게요.',thanks:'늦기 전에 와줘서 고마워요. 이제 화력을 보탤게요.'},
    {id:'iris',name:'아이리스',role:'투척 지원병',color:'#edc982',gear:'frag',passive:'유탄 정리',effect:'유탄 재장전 −24% · 유탄 피해 +20%',stats:{grenadeReload:.76,grenadeDamage:.20},
      quote:'갈 곳만 있으면 제 몫은 할 수 있어요.',thanks:'나까지 태워주다니, 고마워요!'},
    {id:'dante',name:'단테',role:'로켓 사수',color:'#efa88a',gear:'rocket',passive:'공성 조언',effect:'주무기 피해 +16% · 강한 적 피해 +16%',stats:{damage:1.16,eliteDamage:.16},
      quote:'큰 녀석들이 오고 있어. 같이 맞설까?',thanks:'빚졌군. 구해줘서 고마워.'},
    {id:'boris',name:'보리스',role:'중화기 지원병',color:'#dfa977',gear:'bazooka',passive:'중장갑 보강',effect:'받는 피해 −14% · 유탄 반경 +20% · 주무기 피해 +10%',stats:{armor:.86,grenadeRadius:.20,damage:1.10},
      quote:'무거운 짐이 하나 있는데, 괜찮겠나?',thanks:'짐까지 받아줘서 고맙군. 꼭 보답하지.'},
    {id:'mina',name:'미나',role:'장비 기술자',color:'#f2aac9',gear:'mine',passive:'함정 교본',effect:'유탄 반경 +24% · 뒷좌석 속도 +16%',stats:{grenadeRadius:.24,allyRate:1.16},
      quote:'여긴 장비를 펼치면 버틸 수 있어요.',thanks:'고마워요. 챙길 건 제가 잘 챙겨둘게요.'},
    {id:'yuri',name:'유리',role:'화력 관제병',color:'#c5b4ee',gear:'missile',passive:'표적 판독',effect:'치명타 확률 +12%p · 강한 적 피해 +18%',stats:{crit:.12,eliteDamage:.18},
      quote:'신호 확인. 이제 합류해도 될까요?',thanks:'구조 신호를 받아줘서 고마워요. 통신은 맡겨요.'},
    {id:'rin',name:'린',role:'드론 운용사',color:'#a0e6bf',gear:'drone',passive:'엄호 신호',effect:'뒷좌석 작동 속도 +22% · 상태이상 적 피해 +16%',stats:{allyRate:1.22,statusDamage:.16},
      quote:'위에서 보니 이쪽은 아직 길이 있어요.',thanks:'구해줘서 고마워요. 위쪽도 제가 지켜볼게요.'},
    {id:'kane',name:'케인',role:'전력 기술병',color:'#c2b2fc',gear:'arc',passive:'고압 안정화',effect:'집탄 회복 +28% · 연사 +12% · 상태이상 적 피해 +14%',stats:{recovery:1.28,fireRate:1.12,statusDamage:.14},
      quote:'전력이 아직 남았어. 자리만 알려줘.',thanks:'와줘서 고마워. 이젠 함께 버티자.'},
    {id:'morgan',name:'모건',role:'방재 기술자',color:'#eba579',gear:'thermal',passive:'추진 열압',effect:'탄속 +22% · 주무기 피해 +12% · 상태이상 적 피해 +16%',stats:{velocity:1.22,damage:1.12,statusDamage:.16},
      quote:'아직 움직일 힘은 있어. 태워줄래?',thanks:'구해줘서 고마워. 남은 힘은 너희한테 쓸게.'},
    {id:'sora',name:'소라',role:'냉각 장비 담당',color:'#a9e2f1',gear:'cryo',passive:'냉각 순환',effect:'대시 대기 −18% · 집탄 회복 +20% · 상태이상 적 피해 +18%',stats:{dash:.82,recovery:1.20,statusDamage:.18},
      quote:'쫓아오는 속도를 늦출 수 있어요.',thanks:'여기까지 와줘서 고마워요. 우리 같이 나가요.'},
    {id:'jin',name:'진',role:'표적 관측병',color:'#dbc791',gear:'mark',passive:'사격 유도',effect:'치명타 확률 +14%p · 탄 퍼짐 −12% · 원거리 피해 +16%',stats:{crit:.14,spread:.88,farDamage:.16},
      quote:'위험한 놈부터 짚어줄 수 있어요.',thanks:'구조 감사합니다. 다음 표적은 제가 알려드리죠.'},
    {id:'yuna',name:'유나',role:'방벽 기사',color:'#efd18c',gear:'barrier',passive:'철벽 반격',effect:'받는 피해 −15% · 근거리 피해 +20% · 저체력 회복 +1.2',stats:{armor:.85,nearDamage:.20,lowRegen:1.2},
      quote:'방벽 장비는 멀쩡해요. 같이 쓸래요?',thanks:'구해줘서 고마워요. 이번에는 제가 지켜줄게요.'},
    {id:'rowan',name:'로언',role:'자동포 정비사',color:'#b5cf9e',gear:'turret',passive:'급탄 정비',effect:'재장전 −14% · 연사 +12% · 뒷좌석 속도 +14%',stats:{reload:.86,fireRate:1.12,allyRate:1.14},
      quote:'걸어서 달아나는 건 이제 지긋지긋하군.',thanks:'자리를 내줘서 고맙군. 뒤는 맡겨.'}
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
    return 'assets/crew/'+person.id+'.png?v=3';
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
      waves:t<60?2:t<240?3+Math.floor(ramp*3):6+Math.floor(Math.min(t,1199)/300),
      interval:t<60?1.05-t*(.17/60):t<240?.88-ramp*.3:Math.max(.28,.58-(t-240)*.00031)
    };
  }
  function enemyForm(kind,time){const d=difficulty(time);return {...d,hp:kind==='roller'?1:d.hp*(kind==='boss'?.31:.5),size:kind==='boss'?1+d.tier*.06:kind==='roller'?1:d.size};}
  const appearance=id=>APPEARANCE[id]||APPEARANCE.mira;
  globalThis.IronCrew={CHARACTERS,SEATS,MAX_LEVEL,character,appearance,playerAppearance:PLAYER_APPEARANCE,portrait,loadout,level,passive,statsFor,milestones,pose,dialog,cargoReward};
  globalThis.IronCampaign={RUN_SECONDS,FIRST_RESCUE,RESCUE_INTERVAL,BOSS_TIMES,difficulty,enemyForm};
})();
