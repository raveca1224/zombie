/* Plan only when the developer driver changes goals or needs to recover. */
(() => {
  'use strict';

  // city-map.js uses 1100 x 1000 blocks. Wrecks sit on the east/south
  // shoulders, so drive just west/north of the street centre lines.
  const U = 1100, V = 1000, LANE_U = 451, LANE_V = 425;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function streets(step, offset, limit, start, end, detour) {
    const lines = new Set([start, end]);
    for (let n = -Math.ceil(limit / step); n <= Math.ceil(limit / step); n++) {
      lines.add(n * step + offset);
    }
    // A blocked alley may need an extra turn before joining the road.
    if (detour) {
      for (const p of [start, end]) {
        const centre = Math.round(p / step) * step;
        for (const d of [-300, -160, 0, 160, 300]) lines.add(centre + d);
        lines.add(p - 85);
        lines.add(p + 85);
      }
    }
    return [...lines].sort((a, b) => a - b);
  }

  function search(city, start, end, detour) {
    const a = city.local(start.x, start.y), b = city.local(end.x, end.y);
    const us = streets(U, LANE_U, city.MAX_HALF_U, a.u, b.u, detour);
    const vs = streets(V, LANE_V, city.MAX_HALF_V + 3000, a.v, b.v, detour);
    const radius = detour ? 42 : 60;
    const best = new Float64Array(us.length * vs.length).fill(Infinity);
    const queue = [];

    function visit(i, j, prev) {
      const u = us[i], v = vs[j];
      if (u === undefined || v === undefined) return;
      const key = i * vs.length + j;
      const horizontal = prev && prev.j === j;
      const turn = prev?.prev && horizontal !== prev.horizontal;
      const cost = prev ? prev.cost + Math.abs(u - prev.u) + Math.abs(v - prev.v) + (turn ? 60 : 0) : 0;
      if (cost >= best[key]) return;
      const point = city.world(u, v);
      if (prev) {
        // The perimeter bends between intersections. Check the middle too.
        const midU = (prev.u + u) / 2, midV = (prev.v + v) / 2;
        if (midU < city.leftEdge(midV) + radius || midU > city.rightEdge(midV) - radius ||
            midV < city.topEdge(midU) + radius || midV > city.bottomEdge(midU) - radius) return;
        // The city's swept hull handles both buildings and wrecks. Never
        // pass the vehicle or a saved waypoint as its mutable actor.
        if (city.move({ ...prev.point }, point.x, point.y, radius)) return;
      }
      best[key] = cost;
      const score = cost + 1.05 * (Math.abs(u - b.u) + Math.abs(v - b.v));
      let lo = 0, hi = queue.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (queue[mid].score > score) lo = mid + 1;
        else hi = mid;
      }
      queue.splice(lo, 0, { key, i, j, u, v, point, prev, horizontal, cost, score });
    }

    visit(us.indexOf(a.u), vs.indexOf(a.v), null);
    // A destination behind a wreck can be disconnected on the coarse
    // grid. Try the local alley lines before exploring the whole city.
    let remaining = detour ? best.length : 500;
    while (queue.length && remaining > 0) {
      const node = queue.pop();
      if (node.cost !== best[node.key]) continue;
      remaining--;
      if (node.u === b.u && node.v === b.v) {
        const turns = [node.point];
        for (let p = node; p.prev?.prev; p = p.prev) {
          if (p.horizontal !== p.prev.horizontal) turns.push(p.prev.point);
        }
        return turns.reverse();
      }
      visit(node.i + 1, node.j, node);
      visit(node.i - 1, node.j, node);
      visit(node.i, node.j + 1, node);
      visit(node.i, node.j - 1, node);
    }
    return null;
  }

  function plan(g, target) {
    const city = IronBattleMaps.city;
    const goal = { x: target.x, y: target.y };
    const gate = city.checkExtraction(goal.x, goal.y);
    let approach = goal;
    if (gate) {
      // openPoint clamps to the perimeter. Route to the inside of the
      // opening first, then drive straight through to the requested goal.
      const du = gate.dir === 'east' ? 1 : 0;
      const dv = gate.dir === 'north' ? -1 : gate.dir === 'south' ? 1 : 0;
      approach = city.world(gate.u - du * 240, gate.v - dv * 240);
      if (distance(g, approach) < 120) return [goal];
    }
    for (const detour of [false, true]) {
      // The actual hull radius is 42. Allow a car touching a wall to
      // leave it, and approach small loot that may rest against a wall.
      const clearance = detour ? 38 : 56;
      const start = city.openPoint(g.x, g.y, clearance);
      const end = city.openPoint(approach.x, approach.y, clearance);
      const route = search(city, start, end, detour);
      if (!route) continue;
      if (distance(g, start) > 1) route.unshift(start);
      if (distance(route.at(-1), goal) > 1) route.push(goal);
      else route[route.length - 1] = goal;
      return route;
    }
    return [];
  }

  globalThis.IronDevRoute = { plan };
})();
