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
  // 2. EXACTLY 3 OPEN EXTRACTION EXITS IN THE SEALED PERIMETER WALL
  // =========================================================================
  const EXIT_HALF = 250; // 500u wide open highway gate corridor!
  const EXITS = [
    {
      id: 'exit_nw', name: '북서 고속도로 톨게이트', short: '북서 톨게이트', dir: 'north',
      u: -4400, v: topEdge(-4400), half: EXIT_HALF
    },
    {
      id: 'exit_east', name: '동부 강변 대교', short: '동부 대교', dir: 'east',
      u: rightEdge(6000), v: 6000, half: EXIT_HALF
    },
    {
      id: 'exit_south', name: '남부 외곽 터널', short: '남부 터널', dir: 'south',
      u: 2200, v: bottomEdge(2200), half: EXIT_HALF
    }
  ].map(ex => ({ ...ex, ...world(ex.u, ex.v) }));

  function nearestExitDist(u, v) {
    let best = Infinity;
    for (const ex of EXITS) {
      const d = Math.hypot(u - ex.u, v - ex.v);
      if (d < best) best = d;
    }
    return best;
  }

  // Test if (u, v) is aligned inside one of the 3 open extraction corridors
  function activeExitAt(u, v, pad = 0) {
    for (const ex of EXITS) {
      if (ex.dir === 'north' && Math.abs(u - ex.u) <= ex.half - pad && v <= ex.v + 950) return ex;
      if (ex.dir === 'south' && Math.abs(u - ex.u) <= ex.half - pad && v >= ex.v - 950) return ex;
      if (ex.dir === 'east'  && Math.abs(v - ex.v) <= ex.half - pad && u >= ex.u - 950) return ex;
    }
    return null;
  }

  // Returns the Exit object when player drives outside the perimeter through an open exit gate!
  function checkExtraction(x, y) {
    const { u, v } = local(x, y);
    for (const ex of EXITS) {
      if (ex.dir === 'north' && Math.abs(u - ex.u) <= ex.half + 30 && v <= ex.v - 170) return ex;
      if (ex.dir === 'south' && Math.abs(u - ex.u) <= ex.half + 30 && v >= ex.v + 170) return ex;
      if (ex.dir === 'east'  && Math.abs(v - ex.v) <= ex.half + 30 && u >= ex.u + 170) return ex;
    }
    return null;
  }

  // Clamp coordinates strictly inside the organic city perimeter (allowing passage ONLY at the 3 open exits!)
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
  // 3. REALISTIC URBAN DISTRICTS & DIAGONAL ARTERIAL AVENUES
  // =========================================================================
  function districtInfo(u, v) {
    if (Math.hypot(u, v) <= 1350) return { id: 'plaza', name: '중앙 분수 광장', theme: 'civic' };
    if (nearestExitDist(u, v) < 11000) return { id: 'outskirts', name: '외곽 봉쇄 완충지대', theme: 'outskirts' };
    if (v < -28000) return { id: 'north', name: '북부 외곽 주거구', theme: 'residential' };
    if (v > 28000) return { id: 'south', name: '남부 공단 외곽', theme: 'industrial' };
    if (v < -5000 && Math.abs(u) < 11000) return { id: 'midtown', name: '미드타운 금융지구', theme: 'finance' };
    if (u <= -7500 && v >= -18000 && v <= 16000) return { id: 'dining', name: '서부 먹자골목·대학가', theme: 'dining' };
    if (u >= 7500 && v >= -22000 && v <= 8000) return { id: 'medical', name: '동부 의료·행정구역', theme: 'civic' };
    if (v >= 12000) return { id: 'industrial', name: '구공단·물류지구', theme: 'industrial' };
    return { id: 'downtown', name: '구도심 중심가', theme: 'downtown' };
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
    const halfU = 310, halfV = 250;
    const padU = u, padV = v + halfV + 108; // Curbside interactive raid zone on the street directly in front!
    const lm = {
      ...def,
      role,
      kind: 'landmark',
      u, v, halfU, halfV,
      height: def.type === 'bank' ? 132 : def.type === 'hospital' ? 120 : def.type === 'police' ? 102 : def.type === 'depot' ? 88 : 84,
      ...world(u, v),
      padU, padV, padR: 128,
      pad: world(padU, padV)
    };
    LANDMARK_BY_CELL.set(`${def.col},${def.row}`, lm);
    return lm;
  });

  // =========================================================================
  // 5. DETERMINISTIC CHUNK STREAMER (O(1) Buildings, Alleys, Burning Wrecks, Drums!)
  // =========================================================================
  const chunkCache = new Map();
  const MAX_CHUNKS = 240;

  function paletteFor(theme, seed) {
    if (theme === 'finance') return {
      roof: '#3a4b5c', wall: '#253342', trim: '#72b0c9', winCol: '#8ce2ff', neon: seed > 0.6 ? '#54d8ff' : '#f2c868'
    };
    if (theme === 'dining') return {
      roof: '#5e4b45', wall: '#423330', trim: '#cf9562', winCol: '#ffd891', neon: seed > 0.55 ? '#ff8b4a' : '#ff68c4'
    };
    if (theme === 'civic') return {
      roof: '#5c6066', wall: '#3e434a', trim: '#adb5bd', winCol: '#e8e0b8', neon: null
    };
    if (theme === 'industrial') return {
      roof: '#52514a', wall: '#383833', trim: '#a69863', winCol: '#d6c27a', neon: null
    };
    if (theme === 'outskirts') return {
      roof: '#454346', wall: '#2e2d32', trim: '#74727a', winCol: '#9a8e72', neon: null
    };
    return {
      roof: seed > 0.5 ? '#4c525e' : '#584e4c',
      wall: seed > 0.5 ? '#323742' : '#3d3535',
      trim: seed > 0.5 ? '#8b97ab' : '#b59978',
      winCol: '#f2cc80',
      neon: seed > 0.78 ? '#ff5ed6' : null
    };
  }

  function pickArchetype(theme, r1, r2, halfU, halfV) {
    const small = halfU < 115 || halfV < 95;
    if (theme === 'finance') {
      if (small) return r2 < 0.5 ? 'kiosk' : 'terrace';
      return r1 < 0.44 ? 'skyscraper' : r1 < 0.72 ? 'terrace' : r1 < 0.88 ? 'apartment' : 'kiosk';
    }
    if (theme === 'dining') {
      return r1 < 0.28 ? 'kiosk' : r1 < 0.56 ? 'gable' : r1 < 0.80 ? 'terrace' : 'apartment';
    }
    if (theme === 'industrial') {
      return r1 < 0.46 ? 'warehouse' : r1 < 0.72 ? 'kiosk' : r1 < 0.90 ? 'apartment' : 'gable';
    }
    if (theme === 'outskirts') {
      return r1 < 0.42 ? 'gable' : r1 < 0.74 ? 'kiosk' : 'warehouse';
    }
    if (theme === 'civic') {
      return r1 < 0.28 ? 'terrace' : r1 < 0.54 ? 'apartment' : r1 < 0.78 ? 'gable' : r1 < 0.92 ? 'skyscraper' : 'kiosk';
    }
    // midtown / downtown mixed skyline (Survivor.io crisp height + silhouette contrast!)
    if (small) return r2 < 0.48 ? 'kiosk' : 'gable';
    return r1 < 0.20 ? 'skyscraper' : r1 < 0.38 ? 'kiosk' : r1 < 0.56 ? 'gable' : r1 < 0.74 ? 'terrace' : r1 < 0.88 ? 'apartment' : 'warehouse';
  }

  function archStyle(arch, pal, seed) {
    const s2 = hash2(seed * 41.3 + 7, seed * 19.7 - 3);
    if (arch === 'kiosk') {
      const awning = s2 < 0.33 ? '#d94c4c' : s2 < 0.66 ? '#3988cc' : '#3ca868';
      return { height: 34 + s2 * 14, roof: '#5a606c', wall: '#3c424d', trim: awning, winCol: '#ffe294', neon: s2 > 0.35 ? awning : '#ffae52', accent: awning };
    }
    if (arch === 'gable') {
      const roofCol = s2 < 0.34 ? '#9e473c' : s2 < 0.67 ? '#3d617a' : '#4a6b4e';
      const wallCol = s2 < 0.5 ? '#594c43' : '#4a4e57';
      return { height: 54 + s2 * 26, roof: roofCol, wall: wallCol, trim: '#cbb694', winCol: '#ffe19c', neon: null, accent: roofCol };
    }
    if (arch === 'warehouse') {
      const saw = s2 > 0.48;
      return { height: 48 + s2 * 24, roof: saw ? '#5c646d' : '#4c5966', wall: '#353c45', trim: '#c79e4e', winCol: '#b8e0f5', neon: null, sawtooth: saw };
    }
    if (arch === 'terrace') {
      const accent = s2 < 0.5 ? '#e08b4a' : '#48b5a3';
      return { height: 72 + s2 * 38, roof: '#4e5663', wall: '#343b47', trim: accent, winCol: '#ffdca0', neon: accent, accent };
    }
    if (arch === 'apartment') {
      return { height: 92 + s2 * 42, roof: pal.roof, wall: pal.wall, trim: pal.trim, winCol: pal.winCol, neon: s2 > 0.7 ? pal.neon : null, waterTower: s2 > 0.35 };
    }
    // skyscraper (dramatic tall stepped glass tower!)
    const glass = s2 < 0.5 ? '#2b475e' : '#2f3d57';
    const glassHi = s2 < 0.5 ? '#6ad4f5' : '#ffd87a';
    return { height: 152 + s2 * 64, roof: '#364d63', wall: glass, trim: glassHi, winCol: glassHi, neon: glassHi, helipad: s2 > 0.5, spire: s2 <= 0.5 };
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

    // 1) Central Spawn Plaza (0,0) and Exit Highway Corridors stay completely open for driving!
    const inPlaza = col === 0 && row === 0;
    const inDiag = !lm && !inPlaza && diagonalDist(cu, cv) < 420;
    const onExitCorridor = EXITS.some(ex =>
      (ex.dir === 'north' && Math.abs(cu - ex.u) < 620 && cv < ex.v + 2400) ||
      (ex.dir === 'south' && Math.abs(cu - ex.u) < 620 && cv > ex.v - 2400) ||
      (ex.dir === 'east'  && Math.abs(cv - ex.v) < 620 && cu > ex.u - 2400)
    );

    if (lm) {
      // Dedicated Functional Landmark Building + open curbside raid bay on south face!
      chunk.lots.push({ u0: lm.u - lm.halfU - 26, v0: lm.v - lm.halfV - 26, u1: lm.u + lm.halfU + 26, v1: lm.v + lm.halfV + 26 });
      chunk.buildings.push(lm);
      // Warm flanking streetlamps / fire drums beside landmark corners
      chunk.lamps.push({ u: lm.u - lm.halfU - 45, v: lm.v + lm.halfV + 30, ...world(lm.u - lm.halfU - 45, lm.v + lm.halfV + 30), radius: 175 });
      chunk.lamps.push({ u: lm.u + lm.halfU + 45, v: lm.v + lm.halfV + 30, ...world(lm.u + lm.halfU + 45, lm.v + lm.halfV + 30), radius: 175 });
    } else if (inPlaza) {
      // Iconic Central Plaza (4 burning braziers at plaza corners, completely open center spawn!)
      for (const [du, dv, k, s] of [[-320, -280, 'brazier', 0.2], [320, -280, 'barrel', 0.4], [-320, 280, 'barrel', 0.6], [320, 280, 'brazier', 0.8]]) {
        chunk.fires.push({ u: du, v: dv, kind: k, seed: s, r: 265, ...world(du, dv) });
      }
    } else if (!onExitCorridor && !inDiag && insidePerimeter(cu, cv, 680)) {
      const pal = paletteFor(distInfo.theme, r1);
      const baseH = distInfo.theme === 'finance' ? 105 + r2 * 45 :
                    distInfo.theme === 'outskirts' ? 52 + r2 * 24 :
                    distInfo.theme === 'industrial' ? 66 + r2 * 26 :
                    76 + r2 * 38;
      // 14% Urban Pocket Park / Open Lot (more open space in outskirts & industrial zones)
      const openChance = isOutskirts ? 0.36 : distInfo.theme === 'industrial' ? 0.24 : 0.14;
      if (r1 < openChance) {
        if (!isOutskirts && r2 < 0.6) {
          chunk.parks.push({ u0: lotU0, v0: lotV0, u1: lotU1, v1: lotV1, kind: 'park' });
        } else {
          chunk.parks.push({ u0: lotU0, v0: lotV0, u1: lotU1, v1: lotV1, kind: 'lot' });
        }
      } else {
        // Subdivide city block with DRIVABLE ALLEYWAYS (180~210u wide gaps!) so vehicle can weave through!
        const alleyW = 196;
        const pad = 22;
        const bu0 = lotU0 + pad, bu1 = lotU1 - pad, bv0 = lotV0 + pad, bv1 = lotV1 - pad;
        const midU = (bu0 + bu1) * 0.5 + (r2 - 0.5) * 60;
        const midV = (bv0 + bv1) * 0.5 + (r3 - 0.5) * 50;
        const layout = Math.floor(r2 * 4);
        const added = [];
        if (layout === 0) {
          // East-West split by a drivable North-South alley!
          added.push(makeSubBldg(`${key}_a`, bu0, bv0, midU - alleyW * 0.5, bv1, distInfo.theme, pal, r1));
          added.push(makeSubBldg(`${key}_b`, midU + alleyW * 0.5, bv0, bu1, bv1, distInfo.theme, pal, r2));
        } else if (layout === 1) {
          // North-South split by a drivable East-West alley!
          added.push(makeSubBldg(`${key}_a`, bu0, bv0, bu1, midV - alleyW * 0.5, distInfo.theme, pal, r1));
          added.push(makeSubBldg(`${key}_b`, bu0, midV + alleyW * 0.5, bu1, bv1, distInfo.theme, pal, r3));
        } else if (layout === 2) {
          // L-shaped 3-corner courtyard block with wide drivable corner plaza cut-through!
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
          // Single mid-sized city building with wide drive-around courtyard apron!
          const inset = 54;
          added.push(makeSubBldg(`${key}_s`, bu0 + inset, bv0 + inset, bu1 - inset, bv1 - inset, distInfo.theme, pal, r3));
        }
        for (const b of added) {
          if (!b) continue;
          chunk.buildings.push(b);
          chunk.lots.push({ u0: b.u - b.halfU - 18, v0: b.v - b.halfV - 18, u1: b.u + b.halfU + 18, v1: b.v + b.halfV + 18 });
        }
      }
    }

    // 2) Atmospheric Street Obstacles: BURNING WRECKED CARS (glow & light up night fog!) + FLAMING OIL DRUMS!
    const roadU_edge = cu - CELL_U * 0.5 + 52;
    const roadV_edge = cv - CELL_V * 0.5 + 52;
    const wreckChance = nearExit ? 0.62 : isOutskirts ? 0.48 : 0.42;
    if (!inPlaza && r2 < wreckChance && insidePerimeter(cu, cv, 380)) {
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
    if (!inPlaza && r3 < (nearExit ? 0.85 : 0.62)) {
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

  function entry(camera, width, height, angle, margin, r, player) {
    const origin = player || camera;
    const baseRadius = IronQuarter.entryRadius(angle, width, height, margin);
    const po = local(origin.x, origin.y);
    const items = nearbyCollidersUV(po.u - 1200, po.u + 1200, po.v - 1200, po.v + 1200, false);
    for (let attempt = 0; attempt < 10; attempt++) {
      const a = angle + (attempt === 0 ? 0 : (attempt % 2 ? 1 : -1) * Math.ceil(attempt / 2) * 0.44);
      const rad = attempt < 6 ? baseRadius : baseRadius * 0.82;
      const wx = origin.x + Math.cos(a) * rad, wy = origin.y + Math.sin(a) * rad;
      const p = local(wx, wy);
      const cl = clampToCity(p.u, p.v, r + 18, false);
      if (insideItems(cl.u, cl.v, r + 8, items)) continue;
      const cand = world(cl.u, cl.v);
      if (Math.hypot(cand.x - origin.x, cand.y - origin.y) >= 240) return cand;
    }
    return openPoint(origin.x + Math.cos(angle) * 460, origin.y + Math.sin(angle) * 460, r);
  }

  function districtAt(x, y) {
    const { u, v } = local(x, y);
    for (const ex of EXITS) {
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
    const padU = scene.width * 0.95 + 360, padV = scene.height * 1.45 + 380;
    const minU = cu - padU, maxU = cu + padU, minV = cv - padV, maxV = cv + padV;
    const chunks = chunksInUV(minU, maxU, minV, maxV);
    const time = scene.vehicleState?.time || scene.idleTime || 0;

    scene.floor(c => {
      c.transform(S, -S, S, S, 0, 0);
      const rect = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

      // 1) Dark outside quarantine wasteland / river abyss
      rect('#090c11', minU, minV, maxU - minU, maxV - minV);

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
      c.fillStyle = '#181c23';
      c.fill();
      c.clip();

      // 3) Street grid lanes, double-yellow arterial centerlines & zebra crosswalks per visible chunk!
      const c0 = Math.floor(minU / CELL_U) - 1, c1 = Math.ceil(maxU / CELL_U) + 1;
      const r0 = Math.floor(minV / CELL_V) - 1, r1 = Math.ceil(maxV / CELL_V) + 1;

      for (let r = r0; r <= r1; r++) {
        const yEdge = r * CELL_V - CELL_V * 0.5;
        const main = isMainAvenueRow(r);
        const rw = main ? 175 : 120;
        rect('#13171e', minU, yEdge - rw, maxU - minU, rw * 2);
        if (main) {
          rect('#b0893d', minU, yEdge - 4, maxU - minU, 2.5);
          rect('#87672c', minU, yEdge + 2, maxU - minU, 2.5);
        } else {
          for (let x = Math.floor(minU / 110) * 110; x < maxU; x += 110) {
            rect('#7c6738', x, yEdge - 1.5, 48, 2.4);
          }
        }
      }
      for (let col = c0; col <= c1; col++) {
        const xEdge = col * CELL_U - CELL_U * 0.5;
        const main = isMainAvenueCol(col);
        const rw = main ? 175 : 120;
        rect('#13171e', xEdge - rw, minV, rw * 2, maxV - minV);
        if (main) {
          rect('#b0893d', xEdge - 4, minV, 2.5, maxV - minV);
          rect('#87672c', xEdge + 2, minV, 2.5, maxV - minV);
        } else {
          for (let y = Math.floor(minV / 110) * 110; y < maxV; y += 110) {
            rect('#7c6738', xEdge - 1.5, y, 2.4, 48);
          }
        }
      }

      // Clean dark asphalt intersections + crosswalk stripes
      for (let col = c0; col <= c1; col++) {
        const ix = col * CELL_U - CELL_U * 0.5;
        const hw = isMainAvenueCol(col) ? 165 : 112;
        for (let r = r0; r <= r1; r++) {
          const iy = r * CELL_V - CELL_V * 0.5;
          const hh = isMainAvenueRow(r) ? 165 : 112;
          rect('#161a22', ix - hw, iy - hh, hw * 2, hh * 2);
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

      // 4) Central Fountain Plaza (0,0)
      if (maxU > -460 && minU < 460 && maxV > -420 && minV < 420) {
        rect('#2a2e36', -380, -340, 760, 680);
        c.strokeStyle = '#756f60'; c.lineWidth = 4; c.strokeRect(-376, -336, 752, 672);
        c.strokeStyle = '#b59d6b'; c.lineWidth = 2.6;
        c.beginPath(); c.arc(0, 0, 165, 0, TAU); c.stroke();
        c.fillStyle = '#363b45'; c.beginPath(); c.arc(0, 0, 118, 0, TAU); c.fill();
        c.strokeStyle = '#d6b67299'; c.lineWidth = 3;
        c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.stroke();
        for (let i = 0; i < 8; i++) {
          const a = i * TAU / 8;
          c.beginPath(); c.moveTo(Math.cos(a) * 62, Math.sin(a) * 62); c.lineTo(Math.cos(a) * 165, Math.sin(a) * 165); c.stroke();
        }
      }

      // 5) Pocket Parks, Open Parking Lots & Raised Concrete Sidewalks per visible chunk
      for (const ch of chunks) {
        for (const pk of ch.parks) {
          if (pk.kind === 'park') {
            rect('#343840', pk.u0, pk.v0, pk.u1 - pk.u0, pk.v1 - pk.v0);
            rect('#1c2f22', pk.u0 + 18, pk.v0 + 18, pk.u1 - pk.u0 - 36, pk.v1 - pk.v0 - 36);
            const mu = (pk.u0 + pk.u1) * 0.5, mv = (pk.v0 + pk.v1) * 0.5;
            rect('#3a3e46', mu - 30, pk.v0 + 18, 60, pk.v1 - pk.v0 - 36);
            rect('#3a3e46', pk.u0 + 18, mv - 30, pk.u1 - pk.u0 - 36, 60);
          } else {
            rect('#2d313a', pk.u0, pk.v0, pk.u1 - pk.u0, pk.v1 - pk.v0);
            rect('#1c2028', pk.u0 + 14, pk.v0 + 14, pk.u1 - pk.u0 - 28, pk.v1 - pk.v0 - 28);
            c.strokeStyle = '#998c5866'; c.lineWidth = 2;
            for (let py = pk.v0 + 36; py < pk.v1 - 60; py += 68) {
              c.strokeRect(pk.u0 + 26, py, 84, 52);
              c.strokeRect(pk.u1 - 110, py, 84, 52);
            }
          }
        }
        for (const l of ch.lots) {
          rect('#30343d', l.u0, l.v0, l.u1 - l.u0, l.v1 - l.v0);
          c.strokeStyle = '#525866'; c.lineWidth = 2.2;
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

      // 7) SEALED ORGANIC QUARANTINE PERIMETER BARRICADE WALL (with gaps ONLY at the 3 open Extraction Exits!)
      const drawBarrierSegment = (x1, y1, x2, y2) => {
        c.strokeStyle = '#2d313b'; c.lineWidth = 42; c.lineCap = 'butt';
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        c.strokeStyle = '#d99e38'; c.lineWidth = 14; c.setLineDash([42, 42]);
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        c.strokeStyle = '#c43848'; c.lineWidth = 10; c.lineDashOffset = 42;
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        c.setLineDash([]); c.lineDashOffset = 0;
      };

      // Left & Right organic perimeter walls
      for (let v = sv0; v < sv1; v += stepV) {
        const v2 = v + stepV;
        drawBarrierSegment(leftEdge(v), v, leftEdge(v2), v2);
        // Leave clean gap on East edge for Exit 2!
        const exE = EXITS[1];
        if (v2 < exE.v - exE.half || v > exE.v + exE.half) {
          drawBarrierSegment(rightEdge(v), v, rightEdge(v2), v2);
        }
      }
      // Top & Bottom organic perimeter walls
      const stepU = 400;
      const su0 = Math.max(-MAX_HALF_U, Math.floor(minU / stepU) * stepU - stepU);
      const su1 = Math.min(MAX_HALF_U, Math.ceil(maxU / stepU) * stepU + stepU);
      if (minV < -MAX_HALF_V + 5000) {
        const exN = EXITS[0];
        for (let u = su0; u < su1; u += stepU) {
          const u2 = u + stepU;
          if (u2 < exN.u - exN.half || u > exN.u + exN.half) {
            drawBarrierSegment(u, topEdge(u), u2, topEdge(u2));
          }
        }
      }
      if (maxV > MAX_HALF_V - 5000) {
        const exS = EXITS[2];
        for (let u = su0; u < su1; u += stepU) {
          const u2 = u + stepU;
          if (u2 < exS.u - exS.half || u > exS.u + exS.half) {
            drawBarrierSegment(u, bottomEdge(u), u2, bottomEdge(u2));
          }
        }
      }

      // 8) GLOWING GREEN OPEN EXTRACTION GATE CORRIDORS (3 Exits!)
      for (const ex of EXITS) {
        if (ex.u + 650 < minU || ex.u - 650 > maxU || ex.v + 650 < minV || ex.v - 650 > maxV) continue;
        const pulse = 0.55 + 0.45 * Math.sin(time * 6);
        c.save();
        if (ex.dir === 'north') {
          rect('#16241f', ex.u - ex.half, ex.v - 420, ex.half * 2, 720);
          c.fillStyle = `rgba(74, 245, 160, ${(0.18 + pulse * 0.14).toFixed(3)})`;
          c.fillRect(ex.u - ex.half, ex.v - 380, ex.half * 2, 560);
          c.strokeStyle = '#52ffa8'; c.lineWidth = 6;
          for (let y = ex.v + 120; y >= ex.v - 280; y -= 105) {
            c.beginPath(); c.moveTo(ex.u - 85, y + 36); c.lineTo(ex.u, y); c.lineTo(ex.u + 85, y + 36); c.stroke();
          }
        } else if (ex.dir === 'south') {
          rect('#16241f', ex.u - ex.half, ex.v - 300, ex.half * 2, 720);
          c.fillStyle = `rgba(74, 245, 160, ${(0.18 + pulse * 0.14).toFixed(3)})`;
          c.fillRect(ex.u - ex.half, ex.v - 180, ex.half * 2, 560);
          c.strokeStyle = '#52ffa8'; c.lineWidth = 6;
          for (let y = ex.v - 120; y <= ex.v + 280; y += 105) {
            c.beginPath(); c.moveTo(ex.u - 85, y - 36); c.lineTo(ex.u, y); c.lineTo(ex.u + 85, y - 36); c.stroke();
          }
        } else {
          rect('#16241f', ex.u - 300, ex.v - ex.half, 720, ex.half * 2);
          c.fillStyle = `rgba(74, 245, 160, ${(0.18 + pulse * 0.14).toFixed(3)})`;
          c.fillRect(ex.u - 180, ex.v - ex.half, 560, ex.half * 2);
          c.strokeStyle = '#52ffa8'; c.lineWidth = 6;
          for (let x = ex.u - 120; x <= ex.u + 280; x += 105) {
            c.beginPath(); c.moveTo(x - 36, ex.v - 85); c.lineTo(x, ex.v); c.lineTo(x - 36, ex.v + 85); c.stroke();
          }
        }
        c.restore();
      }
    });

    // Collect visible chunk objects into scene arrays for depth-sorting & fog light cutouts!
    const wrecks = [], structures = [], fires = [], lamps = [];
    for (const ch of chunks) {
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
      for (const f of ch.fires) {
        if (IronQuarter.visible(f.x, f.y, scene.camera, scene.width, scene.height, 280)) fires.push(f);
      }
      for (const l of ch.lamps) {
        if (IronQuarter.visible(l.x, l.y, scene.camera, scene.width, scene.height, 190)) lamps.push(l);
      }
    }
    // Glowing green extraction gate light beacons!
    for (const ex of EXITS) {
      if (IronQuarter.visible(ex.x, ex.y, scene.camera, scene.width, scene.height, 420)) {
        lamps.push({ x: ex.x, y: ex.y, radius: 340, exit: true });
        const pt = scene.at(ex.x, ex.y, 45);
        scene.deferText(tc => {
          tc.save();
          tc.font = '800 13px "Malgun Gothic", Arial, sans-serif';
          tc.textAlign = 'center';
          const lbl = `▶ 탈출구 · ${ex.name} (통과 시 생존 탈출)`;
          const tw = tc.measureText(lbl).width + 18;
          tc.fillStyle = 'rgba(10, 26, 20, 0.9)';
          tc.strokeStyle = '#52ffa8'; tc.lineWidth = 1.6;
          tc.fillRect(pt.x - tw / 2, pt.y - 13, tw, 22);
          tc.strokeRect(pt.x - tw / 2, pt.y - 13, tw, 22);
          tc.fillStyle = '#7dffbe';
          tc.fillText(lbl, pt.x, pt.y + 3);
          tc.restore();
        });
      }
    }
    scene.roadWrecks = wrecks;
    scene.cityStructures = structures;
    scene.fireProps = fires;
    scene.cityLamps = lamps;
  }

  // Render 3D urban buildings & interactive functional landmarks!
  function drawStructure(scene, item, time = 0) {
    const c = scene.ctx;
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
    const roof = role ? role.roof : item.roof;
    const wall = role ? role.wall : item.wall;
    const trim = role ? role.trim : item.trim;
    const winCol = role ? role.winCol : item.winCol;
    const neon = role ? role.neon : item.neon;
    const seed = item.seed || (item.u * 0.013 + item.v * 0.017);

    c.save();
    if (occluded) c.globalAlpha = h >= 130 ? 0.34 : 0.44;

    // Ground cast shadow scales proportionally with building height!
    const shScale = Math.min(2.2, Math.max(0.55, h / 82));
    scene.polygon([p(-a - 6, -b + 8, 0), p(a + 22 * shScale, -b + 12 * shScale, 0), p(a + 28 * shScale, b + 20 * shScale, 0), p(-a + 8, b + 16 * shScale, 0)], 'rgba(4,6,10,.52)');
    box(-a - 4, a + 4, -b - 4, b + 4, 0, 7, '#464a54', '#23262e');

    if (arch === 'kiosk') {
      // 1) Low-Rise 1-Story Storefront / Kiosk with striped awning & rooftop signboard!
      box(-a, a, -b, b, 7, h, roof, wall, '#141820');
      box(-a - 2, a + 2, -b - 2, b + 2, h - 4, h + 3, roof, trim, '#141820');
      // Wide bright ground-floor shopfront showcase windows
      for (let wu = -a + 14; wu < a - 28; wu += 48) {
        scene.polygon([p(wu, b + 0.6, 11), p(wu + 34, b + 0.6, 11), p(wu + 34, b + 0.6, h - 9), p(wu, b + 0.6, h - 9)], winCol, '#171c26', 1);
      }
      // Colorful striped storefront awning overhang (Survivor.io signature!)
      for (let ax = -a + 6; ax < a - 14; ax += 22) {
        const stripe = Math.round((ax + a) / 22) % 2 === 0 ? trim : '#eceff4';
        scene.polygon([p(ax, b + 0.8, h - 6), p(Math.min(a - 4, ax + 21), b + 0.8, h - 6), p(Math.min(a - 4, ax + 21), b + 22, h - 14), p(ax, b + 22, h - 14)], stripe, '#181c22', 0.6);
      }
      // Rooftop neon signboard frame + AC unit
      box(-a * 0.55, a * 0.55, b * 0.45, b * 0.72, h + 3, h + 15, trim, '#1e2430', '#10141c');
      box(-a * 0.65, -a * 0.25, -b * 0.5, -b * 0.1, h + 3, h + 11, '#707884', '#404650');
    } else if (arch === 'gable') {
      // 2) Pitched Gable-Roof Townhouse / Residence (True 3D sloped shingled roof + chimney!)
      const eaveH = Math.round(h * 0.64), ridgeH = h + 18;
      box(-a, a, -b, b, 7, eaveH, roof, wall, '#14171f');
      // Windows on lower walls
      const fls = Math.max(1, Math.floor((eaveH - 14) / 24));
      for (let fl = 0; fl < fls; fl++) {
        const z0 = 14 + fl * 22, z1 = z0 + 13;
        for (let wu = -a + 18; wu < a - 24; wu += 40) {
          const lit = hash2(wu + fl * 37, seed * 19) > 0.35;
          scene.polygon([p(wu, b + 0.6, z0), p(wu + 20, b + 0.6, z0), p(wu + 20, b + 0.6, z1), p(wu, b + 0.6, z1)], lit ? winCol : '#1a2029', '#12151c', 0.8);
        }
        for (let wv = -b + 18; wv < b - 24; wv += 42) {
          const lit = hash2(wv + fl * 29, seed * 23) > 0.42;
          scene.polygon([p(a + 0.6, wv, z0), p(a + 0.6, wv + 20, z0), p(a + 0.6, wv + 20, z1), p(a + 0.6, wv, z1)], lit ? winCol : '#151b23', '#10141c', 0.8);
        }
      }
      // Sloped 3D triangular gable roof (south slope, north slope, and gable end triangle!)
      const ov = 7;
      scene.polygon([p(-a - ov, -b - ov, eaveH - 2), p(a + ov, -b - ov, eaveH - 2), p(a + ov, 0, ridgeH), p(-a - ov, 0, ridgeH)], roof, '#1c181a', 1.1);
      scene.polygon([p(-a - ov, 0, ridgeH), p(a + ov, 0, ridgeH), p(a + ov, b + ov, eaveH - 2), p(-a - ov, b + ov, eaveH - 2)], trim, '#1c181a', 1.1);
      scene.polygon([p(a, -b, eaveH), p(a, 0, ridgeH), p(a, b, eaveH)], wall, '#161820', 1);
      scene.line([p(-a - ov, 0, ridgeH), p(a + ov, 0, ridgeH)], '#e6dcc8', 2.4);
      // Brick chimney rising beside the ridge
      box(-a * 0.48, -a * 0.28, -b * 0.42, -b * 0.16, eaveH, ridgeH + 12, '#7d4a42', '#522f2a', '#1b1414');
    } else if (arch === 'warehouse') {
      // 3) Industrial Hangar / Sawtooth Factory Roof + Steel Roll-up Loading Doors!
      const wallH = Math.round(h * 0.72);
      box(-a, a, -b, b, 7, wallH, '#48505c', wall, '#13161e');
      // Steel loading bay shutters along street face
      for (let du = -a + 18; du < a - 44; du += 68) {
        scene.polygon([p(du, b + 0.6, 8), p(du + 42, b + 0.6, 8), p(du + 42, b + 0.6, Math.min(wallH - 8, 36)), p(du, b + 0.6, Math.min(wallH - 8, 36))], '#2c333d', '#8a96a6', 1.2);
        scene.line([p(du + 3, b + 1, 18), p(du + 39, b + 1, 18)], '#5d6878', 1.2);
        scene.line([p(du + 3, b + 1, 26), p(du + 39, b + 1, 26)], '#5d6878', 1.2);
      }
      if (item.sawtooth) {
        // Jagged 3-bay sawtooth factory roof with glowing skylights!
        const bays = 3, stepU = (a * 2) / bays, peakH = h + 14;
        for (let k = 0; k < bays; k++) {
          const u0 = -a + k * stepU, u1 = u0 + stepU;
          scene.polygon([p(u0, -b, wallH), p(u0, b, wallH), p(u1 - 8, b, peakH), p(u1 - 8, -b, peakH)], roof, '#181c24', 1);
          scene.polygon([p(u1 - 8, -b, peakH), p(u1 - 8, b, peakH), p(u1, b, wallH), p(u1, -b, wallH)], winCol, '#1b222c', 0.9);
        }
      } else {
        // Stepped Quonset / Barrel-Vault Curved Hangar Roof!
        box(-a + 2, a - 2, -b * 0.78, b * 0.78, wallH, wallH + 12, roof, '#3a4552', '#171c24');
        box(-a + 4, a - 4, -b * 0.46, b * 0.46, wallH + 12, h + 8, '#667585', roof, trim);
        for (let rx = -a + 26; rx < a - 20; rx += 46) {
          scene.line([p(rx, -b * 0.78, wallH + 12), p(rx, -b * 0.46, h + 8), p(rx, b * 0.46, h + 8), p(rx, b * 0.78, wallH + 12)], '#252d38', 1.5);
        }
      }
    } else if (arch === 'terrace') {
      // 4) Twin-Tier Stepped Commercial Plaza (Wide base + offset upper tower + green roof terrace!)
      const baseH = Math.round(h * 0.48);
      box(-a, a, -b, b, 7, baseH, '#49525e', wall, '#13161e');
      box(-a - 2, a + 2, -b - 2, b + 2, baseH - 4, baseH + 3, '#5c6675', trim, '#161a22');
      // Ground-floor glowing retail windows
      for (let wu = -a + 16; wu < a - 26; wu += 44) {
        scene.polygon([p(wu, b + 0.6, 13), p(wu + 28, b + 0.6, 13), p(wu + 28, b + 0.6, baseH - 10), p(wu, b + 0.6, baseH - 10)], winCol, '#141820', 0.9);
      }
      // Offset upper tower block on one side + lush green garden terrace on the other!
      const towerLeft = seed % 1 > 0.5;
      const tu0 = towerLeft ? -a + 8 : 2, tu1 = towerLeft ? -2 : a - 8;
      const gu0 = towerLeft ? 10 : -a + 12, gu1 = towerLeft ? a - 12 : -10;
      scene.polygon([p(gu0, -b + 14, baseH + 3.5), p(gu1, -b + 14, baseH + 3.5), p(gu1, b - 14, baseH + 3.5), p(gu0, b - 14, baseH + 3.5)], '#2b593c', '#5fa874', 1.2);
      box(tu0, tu1, -b + 10, b - 10, baseH + 3, h, roof, wall, '#141820');
      box(tu0 - 2, tu1 + 2, -b + 8, b - 8, h - 4, h + 3, roof, trim, '#181c24');
      for (let z = baseH + 14; z < h - 14; z += 22) {
        for (let wu = tu0 + 12; wu < tu1 - 20; wu += 34) {
          const lit = hash2(wu + z, seed * 21) > 0.32;
          scene.polygon([p(wu, b - 9.4, z), p(wu + 18, b - 9.4, z), p(wu + 18, b - 9.4, z + 11), p(wu, b - 9.4, z + 11)], lit ? winCol : '#18212b', '#10141c', 0.8);
        }
      }
      if (neon) scene.line([p(tu0 + 8, b - 8.5, h + 2), p(tu1 - 8, b - 8.5, h + 2)], neon, 3.4);
    } else if (arch === 'skyscraper') {
      // 5) Towering Setback Glass Skyscraper (Tall curtain wall + stepped crown + helipad or twin spires!)
      const pH = 34, midH = Math.round(h * 0.78);
      box(-a, a, -b, b, 7, pH, '#485466', '#27313d', '#12161e');
      box(-a * 0.86, a * 0.86, -b * 0.84, b * 0.84, pH, midH, roof, wall, '#101722');
      box(-a * 0.66, a * 0.66, -b * 0.64, b * 0.64, midH, h, '#486682', wall, trim);
      // Continuous horizontal reflective glass curtain-wall window bands!
      const sw = a * 0.86, sb = b * 0.84;
      for (let z = pH + 10; z < midH - 10; z += 18) {
        const litBand = hash2(z * 1.7, seed * 33) > 0.24;
        scene.polygon([p(-sw + 8, sb + 0.6, z), p(sw - 8, sb + 0.6, z), p(sw - 8, sb + 0.6, z + 9), p(-sw + 8, sb + 0.6, z + 9)], litBand ? winCol : '#182a3b', '#0d1520', 0.7);
        scene.polygon([p(sw + 0.6, -sb + 8, z), p(sw + 0.6, sb - 8, z), p(sw + 0.6, sb - 8, z + 9), p(sw + 0.6, -sb + 8, z + 9)], litBand ? '#4687ab' : '#132230', '#0d1520', 0.7);
      }
      for (let z = midH + 10; z < h - 10; z += 18) {
        scene.polygon([p(-a * 0.60, b * 0.64 + 0.6, z), p(a * 0.60, b * 0.64 + 0.6, z), p(a * 0.60, b * 0.64 + 0.6, z + 9), p(-a * 0.60, b * 0.64 + 0.6, z + 9)], winCol, '#0d1520', 0.7);
      }
      // Crown neon edge lighting
      scene.line([p(-a * 0.66, b * 0.64 + 1, h), p(a * 0.66, b * 0.64 + 1, h)], trim, 3.2);
      if (item.helipad) {
        const hp = scene.at(...p(0, 0, h + 2));
        c.strokeStyle = '#ffe17a'; c.lineWidth = 2;
        c.beginPath(); c.ellipse(hp.x, hp.y, 18, 11, 0, 0, TAU); c.stroke();
        c.font = '800 11px Arial'; c.fillStyle = '#ffe17a'; c.textAlign = 'center';
        c.fillText('H', hp.x, hp.y + 4);
      } else {
        // Tall twin communications spires with blinking crimson aviation warning beacons!
        const blink = Math.sin(time * 5 + seed * 10) > 0;
        for (const ox of [-a * 0.22, a * 0.22]) {
          scene.line([p(ox, 0, h), p(ox, 0, h + 42)], '#b6c9db', 2.4);
          const tip = scene.at(...p(ox, 0, h + 44));
          c.fillStyle = blink ? '#ff2a4a' : '#7a1929';
          c.beginPath(); c.arc(tip.x, tip.y, blink ? 3.8 : 2.4, 0, TAU); c.fill();
        }
      }
    } else {
      // 6) Mid-Rise Urban Apartment / Landmark Base Structure (with balconies, water tower, or landmark roof!)
      box(-a, a, -b, b, 7, h, roof, wall, '#13161e');
      box(-a - 3, a + 3, -b - 3, b + 3, h - 5, h + 4, roof, trim, '#181c24');
      const floors = Math.max(2, Math.floor((h - 22) / 26));
      for (let fl = 0; fl < floors; fl++) {
        const z0 = 18 + fl * 25, z1 = z0 + 14;
        for (let wu = -a + 20; wu < a - 28; wu += 44) {
          const lit = hash2(wu + fl * 47, seed * 19) > (isLm ? 0.22 : 0.42);
          scene.polygon([p(wu, b + 0.5, z0), p(wu + 24, b + 0.5, z0), p(wu + 24, b + 0.5, z1), p(wu, b + 0.5, z1)],
            lit ? winCol : '#18212b', '#12161f', 0.8);
          // Protruding apartment balcony ledges!
          if (!isLm && fl > 0 && (fl + Math.round(wu)) % 2 === 0) {
            scene.polygon([p(wu - 2, b + 0.5, z0 - 2), p(wu + 26, b + 0.5, z0 - 2), p(wu + 26, b + 11, z0 - 2), p(wu - 2, b + 11, z0 - 2)], trim, '#161a22', 0.7);
          }
        }
        for (let wv = -b + 20; wv < b - 28; wv += 48) {
          const lit = hash2(wv + fl * 31, seed * 29) > (isLm ? 0.30 : 0.50);
          scene.polygon([p(a + 0.5, wv, z0), p(a + 0.5, wv + 24, z0), p(a + 0.5, wv + 24, z1), p(a + 0.5, wv, z1)],
            lit ? winCol : '#131a22', '#10141c', 0.8);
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
        c.fillText(`${sp.short} ${bagSt.used}/${bagSt.total} · ${pen.totalKg.toFixed(0)}kg (−${Math.round(pen.totalDrag * 100)}%)`, x0 + 6, pillY + 14);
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

    // Parked Cargo Trailers on nearby streets (bright amber/rarity squares!)
    for (const tr of scene.worldTrailers || []) {
      const tp = local(tr.x, tr.y);
      if (Math.abs(tp.u - gp.u) > span || Math.abs(tp.v - gp.v) > span) continue;
      const tx = toX(tp.u), ty = toY(tp.v);
      const col = globalThis.IronLoot?.RARITIES?.[tr.spec?.rarity]?.color || '#f5c26b';
      c.fillStyle = '#090c12'; c.fillRect(tx - 3.6, ty - 3.6, 7.2, 7.2);
      c.fillStyle = col; c.fillRect(tx - 2.4, ty - 2.4, 4.8, 4.8);
    }

    // Active Extraction Flare Zone on local radar!
    if (ext?.flare) {
      const fp = local(ext.flare.x, ext.flare.y);
      const fx = toX(fp.u), fy = toY(fp.v);
      c.strokeStyle = '#52ffa8'; c.lineWidth = 1.8;
      c.beginPath(); c.arc(fx, fy, Math.max(6, ext.flare.r * sc), 0, TAU); c.stroke();
    }

    // Green directional pointers along radar rim toward all 3 Extraction Exits!
    for (const ex of EXITS) {
      const dx = ex.u - gp.u, dy = ex.v - gp.v, dist = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const ix = dist < span ? toX(ex.u) : cx + Math.cos(a) * (innerW * 0.44);
      const iy = dist < span ? toY(ex.v) : cy + Math.sin(a) * (innerH * 0.44);
      c.save(); c.translate(ix, iy); c.rotate(a);
      c.fillStyle = '#52ffa8'; c.strokeStyle = '#081a12'; c.lineWidth = 1.2;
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

    // Nearest Exit Distance Strip at bottom edge of radar
    let nearEx = EXITS[0], nearD = Infinity;
    for (const ex of EXITS) {
      const d = Math.hypot(gp.u - ex.u, gp.v - ex.v);
      if (d < nearD) { nearD = d; nearEx = ex; }
    }
    const secAway = Math.round(nearD / 180);
    const minStr = secAway >= 60 ? `${Math.floor(secAway / 60)}분 ${secAway % 60}초` : `${secAway}초`;
    c.font = '700 9.5px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#72ffba'; c.textAlign = 'center';
    c.fillText(`최단 탈출: ${nearEx.short} (~${minStr})`, x0 + mw * 0.5, y0 + mh - 3);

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
    c.fillStyle = '#a8bdd4'; c.textAlign = 'right';
    c.fillText('[M] 닫기', px + panelW - 14, py + 19);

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

    // Major arterial highways & 2 diagonal avenues inside city silhouette
    c.save(); c.clip();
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
    c.restore();

    // All 20 Functional Landmarks (color-coded dots)
    for (const lm of LANDMARKS) {
      const done = ext?.raided?.has(lm.id);
      const lx = mapU(lm.u), ly = mapV(lm.v);
      c.fillStyle = done ? '#545d6b' : lm.role.color;
      c.strokeStyle = '#090d14'; c.lineWidth = 1.2;
      c.beginPath(); c.arc(lx, ly, done ? 3.2 : 4.5, 0, TAU); c.fill(); c.stroke();
    }

    // All 3 Open Extraction Exits (bright pulsing green diamonds!)
    for (const ex of EXITS) {
      const exX = mapU(ex.u), exY = mapV(ex.v);
      c.fillStyle = '#52ffa8'; c.strokeStyle = '#061a10'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(exX, exY - 7); c.lineTo(exX + 7, exY); c.lineTo(exX, exY + 7); c.lineTo(exX - 7, exY); c.closePath();
      c.fill(); c.stroke();
      c.font = '800 10px "Malgun Gothic", Arial, sans-serif';
      c.fillStyle = '#7dffbe'; c.textAlign = ex.dir === 'east' ? 'right' : 'center';
      c.fillText(ex.short, ex.dir === 'east' ? exX - 10 : exX, ex.dir === 'north' ? exY + 17 : ex.dir === 'south' ? exY - 11 : exY + 4);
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
    c.textAlign = 'left';
    c.font = '800 12px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#7dffbe'; c.fillText('▶ 탈출 규칙 (외곽 3곳 개방)', lx0, ly); ly += 18;
    c.font = '600 10.5px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#cad4e0';
    for (const line of [
      '• 외곽은 바리케이드로 완전 봉쇄',
      '• 초록 탈출구 3곳으로 빠져나가면 생환',
      '• 탈출 성공: 전리품 100% + 크레딧 ×1.4',
      '• 사망 시: 미확보 상실 (안전금고 보존)'
    ]) { c.fillText(line, lx0, ly); ly += 16; }

    ly += 10;
    c.font = '800 12px "Malgun Gothic", Arial, sans-serif';
    c.fillStyle = '#f5d282'; c.fillText('◈ 기능성 랜드마크 (도심 심부)', lx0, ly); ly += 18;
    for (const [k, r] of Object.entries(LANDMARK_ROLES)) {
      c.fillStyle = r.color;
      c.beginPath(); c.arc(lx0 + 5, ly - 3, 4.2, 0, TAU); c.fill();
      c.font = '700 11px "Malgun Gothic", Arial, sans-serif';
      c.fillStyle = '#edf2f8'; c.fillText(`${r.roleName}`, lx0 + 15, ly);
      c.font = '600 10px "Malgun Gothic", Arial, sans-serif';
      c.fillStyle = '#a8b6c7'; c.fillText(r.hint, lx0 + 15, ly + 13);
      ly += 30;
    }

    if (ext) {
      const hasLoot = ext.inv && globalThis.IronLoot;
      const bagGrid = hasLoot ? IronLoot.activeBagGrid(ext.inv) : null;
      const bagSt = hasLoot ? IronLoot.gridStats(bagGrid) : { used: 0, total: 0, value: 0, count: 0, weight: 0 };
      const safeSt = hasLoot ? IronLoot.gridStats(ext.inv.safe) : { used: 0, total: 2, value: 0, count: 0, weight: 0 };
      const pen = hasLoot ? IronLoot.speedPenaltyInfo(ext.inv, (ext.buffs?.ignoreWeightUntil || 0) > g.time) : { totalKg: 0, totalDrag: 0 };
      const totalVal = (ext.credits || 0) + bagSt.value + safeSt.value;
      ly += 6;
      c.font = '800 11.5px "Malgun Gothic", Arial, sans-serif';
      c.fillStyle = '#ffe184';
      const trName = ext.inv?.trailer ? `${ext.inv.trailer.spec.short} ${bagSt.used}/${bagSt.total}칸` : '카고 트레일러 미장착';
      c.fillText(`${trName} · ${totalVal.toLocaleString()} C`, lx0, ly); ly += 16;
      c.fillStyle = '#ffb88c';
      c.fillText(`총 무게 ${pen.totalKg.toFixed(1)}kg · 속도 −${Math.round(pen.totalDrag * 100)}%`, lx0, ly); ly += 16;
      c.fillStyle = '#7dffbe';
      c.fillText(`안전 금고: ${safeSt.used}/${safeSt.total}칸 (${safeSt.value.toLocaleString()} C 보호)`, lx0, ly);
    }
    c.restore();
  }

  // Deterministic parked Cargo Trailer placement across city streets + 3 starter trailers near Plaza!
  function starterTrailers() {
    if (!globalThis.IronLoot) return [];
    const specs = [
      { type: 'utility',  u: 250,  v: -180, ang: 0.78 },
      { type: 'van',      u: -410, v: 140,  ang: -2.35 },
      { type: 'military', u: 760,  v: -540, ang: 0.78 }
    ];
    return specs.map(s => {
      const w = world(s.u, s.v);
      const pt = openPoint(w.x, w.y, 44);
      return IronLoot.createTrailerObject(s.type, pt.x, pt.y, s.ang, true);
    });
  }

  function spawnTrailersNear(x, y, spawnedSet, worldTrailers) {
    if (!globalThis.IronLoot || !spawnedSet || !worldTrailers) return;
    const gp = local(x, y);
    const c0 = Math.round(gp.u / CELL_U), r0 = Math.round(gp.v / CELL_V);
    for (let col = c0 - 1; col <= c0 + 1; col++) {
      for (let row = r0 - 1; row <= r0 + 1; row++) {
        if (Math.abs(col) <= 1 && Math.abs(row) <= 1) continue; // starter plaza zone handled separately
        const key = `${col},${row}`;
        if (spawnedSet.has(key)) continue;
        spawnedSet.add(key);
        const r1 = hash2(col * 37.3 + 11, row * 59.7 - 7);
        if (r1 > 0.34) continue; // ~34% of city blocks hold a parked Cargo Trailer!
        const cu = col * CELL_U, cv = row * CELL_V;
        if (!insidePerimeter(cu, cv, 680)) continue;
        const r2 = hash2(col * 91.1, row * 23.9);
        const r3 = hash2(col * 17.7, row * 83.3);
        const exDist = nearestExitDist(cu, cv);
        const depthDist = Math.hypot(cu / 18000, cv / 34000);
        let typeId = 'utility';
        if (exDist < 4800) {
          typeId = r2 < 0.65 ? 'utility' : 'covered';
        } else if (depthDist < 0.55) {
          typeId = r2 < 0.14 ? 'utility' : r2 < 0.36 ? 'covered' : r2 < 0.64 ? 'van' : r2 < 0.87 ? 'military' : 'heavy_rig';
        } else {
          typeId = r2 < 0.32 ? 'utility' : r2 < 0.64 ? 'covered' : r2 < 0.88 ? 'van' : 'military';
        }
        const tu = cu - CELL_U * 0.5 + (r3 < 0.5 ? 118 : -118);
        const tv = cv + (r2 - 0.5) * 420;
        const w = world(tu, tv);
        const pt = openPoint(w.x, w.y, 48);
        const ang = r3 < 0.5 ? -Math.PI * 0.25 : Math.PI * 0.25;
        worldTrailers.push(IronLoot.createTrailerObject(typeId, pt.x, pt.y, ang, true));
      }
    }
    if (worldTrailers.length > 40) {
      worldTrailers.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
      worldTrailers.length = 32;
    }
  }

  // Register directly into IronBattleMaps!
  const cityApi = {
    MAX_HALF_U, MAX_HALF_V, EXITS, LANDMARKS, LANDMARK_ROLES,
    local, world, leftEdge, rightEdge, topEdge, bottomEdge,
    checkExtraction, move, openPoint, direction, entry, rayClip, clearLine,
    districtAt, nearestLandmarkAt, starterTrailers, spawnTrailersNear,
    drawGround, drawStructure, drawMinimap, drawFullCityMap
  };
  IronBattleMaps.maps.city = {
    name: '구도심 중심가 (익스트랙션)',
    detail: '가로 5분 × 세로 10분 실도시 · 약국/경찰서/식당 파밍 · 외곽 탈출구 3곳',
    duration: 1800,
    extraction: true,
    salvage: { car_battery: 24, radio: 22, ssd: 26, plate_u: 16, ifak: 12 }
  };
  IronBattleMaps.city = cityApi;
})();
