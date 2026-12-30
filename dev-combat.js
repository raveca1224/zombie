/* City playtest AI. Decisions only: the normal combat and reward handlers apply them. */
(() => {
  'use strict';

  function aim(g, enemies, armory, reach) {
    const w = g.weapon, mods = armory.modifiers(), main = armory.settings('main');
    const ks = IronKeystoneCombat.mods(g) || {};
    const scatter = w.id === 'shotgun' && !ks.sgSlug;
    const speed = w.velocity * (ks.velocityMult || 1) * (ks.gcSpeed || 1) *
      (scatter ? (ks.sgSpeedMult || 1) ** 2 :
        (ks.sgSpeedMult || 1) * g.velocity * mods.velocity * (1 + .25 * (main.range || 0)));
    const candidates = [];
    for (const e of enemies) {
      if (e.dead || e.hp <= 0 || IronFinalBoss.airborne(e)) continue;
      const dx = e.x - g.x, dy = e.y - g.y, d = Math.hypot(dx, dy) || 1;
      if (d > reach + e.r) continue;
      const vx = e.vx || 0, vy = e.vy || 0;
      const closing = ((g.vx - vx) * dx + (g.vy - vy) * dy) / d;
      // Bullets keep their launch origin. A swing travels with the vehicle.
      const lateral = (dx * vy - dy * vx) / d;
      const intercept = Math.sqrt(Math.max(0, speed * speed - lateral * lateral)) - (dx * vx + dy * vy) / d;
      if (!w.melee && (intercept <= 0 || Math.abs(lateral) >= speed)) continue;
      const delay = w.melee ? .15 : d / intercept;
      const x = dx + (vx - (w.melee ? g.vx : 0)) * delay;
      const y = dy + (vy - (w.melee ? g.vy : 0)) * delay;
      if (Math.hypot(x, y) > reach + e.r) continue;

      const phase = (e.elite || e.charge || e.roll || e.finale)?.phase;
      const attacking = phase === 'windup' || phase === 'charge' || phase === 'dash';
      const danger = e.sniper?.phase === 'aim' ? 9 : attacking || e.arming != null ? 8 :
        e.kind === 'supply' ? (e.boss ? 3 : 0) :
        e.kind === 'bomber' || e.elite || e.sniper ? 5 :
        e.kind === 'roller' || e.kind === 'boss' ? 4 : e.kind === 'beast' ? 2 : 0;
      const gap = Math.max(0, d - e.r - 32);
      const urgency = 10 / (1 + gap / Math.max(60, closing)) + (closing > 0 ? 1 : 0);
      const score = urgency + danger + (1 - d / reach) * (scatter ? 5 : 2);
      candidates.push({target:e, angle:Math.atan2(y, x), score, x, y});
    }

    // Limit group comparisons to the most urgent visible targets in a large horde.
    candidates.sort((a, b) => b.score - a.score);
    const visible = [], clear = IronBattleMaps.city.clearLine;
    const group = !ks.csFull360 && !ks.sg360 && (scatter || w.melee || main.pierce || main.explosive || ks.sgPierce);
    for (const c of candidates) {
      if (!clear(g.x, g.y, c.target.x, c.target.y, 1)) continue;
      if (!w.melee && (c.target.vx || c.target.vy) && !clear(g.x, g.y, g.x + c.x, g.y + c.y, 1)) continue;
      visible.push(c);
      if (!group || visible.length === 12) break;
    }
    if (!visible.length) return null;
    const arc = w.melee ? w.arc * (mods.fan + (ks.csArcMult || 1) - 1) :
      scatter ? w.pelletSpread * mods.fan * (ks.sgSpreadMult || 1) : .11;
    const threshold = Math.cos(Math.min(Math.PI, arc / 2));
    let best = visible[0];
    for (const c of visible) {
      let neighbors = 0;
      for (const other of visible) {
        if (other !== c && Math.cos(other.angle - c.angle) >= threshold) neighbors++;
      }
      c.score += Math.min(5, neighbors * (w.melee || scatter ? 1.8 : .7));
      if (c.score > best.score) best = c;
    }
    return {target:best.target, angle:best.angle};
  }

  // Compare previews over a full magazine cycle, including area coverage and recovery.
  function buildValue(g, model) {
    const w = g.weapon, m = model.modifiers(), s = model.settings('main'), dash = model.dashStats();
    const crit = m.crit + (g.career?.critChance || 0) + .15 * (s.critical || 0);
    const rate = g.rate * m.rate * (1 + .1 * (s.rapid || 0));
    let cadence = rate, coverage = m.range * Math.sqrt(m.fan);
    if (!w.melee) {
      const mag = model.magazineStats(0, w.capacity, w.reload, g.eventCapacity);
      cadence = w.id === 'shotgun' ? Math.min(rate, 1 / mag.reloadDuration) :
        mag.capacity / (mag.capacity / rate + mag.reloadDuration * g.eventReload);
      const pellets = (w.pellets || 1) + (s.multi || 0) + .55 * m.projectiles;
      coverage = pellets * (s.multi ? .7 : 1) * (1 + .28 * (s.pierce || 0) + .2 * (s.split || 0));
      coverage *= w.id === 'shotgun' ? Math.sqrt(m.range) : Math.sqrt(Math.max(.1, m.width) / (w.spread ? m.spread : 1));
    }
    const power = m.damage * cadence * coverage * (1 + crit) * (1 + .18 * (s.chain || 0) + .14 * (s.explosive || 0));
    const sustain = (dash.invul ? 1 : 0) + dash.invulExtra + dash.hitHeal + dash.killHeal +
      dash.postLeech + .1 * dash.endShield + (1 - dash.cooldownMult);
    return 100 * Math.log(Math.max(.01, power)) + sustain * (g.hp < .55 * g.maxHp ? 24 : 11);
  }

  function keystoneValue(g, counts, choice) {
    const k = IronKeystones.applyChoice({...g.keystone}, choice).mods;
    const hurt = 1 - g.hp / g.maxHp;
    const survival = (k.leechKills ? 1.5 : 0) + (k.overShield ? .7 : 0) + (k.hullReduction || 0) * 3 +
      (k.fortressHp || 0) / g.maxHp + (k.chronoAuraSlow || 0) + (k.ramHeal || 0) + (k.hullAegisPct || 0);
    const shots = k.sgSlug ? 1 / g.weapon.pellets : 1 + (k.sgPellets || 0) / (g.weapon.pellets || 1);
    const dps = (k.damageMult || 1) * (k.rateMult || 1) * (k.gcDamageMult || 1) * shots *
      (k.csReachMult || 1) * (k.csFull360 ? 2 : k.csArcMult || 1) * (k.infiniteAmmo ? 1.65 : 1);
    const elements = (counts.shock || 0) + (counts.chill || 0) + (counts.burn || 0);
    const synergy = (k.ksDroneDmg || 0) * (1 + (counts.drone || 0)) +
      (k.crewDmgMult || 0) * Math.min(2, (counts.crew || 0) / 3) +
      (k.statusMult || 0) * Math.min(2, elements / 4) + (k.blastMult || 0) * Math.min(1, (counts.explosion || 0) / 3);
    const crowd = (k.bonusBounce || 0) * .3 + (k.sgTeslaChain || 0) * .2 + (k.sgPierce || 0) * .15 +
      (k.hullOrbitSaws || 0) * .3 + (k.hullArcCount || 0) * .4 + (k.sgFlakDmg || 0) + (k.echoPower || 0) +
      (k.sgCryoShards || 0) * .1 + (k.sgBurnField ? .65 : 0) + (k.dashEndNova ? .7 : 0);
    return dps + crowd + synergy + survival * (.8 + 2 * hurt) + (k.moveBonus || 0) * 2;
  }

  function choose(g, armory, choices, kind) {
    if (!choices?.length) return -1;
    const before = armory.synergies().counts, weapon = g.weapon.id;
    const current = kind === 'keystone' ? 0 : buildValue(g, armory);
    const tags = IronSynergy.tagsForWeapon(weapon);
    function score(c) {
      if (kind === 'keystone') return keystoneValue(g, before, c);
      if (c.kind === 'crew') return 8;
      if (c.kind === 'tuning') {
        const key = c.key || c.id;
        return {hull:6 + 30 * (1 - g.hp / g.maxHp), damage:8, power:7, rate:6,
          reload:5, capacity:4, spread:3, width:5, velocity:g.weapon.melee ? 0 : 2}[key] || 0;
      }
      const place = c.kind === 'part' ? c : armory.rewardPlacement(c.id, c.slot);
      if (!place) return -Infinity;
      const rank = c.rank || (place.kind === 'equipped' ? armory.level(c.id, place.slot) + 1 : 1);
      const preview = armory.preview(place.slot, c.id, rank), after = preview.synergies().counts;
      const gains = IronSynergy.earnedSteps(before, after, weapon);
      const losses = IronSynergy.earnedSteps(after, before, weapon);
      let value = buildValue(g, preview) - current + 24 * (gains.length - losses.length);
      for (const id of IronSynergy.of(c.id)) {
        if (!tags[id]) continue;
        const next = IronSynergy.nextStep(tags[id], after[id] || 0);
        if (next) value += 9 / (next.count - (after[id] || 0));
      }
      return value + ({rare:3, epic:6, legendary:10}[IronArmory.PARTS[c.id].rarity] || 0);
    }
    let index = 0, best = -Infinity;
    choices.forEach((choice, i) => {
      const value = score(choice);
      if (value > best) { best = value; index = i; }
    });
    return index;
  }

  globalThis.IronDevCombat = {aim, choose};
})();
