/* Read-only field guide. All entries come from live crew and armory definitions. */
(() => {
  'use strict';
  const {PARTS,SLOTS,maxRank,rankLabel}=IronArmory,$=id=>document.getElementById(id),escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const CATEGORIES=[['barrel','총열·톱대'],['scope','조준경·레일'],['stock','개머리판·핸들'],['muzzle','총구·톱날'],['control','사격 제어'],['core','코어'],['magazine','탄창·모터'],['magazineBase','탄창 밑판·가드'],['trigger','트리거·스로틀'],['chassisDash','차체 돌진기'],['chassisSub','돌진기 보조 모듈'],['droneBay','드론 격납고'],['droneWing','요격기 모듈'],['droneCore','드론 관제 칩'],['droneRig','드론 보강 프레임'],['warhead','탄두'],['casing','탄피'],['propellant','장약'],['primer','뇌관'],['grip','보조 손잡이'],['launcher','하부 유탄발사기'],['grenadeAmmo','유탄'],['grenadeBarrel','하부 총열'],['grenadeSight','유탄 조준기'],...Object.entries(SLOTS).filter(([slot,s])=>s.branch==='extension'||slot==='grenadeFuse'||IronLauncher.extraSlots.includes(slot)).map(([slot,s])=>[slot,s.name]),['slide','슬라이드'],['gripPanel','권총 손잡이'],['frame','전환 프레임']];
  const GROUPS=[
    ['all','전체 부착물',[]],
    ['upper','총열·조준',['barrel','muzzle','slide','scope','scopeLens']],
    ['chassis','몸체·손잡이',['stock','stockPad','frame','gripPanel','grip']],
    ['dash','차체 돌진기',['chassisDash','chassisSub']],
    ['drones','드론 격납고·강화',['droneBay','droneWing','droneCore','droneRig']],
    ['firing','격발·제어',['trigger','triggerContact','control']],
    ['magazines','탄창·모터',['magazine','magazineBase','baseLatch']],
    ['ammo','탄약',['warhead','casing','propellant','primer']],
    ['grenades','유탄 장비',['launcher','grenadeAmmo','grenadeBarrel','grenadeSight','grenadeFuse',...IronLauncher.extraSlots]],
    ['core','코어',['core']],
    ['structure','기본 구조',[]]
  ];
  const categoryName=kind=>[...GROUPS,...CATEGORIES].find(([id])=>id===kind)?.[1]||'기본 구조 부품';
  const groupFor=category=>GROUPS.find(([id,,kinds])=>id===category||kinds.includes(category));
  const supportingWeapons=(id,filter='all')=>(filter==='all'?['rifle','shotgun','chainsaw','pistol']:[filter]).filter(weapon=>IronArmory.supports(weapon,id));
  const weaponLabel=weapon=>weapon==='pistol'?'권총':weapon==='shotgun'?'샷건':weapon==='chainsaw'?'전기톱':'소총';
  function fittings(id,filter='all'){
    const p=PARTS[id];if(!p)return [];
    return supportingWeapons(id,filter).flatMap(weapon=>{
      const layout=IronArmory.layoutFor(weapon);
      return Object.entries(layout).filter(([,s])=>s.kinds.includes(p.kind)).flatMap(([slot,s])=>{
        if(!s.parent)return s.tags?.some(tag=>p.mount.includes(tag))?[{slot,name:s.name,parent:null,providers:[],weapon}]:[];
        const parent=layout[s.parent],providers=Object.entries(PARTS).filter(([id,candidate])=>
          IronArmory.supports(weapon,id)&&parent.kinds.includes(candidate.kind)&&
          candidate.tags.some(tag=>p.mount.includes(tag)&&(!s.tags||s.tags.includes(tag)))).map(([id])=>id);
        return providers.length?[{slot,name:s.name,parent:s.parent,providers,weapon}]:[];
      });
    });
  }
  function children(id,filter='all'){
    const p=PARTS[id];if(!p)return [];
    return supportingWeapons(id,filter).flatMap(weapon=>{
      const layout=IronArmory.layoutFor(weapon),slots=fittings(id,weapon).map(f=>f.slot);
      return Object.entries(layout).filter(([,s])=>slots.includes(s.parent)&&(!s.tags||s.tags.some(tag=>p.tags.includes(tag)))&&
        Object.entries(PARTS).some(([key,child])=>IronArmory.supports(weapon,key)&&s.kinds.includes(child.kind)&&
          child.mount.some(tag=>p.tags.includes(tag)&&(!s.tags||s.tags.includes(tag))))).map(([slot,s])=>({slot,name:s.name}));
    });
  }
  function partEffect(id,rank,weapon,modules){
    const detail=modules[id]?.detail;
    if(!detail)return PARTS[id].desc;
    const weapons=supportingWeapons(id,weapon);
    const effects=weapons.map(id=>detail(rank,id));
    if(effects.length===2&&effects[0]!==effects[1]){
      return effects.map((effect,i)=>`${weaponLabel(weapons[i])} · ${effect}`).join(' / ');
    }
    return effects[0]||detail(rank);
  }
  function partEntries(query='',category='all',modules={},rarity='all',weapon='all',synergy='all'){
    const q=query.trim().toLocaleLowerCase(),kinds=GROUPS.find(([id])=>id===category)?.[2]||[category];
    return Object.entries(PARTS).filter(([id,p])=>{
    if(category==='structure'?!!p.effect:!p.effect||(category!=='all'&&!kinds.includes(p.kind)))return false;
    if(weapon!=='all'&&!IronArmory.supports(weapon,id)||rarity!=='all'&&p.rarity!==rarity)return false;
    if(synergy!=='all'&&!IronSynergy.of(id).includes(synergy))return false;
    return !q||[p.name,p.short,p.code,partEffect(id,1,weapon,modules),globalThis.IronRarity?.TIERS[p.rarity]?.name,categoryName(p.kind),groupFor(p.kind)?.[1],...IronSynergy.of(id).map(tag=>IronSynergy.TAGS[tag].name),...fittings(id,weapon).map(f=>f.name)].join(' ').toLocaleLowerCase().includes(q);
  }).map(([id,p])=>({id,...p}));}
  function crewEntries(query=''){
    const q=query.trim().toLocaleLowerCase();
    return IronCrew.CHARACTERS.filter(c=>!q||[c.name,c.role,c.passive,c.effect,c.quote,c.thanks,IronCrew.loadout(c.id).name].join(' ').toLocaleLowerCase().includes(q));
  }
  function equipmentEntries(query='',group='all'){
    const q=query.trim().toLocaleLowerCase();
    return IronCrew.CHARACTERS.map(c=>({character:c,gear:IronCrew.loadout(c.id)})).filter(({character,gear:w})=>
      (group==='all'||w.group===group)&&(!q||[character.name,w.name,w.short,w.desc,IronCrewGear.modeLabel(w),IronCrewGear.groupName(w.group)].join(' ').toLocaleLowerCase().includes(q))
    );
  }
  function partSynergies(id,weapon){
    const weapons=supportingWeapons(id,weapon);
    return `<div class="codex-synergies">${IronSynergy.of(id).map(key=>{
      const tags=weapons.map(id=>IronSynergy.tagsForWeapon(id)[key]).filter(Boolean);
      if(!tags.length)return '';
      const variants=tags.length>=2&&tags[0]!==tags[1];
      const shown=variants?tags:tags.slice(0,1);
      return shown.map((tag,i)=>`<div class="synergy-progress active" style="--tag-color:${tag.color}"><b>${tag.name} 시너지${variants?' · '+weaponLabel(weapons[i]):''}</b>${tag.steps.map(step=>`<span>Lv.${step.count} 합산 · ${escape(step.text)}</span>`).join('')}</div>`).join('');
    }).join('')}</div>`;
  }
  function baseTiming(part,rank,weapon){
    const {number}=IronArmory,f=part.forge;
    const reload=(1+(part.reloadStep||0)*rank)*
      (1+(f?.stats.find(([key])=>key==='reload')?.[1]||0)*rank);
    const grenade=(1+(part.launcherData?.cooldown||0)*rank)*
      Math.max(.4,1+(f?.stats.find(([key])=>key==='cd')?.[1]||0)*rank);
    const changes=[];
    for(const id of supportingWeapons(part.effect,weapon)){
      if(id==='chainsaw')continue;
      const stock=globalThis.IronSynthesis?.stockDataFor(part.effect,id)??part.stockData;
      const factor=reload*(stock?.reload||1)**rank;
      if(factor!==1){
        const base=IronFirearm.profile(id).reload;
        changes.push(`${weaponLabel(id)} 기본 재장전 ${number(base)}초 → ${number(Math.max(.55,base*factor))}초`);
      }
    }
    if(grenade!==1)changes.push(`유탄 기본 장전 3초 → ${number(Math.max(1.2,3*grenade))}초`);
    return changes.length?`<p class="codex-base-timing">${changes.join(' · ')}</p>`:'';
  }
  const gearDescription=w=>w.desc||'뒷좌석에서 좀비를 자동으로 조준하고 '+IronCrewGear.modeLabel(w)+'을 사용합니다. 별도 탄창과 재장전을 사용합니다.';
  function crewSpecialty(c){
    const rear=IronCrewPerks.perks(c.gear),front=IronCrewPerks.perks(c.gear,true);
    const lines=globalThis.IronCrewBanter?.linesFor?.(c.id)||[];
    const banterHtml=lines.length?`<details class="crew-perks-detail"><summary>동승 1,000킬 기념 대사 · ${lines.length}종</summary><ol>${lines.map((line,i)=>`<li><strong>${((i+1)*1000).toLocaleString()} KILL</strong><span>“${escape(line)}”</span></li>`).join('')}</ol></details>`:'';
    return `<details class="crew-perks-detail"><summary>${escape(IronCrewPerks.focus(c.gear))} · 특성 5개</summary><ol>${rear.map((step,i)=>`<li><strong>Lv.${step.level} · ${escape(step.name)}</strong><span>뒷좌석 · ${escape(step.description)}</span><span>조수석 · ${escape(front[i].description)}</span></li>`).join('')}</ol></details>${banterHtml}`;
  }
  function keystoneEntries(query='',weapon='rifle'){
    const tree=globalThis.IronKeystones?.treeFor?.(weapon)||globalThis.IronKeystones?.TREE||[];
    const q=query.trim().toLocaleLowerCase();
    return tree.filter(k=>!q||[k.name,k.summary,k.tradeoff,...k.branches.flatMap(b=>[b.name,b.summary,...b.finals.flatMap(f=>[f.name,f.summary])])].join(' ').toLocaleLowerCase().includes(q));
  }
  const PAGE_SIZE=48;
  class View {
    constructor(api){
      this.api=api;this.rar='all';this.partWeapon='all';this.synergy='all';this.limit=PAGE_SIZE;this.tab='npc';this.query='';this.category='all';this.selectedNpc=IronCrew.CHARACTERS[0].id;this.selectedPart=null;this.selectedWeapon=IronCrew.loadout(this.selectedNpc).id;this.selectedKeystone=globalThis.IronKeystones?.TREE?.[0]?.id||'overheat';this.ksTier=1;this.ksBranchIdx=0;this.ksFinalIdx=0;this.ksWeapon='rifle';this.weaponFamily='all';this.rank=1;this.root=$('codex');
      this.root.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b||!this.root.contains(b))return;
        if(b.dataset.codexTab)this.setTab(b.dataset.codexTab);else if(b.dataset.codexWeapon){this.selectedWeapon=b.dataset.codexWeapon;this.render();}else if(b.dataset.codexFamily){this.weaponFamily=b.dataset.codexFamily;this.render();}else if(b.dataset.codexCategory)this.setCategory(b.dataset.codexCategory);else if(b.dataset.codexNpc)this.selectNpc(b.dataset.codexNpc);else if(b.dataset.codexPart)this.selectPart(b.dataset.codexPart);else if(b.dataset.codexRank)this.setRank(Number(b.dataset.codexRank));else if(b.dataset.codexKs){this.selectedKeystone=b.dataset.codexKs;this.ksTier=1;this.ksBranchIdx=0;this.ksFinalIdx=0;this.render();$('codexDetail').scrollTop=0;}else if(b.dataset.ksWeapon){this.ksWeapon=b.dataset.ksWeapon;this.ksTier=1;this.ksBranchIdx=0;this.ksFinalIdx=0;this.render();}else if(b.dataset.ksSelectTier){this.ksTier=Number(b.dataset.ksSelectTier);if(b.dataset.ksBranch!=null)this.ksBranchIdx=Number(b.dataset.ksBranch);if(b.dataset.ksFinal!=null)this.ksFinalIdx=Number(b.dataset.ksFinal);this.renderDetail();}else if(b.id==='codexMore')this.more();else if(b.id==='codexClose')this.api.onClose();else if(b.id==='codexClear'){this.rar='all';this.synergy='all';$('codexRarity').value='all';this.setQuery('');}
        else if(b.dataset.gearForNpc){this.selectedWeapon=IronCrew.loadout(b.dataset.gearForNpc).id;this.setTab('weapons');}
        else if(b.dataset.npcForGear){this.selectedNpc=b.dataset.npcForGear;this.setTab('npc');}
      });
      $('codexRarity').addEventListener('change',e=>this.setRarity(e.target.value));
      $('codexPartWeapon').addEventListener('change',e=>this.setPartWeapon(e.target.value));
      $('codexPartSynergy').addEventListener('change',e=>this.setSynergy(e.target.value));
      $('codexSearch').addEventListener('input',e=>this.setQuery(e.target.value));
      this.root.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...this.root.querySelectorAll('button:not(:disabled),input,select')].filter(el=>el.getClientRects().length);if(!items.length)return;const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
    }
    open(tab='npc'){this.root.hidden=false;this.setTab(tab);$('codexReturnLabel').textContent=this.api.returnLabel?.()||'메인 화면으로';$('codexClose').focus({preventScroll:true});}
    close(){this.root.hidden=true;}
    setTab(tab){if(!['npc','parts','keystones','weapons'].includes(tab))return;this.tab=tab;this.query='';this.rar='all';this.synergy='all';this.limit=PAGE_SIZE;$('codexRarity').value='all';this.category='all';this.weaponFamily='all';this.rank=1;$('codexSearch').value='';this.render();$('codexDetail').scrollTop=$('codexGrid').scrollTop=$('codexList').scrollTop=0;}
    setPartWeapon(weapon){
      if(!['all','rifle','shotgun','chainsaw','pistol'].includes(weapon))return;
      this.partWeapon=weapon;this.limit=PAGE_SIZE;this.category='all';this.synergy='all';this.rank=1;this.render();
      $('codexGrid').scrollTop=$('codexDetail').scrollTop=0;
    }
    setQuery(query){this.limit=PAGE_SIZE;this.query=String(query).slice(0,100);$('codexSearch').value=this.query;this.render();$('codexDetail').scrollTop=$('codexGrid').scrollTop=0;}
    setCategory(category){if(!groupFor(category))return;this.limit=PAGE_SIZE;this.category=category;this.rank=1;this.render();$('codexDetail').scrollTop=$('codexGrid').scrollTop=0;}
    setSynergy(id){
      if(id!=='all'&&!Object.hasOwn(IronSynergy.TAGS,id))return;
      this.synergy=id;this.limit=PAGE_SIZE;this.rank=1;this.render();
      $('codexDetail').scrollTop=$('codexGrid').scrollTop=0;
    }
    setRarity(rarity){
      if(rarity!=='all'&&!Object.hasOwn(IronRarity.TIERS,rarity))return;
      this.rar=rarity;this.limit=PAGE_SIZE;this.rank=1;$('codexRarity').value=rarity;this.render();
      $('codexGrid').scrollTop=$('codexDetail').scrollTop=0;
    }
    more(){
      const id=this.parts[this.limit]?.id;
      if(!id)return;
      this.limit+=PAGE_SIZE;this.render();$('codexGrid').querySelector('[data-codex-part='+id+']')?.focus();
    }
    selectNpc(id){if(!crewEntries(this.query).some(c=>c.id===id))return;this.selectedNpc=id;this.render();$('codexDetail').scrollTop=0;}
    selectPart(id){if(!this.parts?.some(p=>p.id===id))return;this.selectedPart=id;this.rank=1;this.render();$('codexDetail').scrollTop=0;if(globalThis.window?.innerWidth<=720)requestAnimationFrame(()=>$('codexDetail').scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'}));}
    setRank(rank){if(!Number.isInteger(rank)||rank<1||rank>maxRank(this.selectedPart))return;this.rank=rank;this.renderDetail();$('codexDetail').querySelector('[data-codex-rank="'+rank+'"]')?.focus({preventScroll:true});}
    render(){
      $('codexRarity').hidden=$('codexPartWeapon').hidden=$('codexPartSynergy').hidden=this.tab!=='parts';
      $('codexPartWeapon').value=this.partWeapon;
      for(const [tab,elId] of [['npc','codexTabNpc'],['parts','codexTabParts'],['keystones','codexTabKeystones'],['weapons','codexTabWeapons']])$(elId)?.setAttribute('aria-selected',String(this.tab===tab));
      $('codexNpcCount').textContent=IronCrew.CHARACTERS.length;$('codexPartCount').textContent=partEntries().length;$('codexWeaponCount').textContent=equipmentEntries().length;
      if($('codexKeystoneCount'))$('codexKeystoneCount').textContent=((globalThis.IronKeystones?.TREE||[]).length+(globalThis.IronKeystones?.SHOTGUN_TREE||[]).length+(globalThis.IronKeystones?.CHAINSAW_TREE||[]).length+(globalThis.IronKeystones?.PISTOL_DRONE_KEYS||[]).length);
      $('codexSearch').placeholder=this.tab==='npc'?'이름 · 장비 · 패시브 검색':this.tab==='keystones'?'키 파츠 이름 · 진화 효과 검색':this.tab==='weapons'?'이름 · 사용 NPC · 효과 검색':'이름 · 효과 · 부품 종류 검색';
      $('codexSearch').setAttribute('aria-label',this.tab==='npc'?'NPC 도감 검색':this.tab==='keystones'?'키 파츠 도감 검색':this.tab==='weapons'?'NPC 장비 검색':'부착물 도감 검색');
      const showGrid=this.tab==='parts'||this.tab==='weapons';
      $('codexBody').classList.toggle('show-parts',showGrid);$('codexBody').setAttribute('aria-labelledby',this.tab==='npc'?'codexTabNpc':this.tab==='keystones'?'codexTabKeystones':this.tab==='weapons'?'codexTabWeapons':'codexTabParts');$('codexGrid').hidden=!showGrid;$('codexGrid').setAttribute('aria-label',this.tab==='weapons'?'NPC 장비 목록':'부착물 목록');
      if(this.tab==='weapons'){this.renderWeapons();return;}
      if(this.tab==='keystones'){
        const list=keystoneEntries(this.query,this.ksWeapon);
        if(!list.some(k=>k.id===this.selectedKeystone))this.selectedKeystone=list[0]?.id||null;
        $('codexListLabel').textContent=this.ksWeapon==='shotgun'?`샷건 키 파츠 (${list.length}종)`:this.ksWeapon==='chainsaw'?`전기톱 키 파츠 (${list.length}종)`:`보스 키 파츠 (${list.length}종)`;
        $('codexList').innerHTML=list.map(k=>`<button class="codex-ks-row ${k.id===this.selectedKeystone?'selected':''}" data-codex-ks="${k.id}" style="--ks-color:${k.color}" aria-pressed="${k.id===this.selectedKeystone}"><span class="codex-ks-icon">${k.icon}</span><span><strong>${escape(k.name)}</strong><small>${escape(k.tradeoff)}</small></span></button>`).join('')||'<p class="codex-empty-small">검색 결과가 없습니다.</p>';
        $('codexResults').textContent=`${this.ksWeapon==='shotgun'?'샷건 ':this.ksWeapon==='chainsaw'?'전기톱 ':'공용 '}키 파츠 ${list.length}종 · 3단계 진화`;
        this.renderDetail();
        return;
      }
      if(this.tab==='npc'){
        const crew=crewEntries(this.query);this.npcs=crew;if(!crew.some(c=>c.id===this.selectedNpc))this.selectedNpc=crew[0]?.id||null;
        $('codexListLabel').textContent='구조 대상';$('codexList').innerHTML=crew.map(c=>`<button class="codex-npc-row ${c.id===this.selectedNpc?'selected':''}" data-codex-npc="${c.id}" aria-pressed="${c.id===this.selectedNpc}"><img src="${IronCrew.portrait(c.id)}" alt="" loading="lazy"><span><strong>${escape(c.name)}</strong><small>${escape(c.role)}</small><em>${escape(IronCrew.loadout(c.id).short)}</em></span></button>`).join('')||'<p class="codex-empty-small">검색 결과가 없습니다.</p>';
        $('codexResults').textContent=`NPC ${crew.length}명`;
      }else{
        const modules=this.api.getModules(),group=groupFor(this.category)||GROUPS[0];
        const synergies=this.partWeapon==='all'?Object.values(IronSynergy.TAGS):IronSynergy.available(this.partWeapon);
        $('codexPartSynergy').innerHTML='<option value="all">모든 시너지</option>'+synergies.map(tag=>`<option value="${tag.id}">${tag.name}</option>`).join('');
        $('codexPartSynergy').value=this.synergy;
        this.parts=partEntries(this.query,this.category,modules,this.rar,this.partWeapon,this.synergy);
        if(!this.parts.some(p=>p.id===this.selectedPart)){this.selectedPart=this.parts[0]?.id||null;this.rank=1;}
        const hasParts=id=>partEntries('',id,{},'all',this.partWeapon).length;
        const count=id=>partEntries('',id,{},this.rar,this.partWeapon,this.synergy).length;
        $('codexListLabel').textContent='부품 분류';$('codexList').innerHTML=GROUPS.filter(([id])=>hasParts(id)).map(([id,label])=>`<button class="codex-category ${id===group[0]?'selected':''}" data-codex-category="${id}" aria-pressed="${id===group[0]}"><span>${label}</span><b>${count(id)}</b></button>`).join('');
        const kinds=group[2].filter(hasParts);
        const subtypes=kinds.length>1?`<div class="codex-subtypes" aria-label="${group[1]} 세부 분류">${[[group[0],'전체'],...kinds.map(id=>[id,categoryName(id)])].map(([id,name])=>`<button data-codex-category="${id}" aria-pressed="${id===this.category}">${name}</button>`).join('')}</div>`:'';
        const unlocks=new Set(this.api.getUnlocked?.()||[]);
        const more=this.parts.length>this.limit?`<button id="codexMore" class="secondary-btn codex-more">더 보기 · ${this.limit} / ${this.parts.length}</button>`:'';
        const cards=this.parts.slice(0,this.limit).map(p=>`<button class="codex-part-card ${p.id===this.selectedPart?'selected':''}" data-codex-part="${p.id}" aria-pressed="${p.id===this.selectedPart}"><span class="codex-part-art">${IronWeaponArt.part(p.id,{prefix:'guide-card-'+p.id})}</span><small>${p.effect?IronRarity.badge(p.id):''}${categoryName(p.kind)} · ${supportingWeapons(p.id).map(weaponLabel).join('·')}${p.quest&&!unlocks.has(p.id)?' · 의뢰':''}</small><strong>${escape(p.name)}</strong><span class="synergy-chips">${IronSynergy.chips(p.id,null,null,null,this.partWeapon==='all'?null:this.partWeapon)}</span><span class="codex-card-effect">${escape(p.effect?partEffect(p.id,1,this.partWeapon,modules):'기본 구조 부품')}</span></button>`).join('');
        $('codexGrid').innerHTML=subtypes+(cards?cards+more:'<div class="codex-empty"><strong>검색 결과가 없습니다.</strong><p>이름, 효과 또는 필터를 바꿔 보세요.</p><button id="codexClear">검색 지우기</button></div>');
        $('codexResults').textContent=`${categoryName(this.category)} · ${this.parts.length}종`;
      }
      this.renderDetail();
    }
    renderWeapons(){
      const entries=equipmentEntries(this.query,this.weaponFamily);this.weapons=entries.map(({gear})=>gear);
      if(!this.weapons.some(w=>w.id===this.selectedWeapon))this.selectedWeapon=this.weapons[0]?.id||null;
      $('codexListLabel').textContent='장비 분류';$('codexList').innerHTML=IronCrewGear.GROUPS.map(([id,name])=>`<button class="codex-category ${id===this.weaponFamily?'selected':''}" data-codex-family="${id}" aria-pressed="${id===this.weaponFamily}"><span>${name}</span><b>${equipmentEntries('',id).length}</b></button>`).join('');
      $('codexGrid').innerHTML=entries.map(({character:c,gear:w})=>`<button class="codex-part-card ${w.id===this.selectedWeapon?'selected':''}" data-codex-weapon="${w.id}" aria-pressed="${w.id===this.selectedWeapon}"><span class="codex-part-art">${IronCrewGear.art(w)}</span><small>${escape(c.name)} · ${IronCrewGear.modeLabel(w)}</small><strong>${escape(w.name)}</strong><span class="codex-card-effect">${w.action==='gun'?'탄창 '+w.capacity+'발':'재사용 대기 '+w.cooldown+'초'}</span></button>`).join('')||'<div class="codex-empty">검색 결과가 없습니다.</div>';
      $('codexResults').textContent='NPC 장비 '+entries.length+'종';this.renderWeaponDetail();
    }
    renderWeaponDetail(){
      const selected=equipmentEntries().find(({gear})=>gear.id===this.selectedWeapon),panel=$('codexDetail');
      if(!selected){panel.innerHTML='<div class="codex-empty">장비 이름이나 NPC로 검색해 보세요.</div>';return;}
      const {character:c,gear:w}=selected;
      const specs=IronCrewGear.specifications(w).map(([label,value])=>`<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('');
      panel.innerHTML=`<article class="codex-part-profile"><div class="codex-detail-art">${IronCrewGear.art(w)}</div><p class="codex-detail-category">${IronCrewGear.modeLabel(w)}</p><h2>${escape(w.name)}</h2><p class="codex-description">${escape(gearDescription(w))}</p><button class="codex-weapons-link" data-npc-for-gear="${c.id}">${escape(c.name)}의 전용 장비 · NPC 보기</button><dl class="codex-fit">${specs}</dl><p class="codex-field-note">뒷좌석에서 전용 장비를 사용합니다. 조수석에서는 캐릭터 패시브를 제공합니다.</p></article>`;
    }
    renderKeystoneDetail(){
      const panel=$('codexDetail'),base=globalThis.IronKeystones?.BY_ID?.[this.selectedKeystone];
      if(!base){panel.innerHTML='<div class="codex-empty"><strong>해당하는 키 파츠가 없습니다.</strong><p>이름이나 효과로 검색해 보세요.</p><button id="codexClear">검색 지우기</button></div>';return;}
      const bIdx=Math.max(0,Math.min(base.branches.length-1,this.ksBranchIdx));
      const branch=base.branches[bIdx];
      const fIdx=Math.max(0,Math.min(branch.finals.length-1,this.ksFinalIdx));
      const fin=branch.finals[fIdx];
      const previewState={baseId:base.id,tier2Id:this.ksTier>=2?branch.id:null,tier3Id:this.ksTier>=3?fin.id:null};
      const previewArmory=new IronArmory.Armory({},[],this.ksWeapon);
      const weaponSvg=IronWeaponArt.assembly(previewArmory,{prefix:'codex-ks-'+base.id+'-'+this.ksTier+'-'+this.ksWeapon,keystone:previewState});
      const activeNode=this.ksTier===1?{tier:'1단계 · 기본 코어',name:base.name,summary:base.summary}:this.ksTier===2?{tier:'2단계 · 중간 진화',name:branch.name,summary:branch.summary}:{tier:'3단계 · 최종 각성',name:fin.name,summary:fin.summary};
      panel.innerHTML=`<article class="codex-ks-profile" style="--ks-color:${base.color}">
        <div class="codex-ks-stage">
          <div class="codex-ks-stage-top">
            <div><span class="codex-ks-badge">${base.icon} ${activeNode.tier}</span><h2>${escape(activeNode.name)}</h2></div>
            <div class="codex-ks-controls">
              <div class="codex-ks-seg" role="group" aria-label="미리보기 무기">
                <button type="button" data-ks-weapon="rifle" aria-pressed="${this.ksWeapon==='rifle'}">소총</button>
                <button type="button" data-ks-weapon="shotgun" aria-pressed="${this.ksWeapon==='shotgun'}">샷건</button>
                <button type="button" data-ks-weapon="chainsaw" aria-pressed="${this.ksWeapon==='chainsaw'}">전기톱</button>
                <button type="button" data-ks-weapon="pistol" aria-pressed="${this.ksWeapon==='pistol'}">권총</button>
              </div>
              <div class="codex-ks-seg" role="group" aria-label="진화 외형 단계">
                <button type="button" data-ks-select-tier="1" aria-pressed="${this.ksTier===1}">T1</button>
                <button type="button" data-ks-select-tier="2" aria-pressed="${this.ksTier===2}">T2</button>
                <button type="button" data-ks-select-tier="3" aria-pressed="${this.ksTier===3}">T3</button>
              </div>
            </div>
          </div>
          <div class="codex-ks-weapon">${weaponSvg}</div>
          <div class="codex-ks-active-effect">
            <p>${escape(activeNode.summary)}</p>
            <small>특성 · ${escape(base.tradeoff)}</small>
          </div>
        </div>
        <section class="codex-ks-tree">
          <div class="codex-ks-tier-head"><small>TIER 1 · 1번째 보스 처치 (3중 1택)</small></div>
          <button type="button" class="codex-ks-node ${this.ksTier===1?'active':''}" data-ks-select-tier="1">
            <header><strong>${base.icon} ${escape(base.name)}</strong><span>기본 코어</span></header>
            <p>${escape(base.summary)}</p>
          </button>
          <div class="codex-ks-tier-head"><small>TIER 2 & 3 · 2·3번째 보스 진화 트리 (클릭해 외형·효과 미리보기)</small></div>
          <div class="codex-ks-branches">
            ${base.branches.map((br,bi)=>`<div class="codex-ks-branch-col">
              <button type="button" class="codex-ks-node codex-ks-t2 ${this.ksTier===2&&bIdx===bi?'active':''} ${this.ksTier===3&&bIdx===bi?'in-path':''}" data-ks-select-tier="2" data-ks-branch="${bi}">
                <header><strong>${escape(br.name)}</strong><span>2단계 분기 ${bi+1}</span></header>
                <p>${escape(br.summary)}</p>
              </button>
              <div class="codex-ks-finals">
                ${br.finals.map((fn,fi)=>`<button type="button" class="codex-ks-node codex-ks-t3 ${this.ksTier===3&&bIdx===bi&&fIdx===fi?'active':''}" data-ks-select-tier="3" data-ks-branch="${bi}" data-ks-final="${fi}">
                  <header><strong>${escape(fn.name)}</strong><span>최종 각성</span></header>
                  <p>${escape(fn.summary)}</p>
                </button>`).join('')}
              </div>
            </div>`).join('')}
          </div>
          <p class="codex-field-note">보스 처치마다 키 파츠를 획득하거나 진화시킬 수 있으며, T1 → T2 → T3 단계에 따라 총기 본체 재질과 외형 장식이 함께 강화됩니다.</p>
        </section>
      </article>`;
    }
    renderDetail(){
      const panel=$('codexDetail');if(this.tab==='weapons'){this.renderWeaponDetail();return;}if(this.tab==='keystones'){this.renderKeystoneDetail();return;}if(this.tab==='npc'){
        const c=this.selectedNpc?IronCrew.character(this.selectedNpc):null;if(!c){panel.innerHTML='<div class="codex-empty"><strong>해당하는 NPC가 없습니다.</strong><p>이름·장비·패시브로 검색해 보세요.</p><button id="codexClear">검색 지우기</button></div>';return;}
        const w=IronCrew.loadout(c.id);
        panel.innerHTML=`<article class="codex-npc-profile" style="--npc-color:${c.color}"><figure class="codex-character-art"><img src="${IronCrew.portrait(c.id)}" alt="${escape(c.name+' · '+c.role+' 캐릭터 일러스트')}"><figcaption>${escape(c.role)}</figcaption></figure><div class="codex-npc-info"><h2>${escape(c.name)}</h2><p class="codex-quote">“${escape(c.quote)}”</p><section class="codex-passive"><small>조수석 패시브</small><h3>${escape(c.passive)}</h3><p>${escape(c.effect)}</p></section><section class="codex-seat-info"><h3>뒷좌석 전용 장비</h3><div><strong>${escape(w.name)}</strong><p>${escape(gearDescription(w))}</p></div></section><button class="codex-weapons-link" data-gear-for-npc="${c.id}">장비 상세 보기</button>${crewSpecialty(c)}<p class="codex-field-note">첫 구조 신호는 30초 뒤에 옵니다. 이후 2~3분 간격으로 화면 밖 먼 곳에 나타나 교전하며 천천히 다가옵니다. 구조 신호를 따라 접근하면 좌석이나 짐칸을 고를 수 있습니다. 같은 번호의 부품을 고를 때 함께 성장하며 최대 Lv.16까지 강화됩니다.</p></div></article>`;
      }else{
        const p=PARTS[this.selectedPart];if(!p){panel.innerHTML='<div class="codex-empty">왼쪽 목록에서 부품을 선택하세요.</div>';return;}
        const exclusion=p.kind==='grip'?'하부 유탄발사기와 택일':p.kind==='launcher'?'보조 손잡이와 택일':'';
        const branch=this.partWeapon==='pistol'||p.weapon==='pistol'?null:IronExtensions.branchInfo(this.selectedPart),badge=IronStatus.partBadge(this.selectedPart,p);
        const id=this.selectedPart,fit=fittings(id,this.partWeapon),providers=[...new Set(fit.flatMap(f=>f.providers))],child=children(id,this.partWeapon),effect=partEffect(id,this.rank,this.partWeapon,this.api.getModules());
        const unlocked=this.api.getUnlocked?.().includes(id),contact=p.quest?IronCrew.character(p.quest):null;
        const unlockSource=contact?`${escape(contact.name)}의 개인 의뢰 ${p.veteran?'최종 ':''}보상`:
          globalThis.IronMerchant?.has(id)?'부품 상인 수현의 뽑기':'';
        const unlockNote=unlockSource?`<p class="codex-unlock-note">${unlocked?'해금 완료 · ':''}${unlockSource}</p>`:'';
        const cap=maxRank(id);
        const ranks=cap===1?'':`<div class="codex-ranks" aria-label="부착물 강화 단계">${Array.from({length:cap},(_,i)=>i+1).map(rank=>`<button data-codex-rank="${rank}" aria-pressed="${rank===this.rank}" class="${rank===this.rank?'selected':''}">Lv.${rank}</button>`).join('')}</div>`;
        const quipHtml=p.quip?`<p class="part-quip">“${escape(p.quip)}”</p>`:'';
        panel.innerHTML=`<article class="codex-part-profile"><p class="codex-eyebrow">${escape(p.code)}</p><div class="codex-detail-art">${IronWeaponArt.part(id,{prefix:'guide-detail-'+id,rank:this.rank})}</div><p class="codex-detail-category">${categoryName(p.kind)} · ${p.effect?IronRarity.badge(id):'기본 구조'}</p><h2>${escape(p.name)}</h2>${quipHtml}${unlockNote}${p.effect?'':`<p class="codex-description">${escape(p.desc)}</p>`}${badge?`<p class="element-detail" style="--element:${badge.color}">${badge.name} · ${badge.effect}</p>`:''}${branch?`<p class="extension-summary">${branch.choices.length?`${branch.name} · ${branch.choices.map(key=>PARTS[key].short).join(' · ')}`:'추가 확장 슬롯 없음 · 해당 장착점의 하위 부품은 후보에서 제외됩니다.'}</p>`:''}${p.effect?`${ranks}<div class="codex-effect"><small>${cap===1?rankLabel(id,1):`Lv.${this.rank} 효과`}</small><p>${escape(effect)}</p>${baseTiming(p,this.rank,this.partWeapon)}</div>${partSynergies(id,this.partWeapon)}`:''}<dl class="codex-fit"><div><dt>사용 무기</dt><dd>${supportingWeapons(id).map(weaponLabel).join(' · ')}</dd></div><div><dt>장착 위치</dt><dd>${[...new Set(fit.map(f=>escape(f.name)))].join(' · ')||'—'}</dd></div><div><dt>호환 규격</dt><dd>${p.mount.map(escape).join(' / ')}${exclusion?' · '+exclusion:''}</dd></div><div><dt>필요한 상위 부품</dt><dd>${providers.length?providers.map(id=>`<span>${escape(PARTS[id].name)}</span>`).join(''):'리시버의 해당 결합부'}</dd></div><div><dt>제공하는 하위 장착점</dt><dd>${child.length?child.map(c=>escape(c.name)).join(' · '):'없음'}</dd></div></dl>${p.effect?'<p class="codex-field-note">전투 중 레벨업에서 획득 · 조건을 충족하면 보스 이벤트에서 교체 가능</p>':''}</article>`;
      }
    }
  }
  globalThis.IronCodex={CATEGORIES,GROUPS,categoryName,fittings,children,partEntries,crewEntries,equipmentEntries,View};
})();
