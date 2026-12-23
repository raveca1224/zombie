/* StarCraft Carrier Drone Swarm Engine for Pistol `drone` synergy:
 * 1. Every Pistol `drone` attachment spawns 1-2 unique drones with its own attack pattern & level-scaled stats.
 * 2. `drone` synergy spawns Special Flagship Drones that visually EVOLVE across Tiers 1 -> 2 -> 3 -> 4
 *    (Mk.I Scout -> Mk.II Heavy Gunship -> Mk.III Golden Tempest -> Mk.IV Giant Ancient Armada Mothership!).
 * Ultra-fast post-fog pixel-art rendering, zero shadowBlur, rock-solid 60 FPS.
 */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const MAX_TEMP = 8;

  function ensureState(G) {
    if (!G._swarm) {
      G._swarm = {
        units: new Map(), // key -> unit object (per-attachment & synergy flagships)
        temps: [],        // temporary reinforced interceptors
        beams: [],
        orbs: [],         // visible flying missiles, bazooka rockets, Yamato spheres, Mutalisk glaive wurms, napalm bombs, stasis orbs!
        slashes: [],      // Gundam Beam Saber arcs & Char Sazabi crimson charge slashes!
        overdriveUntil: 0,
        overdriveBonus: 0,
        focusId: null,
        focusUntil: 0,
        reinforceReady: 0,
        armadaReady: 0,
        ksTimers: { autoLaunch: 0, orbital: 0, kamikaze: 0, ion: 0, hive: 0, vortex: 0 },
        elemIdx: 0,
        activeCount: 0,
        synergyTier: 0
      };
    }
    if (!G._swarm.orbs) G._swarm.orbs = [];
    if (!G._swarm.slashes) G._swarm.slashes = [];
    return G._swarm;
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= TAU;
    while (a < -Math.PI) a += TAU;
    return a;
  }

  function createUnit(G, spec, idx) {
    const ang = G.hull + idx * 1.15 + (Math.random() - 0.5) * 0.5;
    const isRammer = spec.pattern === 'bladeOrbit' || spec.pattern === 'kamikaze';
    return {
      ...spec,
      x: G.x + Math.cos(ang) * 28,
      y: G.y + Math.sin(ang) * 28,
      z: spec.flagshipTier === 4 && spec.isMothership ? 86 : 52 + (idx % 4) * 5,
      ang,
      // Calmer, highly readable flight speed so every Star Wars / StarCraft / Gundam figure shines clearly!
      speed: spec.isMothership ? 145 : (isRammer ? 315 : 225 + (idx % 4) * 16),
      orbitSign: (idx % 2) ? 1 : -1,
      orbitDist: spec.isMothership ? 130 : (170 + (idx % 6) * 44),
      phase: 'swoop',
      phaseTimer: 1.4 + Math.random() * 1.6,
      cd: 0.18 + Math.random() * 0.30,
      spin: Math.random() * TAU,
      trail: []
    };
  }

  function addBeam(sw, x1, y1, z1, x2, y2, color, thick = 2.6, life = 0.16) {
    if (sw.beams.length < 85) {
      sw.beams.push({ x1, y1, z1, x2, y2, color, thick, life, max: life });
    }
  }

  function addSlash(sw, x, y, z, angle, radius, color, life = 0.24) {
    if (sw.slashes.length < 30) {
      sw.slashes.push({ x, y, z, angle, radius, color, life, max: life });
    }
  }

  function addOrb(sw, o) {
    if (sw.orbs.length < 90) {
      sw.orbs.push({ trail: [], life: 2.2, ...o });
    }
  }

  function updateOrbs(api, G, sw, dt) {
    const enemies = api.enemies();
    for (let i = sw.orbs.length - 1; i >= 0; i--) {
      const o = sw.orbs[i];
      o.life -= dt;
      if (o.life <= 0) { sw.orbs.splice(i, 1); continue; }

      // Track live target if still alive, else fly toward last known destination (tx, ty)
      if (o.target && !o.target.dead) { o.tx = o.target.x; o.ty = o.target.y; }
      const dx = o.tx - o.x, dy = o.ty - o.y;
      const dist = Math.hypot(dx, dy);
      const desired = Math.atan2(dy, dx);
      if (o.homing) {
        const diff = wrapAngle(desired - o.ang);
        o.ang += Math.max(-o.turn * dt, Math.min(o.turn * dt, diff));
      } else {
        o.ang = desired;
      }
      const step = o.speed * dt;
      o.x += Math.cos(o.ang) * step;
      o.y += Math.sin(o.ang) * step;
      o.z = Math.max(16, (o.z || 40) + (20 - (o.z || 40)) * Math.min(1, dt * 3.8));
      o.trail.push({ x: o.x, y: o.y, z: o.z });
      if (o.trail.length > (o.kind === 'yamato' ? 8 : 6)) o.trail.shift();

      if (dist <= step + (o.hitR || 20)) {
        const t = (o.target && !o.target.dead) ? o.target : { x: o.tx, y: o.ty, id: -1, dead: true };
        if (o.kind === 'bazooka' || o.kind === 'missile' || o.kind === 'torpedo') {
          api.pulse(t, o.splash || 76, o.dmg, o.color, 'player');
          api.ring(o.tx, o.ty, o.splash || 76, o.ringColor || '#ffe399', 0.30);
        } else if (o.kind === 'frostTorp') {
          api.pulse(t, o.splash || 78, o.dmg, '#8ee8ff', 'player');
          api.ring(o.tx, o.ty, o.splash || 78, '#c8f6ff', 0.30);
          if (!t.dead) IronStatus.apply(t, 'chill', 2.6, o.slow || 0.48);
          for (const nb of api.neighbors(t, o.splash || 78)) IronStatus.apply(nb, 'chill', 2.2, (o.slow || 0.48) * 0.9);
        } else if (o.kind === 'napalmBomb') {
          api.pulse(t, o.splash || 74, o.dmg * 0.78, '#ff8e3c', 'player');
          api.ring(o.tx, o.ty, o.splash || 74, '#ffd080', 0.32);
          api.addField({ kind: 'ember', x: o.tx, y: o.ty, r: o.splash || 74, life: 3.0, max: 3.0, dps: o.dmg * 0.45, owner: 'player', tick: 0.12, color: '#ff8a36' });
        } else if (o.kind === 'stasisOrb') {
          const sr = o.splash || 122;
          api.ring(o.tx, o.ty, sr, '#c9a0ff', 0.44);
          for (const nb of api.neighbors(t, sr)) {
            const d = Math.hypot(nb.x - o.tx, nb.y - o.ty);
            const f = Math.min(0.78, 84 / Math.max(1, d)) * (nb.kind === 'boss' ? 0.22 : 1);
            api.move(nb, nb.x + (o.tx - nb.x) * f, nb.y + (o.ty - nb.y) * f, nb.r);
            IronStatus.apply(nb, 'chill', 1.8, 0.45);
          }
          api.pulse(t, sr * 0.82, o.dmg, '#c9a0ff', 'player');
        } else if (o.kind === 'yamato') {
          api.pulse(t, o.splash || 84, o.dmg, '#ff9d42', 'player');
          api.ring(o.tx, o.ty, o.splash || 84, '#fff0b0', 0.36);
          api.shake(2.6);
          const sc = o.splinters || 5;
          for (let k = 0; k < sc; k++) {
            api.spawnBullet(o.tx, o.ty, k * TAU / sc + Math.random() * 0.25, o.dmg * 0.44, { pierce: 1, magGlow: '#ffd670' }, true, { z: 22, owner: 'player', exclude: t.id > 0 ? [t.id] : [] });
          }
        } else if (o.kind === 'glaive') {
          // StarCraft Mutalisk bouncing Glaive Wurm! Hits target and physically bounces to nearby zombies!
          if (!t.dead) api.damage(t, o.dmg, 'player', null, o.isCrit, 'vehicle');
          api.ring(o.tx, o.ty, 24, '#d18cff', 0.18);
          o.hitSet = o.hitSet || new Set();
          if (t.id > 0) o.hitSet.add(t.id);
          if ((o.bouncesLeft || 0) > 0) {
            let next = null, bestD = 195;
            for (const e of enemies) {
              if (e.dead || o.hitSet.has(e.id)) continue;
              const ed = Math.hypot(e.x - o.tx, e.y - o.ty);
              if (ed < bestD) { bestD = ed; next = e; }
            }
            if (next) {
              o.bouncesLeft--;
              o.dmg *= 0.78;
              o.target = next;
              o.tx = next.x; o.ty = next.y;
              o.ang = Math.atan2(next.y - o.y, next.x - o.x);
              o.life = 1.2;
              continue; // keep flying to next bounce target!
            }
          }
        }
        sw.orbs.splice(i, 1);
      }
    }
  }

  function pickTarget(api, G, u, sw, maxRange, bossFirst = false) {
    const enemies = api.enemies();
    if (!enemies || !enemies.length) return null;
    if (bossFirst) {
      const b = api.nearest(G.x, G.y, maxRange + 140, null, true);
      if (b) return b;
    }
    if (sw.focusId && G.time < sw.focusUntil) {
      for (const e of enemies) {
        if (!e.dead && e.id === sw.focusId && Math.hypot(e.x - G.x, e.y - G.y) <= maxRange + 140) return e;
      }
    }
    let best = null, bestScore = Infinity;
    for (const e of enemies) {
      if (e.dead) continue;
      const dCar = Math.hypot(e.x - G.x, e.y - G.y);
      if (dCar > maxRange) continue;
      const score = Math.hypot(e.x - u.x, e.y - u.y) + dCar * 0.24;
      if (score < bestScore) { bestScore = score; best = e; }
    }
    return best;
  }

  function firePattern(api, G, sw, u, target, st, km, armadaBoost = 1) {
    if (!target || target.dead) return;
    const focused = (sw.focusId === target.id && G.time < sw.focusUntil) ? (1 + (st.focusBonus || 0)) : 1;
    const critChance = Math.min(0.9, (u.crit || 0.1) + (st.critBonus || 0) + (km?.ksDroneCrit || 0));
    const isCrit = Math.random() < critChance;
    const critMult = 1.8 + (km?.ksDroneCritDmg || 0);
    const elemBoost = (km?.ksDroneElemBonus && IronStatus.affected(target)) ? (1 + km.ksDroneElemBonus) : 1;
    const twinMult = (st.twinPod || km?.ksDroneTwin) ? 1.32 : 1;
    const dmg = api.weaponDamage() * (u.dmg || 0.5) * st.dmgMult * (1 + (km?.ksDroneDmg || 0)) * focused * elemBoost * twinMult * armadaBoost * (isCrit ? critMult : 1);
    const splashScale = (st.splashMult || 1) * (1 + (km?.ksDroneSplash || 0));
    const extraPierce = (st.pierceBonus || 0) + (km?.ksDronePierce || 0);
    const col = armadaBoost > 1 ? '#ffd670' : (u.color || '#7ce8ff');
    const pat = u.pattern || 'pulseTwin';

    if (pat === 'pulseTwin') {
      // STAR WARS X-WING: Twin crimson S-foil laser bolts + glowing cyan-white explosive Proton Torpedo!
      const perp = u.ang + Math.PI / 2;
      for (const off of [-10, 10]) {
        addBeam(sw, u.x + Math.cos(perp) * off, u.y + Math.sin(perp) * off, u.z, target.x + (Math.random() - 0.5) * 8, target.y + (Math.random() - 0.5) * 8, '#ff5c6c', 2.4, 0.15);
      }
      api.damage(target, dmg * 0.45, 'player', null, isCrit, 'vehicle');
      const ang = Math.atan2(target.y - u.y, target.x - u.x);
      addOrb(sw, { kind: 'torpedo', x: u.x, y: u.y, z: u.z, tx: target.x, ty: target.y, target, ang, speed: 470, homing: true, turn: 7, dmg: dmg * 0.65, splash: Math.round((u.splash || 56) * splashScale), color: '#88f4ff', ringColor: '#ffffff', r: 6.5 });
    } else if (pat === 'interceptor') {
      // STARCRAFT GOLDEN INTERCEPTOR: Tight Carrier dive-strafe + 3-burst golden plasma!
      const n = u.burst || 3;
      const per = dmg / (n * 0.72);
      const perp = u.ang + Math.PI / 2;
      for (let k = 0; k < n && !target.dead; k++) {
        const off = (k - (n - 1) / 2) * 7;
        addBeam(sw, u.x + Math.cos(perp) * off, u.y + Math.sin(perp) * off, u.z, target.x + (Math.random() - 0.5) * 8, target.y + (Math.random() - 0.5) * 8, '#ffd670', 2.8, 0.16);
        api.damage(target, per, 'player', null, isCrit, 'vehicle');
      }
    } else if (pat === 'rocket') {
      // GUNDAM ZAKU II: Fires a chunky visible smoking Zaku Bazooka rocket that explodes on impact!
      const sr = Math.round((u.splash || 84) * splashScale);
      const ang = Math.atan2(target.y - u.y, target.x - u.x);
      addOrb(sw, { kind: 'bazooka', x: u.x, y: u.y, z: u.z, tx: target.x, ty: target.y, target, ang, speed: 410, homing: true, turn: 5.5, dmg, splash: sr, color: '#ff8a3d', ringColor: '#ffe090', r: 8.5 });
    } else if (pat === 'taser') {
      // STARCRAFT PROTOSS PROBE: Jagged cyan-violet mineral harvest electric arcs chaining across enemies!
      api.bolt({ x: u.x, y: u.y, tx: target.x, ty: target.y, life: 0.22, max: 0.22, color: '#7ce8ff' });
      api.damage(target, dmg * 0.85, 'player', null, isCrit, 'vehicle');
      if (!target.dead) IronStatus.apply(target, 'shock', 0.35);
      let hits = 0, prev = target;
      const used = new Set([target.id]);
      for (const nb of api.neighbors(target, 165)) {
        if (hits >= (u.chain || 3) || used.has(nb.id)) continue;
        used.add(nb.id);
        api.bolt({ x: prev.x, y: prev.y, tx: nb.x, ty: nb.y, life: 0.22, max: 0.22, color: '#c79dff' });
        api.damage(nb, dmg * 0.68, 'player', null, false, 'vehicle');
        IronStatus.apply(nb, 'shock', 0.35);
        prev = nb; hits++;
      }
    } else if (pat === 'frost') {
      // STAR WARS TIE FIGHTER: Twin emerald-cyan Ion Freeze Torpedoes that fly visibly and freeze-burst!
      const sr = Math.round((u.splash || 78) * splashScale);
      const ang = Math.atan2(target.y - u.y, target.x - u.x);
      addOrb(sw, { kind: 'frostTorp', x: u.x, y: u.y, z: u.z, tx: target.x, ty: target.y, target, ang: ang - 0.16, speed: 460, homing: true, turn: 8, dmg: dmg * 0.55, splash: sr, slow: u.slow || 0.48, color: '#84ff9e', r: 6.5 });
      addOrb(sw, { kind: 'frostTorp', x: u.x, y: u.y, z: u.z, tx: target.x, ty: target.y, target, ang: ang + 0.16, speed: 460, homing: true, turn: 8, dmg: dmg * 0.55, splash: sr, slow: u.slow || 0.48, color: '#8ee8ff', r: 6.5 });
    } else if (pat === 'shotgun') {
      // STARCRAFT ZERG MUTALISK: Spits bouncing organic purple-green Glaive Wurms (hits & bounces 3x)!
      const ang = Math.atan2(target.y - u.y, target.x - u.x);
      const bounces = Math.max(2, u.pellets || 3);
      for (const off of [-0.22, 0.22]) {
        addOrb(sw, { kind: 'glaive', x: u.x, y: u.y, z: u.z, tx: target.x, ty: target.y, target, ang: ang + off, speed: 470, homing: true, turn: 10, dmg: dmg * 0.72, bouncesLeft: bounces, isCrit, color: '#d87cff', r: 7.5 });
      }
    } else if (pat === 'sniper') {
      // GUNDAM RX-78: Giant sweeping Pink Beam Saber slash up close (<185), piercing pink Beam Rifle lance at range!
      const dist = Math.hypot(target.x - u.x, target.y - u.y);
      const ang = Math.atan2(target.y - u.y, target.x - u.x);
      if (dist < 185) {
        const sr = Math.round(115 * splashScale);
        addSlash(sw, u.x, u.y, u.z, ang, sr, '#ff6ec7', 0.28);
        api.pulse(target, sr * 0.78, dmg * 1.15, '#ff6ec7', 'player');
        api.ring(u.x, u.y, sr * 0.7, '#ffd6f2', 0.24);
      } else {
        const ex = u.x + Math.cos(ang) * 410, ey = u.y + Math.sin(ang) * 410;
        addBeam(sw, u.x, u.y, u.z, ex, ey, '#ff74cc', 4.6, 0.24);
        api.damage(target, dmg, 'player', null, isCrit, 'vehicle');
        let pierced = 0;
        for (const nb of api.neighbors(target, 240)) {
          if (pierced >= (u.pierce || 3) + extraPierce) break;
          if (api.segDist(nb.x, nb.y, u.x, u.y, ex, ey) <= nb.r + 22) {
            api.damage(nb, dmg * 0.85, 'player', null, isCrit, 'vehicle');
            pierced++;
          }
        }
      }
    } else if (pat === 'pierceBeam') {
      // GUNDAM NU FIN FUNNEL: Flanking psycho mega-particle piercing beam cross!
      const ang = Math.atan2(target.y - u.y, target.x - u.x);
      const ex = u.x + Math.cos(ang) * 280, ey = u.y + Math.sin(ang) * 280;
      addBeam(sw, u.x, u.y, u.z, ex, ey, '#ffe084', 3.4, 0.22);
      api.damage(target, dmg, 'player', null, isCrit, 'vehicle');
      let pierced = 0;
      for (const nb of api.neighbors(target, 230)) {
        if (pierced >= (u.pierce || 4) + extraPierce) break;
        if (api.segDist(nb.x, nb.y, u.x, u.y, ex, ey) <= nb.r + 20) {
          api.damage(nb, dmg * 0.82, 'player', null, isCrit, 'vehicle');
          pierced++;
        }
      }
    } else if (pat === 'marker') {
      // STAR WARS R2-D2: Zips in close and zaps zombie with blue Astromech Electric Shock-Prod + holo mark!
      sw.focusId = target.id;
      sw.focusUntil = G.time + 3.2;
      api.bolt({ x: u.x, y: u.y, tx: target.x, ty: target.y, life: 0.22, max: 0.22, color: '#64d2ff' });
      api.ring(target.x, target.y, 38, '#80d4ff', 0.36);
      api.damage(target, dmg * 0.95, 'player', null, isCrit, 'vehicle');
      if (!target.dead) IronStatus.apply(target, 'shock', 0.28);
    } else if (pat === 'laserSweep') {
      // GUNDAM MSN-04 SAZABI: Authentic Belly Scattering Mega Particle Cannon (5-beam blazing crimson-gold fan + burn!)
      const baseAng = Math.atan2(target.y - u.y, target.x - u.x);
      const beamLen = 285;
      const fanAngles = [-0.40, -0.20, 0, 0.20, 0.40];
      const hitOnce = new Set();
      for (const off of fanAngles) {
        const a = baseAng + off;
        const ex = u.x + Math.cos(a) * beamLen, ey = u.y + Math.sin(a) * beamLen;
        addBeam(sw, u.x, u.y, u.z, ex, ey, off === 0 ? '#ffd870' : '#ff4d5a', off === 0 ? 4.4 : 3.2, 0.24);
        for (const e of api.enemies()) {
          if (e.dead || hitOnce.has(e.id)) continue;
          if (api.segDist(e.x, e.y, u.x, u.y, ex, ey) <= e.r + 22) {
            hitOnce.add(e.id);
            api.damage(e, dmg * 0.92, 'player', null, isCrit, 'vehicle');
            if (!e.dead) IronStatus.apply(e, 'burn', 3.0, dmg * 0.34, 'player');
          }
        }
      }
      api.ring(u.x + Math.cos(baseAng) * 34, u.y + Math.sin(baseAng) * 34, 42, '#ff6870', 0.24);
    } else if (pat === 'napalm') {
      // STARCRAFT TERRAN WRAITH: Drops glowing visible Napalm Bomb that bursts into burning fire pool!
      const sr = Math.round((u.splash || 76) * splashScale);
      const ang = Math.atan2(target.y - u.y, target.x - u.x);
      addOrb(sw, { kind: 'napalmBomb', x: u.x, y: u.y, z: u.z, tx: target.x, ty: target.y, target, ang, speed: 360, homing: false, dmg, splash: sr, color: '#ff8a36', r: 8.0 });
    } else if (pat === 'empPulse') {
      // STARCRAFT SCIENCE VESSEL: Huge expanding violet-cyan EMP shockwave ring around itself!
      const r = Math.round((u.splash || 118) * splashScale);
      api.pulse(u, r, dmg, '#b9a4ff', 'player');
      api.ring(u.x, u.y, r, '#7ce8ff', 0.38);
      api.ring(u.x, u.y, r * 0.65, '#d8bfff', 0.30);
      for (const nb of api.neighbors(u, r)) IronStatus.apply(nb, 'shock', 0.50);
    } else if (pat === 'microMissile') {
      // STAR WARS MILLENNIUM FALCON: Launches 3 curving smoky homing Concussion Missiles!
      const n = u.missiles || 3;
      const sr = Math.round((u.splash || 56) * splashScale);
      const list = [target, ...api.neighbors(target, 200).slice(0, n - 1)];
      const baseAng = Math.atan2(target.y - u.y, target.x - u.x);
      for (let i = 0; i < n; i++) {
        const t = list[i % list.length];
        if (!t || t.dead) continue;
        const spread = (i - (n - 1) / 2) * 0.62;
        addOrb(sw, { kind: 'missile', x: u.x, y: u.y, z: u.z, tx: t.x, ty: t.y, target: t, ang: baseAng + spread, speed: 440, homing: true, turn: 8.5, dmg: dmg * 0.60, splash: sr, color: '#ffad54', ringColor: '#88e8ff', r: 6.5 });
      }
    } else if (pat === 'orbital') {
      // STAR WARS DEATH STAR: Thick green Superlaser beam down from orbit + planet-buster shockwave!
      const r = Math.round((u.splash || 118) * splashScale);
      api.bolt({ x: target.x, y: target.y, vertical: 340, color: '#7dff86', life: 0.40, max: 0.40 });
      addBeam(sw, u.x, u.y, u.z, target.x, target.y, '#7dff86', 5.2, 0.28);
      api.pulse(target, r, dmg, '#7dff86', 'player');
      api.ring(target.x, target.y, r, '#d8ffdc', 0.42);
      api.shake(3.8);
    } else if (pat === 'vortex') {
      // STARCRAFT PROTOSS ARBITER: Fires a swirling violet Stasis Gravity Orb that pulls & freezes zombies!
      const r = Math.round((u.splash || 122) * splashScale);
      const ang = Math.atan2(target.y - u.y, target.x - u.x);
      addOrb(sw, { kind: 'stasisOrb', x: u.x, y: u.y, z: u.z, tx: target.x, ty: target.y, target, ang, speed: 380, homing: true, turn: 6, dmg, splash: r, color: '#c9a0ff', r: 9.0 });
    } else if (pat === 'prism') {
      // STARCRAFT TERRAN BATTLECRUISER: Charges & launches a HUGE glowing Yamato Cannon plasma sphere!
      const sr = Math.round((u.splash || 84) * splashScale);
      const ang = Math.atan2(target.y - u.y, target.x - u.x);
      addOrb(sw, { kind: 'yamato', x: u.x, y: u.y, z: u.z, tx: target.x, ty: target.y, target, ang, speed: 420, homing: true, turn: 5, dmg: dmg * 1.05, splash: sr, splinters: u.splinters || 5, color: '#ff9d42', r: 11.5 });
    } else if (pat === 'flagship1') {
      // Mk.I PROTOSS INTERCEPTOR: Twin golden-cyan plasma pulse
      const perp = u.ang + Math.PI / 2;
      for (const off of [-8, 8]) {
        addBeam(sw, u.x + Math.cos(perp) * off, u.y + Math.sin(perp) * off, u.z, target.x, target.y, '#7ce8ff', 2.8, 0.16);
      }
      api.damage(target, dmg, 'player', null, isCrit, 'vehicle');
    } else if (pat === 'flagship2') {
      // Mk.II X-WING SQUADRON LEADER: Twin red wing lasers + explosive glowing Proton Torpedo!
      const perp = u.ang + Math.PI / 2;
      for (const off of [-14, 14]) {
        addBeam(sw, u.x + Math.cos(perp) * off, u.y + Math.sin(perp) * off, u.z, target.x, target.y, '#ff5c6c', 2.8, 0.16);
      }
      const ang = Math.atan2(target.y - u.y, target.x - u.x);
      addOrb(sw, { kind: 'torpedo', x: u.x, y: u.y, z: u.z, tx: target.x, ty: target.y, target, ang, speed: 480, homing: true, turn: 8, dmg: dmg * 1.15, splash: Math.round(74 * splashScale), color: '#88f4ff', ringColor: '#ff8a96', r: 8.0 });
    } else if (pat === 'flagship3') {
      // Mk.III NU-GUNDAM COMMANDER: Giant golden Hyper Beam Saber slash when near + 3 converging Fin Funnel beams!
      const dist = Math.hypot(target.x - u.x, target.y - u.y);
      const ang = Math.atan2(target.y - u.y, target.x - u.x);
      if (dist < 175) {
        addSlash(sw, u.x, u.y, u.z, ang, Math.round(125 * splashScale), '#ff74cc', 0.30);
      }
      for (let k = 0; k < 3; k++) {
        const fa = u.spin + k * TAU / 3;
        addBeam(sw, u.x + Math.cos(fa) * 28, u.y + Math.sin(fa) * 28, u.z, target.x + (Math.random() - 0.5) * 14, target.y + (Math.random() - 0.5) * 14, '#ffd670', 3.4, 0.22);
      }
      api.pulse(target, Math.round(92 * splashScale), dmg * 1.35, '#ffd670', 'player');
    } else if (pat === 'flagship4') {
      // Mk.IV GIANT GOLDEN PROTOSS CARRIER MOTHERSHIP: Launches 3 massive golden Armada Plasma Orbs!
      const targets = [target, ...api.neighbors(target, 280).slice(0, 2)];
      for (const t of targets) {
        if (!t || t.dead) continue;
        const ang = Math.atan2(t.y - u.y, t.x - u.x);
        addOrb(sw, { kind: 'yamato', x: u.x, y: u.y, z: u.z, tx: t.x, ty: t.y, target: t, ang, speed: 430, homing: true, turn: 6.5, dmg: dmg * 1.55, splash: Math.round(112 * splashScale), splinters: 4, color: '#ffd670', r: 12.5 });
      }
    }

    // Global Drone Key Part & Enhancer on-hit effects!
    if (extraPierce > 0 && pat !== 'sniper' && pat !== 'pierceBeam' && !target.dead) {
      let ph = 0;
      for (const nb of api.neighbors(target, 96)) {
        if (ph >= extraPierce) break;
        api.damage(nb, dmg * 0.48, 'player', null, false, 'vehicle');
        ph++;
      }
    }
    if ((st.twinPod || km?.ksDroneTwin) && !target.dead && pat !== 'pulseTwin' && pat !== 'interceptor') {
      addBeam(sw, u.x + 4, u.y - 4, u.z, target.x, target.y, '#ffffff', 1.4, 0.11);
    }
    if (isCrit && km?.ksDroneCritBlast) {
      api.pulse(target, Math.round(88 * splashScale), dmg * 0.72, '#ff9d5c', 'player');
    }
    if (km?.ksDronePrism && !target.dead) {
      for (let i = 0; i < km.ksDronePrism; i++) {
        api.spawnBullet(target.x, target.y, i * TAU / km.ksDronePrism + Math.random() * 0.3, dmg * 0.45, { pierce: 1, magGlow: '#98f5e1' }, true, { z: 22, owner: 'player', exclude: [target.id] });
      }
    }
    if (km?.ksDroneElemCycle && !target.dead) {
      const el = ['burn', 'chill', 'shock'][sw.elemIdx++ % 3];
      if (el === 'burn') IronStatus.apply(target, 'burn', 2.6, dmg * 0.32, 'player');
      else if (el === 'chill') IronStatus.apply(target, 'chill', 2.2, 0.45);
      else IronStatus.apply(target, 'shock', 0.38);
    }
    if (km?.ksDroneStormChance && Math.random() < km.ksDroneStormChance) {
      api.bolt({ x: target.x, y: target.y, vertical: 220, color: '#d8bfff', life: 0.28, max: 0.28 });
      api.pulse(target, 86, dmg * 0.85, '#ffa25b', 'player');
      if (!target.dead) IronStatus.apply(target, 'chill', 2.0, 0.45);
    }
  }

  function syncRoster(sw, G, st, km) {
    const wanted = new Map();
    let idx = 0;

    // 1. Per-attachment unique drones (1-2 per equipped drone attachment!)
    for (const u of st.units) {
      for (let c = 0; c < u.count; c++) {
        wanted.set(`${u.key}#${c}`, { ...u, flagshipTier: 0, isMothership: false, idx: idx++ });
      }
    }

    // 2. Special Evolving Synergy Flagship Figure Drones (Tier 1 -> 2 -> 3 -> 4!)
    const sd = st.synergyDrone;
    sw.synergyTier = sd ? sd.tier : 0;
    if (sd) {
      if (sd.tier === 1) {
        for (let c = 0; c < 2; c++) {
          wanted.set(`syn#1#${c}`, { pattern: 'flagship1', figureModel: 'interceptor', color: '#7ce8ff', dmg: 0.62, rate: 1.25, crit: 0.14, flagshipTier: 1, isMothership: false, idx: idx++ });
        }
      } else if (sd.tier === 2) {
        for (let c = 0; c < 3; c++) {
          wanted.set(`syn#2#${c}`, { pattern: 'flagship2', figureModel: 'xwing', color: '#ff8a96', dmg: 0.92, rate: 1.32, crit: 0.18, flagshipTier: 2, isMothership: false, idx: idx++ });
        }
      } else if (sd.tier === 3) {
        for (let c = 0; c < 3; c++) {
          wanted.set(`syn#3#${c}`, { pattern: 'flagship3', figureModel: 'gundam', color: '#ffd670', dmg: 1.32, rate: 1.42, crit: 0.24, flagshipTier: 3, isMothership: false, idx: idx++ });
        }
      } else if (sd.tier >= 4) {
        wanted.set('syn#4#mothership', { pattern: 'flagship4', figureModel: 'carrier', color: '#ffd670', dmg: 2.15, rate: 1.55, crit: 0.30, flagshipTier: 4, isMothership: true, idx: idx++ });
        for (let c = 0; c < 4; c++) {
          wanted.set(`syn#4#escort#${c}`, { pattern: 'interceptor', figureModel: 'interceptor', color: '#ffd670', dmg: 0.95, rate: 1.55, burst: 3, crit: 0.22, flagshipTier: 1, isMothership: false, idx: idx++ });
        }
      }
    }

    // 3. Dedicated Pistol Drone Key Part Permanent Figure Units!
    if (km?.ksCarrierShip) {
      const ksTier = km.ksMothershipMax ? 4 : (km.ksCarrierSniper || km.ksAutoLaunchEvery ? 3 : 2);
      wanted.set('ks#carrier', {
        pattern: km.ksMothershipMax ? 'flagship4' : (km.ksCarrierSniper ? 'sniper' : 'flagship3'),
        figureModel: km.ksMothershipMax ? 'carrier' : (ksTier === 3 ? 'gundam' : 'xwing'),
        color: ksTier >= 3 ? '#ffd670' : '#7ce8ff',
        dmg: ksTier >= 4 ? 2.4 : ksTier === 3 ? 1.55 : 1.05,
        rate: 1.4, crit: 0.25, pierce: 3,
        flagshipTier: ksTier, isMothership: !!km.ksMothershipMax, idx: idx++
      });
    }
    if (km?.ksBladeSwarm) {
      for (let c = 0; c < km.ksBladeSwarm; c++) {
        wanted.set(`ks#blade#${c}`, {
          pattern: 'bladeOrbit', figureModel: 'haro', color: '#7ef28d', dmg: 0.85, rate: 1.55, crit: 0.22,
          flagshipTier: 0, isMothership: false, idx: idx++
        });
      }
    }

    // Remove obsolete keys
    for (const key of [...sw.units.keys()]) {
      if (!wanted.has(key)) sw.units.delete(key);
    }
    // Add or live-update stats (so leveling up an attachment IMMEDIATELY updates its drones!)
    for (const [key, spec] of wanted) {
      const cur = sw.units.get(key);
      if (!cur) {
        sw.units.set(key, createUnit(G, spec, spec.idx));
      } else {
        Object.assign(cur, spec);
      }
    }
  }

  function updateUnit(api, G, sw, u, st, km, dt, effRate, effSpeed, armadaNow, i) {
    u.cd = Math.max(0, u.cd - dt * effRate * (u.rate || 1));
    u.phaseTimer -= dt;
    u.spin = (u.spin || 0) + dt * (u.pattern === 'bladeOrbit' ? 14 : 3.2);

    const opRange = Math.round((u.pattern === 'sniper' ? 680 : 480) * (st.rangeMult || 1));
    const target = pickTarget(api, G, u, sw, opRange, u.pattern === 'sniper' || u.isMothership);

    // Dive-bomb Scourge Kamikaze & Bouncing Haro Body-Slam Tackle! (Sazabi orbits and fires Belly Scattering Mega Particle Cannon!)
    if ((u.pattern === 'kamikaze' || u.pattern === 'bladeOrbit') && target && !target.dead) {
      const toT = Math.atan2(target.y - u.y, target.x - u.x);
      const diff = wrapAngle(toT - u.ang);
      u.ang += Math.max(-dt * 7.5, Math.min(dt * 7.5, diff));
      const spd = u.speed * effSpeed * (u.pattern === 'kamikaze' ? 1.18 : 1.08);
      u.x += Math.cos(u.ang) * spd * dt;
      u.y += Math.sin(u.ang) * spd * dt;
      const dT = Math.hypot(target.x - u.x, target.y - u.y);
      if (u.pattern === 'kamikaze' && dT < target.r + 28) {
        const sr = Math.round((u.splash || 102) * (st.splashMult || 1) * (1 + (km?.ksDroneSplash || 0)));
        const kDmg = api.weaponDamage() * (u.dmg || 1.50) * st.dmgMult * (1 + (km?.ksDroneDmg || 0));
        api.pulse(target, sr, kDmg, '#ff6e4a', 'player');
        api.ring(target.x, target.y, sr, '#ffd670', 0.36);
        u.x = G.x; u.y = G.y; u.trail.length = 0; u.cd = 0.65;
      } else if (u.pattern === 'bladeOrbit' && dT < target.r + 32 && u.cd <= 0) {
        // Haro spinning body-slam tackle! Bounces back slightly with a green shockwave slam!
        u.cd = 0.42;
        const bDmg = api.weaponDamage() * (u.dmg || 0.64) * st.dmgMult * (1 + (km?.ksDroneDmg || 0));
        const sr = Math.round((u.splash || 58) * (st.splashMult || 1));
        api.pulse(u, sr, bDmg, '#7ef28d', 'player');
        api.ring(u.x, u.y, sr, '#c8ffd0', 0.24);
        u.ang += Math.PI * 0.72 * u.orbitSign;
      }
      u.trail.push({ x: u.x, y: u.y });
      if (u.trail.length > 6) u.trail.shift();
      return;
    }

    // StarCraft Carrier sweeping elliptical flight arcs (calmer & readable!)
    let goalX, goalY;
    if (u.isMothership) {
      const mAng = G.time * 0.52;
      goalX = G.x + Math.cos(mAng) * 115;
      goalY = G.y + Math.sin(mAng) * 86;
    } else if (u.phase === 'return') {
      goalX = G.x + Math.cos(G.hull + u.orbitSign * 1.1) * 48;
      goalY = G.y + Math.sin(G.hull + u.orbitSign * 1.1) * 48;
      if (Math.hypot(goalX - u.x, goalY - u.y) < 52 || u.phaseTimer <= 0) {
        u.phase = 'swoop';
        u.phaseTimer = 3.0 + (i % 5) * 0.5;
        u.orbitSign = -u.orbitSign;
      }
    } else if (target) {
      const toCar = Math.atan2(u.y - target.y, u.x - target.x);
      const tangent = toCar + u.orbitSign * 1.15;
      const strafeR = u.pattern === 'sniper' ? 145 : (u.pattern === 'empPulse' || u.pattern === 'marker') ? 54 : (112 + (i % 4) * 32);
      goalX = target.x + Math.cos(tangent) * strafeR;
      goalY = target.y + Math.sin(tangent) * strafeR;
      if (u.phaseTimer <= 0) { u.phase = 'return'; u.phaseTimer = 0.85; }
    } else {
      const pAng = G.time * (0.72 + (i % 4) * 0.10) * u.orbitSign + i * 0.7;
      goalX = G.x + Math.cos(pAng) * u.orbitDist * 1.15;
      goalY = G.y + Math.sin(pAng) * u.orbitDist * 0.85;
    }

    const desired = Math.atan2(goalY - u.y, goalX - u.x);
    const diff = wrapAngle(desired - u.ang);
    const turn = (u.isMothership ? 2.2 : 3.6) * effSpeed;
    u.ang += Math.max(-turn * dt, Math.min(turn * dt, diff));
    const spd = u.speed * effSpeed;
    u.x += Math.cos(u.ang) * spd * dt;
    u.y += Math.sin(u.ang) * spd * dt;

    const dHome = Math.hypot(u.x - G.x, u.y - G.y);
    if (dHome > opRange + 220) {
      u.x = G.x + (u.x - G.x) * ((opRange + 180) / dHome);
      u.y = G.y + (u.y - G.y) * ((opRange + 180) / dHome);
    }

    u.trail.push({ x: u.x, y: u.y });
    if (u.trail.length > (u.flagshipTier >= 2 ? 6 : 4)) u.trail.shift();

    if (target && !target.dead) {
      const dT = Math.hypot(target.x - u.x, target.y - u.y);
      const fireRange = u.pattern === 'sniper' ? 540 : u.isMothership ? 460 : 275;
      if (armadaNow && dT < opRange) {
        firePattern(api, G, sw, u, target, st, km, st.armada.damage || 2.2);
      } else if (u.cd <= 0 && dT < fireRange) {
        u.cd = 0.82 + Math.random() * 0.14;
        firePattern(api, G, sw, u, target, st, km, 1);
      }
    }
  }

  function onTick({ api, G, armory, dt }) {
    if (!G || !armory || armory.weapon !== 'pistol') {
      if (G?._swarm) { G._swarm.units.clear(); G._swarm.temps.length = 0; G._swarm.beams.length = 0; if (G._swarm.orbs) G._swarm.orbs.length = 0; if (G._swarm.slashes) G._swarm.slashes.length = 0; G._swarm.activeCount = 0; }
      return;
    }
    const st = globalThis.IronPistol?.droneStats?.(armory);
    const km = globalThis.IronKeystoneCombat?.mods?.(G) || null;
    const sw = ensureState(G);
    for (const b of sw.beams) b.life -= dt;
    sw.beams = sw.beams.filter(b => b.life > 0);
    for (const sl of sw.slashes) sl.life -= dt;
    sw.slashes = sw.slashes.filter(sl => sl.life > 0);
    if (sw.orbs.length) updateOrbs(api, G, sw, dt);

    const hasKsDrone = !!(km?.ksCarrierShip || km?.ksHiveRoof || km?.ksBladeSwarm);
    if (!st || (st.units.length === 0 && !st.synergyDrone && !hasKsDrone)) {
      if (sw.units.size) sw.units.clear();
      sw.temps.length = 0;
      sw.activeCount = 0;
      return;
    }

    syncRoster(sw, G, st, km);
    for (let i = sw.temps.length - 1; i >= 0; i--) {
      sw.temps[i].tempLife -= dt;
      if (sw.temps[i].tempLife <= 0) sw.temps.splice(i, 1);
    }

    // Pistol Drone Key Part periodic triggers!
    const kt = sw.ksTimers;
    if (km?.ksAutoLaunchEvery && G.time >= kt.autoLaunch) {
      kt.autoLaunch = G.time + km.ksAutoLaunchEvery;
      spawnTemp(G, armory, km.ksAutoLaunchCount || 3, 6.5, 'interceptor', '#ffd670');
    }
    if (km?.ksKamikazeEvery && G.time >= kt.kamikaze) {
      kt.kamikaze = G.time + km.ksKamikazeEvery;
      spawnTemp(G, armory, km.ksKamikazeCount || 2, 5.5, 'kamikaze', '#ff6e4a');
    }
    if (km?.ksHiveSpawnEvery && G.time >= kt.hive) {
      kt.hive = G.time + km.ksHiveSpawnEvery;
      const pool = [['bladeOrbit', '#9cf2c2'], ['rocket', '#ff9d5c'], ['taser', '#c79dff'], ['frost', '#8ee8ff']];
      for (let k = 0; k < (km.ksHiveSpawnCount || 2); k++) {
        const [pat, col] = pool[Math.floor(Math.random() * pool.length)];
        spawnTemp(G, armory, 1, 6.5, pat, col);
      }
    }
    if (km?.ksOrbitalBarrageEvery && G.time >= kt.orbital) {
      const targets = api.enemies().filter(e => !e.dead && Math.hypot(e.x - G.x, e.y - G.y) < 580).slice(0, km.ksOrbitalCount || 5);
      if (targets.length) {
        kt.orbital = G.time + km.ksOrbitalBarrageEvery;
        const od = api.weaponDamage() * 2.2 * st.dmgMult * (1 + (km.ksDroneDmg || 0));
        for (const t of targets) {
          api.bolt({ x: t.x, y: t.y, vertical: 310, color: '#ffd670', life: 0.34, max: 0.34 });
          api.pulse(t, 102, od, '#ffd670', 'player');
        }
      }
    }
    if (km?.ksIonEvery && G.time >= kt.ion) {
      const targets = api.enemies().filter(e => !e.dead && Math.hypot(e.x - G.x, e.y - G.y) < 620).slice(0, km.ksIonCount || 3);
      if (targets.length) {
        kt.ion = G.time + km.ksIonEvery;
        const idmg = api.weaponDamage() * (km.ksIonDmg || 3.8) * st.dmgMult;
        for (const t of targets) {
          api.bolt({ x: t.x, y: t.y, vertical: 340, color: '#7ce8ff', life: 0.42, max: 0.42 });
          api.pulse(t, 125, idmg, '#7ce8ff', 'player');
          api.ring(t.x, t.y, 125, '#ffffff', 0.36);
        }
        api.shake(5);
      }
    }
    if (km?.ksDroneVortexEvery && G.time >= kt.vortex) {
      const t = api.nearest(G.x, G.y, 480);
      if (t) {
        kt.vortex = G.time + km.ksDroneVortexEvery;
        const vr = km.ksDroneVortexRadius || 185;
        api.ring(t.x, t.y, vr, '#c79dff', 0.55);
        for (const nb of api.neighbors(t, vr)) {
          const d = Math.hypot(nb.x - t.x, nb.y - t.y);
          const f = Math.min(0.82, 120 / Math.max(1, d)) * (nb.kind === 'boss' ? 0.2 : 1);
          api.move(nb, nb.x + (t.x - nb.x) * f, nb.y + (t.y - nb.y) * f, nb.r);
        }
        api.pulse(t, vr * 0.72, api.weaponDamage() * 2.0 * st.dmgMult, '#c79dff', 'player');
      }
    }

    sw.activeCount = sw.units.size + sw.temps.length;

    const overdrive = (G.time < sw.overdriveUntil) ? (1 + sw.overdriveBonus) : 1;
    const effRate = st.rateMult * (1 + (km?.ksDroneRate || 0)) * overdrive;
    const effSpeed = st.speedMult * (1 + (km?.ksDroneSpeed || 0)) * (1 + (overdrive - 1) * 0.35);

    let armadaNow = false;
    if (st.armada && G.time >= sw.armadaReady) {
      if (api.nearest(G.x, G.y, 560)) {
        sw.armadaReady = G.time + st.armada.cooldown;
        armadaNow = true;
        api.ring(G.x, G.y, 165, '#ffd670', 0.42);
      }
    }

    let i = 0;
    for (const u of sw.units.values()) updateUnit(api, G, sw, u, st, km, dt, effRate, effSpeed, armadaNow, i++);
    for (const u of sw.temps) updateUnit(api, G, sw, u, st, km, dt, effRate, effSpeed, armadaNow, i++);
  }

  function spawnTemp(G, armory, count, life = 6, pattern = 'pulseTwin', color = '#7ce8ff', figureModel = null) {
    if (!G || !armory || armory.weapon !== 'pistol' || count <= 0) return;
    const sw = ensureState(G);
    const autoModel = figureModel || (pattern === 'kamikaze' ? 'scourge' : pattern === 'bladeOrbit' ? 'haro' : pattern === 'rocket' ? 'zaku' : pattern === 'taser' ? 'probe' : pattern === 'frost' ? 'tie' : pattern === 'interceptor' ? 'interceptor' : 'xwing');
    for (let i = 0; i < count && sw.temps.length < MAX_TEMP + 4; i++) {
      const u = createUnit(G, { pattern, figureModel: autoModel, color, dmg: pattern === 'kamikaze' ? 1.4 : 0.65, rate: 1.35, crit: 0.14, splash: 88, flagshipTier: 0, isMothership: false }, sw.temps.length + i);
      u.tempLife = life;
      sw.temps.push(u);
    }
  }

  function onDash({ api, G, armory }) {
    if (!G || !armory || armory.weapon !== 'pistol') return;
    const km = globalThis.IronKeystoneCombat?.mods?.(G);
    if (!km) return;
    const sw = ensureState(G);
    if (km.ksDroneDashOverdrive) {
      sw.overdriveUntil = Math.max(sw.overdriveUntil, G.time + km.ksDroneDashOverdrive);
      sw.overdriveBonus = Math.max(sw.overdriveBonus, 1.2);
    }
    if (km.ksDroneDashSpawn) spawnTemp(G, armory, km.ksDroneDashSpawn, 6, 'interceptor', '#ffd670');
    if (km.ksDroneDashShield) G.crewShield = Math.max(G.crewShield || 0, (G.crewShield || 0) + km.ksDroneDashShield);
    if (km.ksDroneDashBomb) {
      const bd = api.weaponDamage() * km.ksDroneDashBomb;
      for (const u of sw.units.values()) api.pulse(u, 96, bd, '#ffd670', 'player');
    }
  }

  function onShot({ G, armory }) {
    if (!G || !armory || armory.weapon !== 'pistol') return;
    const st = globalThis.IronPistol?.droneStats?.(armory);
    if (!st?.overdrive) return;
    const sw = ensureState(G);
    sw.overdriveUntil = Math.max(sw.overdriveUntil, G.time + st.overdrive.duration);
    sw.overdriveBonus = Math.max(sw.overdriveBonus, st.overdrive.bonus);
  }

  function onHit({ G, armory, enemy }) {
    if (!G || !armory || armory.weapon !== 'pistol' || !enemy || enemy.dead) return;
    const sw = ensureState(G);
    sw.focusId = enemy.id;
    sw.focusUntil = G.time + 2.6;
  }

  function onReload({ G, armory }) {
    if (!G || !armory || armory.weapon !== 'pistol') return;
    const st = globalThis.IronPistol?.droneStats?.(armory);
    const km = globalThis.IronKeystoneCombat?.mods?.(G);
    if (st?.reinforce) spawnTemp(G, armory, st.reinforce.count, st.reinforce.duration || 6);
    if (km?.ksDroneDashOverdrive) {
      const sw = ensureState(G);
      sw.overdriveUntil = Math.max(sw.overdriveUntil, G.time + km.ksDroneDashOverdrive);
      sw.overdriveBonus = Math.max(sw.overdriveBonus, 1.2);
    }
    if (km?.ksDroneDashSpawn) spawnTemp(G, armory, km.ksDroneDashSpawn, 6, 'interceptor', '#ffd670');
  }

  function onKill({ G, armory }) {
    if (!G || !armory || armory.weapon !== 'pistol') return;
    const st = globalThis.IronPistol?.droneStats?.(armory);
    if (!st?.reinforce) return;
    const sw = ensureState(G);
    if (G.time < sw.reinforceReady) return;
    sw.reinforceReady = G.time + 1.8;
    spawnTemp(G, armory, Math.min(3, st.reinforce.count), st.reinforce.duration || 6);
  }

  function drawDroneBody(ctx, u, q, time) {
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.globalAlpha = 1;

    // 1) TIER 4 GIANT STARCRAFT GOLDEN PROTOSS CARRIER MOTHERSHIP FIGURE! (1.85x majestic capital ship!)
    if (u.isMothership) {
      ctx.scale(1.85, 1.85);
      ctx.save();
      ctx.rotate(time * 1.1);
      ctx.strokeStyle = '#7ce8ff';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([10, 6]);
      ctx.beginPath(); ctx.arc(0, 0, 28, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#ffd670';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, TAU); ctx.stroke();
      ctx.restore();

      ctx.rotate(u.ang);
      ctx.fillStyle = '#0e1420';
      ctx.beginPath();
      ctx.moveTo(26, 0); ctx.lineTo(11, -15); ctx.lineTo(-17, -16); ctx.lineTo(-23, -7);
      ctx.lineTo(-19, 0); ctx.lineTo(-23, 7); ctx.lineTo(-17, 16); ctx.lineTo(11, 15);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e5a93c';
      ctx.beginPath();
      ctx.moveTo(23, 0); ctx.lineTo(9, -12.5); ctx.lineTo(-15, -13.5); ctx.lineTo(-19, -5.5);
      ctx.lineTo(-16, 0); ctx.lineTo(-19, 5.5); ctx.lineTo(-15, 13.5); ctx.lineTo(9, 12.5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe588';
      ctx.fillRect(-11, -6.5, 22, 13);
      ctx.fillStyle = '#7ce8ff';
      ctx.fillRect(-7, -10.5, 11, 3);
      ctx.fillRect(-7, 7.5, 11, 3);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(2, 0, 5, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7ce8ff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      return;
    }

    // 2) TIER 3 GUNDAM NU-FIN-FUNNEL COMMANDER FLAGSHIP (2.15x large white/gold V-fin Gundam + 3 orbiting Fin Funnels!)
    if (u.flagshipTier === 3) {
      ctx.scale(2.15, 2.15);
      for (let k = 0; k < 3; k++) {
        const a = u.spin + k * TAU / 3;
        const fx = Math.cos(a) * 19, fy = Math.sin(a) * 19;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = '#111622'; ctx.fillRect(-5, -3.5, 10, 7);
        ctx.fillStyle = '#f2f4f8'; ctx.fillRect(-4, -2.5, 8, 5);
        ctx.fillStyle = '#ffd670'; ctx.fillRect(1, -2.5, 3, 5);
        ctx.restore();
      }
      ctx.fillStyle = '#101520';
      ctx.fillRect(-10, -10, 20, 20);
      ctx.fillStyle = '#eef2f6';
      ctx.fillRect(-8, -8, 16, 16);
      ctx.fillStyle = '#141a24';
      ctx.fillRect(-6, -2, 12, 4);
      ctx.fillStyle = '#ffe252';
      ctx.fillRect(-5, -1, 4, 2.5); ctx.fillRect(1, -1, 4, 2.5);
      ctx.fillStyle = '#e04248';
      ctx.fillRect(-3, 4.5, 6, 4);
      ctx.fillStyle = '#ffd670';
      ctx.beginPath();
      ctx.moveTo(0, -5); ctx.lineTo(-16, -15); ctx.lineTo(-14, -10); ctx.lineTo(0, -1);
      ctx.lineTo(14, -10); ctx.lineTo(16, -15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e04248'; ctx.fillRect(-2, -7, 4, 4);
      ctx.restore();
      return;
    }

    // 3) 2.3x-2.75x LARGE READABLE STAR WARS / STARCRAFT / GUNDAM FIGURE SILHOUETTES!
    const model = u.figureModel || (u.flagshipTier === 2 ? 'xwing' : 'interceptor');
    const s = u.flagshipTier === 2 ? 2.75 : (u.tempLife > 0 ? 1.95 : (u.flagshipTier === 1 ? 2.45 : 2.35));

    // Non-rotating front-facing character head / spherical figures (Gundam, Zaku, Haro, R2-D2, Death Star, Probe, Vessel)
    if (model === 'gundam') {
      ctx.scale(s, s);
      ctx.fillStyle = '#0e131c'; ctx.fillRect(-9, -9, 18, 18);
      ctx.fillStyle = '#eef2f6'; ctx.fillRect(-7.5, -7.5, 15, 15);
      ctx.fillStyle = '#121822'; ctx.fillRect(-5.5, -2, 11, 3.5);
      ctx.fillStyle = '#ffe252'; ctx.fillRect(-4.5, -1, 3.5, 2); ctx.fillRect(1, -1, 3.5, 2);
      ctx.fillStyle = '#e04248'; ctx.fillRect(-2.5, 4, 5, 3.5);
      ctx.fillStyle = '#ffd670';
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(-13, -13); ctx.lineTo(-11, -8); ctx.lineTo(0, -1); ctx.lineTo(11, -8); ctx.lineTo(13, -13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e04248'; ctx.fillRect(-1.5, -6, 3, 3.5);
      ctx.restore(); return;
    }
    if (model === 'zaku') {
      ctx.scale(s, s);
      ctx.fillStyle = '#0f1612'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
      ctx.fillStyle = '#6f8e56'; ctx.beginPath(); ctx.arc(0, 0, 8.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#101418'; ctx.fillRect(-7.5, -2.5, 15, 4.5);
      // Iconic sliding glowing pink Zaku Mono-Eye!
      const eyeX = Math.sin(time * 3.5 + (u.idx || 0)) * 4;
      ctx.fillStyle = '#ff5488'; ctx.beginPath(); ctx.arc(eyeX, -0.3, 2.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(eyeX - 0.8, -1.1, 1.6, 1.6);
      // Side power cables & snout
      ctx.fillStyle = '#485c38'; ctx.fillRect(-7, 4, 14, 3);
      ctx.fillStyle = '#2b3626'; ctx.fillRect(-2.5, 3.5, 5, 4.5);
      ctx.restore(); return;
    }
    if (model === 'sazabi') {
      ctx.scale(s, s);
      ctx.fillStyle = '#1a0a0d';
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(10, -4); ctx.lineTo(11, 7); ctx.lineTo(0, 10); ctx.lineTo(-11, 7); ctx.lineTo(-10, -4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d93842';
      ctx.beginPath(); ctx.moveTo(0, -9.5); ctx.lineTo(8, -3); ctx.lineTo(9, 5.5); ctx.lineTo(0, 8); ctx.lineTo(-9, 5.5); ctx.lineTo(-8, -3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd670'; ctx.fillRect(-1.5, -13, 3, 6); // Char commander horn!
      ctx.fillStyle = '#141016'; ctx.fillRect(-6.5, -1.5, 13, 4);
      ctx.fillStyle = '#6dff84'; ctx.beginPath(); ctx.arc(0, 0.5, 2.2, 0, TAU); ctx.fill(); // bright green mono-eye!
      ctx.restore(); return;
    }
    if (model === 'haro') {
      ctx.scale(s, s);
      const flap = Math.sin(u.spin * 1.4) * 3.2;
      ctx.fillStyle = '#0c1810'; ctx.beginPath(); ctx.arc(0, 0, 9.8, 0, TAU); ctx.fill();
      // Flapping green Haro ears!
      ctx.fillStyle = '#5ee870';
      ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-12, -10 + flap); ctx.lineTo(-4, -8); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(6, -4); ctx.lineTo(12, -10 + flap); ctx.lineTo(4, -8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#68f27a'; ctx.beginPath(); ctx.arc(0, 0, 8.0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#204a28'; ctx.fillRect(-7.5, 1, 15, 1.5);
      ctx.fillStyle = '#ff6b4a'; ctx.fillRect(-4.5, -3.5, 3, 3); ctx.fillRect(1.5, -3.5, 3, 3);
      ctx.restore(); return;
    }
    if (model === 'r2d2') {
      ctx.scale(s, s);
      ctx.fillStyle = '#0e1420'; ctx.fillRect(-7.5, -10, 15, 19);
      ctx.fillStyle = '#eef4fa'; ctx.fillRect(-6, -3, 12, 11); // white droid body
      ctx.fillStyle = '#c8d6e6'; ctx.beginPath(); ctx.arc(0, -3, 6.2, Math.PI, 0); ctx.fill(); // silver dome
      ctx.fillStyle = '#2a80e6';
      ctx.fillRect(-5, -7, 10, 2.5); ctx.fillRect(-4, 0, 8, 2); ctx.fillRect(-4, 3.5, 8, 2);
      ctx.fillStyle = '#ff4444'; ctx.beginPath(); ctx.arc(1.5, -5.8, 1.8, 0, TAU); ctx.fill(); // red eye
      ctx.restore(); return;
    }
    if (model === 'deathstar') {
      ctx.scale(s, s);
      ctx.fillStyle = '#0e131a'; ctx.beginPath(); ctx.arc(0, 0, 11.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#9aa6b4'; ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a323d'; ctx.fillRect(-9.5, -1, 19, 2.2); // equatorial trench!
      ctx.fillStyle = '#3a4654'; ctx.beginPath(); ctx.arc(3.5, -4, 4.2, 0, TAU); ctx.fill(); // superlaser dish
      ctx.fillStyle = '#7dff86'; ctx.beginPath(); ctx.arc(3.5, -4, 2.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(2.8, -4.7, 1.4, 1.4);
      ctx.restore(); return;
    }
    if (model === 'probe') {
      ctx.scale(s, s);
      ctx.fillStyle = '#121822';
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(9.5, 0); ctx.lineTo(5.5, 9); ctx.lineTo(-5.5, 9); ctx.lineTo(-9.5, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f0be52';
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(7.5, 0); ctx.lineTo(4, 7); ctx.lineTo(-4, 7); ctx.lineTo(-7.5, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0e1828'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7ce8ff'; ctx.beginPath(); ctx.arc(0, 0, 3.0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-1, -1, 2, 2);
      ctx.restore(); return;
    }
    if (model === 'vessel') {
      ctx.rotate(u.spin * 0.7);
      ctx.scale(s, s);
      ctx.fillStyle = '#0e1420'; ctx.beginPath(); ctx.arc(0, 0, 11.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#9db4cc'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.arc(0, 0, 8.2, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#dce8f5'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.moveTo(0, -8); ctx.lineTo(0, 8); ctx.stroke();
      ctx.fillStyle = '#c89cff'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, TAU); ctx.fill();
      ctx.restore(); return;
    }

    // Directional Flying Starfighter / Mecha-Bit Figure Silhouettes (rotated to u.ang!)
    ctx.rotate(u.ang);
    ctx.scale(s, s);

    if (model === 'xwing') {
      // STAR WARS X-WING: 4 white swept S-foil wings + red squadron stripes + sharp nose + pink engines!
      ctx.fillStyle = '#0e131c';
      ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(2, -4); ctx.lineTo(-7, -12); ctx.lineTo(-11, -10); ctx.lineTo(-8, -3); ctx.lineTo(-11, 0); ctx.lineTo(-8, 3); ctx.lineTo(-11, 10); ctx.lineTo(-7, 12); ctx.lineTo(2, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#eef4fa';
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(1, -2.5); ctx.lineTo(-6, -10.5); ctx.lineTo(-9, -9); ctx.lineTo(-5, -2.2); ctx.lineTo(-9, 0); ctx.lineTo(-5, 2.2); ctx.lineTo(-9, 9); ctx.lineTo(-6, 10.5); ctx.lineTo(1, 2.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e6424c'; ctx.fillRect(-6, -8.5, 4, 2); ctx.fillRect(-6, 6.5, 4, 2); // Red Five stripes!
      ctx.fillStyle = '#ff6b9e'; ctx.fillRect(-10, -4.5, 3, 2.2); ctx.fillRect(-10, 2.3, 3, 2.2); // glowing X-Wing engines!
      ctx.fillStyle = '#384658'; ctx.fillRect(0, -1.6, 5, 3.2); // tinted cockpit
      ctx.fillStyle = '#7ce8ff'; ctx.fillRect(-3.5, -1.2, 2.4, 2.4); // mini R2 unit!
      ctx.restore(); return;
    }
    if (model === 'tie') {
      // STAR WARS TIE FIGHTER: Twin wide dark hexagonal solar wings + central grey ball cockpit!
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(-10, -11.5, 20, 4.5); ctx.fillRect(-10, 7, 20, 4.5);
      ctx.fillStyle = '#202a38';
      ctx.fillRect(-8.5, -10.5, 17, 2.8); ctx.fillRect(-8.5, 7.7, 17, 2.8);
      ctx.fillStyle = '#8fa0b2';
      ctx.fillRect(-2, -8, 4, 16); // central strut
      ctx.fillStyle = '#0b0e14'; ctx.beginPath(); ctx.arc(0, 0, 5.8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#aebbc9'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#84ff96'; ctx.fillRect(2, -1.8, 3.2, 3.6); // green laser emitter/visor
      ctx.restore(); return;
    }
    if (model === 'falcon') {
      // STAR WARS MILLENNIUM FALCON: Round saucer + front split mandibles + blue engine arc!
      ctx.fillStyle = '#0e131c';
      ctx.beginPath(); ctx.arc(-2, 0, 10, 0, TAU); ctx.fill();
      ctx.fillRect(2, -6.5, 11, 13);
      ctx.fillStyle = '#dce2e8';
      ctx.beginPath(); ctx.arc(-2, 0, 8.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(12, -4); ctx.lineTo(12, -1.4); ctx.lineTo(2, -1.4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(2, 6); ctx.lineTo(12, 4); ctx.lineTo(12, 1.4); ctx.lineTo(2, 1.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#607080'; ctx.fillRect(1, 5.5, 7, 3.2); // side offset cockpit!
      ctx.fillStyle = '#7ce8ff'; ctx.fillRect(-10.5, -4.5, 2.6, 9); // iconic wide glowing blue thruster!
      ctx.restore(); return;
    }
    if (model === 'mutalisk') {
      // STARCRAFT ZERG MUTALISK: Flapping purple organic wings + crimson carapace + tail!
      const wf = Math.sin(time * 14 + (u.idx || 0)) * 3.5;
      ctx.fillStyle = '#180c22';
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(0, -13 + wf); ctx.lineTo(-9, -7); ctx.lineTo(-11, 0); ctx.lineTo(-9, 7); ctx.lineTo(0, 13 - wf); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a855e6';
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-1, -11 + wf); ctx.lineTo(-7, -5); ctx.lineTo(-3, 0); ctx.lineTo(-7, 5); ctx.lineTo(-1, 11 - wf); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d95370'; ctx.fillRect(-5, -3, 12, 6);
      ctx.fillStyle = '#ffe066'; ctx.fillRect(5, -2.5, 2.2, 2); ctx.fillRect(5, 0.5, 2.2, 2);
      ctx.restore(); return;
    }
    if (model === 'scourge') {
      // STARCRAFT ZERG SCOURGE: Swept violet wings + pulsing glowing orange suicide sac!
      const pulse = 1 + Math.sin(time * 16) * 0.16;
      ctx.fillStyle = '#1a0c18';
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -11); ctx.lineTo(-9, -4); ctx.lineTo(-9, 4); ctx.lineTo(-6, 11); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9c4ce0';
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -9); ctx.lineTo(-6, 0); ctx.lineTo(-5, 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff6d3b'; ctx.beginPath(); ctx.arc(-2, 0, 4.4 * pulse, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff099'; ctx.beginPath(); ctx.arc(-2, 0, 2.0 * pulse, 0, TAU); ctx.fill();
      ctx.restore(); return;
    }
    if (model === 'wraith') {
      // STARCRAFT TERRAN WRAITH: Sleek needle delta fighter + twin blue tail fins + amber canopy!
      ctx.fillStyle = '#0e1420';
      ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-5, -10); ctx.lineTo(-10, -8); ctx.lineTo(-6, 0); ctx.lineTo(-10, 8); ctx.lineTo(-5, 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#889eb4';
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-4, -8); ctx.lineTo(-8, -6); ctx.lineTo(-4, 0); ctx.lineTo(-8, 6); ctx.lineTo(-4, 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#48a4f0'; ctx.fillRect(-8, -7, 4, 2.5); ctx.fillRect(-8, 4.5, 4, 2.5);
      ctx.fillStyle = '#ffb84d'; ctx.fillRect(0, -1.6, 5, 3.2);
      ctx.restore(); return;
    }
    if (model === 'arbiter') {
      // STARCRAFT PROTOSS ARBITER: Swept golden crescent hull + glowing purple stasis core!
      ctx.fillStyle = '#14121e';
      ctx.beginPath(); ctx.moveTo(11, -7); ctx.lineTo(-1, -11); ctx.lineTo(-10, 0); ctx.lineTo(-1, 11); ctx.lineTo(11, 7); ctx.lineTo(3, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ebb648';
      ctx.beginPath(); ctx.moveTo(9, -5.5); ctx.lineTo(-1, -9); ctx.lineTo(-8, 0); ctx.lineTo(-1, 9); ctx.lineTo(9, 5.5); ctx.lineTo(1, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c88cff'; ctx.beginPath(); ctx.arc(0, 0, 3.8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, TAU); ctx.fill();
      ctx.restore(); return;
    }
    if (model === 'battlecruiser') {
      // STARCRAFT TERRAN BATTLECRUISER: Iconic T-shaped hammerhead prow + glowing Yamato core!
      ctx.fillStyle = '#0e1420';
      ctx.fillRect(-11, -7, 7, 14); ctx.fillRect(-5, -3.5, 9, 7); ctx.fillRect(2, -10.5, 10, 21);
      ctx.fillStyle = '#9cb0c4';
      ctx.fillRect(-9.5, -5.5, 5, 11); ctx.fillRect(-4.5, -2.5, 7, 5); ctx.fillRect(3.2, -9, 7.6, 18);
      ctx.fillStyle = '#dce8f4'; ctx.fillRect(5, -6, 4, 12);
      ctx.fillStyle = '#7ce8ff'; ctx.beginPath(); ctx.arc(9.5, 0, 3.0, 0, TAU); ctx.fill(); // Yamato Cannon!
      ctx.fillStyle = '#ff9d42'; ctx.fillRect(-11, -4, 2, 2.5); ctx.fillRect(-11, 1.5, 2, 2.5);
      ctx.restore(); return;
    }
    if (model === 'funnel') {
      // GUNDAM NU FIN FUNNEL: Iconic C-shaped white/black/gold psycho wing bit!
      ctx.fillStyle = '#0e131c';
      ctx.fillRect(-9, -7, 18, 14);
      ctx.fillStyle = '#eef2f8';
      ctx.fillRect(-7.5, -5.5, 15, 3.5); ctx.fillRect(-7.5, 2, 15, 3.5); ctx.fillRect(-7.5, -5.5, 4, 11);
      ctx.fillStyle = '#ffd670';
      ctx.fillRect(4.5, -5.5, 3.5, 3.5); ctx.fillRect(4.5, 2, 3.5, 3.5);
      ctx.fillStyle = '#7ce8ff'; ctx.fillRect(1, -1.6, 7, 3.2); // inner beam emitter
      ctx.restore(); return;
    }

    // Default / StarCraft Protoss Golden Interceptor diamond figure!
    ctx.fillStyle = '#111824';
    ctx.beginPath();
    ctx.moveTo(11, 0); ctx.lineTo(-4, -8.2); ctx.lineTo(-8.5, -3);
    ctx.lineTo(-5, 0); ctx.lineTo(-8.5, 3); ctx.lineTo(-4, 8.2);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = u.color || '#ffd670';
    ctx.beginPath();
    ctx.moveTo(9.2, 0); ctx.lineTo(-3.2, -6.5); ctx.lineTo(-6.2, -2);
    ctx.lineTo(-3.2, 0); ctx.lineTo(-6.2, 2); ctx.lineTo(-3.2, 6.5);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#7ce8ff';
    ctx.fillRect(-2, -1.8, 5.5, 3.6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, -1, 3, 2);
    ctx.restore();
  }

  function drawPostFog(view, G) {
    const sw = G?._swarm;
    if (!sw || (!sw.units.size && !sw.temps.length && !sw.beams.length && !sw.orbs?.length && !sw.slashes?.length)) return;
    const ctx = view.ctx;
    ctx.save();

    // 1. Gundam Beam Saber & Sazabi Crimson Charge Slash Arcs!
    for (const sl of sw.slashes || []) {
      const p = 1 - sl.life / sl.max;
      const fade = Math.max(0, 1 - p * p);
      const q = view.at(sl.x, sl.y, sl.z);
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.scale(1, 0.62);
      ctx.globalAlpha = fade * 0.42;
      ctx.strokeStyle = sl.color;
      ctx.lineWidth = 22 * (1 - p * 0.35);
      ctx.beginPath(); ctx.arc(0, 0, sl.radius * 0.68, sl.angle - 1.05, sl.angle + 1.05); ctx.stroke();
      ctx.globalAlpha = fade * 0.96;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6 * (1 - p * 0.3);
      ctx.beginPath(); ctx.arc(0, 0, sl.radius * 0.72, sl.angle - 1.0, sl.angle + 1.0); ctx.stroke();
      ctx.restore();
    }

    // 2. High-contrast twin-layer plasma / laser / superlaser beams
    for (const b of sw.beams) {
      const fade = Math.max(0, b.life / b.max);
      const p1 = view.at(b.x1, b.y1, b.z1);
      const p2 = view.at(b.x2, b.y2, 20);
      ctx.globalAlpha = fade * 0.55;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.thick * 2.2;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.globalAlpha = fade * 0.98;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, b.thick * 0.75);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }

    // 3. Visible Franchise Parody Projectiles (Zaku Bazooka Rockets, Falcon Missiles, Yamato Spheres, Mutalisk Glaive Wurms, Napalm Bombs, Stasis Orbs!)
    for (const o of sw.orbs || []) {
      if (o.trail.length >= 2) {
        for (let k = 1; k < o.trail.length; k++) {
          const a = view.at(o.trail[k - 1].x, o.trail[k - 1].y, o.trail[k - 1].z);
          const b = view.at(o.trail[k].x, o.trail[k].y, o.trail[k].z);
          ctx.globalAlpha = (k / o.trail.length) * 0.65;
          ctx.strokeStyle = (o.kind === 'bazooka' || o.kind === 'missile') ? '#d8dce2' : o.color;
          ctx.lineWidth = o.kind === 'yamato' ? 8 : (o.kind === 'bazooka' ? 6 : 4);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      const q = view.at(o.x, o.y, o.z);
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.globalAlpha = 1;
      const r = o.r || 7;
      if (o.kind === 'bazooka' || o.kind === 'missile') {
        ctx.rotate(o.ang);
        ctx.fillStyle = '#11161e'; ctx.fillRect(-r * 1.4, -r * 0.65, r * 2.8, r * 1.3);
        ctx.fillStyle = o.kind === 'bazooka' ? '#7a945e' : '#e6edf4';
        ctx.fillRect(-r * 1.1, -r * 0.45, r * 1.8, r * 0.9);
        ctx.fillStyle = '#ff5c38';
        ctx.beginPath(); ctx.moveTo(r * 1.5, 0); ctx.lineTo(r * 0.5, -r * 0.55); ctx.lineTo(r * 0.5, r * 0.55); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe878'; ctx.beginPath(); ctx.arc(-r * 1.2, 0, r * 0.48, 0, TAU); ctx.fill();
      } else if (o.kind === 'glaive') {
        // Spinning organic Zerg Glaive Wurm crescent!
        ctx.rotate((G.time || 0) * 18);
        ctx.fillStyle = '#1a0a24'; ctx.beginPath(); ctx.arc(0, 0, r + 2, 0, TAU); ctx.fill();
        ctx.fillStyle = '#c864ff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#88ff78'; ctx.beginPath(); ctx.arc(2, 0, r * 0.55, 0, TAU); ctx.fill();
      } else {
        // Yamato Cannon fireball / Proton Torpedo / Napalm Bomb / Stasis Gravity Orb!
        ctx.fillStyle = o.color;
        ctx.globalAlpha = 0.45;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.65, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#111622'; ctx.beginPath(); ctx.arc(0, 0, r + 1.5, 0, TAU); ctx.fill();
        ctx.fillStyle = o.color; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.48, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    // 4. Render all large, readable sci-fi figure drones + evolving Synergy Flagship Figures!
    const allUnits = [...sw.units.values(), ...sw.temps];
    for (const u of allUnits) {
      if (u.trail.length >= 2) {
        ctx.strokeStyle = u.color || '#7ce8ff';
        ctx.lineWidth = u.isMothership ? 5.5 : (u.flagshipTier >= 2 ? 3.8 : 2.8);
        for (let k = 1; k < u.trail.length; k++) {
          const a = view.at(u.trail[k - 1].x, u.trail[k - 1].y, u.z);
          const b = view.at(u.trail[k].x, u.trail[k].y, u.z);
          ctx.globalAlpha = (k / u.trail.length) * 0.46;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      const gnd = view.at(u.x, u.y, 2);
      ctx.globalAlpha = 0.30;
      ctx.fillStyle = '#070a0f';
      const shR = u.isMothership ? 34 : (u.flagshipTier >= 2 ? 22 : 16);
      ctx.beginPath(); ctx.ellipse(gnd.x, gnd.y, shR, shR * 0.55, 0, 0, TAU); ctx.fill();

      drawDroneBody(ctx, u, view.at(u.x, u.y, u.z), G.time || 0);
    }
    ctx.restore();
  }

  globalThis.IronDroneSwarm = { onTick, onShot, onHit, onReload, onKill, onDash, drawPostFog };
})();
