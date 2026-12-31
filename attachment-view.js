/* Read-only build comparisons shared by combat choices and the workshop. */
(() => {
  'use strict';
  const {PARTS,number}=IronArmory;
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function effects(description){
    const lines=String(description||'기본 효과').split(' · ').filter(Boolean);
    return `<span class="part-effects">${lines.map(line=>{
      const demerit=line.startsWith('▼');
      const content=line.split(/([+−-]?\d+(?:\.\d+)?(?:%p?|초|발|명|배|°)?)/).map((text,i)=>i%2?`<b>${escape(text)}</b>`:escape(text)).join('');
      return `<span${demerit?' class="part-demerit"':''}>${content}</span>`;
    }).join('')}</span>`;
  }
  function compare(model,modules,slot,id,rank){
    const previousId=model.slots[slot],previous=PARTS[previousId],incoming=PARTS[id];
    const previousRank=model.level(previousId,slot),upgrade=previousId===id;
    const detail=(key,r)=>modules[key]?.detail(r,model.weapon)||PARTS[key]?.desc;
    return `<span class="part-comparison" data-comparison="${upgrade?'upgrade':'replace'}">
      <span class="part-comparison-side part-comparison-before">
        <span class="part-comparison-label">현재 ${previous?.effect?`· Lv.${previousRank}`:''}</span>
        ${upgrade?'':`<b class="part-comparison-name">${escape(previous?.name||'빈 장착점')}</b>`}
        ${effects(detail(previousId,previousRank))}
      </span>
      <span class="part-comparison-side part-comparison-after">
        <span class="part-comparison-label">${upgrade?'강화 후':'교체 후'} · Lv.${rank}</span>
        ${upgrade?'':`<b class="part-comparison-name">${escape(incoming.name)}</b>`}
        ${effects(detail(id,rank))}
      </span>
    </span>`;
  }
  const stats=[
    ['damage','공격력',n=>number(n)],
    ['projectiles','동시 발사',n=>number(n)+'발'],
    ['capacity','장탄수',n=>number(n)+'발'],
    ['size','탄환 크기',(n,s)=>number(n)+(s.maxSize>n+.01&&number(s.maxSize)!==number(n)?'–'+number(s.maxSize):'')+'%'],
    ['crit','치명타 확률',n=>number(n)+'%'],
    ['critDamage','치명타 피해',n=>number(n)+'%'],
    ['reload','재장전',n=>number(n)+'초',true],
    ['rate','격발 속도',n=>number(n)+'회/초'],
    ['velocity','탄속',n=>number(n)],
    ['dashCooldown','대시 대기',n=>number(n)+'초',true],
    ['dashDuration','대시 지속',n=>number(n)+'초'],
    ['dashInvul','대시 무적',n=>n>0?number(n)+'초':'없음'],
    ['dashLeech','대시 흡혈',n=>n>0?'+'+number(n)+' HP':'없음']
  ];
  const meleeStats=[
    ['damage','절단 공격력',n=>number(n)],
    ['reach','공격 범위',n=>number(n)],
    ['arc','휘두름 각도',n=>number(n)+'°'],
    ['rate','공격 속도',n=>number(n)+'회/초'],
    ['crit','치명타 확률',n=>number(n)+'%'],
    ['critDamage','치명타 피해',n=>number(n)+'%'],
    ['dashCooldown','대시 대기',n=>number(n)+'초',true],
    ['dashDuration','대시 지속',n=>number(n)+'초'],
    ['dashInvul','대시 무적',n=>n>0?number(n)+'초':'없음'],
    ['dashLeech','대시 흡혈',n=>n>0?'+'+number(n)+' HP':'없음']
  ];
  function readout(current,after=null){
    const list=(current.melee?meleeStats:stats).filter(([key])=>
      (key!=='dashInvul'&&key!=='dashLeech')||(current[key]||0)>0||(after?.[key]||0)>0
    );
    return `<section class="weapon-readout" aria-label="현재 무기 스탯">
      <div class="weapon-readout-head"><strong>${current.melee?'전기톱 · 차체 스탯':'총기 · 차체 스탯'}</strong><span>${after?'선택 후 변화':''}</span></div>
      <dl>${list.map(([key,label,format,lowerBetter])=>{
        const before=format(current[key],current),next=after&&format(after[key],after),changed=next&&next!==before;
        const change=key==='size'&&after?.size===current.size?after.maxSize-current.maxSize:(after?.[key]??current[key])-current[key];
        return `<div data-stat="${key}"><dt>${label}</dt><dd class="${changed?(change*(lowerBetter?-1:1)>0?'improved':'reduced'):''}">${before}${changed?` <span aria-label="에서">→</span> <b>${next}</b>`:''}</dd></div>`;
      }).join('')}</dl>
      <p>${current.melee?'무탄약 근접 무기 · 공격 범위 안의 모든 적을 동시 타격합니다 (관통 적용 불가).':'거리·상태이상 등 조건부 보너스는 부착물 효과에 표시합니다. 장전 시간은 현재 잔탄 기준입니다.'}</p>
    </section>`;
  }
  globalThis.IronAttachmentView={effects,compare,readout};
})();
