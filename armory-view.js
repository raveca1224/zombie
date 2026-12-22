(() => {
  'use strict';
  const {PARTS,SLOTS,AMMO_SLOTS,rankLabel}=IronArmory;
  const EXTENSION_SLOTS=Object.keys(SLOTS).filter(slot=>SLOTS[slot].kinds.includes('core')||SLOTS[slot].branch==='extension'||SLOTS[slot].branch==='chassis'||slot==='grenadeFuse'||IronLauncher.extraSlots.includes(slot));
  const $=id=>document.getElementById(id);
  const ICON_PATHS={
    slide:'M4 13h36v12H4zm5 2v8m5-8v8m6-7h16',
    frame:'M4 12h38v10H29l-6 9H10l-6-8zm7 11h11',
    gripPanel:'M14 5h22l-5 31H9zm0 14h18m-19 6h18m-19 6h18',
    grip:'M7 9h32v7H31l-7 19H15V16H7zM15 22h12m-13 6h11',
    stock:'M5 12h7l15 5h15v7H27L12 32H5zM10 18h13l-10 8h-3',
    barrel:'M5 16h28v8H5zM11 13v14m18-14v14m4-10h8v4h-8',
    magazineBase:'M8 19h30v8l-8 5H16l-8-5zM14 23h18',
    magazine:'M12 8h22v9l-4 18H15l-3-18zM16 14h14m-13 7h12m-11 7h10',
    ammo:'M16 32V16l6-10 6 10v16zM16 16h12M13 33h18',
    muzzle:'M6 16h26l8 4-8 5H6zM15 13v15m6-15v15m6-15v15',
    optic:'M7 21h29M12 17l6-7h15v15H12zM17 25v6h13v-6M24 13v9m-5-4h10',
    trigger:'M9 10h25v12l-9 10H14L9 23zM23 20q-8 7-1 15l6 2M14 15h12',
    control:'M12 10h22v24H12zM18 17h10m-10 6h10M8 14h4m-4 8h4m-4 8h4m22-16h4m-4 8h4m-4 8h4',
    core:'M12 13l11-6 11 6v16l-11 6-11-6zM12 13l11 7 11-7M23 20v15',
    payload:'M15 32V18l8-12 8 12v14zM15 21h16M23 13v12m-4-8h8'
  };
  function icon(type,extra=''){return `<svg class="part-icon ${extra}" viewBox="0 0 46 42" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="${ICON_PATHS[type]||ICON_PATHS.core}"/></svg>`;}
  const POS={stock:[9,47],scope:[12,10],control:[31,10],controlForward:[50,10],barrel:[69,10],muzzle:[88,10],grenadeSight:[13,70],grenadeSightForward:[38,70],underbarrel:[63,70],grenadeBarrel:[88,70],magazine:[13,91],magazineBase:[37,91],trigger:[63,91],grenadeAmmo:[88,91]};
  const PISTOL_POS={scope:[50,11],slide:[84,11],stock:[16,29],frame:[16,51],barrel:[84,33],
    gripPanel:[16,73],trigger:[50,73],muzzle:[84,73],magazine:[30,90],magazineBase:[70,90]};
  function treeSlots(layout,parent=null){return Object.entries(layout).filter(([,s])=>s.parent===parent).flatMap(([id,s])=>[[id,s],...treeSlots(layout,id)]);}

  class ArmoryView {
    constructor(api){
      this.api=api;this.selected='ammoHead';this.inspected=null;this.zoom=1;this.filter='slot';this.query='';this.compatibleOnly=false;this.previousFocus=null;
      const root=document.createElement('section');root.id='armory';root.className='armory';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','armoryTitle');
      root.innerHTML=`
        <div class="armory-top"><div><div class="armory-eyebrow"><span class="live-dot"></span> APC-07 / WEAPON WORKBENCH <span class="bench-version">35</span></div><h2 id="armoryTitle">총기 확인하기<span>WEAPON CHECK</span></h2></div><div class="bench-top-actions"><span class="bench-paused">Ⅱ <span id="benchState">전투 일시정지</span></span><button id="armoryClose" class="bench-return">돌아가기 <kbd>ESC</kbd></button></div></div>
        <div class="modding-steps"><span class="step-current">부위 확인</span><span>효과 확인</span><span>레벨업에서 선택</span><p id="moddingGuide">총기 그림의 장착점을 누르세요.</p></div><div class="armory-body">
          <nav class="part-tree-panel" aria-label="총기 부품 구조"><div class="bench-panel-title"><span>총기 구조</span><small>ASSEMBLY</small></div><div class="tree-root">${icon('control')}<div><strong id="benchWeaponName">M-01 전술 소총</strong><small>기본 몸체</small></div><span class="fixed-tag">고정</span></div><div id="partTree" class="part-tree"></div><div class="tree-legend"><span><i></i> 장착됨</span><span><i class="empty-dot"></i> 빈 슬롯</span><span>⌁ 상위 부품 필요</span></div></nav>
          <div class="bench-center"><div class="bench-canvas-head"><div><span class="armory-eyebrow">SIDE PROFILE / TACTICAL ASSEMBLY</span><h3 id="benchWeaponCode">M-01 <span>/</span> 20mm</h3></div><div class="view-tools" aria-label="총기 확대 도구"><button data-zoom="-0.1" aria-label="총기 축소">−</button><button id="zoomReset" aria-label="확대율 초기화">100%</button><button data-zoom="0.1" aria-label="총기 확대">＋</button></div></div>
            <div class="turret-stage" id="turretStage"><div class="stage-corner top-left"></div><div class="stage-corner bottom-right"></div><div class="stage-coordinate" id="benchStageCode">M-01 / SIDE PROFILE</div><div class="stage-surface" id="stageSurface"><div id="turretArt" class="turret-art"></div><svg class="mount-lines" id="mountLines" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"></svg><div id="mountPoints"></div></div><div class="stage-guide">총기 장착점 · 탄약은 완성 모습으로 표시<span>SCROLL TO ZOOM</span></div></div>
            <div class="extension-mounts" id="extensionMounts" hidden></div><div id="ammoBreakdown"></div>
            <section id="benchKeystone" class="bench-keystone" aria-label="장착 키 파츠"></section>
            <div id="partDetail" class="part-detail"></div>
          </div>
          <aside class="stash-panel" aria-label="부품 도감"><div class="bench-panel-title"><span>부품 도감</span><small id="stashCount"></small></div><label class="stash-search"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="8" cy="8" r="5"/><path d="m12 12 5 5"/></svg><input id="partSearch" type="search" placeholder="이름·효과 검색" aria-label="부품 이름과 규격 검색" autocomplete="off"></label><div class="stash-filters"><button data-filter="slot" class="active">선택 장착점</button><button data-filter="all">전체 부품</button></div><label class="compatible-toggle"><input type="checkbox" id="compatibleOnly"> 현재 레벨업 후보만</label><div class="stash-context" id="stashContext"></div><div class="stash-list" id="stashList"></div><div class="stash-footnote">전투 중 레벨업에서 3개 중 1개를 선택합니다.<br>장착한 부품은 레벨업이나 보스 이벤트에서 강화할 수 있습니다.</div></aside>
          <aside id="benchSynergies" class="synergy-panel bench-synergies" aria-label="장착 시너지" tabindex="0"></aside>
        </div><div class="armory-bottom"><div class="assembly-status" id="assemblyStatus"></div><div class="bench-bottom-actions"><span class="fixed-build-note">보스 이벤트에서 조건부 교체 가능</span><span>E 총기 확인 · ESC 복귀</span></div></div><div class="bench-toast" id="benchToast" role="status" aria-live="polite"></div>`;
      document.body.append(root);this.root=root;
      this.synergyTracker=new IronSynergy.Tracker($('benchSynergies'));
      this.stageResize=new ResizeObserver(()=>{if(!this.root.hidden)this.renderStage();});this.stageResize.observe($('stageSurface'));
      root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
        if(b.dataset.mount){this.select(b.dataset.mount);return;}
        if(b.dataset.part){this.inspected=b.dataset.part;this.renderSelection();return;}if(b.dataset.fit){this.select(b.dataset.fit);return;}
        if(b.dataset.zoom){this.setZoom(this.zoom+Number(b.dataset.zoom));return;}
        if(b.dataset.filter){this.filter=b.dataset.filter;this.renderStash();return;}
        if(b.id==='zoomReset'){this.setZoom(1);return;}
        if(b.id==='armoryClose'){api.onClose();return;}
      });
      $('partSearch').addEventListener('input',e=>{this.query=e.target.value.trim();this.renderStash();});
      $('compatibleOnly').addEventListener('change',e=>{this.compatibleOnly=e.target.checked;this.renderStash();});
      $('turretStage').addEventListener('wheel',e=>{e.preventDefault();this.setZoom(this.zoom+(e.deltaY<0?.05:-.05));},{passive:false});
      root.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const all=[...root.querySelectorAll('button:not(:disabled),input,[tabindex="0"]')].filter(x=>x.getClientRects().length);const first=all[0],last=all.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}});
      $('circuit').addEventListener('click',e=>{const b=e.target.closest('[data-mount]');if(b){api.onOpen();this.select(b.dataset.mount);}});
      $('inventory').addEventListener('click',e=>{const b=e.target.closest('[data-inspect]');if(!b)return;const model=api.getModel(),id=b.dataset.inspect;api.onOpen();this.selected=model.location(id)||Object.keys(model.layout).find(s=>model.compatibility(s,id).ok)||Object.keys(model.layout).find(s=>model.layout[s].kinds.includes(PARTS[id].kind))||'ammoHead';this.inspected=id;this.render();});
    }
    open(returnTo){this.previousFocus=document.activeElement;document.querySelector('header').inert=true;document.querySelector('main').inert=true;this.root.hidden=false;document.body.classList.add('armory-open');$('benchState').textContent=returnTo==='briefing'?'도감 · 출격 전 장착 없음':'전투 일시정지 · 총기 확인';this.render();$('armoryClose').focus({preventScroll:true});}
    close(){this.root.hidden=true;document.querySelector('header').inert=false;document.querySelector('main').inert=false;document.body.classList.remove('armory-open');if(this.previousFocus?.isConnected)this.previousFocus.focus({preventScroll:true});}
    notify(message){$('benchToast').textContent=message;$('benchToast').classList.add('show');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>$('benchToast').classList.remove('show'),3200);}
    setZoom(n){this.zoom=Math.max(.8,Math.min(1.4,n));$('turretArt').style.transform=`scale(${this.zoom})`;$('zoomReset').textContent=Math.round(this.zoom*100)+'%';this.renderStage();}
    select(slot){const model=this.api.getModel();if(!model.layout[slot])return;this.selected=slot;this.inspected=model.slots[slot]||null;this.render();}
    render(){
      const model=this.api.getModel(),weapon=this.api.getVehicle().weapon??IronFirearm.profile(model.weapon);
      if(!model.layout[this.selected]){this.selected=model.layout.ammoHead?'ammoHead':'barrel';this.inspected=null;}
      if(this.inspected&&!IronArmory.supports(model.weapon,this.inspected))this.inspected=null;
      this.renderSidebar();
      if(this.root.hidden)return;
      $('benchWeaponName').textContent=weapon.title;
      $('benchWeaponCode').innerHTML=`${weapon.code} <span>/</span> ${weapon.id==='pistol'?'권총':weapon.ammoLabel}`;
      $('benchStageCode').textContent=weapon.code+' / SIDE PROFILE';
      this.renderSelection();this.renderStatus();
    }
    renderSidebar(){
      const model=this.api.getModel(),mods=this.api.getModules(),vehicle=this.api.getVehicle(),SLOTS=model.layout;
      const pistol=model.weapon==='pistol',shotgun=model.weapon==='shotgun',chainsaw=model.weapon==='chainsaw',ids=Object.keys(mods).filter(id=>IronArmory.supports(model.weapon,id));
      $('activeWeaponName').textContent=(vehicle.weapon??IronFirearm.profile(model.weapon)).title;
      const handling=this.api.getHandling?.()||model.magazineStats(vehicle.ammo);
      const mult=model.modifiers();
      const csReach=chainsaw?Math.round((vehicle.weapon?.reach||165)*(mult.range||1)):0;
      const csArc=chainsaw?Math.min(360,Math.round(((vehicle.weapon?.arc||Math.PI*.72)*(mult.fan||1))*180/Math.PI)):0;
      $('weaponLogistics').innerHTML=chainsaw?`<div><small>공격 범위</small><strong>${csReach}<span>RNG</span></strong></div><div><small>휘두름 각도</small><strong>${csArc}<span>°</span></strong></div><p>탄약 없음 · 범위 안 모든 적 동시 절단 (관통 적용 불가)</p>`:`<div><small>최대 탄약</small><strong>${handling.capacity}<span>발</span></strong></div><div><small>현재 잔탄 기준 재장전</small><strong>${handling.reloadDuration.toFixed(2)}<span>s</span></strong></div><p>탄창·밑판·트리거·개머리판으로 조정 · 추가 탄약은 R키로 장전</p>`;
      $('weaponArt').innerHTML=IronWeaponArt.assembly(model,{prefix:'sidebar-build',skin:vehicle.weapon?.skinId,keystone:vehicle.keystone});
      $('sidebarAmmo').innerHTML=IronWeaponArt.ammunition(model,{prefix:'sidebar-ammo'});
      $('circuit').innerHTML=`<div class="branch-label"><span>현재 무기·돌진기 구성</span><span>이번 작전</span></div><div class="compact-mounts">${(pistol||shotgun||chainsaw?Object.keys(SLOTS):['stock','barrel','scope','coreRear','coreForward',...AMMO_SLOTS,'underbarrel','grenadeAmmo','grenadeBarrel','grenadeSight','grenadeSightForward',...IronLauncher.extraSlots.filter(slot=>model.availableTags(slot).length),'magazine','magazineBase','trigger','control','controlForward','muzzle','chassisDash','chassisSub']).filter(s=>SLOTS[s]).map(s=>{const p=PARTS[model.slots[s]];return `<button class="compact-mount ${p?'filled':''}" data-mount="${s}"><span class="compact-number">${SLOTS[s].code}</span>${icon(p?.icon||'core')}<span><small>${SLOTS[s].name}</small><strong>${p?p.short:'＋ 빈 장착점'}</strong></span></button>`;}).join('')}</div>`;
      const label=b=>Object.keys(model.settings(b)).map(k=>mods[k].short).join(' · ')||(chainsaw?'기본 절단':'일반 탄환');
      const gl=IronLauncher.stats(model),grip=IronForegrips.active(model);
      const dashNote=['chassisDash','chassisSub'].map(s=>PARTS[model.slots[s]]?.short).filter(Boolean).join(' · ')||'레벨업에서 선택';
      const ds=pistol&&globalThis.IronPistol?.droneStats?IronPistol.droneStats(model):null;
      const droneNote=ds?.count?`드론 ${ds.count}기 출격${ds.synergyDrone?' · ★ '+ds.synergyDrone.name:''}`:'드론 부품 장착 시 고유 드론 소환';
      $('slotNote').innerHTML=pistol?`<div class="effect-summary"><small>권총탄</small><span>${label('main')}</span></div><div class="effect-summary"><small>캐리어 드론</small><span>${droneNote}</span></div><div class="effect-summary"><small>차체 돌진기</small><span>${dashNote}</span></div>`:shotgun?`<div class="effect-summary"><small>12G 산탄</small><span>${label('main')}</span></div><div class="effect-summary"><small>펌프 튜브</small><span>${PARTS[model.slots.magazine]?.short||'12G 단발 약실'}</span></div><div class="effect-summary"><small>차체 돌진기</small><span>${dashNote}</span></div>`:chainsaw?`<div class="effect-summary"><small>전기톱 절단</small><span>${label('main')}</span></div><div class="effect-summary"><small>구동 모터</small><span>${PARTS[model.slots.magazine]?.short||'기본 모터'}</span></div><div class="effect-summary"><small>차체 돌진기</small><span>${dashNote}</span></div>`:`<div class="effect-summary"><small>본탄</small><span>${label('main')}</span></div><div class="effect-summary"><small>파편</small><span>${(model.settings('main').split||model.settings('main').timerSplit)?label('child')+' · 탄약 부품 공통':'분열 탄피 필요'}</span></div><div class="effect-summary">${grip?'<small>손잡이</small>':'<small>유탄</small>'}<span>${grip?grip.short:gl.ready?`${Math.round(gl.damage)} 피해 · 범위 ${Math.round(gl.radius)} · ${gl.cooldown.toFixed(1)}s`:'발사기를 레벨업에서 획득'}</span></div><div class="effect-summary"><small>차체 돌진기</small><span>${dashNote}</span></div>`;
      $('inventory').innerHTML=ids.map(id=>{const m=mods[id];return `<button class="inventory-button ${model.location(id)?'equipped':''} ${!model.owned(id)?'unowned':''}" data-inspect="${id}" title="${PARTS[id].name}${model.owned(id)?'':' · 미획득'}" aria-label="${PARTS[id].name}${model.owned(id)?' 검사':' 미획득'}">${model.owned(id)?`<b>${model.locations(id).length>1?model.locations(id).length+'곳':model.level(id)}</b>`:''}<span class="module-icon">${m.icon}</span><small>${m.short}</small></button>`;}).join('');
      const {installed,max:maxSlots}=model.slotProgress();
      $('inventoryCount').textContent=`장착 ${installed} / ${maxSlots}개 · 보유 ${ids.filter(k=>model.owned(k)).length} / ${ids.length}종`;
      $('statDamage').innerHTML=`${Math.round(vehicle.damage*mult.damage*(vehicle.career?.damage||1))}<span>DMG</span>`;$('statRate').innerHTML=`${(vehicle.rate*mult.rate*(chainsaw?1:(model.settings('main').burst+1||1)*(1+(model.settings('main').multi||0)+(model.settings('main').volley||0)/4))).toFixed(1)}<span>${chainsaw?'SWING':'RPS'}</span>`;$('statSpeed').innerHTML=`${Math.round(vehicle.speed)}<span>SPD</span>`;
      $('modeLabel').textContent=this.api.getMode()==='sandbox'?'TEST RANGE / INVINCIBLE':'SURVIVAL / 20 MIN';
    }
    renderTree(){const model=this.api.getModel();$('partTree').innerHTML=treeSlots(model.layout).map(([s,d])=>{const id=model.slots[s],p=PARTS[id],reason=model.slotReason(s);return `<button class="tree-node ${s===this.selected?'selected':''} ${p?'equipped':''} ${reason?'unavailable':''}" data-mount="${s}" style="--depth:${d.depth}" aria-pressed="${s===this.selected}" aria-label="${d.name}: ${p?p.name:reason||'빈 장착점'}"><span class="tree-connector"></span><span class="tree-index">${d.code}</span><span class="tree-text"><small>${d.name}${d.branch==='child'?'<em>FRAG</em>':''}</small><strong>${p?p.short:reason?'상위 부품 필요':'빈 장착점'}</strong></span><span class="tree-indicator">${p?'●':reason?'⌁':'＋'}</span></button>`;}).join('');}
    renderStage(){
      const model=this.api.getModel();$('turretArt').innerHTML=this.turretSvg(model);
      $('ammoBreakdown').innerHTML=IronWeaponArt.ammunition(model,{prefix:'bench-ammo'});
      const SLOTS=model.layout,available=EXTENSION_SLOTS.filter(slot=>model.availableTags(slot).length);
      const extensions=$('extensionMounts');
      extensions.hidden=!available.length;
      extensions.innerHTML=available.map(slot=>{
        const id=model.slots[slot],part=PARTS[id];
        return `<button data-mount="${slot}" aria-pressed="${this.selected===slot}"><small>${SLOTS[slot].name}</small><strong>${part?.short||'빈 장착점'}</strong></button>`;
      }).join('');
      const rect=$('stageSurface').getBoundingClientRect(),width=rect.width||800,height=rect.height||420,anchors=IronWeaponArt.layout(width,height,this.zoom,'bench',model.slots,model.weapon),positions=model.weapon==='pistol'?PISTOL_POS:width<640?{...POS,scope:[16,10],control:[50,10],controlForward:[84,10],barrel:[50,27],muzzle:[84,27]}:POS;
      $('mountLines').innerHTML=Object.entries(SLOTS).filter(([s])=>positions[s]).map(([s])=>{const [x,y]=positions[s],ax=anchors[s].x/width*100,ay=anchors[s].y/height*100;return `<path class="${s===this.selected?'selected':''} ${model.slotReason(s)?'unavailable':''}" d="M${x*10} ${y*10}L${x*10} ${ay*10}L${ax*10} ${ay*10}"/><circle cx="${ax*10}" cy="${ay*10}" r="3" class="${s===this.selected?'selected':''}"/>`;}).join('');
      $('mountPoints').innerHTML=Object.entries(SLOTS).filter(([s])=>positions[s]).map(([s,d])=>{const p=PARTS[model.slots[s]],reason=model.slotReason(s),[x,y]=positions[s];return `<button class="mount-point ${s===this.selected?'selected':''} ${p?'equipped':''} ${reason?'unavailable':''}" data-mount="${s}" style="left:${x}%;top:${y}%" aria-pressed="${s===this.selected}" title="${reason||p?.name||d.name}"><span class="mount-code">${d.code}</span><span><small>${d.name}</small><strong>${p?p.short:reason?'잠김':'레벨업 선택'}</strong></span>${p?'<i></i>':''}</button>`;}).join('');
    }
    renderKeystone(){
      const node=$('benchKeystone');if(!node)return;
      const ks=globalThis.IronKeystones?.resolve?.(this.api.getVehicle()?.keystone);
      if(!ks){
        node.innerHTML=`<div class="bench-ks-empty"><small>KEY PART</small><strong>장착된 키 파츠 없음</strong><span>첫 번째 보스 처치 시 3중 1택으로 획득 · 이후 보스에서 2·3단계 진화</span></div>`;
        return;
      }
      const steps=[
        `<li><b>T1 · ${ks.base.name}</b><span>${ks.base.summary}</span></li>`,
        ks.branch?`<li><b>T2 · ${ks.branch.name}</b><span>${ks.branch.summary}</span></li>`:'',
        ks.final?`<li><b>T3 · ${ks.final.name}</b><span>${ks.final.summary}</span></li>`:''
      ].filter(Boolean).join('');
      node.innerHTML=`<div class="bench-ks-card" style="--ks-color:${ks.color}"><div class="bench-ks-head"><span class="bench-ks-icon">${ks.base.icon}</span><div><small>장착 키 파츠 · TIER ${ks.tier}</small><strong>${ks.name}</strong></div><em>${ks.base.tradeoff}</em></div><ul class="bench-ks-steps">${steps}</ul></div>`;
    }
    renderSelection(){
      this.renderTree();this.renderStage();this.renderKeystone();this.renderStash();this.renderDetail();
      const model=this.api.getModel(),part=PARTS[this.inspected],slot=model.layout[this.selected];
      this.synergyTracker.render(model);
      $('moddingGuide').textContent=part?`${slot.name} · ${part.short} · ${model.location(this.inspected)?'현재 구성':model.rewardPlacement(this.inspected)?'레벨업에서 획득 가능':'현재 획득 조건 확인'}`:'장착 부위와 현재 부품의 효과를 확인하세요.';
      this.root.querySelectorAll('.modding-steps>span').forEach((el,i)=>el.classList.toggle('step-current',i===(!part?0:1)));
    }
    renderStash(){
      const model=this.api.getModel(),SLOTS=model.layout,slot=SLOTS[this.selected],q=this.query.toLocaleLowerCase(),mods=this.api.getModules();
      const eligible=id=>!!model.rewardPlacement(id,this.selected);
      const parts=Object.entries(PARTS).filter(([id,p])=>IronArmory.supports(model.weapon,id)&&(this.filter==='all'||slot.kinds.includes(p.kind))&&(!q||`${p.name} ${p.code} ${mods[id]?.detail(1,model.weapon)||p.desc}`.toLocaleLowerCase().includes(q))&&(!this.compatibleOnly||eligible(id))).sort(([a],[b])=>(model.location(b)?4:eligible(b)?2:0)-(model.location(a)?4:eligible(a)?2:0));
      $('stashCount').textContent=parts.length.toString().padStart(2,'0')+' PARTS';$('stashContext').textContent=slot.name+' / 도감';
      this.root.querySelectorAll('[data-filter]').forEach(el=>el.classList.toggle('active',el.dataset.filter===this.filter));
      $('stashList').innerHTML=parts.length?parts.map(([id,p])=>{const loc=model.slots[this.selected]===id?this.selected:null,rank=model.slots[this.selected]===id?model.level(id,this.selected):1,choice=model.rewardPlacement(id,this.selected),label=loc?'● 현재 구성':choice?'레벨업 후보 · '+SLOTS[choice.slot].name:p.synergies?.some(tag=>model.exclusions.has(tag))?'이번 작전에서 제외':p.effect?'현재 레벨업 조건 불충족':'기본 구조 부품';return `<button class="stash-part ${this.inspected===id?'inspected':''}" data-part="${id}" aria-pressed="${this.inspected===id}"><div class="stash-part-art">${IronWeaponArt.part(id,{prefix:'stash-'+id,rank})}<span>${p.effect?'L'+rank:'STD'}</span></div><div class="stash-part-text"><small>${p.code}</small><strong>${p.name}</strong>${p.effect?`<p class="stash-effect">${mods[p.effect].detail(rank,model.weapon)}</p><span class="synergy-chips">${IronSynergy.chips(id,null,null,null,model.weapon)}</span>`:''}<span class="${choice||loc?'compatible-text':'incompatible-text'}">${label}</span></div></button>`;}).join(''):'<div class="stash-empty">조건에 맞는 부품이 없습니다.<small>검색어나 레벨업 후보 필터를 바꿔보세요.</small></div>';
    }
    renderDetail(){
      const model=this.api.getModel(),SLOTS=model.layout,slot=this.selected,id=this.inspected||model.slots[slot],p=PARTS[id],rank=model.slots[slot]===id?model.level(id,slot):1,choice=p?model.rewardPlacement(id,slot):null,compat=p?model.compatibility(slot,id,{requireOwned:false}):null;
      const modules=this.api.getModules(),equipped=model.slots[slot]===id;
      const compare=equipped&&p?.effect&&rank<IronArmory.maxRank(id);
      const effect=p?.effect?(compare?IronAttachmentView.compare(model,modules,slot,id,rank+1):
        IronAttachmentView.effects(modules[id].detail(rank,model.weapon))):'';
      const path=[];for(let key=slot;key;key=SLOTS[key].parent)path.unshift(SLOTS[key].name);
      const quipHtml=p?.quip?`<p class="part-quip">“${p.quip}”</p>`:'';
      $('partDetail').innerHTML=`<div class="detail-breadcrumb">${(this.api.getVehicle().weapon??IronFirearm.profile(model.weapon)).code} / ${path.join(' / ')}</div>${p?`<div class="detail-body"><div class="detail-part-art">${IronWeaponArt.part(id,{prefix:'detail-'+id,rank})}</div><div class="detail-copy"><div class="detail-kicker">${p.code}${p.effect?' · '+rankLabel(id,rank):''}</div><h3>${p.name}</h3>${quipHtml}${p.effect?'':`<p>${p.desc}</p>`}</div><div class="detail-actions"><span class="levelup-only-tag">${p.effect?'레벨업 선택으로 획득':'기본 구조 부품'}</span><span class="assembly-lock">${model.location(id)?model.baselineAmmo(slot)?'기본 부품 · 특수 부품 선택 가능':'현재 구성':choice?'현재 레벨업 후보':'조건 확인'}</span></div></div><div class="detail-specs"><div><small>부품 규격</small><strong>${p.mount.join(' / ')}</strong></div><div><small>장착점 규격</small><strong>${model.availableTags(slot).join(' / ')||'상위 부품 필요'}</strong></div><div><small>호환 조건</small><strong>${compat.ok?'호환됨':compat.reason}</strong></div></div>${p.effect?`<div class="detail-effect">${compare?'':`<b>${equipped?'현재 효과':'획득 시 효과'}</b>`}${effect}</div>`:''}`:`<div class="empty-detail"><span>＋</span><div><h3>${SLOTS[slot].name}</h3><p>${model.slotReason(slot)||(SLOTS[slot].branch==='grenade'&&slot!=='underbarrel'?'현재 기본 내장 부품 사용 중 · 레벨업에서 전용 부품을 선택하면 강화됩니다.':'레벨업에서 이 장착점에 맞는 부품을 선택하세요.')}</p><small>${model.availableTags(slot).join(' / ')||'상위 부품 필요'}</small></div></div>`}`;
    }
    renderStatus(){const model=this.api.getModel(),vehicle=this.api.getVehicle(),handling=this.api.getHandling?.()||model.magazineStats(vehicle.ammo,vehicle.weapon?.capacity,vehicle.weapon?.reload),m=model.settings('main'),c=model.settings('child'),mods=this.api.getModules(),label=s=>Object.keys(s).map(k=>mods[k].short).join(' + ')||'일반',mult=model.modifiers(),{installed,max:maxSlots}=model.slotProgress();const isCs=model.weapon==='chainsaw';$('assemblyStatus').innerHTML=`<span class="${model.ready()?'ready':'not-ready'}">${model.ready()?(isCs?'● 절단 준비 완료':'● 사격 준비 완료'):'! 필수 부품 미장착'}</span><div><small>${model.weapon==='pistol'?'권총탄':model.weapon==='shotgun'?'12G 산탄':isCs?'근접 전기톱':'PRIMARY'}</small> ${label(m)} ${model.weapon==='pistol'||model.weapon==='shotgun'||isCs?'':`<b>→</b> <small>FRAGMENTS</small> ${m.split||m.timerSplit?label(c):'대기'}`}</div><span class="bench-magazine">장착 ${installed} / ${maxSlots}개 · ${isCs?`무탄약 · 범위 ${Math.round((vehicle.weapon?.reach||165)*(mult.range||1))} · 각도 ${Math.min(360,Math.round(((vehicle.weapon?.arc||Math.PI*.72)*(mult.fan||1))*180/Math.PI))}°`:`최대 ${handling.capacity}발 · 예상 재장전 ${handling.reloadDuration.toFixed(2)}s`}</span>`;}
    turretSvg(model){return IronWeaponArt.assembly(model,{prefix:'workbench-build',selectedSlot:this.selected,frame:'bench',skin:this.api.getVehicle().weapon?.skinId,keystone:this.api.getVehicle()?.keystone});}
  }
  globalThis.ArmoryView=ArmoryView;
})();
