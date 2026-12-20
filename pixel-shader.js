/* 2-Bit 4-Color Per-Object Retro Pixel-Art Renderer (IronPixelShader)
 * - Ultra-fast adaptive virtual buffer (~640px wide: pixelSize 3 on 1080p, 2 on 720p/800p)
 * - Uses gl.texSubImage2D (zero texture reallocation stalls on Windows Optimus laptops!)
 *   + dedicated high-performance WebGL underlay behind transparent #field (zero WebGL->2D readback!)
 * - Fragment shader: ZERO bloom bleed, De-AA hard-edge snap, 1px dark retro ink contour,
 *   and strict 2-BIT (4 discrete shades per object hue) authentic retro palette quantization!
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'iron-circuit-pixel-mode-v5';
  const MODES = {
    retro4: { id: 'retro4', label: '밤 5bit 레트로', desc: '저채도 야간 5bit(24~32색) 도트', pixelSize: 2, tones: 6.0, snap: 0.82, ink: 0.46, sat: 0.78 },
    b:      { id: 'b',      label: '굵은 밤 3px',    desc: '굵은 3px 야간 5bit 도트',        pixelSize: 3, tones: 6.0, snap: 0.86, ink: 0.50, sat: 0.76 },
    off:    { id: 'off',    label: '도트 OFF',       desc: '원본 해상도 렌더링',              pixelSize: 1, tones: 0.0, snap: 0.0,  ink: 0.0,  sat: 1.0  }
  };

  let currentMode = 'retro4';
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

  // Crisp Hard-Edge Per-Object 2-Bit (4-Color) Retro Shader:
  // - Zero bloom/blur, De-AA hard-edge snap, 1px dark silhouette ink
  // - Preserves each object's distinct hue while strictly quantizing EVERY object into 4 discrete 2-bit tones!
  const FS_SRC = `
    precision mediump float;
    uniform sampler2D uTex;
    uniform vec2 uSize;
    uniform float uTones;
    uniform float uSnap;
    uniform float uInk;
    uniform float uSat;
    varying vec2 vUv;

    float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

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

      // 1) De-AA Hard-Edge Snap: turns soft Canvas2D anti-aliased edges into razor-sharp pixel cuts!
      float span = lMax - lMin;
      if (span > 0.13 && uSnap > 0.0) {
        float t = clamp((lC - lMin) / span, 0.0, 1.0);
        float hard = smoothstep(0.28, 0.72, t);
        vec3 snapped = mix(minCol, maxCol, hard);
        float edgeWeight = (1.0 - abs(t * 2.0 - 1.0)) * smoothstep(0.13, 0.30, span);
        c = mix(c, snapped, edgeWeight * uSnap);
        lC = luma(c);
      }

      // 2) Crisp 1px dark retro silhouette ink contour around high-contrast foreground objects
      float edgeDrop = max(0.0, lMax - lC);
      if (edgeDrop > 0.22 && lC < 0.28) {
        float inkFactor = smoothstep(0.22, 0.40, edgeDrop) * uInk;
        c *= (1.0 - inkFactor);
        lC = luma(c);
      }

      // 3) Nocturnal Muted 5-Bit (~24-32 color) Atmospheric Palette (ZERO checkerboard dithering!)
      // Inspired by muted 16-bit pixel art (Live in Adventure): darkened for night, cool indigo shadows,
      // muted olive/slate midtones, and warm moonlit/amber highlights with clean Hue Shifting!
      if (uTones >= 2.0) {
        float maxC = max(c.r, max(c.g, c.b));
        float minC = min(c.r, min(c.g, c.b));
        float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;

        // Nighttime darkening curve: deeper midnight ambience while keeping sprites & silhouettes readable
        float nightL = pow(clamp(lC, 0.0, 1.0), 1.16) * 0.88;
        float band = floor(clamp(pow(nightL, 0.84), 0.0, 0.999) * uTones);
        float qL = band < 0.5 ? 0.035
                 : band < 1.5 ? 0.135
                 : band < 2.5 ? 0.255
                 : band < 3.5 ? 0.415
                 : band < 4.5 ? 0.620
                 : 0.855;

        // Preserve pure deep night void without lifting darkness to gray
        float bgMask = smoothstep(0.012, 0.065, lC);
        float targetL = mix(nightL * 0.72, qL, bgMask);

        // Muted atmospheric chroma quantization (cohesive low-sat tone, zero harsh neon, zero dithering!)
        vec3 chroma = c - vec3(lC);
        float chromaLen = length(chroma);
        vec3 snappedChroma = vec3(0.0);
        if (chromaLen > 0.022 && bgMask > 0.1) {
          vec3 dir = chroma / chromaLen;
          // 16 clean muted retro hue directions
          dir = normalize(floor(dir * 4.0 + 0.5) / 4.0 + vec3(0.0001));
          float qSat = sat > 0.50 ? 0.27 : sat > 0.24 ? 0.17 : 0.09;
          float rampScale = band < 1.5 ? 0.58 : band > 4.5 ? 0.68 : 0.95;
          snappedChroma = dir * (qSat * rampScale * uSat);
        }

        // Cool-to-Warm Hue Shifting: deep shadows cool slate, midtones clean neutral gray, highlights warm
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
          sat:   gl.getUniformLocation(prog, 'uSat')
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
      // Keep internal virtual width ~500-640px on 1080p laptops (100% & 125% scaling!)
      if (modeCfg.pixelSize <= 1) return 1;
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
        // Use texSubImage2D after initial allocation to avoid per-frame D3D11/ANGLE texture reallocation stalls!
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

  function getMode() { return MODES[currentMode] || MODES.retro4; }
  function setMode(next) {
    if (!MODES[next]) return getMode();
    currentMode = next;
    try { globalThis.localStorage?.setItem(STORAGE_KEY, currentMode); } catch {}
    if (MODES[currentMode].pixelSize <= 1) singleton?.hideUnderlay();
    return MODES[currentMode];
  }
  function cycleMode() {
    const order = ['retro4', 'b', 'off'];
    const idx = order.indexOf(currentMode);
    return setMode(order[(idx + 1) % order.length]);
  }

  globalThis.IronPixelShader = { MODES, getMode, setMode, cycleMode, pipeline };
})();
