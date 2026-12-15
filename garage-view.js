(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const format=n=>n.toLocaleString('ko-KR');
  const {CHASSIS,UPGRADES}=IronProgress;

  function fleet(tier,skin){
    return CHASSIS.map((chassis,i)=>{
      const unlocked=i<tier,selected=skin===chassis.id;
      return `<article class="garage-skin-card" data-selected="${selected}" data-locked="${!unlocked}">
        <div class="garage-skin-label"><span>${i+1}단계</span>${i+1===tier?'<strong>운용 차체</strong>':''}</div>
        <canvas width="290" height="164" data-chassis-art="${chassis.id}" aria-hidden="true"></canvas>
        <h4>${chassis.name}</h4>
        ${unlocked?`<button type="button" data-vehicle-skin="${chassis.id}" aria-pressed="${selected}" aria-label="${chassis.name} 스킨">${selected?'적용 중':'스킨 적용'}</button>`:
          '<span class="garage-skin-lock">차량 교체로 해금</span>'}
      </article>`;
    }).join('');
  }
  function exchange(chassis,items,progress){
    if(!chassis)return '<p class="garage-fleet-complete">최종 차체 해금 완료</p>';
    const materials=Object.entries(chassis.materials);
    const canReplace=progress.complete&&materials.every(([id,count])=>(items[id]||0)>=count);
    return `<section class="garage-exchange" aria-labelledby="garageExchangeTitle">
      <div class="garage-exchange-heading">
        <h3 id="garageExchangeTitle">차량 교체 · ${chassis.name}</h3>
        <span>${progress.complete?'현재 차량 강화 완료':`현재 차량 강화 ${progress.bought} / ${progress.total}`}</span>
      </div>
      <ul class="garage-materials">${materials.map(([id,count])=>{
        const owned=items[id]||0;
        return `<li data-enough="${owned>=count}">${IronBaseCampaign.icon(id)}<span>${IronBaseCampaign.ITEMS[id].name}</span>
          <b aria-label="보유 ${owned}개, 필요 ${count}개">${owned} / ${count}</b></li>`;
      }).join('')}</ul>
      <div class="garage-exchange-action">
        <p>회수품은 작전 중 생존자를 구조해 얻습니다.</p>
        <button class="garage-deploy" type="button" data-vehicle-replace="${chassis.id}" ${canReplace?'':'disabled'}>회수품을 사용해 교체</button>
      </div>
    </section>`;
  }
  function upgrades(profile){
    const {levels,credits,garage:{tier}}=profile.data;
    return Object.entries(UPGRADES).map(([id,u])=>{
      const level=levels[id],progress=Math.min(u.perTier,Math.max(0,level-u.perTier*(tier-1)));
      const cost=profile.cost(id),max=cost===null,can=!max&&credits>=cost;
      return `<article class="upgrade-card ${max?'maxed':''}">
        <div class="upgrade-card-head"><span class="upgrade-symbol" aria-hidden="true">${u.icon}</span><div>
          <h4>${u.name}</h4><span>이번 단계 ${progress} / ${u.perTier}</span></div></div>
        <p>${u.desc}</p>
        <div class="upgrade-values"><strong>${u.display(level)}</strong><span>${max?`누적 ${level} / ${u.max}`:`다음 ${u.display(level+1)}`}</span></div>
        <div class="upgrade-track" aria-hidden="true">${Array.from({length:u.perTier},(_,i)=>`<i class="${i<progress?'filled':''}"></i>`).join('')}</div>
        <button type="button" data-upgrade="${id}" ${can?'':'disabled'}>${max?'강화 완료':can?`${format(cost)} C로 강화`:`${format(cost)} C 필요`}</button>
      </article>`;
    }).join('');
  }

  class GarageView {
    constructor(api){
      this.api=api;
      this.previousFocus=null;
      const root=document.createElement('section');
      root.id='garage';root.className='garage';root.hidden=true;
      root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','garageTitle');
      root.innerHTML=`<div class="garage-top"><div><div class="garage-eyebrow">러스트벨트 기지</div>
        <h2 id="garageTitle">차량 정비소</h2><p>크레딧으로 강화하고, 구조 회수품으로 다음 차량을 해금하세요.</p></div>
        <button type="button" id="garageClose" class="garage-close">기지로 돌아가기 <kbd>ESC</kbd></button></div>
      <div class="garage-content"><aside class="garage-overview" aria-label="출격 차량">
        <div class="garage-vehicle"><canvas width="470" height="268" id="garageVehicleArt" aria-hidden="true"></canvas>
          <div class="garage-vehicle-label" id="garageVehicle"></div></div>
        <div class="garage-wallet"><small>보유 크레딧</small><strong id="garageCredits"></strong></div>
        <div class="garage-stats" id="garageStats"></div>
        <button type="button" id="garageDeploy" class="garage-deploy">출격 준비</button>
        <p class="garage-save-note" id="garageSave" hidden>브라우저에 진행 상황을 저장할 수 없습니다.</p>
      </aside><div class="garage-workbench">
        <section aria-labelledby="garageSkinHeading">
          <div class="garage-section-head"><h3 id="garageSkinHeading">차량 스킨</h3><span>출격 성능은 해금한 최고 차량 단계의 강화를 따릅니다.</span></div>
          <div id="garageFleet" class="garage-fleet"></div>
        </section>
        <div id="garageExchange"></div>
        <section aria-labelledby="garageUpgradeHeading">
          <div class="garage-section-head"><h3 id="garageUpgradeHeading" tabindex="-1"></h3><span id="garageTierProgress"></span></div>
          <div id="upgradeCards" class="upgrade-cards"></div>
        </section>
      </div></div><div class="garage-notice" id="garageNotice" role="status" aria-live="polite"></div>`;
      document.body.append(root);
      this.root=root;
      root.addEventListener('click',e=>{
        const button=e.target.closest('button');
        if(!button)return;
        if(button.id==='garageClose')api.onClose();
        else if(button.id==='garageDeploy')api.onDeploy();
        else this.act(button);
      });
      root.addEventListener('keydown',e=>{
        if(e.key!=='Tab')return;
        const all=[...root.querySelectorAll('button:not(:disabled)')],first=all[0],last=all.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
      });
    }
    act(button){
      const {upgrade,vehicleReplace,vehicleSkin}=button.dataset,profile=this.api.getProfile();
      let result,message,focus;
      if(upgrade){
        result=profile.buy(upgrade);
        message=`${UPGRADES[upgrade].name} 강화 완료`;
        focus=`[data-upgrade="${upgrade}"]:not(:disabled)`;
      }else if(vehicleReplace){
        result=profile.replaceChassis(vehicleReplace);
        message=result.ok?`${result.chassis.name} 해금 · ${profile.data.garage.tier}단계 강화가 열렸습니다.`:'';
        focus='#garageUpgradeHeading';
      }else if(vehicleSkin){
        result=profile.selectSkin(vehicleSkin);
        message='스킨을 적용했습니다.';
        focus=`[data-vehicle-skin="${vehicleSkin}"]`;
      }else return;
      this.render();
      this.notify(result.ok?message:result.reason);
      if(result.ok)this.api.onPurchase?.();
      const next=this.root.querySelector(focus)||this.root.querySelector('[data-vehicle-replace]:not(:disabled)')||$('garageUpgradeHeading');
      next.focus({preventScroll:true});
    }
    open(){
      this.previousFocus=document.activeElement;
      this.root.hidden=false;this.root.scrollTop=0;
      document.querySelector('header').inert=true;document.querySelector('main').inert=true;
      document.body.classList.add('garage-open');
      $('garageNotice').textContent='';
      this.render();
      $('garageClose').focus({preventScroll:true});
    }
    close(){
      this.root.hidden=true;
      document.querySelector('header').inert=false;document.querySelector('main').inert=false;
      document.body.classList.remove('garage-open');
      if(this.previousFocus?.isConnected)this.previousFocus.focus({preventScroll:true});
    }
    notify(message){
      $('garageNotice').textContent=message;
      clearTimeout(this.noticeTimer);
      this.noticeTimer=setTimeout(()=>$('garageNotice').textContent='',3500);
    }
    render(){
      const profile=this.api.getProfile(),d=profile.data,v=profile.vehicle();
      const {tier,skin}=v,chassis=CHASSIS.find(entry=>entry.id===skin),progress=profile.tierProgress();
      const career=IronCareer.sortie(d.base.career,v.cargo);
      $('garageCredits').textContent=format(d.credits)+' C';
      $('garageSave').hidden=profile.saved;
      $('garageVehicle').innerHTML=`<span>${tier}단계 차체 · ${chassis.code} 스킨</span><strong>${chassis.name}</strong>`;
      $('garageStats').innerHTML=`<div><span>최대 내구도</span><strong>${v.maxHp+career.hull} HP</strong></div>
        <div><span>이동 속도</span><strong>${Math.round(v.speed)} SPD</strong></div>
        <div><span>피해 감소</span><strong>${Math.round(v.reduction*100)}%</strong></div>
        <div><span>짐칸 정원</span><strong>${career.cargo}명</strong></div>`;
      $('garageFleet').innerHTML=fleet(tier,skin);
      $('garageExchange').innerHTML=exchange(CHASSIS[tier],d.base.items,progress);
      $('garageUpgradeHeading').textContent=`${tier}단계 차량 강화`;
      $('garageTierProgress').textContent=`${progress.bought} / ${progress.total} 완료`;
      $('upgradeCards').innerHTML=upgrades(profile);
      IronQuarter.paintVehiclePreview($('garageVehicleArt'),skin,d.levels);
      for(const preview of $('garageFleet').querySelectorAll('canvas')){
        IronQuarter.paintVehiclePreview(preview,preview.dataset.chassisArt);
      }
    }
  }
  globalThis.GarageView=GarageView;
})();
