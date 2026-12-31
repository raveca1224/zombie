/* Handcrafted Coastal-Border Extraction Town ('해안 접경마을'):
 * - Scale: 5 min wide (54,000u) x 3 min tall (32,400u) at base vehicle speed (180u/s)
 * - Upper Ocean & Sandy Beach Shoreline + Harbor Pier ('항구') + Colossal Stranded Shipwreck ('좌초된 배')
 * - Lower Coastal-Border Town with:
 *   대형 감성카페, 수산물시장, 항구, 좌초된 배, 작은 골목길, 파출소, 시골감성 자잘한 집들과 상가들!
 * - Fixed Top-Left Spawn ('좌측 상단 출발')
 * - 6 Perimeter Exits with 3~4 randomly active per run (Open / Button-Lever / Flesh Barricade Wall)
 * - Exclusive Seafood & Fishing/Maritime Loot Pools (생선, 대게, 참다랑어, 낚싯대, 통발, 어군탐지기, 선박 닻 등)
 */
(() => {
  'use strict';
  const S = Math.SQRT1_2, EPS = 0.01, TAU = Math.PI * 2;
  const local = (x, y) => ({ u: (x - y) * S, v: (x + y) * S });
  const world = (u, v) => ({ x: (v + u) * S, y: (v - u) * S });

  // 5 minutes wide (54,000u) x 3 minutes tall (32,400u) at 180u/s base vehicle speed!
  const MAX_HALF_U = 27000;
  const MAX_HALF_V = 16200;
  const CELL_U = 1000;
  const CELL_V = 920;

  function hash2(a, b) {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  // =========================================================================
  // 1. COASTAL SHORELINE & ORGANIC BORDER CONTOUR (Ocean at TOP, Town BELOW!)
  // =========================================================================
  // 100% C1-smooth natural ocean/beach shoreline curve (ZERO 2,900u cliff jump at harbor pier edges!)
  function bayShoreV(u) {
    const t = Math.max(-1, Math.min(1, u / MAX_HALF_U));
    let bay = -9800 + 820 * Math.sin(t * 3.1 + 0.5) - 520 * Math.cos(t * 5.6 - 0.3);
    // Smooth cosine sandbar spit curving organically beneath the stranded shipwreck (u = +9600)!
    const ds = Math.abs(u - 9600);
    if (ds < 2600) {
      bay -= 1850 * 0.5 * (1 + Math.cos((ds / 2600) * Math.PI));
    }
    return Math.round(bay);
  }

  function shoreV(u) {
    const bay = bayShoreV(u);
    // Harbor concrete pier jutting north into the sea around u = -7200 (drivable pier deck above the continuous ocean!)
    if (u >= -9400 && u <= -4800) return Math.round(Math.min(bay, -12400));
    return bay;
  }

  function topEdge(u) {
    // Seaward seawall / pier / beach drivable northern boundary
    return shoreV(u);
  }

  function bottomEdge(u) {
    const t = Math.max(-1, Math.min(1, u / MAX_HALF_U));
    return Math.round(MAX_HALF_V - 1100 * t * t - 650 * Math.cos(t * 4.2 + 0.4));
  }

  function leftEdge(v) {
    const t = Math.max(-1, Math.min(1, v / MAX_HALF_V));
    return Math.round(-MAX_HALF_U + 950 * t * t + 550 * Math.sin(t * 4.5));
  }

  function rightEdge(v) {
    const t = Math.max(-1, Math.min(1, v / MAX_HALF_V));
    return Math.round(MAX_HALF_U - 950 * t * t - 550 * Math.cos(t * 4.1));
  }

  // =========================================================================
  // 2. FIXED TOP-LEFT SPAWN + 6 PERIMETER EXITS (3~4 RANDOMLY ACTIVE PER RUN!)
  // =========================================================================
  const COAST_SPAWN = (() => {
    const col = -23, row = -9;
    const u = col * CELL_U, v = row * CELL_V;
    return {
      id: 'coast_spawn_nw', col, row, u, v, ...world(u, v),
      name: '좌측 상단 야자수 해변도로', district: '해안 백사장 · 야자수 해변도로', hull: 0.25
    };
  })();
  const CITY_SPAWNS = [COAST_SPAWN];
  const SPAWN_BY_CELL = new Map([[`${COAST_SPAWN.col},${COAST_SPAWN.row}`, COAST_SPAWN]]);

  function pickSpawn() {
    // Always spawns at Top-Left ('무조건 좌측 상단에서 출발')!
    return COAST_SPAWN;
  }

  const EXIT_HALF = 250;
  const EXIT_DEFS = [
    // East edge (3)
    { id: 'coast_ex_ne',     name: '북동 해안 방파제 초소', short: '북동 초소',   dir: 'east',  u: rightEdge(-5600), v: -5600, inU: -1, inV: 0,  lvDu: -2900, lvDv:  850 },
    { id: 'coast_ex_e_mid',  name: '동부 어촌 국도 검문소', short: '동부 검문소', dir: 'east',  u: rightEdge(3400),  v: 3400,  inU: -1, inV: 0,  lvDu: -3000, lvDv: -850 },
    { id: 'coast_ex_se',     name: '동남 해안 터널 출구',   short: '동남 터널',   dir: 'east',  u: rightEdge(11600), v: 11600, inU: -1, inV: 0,  lvDu: -2900, lvDv: -900 },
    // South edge (3)
    { id: 'coast_ex_s_east', name: '남동 시골 국도 출구',   short: '남동 국도',   dir: 'south', u: 11500,  v: bottomEdge(11500),  inU: 0,  inV: -1, lvDu: -900,  lvDv: -2800 },
    { id: 'coast_ex_s_mid',  name: '남부 어촌 외곽 다리',   short: '남부 다리',   dir: 'south', u: -1500,  v: bottomEdge(-1500),  inU: 0,  inV: -1, lvDu:  900,  lvDv: -2900 },
    { id: 'coast_ex_sw',     name: '남서 산간 우회도로',    short: '남서 우회로', dir: 'south', u: -15500, v: bottomEdge(-15500), inU: 0,  inV: -1, lvDu:  950,  lvDv: -2800 }
  ];

  const ALL_EXITS = EXIT_DEFS.map(ex => ({
    ...ex,
    half: EXIT_HALF,
    ...world(ex.u, ex.v)
  }));

  let runExits = ALL_EXITS.map(ex => ({
    ...ex, active: true, kind: 'open', unlocked: true, wallCleared: true, wallSpawned: false, lever: null
  }));
  const EXITS = ALL_EXITS;

  function isExitPassable(ex) {
    if (!ex || !ex.active) return false;
    if (ex.kind === 'open') return true;
    if (ex.kind === 'lever') return !!ex.unlocked;
    if (ex.kind === 'wall') return !!ex.wallCleared;
    return false;
  }

  function getRunExits() { return runExits; }
  function setRunExits(list) { if (Array.isArray(list) && list.length) runExits = list; }

  function nearestExitDist(u, v) {
    let best = Infinity;
    for (const ex of ALL_EXITS) {
      const d = Math.hypot(u - ex.u, v - ex.v);
      if (d < best) best = d;
    }
    return best;
  }

  function activeExitAt(u, v, pad = 0, list = runExits) {
    for (const ex of list) {
      if (!isExitPassable(ex)) continue;
      if (ex.dir === 'north' && Math.abs(u - ex.u) <= ex.half - pad && v <= ex.v + 950) return ex;
      if (ex.dir === 'south' && Math.abs(u - ex.u) <= ex.half - pad && v >= ex.v - 950) return ex;
      if (ex.dir === 'east'  && Math.abs(v - ex.v) <= ex.half - pad && u >= ex.u - 950) return ex;
      if (ex.dir === 'west'  && Math.abs(v - ex.v) <= ex.half - pad && u <= ex.u + 950) return ex;
    }
    return null;
  }

  function checkExtraction(x, y, list = runExits) {
    const { u, v } = local(x, y);
    for (const ex of list) {
      if (!isExitPassable(ex)) continue;
      if (ex.dir === 'north' && Math.abs(u - ex.u) <= ex.half + 30 && v <= ex.v - 170) return ex;
      if (ex.dir === 'south' && Math.abs(u - ex.u) <= ex.half + 30 && v >= ex.v + 170) return ex;
      if (ex.dir === 'east'  && Math.abs(v - ex.v) <= ex.half + 30 && u >= ex.u + 170) return ex;
      if (ex.dir === 'west'  && Math.abs(v - ex.v) <= ex.half + 30 && u <= ex.u - 170) return ex;
    }
    return null;
  }

  function clampToCoast(u, v, r, allowExit = false) {
    let cu = u, cv = v;
    const ex = allowExit ? activeExitAt(u, v, r * 0.45) : null;
    const l = leftEdge(cv) + r;
    const ri = rightEdge(cv) - r;
    const t = topEdge(cu) + r;
    const b = bottomEdge(cu) - r;
    if (ex?.dir === 'south') {
      cu = Math.max(ex.u - ex.half + r, Math.min(ex.u + ex.half - r, cu));
      cv = Math.max(t, Math.min(ex.v + 340, cv));
    } else if (ex?.dir === 'east') {
      cv = Math.max(ex.v - ex.half + r, Math.min(ex.v + ex.half - r, cv));
      cu = Math.max(l, Math.min(ex.u + 340, cu));
    } else {
      cu = Math.max(l, Math.min(ri, cu));
      cv = Math.max(t, Math.min(b, cv));
    }
    return { u: cu, v: cv, clamped: Math.abs(cu - u) > EPS || Math.abs(cv - v) > EPS };
  }

  function insidePerimeter(u, v, margin = 0) {
    return u >= leftEdge(v) + margin && u <= rightEdge(v) - margin &&
           v >= topEdge(u) + margin && v <= bottomEdge(u) - margin;
  }

  // =========================================================================
  // 3. COASTAL-BORDER DISTRICTS, STRANDED SHIPWRECK & 14 HANDCRAFTED LANDMARKS
  // =========================================================================
  // Colossal Stranded Freighter Wreck ('좌초된 화물선 해성호') grounded on the NE beach!
  const SHIPWRECK = (() => {
    const u = 9600, v = -10200;
    const halfU = 680, halfV = 260;
    const padU = u - 40, padV = v + 340; // Boarding ramp pad on the beach side!
    const walls = [
      { id: 'ship_bow',    kind: 'shipHull', u: u + 320, v: v - 40, halfU: 310, halfV: 165, height: 88, label: '좌초선 선수' },
      { id: 'ship_stern',  kind: 'shipHull', u: u - 310, v: v - 30, halfU: 280, halfV: 175, height: 118, label: '좌초선 선교' }
    ].map(w => ({ ...w, ...world(w.u, w.v) }));
    const cells = new Set(['9,-11', '10,-11', '9,-10', '10,-10', '9,-12', '10,-12']);
    return {
      id: 'lm_coast_shipwreck', type: 'shipwreck', name: '좌초된 배 [해성호]',
      kind: 'shipwreck', u, v, halfU, halfV, ...world(u, v),
      padU, padV, padR: 155, pad: world(padU, padV), walls, cells
    };
  })();

  // Busan International Rock Festival Open-Air Concert Stage ('부산 록페스티벌 [GREEN STAGE]') on the wide West Swimming Beach!
  const ROCK_STAGE = (() => {
    const u = -19600;
    const sv = shoreV(u);
    const v = sv + 620;
    const halfU = 430, halfV = 185;
    const padU = u, padV = v + 325;
    const bossPos = world(u + 15, v + 495);
    const lootPos = world(u, v + 270);
    const walls = [
      { id: 'rock_stage_main', kind: 'rockStageWall', u, v: v - 10, halfU: 280, halfV: 120, height: 220, label: '록페스티벌 메인 무대' },
      { id: 'rock_stage_wingL', kind: 'rockStageWall', u: u - 395, v: v + 35, halfU: 105, halfV: 72, height: 125, label: '좌측 대형 전광판' },
      { id: 'rock_stage_wingR', kind: 'rockStageWall', u: u + 395, v: v + 35, halfU: 105, halfV: 72, height: 125, label: '우측 대형 전광판' }
    ].map(w => ({ ...w, ...world(w.u, w.v) }));
    return {
      id: 'lm_rock_festival', type: 'rock_stage', name: '부산 록페스티벌 [GREEN STAGE]',
      kind: 'rock_stage', u, v, halfU, halfV, ...world(u, v),
      padU, padV, padR: 155, pad: world(padU, padV),
      bossU: u + 15, bossV: v + 495, bossPos,
      lootU: u, lootV: v + 270, lootPos,
      walls
    };
  })();

  // Central Sea-Road Apex Boss Anchor ('심해 군체 상어' — 20분 최종보스 고정 스펙!)
  const SEA_BOSS_ANCHOR = (() => {
    const u = -1600, v = -8950;
    return { id: 'coast_sea_boss', name: '심해 군체 상어 (바닷길 중앙)', u, v, ...world(u, v) };
  })();

  // Large Scenic Oceanview Cafe District Flagship ('오션테라스 대형 감성카페')
  const GRAND_CAFE = (() => {
    const u = 1000, v = -6440;
    const halfU = 340, halfV = 225;
    const padU = u, padV = v + 320;
    return {
      id: 'lm_cafe_grand', type: 'cafe', name: '오션테라스 대형 감성카페',
      u, v, halfU, halfV, ...world(u, v), padU, padV, padR: 150, pad: world(padU, padV)
    };
  })();

  function isMainAvenueCol(col) { return col === -23 || col === -14 || col === -7 || col === 1 || col === 10 || col === 18; }
  function isMainAvenueRow(row) { return row === -7 || row === -2 || row === 4 || row === 10; }

  function districtInfo(u, v) {
    if (Math.hypot(u - ROCK_STAGE.u, v - ROCK_STAGE.v) <= 1350) return { id: 'coast_rock_stage', name: '부산 록페스티벌 특설무대 · 서부 해수욕장', theme: 'rock_stage' };
    if (Math.hypot(u - SHIPWRECK.u, v - SHIPWRECK.v) <= 1300) return { id: 'coast_shipwreck', name: '좌초된 배 · 해변 난파지대', theme: 'shipwreck' };
    if (u >= -10200 && u <= -4200 && v <= -4400) return { id: 'coast_harbor', name: '북포구 항구 · 선착장', theme: 'harbor' };
    if (v <= shoreV(u) + 2850) return { id: 'coast_beach', name: '해안 백사장 · 야자수 해변도로', theme: 'beach' };
    if (u >= -3200 && u <= 5800 && v <= -4200) return { id: 'coast_cafe', name: '오션뷰 대형 감성카페 거리', theme: 'cafe' };
    if (u >= -15000 && u <= -1200 && v > -4200 && v <= 4600) return { id: 'coast_market', name: '활어 수산물시장 지구', theme: 'market' };
    if (u >= 3500 && u <= 14500 && v > -4200 && v <= 4200) return { id: 'coast_police', name: '해안 파출소 · 경계 상가', theme: 'police' };
    if (u >= -8500 && u <= 8500 && v > 4600 && v <= 12800) return { id: 'coast_alley', name: '작은 어촌 골목길', theme: 'alley' };
    return { id: 'coast_village', name: '시골 해안 주택·상가 마을', theme: 'village' };
  }

  function districtAt(x, y) {
    const { u, v } = local(x, y);
    return districtInfo(u, v).name;
  }

  const LANDMARK_ROLES = {
    cafe: {
      roleName: '대형 감성카페', icon: '☕', color: '#ffd088', roof: '#6b5342', wall: '#4a3a2e', trim: '#ffd699',
      sign: '#ffe8bd', neon: '#ffbe6b', winCol: '#ffe6b0', raidTime: 3.5, alarm: 0,
      hint: '체력 회복 · 이속/승무원 버프 · 카페/원두 전리품'
    },
    fish_market: {
      roleName: '수산물시장', icon: '🐟', color: '#58d4ff', roof: '#2c546e', wall: '#1f3c50', trim: '#66d8ff',
      sign: '#a8ecff', neon: '#38c8ff', winCol: '#a6ecff', raidTime: 4.0, alarm: 1,
      hint: '해안 전용 생선·대게·참다랑어 · 체력+최대체력'
    },
    harbor: {
      roleName: '항구 · 선착장', icon: '⚓', color: '#64e6c2', roof: '#37525e', wall: '#233640', trim: '#70f0cc',
      sign: '#b0ffea', neon: '#45e6b8', winCol: '#b8f5ff', raidTime: 4.5, alarm: 2,
      hint: '어업 장비·선외기·선박 닻 · 부착물 레벨업 (경보!)'
    },
    shipwreck: {
      roleName: '좌초된 배', icon: '🚢', color: '#ff9654', roof: '#5e392a', wall: '#3c231a', trim: '#ffae6e',
      sign: '#ffd2a6', neon: '#ff6e38', winCol: '#ffd099', raidTime: 5.0, alarm: 3,
      hint: '난파선 금고 · 전설 수산물/항해 장비 (강력 경보!)'
    },
    police: {
      roleName: '해안 파출소', icon: '★', color: '#5ea8ff', roof: '#3a4e6b', wall: '#243247', trim: '#74b2ff',
      sign: '#a8d4ff', neon: '#4598ff', winCol: '#9ccbff', raidTime: 4.2, alarm: 2,
      hint: '부착물 레벨업 · 화력 버프 · 전술 장비 (경보!)'
    },
    village_shop: {
      roleName: '시골 상가', icon: '⌂', color: '#c4e688', roof: '#6e5246', wall: '#4d3a32', trim: '#d6f0a0',
      sign: '#e8fab8', neon: '#b4e66c', winCol: '#ffe6a8', raidTime: 3.5, alarm: 0,
      hint: '시골 어구·건어물·식자재 · 회복 및 정비'
    },
    gas: {
      roleName: '어촌 주유소', icon: '⚡', color: '#ffe066', roof: '#5c523c', wall: '#3f3829', trim: '#f5c445',
      sign: '#ffe585', neon: '#ffbe30', winCol: '#ffdf85', raidTime: 3.5, alarm: 0,
      hint: '부스터 쿨 단축 · 이속 · 연료/공구 보급'
    },
    hotel: {
      roleName: '오션뷰 호텔', icon: '★', color: '#ffd86b', roof: '#5e6b78', wall: '#cfc9be', trim: '#ffd86b',
      sign: '#fff2bd', neon: '#ffcf5c', winCol: '#ffe8a8', raidTime: 4.5, alarm: 1,
      hint: '체력 회복 · 방벽 · 호텔 금고·고가 가전 (경보!)'
    },
    pocha: {
      roleName: '낭만 포차거리', icon: '🏮', color: '#ff7048', roof: '#8f2e1d', wall: '#522219', trim: '#ff9654',
      sign: '#ffe29c', neon: '#ff6438', winCol: '#ffcf78', raidTime: 3.5, alarm: 0,
      hint: '최대 체력 + 이속/승무원 버프 · 해산물·포차 안주 보급'
    },
    coast_guard: {
      roleName: '해안보호센터', icon: '⚓', color: '#4ee0ff', roof: '#2a4a6e', wall: '#dce3eb', trim: '#ff6e38',
      sign: '#c8f6ff', neon: '#38d2ff', winCol: '#a6f0ff', raidTime: 4.2, alarm: 1,
      hint: '체력 55% 회복 · 방벽 · 해양 구조·전술 장비 보급 (경보!)'
    },
    rock_stage: {
      roleName: '록페스티벌 특설무대', icon: '🎸', color: '#d46bff', roof: '#1d1b36', wall: '#141526', trim: '#52e8ff',
      sign: '#f0ccff', neon: '#e054ff', winCol: '#70e8ff', raidTime: 4.8, alarm: 2,
      hint: '확정 영웅~전설 VIP 장비함 · 무대 보스 격파 · 화력/이속 버프!'
    }
  };

  const LANDMARK_DEFS = [
    // Upper Shoreline Signature Korean Landmarks (Beachfront Hotels, Romantic Pocha Street, Coast Guard Center, Oceanview Cafes & Harbors!)
    { id: 'lm_hotel_west',    col: -20, row: -7,  type: 'hotel',        name: '오션뷰 그랜드 호텔' },
    { id: 'lm_pocha_beach',   col: -13, row: -7,  type: 'pocha',        name: '낭만 해변 포차거리' },
    { id: 'lm_coast_guard',   col: -5,  row: -7,  type: 'coast_guard',  name: '해안보호센터 · 해양안전구조대' },
    { id: 'lm_harbor_main',   col: -7,  row: -11, type: 'harbor',       name: '북포구 화물 항구' },
    { id: 'lm_harbor_west',   col: -15, row: -9,  type: 'harbor',       name: '서부 어선 선착장' },
    { id: 'lm_cafe_grand',    col: 1,   row: -7,  type: 'cafe',         name: '오션테라스 대형 감성카페' },
    { id: 'lm_hotel_east',    col: 9,   row: -7,  type: 'hotel',        name: '해운 비치 리조트 호텔' },
    { id: 'lm_cafe_east',     col: 16,  row: -7,  type: 'cafe',         name: '파도소리 오션뷰 카페' },
    // Mid Coastal-Town Landmarks (Seafood Market, Police Substation, Village Shops!)
    { id: 'lm_market_main',   col: -9,  row: -1,  type: 'fish_market',  name: '중앙 활어 수산물시장' },
    { id: 'lm_market_east',   col: -3,  row: 2,   type: 'fish_market',  name: '포구 새벽 어시장' },
    { id: 'lm_police_coast',  col: 7,   row: -1,  type: 'police',       name: '해안 접경 파출소' },
    { id: 'lm_police_south',  col: 13,  row: 6,   type: 'police',       name: '남동 어촌 치안센터' },
    { id: 'lm_cafe_hill',     col: -17, row: 1,   type: 'cafe',         name: '노을언덕 감성 베이커리' },
    // Lower Small Alleys & Rustic Village Shops!
    { id: 'lm_shop_tackle',   col: -11, row: 7,   type: 'village_shop', name: '바다낚시·어구 상회' },
    { id: 'lm_shop_alley',    col: 0,   row: 8,   type: 'village_shop', name: '골목길 할머니 구멍가게' },
    { id: 'lm_shop_sashimi',  col: 6,   row: 9,   type: 'village_shop', name: '시골 횟집·건어물 상가' },
    { id: 'lm_gas_coast',     col: -18, row: 8,   type: 'gas',          name: '해안국도 어촌 주유소' }
  ];

  const LANDMARK_BY_CELL = new Map();
  const LANDMARKS = LANDMARK_DEFS.map(def => {
    const role = LANDMARK_ROLES[def.type];
    const u = def.col * CELL_U, v = def.row * CELL_V;
    const halfU = def.type === 'hotel' ? 355 : def.type === 'coast_guard' ? 350 : def.type === 'pocha' ? 340 : def.type === 'cafe' ? 350 : def.type === 'fish_market' ? 360 : def.type === 'harbor' ? 340 : 285;
    const halfV = def.type === 'hotel' ? 255 : def.type === 'coast_guard' ? 245 : def.type === 'pocha' ? 225 : def.type === 'cafe' ? 255 : def.type === 'fish_market' ? 255 : 225;
    const height = def.type === 'hotel' ? 222 : def.type === 'coast_guard' ? 136 : def.type === 'pocha' ? 116 : def.type === 'cafe' ? 148 : def.type === 'harbor' ? 168 : def.type === 'police' ? 142 : 124;
    const padU = u, padV = v + halfV + 108;
    const lm = {
      ...def, role, u, v, halfU, halfV, height,
      ...world(u, v), padU, padV, padR: 140, pad: world(padU, padV)
    };
    LANDMARK_BY_CELL.set(`${def.col},${def.row}`, lm);
    return lm;
  });
  // Add the Colossal Stranded Shipwreck & Busan Rock Festival Concert Stage landmarks!
  LANDMARKS.push({
    ...SHIPWRECK,
    role: LANDMARK_ROLES.shipwreck,
    height: 118
  });
  LANDMARKS.push({
    ...ROCK_STAGE,
    role: LANDMARK_ROLES.rock_stage,
    height: 230
  });

  function nearestLandmarkAt(x, y) {
    for (const lm of LANDMARKS) {
      if (Math.hypot(x - lm.pad.x, y - lm.pad.y) <= lm.padR) return lm;
    }
    return null;
  }

  // =========================================================================
  // 4. PROCEDURAL COASTAL VILLAGE BLOCKS (Rustic Cottages, Shops, Narrow Alleys!)
  // =========================================================================
  const blockCache = new Map();
  const SHOP_SIGNS = ['활어횟집', '바다낚시', '건어물', '구멍가게', '어구상회', '해변민박', '철물점', '분식집', '감성카페', '수산도매', '로스터리', '선박수리'];

  function onExitCorridor(u, v, margin = 420) {
    for (const ex of ALL_EXITS) {
      if (ex.dir === 'south' && Math.abs(u - ex.u) < ex.half + margin && v > ex.v - 1400) return true;
      if (ex.dir === 'east'  && Math.abs(v - ex.v) < ex.half + margin && u > ex.u - 1400) return true;
    }
    return false;
  }

  function blockData(col, row) {
    const key = `${col},${row}`;
    if (blockCache.has(key)) return blockCache.get(key);
    const cu = col * CELL_U, cv = row * CELL_V;
    const out = { col, row, cu, cv, buildings: [], lamps: [], fires: [] };

    if (!insidePerimeter(cu, cv, 380) || onExitCorridor(cu, cv, 340)) {
      blockCache.set(key, out);
      return out;
    }
    // Keep Top-Left spawn plaza & coastal promenade highway clear!
    if (SPAWN_BY_CELL.has(key) || SHIPWRECK.cells.has(key)) {
      blockCache.set(key, out);
      return out;
    }
    if (cv < shoreV(cu) + 2750) {
      // Expansive Open Golden Sandy Beach & Pier strip — only harbor/shipwreck landmarks sit up here!
      const lm = LANDMARK_BY_CELL.get(key);
      if (lm) {
        out.buildings.push({
          id: lm.id, kind: 'landmark', lm, u: lm.u, v: lm.v,
          halfU: Math.round(lm.halfU * 0.85), halfV: Math.round(lm.halfV * 0.85), height: lm.height, ...world(lm.u, lm.v)
        });
        out.lamps.push({ ...world(lm.padU, lm.padV), r: 280, color: lm.role.neon });
      }
      blockCache.set(key, out);
      return out;
    }

    const lm = LANDMARK_BY_CELL.get(key);
    if (lm) {
      out.buildings.push({
        id: lm.id, kind: 'landmark', lm, u: lm.u, v: lm.v,
        halfU: Math.round(lm.halfU * 0.86), halfV: Math.round(lm.halfV * 0.86), height: lm.height, ...world(lm.u, lm.v)
      });
      out.lamps.push({ ...world(lm.padU, lm.padV), r: 270, color: lm.role.neon });
      blockCache.set(key, out);
      return out;
    }

    const dInfo = districtInfo(cu, cv);
    const roadU = isMainAvenueCol(col) ? 185 : (dInfo.id === 'coast_alley' ? 115 : 135);
    const roadV = isMainAvenueRow(row) ? 185 : (dInfo.id === 'coast_alley' ? 115 : 135);
    const availU = CELL_U * 0.5 - roadU;
    const availV = CELL_V * 0.5 - roadV;
    if (availU < 110 || availV < 100) { blockCache.set(key, out); return out; }

    const r0 = hash2(col * 17.3 + 5, row * 31.7 - 9);
    // More breezy open sandy palm plazas / fishing drying yards (26% open lots keeps coastal town airy & distinct!)
    if (r0 < 0.26) {
      const fp = world(cu, cv);
      out.fires.push({ x: fp.x, y: fp.y, kind: r0 < 0.13 ? 'barrel' : 'brazier', seed: r0, r: 220 });
      blockCache.set(key, out);
      return out;
    }

    const addBld = (idx, bu, bv, hu, hv, style) => {
      const r1 = hash2(col * 43.1 + idx * 19.7, row * 29.3 - idx * 13.1);
      const r2 = hash2(col * 61.9 - idx * 11.3, row * 53.7 + idx * 23.9);
      const sign = style.hasSign ? SHOP_SIGNS[Math.floor(r2 * SHOP_SIGNS.length)] : null;
      const b = {
        id: `cb_${col}_${row}_${idx}`,
        kind: style.kind,
        u: bu, v: bv, halfU: Math.max(46, Math.round(hu)), halfV: Math.max(42, Math.round(hv)),
        height: Math.round(style.hMin + r1 * (style.hMax - style.hMin)),
        roof: style.roofs[Math.floor(r1 * style.roofs.length)],
        wall: style.walls[Math.floor(r2 * style.walls.length)],
        trim: style.trim,
        awning: style.awnings ? style.awnings[Math.floor(r2 * style.awnings.length)] : null,
        sign,
        pitched: !!style.pitched,
        ...world(bu, bv)
      };
      out.buildings.push(b);
      if (idx === 0 && r1 > 0.35) {
        out.lamps.push({ ...world(bu, bv + hv + 38), r: 190, color: style.lampCol || '#ffd996' });
      }
    };

    if (dInfo.id === 'coast_alley') {
      // '작은 골목길': human-scale coastal cottages & seaside shops with breezy sandy yards!
      const alleyW = 128;
      const subU = Math.max(70, (availU - alleyW * 0.5) * 0.44);
      const subV = Math.max(62, (availV - alleyW * 0.5) * 0.44);
      const style = {
        kind: 'cottage', hMin: 68, hMax: 98, pitched: true, hasSign: true,
        roofs: ['#5e453b', '#3e5266', '#4d5c4e', '#70493e', '#525761'],
        walls: ['#6e655a', '#5b564e', '#786d60', '#545b63'],
        trim: '#c9b490', awnings: ['#c75a48', '#4580a6', '#568c64', '#c99642'], lampCol: '#ffd088'
      };
      let idx = 0;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        if (hash2(col * 11 + sx * 3, row * 19 + sy * 5) < 0.30) continue;
        addBld(idx++, cu + sx * (subU + alleyW * 0.5), cv + sy * (subV + alleyW * 0.5), subU, subV, style);
      }
    } else if (dInfo.id === 'coast_market') {
      // '수산물시장': human-scale blue-canopy seaside seafood stalls with open sandy walkways
      const style = {
        kind: 'market_stall', hMin: 78, hMax: 112, pitched: false, hasSign: true,
        roofs: ['#295573', '#2e6378', '#395a6e'],
        walls: ['#485866', '#3d4f5e', '#50606b'],
        trim: '#62d4ff', awnings: ['#2c8ec4', '#38a6b8', '#d96b43'], lampCol: '#88e6ff'
      };
      const subU = Math.max(82, (availU - 68) * 0.44);
      addBld(0, cu - subU - 36, cv, subU, availV * 0.58, style);
      addBld(1, cu + subU + 36, cv, subU, availV * 0.58, style);
    } else if (dInfo.id === 'coast_cafe') {
      // '대형 감성카페 거리': spacious boutique coastal cafes & wooden deck terraces!
      const style = {
        kind: 'cafe_shop', hMin: 88, hMax: 126, pitched: false, hasSign: true,
        roofs: ['#695446', '#594c44', '#7a6352'],
        walls: ['#786a5e', '#61564e', '#85776b'],
        trim: '#ffd9a0', awnings: ['#d49a5c', '#547a66', '#b86852'], lampCol: '#ffe0a3'
      };
      addBld(0, cu, cv, availU * 0.64, availV * 0.58, style);
    } else if (dInfo.id === 'coast_harbor') {
      // '항구': tall harbor boat repair sheds & stacked shipping containers
      const style = {
        kind: 'harbor_shed', hMin: 84, hMax: 124, pitched: false, hasSign: false,
        roofs: ['#2d5673', '#7a3f34', '#355c4e', '#5c543e'],
        walls: ['#234259', '#572c24', '#27453a', '#423c2c'],
        trim: '#8ac8d9', awnings: null, lampCol: '#9cf0d8'
      };
      const subV = Math.max(72, (availV - 64) * 0.44);
      addBld(0, cu, cv - subV - 30, availU * 0.66, subV, style);
      addBld(1, cu, cv + subV + 30, availU * 0.66, subV, style);
    } else {
      // '시골감성 자잘한 집들과 상가들': human-scale cozy coastal bungalows with generous palm yards!
      const style = {
        kind: 'village_house', hMin: 64, hMax: 94, pitched: true, hasSign: r0 > 0.45,
        roofs: ['#75463a', '#3d586e', '#546152', '#6b5748', '#4a5566'],
        walls: ['#7a7165', '#686157', '#82786c', '#5c6066'],
        trim: '#d6c19a', awnings: ['#c4624c', '#4c7ea3', '#5c8c62', '#c99748'], lampCol: '#ffda94'
      };
      const gap = 112;
      const subU = Math.max(74, (availU - gap * 0.5) * 0.44);
      const subV = Math.max(66, (availV - gap * 0.5) * 0.44);
      addBld(0, cu - subU - gap * 0.25, cv - subV * 0.62, subU, subV * 0.84, style);
      if (r0 > 0.42) addBld(1, cu + subU + gap * 0.25, cv - subV * 0.48, subU, subV * 0.84, style);
      if (r0 > 0.66) addBld(2, cu + (r0 > 0.82 ? 45 : -45), cv + subV * 0.82, subU * 0.98, subV * 0.76, style);
    }

    if (blockCache.size > 380) blockCache.delete(blockCache.keys().next().value);
    blockCache.set(key, out);
    return out;
  }

  function nearbyCollidersUV(minU, maxU, minV, maxV) {
    const out = [];
    const c0 = Math.floor((minU - 350) / CELL_U), c1 = Math.ceil((maxU + 350) / CELL_U);
    const r0 = Math.floor((minV - 350) / CELL_V), r1 = Math.ceil((maxV + 350) / CELL_V);
    for (let col = c0; col <= c1; col++) {
      for (let row = r0; row <= r1; row++) {
        const blk = blockData(col, row);
        for (let i = 0; i < blk.buildings.length; i++) out.push(blk.buildings[i]);
      }
    }
    if (maxU >= SHIPWRECK.u - 900 && minU <= SHIPWRECK.u + 900 && maxV >= SHIPWRECK.v - 450 && minV <= SHIPWRECK.v + 450) {
      for (const w of SHIPWRECK.walls) out.push(w);
    }
    if (maxU >= ROCK_STAGE.u - 720 && minU <= ROCK_STAGE.u + 720 && maxV >= ROCK_STAGE.v - 380 && minV <= ROCK_STAGE.v + 380) {
      for (const w of ROCK_STAGE.walls) out.push(w);
    }
    return out;
  }

  // =========================================================================
  // 5. COLLISION, LINE-OF-SIGHT, PATHFINDING & SPAWNING (Identical API to city-map.js!)
  // =========================================================================
  function sweptAxis(value, next, cross, items, axis, r) {
    const other = axis === 'u' ? 'v' : 'u';
    const half = axis === 'u' ? 'halfU' : 'halfV';
    const crossHalf = axis === 'u' ? 'halfV' : 'halfU';
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (Math.abs(cross - item[other]) >= item[crossHalf] + r) continue;
      const near = item[axis] - item[half] - r - EPS;
      const far = item[axis] + item[half] + r + EPS;
      if (value <= near + EPS * 0.5 && next > near) next = near;
      if (value >= far - EPS * 0.5 && next < far) next = far;
    }
    return next;
  }

  function move(actor, x, y, r, solids = []) {
    const from = local(actor.x, actor.y), to = local(x, y);
    const allowExit = !!actor.weapon;
    const cl = clampToCoast(to.u, to.v, r, allowExit);
    const items = nearbyCollidersUV(Math.min(from.u, cl.u) - r, Math.max(from.u, cl.u) + r, Math.min(from.v, cl.v) - r, Math.max(from.v, cl.v) + r);
    if (solids.length) items.push(...solids);
    const u = sweptAxis(from.u, cl.u, from.v, items, 'u', r);
    const v = sweptAxis(from.v, cl.v, u, items, 'v', r);
    Object.assign(actor, world(u, v));
    return cl.clamped || Math.abs(u - to.u) > EPS || Math.abs(v - to.v) > EPS;
  }

  function openPoint(x, y, r, solids = []) {
    const p = local(x, y);
    const cl = clampToCoast(p.u, p.v, r + 8, false);
    let u = cl.u, v = cl.v;
    const items = nearbyCollidersUV(u - r - 200, u + r + 200, v - r - 200, v + r + 200);
    if (solids.length) items.push(...solids);
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const du = u - item.u, dv = v - item.v;
        const ox = item.halfU + r + 4 - Math.abs(du);
        const oy = item.halfV + r + 4 - Math.abs(dv);
        if (ox <= 0 || oy <= 0) continue;
        if (ox < oy) u = item.u + (du >= 0 ? 1 : -1) * (item.halfU + r + 6);
        else v = item.v + (dv >= 0 ? 1 : -1) * (item.halfV + r + 6);
        const c2 = clampToCoast(u, v, r + 4, false);
        u = c2.u; v = c2.v; moved = true;
      }
      if (!moved) break;
    }
    return world(u, v);
  }

  function insideItems(u, v, pad, items) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (Math.abs(u - it.u) < it.halfU + pad && Math.abs(v - it.v) < it.halfV + pad) return it;
    }
    return null;
  }

  function rayClip(x0, y0, x1, y1, pad = 2) {
    const a = local(x0, y0), b = local(x1, y1);
    const du = b.u - a.u, dv = b.v - a.v;
    const boxes = nearbyCollidersUV(Math.min(a.u, b.u) - pad, Math.max(a.u, b.u) + pad, Math.min(a.v, b.v) - pad, Math.max(a.v, b.v) + pad);
    let bestT = 2, hitBox = null;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      const minU = box.u - box.halfU - pad, maxU = box.u + box.halfU + pad;
      const minV = box.v - box.halfV - pad, maxV = box.v + box.halfV + pad;
      let tmin = 0, tmax = 1;
      if (Math.abs(du) < 1e-7) { if (a.u < minU || a.u > maxU) continue; }
      else {
        let t1 = (minU - a.u) / du, t2 = (maxU - a.u) / du;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (Math.abs(dv) < 1e-7) { if (a.v < minV || a.v > maxV) continue; }
      else {
        let t1 = (minV - a.v) / dv, t2 = (maxV - a.v) / dv;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (tmin >= 0 && tmin < bestT) { bestT = tmin; hitBox = box; }
    }
    if (!hitBox) return { hit: false, t: 1, x: x1, y: y1 };
    const p = world(a.u + du * bestT, a.v + dv * bestT);
    return { hit: true, t: bestT, x: p.x, y: p.y, building: hitBox };
  }

  function clearLine(x0, y0, x1, y1, pad = 2) { return !rayClip(x0, y0, x1, y1, pad).hit; }

  function direction(actor, target, r, solids = []) {
    const from = local(actor.x, actor.y), to = local(target.x, target.y);
    const du = to.u - from.u, dv = to.v - from.v;
    const distUV = Math.hypot(du, dv);
    if (distUV < 2) return Math.atan2(target.y - actor.y, target.x - actor.x);
    const reach = Math.min(distUV, 460);
    const endU = from.u + du / distUV * reach, endV = from.v + dv / distUV * reach;
    const items = nearbyCollidersUV(Math.min(from.u, endU) - r, Math.max(from.u, endU) + r, Math.min(from.v, endV) - r, Math.max(from.v, endV) + r);
    if (solids.length) items.push(...solids);
    const pad = r + 10;
    let firstT = 2, blocker = null;
    for (let i = 0; i < items.length; i++) {
      const box = items[i];
      const minU = box.u - box.halfU - pad, maxU = box.u + box.halfU + pad;
      const minV = box.v - box.halfV - pad, maxV = box.v + box.halfV + pad;
      let tmin = 0, tmax = 1;
      if (Math.abs(du) < 1e-7) { if (from.u < minU || from.u > maxU) continue; }
      else {
        let t1 = (minU - from.u) / du, t2 = (maxU - from.u) / du;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (Math.abs(dv) < 1e-7) { if (from.v < minV || from.v > maxV) continue; }
      else {
        let t1 = (minV - from.v) / dv, t2 = (maxV - from.v) / dv;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (tmin >= 0 && tmin < firstT && tmin * distUV < 440) { firstT = tmin; blocker = box; }
    }
    if (!blocker) return Math.atan2(target.y - actor.y, target.x - actor.x);
    const cu = blocker.halfU + r + 24, cv = blocker.halfV + r + 24;
    const corners = [
      clampToCoast(blocker.u - cu, blocker.v - cv, r, false),
      clampToCoast(blocker.u + cu, blocker.v - cv, r, false),
      clampToCoast(blocker.u - cu, blocker.v + cv, r, false),
      clampToCoast(blocker.u + cu, blocker.v + cv, r, false)
    ];
    let best = null, bestScore = Infinity;
    for (const c of corners) {
      if (insideItems(c.u, c.v, r + 2, items)) continue;
      const score = Math.hypot(c.u - from.u, c.v - from.v) + Math.hypot(to.u - c.u, to.v - c.v);
      if (score < bestScore) { bestScore = score; best = c; }
    }
    if (!best) return Math.atan2(target.y - actor.y, target.x - actor.x);
    const wp = world(best.u, best.v);
    return Math.atan2(wp.y - actor.y, wp.x - actor.x);
  }

  function isOnScreen(pt, camera, width, height, pad = 115) {
    if (globalThis.IronHD2D?.isActive?.()) return globalThis.IronHD2D.isScreenVisible(pt.x, pt.y, pad, 0);
    return IronQuarter.visible(pt.x, pt.y, camera, width, height, pad);
  }

  function entry(camera, width, height, angle, margin, r, player) {
    const origin = player || camera;
    const baseRadius = Math.max(760, IronQuarter.entryRadius(angle, width, height, margin));
    const MIN_INLAND = 380; // Strictly south of ocean, wet surf, and sea breakwaters!
    const radMults = [1.15, 1.55, 1.98, 2.45, 2.95];
    const angleOffsets = [0, 0.38, -0.38, 0.78, -0.78, 1.22, -1.22, 1.68, -1.68, 2.18, -2.18, Math.PI];

    for (const mult of radMults) {
      const rad = baseRadius * mult;
      for (const off of angleOffsets) {
        const a = angle + off;
        const wx = origin.x + Math.cos(a) * rad, wy = origin.y + Math.sin(a) * rad;
        const p = local(wx, wy);
        // Reject any ocean / surf / out-of-bounds candidate BEFORE clamping so enemies NEVER emerge from sea or snap onto screen!
        if (p.v < shoreV(p.u) + MIN_INLAND) continue;
        if (p.u < leftEdge(p.v) + r + 32 || p.u > rightEdge(p.v) - r - 32 || p.v > bottomEdge(p.u) - r - 32) continue;
        const localItems = nearbyCollidersUV(p.u - r - 48, p.u + r + 48, p.v - r - 48, p.v + r + 48);
        if (insideItems(p.u, p.v, r + 10, localItems)) continue;
        const cand = world(p.u, p.v);
        if (isOnScreen(cand, camera, width, height, 115)) continue;
        return cand;
      }
    }

    // Guaranteed off-screen inland UV sweep (walks south / east / west away from sea & viewport!)
    const po = local(origin.x, origin.y);
    const uvDirs = [
      [0, 1], [0.707, 0.707], [-0.707, 0.707], [1, 0], [-1, 0],
      [0.92, 0.38], [-0.92, 0.38], [0.38, 0.92], [-0.38, 0.92],
      [0.86, -0.5], [-0.86, -0.5], [0.5, -0.86], [-0.5, -0.86]
    ];
    for (const distUV of [1450, 1950, 2550, 3100]) {
      for (const [du, dv] of uvDirs) {
        const u = Math.max(leftEdge(po.v + dv * distUV) + r + 40, Math.min(rightEdge(po.v + dv * distUV) - r - 40, po.u + du * distUV));
        const minV = shoreV(u) + MIN_INLAND;
        const maxV = bottomEdge(u) - r - 40;
        const v = Math.max(minV, Math.min(maxV, po.v + dv * distUV));
        if (v < minV) continue;
        const cand = openPoint(world(u, v).x, world(u, v).y, r);
        const cp = local(cand.x, cand.y);
        if (cp.v < shoreV(cp.u) + 320) continue;
        if (!isOnScreen(cand, camera, width, height, 65)) return cand;
      }
    }
    const safeU = Math.max(leftEdge(po.v + 1600) + 120, Math.min(rightEdge(po.v + 1600) - 120, po.u));
    const safeV = Math.min(bottomEdge(safeU) - 120, Math.max(shoreV(safeU) + MIN_INLAND + 450, po.v + 1600));
    return openPoint(world(safeU, safeV).x, world(safeU, safeV).y, r);
  }

  // Pick 3~4 random usable exits out of 6, biased far from Top-Left spawn!
  function createRunExits(spawnPoint = COAST_SPAWN, rand = Math.random) {
    const sp = spawnPoint || COAST_SPAWN;
    const activeCount = 3 + Math.floor(rand() * 2); // 3 ~ 4 random usable exits out of 6!
    const scored = ALL_EXITS.map(ex => ({
      ex, dist: Math.hypot(ex.u - sp.u, ex.v - sp.v)
    })).sort((a, b) => b.dist - a.dist);
    const maxDist = Math.max(1, scored[0].dist);

    // Exclude the single closest exit to spawn so routes encourage crossing the coastal town!
    const pool = scored.slice(0, Math.max(activeCount, scored.length - 1));
    const chosenIds = new Set();
    const candidates = pool.slice();
    while (chosenIds.size < activeCount && candidates.length) {
      let totalW = 0;
      for (const item of candidates) totalW += Math.pow(item.dist / maxDist, 2.8) + 0.04;
      let pickW = rand() * totalW;
      let pickIdx = candidates.length - 1;
      for (let i = 0; i < candidates.length; i++) {
        pickW -= Math.pow(candidates[i].dist / maxDist, 2.8) + 0.04;
        if (pickW <= 0) { pickIdx = i; break; }
      }
      chosenIds.add(candidates[pickIdx].ex.id);
      candidates.splice(pickIdx, 1);
    }

    const activeOrder = Array.from(chosenIds);
    for (let i = activeOrder.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = activeOrder[i]; activeOrder[i] = activeOrder[j]; activeOrder[j] = tmp;
    }
    // 1 Flesh Wall + 1 Lever + 1~2 Open exits among the 3~4 active exits!
    const kindById = new Map();
    activeOrder.forEach((id, idx) => {
      if (idx === 0) kindById.set(id, 'wall');
      else if (idx === 1) kindById.set(id, 'lever');
      else kindById.set(id, 'open');
    });

    runExits = ALL_EXITS.map(base => {
      const active = chosenIds.has(base.id);
      const kind = active ? (kindById.get(base.id) || 'open') : 'closed';
      let lever = null;
      if (kind === 'lever') {
        const rawW = world(base.u + base.lvDu, base.v + base.lvDv);
        const pt = openPoint(rawW.x, rawW.y, 44);
        const luv = local(pt.x, pt.y);
        lever = {
          id: `lv_${base.id}`, exitId: base.id, exitName: base.name, exitShort: base.short,
          u: luv.u, v: luv.v, x: pt.x, y: pt.y, pulled: false
        };
      }
      const wallAnchor = kind === 'wall' ? world(base.u + base.inU * 145, base.v + base.inV * 145) : null;
      return {
        ...base, active, kind,
        unlocked: kind === 'open',
        wallCleared: kind !== 'wall',
        wallSpawned: false,
        lever, wallAnchor
      };
    });
    return runExits;
  }

  function nearestLeverAt(x, y, maxDist = 185) {
    let best = null, bestD = maxDist;
    for (const ex of runExits) {
      if (!ex.active || ex.kind !== 'lever' || !ex.lever || ex.lever.pulled) continue;
      const d = Math.hypot(x - ex.lever.x, y - ex.lever.y);
      if (d < bestD) { bestD = d; best = { exit: ex, lever: ex.lever, dist: d }; }
    }
    return best;
  }

  // =========================================================================
  // 6. WORLD GROUND, OCEAN SHORELINE, SHIPWRECK & RUSTIC COASTAL STRUCTURES
  // =========================================================================
  function drawGround(scene) {
    const { u, v } = local(scene.camera.x, scene.camera.y);
    const padU = scene._hd2d ? 1850 : (scene.width * 0.9 + 520);
    const padV = scene._hd2d ? 2450 : (scene.height * 0.9 + 520);
    const u0 = u - padU, u1 = u + padU, v0 = v - padV, v1 = v + (scene._hd2d ? 1200 : padV);
    const time = scene.vehicleState?.time || scene.idleTime || 0;
    const oct = globalThis.IronOctopath;

    if (!scene._hd2d) scene.floor(c => {
      c.transform(S, -S, S, S, 0, 0);
      c.imageSmoothingEnabled = false;
      const fillTile = (kind, fallback) => oct ? oct.groundPattern(c, kind, time) : fallback;

      // 1) Inland Coastal Town Base — Sun-Warmed Coastal Dune Grass!
      c.fillStyle = fillTile('coast_grass', '#4e6b44');
      c.fillRect(u0, v0, u1 - u0, v1 - v0);

      // 2) Upper Ocean Water (3-frame animated pixel waves!) + Wide Golden Beach + Wooden Harbor Pier!
      if (v0 < -4600) {
        const step = 280;
        const su0 = Math.floor(u0 / step) * step - step;
        const su1 = Math.ceil(u1 / step) * step + step;

        // Deep Prussian-teal animated pixel ocean STRICTLY NORTH of shoreV(u) (never bleeds inland!)
        c.beginPath();
        c.moveTo(su0, v0);
        c.lineTo(su1, v0);
        for (let ux = su1; ux >= su0; ux -= step) c.lineTo(ux, shoreV(ux) + 90);
        c.closePath();
        c.fillStyle = fillTile('ocean', '#17364a');
        c.fill();

        // Wide Sunlit Golden Sandy Beach along the coast (2.3x wider!)
        c.beginPath();
        for (let ux = su0; ux <= su1; ux += step) {
          const sv = shoreV(ux) + 35;
          if (ux === su0) c.moveTo(ux, sv); else c.lineTo(ux, sv);
        }
        for (let ux = su1; ux >= su0; ux -= step) c.lineTo(ux, shoreV(ux) + 3080);
        c.closePath();
        c.fillStyle = fillTile('sand', '#a69168');
        c.fill();

        // Wet tide-washed pixel sand strip right along the water's edge
        c.beginPath();
        for (let ux = su0; ux <= su1; ux += step) {
          const sv = shoreV(ux) - 65;
          if (ux === su0) c.moveTo(ux, sv); else c.lineTo(ux, sv);
        }
        for (let ux = su1; ux >= su0; ux -= step) c.lineTo(ux, shoreV(ux) + 185);
        c.closePath();
        c.fillStyle = fillTile('wet_sand', '#524a3b');
        c.fill();

        // Stepped crisp pixel seafoam & ocean wave crests lapping onto the beach!
        for (let wIdx = 0; wIdx < 4; wIdx++) {
          const waveShift = Math.round(Math.sin(time * 1.5 + wIdx * 1.7) * 24 / 8) * 8;
          c.fillStyle = wIdx === 0 ? 'rgba(218, 248, 252, 0.72)' : 'rgba(132, 212, 232, 0.44)';
          for (let ux = su0; ux <= su1; ux += 96) {
            const wy = Math.round((shoreV(ux) - 64 - wIdx * 230 + waveShift + Math.sin(ux * 0.004 + time + wIdx) * 20) / 8) * 8;
            c.fillRect(ux, wy, 64, wIdx === 0 ? 12 : 8);
            if (wIdx === 0) {
              c.fillStyle = 'rgba(138, 214, 232, 0.48)';
              c.fillRect(ux + 16, wy + 12, 40, 8);
              c.fillStyle = 'rgba(218, 248, 252, 0.72)';
            }
          }
        }

        // Sun-Bleached Sand-Dusted Coastal Boulevard running along the wide palm beach!
        c.beginPath();
        for (let ux = su0; ux <= su1; ux += step) {
          const sv = shoreV(ux) + 2050;
          if (ux === su0) c.moveTo(ux, sv); else c.lineTo(ux, sv);
        }
        for (let ux = su1; ux >= su0; ux -= step) c.lineTo(ux, shoreV(ux) + 2450);
        c.closePath();
        c.fillStyle = fillTile('road_coast', '#665d4d');
        c.fill();
        // Warm sandstone boardwalk curb along the ocean side of the coastal road
        c.strokeStyle = '#c9b48d'; c.lineWidth = 10;
        c.beginPath();
        for (let ux = su0; ux <= su1; ux += step) {
          const sv = shoreV(ux) + 2050;
          if (ux === su0) c.moveTo(ux, sv); else c.lineTo(ux, sv);
        }
        c.stroke();

        // Harbor Timber & Stone Pier deck (u ∈ [-9400, -4800], v ∈ [-12400, -8600])
        if (u1 >= -9600 && u0 <= -4600) {
          c.fillStyle = fillTile('wood_pier', '#5c432d');
          c.fillRect(-9400, -12400, 4600, 3900);
          c.strokeStyle = '#332317'; c.lineWidth = 14;
          c.strokeRect(-9400, -12400, 4600, 3900);
          c.strokeStyle = '#d9b562'; c.lineWidth = 5;
          c.strokeRect(-9370, -12370, 4540, 3840);
          // Wooden timber piling posts & crane tracks along the pier edge
          c.fillStyle = '#3a2718';
          for (let px = -9340; px <= -4860; px += 240) {
            c.fillRect(px - 14, -12412, 28, 28);
            c.fillStyle = '#8c694a'; c.fillRect(px - 10, -12408, 20, 10);
            c.fillStyle = '#3a2718';
          }
          c.strokeStyle = 'rgba(245, 200, 88, 0.55)'; c.lineWidth = 4;
          c.beginPath(); c.moveTo(-9300, -11900); c.lineTo(-4900, -11900); c.stroke();
        }
      }

      // 3) Coastal Town Sand-Dusted Road Grid (distinctly brighter & warmer than City's dark asphalt!)
      const c0 = Math.floor((u0 - CELL_U) / CELL_U), c1 = Math.ceil((u1 + CELL_U) / CELL_U);
      const r0 = Math.floor((v0 - CELL_V) / CELL_V), r1 = Math.ceil((v1 + CELL_V) / CELL_V);
      for (let col = c0; col <= c1; col++) {
        const roadX = col * CELL_U - CELL_U * 0.5;
        const main = isMainAvenueCol(col);
        const w = main ? 185 : 128;
        const yTop = Math.max(v0, shoreV(roadX) + 2150);
        const hLen = Math.max(0, v1 - yTop);
        // Sun-bleached sand border
        c.fillStyle = fillTile('sand', '#a69168');
        c.fillRect(roadX - w - 18, yTop, (w + 18) * 2, hLen);
        // Warm sun-bleached coastal road surface
        c.fillStyle = fillTile('road_coast', '#665d4d');
        c.fillRect(roadX - w, yTop, w * 2, hLen);
        if (main) {
          c.fillStyle = '#e8c46a';
          for (let y = Math.floor(yTop / 96) * 96; y < v1; y += 96) c.fillRect(roadX - 4, y, 8, 48);
        }
      }
      for (let row = r0; row <= r1; row++) {
        const roadY = row * CELL_V - CELL_V * 0.5;
        if (roadY < -7100) continue;
        const main = isMainAvenueRow(row);
        const w = main ? 185 : 128;
        c.fillStyle = fillTile('sand', '#a69168');
        c.fillRect(u0, roadY - w - 18, u1 - u0, (w + 18) * 2);
        c.fillStyle = fillTile('road_coast', '#665d4d');
        c.fillRect(u0, roadY - w, u1 - u0, w * 2);
        if (main) {
          c.fillStyle = '#e8c46a';
          for (let x = Math.floor(u0 / 96) * 96; x < u1; x += 96) c.fillRect(x, roadY - 4, 48, 8);
        }
      }

      // 4) Landmark Raid Pads & Stranded Shipwreck Sandbar Glow
      for (const lm of LANDMARKS) {
        if (lm.padU < u0 - 300 || lm.padU > u1 + 300 || lm.padV < v0 - 300 || lm.padV > v1 + 300) continue;
        const done = scene.vehicleState?.extraction?.raided?.has(lm.id);
        c.save();
        c.fillStyle = done ? 'rgba(90, 102, 118, 0.16)' : (lm.role.color + '28');
        c.beginPath(); c.arc(lm.padU, lm.padV, lm.padR, 0, TAU); c.fill();
        c.strokeStyle = done ? '#667486' : lm.role.color;
        c.lineWidth = 3.2; c.setLineDash([12, 8]);
        c.beginPath(); c.arc(lm.padU, lm.padV, lm.padR, 0, TAU); c.stroke();
        c.setLineDash([]);
        c.restore();
      }

      // 5) Coastal Perimeter Fence / Seawall & 6 Exits (Open Green / Lever Amber / Flesh Wall Crimson / Closed Gray)
      for (const ex of runExits) {
        if (ex.u < u0 - 700 || ex.u > u1 + 700 || ex.v < v0 - 700 || ex.v > v1 + 700) continue;
        const passable = isExitPassable(ex);
        const col = !ex.active ? '#6d7785' : passable ? '#52ffa8' : ex.kind === 'lever' ? '#ffbe42' : '#ff4268';
        c.save();
        c.fillStyle = col + '2e';
        if (ex.dir === 'south') c.fillRect(ex.u - ex.half, ex.v - 320, ex.half * 2, 480);
        else c.fillRect(ex.u - 320, ex.v - ex.half, 480, ex.half * 2);
        c.strokeStyle = col; c.lineWidth = 4.5;
        if (ex.dir === 'south') c.strokeRect(ex.u - ex.half, ex.v - 320, ex.half * 2, 480);
        else c.strokeRect(ex.u - 320, ex.v - ex.half, 480, ex.half * 2);
        c.restore();
      }
    });

    // Populate visible 3D buildings, landmarks, shipwreck hull, pixel trees, boats & Korean KEPCO single-side utility poles!
    scene.utilityPoles = [];
    const addCoastPole = (pu, pv, broken, seed, lineId, axis, order) => {
      const pw = world(pu, pv);
      if (!IronQuarter.visible(pw.x, pw.y, scene.camera, scene.width, scene.height, 360)) return;
      scene.utilityPoles.push({ u: pu, v: pv, x: pw.x, y: pw.y, broken, h: broken ? 124 : 140, leanU: broken ? 20 : 0, leanV: broken ? 5 : 0, seed, lineId, axis, order });
      scene.dioramaProps.push({ kind: broken ? 'pole_broken' : 'pole_working', x: pw.x, y: pw.y, seed });
      if (broken) {
        const sparkOn = Math.sin(time * 16 + seed * 31) > 0.35;
        scene.cityLamps.push({ x: pw.x, y: pw.y, radius: sparkOn ? 180 : 100, color: '#6beeff' });
      } else {
        scene.cityLamps.push({ x: pw.x, y: pw.y, radius: 240, color: '#ffd480' });
      }
    };
    const c0 = Math.floor((u0 - CELL_U) / CELL_U) - 1, c1 = Math.ceil((u1 + CELL_U) / CELL_U) + 1;
    const r0 = Math.floor((v0 - CELL_V) / CELL_V) - 1, r1 = Math.ceil((v1 + CELL_V) / CELL_V) + 1;
    for (let col = c0; col <= c1; col++) {
      for (let row = r0; row <= r1; row++) {
        const blk = blockData(col, row);
        for (const b of blk.buildings) scene.cityStructures.push(b);
        for (const l of blk.lamps) {
          const lp = local(l.x, l.y);
          if (LANDMARKS.some(lm => Math.hypot(lp.u - lm.padU, lp.v - lm.padV) < lm.padR + 45)) continue;
          const lampObj = { ...l, radius: l.radius || l.r || 240 };
          scene.cityLamps.push(lampObj);
          if (IronQuarter.visible(lampObj.x, lampObj.y, scene.camera, scene.width, scene.height, 90)) {
            scene.dioramaProps.push({ kind: 'lamp', x: lampObj.x, y: lampObj.y, color: lampObj.color || '#ffd27a' });
          }
        }
        for (const f of blk.fires) scene.fireProps.push(f);

        // Towering Tropical Palm Trees & Breezy Coastal Props dotting coastal village yards!
        const bu = col * CELL_U, bv = row * CELL_V;
        if (bv > shoreV(bu) + 2750 && bv < bottomEdge(bu) - 450 && bu > leftEdge(bv) + 450 && bu < rightEdge(bv) - 450) {
          const tn = hash2(col * 7.3 + 2, row * 5.9 + 1);
          const pushProp = (kind, pu, pv, seed, extra = {}) => {
            if (blk.buildings.some(b => Math.abs(pu - b.u) < b.halfU + 40 && Math.abs(pv - b.v) < b.halfV + 40)) return;
            const pw = world(pu, pv);
            if (IronQuarter.visible(pw.x, pw.y, scene.camera, scene.width, scene.height, 140)) {
              scene.dioramaProps.push({ kind, x: pw.x, y: pw.y, seed, ...extra });
            }
          };
          const roadX = col * CELL_U - CELL_U * 0.5;
          const rw = isMainAvenueCol(col) ? 185 : 128;
          // Generous Palm Trees in almost every coastal block yard so Coastline feels unmistakably tropical/seaside!
          if (tn > 0.14) {
            const tu = bu + (tn > 0.56 ? 250 : -250), tv = bv + (hash2(row, col) > 0.5 ? 210 : -210);
            pushProp(tn > 0.25 ? 'palm' : 'tree', tu, tv, tn, { variant: 'pine' });
          }
          if (tn > 0.52) {
            pushProp('palm', bu - (tn > 0.72 ? 230 : -230), bv + (hash2(col, row * 2) > 0.5 ? -190 : 190), tn * 1.3);
          }
          if (blk.buildings.length === 0 && tn > 0.22) {
            // Open coastal sandy yard -> palm grove + Korean pocha tent & outdoor plastic dining tables!
            pushProp('palm', bu - 155, bv - 125, tn + 0.1);
            if (tn > 0.45) {
              pushProp('pocha_tent', bu - 45, bv - 25, tn);
              pushProp('pocha_table', bu + 65, bv + 45, tn);
              pushProp('pocha_table', bu - 20, bv + 75, tn + 0.2);
              const lw = world(bu - 45, bv - 25);
              scene.cityLamps.push({ x: lw.x, y: lw.y, radius: 220, color: '#ff8e48' });
            } else {
              pushProp('buoy_rack', bu + 115, bv + 95, tn);
              pushProp('pocha_table', bu - 60, bv + 85, tn);
            }
          }
          // Korean Storefront Sidewalk Props (live seafood tanks, outdoor plastic tables, illuminated Korean standing signs!)
          const pushFront = (kind, pu, pv, seed, extra = {}) => {
            if (blk.buildings.some(b => Math.abs(pu - b.u) < b.halfU + 12 && Math.abs(pv - b.v) < b.halfV + 12)) return;
            const pw = world(pu, pv);
            if (IronQuarter.visible(pw.x, pw.y, scene.camera, scene.width, scene.height, 150)) {
              scene.dioramaProps.push({ kind, x: pw.x, y: pw.y, seed, ...extra });
            }
          };
          for (let bi = 0; bi < blk.buildings.length; bi++) {
            const b = blk.buildings[bi];
            const bs = hash2(b.u * 0.019 + bi, b.v * 0.023);
            const frontV = b.v + b.halfV + 34;
            if (b.kind === 'market_stall' || b.lm?.type === 'fish_market') {
              pushFront('fish_tank_stall', b.u - b.halfU * 0.42, frontV, bs);
              pushFront('pocha_table', b.u + b.halfU * 0.35, frontV + 22, bs + 0.1);
              pushFront('kr_stand_sign', b.u + b.halfU * 0.78, frontV, bs + 0.2);
              const fw = world(b.u - b.halfU * 0.42, frontV);
              scene.cityLamps.push({ x: fw.x, y: fw.y, radius: 195, color: '#5ce6ff' });
            } else if (b.lm?.type === 'pocha') {
              for (const dx of [-210, -70, 70, 210]) {
                pushFront('pocha_tent', b.u + dx, b.v + b.halfV + 54, bs + dx * 0.01);
                pushFront('pocha_table', b.u + dx, b.v + b.halfV + 126, bs);
                const pw = world(b.u + dx, b.v + b.halfV + 54);
                scene.cityLamps.push({ x: pw.x, y: pw.y, radius: 240, color: '#ff823d' });
              }
              pushFront('kr_stand_sign', b.u - b.halfU - 24, b.v + b.halfV + 42, bs);
              pushFront('kr_stand_sign', b.u + b.halfU + 24, b.v + b.halfV + 42, bs + 0.3);
            } else if (b.lm?.type === 'coast_guard') {
              // Coastal Protection Center rescue boat, safety standee & warm coastal floodlights!
              pushFront('boat', b.u - b.halfU + 95, b.v + b.halfV + 58, 0.25);
              pushFront('kr_stand_sign', b.u + b.halfU - 40, b.v + b.halfV + 44, 0.6);
              pushFront('buoy_rack', b.u + b.halfU + 36, b.v + b.halfV - 20, 0.4);
              const cw = world(b.u, b.v + b.halfV + 50);
              scene.cityLamps.push({ x: cw.x, y: cw.y, radius: 340, color: '#62e8ff' });
            } else if (b.lm?.type === 'hotel') {
              pushFront('palm', b.u - b.halfU - 48, b.v + b.halfV - 20, 0.2);
              pushFront('palm', b.u + b.halfU + 48, b.v + b.halfV - 20, 0.7);
              pushFront('kr_stand_sign', b.u - b.halfU - 22, b.v + b.halfV + 48, 0.4);
              pushFront('pocha_table', b.u + b.halfU - 95, b.v + b.halfV + 56, 0.5);
              pushFront('pocha_table', b.u - b.halfU + 95, b.v + b.halfV + 56, 0.8);
              const hw = world(b.u, b.v + b.halfV + 55);
              scene.cityLamps.push({ x: hw.x, y: hw.y, radius: 340, color: '#ffda80' });
            } else if (b.kind === 'cafe_shop' || b.kind === 'cottage' || b.kind === 'village_house') {
              if (bs > 0.35) pushFront('pocha_table', b.u - b.halfU * 0.32, frontV + 16, bs);
              if (bs > 0.50) pushFront('kr_stand_sign', b.u + b.halfU * 0.48, frontV, bs + 0.2);
              if (bs < 0.32) {
                pushFront('fish_tank_stall', b.u + b.halfU * 0.28, frontV, bs);
                const fw = world(b.u + b.halfU * 0.28, frontV);
                scene.cityLamps.push({ x: fw.x, y: fw.y, radius: 170, color: '#5ce6ff' });
              }
            }
          }
          // Escape from Tarkov / Duckov roadside tactical clutter along coastal village road shoulders!
          const rn = hash2(col * 13.7 + 4, row * 9.1 + 7);
          const side = rn > 0.5 ? 1 : -1;
          const shoulderU = roadX + side * (rw - 24);
          if (rn < 0.34) {
            pushProp('jersey_barrier', shoulderU, bv - 120, rn);
            pushProp('cone', shoulderU - side * 26, bv - 70, rn);
          } else if (rn < 0.58) {
            pushProp('sandbag', shoulderU, bv + 80, rn);
            pushProp('oil_drum', shoulderU + side * 22, bv + 135, rn);
          } else if (rn < 0.78) {
            pushProp('roadblock', shoulderU, bv - 60, rn);
            pushProp('tire_stack', shoulderU + side * 18, bv - 115, rn);
          } else {
            pushProp('wood_pallet', shoulderU + side * 14, bv + 40, rn);
            pushProp('buoy_rack', shoulderU + side * 18, bv + 105, rn);
          }
        }
      }
    }
    // Korean KEPCO (한전) Single-Side Rural/Coastal Village Utility Pole Rows (50m span ~500u, strictly ONE curb per street!)
    const coastPoleClear = (pu, pv) =>
      !scene.cityStructures.some(b => Math.abs(pu - b.u) < (b.halfU || 90) + 12 && Math.abs(pv - b.v) < (b.halfV || 90) + 12) &&
      !LANDMARKS.some(lm => Math.hypot(pu - lm.padU, pv - lm.padV) < lm.padR + 45);
    for (let row = r0; row <= r1; row++) {
      const ry = row * CELL_V - CELL_V * 0.5;
      if (ry < -7000) continue;
      const rh = isMainAvenueRow(row) ? 185 : 128;
      const curbV = ry - rh - 14;
      for (let col = c0; col <= c1; col++) {
        for (const sub of [-250, 250]) {
          const pu = col * CELL_U + sub;
          if (curbV < shoreV(pu) + 2700 || curbV > bottomEdge(pu) - 350 || pu < leftEdge(curbV) + 350 || pu > rightEdge(curbV) - 350) continue;
          if (!coastPoleClear(pu, curbV)) continue;
          const pSeed = hash2(pu * 0.013 + 11, row * 29.3 + 5);
          addCoastPole(pu, curbV, pSeed < 0.24, pSeed, 'c_ew_' + row, 'ew', pu);
        }
      }
    }
    for (let col = c0; col <= c1; col++) {
      if (!isMainAvenueCol(col)) continue; // Rural coastal towns run north-south lines cleanly along main avenues!
      const rx = col * CELL_U - CELL_U * 0.5;
      const curbU = rx - 185 - 14;
      for (let row = r0; row <= r1; row++) {
        for (const sub of [-230, 230]) {
          const pv = row * CELL_V + sub;
          if (pv < shoreV(curbU) + 2700 || pv > bottomEdge(curbU) - 350 || curbU < leftEdge(pv) + 350 || curbU > rightEdge(pv) - 350) continue;
          if (!coastPoleClear(curbU, pv)) continue;
          const pSeed = hash2(col * 31.1 + 3, pv * 0.011 + 9);
          addCoastPole(curbU, pv, pSeed < 0.24, pSeed, 'c_ns_' + col, 'ns', pv);
        }
      }
    }
    // Add the Busan Rock Festival 3D Open-Air Concert Stage + vibrant neon concert stage lights when in camera view!
    if (u1 >= ROCK_STAGE.u - 1250 && u0 <= ROCK_STAGE.u + 1250 && v1 >= ROCK_STAGE.v - 850 && v0 <= ROCK_STAGE.v + 1200) {
      scene.cityStructures.push({
        id: 'rock_stage_3d', kind: 'rock_stage_3d',
        u: ROCK_STAGE.u, v: ROCK_STAGE.v, halfU: ROCK_STAGE.halfU, halfV: ROCK_STAGE.halfV,
        height: 230, ...world(ROCK_STAGE.u, ROCK_STAGE.v)
      });
      scene.cityLamps.push({ ...world(ROCK_STAGE.u, ROCK_STAGE.v + 140), radius: 520, color: '#6ee8ff' });
      scene.cityLamps.push({ ...world(ROCK_STAGE.u - 340, ROCK_STAGE.v + 180), radius: 380, color: '#e65eff' });
      scene.cityLamps.push({ ...world(ROCK_STAGE.u + 340, ROCK_STAGE.v + 180), radius: 380, color: '#58ffba' });
      scene.cityLamps.push({ ...ROCK_STAGE.pad, radius: 420, color: '#ff64c8' });
    }
    // Add the colossal Stranded Shipwreck 3D structure + deck floodlights when in camera view!
    if (u1 >= SHIPWRECK.u - 1100 && u0 <= SHIPWRECK.u + 1100 && v1 >= SHIPWRECK.v - 700 && v0 <= SHIPWRECK.v + 700) {
      scene.cityStructures.push({
        id: 'shipwreck_hull_3d', kind: 'shipwreck_3d',
        u: SHIPWRECK.u, v: SHIPWRECK.v, halfU: SHIPWRECK.halfU, halfV: SHIPWRECK.halfV,
        height: 118, ...world(SHIPWRECK.u, SHIPWRECK.v)
      });
      scene.cityLamps.push({ ...SHIPWRECK.pad, radius: 340, color: '#ffaa58' });
      scene.cityLamps.push({ ...world(SHIPWRECK.u - 340, SHIPWRECK.v + 60), radius: 320, color: '#ff8848' });
      scene.cityLamps.push({ ...world(SHIPWRECK.u + 340, SHIPWRECK.v + 60), radius: 300, color: '#ffd27a' });
    }
    // EXPANSIVE TROPICAL GOLDEN BEACH: Towering Palm Trees, Striped Parasols & Loungers, Surfboards, Lifeguard Towers, Fishing Boats, Buoy Racks & Tarkov/Duckov Coastal Highway Roadblocks!
    if (v0 < -4800) {
      const addBeach = (kind, pu, pv, seed = 0.5, extra = {}) => {
        const bw = world(pu, pv);
        if (IronQuarter.visible(bw.x, bw.y, scene.camera, scene.width, scene.height, 140)) {
          scene.dioramaProps.push({ kind, x: bw.x, y: bw.y, seed, ...extra });
        }
      };
      const lu0 = Math.floor(u0 / 480) * 480, lu1 = Math.ceil(u1 / 480) * 480;
      for (let lu = lu0; lu <= lu1; lu += 480) {
        if (lu < -MAX_HALF_U + 360 || lu > MAX_HALF_U - 360) continue;
        const sv = shoreV(lu);
        const onPier = lu >= -9500 && lu <= -4700;
        const nearShip = Math.abs(lu - SHIPWRECK.u) <= 880;
        const nearStage = Math.abs(lu - ROCK_STAGE.u) <= 1050;
        const bn = hash2(lu * 0.017, 42.1);
        const bn2 = hash2(lu * 0.029 + 5, 19.3);

        // Warm seaside boardwalk lamps + Single-Side Coastal Highway Utility Pole Row (town-side south curb every 480u — authentic KEPCO 50m span!)
        if (Math.round(lu / 480) % 2 === 0 && !LANDMARKS.some(lm => Math.hypot(lu - lm.padU, (sv + 2020) - lm.padV) < lm.padR + 55)) {
          const lw = world(lu, sv + 2020);
          scene.cityLamps.push({ ...lw, radius: 265, color: '#ffcf78' });
          if (IronQuarter.visible(lw.x, lw.y, scene.camera, scene.width, scene.height, 100)) {
            scene.dioramaProps.push({ kind: 'lamp', x: lw.x, y: lw.y, color: '#ffd98a' });
          }
          addBeach('bench', lu + 135, sv + 2015, bn);
        }
        // Single continuous line of utility poles strictly along the south (town-side) curb of the coastal highway!
        if (!onPier && !nearShip && coastPoleClear(lu, sv + 2472)) {
          addCoastPole(lu, sv + 2472, bn2 < 0.24, bn2, 'coast_hwy', 'ew', lu);
        }

        // Tarkov/Duckov coastal highway checkpoints (jersey barriers, sandbags, roadblocks, cones, oil drums along road shoulders!)
        if (bn2 < 0.28) {
          addBeach('jersey_barrier', lu + 60, sv + 2080, bn2);
          addBeach('cone', lu + 135, sv + 2095, bn2);
        } else if (bn2 < 0.52) {
          addBeach('sandbag', lu - 40, sv + 2425, bn2);
          addBeach('oil_drum', lu + 35, sv + 2430, bn2);
        } else if (bn2 < 0.72) {
          addBeach('roadblock', lu + 20, sv + 2075, bn2);
          addBeach('tire_stack', lu - 55, sv + 2430, bn2);
        } else {
          addBeach('wood_pallet', lu - 30, sv + 2435, bn2);
          addBeach('cone', lu + 45, sv + 2415, bn2);
        }

        if (onPier) {
          // Harbor pier nautical clutter (buoy racks, pallets & oil drums on the wooden dock)
          if (bn > 0.35) addBeach('buoy_rack', lu + 80, -11650 + bn2 * 1800, bn);
          if (bn2 > 0.45) addBeach('wood_pallet', lu - 90, -10900 + bn * 1400, bn2);
          continue;
        }
        if (nearShip || nearStage) continue;

        // 1) Towering Coconut Palm Trees framing BOTH the wide sandy beach & the coastal boulevard!
        addBeach('palm', lu - 120 + (bn - 0.5) * 90, sv + 1860 + bn2 * 100, bn);
        addBeach('palm', lu + 140, sv + 1080 + bn2 * 340, bn2);
        if (bn > 0.25) addBeach('palm', lu - 165, sv + 620 + bn * 260, bn * 1.4);
        if (bn2 > 0.28) addBeach('palm', lu - 40, sv + 2580 + bn * 140, bn);

        // 2) Striped Beach Parasols paired with Sun-Bleached Beach Loungers across TWO rows on the wide golden sand!
        const pV1 = sv + 1420 + bn2 * 240;
        addBeach('parasol', lu - 55, pV1, bn);
        addBeach('lounger', lu + 25, pV1 + 22, bn2);
        if (bn > 0.26) {
          const pV2 = sv + 820 + bn * 260;
          addBeach('parasol', lu + 145, pV2, bn2);
          addBeach('lounger', lu + 225, pV2 + 18, bn);
        }

        // 3) Colorful Surfboards planted upright near the wet shoreline surf & upper beach!
        addBeach('surfboard', lu + 95, sv + 420 + bn * 220, bn2);
        if (bn > 0.45) addBeach('surfboard', lu - 110, sv + 1160 + bn2 * 240, bn);

        // 4) Classic Wooden Coastal Lifeguard Watchtowers every ~1440u overlooking the sea!
        if (Math.abs(Math.round(lu / 480)) % 3 === 1) {
          addBeach('lifeguard', lu + 20, sv + 760, bn);
        }

        // 5) Realistic Curved-Hull Korean Fishing Boats + Split-in-Half Reef-Impaled Shipwrecks along the shoreline surf!
        const nearFixedReef = [-22400, -16200, -11600, 3200, 15200].some(rwU => Math.abs(lu - rwU) < 460);
        if (!nearFixedReef && bn > 0.68) {
          addBeach('reef_wreck', lu + 180, sv + 205 + bn2 * 90, bn);
        } else if (!nearFixedReef && bn > 0.36) {
          addBeach('boat', lu + 205, sv + 350 + bn2 * 180, bn);
        } else if (!nearFixedReef) {
          addBeach('buoy_rack', lu - 140, sv + 540 + bn2 * 220, bn2);
        }
        const bIdx = Math.abs(Math.round(lu / 480));
        // Korean Beachfront Pojangmacha (포장마차) Tents, Plastic Outdoor Tables & Glowing Standees along south boardwalk edge!
        if (bIdx % 2 === 1) {
          const pU = lu + 140, pV = sv + 2565;
          if (coastPoleClear(pU, pV)) {
            addBeach('pocha_tent', pU, pV, bn);
            addBeach('pocha_table', pU - 82, pV + 38, bn2);
            addBeach('pocha_table', pU + 86, pV + 34, bn);
            addBeach('kr_stand_sign', pU - 132, pV + 18, bn2);
            const pw = world(pU, pV);
            scene.cityLamps.push({ x: pw.x, y: pw.y, radius: 245, color: '#ff8a42' });
          }
        } else if (bn > 0.42) {
          const fU = lu - 120, fV = sv + 2565;
          if (coastPoleClear(fU, fV)) {
            addBeach('fish_tank_stall', fU, fV, bn2);
            addBeach('pocha_table', fU + 84, fV + 32, bn);
            const fw = world(fU, fV);
            scene.cityLamps.push({ x: fw.x, y: fw.y, radius: 205, color: '#5ce6ff' });
          }
        }
      }

      // Signature Reef-Split Shipwreck landmarks flanking the west & central beaches for unmistakable visual storytelling!
      for (const rwU of [-22400, -16200, -11600, 3200, 15200]) {
        if (rwU >= u0 - 450 && rwU <= u1 + 450) {
          addBeach('reef_wreck', rwU, shoreV(rwU) + 215, hash2(rwU * 0.013, 7.7));
          addBeach('boat', rwU - 390, shoreV(rwU - 390) + 390, hash2(rwU * 0.021, 3.3));
        }
      }
      // Cozy cafe parasols, palm trees & beach loungers around Oceanview Grand Cafe's outdoor terrace!
      if (u1 >= GRAND_CAFE.u - 700 && u0 <= GRAND_CAFE.u + 700 && v1 >= GRAND_CAFE.v - 500 && v0 <= GRAND_CAFE.v + 650) {
        for (const dx of [-220, -75, 75, 220]) {
          addBeach('parasol', GRAND_CAFE.u + dx, GRAND_CAFE.v + GRAND_CAFE.halfV + 32, 0.5);
        }
        addBeach('palm', GRAND_CAFE.u - 395, GRAND_CAFE.v + 40, 0.3);
        addBeach('palm', GRAND_CAFE.u + 395, GRAND_CAFE.v + 40, 0.7);
        addBeach('surfboard', GRAND_CAFE.u - 340, GRAND_CAFE.v - 180, 0.4);
      }
      if (u1 >= SEA_BOSS_ANCHOR.u - 700 && u0 <= SEA_BOSS_ANCHOR.u + 700) {
        scene.cityLamps.push({ ...SEA_BOSS_ANCHOR, radius: 340, exit: true, color: '#ff5c78' });
      }
    }
    // In True 3D HD-2D mode, emit floating landmark signboards & CLEAR interactive '[정차 수색]' Raid Zone prompts above DoF!
    if (scene._hd2d) {
      const raided = scene.vehicleState?.extraction?.raided;
      const raiding = scene.vehicleState?.extraction?.raiding;
      for (const lm of LANDMARKS) {
        if (lm.padU < u0 - 260 || lm.padU > u1 + 260 || lm.padV < v0 - 260 || lm.padV > v1 + 260) continue;
        const pq = scene.at(lm.pad.x, lm.pad.y, 12);
        if (pq.x < -140 || pq.x > scene.width + 140 || pq.y < -60 || pq.y > scene.height + 60) continue;
        const done = raided?.has(lm.id);
        const active = raiding && raiding.id === lm.id;
        const r = lm.role;
        scene.deferText(tc => {
          tc.save(); tc.textAlign = 'center';
          if (done) {
            tc.font = '700 11px "Malgun Gothic", Arial, sans-serif';
            const txt = `✓ ${r.roleName} 수색 완료`;
            const tw = tc.measureText(txt).width + 14;
            tc.fillStyle = 'rgba(14, 18, 26, 0.72)'; tc.fillRect(pq.x - tw * 0.5, pq.y - 10, tw, 18);
            tc.fillStyle = '#8b9bb0'; tc.fillText(txt, pq.x, pq.y + 3);
          } else if (active) {
            const pct = Math.round(Math.min(1, raiding.progress || 0) * 100);
            const bw = 112;
            tc.fillStyle = 'rgba(10, 14, 22, 0.92)'; tc.fillRect(pq.x - bw * 0.5 - 6, pq.y - 24, bw + 12, 34);
            tc.strokeStyle = r.color; tc.lineWidth = 1.6; tc.strokeRect(pq.x - bw * 0.5 - 6, pq.y - 24, bw + 12, 34);
            tc.font = '900 11px "Malgun Gothic", Arial, sans-serif'; tc.fillStyle = r.sign;
            tc.fillText(`${r.icon} 거점 수색 중 ${pct}%`, pq.x, pq.y - 10);
            tc.fillStyle = 'rgba(255,255,255,0.16)'; tc.fillRect(pq.x - bw * 0.5, pq.y - 3, bw, 7);
            tc.fillStyle = r.color; tc.fillRect(pq.x - bw * 0.5, pq.y - 3, bw * Math.min(1, raiding.progress || 0), 7);
          } else {
            const t1 = `${r.icon} 정차 수색 구역 (${r.raidTime}초)`;
            const t2 = `차량 정차 시 보급·금고 개방`;
            tc.font = '900 11.5px "Malgun Gothic", Arial, sans-serif';
            const w1 = tc.measureText(t1).width;
            tc.font = '700 10px "Malgun Gothic", Arial, sans-serif';
            const w2 = tc.measureText(t2).width;
            const tw = Math.max(w1, w2) + 18;
            const bob = Math.sin(time * 3.5) * 2.5;
            tc.fillStyle = 'rgba(10, 14, 22, 0.86)'; tc.fillRect(pq.x - tw * 0.5, pq.y - 19 + bob, tw, 31);
            tc.strokeStyle = r.color; tc.lineWidth = 1.5; tc.strokeRect(pq.x - tw * 0.5, pq.y - 19 + bob, tw, 31);
            tc.font = '900 11.5px "Malgun Gothic", Arial, sans-serif'; tc.fillStyle = r.color;
            tc.fillText(t1, pq.x, pq.y - 6 + bob);
            tc.font = '700 10px "Malgun Gothic", Arial, sans-serif'; tc.fillStyle = '#d7e6f5';
            tc.fillText(t2, pq.x, pq.y + 8 + bob);
          }
          tc.restore();
        });
      }
      for (const b of scene.cityStructures) {
        if (b.kind === 'rock_stage_3d') {
          const sq = scene.at(b.x, b.y, 265);
          scene.deferText(tc => {
            tc.save(); tc.font = '900 13px "Malgun Gothic", Arial, sans-serif'; tc.textAlign = 'center';
            tc.fillStyle = 'rgba(14, 10, 26, 0.90)'; tc.fillRect(sq.x - 122, sq.y - 14, 244, 22);
            tc.strokeStyle = '#d46bff'; tc.lineWidth = 1.6; tc.strokeRect(sq.x - 122, sq.y - 14, 244, 22);
            tc.fillStyle = '#f2d0ff'; tc.fillText('🎸 부산 록페스티벌 [GREEN STAGE]', sq.x, sq.y + 1);
            tc.restore();
          });
        } else if (b.kind === 'shipwreck_3d') {
          const sq = scene.at(b.x, b.y, 138);
          scene.deferText(tc => {
            tc.save(); tc.font = '900 13px "Malgun Gothic", Arial, sans-serif'; tc.textAlign = 'center';
            tc.fillStyle = 'rgba(14, 10, 8, 0.88)'; tc.fillRect(sq.x - 86, sq.y - 14, 172, 20);
            tc.strokeStyle = '#ff9654'; tc.lineWidth = 1.5; tc.strokeRect(sq.x - 86, sq.y - 14, 172, 20);
            tc.fillStyle = '#ffd2a6'; tc.fillText('🚢 좌초된 배 [해성호]', sq.x, sq.y);
            tc.restore();
          });
        } else if (b.kind === 'landmark' && b.lm) {
          const lm = b.lm, r = lm.role, wPos = world(b.u, b.v + b.halfV + 8);
          const lblZ = lm.type === 'hotel' ? b.height + 76 : lm.type === 'coast_guard' ? b.height + 86 : lm.type === 'pocha' ? b.height + 30 : b.height + 34;
          const sq = scene.at(wPos.x, wPos.y, lblZ);
          if (sq.x > -120 && sq.x < scene.width + 120 && sq.y > -40 && sq.y < scene.height + 40) {
            const label = `${r.icon} ${lm.name}`;
            scene.deferText(tc => {
              tc.save(); tc.font = '800 12px "Malgun Gothic", Arial, sans-serif'; tc.textAlign = 'center';
              const tw = tc.measureText(label).width + 18;
              tc.fillStyle = 'rgba(10, 14, 22, 0.90)'; tc.strokeStyle = r.color; tc.lineWidth = 1.6;
              tc.fillRect(sq.x - tw * 0.5, sq.y - 13, tw, 19); tc.strokeRect(sq.x - tw * 0.5, sq.y - 13, tw, 19);
              tc.fillStyle = r.sign; tc.fillText(label, sq.x, sq.y);
              tc.restore();
            });
          }
        }
      }
    }
  }

  function drawStructure(scene, b, time = 0) {
    const c = scene.ctx;
    const oct = globalThis.IronOctopath;
    const anchor = scene.at(b.x, b.y, 0);
    const tex = (kind, fallback) => oct ? oct.surfacePattern(c, kind, anchor.x, anchor.y) : fallback;
    const p = (du, dv, z = 0) => { const w = world(b.u + du, b.v + dv); return [w.x, w.y, z]; };
    const box = (x0, x1, y0, y1, z0, z1, top, side, edge = '#151924') => {
      const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => p(x, y, 0).slice(0, 2));
      scene.prism(pts, z0, z1, top, side, edge);
    };

    // 1) COLOSSAL STRANDED SHIPWRECK ('좌초된 배 해성호') — Pixel Rusted Iron & Weathered Timber!
    if (b.kind === 'shipwreck_3d') {
      const rustPat = tex('rust_hull', '#663829');
      const deckPat = tex('wood_siding', '#404850');
      box(-580, 480, -170, 170, 0, 58, rustPat, '#3d1f16', '#1c0e0a');
      const bow = [p(480, -165), p(690, -35), p(690, 35), p(480, 165)].map(q => q.slice(0, 2));
      scene.prism(bow, 0, 68, rustPat, '#452319', '#1c0e0a');
      box(-220, 280, -125, 125, 58, 66, deckPat, '#24292e', '#8c5338');
      box(-140, 20, -90, 20, 66, 98, tex('shingle_teal', '#2d5c78'), '#1a394c', '#82c8e8');
      box(45, 210, -70, 55, 66, 96, tex('shingle_terracotta', '#8a3e32'), '#52221a', '#e89678');
      box(-520, -260, -135, 135, 58, 118, tex('timber_plaster', '#8a7e72'), '#4c4640', '#201c18');
      box(-470, -300, -110, 110, 118, 148, '#a69a8d', '#5c554e', '#ff9654');
      box(-390, -320, -35, 35, 148, 184, '#9c3b2c', '#571e16', '#1f120e');
      // Glowing pixel cabin portholes on bridge!
      if (oct) {
        for (let px0 = -455; px0 <= -325; px0 += 42) {
          oct.drawPixelWindow(scene, [p(px0, 111, 124), p(px0 + 24, 111, 124), p(px0 + 24, 111, 140), p(px0, 111, 140)], true, '#ffd27a');
        }
      }
      const blink = Math.sin(time * 7) > 0;
      const bq = scene.at(...p(-355, 0, 192));
      c.save();
      c.fillStyle = blink ? '#ff5238' : '#7a2418';
      c.beginPath(); c.arc(bq.x, bq.y, blink ? 7.5 : 4.5, 0, TAU); c.fill();
      c.font = '900 13px "Malgun Gothic", Arial, sans-serif'; c.textAlign = 'center';
      const sq = scene.at(...p(0, 170, 115));
      c.fillStyle = 'rgba(14, 10, 8, 0.88)'; c.fillRect(sq.x - 86, sq.y - 14, 172, 20);
      c.strokeStyle = '#ff9654'; c.lineWidth = 1.5; c.strokeRect(sq.x - 86, sq.y - 14, 172, 20);
      c.fillStyle = '#ffd2a6'; c.fillText('🚢 좌초된 배 [해성호]', sq.x, sq.y);
      c.restore();
      return;
    }

    // 2) HANDCRAFTED OCTOPATH HD-2D COASTAL LANDMARKS!
    if (b.kind === 'landmark' && b.lm) {
      const lm = b.lm, r = lm.role, a = b.halfU, d = b.halfV, h = b.height;
      const roofTex = lm.type === 'cafe' ? tex('shingle_ochre', r.roof)
        : lm.type === 'fish_market' ? tex('shingle_teal', r.roof)
        : lm.type === 'police' ? tex('shingle_slate', r.roof)
        : tex('shingle_terracotta', r.roof);
      const wallTex = lm.type === 'cafe' ? tex('timber_plaster', r.wall)
        : lm.type === 'police' ? tex('stone_urban', r.wall)
        : lm.type === 'harbor' ? tex('wood_siding', r.wall)
        : tex('brick_warm', r.wall);

      box(-a - 14, a + 14, -d - 14, d + 14, 0, 8, tex('stone_urban', '#525860'), '#2b3036');
      box(-a, a, -d, d, 8, h, roofTex, wallTex, '#161b26');
      // Warm overhanging wooden eaves cornice
      box(-a - 6, a + 6, -d - 6, d + 6, h - 5, h + 3, roofTex, '#3d2c1e', '#161b26');

      if (lm.type === 'cafe') {
        // Large Scenic Oceanview Cafe — Pixel Timber Patio, Multi-Pane Golden Windows & Warm String Bulbs!
        box(-a - 10, a + 10, d, d + 54, 0, 10, tex('wood_siding', '#7d5b3e'), '#4d3724', '#cfa472');
        if (oct) {
          for (let wx = -a + 24; wx <= a - 68; wx += 64) {
            oct.drawPixelWindow(scene, [p(wx, d + 1, 16), p(wx + 44, d + 1, 16), p(wx + 44, d + 1, h - 14), p(wx, d + 1, h - 14)], true, '#ffe08c');
          }
        }
        for (let sx = -a + 24; sx <= a - 24; sx += 56) {
          const lq = scene.at(...p(sx, d + 40, 38));
          c.fillStyle = '#ffe599'; c.fillRect(Math.round(lq.x - 3), Math.round(lq.y - 3), 6, 6);
        }
      } else if (lm.type === 'fish_market') {
        // Pixel Striped Market Awning + Glowing Cyan Live-Fish Tank Showcase!
        for (let ax = -a; ax < a; ax += 28) {
          const awCol = Math.round((ax + a) / 28) % 2 === 0 ? '#328bc2' : '#dce6eb';
          scene.polygon([p(ax, d, h * 0.65), p(Math.min(a, ax + 28), d, h * 0.65), p(Math.min(a, ax + 28), d + 46, h * 0.45), p(ax, d + 46, h * 0.45)], awCol, '#183a52', 0.8);
        }
        box(-a + 22, a - 22, d + 4, d + 24, 8, 28, '#5ce2ff', '#1a7599', '#c2f6ff');
      } else if (lm.type === 'harbor') {
        box(-a + 20, -a + 120, -d + 20, d - 20, h, h + 32, '#d49a2a', '#8c6014', '#ffe084');
        scene.line([p(-a + 70, 0, h + 32), p(a + 70, -40, h + 62)], '#ffbe38', 5.5);
        scene.line([p(a + 60, -35, h + 58), p(a + 60, -35, 22)], '#d8e4f0', 2);
      } else if (lm.type === 'police') {
        if (oct) {
          for (let wx = -a + 24; wx <= a - 56; wx += 52) {
            oct.drawPixelWindow(scene, [p(wx, d + 1, 18), p(wx + 32, d + 1, 18), p(wx + 32, d + 1, h - 16), p(wx, d + 1, h - 16)], true, '#bfe4ff');
          }
        }
        const alt = Math.sin(time * 12) > 0;
        const b1 = scene.at(...p(-18, 0, h + 10)), b2 = scene.at(...p(18, 0, h + 10));
        c.fillStyle = alt ? '#4598ff' : '#ff3b58'; c.beginPath(); c.arc(b1.x, b1.y, 5.2, 0, TAU); c.fill();
        c.fillStyle = alt ? '#ff3b58' : '#4598ff'; c.beginPath(); c.arc(b2.x, b2.y, 5.2, 0, TAU); c.fill();
      } else if (oct) {
        for (let wx = -a + 24; wx <= a - 54; wx += 54) {
          oct.drawPixelWindow(scene, [p(wx, d + 1, 18), p(wx + 32, d + 1, 18), p(wx + 32, d + 1, h - 16), p(wx, d + 1, h - 16)], true, '#ffd882');
        }
      }

      // Crisp floating landmark signboard
      const sq = scene.at(...p(0, d + 8, h + 22));
      const label = `${r.icon} ${lm.name}`;
      c.save();
      c.font = '800 12px "Malgun Gothic", Arial, sans-serif'; c.textAlign = 'center';
      const tw = c.measureText(label).width + 18;
      c.fillStyle = 'rgba(10, 14, 22, 0.90)'; c.strokeStyle = r.color; c.lineWidth = 1.6;
      c.fillRect(sq.x - tw * 0.5, sq.y - 13, tw, 19); c.strokeRect(sq.x - tw * 0.5, sq.y - 13, tw, 19);
      c.fillStyle = r.sign; c.fillText(label, sq.x, sq.y);
      c.restore();
      return;
    }

    // 3) RUSTIC OCTOPATH COASTAL VILLAGE HOUSES, HALF-TIMBERED COTTAGES & ALLEY SHOPS!
    const a = b.halfU, d = b.halfV, h = b.height;
    const vHash = hash2(b.u * 0.013, b.v * 0.017);
    const roofKind = vHash > 0.72 ? 'shingle_terracotta' : vHash > 0.48 ? 'shingle_teal' : vHash > 0.24 ? 'shingle_ochre' : 'shingle_slate';
    const wallKind = vHash > 0.62 ? 'timber_plaster' : vHash > 0.30 ? 'wood_siding' : 'brick_warm';
    const roofTex = tex(roofKind, b.roof);
    const wallTex = tex(wallKind, b.wall);

    // Stone plinth foundation + textured wall body
    box(-a - 3, a + 3, -d - 3, d + 3, 0, 6, '#4c4a46', '#2b2a2c', '#151822');
    box(-a, a, -d, d, 6, h, roofTex, wallTex, '#161a24');
    // Warm multi-pane Octopath pixel windows on front wall (above awning or full facade) & east side wall!
    if (oct && h >= 36) {
      const wBot = b.awning ? Math.min(h - 20, Math.round(h * 0.62)) : 16;
      const wTop = Math.min(h - 6, wBot + 18);
      if (wTop - wBot >= 10) {
        for (let wx = -a + 18; wx <= a - 40; wx += 42) {
          const lit = hash2(wx + b.u, b.v) > 0.20;
          oct.drawPixelWindow(scene, [p(wx, d + 0.8, wBot), p(wx + 22, d + 0.8, wBot), p(wx + 22, d + 0.8, wTop), p(wx, d + 0.8, wTop)], lit, '#ffe088');
        }
      }
      for (let wy = -d + 18; wy <= d - 36; wy += 42) {
        const lit = hash2(b.u, wy + b.v) > 0.25;
        oct.drawPixelWindow(scene, [p(a + 0.8, wy, 16), p(a + 0.8, wy + 22, 16), p(a + 0.8, wy + 22, Math.min(h - 10, 34)), p(a + 0.8, wy, Math.min(h - 10, 34))], lit, '#ffd170');
      }
    }
    if (b.pitched) {
      // Shingled Octopath countryside gable roof + ridge beam + stone chimney!
      scene.polygon([p(-a - 7, d + 6, h - 2), p(a + 7, d + 6, h - 2), p(a + 5, 0, h + 20), p(-a - 5, 0, h + 20)], roofTex, '#1c181a', 1.2);
      scene.polygon([p(-a - 7, -d - 6, h - 2), p(a + 7, -d - 6, h - 2), p(a + 5, 0, h + 20), p(-a - 5, 0, h + 20)], wallTex, '#1c181a', 1.2);
      scene.line([p(-a - 5, 0, h + 20), p(a + 5, 0, h + 20)], '#ded2b8', 2.2);
      if (vHash > 0.45) box(-a * 0.45, -a * 0.22, -d * 0.4, -d * 0.15, h, h + 26, '#7a4a3f', '#4f2f28', '#1a1212');
    } else {
      box(-a - 4, a + 4, -d - 4, d + 4, h - 4, h + 4, roofTex, '#473628', '#161a24');
    }
    if (b.awning) {
      for (let ax = -a + 8; ax < a - 8; ax += 22) {
        const st = Math.round((ax + a) / 22) % 2 === 0 ? b.awning : '#ebe3d3';
        scene.polygon([p(ax, d + 1, h * 0.58), p(Math.min(a - 8, ax + 22), d + 1, h * 0.58), p(Math.min(a - 8, ax + 22), d + 24, h * 0.44), p(ax, d + 24, h * 0.44)], st, '#241e1c', 0.8);
      }
    }
    if (b.sign && a >= 72) {
      const sq = scene.at(...p(0, d + 4, h * 0.78));
      c.save();
      c.font = '700 10px "Malgun Gothic", Arial, sans-serif'; c.textAlign = 'center';
      const tw = c.measureText(b.sign).width + 10;
      c.fillStyle = 'rgba(20, 17, 15, 0.86)'; c.fillRect(sq.x - tw * 0.5, sq.y - 9, tw, 13);
      c.strokeStyle = '#a88a5e'; c.lineWidth = 1; c.strokeRect(sq.x - tw * 0.5, sq.y - 9, tw, 13);
      c.fillStyle = '#ffe5ad'; c.fillText(b.sign, sq.x, sq.y + 1);
      c.restore();
    }
  }

  // =========================================================================
  // 7. LOCAL MINIMAP & [M] FULL COASTAL TACTICAL MAP (5m Wide x 3m Tall!)
  // =========================================================================
  function drawMinimap(scene, g) {
    const c = scene.ctx, W = scene.width, H = scene.height;
    const mw = 166, mh = 158;
    const x0 = 128, y0 = H - mh - 96;
    const gp = local(g.x, g.y);
    const span = 4600;
    const innerX = x0 + 6, innerY = y0 + 20, innerW = mw - 12, innerH = mh - 36;
    const cx = innerX + innerW * 0.5, cy = innerY + innerH * 0.5;
    const sc = (innerW * 0.5) / span;
    const toX = u => cx + (u - gp.u) * sc;
    const toY = v => cy + (v - gp.v) * sc;
    const ext = g.extraction;

    c.save();
    // Extraction Cargo + Towed Trailer + Weight Drag status bar cleanly above coastal radar!
    if (ext) {
      const hasLoot = ext.inv && globalThis.IronLoot;
      const bagGrid = hasLoot ? IronLoot.activeBagGrid(ext.inv) : null;
      const bagSt = hasLoot ? IronLoot.gridStats(bagGrid) : { used: 0, total: 0, value: 0, count: 0, weight: 0 };
      const safeSt = hasLoot ? IronLoot.gridStats(ext.inv.safe) : { used: 0, total: 2, value: 0, count: 0, weight: 0 };
      const pen = hasLoot ? IronLoot.speedPenaltyInfo(ext.inv, (ext.buffs?.ignoreWeightUntil || 0) > g.time, g.chassisTier || 1) : { totalKg: 0, totalDrag: 0 };
      const totalVal = (ext.credits || 0) + bagSt.value + safeSt.value;
      const pillY = y0 - 25, pillW = mw + 96;
      c.fillStyle = 'rgba(11, 15, 22, 0.92)';
      c.strokeStyle = pen.totalDrag >= 0.28 ? 'rgba(255, 118, 128, 0.72)' : 'rgba(102, 206, 235, 0.62)';
      c.lineWidth = 1.2;
      c.fillRect(x0, pillY, pillW, 21); c.strokeRect(x0, pillY, pillW, 21);
      c.font = '700 10px "Malgun Gothic", Arial, sans-serif';
      c.textAlign = 'left';
      if (ext.inv?.trailer) {
        const sp = ext.inv.trailer.spec;
        c.fillStyle = '#f5d27a';
        c.fillText(`${sp.short} ${bagSt.used}/${bagSt.total} · ${Math.round(pen.totalKg)}kg (−${Math.round(pen.totalDrag * 100)}%)`, x0 + 6, pillY + 14);
      } else {
        c.fillStyle = '#ffb570';
        c.fillText(`트레일러 없음 [E] 연결 · ${totalVal}C`, x0 + 6, pillY + 14);
      }
      c.fillStyle = '#7de8b8'; c.textAlign = 'right';
      c.fillText(`금고 ${safeSt.used}/${safeSt.total} [F/M]`, x0 + pillW - 6, pillY + 14);
    }
    c.fillStyle = 'rgba(9, 15, 22, 0.88)';
    c.strokeStyle = 'rgba(94, 184, 212, 0.62)';
    c.lineWidth = 1.5;
    c.fillRect(x0, y0, mw, mh); c.strokeRect(x0, y0, mw, mh);

    const dName = districtInfo(gp.u, gp.v).name;
    c.font = '800 9.5px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#8ee6ff'; c.textAlign = 'left';
    c.fillText(dName, x0 + 7, y0 + 13);
    c.fillStyle = '#8eb0c4'; c.textAlign = 'right';
    c.fillText('[M] 지도', x0 + mw - 7, y0 + 13);

    c.save();
    c.beginPath(); c.rect(innerX, innerY, innerW, innerH); c.clip();
    c.fillStyle = '#141e26'; c.fillRect(innerX, innerY, innerW, innerH);

    // Ocean band on radar when near northern shoreline!
    c.beginPath();
    c.moveTo(innerX, innerY);
    for (let u = gp.u - span; u <= gp.u + span; u += 400) c.lineTo(toX(u), toY(shoreV(u)));
    c.lineTo(innerX + innerW, innerY);
    c.closePath();
    c.fillStyle = '#163d59'; c.fill();

    // Nearby buildings & landmarks
    const c0 = Math.floor((gp.u - span) / CELL_U), c1 = Math.ceil((gp.u + span) / CELL_U);
    const r0 = Math.floor((gp.v - span) / CELL_V), r1 = Math.ceil((gp.v + span) / CELL_V);
    c.fillStyle = 'rgba(130, 148, 165, 0.42)';
    for (let col = c0; col <= c1; col++) for (let row = r0; row <= r1; row++) {
      const blk = blockData(col, row);
      for (const b of blk.buildings) {
        c.fillRect(toX(b.u - b.halfU), toY(b.v - b.halfV), Math.max(1.8, b.halfU * 2 * sc), Math.max(1.8, b.halfV * 2 * sc));
      }
    }

    // Landmarks
    for (const lm of LANDMARKS) {
      if (Math.abs(lm.u - gp.u) > span || Math.abs(lm.v - gp.v) > span) continue;
      const done = ext?.raided?.has(lm.id);
      c.fillStyle = done ? '#55606e' : lm.role.color;
      c.beginPath(); c.arc(toX(lm.u), toY(lm.v), 3.6, 0, TAU); c.fill();
    }

    // Enemies & Raiders
    for (let i = 0; i < (scene.enemies || []).length; i++) {
      const e = scene.enemies[i];
      if (e.dead) continue;
      const ep = local(e.x, e.y);
      if (Math.abs(ep.u - gp.u) > span || Math.abs(ep.v - gp.v) > span) continue;
      const ex = toX(ep.u), ey = toY(ep.v);
      if (e.kind === 'boss' || e.finale) {
        c.fillStyle = '#ff3658'; c.beginPath(); c.arc(ex, ey, 4, 0, TAU); c.fill();
      } else if (globalThis.IronCombat?.isRaider?.(e.kind)) {
        const gs = e.raider?.gradeSpec;
        const rCol = gs?.color || (e.kind === 'raider_squad' ? '#ff4c70' : e.kind === 'raider_truck' ? '#ff5842' : e.kind === 'raider_tank' ? '#ff9238' : '#ffd24c');
        c.fillStyle = rCol; c.fillRect(ex - 3, ey - 3, 6, 6);
      } else if (i % 2 === 0) {
        c.fillStyle = 'rgba(235, 130, 130, 0.45)'; c.fillRect(ex - 1, ey - 1, 2, 2);
      }
    }

    // Unpulled levers on radar
    for (const ex of runExits) {
      if (!ex.active || ex.kind !== 'lever' || !ex.lever || ex.lever.pulled) continue;
      const dx = ex.lever.u - gp.u, dy = ex.lever.v - gp.v, d = Math.hypot(dx, dy);
      if (d > span * 1.8) continue;
      const a = Math.atan2(dy, dx);
      const lx = d < span ? toX(ex.lever.u) : cx + Math.cos(a) * (innerW * 0.42);
      const ly = d < span ? toY(ex.lever.v) : cy + Math.sin(a) * (innerH * 0.42);
      c.fillStyle = '#ffbe42'; c.fillRect(lx - 3.5, ly - 3.5, 7, 7);
    }

    // Active Exit arrows along rim
    for (const ex of runExits) {
      if (!ex.active) continue;
      const dx = ex.u - gp.u, dy = ex.v - gp.v, d = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const ix = d < span ? toX(ex.u) : cx + Math.cos(a) * (innerW * 0.44);
      const iy = d < span ? toY(ex.v) : cy + Math.sin(a) * (innerH * 0.44);
      const passable = isExitPassable(ex);
      c.save(); c.translate(ix, iy); c.rotate(a);
      c.fillStyle = passable ? '#52ffa8' : ex.kind === 'lever' ? '#ffbe42' : '#ff4268';
      c.beginPath(); c.moveTo(6, 0); c.lineTo(-4.5, -4); c.lineTo(-2.5, 0); c.lineTo(-4.5, 4); c.closePath(); c.fill();
      c.restore();
    }

    // Player arrow
    const dir = local(Math.cos(g.hull), Math.sin(g.hull));
    c.save(); c.translate(cx, cy); c.rotate(Math.atan2(dir.v, dir.u));
    c.fillStyle = '#ffdf78'; c.strokeStyle = '#0a0d12'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(6, 0); c.lineTo(-4.2, -3.8); c.lineTo(-2.2, 0); c.lineTo(-4.2, 3.8); c.closePath();
    c.fill(); c.stroke();
    c.restore();

    c.restore();

    const activeList = runExits.filter(ex => ex.active);
    const openList = activeList.filter(isExitPassable);
    const tgtList = openList.length ? openList : activeList;
    let nearEx = tgtList[0] || runExits[0], nearD = Infinity;
    for (const ex of tgtList) { const d = Math.hypot(gp.u - ex.u, gp.v - ex.v); if (d < nearD) { nearD = d; nearEx = ex; } }
    const secAway = Math.round(nearD / 180);
    const minStr = secAway >= 60 ? `${Math.floor(secAway / 60)}분 ${secAway % 60}초` : `${secAway}초`;
    c.font = '700 9.5px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = isExitPassable(nearEx) ? '#72ffba' : nearEx.kind === 'lever' ? '#ffd26b' : '#ff7b96';
    c.textAlign = 'center';
    c.fillText(`최단 탈출: ${nearEx.short} (~${minStr})`, x0 + mw * 0.5, y0 + mh - 3);

    if (scene.cityFullMap) drawFullCityMap(scene, g);
    c.restore();
  }

  function drawFullCityMap(scene, g) {
    const c = scene.ctx, W = scene.width, H = scene.height;
    // Landscape 5:3 coastal map panel!
    const panelW = Math.min(W - 60, 860);
    const panelH = Math.min(H - 96, 515);
    const px = Math.round((W - panelW) * 0.5), py = Math.round((H - panelH) * 0.5);
    const mapW = Math.min(panelW - 240, Math.round((panelH - 58) * (5 / 3)));
    const mapH = Math.round(mapW * (3 / 5));
    const mx = px + 18, my = py + 42 + Math.round(((panelH - 58) - mapH) * 0.5);
    const mapU = u => mx + ((u + MAX_HALF_U) / (MAX_HALF_U * 2)) * mapW;
    const mapV = v => my + ((v + MAX_HALF_V) / (MAX_HALF_V * 2)) * mapH;
    const ext = g.extraction;

    c.save();
    c.fillStyle = 'rgba(8, 14, 22, 0.94)';
    c.strokeStyle = 'rgba(102, 198, 228, 0.72)';
    c.lineWidth = 1.8;
    c.fillRect(px, py, panelW, panelH); c.strokeRect(px, py, panelW, panelH);

    // Header
    c.fillStyle = 'rgba(16, 32, 46, 0.96)';
    c.fillRect(px + 1, py + 1, panelW - 2, 30);
    c.font = '800 13px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#8ee6ff'; c.textAlign = 'left';
    c.fillText('해안 접경마을 · 전체 작전 지도 (가로 5분 × 세로 3분 · 좌측 상단 출발)', px + 14, py + 20);
    c.font = '700 11px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#ffe184'; c.textAlign = 'right';
    c.fillText('⏸ 일시정지 중 · [M] / [ESC] 닫기', px + panelW - 14, py + 20);

    // Ocean backdrop (upper coast)
    c.fillStyle = '#113047';
    c.fillRect(mx, my, mapW, mapH);

    // Wave lines on northern ocean
    c.strokeStyle = 'rgba(128, 212, 238, 0.25)'; c.lineWidth = 1.2;
    for (let wy = my + 12; wy < my + mapH * 0.30; wy += 12) {
      c.beginPath(); c.moveTo(mx + 6, wy); c.lineTo(mx + mapW - 6, wy); c.stroke();
    }

    // Coastal Landmass Polygon (below shoreV(u)!)
    c.beginPath();
    for (let u = -MAX_HALF_U; u <= MAX_HALF_U; u += 1200) {
      const x = mapU(u), y = mapV(shoreV(u));
      if (u === -MAX_HALF_U) c.moveTo(x, y); else c.lineTo(x, y);
    }
    for (let v = shoreV(MAX_HALF_U); v <= MAX_HALF_V; v += 1600) c.lineTo(mapU(rightEdge(v)), mapV(v));
    for (let u = MAX_HALF_U; u >= -MAX_HALF_U; u -= 1200) c.lineTo(mapU(u), mapV(bottomEdge(u)));
    for (let v = MAX_HALF_V; v >= shoreV(-MAX_HALF_U); v -= 1600) c.lineTo(mapU(leftEdge(v)), mapV(v));
    c.closePath();
    c.fillStyle = '#242d33'; c.fill();
    c.strokeStyle = '#6ec8e6'; c.lineWidth = 2; c.stroke();

    // District Color Overlays & Roads clipped inside landmass
    c.save(); c.clip();
    const tint = (u0, v0, u1, v1, col) => { c.fillStyle = col; c.fillRect(mapU(u0), mapV(v0), mapU(u1) - mapU(u0), mapV(v1) - mapV(v0)); };
    tint(-10200, -13000, -4200, -4400, 'rgba(90, 224, 194, 0.16)');  // 항구
    tint(-3200, -10500, 5800, -4200,   'rgba(255, 208, 130, 0.16)'); // 대형 감성카페 거리
    tint(5800, -12500, 14500, -4200,   'rgba(255, 146, 84, 0.18)');  // 좌초된 배
    tint(-15000, -4200, -1200, 4600,   'rgba(88, 212, 255, 0.15)');  // 수산물시장
    tint(3500, -4200, 14500, 4200,     'rgba(94, 168, 255, 0.14)');  // 파출소
    tint(-8500, 4600, 8500, 12800,     'rgba(232, 162, 118, 0.15)'); // 작은 골목길

    // District labels
    c.font = '800 9.5px "Malgun Gothic", Arial, sans-serif'; c.textAlign = 'center';
    for (const [lu, lv, txt, col] of [
      [-7200, -8200, '항구·선착장', '#88ffdf'],
      [1200,  -6600, '감성카페 거리', '#ffe2a6'],
      [9800,  -8800, '좌초된 배', '#ffb47d'],
      [-8000,  600,  '수산물시장', '#88e6ff'],
      [8800,   400,  '해안 파출소', '#9ccbff'],
      [0,      8500, '작은 골목길', '#f5c29e'],
      [-18500, 6200, '시골 마을·상가', '#d6f0a0'],
      [18500,  7500, '동부 어촌 마을', '#d6f0a0']
    ]) { c.fillStyle = col; c.fillText(txt, mapU(lu), mapV(lv)); }
    c.restore();

    // Fixed Top-Left Spawn Badge
    const spX = mapU(COAST_SPAWN.u), spY = mapV(COAST_SPAWN.v);
    c.strokeStyle = '#7dffbe'; c.lineWidth = 2;
    c.beginPath(); c.arc(spX, spY, 6, 0, TAU); c.stroke();
    c.font = '800 9px "Malgun Gothic", Arial, sans-serif'; c.fillStyle = '#7dffbe'; c.textAlign = 'left';
    c.fillText('출발(좌측상단)', spX + 8, spY + 3);

    // Central Sea-Road Apex Boss Marker ('심해 군체 상어')
    const sbX = mapU(SEA_BOSS_ANCHOR.u), sbY = mapV(SEA_BOSS_ANCHOR.v);
    const sbSlain = !!ext?.seaBossSlain;
    c.save();
    c.fillStyle = sbSlain ? '#596370' : '#ff3b5c';
    c.strokeStyle = sbSlain ? '#1a2028' : '#ffa2b0'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(sbX, sbY - 8); c.lineTo(sbX + 8, sbY); c.lineTo(sbX, sbY + 8); c.lineTo(sbX - 8, sbY); c.closePath();
    c.fill(); c.stroke();
    c.font = '900 9.5px "Malgun Gothic", Arial, sans-serif'; c.textAlign = 'center';
    const sbLabel = sbSlain ? '✓ 군체 상어 토벌' : '☠ 군체 상어';
    c.lineWidth = 3; c.strokeStyle = 'rgba(8,15,24,0.92)';
    c.strokeText(sbLabel, sbX, sbY - 14);
    c.fillStyle = sbSlain ? '#8d99a8' : '#ffa2b0';
    c.fillText(sbLabel, sbX, sbY - 14);
    c.restore();

    // Landmarks
    for (const lm of LANDMARKS) {
      const done = ext?.raided?.has(lm.id);
      const lx = mapU(lm.u), ly = mapV(lm.v);
      c.fillStyle = done ? '#545d6b' : lm.role.color;
      c.strokeStyle = '#090d14'; c.lineWidth = 1.2;
      if (lm.type === 'shipwreck') {
        c.beginPath(); c.moveTo(lx, ly - 6.5); c.lineTo(lx + 7, ly); c.lineTo(lx, ly + 6.5); c.lineTo(lx - 7, ly); c.closePath();
        c.fill(); c.stroke();
      } else {
        c.beginPath(); c.arc(lx, ly, done ? 3.2 : 4.4, 0, TAU); c.fill(); c.stroke();
      }
    }

    // All 6 Exits (3~4 Active + 2~3 Closed)
    let openCnt = 0, leverCnt = 0, wallCnt = 0;
    for (const ex of runExits) {
      const exX = mapU(ex.u), exY = mapV(ex.v);
      if (!ex.active) {
        c.strokeStyle = 'rgba(130, 144, 162, 0.6)'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(exX - 4, exY - 4); c.lineTo(exX + 4, exY + 4); c.moveTo(exX + 4, exY - 4); c.lineTo(exX - 4, exY + 4); c.stroke();
        continue;
      }
      const passable = isExitPassable(ex);
      if (passable) openCnt++; else if (ex.kind === 'lever') leverCnt++; else if (ex.kind === 'wall') wallCnt++;

      if (ex.kind === 'lever' && ex.lever) {
        const lx = mapU(ex.lever.u), ly = mapV(ex.lever.v);
        const lCol = ex.lever.pulled ? '#52ffa8' : '#ffbe42';
        c.save();
        c.strokeStyle = lCol; c.lineWidth = 1.5; c.setLineDash([4, 3]);
        c.beginPath(); c.moveTo(exX, exY); c.lineTo(lx, ly); c.stroke();
        c.setLineDash([]);
        c.fillStyle = lCol; c.fillRect(lx - 4, ly - 4, 8, 8);
        c.font = '800 8.5px "Malgun Gothic", Arial, sans-serif'; c.textAlign = 'center';
        c.fillText(ex.lever.pulled ? '개방됨' : '⚡레버', lx, ly - 6);
        c.restore();
      }

      const col = passable ? '#52ffa8' : ex.kind === 'lever' ? '#ffbe42' : '#ff4268';
      c.fillStyle = col; c.strokeStyle = '#061014'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(exX, exY - 6.5); c.lineTo(exX + 6.5, exY); c.lineTo(exX, exY + 6.5); c.lineTo(exX - 6.5, exY); c.closePath();
      c.fill(); c.stroke();
      const suffix = passable ? '' : ex.kind === 'lever' ? ' 🔒' : ' ☠';
      c.font = '800 9.5px "Malgun Gothic", Arial, sans-serif'; c.fillStyle = col;
      c.textAlign = ex.dir === 'east' ? 'right' : 'center';
      const tx = ex.dir === 'east' ? exX - 9 : exX;
      const ty = ex.dir === 'south' ? exY - 11 : exY + 3.5;
      c.fillText(ex.short + suffix, tx, ty);
    }

    // Player Arrow
    const gp = local(g.x, g.y);
    const ppx = mapU(gp.u), ppy = mapV(gp.v);
    const dir = local(Math.cos(g.hull), Math.sin(g.hull));
    c.save(); c.translate(ppx, ppy); c.rotate(Math.atan2(dir.v, dir.u));
    c.fillStyle = '#ffe078'; c.strokeStyle = '#090c12'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(8, 0); c.lineTo(-5.5, -5); c.lineTo(-3, 0); c.lineTo(-5.5, 5); c.closePath();
    c.fill(); c.stroke();
    c.restore();

    // Right Legend Column
    const lx0 = mx + mapW + 16;
    let ly = py + 50;
    const activeTotal = openCnt + leverCnt + wallCnt;
    c.textAlign = 'left';
    c.font = '800 12px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#7dffbe'; c.fillText(`▶ 해안 탈출구 (${activeTotal}/6 가동)`, lx0, ly); ly += 18;
    c.font = '600 10.5px "Malgun Gothic", Arial, sans-serif';
    for (const [col, line] of [
      ['#52ffa8', `◆ 개방 탈출구 (${openCnt}곳) · 즉시 통과`],
      ['#ffbe42', `◆ 레버 탈출구 (${leverCnt}곳) · ⚡레버 [E]`],
      ['#ff587a', `◆ 살점 장벽 (${wallCnt}곳) · 돌파 시 개방`],
      ['#8a95a6', `✕ 폐쇄 (${ALL_EXITS.length - activeTotal}곳) · 이번 작전 불가`]
    ]) { c.fillStyle = col; c.fillText(line, lx0, ly); ly += 16; }

    ly += 10;
    c.font = '800 12px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#8ee6ff'; c.fillText('◈ 해안 접경 랜드마크', lx0, ly); ly += 18;
    for (const r of Object.values(LANDMARK_ROLES)) {
      c.fillStyle = r.color;
      c.beginPath(); c.arc(lx0 + 5, ly - 3, 4.0, 0, TAU); c.fill();
      c.font = '700 10.5px "Malgun Gothic", Arial, sans-serif';
      c.fillStyle = '#edf2f8'; c.fillText(`${r.roleName}`, lx0 + 15, ly);
      c.font = '600 9.2px "Malgun Gothic", Arial, sans-serif';
      c.fillStyle = '#a8b6c7'; c.fillText(r.hint, lx0 + 15, ly + 12);
      ly += 27;
    }

    ly += 6;
    c.font = '700 10px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#70f0cc';
    c.fillText('🐟 해안 전용: 생선·대게·어업장비 드랍', lx0, ly);
    c.fillStyle = '#ffa2b0';
    c.fillText('☠ 바닷길 중앙: 심해 군체 상어 (20분 보스)', lx0, ly + 15);
    c.restore();
  }

  // =========================================================================
  // 8. COASTAL WORLD TRAILERS & SEAFOOD/FISHING CONTAINERS
  // =========================================================================
  function starterTrailers(spawnU = COAST_SPAWN.u, spawnV = COAST_SPAWN.v, rand = Math.random) {
    if (!globalThis.IronLoot || rand() >= 0.30) return [];
    const w = world(spawnU + 250, spawnV + 180);
    const pt = openPoint(w.x, w.y, 44);
    return [IronLoot.createTrailerObject('utility', pt.x, pt.y, 0.78, true)];
  }

  function spawnTrailersNear(x, y, spawnedSet, worldTrailers) {
    if (!globalThis.IronLoot || !spawnedSet || !worldTrailers) return;
    const gp = local(x, y);
    const c0 = Math.round(gp.u / CELL_U), r0 = Math.round(gp.v / CELL_V);
    for (let col = c0 - 2; col <= c0 + 2; col++) {
      for (let row = r0 - 2; row <= r0 + 2; row++) {
        const key = `${col},${row}`;
        if (spawnedSet.has(key)) continue;
        spawnedSet.add(key);
        if (SPAWN_BY_CELL.has(key) || SHIPWRECK.cells.has(key)) continue;
        const r1 = hash2(col * 39.1 + 7, row * 61.3 - 5);
        if (r1 > 0.036) continue;
        const cu = col * CELL_U, cv = row * CELL_V;
        if (!insidePerimeter(cu, cv, 620)) continue;
        const r2 = hash2(col * 89.3, row * 21.7);
        const typeId = r2 < 0.42 ? 'utility' : r2 < 0.78 ? 'covered' : r2 < 0.985 ? 'van' : r2 < 0.997 ? 'military' : 'heavy_rig';
        const w = world(cu - CELL_U * 0.5 + 110, cv + (r2 - 0.5) * 320);
        const pt = openPoint(w.x, w.y, 48);
        worldTrailers.push(IronLoot.createTrailerObject(typeId, pt.x, pt.y, Math.PI * 0.25, true));
      }
    }
    if (worldTrailers.length > 22) {
      worldTrailers.sort((a, b) => (b.playerDropped ? 1 : 0) - (a.playerDropped ? 1 : 0) || (Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)));
      worldTrailers.length = 16;
    }
  }

  function pickDistrictContainer(districtId, rVal) {
    if (rVal < 0.05) return 'weapon_crate';
    const rScaled = (rVal - 0.05) / 0.95;
    const pool = globalThis.IronLoot?.DISTRICT_CONTAINERS?.[districtId] || globalThis.IronLoot?.DISTRICT_CONTAINERS?.coast_village;
    if (!pool?.length) return 'fish_icebox';
    let total = 0;
    for (const [, w] of pool) total += w;
    let pick = rScaled * total;
    for (const [id, w] of pool) { pick -= w; if (pick <= 0) return id; }
    return pool[pool.length - 1][0];
  }

  function starterContainers(spawnU = COAST_SPAWN.u, spawnV = COAST_SPAWN.v, rand = Math.random) {
    if (!globalThis.IronLoot) return [];
    const presets = ['fish_icebox', 'broken_car', 'broken_truck'];
    const spots = [[310, 150, Math.PI * 0.25], [240, -175, -Math.PI * 0.25], [-190, 290, Math.PI * 0.25]];
    const out = [];
    for (let i = 0; i < presets.length; i++) {
      const w = world(spawnU + spots[i][0], spawnV + spots[i][1]);
      const pt = openPoint(w.x, w.y, 32);
      out.push(IronLoot.createContainerObject(presets[i], pt.x, pt.y, spots[i][2], null, rand));
    }
    return out;
  }

  function spawnContainersNear(x, y, spawnedSet, worldContainers) {
    if (!globalThis.IronLoot || !spawnedSet || !worldContainers) return;
    const gp = local(x, y);
    const c0 = Math.round(gp.u / CELL_U), r0 = Math.round(gp.v / CELL_V);
    for (let col = c0 - 2; col <= c0 + 2; col++) {
      for (let row = r0 - 2; row <= r0 + 2; row++) {
        const key = `${col},${row}`;
        if (spawnedSet.has(key)) continue;
        spawnedSet.add(key);
        const cu = col * CELL_U, cv = row * CELL_V;
        if (!insidePerimeter(cu, cv, 460)) continue;
        const dInfo = districtInfo(cu, cv);
        const roadU = isMainAvenueCol(col) ? 185 : 135;
        const roadV = isMainAvenueRow(row) ? 185 : 135;
        const rCount = hash2(col * 43.7 + 5, row * 73.1 - 9);
        const count = rCount < 0.28 ? 1 : rCount < 0.78 ? 2 : 3;
        for (let i = 0; i < count; i++) {
          const rType = hash2(col * 21.3 + i * 33.7, row * 57.9 - i * 27.1);
          const rSide = hash2(col * 65.1 - i * 17.3, row * 31.7 + i * 41.9);
          const rPos  = hash2(col * 81.7 + i * 59.3, row * 19.3 + i * 87.1);
          const typeId = pickDistrictContainer(dInfo.id, rType);
          const onVert = rSide < 0.5;
          const tu = onVert
            ? (rSide < 0.25 ? cu - CELL_U * 0.5 + roadU - 18 : cu + CELL_U * 0.5 - roadU + 18)
            : cu + (rPos - 0.5) * 440;
          const tv = onVert
            ? cv + (rPos - 0.5) * 400
            : (rSide < 0.75 ? cv - CELL_V * 0.5 + roadV - 18 : cv + CELL_V * 0.5 - roadV + 18);
          if (!insidePerimeter(tu, tv, 220)) continue;
          const spec = IronLoot.CONTAINER_TYPES[typeId];
          const rad = Math.max(26, Math.min(48, ((spec?.w || 32) * 0.5) + 8));
          const w = world(tu, tv);
          const pt = openPoint(w.x, w.y, rad);
          worldContainers.push(IronLoot.createContainerObject(typeId, pt.x, pt.y, onVert ? Math.PI * 0.25 : -Math.PI * 0.25));
        }
      }
    }
    if (worldContainers.length > 72) {
      worldContainers.sort((a, b) => (a.rockStageLoot ? -1e9 : Math.hypot(a.x - x, a.y - y)) - (b.rockStageLoot ? -1e9 : Math.hypot(b.x - x, b.y - y)));
      worldContainers.length = 54;
    }
  }

  const coastApi = {
    MAX_HALF_U, MAX_HALF_V, EXITS, ALL_EXITS, LANDMARKS, LANDMARK_ROLES, CITY_SPAWNS, SHIPWRECK, ROCK_STAGE, GRAND_CAFE, SEA_BOSS_ANCHOR,
    local, world, leftEdge, rightEdge, topEdge, bottomEdge, bayShoreV, shoreV, pickSpawn,
    createRunExits, getRunExits, setRunExits, isExitPassable, nearestLeverAt,
    checkExtraction, move, openPoint, direction, entry, rayClip, clearLine,
    districtAt, districtInfo, nearestLandmarkAt, starterTrailers, spawnTrailersNear,
    starterContainers, spawnContainersNear,
    drawGround, drawStructure, drawMinimap, drawFullCityMap
  };

  IronBattleMaps.maps.coast = {
    name: '해안 접경마을 (익스트랙션)',
    detail: '난이도 도심 70% · 가로 5분×세로 3분 · 좌측 상단 출발 · 6개 출구 중 3~4개 가동 · 20분 내 탈출 · 수산물/어업 전용',
    duration: 1200,
    extraction: true,
    salvage: { flounder_live: 24, fishing_rod: 22, marine_compass: 18, plate_u: 18, ifak: 18 }
  };
  IronBattleMaps.coast = coastApi;
})();
