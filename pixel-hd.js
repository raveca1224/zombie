/* SNK Metal Slug / Neo Geo High-Density Pixel-Art Raster Engine (IronPixelHD)
 * - True integer pixel-buffer rasterizer (offscreen Canvas -> cached pixelated PNG dataURL)
 * - 12-stop hue-shifted military palettes, 4x4 Bayer dithering, cylindrical 3D lighting,
 *   machined bevels, rivets, vents, knurling, weathering, glass optics, and Sel-Out ink outlines.
 * - Full high-density blueprints for Rifle/Pistol bases, all 96 attachments, dynamic 4-part
 *   cartridges, grenade rounds, and all 9 Key Parts (키 파츠).
 */
(() => {
  'use strict';

  // Classic SNK 16-bit 2x2 checkerboard dithering + authentic Metal Slug pixel scale (~112x38 rifle core)
  const BAYER2 = [
    [0, 2],
    [3, 1]
  ];
  const METAL_SLUG_SCALE = 0.56;

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    const c = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }
  function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function makeRamp(stopsHex) {
    const rgbs = stopsHex.map(hexToRgb);
    return {
      stops: rgbs,
      at(t) {
        const clamped = Math.max(0, Math.min(1, t));
        const idx = Math.min(rgbs.length - 1, Math.round(clamped * (rgbs.length - 1)));
        return rgbs[idx];
      },
      dither(t, x, y) {
        const clamped = Math.max(0, Math.min(1, t));
        const pos = clamped * (rgbs.length - 1);
        const i = Math.min(rgbs.length - 2, Math.floor(pos));
        const frac = pos - i;
        // Crisp SNK 16-bit solid clusters with narrow classic 2x2 checkerboard seam only near mid-transitions
        if (frac < 0.34) return rgbs[i];
        if (frac > 0.66) return rgbs[i + 1];
        const thresh = (BAYER2[y & 1][x & 1] + 0.5) / 4;
        return rgbs[frac > thresh ? i + 1 : i];
      }
    };
  }

  // Strict 2-Bit (4-Color per Material) Retro Post-Apocalyptic Palettes (NES / GBC / Pico-8 bold 4-tone clusters!)
  const RAMPS = {
    steel:     makeRamp(['#12161c', '#2d3640', '#586470', '#96a0a6']),
    darkSteel: makeRamp(['#0a0d12', '#1c222a', '#38424d', '#68737d']),
    chrome:    makeRamp(['#1a2026', '#465059', '#7d8890', '#bec4c0']),
    rust:      makeRamp(['#261008', '#592410', '#8f3f1c', '#bd6832']),
    olive:     makeRamp(['#141c12', '#303e28', '#566945', '#90a076']),
    tan:       makeRamp(['#241c14', '#50402e', '#867054', '#c2b08e']),
    wood:      makeRamp(['#1f1008', '#4a2816', '#7d4a2a', '#b88456']),
    brass:     makeRamp(['#2e1b08', '#6b4514', '#a87a28', '#dec06a']),
    copper:    makeRamp(['#2b1209', '#642c16', '#a0522c', '#d19266']),
    crimson:   makeRamp(['#2e0b0f', '#6b1a22', '#ab3238', '#db7c74']),
    orange:    makeRamp(['#331408', '#753412', '#bd5e22', '#e4ae5e']),
    cryo:      makeRamp(['#0c1c2e', '#1e4670', '#3882ad', '#9cd2e4']),
    arc:       makeRamp(['#1d0f33', '#48267d', '#844ec9', '#d2b2f0']),
    toxic:     makeRamp(['#0f2213', '#24542c', '#488d4c', '#9ecc92']),
    rubber:    makeRamp(['#0a0c10', '#1a1e26', '#303744', '#545e6c']),
    white:     makeRamp(['#2a2e34', '#5c6266', '#949894', '#ccc8bc']),
    tape:      makeRamp(['#303437', '#5e6466', '#8d9290', '#bec2ba'])
  };

  function customRamp(hex) {
    const base = hexToRgb(hex);
    const g = base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11;
    const m = mixRgb(base, [g * 0.94, g * 0.91, g * 0.85], 0.22);
    const dk = [m[0] * 0.22, m[1] * 0.21, m[2] * 0.24];
    const sh = [m[0] * 0.56, m[1] * 0.54, m[2] * 0.56];
    const hi = mixRgb(m, [224, 216, 200], 0.45);
    return makeRamp([rgbToHex(...dk), rgbToHex(...sh), rgbToHex(...m), rgbToHex(...hi)]);
  }

  function skinRamp(skin) {
    const lk = skin?.look;
    if (!lk) return RAMPS.tan;
    const key = 'skin4_' + skin.id;
    if (!RAMPS[key]) {
      const mute = rgb => {
        const g = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
        return mixRgb(rgb, [g * 0.88, g * 0.84, g * 0.78], 0.32);
      };
      const p = mute(hexToRgb(lk.panel || '#3b4859'));
      const m = mute(hexToRgb(lk.metal || '#7e8ea3'));
      const t = mute(hexToRgb(lk.trim || '#b8c4bc'));
      RAMPS[key] = makeRamp([
        rgbToHex(p[0] * 0.34, p[1] * 0.32, p[2] * 0.36),
        rgbToHex(...p),
        rgbToHex(...m),
        rgbToHex(Math.min(204, t[0] * 0.96), Math.min(200, t[1] * 0.94), Math.min(192, t[2] * 0.90))
      ]);
    }
    return RAMPS[key];
  }

  function hash2(x, y) {
    let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  // Integer Pixel Buffer with Metal Slug 3D shading, dithering, weathering, and Sel-Out ink
  class PixelCanvas {
    constructor(w, h) {
      this.origW = Math.ceil(w);
      this.origH = Math.ceil(h);
      this.w = this.origW;
      this.h = this.origH;
      this.data = new Uint8ClampedArray(this.w * this.h * 4);
    }

    inBounds(x, y) { return x >= 0 && x < this.w && y >= 0 && y < this.h; }

    px(x, y, rgb, alpha = 255) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || x >= this.w || y < 0 || y >= this.h) return;
      const idx = (y * this.w + x) * 4;
      if (alpha >= 255 || this.data[idx + 3] === 0) {
        this.data[idx] = rgb[0];
        this.data[idx + 1] = rgb[1];
        this.data[idx + 2] = rgb[2];
        this.data[idx + 3] = alpha;
      } else {
        const a = alpha / 255;
        this.data[idx] = this.data[idx] * (1 - a) + rgb[0] * a;
        this.data[idx + 1] = this.data[idx + 1] * (1 - a) + rgb[1] * a;
        this.data[idx + 2] = this.data[idx + 2] * (1 - a) + rgb[2] * a;
        this.data[idx + 3] = Math.min(255, this.data[idx + 3] + alpha);
      }
    }

    clear(x, y) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || x >= this.w || y < 0 || y >= this.h) return;
      this.data[(y * this.w + x) * 4 + 3] = 0;
    }

    has(x, y) {
      if (x < 0 || x >= this.w || y < 0 || y >= this.h) return false;
      return this.data[(y * this.w + x) * 4 + 3] > 20;
    }

    getRgb(x, y) {
      const i = (y * this.w + x) * 4;
      return [this.data[i], this.data[i + 1], this.data[i + 2]];
    }

    rect(x, y, w, h, rgb, alpha = 255) {
      const x0 = Math.round(x), y0 = Math.round(y), x1 = Math.round(x + w), y1 = Math.round(y + h);
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) this.px(xx, yy, rgb, alpha);
    }

    // Horizontal 3D Cylinder (barrels, tubes, scopes, grenades, cartridges)
    cylH(x, y, w, h, ramp, { gloss = 0.24, ribs = 0, ribDark = 0.28, weather = 0, chamfer = 0 } = {}) {
      const x0 = Math.round(x), y0 = Math.round(y), iw = Math.round(w), ih = Math.round(h);
      if (iw <= 0 || ih <= 0) return;
      for (let dy = 0; dy < ih; dy++) {
        const ny = ((dy + 0.5) / ih) * 2 - 1; // -1 top .. +1 bottom
        // Cylindrical normal lit from top-left (-0.3, -0.95)
        const cyl = Math.cos((ny + 0.34) * Math.PI * 0.52);
        let shade = Math.max(0.06, Math.min(0.96, 0.14 + cyl * 0.72));
        if (Math.abs(ny + 0.44) < gloss && ih >= 5) shade = Math.min(1, shade + 0.22);
        if (dy === 0) shade = Math.min(0.95, shade + 0.12);
        if (dy === ih - 1) shade = Math.max(0.04, shade - 0.22);
        for (let dx = 0; dx < iw; dx++) {
          if (chamfer && ((dx === 0 || dx === iw - 1) && (dy === 0 || dy === ih - 1))) continue;
          let s = shade;
          if (dx === 0) s = Math.min(0.96, s + 0.1);
          if (dx === iw - 1) s = Math.max(0.04, s - 0.14);
          if (ribs > 0 && (dx % ribs === 0)) s = Math.max(0.05, s - ribDark);
          if (weather && hash2(x0 + dx, y0 + dy) < weather) s += (hash2(dx * 3, dy * 7) - 0.5) * 0.18;
          this.px(x0 + dx, y0 + dy, ramp.dither(s, x0 + dx, y0 + dy));
        }
      }
    }

    // Vertical 3D Cylinder (magazines, grips, canisters, pistons, shells)
    cylV(x, y, w, h, ramp, { gloss = 0.22, rings = 0, chamfer = 0 } = {}) {
      const x0 = Math.round(x), y0 = Math.round(y), iw = Math.round(w), ih = Math.round(h);
      if (iw <= 0 || ih <= 0) return;
      for (let dy = 0; dy < ih; dy++) {
        for (let dx = 0; dx < iw; dx++) {
          if (chamfer && ((dx === 0 || dx === iw - 1) && (dy === 0 || dy === ih - 1))) continue;
          const nx = ((dx + 0.5) / iw) * 2 - 1;
          const cyl = Math.cos((nx + 0.34) * Math.PI * 0.52);
          let s = Math.max(0.06, Math.min(0.96, 0.14 + cyl * 0.72));
          if (Math.abs(nx + 0.42) < gloss && iw >= 5) s = Math.min(1, s + 0.2);
          if (dy === 0) s = Math.min(0.96, s + 0.15);
          if (dy === ih - 1) s = Math.max(0.04, s - 0.2);
          if (rings > 0 && (dy % rings === 0)) s = Math.max(0.05, s - 0.24);
          this.px(x0 + dx, y0 + dy, ramp.dither(s, x0 + dx, y0 + dy));
        }
      }
    }

    // Machined Metal Slug Armor Plate Box with Bevel, Dithering, Rivets, Hazard Stripes & Weathering
    box3D(x, y, w, h, ramp, { bevel = true, rivets = false, hazard = false, knurl = false, chamfer = 0, weather = 0, bright = 0 } = {}) {
      const x0 = Math.round(x), y0 = Math.round(y), iw = Math.round(w), ih = Math.round(h);
      if (iw <= 0 || ih <= 0) return;
      for (let dy = 0; dy < ih; dy++) {
        const fy = ih > 1 ? dy / (ih - 1) : 0.5;
        for (let dx = 0; dx < iw; dx++) {
          if (chamfer > 0) {
            const c = chamfer;
            if ((dx + dy < c) || (iw - 1 - dx + dy < c) || (dx + ih - 1 - dy < c) || (iw - 1 - dx + ih - 1 - dy < c)) continue;
          }
          const fx = iw > 1 ? dx / (iw - 1) : 0.5;
          let s = 0.76 - fy * 0.44 - fx * 0.08 + bright;
          if (bevel) {
            if (dy === 0) s = Math.min(0.98, s + 0.22);
            else if (dy === 1 && ih >= 6) s = Math.min(0.92, s + 0.08);
            else if (dy === ih - 1) s = Math.max(0.04, s - 0.28);
            if (dx === 0 && dy > 0 && dy < ih - 1) s = Math.min(0.92, s + 0.14);
            else if (dx === iw - 1 && dy > 0) s = Math.max(0.04, s - 0.2);
          }
          if (knurl && dy > 1 && dy < ih - 2 && dx > 1 && dx < iw - 2) {
            if (((dx + dy) & 3) === 0 || ((dx - dy + 100) & 3) === 0) s -= 0.18;
          }
          if (weather && dy > 1 && dy < ih - 2 && hash2(x0 + dx, y0 + dy) < weather) {
            s += (hash2(dx * 11, dy * 17) - 0.5) * 0.16;
          }
          let r = ramp;
          if (hazard && dy > 1 && dy < ih - 2 && dx > 1 && dx < iw - 2) {
            const stripe = ((dx + dy) >> 2) & 1;
            r = stripe ? RAMPS.brass : RAMPS.rubber;
            s = stripe ? 0.78 - fy * 0.25 : 0.35 - fy * 0.15;
          }
          this.px(x0 + dx, y0 + dy, r.dither(s, x0 + dx, y0 + dy));
        }
      }
      if (rivets && iw >= 10 && ih >= 8) {
        const inset = Math.min(3, Math.floor(Math.min(iw, ih) / 4));
        this.rivet(x0 + inset, y0 + inset, ramp);
        this.rivet(x0 + iw - 1 - inset, y0 + inset, ramp);
        this.rivet(x0 + inset, y0 + ih - 1 - inset, ramp);
        this.rivet(x0 + iw - 1 - inset, y0 + ih - 1 - inset, ramp);
      }
    }

    // Filled shaded polygon (for angled receivers, blades, megaphones, angled grips, stocks)
    poly(pts, ramp, { bevel = true, bright = 0, grain = false } = {}) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const [px, py] of pts) {
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (py < minY) minY = py; if (py > maxY) maxY = py;
      }
      const x0 = Math.floor(minX), x1 = Math.ceil(maxX), y0 = Math.floor(minY), y1 = Math.ceil(maxY);
      const mask = new Uint8Array((x1 - x0 + 1) * (y1 - y0 + 1));
      const mw = x1 - x0 + 1;
      for (let y = y0; y <= y1; y++) {
        const nodes = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if ((yi <= y + 0.5 && yj > y + 0.5) || (yj <= y + 0.5 && yi > y + 0.5)) {
            nodes.push(xi + ((y + 0.5 - yi) / (yj - yi)) * (xj - xi));
          }
        }
        nodes.sort((a, b) => a - b);
        for (let k = 0; k < nodes.length - 1; k += 2) {
          const sx = Math.max(x0, Math.round(nodes[k])), ex = Math.min(x1, Math.round(nodes[k + 1]));
          for (let x = sx; x <= ex; x++) mask[(y - y0) * mw + (x - x0)] = 1;
        }
      }
      const hSpan = Math.max(1, y1 - y0);
      for (let y = y0; y <= y1; y++) {
        const fy = (y - y0) / hSpan;
        for (let x = x0; x <= x1; x++) {
          if (!mask[(y - y0) * mw + (x - x0)]) continue;
          let s = 0.78 - fy * 0.48 + bright;
          if (bevel) {
            const up = y > y0 && mask[(y - 1 - y0) * mw + (x - x0)];
            const dn = y < y1 && mask[(y + 1 - y0) * mw + (x - x0)];
            const lf = x > x0 && mask[(y - y0) * mw + (x - 1 - x0)];
            const rt = x < x1 && mask[(y - y0) * mw + (x + 1 - x0)];
            if (!up) s += 0.22;
            if (!dn) s -= 0.24;
            if (!lf && up) s += 0.1;
            if (!rt && dn) s -= 0.14;
          }
          if (grain) s += Math.sin(x * 0.22 + Math.sin(y * 0.35) * 1.4) * 0.08;
          this.px(x, y, Array.isArray(ramp) ? ramp : ramp.dither(s, x, y));
        }
      }
    }

    // 3D Spherical / Drum Disc with top-left specular highlight & Bayer dithering
    disc(cx, cy, r, ramp, { hollow = 0, flat = false, bright = 0 } = {}) {
      const x0 = Math.floor(cx - r), x1 = Math.ceil(cx + r);
      const y0 = Math.floor(cy - r), y1 = Math.ceil(cy + r);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const dx = (x - cx) / Math.max(1, r), dy = (y - cy) / Math.max(1, r);
          const d2 = dx * dx + dy * dy;
          if (d2 > 1 || (hollow > 0 && d2 < (hollow / r) ** 2)) continue;
          let s;
          if (flat) {
            s = 0.68 - dy * 0.28 - dx * 0.1 + bright;
          } else {
            const nz = Math.sqrt(Math.max(0, 1 - d2));
            const ndl = Math.max(0, -dx * 0.42 - dy * 0.56 + nz * 0.71);
            s = 0.12 + ndl * 0.84 + bright;
            if (ndl > 0.92) s = 1;
          }
          this.px(x, y, Array.isArray(ramp) ? ramp : ramp.dither(s, x, y));
        }
      }
    }

    // Pixel-exact Bresenham line
    line(x0, y0, x1, y1, rgb, thick = 1) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      const r0 = Math.floor((thick - 1) / 2), r1 = Math.ceil((thick - 1) / 2);
      while (true) {
        if (thick <= 1) this.px(x0, y0, rgb);
        else for (let oy = -r0; oy <= r1; oy++) for (let ox = -r0; ox <= r1; ox++) this.px(x0 + ox, y0 + oy, rgb);
        if (x0 === x1 && y0 === y1) break;
        const e2 = err * 2;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
      }
    }

    rivet(x, y, ramp = RAMPS.steel) {
      this.px(x, y, ramp.at(0.14));
      this.px(x - 1, y - 1, ramp.at(0.88));
      this.px(x, y - 1, ramp.at(0.65));
      this.px(x + 1, y + 1, ramp.at(0.24));
    }

    bolt(cx, cy, r = 2, ramp = RAMPS.steel) {
      this.disc(cx, cy, r, ramp);
      this.line(cx - r + 1, cy, cx + r - 1, cy, ramp.at(0.12));
    }

    picatinny(x, y, w, h = 4, step = 6, ramp = RAMPS.steel) {
      this.rect(x, y + h - 2, w, 2, ramp.at(0.32));
      for (let tx = x; tx + 3 <= x + w; tx += step) {
        const tw = Math.min(4, x + w - tx);
        this.rect(tx, y, tw, 1, ramp.at(0.92));
        this.rect(tx, y + 1, tw, Math.max(1, h - 2), ramp.at(0.56));
        this.rect(tx + tw, y + 1, Math.min(step - tw, x + w - tx - tw), Math.max(1, h - 2), ramp.at(0.1));
      }
    }

    vents(x, y, count, vw, vh, gap, tilt = 0) {
      for (let i = 0; i < count; i++) {
        const vx = x + i * (vw + gap);
        for (let dy = 0; dy < vh; dy++) {
          const shift = Math.round(dy * tilt);
          this.rect(vx + shift, y + dy, vw, 1, dy === 0 ? RAMPS.darkSteel.at(0.05) : RAMPS.darkSteel.at(0.14));
          this.px(vx + shift + vw, y + dy, RAMPS.steel.at(0.75));
        }
        this.rect(vx + Math.round(vh * tilt), y + vh, vw, 1, RAMPS.steel.at(0.82));
      }
    }

    glassLens(x, y, w, h, ramp = RAMPS.cryo) {
      this.box3D(x, y, w, h, ramp, { bevel: false, weather: 0 });
      // Dark concave depth on bottom-right, glowing reflection streak on top-left
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          const fx = dx / Math.max(1, w - 1), fy = dy / Math.max(1, h - 1);
          let s = 0.22 + (1 - fx * 0.65 - fy * 0.65) * 0.58;
          if (Math.abs((dx - dy) - Math.floor(w * 0.15)) <= 1 && dy < h * 0.72) s = 0.96;
          this.px(x + dx, y + dy, ramp.dither(s, x + dx, y + dy));
        }
      }
      if (w >= 4 && h >= 4) {
        this.px(x + 1, y + 1, [255, 255, 255]);
        this.px(x + 2, y + 1, [255, 255, 255]);
      }
    }

    glowLED(cx, cy, ramp = RAMPS.crimson, r = 2) {
      this.disc(cx, cy, r + 1, RAMPS.darkSteel, { flat: true });
      this.disc(cx, cy, r, ramp, { bright: 0.18 });
      this.px(cx - 1, cy - 1, [255, 255, 255]);
    }

    flame(x, y, len, h, dir = 1) {
      for (let i = 0; i < len; i++) {
        const f = i / Math.max(1, len - 1);
        const half = Math.max(1, Math.round((1 - f * 0.85) * (h / 2) + Math.sin(i * 0.9) * 1.1));
        const px = dir > 0 ? x + i : x - i;
        for (let dy = -half; dy <= half; dy++) {
          const core = 1 - Math.abs(dy) / Math.max(1, half);
          const ramp = f > 0.65 ? RAMPS.crimson : RAMPS.orange;
          const s = Math.min(1, core * 0.85 + (1 - f) * 0.4);
          this.px(px, y + dy, ramp.dither(s, px, y + dy));
        }
      }
    }

    spark(cx, cy, r = 4, ramp = RAMPS.brass) {
      this.line(cx - r, cy, cx + r, cy, ramp.at(0.95));
      this.line(cx, cy - r, cx, cy + r, ramp.at(0.95));
      const d = Math.max(1, Math.round(r * 0.55));
      this.line(cx - d, cy - d, cx + d, cy + d, ramp.at(0.7));
      this.line(cx - d, cy + d, cx + d, cy - d, ramp.at(0.7));
      this.px(cx, cy, [255, 255, 255]);
    }

    coil(x, y, w, h, turns = 5, ramp = RAMPS.steel) {
      const step = w / turns;
      for (let i = 0; i < turns; i++) {
        const sx = x + i * step;
        this.line(sx, y + h, sx + step * 0.55, y, ramp.at(0.85), 2);
        this.line(sx + step * 0.55, y, sx + step, y + h, ramp.at(0.32), 2);
      }
    }

    // Scrapyard Kitbashing Fasteners: Silver Duct Tape, X-Tape, Zip-Ties, Hose Clamps & Loose Wires!
    ductTape(x, y, w, h) {
      const x0 = Math.round(x), y0 = Math.round(y), iw = Math.round(w), ih = Math.round(h);
      this.box3D(x0, y0, iw, ih, RAMPS.tape, { bevel: true, weather: 0 });
      // Subtle diagonal tape crinkle sheen + jagged torn edges
      if (iw >= 5 && ih >= 5) {
        this.line(x0 + 1, y0 + 2, x0 + iw - 2, y0 + ih - 3, RAMPS.tape.at(0.95), 1);
        this.px(x0, y0, RAMPS.tape.at(0.3));
        this.px(x0 + iw - 1, y0 + ih - 1, RAMPS.tape.at(0.3));
      }
    }

    tapeX(cx, cy, r = 9, thick = 4) {
      this.line(cx - r, cy - r, cx + r, cy + r, RAMPS.tape.at(0.75), thick);
      this.line(cx - r, cy - r, cx + r, cy + r, RAMPS.tape.at(0.95), Math.max(1, thick - 2));
      this.line(cx - r, cy + r, cx + r, cy - r, RAMPS.tape.at(0.75), thick);
      this.line(cx - r, cy + r, cx + r, cy - r, RAMPS.tape.at(0.95), Math.max(1, thick - 2));
    }

    zipTie(x, y, h, tail = true) {
      this.box3D(x, y, 4, h, RAMPS.rubber, { bevel: false });
      this.box3D(x - 1, y - 2, 6, 5, RAMPS.darkSteel, { bevel: true });
      if (tail) this.line(x + 2, y - 2, x + 7, y - 7, RAMPS.rubber.at(0.55), 2);
    }

    hoseClamp(x, y, h) {
      this.cylV(x, y, 5, h, RAMPS.chrome);
      for (let yy = y + 2; yy < y + h - 2; yy += 4) this.rect(x + 1, yy, 3, 2, RAMPS.darkSteel.at(0.2));
      this.box3D(x - 1, y - 3, 7, 5, RAMPS.brass);
    }

    wire(x0, y0, mx, my, x1, y1, ramp = RAMPS.crimson) {
      this.line(x0, y0, mx, my, ramp.at(0.75), 2);
      this.line(mx, my, x1, y1, ramp.at(0.75), 2);
      this.line(x0, y0 - 1, mx, my - 1, ramp.at(0.95), 1);
    }

    // Crunch down to authentic SNK Neo Geo Metal Slug pixel density (~0.56x) + post-apocalyptic rust/grime/scorch + 1px dark ink!
    finishOutline(inkStrength = 0.9, opts = null) {
      const rustAmt = opts?.rust ?? 0.28;
      const grimeAmt = opts?.grime ?? 0.24;
      const scorchRight = opts?.scorchRight ?? 0;
      const seed = (opts?.seed ?? (this.origW * 31 + this.origH * 17)) | 0;
      const s = METAL_SLUG_SCALE;
      const nw = Math.max(8, Math.round(this.w * s));
      const nh = Math.max(8, Math.round(this.h * s));
      const nd = new Uint8ClampedArray(nw * nh * 4);

      for (let ny = 0; ny < nh; ny++) {
        const sy = Math.min(this.h - 1, Math.floor((ny + 0.5) / s));
        for (let nx = 0; nx < nw; nx++) {
          const sx = Math.min(this.w - 1, Math.floor((nx + 0.5) / s));
          if (!this.has(sx, sy)) continue;
          // Preserve ONLY tiny glowing sparks/LEDs (lum > 246), never wash metal into bright white!
          let best = this.getRgb(sx, sy);
          let bestLum = best[0] * 0.3 + best[1] * 0.59 + best[2] * 0.11;
          for (let oy = 0; oy <= 1; oy++) {
            for (let ox = 0; ox <= 1; ox++) {
              const px = sx + ox, py = sy + oy;
              if (!this.has(px, py)) continue;
              const rgb = this.getRgb(px, py);
              const lum = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
              if (lum > 246 && lum > bestLum) { best = rgb; bestLum = lum; }
            }
          }
          const idx = (ny * nw + nx) * 4;
          nd[idx] = best[0]; nd[idx + 1] = best[1]; nd[idx + 2] = best[2]; nd[idx + 3] = 255;
        }
      }

      this.w = nw;
      this.h = nh;
      this.data = nd;

      // Discrete 2-Bit (4-Color) Retro Weathering: crisp snapped rust pixels & stepped soot (zero blurry color bloat!)
      if (rustAmt > 0 || grimeAmt > 0 || scorchRight > 0) {
        const rustTones = RAMPS.rust.stops;
        for (let y = 0; y < nh; y++) {
          const fy = y / Math.max(1, nh - 1);
          for (let x = 0; x < nw; x++) {
            if (!this.has(x, y)) continue;
            const idx = (y * nw + x) * 4;
            let r = nd[idx], g = nd[idx + 1], b = nd[idx + 2];
            const lum = r * 0.3 + g * 0.59 + b * 0.11;
            const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
            const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
            const isEmissive = (lum > 215 && sat > 0.38) || (lum > 240);
            if (isEmissive) continue;

            const edge = !this.has(x - 1, y) || !this.has(x + 1, y) || !this.has(x, y - 1) || !this.has(x, y + 1);
            const lowN = hash2((x >> 1) + seed * 3, (y >> 1) + seed * 5);
            const hiN  = hash2(x + seed * 7, y + seed * 11);

            if (rustAmt > 0 && lum > 28 && lum < 205) {
              const rustChance = rustAmt * (edge ? 1.45 : 0.65) * (0.65 + fy * 0.55);
              if (lowN < rustChance && hiN < 0.55) {
                // Hard-snap straight onto one of the 4 discrete rust stops (pure 2-bit retro!)
                const rt = rustTones[lum > 120 ? 2 : 1];
                r = rt[0]; g = rt[1]; b = rt[2];
              } else if (hiN > 0.94 && !edge && lum > 60) {
                r = 28; g = 34; b = 42;
              }
            }

            if (scorchRight > 0) {
              const fx = x / Math.max(1, nw - 1);
              if (fx > 0.78 && lowN < scorchRight + 0.2) {
                r = 20; g = 22; b = 26;
              }
            }

            nd[idx] = Math.max(0, Math.min(255, Math.round(r)));
            nd[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
            nd[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
          }
        }
      }

      // Crisp 1px Metal Slug Neo Geo dark ink outline at authentic pixel resolution!
      const out = [];
      const ink = [10, 11, 16];
      for (let y = 0; y < nh; y++) {
        for (let x = 0; x < nw; x++) {
          if (this.has(x, y)) continue;
          let nr = 0, ng = 0, nb = 0, cnt = 0;
          const check = (nx, ny) => {
            if (!this.has(nx, ny)) return;
            const c = this.getRgb(nx, ny);
            nr += c[0]; ng += c[1]; nb += c[2]; cnt++;
          };
          check(x - 1, y); check(x + 1, y); check(x, y - 1); check(x, y + 1);
          if (cnt > 0) {
            const avg = [nr / cnt, ng / cnt, nb / cnt];
            const col = [
              ink[0] * inkStrength + avg[0] * 0.20 * (1 - inkStrength) + avg[0] * 0.06,
              ink[1] * inkStrength + avg[1] * 0.20 * (1 - inkStrength) + avg[1] * 0.06,
              ink[2] * inkStrength + avg[2] * 0.20 * (1 - inkStrength) + avg[2] * 0.08
            ];
            out.push([x, y, col]);
          }
        }
      }
      for (const [x, y, col] of out) this.px(x, y, col, 255);
      return this;
    }

    // Export authentic Metal Slug pixel PNG with opaque margins AND seam-edge centerlines (leftY/rightY/topX/bottomX)!
    toImage() {
      let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          if (this.data[(y * this.w + x) * 4 + 3] > 0) {
            if (x < x0) x0 = x; if (x > x1) x1 = x;
            if (y < y0) y0 = y; if (y > y1) y1 = y;
          }
        }
      }
      const sx = this.origW / Math.max(1, this.w);
      const sy = this.origH / Math.max(1, this.h);
      const padL = x1 >= x0 ? x0 * sx : 0;
      const padT = y1 >= y0 ? y0 * sy : 0;
      const padR = x1 >= x0 ? (this.w - 1 - x1) * sx : 0;
      const padB = y1 >= y0 ? (this.h - 1 - y1) * sy : 0;
      // Compute exact structural centerline along left & right seam strips (for dead-level barrel/muzzle/stock docking!)
      let lySum = 0, lyCnt = 0, rySum = 0, ryCnt = 0;
      const strip = Math.max(3, Math.round((x1 - x0 + 1) * 0.14));
      if (x1 >= x0) {
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= Math.min(x1, x0 + strip); x++) {
            if (this.data[(y * this.w + x) * 4 + 3] > 0) { lySum += y; lyCnt++; }
          }
          for (let x = Math.max(x0, x1 - strip); x <= x1; x++) {
            if (this.data[(y * this.w + x) * 4 + 3] > 0) { rySum += y; ryCnt++; }
          }
        }
      }
      const leftY = lyCnt ? (lySum / lyCnt + 0.5) * sy : this.origH / 2;
      const rightY = ryCnt ? (rySum / ryCnt + 0.5) * sy : this.origH / 2;
      const canvas = document.createElement('canvas');
      canvas.width = this.w;
      canvas.height = this.h;
      const ctx = canvas.getContext('2d');
      ctx.putImageData(new ImageData(this.data, this.w, this.h), 0, 0);
      return { url: canvas.toDataURL('image/png'), canvas, w: this.origW, h: this.origH, natW: this.w, natH: this.h, padL, padT, padR, padB, leftY, rightY };
    }
  }

  /* ============================================================================
   * 1. METAL SLUG HD BASE WEAPONS (Rifle 200x68, Stock 78x40, Barrel 88x26, Mag 42x42, Pistol 132x68)
   * ============================================================================ */

  // Key Part chassis material override so equipping a Key Part transforms the ENTIRE gun's finish & mood!
  const KEYPART_BODY_RAMPS = {
    overheat:    () => RAMPS.copper,
    grenade_gun: () => RAMPS.olive,
    rammer:      () => RAMPS.orange,
    elemental:   () => RAMPS.cryo,
    commander:   () => RAMPS.brass,
    vampire:     () => RAMPS.crimson,
    ricochet:    () => RAMPS.chrome,
    demolition:  () => RAMPS.rust,
    chrono:      () => RAMPS.arc
  };
  function weaponBodyRamp(skin, ksRes) {
    if (ksRes?.base?.id && KEYPART_BODY_RAMPS[ksRes.base.id]) return KEYPART_BODY_RAMPS[ksRes.base.id]();
    return skinRamp(skin);
  }

  function drawRifleCore(skin, ksRes = null) {
    const c = new PixelCanvas(200, 68);
    const body = weaponBodyRamp(skin, ksRes);
    const stl = ksRes?.base?.id === 'overheat' ? RAMPS.darkSteel : ksRes?.base?.id === 'chrono' ? RAMPS.brass : RAMPS.steel;
    const dk = RAMPS.darkSteel, rub = RAMPS.rubber;

    // 1) Ergonomic angled checkered pistol grip (left-bottom)
    c.poly([[18, 34], [42, 34], [32, 64], [10, 62]], rub, { bevel: true });
    c.poly([[21, 38], [38, 38], [30, 59], [14, 58]], dk, { bevel: false });
    for (let y = 40; y < 58; y += 2) {
      const sx = Math.round(20 - (y - 38) * 0.34);
      for (let x = sx; x < sx + 14; x += 2) {
        c.px(x, y, rub.at(0.18));
        c.px(x + 1, y + 1, stl.at(0.55));
      }
    }
    c.box3D(9, 60, 24, 5, stl, { chamfer: 1 });

    // 2) Heavy trigger guard & curved machined trigger
    c.box3D(42, 34, 34, 4, dk, { bevel: false });
    c.box3D(44, 48, 32, 4, stl);
    c.box3D(72, 35, 5, 16, stl);
    // Curved trigger inside guard
    c.poly([[58, 36], [63, 36], [60, 44], [55, 47], [53, 45], [57, 41]], RAMPS.brass);

    // 3) Lower receiver & flared tactical magwell (cols 76..118)
    c.box3D(14, 24, 178, 12, dk, { rivets: true });
    c.box3D(76, 30, 42, 16, body, { chamfer: 1, rivets: true });
    c.box3D(80, 34, 34, 10, dk, { bevel: false });
    // Magwell grip serrations
    for (let y = 35; y <= 42; y += 2) c.rect(82, y, 30, 1, body.at(0.58));
    // Flared magwell lip at bottom
    c.box3D(74, 44, 46, 4, stl);

    // 4) Main Upper Receiver Body (machined steel + tactical FDE/skin armor cladding)
    c.box3D(6, 7, 188, 22, stl, { chamfer: 2, rivets: true, weather: 0 });
    // Tactical upper side plates (rear + mid + forward)
    c.box3D(14, 11, 46, 14, body, { chamfer: 1, rivets: true });
    c.box3D(96, 11, 32, 14, body, { chamfer: 1, rivets: true });
    // Forward ventilated armored handguard shroud (cols 130..192)
    c.box3D(130, 9, 63, 22, dk, { chamfer: 1 });
    c.box3D(133, 12, 57, 16, body, { chamfer: 1, weather: 0 });
    // Metal Slug signature angled cooling vents!
    c.vents(138, 14, 6, 5, 11, 4, -0.2);

    // 5) Recessed Ejection Port with gleaming 20mm Brass Cartridge + Hinged Dust Cover + Charging Handle!
    c.box3D(62, 12, 30, 12, dk, { bevel: false });
    c.rect(64, 14, 26, 8, [10, 12, 18]);
    // Gleaming brass round peeking inside chamber!
    c.cylH(67, 16, 16, 4, RAMPS.brass, { gloss: 0.3 });
    c.cylH(83, 17, 5, 2, RAMPS.copper);
    // Hinged dust cover below port
    c.box3D(63, 24, 28, 3, stl);
    // Charging handle latch at rear upper corner
    c.box3D(2, 11, 10, 6, dk);
    c.box3D(4, 12, 7, 3, RAMPS.chrome);

    // 6) Safety Selector Lever + Red Fire Mode Indicator + Magazine Release + Forward Assist
    c.bolt(32, 30, 4, stl);
    c.line(32, 30, 40, 26, stl.at(0.9), 2);
    c.glowLED(43, 27, RAMPS.crimson, 1);
    c.px(43, 32, [235, 245, 255]);
    c.box3D(102, 29, 8, 4, stl); // mag release
    c.cylH(46, 20, 10, 5, dk);   // forward assist housing

    // 7) Full-length Machined Top Picatinny Rail (rows 3..7) & Lower Handguard Rail (rows 31..35)
    c.picatinny(12, 3, 178, 5, 6, stl);
    c.picatinny(132, 31, 58, 4, 6, stl);

    // 8) Receiver Panel Seams, Micro-Scratches & Barrel Collar Ring
    c.line(60, 9, 60, 32, dk.at(0.15));
    c.line(129, 9, 129, 32, dk.at(0.15));
    c.box3D(190, 9, 8, 22, stl, { rivets: false });
    c.bolt(194, 14, 2, RAMPS.chrome);
    c.bolt(194, 26, 2, RAMPS.chrome);

    return c.finishOutline(0.92, { rust: 0.34, grime: 0.30, scorchRight: 0.32, seed: 101 });
  }

  function drawRifleStock(skin, ksRes = null) {
    const c = new PixelCanvas(78, 40);
    const body = weaponBodyRamp(skin, ksRes), stl = RAMPS.steel, dk = RAMPS.darkSteel, rub = RAMPS.rubber;
    // Steel buffer tube extending right into receiver
    c.cylH(28, 9, 49, 12, stl, { ribs: 0 });
    c.box3D(64, 7, 13, 16, dk, { rivets: true });
    // Cheek-rest upper sloped frame
    c.poly([[8, 4], [54, 4], [62, 11], [62, 20], [8, 22]], body, { bevel: true });
    // Lower diagonal buttstock strut with triangular Metal Slug lightening cutout
    c.poly([[8, 20], [56, 20], [42, 33], [8, 36]], body, { bevel: true });
    // Clear triangular lightening cutout cleanly
    for (let y = 23; y <= 28; y++) for (let x = 21; x <= Math.round(42 - (y - 23) * 1.5); x++) c.clear(x, y);
    // Adjustment lever & sling swivel ring
    c.box3D(34, 29, 12, 5, dk);
    c.box3D(14, 26, 6, 7, stl);
    // Heavy ribbed rubber buttpad (left edge)
    c.box3D(2, 3, 9, 34, rub, { chamfer: 1 });
    for (let y = 6; y <= 34; y += 3) c.rect(2, y, 4, 1, stl.at(0.45));
    c.rivet(14, 8, body); c.rivet(52, 8, body); c.rivet(14, 33, body);
    return c.finishOutline();
  }

  function drawRifleBarrel() {
    const c = new PixelCanvas(88, 26);
    const stl = RAMPS.steel, dk = RAMPS.darkSteel, ch = RAMPS.chrome;
    // Heavy fluted 20mm autocannon barrel
    c.cylH(1, 9, 64, 10, stl, { gloss: 0.28 });
    // Fluted dark machining grooves along barrel
    c.rect(6, 13, 46, 2, dk.at(0.18));
    c.rect(6, 15, 46, 1, ch.at(0.85));
    // Upper gas tube + gas block + armored triangular front iron sight with glowing tritium dot!
    c.cylH(1, 6, 24, 3, ch);
    c.box3D(20, 5, 14, 15, dk, { rivets: true });
    c.poly([[23, 1], [31, 1], [33, 6], [21, 6]], stl);
    c.glowLED(27, 3, RAMPS.toxic, 1);
    // Chunky 3-Port Metal Slug Tank-Style Muzzle Brake!
    c.box3D(61, 6, 25, 16, dk, { chamfer: 2, rivets: false });
    c.box3D(63, 7, 21, 14, stl, { chamfer: 1 });
    c.vents(66, 9, 3, 4, 10, 2, 0);
    // Bright bore crown
    c.rect(85, 9, 2, 10, dk.at(0.1));
    return c.finishOutline(0.92, { rust: 0.34, grime: 0.30, scorchRight: 0.55, seed: 303 });
  }

  function drawRifleMag(skin, ksRes = null) {
    const c = new PixelCanvas(42, 42);
    const body = weaponBodyRamp(skin, ksRes), stl = RAMPS.steel, dk = RAMPS.darkSteel, rub = RAMPS.rubber;
    // Curved stamped-steel magazine body
    c.poly([[8, 1], [34, 1], [31, 34], [5, 36]], body, { bevel: true });
    // Stamped waffle reinforcement ribs
    for (let y = 6; y <= 28; y += 5) {
      const sh = Math.round((y - 6) * 0.08);
      c.rect(9 - sh, y, 22, 2, body.at(0.32));
      c.rect(9 - sh, y + 2, 22, 1, body.at(0.82));
    }
    // Translucent side ammo window showing gleaming stacked 20mm brass rounds!
    c.box3D(14, 7, 13, 22, dk, { bevel: false });
    for (let y = 9; y <= 25; y += 4) {
      c.cylH(16, y, 7, 3, RAMPS.brass);
      c.cylH(23, y, 3, 3, RAMPS.copper);
    }
    // Heavy tactical rubber bumper baseplate
    c.box3D(3, 34, 30, 7, rub, { chamfer: 1 });
    c.rect(5, 35, 26, 2, stl.at(0.7));
    return c.finishOutline();
  }

  function drawPistolCore(skin, ksRes = null) {
    const c = new PixelCanvas(132, 68);
    const body = weaponBodyRamp(skin, ksRes);
    const stl = ksRes?.base?.id === 'overheat' ? RAMPS.darkSteel : ksRes?.base?.id === 'chrono' ? RAMPS.brass : RAMPS.steel;
    const dk = RAMPS.darkSteel, rub = RAMPS.rubber;
    // 1) Angled Desert Eagle / Arcade Hand Cannon Grip
    c.poly([[16, 26], [48, 26], [36, 63], [6, 61]], dk, { bevel: true });
    c.poly([[19, 30], [43, 30], [33, 57], [11, 56]], body, { bevel: true });
    // Grip checkering + hex screws
    for (let y = 34; y <= 52; y += 3) {
      const sx = Math.round(18 - (y - 30) * 0.28);
      for (let x = sx; x < sx + 18; x += 3) c.px(x, y, body.at(0.24));
    }
    c.bolt(26, 35, 2, stl);
    c.bolt(21, 52, 2, stl);
    c.box3D(5, 59, 32, 6, stl, { chamfer: 1 });

    // 2) Heavy Trigger Guard & Trigger
    c.box3D(45, 38, 30, 4, stl);
    c.box3D(72, 26, 5, 16, stl);
    c.poly([[58, 27], [63, 27], [59, 35], [54, 37], [53, 35]], RAMPS.brass);

    // 3) Lower Frame & Under-Barrel Picatinny Rail
    c.box3D(14, 21, 112, 9, dk, { chamfer: 1, rivets: true });
    c.picatinny(78, 29, 44, 4, 6, stl);

    // 4) Heavy Chunky Machined Slide (cols 6..128)
    c.box3D(8, 5, 118, 18, stl, { chamfer: 2, weather: 0 });
    c.cylH(10, 7, 114, 6, stl, { gloss: 0.3 });
    // Rear & Front Cocking Serrations
    for (let x = 16; x <= 32; x += 4) c.line(x, 8, x - 2, 20, dk.at(0.14), 2);
    for (let x = 96; x <= 110; x += 4) c.line(x, 8, x - 2, 20, dk.at(0.14), 2);
    // Recessed Ejection Port with Brass Chamber Peek
    c.box3D(50, 7, 28, 10, dk, { bevel: false });
    c.rect(52, 9, 24, 6, [10, 12, 18]);
    c.cylH(55, 10, 16, 4, RAMPS.brass);
    // Glowing Tritium Iron Sights (Rear + Front) & Exposed Hammer
    c.box3D(12, 2, 8, 4, dk); c.px(16, 3, [140, 255, 150]);
    c.box3D(115, 1, 7, 5, dk); c.px(118, 2, [255, 120, 110]);
    c.poly([[2, 14], [10, 10], [12, 20], [5, 22]], RAMPS.chrome); // hammer
    c.bolt(44, 24, 2, stl); // slide release

    return c.finishOutline(0.92, { rust: 0.32, grime: 0.28, scorchRight: 0.35, seed: 404 });
  }

  // Heavy Metal Slug Sawed-Off / Trench Pump-Action 12G Shotgun Core (174x66 native pixels!)
  function drawShotgunCore(skin, ksRes = null) {
    const c = new PixelCanvas(174, 66);
    const body = weaponBodyRamp(skin, ksRes);
    const stl = ksRes?.base?.id === 'overheat' ? RAMPS.darkSteel : ksRes?.base?.id === 'chrono' ? RAMPS.brass : RAMPS.steel;
    const dk = RAMPS.darkSteel, rub = RAMPS.rubber, wood = RAMPS.wood, red = RAMPS.crimson;

    // 1) Short Sawed-Off Curved Wooden Birdshead / Trench Grip (cols 4..44)
    c.poly([[34, 24], [48, 24], [34, 48], [14, 54], [6, 46], [18, 32]], wood, { bevel: true, grain: true });
    c.box3D(30, 22, 16, 12, dk, { chamfer: 1 });
    c.bolt(24, 41, 2, stl);
    c.bolt(14, 46, 2, RAMPS.brass);

    // 2) Heavy Trigger Guard & Brass Trigger
    c.box3D(44, 38, 28, 4, stl);
    c.box3D(68, 28, 5, 14, stl);
    c.poly([[55, 29], [60, 29], [56, 36], [52, 37], [51, 35]], RAMPS.brass);

    // 3) Chunky Stamped-Steel 12-Gauge Receiver (cols 36..104, rows 11..32)
    c.box3D(36, 11, 68, 21, body, { chamfer: 2, rivets: true, weather: 0 });
    c.picatinny(46, 8, 46, 4, 6, dk);
    // Large Recessed Ejection Port with Bright RED 12G Shotgun Shell peeking inside!
    c.box3D(62, 13, 30, 10, dk, { bevel: false });
    c.rect(64, 15, 26, 6, [10, 12, 18]);
    c.cylH(66, 15, 16, 6, red);
    c.cylH(82, 15, 6, 6, RAMPS.brass);
    // Side Shell-Carrier / Loading Gate & Receiver Pins
    c.box3D(46, 24, 18, 5, dk);
    c.bolt(44, 18, 2, stl);
    c.bolt(95, 18, 2, stl);
    c.bolt(95, 27, 2, stl);

    // 4) Stubby Heavy 12-Gauge Upper Barrel (cols 102..166, rows 10..19) + Heat Shield Vents!
    c.cylH(102, 10, 64, 9, stl, { gloss: 0.34 });
    c.box3D(104, 10, 46, 8, dk, { bevel: false });
    for (let x = 108; x <= 144; x += 6) c.rect(x, 12, 3, 4, [12, 16, 22]);
    // Front Brass Bead Sight & Heavy Muzzle Crown
    c.box3D(158, 7, 5, 4, RAMPS.brass);
    c.box3D(162, 9, 6, 11, dk, { chamfer: 1 });

    // 5) Lower Tubular Magazine + Ribbed Walnut Pump-Action Forend (cols 102..156, rows 20..33)
    c.cylH(102, 20, 56, 8, dk);
    c.box3D(154, 19, 6, 10, stl, { chamfer: 1 }); // tube cap
    // Barrel clamp bridging upper barrel and magazine tube
    c.box3D(151, 10, 5, 19, rub);
    // Iconic Ribbed Wooden Pump Forend (cols 110..149, rows 19..33)
    c.box3D(110, 19, 39, 14, wood, { chamfer: 2, grain: true });
    for (let x = 115; x <= 144; x += 5) {
      c.rect(x, 21, 2, 10, dk.at(0.28));
      c.rect(x + 2, 21, 1, 10, wood.at(0.84));
    }
    // Duct-tape reinforcement strap on pump forend
    c.ductTape(126, 18, 7, 16);

    return c.finishOutline(0.92, { rust: 0.34, grime: 0.30, scorchRight: 0.50, seed: 505 });
  }

  // Heavy Metal Slug Siege Chainsaw Core (188x72 native pixels!)
  function drawChainsawCore(skin, ksRes = null) {
    const c = new PixelCanvas(188, 72);
    const body = weaponBodyRamp(skin, ksRes);
    const orange = customRamp(skin?.look?.trim || '#e88b3a');
    const stl = RAMPS.steel, dk = RAMPS.darkSteel, rub = RAMPS.rubber, ch = RAMPS.chrome;

    // 1) Rear D-Handle & Throttle Lever (cols 4..36)
    c.box3D(6, 22, 26, 7, rub, { chamfer: 1 });
    c.box3D(6, 46, 28, 7, rub, { chamfer: 1 });
    c.box3D(6, 24, 7, 28, rub, { chamfer: 1 });
    c.box3D(14, 29, 14, 4, RAMPS.crimson); // throttle trigger

    // 2) Top Tubular Wrap-Around Handlebar (cols 36..82, rows 7..22)
    c.box3D(42, 7, 34, 5, stl, { chamfer: 1 });
    c.box3D(42, 10, 6, 16, stl);
    c.box3D(70, 10, 6, 16, stl);
    c.box3D(48, 6, 20, 7, rub, { chamfer: 1 }); // rubber grip sleeve

    // 3) Chunky Industrial 2-Stroke Engine Housing (cols 28..88, rows 18..54)
    c.box3D(28, 18, 58, 36, orange, { chamfer: 3, rivets: true, weather: 0 });
    c.box3D(34, 23, 30, 26, body, { chamfer: 2 });
    // Pull-starter ventilation louvres
    for (let y = 26; y <= 44; y += 4) c.rect(38, y, 22, 2, [14, 18, 24]);
    // Front hand-guard / chain-brake shield
    c.poly([[76, 10], [86, 12], [88, 24], [80, 24]], dk, { bevel: true });
    // Fuel cap & exhaust muffler
    c.bolt(72, 46, 4, dk);
    c.bolt(72, 46, 2, RAMPS.brass);
    c.box3D(82, 34, 9, 14, dk, { chamfer: 1 });
    c.ductTape(58, 18, 8, 36);

    // 4) Massive Heavy Steel Guide Bar (cols 86..178, rows 24..46)
    c.box3D(86, 26, 86, 18, stl, { chamfer: 3, rivets: true });
    c.box3D(94, 30, 70, 10, dk, { bevel: false });
    c.rect(98, 33, 62, 4, orange.at(0.75)); // hazard stripe along bar
    // Nose sprocket circle at tip
    c.box3D(168, 26, 12, 18, stl, { chamfer: 4 });
    c.bolt(174, 35, 3, dk);
    c.bolt(94, 35, 2, ch);

    // 5) Razor Serrated Saw Chain Teeth wrapping top, nose, and bottom!
    for (let x = 88; x <= 172; x += 6) {
      // Top teeth angled forward
      c.poly([[x, 26], [x + 3, 20], [x + 5, 26]], ch);
      // Bottom teeth angled back
      c.poly([[x + 1, 44], [x + 4, 50], [x + 6, 44]], ch);
    }
    // Nose tip teeth
    c.poly([[178, 28], [185, 31], [179, 34]], ch);
    c.poly([[179, 36], [185, 39], [178, 42]], ch);

    return c.finishOutline(0.92, { rust: 0.34, grime: 0.32, scorchRight: 0.45, seed: 609 });
  }

  /* ============================================================================
   * 2. ALL 96 SCRAPYARD KITBASHING ("고물상 마개조") ATTACHMENT BLUEPRINTS!
   *    Everyday junk & absurd contraptions crudely strapped on with silver duct tape,
   *    black zip-ties, hose clamps, sloppy weld beads, and loose copper jumper wires!
   * ============================================================================ */

  function drawPartHD(key, accentHex, tint = null) {
    key = String(key || 'ctrl_arcade');
    const acc = customRamp(accentHex || '#f2c575');
    const stl = RAMPS.steel, dk = RAMPS.darkSteel, ch = RAMPS.chrome, rub = RAMPS.rubber;
    const tan = tint?.T ? customRamp(tint.T) : RAMPS.tan;
    const red = tint?.R ? customRamp(tint.R) : RAMPS.crimson;
    const olv = tint?.g ? customRamp(tint.G || tint.g) : RAMPS.olive;

    /* -------------------- BARRELS (10) -------------------- */
    if (key === 'barrel_minigun') {
      // 4 rusty copper/steel plumbing pipes lashed together with hose clamps & silver duct tape!
      const c = new PixelCanvas(102, 36);
      c.box3D(2, 7, 18, 22, dk, { rivets: true });
      c.cylH(18, 6, 78, 5, RAMPS.copper);
      c.cylH(18, 12, 78, 5, stl);
      c.cylH(18, 18, 78, 5, RAMPS.copper);
      c.cylH(18, 24, 78, 5, stl);
      // 3 crude fasteners: hose clamp + duct tape + hose clamp + red crank wire!
      c.hoseClamp(32, 4, 28);
      c.ductTape(56, 4, 11, 28);
      c.hoseClamp(82, 4, 28);
      c.wire(14, 28, 34, 34, 58, 28, RAMPS.crimson);
      for (const by of [7, 13, 19, 25]) c.rect(94, by, 4, 3, RAMPS.orange.at(0.85));
      return c.finishOutline();
    }
    if (key === 'barrel_chainsaw') {
      // Rip-cord orange chainsaw crudely duct-taped & zip-tied right onto the receiver!
      const c = new PixelCanvas(106, 38);
      c.box3D(2, 7, 26, 24, RAMPS.orange, { chamfer: 2, rivets: true });
      c.vents(6, 12, 3, 4, 14, 2);
      c.ductTape(14, 6, 9, 26); // thick silver duct tape holding engine on!
      c.zipTie(29, 9, 20, true);
      c.box3D(36, 11, 62, 16, stl, { chamfer: 3 });
      c.box3D(42, 15, 48, 8, RAMPS.crimson, { hazard: true });
      c.disc(94, 19, 8, stl); c.bolt(94, 19, 3, dk);
      for (let x = 36; x <= 94; x += 6) {
        c.poly([[x, 11], [x + 4, 6], [x + 6, 11]], ch);
        c.poly([[x + 2, 27], [x, 32], [x + 5, 27]], ch);
      }
      c.poly([[99, 13], [105, 16], [100, 19]], ch);
      c.poly([[99, 20], [105, 23], [99, 26]], ch);
      return c.finishOutline();
    }
    if (key === 'barrel_bat') {
      // Wooden baseball bat with rusty nails jammed through, X-wrapped in silver duct tape!
      const c = new PixelCanvas(104, 38);
      c.cylH(2, 13, 24, 12, dk);
      c.poly([[18, 14], [96, 8], [100, 14], [100, 24], [96, 30], [18, 24]], RAMPS.wood, { bevel: true, grain: true });
      // Sloppy duct tape wrap & zip-tie at joint!
      c.ductTape(12, 10, 14, 18);
      c.tapeX(22, 19, 7, 3);
      c.ductTape(34, 12, 8, 14);
      for (const [nx, ny, dir] of [[50, 11, -1], [64, 10, -1], [78, 9, -1], [91, 9, -1], [56, 27, 1], [72, 28, 1], [86, 29, 1]]) {
        c.poly([[nx - 2, ny], [nx + 2, ny], [nx + (dir < 0 ? 1 : -1), ny + dir * 8]], ch);
      }
      return c.finishOutline();
    }
    if (key === 'barrel_katana') {
      // Chef's cleaver / rusted katana lashed onto a full-length rusty pipe barrel with hose clamps & duct tape!
      const c = new PixelCanvas(112, 32);
      c.cylH(2, 16, 86, 8, stl);
      c.box3D(2, 7, 18, 10, RAMPS.wood);
      c.box3D(20, 4, 6, 18, RAMPS.brass);
      c.poly([[26, 8], [104, 4], [110, 8], [100, 16], [26, 16]], ch, { bevel: true });
      for (let x = 28; x <= 102; x++) {
        const wy = 13 + Math.round(Math.sin(x * 0.45) * 1.1);
        c.px(x, wy, ch.at(0.95));
      }
      // Duct tape & hose clamps holding blade onto the barrel!
      c.ductTape(12, 7, 8, 19);
      c.hoseClamp(36, 7, 18);
      c.hoseClamp(68, 7, 18);
      return c.finishOutline(0.92, { rust: 0.36, grime: 0.28, scorchRight: 0.4 });
    }
    if (key === 'barrel_rail') {
      // Two rusty rebar rods wrapped in copper wire + red alligator clamps sparking!
      const c = new PixelCanvas(104, 36);
      c.box3D(2, 6, 18, 24, dk);
      c.cylH(18, 6, 80, 7, RAMPS.copper, { ribs: 6 });
      c.cylH(18, 23, 80, 7, RAMPS.copper, { ribs: 6 });
      c.ductTape(14, 5, 10, 26);
      // Red & black jumper alligator clips clamped on the rebar!
      c.box3D(34, 2, 10, 9, red); c.box3D(64, 2, 10, 9, rub);
      c.wire(39, 10, 50, 26, 68, 10, RAMPS.crimson);
      c.cylH(24, 15, 72, 6, RAMPS.arc);
      for (let x = 28; x <= 90; x += 9) c.line(x, 18 + ((x & 1) ? -4 : 4), x + 9, 18 + ((x & 1) ? 4 : -4), [255, 255, 255]);
      return c.finishOutline();
    }
    if (key === 'barrel_cryo') {
      // Blue household mini desk fan + aerosol freon spray can duct-taped onto the barrel!
      const c = new PixelCanvas(100, 38);
      c.cylH(2, 13, 66, 12, stl);
      // Blue aerosol refrigerant can strapped underneath with duct tape!
      c.cylH(16, 24, 42, 11, RAMPS.cryo, { chamfer: 1 });
      c.box3D(58, 26, 6, 7, RAMPS.white);
      c.ductTape(24, 11, 8, 25); c.ductTape(44, 11, 8, 25);
      // Spinning household electric desk fan cage bolted on front!
      c.disc(78, 19, 16, RAMPS.cryo, { hollow: 12 });
      c.poly([[78, 19], [72, 6], [84, 6]], RAMPS.white);
      c.poly([[78, 19], [90, 14], [90, 25]], RAMPS.white);
      c.poly([[78, 19], [72, 31], [82, 31]], RAMPS.white);
      c.disc(78, 19, 5, RAMPS.cryo);
      c.spark(92, 8, 4, RAMPS.cryo);
      return c.finishOutline();
    }
    if (key === 'barrel_torch') {
      // Yellow camping butane gas canister + rusty plumbing pipe + roaring lighter flame!
      const c = new PixelCanvas(102, 38);
      c.cylH(2, 9, 76, 11, stl);
      // Yellow/red camping butane gas canister hose-clamped underneath!
      c.cylH(14, 21, 50, 14, RAMPS.brass, { chamfer: 2 });
      c.box3D(24, 22, 26, 10, red);
      c.hoseClamp(20, 8, 28); c.hoseClamp(52, 8, 28);
      c.wire(64, 27, 74, 24, 78, 16, RAMPS.orange);
      c.box3D(76, 8, 9, 13, RAMPS.brass);
      c.flame(85, 14, 16, 16, 1);
      return c.finishOutline();
    }
    if (key === 'barrel_blunderbuss') {
      // Rusty drainage pipe + giant tin kitchen funnel welded/taped on the end!
      const c = new PixelCanvas(98, 42);
      c.cylH(2, 13, 52, 16, RAMPS.copper, { ribs: 0 });
      c.ductTape(14, 11, 10, 20);
      c.hoseClamp(44, 11, 20);
      // Huge flared kitchen funnel jammed on front!
      c.poly([[50, 12], [92, 2], [95, 40], [50, 30]], ch, { bevel: true });
      c.box3D(88, 2, 6, 38, RAMPS.brass);
      c.disc(93, 21, 14, dk, { flat: true });
      c.ductTape(50, 10, 8, 22);
      return c.finishOutline();
    }
    if (key === 'barrel_missile') {
      // 2 grey PVC drain pipes duct-taped together with red festival bottle rockets sticking out!
      const c = new PixelCanvas(102, 40);
      c.cylH(4, 6, 72, 12, RAMPS.white);
      c.cylH(4, 22, 72, 12, RAMPS.white);
      // Thick silver duct tape X-wrapping both PVC pipes!
      c.ductTape(16, 4, 12, 32);
      c.ductTape(54, 4, 12, 32);
      c.tapeX(40, 20, 10, 4);
      // Two bright red/yellow firework rockets poking out the front!
      for (const my of [7, 23]) {
        c.poly([[74, my], [90, my + 1], [100, my + 5], [90, my + 9], [74, my + 10]], red);
        c.rect(80, my + 1, 5, 8, RAMPS.brass.at(0.95));
      }
      return c.finishOutline();
    }
    if (key === 'barrel_tnt_muzzle') {
      // 3 fat red TNT sticks sloppily wrapped onto the barrel with silver duct tape + kitchen timer!
      const c = new PixelCanvas(100, 38);
      c.cylH(2, 13, 82, 12, stl);
      c.cylH(20, 5, 50, 8, red);
      c.cylH(20, 15, 50, 8, red);
      c.cylH(20, 25, 50, 8, red);
      c.ductTape(26, 4, 10, 30); c.ductTape(56, 4, 10, 30);
      c.box3D(39, 11, 14, 14, RAMPS.white); // kitchen timer taped on side!
      c.rect(41, 14, 10, 6, [20, 8, 10]);
      c.rect(43, 16, 6, 2, RAMPS.crimson.at(0.95));
      c.line(70, 9, 86, 4, tan.at(0.85), 2);
      c.spark(90, 5, 6, RAMPS.orange);
      return c.finishOutline();
    }

    /* -------------------- MUZZLES (5) -------------------- */
    if (key === 'muzzle_megaphone') {
      // Street-vendor megaphone duct-taped onto muzzle!
      const c = new PixelCanvas(58, 42);
      c.cylH(2, 14, 14, 14, dk);
      c.poly([[12, 13], [46, 3], [48, 39], [12, 29]], RAMPS.white, { bevel: true });
      c.poly([[12, 13], [24, 10], [24, 32], [12, 29]], red, { bevel: true });
      c.box3D(44, 3, 5, 36, red);
      c.ductTape(8, 12, 9, 18);
      c.line(52, 13, 55, 17, RAMPS.cryo.at(0.9), 2);
      c.line(55, 17, 55, 25, RAMPS.cryo.at(0.9), 2);
      c.line(55, 25, 52, 29, RAMPS.cryo.at(0.9), 2);
      return c.finishOutline();
    }
    if (key === 'muzzle_duckbill') {
      // Bright orange ROAD TRAFFIC CONE (라바콘!) jammed sideways onto the muzzle with silver duct tape!
      const c = new PixelCanvas(56, 40);
      c.cylH(2, 14, 14, 12, dk);
      c.poly([[12, 13], [48, 4], [52, 36], [12, 27]], RAMPS.orange, { bevel: true });
      // Iconic white reflective stripes on the traffic cone!
      c.poly([[24, 10], [32, 8], [32, 32], [24, 30]], RAMPS.white, { bevel: false });
      c.poly([[38, 7], [44, 5], [44, 35], [38, 33]], RAMPS.white, { bevel: false });
      c.box3D(47, 3, 6, 34, RAMPS.orange);
      c.ductTape(8, 11, 9, 18);
      return c.finishOutline();
    }
    if (key === 'muzzle_tnt') {
      // Fat bundle of TNT crudely taped right around the muzzle tip with lit fuse!
      const c = new PixelCanvas(56, 38);
      c.cylH(2, 13, 14, 12, dk);
      c.cylH(14, 6, 28, 9, red); c.cylH(14, 15, 28, 9, red); c.cylH(14, 24, 28, 9, red);
      c.ductTape(20, 5, 8, 29); c.ductTape(32, 5, 7, 29);
      c.line(40, 10, 48, 4, tan.at(0.85), 2);
      c.spark(50, 5, 6, RAMPS.orange);
      return c.finishOutline();
    }
    if (key === 'muzzle_torch') {
      // Punched tin soup can taped to muzzle with a zippo pilot flame roaring out!
      const c = new PixelCanvas(58, 36);
      c.cylH(2, 11, 14, 14, dk);
      c.cylH(14, 7, 22, 22, ch, { ribs: 5 });
      c.ductTape(10, 8, 8, 20);
      c.rect(20, 12, 4, 4, dk.at(0.1)); c.rect(27, 20, 4, 4, dk.at(0.1));
      c.flame(36, 18, 20, 20, 1);
      return c.finishOutline();
    }
    if (key === 'muzzle_saw') {
      // Angle-grinder circular saw blade duct-taped onto the muzzle!
      const c = new PixelCanvas(54, 40);
      c.cylH(2, 14, 22, 12, dk);
      c.ductTape(8, 12, 9, 16);
      const cx = 34, cy = 20, r = 14;
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        c.poly([[cx + Math.cos(ang) * (r - 2), cy + Math.sin(ang) * (r - 2)],
                [cx + Math.cos(ang + 0.18) * (r + 5), cy + Math.sin(ang + 0.18) * (r + 5)],
                [cx + Math.cos(ang + 0.36) * (r - 2), cy + Math.sin(ang + 0.36) * (r - 2)]], ch);
      }
      c.disc(cx, cy, r - 2, stl); c.disc(cx, cy, 5, red); c.bolt(cx, cy, 2, ch);
      return c.finishOutline();
    }

    /* -------------------- MAGAZINES + BASES + LATCH (11) -------------------- */
    if (key === 'mag_drum') {
      // Rusty cooking pot / frying pan lid welded into a makeshift drum magazine + duct tape!
      const c = new PixelCanvas(60, 56);
      c.box3D(18, 2, 24, 14, dk);
      c.ductTape(16, 6, 28, 7);
      c.disc(30, 33, 22, stl);
      c.disc(30, 33, 18, RAMPS.copper);
      c.disc(30, 33, 14, dk, { flat: true });
      for (let a = 0; a < 10; a++) {
        const ang = (a / 10) * Math.PI * 2;
        c.disc(30 + Math.cos(ang) * 10, 33 + Math.sin(ang) * 10, 2.6, RAMPS.brass);
      }
      // Pot lid knob in the center!
      c.disc(30, 33, 6, rub); c.disc(30, 33, 3, ch);
      return c.finishOutline();
    }
    if (key === 'mag_ammobox') {
      // Red mechanic's steel TOOLBOX jammed into magwell with brass ammo belt spilling out!
      const c = new PixelCanvas(62, 52);
      for (let y = 2; y <= 14; y += 4) {
        c.cylH(16, y, 16, 3, RAMPS.brass); c.cylH(32, y, 6, 3, RAMPS.copper);
      }
      c.box3D(6, 16, 50, 34, red, { chamfer: 2, rivets: true });
      c.box3D(4, 15, 54, 7, red, { chamfer: 1 });
      // Silver toolbox latches & duct tape strap!
      c.box3D(14, 18, 6, 7, ch); c.box3D(42, 18, 6, 7, ch);
      c.ductTape(24, 14, 12, 36);
      return c.finishOutline();
    }
    if (key === 'mag_tnt') {
      // 4 fat TNT dynamite sticks sloppily wrapped in silver duct tape + digital timer!
      const c = new PixelCanvas(52, 52);
      c.box3D(14, 2, 24, 9, dk);
      for (const sx of [6, 15, 24, 33]) c.cylV(sx, 10, 9, 38, red, { chamfer: 1 });
      c.ductTape(4, 15, 42, 8); c.ductTape(4, 34, 42, 8);
      c.box3D(14, 23, 22, 11, dk);
      c.rect(17, 26, 16, 5, [15, 8, 10]);
      for (const dx of [19, 23, 28]) c.rect(dx, 27, 2, 3, RAMPS.crimson.at(0.95));
      c.line(25, 10, 42, 4, tan.at(0.85), 2);
      c.spark(45, 5, 5, RAMPS.orange);
      return c.finishOutline();
    }
    if (key === 'mag_battery') {
      // 12V CAR BATTERY with red/black jumper alligator clamps strapped under the magwell!
      const c = new PixelCanvas(54, 52);
      c.box3D(15, 2, 24, 9, dk);
      c.box3D(5, 12, 44, 36, rub, { chamfer: 2, rivets: true });
      c.box3D(5, 12, 44, 7, red);
      // Positive/Negative lead posts + jumper cables!
      c.box3D(12, 7, 7, 6, RAMPS.crimson); c.box3D(35, 7, 7, 6, ch);
      c.wire(15, 8, 22, 24, 26, 8, RAMPS.crimson);
      // Yellow lightning sticker on battery front!
      c.box3D(16, 22, 22, 18, RAMPS.brass);
      c.poly([[27, 24], [32, 24], [28, 30], [33, 30], [23, 38], [26, 32], [21, 32]], rub);
      c.ductTape(4, 26, 46, 6);
      c.spark(45, 10, 4, RAMPS.arc);
      return c.finishOutline();
    }
    if (key === 'mag_cryo') {
      // Blue gel ICE-PACK ("COOL PACK") duct-taped straight into the magwell!
      const c = new PixelCanvas(50, 50);
      c.box3D(13, 2, 24, 8, dk);
      c.box3D(7, 10, 36, 36, RAMPS.cryo, { chamfer: 4 });
      c.box3D(13, 16, 24, 14, RAMPS.white);
      c.spark(25, 23, 5, RAMPS.cryo);
      c.ductTape(5, 11, 40, 6); c.ductTape(5, 34, 40, 6);
      return c.finishOutline();
    }
    if (key === 'mag_saw') {
      // Chrome 2-slice KITCHEN TOASTER with circular saw blades sticking out the slots!
      const c = new PixelCanvas(54, 50);
      // Saw blades popping out of toaster top slots!
      c.disc(20, 14, 10, ch); c.disc(34, 14, 10, ch);
      c.box3D(6, 14, 42, 32, ch, { chamfer: 3, rivets: true });
      c.box3D(45, 22, 6, 8, red); // toaster lever!
      c.ductTape(12, 12, 30, 7);
      return c.finishOutline();
    }
    if (key === 'mag_radio') {
      // Chunky yellow construction WALKIE-TALKIE duct-taped into the magwell!
      const c = new PixelCanvas(48, 52);
      c.line(12, 12, 8, 2, rub.at(0.4), 3); // rubber antenna!
      c.box3D(10, 10, 28, 38, RAMPS.brass, { chamfer: 2, rivets: true });
      c.box3D(14, 14, 20, 10, RAMPS.toxic);
      for (let y = 28; y <= 40; y += 3) c.rect(14, y, 20, 2, rub.at(0.25));
      c.ductTape(8, 22, 32, 6);
      return c.finishOutline();
    }
    if (key === 'mag_triple') {
      // 3 mismatched magazines crudely X-wrapped in silver duct tape!
      const c = new PixelCanvas(56, 50);
      for (const [mx, my, rm] of [[4, 5, tan], [19, 2, olv], [34, 7, stl]]) {
        c.box3D(mx, my, 15, 39, rm, { chamfer: 1 });
        c.box3D(mx + 4, my + 8, 7, 15, dk);
        for (let y = my + 10; y <= my + 19; y += 4) c.cylH(mx + 5, y, 5, 2, RAMPS.brass);
      }
      c.ductTape(2, 17, 50, 9);
      c.tapeX(27, 25, 11, 4);
      return c.finishOutline();
    }
    if (key === 'mag_base_c4') {
      // Clay C4 brick + flip phone detonator duct-taped to mag bottom!
      const c = new PixelCanvas(48, 24);
      c.box3D(4, 3, 40, 18, tan, { chamfer: 2 });
      c.ductTape(10, 2, 7, 20); c.ductTape(31, 2, 7, 20);
      c.box3D(18, 5, 12, 14, dk); // strapped phone!
      c.rect(20, 7, 8, 5, RAMPS.toxic.at(0.85));
      c.glowLED(24, 15, RAMPS.crimson, 2);
      return c.finishOutline();
    }
    if (key === 'mag_base_spring') {
      // Sneaker sole / mattress coil spring duct-taped under mag!
      const c = new PixelCanvas(46, 26);
      c.ductTape(5, 2, 36, 6);
      c.coil(10, 8, 26, 10, 4, ch);
      c.box3D(4, 18, 38, 6, red, { chamfer: 1 });
      c.rect(5, 22, 36, 2, RAMPS.white.at(0.9));
      return c.finishOutline();
    }
    if (key === 'latch_quick') {
      // Wooden clothespin clipped onto mag base!
      const c = new PixelCanvas(30, 24);
      c.poly([[3, 6], [27, 3], [27, 10], [3, 12]], RAMPS.wood);
      c.poly([[3, 12], [27, 14], [27, 21], [3, 18]], RAMPS.wood);
      c.disc(14, 12, 4, ch);
      return c.finishOutline();
    }

    /* -------------------- STOCKS + PADS (11) -------------------- */
    if (key === 'stock_shovel') {
      // Rusty construction SHOVEL crudely duct-taped onto the rear receiver!
      const c = new PixelCanvas(88, 44);
      c.cylH(32, 17, 52, 10, RAMPS.wood);
      c.ductTape(64, 13, 16, 18); // silver duct tape joint!
      c.poly([[4, 6], [36, 10], [36, 34], [4, 38], [2, 22]], stl, { bevel: true });
      c.box3D(28, 15, 10, 14, dk, { rivets: true });
      c.line(8, 22, 26, 22, ch.at(0.85), 2);
      return c.finishOutline();
    }
    if (key === 'stock_piston') {
      // Red BICYCLE HAND PUMP strapped on as a hydraulic stock!
      const c = new PixelCanvas(86, 40);
      c.cylH(40, 15, 42, 8, ch);
      c.ductTape(66, 11, 14, 16);
      c.cylH(12, 11, 34, 16, red, { chamfer: 1 });
      c.box3D(2, 4, 11, 30, rub, { chamfer: 2 }); // T-handle!
      c.wire(20, 27, 44, 36, 68, 24, rub); // rubber pump air hose!
      return c.finishOutline();
    }
    if (key === 'stock_shield') {
      // Red octagonal STOP ROAD SIGN welded/bolted sideways as a riot-shield stock!
      const c = new PixelCanvas(82, 48);
      c.cylH(34, 18, 46, 12, stl);
      c.ductTape(62, 14, 14, 20);
      c.poly([[12, 3], [28, 3], [38, 13], [38, 35], [28, 45], [12, 45], [2, 35], [2, 13]], red, { bevel: true });
      c.poly([[14, 7], [26, 7], [34, 15], [34, 33], [26, 41], [14, 41], [6, 33], [6, 15]], RAMPS.white, { bevel: false });
      c.poly([[15, 9], [25, 9], [32, 16], [32, 32], [25, 39], [15, 39], [8, 32], [8, 16]], red, { bevel: false });
      // White "STOP" bar stripe across center!
      c.rect(10, 21, 20, 6, [255, 255, 255]);
      return c.finishOutline();
    }
    if (key === 'stock_spring') {
      // Bright yellow POGO STICK (스카이콩콩!) jammed onto the rear!
      const c = new PixelCanvas(84, 40);
      c.cylH(14, 17, 68, 6, RAMPS.brass);
      c.ductTape(64, 12, 14, 16);
      c.coil(18, 9, 44, 22, 6, ch);
      // Yellow pogo footrests & handlebar T-grip!
      c.box3D(2, 4, 12, 32, RAMPS.brass, { chamfer: 1 });
      c.box3D(52, 4, 6, 32, rub);
      return c.finishOutline();
    }
    if (key === 'stock_bat') {
      // Aluminum HOSPITAL CRUTCH (목발!) with foam underarm pad taped to rear!
      const c = new PixelCanvas(84, 40);
      c.line(12, 8, 76, 16, ch.at(0.85), 4);
      c.line(12, 32, 76, 24, ch.at(0.85), 4);
      c.box3D(38, 13, 8, 14, RAMPS.tan); // middle hand grip!
      c.ductTape(64, 12, 14, 16);
      // Curved padded foam crutch shoulder rest on left!
      c.box3D(2, 4, 12, 32, RAMPS.tan, { chamfer: 3 });
      c.rect(2, 8, 4, 24, RAMPS.wood.at(0.55));
      return c.finishOutline();
    }
    if (key === 'stock_med') {
      // White FIRST-AID KIT box duct-taped onto the buffer tube!
      const c = new PixelCanvas(80, 42);
      c.cylH(46, 15, 32, 12, stl);
      c.ductTape(60, 12, 12, 18);
      c.box3D(4, 6, 44, 30, RAMPS.white, { chamfer: 2, rivets: true });
      c.rect(22, 11, 8, 20, RAMPS.crimson.at(0.85));
      c.rect(16, 17, 20, 8, RAMPS.crimson.at(0.85));
      c.ductTape(10, 5, 7, 32); c.ductTape(36, 5, 7, 32);
      return c.finishOutline();
    }
    if (key === 'stock_radio') {
      // 1980s Retro BOOMBOX cassette player strapped to the rear!
      const c = new PixelCanvas(82, 44);
      c.cylH(48, 17, 32, 12, stl);
      c.ductTape(62, 14, 12, 18);
      c.box3D(4, 10, 46, 28, dk, { chamfer: 2 });
      c.disc(15, 25, 8, stl); c.disc(39, 25, 8, stl); // twin speakers!
      c.box3D(23, 18, 8, 12, RAMPS.brass); // cassette deck!
      c.line(12, 10, 6, 2, ch.at(0.9), 2);
      return c.finishOutline();
    }
    if (key === 'stock_bomb') {
      // Red propane GAS CYLINDER / aerial bomb hose-clamped on rear!
      const c = new PixelCanvas(84, 42);
      c.cylH(48, 15, 34, 12, stl);
      c.cylH(12, 7, 42, 28, red, { chamfer: 4 });
      c.hoseClamp(22, 6, 30); c.hoseClamp(42, 6, 30);
      c.poly([[3, 4], [14, 12], [14, 30], [3, 38]], RAMPS.brass);
      c.spark(8, 7, 4, RAMPS.orange);
      return c.finishOutline();
    }
    if (key === 'pad_bomb') {
      // 2 pineapple grenades duct-taped onto the buttpad!
      const c = new PixelCanvas(30, 40);
      c.disc(14, 12, 9, olv); c.disc(14, 28, 9, olv);
      c.ductTape(6, 17, 18, 7);
      return c.finishOutline();
    }
    if (key === 'pad_shield') {
      // Cast-iron FRYING PAN bottom bolted onto stock!
      const c = new PixelCanvas(28, 42);
      c.box3D(4, 4, 18, 34, rub, { chamfer: 4 });
      c.box3D(8, 8, 10, 26, dk);
      return c.finishOutline();
    }
    if (key === 'pad_rubber') {
      // Sliced car TIRE TREAD zip-tied onto stock!
      const c = new PixelCanvas(26, 38);
      c.box3D(4, 3, 16, 32, rub, { chamfer: 2 });
      for (let y = 7; y <= 31; y += 5) c.rect(4, y, 8, 2, stl.at(0.55));
      c.zipTie(14, 4, 30, true);
      return c.finishOutline();
    }

    /* -------------------- SCOPES & LENSES (11) -------------------- */
    if (key === 'scope_crt') {
      // Chunky retro MINI CRT TV with rabbit-ear antennas duct-taped to the top rail!
      const c = new PixelCanvas(62, 44);
      // Rabbit-ear V antennas on top!
      c.line(24, 10, 12, 2, ch.at(0.9), 2); c.line(32, 10, 44, 2, ch.at(0.9), 2);
      c.box3D(6, 10, 50, 28, tan, { chamfer: 2, rivets: true });
      c.box3D(10, 14, 32, 20, dk);
      c.glassLens(12, 16, 28, 16, RAMPS.toxic);
      c.line(26, 17, 26, 31, [200, 255, 200]); c.line(14, 24, 38, 24, [200, 255, 200]);
      c.bolt(48, 18, 2, dk); c.bolt(48, 25, 2, dk);
      c.ductTape(12, 34, 38, 7); // thick silver duct tape holding TV onto rifle!
      return c.finishOutline();
    }
    if (key === 'scope_holo') {
      // Cracked SMARTPHONE taped upright onto the top rail running a crosshair app!
      const c = new PixelCanvas(52, 36);
      c.box3D(10, 4, 32, 24, rub, { chamfer: 2 });
      c.glassLens(14, 7, 24, 18, RAMPS.cryo);
      c.disc(26, 16, 5, RAMPS.crimson, { hollow: 3.5, flat: true });
      c.line(16, 9, 23, 15, [255, 255, 255], 1); // cracked glass line!
      c.ductTape(6, 25, 40, 8);
      return c.finishOutline();
    }
    if (key === 'scope_spyglass') {
      // Two cardboard TOILET-PAPER ROLLS duct-taped end-to-end as a sniper scope!
      const c = new PixelCanvas(70, 30);
      c.cylH(4, 6, 30, 16, RAMPS.tan, { chamfer: 1 });
      c.cylH(34, 6, 30, 16, RAMPS.tan, { chamfer: 1 });
      c.ductTape(28, 5, 12, 18); // middle duct tape splice!
      c.ductTape(14, 20, 42, 7); // base tape mount!
      c.glassLens(62, 8, 5, 12, RAMPS.cryo);
      return c.finishOutline();
    }
    if (key === 'scope_binos') {
      // Thrift-store BINOCULARS wrapped onto the rail with duct tape!
      const c = new PixelCanvas(58, 36);
      c.cylH(6, 4, 44, 11, rub); c.cylH(6, 15, 44, 11, rub);
      c.ductTape(20, 3, 12, 25);
      c.ductTape(12, 26, 34, 7);
      c.glassLens(48, 5, 6, 9, RAMPS.toxic); c.glassLens(48, 16, 6, 9, RAMPS.toxic);
      return c.finishOutline();
    }
    if (key === 'scope_magnifier') {
      // Big round STATIONERY MAGNIFYING GLASS duct-taped onto the top rail!
      const c = new PixelCanvas(56, 38);
      c.disc(34, 16, 13, RAMPS.brass);
      c.disc(34, 16, 10, RAMPS.cryo);
      c.px(30, 12, [255, 255, 255]); c.px(31, 12, [255, 255, 255]);
      // Wooden magnifying glass handle taped down flat!
      c.cylH(4, 22, 26, 8, RAMPS.wood);
      c.ductTape(10, 21, 14, 13);
      return c.finishOutline();
    }
    if (key === 'scope_tesla') {
      // Two kitchen FORKS wrapped in copper wire & sparking on top rail!
      const c = new PixelCanvas(58, 38);
      c.box3D(10, 22, 38, 10, dk);
      c.ductTape(8, 28, 42, 7);
      c.cylV(18, 6, 6, 17, ch); c.cylV(36, 6, 6, 17, ch);
      c.rect(16, 4, 10, 4, ch.at(0.9)); c.rect(34, 4, 10, 4, ch.at(0.9));
      c.line(21, 6, 29, 2, [255, 255, 255], 2); c.line(29, 2, 39, 6, RAMPS.arc.at(0.9), 2);
      return c.finishOutline();
    }
    if (key === 'scope_cryo') {
      // Ski GOGGLES + blue mini ice-pack taped to top rail!
      const c = new PixelCanvas(58, 34);
      c.box3D(8, 6, 42, 18, RAMPS.cryo, { chamfer: 4 });
      c.glassLens(14, 9, 30, 12, RAMPS.cryo);
      c.ductTape(10, 24, 38, 7);
      return c.finishOutline();
    }
    if (key === 'scope_thermal') {
      // White medical INFRARED FOREHEAD THERMOMETER taped sideways on top rail!
      const c = new PixelCanvas(60, 36);
      c.box3D(8, 6, 44, 15, RAMPS.white, { chamfer: 3 });
      c.box3D(16, 18, 14, 12, RAMPS.white);
      c.box3D(18, 9, 18, 8, RAMPS.orange); // fever display!
      c.glassLens(49, 8, 6, 11, RAMPS.crimson);
      c.ductTape(10, 25, 36, 8);
      return c.finishOutline();
    }
    if (key === 'scope_detonator') {
      // Classic cartoon red TNT T-PLUNGER detonator taped onto top rail!
      const c = new PixelCanvas(54, 38);
      c.box3D(10, 14, 34, 16, RAMPS.wood, { chamfer: 1 });
      c.box3D(14, 17, 26, 10, RAMPS.brass, { hazard: true });
      c.cylV(24, 6, 6, 9, ch);
      c.box3D(14, 2, 26, 5, red); // T-handle plunger!
      c.ductTape(8, 28, 38, 7);
      return c.finishOutline();
    }
    if (key === 'lens_laser') {
      // Cat-toy red LASER POINTER pen duct-taped to scope front!
      const c = new PixelCanvas(30, 22);
      c.cylH(2, 7, 18, 8, ch);
      c.ductTape(6, 5, 8, 12);
      c.line(20, 11, 29, 11, [255, 85, 85], 2);
      return c.finishOutline();
    }
    if (key === 'lens_prism') {
      // Broken EYEGLASS LENS taped upright!
      const c = new PixelCanvas(28, 26);
      c.disc(15, 12, 9, RAMPS.brass);
      c.disc(15, 12, 7, RAMPS.cryo);
      c.ductTape(4, 17, 18, 6);
      return c.finishOutline();
    }

    /* -------------------- UNDERBARREL GRIPS (7) -------------------- */
    if (key === 'grip_joystick') {
      // Arcade red-ball JOYSTICK duct-taped upside-down under handguard!
      const c = new PixelCanvas(40, 48);
      c.ductTape(4, 2, 32, 9);
      c.box3D(8, 10, 24, 10, dk);
      c.cylV(16, 19, 8, 14, ch);
      c.disc(20, 37, 9, red);
      return c.finishOutline();
    }
    if (key === 'grip_wrench') {
      // Red heavy PIPE WRENCH hose-clamped under barrel!
      const c = new PixelCanvas(42, 48);
      c.ductTape(5, 2, 32, 8);
      c.cylV(15, 9, 10, 22, red);
      c.box3D(8, 28, 24, 16, stl, { chamfer: 2 });
      for (let y = 34; y < 40; y++) for (let x = 18; x < 32; x++) c.clear(x, y);
      c.bolt(14, 34, 2, RAMPS.brass);
      return c.finishOutline();
    }
    if (key === 'grip_knuckle') {
      // Brass KNUCKLES welded under handguard!
      const c = new PixelCanvas(44, 42);
      c.ductTape(6, 2, 32, 7);
      c.box3D(4, 9, 36, 26, RAMPS.brass, { chamfer: 4 });
      for (const hx of [11, 22, 33]) {
        for (let y = 16; y <= 26; y++) for (let x = hx - 3; x <= hx + 3; x++) {
          if ((x - hx) ** 2 + (y - 21) ** 2 <= 12) c.clear(x, y);
        }
      }
      for (const sx of [10, 22, 34]) c.poly([[sx - 3, 35], [sx + 3, 35], [sx, 40]], ch);
      return c.finishOutline();
    }
    if (key === 'grip_katana') {
      // Wooden BROOMSTICK stub duct-taped as foregrip!
      const c = new PixelCanvas(38, 48);
      c.ductTape(4, 2, 30, 9);
      c.poly([[12, 11], [25, 11], [21, 44], [9, 44]], RAMPS.wood, { grain: true });
      c.ductTape(10, 24, 16, 7);
      return c.finishOutline();
    }
    if (key === 'grip_flashlight') {
      // Bulky yellow construction FLASHLIGHT duct-taped under barrel!
      const c = new PixelCanvas(56, 34);
      c.ductTape(10, 2, 28, 8);
      c.cylH(6, 10, 34, 14, RAMPS.brass, { ribs: 6 });
      c.box3D(36, 8, 12, 18, rub, { chamfer: 1 });
      c.glassLens(47, 10, 5, 14, RAMPS.brass);
      c.zipTie(18, 8, 18, true);
      return c.finishOutline();
    }
    if (key === 'grip_grenade') {
      // Pineapple GRENADE zip-tied straight underneath the rail!
      const c = new PixelCanvas(38, 44);
      c.zipTie(17, 2, 14, true);
      c.box3D(14, 9, 10, 6, RAMPS.brass);
      c.disc(19, 27, 13, olv);
      for (let y = 18; y <= 36; y += 4) c.line(9, y, 29, y, dk.at(0.2));
      for (let x = 12; x <= 26; x += 5) c.line(x, 15, x, 39, dk.at(0.2));
      c.disc(31, 16, 4, ch, { hollow: 2.2 });
      return c.finishOutline();
    }
    if (key === 'grip_c4') {
      // Sloppy C4 clay block duct-taped underneath with blinking red LED!
      const c = new PixelCanvas(44, 38);
      c.box3D(6, 8, 32, 26, tan, { chamfer: 2 });
      c.ductTape(4, 2, 36, 9);
      c.tapeX(22, 21, 10, 4);
      c.glowLED(22, 21, RAMPS.crimson, 3);
      return c.finishOutline();
    }

    /* -------------------- LAUNCHERS & GRENADE PARTS (9) -------------------- */
    if (key === 'gl_cannon') {
      // Rusty steel DRAINAGE PIPE launcher strapped under barrel with 2 huge hose clamps!
      const c = new PixelCanvas(78, 34);
      c.cylH(6, 10, 68, 18, RAMPS.copper, { ribs: 0 });
      c.hoseClamp(16, 6, 26); c.hoseClamp(52, 6, 26);
      c.ductTape(28, 3, 20, 28);
      c.box3D(68, 8, 8, 22, dk);
      return c.finishOutline();
    }
    if (key === 'gl_twin') {
      // 2 PVC sewer pipes X-taped together as a twin grenade launcher!
      const c = new PixelCanvas(82, 38);
      c.cylH(6, 8, 72, 12, RAMPS.white);
      c.cylH(6, 22, 72, 12, RAMPS.white);
      c.ductTape(14, 4, 12, 32); c.ductTape(52, 4, 12, 32);
      c.tapeX(38, 20, 10, 4);
      return c.finishOutline();
    }
    if (key === 'gl_tube_ext') {
      // Extension PVC pipe spliced on with silver duct tape!
      const c = new PixelCanvas(56, 24);
      c.cylH(2, 5, 50, 14, RAMPS.white);
      c.ductTape(2, 3, 12, 18);
      c.hoseClamp(44, 3, 18);
      return c.finishOutline();
    }
    if (key === 'collar_ring') {
      // Giant brass plumbing hose clamp!
      const c = new PixelCanvas(24, 28);
      c.hoseClamp(9, 4, 20);
      return c.finishOutline();
    }
    if (key === 'chamber_box') {
      // Soda can jammed into breech!
      const c = new PixelCanvas(32, 24);
      c.cylH(4, 4, 24, 16, red);
      c.ductTape(12, 3, 8, 18);
      return c.finishOutline();
    }
    if (key.startsWith('gl_shell_')) {
      const c = new PixelCanvas(64, 36);
      if (key === 'gl_shell_fire') {
        // Classic MOLOTOV COCKTAIL (green glass bottle + flaming rag stuffed in neck!)
        c.cylH(6, 8, 34, 20, RAMPS.toxic, { chamfer: 2 });
        c.cylH(40, 13, 10, 10, RAMPS.toxic);
        c.ductTape(18, 9, 10, 18);
        c.flame(48, 18, 15, 16, 1);
      } else if (key === 'gl_shell_cryo') {
        // Blue ice-pack + frozen ice cubes duct-taped into a 40mm shell!
        c.cylH(6, 7, 22, 22, RAMPS.brass);
        c.box3D(28, 6, 30, 24, RAMPS.cryo, { chamfer: 3 });
        c.ductTape(24, 5, 8, 26);
        c.spark(44, 18, 5, RAMPS.white);
      } else if (key === 'gl_shell_emp') {
        // AA Battery + copper coil duct-taped into a grenade shell!
        c.cylH(6, 7, 20, 22, RAMPS.brass);
        c.cylH(26, 7, 32, 22, RAMPS.arc, { ribs: 6 });
        c.ductTape(22, 5, 8, 26);
        c.spark(56, 18, 5, RAMPS.arc);
      } else if (key === 'gl_shell_shark') {
        // Tin soup can painted with shark teeth + fuse!
        c.cylH(6, 7, 22, 22, RAMPS.brass);
        c.cylH(28, 6, 30, 24, olv, { chamfer: 2 });
        c.poly([[40, 19], [56, 19], [50, 26], [42, 26]], RAMPS.crimson);
        for (let x = 41; x <= 53; x += 3) c.px(x, 20, [255, 255, 255]);
        c.glowLED(46, 13, RAMPS.white, 2); c.px(47, 13, [15, 15, 20]);
      } else {
        // Pineapple grenade jammed into a 40mm brass shell!
        c.cylH(6, 7, 20, 22, RAMPS.brass);
        c.disc(42, 18, 13, olv);
        for (let y = 10; y <= 26; y += 5) c.line(32, y, 52, y, dk.at(0.25));
        c.ductTape(23, 6, 7, 24);
      }
      return c.finishOutline();
    }

    /* -------------------- TRIGGERS / CONTROLS / CORES (10) -------------------- */
    if (key === 'ctrl_detonator') {
      // EXACT USER EXAMPLE: 2 fat TNT sticks crudely duct-taped onto the receiver ("덕테이프 TNT 폭발코어")!
      const c = new PixelCanvas(38, 36);
      c.cylV(7, 6, 11, 26, red, { chamfer: 1 });
      c.cylV(19, 6, 11, 26, red, { chamfer: 1 });
      c.tapeX(18, 19, 12, 4); // Big sloppy X of silver duct tape!
      c.line(18, 6, 28, 2, tan.at(0.85), 2);
      c.spark(31, 4, 4, RAMPS.orange);
      return c.finishOutline();
    }
    if (key === 'ctrl_hair') {
      // Wooden MOUSETRAP spring trigger duct-taped onto trigger guard!
      const c = new PixelCanvas(34, 30);
      c.box3D(4, 10, 26, 16, RAMPS.wood, { chamfer: 1 });
      c.box3D(18, 13, 8, 8, RAMPS.brass); // cheese bait pedal!
      c.line(8, 18, 24, 6, ch.at(0.9), 2); // snap bail wire!
      c.ductTape(6, 22, 22, 6);
      return c.finishOutline();
    }
    if (key === 'ctrl_arcade') {
      // Ripped-off ARCADE BUTTON PANEL taped to the receiver!
      const c = new PixelCanvas(36, 30);
      c.box3D(3, 4, 30, 22, dk, { chamfer: 2 });
      c.glowLED(12, 15, red, 4); c.glowLED(24, 15, RAMPS.toxic, 4);
      c.ductTape(2, 2, 10, 6); c.ductTape(24, 22, 10, 6);
      return c.finishOutline();
    }
    if (key === 'ctrl_crank') {
      // Fishing-reel / hand-crank bolted onto receiver side!
      const c = new PixelCanvas(38, 34);
      c.disc(14, 17, 11, stl); c.disc(14, 17, 5, RAMPS.brass);
      c.line(14, 17, 30, 8, ch.at(0.9), 3);
      c.cylV(28, 4, 7, 11, red);
      return c.finishOutline();
    }
    if (key === 'ctrl_nitro') {
      // Mini blue NOS / whipped-cream charger taped onto side!
      const c = new PixelCanvas(38, 28);
      c.cylH(4, 6, 26, 16, RAMPS.cryo, { chamfer: 2 });
      c.ductTape(14, 5, 8, 18);
      c.box3D(30, 9, 6, 10, RAMPS.brass);
      return c.finishOutline();
    }
    if (key === 'ctrl_bolt') {
      // Red kitchen cabinet DOOR KNOB bolted on as a quick-bolt handle!
      const c = new PixelCanvas(36, 24);
      c.box3D(3, 7, 22, 10, stl);
      c.cylH(18, 9, 10, 6, RAMPS.brass);
      c.disc(29, 12, 6, red);
      return c.finishOutline();
    }
    if (key === 'ctrl_cpu') {
      // Ripped-out green PC MOTHERBOARD CHIP taped onto receiver with hanging wire!
      const c = new PixelCanvas(36, 32);
      c.box3D(5, 5, 26, 22, olv, { chamfer: 1 });
      c.box3D(11, 10, 14, 12, dk);
      for (let x = 8; x <= 26; x += 4) { c.rect(x, 2, 2, 3, RAMPS.brass.at(0.88)); c.rect(x, 27, 2, 3, RAMPS.brass.at(0.88)); }
      c.ductTape(3, 4, 9, 6); c.glowLED(18, 16, RAMPS.cryo, 2);
      return c.finishOutline();
    }
    if (key === 'ctrl_blackhole') {
      // Giant red/silver HORSESHOE MAGNET taped to receiver pulling scrap bolts!
      const c = new PixelCanvas(38, 36);
      c.disc(19, 18, 14, red, { hollow: 7 });
      for (let y = 19; y < 34; y++) for (let x = 4; x < 34; x++) c.clear(x, y);
      c.box3D(5, 18, 8, 12, red); c.box3D(25, 18, 8, 12, red);
      c.box3D(5, 25, 8, 6, ch); c.box3D(25, 25, 8, 6, ch);
      c.ductTape(12, 4, 14, 6);
      return c.finishOutline();
    }
    if (key === 'ctrl_reactor') {
      // Salvaged MICROWAVE MAGNETRON core + copper coil taped onto receiver!
      const c = new PixelCanvas(38, 32);
      c.box3D(4, 4, 30, 24, dk, { chamfer: 2 });
      c.disc(19, 16, 8, RAMPS.cryo); c.disc(19, 16, 4, RAMPS.white);
      c.ductTape(2, 13, 34, 6);
      return c.finishOutline();
    }
    if (key === 'ctrl_drone') {
      // Toy mini-HELICOPTER rotor duct-taped to gun!
      const c = new PixelCanvas(38, 32);
      c.box3D(10, 12, 18, 14, RAMPS.brass, { chamfer: 2 });
      c.glassLens(15, 15, 8, 7, RAMPS.cryo);
      c.rect(2, 6, 34, 3, ch.at(0.9));
      c.rect(17, 9, 4, 4, dk.at(0.2));
      c.ductTape(10, 24, 18, 5);
      return c.finishOutline();
    }

    /* -------------------- CASINGS (6) -------------------- */
    if (key.startsWith('casing_')) {
      const c = new PixelCanvas(76, 38);
      c.box3D(6, 8, 6, 22, stl); c.box3D(12, 10, 4, 18, dk);
      c.cylH(16, 9, 44, 20, RAMPS.brass, { gloss: 0.3 });
      c.cylH(60, 12, 10, 14, RAMPS.brass);
      if (key === 'casing_ice') {
        // Blue plastic ICE-CUBE TRAY duct-taped around the brass shell!
        c.box3D(22, 6, 32, 26, RAMPS.cryo, { chamfer: 1 });
        for (const cx of [25, 35, 45]) { c.box3D(cx, 9, 7, 8, RAMPS.white); c.box3D(cx, 20, 7, 8, RAMPS.white); }
        c.ductTape(34, 5, 8, 28);
      } else if (key === 'casing_saw') {
        // Snap-off BOX-CUTTER RAZOR BLADES duct-taped along top & bottom of casing!
        c.poly([[22, 9], [28, 2], [54, 2], [50, 9]], ch);
        c.poly([[22, 29], [28, 36], [54, 36], [50, 29]], ch);
        for (let x = 30; x <= 48; x += 6) { c.line(x, 3, x - 3, 9, dk.at(0.2)); c.line(x, 29, x - 3, 35, dk.at(0.2)); }
        c.ductTape(32, 8, 10, 22);
      } else if (key === 'casing_spring') {
        // Giant mattress COIL SPRING wrapped crudely around shell!
        c.coil(20, 5, 38, 28, 6, ch);
        c.ductTape(18, 9, 7, 20);
      } else if (key === 'casing_tnt') {
        // Red Roman-candle FIREWORK taped onto brass shell!
        c.cylH(20, 8, 38, 22, red);
        c.ductTape(26, 7, 8, 24); c.ductTape(46, 7, 8, 24);
        c.line(58, 10, 68, 4, tan.at(0.85), 2);
        c.spark(70, 5, 5, RAMPS.orange);
      } else if (key === 'casing_clock') {
        // Twin-bell retro ALARM CLOCK taped on top of shell!
        c.disc(38, 15, 11, red); c.disc(38, 15, 8, RAMPS.white);
        c.disc(30, 5, 4, RAMPS.brass); c.disc(46, 5, 4, RAMPS.brass); // twin bells!
        c.line(38, 15, 38, 10, rub.at(0.2), 2); c.line(38, 15, 43, 15, red.at(0.7), 2);
        c.ductTape(28, 22, 20, 8);
      } else if (key === 'casing_shock') {
        // Copper wire + mini light bulb taped onto shell!
        c.coil(20, 9, 36, 20, 4, RAMPS.copper);
        c.disc(38, 9, 6, RAMPS.brass);
        c.spark(48, 6, 4, RAMPS.arc);
      }
      return c.finishOutline();
    }

    /* -------------------- WARHEADS (8) -------------------- */
    if (key.startsWith('warhead_')) {
      const head = key.slice(8);
      const c = new PixelCanvas(64, 42);
      paintDetailedWarhead(c, head, 5, 21, false);
      return c.finishOutline();
    }

    /* -------------------- PROPELLANTS (5) -------------------- */
    if (key === 'powder_keg') {
      // Pirate wooden gunpowder keg + X-tape & fuse!
      const c = new PixelCanvas(58, 42);
      c.cylH(6, 8, 42, 28, RAMPS.wood, { chamfer: 3 });
      c.box3D(14, 8, 5, 28, dk); c.box3D(35, 8, 5, 28, dk);
      c.box3D(19, 14, 16, 16, red, { chamfer: 1 });
      c.line(44, 10, 52, 5, tan.at(0.85), 2);
      c.spark(53, 5, 5, RAMPS.orange);
      return c.finishOutline();
    }
    if (key === 'powder_chili') {
      // SRIRACHA HOT-SAUCE BOTTLE with green nozzle cap!
      const c = new PixelCanvas(58, 44);
      c.cylV(16, 14, 24, 26, red, { chamfer: 2 });
      c.poly([[23, 14], [28, 3], [33, 14]], RAMPS.toxic); // green squeeze nozzle!
      c.box3D(20, 21, 16, 12, RAMPS.white);
      c.flame(38, 12, 16, 12, 1);
      c.ductTape(14, 26, 28, 6);
      return c.finishOutline();
    }
    if (key === 'powder_rocket') {
      // 2L COLA SODA BOTTLE + MENTOS pack duct-taped as a rocket!
      const c = new PixelCanvas(70, 38);
      c.cylH(18, 10, 38, 18, rub, { chamfer: 3 });
      c.box3D(30, 10, 14, 18, red); // red cola label!
      c.cylH(24, 4, 22, 6, RAMPS.cryo); // mentos roll taped on top!
      c.ductTape(30, 4, 8, 26);
      c.box3D(56, 14, 8, 10, red);
      c.flame(18, 19, 16, 14, -1);
      return c.finishOutline();
    }
    if (key === 'powder_battery') {
      // 3 AA BATTERIES duct-taped together with red wire!
      const c = new PixelCanvas(60, 40);
      for (const by of [6, 15, 24]) {
        c.cylH(8, by, 40, 9, RAMPS.brass);
        c.box3D(8, by, 14, 9, rub);
        c.box3D(48, by + 2, 4, 5, ch);
      }
      c.ductTape(24, 5, 10, 29);
      c.spark(52, 10, 4, RAMPS.arc);
      return c.finishOutline();
    }
    if (key === 'powder_nitro') {
      // Blue camping BUTANE GAS CAN!
      const c = new PixelCanvas(64, 34);
      c.cylH(6, 7, 46, 20, RAMPS.cryo, { chamfer: 3 });
      c.box3D(18, 7, 14, 20, RAMPS.orange);
      c.box3D(52, 12, 8, 10, RAMPS.white);
      c.ductTape(36, 6, 8, 22);
      return c.finishOutline();
    }

    /* -------------------- PRIMERS (4) -------------------- */
    if (key === 'primer_sparkplug') {
      // Salvaged motorcycle SPARK PLUG + red wire!
      const c = new PixelCanvas(60, 30);
      c.box3D(4, 9, 10, 12, stl);
      c.cylH(14, 8, 22, 14, RAMPS.white, { ribs: 5 });
      c.box3D(36, 7, 10, 16, stl, { rivets: true });
      c.line(46, 15, 55, 15, ch.at(0.9), 2);
      c.spark(54, 15, 5, RAMPS.arc);
      return c.finishOutline();
    }
    if (key === 'primer_button') {
      // Red school EMERGENCY ALARM BELL button!
      const c = new PixelCanvas(48, 36);
      c.box3D(4, 16, 40, 16, RAMPS.white, { chamfer: 2 });
      c.cylV(12, 4, 24, 13, red, { chamfer: 2 });
      c.ductTape(4, 24, 40, 6);
      return c.finishOutline();
    }
    if (key === 'primer_radar') {
      // Car rear-parking ULTRASONIC SENSOR + duct tape!
      const c = new PixelCanvas(48, 38);
      c.box3D(6, 16, 36, 16, rub, { chamfer: 2 });
      c.disc(16, 24, 5, ch); c.disc(32, 24, 5, ch);
      c.cylV(21, 5, 6, 11, ch); c.glowLED(24, 5, red, 3);
      return c.finishOutline();
    }
    if (key === 'primer_cap') {
      // Toy 8-shot plastic RED CAP-GUN RING!
      const c = new PixelCanvas(48, 36);
      c.disc(22, 18, 14, red, { hollow: 8 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        c.disc(22 + Math.cos(a) * 11, 18 + Math.sin(a) * 11, 2.5, RAMPS.orange);
      }
      c.spark(38, 8, 4, RAMPS.orange);
      return c.finishOutline();
    }

    /* ============ EXTRA SYNERGY-MATCHED SCRAPYARD JUNK (30 NEW UNIQUE ITEMS!) ============ */
    // --- SHOCK (감전: 배터리·충전기·멀티탭·전기파리채·스턴건!) ---
    if (key === 'shock_charger') {
      // White fast WALL PHONE CHARGER + 2 prongs + coiled USB cable + sparks!
      const c = new PixelCanvas(48, 44);
      c.box3D(10, 8, 26, 28, RAMPS.white, { chamfer: 3 });
      c.box3D(36, 13, 8, 4, ch); c.box3D(36, 25, 8, 4, ch); // wall plug prongs!
      c.wire(10, 22, 4, 34, 24, 38, RAMPS.cryo);
      c.ductTape(14, 17, 18, 8);
      c.spark(44, 19, 5, RAMPS.arc);
      return c.finishOutline();
    }
    if (key === 'shock_powerstrip') {
      // 4-outlet WHITE POWER STRIP with red power switch & sparks!
      const c = new PixelCanvas(76, 30);
      c.box3D(4, 6, 64, 18, RAMPS.white, { chamfer: 2 });
      c.box3D(9, 10, 10, 10, red); // red rocker switch!
      for (const ox of [24, 38, 52]) {
        c.disc(ox + 4, 15, 5, dk, { flat: true });
        c.px(ox + 2, 15, [255, 255, 255]); c.px(ox + 6, 15, [255, 255, 255]);
      }
      c.ductTape(18, 5, 8, 20); c.ductTape(46, 5, 8, 20);
      c.spark(70, 15, 5, RAMPS.arc);
      return c.finishOutline();
    }
    if (key === 'shock_swatter') {
      // Yellow ELECTRIC BUG-ZAPPER RACKET!
      const c = new PixelCanvas(82, 38);
      c.cylH(4, 15, 28, 8, RAMPS.brass);
      c.ductTape(8, 12, 10, 14);
      c.disc(54, 19, 17, RAMPS.brass, { hollow: 13 });
      for (let x = 42; x <= 66; x += 4) c.line(x, 7, x, 31, ch.at(0.8), 1);
      for (let y = 9; y <= 29; y += 5) c.line(40, y, 68, y, ch.at(0.8), 1);
      c.spark(54, 19, 6, RAMPS.arc); c.spark(72, 10, 4, RAMPS.arc);
      return c.finishOutline();
    }
    if (key === 'shock_taser') {
      // Black STUN GUN duct-taped with twin crackling arc prongs!
      const c = new PixelCanvas(50, 34);
      c.box3D(4, 8, 34, 18, rub, { chamfer: 2 });
      c.box3D(14, 12, 10, 6, red);
      c.ductTape(22, 6, 9, 22);
      c.box3D(38, 9, 9, 4, ch); c.box3D(38, 21, 9, 4, ch);
      c.line(46, 11, 42, 17, [255, 255, 255], 2); c.line(42, 17, 46, 23, RAMPS.arc.at(0.95), 2);
      return c.finishOutline();
    }
    if (key === 'shock_jumper_barrel') {
      // Barrel wrapped in thick red/black jumper cables + 2 snapping alligator clamps!
      const c = new PixelCanvas(98, 36);
      c.cylH(2, 12, 74, 12, stl);
      c.coil(16, 8, 52, 20, 5, red);
      c.ductTape(12, 10, 9, 16);
      c.poly([[74, 6], [96, 10], [88, 16], [74, 15]], red);
      c.poly([[74, 21], [96, 26], [88, 30], [74, 29]], rub);
      c.spark(92, 18, 6, RAMPS.arc);
      return c.finishOutline();
    }
    if (key === 'shock_battery_stock') {
      // Giant industrial UPS BACKUP BATTERY BRICK strapped as stock!
      const c = new PixelCanvas(82, 42);
      c.cylH(50, 15, 30, 12, stl);
      c.box3D(4, 6, 48, 30, rub, { chamfer: 2, rivets: true });
      c.box3D(4, 6, 48, 6, RAMPS.brass);
      c.box3D(14, 16, 28, 12, dk);
      for (let x = 17; x <= 37; x += 5) c.rect(x, 19, 3, 6, RAMPS.arc.at(0.95));
      c.ductTape(46, 11, 12, 20);
      c.wire(28, 36, 46, 40, 62, 26, RAMPS.crimson);
      return c.finishOutline();
    }

    // --- CRYO (냉기: 미니 냉장고·소화기·스노우볼·얼음덩어리·아이스바 탄창·쿨링팬!) ---
    if (key === 'cryo_fridge') {
      // White MINI-FRIDGE / ICEBOX jammed under the receiver with frost leaking out!
      const c = new PixelCanvas(52, 52);
      c.box3D(14, 2, 24, 8, dk);
      c.box3D(6, 10, 40, 38, RAMPS.white, { chamfer: 3 });
      c.line(6, 23, 46, 23, dk.at(0.25), 2); // freezer door seam!
      c.box3D(38, 14, 4, 7, ch); c.box3D(38, 28, 4, 12, ch); // chrome handles!
      c.ductTape(4, 34, 44, 7);
      c.poly([[12, 23], [16, 30], [20, 23]], RAMPS.cryo); // icicles!
      c.poly([[26, 23], [29, 28], [32, 23]], RAMPS.cryo);
      return c.finishOutline();
    }
    if (key === 'cryo_extinguisher') {
      // Blue CO2 FIRE EXTINGUISHER tank + black spray horn!
      const c = new PixelCanvas(92, 38);
      c.cylH(6, 10, 56, 20, RAMPS.cryo, { chamfer: 3 });
      c.box3D(20, 12, 24, 14, RAMPS.white); // label!
      c.box3D(62, 14, 10, 10, RAMPS.brass);
      c.poly([[70, 15], [90, 8], [90, 28], [70, 21]], rub); // black CO2 horn!
      c.hoseClamp(16, 8, 24); c.hoseClamp(48, 8, 24);
      c.spark(88, 18, 5, RAMPS.cryo);
      return c.finishOutline();
    }
    if (key === 'cryo_snowglobe') {
      // Glass SNOWGLOBE with frosty crystals taped onto top rail!
      const c = new PixelCanvas(52, 40);
      c.disc(26, 17, 14, RAMPS.cryo);
      c.px(21, 13, [255, 255, 255]); c.px(28, 10, [255, 255, 255]); c.px(32, 18, [255, 255, 255]); c.px(19, 20, [255, 255, 255]);
      c.box3D(14, 28, 24, 8, RAMPS.wood, { chamfer: 1 });
      c.ductTape(10, 31, 32, 7);
      return c.finishOutline();
    }
    if (key === 'cryo_iceblock') {
      // Chunky jagged ICE BLOCK strapped on with silver duct tape!
      const c = new PixelCanvas(42, 34);
      c.poly([[6, 10], [18, 3], [36, 7], [39, 25], [26, 31], [5, 27]], RAMPS.cryo, { bevel: true });
      c.poly([[12, 11], [24, 8], [30, 18], [16, 21]], RAMPS.white);
      c.ductTape(4, 15, 34, 7);
      return c.finishOutline();
    }
    if (key === 'cryo_popsicle_mag') {
      // 3 blue SODA POPSICLES duct-taped side-by-side into a frozen magazine!
      const c = new PixelCanvas(54, 50);
      for (const px of [6, 20, 34]) {
        c.box3D(px + 4, 34, 5, 14, RAMPS.wood);
        c.box3D(px, 6, 13, 30, RAMPS.cryo, { chamfer: 3 });
        c.rect(px + 3, 12, 3, 18, RAMPS.white.at(0.9));
      }
      c.ductTape(4, 22, 46, 8);
      return c.finishOutline();
    }
    if (key === 'cryo_fan_muzzle') {
      // Square blue PC COOLING FAN strapped onto the muzzle!
      const c = new PixelCanvas(48, 40);
      c.box3D(4, 14, 12, 12, dk);
      c.box3D(14, 4, 30, 32, rub, { chamfer: 2, rivets: true });
      c.disc(29, 20, 12, RAMPS.cryo);
      c.poly([[29, 20], [23, 9], [35, 9]], RAMPS.white);
      c.poly([[29, 20], [39, 15], [39, 26]], RAMPS.white);
      c.poly([[29, 20], [23, 31], [34, 31]], RAMPS.white);
      c.ductTape(10, 11, 8, 18);
      return c.finishOutline();
    }

    // --- BURN (화상: 전기 다리미·헤어드라이어·가스버너·성냥갑·지포라이터!) ---
    if (key === 'burn_iron') {
      // Red-hot household ELECTRIC CLOTHES IRON duct-taped on!
      const c = new PixelCanvas(64, 38);
      c.poly([[8, 22], [58, 18], [62, 30], [8, 32]], RAMPS.orange, { bevel: true }); // glowing hot soleplate!
      c.poly([[10, 12], [44, 12], [54, 22], [10, 22]], red, { bevel: true });
      c.box3D(14, 4, 26, 8, RAMPS.white); // iron handle!
      c.ductTape(18, 14, 10, 18);
      c.flame(56, 24, 8, 10, 1);
      return c.finishOutline();
    }
    if (key === 'burn_hairdryer') {
      // Red HAIR DRYER clamped onto barrel blasting roaring flame!
      const c = new PixelCanvas(86, 40);
      c.cylH(12, 8, 52, 18, red, { chamfer: 2 });
      c.box3D(16, 24, 12, 14, rub); // dryer grip!
      c.box3D(62, 10, 8, 14, dk);
      c.ductTape(24, 6, 10, 22); c.hoseClamp(48, 6, 22);
      c.flame(70, 17, 15, 16, 1);
      return c.finishOutline();
    }
    if (key === 'burn_stove') {
      // Portable camping GAS BURNER STOVE jammed under magwell!
      const c = new PixelCanvas(56, 46);
      c.box3D(6, 12, 44, 30, RAMPS.orange, { chamfer: 2, rivets: true });
      c.disc(28, 25, 11, dk); c.disc(28, 25, 7, RAMPS.orange);
      c.disc(44, 34, 4, red); // gas dial knob!
      c.ductTape(4, 10, 48, 7);
      return c.finishOutline();
    }
    if (key === 'burn_matchbox') {
      // Red MATCHBOX stuffed with flaming matches duct-taped on!
      const c = new PixelCanvas(54, 36);
      c.box3D(4, 10, 32, 20, red, { chamfer: 1 });
      c.box3D(8, 14, 24, 12, RAMPS.brass);
      for (const my of [12, 18, 24]) {
        c.rect(36, my, 10, 3, RAMPS.wood.at(0.8));
        c.disc(46, my + 1, 3, red);
      }
      c.flame(46, 18, 8, 12, 1);
      c.ductTape(14, 9, 8, 22);
      return c.finishOutline();
    }
    if (key === 'burn_lighter_scope') {
      // Silver flip-top ZIPPO LIGHTER open and lit on top rail!
      const c = new PixelCanvas(48, 40);
      c.box3D(12, 14, 24, 20, ch, { chamfer: 1 });
      c.poly([[12, 14], [4, 4], [14, 4], [20, 14]], ch); // open lid!
      c.flame(24, 8, 12, 12, 1);
      c.ductTape(8, 28, 32, 8);
      return c.finishOutline();
    }

    // --- EXPLOSION (폭발: 압력밥솥·대전차지뢰·폭죽다발·C4총열·LP가스통!) ---
    if (key === 'exp_pressurecooker') {
      // Hissing steel PRESSURE COOKER BOMB strapped into magwell / stock!
      const c = new PixelCanvas(58, 52);
      c.cylV(8, 14, 42, 34, ch, { chamfer: 3 });
      c.box3D(4, 14, 50, 7, rub); // locking lid!
      c.box3D(24, 6, 10, 9, red); // whistling pressure valve!
      c.spark(29, 5, 5, RAMPS.orange);
      c.ductTape(6, 26, 46, 8);
      return c.finishOutline();
    }
    if (key === 'exp_mine') {
      // Olive circular ANTI-TANK LANDMINE strapped on!
      const c = new PixelCanvas(50, 48);
      c.disc(25, 24, 20, olv);
      c.disc(25, 24, 12, dk);
      c.disc(25, 24, 8, RAMPS.brass, { flat: true });
      c.glowLED(25, 24, RAMPS.crimson, 3);
      c.tapeX(25, 24, 15, 4);
      return c.finishOutline();
    }
    if (key === 'exp_firecracker') {
      // Bundle of 6 bright RED FIRECRACKERS with sizzling fuses!
      const c = new PixelCanvas(54, 46);
      for (const fx of [8, 16, 24, 32, 40]) c.cylV(fx, 10, 8, 32, red, { chamfer: 1 });
      c.ductTape(6, 20, 42, 8);
      c.line(12, 10, 26, 4, tan.at(0.85), 2); c.line(44, 10, 26, 4, tan.at(0.85), 2);
      c.spark(26, 4, 6, RAMPS.orange);
      return c.finishOutline();
    }
    if (key === 'exp_c4_barrel') {
      // Heavy barrel plastered with 3 C4 clay blocks + taped flip phone!
      const c = new PixelCanvas(100, 36);
      c.cylH(2, 12, 92, 12, stl);
      for (const cx of [18, 44, 70]) {
        c.box3D(cx, 6, 20, 24, tan, { chamfer: 1 });
        c.ductTape(cx + 6, 5, 8, 26);
        c.glowLED(cx + 10, 18, RAMPS.crimson, 2);
      }
      return c.finishOutline();
    }
    if (key === 'exp_propane_mag') {
      // Orange camping LP PROPANE CYLINDER jammed into the magwell!
      const c = new PixelCanvas(54, 52);
      c.box3D(16, 2, 22, 8, dk);
      c.cylV(8, 12, 38, 36, RAMPS.orange, { chamfer: 4 });
      c.box3D(16, 8, 22, 6, ch); // valve guard!
      c.ductTape(6, 24, 42, 8);
      return c.finishOutline();
    }

    // --- PHYSICAL / UTILITY / MULTI / PRECISION / CREW JUNK ---
    if (key === 'junk_wateringcan') {
      // Green GARDEN WATERING-CAN ROSE SPOUT jammed on muzzle for multishot spray!
      const c = new PixelCanvas(56, 38);
      c.cylH(2, 13, 20, 12, RAMPS.toxic);
      c.poly([[18, 12], [46, 3], [52, 19], [46, 35], [18, 26]], RAMPS.toxic, { bevel: true });
      c.box3D(45, 4, 7, 30, RAMPS.brass);
      for (let y = 8; y <= 30; y += 5) c.px(49, y, [15, 18, 25]);
      c.ductTape(8, 11, 10, 16);
      return c.finishOutline();
    }
    if (key === 'junk_trumpet') {
      // Gleaming BRASS TRUMPET bell + 3 valves duct-taped as muzzle/barrel!
      const c = new PixelCanvas(64, 38);
      c.cylH(2, 14, 32, 10, RAMPS.brass);
      c.poly([[30, 14], [58, 3], [61, 35], [30, 24]], RAMPS.brass, { bevel: true });
      for (const vx of [14, 20, 26]) c.cylV(vx, 6, 4, 10, ch); // 3 trumpet valves!
      c.ductTape(6, 12, 8, 14);
      return c.finishOutline();
    }
    if (key === 'junk_crowbar') {
      // Iconic RED CROWBAR (빠루!) duct-taped straight onto the gun!
      const c = new PixelCanvas(96, 32);
      c.cylH(4, 12, 74, 9, red);
      c.poly([[76, 12], [90, 4], [94, 10], [82, 20]], ch); // hooked pry claw!
      c.ductTape(14, 9, 12, 15); c.ductTape(52, 9, 12, 15);
      return c.finishOutline();
    }
    if (key === 'junk_sledge') {
      // Heavy iron SLEDGEHAMMER (오함마!) strapped on!
      const c = new PixelCanvas(92, 42);
      c.cylH(4, 16, 62, 10, RAMPS.wood);
      c.box3D(64, 4, 24, 34, dk, { chamfer: 3, rivets: true });
      c.ductTape(16, 13, 12, 16); c.ductTape(46, 13, 12, 16);
      return c.finishOutline();
    }
    if (key === 'junk_camera') {
      // Vintage 35mm FILM CAMERA duct-taped on top rail as a crit scope!
      const c = new PixelCanvas(58, 38);
      c.box3D(8, 8, 42, 22, rub, { chamfer: 2 });
      c.box3D(8, 8, 42, 7, ch);
      c.box3D(22, 3, 14, 6, ch); // prism hump!
      c.disc(34, 20, 9, dk); c.disc(34, 20, 6, RAMPS.cryo);
      c.ductTape(10, 28, 38, 7);
      return c.finishOutline();
    }
    if (key === 'junk_plunger') {
      // Red rubber TOILET PLUNGER (뚫어뻥!) jammed onto the stock/muzzle!
      const c = new PixelCanvas(82, 40);
      c.cylH(24, 16, 56, 8, RAMPS.wood);
      c.ductTape(58, 13, 14, 14);
      c.poly([[4, 4], [26, 12], [26, 28], [4, 36]], red, { bevel: true });
      c.box3D(2, 4, 6, 32, red);
      return c.finishOutline();
    }
    if (key === 'junk_vacuum') {
      // Corrugated VACUUM CLEANER HOSE + suction nozzle duct-taped on!
      const c = new PixelCanvas(84, 36);
      c.cylH(4, 12, 48, 12, rub, { ribs: 5 });
      c.poly([[50, 12], [78, 4], [82, 32], [50, 24]], stl);
      c.ductTape(14, 10, 12, 16);
      c.spark(78, 18, 5, RAMPS.arc);
      return c.finishOutline();
    }
    if (key === 'junk_brick') {
      // Red 3-hole CONSTRUCTION BRICK duct-taped on as heavy impact slab!
      const c = new PixelCanvas(56, 30);
      c.box3D(4, 5, 48, 20, RAMPS.copper, { chamfer: 1 });
      for (const hx of [14, 28, 42]) c.disc(hx, 15, 3, dk, { flat: true });
      c.ductTape(20, 4, 12, 22);
      return c.finishOutline();
    }

    // --- SCI-FI MODEL KIT & ACTION FIGURE DRONE ATTACHMENTS (Star Wars · StarCraft · Gundam!) ---
    if (key === 'fig_xwing') {
      // STAR WARS: Miniature White/Red X-Wing Fighter plastic kit taped onto a toy stand!
      const c = new PixelCanvas(64, 46);
      c.box3D(18, 37, 28, 6, rub, { chamfer: 1 }); // black plastic figure base!
      c.cylV(30, 27, 4, 11, ch); // clear acrylic display peg
      // Upper & lower S-foil wings spread in X shape + red squadron stripes + laser tips
      c.poly([[14, 16], [42, 4], [48, 8], [26, 20]], RAMPS.white, { bevel: true });
      c.poly([[14, 26], [42, 38], [48, 34], [26, 22]], RAMPS.white, { bevel: true });
      c.line(24, 14, 42, 7, red.at(0.95), 2);
      c.line(24, 28, 42, 35, red.at(0.95), 2);
      c.cylH(40, 4, 14, 3, ch); c.cylH(40, 35, 14, 3, ch); // wingtip laser cannons!
      // Long sleek X-Wing fuselage nose & tinted canopy
      c.poly([[8, 17], [58, 19], [58, 23], [8, 25]], RAMPS.white, { bevel: true });
      c.box3D(24, 18, 13, 6, dk, { chamfer: 1 });
      c.rect(26, 19, 8, 3, RAMPS.cryo.at(0.9)); // tinted cockpit glass
      c.disc(16, 19, 3, RAMPS.cryo); // mini R2 socket behind canopy!
      c.box3D(6, 15, 6, 4, red); c.box3D(6, 23, 6, 4, red); // glowing pink/red engines
      c.ductTape(20, 34, 24, 5);
      return c.finishOutline();
    }
    if (key === 'fig_tie') {
      // STAR WARS: Miniature TIE Fighter figure with twin hexagonal solar panels & ball cockpit!
      const c = new PixelCanvas(58, 46);
      c.box3D(16, 38, 26, 6, rub, { chamfer: 1 });
      c.cylV(27, 28, 4, 11, ch);
      // Left & Right Hexagonal TIE Solar Wing Panels (dark steel + silver ribs!)
      c.poly([[6, 11], [15, 4], [19, 4], [19, 36], [15, 36], [6, 29]], dk, { bevel: true });
      c.poly([[52, 11], [43, 4], [39, 4], [39, 36], [43, 36], [52, 29]], dk, { bevel: true });
      c.rect(9, 13, 8, 14, rub.at(0.2)); c.rect(41, 13, 8, 14, rub.at(0.2));
      c.line(6, 20, 19, 20, ch.at(0.85), 2); c.line(39, 20, 52, 20, ch.at(0.85), 2);
      c.cylH(18, 18, 22, 5, stl); // wing struts
      // Central iconic TIE ball cockpit + octagonal front window!
      c.disc(29, 20, 9, stl);
      c.disc(29, 20, 5, dk);
      c.line(25, 20, 33, 20, RAMPS.cryo.at(0.9), 1); c.line(29, 16, 29, 24, RAMPS.cryo.at(0.9), 1);
      c.glowLED(27, 27, RAMPS.toxic, 2); c.glowLED(31, 27, RAMPS.toxic, 2); // twin green laser emitters
      c.ductTape(18, 35, 22, 5);
      return c.finishOutline();
    }
    if (key === 'fig_falcon') {
      // STAR WARS: Miniature Millennium Falcon saucer figure + side cockpit + blue thruster bar!
      const c = new PixelCanvas(58, 48);
      c.box3D(16, 40, 26, 5, rub, { chamfer: 1 });
      c.disc(28, 22, 17, RAMPS.white); // round Corellian saucer hull
      // Iconic front notched mandibles pointing right!
      c.poly([[36, 9], [54, 15], [54, 20], [38, 19]], RAMPS.white, { bevel: true });
      c.poly([[36, 35], [54, 29], [54, 24], [38, 25]], RAMPS.white, { bevel: true });
      c.rect(40, 20, 14, 4, [10, 12, 16]); // mandible gap
      // Offset side cockpit tube + mini radar dish
      c.cylH(32, 31, 16, 6, stl);
      c.rect(44, 32, 4, 4, RAMPS.cryo.at(0.9));
      c.disc(28, 22, 5, stl); // top quad turret ring
      c.disc(22, 13, 3, ch); // sensor dish
      c.rect(11, 17, 3, 10, RAMPS.cryo.at(0.98)); // glowing blue rear engine bar!
      c.ductTape(16, 36, 24, 5);
      return c.finishOutline();
    }
    if (key === 'fig_r2d2') {
      // STAR WARS: Miniature R2-D2 Astromech Droid figure (white cylinder, silver/blue dome, red eye!)
      const c = new PixelCanvas(46, 48);
      c.box3D(11, 40, 24, 6, rub, { chamfer: 1 });
      // Side droid legs
      c.box3D(7, 21, 6, 19, RAMPS.white, { chamfer: 1 });
      c.box3D(33, 21, 6, 19, RAMPS.white, { chamfer: 1 });
      // Cylindrical white droid torso with iconic blue stripes
      c.cylV(13, 18, 20, 20, RAMPS.white, { chamfer: 1 });
      c.rect(16, 22, 14, 3, RAMPS.cryo.at(0.55));
      c.rect(16, 27, 14, 3, RAMPS.cryo.at(0.55));
      c.rect(20, 32, 6, 4, RAMPS.cryo.at(0.55));
      // Rounded silver dome head with blue panels & glowing red photoreceptor!
      c.disc(23, 17, 10, ch);
      c.rect(16, 11, 14, 4, RAMPS.cryo.at(0.55));
      c.box3D(20, 11, 6, 5, dk);
      c.glowLED(23, 13, RAMPS.crimson, 2); // iconic glowing red/black lens
      c.ductTape(12, 36, 22, 5);
      return c.finishOutline();
    }
    if (key === 'fig_deathstar') {
      // STAR WARS: Miniature Death Star battle-station sphere figure + concave superlaser dish!
      const c = new PixelCanvas(50, 50);
      c.box3D(13, 41, 24, 6, rub, { chamfer: 1 });
      c.disc(25, 22, 18, stl); // metallic grey armored sphere
      c.line(7, 23, 43, 23, dk.at(0.2), 2); // iconic equatorial trench!
      c.rect(14, 15, 6, 4, ch.at(0.75)); c.rect(28, 28, 8, 4, dk.at(0.35)); // armor panel greebles
      // Upper-right concave superlaser dish + glowing toxic green laser core!
      c.disc(31, 14, 7, dk);
      c.disc(31, 14, 4, stl);
      c.glowLED(31, 14, RAMPS.toxic, 3);
      c.spark(36, 10, 4, RAMPS.toxic);
      c.ductTape(13, 38, 24, 5);
      return c.finishOutline();
    }
    if (key === 'fig_lightsaber') {
      // STAR WARS: Toy Lightsaber Hilt taped on as a glowing kyber energy amplifier chip!
      const c = new PixelCanvas(58, 34);
      c.cylH(4, 12, 26, 10, ch, { chamfer: 1 }); // chrome lightsaber hilt
      for (const gx of [6, 10, 14]) c.rect(gx, 11, 2, 12, rub.at(0.2)); // black grip ribs
      c.box3D(18, 10, 6, 4, RAMPS.brass); // activation box
      c.glowLED(21, 17, RAMPS.crimson, 2);
      // Glowing cyan laser blade stub!
      c.cylH(30, 13, 24, 8, RAMPS.cryo);
      c.rect(31, 15, 21, 4, [240, 252, 255]);
      c.ductTape(12, 9, 10, 16);
      return c.finishOutline();
    }
    if (key === 'fig_vader') {
      // STAR WARS: Miniature Darth Vader black helmet bust figure with glowing red targeting eyes!
      const c = new PixelCanvas(48, 46);
      c.box3D(12, 38, 24, 6, rub, { chamfer: 1 });
      // Flared iconic samurai-style black Vader helmet dome & cheek flares
      c.disc(24, 17, 13, rub);
      c.poly([[8, 29], [14, 12], [34, 12], [40, 29], [35, 36], [13, 36]], rub, { bevel: true });
      c.line(24, 4, 24, 19, stl.at(0.75), 2); // center helmet crest
      // Glossy sinister lenses + triangular breathing grille!
      c.rect(16, 18, 6, 4, red.at(0.95));
      c.rect(26, 18, 6, 4, red.at(0.95));
      c.poly([[20, 29], [24, 23], [28, 29]], ch); // metallic mouth vent
      c.rect(22, 26, 4, 3, dk.at(0.2));
      c.ductTape(12, 34, 24, 5);
      return c.finishOutline();
    }
    if (key === 'fig_carrier') {
      // STARCRAFT: Limited-Edition Golden Protoss Carrier miniature figure on acrylic stand!
      const c = new PixelCanvas(66, 46);
      c.box3D(19, 38, 28, 6, rub, { chamfer: 1 });
      c.cylV(31, 29, 4, 10, ch);
      // Iconic stepped golden Protoss Carrier hull (multi-tiered oval prow + cyan warp bays!)
      c.poly([[6, 18], [20, 7], [52, 9], [61, 19], [52, 29], [20, 31], [6, 20]], RAMPS.brass, { bevel: true });
      c.poly([[16, 12], [46, 13], [53, 19], [46, 25], [16, 26]], RAMPS.orange, { bevel: true });
      c.rect(22, 10, 18, 3, RAMPS.cryo.at(0.95)); // upper glowing hangar glow
      c.rect(22, 25, 18, 3, RAMPS.cryo.at(0.95)); // lower glowing hangar glow
      c.glowLED(36, 19, RAMPS.cryo, 4); // Protoss Khaydarin cyan core!
      c.spark(58, 12, 4, RAMPS.cryo);
      c.ductTape(20, 34, 26, 5);
      return c.finishOutline();
    }
    if (key === 'fig_probe') {
      // STARCRAFT: Cute Floating Golden Protoss Probe figure with huge glowing cyan optic!
      const c = new PixelCanvas(48, 46);
      c.box3D(12, 38, 24, 6, rub, { chamfer: 1 });
      c.cylV(22, 29, 4, 10, ch);
      // Rounded golden diamond-teardrop Probe body + angled lower fins
      c.poly([[10, 18], [24, 5], [38, 18], [32, 30], [16, 30]], RAMPS.brass, { bevel: true });
      c.poly([[6, 22], [14, 17], [14, 28]], RAMPS.orange);
      c.poly([[42, 22], [34, 17], [34, 28]], RAMPS.orange);
      c.disc(24, 18, 7, dk);
      c.glowLED(24, 18, RAMPS.cryo, 5); // huge glowing cyan Probe eye!
      c.spark(36, 10, 4, RAMPS.arc);
      c.ductTape(13, 35, 22, 5);
      return c.finishOutline();
    }
    if (key === 'fig_mutalisk') {
      // STARCRAFT: Purple Zerg Mutalisk figure with leathery flapping wings & curled tail!
      const c = new PixelCanvas(60, 46);
      c.box3D(18, 38, 24, 6, rub, { chamfer: 1 });
      c.cylV(28, 29, 4, 10, ch);
      // Wide scalloped purple Zerg wings + magenta membranes
      c.poly([[26, 18], [6, 5], [10, 20], [22, 24]], RAMPS.arc, { bevel: true });
      c.poly([[34, 18], [54, 5], [50, 20], [38, 24]], RAMPS.arc, { bevel: true });
      // Armored organic carapace torso + curved tail + fang head
      c.poly([[24, 12], [36, 12], [39, 24], [30, 34], [21, 24]], RAMPS.crimson, { bevel: true });
      c.disc(30, 15, 5, RAMPS.arc);
      c.glowLED(28, 14, RAMPS.orange, 2); c.glowLED(32, 14, RAMPS.orange, 2); // glowing Zerg eyes
      c.ductTape(18, 35, 24, 5);
      return c.finishOutline();
    }
    if (key === 'fig_scourge') {
      // STARCRAFT: Twin Explosive Zerg Scourge suicide figures strapped to a firecracker!
      const c = new PixelCanvas(56, 44);
      c.box3D(16, 36, 24, 6, rub, { chamfer: 1 });
      // Swept-back glowing bio-sac wings + swollen volatile orange acid abdomen!
      c.poly([[28, 16], [6, 6], [14, 24], [26, 22]], RAMPS.arc, { bevel: true });
      c.poly([[28, 16], [50, 6], [42, 24], [30, 22]], RAMPS.arc, { bevel: true });
      c.disc(28, 22, 9, RAMPS.orange); // volatile glowing orange belly sac!
      c.disc(28, 12, 5, RAMPS.crimson);
      c.glowLED(28, 22, RAMPS.crimson, 4);
      c.spark(28, 6, 5, RAMPS.orange);
      c.ductTape(14, 32, 28, 6);
      return c.finishOutline();
    }
    if (key === 'fig_wraith') {
      // STARCRAFT: Terran Wraith stealth fighter figure (sharp twin-tail needle delta!)
      const c = new PixelCanvas(64, 44);
      c.box3D(18, 36, 26, 6, rub, { chamfer: 1 });
      c.cylV(29, 27, 4, 10, ch);
      // Sleek sharp Terran steel-blue Wraith dart hull + twin rear tail fins
      c.poly([[8, 10], [26, 14], [58, 20], [26, 26], [8, 30], [16, 20]], stl, { bevel: true });
      c.poly([[10, 6], [24, 15], [14, 16]], RAMPS.cryo); // upper angled wing fin
      c.poly([[10, 34], [24, 25], [14, 24]], RAMPS.cryo); // lower angled wing fin
      c.box3D(30, 17, 12, 6, dk);
      c.rect(32, 18, 8, 4, RAMPS.orange.at(0.95)); // amber Terran canopy
      c.flame(8, 20, 8, 7, -1); // twin jet thruster flame
      c.ductTape(18, 33, 26, 5);
      return c.finishOutline();
    }
    if (key === 'fig_vessel') {
      // STARCRAFT: Terran Science Vessel figure (spinning circular saucer ring + glowing EMP dome!)
      const c = new PixelCanvas(56, 46);
      c.box3D(16, 38, 24, 6, rub, { chamfer: 1 });
      c.cylV(26, 28, 4, 10, ch);
      // Outer rotating ring + radial struts + central sensor dome!
      c.disc(28, 19, 17, stl, { hollow: 11 });
      c.line(12, 19, 44, 19, ch.at(0.9), 3);
      c.line(28, 3, 28, 35, ch.at(0.9), 3);
      c.disc(28, 19, 8, dk);
      c.glowLED(28, 19, RAMPS.arc, 5); // crackling violet EMP core!
      c.spark(44, 11, 4, RAMPS.arc); c.spark(12, 27, 4, RAMPS.cryo);
      c.ductTape(16, 34, 24, 5);
      return c.finishOutline();
    }
    if (key === 'fig_arbiter') {
      // STARCRAFT: Golden Protoss Arbiter crescent figure with swirling purple Stasis Vortex!
      const c = new PixelCanvas(60, 46);
      c.box3D(18, 38, 24, 6, rub, { chamfer: 1 });
      c.cylV(28, 28, 4, 10, ch);
      // Swept forward-curving golden crescent prongs!
      c.poly([[10, 20], [26, 5], [52, 10], [34, 17], [34, 23], [52, 30], [26, 35]], RAMPS.brass, { bevel: true });
      c.poly([[16, 20], [28, 10], [42, 13], [28, 20], [42, 27], [28, 30]], RAMPS.orange);
      c.glowLED(30, 20, RAMPS.arc, 5); // stasis field vortex crystal!
      c.spark(48, 20, 5, RAMPS.arc);
      c.ductTape(18, 34, 24, 5);
      return c.finishOutline();
    }
    if (key === 'fig_battlecruiser') {
      // STARCRAFT: Terran Battlecruiser figure (iconic T-shaped hammerhead prow + glowing Yamato core!)
      const c = new PixelCanvas(66, 46);
      c.box3D(18, 38, 28, 6, rub, { chamfer: 1 });
      c.cylV(30, 28, 4, 10, ch);
      // Rear engine pod wings + central spine + massive wide hammerhead front bridge!
      c.box3D(6, 10, 14, 20, stl, { chamfer: 2, rivets: true });
      c.cylH(18, 15, 22, 10, dk); // central armored spine
      c.box3D(38, 6, 22, 28, ch, { chamfer: 3, rivets: true }); // iconic hammerhead T-prow!
      c.box3D(42, 10, 14, 20, stl);
      c.glowLED(52, 20, RAMPS.cryo, 5); // charging Yamato Cannon core!
      c.spark(60, 20, 5, RAMPS.orange);
      c.rect(4, 13, 3, 5, RAMPS.orange.at(0.95)); c.rect(4, 22, 3, 5, RAMPS.orange.at(0.95)); // rear thrusters
      c.ductTape(19, 34, 26, 5);
      return c.finishOutline();
    }
    if (key === 'fig_pylon') {
      // STARCRAFT: Glowing Protoss Pylon miniature figure (floating blue crystal + golden cradle!)
      const c = new PixelCanvas(44, 50);
      c.box3D(10, 42, 24, 6, rub, { chamfer: 1 });
      // Golden tripod base prongs cradling the floating Khaydarin crystal!
      c.poly([[10, 38], [22, 26], [34, 38], [28, 42], [16, 42]], RAMPS.brass, { bevel: true });
      c.poly([[14, 18], [22, 4], [30, 18], [22, 34]], RAMPS.cryo, { bevel: true }); // glowing blue crystal!
      c.poly([[18, 18], [22, 8], [26, 18], [22, 28]], RAMPS.white);
      c.spark(22, 6, 5, RAMPS.cryo);
      c.ductTape(11, 37, 22, 5);
      return c.finishOutline();
    }
    if (key === 'fig_gundam') {
      // GUNDAM: Iconic RX-78 Gundam Head Gunpla figure (white helmet, GOLDEN V-FIN, red chin, yellow eyes!)
      const c = new PixelCanvas(54, 48);
      c.box3D(14, 40, 26, 6, rub, { chamfer: 1 });
      // White Gundam head & faceplate + top blue/red camera crest
      c.box3D(14, 13, 26, 24, RAMPS.white, { chamfer: 3 });
      c.box3D(23, 7, 8, 10, RAMPS.white, { chamfer: 1 });
      c.rect(25, 9, 4, 4, RAMPS.cryo.at(0.95)); // head camera sensor
      // Iconic DARK VISOR + twin glowing YELLOW GUNDAM EYES + RED CHIN GUARD!
      c.rect(17, 21, 20, 5, dk.at(0.15));
      c.rect(19, 22, 5, 3, RAMPS.brass.at(0.98));
      c.rect(30, 22, 5, 3, RAMPS.brass.at(0.98));
      c.box3D(23, 31, 8, 6, red, { chamfer: 1 }); // iconic red chin!
      // Sweeping GOLDEN V-FIN ANTENNA + central red gem!
      c.poly([[27, 17], [4, 5], [7, 10], [27, 20]], RAMPS.brass, { bevel: true });
      c.poly([[27, 17], [50, 5], [47, 10], [27, 20]], RAMPS.brass, { bevel: true });
      c.box3D(25, 14, 4, 5, red);
      c.ductTape(14, 36, 26, 5);
      return c.finishOutline();
    }
    if (key === 'fig_zaku') {
      // GUNDAM: Iconic Olive-Green Zeon Zaku II Head figure + GLOWING PINK MONO-EYE + power pipes!
      const c = new PixelCanvas(52, 48);
      c.box3D(14, 40, 24, 6, rub, { chamfer: 1 });
      // Rounded olive-green Zaku dome helmet & snout
      c.disc(26, 19, 14, olv);
      c.box3D(14, 19, 24, 16, olv, { chamfer: 3 });
      // Black mono-eye visor slit + glowing hot-pink/crimson Mono-Eye!
      c.rect(13, 18, 26, 6, rub.at(0.12));
      c.glowLED(30, 21, RAMPS.crimson, 3);
      // Iconic segmented gray/olive power cables wrapping the cheeks!
      c.coil(11, 27, 30, 7, 5, RAMPS.olive);
      c.box3D(22, 26, 8, 10, dk, { chamfer: 1 }); // snout vent
      c.ductTape(13, 36, 26, 5);
      return c.finishOutline();
    }
    if (key === 'fig_haro') {
      // GUNDAM: Cute Bouncing Green Haro spherical mascot robot figure with flapping ears!
      const c = new PixelCanvas(50, 46);
      c.box3D(13, 38, 24, 6, rub, { chamfer: 1 });
      // Flapping top-side Haro ear panels!
      c.poly([[12, 16], [4, 7], [15, 10]], RAMPS.toxic, { bevel: true });
      c.poly([[38, 16], [46, 7], [35, 10]], RAMPS.toxic, { bevel: true });
      // Bright round green Haro body + glowing red/amber robot eyes!
      c.disc(25, 22, 15, RAMPS.toxic);
      c.line(11, 24, 39, 24, dk.at(0.25), 2);
      c.glowLED(19, 19, RAMPS.orange, 3);
      c.glowLED(31, 19, RAMPS.orange, 3);
      c.ductTape(13, 34, 24, 5);
      return c.finishOutline();
    }
    if (key === 'fig_funnel') {
      // GUNDAM: Nu-Gundam Twin White/Black/Gold Fin Funnels (iconic C-shaped wing bits!)
      const c = new PixelCanvas(58, 46);
      c.box3D(16, 38, 26, 6, rub, { chamfer: 1 });
      // Two sleek angled Fin Funnel plates (white + black accent + golden muzzle emitters!)
      for (const [fx, fy] of [[10, 6], [28, 10]]) {
        c.box3D(fx, fy, 16, 26, RAMPS.white, { chamfer: 1 });
        c.box3D(fx + 2, fy + 8, 12, 10, dk); // dark mid-joint
        c.box3D(fx + 10, fy, 6, 7, RAMPS.brass); // gold beam emitter tip
        c.box3D(fx + 10, fy + 19, 6, 7, RAMPS.brass);
        c.glowLED(fx + 14, fy + 13, RAMPS.cryo, 3);
      }
      c.spark(48, 16, 5, RAMPS.brass);
      c.ductTape(14, 33, 30, 6);
      return c.finishOutline();
    }
    if (key === 'fig_sazabi') {
      // GUNDAM: Char's Crimson Red Sazabi Head figure (swept red crest + glowing green mono-eye!)
      const c = new PixelCanvas(54, 48);
      c.box3D(14, 40, 26, 6, rub, { chamfer: 1 });
      // Crimson flared Sazabi helmet + tall commander horn antenna!
      c.poly([[10, 32], [15, 11], [39, 11], [44, 32], [35, 38], [19, 38]], red, { bevel: true });
      c.poly([[25, 12], [29, 2], [32, 12]], RAMPS.brass); // golden commander horn!
      c.rect(16, 20, 22, 6, rub.at(0.12));
      c.glowLED(27, 23, RAMPS.toxic, 3); // iconic bright green Sazabi mono-eye!
      c.box3D(22, 30, 10, 7, RAMPS.brass, { chamfer: 1 }); // gold chin/vent
      c.ductTape(14, 36, 26, 5);
      return c.finishOutline();
    }
    if (key === 'fig_psycho') {
      // GUNDAM: Glowing Emerald-Green Unicorn Psycho-Frame crystal chip + translucent Gunpla runner!
      const c = new PixelCanvas(52, 42);
      c.box3D(6, 8, 40, 26, RAMPS.white, { chamfer: 2, rivets: true });
      // Glowing green Psycho-Frame T-slits across white armor panel!
      c.rect(10, 18, 32, 6, RAMPS.toxic.at(0.95));
      c.rect(23, 10, 6, 22, RAMPS.toxic.at(0.95));
      c.glowLED(26, 21, RAMPS.toxic, 5);
      c.spark(10, 10, 4, RAMPS.toxic); c.spark(42, 32, 4, RAMPS.toxic);
      c.ductTape(14, 30, 24, 6);
      return c.finishOutline();
    }
    if (key === 'fig_vfin') {
      // GUNDAM: Oversized Golden Gunpla V-Fin Antenna Crest taped onto a rail frame!
      const c = new PixelCanvas(60, 40);
      c.box3D(18, 26, 24, 10, dk, { chamfer: 1, rivets: true });
      c.poly([[30, 24], [4, 6], [9, 14], [30, 30]], RAMPS.brass, { bevel: true });
      c.poly([[30, 24], [56, 6], [51, 14], [30, 30]], RAMPS.brass, { bevel: true });
      c.poly([[30, 24], [12, 16], [15, 21], [30, 29]], RAMPS.orange); // inner double-V fin!
      c.poly([[30, 24], [48, 16], [45, 21], [30, 29]], RAMPS.orange);
      c.box3D(27, 20, 6, 9, red, { chamfer: 1 }); // iconic red center jewel
      c.ductTape(20, 29, 20, 6);
      return c.finishOutline();
    }
    if (key === 'fig_freedom') {
      // GUNDAM: Strike Freedom Spread Blue/White/Gold Wing-Rack Booster figure!
      const c = new PixelCanvas(64, 46);
      c.box3D(20, 38, 24, 6, rub, { chamfer: 1 });
      // Spread triple angel wing blades left & right (deep blue + white + golden inner rails!)
      c.poly([[28, 22], [4, 6], [14, 18], [26, 26]], RAMPS.cryo, { bevel: true });
      c.poly([[36, 22], [60, 6], [50, 18], [38, 26]], RAMPS.cryo, { bevel: true });
      c.poly([[28, 24], [6, 24], [16, 30], [28, 28]], RAMPS.white, { bevel: true });
      c.poly([[36, 24], [58, 24], [48, 30], [36, 28]], RAMPS.white, { bevel: true });
      c.line(28, 22, 10, 10, RAMPS.brass.at(0.95), 2);
      c.line(36, 22, 54, 10, RAMPS.brass.at(0.95), 2);
      c.box3D(26, 16, 12, 16, RAMPS.white, { chamfer: 2 });
      c.glowLED(32, 23, RAMPS.brass, 4);
      c.ductTape(20, 34, 24, 5);
      return c.finishOutline();
    }

    const c = new PixelCanvas(40, 28);
    c.box3D(3, 3, 34, 22, acc, { chamfer: 2 });
    c.ductTape(14, 2, 10, 24);
    return c.finishOutline();
  }

  /* ============================================================================
   * 3. METAL SLUG HD DYNAMIC 4-PART CARTRIDGE (108x34 rifle / 88x34 pistol)
   * ============================================================================ */

  // SINGLE SOURCE OF TRUTH: pixel-for-pixel identical detailed warhead artwork used across
  // 1) Warhead Attachment Cards (drawPart), 2) Cartridge Preview & Left HUD, and 3) In-Game Fired Projectiles!
  function paintDetailedWarhead(c, head, x0, cy = 21, isPistol = false) {
    const ox = x0 - 24, oy = cy - 21;
    const red = RAMPS.crimson, rub = RAMPS.rubber, ch = RAMPS.chrome, dk = RAMPS.darkSteel;
    if (head === 'anvil') {
      // Bright RED CRAB CLAW ("꽃게 집게탄")
      c.poly([[30 + ox, 19 + oy], [42 + ox, 6 + oy], [62 + ox, 4 + oy], [78 + ox, 12 + oy], [68 + ox, 16 + oy], [52 + ox, 15 + oy], [38 + ox, 20 + oy]], red, { bevel: true });
      c.poly([[30 + ox, 22 + oy], [44 + ox, 34 + oy], [64 + ox, 35 + oy], [76 + ox, 27 + oy], [62 + ox, 24 + oy], [48 + ox, 25 + oy], [38 + ox, 21 + oy]], RAMPS.orange, { bevel: true });
      for (const tx of [54, 62, 70]) { c.px(tx + ox, 16 + oy, [255, 255, 255]); c.px(tx - 2 + ox, 24 + oy, [255, 255, 255]); }
      c.ductTape(25 + ox, 11 + oy, 8, 20);
    } else if (head === 'drill') {
      // Power-drill chuck + beveled spiral drill bit ("전동 드릴 탄두")
      c.box3D(28 + ox, 12 + oy, 10, 18, rub);
      c.poly([[38 + ox, 10 + oy], [78 + ox, 21 + oy], [38 + ox, 32 + oy]], ch, { bevel: true });
      for (let x = 42; x <= 68; x += 7) c.line(x + ox, 12 + oy + (x - 42) * 0.25, x + 5 + ox, 30 + oy - (x - 42) * 0.25, dk.at(0.18), 2);
      c.ductTape(24 + ox, 11 + oy, 8, 20);
    } else if (head === 'bat') {
      // Spiked wooden baseball bat head ("못박이 빠따 탄두")
      c.poly([[28 + ox, 13 + oy], [70 + ox, 5 + oy], [78 + ox, 14 + oy], [78 + ox, 28 + oy], [70 + ox, 37 + oy], [28 + ox, 29 + oy]], RAMPS.wood, { bevel: true, grain: true });
      for (const [nx, ny, d] of [[46, 10, -1], [62, 7, -1], [54, 32, 1], [68, 35, 1]]) {
        c.poly([[nx - 2 + ox, ny + oy], [nx + 2 + ox, ny + oy], [nx + ox, ny + d * 6 + oy]], ch);
      }
      c.ductTape(24 + ox, 11 + oy, 8, 20);
    } else if (head === 'tnt') {
      // Fat TNT stick + double duct tape + burning spark ("덕테이프 TNT 탄두")
      c.cylH(28 + ox, 9 + oy, 38, 24, red, { chamfer: 2 });
      c.ductTape(24 + ox, 9 + oy, 9, 24); c.ductTape(48 + ox, 8 + oy, 8, 26);
      c.spark(73 + ox, 21 + oy, 7, RAMPS.orange);
    } else if (head === 'ice') {
      // Blue SODA POPSICLE with wooden stick ("소다 아이스바 탄두")
      c.box3D(26 + ox, 17 + oy, 14, 8, RAMPS.wood);
      c.box3D(38 + ox, 8 + oy, 38, 26, RAMPS.cryo, { chamfer: 4 });
      c.rect(46 + ox, 13 + oy, 22, 4, RAMPS.white.at(0.9));
      c.rect(46 + ox, 25 + oy, 22, 4, RAMPS.cryo.at(0.3));
      c.ductTape(24 + ox, 11 + oy, 9, 20);
    } else if (head === 'fire') {
      // Red plastic disposable lighter + chrome hood + roaring flame ("라이터 화염 탄두")
      c.box3D(28 + ox, 11 + oy, 24, 20, red, { chamfer: 1 });
      c.box3D(50 + ox, 12 + oy, 8, 18, ch);
      c.ductTape(24 + ox, 10 + oy, 8, 22);
      c.flame(58 + ox, 21 + oy, 22, 22, 1);
    } else if (head === 'shock') {
      // Red & Black alligator clamps + 9V battery + electric spark ("악어집게 감전 탄두")
      c.box3D(28 + ox, 11 + oy, 22, 20, RAMPS.brass);
      c.poly([[50 + ox, 11 + oy], [76 + ox, 14 + oy], [70 + ox, 20 + oy], [50 + ox, 19 + oy]], red);
      c.poly([[50 + ox, 23 + oy], [76 + ox, 28 + oy], [70 + ox, 31 + oy], [50 + ox, 30 + oy]], rub);
      c.ductTape(24 + ox, 10 + oy, 8, 22);
      c.spark(74 + ox, 21 + oy, 5, RAMPS.arc);
    } else if (head === 'void') {
      // Black bowling ball with 3 finger holes ("볼링공 중력 탄두")
      c.disc(54 + ox, 21 + oy, 16, rub);
      c.disc(59 + ox, 16 + oy, 2, dk); c.disc(63 + ox, 20 + oy, 2, dk); c.disc(58 + ox, 22 + oy, 2, dk);
      c.ductTape(24 + ox, 11 + oy, 12, 20);
    } else {
      // Standard sleek FMJ copper-jacketed warhead (round nose for pistol, sharp spire-point for rifle)
      const wr = head === 'custom' ? RAMPS.cryo : RAMPS.copper;
      if (isPistol) {
        c.poly([[26 + ox, 12 + oy], [40 + ox, 12 + oy], [54 + ox, 14 + oy], [60 + ox, 17 + oy], [62 + ox, 21 + oy], [60 + ox, 25 + oy], [54 + ox, 28 + oy], [40 + ox, 30 + oy], [26 + ox, 30 + oy]], wr, { bevel: true });
        c.line(29 + ox, 15 + oy, 53 + ox, 16 + oy, [255, 242, 220]);
      } else {
        c.poly([[26 + ox, 13 + oy], [42 + ox, 13 + oy], [58 + ox, 16 + oy], [68 + ox, 21 + oy], [58 + ox, 26 + oy], [42 + ox, 29 + oy], [26 + ox, 29 + oy]], wr, { bevel: true });
        c.line(29 + ox, 16 + oy, 56 + ox, 19 + oy, [255, 242, 220]);
      }
    }
  }

  function drawCartridgeCasingHD(ammo, weapon = 'rifle') {
    const isPistol = weapon === 'pistol', isShotgun = weapon === 'shotgun';
    const W = isPistol ? 114 : isShotgun ? 118 : 134, H = 44;
    const c = new PixelCanvas(W, H);
    const bodyEnd = isPistol ? 52 : isShotgun ? 58 : 64;
    const neckEnd = isPistol ? 52 : isShotgun ? 58 : 72;
    const oy = 5;

    // 1) Extractor rim & primer rear (cols 4..12)
    c.cylV(4, 4 + oy, 6, 26, RAMPS.brass, { chamfer: 1 });
    c.box3D(10, 7 + oy, 4, 20, RAMPS.darkSteel, { bevel: false });
    if (ammo.primer === 'spark') { c.spark(4, 17 + oy, 5, RAMPS.arc); }
    else if (ammo.primer === 'button') { c.glowLED(6, 17 + oy, RAMPS.crimson, 3); }
    else if (ammo.primer === 'radar') { c.glowLED(6, 17 + oy, RAMPS.cryo, 3); }
    else if (ammo.primer === 'cap') { c.disc(6, 17 + oy, 3, RAMPS.copper); }

    // 2) Casing Body: Iconic RED plastic 12G hull + tall brass cup for Shotgun, gleaming 3D brass for Pistol/Rifle!
    if (isShotgun) {
      c.cylH(14, 5 + oy, 16, 24, RAMPS.brass, { gloss: 0.38 });
      c.cylH(30, 5 + oy, bodyEnd - 30, 24, RAMPS.crimson, { gloss: 0.25 });
      for (const ry of [9, 14, 19, 24]) c.rect(32, ry + oy, bodyEnd - 34, 1, RAMPS.crimson.at(0.32));
    } else {
      c.cylH(14, 7 + oy, bodyEnd - 14, 20, RAMPS.brass, { gloss: 0.34 });
      if (!isPistol) {
        c.poly([[bodyEnd, 7 + oy], [neckEnd, 10 + oy], [neckEnd, 24 + oy], [bodyEnd, 27 + oy]], RAMPS.brass);
      }
    }

    // 3) Propellant Mid-Band (cols 18..40)
    const pStart = isShotgun ? 30 : 18, pW = isPistol ? 18 : isShotgun ? 14 : 24;
    if (ammo.powder === 'chili') {
      c.cylH(pStart, 8 + oy, pW, 18, RAMPS.crimson);
      c.flame(pStart + 4, 17 + oy, 14, 10, 1);
    } else if (ammo.powder === 'battery') {
      c.box3D(pStart, 8 + oy, pW, 18, RAMPS.darkSteel, { rivets: true });
      c.cylH(pStart + 3, 14 + oy, pW - 6, 6, RAMPS.arc);
    } else if (ammo.powder === 'nitro') {
      c.cylH(pStart, 7 + oy, pW, 20, RAMPS.cryo, { gloss: 0.35 });
    } else if (ammo.powder === 'rocket') {
      c.box3D(pStart, 7 + oy, pW, 20, RAMPS.crimson, { hazard: true });
    } else if (ammo.powder === 'keg') {
      c.box3D(pStart, 8 + oy, pW, 18, RAMPS.crimson);
      c.rect(pStart, 10 + oy, pW, 2, RAMPS.darkSteel.at(0.2));
      c.rect(pStart, 22 + oy, pW, 2, RAMPS.darkSteel.at(0.2));
    }

    // 4) Casing Modifier (cols pStart+pW+2 .. bodyEnd)
    const cStart = pStart + pW + 2, cW = Math.max(10, bodyEnd - cStart);
    if (ammo.casing === 'ice') {
      c.cylH(cStart, 7 + oy, cW, 20, RAMPS.cryo);
      c.poly([[cStart + 2, 7 + oy], [cStart + 6, 1 + oy], [cStart + 10, 7 + oy]], RAMPS.cryo);
      c.poly([[cStart + 4, 27 + oy], [cStart + 8, 33 + oy], [cStart + 12, 27 + oy]], RAMPS.cryo);
    } else if (ammo.casing === 'saw') {
      for (let x = cStart; x < bodyEnd - 4; x += 6) {
        c.poly([[x, 7 + oy], [x + 3, 2 + oy], [x + 5, 7 + oy]], RAMPS.chrome);
        c.poly([[x, 27 + oy], [x + 3, 32 + oy], [x + 5, 27 + oy]], RAMPS.chrome);
      }
    } else if (ammo.casing === 'spring') {
      c.coil(cStart, 5 + oy, cW, 24, 4, RAMPS.cryo);
    } else if (ammo.casing === 'clock') {
      c.box3D(cStart, 3 + oy, Math.min(16, cW), 10, RAMPS.darkSteel);
      c.rect(cStart + 3, 6 + oy, Math.min(10, cW - 6), 4, RAMPS.crimson.at(0.95));
    } else if (ammo.casing === 'tnt') {
      c.cylH(cStart, 7 + oy, cW, 20, RAMPS.crimson);
      c.box3D(cStart + 4, 7 + oy, 4, 20, RAMPS.rubber);
      c.spark(cStart + 10, 4 + oy, 4, RAMPS.orange);
    } else if (ammo.casing === 'shock') {
      c.coil(cStart, 6 + oy, cW, 22, 3, RAMPS.copper);
      c.spark(cStart + Math.floor(cW / 2), 5 + oy, 3, RAMPS.arc);
    }

    // 5) Crisp recessed open case mouth at neckEnd (clearly visible as an empty shell once the warhead is fired!)
    const mouthY = (isShotgun ? 7 : isPistol ? 9 : 11) + oy, mouthH = isShotgun ? 20 : isPistol ? 16 : 12;
    c.rect(neckEnd - 2, mouthY, 3, mouthH, [18, 22, 28]);
    c.rect(neckEnd - 1, mouthY + 2, 2, Math.max(4, mouthH - 4), [8, 10, 14]);
    return c.finishOutline();
  }

  function drawCartridgeWarheadHD(ammo, weapon = 'rifle') {
    const isPistol = weapon === 'pistol', isShotgun = weapon === 'shotgun';
    const W = isPistol ? 114 : isShotgun ? 118 : 134, H = 44;
    const c = new PixelCanvas(W, H);
    const neckEnd = isPistol ? 52 : isShotgun ? 58 : 72;
    paintDetailedWarhead(c, ammo.head, neckEnd - 2, 22, isPistol || isShotgun);
    return c.finishOutline();
  }

  // Standalone warhead-only sprite (ZERO brass casing!) — 100% identical to attachment card & cartridge warhead!
  function drawWarheadOnlyHD(head = 'standard', isPistol = false) {
    const W = head === 'standard' || head === 'custom' ? (isPistol ? 44 : 50) : 64, H = 42;
    const c = new PixelCanvas(W, H);
    paintDetailedWarhead(c, head, 4, 21, isPistol);
    return c.finishOutline(0.95, { rust: 0.14, grime: 0.12, seed: 515 });
  }

  /* ============================================================================
   * 4. FULL-CHASSIS METAL SLUG KEY PART TRANSFORMATIONS (9 Key Parts x T1/T2/T3!)
   *    Mounted cleanly around receiver/handguard/under-frame at z=1.6 so the ENTIRE
   *    weapon silhouette & finish transforms without blocking scopes, barrels, or mags!
   * ============================================================================ */

  function drawKeyPartChassis(id, tier, colorHex, isPistol = false) {
    const acc = customRamp(colorHex || '#f2c575');
    // Offset coordinate origin: rifle core (0,0) maps to (16, 18) inside (232 x 96); pistol (0,0) maps to (16, 18) inside (164 x 96)
    const ox = 16, oy = 18;
    const W = isPistol ? 164 : 232, H = 96;
    const c = new PixelCanvas(W, H);
    const dk = RAMPS.darkSteel, stl = RAMPS.steel, ch = RAMPS.chrome, rub = RAMPS.rubber;
    const hx = isPistol ? ox + 56 : ox + 126; // forward handguard / slide zone
    const rx = isPistol ? ox + 18 : ox + 22;  // rear receiver zone

    if (id === 'overheat' || id === 'sg_dragonsbreath') {
      // Bolted furnace radiator ribs along handguard + glowing orange-hot magma core + copper exhaust stacks!
      const finEnd = isPistol ? ox + 120 : ox + 188;
      for (let x = hx + 4; x < finEnd; x += 9) {
        c.box3D(x, oy + 6, 5, 26, RAMPS.copper, { chamfer: 1 });
        c.rect(x + 1, oy + 14, 3, 9, RAMPS.orange.at(0.95));
      }
      // Glowing molten furnace core grate on receiver
      c.box3D(rx + 28, oy + 11, 30, 14, dk, { rivets: true });
      c.rect(rx + 31, oy + 14, 24, 8, RAMPS.orange.at(0.95));
      for (let x = rx + 35; x < rx + 53; x += 5) c.rect(x, oy + 13, 2, 10, dk.at(0.2));
      c.ductTape(hx - 2, oy + 9, 8, 20);
      if (tier >= 2) {
        // Twin angled copper exhaust pipes venting out the rear-top!
        c.cylH(rx - 10, oy + 3, 28, 7, RAMPS.copper);
        c.flame(rx - 12, oy + 6, 12, 10, -1);
        c.cylH(hx + 10, oy + 30, isPistol ? 44 : 52, 6, RAMPS.orange);
      }
      if (tier >= 3) {
        // Tier 3 Solar/Magma Overdrive: roaring furnace flame vents + blazing radiator crown!
        c.flame(finEnd - 4, oy + 8, 16, 12, 1);
        c.flame(rx + 42, oy + 10, 14, 10, 1);
        c.spark(hx + 28, oy + 4, 6, RAMPS.orange);
      }
    } else if (id === 'grenade_gun' || id === 'sg_flak') {
      // Heavy bolted olive/hazard artillery shroud + rotary 40mm drum breech + brass shell rack!
      const sw = isPistol ? 66 : 86;
      c.box3D(hx - 6, oy + 7, sw, 26, RAMPS.olive, { chamfer: 2, rivets: true });
      c.box3D(hx, oy + 11, sw - 12, 8, RAMPS.orange, { hazard: true });
      c.box3D(hx + sw - 10, oy + 4, 12, 32, dk, { chamfer: 1, rivets: true }); // heavy artillery collar!
      // Bulging rotary 40mm drum side-guard
      c.disc(rx + (isPistol ? 36 : 56), oy + 26, tier >= 2 ? 15 : 12, dk);
      c.disc(rx + (isPistol ? 36 : 56), oy + 26, tier >= 2 ? 10 : 7, RAMPS.olive);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        c.disc(rx + (isPistol ? 36 : 56) + Math.cos(a) * (tier >= 2 ? 7 : 5), oy + 26 + Math.sin(a) * (tier >= 2 ? 7 : 5), 2.5, RAMPS.brass);
      }
      if (tier >= 2) {
        // 40mm yellow-tipped brass grenades strapped in a rack along the receiver!
        for (let x = rx + 6; x <= rx + 26; x += 6) {
          c.cylV(x, oy + 10, 5, 13, RAMPS.brass);
          c.rect(x + 1, oy + 8, 3, 3, RAMPS.orange.at(0.95));
        }
        c.ductTape(rx + 4, oy + 16, 28, 5);
      }
      if (tier >= 3) {
        // Tier 3 Siege / Nuke Mortar Cage + glowing warhead core!
        c.box3D(hx + 8, oy + 32, sw - 20, 12, dk, { chamfer: 2, rivets: true });
        c.glowLED(hx + sw - 4, oy + 19, RAMPS.crimson, 4);
        c.spark(hx + sw + 2, oy + 12, 5, RAMPS.orange);
      }
    } else if (id === 'rammer' || id === 'sg_recoil' || id === 'cs_rammer' || id === 'cs_bulldozer_hull') {
      // Riveted Mad Max bulldozer ram-plow & front steel spikes welded onto the forward frame!
      const px0 = isPistol ? ox + 98 : ox + 152;
      c.box3D(px0 - 18, oy + 9, 26, 22, RAMPS.orange, { hazard: true, rivets: true });
      c.poly([[px0 + 4, oy + 4], [px0 + 42, oy + 20], [px0 + 36, oy + 38], [px0, oy + 34]], dk, { bevel: true });
      c.poly([[px0 + 8, oy + 8], [px0 + 36, oy + 20], [px0 + 30, oy + 33], [px0 + 6, oy + 30]], RAMPS.rust, { bevel: true });
      // Welded iron bumper spikes!
      c.poly([[px0 + 28, oy + 12], [px0 + 48, oy + 14], [px0 + 32, oy + 20]], ch);
      c.poly([[px0 + 26, oy + 24], [px0 + 46, oy + 28], [px0 + 28, oy + 33]], ch);
      c.hoseClamp(px0 - 8, oy + 7, 26);
      if (tier >= 2) {
        // Heavy steel tow chain + serrated lower ramming jaw!
        for (let x = rx + 14; x < px0 - 10; x += 8) c.box3D(x, oy + 28, 6, 5, stl, { chamfer: 1 });
        c.poly([[px0 + 18, oy + 2], [px0 + 44, oy - 2], [px0 + 30, oy + 12]], ch);
      }
      if (tier >= 3) {
        // Tier 3 Titan Charge: blazing hot-forged bulldozer tusks & exhaust sparks!
        c.poly([[px0 + 34, oy + 16], [px0 + 58, oy + 20], [px0 + 34, oy + 26]], RAMPS.orange);
        c.flame(px0 - 18, oy + 20, 14, 12, -1);
        c.spark(px0 + 54, oy + 20, 6, RAMPS.orange);
      }
    } else if (id === 'sg_slug') {
      // Heavy bolted anti-tank rail-cannon shroud + thick bronze-brass cannon bore collar + amber magnetic coils!
      const sw = isPistol ? 66 : 82;
      c.box3D(hx - 6, oy + 7, sw, 26, dk, { chamfer: 2, rivets: true });
      c.cylH(hx - 2, oy + 12, sw + 4, 15, RAMPS.steel, { gloss: 0.25 });
      c.box3D(hx + sw - 12, oy + 4, 14, 32, RAMPS.brass, { chamfer: 1, rivets: true }); // massive slug bore collar
      c.coil(hx + 6, oy + 9, sw - 22, 22, 4, RAMPS.orange);
      c.box3D(rx + 14, oy + 10, 34, 18, RAMPS.rust, { chamfer: 2, rivets: true });
      c.glowLED(rx + 30, oy + 19, RAMPS.orange, 3);
      if (tier >= 2) {
        c.box3D(hx + 8, oy + 3, sw - 10, 6, RAMPS.brass, { chamfer: 1 });
        c.box3D(hx + 8, oy + 31, sw - 10, 6, RAMPS.brass, { chamfer: 1 });
        c.spark(hx + sw + 2, oy + 19, 5, RAMPS.orange);
      }
      if (tier >= 3) {
        c.line(rx + 30, oy + 19, hx + sw + 10, oy + 19, RAMPS.orange.at(0.95), 3);
        c.spark(hx + sw + 10, oy + 19, 7, RAMPS.cryo);
      }
    } else if (id === 'sg_blunderbuss') {
      // Flared brass pirate blunderbuss funnel clamped with rusted chains & scrap nails!
      const fx = hx + 2;
      c.box3D(rx + 12, oy + 10, 36, 18, RAMPS.wood, { chamfer: 1, rivets: true });
      c.ductTape(rx + 28, oy + 9, 10, 20);
      c.poly([[fx, oy + 11], [fx + 48, oy + 2], [fx + 56, oy + 6], [fx + 56, oy + 34], [fx + 48, oy + 38], [fx, oy + 28]], RAMPS.brass, { bevel: true });
      c.poly([[fx + 46, oy + 6], [fx + 55, oy + 9], [fx + 55, oy + 31], [fx + 46, oy + 34]], dk);
      c.hoseClamp(fx + 6, oy + 10, 20);
      if (tier >= 2) {
        for (let y = oy + 8; y <= oy + 30; y += 7) c.line(fx + 52, y, fx + 64, y + (y < oy + 19 ? -3 : 3), ch.at(0.9), 2);
        c.box3D(hx - 14, oy + 26, 26, 10, RAMPS.rust, { rivets: true });
      }
      if (tier >= 3) {
        c.flame(fx + 56, oy + 19, 14, 16, 1);
        c.spark(fx + 62, oy + 10, 6, RAMPS.orange);
      }
    } else if (id === 'sg_tesla' || id === 'cs_rail_chassis' || id === 'ps_carrier_mothership') {
      // Twin copper Tesla coils + salvaged car battery strapped to receiver + crackling violet arcs!
      c.box3D(rx + 10, oy + 9, 32, 22, dk, { chamfer: 2, rivets: true });
      c.rect(rx + 14, oy + 13, 10, 5, RAMPS.crimson.at(0.9));
      c.rect(rx + 28, oy + 13, 10, 5, RAMPS.arc.at(0.95));
      c.ductTape(rx + 20, oy + 8, 9, 24);
      c.coil(hx - 2, oy + 8, 56, 24, 6, RAMPS.copper);
      c.disc(hx + 54, oy + 19, 8, ch);
      c.glowLED(hx + 54, oy + 19, RAMPS.arc, 4);
      if (tier >= 2) {
        c.cylV(hx + 16, oy - 4, 8, 16, RAMPS.copper);
        c.cylV(hx + 38, oy - 4, 8, 16, RAMPS.copper);
        c.line(hx + 20, oy - 3, hx + 42, oy - 3, [225, 205, 255], 2);
      }
      if (tier >= 3) {
        c.line(hx + 20, oy - 3, hx + 58, oy + 19, [235, 225, 255], 2);
        c.spark(hx + 58, oy + 19, 7, RAMPS.arc);
        c.spark(hx + 30, oy - 4, 5, RAMPS.cryo);
      }
    } else if (id === 'sg_cryo') {
      // Pressurized liquid-nitrogen cryo tank + frozen serrated icicle shroud along shotgun pump!
      c.box3D(rx + 12, oy + 9, 34, 20, dk, { chamfer: 2 });
      c.cylH(rx + 15, oy + 12, 28, 14, RAMPS.cryo, { gloss: 0.4 });
      c.hoseClamp(rx + 26, oy + 10, 18);
      c.box3D(hx - 4, oy + 9, 58, 22, RAMPS.cryo, { chamfer: 2 });
      for (let x = hx + 2; x < hx + 50; x += 12) {
        c.poly([[x, oy + 9], [x + 8, oy + 9], [x + 4, oy - 2]], ch);
        c.poly([[x + 2, oy + 31], [x + 10, oy + 31], [x + 6, oy + 41]], RAMPS.cryo);
      }
      if (tier >= 2) {
        c.wire(rx + 44, oy + 19, hx + 6, oy + 34, hx + 28, oy + 28, RAMPS.cryo);
        c.spark(hx + 24, oy + 2, 5, RAMPS.cryo);
      }
      if (tier >= 3) {
        c.poly([[hx + 48, oy + 8], [hx + 72, oy + 19], [hx + 48, oy + 30]], ch);
        c.spark(hx + 68, oy + 19, 7, RAMPS.cryo);
      }
    } else if (id === 'elemental') {
      // Triple salvaged glowing glass vials (Fire + Cryo + Arc) plumbed along the receiver with copper pipes & duct tape!
      const vx = isPistol ? ox + 26 : ox + 36;
      const gap = isPistol ? 22 : 28;
      const vials = [
        [vx, RAMPS.orange],
        [vx + gap, RAMPS.cryo],
        [vx + gap * 2, RAMPS.arc]
      ];
      c.cylH(vx - 6, oy + 18, gap * 2 + 26, 5, RAMPS.copper);
      for (const [x, ramp] of vials) {
        c.box3D(x, oy + 9, 14, 22, dk, { chamfer: 2 });
        c.cylV(x + 2, oy + 11, 10, 18, ramp, { gloss: 0.35 });
        c.ductTape(x - 1, oy + 17, 16, 5);
      }
      if (tier >= 2) {
        // Copper plasma bridge + sparks jumping across all 3 elemental canisters!
        c.coil(vx + 8, oy + 28, gap * 2, 8, 5, RAMPS.copper);
        c.spark(vx + 7, oy + 7, 4, RAMPS.orange);
        c.spark(vx + gap + 7, oy + 7, 4, RAMPS.cryo);
        c.spark(vx + gap * 2 + 7, oy + 7, 4, RAMPS.arc);
      }
      if (tier >= 3) {
        // Tier 3 Supernova / Tempest: glowing tri-elemental conduit wrapping the front handguard!
        c.cylH(hx + 6, oy + 8, isPistol ? 52 : 62, 5, RAMPS.cryo);
        c.cylH(hx + 6, oy + 26, isPistol ? 52 : 62, 5, RAMPS.orange);
        c.spark(hx + (isPistol ? 54 : 64), oy + 19, 6, RAMPS.arc);
      }
    } else if (id === 'commander' || id === 'sg_squad' || id === 'cs_squad' || id === 'cs_fortress_hull') {
      // Field-radio command unit with glowing radar screen + tall rear whip antenna + brass command plate!
      c.box3D(rx + 2, oy + 9, 34, 20, RAMPS.olive, { chamfer: 2, rivets: true });
      c.rect(rx + 6, oy + 13, 18, 12, [12, 26, 20]); // glowing tactical radar CRT!
      c.disc(rx + 15, oy + 19, 4, RAMPS.toxic, { flat: true });
      c.glowLED(rx + 29, oy + 14, RAMPS.brass, 2);
      // Tall whip comm antenna sprouting cleanly behind the scope zone!
      c.box3D(rx - 4, oy + 4, 8, 12, dk);
      c.line(rx, oy + 4, rx - 8, oy - 14, ch.at(0.9), 2);
      c.glowLED(rx - 8, oy - 14, RAMPS.orange, 2);
      if (tier >= 2) {
        // Mini folding tactical dish + gold commander chevrons on handguard!
        c.poly([[rx + 12, oy + 6], [rx + 4, oy - 10], [rx + 24, oy - 6]], ch);
        c.box3D(hx + 12, oy + 12, 26, 14, RAMPS.brass, { chamfer: 1, rivets: true });
      }
      if (tier >= 3) {
        // Tier 3 Grand Salvo / Drone Armada: twin comm masts + bright golden command beacon!
        c.line(rx + 28, oy + 8, rx + 34, oy - 14, RAMPS.brass.at(0.95), 2);
        c.glowLED(rx + 34, oy - 14, RAMPS.cryo, 3);
        c.spark(rx - 8, oy - 14, 5, RAMPS.brass);
      }
    } else if (id === 'vampire' || id === 'sg_vampire') {
      // Blood-rusted crimson scrap-iron fangs along handguard + crimson IV blood tube from grip to chamber!
      const fx0 = hx;
      const fend = isPistol ? ox + 124 : ox + 190;
      c.box3D(fx0 - 4, oy + 9, fend - fx0 + 4, 22, RAMPS.crimson, { chamfer: 2, rivets: true });
      // Jagged serrated iron fangs along bottom of handguard!
      for (let x = fx0; x < fend - 6; x += 12) {
        c.poly([[x, oy + 30], [x + 9, oy + 30], [x + 4, oy + 41]], ch);
      }
      // Red IV blood tube feeding from pistol grip into receiver!
      c.wire(rx + 8, oy + 44, rx + 32, oy + 38, rx + 52, oy + 22, RAMPS.crimson);
      c.ductTape(rx + 24, oy + 34, 8, 8);
      if (tier >= 2) {
        // Glowing red glass blood reservoir strapped onto the receiver!
        c.box3D(rx + 16, oy + 10, 26, 18, dk, { chamfer: 2 });
        c.cylH(rx + 19, oy + 13, 20, 12, RAMPS.crimson, { gloss: 0.35 });
        c.glowLED(rx + 29, oy + 19, RAMPS.crimson, 3);
      }
      if (tier >= 3) {
        // Tier 3 Blood Frenzy / Crimson Reaper: twin wicked crimson blades & pulsing blood-core!
        c.poly([[fend - 18, oy + 8], [fend + 14, oy + 2], [fend - 2, oy + 16]], RAMPS.crimson);
        c.poly([[fend - 18, oy + 30], [fend + 14, oy + 38], [fend - 2, oy + 24]], RAMPS.crimson);
        c.spark(fend + 10, oy + 20, 5, RAMPS.crimson);
      }
    } else if (id === 'ricochet') {
      // Angled salvaged mirror-steel prism deflectors & glowing cyan bounce rails!
      const px0 = hx - 6;
      const pw = isPistol ? 66 : 74;
      c.poly([[px0, oy + 10], [px0 + 18, oy + 5], [px0 + pw, oy + 10], [px0 + pw - 10, oy + 32], [px0, oy + 28]], ch, { bevel: true });
      c.line(px0 + 8, oy + 14, px0 + pw - 8, oy + 14, RAMPS.cryo.at(0.95), 2);
      c.line(px0 + 8, oy + 25, px0 + pw - 12, oy + 25, RAMPS.cryo.at(0.95), 2);
      // Coiled spring bumper on receiver!
      c.coil(rx + 16, oy + 12, 34, 14, 5, RAMPS.cryo);
      if (tier >= 2) {
        // Twin angled mirror-prism bounce fins!
        c.poly([[px0 + pw - 14, oy + 8], [px0 + pw + 12, oy + 1], [px0 + pw + 4, oy + 14]], RAMPS.cryo);
        c.poly([[px0 + pw - 14, oy + 30], [px0 + pw + 12, oy + 37], [px0 + pw + 4, oy + 24]], RAMPS.cryo);
      }
      if (tier >= 3) {
        // Tier 3 Prism Storm / Sawblade Orbit: razor-bright bouncing electric zig-zag arc!
        c.line(rx + 20, oy + 19, px0 + 18, oy + 10, [225, 252, 255], 2);
        c.line(px0 + 18, oy + 10, px0 + 42, oy + 28, [225, 252, 255], 2);
        c.line(px0 + 42, oy + 28, px0 + pw + 8, oy + 18, [225, 252, 255], 2);
        c.spark(px0 + pw + 8, oy + 18, 6, RAMPS.cryo);
      }
    } else if (id === 'demolition' || id === 'cs_saw_chassis' || id === 'ps_drone_hive') {
      // Black-and-yellow hazard blast shield + duct-taped C4 bricks + red LED countdown timer!
      c.box3D(hx - 4, oy + 8, isPistol ? 62 : 70, 24, RAMPS.brass, { hazard: true, chamfer: 2, rivets: true });
      // Strapped C4 clay brick + digital red countdown timer on receiver
      c.box3D(rx + 16, oy + 10, 32, 18, RAMPS.tan, { chamfer: 1 });
      c.ductTape(rx + 26, oy + 9, 10, 20);
      c.box3D(rx + 20, oy + 14, 14, 9, dk);
      c.rect(rx + 22, oy + 17, 10, 3, RAMPS.crimson.at(0.95));
      c.wire(rx + 46, oy + 18, hx - 2, oy + 30, hx + 14, oy + 26, RAMPS.crimson);
      if (tier >= 2) {
        // Twin strapped red TNT / frag canisters along lower handguard!
        c.cylH(hx + 6, oy + 28, 36, 9, RAMPS.crimson);
        c.ductTape(hx + 18, oy + 26, 10, 13);
        c.glowLED(hx + 42, oy + 18, RAMPS.crimson, 3);
      }
      if (tier >= 3) {
        // Tier 3 Nuke Warhead / Chain Detonator: glowing nuclear warning core + sizzling fuses!
        c.disc(hx + 30, oy + 19, 10, dk);
        c.disc(hx + 30, oy + 19, 7, RAMPS.orange);
        c.glowLED(hx + 30, oy + 19, RAMPS.crimson, 4);
        c.spark(hx + 46, oy + 32, 6, RAMPS.orange);
      }
    } else {
      // chrono: antique tarnished bronze clockwork gears + pocket-watch dial + glowing violet/cyan hourglass tube!
      const gx = rx + (isPistol ? 24 : 36);
      c.disc(gx, oy + 19, 13, RAMPS.brass);
      c.disc(gx, oy + 19, 8, dk);
      c.poly([[gx - 5, oy + 13], [gx + 5, oy + 13], [gx, oy + 19], [gx + 5, oy + 25], [gx - 5, oy + 25], [gx, oy + 19]], RAMPS.arc);
      // Glowing cyan-violet hourglass plasma tube along handguard
      c.box3D(hx - 2, oy + 11, isPistol ? 58 : 66, 16, dk, { chamfer: 2, rivets: true });
      c.cylH(hx + 4, oy + 14, isPistol ? 46 : 54, 10, RAMPS.arc, { gloss: 0.35 });
      c.hoseClamp(hx + 16, oy + 10, 18);
      if (tier >= 2) {
        // Second interlocking bronze cogwheel + glowing violet time-ring!
        c.disc(gx + 22, oy + 14, 9, RAMPS.copper);
        c.disc(gx + 22, oy + 14, 4, RAMPS.arc);
        c.coil(hx + 10, oy + 9, isPistol ? 36 : 44, 20, 4, RAMPS.brass);
      }
      if (tier >= 3) {
        // Tier 3 Void Collapse / Hyper Accel: triple astrolabe gears + bright cyan temporal arcs!
        c.disc(hx + 28, oy + 19, 12, RAMPS.brass, { hollow: 8 });
        c.spark(gx, oy + 6, 5, RAMPS.cryo);
        c.spark(hx + (isPistol ? 48 : 58), oy + 19, 6, RAMPS.arc);
      }
    }
    return c.finishOutline(0.92, { rust: 0.24, grime: 0.22, seed: 800 + tier * 31 });
  }

  // Legacy small preview icon helper (kept for compatibility if called directly)
  function drawKeyPartHD(id, tier, colorHex) {
    return drawKeyPartChassis(id, tier, colorHex, false);
  }

  /* ============================================================================
   * 5. CACHED PUBLIC RENDERERS & UNIFIED HD WEAPON ASSEMBLY
   * ============================================================================ */

  const imgCache = new Map();

  function getCached(key, builder) {
    let img = imgCache.get(key);
    if (!img) {
      img = builder().toImage();
      imgCache.set(key, img);
    }
    return img;
  }

  function partImage(key, accentHex, tint = null, partSeed = 0) {
    const tKey = tint ? Object.values(tint).join(',') : '0';
    const vTag = partSeed & 7;
    return getCached(`p|${key}|${accentHex}|${tKey}|${vTag}`, () => {
      const pc = drawPartHD(key, accentHex, tint);
      // Subtle weathered workshop paint/tape tag so neighboring attachments still look distinct without shiny neon dots!
      if (vTag >= 1 && pc.w > 18 && pc.h > 14) {
        const tagRamp = [RAMPS.rust, RAMPS.brass, RAMPS.crimson, RAMPS.cryo, RAMPS.olive, RAMPS.orange, RAMPS.tape][vTag - 1];
        const tx = Math.max(3, Math.min(pc.w - 6, Math.round(pc.w * (0.28 + (vTag % 3) * 0.22))));
        const ty = Math.max(3, Math.min(pc.h - 6, Math.round(pc.h * 0.45)));
        if (pc.has(tx, ty)) {
          pc.rect(tx - 1, ty - 1, 3, 2, tagRamp.at(0.62));
          pc.px(tx - 1, ty - 1, tagRamp.at(0.82));
        }
      }
      return pc;
    });
  }

  function cartridgeLayers(ammo, weapon = 'rifle') {
    const wTag = weapon === 'pistol' ? 'p' : weapon === 'shotgun' ? 's' : 'r';
    const ck = `cart-case|${wTag}|${ammo.casing}|${ammo.powder}|${ammo.primer}`;
    const wk = `cart-head|${wTag}|${ammo.head}`;
    return {
      casing: getCached(ck, () => drawCartridgeCasingHD(ammo, weapon)),
      warhead: getCached(wk, () => drawCartridgeWarheadHD(ammo, weapon))
    };
  }

  function warheadOnlyImage(ammoOrHead = 'standard', isPistol = false) {
    if (ammoOrHead && typeof ammoOrHead === 'object' && ammoOrHead.headKey) {
      return partImage(ammoOrHead.headKey, ammoOrHead.headColor || '#f2c575', ammoOrHead.headTint || null, ammoOrHead.headSeed || 0);
    }
    const head = (typeof ammoOrHead === 'string' ? ammoOrHead : ammoOrHead?.head) || 'standard';
    const k = `warhead-only|${isPistol ? 'p' : 'r'}|${head}`;
    return getCached(k, () => drawWarheadOnlyHD(head, isPistol));
  }

  function keyPartImage(keystone, isPistol = false) {
    const res = globalThis.IronKeystones?.resolve?.(keystone);
    if (!res) return null;
    const k = `ks2|${isPistol ? 'p' : 'r'}|${res.base.id}|${res.tier}|${res.color}`;
    return { ...getCached(k, () => drawKeyPartChassis(res.base.id, res.tier, res.color, isPistol)), res };
  }

  // Epic (영웅) & Legendary (전설) Live2D Pixel FX Overlays (blinking lights, crackling sparks, dancing flames, frost glints!)
  function live2dPartFX(key, rarity, x, y, w, h, mounted = false) {
    if (rarity !== 'epic' && rarity !== 'legendary') return '';
    const k = String(key || '');
    const p = Math.max(2, Math.round(Math.min(w, h) * (mounted ? 0.08 : 0.055)));
    const f = n => +n.toFixed(1);
    const out = [];

    if (/shock|battery|rail|tesla|sparkplug|emp|reactor/.test(k)) {
      // Crackling electric pixel lightning bolts & alternating violet/white sparks!
      out.push(`<g class="l2d-spark-a"><rect x="${f(x + w * .72)}" y="${f(y + h * .14)}" width="${p}" height="${p * 2}" fill="#ffffff"/><rect x="${f(x + w * .72 + p)}" y="${f(y + h * .14 + p)}" width="${p * 2}" height="${p}" fill="#d2b2f0"/><rect x="${f(x + w * .72 + p * 2)}" y="${f(y + h * .14 + p * 2)}" width="${p}" height="${p * 2}" fill="#ffffff"/></g>`);
      out.push(`<g class="l2d-spark-b"><rect x="${f(x + w * .18)}" y="${f(y + h * .68)}" width="${p * 2}" height="${p}" fill="#d2b2f0"/><rect x="${f(x + w * .18 + p)}" y="${f(y + h * .68 - p)}" width="${p}" height="${p * 2}" fill="#ffffff"/></g>`);
    } else if (/burn|torch|fire|chili|iron|hairdryer|stove|lighter|matchbox/.test(k)) {
      // Dancing retro 2-bit pixel flame flickers + rising ember pixels!
      out.push(`<g class="l2d-flame-a"><rect x="${f(x + w * .76)}" y="${f(y + h * .28)}" width="${p * 2}" height="${p * 2}" fill="#e4ae5e"/><rect x="${f(x + w * .76 + p)}" y="${f(y + h * .28 - p)}" width="${p}" height="${p}" fill="#fff3b8"/></g>`);
      out.push(`<g class="l2d-ember"><rect x="${f(x + w * .68)}" y="${f(y + h * .20)}" width="${p}" height="${p}" fill="#ff9e44"/><rect x="${f(x + w * .82)}" y="${f(y + h * .44)}" width="${p}" height="${p}" fill="#ffe169"/></g>`);
    } else if (/exp|tnt|c4|bomb|mine|detonator|grenade|firecracker|button|gl_shell|propane|pressurecooker/.test(k)) {
      // Blinking red C4/mine warning LED + sizzling fuse spark!
      out.push(`<g class="l2d-led-red"><rect x="${f(x + w * .48)}" y="${f(y + h * .44)}" width="${p * 1.5}" height="${p * 1.5}" fill="#ff3b4e"/><rect x="${f(x + w * .48)}" y="${f(y + h * .44)}" width="${p * .7}" height="${p * .7}" fill="#ffffff"/></g>`);
      out.push(`<g class="l2d-spark-a"><rect x="${f(x + w * .78)}" y="${f(y + h * .14)}" width="${p}" height="${p}" fill="#ffe169"/><rect x="${f(x + w * .78 + p)}" y="${f(y + h * .14 - p)}" width="${p}" height="${p}" fill="#ff7833"/></g>`);
    } else if (/cryo|ice|fridge|popsicle|snowglobe|fan|nitro/.test(k)) {
      // Twinkling cyan frost crystals + drifting cold mist pixel motes!
      out.push(`<g class="l2d-frost-a"><rect x="${f(x + w * .22)}" y="${f(y + h * .18)}" width="${p}" height="${p * 3}" fill="#9cd2e4"/><rect x="${f(x + w * .22 - p)}" y="${f(y + h * .18 + p)}" width="${p * 3}" height="${p}" fill="#ffffff"/></g>`);
      out.push(`<g class="l2d-frost-b"><rect x="${f(x + w * .74)}" y="${f(y + h * .64)}" width="${p}" height="${p}" fill="#ffffff"/><rect x="${f(x + w * .62)}" y="${f(y + h * .24)}" width="${p}" height="${p}" fill="#9cd2e4"/></g>`);
    } else if (/scope|lens|crt|radio|cpu|drone|radar|camera/.test(k)) {
      // Blinking tactical green/amber status light + crisp lens/screen scan glint!
      out.push(`<g class="l2d-led-green"><rect x="${f(x + w * .28)}" y="${f(y + h * .34)}" width="${p * 1.4}" height="${p * 1.4}" fill="#7dff9b"/><rect x="${f(x + w * .28)}" y="${f(y + h * .34)}" width="${p * .6}" height="${p * .6}" fill="#ffffff"/></g>`);
      out.push(`<g class="l2d-scan"><rect x="${f(x + w * .66)}" y="${f(y + h * .24)}" width="${p}" height="${p * 3}" fill="#ffffff" opacity=".85"/></g>`);
    } else {
      // Heavy mechanical / saw / bat / drill / crab claw: razor metallic glint flash + spark!
      out.push(`<g class="l2d-glint"><rect x="${f(x + w * .68)}" y="${f(y + h * .22)}" width="${p}" height="${p * 3}" fill="#ffffff"/><rect x="${f(x + w * .68 - p)}" y="${f(y + h * .22 + p)}" width="${p * 3}" height="${p}" fill="#ffe169"/></g>`);
    }

    if (rarity === 'legendary') {
      // Legendary extra: golden retro 4-point star twinkle!
      out.push(`<g class="l2d-star"><rect x="${f(x + w * .14)}" y="${f(y + h * .14)}" width="${p}" height="${p * 3}" fill="#ffe169"/><rect x="${f(x + w * .14 - p)}" y="${f(y + h * .14 + p)}" width="${p * 3}" height="${p}" fill="#fff7c2"/></g>`);
    }

    return `<g class="l2d-fx l2d-${rarity}" shape-rendering="crispEdges" pointer-events="none">${out.join('')}</g>`;
  }

  function renderPartSVG(key, rarity, accentHex, tint = null, small = false, partSeed = 0) {
    const img = partImage(key, accentHex, tint, partSeed);
    const maxW = small ? 112 : 184;
    const maxH = small ? 76 : 104;
    const scale = Math.min(maxW / img.w, maxH / img.h);
    const dw = +(img.w * scale).toFixed(1), dh = +(img.h * scale).toFixed(1);
    const hw = dw / 2 + 5, hh = dh / 2 + 4;
    let frame = '';
    if (rarity === 'rare') {
      frame = `<g shape-rendering="crispEdges" opacity=".9"><rect x="${(hw - 6).toFixed(1)}" y="${(-hh).toFixed(1)}" width="3" height="9" fill="#7be8ff"/><rect x="${(hw - 9).toFixed(1)}" y="${(-hh + 3).toFixed(1)}" width="9" height="3" fill="#7be8ff"/></g>`;
    } else if (rarity === 'epic') {
      frame = `<g shape-rendering="crispEdges" opacity=".92"><rect x="${(-hw).toFixed(1)}" y="${(-hh).toFixed(1)}" width="9" height="3" fill="#d094ff"/><rect x="${(-hw).toFixed(1)}" y="${(-hh).toFixed(1)}" width="3" height="9" fill="#d094ff"/><rect x="${(hw - 9).toFixed(1)}" y="${(hh - 3).toFixed(1)}" width="9" height="3" fill="#d094ff"/><rect x="${(hw - 3).toFixed(1)}" y="${(hh - 9).toFixed(1)}" width="3" height="9" fill="#d094ff"/></g>`;
    } else if (rarity === 'legendary') {
      frame = `<g shape-rendering="crispEdges"><rect x="${(-hw - 2).toFixed(1)}" y="${(-hh).toFixed(1)}" width="12" height="3" fill="#ffe169"/><rect x="${(-hw - 2).toFixed(1)}" y="${(-hh).toFixed(1)}" width="3" height="12" fill="#ffe169"/><rect x="${(hw - 10).toFixed(1)}" y="${(hh - 3).toFixed(1)}" width="12" height="3" fill="#ffe169"/><rect x="${(hw - 1).toFixed(1)}" y="${(hh - 12).toFixed(1)}" width="3" height="12" fill="#ffe169"/></g>`;
    }
    const glow = rarity === 'legendary'
      ? 'filter="drop-shadow(0 0 6px rgba(255,215,105,.55))"'
      : rarity === 'epic'
      ? 'filter="drop-shadow(0 0 4px rgba(200,136,255,.4))"'
      : '';
    const l2d = live2dPartFX(key, rarity, -dw / 2, -dh / 2, dw, dh, false);
    const l2dCls = rarity === 'legendary' ? ' l2d-float-legendary' : rarity === 'epic' ? ' l2d-float-epic' : '';
    return `<g class="pixel-sprite${l2dCls}" ${glow}>${frame}<image x="${(-dw / 2).toFixed(1)}" y="${(-dh / 2).toFixed(1)}" width="${dw}" height="${dh}" href="${img.url}" style="image-rendering:pixelated"/>${l2d}</g>`;
  }

  function renderCartridgeSVG(ammo, { weapon = 'rifle', spent = false, mode = 'hud' } = {}) {
    const isPistol = weapon === 'pistol', isShotgun = weapon === 'shotgun';
    const { casing, warhead: stdWarhead } = cartridgeLayers(ammo, weapon);
    let warheadTag;
    if (ammo?.headKey) {
      // Mount the EXACT attachment card sprite directly onto the casing mouth so Card == Ammo Preview == HUD == Fired Bullet!
      const wh = warheadOnlyImage(ammo, isPistol || isShotgun);
      const neckEnd = isPistol ? 52 : isShotgun ? 58 : 72;
      const ow = Math.max(1, wh.w - (wh.padL || 0) - (wh.padR || 0));
      const oh = Math.max(1, wh.h - (wh.padT || 0) - (wh.padB || 0));
      const maxW = casing.w - neckEnd + 2;
      const maxH = casing.h - 2;
      const sc = Math.min(1, maxW / ow, maxH / oh);
      const dw = +(wh.w * sc).toFixed(1), dh = +(wh.h * sc).toFixed(1);
      const wx = +(neckEnd - 4 - (wh.padL || 0) * sc).toFixed(1);
      const wy = +(casing.h / 2 - ((wh.padT || 0) + oh / 2) * sc).toFixed(1);
      warheadTag = `<image class="round-warhead" x="${wx}" y="${wy}" width="${dw}" height="${dh}" href="${wh.url}" style="image-rendering:pixelated"/>`;
    } else {
      warheadTag = `<image class="round-warhead" x="0" y="0" width="${stdWarhead.w}" height="${stdWarhead.h}" href="${stdWarhead.url}" style="image-rendering:pixelated"/>`;
    }
    if (mode === 'profile') {
      return `<svg viewBox="0 0 ${casing.w} ${casing.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="현재 탄약 완성 모습"><image class="round-casing" x="0" y="0" width="${casing.w}" height="${casing.h}" href="${casing.url}" style="image-rendering:pixelated"/>${warheadTag}</svg>`;
    }
    return `<svg class="ammo-round${spent ? ' is-spent' : ''}" viewBox="0 0 ${casing.w} ${casing.h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><image class="round-casing" x="0" y="0" width="${casing.w}" height="${casing.h}" href="${casing.url}" style="image-rendering:pixelated"/>${warheadTag}</svg>`;
  }

  function renderGrenadeSVG(key) {
    const img = partImage(key || 'gl_shell_frag', '#f2c575', null);
    return `<svg viewBox="0 0 ${img.w} ${img.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="현재 유탄 완성 모습"><image x="0" y="0" width="${img.w}" height="${img.h}" href="${img.url}" style="image-rendering:pixelated"/></svg>`;
  }

  // Unified Native-Pixel Metal Slug HD Weapon Assembly (~420x130 crisp native pixels!)
  function buildHDAssembly({ isPistol, weapon, slots, PARTS, SLOTS, detectAbility, COLORS, model, candidate, selectedSlot, skin, keystone, prefix, pickSpriteKey, variantTint }) {
    const isShotgun = (weapon || model?.weapon) === 'shotgun';
    const isChainsaw = (weapon || model?.weapon) === 'chainsaw';
    const selected = candidate?.slot || selectedSlot;
    const skinKey = skin?.id || (isPistol ? 'p08' : isShotgun ? 's12' : isChainsaw ? 'cs09' : 'm01');
    const ksRes = globalThis.IronKeystones?.resolve?.(keystone) || null;
    const ksKey = ksRes ? `${ksRes.base.id}:${ksRes.tier}` : 'none';
    const coreTag = isPistol ? 'p' : isShotgun ? 's' : isChainsaw ? 'c' : 'r';
    const core = getCached(`core|${coreTag}|${skinKey}|${ksKey}`, () => isPistol ? drawPistolCore(skin, ksRes) : isShotgun ? drawShotgunCore(skin, ksRes) : isChainsaw ? drawChainsawCore(skin, ksRes) : drawRifleCore(skin, ksRes));

    let minX = 0, minY = 0, maxX = core.w, maxY = core.h;
    const include = (x, y, w, h) => {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + w);
      maxY = Math.max(maxY, y + h);
    };

    const placed = {};
    const layers = [];

    const getInfo = slot => {
      const id = slots[slot];
      if (!id || !PARTS[id] || !PARTS[id].effect) return null;
      const p = PARTS[id];
      const ability = detectAbility(id, p);
      const color = COLORS[id] || p.color || '#f2c575';
      const key = pickSpriteKey(id, ability, p);
      const tint = variantTint(id);
      let seed = 0; for (let i = 0; i < id.length; i++) seed = ((seed * 31) + id.charCodeAt(i)) >>> 0;
      const img = partImage(key, color, tint, seed);
      return { id, p, key, img, w: img.w, h: img.h };
    };

    const emit = (slot, info, x, y, zOrder = 1, scale = 1) => {
      const dw = Math.round(info.w * scale), dh = Math.round(info.h * scale);
      x = Math.round(x); y = Math.round(y);
      include(x, y, dw, dh);
      placed[slot] = { x, y, w: dw, h: dh, cx: x + dw / 2, cy: y + dh / 2 };
      const rank = candidate?.slot === slot ? candidate.rank : model.level(info.id, slot);
      const active = slot === selected;
      const label = `${model.layout[slot]?.name || SLOTS[slot]?.name || slot} · ${info.p.name}${info.p.effect ? ` Lv.${rank}` : ''}`;
      const hi = active ? `<rect x="-2" y="-2" width="${dw + 4}" height="${dh + 4}" fill="none" stroke="#ffe169" stroke-width="2" stroke-dasharray="6 4"/>` : '';
      const l2d = live2dPartFX(info.key, info.p?.rarity, 0, 0, dw, dh, true);
      layers.push({
        z: zOrder,
        svg: `<g class="weapon-mounted-part ${active ? 'part-highlight' : ''} ${candidate?.slot === slot ? 'part-proposed' : ''}" data-art-slot="${slot}" data-art-part="${info.id}" data-art-rank="${rank}" data-art-placement="mounted" transform="translate(${x} ${y})" ${active ? `filter="url(#${prefix}-glow)"` : ''}><title>${label}</title><image x="0" y="0" width="${dw}" height="${dh}" href="${info.img.url}" style="image-rendering:pixelated"/>${l2d}${hi}</g>`
      });
    };

    // Exact mechanical bore entry (inX, inY) and solid muzzle-mount tip (outX, outY) for every barrel (ignores flames/sparks/handles!)
    const BARREL_ANCHORS = {
      defbarrel:          { inX: 1,  inY: 14, outX: 84, outY: 14 },
      barrel_minigun:     { inX: 2,  inY: 18, outX: 93, outY: 18 },
      barrel_chainsaw:    { inX: 2,  inY: 19, outX: 96, outY: 19 },
      barrel_bat:         { inX: 2,  inY: 19, outX: 96, outY: 19 },
      barrel_katana:      { inX: 2,  inY: 20, outX: 85, outY: 20 },
      barrel_rail:        { inX: 2,  inY: 18, outX: 95, outY: 18 },
      barrel_cryo:        { inX: 2,  inY: 19, outX: 90, outY: 19 },
      barrel_torch:       { inX: 2,  inY: 14, outX: 83, outY: 14 },
      barrel_blunderbuss: { inX: 2,  inY: 21, outX: 89, outY: 21 },
      barrel_missile:     { inX: 4,  inY: 20, outX: 82, outY: 20 },
      barrel_tnt_muzzle:  { inX: 2,  inY: 19, outX: 82, outY: 19 },
      shock_jumper_barrel:{ inX: 2,  inY: 18, outX: 80, outY: 18 },
      cryo_extinguisher:  { inX: 6,  inY: 20, outX: 84, outY: 18 },
      burn_hairdryer:     { inX: 12, inY: 17, outX: 69, outY: 17 },
      exp_c4_barrel:      { inX: 2,  inY: 18, outX: 92, outY: 18 },
      junk_crowbar:       { inX: 4,  inY: 16, outX: 78, outY: 16 },
      junk_sledge:        { inX: 4,  inY: 21, outX: 85, outY: 21 },
      junk_vacuum:        { inX: 4,  inY: 18, outX: 76, outY: 18 }
    };

    const jointImage = kind => getCached(`joint|${kind}`, () => {
      if (kind === 'barrel_collar') {
        // Rusted iron coupling collar + greasy workshop duct-tape wrap + 2 bolts bridging Barrel <-> Muzzle!
        const c = new PixelCanvas(18, 22);
        c.box3D(2, 2, 14, 18, RAMPS.darkSteel, { chamfer: 1, rivets: true });
        c.ductTape(5, 1, 8, 20);
        c.hoseClamp(3, 2, 18);
        c.bolt(9, 5, 1, RAMPS.rust);
        c.bolt(9, 17, 1, RAMPS.rust);
        return c.finishOutline(0.92, { rust: 0.42, grime: 0.34, seed: 701 });
      }
      if (kind === 'rail_clamp') {
        const c = new PixelCanvas(16, 10);
        c.box3D(1, 1, 14, 8, RAMPS.darkSteel, { chamfer: 1 });
        c.bolt(5, 5, 1, RAMPS.steel); c.bolt(11, 5, 1, RAMPS.steel);
        return c.finishOutline(0.92, { rust: 0.35, grime: 0.3, seed: 702 });
      }
      if (kind === 'tape_h') {
        const c = new PixelCanvas(28, 9);
        c.ductTape(1, 1, 26, 7);
        return c.finishOutline(0.9, { rust: 0.18, grime: 0.32, seed: 703 });
      }
      const c = new PixelCanvas(11, 22);
      c.ductTape(1, 1, 9, 20);
      c.hoseClamp(4, 2, 18);
      return c.finishOutline(0.9, { rust: 0.25, grime: 0.32, seed: 704 });
    });

    const emitJoint = (kind, cx, cy, zOrder = 3.5) => {
      const j = jointImage(kind);
      const jx = Math.round(cx - j.w / 2), jy = Math.round(cy - j.h / 2);
      include(jx, jy, j.w, j.h);
      layers.push({ z: zOrder, svg: `<image x="${jx}" y="${jy}" width="${j.w}" height="${j.h}" href="${j.url}" style="image-rendering:pixelated"/>` });
    };

    const fitScale = (info, maxW, maxH, maxS = 1) => {
      const ow = Math.max(1, info.w - (info.img.padL || 0) - (info.img.padR || 0));
      const oh = Math.max(1, info.h - (info.img.padT || 0) - (info.img.padB || 0));
      return Math.min(maxS, maxW / ow, maxH / oh);
    };
    const oMetrics = (img, scale = 1) => {
      const pL = (img.padL || 0) * scale, pT = (img.padT || 0) * scale;
      const pR = (img.padR || 0) * scale, pB = (img.padB || 0) * scale;
      const dw = img.w * scale, dh = img.h * scale;
      const lY = (img.leftY ?? img.h / 2) * scale, rY = (img.rightY ?? img.h / 2) * scale;
      return { dw, dh, pL, pT, pR, pB, ow: dw - pL - pR, oh: dh - pT - pB, ocx: pL + (dw - pL - pR) / 2, ocy: pT + (dh - pT - pB) / 2, lY, rY };
    };

    if (isChainsaw) {
      // === PIXEL-EXACT SIEGE CHAINSAW DOCKING (188x72 core) ===
      const stockInfo = getInfo('stock');
      if (stockInfo) {
        const s = fitScale(stockInfo, 68, 42, 0.88);
        const m = oMetrics(stockInfo.img, s);
        emit('stock', stockInfo, 18 - (m.dw - m.pR), 36 - m.rY, 0, s);
        emitJoint('tape_v', 18, 36, 2.2);
      }
      const barrelInfo = getInfo('barrel');
      let cOutX = 180, cOutY = 35;
      if (barrelInfo) {
        const s = fitScale(barrelInfo, 96, 36, 0.94);
        const m = oMetrics(barrelInfo.img, s);
        const bx = 132 - m.pL, by = 35 - m.lY;
        emit('barrel', barrelInfo, bx, by, 2, s);
        emitJoint('barrel_collar', 132, 35, 3.2);
        cOutX = bx + (m.dw - m.pR); cOutY = by + m.rY;
      }
      const muzzleInfo = getInfo('muzzle');
      if (muzzleInfo) {
        const s = fitScale(muzzleInfo, 50, 36, 0.92);
        const m = oMetrics(muzzleInfo.img, s);
        emit('muzzle', muzzleInfo, cOutX - 8 - m.pL, cOutY - m.lY, 3, s);
        emitJoint('barrel_collar', cOutX - 2, cOutY, 3.5);
      }
      const scopeInfo = getInfo('scope');
      if (scopeInfo) {
        const s = fitScale(scopeInfo, 58, 30, 0.88);
        const m = oMetrics(scopeInfo.img, s);
        emit('scope', scopeInfo, 62 - m.ocx, 12 - (m.dh - m.pB), 2, s);
        emitJoint('rail_clamp', 62, 11, 2.5);
      }
      const magInfo = getInfo('magazine');
      if (magInfo) {
        const s = fitScale(magInfo, 46, 36, 0.85);
        const m = oMetrics(magInfo.img, s);
        emit('magazine', magInfo, 58 - m.ocx, 50 - m.pT, 2, s);
        emitJoint('tape_h', 58, 51, 2.6);
      }
      const baseInfo = getInfo('magazineBase');
      if (baseInfo) {
        const s = fitScale(baseInfo, 44, 28, 0.84);
        const m = oMetrics(baseInfo.img, s);
        emit('magazineBase', baseInfo, 108 - m.ocx, 48 - m.pT, 2, s);
      }
      const mountC = (slotName, cx, cy, maxW, maxH, zOrd) => {
        const info = getInfo(slotName);
        if (!info) return;
        const s = fitScale(info, maxW, maxH, 0.80);
        const m = oMetrics(info.img, s);
        emit(slotName, info, cx - m.ocx, cy - m.ocy, zOrd, s);
      };
      mountC('trigger',        24, 38, 22, 18, 2);
      mountC('control',        44, 34, 26, 20, 3);
      mountC('controlForward', 96, 22, 26, 18, 3);
      mountC('coreRear',       42, 46, 24, 16, 3);
      mountC('coreForward',    78, 34, 24, 16, 3);
    } else if (isShotgun) {
      // === PIXEL-EXACT PUMP-ACTION SHOTGUN DOCKING (174x66 core) ===
      const stockInfo = getInfo('stock');
      if (stockInfo) {
        const s = fitScale(stockInfo, 82, 46, 0.94);
        const m = oMetrics(stockInfo.img, s);
        emit('stock', stockInfo, 34 - (m.dw - m.pR), 28 - m.rY, 0, s);
        emitJoint('tape_v', 33, 28, 2.2);
      }

      const barrelInfo = getInfo('barrel');
      let sOutX = 166, sOutY = 14;
      if (barrelInfo) {
        const s = fitScale(barrelInfo, 88, 38, 0.92);
        const m = oMetrics(barrelInfo.img, s);
        const a = BARREL_ANCHORS[barrelInfo.key];
        const inX = a ? a.inX * s : m.pL, inY = a ? a.inY * s : m.lY;
        const outX = a ? a.outX * s : (m.dw - m.pR), outY = a ? a.outY * s : m.rY;
        const bx = 152 - inX, by = 14 - inY;
        emit('barrel', barrelInfo, bx, by, 0, s);
        emitJoint('barrel_collar', 154, 14, 3.2);
        sOutX = bx + outX; sOutY = by + outY;
      }
      const muzzleInfo = getInfo('muzzle');
      if (muzzleInfo) {
        const s = fitScale(muzzleInfo, 48, 36, 0.92);
        const m = oMetrics(muzzleInfo.img, s);
        emit('muzzle', muzzleInfo, sOutX - 6 - m.pL, sOutY - m.lY, 3, s);
        emitJoint('barrel_collar', sOutX - 1, sOutY, 3.5);
      }

      const scopeInfo = getInfo('scope');
      if (scopeInfo) {
        const s = fitScale(scopeInfo, 62, 34, 0.9);
        const m = oMetrics(scopeInfo.img, s);
        emit('scope', scopeInfo, 70 - m.ocx, 11 - (m.dh - m.pB), 2, s);
        emitJoint('rail_clamp', 70, 9, 2.5);
      }

      const magInfo = getInfo('magazine');
      if (magInfo) {
        const s = fitScale(magInfo, 46, 36, 0.84);
        const m = oMetrics(magInfo.img, s);
        emit('magazine', magInfo, 82 - m.ocx, 30 - m.pT, 2, s);
        emitJoint('tape_h', 82, 31, 2.6);
      }
      const baseInfo = getInfo('magazineBase');
      if (baseInfo) {
        const s = fitScale(baseInfo, 46, 30, 0.86);
        const m = oMetrics(baseInfo.img, s);
        emit('magazineBase', baseInfo, 130 - m.ocx, 31 - m.pT, 2, s);
        emitJoint('tape_h', 130, 32, 2.6);
      }

      const ubInfo = getInfo('underbarrel');
      if (ubInfo) {
        const s = fitScale(ubInfo, 44, 32, 0.85);
        const m = oMetrics(ubInfo.img, s);
        emit('underbarrel', ubInfo, 128 - m.ocx, 33 - m.pT, 2, s);
      }

      const mountS = (slotName, cx, cy, maxW, maxH, zOrd) => {
        const info = getInfo(slotName);
        if (!info) return;
        const s = fitScale(info, maxW, maxH, 0.74);
        const m = oMetrics(info.img, s);
        emit(slotName, info, cx - m.ocx, cy - m.ocy, zOrd, s);
      };
      mountS('trigger',        56, 36, 22, 16, 2);
      mountS('control',        52, 21, 26, 18, 3);
      mountS('coreRear',       66, 21, 24, 16, 3);
      mountS('controlForward', 94, 21, 26, 18, 3);
      mountS('coreForward',   112, 24, 24, 16, 3);
    } else if (!isPistol) {
      // === PIXEL-EXACT BORE-ALIGNED RIFLE DOCKING + SCRAPYARD JOINT FASTENERS (200x68 core) ===
      // 1) Stock -> aligns right-seam centerline (rY) flush INSIDE rear collar (x=14, y=19); stockPad docks flush on left-seam!
      const stockInfo = getInfo('stock');
      let stockLeft = 10, stockLeftY = 19;
      if (stockInfo) {
        const s = fitScale(stockInfo, 96, 50, 1);
        const m = oMetrics(stockInfo.img, s);
        const sx = 15 - (m.dw - m.pR);
        const sy = 19 - m.rY;
        emit('stock', stockInfo, sx, sy, 0, s);
        emitJoint('tape_v', 13, 19, 2.2);
        stockLeft = sx + m.pL;
        stockLeftY = sy + m.lY;
      } else {
        const defStock = getCached(`defstock|${skinKey}|${ksKey}`, () => drawRifleStock(skin, ksRes));
        const m = oMetrics(defStock, 1);
        const sx = 14 - (m.dw - m.pR), sy = 19 - m.rY;
        include(sx, sy, defStock.w, defStock.h);
        layers.push({ z: 0, svg: `<image x="${Math.round(sx)}" y="${Math.round(sy)}" width="${defStock.w}" height="${defStock.h}" href="${defStock.url}" style="image-rendering:pixelated"/>` });
        stockLeft = sx + m.pL;
        stockLeftY = sy + m.lY;
      }
      const padInfo = getInfo('stockPad');
      if (padInfo) {
        const s = fitScale(padInfo, 40, 40, 0.92);
        const m = oMetrics(padInfo.img, s);
        emit('stockPad', padInfo, stockLeft + 7 - (m.dw - m.pR), stockLeftY - m.rY, 2, s);
        emitJoint('tape_v', stockLeft + 3, stockLeftY, 2.5);
      }

      // 2) Barrel -> aligns true bore entry (inX, inY) into receiver collar (x=190, y=19); muzzle docks onto true solid exit (outX, outY) + coupling collar!
      const barrelInfo = getInfo('barrel');
      let barrelOutX = 194, barrelOutY = 19;
      if (barrelInfo) {
        const s = fitScale(barrelInfo, 108, 44, 1);
        const m = oMetrics(barrelInfo.img, s);
        const a = BARREL_ANCHORS[barrelInfo.key];
        const inX = a ? a.inX * s : m.pL;
        const inY = a ? a.inY * s : m.lY;
        const outX = a ? a.outX * s : (m.dw - m.pR);
        const outY = a ? a.outY * s : m.rY;
        const bx = 190 - inX;
        const by = 19 - inY;
        emit('barrel', barrelInfo, bx, by, 0, s);
        barrelOutX = bx + outX;
        barrelOutY = by + outY;
      } else {
        const defBarrel = getCached('defbarrel', () => drawRifleBarrel());
        const a = BARREL_ANCHORS.defbarrel;
        const bx = 190 - a.inX, by = 19 - a.inY;
        include(bx, by, defBarrel.w, defBarrel.h);
        layers.push({ z: 0, svg: `<image x="${Math.round(bx)}" y="${Math.round(by)}" width="${defBarrel.w}" height="${defBarrel.h}" href="${defBarrel.url}" style="image-rendering:pixelated"/>` });
        barrelOutX = bx + a.outX;
        barrelOutY = by + a.outY;
      }
      const muzzleInfo = getInfo('muzzle');
      if (muzzleInfo) {
        const s = fitScale(muzzleInfo, 56, 40, 0.94);
        const m = oMetrics(muzzleInfo.img, s);
        emit('muzzle', muzzleInfo, barrelOutX - 8 - m.pL, barrelOutY - m.lY, 3, s);
        emitJoint('barrel_collar', barrelOutX - 2, barrelOutY, 3.5);
      }

      // 3) Magazine -> tucks 6px INSIDE flared magwell (center x=97, y=40); magazineBase -> clamped with dirty duct-tape band!
      const magInfo = getInfo('magazine');
      let magBot = 82, magCenter = 97, magRightEdge = 116;
      if (magInfo) {
        const s = fitScale(magInfo, 56, 52, 1);
        const m = oMetrics(magInfo.img, s);
        const mx = 97 - m.ocx;
        const my = 40 - m.pT;
        emit('magazine', magInfo, mx, my, 0, s);
        magBot = my + m.dh - m.pB;
        magCenter = mx + m.ocx;
        magRightEdge = mx + m.dw - m.pR;
      } else {
        const defMag = getCached(`defmag|${skinKey}|${ksKey}`, () => drawRifleMag(skin, ksRes));
        const m = oMetrics(defMag, 1);
        const mx = 97 - m.ocx, my = 40 - m.pT;
        include(mx, my, defMag.w, defMag.h);
        layers.push({ z: 0, svg: `<image x="${Math.round(mx)}" y="${Math.round(my)}" width="${defMag.w}" height="${defMag.h}" href="${defMag.url}" style="image-rendering:pixelated"/>` });
        magBot = my + m.dh - m.pB;
        magCenter = mx + m.ocx;
        magRightEdge = mx + m.dw - m.pR;
      }
      const baseInfo = getInfo('magazineBase');
      if (baseInfo) {
        const s = fitScale(baseInfo, 48, 28, 0.9);
        const m = oMetrics(baseInfo.img, s);
        const bx = magCenter - m.ocx;
        const by = magBot - 6 - m.pT;
        emit('magazineBase', baseInfo, bx, by, 2, s);
        emitJoint('tape_h', magCenter, magBot - 3, 2.5);
        const latchInfo = getInfo('baseLatch');
        if (latchInfo) {
          const ls = fitScale(latchInfo, 28, 20, 0.85);
          const lm = oMetrics(latchInfo.img, ls);
          emit('baseLatch', latchInfo, bx + m.dw - m.pR - 5 - lm.pL, by + m.ocy - lm.lY, 3, ls);
        }
      }

      // 4) Scope -> seated FLUSH INTO top picatinny rail (y=9) with physical steel rail mount clamps!
      let scopeRightEdge = 104;
      const scopeInfo = getInfo('scope');
      if (scopeInfo) {
        const s = fitScale(scopeInfo, 76, 38, 0.96);
        const m = oMetrics(scopeInfo.img, s);
        const scx = 74 - m.ocx;
        const scy = 9 - (m.dh - m.pB);
        emit('scope', scopeInfo, scx, scy, 2, s);
        emitJoint('rail_clamp', 74 - Math.min(14, m.ow * 0.22), 7, 2.4);
        if (m.ow > 36) emitJoint('rail_clamp', 74 + Math.min(14, m.ow * 0.22), 7, 2.4);
        scopeRightEdge = scx + m.dw - m.pR;
        const lensInfo = getInfo('scopeLens');
        if (lensInfo) {
          const ls = fitScale(lensInfo, 30, 26, 0.85);
          const lm = oMetrics(lensInfo.img, ls);
          emit('scopeLens', lensInfo, scopeRightEdge - 6 - lm.pL, scy + m.rY - lm.lY, 3, ls);
          scopeRightEdge = scopeRightEdge - 6 + lm.ow;
        }
      }

      // 5) Grenade Sights seated FLUSH INTO forward top rail with rail clamp!
      let topRailCursor = Math.max(114, scopeRightEdge + 4);
      const gSight1 = getInfo('grenadeSight');
      if (gSight1) {
        const s = fitScale(gSight1, 46, 32, 0.85);
        const m = oMetrics(gSight1.img, s);
        const gx = topRailCursor - m.pL;
        emit('grenadeSight', gSight1, gx, 9 - (m.dh - m.pB), 2, s);
        emitJoint('rail_clamp', gx + m.ocx, 7, 2.4);
        topRailCursor = gx + m.dw - m.pR + 4;
      }
      const gSight2 = getInfo('grenadeSightForward');
      if (gSight2) {
        const s = fitScale(gSight2, 42, 30, 0.82);
        const m = oMetrics(gSight2.img, s);
        const gx = topRailCursor - m.pL;
        emit('grenadeSightForward', gSight2, gx, 9 - (m.dh - m.pB), 2, s);
        emitJoint('rail_clamp', gx + m.ocx, 7, 2.4);
      }

      // 6) Underbarrel (Launcher or Foregrip) -> clamped FLUSH INTO bottom handguard rail (y=31) with rail clamp!
      const ubInfo = getInfo('underbarrel');
      if (ubInfo) {
        const isGL = ubInfo.p.kind === 'launcher';
        const s = isGL ? fitScale(ubInfo, 78, 36, 1) : fitScale(ubInfo, 48, 38, 0.92);
        const m = oMetrics(ubInfo.img, s);
        const ux = Math.max(isGL ? 124 : 136, magRightEdge + 3) - m.pL;
        const uy = 31 - m.pT;
        emit('underbarrel', ubInfo, ux, uy, 2, s);
        emitJoint('rail_clamp', Math.min(182, ux + m.ocx), 33, 2.6);
        if (isGL) {
          let tubeEnd = ux + m.dw - m.pR;
          const tubeCy = uy + m.rY;
          const gBarrel = getInfo('grenadeBarrel');
          if (gBarrel) {
            const bs = fitScale(gBarrel, 42, 22, 1);
            const bm = oMetrics(gBarrel.img, bs);
            emit('grenadeBarrel', gBarrel, tubeEnd - 6 - bm.pL, tubeCy - bm.lY, 2, bs);
            emitJoint('barrel_collar', tubeEnd - 2, tubeCy, 3.2);
            tubeEnd = tubeEnd - 6 + bm.ow;
          }
          const gCollar = getInfo('grenadeCollar');
          if (gCollar) {
            const cs = fitScale(gCollar, 24, 24, 0.9);
            const cm = oMetrics(gCollar.img, cs);
            emit('grenadeCollar', gCollar, tubeEnd - 5 - cm.pL, tubeCy - cm.lY, 3, cs);
          }
          const gChamber = getInfo('grenadeChamber');
          if (gChamber) {
            const chs = fitScale(gChamber, 26, 20, 0.8);
            const chm = oMetrics(gChamber.img, chs);
            emit('grenadeChamber', gChamber, ux + m.pL + 10 - chm.pL, tubeCy - chm.ocy, 3, chs);
          }
        }
      }

      // 7) Compact Receiver Side Modules: auto-fitted & centered flush on receiver body (never floating or overhanging!)
      const mountCompact = (slotName, cx, cy, maxW, maxH, zOrd) => {
        const info = getInfo(slotName);
        if (!info) return;
        const s = fitScale(info, maxW, maxH, 0.72);
        const m = oMetrics(info.img, s);
        emit(slotName, info, cx - m.ocx, cy - m.ocy, zOrd, s);
      };
      mountCompact('trigger',        58, 43, 24, 18, 2);
      mountCompact('triggerContact', 62, 46, 20, 15, 3);
      mountCompact('control',        34, 20, 28, 19, 3);
      mountCompact('coreRear',      108, 20, 28, 19, 3);
      mountCompact('controlForward',142, 20, 28, 19, 3);
      mountCompact('coreForward',   172, 20, 26, 19, 3);
    } else {
      // === PIXEL-EXACT BORE-ALIGNED PISTOL DOCKING + JOINT COLLARS (132x68 core) ===
      const stockInfo = getInfo('stock');
      if (stockInfo) {
        const s = fitScale(stockInfo, 76, 44, 0.92);
        const m = oMetrics(stockInfo.img, s);
        emit('stock', stockInfo, 16 - (m.dw - m.pR), 24 - m.rY, 0, s);
        emitJoint('tape_v', 14, 24, 2.2);
      }

      const barrelInfo = getInfo('barrel');
      let pOutX = 124, pOutY = 15;
      if (barrelInfo) {
        const s = fitScale(barrelInfo, 78, 34, 0.88);
        const m = oMetrics(barrelInfo.img, s);
        const a = BARREL_ANCHORS[barrelInfo.key];
        const inX = a ? a.inX * s : m.pL, inY = a ? a.inY * s : m.lY;
        const outX = a ? a.outX * s : (m.dw - m.pR), outY = a ? a.outY * s : m.rY;
        const bx = 120 - inX, by = 15 - inY;
        emit('barrel', barrelInfo, bx, by, 0, s);
        pOutX = bx + outX; pOutY = by + outY;
      }
      const muzzleInfo = getInfo('muzzle');
      if (muzzleInfo) {
        const s = fitScale(muzzleInfo, 46, 34, 0.88);
        const m = oMetrics(muzzleInfo.img, s);
        emit('muzzle', muzzleInfo, pOutX - 7 - m.pL, pOutY - m.lY, 3, s);
        emitJoint('barrel_collar', pOutX - 2, pOutY, 3.5);
      }

      const scopeInfo = getInfo('scope');
      if (scopeInfo) {
        const s = fitScale(scopeInfo, 58, 32, 0.88);
        const m = oMetrics(scopeInfo.img, s);
        emit('scope', scopeInfo, 62 - m.ocx, 8 - (m.dh - m.pB), 2, s);
        emitJoint('rail_clamp', 62, 6, 2.4);
      }

      const magInfo = getInfo('magazine');
      let magBot = 66, magCx = 24;
      if (magInfo) {
        const s = fitScale(magInfo, 44, 44, 0.88);
        const m = oMetrics(magInfo.img, s);
        const mx = 24 - m.ocx, my = 54 - m.pT;
        emit('magazine', magInfo, mx, my, 0, s);
        magBot = my + m.dh - m.pB;
        magCx = mx + m.ocx;
      }
      const baseInfo = getInfo('magazineBase');
      if (baseInfo) {
        const s = fitScale(baseInfo, 40, 24, 0.85);
        const m = oMetrics(baseInfo.img, s);
        emit('magazineBase', baseInfo, magCx - m.ocx, magBot - 6 - m.pT, 2, s);
        emitJoint('tape_h', magCx, magBot - 3, 2.5);
      }

      const mountP = (slotName, cx, cy, maxW, maxH, zOrd) => {
        const info = getInfo(slotName);
        if (!info) return;
        const s = fitScale(info, maxW, maxH, 0.78);
        const m = oMetrics(info.img, s);
        emit(slotName, info, cx - m.ocx, cy - m.ocy, zOrd, s);
      };
      mountP('gripPanel',   25, 42, 26, 28, 2);
      mountP('trigger',     56, 36, 22, 16, 2);
      mountP('slide',       58, 12, 54, 18, 2);
      mountP('frame',       88, 30, 42, 20, 2);
      mountP('coreRear',    36, 16, 24, 16, 3);
      mountP('coreForward', 94, 16, 24, 16, 3);
      // Star Wars / StarCraft / Gundam Figure Drone Hangars & Modules docked right on the Pistol!
      mountP('droneBay',    96, 44, 34, 26, 3);
      mountP('droneWing',   124, 36, 30, 24, 3);
      mountP('droneCore',   72, 46, 24, 20, 4);
      mountP('droneRig',    114, 50, 26, 20, 4);
    }

    // Receiver Core sits cleanly at zOrder = 1
    layers.push({ z: 1, svg: `<g class="pixel-base-weapon"><image x="0" y="0" width="${core.w}" height="${core.h}" href="${core.url}" style="image-rendering:pixelated"/></g>` });

    // Key Part Full-Chassis Transformation Layer (sits at z=1.6 right onto receiver/handguard so scopes/barrels/mags sit cleanly around it!)
    const ks = keyPartImage(keystone, isPistol || isShotgun || isChainsaw);
    if (ks) {
      const kx = isShotgun || isChainsaw ? 16 : -16;
      const ky = isShotgun || isChainsaw ? -14 : -18;
      include(kx + (ks.padL || 0), ky + (ks.padT || 0), ks.w - (ks.padL || 0) - (ks.padR || 0), ks.h - (ks.padT || 0) - (ks.padB || 0));
      layers.push({
        z: 1.6,
        svg: `<g class="weapon-keypart-overlay" data-keypart="${ks.res.base.id}" data-tier="${ks.res.tier}" transform="translate(${kx} ${ky})"><title>키 파츠 · ${ks.res.name} (T${ks.res.tier})</title><image x="0" y="0" width="${ks.w}" height="${ks.h}" href="${ks.url}" style="image-rendering:pixelated"/></g>`
      });
    }

    layers.sort((a, b) => a.z - b.z);

    const padX = 16, padY = 12;
    const vx = Math.floor(minX - padX);
    const vy = Math.floor(minY - padY);
    const vw = Math.max(isPistol ? 200 : isShotgun || isChainsaw ? 245 : 340, Math.ceil(maxX - minX + padX * 2));
    const vh = Math.max(isPistol ? 96 : isShotgun || isChainsaw ? 102 : 108, Math.ceil(maxY - minY + padY * 2));
    const wName = isPistol ? 'P-08 권총' : isShotgun ? 'S-12 펌프 샷건' : isChainsaw ? 'CS-09 공성 전기톱' : 'M-01 소총';
    const wCode = isPistol ? 'P-08' : isShotgun ? 'S-12' : isChainsaw ? 'CS-09' : 'M-01';
    const wType = isPistol ? 'pistol' : isShotgun ? 'shotgun' : isChainsaw ? 'chainsaw' : 'rifle';

    return {
      svg: `<svg class="assembled-weapon" data-view="side" data-design="metalslug-ultra" data-weapon="${wType}" data-weapon-skin="${skinKey}" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${skin ? skin.code + ' ' + skin.name : wName} 측면도${candidate ? ' · 장착 미리보기' : ''}"><defs><filter id="${prefix}-glow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="#ffe169" flood-opacity=".8"/></filter></defs>${layers.map(l => l.svg).join('')}<text x="${vx + 6}" y="${vy + vh - 5}" fill="#c8d4dc" font-family="monospace" font-size="8" letter-spacing="1.2" opacity=".68">${skin?.code || wCode}</text></svg>`,
      viewBox: { x: vx, y: vy, width: vw, height: vh },
      placed
    };
  }

  // Option 1 Ready-to-Activate Scrapyard Kitbashing Names & B-Movie Quips (for all 96 sprite keys!)
  const SCRAPYARD_META = {
    // Warheads
    warhead_anvil:     { name: '꽃게 집게탄',           quip: '살아있진 않지만 물면 절대 안 놓는다.' },
    warhead_drill:     { name: '전동 드릴 탄두',        quip: '공사장 드릴 날을 덕테이프로 둘둘 감았다.' },
    warhead_bat:       { name: '못박이 빠따 탄두',      quip: '맞으면 뚫리는 게 아니라 그냥 날아간다.' },
    warhead_tnt:       { name: '덕테이프 TNT 탄두',     quip: '총구에서 안 터지길 기도하며 쏜다.' },
    warhead_ice:       { name: '소다 아이스바 탄두',    quip: '먹다 남은 하드를 막대 채로 테이핑했다.' },
    warhead_fire:      { name: '라이터 화염 탄두',      quip: '1회용 라이터를 켠 채로 날린다.' },
    warhead_shock:     { name: '악어집게 감전 탄두',    quip: '9V 건전지랑 집게전선을 탄두에 묶었다.' },
    warhead_void:      { name: '볼링공 중력 탄두',      quip: '어떻게 날아가는지는 아무도 모른다.' },
    // Casings
    casing_ice:        { name: '얼음틀 냉각 탄피',      quip: '냉동실 얼음틀을 통째로 둘렀다.' },
    casing_saw:        { name: '커터칼 파쇄 탄피',      quip: '문구점 커터칼 날 4장을 붙였다.' },
    casing_spring:     { name: '침대 스프링 도탄 탄피', quip: '맞고 튕겨서 옆 놈까지 때린다.' },
    casing_tnt:        { name: '폭죽 묶음 탄피',        quip: '축제용 로마 캔들을 탄피에 감았다.' },
    casing_clock:      { name: '자명종 시한 탄피',      quip: '따르릉 울리면 그 주변이 사라진다.' },
    casing_shock:      { name: '꼬마전구 감전 탄피',    quip: '구리선 감았더니 번쩍이며 터진다.' },
    // Propellants
    powder_keg:        { name: '해적 화약통 장약',      quip: '정량 계측? 그냥 통째로 붓는다.' },
    powder_chili:      { name: '지옥 핫소스 장약',      quip: '너무 매워서 화약보다 잘 탄다.' },
    powder_rocket:     { name: '콜라 멘토스 로켓 장약', quip: '흔들고 쏘면 탄속이 미쳐 날뛴다.' },
    powder_battery:    { name: '건전지 묶음 장약',      quip: 'AA 건전지 3개를 덕테이프로 합쳤다.' },
    powder_nitro:      { name: '캠핑 부탄가스 장약',    quip: '휴대용 버너 가스통을 그대로 꽂았다.' },
    // Primers
    primer_sparkplug:  { name: '오토바이 점화플러그',   quip: '폐차장에서 뜯어온 불꽃 마개조.' },
    primer_button:     { name: '비상벨 기폭 뇌관',      quip: '누르지 마시오라고 적혀 있었는데 뜯었다.' },
    primer_radar:      { name: '후방감지 센서 뇌관',    quip: '삐삐삐 울리면 바로 터진다.' },
    primer_cap:        { name: '화약총 캡 뇌관',        quip: '문방구 8연발 화약링을 겹쳐 끼웠다.' },
    // Barrels
    barrel_minigun:    { name: '수도관 4연장 총열',     quip: '녹슨 수도관 네 개를 호스 클램프로 묶었다.' },
    barrel_chainsaw:   { name: '고물 전기톱 총열',      quip: '탄창이 비어도 톱날로 썰어버린다.' },
    barrel_bat:        { name: '못박이 야구빠따 총열',  quip: '총열 대신 방망이를 덕테이프로 감았다.' },
    barrel_katana:     { name: '덕테이프 일본도 총열',  quip: '칼을 묶었으니 관통력도 올라갈 거다.' },
    barrel_rail:       { name: '철근 감전 레일 총열',   quip: '공사장 철근 두 개에 점퍼선을 물렸다.' },
    barrel_cryo:       { name: '미니 선풍기 냉각 총열', quip: '책상 선풍기랑 냉매캔을 테이프로 붙였다.' },
    barrel_torch:      { name: '부탄가스 토치 총열',    quip: '바비큐용 토치를 총열 밑에 달았다.' },
    barrel_blunderbuss:{ name: '배수관 깔때기 대포',    quip: '주방 깔때기를 용접했더니 포구가 커졌다.' },
    barrel_missile:    { name: 'PVC 폭죽 발사관 총열',  quip: '하수관 두 개에 축제 폭죽을 쑤셔 넣었다.' },
    barrel_tnt_muzzle: { name: '덕테이프 TNT 총열',     quip: '총열에 다이너마이트를 감는 미친 발상.' },
    // Muzzles
    muzzle_megaphone:  { name: '시장 확성기 포구',      quip: '고막과 좀비를 동시에 날려버린다.' },
    muzzle_duckbill:   { name: '도로 라바콘 확산 포구', quip: '공사장에서 훔쳐와 총구에 박았다.' },
    muzzle_tnt:        { name: '총구 TNT 묶음 포구',    quip: '총구 끝이 제일 뜨거워야 제맛이다.' },
    muzzle_torch:      { name: '구멍 깡통 화염 포구',   quip: '통조림 깡통에 구멍 뚫어 불을 붙였다.' },
    muzzle_saw:        { name: '그라인더 톱날 포구',    quip: '절단기 원형 톱날을 총구 끝에 끼웠다.' },
    // Magazines & Bases
    mag_drum:          { name: '냄비 뚜껑 드럼 탄창',   quip: '녹슨 양은 냄비에 총알을 가득 채웠다.' },
    mag_ammobox:       { name: '공구함 탄약통 탄창',    quip: '정비공 공구함째로 탄띠를 물렸다.' },
    mag_tnt:           { name: '덕테이프 TNT 탄창',     quip: '재장전할 때마다 폭탄을 끼우는 기분.' },
    mag_battery:       { name: '자동차 배터리 탄창',    quip: '12V 납축전지를 점퍼선으로 연결했다.' },
    mag_cryo:          { name: '아이스팩 냉각 탄창',    quip: '택배 아이스팩을 탄창에 둘렀다.' },
    mag_saw:           { name: '톱날 토스터 탄창',      quip: '빵 대신 톱날이 튀어나온다.' },
    mag_radio:         { name: '공사장 무전기 탄창',    quip: '승무원과 주파수를 맞춘 노란 무전기.' },
    mag_triple:        { name: '덕테이프 3연장 탄창',   quip: '탄창 3개를 은색 테이프로 X자 떡칠.' },
    mag_base_c4:       { name: '폰 기폭 C4 밑판',       quip: '고물 폴더폰을 C4에 덕테이프로 붙였다.' },
    mag_base_spring:   { name: '운동화 용수철 밑창',    quip: '탄창이 통통 튀며 튀어 오른다.' },
    latch_quick:       { name: '빨래집게 탄창 걸쇠',    quip: '의외로 꽉 물어서 안 빠진다.' },
    // Stocks & Pads
    stock_shovel:      { name: '공사장 야전삽 개머리판',quip: '삽날이 어깨에 딱 맞는다. 진짜로.' },
    stock_piston:      { name: '자전거 펌프 개머리판',  quip: '반동을 공기압으로 받아낸다.' },
    stock_shield:      { name: 'STOP 표지판 개머리판',  quip: '도로 표지판을 뜯어다 용접했다.' },
    stock_spring:      { name: '스카이콩콩 개머리판',   quip: '반동이 올 때마다 통통 튄다.' },
    stock_bat:         { name: '병원 목발 개머리판',    quip: '겨드랑이 쿠션이 의외로 편하다.' },
    stock_med:         { name: '구급상자 개머리판',     quip: '다치면 개머리판을 열면 된다.' },
    stock_radio:       { name: '붐박스 라디오 개머리판',quip: '전투 중에도 로큰롤은 멈추지 않는다.' },
    stock_bomb:        { name: '가스통 폭탄 개머리판',  quip: '뒤에서 누가 들이받으면 같이 끝난다.' },
    pad_bomb:          { name: '수류탄 견착 패드',      quip: '어깨에 대고 쏘기엔 너무 위험한 쿠션.' },
    pad_shield:        { name: '프라이팬 견착 패드',    quip: '무쇠 팬이라 총알도 튕겨낸다.' },
    pad_rubber:        { name: '폐타이어 견착 패드',    quip: '타이어 조각을 케이블타이로 묶었다.' },
    // Scopes & Lenses
    scope_crt:         { name: '미니 브라운관 TV 조준경',quip: '토끼귀 안테나를 돌리면 적이 잘 잡힌다.' },
    scope_holo:        { name: '스마트폰 홀로 조준경',  quip: '액정은 깨졌지만 조준점 앱은 켜진다.' },
    scope_spyglass:    { name: '휴지심 망원경 조준경',  quip: '휴지심 두 개를 덕테이프로 이어 붙였다.' },
    scope_binos:       { name: '덕테이프 쌍안경 조준경',quip: '고물상 쌍안경을 그대로 올려 감았다.' },
    scope_magnifier:   { name: '문구점 돋보기 조준경',  quip: '좀비 대가리가 2배 크게 보인다.' },
    scope_tesla:       { name: '구리포크 감전 조준경',  quip: '포크 두 개 사이로 스파크가 튄다.' },
    scope_cryo:        { name: '스키 고글 냉각 조준경', quip: '서리 낀 고글을 상단 레일에 묶었다.' },
    scope_thermal:     { name: '체온계 열화상 조준경',  quip: '38도 넘으면 빨갛게 표시된다.' },
    scope_detonator:   { name: 'T자 기폭 조준경',       quip: '조준하다 성질나면 바로 누른다.' },
    lens_laser:        { name: '고양이 레이저 포인터',  quip: '빨간 점 찍히는 곳으로 탄이 꽂힌다.' },
    lens_prism:        { name: '안경알 프리즘 렌즈',    quip: '깨진 안경알을 테이프로 세웠다.' },
    // Grips
    grip_joystick:     { name: '오락실 조이스틱 손잡이',quip: '오락실에서 뜯어와 거꾸로 붙였다.' },
    grip_wrench:       { name: '파이프 렌치 손잡이',    quip: '묵직해서 반동 잡기에 최고다.' },
    grip_knuckle:      { name: '황동 너클 손잡이',      quip: '손가락 끼우고 쥐면 절대 안 놓친다.' },
    grip_katana:       { name: '빗자루 손잡이',         quip: '나무 빗자루를 톱으로 잘라 붙였다.' },
    grip_flashlight:   { name: '공사장 손전등 손잡이',  quip: '케이블타이로 꽉 조여 둔 대형 손전등.' },
    grip_grenade:      { name: '수류탄 케이블타이 손잡이',quip: '안전핀에 손가락이 걸리지 않게 조심.' },
    grip_c4:           { name: '덕테이프 C4 손잡이',    quip: '손에 땀이 나면 조금 위험한 손잡이.' },
    // Controls / Triggers / Cores
    ctrl_detonator:    { name: '덕테이프 TNT 폭발코어', quip: '안전장치? 은색 덕테이프가 안전장치다.' },
    ctrl_hair:         { name: '쥐덫 방아쇠',           quip: '살짝만 건드려도 찰칵 격발된다.' },
    ctrl_arcade:       { name: '오락실 버튼 제어기',    quip: '연타할수록 손맛이 살아난다.' },
    ctrl_crank:        { name: '낚시릴 연사 크랭크',    quip: '미친 듯이 돌리면 연사 속도가 폭주한다.' },
    ctrl_nitro:        { name: '미니 NOS 가스 코어',    quip: '휘핑크림 가스통을 총에 달았다.' },
    ctrl_bolt:         { name: '문손잡이 퀵볼트',       quip: '빨간 서랍 손잡이라 당기기 편하다.' },
    ctrl_cpu:          { name: '고물 메인보드 칩',      quip: '버려진 컴퓨터에서 뜯어와 테이핑했다.' },
    ctrl_blackhole:    { name: '말굽 자석 코어',        quip: '주변 쇠붙이와 좀비를 죄다 끌어당긴다.' },
    ctrl_reactor:      { name: '전자레인지 과출력 코어',quip: '전자레인지 속 부품을 뜯어다 묶었다.' },
    ctrl_drone:        { name: '장난감 헬기 관제기',    quip: '프로펠러가 아직 돌아간다.' },
    // Launchers & Grenades
    gl_cannon:         { name: '배수관 유탄발사기',     quip: '녹슨 철제 배수관을 호스 클램프로 고정.' },
    gl_twin:           { name: '쌍발 PVC 발사기',       quip: '하수관 두 개를 X자 덕테이프로 합체.' },
    gl_tube_ext:       { name: '연장 PVC 파이프',       quip: '길어질수록 더 멀리 날아간다.' },
    collar_ring:       { name: '대형 호스 클램프',      quip: '꽉 조여두면 안 빠진다.' },
    chamber_box:       { name: '탄산캔 유탄 약실',      quip: '알루미늄 캔으로 만든 급탄구.' },
    gl_shell_frag:     { name: '수류탄 유탄',           quip: '그냥 수류탄을 통째로 발사관에 넣었다.' },
    gl_shell_shark:    { name: '상어 깡통 유탄',        quip: '통조림 깡통에 상어 이빨을 그려 넣었다.' },
    gl_shell_cryo:     { name: '아이스팩 유탄',         quip: '얼음 덩어리째로 날아간다.' },
    gl_shell_fire:     { name: '화염병 유탄',           quip: '천에 불을 붙인 클래식 화염병.' },
    gl_shell_emp:      { name: '배터리 감전 유탄',      quip: '건전지랑 코일을 덕테이프로 뭉쳤다.' },
    // 30 Extra Synergy-Matched Scrapyard Items!
    shock_charger:     { name: '고속 충전기 어댑터',    quip: '벽 콘센트용 충전기를 총에 우겨 넣었다.' },
    shock_powerstrip:  { name: '4구 멀티탭 과전압기',   quip: '빨간 스위치 켜면 좀비들이 춤을 춘다.' },
    shock_swatter:     { name: '전기 파리채 라켓',      quip: '모기 잡던 라켓에 전압을 100배 올렸다.' },
    shock_taser:       { name: '덕테이프 스턴건',       quip: '호신용 충격기를 방아쇠에 묶었다.' },
    shock_jumper_barrel:{ name: '점퍼선 감전 총열',     quip: '악어집게 두 개가 총구 끝에서 스파크를 튄다.' },
    shock_battery_stock:{ name: 'UPS 배터리 개머리판',  quip: '무겁지만 감전 출력만큼은 확실하다.' },
    cryo_fridge:       { name: '미니 냉장고 탄창',      quip: '냉동칸째로 뜯어와 총 밑에 달았다.' },
    cryo_extinguisher: { name: '탄산 소화기 냉각 포신', quip: '불 대신 좀비를 얼려버린다.' },
    cryo_snowglobe:    { name: '스노우볼 조준경',       quip: '흔들면 서리 폭풍이 보이기 시작한다.' },
    cryo_iceblock:     { name: '덕테이프 얼음 덩어리',  quip: '녹기 전에 다 쏴버리면 된다.' },
    cryo_popsicle_mag: { name: '소다 아이스바 3연 탄창',quip: '하드 세 개를 테이프로 묶어 급탄한다.' },
    cryo_fan_muzzle:   { name: 'PC 쿨링팬 포구',        quip: '컴퓨터 본체에서 뜯어온 냉각 팬.' },
    burn_iron:         { name: '시뻘건 전기 다리미',    quip: '주름 대신 좀비를 다려버린다.' },
    burn_hairdryer:    { name: '화염 헤어드라이어 총열',quip: '열풍 단계를 강풍을 넘어 화염으로 개조.' },
    burn_stove:        { name: '캠핑 가스버너 탄창',    quip: '라면 끓이던 버너를 그대로 꽂았다.' },
    burn_matchbox:     { name: '성냥갑 발화 팩',        quip: '성냥개비 통째로 그어서 쏜다.' },
    burn_lighter_scope:{ name: '지포 라이터 조준경',    quip: '불꽃 너머로 겨누면 이상하게 잘 맞는다.' },
    exp_pressurecooker:{ name: '압력밥솥 폭탄 탄창',    quip: '추가 흔들리기 시작하면 다 도망쳐라.' },
    exp_mine:          { name: '대전차 지뢰 패드',      quip: '터지면 어떡하냐고? 안 맞으면 된다.' },
    exp_firecracker:   { name: '연발 폭죽 다발',        quip: '명절 폭죽 6발을 한 번에 묶었다.' },
    exp_c4_barrel:     { name: 'C4 도배 총열',          quip: '총열에 점토 폭약을 떡칠해 버렸다.' },
    exp_propane_mag:   { name: 'LP 가스통 탄창',        quip: '밸브 열면 화력이 두 배로 뛴다.' },
    junk_wateringcan:  { name: '물뿌리개 확산 포구',    quip: '꽃에 물 주듯 납탄을 뿌려준다.' },
    junk_trumpet:      { name: '황동 트럼펫 나팔 포구', quip: '쏠 때마다 나팔 소리가 울려 퍼진다.' },
    junk_crowbar:      { name: '공사장 빨간 빠루 총열', quip: '문도 따고 좀비 장갑도 따버린다.' },
    junk_sledge:       { name: '오함마 쇠망치 포신',    quip: '탄환 무게가 해머급으로 올라간다.' },
    junk_camera:       { name: '필름 카메라 조준경',    quip: '셔터 누르는 순간 치명타가 터진다.' },
    junk_plunger:      { name: '뚫어뻥 개머리판',       quip: '어깨에 착 달라붙어 반동을 빨아들인다.' },
    junk_vacuum:       { name: '청소기 흡인 노즐',      quip: '주변 좀비들을 싹 빨아들인다.' },
    junk_brick:        { name: '구멍 벽돌 타격 판',     quip: '공사장 벽돌만큼 묵직한 건 없다.' },
    // Sci-Fi Model Kit & Action Figure Drone Attachments (Star Wars · StarCraft · Gundam!)
    fig_xwing:         { name: 'X-윙 프라모델 격납고',      quip: '날개 4장이 덕테이프로 X자 고정돼 있다.' },
    fig_tie:           { name: '타이파이터 냉각 피규어 도크', quip: '엔진 소리가 "끼야아악!" 하고 비명을 지른다.' },
    fig_falcon:        { name: '밀레니엄 팔콘 피규어 트리거', quip: '고물상 우주선 모형인데 생각보다 미사일이 잘 나간다.' },
    fig_r2d2:          { name: 'R2 드로이드 피규어 슬라이드', quip: '삐빅 뽀옥 소리를 내며 좀비 약점을 찍어준다.' },
    fig_deathstar:     { name: '데스스타 모형 궤도 조준경',  quip: '저건 달이 아니라 볼링공에 조립한 우주 요새다.' },
    fig_lightsaber:    { name: '광선검 손잡이 출력 칩',      quip: '장난감 광선검의 카이버 크리스털(?)을 뜯어 넣었다.' },
    fig_vader:         { name: '다스 베이더 헬멧 연산 칩',   quip: '"쿠우우... 파아아..." 숨소리와 함께 약점을 조준한다.' },
    fig_carrier:       { name: '황금 캐리어 한정판 도크',    quip: '한정판 캐리어 모형에 건전지를 12개 쑤셔 넣었다.' },
    fig_probe:         { name: '프로토스 프로브 피규어 도크', quip: '미네랄 대신 좀비 머리를 캐러 출격한다.' },
    fig_mutalisk:      { name: '뮤탈리스크 피규어 포드',     quip: '고무 날개를 퍼덕이며 좀비 떼에 산탄을 뱉는다.' },
    fig_scourge:       { name: '스커지 자폭 피규어 칩',      quip: '폭죽을 등에 업은 저그 미니 피규어 두 마리.' },
    fig_wraith:        { name: '테란 레이스 피규어 총구',    quip: '은폐 기능은 고장 났지만 네이팜은 기가 막히다.' },
    fig_vessel:        { name: '사이언스 베슬 피규어 탄창',  quip: '빙글빙글 도는 원반에서 EMP가 뿜어져 나온다.' },
    fig_arbiter:       { name: '프로토스 아비터 피규어 탄두', quip: '리콜은 못 써도 좀비를 한곳에 뭉쳐놓긴 충분하다.' },
    fig_battlecruiser: { name: '배틀크루저 야마토 피규어 코어', quip: '"배틀크루저 작전 개시!" 건전지 넣을 때마다 음성이 나온다.' },
    fig_pylon:         { name: '미니 파일런 수정탑 프레임',  quip: '"파일런을 더 지어야 합니다!" 푸른 수정이 화력을 증폭한다.' },
    fig_gundam:        { name: 'RX-78 건프라 저격 피규어',   quip: '황금 V자 뿔이 부러지지 않게 순접으로 보강했다.' },
    fig_zaku:          { name: '자쿠 II 바주카 피규어 도크', quip: '분홍색 모노아이가 번쩍이면 바주카가 날아간다.' },
    fig_haro:          { name: '하로 회전 피규어 날개',      quip: '동그란 녹색 하로에 커터칼을 양옆으로 붙였다.' },
    fig_funnel:        { name: '뉴건담 핀 판넬 피규어 랙',   quip: 'ㄷ자 판넬 프라모델에 고출력 레이저를 우겨 넣었다.' },
    fig_sazabi:        { name: '붉은 혜성 사자비 피규어 총열', quip: '빨간색 도색이라 일반 피규어보다 3배 빠르다.' },
    fig_psycho:        { name: '뉴타입 사이코프레임 칩',     quip: '초록빛 투명 런너 조각을 끼웠더니 피규어들이 춤춘다.' },
    fig_vfin:          { name: '황금 건프라 V자 뿔 프레임',  quip: '안테나 뿔만 달아줘도 관통력이 3배는 강해 보인다.' },
    fig_freedom:       { name: '프리덤 쌍익 피규어 보강 랙', quip: '날개를 활짝 펼치면 모든 피규어가 일제히 쌍열 포화를 쏜다.' }
  };

  // Option 1: Apply unique Scrapyard Kitbashing Names + B-Movie Quips to all effect attachments!
  const NPC_PREFIXES = ['소라의 ', '진의 ', '유나의 ', '미라의 ', '레온의 ', '케인의 ', '린의 ', '모건의 ', '하나의 ', '수현의 '];
  const SYN_ADJS = {
    explosion: ['폭열 ', '고폭 ', '연쇄 ', '초폭 ', '기폭 '],
    shock:     ['고압 ', '과전압 ', '전격 ', '감전 ', '누전 '],
    chill:     ['초냉각 ', '서리 ', '냉동 ', '영하 ', '빙결 '],
    burn:      ['작열 ', '소이 ', '화염 ', '과열 ', '불꽃 '],
    pierce:    ['철갑 ', '관통 ', '송곳 ', '초관통 ', '강철 '],
    impact:    ['중량 ', '강타 ', '묵직한 ', '분쇄 ', '초중량 '],
    precision: ['정밀 ', '저격 ', '표적 ', '집중 ', '조준 '],
    barrage:   ['폭주 ', '광속 ', '연사 ', '난사 ', '과속 '],
    feed:      ['급속 ', '초고속 ', '직결 ', '순환 ', '자동 '],
    ballistic: ['대구경 ', '초음속 ', '중포 ', '거포 ', '장거리 '],
    multishot: ['산탄 ', '다발 ', '확산 ', '쌍발 ', '부채꼴 '],
    sweep:     ['광역 ', '확산 ', '초장거리 ', '태풍 ', '나팔 '],
    chassis:   ['중장갑 ', '돌격 ', '불도저 ', '공성 ', '철갑 '],
    drone:     ['캐리어 ', '요격기 ', '편대 ', '모선 ', '자율 '],
    crew:      ['협공 ', '지원 ', '교신 ', '전술 ', '엄호 '],
    ordnance:  ['포격 ', '유탄 ', '곡사 ', '폭격 ', '중화기 '],
    reaction:  ['폭주 ', '융합 ', '연계 ', '변이 ', '혼합 ']
  };
  const FALLBACK_ADJS = ['특제 ', '마개조 ', '덕테이프 ', '고물상 ', '투박한 ', '용접 ', '임시 ', '개량 '];

  function applyScrapyardNames(PARTS, MODULES, pickSpriteKey, detectAbility) {
    const used = new Set();
    const usedSprites = new Map();
    for (const [id, p] of Object.entries(PARTS)) {
      if (!p || !p.effect) continue;
      // Compute & lock spriteKey BEFORE mutating p.name so visuals never drift!
      const ability = detectAbility ? detectAbility(id, p) : '';
      const key = pickSpriteKey(id, ability, p, usedSprites);
      p._spriteKey = key;
      usedSprites.set(key, (usedSprites.get(key) || 0) + 1);
      const kindKey = `${p.kind || 'core'}|${key}`;
      usedSprites.set(kindKey, (usedSprites.get(kindKey) || 0) + 1);
      const meta = SCRAPYARD_META[key];
      if (!meta) continue;
      if (p.weapon === 'shotgun' || p.weapon === 'chainsaw' || p.kind === 'chassisDash' || p.kind === 'chassisSub' || p.figureSprite || p.droneData || p.droneEnhancer) { p.quip = p.quip || meta.quip; continue; }
      const origName = p.name || '';
      const npcPre = NPC_PREFIXES.find(pre => origName.startsWith(pre)) || '';
      const syns = globalThis.IronSynergy?.of?.(id) || [];
      let baseName = npcPre + meta.name;
      if (used.has(baseName)) {
        const adjPool = (syns[0] && SYN_ADJS[syns[0]]) ? SYN_ADJS[syns[0]] : FALLBACK_ADJS;
        let picked = null;
        for (const adj of [...adjPool, ...FALLBACK_ADJS]) {
          const cand = npcPre + adj + meta.name;
          if (!used.has(cand)) { picked = cand; break; }
        }
        baseName = picked || `${baseName} Mk.${used.size % 9 + 2}`;
      }
      used.add(baseName);
      p.origName = origName;
      p.name = baseName;
      p.short = meta.name;
      p.quip = meta.quip;
      if (MODULES && MODULES[id]) {
        MODULES[id].name = p.name;
        MODULES[id].short = p.short;
      }
    }
  }

  globalThis.IronPixelHD = {
    RAMPS,
    SCRAPYARD_META,
    applyScrapyardNames,
    PixelCanvas,
    partImage,
    cartridgeLayers,
    keyPartImage,
    renderPartSVG,
    renderCartridgeSVG,
    warheadOnlyImage,
    renderGrenadeSVG,
    buildHDAssembly
  };
})();
