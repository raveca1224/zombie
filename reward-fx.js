/* Level-up reward spectacle: max-rarity falling credits/real-cartridges rain + sequential suspense reveal + layered rarity audio. */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const RARITY_ORDER = { common: 0, rare: 1, epic: 2, legendary: 3 };
  // Rain density & energy strictly driven by the HIGHEST rolled rarity (never additive sum!)
  const RAIN_PROFILE = {
    common:    { initial: 4,  desired: 10,  rate: 7,   speed: 0.88, burst: 3  },
    rare:      { initial: 14, desired: 32,  rate: 24,  speed: 1.12, burst: 12 },
    epic:      { initial: 30, desired: 72,  rate: 56,  speed: 1.34, burst: 28 },
    legendary: { initial: 56, desired: 145, rate: 118, speed: 1.58, burst: 56 }
  };
  const RARITY_TIMING = {
    common:    { charge: 120, gap: 95  },
    rare:      { charge: 290, gap: 145 },
    epic:      { charge: 540, gap: 210 },
    legendary: { charge: 880, gap: 280 }
  };
  const RARITY_COLORS = {
    common:    { primary: '#bbcad4', glow: '#9cb4c4', accent: '#e5eef5' },
    rare:      { primary: '#69c2ff', glow: '#3ca3f7', accent: '#dff4ff' },
    epic:      { primary: '#c88dff', glow: '#a955f7', accent: '#f3e1ff' },
    legendary: { primary: '#ffd26a', glow: '#f59e2d', accent: '#fff7d4' }
  };

  let canvas = null;
  let ctx = null;
  let rafId = 0;
  let lastFrame = 0;
  let items = [];
  let running = false;
  let activeMaxTier = 'common';
  let spawnCarry = 0;
  let revealTimers = [];
  let revealActive = false;
  let revealItems = [];
  let revealDoneCallback = null;
  let playToneFn = null;
  let getAudioFn = null;
  let isReducedMotionFn = () => false;

  const rand = (a, b) => a + Math.random() * (b - a);
  const highestTier = list => (list || []).reduce((best, r) => (RARITY_ORDER[r] || 0) > (RARITY_ORDER[best] || 0) ? r : best, 'common');

  function setup({ canvasEl, tone, getAudio, reducedMotion } = {}) {
    canvas = canvasEl || document.getElementById('rewardRainCanvas');
    ctx = canvas ? canvas.getContext('2d') : null;
    if (typeof tone === 'function') playToneFn = tone;
    if (typeof getAudio === 'function') getAudioFn = getAudio;
    if (typeof reducedMotion === 'function') isReducedMotionFn = reducedMotion;
  }

  function resizeCanvas() {
    if (!canvas) return { w: 0, h: 0 };
    const parent = canvas.parentElement || document.body;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.max(320, parent.clientWidth || window.innerWidth);
    const h = Math.max(240, parent.clientHeight || window.innerHeight);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  function spawnParticle(w, h, { topOnly = false, burst = false, tier = activeMaxTier } = {}) {
    const isCredit = Math.random() < 0.50;
    const rank = RARITY_ORDER[tier] || 0;
    const profile = RAIN_PROFILE[tier] || RAIN_PROFILE.common;
    const size = isCredit ? rand(8, 13.5 + rank * 1.4) : rand(0.55, 0.85 + rank * 0.08);
    const speedScale = profile.speed * (burst ? 1.25 : 1);
    const x = rand(14, w - 14);
    const y = topOnly ? rand(-72, -16) : rand(-h * 0.22, h * 0.92);
    return {
      kind: isCredit ? 'credit' : 'bullet',
      x,
      y,
      vx: rand(-26, 26) * (burst ? 1.45 : 1),
      vy: rand(120, 240) * speedScale,
      size,
      angle: rand(0, TAU),
      spin: rand(-4.6, 4.6) * (isCredit ? 1.15 : 0.78),
      flip: rand(0, TAU),
      flipSpeed: rand(3.2, 7.2),
      alpha: rand(0.62, 0.96),
      tier,
      shimmer: rand(0, TAU)
    };
  }

  // Pre-rendered offscreen sprite caches (zero per-frame shadowBlur, gradients, or fillText!)
  const creditSprites = new Map();
  const bulletSprites = new Map();

  function getCreditSprite(tier) {
    let sprite = creditSprites.get(tier);
    if (sprite) return sprite;
    const rank = RARITY_ORDER[tier] || 0;
    const sz = 64, half = sz / 2, r = 20;
    const off = document.createElement('canvas');
    off.width = sz; off.height = sz;
    const c = off.getContext('2d');
    c.translate(half, half);
    if (rank >= 2) {
      c.shadowColor = rank === 3 ? '#ffca4f88' : '#c684ff66';
      c.shadowBlur = rank === 3 ? 10 : 6;
    }
    c.fillStyle = rank === 3 ? '#c97b1e' : '#8d5b20';
    c.beginPath(); c.arc(2.2, 2.0, r, 0, TAU); c.fill();
    const grad = c.createLinearGradient(-r, -r, r, r);
    if (rank === 3) {
      grad.addColorStop(0, '#fff7c8'); grad.addColorStop(0.45, '#f8c44f'); grad.addColorStop(1, '#b66c19');
    } else if (rank === 2) {
      grad.addColorStop(0, '#ffe8ba'); grad.addColorStop(0.5, '#e6b252'); grad.addColorStop(1, '#986122');
    } else {
      grad.addColorStop(0, '#f3d997'); grad.addColorStop(0.55, '#c7933e'); grad.addColorStop(1, '#78501c');
    }
    c.fillStyle = grad;
    c.strokeStyle = rank === 3 ? '#fff3b8' : '#e6c176';
    c.lineWidth = 1.8;
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke();
    c.shadowBlur = 0;
    c.strokeStyle = '#6c421266'; c.lineWidth = 1.4;
    c.beginPath(); c.arc(0, 0, r * 0.72, 0, TAU); c.stroke();
    c.fillStyle = '#4e2f0a';
    c.font = '800 21px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('C', 0, 1.2);
    c.fillStyle = '#ffffffaa';
    c.beginPath(); c.arc(-r * 0.28, -r * 0.34, r * 0.18, 0, TAU); c.fill();
    creditSprites.set(tier, off);
    return off;
  }

  function getBulletSprite(tier) {
    let sprite = bulletSprites.get(tier);
    if (sprite) return sprite;
    const rank = RARITY_ORDER[tier] || 0;
    const w = 188, h = 56;
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const c = off.getContext('2d');
    c.translate(w / 2, h / 2);
    c.scale(2, 2);
    c.translate(-38, -7.5);
    if (rank >= 2) {
      c.shadowColor = rank === 3 ? '#ffd26a88' : '#b77dff55';
      c.shadowBlur = rank === 3 ? 9 : 5;
    }
    const copper = c.createLinearGradient(0, 2, 0, 13);
    copper.addColorStop(0, rank === 3 ? '#ffdfb8' : '#e7af86');
    copper.addColorStop(0.55, '#b66c49');
    copper.addColorStop(1, '#7a4129');
    c.fillStyle = copper;
    c.beginPath();
    c.moveTo(43, 3); c.lineTo(51, 3);
    c.bezierCurveTo(60, 3, 68, 5, 74, 7.5);
    c.bezierCurveTo(68, 10, 60, 12, 51, 12);
    c.lineTo(43, 12); c.closePath(); c.fill();

    const brass = c.createLinearGradient(0, 1.5, 0, 13.5);
    brass.addColorStop(0, rank === 3 ? '#fff3bd' : '#f4d491');
    brass.addColorStop(0.48, '#ba853d');
    brass.addColorStop(1, '#664324');
    c.fillStyle = brass;
    c.beginPath();
    c.moveTo(6, 1.5); c.lineTo(44, 1.5); c.lineTo(49, 4); c.lineTo(49, 11); c.lineTo(44, 13.5); c.lineTo(6, 13.5);
    c.closePath(); c.fill();

    c.shadowBlur = 0;
    c.fillStyle = '#996a2c'; c.fillRect(1, 1.5, 5, 12);
    c.strokeStyle = '#33200f99'; c.lineWidth = 0.9; c.strokeRect(1, 1.5, 5, 12);

    c.strokeStyle = '#472d1499'; c.lineWidth = 1.15;
    c.beginPath(); c.moveTo(10, 2.2); c.lineTo(10, 12.8); c.moveTo(43.5, 2.2); c.lineTo(43.5, 12.8); c.stroke();

    c.strokeStyle = 'rgba(255,248,218,0.82)'; c.lineWidth = 1.45; c.lineCap = 'round';
    c.beginPath(); c.moveTo(9, 3.4); c.lineTo(42, 3.4); c.lineTo(46.2, 5.1); c.stroke();

    c.strokeStyle = 'rgba(255,234,208,0.72)'; c.lineWidth = 1.25;
    c.beginPath(); c.moveTo(50, 4.5); c.bezierCurveTo(57, 4.5, 63, 5.3, 68, 6.4); c.stroke();

    c.strokeStyle = '#18100988'; c.lineWidth = 0.85;
    c.beginPath();
    c.moveTo(6, 1.5); c.lineTo(44, 1.5); c.lineTo(49, 4); c.lineTo(51, 3);
    c.bezierCurveTo(60, 3, 68, 5, 74, 7.5);
    c.bezierCurveTo(68, 10, 60, 12, 51, 12);
    c.lineTo(49, 11); c.lineTo(44, 13.5); c.lineTo(6, 13.5);
    c.stroke();

    bulletSprites.set(tier, off);
    return off;
  }

  function drawCredit(p) {
    const c = ctx;
    const flipScale = 0.28 + 0.72 * Math.abs(Math.cos(p.flip));
    const sprite = getCreditSprite(p.tier);
    const drawSize = p.size * 3.2;
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.angle * 0.35);
    c.scale(flipScale, 1);
    c.globalAlpha = p.alpha;
    c.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
    c.restore();
  }

  // Real bottleneck rifle cartridge stamped from pre-rendered 2x sprite
  function drawBullet(p) {
    const c = ctx;
    const sprite = getBulletSprite(p.tier);
    const dw = 94 * p.size, dh = 28 * p.size;
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.angle);
    c.globalAlpha = p.alpha;
    c.drawImage(sprite, -dw * 0.5, -dh * 0.5, dw, dh);
    c.restore();
  }

  function stepRain(now) {
    if (!running || !canvas || !ctx) return;
    const dt = Math.min(0.05, Math.max(0.004, (now - lastFrame) / 1000));
    lastFrame = now;
    const { w, h } = resizeCanvas();
    ctx.clearRect(0, 0, w, h);

    const rank = RARITY_ORDER[activeMaxTier] || 0;
    const profile = RAIN_PROFILE[activeMaxTier] || RAIN_PROFILE.common;

    // Ambient top radial glow tinted by highest rolled rarity
    if (rank >= 1) {
      const col = RARITY_COLORS[activeMaxTier];
      const grad = ctx.createRadialGradient(w * 0.5, 0, 20, w * 0.5, h * 0.26, Math.max(w, h) * 0.68);
      grad.addColorStop(0, col.glow + (rank === 3 ? '3b' : rank === 2 ? '28' : '18'));
      grad.addColorStop(1, '#00000000');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Particle count & spawn rate strictly governed by HIGHEST rarity!
    if (!isReducedMotionFn() && items.length < profile.desired) {
      spawnCarry += profile.rate * dt;
      while (spawnCarry >= 1 && items.length < profile.desired) {
        items.push(spawnParticle(w, h, { topOnly: true, tier: activeMaxTier }));
        spawnCarry -= 1;
      }
    }

    const t = now * 0.001;
    for (let i = items.length - 1; i >= 0; i--) {
      const p = items[i];
      if (!isReducedMotionFn()) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 45 * dt;
        p.angle += p.spin * dt;
        p.flip += p.flipSpeed * dt;
      }
      if (p.y > h + 85 || p.x < -80 || p.x > w + 80) {
        items.splice(i, 1);
        continue;
      }
      if (p.kind === 'credit') drawCredit(p);
      else drawBullet(p);
    }

    rafId = requestAnimationFrame(stepRain);
  }

  function startRain(rarities = []) {
    if (!canvas) setup();
    if (!canvas || !ctx) return;
    canvas.hidden = false;
    // Strictly driven by the HIGHEST rarity among the rolled attachments
    activeMaxTier = highestTier(rarities);
    const profile = RAIN_PROFILE[activeMaxTier] || RAIN_PROFILE.common;
    const { w, h } = resizeCanvas();
    items = [];
    spawnCarry = 0;
    for (let i = 0; i < profile.initial; i++) {
      items.push(spawnParticle(w, h, { topOnly: false, tier: activeMaxTier }));
    }
    if (!running) {
      running = true;
      lastFrame = performance.now();
      rafId = requestAnimationFrame(stepRain);
    }
  }

  function burstRain(tier) {
    if (!running || !canvas) return;
    if ((RARITY_ORDER[tier] || 0) > (RARITY_ORDER[activeMaxTier] || 0)) activeMaxTier = tier;
    const profile = RAIN_PROFILE[tier] || RAIN_PROFILE.common;
    const { w, h } = resizeCanvas();
    for (let i = 0; i < profile.burst; i++) {
      items.push(spawnParticle(w, h, { topOnly: true, burst: true, tier }));
    }
  }

  function stopRain() {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    items = [];
    if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (canvas) canvas.hidden = true;
  }

  // --- Rich Multi-Layered Web Audio Synthesizer for Rarity Charge / Reveal / Claim ---
  function synthVoice(ac, {
    freq = 440,
    endFreq = null,
    start = 0,
    dur = 0.25,
    type = 'triangle',
    vol = 0.04,
    attack = 0.012,
    detune = 0,
    filterHz = 2600
  } = {}) {
    try {
      const t0 = ac.currentTime + Math.max(0, start);
      const t1 = t0 + Math.max(0.03, dur);
      const osc = ac.createOscillator();
      const filter = ac.createBiquadFilter();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(28, freq), t0);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), t1);
      }
      if (detune) osc.detune.setValueAtTime(detune, t0);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, t0);
      filter.Q.setValueAtTime(1.1, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(attack, dur * 0.4));
      gain.gain.exponentialRampToValueAtTime(0.0001, t1);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t1 + 0.02);
    } catch {}
  }

  function synthBell(ac, { freq = 880, start = 0, dur = 0.45, vol = 0.032 } = {}) {
    // Warm crystalline bell / coin-sparkle pair (softly filtered so never harsh!)
    synthVoice(ac, { freq, start, dur, type: 'sine', vol, attack: 0.006, filterHz: 3200 });
    synthVoice(ac, { freq: freq * 2.005, start, dur: dur * 0.55, type: 'triangle', vol: vol * 0.32, attack: 0.005, filterHz: 3400 });
  }

  function playChargeSound(tier) {
    const ac = getAudioFn?.();
    if (!ac) {
      if (playToneFn && tier !== 'common') playToneFn(360, 0.14, 'triangle', 0.025);
      return;
    }
    if (tier === 'common') {
      // Soft mechanical latch tick
      synthVoice(ac, { freq: 260, endFreq: 190, start: 0, dur: 0.06, type: 'triangle', vol: 0.018, attack: 0.004, filterHz: 1100 });
    } else if (tier === 'rare') {
      // Smooth sapphire rising shimmer glide
      synthVoice(ac, { freq: 330, endFreq: 523, start: 0, dur: 0.27, type: 'triangle', vol: 0.03, attack: 0.03, filterHz: 2000 });
      synthVoice(ac, { freq: 494, endFreq: 740, start: 0.04, dur: 0.23, type: 'sine', vol: 0.02, attack: 0.03, filterHz: 2400 });
    } else if (tier === 'epic') {
      // Royal violet energy surge: sub pulse + dual rising harmonic sweeps + 2 anticipation bells
      synthVoice(ac, { freq: 110, endFreq: 147, start: 0, dur: 0.52, type: 'sine', vol: 0.045, attack: 0.06, filterHz: 600 });
      synthVoice(ac, { freq: 247, endFreq: 494, start: 0, dur: 0.5, type: 'sawtooth', vol: 0.022, attack: 0.08, detune: -6, filterHz: 1500 });
      synthVoice(ac, { freq: 370, endFreq: 740, start: 0.04, dur: 0.46, type: 'triangle', vol: 0.025, attack: 0.06, detune: 6, filterHz: 2200 });
      synthBell(ac, { freq: 587, start: 0.16, dur: 0.2, vol: 0.022 });
      synthBell(ac, { freq: 740, start: 0.34, dur: 0.2, vol: 0.028 });
    } else if (tier === 'legendary') {
      // Dramatic golden jackpot build-up: deep sub swell + rising golden choir + 5 accelerating crystal ticks!
      synthVoice(ac, { freq: 82, endFreq: 131, start: 0, dur: 0.86, type: 'sine', vol: 0.06, attack: 0.1, filterHz: 480 });
      synthVoice(ac, { freq: 196, endFreq: 392, start: 0, dur: 0.84, type: 'sawtooth', vol: 0.024, attack: 0.14, detune: -8, filterHz: 1650 });
      synthVoice(ac, { freq: 294, endFreq: 587, start: 0.05, dur: 0.79, type: 'sawtooth', vol: 0.024, attack: 0.14, detune: 8, filterHz: 2100 });
      synthVoice(ac, { freq: 392, endFreq: 784, start: 0.14, dur: 0.7, type: 'triangle', vol: 0.026, attack: 0.12, filterHz: 2600 });
      const ticks = [
        [0.08, 523], [0.28, 587], [0.46, 659], [0.61, 784], [0.74, 988]
      ];
      for (const [at, f] of ticks) synthBell(ac, { freq: f, start: at, dur: 0.22, vol: 0.028 });
    }
  }

  function playRevealSound(tier) {
    const ac = getAudioFn?.();
    if (!ac) {
      if (playToneFn) playToneFn(tier === 'legendary' ? 880 : 560, 0.16, 'triangle', 0.035);
      return;
    }
    if (tier === 'common') {
      // Crisp tactical reveal snap + soft warm tone
      synthVoice(ac, { freq: 392, start: 0, dur: 0.14, type: 'triangle', vol: 0.032, attack: 0.006, filterHz: 1800 });
      synthVoice(ac, { freq: 523, start: 0.035, dur: 0.16, type: 'sine', vol: 0.028, attack: 0.008, filterHz: 2200 });
    } else if (tier === 'rare') {
      // Luminous Sapphire Crystal Triad + high sparkle ping
      synthVoice(ac, { freq: 147, endFreq: 110, start: 0, dur: 0.22, type: 'sine', vol: 0.042, attack: 0.006, filterHz: 500 });
      const chord = [294, 370, 440, 587]; // D major
      chord.forEach((f, idx) => {
        synthVoice(ac, { freq: f, start: idx * 0.028, dur: 0.42, type: 'triangle', vol: 0.03, attack: 0.01, filterHz: 2500 });
      });
      synthBell(ac, { freq: 880, start: 0.07, dur: 0.38, vol: 0.03 });
      synthBell(ac, { freq: 1175, start: 0.13, dur: 0.36, vol: 0.024 });
    } else if (tier === 'epic') {
      // Lush Royal Violet Power Chord + 4-note shimmering arpeggio
      synthVoice(ac, { freq: 110, endFreq: 65, start: 0, dur: 0.36, type: 'sine', vol: 0.068, attack: 0.006, filterHz: 420 });
      const pad = [165, 247, 330, 415, 494]; // E major lush pad
      for (const f of pad) {
        synthVoice(ac, { freq: f, start: 0, dur: 0.65, type: 'sawtooth', vol: 0.019, attack: 0.018, detune: -5, filterHz: 1950 });
        synthVoice(ac, { freq: f, start: 0, dur: 0.65, type: 'triangle', vol: 0.024, attack: 0.015, detune: 5, filterHz: 2400 });
      }
      const arp = [494, 659, 831, 988, 1245];
      arp.forEach((f, idx) => {
        synthBell(ac, { freq: f, start: 0.04 + idx * 0.055, dur: 0.48, vol: 0.032 });
      });
    } else if (tier === 'legendary') {
      // GRAND GOLDEN JACKPOT FANFARE: cinematic sub-impact + radiant major-9th brass/bell chord + 6-note golden coin/harp cascade!
      synthVoice(ac, { freq: 98, endFreq: 44, start: 0, dur: 0.55, type: 'sine', vol: 0.095, attack: 0.006, filterHz: 360 });
      synthVoice(ac, { freq: 131, start: 0, dur: 0.95, type: 'triangle', vol: 0.048, attack: 0.012, filterHz: 900 });
      // Warm detuned golden brass/orchestral chord (C major 9)
      const chord = [262, 330, 392, 494, 587, 784];
      chord.forEach((f, idx) => {
        synthVoice(ac, { freq: f, start: idx * 0.014, dur: 1.05, type: 'sawtooth', vol: 0.02, attack: 0.022, detune: -7, filterHz: 2150 });
        synthVoice(ac, { freq: f, start: idx * 0.014, dur: 1.05, type: 'triangle', vol: 0.026, attack: 0.016, detune: 7, filterHz: 2700 });
      });
      // Glittering 6-note golden harp & coin-rain arpeggio cascade
      const cascade = [523, 659, 784, 988, 1175, 1568];
      cascade.forEach((f, idx) => {
        synthBell(ac, { freq: f, start: 0.04 + idx * 0.062, dur: 0.68, vol: 0.036 });
      });
      // Sparkling tail chimes evoking falling gold coins & brass shells
      synthBell(ac, { freq: 1319, start: 0.44, dur: 0.52, vol: 0.024 });
      synthBell(ac, { freq: 1568, start: 0.54, dur: 0.58, vol: 0.022 });
    }
  }

  function playClaimSound(tier) {
    const ac = getAudioFn?.();
    if (!ac) {
      if (playToneFn) playToneFn(620, 0.14, 'triangle', 0.03);
      return;
    }
    if (tier === 'legendary') {
      synthVoice(ac, { freq: 131, endFreq: 82, start: 0, dur: 0.28, type: 'sine', vol: 0.06, attack: 0.005, filterHz: 420 });
      [523, 659, 784, 1046].forEach((f, i) => synthBell(ac, { freq: f, start: i * 0.055, dur: 0.46, vol: 0.036 }));
    } else if (tier === 'epic') {
      [440, 554, 659, 880].forEach((f, i) => synthBell(ac, { freq: f, start: i * 0.05, dur: 0.36, vol: 0.03 }));
    } else if (tier === 'rare') {
      [494, 659, 740].forEach((f, i) => synthBell(ac, { freq: f, start: i * 0.045, dur: 0.28, vol: 0.026 }));
    } else {
      synthVoice(ac, { freq: 440, start: 0, dur: 0.11, type: 'triangle', vol: 0.028, attack: 0.005, filterHz: 1800 });
      synthVoice(ac, { freq: 587, start: 0.04, dur: 0.13, type: 'sine', vol: 0.024, attack: 0.006, filterHz: 2200 });
    }
  }

  function playSynergySound(apex = false) {
    const ac = getAudioFn?.();
    if (!ac) {
      if (playToneFn) playToneFn(apex ? 880 : 660, 0.2, 'triangle', 0.04);
      return;
    }
    if (apex) {
      synthVoice(ac, { freq: 110, endFreq: 55, start: 0, dur: 0.42, type: 'sine', vol: 0.075, attack: 0.008, filterHz: 420 });
      [330, 415, 494, 659, 831].forEach((f, i) => synthVoice(ac, { freq: f, start: i * 0.02, dur: 0.72, type: 'triangle', vol: 0.028, attack: 0.015, filterHz: 2500 }));
      [659, 831, 988, 1319].forEach((f, i) => synthBell(ac, { freq: f, start: 0.06 + i * 0.065, dur: 0.55, vol: 0.036 }));
    } else {
      [440, 554, 659].forEach((f, i) => synthVoice(ac, { freq: f, start: i * 0.035, dur: 0.36, type: 'triangle', vol: 0.028, attack: 0.01, filterHz: 2400 }));
      synthBell(ac, { freq: 880, start: 0.09, dur: 0.4, vol: 0.032 });
    }
  }

  function clearRevealTimers() {
    for (const id of revealTimers) clearTimeout(id);
    revealTimers = [];
  }

  function revealCardNow(card, tier, { silent = false } = {}) {
    if (!card || card.classList.contains('is-revealed')) return;
    card.classList.remove('is-sealed', 'is-charging');
    card.classList.add('is-revealed', 'is-just-revealed');
    card.dataset.revealed = 'true';
    burstRain(tier);
    if (!silent) playRevealSound(tier);
    const burst = setTimeout(() => card.classList.remove('is-just-revealed'), 680);
    revealTimers.push(burst);
  }

  function startReveal(modalEl, rarities = [], { onComplete = null } = {}) {
    clearRevealTimers();
    revealDoneCallback = onComplete;
    const cards = [...(modalEl?.querySelectorAll('.illustrated-reward[data-reward]') || [])];
    revealItems = cards.map((card, i) => ({ card, tier: rarities[i] || card.dataset.rarity || 'common' }));
    if (!revealItems.length) {
      revealActive = false;
      if (onComplete) onComplete();
      return 0;
    }

    // Rain density strictly driven by the HIGHEST rolled rarity!
    startRain(revealItems.map(item => item.tier));

    if (isReducedMotionFn()) {
      for (const { card, tier } of revealItems) revealCardNow(card, tier, { silent: true });
      revealActive = false;
      playRevealSound(highestTier(revealItems.map(it => it.tier)));
      if (onComplete) onComplete();
      return 0;
    }

    revealActive = true;
    modalEl.classList.add('is-revealing-rewards');
    for (const { card } of revealItems) {
      card.classList.add('is-sealed');
      card.classList.remove('is-charging', 'is-revealed', 'is-just-revealed');
      card.dataset.revealed = 'false';
    }

    let cursor = 90;
    revealItems.forEach(({ card, tier }) => {
      const timing = RARITY_TIMING[tier] || RARITY_TIMING.common;
      const startAt = cursor;
      const openAt = startAt + timing.charge;

      revealTimers.push(setTimeout(() => {
        if (!revealActive || card.classList.contains('is-revealed')) return;
        card.classList.add('is-charging');
        playChargeSound(tier);
      }, startAt));

      revealTimers.push(setTimeout(() => {
        if (!revealActive || card.classList.contains('is-revealed')) return;
        revealCardNow(card, tier);
      }, openAt));

      cursor = openAt + timing.gap;
    });

    revealTimers.push(setTimeout(() => {
      revealActive = false;
      modalEl.classList.remove('is-revealing-rewards');
      if (revealDoneCallback) {
        const cb = revealDoneCallback;
        revealDoneCallback = null;
        cb();
      }
    }, cursor + 40));

    return cursor + 40;
  }

  function skipReveal(modalEl) {
    if (!revealActive) return false;
    clearRevealTimers();
    revealActive = false;
    let highest = 'common';
    for (const { card, tier } of revealItems) {
      if (!card.classList.contains('is-revealed')) {
        if ((RARITY_ORDER[tier] || 0) > (RARITY_ORDER[highest] || 0)) highest = tier;
        revealCardNow(card, tier, { silent: true });
      }
    }
    playRevealSound(highest);
    if (modalEl) modalEl.classList.remove('is-revealing-rewards');
    if (revealDoneCallback) {
      const cb = revealDoneCallback;
      revealDoneCallback = null;
      cb();
    }
    return true;
  }

  function stopAll(modalEl) {
    clearRevealTimers();
    revealActive = false;
    revealDoneCallback = null;
    if (modalEl) modalEl.classList.remove('is-revealing-rewards');
    stopRain();
  }

  globalThis.IronRewardFX = {
    setup,
    startRain,
    stopRain,
    startReveal,
    skipReveal,
    stopAll,
    playClaimSound,
    playSynergySound,
    isRevealing: () => revealActive,
    RARITY_ORDER,
    RARITY_TIMING,
    RAIN_PROFILE
  };
})();
