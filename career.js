/* Permanent ARC-style 3-wing skill tree earned via base quests and applied at each sortie. */
(() => {
  'use strict';

  const TUNING = {
    brace: .35,
    dashPulse: {radius: 155, damage: 1.5},
    emergencyHull: .30,
    bossShot: 1.40,
    pulseRound: {interval: 8, radius: 96, damage: .9},
    crewLevel: 3,
    study: {interval: 5, last: 20}
  };
  const percent = n => Math.round(n * 100) + '%';
  const ranked = (name, icon, max, detail, major = false) => ({name, icon, max, detail, major});
  const perk = (name, icon, description, major = true) => ({name, icon, max: 1, detail: () => description, major});

  // 15 focused skills across 3 radial wings (5 per branch)
  const SKILLS = {
    // Wing 1: 생존 · 기동 (Emerald)
    dash: ranked('급가속', 'dash', 3, r => `대시 속도 +${r * 12}% · 대시 쿨타임 −${r * 6}%`),
    chassis: ranked('장갑 보강', 'shield', 3, r => `차량 최대 내구도 +${r * 4} · 받는 피해 −${r * 3}%`),
    cargo: ranked('짐칸 증설', 'cargo', 2, r => `차량 짐칸 +${r}명 · 크레딧 회수 반경 +${r * 25}`),
    brace: perk('충격 완충', 'brace', `대시 중 받는 피해가 ${percent(TUNING.brace)}로 감소하며, 대시 종료 시 반경 ${TUNING.dashPulse.radius} 충격파(주무기 피해 ${percent(TUNING.dashPulse.damage)})를 발사합니다.`, false),
    buffer: perk('비상 장갑', 'heart', `치명 피해를 받으면 최대 내구도의 ${percent(TUNING.emergencyHull)}로 1회 생존하며 주변 적을 강하게 밀어냅니다.`, true),

    // Wing 2: 전술 · 보급 (ARC Gold)
    reroll: ranked('부착물 새로고침', 'reroll', 3, r => `출격당 레벨업 부착물 선택지 새로고침 +${r * 2}회 (총 ${r * 2}회)`),
    keystoneReroll: ranked('키 파츠 새로고침', 'keystone', 3, r => `보스 1단계 키 파츠 선택지(3중 1택) 새로고침 +${r}회 (총 ${r}회)`),
    luck: ranked('정밀 선별', 'rarity', 3, r => `희귀 이상 부착물 등장 확률 +${r * 5}%p`),
    starter: ranked('출격 준비', 'box', 2, r => `출격 시작 시 즉시 레벨업 ${r}회를 획득해 원하는 부착물을 직접 선택합니다.`, false),
    fieldNotes: perk('전술 통찰', 'notes', `전투 Lv.${TUNING.study.last}까지 ${TUNING.study.interval}레벨마다 보너스 레벨업 +1회 · 출격 및 합류 승무원이 Lv.${TUNING.crewLevel}부터 시작합니다.`, true),

    // Wing 3: 화력 · 정밀 (ARC Coral-Red)
    damage: ranked('화력 숙련', 'target', 3, r => `주무기 기본 피해 +${r * 8}%`),
    critChance: ranked('정밀 조준', 'focus', 3, r => `주무기 치명타 확률 +${r * 5}%p`),
    reloadSpeed: ranked('신속 장전', 'magazine', 3, r => `주무기 재장전 시간 −${r * 8}%`),
    critDamage: ranked('급소 타격', 'bolt', 3, r => `주무기 치명타 피해 배율 +${r * 20}%`, false),
    bossRound: perk('변이체 처형', 'mark', `보스 직격 피해 +${percent(TUNING.bossShot - 1)} · 매 ${TUNING.pulseRound.interval}번째 사격마다 주변 적에게 피해 ${percent(TUNING.pulseRound.damage)} 공명 충격탄 발사.`, true)
  };

  // Explicit graph topology & radial coordinates (viewBox 0 0 900 560) for ARC Raiders constellation layout
  const BRANCHES = [
    {
      id:'vehicle', name:'생존 · 기동', eng:'CONDITIONING', summary:'내구도와 회피 돌파', color:'#5ee0a0', icon:'vehicle',
      labelPos:{x:116,y:60},
      rows:[['dash'],['chassis','cargo'],['brace'],['buffer']],
      nodes:[
        {id:'dash',x:320,y:396,parents:[],need:0,tier:'기초'},
        {id:'chassis',x:196,y:346,parents:['dash'],need:1,tier:'기본'},
        {id:'cargo',x:288,y:274,parents:['dash'],need:1,tier:'기본'},
        {id:'brace',x:148,y:226,parents:['chassis'],need:3,tier:'특화'},
        {id:'buffer',x:212,y:148,parents:['brace','cargo'],need:5,tier:'최종'}
      ]
    },
    {
      id:'utility', name:'전술 · 보급', eng:'TACTICS', summary:'새로고침과 키 파츠 운용', color:'#f2c45a', icon:'utility',
      labelPos:{x:450,y:34},
      rows:[['reroll'],['keystoneReroll','luck'],['starter'],['fieldNotes']],
      nodes:[
        {id:'reroll',x:450,y:376,parents:[],need:0,tier:'기초'},
        {id:'keystoneReroll',x:372,y:284,parents:['reroll'],need:1,tier:'기본'},
        {id:'luck',x:528,y:284,parents:['reroll'],need:1,tier:'기본'},
        {id:'starter',x:450,y:208,parents:['keystoneReroll','luck'],need:3,tier:'특화'},
        {id:'fieldNotes',x:450,y:118,parents:['starter'],need:5,tier:'최종'}
      ]
    },
    {
      id:'firearm', name:'화력 · 정밀', eng:'FIREPOWER', summary:'치명타와 신속 장전', color:'#f26a6a', icon:'rifle',
      labelPos:{x:784,y:60},
      rows:[['damage'],['critChance','reloadSpeed'],['critDamage'],['bossRound']],
      nodes:[
        {id:'damage',x:580,y:396,parents:[],need:0,tier:'기초'},
        {id:'critChance',x:612,y:274,parents:['damage'],need:1,tier:'기본'},
        {id:'reloadSpeed',x:704,y:346,parents:['damage'],need:1,tier:'기본'},
        {id:'critDamage',x:752,y:226,parents:['critChance','reloadSpeed'],need:3,tier:'특화'},
        {id:'bossRound',x:688,y:148,parents:['critDamage','critChance'],need:5,tier:'최종'}
      ]
    }
  ];

  const TIERS = [
    {name:'기초', need:0},
    {name:'기본', need:1},
    {name:'특화', need:3},
    {name:'최종', need:5}
  ];

  const NODES = Object.fromEntries(BRANCHES.flatMap(branch =>
    branch.nodes.map(node => [node.id, {
      ...node, branch,
      tier: {name: node.tier, need: node.need, exclusive: false},
      row: branch.rows.find(r => r.includes(node.id)) || [node.id]
    }])
  ));

  const MAX_LEVEL = 25;
  const integer = (value, max) => Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : 0;
  function levelInfo(total) {
    let xp = integer(total, 1e6), level = 1, need = 40;
    while (level < MAX_LEVEL && xp >= need) {
      xp -= need;
      level++;
      need = 40 + Math.min(34, (level - 1) * 3);
    }
    return level === MAX_LEVEL ? {level, xp:need, need, max:true} : {level, xp, need, max:false};
  }

  const sum = ranks => Object.values(ranks).reduce((total, rank) => total + rank, 0);
  const points = career => levelInfo(career.xp).level - 1 - sum(career.ranks);
  const invested = (career, branch) => branch.nodes.reduce((total, n) => total + (career.ranks[n.id] || 0), 0);
  const reset = career => ({...career, ranks:{}});

  function requirement(career, id, spent) {
    const node = NODES[id];
    if (!node) return {key:'parent', parents:[]};
    if (node.parents.length && !node.parents.some(parent => career.ranks[parent])) return {key:'parent', parents:node.parents};
    if (spent < node.need) return {key:'investment', branch:node.branch, spent, need:node.need};
    return null;
  }
  function status(career, id) {
    const node = Object.hasOwn(NODES, id) ? NODES[id] : null;
    if (!node) return null;
    const rank = career.ranks[id] || 0;
    return rank >= SKILLS[id].max ? {key:'max'} :
      requirement(career, id, invested(career, node.branch)) ??
      {key:points(career) > 0 ? 'ready' : 'points'};
  }
  function clean(raw) {
    const career = {xp:integer(raw?.xp, 1e6), ranks:{}};
    let remaining = levelInfo(career.xp).level - 1;
    for (const branch of BRANCHES) {
      let spent = 0;
      for (const n of branch.nodes) {
        const rank = integer(raw?.ranks?.[n.id], Math.min(remaining, SKILLS[n.id].max));
        if (!rank || requirement(career, n.id, spent)) continue;
        career.ranks[n.id] = rank;
        spent += rank;
        remaining -= rank;
      }
    }
    return career;
  }
  function next(career, id) {
    if (status(career, id)?.key !== 'ready') return null;
    return {...career, ranks:{...career.ranks, [id]:(career.ranks[id] || 0) + 1}};
  }
  function sortie({ranks}, baseCargo = 2) {
    const rank = id => ranks[id] || 0;
    return {
      rerolls: rank('reroll') * 2,
      keystoneRerolls: rank('keystoneReroll'),
      luck: rank('luck') * 1.25,
      cargo: baseCargo + rank('cargo'),
      dash: 1 + .12 * rank('dash'),
      dashCd: 1 - .06 * rank('dash'),
      hull: rank('chassis') * 4,
      armorReduction: .03 * rank('chassis'),
      thrust: null,
      dashDamageTaken: rank('brace') ? TUNING.brace : .5,
      dashPulse: rank('brace') ? TUNING.dashPulse : null,
      emergencyHull: rank('buffer') ? TUNING.emergencyHull : 0,
      damage: 1 + .08 * rank('damage'),
      critChance: .05 * rank('critChance'),
      critDamage: .20 * rank('critDamage'),
      reload: 1 - .08 * rank('reloadSpeed'),
      starter: rank('starter'),
      spread: 1,
      pistolWidth: 0,
      tacticalReload: 1,
      opening: null,
      bossShot: rank('bossRound') ? TUNING.bossShot : 1,
      pulseRound: rank('bossRound') ? TUNING.pulseRound : null,
      magnet: rank('cargo') * 25,
      rescueHeal: 0,
      crewLevel: rank('fieldNotes') ? TUNING.crewLevel : 1,
      supplyRolls: 1,
      study: rank('fieldNotes') ? TUNING.study : null
    };
  }

  globalThis.IronCareer = {SKILLS, BRANCHES, TIERS, NODES, levelInfo, clean, points, invested, status, next, reset, sortie};
})();
