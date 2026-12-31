/* One equipment profile per survivor. Values are world units for IRON CIRCUIT. */
(() => {
  'use strict';

  const firearms = {
    breacher: {name:'SG-6 브리처 산탄총', short:'SG-6', family:'shotgun', mode:'pump', damage:11, pellets:6, pierce:1, rate:1.65, capacity:8, reload:2.1, spread:.11, speed:1750, range:390, reach:46, color:'#cdb28e'},
    sentinel: {name:'DM-10 센티널 지정사수총', short:'DM-10', family:'marksman', mode:'semi', damage:46, pellets:1, pierce:2, crit:.25, rate:2.35, capacity:12, reload:2.1, spread:.012, speed:2820, range:740, reach:52, color:'#a9c5dd'},
    anchor: {name:'MG-60 앵커 경기관총', short:'MG-60', family:'lmg', mode:'auto', damage:16, pellets:1, pierce:2, rate:10, capacity:60, reload:2.8, spread:.058, speed:2180, range:620, reach:50, color:'#bfc595'},
    triad: {name:'TR-3 트라이어드 점사 소총', short:'TR-3', family:'rifle', mode:'burst', burst:3, burstGap:.065, damage:21, pellets:1, pierce:1, rate:3.1, capacity:30, reload:1.9, spread:.022, speed:2320, range:630, reach:46, color:'#adc7d3'},
    sprint: {name:'AR-9 스프린트 단축 소총', short:'AR-9', family:'rifle', mode:'auto', damage:11, pellets:1, pierce:1, rate:15, capacity:36, reload:1.35, spread:.04, speed:2150, range:610, reach:42, color:'#a6c9d1'},
    widow: {name:'SR-5 위도우 저격총', short:'SR-5', family:'sniper', mode:'bolt', damage:145, pellets:1, pierce:3, crit:.30, rate:.95, capacity:6, reload:2.5, spread:.004, speed:3600, range:880, reach:59, color:'#c8c6b3'},
    doublefang: {name:'DB-2 더블팽 쌍열 산탄총', short:'DB-2', family:'shotgun', mode:'double', damage:12, pellets:9, pierce:1, rate:3.4, capacity:2, reload:1.55, spread:.13, speed:1680, range:350, reach:43, color:'#c9ac9c'}
  };

  const devices = {
    repair: {
      name:'응급 수리 비콘', short:'수리 비콘', group:'support', action:'repair', range:260,
      cooldown:4.2, radius:130, damage:38, heal:10, pulse:true, slow:.40, reach:27, color:'#90dcca',
      desc:'차체를 수리함과 동시에 주변에 생체 냉기 펄스를 터뜨려 적에게 범위 피해와 감속을 줍니다.'
    },
    frag: {
      name:'G-7 파편 수류탄', short:'수류탄', group:'throwable', action:'lob', range:420,
      cooldown:2.4, damage:68, radius:98, flight:.52, height:54, reach:25, color:'#f3ce80',
      desc:'좀비 무리에 빠르게 파편 수류탄을 투척해 넓은 범위를 폭파합니다.'
    },
    rocket: {
      name:'RPG 로켓 발사기', short:'RPG', group:'launcher', action:'rocket', range:560,
      cooldown:2.5, damage:90, radius:105, speed:1160, reach:49, color:'#eca572',
      desc:'고속 직선 로켓을 발사해 충돌 지점에 강력한 범위 폭발을 일으킵니다.'
    },
    bazooka: {
      name:'BZ-9 바주카', short:'바주카', group:'launcher', action:'rocket', range:640,
      cooldown:3.8, damage:150, radius:138, speed:860, push:44, priority:'heavy', reach:56, color:'#efa465',
      desc:'강한 적을 우선 조준해 초대형 폭압 로켓으로 넓은 범위를 날려버립니다.'
    },
    mine: {
      name:'PM-4 감지 지뢰', short:'감지 지뢰', group:'deployable', action:'mine', range:280,
      cooldown:2.8, damage:84, radius:96, mines:2, trigger:48, arm:.45, duration:12, reach:24, color:'#f1a8a4',
      desc:'접근로에 감지 지뢰를 다수 매설합니다. 레벨이 오르면 폭발 범위와 매설량이 늘어납니다.'
    },
    missile: {
      name:'MS-8 표적 미사일', short:'표적 미사일', group:'launcher', action:'strike', range:700,
      cooldown:5.0, damage:112, radius:88, flight:.85, satellites:1, priority:'heavy', reach:36, color:'#c7b4ef',
      desc:'강한 적에게 정밀 미사일과 보조 위성탄을 함께 낙하시켜 화력 관제 폭격을 퍼붓습니다.'
    },
    drone: {
      name:'W-4 순찰 폭격 드론', short:'순찰 드론', group:'deployable', action:'drone', range:390,
      cooldown:7, damage:22, radius:62, duration:9, cadence:1.55, count:2, cruise:350, reach:24, color:'#90e1b1',
      desc:'순찰 드론 편대가 전장을 누비며 좀비 무리에 지속적으로 폭탄을 투하합니다.'
    },
    arc: {
      name:'ARC-3 전격 방사기', short:'전격 방사기', group:'support', action:'arc', range:330,
      cooldown:1.25, damage:36, chain:5, jump:168, reach:40, color:'#b5a3ff',
      desc:'고압 전격을 쏘아 주변 5명의 적에게 연쇄 전격 피해와 감전을 입힙니다.'
    },
    thermal: {
      name:'TH-6 열기 분사기', short:'열기 분사기', group:'support', action:'thermal', range:295,
      cooldown:.95, damage:34, burn:24, duration:2.4, halfAngle:.52, reach:36, color:'#f3a477',
      desc:'중거리 부채꼴 화염 웨이브를 뿜어 무리 전체를 태우고 지속 화상을 입힙니다.'
    },
    cryo: {
      name:'CR-2 냉각 캡슐', short:'냉각 캡슐', group:'throwable', action:'lob', range:390,
      cooldown:2.8, damage:46, radius:105, flight:.55, height:62, slow:.56, duration:3.0, frostPulse:.30, reach:25, color:'#a2dfee',
      desc:'극저온 캡슐을 투척해 폭발 피해와 함께 지속 동상 피해를 주는 서리 지대를 펼칩니다.'
    },
    mark: {
      name:'MK-1 전도 발신기', short:'전도 발신기', group:'support', action:'mark', range:560,
      cooldown:2.3, damage:48, stun:.68, marks:2, markRange:215, expose:.25, priority:'heavy', reach:34, color:'#c6afff',
      desc:'강한 적과 주변 표적 3명을 동시 타격해 감전과 약점 노출(받는 피해 +25%)을 겁니다.'
    },
    barrier: {
      name:'BG-5 방벽 투사기', short:'방벽 투사기', group:'support', action:'barrier', range:260,
      cooldown:4.8, radius:145, shield:24, duration:5.2, damage:44, push:54, pulse:true, reach:29, color:'#edcb90',
      desc:'차량에 방벽을 씌우며 주변 적을 강하게 밀어내는 고화력 반격 충격파를 터뜨립니다.'
    },
    turret: {
      name:'AT-2 휴대 자동포', short:'휴대 자동포', group:'deployable', action:'turret', range:450,
      cooldown:6.5, damage:28, duration:8.5, cadence:.34, pierce:1, reach:27, color:'#b5d6a4',
      desc:'관통 고속 자동포를 설치해 차량 이동 중에도 전장을 화력으로 제압합니다.'
    }
  };

  const DAMAGE_SCALE=2.0,AREA_SCALE=2;
  const BOSS_SPECIALISTS={
    sentinel:{style:'expose',bonus:.68,growth:.045,desc:'보스를 우선 사격하고 약점을 노출해 아군의 보스 피해를 높입니다.'},
    triad:{style:'burst',bonus:.55,growth:.05,desc:'보스에게 점사가 연달아 적중할수록 단일 피해가 누적됩니다.'},
    widow:{style:'execute',bonus:1.48,growth:.082,desc:'보스를 우선 저격합니다. 체력이 낮은 보스에게 마무리 피해를 더 줍니다.'},
    sprint:{style:'support',bonus:.40,growth:.043,desc:'보스를 견제하며, 사격이 맞는 동안 플레이어 소총 연사를 가속합니다.'}
  };
  // Level 15 tuning for each weapon's coverage, sustained damage and downtime.
  const SWARM={
    repair:{damage:6.8,radius:1.55,range:1.55,cooldown:.59,pulse:true},
    breacher:{damage:2.05,range:1.58,spread:1.38,pellets:3,radius:1.24,sweep:126},
    anchor:{damage:1.62,range:1.2,reload:.7,pierce:6,radius:1.72,sweep:108},
    doublefang:{damage:1.76,range:1.55,spread:1.32,pellets:4,radius:1.25,reload:.74,sweep:116},
    frag:{damage:1.62,radius:1.48,cooldown:.66},
    rocket:{damage:1.65,radius:1.47,cooldown:.61},
    bazooka:{damage:1.85,radius:1.52,cooldown:.67},
    mine:{damage:1.13,cooldown:.86},
    missile:{damage:1.65,radius:1.47,cooldown:.73,satellites:1},
    arc:{damage:2.04,jump:1.42,cooldown:.56,chain:9},
    thermal:{damage:1.78,burn:1.65,range:1.64,halfAngle:1.47,cooldown:.76},
    cryo:{damage:2.27,radius:1.36,cooldown:.76,frostPulse:.14},
    mark:{damage:4.1,cooldown:.60,marks:11,markRange:1.85},
    barrier:{damage:7.1,range:1.9,radius:1.73,cooldown:.59,pulse:true},
    turret:{damage:1.69,cooldown:.63,radius:140,cadence:.74}
  };
  function tuneSwarm(gear,step){
    const tune=SWARM[gear.id];
    if(!tune)return;
    const growth=Math.min(1,step/14);
    for(const stat of ['damage','radius','cooldown','range','spread','reload','jump','burn','halfAngle','cadence']){
      if(tune[stat]&&gear[stat])gear[stat]*=1+(tune[stat]-1)*growth;
    }
    for(const stat of ['pellets','chain','pierce','marks','satellites']){
      if(tune[stat])gear[stat]=(gear[stat]||0)+Math.floor(tune[stat]*growth);
    }
    if(tune.markRange)gear.markRange=174*(1+(tune.markRange-1)*growth);
    if(tune.pulse&&step>=3)gear.pulse=true;
    if(tune.frostPulse&&step>=3)gear.frostPulse=tune.frostPulse*growth;
    if(tune.radius&&!gear.radius&&gear.action==='turret'&&step>=3)gear.radius=tune.radius*growth;
    if(gear.family==='shotgun')gear.pelletRadius*=1+(tune.radius-1)*growth;
    else if(gear.action==='gun'&&tune.radius)gear.pelletRadius=4.2*(1+(tune.radius-1)*growth);
    if(tune.sweep&&step>=3)gear.sweepRadius=tune.sweep*(.55+.45*growth);
  }
  function baseGear(id,profile){
    const gear={id,...profile,damage:profile.damage*DAMAGE_SCALE};
    const role=BOSS_SPECIALISTS[id];
    if(role)Object.assign(gear,{bossRole:role.style,bossBonus:role.bonus,priority:'boss',desc:role.desc});
    for(const stat of ['radius','jump','halfAngle'])if(profile[stat])gear[stat]=profile[stat]*AREA_SCALE;
    if(profile.burn)gear.burn=profile.burn*DAMAGE_SCALE;
    if(profile.family==='shotgun'){
      gear.spread=profile.spread*AREA_SCALE;
      gear.pelletRadius=4.2*AREA_SCALE;
    }
    return [id,Object.freeze(gear)];
  }
  const GEAR=Object.fromEntries([
    ...Object.entries(firearms).map(([id,profile])=>baseGear(id,{group:'gun',action:'gun',...profile})),
    ...Object.entries(devices).map(([id,profile])=>baseGear(id,profile))
  ]);
  const GROUPS=[['all','전체 장비'],['gun','지원 총기'],['throwable','투척 장비'],['launcher','발사기'],['deployable','설치·드론'],['support','지원 장비']];
  const groupName=group=>GROUPS.find(([key])=>key===group)?.[1]||'지원 장비';
  const modeLabel=w=>({auto:'자동 사격',burst:w.burst+'점사',pump:'펌프 산탄',double:'쌍열 산탄',semi:'반자동',bolt:'볼트액션'}[w.mode]||groupName(w.group));
  const rankedGear=new Map();
  const feedDelay=(duration,rank)=>rank?duration*(.72-.14*rank):duration;
  function coveredGear(w,rank){
    const out={...w},power=1+.23*rank,area=1+.15*rank;
    for(const stat of ['damage','burn','heal','shield'])if(w[stat])out[stat]*=power;
    for(const stat of ['radius','jump','halfAngle'])if(w[stat])out[stat]*=area;
    if(w.family==='shotgun')out.pelletRadius*=area;
    return out;
  }
  const fullRankDamage={breacher:36,sentinel:140,anchor:47,sprint:39,widow:240,doublefang:24};
  function benchmarkDamage(weapon){
    if(weapon.id!=='triad')return fullRankDamage[weapon.id]?fullRankDamage[weapon.id]*DAMAGE_SCALE:weapon.damage*3.25;
    const campaign=globalThis.IronCampaign,walkers=globalThis.IronCombat?.ENEMIES.walker;
    return DAMAGE_SCALE*(campaign&&walkers?Math.ceil(walkers[1]*campaign.difficulty(campaign.RUN_SECONDS).hp/4):118);
  }
  function ranked(weapon,level){
    if(level<=1)return weapon;
    const key=weapon.id+'/'+level;
    if(!rankedGear.has(key)){
      const step=level-1,power=1+.11*step,handling=1+.034*step;
      const scaled=weapon.damage*power;
      const gear={...weapon,damage:scaled+(benchmarkDamage(weapon)-weapon.damage*2.65)*(step/15)**2};
      if(weapon.action==='gun'){
        gear.rate=weapon.rate*handling;
        gear.reload=weapon.reload/handling;
        if(weapon.burstGap)gear.burstGap=weapon.burstGap/handling;
      }else{
        gear.cooldown=weapon.cooldown/handling;
        for(const stat of ['heal','shield','burn']){
          if(weapon[stat])gear[stat]=weapon[stat]*power;
        }
        if(weapon.slow)gear.slow=Math.min(.75,weapon.slow*(1+.05*step));
      }
      const perks=globalThis.IronCrewPerks?.bonuses(weapon.id,level)||{};
      for(const [stat,value] of Object.entries(perks)){
        if(stat==='damagePct')continue;
        const scale=['radius','jump','halfAngle'].includes(stat)||stat==='spread'&&weapon.family==='shotgun'?AREA_SCALE:stat==='burn'?DAMAGE_SCALE:1;
        gear[stat]=(gear[stat]||0)+value*scale;
      }
      gear.damage*=1+(perks.damagePct||0);
      tuneSwarm(gear,step);
      if(weapon.bossRole)gear.bossBonus+=BOSS_SPECIALISTS[weapon.id].growth*step;
      if(weapon.action==='mine'){
        gear.mines=Math.max(2,weapon.mines||2)+Math.min(4,Math.floor(step/3));
        gear.radius+=9.2*step;
      }
      if(weapon.action==='drone'){
        gear.count=Math.max(2,weapon.count||2)+Math.min(3,Math.floor(step/4));
        gear.cadence=weapon.cadence/(1+.058*step);
        gear.radius=weapon.radius+6.7*step;
        gear.cruise=weapon.cruise+10*step;
      }
      if(gear.reload)gear.reload=Math.max(.48,gear.reload);
      if(gear.spread)gear.spread=Math.max(.003,gear.spread);
      if(gear.cooldown)gear.cooldown=Math.max(.52,gear.cooldown);
      if(gear.cadence)gear.cadence=Math.max(.135,gear.cadence);
      if(gear.slow)gear.slow=Math.min(.8,gear.slow);
      rankedGear.set(key,Object.freeze(gear));
    }
    return rankedGear.get(key);
  }
  function upgradeStats(w){
    const num=value=>Math.round(Number(value)||0)||0;
    if(w.action==='gun')return [
      [w.pellets>1?'산탄 1발 피해':'탄환 피해',num(w.damage)],
      [w.mode==='burst'?'점사 간격':'발사 간격',num(1/w.rate)+'초'],
      ['재장전',num(w.reload)+'초'],
      ...(w.bossRole?[['보스 추가 피해',num(w.bossBonus*100)+'%']]:[])
    ];
    if(w.action==='drone')return [
      ['순찰 드론',w.count+'대 / 최대 5대'],['폭격 피해',num(w.damage)],['폭격 범위',num(w.radius)],['폭격 간격',num(w.cadence)+'초']
    ];
    if(w.action==='mine')return [
      ['한 번에 매설',w.mines+'발 / 최대 5발'],['폭발 범위',num(w.radius)],['지뢰 피해',num(w.damage)],['매설 대기',num(w.cooldown)+'초']
    ];
    const stats=[['재사용 대기',num(w.cooldown)+'초']];
    if(w.heal)stats.push(['차량 수리',num(w.heal)+' HP']);
    else if(w.shield)stats.push(['방벽 흡수량',num(w.shield)]);
    else stats.push([w.cadence?'지원 사격 피해':'기본 피해',num(w.damage)]);
    if(w.burn)stats.push(['초당 화상 피해',num(w.burn)]);
    if(w.stun)stats.push(['감전','2초 · 짧은 간격 정지']);
    if(w.slow)stats.push(['서리 감속',num(w.slow*100)+'%']);
    return stats;
  }

  function specifications(w){
    const num=value=>Math.round(Number(value)||0)||0;
    if(w.action==='gun')return [
      ['탄환 피해',num(w.damage)+(w.pellets>1?' × '+w.pellets+' 산탄':'')],
      ['발사 방식',w.mode==='burst'?w.burst+'점사 · 점사 내 '+num(w.burstGap)+'초 간격':modeLabel(w)],
      ['탄창과 재장전',w.capacity+'발 · '+num(w.reload)+'초'],
      ['교전 거리',String(num(w.range))],
      ...(w.bossRole?[['강점','보스 단일 표적']]:[])
    ];
    const specs=[['재사용 대기',num(w.cooldown)+'초']];
    if(w.heal)specs.push(['차량 수리',num(w.heal)+' HP']);
    if(w.shield)specs.push(['방벽',num(w.shield)+' 피해 흡수 · '+num(w.duration)+'초']);
    if(w.damage&&!w.heal&&!w.shield)specs.push(['피해',num(w.damage)+(w.cadence?' / 발':'')]);
    if(w.action==='mine')specs.push(['작동 준비',num(w.arm)+'초'],['한 번에 매설',w.mines+'발 / 최대 5발']);
    if(w.cadence)specs.push(['작동 시간',num(w.duration)+'초']);
    if(w.slow)specs.push(['감속',Math.round(w.slow*100)+'%'+(w.duration?' · '+num(w.duration)+'초 서리 지대':' · 2초')]);
    if(w.stun)specs.push(['감전','2초 · 짧은 간격 정지']);
    if(w.count)specs.push(['편대 규모',w.count+'대 / 최대 5대']);
    if(w.radius)specs.push(['효과 범위',String(num(w.radius))]);
    return specs;
  }

  const silhouette={
    repair:'<path d="M112 21H185L207 43V83H92V43Z"/><path d="M143 36H157V48H169V62H157V74H143V62H131V48H143Z" fill="#edf6ed"/>',
    frag:'<path d="m127 35 10-18h25l13 18 9 46-16 13h-36l-16-13z"/><path d="M137 33H163M128 46H172M123 60H177M121 74H179" fill="none"/><path d="M146 17V6H172V18" fill="none"/>',
    rocket:'<path d="M29 44H253L274 35V79L253 70H29Z"/><path d="M51 40V74M65 40V74M212 39V74M235 42V72M100 69l-8 26h16l9-26M166 44V29H188V44" fill="none"/>',
    bazooka:'<path d="M19 40H56L68 47H236L250 31H279V82H250L236 70H68L56 79H19Z"/><path d="M71 48V70m13-22v22m130-22v22M130 70l-4 23h25l10-23" fill="none"/>',
    mine:'<path d="M80 64 104 45H199L225 64V79H80Z"/><ellipse cx="152" cy="51" rx="48" ry="16"/><ellipse cx="152" cy="50" rx="20" ry="7" fill="#eabfbb"/><path d="M93 68H209" fill="none"/>',
    missile:'<path d="M42 36H197L252 53 197 69H42Z"/><path d="M77 37 50 14H82L110 37M77 69 50 91h32l28-22"/><path d="M193 36V69" fill="none"/>',
    drone:'<path d="M119 37H178L202 54 191 72H109L96 54Z"/><path d="M101 53 47 38M197 53 253 38" fill="none" stroke-width="5"/><ellipse cx="48" cy="34" rx="31" ry="7"/><ellipse cx="251" cy="34" rx="31" ry="7"/><path d="M137 47H159L173 57 161 65H138L126 57Z" fill="#244551"/>',
    arc:'<path d="M56 41H206L235 59 206 74H56Z"/><path d="M98 72H126L118 97H95Z"/><path d="m110 54 22-8-5 12h28l-20 11 4-11h-29" fill="#edfaff"/><path d="M204 35V77m12-37v32" fill="none"/>',
    thermal:'<path d="M62 42H201L234 49V65L203 72H62Z"/><ellipse cx="112" cy="80" rx="42" ry="13"/><path d="M191 42V72M202 45V68" fill="none"/><path d="M234 54q14-12 33-8l-9 9 20 3-23 12-20-6z" fill="#fbe29f"/>',
    cryo:'<path d="M102 37 126 22H175L199 37V76L175 91H126L102 76Z"/><path d="M151 32V82M126 57H176M135 42L167 72M135 72L167 42" fill="none" stroke="#f0ffff"/>',
    mark:'<path d="M77 38H177L218 48V67L176 78H77Z"/><circle cx="176" cy="56" r="13" fill="#273640"/><path d="M165 56H187M176 45V67" fill="none" stroke="#fff0be"/><path d="M221 55H272" stroke="#ffca82"/>',
    barrier:'<path d="M149 14 198 38V64Q190 91 149 103 108 91 100 64V38Z"/><path d="M149 30 183 46V64Q178 83 149 91 121 83 115 64V46Z" fill="#2e4354"/><path d="m130 60 13 14 27-30" fill="none" stroke="#f8e4b0"/>',
    turret:'<path d="M88 38H171L188 45H256V53H174L167 63H88Z"/><path d="M123 63V84H148V63M134 78 89 98M143 78 195 98" fill="none" stroke-width="5"/><path d="M103 65H118V77H103Z"/><path d="M181 39V56M222 43V54" fill="none"/>'
  };
  function art(w){
    const color=w.color;
    let drawing=silhouette[w.id];
    if(!drawing){
      const muzzle=157+w.reach*2.05;
      const optic=['sniper','marksman'].includes(w.family)?'<path d="M113 26H166L176 21V39L165 34H113Z"/>':'<path d="M134 32H149V42H134Z"/>';
      const feed=w.family==='lmg'?'<ellipse cx="149" cy="80" rx="22" ry="16"/>':w.family==='shotgun'?'<path d="M169 63H234V69H169Z"/>':'<path d="M139 62H157L164 90H148Z"/>';
      drawing=`<path d="M18 43H43L73 48H101V62H68L41 80H18Z"/><path d="M29 51H54L37 67H29Z" fill="#19242f"/><path d="M91 40H159L170 47V63H91Z" fill="#718798"/><path d="M97 61H116L110 94H98L91 84Z"/>${feed}${optic}<path d="M165 45H${muzzle-13}V64H165Z"/><path d="M${muzzle-13} 49H${muzzle}V56H${muzzle-13}Z"/><path d="M99 49H130V55H99Z" fill="#263947"/><path d="M175 50H${muzzle-20}M175 57H${muzzle-20}" fill="none"/>`;
    }
    return `<svg class="npc-weapon-art" viewBox="0 0 300 112" role="img" aria-label="${w.name} 그림" data-weapon="${w.id}"><g fill="${color}" stroke="#283947" stroke-width="2" stroke-linejoin="round">${drawing}</g></svg>`;
  }
  globalThis.IronCrewGear={coveredGear,feedDelay,GEAR,GROUPS,groupName,modeLabel,art,specifications,ranked,upgradeStats};
})();
