/* Handcrafted Real-City-Inspired Extraction Metropolis ('구도심 중심가'):
 * - Scale: 5 min wide (54,000u) x 10 min tall (108,000u) at base vehicle speed (180u/s)
 * - Non-square organic real-city silhouette (inspired by Manhattan + Seoul river/ridge contour)
 * - Deterministic chunk-streamed city blocks (O(1) memory & 60 FPS) with drivable alleys,
 *   2 diagonal historic avenues, burning wrecked cars (illuminating night fog!), and flaming oil drums
 * - 20 fixed functional landmarks (약국, 경찰서, 식당, 병원, 은행, 주유소, 군수창고) placed strictly
 *   in deep inner/mid districts — NEVER near the 3 outer extraction exits!
 * - Sealed perimeter barricade wall with EXACTLY 3 open highway extraction exits (drive through to extract!)
 * - Zoomed local tactical radar + toggleable [M] Full-City Tactical Map overlay
 */
(() => {
  'use strict';
  const S = Math.SQRT1_2, EPS = 0.01, TAU = Math.PI * 2;
  const local = (x, y) => ({ u: (x - y) * S, v: (x + y) * S });
  const world = (u, v) => ({ x: (v + u) * S, y: (v - u) * S });

  // 5 minutes wide (54,000u) x 10 minutes tall (108,000u) at 180u/s base vehicle speed!
  const MAX_HALF_U = 27000;
  const MAX_HALF_V = 54000;
  const CELL_U = 1100;
  const CELL_V = 1000;

  function hash2(a, b) {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  // =========================================================================
  // 1. ORGANIC NON-SQUARE REAL-CITY BOUNDARY (Manhattan + Seoul River Contour)
  // =========================================================================
  function leftEdge(v) {
    const t = Math.max(-1, Math.min(1, v / MAX_HALF_V)); // -1 (north) -> +1 (south)
    // Narrower mountainous north, wide western dining/station districts, SW industrial cove, tapered south
    const base = -23800 - 3400 * Math.cos(t * 2.15) + 4600 * t * t;
    const wave = 1900 * Math.sin(t * 5.2 + 0.5) - 1100 * Math.sin(t * 9.1 - 0.8);
    return Math.round(Math.max(-MAX_HALF_U, Math.min(-11500, base + wave)));
  }

  function rightEdge(v) {
    const t = Math.max(-1, Math.min(1, v / MAX_HALF_V));
    // Sweeping East River / Han River shoreline curving out at Midtown & East River Bridgehead
    const base = 23600 + 3600 * Math.cos(t * 2.05 - 0.25) - 4800 * t * t;
    const wave = 2100 * Math.sin(t * 4.4 - 0.4) + 1200 * Math.cos(t * 8.3 + 0.6);
    return Math.round(Math.min(MAX_HALF_U, Math.max(11500, base + wave)));
  }

  function topEdge(u) {
    const t = Math.max(-1, Math.min(1, u / MAX_HALF_U));
    return Math.round(-MAX_HALF_V + 2400 * t * t + 1400 * Math.sin(t * 4.2 + 0.4));
  }

  function bottomEdge(u) {
    const t = Math.max(-1, Math.min(1, u / MAX_HALF_U));
    return Math.round(MAX_HALF_V - 2600 * t * t - 1300 * Math.cos(t * 3.8 - 0.3));
  }

  // =========================================================================
  // 2. 13 PERIMETER EXTRACTION EXITS (6~8 RANDOM ACTIVE PER RUN, BIASED FAR FROM SPAWN!)
  // =========================================================================
  const EXIT_HALF = 250; // 500u wide open highway gate corridor!
  const EXIT_DEFS = [
    // North edge (3)
    { id: 'exit_n_west',  name: '북서 철교 톨게이트',     short: '북서 철교',    dir: 'north', u: -13200, v: topEdge(-13200),    inU: 0,  inV: 1,  lvDu:  950, lvDv: 3200 },
    { id: 'exit_nw',      name: '북서 고속도로 톨게이트', short: '북서 톨게이트', dir: 'north', u: -4400,  v: topEdge(-4400),     inU: 0,  inV: 1,  lvDu: -950, lvDv: 3400 },
    { id: 'exit_ne',      name: '북동 외곽 인터체인지',   short: '북동 IC',      dir: 'north', u: 9400,   v: topEdge(9400),      inU: 0,  inV: 1,  lvDu: -900, lvDv: 3300 },
    // East edge (4)
    { id: 'exit_e_north', name: '동북 강변 고가도로',     short: '동북 고가',    dir: 'east',  u: rightEdge(-26000), v: -26000, inU: -1, inV: 0,  lvDu: -3300, lvDv:  950 },
    { id: 'exit_e_cargo', name: '동부 화물 부두 게이트',  short: '동부 부두',    dir: 'east',  u: rightEdge(-9000),  v: -9000,  inU: -1, inV: 0,  lvDu: -3200, lvDv: -900 },
    { id: 'exit_east',    name: '동부 강변 대교',         short: '동부 대교',    dir: 'east',  u: rightEdge(6000),   v: 6000,   inU: -1, inV: 0,  lvDu: -3400, lvDv:  950 },
    { id: 'exit_se',      name: '동남 해안 우회도로',     short: '동남 우회로',  dir: 'east',  u: rightEdge(28000),  v: 28000,  inU: -1, inV: 0,  lvDu: -3300, lvDv: -950 },
    // South edge (3)
    { id: 'exit_sw',      name: '남서 공단 물류 게이트',  short: '남서 게이트',  dir: 'south', u: -11000, v: bottomEdge(-11000), inU: 0,  inV: -1, lvDu:  950, lvDv: -3300 },
    { id: 'exit_south',   name: '남부 외곽 터널',         short: '남부 터널',    dir: 'south', u: 2200,   v: bottomEdge(2200),   inU: 0,  inV: -1, lvDu: -950, lvDv: -3400 },
    { id: 'exit_s_east',  name: '남동 철도 건널목',       short: '남동 건널목',  dir: 'south', u: 12400,  v: bottomEdge(12400),  inU: 0,  inV: -1, lvDu: -900, lvDv: -3200 },
    // West edge (3)
    { id: 'exit_w_north', name: '서북 산악 터널',         short: '서북 터널',    dir: 'west',  u: leftEdge(-25000),  v: -25000, inU: 1,  inV: 0,  lvDu:  3300, lvDv:  950 },
    { id: 'exit_w_mid',   name: '서부 외곽 고가램프',     short: '서부 램프',    dir: 'west',  u: leftEdge(-1000),   v: -1000,  inU: 1,  inV: 0,  lvDu:  3400, lvDv: -950 },
    { id: 'exit_w_south', name: '서남 산업단지 외곽로',   short: '서남 외곽로',  dir: 'west',  u: leftEdge(24000),   v: 24000,  inU: 1,  inV: 0,  lvDu:  3300, lvDv: -950 }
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
  function setRunExits(list) {
    if (Array.isArray(list) && list.length) runExits = list;
  }

  function nearestExitDist(u, v) {
    let best = Infinity;
    for (const ex of ALL_EXITS) {
      const d = Math.hypot(u - ex.u, v - ex.v);
      if (d < best) best = d;
    }
    return best;
  }

  // Test if (u, v) is aligned inside one of the currently PASSABLE open extraction corridors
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

  // Returns the Exit object when player drives outside the perimeter through a PASSABLE exit gate!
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

  // Clamp coordinates strictly inside the organic city perimeter (allowing passage ONLY at currently passable exits!)
  function clampToCity(u, v, r, allowExit = false) {
    let cu = u, cv = v;
    const ex = allowExit ? activeExitAt(u, v, r * 0.45) : null;
    const l = leftEdge(cv) + r;
    const ri = rightEdge(cv) - r;
    const t = topEdge(cu) + r;
    const b = bottomEdge(cu) - r;

    if (ex?.dir === 'north') {
      cu = Math.max(ex.u - ex.half + r, Math.min(ex.u + ex.half - r, cu));
      cv = Math.max(ex.v - 340, Math.min(b, cv));
    } else if (ex?.dir === 'south') {
      cu = Math.max(ex.u - ex.half + r, Math.min(ex.u + ex.half - r, cu));
      cv = Math.max(t, Math.min(ex.v + 340, cv));
    } else if (ex?.dir === 'east') {
      cv = Math.max(ex.v - ex.half + r, Math.min(ex.v + ex.half - r, cv));
      cu = Math.max(l, Math.min(ex.u + 340, cu));
    } else if (ex?.dir === 'west') {
      cv = Math.max(ex.v - ex.half + r, Math.min(ex.v + ex.half - r, cv));
      cu = Math.max(ex.u - 340, Math.min(ri, cu));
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
  // 3. 5 RANDOM CITY SPAWN POINTS + 7+ THEMED URBAN DISTRICTS + COLLAPSED DEPT STORE
  // =========================================================================
  const CITY_SPAWNS = [
    { id: 'spawn_park',       col: 0,  row: 0,   name: '중앙 분수 공원',     district: '공원',     hull: -Math.PI / 2 },
    { id: 'spawn_crossroads', col: -4, row: 0,   name: '도심 대사거리',      district: '사거리',   hull: 0 },
    { id: 'spawn_villa',      col: -8, row: -14, name: '서북 빌라촌 공터',   district: '빌라촌',   hull: Math.PI / 4 },
    { id: 'spawn_commercial', col: 6,  row: -6,  name: '상업구역 네온 로터리', district: '상업구역', hull: Math.PI * 0.75 },
    { id: 'spawn_factory',    col: -2, row: 18,  name: '남부 공장 하역장',   district: '공장구역', hull: -Math.PI / 2 }
  ].map(sp => {
    const u = sp.col * CELL_U, v = sp.row * CELL_V;
    return { ...sp, u, v, ...world(u, v) };
  });
  const SPAWN_BY_CELL = new Map(CITY_SPAWNS.map(sp => [`${sp.col},${sp.row}`, sp]));

  function pickSpawn(rand = Math.random) {
    return CITY_SPAWNS[Math.floor(rand() * CITY_SPAWNS.length)];
  }

  // Collapsed-Wall Drive-Through Department Store ('센트럴 그랜드 백화점')
  // Occupies 2x2 city block (col 4..5, row -4..-3) — normally indoor-only, but 2 massive collapsed wall breaches let the armored car drive straight INSIDE!
  const DEPT_STORE = (() => {
    const u = 4.5 * CELL_U, v = -3.5 * CELL_V; // (4950, -3500)
    const halfU = 740, halfV = 640, wt = 34;
    const breachS = 148, breachW = 145; // ~296u wide South breach & ~290u wide West breach!
    const padU = u, padV = v - 10;      // Interactive luxury atrium raid pad RIGHT INSIDE the store!
    // Segmented exterior wall AABBs leaving 2 wide drivable collapsed breaches (South & West) + 2 small interior luxury showcase islands!
    const walls = [
      // Intact North wall
      { id: 'dept_w_n',  kind: 'deptWall', u, v: v - halfV + wt * 0.5, halfU, halfV: wt * 0.5, height: 176 },
      // Intact East wall
      { id: 'dept_w_e',  kind: 'deptWall', u: u + halfU - wt * 0.5, v, halfU: wt * 0.5, halfV, height: 176 },
      // South wall (split by wide collapsed breach at center u!)
      { id: 'dept_w_sl', kind: 'deptWall', u: u - (halfU + breachS) * 0.5, v: v + halfV - wt * 0.5, halfU: (halfU - breachS) * 0.5, halfV: wt * 0.5, height: 176, breachEnd: 'right' },
      { id: 'dept_w_sr', kind: 'deptWall', u: u + (halfU + breachS) * 0.5, v: v + halfV - wt * 0.5, halfU: (halfU - breachS) * 0.5, halfV: wt * 0.5, height: 176, breachEnd: 'left' },
      // West wall (split by wide collapsed breach at center v!)
      { id: 'dept_w_wt', kind: 'deptWall', u: u - halfU + wt * 0.5, v: v - (halfV + breachW) * 0.5, halfU: wt * 0.5, halfV: (halfV - breachW) * 0.5, height: 176, breachEnd: 'bottom' },
      { id: 'dept_w_wb', kind: 'deptWall', u: u - halfU + wt * 0.5, v: v + (halfV + breachW) * 0.5, halfU: wt * 0.5, halfV: (halfV - breachW) * 0.5, height: 176, breachEnd: 'top' },
      // 2 Interior Luxury Showcase Counters (plenty of drivable aisle space around them!)
      { id: 'dept_cnt_ne', kind: 'deptCounter', u: u + 310, v: v - 250, halfU: 135, halfV: 58, height: 34, label: '가전관' },
      { id: 'dept_cnt_se', kind: 'deptCounter', u: u + 320, v: v + 245, halfU: 130, halfV: 56, height: 34, label: '명품관' }
    ].map(w => ({ ...w, ...world(w.u, w.v) }));
    const cells = new Set(['4,-4', '5,-4', '4,-3', '5,-3']);
    return {
      id: 'lm_dept_central', type: 'department', name: '센트럴 그랜드 백화점',
      kind: 'department_store', u, v, halfU, halfV, wt, breachS, breachW, height: 180,
      ...world(u, v), padU, padV, padR: 155, pad: world(padU, padV),
      walls, cells
    };
  })();

  function insideDeptStore(u, v, pad = 0) {
    return Math.abs(u - DEPT_STORE.u) <= DEPT_STORE.halfU + pad &&
           Math.abs(v - DEPT_STORE.v) <= DEPT_STORE.halfV + pad;
  }

  function districtInfo(u, v) {
    if (insideDeptStore(u, v, 90)) return { id: 'department', name: '센트럴 백화점 (붕괴 돌파구)', theme: 'commercial' };
    if (Math.hypot(u, v) <= 780) return { id: 'park', name: '중앙 분수 공원', theme: 'park' };
    if (Math.hypot(u - (-4400), v - 0) <= 760) return { id: 'crossroads', name: '도심 대사거리', theme: 'crossroads' };
    // Check if right on any major 4-way arterial crossroads!
    const nearestCol = Math.round((u + CELL_U * 0.5) / CELL_U);
    const nearestRow = Math.round((v + CELL_V * 0.5) / CELL_V);
    const ix = nearestCol * CELL_U - CELL_U * 0.5, iy = nearestRow * CELL_V - CELL_V * 0.5;
    if (isMainAvenueCol(nearestCol) && isMainAvenueRow(nearestRow) && Math.hypot(u - ix, v - iy) <= 290) {
      return { id: 'crossroads', name: '도심 대사거리', theme: 'crossroads' };
    }
    if (nearestExitDist(u, v) < 10500) return { id: 'outskirts', name: '외곽 봉쇄 완충지대', theme: 'outskirts' };
    // 1) 남부 공장구역
    if (v >= 11500) return { id: 'industrial', name: '공장구역 · 구공단 물류지구', theme: 'industrial' };
    // 2) 북부·동북 주거구역 (아파트 단지)
    if (v <= -17500 && u >= -4500) return { id: 'residential', name: '주거구역 · 아파트 단지', theme: 'residential' };
    // 3) 서북 빌라촌 (저층 주택가)
    if (u <= -4500 && v <= 2000) return { id: 'villa', name: '빌라촌 · 저층 주택가', theme: 'villa' };
    // 4) 서남 골목길 (뒷골목 먹자골목)
    if (u <= -2500 && v > 2000 && v < 11500) return { id: 'alley', name: '골목길 · 뒷골목 상가', theme: 'alley' };
    // 5) 동부·중앙 상업구역 (네온 중심가 + 백화점 일대)
    if (u >= 1500 && v > -17500 && v < 11500) return { id: 'commercial', name: '상업구역 · 네온 중심가', theme: 'commercial' };
    // 6) 도심 중앙 주거·상업 혼합
    return { id: 'residential', name: '구도심 주거·상가구역', theme: 'residential' };
  }

  // Two sweeping diagonal avenues cutting across the city (like Broadway in Manhattan!)
  // Returns perpendicular distance to nearest diagonal arterial corridor
  function diagonalDist(u, v) {
    // Diagonal 1: NW (-16000, -34000) -> Center (0, 0) -> SE (+14000, +30000)
    const d1 = Math.abs(u * 0.89 - v * 0.45);
    // Diagonal 2: SW (-18000, +18000) -> Midtown (+4000, -14000)
    const d2 = Math.abs((u + 7000) * 0.82 + (v - 2000) * 0.57);
    return Math.min(d1, d2);
  }

  // Main arterial highway corridors leading cleanly to the 3 exits & through central downtown
  function isMainAvenueCol(col) { return col === 0 || col === -4 || col % 6 === 0; }
  function isMainAvenueRow(row) { return row === 0 || row === 6 || row % 7 === 0; }

  // =========================================================================
  // 4. 20 HANDCRAFTED FUNCTIONAL LANDMARK BUILDINGS (FAR FROM ALL 3 EXITS!)
  // =========================================================================
  const LANDMARK_ROLES = {
    pharmacy: {
      roleName: '약국', icon: '+', color: '#66f0a8', roof: '#46615c', wall: '#2e4541', trim: '#66f0a8',
      sign: '#9effca', neon: '#45f59c', winCol: '#aef7d4', raidTime: 3.5, alarm: 0,
      hint: '체력 회복 · 재생 · 의료 회수품'
    },
    police: {
      roleName: '경찰서', icon: '★', color: '#5ea8ff', roof: '#3c4d66', wall: '#263347', trim: '#74b2ff',
      sign: '#a6d2ff', neon: '#4598ff', winCol: '#9ccbff', raidTime: 4.5, alarm: 2,
      hint: '부착물 레벨업 · 화력 버프 (경보!)'
    },
    restaurant: {
      roleName: '식당', icon: '◈', color: '#ffad5c', roof: '#664a3d', wall: '#4a342a', trim: '#ffb566',
      sign: '#ffd89e', neon: '#ff9a3d', winCol: '#ffd894', raidTime: 3.5, alarm: 0,
      hint: '체력·최대체력 증가 · 이속/승무원 버프'
    },
    hospital: {
      roleName: '병원', icon: '✚', color: '#ff6b81', roof: '#6a7a82', wall: '#47555c', trim: '#e0eef2',
      sign: '#ff8a9b', neon: '#ff3b58', winCol: '#c8f2ff', raidTime: 4.5, alarm: 1,
      hint: '체력 100% 완치 · 방벽 · 희귀 회수품'
    },
    bank: {
      roleName: '은행 금고', icon: '$', color: '#ffd859', roof: '#4f5561', wall: '#323742', trim: '#f0c860',
      sign: '#ffe68a', neon: '#ffcc3d', winCol: '#ffe9a8', raidTime: 5.0, alarm: 3,
      hint: '초대량 크레딧 · 금고 회수품 (강력 경보!)'
    },
    gas: {
      roleName: '주유소 · 정비소', icon: '⚡', color: '#ffe066', roof: '#5c523c', wall: '#3f3829', trim: '#f5c445',
      sign: '#ffe585', neon: '#ffbe30', winCol: '#ffdf85', raidTime: 3.5, alarm: 0,
      hint: '부스터 쿨 대폭 단축 · 이속 · 강화 강판'
    },
    depot: {
      roleName: '군수 창고', icon: '▣', color: '#c49eff', roof: '#4c465c', wall: '#332f40', trim: '#b894ff',
      sign: '#dec7ff', neon: '#a678ff', winCol: '#d1baff', raidTime: 4.5, alarm: 2,
      hint: '부착물 레벨업 · 군수 회수품 (경보!)'
    },
    department: {
      roleName: '붕괴 백화점', icon: '❖', color: '#ff70d9', roof: '#485266', wall: '#2d3647', trim: '#ff96e3',
      sign: '#ffc2f0', neon: '#ff52d4', winCol: '#99f0ff', raidTime: 4.5, alarm: 2,
      hint: '무너진 벽 진입 · 명품/가전 고가품 (경보!)'
    }
  };

  // Fixed curated placements strictly in inner & mid-downtown blocks (ALL >= 15,000u away from all 3 exits!)
  const LANDMARK_DEFS = [
    // Near-Center Core (reachable within 20~60s of spawn so players immediately experience landmark roles!)
    { id: 'lm_pharm_central', col: 2,  row: -2, type: 'pharmacy',   name: '중앙 온누리 약국' },
    { id: 'lm_diner_central', col: -2, row: -2, type: 'restaurant', name: '종로 24시 국밥집' },
    { id: 'lm_police_hq',     col: -3, row: 2,  type: 'police',     name: '중부 경찰서 본청' },
    { id: 'lm_gas_south',     col: 3,  row: 3,  type: 'gas',        name: '시청앞 24시 정비소' },

    // Midtown Financial District (North-Center — High Risk / Huge Reward!)
    { id: 'lm_bank_iron',     col: 1,  row: -9,  type: 'bank',       name: '아이언 중앙은행' },
    { id: 'lm_bank_tower',    col: -5, row: -15, type: 'bank',       name: '미드타운 금고타워' },
    { id: 'lm_police_mid',    col: 5,  row: -13, type: 'police',     name: '북부 광역수사대' },
    { id: 'lm_hosp_mid',      col: 9,  row: -10, type: 'hospital',   name: '성모 중앙병원' },
    { id: 'lm_pharm_mid',     col: -2, row: -22, type: 'pharmacy',   name: '북부 대학 약국' },
    { id: 'lm_diner_mid',     col: 4,  row: -20, type: 'restaurant', name: '미드타운 심야식당' },

    // Western Dining & Market Quarter (West-Center)
    { id: 'lm_diner_west',    col: -9,  row: -5, type: 'restaurant', name: '먹자골목 본점 식당' },
    { id: 'lm_pharm_west',    col: -12, row: 4,  type: 'pharmacy',   name: '서부 역전 약국' },
    { id: 'lm_depot_west',    col: -14, row: -11,type: 'depot',      name: '서부 군수 보급창' },
    { id: 'lm_gas_west',      col: -10, row: 12, type: 'gas',        name: '서부 화물 주유소' },

    // Eastern Civic & Medical Zone (kept well west of East River Bridge exit at u≈25800!)
    { id: 'lm_hosp_east',     col: 10, row: -2,  type: 'hospital',   name: '동부 응급의료센터' },
    { id: 'lm_diner_east',    col: 8,  row: 9,   type: 'restaurant', name: '강변 기사식당' },
    { id: 'lm_pharm_south',   col: -4, row: 15,  type: 'pharmacy',   name: '남부 시장 약국' },

    // Southern Industrial & Rail Yard (kept well north of South Tunnel exit at v≈52800!)
    { id: 'lm_bank_south',    col: 3,  row: 18,  type: 'bank',       name: '물류단지 신협금고' },
    { id: 'lm_depot_south',   col: -7, row: 22,  type: 'depot',      name: '제2 군수 물류창고' },
    { id: 'lm_police_south',  col: 6,  row: 25,  type: 'police',     name: '남부 기동타격대' }
  ];

  const LANDMARK_BY_CELL = new Map();
  const LANDMARKS = LANDMARK_DEFS.map(def => {
    const role = LANDMARK_ROLES[def.type];
    const u = def.col * CELL_U, v = def.row * CELL_V;
    const halfU = 335, halfV = 268;
    const padU = u, padV = v + halfV + 108; // Curbside interactive raid zone on the street directly in front!
    const lm = {
      ...def,
      role,
      kind: 'landmark',
      u, v, halfU, halfV,
      height: def.type === 'bank' ? 226 : def.type === 'hospital' ? 206 : def.type === 'police' ? 178 : def.type === 'depot' ? 154 : 146,
      ...world(u, v),
      padU, padV, padR: 128,
      pad: world(padU, padV)
    };
    LANDMARK_BY_CELL.set(`${def.col},${def.row}`, lm);
    return lm;
  });

  LANDMARKS.push({ ...DEPT_STORE, role: LANDMARK_ROLES.department });

  // =========================================================================
  // 5. DETERMINISTIC CHUNK STREAMER (O(1) Buildings, Alleys, Burning Wrecks, Drums!)
  // =========================================================================
  const chunkCache = new Map();
  const MAX_CHUNKS = 240;

  function paletteFor(theme, seed) {
    if (theme === 'commercial' || theme === 'finance') return {
      roof: '#3a4b5c', wall: '#253342', trim: '#72b0c9', winCol: '#8ce2ff', neon: seed > 0.45 ? '#54d8ff' : '#ff66d4'
    };
    if (theme === 'alley' || theme === 'dining') return {
      roof: '#594542', wall: '#3d2e2c', trim: '#d98f55', winCol: '#ffd891', neon: seed > 0.35 ? '#ff7c3a' : '#ff5cc2'
    };
    if (theme === 'villa') return {
      roof: seed > 0.5 ? '#7c483d' : '#4a5a6e', wall: '#544943', trim: '#d4be9b', winCol: '#ffe29c', neon: null
    };
    if (theme === 'residential') return {
      roof: '#555d69', wall: '#3a404a', trim: '#9aa8b8', winCol: '#f2e0a8', neon: null
    };
    if (theme === 'industrial') return {
      roof: '#52514a', wall: '#383833', trim: '#c7a44a', winCol: '#d6c27a', neon: null
    };
    if (theme === 'outskirts') return {
      roof: '#454346', wall: '#2e2d32', trim: '#74727a', winCol: '#9a8e72', neon: null
    };
    return {
      roof: seed > 0.5 ? '#4c525e' : '#584e4c',
      wall: seed > 0.5 ? '#323742' : '#3d3535',
      trim: seed > 0.5 ? '#8b97ab' : '#b59978',
      winCol: '#f2cc80',
      neon: seed > 0.72 ? '#ff5ed6' : null
    };
  }

  function pickArchetype(theme, r1, r2, halfU, halfV) {
    const small = halfU < 115 || halfV < 95;
    if (theme === 'commercial' || theme === 'finance') {
      if (small) return r2 < 0.55 ? 'kiosk' : 'terrace';
      return r1 < 0.34 ? 'skyscraper' : r1 < 0.68 ? 'terrace' : r1 < 0.90 ? 'kiosk' : 'apartment';
    }
    if (theme === 'villa') {
      // Cozy low-rise pitched-gable villa neighborhood!
      return r1 < 0.76 ? 'gable' : r1 < 0.92 ? 'kiosk' : 'apartment';
    }
    if (theme === 'alley' || theme === 'dining') {
      // Dense low-rise neon back-alley shops & snack bars!
      return r1 < 0.54 ? 'kiosk' : r1 < 0.80 ? 'gable' : 'terrace';
    }
    if (theme === 'residential') {
      // Neat mid/high-rise apartment complexes!
      if (small) return r2 < 0.5 ? 'gable' : 'kiosk';
      return r1 < 0.64 ? 'apartment' : r1 < 0.84 ? 'terrace' : 'gable';
    }
    if (theme === 'industrial') {
      return r1 < 0.68 ? 'warehouse' : r1 < 0.86 ? 'kiosk' : 'apartment';
    }
    if (theme === 'outskirts') {
      return r1 < 0.42 ? 'gable' : r1 < 0.74 ? 'kiosk' : 'warehouse';
    }
    if (small) return r2 < 0.48 ? 'kiosk' : 'gable';
    return r1 < 0.20 ? 'skyscraper' : r1 < 0.38 ? 'kiosk' : r1 < 0.56 ? 'gable' : r1 < 0.74 ? 'terrace' : r1 < 0.88 ? 'apartment' : 'warehouse';
  }

  function archStyle(arch, pal, seed) {
    const s2 = hash2(seed * 41.3 + 7, seed * 19.7 - 3);
    if (arch === 'kiosk') {
      const awning = s2 < 0.33 ? '#d94c4c' : s2 < 0.66 ? '#3988cc' : '#3ca868';
      return { height: 70 + s2 * 26, roof: '#5a606c', wall: '#3c424d', trim: awning, winCol: '#ffe294', neon: s2 > 0.35 ? awning : '#ffae52', accent: awning };
    }
    if (arch === 'gable') {
      const roofCol = s2 < 0.34 ? '#9e473c' : s2 < 0.67 ? '#3d617a' : '#4a6b4e';
      const wallCol = s2 < 0.5 ? '#594c43' : '#4a4e57';
      return { height: 106 + s2 * 42, roof: roofCol, wall: wallCol, trim: '#cbb694', winCol: '#ffe19c', neon: null, accent: roofCol };
    }
    if (arch === 'warehouse') {
      const saw = s2 > 0.48;
      return { height: 96 + s2 * 38, roof: saw ? '#5c646d' : '#4c5966', wall: '#353c45', trim: '#c79e4e', winCol: '#b8e0f5', neon: null, sawtooth: saw };
    }
    if (arch === 'terrace') {
      const accent = s2 < 0.5 ? '#e08b4a' : '#48b5a3';
      return { height: 138 + s2 * 60, roof: '#4e5663', wall: '#343b47', trim: accent, winCol: '#ffdca0', neon: accent, accent };
    }
    if (arch === 'apartment') {
      return { height: 168 + s2 * 70, roof: pal.roof, wall: pal.wall, trim: pal.trim, winCol: pal.winCol, neon: s2 > 0.7 ? pal.neon : null, waterTower: s2 > 0.35 };
    }
    // skyscraper (dramatic towering stepped glass tower dwarfing humans & vehicles!)
    const glass = s2 < 0.5 ? '#2b475e' : '#2f3d57';
    const glassHi = s2 < 0.5 ? '#6ad4f5' : '#ffd87a';
    return { height: 252 + s2 * 96, roof: '#364d63', wall: glass, trim: glassHi, winCol: glassHi, neon: glassHi, helipad: s2 > 0.5, spire: s2 <= 0.5 };
  }

  function makeSubBldg(id, u0, v0, u1, v1, theme, pal, seed) {
    const u = (u0 + u1) * 0.5, v = (v0 + v1) * 0.5;
    const halfU = (u1 - u0) * 0.5, halfV = (v1 - v0) * 0.5;
    if (halfU < 70 || halfV < 65) return null;
    const rA = hash2(u * 0.017 + seed * 31, v * 0.013 - 9);
    const rB = hash2(v * 0.019 + 5, u * 0.011 + seed * 17);
    const arch = pickArchetype(theme, rA, rB, halfU, halfV);
    const st = archStyle(arch, pal, seed + rA * 0.7);
    return {
      id, kind: 'building', arch, u, v, halfU, halfV, height: Math.round(st.height),
      ...world(u, v),
      roof: st.roof, wall: st.wall, trim: st.trim, winCol: st.winCol, neon: st.neon,
      accent: st.accent || st.trim, sawtooth: !!st.sawtooth, waterTower: !!st.waterTower,
      helipad: !!st.helipad, spire: !!st.spire, seed: seed + rA
    };
  }

  function buildChunk(col, row) {
    const key = `${col},${row}`;
    const cached = chunkCache.get(key);
    if (cached) return cached;

    const cu = col * CELL_U, cv = row * CELL_V;
    const chunk = { col, row, cu, cv, buildings: [], wrecks: [], fires: [], lamps: [], parks: [], lots: [] };

    // Outside city perimeter? Keep chunk empty (walls handled by clampToCity & drawGround perimeter!)
    if (!insidePerimeter(cu, cv, 160)) {
      if (chunkCache.size >= MAX_CHUNKS) chunkCache.delete(chunkCache.keys().next().value);
      chunkCache.set(key, chunk);
      return chunk;
    }

    const r1 = hash2(col * 1.37 + 11, row * 2.13 - 7);
    const r2 = hash2(col * 3.71 - 19, row * 1.91 + 23);
    const r3 = hash2(col * 5.29 + 31, row * 4.17 - 13);
    const distInfo = districtInfo(cu, cv);
    const isOutskirts = distInfo.theme === 'outskirts';
    const nearExit = nearestExitDist(cu, cv) < 2600;
    const lm = LANDMARK_BY_CELL.get(key);

    // Street margins on each side of the cell (extra-wide along main arterial avenues!)
    const roadU = isMainAvenueCol(col) ? 210 : 145;
    const roadV = isMainAvenueRow(row) ? 210 : 145;
    const lotU0 = cu - CELL_U * 0.5 + roadU, lotU1 = cu + CELL_U * 0.5 - roadU;
    const lotV0 = cv - CELL_V * 0.5 + roadV, lotV1 = cv + CELL_V * 0.5 - roadV;

    // 1) All 5 Spawn Plazas, Collapsed-Wall Department Store (2x2), and Exit Highway Corridors
    const spawnHere = SPAWN_BY_CELL.get(key);
    const inPlaza = !!spawnHere;
    const inDept = DEPT_STORE.cells.has(key);
    const inDiag = !lm && !inPlaza && !inDept && diagonalDist(cu, cv) < 420;
    const onExitCorridor = ALL_EXITS.some(ex =>
      (ex.dir === 'north' && Math.abs(cu - ex.u) < 620 && cv < ex.v + 2400) ||
      (ex.dir === 'south' && Math.abs(cu - ex.u) < 620 && cv > ex.v - 2400) ||
      (ex.dir === 'east'  && Math.abs(cv - ex.v) < 620 && cu > ex.u - 2400) ||
      (ex.dir === 'west'  && Math.abs(cv - ex.v) < 620 && cu < ex.u + 2400)
    );

    if (inDept) {
      // Collapsed-Wall Drive-Through Department Store occupies cells (4..5, -4..-3)!
      // Register its visual structure & bright skylight/breach flares once on anchor cell (4,-4).
      if (col === 4 && row === -4) {
        chunk.deptStore = DEPT_STORE;
        // Bright interior skylight illumination pools & breach warning flares!
        for (const [du, dv, rad] of [[0, 0, 310], [-280, -210, 220], [280, -210, 220], [-280, 210, 220], [280, 210, 220]]) {
          const lp = world(DEPT_STORE.u + du, DEPT_STORE.v + dv);
          chunk.lamps.push({ u: DEPT_STORE.u + du, v: DEPT_STORE.v + dv, radius: rad, ...lp });
        }
        // Breach flares framing both collapsed wall vehicle entry gaps (South & West!)
        for (const [du, dv, s] of [
          [-DEPT_STORE.breachS - 14, DEPT_STORE.halfV + 34, 0.2],
          [DEPT_STORE.breachS + 14,  DEPT_STORE.halfV + 34, 0.5],
          [-DEPT_STORE.halfU - 34, -DEPT_STORE.breachW - 14, 0.7],
          [-DEPT_STORE.halfU - 34,  DEPT_STORE.breachW + 14, 0.9]
        ]) {
          chunk.fires.push({ u: DEPT_STORE.u + du, v: DEPT_STORE.v + dv, kind: 'flare', seed: s, r: 235, ...world(DEPT_STORE.u + du, DEPT_STORE.v + dv) });
        }
      }
    } else if (lm) {
      // Dedicated Functional Landmark Building + open curbside raid bay on south face!
      chunk.lots.push({ u0: lm.u - lm.halfU - 26, v0: lm.v - lm.halfV - 26, u1: lm.u + lm.halfU + 26, v1: lm.v + lm.halfV + 26, theme: distInfo.theme });
      chunk.buildings.push(lm);
      // Warm flanking streetlamps / fire drums beside landmark corners
      chunk.lamps.push({ u: lm.u - lm.halfU - 45, v: lm.v + lm.halfV + 30, ...world(lm.u - lm.halfU - 45, lm.v + lm.halfV + 30), radius: 175 });
      chunk.lamps.push({ u: lm.u + lm.halfU + 45, v: lm.v + lm.halfV + 30, ...world(lm.u + lm.halfU + 45, lm.v + lm.halfV + 30), radius: 175 });
    } else if (inPlaza) {
      // Any of the 5 Random Spawn Plazas: 4 warm corner braziers/barrels & completely open center spawn!
      const su = spawnHere.u, sv = spawnHere.v;
      const fireKindA = spawnHere.id === 'spawn_crossroads' ? 'flare' : 'brazier';
      const fireKindB = spawnHere.id === 'spawn_factory' ? 'barrel' : (spawnHere.id === 'spawn_commercial' ? 'flare' : 'barrel');
      for (const [du, dv, k, s] of [[-320, -280, fireKindA, 0.2], [320, -280, fireKindB, 0.4], [-320, 280, fireKindB, 0.6], [320, 280, fireKindA, 0.8]]) {
        chunk.fires.push({ u: su + du, v: sv + dv, kind: k, seed: s, r: 265, ...world(su + du, sv + dv) });
      }
      chunk.lamps.push({ u: su, v: sv, radius: 260, ...world(su, sv) });
    } else if (!onExitCorridor && !inDiag && insidePerimeter(cu, cv, 680)) {
      const pal = paletteFor(distInfo.theme, r1);
      // District-specific open space rate (Residential & Park-rich zones have pocket parks/playgrounds; Industrial has loading yards; Alleys & Villa are denser!)
      const openChance = isOutskirts ? 0.36
        : distInfo.theme === 'industrial' ? 0.24
        : distInfo.theme === 'residential' ? 0.20
        : distInfo.theme === 'villa' ? 0.12
        : distInfo.theme === 'alley' ? 0.08
        : 0.14;
      if (r1 < openChance) {
        if (!isOutskirts && distInfo.theme === 'industrial') {
          chunk.parks.push({ u0: lotU0, v0: lotV0, u1: lotU1, v1: lotV1, kind: 'factory_yard' });
        } else if (!isOutskirts && distInfo.theme === 'residential' && r2 > 0.5) {
          chunk.parks.push({ u0: lotU0, v0: lotV0, u1: lotU1, v1: lotV1, kind: 'playground' });
        } else if (!isOutskirts && r2 < 0.6) {
          chunk.parks.push({ u0: lotU0, v0: lotV0, u1: lotU1, v1: lotV1, kind: 'park' });
        } else {
          chunk.parks.push({ u0: lotU0, v0: lotV0, u1: lotU1, v1: lotV1, kind: 'lot' });
        }
      } else {
        // Subdivide city block with DRIVABLE ALLEYWAYS (larger human-scale building footprints while keeping alleys >= 168u!)
        const alleyW = distInfo.theme === 'alley' ? 168 : distInfo.theme === 'villa' ? 176 : distInfo.theme === 'industrial' ? 200 : 188;
        const pad = distInfo.theme === 'alley' ? 8 : 12;
        const bu0 = lotU0 + pad, bu1 = lotU1 - pad, bv0 = lotV0 + pad, bv1 = lotV1 - pad;
        const midU = (bu0 + bu1) * 0.5 + (r2 - 0.5) * 60;
        const midV = (bv0 + bv1) * 0.5 + (r3 - 0.5) * 50;
        const layout = (distInfo.theme === 'alley' || distInfo.theme === 'villa')
          ? (r2 < 0.35 ? 2 : r2 < 0.68 ? 0 : 1)
          : Math.floor(r2 * 4);
        const added = [];
        if (layout === 0) {
          added.push(makeSubBldg(`${key}_a`, bu0, bv0, midU - alleyW * 0.5, bv1, distInfo.theme, pal, r1));
          added.push(makeSubBldg(`${key}_b`, midU + alleyW * 0.5, bv0, bu1, bv1, distInfo.theme, pal, r2));
        } else if (layout === 1) {
          added.push(makeSubBldg(`${key}_a`, bu0, bv0, bu1, midV - alleyW * 0.5, distInfo.theme, pal, r1));
          added.push(makeSubBldg(`${key}_b`, bu0, midV + alleyW * 0.5, bu1, bv1, distInfo.theme, pal, r3));
        } else if (layout === 2) {
          const skip = Math.floor(r3 * 4);
          const quads = [
            [bu0, bv0, midU - alleyW * 0.48, midV - alleyW * 0.45],
            [midU + alleyW * 0.48, bv0, bu1, midV - alleyW * 0.45],
            [bu0, midV + alleyW * 0.45, midU - alleyW * 0.48, bv1],
            [midU + alleyW * 0.48, midV + alleyW * 0.45, bu1, bv1]
          ];
          quads.forEach((q, idx) => {
            if (idx === skip) return;
            added.push(makeSubBldg(`${key}_q${idx}`, q[0], q[1], q[2], q[3], distInfo.theme, pal, r1 + idx * 0.23));
          });
        } else {
          // Single grand city building filling the block cleanly!
          const inset = 28;
          added.push(makeSubBldg(`${key}_s`, bu0 + inset, bv0 + inset, bu1 - inset, bv1 - inset, distInfo.theme, pal, r3));
        }
        for (const b of added) {
          if (!b) continue;
          chunk.buildings.push(b);
          chunk.lots.push({ u0: b.u - b.halfU - 18, v0: b.v - b.halfV - 18, u1: b.u + b.halfU + 18, v1: b.v + b.halfV + 18, theme: distInfo.theme });
        }
      }
    }

    // 2) Atmospheric Street Obstacles: BURNING WRECKED CARS (glow & light up night fog!) + FLAMING OIL DRUMS!
    const roadU_edge = cu - CELL_U * 0.5 + 52;
    const roadV_edge = cv - CELL_V * 0.5 + 52;
    const wreckChance = nearExit ? 0.62 : isOutskirts ? 0.48 : 0.42;
    if (!inPlaza && !inDept && r2 < wreckChance && insidePerimeter(cu, cv, 380)) {
      const side = r3 < 0.5;
      const wu = side ? (cu + (r1 - 0.5) * 320) : (roadU_edge + (r1 < 0.5 ? -18 : 26));
      const wv = side ? (roadV_edge + (r1 < 0.5 ? -18 : 26)) : (cv + (r1 - 0.5) * 280);
      // Never block landmark curbside raid pad or exit gate centerline
      const blocksLm = lm && Math.hypot(wu - lm.padU, wv - lm.padV) < 220;
      const blocksBldg = chunk.buildings.some(b => Math.abs(wu - b.u) < b.halfU + 85 && Math.abs(wv - b.v) < b.halfV + 65);
      if (!blocksLm && !blocksBldg) {
        const wKind = r3 > 0.72 ? 'police' : r3 > 0.42 ? 'truck' : 'car';
        const burning = r1 > 0.22; // ~78% of wrecked cars are actively burning to light up the dark city!
        const wObj = {
          id: `${key}_w`, u: wu, v: wv, kind: wKind, burning, seed: r1 + r3,
          halfU: wKind === 'truck' ? 68 : 42, halfV: wKind === 'truck' ? 23 : 20,
          ...world(wu, wv)
        };
        chunk.wrecks.push(wObj);
      }
    }

    // Flaming oil drums & crimson road flares along intersections and alley corners!
    if (!inPlaza && !inDept && r3 < (nearExit ? 0.85 : distInfo.theme === 'alley' ? 0.78 : 0.62)) {
      const fu = cu - CELL_U * 0.5 + (r1 > 0.5 ? 105 : CELL_U - 105);
      const fv = cv - CELL_V * 0.5 + (r2 > 0.5 ? 95 : CELL_V - 95);
      const hitsBldg = chunk.buildings.some(b => Math.abs(fu - b.u) < b.halfU + 35 && Math.abs(fv - b.v) < b.halfV + 35);
      if (!hitsBldg) {
        const fKind = nearExit ? 'flare' : r1 > 0.72 ? 'brazier' : r1 > 0.32 ? 'barrel' : 'flare';
        chunk.fires.push({ u: fu, v: fv, kind: fKind, seed: r2, r: fKind === 'brazier' ? 260 : fKind === 'barrel' ? 240 : 215, ...world(fu, fv) });
      }
    }

    // Subtle intersection streetlamp glow pools
    if ((col + row) % 2 === 0 && !isOutskirts) {
      const lu = cu - CELL_U * 0.5 + 32, lv = cv - CELL_V * 0.5 + 32;
      chunk.lamps.push({ u: lu, v: lv, radius: 145, ...world(lu, lv) });
    }

    if (chunkCache.size >= MAX_CHUNKS) chunkCache.delete(chunkCache.keys().next().value);
    chunkCache.set(key, chunk);
    return chunk;
  }

  function chunksInUV(minU, maxU, minV, maxV) {
    const c0 = Math.floor(minU / CELL_U - 0.5), c1 = Math.ceil(maxU / CELL_U + 0.5);
    const r0 = Math.floor(minV / CELL_V - 0.5), r1 = Math.ceil(maxV / CELL_V + 0.5);
    const list = [];
    for (let c = c0; c <= c1; c++) {
      for (let r = r0; r <= r1; r++) list.push(buildChunk(c, r));
    }
    return list;
  }

  function nearbyCollidersUV(minU, maxU, minV, maxV, coverOnly = false) {
    const chunks = chunksInUV(minU - 350, maxU + 350, minV - 350, maxV + 350);
    const out = [];
    for (let i = 0; i < chunks.length; i++) {
      const ch = chunks[i];
      for (let j = 0; j < ch.buildings.length; j++) out.push(ch.buildings[j]);
      if (!coverOnly) {
        for (let j = 0; j < ch.wrecks.length; j++) out.push(ch.wrecks[j]);
      }
    }
    // Collapsed-Wall Department Store segmented exterior walls & interior display counters!
    // Leaves two wide open breaches (South & West) so vehicles and enemies drive/walk straight inside!
    if (maxU >= DEPT_STORE.u - DEPT_STORE.halfU - 140 && minU <= DEPT_STORE.u + DEPT_STORE.halfU + 140 &&
        maxV >= DEPT_STORE.v - DEPT_STORE.halfV - 140 && minV <= DEPT_STORE.v + DEPT_STORE.halfV + 140) {
      for (let k = 0; k < DEPT_STORE.walls.length; k++) {
        const w = DEPT_STORE.walls[k];
        if (coverOnly && w.kind === 'deptCounter') continue; // low display counters don't block gunfire!
        out.push(w);
      }
    }
    return out;
  }

  // =========================================================================
  // 6. COLLISION, PATHFINDING, LINE-OF-SIGHT & SPAWNING (ALL O(1) LOCAL!)
  // =========================================================================
  function sweptAxis(value, next, cross, items, axis, r) {
    const other = axis === 'u' ? 'v' : 'u';
    const half = axis === 'u' ? 'halfU' : 'halfV';
    const crossHalf = other === 'u' ? 'halfU' : 'halfV';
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

  function move(actor, x, y, r, solids = [], isPlayer = false) {
    const from = local(actor.x, actor.y), to = local(x, y);
    const cl = clampToCity(to.u, to.v, r, isPlayer);
    const items = nearbyCollidersUV(Math.min(from.u, cl.u) - r, Math.max(from.u, cl.u) + r, Math.min(from.v, cl.v) - r, Math.max(from.v, cl.v) + r, false);
    if (solids.length) items.push(...solids);
    const u = sweptAxis(from.u, cl.u, from.v, items, 'u', r);
    const v = sweptAxis(from.v, cl.v, u, items, 'v', r);
    Object.assign(actor, world(u, v));
    return cl.clamped || Math.abs(u - to.u) > EPS || Math.abs(v - to.v) > EPS;
  }

  function openPoint(x, y, r, solids = []) {
    const p = local(x, y);
    const cl = clampToCity(p.u, p.v, r + 8, false);
    let u = cl.u, v = cl.v;
    const items = nearbyCollidersUV(u - r - 200, u + r + 200, v - r - 200, v + r + 200, false);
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
        const c2 = clampToCity(u, v, r + 4, false);
        u = c2.u; v = c2.v;
        moved = true;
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

  // Ray-AABB slab clip against tall city buildings (tactical cover for bullets & snipers!)
  function rayClip(x0, y0, x1, y1, pad = 2) {
    const a = local(x0, y0), b = local(x1, y1);
    const du = b.u - a.u, dv = b.v - a.v;
    const boxes = nearbyCollidersUV(Math.min(a.u, b.u) - pad, Math.max(a.u, b.u) + pad, Math.min(a.v, b.v) - pad, Math.max(a.v, b.v) + pad, true);
    let bestT = 2, hitBox = null;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      const minU = box.u - box.halfU - pad, maxU = box.u + box.halfU + pad;
      const minV = box.v - box.halfV - pad, maxV = box.v + box.halfV + pad;
      let tmin = 0, tmax = 1;
      if (Math.abs(du) < 1e-7) {
        if (a.u < minU || a.u > maxU) continue;
      } else {
        let t1 = (minU - a.u) / du, t2 = (maxU - a.u) / du;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (Math.abs(dv) < 1e-7) {
        if (a.v < minV || a.v > maxV) continue;
      } else {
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

  function clearLine(x0, y0, x1, y1, pad = 2) {
    return !rayClip(x0, y0, x1, y1, pad).hit;
  }

  function direction(actor, target, r, solids = []) {
    const from = local(actor.x, actor.y), to = local(target.x, target.y);
    const du = to.u - from.u, dv = to.v - from.v;
    const distUV = Math.hypot(du, dv);
    if (distUV < 2) return Math.atan2(target.y - actor.y, target.x - actor.x);
    const reach = Math.min(distUV, 480);
    const endU = from.u + du / distUV * reach, endV = from.v + dv / distUV * reach;
    const items = nearbyCollidersUV(Math.min(from.u, endU) - r, Math.max(from.u, endU) + r, Math.min(from.v, endV) - r, Math.max(from.v, endV) + r, false);
    if (solids.length) items.push(...solids);
    const pad = r + 10;
    let firstT = 2, blocker = null;
    for (let i = 0; i < items.length; i++) {
      const box = items[i];
      const minU = box.u - box.halfU - pad, maxU = box.u + box.halfU + pad;
      const minV = box.v - box.halfV - pad, maxV = box.v + box.halfV + pad;
      let tmin = 0, tmax = 1;
      if (Math.abs(du) < 1e-7) {
        if (from.u < minU || from.u > maxU) continue;
      } else {
        let t1 = (minU - from.u) / du, t2 = (maxU - from.u) / du;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (Math.abs(dv) < 1e-7) {
        if (from.v < minV || from.v > maxV) continue;
      } else {
        let t1 = (minV - from.v) / dv, t2 = (maxV - from.v) / dv;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (tmin >= 0 && tmin < firstT && tmin * distUV < 460) { firstT = tmin; blocker = box; }
    }
    if (!blocker) {
      actor.cityBlocker = null;
      return Math.atan2(target.y - actor.y, target.x - actor.x);
    }
    const cu = blocker.halfU + r + 24, cv = blocker.halfV + r + 24;
    const corners = [
      { id: 0, ...clampToCity(blocker.u - cu, blocker.v - cv, r, false) },
      { id: 1, ...clampToCity(blocker.u + cu, blocker.v - cv, r, false) },
      { id: 2, ...clampToCity(blocker.u - cu, blocker.v + cv, r, false) },
      { id: 3, ...clampToCity(blocker.u + cu, blocker.v + cv, r, false) }
    ];
    let best = null, bestScore = Infinity;
    for (const c of corners) {
      if (insideItems(c.u, c.v, r + 2, items)) continue;
      const stick = (actor.cityBlocker === blocker.id && actor.cityCorner === c.id) ? -90 : 0;
      const score = Math.hypot(c.u - from.u, c.v - from.v) + Math.hypot(to.u - c.u, to.v - c.v) + stick;
      if (score < bestScore) { bestScore = score; best = c; }
    }
    if (!best) return Math.atan2(target.y - actor.y, target.x - actor.x);
    actor.cityBlocker = blocker.id;
    actor.cityCorner = best.id;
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
    const radMults = [1.15, 1.55, 1.98, 2.45, 2.95];
    const angleOffsets = [0, 0.40, -0.40, 0.82, -0.82, 1.26, -1.26, 1.72, -1.72, 2.22, -2.22, Math.PI];

    for (const mult of radMults) {
      const rad = baseRadius * mult;
      for (const off of angleOffsets) {
        const a = angle + off;
        const wx = origin.x + Math.cos(a) * rad, wy = origin.y + Math.sin(a) * rad;
        const p = local(wx, wy);
        // Reject out-of-bounds BEFORE clamping so border clamping never pulls a spawn onto the visible screen!
        const cl = clampToCity(p.u, p.v, r + 24, false);
        if (cl.clamped) continue;
        const localItems = nearbyCollidersUV(p.u - r - 48, p.u + r + 48, p.v - r - 48, p.v + r + 48, false);
        if (insideItems(p.u, p.v, r + 10, localItems)) continue;
        const cand = world(p.u, p.v);
        if (isOnScreen(cand, camera, width, height, 115)) continue;
        return cand;
      }
    }

    // Guaranteed off-screen fallback scanning inward/cardinal UV directions around player!
    const po = local(origin.x, origin.y);
    const uvDirs = [
      [0, 1], [1, 0], [-1, 0], [0, -1],
      [0.707, 0.707], [-0.707, 0.707], [0.707, -0.707], [-0.707, -0.707],
      [0.92, 0.38], [-0.92, 0.38], [0.92, -0.38], [-0.92, -0.38]
    ];
    for (const distUV of [1450, 1950, 2550, 3100]) {
      for (const [du, dv] of uvDirs) {
        const cl = clampToCity(po.u + du * distUV, po.v + dv * distUV, r + 32, false);
        const cand = openPoint(world(cl.u, cl.v).x, world(cl.u, cl.v).y, r);
        if (!isOnScreen(cand, camera, width, height, 65)) return cand;
      }
    }
    const fallU = po.u > 0 ? po.u - 1650 : po.u + 1650;
    const fallV = po.v > 0 ? po.v - 1650 : po.v + 1650;
    const clF = clampToCity(fallU, fallV, r + 32, false);
    return openPoint(world(clF.u, clF.v).x, world(clF.u, clF.v).y, r);
  }

  function createRunExits(spawnPoint = CITY_SPAWNS[0], rand = Math.random) {
    const sp = spawnPoint || CITY_SPAWNS[0];
    const activeCount = 6 + Math.floor(rand() * 3); // 6 ~ 8 random usable exits out of 13!
    const scored = ALL_EXITS.map(ex => ({
      ex,
      dist: Math.hypot(ex.u - sp.u, ex.v - sp.v)
    })).sort((a, b) => b.dist - a.dist); // farthest first!
    const maxDist = Math.max(1, scored[0].dist);

    // Exclude the 2 exits closest to spawn from selection so usable exits are biased far from spawn!
    const pool = scored.slice(0, Math.max(activeCount, scored.length - 2));
    const chosenIds = new Set();
    const candidates = pool.slice();
    while (chosenIds.size < activeCount && candidates.length) {
      let totalW = 0;
      for (const item of candidates) totalW += Math.pow(item.dist / maxDist, 3.2) + 0.02;
      let pickW = rand() * totalW;
      let pickIdx = candidates.length - 1;
      for (let i = 0; i < candidates.length; i++) {
        pickW -= Math.pow(candidates[i].dist / maxDist, 3.2) + 0.02;
        if (pickW <= 0) { pickIdx = i; break; }
      }
      chosenIds.add(candidates[pickIdx].ex.id);
      candidates.splice(pickIdx, 1);
    }

    // Shuffle active exit ids and assign: 2 Flesh-Wall Special Exits, 2~3 Lever-Locked Exits, 2~3 Open Exits!
    const activeIdList = [...chosenIds];
    for (let i = activeIdList.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [activeIdList[i], activeIdList[j]] = [activeIdList[j], activeIdList[i]];
    }
    const wallCount = 2;
    const leverCount = activeCount >= 7 ? 3 : 2;
    const kindById = new Map();
    activeIdList.forEach((id, idx) => {
      if (idx < wallCount) kindById.set(id, 'wall');
      else if (idx < wallCount + leverCount) kindById.set(id, 'lever');
      else kindById.set(id, 'open');
    });

    const list = ALL_EXITS.map(ex => {
      const active = chosenIds.has(ex.id);
      const kind = active ? kindById.get(ex.id) : 'closed';
      const entry = {
        ...ex,
        active,
        kind,
        unlocked: kind === 'open',
        wallCleared: kind !== 'wall',
        wallSpawned: false,
        wallAnchor: kind === 'wall' ? world(ex.u + ex.inU * 155, ex.v + ex.inV * 155) : null,
        lever: null
      };
      if (kind === 'lever') {
        const rawU = ex.u + ex.lvDu;
        const rawV = ex.v + ex.lvDv;
        const cl = clampToCity(rawU, rawV, 320, false);
        const w = world(cl.u, cl.v);
        const pt = openPoint(w.x, w.y, 48);
        const lp = local(pt.x, pt.y);
        entry.lever = {
          id: 'lever_' + ex.id,
          exitId: ex.id,
          exitName: ex.name,
          exitShort: ex.short,
          u: lp.u, v: lp.v,
          x: pt.x, y: pt.y,
          pulled: false
        };
      }
      return entry;
    });

    runExits = list;
    return list;
  }

  function nearestLeverAt(x, y, maxDist = 175, list = runExits) {
    let best = null, bestD = maxDist;
    for (const ex of list) {
      if (!ex.active || ex.kind !== 'lever' || !ex.lever) continue;
      const d = Math.hypot(ex.lever.x - x, ex.lever.y - y);
      if (d < bestD) { bestD = d; best = { exit: ex, lever: ex.lever, dist: d }; }
    }
    return best;
  }

  function districtAt(x, y) {
    const { u, v } = local(x, y);
    for (const ex of runExits) {
      if (Math.hypot(u - ex.u, v - ex.v) < 1100) return ex.name;
    }
    for (const lm of LANDMARKS) {
      if (Math.hypot(u - lm.u, v - lm.v) < 620) return lm.name;
    }
    return districtInfo(u, v).name;
  }

  function nearestLandmarkAt(x, y) {
    const { u, v } = local(x, y);
    for (const lm of LANDMARKS) {
      if (Math.hypot(u - lm.padU, v - lm.padV) <= lm.padR + 28) return lm;
    }
    return null;
  }

  // =========================================================================
  // 7. GROUND, ORGANIC PERIMETER WALL, EXITS, BURNING WRECKS & LANDMARKS RENDERER
  // =========================================================================
  function drawGround(scene) {
    const { u: cu, v: cv } = local(scene.camera.x, scene.camera.y);
    const padU = scene._hd2d ? 1850 : (scene.width * 0.95 + 360);
    const padV = scene._hd2d ? 2450 : (scene.height * 1.45 + 380);
    const minU = cu - padU, maxU = cu + padU, minV = cv - padV, maxV = cv + (scene._hd2d ? 1200 : padV);
    const chunks = chunksInUV(minU, maxU, minV, maxV);
    const time = scene.vehicleState?.time || scene.idleTime || 0;
    const oct = globalThis.IronOctopath;

    if (!scene._hd2d) scene.floor(c => {
      c.transform(S, -S, S, S, 0, 0);
      c.imageSmoothingEnabled = false;
      const fillTile = (kind, fallback) => oct ? oct.groundPattern(c, kind, time) : fallback;
      const rect = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

      // 1) Twilight Pixel Quarantine Outskirts Ground
      rect(fillTile('wasteland', '#121824'), minU, minV, maxU - minU, maxV - minV);

      // 2) Draw organic city interior polygon clipped cleanly to the visible strip
      c.save();
      c.beginPath();
      const stepV = 400;
      const sv0 = Math.max(-MAX_HALF_V - 1000, Math.floor(minV / stepV) * stepV - stepV);
      const sv1 = Math.min(MAX_HALF_V + 1000, Math.ceil(maxV / stepV) * stepV + stepV);
      for (let v = sv0; v <= sv1; v += stepV) {
        const l = leftEdge(v);
        if (v === sv0) c.moveTo(l, v); else c.lineTo(l, v);
      }
      for (let v = sv1; v >= sv0; v -= stepV) {
        c.lineTo(rightEdge(v), v);
      }
      c.closePath();
      c.fillStyle = fillTile('sidewalk', '#464544');
      c.fill();
      c.clip();

      // 3) Octopath HD-2D Cobblestone Avenues, Flagstone Streets & Pixel Crosswalks!
      const c0 = Math.floor(minU / CELL_U) - 1, c1 = Math.ceil(maxU / CELL_U) + 1;
      const r0 = Math.floor(minV / CELL_V) - 1, r1 = Math.ceil(maxV / CELL_V) + 1;

      for (let r = r0; r <= r1; r++) {
        const yEdge = r * CELL_V - CELL_V * 0.5;
        const main = isMainAvenueRow(r);
        const rw = main ? 175 : 120;
        rect(fillTile(main ? 'road_cobble' : 'road_lane', '#1f2633'), minU, yEdge - rw, maxU - minU, rw * 2);
        // Warm stone street curb lines
        rect('#7a7364', minU, yEdge - rw - 4, maxU - minU, 4);
        rect('#7a7364', minU, yEdge + rw, maxU - minU, 4);
        if (main) {
          rect('#cfa24e', minU, yEdge - 5, maxU - minU, 3);
          rect('#9c7733', minU, yEdge + 2, maxU - minU, 3);
        } else {
          for (let x = Math.floor(minU / 110) * 110; x < maxU; x += 110) {
            rect('#9c844c', x, yEdge - 2, 48, 3);
          }
        }
      }
      for (let col = c0; col <= c1; col++) {
        const xEdge = col * CELL_U - CELL_U * 0.5;
        const main = isMainAvenueCol(col);
        const rw = main ? 175 : 120;
        rect(fillTile(main ? 'road_cobble' : 'road_lane', '#1f2633'), xEdge - rw, minV, rw * 2, maxV - minV);
        rect('#7a7364', xEdge - rw - 4, minV, 4, maxV - minV);
        rect('#7a7364', xEdge + rw, minV, 4, maxV - minV);
        if (main) {
          rect('#cfa24e', xEdge - 5, minV, 3, maxV - minV);
          rect('#9c7733', xEdge + 2, minV, 3, maxV - minV);
        } else {
          for (let y = Math.floor(minV / 110) * 110; y < maxV; y += 110) {
            rect('#9c844c', xEdge - 2, y, 3, 48);
          }
        }
      }

      // Clean cobblestone intersections + pixel crosswalk stripes + Major Crossroads (사거리)!
      for (let col = c0; col <= c1; col++) {
        const ix = col * CELL_U - CELL_U * 0.5;
        const mainC = isMainAvenueCol(col);
        const hw = mainC ? 165 : 112;
        for (let r = r0; r <= r1; r++) {
          const iy = r * CELL_V - CELL_V * 0.5;
          const mainR = isMainAvenueRow(r);
          const hh = mainR ? 165 : 112;
          rect(fillTile('road_cobble', '#222936'), ix - hw, iy - hh, hw * 2, hh * 2);
          // Major 4-way Crossroads (사거리): Yellow diagonal box-junction hatch + painted turn arrows + 4-corner traffic signals!
          if (mainC && mainR) {
            c.save();
            c.strokeStyle = 'rgba(232, 184, 72, 0.36)'; c.lineWidth = 2.4;
            c.strokeRect(ix - hw + 26, iy - hh + 26, (hw - 26) * 2, (hh - 26) * 2);
            c.beginPath();
            c.moveTo(ix - hw + 26, iy - hh + 26); c.lineTo(ix + hw - 26, iy + hh - 26);
            c.moveTo(ix + hw - 26, iy - hh + 26); c.lineTo(ix - hw + 26, iy + hh - 26);
            c.stroke();
            // White directional lane arrows approaching the crossroads
            c.fillStyle = 'rgba(215, 224, 238, 0.34)';
            for (const [ax, ay, rot] of [[ix - 56, iy - hh - 64, Math.PI * 0.5], [ix + 56, iy + hh + 64, -Math.PI * 0.5], [ix - hw - 64, iy + 56, 0], [ix + hw + 64, iy - 56, Math.PI]]) {
              c.save(); c.translate(ax, ay); c.rotate(rot);
              c.fillRect(-18, -3, 24, 6);
              c.beginPath(); c.moveTo(16, 0); c.lineTo(4, -10); c.lineTo(4, 10); c.closePath(); c.fill();
              c.restore();
            }
            // Animated 4-corner traffic light glow beacons (NS green / EW red cycling every 6s!)
            const phase = Math.floor((time + col * 1.3 + r * 0.9) / 6) % 2;
            const nsCol = phase === 0 ? '#3dff9a' : '#ff3d58';
            const ewCol = phase === 0 ? '#ff3d58' : '#3dff9a';
            for (const [tx, ty, colSig] of [[ix - hw - 18, iy - hh - 18, nsCol], [ix + hw + 18, iy + hh + 18, nsCol], [ix + hw + 18, iy - hh - 18, ewCol], [ix - hw - 18, iy + hh + 18, ewCol]]) {
              c.fillStyle = '#252b36'; c.fillRect(tx - 8, ty - 8, 16, 16);
              c.fillStyle = colSig; c.beginPath(); c.arc(tx, ty, 5.2, 0, TAU); c.fill();
            }
            c.restore();
          }
          for (let s = -hw + 16; s <= hw - 24; s += 26) {
            rect('#8f98a677', ix + s, iy - hh - 16, 12, 26);
            rect('#8f98a677', ix + s, iy + hh - 10, 12, 26);
          }
          for (let s = -hh + 16; s <= hh - 24; s += 26) {
            rect('#8f98a677', ix - hw - 16, iy + s, 26, 12);
            rect('#8f98a677', ix + hw - 10, iy + s, 26, 12);
          }
        }
      }

      // 4) All 5 Spawn Plazas (Central Fountain Park + 4 Themed District Spawn Plazas!)
      for (const sp of CITY_SPAWNS) {
        if (sp.u + 480 < minU || sp.u - 480 > maxU || sp.v + 440 < minV || sp.v - 440 > maxV) continue;
        const su = sp.u, sv = sp.v;
        if (sp.id === 'spawn_park') {
          // 중앙 분수 공원: Octopath Lush Pixel Meadow + Sandstone Paths + Animated Pixel Fountain Water!
          rect(fillTile('sidewalk', '#4a4a4e'), su - 395, sv - 355, 790, 710);
          rect(fillTile('grass', '#25422c'), su - 372, sv - 332, 744, 664);
          rect(fillTile('sidewalk', '#52504c'), su - 72, sv - 332, 144, 664);
          rect(fillTile('sidewalk', '#52504c'), su - 372, sv - 68, 744, 136);
          for (const [bx, by] of [[-225, -210], [165, -210], [-225, 194], [165, 194]]) {
            rect('#2e5c38', su + bx - 30, sv + by - 24, 120, 62);
            rect('#8c613e', su + bx, sv + by, 60, 14);
          }
          c.strokeStyle = '#998b73'; c.lineWidth = 4; c.strokeRect(su - 392, sv - 352, 784, 704);
          c.strokeStyle = '#c9b07d'; c.lineWidth = 3;
          c.beginPath(); c.arc(su, sv, 165, 0, TAU); c.stroke();
          c.fillStyle = fillTile('sidewalk', '#4d4c4c'); c.beginPath(); c.arc(su, sv, 118, 0, TAU); c.fill();
          c.fillStyle = fillTile('ocean', '#1c465e'); c.beginPath(); c.arc(su, sv, 74, 0, TAU); c.fill();
          c.strokeStyle = '#9be2eb'; c.lineWidth = 3;
          c.beginPath(); c.arc(su, sv, 62, 0, TAU); c.stroke();
          for (let i = 0; i < 8; i++) {
            const a = i * TAU / 8;
            c.beginPath(); c.moveTo(su + Math.cos(a) * 62, sv + Math.sin(a) * 62); c.lineTo(su + Math.cos(a) * 165, sv + Math.sin(a) * 165); c.stroke();
          }
        } else if (sp.id === 'spawn_crossroads') {
          rect(fillTile('road_cobble', '#222936'), su - 390, sv - 350, 780, 700);
          c.strokeStyle = 'rgba(245, 194, 76, 0.55)'; c.lineWidth = 4;
          c.strokeRect(su - 340, sv - 300, 680, 600);
          c.beginPath();
          for (let d = -260; d <= 260; d += 86) {
            c.moveTo(su + d - 120, sv - 260); c.lineTo(su + d + 120, sv + 260);
          }
          c.stroke();
          c.strokeStyle = '#ffffff88'; c.lineWidth = 3;
          c.beginPath(); c.arc(su, sv, 110, 0, TAU); c.stroke();
        } else if (sp.id === 'spawn_villa') {
          rect(fillTile('sidewalk', '#464544'), su - 380, sv - 340, 760, 680);
          rect(fillTile('terracotta', '#634135'), su - 356, sv - 316, 712, 632);
          c.strokeStyle = '#b59a7a88'; c.lineWidth = 2.5;
          c.strokeRect(su - 356, sv - 316, 712, 632);
          for (let px = -280; px <= 220; px += 95) {
            c.strokeRect(su + px, sv - 280, 72, 95);
            c.strokeRect(su + px, sv + 185, 72, 95);
          }
        } else if (sp.id === 'spawn_commercial') {
          rect(fillTile('marble', '#323947'), su - 385, sv - 345, 770, 690);
          c.strokeStyle = '#54d8ff99'; c.lineWidth = 4;
          c.beginPath(); c.arc(su, sv, 195, 0, TAU); c.stroke();
          c.strokeStyle = '#ff66d488'; c.lineWidth = 3;
          c.beginPath(); c.arc(su, sv, 128, 0, TAU); c.stroke();
        } else {
          rect(fillTile('concrete', '#333840'), su - 390, sv - 350, 780, 700);
          c.strokeStyle = '#d9a438aa'; c.lineWidth = 6; c.setLineDash([28, 22]);
          c.strokeRect(su - 350, sv - 310, 700, 620);
          c.setLineDash([]);
          c.fillStyle = 'rgba(217, 164, 56, 0.16)';
          c.fillRect(su - 180, sv - 140, 360, 280);
        }
      }

      // 4b) COLLAPSED-WALL DRIVE-THROUGH DEPARTMENT STORE FLOOR & BREACH RUBBLE ('센트럴 그랜드 백화점')!
      if (maxU > DEPT_STORE.u - DEPT_STORE.halfU - 140 && minU < DEPT_STORE.u + DEPT_STORE.halfU + 140 &&
          maxV > DEPT_STORE.v - DEPT_STORE.halfV - 140 && minV < DEPT_STORE.v + DEPT_STORE.halfV + 140) {
        const du = DEPT_STORE.u, dv = DEPT_STORE.v, hu = DEPT_STORE.halfU, hv = DEPT_STORE.halfV;
        rect(fillTile('sidewalk', '#4a4a4e'), du - hu - 44, dv - hv - 44, (hu + 44) * 2, (hv + 44) * 2);
        rect(fillTile('marble', '#323947'), du - hu, dv - hv, hu * 2, hv * 2);
        // Inlaid Golden Central Atrium Medallion + Crimson Carpet Runways from both collapsed breaches!
        rect('#4f2436', du - 78, dv, 156, hv);         // South breach red carpet runner into atrium!
        rect('#4f2436', du - hu, dv - 78, hu, 156);    // West breach red carpet runner into atrium!
        c.strokeStyle = '#e6c26e'; c.lineWidth = 4;
        c.beginPath(); c.arc(du, dv, 210, 0, TAU); c.stroke();
        c.fillStyle = '#3c3648'; c.beginPath(); c.arc(du, dv, 170, 0, TAU); c.fill();
        c.strokeStyle = '#ff70d9aa'; c.lineWidth = 3;
        c.beginPath(); c.arc(du, dv, 130, 0, TAU); c.stroke();
        // Decorative Broken Escalators on North-West indoor wing!
        rect('#1d2430', du - 460, dv - 470, 220, 120);
        c.strokeStyle = '#7bd9f5aa'; c.lineWidth = 3; c.strokeRect(du - 460, dv - 470, 220, 120);
        for (let es = du - 446; es < du - 252; es += 18) {
          rect('#526075', es, dv - 458, 9, 44);
          rect('#434f61', es, dv - 404, 9, 44);
        }
        // Shattered glass shards, collapsed concrete rubble & yellow-black caution tape at BOTH collapsed breaches!
        const drawRubble = (rx, ry, spreadX, spreadY) => {
          for (let i = 0; i < 18; i++) {
            const h1 = hash2(i * 11.7 + rx, ry * 0.03), h2 = hash2(rx * 0.02, i * 17.3 + ry);
            const px = rx + (h1 - 0.5) * spreadX, py = ry + (h2 - 0.5) * spreadY;
            const sz = 10 + h1 * 18;
            rect(i % 3 === 0 ? 'rgba(138, 228, 255, 0.45)' : (i % 2 === 0 ? '#5c6370' : '#3d424d'), px, py, sz, sz * 0.72);
          }
          // Glowing pink/amber drive-through breach chevron arrows!
          c.strokeStyle = 'rgba(255, 130, 220, 0.75)'; c.lineWidth = 4;
          c.strokeRect(rx - spreadX * 0.42, ry - spreadY * 0.25, spreadX * 0.84, spreadY * 0.5);
        };
        drawRubble(du, dv + hv, DEPT_STORE.breachS * 2.1, 110); // South collapsed wall breach!
        drawRubble(du - hu, dv, 110, DEPT_STORE.breachW * 2.1); // West collapsed wall breach!
      }

      // 5) Pocket Parks, Playgrounds, Factory Yards, Parking Lots & Themed District Pixel Sidewalks per visible chunk
      for (const ch of chunks) {
        for (const pk of ch.parks) {
          if (pk.kind === 'park') {
            rect(fillTile('sidewalk', '#4a4a4e'), pk.u0, pk.v0, pk.u1 - pk.u0, pk.v1 - pk.v0);
            rect(fillTile('grass', '#25422c'), pk.u0 + 18, pk.v0 + 18, pk.u1 - pk.u0 - 36, pk.v1 - pk.v0 - 36);
            const mu = (pk.u0 + pk.u1) * 0.5, mv = (pk.v0 + pk.v1) * 0.5;
            rect(fillTile('sidewalk', '#52504c'), mu - 30, pk.v0 + 18, 60, pk.v1 - pk.v0 - 36);
            rect(fillTile('sidewalk', '#52504c'), pk.u0 + 18, mv - 30, pk.u1 - pk.u0 - 36, 60);
          } else if (pk.kind === 'playground') {
            rect(fillTile('sidewalk', '#4a4a4e'), pk.u0, pk.v0, pk.u1 - pk.u0, pk.v1 - pk.v0);
            rect(fillTile('terracotta', '#634135'), pk.u0 + 28, pk.v0 + 28, pk.u1 - pk.u0 - 56, pk.v1 - pk.v0 - 56);
            c.strokeStyle = '#e8dfc888'; c.lineWidth = 2.5;
            c.strokeRect(pk.u0 + 38, pk.v0 + 38, pk.u1 - pk.u0 - 76, pk.v1 - pk.v0 - 76);
            const mu = (pk.u0 + pk.u1) * 0.5, mv = (pk.v0 + pk.v1) * 0.5;
            c.beginPath(); c.arc(mu, mv, 58, 0, TAU); c.stroke();
          } else if (pk.kind === 'factory_yard') {
            rect(fillTile('concrete', '#333840'), pk.u0, pk.v0, pk.u1 - pk.u0, pk.v1 - pk.v0);
            c.strokeStyle = '#d4a03888'; c.lineWidth = 4; c.setLineDash([22, 16]);
            c.strokeRect(pk.u0 + 20, pk.v0 + 20, pk.u1 - pk.u0 - 40, pk.v1 - pk.v0 - 40);
            c.setLineDash([]);
          } else {
            rect(fillTile('sidewalk', '#4a4a4e'), pk.u0, pk.v0, pk.u1 - pk.u0, pk.v1 - pk.v0);
            rect(fillTile('road_lane', '#32353b'), pk.u0 + 14, pk.v0 + 14, pk.u1 - pk.u0 - 28, pk.v1 - pk.v0 - 28);
            c.strokeStyle = '#c4ae7277'; c.lineWidth = 2;
            for (let py = pk.v0 + 36; py < pk.v1 - 60; py += 68) {
              c.strokeRect(pk.u0 + 26, py, 84, 52);
              c.strokeRect(pk.u1 - 110, py, 84, 52);
            }
          }
        }
        for (const l of ch.lots) {
          const lotTile = l.theme === 'villa' ? fillTile('terracotta', '#573c32')
            : l.theme === 'commercial' ? fillTile('marble', '#38404f')
            : l.theme === 'alley' ? fillTile('road_lane', '#2e323a')
            : l.theme === 'industrial' ? fillTile('concrete', '#343940')
            : fillTile('sidewalk', '#4a4946');
          const lotEdge = l.theme === 'commercial' ? '#70b4d1'
            : l.theme === 'alley' ? '#c97e56'
            : l.theme === 'industrial' ? '#b89444'
            : l.theme === 'villa' ? '#b09172'
            : '#757065';
          rect(lotTile, l.u0, l.v0, l.u1 - l.u0, l.v1 - l.v0);
          c.strokeStyle = lotEdge; c.lineWidth = 2.2;
          c.strokeRect(l.u0 + 1, l.v0 + 1, l.u1 - l.u0 - 2, l.v1 - l.v0 - 2);
        }
      }

      // 6) Interactive Functional Landmark Curbside Raid Pads (glowing pads on the street!)
      const raided = scene.vehicleState?.extraction?.raided;
      const raiding = scene.vehicleState?.extraction?.raiding;
      for (const lm of LANDMARKS) {
        if (lm.padU + 220 < minU || lm.padU - 220 > maxU || lm.padV + 220 < minV || lm.padV - 220 > maxV) continue;
        const done = raided?.has(lm.id);
        const active = raiding?.id === lm.id;
        const col = done ? '#5f6773' : lm.role.color;
        const pulse = done ? 0.35 : 0.65 + 0.35 * Math.sin(time * 5.2);
        c.save();
        c.fillStyle = done ? 'rgba(90,98,110,.14)' : col + '26';
        c.strokeStyle = col;
        c.lineWidth = active ? 4.5 : 2.8;
        c.globalAlpha = pulse;
        c.beginPath(); c.arc(lm.padU, lm.padV, lm.padR, 0, TAU); c.fill(); c.stroke();
        if (!done) {
          c.setLineDash([12, 8]); c.lineWidth = 2;
          c.beginPath(); c.arc(lm.padU, lm.padV, lm.padR * 0.72, 0, TAU); c.stroke();
          c.setLineDash([]);
        }
        if (active && raiding.progress > 0) {
          c.globalAlpha = 0.96; c.strokeStyle = '#ffffff'; c.lineWidth = 6;
          c.beginPath();
          c.arc(lm.padU, lm.padV, lm.padR + 10, -Math.PI / 2, -Math.PI / 2 + TAU * raiding.progress);
          c.stroke();
        }
        c.restore();
      }
      c.restore(); // end city interior clip

      // 7) SEALED ORGANIC QUARANTINE PERIMETER BARRICADE WALL (gaps ONLY at active usable Extraction Exits!)
      const drawBarrierSegment = (x1, y1, x2, y2) => {
        c.strokeStyle = '#2d313b'; c.lineWidth = 42; c.lineCap = 'butt';
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        c.strokeStyle = '#d99e38'; c.lineWidth = 14; c.setLineDash([42, 42]);
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        c.strokeStyle = '#c43848'; c.lineWidth = 10; c.lineDashOffset = 42;
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        c.setLineDash([]); c.lineDashOffset = 0;
      };
      const gapOnSide = (dir, a, b) => runExits.some(ex =>
        ex.active && ex.dir === dir &&
        ((dir === 'east' || dir === 'west') ? !(b < ex.v - ex.half || a > ex.v + ex.half) : !(b < ex.u - ex.half || a > ex.u + ex.half))
      );

      // Left (West) & Right (East) organic perimeter walls
      for (let v = sv0; v < sv1; v += stepV) {
        const v2 = v + stepV;
        if (!gapOnSide('west', v, v2)) drawBarrierSegment(leftEdge(v), v, leftEdge(v2), v2);
        if (!gapOnSide('east', v, v2)) drawBarrierSegment(rightEdge(v), v, rightEdge(v2), v2);
      }
      // Top (North) & Bottom (South) organic perimeter walls
      const stepU = 400;
      const su0 = Math.max(-MAX_HALF_U, Math.floor(minU / stepU) * stepU - stepU);
      const su1 = Math.min(MAX_HALF_U, Math.ceil(maxU / stepU) * stepU + stepU);
      if (minV < -MAX_HALF_V + 5200) {
        for (let u = su0; u < su1; u += stepU) {
          const u2 = u + stepU;
          if (!gapOnSide('north', u, u2)) drawBarrierSegment(u, topEdge(u), u2, topEdge(u2));
        }
      }
      if (maxV > MAX_HALF_V - 5200) {
        for (let u = su0; u < su1; u += stepU) {
          const u2 = u + stepU;
          if (!gapOnSide('south', u, u2)) drawBarrierSegment(u, bottomEdge(u), u2, bottomEdge(u2));
        }
      }

      // 8) EXTRACTION GATE CORRIDORS (Open Green / Locked Lever Blast Door / Flesh Wall Bio-Corruption / Closed)
      for (const ex of runExits) {
        if (ex.u + 680 < minU || ex.u - 680 > maxU || ex.v + 680 < minV || ex.v - 680 > maxV) continue;
        const pulse = 0.55 + 0.45 * Math.sin(time * 6);
        const passable = isExitPassable(ex);
        const isLeverLocked = ex.active && ex.kind === 'lever' && !ex.unlocked;
        const isWallBlocked = ex.active && ex.kind === 'wall' && !ex.wallCleared;
        const baseBg = !ex.active ? '#1d1c22' : passable ? '#16241f' : isLeverLocked ? '#2a2214' : '#2a121b';
        const tintCol = !ex.active ? 'rgba(120, 128, 142, 0.14)'
          : passable ? `rgba(74, 245, 160, ${(0.18 + pulse * 0.14).toFixed(3)})`
          : isLeverLocked ? `rgba(255, 190, 66, ${(0.16 + pulse * 0.12).toFixed(3)})`
          : `rgba(255, 58, 96, ${(0.20 + pulse * 0.15).toFixed(3)})`;
        const strokeCol = !ex.active ? '#646f80' : passable ? '#52ffa8' : isLeverLocked ? '#ffbe42' : '#ff4268';
        c.save();
        if (ex.dir === 'north') {
          rect(baseBg, ex.u - ex.half, ex.v - 420, ex.half * 2, 720);
          c.fillStyle = tintCol; c.fillRect(ex.u - ex.half, ex.v - 380, ex.half * 2, 560);
          c.strokeStyle = strokeCol; c.lineWidth = passable ? 6 : 5;
          if (passable) {
            for (let y = ex.v + 120; y >= ex.v - 280; y -= 105) {
              c.beginPath(); c.moveTo(ex.u - 85, y + 36); c.lineTo(ex.u, y); c.lineTo(ex.u + 85, y + 36); c.stroke();
            }
          } else {
            c.fillStyle = isLeverLocked ? '#44351c' : isWallBlocked ? '#4d1424' : '#282c36';
            c.fillRect(ex.u - ex.half, ex.v - 18, ex.half * 2, 36);
            c.strokeRect(ex.u - ex.half, ex.v - 18, ex.half * 2, 36);
          }
        } else if (ex.dir === 'south') {
          rect(baseBg, ex.u - ex.half, ex.v - 300, ex.half * 2, 720);
          c.fillStyle = tintCol; c.fillRect(ex.u - ex.half, ex.v - 180, ex.half * 2, 560);
          c.strokeStyle = strokeCol; c.lineWidth = passable ? 6 : 5;
          if (passable) {
            for (let y = ex.v - 120; y <= ex.v + 280; y += 105) {
              c.beginPath(); c.moveTo(ex.u - 85, y - 36); c.lineTo(ex.u, y); c.lineTo(ex.u + 85, y - 36); c.stroke();
            }
          } else {
            c.fillStyle = isLeverLocked ? '#44351c' : isWallBlocked ? '#4d1424' : '#282c36';
            c.fillRect(ex.u - ex.half, ex.v - 18, ex.half * 2, 36);
            c.strokeRect(ex.u - ex.half, ex.v - 18, ex.half * 2, 36);
          }
        } else if (ex.dir === 'east') {
          rect(baseBg, ex.u - 300, ex.v - ex.half, 720, ex.half * 2);
          c.fillStyle = tintCol; c.fillRect(ex.u - 180, ex.v - ex.half, 560, ex.half * 2);
          c.strokeStyle = strokeCol; c.lineWidth = passable ? 6 : 5;
          if (passable) {
            for (let x = ex.u - 120; x <= ex.u + 280; x += 105) {
              c.beginPath(); c.moveTo(x - 36, ex.v - 85); c.lineTo(x, ex.v); c.lineTo(x - 36, ex.v + 85); c.stroke();
            }
          } else {
            c.fillStyle = isLeverLocked ? '#44351c' : isWallBlocked ? '#4d1424' : '#282c36';
            c.fillRect(ex.u - 18, ex.v - ex.half, 36, ex.half * 2);
            c.strokeRect(ex.u - 18, ex.v - ex.half, 36, ex.half * 2);
          }
        } else {
          // West edge exit!
          rect(baseBg, ex.u - 420, ex.v - ex.half, 720, ex.half * 2);
          c.fillStyle = tintCol; c.fillRect(ex.u - 380, ex.v - ex.half, 560, ex.half * 2);
          c.strokeStyle = strokeCol; c.lineWidth = passable ? 6 : 5;
          if (passable) {
            for (let x = ex.u + 120; x >= ex.u - 280; x -= 105) {
              c.beginPath(); c.moveTo(x + 36, ex.v - 85); c.lineTo(x, ex.v); c.lineTo(x + 36, ex.v + 85); c.stroke();
            }
          } else {
            c.fillStyle = isLeverLocked ? '#44351c' : isWallBlocked ? '#4d1424' : '#282c36';
            c.fillRect(ex.u - 18, ex.v - ex.half, 36, ex.half * 2);
            c.strokeRect(ex.u - 18, ex.v - ex.half, 36, ex.half * 2);
          }
        }
        c.restore();
      }

      // 9) REMOTE BUTTON-LEVER SWITCH PADS (for Lever-Locked Exits!)
      for (const ex of runExits) {
        if (!ex.active || ex.kind !== 'lever' || !ex.lever) continue;
        const lv = ex.lever;
        if (lv.u + 260 < minU || lv.u - 260 > maxU || lv.v + 260 < minV || lv.v - 260 > maxV) continue;
        const col = lv.pulled ? '#52ffa8' : '#ffbe42';
        const pulse = 0.55 + 0.45 * Math.sin(time * 5.2);
        c.save();
        c.fillStyle = lv.pulled ? 'rgba(52, 230, 150, 0.14)' : `rgba(255, 190, 66, ${(0.15 + pulse * 0.14).toFixed(3)})`;
        c.strokeStyle = col; c.lineWidth = 3.5;
        c.beginPath(); c.arc(lv.u, lv.v, 76, 0, TAU); c.fill(); c.stroke();
        c.setLineDash([10, 8]); c.lineWidth = 2;
        c.beginPath(); c.arc(lv.u, lv.v, 52, 0, TAU); c.stroke();
        c.setLineDash([]);
        // Directional power cable stub pointing toward linked exit!
        const ang = Math.atan2(ex.v - lv.v, ex.u - lv.u);
        c.strokeStyle = col; c.lineWidth = 5; c.setLineDash([16, 12]);
        c.beginPath(); c.moveTo(lv.u + Math.cos(ang) * 76, lv.v + Math.sin(ang) * 76);
        c.lineTo(lv.u + Math.cos(ang) * 240, lv.v + Math.sin(ang) * 240); c.stroke();
        c.setLineDash([]);
        c.restore();
      }
    });

    // Collect visible chunk objects into scene arrays for depth-sorting, 3D HD-2D WebGL & fog light cutouts!
    const wrecks = [], structures = [], fires = [], lamps = [], parks = [], utilityPoles = [];
    const addUtilityPole = (pu, pv, broken, seed, lineId, axis, order) => {
      const pw = world(pu, pv);
      if (!IronQuarter.visible(pw.x, pw.y, scene.camera, scene.width, scene.height, 360)) return;
      const pole = { u: pu, v: pv, x: pw.x, y: pw.y, broken, h: broken ? 128 : 144, leanU: broken ? 20 : 0, leanV: broken ? 5 : 0, seed, lineId, axis, order };
      utilityPoles.push(pole);
      scene.dioramaProps.push({ kind: broken ? 'pole_broken' : 'pole_working', x: pw.x, y: pw.y, seed });
      if (broken) {
        const sparkOn = Math.sin(time * 16 + seed * 31) > 0.35;
        lamps.push({ x: pw.x, y: pw.y, radius: sparkOn ? 180 : 100, color: '#6beeff' });
      } else {
        lamps.push({ x: pw.x, y: pw.y, radius: 245, color: '#ffd480' });
      }
    };
    for (const ch of chunks) {
      for (const pk of ch.parks) parks.push(pk);
      for (const w of ch.wrecks) {
        if (!IronQuarter.visible(w.x, w.y, scene.camera, scene.width, scene.height, 180)) continue;
        wrecks.push(w);
        if (w.burning) {
          // Burning wrecked car casts bright flickering orange firelight through night fog!
          fires.push({ x: w.x, y: w.y, kind: 'burningCar', seed: w.seed, r: w.kind === 'truck' ? 295 : 265 });
        }
      }
      for (const b of ch.buildings) {
        if (IronQuarter.visible(b.x, b.y, scene.camera, scene.width, scene.height, Math.max(b.halfU, b.halfV) + 210)) {
          structures.push(b);
        }
      }
      if (ch.deptStore && IronQuarter.visible(DEPT_STORE.x, DEPT_STORE.y, scene.camera, scene.width, scene.height, DEPT_STORE.halfU + 360)) {
        structures.push(DEPT_STORE);
      }
      for (const f of ch.fires) {
        if (IronQuarter.visible(f.x, f.y, scene.camera, scene.width, scene.height, 280)) fires.push(f);
      }
      for (const l of ch.lamps) {
        if (IronQuarter.visible(l.x, l.y, scene.camera, scene.width, scene.height, 220)) {
          lamps.push({ ...l, radius: Math.max(210, l.radius || 175) });
          scene.dioramaProps.push({ kind: 'lamp', x: l.x, y: l.y, color: '#ffd27a' });
        }
      }
      // Octopath HD-2D Lush Pixel Trees framing urban pocket parks!
      for (const pk of ch.parks) {
        if (pk.kind !== 'park') continue;
        for (const [cu2, cv2, sd] of [[pk.u0 + 48, pk.v0 + 48, 0.25], [pk.u1 - 48, pk.v0 + 48, 0.82], [pk.u0 + 48, pk.v1 - 48, 0.55], [pk.u1 - 48, pk.v1 - 48, 0.42]]) {
          const tw = world(cu2, cv2);
          if (IronQuarter.visible(tw.x, tw.y, scene.camera, scene.width, scene.height, 120)) {
            scene.dioramaProps.push({ kind: 'tree', x: tw.x, y: tw.y, seed: sd, variant: sd > 0.75 ? 'autumn' : sd < 0.35 ? 'pine' : 'oak' });
          }
        }
      }
    }
    // Lush Pixel Oak & Autumn Trees flanking the Central Fountain Park spawn plaza!
    const parkSp = CITY_SPAWNS[0];
    if (parkSp && Math.abs(parkSp.u - cu) < padU + 420 && Math.abs(parkSp.v - cv) < padV + 420) {
      for (const [du, dv, vKind, sd] of [[-295, -265, 'oak', 0.4], [295, -265, 'autumn', 0.85], [-295, 265, 'pine', 0.2], [295, 265, 'oak', 0.6], [-295, -135, 'oak', 0.52], [295, 135, 'autumn', 0.88]]) {
        const tw = world(parkSp.u + du, parkSp.v + dv);
        if (IronQuarter.visible(tw.x, tw.y, scene.camera, scene.width, scene.height, 130)) {
          scene.dioramaProps.push({ kind: 'tree', x: tw.x, y: tw.y, seed: sd, variant: vKind });
        }
      }
      for (const [du, dv] of [[-145, -145], [145, -145], [-145, 145], [145, 145]]) {
        const lw = world(parkSp.u + du, parkSp.v + dv);
        if (IronQuarter.visible(lw.x, lw.y, scene.camera, scene.width, scene.height, 140)) {
          lamps.push({ x: lw.x, y: lw.y, radius: 260, color: '#ffd98a' });
          scene.dioramaProps.push({ kind: 'lamp', x: lw.x, y: lw.y, color: '#ffe094' });
        }
      }
      // Cozy wooden park benches & directional wooden signpost framing Central Fountain Park!
      for (const [du, dv] of [[-215, -195], [215, -195], [-215, 195], [215, 195]]) {
        const bw = world(parkSp.u + du, parkSp.v + dv);
        if (IronQuarter.visible(bw.x, bw.y, scene.camera, scene.width, scene.height, 120)) {
          scene.dioramaProps.push({ kind: 'bench', x: bw.x, y: bw.y, seed: 0.5 });
        }
      }
      const sgW = world(parkSp.u + 96, parkSp.v + 285);
      if (IronQuarter.visible(sgW.x, sgW.y, scene.camera, scene.width, scene.height, 120)) {
        scene.dioramaProps.push({ kind: 'signpost', x: sgW.x, y: sgW.y, seed: 0.5 });
      }
      // Escape from Tarkov / Escape from Duckov quarantine checkpoint clutter along the outer avenues framing Central Park!
      for (const [kind, du, dv] of [
        ['jersey_barrier', -430, -240], ['cone', -405, -195], ['roadblock', 425, -235],
        ['sandbag', -425, 215], ['oil_drum', -460, 255],
        ['jersey_barrier', 430, 210], ['tire_stack', 465, 260],
        ['wood_pallet', -185, -420], ['cone', 180, -410], ['sandbag', 210, 415]
      ]) {
        const rw = world(parkSp.u + du, parkSp.v + dv);
        if (IronQuarter.visible(rw.x, rw.y, scene.camera, scene.width, scene.height, 130)) {
          scene.dioramaProps.push({ kind, x: rw.x, y: rw.y, seed: 0.5 });
        }
      }
    }
    // Real South Korean KEPCO (한전) Single-Side Curb Utility Pole Alignment:
    // - East-West streets: neat straight row strictly along the NORTH curb (편측 일렬 설치, ~500u standard urban span)
    // - North-South streets: neat straight row strictly along the WEST curb (~460u standard urban span)
    // - Never placed mid-intersection or crisscrossing randomly across roads!
    const rc0 = Math.floor((cu - padU) / CELL_U) - 1, rc1 = Math.ceil((cu + padU) / CELL_U) + 1;
    const rr0 = Math.floor((cv - padV) / CELL_V) - 1, rr1 = Math.ceil((cv + padV) / CELL_V) + 1;
    const pushRoadProp = (kind, pu, pv, seed) => {
      const pw = world(pu, pv);
      if (IronQuarter.visible(pw.x, pw.y, scene.camera, scene.width, scene.height, 120)) {
        scene.dioramaProps.push({ kind, x: pw.x, y: pw.y, seed });
      }
    };
    const poleClearOfBldg = (pu, pv) => !structures.some(b =>
      b.kind !== 'department_store' && Math.abs(pu - b.u) < (b.halfU || 90) + 10 && Math.abs(pv - b.v) < (b.halfV || 90) + 10
    );
    // 1) East-West Street North-Curb KEPCO Pole Rows (every 500u, strictly on the north raised sidewalk curb!)
    for (let row = rr0; row <= rr1; row++) {
      const ry = row * CELL_V - CELL_V * 0.5;
      const rh = isMainAvenueRow(row) ? 175 : 120;
      const curbV = ry - rh - 18;
      for (let col = rc0; col <= rc1; col++) {
        for (const sub of [-250, 250]) {
          const pu = col * CELL_U + sub;
          if (!insidePerimeter(pu, curbV, 260)) continue;
          if (insideDeptStore(pu, curbV, 40)) continue;
          if (!poleClearOfBldg(pu, curbV)) continue;
          const pSeed = hash2(pu * 0.013 + 7, row * 31.7 + 3);
          addUtilityPole(pu, curbV, pSeed < 0.22, pSeed, 'ew_' + row, 'ew', pu);
        }
      }
    }
    // 2) North-South Street West-Curb KEPCO Pole Rows (every 460u, strictly on the west raised sidewalk curb!)
    for (let col = rc0; col <= rc1; col++) {
      const rx = col * CELL_U - CELL_U * 0.5;
      const rw = isMainAvenueCol(col) ? 175 : 120;
      const curbU = rx - rw - 18;
      for (let row = rr0; row <= rr1; row++) {
        for (const sub of [-230, 230]) {
          const pv = row * CELL_V + sub;
          if (!insidePerimeter(curbU, pv, 260)) continue;
          if (insideDeptStore(curbU, pv, 40)) continue;
          if (!poleClearOfBldg(curbU, pv)) continue;
          const pSeed = hash2(col * 29.3 + 5, pv * 0.011 + 13);
          addUtilityPole(curbU, pv, pSeed < 0.22, pSeed, 'ns_' + col, 'ns', pv);
        }
      }
    }
    for (let col = rc0; col <= rc1; col++) {
      const rx = col * CELL_U - CELL_U * 0.5;
      const rw = isMainAvenueCol(col) ? 175 : 120;
      for (let row = rr0; row <= rr1; row++) {
        const ry = row * CELL_V - CELL_V * 0.5;
        const rh = isMainAvenueRow(row) ? 175 : 120;
        const h1 = hash2(col * 17.3 + 5, row * 23.1 + 9);
        const h2 = hash2(col * 11.9 - 3, row * 31.7 + 2);
        const side = h1 > 0.5 ? 1 : -1;

        // North-South Avenue shoulder tactical clutter (Jersey barriers, sandbags, roadblocks, cones, oil drums, tires, pallets)
        const su = rx + side * (rw - 24), sv = row * CELL_V + (h2 - 0.5) * 260;
        if (h1 < 0.28) {
          pushRoadProp('jersey_barrier', su, sv, h1);
          pushRoadProp('cone', su - side * 24, sv + 48, h2);
        } else if (h1 < 0.52) {
          pushRoadProp('sandbag', su, sv, h1);
          pushRoadProp('oil_drum', su + side * 18, sv - 52, h2);
        } else if (h1 < 0.72) {
          pushRoadProp('roadblock', su, sv, h1);
          pushRoadProp('cone', su - side * 22, sv - 44, h2);
        } else if (h1 < 0.88) {
          pushRoadProp('tire_stack', su + side * 12, sv, h1);
          pushRoadProp('oil_drum', su + side * 16, sv + 46, h2);
        } else {
          pushRoadProp('wood_pallet', su + side * 16, sv, h1);
        }

        // East-West Cross-Street intersection corner checkpoints
        const sideY = h2 > 0.5 ? 1 : -1;
        const eu = col * CELL_U + (h1 - 0.5) * 240, ev = ry + sideY * (rh - 22);
        if (h2 < 0.30) {
          pushRoadProp('jersey_barrier', eu, ev, h2);
          pushRoadProp('oil_drum', eu + 52, ev + sideY * 14, h1);
        } else if (h2 < 0.55) {
          pushRoadProp('roadblock', eu, ev, h2);
          pushRoadProp('cone', eu - 48, ev - sideY * 16, h1);
        } else if (h2 < 0.78) {
          pushRoadProp('sandbag', eu, ev, h2);
          pushRoadProp('wood_pallet', eu + 58, ev + sideY * 14, h1);
        } else {
          pushRoadProp('tire_stack', eu, ev + sideY * 10, h2);
          pushRoadProp('cone', eu + 38, ev - sideY * 14, h1);
        }
      }
    }
    // Glowing extraction gate light beacons & Lever switch beacons!
    for (const ex of runExits) {
      if (IronQuarter.visible(ex.x, ex.y, scene.camera, scene.width, scene.height, 440)) {
        const passable = isExitPassable(ex);
        if (ex.active) lamps.push({ x: ex.x, y: ex.y, radius: passable ? 340 : 280, exit: true });
        const pt = scene.at(ex.x, ex.y, 45);
        scene.deferText(tc => {
          tc.save();
          tc.font = '800 13px "Malgun Gothic", Arial, sans-serif';
          tc.textAlign = 'center';
          const lbl = !ex.active ? `✕ 봉쇄 폐쇄 · ${ex.name}`
            : passable ? `▶ 탈출구 개방 · ${ex.name} (통과 시 생존 탈출)`
            : ex.kind === 'lever' ? `🔒 차단문 잠김 · ${ex.name} (연결된 버튼 레버 작동 필요 [M])`
            : `☠ 특수 탈출구 · ${ex.name} (살점 장벽 격파 필요)`;
          const col = !ex.active ? '#8a95a6' : passable ? '#7dffbe' : ex.kind === 'lever' ? '#ffd26b' : '#ff6b86';
          const bg = !ex.active ? 'rgba(20, 24, 30, 0.86)' : passable ? 'rgba(10, 26, 20, 0.9)' : ex.kind === 'lever' ? 'rgba(34, 24, 10, 0.92)' : 'rgba(42, 12, 20, 0.92)';
          const tw = tc.measureText(lbl).width + 18;
          tc.fillStyle = bg; tc.strokeStyle = col; tc.lineWidth = 1.6;
          tc.fillRect(pt.x - tw / 2, pt.y - 13, tw, 22);
          tc.strokeRect(pt.x - tw / 2, pt.y - 13, tw, 22);
          tc.fillStyle = col;
          tc.fillText(lbl, pt.x, pt.y + 3);
          tc.restore();
        });
      }
      if (ex.active && ex.kind === 'lever' && ex.lever && IronQuarter.visible(ex.lever.x, ex.lever.y, scene.camera, scene.width, scene.height, 260)) {
        lamps.push({ x: ex.lever.x, y: ex.lever.y, radius: 220, exit: true });
      }
    }
    scene.roadWrecks = wrecks;
    scene.cityStructures = structures;
    scene.cityParks = parks;
    scene.fireProps = fires;
    scene.cityLamps = lamps;
    scene.utilityPoles = utilityPoles;
    // In True 3D HD-2D mode, emit crisp landmark, raid-pad & department-store labels above DoF!
    if (scene._hd2d) {
      const raided = scene.vehicleState?.extraction?.raided;
      const raiding = scene.vehicleState?.extraction?.raiding;
      for (const lm of LANDMARKS) {
        if (lm.padU < minU - 240 || lm.padU > maxU + 240 || lm.padV < minV - 240 || lm.padV > maxV + 240) continue;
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
      for (const item of structures) {
        if (item.kind === 'department_store') {
          const topPt = scene.at(item.x, item.y, item.height + 24);
          const done = raided?.has(item.id);
          scene.deferText(tc => {
            tc.save(); tc.font = '800 13px "Malgun Gothic", Arial, sans-serif'; tc.textAlign = 'center';
            const title = `[붕괴 백화점] ${item.name}`;
            const tw = tc.measureText(title).width + 18;
            tc.fillStyle = done ? 'rgba(20,24,30,.78)' : 'rgba(26,12,28,.90)';
            tc.strokeStyle = done ? '#687280' : '#ff70d9'; tc.lineWidth = 1.6;
            tc.fillRect(topPt.x - tw / 2, topPt.y - 13, tw, 22); tc.strokeRect(topPt.x - tw / 2, topPt.y - 13, tw, 22);
            tc.fillStyle = done ? '#98a2b0' : '#ffc2f0'; tc.fillText(title, topPt.x, topPt.y + 3);
            tc.restore();
          });
        } else if (item.kind === 'landmark' && item.role) {
          const lp = scene.at(item.x, item.y, item.height + 20);
          if (lp.x > -120 && lp.x < scene.width + 120 && lp.y > -40 && lp.y < scene.height + 40) {
            const done = raided?.has(item.id), r = item.role;
            const title = `[${r.roleName}] ${item.name}`;
            scene.deferText(tc => {
              tc.save(); tc.font = '800 12px "Malgun Gothic", Arial, sans-serif'; tc.textAlign = 'center';
              const tw = tc.measureText(title).width + 16;
              tc.fillStyle = done ? 'rgba(20,24,30,.78)' : 'rgba(11,15,22,.88)';
              tc.strokeStyle = done ? '#687280' : r.color; tc.lineWidth = 1.4;
              tc.fillRect(lp.x - tw / 2, lp.y - 12, tw, 20); tc.strokeRect(lp.x - tw / 2, lp.y - 12, tw, 20);
              tc.fillStyle = done ? '#98a2b0' : r.sign; tc.fillText(title, lp.x, lp.y + 2);
              tc.restore();
            });
          }
        }
      }
    }
  }

  // Render 3D urban buildings, collapsed drive-through department store & interactive functional landmarks!
  function drawDepartmentStore(scene, item, time = 0) {
    const c = scene.ctx;
    const g = scene.vehicleState;
    const role = LANDMARK_ROLES.department;
    const p = (du, dv, z) => { const q = world(item.u + du, item.v + dv); return [q.x, q.y, z]; };
    const box = (u1, u2, v1, v2, z0, z1, top, side, edge = '#14171f') =>
      scene.prism([[u1, v1], [u2, v1], [u2, v2], [u1, v2]].map(([x, y]) => p(x, y, 0).slice(0, 2)), z0, z1, top, side, edge);

    let playerInside = false;
    if (g && scene.state === 'playing') {
      const gp = local(g.x, g.y);
      if (Math.abs(gp.u - item.u) <= item.halfU + 120 && Math.abs(gp.v - item.v) <= item.halfV + 120) {
        playerInside = true;
      }
    }

    const a = item.halfU, b = item.halfV, h = item.height;
    const raided = g?.extraction?.raided?.has(item.id);

    c.save();
    // 1) Draw all segmented exterior walls (leaving wide open collapsed breaches on South & West!)
    //    and interior luxury showcase counters!
    for (const w of item.walls) {
      const du0 = w.u - item.u - w.halfU, du1 = w.u - item.u + w.halfU;
      const dv0 = w.v - item.v - w.halfV, dv1 = w.v - item.v + w.halfV;
      if (w.kind === 'deptCounter') {
        box(du0, du1, dv0, dv1, 0, w.height, '#4a5d75', '#2a3444', '#8fe8ff');
        scene.polygon([p(du0 + 8, dv0 + 8, w.height + 0.8), p(du1 - 8, dv0 + 8, w.height + 0.8), p(du1 - 8, dv1 - 8, w.height + 0.8), p(du0 + 8, dv1 - 8, w.height + 0.8)], 'rgba(130, 232, 255, 0.45)', '#d8f6ff', 1);
        const lp = scene.at(...p(w.u - item.u, w.v - item.v, w.height + 10));
        scene.deferText(tc => {
          tc.save();
          tc.font = '700 10px "Malgun Gothic", Arial, sans-serif';
          tc.textAlign = 'center';
          tc.fillStyle = '#ffe599';
          tc.fillText(w.label, lp.x, lp.y);
          tc.restore();
        });
      } else {
        const wallH = playerInside ? 42 : h;
        const fadeSouth = playerInside && (w.id === 'dept_w_sl' || w.id === 'dept_w_sr');
        c.save();
        if (fadeSouth) c.globalAlpha = 0.45;
        box(du0, du1, dv0, dv1, 0, wallH, '#525e73', '#2d3748', '#141923');
        // Neon glass storefront trim strip along intact wall tops
        scene.line([p(du0 + 6, dv1 + 1, wallH - 4), p(du1 - 6, dv1 + 1, wallH - 4)], '#ff70d9', 2.8);
        // Jagged collapsed concrete stump + protruding bent steel rebar at each breach lip!
        if (w.breachEnd) {
          const bx = w.breachEnd === 'right' ? du1 : w.breachEnd === 'left' ? du0 : (du0 + du1) * 0.5;
          const by = w.breachEnd === 'bottom' ? dv1 : w.breachEnd === 'top' ? dv0 : (dv0 + dv1) * 0.5;
          const dirX = w.breachEnd === 'right' ? 1 : w.breachEnd === 'left' ? -1 : 0;
          const dirY = w.breachEnd === 'bottom' ? 1 : w.breachEnd === 'top' ? -1 : 0;
          // Fallen broken concrete slab leaning into the breach edge
          box(bx - 16, bx + 16, by - 16, by + 16, 0, 22, '#6d7585', '#444b57', '#1d222b');
          // Exposed bent steel rebar rods jutting out of the broken concrete wall!
          for (let k = 0; k < 3; k++) {
            const rz = 18 + k * 14;
            scene.line([p(bx, by, rz), p(bx + dirX * (26 + k * 7), by + dirY * (26 + k * 7), rz - 7)], '#d47c4a', 2.2);
          }
        }
        c.restore();
      }
    }

    // 2) Cutaway Rooftop Canopy + Giant Glass Atrium Skylight (fades out cleanly when vehicle drives inside!)
    c.save();
    c.globalAlpha = playerInside ? 0.10 : 0.72;
    scene.polygon([p(-a, -b, h), p(a, -b, h), p(a, b, h), p(-a, b, h)], '#3d4759', '#ff8ce0', 2.4);
    // Central glowing glass dome skylight cutout
    scene.polygon([p(-260, -210, h + 4), p(260, -210, h + 4), p(260, 210, h + 4), p(-260, 210, h + 4)], 'rgba(130, 232, 255, 0.36)', '#a8f2ff', 2);
    if (!playerInside) {
      box(-320, 320, b - 46, b - 10, h + 2, h + 32, '#ff52d4', '#262d3d', '#ffd6f5');
    }
    c.restore();

    // 3) Floating Department Store Header & Breach Entrance Callouts
    const topPt = scene.at(...p(0, -b * 0.25, playerInside ? 55 : h + 44));
    const sBreachPt = scene.at(...p(0, b + 36, 18));
    const wBreachPt = scene.at(...p(-a - 36, 0, 18));
    const padPt = scene.at(item.pad.x, item.pad.y, 16);
    scene.deferText(tc => {
      tc.save();
      tc.font = '800 13px "Malgun Gothic", Arial, sans-serif';
      tc.textAlign = 'center';
      const title = `[붕괴 백화점] ${item.name}`;
      const tw = tc.measureText(title).width + 18;
      tc.fillStyle = raided ? 'rgba(20,24,30,.78)' : 'rgba(26,12,28,.90)';
      tc.strokeStyle = raided ? '#687280' : '#ff70d9'; tc.lineWidth = 1.6;
      tc.fillRect(topPt.x - tw / 2, topPt.y - 13, tw, 22);
      tc.strokeRect(topPt.x - tw / 2, topPt.y - 13, tw, 22);
      tc.fillStyle = raided ? '#98a2b0' : '#ffc2f0';
      tc.fillText(title, topPt.x, topPt.y + 3);

      // Clear breach callouts so players immediately realize they can drive straight in through the collapsed walls!
      tc.font = '800 10.5px "Malgun Gothic", Arial, sans-serif';
      for (const [bp, txt] of [[sBreachPt, '▲ 무너진 벽 · 차량 진입 가능'], [wBreachPt, '▶ 붕괴 돌파구']]) {
        const bw = tc.measureText(txt).width + 12;
        tc.fillStyle = 'rgba(22, 12, 24, 0.86)';
        tc.strokeStyle = '#ff85de'; tc.lineWidth = 1.1;
        tc.fillRect(bp.x - bw / 2, bp.y - 9, bw, 16);
        tc.strokeRect(bp.x - bw / 2, bp.y - 9, bw, 16);
        tc.fillStyle = '#ffd2f4';
        tc.fillText(txt, bp.x, bp.y + 3);
      }

      const sub = raided ? '내부 아트리움 회수 완료' : role.hint;
      const sw = tc.measureText(sub).width + 12;
      tc.fillStyle = 'rgba(10,13,18,.84)';
      tc.fillRect(padPt.x - sw / 2, padPt.y - 9, sw, 16);
      tc.fillStyle = raided ? '#87919e' : '#ff96e3';
      tc.fillText(sub, padPt.x, padPt.y + 3);
      tc.restore();
    });
    c.restore();
  }

  function drawStructure(scene, item, time = 0) {
    if (item.kind === 'department_store') {
      drawDepartmentStore(scene, item, time);
      return;
    }
    const c = scene.ctx;
    const oct = globalThis.IronOctopath;
    const anchor = scene.at(item.x, item.y, 0);
    const tex = (kind, fallback) => oct ? oct.surfacePattern(c, kind, anchor.x, anchor.y) : fallback;
    const isLm = item.kind === 'landmark';
    const role = isLm ? item.role : null;
    const p = (du, dv, z) => { const q = world(item.u + du, item.v + dv); return [q.x, q.y, z]; };
    const box = (u1, u2, v1, v2, z0, z1, top, side, edge = '#14171f') =>
      scene.prism([[u1, v1], [u2, v1], [u2, v2], [u1, v2]].map(([x, y]) => p(x, y, 0).slice(0, 2)), z0, z1, top, side, edge);

    let occluded = false;
    const g = scene.vehicleState;
    if (g && scene.state === 'playing') {
      const gp = local(g.x, g.y);
      if (gp.u > item.u - item.halfU - 70 && gp.u < item.u + item.halfU + 70 &&
          gp.v < item.v - item.halfV + 10 && gp.v > item.v - item.halfV - item.height * 2.1) {
        occluded = true;
      }
    }

    const a = item.halfU, b = item.halfV, h = item.height;
    const arch = isLm ? 'landmark' : (item.arch || 'apartment');
    const seed = item.seed || (item.u * 0.013 + item.v * 0.017);
    const sMod = Math.abs(Math.sin(seed * 91.7));
    const roof = role ? role.roof : item.roof;
    const wall = role ? role.wall : item.wall;
    const trim = role ? role.trim : item.trim;
    const winCol = role ? role.winCol : item.winCol;
    const neon = role ? role.neon : item.neon;

    // World-locked Octopath HD-2D Pixel Textures per urban architectural archetype!
    const roofTex = arch === 'gable'
      ? tex(sMod > 0.5 ? 'shingle_terracotta' : 'shingle_ochre', roof)
      : arch === 'kiosk'
      ? tex(sMod > 0.5 ? 'shingle_teal' : 'shingle_terracotta', roof)
      : arch === 'warehouse'
      ? tex('shingle_slate', roof)
      : tex('roof_gravel', roof);
    const wallTex = arch === 'gable'
      ? tex(sMod > 0.45 ? 'timber_plaster' : 'brick_warm', wall)
      : arch === 'kiosk'
      ? tex('brick_warm', wall)
      : arch === 'skyscraper'
      ? tex('glass_tower', wall)
      : arch === 'warehouse'
      ? tex('stone_urban', wall)
      : tex(sMod > 0.55 ? 'brick_warm' : 'stone_urban', wall);

    c.save();
    if (occluded) c.globalAlpha = h >= 130 ? 0.34 : 0.44;

    // Ground cast shadow scales proportionally with building height!
    const shScale = Math.min(2.2, Math.max(0.55, h / 82));
    scene.polygon([p(-a - 6, -b + 8, 0), p(a + 22 * shScale, -b + 12 * shScale, 0), p(a + 28 * shScale, b + 20 * shScale, 0), p(-a + 8, b + 16 * shScale, 0)], 'rgba(4,6,10,.52)');
    box(-a - 4, a + 4, -b - 4, b + 4, 0, 7, '#4c4b49', '#252830');

    if (arch === 'kiosk') {
      // 1) Low-Rise 1-Story Brick Pixel Storefront / Kiosk with striped awning & rooftop signboard!
      box(-a, a, -b, b, 7, h, roofTex, wallTex, '#141820');
      box(-a - 2, a + 2, -b - 2, b + 2, h - 4, h + 3, roofTex, trim, '#141820');
      for (let wu = -a + 14; wu < a - 28; wu += 48) {
        if (oct) oct.drawPixelWindow(scene, [p(wu, b + 0.6, 11), p(wu + 34, b + 0.6, 11), p(wu + 34, b + 0.6, h - 9), p(wu, b + 0.6, h - 9)], true, '#ffe08c');
        else scene.polygon([p(wu, b + 0.6, 11), p(wu + 34, b + 0.6, 11), p(wu + 34, b + 0.6, h - 9), p(wu, b + 0.6, h - 9)], winCol, '#171c26', 1);
      }
      for (let ax = -a + 6; ax < a - 14; ax += 22) {
        const stripe = Math.round((ax + a) / 22) % 2 === 0 ? trim : '#ece6d8';
        scene.polygon([p(ax, b + 0.8, h - 6), p(Math.min(a - 4, ax + 21), b + 0.8, h - 6), p(Math.min(a - 4, ax + 21), b + 22, h - 14), p(ax, b + 22, h - 14)], stripe, '#181c22', 0.6);
      }
      box(-a * 0.55, a * 0.55, b * 0.45, b * 0.72, h + 3, h + 15, trim, '#1e2430', '#10141c');
      box(-a * 0.65, -a * 0.25, -b * 0.5, -b * 0.1, h + 3, h + 11, '#707884', '#404650');
    } else if (arch === 'gable') {
      // 2) Octopath Pitched Shingled-Roof Half-Timbered Townhouse + Glowing Pixel Windows + Chimney!
      const eaveH = Math.round(h * 0.64), ridgeH = h + 18;
      box(-a, a, -b, b, 7, eaveH, roofTex, wallTex, '#14171f');
      const fls = Math.max(1, Math.floor((eaveH - 14) / 24));
      for (let fl = 0; fl < fls; fl++) {
        const z0 = 14 + fl * 22, z1 = z0 + 13;
        for (let wu = -a + 18; wu < a - 24; wu += 40) {
          const lit = hash2(wu + fl * 37, seed * 19) > 0.30;
          if (oct) oct.drawPixelWindow(scene, [p(wu, b + 0.6, z0), p(wu + 20, b + 0.6, z0), p(wu + 20, b + 0.6, z1), p(wu, b + 0.6, z1)], lit, '#ffd67a');
          else scene.polygon([p(wu, b + 0.6, z0), p(wu + 20, b + 0.6, z0), p(wu + 20, b + 0.6, z1), p(wu, b + 0.6, z1)], lit ? winCol : '#1a2029', '#12151c', 0.8);
        }
        for (let wv = -b + 18; wv < b - 24; wv += 42) {
          const lit = hash2(wv + fl * 29, seed * 23) > 0.38;
          if (oct) oct.drawPixelWindow(scene, [p(a + 0.6, wv, z0), p(a + 0.6, wv + 20, z0), p(a + 0.6, wv + 20, z1), p(a + 0.6, wv, z1)], lit, '#ffc966');
          else scene.polygon([p(a + 0.6, wv, z0), p(a + 0.6, wv + 20, z0), p(a + 0.6, wv + 20, z1), p(a + 0.6, wv, z1)], lit ? winCol : '#151b23', '#10141c', 0.8);
        }
      }
      const ov = 7;
      scene.polygon([p(-a - ov, -b - ov, eaveH - 2), p(a + ov, -b - ov, eaveH - 2), p(a + ov, 0, ridgeH), p(-a - ov, 0, ridgeH)], roofTex, '#1c181a', 1.1);
      scene.polygon([p(-a - ov, 0, ridgeH), p(a + ov, 0, ridgeH), p(a + ov, b + ov, eaveH - 2), p(-a - ov, b + ov, eaveH - 2)], roofTex, '#1c181a', 1.1);
      scene.polygon([p(a, -b, eaveH), p(a, 0, ridgeH), p(a, b, eaveH)], wallTex, '#161820', 1);
      scene.line([p(-a - ov, 0, ridgeH), p(a + ov, 0, ridgeH)], '#e6dcc8', 2.4);
      box(-a * 0.48, -a * 0.28, -b * 0.42, -b * 0.16, eaveH, ridgeH + 12, '#7d4a42', '#522f2a', '#1b1414');
    } else if (arch === 'warehouse') {
      // 3) Industrial Stone & Slate Sawtooth Factory Roof + Steel Roll-up Doors!
      const wallH = Math.round(h * 0.72);
      box(-a, a, -b, b, 7, wallH, roofTex, wallTex, '#13161e');
      for (let du = -a + 18; du < a - 44; du += 68) {
        scene.polygon([p(du, b + 0.6, 8), p(du + 42, b + 0.6, 8), p(du + 42, b + 0.6, Math.min(wallH - 8, 36)), p(du, b + 0.6, Math.min(wallH - 8, 36))], '#2c333d', '#8a96a6', 1.2);
        scene.line([p(du + 3, b + 1, 18), p(du + 39, b + 1, 18)], '#5d6878', 1.2);
        scene.line([p(du + 3, b + 1, 26), p(du + 39, b + 1, 26)], '#5d6878', 1.2);
      }
      if (item.sawtooth) {
        const bays = 3, stepU = (a * 2) / bays, peakH = h + 14;
        for (let k = 0; k < bays; k++) {
          const u0 = -a + k * stepU, u1 = u0 + stepU;
          scene.polygon([p(u0, -b, wallH), p(u0, b, wallH), p(u1 - 8, b, peakH), p(u1 - 8, -b, peakH)], roofTex, '#181c24', 1);
          scene.polygon([p(u1 - 8, -b, peakH), p(u1 - 8, b, peakH), p(u1, b, wallH), p(u1, -b, wallH)], winCol, '#1b222c', 0.9);
        }
      } else {
        box(-a + 2, a - 2, -b * 0.78, b * 0.78, wallH, wallH + 12, roofTex, '#3a4552', '#171c24');
        box(-a + 4, a - 4, -b * 0.46, b * 0.46, wallH + 12, h + 8, '#667585', roofTex, trim);
        for (let rx = -a + 26; rx < a - 20; rx += 46) {
          scene.line([p(rx, -b * 0.78, wallH + 12), p(rx, -b * 0.46, h + 8), p(rx, b * 0.46, h + 8), p(rx, b * 0.78, wallH + 12)], '#252d38', 1.5);
        }
      }
    } else if (arch === 'terrace') {
      // 4) Twin-Tier Stepped Commercial Plaza with Masonry Walls & Rooftop Garden!
      const baseH = Math.round(h * 0.48);
      box(-a, a, -b, b, 7, baseH, roofTex, wallTex, '#13161e');
      box(-a - 2, a + 2, -b - 2, b + 2, baseH - 4, baseH + 3, '#5c6675', trim, '#161a22');
      for (let wu = -a + 16; wu < a - 26; wu += 44) {
        if (oct) oct.drawPixelWindow(scene, [p(wu, b + 0.6, 13), p(wu + 28, b + 0.6, 13), p(wu + 28, b + 0.6, baseH - 10), p(wu, b + 0.6, baseH - 10)], true, '#ffdc82');
        else scene.polygon([p(wu, b + 0.6, 13), p(wu + 28, b + 0.6, 13), p(wu + 28, b + 0.6, baseH - 10), p(wu, b + 0.6, baseH - 10)], winCol, '#141820', 0.9);
      }
      const towerLeft = seed % 1 > 0.5;
      const tu0 = towerLeft ? -a + 8 : 2, tu1 = towerLeft ? -2 : a - 8;
      const gu0 = towerLeft ? 10 : -a + 12, gu1 = towerLeft ? a - 12 : -10;
      scene.polygon([p(gu0, -b + 14, baseH + 3.5), p(gu1, -b + 14, baseH + 3.5), p(gu1, b - 14, baseH + 3.5), p(gu0, b - 14, baseH + 3.5)], '#2e5e3c', '#6bb078', 1.2);
      box(tu0, tu1, -b + 10, b - 10, baseH + 3, h, roofTex, wallTex, '#141820');
      box(tu0 - 2, tu1 + 2, -b + 8, b - 8, h - 4, h + 3, roofTex, trim, '#181c24');
      for (let z = baseH + 14; z < h - 14; z += 22) {
        for (let wu = tu0 + 12; wu < tu1 - 20; wu += 34) {
          const lit = hash2(wu + z, seed * 21) > 0.32;
          if (oct) oct.drawPixelWindow(scene, [p(wu, b - 9.4, z), p(wu + 18, b - 9.4, z), p(wu + 18, b - 9.4, z + 11), p(wu, b - 9.4, z + 11)], lit, '#ffd67a');
          else scene.polygon([p(wu, b - 9.4, z), p(wu + 18, b - 9.4, z), p(wu + 18, b - 9.4, z + 11), p(wu, b - 9.4, z + 11)], lit ? winCol : '#18212b', '#10141c', 0.8);
        }
      }
      if (neon) scene.line([p(tu0 + 8, b - 8.5, h + 2), p(tu1 - 8, b - 8.5, h + 2)], neon, 3.4);
    } else if (arch === 'skyscraper') {
      // 5) Towering Setback Pixel-Glass Skyscraper!
      const pH = 34, midH = Math.round(h * 0.78);
      box(-a, a, -b, b, 7, pH, '#485466', tex('stone_urban', '#27313d'), '#12161e');
      box(-a * 0.86, a * 0.86, -b * 0.84, b * 0.84, pH, midH, roofTex, wallTex, '#101722');
      box(-a * 0.66, a * 0.66, -b * 0.64, b * 0.64, midH, h, '#486682', wallTex, trim);
      const sw = a * 0.86, sb = b * 0.84;
      for (let z = pH + 10; z < midH - 10; z += 18) {
        const litBand = hash2(z * 1.7, seed * 33) > 0.24;
        scene.polygon([p(-sw + 8, sb + 0.6, z), p(sw - 8, sb + 0.6, z), p(sw - 8, sb + 0.6, z + 9), p(-sw + 8, sb + 0.6, z + 9)], litBand ? winCol : '#182a3b', '#0d1520', 0.7);
        scene.polygon([p(sw + 0.6, -sb + 8, z), p(sw + 0.6, sb - 8, z), p(sw + 0.6, sb - 8, z + 9), p(sw + 0.6, -sb + 8, z + 9)], litBand ? '#4687ab' : '#132230', '#0d1520', 0.7);
      }
      for (let z = midH + 10; z < h - 10; z += 18) {
        scene.polygon([p(-a * 0.60, b * 0.64 + 0.6, z), p(a * 0.60, b * 0.64 + 0.6, z), p(a * 0.60, b * 0.64 + 0.6, z + 9), p(-a * 0.60, b * 0.64 + 0.6, z + 9)], winCol, '#0d1520', 0.7);
      }
      scene.line([p(-a * 0.66, b * 0.64 + 1, h), p(a * 0.66, b * 0.64 + 1, h)], trim, 3.2);
      if (item.helipad) {
        const hp = scene.at(...p(0, 0, h + 2));
        c.strokeStyle = '#ffe17a'; c.lineWidth = 2;
        c.beginPath(); c.ellipse(hp.x, hp.y, 18, 11, 0, 0, TAU); c.stroke();
        c.font = '800 11px Arial'; c.fillStyle = '#ffe17a'; c.textAlign = 'center';
        c.fillText('H', hp.x, hp.y + 4);
      } else {
        const blink = Math.sin(time * 5 + seed * 10) > 0;
        for (const ox of [-a * 0.22, a * 0.22]) {
          scene.line([p(ox, 0, h), p(ox, 0, h + 42)], '#b6c9db', 2.4);
          const tip = scene.at(...p(ox, 0, h + 44));
          c.fillStyle = blink ? '#ff2a4a' : '#7a1929';
          c.beginPath(); c.arc(tip.x, tip.y, blink ? 3.8 : 2.4, 0, TAU); c.fill();
        }
      }
    } else {
      // 6) Mid-Rise Urban Pixel Masonry Apartment / Landmark Base Structure!
      box(-a, a, -b, b, 7, h, roofTex, wallTex, '#13161e');
      box(-a - 3, a + 3, -b - 3, b + 3, h - 5, h + 4, roofTex, trim, '#181c24');
      const floors = Math.max(2, Math.floor((h - 22) / 26));
      for (let fl = 0; fl < floors; fl++) {
        const z0 = 18 + fl * 25, z1 = z0 + 14;
        for (let wu = -a + 20; wu < a - 28; wu += 44) {
          const lit = hash2(wu + fl * 47, seed * 19) > (isLm ? 0.22 : 0.36);
          if (oct) oct.drawPixelWindow(scene, [p(wu, b + 0.5, z0), p(wu + 24, b + 0.5, z0), p(wu + 24, b + 0.5, z1), p(wu, b + 0.5, z1)], lit, isLm ? winCol : '#ffd880');
          else scene.polygon([p(wu, b + 0.5, z0), p(wu + 24, b + 0.5, z0), p(wu + 24, b + 0.5, z1), p(wu, b + 0.5, z1)], lit ? winCol : '#18212b', '#12161f', 0.8);
          if (!isLm && fl > 0 && (fl + Math.round(wu)) % 2 === 0) {
            scene.polygon([p(wu - 2, b + 0.5, z0 - 2), p(wu + 26, b + 0.5, z0 - 2), p(wu + 26, b + 11, z0 - 2), p(wu - 2, b + 11, z0 - 2)], trim, '#161a22', 0.7);
          }
        }
        for (let wv = -b + 20; wv < b - 28; wv += 48) {
          const lit = hash2(wv + fl * 31, seed * 29) > (isLm ? 0.28 : 0.44);
          if (oct) oct.drawPixelWindow(scene, [p(a + 0.5, wv, z0), p(a + 0.5, wv + 24, z0), p(a + 0.5, wv + 24, z1), p(a + 0.5, wv, z1)], lit, isLm ? winCol : '#ffc866');
          else scene.polygon([p(a + 0.5, wv, z0), p(a + 0.5, wv + 24, z0), p(a + 0.5, wv + 24, z1), p(a + 0.5, wv, z1)], lit ? winCol : '#131a22', '#10141c', 0.8);
        }
      }
      if (neon) {
        scene.line([p(-a + 14, b + 1.5, h + 1), p(a - 14, b + 1.5, h + 1)], neon, isLm ? 4.2 : 2.8);
      }
      if (!isLm) {
        // Rooftop stairwell penthouse + classic wooden/steel water tower on stilts!
        box(-a * 0.58, -a * 0.14, -b * 0.52, -b * 0.08, h + 4, h + 20, '#5a6069', '#363b42');
        if (item.waterTower) {
          const wx = a * 0.36, wy = -b * 0.25;
          for (const [dx, dy] of [[-8, -8], [8, -8], [8, 8], [-8, 8]]) {
            scene.line([p(wx + dx, wy + dy, h + 4), p(wx + dx * 0.7, wy + dy * 0.7, h + 18)], '#6c737d', 1.6);
          }
          box(wx - 12, wx + 12, wy - 12, wy + 12, h + 17, h + 36, '#876c52', '#5c4734', '#261e18');
          const wtTop = scene.at(...p(wx, wy, h + 44));
          const wtL = scene.at(...p(wx - 13, wy, h + 36)), wtR = scene.at(...p(wx + 13, wy, h + 36));
          c.fillStyle = '#474f59'; c.beginPath(); c.moveTo(wtL.x, wtL.y); c.lineTo(wtTop.x, wtTop.y); c.lineTo(wtR.x, wtR.y); c.closePath(); c.fill();
        }
      }
    }

    // Functional Landmark Rooftop Visual Signatures!
    if (isLm) {
      const raided = scene.vehicleState?.extraction?.raided?.has(item.id);
      if (item.type === 'pharmacy' || item.type === 'hospital') {
        const hp = scene.at(...p(0, 0, h + 5));
        c.fillStyle = item.type === 'pharmacy' ? '#52ffa8' : '#ff3d5a';
        c.fillRect(hp.x - 16, hp.y - 4.5, 32, 9);
        c.fillRect(hp.x - 5.5, hp.y - 12, 11, 24);
      } else if (item.type === 'police') {
        const flash = Math.sin(time * 9) > 0;
        box(-46, 46, -14, 14, h + 4, h + 15, '#324154', '#1f2836');
        scene.line([p(-34, 0, h + 17), p(-4, 0, h + 17)], flash ? '#ff3355' : '#661a28', 5);
        scene.line([p(4, 0, h + 17), p(34, 0, h + 17)], flash ? '#1c3e6b' : '#4da6ff', 5);
      } else if (item.type === 'restaurant' || item.type === 'gas') {
        for (let ax = -a + 12; ax < a - 16; ax += 28) {
          const col = Math.round((ax + a) / 28) % 2 === 0 ? trim : wall;
          scene.polygon([p(ax, b + 1, 34), p(ax + 26, b + 1, 34), p(ax + 26, b + 28, 24), p(ax, b + 28, 24)], col, '#1e1c22', 0.6);
        }
      } else if (item.type === 'bank') {
        box(-a * 0.5, a * 0.5, -b * 0.45, b * 0.45, h + 4, h + 22, '#696250', '#c7a448');
      } else if (item.type === 'depot') {
        box(-a * 0.6, -a * 0.05, -b * 0.4, b * 0.3, h + 4, h + 20, '#625678', '#3c344d');
      }

      if (!occluded) {
        const labelPt = scene.at(...p(0, b * 0.1, h + 16));
        const padPt = scene.at(item.pad.x, item.pad.y, 14);
        const title = `[${role.roleName}] ${item.name}`;
        const sub = raided ? '회수 완료' : role.hint;
        scene.deferText(tc => {
          tc.save();
          tc.font = '800 12px "Malgun Gothic", Arial, sans-serif';
          tc.textAlign = 'center';
          const tw = tc.measureText(title).width + 16;
          tc.fillStyle = raided ? 'rgba(20,24,30,.78)' : 'rgba(11,15,22,.88)';
          tc.strokeStyle = raided ? '#687280' : role.color;
          tc.lineWidth = 1.4;
          tc.fillRect(labelPt.x - tw / 2, labelPt.y - 12, tw, 20);
          tc.strokeRect(labelPt.x - tw / 2, labelPt.y - 12, tw, 20);
          tc.fillStyle = raided ? '#98a2b0' : role.sign;
          tc.fillText(title, labelPt.x, labelPt.y + 2);
          // Curbside raid pad floating badge
          tc.font = '700 10px "Malgun Gothic", Arial, sans-serif';
          const sw = tc.measureText(sub).width + 12;
          tc.fillStyle = 'rgba(10,13,18,.82)';
          tc.fillRect(padPt.x - sw / 2, padPt.y - 9, sw, 16);
          tc.fillStyle = raided ? '#87919e' : role.color;
          tc.fillText(sub, padPt.x, padPt.y + 3);
          tc.restore();
        });
      }
    }
    c.restore();
  }

  // =========================================================================
  // 8. ZOOMED LOCAL TACTICAL RADAR + [M] FULL-CITY METROPOLIS MAP OVERLAY
  // =========================================================================
  function drawMinimap(scene, g) {
    if (!g || scene.width < 520 || scene.height < 420) return;
    const c = scene.ctx;
    const gp = local(g.x, g.y);
    const mw = 166, mh = 158;
    const x0 = 128, y0 = scene.height - mh - 96;
    const pad = 6, hdr = 19;
    const ox = x0 + pad, oy = y0 + hdr + pad;
    const innerW = mw - pad * 2, innerH = mh - hdr - pad * 2;
    const cx = ox + innerW * 0.5, cy = oy + innerH * 0.5;
    const span = 3400; // Local street radar window (±3,400u around vehicle!)
    const toX = u => cx + ((u - gp.u) / span) * (innerW * 0.5);
    const toY = v => cy + ((v - gp.v) / span) * (innerH * 0.5);
    const sc = (innerW * 0.5) / span;

    c.save();
    // Extraction Cargo + Towed Trailer + Weight Drag status bar cleanly above local radar!
    const ext = g.extraction;
    if (ext) {
      const hasLoot = ext.inv && globalThis.IronLoot;
      const bagGrid = hasLoot ? IronLoot.activeBagGrid(ext.inv) : null;
      const bagSt = hasLoot ? IronLoot.gridStats(bagGrid) : { used: 0, total: 0, value: 0, count: 0, weight: 0 };
      const safeSt = hasLoot ? IronLoot.gridStats(ext.inv.safe) : { used: 0, total: 2, value: 0, count: 0, weight: 0 };
      const pen = hasLoot ? IronLoot.speedPenaltyInfo(ext.inv, (ext.buffs?.ignoreWeightUntil || 0) > g.time) : { totalKg: 0, totalDrag: 0 };
      const totalVal = (ext.credits || 0) + bagSt.value + safeSt.value;
      const pillY = y0 - 25, pillW = mw + 96;
      c.fillStyle = 'rgba(11, 15, 22, 0.92)';
      c.strokeStyle = pen.totalDrag >= 0.28 ? 'rgba(255, 118, 128, 0.72)' : 'rgba(240, 198, 108, 0.58)';
      c.lineWidth = 1.2;
      c.fillRect(x0, pillY, pillW, 21);
      c.strokeRect(x0, pillY, pillW, 21);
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
      c.fillStyle = '#7de8b8';
      c.textAlign = 'right';
      c.fillText(`금고 ${safeSt.used}/${safeSt.total} [F/M]`, x0 + pillW - 6, pillY + 14);
    }

    // Radar Frame
    c.fillStyle = 'rgba(10, 13, 20, 0.86)';
    c.strokeStyle = 'rgba(145, 170, 198, 0.48)';
    c.lineWidth = 1.4;
    c.fillRect(x0, y0, mw, mh);
    c.strokeRect(x0, y0, mw, mh);

    // Header: District Name
    c.fillStyle = 'rgba(24, 32, 44, 0.92)';
    c.fillRect(x0 + 1, y0 + 1, mw - 2, hdr);
    c.font = '700 10px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#f2cc7c';
    c.textAlign = 'left';
    c.fillText(districtAt(g.x, g.y), x0 + 6, y0 + 13);

    // Clipped local street radar interior
    c.save();
    c.beginPath(); c.rect(ox, oy, innerW, innerH); c.clip();
    c.fillStyle = '#131720';
    c.fillRect(ox, oy, innerW, innerH);

    // Nearby buildings & parks
    const chunks = chunksInUV(gp.u - span, gp.u + span, gp.v - span, gp.v + span);
    for (const ch of chunks) {
      for (const pk of ch.parks) {
        c.fillStyle = pk.kind === 'park' ? 'rgba(58, 132, 82, 0.42)' : 'rgba(90, 102, 122, 0.28)';
        c.fillRect(toX(pk.u0), toY(pk.v0), (pk.u1 - pk.u0) * sc, (pk.v1 - pk.v0) * sc);
      }
      for (const b of ch.buildings) {
        const isLm = b.kind === 'landmark';
        const raided = isLm && ext?.raided?.has(b.id);
        c.fillStyle = isLm ? (raided ? '#555d69' : b.role.color) : '#37404e';
        c.fillRect(toX(b.u - b.halfU), toY(b.v - b.halfV), b.halfU * 2 * sc, b.halfV * 2 * sc);
      }
      if (ch.deptStore) {
        // Draw breached Department Store outline + interior atrium dot on local radar!
        const ds = ch.deptStore;
        c.fillStyle = 'rgba(255, 112, 217, 0.16)';
        c.fillRect(toX(ds.u - ds.halfU), toY(ds.v - ds.halfV), ds.halfU * 2 * sc, ds.halfV * 2 * sc);
        c.fillStyle = '#ff70d9';
        for (const w of ds.walls) {
          c.fillRect(toX(w.u - w.halfU), toY(w.v - w.halfV), Math.max(1.6, w.halfU * 2 * sc), Math.max(1.6, w.halfV * 2 * sc));
        }
      }
    }

    // Perimeter line inside radar if nearby
    c.strokeStyle = 'rgba(225, 140, 65, 0.85)'; c.lineWidth = 1.8;
    const rStep = 500;
    c.beginPath();
    for (let v = gp.v - span; v <= gp.v + span; v += rStep) {
      const lx = toX(leftEdge(v)), ly = toY(v);
      if (v === gp.v - span) c.moveTo(lx, ly); else c.lineTo(lx, ly);
    }
    c.stroke();
    c.beginPath();
    for (let v = gp.v - span; v <= gp.v + span; v += rStep) {
      const rx = toX(rightEdge(v)), ry = toY(v);
      if (v === gp.v - span) c.moveTo(rx, ry); else c.lineTo(rx, ry);
    }
    c.stroke();

    // Enemies, snipers & bosses
    for (let i = 0; i < (scene.enemies || []).length; i++) {
      const e = scene.enemies[i];
      if (e.dead) continue;
      const ep = local(e.x, e.y);
      if (Math.abs(ep.u - gp.u) > span || Math.abs(ep.v - gp.v) > span) continue;
      const ex = toX(ep.u), ey = toY(ep.v);
      if (e.kind === 'boss' || e.finale) {
        c.fillStyle = '#ff3658';
        c.beginPath(); c.moveTo(ex, ey - 4.5); c.lineTo(ex + 4.5, ey); c.lineTo(ex, ey + 4.5); c.lineTo(ex - 4.5, ey); c.closePath(); c.fill();
      } else if (globalThis.IronCombat?.isRaider?.(e.kind)) {
        const gs = e.raider?.gradeSpec;
        const gLvl = gs?.grade || 1;
        const rCol = gs?.color || (e.kind === 'raider_mule' ? '#ffd24c' : e.kind === 'raider_truck' ? '#ff5842' : e.kind === 'raider_tank' ? '#ff9238' : e.kind === 'raider_squad' ? '#ff4c70' : '#58d6b8');
        // Subtle trailing cargo trailer blip on radar
        const rTr = e.raider?.trailer;
        if (rTr) {
          const rtp = local(rTr.x, rTr.y);
          if (Math.abs(rtp.u - gp.u) <= span && Math.abs(rtp.v - gp.v) <= span) {
            const rtx = toX(rtp.u), rty = toY(rtp.v);
            c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 0.9;
            c.beginPath(); c.moveTo(ex, ey); c.lineTo(rtx, rty); c.stroke();
            const tSz = 1.6 + gLvl * 0.32;
            c.fillStyle = rCol; c.strokeStyle = '#120a08'; c.lineWidth = 0.9;
            c.fillRect(rtx - tSz, rty - tSz, tSz * 2, tSz * 2);
            c.strokeRect(rtx - tSz, rty - tSz, tSz * 2, tSz * 2);
          }
        }
        const rSz = 2.5 + gLvl * 0.45;
        c.fillStyle = rCol; c.strokeStyle = gLvl >= 5 ? '#fff6c2' : '#120a08'; c.lineWidth = gLvl >= 4 ? 1.4 : 1.1;
        if (gLvl >= 4) {
          // High-tier Epic/Legendary raiders appear as bold diamonds on radar
          c.beginPath(); c.moveTo(ex, ey - rSz * 1.15); c.lineTo(ex + rSz * 1.15, ey); c.lineTo(ex, ey + rSz * 1.15); c.lineTo(ex - rSz * 1.15, ey); c.closePath();
          c.fill(); c.stroke();
        } else {
          c.fillRect(ex - rSz, ey - rSz, rSz * 2, rSz * 2); c.strokeRect(ex - rSz, ey - rSz, rSz * 2, rSz * 2);
        }
      } else if (e.sniper) {
        c.fillStyle = '#ff1845'; c.fillRect(ex - 1.7, ey - 1.7, 3.4, 3.4);
      } else if (i % 2 === 0) {
        c.fillStyle = 'rgba(235, 130, 130, 0.45)'; c.fillRect(ex - 0.9, ey - 0.9, 1.8, 1.8);
      }
    }

    // Rescues
    for (const npc of scene.rescues || []) {
      if (npc.dead) continue;
      const np = local(npc.x, npc.y);
      c.fillStyle = '#6cf0ff';
      c.beginPath(); c.arc(toX(np.u), toY(np.v), 2.8, 0, TAU); c.fill();
    }

    // Friendly Extraction Rescue Vehicle on local radar!
    const rv = ext?.rescue || ext?.missedConvoy;
    if (rv) {
      const rp = local(rv.x, rv.y);
      if (Math.abs(rp.u - gp.u) <= span && Math.abs(rp.v - gp.v) <= span) {
        c.fillStyle = '#52ffa8'; c.strokeStyle = '#082018'; c.lineWidth = 1.2;
        c.beginPath(); c.arc(toX(rp.u), toY(rp.v), 4.2, 0, TAU); c.fill(); c.stroke();
      }
    }

    // Loose items & parked containers/trailers are NOT marked on the radar (discovered in-world!),
    // EXCEPT player's own emergency-detached trailer & defeated raider reward trailers so you can reclaim them!
    for (const tr of scene.worldTrailers || []) {
      if (!tr.playerDropped && !tr.fromRaider) continue;
      if (tr.fromRaider && !tr.playerDropped && tr.seenOnScreen) continue;
      const tp = local(tr.x, tr.y);
      const dx = tp.u - gp.u, dy = tp.v - gp.v, d = Math.hypot(dx, dy);
      if (tr.fromRaider && !tr.playerDropped && d > span * 1.15 && (tr.raiderGrade || 1) < 4) continue;
      const a = Math.atan2(dy, dx);
      const tx = d < span ? toX(tp.u) : cx + Math.cos(a) * (innerW * 0.43);
      const ty = d < span ? toY(tp.v) : cy + Math.sin(a) * (innerH * 0.43);
      if (tr.playerDropped) {
        c.fillStyle = '#ffe066'; c.strokeStyle = '#1c1506'; c.lineWidth = 1.4;
        c.fillRect(tx - 4.2, ty - 3.2, 8.4, 6.4); c.strokeRect(tx - 4.2, ty - 3.2, 8.4, 6.4);
        c.fillStyle = '#52ffa8'; c.fillRect(tx - 1.5, ty - 1.2, 3, 2.4);
      } else {
        const rgCol = globalThis.IronLoot?.RAIDER_GRADES?.[(tr.raiderGrade || 1) - 1]?.color || '#ffc64a';
        c.fillStyle = rgCol; c.strokeStyle = '#140e06'; c.lineWidth = 1.3;
        c.fillRect(tx - 3.8, ty - 2.8, 7.6, 5.6); c.strokeRect(tx - 3.8, ty - 2.8, 7.6, 5.6);
        c.fillStyle = '#ffffff'; c.fillRect(tx - 1.2, ty - 1.0, 2.4, 2.0);
      }
    }

    // Active Extraction Flare Zone on local radar!
    if (ext?.flare) {
      const fp = local(ext.flare.x, ext.flare.y);
      const fx = toX(fp.u), fy = toY(fp.v);
      c.strokeStyle = '#52ffa8'; c.lineWidth = 1.8;
      c.beginPath(); c.arc(fx, fy, Math.max(6, ext.flare.r * sc), 0, TAU); c.stroke();
    }

    // Unpulled Button-Lever stations on local radar (bright amber square with spark!)
    for (const ex of runExits) {
      if (!ex.active || ex.kind !== 'lever' || !ex.lever || ex.lever.pulled) continue;
      const lp = ex.lever;
      const dx = lp.u - gp.u, dy = lp.v - gp.v, dist = Math.hypot(dx, dy);
      if (dist > span * 1.6) continue;
      const a = Math.atan2(dy, dx);
      const lx = dist < span ? toX(lp.u) : cx + Math.cos(a) * (innerW * 0.42);
      const ly = dist < span ? toY(lp.v) : cy + Math.sin(a) * (innerH * 0.42);
      c.fillStyle = '#ffbe42'; c.strokeStyle = '#1b1306'; c.lineWidth = 1.3;
      c.fillRect(lx - 3.6, ly - 3.6, 7.2, 7.2); c.strokeRect(lx - 3.6, ly - 3.6, 7.2, 7.2);
    }

    // Directional pointers along radar rim toward all ACTIVE Extraction Exits (colored by Open / Lever / Wall!)
    for (const ex of runExits) {
      if (!ex.active) continue;
      const dx = ex.u - gp.u, dy = ex.v - gp.v, dist = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const ix = dist < span ? toX(ex.u) : cx + Math.cos(a) * (innerW * 0.44);
      const iy = dist < span ? toY(ex.v) : cy + Math.sin(a) * (innerH * 0.44);
      const passable = isExitPassable(ex);
      const col = passable ? '#52ffa8' : ex.kind === 'lever' ? '#ffbe42' : '#ff4268';
      c.save(); c.translate(ix, iy); c.rotate(a);
      c.fillStyle = col; c.strokeStyle = '#081a12'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(6, 0); c.lineTo(-4.5, -4); c.lineTo(-2.5, 0); c.lineTo(-4.5, 4); c.closePath();
      c.fill(); c.stroke();
      c.restore();
    }

    // Player heading arrow
    const dir = local(Math.cos(g.hull), Math.sin(g.hull));
    c.save(); c.translate(cx, cy); c.rotate(Math.atan2(dir.v, dir.u));
    c.fillStyle = '#ffdf78'; c.strokeStyle = '#0a0d12'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(6, 0); c.lineTo(-4.2, -3.8); c.lineTo(-2.2, 0); c.lineTo(-4.2, 3.8); c.closePath();
    c.fill(); c.stroke();
    c.restore();

    c.restore(); // end radar interior clip

    // Nearest Active Exit Distance Strip at bottom edge of radar (preferring immediately passable!)
    const activeList = runExits.filter(ex => ex.active);
    const openList = activeList.filter(isExitPassable);
    const targetList = openList.length ? openList : activeList;
    let nearEx = targetList[0] || runExits[0], nearD = Infinity;
    for (const ex of targetList) {
      const d = Math.hypot(gp.u - ex.u, gp.v - ex.v);
      if (d < nearD) { nearD = d; nearEx = ex; }
    }
    const secAway = Math.round(nearD / 180);
    const minStr = secAway >= 60 ? `${Math.floor(secAway / 60)}분 ${secAway % 60}초` : `${secAway}초`;
    const tagTxt = isExitPassable(nearEx) ? '' : nearEx.kind === 'lever' ? ' [레버]' : ' [장벽]';
    c.font = '700 9.5px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = isExitPassable(nearEx) ? '#72ffba' : nearEx.kind === 'lever' ? '#ffd26b' : '#ff7b96';
    c.textAlign = 'center';
    c.fillText(`최단 탈출: ${nearEx.short}${tagTxt} (~${minStr})`, x0 + mw * 0.5, y0 + mh - 3);

    // If Full-City Map Overlay is toggled ON ([M] key), render the entire 5m x 10m organic metropolis!
    if (scene.cityFullMap) drawFullCityMap(scene, g);

    c.restore();
  }

  function drawFullCityMap(scene, g) {
    const c = scene.ctx, W = scene.width, H = scene.height;
    const panelH = Math.min(H - 96, 610);
    const panelW = Math.min(W - 60, Math.round(panelH * 0.68) + 205);
    const px = Math.round((W - panelW) * 0.5), py = Math.round((H - panelH) * 0.5);
    const mapW = Math.round((panelH - 54) * 0.54), mapH = panelH - 54;
    const mx = px + 18, my = py + 38;
    const mapU = u => mx + ((u + MAX_HALF_U) / (MAX_HALF_U * 2)) * mapW;
    const mapV = v => my + ((v + MAX_HALF_V) / (MAX_HALF_V * 2)) * mapH;
    const ext = g.extraction;

    c.save();
    // Backdrop panel
    c.fillStyle = 'rgba(9, 13, 21, 0.93)';
    c.strokeStyle = 'rgba(130, 166, 206, 0.65)';
    c.lineWidth = 1.8;
    c.fillRect(px, py, panelW, panelH);
    c.strokeRect(px, py, panelW, panelH);

    // Header
    c.fillStyle = 'rgba(24, 34, 48, 0.95)';
    c.fillRect(px + 1, py + 1, panelW - 2, 28);
    c.font = '800 13px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#f5d282'; c.textAlign = 'left';
    c.fillText('구도심 봉쇄구역 · 전체 작전 지도 (가로 5분 × 세로 10분)', px + 14, py + 19);
    c.font = '700 11px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#ffe184'; c.textAlign = 'right';
    c.fillText('⏸ 일시정지 중 · [M] / [ESC] 닫기', px + panelW - 14, py + 19);

    // Map ocean/wasteland background
    c.fillStyle = '#0c1018';
    c.fillRect(mx, my, mapW, mapH);

    // Organic Real-City Polygon Silhouette!
    c.beginPath();
    for (let v = -MAX_HALF_V; v <= MAX_HALF_V; v += 1800) {
      const x = mapU(leftEdge(v)), y = mapV(v);
      if (v === -MAX_HALF_V) c.moveTo(x, y); else c.lineTo(x, y);
    }
    for (let v = MAX_HALF_V; v >= -MAX_HALF_V; v -= 1800) {
      c.lineTo(mapU(rightEdge(v)), mapV(v));
    }
    c.closePath();
    c.fillStyle = '#1b2230'; c.fill();
    c.strokeStyle = '#d45a52'; c.lineWidth = 2.2; c.stroke();

    // Major arterial highways, district color overlays & 2 diagonal avenues inside city silhouette
    c.save(); c.clip();
    // Subtle district color tinting on full map!
    const tint = (u0, v0, u1, v1, col) => {
      c.fillStyle = col;
      c.fillRect(mapU(u0), mapV(v0), mapU(u1) - mapU(u0), mapV(v1) - mapV(v0));
    };
    tint(-4500, -54000, 27000, -17500, 'rgba(110, 165, 220, 0.11)'); // 주거구역
    tint(-27000, -32000, -4500, 2000,  'rgba(218, 138, 102, 0.11)'); // 빌라촌
    tint(-27000, 2000, -2500, 11500,   'rgba(235, 120, 165, 0.11)'); // 골목길
    tint(1500, -17500, 27000, 11500,   'rgba(86, 212, 255, 0.11)');  // 상업구역
    tint(-27000, 11500, 27000, 54000,  'rgba(214, 174, 78, 0.11)');  // 공장구역

    c.strokeStyle = 'rgba(140, 158, 184, 0.25)'; c.lineWidth = 1;
    for (let u = -24000; u <= 24000; u += 6600) {
      c.beginPath(); c.moveTo(mapU(u), my); c.lineTo(mapU(u), my + mapH); c.stroke();
    }
    for (let v = -49000; v <= 49000; v += 7000) {
      c.beginPath(); c.moveTo(mx, mapV(v)); c.lineTo(mx + mapW, mapV(v)); c.stroke();
    }
    c.strokeStyle = 'rgba(235, 192, 102, 0.42)'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(mapU(0), my); c.lineTo(mapU(0), my + mapH); c.stroke();
    c.beginPath(); c.moveTo(mx, mapV(0)); c.lineTo(mx + mapW, mapV(0)); c.stroke();
    // Diagonal historic avenues
    c.strokeStyle = 'rgba(235, 192, 102, 0.28)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(mapU(-18000), mapV(-36000)); c.lineTo(mapU(16000), mapV(32000)); c.stroke();
    c.beginPath(); c.moveTo(mapU(-20000), mapV(20000)); c.lineTo(mapU(12000), mapV(-24000)); c.stroke();

    // District labels cleanly stamped on full city map!
    c.font = '800 9.5px "Malgun Gothic", Arial, sans-serif';
    c.textAlign = 'center';
    for (const [lu, lv, txt, col] of [
      [5000, -30000, '주거구역', '#9ec8f0'],
      [-13500, -14000, '빌라촌', '#f0b89c'],
      [-12000, 6800, '골목길', '#f2a6c6'],
      [13000, -5000, '상업구역', '#8ce6ff'],
      [0, 26000, '공장구역', '#e8ca7e'],
      [-4400, 2400, '대사거리', '#ffe28a'],
      [0, -2400, '중앙 공원', '#86eda8']
    ]) {
      c.fillStyle = col;
      c.fillText(txt, mapU(lu), mapV(lv));
    }
    c.restore();

    // All 5 possible Spawn Points (small subtle rings; active spawn highlighted!)
    for (const sp of CITY_SPAWNS) {
      const sx = mapU(sp.u), sy = mapV(sp.v);
      const isActive = ext?.spawnPoint?.id === sp.id;
      c.strokeStyle = isActive ? '#7dffbe' : 'rgba(180, 210, 240, 0.45)';
      c.lineWidth = isActive ? 1.8 : 1;
      c.beginPath(); c.arc(sx, sy, isActive ? 5.5 : 3.2, 0, TAU); c.stroke();
    }

    // All Functional Landmarks (including Collapsed-Wall Department Store highlighted as a pink diamond!)
    for (const lm of LANDMARKS) {
      const done = ext?.raided?.has(lm.id);
      const lx = mapU(lm.u), ly = mapV(lm.v);
      c.fillStyle = done ? '#545d6b' : lm.role.color;
      c.strokeStyle = '#090d14'; c.lineWidth = 1.2;
      if (lm.type === 'department') {
        c.beginPath(); c.moveTo(lx, ly - 6.5); c.lineTo(lx + 6.5, ly); c.lineTo(lx, ly + 6.5); c.lineTo(lx - 6.5, ly); c.closePath();
        c.fill(); c.stroke();
        c.font = '800 9px "Malgun Gothic", Arial, sans-serif';
        c.fillStyle = '#ffc2f0'; c.textAlign = 'left';
        c.fillText('백화점', lx + 8, ly + 3);
      } else {
        c.beginPath(); c.arc(lx, ly, done ? 3.2 : 4.5, 0, TAU); c.fill(); c.stroke();
      }
    }

    // All 13 Extraction Exits (6~8 Active: Open Green / Lever Amber + Power Cable / Flesh Wall Crimson / 5~7 Closed Gray!)
    let activeOpenCnt = 0, activeLeverCnt = 0, activeWallCnt = 0;
    for (const ex of runExits) {
      const exX = mapU(ex.u), exY = mapV(ex.v);
      if (!ex.active) {
        // Closed sealed exit X mark
        c.strokeStyle = 'rgba(130, 142, 160, 0.55)'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(exX - 4, exY - 4); c.lineTo(exX + 4, exY + 4); c.moveTo(exX + 4, exY - 4); c.lineTo(exX - 4, exY + 4); c.stroke();
        continue;
      }
      const passable = isExitPassable(ex);
      if (passable) activeOpenCnt++;
      else if (ex.kind === 'lever') activeLeverCnt++;
      else if (ex.kind === 'wall') activeWallCnt++;

      // Draw dashed power cable & button-lever marker for Lever exits!
      if (ex.kind === 'lever' && ex.lever) {
        const lx = mapU(ex.lever.u), ly = mapV(ex.lever.v);
        const lCol = ex.lever.pulled ? '#52ffa8' : '#ffbe42';
        c.save();
        c.strokeStyle = lCol; c.lineWidth = 1.4; c.setLineDash([4, 3]);
        c.beginPath(); c.moveTo(exX, exY); c.lineTo(lx, ly); c.stroke();
        c.setLineDash([]);
        c.fillStyle = lCol; c.strokeStyle = '#120e06'; c.lineWidth = 1.3;
        c.fillRect(lx - 4, ly - 4, 8, 8); c.strokeRect(lx - 4, ly - 4, 8, 8);
        c.font = '800 8.5px "Malgun Gothic", Arial, sans-serif';
        c.fillStyle = lCol; c.textAlign = 'center';
        c.fillText(ex.lever.pulled ? '개방됨' : '⚡레버', lx, ly - 6);
        c.restore();
      }

      const col = passable ? '#52ffa8' : ex.kind === 'lever' ? '#ffbe42' : '#ff4268';
      c.fillStyle = col; c.strokeStyle = '#061014'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(exX, exY - 6.5); c.lineTo(exX + 6.5, exY); c.lineTo(exX, exY + 6.5); c.lineTo(exX - 6.5, exY); c.closePath();
      c.fill(); c.stroke();
      const suffix = passable ? '' : ex.kind === 'lever' ? ' 🔒' : ' ☠';
      c.font = '800 9.5px "Malgun Gothic", Arial, sans-serif';
      c.fillStyle = col;
      c.textAlign = ex.dir === 'east' ? 'right' : ex.dir === 'west' ? 'left' : 'center';
      const tx = ex.dir === 'east' ? exX - 9 : ex.dir === 'west' ? exX + 9 : exX;
      const ty = ex.dir === 'north' ? exY + (ex.id === 'exit_nw' ? 26 : 15) : ex.dir === 'south' ? exY - (ex.id === 'exit_south' ? 21 : 10) : exY + 3.5;
      c.fillText(ex.short + suffix, tx, ty);
    }

    // Player's emergency-detached trailers on Full City Map!
    for (const tr of scene.worldTrailers || []) {
      if (!tr.playerDropped) continue;
      const tp = local(tr.x, tr.y);
      const tx = mapU(tp.u), ty = mapV(tp.v);
      c.fillStyle = '#ffe066'; c.strokeStyle = '#1a1406'; c.lineWidth = 1.6;
      c.fillRect(tx - 5, ty - 4, 10, 8); c.strokeRect(tx - 5, ty - 4, 10, 8);
      c.font = '800 9.5px "Malgun Gothic", Arial, sans-serif';
      c.fillStyle = '#ffe680'; c.textAlign = 'left';
      c.fillText(`내 트레일러 (${tr.grid?.items?.length || 0}개)`, tx + 8, ty + 3);
    }

    // Player Position Arrow
    const gp = local(g.x, g.y);
    const ppx = mapU(gp.u), ppy = mapV(gp.v);
    const dir = local(Math.cos(g.hull), Math.sin(g.hull));
    c.save(); c.translate(ppx, ppy); c.rotate(Math.atan2(dir.v, dir.u));
    c.fillStyle = '#ffe078'; c.strokeStyle = '#090c12'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(8, 0); c.lineTo(-5.5, -5); c.lineTo(-3, 0); c.lineTo(-5.5, 5); c.closePath();
    c.fill(); c.stroke();
    c.restore();

    // Right-hand Legend & Extraction Status Column
    const lx0 = mx + mapW + 16;
    let ly = my + 12;
    const activeTotal = activeOpenCnt + activeLeverCnt + activeWallCnt;
    c.textAlign = 'left';
    c.font = '800 12px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#7dffbe'; c.fillText(`▶ 탈출구 (${activeTotal}/13 가동)`, lx0, ly); ly += 18;
    c.font = '600 10.5px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#cad4e0';
    for (const [col, line] of [
      ['#52ffa8', `◆ 개방 탈출구 (${activeOpenCnt}곳) · 즉시 통과`],
      ['#ffbe42', `◆ 레버 탈출구 (${activeLeverCnt}곳) · ⚡레버 [E]`],
      ['#ff587a', `◆ 살점 장벽 (${activeWallCnt}곳) · 돌파 시 개방`],
      ['#8a95a6', `✕ 폐쇄 (${ALL_EXITS.length - activeTotal}곳) · 이번 작전 불가`]
    ]) { c.fillStyle = col; c.fillText(line, lx0, ly); ly += 16; }

    ly += 10;
    c.font = '800 12px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#f5d282'; c.fillText('◈ 기능성 랜드마크 (도심 심부)', lx0, ly); ly += 18;
    for (const [k, r] of Object.entries(LANDMARK_ROLES)) {
      c.fillStyle = r.color;
      c.beginPath(); c.arc(lx0 + 5, ly - 3, 4.0, 0, TAU); c.fill();
      c.font = '700 10.5px "Malgun Gothic", Arial, sans-serif';
      c.fillStyle = '#edf2f8'; c.fillText(`${r.roleName}`, lx0 + 15, ly);
      c.font = '600 9.5px "Malgun Gothic", Arial, sans-serif';
      c.fillStyle = '#a8b6c7'; c.fillText(r.hint, lx0 + 15, ly + 12);
      ly += 27;
    }

    if (ext) {
      const hasLoot = ext.inv && globalThis.IronLoot;
      const bagGrid = hasLoot ? IronLoot.activeBagGrid(ext.inv) : null;
      const bagSt = hasLoot ? IronLoot.gridStats(bagGrid) : { used: 0, total: 0, value: 0, count: 0, weight: 0 };
      const safeSt = hasLoot ? IronLoot.gridStats(ext.inv.safe) : { used: 0, total: 2, value: 0, count: 0, weight: 0 };
      const beltSt = hasLoot ? IronLoot.beltStats(ext.inv) : { used: 0, total: 4, value: 0, count: 0, weight: 0 };
      const pen = hasLoot ? IronLoot.speedPenaltyInfo(ext.inv, (ext.buffs?.ignoreWeightUntil || 0) > g.time, g.chassisTier || 1) : { totalKg: 0, freeKg: 120, overloaded: false, totalDrag: 0 };
      const totalVal = (ext.credits || 0) + bagSt.value + safeSt.value + beltSt.value;
      ly += 6;
      c.font = '800 11.5px "Malgun Gothic", Arial, sans-serif';
      c.fillStyle = '#ffe184';
      const trName = ext.inv?.trailer ? `${ext.inv.trailer.spec.short} ${bagSt.used}/${bagSt.total}칸` : '카고 트레일러 미장착';
      c.fillText(`${trName} · ${totalVal.toLocaleString()} C`, lx0, ly); ly += 16;
      c.fillStyle = pen.overloaded ? '#ff9e8c' : '#b7d4e8';
      c.fillText(`적재 ${Math.round(pen.totalKg)}/${Math.round(pen.freeKg)}kg${pen.totalDrag > 0 ? ` · 속도 −${Math.round(pen.totalDrag * 100)}%` : ' (여유)'}`, lx0, ly); ly += 16;
      c.fillStyle = '#7dffbe';
      c.fillText(`금고 ${safeSt.used}/${safeSt.total}칸 · 퀵벨트 ${beltSt.used}/${beltSt.total}칸`, lx0, ly);
    }
    c.restore();
  }

  // Rare parked Cargo Trailer placement (10x rarer: 3.4% of blocks instead of 34%, and 0.3 avg starter trailers instead of 3!)
  function starterTrailers(spawnU = 0, spawnV = 0, rand = Math.random) {
    if (!globalThis.IronLoot) return [];
    // Previously spawned 3 guaranteed trailers; reduced 10x -> 30% chance of 1 basic utility trailer near spawn!
    if (rand() >= 0.30) return [];
    const w = world(spawnU + 250, spawnV - 180);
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
        if (SPAWN_BY_CELL.has(key) || DEPT_STORE.cells.has(key)) continue;
        const r1 = hash2(col * 37.3 + 11, row * 59.7 - 7);
        if (r1 > 0.034) continue; // 10x reduced: ~3.4% of city blocks hold a parked Cargo Trailer!
        const cu = col * CELL_U, cv = row * CELL_V;
        if (!insidePerimeter(cu, cv, 680)) continue;
        const r2 = hash2(col * 91.1, row * 23.9);
        const r3 = hash2(col * 17.7, row * 83.3);
        const exDist = nearestExitDist(cu, cv);
        const depthDist = Math.hypot(cu / 18000, cv / 34000);
        let typeId = 'utility';
        // Epic (military) & Legendary (heavy_rig) trailer spawn chances reduced 10x!
        if (exDist < 4800) {
          typeId = r2 < 0.70 ? 'utility' : 'covered';
        } else if (depthDist < 0.55) {
          typeId = r2 < 0.36 ? 'utility' : r2 < 0.70 ? 'covered' : r2 < 0.964 ? 'van' : r2 < 0.987 ? 'military' : 'heavy_rig';
        } else {
          typeId = r2 < 0.44 ? 'utility' : r2 < 0.79 ? 'covered' : r2 < 0.986 ? 'van' : r2 < 0.998 ? 'military' : 'heavy_rig';
        }
        const tu = cu - CELL_U * 0.5 + (r3 < 0.5 ? 118 : -118);
        const tv = cv + (r2 - 0.5) * 420;
        const w = world(tu, tv);
        const pt = openPoint(w.x, w.y, 48);
        const ang = r3 < 0.5 ? -Math.PI * 0.25 : Math.PI * 0.25;
        worldTrailers.push(IronLoot.createTrailerObject(typeId, pt.x, pt.y, ang, true));
      }
    }
    if (worldTrailers.length > 24) {
      worldTrailers.sort((a, b) => (b.playerDropped ? 1 : 0) - (a.playerDropped ? 1 : 0) || (Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)));
      worldTrailers.length = 18;
    }
  }

  // Everyday district-themed world loot containers (5% rare Weapon Crate + Cars, Trucks, Trailers, Boxes!)
  function pickDistrictContainer(districtId, rVal) {
    if (rVal < 0.05) return 'weapon_crate';
    const rScaled = (rVal - 0.05) / 0.95;
    const pool = globalThis.IronLoot?.DISTRICT_CONTAINERS?.[districtId] || globalThis.IronLoot?.DISTRICT_CONTAINERS?.commercial;
    if (!pool?.length) return 'dumpster';
    let total = 0;
    for (const [, w] of pool) total += w;
    let pick = rScaled * total;
    for (const [id, w] of pool) {
      pick -= w;
      if (pick <= 0) return id;
    }
    return pool[pool.length - 1][0];
  }

  function starterContainers(spawnU = 0, spawnV = 0, rand = Math.random) {
    if (!globalThis.IronLoot) return [];
    const dist = districtInfo(spawnU, spawnV);
    const presets = dist.id === 'industrial'
      ? ['toolbox_crate', 'broken_truck', 'abandoned_trailer']
      : dist.id === 'commercial'
        ? ['post_box', 'broken_car', 'appliance_crate']
        : ['trash_can', 'broken_car', 'toolbox_crate'];
    // Place starter containers neatly along the outer road curbs of the spawn plaza!
    const curbSpots = [
      [368,  145,  Math.PI * 0.25],
      [-368, 145,  Math.PI * 0.25],
      [165, -330, -Math.PI * 0.25]
    ];
    const out = [];
    for (let i = 0; i < presets.length; i++) {
      const spec = IronLoot.CONTAINER_TYPES[presets[i]];
      const rad = Math.max(26, Math.min(42, ((spec?.w || 30) * 0.5) + 8));
      const w = world(spawnU + curbSpots[i][0], spawnV + curbSpots[i][1]);
      const pt = openPoint(w.x, w.y, rad);
      out.push(IronLoot.createContainerObject(presets[i], pt.x, pt.y, curbSpots[i][2], null, rand));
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
        if (!insidePerimeter(cu, cv, 520)) continue;
        const dInfo = districtInfo(cu, cv);
        const roadU = isMainAvenueCol(col) ? 210 : 145;
        const roadV = isMainAvenueRow(row) ? 210 : 145;
        const curbOffsetU = roadU - 20;
        const curbOffsetV = roadV - 20;
        const spanU = Math.max(140, CELL_U - roadU * 2 - 120);
        const spanV = Math.max(140, CELL_V - roadV * 2 - 120);
        const rCount = hash2(col * 41.7 + 3, row * 71.3 - 11);
        const count = rCount < 0.30 ? 1 : rCount < 0.78 ? 2 : 3;
        for (let i = 0; i < count; i++) {
          const rType = hash2(col * 19.3 + i * 37.1, row * 53.7 - i * 29.9);
          const rSide = hash2(col * 67.1 - i * 13.7, row * 29.3 + i * 43.1);
          const rPos  = hash2(col * 83.9 + i * 61.3, row * 17.1 + i * 89.7);
          const typeId = pickDistrictContainer(dInfo.id, rType);
          const spec = IronLoot.CONTAINER_TYPES[typeId];
          const rad = Math.max(24, Math.min(48, ((spec?.w || 30) * 0.5) + 8));
          // Strictly align along the outer road curb / sidewalk shoulder (away from center driving lanes & intersections!)
          const onVerticalStreet = rSide < 0.5;
          const tu = onVerticalStreet
            ? (rSide < 0.25 ? cu - CELL_U * 0.5 + curbOffsetU : cu + CELL_U * 0.5 - curbOffsetU)
            : cu + (rPos - 0.5) * spanU;
          const tv = onVerticalStreet
            ? cv + (rPos - 0.5) * spanV
            : (rSide < 0.75 ? cv - CELL_V * 0.5 + curbOffsetV : cv + CELL_V * 0.5 - curbOffsetV);
          const w = world(tu, tv);
          const pt = openPoint(w.x, w.y, rad);
          const ang = onVerticalStreet ? Math.PI * 0.25 : -Math.PI * 0.25;
          worldContainers.push(IronLoot.createContainerObject(typeId, pt.x, pt.y, ang));
        }
      }
    }
    if (worldContainers.length > 72) {
      worldContainers.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
      worldContainers.length = 54;
    }
  }

  // Register directly into IronBattleMaps!
  const cityApi = {
    MAX_HALF_U, MAX_HALF_V, EXITS, ALL_EXITS, LANDMARKS, LANDMARK_ROLES, CITY_SPAWNS, DEPT_STORE,
    local, world, leftEdge, rightEdge, topEdge, bottomEdge, pickSpawn, insideDeptStore,
    createRunExits, getRunExits, setRunExits, isExitPassable, nearestLeverAt,
    checkExtraction, move, openPoint, direction, entry, rayClip, clearLine,
    districtAt, districtInfo, nearestLandmarkAt, starterTrailers, spawnTrailersNear,
    starterContainers, spawnContainersNear,
    drawGround, drawStructure, drawMinimap, drawFullCityMap
  };
  IronBattleMaps.maps.city = {
    name: '구도심 중심가 (익스트랙션)',
    detail: '무작위 5곳 시작 · 13개 출구 중 6~8개 가동 (개방·레버·살점 장벽)',
    duration: 1800,
    extraction: true,
    salvage: { car_battery: 24, radio: 22, ssd: 26, plate_u: 16, ifak: 12 }
  };
  IronBattleMaps.city = cityApi;
})();
