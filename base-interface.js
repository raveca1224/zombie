/* Menus and wayfinding for the Rustbelt base. All actions stay in the game loop. */
(() => {
  'use strict';
  const {MAIN,SIDE,ITEMS,have,requirement,currentStory}=IronBaseCampaign;
  const icons={
    wrench:'m15 5 4 4m-1-6a5 5 0 0 1 3 6l-5 3-7 8a2 2 0 0 1-3-3l8-7 3-5',
    stash:'M3 7h18v12H3zM3 11h18M9 11v8M15 11v8M7 4h10l2 3H5z',
    trailer:'M2 7h14v9H2zM16 12h4l2 4h-6zM6 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm8 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    radio:'M6 9h12v11H6zM9 9l8-6M8 13h4m-4 3h3m3 0h2',
    merchant:'M4 8h16v11H4zM9 8V5h6v3M4 12h16m-13 0v3m10-3v3',
    gunsmith:'M3 19h18M5 14V7h14v7M2 14h20M9 14l-1 5m8-5 1 5M8 10h8',
    contact:'M4 5h16v12H9l-5 4zM8 10h8m-8 3h6',
    gate:'M4 20V6h16v14M8 20v-8h8v8m-6-3h4'
  };
  const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[id]}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function questCard(quest,base){
    const status=IronBaseCampaign.questStage(base,quest),count=Math.min(quest.count,have(base,quest));
    if(status==='done')return `<div class="base-complete"><span>완료</span><strong>${quest.title}</strong></div>`;
    return `<article class="base-quest-card">
      <div class="base-quest-head"><h3>${quest.title}</h3><span>${status==='ready'?'완료 보고 가능':status==='active'?'진행 중':'수락 가능'}</span></div>
      <p>${quest.speech}</p>
      <div class="base-quest-progress"><span>${requirement(quest)}</span><strong>${count} / ${quest.count}</strong></div>
      <div class="base-quest-track" aria-hidden="true"><i style="width:${100*count/quest.count}%"></i></div>
      <div class="base-quest-actions"><small>플레이어 XP +${quest.xp} · ${quest.credits} C${quest.weaponReward?'<br>'+quest.weaponReward:quest.unlock?'<br>'+IronArmory.PARTS[quest.unlock].name+' 해금':''}</small>
      ${status==='active'||status==='ready'? `<button class="primary-btn" data-deliver-quest="${quest.id}" ${status==='active'?'disabled':''}>물품 납품</button>`:
        `<button class="primary-btn" data-accept-quest="${quest.id}">퀘스트 받기</button>`}</div>
    </article>`;
  }
  const itemCount=base=>base?.stash?base.stash.items.length:Object.values(base?.items||{}).reduce((sum,count)=>sum+count,0);
  const stashBadge=base=>{
    if(!base?.stash||!globalThis.IronLoot)return String(itemCount(base));
    const st=IronLoot.gridStats(base.stash);
    return `${st.used}/${st.total}`;
  };
  const trailerBayBadge=base=>{
    if(!globalThis.IronLoot)return '0/3';
    const st=IronLoot.trailerBayStats(base?.trailerBay);
    return `${st.count}/${st.maxSlots}`;
  };
  function inventory(base){
    const total=itemCount(base);
    const slots=Object.entries(ITEMS).map(([id,item])=>{
      const count=base.items[id]||0;
      return `<li class="base-inventory-slot ${count?'':'empty'}" data-inventory-item="${id}">${IronBaseCampaign.icon(id)}
        <span>${item.name}</span><b aria-label="${count}개">${count.toLocaleString()}</b></li>`;
    }).join('');
    return `<p class="base-inventory-total"><span>구조 및 답례 회수품</span><strong>${total.toLocaleString()}개</strong></p>
      <ul class="base-inventory-grid">${slots}</ul>
      ${total?'':'<p class="base-empty">생존자를 구조하거나 기지에서 답례 선물을 받으면 여기에 보관됩니다.</p>'}`;
  }
  function careerStatus(career){
    const info=IronCareer.levelInfo(career.xp),points=IronCareer.points(career);
    return `<div class="base-career-level"><strong>플레이어 Lv.${info.level}</strong><span>${points} 스킬 포인트</span></div><div class="base-quest-track"><i style="width:${100*info.xp/info.need}%"></i></div><small>${info.max?'최대 레벨':`${info.xp} / ${info.need} XP`}</small>`;
  }
  function panel(kind,base,message='',selected=null,event=null){
    const close='<button class="modal-close" id="closeBasePanel" aria-label="기지 대화 닫기">×</button>';
    const note=message?`<p class="base-turnin" role="status">${message}</p>`:'';
    if(kind==='skills')return IronCareerView.panel(base.career,{...event,message});
    const contact=IronContacts.CONTACTS[kind];
    if(contact)return IronContactDialog.panel(contact,base,{selected,message,event});
    if(kind==='story'){
      const current=currentStory(base),chapter=current?MAIN.indexOf(current)+1:MAIN.length;
      return `${close}<div class="overline">통신소 · 메인 스토리</div><h2 class="modal-title" id="modalTitle">${current?`${chapter}장 · ${current.title}`:'러스트벨트 송신 완료'}</h2>
        <p class="base-speaker">${icon('radio')} 통신 담당 서진</p>${note}
        ${current?questCard(current,base):message?'':`<p class="modal-copy">${MAIN.at(-1).after}</p>`}
        ${MAIN.filter(q=>base.quests[q.id]==='done').map(q=>questCard(q,base)).join('')}
        <section class="base-side-quests" aria-labelledby="baseSideQuestHeading"><h3 id="baseSideQuestHeading">기지 의뢰</h3>
          ${SIDE.map(q=>questCard(q,base)).join('')}
        </section>`;
    }
    if(kind==='merchant'){
      return IronMerchantView.panel(base,event,close,note);
    }
    if(kind==='gunsmith')return IronGunsmithView.panel(base,event,close,note);
    if(kind==='inventory'){
      return `${close}<div class="overline">러스트벨트 기지</div><h2 class="modal-title" id="modalTitle">인벤토리</h2>${inventory(base)}`;
    }
    if(kind==='help'){
      return `${close}<div class="overline">기지 탐색</div><h2 class="modal-title" id="modalTitle">러스트벨트 길 안내</h2>
        <p class="modal-copy">WASD나 방향키로 걸어가세요. 시설이나 생존자에 다가가 E를 누르세요.</p>
        <p class="modal-copy">작전에서 회수한 전리품은 기지의 200칸 전술 창고에 보관됩니다. I키로 창고를 열거나 보관 창고 앞에서 E를 눌러 정리·판매하고, 차량 교체·기지 의뢰·창고 확장 재료로 활용하세요. 새 의뢰나 완료 보고가 있는 생존자의 위치는 지도에서 확인하세요.</p>`;
    }
    return `${close}<div class="overline">출격문</div><h2 class="modal-title" id="modalTitle">차량에 탑승합니다.</h2>
      <p class="modal-copy">격리 구역에서 생존자를 구조해 기지에 필요한 물품을 확보하세요.</p>
      <div class="action-row"><button class="primary-btn" id="startSurvival">작전 시작</button><button class="secondary-btn" id="startSandbox">무적 연습</button></div>`;
  }
  function agenda(base){
    const active=[...MAIN,...SIDE,...IronBaseCampaign.PERSONAL].filter(q=>base.quests[q.id]==='active'&&IronBaseCampaign.canVisit(base,q.contact))
      .sort((a,b)=>Number(have(base,b)>=b.count)-Number(have(base,a)>=a.count));
    if(!active.length){
      const next=currentStory(base);
      return next?`<strong>통신소 · ${next.title}</strong><span>서진에게 메인 임무를 받으세요.</span>`:'<strong>메인 스토리 완료</strong><span>기지 의뢰와 구조 작전을 계속할 수 있습니다.</span>';
    }
    return active.slice(0,4).map(q=>`<span class="base-agenda-line"><strong>${q.title}</strong><b>${IronContactDialog.progress(q,Math.min(q.count,have(base,q)))}/${IronContactDialog.progress(q,q.count)}</b></span>`).join('');
  }
  function fieldHUD(entries){
    const progress=IronContactDialog.progress;
    const incomplete=entries.filter(e=>e.value<e.quest.count),shown=(incomplete.length?incomplete:entries).slice(0,2);
    if(!shown.length)return '';
    return shown.map(({quest,value})=>`<div><span>${requirement(quest)}</span><b>${progress(quest,value)}/${progress(quest,quest.count)}</b></div>`).join('')+
      (incomplete.length>2?`<small>다른 진행 중 의뢰 ${incomplete.length-2}개</small>`:'');
  }
  function fieldResults(changes){
    if(!changes.length)return '';
    const progress=IronContactDialog.progress;
    return `<section class="results-quests"><h3>개인 의뢰 진행</h3><ul>${changes.map(({quest,value})=>`<li><span>${IronCrew.character(quest.contact).name} · ${quest.title}</span><strong>${value>=quest.count?'기지에서 보고':progress(quest,value)+' / '+progress(quest,quest.count)}</strong></li>`).join('')}</ul></section>`;
  }
  const mapPosition=(x,y)=>({x:(x-IronBase.bounds.left)/(IronBase.bounds.right-IronBase.bounds.left),y:(y-IronBase.bounds.top)/(IronBase.bounds.bottom-IronBase.bounds.top)});
  function mapMarkup(){
    return [...IronBase.stations,IronBase.parked].map(s=>{
      const pos=mapPosition(s.x,s.y);
      return `<i title="${s.name}" style="left:${pos.x*100}%;top:${pos.y*100}%;--poi:${s.color}"></i>`;
    }).join('');
  }
  function mapAlertMarkup(markers){
    return markers.map(({npc,kind})=>{
      const {label,fill}=IronBase.alertStyles[kind],name=npc.name+' · '+label;
      return `<span class="base-map-alert" data-base-alert="${npc.id}" role="img" aria-label="${name}" title="${name}" style="--alert-fill:${fill}">!</span>`;
    }).join('');
  }
  globalThis.IronBaseInterface={icon,panel,agenda,mapMarkup,mapAlertMarkup,mapPosition,careerStatus,itemCount,stashBadge,trailerBayBadge,fieldHUD,fieldResults};
})();
