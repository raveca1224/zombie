/* Rambo-style B-movie combat one-liners, kill-streak / grade callouts, hitstop & blockbuster explosion SFX. */
(() => {
  'use strict';

  const LINES = {
    streak50: [
      '50킬 돌파! 손가락이 이제 막 풀렸다!',
      '좀비 50마리? 아직 탄창 절반도 안 썼는데!'
    ],
    streak100: [
      '100연킬 돌파!! 탄피 산이 무릎까지 찼다!',
      '총열이 녹고 있다? 그럼 더 빨리 쏴!',
      '100마리 컷! 다음 100마리 줄 서라!'
    ],
    streak250: [
      '250킬 돌파! 인간 분쇄기 풀가동 중이다!',
      '탄약은 넉넉하다, 좀비가 부족할 뿐!',
      '탄피가 비처럼 쏟아진다! 이 맛에 쏘지!'
    ],
    streak500: [
      '500킬 돌파!! 사령부도 무전 끊고 박수 치는 중이다!',
      '500마리! 오늘 밤 구역 청소는 이걸로 끝이다!'
    ],
    roadkill: [
      '브레이크는 이미 떼어냈다!',
      '로드킬 스트라이크! 보닛에 붉은 도색 추가!',
      '안전벨트? 밟힐 놈들만 꽉 매라!',
      '장갑차가 곧 최대 구경 탄환이다!'
    ],
    overheat: [
      '총열이 녹고 있다? 그럼 더 빨리 쏴!',
      '냉각? 터뜨려서 식히는 게 제맛이지!',
      '과열 경고등은 그냥 무드등이다!'
    ],
    blast: [
      '폭발은 쳐다보지 않는 게 국룰이다!',
      '화약 냄새가 모닝커피보다 향긋하네!',
      '다 날려버려! 빗자루질은 나중에!'
    ],
    boss: [
      '보스? 그냥 부품 많이 주는 큰 피냐타지!',
      '덩치만 크면 뭐해, 총알 앞엔 다 평등한데!',
      '변이체 박살! 이 구역 최강은 장갑차다!'
    ],
    finalBoss: [
      '최종 변이체 완전 분쇄!! 전설의 원맨 아미다!!'
    ],
    gradeS: [
      'S 랭크 돌파! 이제부터 진짜 액션 영화 시작이다!'
    ],
    gradeSS: [
      'SS 랭크!! 스턴트맨 없이 직접 찍는 블록버스터다!'
    ],
    gradeSSS: [
      'SSS 랭크 달성!! 람보 강림 — 전장이 불타고 있다!!'
    ]
  };

  const TAGS = {
    streak50:  { badge: '50 KILL STREAK', color: '#f3c87b' },
    streak100: { badge: '100 KILL STREAK', color: '#ff9d52' },
    streak250: { badge: '250+ RAMPAGE', color: '#ff7058' },
    streak500: { badge: '500+ GODLIKE', color: '#ff5268' },
    roadkill:  { badge: 'ROADKILL STRIKE', color: '#f2b85c' },
    overheat:  { badge: 'OVERHEAT BLAST', color: '#ff7a45' },
    blast:     { badge: 'MEGA BLAST', color: '#ff9452' },
    boss:      { badge: 'BOSS CRUSHED', color: '#ffd26a' },
    finalBoss: { badge: 'APEX KILLED', color: '#ffe185' },
    gradeS:    { badge: 'RANK S', color: '#8ce6bc' },
    gradeSS:   { badge: 'RANK SS', color: '#f7b86e' },
    gradeSSS:  { badge: 'RANK SSS', color: '#ffe185' }
  };

  const SYNERGY_QUIPS = {
    impact:    '방망이로 두들겨 패듯 묵직하게 박아 넣는다.',
    precision: '돋보기 세 개 겹쳐 붙였다. 모기 눈알도 맞힌다.',
    barrage:   '연사 레버를 용접해 고정했다. 멈추는 기능은 없다.',
    feed:      '탄창을 덕트테이프로 세 개씩 묶어뒀다.',
    pierce:    '총 앞에 칼이랑 드릴을 달았다. 안 뚫릴 수가 없다.',
    ballistic: '로켓 엔진을 총알 뒤에 묶었다. 물리 법칙은 무시한다.',
    shatter:   '전기톱 날을 갈아 넣었다. 스치기만 해도 사방으로 튄다.',
    multishot: '총 위에 작은 총을 또 묶었다. 화력은 곧 갯수다.',
    explosion: '다이너마이트 묶음에 심지만 길게 뺐다. 시원하게 터진다.',
    crew:      '확성기로 소리 질러가며 전원 일제 사격!',
    ordnance:  '박격포 통째로 매달았다. 공성전 준비 끝.',
    burn:      '빨간 가스통에 토치를 연결했다. 바비큐 파티 시작이다.',
    chill:     '소화기랑 아이스박스를 개조했다. 꽁꽁 얼려 깨부순다.',
    shock:     '자동차 배터리 점퍼선을 총열에 직결했다. 짜릿할 거다.',
    reaction:  '플라스크 세 개를 그냥 섞어버렸다. 무슨 일이 날지 나도 모른다.'
  };

  const COMBO_WINDOW = 2.6;
  const COMBO_TIERS = [
    { min: 2,  en: 'DOUBLE KILL',   ko: '더블 킬!',      color: '#a8dcff', bonus: 100 },
    { min: 3,  en: 'TRIPLE KILL',   ko: '트리플 킬!',    color: '#8ce6bc', bonus: 200 },
    { min: 5,  en: 'MULTI KILL',    ko: '멀티 킬!',      color: '#ffe169', bonus: 400 },
    { min: 8,  en: 'MEGA KILL',     ko: '메가 킬!!',     color: '#ffae4a', bonus: 750 },
    { min: 12, en: 'ULTRA KILL',    ko: '울트라 킬!!',   color: '#ff7342', bonus: 1200 },
    { min: 18, en: 'MONSTER KILL',  ko: '몬스터 킬!!!',  color: '#ff4a68', bonus: 2000 },
    { min: 25, en: 'RAMPAGE!!',     ko: '광란의 학살!!', color: '#e866ff', bonus: 3000 },
    { min: 35, en: 'UNSTOPPABLE!!', ko: '막을 수 없다!!',color: '#7ef0ff', bonus: 5000 },
    { min: 50, en: 'GODLIKE!!',     ko: '신들린 학살!!', color: '#ffe56b', bonus: 8000 },
    { min: 75, en: 'RAMBO GOD!!',   ko: '전설의 람보!!', color: '#ff5c8a', bonus: 12000 }
  ];

  let container = null;
  let comboEl = null;
  let comboBarEl = null;
  let getAudioFn = null;
  let lastCalloutAt = -99;
  let hideTimer = 0;
  let noiseBuffer = null;
  let comboCount = 0;
  let comboTimer = 0;
  let comboTierIdx = -1;
  let comboBonusSum = 0;
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  function setup({ containerEl, comboContainerEl, getAudio } = {}) {
    container = containerEl || document.getElementById('ramboCallout');
    comboEl = comboContainerEl || document.getElementById('comboKillHud');
    if (typeof getAudio === 'function') getAudioFn = getAudio;
  }

  function reset() {
    lastCalloutAt = -99;
    comboCount = 0;
    comboTimer = 0;
    comboTierIdx = -1;
    comboBonusSum = 0;
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; }
    if (container) { container.hidden = true; container.innerHTML = ''; container.classList.remove('is-show'); }
    if (comboEl) { comboEl.hidden = true; comboEl.innerHTML = ''; comboEl.classList.remove('is-show', 'is-pop'); comboBarEl = null; }
  }

  function playComboChime(tierIdx) {
    const ac = getAudioFn?.();
    if (!ac) return;
    try {
      const t0 = ac.currentTime;
      const baseHz = 210 + Math.min(tierIdx, 9) * 28;
      const notes = tierIdx >= 4 ? [baseHz, baseHz * 1.25, baseHz * 1.5] : [baseHz, baseHz * 1.25];
      notes.forEach((hz, i) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        const st = t0 + i * 0.045;
        osc.frequency.setValueAtTime(hz, st);
        g.gain.setValueAtTime(0.001, st);
        g.gain.linearRampToValueAtTime(0.055, st + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, st + 0.22);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(st);
        osc.stop(st + 0.24);
      });
    } catch {}
  }

  function tierForCombo(count) {
    let idx = -1;
    for (let i = 0; i < COMBO_TIERS.length; i++) {
      if (count >= COMBO_TIERS[i].min) idx = i;
    }
    return idx;
  }

  function renderCombo(crossed) {
    if (!comboEl) comboEl = document.getElementById('comboKillHud');
    if (!comboEl || comboTierIdx < 0) return;
    const tier = COMBO_TIERS[comboTierIdx];
    comboEl.style.setProperty('--combo-col', tier.color);
    comboEl.dataset.tier = String(comboTierIdx);
    comboEl.innerHTML = `<div class="combo-kill-top"><span class="combo-kill-count">×${comboCount}</span><div class="combo-kill-titles"><strong>${tier.en}</strong><small>${tier.ko}${comboBonusSum ? ` · +${comboBonusSum.toLocaleString()} PTS` : ''}</small></div></div><div class="combo-kill-track"><i class="combo-kill-bar" style="transform:scaleX(1)"></i></div>`;
    comboBarEl = comboEl.querySelector('.combo-kill-bar');
    comboEl.hidden = false;
    comboEl.classList.add('is-show');
    if (crossed || comboCount % 2 === 0) {
      comboEl.classList.remove('is-pop');
      void comboEl.offsetWidth;
      comboEl.classList.add('is-pop');
    }
  }

  function registerKill() {
    comboCount++;
    comboTimer = COMBO_WINDOW;
    const nextIdx = tierForCombo(comboCount);
    const crossed = nextIdx > comboTierIdx;
    let bonus = 0;
    if (crossed) {
      comboTierIdx = nextIdx;
      bonus = COMBO_TIERS[nextIdx].bonus;
      comboBonusSum += bonus;
      playComboChime(nextIdx);
    }
    if (comboTierIdx >= 0) renderCombo(crossed);
    return { count: comboCount, tierIdx: comboTierIdx, tier: comboTierIdx >= 0 ? COMBO_TIERS[comboTierIdx] : null, bonus, crossed };
  }

  function updateCombo(dt) {
    if (comboTimer <= 0) return;
    comboTimer = Math.max(0, comboTimer - dt);
    if (comboBarEl) comboBarEl.style.transform = `scaleX(${(comboTimer / COMBO_WINDOW).toFixed(3)})`;
    if (comboTimer <= 0) {
      comboCount = 0;
      comboTierIdx = -1;
      comboBonusSum = 0;
      if (comboEl) {
        comboEl.classList.remove('is-show', 'is-pop');
        comboEl.hidden = true;
      }
      comboBarEl = null;
    }
  }

  function callout(kind, { now = 0, speaker = '사수 · RAMBO', portrait = '', color = null, priority = false, customLine = '', customBadge = '' } = {}) {
    if (!container) setup();
    if (!container) return false;
    const pool = LINES[kind];
    const line = customLine || (pool ? pick(pool) : '');
    if (!line) return false;
    if (!priority && now - lastCalloutAt < 4.4) return false;
    lastCalloutAt = now;

    const meta = TAGS[kind] || { badge: 'ACTION', color: '#f3c87b' };
    const badge = customBadge || meta.badge;
    const accent = color || meta.color;
    container.style.setProperty('--rambo-col', accent);
    const face = portrait
      ? `<img class="rambo-portrait" src="${portrait}" alt="">`
      : `<span class="rambo-emblem" aria-hidden="true">★</span>`;
    container.innerHTML = `${face}<div class="rambo-body"><div class="rambo-meta"><b>${badge}</b><span>${speaker}</span></div><p class="rambo-line">“${line}”</p></div>`;
    container.hidden = false;
    container.classList.remove('is-show');
    void container.offsetWidth;
    container.classList.add('is-show');
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      container.classList.remove('is-show');
      hideTimer = setTimeout(() => { container.hidden = true; }, 320);
    }, priority ? 4000 : 3200);
    return true;
  }

  function getNoise(ac) {
    if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
    const len = Math.floor(ac.sampleRate * 0.9);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffer = buf;
    return buf;
  }

  // Meaty, low-pitched blockbuster explosion & ram crunch SFX (never shrill!)
  function boom(kind = 'grenade') {
    const ac = getAudioFn?.();
    if (!ac) return;
    try {
      const t0 = ac.currentTime;
      const cfg = {
        ram:      { dur: 0.22, subFrom: 110, subTo: 34, subVol: 0.14, noiseHz: 520, noiseVol: 0.10 },
        overheat: { dur: 0.38, subFrom: 125, subTo: 30, subVol: 0.16, noiseHz: 850, noiseVol: 0.12 },
        grenade:  { dur: 0.44, subFrom: 115, subTo: 26, subVol: 0.18, noiseHz: 680, noiseVol: 0.14 },
        boss:     { dur: 0.72, subFrom: 135, subTo: 22, subVol: 0.24, noiseHz: 620, noiseVol: 0.18 }
      }[kind] || { dur: 0.36, subFrom: 110, subTo: 28, subVol: 0.15, noiseHz: 640, noiseVol: 0.12 };

      // 1) Deep cinematic sub-bass drop
      const sub = ac.createOscillator();
      const subGain = ac.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(cfg.subFrom, t0);
      sub.frequency.exponentialRampToValueAtTime(cfg.subTo, t0 + cfg.dur);
      subGain.gain.setValueAtTime(0.001, t0);
      subGain.gain.linearRampToValueAtTime(cfg.subVol, t0 + 0.012);
      subGain.gain.exponentialRampToValueAtTime(0.0008, t0 + cfg.dur);
      sub.connect(subGain);
      subGain.connect(ac.destination);
      sub.start(t0);
      sub.stop(t0 + cfg.dur + 0.02);

      // 2) Warm low-mid punch
      const mid = ac.createOscillator();
      const midGain = ac.createGain();
      mid.type = 'triangle';
      mid.frequency.setValueAtTime(cfg.subFrom * 1.9, t0);
      mid.frequency.exponentialRampToValueAtTime(38, t0 + cfg.dur * 0.55);
      midGain.gain.setValueAtTime(cfg.subVol * 0.45, t0);
      midGain.gain.exponentialRampToValueAtTime(0.0008, t0 + cfg.dur * 0.6);
      mid.connect(midGain);
      midGain.connect(ac.destination);
      mid.start(t0);
      mid.stop(t0 + cfg.dur * 0.65);

      // 3) Filtered blockbuster noise roar
      const src = ac.createBufferSource();
      src.buffer = getNoise(ac);
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cfg.noiseHz, t0);
      filter.frequency.exponentialRampToValueAtTime(110, t0 + cfg.dur);
      const nGain = ac.createGain();
      nGain.gain.setValueAtTime(0.001, t0);
      nGain.gain.linearRampToValueAtTime(cfg.noiseVol, t0 + 0.01);
      nGain.gain.exponentialRampToValueAtTime(0.0008, t0 + cfg.dur);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(ac.destination);
      src.start(t0);
      src.stop(t0 + cfg.dur + 0.02);
    } catch {}
  }

  function synergyQuip(tagId) {
    return SYNERGY_QUIPS[tagId] || '현장 즉석 마개조 완료. 보증 기간은 지금 만료됐다.';
  }

  globalThis.IronRambo = { setup, reset, callout, boom, synergyQuip, registerKill, updateCombo, COMBO_TIERS, LINES, SYNERGY_QUIPS };
})();
