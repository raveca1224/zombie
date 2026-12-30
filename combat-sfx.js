/* Procedural Web Audio SFX: Zombie flesh/armor hit impacts, kills, sirens, air-raid alarms,
 * rescue convoy horn, Raider vehicle horns/cannon, Boss roar, trailer latch, and field crafting.
 */
(() => {
  'use strict';

  const lastAt = Object.create(null);
  let noiseBuf = null;
  let noiseCtx = null;

  function canPlay(key, minGapMs) {
    const now = globalThis.performance?.now ? performance.now() : Date.now();
    const prev = Object.prototype.hasOwnProperty.call(lastAt, key) ? lastAt[key] : -Infinity;
    if (now - prev < minGapMs) return false;
    lastAt[key] = now;
    return true;
  }

  function getNoise(ctx) {
    if (noiseBuf && noiseCtx === ctx) return noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    noiseCtx = ctx;
    return buf;
  }

  function safeCtx(ctx, enabled) {
    if (!enabled || !ctx || ctx.state === 'closed') return null;
    return ctx;
  }

  function burstNoise(ctx, t, dur, filterType, freq, q, gainVal) {
    const src = ctx.createBufferSource();
    src.buffer = getNoise(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, t);
    if (q) flt.Q.setValueAtTime(q, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, gainVal), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  function toneEnv(ctx, t, dur, type, f0, f1, gainVal, filterFreq = 0) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(24, f0), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, gainVal), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (filterFreq > 0) {
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(filterFreq, t);
      osc.connect(flt);
      flt.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.015);
  }

  // 1) ZOMBIE & ARMORED VEHICLE HIT IMPACTS (fleshy thud + wet crunch / metallic armor clang / crit pop!)
  function zombieHit(ctx, enabled, kind = 'walker', { critical = false, ailment = null, melee = false } = {}) {
    const c = safeCtx(ctx, enabled);
    if (!c) return false;
    const key = critical ? 'hit_crit' : ailment ? 'hit_ail' : 'hit_base';
    if (!canPlay(key, critical ? 28 : ailment ? 55 : 38)) return false;
    try {
      const t = c.currentTime;
      const jit = 0.9 + Math.random() * 0.22;
      const isVehicle = kind === 'raider' || String(kind).startsWith('raider_');
      const isHeavy = kind === 'boss' || kind === 'brute';

      if (isVehicle) {
        // Metallic chassis clang + resonant ricochet ping!
        toneEnv(c, t, 0.085, 'triangle', 520 * jit, 240 * jit, 0.042);
        toneEnv(c, t, 0.075, 'square', 890 * jit, 610 * jit, 0.022, 1800);
        burstNoise(c, t, 0.04, 'bandpass', 2400 * jit, 2.2, 0.036);
      } else {
        // Visceral fleshy body thud + wet organic impact crunch!
        const baseF = isHeavy ? 128 : melee ? 165 : 195;
        toneEnv(c, t, isHeavy ? 0.08 : 0.055, 'sine', baseF * jit, 46 * jit, isHeavy ? 0.058 : 0.044);
        burstNoise(c, t, melee ? 0.065 : 0.042, 'bandpass', (melee ? 1450 : 1220) * jit, 1.5, melee ? 0.048 : 0.036);
        if (isHeavy) toneEnv(c, t, 0.07, 'triangle', 310 * jit, 140, 0.024);
      }

      if (critical) {
        // Sharp satisfying critical headshot crunch + crisp chime snap
        toneEnv(c, t, 0.055, 'triangle', 2250 * jit, 860 * jit, 0.038);
        burstNoise(c, t, 0.03, 'highpass', 3200, 1.0, 0.032);
      }
      if (ailment === 'burn') {
        burstNoise(c, t, 0.05, 'highpass', 3600, 1.2, 0.022);
      } else if (ailment === 'chill') {
        toneEnv(c, t, 0.07, 'sine', 1950 * jit, 2600 * jit, 0.02);
      } else if (ailment === 'shock') {
        toneEnv(c, t, 0.045, 'sawtooth', 1480 * jit, 420 * jit, 0.024, 2600);
      }
      return true;
    } catch { return false; }
  }

  function zombieKill(ctx, enabled, kind = 'walker') {
    const c = safeCtx(ctx, enabled);
    if (!c) return false;
    const isVehicle = kind === 'raider' || String(kind).startsWith('raider_');
    if (!canPlay(isVehicle ? 'kill_veh' : 'kill_z', isVehicle ? 80 : 62)) return false;
    try {
      const t = c.currentTime;
      const jit = 0.88 + Math.random() * 0.24;
      if (isVehicle) {
        toneEnv(c, t, 0.34, 'sawtooth', 135, 32, 0.065, 650);
        burstNoise(c, t, 0.36, 'lowpass', 950, 0.8, 0.072);
        toneEnv(c, t + 0.03, 0.16, 'square', 640 * jit, 180, 0.026, 1500);
      } else {
        // Juicy low splatter + wet pop
        toneEnv(c, t, 0.09, 'sine', 155 * jit, 42, 0.048);
        burstNoise(c, t, 0.075, 'bandpass', 780 * jit, 1.1, 0.042);
      }
      return true;
    } catch { return false; }
  }

  // 2) POLICE / LANDMARK / MEGAPHONE EMERGENCY SIREN!
  function sirenAlarm(ctx, enabled, cycles = 2) {
    const c = safeCtx(ctx, enabled);
    if (!c || !canPlay('siren_alarm', 900)) return false;
    try {
      const t0 = c.currentTime;
      const n = Math.max(1, Math.min(3, cycles));
      const cycleDur = 0.62;
      const totalDur = n * cycleDur + 0.08;
      const flt = c.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(920, t0);
      flt.Q.setValueAtTime(1.4, t0);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.044, t0 + 0.06);
      gain.gain.setValueAtTime(0.042, t0 + totalDur - 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + totalDur);
      flt.connect(gain);
      gain.connect(c.destination);

      for (const detune of [-7, 7]) {
        const osc = c.createOscillator();
        osc.type = 'sawtooth';
        osc.detune.setValueAtTime(detune, t0);
        for (let i = 0; i < n; i++) {
          const s = t0 + i * cycleDur;
          osc.frequency.setValueAtTime(540, s);
          osc.frequency.exponentialRampToValueAtTime(1060, s + cycleDur * 0.48);
          osc.frequency.exponentialRampToValueAtTime(540, s + cycleDur);
        }
        osc.connect(flt);
        osc.start(t0);
        osc.stop(t0 + totalDur + 0.02);
      }
      return true;
    } catch { return false; }
  }

  // 3) AIR-RAID WARNING SIREN + FIGHTER JET FLYBY (Extraction Flare Perimeter Strike & Attack Flare!)
  function airstrikeSiren(ctx, enabled) {
    const c = safeCtx(ctx, enabled);
    if (!c || !canPlay('siren_air', 1200)) return false;
    try {
      const t0 = c.currentTime;
      // Rising/falling civil defense air-raid siren
      const flt = c.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(1350, t0);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.048, t0 + 0.25);
      g.gain.setValueAtTime(0.046, t0 + 1.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.55);
      flt.connect(g);
      g.connect(c.destination);

      for (const mult of [1, 1.008]) {
        const osc = c.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(310 * mult, t0);
        osc.frequency.exponentialRampToValueAtTime(790 * mult, t0 + 0.72);
        osc.frequency.exponentialRampToValueAtTime(380 * mult, t0 + 1.52);
        osc.connect(flt);
        osc.start(t0);
        osc.stop(t0 + 1.58);
      }
      // Fighter jet turbine sweep across the sky
      const src = c.createBufferSource();
      src.buffer = getNoise(c);
      src.loop = true;
      const jetFlt = c.createBiquadFilter();
      jetFlt.type = 'bandpass';
      jetFlt.frequency.setValueAtTime(360, t0 + 0.15);
      jetFlt.frequency.exponentialRampToValueAtTime(1900, t0 + 0.65);
      jetFlt.frequency.exponentialRampToValueAtTime(280, t0 + 1.35);
      jetFlt.Q.setValueAtTime(1.8, t0 + 0.15);
      const jetG = c.createGain();
      jetG.gain.setValueAtTime(0.0001, t0 + 0.15);
      jetG.gain.linearRampToValueAtTime(0.055, t0 + 0.62);
      jetG.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.38);
      src.connect(jetFlt);
      jetFlt.connect(jetG);
      jetG.connect(c.destination);
      src.start(t0 + 0.15);
      src.stop(t0 + 1.42);
      return true;
    } catch { return false; }
  }

  // 4) ALLIED RESCUE CONVOY HI-LO SIREN + AIR HORN!
  function rescueSiren(ctx, enabled) {
    const c = safeCtx(ctx, enabled);
    if (!c || !canPlay('siren_rescue', 1000)) return false;
    try {
      const t0 = c.currentTime;
      // Alternating Hi-Lo allied rescue siren (660Hz / 880Hz)
      const tones = [660, 880, 660, 880];
      tones.forEach((f, i) => {
        const s = t0 + i * 0.24;
        toneEnv(c, s, 0.22, 'triangle', f, f * 0.99, 0.042, 1600);
      });
      // Deep warm heavy armored carrier air-horn chord!
      for (const hf of [196, 246.9, 293.7]) {
        toneEnv(c, t0 + 0.12, 0.58, 'sawtooth', hf, hf * 0.985, 0.022, 950);
      }
      return true;
    } catch { return false; }
  }

  // 5) RAIDER VEHICLE HORNS / TANK LOCK-ON / BOSS ROAR
  function raiderHorn(ctx, enabled, kind = 'raider_truck') {
    const c = safeCtx(ctx, enabled);
    if (!c || !canPlay('horn_' + kind, 550)) return false;
    try {
      const t0 = c.currentTime;
      if (kind === 'raider_truck') {
        // Aggressive deep Monster Truck war-rig twin air-horn!
        for (const f of [138, 174]) {
          toneEnv(c, t0, 0.42, 'sawtooth', f, f * 0.96, 0.036, 780);
        }
        burstNoise(c, t0, 0.25, 'lowpass', 420, 0.9, 0.032);
      } else if (kind === 'raider_tank_lock') {
        // Urgent tank targeting lock-on double beep!
        toneEnv(c, t0, 0.09, 'square', 920, 920, 0.028, 1900);
        toneEnv(c, t0 + 0.12, 0.11, 'square', 1180, 1180, 0.032, 2200);
      } else if (kind === 'raider_tank_fire') {
        // Thunderous 120mm tank cannon blast!
        toneEnv(c, t0, 0.38, 'sawtooth', 140, 28, 0.075, 520);
        burstNoise(c, t0, 0.32, 'lowpass', 1200, 0.7, 0.085);
      } else if (kind === 'raider_mule') {
        // Panicked cargo truck hazard double-chirp!
        toneEnv(c, t0, 0.11, 'triangle', 740, 620, 0.03);
        toneEnv(c, t0 + 0.14, 0.11, 'triangle', 740, 620, 0.03);
      }
      return true;
    } catch { return false; }
  }

  function bossRoar(ctx, enabled, legendGuard = false) {
    const c = safeCtx(ctx, enabled);
    if (!c || !canPlay('boss_roar', 1200)) return false;
    try {
      const t0 = c.currentTime;
      // Deep mutant sub-bass roar
      toneEnv(c, t0, 0.72, 'sawtooth', 108, 38, 0.068, 420);
      toneEnv(c, t0 + 0.04, 0.68, 'triangle', 74, 30, 0.058, 320);
      burstNoise(c, t0 + 0.05, 0.58, 'bandpass', 260, 1.3, 0.055);
      if (legendGuard) {
        // Extra warning klaxon chime for Legendary Guardian Boss!
        toneEnv(c, t0, 0.16, 'square', 580, 440, 0.026, 1200);
        toneEnv(c, t0 + 0.22, 0.18, 'square', 580, 440, 0.026, 1200);
      }
      return true;
    } catch { return false; }
  }

  // 6) TRAILER DETACH / HITCH & FIELD CRAFT / DISMANTLE SFX
  function trailerDetach(ctx, enabled) {
    const c = safeCtx(ctx, enabled);
    if (!c || !canPlay('tr_detach', 220)) return false;
    try {
      const t0 = c.currentTime;
      toneEnv(c, t0, 0.09, 'square', 360, 130, 0.045, 1100);
      toneEnv(c, t0 + 0.05, 0.11, 'triangle', 620, 220, 0.036);
      burstNoise(c, t0 + 0.07, 0.19, 'highpass', 2400, 0.9, 0.034); // air-brake hiss!
      return true;
    } catch { return false; }
  }

  function trailerHitch(ctx, enabled) {
    const c = safeCtx(ctx, enabled);
    if (!c || !canPlay('tr_hitch', 220)) return false;
    try {
      const t0 = c.currentTime;
      toneEnv(c, t0, 0.08, 'triangle', 220, 420, 0.044);
      toneEnv(c, t0 + 0.08, 0.12, 'square', 520, 680, 0.032, 1600);
      return true;
    } catch { return false; }
  }

  function dismantleSfx(ctx, enabled) {
    const c = safeCtx(ctx, enabled);
    if (!c || !canPlay('dismantle', 150)) return false;
    try {
      const t0 = c.currentTime;
      burstNoise(c, t0, 0.09, 'bandpass', 1800, 2.0, 0.038);
      toneEnv(c, t0 + 0.04, 0.07, 'square', 460, 280, 0.026, 1400);
      toneEnv(c, t0 + 0.12, 0.11, 'triangle', 580, 820, 0.034);
      return true;
    } catch { return false; }
  }

  function craftSfx(ctx, enabled) {
    const c = safeCtx(ctx, enabled);
    if (!c || !canPlay('craft', 150)) return false;
    try {
      const t0 = c.currentTime;
      toneEnv(c, t0, 0.07, 'triangle', 440, 660, 0.032);
      toneEnv(c, t0 + 0.08, 0.12, 'triangle', 660, 980, 0.038);
      return true;
    } catch { return false; }
  }

  globalThis.IronSfx = {
    zombieHit, zombieKill,
    sirenAlarm, airstrikeSiren, rescueSiren,
    raiderHorn, bossRoar,
    trailerDetach, trailerHitch,
    dismantleSfx, craftSfx
  };
})();
