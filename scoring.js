/* Real-time score calculation, DPS & damage-source analytics, and local Hall of Fame. */
(() => {
  'use strict';
  const HOF_KEY='iron-circuit-hof';
  const MAX_ENTRIES=15;
  const DPS_WINDOW=3;
  const BIN_SECONDS=.1;
  const BIN_COUNT=Math.round(DPS_WINDOW/BIN_SECONDS)+2;

  const CHANNELS=[
    {id:'direct',label:'본탄 사격',color:'#f3c87b',desc:'권총·소총 직접 명중 피해'},
    {id:'blast',label:'폭발',color:'#f08e68',desc:'유탄·폭발탄·파편·충격파 피해'},
    {id:'status',label:'상태이상',color:'#7de3be',desc:'화상·감전·연계 코어 반응 피해'},
    {id:'crew',label:'승무원 화력',color:'#8fc5f8',desc:'뒷좌석 승무원 장비·전술 피해'},
    {id:'vehicle',label:'차량·지원',color:'#d9be74',desc:'부스터 충돌·공중 지원 피해'}
  ];
  const CHANNEL_IDS=CHANNELS.map(c=>c.id);

  const ZOMBIE_POINTS={
    walker:100,runner:120,roller:140,crawler:120,shambler:160,bomber:160,splitter:180,brute:250,beast:250,
    raider:600,raider_mule:900,raider_truck:750,raider_tank:850,raider_hunter:600,
    sniper:180,sniper2:260,sniper3:360,sniper4:500
  };
  const SCORE_RULES={
    tierBonus:35,
    eliteMultiplier:2.5,
    midBossBase:3500,
    midBossTier:750,
    finalBoss:15000,
    perLevel:400,
    perSecond:15,
    clearBonus:10000
  };
  const GRADES=[
    {id:'SSS',min:65000,color:'#ffe185'},
    {id:'SS',min:42000,color:'#f7b86e'},
    {id:'S',min:25000,color:'#8ce6bc'},
    {id:'A',min:14000,color:'#94c6f2'},
    {id:'B',min:6500,color:'#c6b8f2'},
    {id:'C',min:2000,color:'#c5cfd8'},
    {id:'D',min:0,color:'#95a1ae'}
  ];

  const escape=text=>String(text??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const compact=n=>{
    const v=Math.max(0,Number(n)||0);
    if(v>=1e6)return (v/1e6).toFixed(2)+'M';
    if(v>=1e4)return (v/1e3).toFixed(1)+'K';
    if(v>=1e3)return Math.round(v).toLocaleString();
    return String(Math.round(v));
  };
  const formatTime=t=>{
    const s=Math.max(0,Math.floor(Number(t)||0));
    return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  };
  const gradeFor=score=>GRADES.find(g=>score>=g.min)||GRADES.at(-1);

  class Tracker {
    constructor(){this.reset();}
    reset(){
      this.zombieScore=0;
      this.bossScore=0;
      this.zombieKills=0;
      this.eliteKills=0;
      this.bossKills=0;
      this.finalBossKilled=false;
      this.totalDamage=0;
      this.channels=Object.fromEntries(CHANNEL_IDS.map(id=>[id,0]));
      this.bins=Array.from({length:BIN_COUNT},()=>({tick:-1,amount:0}));
      this.peakDps=0;
      this.currentDps=0;
      this.lastTick=-1;
    }
    recordDamage(time,amount,channel='direct'){
      if(!(amount>0))return;
      const key=Object.hasOwn(this.channels,channel)?channel:'direct';
      this.channels[key]+=amount;
      this.totalDamage+=amount;
      const tick=Math.floor(Math.max(0,time)/BIN_SECONDS);
      const slot=this.bins[tick%BIN_COUNT];
      if(slot.tick!==tick){slot.tick=tick;slot.amount=amount;}
      else slot.amount+=amount;
      this.lastTick=tick;
      const dps=this.sampleDps(time);
      if(dps>this.peakDps)this.peakDps=dps;
    }
    sampleDps(time){
      const nowTick=Math.floor(Math.max(0,time)/BIN_SECONDS);
      const minTick=nowTick-Math.round(DPS_WINDOW/BIN_SECONDS)+1;
      let sum=0;
      for(const bin of this.bins){
        if(bin.tick>=minTick&&bin.tick<=nowTick)sum+=bin.amount;
      }
      const windowSpan=Math.max(1,Math.min(DPS_WINDOW,Math.max(time,BIN_SECONDS)));
      this.currentDps=sum/windowSpan;
      return this.currentDps;
    }
    recordKill(enemy){
      if(!enemy)return 0;
      if(enemy.finale){
        this.finalBossKilled=true;
        this.bossKills++;
        this.bossScore+=SCORE_RULES.finalBoss;
        return SCORE_RULES.finalBoss;
      }
      if(enemy.kind==='boss'){
        const pts=SCORE_RULES.midBossBase+(enemy.tier||0)*SCORE_RULES.midBossTier;
        this.bossKills++;
        this.bossScore+=pts;
        return pts;
      }
      const base=(ZOMBIE_POINTS[enemy.kind]||100)+(enemy.tier||0)*SCORE_RULES.tierBonus;
      const pts=Math.round(enemy.elite?base*SCORE_RULES.eliteMultiplier:base);
      this.zombieKills++;
      if(enemy.elite)this.eliteKills++;
      this.zombieScore+=pts;
      return pts;
    }
    breakdown(time,level,won=false){
      const zombie=Math.round(this.zombieScore);
      const boss=Math.round(this.bossScore);
      const levelScore=Math.max(0,Math.floor((level||1)-1))*SCORE_RULES.perLevel;
      const timeScore=Math.max(0,Math.floor(time||0))*SCORE_RULES.perSecond;
      const clear=won?SCORE_RULES.clearBonus:0;
      const total=zombie+boss+levelScore+timeScore+clear;
      return {
        zombie,boss,level:levelScore,time:timeScore,clear,total,
        grade:gradeFor(total)
      };
    }
    damageSummary(time){
      const total=this.totalDamage;
      const current=this.sampleDps(time);
      const avg=total/Math.max(1,time||1);
      const rows=CHANNELS.map(ch=>{
        const amount=this.channels[ch.id]||0;
        const pct=total>0?(amount/total)*100:0;
        return {...ch,amount,pct};
      }).sort((a,b)=>b.amount-a.amount);
      return {total,current,avg,peak:Math.max(this.peakDps,current),rows};
    }
  }

  function formatDateStamp(iso){
    const d=new Date(iso);
    if(Number.isNaN(d.getTime()))return '';
    const pad=n=>String(n).padStart(2,'0');
    return `${pad(d.getMonth()+1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function autoBuildTitle(weaponTitle,synergies){
    const top=(synergies||[]).slice(0,2).map(s=>s.name);
    if(top.length)return `${top.join('·')} ${weaponTitle}`;
    return `${weaponTitle} 빌드`;
  }

  function buildSnapshot({tracker,G,armory,companions,battleMap,won,aborted}){
    const score=tracker.breakdown(G.time,G.level,won);
    const dmg=tracker.damageSummary(G.time);
    const synState=armory.synergies();
    const synergies=(synState.active||[]).slice().sort((a,b)=>b.count-a.count).slice(0,6).map(entry=>({
      id:entry.tag.id,name:entry.tag.name,color:entry.tag.color,count:entry.count,
      tier:entry.tag.steps.indexOf(entry.step)+1
    }));
    const parts=[];
    for(const [slot,partId] of Object.entries(armory.slots||{})){
      if(!partId||!armory.active(slot))continue;
      const part=IronArmory.PARTS[partId];
      if(!part||!part.effect)continue;
      parts.push({
        slot,slotName:armory.layout[slot]?.name||slot,
        id:partId,name:part.name,rank:armory.level(partId,slot),rarity:part.rarity||'common'
      });
    }
    const crew=(companions||[]).map(npc=>{
      const ch=IronCrew.character(npc.characterId);
      return {id:ch.id,name:ch.name,seat:npc.seat,level:IronCrew.level(npc),color:ch.color};
    });
    const mapInfo=IronBattleMaps.maps[battleMap]||{name:'격리 숲'};
    const weaponTitle=G.weapon?.title||'P-08 정밀 권총';
    const ksResolved=globalThis.IronKeystones?.resolve(G.keystone)||null;
    const keystone=ksResolved?{
      id:ksResolved.base.id,tier:ksResolved.tier,name:ksResolved.name,
      icon:ksResolved.icon,color:ksResolved.color,chain:ksResolved.chain
    }:null;
    return {
      id:'run_'+Date.now()+'_'+Math.random().toString(36).slice(2,7),
      date:new Date().toISOString(),
      label:keystone?`${keystone.name} · ${weaponTitle}`:autoBuildTitle(weaponTitle,synergies),
      won:!!won,aborted:!!aborted,
      mapId:battleMap,mapName:mapInfo.name,
      weaponId:G.weapon?.id||'pistol',weaponTitle,keystone,
      time:Math.floor(G.time||0),level:G.level||1,
      kills:G.kills||0,zombieKills:tracker.zombieKills,
      eliteKills:tracker.eliteKills,bossKills:tracker.bossKills,
      finalBossKilled:tracker.finalBossKilled,
      score:{
        zombie:score.zombie,boss:score.boss,level:score.level,
        time:score.time,clear:score.clear,total:score.total,
        gradeId:score.grade.id,gradeColor:score.grade.color
      },
      dps:{
        avg:Math.round(dmg.avg),peak:Math.round(dmg.peak),total:Math.round(dmg.total),
        channels:{...tracker.channels}
      },
      synergies,parts,crew
    };
  }

  class HallOfFame {
    constructor(storage){this.storage=storage;}
    list(){
      try{
        const raw=JSON.parse(this.storage?.getItem(HOF_KEY)||'[]');
        if(!Array.isArray(raw))return [];
        return raw.filter(e=>e&&typeof e==='object'&&e.score&&Number.isFinite(e.score.total))
          .sort((a,b)=>b.score.total-a.score.total).slice(0,MAX_ENTRIES);
      }catch{return [];}
    }
    save(entries){
      try{this.storage?.setItem(HOF_KEY,JSON.stringify(entries.slice(0,MAX_ENTRIES)));return true;}
      catch{return false;}
    }
    bestScore(){return this.list()[0]?.score?.total||0;}
    record(entry){
      const prev=this.list();
      const prevBest=prev[0]?.score?.total||0;
      const merged=[...prev,entry].sort((a,b)=>b.score.total-a.score.total).slice(0,MAX_ENTRIES);
      const rank=merged.findIndex(e=>e.id===entry.id)+1;
      if(rank>0)this.save(merged);
      return {
        rank:rank>0?rank:null,
        isNewBest:entry.score.total>prevBest&&entry.score.total>0,
        entry
      };
    }
    rename(id,label){
      const clean=String(label||'').trim().slice(0,32);
      if(!clean)return false;
      const entries=this.list();
      const target=entries.find(e=>e.id===id);
      if(!target)return false;
      target.label=clean;
      return this.save(entries);
    }
    remove(id){
      const entries=this.list().filter(e=>e.id!==id);
      return this.save(entries);
    }
  }

  function renderDamageBars(channelsMap,totalDamage){
    const total=Math.max(0,Number(totalDamage)||0);
    const rows=CHANNELS.map(ch=>{
      const val=Math.max(0,Number(channelsMap?.[ch.id])||0);
      const pct=total>0?(val/total)*100:0;
      return {...ch,val,pct};
    }).sort((a,b)=>b.val-a.val);
    return rows.map(r=>`
      <div class="dmg-row${r.val>0?'':' is-zero'}" title="${escape(r.desc)}">
        <div class="dmg-row-head">
          <span class="dmg-label"><i style="background:${r.color}"></i>${r.label}</span>
          <span class="dmg-metrics"><b>${r.pct>=1||r.val===0?Math.round(r.pct):'<1'}%</b><small>${compact(r.val)}</small></span>
        </div>
        <div class="dmg-track"><span style="width:${Math.min(100,r.pct).toFixed(1)}%;background:${r.color}"></span></div>
      </div>`).join('');
  }

  function renderLiveHud(tracker,time,collapsed=false){
    const dmg=tracker.damageSummary(time);
    const activeRows=dmg.rows.filter(r=>r.amount>0);
    const displayRows=activeRows.length?activeRows:dmg.rows.slice(0,3);
    const rowsMarkup=collapsed?'':`<div class="dps-body">
      <div class="dps-sub"><span>최고 DPS <b>${compact(dmg.peak)}/s</b></span><span>누적 <b>${compact(dmg.total)}</b></span></div>
      <div class="dps-bars">${displayRows.map(r=>`
        <div class="dps-bar-row" title="${escape(r.desc)}">
          <div class="dps-bar-meta"><span><i style="background:${r.color}"></i>${r.label}</span><b>${r.pct>=1||r.amount===0?Math.round(r.pct):'<1'}%</b></div>
          <div class="dps-bar-track"><span style="width:${Math.min(100,r.pct).toFixed(1)}%;background:${r.color}"></span></div>
        </div>`).join('')}
      </div>
    </div>`;
    return `<button type="button" class="dps-toggle" id="toggleDpsHud" aria-expanded="${!collapsed}" title="실시간 DPS · 피해 분석 접기/펼치기">
      <span class="dps-title">DPS</span>
      <strong class="dps-value">${compact(dmg.current)}<small>/s</small></strong>
      <span class="dps-caret" aria-hidden="true">${collapsed?'▾':'▴'}</span>
    </button>${rowsMarkup}`;
  }

  function renderEndSummary(snapshot,hofResult,mode){
    const s=snapshot.score;
    const rankBadge=mode==='sandbox'
      ?'<span class="score-hof-note">무적 연습 기록은 명예의 전당에 등록되지 않습니다</span>'
      :hofResult?.isNewBest
        ?'<span class="score-new-best">★ NEW BEST · 명예의 전당 #1 등록!</span>'
        :hofResult?.rank
          ?`<span class="score-ranked">명예의 전당 #${hofResult.rank} 등록</span>`
          :'<span class="score-hof-note">상위 15위 밖 기록</span>';
    const breakdownRows=[
      ['좀비 처치',`${snapshot.zombieKills}마리${snapshot.eliteKills?` (엘리트 ${snapshot.eliteKills})`:''}`,s.zombie],
      ['보스 처치',`${snapshot.bossKills}체${snapshot.finalBossKilled?' · 최종 보스 격파':''}`,s.boss],
      ['레벨 달성',`Lv.${snapshot.level}`,s.level],
      ['생존 시간',formatTime(snapshot.time),s.time],
      ...(s.clear?[['작전 완료 보너스','최종 돌파',s.clear]]:[])
    ];
    const synChips=(snapshot.keystone?`<span class="hof-ks-pill" style="--ks:${snapshot.keystone.color}"><span>${escape(snapshot.keystone.icon)}</span>${escape(snapshot.keystone.chain.join(' → '))}</span>`:'')
      +(snapshot.synergies.length?snapshot.synergies.map(syn=>`<span class="hof-syn-chip" style="--syn:${syn.color}">${escape(syn.name)} <b>${syn.count}</b></span>`).join(''):'');
    const synRow=synChips?`<div class="end-syn-list">${synChips}</div>`:'';
    return `<section class="end-score-card" aria-label="최종 점수 및 피해 분석">
      <div class="end-score-head">
        <div class="end-grade" style="--grade:${s.gradeColor}">${s.gradeId}</div>
        <div class="end-score-main">
          <small>FINAL SCORE</small>
          <strong>${s.total.toLocaleString()}<span>PTS</span></strong>
          ${rankBadge}
        </div>
        ${mode!=='sandbox'?`<button type="button" class="secondary-btn end-hof-btn" id="openHofFromEnd" data-hof-focus="${escape(snapshot.id)}">명예의 전당</button>`:''}
      </div>
      <dl class="score-breakdown">${breakdownRows.map(([title,sub,pts])=>
        `<div><dt>${title}<small>${sub}</small></dt><dd>+${pts.toLocaleString()}</dd></div>`
      ).join('')}</dl>
      <div class="end-dps-panel">
        <div class="end-dps-head">
          <h3>피해 분석</h3>
          <div class="end-dps-stats">
            <span>평균 <b>${compact(snapshot.dps.avg)}/s</b></span>
            <span>최고 <b>${compact(snapshot.dps.peak)}/s</b></span>
            <span>총 피해 <b>${compact(snapshot.dps.total)}</b></span>
          </div>
        </div>
        <div class="dmg-bars-grid">${renderDamageBars(snapshot.dps.channels,snapshot.dps.total)}</div>
        ${synRow}
      </div>
    </section>`;
  }

  function renderHallOfFame(entries,selectedId=null,renamingId=null){
    const close='<button class="modal-close" id="closeHof" aria-label="명예의 전당 닫기">×</button>';
    if(!entries.length){
      return `${close}<div class="overline">IRON CIRCUIT / HALL OF FAME</div>
        <h2 class="modal-title" id="modalTitle">명예의 전당</h2>
        <div class="hof-empty">
          <strong>아직 등록된 작전 기록이 없습니다.</strong>
          <p>생존 작전을 플레이하면 점수, 실시간 DPS 분석, 완성된 총기 빌드와 승무원 조합이 자동으로 명예의 전당에 기록됩니다.</p>
        </div>`;
    }
    const active=entries.find(e=>e.id===selectedId)||entries[0];
    const listHtml=entries.map((entry,idx)=>{
      const isSelected=entry.id===active.id;
      return `<button type="button" class="hof-row${isSelected?' selected':''}" data-hof-select="${escape(entry.id)}" aria-pressed="${isSelected}">
        <span class="hof-rank">#${idx+1}</span>
        <span class="hof-grade-pill" style="--grade:${entry.score.gradeColor}">${entry.score.gradeId}</span>
        <span class="hof-row-copy">
          <strong>${escape(entry.label)}</strong>
          <small>${escape(entry.mapName)} · ${formatTime(entry.time)} · ${entry.kills}킬${entry.won?' · 돌파':''}</small>
        </span>
        <b class="hof-row-score">${entry.score.total.toLocaleString()}</b>
      </button>`;
    }).join('');
    const s=active.score;
    const seatNames={front:'조수석',rearLeft:'좌 뒷좌석',rearRight:'우 뒷좌석'};
    const crewHtml=active.crew?.length
      ?`<div class="hof-crew-grid">${active.crew.map(c=>`<div class="hof-crew-chip" style="--crew:${c.color}">
          <img src="${IronCrew.portrait(c.id)}" alt="">
          <span><strong>${escape(c.name)}</strong><small>${seatNames[c.seat]||c.seat} · Lv.${c.level}</small></span>
        </div>`).join('')}</div>`
      :'<p class="hof-muted">단독 출격 (배치 승무원 없음)</p>';
    const partsHtml=active.parts?.length
      ?`<div class="hof-parts-grid">${active.parts.map(p=>`<span class="hof-part-chip" data-rarity="${escape(p.rarity)}"><small>${escape(p.slotName)}</small><b>${escape(p.name)}</b><em>Lv.${p.rank}</em></span>`).join('')}</div>`
      :'<p class="hof-muted">장착된 추가 부착물 없음</p>';
    const synHtml=active.synergies?.length
      ?`<div class="end-syn-list">${active.synergies.map(syn=>`<span class="hof-syn-chip" style="--syn:${syn.color}">${escape(syn.name)} <b>${syn.count}</b></span>`).join('')}</div>`
      :'<p class="hof-muted">활성화된 시너지 없음</p>';
    const renameForm=renamingId===active.id
      ?`<form class="hof-rename-form" id="hofRenameForm" data-hof-id="${escape(active.id)}">
          <input type="text" id="hofRenameInput" maxlength="32" value="${escape(active.label)}" aria-label="빌드 이름" placeholder="나만의 빌드 이름 입력">
          <button type="submit" class="primary-btn">저장</button>
          <button type="button" class="secondary-btn" id="hofRenameCancel">취소</button>
        </form>`
      :`<div class="hof-detail-title">
          <h3>${escape(active.label)}</h3>
          <button type="button" class="secondary-btn hof-mini-btn" data-hof-rename="${escape(active.id)}">이름 수정</button>
          <button type="button" class="secondary-btn hof-mini-btn hof-danger" data-hof-delete="${escape(active.id)}">삭제</button>
        </div>`;
    return `${close}<div class="overline">IRON CIRCUIT / HALL OF FAME · LOCAL ARCHIVE</div>
      <div class="hof-header">
        <div><h2 class="modal-title" id="modalTitle">명예의 전당</h2><p class="hof-subtitle">최고 점수 상위 ${MAX_ENTRIES}개 빌드 기록이 이 세이브 슬롯에 저장됩니다.</p></div>
        <div class="hof-best-box"><small>최고 기록</small><strong>${entries[0].score.total.toLocaleString()} PTS</strong></div>
      </div>
      <div class="hof-layout">
        <nav class="hof-list" aria-label="최고 점수 순위">${listHtml}</nav>
        <section class="hof-detail" aria-label="선택 기록 상세">
          ${renameForm}
          <div class="hof-meta-strip">
            <span class="hof-grade-pill large" style="--grade:${s.gradeColor}">${s.gradeId}</span>
            <strong class="hof-detail-score">${s.total.toLocaleString()} PTS</strong>
            <span>${escape(active.weaponTitle)}</span>
            <span>${escape(active.mapName)}</span>
            <span>${formatDateStamp(active.date)}</span>
          </div>
          <dl class="score-breakdown compact">
            <div><dt>좀비 처치<small>${active.zombieKills}마리${active.eliteKills?` (엘리트 ${active.eliteKills})`:''}</small></dt><dd>+${s.zombie.toLocaleString()}</dd></div>
            <div><dt>보스 처치<small>${active.bossKills}체${active.finalBossKilled?' · 최종 보스':''}</small></dt><dd>+${s.boss.toLocaleString()}</dd></div>
            <div><dt>레벨 달성<small>Lv.${active.level}</small></dt><dd>+${s.level.toLocaleString()}</dd></div>
            <div><dt>생존 시간<small>${formatTime(active.time)}</small></dt><dd>+${s.time.toLocaleString()}</dd></div>
            ${s.clear?`<div><dt>작전 완료<small>최종 돌파</small></dt><dd>+${s.clear.toLocaleString()}</dd></div>`:''}
          </dl>
          <div class="hof-section">
            <div class="end-dps-head"><h4>피해 분석</h4><div class="end-dps-stats"><span>평균 <b>${compact(active.dps.avg)}/s</b></span><span>최고 <b>${compact(active.dps.peak)}/s</b></span><span>총 <b>${compact(active.dps.total)}</b></span></div></div>
            <div class="dmg-bars-grid">${renderDamageBars(active.dps.channels,active.dps.total)}</div>
          </div>
          <div class="hof-section"><h4>키 파츠 진화</h4>${active.keystone?`<span class="hof-ks-pill" style="--ks:${active.keystone.color}"><span>${escape(active.keystone.icon)}</span>${escape(active.keystone.chain.join(' → '))} <b>T${active.keystone.tier}</b></span>`:'<p class="hof-muted">미장착 (1번째 보스 격파 시 해금)</p>'}</div>
          <div class="hof-section"><h4>활성 시너지</h4>${synHtml}</div>
          <div class="hof-section"><h4>장착 부품 (${active.parts?.length||0}개)</h4>${partsHtml}</div>
          <div class="hof-section"><h4>출격 승무원</h4>${crewHtml}</div>
        </section>
      </div>`;
  }

  globalThis.IronScoring={
    HOF_KEY,CHANNELS,SCORE_RULES,GRADES,Tracker,HallOfFame,
    buildSnapshot,renderLiveHud,renderEndSummary,renderHallOfFame,compact,gradeFor
  };
})();
