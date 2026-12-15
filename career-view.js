/* ARC Raiders-inspired radial 3-wing skill tree canvas with circular nodes and glowing SVG paths. */
(() => {
  'use strict';
  const {SKILLS, BRANCHES, NODES, status, points, invested, levelInfo} = IronCareer;
  const VIEW_W = 900, VIEW_H = 540, CORE = {x: 450, y: 486};

  const paths = {
    vehicle:'M3 16v-4l3-1 2-4h8l3 4 2 1v4H3Zm3 0v2m12-2v2M8 11h8',
    rifle:'M3 10h11l2 2h5v2h-8l-2 2H8l-2-2H3v-4Zm6 4-1 4',
    utility:'M6 4v16m6-16v16m6-16v16M3 9h6m0 6h6m0-7h6',
    dash:'m5 6 6 6-6 6m8-12 6 6-6 6',
    shield:'M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3Zm0 5v8m-4-4h8',
    cargo:'M4 8 12 4l8 4v9l-8 4-8-4V8Zm0 0 8 4 8-4m-8 4v9',
    brace:'M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3ZM9 9l3 3 3-3m-6 4 3 3 3-3',
    heart:'M3 12h4l2-4 3 8 2-4h7m-9 8S3 15 3 8c0-4 6-5 9-1 3-4 9-3 9 1 0 7-9 12-9 12Z',
    target:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-5 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-4 0h.01',
    box:'M3 8h18v11H3zm2 0V5h14v3m-9 3h4v3h-4z',
    focus:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5m6-3h6m-3-3v6',
    magazine:'m7 4 8 2-3 13-7-2 2-13Zm2 4-1 5m3-4-1 5m6 1 3 1',
    bolt:'m13 2-8 11h6l-1 9 9-12h-6l1-8',
    mark:'M4 7V4h3m10 0h3v3m0 10v3h-3m-10 0H4v-3m8-10 5 5-5 5-5-5 5-5Z',
    reroll:'M20 12a8 8 0 1 1-2-5m2-4v5h-5',
    keystone:'M12 2 20 9l-8 13L4 9l8-7Zm0 0v20M4 9h16',
    rarity:'M12 3 3 10l9 11 9-11-9-7ZM3 10h18m-9-7-4 7 4 11 4-11-4-7Z',
    notes:'M5 4h14v16H5zm4 0v16m3-11h4m-4 4h4m-4 4h2',
    lock:'M7 10h10v9H7zm2 0V7a3 3 0 0 1 6 0v3',
    check:'m5 12 4 4L19 6'
  };
  const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id] || paths.target}"/></svg>`;
  const joined = ids => ids.map(id => SKILLS[id].name).join(' 또는 ');
  const statusLabel = {
    max:'습득 완료', ready:'습득 가능', points:'포인트 부족',
    parent:'선행 스킬 필요', investment:'분기 투자 필요'
  };

  function curvePath(x1, y1, x2, y2) {
    const mx = (x1 + x2) * .5, my = (y1 + y2) * .5;
    const dx = x2 - x1, dy = y2 - y1;
    // Slight subtle ARC-style curve outward for visual elegance
    const bend = Math.abs(dx) > 40 ? (dx > 0 ? -12 : 12) : 0;
    return `M ${x1} ${y1} Q ${mx} ${my + bend} ${x2} ${y2}`;
  }

  function renderSvgBackdrop(career, selected) {
    const edges = [];
    for (const branch of BRANCHES) {
      const spent = invested(career, branch);
      for (const n of branch.nodes) {
        const owned = (career.ranks[n.id] || 0) > 0;
        const st = status(career, n.id).key;
        const reachable = owned || st === 'ready' || st === 'points';
        const fromList = n.parents.length ? n.parents.map(pid => ({...NODES[pid], isCore: false})) : [{...CORE, isCore: true}];
        for (const src of fromList) {
          const srcOwned = src.isCore ? true : (career.ranks[src.id] || 0) > 0;
          const active = owned && srcOwned;
          const open = !active && reachable && srcOwned && spent >= n.need;
          const highlighted = n.id === selected || src.id === selected;
          edges.push(`<path class="arc-edge${active?' is-active':open?' is-open':''}${highlighted?' is-focus':''}" d="${curvePath(src.x, src.y, n.x, n.y)}" style="--branch:${branch.color}"/>`);
        }
      }
    }
    return `<svg class="arc-svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <radialGradient id="arcWingGreen" cx="24%" cy="46%" r="36%"><stop offset="0%" stop-color="#5ee0a0" stop-opacity=".13"/><stop offset="100%" stop-color="#5ee0a0" stop-opacity="0"/></radialGradient>
        <radialGradient id="arcWingGold" cx="50%" cy="32%" r="34%"><stop offset="0%" stop-color="#f2c45a" stop-opacity=".13"/><stop offset="100%" stop-color="#f2c45a" stop-opacity="0"/></radialGradient>
        <radialGradient id="arcWingRed" cx="76%" cy="46%" r="36%"><stop offset="0%" stop-color="#f26a6a" stop-opacity=".13"/><stop offset="100%" stop-color="#f26a6a" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="${VIEW_W}" height="${VIEW_H}" fill="url(#arcWingGreen)"/>
      <rect width="${VIEW_W}" height="${VIEW_H}" fill="url(#arcWingGold)"/>
      <rect width="${VIEW_W}" height="${VIEW_H}" fill="url(#arcWingRed)"/>
      <g class="arc-rings">
        <circle cx="${CORE.x}" cy="${CORE.y}" r="142"/>
        <circle cx="${CORE.x}" cy="${CORE.y}" r="258"/>
        <circle cx="${CORE.x}" cy="${CORE.y}" r="376"/>
        <line x1="${CORE.x}" y1="${CORE.y}" x2="115" y2="118"/>
        <line x1="${CORE.x}" y1="${CORE.y}" x2="${CORE.x}" y2="48"/>
        <line x1="${CORE.x}" y1="${CORE.y}" x2="785" y2="118"/>
      </g>
      <g class="arc-edges">${edges.join('')}</g>
    </svg>`;
  }

  function renderNodes(career, selected) {
    const headers = BRANCHES.map(branch => {
      const spent = invested(career, branch);
      const xPct = (branch.labelPos.x / VIEW_W * 100).toFixed(2);
      const yPct = (branch.labelPos.y / VIEW_H * 100).toFixed(2);
      return `<div class="arc-wing-label" data-branch="${branch.id}" style="left:${xPct}%;top:${yPct}%;--branch:${branch.color}">
        <small>${branch.eng}</small>
        <strong>${branch.name} <b>${spent}P</b></strong>
      </div>`;
    }).join('');

    const nodes = BRANCHES.flatMap(branch => branch.nodes.map(n => {
      const skill = SKILLS[n.id], rank = career.ranks[n.id] || 0, st = status(career, n.id).key;
      const locked = ['parent','investment'].includes(st);
      const xPct = (n.x / VIEW_W * 100).toFixed(2);
      const yPct = (n.y / VIEW_H * 100).toFixed(2);
      return `<button type="button" class="arc-node${skill.major?' is-major':''}" data-career-node="${n.id}" data-branch="${branch.id}"
        data-status="${st}" data-owned="${rank > 0}" aria-pressed="${n.id === selected}"
        style="left:${xPct}%;top:${yPct}%;--branch:${branch.color}"
        aria-label="${skill.name} · ${rank}/${skill.max} · ${statusLabel[st]}">
        <span class="arc-node-ring">
          ${icon(skill.icon)}
          ${locked ? `<i class="arc-node-lock">${icon('lock')}</i>` : rank === skill.max ? `<i class="arc-node-max">${icon('check')}</i>` : ''}
        </span>
        <span class="arc-node-rank">${rank}/${skill.max}</span>
        <span class="arc-node-title">${skill.name}</span>
      </button>`;
    })).join('');

    const totalSpent = Object.values(career.ranks).reduce((a, b) => a + b, 0);
    const coreX = (CORE.x / VIEW_W * 100).toFixed(2);
    const coreY = (CORE.y / VIEW_H * 100).toFixed(2);
    const coreHub = `<div class="arc-core" style="left:${coreX}%;top:${coreY}%" aria-hidden="true">
      <strong>CORE</strong><small>${totalSpent} P</small>
    </div>`;

    return headers + coreHub + nodes;
  }

  function detail(career, id, confirming, allocated) {
    const skill = SKILLS[id], rank = career.ranks[id] || 0;
    const node = NODES[id], {branch, tier, parents} = node, st = status(career, id);
    const maxed = rank === skill.max, nextRank = Math.min(rank + 1, skill.max);
    const spent = invested(career, branch);
    const history = rank && !maxed ? `<div class="career-effect"><small>현재 · Lv.${rank}</small><p>${skill.detail(rank)}</p></div>` : '';
    const effectLabel = maxed ? '최대 단계 적용 중' : rank ? `다음 · Lv.${nextRank}` : '습득 효과';
    const requirements = [
      ...(parents.length ? [`선행 노드 · ${joined(parents)}`] : []),
      ...(tier.need > 0 ? [`${branch.name} ${tier.need} P 이상 투자 (현재 ${spent} P)`] : [])
    ];
    const lockCopy = {
      parent:'연결된 선행 노드를 먼저 습득하세요.',
      investment:`${branch.name} 분기에 ${Math.max(0, tier.need - spent)} P를 더 투자하세요.`,
      points:'기지 의뢰를 완료하면 스킬 포인트를 얻을 수 있습니다.'
    }[st.key];
    const learnLabel = st.key === 'ready' ? (rank ? '강화 · 1 P' : '습득 · 1 P') : statusLabel[st.key];
    return `<aside class="career-detail" data-branch="${branch.id}" style="--branch:${branch.color}" aria-labelledby="careerDetailTitle">
      <div class="career-detail-header">
        <span class="career-detail-icon">${icon(skill.icon)}</span>
        <div>
          <div class="career-detail-tier">${branch.eng} · ${branch.name} · ${tier.name}</div>
          <h3 id="careerDetailTitle">${skill.name}</h3>
        </div>
        <b class="career-detail-rank">${rank}/${skill.max}</b>
      </div>
      <div class="career-detail-copy">
        ${history}
        <div class="career-effect career-effect-next"><small>${effectLabel}</small><p>${skill.detail(maxed ? rank : nextRank)}</p></div>
        ${requirements.length ? `<ul class="career-requirements">${requirements.map(text => `<li>${text}</li>`).join('')}</ul>` : ''}
        ${lockCopy ? `<p class="career-lock-copy">${lockCopy}</p>` : ''}
      </div>
      ${confirming ? `<div class="career-reset-confirm" aria-label="포인트 재분배 확인">
        <p>사용한 ${allocated} P를 모두 돌려받으시겠어요?</p>
        <div><button class="career-reset-cancel" id="cancelCareerReset">취소</button><button class="career-reset-apply" id="confirmCareerReset">재분배</button></div>
      </div>` : `<button class="career-learn" data-career-skill="${id}" ${st.key === 'ready' ? '' : 'disabled'}>${learnLabel}</button>`}
    </aside>`;
  }

  function panel(career, {skill = 'reroll', confirming = false, message = ''} = {}) {
    const selected = Object.hasOwn(NODES, skill) ? skill : 'damage';
    const info = levelInfo(career.xp), balance = points(career), allocated = info.level - 1 - balance;
    return `<div class="career-screen">
      <button class="modal-close career-close" id="closeBasePanel" aria-label="스킬트리 닫기">×</button>
      <div class="career-heading">
        <div>
          <div class="arc-eyebrow">OPERATOR SKILL CONSTELLATION</div>
          <h2 id="modalTitle">플레이어 스킬트리</h2>
        </div>
        <div class="career-progress">
          <div class="career-level"><div><strong>Lv. ${info.level}</strong><span>${info.max ? '최대 레벨' : `${info.xp} / ${info.need} XP`}</span></div>
            <span class="career-xp-track" aria-hidden="true"><i style="width:${100 * info.xp / info.need}%"></i></span>
          </div>
          <div class="career-balance"><strong>${balance} <small>P</small></strong><span>사용 가능</span></div>
        </div>
      </div>
      <div class="career-layout">
        <div class="career-network arc-board" aria-label="방사형 스킬 트리">
          <div class="arc-stage">
            ${renderSvgBackdrop(career, selected)}
            ${renderNodes(career, selected)}
          </div>
        </div>
        ${detail(career, selected, confirming, allocated)}
      </div>
      <div class="career-footer">
        <div class="career-legend" aria-label="스킬 상태 범례">
          <span><i class="career-legend-owned"></i>습득</span>
          <span><i class="career-legend-open"></i>해금 가능</span>
          <span><i class="career-legend-locked"></i>잠김</span>
        </div>
        <p class="career-message" role="status">${message}</p>
        <button id="askCareerReset" class="career-reset" ${allocated && !confirming ? '' : 'disabled'}>${icon('reroll')}포인트 재분배</button>
      </div>
    </div>`;
  }

  globalThis.IronCareerView = {panel};
})();
