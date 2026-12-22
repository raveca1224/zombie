(() => {
  'use strict';
  const EVENTS=[
    {
      id:'toolkit',title:'봉인된 정비 키트',
      script:'상자 안쪽에 순찰대의 공구와 검수표가 붙어 있다. 차량이 다시 움직이기 전에 한 곳을 손볼 수 있다.',
      quip:'"규정집은 찢어서 기름 닦는 데 썼다. 망치랑 덕트테이프면 충분해."',
      choices:['exchange','upgrade','damage']
    },
    {
      id:'recorder',title:'마지막 전투 기록',
      script:'정찰차에서 떼어 낸 기록기가 켜진다. 화면에는 가까스로 살아남은 사수의 부품 조합과 탄착 기록이 남아 있다.',
      quip:'"전임 사수의 마지막 유언: 조준하지 마, 그냥 다 날려버려."',
      choices:['synergy','upgrade','spread']
    },
    {
      id:'feedBench',title:'휴대용 급탄 시험대',
      script:'고정쇠를 풀자 교환용 급탄 부품과 조정 공구가 나온다. 시험대에 지금 쓰는 총의 탄창을 물린다.',
      quip:'"급탄 불량? 발로 두 번 차면 귀신같이 들어간다."',
      choices:['ammo','capacity','reload']
    },
    {
      id:'shift',title:'교대조의 비상 상자',
      script:'덮개에 “다음 교대조에 인계”라는 메모가 끼워져 있다. 남은 장비 한 묶음을 우리 차량에 쓸 수 있다.',
      quip:'"다음 교대조? 미안하지만 오늘 밤 주인공은 우리다."',
      choices:['crew','exchange','hull']
    },
    {
      id:'rangeCard',title:'빗물에 젖은 영점표',
      script:'방수 봉투 안의 표적에는 같은 거리를 여러 번 쏜 흔적이 있다. 가장자리에 총을 어떻게 조정했는지 적혀 있다.',
      quip:'"영점 따위 10미터 밖이면 어차피 대충 맞는다."',
      choices:['precision','rate','velocity']
    },
    {
      id:'repairNotes',title:'복귀 전 점검',
      script:'상자 속 정비 일지에는 돌아온 차량들의 고장 부위가 적혀 있다. 마지막 장에는 다음 운행 전 꼭 고치라는 표시가 세 개 남아 있다.',
      quip:'"정비사가 절대 건드리지 말라는 부품 3개에 빨간 별표가 쳐져 있다."',
      choices:['synergy','hull','reload']
    }
  ];
  const TUNING={
    damage:{title:'격발부 조정',detail:'주무기 피해량 +8%',quip:'"안전장치를 뜯어냈다. 어차피 쏠 놈들뿐이다."',apply:vehicle=>{vehicle.damage*=1.08;}},
    spread:{title:'조준축 교정',detail:'탄 퍼짐 12% 감소',quip:'"휘어진 총열을 바이스로 두드려 폈다. 의외로 잘 맞는다."',apply:vehicle=>{vehicle.eventSpread*=.88;}},
    width:{title:'대구경 탄자 조정',detail:'탄환 크기 기본값의 18% 증가',quip:'"총알이 안 들어가면 망치로 두들겨 넣으면 된다."',apply:vehicle=>{vehicle.eventWidth+=.18;}},
    capacity:{
      title:'탄창 여유 확보',detail:vehicle=>`탄창 용량 +${capacityBonus(vehicle)}발`,
      quip:'"탄창 두 개를 덕트테이프로 감았다. 투박하지만 낭만 있지."',
      apply:vehicle=>{vehicle.eventCapacity+=capacityBonus(vehicle);}
    },
    reload:{title:'급탄부 정비',detail:'재장전 시간 12% 감소',quip:'"윤활유 대신 엔진오일을 부었다. 굉음이 나지만 장전은 번개 같다."',apply:vehicle=>{vehicle.eventReload*=.88;}},
    hull:{
      title:'차체 보강',detail:'최대 내구도와 현재 내구도 +6',
      quip:'"폐차장 철판을 용접했다. 미관은 포기했지만 좀비 뼈는 잘 부순다."',
      apply:vehicle=>{vehicle.maxHp+=6;vehicle.hp+=6;}
    },
    rate:{title:'작동 간격 조정',detail:'연사 속도 +8%',quip:'"연사 리미터 스프링을 잘라냈다. 손가락만 대도 탄막이다."',apply:vehicle=>{vehicle.rate*=1.08;}},
    velocity:{title:'탄도 교정',detail:'탄속 +12%',quip:'"화약을 규정치의 두 배로 채웠다. 반동은 팔 힘으로 버텨라."',apply:vehicle=>{vehicle.velocity*=1.12;}}
  };
  const capacityBonus=vehicle=>vehicle.weapon.id==='shotgun'?1:vehicle.weapon.id==='pistol'?2:5;
  const fallback={
    exchange:['damage','velocity'],upgrade:['rate','reload'],synergy:['spread','damage'],
    ammo:['rate','velocity'],precision:['spread','damage'],crew:['reload','spread']
  };
  const ammoSlots=new Set(['magazine','magazineBase',...IronArmory.AMMO_SLOTS]);

  function draw(seen,random=Math.random){
    let available=EVENTS.filter(event=>!seen.has(event.id));
    if(!available.length){
      const last=[...seen].at(-1);
      available=EVENTS.filter(event=>event.id!==last);
      seen.clear();
    }
    const event=available[Math.floor(random()*available.length)];
    seen.add(event.id);
    return event;
  }

  function synergyExchanges(armory,entries){
    const before=armory.synergies().counts;
    const scored=entries.map(entry=>{
      const after=armory.preview(entry.slot,entry.id,entry.rank).synergies().counts;
      const gains=IronSynergy.earnedSteps(before,after).length;
      const losses=IronSynergy.earnedSteps(after,before).length;
      return {entry,score:gains-losses};
    });
    const best=Math.max(0,...scored.map(row=>row.score));
    return scored.filter(row=>row.score===best).map(row=>row.entry);
  }

  function options(event,armory,vehicle,companions,random=Math.random){
    const usedParts=new Set(),usedTuning=new Set();
    const exchanges=Object.keys(armory.layout).flatMap(slot=>armory.exchangeOptions(slot));
    const upgrades=armory.rewardEntries(Object.values(armory.slots).filter(Boolean))
      .filter(({id,slot})=>armory.slots[slot]===id)
      .map(({id,slot})=>({id,slot,rank:armory.level(id,slot)+1}));
    const roll=pool=>IronRarity.draw(pool.filter(entry=>!usedParts.has(entry.id)),1,{luck:vehicle.career.luck,random})[0];
    const forWeapon=key=>key==='spread'&&armory.weapon==='pistol'?'width':armory.weapon==='shotgun'&&(key==='capacity'||key==='reload')?(key==='capacity'?'damage':'velocity'):armory.weapon==='chainsaw'&&['spread','capacity','reload','velocity'].includes(key)?({spread:'damage',capacity:'rate',reload:'hull',velocity:'rate'}[key]):key;
    const reserved=event.choices.filter(key=>TUNING[key]).map(forWeapon);
    const tuning=key=>{
      const {title,detail,quip,apply}=TUNING[key];
      usedTuning.add(key);
      return {kind:'tuning',key,title,detail:typeof detail==='function'?detail(vehicle):detail,quip,apply};
    };
    return event.choices.map(kind=>{
      if(TUNING[kind])return tuning(forWeapon(kind));
      if(kind==='crew'){
        const npc=companions.filter(npc=>IronCrew.level(npc)<IronCrew.MAX_LEVEL)
          .sort((a,b)=>IronCrew.level(a)-IronCrew.level(b))[0];
        if(npc){
          const rank=IronCrew.level(npc)+1;
          const perk=IronCrew.milestones(npc).find(stage=>stage.level===rank);
          const name=IronCrew.character(npc.characterId).name;
          return {
            kind:'crew',title:'승무원 현장 훈련',npc,
            detail:`${name} Lv.${rank-1} → Lv.${rank}${perk?' · '+perk.name+' 해금':''}`,
            quip:'"교본은 버려! 쏘고, 또 쏘고, 움직이는 건 다 쏴!"'
          };
        }
      }else{
        const offered=exchanges.filter(entry=>!usedParts.has(entry.id));
        let part;
        if(kind==='upgrade')part=roll(upgrades);
        else if(kind==='ammo')part=roll(offered.filter(entry=>ammoSlots.has(entry.slot)))||
          roll(upgrades.filter(entry=>ammoSlots.has(entry.slot)));
        else if(kind==='precision')part=roll(offered.filter(entry=>IronSynergy.of(entry.id).includes('precision')));
        else if(kind==='synergy')part=roll(synergyExchanges(armory,offered));
        else part=roll(offered);
        if(part){
          usedParts.add(part.id);
          const syn=IronSynergy.of(part.id)[0];
          const quip=globalThis.IronRambo?`"${IronRambo.synergyQuip(syn)}"`:'"현장 즉석 마개조 완료. 보증 기간은 지금 만료됐다."';
          return {...part,kind:'part',title:IronArmory.PARTS[part.id].name,quip};
        }
      }
      const key=[...fallback[kind],...Object.keys(TUNING)].map(forWeapon)
        .find(key=>!usedTuning.has(key)&&!reserved.includes(key));
      return tuning(key);
    });
  }
  globalThis.IronBossEvents={draw,options};
})();
