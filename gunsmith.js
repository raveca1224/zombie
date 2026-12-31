/* Persistent weapon builds with rarity, built-in keystone traits, custom mountable slot layouts, credit purchase & material crafting. */
(() => {
  'use strict';
  const RARITIES = {
    common:    { label: '일반', color: '#aebdc4', bg: 'rgba(174,189,196,.12)', border: '#5c716b' },
    rare:      { label: '희귀', color: '#5cb2ff', bg: 'rgba(92,178,255,.14)',  border: '#3e7bb8' },
    epic:      { label: '영웅', color: '#c88aff', bg: 'rgba(200,138,255,.15)', border: '#8754bd' },
    legendary: { label: '전설', color: '#ffc64a', bg: 'rgba(255,198,74,.16)',  border: '#c7922c' }
  };

  const models = {
    pistol: [
      {
        id: 'p08', code: 'P-08', name: '정밀 권총', rarity: 'common', price: 0, burst: 1,
        slotNote: '표준 전 슬롯 호환', blockedSlots: [], keystone: null
      },
      {
        id: 'p17', code: 'P-17', name: '핀볼 리코셰 권총', rarity: 'rare', price: 320, burst: 1,
        damage: 42, capacity: 14, reload: 1.25, rate: 4.7,
        keystone: { baseId: 'ricochet', tier2Id: null, tier3Id: null },
        blockedSlots: ['stock'], slotNote: '개머리판 장착 불가 · 도탄 특화',
        craft: { gun_part_frame: 2, steel_sheet: 2 },
        look: { metal: '#477685', trim: '#6ee6d8', panel: '#244552', shape: 'square' }
      },
      {
        id: 'p93', code: 'P-93', name: '혈전 버서커 권총', rarity: 'rare', price: 480, burst: 2,
        damage: 44, capacity: 16, reload: 1.20, rate: 4.9,
        keystone: { baseId: 'vampire', tier2Id: null, tier3Id: null },
        blockedSlots: ['scope'], slotNote: '조준경 장착 불가 · 2점사 흡혈',
        craft: { gun_part_frame: 2, gun_part_barrel: 1 },
        look: { metal: '#7a3542', trim: '#f06c7a', panel: '#451a24', shape: 'open' }
      },
      {
        id: 'p_hive', code: 'H-88', name: '벌집 드론 관제 권총', rarity: 'epic', price: 920, burst: 1,
        damage: 38, capacity: 15, reload: 1.18, rate: 5.0,
        keystone: { baseId: 'ps_drone_hive', tier2Id: 'ps_turbo_hangar', tier3Id: null },
        blockedSlots: ['muzzle', 'stock'], slotNote: '총구·개머리판 불가 · 드론 풀슬롯',
        craft: { gun_part_barrel: 2, gun_part_core: 1, pcb_board: 2 },
        look: { metal: '#7a6128', trim: '#ffd670', panel: '#423212', shape: 'square' }
      },
      {
        id: 'p21', code: 'P-21', name: '크로노 메아리 권총', rarity: 'epic', price: 1080, burst: 1,
        damage: 51, capacity: 18, reload: 1.10, rate: 5.2,
        keystone: { baseId: 'chrono', tier2Id: 'time_echo', tier3Id: null },
        blockedSlots: ['magazineBase'], slotNote: '탄창 밑판 불가 · 시간 왜곡 잔상',
        craft: { gun_part_barrel: 2, gun_part_core: 1, capacitor_pack: 1 },
        look: { metal: '#554778', trim: '#c6a4ff', panel: '#2c2247', shape: 'sport' }
      },
      {
        id: 'p_carrier', code: 'G-01', name: '황금 모선 캐리어 권총', rarity: 'legendary', price: 2100, burst: 2,
        damage: 48, capacity: 20, reload: 1.05, rate: 5.4,
        keystone: { baseId: 'ps_carrier_mothership', tier2Id: 'ps_armada_cmd', tier3Id: 'ps_gantrithor' },
        blockedSlots: ['muzzle', 'stock'], slotNote: '총구·개머리판 불가 · 황금 모선 각성',
        craft: { gun_part_core: 2, gun_part_proto: 1, tac_core: 1 },
        look: { metal: '#997524', trim: '#7ce8ff', panel: '#4a360c', shape: 'sport' }
      }
    ],
    rifle: [
      {
        id: 'm01', code: 'M-01', name: '전술 소총', rarity: 'common', price: 0, burst: 1,
        slotNote: '표준 전 슬롯 호환', blockedSlots: [], keystone: null
      },
      {
        id: 'm04', code: 'M-04', name: '무한 과열 코어 소총', rarity: 'rare', price: 380, burst: 1,
        damage: 17, capacity: 32, reload: 1.68, rate: 14.5,
        keystone: { baseId: 'overheat', tier2Id: null, tier3Id: null },
        blockedSlots: ['magazine', 'magazineBase', 'trigger'], slotNote: '탄창·트리거 불가 · 무한 탄약 과열',
        craft: { gun_part_frame: 2, alloy_gear: 2 },
        look: { metal: '#784830', trim: '#ff8a4c', panel: '#422416', shape: 'carbine' }
      },
      {
        id: 'm16', code: 'M-16', name: '지휘관 교향곡 소총', rarity: 'rare', price: 540, burst: 3,
        damage: 19, capacity: 34, reload: 1.60, rate: 14.8,
        keystone: { baseId: 'commander', tier2Id: null, tier3Id: null },
        blockedSlots: ['underbarrel'], slotNote: '하부 유탄 불가 · 승무원 화력 증폭',
        craft: { gun_part_frame: 2, gun_part_barrel: 1, radio: 1 },
        look: { metal: '#3c5678', trim: '#9fb8ff', panel: '#1e304a', shape: 'ridge' }
      },
      {
        id: 'm_grenade', code: 'GL-40', name: '철갑 공성 유탄 소총', rarity: 'epic', price: 980, burst: 1,
        damage: 21, capacity: 24, reload: 1.55, rate: 13.5,
        keystone: { baseId: 'grenade_gun', tier2Id: 'gg_siege', tier3Id: null },
        blockedSlots: ['ammoCase', 'ammoPrimer'], slotNote: '탄피·뇌관 불가 · 전탄 공성 유탄화',
        craft: { gun_part_barrel: 2, gun_part_core: 1, ammo_box: 1 },
        look: { metal: '#6e4e2e', trim: '#f59c52', panel: '#3d2a16', shape: 'bridge' }
      },
      {
        id: 'm36', code: 'M-36', name: '드리프트 포격 소총', rarity: 'epic', price: 1120, burst: 1,
        damage: 23, capacity: 38, reload: 1.50, rate: 15.25,
        keystone: { baseId: 'rammer', tier2Id: 'drift_gunner', tier3Id: null },
        blockedSlots: ['stock'], slotNote: '개머리판 불가 · 대시 장전·자동 유탄',
        craft: { gun_part_barrel: 2, gun_part_core: 1, motor_core: 1 },
        look: { metal: '#855834', trim: '#e8a85c', panel: '#472d18', shape: 'bridge' }
      },
      {
        id: 'm_nuke', code: 'MK-99', name: '전술 핵포 소총', rarity: 'legendary', price: 2250, burst: 1,
        damage: 26, capacity: 18, reload: 1.65, rate: 13.0,
        keystone: { baseId: 'grenade_gun', tier2Id: 'gg_siege', tier3Id: 'gg_nuke' },
        blockedSlots: ['muzzle', 'magazineBase', 'ammoCase'], slotNote: '총구·밑판·탄피 불가 · 전술 핵포탄',
        craft: { gun_part_core: 2, gun_part_proto: 1, rifle_case: 1 },
        look: { metal: '#782e2a', trim: '#ffc64a', panel: '#3d1514', shape: 'bridge' }
      }
    ],
    shotgun: [
      {
        id: 's12', code: 'S-12', name: '펌프 샷건', rarity: 'common', price: 0, burst: 1,
        pellets: 7, damage: 26, capacity: 1, reload: .62, rate: 2.2, range: 410,
        slotNote: '표준 전 슬롯 호환', blockedSlots: [], keystone: null
      },
      {
        id: 's24', code: 'S-24', name: '반동 로켓 샷건', rarity: 'rare', price: 350, burst: 1,
        pellets: 7, damage: 29, capacity: 1, reload: .54, rate: 2.4, range: 385,
        keystone: { baseId: 'sg_recoil', tier2Id: null, tier3Id: null },
        blockedSlots: ['scope'], slotNote: '조준경 불가 · 대시 반동 돌격 특화',
        craft: { gun_part_frame: 2, steel_sheet: 2 },
        look: { metal: '#7a4b32', trim: '#f08e5a', panel: '#45281a', shape: 'sawed' }
      },
      {
        id: 's87', code: 'S-87', name: '고물상 나팔 샷건', rarity: 'rare', price: 520, burst: 1,
        pellets: 8, damage: 31, capacity: 1, reload: .58, rate: 2.3, range: 430,
        keystone: { baseId: 'sg_blunderbuss', tier2Id: null, tier3Id: null },
        blockedSlots: ['barrel'], slotNote: '총열 고정 · 초광역 고철 탄막',
        craft: { gun_part_frame: 2, gun_part_barrel: 1 },
        look: { metal: '#6e5f3c', trim: '#e8c474', panel: '#3d331d', shape: 'trench' }
      },
      {
        id: 's_slug', code: 'SR-50', name: '레일 슬러그 샷건', rarity: 'epic', price: 960, burst: 1,
        pellets: 7, damage: 35, capacity: 1, reload: .56, rate: 2.3, range: 520,
        keystone: { baseId: 'sg_slug', tier2Id: 'sg_rail_slug', tier3Id: null },
        blockedSlots: ['muzzle'], slotNote: '총구 불가 · 초고속 관통 레일 슬러그',
        craft: { gun_part_barrel: 2, gun_part_core: 1, capacitor_pack: 1 },
        look: { metal: '#3c546e', trim: '#f2b866', panel: '#1e2e40', shape: 'trench' }
      },
      {
        id: 's_vamp', code: 'S-66', name: '광폭 도살 샷건', rarity: 'epic', price: 1080, burst: 1,
        pellets: 8, damage: 33, capacity: 1, reload: .52, rate: 2.5, range: 390,
        keystone: { baseId: 'sg_vampire', tier2Id: 'sg_butcher', tier3Id: null },
        blockedSlots: ['scope', 'stock'], slotNote: '조준경·개머리판 불가 · 근접 흡혈 폭주',
        craft: { gun_part_barrel: 2, gun_part_core: 1, armor_plate: 1 },
        look: { metal: '#732836', trim: '#f06c7a', panel: '#3d121c', shape: 'sawed' }
      },
      {
        id: 's99', code: 'S-99', name: '전술 파쇄 대공 샷건', rarity: 'legendary', price: 2150, burst: 1,
        pellets: 9, damage: 38, capacity: 1, reload: .50, rate: 2.5, range: 460,
        keystone: { baseId: 'sg_flak', tier2Id: 'sg_shrapnel_flak', tier3Id: 'sg_vortex_flak' },
        blockedSlots: ['stock'], slotNote: '개머리판 불가 · 공중 파편 중력 집속포',
        craft: { gun_part_core: 2, gun_part_proto: 1, tac_core: 1 },
        look: { metal: '#7a4424', trim: '#ffc64a', panel: '#42200e', shape: 'riot' }
      }
    ],
    chainsaw: [
      {
        id: 'cs09', code: 'CS-09', name: '공성 전기톱', rarity: 'common', price: 0, burst: 1,
        damage: 51, capacity: 0, reload: 0, rate: 1.30, reach: 165, arc: Math.PI * .72,
        slotNote: '표준 전 슬롯 호환', blockedSlots: [], keystone: null
      },
      {
        id: 'cs24', code: 'CS-24', name: '거신 대검 전기톱', rarity: 'rare', price: 360, burst: 1,
        damage: 57, capacity: 0, reload: 0, rate: 1.38, reach: 185, arc: Math.PI * .78,
        keystone: { baseId: 'cs_colossus', tier2Id: null, tier3Id: null },
        blockedSlots: ['scope'], slotNote: '가이드 레일 불가 · 초대형 대검 절단',
        craft: { gun_part_frame: 2, steel_sheet: 3 },
        look: { metal: '#8f5a32', trim: '#ff9e64', panel: '#4d2c16', shape: 'timber' }
      },
      {
        id: 'cs55', code: 'CS-55', name: '돌격 파쇄 전기톱', rarity: 'rare', price: 540, burst: 1,
        damage: 62, capacity: 0, reload: 0, rate: 1.46, reach: 192, arc: Math.PI * .80,
        keystone: { baseId: 'cs_rammer', tier2Id: null, tier3Id: null },
        blockedSlots: ['magazineBase'], slotNote: '가드 밑판 불가 · 부스터 돌격 특화',
        craft: { gun_part_frame: 2, gun_part_barrel: 1 },
        look: { metal: '#6e5230', trim: '#e8a85c', panel: '#3a2814', shape: 'ripper' }
      },
      {
        id: 'cs_flail', code: 'CS-77', name: '철구 사슬 공성톱', rarity: 'epic', price: 980, burst: 1,
        damage: 64, capacity: 0, reload: 0, rate: 1.44, reach: 196, arc: Math.PI * .82,
        keystone: { baseId: 'cs_saw_chassis', tier2Id: 'cs_wrecking_rig', tier3Id: null },
        blockedSlots: ['control'], slotNote: '제어기 불가 · 후방 초대형 철구 2기',
        craft: { gun_part_barrel: 2, gun_part_core: 1, alloy_gear: 2 },
        look: { metal: '#5a4d6e', trim: '#f2995a', panel: '#2d243b', shape: 'ripper' }
      },
      {
        id: 'cs_aegis', code: 'CS-88', name: '불침 방벽 공성톱', rarity: 'epic', price: 1120, burst: 1,
        damage: 63, capacity: 0, reload: 0, rate: 1.48, reach: 198, arc: Math.PI * .82,
        keystone: { baseId: 'cs_fortress_hull', tier2Id: 'cs_aegis_hull', tier3Id: null },
        blockedSlots: ['muzzle'], slotNote: '톱날 끝단 불가 · 에너지 방벽 장갑차',
        craft: { gun_part_barrel: 2, gun_part_core: 1, armor_plate: 2 },
        look: { metal: '#365870', trim: '#89c9e8', panel: '#1a3040', shape: 'timber' }
      },
      {
        id: 'cs99', code: 'CS-99', name: '둠스데이 분쇄 톱', rarity: 'legendary', price: 2200, burst: 1,
        damage: 72, capacity: 0, reload: 0, rate: 1.54, reach: 212, arc: Math.PI * .86,
        keystone: { baseId: 'cs_bulldozer_hull', tier2Id: 'cs_grinder_bumper', tier3Id: 'cs_meat_grinder' },
        blockedSlots: ['scope', 'control'], slotNote: '레일·제어기 불가 · 도로 분쇄기 탱크',
        craft: { gun_part_core: 2, gun_part_proto: 1, motor_core: 2 },
        look: { metal: '#8a3c3c', trim: '#ffc64a', panel: '#471a1c', shape: 'doom' }
      }
    ]
  };

  const allList = Object.entries(models).flatMap(([family, list]) => list.map(model => ({ ...model, family })));
  const byId = Object.fromEntries(allList.map(model => [model.id, model]));
  const get = id => (Object.hasOwn(byId, id) ? byId[id] : null);
  const all = () => allList;
  const owned = (guns, model) => !!model && (!model.price || guns?.owned?.includes(model.id));
  const ownedList = guns => allList.filter(m => owned(guns, m));

  function clean(raw) {
    const ids = Array.isArray(raw?.owned) ? [...new Set(raw.owned.filter(id => get(id)?.price > 0))] : [];
    const guns = { owned: ids, loadouts: {}, equippedModel: 'p08' };
    for (const [family, list] of Object.entries(models)) {
      const selected = raw?.loadouts?.[family];
      const valid = id => get(id)?.family === family && owned(guns, get(id));
      guns.loadouts[family] = { model: valid(selected?.model) ? selected.model : list[0].id, skin: valid(selected?.skin) ? selected.skin : null };
    }
    const rawEq = raw?.equippedModel;
    if (rawEq && get(rawEq) && owned(guns, get(rawEq))) {
      guns.equippedModel = rawEq;
    } else {
      guns.equippedModel = guns.loadouts.pistol.model || 'p08';
    }
    return guns;
  }

  function spec(id) {
    const m = get(id) || byId.p08;
    const { family, code, name, rarity, burst, damage, capacity, reload, rate, pellets, range, reach, arc, keystone, blockedSlots, slotNote, price, craft } = m;
    const base = IronFirearm.profile(family);
    return {
      ...base,
      title: code + ' ' + name,
      code,
      modelId: m.id,
      rarity: rarity || 'common',
      burst,
      damage: damage ?? base.damage,
      capacity: capacity ?? base.capacity,
      reload: reload ?? base.reload,
      rate: rate ?? base.rate,
      pellets: pellets ?? base.pellets ?? 1,
      range: range ?? reach ?? base.range,
      reach: reach ?? base.reach,
      arc: arc ?? base.arc,
      keystone: keystone || null,
      blockedSlots: blockedSlots || [],
      slotNote: slotNote || '표준 전 슬롯 호환',
      price: price || 0,
      craft: craft || null
    };
  }

  function configure(familyOrModelId, guns) {
    const cleaned = clean(guns);
    // If passed an exact weapon model ID (e.g. 'p_carrier' or 'm04'), resolve directly!
    if (get(familyOrModelId)) {
      const m = get(familyOrModelId);
      const validId = owned(cleaned, m) ? m.id : models[m.family][0].id;
      const skinId = cleaned.loadouts[m.family]?.skin || validId;
      return { ...spec(validId), skinId };
    }
    const selected = cleaned.loadouts?.[familyOrModelId];
    const id = selected?.model ?? models[familyOrModelId]?.[0]?.id ?? 'p08';
    return { ...spec(id), skinId: selected?.skin ?? id };
  }

  function equipped(guns) {
    const cleaned = clean(guns);
    return configure(cleaned.equippedModel, cleaned);
  }

  function traitInfo(modelOrSpec) {
    const ks = modelOrSpec?.keystone;
    if (!ks?.baseId || !globalThis.IronKeystones) return null;
    const tmp = IronKeystones.freshState();
    tmp.baseId = ks.baseId;
    tmp.tier2Id = ks.tier2Id || null;
    tmp.tier3Id = ks.tier3Id || null;
    return IronKeystones.resolve(tmp);
  }

  function applyWeaponKeystone(ksState, weaponSpec) {
    const ks = weaponSpec?.keystone;
    if (!ks?.baseId || !ksState) return null;
    ksState.baseId = ks.baseId;
    ksState.tier2Id = ks.tier2Id || null;
    ksState.tier3Id = ks.tier3Id || null;
    return globalThis.IronKeystones ? IronKeystones.resolve(ksState) : null;
  }

  function canCraft(base, id) {
    const model = get(id);
    if (!model?.craft || !globalThis.IronLoot) return { ok: false, counts: {} };
    const stash = IronLoot.cleanStash(base?.stash || IronLoot.createStash(1));
    const counts = IronLoot.countsInGrid(stash);
    const ok = Object.entries(model.craft).every(([mat, need]) => (counts[mat] || 0) >= need);
    return { ok, counts };
  }

  function rollRaiderWeaponDrop(gradeSpec, guns, rand = Math.random) {
    const g = gradeSpec?.grade || 1;
    // Very low chance for complete weapon drop (1.5% -> 10% for T5 Legendary!), otherwise drops gun crafting parts!
    const weaponChances = [0.015, 0.025, 0.04, 0.065, 0.10];
    const chance = weaponChances[Math.max(0, Math.min(4, g - 1))];
    if (rand() < chance) {
      const targetRarities = g >= 5 ? ['legendary', 'epic'] : g === 4 ? ['epic', 'legendary'] : g === 3 ? ['epic', 'rare'] : ['rare'];
      const cleaned = clean(guns);
      let pool = allList.filter(m => m.price > 0 && targetRarities.includes(m.rarity) && !owned(cleaned, m));
      if (!pool.length) pool = allList.filter(m => m.price > 0 && targetRarities.includes(m.rarity));
      if (pool.length) {
        const picked = pool[Math.floor(rand() * pool.length)];
        return { kind: 'weapon', weaponId: picked.id, model: picked };
      }
    }
    // Otherwise drop grade-matched Gun Crafting Part(s)!
    const parts = [];
    if (g >= 5) parts.push('gun_part_proto', 'gun_part_core');
    else if (g === 4) parts.push('gun_part_core', rand() < 0.35 ? 'gun_part_proto' : 'gun_part_barrel');
    else if (g === 3) parts.push('gun_part_barrel', rand() < 0.40 ? 'gun_part_core' : 'gun_part_frame');
    else if (g === 2) parts.push(rand() < 0.55 ? 'gun_part_barrel' : 'gun_part_frame');
    else parts.push('gun_part_frame');
    return { kind: 'parts', parts };
  }

  function unlockWeapon(profile, id) {
    const model = get(id);
    if (!model) return { ok: false, already: false, model: null };
    const guns = clean(profile.data.base.guns);
    if (owned(guns, model)) return { ok: true, already: true, model };
    guns.owned.push(id);
    const next = { ...profile.data, base: { ...profile.data.base, guns } };
    profile.commit(next, { requireSave: false });
    return { ok: true, already: false, model };
  }

  function loseWeapon(profile, id) {
    const model = get(id);
    if (!model) return { lost: false, starterProtected: false, model: null };
    const guns = clean(profile.data.base.guns);
    const fallback = models[model.family]?.[0] || byId.p08;
    if (!model.price || !guns.owned.includes(model.id)) {
      return {
        lost: false,
        starterProtected: !model.price,
        model,
        title: `${model.code} ${model.name}`,
        rarity: model.rarity || 'common',
        fallbackId: fallback.id,
        fallbackTitle: `${fallback.code} ${fallback.name}`
      };
    }
    guns.owned = guns.owned.filter(x => x !== model.id);
    if (guns.loadouts[model.family]?.model === model.id) guns.loadouts[model.family].model = fallback.id;
    if (guns.loadouts[model.family]?.skin === model.id) guns.loadouts[model.family].skin = null;
    if (guns.equippedModel === model.id) guns.equippedModel = fallback.id;
    const next = { ...profile.data, base: { ...profile.data.base, guns } };
    profile.commit(next, { requireSave: false });
    return {
      lost: true,
      starterProtected: false,
      model,
      title: `${model.code} ${model.name}`,
      rarity: model.rarity || 'common',
      fallbackId: fallback.id,
      fallbackTitle: `${fallback.code} ${fallback.name}`
    };
  }

  const mode = s => s.melee ? '근접 광역' : s.pellets > 1 ? s.pellets + '발 산탄' : s.burst > 1 ? s.burst + '점사' : '단발';
  // All weapon types are freely equippable once owned/crafted/bought!
  const locked = () => false;

  function change(profile, action, id) {
    const model = get(id);
    if (!model) return { ok: false, message: '총기를 찾을 수 없습니다.' };
    const { base, credits } = profile.data, { family, price, name } = model;
    const guns = clean(base.guns);
    let cost = 0, message, nextBase = { ...base, guns };

    if (action === 'buy') {
      if (owned(guns, model)) return { ok: false, message: '이미 보유 중입니다.' };
      if (credits < price) return { ok: false, message: '구매에 필요한 크레딧이 부족합니다.' };
      guns.owned.push(id);
      guns.equippedModel = id;
      guns.loadouts[family].model = id;
      guns.loadouts[family].skin = null;
      cost = price;
      message = `${model.code} ${name} 구매 및 출격 무기 장착 완료!`;
    } else if (action === 'craft') {
      if (owned(guns, model)) return { ok: false, message: '이미 보유 중입니다.' };
      if (!model.craft || !globalThis.IronLoot) return { ok: false, message: '제작 레시피가 없는 무기입니다.' };
      const stash = IronLoot.cloneStash(base.stash || IronLoot.createStash(1));
      const counts = IronLoot.countsInGrid(stash);
      for (const [mat, need] of Object.entries(model.craft)) {
        if ((counts[mat] || 0) < need) {
          const def = IronLoot.ITEMS[mat];
          return { ok: false, message: `재료 부족 · ${def?.name || mat} (${counts[mat] || 0}/${need})` };
        }
      }
      for (const [mat, need] of Object.entries(model.craft)) {
        IronLoot.removeByDefId(stash, mat, need);
      }
      guns.owned.push(id);
      guns.equippedModel = id;
      guns.loadouts[family].model = id;
      guns.loadouts[family].skin = null;
      nextBase = { ...base, stash, items: IronLoot.countsInGrid(stash), guns };
      message = `🔧 ${model.code} ${name} 제작 및 출격 무기 장착 완료!`;
    } else {
      if (!owned(guns, model)) return { ok: false, message: '먼저 무기를 구매하거나 제작하세요.' };
      const selected = guns.loadouts[family];
      if (action === 'equip') {
        guns.equippedModel = id;
        selected.model = id;
        selected.skin = null;
        message = `${model.code} ${name}을(를) 출격 무기로 장착했습니다.`;
      } else if (action === 'skin' || action === 'match') {
        selected.skin = action === 'skin' ? id : null;
        message = action === 'skin' ? `${name} 외형을 적용했습니다.` : '장착한 총기의 기본 외형을 사용합니다.';
      } else return { ok: false, message: '선택한 작업을 확인하세요.' };
    }
    const next = { ...profile.data, credits: credits - cost, base: nextBase };
    return profile.commit(next, { requireSave: true }) ? { ok: true, message } : { ok: false, message: '총기 변경을 저장하지 못했습니다. 다시 시도하세요.' };
  }

  globalThis.IronGuns = {
    RARITIES, models, all, get, owned, ownedList, clean, spec, configure, equipped,
    traitInfo, applyWeaponKeystone, canCraft, rollRaiderWeaponDrop, unlockWeapon, loseWeapon, mode, locked, change
  };
})();
