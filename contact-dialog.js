/* Personal dialogue uses the same objectives and inventory as the settlement. */
(() => {
  'use strict';
  const campaign=IronBaseCampaign;
  const tags={
    recover:'회수',rescue:'구조',survey:'탐색',heal:'정비',crewRank:'승무원',hit:'사격',
    survive:'생존',win:'완주',dash:'기동',reload:'재장전',build:'조립',rank3:'강화',level:'성장',
    kill:'격파',boss:'보스',crewKill:'엄호',statusKill:'상태이상',supply:'보급',bossEvent:'이벤트',cash:'크레딧',distance:'정찰',
    grenade:'유탄',grenadeGroup:'유탄'
  };
  const tag=quest=>tags[quest.objective?.type]||'납품';
  const labels={done:'완료',ready:'보고 가능',active:'진행 중',new:'수락 가능'};
  function progress(quest,value){
    if(quest.objective?.type!=='survive')return Math.floor(value).toLocaleString();
    return Math.floor(value/60)+':'+String(Math.floor(value%60)).padStart(2,'0');
  }
  function rewards(quest,unlock,done){
    let special='';
    if(unlock?.crew){
      special='<p class="contact-crew-unlock">출격 승무원 배치 해금<small>출격 준비에서 좌석을 지정하면 이 NPC를 태운 채 작전을 시작할 수 있습니다.</small></p>';
    }else if(unlock){
      const id=unlock.part,part=IronArmory.PARTS[id];
      special=`<div class="contact-part" data-contact-part="${id}">
        <div class="contact-part-art" aria-hidden="true">${IronWeaponArt.part(id,{prefix:'contact-award-'+id})}</div>
        <div>${IronRarity.badge(id)} <small>${part.weapon==='pistol'?'권총 부착물 해금':'부착물 해금'}</small><strong>${part.name}</strong><p>${part.desc}</p></div>
      </div>`;
    }
    return `<section class="contact-rewards" aria-labelledby="contactRewardsTitle">
      <div class="contact-rewards-header"><h5 id="contactRewardsTitle">완료 보상</h5>${done?'<span>획득 완료</span>':''}</div>
      ${special}
      <dl class="contact-reward-values"><div><dt>플레이어 XP</dt><dd>+${quest.xp}</dd></div><div><dt>크레딧</dt><dd>+${quest.credits} C</dd></div></dl>
    </section>`;
  }
  function response(contact,entry,kind){
    const {quest,index}=entry,report=kind==='report';
    const name=IronCrew.character(contact.id).name;
    const lines=report?[quest.after]:[contact.accept[index%contact.accept.length],quest.speech];
    return `<section class="contact-response" role="status" aria-label="${name}의 대사"><small>${name} · ${report?'완료 보고':'의뢰 수락'}</small>
      <blockquote>${lines.map(line=>`<p>“${line}”</p>`).join('')}</blockquote>
    </section>`;
  }
  function detail(entry,base,contact,event){
    const {quest,state,index}=entry,done=state==='done',value=done?quest.count:Math.min(quest.count,campaign.have(base,quest));
    const note=quest.objective?`<small>${quest.objective.mode==='peak'?'한 번의 출격에서 달성':'여러 출격에 걸쳐 누적'}</small>`:'';
    const current=event?.id===quest.id?event:null,completed=campaign.contactLevel(base,contact.id);
    // Old slots can contain parallel objectives. Report rewards follow the actual NPC level gained.
    const rewardLevel=done?(current?.kind==='report'?completed:index+1):completed+1;
    const unlock=(!done||rewardLevel<=completed)&&campaign.rewardsFor(base,contact.id).find(reward=>reward.level===rewardLevel);
    const action=state==='new'? `<button class="primary-btn" data-accept-quest="${quest.id}">의뢰 받기</button>`:
      state==='active'||state==='ready'? `<button class="primary-btn" data-deliver-quest="${quest.id}" ${state==='ready'?'':'disabled'}>${quest.objective?'완료 보고':'물품 납품'}</button>`:'';

    return `<article class="contact-quest-detail" aria-label="선택한 의뢰">
      <div class="contact-quest-meta"><span>${tag(quest)}</span><span class="contact-status" data-stage="${state}">${labels[state]}</span></div>
      <h4>${quest.title}</h4>
      ${current?response(contact,entry,current.kind):`<p class="contact-quest-speech">“${state==='done'?quest.after:quest.speech}”</p>`}
      <div class="contact-target"><span>${campaign.requirement(quest)}</span><strong>${progress(quest,value)} / ${progress(quest,quest.count)}</strong>${note}</div>
      <div class="base-quest-track" aria-hidden="true"><i style="width:${100*value/quest.count}%"></i></div>
      ${rewards(quest,unlock,done)}
      ${action?`<div class="contact-actions">${action}</div>`:''}
    </article>`;
  }
  function panel(contact,base,{selected,message,event}={}){
    const c=IronCrew.character(contact.id),gear=IronCrew.loadout(c.id),memory=base.memory[c.id],quests=campaign.personalQuests(c.id);
    const visible=quests.map((quest,index)=>({quest,index,state:campaign.questStage(base,quest)})).filter(entry=>entry.state!=='locked');
    const matching=state=>visible.find(entry=>entry.state===state);
    const focus=visible.find(entry=>entry.quest.id===selected)||matching('ready')||matching('new')||matching('active')||visible[0];
    const completed=campaign.contactLevel(base,c.id);
    const hidden=quests.length-visible.length;
    const lore=memory?(memory.count>1?'함께 돌아온 일은 잊지 않았어요.':memory.cargo?'짐칸 문이 닫히던 순간에야 한숨 돌렸어요.':c.thanks):null;
    const loot=campaign.ITEMS[contact.item];
    return `<section class="contact-dialog" style="--contact-accent:${c.color}">
      <button class="contact-close" id="closeBasePanel" aria-label="대화 닫기">닫기 <kbd>ESC</kbd></button>
      <figure class="contact-portrait">
        <img src="${IronCrew.portrait(c.id)}" alt="${c.name} 상반신">
        <figcaption>
          <span>${c.role}</span><h2 id="modalTitle">${c.name}</h2>
          <blockquote>“${contact.idle}”</blockquote>
          ${lore?`<p>${lore}</p>`:''}
        </figcaption>
      </figure>
      <div class="contact-content">
        <div class="contact-top"><span>러스트벨트 기지</span></div>
        <section class="contact-facts" aria-label="작전 중 승무원 효과와 구조품">
          <div><small>조수석</small><strong>${c.passive}</strong><span>${c.effect}</span></div>
          <div><small>뒷좌석</small><strong>${gear.name}</strong><span>${gear.desc||'장비를 사용해 주변 적을 자동 공격합니다.'}</span></div>
          <div><small>주요 구조품</small><strong class="contact-item">${campaign.icon(contact.item)}${loot.name}</strong><span>구조 시 획득 확률이 가장 높습니다.</span></div>
        </section>
        ${message?`<p class="contact-notice" role="status">${message}</p>`:''}
        ${memory&&!memory.gifted?`<div class="contact-gift"><span>답례 선물 · ${loot.name} 1개 · ${contact.giftCredits} C</span><button class="secondary-btn" data-contact-gift="${c.id}">받기</button></div>`:''}
        <section class="contact-quests" aria-labelledby="contactQuestHeading">
          <div class="contact-quests-header"><h3 id="contactQuestHeading">개인 의뢰</h3><span>${completed} / ${quests.length} 완료</span><strong>NPC Lv.${completed}</strong></div>
          ${focus?`<div class="contact-quests-body">
            <div><div class="contact-quest-list" id="contactQuestList" aria-label="개인 의뢰 목록">
            ${visible.map(entry=>{
              const {quest,index,state}=entry;
              return `<button class="contact-quest-row" aria-pressed="${entry===focus}" data-personal-quest="${quest.id}"><span class="contact-quest-index">${index+1}</span><strong>${quest.title}</strong><small>${tag(quest)}</small><span class="contact-status" data-stage="${state}">${labels[state]}</span></button>`;
            }).join('')}
            </div>${hidden?`<p class="contact-hidden-count">잠긴 의뢰 ${hidden}개</p>`:''}</div>
            ${detail(focus,base,contact,event)}
          </div>`:`<p class="base-empty">${memory?'소총과 해안 대로를 모두 해금하면 개인 의뢰를 받을 수 있습니다.':'출격에서 이 생존자를 구조하면 개인 의뢰를 받을 수 있습니다.'}</p>`}
        </section>
      </div>
    </section>`;
  }
  globalThis.IronContactDialog={panel,progress};
})();
