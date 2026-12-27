/* Experimental Retro NPC Live2D Portrait Rig
 * Lightweight MutationObserver + click reaction — ZERO per-frame JS loop!
 * Enhances Codex NPC portraits, Parts Merchant Suhyeon, and Base Contact Dialog portraits
 * with grounded breathing, click nod reaction, and character-themed retro pixel FX
 * (no card tilt wobble, no white highlight sweep).
 */
(() => {
  'use strict';

  const STAGE_SELECTOR = '.codex-character-art, .merchant-portrait, .contact-portrait';

  // Character-themed muted retro pixel particle presets
  const THEMES = {
    cryo:     { accent: '#82d8f2', colors: ['#e8f6fa', '#9cd2e4', '#4a98b8'], anim: 'npcMoteFall', cross: true  },
    shock:    { accent: '#c89eff', colors: ['#f2ebff', '#d2b2f0', '#8c5ad6'], anim: 'npcMoteZap',  cross: false },
    fire:     { accent: '#ff9642', colors: ['#fff3b8', '#f2a44c', '#dc4632'], anim: 'npcMoteRise', cross: false },
    medic:    { accent: '#7cf0c6', colors: ['#e8fff6', '#84ebb8', '#3ba882'], anim: 'npcMoteRise', cross: true  },
    workshop: { accent: '#f3b553', colors: ['#fff5b0', '#f3b553', '#d46a2c'], anim: 'npcMoteZap',  cross: false },
    radar:    { accent: '#9ae6ff', colors: ['#e8f9ff', '#9ae6ff', '#62d98e'], anim: 'npcMoteBlip', cross: false },
    dust:     { accent: '#d9c496', colors: ['#f2e4c4', '#c8b282', '#8f7d58'], anim: 'npcMoteRise', cross: false }
  };

  const NPC_THEME = {
    sora: 'cryo',
    kane: 'shock',
    morgan: 'fire', dante: 'fire', iris: 'fire', boris: 'fire',
    mira: 'medic', yuna: 'medic',
    suhyeon: 'workshop', leon: 'workshop', rowan: 'workshop', mina: 'workshop',
    hana: 'radar', yuri: 'radar', jin: 'radar', rin: 'radar', otto: 'radar',
    luca: 'dust', jaemin: 'dust', nari: 'dust', sena: 'dust'
  };

  // Full-resolution 5-frame AI-drawn pixel sprite sheets (4 continuous loop frames + 1 dedicated blink/glint frame, each 864x1152)
  const SPRITE_SHEETS = {
    mira:   { src: 'assets/crew/sheets/mira_sheet.png?v=4',   dur: '1.04s', breath: '2.08s', blinkMin: 2800, blinkMax: 4400 },
    hana:   { src: 'assets/crew/sheets/hana_sheet.png?v=8',   dur: '0.86s', breath: '2.08s', blinkMin: 2900, blinkMax: 4600 },
    leon:   { src: 'assets/crew/sheets/leon_sheet.png?v=8',   dur: '1.06s', breath: '2.12s', blinkMin: 2800, blinkMax: 4500 },
    luca:   { src: 'assets/crew/sheets/luca_sheet.png?v=8',   dur: '1.04s', breath: '2.08s', blinkMin: 999999, blinkMax: 999999 },
    jaemin: { src: 'assets/crew/sheets/jaemin_sheet.png?v=5', dur: '0.96s', breath: '1.96s', blinkMin: 3000, blinkMax: 4700 },
    nari:   { src: 'assets/crew/sheets/nari_sheet.png?v=5',   dur: '0.82s', breath: '1.84s', blinkMin: 2400, blinkMax: 4000 },
    otto:   { src: 'assets/crew/sheets/otto_sheet.png?v=5',   dur: '1.16s', breath: '2.32s', blinkMin: 3200, blinkMax: 5000 },
    sena:   { src: 'assets/crew/sheets/sena_sheet.png?v=7',   dur: '1.02s', breath: '2.04s', blinkMin: 2700, blinkMax: 4400 },
    dante:  { src: 'assets/crew/sheets/dante_sheet.png?v=7',  dur: '1.06s', breath: '2.12s', blinkMin: 2900, blinkMax: 4600 },
    boris:  { src: 'assets/crew/sheets/boris_sheet.png?v=8',  dur: '1.12s', breath: '2.24s', blinkMin: 3000, blinkMax: 4800 },
    yuna:   { src: 'assets/crew/sheets/yuna_sheet.png?v=7',   dur: '0.94s', breath: '1.96s', blinkMin: 2600, blinkMax: 4300 }
  };

  function clearBlinkTimer(stage) {
    if (stage._l2dBlinkTimer) { clearTimeout(stage._l2dBlinkTimer); stage._l2dBlinkTimer = 0; }
    if (stage._l2dBlinkEndTimer) { clearTimeout(stage._l2dBlinkEndTimer); stage._l2dBlinkEndTimer = 0; }
    stage.classList.remove('is-blink');
  }

  function scheduleBlink(stage, sheet) {
    clearBlinkTimer(stage);
    const delay = sheet.blinkMin + Math.random() * (sheet.blinkMax - sheet.blinkMin);
    stage._l2dBlinkTimer = setTimeout(() => {
      if (!stage.isConnected || !stage.classList.contains('has-sheet')) return;
      if (stage.offsetParent !== null && !stage.classList.contains('is-react')) {
        stage.classList.add('is-blink');
        stage._l2dBlinkEndTimer = setTimeout(() => {
          stage.classList.remove('is-blink');
          if (stage.isConnected && stage.classList.contains('has-sheet')) scheduleBlink(stage, sheet);
        }, 185);
      } else {
        scheduleBlink(stage, sheet);
      }
    }, delay);
  }

  function npcIdFromImg(img) {
    const src = img?.getAttribute('src') || '';
    const m = src.match(/assets\/crew\/([a-z0-9_-]+)\.(?:png|webp|jpg)/i);
    return m ? m[1].toLowerCase() : 'default';
  }

  function buildMotes(theme) {
    const wrap = document.createElement('div');
    wrap.className = 'npc-l2d-motes';
    wrap.setAttribute('aria-hidden', 'true');
    const spots = [
      { x: 14, y: 24, s: 5, dur: 2.3, del: 0.0 },
      { x: 82, y: 20, s: 6, dur: 2.7, del: 0.45 },
      { x: 22, y: 66, s: 4, dur: 2.1, del: 0.9 },
      { x: 78, y: 58, s: 5, dur: 2.5, del: 0.25 },
      { x: 48, y: 16, s: 4, dur: 2.9, del: 1.2 },
      { x: 86, y: 74, s: 4, dur: 2.2, del: 0.7 }
    ];
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      const dot = document.createElement('span');
      dot.className = 'npc-l2d-mote' + (theme.cross && i % 2 === 0 ? ' is-cross' : '');
      dot.style.setProperty('--x', sp.x + '%');
      dot.style.setProperty('--y', sp.y + '%');
      dot.style.setProperty('--s', sp.s + 'px');
      dot.style.setProperty('--c', theme.colors[i % theme.colors.length]);
      dot.style.setProperty('--anim', theme.anim);
      dot.style.setProperty('--dur', sp.dur + 's');
      dot.style.setProperty('--del', sp.del + 's');
      wrap.appendChild(dot);
    }
    return wrap;
  }

  function enhanceStage(stage) {
    if (!stage || !(stage instanceof HTMLElement)) return;
    const img = stage.querySelector('img');
    if (!img) return;
    const npcId = npcIdFromImg(img);
    if (stage.dataset.l2dNpc === npcId && stage.classList.contains('npc-l2d-stage')) return;

    const themeKey = NPC_THEME[npcId] || 'dust';
    const theme = THEMES[themeKey] || THEMES.dust;
    const sheet = SPRITE_SHEETS[npcId] || null;

    stage.classList.add('npc-l2d-stage');
    stage.classList.toggle('has-sheet', !!sheet);
    stage.dataset.l2dNpc = npcId;
    stage.dataset.l2dTheme = themeKey;
    stage.style.setProperty('--l2d-accent', theme.accent);
    stage.title = sheet ? 'LIVE 2D · 4프레임 시트 · 클릭 반응' : (stage.title || 'LIVE 2D (시험) · 클릭 반응');
    img.classList.add('npc-l2d-img');

    stage.querySelector('.npc-l2d-sheet')?.remove();
    clearBlinkTimer(stage);
    if (sheet) {
      const sheetWrap = document.createElement('div');
      sheetWrap.className = 'npc-l2d-sheet';
      sheetWrap.setAttribute('aria-hidden', 'true');
      const rig = document.createElement('div');
      rig.className = 'npc-l2d-rig';
      rig.style.setProperty('--breath-dur', sheet.breath || '2.2s');

      const frame = document.createElement('div');
      frame.className = 'npc-l2d-frame';
      frame.style.backgroundImage = `url("${sheet.src}")`;
      frame.style.setProperty('--sheet-dur', sheet.dur);

      const blink = document.createElement('div');
      blink.className = 'npc-l2d-blink';
      blink.style.backgroundImage = `url("${sheet.src}")`;

      rig.appendChild(frame);
      rig.appendChild(blink);
      sheetWrap.appendChild(rig);
      stage.insertBefore(sheetWrap, img);
      scheduleBlink(stage, sheet);
    }

    stage.querySelector('.npc-l2d-motes')?.remove();
    stage.querySelector('.npc-l2d-gleam')?.remove();
    stage.appendChild(buildMotes(theme));

    let badge = stage.querySelector('.npc-l2d-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'npc-l2d-badge';
      badge.setAttribute('aria-hidden', 'true');
      stage.appendChild(badge);
    }
    badge.innerHTML = sheet ? '<i></i>LIVE 2D · 4F' : '<i></i>LIVE 2D';
  }

  function scanAll() {
    document.querySelectorAll(STAGE_SELECTOR).forEach(enhanceStage);
  }

  // Click / tap vertical nod reaction (zero card tilt!)
  document.addEventListener('pointerdown', e => {
    const stage = e.target?.closest?.(STAGE_SELECTOR);
    if (!stage) return;
    if (!stage.classList.contains('npc-l2d-stage')) enhanceStage(stage);
    stage.classList.remove('is-react');
    void stage.offsetWidth;
    stage.classList.add('is-react');
    clearTimeout(stage._l2dReactTimer);
    stage._l2dReactTimer = setTimeout(() => stage.classList.remove('is-react'), 440);
  }, { capture: true });

  // Observe ONLY #modal and #codex so combat has ZERO MutationObserver overhead!
  let scheduled = false;
  function scheduleScan() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      scanAll();
    });
  }

  function init() {
    scanAll();
    const obs = new MutationObserver(scheduleScan);
    const targets = [document.getElementById('modal'), document.getElementById('codex')].filter(Boolean);
    for (const el of targets) {
      obs.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  globalThis.IronLive2D = { scanAll, enhanceStage, THEMES, NPC_THEME, SPRITE_SHEETS };
})();
