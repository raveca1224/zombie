/* Dead Cells-style Crisp Real-Time Pixel-Art Renderer (IronPixelShader)
 * - Renders world into a compact virtual pixel buffer (2px crisp Dead Cells = 960x540 on 1080p)
 * - Uses a dedicated high-performance WebGL underlay canvas mounted directly behind #field
 *   so there is ZERO WebGL->Canvas2D readback stall on Windows Optimus / Intel UHD laptops!
 * - Fragment shader: ZERO blurry bloom, De-AA hard-edge pixel snap ("딱 잘라보이는 도트"),
 *   subtle 1px dark silhouette contour ink, and clean crisp 22-step palette quantization.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'iron-circuit-pixel-mode-v3';
  const MODES = {
    crisp: { id: 'crisp', label: '데드셀 2px', desc: '번짐 없는 선명 2px 데드셀 도트', pixelSize: 2, levels: 22, dither: 0.014, sat: 1.12, snap: 0.72, ink: 0.34 },
    b:     { id: 'b',     label: '레트로 3px', desc: '번짐 없는 굵은 3px 도트', pixelSize: 3, levels: 18, dither: 0.018, sat: 1.14, snap: 0.78, ink: 0.38 },
    off:   { id: 'off',   label: '도트 OFF',   desc: '원본 해상도 렌더링', pixelSize: 1, levels: 0,  dither: 0,     sat: 1.0,  snap: 0,    ink: 0 }
  };

  let currentMode = 'crisp';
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

  // Crisp Hard-Edge Dead Cells Shader: ZERO bloom bleed, De-AA hard-edge snap, subtle 1px dark silhouette ink, clean 2x2 dither!
  const FS_SRC = `
    precision mediump float;
    uniform sampler2D uTex;
    uniform vec2 uSize;
    uniform float uLevels;
    uniform float uDither;
    uniform float uSat;
    uniform float uSnap;
    uniform float uInk;
    varying vec2 vUv;

    float bayer2(vec2 p) {
      float x = floor(mod(p.x, 2.0));
      float y = floor(mod(p.y, 2.0));
      return (x * 2.0 + y * 3.0 - 2.0 * x * y) * 0.25;
    }

    float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

    void main() {
      vec2 texel = 1.0 / uSize;
      vec3 c = texture2D(uTex, vUv).rgb;
      vec3 nL = texture2D(uTex, vUv + vec2(-texel.x, 0.0)).rgb;
      vec3 nR = texture2D(uTex, vUv + vec2( texel.x, 0.0)).rgb;
      vec3 nU = texture2D(uTex, vUv + vec2(0.0, -texel.y)).rgb;
      vec3 nD = texture2D(uTex, vUv + vec2(0.0,  texel.y)).rgb;

      float lC = luma(c);
      float lL = luma(nL), lR = luma(nR), lU = luma(nU), lD = luma(nD);

      // Find crisp darkest & brightest orthogonal neighbors
      vec3 maxCol = nL; float lMax = lL;
      if (lR > lMax) { lMax = lR; maxCol = nR; }
      if (lU > lMax) { lMax = lU; maxCol = nU; }
      if (lD > lMax) { lMax = lD; maxCol = nD; }

      vec3 minCol = nL; float lMin = lL;
      if (lR < lMin) { lMin = lR; minCol = nR; }
      if (lU < lMin) { lMin = lU; minCol = nU; }
      if (lD < lMin) { lMin = lD; minCol = nD; }

      // 1) De-AA Hard-Edge Snap: kills soft fuzzy Canvas2D anti-aliased edge fringes ("딱 잘라보이는 도트"!)
      float span = lMax - lMin;
      if (span > 0.14 && uSnap > 0.0) {
        float t = clamp((lC - lMin) / span, 0.0, 1.0);
        // Steep crisp threshold pulls mid-grey AA fringes cleanly to either side (zero blur!)
        float hard = smoothstep(0.30, 0.70, t);
        vec3 snapped = mix(minCol, maxCol, hard);
        // Only snap pixels that actually sit on an AA transition ramp
        float edgeWeight = (1.0 - abs(t * 2.0 - 1.0)) * smoothstep(0.14, 0.32, span);
        c = mix(c, snapped, edgeWeight * uSnap);
        lC = luma(c);
      }

      // 2) Crisp 1-pixel dark arcade contour ink on high-contrast object boundaries (Dead Cells pop!)
      float edgeDrop = max(0.0, lMax - lC);
      if (edgeDrop > 0.22 && lC < 0.30) {
        float inkFactor = smoothstep(0.22, 0.42, edgeDrop) * uInk;
        c *= (1.0 - inkFactor);
      }

      // 3) Clean vibrant contrast (NO bloom, NO smudge!)
      float g = luma(c);
      c = mix(vec3(g), c, uSat);
      c = clamp((c - 0.5) * 1.05 + 0.5, 0.0, 1.0);

      // 4) Clean crisp palette snap with ultra-light 2x2 Bayer (eliminates muddy 4x4 noise!)
      float b = bayer2(floor(vUv * uSize)) - 0.375;
      vec3 q = floor((c + b * uDither) * uLevels + 0.5) / uLevels;
      float darkMask = smoothstep(0.015, 0.065, g);
      vec3 finalCol = mix(c, clamp(q, 0.0, 1.0), darkMask);

      gl_FragColor = vec4(finalCol, 1.0);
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
          size:   gl.getUniformLocation(prog, 'uSize'),
          levels: gl.getUniformLocation(prog, 'uLevels'),
          dither: gl.getUniformLocation(prog, 'uDither'),
          sat:    gl.getUniformLocation(prog, 'uSat'),
          snap:   gl.getUniformLocation(prog, 'uSnap'),
          ink:    gl.getUniformLocation(prog, 'uInk')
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

    begin(width, height, modeCfg) {
      const ps = modeCfg.pixelSize;
      const pw = Math.max(120, Math.ceil(width / ps));
      const ph = Math.max(80, Math.ceil(height / ps));
      if (this.worldCanvas.width !== pw || this.worldCanvas.height !== ph) {
        this.worldCanvas.width = pw;
        this.worldCanvas.height = ph;
        if (this.gl) {
          this.glCanvas.width = pw;
          this.glCanvas.height = ph;
          this.gl.viewport(0, 0, pw, ph);
        }
      }
      this.worldCtx.setTransform(1 / ps, 0, 0, 1 / ps, 0, 0);
      this.worldCtx.imageSmoothingEnabled = false;
      return { ctx: this.worldCtx, pw, ph, pixelSize: ps };
    }

    present(targetCtx, width, height, dpr, modeCfg) {
      const pw = this.worldCanvas.width, ph = this.worldCanvas.height;
      if (this.gl && this.prog && this.ensureUnderlay(targetCtx.canvas)) {
        // ZERO-READBACK HARDWARE PATH: WebGL renders straight to #fieldPixelUnderlay!
        // Main 2D canvas (#field) simply clears transparent so crisp HD text overlays on top with ZERO GPU->2D stall!
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.worldCanvas);
        gl.uniform2f(this.uLoc.size, pw, ph);
        gl.uniform1f(this.uLoc.levels, modeCfg.levels);
        gl.uniform1f(this.uLoc.dither, modeCfg.dither);
        gl.uniform1f(this.uLoc.sat, modeCfg.sat);
        gl.uniform1f(this.uLoc.snap, modeCfg.snap);
        gl.uniform1f(this.uLoc.ink, modeCfg.ink);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        targetCtx.clearRect(0, 0, width, height);
        return;
      }

      // Automatic Canvas2D fallback when WebGL is unavailable
      this.hideUnderlay();
      targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      targetCtx.imageSmoothingEnabled = false;
      targetCtx.drawImage(this.worldCanvas, 0, 0, pw, ph, 0, 0, pw * modeCfg.pixelSize, ph * modeCfg.pixelSize);
      targetCtx.imageSmoothingEnabled = true;
    }
  }

  let singleton = null;
  function pipeline() {
    if (!singleton) singleton = new DeadCellsPipeline();
    return singleton;
  }

  function getMode() { return MODES[currentMode] || MODES.crisp; }
  function setMode(next) {
    if (!MODES[next]) return getMode();
    currentMode = next;
    try { globalThis.localStorage?.setItem(STORAGE_KEY, currentMode); } catch {}
    if (MODES[currentMode].pixelSize <= 1) singleton?.hideUnderlay();
    return MODES[currentMode];
  }
  function cycleMode() {
    const order = ['crisp', 'b', 'off'];
    const idx = order.indexOf(currentMode);
    return setMode(order[(idx + 1) % order.length]);
  }

  globalThis.IronPixelShader = { MODES, getMode, setMode, cycleMode, pipeline };
})();
