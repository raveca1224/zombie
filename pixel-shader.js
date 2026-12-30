/* Octopath Traveler HD-2D & Retro Pixel-Art Renderer (IronPixelShader)
 * - Default mode: 'hd2d' (옥토패스 HD-2D) — crisp 2px 16-bit pixel art with warm sunlit/lantern highlights,
 *   rich Prussian-indigo shadows, subtle 4x4 Bayer ordered pixel dither, and delicate pixel-art ink creases!
 * - Also preserves 'retro4' (밤 5bit 레트로), 'b' (굵은 밤 3px), and 'off' (도트 OFF).
 * - Uses gl.texSubImage2D + dedicated WebGL underlay behind transparent #field (zero readback stalls!).
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'iron-circuit-pixel-mode-v7';
  const MODES = {
    hd2d:   { id: 'hd2d',   label: '옥토패스 3D HD-2D', desc: '실제 3D 원근 카메라 + 도트 텍스처 + 실시간 조명·반사수면·블룸·틸트시프트 DoF', pixelSize: 2, tones: 10.0, snap: 0.72, ink: 0.34, sat: 1.08, hd2d: 1.0 },
    retro4: { id: 'retro4', label: '밤 5bit 레트로', desc: '저채도 야간 5bit(24~32색) 도트',           pixelSize: 2, tones: 6.0,  snap: 0.82, ink: 0.46, sat: 0.78, hd2d: 0.0 },
    b:      { id: 'b',      label: '굵은 밤 3px',    desc: '굵은 3px 야간 5bit 도트',                  pixelSize: 3, tones: 6.0,  snap: 0.86, ink: 0.50, sat: 0.76, hd2d: 0.0 },
    off:    { id: 'off',    label: '도트 OFF',       desc: '원본 해상도 렌더링',                        pixelSize: 1, tones: 0.0,  snap: 0.0,  ink: 0.0,  sat: 1.0,  hd2d: 0.0 }
  };

  let currentMode = 'hd2d';
  try {
    const saved = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (saved && MODES[saved]) currentMode = saved;
  } catch {}

  const VS_SRC = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FS_SRC = `
    precision mediump float;
    uniform sampler2D uTex;
    uniform vec2 uSize;
    uniform float uTones;
    uniform float uSnap;
    uniform float uInk;
    uniform float uSat;
    uniform float uHd2d;
    varying vec2 vUv;

    float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

    // Crisp 4x4 Bayer ordered pixel-dither matrix (returns [-0.5, +0.5]) for painterly 16-bit shading
    float bayer4(vec2 p) {
      vec2 q = mod(floor(p), 4.0);
      int idx = int(q.x) + int(q.y) * 4;
      float m = 0.0;
      if (idx == 0)  m = 0.0;  else if (idx == 1)  m = 8.0;  else if (idx == 2)  m = 2.0;  else if (idx == 3)  m = 10.0;
      else if (idx == 4)  m = 12.0; else if (idx == 5)  m = 4.0;  else if (idx == 6)  m = 14.0; else if (idx == 7)  m = 6.0;
      else if (idx == 8)  m = 3.0;  else if (idx == 9)  m = 11.0; else if (idx == 10) m = 1.0;  else if (idx == 11) m = 9.0;
      else if (idx == 12) m = 15.0; else if (idx == 13) m = 7.0;  else if (idx == 14) m = 13.0; else m = 5.0;
      return (m / 16.0) - 0.5;
    }

    void main() {
      vec2 texel = 1.0 / uSize;
      vec3 c  = texture2D(uTex, vUv).rgb;
      vec3 nL = texture2D(uTex, vUv + vec2(-texel.x, 0.0)).rgb;
      vec3 nR = texture2D(uTex, vUv + vec2( texel.x, 0.0)).rgb;
      vec3 nU = texture2D(uTex, vUv + vec2(0.0, -texel.y)).rgb;
      vec3 nD = texture2D(uTex, vUv + vec2(0.0,  texel.y)).rgb;

      float lC = luma(c);
      float lL = luma(nL), lR = luma(nR), lU = luma(nU), lD = luma(nD);

      vec3 maxCol = nL; float lMax = lL;
      if (lR > lMax) { lMax = lR; maxCol = nR; }
      if (lU > lMax) { lMax = lU; maxCol = nU; }
      if (lD > lMax) { lMax = lD; maxCol = nD; }

      vec3 minCol = nL; float lMin = lL;
      if (lR < lMin) { lMin = lR; minCol = nR; }
      if (lU < lMin) { lMin = lU; minCol = nU; }
      if (lD < lMin) { lMin = lD; minCol = nD; }

      // 1) De-AA Hard-Edge Snap: eliminates Canvas2D anti-alias blur for razor-sharp pixel cuts!
      float span = lMax - lMin;
      if (span > 0.13 && uSnap > 0.0) {
        float t = clamp((lC - lMin) / span, 0.0, 1.0);
        float hard = smoothstep(0.28, 0.72, t);
        vec3 snapped = mix(minCol, maxCol, hard);
        float edgeWeight = (1.0 - abs(t * 2.0 - 1.0)) * smoothstep(0.13, 0.30, span);
        c = mix(c, snapped, edgeWeight * uSnap);
        lC = luma(c);
      }

      // 2) Delicate 1px pixel-art silhouette ink crease around high-contrast foreground objects
      float edgeDrop = max(0.0, lMax - lC);
      if (edgeDrop > 0.22 && lC < 0.32) {
        float inkFactor = smoothstep(0.22, 0.42, edgeDrop) * uInk;
        c *= (1.0 - inkFactor);
        lC = luma(c);
      }

      // 3A) OCTOPATH TRAVELER HD-2D PAINTERLY PIXEL PALETTE
      if (uHd2d > 0.5) {
        vec2 pixCoord = vUv * uSize;
        float dither = bayer4(pixCoord) * 0.022;

        // Subtle 16-bit painterly channel quantization with Bayer dither (rich colors, zero muddy gray!)
        float steps = max(6.0, uTones);
        vec3 q = floor(clamp(c + vec3(dither), 0.0, 1.0) * steps + 0.5) / steps;

        // Gentle Octopath saturation boost & Painterly Cool-Shadow -> Warm-Highlight Hue Shifting!
        float qL = luma(q);
        vec3 chroma = (q - vec3(qL)) * uSat;
        vec3 graded = vec3(qL) + chroma;

        float shadowW = smoothstep(0.45, 0.04, qL);
        float highW   = smoothstep(0.48, 0.92, qL);
        // Prussian-indigo shadows + warm parchment-amber highlights (classic Octopath Traveler look!)
        graded += shadowW * vec3(-0.014, -0.002, 0.032);
        graded += highW   * vec3( 0.034,  0.020, -0.022);

        // Preserve vibrant sprite highlights & keep shadow floor rich (not crushed black)
        c = clamp(graded, 0.0, 1.0);
      } else if (uTones >= 2.0) {
        // 3B) Legacy Nocturnal Muted 5-Bit Retro Palette
        float maxC = max(c.r, max(c.g, c.b));
        float minC = min(c.r, min(c.g, c.b));
        float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;

        float nightL = pow(clamp(lC, 0.0, 1.0), 1.16) * 0.88;
        float band = floor(clamp(pow(nightL, 0.84), 0.0, 0.999) * uTones);
        float qL = band < 0.5 ? 0.035
                 : band < 1.5 ? 0.135
                 : band < 2.5 ? 0.255
                 : band < 3.5 ? 0.415
                 : band < 4.5 ? 0.620
                 : 0.855;

        float bgMask = smoothstep(0.012, 0.065, lC);
        float targetL = mix(nightL * 0.72, qL, bgMask);

        vec3 chroma = c - vec3(lC);
        float chromaLen = length(chroma);
        vec3 snappedChroma = vec3(0.0);
        if (chromaLen > 0.022 && bgMask > 0.1) {
          vec3 dir = chroma / chromaLen;
          dir = normalize(floor(dir * 4.0 + 0.5) / 4.0 + vec3(0.0001));
          float qSat = sat > 0.50 ? 0.27 : sat > 0.24 ? 0.17 : 0.09;
          float rampScale = band < 1.5 ? 0.58 : band > 4.5 ? 0.68 : 0.95;
          snappedChroma = dir * (qSat * rampScale * uSat);
        }

        vec3 hueShift = band < 0.5 ? vec3(-0.010, -0.004, 0.016)
                      : band < 2.5 ? vec3(-0.002, 0.000, 0.004)
                      : band > 4.5 ? vec3(0.024, 0.018, -0.014)
                      : vec3(0.006, 0.006, -0.003);
        c = clamp(vec3(targetL) + snappedChroma + hueShift * bgMask, 0.0, 1.0);
      }

      gl_FragColor = vec4(c, 1.0);
    }
  `;

  class DeadCellsPipeline {
    constructor() {
      this.worldCanvas = document.createElement('canvas');
      this.worldCtx = this.worldCanvas.getContext('2d', { alpha: false, willReadFrequently: false });
      this.glCanvas = document.createElement('canvas');
      this.glCanvas.id = 'fieldPixelUnderlay';
      this.glCanvas.setAttribute('aria-hidden', 'true');
      this.glCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none;z-index:0;display:none';
      this.gl = null;
      this.prog = null;
      this.tex = null;
      this.texW = 0;
      this.texH = 0;
      this.uLoc = null;
      this.attachedTarget = null;
      this.initGL();
    }

    initGL() {
      try {
        const gl = this.glCanvas.getContext('webgl', {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          preserveDrawingBuffer: false,
          powerPreference: 'high-performance'
        });
        if (!gl) return;
        const compile = (type, src) => {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
          return sh;
        };
        const vs = compile(gl.VERTEX_SHADER, VS_SRC);
        const fs = compile(gl.FRAGMENT_SHADER, FS_SRC);
        if (!vs || !fs) return;
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        this.gl = gl;
        this.prog = prog;
        this.tex = tex;
        this.uLoc = {
          size:  gl.getUniformLocation(prog, 'uSize'),
          tones: gl.getUniformLocation(prog, 'uTones'),
          snap:  gl.getUniformLocation(prog, 'uSnap'),
          ink:   gl.getUniformLocation(prog, 'uInk'),
          sat:   gl.getUniformLocation(prog, 'uSat'),
          hd2d:  gl.getUniformLocation(prog, 'uHd2d')
        };
        gl.useProgram(prog);
      } catch {
        this.gl = null;
      }
    }

    ensureUnderlay(targetCanvas) {
      if (!this.gl || !targetCanvas || !targetCanvas.parentElement) return false;
      if (this.attachedTarget !== targetCanvas) {
        const parent = targetCanvas.parentElement;
        if (!this.glCanvas.parentElement) parent.insertBefore(this.glCanvas, targetCanvas);
        targetCanvas.style.position = 'relative';
        targetCanvas.style.zIndex = '0';
        targetCanvas.style.background = 'transparent';
        this.attachedTarget = targetCanvas;
      }
      if (this.glCanvas.style.display !== 'block') this.glCanvas.style.display = 'block';
      return true;
    }

    hideUnderlay() {
      if (this.glCanvas.style.display !== 'none') this.glCanvas.style.display = 'none';
    }

    effectivePixelSize(width, modeCfg) {
      if (modeCfg.pixelSize <= 1) return 1;
      // Keep Octopath HD-2D crisp at 2px so hand-pixeled cobbles, shingles, waves & windows stay sharp!
      if (modeCfg.hd2d > 0.5) return modeCfg.pixelSize;
      return width >= 1150 ? Math.max(3, modeCfg.pixelSize) : modeCfg.pixelSize;
    }

    begin(width, height, modeCfg) {
      const ps = this.effectivePixelSize(width, modeCfg);
      const pw = Math.max(120, Math.ceil(width / ps));
      const ph = Math.max(80, Math.ceil(height / ps));
      if (this.worldCanvas.width !== pw || this.worldCanvas.height !== ph) {
        this.worldCanvas.width = pw;
        this.worldCanvas.height = ph;
        if (this.gl) {
          this.glCanvas.width = pw;
          this.glCanvas.height = ph;
          this.gl.viewport(0, 0, pw, ph);
          this.texW = 0; this.texH = 0;
        }
      }
      this.worldCtx.setTransform(1 / ps, 0, 0, 1 / ps, 0, 0);
      this.worldCtx.imageSmoothingEnabled = false;
      return { ctx: this.worldCtx, pw, ph, pixelSize: ps };
    }

    present(targetCtx, width, height, dpr, modeCfg) {
      const pw = this.worldCanvas.width, ph = this.worldCanvas.height;
      const ps = this.effectivePixelSize(width, modeCfg);
      if (this.gl && this.prog && this.ensureUnderlay(targetCtx.canvas)) {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        if (this.texW !== pw || this.texH !== ph) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.worldCanvas);
          this.texW = pw; this.texH = ph;
        } else {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.worldCanvas);
        }
        gl.uniform2f(this.uLoc.size, pw, ph);
        gl.uniform1f(this.uLoc.tones, modeCfg.tones);
        gl.uniform1f(this.uLoc.snap, modeCfg.snap);
        gl.uniform1f(this.uLoc.ink, modeCfg.ink);
        gl.uniform1f(this.uLoc.sat, modeCfg.sat);
        gl.uniform1f(this.uLoc.hd2d, modeCfg.hd2d || 0.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        targetCtx.clearRect(0, 0, width, height);
        return;
      }

      this.hideUnderlay();
      targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      targetCtx.imageSmoothingEnabled = false;
      targetCtx.drawImage(this.worldCanvas, 0, 0, pw, ph, 0, 0, pw * ps, ph * ps);
      targetCtx.imageSmoothingEnabled = true;
    }
  }

  let singleton = null;
  function pipeline() {
    if (!singleton) singleton = new DeadCellsPipeline();
    return singleton;
  }

  function getMode() { return MODES[currentMode] || MODES.hd2d; }
  function setMode(next) {
    if (!MODES[next]) return getMode();
    currentMode = next;
    try { globalThis.localStorage?.setItem(STORAGE_KEY, currentMode); } catch {}
    if (MODES[currentMode].pixelSize <= 1) singleton?.hideUnderlay();
    return MODES[currentMode];
  }
  function cycleMode() {
    const order = ['hd2d', 'retro4', 'b', 'off'];
    const idx = order.indexOf(currentMode);
    return setMode(order[(idx + 1) % order.length]);
  }

  globalThis.IronPixelShader = { MODES, getMode, setMode, cycleMode, pipeline };
})();
