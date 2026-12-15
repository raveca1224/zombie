/* Persistent quest and rescue-item data. The active expedition keeps its own tally. */
(() => {
  'use strict';
  const ITEMS={
    cell:{name:'잔류 전력셀',color:'#ecbd63',shape:'M6 6h11v13H6zM9 4h5v2m-2 2-3 4h3l-1 4 4-5h-3z'},
    coil:{name:'수신 코일',color:'#75c7bd',shape:'M4 16h3l3-8h4l3 8h3M8 16h8M9 13h6M10 10h4'},
    data:{name:'기록 모듈',color:'#aebbf6',shape:'M6 6h12v12H6zM9 9h6v6H9zM9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3'},
    metal:{name:'재생 합금편',color:'#ed9e78',shape:'M5 10l9-5 5 5-2 8-9 2-4-4zM7 11l7-4 3 4-2 5-6 2-3-3z'},
    filter:{name:'정화 카트리지',color:'#b1ce8b',shape:'M6 5h12v2H6zm1 2h10v10H7zm-1 10h12v2H6zM10 9v6m4-6v6'}
  };
  const MAIN=[
    {id:'dark_relay',xp:55,title:'침묵한 중계기',speech:'격리벽 너머에서 매일 같은 시각에 신호가 끊겨요. 생존자에게서 받은 물품이면 중계기에 임시 전력을 공급할 수 있습니다.',count:2,credits:20,after:'중계기가 켜지고 끊긴 목소리 하나가 들립니다. “아직 여기 사람이 있어요.”'},
    {id:'broken_call',xp:65,title:'잡음 속 호출',speech:'구조 신호에 다른 음성이 겹쳐요. 전력셀이나 수신 코일, 기록 모듈을 모으고 파형을 분리해 봐요.',types:['cell','coil','data'],count:2,credits:30,after:'잡음이 걷히며 지하 배수로 쪽 구조 좌표가 남았습니다. 이쪽에서 먼저 응답을 보내야 해요.'},
    {id:'answer_back',xp:85,title:'러스트벨트의 응답',speech:'차량 유도등과 보행자용 신호기를 함께 돌리면 안전한 길을 표시할 수 있어요. 장비를 고칠 회수품을 가져와 주세요.',count:3,credits:45,weaponReward:'소총 해금',after:'러스트벨트의 호출에 순찰대가 응답했습니다. 이제 출격 준비에서 소총을 선택할 수 있습니다.'}
  ];
  const SIDE=[
    {id:'workbench_stock',xp:40,title:'정비반의 공구함',speech:'들어오는 차량이 늘었는데, 정비대에는 판재 한 장도 아쉬워요. 재생 합금편이나 정화 카트리지를 가져다주세요.',types:['metal','filter'],count:2,credits:18,after:'정비대에 부품을 정리했어요. 다음 차량도 손볼 수 있겠습니다.'},
    {id:'corridor_lamps',xp:45,title:'귀환등을 켜 주세요',speech:'귀환 골목의 가로등이 꺼져 있습니다. 잔류 전력셀이나 수신 코일을 가져오면 등부터 붙여 볼게요.',types:['cell','coil'],count:2,credits:22,after:'귀환등이 켜졌습니다. 골목 끝에서도 러스트벨트가 보이겠어요.'}
  ];
  const contacts=globalThis.IronContacts?.CONTACTS||{},FAVORS=Object.values(contacts).map(c=>c.quest);
  const rifleContacts=new Set(['hana','mina','yuri','rin','kane','morgan','sora']);
  const coastContacts=new Set(['mira','leon','sena','iris','dante','boris','jin','yuna']);
  const needsReturn=id=>rifleContacts.has(id)||coastContacts.has(id);
  const canVisit=(base,id)=>!needsReturn(id)||base?.memory?.[id]?.returned===true;
  const rifleUnlocked=base=>base.quests.answer_back==='done';
  function canMeet(base,id){
    if(rifleContacts.has(id))return rifleUnlocked(base);
    if(coastContacts.has(id))return base.forestCleared;
    return true;
  }
  const canAcceptContact=(base,id)=>!rifleContacts.has(id)&&!coastContacts.has(id)||rifleUnlocked(base)&&base.forestCleared;
  const CONTACT_QUESTS=globalThis.IronContactJobs?.byContact??Object.fromEntries(Object.values(contacts).map(c=>[c.id,[c.quest]]));
  const PERSONAL=Object.values(CONTACT_QUESTS).flat();
  const QUESTS=Object.fromEntries([...MAIN,...SIDE,...PERSONAL].map(q=>[q.id,q]));
  const personalQuests=id=>CONTACT_QUESTS[id]||[];
  const contactLevel=(base,id)=>personalQuests(id).filter(q=>base.quests[q.id]==='done').length;
  function rewardsFor(base,id){
    const stages=base.rewardStages?.[id],parts=globalThis.IronContactRewards?.byContact[id];
    if(!stages||!parts)return [];
    return [
      ...parts.map((part,i)=>({part,level:i===parts.length-1?IronContactRewards.FINAL_LEVEL:stages[i]})),
      {crew:true,level:stages.at(-1)}
    ];
  }
  const crewUnlocked=(base,id)=>contactLevel(base,id)>=(base.rewardStages?.[id]?.at(-1)??Infinity);
  function crewPlan(base,picks){
    const plan={},used=new Set();
    for(const seat of globalThis.IronCrew?.SEATS||[]){
      const id=picks?.[seat.id];
      if(typeof id!=='string'||used.has(id)||!crewUnlocked(base,id))continue;
      plan[seat.id]=id;used.add(id);
    }
    return plan;
  }
  const ITEM_IDS=Object.keys(ITEMS),MAX_COUNT=1e6;
  const has=(list,id)=>Object.hasOwn(list,id);
  function clean(raw){
    const items={},quests={},memory={},questProgress={},rewardStages={};
    for(const id of ITEM_IDS){
      const count=raw?.items?.[id];
      if(Number.isFinite(count)&&count>=1)items[id]=Math.min(MAX_COUNT,Math.floor(count));
    }
    // A main chapter is accessible after its preceding chapter is complete.
    for(const quest of MAIN){
      const state=raw?.quests?.[quest.id];
      if(state==='active'||state==='done')quests[quest.id]=state;
      if(state!=='done')break;
    }
    for(const quest of SIDE){
      const state=raw?.quests?.[quest.id];
      if(state==='active'||state==='done')quests[quest.id]=state;
    }
    for(const id of Object.keys(contacts)){
      const saved=raw?.memory?.[id],count=saved?.count;
      if(!Number.isFinite(count)||count<1)continue;
      memory[id]={count:Math.min(MAX_COUNT,Math.floor(count)),cargo:saved.cargo===true,gifted:saved.gifted===true};
      if(saved.returned===true)memory[id].returned=true;
      for(const quest of personalQuests(id)){
        const state=raw?.quests?.[quest.id];
        if(state==='active'||state==='done')quests[quest.id]=state;
        const amount=raw?.questProgress?.[quest.id];
        if(quest.objective&&state==='active'&&Number.isFinite(amount)&&amount>0)questProgress[quest.id]=Math.min(amount,quest.count);
      }
      if(globalThis.IronContactRewards)rewardStages[id]=IronContactRewards.savedStages(id,raw?.rewardStages?.[id],contactLevel({quests},id));
    }
    const pastXP=[...MAIN,...SIDE].reduce((xp,q)=>xp+(quests[q.id]==='done'?q.xp:0),0);
    const career=globalThis.IronCareer?.clean(raw?.career??{xp:pastXP})||{xp:pastXP,ranks:{}};
    const merchant=globalThis.IronMerchant?.clean(raw?.merchant)??{tickets:0,unlocked:[],unclaimedKills:0};
    const guns=globalThis.IronGuns?.clean(raw?.guns);
    return {items,quests,memory,career,questProgress,rewardStages,merchant,guns,forestCleared:raw?.forestCleared===true,crewPlan:crewPlan({quests,rewardStages},raw?.crewPlan)};
  }
  const currentStory=base=>MAIN.find(q=>base.quests[q.id]!=='done')||null;
  function drop(random=Math.random,weights={}){
    const total=ITEM_IDS.reduce((sum,id)=>sum+(weights[id]??1),0);
    let roll=random()*total;
    return ITEM_IDS.find(id=>(roll-=weights[id]??1)<0)||ITEM_IDS.at(-1);
  }
  function rescueWeights(contactId,map){
    const weights={...map.salvage},signature=contacts[contactId]?.item;
    if(signature)weights[signature]=(weights[signature]??1)+18;
    return weights;
  }
  const types=quest=>quest.types||ITEM_IDS;
  const have=(base,quest)=>quest.objective?(base.quests[quest.id]==='done'?quest.count:Math.floor(base.questProgress?.[quest.id]||0)):types(quest).reduce((n,id)=>n+(base.items[id]||0),0);
  function availability(base,quest){
    if(!quest.contact)return !MAIN.includes(quest)||currentStory(base)===quest;
    return IronBaseCampaign.canVisit(base,quest.contact)&&IronBaseCampaign.canAcceptContact(base,quest.contact)&&!!base.memory[quest.contact]&&personalQuests(quest.contact).find(q=>base.quests[q.id]!=='done')===quest;
  }
  function questStage(base,quest){
    const state=base.quests[quest.id];
    if(state==='done')return 'done';
    if(state==='active')return have(base,quest)>=quest.count?'ready':'active';
    return availability(base,quest)?'new':'locked';
  }
  const minutes=n=>Number((n/60).toFixed(1))+'분';
  function requirement(quest){
    const {objective:o,count:n}=quest;
    if(!o)return `${quest.types?quest.types.map(id=>ITEMS[id].name).join(' / ')+' 중':'구조 회수품'} ${n}개 납품`;
    const {target:t,type}=o,location=IronContactJobs.locations[o.location];
    const part=(o.map?IronBattleMaps.maps[o.map].name+' · ':'')+(location&&type!=='survey'?`「${location.name}」 주변 · `:'');
    const labels={
      recover:()=>`${ITEMS[t].name} ${n}개 새로 회수`,
      rescue:()=>`생존자 ${n}명 ${{cargo:'짐칸에 태우기',rear:'뒷좌석에 태우기',front:'조수석에 태우기',any:'구조'}[t]}`,
      survey:()=>`「${location.name}」에 도착해 조사`,
      heal:()=>`차량 내구도 합계 ${n} 회복`,
      crewRank:()=>`${t==='front'?'조수석':'뒷좌석'} 승무원 Lv.${n} 달성`,
      hit:()=>`${{close:'가까운 적',far:'멀리 있는 적',still:'정차한 차량에서 적',moving:'달리는 차량에서 적'}[t]}에게 총알 ${n}회 직격`,
      survive:()=>`${minutes(n)} 생존`,win:()=>`생존 작전 ${n}회 완주`,
      dash:()=>`대시 ${n}회 사용`,reload:()=>`재장전 ${n}회 완료`,
      build:()=>`부착물 ${n}곳 장착`,rank3:()=>`부착물 ${n}개 Lv.3 달성`,level:()=>`전투 Lv.${n} 달성`,
      kill:()=>`${{any:'좀비',runner:'빠른 좀비',brute:'덩치 좀비',bomber:'자폭 좀비'}[t]} ${n}마리 격파`,
      boss:()=>`보스 ${n}마리 격파`,
      crewKill:()=>`뒷좌석 승무원이 적 ${n}마리 직접 격파`,
      supply:()=>`보급 상자 ${n}개 열기`,
      bossEvent:()=>`보스 이벤트 상자 ${n}개 열기`,
      cash:()=>`바닥의 크레딧 ${n} C 회수`,
      distance:()=>`같은 출격에서 ${n.toLocaleString()} 이동 거리 달성`,
      grenade:()=>`유탄 폭발로 적 ${n}회 맞히기`,
      grenadeGroup:()=>`유탄 한 번의 폭발로 적 ${n}마리 맞히기`,
      statusKill:()=>`${{burn:'화상',chill:'냉기',shock:'감전'}[t]}에 걸린 적 ${n}마리 격파`
    };
    return part+labels[type]();
  }
  function rescueWeights(id,map){
    const item=contacts[id]?.item,weights=map.salvage;
    return item?{...weights,[item]:(weights[item]||0)+18}:weights;
  }
  function questAlert(base,quests){
    const stages=quests.map(quest=>questStage(base,quest));
    if(stages.includes('ready'))return 'ready';
    if(stages.includes('new'))return 'new';
    return null;
  }
  function stationAlert(base,id){
    if(id==='story')return questAlert(base,[...MAIN,...SIDE]);
    if(id!=='merchant')return null;
    if(IronMerchant.ticketProgress(base.merchant).available)return 'claim';
    const {tickets,unlocked}=base.merchant;
    return tickets>0&&Object.keys(IronMerchant.catalogs).some(weapon=>IronMerchant.remaining(weapon,unlocked).length)?'draw':null;
  }
  function contactAlert(base,id){
    const memory=base?.memory?.[id];
    if(!memory||!IronBaseCampaign.canVisit(base,id))return null;
    return questAlert(base,personalQuests(id))||(memory.gifted?null:'gift');
  }
  function contactPriority(base,id,alert=contactAlert(base,id)){
    if(alert==='ready')return 4;
    if(alert==='new')return 3;
    if(personalQuests(id).some(quest=>base?.quests[quest.id]==='active'))return 2;
    return alert==='gift'?1:0;
  }
  function addItem(profile,id,credits=0,rescue=null){
    if(!has(ITEMS,id))return false;
    const d=profile.data,base=d.base,memory={...base.memory},rewardStages={...base.rewardStages};
    if(rescue&&has(contacts,rescue.id)){
      const prior=memory[rescue.id];
      memory[rescue.id]={...prior,count:Math.min(MAX_COUNT,(prior?.count||0)+1),cargo:rescue.cargo===true,gifted:prior?.gifted===true};
      if(!rewardStages[rescue.id]&&globalThis.IronContactRewards)rewardStages[rescue.id]=IronContactRewards.rollStages();
    }
    profile.commit({
      ...d,credits:Math.min(1e9,d.credits+credits),earned:Math.min(1e12,d.earned+credits),
      base:{...base,memory,rewardStages,items:{...base.items,[id]:Math.min(MAX_COUNT,(base.items[id]||0)+1)}}
    });
    return true;
  }
  function gift(profile,id){
    const contact=contacts[id],d=profile.data,base=d.base,note=base.memory[id];
    if(!has(contacts,id)||!note||note.gifted||!IronBaseCampaign.canVisit(base,id))return false;
    profile.commit({
      ...d,credits:Math.min(1e9,d.credits+contact.giftCredits),earned:Math.min(1e12,d.earned+contact.giftCredits),
      base:{...base,memory:{...base.memory,[id]:{...note,gifted:true}},
        items:{...base.items,[contact.item]:Math.min(MAX_COUNT,(base.items[contact.item]||0)+1)}}
    });
    return true;
  }
  function train(profile,id){
    const d=profile.data,career=IronCareer.next(d.base.career,id);
    if(!career)return false;
    profile.commit({...d,base:{...d.base,career}});
    return true;
  }
  function resetTraining(profile){
    const d=profile.data;
    if(!Object.keys(d.base.career.ranks).length)return false;
    profile.commit({...d,base:{...d.base,career:IronCareer.reset(d.base.career)}});
    return true;
  }
  function unlocks(base){
    const unlocked=[...(base.merchant?.unlocked??[])];
    for(const id of Object.keys(contacts)){
      const level=contactLevel(base,id);
      for(const reward of rewardsFor(base,id))if(reward.part&&level>=reward.level)unlocked.push(reward.part);
    }
    return unlocked;
  }
  function accept(profile,id){
    if(!has(QUESTS,id))return false;
    const base=profile.data.base,quest=QUESTS[id];
    if(base.quests[id]||!availability(base,quest))return false;
    profile.commit({...profile.data,base:{...base,quests:{...base.quests,[id]:'active'}}});
    return true;
  }
  function deliver(profile,id){
    if(!has(QUESTS,id))return false;
    const d=profile.data,base=d.base,quest=QUESTS[id];
    if(base.quests[id]!=='active'||have(base,quest)<quest.count||quest.contact&&!IronBaseCampaign.canVisit(base,quest.contact))return false;
    const items={...base.items},questProgress={...base.questProgress};
    delete questProgress[id];
    let remaining=quest.count;
    for(const type of quest.objective?[]:types(quest)){
      const spent=Math.min(remaining,items[type]||0);
      if(!spent)continue;
      items[type]-=spent;remaining-=spent;
      if(!items[type])delete items[type];
      if(!remaining)break;
    }
    const quests={...base.quests,[id]:'done'};
    profile.commit({
      ...d,credits:Math.min(1e9,d.credits+quest.credits),earned:Math.min(1e12,d.earned+quest.credits),
      base:{...base,items,questProgress,quests,career:{...base.career,xp:Math.min(MAX_COUNT,base.career.xp+quest.xp)}}
    });
    return true;
  }
  function icon(id){
    const item=ITEMS[id];
    return `<svg class="salvage-icon" viewBox="0 0 24 24" aria-hidden="true" style="--item-color:${item.color}"><path d="${item.shape}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  function itemRows(inventory){
    return ITEM_IDS.filter(id=>inventory[id]>0).map(id=>`<li data-quest-item="${id}">${icon(id)}<span>${ITEMS[id].name}</span><b aria-label="${inventory[id]}개">×${inventory[id]}</b></li>`).join('');
  }
  globalThis.IronBaseCampaign={ITEMS,MAIN,SIDE,FAVORS,PERSONAL,QUESTS,personalQuests,contactLevel,rewardsFor,crewUnlocked,crewPlan,rifleUnlocked,canMeet,canVisit,canAcceptContact,availability,questStage,clean,currentStory,drop,rescueWeights,requirement,have,stationAlert,contactAlert,contactPriority,addItem,gift,train,resetTraining,unlocks,accept,deliver,icon,itemRows};
})();
