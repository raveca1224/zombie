/* Tarkov-inspired Extraction Loot, Tiered Consumables, Weight System,
 * Articulated Towed Cargo Trailers (5 distinct tiers), Top-Left Grid Engine,
 * Split-Pane Full-Bag Organizer (E), Trailer Transfer/Swap UI (E), & Weapon+Inventory (F).
 */
(() => {
  'use strict';

  const RARITIES = {
    common:    { id: 'common',    label: '일반', color: '#a5b2c2', bg: '#1e242e', border: '#586475', glow: 'rgba(165,178,194,.42)' },
    uncommon:  { id: 'uncommon',  label: '고급', color: '#5fe397', bg: '#152a22', border: '#3ca86c', glow: 'rgba(95,227,151,.52)' },
    rare:      { id: 'rare',      label: '희귀', color: '#5cb2ff', bg: '#152538', border: '#3c85cc', glow: 'rgba(92,178,255,.58)' },
    epic:      { id: 'epic',      label: '영웅', color: '#c88aff', bg: '#261a38', border: '#8e55cc', glow: 'rgba(200,138,255,.65)' },
    legendary: { id: 'legendary', label: '전설', color: '#ffc64a', bg: '#342613', border: '#d99a26', glow: 'rgba(255,198,74,.78)' }
  };

  // =========================================================================
  // 1. 5 DISTINCT CARGO TRAILER TYPES (Min 4×8 = 32 slots -> up to 70 slots!)
  // =========================================================================
  const TRAILER_TYPES = {
    utility: {
      id: 'utility', name: '경량 유틸리티 트레일러', short: '경량 트레일러',
      cols: 8, rows: 4, rarity: 'common', speedPenalty: 0.04,
      len: 44, wid: 26, height: 15, axles: 1, drawLen: 46,
      body: '#6e6a62', side: '#4c4943', top: '#857f74', trim: '#d9b45b',
      lootCount: [2, 3], lootTable: 'trailer_light'
    },
    covered: {
      id: 'covered', name: '천막 화물 트레일러', short: '천막 트레일러',
      cols: 8, rows: 5, rarity: 'uncommon', speedPenalty: 0.08,
      len: 56, wid: 30, height: 28, axles: 1, drawLen: 52,
      body: '#5d6b56', side: '#404c3b', top: '#78886e', trim: '#d4be86',
      lootCount: [2, 4], lootTable: 'trailer_med'
    },
    van: {
      id: 'van', name: '택배 밴형 트레일러', short: '밴 트레일러',
      cols: 8, rows: 6, rarity: 'rare', speedPenalty: 0.13,
      len: 68, wid: 34, height: 34, axles: 2, drawLen: 58,
      body: '#8b949e', side: '#56606b', top: '#a7b0ba', trim: '#5cb2ff',
      lootCount: [3, 5], lootTable: 'trailer_med'
    },
    military: {
      id: 'military', name: '군용 장갑 카고 트레일러', short: '군용 트레일러',
      cols: 10, rows: 6, rarity: 'epic', speedPenalty: 0.18,
      len: 78, wid: 38, height: 36, axles: 2, drawLen: 64,
      body: '#4d5d5c', side: '#313d3d', top: '#657876', trim: '#c88aff',
      lootCount: [3, 5], lootTable: 'trailer_mil'
    },
    heavy_rig: {
      id: 'heavy_rig', name: '초대형 중장갑 컨보이 트레일러', short: '중장갑 컨보이',
      cols: 10, rows: 7, rarity: 'legendary', speedPenalty: 0.24,
      len: 92, wid: 42, height: 40, axles: 3, drawLen: 72,
      body: '#484d59', side: '#2b2f38', top: '#636978', trim: '#ffc64a',
      lootCount: [4, 6], lootTable: 'trailer_heavy'
    }
  };
  const TRAILER_ORDER = ['utility', 'covered', 'van', 'military', 'heavy_rig'];

  // Persistent Base Stash Levels (Starts at 10×20 = 200 slots, upgradeable!)
  const STASH_LEVELS = [
    { level: 1, name: '기본 전술 창고', cols: 10, rows: 20, cost: 0, materials: {} },
    { level: 2, name: '확장 군수 창고', cols: 10, rows: 26, cost: 1500, materials: { toolbox: 1, plate_u: 2, duct_tape: 2 } },
    { level: 3, name: '최상급 요새 금고', cols: 10, rows: 32, cost: 4000, materials: { plate_r: 2, tac_core: 1, toolbox: 2 } }
  ];

  // =========================================================================
  // 2. FULL TARKOV ITEM + TIERED CONSUMABLES CATALOG (With Weight in kg!)
  // =========================================================================
  const ITEM_LIST = [
    // --- NEW TIERED & SPECIAL CONSUMABLES ---
    // 1) 차체 회복용 철판 (Repair Plates — 4 Tiers)
    { id: 'plate_c', name: '임시 용접 철판',     short: '철판(일반)', w: 2, h: 1, weight: 4.5, rarity: 'common',    price: 45,  cat: '소모품', spawns: ['gas','depot','police'], icon: 'con_plate', use: { repairPlate: true, healPct: 0.25, shield: 0,  desc: '차체 내구도 25% 즉시 수리' } },
    { id: 'plate_u', name: '강화 수리 철판',     short: '철판(고급)', w: 2, h: 1, weight: 5.5, rarity: 'uncommon',  price: 95,  cat: '소모품', spawns: ['gas','depot','police'], icon: 'con_plate', use: { repairPlate: true, healPct: 0.45, shield: 8,  desc: '차체 내구도 45% 수리 · 방어막 +8' } },
    { id: 'plate_r', name: '합금 장갑 철판',     short: '철판(희귀)', w: 2, h: 2, weight: 7.5, rarity: 'rare',      price: 180, cat: '소모품', spawns: ['depot','police','gas'], icon: 'con_plate', use: { repairPlate: true, healPct: 0.70, shield: 16, desc: '차체 내구도 70% 수리 · 방어막 +16' } },
    { id: 'plate_e', name: '나노 복합 수리 장갑',short: '철판(영웅)', w: 2, h: 2, weight: 8.5, rarity: 'epic',      price: 320, cat: '소모품', spawns: ['depot','bank','police'], icon: 'con_plate', use: { repairPlate: true, healPct: 1.00, shield: 28, desc: '차체 100% 완치 · 방어막 +28' } },

    // 2) 신호탄 2종 (등급 분할 없음 — 특수 전술 신호탄!)
    { id: 'flare_extract', name: '탈출용 신호탄', short: '탈출 신호탄', w: 1, h: 2, weight: 1.2, rarity: 'legendary', price: 350, cat: '신호탄', spawns: ['police','depot','bank','hospital'], icon: 'con_flare_ex', use: { extractFlare: 30, desc: '신호탄 발사 · 구역 내 30초 방어 시 즉시 탈출!' } },
    { id: 'flare_strike',  name: '공격용 신호탄', short: '공격 신호탄', w: 1, h: 2, weight: 1.2, rarity: 'epic',      price: 220, cat: '신호탄', spawns: ['police','depot'],                   icon: 'con_flare_st', use: { strikeFlare: true, desc: '레이더 공중 지원 폭격 즉시 발동!' } },

    // 3) 랜덤박스 (레벨업 없이 부착물 선택 1회 — 3 Tiers)
    { id: 'randbox_u', name: '보급 랜덤박스',     short: '랜덤박스',     w: 2, h: 2, weight: 4.0, rarity: 'uncommon',  price: 140, cat: '소모품', spawns: ['police','depot','restaurant','gas'], icon: 'con_box', use: { randomBox: 1, desc: '레벨업 없이 부착물 3택1 즉시 획득' } },
    { id: 'randbox_r', name: '전술 랜덤박스',     short: '전술 박스',    w: 2, h: 2, weight: 5.0, rarity: 'rare',      price: 240, cat: '소모품', spawns: ['police','depot','bank'],             icon: 'con_box', use: { randomBox: 2, desc: '레벨업 없이 고급~희귀 부착물 3택1 획득' } },
    { id: 'randbox_l', name: '기밀 전설 랜덤박스',short: '전설 박스',    w: 2, h: 2, weight: 6.0, rarity: 'legendary', price: 460, cat: '소모품', spawns: ['bank','depot','police'],             icon: 'con_box', use: { randomBox: 3, desc: '레벨업 없이 희귀~전설 부착물 3택1 획득' } },

    // 4) 확성기 (1분간 일반 몬스터 스폰 증가 — 3 Tiers)
    { id: 'megaphone_c', name: '휴대용 확성기',   short: '확성기',       w: 2, h: 1, weight: 2.0, rarity: 'common',    price: 55,  cat: '소모품', spawns: ['police','restaurant','gas'], icon: 'con_mega', use: { megaphone: 1.7, dur: 60, desc: '60초간 일반 몬스터 스폰량 ×1.7 증가' } },
    { id: 'megaphone_r', name: '차량 사이렌 확성기',short:'사이렌 확성기',w: 2, h: 1, weight: 2.8, rarity: 'rare',      price: 135, cat: '소모품', spawns: ['police','depot'],            icon: 'con_mega', use: { megaphone: 2.2, dur: 60, desc: '60초간 일반 몬스터 스폰량 ×2.2 증가' } },
    { id: 'megaphone_l', name: '광역 경보 확성기',short: '광역 확성기',  w: 2, h: 2, weight: 4.2, rarity: 'legendary', price: 260, cat: '소모품', spawns: ['police','bank','depot'],     icon: 'con_mega', use: { megaphone: 2.9, dur: 60, desc: '60초간 일반 몬스터 스폰량 ×2.9 폭증!' } },

    // 5) 1회용 대형 폭발 수류탄 (3 Tiers)
    { id: 'frag_c', name: '고폭 수류탄',          short: '수류탄',       w: 1, h: 1, weight: 0.9, rarity: 'common',    price: 50,  cat: '투척',   spawns: ['police','depot','gas'],      icon: 'con_frag', use: { fragBlast: 165, dmgMult: 7.5,  desc: '1회용 대형 폭발 (반경 165 · 초대형 피해)' } },
    { id: 'frag_r', name: '파쇄 집속 수류탄',     short: '집속 수류탄',  w: 1, h: 1, weight: 1.2, rarity: 'rare',      price: 135, cat: '투척',   spawns: ['police','depot'],            icon: 'con_frag', use: { fragBlast: 220, dmgMult: 12.5, desc: '1회용 집속 대형 폭발 (반경 220 · 극대화)' } },
    { id: 'frag_e', name: '열압력 전술 폭탄',     short: '열압력 폭탄',  w: 2, h: 1, weight: 2.6, rarity: 'epic',      price: 270, cat: '투척',   spawns: ['depot','police','bank'],     icon: 'con_frag', use: { fragBlast: 285, dmgMult: 19.0, desc: '1회용 초거대 열압력 폭발 (반경 285!)' } },

    // 6) 1회용 대형 화염병 (3 Tiers)
    { id: 'molotov_c', name: '사제 화염병',       short: '화염병',       w: 1, h: 2, weight: 1.1, rarity: 'common',    price: 48,  cat: '투척',   spawns: ['restaurant','gas','depot'],  icon: 'con_molo', use: { molotov: 145, dmgMult: 3.4, dur: 6.5, desc: '1회용 대형 화염 장판 (6.5초 지속 연소)' } },
    { id: 'molotov_r', name: '네이팜 화염병',     short: '네이팜병',     w: 1, h: 2, weight: 1.5, rarity: 'rare',      price: 130, cat: '투척',   spawns: ['gas','depot','police'],      icon: 'con_molo', use: { molotov: 195, dmgMult: 5.5, dur: 8.0, desc: '1회용 광역 네이팜 지대 (8초 대폭 연소)' } },
    { id: 'molotov_e', name: '백린 소이탄',       short: '백린탄',       w: 2, h: 1, weight: 2.4, rarity: 'epic',      price: 255, cat: '투척',   spawns: ['depot','police'],            icon: 'con_molo', use: { molotov: 245, dmgMult: 8.5, dur: 9.5, desc: '1회용 초대형 백린 불바다 (9.5초 초토화!)' } },

    // 7) 추가 전술 소모품 (니트로 과적 무시 캡슐 / EMP 방전 코어)
    { id: 'nitro_u', name: '전술 니트로 캡슐',    short: '니트로',       w: 1, h: 2, weight: 1.4, rarity: 'uncommon',  price: 110, cat: '소모품', spawns: ['gas','depot'],               icon: 'con_nitro', use: { ignoreWeightSec: 22, speedSec: 22, boostReset: true, desc: '22초간 무게/트레일러 감속 무시 + 고속 질주' } },
    { id: 'nitro_e', name: '과급 아드레날린 니트로',short:'과급 니트로', w: 1, h: 2, weight: 1.8, rarity: 'epic',      price: 250, cat: '소모품', spawns: ['gas','depot','bank'],        icon: 'con_nitro', use: { ignoreWeightSec: 35, speedSec: 35, boostSec: 35, boostReset: true, desc: '35초간 무게 감속 완전 무시 + 부스터 폭주' } },
    { id: 'emp_r',   name: 'EMP 방전 코어',       short: 'EMP 코어',     w: 2, h: 1, weight: 3.2, rarity: 'rare',      price: 165, cat: '투척',   spawns: ['police','depot','bank'],     icon: 'con_emp',   use: { empRadius: 270, empStun: 3.5, dmgMult: 6.0, desc: '반경 270 전원 3.5초 기절 + 전격 폭파' } },
    { id: 'emp_e',   name: '초고압 EMP 펄스탄',   short: '초고압 EMP',   w: 2, h: 1, weight: 4.0, rarity: 'epic',      price: 310, cat: '투척',   spawns: ['depot','bank'],              icon: 'con_emp',   use: { empRadius: 365, empStun: 5.0, dmgMult: 10.5, desc: '반경 365 전원 5초 정지 + 초대형 뇌격!' } },

    // --- ORIGINAL TARKOV VALUABLES, MEDICAL, PROVISIONS & GEAR (Multi-Tile Non-Stacking + Realistic Weight!) ---
    { id: 'bandage',     name: '압박 붕대',        short: '붕대',       w: 1, h: 1, weight: 0.3,  rarity: 'common',    price: 25,  cat: '의료',   spawns: ['pharmacy','hospital','restaurant'], icon: 'med_band',   use: { healPct: 0.15, desc: '체력 15% 즉시 회복' } },
    { id: 'painkiller',  name: '진통제',           short: '진통제',     w: 1, h: 1, weight: 0.2,  rarity: 'uncommon',  price: 55,  cat: '의료',   spawns: ['pharmacy','hospital'],              icon: 'med_pill',   use: { healPct: 0.20, speedSec: 12, desc: '체력 20% 회복 · 12초 이속 증가' } },
    { id: 'ifak',        name: 'IFAK 구급상자',    short: 'IFAK',       w: 1, h: 2, weight: 1.2,  rarity: 'uncommon',  price: 115, cat: '의료',   spawns: ['pharmacy','hospital','police'],     icon: 'med_ifak',   use: { healPct: 0.45, desc: '체력 45% 즉시 회복' } },
    { id: 'morphine',    name: '모르핀 주사기',    short: '모르핀',     w: 1, h: 1, weight: 0.2,  rarity: 'rare',      price: 150, cat: '의료',   spawns: ['pharmacy','hospital'],              icon: 'med_stim',   use: { healPct: 0.28, regenSec: 18, desc: '체력 28% 회복 · 18초 재생' } },
    { id: 'cms_kit',     name: 'CMS 수술 키트',    short: 'CMS 키트',   w: 2, h: 1, weight: 2.1,  rarity: 'epic',      price: 265, cat: '의료',   spawns: ['pharmacy','hospital'],              icon: 'med_cms',    use: { healPct: 0.80, desc: '체력 80% 긴급 수술' } },
    { id: 'med_case',    name: '응급 의료 가방',   short: '의료 가방',  w: 2, h: 2, weight: 4.8,  rarity: 'rare',      price: 245, cat: '의료',   spawns: ['hospital','pharmacy'],              icon: 'med_bag',    use: { healPct: 1.0, desc: '체력 100% 완전 회복' } },
    { id: 'ledx',        name: 'LEDX 생체 스캐너', short: 'LEDX',       w: 1, h: 1, weight: 0.6,  rarity: 'legendary', price: 780, cat: '초희귀', spawns: ['hospital','pharmacy'],              icon: 'val_ledx' },

    { id: 'water',       name: '생수병',           short: '생수',       w: 1, h: 2, weight: 1.0,  rarity: 'common',    price: 30,  cat: '식량',   spawns: ['restaurant','pharmacy','gas'],      icon: 'food_water', use: { healPct: 0.12, boostReset: true, desc: '체력 12% · 부스터 즉시 충전' } },
    { id: 'canned',      name: '통조림 스튜',      short: '통조림',     w: 1, h: 1, weight: 0.8,  rarity: 'common',    price: 38,  cat: '식량',   spawns: ['restaurant','depot'],               icon: 'food_can',   use: { healPct: 0.18, desc: '체력 18% 즉시 회복' } },
    { id: 'ramen',       name: '특제 컵라면',      short: '컵라면',     w: 1, h: 1, weight: 0.4,  rarity: 'uncommon',  price: 68,  cat: '식량',   spawns: ['restaurant','gas'],                 icon: 'food_ramen', use: { healPct: 0.24, speedSec: 15, desc: '체력 24% · 15초 이속 증가' } },
    { id: 'mre',         name: '군용 전투식량',    short: 'MRE',        w: 2, h: 1, weight: 1.6,  rarity: 'rare',      price: 145, cat: '식량',   spawns: ['restaurant','depot','police'],      icon: 'food_mre',   use: { maxHp: 5, healPct: 0.35, desc: '최대 체력 +5 · 체력 35% 회복' } },
    { id: 'energy_pack', name: '고열량 보급팩',    short: '보급팩',     w: 2, h: 2, weight: 3.4,  rarity: 'epic',      price: 240, cat: '식량',   spawns: ['restaurant'],                       icon: 'food_pack',  use: { maxHp: 8, speedSec: 30, crewSec: 30, desc: '최대 체력 +8 · 30초 이속/승무원 버프' } },

    { id: 'ammo_box',    name: '경찰 탄약통',      short: '탄약통',     w: 2, h: 2, weight: 9.5,  rarity: 'uncommon',  price: 135, cat: '군수',   spawns: ['police','depot'],                   icon: 'tac_ammo' },
    { id: 'radio',       name: '전술 무전기',      short: '무전기',     w: 1, h: 2, weight: 1.8,  rarity: 'uncommon',  price: 115, cat: '전술',   spawns: ['police','depot','gas'],             icon: 'tac_radio' },
    { id: 'armor_plate', name: '세라믹 방탄판',    short: '방탄판',     w: 2, h: 2, weight: 7.2,  rarity: 'rare',      price: 225, cat: '군수',   spawns: ['police','depot'],                   icon: 'tac_plate',  use: { shield: 28, desc: '임시 방어막 +28 즉시 전개' } },
    { id: 'nvg',         name: '군용 야간투시경',  short: '야간투시경', w: 2, h: 1, weight: 1.5,  rarity: 'epic',      price: 345, cat: '군수',   spawns: ['police','depot'],                   icon: 'tac_nvg' },
    { id: 'rifle_case',  name: '군용 총열 케이스', short: '총열 함',    w: 4, h: 1, weight: 8.5,  rarity: 'epic',      price: 370, cat: '군수',   spawns: ['police','depot'],                   icon: 'tac_case' },
    { id: 'tac_core',    name: '전술 발전 코어',   short: '발전 코어',  w: 2, h: 2, weight: 11.0, rarity: 'epic',      price: 420, cat: '군수',   spawns: ['depot','bank'],                     icon: 'tac_core' },
    { id: 'blackbox',    name: '기밀 비행 블랙박스',short: '블랙박스',  w: 2, h: 2, weight: 14.5, rarity: 'legendary', price: 960, cat: '초희귀', spawns: ['police','depot','bank'],            icon: 'val_bbox' },

    { id: 'cash_stack',  name: '현금 다발',        short: '현금',       w: 1, h: 1, weight: 0.2,  rarity: 'uncommon',  price: 95,  cat: '귀중품', spawns: ['bank','restaurant','gas','police'], icon: 'val_cash' },
    { id: 'ssd',         name: '암호화 SSD',       short: 'SSD',        w: 1, h: 1, weight: 0.3,  rarity: 'rare',      price: 195, cat: '전자',   spawns: ['bank','police','hospital'],         icon: 'tech_ssd' },
    { id: 'gpu',         name: '고성능 GPU',       short: 'GPU',        w: 2, h: 1, weight: 1.9,  rarity: 'epic',      price: 450, cat: '전자',   spawns: ['bank','gas','police'],              icon: 'tech_gpu' },
    { id: 'gold_watch',  name: '황금 손목시계',    short: '금시계',     w: 1, h: 1, weight: 0.2,  rarity: 'legendary', price: 520, cat: '귀중품', spawns: ['bank','restaurant'],                icon: 'val_watch' },
    { id: 'bitcoin',     name: '물리 비트코인',    short: '비트코인',   w: 1, h: 1, weight: 0.1,  rarity: 'legendary', price: 590, cat: '초희귀', spawns: ['bank'],                             icon: 'val_btc' },
    { id: 'gold_bar',    name: '순금 골드바',      short: '골드바',     w: 2, h: 1, weight: 4.5,  rarity: 'legendary', price: 690, cat: '귀중품', spawns: ['bank'],                             icon: 'val_gold' },

    { id: 'duct_tape',   name: '공업용 덕테이프',  short: '덕테이프',   w: 1, h: 1, weight: 0.5,  rarity: 'common',    price: 28,  cat: '공구',   spawns: ['gas','depot'],                      icon: 'ind_tape' },
    { id: 'spark_plug',  name: '고압 점화 플러그', short: '플러그',     w: 1, h: 1, weight: 0.4,  rarity: 'uncommon',  price: 72,  cat: '공구',   spawns: ['gas','depot'],                      icon: 'ind_plug' },
    { id: 'car_battery', name: '대형 차량 배터리', short: '배터리',     w: 3, h: 2, weight: 16.0, rarity: 'rare',      price: 205, cat: '공구',   spawns: ['gas','depot'],                      icon: 'ind_bat' },
    { id: 'fuel_can',    name: '대형 금속 연료통', short: '연료통',     w: 2, h: 3, weight: 13.5, rarity: 'rare',      price: 215, cat: '공구',   spawns: ['gas','depot'],                      icon: 'ind_fuel',   use: { boostSec: 35, boostReset: true, desc: '부스터 즉시 충전 · 35초 쿨타임 −45%' } },
    { id: 'toolbox',     name: '정밀 공구함',      short: '공구함',     w: 3, h: 2, weight: 9.0,  rarity: 'epic',      price: 295, cat: '공구',   spawns: ['gas','depot'],                      icon: 'ind_tool' }
  ];

  const ITEMS = Object.fromEntries(ITEM_LIST.map(it => [it.id, it]));

  const SPAWN_TABLES = {
    pharmacy:      { count: [4, 5], pool: [['bandage', 15], ['painkiller', 18], ['ifak', 20], ['morphine', 15], ['plate_c', 10], ['water', 8], ['cms_kit', 10], ['med_case', 8], ['ledx', 5], ['flare_extract', 3]] },
    hospital:      { count: [5, 6], pool: [['ifak', 18], ['morphine', 18], ['cms_kit', 16], ['med_case', 14], ['plate_r', 10], ['ssd', 8], ['flare_extract', 6], ['ledx', 13]] },
    restaurant:    { count: [4, 5], pool: [['water', 15], ['canned', 14], ['ramen', 20], ['mre', 18], ['molotov_c', 14], ['megaphone_c', 10], ['randbox_u', 9], ['cash_stack', 12], ['energy_pack', 10], ['gold_watch', 5]] },
    police:        { count: [5, 6], pool: [['ammo_box', 14], ['radio', 12], ['armor_plate', 14], ['frag_c', 14], ['frag_r', 12], ['megaphone_r', 10], ['flare_strike', 10], ['flare_extract', 7], ['plate_u', 12], ['emp_r', 10], ['randbox_r', 9], ['ssd', 12], ['nvg', 10], ['rifle_case', 10], ['blackbox', 5]] },
    bank:          { count: [5, 6], pool: [['cash_stack', 16], ['ssd', 14], ['gpu', 14], ['gold_watch', 14], ['bitcoin', 13], ['gold_bar', 13], ['randbox_l', 8], ['flare_extract', 7], ['megaphone_l', 6], ['plate_e', 7], ['blackbox', 8]] },
    gas:           { count: [4, 5], pool: [['plate_c', 16], ['plate_u', 16], ['molotov_c', 14], ['molotov_r', 12], ['nitro_u', 14], ['nitro_e', 8], ['fuel_can', 14], ['car_battery', 12], ['toolbox', 12], ['spark_plug', 14], ['duct_tape', 10], ['randbox_u', 8], ['gpu', 5]] },
    depot:         { count: [5, 6], pool: [['plate_r', 14], ['plate_e', 9], ['frag_r', 12], ['frag_e', 9], ['molotov_r', 11], ['molotov_e', 8], ['flare_strike', 12], ['flare_extract', 8], ['randbox_r', 11], ['randbox_l', 6], ['emp_r', 10], ['emp_e', 7], ['nitro_e', 8], ['ammo_box', 10], ['armor_plate', 10], ['rifle_case', 10], ['blackbox', 6]] },
    boss:          { count: [2, 3], pool: [['flare_extract', 14], ['flare_strike', 14], ['randbox_l', 14], ['plate_e', 12], ['frag_e', 10], ['molotov_e', 10], ['bitcoin', 12], ['gold_bar', 12], ['ledx', 12], ['blackbox', 10]] },
    trailer_light: { count: [2, 3], pool: [['plate_c', 18], ['frag_c', 16], ['molotov_c', 16], ['megaphone_c', 12], ['bandage', 14], ['ramen', 14], ['duct_tape', 12], ['cash_stack', 12], ['randbox_u', 10]] },
    trailer_med:   { count: [3, 4], pool: [['plate_u', 16], ['plate_r', 12], ['frag_r', 14], ['molotov_r', 14], ['nitro_u', 14], ['randbox_u', 14], ['randbox_r', 10], ['flare_strike', 10], ['ifak', 12], ['mre', 12], ['ssd', 12], ['car_battery', 10], ['fuel_can', 10]] },
    trailer_mil:   { count: [3, 5], pool: [['plate_r', 14], ['plate_e', 10], ['frag_e', 12], ['molotov_e', 10], ['flare_strike', 14], ['flare_extract', 10], ['randbox_r', 12], ['randbox_l', 8], ['emp_r', 12], ['emp_e', 8], ['megaphone_r', 10], ['armor_plate', 12], ['nvg', 10], ['rifle_case', 10]] },
    trailer_heavy: { count: [4, 6], pool: [['flare_extract', 14], ['flare_strike', 12], ['randbox_l', 12], ['plate_e', 12], ['frag_e', 12], ['molotov_e', 10], ['nitro_e', 12], ['emp_e', 10], ['megaphone_l', 10], ['gold_bar', 12], ['bitcoin', 12], ['gpu', 12], ['ledx', 10], ['blackbox', 10]] }
  };

  let nextUid = 1;
  let nextTrailerId = 1;

  function rollWeighted(pool, rand = Math.random) {
    let total = 0;
    for (const [, w] of pool) total += w;
    let pick = rand() * total;
    for (const [id, w] of pool) {
      pick -= w;
      if (pick <= 0) return id;
    }
    return pool[pool.length - 1][0];
  }

  function rollLandmarkLoot(type, rand = Math.random) {
    const tbl = SPAWN_TABLES[type] || SPAWN_TABLES.pharmacy;
    const n = tbl.count[0] + Math.floor(rand() * (tbl.count[1] - tbl.count[0] + 1));
    const out = [];
    for (let i = 0; i < n; i++) {
      const def = ITEMS[rollWeighted(tbl.pool, rand)];
      if (def) out.push({ uid: nextUid++, defId: def.id, rotated: false });
    }
    return out;
  }

  // =========================================================================
  // 3. TOP-LEFT FIRST GRID ENGINE, WEIGHT & TRAILER HELPERS
  // =========================================================================
  function createGrid(cols, rows, name) {
    return { cols, rows, name, items: [] };
  }

  function dims(entry) {
    const def = ITEMS[entry.defId];
    return entry.rotated ? { w: def.h, h: def.w } : { w: def.w, h: def.h };
  }

  function buildOccupancy(grid, ignoreUid = null) {
    const occ = new Uint8Array(grid.cols * grid.rows);
    for (const it of grid.items) {
      if (it.uid === ignoreUid) continue;
      const { w, h } = dims(it);
      for (let r = it.y; r < it.y + h; r++) {
        for (let c = it.x; c < it.x + w; c++) {
          if (r >= 0 && r < grid.rows && c >= 0 && c < grid.cols) occ[r * grid.cols + c] = 1;
        }
      }
    }
    return occ;
  }

  function canPlace(grid, x, y, w, h, ignoreUid = null, occ = null) {
    if (x < 0 || y < 0 || x + w > grid.cols || y + h > grid.rows) return false;
    const map = occ || buildOccupancy(grid, ignoreUid);
    for (let r = y; r < y + h; r++) {
      for (let c = x; c < x + w; c++) {
        if (map[r * grid.cols + c]) return false;
      }
    }
    return true;
  }

  function findFirstFit(grid, defId, preferRotated = false, ignoreUid = null) {
    const def = ITEMS[defId];
    if (!def || !grid) return null;
    const occ = buildOccupancy(grid, ignoreUid);
    const tries = preferRotated && def.w !== def.h
      ? [[def.h, def.w, true], [def.w, def.h, false]]
      : def.w !== def.h
        ? [[def.w, def.h, false], [def.h, def.w, true]]
        : [[def.w, def.h, false]];
    for (const [w, h, rotated] of tries) {
      for (let r = 0; r <= grid.rows - h; r++) {
        for (let c = 0; c <= grid.cols - w; c++) {
          if (canPlace(grid, c, r, w, h, ignoreUid, occ)) return { x: c, y: r, rotated };
        }
      }
    }
    return null;
  }

  function autoPlace(grid, item) {
    if (!grid) return false;
    const fit = findFirstFit(grid, item.defId, !!item.rotated);
    if (!fit) return false;
    grid.items.push({ uid: item.uid || nextUid++, defId: item.defId, x: fit.x, y: fit.y, rotated: fit.rotated });
    return true;
  }

  function removeItem(grid, uid) {
    if (!grid) return null;
    const idx = grid.items.findIndex(i => i.uid === uid);
    if (idx < 0) return null;
    return grid.items.splice(idx, 1)[0];
  }

  function gridStats(grid) {
    if (!grid) return { used: 0, total: 0, count: 0, value: 0, weight: 0 };
    let used = 0, value = 0, weight = 0;
    for (const it of grid.items) {
      const def = ITEMS[it.defId];
      used += def.w * def.h;
      value += def.price;
      weight += def.weight || 0;
    }
    return { used, total: grid.cols * grid.rows, count: grid.items.length, value, weight };
  }

  function createTrailerObject(typeId, x = 0, y = 0, angle = 0, prefill = true, rand = Math.random) {
    const spec = TRAILER_TYPES[typeId] || TRAILER_TYPES.utility;
    const grid = createGrid(spec.cols, spec.rows, spec.name);
    if (prefill) {
      const rolled = rollLandmarkLoot(spec.lootTable, rand);
      for (const item of rolled) autoPlace(grid, item);
    }
    return {
      tid: nextTrailerId++,
      type: spec.id,
      spec,
      grid,
      x, y, angle,
      odometer: 0,
      inspected: false
    };
  }

  // Player starts WITHOUT a towed Cargo Trailer on city (hitch min 8×4=32 slots with [E]),
  // or with a 8×4 (32-slot) default vehicle trunk when defaultBag=true!
  function createInventory(chassisTier = 1, defaultBag = false) {
    const safeCols = chassisTier >= 3 ? 3 : 2;
    const safeRows = chassisTier >= 2 ? 2 : 1;
    return {
      trailer: defaultBag ? createTrailerObject('utility', 0, 0, 0, false) : null,
      safe: createGrid(safeCols, safeRows, '차체 안전 금고')
    };
  }

  // Persistent 200-Slot Base Stash (10×20 = 200 slots, non-stacking, upgradeable!)
  function createStash(level = 1) {
    const lv = Math.max(1, Math.min(STASH_LEVELS.length, Math.floor(level || 1)));
    const spec = STASH_LEVELS[lv - 1];
    return { level: lv, cols: spec.cols, rows: spec.rows, name: `${spec.name} (Lv.${lv})`, items: [] };
  }

  function cleanStash(raw, legacyMap = null) {
    const level = Math.max(1, Math.min(STASH_LEVELS.length, Math.floor(raw?.level || 1)));
    const stash = createStash(level);
    const list = Array.isArray(raw?.items) ? raw.items : [];
    for (const entry of list) {
      const defId = ITEMS[entry?.defId] ? entry.defId : (legacyMap?.[entry?.defId] || null);
      if (!defId || !ITEMS[defId]) continue;
      const uid = Number.isFinite(entry.uid) && entry.uid >= 1 ? Math.floor(entry.uid) : nextUid++;
      if (uid >= nextUid) nextUid = uid + 1;
      const rot = !!entry.rotated;
      const def = ITEMS[defId];
      const w = rot ? def.h : def.w, h = rot ? def.w : def.h;
      const x = Number.isFinite(entry.x) ? Math.floor(entry.x) : -1;
      const y = Number.isFinite(entry.y) ? Math.floor(entry.y) : -1;
      if (x >= 0 && y >= 0 && canPlace(stash, x, y, w, h)) {
        stash.items.push({ uid, defId, x, y, rotated: rot });
      } else {
        autoPlace(stash, { uid, defId, rotated: rot });
      }
    }
    return stash;
  }

  function cloneStash(stash) {
    return { ...stash, items: stash.items.map(it => ({ ...it })) };
  }

  function countInGrid(grid, defId = null) {
    if (!grid?.items) return 0;
    if (!defId) return grid.items.length;
    let n = 0;
    for (const it of grid.items) if (it.defId === defId) n++;
    return n;
  }

  function countsInGrid(grid) {
    const map = {};
    if (!grid?.items) return map;
    for (const it of grid.items) map[it.defId] = (map[it.defId] || 0) + 1;
    return map;
  }

  function removeByDefId(grid, defId, count = 1) {
    if (!grid?.items || count <= 0) return 0;
    let removed = 0;
    for (let i = grid.items.length - 1; i >= 0 && removed < count; i--) {
      if (grid.items[i].defId === defId) {
        grid.items.splice(i, 1);
        removed++;
      }
    }
    return removed;
  }

  const RARITY_RANK = { legendary: 5, epic: 4, rare: 3, uncommon: 2, common: 1 };
  function sortGrid(grid) {
    if (!grid?.items?.length) return true;
    const backup = grid.items.map(it => ({ ...it }));
    const sorted = backup.slice().sort((a, b) => {
      const da = ITEMS[a.defId], db = ITEMS[b.defId];
      return (RARITY_RANK[db.rarity] - RARITY_RANK[da.rarity])
        || ((db.w * db.h) - (da.w * da.h))
        || (db.price - da.price)
        || a.defId.localeCompare(b.defId);
    });
    grid.items = [];
    for (const it of sorted) {
      if (!autoPlace(grid, { uid: it.uid, defId: it.defId, rotated: false })) {
        grid.items = backup;
        return false;
      }
    }
    return true;
  }

  function activeBagGrid(inv) {
    return inv?.trailer?.grid || null;
  }

  function tryAutoLoot(inv, item) {
    const bag = activeBagGrid(inv);
    if (bag && autoPlace(bag, item)) return 'bag';
    if (autoPlace(inv.safe, item)) return 'safe';
    return null;
  }

  // Combined Trailer Base Drag + Item Weight Drag!
  function speedPenaltyInfo(inv, ignorePenalty = false) {
    const bagSt = gridStats(activeBagGrid(inv));
    const safeSt = gridStats(inv?.safe);
    const totalKg = bagSt.weight + safeSt.weight;
    const trailerDrag = inv?.trailer ? inv.trailer.spec.speedPenalty : 0;
    const weightDrag = Math.min(0.32, totalKg * 0.0028);
    const rawTotal = Math.min(0.52, trailerDrag + weightDrag);
    return {
      totalKg,
      trailerDrag,
      weightDrag,
      totalDrag: ignorePenalty ? 0 : rawTotal,
      mult: ignorePenalty ? 1 : Math.max(0.48, 1 - rawTotal)
    };
  }

  // Up to 4 quick-use consumables currently in Safe or Trailer for [1]-[4] combat hotkeys!
  function quickConsumables(inv) {
    const out = [], seen = new Set();
    const scan = (grid, source) => {
      if (!grid) return;
      for (const it of grid.items) {
        const def = ITEMS[it.defId];
        if (!def?.use || seen.has(def.id)) continue;
        seen.add(def.id);
        out.push({ uid: it.uid, defId: def.id, def, source });
        if (out.length >= 4) return;
      }
    };
    scan(inv?.safe, 'safe');
    if (out.length < 4) scan(activeBagGrid(inv), 'bag');
    return out;
  }

  // =========================================================================
  // 4. CRISP TARKOV-STYLE SVG ITEM ILLUSTRATIONS
  // =========================================================================
  function itemSvg(def) {
    const col = RARITIES[def.rarity].color;
    let body = '';
    switch (def.icon) {
      case 'con_plate':
        body = `<rect x="8" y="16" width="48" height="32" rx="3" fill="#46515e" stroke="${col}" stroke-width="2.4"/><path d="M14 22h36M14 42h36" stroke="#8ea1b5" stroke-width="1.8"/><circle cx="14" cy="22" r="2.2" fill="#e6eff7"/><circle cx="50" cy="22" r="2.2" fill="#e6eff7"/><circle cx="14" cy="42" r="2.2" fill="#e6eff7"/><circle cx="50" cy="42" r="2.2" fill="#e6eff7"/><path d="M26 32h12M32 26v12" stroke="#7dffbe" stroke-width="3.2" stroke-linecap="round"/>`; break;
      case 'con_flare_ex':
        body = `<rect x="24" y="18" width="16" height="36" rx="3" fill="#1d5940" stroke="#7dffbe" stroke-width="2.2"/><rect x="26" y="12" width="12" height="7" rx="1.5" fill="#d8ffe9"/><path d="M32 4l4 8h-8z" fill="#52ffa8"/><circle cx="32" cy="11" r="6" fill="#52ffa8" fill-opacity=".45"/><path d="M24 32h16M24 40h16" stroke="#ffe182" stroke-width="2.4"/>`; break;
      case 'con_flare_st':
        body = `<rect x="24" y="18" width="16" height="36" rx="3" fill="#7a1e2e" stroke="#ff7a8f" stroke-width="2.2"/><rect x="26" y="12" width="12" height="7" rx="1.5" fill="#ffe2e6"/><path d="M32 4l5 8H27z" fill="#ff3658"/><circle cx="32" cy="11" r="6" fill="#ff3658" fill-opacity=".45"/><path d="M24 34h16" stroke="#ffcb6b" stroke-width="2.8"/>`; break;
      case 'con_box':
        body = `<rect x="12" y="14" width="40" height="36" rx="4" fill="#2c2438" stroke="${col}" stroke-width="2.4"/><path d="M12 24h40M32 14v36" stroke="${col}" stroke-width="2"/><text x="32" y="42" text-anchor="middle" fill="#fff5cc" font-size="18" font-weight="900" font-family="Arial">?</text>`; break;
      case 'con_mega':
        body = `<path d="M14 28h14l22-12v32L28 36H14z" fill="#3a4554" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/><rect x="18" y="36" width="6" height="14" rx="2" fill="#232a35"/><path d="M54 24c4 4 4 12 0 16M58 19c6 7 6 19 0 26" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`; break;
      case 'con_frag':
        body = `<ellipse cx="32" cy="36" rx="15" ry="18" fill="#3b4d38" stroke="${col}" stroke-width="2.2"/><path d="M18 32h28M18 40h28M32 18v36" stroke="#1f2b1e" stroke-width="2"/><rect x="27" y="12" width="10" height="7" rx="1.5" fill="#9aa8b5"/><circle cx="42" cy="15" r="4" fill="none" stroke="#ffd875" stroke-width="2"/>`; break;
      case 'con_molo':
        body = `<path d="M26 16h12v8l6 8v20H20V32l6-8z" fill="#8f3620" stroke="${col}" stroke-width="2.2"/><rect x="21" y="35" width="22" height="15" fill="#ff7426" fill-opacity=".75"/><path d="M32 6c5 4 6 8 2 11-4-2-4-7-2-11z" fill="#ffe166" stroke="#ff5e1f" stroke-width="1.5"/>`; break;
      case 'con_nitro':
        body = `<rect x="21" y="14" width="22" height="38" rx="7" fill="#183854" stroke="${col}" stroke-width="2.2"/><rect x="26" y="8" width="12" height="6" rx="1.5" fill="#cfe8ff"/><path d="M35 22l-9 12h7l-3 11 10-13h-7z" fill="#7ceeff"/>`; break;
      case 'con_emp':
        body = `<rect x="10" y="18" width="44" height="28" rx="6" fill="#1e2438" stroke="${col}" stroke-width="2.4"/><circle cx="32" cy="32" r="9" fill="#5cb2ff" fill-opacity=".35" stroke="#a6e1ff" stroke-width="2"/><path d="M34 24l-6 8h5l-2 8 7-9h-5z" fill="#ffffff"/>`; break;
      case 'med_band':
        body = `<rect x="14" y="18" width="36" height="28" rx="6" fill="#dce4ee" stroke="#5b6a7d" stroke-width="2"/><path d="M24 18v28M40 18v28" stroke="#9aa8ba" stroke-width="2"/><path d="M28 32h8M32 28v8" stroke="#e84a5f" stroke-width="3" stroke-linecap="round"/>`; break;
      case 'med_pill':
        body = `<rect x="16" y="16" width="32" height="32" rx="4" fill="#d8e3ef" stroke="#485668" stroke-width="2"/><circle cx="26" cy="26" r="4" fill="#5fe397"/><circle cx="38" cy="26" r="4" fill="#5fe397"/><circle cx="26" cy="38" r="4" fill="#5fe397"/><circle cx="38" cy="38" r="4" fill="#fff"/>`; break;
      case 'med_ifak':
        body = `<rect x="16" y="10" width="32" height="44" rx="5" fill="#7d2b34" stroke="#f0808c" stroke-width="2"/><rect x="22" y="6" width="20" height="6" rx="2" fill="#3a2024"/><path d="M24 32h16M32 24v16" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>`; break;
      case 'med_stim':
        body = `<path d="M18 46l24-24M38 14l12 12M14 50l6-6" stroke="#c8dcf0" stroke-width="3" stroke-linecap="round"/><rect x="24" y="23" width="16" height="10" rx="2" transform="rotate(-45 32 28)" fill="#5cb2ff" stroke="#ffffff" stroke-width="1.5"/>`; break;
      case 'med_cms':
        body = `<rect x="8" y="16" width="48" height="32" rx="4" fill="#2c3e50" stroke="${col}" stroke-width="2"/><path d="M16 26h14M16 34h10" stroke="#9fd4ff" stroke-width="2.5"/><path d="M40 32h10M45 27v10" stroke="#ff667a" stroke-width="3.2" stroke-linecap="round"/>`; break;
      case 'med_bag':
        body = `<rect x="10" y="16" width="44" height="36" rx="5" fill="#9c2c38" stroke="#ffb0ba" stroke-width="2"/><path d="M23 16v-5h18v5" fill="none" stroke="#dbe4ed" stroke-width="2.6"/><path d="M25 34h14M32 27v14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`; break;
      case 'val_ledx':
        body = `<rect x="15" y="12" width="34" height="40" rx="6" fill="#252c38" stroke="${col}" stroke-width="2.4"/><circle cx="32" cy="28" r="10" fill="#18222e" stroke="#ff5e7a" stroke-width="2.2"/><circle cx="32" cy="28" r="4.5" fill="#ff3858"/><rect x="23" y="42" width="18" height="4" rx="1.5" fill="${col}"/>`; break;
      case 'food_water':
        body = `<rect x="22" y="14" width="20" height="40" rx="5" fill="#3a86b8" stroke="#a6e1ff" stroke-width="2"/><rect x="26" y="8" width="12" height="6" rx="1.5" fill="#e6f5ff"/><rect x="22" y="26" width="20" height="12" fill="#e8f6ff" fill-opacity=".45"/>`; break;
      case 'food_can':
        body = `<rect x="16" y="16" width="32" height="32" rx="4" fill="#b86b3a" stroke="#f0c896" stroke-width="2"/><ellipse cx="32" cy="18" rx="15" ry="4" fill="#cfd6de"/><rect x="18" y="27" width="28" height="11" fill="#422a1e"/><path d="M24 32h16" stroke="#f5d18c" stroke-width="2.4"/>`; break;
      case 'food_ramen':
        body = `<path d="M16 20h32l-4 28H20z" fill="#e65345" stroke="#ffd28a" stroke-width="2"/><ellipse cx="32" cy="20" rx="16" ry="4.5" fill="#fff2cc"/><path d="M22 33h20M25 39h14" stroke="#ffe49e" stroke-width="2.4"/>`; break;
      case 'food_mre':
        body = `<rect x="8" y="16" width="48" height="32" rx="4" fill="#6b5d3f" stroke="#d4bd85" stroke-width="2"/><path d="M14 25h36M14 33h24" stroke="#f2e2b8" stroke-width="2.5"/><text x="32" y="44" text-anchor="middle" fill="#ffe6a3" font-size="10" font-weight="800" font-family="Arial">MRE</text>`; break;
      case 'food_pack':
        body = `<rect x="10" y="12" width="44" height="40" rx="5" fill="#4f3e2e" stroke="${col}" stroke-width="2.2"/><rect x="16" y="18" width="14" height="28" rx="2" fill="#d48842"/><rect x="34" y="18" width="14" height="12" rx="2" fill="#5cb2ff"/><rect x="34" y="34" width="14" height="12" rx="2" fill="#7ae3a2"/>`; break;
      case 'tac_ammo':
        body = `<rect x="10" y="16" width="44" height="34" rx="3" fill="#3a4c3e" stroke="#9ec4a3" stroke-width="2"/><path d="M18 16v-4h28v4" fill="none" stroke="#c8d8c8" stroke-width="2.5"/><path d="M20 28h24M24 36h16" stroke="#f2ca68" stroke-width="3"/>`; break;
      case 'tac_radio':
        body = `<rect x="20" y="20" width="24" height="34" rx="4" fill="#2b333e" stroke="#859bb5" stroke-width="2"/><path d="M26 20V8" stroke="#d0dce8" stroke-width="3" stroke-linecap="round"/><rect x="25" y="26" width="14" height="9" fill="#5fe397"/><circle cx="32" cy="44" r="4" fill="#4e5c6e"/>`; break;
      case 'tac_plate':
        body = `<path d="M16 14l16-4 16 4v26l-16 14-16-14z" fill="#2a3542" stroke="#7cb8f0" stroke-width="2.4"/><path d="M23 22h18M23 30h18M26 38h12" stroke="#a6d2ff" stroke-width="2.2"/>`; break;
      case 'tac_nvg':
        body = `<rect x="10" y="22" width="44" height="20" rx="4" fill="#232c38" stroke="${col}" stroke-width="2"/><circle cx="20" cy="32" r="6" fill="#4dff9e"/><circle cx="32" cy="32" r="5" fill="#4dff9e"/><circle cx="44" cy="32" r="6" fill="#4dff9e"/>`; break;
      case 'tac_case':
        body = `<rect x="6" y="20" width="52" height="24" rx="3" fill="#2b3038" stroke="${col}" stroke-width="2"/><path d="M14 32h36" stroke="#e8c27a" stroke-width="4" stroke-linecap="round"/>`; break;
      case 'tac_core':
        body = `<polygon points="32,8 52,20 52,44 32,56 12,44 12,20" fill="#231c36" stroke="${col}" stroke-width="2.4"/><circle cx="32" cy="32" r="10" fill="#7ce8ff"/><circle cx="32" cy="32" r="4.5" fill="#fff"/>`; break;
      case 'val_bbox':
        body = `<rect x="10" y="14" width="44" height="36" rx="4" fill="#d95826" stroke="#ffe07d" stroke-width="2.4"/><path d="M10 24h44M10 40h44" stroke="#241c18" stroke-width="3"/><text x="32" y="36" text-anchor="middle" fill="#fff6d6" font-size="10" font-weight="900" font-family="Arial">REC</text>`; break;
      case 'val_cash':
        body = `<rect x="12" y="20" width="40" height="24" rx="3" fill="#3a8a52" stroke="#9ef5b8" stroke-width="2"/><rect x="26" y="20" width="12" height="24" fill="#e8c86b"/><circle cx="32" cy="32" r="5" fill="#245c36"/>`; break;
      case 'tech_ssd':
        body = `<rect x="14" y="14" width="36" height="36" rx="4" fill="#1e2d40" stroke="#5cb2ff" stroke-width="2"/><rect x="20" y="20" width="24" height="14" rx="2" fill="#3a6b9e"/><path d="M22 42h20" stroke="#ffe07d" stroke-width="3"/>`; break;
      case 'tech_gpu':
        body = `<rect x="6" y="18" width="52" height="28" rx="4" fill="#232834" stroke="${col}" stroke-width="2.2"/><circle cx="22" cy="32" r="8" fill="#141820" stroke="#85e0ff" stroke-width="2"/><circle cx="42" cy="32" r="8" fill="#141820" stroke="#c88aff" stroke-width="2"/>`; break;
      case 'val_watch':
        body = `<rect x="26" y="8" width="12" height="48" rx="3" fill="#8f6324"/><circle cx="32" cy="32" r="14" fill="#2a2216" stroke="#ffd25a" stroke-width="3"/><path d="M32 32V23M32 32l6 4" stroke="#fff3c4" stroke-width="2.4" stroke-linecap="round"/>`; break;
      case 'val_btc':
        body = `<circle cx="32" cy="32" r="20" fill="#e6a122" stroke="#fff0a6" stroke-width="2.6"/><text x="32" y="38" text-anchor="middle" fill="#fff9d6" font-size="20" font-weight="900" font-family="Arial">₿</text>`; break;
      case 'val_gold':
        body = `<polygon points="10,42 18,22 46,22 54,42" fill="#f5b82e" stroke="#fff2b0" stroke-width="2.4"/><polygon points="18,22 46,22 42,30 22,30" fill="#ffe68a"/><text x="32" y="39" text-anchor="middle" fill="#6b4408" font-size="9" font-weight="900" font-family="Arial">999.9</text>`; break;
      case 'ind_tape':
        body = `<circle cx="32" cy="32" r="18" fill="#8f98a6" stroke="#d0d8e2" stroke-width="2.2"/><circle cx="32" cy="32" r="8" fill="#1d222a" stroke="#5a6270" stroke-width="2"/>`; break;
      case 'ind_plug':
        body = `<rect x="26" y="10" width="12" height="22" rx="2" fill="#e6ecf2"/><rect x="23" y="32" width="18" height="10" fill="#707d8e"/><rect x="28" y="42" width="8" height="12" fill="#b88844"/>`; break;
      case 'ind_bat':
        body = `<rect x="10" y="18" width="44" height="32" rx="3" fill="#2a303a" stroke="#6aa6e0" stroke-width="2"/><rect x="16" y="12" width="8" height="6" fill="#ff5468"/><rect x="40" y="12" width="8" height="6" fill="#62b4ff"/><path d="M34 25l-7 10h6l-2 9 8-11h-6z" fill="#ffe066"/>`; break;
      case 'ind_fuel':
        body = `<rect x="14" y="14" width="36" height="40" rx="4" fill="#a8342a" stroke="#f09a84" stroke-width="2"/><path d="M22 14v-5h14v5" fill="none" stroke="#f09a84" stroke-width="2.4"/><path d="M22 24l20 20M42 24L22 44" stroke="#6e1e18" stroke-width="3.2"/>`; break;
      case 'ind_tool':
        body = `<rect x="8" y="20" width="48" height="30" rx="4" fill="#a63e36" stroke="${col}" stroke-width="2"/><path d="M22 20v-6h20v6" fill="none" stroke="#dce4ed" stroke-width="2.6"/><rect x="28" y="29" width="8" height="8" rx="1" fill="#f5d27a"/>`; break;
      default:
        body = `<rect x="14" y="14" width="36" height="36" rx="5" fill="#2c3442" stroke="${col}" stroke-width="2"/>`;
    }
    return `<svg class="loot-item-svg" viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
  }

  // =========================================================================
  // 5. 3-MODE INTERACTIVE UI:
  //    - 'pickup'  (E full):  LEFT = Current Trailer + Safe, RIGHT = Target + Nearby Ground
  //    - 'trailer' (E swap):  LEFT = Current Trailer + Safe, RIGHT = New Parked Trailer + [Swap]
  //    - 'loadout' (F key):   LEFT = Current Weapon + Stats, RIGHT = Current Trailer + Safe
  // =========================================================================
  class LootUI {
    constructor(api) {
      this.api = api;
      this.mode = null; // 'pickup' | 'trailer' | 'loadout'
      this.targetUid = null;
      this.otherTrailer = null;
      this.selected = null; // { source: 'bag'|'safe'|'other'|'ground', uid, defId, rotated }
      this.drag = null;
      this.open = false;
      this.el = document.createElement('div');
      this.el.className = 'loot-modal-backdrop';
      this.el.hidden = true;
      this.el.setAttribute('role', 'dialog');
      this.el.setAttribute('aria-modal', 'true');
      document.body.appendChild(this.el);

      this.el.addEventListener('click', e => this.onClick(e));
      this.el.addEventListener('contextmenu', e => {
        const card = e.target.closest('[data-item-uid]');
        if (!card) return;
        e.preventDefault();
        this.selectFromDom(card);
        this.rotateSelected();
      });
      this.el.addEventListener('dragstart', e => {
        const card = e.target.closest('[data-item-uid]');
        if (!card) return;
        this.selectFromDom(card);
        this.drag = { ...this.selected };
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(this.drag.uid));
      });
      this.el.addEventListener('dragover', e => {
        if (e.target.closest('[data-grid-cell]') || e.target.closest('[data-drop-ground]')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
        }
      });
      this.el.addEventListener('drop', e => {
        const cell = e.target.closest('[data-grid-cell]');
        const dropGround = e.target.closest('[data-drop-ground]');
        if (!this.drag) return;
        e.preventDefault();
        if (cell) this.placeSelectedAt(cell.dataset.gridId, Number(cell.dataset.col), Number(cell.dataset.row));
        else if (dropGround && this.drag.source !== 'ground') this.dropSelected();
        this.drag = null;
      });
    }

    show(mode, payload = null) {
      this.mode = mode;
      this.targetUid = mode === 'pickup' ? (payload?.uid || null) : null;
      this.otherTrailer = mode === 'trailer' ? payload : null;
      if (this.otherTrailer) this.otherTrailer.inspected = true;
      this.selected = mode === 'pickup' && payload
        ? { source: 'ground', uid: payload.uid, defId: payload.defId, rotated: !!payload.rotated }
        : null;
      this.open = true;
      this.el.hidden = false;
      this.render();
    }

    hide() {
      if (!this.open) return;
      this.open = false;
      this.selected = null;
      this.drag = null;
      this.otherTrailer = null;
      this.el.hidden = true;
      this.api.onClose();
    }

    handleKey(e) {
      if (!this.open) return false;
      if (e.code === 'Escape' || (this.mode === 'loadout' && e.code === 'KeyF') || ((this.mode === 'pickup' || this.mode === 'trailer') && e.code === 'KeyE')) {
        e.preventDefault();
        this.hide();
        return true;
      }
      if (e.code === 'KeyR' && this.selected) { e.preventDefault(); this.rotateSelected(); return true; }
      if ((e.code === 'KeyX' || e.code === 'Delete') && this.selected && this.selected.source !== 'ground') {
        e.preventDefault(); this.dropSelected(); return true;
      }
      return true;
    }

    gridFor(id) {
      const inv = this.api.getInventory();
      if (id === 'bag') return activeBagGrid(inv);
      if (id === 'safe') return inv.safe;
      if (id === 'other') return this.otherTrailer?.grid || null;
      return null;
    }

    selectFromDom(card) {
      const uid = Number(card.dataset.itemUid);
      const source = card.dataset.source;
      let entry = null;
      if (source === 'ground') entry = this.api.getNearbyGround().find(i => i.uid === uid);
      else entry = this.gridFor(source)?.items.find(i => i.uid === uid) || null;
      if (entry) this.selected = { source, uid: entry.uid, defId: entry.defId, rotated: !!entry.rotated };
    }

    onClick(e) {
      if (e.target === this.el) { this.hide(); return; }
      const btn = e.target.closest('button');
      if (btn) {
        const act = btn.dataset.lootAct;
        if (act === 'close') { this.hide(); return; }
        if (act === 'workshop') { this.hide(); this.api.openWorkshop(); return; }
        if (act === 'rotate') { this.rotateSelected(); return; }
        if (act === 'transfer') { this.transferSelected(); return; }
        if (act === 'toSafe') { this.moveSelectedTo('safe'); return; }
        if (act === 'drop') { this.dropSelected(); return; }
        if (act === 'use') { this.useSelected(); return; }
        if (act === 'unhitch') { this.api.unhitchTrailer(); this.selected = null; this.render(); return; }
        if (act === 'swapTrailer') { this.swapTrailers(); return; }
        if (act === 'pullAllFromOther') { this.transferAll('other', 'bag'); return; }
        if (act === 'pushAllToOther') { this.transferAll('bag', 'other'); return; }
        if (act === 'quickPick') { this.quickPickGround(Number(btn.dataset.uid)); return; }
      }
      const card = e.target.closest('[data-item-uid]');
      if (card) {
        const uid = Number(card.dataset.itemUid), source = card.dataset.source;
        if (this.selected && this.selected.uid === uid && source === 'ground') { this.quickPickGround(uid); return; }
        this.selectFromDom(card);
        this.render();
        return;
      }
      const cell = e.target.closest('[data-grid-cell]');
      if (cell && this.selected) {
        this.placeSelectedAt(cell.dataset.gridId, Number(cell.dataset.col), Number(cell.dataset.row));
      }
    }

    placeSelectedAt(targetGridId, col, row) {
      if (!this.selected) return;
      const targetGrid = this.gridFor(targetGridId);
      const def = ITEMS[this.selected.defId];
      if (!targetGrid || !def) return;
      const ignore = this.selected.source === targetGridId ? this.selected.uid : null;
      let rot = !!this.selected.rotated;
      let w = rot ? def.h : def.w, h = rot ? def.w : def.h;
      if (!canPlace(targetGrid, col, row, w, h, ignore)) {
        if (def.w !== def.h && canPlace(targetGrid, col, row, h, w, ignore)) {
          rot = !rot; const tmp = w; w = h; h = tmp;
        } else {
          this.api.toast('해당 칸에 공간이 부족합니다. 다른 위치를 누르거나 R로 회전하세요.');
          return;
        }
      }
      if (this.selected.source === 'ground') this.api.removeGround(this.selected.uid);
      else removeItem(this.gridFor(this.selected.source), this.selected.uid);
      targetGrid.items.push({ uid: this.selected.uid, defId: this.selected.defId, x: col, y: row, rotated: rot });
      this.selected = { source: targetGridId, uid: this.selected.uid, defId: this.selected.defId, rotated: rot };
      this.api.onChanged();
      this.render();
    }

    moveSelectedTo(targetGridId) {
      if (!this.selected || this.selected.source === targetGridId) return;
      const toGrid = this.gridFor(targetGridId);
      if (!toGrid) { this.api.toast('장착된 카고 트레일러가 없습니다.'); return; }
      const fit = findFirstFit(toGrid, this.selected.defId, this.selected.rotated);
      if (!fit) { this.api.toast(`${toGrid.name}에 빈 공간이 부족합니다.`); return; }
      if (this.selected.source === 'ground') this.api.removeGround(this.selected.uid);
      else removeItem(this.gridFor(this.selected.source), this.selected.uid);
      toGrid.items.push({ uid: this.selected.uid, defId: this.selected.defId, x: fit.x, y: fit.y, rotated: fit.rotated });
      this.selected = { source: targetGridId, uid: this.selected.uid, defId: this.selected.defId, rotated: fit.rotated };
      this.api.onChanged();
      this.render();
    }

    transferSelected() {
      if (!this.selected) return;
      if (this.selected.source === 'ground') { this.quickPickGround(this.selected.uid); return; }
      if (this.mode === 'trailer') {
        const dest = this.selected.source === 'other' ? 'bag' : 'other';
        this.moveSelectedTo(dest);
        return;
      }
      const dest = this.selected.source === 'safe' ? 'bag' : 'safe';
      this.moveSelectedTo(dest);
    }

    transferAll(fromId, toId) {
      const fromGrid = this.gridFor(fromId), toGrid = this.gridFor(toId);
      if (!fromGrid || !toGrid) return;
      let moved = 0;
      for (const it of fromGrid.items.slice()) {
        if (autoPlace(toGrid, it)) { removeItem(fromGrid, it.uid); moved++; }
      }
      this.selected = null;
      this.api.onChanged();
      this.api.toast(moved ? `아이템 ${moved}개를 ${toGrid.name}으로 옮겼습니다.` : '옮길 수 있는 공간이 없습니다.');
      this.render();
    }

    swapTrailers() {
      if (!this.otherTrailer) return;
      const prev = this.api.swapTrailer(this.otherTrailer);
      this.otherTrailer = prev;
      this.selected = null;
      this.api.onChanged();
      this.render();
    }

    quickPickGround(uid) {
      const ground = this.api.getNearbyGround().find(g => g.uid === uid);
      if (!ground) return;
      const inv = this.api.getInventory();
      const where = tryAutoLoot(inv, ground);
      if (!where) {
        this.selected = { source: 'ground', uid: ground.uid, defId: ground.defId, rotated: !!ground.rotated };
        this.api.toast('트레일러와 금고에 빈 공간이 없습니다. 좌측에서 버리거나 정리하세요.');
        this.render();
        return;
      }
      this.api.removeGround(uid);
      const def = ITEMS[ground.defId];
      this.api.toast(`${def.name} 획득 (${where === 'safe' ? '안전 금고' : '카고 트레일러'})`);
      if (this.selected?.uid === uid) this.selected = null;
      this.api.onChanged();
      this.render();
    }

    rotateSelected() {
      if (!this.selected) return;
      const def = ITEMS[this.selected.defId];
      if (!def || def.w === def.h) return;
      if (this.selected.source === 'ground') { this.selected.rotated = !this.selected.rotated; this.render(); return; }
      const grid = this.gridFor(this.selected.source);
      const entry = grid?.items.find(i => i.uid === this.selected.uid);
      if (!entry) return;
      const nextRot = !entry.rotated;
      const w = nextRot ? def.h : def.w, h = nextRot ? def.w : def.h;
      if (canPlace(grid, entry.x, entry.y, w, h, entry.uid)) {
        entry.rotated = nextRot; this.selected.rotated = nextRot; this.api.onChanged(); this.render();
      } else {
        const fit = findFirstFit(grid, entry.defId, nextRot, entry.uid);
        if (fit && fit.rotated === nextRot) {
          entry.x = fit.x; entry.y = fit.y; entry.rotated = nextRot;
          this.selected.rotated = nextRot; this.api.onChanged(); this.render();
        } else {
          this.api.toast('회전할 공간이 부족합니다.');
        }
      }
    }

    dropSelected() {
      if (!this.selected || this.selected.source === 'ground') return;
      const entry = removeItem(this.gridFor(this.selected.source), this.selected.uid);
      if (!entry) return;
      this.api.dropToGround(entry);
      this.selected = null;
      this.api.onChanged();
      this.render();
    }

    useSelected() {
      if (!this.selected) return;
      const def = ITEMS[this.selected.defId];
      if (!def?.use) return;
      if (this.selected.source === 'ground') this.api.removeGround(this.selected.uid);
      else removeItem(this.gridFor(this.selected.source), this.selected.uid);
      const closeAfter = !!(def.use.randomBox || def.use.extractFlare || def.use.strikeFlare || def.use.fragBlast || def.use.molotov || def.use.empRadius);
      this.selected = null;
      if (closeAfter) {
        this.hide();
        this.api.consumeItem(def);
      } else {
        this.api.consumeItem(def);
        this.api.onChanged();
        this.render();
      }
    }

    renderGridHtml(grid, gridId, subtitle = '', extraBtn = '') {
      if (!grid) {
        return `<section class="loot-grid-section empty-trailer">
          <div class="loot-grid-head"><strong>카고 트레일러 미장착</strong><span class="risk-tag">가방 없음</span></div>
          <p class="no-trailer-note">차량 뒤에 연결된 카고 트레일러가 없습니다.<br>도심 거리의 주차된 트레일러 옆에서 <kbd>E</kbd>를 눌러 즉시 연결하세요!</p>
        </section>`;
      }
      const st = gridStats(grid);
      const cellPx = grid.cols >= 10 ? 38 : grid.cols >= 8 ? 42 : 48;
      const cells = [];
      for (let r = 0; r < grid.rows; r++) {
        for (let c = 0; c < grid.cols; c++) {
          cells.push(`<div class="loot-cell" data-grid-cell="1" data-grid-id="${gridId}" data-col="${c}" data-row="${r}"></div>`);
        }
      }
      const itemsHtml = grid.items.map(it => {
        const def = ITEMS[it.defId], rar = RARITIES[def.rarity];
        const { w, h } = dims(it);
        const sel = this.selected?.uid === it.uid && this.selected?.source === gridId;
        return `<div class="loot-placed${sel ? ' is-selected' : ''}" draggable="true" data-item-uid="${it.uid}" data-source="${gridId}"
          style="left:${it.x * cellPx + 2}px;top:${it.y * cellPx + 2}px;width:${w * cellPx - 4}px;height:${h * cellPx - 4}px;--rar:${rar.color};--rar-bg:${rar.bg};--rar-b:${rar.border}"
          title="${def.name} (${w}×${h} · ${def.weight}kg · ${rar.label} · ${def.price} C)${def.use ? '\n사용: ' + def.use.desc : ''}">
          <span class="loot-size-badge">${w}×${h}</span>
          <span class="loot-wt-badge">${def.weight}kg</span>
          ${itemSvg(def)}
          <span class="loot-placed-name">${def.short}</span>
          <span class="loot-placed-price">${def.price}C</span>
        </div>`;
      }).join('');
      const badge = gridId === 'safe' ? '<em class="safe-tag">사망 시 보존</em>'
        : gridId === 'other' ? '<em class="other-tag">신규 트레일러</em>'
        : '<em class="risk-tag">사망 시 트레일러째 유실</em>';
      return `<section class="loot-grid-section ${gridId}">
        <div class="loot-grid-head">
          <strong>${grid.name} ${badge}</strong>
          <span>${st.used}/${st.total}칸 · ${st.weight.toFixed(1)}kg · <b>${st.value.toLocaleString()} C</b></span>
        </div>
        ${subtitle ? `<div class="loot-grid-sub">${subtitle}${extraBtn}</div>` : ''}
        <div class="loot-grid-board" style="width:${grid.cols * cellPx}px;height:${grid.rows * cellPx}px;grid-template-columns:repeat(${grid.cols},${cellPx}px);grid-template-rows:repeat(${grid.rows},${cellPx}px)">
          ${cells.join('')}
          ${itemsHtml}
        </div>
      </section>`;
    }

    renderSelectedBar() {
      if (!this.selected) {
        return `<div class="loot-action-bar is-empty">아이템 클릭 또는 드래그로 정리 · 빈 칸 클릭으로 배치 · <kbd>R</kbd> 회전 · <kbd>X</kbd> 바닥에 버리기</div>`;
      }
      const def = ITEMS[this.selected.defId], rar = RARITIES[def.rarity];
      const w = this.selected.rotated ? def.h : def.w, h = this.selected.rotated ? def.w : def.h;
      const inGround = this.selected.source === 'ground';
      const canRot = def.w !== def.h;
      let transferLabel = '자동 줍기';
      if (this.mode === 'trailer') transferLabel = this.selected.source === 'other' ? '내 트레일러로 옮기기' : '새 트레일러로 옮기기';
      else if (!inGround) transferLabel = this.selected.source === 'safe' ? '트레일러로 이동' : '안전 금고로 보호';
      return `<div class="loot-action-bar" style="--rar:${rar.color}">
        <div class="loot-sel-info">
          <b class="loot-rar-pill" style="background:${rar.bg};border-color:${rar.border};color:${rar.color}">${rar.label}</b>
          <strong>${def.name}</strong>
          <span>${w}×${h} · ${def.weight}kg · ${def.price} C${def.use ? ' · ' + def.use.desc : ''}</span>
        </div>
        <div class="loot-sel-btns">
          ${canRot ? `<button type="button" data-loot-act="rotate">회전 <kbd>R</kbd></button>` : ''}
          <button type="button" class="primary" data-loot-act="transfer">${transferLabel}</button>
          ${this.mode === 'trailer' && this.selected.source !== 'safe' ? `<button type="button" data-loot-act="toSafe">안전 금고</button>` : ''}
          ${def.use ? `<button type="button" class="use-btn" data-loot-act="use">즉시 사용</button>` : ''}
          ${!inGround ? `<button type="button" class="danger" data-loot-act="drop">버리기 <kbd>X</kbd></button>` : ''}
        </div>
      </div>`;
    }

    renderWeaponPane() {
      const wInfo = this.api.getWeaponSummary();
      const slotsHtml = wInfo.parts.length
        ? wInfo.parts.map(p => `<li style="--pcol:${p.color}"><span>${p.slotName}</span><strong>${p.name}</strong><em>Lv.${p.rank}</em></li>`).join('')
        : '<li class="empty">장착된 추가 부품이 없습니다.</li>';
      const synHtml = wInfo.synergies.length
        ? `<div class="loot-syn-row">${wInfo.synergies.map(s => `<span style="border-color:${s.color};color:${s.color}">${s.name} ${s.count}</span>`).join('')}</div>`
        : '';
      return `<section class="loot-weapon-pane">
        <div class="loot-pane-head"><strong>현재 장착 무기</strong><span>${wInfo.code}</span></div>
        <div class="loot-weapon-hero">
          <div class="loot-weapon-art">${wInfo.artHtml}</div>
          <div class="loot-weapon-meta">
            <h3>${wInfo.title}</h3>
            <div class="loot-weapon-stats">
              <div><small>피해</small><strong>${wInfo.damage}</strong></div>
              <div><small>${wInfo.melee ? '공속' : '연사'}</small><strong>${wInfo.rate}/s</strong></div>
              <div><small>${wInfo.melee ? '절단 범위' : '탄창'}</small><strong>${wInfo.extra}</strong></div>
              <div><small>치명타</small><strong>${wInfo.crit}%</strong></div>
            </div>
          </div>
        </div>
        ${synHtml}
        <div class="loot-parts-head"><span>장착 부착물 (${wInfo.parts.length})</span><button type="button" class="secondary-mini" data-loot-act="workshop">상세 무기 공방 열기</button></div>
        <ul class="loot-parts-list">${slotsHtml}</ul>
      </section>`;
    }

    renderGroundPane() {
      const nearby = this.api.getNearbyGround().slice();
      nearby.sort((a, b) => (b.uid === this.targetUid ? 1 : 0) - (a.uid === this.targetUid ? 1 : 0) || ITEMS[b.defId].price - ITEMS[a.defId].price);
      const cards = nearby.length ? nearby.map(g => {
        const def = ITEMS[g.defId], rar = RARITIES[def.rarity];
        const isTarget = g.uid === this.targetUid;
        const sel = this.selected?.uid === g.uid && this.selected?.source === 'ground';
        return `<div class="loot-ground-card${isTarget ? ' is-target' : ''}${sel ? ' is-selected' : ''}" draggable="true" data-item-uid="${g.uid}" data-source="ground"
          style="--rar:${rar.color};--rar-bg:${rar.bg};--rar-b:${rar.border}">
          <div class="loot-ground-icon">${itemSvg(def)}</div>
          <div class="loot-ground-copy">
            <div class="loot-ground-top">
              ${isTarget ? '<em class="target-tag">먹으려는 아이템</em>' : ''}
              <span class="loot-rar-text" style="color:${rar.color}">${rar.label}</span>
              <span class="loot-dim-text">${def.w}×${def.h} · ${def.weight}kg</span>
            </div>
            <strong>${def.name}</strong>
            <small>${def.price} C · ${def.cat}${def.use ? ' · ' + def.use.desc : ''}</small>
          </div>
          <button type="button" class="loot-pick-btn" data-loot-act="quickPick" data-uid="${g.uid}">줍기</button>
        </div>`;
      }).join('') : '<p class="loot-ground-empty">주변 바닥에 떨어진 아이템이 없습니다.</p>';

      return `<section class="loot-ground-pane" data-drop-ground="1">
        <div class="loot-pane-head"><strong>주변 바닥 아이템 (${nearby.length})</strong><span>드래그해서 버리기 가능</span></div>
        <div class="loot-ground-list">${cards}</div>
      </section>`;
    }

    renderOtherTrailerPane() {
      const tr = this.otherTrailer;
      if (!tr) return '';
      const sp = tr.spec, rar = RARITIES[sp.rarity];
      const sub = `<span style="color:${rar.color}">${rar.label} · ${sp.cols}×${sp.rows} (${sp.cols * sp.rows}칸) · 견인 감속 −${Math.round(sp.speedPenalty * 100)}%</span>`;
      const actions = `<div class="trailer-swap-actions">
        <button type="button" class="trailer-swap-btn" data-loot-act="swapTrailer">⇄ 이 카고 트레일러로 교체 장착</button>
        <div class="trailer-bulk-row">
          <button type="button" class="secondary-mini" data-loot-act="pullAllFromOther">← 내 트레일러로 모두 옮기기</button>
          <button type="button" class="secondary-mini" data-loot-act="pushAllToOther">새 트레일러로 모두 옮기기 →</button>
        </div>
      </div>`;
      return `<div class="loot-inv-column">
        ${this.renderGridHtml(tr.grid, 'other', sub)}
        ${actions}
      </div>`;
    }

    render() {
      const inv = this.api.getInventory();
      const bagSt = gridStats(activeBagGrid(inv)), safeSt = gridStats(inv.safe);
      const extCash = this.api.getCashCredits();
      const totalVal = bagSt.value + safeSt.value + extCash;
      const pen = speedPenaltyInfo(inv, this.api.isWeightIgnored?.());
      const curSpec = inv.trailer?.spec;
      const curSub = curSpec
        ? `<span>${curSpec.cols}×${curSpec.rows} · 견인 감속 −${Math.round(curSpec.speedPenalty * 100)}%</span>`
        : '';
      const unhitchBtn = curSpec && this.mode !== 'trailer'
        ? `<button type="button" class="secondary-mini danger-mini" data-loot-act="unhitch">트레일러 분리</button>`
        : '';

      const invPane = `<div class="loot-inv-column">
        ${this.renderGridHtml(activeBagGrid(inv), 'bag', curSub, unhitchBtn)}
        ${this.renderGridHtml(inv.safe, 'safe')}
      </div>`;

      let title = '현재 무기 및 전술 인벤토리', eyebrow = 'TACTICAL LOADOUT & CARGO TRAILER', closeKey = 'F / ESC', bodyHtml = '';
      if (this.mode === 'pickup') {
        title = '적재 공간 부족 · 카고 트레일러 정리 및 전리품 회수';
        eyebrow = 'EXTRACTION LOOT ORGANIZER';
        closeKey = 'E / ESC';
        bodyHtml = `<div class="loot-split pickup-mode">${invPane}${this.renderGroundPane()}</div>`;
      } else if (this.mode === 'trailer') {
        title = '카고 트레일러 화물 이동 및 트레일러 교체';
        eyebrow = 'CARGO TRAILER TRANSFER & SWAP';
        closeKey = 'E / ESC';
        bodyHtml = `<div class="loot-split trailer-mode">${invPane}${this.renderOtherTrailerPane()}</div>`;
      } else {
        bodyHtml = `<div class="loot-split loadout-mode">${this.renderWeaponPane()}${invPane}</div>`;
      }

      const dragText = `총 무게 ${pen.totalKg.toFixed(1)}kg · 속도 −${Math.round(pen.totalDrag * 100)}%`;
      this.el.innerHTML = `<div class="loot-modal-card">
        <header class="loot-modal-header">
          <div>
            <small>${eyebrow}</small>
            <h2>${title}</h2>
          </div>
          <div class="loot-header-totals">
            <span class="wt-chip ${pen.totalDrag >= 0.28 ? 'heavy' : ''}">${dragText}</span>
            <span>총 가치 <b class="gold">${totalVal.toLocaleString()} C</b> (탈출 ×1.4: <b>${Math.round(totalVal * 1.4).toLocaleString()} C</b>)</span>
            <button type="button" class="loot-close-btn" data-loot-act="close">닫기 <kbd>${closeKey}</kbd></button>
          </div>
        </header>
        ${this.renderSelectedBar()}
        ${bodyHtml}
      </div>`;
    }
  }

  // =========================================================================
  // 6. PERSISTENT 200-SLOT BASE STASH UI (10×20 -> 260 -> 320 slots, Tarkov Grid!)
  // =========================================================================
  class StashUI {
    constructor(api) {
      this.api = api;
      this.selectedUid = null;
      this.dragUid = null;
      this.open = false;
      this.el = document.createElement('div');
      this.el.className = 'loot-modal-backdrop stash-backdrop';
      this.el.hidden = true;
      this.el.setAttribute('role', 'dialog');
      this.el.setAttribute('aria-modal', 'true');
      document.body.appendChild(this.el);

      this.el.addEventListener('click', e => this.onClick(e));
      this.el.addEventListener('contextmenu', e => {
        const card = e.target.closest('[data-stash-uid]');
        if (!card) return;
        e.preventDefault();
        this.selectedUid = Number(card.dataset.stashUid);
        this.rotateSelected();
      });
      this.el.addEventListener('dragstart', e => {
        const card = e.target.closest('[data-stash-uid]');
        if (!card) return;
        this.selectedUid = Number(card.dataset.stashUid);
        this.dragUid = this.selectedUid;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(this.dragUid));
      });
      this.el.addEventListener('dragover', e => {
        if (e.target.closest('[data-stash-cell]')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
        }
      });
      this.el.addEventListener('drop', e => {
        const cell = e.target.closest('[data-stash-cell]');
        if (!this.dragUid || !cell) return;
        e.preventDefault();
        this.moveSelectedAt(Number(cell.dataset.col), Number(cell.dataset.row));
        this.dragUid = null;
      });
    }

    show() {
      this.open = true;
      this.selectedUid = null;
      this.el.hidden = false;
      this.render();
    }

    hide() {
      if (!this.open) return;
      this.open = false;
      this.selectedUid = null;
      this.dragUid = null;
      this.el.hidden = true;
      this.api.onClose();
    }

    handleKey(e) {
      if (!this.open) return false;
      if (e.code === 'Escape' || e.code === 'KeyI') {
        e.preventDefault();
        this.hide();
        return true;
      }
      if (e.code === 'KeyR' && this.selectedUid) { e.preventDefault(); this.rotateSelected(); return true; }
      if ((e.code === 'KeyX' || e.code === 'Delete') && this.selectedUid) { e.preventDefault(); this.discardSelected(); return true; }
      return true;
    }

    onClick(e) {
      if (e.target === this.el) { this.hide(); return; }
      const btn = e.target.closest('button');
      if (btn) {
        const act = btn.dataset.stashAct;
        if (act === 'close') { this.hide(); return; }
        if (act === 'sort') { this.sortStash(); return; }
        if (act === 'rotate') { this.rotateSelected(); return; }
        if (act === 'sell') { this.sellSelected(); return; }
        if (act === 'discard') { this.discardSelected(); return; }
        if (act === 'upgrade') { this.upgradeStash(); return; }
      }
      const card = e.target.closest('[data-stash-uid]');
      if (card) {
        this.selectedUid = Number(card.dataset.stashUid);
        this.render();
        return;
      }
      const cell = e.target.closest('[data-stash-cell]');
      if (cell && this.selectedUid) {
        this.moveSelectedAt(Number(cell.dataset.col), Number(cell.dataset.row));
      }
    }

    mutateStash(fn) {
      const next = cloneStash(this.api.getStash());
      const res = fn(next);
      if (res !== false) {
        this.api.commitStash(next, res?.creditsDelta || 0, res?.notice || '');
        this.render();
      }
    }

    moveSelectedAt(col, row) {
      this.mutateStash(stash => {
        const entry = stash.items.find(i => i.uid === this.selectedUid);
        if (!entry) return false;
        const def = ITEMS[entry.defId];
        let rot = !!entry.rotated, w = rot ? def.h : def.w, h = rot ? def.w : def.h;
        if (!canPlace(stash, col, row, w, h, entry.uid)) {
          if (def.w !== def.h && canPlace(stash, col, row, h, w, entry.uid)) { rot = !rot; }
          else { this.api.toast('해당 칸에 공간이 부족합니다.'); return false; }
        }
        entry.x = col; entry.y = row; entry.rotated = rot;
        return {};
      });
    }

    rotateSelected() {
      this.mutateStash(stash => {
        const entry = stash.items.find(i => i.uid === this.selectedUid);
        if (!entry) return false;
        const def = ITEMS[entry.defId];
        if (def.w === def.h) return false;
        const nextRot = !entry.rotated;
        const w = nextRot ? def.h : def.w, h = nextRot ? def.w : def.h;
        if (canPlace(stash, entry.x, entry.y, w, h, entry.uid)) {
          entry.rotated = nextRot;
          return {};
        }
        const fit = findFirstFit(stash, entry.defId, nextRot, entry.uid);
        if (fit && fit.rotated === nextRot) {
          entry.x = fit.x; entry.y = fit.y; entry.rotated = nextRot;
          return {};
        }
        this.api.toast('회전할 공간이 부족합니다.');
        return false;
      });
    }

    sortStash() {
      this.mutateStash(stash => {
        if (!sortGrid(stash)) { this.api.toast('정렬 공간이 부족합니다.'); return false; }
        return { notice: '창고 아이템을 희귀도·크기 순으로 자동 정리했습니다.' };
      });
    }

    sellSelected() {
      this.mutateStash(stash => {
        const entry = removeItem(stash, this.selectedUid);
        if (!entry) return false;
        const def = ITEMS[entry.defId];
        this.selectedUid = null;
        return { creditsDelta: def.price, notice: `${def.name} 판매 (+${def.price.toLocaleString()} C)` };
      });
    }

    discardSelected() {
      this.mutateStash(stash => {
        const entry = removeItem(stash, this.selectedUid);
        if (!entry) return false;
        const def = ITEMS[entry.defId];
        this.selectedUid = null;
        return { notice: `${def.name} 폐기 완료` };
      });
    }

    upgradeStash() {
      const cur = this.api.getStash();
      const nextSpec = STASH_LEVELS[cur.level];
      if (!nextSpec) return;
      const credits = this.api.getCredits();
      const counts = countsInGrid(cur);
      const hasMats = Object.entries(nextSpec.materials).every(([id, need]) => (counts[id] || 0) >= need);
      if (credits < nextSpec.cost || !hasMats) {
        this.api.toast('창고 확장에 필요한 크레딧 또는 재료가 부족합니다.');
        return;
      }
      this.mutateStash(stash => {
        for (const [id, need] of Object.entries(nextSpec.materials)) removeByDefId(stash, id, need);
        stash.level = nextSpec.level;
        stash.cols = nextSpec.cols;
        stash.rows = nextSpec.rows;
        stash.name = `${nextSpec.name} (Lv.${nextSpec.level})`;
        this.selectedUid = null;
        return { creditsDelta: -nextSpec.cost, notice: `창고 확장 완료 · Lv.${nextSpec.level} (${nextSpec.cols}×${nextSpec.rows} = ${nextSpec.cols * nextSpec.rows}칸)!` };
      });
    }

    render() {
      const stash = this.api.getStash();
      const st = gridStats(stash);
      const credits = this.api.getCredits();
      const counts = countsInGrid(stash);
      const nextSpec = STASH_LEVELS[stash.level] || null;
      const cellPx = 44;

      const cells = [];
      for (let r = 0; r < stash.rows; r++) {
        for (let c = 0; c < stash.cols; c++) {
          cells.push(`<div class="loot-cell" data-stash-cell="1" data-col="${c}" data-row="${r}"></div>`);
        }
      }
      const itemsHtml = stash.items.map(it => {
        const def = ITEMS[it.defId], rar = RARITIES[def.rarity];
        const { w, h } = dims(it);
        const sel = this.selectedUid === it.uid;
        return `<div class="loot-placed${sel ? ' is-selected' : ''}" draggable="true" data-stash-uid="${it.uid}"
          style="left:${it.x * cellPx + 2}px;top:${it.y * cellPx + 2}px;width:${w * cellPx - 4}px;height:${h * cellPx - 4}px;--rar:${rar.color};--rar-bg:${rar.bg};--rar-b:${rar.border}"
          title="${def.name} (${w}×${h} · ${def.weight}kg · ${rar.label} · ${def.price} C)">
          <span class="loot-size-badge">${w}×${h}</span>
          <span class="loot-wt-badge">${def.weight}kg</span>
          ${itemSvg(def)}
          <span class="loot-placed-name">${def.short}</span>
          <span class="loot-placed-price">${def.price}C</span>
        </div>`;
      }).join('');

      const selEntry = stash.items.find(i => i.uid === this.selectedUid) || null;
      const selDef = selEntry ? ITEMS[selEntry.defId] : null;
      const selRar = selDef ? RARITIES[selDef.rarity] : null;
      const selDims = selEntry ? dims(selEntry) : null;
      const inspectorHtml = selDef ? `<section class="stash-inspector" style="--rar:${selRar.color}">
        <div class="stash-insp-top">
          <div class="stash-insp-icon" style="background:${selRar.bg};border-color:${selRar.border}">${itemSvg(selDef)}</div>
          <div>
            <span class="loot-rar-pill" style="background:${selRar.bg};border-color:${selRar.border};color:${selRar.color}">${selRar.label} · ${selDef.cat}</span>
            <h3>${selDef.name}</h3>
            <p>${selDims.w}×${selDims.h}칸 (비중첩) · ${selDef.weight}kg · <b>${selDef.price.toLocaleString()} C</b></p>
          </div>
        </div>
        ${selDef.use ? `<p class="stash-insp-desc">전투 효과: ${selDef.use.desc}</p>` : '<p class="stash-insp-desc">기지 업그레이드, 차량 교체, 의뢰 납품 및 판매에 사용할 수 있는 회수 물품입니다.</p>'}
        <div class="stash-insp-actions">
          ${selDef.w !== selDef.h ? `<button type="button" data-stash-act="rotate">회전 <kbd>R</kbd></button>` : ''}
          <button type="button" class="primary" data-stash-act="sell">판매 (+${selDef.price.toLocaleString()} C)</button>
          <button type="button" class="danger" data-stash-act="discard">폐기 <kbd>X</kbd></button>
        </div>
      </section>` : `<section class="stash-inspector is-empty">
        <p>좌측 ${st.total}칸 창고에서 아이템을 클릭해 상세 정보를 확인하거나 드래그하여 정리하세요.</p>
        <small>모든 아이템은 칸 크기가 다르며, 동일한 아이템도 중첩되지 않습니다 · 우클릭/<kbd>R</kbd> 회전</small>
      </section>`;

      // Upgrade Materials Readiness Panel (Chassis + Stash Expansion!)
      const nextUpgOk = nextSpec && credits >= nextSpec.cost && Object.entries(nextSpec.materials).every(([id, need]) => (counts[id] || 0) >= need);
      const stashUpgHtml = nextSpec ? `<section class="stash-upgrade-card">
        <div class="stash-upg-head"><strong>창고 확장 · Lv.${nextSpec.level} (${nextSpec.cols}×${nextSpec.rows} = ${nextSpec.cols * nextSpec.rows}칸)</strong><span>${nextSpec.cost.toLocaleString()} C</span></div>
        <ul class="stash-mat-list">${Object.entries(nextSpec.materials).map(([id, need]) => {
          const own = counts[id] || 0, def = ITEMS[id];
          return `<li class="${own >= need ? 'ok' : ''}"><span>${def.name}</span><b>${own} / ${need}</b></li>`;
        }).join('')}</ul>
        <button type="button" class="trailer-swap-btn" data-stash-act="upgrade" ${nextUpgOk ? '' : 'disabled'}>창고 확장 적용 (+${nextSpec.cols * nextSpec.rows - st.total}칸)</button>
      </section>` : `<section class="stash-upgrade-card"><div class="stash-upg-head"><strong>창고 최대 확장 완료</strong><span>${st.total}칸</span></div></section>`;

      const extraReqs = this.api.getUpgradeHighlights?.() || [];
      const matTrackHtml = extraReqs.length ? `<section class="stash-upgrade-card">
        <div class="stash-upg-head"><strong>차량 교체 / 기지 업그레이드 재료 현황</strong><span>보유량</span></div>
        <ul class="stash-mat-list">${extraReqs.map(({ id, label, need }) => {
          const own = counts[id] || 0, def = ITEMS[id];
          return `<li class="${own >= need ? 'ok' : ''}"><span>${def?.name || id}${label ? ` <small>(${label})</small>` : ''}</span><b>${own} / ${need}</b></li>`;
        }).join('')}</ul>
      </section>` : '';

      this.el.innerHTML = `<div class="loot-modal-card stash-modal-card">
        <header class="loot-modal-header">
          <div>
            <small>RUSTBELT BASE STASH · NON-STACKING GRID</small>
            <h2>기지 전술 창고 · ${stash.name} (${stash.cols}×${stash.rows} = ${st.total}칸)</h2>
          </div>
          <div class="loot-header-totals">
            <span class="wt-chip">사용 ${st.used} / ${st.total}칸 · ${st.count}개</span>
            <span>총 가치 <b class="gold">${st.value.toLocaleString()} C</b> · 보유 <b class="gold">${credits.toLocaleString()} C</b></span>
            <button type="button" class="secondary-mini" data-stash-act="sort">자동 정리</button>
            <button type="button" class="loot-close-btn" data-stash-act="close">닫기 <kbd>I / ESC</kbd></button>
          </div>
        </header>
        <div class="stash-body">
          <div class="stash-grid-scroll">
            <div class="loot-grid-board stash-grid-board" style="width:${stash.cols * cellPx}px;height:${stash.rows * cellPx}px;grid-template-columns:repeat(${stash.cols},${cellPx}px);grid-template-rows:repeat(${stash.rows},${cellPx}px)">
              ${cells.join('')}
              ${itemsHtml}
            </div>
          </div>
          <aside class="stash-sidebar">
            ${inspectorHtml}
            ${stashUpgHtml}
            ${matTrackHtml}
          </aside>
        </div>
      </div>`;
    }
  }

  globalThis.IronLoot = {
    RARITIES, TRAILER_TYPES, TRAILER_ORDER, STASH_LEVELS, ITEMS, ITEM_LIST, SPAWN_TABLES,
    rollLandmarkLoot, createTrailerObject, createInventory, activeBagGrid, createGrid,
    createStash, cleanStash, cloneStash, countInGrid, countsInGrid, removeByDefId, sortGrid,
    dims, canPlace, findFirstFit, autoPlace, removeItem, gridStats, tryAutoLoot,
    speedPenaltyInfo, quickConsumables, itemSvg, LootUI, StashUI
  };
})();
