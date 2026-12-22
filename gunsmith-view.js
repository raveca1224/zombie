(() => {
  'use strict';
  const stats=[
    ['damage','한 발 피해',n=>String(n)],
    ['capacity','장탄수',n=>n+'발'],
    ['rate','연사 속도',n=>n.toFixed(1)+'발/초'],
    ['reload','재장전',n=>n.toFixed(2)+'초',true]
  ];
  const meleeStats=[
    ['damage','절단 피해',n=>String(n)],
    ['reach','공격 범위',n=>Math.round(n)],
    ['rate','공격 속도',n=>n.toFixed(1)+'회/초'],
    ['arc','휘두름 각도',n=>Math.round(n*180/Math.PI)+'°']
  ];
  function panel(base,{family='pistol',credits=0}={},close,note){
    const list=IronGuns.models[family],active=IronGuns.configure(family,base.guns),skin=IronGuns.get(active.skinId);
    const locked=IronGuns.locked(base,family),armory=new IronArmory.Armory({},[],family),rows=family==='chainsaw'?meleeStats:stats;
    const cards=list.map(model=>{
      const spec=IronGuns.spec(model.id),owned=IronGuns.owned(base.guns,model);
      const equipped=active.modelId===model.id,shown=active.skinId===model.id;
      return `<article class="gunsmith-card" data-gun-card="${model.id}">
        <div class="gunsmith-card-head"><h3>${spec.title}</h3><span>${IronGuns.mode(spec)}</span></div>
        <div class="gunsmith-preview">${IronWeaponArt.assembly(armory,{prefix:'shop-'+model.id,skin:model.id,frame:'shop'})}</div>
        <dl class="gunsmith-stats">${rows.map(([key,label,format,lower])=>{
          const difference=spec[key]-active[key],better=lower?difference<0:difference>0;
          const delta=Math.abs(difference)>1e-4?`<small class="${better?'is-better':'is-lower'}">${difference>0?'+':'−'}${format(Math.abs(difference))}</small>`:'';
          return `<div><dt>${label}</dt><dd>${format(spec[key])}${delta}</dd></div>`;
        }).join('')}</dl>
        ${owned?`<div class="gunsmith-actions">
          <button class="secondary-btn" data-gun-action="equip" data-gun-id="${model.id}" ${locked||equipped?'disabled':''}>${equipped?'성능 적용 중':'성능 적용'}</button>
          <button class="secondary-btn" data-gun-action="skin" data-gun-id="${model.id}" ${locked||shown?'disabled':''}>${shown?'외형 적용 중':'외형만 적용'}</button>
        </div>`:`<button class="primary-btn gunsmith-buy" data-gun-action="buy" data-gun-id="${model.id}" ${locked||credits<model.price?'disabled':''}>
          <span>${locked?'잠김':credits<model.price?'크레딧 부족':'제작'}</span><b>${model.price.toLocaleString()} C</b></button>`}
      </article>`;
    }).join('');
    return `${close}<h2 class="modal-title" id="modalTitle">총기 상인</h2>
      <div class="gunsmith-toolbar">
        <div class="gunsmith-tabs" role="group" aria-label="총기 종류">
          <button data-gun-family="pistol" aria-pressed="${family==='pistol'}">권총</button>
          <button data-gun-family="shotgun" aria-pressed="${family==='shotgun'}">샷건</button>
          <button data-gun-family="chainsaw" aria-pressed="${family==='chainsaw'}">전기톱</button>
          <button data-gun-family="rifle" aria-pressed="${family==='rifle'}">소총</button>
        </div>
        <span class="gunsmith-wallet" aria-label="보유 크레딧">${credits.toLocaleString()} C</span>
      </div>
      <div class="gunsmith-loadout">
        <div><small>현재 성능</small><strong>${active.title} · ${IronGuns.mode(active)}</strong></div>
        <div><small>현재 외형</small><strong>${skin.code} ${skin.name}</strong></div>
        ${base.guns?.loadouts?.[family]?.skin?`<button class="secondary-btn" data-gun-action="match" data-gun-id="${active.modelId}" ${locked?'disabled':''}>성능과 외형 맞추기</button>`:''}
      </div>
      <p class="gunsmith-note">${locked?'소총 해금 조건 · 통신소에 메인 스토리 3장 완료 보고':'같은 종류의 총기는 부착물을 공유합니다. 수치는 현재 성능 기준으로 비교합니다.'}</p>
      ${note}<div class="gunsmith-grid">${cards}</div>`;
  }
  globalThis.IronGunsmithView={panel};
})();
