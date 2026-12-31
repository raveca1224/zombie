/* Tarkov-inspired Extraction Loot with Polyomino/Tetris Shapes, Everyday World Containers,
 * 10x Rarer Epic/Legendary Economy, Realistic Vehicle Payload Weights, Articulated Cargo Trailers,
 * Consumable-Only Quick Belt (4 -> 9 slots, 1-slot per consumable), & Split-Pane Grid UI.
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

  // Global 10x reduction for Epic & Legendary drop weights!
  const RARITY_DROP_SCALE = {
    common: 1.0,
    uncommon: 1.0,
    rare: 1.0,
    epic: 0.1,
    legendary: 0.1
  };

  // =========================================================================
  // 1. CARGO TRAILER TYPES (Micro 3x3 Free Fallback + 5 World Cargo Trailers!)
  // =========================================================================
  const GARAGE_TRAILER_SLOTS = 3;
  const TRAILER_TYPES = {
    micro: {
      id: 'micro', name: '초소형 기본 트레일러', short: '초소형 트레일러',
      cols: 3, rows: 3, rarity: 'common', speedPenalty: 0.01, scrapValue: 60,
      len: 30, wid: 20, height: 12, axles: 1, drawLen: 38,
      body: '#5c6674', side: '#3d4550', top: '#7a8797', trim: '#9fb0c4',
      lootCount: [0, 0], lootTable: null
    },
    utility: {
      id: 'utility', name: '경량 유틸리티 트레일러', short: '경량 트레일러',
      cols: 8, rows: 4, rarity: 'common', speedPenalty: 0.02, scrapValue: 220,
      len: 44, wid: 26, height: 15, axles: 1, drawLen: 46,
      body: '#6e6a62', side: '#4c4943', top: '#857f74', trim: '#d9b45b',
      lootCount: [2, 4], lootTable: 'trailer_light'
    },
    covered: {
      id: 'covered', name: '천막 화물 트레일러', short: '천막 트레일러',
      cols: 8, rows: 5, rarity: 'uncommon', speedPenalty: 0.04, scrapValue: 450,
      len: 56, wid: 30, height: 28, axles: 1, drawLen: 52,
      body: '#5d6b56', side: '#404c3b', top: '#78886e', trim: '#d4be86',
      lootCount: [3, 5], lootTable: 'trailer_med'
    },
    van: {
      id: 'van', name: '택배 밴형 트레일러', short: '밴 트레일러',
      cols: 8, rows: 6, rarity: 'rare', speedPenalty: 0.06, scrapValue: 850,
      len: 68, wid: 34, height: 34, axles: 2, drawLen: 58,
      body: '#8b949e', side: '#56606b', top: '#a7b0ba', trim: '#5cb2ff',
      lootCount: [4, 6], lootTable: 'trailer_van'
    },
    military: {
      id: 'military', name: '군용 장갑 카고 트레일러', short: '군용 트레일러',
      cols: 10, rows: 6, rarity: 'epic', speedPenalty: 0.09, scrapValue: 1600,
      len: 78, wid: 38, height: 36, axles: 2, drawLen: 64,
      body: '#4d5d5c', side: '#313d3d', top: '#657876', trim: '#c88aff',
      lootCount: [4, 6], lootTable: 'trailer_mil'
    },
    heavy_rig: {
      id: 'heavy_rig', name: '초대형 중장갑 컨보이 트레일러', short: '중장갑 컨보이',
      cols: 10, rows: 7, rarity: 'legendary', speedPenalty: 0.13, scrapValue: 3200,
      len: 92, wid: 42, height: 40, axles: 3, drawLen: 72,
      body: '#484d59', side: '#2b2f38', top: '#636978', trim: '#ffc64a',
      lootCount: [5, 7], lootTable: 'trailer_heavy'
    }
  };
  const TRAILER_ORDER = ['utility', 'covered', 'van', 'military', 'heavy_rig'];

  // Persistent Base Stash Levels (Starts at 10×20 = 200 slots, upgradeable!)
  const STASH_LEVELS = [
    { level: 1, name: '기본 전술 창고', cols: 10, rows: 20, cost: 0, materials: {} },
    { level: 2, name: '확장 군수 창고', cols: 10, rows: 26, cost: 1500, materials: { toolbox: 1, plate_u: 2, duct_tape: 2 } },
    { level: 3, name: '최상급 요새 금고', cols: 10, rows: 32, cost: 4000, materials: { plate_r: 2, tac_core: 1, toolbox: 2 } }
  ];

  // Consumable-Only Quick Belt Upgrade Ladder (4 slots -> up to 9 slots!)
  const BELT_LEVELS = [
    { level: 0, slots: 4, name: '기본 소모품 퀵 벨트', cost: 0,    materials: {} },
    { level: 1, slots: 5, name: '확장 전술 벨트 I',   cost: 450,  materials: { duct_tape: 2, scrap_bolts: 1 } },
    { level: 2, slots: 6, name: '확장 전술 벨트 II',  cost: 950,  materials: { duct_tape: 2, plate_u: 1, wrench_l: 1 } },
    { level: 3, slots: 7, name: '군용 파우치 벨트 I', cost: 1650, materials: { toolbox: 1, plate_r: 1, copper_coil: 1 } },
    { level: 4, slots: 8, name: '군용 파우치 벨트 II',cost: 2600, materials: { toolbox: 1, armor_plate: 1, welder: 1 } },
    { level: 5, slots: 9, name: '최대 확장 풀 벨트',  cost: 4000, materials: { tac_core: 1, toolbox: 2, plate_r: 2 } }
  ];

  // =========================================================================
  // 2. EVERYDAY WORLD LOOT CONTAINERS (Different Grid Sizes & District Pools!)
  // =========================================================================
  const CONTAINER_TYPES = {
    trash_can: {
      id: 'trash_can', name: '거리 쓰레기통', short: '쓰레기통',
      cols: 3, rows: 3, count: [1, 3], lootTable: 'cont_trash',
      color: '#6e7c85', accent: '#9fb0ba', w: 18, d: 18, h: 24, shape: 'bin'
    },
    post_box: {
      id: 'post_box', name: '우체국 택배함', short: '우체국 상자',
      cols: 4, rows: 3, count: [2, 3], lootTable: 'cont_post',
      color: '#b83b3b', accent: '#f2c86b', w: 22, d: 20, h: 32, shape: 'post'
    },
    toolbox_crate: {
      id: 'toolbox_crate', name: '현장 공구상자', short: '공구상자',
      cols: 5, rows: 3, count: [2, 4], lootTable: 'cont_tools',
      color: '#a8342e', accent: '#f0b85c', w: 28, d: 20, h: 20, shape: 'toolbox'
    },
    fridge_unit: {
      id: 'fridge_unit', name: '상가 식자재 보관함', short: '식자재함',
      cols: 4, rows: 4, count: [2, 4], lootTable: 'cont_food',
      color: '#c4cfd6', accent: '#6dd1b0', w: 26, d: 24, h: 36, shape: 'fridge'
    },
    dumpster: {
      id: 'dumpster', name: '대형 쓰레기통', short: '대형 쓰레기통',
      cols: 6, rows: 4, count: [2, 5], lootTable: 'cont_dumpster',
      color: '#325c42', accent: '#85bf96', w: 48, d: 30, h: 30, shape: 'dumpster'
    },
    appliance_crate: {
      id: 'appliance_crate', name: '가전제품 배송 팔레트', short: '가전 팔레트',
      cols: 6, rows: 5, count: [1, 3], lootTable: 'cont_appliance',
      color: '#8f6b46', accent: '#62b8e8', w: 46, d: 42, h: 32, shape: 'pallet'
    },
    cargo_truck: {
      id: 'cargo_truck', name: '버려진 화물 트럭 짐칸', short: '화물 트럭',
      cols: 8, rows: 5, count: [3, 5], lootTable: 'cont_truck',
      color: '#5a6875', accent: '#f2c464', w: 86, d: 40, h: 42, shape: 'truck'
    },
    med_cabinet: {
      id: 'med_cabinet', name: '응급 의료 보관함', short: '의료 보관함',
      cols: 4, rows: 3, count: [2, 4], lootTable: 'pharmacy',
      color: '#d4e2ea', accent: '#ff647c', w: 26, d: 20, h: 32, shape: 'cabinet'
    },
    police_locker: {
      id: 'police_locker', name: '경찰 전술 장비함', short: '전술 장비함',
      cols: 6, rows: 4, count: [2, 4], lootTable: 'police',
      color: '#2e4159', accent: '#5cb2ff', w: 40, d: 24, h: 34, shape: 'locker'
    },
    vault_safe: {
      id: 'vault_safe', name: '보안 금고 보관함', short: '금고 상자',
      cols: 5, rows: 4, count: [2, 4], lootTable: 'bank',
      color: '#3a414d', accent: '#ffd45c', w: 34, d: 30, h: 34, shape: 'safe'
    },
    depot_crate: {
      id: 'depot_crate', name: '군수 보급 컨테이너', short: '군수 상자',
      cols: 7, rows: 5, count: [3, 5], lootTable: 'depot',
      color: '#464d3e', accent: '#c88aff', w: 54, d: 34, h: 34, shape: 'crate'
    },
    dept_pallet: {
      id: 'dept_pallet', name: '백화점 대형 진열 컨테이너', short: '백화점 진열함',
      cols: 7, rows: 5, count: [2, 4], lootTable: 'department',
      color: '#4a3d59', accent: '#ff78da', w: 54, d: 38, h: 34, shape: 'pallet'
    },
    raider_wreck: {
      id: 'raider_wreck', name: '파괴된 레이더 잔해', short: '레이더 잔해',
      cols: 8, rows: 6, count: [3, 6], lootTable: 'raider_tier2',
      color: '#4f2424', accent: '#ffb84d', w: 50, d: 34, h: 24, shape: 'wreck'
    },
    // --- Coastline-Border Containers (Seafood, Fishing, Cafe, Harbor, Shipwreck, Village!) ---
    fish_icebox: {
      id: 'fish_icebox', name: '수산시장 활어 아이스박스', short: '수산 아이스박스',
      cols: 4, rows: 3, count: [2, 4], lootTable: 'cont_fish_icebox',
      color: '#e0ecf5', accent: '#45c7ff', w: 30, d: 22, h: 22, shape: 'fridge'
    },
    fishing_shed: {
      id: 'fishing_shed', name: '포구 어구·그물 보관함', short: '어구 보관함',
      cols: 5, rows: 4, count: [2, 4], lootTable: 'cont_fishing_shed',
      color: '#4d6f80', accent: '#7ce8d4', w: 38, d: 24, h: 28, shape: 'crate'
    },
    cafe_display: {
      id: 'cafe_display', name: '감성카페 로스터리 진열함', short: '카페 진열함',
      cols: 4, rows: 4, count: [2, 4], lootTable: 'cont_cafe',
      color: '#8f6b52', accent: '#ffd699', w: 34, d: 24, h: 32, shape: 'cabinet'
    },
    ship_container: {
      id: 'ship_container', name: '항구 해상 화물 컨테이너', short: '해상 컨테이너',
      cols: 7, rows: 5, count: [3, 5], lootTable: 'cont_ship_container',
      color: '#2d587a', accent: '#ffbe55', w: 66, d: 34, h: 36, shape: 'truck'
    },
    wreck_locker: {
      id: 'wreck_locker', name: '좌초선 선장실 기밀 금고', short: '좌초선 금고',
      cols: 6, rows: 4, count: [3, 5], lootTable: 'cont_wreck_locker',
      color: '#5c3b2e', accent: '#ffd45c', w: 42, d: 28, h: 32, shape: 'safe'
    },
    village_crate: {
      id: 'village_crate', name: '시골 상가 목재 반입상자', short: '시골 상자',
      cols: 4, rows: 3, count: [2, 4], lootTable: 'cont_village',
      color: '#7a6248', accent: '#d8be8a', w: 30, d: 22, h: 24, shape: 'pallet'
    },
    sea_boss_hoard: {
      id: 'sea_boss_hoard', name: '심해 군체 상어 전리품 금고', short: '군체 상어 전리품',
      cols: 8, rows: 5, count: [5, 7], lootTable: 'coast_shipwreck',
      color: '#3a1a24', accent: '#ffa2b0', w: 54, d: 36, h: 32, shape: 'safe'
    },
    rock_stage_hoard: {
      id: 'rock_stage_hoard', name: '부산 록페스티벌 VIP 장비함', short: '록페 VIP함',
      cols: 7, rows: 5, count: [5, 6], lootTable: 'coast_shipwreck',
      color: '#2d1842', accent: '#d46bff', w: 52, d: 34, h: 30, shape: 'safe', rarity: 'legendary'
    },
    weapon_crate: {
      id: 'weapon_crate', name: '군용 무기 상자', short: '무기 상자',
      cols: 0, rows: 0, count: [0, 0], lootTable: null, isWeaponCrate: true,
      color: '#dce4ef', accent: '#ffd45c', w: 46, d: 24, h: 22, shape: 'weapon_crate'
    },
    broken_car: {
      id: 'broken_car', name: '고장난 승용차', short: '고장난 승용차',
      cols: 4, rows: 3, count: [2, 3], lootTable: 'cont_car',
      color: '#cfd8e3', accent: '#8fc4e8', w: 62, d: 30, h: 24, shape: 'car'
    },
    broken_suv: {
      id: 'broken_suv', name: '버려진 SUV 차량', short: '버려진 SUV',
      cols: 5, rows: 4, count: [2, 4], lootTable: 'cont_car',
      color: '#c5d0dc', accent: '#98d6b8', w: 70, d: 34, h: 30, shape: 'suv'
    },
    broken_truck: {
      id: 'broken_truck', name: '고장난 픽업트럭', short: '고장난 트럭',
      cols: 6, rows: 4, count: [3, 4], lootTable: 'cont_truck',
      color: '#b8c4d1', accent: '#f0be64', w: 76, d: 34, h: 28, shape: 'pickup'
    },
    abandoned_trailer: {
      id: 'abandoned_trailer', name: '방치된 대형 트레일러', short: '방치 트레일러',
      cols: 8, rows: 5, count: [3, 6], lootTable: 'cont_truck',
      color: '#d4dce6', accent: '#ffd26b', w: 94, d: 38, h: 42, shape: 'semi_trailer'
    }
  };
  const CONTAINER_ORDER = ['weapon_crate', 'broken_car', 'broken_suv', 'broken_truck', 'abandoned_trailer', 'trash_can', 'post_box', 'toolbox_crate', 'fridge_unit', 'dumpster', 'appliance_crate', 'cargo_truck', 'med_cabinet', 'police_locker', 'vault_safe', 'depot_crate', 'dept_pallet', 'fish_icebox', 'fishing_shed', 'cafe_display', 'ship_container', 'wreck_locker', 'village_crate'];

  const DISTRICT_CONTAINERS = {
    residential: [['trash_can', 16], ['post_box', 16], ['broken_car', 18], ['broken_suv', 12], ['fridge_unit', 12], ['dumpster', 10], ['appliance_crate', 8], ['broken_truck', 4], ['cargo_truck', 4]],
    villa:       [['trash_can', 16], ['post_box', 16], ['broken_car', 16], ['broken_suv', 10], ['fridge_unit', 14], ['toolbox_crate', 12], ['appliance_crate', 8], ['dumpster', 8]],
    alley:       [['dumpster', 22], ['trash_can', 20], ['broken_car', 14], ['fridge_unit', 16], ['toolbox_crate', 14], ['broken_truck', 6], ['post_box', 8]],
    commercial:  [['post_box', 16], ['broken_car', 14], ['broken_suv', 12], ['appliance_crate', 16], ['trash_can', 12], ['fridge_unit', 10], ['broken_truck', 8], ['abandoned_trailer', 6], ['cargo_truck', 6]],
    industrial:  [['toolbox_crate', 20], ['abandoned_trailer', 18], ['broken_truck', 16], ['cargo_truck', 14], ['dumpster', 14], ['appliance_crate', 10], ['depot_crate', 8]],
    park:        [['trash_can', 30], ['post_box', 22], ['broken_car', 16], ['broken_suv', 10], ['fridge_unit', 12], ['dumpster', 10]],
    crossroads:  [['broken_car', 18], ['broken_suv', 14], ['broken_truck', 14], ['abandoned_trailer', 12], ['cargo_truck', 12], ['post_box', 12], ['toolbox_crate', 10], ['trash_can', 8]],
    outskirts:   [['abandoned_trailer', 18], ['broken_truck', 18], ['cargo_truck', 16], ['broken_car', 14], ['broken_suv', 10], ['dumpster', 12], ['toolbox_crate', 12]],
    department:  [['dept_pallet', 34], ['appliance_crate', 28], ['broken_suv', 12], ['broken_car', 10], ['fridge_unit', 10], ['post_box', 6]],
    // Coastal-Border Districts (Rich Seafood, Fishing, Harbor & Rustic Village Loot!)
    coast_beach:     [['fish_icebox', 26], ['fishing_shed', 22], ['broken_suv', 14], ['broken_car', 12], ['wreck_locker', 10], ['trash_can', 10], ['village_crate', 6]],
    coast_rock_stage:[['wreck_locker', 26], ['depot_crate', 20], ['abandoned_trailer', 14], ['broken_truck', 12], ['cafe_display', 16], ['toolbox_crate', 12]],
    coast_cafe:      [['cafe_display', 30], ['broken_car', 16], ['broken_suv', 12], ['fish_icebox', 16], ['fridge_unit', 10], ['post_box', 8], ['village_crate', 8]],
    coast_market:    [['fish_icebox', 32], ['fishing_shed', 20], ['broken_truck', 14], ['abandoned_trailer', 10], ['village_crate', 12], ['fridge_unit', 8], ['dumpster', 4]],
    coast_harbor:    [['ship_container', 24], ['abandoned_trailer', 18], ['broken_truck', 14], ['fishing_shed', 18], ['fish_icebox', 12], ['toolbox_crate', 8], ['cargo_truck', 6]],
    coast_shipwreck: [['wreck_locker', 34], ['ship_container', 24], ['fishing_shed', 18], ['broken_truck', 12], ['fish_icebox', 12]],
    coast_alley:     [['village_crate', 24], ['broken_car', 16], ['fish_icebox', 18], ['fishing_shed', 14], ['trash_can', 14], ['broken_truck', 6], ['dumpster', 8]],
    coast_village:   [['village_crate', 20], ['broken_car', 16], ['broken_truck', 12], ['broken_suv', 8], ['fish_icebox', 16], ['cafe_display', 10], ['post_box', 10], ['toolbox_crate', 8]],
    coast_police:    [['police_locker', 28], ['broken_car', 16], ['broken_suv', 14], ['village_crate', 14], ['toolbox_crate', 14], ['fish_icebox', 8], ['post_box', 6]]
  };

  // =========================================================================
  // 3. COMPACT 1×1 STACKABLE ITEM CATALOG (Oversized Bulky Appliances/Anchors Removed!)
  //    - Every item occupies a clean 1×1 cell and identical items stack (maxStack: 5~10)!
  // =========================================================================
  const SEARCH_DURATIONS = {
    common: 200,
    uncommon: 360,
    rare: 580,
    epic: 880,
    legendary: 1150
  };

  function entryQty(entry) {
    if (!entry) return 0;
    return Math.max(1, Math.floor(entry.qty || 1));
  }

  const RAW_ITEMS = [
    // --- A) CONSUMABLES (All 1×1, Stackable up to 5!) ---
    { id: 'plate_c', name: '임시 용접 철판',     short: '철판(일반)', weight: 2.2, rarity: 'common',    price: 45,  cat: '소모품', maxStack: 5, icon: 'con_plate', use: { repairPlate: true, healPct: 0.25, shield: 0,  desc: '차체 내구도 25% 즉시 수리' } },
    { id: 'plate_u', name: '강화 수리 철판',     short: '철판(고급)', weight: 3.4, rarity: 'uncommon',  price: 95,  cat: '소모품', maxStack: 5, icon: 'con_plate', use: { repairPlate: true, healPct: 0.45, shield: 8,  desc: '차체 내구도 45% 수리 · 방어막 +8' } },
    { id: 'plate_r', name: '합금 장갑 철판',     short: '철판(희귀)', weight: 4.8, rarity: 'rare',      price: 180, cat: '소모품', maxStack: 5, icon: 'con_plate', use: { repairPlate: true, healPct: 0.70, shield: 16, desc: '차체 내구도 70% 수리 · 방어막 +16' } },
    { id: 'plate_e', name: '나노 복합 수리 장갑',short: '철판(영웅)', weight: 5.5, rarity: 'epic',      price: 340, cat: '소모품', maxStack: 5, icon: 'con_plate', use: { repairPlate: true, healPct: 1.00, shield: 28, desc: '차체 100% 완치 · 방어막 +28' } },

    { id: 'flare_extract', name: '탈출용 신호탄', short: '탈출 신호탄', weight: 0.4, rarity: 'legendary', price: 380, cat: '신호탄', maxStack: 5, icon: 'con_flare_ex', use: { extractFlare: 30, desc: '신호탄 발사 · 30초 후 외곽 폭격 + 아군 호송차 도착 (0초에 원 안에 있으면 탈출!)' } },
    { id: 'flare_strike',  name: '공격용 신호탄', short: '공격 신호탄', weight: 0.4, rarity: 'epic',      price: 240, cat: '신호탄', maxStack: 5, icon: 'con_flare_st', use: { strikeFlare: true, desc: '레이더 공중 지원 폭격 즉시 발동!' } },

    { id: 'reroll_u', name: '전술 새로고침 칩',   short: '새로고침+1',   weight: 0.2, rarity: 'uncommon',  price: 110, cat: '소모품', maxStack: 5, icon: 'con_reroll', use: { addRerolls: 1, desc: '레벨업 새로고침 횟수 +1 증가' } },
    { id: 'reroll_r', name: '고급 리롤 모듈',     short: '새로고침+2',   weight: 0.3, rarity: 'rare',      price: 210, cat: '소모품', maxStack: 5, icon: 'con_reroll', use: { addRerolls: 2, desc: '레벨업 새로고침 횟수 +2 증가' } },
    { id: 'reroll_l', name: '양자 리롤 코어',     short: '새로고침+4',   weight: 0.4, rarity: 'legendary', price: 440, cat: '소모품', maxStack: 5, icon: 'con_reroll', use: { addRerolls: 4, addKeystoneRerolls: 1, desc: '레벨업 새로고침 +4 · 키 파츠 새로고침 +1 증가' } },

    { id: 'megaphone_c', name: '휴대용 확성기',    short: '확성기',       weight: 1.0, rarity: 'common',    price: 55,  cat: '소모품', maxStack: 5, icon: 'con_mega', use: { megaphone: 1.7, dur: 60, desc: '60초간 일반 몬스터 스폰량 ×2 증가' } },
    { id: 'megaphone_r', name: '차량 사이렌 확성기',short:'사이렌 확성기',weight: 1.5, rarity: 'rare',      price: 135, cat: '소모품', maxStack: 5, icon: 'con_mega', use: { megaphone: 2.2, dur: 60, desc: '60초간 일반 몬스터 스폰량 ×2 증가' } },
    { id: 'megaphone_l', name: '광역 경보 확성기', short: '광역 확성기',  weight: 2.4, rarity: 'legendary', price: 270, cat: '소모품', maxStack: 5, icon: 'con_mega', use: { megaphone: 2.9, dur: 60, desc: '60초간 일반 몬스터 스폰량 ×3 폭증!' } },

    { id: 'frag_c', name: '고폭 수류탄',       short: '수류탄',       weight: 0.4, rarity: 'common',    price: 50,  cat: '투척', maxStack: 5, icon: 'con_frag', use: { fragBlast: 165, dmgMult: 7.5,  desc: '1회용 대형 폭발 (초대형 피해)' } },
    { id: 'frag_r', name: '파쇄 집속 수류탄',  short: '집속 수류탄',  weight: 0.5, rarity: 'rare',      price: 135, cat: '투척', maxStack: 5, icon: 'con_frag', use: { fragBlast: 220, dmgMult: 12.5, desc: '1회용 집속 대형 폭발 (극대화)' } },
    { id: 'frag_e', name: '열압력 전술 폭탄',  short: '열압력 폭탄',  weight: 1.2, rarity: 'epic',      price: 275, cat: '투척', maxStack: 5, icon: 'con_frag', use: { fragBlast: 285, dmgMult: 19.0, desc: '1회용 초거대 열압력 폭발!' } },

    { id: 'molotov_c', name: '사제 화염병',    short: '화염병',       weight: 0.6, rarity: 'common',    price: 48,  cat: '투척', maxStack: 5, icon: 'con_molo', use: { molotov: 145, dmgMult: 3.4, dur: 6.5, desc: '1회용 대형 화염 장판 (7초 지속 연소)' } },
    { id: 'molotov_r', name: '네이팜 화염병',  short: '네이팜병',     weight: 0.8, rarity: 'rare',      price: 130, cat: '투척', maxStack: 5, icon: 'con_molo', use: { molotov: 195, dmgMult: 5.5, dur: 8.0, desc: '1회용 광역 네이팜 지대 (8초 대폭 연소)' } },
    { id: 'molotov_e', name: '백린 소이탄',    short: '백린탄',       weight: 1.1, rarity: 'epic',      price: 260, cat: '투척', maxStack: 5, icon: 'con_molo', use: { molotov: 245, dmgMult: 8.5, dur: 9.5, desc: '1회용 초대형 백린 불바다 (10초 초토화!)' } },

    { id: 'nitro_u', name: '전술 니트로 캡슐',     short: '니트로',     weight: 0.7, rarity: 'uncommon',  price: 110, cat: '소모품', maxStack: 5, icon: 'con_nitro', use: { ignoreWeightSec: 22, speedSec: 22, boostReset: true, desc: '22초간 무게/트레일러 감속 무시 + 고속 질주' } },
    { id: 'nitro_e', name: '과급 아드레날린 니트로',short:'과급 니트로', weight: 0.9, rarity: 'epic',      price: 255, cat: '소모품', maxStack: 5, icon: 'con_nitro', use: { ignoreWeightSec: 35, speedSec: 35, boostSec: 35, boostReset: true, desc: '35초간 무게 감속 완전 무시 + 부스터 폭주' } },
    { id: 'emp_r',   name: 'EMP 방전 코어',        short: 'EMP 코어',   weight: 1.4, rarity: 'rare',      price: 165, cat: '투척',   maxStack: 5, icon: 'con_emp',   use: { empRadius: 270, empStun: 3.5, dmgMult: 6.0, desc: '반경 270 전원 4초 기절 + 전격 폭파' } },
    { id: 'emp_e',   name: '초고압 EMP 펄스탄',    short: '초고압 EMP', weight: 1.8, rarity: 'epic',      price: 315, cat: '투척',   maxStack: 5, icon: 'con_emp',   use: { empRadius: 365, empStun: 5.0, dmgMult: 10.5, desc: '반경 365 전원 5초 정지 + 초대형 뇌격!' } },

    // --- B) MEDICAL (All 1×1, Stackable!) ---
    { id: 'bandage',    name: '압박 붕대',        short: '붕대',      weight: 0.15, rarity: 'common',    price: 25,  cat: '의료',   maxStack: 10, icon: 'med_band', use: { healPct: 0.15, desc: '체력 15% 즉시 회복' } },
    { id: 'painkiller', name: '진통제',           short: '진통제',    weight: 0.1,  rarity: 'uncommon',  price: 55,  cat: '의료',   maxStack: 8,  icon: 'med_pill', use: { healPct: 0.20, speedSec: 12, desc: '체력 20% 회복 · 12초 이속 증가' } },
    { id: 'ifak',       name: 'IFAK 구급상자',    short: 'IFAK',      weight: 0.6,  rarity: 'uncommon',  price: 115, cat: '의료',   maxStack: 5,  icon: 'med_ifak', use: { healPct: 0.45, desc: '체력 45% 즉시 회복' } },
    { id: 'morphine',   name: '모르핀 주사기',    short: '모르핀',    weight: 0.1,  rarity: 'rare',      price: 150, cat: '의료',   maxStack: 5,  icon: 'med_stim', use: { healPct: 0.28, regenSec: 18, desc: '체력 28% 회복 · 18초 재생' } },
    { id: 'cms_kit',    name: 'CMS 수술 키트',    short: 'CMS 키트',  weight: 1.0,  rarity: 'epic',      price: 265, cat: '의료',   maxStack: 5,  icon: 'med_cms',  use: { healPct: 0.80, desc: '체력 80% 긴급 수술' } },
    { id: 'med_case',   name: '응급 의료 가방',   short: '의료 가방', weight: 2.6,  rarity: 'rare',      price: 245, cat: '의료',   maxStack: 5,  icon: 'med_bag',  use: { healPct: 1.0,  desc: '체력 100% 완전 회복' } },
    { id: 'ledx',       name: 'LEDX 생체 스캐너', short: 'LEDX',      weight: 0.4,  rarity: 'legendary', price: 820, cat: '초희귀', maxStack: 5,  icon: 'val_ledx' },

    // --- C) FOOD & PROVISIONS (All 1×1, Stackable!) ---
    { id: 'snack_bar',   name: '초코 에너지바',    short: '에너지바',  weight: 0.15, rarity: 'common',   price: 24,  cat: '음식', maxStack: 10, icon: 'food_bar',   use: { healPct: 0.08, boostReset: true, desc: '체력 8% 회복 · 부스터 즉시 충전' } },
    { id: 'water',       name: '생수병',           short: '생수',      weight: 0.5,  rarity: 'common',   price: 28,  cat: '음식', maxStack: 10, icon: 'food_water', use: { healPct: 0.12, boostReset: true, desc: '체력 12% · 부스터 즉시 충전' } },
    { id: 'canned',      name: '통조림 스튜',      short: '통조림',    weight: 0.45, rarity: 'common',   price: 38,  cat: '음식', maxStack: 10, icon: 'food_can',   use: { healPct: 0.18, desc: '체력 18% 즉시 회복' } },
    { id: 'ramen',       name: '특제 컵라면',      short: '컵라면',    weight: 0.2,  rarity: 'uncommon', price: 65,  cat: '음식', maxStack: 8,  icon: 'food_ramen', use: { healPct: 0.24, speedSec: 15, desc: '체력 24% · 15초 이속 증가' } },
    { id: 'mre',         name: '군용 전투식량',    short: 'MRE',       weight: 0.8,  rarity: 'rare',     price: 145, cat: '음식', maxStack: 5,  icon: 'food_mre',   use: { maxHp: 5, healPct: 0.35, desc: '최대 체력 +5 · 체력 35% 회복' } },
    { id: 'energy_pack', name: '고열량 보급팩',    short: '보급팩',    weight: 1.2,  rarity: 'epic',     price: 245, cat: '음식', maxStack: 5,  icon: 'food_pack',  use: { maxHp: 8, speedSec: 30, crewSec: 30, desc: '최대 체력 +8 · 30초 이속/승무원 버프' } },
    { id: 'coffee_tin',  name: '원두 커피 캔',     short: '커피캔',    weight: 0.6,  rarity: 'uncommon', price: 98,  cat: '음식', maxStack: 10, icon: 'food_coffee' },
    { id: 'wine_bottle', name: '빈티지 와인병',    short: '와인',      weight: 1.2,  rarity: 'rare',     price: 230, cat: '음식', maxStack: 5,  icon: 'food_wine' },
    { id: 'spice_rack',  name: '식당 향신료 랙',   short: '향신료 랙', weight: 1.2,  rarity: 'common',   price: 66,  cat: '음식', maxStack: 10, icon: 'food_spice' },
    { id: 'frying_pan',  name: '주철 프라이팬',    short: '프라이팬',  weight: 2.4,  rarity: 'common',   price: 58,  cat: '음식', maxStack: 5,  icon: 'food_pan' },
    { id: 'cooking_oil', name: '업소용 식용유 통', short: '식용유통',  weight: 3.5,  rarity: 'common',   price: 82,  cat: '음식', maxStack: 5,  icon: 'food_oil' },
    { id: 'soda_crate',  name: '음료수 묶음 팩',   short: '음료 팩',   weight: 2.5,  rarity: 'common',   price: 76,  cat: '음식', maxStack: 5,  icon: 'food_soda' },

    // --- D) COMPACT SMALL ELECTRONICS (Oversized fridge/washer/ac/generator/tv/vacuum/fan removed!) ---
    { id: 'microwave',   name: '소형 전자레인지',    short: '전자레인지', weight: 6.5, rarity: 'common',   price: 120, cat: '가전', maxStack: 5, icon: 'app_micro' },
    { id: 'rice_cooker', name: '미니 압력밥솥',      short: '압력밥솥',   weight: 4.5, rarity: 'common',   price: 108, cat: '가전', maxStack: 5, icon: 'app_cooker' },

    // --- E) TOOLS (All 1×1, Stackable!) ---
    { id: 'duct_tape',   name: '공업용 덕테이프',   short: '덕테이프',   weight: 0.4,  rarity: 'common',   price: 28,  cat: '공구', maxStack: 10, icon: 'ind_tape' },
    { id: 'spark_plug',  name: '고압 점화 플러그',  short: '플러그',     weight: 0.3,  rarity: 'uncommon', price: 72,  cat: '공구', maxStack: 10, icon: 'ind_plug' },
    { id: 'screwdriver', name: '정밀 드라이버 세트',short: '드라이버',   weight: 0.6,  rarity: 'common',   price: 42,  cat: '공구', maxStack: 10, icon: 'tool_driver' },
    { id: 'drill',       name: '충전 해머드릴',     short: '해머드릴',   weight: 2.2,  rarity: 'uncommon', price: 138, cat: '공구', maxStack: 5,  icon: 'tool_drill' },
    { id: 'hand_saw',    name: '목공용 톱',         short: '목공 톱',    weight: 1.2,  rarity: 'common',   price: 54,  cat: '공구', maxStack: 5,  icon: 'tool_saw' },
    { id: 'wrench_l',    name: '파이프 렌치',       short: '파이프렌치', weight: 2.4,  rarity: 'common',   price: 68,  cat: '공구', maxStack: 5,  icon: 'tool_wrench' },
    { id: 'crowbar',     name: '강철 쇠지렛대',     short: '쇠지렛대',   weight: 2.8,  rarity: 'common',   price: 62,  cat: '공구', maxStack: 5,  icon: 'tool_crowbar' },
    { id: 'bolt_cutter', name: '볼트 절단기',       short: '절단기',     weight: 3.0,  rarity: 'uncommon', price: 115, cat: '공구', maxStack: 5,  icon: 'tool_cutter' },
    { id: 'sledgehammer',name: '중형 해머',         short: '해머',       weight: 4.5,  rarity: 'uncommon', price: 125, cat: '공구', maxStack: 5,  icon: 'tool_hammer' },
    { id: 'car_battery', name: '차량용 배터리',     short: '배터리',     weight: 8.5,  rarity: 'rare',     price: 210, cat: '공구', maxStack: 5,  icon: 'ind_bat' },
    { id: 'fuel_can',    name: '휴대용 연료통',     short: '연료통',     weight: 6.5,  rarity: 'rare',     price: 215, cat: '공구', maxStack: 5,  icon: 'ind_fuel', use: { boostSec: 35, boostReset: true, desc: '부스터 즉시 충전 · 35초 쿨타임 −45%' } },
    { id: 'toolbox',     name: '정밀 공구함',       short: '공구함',     weight: 5.5,  rarity: 'rare',     price: 285, cat: '공구', maxStack: 5,  icon: 'ind_tool' },
    { id: 'welder',      name: '휴대용 아크 용접기',short: '아크 용접기',weight: 7.5,  rarity: 'rare',     price: 295, cat: '공구', maxStack: 5,  icon: 'tool_welder' },

    // --- F) COMPACT METAL HARDWARE & SALVAGE PARTS (Giant engine/rebar/bracket/gear_shaft/valve removed!) ---
    { id: 'scrap_bolts',    name: '볼트·너트 철통',     short: '볼트통',    weight: 1.5,  rarity: 'common',   price: 34,  cat: '금속', maxStack: 10, icon: 'met_bolts' },
    { id: 'steel_pipe',     name: '강철 엘보 배관',     short: '강철 배관', weight: 3.5,  rarity: 'common',   price: 82,  cat: '금속', maxStack: 10, icon: 'met_pipe' },
    { id: 'copper_coil',    name: '고순도 구리 코일',   short: '구리 코일', weight: 4.0,  rarity: 'uncommon', price: 190, cat: '금속', maxStack: 10, icon: 'met_copper' },
    { id: 'steel_sheet',    name: '절단 철판 조각',     short: '철판조각',  weight: 1.8,  rarity: 'common',   price: 52,  cat: '부품', maxStack: 10, icon: 'comp_sheet' },
    { id: 'wire_spool',     name: '절연 구리 전선',     short: '구리전선',  weight: 0.5,  rarity: 'common',   price: 48,  cat: '부품', maxStack: 10, icon: 'comp_wire' },
    { id: 'alum_pipe',      name: '냉매 알루미늄 배관', short: '냉매배관',  weight: 1.2,  rarity: 'common',   price: 62,  cat: '부품', maxStack: 10, icon: 'comp_alum' },
    { id: 'pcb_board',      name: '회로 기판 (PCB)',    short: '회로기판',  weight: 0.25, rarity: 'uncommon', price: 95,  cat: '부품', maxStack: 10, icon: 'comp_pcb' },
    { id: 'alloy_gear',     name: '강화 합금 기어',     short: '합금기어',  weight: 1.1,  rarity: 'uncommon', price: 88,  cat: '부품', maxStack: 10, icon: 'comp_gear' },
    { id: 'motor_core',     name: '구리 모터 코어',     short: '모터코어',  weight: 2.4,  rarity: 'uncommon', price: 145, cat: '부품', maxStack: 10, icon: 'comp_motor' },
    { id: 'capacitor_pack', name: '고압 커패시터 모듈', short: '커패시터',  weight: 0.4,  rarity: 'rare',     price: 135, cat: '부품', maxStack: 10, icon: 'comp_cap' },

    // --- G) MILITARY, TACTICAL, ELECTRONICS & VALUABLES (All 1×1, Stackable!) ---
    { id: 'ammo_box',    name: '경찰 탄약통',        short: '탄약통',     weight: 3.5,  rarity: 'uncommon',  price: 140, cat: '군수',   maxStack: 10, icon: 'tac_ammo' },
    { id: 'radio',       name: '전술 무전기',        short: '무전기',     weight: 0.8,  rarity: 'uncommon',  price: 120, cat: '전술',   maxStack: 10, icon: 'tac_radio' },
    { id: 'armor_plate', name: '세라믹 방탄판',      short: '방탄판',     weight: 3.2,  rarity: 'rare',      price: 225, cat: '군수',   maxStack: 5,  icon: 'tac_plate', use: { shield: 28, desc: '임시 방어막 +28 즉시 전개' } },
    { id: 'nvg',         name: '군용 야간투시경',    short: '야간투시경', weight: 0.8,  rarity: 'epic',      price: 360, cat: '군수',   maxStack: 5,  icon: 'tac_nvg' },
    { id: 'rifle_case',  name: '군용 총열 케이스',   short: '총열 함',    weight: 4.0,  rarity: 'epic',      price: 390, cat: '군수',   maxStack: 5,  icon: 'tac_case' },
    { id: 'tac_core',    name: '전술 발전 코어',     short: '발전 코어',  weight: 5.0,  rarity: 'epic',      price: 440, cat: '군수',   maxStack: 5,  icon: 'tac_core' },
    { id: 'blackbox',    name: '기밀 비행 블랙박스', short: '블랙박스',   weight: 4.5,  rarity: 'legendary', price: 980, cat: '초희귀', maxStack: 5,  icon: 'val_bbox' },

    // --- G2) RAIDER GUN CRAFTING PARTS (All 1×1, Stackable up to 10!) ---
    { id: 'gun_part_frame',  name: '총기 프레임 부품',  short: '총기 프레임', weight: 1.8, rarity: 'uncommon',  price: 165,  cat: '총기부품', maxStack: 10, icon: 'gun_frame' },
    { id: 'gun_part_barrel', name: '정밀 총열 키트',    short: '총열 키트',   weight: 2.2, rarity: 'rare',      price: 340,  cat: '총기부품', maxStack: 10, icon: 'gun_barrel' },
    { id: 'gun_part_core',   name: '특수 화기 코어',    short: '화기 코어',   weight: 3.0, rarity: 'epic',      price: 680,  cat: '총기부품', maxStack: 10, icon: 'gun_core' },
    { id: 'gun_part_proto',  name: '전설 시제품 모듈',  short: '시제품 모듈', weight: 3.5, rarity: 'legendary', price: 1350, cat: '총기부품', maxStack: 5,  icon: 'gun_proto' },

    { id: 'cash_stack',  name: '현금 다발',          short: '현금',       weight: 0.15, rarity: 'uncommon',  price: 95,  cat: '귀중품', maxStack: 10, icon: 'val_cash' },
    { id: 'ssd',         name: '암호화 SSD',         short: 'SSD',        weight: 0.2,  rarity: 'rare',      price: 195, cat: '전자',   maxStack: 10, icon: 'tech_ssd' },
    { id: 'gpu',         name: '고성능 GPU',         short: 'GPU',        weight: 1.3,  rarity: 'epic',      price: 460, cat: '전자',   maxStack: 5,  icon: 'tech_gpu' },
    { id: 'gold_watch',  name: '황금 손목시계',      short: '금시계',     weight: 0.15, rarity: 'legendary', price: 540, cat: '귀중품', maxStack: 5,  icon: 'val_watch' },
    { id: 'bitcoin',     name: '물리 비트코인',      short: '비트코인',   weight: 0.1,  rarity: 'legendary', price: 620, cat: '초희귀', maxStack: 5,  icon: 'val_btc' },
    { id: 'gold_bar',    name: '순금 골드바',        short: '골드바',     weight: 2.5,  rarity: 'legendary', price: 720, cat: '귀중품', maxStack: 5,  icon: 'val_gold' },

    // --- H) COASTLINE-EXCLUSIVE SEAFOOD & FISHING GEAR (Giant anchor/outboard/bluefin removed!) ---
    { id: 'anchovy_pack',   name: '해풍 멸치·건어물 꾸러미', short: '건어물',     weight: 0.35, rarity: 'common',    price: 48,  cat: '수산물', maxStack: 10, coastOnly: true, icon: 'sea_anchovy',  use: { healPct: 0.12, boostReset: true, desc: '체력 12% 회복 · 부스터 즉시 충전' } },
    { id: 'dried_squid',    name: '반건조 해풍 오징어',      short: '오징어',     weight: 0.4,  rarity: 'common',    price: 64,  cat: '수산물', maxStack: 10, coastOnly: true, icon: 'sea_squid',    use: { healPct: 0.18, speedSec: 14, desc: '체력 18% 회복 · 14초 이속 증가' } },
    { id: 'mackerel_fresh', name: '싱싱한 자반 고등어',      short: '고등어',     weight: 0.75, rarity: 'common',    price: 76,  cat: '수산물', maxStack: 10, coastOnly: true, icon: 'sea_mackerel', use: { healPct: 0.24, desc: '체력 24% 즉시 회복' } },
    { id: 'sea_urchin',     name: '자연산 성게알 통',        short: '성게알',     weight: 0.35, rarity: 'rare',      price: 245, cat: '수산물', maxStack: 8,  coastOnly: true, icon: 'sea_urchin',   use: { maxHp: 4, healPct: 0.35, desc: '최대 체력 +4 · 체력 35% 회복' } },
    { id: 'flounder_live',  name: '활 광어',                 short: '활 광어',    weight: 1.8,  rarity: 'uncommon',  price: 158, cat: '수산물', maxStack: 5,  coastOnly: true, icon: 'sea_flounder', use: { healPct: 0.38, regenSec: 15, desc: '체력 38% 회복 · 15초 재생' } },
    { id: 'snow_crab_box',  name: '동해 대게 아이스박스',    short: '대게 박스',  weight: 3.2,  rarity: 'rare',      price: 365, cat: '수산물', maxStack: 5,  coastOnly: true, icon: 'sea_crab' },
    { id: 'king_lobster',   name: '황금 킹크랩 수조통',      short: '황금 킹크랩',weight: 3.8,  rarity: 'legendary', price: 940, cat: '수산물', maxStack: 5,  coastOnly: true, icon: 'sea_lobster' },

    { id: 'fishing_lure',   name: '루어·낚시바늘 태클통',    short: '낚시 태클',  weight: 0.25, rarity: 'common',    price: 46,  cat: '어업',   maxStack: 10, coastOnly: true, icon: 'fish_lure' },
    { id: 'sashimi_knife',  name: '수산시장 사시미 회칼',    short: '회칼',       weight: 0.4,  rarity: 'uncommon',  price: 132, cat: '어업',   maxStack: 5,  coastOnly: true, icon: 'fish_knife' },
    { id: 'marine_compass', name: '황동 선박 나침반',        short: '선박 나침반',weight: 0.45, rarity: 'rare',      price: 240, cat: '어업',   maxStack: 5,  coastOnly: true, icon: 'fish_compass' },
    { id: 'buoy_beacon',    name: '해상 조난 신호부표',      short: '신호부표',   weight: 0.9,  rarity: 'uncommon',  price: 122, cat: '어업',   maxStack: 5,  coastOnly: true, icon: 'fish_buoy' },
    { id: 'rubber_boots',   name: '방수 어부 장화',          short: '어부 장화',  weight: 1.4,  rarity: 'common',    price: 68,  cat: '어업',   maxStack: 5,  coastOnly: true, icon: 'fish_boots' },
    { id: 'life_vest',      name: '선박 구명조끼',           short: '구명조끼',   weight: 1.4,  rarity: 'common',    price: 84,  cat: '어업',   maxStack: 5,  coastOnly: true, icon: 'fish_vest', use: { shield: 20, desc: '임시 방어막 +20 즉시 전개' } },
    { id: 'fishing_rod',    name: '카본 원투 낚싯대',        short: '원투 낚싯대',weight: 0.85, rarity: 'uncommon',  price: 158, cat: '어업',   maxStack: 5,  coastOnly: true, icon: 'fish_rod' },
    { id: 'crab_trap',      name: '접이식 통발 그물',        short: '통발 그물',  weight: 2.2,  rarity: 'uncommon',  price: 168, cat: '어업',   maxStack: 5,  coastOnly: true, icon: 'fish_trap' },
    { id: 'fish_finder',    name: '선박용 어군탐지기',       short: '어군탐지기', weight: 1.8,  rarity: 'rare',      price: 320, cat: '어업',   maxStack: 5,  coastOnly: true, icon: 'fish_sonar' }
  ];

  // Uniform 1×1 rotation metadata for all items
  const UNIT_ROTATIONS = [0, 1, 2, 3].map(rot => ({ rot, cells: [[0, 0]], w: 1, h: 1, area: 1, sig: '0,0', unique: rot === 0 }));

  const ITEM_LIST = RAW_ITEMS.map(raw => ({
    ...raw,
    w: 1,
    h: 1,
    area: 1,
    maxStack: raw.maxStack || (raw.use ? 5 : 10),
    isPoly: false,
    rotations: UNIT_ROTATIONS,
    uniqueRots: [0],
    canRotate: false
  }));

  const ITEMS = Object.fromEntries(ITEM_LIST.map(it => [it.id, it]));

  function maxStackOf(defId) {
    return ITEMS[defId]?.maxStack || 10;
  }

  // =========================================================================
  // 3B. REALISTIC COMPONENT DISMANTLE & FIELD CRAFTING RECIPES
  // =========================================================================
  const DISMANTLE_RECIPES = {
    microwave:    { note: '고압 커패시터·기판·냉매배관 분리', outputs: [['capacitor_pack', 1], ['pcb_board', 1], ['alum_pipe', 1]] },
    rice_cooker:  { note: '히터 제어기판·전선·내솥 철판 분리', outputs: [['pcb_board', 1], ['wire_spool', 1], ['steel_sheet', 1]] },
    steel_pipe:   { note: '배관 절단 철판·볼트 분해', outputs: [['steel_sheet', 1], ['scrap_bolts', 1]] },
    welder:       { note: '고압 변압 커패시터·구리 코일·전선 분해', outputs: [['capacitor_pack', 1], ['copper_coil', 1], ['wire_spool', 1]] },
    drill:        { note: '소형 전동 모터·유성 기어 분해', outputs: [['motor_core', 1], ['alloy_gear', 1]] },
    toolbox:      { note: '드라이버·덕테이프·볼트 철통 분류', outputs: [['screwdriver', 1], ['duct_tape', 1], ['scrap_bolts', 2]] },
    car_battery:  { note: '전극 커패시터·구리 배선 회수', outputs: [['capacitor_pack', 1], ['wire_spool', 2]] },
    radio:        { note: '송수신 회로 기판·안테나 전선 분리', outputs: [['pcb_board', 1], ['wire_spool', 1]] },
    gpu:          { note: '고집적 PCB 기판·고압 커패시터 회수', outputs: [['pcb_board', 2], ['capacitor_pack', 2]] },
    frying_pan:   { note: '주철 판재 절단', outputs: [['steel_sheet', 1]] },
    fish_finder:  { note: '어군 소나 PCB 기판·커패시터·전선 분리', outputs: [['pcb_board', 1], ['capacitor_pack', 1], ['wire_spool', 1]] },
    buoy_beacon:  { note: '신호 회로 기판·구리 배선 회수', outputs: [['pcb_board', 1], ['wire_spool', 1]] },
    crab_trap:    { note: '그물 프레임 절단 철판·볼트 회수', outputs: [['steel_sheet', 1], ['scrap_bolts', 1]] }
  };

  const CRAFT_RECIPES = [
    { id: 'craft_plate_c', output: 'plate_c', qty: 1, note: '절단 철판에 덕테이프 보강 용접', inputs: [['steel_sheet', 1], ['duct_tape', 1]] },
    { id: 'craft_plate_u', output: 'plate_u', qty: 1, note: '이중 철판 + 볼트 리벳 체결 보강', inputs: [['steel_sheet', 2], ['scrap_bolts', 1], ['duct_tape', 1]] },
    { id: 'craft_plate_r', output: 'plate_r', qty: 1, note: '합금 기어·모터 코어 프레임 강화 장갑', inputs: [['steel_sheet', 2], ['alloy_gear', 1], ['motor_core', 1]] },
    { id: 'craft_ifak',    output: 'ifak',    qty: 1, note: '압박 붕대와 진통제로 응급 키트 구성', inputs: [['bandage', 2], ['painkiller', 1]] },
    { id: 'craft_molo_c',  output: 'molotov_c', qty: 1, note: '식용유 + 붕대 심지 사제 화염병', inputs: [['cooking_oil', 1], ['bandage', 1]] },
    { id: 'craft_molo_r',  output: 'molotov_r', qty: 1, note: '연료통 + 점성 식용유 + 심지 네이팜', inputs: [['fuel_can', 1], ['cooking_oil', 1], ['bandage', 1]] },
    { id: 'craft_frag_c',  output: 'frag_c',  qty: 1, note: '강철 배관 + 파편 볼트 + 점화 뇌관', inputs: [['steel_pipe', 1], ['scrap_bolts', 1], ['spark_plug', 1]] },
    { id: 'craft_nitro_u', output: 'nitro_u', qty: 1, note: '알루미늄 가압관 + 점화 플러그 + 배선', inputs: [['alum_pipe', 1], ['spark_plug', 1], ['wire_spool', 1]] },
    { id: 'craft_emp_r',   output: 'emp_r',   qty: 1, note: '고압 커패시터 + 구리 코일 방전 유도', inputs: [['capacitor_pack', 1], ['copper_coil', 1], ['wire_spool', 1]] },
    { id: 'craft_reroll_u',output: 'reroll_u',qty: 1, note: '회로 기판 + 커패시터 + 구리 배선 조합', inputs: [['pcb_board', 1], ['capacitor_pack', 1], ['wire_spool', 1]] },
    { id: 'craft_reroll_r',output: 'reroll_r',qty: 1, note: '이중 기판 + 커패시터 + 암호화 SSD 연산 모듈', inputs: [['pcb_board', 2], ['capacitor_pack', 1], ['ssd', 1]] }
  ];

  function previewDismantle(defId) {
    const rec = DISMANTLE_RECIPES[defId];
    const src = ITEMS[defId];
    if (!rec || !src) return null;
    const outputs = [];
    let outKg = 0, outArea = 0, outVal = 0;
    for (const [id, count] of rec.outputs) {
      const def = ITEMS[id];
      if (!def) continue;
      outputs.push({ defId: id, def, count });
      outKg += (def.weight || 0) * count;
      outArea += (def.area || 1) * count;
      outVal += (def.price || 0) * count;
    }
    return {
      defId, src, note: rec.note, outputs,
      outKg: +outKg.toFixed(2),
      weightDelta: +(outKg - (src.weight || 0)).toFixed(2),
      outArea,
      areaDelta: outArea - (src.area || 1),
      outVal
    };
  }

  function inventoryCounts(inv) {
    const map = {};
    const add = (id, q) => { if (id) map[id] = (map[id] || 0) + Math.max(1, Math.floor(q || 1)); };
    for (const it of activeBagGrid(inv)?.items || []) add(it.defId, entryQty(it));
    for (const it of inv?.safe?.items || []) add(it.defId, entryQty(it));
    for (const s of inv?.belt?.slots || []) if (s) add(s.defId, entryQty(s));
    return map;
  }

  function removeFromInventoryByDefId(inv, defId, count = 1) {
    let left = count;
    const bag = activeBagGrid(inv);
    if (bag && left > 0) left -= removeByDefId(bag, defId, left);
    if (inv?.safe && left > 0) left -= removeByDefId(inv.safe, defId, left);
    if (inv?.belt?.slots && left > 0) {
      for (let i = inv.belt.slots.length - 1; i >= 0 && left > 0; i--) {
        const s = inv.belt.slots[i];
        if (s?.defId === defId) {
          const take = Math.min(entryQty(s), left);
          const rem = entryQty(s) - take;
          if (rem <= 0) inv.belt.slots[i] = null;
          else s.qty = rem;
          left -= take;
        }
      }
    }
    return count - left;
  }

  function canCraftWithCounts(counts, recipe) {
    if (!recipe) return false;
    return recipe.inputs.every(([id, need]) => (counts[id] || 0) >= need);
  }

  function craftInInventory(inv, recipeId, dropFn = null) {
    const rec = CRAFT_RECIPES.find(r => r.id === recipeId);
    if (!rec || !inv) return { ok: false, reason: '유효하지 않은 제작법입니다.' };
    const counts = inventoryCounts(inv);
    if (!canCraftWithCounts(counts, rec)) return { ok: false, reason: '제작에 필요한 부품이 부족합니다.' };
    for (const [id, need] of rec.inputs) removeFromInventoryByDefId(inv, id, need);
    const outDef = ITEMS[rec.output];
    const placedWhere = [];
    const item = { uid: nextUid++, defId: rec.output, qty: rec.qty || 1, rot: 0, rotated: false, revealed: true };
    const where = tryAutoLoot(inv, item);
    if (where) placedWhere.push(where);
    else if (dropFn) { dropFn(item); placedWhere.push('ground'); }
    return { ok: true, output: outDef, placedWhere };
  }

  function craftInStash(stash, recipeId) {
    const rec = CRAFT_RECIPES.find(r => r.id === recipeId);
    if (!rec || !stash) return { ok: false, reason: '유효하지 않은 제작법입니다.' };
    const counts = countsInGrid(stash);
    if (!canCraftWithCounts(counts, rec)) return { ok: false, reason: '창고에 필요한 부품이 부족합니다.' };
    const backup = stash.items.map(it => ({ ...it }));
    for (const [id, need] of rec.inputs) removeByDefId(stash, id, need);
    if (!autoPlace(stash, { uid: nextUid++, defId: rec.output, qty: rec.qty || 1, rot: 0, revealed: true })) {
      stash.items = backup;
      return { ok: false, reason: '창고에 완성품을 넣을 공간이 부족합니다.' };
    }
    return { ok: true, output: ITEMS[rec.output] };
  }

  // =========================================================================
  // 4. BALANCED LOOT TABLES (Rich Everyday Goods + Reduced Consumables + 10x Rarer Epic/Legendary!)
  //    Note: rollWeighted() automatically multiplies epic & legendary item weights by 0.1!
  // =========================================================================
  const SPAWN_TABLES = {
    // --- Everyday World Containers ---
    cont_trash: {
      count: [1, 3],
      pool: [
        ['scrap_bolts', 20], ['duct_tape', 18], ['canned', 14], ['water', 14], ['snack_bar', 12],
        ['screwdriver', 12], ['bandage', 10], ['spark_plug', 9], ['hand_saw', 8], ['frying_pan', 8],
        ['spice_rack', 7], ['cash_stack', 6], ['coffee_tin', 5], ['plate_c', 5], ['frag_c', 3],
        ['ssd', 2], ['gold_watch', 2]
      ]
    },
    cont_post: {
      count: [2, 3],
      pool: [
        ['screwdriver', 16], ['coffee_tin', 14], ['duct_tape', 14], ['snack_bar', 12], ['ramen', 12],
        ['spice_rack', 12], ['microwave', 10], ['rice_cooker', 10], ['drill', 10], ['cash_stack', 10],
        ['radio', 9], ['wine_bottle', 8], ['ssd', 8], ['painkiller', 7], ['reroll_u', 6],
        ['gpu', 6], ['gold_watch', 4], ['bitcoin', 2]
      ]
    },
    cont_tools: {
      count: [2, 4],
      pool: [
        ['wrench_l', 18], ['crowbar', 18], ['screwdriver', 16], ['hand_saw', 14], ['duct_tape', 14],
        ['scrap_bolts', 14], ['spark_plug', 12], ['drill', 14], ['sledgehammer', 12], ['bolt_cutter', 12],
        ['steel_pipe', 12], ['copper_coil', 10], ['alloy_gear', 11], ['motor_core', 10], ['toolbox', 9],
        ['welder', 8], ['plate_c', 7], ['plate_u', 5], ['car_battery', 7], ['plate_e', 4]
      ]
    },
    cont_food: {
      count: [2, 4],
      pool: [
        ['canned', 18], ['water', 18], ['snack_bar', 16], ['cooking_oil', 15], ['soda_crate', 15],
        ['spice_rack', 14], ['frying_pan', 14], ['ramen', 12], ['coffee_tin', 12],
        ['rice_cooker', 10], ['microwave', 10], ['wine_bottle', 8], ['mre', 6], ['energy_pack', 6]
      ]
    },
    cont_dumpster: {
      count: [2, 5],
      pool: [
        ['scrap_bolts', 16], ['steel_pipe', 16], ['crowbar', 14], ['wrench_l', 14], ['hand_saw', 12],
        ['frying_pan', 12], ['steel_sheet', 14], ['wire_spool', 14], ['microwave', 11], ['cooking_oil', 10],
        ['alum_pipe', 12], ['copper_coil', 10], ['alloy_gear', 10], ['sledgehammer', 9], ['pcb_board', 9],
        ['motor_core', 8], ['car_battery', 6], ['plate_c', 5], ['molotov_c', 4], ['toolbox', 5], ['gpu', 4]
      ]
    },
    cont_appliance: {
      count: [2, 4],
      pool: [
        ['microwave', 18], ['rice_cooker', 16], ['motor_core', 16], ['pcb_board', 16], ['capacitor_pack', 14],
        ['alum_pipe', 14], ['wire_spool', 14], ['copper_coil', 12], ['drill', 12], ['car_battery', 10],
        ['ssd', 8], ['gpu', 7]
      ]
    },
    cont_car: {
      count: [2, 4],
      pool: [
        ['car_battery', 14], ['spark_plug', 14], ['duct_tape', 14], ['water', 14], ['snack_bar', 14],
        ['bandage', 12], ['painkiller', 12], ['screwdriver', 12], ['wrench_l', 11], ['crowbar', 10],
        ['fuel_can', 11], ['cash_stack', 10], ['radio', 10], ['canned', 10], ['ifak', 8],
        ['plate_c', 8], ['plate_u', 5], ['toolbox', 8], ['nitro_u', 5], ['ssd', 6],
        ['frag_c', 5], ['morphine', 4], ['gold_watch', 3]
      ]
    },
    cont_truck: {
      count: [3, 5],
      pool: [
        ['steel_pipe', 14], ['steel_sheet', 14], ['soda_crate', 14], ['cooking_oil', 12],
        ['wrench_l', 12], ['bolt_cutter', 12], ['copper_coil', 12], ['alloy_gear', 12], ['motor_core', 12],
        ['pcb_board', 11], ['capacitor_pack', 11], ['alum_pipe', 11], ['wire_spool', 11],
        ['car_battery', 10], ['toolbox', 10], ['welder', 9],
        ['fuel_can', 8], ['plate_u', 6], ['plate_r', 5], ['nitro_u', 5], ['tac_core', 5], ['blackbox', 3]
      ]
    },

    // --- Coastline-Border Containers & Landmarks (Coast-Exclusive Seafood & Fishing Gear!) ---
    cont_fish_icebox: {
      count: [2, 4],
      pool: [
        ['mackerel_fresh', 22], ['anchovy_pack', 20], ['dried_squid', 18], ['flounder_live', 16],
        ['snow_crab_box', 14], ['sea_urchin', 12], ['sashimi_knife', 10], ['fishing_lure', 8],
        ['king_lobster', 9], ['water', 6]
      ]
    },
    cont_fishing_shed: {
      count: [2, 4],
      pool: [
        ['fishing_lure', 20], ['rubber_boots', 18], ['life_vest', 16], ['fishing_rod', 16],
        ['crab_trap', 16], ['buoy_beacon', 14], ['sashimi_knife', 12], ['marine_compass', 14],
        ['fish_finder', 14], ['motor_core', 11], ['alloy_gear', 10], ['duct_tape', 8], ['wrench_l', 8]
      ]
    },
    cont_cafe: {
      count: [2, 4],
      pool: [
        ['coffee_tin', 24], ['snack_bar', 16], ['water', 14], ['wine_bottle', 14], ['cash_stack', 14],
        ['rice_cooker', 10], ['microwave', 10], ['dried_squid', 10], ['sea_urchin', 8],
        ['marine_compass', 8], ['ssd', 6], ['gold_watch', 8], ['king_lobster', 6]
      ]
    },
    cont_ship_container: {
      count: [3, 5],
      pool: [
        ['crab_trap', 14], ['fishing_rod', 14], ['fish_finder', 16], ['marine_compass', 14],
        ['snow_crab_box', 14], ['flounder_live', 12], ['buoy_beacon', 12], ['sea_urchin', 12],
        ['motor_core', 12], ['capacitor_pack', 11], ['welder', 10],
        ['toolbox', 10], ['plate_r', 9], ['fuel_can', 9], ['tac_core', 8], ['king_lobster', 9]
      ]
    },
    cont_wreck_locker: {
      count: [3, 5],
      pool: [
        ['marine_compass', 18], ['fish_finder', 16], ['buoy_beacon', 14], ['sashimi_knife', 14],
        ['life_vest', 12], ['sea_urchin', 14], ['snow_crab_box', 14], ['capacitor_pack', 12],
        ['king_lobster', 16], ['flare_extract', 12], ['blackbox', 12], ['gold_bar', 10], ['gold_watch', 10], ['reroll_l', 8]
      ]
    },
    cont_village: {
      count: [2, 4],
      pool: [
        ['anchovy_pack', 18], ['dried_squid', 18], ['mackerel_fresh', 14], ['fishing_lure', 14],
        ['rubber_boots', 12], ['canned', 12], ['ramen', 12], ['cooking_oil', 10],
        ['duct_tape', 10], ['screwdriver', 10], ['life_vest', 10], ['fishing_rod', 10],
        ['sashimi_knife', 9], ['flounder_live', 10], ['cash_stack', 8], ['bandage', 8]
      ]
    },
    coast_market: {
      count: [3, 5],
      pool: [
        ['flounder_live', 18], ['snow_crab_box', 18], ['mackerel_fresh', 16], ['dried_squid', 14],
        ['sea_urchin', 16], ['sashimi_knife', 14], ['anchovy_pack', 12], ['crab_trap', 12],
        ['king_lobster', 16], ['cash_stack', 10], ['coffee_tin', 8]
      ]
    },
    coast_cafe: {
      count: [3, 4],
      pool: [
        ['coffee_tin', 22], ['wine_bottle', 18], ['cash_stack', 16], ['sea_urchin', 12],
        ['snack_bar', 12], ['marine_compass', 12], ['ssd', 10], ['energy_pack', 12],
        ['gold_watch', 12], ['gpu', 10], ['reroll_r', 10]
      ]
    },
    coast_harbor: {
      count: [3, 5],
      pool: [
        ['fish_finder', 18], ['marine_compass', 16], ['crab_trap', 14],
        ['fishing_rod', 14], ['buoy_beacon', 14], ['life_vest', 12], ['snow_crab_box', 14],
        ['motor_core', 14], ['plate_r', 11], ['fuel_can', 11],
        ['flare_strike', 10], ['flare_extract', 10], ['king_lobster', 12]
      ]
    },
    coast_shipwreck: {
      count: [4, 5],
      pool: [
        ['marine_compass', 18], ['fish_finder', 18], ['sea_urchin', 16], ['snow_crab_box', 14],
        ['king_lobster', 18], ['blackbox', 14], ['flare_extract', 14], ['gold_bar', 12],
        ['bitcoin', 10], ['reroll_l', 10], ['tac_core', 10]
      ]
    },
    coast_village_shop: {
      count: [3, 4],
      pool: [
        ['anchovy_pack', 16], ['dried_squid', 16], ['mackerel_fresh', 14], ['flounder_live', 14],
        ['fishing_rod', 14], ['fishing_lure', 14], ['rubber_boots', 12], ['sashimi_knife', 12],
        ['ramen', 12], ['ifak', 11], ['plate_u', 10], ['snow_crab_box', 12]
      ]
    },

    // --- Landmarks (Containers spawned on raid pad!) ---
    pharmacy: {
      count: [2, 4],
      pool: [
        ['bandage', 22], ['painkiller', 20], ['water', 14], ['ifak', 16], ['snack_bar', 12],
        ['morphine', 11], ['med_case', 8], ['coffee_tin', 8], ['cms_kit', 10], ['ledx', 6], ['flare_extract', 4]
      ]
    },
    hospital: {
      count: [3, 4],
      pool: [
        ['ifak', 20], ['painkiller', 16], ['bandage', 14], ['morphine', 16], ['med_case', 14],
        ['ssd', 12], ['microwave', 8], ['cms_kit', 16], ['ledx', 12], ['flare_extract', 6]
      ]
    },
    restaurant: {
      count: [3, 4],
      pool: [
        ['canned', 16], ['water', 14], ['cooking_oil', 16], ['soda_crate', 16],
        ['spice_rack', 15], ['frying_pan', 14], ['ramen', 14], ['coffee_tin', 13], ['rice_cooker', 12],
        ['microwave', 10], ['wine_bottle', 12], ['mre', 9], ['cash_stack', 10],
        ['energy_pack', 9], ['gold_watch', 5]
      ]
    },
    police: {
      count: [3, 4],
      pool: [
        ['ammo_box', 18], ['radio', 16], ['armor_plate', 14], ['bolt_cutter', 12], ['crowbar', 12],
        ['ssd', 12], ['frag_c', 10], ['frag_r', 8], ['megaphone_c', 8], ['megaphone_r', 7],
        ['plate_u', 9], ['emp_r', 7], ['reroll_r', 7], ['nvg', 10], ['rifle_case', 10],
        ['flare_strike', 10], ['flare_extract', 7], ['blackbox', 5]
      ]
    },
    bank: {
      count: [3, 4],
      pool: [
        ['cash_stack', 24], ['ssd', 20], ['coffee_tin', 10], ['wine_bottle', 12], ['pcb_board', 10],
        ['gpu', 16], ['gold_watch', 14], ['bitcoin', 13], ['gold_bar', 13], ['reroll_l', 8],
        ['flare_extract', 7], ['plate_e', 7], ['blackbox', 8]
      ]
    },
    department: {
      count: [3, 5],
      pool: [
        ['microwave', 14], ['rice_cooker', 14], ['pcb_board', 14], ['capacitor_pack', 14], ['motor_core', 12],
        ['wine_bottle', 14], ['coffee_tin', 14], ['cash_stack', 16], ['ssd', 14],
        ['gpu', 16], ['gold_watch', 14], ['gold_bar', 10], ['ledx', 8], ['reroll_l', 8]
      ]
    },
    gas: {
      count: [3, 4],
      pool: [
        ['wrench_l', 16], ['crowbar', 14], ['spark_plug', 16], ['duct_tape', 14], ['drill', 14],
        ['car_battery', 14], ['toolbox', 12], ['welder', 10], ['steel_pipe', 12], ['copper_coil', 12],
        ['motor_core', 12], ['alloy_gear', 11], ['alum_pipe', 11], ['fuel_can', 12], ['plate_c', 9], ['plate_u', 8],
        ['nitro_u', 8], ['molotov_c', 7], ['nitro_e', 8], ['gpu', 5]
      ]
    },
    depot: {
      count: [3, 5],
      pool: [
        ['ammo_box', 16], ['armor_plate', 14], ['toolbox', 14], ['welder', 12], ['motor_core', 12],
        ['steel_sheet', 12], ['alloy_gear', 12], ['capacitor_pack', 12], ['car_battery', 10],
        ['plate_r', 10], ['frag_r', 9], ['emp_r', 8], ['reroll_r', 8], ['plate_e', 10],
        ['frag_e', 9], ['molotov_e', 8], ['flare_strike', 10], ['flare_extract', 8],
        ['rifle_case', 10], ['tac_core', 10], ['blackbox', 6]
      ]
    },
    boss: {
      count: [2, 3],
      pool: [
        ['ssd', 16], ['armor_plate', 16], ['toolbox', 14], ['welder', 14], ['capacitor_pack', 12],
        ['med_case', 12], ['plate_r', 12], ['reroll_r', 12], ['wine_bottle', 10],
        ['flare_extract', 14], ['flare_strike', 14], ['reroll_l', 14], ['plate_e', 12],
        ['bitcoin', 12], ['gold_bar', 12], ['ledx', 12], ['blackbox', 10]
      ]
    },

    // --- Trailer Interior Pre-Fill Tables ---
    trailer_light: {
      count: [2, 4],
      pool: [
        ['wrench_l', 16], ['crowbar', 14], ['duct_tape', 14], ['scrap_bolts', 14], ['steel_pipe', 12],
        ['canned', 12], ['soda_crate', 12], ['cooking_oil', 10], ['wire_spool', 12], ['microwave', 10],
        ['plate_c', 8], ['bandage', 8], ['cash_stack', 8], ['reroll_u', 6]
      ]
    },
    trailer_med: {
      count: [3, 5],
      pool: [
        ['drill', 14], ['sledgehammer', 12], ['bolt_cutter', 12], ['copper_coil', 12], ['steel_sheet', 12],
        ['pcb_board', 12], ['motor_core', 11], ['car_battery', 10], ['toolbox', 10], ['alloy_gear', 11],
        ['plate_u', 9], ['plate_r', 7], ['fuel_can', 8], ['ssd', 9], ['ifak', 7], ['nitro_u', 7], ['reroll_r', 6]
      ]
    },
    trailer_van: {
      count: [4, 6],
      pool: [
        ['microwave', 14], ['rice_cooker', 14], ['pcb_board', 14], ['capacitor_pack', 13], ['alum_pipe', 12],
        ['motor_core', 12], ['coffee_tin', 12], ['wine_bottle', 12], ['ssd', 12],
        ['cash_stack', 12], ['drill', 10], ['gpu', 10], ['gold_watch', 6]
      ]
    },
    trailer_mil: {
      count: [4, 6],
      pool: [
        ['ammo_box', 16], ['armor_plate', 16], ['toolbox', 14], ['welder', 12], ['capacitor_pack', 12],
        ['alloy_gear', 12], ['plate_r', 12], ['frag_r', 10], ['emp_r', 10], ['reroll_r', 10],
        ['plate_e', 10], ['frag_e', 10], ['flare_strike', 12], ['flare_extract', 10],
        ['nvg', 10], ['rifle_case', 10], ['tac_core', 10]
      ]
    },
    trailer_heavy: {
      count: [5, 7],
      pool: [
        ['motor_core', 12], ['capacitor_pack', 12], ['pcb_board', 12], ['welder', 12], ['toolbox', 12],
        ['armor_plate', 12], ['ssd', 12], ['med_case', 10],
        ['flare_extract', 12], ['reroll_l', 12], ['plate_e', 12], ['gpu', 12],
        ['gold_bar', 12], ['bitcoin', 12], ['ledx', 10], ['blackbox', 10]
      ]
    },
    // --- Raider Archetype Cargo Pools (Strict Rarity Hierarchy: Tier 1 Mule > Tier 2 Truck/Tank > Tier 3 Hunter!) ---
    raider_tier1: {
      count: [4, 6],
      rarityScale: { common: 0.2, uncommon: 0.5, rare: 1.4, epic: 1.0, legendary: 0.72 },
      pool: [
        ['gold_bar', 14], ['bitcoin', 13], ['ledx', 12], ['blackbox', 12], ['gold_watch', 12],
        ['flare_extract', 12], ['reroll_l', 12], ['gpu', 15], ['tac_core', 14], ['nvg', 14],
        ['rifle_case', 13], ['plate_e', 13], ['cms_kit', 11], ['emp_e', 10], ['frag_e', 10],
        ['ssd', 12], ['armor_plate', 10], ['toolbox', 10], ['gun_part_core', 10], ['gun_part_proto', 8]
      ]
    },
    raider_tier2: {
      count: [3, 4],
      rarityScale: { common: 0.5, uncommon: 1.0, rare: 1.35, epic: 0.35, legendary: 0.08 },
      pool: [
        ['armor_plate', 16], ['ssd', 15], ['plate_r', 14], ['toolbox', 14], ['welder', 13],
        ['reroll_r', 13], ['emp_r', 12], ['frag_r', 12], ['car_battery', 12], ['fuel_can', 12],
        ['motor_core', 11], ['capacitor_pack', 11], ['alloy_gear', 11], ['pcb_board', 10],
        ['med_case', 10], ['ammo_box', 12], ['nitro_u', 11], ['plate_u', 12],
        ['gpu', 10], ['nvg', 10], ['plate_e', 9], ['tac_core', 8], ['gold_watch', 6]
      ]
    },
    raider_tier3: {
      count: [2, 4],
      rarityScale: { common: 1.25, uncommon: 1.0, rare: 0.55, epic: 0.06, legendary: 0.01 },
      pool: [
        ['scrap_bolts', 14], ['duct_tape', 14], ['wrench_l', 14], ['crowbar', 13], ['steel_pipe', 13],
        ['canned', 12], ['water', 12], ['cooking_oil', 12], ['soda_crate', 12],
        ['microwave', 11], ['steel_sheet', 12], ['wire_spool', 12], ['alum_pipe', 11],
        ['copper_coil', 12], ['alloy_gear', 11], ['drill', 11], ['sledgehammer', 11],
        ['ifak', 10], ['plate_c', 11], ['plate_u', 9], ['reroll_u', 10], ['car_battery', 9],
        ['fuel_can', 8], ['toolbox', 7], ['motor_core', 9], ['ssd', 6], ['gpu', 4]
      ]
    }
  };

  // Monster-specific 0.1% random item drop tables (everyday items + 10x scaled epic/legendary!)
  const MONSTER_DROP_RATE = 0.001;
  const MONSTER_LOOT_TABLES = {
    walker:   [['scrap_bolts', 18], ['duct_tape', 16], ['canned', 14], ['water', 14], ['snack_bar', 12], ['bandage', 10], ['screwdriver', 10], ['wrench_l', 8], ['plate_c', 6], ['cash_stack', 5]],
    crawler:  [['scrap_bolts', 18], ['duct_tape', 16], ['spark_plug', 14], ['crowbar', 12], ['hand_saw', 10], ['canned', 10], ['painkiller', 8], ['plate_c', 7], ['frag_c', 4]],
    runner:   [['snack_bar', 14], ['water', 12], ['coffee_tin', 14], ['cash_stack', 14], ['painkiller', 10], ['nitro_u', 10], ['ramen', 10], ['drill', 8], ['ssd', 6], ['nitro_e', 4]],
    beast:    [['cooking_oil', 12], ['sledgehammer', 12], ['steel_pipe', 12], ['steel_sheet', 12], ['ifak', 10], ['mre', 10], ['morphine', 8], ['reroll_u', 8], ['fuel_can', 8], ['energy_pack', 6]],
    shambler: [['wrench_l', 14], ['crowbar', 14], ['steel_pipe', 14], ['copper_coil', 12], ['plate_u', 12], ['spark_plug', 10], ['radio', 10], ['car_battery', 8], ['toolbox', 6]],
    splitter: [['ifak', 14], ['morphine', 12], ['spice_rack', 12], ['coffee_tin', 12], ['ssd', 12], ['plate_u', 10], ['med_case', 10], ['cms_kit', 8], ['energy_pack', 6]],
    roller:   [['spark_plug', 14], ['wrench_l', 14], ['copper_coil', 14], ['alloy_gear', 12], ['car_battery', 12], ['fuel_can', 10], ['nitro_u', 10], ['toolbox', 8], ['nitro_e', 5]],
    bomber:   [['steel_pipe', 14], ['scrap_bolts', 14], ['frag_c', 12], ['molotov_c', 12], ['frag_r', 12], ['molotov_r', 10], ['emp_r', 10], ['frag_e', 8], ['molotov_e', 7], ['flare_strike', 4]],
    sniper:   [['ammo_box', 18], ['radio', 16], ['bolt_cutter', 12], ['cash_stack', 12], ['armor_plate', 12], ['ssd', 12], ['reroll_r', 6], ['nvg', 6]],
    sniper2:  [['ammo_box', 16], ['armor_plate', 16], ['ssd', 14], ['welder', 10], ['emp_r', 10], ['reroll_r', 8], ['nvg', 8], ['rifle_case', 8], ['gpu', 6]],
    sniper3:  [['armor_plate', 16], ['ssd', 16], ['welder', 12], ['emp_r', 10], ['reroll_r', 10], ['nvg', 14], ['rifle_case', 12], ['gpu', 10], ['flare_strike', 8], ['blackbox', 4]],
    sniper4:  [['ssd', 14], ['armor_plate', 14], ['capacitor_pack', 12], ['pcb_board', 10], ['nvg', 14], ['rifle_case', 14], ['gpu', 14], ['emp_e', 12], ['flare_extract', 8], ['ledx', 6]],
    brute:    [['motor_core', 14], ['steel_sheet', 14], ['alloy_gear', 14], ['capacitor_pack', 14], ['sledgehammer', 12], ['plate_r', 12], ['toolbox', 10], ['plate_e', 10], ['gold_bar', 6]],
    raider:   [['fuel_can', 16], ['car_battery', 16], ['nitro_u', 16], ['wrench_l', 14], ['plate_u', 14], ['armor_plate', 12], ['frag_r', 10], ['toolbox', 10], ['motor_core', 10], ['nitro_e', 8], ['plate_e', 6]],
    elite:    [['ssd', 14], ['armor_plate', 14], ['toolbox', 14], ['welder', 12], ['wine_bottle', 12], ['plate_r', 12], ['plate_e', 14], ['gpu', 10], ['tac_core', 8], ['flare_extract', 6], ['ledx', 4]],
    boss:     [['ssd', 14], ['armor_plate', 14], ['toolbox', 14], ['capacitor_pack', 12], ['med_case', 12], ['flare_extract', 14], ['reroll_l', 14], ['bitcoin', 14], ['gold_bar', 14], ['ledx', 14], ['blackbox', 12]]
  };

  let nextUid = 1;
  let nextTrailerId = 1;
  let nextContainerId = 1;

  function rollWeighted(pool, rand = Math.random, rarityScale = RARITY_DROP_SCALE) {
    let total = 0;
    for (const [id, w] of pool) {
      const def = ITEMS[id];
      if (!def) continue;
      const scale = rarityScale[def.rarity] ?? 1.0;
      total += w * scale;
    }
    if (total <= 0) return pool[0]?.[0] || 'scrap_bolts';
    let pick = rand() * total;
    for (const [id, w] of pool) {
      const def = ITEMS[id];
      if (!def) continue;
      const scale = rarityScale[def.rarity] ?? 1.0;
      pick -= w * scale;
      if (pick <= 0) return id;
    }
    return pool[pool.length - 1][0];
  }

  // 5-Tier Raider Convoy Strength <-> Trailer & Loot Grade Ladder!
  // Better towed trailer + rarer cargo = dramatically stronger, bigger, more heavily armored raider!
  const RAIDER_GRADES = [
    {
      grade: 1, rarity: 'common', label: '일반', stars: '★', title: 'T1 경량',
      trailerType: 'utility', color: '#a5b2c2', trim: '#d9b45b',
      hpMult: 1.00, dmgMult: 1.00, rateMult: 1.00, sizeMult: 0.96, speedMult: 1.00,
      xpMult: 1.0, creditReward: 6, lootTable: 'trailer_light', extraItems: [1, 2], guaranteeRarity: null
    },
    {
      grade: 2, rarity: 'uncommon', label: '고급', stars: '★★', title: 'T2 정예',
      trailerType: 'covered', color: '#5fe397', trim: '#5fe397',
      hpMult: 1.48, dmgMult: 1.25, rateMult: 1.10, sizeMult: 1.04, speedMult: 1.03,
      xpMult: 1.35, creditReward: 10, lootTable: 'trailer_med', extraItems: [1, 2], guaranteeRarity: 'uncommon'
    },
    {
      grade: 3, rarity: 'rare', label: '희귀', stars: '★★★', title: 'T3 중장갑',
      trailerType: 'van', color: '#5cb2ff', trim: '#5cb2ff',
      hpMult: 2.15, dmgMult: 1.55, rateMult: 1.20, sizeMult: 1.11, speedMult: 1.05,
      xpMult: 1.80, creditReward: 16, lootTable: 'trailer_van', extraItems: [1, 3], guaranteeRarity: 'rare'
    },
    {
      grade: 4, rarity: 'epic', label: '영웅', stars: '★★★★', title: 'T4 군용 지휘',
      trailerType: 'military', color: '#c88aff', trim: '#c88aff',
      hpMult: 3.20, dmgMult: 1.95, rateMult: 1.32, sizeMult: 1.19, speedMult: 1.08,
      xpMult: 2.50, creditReward: 26, lootTable: 'trailer_mil', extraItems: [2, 3], guaranteeRarity: 'epic'
    },
    {
      grade: 5, rarity: 'legendary', label: '전설', stars: '★★★★★', title: 'T5 황금 컨보이',
      trailerType: 'heavy_rig', color: '#ffc64a', trim: '#ffc64a',
      hpMult: 4.65, dmgMult: 2.50, rateMult: 1.45, sizeMult: 1.28, speedMult: 1.10,
      xpMult: 3.60, creditReward: 42, lootTable: 'trailer_heavy', extraItems: [2, 4], guaranteeRarity: 'legendary'
    }
  ];

  function rollRaiderGrade(archetype, threat = 0, timeSec = 0, forcedGrade = null, rand = Math.random) {
    if (forcedGrade >= 1 && forcedGrade <= 5) return RAIDER_GRADES[forcedGrade - 1];
    const tFactor = Math.min(1, Math.max(0, timeSec / 720) * 0.55 + Math.max(0, Math.min(1, threat)) * 0.65);
    // Weight curves per archetype: Mule carries the best convoys, Truck/Tank mid-high, Hunter light-mid!
    let weights;
    if (archetype === 'raider_mule') {
      weights = [0, 24 - tFactor * 12, 34 - tFactor * 6, 28 + tFactor * 8, 14 + tFactor * 14];
    } else if (archetype === 'raider_truck' || archetype === 'raider_tank' || archetype === 'raider_squad') {
      weights = [10 - tFactor * 8, 28 - tFactor * 10, 34, 20 + tFactor * 12, 8 + tFactor * 12];
    } else {
      weights = [34 - tFactor * 18, 34 - tFactor * 6, 22 + tFactor * 10, 8 + tFactor * 10, 2 + tFactor * 6];
    }
    const clamped = weights.map(w => Math.max(0, w));
    const sum = clamped.reduce((a, b) => a + b, 0) || 1;
    let pick = rand() * sum;
    for (let i = 0; i < clamped.length; i++) {
      pick -= clamped[i];
      if (pick <= 0) return RAIDER_GRADES[i];
    }
    return RAIDER_GRADES[2];
  }

  function createRaiderTrailer(archetype, gradeSpec, x, y, angle, rand = Math.random) {
    const gs = gradeSpec || RAIDER_GRADES[0];
    const tr = createTrailerObject(gs.trailerType, x, y, angle, false);
    // Fill trailer grid with grade-matched cargo + archetype-specific bonus items!
    const baseTbl = SPAWN_TABLES[gs.lootTable] || SPAWN_TABLES.trailer_light;
    const archKey = archetype === 'raider_mule' ? 'raider_tier1'
      : (archetype === 'raider_truck' || archetype === 'raider_tank' || archetype === 'raider_squad') ? 'raider_tier2'
      : 'raider_tier3';
    const archTbl = SPAWN_TABLES[archKey] || SPAWN_TABLES.raider_tier3;

    const baseN = (baseTbl.count[0] || 2) + Math.floor(rand() * ((baseTbl.count[1] || 4) - (baseTbl.count[0] || 2) + 1));
    const extraN = gs.extraItems[0] + Math.floor(rand() * (gs.extraItems[1] - gs.extraItems[0] + 1));
    const rarityBoost = gs.grade >= 5 ? { common: 0.4, uncommon: 0.7, rare: 1.2, epic: 1.0, legendary: 0.85 }
      : gs.grade === 4 ? { common: 0.5, uncommon: 0.85, rare: 1.2, epic: 0.75, legendary: 0.35 }
      : gs.grade === 3 ? { common: 0.75, uncommon: 1.0, rare: 1.15, epic: 0.30, legendary: 0.14 }
      : RARITY_DROP_SCALE;

    const picked = [];
    for (let i = 0; i < baseN; i++) {
      const id = rollWeighted(baseTbl.pool, rand, rarityBoost);
      if (ITEMS[id]) picked.push({ uid: nextUid++, defId: id, rot: 0, rotated: false });
    }
    for (let i = 0; i < extraN; i++) {
      const id = rollWeighted(archTbl.pool, rand, rarityBoost);
      if (ITEMS[id]) picked.push({ uid: nextUid++, defId: id, rot: 0, rotated: false });
    }

    // Guarantee at least 1 signature high-rarity reward matching the Raider Convoy grade!
    if (gs.guaranteeRarity) {
      const rankOrd = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };
      const minOrd = rankOrd[gs.guaranteeRarity] || 1;
      const hasMin = picked.some(it => (rankOrd[ITEMS[it.defId]?.rarity] || 1) >= minOrd);
      if (!hasMin) {
        const merged = [...baseTbl.pool, ...archTbl.pool].filter(([id]) => (rankOrd[ITEMS[id]?.rarity] || 1) >= minOrd);
        if (merged.length) {
          const gId = rollWeighted(merged, rand, { common: 1, uncommon: 1, rare: 1, epic: 1, legendary: 1 });
          if (ITEMS[gId]) picked[0] = { uid: nextUid++, defId: gId, rot: 0, rotated: false };
        }
      }
    }

    const cargoItems = [];
    let totalKg = 0, totalValue = 0;
    for (const it of picked) {
      it.revealed = false;
      it.qty = entryQty(it);
      if (autoPlace(tr.grid, it, true)) {
        cargoItems.push(it);
        const def = ITEMS[it.defId];
        if (def) { totalKg += (def.weight || 0) * it.qty; totalValue += (def.price || 0) * it.qty; }
      }
    }
    tr.fromRaider = true;
    tr.raiderGrade = gs.grade;
    tr.inspected = false;
    return { trailer: tr, cargoItems, totalKg, totalValue };
  }

  function rollRaiderCargo(archetype, rand = Math.random) {
    const key = archetype === 'raider_mule' ? 'raider_tier1'
      : (archetype === 'raider_truck' || archetype === 'raider_tank' || archetype === 'raider_squad') ? 'raider_tier2'
      : 'raider_tier3';
    const tbl = SPAWN_TABLES[key] || SPAWN_TABLES.raider_tier3;
    const n = tbl.count[0] + Math.floor(rand() * (tbl.count[1] - tbl.count[0] + 1));
    const items = [];
    for (let i = 0; i < n; i++) {
      const defId = rollWeighted(tbl.pool, rand, tbl.rarityScale || RARITY_DROP_SCALE);
      const def = ITEMS[defId];
      if (def) items.push({ uid: nextUid++, defId: def.id, qty: 1, rot: 0, rotated: false, revealed: false });
    }
    // Guarantee Tier 1 Mule always carries at least 1 Epic or Legendary high-value item!
    if (key === 'raider_tier1' && !items.some(it => ['epic', 'legendary'].includes(ITEMS[it.defId]?.rarity))) {
      const highPool = tbl.pool.filter(([id]) => ['epic', 'legendary'].includes(ITEMS[id]?.rarity));
      if (highPool.length) {
        const pickId = rollWeighted(highPool, rand, { epic: 1.0, legendary: 0.85 });
        items[0] = { uid: nextUid++, defId: pickId, qty: 1, rot: 0, rotated: false, revealed: false };
      }
    }
    let totalKg = 0, totalValue = 0;
    for (const it of items) {
      const def = ITEMS[it.defId];
      if (!def) continue;
      totalKg += (def.weight || 0) * entryQty(it);
      totalValue += (def.price || 0) * entryQty(it);
    }
    return { items, totalKg, totalValue, tier: key === 'raider_tier1' ? 1 : key === 'raider_tier2' ? 2 : 3 };
  }

  function createRaiderWreckContainer(x, y, angle, cargoItems, label = '파괴된 레이더 잔해') {
    const baseSpec = CONTAINER_TYPES.raider_wreck;
    const spec = { ...baseSpec, name: label, short: label };
    const grid = createGrid(spec.cols, spec.rows, label);
    for (const it of cargoItems || []) {
      autoPlace(grid, { uid: it.uid || nextUid++, defId: it.defId, qty: entryQty(it), rot: 0, revealed: false }, true);
    }
    return {
      cid: nextContainerId++,
      type: 'raider_wreck',
      spec,
      grid,
      x, y, angle,
      inspected: false
    };
  }

  function createSeaBossRewardContainer(x, y, rand = Math.random) {
    const spec = CONTAINER_TYPES.sea_boss_hoard;
    const grid = createGrid(spec.cols, spec.rows, spec.name);
    const guaranteed = [
      'king_lobster',
      'snow_crab_box',
      'marine_compass',
      rand() < 0.55 ? 'flare_extract' : 'reroll_l',
      rand() < 0.5 ? 'blackbox' : 'gold_bar',
      'fish_finder',
      'sea_urchin'
    ];
    for (const defId of guaranteed) {
      if (ITEMS[defId]) autoPlace(grid, { uid: nextUid++, defId, qty: 1, rot: 0, revealed: false }, true);
    }
    return {
      cid: nextContainerId++,
      type: 'sea_boss_hoard',
      spec,
      grid,
      x, y, angle: 0,
      inspected: false
    };
  }

  function createRockStageRewardContainer(x, y, rand = Math.random) {
    const spec = CONTAINER_TYPES.rock_stage_hoard;
    const grid = createGrid(spec.cols, spec.rows, spec.name);
    const pickOne = arr => arr[Math.floor(rand() * arr.length)];
    const legPool = ['ledx', 'bitcoin', 'gold_bar', 'blackbox', 'king_lobster', 'reroll_l', 'flare_extract'];
    const epicGearPool = ['gpu', 'nvg', 'tac_core', 'rifle_case', 'gun_part_core'];
    const epicTacPool = ['plate_e', 'cms_kit', 'emp_e', 'frag_e', 'nitro_e', 'flare_strike', 'molotov_e'];
    const legA = pickOne(legPool);
    const epicA = pickOne(epicGearPool);
    const epicB = pickOne(epicGearPool.filter(id => id !== epicA));
    const epicC = pickOne(epicTacPool);
    const bonus = rand() < 0.48 ? pickOne(legPool.filter(id => id !== legA)) : pickOne(epicTacPool.filter(id => id !== epicC));
    for (const defId of [legA, epicA, epicB, epicC, bonus]) {
      if (ITEMS[defId]) autoPlace(grid, { uid: nextUid++, defId, qty: 1, rot: 0, revealed: false }, true);
    }
    return {
      cid: nextContainerId++,
      type: 'rock_stage_hoard',
      spec,
      grid,
      x, y, angle: 0,
      inspected: false,
      rockStageLoot: true
    };
  }

  // Evaluates the quality/rarity of items currently carried by the player (drives Pattern 2 Monster Truck & Tank spawn rates!)
  function playerLootThreat(inv) {
    if (!inv) return { score: 0, value: 0, rareCount: 0, epicCount: 0, legendCount: 0, threat: 0 };
    const rarityScore = { common: 1, uncommon: 3, rare: 9, epic: 26, legendary: 64 };
    let score = 0, value = 0, rareCount = 0, epicCount = 0, legendCount = 0;
    const visit = entry => {
      if (!entry) return;
      const def = ITEMS[entry.defId];
      if (!def) return;
      const q = entryQty(entry);
      score += (rarityScore[def.rarity] || 1) * q;
      value += (def.price || 0) * q;
      if (def.rarity === 'rare') rareCount += q;
      else if (def.rarity === 'epic') epicCount += q;
      else if (def.rarity === 'legendary') legendCount += q;
    };
    for (const it of activeBagGrid(inv)?.items || []) visit(it);
    for (const it of inv.safe?.items || []) visit(it);
    for (const it of inv.belt?.slots || []) visit(it);
    score += value / 220;
    const threat = Math.max(0, Math.min(1, score / 145));
    return { score: Math.round(score), value, rareCount, epicCount, legendCount, threat };
  }

  function hasLegendaryContent(obj) {
    if (!obj) return false;
    if (obj.spec?.rarity === 'legendary') return true;
    if (obj.defId && ITEMS[obj.defId]?.rarity === 'legendary') return true;
    if (obj.grid?.items?.some(it => ITEMS[it.defId]?.rarity === 'legendary')) return true;
    return false;
  }

  function rollMonsterDrop(enemy, rand = Math.random) {
    const key = enemy?.kind === 'boss' ? 'boss' : (enemy?.elite ? 'elite' : (enemy?.kind || 'walker'));
    const pool = MONSTER_LOOT_TABLES[key] || MONSTER_LOOT_TABLES.walker;
    const defId = rollWeighted(pool, rand);
    const def = ITEMS[defId];
    if (!def) return null;
    return { uid: nextUid++, defId: def.id, rot: 0, rotated: false, sourceKind: key };
  }

  function rollLandmarkLoot(type, rand = Math.random) {
    const tbl = SPAWN_TABLES[type] || SPAWN_TABLES.cont_dumpster;
    const n = tbl.count[0] + Math.floor(rand() * (tbl.count[1] - tbl.count[0] + 1));
    const out = [];
    for (let i = 0; i < n; i++) {
      const def = ITEMS[rollWeighted(tbl.pool, rand)];
      if (def) out.push({ uid: nextUid++, defId: def.id, rot: 0, rotated: false });
    }
    return out;
  }

  // =========================================================================
  // 5. UNIFORM 1×1 STACKABLE GRID ENGINE (Auto-Stacking, 1-to-1 Swapping, Splitting!)
  // =========================================================================
  function entryRot() { return 0; }

  function getShapeCells() {
    return UNIT_ROTATIONS[0];
  }

  function dims() {
    return { w: 1, h: 1, cells: [[0, 0]], area: 1 };
  }

  function nextDistinctRot() { return 0; }

  function createGrid(cols, rows, name) {
    return { cols, rows, name, items: [] };
  }

  function itemAt(grid, x, y, ignoreUid = null) {
    if (!grid?.items) return null;
    for (const it of grid.items) {
      if (it.uid === ignoreUid) continue;
      if (it.x === x && it.y === y) return it;
    }
    return null;
  }

  function buildOccupancy(grid, ignoreUid = null) {
    const occ = new Uint8Array(grid.cols * grid.rows);
    for (const it of grid.items) {
      if (it.uid === ignoreUid) continue;
      if (it.y >= 0 && it.y < grid.rows && it.x >= 0 && it.x < grid.cols) occ[it.y * grid.cols + it.x] = 1;
    }
    return occ;
  }

  function canPlace(grid, x, y, _wOrDefId = 1, _hOrRot = 1, ignoreUid = null, occ = null) {
    if (!grid) return false;
    if (x < 0 || y < 0 || x >= grid.cols || y >= grid.rows) return false;
    const map = occ || buildOccupancy(grid, ignoreUid);
    return !map[y * grid.cols + x];
  }

  function findFirstFit(grid, defId, _preferRot = 0, ignoreUid = null) {
    const def = ITEMS[defId];
    if (!def || !grid) return null;
    const occ = buildOccupancy(grid, ignoreUid);
    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) {
        if (!occ[r * grid.cols + c]) return { x: c, y: r, rot: 0, rotated: false };
      }
    }
    return null;
  }

  function canFitQty(grid, defId, qty = 1, allowStack = true, requireRevealed = null) {
    if (!grid || !ITEMS[defId]) return false;
    let rem = Math.max(1, Math.floor(qty || 1));
    const maxS = maxStackOf(defId);
    if (allowStack) {
      for (const it of grid.items) {
        if (it.defId !== defId) continue;
        if (requireRevealed !== null && (it.revealed !== false) !== requireRevealed) continue;
        const room = maxS - entryQty(it);
        if (room > 0) {
          rem -= room;
          if (rem <= 0) return true;
        }
      }
    }
    const freeSlots = (grid.cols * grid.rows) - grid.items.length;
    return freeSlots * maxS >= rem;
  }

  function autoPlace(grid, item, allowStack = true) {
    if (!grid || !item || !ITEMS[item.defId]) return false;
    const totalQty = entryQty(item);
    const maxS = maxStackOf(item.defId);
    const itemRevealed = item.revealed !== false;
    if (!canFitQty(grid, item.defId, totalQty, allowStack, itemRevealed)) return false;

    let rem = totalQty;
    if (allowStack) {
      for (const ex of grid.items) {
        if (rem <= 0) break;
        if (ex.defId !== item.defId) continue;
        if ((ex.revealed !== false) !== itemRevealed) continue;
        const cur = entryQty(ex);
        const room = maxS - cur;
        if (room > 0) {
          const add = Math.min(room, rem);
          ex.qty = cur + add;
          rem -= add;
        }
      }
    }
    let firstChunk = true;
    while (rem > 0) {
      const fit = findFirstFit(grid, item.defId);
      if (!fit) return false;
      const chunk = Math.min(maxS, rem);
      const entry = {
        uid: (firstChunk && item.uid) ? item.uid : nextUid++,
        defId: item.defId,
        qty: chunk,
        x: fit.x,
        y: fit.y,
        rot: 0,
        rotated: false,
        revealed: itemRevealed
      };
      if (item.fromBase) entry.fromBase = true;
      grid.items.push(entry);
      rem -= chunk;
      firstChunk = false;
    }
    return true;
  }

  function removeItem(grid, uid) {
    if (!grid) return null;
    const idx = grid.items.findIndex(i => i.uid === uid);
    if (idx < 0) return null;
    return grid.items.splice(idx, 1)[0];
  }

  function consumeOne(grid, uid) {
    if (!grid) return null;
    const idx = grid.items.findIndex(i => i.uid === uid);
    if (idx < 0) return null;
    const it = grid.items[idx];
    const cur = entryQty(it);
    if (cur > 1) {
      it.qty = cur - 1;
      return { ...it, qty: 1 };
    }
    return grid.items.splice(idx, 1)[0];
  }

  function gridStats(grid) {
    if (!grid) return { used: 0, total: 0, count: 0, stacks: 0, value: 0, weight: 0 };
    let used = 0, count = 0, value = 0, weight = 0;
    for (const it of grid.items) {
      const def = ITEMS[it.defId];
      if (!def) continue;
      const q = entryQty(it);
      used += 1;
      count += q;
      value += (def.price || 0) * q;
      weight += (def.weight || 0) * q;
    }
    return { used, total: grid.cols * grid.rows, count, stacks: grid.items.length, value, weight };
  }

  // =========================================================================
  // 6. WORLD CONTAINERS, TRAILERS, CONSUMABLE QUICK BELT & REALISTIC WEIGHT
  // =========================================================================
  function createContainerObject(typeId, x = 0, y = 0, angle = 0, tableOverride = null, rand = Math.random) {
    const spec = CONTAINER_TYPES[typeId] || CONTAINER_TYPES.dumpster;
    if (spec.isWeaponCrate) {
      return {
        cid: nextContainerId++,
        type: spec.id,
        spec,
        grid: createGrid(0, 0, spec.name),
        x, y, angle,
        isWeaponCrate: true,
        inspected: false,
        opened: false,
        xpClaimed: false
      };
    }
    const grid = createGrid(spec.cols, spec.rows, spec.name);
    const tblKey = tableOverride || spec.lootTable;
    const tbl = SPAWN_TABLES[tblKey] || SPAWN_TABLES.cont_dumpster;
    const [minC, maxC] = spec.count || tbl.count || [2, 4];
    const target = minC + Math.floor(rand() * (maxC - minC + 1));
    let attempts = 0, placed = 0;
    while (placed < target && attempts++ < target * 6) {
      const defId = rollWeighted(tbl.pool, rand);
      const def = ITEMS[defId];
      if (!def) continue;
      if (autoPlace(grid, { uid: nextUid++, defId, qty: 1, rot: 0, revealed: false }, true)) placed++;
    }
    if (grid.items.length === 0) {
      for (const [id] of tbl.pool) {
        if (autoPlace(grid, { uid: nextUid++, defId: id, qty: 1, rot: 0, revealed: false }, true)) break;
      }
    }
    return {
      cid: nextContainerId++,
      type: spec.id,
      spec,
      grid,
      x, y, angle,
      inspected: false,
      opened: false,
      xpClaimed: false
    };
  }

  function createTrailerObject(typeId, x = 0, y = 0, angle = 0, prefill = true, rand = Math.random) {
    const spec = TRAILER_TYPES[typeId] || TRAILER_TYPES.utility;
    const grid = createGrid(spec.cols, spec.rows, spec.name);
    if (prefill && spec.lootTable) {
      const rolled = rollLandmarkLoot(spec.lootTable, rand);
      for (const item of rolled) autoPlace(grid, { ...item, qty: entryQty(item), revealed: false }, true);
    }
    return {
      tid: nextTrailerId++,
      type: spec.id,
      spec,
      grid,
      x, y, angle,
      odometer: 0,
      inspected: !prefill
    };
  }

  // Persistent 3-Slot Base Garage Trailer Bay (2nd Stash + Sortie Towing Persistence!)
  function createTrailerBay() {
    return { maxSlots: GARAGE_TRAILER_SLOTS, selectedSlot: null, slots: Array.from({ length: GARAGE_TRAILER_SLOTS }, () => null) };
  }

  function cleanSavedTrailer(raw, legacyMap = null) {
    if (!raw || typeof raw !== 'object') return null;
    const typeId = Object.hasOwn(TRAILER_TYPES, raw.type) ? raw.type : null;
    if (!typeId) return null;
    const spec = TRAILER_TYPES[typeId];
    const uid = Number.isFinite(raw.uid) && raw.uid >= 1 ? Math.floor(raw.uid) : nextTrailerId++;
    if (uid >= nextTrailerId) nextTrailerId = uid + 1;
    const grid = createGrid(spec.cols, spec.rows, spec.name);
    const list = Array.isArray(raw.items) ? raw.items : [];
    for (const entry of list) {
      const defId = ITEMS[entry?.defId] ? entry.defId : (legacyMap?.[entry?.defId] || null);
      if (!defId || !ITEMS[defId]) continue;
      const itemUid = Number.isFinite(entry.uid) && entry.uid >= 1 ? Math.floor(entry.uid) : nextUid++;
      if (itemUid >= nextUid) nextUid = itemUid + 1;
      const qty = Math.min(maxStackOf(defId), entryQty(entry));
      const x = Number.isFinite(entry.x) ? Math.floor(entry.x) : -1;
      const y = Number.isFinite(entry.y) ? Math.floor(entry.y) : -1;
      if (x >= 0 && y >= 0 && canPlace(grid, x, y, defId, 0)) {
        grid.items.push({ uid: itemUid, defId, qty, x, y, rot: 0, rotated: false, fromBase: true, revealed: true });
      } else {
        autoPlace(grid, { uid: itemUid, defId, qty, rot: 0, fromBase: true, revealed: true }, true);
      }
    }
    return { uid, type: spec.id, cols: spec.cols, rows: spec.rows, name: spec.name, items: grid.items };
  }

  function cleanTrailerBay(raw, legacyMap = null) {
    const bay = createTrailerBay();
    const rawSlots = Array.isArray(raw?.slots) ? raw.slots : [];
    for (let i = 0; i < GARAGE_TRAILER_SLOTS; i++) {
      bay.slots[i] = cleanSavedTrailer(rawSlots[i], legacyMap);
    }
    const sel = Number.isInteger(raw?.selectedSlot) ? raw.selectedSlot : null;
    bay.selectedSlot = (sel !== null && sel >= 0 && sel < GARAGE_TRAILER_SLOTS && bay.slots[sel]) ? sel : null;
    return bay;
  }

  function cloneTrailerBay(bay) {
    const clean = cleanTrailerBay(bay);
    return {
      maxSlots: GARAGE_TRAILER_SLOTS,
      selectedSlot: clean.selectedSlot,
      slots: clean.slots.map(s => s ? {
        uid: s.uid, type: s.type, cols: s.cols, rows: s.rows, name: s.name,
        items: s.items.map(it => ({ ...it, qty: entryQty(it), fromBase: true, revealed: true }))
      } : null)
    };
  }

  function serializeTrailerForBay(tr, existingUid = null) {
    if (!tr) return null;
    const spec = TRAILER_TYPES[tr.type] || tr.spec || TRAILER_TYPES.micro;
    const uid = Number.isFinite(existingUid) && existingUid >= 1 ? Math.floor(existingUid)
      : (Number.isFinite(tr.garageUid) && tr.garageUid >= 1 ? Math.floor(tr.garageUid) : nextTrailerId++);
    if (uid >= nextTrailerId) nextTrailerId = uid + 1;
    const items = (tr.grid?.items || []).map(it => ({
      uid: it.uid || nextUid++,
      defId: it.defId,
      qty: entryQty(it),
      x: it.x,
      y: it.y,
      rot: 0,
      rotated: false,
      fromBase: true,
      revealed: true
    }));
    return { uid, type: spec.id, cols: spec.cols, rows: spec.rows, name: spec.name, items };
  }

  function createTrailerFromSaved(saved, x = 0, y = 0, angle = 0) {
    const cleaned = cleanSavedTrailer(saved);
    if (!cleaned) return null;
    const spec = TRAILER_TYPES[cleaned.type] || TRAILER_TYPES.micro;
    const grid = { cols: spec.cols, rows: spec.rows, name: spec.name, items: cleaned.items.map(it => ({ ...it, qty: entryQty(it), fromBase: true, revealed: true })) };
    return {
      tid: nextTrailerId++,
      garageUid: cleaned.uid,
      type: spec.id,
      spec,
      grid,
      x, y, angle,
      odometer: 0,
      inspected: true
    };
  }

  function trailerBayStats(bay) {
    const b = cleanTrailerBay(bay);
    let count = 0, totalItems = 0;
    for (const s of b.slots) {
      if (!s) continue;
      count++;
      for (const it of s.items) totalItems += entryQty(it);
    }
    return {
      count,
      maxSlots: GARAGE_TRAILER_SLOTS,
      selectedSlot: b.selectedSlot,
      selected: b.selectedSlot !== null ? b.slots[b.selectedSlot] : null,
      totalItems
    };
  }

  // Dedicated Consumable-Only Quick Belt (4 slots default, upgradeable up to 9 slots; stackable!)
  function isConsumable(defId) {
    return !!(ITEMS[defId]?.use);
  }

  function createBelt(maxSlots = 4) {
    const n = Math.max(4, Math.min(9, Math.floor(maxSlots || 4)));
    return { maxSlots: n, slots: Array.from({ length: n }, () => null) };
  }

  function ensureBelt(inv, maxSlots = null) {
    if (!inv) return createBelt(maxSlots || 4);
    if (!inv.belt) inv.belt = createBelt(maxSlots || 4);
    if (maxSlots != null) {
      const target = Math.max(4, Math.min(9, Math.floor(maxSlots)));
      while (inv.belt.slots.length < target) inv.belt.slots.push(null);
      if (inv.belt.slots.length > target) inv.belt.slots.length = target;
      inv.belt.maxSlots = target;
    }
    return inv.belt;
  }

  function equipBelt(inv, slotIdx, item) {
    const belt = ensureBelt(inv);
    if (!item || !isConsumable(item.defId)) return { ok: false, reason: '퀵 벨트에는 소모품만 넣을 수 있습니다.' };
    if (slotIdx < 0 || slotIdx >= belt.maxSlots) return { ok: false, reason: '유효하지 않은 퀵 벨트 번호입니다.' };
    const prev = belt.slots[slotIdx];
    const q = Math.min(maxStackOf(item.defId), entryQty(item));
    belt.slots[slotIdx] = { uid: item.uid || nextUid++, defId: item.defId, qty: q, revealed: true };
    return { ok: true, replaced: prev };
  }

  function findEmptyBeltSlot(inv) {
    const belt = ensureBelt(inv);
    return belt.slots.findIndex(s => !s);
  }

  function removeBelt(inv, slotIdx) {
    const belt = ensureBelt(inv);
    if (slotIdx < 0 || slotIdx >= belt.maxSlots || !belt.slots[slotIdx]) return null;
    const item = belt.slots[slotIdx];
    belt.slots[slotIdx] = null;
    return item;
  }

  function consumeBeltOne(inv, slotIdx) {
    const belt = ensureBelt(inv);
    if (slotIdx < 0 || slotIdx >= belt.maxSlots || !belt.slots[slotIdx]) return null;
    const entry = belt.slots[slotIdx];
    const cur = entryQty(entry);
    if (cur > 1) {
      entry.qty = cur - 1;
      return { ...entry, qty: 1 };
    }
    belt.slots[slotIdx] = null;
    return entry;
  }

  function beltStats(inv) {
    const belt = ensureBelt(inv);
    let used = 0, count = 0, value = 0, weight = 0;
    for (const s of belt.slots) {
      if (!s) continue;
      const def = ITEMS[s.defId];
      if (!def) continue;
      const q = entryQty(s);
      used++;
      count += q;
      value += (def.price || 0) * q;
      weight += (def.weight || 0) * q;
    }
    return { used, total: belt.maxSlots, count, value, weight };
  }

  function createInventory(chassisTier = 1, defaultBag = false, beltSlots = 4) {
    const safeCols = chassisTier >= 3 ? 3 : 2;
    const safeRows = chassisTier >= 2 ? 2 : 1;
    return {
      chassisTier: Math.max(1, Math.min(3, Math.floor(chassisTier || 1))),
      trailer: defaultBag ? createTrailerObject('utility', 0, 0, 0, false) : null,
      safe: createGrid(safeCols, safeRows, '차체 안전 금고'),
      belt: createBelt(beltSlots)
    };
  }

  // Persistent 200-Slot Base Stash (10×20 = 200 slots, 1×1 stackable!)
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
      const qty = Math.min(maxStackOf(defId), entryQty(entry));
      const x = Number.isFinite(entry.x) ? Math.floor(entry.x) : -1;
      const y = Number.isFinite(entry.y) ? Math.floor(entry.y) : -1;
      if (x >= 0 && y >= 0 && canPlace(stash, x, y, defId, 0)) {
        stash.items.push({ uid, defId, qty, x, y, rot: 0, rotated: false, revealed: true });
      } else {
        autoPlace(stash, { uid, defId, qty, rot: 0, revealed: true }, true);
      }
    }
    return stash;
  }

  function cloneStash(stash) {
    return { ...stash, items: stash.items.map(it => ({ ...it, qty: entryQty(it), revealed: true })) };
  }

  function countInGrid(grid, defId = null) {
    if (!grid?.items) return 0;
    let n = 0;
    for (const it of grid.items) {
      if (!defId || it.defId === defId) n += entryQty(it);
    }
    return n;
  }

  function countsInGrid(grid) {
    const map = {};
    if (!grid?.items) return map;
    for (const it of grid.items) map[it.defId] = (map[it.defId] || 0) + entryQty(it);
    return map;
  }

  function removeByDefId(grid, defId, count = 1) {
    if (!grid?.items || count <= 0) return 0;
    let removed = 0;
    for (let i = grid.items.length - 1; i >= 0 && removed < count; i--) {
      const it = grid.items[i];
      if (it.defId === defId) {
        const cur = entryQty(it);
        const take = Math.min(cur, count - removed);
        if (cur - take <= 0) grid.items.splice(i, 1);
        else it.qty = cur - take;
        removed += take;
      }
    }
    return removed;
  }

  const RARITY_RANK = { legendary: 5, epic: 4, rare: 3, uncommon: 2, common: 1 };
  function sortGrid(grid) {
    if (!grid?.items?.length) return true;
    const backup = grid.items.map(it => ({ ...it }));
    const totals = new Map();
    const unrevealed = [];
    for (const it of backup) {
      if (!ITEMS[it.defId]) continue;
      if (it.revealed === false) { unrevealed.push({ ...it }); continue; }
      const cur = totals.get(it.defId) || { defId: it.defId, qty: 0, fromBase: !!it.fromBase, uid: it.uid };
      cur.qty += entryQty(it);
      totals.set(it.defId, cur);
    }
    const sortedDefs = Array.from(totals.values()).sort((a, b) => {
      const da = ITEMS[a.defId], db = ITEMS[b.defId];
      return (RARITY_RANK[db.rarity] - RARITY_RANK[da.rarity])
        || (db.price - da.price)
        || a.defId.localeCompare(b.defId);
    });
    grid.items = [];
    for (const entry of sortedDefs) {
      if (!autoPlace(grid, { uid: entry.uid, defId: entry.defId, qty: entry.qty, fromBase: entry.fromBase, revealed: true }, true)) {
        grid.items = backup;
        return false;
      }
    }
    for (const ur of unrevealed) {
      if (!autoPlace(grid, { ...ur, revealed: false }, false)) {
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
    if (!inv || !item || !ITEMS[item.defId]) return null;
    const cleanItem = { ...item, qty: entryQty(item), rot: 0, rotated: false, revealed: true };
    const maxS = maxStackOf(cleanItem.defId);
    const bag = activeBagGrid(inv);
    if (bag) {
      const roomBag = bag.items.filter(ex => ex.defId === cleanItem.defId).reduce((s, ex) => s + (maxS - entryQty(ex)), 0);
      if (roomBag >= cleanItem.qty && autoPlace(bag, cleanItem, true)) return 'bag';
    }
    if (isConsumable(cleanItem.defId)) {
      const belt = ensureBelt(inv);
      const bMatch = belt.slots.find(s => s && s.defId === cleanItem.defId && entryQty(s) + cleanItem.qty <= maxS);
      if (bMatch) {
        bMatch.qty = entryQty(bMatch) + cleanItem.qty;
        return 'belt';
      }
    }
    if (inv.safe) {
      const roomSafe = inv.safe.items.filter(ex => ex.defId === cleanItem.defId).reduce((s, ex) => s + (maxS - entryQty(ex)), 0);
      if (roomSafe >= cleanItem.qty && autoPlace(inv.safe, cleanItem, true)) return 'safe';
    }
    if (bag && autoPlace(bag, cleanItem, true)) return 'bag';
    if (isConsumable(cleanItem.defId)) {
      const bIdx = findEmptyBeltSlot(inv);
      if (bIdx >= 0) {
        equipBelt(inv, bIdx, cleanItem);
        return 'belt';
      }
    }
    if (autoPlace(inv.safe, cleanItem, true)) return 'safe';
    return null;
  }

  // Realistic Armored Vehicle Weight Capacity & Speed Penalty
  const CHASSIS_FREE_KG = [120, 180, 260];
  function speedPenaltyInfo(inv, ignorePenalty = false, chassisTier = null) {
    const tier = Math.max(1, Math.min(3, Math.floor(chassisTier || inv?.chassisTier || 1)));
    const freeKg = CHASSIS_FREE_KG[tier - 1] || 150;
    const bagSt = gridStats(activeBagGrid(inv));
    const safeSt = gridStats(inv?.safe);
    const beltSt = beltStats(inv);
    const totalKg = bagSt.weight + safeSt.weight + beltSt.weight;
    const excessKg = Math.max(0, totalKg - freeKg);
    const trailerDrag = inv?.trailer ? inv.trailer.spec.speedPenalty : 0;
    const weightDrag = Math.min(0.36, excessKg * 0.0012);
    const rawTotal = Math.min(0.46, trailerDrag + weightDrag);
    return {
      totalKg,
      freeKg,
      excessKg,
      overloaded: excessKg > 0,
      trailerDrag,
      weightDrag,
      totalDrag: ignorePenalty ? 0 : rawTotal,
      mult: ignorePenalty ? 1 : Math.max(0.54, 1 - rawTotal)
    };
  }

  // Returns fixed-length array of Quick Belt slots (length = 4..9), each { slot, uid, defId, qty, def } or null!
  function quickConsumables(inv) {
    const belt = ensureBelt(inv);
    return belt.slots.map((entry, idx) => {
      if (!entry) return null;
      const def = ITEMS[entry.defId];
      if (!def?.use) return null;
      return { slot: idx, uid: entry.uid, defId: entry.defId, qty: entryQty(entry), def, source: 'belt' };
    });
  }

  // =========================================================================
  // 7. CRISP SVG ITEM ILLUSTRATIONS (All Original + 30+ New Urban Items!)
  // =========================================================================
  function itemSvg(def) {
    const col = RARITIES[def.rarity].color;
    let body = '';
    switch (def.icon) {
      // --- Consumables & Medical ---
      case 'con_plate':
        body = `<rect x="8" y="16" width="48" height="32" rx="3" fill="#46515e" stroke="${col}" stroke-width="2.4"/><path d="M14 22h36M14 42h36" stroke="#8ea1b5" stroke-width="1.8"/><circle cx="14" cy="22" r="2.2" fill="#e6eff7"/><circle cx="50" cy="22" r="2.2" fill="#e6eff7"/><circle cx="14" cy="42" r="2.2" fill="#e6eff7"/><circle cx="50" cy="42" r="2.2" fill="#e6eff7"/><path d="M26 32h12M32 26v12" stroke="#7dffbe" stroke-width="3.2" stroke-linecap="round"/>`; break;
      case 'con_flare_ex':
        body = `<rect x="24" y="18" width="16" height="36" rx="3" fill="#1d5940" stroke="#7dffbe" stroke-width="2.2"/><rect x="26" y="12" width="12" height="7" rx="1.5" fill="#d8ffe9"/><path d="M32 4l4 8h-8z" fill="#52ffa8"/><circle cx="32" cy="11" r="6" fill="#52ffa8" fill-opacity=".45"/><path d="M24 32h16M24 40h16" stroke="#ffe182" stroke-width="2.4"/>`; break;
      case 'con_flare_st':
        body = `<rect x="24" y="18" width="16" height="36" rx="3" fill="#7a1e2e" stroke="#ff7a8f" stroke-width="2.2"/><rect x="26" y="12" width="12" height="7" rx="1.5" fill="#ffe2e6"/><path d="M32 4l5 8H27z" fill="#ff3658"/><circle cx="32" cy="11" r="6" fill="#ff3658" fill-opacity=".45"/><path d="M24 34h16" stroke="#ffcb6b" stroke-width="2.8"/>`; break;
      case 'con_reroll':
        body = `<rect x="12" y="12" width="40" height="40" rx="8" fill="#182a3c" stroke="${col}" stroke-width="2.4"/><path d="M44 26a13 13 0 0 0-23-4M20 38a13 13 0 0 0 23 4" fill="none" stroke="${col}" stroke-width="3.2" stroke-linecap="round"/><path d="M44 17v10h-10M20 47V37h10" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`; break;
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

      // --- Food & Groceries ---
      case 'food_bar':
        body = `<rect x="12" y="22" width="40" height="20" rx="3" fill="#6b3d24" stroke="#f0b86e" stroke-width="2"/><path d="M22 22v20M42 22v20" stroke="#d9904c" stroke-width="2"/><path d="M26 32h12" stroke="#ffe7a6" stroke-width="3"/>`; break;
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
      case 'food_coffee':
        body = `<rect x="18" y="14" width="28" height="36" rx="4" fill="#593524" stroke="#d9a66c" stroke-width="2.2"/><ellipse cx="32" cy="16" rx="14" ry="3.5" fill="#d9a66c"/><circle cx="32" cy="34" r="7" fill="#2b170e" stroke="#f0c88a" stroke-width="1.6"/>`; break;
      case 'food_wine':
        body = `<path d="M28 8h8v14l6 8v24H22V30l6-8z" fill="#4a1628" stroke="#c96b8c" stroke-width="2"/><rect x="24" y="32" width="16" height="12" fill="#f0e4c8"/><path d="M27 38h10" stroke="#7a1e38" stroke-width="2"/>`; break;
      case 'food_oil':
        body = `<rect x="16" y="16" width="32" height="38" rx="5" fill="#d49b2a" stroke="#ffe18c" stroke-width="2"/><rect x="24" y="10" width="16" height="6" rx="2" fill="#c94638"/><rect x="20" y="28" width="24" height="14" fill="#fff2c2" fill-opacity=".6"/>`; break;
      case 'food_soda':
        body = `<rect x="8" y="18" width="48" height="30" rx="3" fill="#2a4d75" stroke="#8cc8ff" stroke-width="2"/><circle cx="20" cy="28" r="5" fill="#ff5a66"/><circle cx="32" cy="28" r="5" fill="#ff5a66"/><circle cx="44" cy="28" r="5" fill="#ff5a66"/><rect x="12" y="36" width="40" height="8" fill="#dcecff" fill-opacity=".75"/>`; break;
      case 'food_rice':
        body = `<path d="M16 14h32l4 38H12z" fill="#cbb791" stroke="#f0e1c2" stroke-width="2.2"/><path d="M22 14l4-6h12l4 6" fill="#a89068"/><circle cx="32" cy="33" r="9" fill="#8c3b2e"/><text x="32" y="37" text-anchor="middle" fill="#fff5d6" font-size="11" font-weight="900">米</text>`; break;
      case 'food_spice':
        body = `<rect x="10" y="30" width="24" height="18" rx="3" fill="#8a4b28" stroke="#e6b078" stroke-width="2"/><rect x="30" y="16" width="24" height="18" rx="3" fill="#a83632" stroke="#f0a098" stroke-width="2"/><circle cx="22" cy="39" r="4" fill="#ffe084"/><circle cx="42" cy="25" r="4" fill="#98f0a4"/>`; break;
      case 'food_pan':
        body = `<circle cx="26" cy="32" r="15" fill="#2b313a" stroke="#9aa8ba" stroke-width="2.4"/><circle cx="26" cy="32" r="10" fill="#1b2026"/><path d="M40 32h18" stroke="#7d8a9c" stroke-width="5" stroke-linecap="round"/>`; break;

      // --- Appliances ---
      case 'app_fridge':
        body = `<rect x="12" y="8" width="40" height="48" rx="3" fill="#cfd9e3" stroke="${col}" stroke-width="2.4"/><path d="M32 8v48M12 36h40" stroke="#5d6e82" stroke-width="2"/><path d="M27 16v14M37 16v14M27 40v10M37 40v10" stroke="#3c4c5e" stroke-width="2.5" stroke-linecap="round"/>`; break;
      case 'app_washer':
        body = `<rect x="12" y="10" width="40" height="44" rx="4" fill="#d2dce6" stroke="${col}" stroke-width="2.2"/><rect x="12" y="10" width="40" height="10" fill="#9fb0c2"/><circle cx="32" cy="36" r="12" fill="#24384a" stroke="#6d8399" stroke-width="3"/><circle cx="32" cy="36" r="6" fill="#5cb2ff" fill-opacity=".45"/>`; break;
      case 'app_ac':
        body = `<rect x="8" y="16" width="48" height="32" rx="3" fill="#bfc8d2" stroke="${col}" stroke-width="2.2"/><circle cx="24" cy="32" r="11" fill="#2c3540" stroke="#647488" stroke-width="2"/><path d="M16 32h16M24 24v16" stroke="#9ab0c7" stroke-width="2"/><path d="M40 22h11M40 28h11M40 34h11M40 40h11" stroke="#4f5f73" stroke-width="2.2"/>`; break;
      case 'app_gen':
        body = `<rect x="8" y="18" width="48" height="30" rx="4" fill="#c94632" stroke="#ffd278" stroke-width="2.4"/><rect x="14" y="24" width="22" height="18" rx="2" fill="#2c333d"/><path d="M44 23l-5 9h5l-2 9 7-10h-5z" fill="#ffe166"/>`; break;
      case 'app_tv':
        body = `<rect x="6" y="14" width="52" height="28" rx="2" fill="#182230" stroke="${col}" stroke-width="2.4"/><path d="M12 20l14 14M26 20l8 8" stroke="#62b4ff" stroke-width="2" stroke-opacity=".45"/><path d="M24 42h16v6H20v4h24v-4h-4" fill="#58677a"/>`; break;
      case 'app_micro':
        body = `<rect x="10" y="18" width="44" height="28" rx="3" fill="#cbd5e0" stroke="#6e7e91" stroke-width="2.2"/><rect x="14" y="22" width="26" height="20" rx="2" fill="#1d2733"/><circle cx="47" cy="27" r="3" fill="#465668"/><circle cx="47" cy="37" r="3" fill="#e89a42"/>`; break;
      case 'app_cooker':
        body = `<ellipse cx="32" cy="36" rx="18" ry="15" fill="#d8dfe8" stroke="#6c7d91" stroke-width="2.2"/><ellipse cx="32" cy="24" rx="14" ry="5" fill="#495768"/><rect x="25" y="34" width="14" height="6" rx="1.5" fill="#1e2a36"/><circle cx="32" cy="37" r="2" fill="#5fe397"/>`; break;
      case 'app_vac':
        body = `<ellipse cx="40" cy="44" rx="13" ry="10" fill="#c9463c" stroke="#f0a098" stroke-width="2"/><path d="M28 42C16 42 16 14 24 14h10" fill="none" stroke="#9eb0c4" stroke-width="4" stroke-linecap="round"/><rect x="28" y="11" width="14" height="6" rx="2" fill="#4e5c6e"/>`; break;
      case 'app_fan':
        body = `<circle cx="32" cy="22" r="14" fill="#2a3848" stroke="#8fb8d8" stroke-width="2.2"/><path d="M32 11v22M21 22h22" stroke="#cfe8ff" stroke-width="2"/><path d="M32 36v16M20 52h24" stroke="#8898ab" stroke-width="4" stroke-linecap="round"/>`; break;

      // --- Tools ---
      case 'tool_driver':
        body = `<rect x="26" y="10" width="12" height="18" rx="3" fill="#d94c3d" stroke="#ffb0a6" stroke-width="2"/><path d="M32 28v24M29 52h6" stroke="#cfd8e3" stroke-width="3.2" stroke-linecap="round"/>`; break;
      case 'tool_wrench':
        body = `<path d="M18 14h24v10H28v28H18z" fill="#c44438" stroke="#f2a696" stroke-width="2"/><rect x="34" y="12" width="12" height="14" rx="2" fill="#8b9bae"/>`; break;
      case 'tool_crowbar':
        body = `<path d="M38 10v34c0 6-6 10-14 10H14" fill="none" stroke="#c94c3c" stroke-width="6" stroke-linecap="round"/><path d="M38 10l8 6" stroke="#a6b6c8" stroke-width="4" stroke-linecap="round"/>`; break;
      case 'tool_saw':
        body = `<path d="M10 34l32-16 8 10-32 16z" fill="#9fb0c4" stroke="#e4eef8" stroke-width="1.8"/><rect x="40" y="14" width="14" height="16" rx="3" fill="#a86432" stroke="#f0be8a" stroke-width="2"/>`; break;
      case 'tool_drill':
        body = `<rect x="12" y="16" width="32" height="14" rx="3" fill="#d99626" stroke="#ffe08c" stroke-width="2"/><path d="M44 23h14" stroke="#cfd8e3" stroke-width="3.5" stroke-linecap="round"/><rect x="24" y="30" width="10" height="18" rx="2" fill="#35404e"/><rect x="20" y="45" width="18" height="7" rx="2" fill="#1e2630"/>`; break;
      case 'tool_hammer':
        body = `<rect x="12" y="12" width="40" height="14" rx="3" fill="#4f5d6e" stroke="#b6c6d8" stroke-width="2.2"/><rect x="28" y="26" width="8" height="28" rx="2" fill="#a8703c" stroke="#e6be8c" stroke-width="1.8"/>`; break;
      case 'tool_cutter':
        body = `<path d="M10 26l20 6-20 6" fill="none" stroke="#d44a3d" stroke-width="5" stroke-linecap="round"/><path d="M30 32l24-8M30 32l24 8" stroke="#a8b8c8" stroke-width="4" stroke-linecap="round"/>`; break;
      case 'tool_welder':
        body = `<rect x="12" y="16" width="40" height="34" rx="4" fill="#c98026" stroke="${col}" stroke-width="2.2"/><rect x="18" y="22" width="14" height="10" fill="#18222e"/><circle cx="42" cy="27" r="4" fill="#323d4a"/><path d="M22 40h20" stroke="#7ceeff" stroke-width="3"/>`; break;

      // --- Metal Hardware ---
      case 'met_bolts':
        body = `<rect x="16" y="16" width="32" height="34" rx="4" fill="#465260" stroke="#a4b4c6" stroke-width="2"/><polygon points="26,26 32,23 38,26 38,32 32,35 26,32" fill="#cfd8e3"/><circle cx="32" cy="29" r="2.2" fill="#232c36"/>`; break;
      case 'met_pipe':
        body = `<path d="M20 10v34h30" fill="none" stroke="#7d8f9e" stroke-width="10" stroke-linecap="square"/><path d="M20 10v34h30" fill="none" stroke="#b6c8d6" stroke-width="3"/>`; break;
      case 'met_copper':
        body = `<circle cx="32" cy="32" r="18" fill="none" stroke="#c96b3b" stroke-width="9"/><circle cx="32" cy="32" r="18" fill="none" stroke="#f2a672" stroke-width="2.5"/>`; break;
      case 'met_valve':
        body = `<circle cx="32" cy="32" r="18" fill="none" stroke="#c93c3c" stroke-width="5"/><path d="M32 14v36M14 32h36" stroke="#d95858" stroke-width="4"/><circle cx="32" cy="32" r="5" fill="#9fb0c2"/>`; break;
      case 'met_rebar':
        body = `<path d="M8 22h48M8 32h48M8 42h48" stroke="#6e7c8c" stroke-width="4.5" stroke-linecap="round"/><path d="M22 18v28M42 18v28" stroke="#d99a42" stroke-width="2.5"/>`; break;
      case 'met_bracket':
        body = `<path d="M14 14v34h36V14" fill="none" stroke="#5c7694" stroke-width="10" stroke-linejoin="miter"/><path d="M14 14v34h36V14" fill="none" stroke="#9ec4e8" stroke-width="2.5"/>`; break;
      case 'met_gear':
        body = `<circle cx="32" cy="32" r="15" fill="#526275" stroke="${col}" stroke-width="3.5" stroke-dasharray="6 4"/><circle cx="32" cy="32" r="6" fill="#161d28" stroke="#c4d4e4" stroke-width="2"/>`; break;
      case 'met_engine':
        body = `<rect x="10" y="18" width="44" height="30" rx="4" fill="#46515e" stroke="${col}" stroke-width="2.4"/><rect x="16" y="12" width="10" height="8" fill="#7c8c9e"/><rect x="38" y="12" width="10" height="8" fill="#7c8c9e"/><circle cx="24" cy="33" r="6" fill="#232c38" stroke="#a8b8c8" stroke-width="2"/><circle cx="40" cy="33" r="6" fill="#232c38" stroke="#a8b8c8" stroke-width="2"/>`; break;

      // --- Authentic Internal Salvage Components ---
      case 'comp_sheet':
        body = `<path d="M8 18h44l4 26H12z" fill="#6c7987" stroke="${col}" stroke-width="2.2"/><path d="M14 24h34M16 38h32" stroke="#b7c6d4" stroke-width="1.8"/><circle cx="16" cy="24" r="1.8" fill="#1e252e"/><circle cx="46" cy="24" r="1.8" fill="#1e252e"/><circle cx="18" cy="38" r="1.8" fill="#1e252e"/><circle cx="48" cy="38" r="1.8" fill="#1e252e"/>`; break;
      case 'comp_wire':
        body = `<circle cx="32" cy="32" r="17" fill="none" stroke="#c96f32" stroke-width="7"/><circle cx="32" cy="32" r="17" fill="none" stroke="#f0a868" stroke-width="2"/><circle cx="32" cy="32" r="8" fill="#252c36" stroke="${col}" stroke-width="2"/><path d="M44 42l10 8" stroke="#c96f32" stroke-width="3.5" stroke-linecap="round"/>`; break;
      case 'comp_alum':
        body = `<path d="M10 24h36c6 0 8 4 8 8s-2 8-8 8H18" fill="none" stroke="#b8c9d6" stroke-width="7" stroke-linecap="round"/><path d="M10 24h36c6 0 8 4 8 8s-2 8-8 8H18" fill="none" stroke="#eef6fc" stroke-width="2" stroke-linecap="round"/>`; break;
      case 'comp_pcb':
        body = `<rect x="12" y="12" width="40" height="40" rx="3" fill="#1c5438" stroke="${col}" stroke-width="2.2"/><rect x="22" y="22" width="16" height="16" fill="#202630" stroke="#9ab0c4" stroke-width="1.5"/><path d="M12 20h10M12 32h10M38 26h14M30 12v10M30 38v14" stroke="#f0c862" stroke-width="2"/>`; break;
      case 'comp_gear':
        body = `<circle cx="32" cy="32" r="16" fill="#5e6b78" stroke="${col}" stroke-width="2.2"/><path d="M32 10v44M10 32h44M17 17l30 30M47 17L17 47" stroke="#9fb0c2" stroke-width="4.5"/><circle cx="32" cy="32" r="11" fill="#46525e" stroke="#d0dce8" stroke-width="1.8"/><circle cx="32" cy="32" r="4.5" fill="#181f28"/>`; break;
      case 'comp_motor':
        body = `<rect x="12" y="18" width="34" height="28" rx="5" fill="#3a4452" stroke="${col}" stroke-width="2.2"/><rect x="20" y="22" width="18" height="20" fill="#b8642c" stroke="#f0a868" stroke-width="1.6"/><path d="M46 28h10v8H46z" fill="#9fb0c2"/><path d="M24 22v20M29 22v20M34 22v20" stroke="#6b3412" stroke-width="1.6"/>`; break;
      case 'comp_cap':
        body = `<rect x="18" y="14" width="28" height="34" rx="5" fill="#213b61" stroke="${col}" stroke-width="2.2"/><rect x="18" y="20" width="28" height="7" fill="#5cb2ff" fill-opacity=".45"/><path d="M26 48v10M38 48v10" stroke="#dce8f5" stroke-width="3" stroke-linecap="round"/><path d="M33 25l-5 8h4l-2 7 6-8h-4z" fill="#ffe878"/>`; break;

      // --- Tactical, Electronics & Valuables ---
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
      case 'gun_frame':
        body = `<rect x="8" y="20" width="48" height="22" rx="3" fill="#2d3a46" stroke="${col}" stroke-width="2.4"/><path d="M14 26h26v10H14zM40 28h12v6H40zM20 42l-4 10h10l3-10" fill="#465768" stroke="#c8d8e6" stroke-width="1.6"/><circle cx="22" cy="31" r="2.6" fill="#5fe397"/>`; break;
      case 'gun_barrel':
        body = `<rect x="6" y="26" width="52" height="12" rx="2.5" fill="#253445" stroke="${col}" stroke-width="2.4"/><path d="M14 22v20M26 22v20M38 22v20M50 24v16" stroke="#7cc6ff" stroke-width="2.2"/><rect x="48" y="23" width="10" height="18" rx="2" fill="#18222e" stroke="#e2f2ff" stroke-width="1.8"/>`; break;
      case 'gun_core':
        body = `<polygon points="32,8 54,20 54,44 32,56 10,44 10,20" fill="#281e3b" stroke="${col}" stroke-width="2.5"/><circle cx="32" cy="32" r="11" fill="#161124" stroke="#e2baff" stroke-width="2.2"/><circle cx="32" cy="32" r="5.5" fill="#c88aff"/><path d="M32 13v8M32 43v8M16 23l7 4M41 37l7 4M48 23l-7 4M23 37l-7 4" stroke="#ffd8ff" stroke-width="1.8"/>`; break;
      case 'gun_proto':
        body = `<rect x="10" y="10" width="44" height="44" rx="6" fill="#30240e" stroke="#ffc64a" stroke-width="2.6"/><polygon points="32,16 46,32 32,48 18,32" fill="#ffc64a" fill-opacity=".28" stroke="#fff0a6" stroke-width="2.2"/><circle cx="32" cy="32" r="6" fill="#fff5c0"/><path d="M14 14l6 6M50 14l-6 6M14 50l6-6M50 50l-6-6" stroke="#ffc64a" stroke-width="2.4"/>`; break;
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
      // --- Coastline Seafood & Fishing/Maritime Icons ---
      case 'sea_anchovy':
        body = `<rect x="12" y="14" width="40" height="36" rx="5" fill="#2c4e6b" stroke="#9be2ff" stroke-width="2"/><path d="M20 26c6-4 14-4 20 0l6-3v6l-6-3c-6 4-14 4-20 0z" fill="#c9e2f0"/><path d="M18 39c6-4 14-4 20 0l6-3v6l-6-3c-6 4-14 4-20 0z" fill="#a8c9de"/>`; break;
      case 'sea_squid':
        body = `<path d="M32 10l12 18-5 8H25l-5-8z" fill="#e6c8b8" stroke="#ffb899" stroke-width="2"/><path d="M24 36l-4 16M29 36l-1 17M35 36l1 17M40 36l4 16" stroke="#d9a896" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="30" r="2" fill="#182028"/><circle cx="36" cy="30" r="2" fill="#182028"/>`; break;
      case 'sea_mackerel':
        body = `<path d="M10 32c10-12 28-12 38 0l8-8v16l-8-8c-10 12-28 12-38 0z" fill="#3a6b8c" stroke="#9ee0ff" stroke-width="2.2"/><path d="M22 25l4 5M28 24l4 6M34 25l4 5" stroke="#183247" stroke-width="2.4"/><circle cx="18" cy="30" r="2.3" fill="#ffffff"/><circle cx="18" cy="30" r="1.1" fill="#0d1520"/>`; break;
      case 'sea_urchin':
        body = `<rect x="14" y="16" width="36" height="34" rx="5" fill="#2c2420" stroke="${col}" stroke-width="2.2"/><circle cx="32" cy="33" r="11" fill="#ff9e2c" stroke="#ffe084" stroke-width="2"/><circle cx="27" cy="31" r="3" fill="#ffd264"/><circle cx="36" cy="35" r="3" fill="#ffd264"/>`; break;
      case 'sea_flounder':
        body = `<ellipse cx="30" cy="32" rx="20" ry="13" fill="#7a6852" stroke="#d9c6a3" stroke-width="2.2"/><path d="M48 32l10-9v18z" fill="#5e4e3c" stroke="#d9c6a3" stroke-width="1.8"/><circle cx="19" cy="28" r="2.2" fill="#fff"/><circle cx="19" cy="35" r="2.2" fill="#fff"/><circle cx="33" cy="29" r="3" fill="#4f4030"/>`; break;
      case 'sea_crab':
        body = `<rect x="10" y="16" width="44" height="34" rx="4" fill="#d4e6f2" stroke="${col}" stroke-width="2.2"/><ellipse cx="32" cy="34" rx="11" ry="8" fill="#e84a38" stroke="#ffb0a0" stroke-width="1.8"/><path d="M21 30l-7-6M21 36l-8 4M43 30l7-6M43 36l8 4" stroke="#e84a38" stroke-width="3" stroke-linecap="round"/>`; break;
      case 'sea_tuna':
        body = `<path d="M6 32c12-14 32-14 44 0l10-10v20L50 32c-12 14-32 14-44 0z" fill="#1e4976" stroke="${col}" stroke-width="2.4"/><path d="M12 34c12 8 28 8 36 0" fill="#a8d8f0" fill-opacity=".65"/><path d="M28 20l5-8 4 8" fill="#ffd45c"/><circle cx="16" cy="29" r="2.5" fill="#fff"/>`; break;
      case 'sea_lobster':
        body = `<rect x="10" y="12" width="44" height="40" rx="5" fill="#1b3a4f" stroke="#ffc64a" stroke-width="2.4"/><ellipse cx="32" cy="34" rx="12" ry="9" fill="#ff9824" stroke="#fff2b0" stroke-width="2"/><path d="M20 28l-6-8 6-2M44 28l6-8-6-2M22 40l-7 6M42 40l7 6" stroke="#ffc64a" stroke-width="3" stroke-linecap="round"/>`; break;
      case 'fish_lure':
        body = `<rect x="12" y="16" width="40" height="32" rx="4" fill="#2c3e4a" stroke="#7cd8ff" stroke-width="2"/><path d="M18 32c6-6 14-6 20 0-6 6-14 6-20 0z" fill="#ff6852"/><path d="M38 32h7c2 0 3 4 0 6-2 1-4 0-4-2" fill="none" stroke="#dce8f2" stroke-width="2.2"/>`; break;
      case 'fish_knife':
        body = `<path d="M10 40l30-24 6 6-24 24z" fill="#d8e6f2" stroke="#ffffff" stroke-width="1.8"/><rect x="40" y="12" width="14" height="8" rx="2" transform="rotate(45 45 17)" fill="#9c6838" stroke="#f0c488" stroke-width="1.8"/>`; break;
      case 'fish_compass':
        body = `<circle cx="32" cy="32" r="20" fill="#2e2414" stroke="#f0c458" stroke-width="3.2"/><circle cx="32" cy="32" r="14" fill="#182633" stroke="#9ec4e0" stroke-width="1.5"/><polygon points="32,18 36,32 32,30 28,32" fill="#ff5454"/><polygon points="32,46 36,32 32,34 28,32" fill="#e6f2ff"/>`; break;
      case 'fish_buoy':
        body = `<circle cx="32" cy="36" r="14" fill="#ff6228" stroke="#ffe49e" stroke-width="2.2"/><path d="M18 36h28" stroke="#ffffff" stroke-width="4"/><path d="M32 22V10" stroke="#cfd8e3" stroke-width="3"/><circle cx="32" cy="10" r="4" fill="#ffe666"/>`; break;
      case 'fish_boots':
        body = `<path d="M22 10h16v28h12v12H20V10z" fill="#2b5a78" stroke="#8cd8ff" stroke-width="2.2"/><rect x="20" y="44" width="30" height="6" fill="#1a242c"/>`; break;
      case 'fish_vest':
        body = `<path d="M16 12h12v8h8v-8h12l4 14v24H12V26z" fill="#f06a24" stroke="#ffe09e" stroke-width="2.2"/><path d="M12 32h40M12 40h40" stroke="#24303c" stroke-width="3"/><rect x="28" y="30" width="8" height="12" rx="1.5" fill="#dce6f0"/>`; break;
      case 'fish_rod':
        body = `<path d="M10 48L54 12" stroke="#5cb2ff" stroke-width="3.6" stroke-linecap="round"/><path d="M10 48l10-8" stroke="#303842" stroke-width="6.5" stroke-linecap="round"/><circle cx="24" cy="40" r="5" fill="#c9d6e2" stroke="#202830" stroke-width="1.8"/><path d="M54 12v22" stroke="#b8ecff" stroke-width="1.4" stroke-dasharray="3 2"/>`; break;
      case 'fish_trap':
        body = `<rect x="12" y="14" width="40" height="36" rx="4" fill="#203b38" stroke="#6ce8c4" stroke-width="2.2"/><path d="M12 26h40M12 38h40M25 14v36M39 14v36" stroke="#7cf0d0" stroke-width="1.6" stroke-opacity=".7"/>`; break;
      case 'fish_sonar':
        body = `<rect x="10" y="14" width="44" height="34" rx="4" fill="#1c2a3a" stroke="${col}" stroke-width="2.2"/><rect x="15" y="19" width="34" height="20" rx="2" fill="#0d2630"/><path d="M18 33q8-10 16-4t12-5" fill="none" stroke="#52ffa8" stroke-width="2.2"/><circle cx="32" cy="27" r="2.6" fill="#ffe066"/>`; break;
      case 'fish_anchor':
        body = `<path d="M32 14v34M22 22h20M14 36c2 10 10 14 18 14s16-4 18-14" fill="none" stroke="#8ea0b2" stroke-width="5.5" stroke-linecap="round"/><circle cx="32" cy="12" r="5" fill="none" stroke="#c8d8e6" stroke-width="2.8"/>`; break;
      case 'fish_motor':
        body = `<rect x="16" y="10" width="28" height="20" rx="5" fill="#2d4866" stroke="${col}" stroke-width="2.2"/><rect x="24" y="30" width="12" height="18" fill="#5b6d80"/><path d="M16 48h28l-6 6H22z" fill="#c9d6e2"/><circle cx="44" cy="48" r="5" fill="#ff9838"/>`; break;
      default:
        body = `<rect x="14" y="14" width="36" height="36" rx="5" fill="#2c3442" stroke="${col}" stroke-width="2"/>`;
    }
    return `<svg class="loot-item-svg" viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
  }

  // =========================================================================
  // 7B. SHARED MISSION/UPGRADE YELLOW DOT TOOLTIP & UNIFIED POINTER DRAG ENGINE
  // =========================================================================
  let needTooltipEl = null;
  function ensureNeedTooltip() {
    if (needTooltipEl) return needTooltipEl;
    needTooltipEl = document.createElement('div');
    needTooltipEl.className = 'loot-need-tooltip';
    needTooltipEl.hidden = true;
    document.body.appendChild(needTooltipEl);
    return needTooltipEl;
  }

  function hideNeedTooltip() {
    if (needTooltipEl) needTooltipEl.hidden = true;
  }

  function positionNeedTooltip(clientX, clientY) {
    const tip = ensureNeedTooltip();
    if (tip.hidden) return;
    const pad = 14;
    const rect = tip.getBoundingClientRect();
    let left = clientX + 16;
    let top = clientY + 14;
    if (left + rect.width > window.innerWidth - pad) left = Math.max(pad, clientX - rect.width - 14);
    if (top + rect.height > window.innerHeight - pad) top = Math.max(pad, window.innerHeight - rect.height - pad);
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  function showNeedTooltip(defId, reasons, clientX, clientY) {
    const def = ITEMS[defId];
    if (!def || !reasons?.length) { hideNeedTooltip(); return; }
    const rar = RARITIES[def.rarity];
    const tip = ensureNeedTooltip();
    const rowsHtml = reasons.map(r => {
      const own = Math.max(0, Math.floor(r.own || 0));
      const need = Math.max(1, Math.floor(r.need || 1));
      const done = own >= need;
      const pct = Math.min(100, Math.round((own / need) * 100));
      return `<div class="need-row${done ? ' is-done' : ''}">
        <div class="need-row-head">
          <span class="need-cat">${r.category}</span>
          <strong class="need-title">${r.title}</strong>
        </div>
        <div class="need-progress-line">
          <div class="need-bar${done ? ' is-done' : ''}"><div class="need-bar-fill" style="width:${pct}%"></div></div>
          <span class="need-count">${done ? `완료됨! (${own}/${need})` : `${own}/${need} (${pct}%)`}</span>
        </div>
      </div>`;
    }).join('');
    tip.innerHTML = `<div class="need-tip-head">
      <span class="need-tip-dot"></span>
      <strong style="color:${rar.color}">${def.name}</strong>
      <small>필요 사유 ${reasons.length}건</small>
    </div><div class="need-tip-list">${rowsHtml}</div>`;
    tip.hidden = false;
    positionNeedTooltip(clientX, clientY);
  }

  function renderNeedDotHtml(defId, getItemNeeds) {
    if (typeof getItemNeeds !== 'function' || !defId) return '';
    const reasons = getItemNeeds(defId);
    if (!reasons || !reasons.length) return '';
    const allDone = reasons.every(r => (r.own || 0) >= (r.need || 1));
    return `<span class="loot-need-dot${allDone ? ' is-all-done' : ''}" data-need-def="${defId}" aria-label="임무 및 제작 필요 아이템"></span>`;
  }

  function bindNeedTooltipEvents(rootEl, getItemNeeds) {
    let activeDef = null;
    rootEl.addEventListener('pointerover', e => {
      const dot = e.target.closest('.loot-need-dot[data-need-def]');
      if (!dot) return;
      const defId = dot.dataset.needDef;
      activeDef = defId;
      const reasons = typeof getItemNeeds === 'function' ? getItemNeeds(defId) : [];
      showNeedTooltip(defId, reasons, e.clientX, e.clientY);
    });
    rootEl.addEventListener('pointermove', e => {
      if (!activeDef) return;
      if (!e.target.closest('.loot-need-dot[data-need-def]')) {
        activeDef = null;
        hideNeedTooltip();
        return;
      }
      positionNeedTooltip(e.clientX, e.clientY);
    });
    rootEl.addEventListener('pointerout', e => {
      const dot = e.target.closest('.loot-need-dot[data-need-def]');
      if (!dot) return;
      activeDef = null;
      hideNeedTooltip();
    });
  }

  // Smooth Pointer-Event Drag-and-Drop Controller (works over occupied cells, borders, and across grids!)
  function attachPointerDrag(rootEl, opts) {
    let drag = null;
    let ghostEl = null;
    let indicatorEl = null;
    let indicatorHost = null;

    function clearIndicator() {
      if (indicatorEl) { indicatorEl.remove(); indicatorEl = null; }
      if (indicatorHost) { indicatorHost.classList.remove('is-drop-hover'); indicatorHost = null; }
      rootEl.querySelectorAll('.loot-belt-slot.drop-ok-move,.loot-belt-slot.drop-ok-merge,.loot-belt-slot.drop-ok-swap,.loot-belt-slot.drop-invalid,[data-drop-ground].drop-ok-ground').forEach(el => {
        el.classList.remove('drop-ok-move', 'drop-ok-merge', 'drop-ok-swap', 'drop-invalid', 'drop-ok-ground');
      });
    }

    function cleanup() {
      if (drag?.sourceEl) drag.sourceEl.classList.remove('is-dragging');
      if (ghostEl) { ghostEl.remove(); ghostEl = null; }
      clearIndicator();
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onCancel, true);
      drag = null;
    }

    function hitTest(clientX, clientY) {
      // 1) Quick Belt slots
      const belts = rootEl.querySelectorAll('.loot-belt-slot[data-belt-slot]');
      for (const b of belts) {
        const r = b.getBoundingClientRect();
        if (clientX >= r.left - 3 && clientX <= r.right + 3 && clientY >= r.top - 3 && clientY <= r.bottom + 3) {
          return { kind: 'belt', slotIdx: Number(b.dataset.beltSlot), el: b };
        }
      }
      // 2) Grid boards (coordinate math — ignores blocking child elements completely!)
      const boards = rootEl.querySelectorAll('.loot-grid-board[data-board-id]');
      for (const board of boards) {
        const r = board.getBoundingClientRect();
        const pad = 10;
        if (clientX >= r.left - pad && clientX <= r.right + pad && clientY >= r.top - pad && clientY <= r.bottom + pad) {
          const cols = Number(board.dataset.cols) || 1;
          const rows = Number(board.dataset.rows) || 1;
          const cellPx = Number(board.dataset.cellPx) || (r.width / cols);
          const col = Math.max(0, Math.min(cols - 1, Math.floor((clientX - r.left) / cellPx)));
          const row = Math.max(0, Math.min(rows - 1, Math.floor((clientY - r.top) / cellPx)));
          return { kind: 'grid', gridId: board.dataset.boardId, col, row, cellPx, board };
        }
      }
      // 3) Ground drop zone (LootUI pickup mode)
      const ground = rootEl.querySelector('[data-drop-ground]');
      if (ground) {
        const r = ground.getBoundingClientRect();
        if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
          return { kind: 'ground', el: ground };
        }
      }
      return null;
    }

    function updateVisuals(clientX, clientY) {
      if (!ghostEl || !drag) return;
      ghostEl.style.transform = `translate3d(${Math.round(clientX)}px, ${Math.round(clientY)}px, 0) translate(-50%, -50%)`;
      const hit = hitTest(clientX, clientY);
      drag.lastHit = hit;
      clearIndicator();
      const tagEl = ghostEl.querySelector('.drag-ghost-tag');
      if (!hit) {
        if (tagEl) { tagEl.textContent = ''; tagEl.dataset.kind = ''; }
        return;
      }
      const mode = opts.classifyDrop(drag.item, hit);
      if (hit.kind === 'grid') {
        indicatorHost = hit.board;
        indicatorEl = document.createElement('div');
        indicatorEl.className = `loot-drop-indicator drop-${mode}`;
        indicatorEl.style.left = `${hit.col * hit.cellPx + 2}px`;
        indicatorEl.style.top = `${hit.row * hit.cellPx + 2}px`;
        indicatorEl.style.width = `${hit.cellPx - 4}px`;
        indicatorEl.style.height = `${hit.cellPx - 4}px`;
        hit.board.appendChild(indicatorEl);
      } else if (hit.kind === 'belt') {
        hit.el.classList.add(`drop-${mode}`);
      } else if (hit.kind === 'ground' && mode !== 'invalid') {
        hit.el.classList.add('drop-ok-ground');
      }
      if (tagEl) {
        const labels = { 'ok-move': '이동', 'ok-merge': '합치기', 'ok-swap': '교체', 'ok-ground': '버리기', 'invalid': '불가', 'same': '' };
        tagEl.textContent = labels[mode] || '';
        tagEl.dataset.kind = mode;
      }
    }

    function onMove(e) {
      if (!drag) return;
      if (!drag.active) {
        if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 5) return;
        drag.active = true;
        hideNeedTooltip();
        const def = ITEMS[drag.item.defId];
        const rar = RARITIES[def.rarity];
        if (drag.sourceEl) drag.sourceEl.classList.add('is-dragging');
        ghostEl = document.createElement('div');
        ghostEl.className = 'loot-drag-ghost';
        ghostEl.style.setProperty('--rar', rar.color);
        ghostEl.style.setProperty('--rar-bg', rar.bg);
        ghostEl.style.setProperty('--rar-b', rar.border);
        const qty = entryQty(drag.item);
        ghostEl.innerHTML = `${itemSvg(def)}<span class="drag-ghost-name">${def.short}</span>${qty > 1 ? `<span class="loot-qty-badge">×${qty}</span>` : ''}<span class="drag-ghost-tag"></span>`;
        document.body.appendChild(ghostEl);
      }
      e.preventDefault();
      updateVisuals(e.clientX, e.clientY);
    }

    function onUp(e) {
      if (!drag) return;
      const wasActive = drag.active;
      const item = drag.item;
      const hit = wasActive ? hitTest(e.clientX, e.clientY) : null;
      cleanup();
      if (wasActive) {
        opts.onDragEnd?.();
        if (hit) opts.onDrop(item, hit);
      }
    }

    function onCancel() {
      cleanup();
    }

    rootEl.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      if (e.target.closest('button') || e.target.closest('.loot-need-dot')) return;
      const tile = e.target.closest('[data-drag-item="1"]');
      if (!tile) return;
      const item = opts.resolveItem(tile);
      if (!item || item.revealed === false) return;
      e.preventDefault();
      drag = {
        startX: e.clientX,
        startY: e.clientY,
        active: false,
        item,
        sourceEl: tile,
        lastHit: null
      };
      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', onUp, true);
      window.addEventListener('pointercancel', onCancel, true);
    });

    return {
      isDragging: () => !!(drag && drag.active),
      cancel: cleanup
    };
  }

  // Uniform Large 1×1 Stackable Item Tile Renderer (with Tarkov Search Cover & Yellow Mission Dot!)
  function renderPlacedItemHtml(it, cellPx, isSelected, attrs, opts = {}) {
    const def = ITEMS[it.defId];
    if (!def) return '';
    const rar = RARITIES[def.rarity];
    const qty = entryQty(it);
    const revealed = it.revealed !== false;

    if (!revealed) {
      const isSearching = opts.searchingUid === it.uid;
      const durMs = SEARCH_DURATIONS[def.rarity] || 200;
      const rarityTierCls = isSearching ? ` is-searching search-rar-${def.rarity}` : '';
      const searchHint = isSearching
        ? (def.rarity === 'legendary' ? '★ 희귀 파형!' : def.rarity === 'epic' ? '✦ 고가치 감지' : '수색 중...')
        : '미확인';
      return `<div class="loot-placed is-unrevealed${rarityTierCls}" data-unrevealed-uid="${it.uid}" ${attrs}
        style="left:${it.x * cellPx + 2}px;top:${it.y * cellPx + 2}px;width:${cellPx - 4}px;height:${cellPx - 4}px;--rar:${rar.color};--rar-bg:${rar.bg};--rar-b:${rar.border};--search-dur:${durMs}ms"
        title="수색 진행 중...">
        <div class="search-scan-sweep"></div>
        <div class="search-spark-ring"></div>
        <span class="search-qmark">${isSearching ? '⌕' : '?'}</span>
        <span class="search-status-txt">${searchHint}</span>
      </div>`;
    }

    const totalWeight = +((def.weight || 0) * qty).toFixed(1);
    const totalPrice = (def.price || 0) * qty;
    const title = `${def.name}${qty > 1 ? ` ×${qty}` : ''} (${totalWeight}kg · ${rar.label} · ${totalPrice.toLocaleString()} C)${def.use ? '\n사용: ' + def.use.desc : ''}`;
    const dotHtml = renderNeedDotHtml(it.defId, opts.getItemNeeds);
    const justCls = opts.justRevealed ? ` just-revealed reveal-rar-${def.rarity}` : '';

    return `<div class="loot-placed${isSelected ? ' is-selected' : ''}${justCls}" data-drag-item="1" ${attrs}
      style="left:${it.x * cellPx + 2}px;top:${it.y * cellPx + 2}px;width:${cellPx - 4}px;height:${cellPx - 4}px;--rar:${rar.color};--rar-bg:${rar.bg};--rar-b:${rar.border}"
      title="${title}">
      ${dotHtml}
      <span class="loot-wt-badge">${totalWeight >= 1 ? Math.round(totalWeight) : totalWeight}kg</span>
      ${itemSvg(def)}
      <span class="loot-placed-name">${def.short}</span>
      ${qty > 1 ? `<span class="loot-qty-badge">×${qty}</span>` : ''}
    </div>`;
  }

  // =========================================================================
  // 8. 4-MODE INTERACTIVE UI (Large Cells + Tarkov Sequential Search + Pointer Drag!)
  // =========================================================================
  class LootUI {
    constructor(api) {
      this.api = api;
      this.mode = null; // 'container' | 'pickup' | 'trailer' | 'loadout'
      this.targetUid = null;
      this.otherTrailer = null;
      this.activeContainer = null;
      this.selected = null; // { source: 'bag'|'safe'|'other'|'container'|'belt'|'ground', uid, defId, beltSlot? }
      this.searching = null; // { gridId, uid, rarity, durMs }
      this._searchTimer = null;
      this._suppressClickUntil = 0;
      this.craftOpen = false;
      this.open = false;
      this.el = document.createElement('div');
      this.el.className = 'loot-modal-backdrop';
      this.el.hidden = true;
      this.el.setAttribute('role', 'dialog');
      this.el.setAttribute('aria-modal', 'true');
      document.body.appendChild(this.el);

      this.el.addEventListener('click', e => this.onClick(e));
      this.el.addEventListener('dblclick', e => this.onDblClick(e));
      this.el.addEventListener('contextmenu', e => {
        const card = e.target.closest('[data-item-uid][data-drag-item="1"]');
        if (!card) return;
        e.preventDefault();
        this.selectFromDom(card);
        this.splitSelectedStack();
      });

      bindNeedTooltipEvents(this.el, defId => this.api.getItemNeeds?.(defId) || []);

      this.dragCtrl = attachPointerDrag(this.el, {
        resolveItem: tile => this.resolveTileItem(tile),
        classifyDrop: (item, hit) => this.classifyDrop(item, hit),
        onDragEnd: () => { this._suppressClickUntil = performance.now() + 90; },
        onDrop: (item, hit) => this.handlePointerDrop(item, hit)
      });
    }

    stopSearch() {
      if (this._searchTimer) { clearTimeout(this._searchTimer); this._searchTimer = null; }
      this.searching = null;
    }

    startSearchQueue(gridId) {
      this.stopSearch();
      const grid = this.gridFor(gridId);
      if (!grid) return;
      const nextUnrev = grid.items.find(it => it.revealed === false);
      if (!nextUnrev) {
        if (gridId === 'container' && this.activeContainer) this.activeContainer.searched = true;
        if (gridId === 'other' && this.otherTrailer) this.otherTrailer.searched = true;
        return;
      }
      const def = ITEMS[nextUnrev.defId];
      const rarId = def?.rarity || 'common';
      const durMs = SEARCH_DURATIONS[rarId] || 200;
      this.searching = { gridId, uid: nextUnrev.uid, rarity: rarId, durMs };
      this.patchSearchTileDom(gridId, nextUnrev, false);
      this.api.onSearchStep?.(rarId);

      this._searchTimer = setTimeout(() => {
        this._searchTimer = null;
        if (!this.open) return;
        const g = this.gridFor(gridId);
        const live = g?.items.find(it => it.uid === nextUnrev.uid);
        if (live) {
          live.revealed = true;
          this.api.onSearchReveal?.(rarId);
          this.patchSearchTileDom(gridId, live, true);
          this.updateSearchHeaderDom(gridId);
        }
        this.searching = null;
        this.startSearchQueue(gridId);
      }, durMs);
    }

    patchSearchTileDom(gridId, item, justRevealed) {
      const board = this.el.querySelector(`.loot-grid-board[data-board-id="${gridId}"]`);
      if (!board) return;
      const cellPx = Number(board.dataset.cellPx) || 70;
      const oldEl = board.querySelector(`[data-item-uid="${item.uid}"][data-source="${gridId}"]`);
      const sel = this.selected?.uid === item.uid && this.selected?.source === gridId;
      const html = renderPlacedItemHtml(item, cellPx, sel, `data-item-uid="${item.uid}" data-source="${gridId}"`, {
        searchingUid: this.searching?.gridId === gridId ? this.searching.uid : null,
        justRevealed,
        getItemNeeds: defId => this.api.getItemNeeds?.(defId) || []
      });
      if (oldEl) {
        oldEl.outerHTML = html;
      } else {
        board.insertAdjacentHTML('beforeend', html);
      }
    }

    updateSearchHeaderDom(gridId) {
      const g = this.gridFor(gridId);
      if (!g) return;
      const revItems = g.items.filter(it => it.revealed !== false);
      const unrevCount = g.items.length - revItems.length;
      const headSpan = this.el.querySelector(`[data-grid-head-stats="${gridId}"]`);
      if (headSpan) {
        const revGrid = { cols: g.cols, rows: g.rows, items: revItems };
        const st = gridStats(revGrid);
        headSpan.innerHTML = unrevCount > 0
          ? `<em class="search-live-pill">⌕ 수색 중 (남은 미확인 ${unrevCount}칸)</em> · 확인 ${st.count}개 · <b>${st.value.toLocaleString()} C</b>`
          : `${st.used}/${st.total}칸 (${st.count}개) · ${Math.round(st.weight)}kg · <b>${st.value.toLocaleString()} C</b>`;
      }
      const pullBtn = this.el.querySelector('[data-loot-act="pullAllFromContainer"]');
      if (pullBtn && gridId === 'container') {
        const n = revItems.reduce((s, it) => s + entryQty(it), 0);
        pullBtn.disabled = n <= 0;
        pullBtn.textContent = unrevCount > 0
          ? `← 확인된 물품 모두 회수 (${n}개 · 수색 중...)`
          : `← 들어있는 물품 모두 회수 (${n}개)`;
      }
    }

    show(mode, payload = null) {
      this.stopSearch();
      hideNeedTooltip();
      this.mode = mode;
      this.targetUid = mode === 'pickup' ? (payload?.uid || null) : null;
      this.otherTrailer = mode === 'trailer' ? payload : null;
      this.activeContainer = mode === 'container' ? payload : null;
      if (this.otherTrailer) this.otherTrailer.inspected = true;
      if (this.activeContainer) this.activeContainer.inspected = true;
      this.selected = mode === 'pickup' && payload
        ? { source: 'ground', uid: payload.uid, defId: payload.defId }
        : null;
      this.open = true;
      this.el.hidden = false;
      this.render();
      if (mode === 'container') this.startSearchQueue('container');
      else if (mode === 'trailer') this.startSearchQueue('other');
    }

    hide() {
      if (!this.open) return;
      this.stopSearch();
      this.dragCtrl?.cancel();
      hideNeedTooltip();
      this.open = false;
      this.selected = null;
      this.otherTrailer = null;
      this.activeContainer = null;
      this.el.hidden = true;
      this.api.onClose();
    }

    handleKey(e) {
      if (!this.open) return false;
      if (e.code === 'Escape' || (this.mode === 'loadout' && e.code === 'KeyF') || ((this.mode === 'pickup' || this.mode === 'trailer' || this.mode === 'container') && e.code === 'KeyE')) {
        e.preventDefault();
        this.hide();
        return true;
      }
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
      if (id === 'container') return this.activeContainer?.grid || null;
      return null;
    }

    resolveTileItem(tile) {
      const source = tile.dataset.source;
      const uid = Number(tile.dataset.itemUid);
      if (source === 'belt') {
        const slotIdx = Number(tile.dataset.beltIdx);
        const entry = ensureBelt(this.api.getInventory()).slots[slotIdx];
        if (!entry) return null;
        return { source: 'belt', beltSlot: slotIdx, uid: entry.uid, defId: entry.defId, qty: entryQty(entry), revealed: true };
      }
      if (source === 'ground') {
        const g = this.api.getNearbyGround().find(i => i.uid === uid);
        if (!g) return null;
        return { source: 'ground', uid: g.uid, defId: g.defId, qty: entryQty(g), revealed: true };
      }
      const entry = this.gridFor(source)?.items.find(i => i.uid === uid);
      if (!entry) return null;
      return { source, uid: entry.uid, defId: entry.defId, qty: entryQty(entry), x: entry.x, y: entry.y, revealed: entry.revealed !== false };
    }

    selectFromDom(card) {
      const resolved = this.resolveTileItem(card);
      if (!resolved || resolved.revealed === false) return false;
      this.selected = resolved;
      return true;
    }

    removeSelectedFromSource() {
      if (!this.selected) return null;
      if (this.selected.source === 'ground') {
        const g = this.api.getNearbyGround().find(i => i.uid === this.selected.uid);
        this.api.removeGround(this.selected.uid);
        return { uid: this.selected.uid, defId: this.selected.defId, qty: entryQty(g || this.selected), revealed: true };
      }
      if (this.selected.source === 'belt') {
        return removeBelt(this.api.getInventory(), this.selected.beltSlot);
      }
      return removeItem(this.gridFor(this.selected.source), this.selected.uid);
    }

    classifyDrop(dragItem, hit) {
      if (!dragItem || !hit) return 'invalid';
      if (hit.kind === 'ground') return dragItem.source === 'ground' ? 'same' : 'ok-ground';
      if (hit.kind === 'belt') {
        if (!isConsumable(dragItem.defId)) return 'invalid';
        if (dragItem.source === 'belt' && dragItem.beltSlot === hit.slotIdx) return 'same';
        const existing = ensureBelt(this.api.getInventory()).slots[hit.slotIdx];
        if (!existing) return 'ok-move';
        if (existing.defId === dragItem.defId && entryQty(existing) < maxStackOf(existing.defId)) return 'ok-merge';
        return 'ok-swap';
      }
      if (hit.kind === 'grid') {
        const dstGrid = this.gridFor(hit.gridId);
        if (!dstGrid) return 'invalid';
        if (dragItem.source === hit.gridId && dragItem.x === hit.col && dragItem.y === hit.row) return 'same';
        const occ = itemAt(dstGrid, hit.col, hit.row, dragItem.source === hit.gridId ? dragItem.uid : null);
        if (!occ) return 'ok-move';
        if (occ.revealed === false) return 'invalid';
        if (occ.defId === dragItem.defId && entryQty(occ) < maxStackOf(occ.defId)) return 'ok-merge';
        if (dragItem.source === 'belt' && !isConsumable(occ.defId)) return 'invalid';
        return 'ok-swap';
      }
      return 'invalid';
    }

    handlePointerDrop(dragItem, hit) {
      const mode = this.classifyDrop(dragItem, hit);
      if (mode === 'same') return;
      if (mode === 'invalid') {
        if (hit.kind === 'belt' && !isConsumable(dragItem.defId)) {
          this.api.toast('소모품 전용 퀵 벨트에는 소모품만 넣을 수 있습니다!');
        } else if (dragItem.source === 'belt') {
          this.api.toast('퀵 벨트 자리에는 소모품과만 교체할 수 있습니다.');
        }
        return;
      }
      this.selected = { ...dragItem };
      if (hit.kind === 'ground') {
        this.dropSelected();
        return;
      }
      if (hit.kind === 'belt') {
        this.placeSelectedInBelt(hit.slotIdx);
        return;
      }
      if (hit.kind === 'grid') {
        this.placeSelectedAt(hit.gridId, hit.col, hit.row);
      }
    }

    onDblClick(e) {
      const card = e.target.closest('[data-item-uid][data-drag-item="1"]');
      if (!card) return;
      if (!this.selectFromDom(card)) return;
      this.transferSelected();
    }

    onClick(e) {
      if (performance.now() < this._suppressClickUntil) return;
      if (e.target === this.el) { this.hide(); return; }
      const btn = e.target.closest('button');
      if (btn) {
        const act = btn.dataset.lootAct;
        if (act === 'close') { this.hide(); return; }
        if (act === 'workshop') { this.hide(); this.api.openWorkshop(); return; }
        if (act === 'toggleCraft') { this.craftOpen = !this.craftOpen; this.render(); return; }
        if (act === 'craftRecipe') { this.craftRecipe(btn.dataset.recipeId); return; }
        if (act === 'dismantle') { this.dismantleSelected(); return; }
        if (act === 'split') { this.splitSelectedStack(); return; }
        if (act === 'sortBag') { this.sortGridById('bag'); return; }
        if (act === 'transfer') { this.transferSelected(); return; }
        if (act === 'toSafe') { this.moveSelectedTo('safe'); return; }
        if (act === 'toBelt') { this.moveSelectedToBelt(); return; }
        if (act === 'drop') { this.dropSelected(); return; }
        if (act === 'use') { this.useSelected(); return; }
        if (act === 'unhitch') { this.api.unhitchTrailer(); this.selected = null; this.render(); return; }
        if (act === 'swapTrailer') { this.swapTrailers(); return; }
        if (act === 'pullAllFromOther') { this.transferAll('other', 'bag'); return; }
        if (act === 'pushAllToOther') { this.transferAll('bag', 'other'); return; }
        if (act === 'pullAllFromContainer') { this.pullAllFromContainer(); return; }
        if (act === 'quickPick') { this.quickPickGround(Number(btn.dataset.uid)); return; }
      }
      const beltSlotEl = e.target.closest('[data-belt-slot]');
      if (beltSlotEl) {
        const idx = Number(beltSlotEl.dataset.beltSlot);
        const inv = this.api.getInventory();
        const existing = ensureBelt(inv).slots[idx];
        if (this.selected && (this.selected.source !== 'belt' || this.selected.beltSlot !== idx) && isConsumable(this.selected.defId)) {
          this.placeSelectedInBelt(idx);
          return;
        }
        if (existing) {
          this.selected = { source: 'belt', beltSlot: idx, uid: existing.uid, defId: existing.defId, qty: entryQty(existing) };
          if (e.shiftKey) { this.transferSelected(); return; }
          this.render();
        }
        return;
      }
      const card = e.target.closest('[data-item-uid][data-drag-item="1"]');
      if (card) {
        const uid = Number(card.dataset.itemUid), source = card.dataset.source;
        if (e.shiftKey) {
          if (this.selectFromDom(card)) this.transferSelected();
          return;
        }
        if (this.selected && this.selected.uid === uid && source === 'ground') { this.quickPickGround(uid); return; }
        if (this.selectFromDom(card)) this.render();
        return;
      }
      const cell = e.target.closest('[data-grid-cell]');
      if (cell && this.selected) {
        this.placeSelectedAt(cell.dataset.gridId, Number(cell.dataset.col), Number(cell.dataset.row));
      }
    }

    sortGridById(gridId) {
      const g = this.gridFor(gridId);
      if (!g) return;
      sortGrid(g);
      this.selected = null;
      this.api.onChanged();
      this.api.toast(`${g.name} 아이템 중첩 합치기 및 자동 정리 완료`);
      this.render();
    }

    splitSelectedStack() {
      if (!this.selected || this.selected.source === 'ground' || this.selected.source === 'belt') return;
      const g = this.gridFor(this.selected.source);
      const entry = g?.items.find(i => i.uid === this.selected.uid);
      if (!entry || entry.revealed === false) return;
      const cur = entryQty(entry);
      if (cur <= 1) return;
      const fit = findFirstFit(g, entry.defId);
      if (!fit) { this.api.toast('나눌 빈 칸이 없습니다.'); return; }
      const half = Math.floor(cur / 2);
      entry.qty = cur - half;
      const splitEntry = { uid: nextUid++, defId: entry.defId, qty: half, x: fit.x, y: fit.y, rot: 0, rotated: false, revealed: true };
      if (entry.fromBase) splitEntry.fromBase = true;
      g.items.push(splitEntry);
      this.selected = { source: this.selected.source, uid: splitEntry.uid, defId: splitEntry.defId, qty: half, x: fit.x, y: fit.y };
      this.api.onChanged();
      this.render();
    }

    placeSelectedInBelt(slotIdx) {
      if (!this.selected) return;
      const inv = this.api.getInventory();
      if (!isConsumable(this.selected.defId)) {
        this.api.toast('소모품 전용 퀵 벨트에는 소모품만 넣을 수 있습니다!');
        return;
      }
      const belt = ensureBelt(inv);
      const existing = belt.slots[slotIdx];
      const maxS = maxStackOf(this.selected.defId);

      if (this.selected.source === 'belt') {
        const fromIdx = this.selected.beltSlot;
        if (fromIdx === slotIdx) return;
        const srcEntry = belt.slots[fromIdx];
        if (!srcEntry) return;
        if (existing && existing.defId === srcEntry.defId && entryQty(existing) < maxS) {
          const room = maxS - entryQty(existing);
          const add = Math.min(room, entryQty(srcEntry));
          existing.qty = entryQty(existing) + add;
          const rem = entryQty(srcEntry) - add;
          if (rem <= 0) belt.slots[fromIdx] = null;
          else srcEntry.qty = rem;
          this.selected = { source: 'belt', beltSlot: slotIdx, uid: existing.uid, defId: existing.defId, qty: entryQty(existing) };
        } else {
          belt.slots[slotIdx] = srcEntry;
          belt.slots[fromIdx] = existing;
          this.selected = { source: 'belt', beltSlot: slotIdx, uid: srcEntry.uid, defId: srcEntry.defId, qty: entryQty(srcEntry) };
        }
        this.api.onChanged();
        this.render();
        return;
      }

      const srcGrid = this.selected.source === 'ground' ? null : this.gridFor(this.selected.source);
      const srcOrig = srcGrid?.items.find(i => i.uid === this.selected.uid);
      const srcPos = srcOrig ? { x: srcOrig.x, y: srcOrig.y } : null;

      // Stack merge into existing matching belt slot
      if (existing && existing.defId === this.selected.defId && entryQty(existing) < maxS) {
        const srcQty = srcOrig ? entryQty(srcOrig) : entryQty(this.selected);
        const room = maxS - entryQty(existing);
        const add = Math.min(room, srcQty);
        existing.qty = entryQty(existing) + add;
        if (srcOrig) {
          const rem = srcQty - add;
          if (rem <= 0) removeItem(srcGrid, srcOrig.uid);
          else srcOrig.qty = rem;
        } else {
          this.removeSelectedFromSource();
        }
        this.selected = { source: 'belt', beltSlot: slotIdx, uid: existing.uid, defId: existing.defId, qty: entryQty(existing) };
        this.api.onChanged();
        this.render();
        return;
      }

      const removed = this.removeSelectedFromSource();
      if (!removed) return;
      belt.slots[slotIdx] = { uid: removed.uid, defId: removed.defId, qty: entryQty(removed), revealed: true };
      if (existing) {
        if (srcGrid && srcPos && canPlace(srcGrid, srcPos.x, srcPos.y)) {
          srcGrid.items.push({ uid: existing.uid, defId: existing.defId, qty: entryQty(existing), x: srcPos.x, y: srcPos.y, rot: 0, rotated: false, revealed: true });
        } else if (!(srcGrid && autoPlace(srcGrid, existing)) && !tryAutoLoot(inv, existing)) {
          this.api.dropToGround(existing);
        }
      }
      const def = ITEMS[removed.defId];
      this.selected = { source: 'belt', beltSlot: slotIdx, uid: removed.uid, defId: removed.defId, qty: entryQty(removed) };
      this.api.toast(`[${slotIdx + 1}] 퀵 벨트에 ${def.name} 장착`);
      this.api.onChanged();
      this.render();
    }

    moveSelectedToBelt() {
      if (!this.selected) return;
      if (!isConsumable(this.selected.defId)) {
        this.api.toast('소모품 전용 퀵 벨트에는 소모품만 넣을 수 있습니다!');
        return;
      }
      const inv = this.api.getInventory();
      const belt = ensureBelt(inv);
      const maxS = maxStackOf(this.selected.defId);
      const mergeIdx = belt.slots.findIndex(s => s && s.defId === this.selected.defId && entryQty(s) < maxS);
      if (mergeIdx >= 0) { this.placeSelectedInBelt(mergeIdx); return; }
      const idx = findEmptyBeltSlot(inv);
      if (idx < 0) {
        this.api.toast('퀵 벨트에 빈 슬롯이 없습니다. 원하는 슬롯으로 드래그해 교체하세요.');
        return;
      }
      this.placeSelectedInBelt(idx);
    }

    placeSelectedAt(targetGridId, col, row) {
      if (!this.selected) return;
      const targetGrid = this.gridFor(targetGridId);
      const def = ITEMS[this.selected.defId];
      if (!targetGrid || !def) return;
      if (col < 0 || row < 0 || col >= targetGrid.cols || row >= targetGrid.rows) return;

      const srcSource = this.selected.source;
      const srcGrid = (srcSource === 'ground' || srcSource === 'belt') ? null : this.gridFor(srcSource);
      const sameGrid = srcSource === targetGridId;
      const occ = itemAt(targetGrid, col, row, sameGrid ? this.selected.uid : null);
      if (occ && occ.revealed === false) {
        this.api.toast('아직 수색이 완료되지 않은 칸입니다.');
        return;
      }

      // Case 1: Merge stacks if dropping onto identical item with room!
      const maxS = maxStackOf(def.id);
      if (occ && occ.defId === def.id && entryQty(occ) < maxS) {
        const srcEntry = srcSource === 'belt'
          ? ensureBelt(this.api.getInventory()).slots[this.selected.beltSlot]
          : (srcGrid ? srcGrid.items.find(i => i.uid === this.selected.uid) : null);
        const srcQty = srcEntry ? entryQty(srcEntry) : entryQty(this.selected);
        const room = maxS - entryQty(occ);
        const add = Math.min(room, srcQty);
        occ.qty = entryQty(occ) + add;
        const rem = srcQty - add;
        if (rem <= 0) {
          this.removeSelectedFromSource();
        } else if (srcEntry) {
          srcEntry.qty = rem;
        }
        this.selected = { source: targetGridId, uid: occ.uid, defId: occ.defId, qty: entryQty(occ), x: occ.x, y: occ.y };
        this.api.onChanged();
        this.render();
        return;
      }

      // Case 2: 1-to-1 Swap if occupied by another revealed item!
      if (occ) {
        if (srcSource === 'belt' && !isConsumable(occ.defId)) {
          this.api.toast('퀵 벨트 자리에는 소모품과만 교체할 수 있습니다.');
          return;
        }
        if (sameGrid) {
          const srcEntry = srcGrid.items.find(i => i.uid === this.selected.uid);
          if (!srcEntry) return;
          const oldX = srcEntry.x, oldY = srcEntry.y;
          srcEntry.x = occ.x; srcEntry.y = occ.y;
          occ.x = oldX; occ.y = oldY;
          this.selected = { source: targetGridId, uid: srcEntry.uid, defId: srcEntry.defId, qty: entryQty(srcEntry), x: srcEntry.x, y: srcEntry.y };
        } else if (srcSource === 'belt') {
          const inv = this.api.getInventory();
          const belt = ensureBelt(inv);
          const beltEntry = belt.slots[this.selected.beltSlot];
          if (!beltEntry) return;
          removeItem(targetGrid, occ.uid);
          belt.slots[this.selected.beltSlot] = { uid: occ.uid, defId: occ.defId, qty: entryQty(occ), revealed: true };
          targetGrid.items.push({ uid: beltEntry.uid, defId: beltEntry.defId, qty: entryQty(beltEntry), x: col, y: row, rot: 0, rotated: false, revealed: true });
          this.selected = { source: targetGridId, uid: beltEntry.uid, defId: beltEntry.defId, qty: entryQty(beltEntry), x: col, y: row };
        } else if (srcGrid) {
          const srcEntry = srcGrid.items.find(i => i.uid === this.selected.uid);
          if (!srcEntry) return;
          const sx = srcEntry.x, sy = srcEntry.y;
          removeItem(srcGrid, srcEntry.uid);
          removeItem(targetGrid, occ.uid);
          srcEntry.x = col; srcEntry.y = row; srcEntry.revealed = true;
          occ.x = sx; occ.y = sy; occ.revealed = true;
          targetGrid.items.push(srcEntry);
          srcGrid.items.push(occ);
          this.selected = { source: targetGridId, uid: srcEntry.uid, defId: srcEntry.defId, qty: entryQty(srcEntry), x: col, y: row };
        } else if (srcSource === 'ground') {
          const removed = this.removeSelectedFromSource();
          if (!removed) return;
          removeItem(targetGrid, occ.uid);
          targetGrid.items.push({ uid: removed.uid, defId: removed.defId, qty: entryQty(removed), x: col, y: row, rot: 0, rotated: false, revealed: true });
          if (!autoPlace(targetGrid, occ, true) && !tryAutoLoot(this.api.getInventory(), occ)) {
            this.api.dropToGround(occ);
          }
          this.selected = { source: targetGridId, uid: removed.uid, defId: removed.defId, qty: entryQty(removed), x: col, y: row };
        }
        this.api.onChanged();
        this.render();
        return;
      }

      // Case 3: Move into empty cell!
      const removed = this.removeSelectedFromSource();
      if (!removed) return;
      const placed = {
        uid: removed.uid,
        defId: removed.defId,
        qty: entryQty(removed),
        x: col,
        y: row,
        rot: 0,
        rotated: false,
        revealed: true
      };
      if (removed.fromBase) placed.fromBase = true;
      targetGrid.items.push(placed);
      this.selected = { source: targetGridId, uid: placed.uid, defId: placed.defId, qty: placed.qty, x: col, y: row };
      this.api.onChanged();
      this.render();
    }

    moveSelectedTo(targetGridId) {
      if (!this.selected || this.selected.source === targetGridId) return;
      const toGrid = this.gridFor(targetGridId);
      if (!toGrid) { this.api.toast('장착된 카고 트레일러가 없습니다.'); return; }
      const srcEntry = this.selected.source === 'belt'
        ? ensureBelt(this.api.getInventory()).slots[this.selected.beltSlot]
        : (this.selected.source === 'ground' ? null : this.gridFor(this.selected.source)?.items.find(i => i.uid === this.selected.uid));
      const qty = entryQty(srcEntry || this.selected);
      if (!canFitQty(toGrid, this.selected.defId, qty, true, true)) {
        this.api.toast(`${toGrid.name}에 빈 공간이 부족합니다.`);
        return;
      }
      const removed = this.removeSelectedFromSource();
      if (!removed) return;
      autoPlace(toGrid, { ...removed, qty: entryQty(removed), revealed: true }, true);
      const placed = toGrid.items.find(i => i.uid === removed.uid) || toGrid.items.find(i => i.defId === removed.defId);
      this.selected = placed ? { source: targetGridId, uid: placed.uid, defId: placed.defId, qty: entryQty(placed), x: placed.x, y: placed.y } : null;
      this.api.onChanged();
      this.render();
    }

    transferSelected() {
      if (!this.selected) return;
      if (this.selected.source === 'ground') { this.quickPickGround(this.selected.uid); return; }
      if (this.selected.source === 'belt') {
        const dest = activeBagGrid(this.api.getInventory()) ? 'bag' : 'safe';
        this.moveSelectedTo(dest);
        return;
      }
      if (this.mode === 'container') {
        if (this.selected.source === 'container') {
          const inv = this.api.getInventory();
          const bag = activeBagGrid(inv);
          const entry = this.gridFor('container')?.items.find(i => i.uid === this.selected.uid);
          const qty = entryQty(entry || this.selected);
          if (bag && canFitQty(bag, this.selected.defId, qty, true, true)) { this.moveSelectedTo('bag'); return; }
          if (isConsumable(this.selected.defId) && (findEmptyBeltSlot(inv) >= 0 || ensureBelt(inv).slots.some(s => s && s.defId === this.selected.defId && entryQty(s) < maxStackOf(s.defId)))) {
            this.moveSelectedToBelt(); return;
          }
          this.moveSelectedTo('safe');
        } else {
          this.moveSelectedTo('container');
        }
        return;
      }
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
        if (it.revealed === false) continue;
        if (autoPlace(toGrid, { ...it, revealed: true }, true)) { removeItem(fromGrid, it.uid); moved += entryQty(it); }
      }
      this.selected = null;
      this.api.onChanged();
      this.api.toast(moved ? `확인된 아이템 ${moved}개를 ${toGrid.name}으로 옮겼습니다.` : '옮길 수 있는 확인된 아이템이나 공간이 없습니다.');
      this.render();
    }

    pullAllFromContainer() {
      const fromGrid = this.activeContainer?.grid;
      if (!fromGrid) return;
      const inv = this.api.getInventory();
      let moved = 0;
      for (const it of fromGrid.items.slice()) {
        if (it.revealed === false) continue;
        if (tryAutoLoot(inv, it)) { removeItem(fromGrid, it.uid); moved += entryQty(it); }
      }
      this.selected = null;
      this.api.onChanged();
      this.api.toast(moved ? `${this.activeContainer.spec.name}에서 ${moved}개를 회수했습니다.` : '트레일러·벨트·금고에 빈 공간이 없거나 수색 중입니다.');
      this.render();
    }

    swapTrailers() {
      if (!this.otherTrailer) return;
      this.stopSearch();
      const prev = this.api.swapTrailer(this.otherTrailer);
      this.otherTrailer = prev;
      this.selected = null;
      this.api.onChanged();
      this.render();
      if (this.otherTrailer) this.startSearchQueue('other');
    }

    quickPickGround(uid) {
      const ground = this.api.getNearbyGround().find(g => g.uid === uid);
      if (!ground) return;
      const inv = this.api.getInventory();
      const where = tryAutoLoot(inv, ground);
      if (!where) {
        this.selected = { source: 'ground', uid: ground.uid, defId: ground.defId, qty: entryQty(ground) };
        this.api.toast('트레일러·벨트·금고에 빈 공간이 없습니다. 좌측에서 정리하세요.');
        this.render();
        return;
      }
      this.api.removeGround(uid);
      const def = ITEMS[ground.defId];
      const label = where === 'safe' ? '안전 금고' : where === 'belt' ? '소모품 퀵 벨트' : '카고 트레일러';
      this.api.toast(`${def.name}${entryQty(ground) > 1 ? ` ×${entryQty(ground)}` : ''} 획득 (${label})`);
      if (this.selected?.uid === uid) this.selected = null;
      this.api.onChanged();
      this.render();
    }

    dropSelected() {
      if (!this.selected || this.selected.source === 'ground') return;
      const entry = this.removeSelectedFromSource();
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
      if (this.selected.source === 'belt') {
        consumeBeltOne(this.api.getInventory(), this.selected.beltSlot);
        const rem = ensureBelt(this.api.getInventory()).slots[this.selected.beltSlot];
        if (!rem) this.selected = null;
        else this.selected.qty = entryQty(rem);
      } else if (this.selected.source === 'ground') {
        this.api.removeGround(this.selected.uid);
        this.selected = null;
      } else {
        const g = this.gridFor(this.selected.source);
        consumeOne(g, this.selected.uid);
        const rem = g?.items.find(i => i.uid === this.selected.uid);
        if (!rem) this.selected = null;
        else this.selected.qty = entryQty(rem);
      }
      const closeAfter = !!(def.use.extractFlare || def.use.strikeFlare || def.use.fragBlast || def.use.molotov || def.use.empRadius);
      if (closeAfter) {
        this.hide();
        this.api.consumeItem(def);
      } else {
        this.api.consumeItem(def);
        this.api.onChanged();
        this.render();
      }
    }

    dismantleSelected() {
      if (!this.selected || this.selected.source === 'ground' || this.selected.source === 'container' || this.selected.source === 'other') return;
      const prev = previewDismantle(this.selected.defId);
      if (!prev) return;
      const inv = this.api.getInventory();
      const srcGrid = this.selected.source === 'belt' ? null : this.gridFor(this.selected.source);
      const removed = this.selected.source === 'belt'
        ? consumeBeltOne(inv, this.selected.beltSlot)
        : consumeOne(srcGrid, this.selected.uid);
      if (!removed) return;
      let dropped = 0;
      const partsList = [];
      for (const out of prev.outputs) {
        partsList.push(`${out.def.short}×${out.count}`);
        const entry = { uid: nextUid++, defId: out.defId, qty: out.count, rot: 0, rotated: false, revealed: true };
        if (srcGrid && autoPlace(srcGrid, entry, true)) continue;
        if (tryAutoLoot(inv, entry)) continue;
        this.api.dropToGround(entry);
        dropped += out.count;
      }
      const stillThere = this.selected.source === 'belt'
        ? ensureBelt(inv).slots[this.selected.beltSlot]
        : srcGrid?.items.find(i => i.uid === this.selected.uid);
      if (!stillThere) this.selected = null;
      else this.selected.qty = entryQty(stillThere);
      this.api.onDismantle?.();
      this.api.onChanged();
      this.api.toast(`${prev.src.name} 1개 분해 완료 → ${partsList.join(', ')}${dropped ? ` (공간 부족 ${dropped}개 바닥 드롭)` : ''}`);
      this.render();
    }

    craftRecipe(recipeId) {
      const inv = this.api.getInventory();
      const res = craftInInventory(inv, recipeId, entry => this.api.dropToGround(entry));
      if (!res.ok) { this.api.toast(res.reason); return; }
      this.api.onCraft?.();
      this.api.onChanged();
      const toGround = res.placedWhere.includes('ground');
      this.api.toast(`🔧 ${res.output.name} 현장 제작 완료!${toGround ? ' (공간 부족으로 바닥에 배치)' : ''}`);
      this.render();
    }

    renderDismantlePreviewHtml(defId, canExecute) {
      const prev = previewDismantle(defId);
      if (!prev) return '';
      const chips = prev.outputs.map(o => {
        const rar = RARITIES[o.def.rarity];
        return `<span class="dismantle-part-chip" style="border-color:${rar.border};background:${rar.bg}">
          <span class="dismantle-mini-svg">${itemSvg(o.def)}</span>
          <b style="color:${rar.color}">${o.def.name}</b>
          <em>×${o.count}</em>
          <small>${Math.round(o.def.weight * o.count)}kg</small>
        </span>`;
      }).join('');
      const wtClass = prev.weightDelta < 0 ? 'lighter' : '';
      const wtTxt = prev.weightDelta < 0
        ? `${Math.round(prev.src.weight)}kg → ${Math.round(prev.outKg)}kg (${Math.round(prev.weightDelta)}kg 경량화!)`
        : `${Math.round(prev.src.weight)}kg → ${Math.round(prev.outKg)}kg`;
      return `<div class="dismantle-preview-bar">
        <div class="dismantle-preview-head">
          <strong>🔧 분해 시 획득 부품 미리보기</strong>
          <span class="dismantle-note">${prev.note}</span>
          <span class="dismantle-wt ${wtClass}">${wtTxt} · 합계 ${prev.outVal} C</span>
          ${canExecute
            ? `<button type="button" class="dismantle-exec-btn" data-loot-act="dismantle">🔧 1개 분해</button>`
            : `<span class="dismantle-hint">가방/금고로 회수 후 분해 가능</span>`}
        </div>
        <div class="dismantle-chip-row">${chips}</div>
      </div>`;
    }

    renderCraftPane(inv) {
      const counts = inventoryCounts(inv);
      const cards = CRAFT_RECIPES.map(rec => {
        const out = ITEMS[rec.output], outRar = RARITIES[out.rarity];
        const ok = canCraftWithCounts(counts, rec);
        const inputsHtml = rec.inputs.map(([id, need]) => {
          const d = ITEMS[id], own = counts[id] || 0, enough = own >= need;
          return `<span class="craft-ing ${enough ? 'ok' : 'lack'}">
            <span class="craft-mini-svg">${itemSvg(d)}</span>
            <span>${d.short}</span>
            <b>${own}/${need}</b>
          </span>`;
        }).join('<span class="craft-plus">+</span>');
        return `<div class="craft-card ${ok ? 'is-ready' : ''}">
          <div class="craft-out" style="border-color:${outRar.border};background:${outRar.bg}">
            <div class="craft-out-svg">${itemSvg(out)}</div>
            <div>
              <strong style="color:${outRar.color}">${out.name}</strong>
              <small>${Math.round(out.weight)}kg · ${out.use ? out.use.desc : out.price + ' C'}</small>
            </div>
          </div>
          <div class="craft-formula">
            <div class="craft-inputs">${inputsHtml}</div>
            <button type="button" class="craft-go-btn" data-loot-act="craftRecipe" data-recipe-id="${rec.id}" ${ok ? '' : 'disabled'}>제작</button>
          </div>
          <div class="craft-note">${rec.note}</div>
        </div>`;
      }).join('');
      return `<section class="craft-drawer">
        <div class="loot-pane-head">
          <strong>🔧 현장 간이 제작 (분해 부품 + 일상 재료 조합)</strong>
          <span>필요 재료 보유 현황을 미리 확인하고 즉시 제작하세요</span>
        </div>
        <div class="craft-grid">${cards}</div>
      </section>`;
    }

    renderBeltHtml(inv) {
      const belt = ensureBelt(inv);
      const st = beltStats(inv);
      const getNeeds = defId => this.api.getItemNeeds?.(defId) || [];
      const slotsHtml = belt.slots.map((entry, idx) => {
        const def = entry ? ITEMS[entry.defId] : null;
        const rar = def ? RARITIES[def.rarity] : null;
        const qty = entry ? entryQty(entry) : 0;
        const sel = this.selected?.source === 'belt' && this.selected?.beltSlot === idx;
        return `<div class="loot-belt-slot${entry ? ' filled' : ''}${sel ? ' is-selected' : ''}" data-belt-slot="${idx}"
          ${entry ? `data-drag-item="1" data-item-uid="${entry.uid}" data-source="belt" data-belt-idx="${idx}"` : ''}
          style="${rar ? `--rar:${rar.color};--rar-bg:${rar.bg};--rar-b:${rar.border}` : ''}"
          title="${def ? `[${idx + 1}] ${def.name}${qty > 1 ? ` ×${qty}` : ''} · ${def.use.desc}` : `[${idx + 1}] 빈 퀵 벨트 슬롯 (소모품 전용 · 중첩 가능)`}">
          <span class="belt-keycap">${idx + 1}</span>
          ${def ? `${renderNeedDotHtml(def.id, getNeeds)}${itemSvg(def)}<span class="belt-slot-name">${def.short}</span>${qty > 1 ? `<span class="loot-qty-badge">×${qty}</span>` : ''}` : '<span class="belt-empty-txt">소모품</span>'}
        </div>`;
      }).join('');
      return `<section class="loot-grid-section belt-section">
        <div class="loot-grid-head">
          <strong>소모품 전용 퀵 벨트 <em class="belt-tag">숫자키 1~${belt.maxSlots} · 중첩 가능</em></strong>
          <span>${st.used}/${belt.maxSlots}칸 (${st.count}개) · ${Math.round(st.weight)}kg</span>
        </div>
        <div class="loot-belt-slots">${slotsHtml}</div>
      </section>`;
    }

    renderGridHtml(grid, gridId, subtitle = '', extraBtn = '') {
      if (!grid) {
        return `<section class="loot-grid-section empty-trailer">
          <div class="loot-grid-head"><strong>카고 트레일러 미장착</strong><span class="risk-tag">가방 없음</span></div>
          <p class="no-trailer-note">차량 뒤에 연결된 카고 트레일러가 없습니다.<br>도심 거리의 주차된 트레일러 옆에서 <kbd>E</kbd>를 눌러 연결하세요!<br>안전 금고와 소모품 퀵 벨트는 트레일러 없이도 사용할 수 있습니다.</p>
        </section>`;
      }
      const revItems = grid.items.filter(it => it.revealed !== false);
      const unrevCount = grid.items.length - revItems.length;
      const st = gridStats({ cols: grid.cols, rows: grid.rows, items: revItems });
      const cellPx = grid.cols >= 10 ? 64 : 70;
      const cells = [];
      for (let r = 0; r < grid.rows; r++) {
        for (let c = 0; c < grid.cols; c++) {
          cells.push(`<div class="loot-cell" data-grid-cell="1" data-grid-id="${gridId}" data-col="${c}" data-row="${r}"></div>`);
        }
      }
      const getNeeds = defId => this.api.getItemNeeds?.(defId) || [];
      const itemsHtml = grid.items.map(it => {
        const sel = this.selected?.uid === it.uid && this.selected?.source === gridId;
        return renderPlacedItemHtml(it, cellPx, sel, `data-item-uid="${it.uid}" data-source="${gridId}"`, {
          searchingUid: this.searching?.gridId === gridId ? this.searching.uid : null,
          getItemNeeds: getNeeds
        });
      }).join('');
      const badge = gridId === 'safe' ? '<em class="safe-tag">사망 시 보존</em>'
        : gridId === 'other' ? '<em class="other-tag">신규 트레일러</em>'
        : gridId === 'container' ? '<em class="cont-tag">현장 수색 상자</em>'
        : '<em class="risk-tag">사망 시 트레일러째 유실</em>';
      const statsHtml = unrevCount > 0
        ? `<em class="search-live-pill">⌕ 수색 중 (남은 미확인 ${unrevCount}칸)</em> · 확인 ${st.count}개 · <b>${st.value.toLocaleString()} C</b>`
        : `${st.used}/${st.total}칸 (${st.count}개) · ${Math.round(st.weight)}kg · <b>${st.value.toLocaleString()} C</b>`;
      return `<section class="loot-grid-section ${gridId}">
        <div class="loot-grid-head">
          <strong>${grid.name} ${badge}</strong>
          <span data-grid-head-stats="${gridId}">${statsHtml}</span>
        </div>
        ${subtitle || extraBtn ? `<div class="loot-grid-sub">${subtitle || '<span></span>'}${extraBtn}</div>` : ''}
        <div class="loot-grid-scroll">
          <div class="loot-grid-board" data-board-id="${gridId}" data-cols="${grid.cols}" data-rows="${grid.rows}" data-cell-px="${cellPx}"
            style="width:${grid.cols * cellPx}px;height:${grid.rows * cellPx}px;grid-template-columns:repeat(${grid.cols},${cellPx}px);grid-template-rows:repeat(${grid.rows},${cellPx}px)">
            ${cells.join('')}
            ${itemsHtml}
          </div>
        </div>
      </section>`;
    }

    renderSelectedBar() {
      if (!this.selected) {
        return `<div class="loot-action-bar is-empty">드래그로 이동·합치기·즉시 교체 · 더블클릭/<kbd>Shift</kbd>+클릭 빠른 이동 · 우클릭 중첩 나누기 · 노란 점(●) 마우스 오버로 임무 진행도 확인</div>`;
      }
      const def = ITEMS[this.selected.defId], rar = RARITIES[def.rarity];
      const liveEntry = this.selected.source === 'belt'
        ? ensureBelt(this.api.getInventory()).slots[this.selected.beltSlot]
        : (this.selected.source === 'ground' ? this.api.getNearbyGround().find(g => g.uid === this.selected.uid) : this.gridFor(this.selected.source)?.items.find(i => i.uid === this.selected.uid));
      const qty = entryQty(liveEntry || this.selected);
      const inGround = this.selected.source === 'ground';
      const inBelt = this.selected.source === 'belt';
      let transferLabel = '자동 줍기';
      if (this.mode === 'container') transferLabel = this.selected.source === 'container' ? '내 가방으로 회수' : '상자에 넣기';
      else if (this.mode === 'trailer') transferLabel = this.selected.source === 'other' ? '내 트레일러로 옮기기' : '새 트레일러로 옮기기';
      else if (inBelt) transferLabel = '벨트 해제 → 가방';
      else if (!inGround) transferLabel = this.selected.source === 'safe' ? '트레일러로 이동' : '안전 금고로 보호';

      const canDismantleHere = !inGround && this.selected.source !== 'container' && this.selected.source !== 'other';
      const dismantleHtml = this.renderDismantlePreviewHtml(def.id, canDismantleHere);

      return `<div class="loot-action-bar" style="--rar:${rar.color}">
        <div class="loot-sel-info">
          <b class="loot-rar-pill" style="background:${rar.bg};border-color:${rar.border};color:${rar.color}">${rar.label} · ${def.cat}</b>
          <strong>${def.name}${qty > 1 ? ` ×${qty}` : ''}</strong>
          <span>최대 ${def.maxStack}중첩 · ${+((def.weight || 0) * qty).toFixed(1)}kg · ${(def.price * qty).toLocaleString()} C${def.use ? ' · ' + def.use.desc : ''}</span>
        </div>
        <div class="loot-sel-btns">
          ${qty > 1 && !inGround && !inBelt ? `<button type="button" data-loot-act="split">나누기 (우클릭)</button>` : ''}
          <button type="button" class="primary" data-loot-act="transfer">${transferLabel}</button>
          ${def.use && !inBelt ? `<button type="button" class="belt-btn" data-loot-act="toBelt">퀵 벨트 장착</button>` : ''}
          ${(this.mode === 'trailer' || this.mode === 'container') && this.selected.source !== 'safe' ? `<button type="button" data-loot-act="toSafe">안전 금고</button>` : ''}
          ${def.use ? `<button type="button" class="use-btn" data-loot-act="use">1개 사용</button>` : ''}
          ${!inGround ? `<button type="button" class="danger" data-loot-act="drop">버리기 <kbd>X</kbd></button>` : ''}
        </div>
      </div>${dismantleHtml}`;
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
      const getNeeds = defId => this.api.getItemNeeds?.(defId) || [];
      nearby.sort((a, b) => (b.uid === this.targetUid ? 1 : 0) - (a.uid === this.targetUid ? 1 : 0) || ITEMS[b.defId].price - ITEMS[a.defId].price);
      const cards = nearby.length ? nearby.map(g => {
        const def = ITEMS[g.defId], rar = RARITIES[def.rarity];
        if (!def) return '';
        const qty = entryQty(g);
        const isTarget = g.uid === this.targetUid;
        const sel = this.selected?.uid === g.uid && this.selected?.source === 'ground';
        return `<div class="loot-ground-card${isTarget ? ' is-target' : ''}${sel ? ' is-selected' : ''}" data-drag-item="1" data-item-uid="${g.uid}" data-source="ground"
          style="--rar:${rar.color};--rar-bg:${rar.bg};--rar-b:${rar.border}">
          <div class="loot-ground-icon">${renderNeedDotHtml(def.id, getNeeds)}${itemSvg(def)}${qty > 1 ? `<span class="loot-qty-badge">×${qty}</span>` : ''}</div>
          <div class="loot-ground-copy">
            <div class="loot-ground-top">
              ${isTarget ? '<em class="target-tag">먹으려는 아이템</em>' : ''}
              <span class="loot-rar-text" style="color:${rar.color}">${rar.label}</span>
              <span class="loot-dim-text">${+((def.weight || 0) * qty).toFixed(1)}kg</span>
            </div>
            <strong>${def.name}${qty > 1 ? ` ×${qty}` : ''}</strong>
            <small>${(def.price * qty).toLocaleString()} C · ${def.cat}${def.use ? ' · ' + def.use.desc : ''}</small>
          </div>
          <button type="button" class="loot-pick-btn" data-loot-act="quickPick" data-uid="${g.uid}">줍기</button>
        </div>`;
      }).join('') : '<p class="loot-ground-empty">주변 바닥에 떨어진 아이템이 없습니다.</p>';

      return `<section class="loot-ground-pane" data-drop-ground="1">
        <div class="loot-pane-head"><strong>주변 바닥 아이템 (${nearby.length})</strong><span>드래그해서 버리기·줍기 가능</span></div>
        <div class="loot-ground-list">${cards}</div>
      </section>`;
    }

    renderContainerPane() {
      const box = this.activeContainer;
      if (!box) return '';
      const sp = box.spec;
      const revItems = box.grid.items.filter(it => it.revealed !== false);
      const unrevCount = box.grid.items.length - revItems.length;
      const revQty = revItems.reduce((s, it) => s + entryQty(it), 0);
      const sub = `<span>${sp.cols}×${sp.rows} (${sp.cols * sp.rows}칸) · 확인된 물품 드래그·더블클릭으로 즉시 회수</span>`;
      const bulk = `<div class="trailer-swap-actions">
        <button type="button" class="trailer-swap-btn" data-loot-act="pullAllFromContainer" ${revQty ? '' : 'disabled'}>${unrevCount > 0 ? `← 확인된 물품 모두 회수 (${revQty}개 · 수색 중...)` : `← 들어있는 물품 모두 회수 (${revQty}개)`}</button>
      </div>`;
      return `<div class="loot-inv-column">
        ${this.renderGridHtml(box.grid, 'container', sub)}
        ${bulk}
      </div>`;
    }

    renderOtherTrailerPane() {
      const tr = this.otherTrailer;
      if (!tr) return '';
      const sp = tr.spec, rar = RARITIES[sp.rarity];
      const sub = `<span style="color:${rar.color}">${rar.label} · ${sp.cols}×${sp.rows} (${sp.cols * sp.rows}칸) · 기본 견인 감속 −${Math.round(sp.speedPenalty * 100)}%</span>`;
      const actions = `<div class="trailer-swap-actions">
        <button type="button" class="trailer-swap-btn" data-loot-act="swapTrailer">⇄ 이 카고 트레일러로 교체 장착</button>
        <div class="trailer-bulk-row">
          <button type="button" class="secondary-mini" data-loot-act="pullAllFromOther">← 확인된 화물 모두 옮기기</button>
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
      const bagSt = gridStats(activeBagGrid(inv)), safeSt = gridStats(inv.safe), beltSt = beltStats(inv);
      const extCash = this.api.getCashCredits();
      const totalVal = bagSt.value + safeSt.value + beltSt.value + extCash;
      const pen = speedPenaltyInfo(inv, this.api.isWeightIgnored?.());
      const curSpec = inv.trailer?.spec;
      const curSub = curSpec
        ? `<span>${curSpec.cols}×${curSpec.rows} · 기본 견인 감속 −${Math.round(curSpec.speedPenalty * 100)}%</span>`
        : '';
      const bagBtns = curSpec
        ? `<div class="loot-grid-sub-btns"><button type="button" class="secondary-mini" data-loot-act="sortBag">합치기·정렬</button>${this.mode !== 'trailer' ? `<button type="button" class="secondary-mini danger-mini" data-loot-act="unhitch">트레일러 분리</button>` : ''}</div>`
        : '';

      const invPane = `<div class="loot-inv-column">
        ${this.renderBeltHtml(inv)}
        ${this.renderGridHtml(activeBagGrid(inv), 'bag', curSub, bagBtns)}
        ${this.renderGridHtml(inv.safe, 'safe')}
      </div>`;

      let title = '현재 무기 및 전술 인벤토리', eyebrow = 'TACTICAL LOADOUT & QUICK BELT', closeKey = 'F / ESC', bodyHtml = '';
      if (this.mode === 'container') {
        title = `${this.activeContainer?.spec?.name || '보관 상자'} 수색`;
        eyebrow = 'TARKOV-STYLE SEQUENTIAL CONTAINER SEARCH';
        closeKey = 'E / ESC';
        bodyHtml = `<div class="loot-split trailer-mode">${invPane}${this.renderContainerPane()}</div>`;
      } else if (this.mode === 'pickup') {
        title = '적재 공간 정리 및 바닥 전리품 회수';
        eyebrow = 'EXTRACTION LOOT ORGANIZER';
        closeKey = 'E / ESC';
        bodyHtml = `<div class="loot-split pickup-mode">${invPane}${this.renderGroundPane()}</div>`;
      } else if (this.mode === 'trailer') {
        title = '카고 트레일러 수색 · 화물 이동 및 교체';
        eyebrow = 'CARGO TRAILER SEARCH & TRANSFER';
        closeKey = 'E / ESC';
        bodyHtml = `<div class="loot-split trailer-mode">${invPane}${this.renderOtherTrailerPane()}</div>`;
      } else {
        bodyHtml = `<div class="loot-split loadout-mode">${this.renderWeaponPane()}${invPane}</div>`;
      }

      const counts = inventoryCounts(inv);
      const readyCraftCount = CRAFT_RECIPES.filter(r => canCraftWithCounts(counts, r)).length;
      const extractMult = Number(this.api.getExtractMult?.()) || 1.4;
      const dragText = pen.overloaded
        ? `과적 ${Math.round(pen.totalKg)} / ${Math.round(pen.freeKg)}kg · 속도 −${Math.round(pen.totalDrag * 100)}%`
        : `적재 ${Math.round(pen.totalKg)} / ${Math.round(pen.freeKg)}kg${pen.totalDrag > 0 ? ` · 트레일러 −${Math.round(pen.totalDrag * 100)}%` : ' (여유)'}`;
      this.el.innerHTML = `<div class="loot-modal-card">
        <header class="loot-modal-header">
          <div>
            <small>${eyebrow}</small>
            <h2>${title}</h2>
          </div>
          <div class="loot-header-totals">
            <span class="wt-chip ${pen.overloaded ? 'heavy' : ''}">${dragText}</span>
            <span>총 가치 <b class="gold">${totalVal.toLocaleString()} C</b> (탈출 ×${Math.round(extractMult)}: <b>${Math.round(totalVal * extractMult).toLocaleString()} C</b>)</span>
            <button type="button" class="craft-toggle-btn ${this.craftOpen ? 'is-open' : ''} ${readyCraftCount ? 'has-ready' : ''}" data-loot-act="toggleCraft">🔧 현장 제작${readyCraftCount ? ` (${readyCraftCount})` : ''}</button>
            <button type="button" class="loot-close-btn" data-loot-act="close">닫기 <kbd>${closeKey}</kbd></button>
          </div>
        </header>
        ${this.renderSelectedBar()}
        ${this.craftOpen ? this.renderCraftPane(inv) : ''}
        ${bodyHtml}
      </div>`;
    }
  }

  // =========================================================================
  // 9. PERSISTENT BASE STASH + 3-SLOT GARAGE TRAILER BAY DUAL-PANE UI (Large 68px + Pointer Drag!)
  // =========================================================================
  class StashUI {
    constructor(api) {
      this.api = api;
      this.viewMode = 'stash'; // 'stash' | 'trailers'
      this.activeTrailerSlot = 0;
      this.selectedSource = 'stash'; // 'stash' | 'trailer'
      this.selectedUid = null;
      this._suppressClickUntil = 0;
      this.craftOpen = false;
      this.open = false;
      this.el = document.createElement('div');
      this.el.className = 'loot-modal-backdrop stash-backdrop';
      this.el.hidden = true;
      this.el.setAttribute('role', 'dialog');
      this.el.setAttribute('aria-modal', 'true');
      document.body.appendChild(this.el);

      this.el.addEventListener('click', e => this.onClick(e));
      this.el.addEventListener('dblclick', e => {
        const card = e.target.closest('[data-stash-uid]');
        if (!card || this.viewMode !== 'trailers') return;
        this.selectedSource = card.dataset.paneSource || 'stash';
        this.selectedUid = Number(card.dataset.stashUid);
        this.quickTransferSelected();
      });
      this.el.addEventListener('contextmenu', e => {
        const card = e.target.closest('[data-stash-uid]');
        if (!card) return;
        e.preventDefault();
        this.selectedSource = card.dataset.paneSource || 'stash';
        this.selectedUid = Number(card.dataset.stashUid);
        this.splitSelectedStack();
      });

      bindNeedTooltipEvents(this.el, defId => this.api.getItemNeeds?.(defId) || []);

      this.dragCtrl = attachPointerDrag(this.el, {
        resolveItem: tile => this.resolveStashTile(tile),
        classifyDrop: (item, hit) => this.classifyStashDrop(item, hit),
        onDragEnd: () => { this._suppressClickUntil = performance.now() + 90; },
        onDrop: (item, hit) => this.handleStashDrop(item, hit)
      });
    }

    getBay() {
      return cleanTrailerBay(this.api.getTrailerBay ? this.api.getTrailerBay() : null);
    }

    pickBestTrailerSlot(bay, preferred = null) {
      if (Number.isInteger(preferred) && preferred >= 0 && preferred < GARAGE_TRAILER_SLOTS && bay.slots[preferred]) return preferred;
      if (bay.selectedSlot !== null && bay.slots[bay.selectedSlot]) return bay.selectedSlot;
      const first = bay.slots.findIndex(Boolean);
      return first >= 0 ? first : 0;
    }

    resolveStashTile(tile) {
      const source = tile.dataset.paneSource || 'stash';
      const uid = Number(tile.dataset.stashUid);
      const grid = this.activeGridFor(source, this.api.getStash(), this.getBay());
      const entry = grid?.items.find(i => i.uid === uid);
      if (!entry) return null;
      return { source, uid: entry.uid, defId: entry.defId, qty: entryQty(entry), x: entry.x, y: entry.y, revealed: true };
    }

    classifyStashDrop(dragItem, hit) {
      if (!dragItem || !hit || hit.kind !== 'grid') return 'invalid';
      const targetSource = hit.gridId;
      const dstGrid = this.activeGridFor(targetSource, this.api.getStash(), this.getBay());
      if (!dstGrid) return 'invalid';
      if (dragItem.source === targetSource && dragItem.x === hit.col && dragItem.y === hit.row) return 'same';
      const occ = itemAt(dstGrid, hit.col, hit.row, dragItem.source === targetSource ? dragItem.uid : null);
      if (!occ) return 'ok-move';
      if (occ.defId === dragItem.defId && entryQty(occ) < maxStackOf(occ.defId)) return 'ok-merge';
      return 'ok-swap';
    }

    handleStashDrop(dragItem, hit) {
      const mode = this.classifyStashDrop(dragItem, hit);
      if (mode === 'same' || mode === 'invalid') return;
      this.selectedSource = dragItem.source;
      this.selectedUid = dragItem.uid;
      this.placeSelectedAt(hit.gridId, hit.col, hit.row);
    }

    show(mode = 'stash', focusSlot = null) {
      hideNeedTooltip();
      this.open = true;
      this.viewMode = mode === 'trailers' ? 'trailers' : 'stash';
      const bay = this.getBay();
      this.activeTrailerSlot = this.pickBestTrailerSlot(bay, focusSlot);
      this.selectedSource = 'stash';
      this.selectedUid = null;
      this.el.hidden = false;
      this.render();
    }

    hide() {
      if (!this.open) return;
      this.dragCtrl?.cancel();
      hideNeedTooltip();
      this.open = false;
      this.selectedUid = null;
      this.el.hidden = true;
      this.api.onClose();
    }

    handleKey(e) {
      if (!this.open) return false;
      if (e.code === 'Escape' || (this.viewMode === 'stash' && e.code === 'KeyI') || (this.viewMode === 'trailers' && e.code === 'KeyT')) {
        e.preventDefault();
        this.hide();
        return true;
      }
      if ((e.code === 'KeyX' || e.code === 'Delete') && this.selectedUid) { e.preventDefault(); this.discardSelected(); return true; }
      return true;
    }

    onClick(e) {
      if (performance.now() < this._suppressClickUntil) return;
      if (e.target === this.el) { this.hide(); return; }
      const btn = e.target.closest('button');
      if (btn) {
        const act = btn.dataset.stashAct;
        if (act === 'close') { this.hide(); return; }
        if (act === 'mode') {
          this.viewMode = btn.dataset.mode === 'trailers' ? 'trailers' : 'stash';
          this.activeTrailerSlot = this.pickBestTrailerSlot(this.getBay(), this.activeTrailerSlot);
          this.selectedUid = null;
          this.render();
          return;
        }
        if (act === 'sort') { this.sortTarget('stash'); return; }
        if (act === 'sortTrailer') { this.sortTarget('trailer'); return; }
        if (act === 'unloadTrailer') { this.unloadActiveTrailer(); return; }
        if (act === 'selectTrailerSlot') { this.toggleSortieTrailer(Number(btn.dataset.slot)); return; }
        if (act === 'inspectTrailerSlot') { this.activeTrailerSlot = Number(btn.dataset.slot); this.selectedUid = null; this.render(); return; }
        if (act === 'scrapTrailerSlot') { this.scrapTrailerSlot(Number(btn.dataset.slot)); return; }
        if (act === 'transfer') { this.quickTransferSelected(); return; }
        if (act === 'split') { this.splitSelectedStack(); return; }
        if (act === 'dismantle') { this.dismantleSelected(); return; }
        if (act === 'craftRecipe') { this.craftRecipe(btn.dataset.recipeId); return; }
        if (act === 'toggleCraft') { this.craftOpen = !this.craftOpen; this.render(); return; }
        if (act === 'sell') { this.sellSelected(false); return; }
        if (act === 'sellAll') { this.sellSelected(true); return; }
        if (act === 'discard') { this.discardSelected(); return; }
        if (act === 'upgrade') { this.upgradeStash(); return; }
        if (act === 'upgradeBelt') { this.upgradeBelt(); return; }
      }
      const slotCard = e.target.closest('[data-trailer-card-slot]');
      if (slotCard) {
        const idx = Number(slotCard.dataset.trailerCardSlot);
        if (this.getBay().slots[idx]) {
          this.activeTrailerSlot = idx;
          this.selectedUid = null;
          this.render();
        }
        return;
      }
      const card = e.target.closest('[data-stash-uid]');
      if (card) {
        this.selectedSource = card.dataset.paneSource || 'stash';
        this.selectedUid = Number(card.dataset.stashUid);
        if (e.shiftKey && this.viewMode === 'trailers') { this.quickTransferSelected(); return; }
        this.render();
        return;
      }
      const cell = e.target.closest('[data-stash-cell]');
      if (cell && this.selectedUid) {
        this.placeSelectedAt(cell.dataset.paneSource || 'stash', Number(cell.dataset.col), Number(cell.dataset.row));
      }
    }

    mutateStorage(fn) {
      const nextStash = cloneStash(this.api.getStash());
      const nextBay = cloneTrailerBay(this.getBay());
      const res = fn(nextStash, nextBay);
      if (res !== false) {
        if (this.api.commitBaseStorage) {
          this.api.commitBaseStorage(nextStash, nextBay, res?.creditsDelta || 0, res?.notice || '', res?.beltLevel ?? null);
        } else {
          this.api.commitStash(nextStash, res?.creditsDelta || 0, res?.notice || '', res?.beltLevel ?? null);
        }
        this.render();
      }
    }

    mutateStash(fn) {
      return this.mutateStorage(stash => fn(stash));
    }

    activeGridFor(source, stash, bay) {
      if (source === 'trailer') return bay.slots[this.activeTrailerSlot] || null;
      return stash;
    }

    toggleSortieTrailer(slotIdx) {
      this.mutateStorage((_, bay) => {
        if (!bay.slots[slotIdx]) return false;
        const spec = TRAILER_TYPES[bay.slots[slotIdx].type];
        if (bay.selectedSlot === slotIdx) {
          bay.selectedSlot = null;
          return { notice: `슬롯 ${slotIdx + 1} (${spec.short}) 출격 장착 해제 · 다음 출격 시 3×3 빈 초소형 트레일러 자동 지급` };
        }
        bay.selectedSlot = slotIdx;
        this.activeTrailerSlot = slotIdx;
        return { notice: `슬롯 ${slotIdx + 1} · ${spec.name} 다음 출격 장착 완료!` };
      });
    }

    scrapTrailerSlot(slotIdx) {
      this.mutateStorage((_, bay) => {
        const slot = bay.slots[slotIdx];
        if (!slot) return false;
        if (slot.items.length > 0) {
          this.api.toast('트레일러 내부에 아이템이 남아 있습니다. 먼저 창고로 옮기거나 [전체 하역]을 눌러주세요.');
          return false;
        }
        const spec = TRAILER_TYPES[slot.type] || TRAILER_TYPES.micro;
        const refund = spec.scrapValue || 100;
        bay.slots[slotIdx] = null;
        if (bay.selectedSlot === slotIdx) bay.selectedSlot = null;
        this.activeTrailerSlot = this.pickBestTrailerSlot(bay);
        if (this.selectedSource === 'trailer') this.selectedUid = null;
        return { creditsDelta: refund, notice: `${spec.name} 해체 완료 (+${refund.toLocaleString()} C)` };
      });
    }

    unloadActiveTrailer() {
      this.mutateStorage((stash, bay) => {
        const tr = bay.slots[this.activeTrailerSlot];
        if (!tr || !tr.items.length) { this.api.toast('하역할 아이템이 없습니다.'); return false; }
        let moved = 0;
        const keep = [];
        for (const it of tr.items) {
          const placed = autoPlace(stash, { uid: it.uid || nextUid++, defId: it.defId, qty: entryQty(it), rot: 0, revealed: true }, true);
          if (placed) moved += entryQty(it);
          else keep.push(it);
        }
        tr.items = keep;
        if (this.selectedSource === 'trailer') this.selectedUid = null;
        if (!moved) { this.api.toast('기지 창고 공간이 부족합니다.'); return false; }
        return { notice: keep.length ? `${moved}개 창고로 하역 (${keep.length}칸은 창고 공간 부족으로 남음)` : `트레일러 화물 ${moved}개 전량 기지 창고로 하역 완료!` };
      });
    }

    splitSelectedStack() {
      this.mutateStorage((stash, bay) => {
        const grid = this.activeGridFor(this.selectedSource, stash, bay);
        if (!grid) return false;
        const entry = grid.items.find(i => i.uid === this.selectedUid);
        if (!entry || entryQty(entry) <= 1) return false;
        const fit = findFirstFit(grid, entry.defId);
        if (!fit) { this.api.toast('나눌 빈 칸이 없습니다.'); return false; }
        const cur = entryQty(entry);
        const half = Math.floor(cur / 2);
        entry.qty = cur - half;
        const split = { uid: nextUid++, defId: entry.defId, qty: half, x: fit.x, y: fit.y, rot: 0, rotated: false, revealed: true };
        if (this.selectedSource === 'trailer') split.fromBase = true;
        grid.items.push(split);
        this.selectedUid = split.uid;
        return {};
      });
    }

    placeSelectedAt(targetSource, col, row) {
      this.mutateStorage((stash, bay) => {
        const srcGrid = this.activeGridFor(this.selectedSource, stash, bay);
        const dstGrid = this.activeGridFor(targetSource, stash, bay);
        if (!srcGrid || !dstGrid) return false;
        if (col < 0 || row < 0 || col >= dstGrid.cols || row >= dstGrid.rows) return false;
        const entry = srcGrid.items.find(i => i.uid === this.selectedUid);
        if (!entry) return false;
        const sameGrid = srcGrid === dstGrid;
        const occ = itemAt(dstGrid, col, row, sameGrid ? entry.uid : null);
        const maxS = maxStackOf(entry.defId);

        // 1) Merge identical items up to maxStack!
        if (occ && occ.defId === entry.defId && entryQty(occ) < maxS) {
          const room = maxS - entryQty(occ);
          const cur = entryQty(entry);
          const add = Math.min(room, cur);
          occ.qty = entryQty(occ) + add;
          const rem = cur - add;
          if (rem <= 0) removeItem(srcGrid, entry.uid);
          else entry.qty = rem;
          this.selectedSource = targetSource;
          this.selectedUid = occ.uid;
          return {};
        }

        // 2) Instant 1-to-1 Swap!
        if (occ) {
          const sx = entry.x, sy = entry.y;
          if (sameGrid) {
            entry.x = occ.x; entry.y = occ.y;
            occ.x = sx; occ.y = sy;
          } else {
            removeItem(srcGrid, entry.uid);
            removeItem(dstGrid, occ.uid);
            entry.x = col; entry.y = row;
            occ.x = sx; occ.y = sy;
            if (targetSource === 'trailer') entry.fromBase = true;
            else delete entry.fromBase;
            if (this.selectedSource === 'trailer') occ.fromBase = true;
            else delete occ.fromBase;
            dstGrid.items.push(entry);
            srcGrid.items.push(occ);
            this.selectedSource = targetSource;
          }
          return {};
        }

        // 3) Move to empty cell!
        if (sameGrid) {
          entry.x = col; entry.y = row;
          if (targetSource === 'trailer') entry.fromBase = true;
        } else {
          removeItem(srcGrid, entry.uid);
          const placed = { uid: entry.uid, defId: entry.defId, qty: entryQty(entry), x: col, y: row, rot: 0, rotated: false, revealed: true };
          if (targetSource === 'trailer') placed.fromBase = true;
          dstGrid.items.push(placed);
          this.selectedSource = targetSource;
        }
        return {};
      });
    }

    moveSelectedAt(col, row) {
      return this.placeSelectedAt(this.selectedSource || 'stash', col, row);
    }

    quickTransferSelected() {
      this.mutateStorage((stash, bay) => {
        const targetSource = this.selectedSource === 'trailer' ? 'stash' : 'trailer';
        const srcGrid = this.activeGridFor(this.selectedSource, stash, bay);
        const dstGrid = this.activeGridFor(targetSource, stash, bay);
        if (!srcGrid || !dstGrid) {
          this.api.toast('보관된 트레일러가 없습니다. 도심에서 트레일러를 견인해 탈출해 보세요.');
          return false;
        }
        const entry = srcGrid.items.find(i => i.uid === this.selectedUid);
        if (!entry) return false;
        const placed = autoPlace(dstGrid, { uid: entry.uid, defId: entry.defId, qty: entryQty(entry), rot: 0, fromBase: targetSource === 'trailer', revealed: true }, true);
        if (!placed) {
          this.api.toast(targetSource === 'trailer' ? '트레일러 내부 공간이 부족합니다.' : '기지 창고 공간이 부족합니다.');
          return false;
        }
        removeItem(srcGrid, entry.uid);
        this.selectedSource = targetSource;
        const nextHit = dstGrid.items.find(i => i.uid === entry.uid) || dstGrid.items.find(i => i.defId === entry.defId);
        this.selectedUid = nextHit ? nextHit.uid : null;
        return { notice: targetSource === 'trailer' ? `${ITEMS[entry.defId].name} → 트레일러 적재` : `${ITEMS[entry.defId].name} → 기지 창고 이동` };
      });
    }

    sortTarget(source = 'stash') {
      this.mutateStorage((stash, bay) => {
        const grid = this.activeGridFor(source, stash, bay);
        if (!grid) return false;
        if (!sortGrid(grid)) { this.api.toast('정렬 공간이 부족합니다.'); return false; }
        if (source === 'trailer') for (const it of grid.items) it.fromBase = true;
        return { notice: source === 'trailer' ? '트레일러 내부 아이템을 중첩·정렬했습니다.' : '창고 아이템을 중첩 합치기 및 희귀도 순으로 자동 정리했습니다.' };
      });
    }

    sortStash() { return this.sortTarget('stash'); }

    sellSelected(sellAllStack = false) {
      this.mutateStorage((stash, bay) => {
        const grid = this.activeGridFor(this.selectedSource, stash, bay);
        if (!grid) return false;
        const entry = grid.items.find(i => i.uid === this.selectedUid);
        if (!entry) return false;
        const def = ITEMS[entry.defId];
        const qty = sellAllStack ? entryQty(entry) : 1;
        if (sellAllStack || entryQty(entry) <= 1) {
          removeItem(grid, this.selectedUid);
          this.selectedUid = null;
        } else {
          entry.qty = entryQty(entry) - 1;
        }
        const gain = def.price * qty;
        return { creditsDelta: gain, notice: `${def.name}${qty > 1 ? ` ×${qty}` : ''} 판매 (+${gain.toLocaleString()} C)` };
      });
    }

    dismantleSelected() {
      this.mutateStorage((stash, bay) => {
        const grid = this.activeGridFor(this.selectedSource, stash, bay);
        if (!grid) return false;
        const entry = grid.items.find(i => i.uid === this.selectedUid);
        if (!entry) return false;
        const prev = previewDismantle(entry.defId);
        if (!prev) return false;
        const backup = grid.items.map(it => ({ ...it }));
        consumeOne(grid, this.selectedUid);
        const partsList = [];
        for (const out of prev.outputs) {
          partsList.push(`${out.def.short}×${out.count}`);
          const placed = autoPlace(grid, { uid: nextUid++, defId: out.defId, qty: out.count, rot: 0, fromBase: this.selectedSource === 'trailer', revealed: true }, true);
          if (!placed) {
            grid.items = backup;
            this.api.toast('공간이 부족해 분해할 수 없습니다.');
            return false;
          }
        }
        if (!grid.items.find(i => i.uid === this.selectedUid)) this.selectedUid = null;
        this.api.onDismantle?.();
        return { notice: `${prev.src.name} 1개 분해 완료 → ${partsList.join(', ')}` };
      });
    }

    craftRecipe(recipeId) {
      this.mutateStash(stash => {
        const res = craftInStash(stash, recipeId);
        if (!res.ok) { this.api.toast(res.reason); return false; }
        this.api.onCraft?.();
        return { notice: `🔧 ${res.output.name} 제작 완료!` };
      });
    }

    discardSelected() {
      this.mutateStorage((stash, bay) => {
        const grid = this.activeGridFor(this.selectedSource, stash, bay);
        if (!grid) return false;
        const entry = removeItem(grid, this.selectedUid);
        if (!entry) return false;
        const def = ITEMS[entry.defId];
        this.selectedUid = null;
        return { notice: `${def.name}${entryQty(entry) > 1 ? ` ×${entryQty(entry)}` : ''} 폐기 완료` };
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

    upgradeBelt() {
      const curLv = Math.max(0, Math.min(BELT_LEVELS.length - 1, this.api.getBeltLevel?.() || 0));
      const nextBelt = BELT_LEVELS[curLv + 1];
      if (!nextBelt) return;
      const cur = this.api.getStash();
      const credits = this.api.getCredits();
      const counts = countsInGrid(cur);
      const hasMats = Object.entries(nextBelt.materials).every(([id, need]) => (counts[id] || 0) >= need);
      if (credits < nextBelt.cost || !hasMats) {
        this.api.toast('퀵 벨트 확장에 필요한 크레딧 또는 재료가 부족합니다.');
        return;
      }
      this.mutateStash(stash => {
        for (const [id, need] of Object.entries(nextBelt.materials)) removeByDefId(stash, id, need);
        this.selectedUid = null;
        return {
          creditsDelta: -nextBelt.cost,
          beltLevel: nextBelt.level,
          notice: `소모품 퀵 벨트 확장 완료 · ${nextBelt.slots}칸 (숫자키 1~${nextBelt.slots})!`
        };
      });
    }

    renderGridMarkup(grid, source, cellPx) {
      const cells = [];
      for (let r = 0; r < grid.rows; r++) {
        for (let c = 0; c < grid.cols; c++) {
          cells.push(`<div class="loot-cell" data-stash-cell="1" data-pane-source="${source}" data-col="${c}" data-row="${r}"></div>`);
        }
      }
      const getNeeds = defId => this.api.getItemNeeds?.(defId) || [];
      const itemsHtml = grid.items.map(it => {
        const sel = this.selectedUid === it.uid && this.selectedSource === source;
        return renderPlacedItemHtml(it, cellPx, sel, `data-stash-uid="${it.uid}" data-pane-source="${source}"`, {
          getItemNeeds: getNeeds
        });
      }).join('');
      return `<div class="loot-grid-board stash-grid-board" data-board-id="${source}" data-cols="${grid.cols}" data-rows="${grid.rows}" data-cell-px="${cellPx}"
        style="width:${grid.cols * cellPx}px;height:${grid.rows * cellPx}px;grid-template-columns:repeat(${grid.cols},${cellPx}px);grid-template-rows:repeat(${grid.rows},${cellPx}px)">
        ${cells.join('')}
        ${itemsHtml}
      </div>`;
    }

    renderTrailersDualMode(stash, bay, credits) {
      const baySt = trailerBayStats(bay);
      const activeSlot = bay.slots[this.activeTrailerSlot] || null;
      const stashSt = gridStats(stash);
      const cellPx = 64;

      const slotCards = bay.slots.map((slot, i) => {
        if (!slot) {
          return `<div class="trailer-slot-card is-empty">
            <div class="trailer-slot-top"><span class="trailer-slot-num">GARAGE BAY 0${i + 1}</span><span class="trailer-slot-pill" style="border-color:#3a4c63;color:#7d92ab">비어 있음</span></div>
            <p class="trailer-slot-empty-copy">도심에서 트레일러를 견인한 채 탈출하면 이 슬롯에 자동 저장됩니다.</p>
          </div>`;
        }
        const spec = TRAILER_TYPES[slot.type] || TRAILER_TYPES.micro;
        const rar = RARITIES[spec.rarity];
        const st = gridStats(slot);
        const isSel = bay.selectedSlot === i;
        const isInsp = this.activeTrailerSlot === i;
        return `<div class="trailer-slot-card${isSel ? ' is-selected' : ''}${isInsp ? ' is-inspected' : ''}" data-trailer-card-slot="${i}">
          <div class="trailer-slot-top">
            <span class="trailer-slot-num">GARAGE BAY 0${i + 1}</span>
            ${isSel
              ? `<span class="trailer-slot-pill equipped">★ 다음 출격 장착</span>`
              : `<span class="trailer-slot-pill" style="border-color:${rar.border};color:${rar.color};background:${rar.bg}">${rar.label}</span>`}
          </div>
          <div class="trailer-slot-name" style="color:${isSel ? '#ffd98a' : rar.color}">${spec.name}</div>
          <div class="trailer-slot-meta">${spec.cols}×${spec.rows} (${st.used}/${st.total}칸) · 화물 ${st.count}개 · ${Math.round(st.weight)}kg · 감속 −${Math.round(spec.speedPenalty * 100)}%</div>
          <div class="trailer-slot-actions">
            <button type="button" class="${isSel ? 'select-off' : 'select-go'}" data-stash-act="selectTrailerSlot" data-slot="${i}">${isSel ? '장착 해제' : '출격 장착'}</button>
            <button type="button" data-stash-act="inspectTrailerSlot" data-slot="${i}">${isInsp ? '열람 중' : '내부 열기'}</button>
            <button type="button" class="scrap-btn" data-stash-act="scrapTrailerSlot" data-slot="${i}" title="빈 트레일러를 해체하고 크레딧 환전">해체 +${spec.scrapValue || 100}C</button>
          </div>
        </div>`;
      }).join('');

      const activeGrid = this.selectedSource === 'trailer' ? activeSlot : stash;
      const selEntry = activeGrid?.items?.find(i => i.uid === this.selectedUid) || null;
      const selDef = selEntry ? ITEMS[selEntry.defId] : null;
      const selRar = selDef ? RARITIES[selDef.rarity] : null;
      const selQty = selEntry ? entryQty(selEntry) : 0;
      const selDismantle = selDef ? previewDismantle(selDef.id) : null;
      const dismantleBarHtml = selDismantle ? `<div class="dismantle-preview-bar">
        <span class="dismantle-preview-label">🔧 분해 시 획득 부품 <small>(${Math.round(selDismantle.src.weight)}kg → ${Math.round(selDismantle.outKg)}kg)</small></span>
        <div class="dismantle-chip-row">${selDismantle.outputs.map(o => {
          const r = RARITIES[o.def.rarity];
          return `<span class="dismantle-part-chip" style="border-color:${r.border};background:${r.bg}"><span class="dismantle-mini-svg">${itemSvg(o.def)}</span><b style="color:${r.color}">${o.def.short}</b><em>×${o.count}</em></span>`;
        }).join('')}</div>
        <button type="button" class="dismantle-exec-btn" data-stash-act="dismantle">1개 분해</button>
      </div>` : '';

      const actionBar = selDef ? `<div class="loot-action-bar" style="--rar:${selRar.color}">
        <div class="loot-sel-info">
          <b class="loot-rar-pill" style="background:${selRar.bg};border-color:${selRar.border};color:${selRar.color}">${selRar.label} · ${this.selectedSource === 'trailer' ? '트레일러 적재품' : '기지 창고 보관품'}</b>
          <strong>${selDef.name}${selQty > 1 ? ` ×${selQty}` : ''}</strong>
          <span>${+((selDef.weight || 0) * selQty).toFixed(1)}kg · ${(selDef.price * selQty).toLocaleString()} C</span>
        </div>
        <div class="loot-sel-btns">
          ${activeSlot ? `<button type="button" class="primary" data-stash-act="transfer">${this.selectedSource === 'trailer' ? '기지 창고로 이동 →' : '← 트레일러에 적재'}</button>` : ''}
          ${selQty > 1 ? `<button type="button" data-stash-act="split">나누기</button>` : ''}
          <button type="button" class="use-btn" data-stash-act="sell">${selQty > 1 ? `1개 판매 (+${selDef.price.toLocaleString()}C)` : `판매 (+${selDef.price.toLocaleString()} C)`}</button>
          ${selQty > 1 ? `<button type="button" class="use-btn" data-stash-act="sellAll">전체 판매 (+${(selDef.price * selQty).toLocaleString()}C)</button>` : ''}
          <button type="button" class="danger" data-stash-act="discard">폐기 <kbd>X</kbd></button>
        </div>
      </div>${dismantleBarHtml}` : `<div class="loot-action-bar is-empty">드래그로 트레일러 ↔ 기지 창고 간 이동·합치기·교체 · 더블클릭/<kbd>Shift</kbd>+클릭 빠른 이동 · 우클릭 나누기 · 노란 점(●)으로 임무 진행도 확인</div>`;

      const statusText = baySt.selected
        ? `다음 출격 견인 예정: <strong>슬롯 ${baySt.selectedSlot + 1} · ${TRAILER_TYPES[baySt.selected.type].name}</strong> (${baySt.selected.cols}×${baySt.selected.rows} · 적재 ${gridStats(baySt.selected).count}개 · 미견인 탈출/게임오버 시 유실)`
        : `<span class="bay-fallback">출격 트레일러 미선택</span> · 이 상태로 출발하면 <b>3×3 비어있는 초소형 기본 트레일러</b>가 자동 지급됩니다.`;

      let trailerPaneHtml = '';
      if (activeSlot) {
        const sp = TRAILER_TYPES[activeSlot.type] || TRAILER_TYPES.micro;
        const trSt = gridStats(activeSlot);
        trailerPaneHtml = `<section class="trailer-pane">
          <div class="dual-pane-head">
            <div>
              <strong>슬롯 ${this.activeTrailerSlot + 1} · ${sp.name} (제2 창고)</strong>
              <div><span>${trSt.used}/${trSt.total}칸 (${trSt.count}개) · ${Math.round(trSt.weight)}kg · 가치 <b>${trSt.value.toLocaleString()} C</b></span></div>
            </div>
            <div class="dual-pane-tools">
              <button type="button" class="secondary-mini" data-stash-act="sortTrailer">합치기·정렬</button>
              <button type="button" class="secondary-mini" data-stash-act="unloadTrailer">전체 하역 →</button>
            </div>
          </div>
          <div class="dual-pane-scroll">${this.renderGridMarkup(activeSlot, 'trailer', cellPx)}</div>
        </section>`;
      } else {
        trailerPaneHtml = `<section class="trailer-pane">
          <div class="trailer-empty-pane">
            <strong>보관된 트레일러가 없습니다 (0 / 3)</strong>
            <p>도심 익스트랙션에 출격하면 <b>3×3 빈 초소형 트레일러</b>가 기본 제공되며,<br>필드에서 더 큰 트레일러로 교체하거나 그대로 견인해 탈출하면 차고지에 영구 저장됩니다.</p>
          </div>
        </section>`;
      }

      const stashPaneHtml = `<section class="stash-dual-pane">
        <div class="dual-pane-head">
          <div>
            <strong>${stash.name}</strong>
            <div><span>${stashSt.used}/${stashSt.total}칸 (${stashSt.count}개) · 가치 <b>${stashSt.value.toLocaleString()} C</b></span></div>
          </div>
          <div class="dual-pane-tools">
            <button type="button" class="secondary-mini" data-stash-act="sort">합치기·정렬</button>
          </div>
        </div>
        <div class="dual-pane-scroll">${this.renderGridMarkup(stash, 'stash', cellPx)}</div>
      </section>`;

      this.el.innerHTML = `<div class="loot-modal-card trailer-dual-card">
        <header class="loot-modal-header">
          <div>
            <small>RUSTBELT GARAGE TRAILER BAY · 2ND STASH &amp; SORTIE LOADOUT</small>
            <h2>차고지 트레일러 보관소 (${baySt.count} / ${GARAGE_TRAILER_SLOTS}) · 제2 창고 정리</h2>
          </div>
          <div class="loot-header-totals">
            <div class="stash-mode-tabs">
              <button type="button" class="stash-mode-tab is-active" data-stash-act="mode" data-mode="trailers">차고지 트레일러 (${baySt.count}/3)</button>
              <button type="button" class="stash-mode-tab" data-stash-act="mode" data-mode="stash">창고 · 제작 · 확장</button>
            </div>
            <span>보유 <b class="gold">${credits.toLocaleString()} C</b></span>
            <button type="button" class="loot-close-btn" data-stash-act="close">닫기 <kbd>T / ESC</kbd></button>
          </div>
        </header>
        <div class="trailer-bay-strip">
          <div class="trailer-bay-status"><span>${statusText}</span></div>
          <div class="trailer-slot-grid">${slotCards}</div>
        </div>
        ${actionBar}
        <div class="trailer-dual-body">
          ${trailerPaneHtml}
          ${stashPaneHtml}
        </div>
      </div>`;
    }

    render() {
      const stash = this.api.getStash();
      const bay = this.getBay();
      const credits = this.api.getCredits();
      if (this.viewMode === 'trailers') {
        this.renderTrailersDualMode(stash, bay, credits);
        return;
      }

      this.selectedSource = 'stash';
      const st = gridStats(stash);
      const baySt = trailerBayStats(bay);
      const counts = countsInGrid(stash);
      const nextSpec = STASH_LEVELS[stash.level] || null;
      const curBeltLv = Math.max(0, Math.min(BELT_LEVELS.length - 1, this.api.getBeltLevel?.() || 0));
      const curBeltSpec = BELT_LEVELS[curBeltLv];
      const nextBeltSpec = BELT_LEVELS[curBeltLv + 1] || null;
      const cellPx = 68;

      const selEntry = stash.items.find(i => i.uid === this.selectedUid) || null;
      const selDef = selEntry ? ITEMS[selEntry.defId] : null;
      const selRar = selDef ? RARITIES[selDef.rarity] : null;
      const selQty = selEntry ? entryQty(selEntry) : 0;

      const selDismantle = selDef ? previewDismantle(selDef.id) : null;
      const selDismantleHtml = selDismantle ? `<div class="stash-dismantle-box">
        <div class="stash-dismantle-head"><strong>🔧 분해 시 획득 부품</strong><span>${selDismantle.src.weight}kg → ${selDismantle.outKg}kg</span></div>
        <small>${selDismantle.note}</small>
        <div class="dismantle-chip-row">${selDismantle.outputs.map(o => {
          const r = RARITIES[o.def.rarity];
          return `<span class="dismantle-part-chip" style="border-color:${r.border};background:${r.bg}"><span class="dismantle-mini-svg">${itemSvg(o.def)}</span><b style="color:${r.color}">${o.def.short}</b><em>×${o.count}</em></span>`;
        }).join('')}</div>
      </div>` : '';
      const inspectorHtml = selDef ? `<section class="stash-inspector" style="--rar:${selRar.color}">
        <div class="stash-insp-top">
          <div class="stash-insp-icon" style="background:${selRar.bg};border-color:${selRar.border}">${itemSvg(selDef)}</div>
          <div>
            <span class="loot-rar-pill" style="background:${selRar.bg};border-color:${selRar.border};color:${selRar.color}">${selRar.label} · ${selDef.cat}</span>
            <h3>${selDef.name}${selQty > 1 ? ` ×${selQty}` : ''}</h3>
            <p>최대 ${selDef.maxStack}중첩 · ${+((selDef.weight || 0) * selQty).toFixed(1)}kg · <b>${(selDef.price * selQty).toLocaleString()} C</b></p>
          </div>
        </div>
        ${selDef.use ? `<p class="stash-insp-desc">소모품 효과 (퀵 벨트 장착·중첩 가능): ${selDef.use.desc}</p>` : '<p class="stash-insp-desc">기지 업그레이드, 총기 제작, 부품 분해·제작, 의뢰 납품 및 판매에 사용할 수 있습니다.</p>'}
        ${selDismantleHtml}
        <div class="stash-insp-actions">
          ${selQty > 1 ? `<button type="button" data-stash-act="split">나누기</button>` : ''}
          ${selDismantle ? `<button type="button" class="dismantle-exec-btn" data-stash-act="dismantle">🔧 1개 분해</button>` : ''}
          <button type="button" class="primary" data-stash-act="sell">${selQty > 1 ? `1개 판매 (+${selDef.price.toLocaleString()}C)` : `판매 (+${selDef.price.toLocaleString()} C)`}</button>
          ${selQty > 1 ? `<button type="button" class="primary" data-stash-act="sellAll">전체 판매 (+${(selDef.price * selQty).toLocaleString()}C)</button>` : ''}
          <button type="button" class="danger" data-stash-act="discard">폐기 <kbd>X</kbd></button>
        </div>
      </section>` : `<section class="stash-inspector is-empty">
        <p>좌측 ${st.total}칸 창고에서 아이템을 드래그해 이동·중첩 합치기·즉시 교체를 할 수 있습니다.</p>
        <small>우클릭으로 중첩 나누기 · 좌측 상단 노란 점(●)에 마우스를 올리면 임무·제작 진행도를 바로 확인할 수 있습니다.</small>
      </section>`;

      const beltUpgOk = nextBeltSpec && credits >= nextBeltSpec.cost && Object.entries(nextBeltSpec.materials).every(([id, need]) => (counts[id] || 0) >= need);
      const beltUpgHtml = nextBeltSpec ? `<section class="stash-upgrade-card">
        <div class="stash-upg-head"><strong>소모품 퀵 벨트 확장 (${curBeltSpec.slots}칸 → ${nextBeltSpec.slots}칸)</strong><span>${nextBeltSpec.cost.toLocaleString()} C</span></div>
        <ul class="stash-mat-list">${Object.entries(nextBeltSpec.materials).map(([id, need]) => {
          const own = counts[id] || 0, def = ITEMS[id];
          return `<li class="${own >= need ? 'ok' : ''}"><span>${def?.name || id}</span><b>${own} / ${need}</b></li>`;
        }).join('')}</ul>
        <button type="button" class="trailer-swap-btn" data-stash-act="upgradeBelt" ${beltUpgOk ? '' : 'disabled'}>퀵 벨트 슬롯 +1 (숫자키 1~${nextBeltSpec.slots})</button>
      </section>` : `<section class="stash-upgrade-card"><div class="stash-upg-head"><strong>소모품 퀵 벨트 최대 확장</strong><span>9칸 (1~9)</span></div></section>`;

      const nextUpgOk = nextSpec && credits >= nextSpec.cost && Object.entries(nextSpec.materials).every(([id, need]) => (counts[id] || 0) >= need);
      const stashUpgHtml = nextSpec ? `<section class="stash-upgrade-card">
        <div class="stash-upg-head"><strong>창고 확장 · Lv.${nextSpec.level} (${nextSpec.cols}×${nextSpec.rows} = ${nextSpec.cols * nextSpec.rows}칸)</strong><span>${nextSpec.cost.toLocaleString()} C</span></div>
        <ul class="stash-mat-list">${Object.entries(nextSpec.materials).map(([id, need]) => {
          const own = counts[id] || 0, def = ITEMS[id];
          return `<li class="${own >= need ? 'ok' : ''}"><span>${def?.name || id}</span><b>${own} / ${need}</b></li>`;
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

      const readyCraftCount = CRAFT_RECIPES.filter(r => canCraftWithCounts(counts, r)).length;
      const stashCraftHtml = this.craftOpen ? `<section class="stash-upgrade-card stash-craft-panel">
        <div class="stash-upg-head"><strong>🔧 창고 부품 제작 (${readyCraftCount}개 가능)</strong><button type="button" class="secondary-mini" data-stash-act="toggleCraft">접기</button></div>
        <div class="stash-craft-list">${CRAFT_RECIPES.map(rec => {
          const out = ITEMS[rec.output], r = RARITIES[out.rarity], ok = canCraftWithCounts(counts, rec);
          return `<div class="stash-craft-row ${ok ? 'ok' : ''}">
            <div class="stash-craft-info"><b style="color:${r.color}">${out.name}</b><small>${rec.inputs.map(([id, n]) => `${ITEMS[id].short} ${counts[id] || 0}/${n}`).join(' + ')}</small></div>
            <button type="button" class="craft-go-btn" data-stash-act="craftRecipe" data-recipe-id="${rec.id}" ${ok ? '' : 'disabled'}>제작</button>
          </div>`;
        }).join('')}</div>
      </section>` : `<button type="button" class="craft-toggle-btn stash-craft-open ${readyCraftCount ? 'has-ready' : ''}" data-stash-act="toggleCraft">🔧 창고 부품 제작 열기${readyCraftCount ? ` (${readyCraftCount}개 제작 가능)` : ''}</button>`;

      this.el.innerHTML = `<div class="loot-modal-card stash-modal-card">
        <header class="loot-modal-header">
          <div>
            <small>RUSTBELT BASE STASH · 1×1 STACKABLE GRID</small>
            <h2>기지 전술 창고 · ${stash.name} (${stash.cols}×${stash.rows} = ${st.total}칸)</h2>
          </div>
          <div class="loot-header-totals">
            <div class="stash-mode-tabs">
              <button type="button" class="stash-mode-tab" data-stash-act="mode" data-mode="trailers">차고지 트레일러 (${baySt.count}/3)</button>
              <button type="button" class="stash-mode-tab is-active" data-stash-act="mode" data-mode="stash">창고 · 제작 · 확장</button>
            </div>
            <span class="wt-chip">사용 ${st.used} / ${st.total}칸 (${st.count}개)</span>
            <span>총 가치 <b class="gold">${st.value.toLocaleString()} C</b> · 보유 <b class="gold">${credits.toLocaleString()} C</b></span>
            <button type="button" class="secondary-mini" data-stash-act="sort">합치기·정렬</button>
            <button type="button" class="loot-close-btn" data-stash-act="close">닫기 <kbd>I / ESC</kbd></button>
          </div>
        </header>
        <div class="stash-body">
          <div class="stash-grid-scroll">
            ${this.renderGridMarkup(stash, 'stash', cellPx)}
          </div>
          <aside class="stash-sidebar">
            ${inspectorHtml}
            ${stashCraftHtml}
            ${beltUpgHtml}
            ${stashUpgHtml}
            ${matTrackHtml}
          </aside>
        </div>
      </div>`;
    }
  }

  globalThis.IronLoot = {
    RARITIES, RARITY_DROP_SCALE, SEARCH_DURATIONS, GARAGE_TRAILER_SLOTS, TRAILER_TYPES, TRAILER_ORDER, CONTAINER_TYPES, CONTAINER_ORDER, DISTRICT_CONTAINERS,
    STASH_LEVELS, BELT_LEVELS, ITEMS, ITEM_LIST, SPAWN_TABLES, DISMANTLE_RECIPES, CRAFT_RECIPES,
    entryQty, maxStackOf, itemAt, canFitQty, consumeOne, consumeBeltOne,
    previewDismantle, inventoryCounts, canCraftWithCounts, craftInInventory, craftInStash,
    MONSTER_DROP_RATE, MONSTER_LOOT_TABLES, rollMonsterDrop,
    RAIDER_GRADES, rollRaiderGrade, createRaiderTrailer,
    rollLandmarkLoot, rollRaiderCargo, createContainerObject, createRaiderWreckContainer, createSeaBossRewardContainer, createRockStageRewardContainer, createTrailerObject, createInventory, activeBagGrid, createGrid,
    createTrailerBay, cleanTrailerBay, cloneTrailerBay, serializeTrailerForBay, createTrailerFromSaved, trailerBayStats,
    playerLootThreat, hasLegendaryContent,
    isConsumable, createBelt, ensureBelt, equipBelt, findEmptyBeltSlot, removeBelt, beltStats,
    createStash, cleanStash, cloneStash, countInGrid, countsInGrid, removeByDefId, sortGrid,
    entryRot, getShapeCells, dims, canPlace, findFirstFit, autoPlace, removeItem, gridStats, tryAutoLoot,
    speedPenaltyInfo, quickConsumables, itemSvg, LootUI, StashUI
  };
})();
