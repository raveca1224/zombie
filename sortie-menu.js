/* Local campaign slots and the launch manifest. */
(() => {
  'use strict';
  const slots=[1,2,3], recordKey='iron-circuit-record', markerKey='iron-circuit-save-active';
  const weapons=[
    {id:'rifle',name:'소총',available:true},
    {id:'pistol',name:'권총',available:true},
    {id:'shotgun',name:'샷건',available:true},
    {id:'chainsaw',name:'전기톱',available:true},
    {id:'vehicle',name:'차량 근접'}
  ];
  function storageFor(storage,slot){
    if(!storage)return null;
    const key=slot===1?name=>name:name=>name+'-slot-'+slot;
    return {
      getItem:name=>storage.getItem(key(name)),
      setItem:(name,value)=>storage.setItem(key(name),value),
      removeItem:name=>storage.removeItem(key(name))
    };
  }
  function record(storage){
    try{
      const data=JSON.parse(storage?.getItem(recordKey)||'{}');
      const number=key=>Number.isFinite(data?.[key])?Math.max(0,data[key]):0;
      return {kills:Math.floor(number('kills')),time:number('time'),wins:Math.floor(number('wins')),score:Math.floor(number('score')),forestCleared:data?.forestCleared===true};
    }catch{return {kills:0,time:0,wins:0,forestCleared:false};}
  }
  function mark(storage){try{storage?.setItem(markerKey,'1');}catch{}}
  function slotStatus(storage){
    try{return !!(storage?.getItem(markerKey)||storage?.getItem(IronProgress.KEY)||storage?.getItem(recordKey));}catch{return false;}
  }
  function erase(storage,slot){
    if(!slots.includes(slot)||typeof storage?.removeItem!=='function')return false;
    const store=storageFor(storage,slot),removed=[];
    try{
      const hofKey=globalThis.IronScoring?.HOF_KEY||'iron-circuit-hof';
      const saved=[IronProgress.KEY,recordKey,markerKey,hofKey].map(key=>[key,store.getItem(key)]).filter(([,value])=>value!=null);
      for(const [key,value] of saved){
        store.removeItem(key);
        removed.push([key,value]);
      }
      return saved.length>0;
    }catch{
      for(const [key,value] of removed){
        try{if(store.getItem(key)==null)store.setItem(key,value);}catch{}
      }
      return false;
    }
  }
  function createUnlockedSave(storage,preferredSlot=null){
    if(!storage||typeof storage.setItem!=='function')return null;
    const slot=preferredSlot&&slots.includes(preferredSlot)?preferredSlot:
      [3,2,1].find(s=>!slotStatus(storageFor(storage,s)))??3;
    const store=storageFor(storage,slot);
    const levels=Object.fromEntries(Object.entries(IronProgress.UPGRADES).map(([id,u])=>[id,u.max]));
    const stash=IronLoot.createStash(1);
    const seedIds=['plate_u','plate_u','plate_r','plate_r','car_battery','toolbox','tac_core','armor_plate','armor_plate','ssd','ssd','radio','ifak','ifak','cms_kit','duct_tape','duct_tape','spark_plug','fuel_can','flare_extract','flare_strike','reroll_l','megaphone_r','frag_e','molotov_e','nitro_e','emp_e','ledx','bitcoin','gold_bar','gpu','blackbox','rifle_case'];
    for(const defId of seedIds)IronLoot.autoPlace(stash,{defId});
    const items=IronLoot.countsInGrid(stash);
    const quests={};
    for(const q of [...IronBaseCampaign.MAIN,...IronBaseCampaign.SIDE,...IronBaseCampaign.PERSONAL])quests[q.id]='done';
    const memory={},rewardStages={};
    for(const id of Object.keys(IronContacts.CONTACTS)){
      memory[id]={count:10,cargo:true,gifted:true,returned:true};
      if(globalThis.IronContactRewards)rewardStages[id]=IronContactRewards.savedStages(id,null,10);
    }
    const ownedGuns=Object.values(IronGuns.models).flat().filter(m=>m.price>0).map(m=>m.id);
    const unlockedMerchant=[...(IronMerchant.catalogs?.rifle?.parts||[])];
    const career={
      xp:50000,
      ranks:{
        dash:2,chassis:1,
        reroll:3,keystoneReroll:3,luck:2,starter:1,fieldNotes:1,
        damage:3,critChance:3,reloadSpeed:2,critDamage:2,bossRound:1
      }
    };
    const trailerBay=IronLoot.createTrailerBay();
    trailerBay.slots[0]=IronLoot.serializeTrailerForBay(IronLoot.createTrailerObject('utility',0,0,0,false));
    trailerBay.selectedSlot=0;
    const saveData={
      version:2,credits:999999,earned:999999,
      levels,garage:{tier:IronProgress.CHASSIS.length,skin:IronProgress.CHASSIS.at(-1).id},
      base:{
        stash,items,quickBeltLevel:5,trailerBay,quests,memory,career,questProgress:{},rewardStages,
        merchant:{tickets:99,unlocked:unlockedMerchant,unclaimedKills:0},
        guns:{owned:ownedGuns,loadouts:{pistol:{model:'p21',skin:null},shotgun:{model:'s99',skin:null},chainsaw:{model:'cs99',skin:null},rifle:{model:'m36',skin:null}}},
        forestCleared:true,
        crewPlan:{front:'hana',rearLeft:'yuri',rearRight:'rin'}
      }
    };
    try{
      store.setItem(IronProgress.KEY,JSON.stringify(saveData));
      store.setItem(recordKey,JSON.stringify({kills:2500,time:1200,wins:1,score:0,forestCleared:true}));
      mark(store);
      return slot;
    }catch{return null;}
  }
  function createWeaponsOnlySave(storage,preferredSlot=null){
    if(!storage||typeof storage.setItem!=='function')return null;
    const slot=preferredSlot&&slots.includes(preferredSlot)?preferredSlot:
      [2,3,1].find(s=>!slotStatus(storageFor(storage,s)))??2;
    const store=storageFor(storage,slot);
    const levels=Object.fromEntries(Object.keys(IronProgress.UPGRADES).map(id=>[id,0]));
    const stash=IronLoot.createStash(1);
    const ownedGuns=Object.values(IronGuns.models).flat().filter(m=>m.price>0).map(m=>m.id);
    const saveData={
      version:2,credits:0,earned:0,
      levels,garage:{tier:1,skin:IronProgress.CHASSIS[0].id},
      base:{
        stash,items:{},quickBeltLevel:0,quests:{},memory:{},career:{xp:0,ranks:{}},questProgress:{},rewardStages:{},
        merchant:{tickets:0,unlocked:[],unclaimedKills:0},
        guns:{owned:ownedGuns,loadouts:{pistol:{model:'p08',skin:null},shotgun:{model:'s12',skin:null},chainsaw:{model:'cs09',skin:null},rifle:{model:'m01',skin:null}}},
        forestCleared:false,
        weaponsOnlyUnlock:true,
        crewPlan:{}
      }
    };
    try{
      store.setItem(IronProgress.KEY,JSON.stringify(saveData));
      store.setItem(recordKey,JSON.stringify({kills:0,time:0,wins:0,score:0,forestCleared:false}));
      mark(store);
      return slot;
    }catch{return null;}
  }
  const close=(id,label)=>`<button class="modal-close" id="${id}" aria-label="${label}">×</button>`;
  function title(){
    return '<h1 class="sortie-title" id="modalTitle">IRON <span>CIRCUIT</span></h1><div class="sortie-title-actions"><button class="primary-btn" id="showSaves">게임 시작</button><button class="secondary-btn" id="showSettings">설정</button></div>';
  }
  function settings(sound,fullscreen){
    return `${close('menuBack','타이틀로 돌아가기')}<h2 class="modal-title" id="modalTitle">설정</h2>
      <div class="sortie-setting"><span>게임 사운드</span><button class="secondary-btn" id="menuSound" aria-pressed="${sound}">${sound?'켜짐':'꺼짐'}</button></div>
      ${fullscreen?`<div class="sortie-setting"><span>전체 화면</span><button class="secondary-btn" id="menuFullscreen">${fullscreen===true?'전체 화면 종료':'전체 화면으로'}</button></div>`:''}
      <div class="action-row"><button class="secondary-btn" id="menuDone">돌아가기</button></div>`;
  }
  function saves(storage,formatTime,notice=''){
    return `${close('menuBack','타이틀로 돌아가기')}<h2 class="modal-title" id="modalTitle">세이브 선택</h2>
      ${notice?`<p class="sortie-save-notice" role="status">${notice}</p>`:''}
      <div class="sortie-saves">${slots.map(slot=>{
        const store=storageFor(storage,slot),data=new IronProgress.Profile(store).data,best=record(store),active=slotStatus(store);
        const full=active&&data.base?.forestCleared&&IronBaseCampaign.rifleUnlocked(data.base)&&data.garage?.tier>=IronProgress.CHASSIS.length&&data.credits>=500000;
        const weaponsOnly=active&&!full&&data.base?.weaponsOnlyUnlock===true;
        return `<div class="sortie-save-row"><button class="sortie-save" data-save-slot="${slot}"><strong>세이브 ${slot}${full?' · 올해금':weaponsOnly?' · 무기만 해금':''}</strong><span>${active?`<b>${data.credits.toLocaleString()} C</b>${best.score?` · 최고 ${best.score.toLocaleString()} PTS`:''} · 최장 ${formatTime(best.time)}`:'새 게임'}</span></button>
          ${active?`<button class="sortie-delete" data-delete-slot="${slot}" aria-label="세이브 ${slot} 삭제">삭제</button>`:''}</div>`;
      }).join('')}</div><div class="action-row"><button class="secondary-btn" id="createWeaponsSave">무기만 해금 세이브 생성</button><button class="secondary-btn" id="createTestSave">테스트용 올해금 세이브 생성</button><button class="secondary-btn" id="menuDone">돌아가기</button></div>`;
  }
  function deleteConfirmation(slot){
    return `${close('cancelSaveDelete','삭제 취소')}<h2 class="modal-title" id="modalTitle">세이브 ${slot} 삭제</h2>
      <p class="modal-copy sortie-note">이 슬롯의 기지 진행도, 차량 강화, 크레딧과 최고 기록이 삭제됩니다. 삭제한 데이터는 복구할 수 없습니다.</p>
      <div class="action-row"><button class="secondary-btn" id="keepSave">취소</button><button class="sortie-delete confirm" id="confirmSaveDelete">세이브 ${slot} 삭제</button></div>`;
  }
  function crewBoard(base,plan,weapon='pistol'){
    const campaign=IronBaseCampaign;
    const isChainsaw=weapon==='chainsaw';
    const roster=IronCrew.CHARACTERS.filter(person=>campaign.crewUnlocked(base,person.id));
    const seats=['front','rearLeft','rearRight'].map(id=>IronCrew.SEATS.find(seat=>seat.id===id));
    const filled=seats.filter(seat=>{const id=plan[seat.id];return id&&!(isChainsaw&&IronCrew.character(id)?.gear==='drone');}).length;
    return `<div class="sortie-crew-heading"><h3 id="sortieCrewHeading">출격 승무원</h3><span>${filled} / 3석 배치</span></div>
      <p class="sortie-crew-note">${roster.length?(isChainsaw?'전기톱 출격 시 드론 장비 승무원은 출격에서 제외됩니다.':'배치한 승무원은 전투 Lv.1부터 함께 출격합니다.'):'개인 의뢰를 통해 배치 권한을 해금한 승무원이 여기에 나타납니다.'}</p>
      <div class="sortie-crew-grid">${seats.map(seat=>{
        const rawPerson=roster.find(candidate=>candidate.id===plan[seat.id]);
        const blockedDrone=isChainsaw&&rawPerson?.gear==='drone';
        const person=blockedDrone?null:rawPerson;
        const front=seat.id==='front',gear=person?IronCrew.loadout(person.id):null;
        return `<div class="sortie-seat" data-occupied="${!!person}">
          <label for="plan-${seat.id}"><strong>${seat.name}</strong><small>${front?'패시브 지원':'자동 공격'}</small></label>
          <select id="plan-${seat.id}" data-plan-seat="${seat.id}" ${roster.length?'':'disabled'}>
            <option value="">빈 좌석</option>
            ${roster.map(candidate=>{
              const droneBlocked=isChainsaw&&candidate.gear==='drone';
              const assigned=seats.some(other=>other.id!==seat.id&&plan[other.id]===candidate.id&&!(isChainsaw&&candidate.gear==='drone'));
              return `<option value="${candidate.id}" ${person===candidate?'selected':(assigned||droneBlocked)?'disabled':''}>${candidate.name} · NPC Lv.${campaign.contactLevel(base,candidate.id)}${droneBlocked?' (전기톱 제외)':assigned?' (배치됨)':''}</option>`;
            }).join('')}
          </select>
          ${person?`<div class="sortie-seat-effect"><img src="${IronCrew.portrait(person.id)}" alt=""><div><strong>${front?person.passive:gear.name}</strong><p>${front?person.effect:gear.desc||'전용 장비로 주변 적을 공격합니다.'}</p></div></div>`:''}
        </div>`;
      }).join('')}</div>`;
  }
  function exclusionControls(weapon,selected,open=false){
    const tags=IronSynergy.available(weapon);
    return `<details class="sortie-exclusions"${open?' open':''}>
      <summary><strong>등장 제외 시너지</strong><span>${selected.length} / ${IronSynergy.LIMIT}개 제외</span></summary>
      <p>이 태그가 붙은 부품은 이번 작전의 시작 보상, 레벨업, 보스 이벤트에서 제외됩니다.</p>
      <div class="sortie-tag-list">${tags.map(({id,name,color,description})=>{
        const picked=selected.includes(id);
        return `<button class="sortie-tag" data-sortie-exclude="${id}" style="--tag-color:${color}" aria-pressed="${picked}" ${!picked&&selected.length===IronSynergy.LIMIT?'disabled':''} title="${description}">${name}<span>${picked?' 제외됨':''}</span></button>`;
      }).join('')}</div>
      ${selected.length?'<button class="sortie-clear-tags" id="clearSortieTags">전체 포함</button>':''}
    </details>`;
  }
  const canDeploy=(map,base)=>Object.hasOwn(IronBattleMaps.maps,map);
  const canUseWeapon=(id,base)=>{
    if(globalThis.IronGuns?.get?.(id)){
      const m=IronGuns.get(id);
      return IronGuns.owned(IronGuns.clean(base?.guns),m);
    }
    return weapons.some(weapon=>weapon.id===id&&weapon.available);
  };
  function trailerPicker(base){
    if(!globalThis.IronLoot)return '';
    const bay=IronLoot.cleanTrailerBay(base?.trailerBay),st=IronLoot.trailerBayStats(bay);
    const activeLabel=st.selected
      ?`슬롯 ${st.selectedSlot+1} · ${IronLoot.TRAILER_TYPES[st.selected.type].name} (${st.selected.cols}×${st.selected.rows} · 화물 ${st.selected.items.length}개)`
      :'미선택 → 3×3 빈 초소형 트레일러 자동 지급';
    const picks=[
      `<button type="button" class="sortie-trailer-pick" data-sortie-trailer="none" aria-pressed="${bay.selectedSlot===null}"><strong>빈 출격 (기본)</strong><small>3×3 초소형 빈 트레일러</small></button>`,
      ...bay.slots.map((slot,i)=>{
        if(!slot)return `<button type="button" class="sortie-trailer-pick" disabled><strong>차고 슬롯 ${i+1}</strong><small>비어 있음</small></button>`;
        const sp=IronLoot.TRAILER_TYPES[slot.type]||IronLoot.TRAILER_TYPES.micro;
        return `<button type="button" class="sortie-trailer-pick" data-sortie-trailer="${i}" aria-pressed="${bay.selectedSlot===i}"><strong>슬롯 ${i+1} · ${sp.short}</strong><small>${sp.cols}×${sp.rows} · 적재 ${slot.items.length}개</small></button>`;
      })
    ].join('');
    return `<section class="sortie-trailer-bar" id="sortieTrailerBar" aria-label="출격 트레일러 선택">
      <div class="sortie-trailer-head"><strong>출격 트레일러 (익스트랙션 작전)</strong><span>${activeLabel}</span></div>
      <div class="sortie-trailer-picks">${picks}</div>
      <p class="sortie-trailer-note">선택한 트레일러는 내부 아이템과 함께 출격합니다. 트레일러를 들고 탈출하면 차고지에 자동 저장되어 다음 출격에 이어서 쓰며, 두고 탈출하거나 게임오버 시 유실됩니다.</p>
    </section>`;
  }
  function deployment(selectedMap,selectedWeapon,base,plan={},excluded=[],vehicle=null){
    const maps=IronBattleMaps.maps;
    const appearance=vehicle?IronProgress.CHASSIS.find(chassis=>chassis.id===vehicle.skin):null;
    return `${close('cancelSortie','기지로 돌아가기')}<h2 class="modal-title" id="modalTitle">출격 준비</h2><p class="modal-copy sortie-note">감염체는 해가 뜨면 시력이 예리해집니다. 심야에 잠입해 노을이 지고 아침이 밝기 전에 탈출하세요.</p>
      ${appearance?`<div class="sortie-vehicle"><strong>${vehicle.tier}단계 차체</strong><span>${appearance.name} 스킨 · 짐칸 ${IronCareer.sortie(base.career,vehicle.cargo).cargo}명</span></div>`:''}
      ${trailerPicker(base)}
      <section class="sortie-section" aria-labelledby="sortieMapHeading"><h3 id="sortieMapHeading">맵</h3><div class="sortie-map-grid">
        ${Object.entries(maps).map(([id,map])=>{
          const available=canDeploy(id,base);
          const detail=available?`<small>${map.detail}</small><small class="sortie-salvage">주요 구조 보상 · ${Object.keys(map.salvage).sort((a,b)=>map.salvage[b]-map.salvage[a]).slice(0,2).map(id=>IronBaseCampaign.ITEMS[id].name).join(", ")}</small>`:
            '<small class="sortie-lock-condition">해금 조건 · 숲 최종 보스 격파</small>';
          return `<button class="sortie-map ${id}" data-sortie-map="${id}" aria-pressed="${available&&id===selectedMap}"${available?'':' disabled'}><strong>${map.name} <span class="sortie-duration">${available?map.duration/60+'분':'잠김'}</span></strong>${detail}</button>`;
        }).join('')}
      </div></section>
      <section class="sortie-section" aria-labelledby="sortieWeaponHeading"><h3 id="sortieWeaponHeading">출격 무기 · 마을 보유 무기고 (종류 무관)</h3><p class="sortie-trailer-note" style="margin:0 0 8px">⚠ 사망·탈출 실패 시 장착한 특수 무기(희귀/영웅/전설)는 트레일러와 함께 유실됩니다. (기본 일반 무기는 기지 예비품으로 재지급)</p><div class="sortie-weapons">
        ${(()=>{
          const famLabels={pistol:'권총',rifle:'소총',shotgun:'샷건',chainsaw:'전기톱'};
          const guns=globalThis.IronGuns?IronGuns.clean(base.guns):null;
          const ownedWeapons=guns?IronGuns.ownedList(guns):[];
          const activeModelId=guns?(IronGuns.get(selectedWeapon)&&IronGuns.owned(guns,IronGuns.get(selectedWeapon))?selectedWeapon:guns.equippedModel):selectedWeapon;
          return ownedWeapons.map(model=>{
            const spec=IronGuns.spec(model.id);
            const rar=IronGuns.RARITIES[spec.rarity]||IronGuns.RARITIES.common;
            const trait=IronGuns.traitInfo(spec);
            const pressed=model.id===activeModelId;
            return `<button class="sortie-weapon" data-sortie-weapon="${model.id}" aria-pressed="${pressed}" style="border-color:${pressed?rar.color:rar.border}">
              <strong><span style="color:${rar.color}">[${rar.label}]</span> ${spec.title} <em style="font-style:normal;opacity:.75;font-size:11px">· ${famLabels[model.family]||model.family}</em></strong>
              <small>${spec.melee?`근접 범위 · 피해 ${Math.round(spec.damage)} · 범위 ${Math.round(spec.reach||spec.range)} · 초당 ${Number(spec.rate).toFixed(1)}회`:`${spec.pellets>1?spec.pellets+'발 산탄':spec.burst>1?spec.burst+'점사':'단발'} · ${spec.capacity}발 · ${spec.pellets>1?`발당 ${Math.round(spec.damage)}(총 ${Math.round(spec.damage*spec.pellets)})`:`한 발 ${Math.round(spec.damage)}`} 피해`}</small>
              <small style="color:${trait?trait.color:'#a8bfb8'}">${trait?`${trait.base?.icon||'★'} ${trait.name} · ${spec.slotNote}`:`표준 프레임 · ${spec.slotNote}`}</small>
            </button>`;
          }).join('');
        })()}
      </div></section>
      <div id="sortieExclusions">${exclusionControls((globalThis.IronGuns?.get?.(selectedWeapon)?.family)||selectedWeapon,excluded)}</div>
      <section class="sortie-section sortie-crew" id="sortieCrew" aria-labelledby="sortieCrewHeading">${crewBoard(base,plan,(globalThis.IronGuns?.get?.(selectedWeapon)?.family)||selectedWeapon)}</section>
      <div class="action-row"><button class="primary-btn" id="confirmSortie">출격</button><button class="secondary-btn" id="practiceSortie">무적 연습</button><button class="secondary-btn" id="cancelSortieButton">기지로 돌아가기</button></div>`;
  }
  globalThis.IronSortie={slots,weapons,storageFor,record,recordKey,mark,slotStatus,erase,createUnlockedSave,createWeaponsOnlySave,title,settings,saves,deleteConfirmation,deployment,trailerPicker,crewBoard,exclusionControls,canDeploy,canUseWeapon};
})();
