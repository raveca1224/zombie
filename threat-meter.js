/* Risk of Rain 2–style right-to-left scrolling threat meter (IronThreat).
   Driven simultaneously by elapsed mission time AND current vehicle movement speed. */
(() => {
  'use strict';

  const SEG_W = 104;       // Width (px) of each danger tier block on the scrolling tape
  const PAD_W = 64;        // Launch-hatch lead-in block left of tier 0 so needle never sits over void
  const POINTER_X = 50;    // Fixed pointer X inside viewport (left-weighted so upcoming tiers approach from right)
  const HAHAHA_COPIES = 6; // Seamless infinite copies of HAHAHA segment for modulo wrap

  // Progression tuning (tiers per second)
  const BASE_TIME_RATE = 1 / 120;  // Standing still: ~1 tier per 120s initially, gently scaling with time
  const SPEED_REF_PX = 260;        // Reference cruising speed (px/s) for 1.0× speed pressure
  const BASE_SPEED_RATE = 1 / 140; // Moving at 260 px/s adds ~+0.86× rate; boosting pushes up to ~+1.9×

  const TIERS = [
    { id: 'safe',       name: '안전',      sub: 'EASY',       icon: '◆', color: '#45d483', bg: '#133524', border: '#2a7c50' },
    { id: 'caution',    name: '주의',      sub: 'MEDIUM',     icon: '▲', color: '#a5db4b', bg: '#263914', border: '#618928' },
    { id: 'alert',      name: '경계',      sub: 'HARD',       icon: '▲', color: '#f3be44', bg: '#3e2f10', border: '#9c7721' },
    { id: 'danger',     name: '위험',      sub: 'VERY HARD',  icon: '⚡', color: '#f48036', bg: '#45220e', border: '#ad501c' },
    { id: 'severe',     name: '매우 위험', sub: 'INSANE',     icon: '⚡', color: '#ee4554', bg: '#48141c', border: '#b32836' },
    { id: 'extreme',    name: '극한',      sub: 'IMPOSSIBLE', icon: '☠', color: '#d43a8a', bg: '#42122c', border: '#9c2262' },
    { id: 'cataclysm',  name: '재앙',      sub: 'I SEE YOU',  icon: '☠', color: '#a855f7', bg: '#2e1447', border: '#7533b8' },
    { id: 'hahaha',     name: 'HAHAHA',    sub: 'MAX THREAT', icon: '☠', color: '#ff3b4e', bg: '#4b0f18', border: '#ff6b57', endless: true }
  ];

  function tierFor(meter) {
    const idx = Math.max(0, Math.floor(meter || 0));
    const clamped = Math.min(TIERS.length - 1, idx);
    return { ...TIERS[clamped], index: idx, level: idx + 1 };
  }

  function extractBonus(meter) {
    const m = Math.max(0, Number(meter) || 0);
    return Math.round((1.40 + Math.min(0.80, m * 0.10)) * 100) / 100;
  }

  function spawnPressure(meter) {
    const m = Math.max(0, Number(meter) || 0);
    return 1 + Math.min(0.50, m * 0.06);
  }

  function raiderThreatBonus(meter) {
    const m = Math.max(0, Number(meter) || 0);
    return Math.min(0.45, m * 0.055);
  }

  function initState(G) {
    if (!G) return;
    G.threatMeter = 0;
    G.threatTier = 0;
    G.threatTimeRate = BASE_TIME_RATE;
    G.threatSpeedRate = 0;
    G.threatTotalRate = BASE_TIME_RATE;
    G.threatCurSpeed = 0;
    G.threatPulseUntil = 0;
  }

  function advance(G, dt) {
    if (!G || !(dt > 0)) return { steppedUp: false, level: 1, tier: tierFor(0), bonusMult: 1.4 };
    if (typeof G.threatMeter !== 'number' || !Number.isFinite(G.threatMeter)) initState(G);

    const elapsed = Math.max(0, G.time || 0);
    const curSpeed = Math.hypot(G.vx || 0, G.vy || 0);

    // Driver 1: Elapsed time (steady base crawl that gently climbs over long 20-30m runs)
    const timeMult = 1 + Math.min(1.25, elapsed / 900);
    const timeRate = BASE_TIME_RATE * timeMult;

    // Driver 2: Current player movement speed (0 when stopped; scales smoothly with cruise & boost)
    const speedNorm = Math.min(2.2, curSpeed / SPEED_REF_PX);
    const speedRate = speedNorm * BASE_SPEED_RATE;

    const totalRate = timeRate + speedRate;
    const prevTier = Math.max(0, Math.floor(G.threatMeter));

    G.threatMeter += totalRate * dt;
    G.threatTimeRate = timeRate;
    G.threatSpeedRate = speedRate;
    G.threatTotalRate = totalRate;
    G.threatCurSpeed = curSpeed;

    const newTier = Math.max(0, Math.floor(G.threatMeter));
    const steppedUp = newTier > prevTier;
    if (steppedUp) {
      G.threatTier = newTier;
      G.threatPulseUntil = elapsed + 1.6;
    } else {
      G.threatTier = newTier;
    }

    const tier = tierFor(G.threatMeter);
    return {
      steppedUp,
      level: tier.level,
      tier,
      bonusMult: extractBonus(G.threatMeter),
      spawnMult: spawnPressure(G.threatMeter),
      timeMult,
      speedNorm
    };
  }

  // Computes seamless horizontal translation (px) so higher meter glides smoothly RIGHT -> LEFT
  function tapeOffsetPx(meter) {
    const m = Math.max(0, Number(meter) || 0);
    // Up to 9.0, scroll linearly across tiers 0..7 and the first HAHAHA repeat (index 8).
    // Past 9.0, wrap within [8.0, 9.0) where both left (seg 7) and right (segs 8..12) are identical HAHAHA blocks!
    const visualPos = m < 9 ? m : 8 + ((m - 8) % 1);
    return POINTER_X - (PAD_W + visualPos * SEG_W);
  }

  class ThreatHud {
    constructor(el) {
      this.el = el;
      this.mounted = false;
      this.lastTierIdx = -1;
      this.lastBonusText = '';
      this.lastTimeText = '';
      this.lastSpeedText = '';
      this.lastSpeedState = '';
      this.lastPulse = false;
    }

    mount() {
      if (!this.el || this.mounted) return;
      const segs = [];
      segs.push(`<div class="threat-seg is-pad" style="width:${PAD_W}px"><span>START</span></div>`);
      for (let i = 0; i < TIERS.length - 1; i++) {
        const t = TIERS[i];
        segs.push(
          `<div class="threat-seg" data-tier-idx="${i}" style="width:${SEG_W}px;--seg-col:${t.color};--seg-bg:${t.bg};--seg-b:${t.border}">` +
          `<div class="threat-seg-top"><i>${t.icon}</i><b>${t.name}</b></div>` +
          `<div class="threat-seg-sub">${t.sub}</div>` +
          `<div class="threat-seg-ticks"><span></span><span></span><span></span></div>` +
          `</div>`
        );
      }
      const ha = TIERS[TIERS.length - 1];
      for (let k = 0; k < HAHAHA_COPIES; k++) {
        segs.push(
          `<div class="threat-seg is-endless" data-tier-idx="${TIERS.length - 1 + k}" style="width:${SEG_W}px;--seg-col:${ha.color};--seg-bg:${ha.bg};--seg-b:${ha.border}">` +
          `<div class="threat-seg-top"><i>${ha.icon}</i><b>${ha.name}</b></div>` +
          `<div class="threat-seg-sub">${ha.sub}</div>` +
          `<div class="threat-seg-ticks"><span></span><span></span><span></span></div>` +
          `</div>`
        );
      }

      this.el.innerHTML =
        `<div class="threat-head">` +
          `<div class="threat-badge">` +
            `<span class="threat-lv" data-th="lv">Lv.1</span>` +
            `<strong class="threat-name" data-th="name">안전</strong>` +
          `</div>` +
          `<div class="threat-bonus" data-th="bonus">탈출 ×1.40</div>` +
        `</div>` +
        `<div class="threat-viewport" aria-label="오른쪽에서 왼쪽으로 흐르는 실시간 위험도 테이프">` +
          `<div class="threat-tape" data-th="tape">${segs.join('')}</div>` +
          `<div class="threat-passed" style="width:${POINTER_X}px" aria-hidden="true"></div>` +
          `<div class="threat-needle" style="left:${POINTER_X}px" aria-hidden="true">` +
            `<i class="needle-top"></i><b class="needle-line"></b><i class="needle-bot"></i>` +
          `</div>` +
          `<div class="threat-flow-arrows" data-th="arrows" aria-hidden="true">‹‹</div>` +
        `</div>` +
        `<div class="threat-telemetry">` +
          `<span class="th-driver th-time" data-th="time" title="경과 시간에 따른 기본 위험도 상승">시간 1.00×</span>` +
          `<span class="th-driver th-speed" data-th="speed" title="현재 이동 속도에 따른 추가 위험도 가속">이속 0 (+0.00×)</span>` +
        `</div>`;

      this.lvEl = this.el.querySelector('[data-th="lv"]');
      this.nameEl = this.el.querySelector('[data-th="name"]');
      this.bonusEl = this.el.querySelector('[data-th="bonus"]');
      this.tapeEl = this.el.querySelector('[data-th="tape"]');
      this.arrowsEl = this.el.querySelector('[data-th="arrows"]');
      this.timeEl = this.el.querySelector('[data-th="time"]');
      this.speedEl = this.el.querySelector('[data-th="speed"]');
      this.mounted = true;
    }

    update(G, visible, onCity) {
      if (!this.el) return;
      if (!visible || !G) {
        if (!this.el.hidden) this.el.hidden = true;
        return;
      }
      if (!this.mounted) this.mount();
      if (this.el.hidden) this.el.hidden = false;

      const meter = Math.max(0, G.threatMeter || 0);
      const tier = tierFor(meter);
      const offsetX = tapeOffsetPx(meter);

      // 60 FPS GPU-composited right-to-left ribbon motion
      this.tapeEl.style.transform = `translate3d(${offsetX.toFixed(2)}px,0,0)`;

      if (this.lastTierIdx !== tier.index) {
        this.lastTierIdx = tier.index;
        this.el.style.setProperty('--th-col', tier.color);
        this.el.style.setProperty('--th-bg', tier.bg);
        this.el.style.setProperty('--th-b', tier.border);
        this.el.classList.toggle('is-endless', !!tier.endless);
        this.lvEl.textContent = `Lv.${tier.level}`;
        this.nameEl.textContent = tier.name;
      }

      const bonusText = onCity
        ? `탈출 ×${extractBonus(meter).toFixed(2)}`
        : `공세 ×${spawnPressure(meter).toFixed(2)}`;
      if (this.lastBonusText !== bonusText) {
        this.lastBonusText = bonusText;
        this.bonusEl.textContent = bonusText;
        this.bonusEl.classList.toggle('is-extract', !!onCity);
      }

      const timeMult = (G.threatTimeRate || BASE_TIME_RATE) / BASE_TIME_RATE;
      const speedRel = (G.threatSpeedRate || 0) / BASE_TIME_RATE;
      const spdPx = Math.round(G.threatCurSpeed || 0);

      const timeText = `시간 ${timeMult.toFixed(2)}×`;
      if (this.lastTimeText !== timeText) {
        this.lastTimeText = timeText;
        this.timeEl.textContent = timeText;
      }

      const speedText = `이속 ${spdPx} (+${speedRel.toFixed(2)}×)`;
      if (this.lastSpeedText !== speedText) {
        this.lastSpeedText = speedText;
        this.speedEl.textContent = speedText;
      }

      const speedState = spdPx >= 310 ? 'boost' : spdPx >= 40 ? 'moving' : 'still';
      if (this.lastSpeedState !== speedState) {
        this.lastSpeedState = speedState;
        this.speedEl.dataset.state = speedState;
        this.arrowsEl.dataset.state = speedState;
      }

      const pulsing = (G.time || 0) < (G.threatPulseUntil || 0);
      if (this.lastPulse !== pulsing) {
        this.lastPulse = pulsing;
        this.el.classList.toggle('is-stepup', pulsing);
      }
    }
  }

  globalThis.IronThreat = {
    TIERS,
    SEG_W,
    PAD_W,
    POINTER_X,
    BASE_TIME_RATE,
    BASE_SPEED_RATE,
    SPEED_REF_PX,
    initState,
    advance,
    tierFor,
    extractBonus,
    spawnPressure,
    raiderThreatBonus,
    tapeOffsetPx,
    ThreatHud
  };
})();
