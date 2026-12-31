(() => {
  'use strict';
  const FAMILY_NAMES = { pistol: '권총', shotgun: '샷건', chainsaw: '전기톱', rifle: '소총' };
  const stats = [
    ['damage', '한 발 피해', n => String(Math.round(n))],
    ['capacity', '장탄수', n => Math.round(n) + '발'],
    ['rate', '연사 속도', n => Number(n).toFixed(1) + '/초'],
    ['reload', '재장전', n => Number(n).toFixed(2) + '초', true]
  ];
  const meleeStats = [
    ['damage', '절단 피해', n => String(Math.round(n))],
    ['reach', '공격 범위', n => String(Math.round(n))],
    ['rate', '공격 속도', n => Number(n).toFixed(1) + '/초'],
    ['arc', '휘두름 각도', n => Math.round(n * 180 / Math.PI) + '°']
  ];

  function panel(base, { family = 'all', credits = 0 } = {}, close, note) {
    const guns = IronGuns.clean(base.guns);
    const activeEq = IronGuns.equipped(guns);
    const activeTrait = IronGuns.traitInfo(activeEq);
    const activeRar = IronGuns.RARITIES[activeEq.rarity] || IronGuns.RARITIES.common;
    const list = family === 'all' ? IronGuns.all() : (IronGuns.models[family] || []).map(m => ({ ...m, family }));
    const stashCounts = globalThis.IronLoot
      ? IronLoot.countsInGrid(IronLoot.cleanStash(base?.stash || IronLoot.createStash(1)))
      : {};

    const cards = list.map(model => {
      const fam = model.family;
      const spec = IronGuns.spec(model.id);
      const owned = IronGuns.owned(guns, model);
      const isEquipped = guns.equippedModel === model.id;
      const rar = IronGuns.RARITIES[spec.rarity] || IronGuns.RARITIES.common;
      const trait = IronGuns.traitInfo(spec);
      const rows = fam === 'chainsaw' ? meleeStats : stats;
      const armory = new IronArmory.Armory({}, [], fam, [], spec.blockedSlots);
      const craftMats = model.craft ? Object.entries(model.craft) : [];
      const craftReady = craftMats.length > 0 && craftMats.every(([id, need]) => (stashCounts[id] || 0) >= need);

      const traitHtml = trait
        ? `<div class="gunsmith-trait" style="--tr-col:${trait.color}">
            <div class="gunsmith-trait-head"><span>${trait.base?.icon || '★'} ${trait.name}</span><small>고유 특성</small></div>
            <p>${trait.summary || trait.base?.summary || ''}</p>
          </div>`
        : `<div class="gunsmith-trait is-basic"><div class="gunsmith-trait-head"><span>표준 프레임</span><small>기본형</small></div><p>별도 제약 없이 모든 기본 부착물 슬롯을 자유롭게 조합할 수 있습니다.</p></div>`;

      const craftHtml = !owned && craftMats.length
        ? `<div class="gunsmith-recipe">
            <div class="gunsmith-recipe-list">${craftMats.map(([matId, need]) => {
              const own = stashCounts[matId] || 0;
              const def = globalThis.IronLoot?.ITEMS?.[matId];
              return `<span class="gunsmith-mat ${own >= need ? 'is-ok' : ''}">${def?.short || def?.name || matId} <b>${own}/${need}</b></span>`;
            }).join('')}</div>
            <button class="secondary-btn gunsmith-craft-btn ${craftReady ? 'is-ready' : ''}" data-gun-action="craft" data-gun-id="${model.id}" ${craftReady ? '' : 'disabled'}>🔧 재료로 제작</button>
          </div>`
        : '';

      return `<article class="gunsmith-card ${isEquipped ? 'is-equipped' : ''}" data-gun-card="${model.id}" style="--gun-rar:${rar.color};--gun-border:${rar.border};--gun-bg:${rar.bg}">
        <div class="gunsmith-card-head">
          <div class="gunsmith-badges">
            <b class="gunsmith-rar-badge">${rar.label}</b>
            <em class="gunsmith-fam-badge">${FAMILY_NAMES[fam] || fam}</em>
          </div>
          <span>${IronGuns.mode(spec)}</span>
        </div>
        <h3>${spec.title}</h3>
        <div class="gunsmith-preview">${IronWeaponArt.assembly(armory, { prefix: 'shop-' + model.id, skin: model.id, frame: 'shop', keystone: model.keystone || null })}</div>
        ${traitHtml}
        <div class="gunsmith-slot-note">부품 슬롯 · ${spec.slotNote}</div>
        <dl class="gunsmith-stats">${rows.map(([key, label, format]) => {
          return `<div><dt>${label}</dt><dd>${format(spec[key])}</dd></div>`;
        }).join('')}</dl>
        ${owned ? `<div class="gunsmith-actions">
          <button class="${isEquipped ? 'secondary-btn' : 'primary-btn'}" data-gun-action="equip" data-gun-id="${model.id}" ${isEquipped ? 'disabled' : ''}>${isEquipped ? '✓ 출격 장착 중' : '출격 무기로 장착'}</button>
        </div>` : `<div class="gunsmith-acquire">
          <button class="primary-btn gunsmith-buy" data-gun-action="buy" data-gun-id="${model.id}" ${credits < model.price ? 'disabled' : ''}>
            <span>${credits < model.price ? '크레딧 부족' : '💰 구매'}</span><b>${model.price.toLocaleString()} C</b>
          </button>
          ${craftHtml}
        </div>`}
      </article>`;
    }).join('');

    return `${close}<h2 class="modal-title" id="modalTitle">총기 무기고 · 상점 &amp; 제작</h2>
      <div class="gunsmith-toolbar">
        <div class="gunsmith-tabs" role="group" aria-label="총기 분류">
          <button data-gun-family="all" aria-pressed="${family === 'all'}">전체 (${IronGuns.all().length})</button>
          <button data-gun-family="pistol" aria-pressed="${family === 'pistol'}">권총</button>
          <button data-gun-family="rifle" aria-pressed="${family === 'rifle'}">소총</button>
          <button data-gun-family="shotgun" aria-pressed="${family === 'shotgun'}">샷건</button>
          <button data-gun-family="chainsaw" aria-pressed="${family === 'chainsaw'}">전기톱</button>
        </div>
        <span class="gunsmith-wallet" aria-label="보유 크레딧">${credits.toLocaleString()} C</span>
      </div>
      <div class="gunsmith-loadout" style="--gun-rar:${activeRar.color}">
        <div>
          <small>현재 출격 장착 무기 (종류 무관 · 보유 ${IronGuns.ownedList(guns).length}/${IronGuns.all().length}정)</small>
          <strong><span class="gunsmith-rar-inline">[${activeRar.label}]</span> ${activeEq.title} · ${FAMILY_NAMES[activeEq.id] || activeEq.id} (${IronGuns.mode(activeEq)})</strong>
        </div>
        <div class="gunsmith-loadout-trait">
          <small>출격 시 기본 적용 특성</small>
          <strong>${activeTrait ? `${activeTrait.base?.icon || '★'} ${activeTrait.name}` : '표준 범용 프레임 (전 슬롯 개방)'}</strong>
        </div>
      </div>
      <p class="gunsmith-note">각 무기는 고유한 외형·특성·장착 가능 부품 슬롯을 지닙니다. 크레딧으로 구매하거나, 레이더에게서 획득한 총기 부품으로 기지 창고 재료 제작이 가능합니다.</p>
      ${note}<div class="gunsmith-grid">${cards}</div>`;
  }
  globalThis.IronGunsmithView = { panel };
})();
