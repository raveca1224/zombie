/* True 3D Perspective WebGL HD-2D Engine (IronHD2D) — Built Using Octopath Traveler's Exact Architecture:
 * 1) True 3D Perspective Camera (FOV 38°, Diorama Pitch ~35°) with exact 3D ray-plane mouse aiming
 * 2) Full Native HD 3D Polygonal World Geometry with Depth Buffer (gl.DEPTH_TEST) & NEAREST Pixel-Art Textures
 * 3) Procedural Texel Bump-Normal Shading + Real-Time 3D Dynamic Point Lights (16) + 3D Headlight Spotlight + Contact AO
 * 4) Real-Time 3D Reflective Water Shader (smooth HD waves, Fresnel reflections, shoreline foam) on Ocean & Fountain
 * 5) Upright 3D Pixel-Art Billboard Props (trees, glowing streetlamps, boats) + 3D Perspective Ground Decals
 * 6) Full-HD Multi-Pass GPU Post-Processing: Real Optical Tilt-Shift Depth of Field (DoF) Bokeh + GPU HDR Bloom + Filmic Grading!
 */
(() => {
  'use strict';
  const S = Math.SQRT1_2, TAU = Math.PI * 2;

  function hash2(a, b) {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }
  function hexToRgb(hex, fallback = [0.7, 0.7, 0.7]) {
    if (typeof hex !== 'string' || !hex.startsWith('#')) return fallback;
    const s = hex.length === 4
      ? [hex[1]+hex[1], hex[2]+hex[2], hex[3]+hex[3]]
      : [hex.slice(1, 3), hex.slice(3, 5), hex.slice(5, 7)];
    const r = parseInt(s[0], 16) / 255, g = parseInt(s[1], 16) / 255, b = parseInt(s[2], 16) / 255;
    return Number.isFinite(r) ? [r, g, b] : fallback;
  }

  // =========================================================================
  // 1. MINIMAL COLUMN-MAJOR 4x4 MATRIX MATH (ZERO DEPENDENCIES)
  // =========================================================================
  function mat4Perspective(fovY, aspect, near, far) {
    const f = 1 / Math.tan(fovY * 0.5), nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }
  function mat4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    let xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1
    ]);
  }
  function mat4Mul(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      out[c * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  // =========================================================================
  // 2. TRUE 3D PERSPECTIVE CAMERA IN (U, V, Z) OCTOPATH DIORAMA SPACE
  //    U = (x - y) * SQRT1_2  (Screen Right)
  //    V = (x + y) * SQRT1_2  (Toward Camera / Down)
  //    Z = z                  (Vertical Up)
  // =========================================================================
  const FOV_Y = 38 * Math.PI / 180;
  const PITCH = 36 * Math.PI / 180; // True Octopath diorama angle — tall 3D building facades + converging horizon!
  const REF_PX_PER_U = 1.15;        // Matches comfortable 1.0x combat scale at focal center plane!

  const cam = {
    x: 0, y: 0, u: 0, v: 0, width: 1440, height: 900,
    shakeX: 0, shakeY: 0,
    dist: 1120, focalPx: 1290,
    eye: [0, 900, 680],
    target: [0, 0, 22],
    vp: new Float32Array(16),
    cosP: Math.cos(PITCH), sinP: Math.sin(PITCH),
    active: false
  };

  function updateCamera(camX, camY, width, height, shakeX = 0, shakeY = 0) {
    const w = Math.max(1, width), h = Math.max(1, height);
    cam.x = camX; cam.y = camY;
    cam.u = (camX - camY) * S;
    cam.v = (camX + camY) * S;
    cam.width = w; cam.height = h;
    cam.shakeX = shakeX; cam.shakeY = shakeY;
    // Calibrate focal distance so center-plane scale matches existing combat sightlines cleanly across resolutions!
    const effH = Math.max(640, Math.min(1080, h));
    cam.focalPx = (effH * 0.5) / Math.tan(FOV_Y * 0.5);
    cam.dist = cam.focalPx / REF_PX_PER_U;
    const tZ = 22;
    cam.target = [cam.u - shakeX * 0.65, cam.v - shakeY * 0.85, tZ];
    cam.eye = [
      cam.target[0],
      cam.target[1] + cam.dist * cam.cosP,
      tZ + cam.dist * cam.sinP
    ];
    // Build explicit camera view matrix in (U=Right, V=TowardCamera/Down, Z=Up):
    // Right = (+1, 0, 0), Up = (0, -sinP, +cosP), Back = (0, +cosP, +sinP)
    // Guarantees +U -> Screen Right, -V (North/Ocean) -> Screen Up, +Z -> Screen Up, matching unprojectScreen 1:1!
    const ex = cam.eye[0], ey = cam.eye[1], ez = cam.eye[2];
    const cp = cam.cosP, sp = cam.sinP;
    const view = new Float32Array([
      1,   0,   0,  0,
      0, -sp,  cp,  0,
      0,  cp,  sp,  0,
      -ex, ey * sp - ez * cp, -(ey * cp + ez * sp), 1
    ]);
    const proj = mat4Perspective(FOV_Y, w / h, 40, 6200);
    cam.vp = mat4Mul(proj, view);
  }

  function projectUVZ(u, v, z = 0) {
    const m = cam.vp;
    const cx = m[0] * u + m[4] * v + m[8]  * z + m[12];
    const cy = m[1] * u + m[5] * v + m[9]  * z + m[13];
    const cz = m[2] * u + m[6] * v + m[10] * z + m[14];
    const cw = m[3] * u + m[7] * v + m[11] * z + m[15];
    if (cw <= 1) return { x: cam.width * 0.5, y: cam.height * 2, scale: 0.01, ndcZ: 2, behind: true };
    const invW = 1 / cw;
    return {
      x: (cx * invW * 0.5 + 0.5) * cam.width,
      y: (0.5 - cy * invW * 0.5) * cam.height,
      scale: cam.dist * invW,
      ndcZ: cz * invW,
      behind: false
    };
  }

  function projectWorld(wx, wy, wz = 0) {
    return projectUVZ((wx - wy) * S, (wx + wy) * S, wz);
  }

  // Exact 3D Ray -> Horizontal Plane Z = planeZ intersection for 100% accurate mouse aiming!
  function unprojectScreen(sx, sy, planeZ = 0) {
    const ndcX = (sx / Math.max(1, cam.width)) * 2 - 1;
    const ndcY = 1 - (sy / Math.max(1, cam.height)) * 2;
    const tanHalfY = Math.tan(FOV_Y * 0.5);
    const aspect = cam.width / Math.max(1, cam.height);
    // Camera basis in (U, V, Z)
    // Forward = (0, -cosP, -sinP), Right = (1, 0, 0), Up = (0, -sinP, cosP)
    const rx = ndcX * tanHalfY * aspect;
    const ry = ndcY * tanHalfY;
    const dirU = rx;
    const dirV = -cam.cosP - ry * cam.sinP;
    const dirZ = -cam.sinP + ry * cam.cosP;
    const denom = Math.abs(dirZ) < 1e-5 ? -1e-5 : dirZ;
    let t = (planeZ - cam.eye[2]) / denom;
    if (t < 10) t = cam.dist * 2.2;
    t = Math.min(t, 4200);
    const u = cam.eye[0] + dirU * t;
    const v = cam.eye[1] + dirV * t;
    return { x: (v + u) * S, y: (v - u) * S, u, v };
  }

  function visibleWorld(wx, wy, pad = 160, wz = 0) {
    const p = projectWorld(wx, wy, wz);
    if (p.behind) return false;
    return p.x >= -pad && p.x <= cam.width + pad && p.y >= -pad * 1.4 && p.y <= cam.height + pad * 1.2;
  }

  function isScreenVisible(wx, wy, padPx = 100, wz = 0) {
    if (!cam.width || !cam.height) return false;
    const p = projectWorld(wx, wy, wz);
    if (p.behind) return false;
    return p.x >= -padPx && p.x <= cam.width + padPx && p.y >= -padPx && p.y <= cam.height + padPx;
  }

  // =========================================================================
  // 3. WEBGL SHADERS (3D WORLD PBR-PIXEL, 3D REFLECTIVE WATER, BILLBOARDS, BLOOM, TILT-SHIFT DoF)
  // =========================================================================
  const WORLD_VS = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec2 aUv;
    attribute vec3 aCol;
    attribute float aEmis;
    uniform mat4 uVP;
    varying vec3 vPos;
    varying vec3 vNorm;
    varying vec2 vUv;
    varying vec3 vCol;
    varying float vEmis;
    varying float vDepth;
    void main() {
      vec4 clip = uVP * vec4(aPos, 1.0);
      gl_Position = clip;
      vPos = aPos;
      vNorm = aNorm;
      vUv = aUv;
      vCol = aCol;
      vEmis = aEmis;
      vDepth = clip.w;
    }
  `;

  // Real-Time 3D Lighting + Texel Bump Normal Perturbation + Ambient Occlusion + Horizon Atmospheric Fog!
  const WORLD_FS = `
    precision mediump float;
    uniform sampler2D uTex;
    uniform vec2 uTexSize;
    uniform vec3 uCamPos;
    uniform vec3 uFogCol;
    uniform float uIsCoast;
    uniform float uDawn; // 0.0 = Midnight Stealth -> 0.38 = Pre-Dawn -> 0.72 = Crimson Sunrise -> 1.0 = Blazing Morning
    uniform float uAlpha;
    uniform vec3 uHeadPos;
    uniform vec2 uHeadDir;
    uniform float uHeadOn;
    uniform int uLightCount;
    uniform vec4 uLightPos[16]; // xyz = UVZ pos, w = radius
    uniform vec3 uLightCol[16];
    varying vec3 vPos;
    varying vec3 vNorm;
    varying vec2 vUv;
    varying vec3 vCol;
    varying float vEmis;
    varying float vDepth;

    float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

    void main() {
      vec4 samp = texture2D(uTex, vUv);
      if (samp.a < 0.1) discard;
      vec3 albedo = samp.rgb * vCol;

      // 1) Crisp Pixel-Art Texel Normal Perturbation (gives bricks, cobbles & roof shingles real 3D bevel glint!)
      vec2 du = vec2(1.0 / max(1.0, uTexSize.x), 0.0);
      vec2 dv = vec2(0.0, 1.0 / max(1.0, uTexSize.y));
      float lC = luma(samp.rgb);
      float lR = luma(texture2D(uTex, vUv + du).rgb);
      float lD = luma(texture2D(uTex, vUv + dv).rgb);
      vec3 N = normalize(vNorm);
      vec3 bump = vec3((lC - lR) * 0.85, (lC - lD) * 0.85, 0.0);
      N = normalize(N + bump * 0.45);

      // 2) DYNAMIC MIDNIGHT -> PRE-DAWN -> CRIMSON SUNRISE -> BLAZING MORNING LIGHTING!
      float tPre = smoothstep(0.08, 0.42, uDawn);
      float tSun = smoothstep(0.36, 0.76, uDawn);
      float tDay = smoothstep(0.72, 1.00, uDawn);

      // Hemisphere ambient: deep midnight indigo -> violet pre-dawn -> crimson-amber sunrise -> rich golden-crimson morning!
      vec3 skyNight = uIsCoast > 0.5 ? vec3(0.17, 0.23, 0.36) : vec3(0.14, 0.19, 0.31);
      vec3 skyPre   = vec3(0.30, 0.23, 0.40);
      vec3 skyRise  = vec3(0.50, 0.27, 0.24);
      vec3 skyDay   = vec3(0.60, 0.45, 0.36);
      vec3 skyAmb   = mix(mix(mix(skyNight, skyPre, tPre), skyRise, tSun), skyDay, tDay);

      vec3 gndNight = vec3(0.08, 0.08, 0.12);
      vec3 gndRise  = vec3(0.22, 0.13, 0.12);
      vec3 gndDay   = vec3(0.29, 0.21, 0.16);
      vec3 gndAmb   = mix(mix(gndNight, gndRise, tSun), gndDay, tDay);
      vec3 light    = mix(gndAmb, skyAmb, N.z * 0.5 + 0.5);

      // Low-angle rising sun sweeps across from eastern sunrise horizon as dawn breaks!
      vec3 moonDir  = normalize(vec3(-0.42, 0.34, 0.84));
      vec3 riseDir  = normalize(vec3(0.76, -0.36, 0.46 + tDay * 0.24));
      vec3 sunDir   = normalize(mix(moonDir, riseDir, smoothstep(0.22, 0.68, uDawn)));
      float ndl     = max(dot(N, sunDir), 0.0);

      vec3 colNight = vec3(0.28, 0.33, 0.46);
      vec3 colPre   = vec3(0.48, 0.32, 0.42);
      vec3 colRise  = vec3(0.98, 0.42, 0.20); // Rich deep crimson-amber sunrise!
      vec3 colDay   = vec3(0.98, 0.64, 0.36); // Rich Octopath Sunlands morning glow (no neon yellow washout!)
      vec3 sunCol   = mix(mix(mix(colNight, colPre, tPre), colRise, tSun), colDay, tDay);
      light += sunCol * ndl;

      // Ground-contact Ambient Occlusion along building bases (Unreal-style diorama crevice darkening!)
      float wallMask = 1.0 - abs(vNorm.z);
      float baseAO = mix(1.0, smoothstep(0.0, 22.0, vPos.z) * 0.42 + 0.58, wallMask);
      light *= baseAO;

      // 3) Real-Time 3D Dynamic Point Lights (brightest at Midnight, gracefully soften as Morning sun rises!)
      float lampScale = mix(1.22, 0.48, tSun);
      vec3 V = normalize(uCamPos - vPos);
      for (int i = 0; i < 16; i++) {
        if (i >= uLightCount) break;
        vec3 lp = uLightPos[i].xyz;
        float rad = uLightPos[i].w;
        vec3 toL = lp - vPos;
        float dist = length(toL);
        if (dist < rad) {
          vec3 L = toL / max(1.0, dist);
          float atten = 1.0 - dist / rad;
          atten = atten * atten;
          float diff = max(dot(N, L), 0.18);
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 18.0) * 0.28;
          light += uLightCol[i] * (diff * 1.18 + spec) * atten * lampScale;
        }
      }

      // 4) Real-Time 3D Vehicle Spotlight Headlights (strongest in Midnight stealth, softens in bright dawn!)
      if (uHeadOn > 0.5) {
        float headScale = mix(1.32, 0.42, tSun);
        vec3 toF = vPos - uHeadPos;
        float hDist = length(toF.xy);
        if (hDist > 8.0 && hDist < 700.0) {
          vec2 dir2 = toF.xy / hDist;
          float cone = dot(dir2, uHeadDir);
          if (cone > 0.62) {
            float spot = smoothstep(0.62, 0.94, cone);
            float att = (1.0 - hDist / 700.0);
            att = att * att;
            vec3 Lh = normalize(uHeadPos + vec3(0.0, 0.0, 24.0) - vPos);
            float hDiff = max(dot(N, Lh), 0.35);
            light += vec3(1.18, 1.04, 0.78) * spot * att * hDiff * headScale;
          }
        }
      }

      float emisScale = mix(1.42, 0.62, tDay);
      vec3 lit = albedo * light + albedo * (vEmis * emisScale);

      // 5) Dreamy Atmospheric Distance Fog toward far top horizon (shifts from Midnight Indigo -> Crimson Sunrise Haze!)
      float fogT = smoothstep(1180.0, 2650.0, vDepth);
      lit = mix(lit, uFogCol, fogT * 0.78);

      gl_FragColor = vec4(lit, uAlpha);
    }
  `;

  // Real-Time 3D Reflective Liquid Ocean & Realistic Breaking Surf Water Shader (Gerstner 3D swells + Organic FBM Lacy Foam!)
  const WATER_VS = `
    attribute vec3 aPos;
    attribute vec2 aShore; // x = shoreDist (+ into ocean), y = foamMask (>0.8 = ocean, 0.75 = fountain)
    uniform mat4 uVP;
    uniform mediump float uTime;
    varying vec3 vPos;
    varying vec2 vShore;
    varying float vDepth;
    void main() {
      vec3 pos = aPos;
      if (aShore.y > 0.8) {
        float openSea = smoothstep(20.0, 240.0, aShore.x);
        float swell1 = sin(pos.x * 0.0068 + pos.y * 0.0185 - uTime * 2.15) * 3.1;
        float swell2 = cos(pos.x * 0.0135 - pos.y * 0.0125 + uTime * 1.55) * 1.65;
        float swell3 = sin((pos.x * 0.6 + pos.y * 0.8) * 0.028 - uTime * 2.95) * 0.85;
        pos.z += (swell1 + swell2 + swell3) * openSea;
      }
      vec4 clip = uVP * vec4(pos, 1.0);
      gl_Position = clip;
      vPos = pos;
      vShore = aShore;
      vDepth = clip.w;
    }
  `;
  const WATER_FS = `
    precision mediump float;
    uniform float uTime;
    uniform float uDawn;
    uniform vec3 uCamPos;
    uniform vec3 uFogCol;
    uniform int uLightCount;
    uniform vec4 uLightPos[16];
    uniform vec3 uLightCol[16];
    varying vec3 vPos;
    varying vec2 vShore;
    varying float vDepth;

    float h21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = h21(i);
      float b = h21(i + vec2(1.0, 0.0));
      float c = h21(i + vec2(0.0, 1.0));
      float d = h21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.58 * vnoise(p);
      mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
      v += 0.42 * vnoise(rot * p * 2.15 + vec2(13.7, 7.3));
      return v;
    }

    // Distance outside an axis-aligned coastal structure (harbor pier / breakwater spur) for natural crashing surf!
    float boxDist(vec2 p, vec2 bMin, vec2 bMax) {
      vec2 d = max(max(bMin - p, p - bMax), vec2(0.0));
      return length(d);
    }

    float oceanWaveH(vec2 p, float t) {
      // Layered directional ocean swells + wind chop (organic, zero grid dots!)
      vec2 p1 = p * 0.0115 + vec2(t * 0.24, t * 0.62);
      vec2 p2 = vec2(p.x * 0.022 - t * 0.35, p.y * 0.029 + t * 0.88);
      float w = (vnoise(p1) - 0.5) * 1.15;
      w += (vnoise(p2) - 0.5) * 0.62;
      w += sin(p.y * 0.021 - t * 2.35 + sin(p.x * 0.0055 + t * 0.45) * 1.9 + vnoise(p * 0.007) * 3.1) * 0.48;
      w += sin((p.x * 0.72 + p.y * 0.68) * 0.036 - t * 2.85) * 0.22;
      return w;
    }

    void main() {
      vec2 p = vPos.xy;
      bool isOcean = vShore.y > 0.8;

      // 1) Organic animated surging & receding beach swash shoreline!
      float swashNoise = (vnoise(vec2(p.x * 0.0045, uTime * 0.22)) - 0.5) * 28.0;
      float swash = sin(uTime * 1.48 + p.x * 0.0038 + sin(p.x * 0.009) * 1.25) * 22.0 + 30.0 + swashNoise;
      float dShore = isOcean ? (vShore.x - swash) : vShore.x;
      if (isOcean && dShore < 0.0) discard;

      // 2) Multi-octave liquid wave surface normals + traveling shoreward swell slopes!
      float w0 = oceanWaveH(p, uTime);
      float wX = oceanWaveH(p + vec2(9.0, 0.0), uTime);
      float wY = oceanWaveH(p + vec2(0.0, 9.0), uTime);

      float swellWarp = (vnoise(p * 0.0042 + vec2(0.0, uTime * 0.18)) - 0.5) * 3.6;
      float swellPhase = dShore * 0.0195 - uTime * 2.20 + sin(p.x * 0.0042) * 2.1 + swellWarp;
      float swell = sin(swellPhase);
      float swellSlope = cos(swellPhase) * (isOcean ? 0.42 : 0.05);

      vec3 N = normalize(vec3((w0 - wX) * 0.82, (w0 - wY) * 0.82 + swellSlope, 1.0));
      vec3 V = normalize(uCamPos - vPos);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.85);

      float tPre = smoothstep(0.10, 0.42, uDawn);
      float tSun = smoothstep(0.36, 0.78, uDawn);
      float tDay = smoothstep(0.74, 1.00, uDawn);

      // 3) Deep Abyssal Navy Troughs -> Luminous Teal Wave Crests -> Translucent Shallow Coastal Turquoise!
      float shallow = smoothstep(540.0, 12.0, dShore);
      vec3 deepTrough = mix(vec3(0.02, 0.09, 0.21), vec3(0.07, 0.16, 0.30), tSun);
      vec3 deepCrest  = mix(vec3(0.07, 0.27, 0.43), vec3(0.16, 0.39, 0.50), tSun);
      vec3 deepCol    = mix(deepTrough, deepCrest, smoothstep(-0.70, 0.88, swell * 0.7 + w0 * 0.45));
      vec3 shalCol    = mix(vec3(0.13, 0.54, 0.64), vec3(0.26, 0.62, 0.65), tSun);
      vec3 baseWater  = mix(deepCol, shalCol, shallow);

      // 4) Delicate Underwater Caustic Light Web in shallow beach water!
      float cn1 = vnoise(p * 0.026 + vec2(uTime * 0.35, -uTime * 0.28));
      float cn2 = vnoise(p * 0.034 - vec2(uTime * 0.25, uTime * 0.38));
      float caustic = pow(clamp(1.0 - abs(cn1 - cn2) * 3.8, 0.0, 1.0), 3.0);
      vec3 causticCol = mix(vec3(0.34, 0.84, 0.94), vec3(0.95, 0.82, 0.58), tSun * 0.65);
      baseWater += causticCol * caustic * (shallow * 0.38 + 0.06);

      vec3 skyRefl = mix(
        mix(vec3(0.12, 0.27, 0.48), vec3(0.46, 0.27, 0.45), tPre),
        mix(vec3(0.90, 0.39, 0.22), vec3(0.95, 0.65, 0.38), tDay),
        tSun
      );
      vec3 col = mix(baseWater, skyRefl, clamp(fresnel * 0.58 + 0.08, 0.0, 0.72));

      // 5) Crisp Dancing Liquid Sun/Moon Glint Facets!
      vec3 lightDir = normalize(mix(vec3(-0.28, 0.56, 0.78), vec3(0.58, -0.58, 0.38), tSun));
      vec3 H = normalize(lightDir + V);
      float sparkle = pow(max(dot(N, H), 0.0), mix(44.0, 56.0, tSun));
      vec3 sparkCol = mix(vec3(0.86, 0.95, 1.0), vec3(1.25, 0.68, 0.32), tSun);
      col += sparkCol * sparkle * mix(0.85, 1.15, tSun);

      // Dynamic warm reflections from coastal Korean neon signs, lighthouses, pochas & hotels!
      float lampScale = mix(1.05, 0.42, tSun);
      for (int i = 0; i < 16; i++) {
        if (i >= uLightCount) break;
        vec3 lp = uLightPos[i].xyz;
        float rad = uLightPos[i].w * 1.75;
        vec3 toL = lp - vPos;
        float d = length(toL);
        if (d < rad) {
          vec3 L = toL / max(1.0, d);
          vec3 Hl = normalize(L + V);
          float att = 1.0 - d / rad;
          float refl = pow(max(dot(N, Hl), 0.0), 28.0) * att * att;
          col += uLightCol[i] * refl * lampScale;
        }
      }

      // 6) ORGANIC LACY SEAFOAM: Rolling Shoreline Breakers + Veined Foam Nets + Harbor Pier / Breakwater Surf Crash!
      float laceA = fbm(p * 0.022 + vec2(w0 * 0.75 + uTime * 0.16, uTime * 0.28));
      float laceB = fbm(p * 0.048 - vec2(uTime * 0.22, w0 * 0.65 - uTime * 0.18));
      float foamWeb = smoothstep(0.46, 0.76, laceA * 0.65 + laceB * 0.45);
      float foam = 0.0;
      if (isOcean) {
        // Feathered lacy white swash lip surging smoothly over golden sand
        float lip = smoothstep(0.0, 11.0, dShore) * smoothstep(46.0, 10.0, dShore) * (0.58 + 0.46 * foamWeb);
        // 3 organic irregular breaking white surf lines rolling shoreward!
        float bWarp = (laceA - 0.5) * 0.34 + sin(p.x * 0.0042) * 0.28;
        float bCycle = fract(dShore * 0.0058 - uTime * 0.23 + bWarp);
        float breaker = smoothstep(0.77, 0.91, bCycle) * smoothstep(1.0, 0.92, bCycle);
        float surfZone = smoothstep(560.0, 35.0, dShore);
        float trailLace = smoothstep(0.42, 0.80, bCycle) * smoothstep(0.48, 0.78, laceB) * 0.48;

        // Crashing white surf foam wrapping organically around the Harbor Pier & Mid-Bay Breakwater Tetrapods!
        float dPier = boxDist(p, vec2(-9480.0, -12480.0), vec2(-4720.0, -8600.0));
        float dSpur = boxDist(p, vec2(-14960.0, -10950.0), vec2(-14640.0, -9600.0));
        float dStruct = min(dPier, dSpur);
        float structWave = 0.5 + 0.5 * sin(dStruct * 0.055 - uTime * 2.6 + laceA * 3.5);
        float structFoam = smoothstep(165.0, 18.0, dStruct) * (0.45 + 0.55 * structWave * foamWeb);

        // Subtle wind-swept filamentous open-ocean crest spray (elongated ridges, ZERO polka-dot ovals!)
        float ridgeMask = smoothstep(0.66, 0.96, swell * 0.75 + w0 * 0.35);
        float windSpray = ridgeMask * smoothstep(0.58, 0.82, laceA) * smoothstep(0.52, 0.78, laceB) * smoothstep(260.0, 760.0, dShore) * 0.46;

        foam = clamp(lip * 0.95 + (breaker * (0.72 + 0.38 * foamWeb) + trailLace) * surfZone + structFoam * 0.85 + windSpray, 0.0, 1.0);
      } else {
        foam = smoothstep(0.55, 0.88, laceB) * 0.22;
      }
      vec3 foamCol = mix(vec3(0.86, 0.95, 1.0), vec3(1.0, 0.86, 0.74), tSun);
      col = mix(col, foamCol, foam);

      // Soft highlight rolloff + crisp distant waves
      col = col / (1.0 + col * 0.18);
      float fogT = smoothstep(1300.0, 2850.0, vDepth);
      col = mix(col, uFogCol, fogT * 0.54);
      float alpha = isOcean ? clamp(smoothstep(0.0, 54.0, dShore) * 0.86 + foam * 0.68, 0.0, 0.97) : 0.94;
      gl_FragColor = vec4(col, alpha);
    }
  `;

  // Upright 3D Pixel Billboard & Ground Decal Shader (depth-tested crisp pixel sprites in 3D space!)
  const QUAD_VS = `
    attribute vec3 aPos;
    attribute vec2 aUv;
    attribute float aEmis;
    uniform mat4 uVP;
    varying vec2 vUv;
    varying vec3 vPos;
    varying float vEmis;
    varying float vDepth;
    void main() {
      vec4 clip = uVP * vec4(aPos, 1.0);
      gl_Position = clip;
      vUv = aUv;
      vPos = aPos;
      vEmis = aEmis;
      vDepth = clip.w;
    }
  `;
  const QUAD_FS = `
    precision mediump float;
    uniform sampler2D uTex;
    uniform float uAlphaCut;
    uniform float uLit;
    uniform float uDawn;
    uniform vec3 uFogCol;
    uniform int uLightCount;
    uniform vec4 uLightPos[16];
    uniform vec3 uLightCol[16];
    varying vec2 vUv;
    varying vec3 vPos;
    varying float vEmis;
    varying float vDepth;
    void main() {
      vec4 c = texture2D(uTex, vUv);
      if (c.a < uAlphaCut) discard;
      vec3 col = c.rgb;
      if (uLit > 0.5) {
        float tPre = smoothstep(0.10, 0.42, uDawn);
        float tSun = smoothstep(0.36, 0.78, uDawn);
        float tDay = smoothstep(0.74, 1.00, uDawn);
        vec3 baseAmb = mix(
          mix(vec3(0.56, 0.62, 0.76), vec3(0.76, 0.66, 0.78), tPre),
          mix(vec3(1.12, 0.78, 0.58), vec3(1.18, 0.98, 0.80), tDay),
          tSun
        );
        vec3 light = baseAmb;
        float lampScale = mix(1.05, 0.45, tSun);
        for (int i = 0; i < 16; i++) {
          if (i >= uLightCount) break;
          vec3 lp = uLightPos[i].xyz;
          float rad = uLightPos[i].w;
          float d = length(lp - vPos);
          if (d < rad) {
            float a = 1.0 - d / rad;
            light += uLightCol[i] * (a * a * lampScale);
          }
        }
        float bright = max(col.r, max(col.g, col.b));
        float glow = smoothstep(0.72, 0.96, bright) * vEmis * mix(1.5, 0.55, tDay);
        col = col * light + col * glow;
        float fogT = smoothstep(1180.0, 2650.0, vDepth);
        col = mix(col, uFogCol, fogT * 0.72);
      }
      gl_FragColor = vec4(col, c.a);
    }
  `;

  // Full-Screen Quad VS (for Sky Backdrop, HDR Bloom & Separated Tilt-Shift DoF Post-Processing)
  const FULL_VS = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  // Dynamic Midnight -> Violet Dawn -> Crimson Sunrise -> Blazing Morning Sky Backdrop
  const SKY_FS = `
    precision mediump float;
    uniform float uIsCoast;
    uniform float uDawn;
    varying vec2 vUv;
    void main() {
      float tPre = smoothstep(0.08, 0.42, uDawn);
      float tSun = smoothstep(0.36, 0.76, uDawn);
      float tDay = smoothstep(0.74, 1.00, uDawn);
      vec3 topCol = mix(
        mix(uIsCoast > 0.5 ? vec3(0.04, 0.08, 0.17) : vec3(0.04, 0.06, 0.12), vec3(0.11, 0.11, 0.26), tPre),
        mix(vec3(0.24, 0.15, 0.28), vec3(0.30, 0.36, 0.52), tDay),
        tSun
      );
      vec3 horCol = mix(
        mix(uIsCoast > 0.5 ? vec3(0.12, 0.20, 0.32) : vec3(0.11, 0.13, 0.22), vec3(0.42, 0.23, 0.36), tPre),
        mix(vec3(0.95, 0.42, 0.22), vec3(1.05, 0.72, 0.38), tDay),
        tSun
      );
      vec3 col = mix(horCol, topCol, smoothstep(0.30, 1.0, vUv.y));
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const SPRITE_FS = `
    precision mediump float;
    uniform sampler2D uTex;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y));
      if (c.a < 0.01) discard;
      gl_FragColor = c;
    }
  `;

  // GPU HDR Bloom Bright-Pass Extraction (extracts BOTH glowing 3D windows/lamps, foreground buildings & bright sprite flames!)
  const BLOOM_EXTRACT_FS = `
    precision mediump float;
    uniform sampler2D uTex;
    uniform sampler2D uBldgFg;
    uniform sampler2D uSprite;
    varying vec2 vUv;
    void main() {
      vec3 bg = texture2D(uTex, vUv).rgb;
      vec4 bf = texture2D(uBldgFg, vUv);
      vec3 c = mix(bg, bf.rgb, bf.a);
      vec4 sp = texture2D(uSprite, vec2(vUv.x, 1.0 - vUv.y));
      // Only bloom strongly emissive warm/luminous sprite pixels (fire, explosions, muzzle flashes, glowing eyes)
      float spWarm = max(0.0, sp.r * 0.8 + sp.g * 0.45 - sp.b * 0.5);
      float spLum = max(sp.r, max(sp.g, sp.b));
      float spEmis = smoothstep(0.86, 1.08, spLum + spWarm * 0.25) * sp.a;
      vec3 src = c + sp.rgb * spEmis * 0.72;

      float mx = max(src.r, max(src.g, src.b));
      float warm = max(0.0, src.r * 0.55 + src.g * 0.30 - src.b * 0.45);
      float bright = smoothstep(0.88, 1.24, mx + warm * 0.18);
      gl_FragColor = vec4(src * bright, 1.0);
    }
  `;

  // Separable 9-Tap Gaussian Blur for Creamy Octopath Bloom
  const BLUR_FS = `
    precision mediump float;
    uniform sampler2D uTex;
    uniform vec2 uDir;
    varying vec2 vUv;
    void main() {
      vec3 sum = texture2D(uTex, vUv).rgb * 0.227027;
      sum += texture2D(uTex, vUv + uDir * 1.384615).rgb * 0.316216;
      sum += texture2D(uTex, vUv - uDir * 1.384615).rgb * 0.316216;
      sum += texture2D(uTex, vUv + uDir * 3.230769).rgb * 0.070270;
      sum += texture2D(uTex, vUv - uDir * 3.230769).rgb * 0.070270;
      gl_FragColor = vec4(sum, 1.0);
    }
  `;

  // FINAL OCTOPATH HD-2D POST-PROCESS:
  // 1) Background-Only Optical Tilt-Shift DoF (keeps distant snipers, tanks, zombies & bullets 100% RAZOR-SHARP!)
  // 2) Real-Time 3D Lighting & Sunrise Rim-Light Integration on Armored Vehicle & Zombies (streetlamp bounce + sunrise glow!)
  // 3) Volumetric Diagonal Sunrise God-Rays (빛줄기) slanting from eastern sunrise horizon as morning approaches!
  // 4) GPU HDR Bloom + Time-of-Day Filmic Color Grading + Gentle Diorama Vignette!
  const FINAL_FS = `
    precision mediump float;
    uniform sampler2D uScene;
    uniform sampler2D uBloom;
    uniform sampler2D uSprite;
    uniform sampler2D uSpriteBehind;
    uniform sampler2D uEnemyBehind;
    uniform sampler2D uBldgFg;
    uniform vec2 uTexel;
    uniform float uTime;
    uniform float uIsCoast;
    uniform float uDawn;
    uniform int uSprLightCount;
    uniform vec4 uSprLightUV[8];  // xy = screen UV (0..1), z = radiusUV, w = strength
    uniform vec3 uSprLightCol[8];
    varying vec2 vUv;

    vec3 lightSpritePixel(vec3 rgb, float tPre, float tSun, float tDay, vec3 spLight) {
      float spMax = max(rgb.r, max(rgb.g, rgb.b));
      float spMin = min(rgb.r, min(rgb.g, rgb.b));
      float spSat = spMax > 0.01 ? (spMax - spMin) / spMax : 0.0;
      float emissiveKeep = smoothstep(0.68, 0.96, spMax) * smoothstep(0.32, 0.70, spSat);
      vec3 litSp = rgb * mix(spLight, vec3(1.06), emissiveKeep);
      litSp += vec3(0.14, 0.06, 0.01) * tSun * (1.0 - emissiveKeep * 0.5) * spMax;
      return litSp;
    }

    void main() {
      // 1) BACKGROUND-ONLY OPTICAL TILT-SHIFT DEPTH OF FIELD (DoF)!
      float farBlur  = smoothstep(0.69, 0.99, vUv.y);
      float nearBlur = smoothstep(0.22, 0.0,  vUv.y) * 0.72;
      float coc = max(farBlur, nearBlur);

      vec3 bg = texture2D(uScene, vUv).rgb;
      if (coc > 0.015) {
        float rad = coc * 4.2;
        vec2 r = uTexel * rad;
        vec3 acc = bg * 1.2;
        acc += texture2D(uScene, vUv + vec2( r.x,  0.0)).rgb;
        acc += texture2D(uScene, vUv + vec2(-r.x,  0.0)).rgb;
        acc += texture2D(uScene, vUv + vec2( 0.0,  r.y)).rgb;
        acc += texture2D(uScene, vUv + vec2( 0.0, -r.y)).rgb;
        acc += texture2D(uScene, vUv + vec2( r.x * 0.71,  r.y * 0.71)).rgb;
        acc += texture2D(uScene, vUv + vec2(-r.x * 0.71,  r.y * 0.71)).rgb;
        acc += texture2D(uScene, vUv + vec2( r.x * 0.71, -r.y * 0.71)).rgb;
        acc += texture2D(uScene, vUv + vec2(-r.x * 0.71, -r.y * 0.71)).rgb;
        bg = acc / 9.2;
      }

      // Compute shared real-time sprite lighting once
      vec2 spUv = vec2(vUv.x, 1.0 - vUv.y);
      vec4 spBeh = texture2D(uSpriteBehind, spUv);
      vec4 enBeh = texture2D(uEnemyBehind, spUv);
      vec4 bldg  = texture2D(uBldgFg, vUv);
      vec4 sp    = texture2D(uSprite, spUv);

      float tPre = smoothstep(0.10, 0.42, uDawn);
      float tSun = smoothstep(0.36, 0.78, uDawn);
      float tDay = smoothstep(0.74, 1.00, uDawn);
      vec3 spLight = mix(
        mix(vec3(0.74, 0.80, 0.94), vec3(0.88, 0.80, 0.92), tPre),
        mix(vec3(1.10, 0.86, 0.70), vec3(1.12, 0.98, 0.86), tDay),
        tSun
      );
      if (spBeh.a > 0.01 || enBeh.a > 0.01 || sp.a > 0.01) {
        float lampScale = mix(0.68, 0.24, tSun);
        for (int i = 0; i < 8; i++) {
          if (i >= uSprLightCount) break;
          vec2 dL = (vUv - uSprLightUV[i].xy) * vec2(1.6, 1.0);
          float dist = length(dL);
          float rad = uSprLightUV[i].z;
          if (dist < rad) {
            float a = 1.0 - dist / rad;
            spLight += uSprLightCol[i] * (a * a * uSprLightUV[i].w * lampScale);
          }
        }
      }

      // 2A) LAYER 1: Actors BEHIND foreground 3D buildings (Player car/trailers + Enemies behind buildings!)
      vec3 col = bg;
      if (enBeh.a > 0.01) {
        col = mix(col, lightSpritePixel(enBeh.rgb, tPre, tSun, tDay, spLight), enBeh.a);
      }
      if (spBeh.a > 0.01) {
        col = mix(col, lightSpritePixel(spBeh.rgb, tPre, tSun, tDay, spLight), spBeh.a);
      }

      // 2B) LAYER 2: 3D FOREGROUND BUILDINGS ON TOP OF LAYER 1!
      //     - Translucent (alpha ~0.40) when Player's car is behind it -> car clearly visible through building!
      //     - Solid Opaque (alpha = 1.0) when ONLY enemies are behind it -> enemies hidden behind roof!
      if (bldg.a > 0.01) {
        col = mix(col, bldg.rgb, bldg.a);
      }

      // 2C) LAYER 3: ENEMY-ONLY X-RAY SILHOUETTE OUTLINE THROUGH BUILDINGS!
      //     Extracts pixel-crisp hollow outer contour strictly from uEnemyBehind wherever a foreground building covers it!
      if (bldg.a > 0.05) {
        vec2 eStep = uTexel * 2.2;
        float ea = enBeh.a;
        float nA = texture2D(uEnemyBehind, spUv + vec2(0.0, eStep.y)).a;
        float sA = texture2D(uEnemyBehind, spUv - vec2(0.0, eStep.y)).a;
        float eA = texture2D(uEnemyBehind, spUv + vec2(eStep.x, 0.0)).a;
        float wA = texture2D(uEnemyBehind, spUv - vec2(eStep.x, 0.0)).a;
        float minNb = min(min(nA, sA), min(eA, wA));
        float maxNb = max(max(nA, sA), max(eA, wA));
        float innerEdge = step(0.28, ea) * (1.0 - smoothstep(0.05, 0.45, minNb));
        float outerEdge = (1.0 - step(0.28, ea)) * smoothstep(0.35, 0.72, maxNb);
        float xRayEdge = clamp(innerEdge + outerEdge * 0.85, 0.0, 1.0);
        if (xRayEdge > 0.05) {
          vec3 xCol = mix(vec3(1.0, 0.36, 0.54), vec3(0.96, 0.92, 1.0), 0.28);
          col = mix(col, xCol, xRayEdge * 0.92);
        }
      }

      // 2D) LAYER 4: Front gameplay actors (NOT behind any building!), projectiles, flames & explosions ON TOP!
      if (sp.a > 0.01) {
        col = mix(col, lightSpritePixel(sp.rgb, tPre, tSun, tDay, spLight), sp.a);
      }

      // 3) VOLUMETRIC DIAGONAL SUNRISE GOD-RAYS (빛줄기) + CRIMSON HORIZON GLOW slanting from upper-right!
      float rayStrength = smoothstep(0.24, 0.72, uDawn) * (1.0 - smoothstep(0.92, 1.08, uDawn) * 0.18);
      if (rayStrength > 0.01) {
        // Diagonal shafts slanting down-left from top-right sunrise corner (vUv.x=1, vUv.y=1)
        float diag = vUv.x * 0.74 - vUv.y * 0.52;
        float shaft1 = pow(0.5 + 0.5 * sin(diag * 18.0 + uTime * 0.22), 2.8);
        float shaft2 = pow(0.5 + 0.5 * sin(diag * 31.0 - uTime * 0.16 + 1.4), 3.6);
        float rays = (shaft1 * 0.68 + shaft2 * 0.48);
        float cornerFade = smoothstep(0.08, 0.98, vUv.y * 0.76 + vUv.x * 0.48);
        vec3 rayCol = mix(vec3(1.0, 0.44, 0.22), vec3(1.04, 0.72, 0.36), smoothstep(0.68, 1.0, uDawn));
        col += rayCol * rays * cornerFade * rayStrength * 0.27;
        // Soft crimson-orange sunrise horizon atmospheric bloom along the upper far horizon!
        float horHaze = smoothstep(0.54, 1.0, vUv.y) * rayStrength;
        vec3 hazeCol = mix(vec3(0.96, 0.34, 0.18), vec3(1.0, 0.56, 0.24), smoothstep(0.72, 1.0, uDawn));
        col += hazeCol * horHaze * 0.16;
      }

      // 4) Add Silky GPU HDR Bloom (golden windows, streetlamps, sunrise glints, flames & explosions!)
      vec3 bloom = texture2D(uBloom, vUv).rgb;
      col += bloom * mix(0.60, 0.46, smoothstep(0.65, 1.0, uDawn));

      // 5) Dynamic Time-of-Day Octopath Filmic Color Grading!
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 graded = mix(vec3(l), col, 1.15);
      graded = pow(max(graded, vec3(0.0)), vec3(mix(1.12, 1.04, smoothstep(0.4, 0.9, uDawn))));

      // Shadows: Midnight Prussian Indigo -> Dawn Crimson-Plum -> Morning Warm Slate
      float tSunG = smoothstep(0.35, 0.78, uDawn);
      vec3 shTint = mix(vec3(-0.015, -0.004, 0.025), vec3(0.020, -0.008, 0.008), tSunG);
      vec3 hiTint = mix(vec3(0.036, 0.020, -0.018), vec3(0.068, 0.026, -0.022), tSunG);
      graded += smoothstep(0.42, 0.02, l) * shTint;
      graded += smoothstep(0.46, 0.96, l) * hiTint;

      // 6) Subtle Miniature-Diorama Lens Vignette
      vec2 d = (vUv - 0.5) * vec2(1.12, 1.28);
      float vig = 1.0 - dot(d, d) * mix(0.40, 0.28, tSunG);
      graded *= clamp(vig, 0.56, 1.0);

      gl_FragColor = vec4(clamp(graded, 0.0, 1.0), 1.0);
    }
  `;

  // =========================================================================
  // 4. WEBGL 3D HD-2D RENDERER INSTANCE
  // =========================================================================
  class HD2DEngine {
    constructor() {
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'fieldHd2dCanvas';
      this.canvas.setAttribute('aria-hidden', 'true');
      this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;display:none';
      this.attachedTarget = null;
      this.gl = null;
      this.ready = false;
      this.lastError = '';
      this.textures = Object.create(null);
      this.texSizes = Object.create(null);
      this.batches = Object.create(null);
      this.bldgFgOpaqueBatches = Object.create(null);
      this.bldgFgFadeBatches = Object.create(null);
      this._curBatchTarget = this.batches;
      this.bldgFadeMap = Object.create(null);
      this.fgBuildings = [];
      this.playerBldgAlpha = 1.0;
      this.waterVerts = [];
      this.billboards = [];
      this.lights = [];

      // Offscreen 2D canvases for 3D-projected ground decals & crisp layered pixel-art gameplay sprites
      this.decalCanvas = document.createElement('canvas');
      this.decalCanvas.width = 1024; this.decalCanvas.height = 1024;
      this.decalCtx = this.decalCanvas.getContext('2d');
      this.decalSpan = 1900; // Covers 1900x1900 world units centered on camera!
      this.decalDirty = false;

      this.spriteCanvas = document.createElement('canvas');
      this.spriteCanvas.width = 640; this.spriteCanvas.height = 360;
      this.spriteCtx = this.spriteCanvas.getContext('2d');

      this.spriteBehindCanvas = document.createElement('canvas');
      this.spriteBehindCanvas.width = 640; this.spriteBehindCanvas.height = 360;
      this.spriteBehindCtx = this.spriteBehindCanvas.getContext('2d');

      this.enemyBehindCanvas = document.createElement('canvas');
      this.enemyBehindCanvas.width = 640; this.enemyBehindCanvas.height = 360;
      this.enemyBehindCtx = this.enemyBehindCanvas.getContext('2d');

      this.fboW = 0; this.fboH = 0;
      this.initGL();
    }

    initGL() {
      try {
        const gl = this.canvas.getContext('webgl', {
          alpha: false, antialias: true, depth: true, stencil: false,
          preserveDrawingBuffer: false, powerPreference: 'high-performance'
        }) || this.canvas.getContext('webgl') || this.canvas.getContext('experimental-webgl');
        if (!gl) { this.lastError = 'no-webgl-ctx'; return; }
        this.gl = gl;

        const makeProg = (name, vsSrc, fsSrc) => {
          const comp = (t, s) => {
            const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
              const log = gl.getShaderInfoLog(sh) || 'unknown';
              this.lastError = name + ':compile:' + log;
              console.warn('HD2D shader error:', name, log);
              gl.deleteShader(sh); return null;
            }
            return sh;
          };
          const vs = comp(gl.VERTEX_SHADER, vsSrc), fs = comp(gl.FRAGMENT_SHADER, fsSrc);
          if (!vs || !fs) return null;
          const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
          if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
            const log = gl.getProgramInfoLog(p) || 'unknown';
            this.lastError = name + ':link:' + log;
            console.warn('HD2D link error:', name, log);
            return null;
          }
          return p;
        };

        this.progWorld = makeProg('world', WORLD_VS, WORLD_FS);
        this.progWater = makeProg('water', WATER_VS, WATER_FS);
        this.progQuad  = makeProg('quad', QUAD_VS, QUAD_FS);
        this.progSky   = makeProg('sky', FULL_VS, SKY_FS);
        this.progSprite = makeProg('sprite', FULL_VS, SPRITE_FS);
        this.progBloomExtract = makeProg('bloom', FULL_VS, BLOOM_EXTRACT_FS);
        this.progBlur  = makeProg('blur', FULL_VS, BLUR_FS);
        this.progFinal = makeProg('final', FULL_VS, FINAL_FS);
        if (!this.progWorld || !this.progWater || !this.progQuad || !this.progFinal) return;

        // Reusable GPU buffers
        this.vboWorld = gl.createBuffer();
        this.vboWater = gl.createBuffer();
        this.vboQuad  = gl.createBuffer();
        this.vboFull  = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboFull);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

        // Dynamic textures for 3D ground decals & crisp layered gameplay sprite layers
        this.texDecal = this._createDynTex(gl.LINEAR);
        this.texSprite = this._createDynTex(gl.NEAREST);
        this.texSpriteBehind = this._createDynTex(gl.NEAREST);
        this.texEnemyBehind = this._createDynTex(gl.NEAREST);
        this.decalTexW = 0; this.spriteTexW = 0; this.spriteTexH = 0;

        // 1x1 white pixel texture for solid colored trim/awnings/lines
        const white = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, white);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        this.textures.white = white;
        this.texSizes.white = [1, 1];

        // Crisp 16-bit Multi-Pane Emissive Window Texture (32x32 -> 64x64 NEAREST!)
        const winCv = document.createElement('canvas'); winCv.width = 32; winCv.height = 32;
        const wg = winCv.getContext('2d'); wg.imageSmoothingEnabled = false;
        wg.fillStyle = '#332418'; wg.fillRect(0, 0, 32, 32);
        wg.fillStyle = '#ffbc54'; wg.fillRect(3, 3, 26, 26);
        wg.fillStyle = '#ffe594'; wg.fillRect(4, 4, 24, 18);
        wg.fillStyle = '#fff8d4'; wg.fillRect(6, 5, 8, 8);
        // Wooden cross mullions (+) & sill
        wg.fillStyle = '#4f3520';
        wg.fillRect(15, 2, 2, 28); wg.fillRect(2, 15, 28, 2);
        wg.fillStyle = '#8c6b48'; wg.fillRect(0, 29, 32, 3);
        this.textures.window_lit = this._uploadCanvasTex(winCv, true);
        this.texSizes.window_lit = [32, 32];

        this.ready = true;
      } catch (err) {
        this.lastError = 'catch:' + String(err?.message || err);
        console.warn('IronHD2D init failed:', err);
        this.ready = false;
      }
    }

    _createDynTex(filter) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }

    _uploadCanvasTex(cv, repeat = true, linear = false) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      const filt = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
      const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      return t;
    }

    getTex(name) {
      if (this.textures[name]) return this.textures[name];
      const oct = globalThis.IronOctopath;
      if (!oct) return this.textures.white;
      let cv = null, repeat = true, linear = false;
      if (name.startsWith('surf_')) cv = oct.getSurfaceCanvas(name.slice(5));
      else if (name.startsWith('spr_')) { cv = oct.getSpriteCanvas(name.slice(4)); repeat = false; }
      else if (name.startsWith('sign_')) { cv = oct.getSignCanvas ? oct.getSignCanvas(name.slice(5)) : null; repeat = false; linear = true; }
      else cv = oct.getTileCanvas(name);
      if (!cv) return this.textures.white;
      this.textures[name] = this._uploadCanvasTex(cv, repeat, linear);
      this.texSizes[name] = [cv.width, cv.height];
      return this.textures[name];
    }

    ensureUnderlay(targetCanvas) {
      if (!this.ready || !targetCanvas?.parentElement) return false;
      if (this.attachedTarget !== targetCanvas) {
        const parent = targetCanvas.parentElement;
        if (!this.canvas.parentElement) parent.insertBefore(this.canvas, targetCanvas);
        targetCanvas.style.position = 'relative';
        targetCanvas.style.zIndex = '0';
        targetCanvas.style.background = 'transparent';
        this.attachedTarget = targetCanvas;
      }
      if (this.canvas.style.display !== 'block') this.canvas.style.display = 'block';
      return true;
    }

    hideUnderlay() {
      if (this.canvas.style.display !== 'none') this.canvas.style.display = 'none';
    }

    ensureFBOs(w, h) {
      const gl = this.gl;
      if (this.fboW === w && this.fboH === h && this.fboScene) return;
      this.fboW = w; this.fboH = h;
      this.canvas.width = w; this.canvas.height = h;

      const makeRT = (rw, rh, withDepth) => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, rw, rh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        let rb = null;
        if (withDepth) {
          rb = gl.createRenderbuffer();
          gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
          gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, rw, rh);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return { fbo, tex, rb, w: rw, h: rh };
      };

      const delRT = rt => {
        if (!rt) return;
        gl.deleteFramebuffer(rt.fbo); gl.deleteTexture(rt.tex);
        if (rt.rb) gl.deleteRenderbuffer(rt.rb);
      };
      delRT(this.fboScene); delRT(this.fboBldgFg); delRT(this.fboBloomA); delRT(this.fboBloomB);
      this.fboScene  = makeRT(w, h, true);
      this.fboBldgFg = makeRT(w, h, true);
      const bw = Math.max(64, Math.round(w * 0.25)), bh = Math.max(64, Math.round(h * 0.25));
      this.fboBloomA = makeRT(bw, bh, false);
      this.fboBloomB = makeRT(bw, bh, false);
    }

    // -----------------------------------------------------------------------
    // 3D GEOMETRY BATCH HELPERS (Triangles packed in UVZ coordinates)
    // -----------------------------------------------------------------------
    resetFrame(width, height) {
      for (const k of Object.keys(this.batches)) this.batches[k].length = 0;
      for (const k of Object.keys(this.bldgFgOpaqueBatches)) this.bldgFgOpaqueBatches[k].length = 0;
      for (const k of Object.keys(this.bldgFgFadeBatches)) this.bldgFgFadeBatches[k].length = 0;
      this._curBatchTarget = this.batches;
      this.fgBuildings.length = 0;
      this.playerBldgAlpha = 1.0;
      this.waterVerts.length = 0;
      this.billboards.length = 0;
      this.lights.length = 0;
      this.perimeterFires = [];
      this.decalDirty = false;
      this.decalCtx.clearRect(0, 0, this.decalCanvas.width, this.decalCanvas.height);

      // Crisp 2px pixel-art sprite canvases (Front, Behind-Player/Props, Behind-Enemies for GPU X-ray outline!)
      const ps = 2;
      const sw = Math.max(120, Math.ceil(width / ps)), sh = Math.max(80, Math.ceil(height / ps));
      const prepC = (cv, cx) => {
        if (cv.width !== sw || cv.height !== sh) { cv.width = sw; cv.height = sh; }
        cx.setTransform(1 / ps, 0, 0, 1 / ps, 0, 0);
        cx.clearRect(0, 0, width + 4, height + 4);
        cx.imageSmoothingEnabled = false;
      };
      prepC(this.spriteCanvas, this.spriteCtx);
      prepC(this.spriteBehindCanvas, this.spriteBehindCtx);
      prepC(this.enemyBehindCanvas, this.enemyBehindCtx);
      return { spriteCtx: this.spriteCtx, spriteBehindCtx: this.spriteBehindCtx, enemyBehindCtx: this.enemyBehindCtx, spriteScale: ps };
    }

    _batch(mat) {
      const target = this._curBatchTarget || this.batches;
      let b = target[mat];
      if (!b) b = target[mat] = [];
      return b;
    }

    pushTri(mat, p0, p1, p2, n, uv0, uv1, uv2, col = [1, 1, 1], emis = 0) {
      const b = this._batch(mat);
      b.push(
        p0[0], p0[1], p0[2], n[0], n[1], n[2], uv0[0], uv0[1], col[0], col[1], col[2], emis,
        p1[0], p1[1], p1[2], n[0], n[1], n[2], uv1[0], uv1[1], col[0], col[1], col[2], emis,
        p2[0], p2[1], p2[2], n[0], n[1], n[2], uv2[0], uv2[1], col[0], col[1], col[2], emis
      );
    }

    pushQuad(mat, p0, p1, p2, p3, n, uv0, uv1, uv2, uv3, col = [1, 1, 1], emis = 0) {
      this.pushTri(mat, p0, p1, p2, n, uv0, uv1, uv2, col, emis);
      this.pushTri(mat, p0, p2, p3, n, uv0, uv2, uv3, col, emis);
    }

    pushQuadGrad(mat, p0, p1, p2, p3, n, uv0, uv1, uv2, uv3, c0, c1, c2, c3, emis = 0) {
      const b = this._batch(mat);
      b.push(
        p0[0], p0[1], p0[2], n[0], n[1], n[2], uv0[0], uv0[1], c0[0], c0[1], c0[2], emis,
        p1[0], p1[1], p1[2], n[0], n[1], n[2], uv1[0], uv1[1], c1[0], c1[1], c1[2], emis,
        p2[0], p2[1], p2[2], n[0], n[1], n[2], uv2[0], uv2[1], c2[0], c2[1], c2[2], emis,
        p0[0], p0[1], p0[2], n[0], n[1], n[2], uv0[0], uv0[1], c0[0], c0[1], c0[2], emis,
        p2[0], p2[1], p2[2], n[0], n[1], n[2], uv2[0], uv2[1], c2[0], c2[1], c2[2], emis,
        p3[0], p3[1], p3[2], n[0], n[1], n[2], uv3[0], uv3[1], c3[0], c3[1], c3[2], emis
      );
    }

    // Horizontal ground quad in UV space at elevation z (world-locked pixel-art UVs!)
    groundRect(mat, u0, v0, u1, v1, z = 0, tileSize = 112, col = [1, 1, 1], emis = 0) {
      const s = 1 / tileSize;
      this.pushQuad(
        mat,
        [u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v1, z],
        [0, 0, 1],
        [u0 * s, v0 * s], [u1 * s, v0 * s], [u1 * s, v1 * s], [u0 * s, v1 * s],
        col, emis
      );
    }

    // True 3D Rectangular Building / Box with distinct UV-mapped roof & 4 vertical walls!
    box3D(u0, u1, v0, v1, z0, z1, roofMat, wallMat, roofCol = [1, 1, 1], wallCol = [1, 1, 1], uvScale = 96, emis = 0) {
      const s = 1 / uvScale;
      const du = (u1 - u0) * s, dv = (v1 - v0) * s, dz = (z1 - z0) * s;
      // Top roof
      this.pushQuad(roofMat, [u0, v0, z1], [u1, v0, z1], [u1, v1, z1], [u0, v1, z1], [0, 0, 1],
        [0, 0], [du, 0], [du, dv], [0, dv], roofCol, emis);
      // South Front Wall (facing camera +V!)
      this.pushQuad(wallMat, [u0, v1, z0], [u1, v1, z0], [u1, v1, z1], [u0, v1, z1], [0, 1, 0],
        [0, dz], [du, dz], [du, 0], [0, 0], wallCol, emis);
      // East Wall (+U)
      this.pushQuad(wallMat, [u1, v1, z0], [u1, v0, z0], [u1, v0, z1], [u1, v1, z1], [1, 0, 0],
        [0, dz], [dv, dz], [dv, 0], [0, 0], wallCol, emis);
      // West Wall (-U)
      this.pushQuad(wallMat, [u0, v0, z0], [u0, v1, z0], [u0, v1, z1], [u0, v0, z1], [-1, 0, 0],
        [0, dz], [dv, dz], [dv, 0], [0, 0], wallCol, emis);
      // North Back Wall (-V)
      this.pushQuad(wallMat, [u1, v0, z0], [u0, v0, z0], [u0, v0, z1], [u1, v0, z1], [0, -1, 0],
        [0, dz], [du, dz], [du, 0], [0, 0], wallCol, emis);
    }

    // True 3D Pitched Shingled Gable Roof (ridge along U-axis, sloped south & north planes + gable end triangles!)
    gableRoof3D(u0, u1, v0, v1, eaveZ, ridgeZ, roofMat, gableWallMat, roofCol = [1, 1, 1], wallCol = [1, 1, 1]) {
      const vm = (v0 + v1) * 0.5, ov = 10;
      const du = (u1 - u0 + ov * 2) / 84;
      const slopeLen = Math.hypot((v1 - v0) * 0.5 + ov, ridgeZ - eaveZ);
      const ds = slopeLen / 84;
      const ny = (ridgeZ - eaveZ) / (slopeLen || 1), nz = ((v1 - v0) * 0.5 + ov) / (slopeLen || 1);
      // Front sloped roof facing camera (+V)
      this.pushQuad(roofMat, [u0 - ov, v1 + ov, eaveZ], [u1 + ov, v1 + ov, eaveZ], [u1 + ov, vm, ridgeZ], [u0 - ov, vm, ridgeZ],
        [0, ny, nz], [0, ds], [du, ds], [du, 0], [0, 0], roofCol, 0);
      // Back sloped roof facing away (-V)
      this.pushQuad(roofMat, [u1 + ov, v0 - ov, eaveZ], [u0 - ov, v0 - ov, eaveZ], [u0 - ov, vm, ridgeZ], [u1 + ov, vm, ridgeZ],
        [0, -ny, nz], [0, ds], [du, ds], [du, 0], [0, 0], roofCol, 0);
      // East & West gable end triangles
      this.pushTri(gableWallMat, [u1, v1, eaveZ], [u1, v0, eaveZ], [u1, vm, ridgeZ], [1, 0, 0], [0, 1], [1, 1], [0.5, 0], wallCol, 0);
      this.pushTri(gableWallMat, [u0, v0, eaveZ], [u0, v1, eaveZ], [u0, vm, ridgeZ], [-1, 0, 0], [0, 1], [1, 1], [0.5, 0], wallCol, 0);
      // Sunlit ridge beam cap
      this.box3D(u0 - ov, u1 + ov, vm - 4, vm + 4, ridgeZ - 2, ridgeZ + 3, 'white', 'white', [0.85, 0.80, 0.70], [0.55, 0.48, 0.40], 32, 0);
    }

    // Glowing Emissive Pixel Windows mounted cleanly onto South (+V), East (+U), or West (-U) 3D building walls!
    windowRowSouth(u0, u1, vFace, z0, z1, step, winW, seed, litRate = 0.65, tint = [1, 0.90, 0.68]) {
      for (let wu = u0; wu <= u1 - winW; wu += step) {
        const lit = hash2(wu * 0.13 + z0, seed * 19.7) < litRate;
        this.pushQuad(
          lit ? 'window_lit' : 'white',
          [wu, vFace + 1.2, z0], [wu + winW, vFace + 1.2, z0], [wu + winW, vFace + 1.2, z1], [wu, vFace + 1.2, z1],
          [0, 1, 0], [0, 1], [1, 1], [1, 0], [0, 0],
          lit ? tint : [0.11, 0.15, 0.22],
          lit ? 0.95 : 0
        );
      }
    }
    windowRowSide(uFace, sideSign, v0, v1, z0, z1, step, winW, seed, litRate = 0.55, tint = [1, 0.86, 0.62]) {
      const uf = uFace + sideSign * 1.2;
      for (let wv = v0; wv <= v1 - winW; wv += step) {
        const lit = hash2(wv * 0.13 + z0, seed * 23.1) < litRate;
        const p0 = sideSign > 0 ? [uf, wv + winW, z0] : [uf, wv, z0];
        const p1 = sideSign > 0 ? [uf, wv, z0]        : [uf, wv + winW, z0];
        const p2 = sideSign > 0 ? [uf, wv, z1]        : [uf, wv + winW, z1];
        const p3 = sideSign > 0 ? [uf, wv + winW, z1] : [uf, wv, z1];
        this.pushQuad(lit ? 'window_lit' : 'white', p0, p1, p2, p3, [sideSign, 0, 0],
          [0, 1], [1, 1], [1, 0], [0, 0], lit ? tint : [0.09, 0.13, 0.19], lit ? 0.85 : 0);
      }
    }

    // Soft dark ground contact shadow quad beneath a building (skipped while building is translucent for player!)
    buildingShadow(u0, u1, v0, v1, h) {
      if (this._curBatchTarget === this.bldgFgFadeBatches) return;
      const prev = this._curBatchTarget;
      this._curBatchTarget = this.batches;
      const sh = Math.min(95, h * 0.52);
      this.pushQuad('white',
        [u0 - 6, v0 - 6, 0.6], [u1 + sh, v0 - 6, 0.6], [u1 + sh, v1 + sh * 0.65, 0.6], [u0 - 6, v1 + sh * 0.65, 0.6],
        [0, 0, 1], [0, 0], [1, 0], [1, 1], [0, 1], [0.07, 0.09, 0.14], 0);
      this._curBatchTarget = prev;
    }

    // Glowing 3D Korean Horizontal Hangul Storefront Signboard (가로 간판 + HDR Bloom!)
    signBoardSouth(signKey, u0, u1, vFace, z0, z1, emis = 0.95) {
      this.box3D(u0 - 2, u1 + 2, vFace, vFace + 5, z0 - 2, z1 + 2, 'white', 'white', [0.16, 0.18, 0.24], [0.12, 0.14, 0.20], 32, 0);
      this.pushQuad(
        'sign_' + signKey,
        [u0, vFace + 5.6, z0], [u1, vFace + 5.6, z0], [u1, vFace + 5.6, z1], [u0, vFace + 5.6, z1],
        [0, 1, 0], [0, 1], [1, 1], [1, 0], [0, 0],
        [1, 1, 1], emis
      );
    }

    // Iconic South Korean Protruding Vertical Corner Neon Sign (돌출 세로 네온사인 + 철제 브래킷!)
    vertNeonSign(signKey, uEdge, sideSign, vFace, z0, z1, width = 28, emis = 1.15) {
      const ua = sideSign > 0 ? uEdge + 4 : uEdge - 4 - width;
      const ub = ua + width;
      // Steel mounting brackets connecting building corner to vertical neon box
      const bU0 = sideSign > 0 ? uEdge - 1 : ub;
      const bU1 = sideSign > 0 ? ua : uEdge + 1;
      this.box3D(bU0, bU1, vFace - 6, vFace - 1, z0 + 8, z0 + 13, 'white', 'white', [0.22, 0.25, 0.30], [0.18, 0.20, 0.25], 16);
      this.box3D(bU0, bU1, vFace - 6, vFace - 1, z1 - 13, z1 - 8, 'white', 'white', [0.22, 0.25, 0.30], [0.18, 0.20, 0.25], 16);
      // 3D dark metallic cabinet + bright luminous Korean vertical Hangul panel facing the street (+V)!
      this.box3D(ua, ub, vFace - 9, vFace - 1, z0, z1, 'white', 'white', [0.15, 0.17, 0.24], [0.12, 0.14, 0.20], 24);
      this.pushQuad(
        'sign_' + signKey,
        [ua + 1, vFace + 0.2, z0 + 1], [ub - 1, vFace + 0.2, z0 + 1], [ub - 1, vFace + 0.2, z1 - 1], [ua + 1, vFace + 0.2, z1 - 1],
        [0, 1, 0], [0, 1], [1, 1], [1, 0], [0, 0],
        [1, 1, 1], emis
      );
    }

    // Korean Rooftop Stainless Water Tank (옥상 물탱크) & AC Outdoor Unit Clutter
    krRooftopProps(u0, u1, v0, v1, roofZ, seed) {
      const rw = u1 - u0, rd = v1 - v0;
      if (rw < 95 || rd < 85) return;
      // Low rooftop concrete parapet rail around green Korean waterproof roof
      const pt = 5;
      this.box3D(u0, u1, v0, v0 + pt, roofZ, roofZ + 7, 'surf_stone_urban', 'surf_stone_urban', [0.76, 0.78, 0.80], [0.60, 0.62, 0.66], 48);
      this.box3D(u0, u1, v1 - pt, v1, roofZ, roofZ + 7, 'surf_stone_urban', 'surf_stone_urban', [0.76, 0.78, 0.80], [0.60, 0.62, 0.66], 48);
      this.box3D(u0, u0 + pt, v0 + pt, v1 - pt, roofZ, roofZ + 7, 'surf_stone_urban', 'surf_stone_urban', [0.76, 0.78, 0.80], [0.60, 0.62, 0.66], 48);
      this.box3D(u1 - pt, u1, v0 + pt, v1 - pt, roofZ, roofZ + 7, 'surf_stone_urban', 'surf_stone_urban', [0.76, 0.78, 0.80], [0.60, 0.62, 0.66], 48);
      // Iconic silver stainless steel rooftop water tank (옥상 스테인리스 물탱크) or stair penthouse!
      const tx = u0 + rw * 0.22, ty = v0 + rd * 0.28;
      this.box3D(tx - 16, tx + 16, ty - 14, ty + 14, roofZ, roofZ + 22, 'white', 'white', [0.78, 0.82, 0.88], [0.58, 0.64, 0.72], 32);
      if (seed > 0.42) {
        const ax = u1 - rw * 0.25, ay = v0 + rd * 0.30;
        this.box3D(ax - 12, ax + 12, ay - 9, ay + 9, roofZ, roofZ + 13, 'white', 'white', [0.80, 0.82, 0.84], [0.62, 0.65, 0.68], 24);
      }
    }

    pushWaterTri(p0, p1, p2, s0, s1, s2) {
      this.waterVerts.push(
        p0[0], p0[1], p0[2], s0[0], s0[1],
        p1[0], p1[1], p1[2], s1[0], s1[1],
        p2[0], p2[1], p2[2], s2[0], s2[1]
      );
    }

    addBillboard(sprKey, u, v, z, w, h, flip = false, emis = 0) {
      this.billboards.push({ sprKey, u, v, z, w, h, flip, emis });
    }

    // Draw into the 3D-perspective world-locked ground decal canvas (called by Scene.prototype.floor!)
    drawDecal(fn) {
      const dc = this.decalCtx, sz = this.decalCanvas.width, scale = sz / this.decalSpan;
      this.decalDirty = true;
      dc.save();
      // Map world (x, y) -> decal canvas UV coordinates centered on (cam.u, cam.v)!
      // u = (x - y) * S, v = (x + y) * S
      // canvasX = (u - cam.u) * scale + sz/2
      // canvasY = (v - cam.v) * scale + sz/2
      const s = S * scale;
      dc.setTransform(s, s, -s, s, sz * 0.5 - cam.u * scale, sz * 0.5 - cam.v * scale);
      fn(dc);
      dc.restore();
    }

    // -----------------------------------------------------------------------
    // 5. BUILD TRUE 3D POLYGONAL WORLD GEOMETRY FOR COASTLINE & CITY MAPS
    // -----------------------------------------------------------------------
    // Compute exact 3D screen-space occlusion for every building:
    //  - Player behind building -> building moves to Foreground Translucent Layer (smooth fade to alpha = 0.40)!
    //  - Enemy behind building  -> building moves to Foreground Opaque Layer (alpha = 1.0) so Enemy X-Ray Outline renders over it!
    _classifyBuildingOcclusion(scene) {
      this.fgBuildings.length = 0;
      const g = scene.vehicleState;
      const actors = scene._visibleActors || [];
      const pU = g ? (g.x - g.y) * S : 1e9, pV = g ? (g.x + g.y) * S : 1e9;
      const pScr = g ? projectUVZ(pU, pV, 22) : null;
      const actCache = [];
      for (let i = 0; i < actors.length; i++) {
        const e = actors[i];
        const au = (e.x - e.y) * S, av = (e.x + e.y) * S;
        const as = projectUVZ(au, av, 18);
        if (!as.behind) actCache.push({ u: au, v: av, x: as.x, y: as.y, r: e.r || 14 });
      }
      const modeByStruct = new Map();
      let minFade = 1.0;

      for (const b of scene.cityStructures || []) {
        if (b.kind === 'department_store') continue;
        const a = b.halfU || 100, d = b.halfV || 100;
        const u0 = b.u - a, u1 = b.u + a, v0 = b.v - d, v1 = b.v + d;
        const hTop = b.kind === 'rock_stage_3d' ? 250 : b.kind === 'shipwreck_3d' ? 280 : (b.height || 100) + (b.lm?.type === 'hotel' ? 56 : b.lm?.type === 'coast_guard' ? 80 : 32);
        let sx0 = 1e9, sx1 = -1e9, sy0 = 1e9, sy1 = -1e9;
        for (const uu of [u0, u1]) for (const vv of [v0, v1]) for (const zz of [0, hTop]) {
          const p = projectUVZ(uu, vv, zz);
          if (p.behind) continue;
          if (p.x < sx0) sx0 = p.x; if (p.x > sx1) sx1 = p.x;
          if (p.y < sy0) sy0 = p.y; if (p.y > sy1) sy1 = p.y;
        }
        if (sx0 > cam.width + 80 || sx1 < -80 || sy0 > cam.height + 80 || sy1 < -80) continue;

        const key = b.id || `${Math.round(b.u)}_${Math.round(b.v)}`;
        const playerBehind = !!(pScr && !pScr.behind && pV < v0 + 28 &&
          pScr.x >= sx0 - 54 && pScr.x <= sx1 + 54 && pScr.y >= sy0 - 48 && pScr.y <= sy1 + 34);
        const targetA = playerBehind ? 0.40 : 1.0;
        const prevA = this.bldgFadeMap[key] !== undefined ? this.bldgFadeMap[key] : 1.0;
        const curA = prevA + (targetA - prevA) * 0.28;
        const finalA = Math.abs(curA - targetA) < 0.015 ? targetA : curA;
        this.bldgFadeMap[key] = finalA;

        let enemyBehind = false;
        for (let i = 0; i < actCache.length; i++) {
          const ac = actCache[i];
          if (ac.v < v0 + 26 && ac.x >= sx0 - 34 && ac.x <= sx1 + 34 && ac.y >= sy0 - 34 && ac.y <= sy1 + 24) {
            enemyBehind = true; break;
          }
        }
        if (playerBehind || finalA < 0.99 || enemyBehind) {
          const isFade = playerBehind || finalA < 0.99;
          if (isFade) minFade = Math.min(minFade, finalA);
          modeByStruct.set(b, isFade ? 'fade' : 'opaque');
          this.fgBuildings.push({ u0, u1, v0, v1, hTop, sx0, sx1, sy0, sy1, isFade, alpha: finalA });
        }
      }
      this.playerBldgAlpha = minFade;
      return modeByStruct;
    }

    isBehindFgBuilding(wx, wy, padPx = 30) {
      if (!this.fgBuildings.length) return false;
      const au = (wx - wy) * S, av = (wx + wy) * S;
      const sp = projectUVZ(au, av, 18);
      if (sp.behind) return false;
      for (let i = 0; i < this.fgBuildings.length; i++) {
        const fg = this.fgBuildings[i];
        if (av < fg.v0 + 28 && sp.x >= fg.sx0 - padPx && sp.x <= fg.sx1 + padPx && sp.y >= fg.sy0 - padPx && sp.y <= fg.sy1 + padPx) {
          return true;
        }
      }
      return false;
    }

    buildWorld(scene, time) {
      const isCoast = scene.battleMap === 'coast';
      const api = isCoast ? IronBattleMaps.coast : IronBattleMaps.city;
      if (!api) return;
      this._fgStructMode = this._classifyBuildingOcclusion(scene);

      // Collect visible 3D structures, lamps, wrecks & props cleanly via each map's existing spatial data!
      if (isCoast) this._buildCoast3D(scene, api, time);
      else this._buildCity3D(scene, api, time);
      this._curBatchTarget = this.batches;

      // Build up to 16 nearest real-time 3D point lights from scene.cityLamps & scene.fireProps!
      const rawLights = [];
      for (const l of scene.cityLamps || []) {
        const lu = (l.x - l.y) * S, lv = (l.x + l.y) * S;
        const d2 = (lu - cam.u) ** 2 + (lv - cam.v) ** 2;
        if (d2 > 2200 * 2200) continue;
        const rgb = hexToRgb(l.color || '#ffcf78', [1.0, 0.80, 0.45]);
        rawLights.push({ u: lu, v: lv, z: 54, r: Math.max(240, (l.radius || l.r || 240) * 1.25), col: rgb, d2 });
      }
      for (const f of scene.fireProps || []) {
        const fu = (f.x - f.y) * S, fv = (f.x + f.y) * S;
        const d2 = (fu - cam.u) ** 2 + (fv - cam.v) ** 2;
        if (d2 > 1800 * 1800) continue;
        const flk = 0.88 + 0.14 * Math.sin(time * 13 + f.seed * 19);
        rawLights.push({ u: fu, v: fv, z: 24, r: (f.r || 240) * 1.25, col: [1.1 * flk, 0.58 * flk, 0.22 * flk], d2 });
      }
      for (const pf of this.perimeterFires || []) {
        const d2 = (pf.u - cam.u) ** 2 + (pf.v - cam.v) ** 2;
        if (d2 > 2000 * 2000) continue;
        const flk = 0.86 + 0.16 * Math.sin(time * 14 + pf.seed * 23);
        rawLights.push({ u: pf.u, v: pf.v, z: 34, r: pf.r || 320, col: [1.18 * flk, 0.54 * flk, 0.20 * flk], d2 });
      }
      rawLights.sort((a, b) => a.d2 - b.d2);
      this.lights = rawLights.slice(0, 16);
    }

    // Arbitrary 3D Tapered Prism / Concrete Leg / Structural Brace connecting p0 -> p1 (with true outward normals!)
    taperedBeam3D(p0, p1, r0, r1, mat, col = [1, 1, 1], sides = 5, uvScale = 48, emis = 0) {
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      const ax = dx / len, ay = dy / len, az = dz / len;
      // Pick non-collinear up vector to construct orthonormal basis (b1, b2) perpendicular to beam axis
      const up = Math.abs(az) < 0.92 ? [0, 0, 1] : [1, 0, 0];
      let b1x = ay * up[2] - az * up[1], b1y = az * up[0] - ax * up[2], b1z = ax * up[1] - ay * up[0];
      const bl = Math.hypot(b1x, b1y, b1z) || 1;
      b1x /= bl; b1y /= bl; b1z /= bl;
      const b2x = ay * b1z - az * b1y, b2y = az * b1x - ax * b1z, b2z = ax * b1y - ay * b1x;
      const ring0 = [], ring1 = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = b1x * ca + b2x * sa, ny = b1y * ca + b2y * sa, nz = b1z * ca + b2z * sa;
        ring0.push([p0[0] + nx * r0, p0[1] + ny * r0, p0[2] + nz * r0, nx, ny, nz]);
        ring1.push([p1[0] + nx * r1, p1[1] + ny * r1, p1[2] + nz * r1, nx, ny, nz]);
      }
      const dv = len / uvScale;
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        const a0 = ring0[i], b0 = ring0[j], b1 = ring1[j], a1 = ring1[i];
        const nx = (a0[3] + b0[3]) * 0.5, ny = (a0[4] + b0[4]) * 0.5, nz = (a0[5] + b0[5]) * 0.5;
        const nl = Math.hypot(nx, ny, nz) || 1;
        this.pushQuad(mat, [a0[0], a0[1], a0[2]], [b0[0], b0[1], b0[2]], [b1[0], b1[1], b1[2]], [a1[0], a1[1], a1[2]],
          [nx / nl, ny / nl, nz / nl], [i / sides, 0], [(i + 1) / sides, 0], [(i + 1) / sides, dv], [i / sides, dv], col, emis);
      }
      // Flat concrete end cap at tip p1
      const tipN = [ax, ay, az];
      for (let i = 1; i < sides - 1; i++) {
        this.pushTri(mat, [ring1[0][0], ring1[0][1], ring1[0][2]], [ring1[i][0], ring1[i][1], ring1[i][2]], [ring1[i + 1][0], ring1[i + 1][1], ring1[i + 1][2]],
          tipN, [0, 0], [1, 0], [1, 1], col, emis);
      }
    }

    // TRUE 3D Randomly-Tilted Concrete Coastal Breakwater Tetrapod (실제 3D 정사면체 대칭 방파제 테트라포드 — 자연스러운 기울어짐·맞물림!)
    _addTetrapod3D(u, v, zBase = 0.8, seed = 0.5, scale = 1.0, wet = false) {
      const sc = scale * (0.90 + ((seed * 13.7) % 1) * 0.28);
      // 3D random Euler rotation (yaw, pitch, roll) so breakwater tetrapods tumble & interlock realistically!
      const yaw = (seed * 7.3) * Math.PI * 2;
      const pitch = 0.24 + ((seed * 19.1) % 1) * 0.92; // 14 deg .. 66 deg realistic crane-dropped tumble!
      const roll = ((seed * 31.7) % 1) * Math.PI * 2;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const cr = Math.cos(roll), sr = Math.sin(roll);
      const rot = (x, y, z) => {
        // Roll around X -> Pitch around Y -> Yaw around Z
        const y1 = y * cr - z * sr, z1 = y * sr + z * cr;
        const x2 = x * cp + z1 * sp, z2 = -x * sp + z1 * cp;
        return [x2 * cy - y1 * sy, x2 * sy + y1 * cy, z2];
      };
      // Exact regular tetrahedron 4 unit leg vectors!
      const dirs = [
        [0, 0, 1],
        [0.9428, 0, -0.3333],
        [-0.4714, 0.8165, -0.3333],
        [-0.4714, -0.8165, -0.3333]
      ];
      const hub = [u, v, zBase + 17 * sc];
      const legLen = 35 * sc;
      const topCol = wet ? [0.64, 0.69, 0.72] : [0.88, 0.91, 0.94];
      const lowCol = wet ? [0.46, 0.54, 0.55] : [0.70, 0.75, 0.77];
      const mat = wet ? 'surf_stone_urban' : 'surf_hotel_facade';
      // Heavy concrete central junction core
      this.box3D(hub[0] - 10 * sc, hub[0] + 10 * sc, hub[1] - 10 * sc, hub[1] + 10 * sc, hub[2] - 9 * sc, hub[2] + 9 * sc, mat, mat, topCol, lowCol, 48);
      for (let k = 0; k < 4; k++) {
        const d = rot(dirs[k][0], dirs[k][1], dirs[k][2]);
        const tip = [hub[0] + d[0] * legLen, hub[1] + d[1] * legLen, hub[2] + d[2] * legLen];
        this.taperedBeam3D(hub, tip, 11.4 * sc, 6.2 * sc, mat, d[2] > 0.15 ? topCol : lowCol, 5, 44);
      }
    }

    // Iconic Korean Harbor Breakwater Lighthouse (한국 방파제 빨간 등대 / 하얀 등대!)
    _addLighthouse3D(u, v, zBase = 10, isRed = true, time = 0) {
      const bodyCol = isRed ? [0.90, 0.24, 0.20] : [0.94, 0.96, 0.98];
      const trimCol = isRed ? [0.96, 0.96, 0.96] : [0.18, 0.52, 0.78];
      const lampCol = isRed ? [1.0, 0.44, 0.24] : [0.42, 1.0, 0.78];
      // Reinforced concrete pedestal base
      this.box3D(u - 34, u + 34, v - 34, v + 34, zBase, zBase + 16, 'surf_stone_urban', 'surf_stone_urban', [0.78, 0.80, 0.84], [0.58, 0.62, 0.66], 48);
      // Tall tapered octagonal/5-sided concrete lighthouse tower shaft!
      this.taperedBeam3D([u, v, zBase + 14], [u, v, zBase + 116], 24, 15, 'surf_hotel_facade', bodyCol, 6, 48);
      // White/blue architectural stripe ring & upper gallery balcony
      this.box3D(u - 22, u + 22, v - 22, v + 22, zBase + 112, zBase + 120, 'white', 'white', trimCol, trimCol, 32);
      // Glowing glass lantern room + dark iron dome cap + pulsing maritime beacon!
      const pulse = 0.70 + 0.35 * Math.sin(time * 3.8 + (isRed ? 0 : 2.1));
      this.box3D(u - 13, u + 13, v - 13, v + 13, zBase + 120, zBase + 142, 'white', 'white', lampCol, lampCol, 24, 1.55 * pulse);
      this.taperedBeam3D([u, v, zBase + 142], [u, v, zBase + 158], 15, 2, 'white', bodyCol, 6, 24);
      this.perimeterFires.push({ u, v, r: 340, seed: isRed ? 1.7 : 4.3 });
    }

    // Authentic Korean Concrete Breakwater Jetty + Interlocking 2-Tier Tumbled 3D Tetrapod Armor Slope + Lighthouse!
    _buildBreakwaterJetty3D(u0, u1, vNorth, vSouth, zDeck, armorSides, lighthouse, time) {
      const cu = cam.u, cv = cam.v;
      if (u1 < cu - 2100 || u0 > cu + 2100 || vSouth < cv - 2650 || vNorth > cv + 1350) return;

      // 1) Heavy concrete breakwater jetty deck + raised seaward wave-deflector parapet wall
      this.box3D(u0, u1, vNorth, vSouth, -14, zDeck, 'concrete', 'surf_stone_urban', [0.84, 0.86, 0.89], [0.60, 0.64, 0.70], 112);
      // Yellow-black maritime safety curb stripe along deck rim
      const parH = zDeck + 16;
      if (armorSides.includes('north')) {
        this.box3D(u0, u1, vNorth, vNorth + 24, zDeck, parH, 'surf_hotel_facade', 'surf_stone_urban', [0.88, 0.90, 0.92], [0.68, 0.72, 0.76], 64);
        this.groundRect('white', u0 + 8, vNorth + 26, u1 - 8, vNorth + 34, zDeck + 0.4, 32, [0.92, 0.76, 0.24]);
      }
      if (armorSides.includes('west')) {
        this.box3D(u0, u0 + 22, vNorth, vSouth, zDeck, parH, 'surf_hotel_facade', 'surf_stone_urban', [0.88, 0.90, 0.92], [0.68, 0.72, 0.76], 64);
      }
      if (armorSides.includes('east')) {
        this.box3D(u1 - 22, u1, vNorth, vSouth, zDeck, parH, 'surf_hotel_facade', 'surf_stone_urban', [0.88, 0.90, 0.92], [0.68, 0.72, 0.76], 64);
      }

      // 2) Ultra-Dense 3-Tier Interlocking Tumbled 3D Tetrapod Mounds (tightly packed Korean breakwater armor slope!)
      const step = 36;
      if (armorSides.includes('north')) {
        const s0 = Math.max(u0 - 28, Math.floor((cu - 1900) / step) * step);
        const s1 = Math.min(u1 + 28, Math.ceil((cu + 1900) / step) * step);
        for (let x = s0; x <= s1; x += step) {
          const sd = hash2(x * 0.031, vNorth * 0.017);
          const sd2 = hash2(x * 0.047 + 3.1, vNorth * 0.029);
          // Tier 1 (Outer wet surf-submerged toe)
          this._addTetrapod3D(x + (sd - 0.5) * 9, vNorth - 68 - sd * 12, -5.5, sd, 1.12, true);
          // Tier 2 (Mid-slope tightly wedged interlocking layer)
          this._addTetrapod3D(x + step * 0.48 + (sd2 - 0.5) * 8, vNorth - 42 - sd2 * 10, 3.5 + sd2 * 4.5, sd2 + 0.31, 1.08, sd2 > 0.52);
          // Tier 3 (Upper crest dry armor packed snugly right against the concrete wave parapet!)
          this._addTetrapod3D(x + step * 0.24 + (sd - 0.5) * 8, vNorth - 19 - sd * 8, 12.0 + sd * 5.0, sd + 0.67, 1.04, false);
        }
      }
      if (armorSides.includes('west')) {
        const s0 = Math.max(vNorth - 24, Math.floor((cv - 2500) / step) * step);
        const s1 = Math.min(vSouth + 24, Math.ceil((cv + 1250) / step) * step);
        for (let y = s0; y <= s1; y += step) {
          const sd = hash2(u0 * 0.019, y * 0.037);
          const sd2 = hash2(u0 * 0.031 + 2.3, y * 0.049);
          this._addTetrapod3D(u0 - 66 - sd * 12, y + (sd - 0.5) * 9, -5.5, sd, 1.12, true);
          this._addTetrapod3D(u0 - 41 - sd2 * 10, y + step * 0.48 + (sd2 - 0.5) * 8, 3.5 + sd2 * 4.5, sd2 + 0.37, 1.08, sd2 > 0.52);
          this._addTetrapod3D(u0 - 18 - sd * 8, y + step * 0.24 + (sd - 0.5) * 8, 12.0 + sd * 5.0, sd + 0.71, 1.04, false);
        }
      }
      if (armorSides.includes('east')) {
        const s0 = Math.max(vNorth - 24, Math.floor((cv - 2500) / step) * step);
        const s1 = Math.min(vSouth + 24, Math.ceil((cv + 1250) / step) * step);
        for (let y = s0; y <= s1; y += step) {
          const sd = hash2(u1 * 0.023, y * 0.033);
          const sd2 = hash2(u1 * 0.041 + 1.9, y * 0.053);
          this._addTetrapod3D(u1 + 66 + sd * 12, y + (sd - 0.5) * 9, -5.5, sd, 1.12, true);
          this._addTetrapod3D(u1 + 41 + sd2 * 10, y + step * 0.48 + (sd2 - 0.5) * 8, 3.5 + sd2 * 4.5, sd2 + 0.41, 1.08, sd2 > 0.52);
          this._addTetrapod3D(u1 + 18 + sd * 8, y + step * 0.24 + (sd - 0.5) * 8, 12.0 + sd * 5.0, sd + 0.79, 1.04, false);
        }
      }

      // 3) Iconic Korean Red/White Breakwater Lighthouse at jetty tip!
      if (lighthouse) {
        this._addLighthouse3D(lighthouse.u, lighthouse.v, zDeck, lighthouse.red, time);
      }
    }

    // TRUE 3D Coastal Safety / Lifeguard Watchtower on Stilts (3D 해안 안전감시탑 / 해안구조초소!)
    _addLifeguard3D(u, v, zBase = 0.8, seed = 0.5, time = 0) {
      const deckZ = zBase + 54;
      this.buildingShadow(u - 42, u + 42, v - 36, v + 36, 118);
      // 4 sturdy angled 3D timber stilt legs + X-bracing crossbeams
      const stiltPts = [
        [[u - 34, v - 28, zBase], [u - 28, v - 22, deckZ]],
        [[u + 34, v - 28, zBase], [u + 28, v - 22, deckZ]],
        [[u - 34, v + 28, zBase], [u - 28, v + 22, deckZ]],
        [[u + 34, v + 28, zBase], [u + 28, v + 22, deckZ]]
      ];
      for (const [p0, p1] of stiltPts) {
        this.taperedBeam3D(p0, p1, 4.4, 3.8, 'surf_wood_siding', [0.76, 0.58, 0.42], 4, 48);
      }
      // Diagonal structural cross-braces between front and side stilts
      this.taperedBeam3D([u - 32, v + 26, zBase + 10], [u + 29, v + 23, deckZ - 6], 2.2, 2.2, 'surf_wood_siding', [0.68, 0.50, 0.36], 4, 48);
      this.taperedBeam3D([u + 32, v + 26, zBase + 10], [u - 29, v + 23, deckZ - 6], 2.2, 2.2, 'surf_wood_siding', [0.68, 0.50, 0.36], 4, 48);
      this.taperedBeam3D([u + 32, v - 26, zBase + 12], [u + 29, v + 23, deckZ - 8], 2.0, 2.0, 'surf_wood_siding', [0.68, 0.50, 0.36], 4, 48);
      // 3D Entry Ladder on right side (+U)
      this.taperedBeam3D([u + 42, v + 12, zBase], [u + 34, v + 12, deckZ + 4], 1.8, 1.8, 'white', [0.85, 0.80, 0.72], 4, 32);
      this.taperedBeam3D([u + 42, v + 24, zBase], [u + 34, v + 24, deckZ + 4], 1.8, 1.8, 'white', [0.85, 0.80, 0.72], 4, 32);
      for (let s = 1; s <= 5; s++) {
        const t = s / 6;
        const lx = u + 42 - t * 8, lz = zBase + t * (deckZ - zBase);
        this.box3D(lx - 1.5, lx + 1.5, v + 12, v + 24, lz, lz + 2.5, 'white', 'white', [0.90, 0.84, 0.74], [0.70, 0.64, 0.56], 16);
      }
      // Elevated wooden observation deck + white safety perimeter railings
      this.box3D(u - 42, u + 42, v - 34, v + 34, deckZ, deckZ + 6, 'wood_pier', 'surf_wood_siding', [0.94, 0.84, 0.70], [0.70, 0.54, 0.40], 64);
      const railZ = deckZ + 18;
      this.box3D(u - 42, u + 42, v + 31, v + 34, railZ - 2, railZ + 1, 'white', 'white', [0.94, 0.96, 0.98], [0.78, 0.82, 0.86], 24);
      this.box3D(u - 42, u - 39, v - 34, v + 34, railZ - 2, railZ + 1, 'white', 'white', [0.94, 0.96, 0.98], [0.78, 0.82, 0.86], 24);
      this.box3D(u + 39, u + 42, v - 34, v + 34, railZ - 2, railZ + 1, 'white', 'white', [0.94, 0.96, 0.98], [0.78, 0.82, 0.86], 24);
      for (const rx of [-40, -18, 18, 40]) {
        this.box3D(u + rx - 2, u + rx + 2, v + 31, v + 34, deckZ + 6, railZ, 'white', 'white', [0.92, 0.94, 0.96], [0.76, 0.80, 0.84], 16);
      }
      // 3D Red-and-White Rescue Lifebuoy mounted on front rail + Korean '해안안전감시탑' fascia sign!
      this.box3D(u - 28, u - 14, v + 34, v + 39, deckZ + 6, deckZ + 20, 'white', 'white', [0.92, 0.24, 0.20], [0.92, 0.24, 0.20], 16);
      this.box3D(u - 24, u - 18, v + 34, v + 40, deckZ + 10, deckZ + 16, 'white', 'white', [0.96, 0.96, 0.94], [0.96, 0.96, 0.94], 16);
      this.signBoardSouth('h_safety_tower', u - 10, u + 36, v + 30, deckZ + 4, deckZ + 18, 0.72);
      // 3D White Coastal Safety Watch Cabin + Panoramic Turquoise Observation Windows
      const cabTop = deckZ + 44;
      this.box3D(u - 28, u + 28, v - 23, v + 22, deckZ + 6, cabTop, 'surf_hotel_facade', 'surf_hotel_facade', [0.96, 0.97, 0.98], [0.95, 0.96, 0.98], 64);
      // Marine-blue rescue trim stripe around cabin waist
      this.box3D(u - 29, u + 29, v - 24, v + 23, deckZ + 14, deckZ + 20, 'white', 'white', [0.14, 0.44, 0.82], [0.14, 0.44, 0.82], 24);
      this.windowRowSouth(u - 23, u + 23, v + 22, deckZ + 23, cabTop - 5, 22, 18, seed * 19, 1.0, [0.58, 0.94, 1.0]);
      this.windowRowSide(u + 28, 1, v - 18, v + 18, deckZ + 23, cabTop - 5, 20, 16, seed * 23, 1.0, [0.58, 0.94, 1.0]);
      this.windowRowSide(u - 28, -1, v - 18, v + 18, deckZ + 23, cabTop - 5, 20, 16, seed * 29, 1.0, [0.58, 0.94, 1.0]);
      // Sloped 3D Crimson Rescue Gable Roof + Rooftop Beacon & Red Rescue Flag!
      this.gableRoof3D(u - 30, u + 30, v - 25, v + 24, cabTop - 2, cabTop + 20, 'surf_shingle_terracotta', 'surf_hotel_facade', [1.0, 0.56, 0.48], [0.95, 0.96, 0.98]);
      this.box3D(u - 2, u + 2, v - 2, v + 2, cabTop + 18, cabTop + 38, 'white', 'white', [0.85, 0.88, 0.92], [0.70, 0.74, 0.80], 16);
      this.box3D(u + 2, u + 18, v - 1, v + 1, cabTop + 28, cabTop + 37, 'white', 'white', [0.96, 0.24, 0.22], [0.90, 0.20, 0.18], 16);
      const blink = Math.sin(time * 6 + seed * 17) > 0;
      this.box3D(u - 4, u + 4, v - 4, v + 4, cabTop + 38, cabTop + 45, 'white', 'white', [0.35, 0.86, 1.0], [0.35, 0.86, 1.0], 16, blink ? 1.65 : 0.45);
    }

    // TRUE 3D Korean Orange-Red Vinyl Pojangmacha Tent Stall (3D 한국 포장마차 천막!)
    _addPochaTent3D(u, v, zBase = 1.0, seed = 0.5) {
      const hw = 44, hd = 28, eaveZ = zBase + 38, ridgeZ = zBase + 54;
      this.buildingShadow(u - hw, u + hw, v - hd, v + hd, 48);
      // 4 dark corner steel tent legs
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        this.box3D(u + sx * hw - 2.5, u + sx * hw + 2.5, v + sy * hd - 2.5, v + sy * hd + 2.5, zBase, eaveZ, 'white', 'white', [0.22, 0.25, 0.30], [0.18, 0.20, 0.25], 16);
      }
      // Translucent warm-lit Korean red-orange vinyl back & side walls (open warm front!)
      this.box3D(u - hw, u + hw, v - hd, v - hd + 4, zBase + 2, eaveZ, 'white', 'white', [0.85, 0.28, 0.14], [0.92, 0.34, 0.16], 32, 0.36);
      this.box3D(u - hw, u - hw + 5, v - hd, v + hd, zBase + 2, eaveZ, 'white', 'white', [0.85, 0.28, 0.14], [0.94, 0.36, 0.17], 32, 0.38);
      this.box3D(u + hw - 5, u + hw, v - hd, v + hd, zBase + 2, eaveZ, 'white', 'white', [0.85, 0.28, 0.14], [0.94, 0.36, 0.17], 32, 0.38);
      // Warm glowing interior stainless food bar counter + steaming red pot + hanging bare tungsten bulb!
      this.box3D(u - 30, u + 30, v - 10, v + 12, zBase + 1, zBase + 18, 'white', 'white', [0.74, 0.80, 0.86], [0.46, 0.50, 0.56], 32);
      this.box3D(u - 16, u - 4, v - 4, v + 6, zBase + 18, zBase + 24, 'white', 'white', [0.88, 0.26, 0.20], [0.72, 0.20, 0.16], 16);
      this.box3D(u - 4, u + 4, v - 2, v + 6, eaveZ - 9, eaveZ - 2, 'white', 'white', [1.0, 0.92, 0.64], [1.0, 0.84, 0.44], 16, 1.85);
      // Pitched orange-red ribbed vinyl pocha canopy roof + yellow illuminated menu banner strip!
      this.gableRoof3D(u - hw + 2, u + hw - 2, v - hd + 2, v + hd - 2, eaveZ - 2, ridgeZ, 'surf_shingle_terracotta', 'white', [1.0, 0.42, 0.22], [0.92, 0.34, 0.16]);
      this.box3D(u - 32, u + 32, v + hd - 1, v + hd + 3, eaveZ - 7, eaveZ + 1, 'white', 'white', [1.0, 0.86, 0.36], [1.0, 0.84, 0.34], 16, 0.92);
    }

    // TRUE 3D Glowing Cyan Korean Hoejip Live Seafood Aquarium Tank Showcase (3D 횟집 활어 수족관!)
    _addFishTank3D(u, v, zBase = 1.0, seed = 0.5) {
      const hw = 32, hd = 14;
      // Stainless metal stand base
      this.box3D(u - hw, u + hw, v - hd, v + hd, zBase, zBase + 15, 'white', 'white', [0.52, 0.58, 0.66], [0.36, 0.42, 0.50], 32);
      // Lower wide glowing turquoise acrylic live-fish tank
      this.box3D(u - hw + 2, u + hw - 2, v - hd + 1, v + hd - 1, zBase + 15, zBase + 32, 'white', 'white', [0.42, 0.94, 1.0], [0.22, 0.78, 0.96], 32, 0.85);
      // Mid stainless shelf & upper twin glowing aqua tanks
      this.box3D(u - hw, u + hw, v - hd, v + hd, zBase + 32, zBase + 35, 'white', 'white', [0.70, 0.76, 0.84], [0.48, 0.54, 0.62], 32);
      this.box3D(u - hw + 2, u - 2, v - hd + 1, v + hd - 1, zBase + 35, zBase + 49, 'white', 'white', [0.52, 0.96, 1.0], [0.28, 0.84, 0.98], 24, 0.95);
      this.box3D(u + 2, u + hw - 2, v - hd + 1, v + hd - 1, zBase + 35, zBase + 49, 'white', 'white', [0.52, 0.96, 1.0], [0.28, 0.84, 0.98], 24, 0.95);
      // Top LED light canopy hood
      this.box3D(u - hw, u + hw, v - hd, v + hd, zBase + 49, zBase + 53, 'white', 'white', [0.34, 0.40, 0.48], [0.24, 0.30, 0.38], 32);
    }

    // =========================================================================
    // REALISTIC 3D NAVAL ARCHITECTURE, JAGGED COASTAL REEFS & SPLIT SHIPWRECKS!
    // =========================================================================
    _makeShipXF(ox, oy, oz, yaw = 0, pitch = 0, roll = 0) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const cr = Math.cos(roll), sr = Math.sin(roll);
      const rot = (x, y, z) => {
        // Roll (around ship longitudinal X) -> Pitch (nose up around Y) -> Yaw (heading around Z)
        const y1 = y * cr - z * sr, z1 = y * sr + z * cr;
        const x2 = x * cp + z1 * sp, z2 = -x * sp + z1 * cp;
        return [x2 * cy - y1 * sy, x2 * sy + y1 * cy, z2];
      };
      return {
        pt: (x, y, z) => { const r = rot(x, y, z); return [ox + r[0], oy + r[1], oz + r[2]]; },
        dir: (x, y, z) => { const r = rot(x, y, z); const l = Math.hypot(r[0], r[1], r[2]) || 1; return [r[0] / l, r[1] / l, r[2] / l]; }
      };
    }

    _pushTiltedBox(xf, x0, x1, y0, y1, z0, z1, topMat, sideMat, topCol = [1, 1, 1], sideCol = [1, 1, 1], uvScale = 64, emis = 0) {
      const s = 1 / uvScale, dx = (x1 - x0) * s, dy = (y1 - y0) * s, dz = (z1 - z0) * s;
      const p000 = xf.pt(x0, y0, z0), p100 = xf.pt(x1, y0, z0), p110 = xf.pt(x1, y1, z0), p010 = xf.pt(x0, y1, z0);
      const p001 = xf.pt(x0, y0, z1), p101 = xf.pt(x1, y0, z1), p111 = xf.pt(x1, y1, z1), p011 = xf.pt(x0, y1, z1);
      // Top
      this.pushQuad(topMat, p001, p101, p111, p011, xf.dir(0, 0, 1), [0, 0], [dx, 0], [dx, dy], [0, dy], topCol, emis);
      // +Y (Starboard / Camera-facing flank)
      this.pushQuad(sideMat, p010, p110, p111, p011, xf.dir(0, 1, 0), [0, dz], [dx, dz], [dx, 0], [0, 0], sideCol, emis);
      // -Y (Port flank)
      this.pushQuad(sideMat, p100, p000, p001, p101, xf.dir(0, -1, 0), [0, dz], [dx, dz], [dx, 0], [0, 0], sideCol, emis);
      // +X (Bow-facing)
      this.pushQuad(sideMat, p110, p100, p101, p111, xf.dir(1, 0, 0), [0, dz], [dy, dz], [dy, 0], [0, 0], sideCol, emis);
      // -X (Stern-facing)
      this.pushQuad(sideMat, p000, p010, p011, p001, xf.dir(-1, 0, 0), [0, dz], [dy, dz], [dy, 0], [0, 0], sideCol, emis);
    }

    // Multi-station tapered naval ship hull with red anti-fouling lower keel, white waterline stripe, flared upper hull, gunwale & recessed deck!
    _pushCurvedHull3D(xf, stations, opts = {}) {
      const redCol = opts.redCol || [0.64, 0.16, 0.14];
      const stripeCol = opts.stripeCol || [0.92, 0.93, 0.95];
      const upperMat = opts.upperMat || 'surf_rust_hull';
      const upperCol = opts.upperCol || [0.30, 0.36, 0.44];
      const deckMat = opts.deckMat || 'wood_pier';
      const deckCol = opts.deckCol || [0.76, 0.66, 0.56];
      const railCol = opts.railCol || [0.86, 0.88, 0.91];
      const uvS = 1 / (opts.uvScale || 72);

      for (let i = 0; i < stations.length - 1; i++) {
        const A = stations[i], B = stations[i + 1];
        const u0 = A.x * uvS, u1 = B.x * uvS;
        for (const side of [-1, 1]) {
          const nSide = xf.dir(0, side, 0.18);
          const nLow = xf.dir(0, side, -0.35);
          // 1) Red anti-fouling lower hull (keel -> chine)
          const kA = xf.pt(A.x, side * A.keelB, A.keelZ), kB = xf.pt(B.x, side * B.keelB, B.keelZ);
          const cA = xf.pt(A.x, side * A.halfB, A.chineZ), cB = xf.pt(B.x, side * B.halfB, B.chineZ);
          if (side > 0) this.pushQuad('surf_rust_hull', kA, kB, cB, cA, nLow, [u0, 0.5], [u1, 0.5], [u1, 0], [u0, 0], redCol);
          else          this.pushQuad('surf_rust_hull', kB, kA, cA, cB, nLow, [u1, 0.5], [u0, 0.5], [u0, 0], [u1, 0], redCol);
          // 2) Crisp White Boot-Top Waterline Stripe
          const wA = xf.pt(A.x, side * (A.halfB + 0.6), A.chineZ + (A.deckZ - A.chineZ) * 0.22);
          const wB = xf.pt(B.x, side * (B.halfB + 0.6), B.chineZ + (B.deckZ - B.chineZ) * 0.22);
          if (side > 0) this.pushQuad('white', cA, cB, wB, wA, nSide, [0, 0], [1, 0], [1, 1], [0, 1], stripeCol);
          else          this.pushQuad('white', cB, cA, wA, wB, nSide, [0, 0], [1, 0], [1, 1], [0, 1], stripeCol);
          // 3) Upper Freeboard Hull (waterline -> flared deck sheer)
          const dA = xf.pt(A.x, side * A.topB, A.deckZ), dB = xf.pt(B.x, side * B.topB, B.deckZ);
          if (side > 0) this.pushQuad(upperMat, wA, wB, dB, dA, nSide, [u0, 0.6], [u1, 0.6], [u1, 0], [u0, 0], upperCol);
          else          this.pushQuad(upperMat, wB, wA, dA, dB, nSide, [u1, 0.6], [u0, 0.6], [u0, 0], [u1, 0], upperCol);
          // 4) Flared Bulwark Gunwale Wall + Cap Rail
          const rA = xf.pt(A.x, side * A.topB, A.railZ), rB = xf.pt(B.x, side * B.topB, B.railZ);
          if (side > 0) this.pushQuad('white', dA, dB, rB, rA, nSide, [0, 0], [1, 0], [1, 1], [0, 1], railCol);
          else          this.pushQuad('white', dB, dA, rA, rB, nSide, [0, 0], [1, 0], [1, 1], [0, 1], railCol);
        }
        // Recessed Main Working Deck across ship width!
        const dlA = xf.pt(A.x, -A.topB * 0.94, A.deckZ), drA = xf.pt(A.x, A.topB * 0.94, A.deckZ);
        const dlB = xf.pt(B.x, -B.topB * 0.94, B.deckZ), drB = xf.pt(B.x, B.topB * 0.94, B.deckZ);
        this.pushQuad(deckMat, dlA, dlB, drB, drA, xf.dir(0, 0, 1), [u0, 0], [u1, 0], [u1, 1], [u0, 1], deckCol);
      }

      // Close solid transom stern (first station) unless it's a torn open midship fracture!
      const S0 = stations[0], SN = stations[stations.length - 1];
      if (opts.openEnd !== 'aft' && S0.topB > 2) {
        this.pushQuad(upperMat, xf.pt(S0.x, -S0.halfB, S0.chineZ), xf.pt(S0.x, S0.halfB, S0.chineZ), xf.pt(S0.x, S0.topB, S0.railZ), xf.pt(S0.x, -S0.topB, S0.railZ), xf.dir(-1, 0, 0), [0, 1], [1, 1], [1, 0], [0, 0], upperCol);
        this.pushQuad('surf_rust_hull', xf.pt(S0.x, -S0.keelB, S0.keelZ), xf.pt(S0.x, S0.keelB, S0.keelZ), xf.pt(S0.x, S0.halfB, S0.chineZ), xf.pt(S0.x, -S0.halfB, S0.chineZ), xf.dir(-1, 0, 0), [0, 1], [1, 1], [1, 0], [0, 0], redCol);
      }
      // Ruptured dark steel interior & jagged torn girders on split-in-half ends!
      const tornSt = opts.openEnd === 'aft' ? S0 : opts.openEnd === 'fwd' ? SN : null;
      if (tornSt) {
        const dirX = opts.openEnd === 'aft' ? -1 : 1;
        const sc = opts.girderScale || 1;
        // Dark hollow interior bulkhead wall recessed inside torn fracture
        this.pushQuad('surf_rust_hull',
          xf.pt(tornSt.x, -tornSt.halfB * 0.9, tornSt.keelZ + 2),
          xf.pt(tornSt.x, tornSt.halfB * 0.9, tornSt.keelZ + 2),
          xf.pt(tornSt.x, tornSt.topB * 0.9, tornSt.deckZ),
          xf.pt(tornSt.x, -tornSt.topB * 0.9, tornSt.deckZ),
          xf.dir(dirX, 0, 0), [0, 1], [1, 1], [1, 0], [0, 0], [0.16, 0.12, 0.11]
        );
        // Jagged twisted steel deck beams & snapped hull ribs jutting violently out of the break!
        for (let g = -2; g <= 2; g++) {
          const gy = g * tornSt.topB * 0.36;
          const gz = tornSt.chineZ + ((g + 3) % 3) * (tornSt.deckZ - tornSt.chineZ) * 0.38;
          const glen = (14 + ((g * 7 + 13) & 7) * 2.6) * sc;
          const p0 = xf.pt(tornSt.x, gy, gz);
          const p1 = xf.pt(tornSt.x + dirX * glen, gy + g * 2.4 * sc, gz + (g % 2 ? 4.5 : -3.5) * sc);
          this.taperedBeam3D(p0, p1, 2.4 * sc, 0.9 * sc, 'surf_rust_hull', [0.46, 0.28, 0.22], 4, 32);
        }
      }
    }

    // TRUE 3D Jagged Dark Volcanic Basalt Coastal Reef Outcrop (날카로운 해변 암초군!)
    _addReefRocks3D(u, v, zBase = -2.0, scale = 1.0, seed = 0.5) {
      const crags = [
        { du: 0, dv: 0, r0: 36, r1: 8, h: 48, tiltU: 8, tiltV: -5 },
        { du: -32, dv: 14, r0: 28, r1: 7, h: 34, tiltU: -10, tiltV: 6 },
        { du: 34, dv: -12, r0: 30, r1: 9, h: 39, tiltU: 12, tiltV: -6 },
        { du: 14, dv: 26, r0: 24, r1: 6, h: 27, tiltU: 5, tiltV: 9 },
        { du: -22, dv: -24, r0: 26, r1: 7, h: 31, tiltU: -8, tiltV: -8 }
      ];
      const ang = seed * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      // Low angular dark-slate coastal reef boulders hugging the sand/surf base (zero boxy rectangle!)
      for (let b = 0; b < 6; b++) {
        const ba = ang + (b / 6) * Math.PI * 2;
        const bx = Math.cos(ba) * 34 * scale, by = Math.sin(ba) * 26 * scale;
        this.taperedBeam3D([u + bx, v + by, zBase - 5], [u + bx * 0.9, v + by * 0.9, zBase + 11 * scale], 18 * scale, 9 * scale, 'surf_stone_urban', [0.24, 0.27, 0.32], 5, 48);
      }
      for (let i = 0; i < crags.length; i++) {
        const c = crags[i];
        const rx = (c.du * ca - c.dv * sa) * scale;
        const ry = (c.du * sa + c.dv * ca) * scale;
        const h = c.h * scale * (0.85 + ((seed * 17 + i * 0.31) % 0.32));
        // Wet dark basalt lower body + barnacle-gray sharp summit crag!
        this.taperedBeam3D(
          [u + rx, v + ry, zBase - 4],
          [u + rx + c.tiltU * scale * 0.55, v + ry + c.tiltV * scale * 0.55, zBase + h * 0.58],
          c.r0 * scale, c.r0 * 0.58 * scale, 'surf_stone_urban', [0.22, 0.25, 0.30], 5, 56
        );
        this.taperedBeam3D(
          [u + rx + c.tiltU * scale * 0.55, v + ry + c.tiltV * scale * 0.55, zBase + h * 0.54],
          [u + rx + c.tiltU * scale, v + ry + c.tiltV * scale, zBase + h],
          c.r0 * 0.56 * scale, c.r1 * scale, 'surf_stone_urban', [0.42, 0.45, 0.48], 5, 48
        );
      }
    }

    // TRUE 3D Realistic Beached Korean Coastal Fishing Trawler (실제 한국 연안 어선 — 곡선 선체·적색 선저·조타실·마스트·오징어 집어등!)
    _addBoat3D(u, v, zBase = 1.0, seed = 0.5) {
      const dir = ((seed || 0) % 1) > 0.5 ? 1 : -1;
      const yaw = (dir > 0 ? 0.14 : Math.PI - 0.14) + ((seed * 13.7) % 0.36 - 0.18);
      const roll = dir * 0.27; // Naturally heeled sideways onto the golden beach sand!
      const pitch = 0.08;
      const xf = this._makeShipXF(u, v, zBase + 1.2, yaw, pitch, roll);

      // Authentic multi-station curved fishing trawler hull (144u long!)
      const stations = [
        { x: -64, keelB: 8,  halfB: 16, topB: 19, keelZ: 0, chineZ: 8,  deckZ: 18, railZ: 24 },
        { x: -24, keelB: 10, halfB: 21, topB: 24, keelZ: -2, chineZ: 8, deckZ: 19, railZ: 25 },
        { x:  22, keelB: 8,  halfB: 19, topB: 23, keelZ: -1, chineZ: 9, deckZ: 21, railZ: 27 },
        { x:  52, keelB: 3,  halfB: 10, topB: 14, keelZ: 2, chineZ: 12, deckZ: 24, railZ: 31 },
        { x:  74, keelB: 0.6,halfB: 1.5,topB: 2.5,keelZ: 8, chineZ: 17, deckZ: 28, railZ: 35 }
      ];
      this._pushCurvedHull3D(xf, stations, {
        redCol: [0.68, 0.17, 0.15],
        stripeCol: [0.95, 0.96, 0.98],
        upperMat: 'surf_hotel_facade',
        upperCol: [0.88, 0.91, 0.95],
        deckMat: 'wood_pier',
        deckCol: [0.76, 0.64, 0.50],
        railCol: [0.16, 0.44, 0.74]
      });

      // Black rubber bumper tires hanging along starboard & port gunwales
      for (const tx of [-38, -10, 18]) {
        this._pushTiltedBox(xf, tx - 3.5, tx + 3.5, 22.5, 25.5, 13, 21, 'white', 'white', [0.14, 0.15, 0.18], [0.10, 0.11, 0.14], 16);
      }
      // Deck fishing crates (bright blue Korean seafood fish-boxes + orange coiled buoy/net drum!)
      this._pushTiltedBox(xf, 6, 22, -13, 4, 19, 27, 'white', 'white', [0.16, 0.52, 0.86], [0.12, 0.42, 0.74], 24);
      this._pushTiltedBox(xf, 26, 38, -9, 9, 19, 26, 'white', 'white', [0.92, 0.44, 0.16], [0.78, 0.34, 0.12], 24);

      // Detailed Aft Korean Trawler Wheelhouse Cabin (조타실 + 경사 전면창 + 차양 + 지붕 레이더!)
      this._pushTiltedBox(xf, -48, -14, -14, 14, 19, 44, 'surf_hotel_facade', 'surf_hotel_facade', [0.92, 0.94, 0.96], [0.86, 0.89, 0.93], 48);
      // Dark tinted panoramic wheelhouse wrap windows!
      this._pushTiltedBox(xf, -15, -13, -12, 12, 31, 40, 'white', 'white', [0.12, 0.24, 0.34], [0.16, 0.34, 0.46], 24);
      this._pushTiltedBox(xf, -44, -18, 13.5, 14.8, 31, 40, 'white', 'white', [0.12, 0.24, 0.34], [0.16, 0.34, 0.46], 24);
      // Marine-blue wheelhouse roof visor + white radar radome + red/green nav lamps
      this._pushTiltedBox(xf, -51, -10, -16, 16, 43, 47, 'white', 'white', [0.15, 0.44, 0.74], [0.12, 0.34, 0.62], 32);
      this._pushTiltedBox(xf, -34, -24, -5, 5, 47, 54, 'white', 'white', [0.95, 0.96, 0.98], [0.82, 0.86, 0.90], 16);
      // Steel A-Frame Fishing Mast + Angled Derrick Boom + Overhead Korean Squid-Jigging Lamp Rack (오징어 집어등)!
      this.taperedBeam3D(xf.pt(-14, -12, 44), xf.pt(-10, 0, 74), 2.0, 1.3, 'white', [0.82, 0.86, 0.90], 4, 24);
      this.taperedBeam3D(xf.pt(-14,  12, 44), xf.pt(-10, 0, 74), 2.0, 1.3, 'white', [0.82, 0.86, 0.90], 4, 24);
      this.taperedBeam3D(xf.pt(-10, 0, 56), xf.pt(44, 2, 62), 1.8, 1.1, 'white', [0.76, 0.80, 0.86], 4, 24);
      // Iconic white bulb array strung along the fishing boom!
      for (const lx of [2, 16, 30, 42]) {
        const lp = xf.pt(lx, 0, 58);
        this.box3D(lp[0] - 2.2, lp[0] + 2.2, lp[1] - 2.2, lp[1] + 2.2, lp[2] - 2, lp[2] + 2.5, 'white', 'white', [1.0, 0.96, 0.82], [1.0, 0.92, 0.72], 16, 0.55);
      }
      // Rusting aft exhaust stack
      this.taperedBeam3D(xf.pt(-50, 0, 34), xf.pt(-54, 0, 58), 4.0, 3.2, 'surf_rust_hull', [0.68, 0.34, 0.24], 5, 24);
    }

    // TRUE 3D SPLIT-IN-HALF REEF-IMPALED SHIPWRECK (반으로 갈라져 암초에 박힌 난파선!)
    _addSplitReefWreck3D(u, v, zBase = 0.6, seed = 0.5) {
      const dir = ((seed || 0) % 1) > 0.5 ? 1 : -1;
      const baseYaw = (dir > 0 ? 0.18 : Math.PI - 0.18) + ((seed * 9.3) % 0.32 - 0.16);

      // 1) Jagged Dark Volcanic Basalt Reef Spire impaling the snapped hull straight amidships!
      this._addReefRocks3D(u, v - 4, zBase - 2, 1.18, seed);

      // 2) TORN FORWARD BOW HALF — Pitched dramatically skyward (+23 deg!) & heeled onto the jagged reef!
      const bOffU = Math.cos(baseYaw) * 58, bOffV = Math.sin(baseYaw) * 58;
      const xfBow = this._makeShipXF(u + bOffU, v + bOffV, zBase + 16, baseYaw - 0.14 * dir, 0.38, -0.30 * dir);
      const bowStations = [
        { x: -34, keelB: 10, halfB: 22, topB: 26, keelZ: -2, chineZ: 9,  deckZ: 22, railZ: 29 },
        { x:  10, keelB: 8,  halfB: 20, topB: 25, keelZ: -1, chineZ: 10, deckZ: 24, railZ: 31 },
        { x:  44, keelB: 3,  halfB: 11, topB: 16, keelZ: 3,  chineZ: 14, deckZ: 27, railZ: 35 },
        { x:  68, keelB: 0.6,halfB: 1.8,topB: 3.0,keelZ: 10, chineZ: 20, deckZ: 31, railZ: 39 }
      ];
      this._pushCurvedHull3D(xfBow, bowStations, {
        redCol: [0.64, 0.15, 0.13],
        stripeCol: [0.88, 0.88, 0.86],
        upperMat: 'surf_rust_hull',
        upperCol: [0.36, 0.40, 0.46],
        deckMat: 'surf_rust_hull',
        deckCol: [0.52, 0.42, 0.34],
        railCol: [0.76, 0.68, 0.60],
        openEnd: 'aft',
        girderScale: 1.1
      });
      // Forecastle winch + dangling anchor chain dropping from raised bow onto the sand!
      this._pushTiltedBox(xfBow, 24, 42, -9, 9, 24, 33, 'surf_rust_hull', 'surf_rust_hull', [0.44, 0.32, 0.26], [0.32, 0.24, 0.20], 32);
      this.taperedBeam3D(xfBow.pt(56, 8, 22), [u + bOffU + Math.cos(baseYaw) * 52, v + bOffV + Math.sin(baseYaw) * 52 + 12, zBase + 1], 1.8, 1.8, 'white', [0.22, 0.22, 0.24], 4, 24);
      // Bent forward cargo mast sticking out at an eerie angle
      this.taperedBeam3D(xfBow.pt(-8, 0, 22), xfBow.pt(14, -8 * dir, 66), 2.5, 1.2, 'surf_rust_hull', [0.64, 0.48, 0.38], 4, 24);

      // 3) SUNKEN TORN STERN HALF — Broken off at an opposite 28-deg yaw & heeled heavily in the surf!
      const sOffU = -Math.cos(baseYaw) * 68, sOffV = -Math.sin(baseYaw) * 68 + 14;
      const xfStern = this._makeShipXF(u + sOffU, v + sOffV, zBase + 2, baseYaw + 0.42 * dir, -0.18, 0.32 * dir);
      const sternStations = [
        { x: -58, keelB: 9,  halfB: 18, topB: 22, keelZ: 0,  chineZ: 9,  deckZ: 21, railZ: 27 },
        { x: -20, keelB: 11, halfB: 23, topB: 27, keelZ: -2, chineZ: 9,  deckZ: 22, railZ: 28 },
        { x:  24, keelB: 10, halfB: 22, topB: 26, keelZ: -2, chineZ: 9,  deckZ: 22, railZ: 28 }
      ];
      this._pushCurvedHull3D(xfStern, sternStations, {
        redCol: [0.62, 0.15, 0.13],
        stripeCol: [0.85, 0.85, 0.84],
        upperMat: 'surf_rust_hull',
        upperCol: [0.34, 0.38, 0.44],
        deckMat: 'wood_pier',
        deckCol: [0.56, 0.46, 0.38],
        railCol: [0.72, 0.66, 0.60],
        openEnd: 'fwd',
        girderScale: 1.15
      });
      // Cracked rusted wheelhouse superstructure + sloped red-banded smokestack funnel + bent mast!
      this._pushTiltedBox(xfStern, -46, -8, -16, 16, 22, 48, 'surf_timber_plaster', 'surf_timber_plaster', [0.84, 0.80, 0.74], [0.76, 0.72, 0.66], 52);
      this._pushTiltedBox(xfStern, -10, -7, -13, 13, 34, 43, 'white', 'white', [0.10, 0.16, 0.22], [0.14, 0.24, 0.32], 24);
      this._pushTiltedBox(xfStern, -48, -6, -18, 18, 47, 51, 'surf_rust_hull', 'surf_rust_hull', [0.56, 0.36, 0.28], [0.46, 0.28, 0.22], 32);
      // Sloped maritime funnel stack (red/black)
      this.taperedBeam3D(xfStern.pt(-34, 0, 48), xfStern.pt(-42, 0, 72), 8.5, 6.2, 'surf_shingle_terracotta', [0.82, 0.28, 0.22], 6, 32);
      this.taperedBeam3D(xfStern.pt(-42, 0, 70), xfStern.pt(-44, 0, 77), 6.2, 5.4, 'white', [0.14, 0.16, 0.20], 6, 16);
      // Scattered splintered timber debris on the sand beside the reef
      this.box3D(u - 34, u - 8, v + 34, v + 42, zBase, zBase + 3, 'wood_pier', 'surf_wood_siding', [0.64, 0.50, 0.38], [0.50, 0.38, 0.28], 32);
      this.box3D(u + 18, u + 48, v + 28, v + 35, zBase, zBase + 3, 'wood_pier', 'surf_wood_siding', [0.60, 0.46, 0.34], [0.46, 0.34, 0.26], 32);
    }

    // TRUE 3D BUSAN INTERNATIONAL ROCK FESTIVAL — 'GREEN STAGE' CONCERT VENUE ON WEST BEACH!
    _buildRockStage3D(b, time) {
      const u = b.u, v = b.v;
      const trussCol = [0.66, 0.72, 0.82];
      const darkSteel = [0.14, 0.16, 0.22];
      const deckTop = [0.18, 0.20, 0.26];
      const roofCol = [0.16, 0.20, 0.30];

      // 1) Broad ground shadow + Matte-Black Elevated Festival Main Stage Deck (z=0..32)
      this.buildingShadow(u - 480, u + 480, v - 140, v + 140, 225);
      this.box3D(u - 285, u + 285, v - 115, v + 108, 0, 32, 'concrete', 'surf_stone_urban', deckTop, darkSteel, 96);
      // Glowing magenta-cyan front stage apron LED trim + front floor monitor wedge speakers!
      this.groundRect('white', u - 282, v + 104, u + 282, v + 111, 32.5, 32, [0.45, 0.88, 1.0], 1.15);
      for (let mx = -210; mx <= 210; mx += 70) {
        this.box3D(u + mx - 16, u + mx + 16, v + 86, v + 102, 32, 41, 'white', 'white', [0.16, 0.18, 0.24], [0.12, 0.14, 0.20], 24);
      }
      // On-stage drum riser, twin guitar amp stacks & spotlight floor uplights!
      this.box3D(u - 52, u + 52, v - 16, v + 32, 32, 44, 'white', 'white', [0.22, 0.24, 0.32], [0.14, 0.16, 0.22], 32);
      this.box3D(u - 160, u - 116, v - 8, v + 22, 32, 68, 'white', 'white', [0.16, 0.16, 0.20], [0.22, 0.20, 0.24], 24);
      this.box3D(u + 116, u + 160, v - 8, v + 22, 32, 68, 'white', 'white', [0.16, 0.16, 0.20], [0.22, 0.20, 0.24], 24);

      // Helper for 3D Cross-Braced Aluminum Festival Truss Tower Pillar!
      const trussTower = (tu, tv, z0, z1, hw = 16) => {
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          this.taperedBeam3D([tu + sx * hw, tv + sy * hw, z0], [tu + sx * hw, tv + sy * hw, z1], 3.0, 2.8, 'white', trussCol, 4, 32);
        }
        for (let z = z0; z < z1 - 12; z += 36) {
          const zN = Math.min(z1, z + 36);
          // Front & side diagonal X-bracing bars (authentic aluminum concert rigging!)
          this.taperedBeam3D([tu - hw, tv + hw, z], [tu + hw, tv + hw, zN], 1.7, 1.7, 'white', trussCol, 4, 24);
          this.taperedBeam3D([tu + hw, tv + hw, z], [tu - hw, tv + hw, zN], 1.7, 1.7, 'white', trussCol, 4, 24);
          this.taperedBeam3D([tu + hw, tv - hw, z], [tu + hw, tv + hw, zN], 1.5, 1.5, 'white', trussCol, 4, 24);
          this.taperedBeam3D([tu - hw, tv - hw, z], [tu - hw, tv + hw, zN], 1.5, 1.5, 'white', trussCol, 4, 24);
        }
      };

      // 2) Four Colossal Main Stage Aluminum Truss Pillars + Overhead Rigging Truss Grid!
      trussTower(u - 256, v + 88, 32, 206, 17);
      trussTower(u + 256, v + 88, 32, 206, 17);
      trussTower(u - 256, v - 92, 32, 206, 16);
      trussTower(u + 256, v - 92, 32, 206, 16);
      // Horizontal overhead front & side rigging box trusses
      this.box3D(u - 274, u + 274, v + 72, v + 104, 194, 208, 'white', 'white', trussCol, [0.50, 0.56, 0.66], 48);
      this.box3D(u - 274, u + 274, v - 104, v - 76, 194, 208, 'white', 'white', trussCol, [0.50, 0.56, 0.66], 48);

      // 3) Sweeping Pitched Festival Canopy Gable Roof (matching the real Busan Green Stage roof silhouette!)
      this.gableRoof3D(u - 282, u + 282, v - 114, v + 112, 204, 250, 'surf_stone_urban', 'surf_stone_urban', roofCol, [0.12, 0.14, 0.22]);

      // 4) GIANT GLOWING CENTER CONCERT LED SCREEN + 'GREEN STAGE' HEADER & CRIMSON STROBE RIG!
      const pulse = 0.92 + 0.14 * Math.sin(time * 5.2);
      // Solid dark rear backdrop wall behind main LED screen
      this.box3D(u - 235, u + 235, v - 82, v - 64, 32, 200, 'white', 'white', darkSteel, darkSteel, 64);
      // Massive Electric Sapphire-Violet Center LED Screen (facing audience +V!)
      this.pushQuad('sign_stage_main_led',
        [u - 178, v - 58, 38], [u + 178, v - 58, 38], [u + 178, v - 58, 150], [u - 178, v - 58, 150],
        [0, 1, 0], [0, 1], [1, 1], [1, 0], [0, 0], [1, 1, 1], 1.15 * pulse
      );
      // Iconic Top 'BUSAN ROCK FESTIVAL · GREEN STAGE' Header + Red/Pink Strobe Light Matrix!
      this.pushQuad('sign_stage_header',
        [u - 238, v + 106, 148], [u + 238, v + 106, 148], [u + 238, v + 106, 206], [u - 238, v + 106, 206],
        [0, 1, 0], [0, 1], [1, 1], [1, 0], [0, 0], [1, 1, 1], 1.25 * pulse
      );

      // 5) TWIN SUSPENDED BLACK LINE-ARRAY CONCERT SPEAKER STACKS + FLANKING WING JUMBOTRON LED SCREENS!
      for (const side of [-1, 1]) {
        const spkU = u + side * 290;
        // Black curved Line-Array Speaker Stack hung from outer cantilever truss!
        this.taperedBeam3D([u + side * 256, v + 88, 198], [spkU + side * 22, v + 88, 198], 4.5, 4.0, 'white', trussCol, 4, 24);
        for (let k = 0; k < 5; k++) {
          this.box3D(spkU - 14, spkU + 14, v + 72 - k * 2, v + 94 - k * 2, 162 - k * 14, 173 - k * 14, 'white', 'white', [0.10, 0.12, 0.16], [0.08, 0.10, 0.14], 24);
        }
        // Flanking Wing Truss Support Towers & Raised Jumbotron Side LED Screen (matching real Green Stage photo!)
        const wCenter = u + side * 405;
        trussTower(wCenter - 86, v + 32, 0, 134, 11);
        trussTower(wCenter + 86, v + 32, 0, 134, 11);
        // Dark speaker/screen substructure + bright green-header live concert Jumbotron LED!
        this.box3D(wCenter - 84, wCenter + 84, v + 16, v + 34, 0, 38, 'white', 'white', darkSteel, darkSteel, 48);
        this.box3D(wCenter - 86, wCenter + 86, v + 18, v + 36, 38, 126, 'white', 'white', darkSteel, darkSteel, 48);
        this.pushQuad('sign_stage_side_led',
          [wCenter - 82, v + 38, 42], [wCenter + 82, v + 38, 42], [wCenter + 82, v + 38, 122], [wCenter - 82, v + 38, 122],
          [0, 1, 0], [0, 1], [1, 1], [1, 0], [0, 0], [1, 1, 1], 1.05 * pulse
        );
        // Outer audio delay speaker tower beyond side screen
        trussTower(u + side * 525, v + 44, 0, 146, 10);
      }

      // 6) GLOWING MOVING-HEAD STAGE SPOTLIGHT RIGS & FLOOR WASH POOLS (crisp HDR concert glow without opaque solid poles blocking the LED wall!)
      const podCols = [
        [0.46, 0.90, 1.0],
        [1.0, 0.36, 0.86],
        [0.88, 0.96, 1.0],
        [0.42, 1.0, 0.82]
      ];
      for (let i = 0; i < 8; i++) {
        const px = u - 210 + i * 60;
        const pCol = podCols[i % podCols.length];
        const flk = 0.72 + 0.38 * Math.sin(time * 7.5 + i * 1.15);
        // Overhead truss moving-head fixture pod glowing brightly right below the GREEN STAGE header!
        this.box3D(px - 7, px + 7, v + 94, v + 106, 138, 147, 'white', 'white', pCol, pCol, 16, 1.75 * flk);
        // Matching stage floor footlight LED bar right along the stage front apron
        this.box3D(px - 10, px + 10, v + 104, v + 112, 32, 37, 'white', 'white', pCol, pCol, 16, 1.45 * flk);
      }
      // Subtle glowing concert light-wash border accent along the wing screen bottoms
      for (const side of [-1, 1]) {
        const wc = u + side * 405;
        const flk = 0.78 + 0.25 * Math.sin(time * 6.0 + side * 1.4);
        this.box3D(wc - 82, wc + 82, v + 34, v + 40, 36, 41, 'white', 'white', [0.36, 0.92, 1.0], [0.36, 0.92, 1.0], 24, 1.35 * flk);
      }

      // 7) FESTIVAL PLAZA INFRASTRUCTURE (Front Barriers, Glowing Pink Central Crowd Aisle, Backstage Tents & White Broadcast Trucks!)
      // Front-of-stage steel crash barriers flanking the stage apron (wide open center for boss & VIP crate!)
      for (const bx0 of [-320, 140]) {
        this.box3D(u + bx0, u + bx0 + 180, v + 148, v + 156, 0, 18, 'white', 'white', [0.76, 0.80, 0.86], [0.54, 0.58, 0.64], 32);
      }
      // Iconic Central Illuminated Pink-Magenta Crowd Walkway Aisle running south (exact visual nod to the photo!)
      this.groundRect('white', u - 18, v + 152, u + 18, v + 620, 1.45, 32, [0.22, 0.16, 0.28]);
      this.groundRect('white', u - 5, v + 156, u + 5, v + 616, 1.58, 32, [1.0, 0.48, 0.78], 0.95);
      // Flanking Black Backstage Crew Canopy Tents + Twin White Broadcast / Stage Equipment Box Trucks!
      for (const side of [-1, 1]) {
        const tU = u + side * 595;
        this.box3D(tU - 48, tU + 48, v + 68, v + 132, 0, 34, 'white', 'white', [0.14, 0.16, 0.22], [0.10, 0.12, 0.18], 32);
        this.gableRoof3D(tU - 52, tU + 52, v + 64, v + 136, 33, 52, 'white', 'white', [0.18, 0.20, 0.26], [0.14, 0.16, 0.20]);
        // White Festival Equipment / Broadcast Box Truck parked right behind crew tents (matching reference photo!)
        const trU = u + side * 710;
        this.box3D(trU - 58, trU + 36, v + 64, v + 112, 10, 56, 'surf_hotel_facade', 'surf_hotel_facade', [0.94, 0.95, 0.97], [0.88, 0.90, 0.94], 48);
        this.box3D(trU + 36, trU + 64, v + 68, v + 108, 10, 44, 'white', 'white', [0.90, 0.92, 0.96], [0.80, 0.84, 0.88], 32);
        this.box3D(trU - 52, trU + 60, v + 68, v + 108, 0, 11, 'white', 'white', [0.16, 0.18, 0.22], [0.12, 0.14, 0.18], 24);
      }
      // FOH Sound/Lighting Mixing Console Tent off to the south-east side (keeps main combat plaza spacious!)
      const fohU = u + 265, fohV = v + 520;
      this.box3D(fohU - 44, fohU + 44, fohV - 30, fohV + 30, 0, 38, 'white', 'white', [0.16, 0.18, 0.24], [0.12, 0.14, 0.20], 32);
      this.box3D(fohU - 32, fohU + 32, fohV - 14, fohV + 12, 12, 24, 'white', 'white', [0.36, 0.84, 1.0], [0.24, 0.56, 0.86], 24, 0.85);
      this.gableRoof3D(fohU - 48, fohU + 48, fohV - 34, fohV + 34, 37, 56, 'white', 'white', [0.22, 0.24, 0.32], [0.16, 0.18, 0.24]);
    }

    // Raised 3D Korean Pedestrian Sidewalk Helper (한국 보도블록 인도 + 화강암 연석 + 노란 점자블록!)
    sidewalkBlock3D(u0, u1, v0, v1, zRoad = 1.2, zTop = 4.2, stripW = 68, openInterior = false) {
      if (u1 - u0 < 24 || v1 - v0 < 24) return;
      const curbCol = [0.76, 0.78, 0.81], curbSide = [0.56, 0.59, 0.64];
      const tacCol = [0.92, 0.78, 0.22]; // Iconic South Korean yellow Braille tactile guide paving!
      const sw = Math.min(stripW, (u1 - u0) * 0.48, (v1 - v0) * 0.48);

      if (!openInterior) {
        // Solid raised city-block Korean sidewalk slab with 3D granite vertical curbstone walls!
        this.box3D(u0, u1, v0, v1, zRoad, zTop, 'kr_sidewalk', 'surf_stone_urban', [1, 1, 1], curbSide, 84);
      } else {
        // Open-courtyard 4-sided raised sidewalk frame (keeps interior coastal dune grass visible!)
        this.box3D(u0, u1, v0, v0 + sw, zRoad, zTop, 'kr_sidewalk', 'surf_stone_urban', [1, 1, 1], curbSide, 84);
        this.box3D(u0, u1, v1 - sw, v1, zRoad, zTop, 'kr_sidewalk', 'surf_stone_urban', [1, 1, 1], curbSide, 84);
        this.box3D(u0, u0 + sw, v0 + sw, v1 - sw, zRoad, zTop, 'kr_sidewalk', 'surf_stone_urban', [1, 1, 1], curbSide, 84);
        this.box3D(u1 - sw, u1, v0 + sw, v1 - sw, zRoad, zTop, 'kr_sidewalk', 'surf_stone_urban', [1, 1, 1], curbSide, 84);
      }
      // Crisp 7u light-gray granite curb coping border along all 4 road edges
      const cw = 7;
      this.groundRect('white', u0, v0, u1, v0 + cw, zTop + 0.12, 32, curbCol);
      this.groundRect('white', u0, v1 - cw, u1, v1, zTop + 0.12, 32, curbCol);
      this.groundRect('white', u0, v0 + cw, u0 + cw, v1 - cw, zTop + 0.12, 32, curbCol);
      this.groundRect('white', u1 - cw, v0 + cw, u1, v1 - cw, zTop + 0.12, 32, curbCol);
      // Iconic Korean Yellow Tactile Guide Paving Strip (노란 점자블록) inset 13u from curb!
      if (u1 - u0 > 80 && v1 - v0 > 80) {
        const ti = 13, tw = 5;
        this.groundRect('white', u0 + ti, v0 + ti, u1 - ti, v0 + ti + tw, zTop + 0.16, 32, tacCol);
        this.groundRect('white', u0 + ti, v1 - ti - tw, u1 - ti, v1 - ti, zTop + 0.16, 32, tacCol);
        this.groundRect('white', u0 + ti, v0 + ti + tw, u0 + ti + tw, v1 - ti - tw, zTop + 0.16, 32, tacCol);
        this.groundRect('white', u1 - ti - tw, v0 + ti + tw, u1 - ti, v1 - ti - tw, zTop + 0.16, 32, tacCol);
      }
    }

    _addDioramaBillboard(p, time = 0, baseZ = 1.0) {
      const pu = (p.x - p.y) * S, pv = (p.x + p.y) * S;
      const flip = ((p.seed || 0) % 1) > 0.5;
      switch (p.kind) {
        // TRUE 3D Architectural & Coastal Props (no flat cardboard cutouts!)
        case 'tetrapod':        this._addTetrapod3D(pu, pv, Math.min(1.0, baseZ), p.seed || 0.5, 1.08); break;
        case 'lifeguard':       this._addLifeguard3D(pu, pv, Math.min(1.0, baseZ), p.seed || 0.5, time); break;
        case 'pocha_tent':      this._addPochaTent3D(pu, pv, baseZ, p.seed || 0.5); break;
        case 'fish_tank_stall': this._addFishTank3D(pu, pv, baseZ, p.seed || 0.5); break;
        case 'boat':            this._addBoat3D(pu, pv, Math.min(1.2, baseZ), p.seed || 0.5); break;
        case 'reef_wreck':      this._addSplitReefWreck3D(pu, pv, 0.7, p.seed || 0.5); break;
        // Crisp Octopath HD-2D Upright Pixel Billboards (foliage, poles, tables, small props)
        case 'lamp':            this.addBillboard('spr_lamp', pu, pv, baseZ, 38, 90, false, 1.0); break;
        case 'pole_working':    this.addBillboard('spr_pole_working', pu, pv, baseZ, 56, 142, false, 0.92); break;
        case 'pole_broken':     this.addBillboard('spr_pole_broken', pu, pv, baseZ, 74, 136, false, 1.10); break;
        case 'pocha_table':     this.addBillboard('spr_pocha_table', pu, pv, baseZ + 0.5, 62, 46, flip, 0); break;
        case 'kr_stand_sign':   this.addBillboard('spr_kr_stand_sign', pu, pv, baseZ + 0.5, 36, 62, false, 1.05); break;
        case 'parasol':         this.addBillboard('spr_parasol', pu, pv, 1.4, 66, 70, false, 0); break;
        case 'bench':           this.addBillboard('spr_bench', pu, pv, baseZ + 0.5, 54, 36, false, 0); break;
        case 'signpost':        this.addBillboard('spr_signpost', pu, pv, baseZ + 0.5, 42, 66, false, 0); break;
        case 'palm': {
          const sc = 1.04 + ((p.seed || 0.5) % 1) * 0.36;
          this.addBillboard('spr_palm', pu, pv, baseZ, Math.round(104 * sc), Math.round(152 * sc), flip, 0);
          break;
        }
        case 'surfboard':       this.addBillboard('spr_surfboard', pu, pv, 1.2, 36, 62, flip, 0); break;
        case 'lounger':         this.addBillboard('spr_lounger', pu, pv, 1.2, 54, 32, flip, 0); break;
        case 'buoy_rack':       this.addBillboard('spr_buoy_rack', pu, pv, 1.2, 58, 46, flip, 0); break;
        case 'jersey_barrier':  this.addBillboard('spr_jersey_barrier', pu, pv, 1.4, 68, 38, false, 0); break;
        case 'sandbag':         this.addBillboard('spr_sandbag', pu, pv, 1.4, 66, 36, flip, 0); break;
        case 'roadblock':       this.addBillboard('spr_roadblock', pu, pv, 1.4, 68, 44, false, 0.95); break;
        case 'cone':            this.addBillboard('spr_cone', pu, pv, 1.4, 26, 32, false, 0); break;
        case 'oil_drum':        this.addBillboard('spr_oil_drum', pu, pv, 1.4, 36, 44, false, 0); break;
        case 'tire_stack':      this.addBillboard('spr_tire_stack', pu, pv, 1.4, 44, 36, flip, 0); break;
        case 'wood_pallet':     this.addBillboard('spr_wood_pallet', pu, pv, 1.4, 58, 44, flip, 0); break;
        default: {
          const sc = 1.08 + ((p.seed || 0.5) % 1) * 0.48;
          const spr = p.variant === 'pine' ? 'spr_pine' : p.variant === 'autumn' ? 'spr_autumn' : 'spr_oak';
          this.addBillboard(spr, pu, pv, baseZ, Math.round(78 * sc), Math.round(102 * sc), false, 0);
        }
      }
    }

    // Authentic South Korean KEPCO (한전) Overhead Power Lines:
    // - Connects poles strictly in linear order along the SAME single-side road curb (`lineId`) — zero random diagonal road crisscross!
    // - Whisper-thin realistic hairline thickness (0.58-0.78 world units) so wires enrich atmosphere without obstructing gameplay!
    // - 3-phase high-voltage upper wires + lower telecom/fiber bundle + delicate same-side building service drops + swaying broken-pole strands!
    _buildPowerLines3D(scene, time) {
      const poles = scene.utilityPoles;
      if (!poles || !poles.length) return;
      const bldgs = scene.cityStructures || [];

      const pushWire3D = (pA, pB, sag, thickness = 0.72, col = [0.14, 0.16, 0.21], segs = 8) => {
        const du = pB[0] - pA[0], dv = pB[1] - pA[1];
        const len2 = Math.hypot(du, dv) || 1;
        const nx = (-dv / len2) * (thickness * 0.52);
        const ny = (du / len2) * (thickness * 0.52);
        const hz = thickness * 0.55;
        let prev = pA;
        for (let i = 1; i <= segs; i++) {
          const t = i / segs;
          const cur = [
            pA[0] + du * t,
            pA[1] + dv * t,
            pA[2] + (pB[2] - pA[2]) * t - sag * Math.sin(t * Math.PI)
          ];
          this.pushQuad('white',
            [prev[0] - nx, prev[1] - ny, prev[2] - hz],
            [prev[0] + nx, prev[1] + ny, prev[2] + hz],
            [cur[0]  + nx, cur[1]  + ny, cur[2]  + hz],
            [cur[0]  - nx, cur[1]  - ny, cur[2]  - hz],
            [0, 0.35, 0.93], [0, 0], [1, 0], [1, 1], [0, 1], col, 0
          );
          prev = cur;
        }
      };

      const poleAnchor = p => p.broken
        ? [p.u + (p.leanU || 20), p.v + (p.leanV || 5), (p.h || 124) - 10]
        : [p.u, p.v, (p.h || 140) - 14];

      // 1) Group utility poles strictly by their KEPCO curb line (`lineId`) & wire consecutive poles neatly along the street!
      const byLine = Object.create(null);
      for (const p of poles) {
        const lid = p.lineId || 'misc';
        (byLine[lid] ||= []).push(p);
      }
      for (const lid of Object.keys(byLine)) {
        const list = byLine[lid];
        list.sort((a, b) => (a.order ?? a.u) - (b.order ?? b.u));
        for (let i = 0; i < list.length - 1; i++) {
          const a = list[i], b = list[i + 1];
          const d = Math.hypot(b.u - a.u, b.v - a.v);
          if (d < 80 || d > 1080) continue;
          const ancA = poleAnchor(a), ancB = poleAnchor(b);
          const isBrokenSpan = a.broken || b.broken;
          const isEW = a.axis === 'ew';
          // Crossarm perpendicular spread vector (so 3-phase wires run neatly parallel along the road!)
          const px = isEW ? 0 : 1, py = isEW ? 1 : 0;
          const hvSag = Math.min(44, d * (isBrokenSpan ? 0.068 : 0.026));
          const comSag = Math.min(58, d * (isBrokenSpan ? 0.092 : 0.042));

          // Korean 3-Phase High-Voltage Upper Wires (특고압 3선, crisp ultra-thin hairline!)
          for (const off of [-11, 0, 11]) {
            pushWire3D(
              [ancA[0] + px * off, ancA[1] + py * off, ancA[2]],
              [ancB[0] + px * off, ancB[1] + py * off, ancB[2]],
              hvSag, 0.72, [0.13, 0.15, 0.20], 7
            );
          }
          // Korean Lower Telecom / Fiber Cable Bundle (통신선, slightly lower & gentler droop)
          pushWire3D(
            [ancA[0] - px * 4, ancA[1] - py * 4, ancA[2] - 18],
            [ancB[0] - px * 4, ancB[1] - py * 4, ancB[2] - 18],
            comSag, 0.64, [0.16, 0.18, 0.22], 7
          );
          if (isBrokenSpan) {
            // One extra sagging tangled telecom wire ONLY on damaged spans!
            pushWire3D(
              [ancA[0] + px * 6, ancA[1] + py * 6, ancA[2] - 20],
              [ancB[0] - px * 6, ancB[1] - py * 6, ancB[2] - 15],
              comSag * 1.28, 0.58, [0.15, 0.17, 0.21], 7
            );
          }
        }
      }

      // 2) Delicate Building Service Drops (인입선) into the adjacent building directly behind the curb + Broken Pole Sparks!
      for (const a of poles) {
        const ancA = poleAnchor(a);
        // Find the single closest building immediately adjacent on the sidewalk side (<= 300u, never crossing a wide road!)
        let bestB = null, bestD = 300, bestPt = null;
        for (let j = 0; j < bldgs.length; j++) {
          const b = bldgs[j];
          if (!b || b.kind === 'department_store' || b.kind === 'shipwreck_3d') continue;
          const bu = b.u, bv = b.v, hu = b.halfU || 90, hv = b.halfV || 80;
          const nearU = Math.max(bu - hu, Math.min(bu + hu, a.u));
          const nearV = Math.max(bv - hv, Math.min(bv + hv, a.v));
          const dB = Math.hypot(nearU - a.u, nearV - a.v);
          if (dB > 25 && dB < bestD) {
            bestD = dB; bestB = b; bestPt = [nearU, nearV];
          }
        }
        if (bestB && bestPt) {
          const destZ = Math.max(54, Math.min((bestB.height || 100) - 14, 128));
          const sag = Math.min(34, bestD * (a.broken ? 0.095 : 0.048));
          pushWire3D([ancA[0], ancA[1], ancA[2] - 16], [bestPt[0], bestPt[1], destZ], sag, 0.56, [0.15, 0.17, 0.21], 5);
          pushWire3D([ancA[0] + 4, ancA[1] + 2, ancA[2] - 20], [bestPt[0] + 6, bestPt[1], Math.max(48, destZ - 8)], sag * 1.18, 0.50, [0.17, 0.19, 0.23], 5);
        }

        // Broken Utility Pole: thin swaying snapped dangling wires + sharp crisp flickering cyan electric spark!
        if (a.broken) {
          const sway = Math.sin(time * 2.6 + (a.seed || 0) * 19) * 8;
          const tip1 = [ancA[0] - 14 + sway, ancA[1] + 12, 30];
          const tip2 = [ancA[0] + 16 - sway * 0.8, ancA[1] + 18, 36];
          pushWire3D([ancA[0] - 10, ancA[1], ancA[2] - 6], tip1, 12, 0.64, [0.12, 0.14, 0.18], 5);
          pushWire3D([ancA[0] + 12, ancA[1], ancA[2] - 12], tip2, 14, 0.58, [0.14, 0.16, 0.20], 5);
          const spark = (Math.sin(time * 18 + (a.seed || 0) * 37) + Math.cos(time * 31 + (a.seed || 0) * 13)) > 0.88;
          if (spark) {
            this.box3D(tip1[0] - 2.6, tip1[0] + 2.6, tip1[1] - 2.6, tip1[1] + 2.6, tip1[2] - 2.6, tip1[2] + 2.6, 'white', 'white', [0.55, 0.96, 1.0], [0.88, 1.0, 1.0], 16, 2.3);
            this.box3D(ancA[0] - 3.2, ancA[0] + 3.2, ancA[1] - 3.2, ancA[1] + 3.2, ancA[2] - 16, ancA[2] - 10, 'white', 'white', [0.48, 0.92, 1.0], [0.82, 0.98, 1.0], 16, 2.1);
          }
        }
      }
    }

    _buildCoast3D(scene, api, time) {
      const cu = cam.u, cv = cam.v;
      const u0 = cu - 1850, u1 = cu + 1850, v0 = cv - 2450, v1 = cv + 1200;
      const CELL_U = 1000, CELL_V = 920;

      // 1) Base Sun-Warmed Coastal Dune Grass (strictly INLAND south of beach so ocean water is 100% unobstructed!)
      if (v0 >= -4600) {
        this.groundRect('coast_grass', u0, v0, u1, v1, 0, 118);
      }

      // 2) Northern Animated 3D Reflective Liquid Ocean (using 100% C1-smooth bayShoreV — ZERO harbor pier vertical streak seam!)
      if (v0 < -4600) {
        const shoreFn = api.bayShoreV || api.shoreV;
        const step = 180;
        const su0 = Math.floor(u0 / step) * step - step;
        const su1 = Math.ceil(u1 / step) * step + step;
        const farOceanV = Math.min(v0 - 500, -15500);

        for (let ux = su0; ux < su1; ux += step) {
          const ux2 = ux + step;
          const sA = shoreFn(ux), sB = shoreFn(ux2);
          // Inland coastal dune grass strictly SOUTH of the golden beach (zero overlap with ocean water!)
          const ts = 1 / 118;
          if (v1 > Math.min(sA, sB) + 2950) {
            const gA = sA + 2950, gB = sB + 2950;
            this.pushQuad('coast_grass',
              [ux, gA, 0], [ux2, gB, 0], [ux2, Math.max(v1, gB + 40), 0], [ux, Math.max(v1, gA + 40), 0],
              [0, 0, 1],
              [ux * ts, gA * ts], [ux2 * ts, gB * ts], [ux2 * ts, Math.max(v1, gB + 40) * ts], [ux * ts, Math.max(v1, gA + 40) * ts]
            );
          }
          // 11 Dense Shore-Parallel 3D Rolling Ocean Wave Bands at z = +0.58 floating cleanly above the smooth continuous bay seabed!
          const shoreLipA = sA + 160, shoreLipB = sB + 160;
          const dists = [0, 75, 165, 290, 460, 700, 1050, 1550, 2250, 3200, 4500];
          const maxDistA = Math.max(4600, shoreLipA - farOceanV);
          const maxDistB = Math.max(4600, shoreLipB - farOceanV);
          for (let b = 0; b < dists.length; b++) {
            const d0A = dists[b], d0B = dists[b];
            const d1A = b === dists.length - 1 ? maxDistA : dists[b + 1];
            const d1B = b === dists.length - 1 ? maxDistB : dists[b + 1];
            const y0A = shoreLipA - d0A, y0B = shoreLipB - d0B;
            const y1A = shoreLipA - d1A, y1B = shoreLipB - d1B;
            this.pushWaterTri([ux, y1A, 0.58], [ux2, y1B, 0.58], [ux2, y0B, 0.58], [d1A, 1], [d1B, 1], [d0B, 1]);
            this.pushWaterTri([ux, y1A, 0.58], [ux2, y0B, 0.58], [ux, y0A, 0.58], [d1A, 1], [d0B, 1], [d0A, 1]);
          }

          // ONE Continuous Seamless 'sand' Mesh from underwater seabed -> damp swash -> dry swimming beach!
          // Shared vertices + identical world-locked UVs + smooth GPU vertex-color fade + strictly below water plane across the swash zone (ZERO seam line!)
          const colSea = [0.76, 0.74, 0.71];
          const colWet = [0.85, 0.84, 0.82];
          const colDry = [0.93, 0.93, 0.96];
          // 1) Underwater sandy seabed rising smoothly beneath shallow turquoise water up to wave-kissed swash lip (z <= +0.40 < water z=+0.58!)
          this.pushQuadGrad('sand',
            [ux, sA - 260, -12], [ux2, sB - 260, -12], [ux2, sB + 160, 0.40], [ux, sA + 160, 0.40],
            [0, 0, 1],
            [ux * ts, (sA - 260) * ts], [ux2 * ts, (sB - 260) * ts], [ux2 * ts, (sB + 160) * ts], [ux * ts, (sA + 160) * ts],
            colSea, colSea, colWet, colWet
          );
          // 2) Seamless 440u GPU gradient from wave-dampened sand -> bright dry beach sand (same texture, zero border!)
          this.pushQuadGrad('sand',
            [ux, sA + 160, 0.40], [ux2, sB + 160, 0.40], [ux2, sB + 600, 0.88], [ux, sA + 600, 0.88],
            [0, 0, 1],
            [ux * ts, (sA + 160) * ts], [ux2 * ts, (sB + 160) * ts], [ux2 * ts, (sB + 600) * ts], [ux * ts, (sA + 600) * ts],
            colWet, colWet, colDry, colDry
          );
          // 3) Expansive dry Korean swimming-beach sand continuing seamlessly south to boardwalk/town!
          this.pushQuad('sand',
            [ux, sA + 600, 0.88], [ux2, sB + 600, 0.88], [ux2, sB + 3080, 1.0], [ux, sA + 3080, 1.0],
            [0, 0, 1],
            [ux * ts, (sA + 600) * ts], [ux2 * ts, (sB + 600) * ts], [ux2 * ts, (sB + 3080) * ts], [ux * ts, (sA + 3080) * ts],
            colDry
          );
          // Sun-Bleached Sand-Dusted Coastal Boulevard running along the wide palm beach!
          this.pushQuad('road_coast',
            [ux, sA + 2050, 1.4], [ux2, sB + 2050, 1.4], [ux2, sB + 2450, 1.4], [ux, sA + 2450, 1.4],
            [0, 0, 1],
            [ux * ts, (sA + 2050) * ts], [ux2 * ts, (sB + 2050) * ts], [ux2 * ts, (sB + 2450) * ts], [ux * ts, (sA + 2450) * ts]
          );
          // Raised 3D Warm Wooden Oceanfront Boardwalk Promenade (북측 해안 산책로 인도, z=4.6!)
          this.pushQuad('wood_pier',
            [ux, sA + 1948, 4.6], [ux2, sB + 1948, 4.6], [ux2, sB + 2052, 4.6], [ux, sA + 2052, 4.6],
            [0, 0, 1], [ux * ts, 0], [ux2 * ts, 0], [ux2 * ts, 0.9], [ux * ts, 0.9]
          );
          this.pushQuad('surf_wood_siding',
            [ux, sA + 2052, 1.2], [ux2, sB + 2052, 1.2], [ux2, sB + 2052, 4.6], [ux, sA + 2052, 4.6],
            [0, 1, 0], [ux * ts, 0.25], [ux2 * ts, 0.25], [ux2 * ts, 0], [ux * ts, 0]
          );
          // White seaside promenade railing posts along beach edge of boardwalk
          this.box3D(ux + 40, ux + 46, sA + 1952, sA + 1958, 4.6, 22, 'white', 'white', [0.92, 0.94, 0.96], [0.76, 0.80, 0.84], 16);
          this.box3D(ux + 180, ux + 186, (sA + sB) * 0.5 + 1952, (sA + sB) * 0.5 + 1958, 4.6, 22, 'white', 'white', [0.92, 0.94, 0.96], [0.76, 0.80, 0.84], 16);
          // Raised 3D South-Side Korean Paved Sidewalk along Beachfront Boulevard (남측 해변도로 보도블록 인도 + 화강암 연석 + 노란 점자블록!)
          const ps = 1 / 84;
          this.pushQuad('kr_sidewalk',
            [ux, sA + 2450, 4.2], [ux2, sB + 2450, 4.2], [ux2, sB + 2582, 4.2], [ux, sA + 2582, 4.2],
            [0, 0, 1], [ux * ps, 0], [ux2 * ps, 0], [ux2 * ps, 1.55], [ux * ps, 1.55]
          );
          this.pushQuad('surf_stone_urban',
            [ux, sA + 2450, 1.2], [ux2, sB + 2450, 1.2], [ux2, sB + 2450, 4.2], [ux, sA + 2450, 4.2],
            [0, -1, 0], [ux * ps, 0.2], [ux2 * ps, 0.2], [ux2 * ps, 0], [ux * ps, 0]
          );
          this.pushQuad('white',
            [ux, sA + 2450, 4.32], [ux2, sB + 2450, 4.32], [ux2, sB + 2458, 4.32], [ux, sA + 2458, 4.32],
            [0, 0, 1], [0, 0], [1, 0], [1, 1], [0, 1], [0.76, 0.78, 0.81]
          );
          this.pushQuad('white',
            [ux, sA + 2463, 4.36], [ux2, sB + 2463, 4.36], [ux2, sB + 2469, 4.36], [ux, sA + 2469, 4.36],
            [0, 0, 1], [0, 0], [1, 0], [1, 1], [0, 1], [0.92, 0.78, 0.22]
          );
        }

        // 3D Raised Wooden Harbor Pier + Outer Concrete Breakwater Seawall + Dense 2-Tier Interlocking 3D Tetrapods + Red & White Korean Lighthouses!
        if (u1 >= -9800 && u0 <= -4400) {
          this.box3D(-9400, -4800, -12400, -8500, -10, 10, 'wood_pier', 'surf_wood_siding', [1, 1, 1], [0.75, 0.65, 0.55], 112);
          for (let px = -9300; px <= -4900; px += 280) {
            if (px < u0 - 200 || px > u1 + 200) continue;
            this.box3D(px - 10, px + 10, -12408, -12388, -8, 22, 'surf_wood_siding', 'surf_wood_siding', [0.85, 0.72, 0.58], [0.55, 0.42, 0.30], 32);
          }
          this.groundRect('white', -9320, -11910, -4880, -11895, 10.6, 32, [0.92, 0.76, 0.32]);
          // Outer concrete breakwater parapet & dense 2-tier tumbled 3D tetrapods along North, West & East ocean-facing sides!
          this._buildBreakwaterJetty3D(-9420, -4780, -12420, -9650, 12, ['north', 'west', 'east'], null, time);
          // Classic Korean Red Breakwater Lighthouse (NW corner) & White Breakwater Lighthouse (NE corner)!
          this._addLighthouse3D(-9345, -12345, 12, true, time);
          this._addLighthouse3D(-4855, -12345, 12, false, time);
        }

        // Authentic Korean Coastal Concrete Groyne Breakwater Spur (서부 어선 방파제 — jutting straight into breaking surf with 2-tier interlocking 3D Tetrapods & Red Lighthouse!)
        if (u1 >= -15400 && u0 <= -14200) {
          const spurShore = api.shoreV(-14800);
          this._buildBreakwaterJetty3D(-14900, -14700, spurShore - 540, spurShore + 150, 13, ['north', 'west', 'east'], { u: -14800, v: spurShore - 465, red: true }, time);
        }

        // West & East Beach-End Headland Concrete Breakwater Groynes (해변 양 끝단 방파제 + 등대 + 2단 테트라포드 사면!)
        const westU = api.leftEdge(-10200);
        if (u0 <= westU + 800) {
          const ws = api.shoreV(westU);
          this._buildBreakwaterJetty3D(westU - 160, westU + 20, ws - 560, ws + 220, 14, ['north', 'east'], { u: westU - 70, v: ws - 485, red: true }, time);
        }
        const eastU = api.rightEdge(-9600);
        if (u1 >= eastU - 800) {
          const es = api.shoreV(eastU);
          this._buildBreakwaterJetty3D(eastU - 20, eastU + 160, es - 560, es + 220, 14, ['north', 'west'], { u: eastU + 70, v: es - 485, red: false }, time);
        }
      }

      // 3) Coastal Town Roads + Raised 3D Korean Sidewalks (보도블록 인도 + 화강암 연석 + 노란 점자블록 + 횡단보도!)
      const isMainCol = col => col === -23 || col === -14 || col === -7 || col === 1 || col === 10 || col === 18;
      const isMainRow = row => row === -7 || row === -2 || row === 4 || row === 10;
      const c0 = Math.floor((u0 - CELL_U) / CELL_U), c1 = Math.ceil((u1 + CELL_U) / CELL_U);
      const r0 = Math.floor((v0 - CELL_V) / CELL_V), r1 = Math.ceil((v1 + CELL_V) / CELL_V);
      for (let col = c0; col <= c1; col++) {
        const rx = col * CELL_U - CELL_U * 0.5;
        const main = isMainCol(col), w = main ? 185 : 128;
        const yTop = Math.max(v0, api.shoreV(rx) + 2150);
        if (yTop >= v1) continue;
        this.groundRect('road_coast', rx - w, yTop, rx + w, v1, 1.2, 112);
        if (main) {
          for (let y = Math.floor(yTop / 96) * 96; y < v1; y += 96) {
            this.groundRect('white', rx - 4, y, rx + 4, Math.min(v1, y + 48), 1.45, 32, [0.94, 0.78, 0.40]);
          }
        }
      }
      for (let row = r0; row <= r1; row++) {
        const ry = row * CELL_V - CELL_V * 0.5;
        if (ry < -7100) continue;
        const main = isMainRow(row), w = main ? 185 : 128;
        this.groundRect('road_coast', u0, ry - w, u1, ry + w, 1.25, 112);
        if (main) {
          for (let x = Math.floor(u0 / 96) * 96; x < u1; x += 96) {
            this.groundRect('white', x, ry - 4, Math.min(u1, x + 48), ry + 4, 1.48, 32, [0.94, 0.78, 0.40]);
          }
        }
      }
      // Crisp White Zebra Crosswalks (횡단보도) at Coastal Town Intersections!
      for (let col = c0; col <= c1; col++) {
        const ix = col * CELL_U - CELL_U * 0.5, hw = isMainCol(col) ? 185 : 128;
        for (let row = r0; row <= r1; row++) {
          const iy = row * CELL_V - CELL_V * 0.5;
          if (iy < -7100 || iy < api.shoreV(ix) + 2450) continue;
          const hh = isMainRow(row) ? 185 : 128;
          for (let s = -hw + 22; s <= hw - 30; s += 30) {
            this.groundRect('white', ix + s, iy - hh - 20, ix + s + 13, iy - hh + 4, 1.52, 32, [0.84, 0.86, 0.90]);
            this.groundRect('white', ix + s, iy + hh - 4, ix + s + 13, iy + hh + 20, 1.52, 32, [0.84, 0.86, 0.90]);
          }
          for (let s = -hh + 22; s <= hh - 30; s += 30) {
            this.groundRect('white', ix - hw - 20, iy + s, ix - hw + 4, iy + s + 13, 1.52, 32, [0.84, 0.86, 0.90]);
            this.groundRect('white', ix + hw - 4, iy + s, ix + hw + 20, iy + s + 13, 1.52, 32, [0.84, 0.86, 0.90]);
          }
        }
      }
      // Raised 3D Korean Sidewalk Rings (보도블록 인도) framing EVERY Coastal Town Block!
      for (let col = c0; col <= c1; col++) {
        const wL = isMainCol(col) ? 185 : 128;
        const wR = isMainCol(col + 1) ? 185 : 128;
        const bu0 = col * CELL_U - CELL_U * 0.5 + wL;
        const bu1 = (col + 1) * CELL_U - CELL_U * 0.5 - wR;
        if (bu1 < u0 || bu0 > u1) continue;
        const sLim = api.shoreV((bu0 + bu1) * 0.5) + 2520;
        for (let row = r0; row <= r1; row++) {
          const wT = isMainRow(row) ? 185 : 128;
          const wB = isMainRow(row + 1) ? 185 : 128;
          const bv0 = Math.max(sLim, row * CELL_V - CELL_V * 0.5 + wT);
          const bv1 = (row + 1) * CELL_V - CELL_V * 0.5 - wB;
          if (bv1 <= bv0 + 40 || bv1 < v0 || bv0 > v1) continue;
          if (bu0 > api.rightEdge(bv0) || bu1 < api.leftEdge(bv0) || bv0 > api.bottomEdge(bu0)) continue;
          this.sidewalkBlock3D(bu0, bu1, bv0, bv1, 1.2, 4.2, 68, true);
        }
      }

      // 4) Landmark Raid Pads (crisp outlined neon zone frame — never washes out road or car!) & Active Exit Zones
      for (const lm of api.LANDMARKS || []) {
        if (lm.padU < u0 - 300 || lm.padU > u1 + 300 || lm.padV < v0 - 300 || lm.padV > v1 + 300) continue;
        const done = scene.vehicleState?.extraction?.raided?.has(lm.id);
        const col = done ? [0.35, 0.40, 0.46] : hexToRgb(lm.role.color, [0.95, 0.80, 0.45]);
        const r = lm.padR * 0.78, bw = 8, em = done ? 0 : 0.48;
        this.groundRect('white', lm.padU - r, lm.padV - r, lm.padU + r, lm.padV - r + bw, 4.45, 32, col, em);
        this.groundRect('white', lm.padU - r, lm.padV + r - bw, lm.padU + r, lm.padV + r, 4.45, 32, col, em);
        this.groundRect('white', lm.padU - r, lm.padV - r + bw, lm.padU - r + bw, lm.padV + r - bw, 4.45, 32, col, em);
        this.groundRect('white', lm.padU + r - bw, lm.padV - r + bw, lm.padU + r, lm.padV + r - bw, 4.45, 32, col, em);
      }
      for (const ex of api.getRunExits ? api.getRunExits() : []) {
        if (ex.u < u0 - 650 || ex.u > u1 + 650 || ex.v < v0 - 650 || ex.v > v1 + 650) continue;
        const passable = api.isExitPassable(ex);
        const col = !ex.active ? [0.35, 0.38, 0.44] : passable ? [0.28, 0.95, 0.62] : ex.kind === 'lever' ? [0.98, 0.74, 0.24] : [0.96, 0.24, 0.40];
        if (ex.dir === 'south') this.groundRect('white', ex.u - ex.half, ex.v - 300, ex.u + ex.half, ex.v + 160, 1.6, 32, col, ex.active ? 0.35 : 0);
        else this.groundRect('white', ex.u - 300, ex.v - ex.half, ex.u + 160, ex.v + ex.half, 1.6, 32, col, ex.active ? 0.35 : 0);
      }

      // 5) All 3D Coastal Buildings, Landmarks & Colossal Stranded Shipwreck (routed to Foreground Occlusion FBO when Player/Enemies are behind!)
      for (const b of scene.cityStructures || []) {
        const mode = this._fgStructMode?.get(b);
        this._curBatchTarget = mode === 'fade' ? this.bldgFgFadeBatches : mode === 'opaque' ? this.bldgFgOpaqueBatches : this.batches;
        this._buildCoastBuilding3D(b, time);
      }
      this._curBatchTarget = this.batches;

      // 6) All 3D Beach Structures (Tetrapods, Lifeguard Towers, Pocha Tents, Fish Tanks, Boats) + Billboards + Power Lines + Perimeter!
      for (const p of scene.dioramaProps || []) {
        const pu = (p.x - p.y) * S, pv = (p.x + p.y) * S;
        const onSidewalk = pv >= api.shoreV(pu) + 2445;
        this._addDioramaBillboard(p, time, onSidewalk ? 4.2 : 1.0);
      }
      this._buildPowerLines3D(scene, time);
      this._buildPerimeterBlockade3D(scene, api, true, time);
    }

    _buildCoastBuilding3D(b, time) {
      const a = b.halfU, d = b.halfV, h = b.height;
      const u0 = b.u - a, u1 = b.u + a, v0 = b.v - d, v1 = b.v + d;

      if (b.kind === 'rock_stage_3d') {
        this._buildRockStage3D(b, time);
        return;
      }

      if (b.kind === 'shipwreck_3d') {
        // COLOSSAL REALISTIC SPLIT-IN-TWO CARGO FREIGHTER ('좌초된 대형 화물선 [해성호]') IMPALED ON JAGGED COASTAL BASALT REEFS!
        // 1) Massive Jagged Basalt Reef Ridge tearing straight through midships!
        this._addReefRocks3D(b.u + 24, b.v - 18, -4, 2.35, 0.24);
        this._addReefRocks3D(b.u - 36, b.v + 56, -4, 1.75, 0.72);
        this._addReefRocks3D(b.u + 88, b.v - 88, -4, 1.65, 0.45);

        // 2) COLOSSAL FORWARD BOW HALF — Pitched dramatically skyward (+11 deg!) & heeled onto the reef!
        const xfBow = this._makeShipXF(b.u + 275, b.v - 28, 30, -0.09, 0.19, -0.17);
        const bowStations = [
          { x: -235, keelB: 72, halfB: 138, topB: 152, keelZ: -12, chineZ: 34, deckZ: 90,  railZ: 104 },
          { x:  -65, keelB: 66, halfB: 132, topB: 148, keelZ: -10, chineZ: 36, deckZ: 94,  railZ: 108 },
          { x:  125, keelB: 42, halfB: 96,  topB: 118, keelZ: -4,  chineZ: 42, deckZ: 104, railZ: 120 },
          { x:  285, keelB: 12, halfB: 38,  topB: 62,  keelZ: 12,  chineZ: 56, deckZ: 118, railZ: 138 },
          { x:  385, keelB: 2,  halfB: 6,   topB: 12,  keelZ: 32,  chineZ: 74, deckZ: 132, railZ: 152 }
        ];
        this._pushCurvedHull3D(xfBow, bowStations, {
          redCol: [0.64, 0.15, 0.13],
          stripeCol: [0.90, 0.90, 0.88],
          upperMat: 'surf_rust_hull',
          upperCol: [0.46, 0.36, 0.32],
          deckMat: 'surf_rust_hull',
          deckCol: [0.58, 0.44, 0.36],
          railCol: [0.80, 0.74, 0.68],
          openEnd: 'aft',
          girderScale: 3.4,
          uvScale: 120
        });
        // Cargo Hatch Coamings + Spilled Colorful 3D Intermodal Shipping Containers on tilted deck!
        this._pushTiltedBox(xfBow, -185, 65, -96, 96, 92, 108, 'surf_stone_urban', 'surf_rust_hull', [0.48, 0.42, 0.38], [0.42, 0.32, 0.28], 96);
        this._pushTiltedBox(xfBow, -165, -18, -82, 8, 108, 152, 'surf_shingle_teal', 'surf_shingle_teal', [0.44, 0.76, 0.88], [0.32, 0.62, 0.74], 72);
        this._pushTiltedBox(xfBow, -155, -22, 16, 86, 108, 148, 'surf_shingle_terracotta', 'surf_shingle_terracotta', [0.92, 0.46, 0.34], [0.76, 0.34, 0.24], 72);
        this._pushTiltedBox(xfBow, 4, 138, -58, 44, 108, 150, 'surf_brick_warm', 'surf_brick_warm', [0.92, 0.70, 0.30], [0.74, 0.54, 0.22], 72);
        // Shipboard Cargo Derrick Crane Pedestal + Angled Jib Boom + Hanging Steel Cable!
        this._pushTiltedBox(xfBow, 118, 158, -22, 22, 102, 168, 'white', 'surf_rust_hull', [0.84, 0.76, 0.56], [0.72, 0.56, 0.38], 64);
        this.taperedBeam3D(xfBow.pt(138, 0, 164), xfBow.pt(280, 48, 228), 7.5, 4.2, 'white', [0.86, 0.68, 0.32], 4, 48);
        this.taperedBeam3D(xfBow.pt(280, 48, 228), xfBow.pt(268, 62, 128), 1.6, 1.6, 'white', [0.22, 0.24, 0.28], 4, 24);
        // Raised Forecastle Anchor Winch + Heavy Steel Anchor Chain draping down onto the beach sand!
        this._pushTiltedBox(xfBow, 240, 315, -38, 38, 118, 138, 'surf_rust_hull', 'surf_rust_hull', [0.42, 0.32, 0.26], [0.32, 0.24, 0.20], 48);
        this.taperedBeam3D(xfBow.pt(340, 36, 98), [b.u + 645, b.v + 95, 2], 4.2, 3.6, 'white', [0.24, 0.22, 0.24], 4, 32);

        // 3) COLOSSAL AFT STERN & 5-STORY SUPERSTRUCTURE HALF — Split off at opposing tilt (+11 deg roll, -7 deg pitch)!
        const xfStern = this._makeShipXF(b.u - 305, b.v + 18, 14, 0.14, -0.10, 0.18);
        const sternStations = [
          { x: -295, keelB: 54, halfB: 112, topB: 132, keelZ: -8,  chineZ: 34, deckZ: 90, railZ: 104 },
          { x: -120, keelB: 72, halfB: 142, topB: 156, keelZ: -12, chineZ: 34, deckZ: 92, railZ: 106 },
          { x:  130, keelB: 72, halfB: 140, topB: 154, keelZ: -12, chineZ: 34, deckZ: 92, railZ: 106 },
          { x:  255, keelB: 70, halfB: 136, topB: 150, keelZ: -12, chineZ: 34, deckZ: 90, railZ: 104 }
        ];
        this._pushCurvedHull3D(xfStern, sternStations, {
          redCol: [0.64, 0.15, 0.13],
          stripeCol: [0.88, 0.88, 0.86],
          upperMat: 'surf_rust_hull',
          upperCol: [0.42, 0.34, 0.30],
          deckMat: 'wood_pier',
          deckCol: [0.62, 0.52, 0.44],
          railCol: [0.78, 0.72, 0.66],
          openEnd: 'fwd',
          girderScale: 3.4,
          uvScale: 120
        });
        // Multi-Tier Authentic White-and-Rust Accommodation Superstructure Tower (5층 선교 거주구!)
        this._pushTiltedBox(xfStern, -245, -20, -118, 118, 92, 168, 'surf_timber_plaster', 'surf_timber_plaster', [0.92, 0.88, 0.82], [0.84, 0.80, 0.74], 96);
        this._pushTiltedBox(xfStern, -215, -45, -96, 96, 168, 224, 'surf_hotel_facade', 'surf_timber_plaster', [0.94, 0.91, 0.86], [0.88, 0.84, 0.78], 84);
        // Protruding Port & Starboard Navigation Bridge Wings (브리지 윙 + 발광 조타실 창문!)
        this._pushTiltedBox(xfStern, -148, -68, -146, 146, 224, 254, 'surf_stone_urban', 'surf_hotel_facade', [0.92, 0.92, 0.94], [0.90, 0.88, 0.84], 72);
        this._pushTiltedBox(xfStern, -144, -72, 144, 148, 232, 248, 'white', 'white', [1.0, 0.86, 0.48], [1.0, 0.86, 0.48], 32, 0.95);
        this._pushTiltedBox(xfStern, -70, -64, -130, 130, 232, 248, 'white', 'white', [1.0, 0.86, 0.48], [1.0, 0.86, 0.48], 32, 0.95);
        // Glowing Cabin Porthole Strips on the South-facing Accommodation Flank!
        this._pushTiltedBox(xfStern, -225, -40, 117, 121, 118, 138, 'white', 'white', [1.0, 0.84, 0.50], [1.0, 0.84, 0.50], 32, 0.82);
        this._pushTiltedBox(xfStern, -198, -62, 95, 99, 184, 204, 'white', 'white', [1.0, 0.86, 0.52], [1.0, 0.86, 0.52], 32, 0.88);
        // Bright-Orange Free-Fall Lifeboat mounted on aft davits!
        this._pushTiltedBox(xfStern, -275, -218, -28, 28, 108, 134, 'white', 'white', [0.98, 0.36, 0.14], [0.88, 0.28, 0.10], 32);
        // Towering Sloped Crimson-and-Black Freighter Funnel Stack (대형 화물선 연돌)!
        this.taperedBeam3D(xfStern.pt(-192, 0, 222), xfStern.pt(-220, 0, 298), 32, 22, 'surf_shingle_terracotta', [0.88, 0.32, 0.24], 6, 56);
        this.taperedBeam3D(xfStern.pt(-218, 0, 294), xfStern.pt(-226, 0, 314), 22, 19, 'white', [0.14, 0.16, 0.20], 6, 32);
        // Lattice Radar Mast + Rotating Radar Scanner + Blinking Red Distress Beacon!
        this.taperedBeam3D(xfStern.pt(-108, 0, 254), xfStern.pt(-114, 0, 324), 7, 3.2, 'white', [0.86, 0.88, 0.92], 4, 32);
        const rAng = time * 2.1, rDx = Math.cos(rAng) * 28, rDy = Math.sin(rAng) * 28;
        const rTop = xfStern.pt(-114, 0, 314);
        this.taperedBeam3D([rTop[0] - rDx, rTop[1] - rDy, rTop[2]], [rTop[0] + rDx, rTop[1] + rDy, rTop[2]], 3.0, 3.0, 'white', [0.96, 0.98, 1.0], 4, 24);
        const bTop = xfStern.pt(-114, 0, 326);
        const blink = Math.sin(time * 7) > 0;
        this.box3D(bTop[0] - 7, bTop[0] + 7, bTop[1] - 7, bTop[1] + 7, bTop[2], bTop[2] + 15, 'white', 'white', [1, 0.32, 0.22], [1, 0.32, 0.22], 16, blink ? 1.85 : 0.25);
        return;
      }

      if (b.kind === 'landmark' && b.lm) {
        const lm = b.lm;
        this.buildingShadow(u0, u1, v0, v1, h);
        this.box3D(u0 - 14, u1 + 14, v0 - 14, v1 + 14, 0, 10, 'sidewalk', 'surf_stone_urban', [1, 1, 1], [0.75, 0.75, 0.78], 96);

        if (lm.type === 'hotel') {
          // Authentic South Korean Beachfront Oceanview Resort Hotel (부산 광안리·강릉 해변 오션뷰 호텔!)
          this.box3D(u0, u1, v0, v1, 10, 56, 'surf_roof_gravel', 'surf_hotel_facade', [0.88, 0.90, 0.95], [1, 1, 1], 92);
          // Upper grand hotel tower with ivory-stone facade & horizontal oceanview balcony ledges!
          this.box3D(u0 + 16, u1 - 16, v0 + 16, v1 - 10, 56, h, 'surf_roof_kr_green', 'surf_hotel_facade', [1, 1, 1], [1, 1, 1], 88);
          this.krRooftopProps(u0 + 16, u1 - 16, v0 + 16, v1 - 10, h, 0.75);
          // Illuminated ground-floor glass lobby canopy / porte-cochere
          this.box3D(b.u - 125, b.u + 125, v1, v1 + 54, 42, 52, 'surf_stone_urban', 'surf_stone_urban', [0.92, 0.94, 0.98], [0.65, 0.70, 0.78], 64);
          this.box3D(b.u - 118, b.u - 108, v1 + 42, v1 + 52, 10, 42, 'white', 'white', [0.85, 0.88, 0.92], [0.72, 0.75, 0.80], 16);
          this.box3D(b.u + 108, b.u + 118, v1 + 42, v1 + 52, 10, 42, 'white', 'white', [0.85, 0.88, 0.92], [0.72, 0.75, 0.80], 16);
          this.windowRowSouth(u0 + 36, u1 - 36, v1, 14, 40, 62, 44, 1.1, 1.0, [1.0, 0.92, 0.68]);
          // Multi-story oceanview guest room windows + sleek white horizontal balcony slabs!
          for (let z = 68; z < h - 18; z += 36) {
            this.box3D(u0 + 12, u1 - 12, v1 - 10, v1 + 4, z - 4, z + 1, 'white', 'white', [0.92, 0.90, 0.86], [0.74, 0.72, 0.68], 48);
            this.windowRowSouth(u0 + 32, u1 - 32, v1 - 10, z + 2, z + 24, 58, 38, b.u * 0.01 + z, 0.86, [1.0, 0.90, 0.62]);
            this.windowRowSide(u1 - 16, 1, v0 + 30, v1 - 24, z + 2, z + 24, 58, 34, b.u * 0.02 + z, 0.75, [0.92, 0.94, 1.0]);
            this.windowRowSide(u0 + 16, -1, v0 + 30, v1 - 24, z + 2, z + 24, 58, 34, b.u * 0.03 + z, 0.75, [0.92, 0.94, 1.0]);
          }
          // Glowing Korean Rooftop Crown Signboard ('오션뷰 호텔' / '비치 리조트 호텔') + Protruding Vertical '호/텔' Neon!
          const hKey = lm.id === 'lm_hotel_east' ? 'h_resort' : 'h_hotel';
          this.signBoardSouth(hKey, b.u - 160, b.u + 160, v1 - 10, h + 4, h + 56, 0.76);
          this.vertNeonSign('v_hotel', u1 - 16, 1, v1 - 8, 72, Math.min(h - 6, 194), 34, 0.86);
          return;
        }

        if (lm.type === 'coast_guard') {
          // TRUE 3D Korean Coastal Protection & Maritime Safety Center (3D 해안보호센터 · 해양안전구조대 + 관제탑 + 회전 레이더!)
          this.box3D(u0, u1, v0, v1, 10, h, 'surf_roof_kr_green', 'surf_hotel_facade', [0.85, 0.92, 0.95], [0.96, 0.98, 1.0], 88);
          this.krRooftopProps(u0, u1, v0, v1, h, 0.35);
          // Official Korean Coast Guard Bold Marine-Blue & Rescue-Orange Livery Stripes wrapping facade!
          this.box3D(u0 - 2, u1 + 2, v0 - 2, v1 + 2, 52, 62, 'white', 'white', [0.10, 0.36, 0.74], [0.10, 0.36, 0.74], 32);
          this.box3D(u0 - 2, u1 + 2, v0 - 2, v1 + 2, 62, 69, 'white', 'white', [0.98, 0.38, 0.14], [0.98, 0.38, 0.14], 32);
          this.box3D(u0 - 2, u1 + 2, v0 - 2, v1 + 2, h - 10, h, 'white', 'white', [0.10, 0.36, 0.74], [0.10, 0.36, 0.74], 32);
          // Ground-floor Emergency Rescue Boat & Vehicle Garage Bay + Canopy
          this.box3D(b.u - 150, b.u + 150, v1, v1 + 42, 42, 50, 'surf_stone_urban', 'surf_stone_urban', [0.86, 0.90, 0.94], [0.14, 0.40, 0.76], 48);
          this.box3D(b.u - 120, b.u - 12, v1 - 2, v1 + 2, 10, 42, 'white', 'white', [0.12, 0.18, 0.28], [0.18, 0.26, 0.38], 32);
          this.windowRowSouth(u0 + 28, u1 - 28, v1, 76, 104, 60, 40, 6.2, 1.0, [0.68, 0.94, 1.0]);
          this.windowRowSouth(u0 + 28, u1 - 28, v1, 114, 140, 60, 40, 8.4, 0.95, [0.76, 0.96, 1.0]);
          this.windowRowSide(u1, 1, v0 + 28, v1 - 28, 76, 104, 56, 36, 4.3, 0.9, [0.68, 0.94, 1.0]);
          this.windowRowSide(u0, -1, v0 + 28, v1 - 28, 76, 104, 56, 36, 5.1, 0.9, [0.68, 0.94, 1.0]);
          // True 3D Elevated Rooftop Maritime Watch Control Tower (해양관제탑 — shifted forward so it stands boldly in view!)
          const tw0 = b.u - 82, tw1 = b.u + 82, tv0 = b.v - 20, tv1 = b.v + 118;
          this.box3D(tw0 + 18, tw1 - 18, tv0 + 14, tv1 - 14, h, h + 22, 'surf_hotel_facade', 'surf_hotel_facade', [0.92, 0.95, 0.98], [0.88, 0.92, 0.96], 64);
          this.box3D(tw0, tw1, tv0, tv1, h + 22, h + 52, 'surf_stone_urban', 'surf_glass_tower', [0.16, 0.42, 0.74], [0.44, 0.88, 1.0], 64, 0.25);
          this.windowRowSouth(tw0 + 10, tw1 - 10, tv1, h + 26, h + 46, 42, 32, 3.1, 1.0, [0.62, 0.96, 1.0]);
          this.box3D(tw0 - 8, tw1 + 8, tv0 - 8, tv1 + 8, h + 50, h + 57, 'white', 'white', [0.14, 0.42, 0.78], [0.96, 0.40, 0.16], 48);
          // Animated 3D Rotating Coast Guard Radar Scanner Bar + Pulsing Navigation Lighthouse Beacon!
          const rZ = h + 65, rAng = time * 2.4, rCy = (tv0 + tv1) * 0.5;
          const rDx = Math.cos(rAng) * 34, rDy = Math.sin(rAng) * 34;
          this.box3D(b.u - 6, b.u + 6, rCy - 6, rCy + 6, h + 57, rZ, 'white', 'white', [0.82, 0.88, 0.94], [0.64, 0.72, 0.80], 16);
          this.taperedBeam3D([b.u - rDx, rCy - rDy, rZ + 3], [b.u + rDx, rCy + rDy, rZ + 3], 3.8, 3.8, 'white', [0.96, 0.98, 1.0], 4, 24);
          const alt = Math.sin(time * 8) > 0;
          this.box3D(b.u - 7, b.u + 7, rCy - 7, rCy + 7, rZ + 7, rZ + 17, 'white', 'white', alt ? [0.28, 0.84, 1.0] : [1.0, 0.46, 0.16], alt ? [0.28, 0.84, 1.0] : [1.0, 0.46, 0.16], 16, 1.85);
          // Glowing Korean '해안보호센터' Horizontal Signboard + Protruding Vertical '구/조/대' Neon!
          this.signBoardSouth('h_coast_guard', b.u - 165, b.u + 165, v1, h - 42, h - 2, 0.80);
          this.vertNeonSign('v_coast_guard', u1, 1, v1, 36, h - 6, 34, 0.92);
          return;
        }

        if (lm.type === 'pocha') {
          // Iconic Korean Beachfront Romantic Pocha Pavilion ('여수/광안리 낭만 해변 포차거리'!)
          this.box3D(u0, u1, v0, v1, 10, h, 'surf_roof_kr_green', 'surf_brick_warm', [1, 1, 1], [0.95, 0.85, 0.78], 88);
          this.krRooftopProps(u0, u1, v0, v1, h, 0.65);
          // Vibrant bright Korean orange-red striped vinyl pocha awning stretching across the street frontage!
          for (let ax = u0 - 8; ax < u1 + 8; ax += 28) {
            const st = Math.round((ax - u0) / 28) % 2 === 0 ? [0.92, 0.30, 0.16] : [0.98, 0.86, 0.62];
            this.pushQuad('white', [ax, v1, 68], [Math.min(u1 + 8, ax + 28), v1, 68], [Math.min(u1 + 8, ax + 28), v1 + 66, 44], [ax, v1 + 66, 44], [0, 0.48, 0.88], [0, 0], [1, 0], [1, 1], [0, 1], st);
          }
          // Glowing warm festive pocha string lights dangling under the canopy
          for (let sx = u0 + 18; sx <= u1 - 18; sx += 44) {
            this.box3D(sx - 4, sx + 4, v1 + 52, v1 + 60, 42, 50, 'white', 'white', [1.0, 0.82, 0.44], [1.0, 0.76, 0.38], 16, 1.55);
          }
          this.windowRowSouth(u0 + 24, u1 - 24, v1, 16, 46, 56, 38, 2.2, 1.0, [1.0, 0.82, 0.44]);
          // Giant glowing Korean '낭만 바다포차' Horizontal Sign + Protruding Vertical '포/차' Neon!
          this.signBoardSouth('h_pocha', b.u - 165, b.u + 165, v1, 74, 118, 0.82);
          this.vertNeonSign('v_pocha', u1, 1, v1, 24, h + 14, 34, 0.90);
          return;
        }

        const isKrFlat = lm.type === 'fish_market' || lm.type === 'police' || lm.type === 'village_shop';
        const roofMat = isKrFlat ? 'surf_roof_kr_green'
          : lm.type === 'cafe' ? 'surf_shingle_ochre'
          : 'surf_shingle_terracotta';
        const wallMat = lm.type === 'cafe' ? 'surf_timber_plaster'
          : lm.type === 'police' ? 'surf_hotel_facade'
          : lm.type === 'harbor' ? 'surf_wood_siding'
          : 'surf_brick_warm';
        this.box3D(u0, u1, v0, v1, 10, h, roofMat, wallMat, [1, 1, 1], [1, 1, 1], 92);
        if (isKrFlat) this.krRooftopProps(u0, u1, v0, v1, h, 0.6);
        else this.gableRoof3D(u0, u1, v0, v1, h - 2, h + 42, roofMat, wallMat);

        if (lm.type === 'cafe') {
          this.box3D(u0 - 12, u1 + 12, v1, v1 + 64, 0, 12, 'wood_pier', 'surf_wood_siding', [1, 1, 1], [0.75, 0.65, 0.55], 96);
          for (let z = 22; z < h - 42; z += 44) {
            this.windowRowSouth(u0 + 28, u1 - 28, v1, z, z + 26, 68, 44, 3.3 + z, 1.0, [1.0, 0.90, 0.60]);
          }
          for (let sx = u0 + 28; sx <= u1 - 28; sx += 58) {
            this.box3D(sx - 4, sx + 4, v1 + 42, v1 + 50, 46, 54, 'white', 'white', [1, 0.92, 0.62], [1, 0.88, 0.55], 16, 1.6);
          }
          this.signBoardSouth('h_cafe', b.u - 148, b.u + 148, v1, h - 44, h - 4, 1.15);
          this.vertNeonSign('v_cafe', u1, 1, v1, 36, h - 6, 32, 1.22);
        } else if (lm.type === 'fish_market') {
          for (let ax = u0; ax < u1; ax += 32) {
            const stripe = Math.round((ax - u0) / 32) % 2 === 0 ? [0.16, 0.58, 0.88] : [0.94, 0.96, 0.98];
            this.pushQuad('white', [ax, v1, 66], [Math.min(u1, ax + 32), v1, 66], [Math.min(u1, ax + 32), v1 + 50, 46], [ax, v1 + 50, 46], [0, 0.45, 0.89], [0, 0], [1, 0], [1, 1], [0, 1], stripe);
          }
          this.box3D(u0 + 24, u1 - 24, v1 + 6, v1 + 30, 10, 38, 'white', 'white', [0.38, 0.94, 1.0], [0.22, 0.74, 0.94], 32, 0.95);
          this.signBoardSouth('h_hoejip', b.u - 165, b.u + 165, v1, 72, 114, 1.22);
          this.vertNeonSign('v_hoejip', u1, 1, v1, 28, h + 10, 34, 1.28);
        } else if (lm.type === 'police') {
          for (let z = 24; z < h - 44; z += 40) {
            this.windowRowSouth(u0 + 24, u1 - 24, v1, z, z + 22, 58, 36, 9.1 + z, 1.0, [0.75, 0.90, 1.0]);
          }
          this.signBoardSouth('h_police', b.u - 140, b.u + 140, v1, h - 42, h - 2, 1.15);
          const alt = Math.sin(time * 12) > 0;
          this.box3D(b.u - 28, b.u - 6, v1 - 6, v1 + 6, h + 8, h + 22, 'white', 'white', alt ? [0.3, 0.65, 1] : [1, 0.25, 0.35], alt ? [0.3, 0.65, 1] : [1, 0.25, 0.35], 16, 1.8);
          this.box3D(b.u + 6, b.u + 28, v1 - 6, v1 + 6, h + 8, h + 22, 'white', 'white', alt ? [1, 0.25, 0.35] : [0.3, 0.65, 1], alt ? [1, 0.25, 0.35] : [0.3, 0.65, 1], 16, 1.8);
        } else {
          for (let z = 24; z < h - 42; z += 40) {
            this.windowRowSouth(u0 + 24, u1 - 24, v1, z, z + 22, 58, 36, b.u * 0.01 + z, 0.92, [1.0, 0.88, 0.58]);
          }
          const sKey = lm.type === 'village_shop' ? (b.u > 0 ? 'h_jogae' : 'h_mart') : 'h_hoejip';
          this.signBoardSouth(sKey, b.u - 135, b.u + 135, v1, h - 40, h - 4, 1.12);
          this.vertNeonSign(lm.type === 'village_shop' ? 'v_24h' : 'v_hoejip', u1, 1, v1, 28, h - 4, 30, 1.20);
        }
        return;
      }

      // 3D Human-Scale South Korean Coastal Shops, Sangga (상가주택), Hoejip & Seaside Cottages!
      const vh = hash2(b.u * 0.013, b.v * 0.017);
      const vh2 = hash2(b.u * 0.029 + 3, b.v * 0.019 - 7);
      const isKrCommercial = !b.pitched || b.kind === 'market_stall' || b.kind === 'cafe_shop' || vh > 0.36;
      const roofMat = isKrCommercial ? 'surf_roof_kr_green'
        : vh > 0.24 ? 'surf_shingle_terracotta' : vh > 0.12 ? 'surf_shingle_teal' : 'surf_shingle_slate';
      const wallMat = isKrCommercial
        ? (vh2 > 0.55 ? 'surf_hotel_facade' : vh2 > 0.22 ? 'surf_brick_warm' : 'surf_stone_urban')
        : (vh > 0.18 ? 'surf_timber_plaster' : 'surf_wood_siding');
      this.buildingShadow(u0, u1, v0, v1, h);
      this.box3D(u0 - 5, u1 + 5, v0 - 5, v1 + 5, 0, 8, 'sidewalk', 'surf_stone_urban', [0.85, 0.84, 0.82], [0.65, 0.65, 0.68], 80);
      this.box3D(u0, u1, v0, v1, 8, h, roofMat, wallMat, [1, 1, 1], [1, 1, 1], 88);

      // Multi-Story Warm Emissive Multi-Pane Pixel Windows
      if (h >= 54) {
        const startZ = b.awning ? Math.min(h - 32, Math.round(h * 0.56)) : 20;
        for (let z = startZ; z < h - 18; z += 34) {
          this.windowRowSouth(u0 + 16, u1 - 16, v1, z, Math.min(h - 10, z + 19), 44, 24, vh * 100 + z, 0.82);
        }
        for (let z = 22; z < h - 16; z += 34) {
          this.windowRowSide(u1, 1, v0 + 18, v1 - 18, z, Math.min(h - 8, z + 19), 46, 24, vh * 97 + z, 0.65);
          this.windowRowSide(u0, -1, v0 + 18, v1 - 18, z, Math.min(h - 8, z + 19), 46, 24, vh * 83 + z, 0.65);
        }
      }
      if (isKrCommercial) {
        this.krRooftopProps(u0, u1, v0, v1, h, vh2);
      } else if (b.pitched) {
        this.gableRoof3D(u0, u1, v0, v1, h - 2, h + 32, roofMat, wallMat);
        if (vh > 0.15) this.box3D(b.u - a * 0.45, b.u - a * 0.20, b.v - d * 0.35, b.v - d * 0.10, h, h + 38, 'surf_brick_warm', 'surf_brick_warm', [0.9, 0.72, 0.65], [0.75, 0.55, 0.48], 48);
      } else {
        this.box3D(u0 - 6, u1 + 6, v0 - 6, v1 + 6, h - 5, h + 5, roofMat, 'surf_wood_siding', [1, 1, 1], [0.65, 0.52, 0.40], 72);
      }
      if (b.awning) {
        const ac = hexToRgb(b.awning, [0.85, 0.36, 0.24]);
        const awTop = Math.min(h - 24, 48), awBot = Math.max(22, awTop - 15);
        for (let ax = u0 + 8; ax < u1 - 8; ax += 24) {
          const st = Math.round((ax - u0) / 24) % 2 === 0 ? ac : [0.94, 0.91, 0.84];
          this.pushQuad('white', [ax, v1 + 1, awTop], [Math.min(u1 - 8, ax + 24), v1 + 1, awTop], [Math.min(u1 - 8, ax + 24), v1 + 26, awBot], [ax, v1 + 26, awBot], [0, 0.5, 0.86], [0, 0], [1, 0], [1, 1], [0, 1], st);
        }
      }
      // Authentic Korean Storefront Horizontal Signboard + Protruding Vertical Corner Neon Sign!
      if ((u1 - u0) >= 108 && (isKrCommercial || b.sign)) {
        const hPool = b.kind === 'market_stall' ? ['h_hoejip', 'h_jogae', 'h_pocha']
          : b.kind === 'cafe_shop' ? ['h_cafe', 'h_pension', 'h_mart']
          : ['h_hoejip', 'h_pocha', 'h_jogae', 'h_mart', 'h_pension', 'h_cafe'];
        const vPool = b.kind === 'market_stall' ? ['v_hoejip', 'v_pocha']
          : b.kind === 'cafe_shop' ? ['v_cafe', 'v_motel', 'v_24h']
          : ['v_pocha', 'v_hoejip', 'v_24h', 'v_motel', 'v_cafe'];
        const hKey = hPool[Math.floor(vh2 * hPool.length)];
        const vKey = vPool[Math.floor(vh * vPool.length)];
        const sw = Math.min((u1 - u0) - 18, 152);
        const sTop = Math.min(h - 3, Math.max(46, h - 4));
        const sBot = Math.max(24, sTop - 28);
        this.signBoardSouth(hKey, b.u - sw * 0.5, b.u + sw * 0.5, v1, sBot, sTop, 1.05);
        if (h >= 66 && vh2 > 0.25) {
          const side = vh > 0.5 ? 1 : -1;
          this.vertNeonSign(vKey, side > 0 ? u1 : u0, side, v1, 20, Math.min(h + 4, 92), 26, 1.22);
        }
      }
    }

    _buildCity3D(scene, api, time) {
      const cu = cam.u, cv = cam.v;
      const u0 = cu - 1850, u1 = cu + 1850, v0 = cv - 2450, v1 = cv + 1200;
      const CELL_U = 1100, CELL_V = 1000;

      // 1) Base Roadbed Asphalt Layer (z = 1.0)
      this.groundRect('road_lane', u0, v0, u1, v1, 1.0, 112);

      // 2) Cobblestone Avenues & Flagstone Side Streets + Crosswalks (matched 1:1 with city-map.js CELL_U=1100, CELL_V=1000!)
      const isMainCol = col => col === 0 || col === -4 || col % 6 === 0;
      const isMainRow = row => row === 0 || row === 6 || row % 7 === 0;
      const c0 = Math.floor(u0 / CELL_U) - 1, c1 = Math.ceil(u1 / CELL_U) + 1;
      const r0 = Math.floor(v0 / CELL_V) - 1, r1 = Math.ceil(v1 / CELL_V) + 1;

      for (let r = r0; r <= r1; r++) {
        const yEdge = r * CELL_V - CELL_V * 0.5;
        const main = isMainRow(r), rw = main ? 175 : 120;
        this.groundRect(main ? 'road_cobble' : 'road_lane', u0, yEdge - rw, u1, yEdge + rw, 1.2, 112);
        if (main) {
          this.groundRect('white', u0, yEdge - 5, u1, yEdge - 2, 1.45, 32, [0.85, 0.68, 0.30]);
          this.groundRect('white', u0, yEdge + 2, u1, yEdge + 5, 1.45, 32, [0.68, 0.52, 0.22]);
        } else {
          for (let x = Math.floor(u0 / 110) * 110; x < u1; x += 110) {
            this.groundRect('white', x, yEdge - 2, Math.min(u1, x + 48), yEdge + 2, 1.45, 32, [0.68, 0.58, 0.36]);
          }
        }
      }
      for (let col = c0; col <= c1; col++) {
        const xEdge = col * CELL_U - CELL_U * 0.5;
        const main = isMainCol(col), rw = main ? 175 : 120;
        this.groundRect(main ? 'road_cobble' : 'road_lane', xEdge - rw, v0, xEdge + rw, v1, 1.25, 112);
        if (main) {
          this.groundRect('white', xEdge - 5, v0, xEdge - 2, v1, 1.48, 32, [0.85, 0.68, 0.30]);
          this.groundRect('white', xEdge + 2, v0, xEdge + 5, v1, 1.48, 32, [0.68, 0.52, 0.22]);
        } else {
          for (let y = Math.floor(v0 / 110) * 110; y < v1; y += 110) {
            this.groundRect('white', xEdge - 2, y, xEdge + 2, Math.min(v1, y + 48), 1.48, 32, [0.68, 0.58, 0.36]);
          }
        }
      }
      // Crosswalks & Crossroads box intersections (all 4 approaches!)
      for (let col = c0; col <= c1; col++) {
        const ix = col * CELL_U - CELL_U * 0.5, hw = isMainCol(col) ? 175 : 120;
        for (let r = r0; r <= r1; r++) {
          const iy = r * CELL_V - CELL_V * 0.5, hh = isMainRow(r) ? 175 : 120;
          this.groundRect('road_cobble', ix - hw, iy - hh, ix + hw, iy + hh, 1.32, 112);
          for (let s = -hw + 20; s <= hw - 28; s += 28) {
            this.groundRect('white', ix + s, iy - hh - 20, ix + s + 12, iy - hh + 6, 1.5, 32, [0.76, 0.80, 0.86]);
            this.groundRect('white', ix + s, iy + hh - 6, ix + s + 12, iy + hh + 20, 1.5, 32, [0.76, 0.80, 0.86]);
          }
          for (let s = -hh + 20; s <= hh - 28; s += 28) {
            this.groundRect('white', ix - hw - 20, iy + s, ix - hw + 6, iy + s + 12, 1.5, 32, [0.76, 0.80, 0.86]);
            this.groundRect('white', ix + hw - 6, iy + s, ix + hw + 20, iy + s + 12, 1.5, 32, [0.76, 0.80, 0.86]);
          }
        }
      }

      // 2B) RAISED 3D KOREAN SIDEWALK PLATFORMS (보도블록 인도 + 화강암 연석 + 노란 점자블록!) on EVERY City Block!
      for (let col = c0; col <= c1; col++) {
        const wL = isMainCol(col) ? 175 : 120;
        const wR = isMainCol(col + 1) ? 175 : 120;
        const bu0 = col * CELL_U - CELL_U * 0.5 + wL;
        const bu1 = (col + 1) * CELL_U - CELL_U * 0.5 - wR;
        if (bu1 < u0 || bu0 > u1) continue;
        for (let r = r0; r <= r1; r++) {
          const wT = isMainRow(r) ? 175 : 120;
          const wB = isMainRow(r + 1) ? 175 : 120;
          const bv0 = r * CELL_V - CELL_V * 0.5 + wT;
          const bv1 = (r + 1) * CELL_V - CELL_V * 0.5 - wB;
          if (bv1 < v0 || bv0 > v1) continue;
          const mu = (bu0 + bu1) * 0.5, mv = (bv0 + bv1) * 0.5;
          if (mu < api.leftEdge(mv) - 80 || mu > api.rightEdge(mv) + 80 || mv < api.topEdge(mu) - 80 || mv > api.bottomEdge(mu) + 80) continue;
          // Skip spawn_crossroads center block (stays asphalt crossroads!)
          if (col === -4 && r === 0) continue;
          this.sidewalkBlock3D(bu0, bu1, bv0, bv1, 1.2, 4.2, 68, false);
        }
      }

      // 3) All 5 Themed Spawn Plazas (sitting cleanly atop the raised z=4.2 sidewalk curb!)
      for (const sp of api.CITY_SPAWNS || []) {
        if (sp.u + 480 < u0 || sp.u - 480 > u1 || sp.v + 440 < v0 || sp.v - 440 > v1) continue;
        const su = sp.u, sv = sp.v;
        if (sp.id === 'spawn_park') {
          this.groundRect('grass', su - 348, sv - 308, su + 348, sv + 308, 4.35, 112);
          this.groundRect('sidewalk', su - 72, sv - 308, su + 72, sv + 308, 4.45, 96);
          this.groundRect('sidewalk', su - 348, sv - 68, su + 348, sv + 68, 4.45, 96);
          // Raised 3D Stone Fountain Rim + Sparkling Reflective 3D Fountain Water inside the basin!
          this.box3D(su - 104, su + 104, sv - 104, sv + 104, 4, 12, 'sidewalk', 'surf_stone_urban', [0.86, 0.84, 0.80], [0.65, 0.64, 0.68], 64);
          // 4 raised basin rim walls surrounding the sparkling water pool
          this.box3D(su - 104, su + 104, sv - 104, sv - 84, 12, 19, 'sidewalk', 'surf_stone_urban', [0.9, 0.88, 0.82], [0.68, 0.68, 0.72], 48);
          this.box3D(su - 104, su + 104, sv + 84, sv + 104, 12, 19, 'sidewalk', 'surf_stone_urban', [0.9, 0.88, 0.82], [0.68, 0.68, 0.72], 48);
          this.box3D(su - 104, su - 84, sv - 84, sv + 84, 12, 19, 'sidewalk', 'surf_stone_urban', [0.9, 0.88, 0.82], [0.68, 0.68, 0.72], 48);
          this.box3D(su + 84, su + 104, sv - 84, sv + 84, 12, 19, 'sidewalk', 'surf_stone_urban', [0.9, 0.88, 0.82], [0.68, 0.68, 0.72], 48);
          // Reflective turquoise 3D water surface clearly visible ABOVE basin floor (z = 15.5!)
          this.pushWaterTri([su - 86, sv - 86, 15.5], [su + 86, sv - 86, 15.5], [su + 86, sv + 86, 15.5], [14, 0.75], [14, 0.75], [14, 0.75]);
          this.pushWaterTri([su - 86, sv - 86, 15.5], [su + 86, sv + 86, 15.5], [su - 86, sv + 86, 15.5], [14, 0.75], [14, 0.75], [14, 0.75]);
          this.box3D(su - 18, su + 18, sv - 18, sv + 18, 12, 36, 'surf_stone_urban', 'surf_stone_urban', [0.85, 0.82, 0.78], [0.65, 0.65, 0.70], 32);
        } else if (sp.id === 'spawn_villa') {
          this.groundRect('terracotta', su - 332, sv - 292, su + 332, sv + 292, 4.35, 112);
        } else if (sp.id === 'spawn_commercial') {
          this.groundRect('marble', su - 340, sv - 300, su + 340, sv + 300, 4.35, 112);
        } else if (sp.id !== 'spawn_crossroads') {
          this.groundRect('concrete', su - 344, sv - 304, su + 344, sv + 304, 4.35, 112);
        }
      }

      // 4) Department Store Marble Atrium Floor
      const ds = api.DEPT_STORE;
      if (ds && u1 > ds.u - ds.halfU - 140 && u0 < ds.u + ds.halfU + 140 && v1 > ds.v - ds.halfV - 140 && v0 < ds.v + ds.halfV + 140) {
        this.groundRect('marble', ds.u - ds.halfU, ds.v - ds.halfV, ds.u + ds.halfU, ds.v + ds.halfV, 4.35, 112);
        this.groundRect('white', ds.u - 78, ds.v, ds.u + 78, ds.v + ds.halfV, 4.45, 32, [0.46, 0.18, 0.28]);
        this.groundRect('white', ds.u - ds.halfU, ds.v - 78, ds.u, ds.v + 78, 4.45, 32, [0.46, 0.18, 0.28]);
      }

      // 5) Pocket Parks & Themed District Lots from scene.cityAreas (sitting atop raised z=4.2 sidewalks!)
      for (const pk of scene.cityParks || []) {
        if (pk.kind === 'park') {
          this.groundRect('grass', pk.u0 + 24, pk.v0 + 24, pk.u1 - 24, pk.v1 - 24, 4.35, 112);
        } else if (pk.kind === 'playground') {
          this.groundRect('terracotta', pk.u0 + 28, pk.v0 + 28, pk.u1 - 28, pk.v1 - 28, 4.35, 112);
        } else if (pk.kind === 'factory_yard') {
          this.groundRect('concrete', pk.u0 + 22, pk.v0 + 22, pk.u1 - 22, pk.v1 - 22, 4.35, 112);
        }
      }

      // 6) Active Extraction Exits
      for (const ex of api.getRunExits ? api.getRunExits() : []) {
        if (ex.u < u0 - 650 || ex.u > u1 + 650 || ex.v < v0 - 650 || ex.v > v1 + 650) continue;
        const passable = api.isExitPassable(ex);
        const col = !ex.active ? [0.35, 0.38, 0.44] : passable ? [0.28, 0.95, 0.62] : ex.kind === 'lever' ? [0.98, 0.74, 0.24] : [0.96, 0.24, 0.40];
        if (ex.dir === 'north' || ex.dir === 'south') this.groundRect('white', ex.u - ex.half, ex.v - 240, ex.u + ex.half, ex.v + 240, 1.6, 32, col, ex.active ? 0.35 : 0);
        else this.groundRect('white', ex.u - 240, ex.v - ex.half, ex.u + 240, ex.v + ex.half, 1.6, 32, col, ex.active ? 0.35 : 0);
      }

      // 7) All 3D Urban Buildings (routed to Foreground Occlusion FBO when Player/Enemies are behind!)
      for (const item of scene.cityStructures || []) {
        const mode = this._fgStructMode?.get(item);
        this._curBatchTarget = mode === 'fade' ? this.bldgFgFadeBatches : mode === 'opaque' ? this.bldgFgOpaqueBatches : this.batches;
        this._buildCityBuilding3D(item, scene, time);
      }
      this._curBatchTarget = this.batches;

      // 8) Upright 3D Pixel Billboard Props + Real 3D Overhead Power Lines + Physical Perimeter Blockades!
      for (const p of scene.dioramaProps || []) {
        this._addDioramaBillboard(p, time, 4.2);
      }
      this._buildPowerLines3D(scene, time);
      this._buildPerimeterBlockade3D(scene, api, false, time);
    }

    // =========================================================================
    // NATURAL MULTI-LAYERED 3D OUTER WORLD BORDERS (ZERO ARTIFICIAL WALLS, ZERO VOID!)
    // - Road Dead-Ends: Physically blocked by angled jackknifed cargo trucks / Korean buses,
    //   crashed burning cars with live firelight, military concrete barriers, sandbags & fallen poles!
    // - Off-Road Coastline Borders: Deep 3D Rocky Coastal Cliffs & Pine-Covered Mountains + Korean Villas
    //   extending 1,300u+ outward (matching Gangneung/Busan coastal terrain)!
    // - Off-Road City Borders: Deep Multi-Row 3D Korean Urban Apartment Skyline, Brick Shops & Warehouses
    //   extending 1,300u+ outward so the metropolis continues seamlessly beyond the quarantine line!
    // - Active Passable Exits remain 100% open with emerald extraction gantries; Locked Lever Exits have blast doors!
    // =========================================================================
    _buildPerimeterBlockade3D(scene, api, isCoast, time) {
      const cu = cam.u, cv = cam.v;
      const u0 = cu - 1950, u1 = cu + 1950, v0 = cv - 2550, v1 = cv + 1300;
      const exits = api.getRunExits ? api.getRunExits() : [];
      const maxU = api.MAX_HALF_U || 27000, maxV = api.MAX_HALF_V || 16200;

      // Helper: draw an organic multi-tongue flickering 3D pixel fire plume + rising charcoal smoke & register point light!
      const pushFlame = (fu, fv, fz, scale, seed) => {
        const p1 = Math.sin(time * 12 + seed * 29), p2 = Math.cos(time * 17 + seed * 13);
        const s = scale;
        this.box3D(fu - 14 * s, fu + 14 * s, fv - 11 * s, fv + 11 * s, fz, fz + 9 * s, 'white', 'white', [0.85, 0.22, 0.06], [0.55, 0.14, 0.05], 16, 1.15);
        this.box3D(fu - 9 * s, fu + 7 * s, fv - 7 * s, fv + 7 * s, fz + 6 * s, fz + (22 + 6 * p1) * s, 'white', 'white', [0.98, 0.42, 0.09], [0.92, 0.28, 0.07], 16, 1.55);
        this.box3D(fu - 4 * s + p2 * 3, fu + 8 * s + p2 * 3, fv - 5 * s, fv + 6 * s, fz + 10 * s, fz + (29 + 7 * p2) * s, 'white', 'white', [1.0, 0.68, 0.18], [0.98, 0.48, 0.12], 16, 1.75);
        this.box3D(fu - 4 * s - p1 * 2, fu + 4 * s - p1 * 2, fv - 3 * s, fv + 3 * s, fz + 18 * s, fz + (38 + 8 * p1) * s, 'white', 'white', [1.0, 0.90, 0.48], [1.0, 0.72, 0.22], 16, 1.95);
        const smDrift = Math.sin(time * 2.2 + seed * 7) * 9;
        this.box3D(fu - 11 * s + smDrift, fu + 11 * s + smDrift, fv - 9 * s, fv + 9 * s, fz + 44 * s, fz + 58 * s, 'white', 'white', [0.16, 0.17, 0.20], [0.12, 0.13, 0.16], 16, 0);
        this.box3D(fu - 14 * s + smDrift * 1.5, fu + 14 * s + smDrift * 1.5, fv - 11 * s, fv + 11 * s, fz + 62 * s, fz + 78 * s, 'white', 'white', [0.14, 0.15, 0.18], [0.10, 0.11, 0.14], 16, 0);
        this.perimeterFires.push({ u: fu, v: fv, r: 350 * Math.min(1.3, s), seed });
      };

      // Helper: build a natural 3D layered coastal rocky cliff mound + pine trees (해안 바위 절벽산!)
      const pushRockyCliff = (cx, cy, halfW, halfD, height, seed, addTrees = true) => {
        const s1 = hash2(seed * 17.3, cx * 0.009);
        const s2 = hash2(cy * 0.009, seed * 23.1);
        const rockCol = [0.54 + s1 * 0.12, 0.56 + s1 * 0.10, 0.60 + s1 * 0.08];
        const capCol = [0.34 + s2 * 0.10, 0.48 + s2 * 0.10, 0.34 + s2 * 0.06]; // grassy mossy cliff crown!
        // Stepped organic 3-tier rock massif (looks natural, never a plain cube!)
        const h1 = Math.round(height * 0.42), h2 = Math.round(height * 0.76);
        this.box3D(cx - halfW, cx + halfW, cy - halfD, cy + halfD, 0, h1, 'surf_stone_urban', 'surf_stone_urban', rockCol, [rockCol[0] * 0.85, rockCol[1] * 0.85, rockCol[2] * 0.85], 112);
        this.box3D(cx - halfW * 0.82 + (s1 - 0.5) * 32, cx + halfW * 0.82 + (s1 - 0.5) * 32, cy - halfD * 0.80 + (s2 - 0.5) * 28, cy + halfD * 0.80 + (s2 - 0.5) * 28, h1, h2, 'coast_grass', 'surf_stone_urban', capCol, rockCol, 96);
        this.box3D(cx - halfW * 0.56 + (s2 - 0.5) * 36, cx + halfW * 0.56 + (s2 - 0.5) * 36, cy - halfD * 0.54 + (s1 - 0.5) * 32, cy + halfD * 0.54 + (s1 - 0.5) * 32, h2, height, 'coast_grass', 'surf_stone_urban', capCol, [rockCol[0] * 0.92, rockCol[1] * 0.92, rockCol[2] * 0.92], 88);
        if (addTrees) {
          this.addBillboard('spr_pine', cx - halfW * 0.34, cy + halfD * 0.25, h1 + 2, 92, 118, s1 > 0.5, 0);
          this.addBillboard('spr_pine', cx + halfW * 0.28, cy - halfD * 0.22, h2 + 2, 96, 126, s2 > 0.5, 0);
        }
      };

      // Helper: build a natural outer Korean skyline building extending seamlessly behind the border!
      const pushOuterBuilding = (bx, by, halfW, halfD, height, seed, cityMode) => {
        const s1 = hash2(seed * 19.3, bx * 0.011), s2 = hash2(by * 0.013, seed * 29.7);
        const roofMat = cityMode ? (s1 > 0.55 ? 'surf_roof_kr_green' : 'surf_roof_gravel') : (s1 > 0.35 ? 'surf_roof_kr_green' : 'surf_shingle_terracotta');
        const wallMat = cityMode
          ? (height > 180 ? 'surf_glass_tower' : s2 > 0.5 ? 'surf_hotel_facade' : 'surf_brick_warm')
          : (s2 > 0.5 ? 'surf_hotel_facade' : 'surf_brick_warm');
        this.box3D(bx - halfW, bx + halfW, by - halfD, by + halfD, 0, height, roofMat, wallMat, [0.92, 0.94, 0.96], [0.88, 0.90, 0.94], 96);
        if (roofMat === 'surf_roof_kr_green') this.krRooftopProps(bx - halfW, bx + halfW, by - halfD, by + halfD, height, s2);
        // Subtle lit night windows on outer skyline buildings (brings the far horizon alive!)
        const wTint = height > 180 ? [0.76, 0.92, 1.0] : [1.0, 0.86, 0.56];
        for (let z = 24; z < height - 22; z += 36) {
          this.windowRowSouth(bx - halfW + 20, bx + halfW - 20, by + halfD, z, z + 19, 52, 26, seed + z, 0.42, wTint);
          this.windowRowSide(bx + halfW, 1, by - halfD + 20, by + halfD - 20, z, z + 19, 54, 26, seed + z + 3, 0.36, wTint);
          this.windowRowSide(bx - halfW, -1, by - halfD + 20, by + halfD - 20, z, z + 19, 54, 26, seed + z + 7, 0.36, wTint);
        }
      };

      // Helper: test whether a border point intersects an actual drivable street!
      const isRoadAtBorder = (dir, bx, by) => {
        if (isCoast) {
          if (dir === 'west' || dir === 'east') {
            const sv = api.shoreV(bx);
            if (by >= sv + 1960 && by <= sv + 2560) return true; // Coastal Boulevard!
            const row = Math.round((by + 460) / 920);
            const ry = row * 920 - 460;
            const rw = (row === -7 || row === -2 || row === 4 || row === 10) ? 200 : 148;
            return ry >= -7100 && Math.abs(by - ry) <= rw;
          } else {
            const col = Math.round((bx + 500) / 1000);
            const rx = col * 1000 - 500;
            const rw = (col === -23 || col === -14 || col === -7 || col === 1 || col === 10 || col === 18) ? 200 : 148;
            return Math.abs(bx - rx) <= rw;
          }
        } else {
          if (dir === 'west' || dir === 'east') {
            const row = Math.round((by + 500) / 1000);
            const ry = row * 1000 - 500;
            const rw = (row === 0 || row === 6 || row % 7 === 0) ? 195 : 140;
            return Math.abs(by - ry) <= rw;
          } else {
            const col = Math.round((bx + 550) / 1100);
            const rx = col * 1100 - 550;
            const rw = (col === 0 || col === -4 || col % 6 === 0) ? 195 : 140;
            return Math.abs(bx - rx) <= rw;
          }
        }
      };

      // Helper: check exit gate state at (dir, coord)
      const exitAtCoord = (dir, coord) => {
        for (const ex of exits) {
          if (ex.dir !== dir) continue;
          const ec = (dir === 'north' || dir === 'south') ? ex.u : ex.v;
          if (Math.abs(coord - ec) <= ex.half - 6) return ex;
        }
        return null;
      };

      // 1) Active Extraction Exits (Emerald Open Arch / Locked Lever Steel Blast Door / Crimson Flesh-Wall Frame)
      for (const ex of exits) {
        if (ex.u < u0 - 700 || ex.u > u1 + 700 || ex.v < v0 - 700 || ex.v > v1 + 700) continue;
        const passable = api.isExitPassable(ex);
        const isLockedLever = ex.active && ex.kind === 'lever' && !ex.unlocked;
        const isWallBoss = ex.active && ex.kind === 'wall' && !ex.wallCleared;
        const beaconCol = !ex.active ? [0.85, 0.25, 0.22] : passable ? [0.22, 0.98, 0.56] : isLockedLever ? [1.0, 0.74, 0.18] : [1.0, 0.22, 0.42];
        const horiz = ex.dir === 'north' || ex.dir === 'south';
        for (const side of [-1, 1]) {
          const pu = horiz ? ex.u + side * (ex.half + 26) : ex.u;
          const pv = horiz ? ex.v : ex.v + side * (ex.half + 26);
          this.box3D(pu - 24, pu + 24, pv - 24, pv + 24, 0, 118, 'surf_stone_urban', 'surf_stone_urban', [0.76, 0.80, 0.86], [0.58, 0.62, 0.68], 64);
          this.box3D(pu - 26, pu + 26, pv - 26, pv + 26, 108, 124, 'white', 'white', beaconCol, beaconCol, 16, 1.55);
        }
        if (passable) {
          if (horiz) {
            this.box3D(ex.u - ex.half - 28, ex.u + ex.half + 28, ex.v - 16, ex.v + 16, 108, 128, 'surf_stone_urban', 'surf_stone_urban', [0.35, 0.42, 0.48], [0.26, 0.32, 0.38], 64);
            this.box3D(ex.u - ex.half + 20, ex.u + ex.half - 20, ex.v - 18, ex.v + 18, 112, 122, 'white', 'white', [0.28, 1.0, 0.62], [0.28, 1.0, 0.62], 16, 1.45);
          } else {
            this.box3D(ex.u - 16, ex.u + 16, ex.v - ex.half - 28, ex.v + ex.half + 28, 108, 128, 'surf_stone_urban', 'surf_stone_urban', [0.35, 0.42, 0.48], [0.26, 0.32, 0.38], 64);
            this.box3D(ex.u - 18, ex.u + 18, ex.v - ex.half + 20, ex.v + ex.half - 20, 112, 122, 'white', 'white', [0.28, 1.0, 0.62], [0.28, 1.0, 0.62], 16, 1.45);
          }
        } else if (isLockedLever) {
          if (horiz) {
            this.box3D(ex.u - ex.half, ex.u + ex.half, ex.v - 22, ex.v + 22, 0, 96, 'surf_rust_hull', 'surf_stone_urban', [0.46, 0.48, 0.54], [0.36, 0.40, 0.46], 64);
            this.box3D(ex.u - ex.half + 12, ex.u + ex.half - 12, ex.v - 24, ex.v + 24, 42, 54, 'white', 'white', [1.0, 0.74, 0.18], [1.0, 0.74, 0.18], 16, 1.35);
          } else {
            this.box3D(ex.u - 22, ex.u + 22, ex.v - ex.half, ex.v + ex.half, 0, 96, 'surf_rust_hull', 'surf_stone_urban', [0.46, 0.48, 0.54], [0.36, 0.40, 0.46], 64);
            this.box3D(ex.u - 24, ex.u + 24, ex.v - ex.half + 12, ex.v + ex.half - 12, 42, 54, 'white', 'white', [1.0, 0.74, 0.18], [1.0, 0.74, 0.18], 16, 1.35);
          }
        } else if (isWallBoss) {
          const outU = ex.dir === 'east' ? 75 : ex.dir === 'west' ? -75 : 0;
          const outV = ex.dir === 'south' ? 75 : ex.dir === 'north' ? -75 : 0;
          if (horiz) this.box3D(ex.u - ex.half, ex.u + ex.half, ex.v + outV - 18, ex.v + outV + 18, 0, 82, 'surf_rust_hull', 'surf_rust_hull', [0.55, 0.16, 0.24], [0.42, 0.12, 0.18], 64, 0.35);
          else this.box3D(ex.u + outU - 18, ex.u + outU + 18, ex.v - ex.half, ex.v + ex.half, 0, 82, 'surf_rust_hull', 'surf_rust_hull', [0.55, 0.16, 0.24], [0.42, 0.12, 0.18], 64, 0.35);
        }
      }

      // 2) Seamless Natural Outer Border Builder (distinguishes ROAD dead-ends vs OFF-ROAD cliffs/buildings + deep multi-row backdrop!)
      const placeNaturalEdge = (dir, bx, by, bxNext, byNext, segIdx) => {
        const ex = exitAtCoord(dir, (dir === 'north' || dir === 'south') ? bx : by);
        if (ex && ex.active) return;

        const horiz = dir === 'north' || dir === 'south';
        const outU = dir === 'east' ? 1 : dir === 'west' ? -1 : 0;
        const outV = dir === 'south' ? 1 : dir === 'north' ? -1 : 0;
        const h1 = hash2(segIdx * 13.7 + (horiz ? 5 : 19), dir.charCodeAt(0) * 7.3);
        const h2 = hash2(segIdx * 29.1 + 3, dir.charCodeAt(0) * 11.9);
        const onRoad = isRoadAtBorder(dir, bx, by);
        const nearCoastBeach = isCoast && by < api.shoreV(bx) + 2050;

        // A) Continuous seamless outer ground quad following the exact organic curve 1,350u outward (ZERO void, ZERO stair-step!)
        const outerGround = nearCoastBeach ? 'sand' : isCoast ? 'coast_grass' : 'concrete';
        const ts = 1 / 118;
        const pA0 = [bx, by, 0.85], pB0 = [bxNext, byNext, 0.85];
        const pA1 = [bx + outU * 1350, by + outV * 1350, 0.85];
        const pB1 = [bxNext + outU * 1350, byNext + outV * 1350, 0.85];
        this.pushQuad(outerGround, pA0, pB0, pB1, pA1, [0, 0, 1],
          [pA0[0] * ts, pA0[1] * ts], [pB0[0] * ts, pB0[1] * ts], [pB1[0] * ts, pB1[1] * ts], [pA1[0] * ts, pA1[1] * ts]);

        const midU = (bx + bxNext) * 0.5, midV = (by + byNext) * 0.5;
        const fu = midU + outU * 42, fv = midV + outV * 42;
        const innerU = midU - outU * 10, innerV = midV - outV * 10;

        if (nearCoastBeach) {
          // COASTLINE BEACH ENDS: Massive 3D Rocky Sea-Cliff Promontory backing the breakwater!
          pushRockyCliff(midU + outU * 130, midV, 140, 145, 95 + Math.round(h1 * 55), segIdx + 1.1, true);
          pushRockyCliff(midU + outU * 420, midV + (h2 - 0.5) * 80, 210, 210, 175 + Math.round(h2 * 70), segIdx + 4.3, true);
          return;
        }

        if (onRoad) {
          // B) ROAD DEAD-END QUARANTINE BLOCKADE: Road visually continues behind a crashed truck/bus pileup + burning car + military checkpoint!
          // Dark smoke-charred road strip continuing outward behind the pileup
          if (horiz) this.groundRect(isCoast ? 'road_coast' : 'road_cobble', midU - 140, outV > 0 ? midV : midV - 650, midU + 140, outV > 0 ? midV + 650 : midV, 1.25, 112);
          else this.groundRect(isCoast ? 'road_coast' : 'road_cobble', outU > 0 ? midU : midU - 650, midV - 140, outU > 0 ? midU + 650 : midU, midV + 140, 1.25, 112);

          // Low continuous military concrete barrier spine behind the crashed vehicles so ZERO visual gaps exist
          if (horiz) {
            this.box3D(midU - 142, midU + 142, fv - 16, fv + 16, 1, 34, 'surf_stone_urban', 'surf_stone_urban', [0.72, 0.75, 0.79], [0.56, 0.59, 0.64], 64);
          } else {
            this.box3D(fu - 16, fu + 16, midV - 142, midV + 142, 1, 34, 'surf_stone_urban', 'surf_stone_urban', [0.72, 0.75, 0.79], [0.56, 0.59, 0.64], 64);
          }

          if (h1 < 0.55) {
            // Jackknifed Korean Blue City Bus / Cargo Semi-Truck wedged straight across the road!
            const isBus = h2 > 0.48;
            const bodyCol = isBus ? [0.18, 0.42, 0.76] : [0.82, 0.84, 0.86];
            const cabCol = isBus ? [0.22, 0.48, 0.82] : [0.74, 0.24, 0.20];
            if (horiz) {
              this.box3D(midU - 108, midU + 44, fv - 32, fv + 32, 6, 74, 'surf_hotel_facade', 'surf_hotel_facade', bodyCol, bodyCol, 72);
              this.box3D(midU + 46, midU + 108, fv - 30, fv + 30, 6, isBus ? 74 : 58, 'white', 'white', cabCol, [cabCol[0] * 0.8, cabCol[1] * 0.8, cabCol[2] * 0.8], 48);
              // Dark shattered windshield/windows band
              this.box3D(midU - 98, midU + 98, fv - 33, fv + 33, 40, 58, 'white', 'white', [0.14, 0.20, 0.28], [0.14, 0.20, 0.28], 32);
              pushFlame(midU + 64, fv - outV * 8, 44, 1.05, segIdx + 0.3);
            } else {
              this.box3D(fu - 32, fu + 32, midV - 108, midV + 44, 6, 74, 'surf_hotel_facade', 'surf_hotel_facade', bodyCol, bodyCol, 72);
              this.box3D(fu - 30, fu + 30, midV + 46, midV + 108, 6, isBus ? 74 : 58, 'white', 'white', cabCol, [cabCol[0] * 0.8, cabCol[1] * 0.8, cabCol[2] * 0.8], 48);
              this.box3D(fu - 33, fu + 33, midV - 98, midV + 98, 40, 58, 'white', 'white', [0.14, 0.20, 0.28], [0.14, 0.20, 0.28], 32);
              pushFlame(fu - outU * 8, midV + 64, 44, 1.05, segIdx + 0.3);
            }
          } else {
            // Crashed Burning Police Cruiser + Civilian Sedan Pileup + Fallen Concrete Utility Pole!
            const alt = Math.sin(time * 11 + segIdx) > 0;
            if (horiz) {
              this.box3D(midU - 106, midU - 12, fv - 26, fv + 26, 4, 34, 'white', 'white', [0.64, 0.22, 0.20], [0.46, 0.16, 0.15], 36);
              this.box3D(midU - 82, midU - 32, fv - 22, fv + 22, 34, 52, 'white', 'white', [0.28, 0.18, 0.18], [0.20, 0.14, 0.16], 32);
              this.box3D(midU + 10, midU + 104, fv - 24, fv + 26, 4, 34, 'white', 'white', [0.90, 0.92, 0.95], [0.18, 0.34, 0.62], 36);
              this.box3D(midU + 32, midU + 82, fv - 20, fv + 22, 34, 52, 'white', 'white', [0.92, 0.94, 0.96], [0.22, 0.30, 0.44], 32);
              this.box3D(midU + 46, midU + 66, fv - 8, fv + 8, 52, 59, 'white', 'white', alt ? [0.28, 0.65, 1] : [1, 0.22, 0.30], alt ? [0.28, 0.65, 1] : [1, 0.22, 0.30], 16, 1.8);
              pushFlame(midU - 52, fv, 38, 1.0, segIdx + 0.7);
            } else {
              this.box3D(fu - 26, fu + 26, midV - 106, midV - 12, 4, 34, 'white', 'white', [0.64, 0.22, 0.20], [0.46, 0.16, 0.15], 36);
              this.box3D(fu - 22, fu + 22, midV - 82, midV - 32, 34, 52, 'white', 'white', [0.28, 0.18, 0.18], [0.20, 0.14, 0.16], 32);
              this.box3D(fu - 24, fu + 26, midV + 10, midV + 104, 4, 34, 'white', 'white', [0.90, 0.92, 0.95], [0.18, 0.34, 0.62], 36);
              this.box3D(fu - 20, fu + 22, midV + 32, midV + 82, 34, 52, 'white', 'white', [0.92, 0.94, 0.96], [0.22, 0.30, 0.44], 32);
              this.box3D(fu - 8, fu + 8, midV + 46, midV + 66, 52, 59, 'white', 'white', alt ? [0.28, 0.65, 1] : [1, 0.22, 0.30], alt ? [0.28, 0.65, 1] : [1, 0.22, 0.30], 16, 1.8);
              pushFlame(fu, midV - 52, 38, 1.0, segIdx + 0.7);
            }
          }
          // Street-side military checkpoint barricades right at the curb edge
          this.addBillboard('spr_roadblock', innerU - (horiz ? 66 : 0), innerV - (horiz ? 0 : 66), 2, 74, 46, false, 0.95);
          this.addBillboard('spr_jersey_barrier', innerU + (horiz ? 58 : 0), innerV + (horiz ? 0 : 58), 2, 72, 40, false, 0);
          this.addBillboard('spr_sandbag', innerU, innerV, 2, 68, 38, h2 > 0.5, 0);
          this.addBillboard('spr_cone', innerU - (horiz ? 18 : 0), innerV - (horiz ? 0 : 18), 2, 26, 32, false, 0);

          // Distant collapsed rubble / cliff / tower framing behind the blocked road (380u outward)
          if (isCoast) {
            pushRockyCliff(midU + outU * 480, midV + outV * 480, 195, 195, 155 + Math.round(h2 * 60), segIdx + 7.2, true);
          } else {
            pushOuterBuilding(midU + outU * 460, midV + outV * 460, 165, 165, 175 + Math.round(h2 * 95), segIdx + 7.2, true);
          }
        } else {
          // C) OFF-ROAD NATURAL BOUNDARY (Zero ugly fence! Real continuous Korean town/city blocks + coastal cliffs & skyline!)
          if (isCoast) {
            // Alternate organically between rugged Pine-Clad Rocky Coastal Hills & Hillside Korean Buildings!
            if (h1 < 0.62) {
              // Layer 1: Rocky coastal cliff face + pine trees hugging the exact town edge
              pushRockyCliff(midU + outU * 118, midV + outV * 118, 138, 138, 78 + Math.round(h2 * 48), segIdx + 0.5, true);
              // Layer 2: Towering coastal mountain ridge behind it (420u outward!)
              if (segIdx % 2 === 0) {
                pushRockyCliff(midU + outU * 420, midV + outV * 420, 240, 240, 175 + Math.round(h1 * 85), segIdx + 3.7, true);
              }
            } else {
              // Layer 1: Natural 2~3 story Korean coastal villa/warehouse sitting right at the border (zero gap!)
              pushOuterBuilding(midU + outU * 115, midV + outV * 115, 135, 135, 86 + Math.round(h2 * 44), segIdx + 1.9, false);
              if (h2 > 0.45) this.addBillboard('spr_pole_broken', innerU, innerV, 2, 72, 134, h1 > 0.5, 1.0);
              else this.addBillboard('spr_pine', innerU + (horiz ? 44 : 0), innerV + (horiz ? 0 : 44), 2, 88, 114, false, 0);
              // Layer 2: Pine mountain rising behind the coastal village houses!
              if (segIdx % 2 === 0) {
                pushRockyCliff(midU + outU * 440, midV + outV * 440, 240, 240, 185 + Math.round(h2 * 75), segIdx + 6.1, true);
              }
            }
          } else {
            // CITY OFF-ROAD BORDERS: Continuous Dense 3-Row Korean Urban Metropolis Skyline!
            // Row 1 (right on the border line, 0..240u outward): Full Korean commercial/residential/warehouse buildings!
            const b1H = 105 + Math.round(h2 * 75);
            pushOuterBuilding(midU + outU * 124, midV + outV * 124, 136, 136, b1H, segIdx + 2.3, true);
            // Subtle street-edge sidewalk barrier / stacked containers sealing any narrow alley shadow between outer buildings
            if (h1 > 0.55) {
              this.addBillboard('spr_jersey_barrier', innerU, innerV, 2, 68, 38, false, 0);
            } else if (h1 < 0.25) {
              this.addBillboard('spr_oil_drum', innerU, innerV, 2, 36, 44, false, 0);
              pushFlame(innerU, innerV, 36, 0.78, segIdx + 9.1);
            }
            // Row 2 (450u outward): Towering Korean Apartment Blocks & Glass High-Rises!
            if (segIdx % 2 === 0) {
              pushOuterBuilding(midU + outU * 465, midV + outV * 465, 210, 210, 195 + Math.round(h1 * 115), segIdx + 5.7, true);
            }
            // Row 3 (860u outward): Far Skyline Silhouette Towers fading into horizon haze!
            if (segIdx % 3 === 0) {
              pushOuterBuilding(midU + outU * 860, midV + outV * 860, 240, 240, 240 + Math.round(h2 * 100), segIdx + 11.3, true);
            }
          }
        }
      };

      const step = 240;
      const minVBound = isCoast ? -12400 : -maxV;
      // 1) West Border (leftEdge(v))
      if (u0 <= -maxU + 4800) {
        const sv0 = Math.max(minVBound, Math.floor(v0 / step) * step - step);
        const sv1 = Math.min(maxV, Math.ceil(v1 / step) * step + step);
        for (let sv = sv0; sv <= sv1; sv += step) {
          const le = api.leftEdge(sv), le2 = api.leftEdge(sv + step);
          if (isCoast && sv < api.shoreV(le) + 60) continue;
          if (Math.min(le, le2) < u0 - 500 || Math.max(le, le2) > u1 + 500) continue;
          placeNaturalEdge('west', le, sv, le2, sv + step, Math.round(sv / step));
        }
      }
      // 2) East Border (rightEdge(v))
      if (u1 >= maxU - 4800) {
        const sv0 = Math.max(minVBound, Math.floor(v0 / step) * step - step);
        const sv1 = Math.min(maxV, Math.ceil(v1 / step) * step + step);
        for (let sv = sv0; sv <= sv1; sv += step) {
          const re = api.rightEdge(sv), re2 = api.rightEdge(sv + step);
          if (isCoast && sv < api.shoreV(re) + 60) continue;
          if (Math.min(re, re2) < u0 - 500 || Math.max(re, re2) > u1 + 500) continue;
          placeNaturalEdge('east', re, sv, re2, sv + step, Math.round(sv / step));
        }
      }
      // 3) South Border (bottomEdge(u))
      if (v1 >= maxV - 4800) {
        const su0 = Math.max(-maxU, Math.floor(u0 / step) * step - step);
        const su1 = Math.min(maxU, Math.ceil(u1 / step) * step + step);
        for (let su = su0; su <= su1; su += step) {
          const be = api.bottomEdge(su), be2 = api.bottomEdge(su + step);
          if (Math.min(be, be2) < v0 - 500 || Math.max(be, be2) > v1 + 500) continue;
          placeNaturalEdge('south', su, be, su + step, be2, Math.round(su / step));
        }
      }
      // 4) North Border (topEdge(u) — City only; Coastline's northern border is the physical Ocean!)
      if (!isCoast && v0 <= -maxV + 4800) {
        const su0 = Math.max(-maxU, Math.floor(u0 / step) * step - step);
        const su1 = Math.min(maxU, Math.ceil(u1 / step) * step + step);
        for (let su = su0; su <= su1; su += step) {
          const te = api.topEdge(su), te2 = api.topEdge(su + step);
          if (Math.min(te, te2) < v0 - 500 || Math.max(te, te2) > v1 + 500) continue;
          placeNaturalEdge('north', su, te, su + step, te2, Math.round(su / step));
        }
      }
    }

    _buildCityBuilding3D(item, scene, time) {
      if (item.kind === 'department_store') {
        const g = scene.vehicleState;
        const playerIn = g && Math.abs((g.x - g.y) * S - item.u) <= item.halfU + 120 && Math.abs((g.x + g.y) * S - item.v) <= item.halfV + 120;
        for (const w of item.walls || []) {
          const u0 = w.u - w.halfU, u1 = w.u + w.halfU, v0 = w.v - w.halfV, v1 = w.v + w.halfV;
          if (w.kind === 'deptCounter') {
            this.box3D(u0, u1, v0, v1, 1, w.height, 'white', 'surf_glass_tower', [0.55, 0.92, 1], [0.35, 0.55, 0.72], 64, 0.35);
          } else {
            const wh = playerIn ? 38 : item.height;
            this.box3D(u0, u1, v0, v1, 1, wh, 'surf_roof_gravel', 'surf_stone_urban', [0.85, 0.88, 0.95], [0.85, 0.88, 0.95], 92);
            this.box3D(u0, u1, v1 - 2, v1 + 2, wh - 5, wh, 'white', 'white', [1, 0.45, 0.85], [1, 0.45, 0.85], 16, 1.3);
          }
        }
        return;
      }

      const a = item.halfU, b = item.halfV, h = item.height;
      const u0 = item.u - a, u1 = item.u + a, v0 = item.v - b, v1 = item.v + b;
      const isLm = item.kind === 'landmark';
      const arch = isLm ? 'landmark' : (item.arch || 'apartment');
      const seed = item.seed || (item.u * 0.013 + item.v * 0.017);
      const sMod = Math.abs(Math.sin(seed * 91.7));

      const roofMat = arch === 'gable' ? (sMod > 0.5 ? 'surf_shingle_terracotta' : 'surf_shingle_ochre')
        : arch === 'kiosk' || arch === 'terrace' ? 'surf_roof_kr_green'
        : arch === 'warehouse' ? 'surf_shingle_slate'
        : (sMod > 0.62 ? 'surf_roof_kr_green' : 'surf_roof_gravel');
      const wallMat = arch === 'gable' ? (sMod > 0.45 ? 'surf_timber_plaster' : 'surf_brick_warm')
        : arch === 'kiosk' ? 'surf_brick_warm'
        : arch === 'skyscraper' ? 'surf_glass_tower'
        : arch === 'warehouse' ? 'surf_stone_urban'
        : (sMod > 0.55 ? 'surf_brick_warm' : 'surf_stone_urban');

      this.buildingShadow(u0, u1, v0, v1, h);
      this.box3D(u0 - 4, u1 + 4, v0 - 4, v1 + 4, 0, 7, 'sidewalk', 'surf_stone_urban', [0.85, 0.85, 0.88], [0.65, 0.65, 0.70], 84);

      if (arch === 'gable') {
        const eaveH = Math.round(h * 0.68), ridgeH = h + 38;
        this.box3D(u0, u1, v0, v1, 8, eaveH, roofMat, wallMat, [1, 1, 1], [1, 1, 1], 92);
        this.gableRoof3D(u0, u1, v0, v1, eaveH - 2, ridgeH, roofMat, wallMat);
        for (let z = 22; z < eaveH - 16; z += 34) {
          this.windowRowSouth(u0 + 20, u1 - 20, v1, z, z + 20, 44, 24, seed + z, 0.72);
          this.windowRowSide(u1, 1, v0 + 20, v1 - 20, z, z + 20, 46, 24, seed + z + 3, 0.60);
          this.windowRowSide(u0, -1, v0 + 20, v1 - 20, z, z + 20, 46, 24, seed + z + 7, 0.60);
        }
        this.box3D(item.u - a * 0.48, item.u - a * 0.28, item.v - b * 0.42, item.v - b * 0.16, eaveH, ridgeH + 22, 'surf_brick_warm', 'surf_brick_warm', [0.9, 0.72, 0.65], [0.75, 0.55, 0.48], 48);
      } else if (arch === 'kiosk') {
        this.box3D(u0, u1, v0, v1, 8, h, roofMat, wallMat, [1, 1, 1], [1, 1, 1], 88);
        this.krRooftopProps(u0, u1, v0, v1, h, sMod);
        this.windowRowSouth(u0 + 16, u1 - 16, v1, 16, Math.min(44, h - 24), 50, 34, seed, 0.95, [1.0, 0.90, 0.62]);
        const tc = hexToRgb(item.trim || '#d97a4a', [0.85, 0.48, 0.30]);
        const awZ = Math.min(h - 24, 50);
        for (let ax = u0 + 6; ax < u1 - 12; ax += 22) {
          const st = Math.round((ax - u0) / 22) % 2 === 0 ? tc : [0.92, 0.90, 0.85];
          this.pushQuad('white', [ax, v1 + 1, awZ], [Math.min(u1 - 4, ax + 21), v1 + 1, awZ], [Math.min(u1 - 4, ax + 21), v1 + 26, awZ - 14], [ax, v1 + 26, awZ - 14], [0, 0.4, 0.9], [0, 0], [1, 0], [1, 1], [0, 1], st);
        }
        // Korean Street-Level Storefront Signboard & Vertical Corner Neon on City Kiosks/Shops!
        if ((u1 - u0) >= 110) {
          const cH = ['h_gukbap', 'h_mart', 'h_hof', 'h_pc', 'h_pharm'][Math.floor(sMod * 5)];
          const cV = ['v_24h', 'v_hof', 'v_pc', 'v_pharm'][Math.floor(hash2(seed, 9.1) * 4)];
          const sw = Math.min((u1 - u0) - 18, 154);
          this.signBoardSouth(cH, item.u - sw * 0.5, item.u + sw * 0.5, v1, Math.max(30, h - 30), h - 3, 1.05);
          this.vertNeonSign(cV, u1, 1, v1, 20, Math.min(h + 6, 94), 26, 1.22);
        }
      } else if (arch === 'skyscraper') {
        const pH = 54, midH = Math.round(h * 0.78);
        this.box3D(u0, u1, v0, v1, 8, pH, 'surf_roof_gravel', 'surf_stone_urban', [0.85, 0.88, 0.92], [0.85, 0.88, 0.92], 96);
        this.box3D(item.u - a * 0.86, item.u + a * 0.86, item.v - b * 0.84, item.v + b * 0.84, pH, midH, 'surf_roof_gravel', 'surf_glass_tower', [0.8, 0.9, 1], [0.9, 0.95, 1], 96);
        this.box3D(item.u - a * 0.66, item.u + a * 0.66, item.v - b * 0.64, item.v + b * 0.64, midH, h, 'surf_roof_gravel', 'surf_glass_tower', [0.85, 0.95, 1], [0.95, 1, 1], 90);
        for (let z = pH + 16; z < midH - 16; z += 30) {
          if (hash2(z, seed * 31) > 0.25) {
            this.windowRowSouth(item.u - a * 0.80, item.u + a * 0.80, item.v + b * 0.84, z, z + 16, 52, 38, seed + z, 0.82, [0.75, 0.92, 1.0]);
          }
        }
        const blink = Math.sin(time * 5 + seed * 10) > 0;
        this.box3D(item.u - 7, item.u + 7, item.v - 7, item.v + 7, h, h + 52, 'white', 'white', [0.7, 0.8, 0.9], [0.6, 0.7, 0.8], 16);
        this.box3D(item.u - 6, item.u + 6, item.v - 6, item.v + 6, h + 52, h + 62, 'white', 'white', [1, 0.2, 0.3], [1, 0.2, 0.3], 16, blink ? 1.8 : 0.2);
      } else {
        // Grand Multi-Story Urban Korean Commercial/Apartment Buildings & Landmarks
        this.box3D(u0, u1, v0, v1, 8, h, roofMat, wallMat, [1, 1, 1], [1, 1, 1], 96);
        if (roofMat === 'surf_roof_kr_green') this.krRooftopProps(u0, u1, v0, v1, h, sMod);
        else this.box3D(u0 - 5, u1 + 5, v0 - 5, v1 + 5, h - 6, h + 6, roofMat, 'surf_stone_urban', [0.92, 0.92, 0.95], [0.72, 0.72, 0.76], 84);
        const wTint = isLm ? hexToRgb(item.role?.winCol || '#ffe08a', [1, 0.88, 0.56]) : [1.0, 0.86, 0.56];
        for (let z = 24; z < h - 22; z += 34) {
          this.windowRowSouth(u0 + 22, u1 - 22, v1, z, z + 20, 48, 26, seed + z, isLm ? 0.85 : 0.62, wTint);
          this.windowRowSide(u1, 1, v0 + 22, v1 - 22, z, z + 20, 52, 26, seed + z + 5, isLm ? 0.75 : 0.52, wTint);
          this.windowRowSide(u0, -1, v0 + 22, v1 - 22, z, z + 20, 52, 26, seed + z + 9, isLm ? 0.75 : 0.52, wTint);
        }
        const neon = isLm ? item.role?.neon : item.neon;
        if (neon) {
          const nc = hexToRgb(neon, [1, 0.75, 0.4]);
          this.box3D(u0 + 14, u1 - 14, v1 - 2, v1 + 4, h + 2, h + 8, 'white', 'white', nc, nc, 16, 1.45);
        }
        // Korean Signboards on City Landmarks & Commercial Terrace Buildings!
        if (isLm && item.type) {
          const lmSign = item.type === 'pharmacy' ? 'h_pharm'
            : item.type === 'restaurant' ? 'h_gukbap'
            : item.type === 'police' ? 'h_police'
            : item.type === 'bank' ? 'h_hotel'
            : 'h_hof';
          const lmVert = item.type === 'pharmacy' ? 'v_pharm' : item.type === 'restaurant' ? 'v_hof' : 'v_24h';
          this.signBoardSouth(lmSign, item.u - 140, item.u + 140, v1, 46, 82, 1.15);
          this.vertNeonSign(lmVert, u1, 1, v1, 36, Math.min(h - 10, 142), 30, 1.25);
        } else if ((arch === 'terrace' || neon) && (u1 - u0) >= 120) {
          const cH = ['h_pc', 'h_hof', 'h_motel', 'h_gukbap'][Math.floor(sMod * 4)];
          const cV = ['v_pc', 'v_hof', 'v_motel', 'v_24h'][Math.floor(sMod * 4)];
          this.signBoardSouth(cH, item.u - 78, item.u + 78, v1, 44, 74, 1.05);
          this.vertNeonSign(cV, u1, 1, v1, 34, Math.min(h - 12, 134), 28, 1.25);
        }
      }
    }

    // -----------------------------------------------------------------------
    // 6. FULL MULTI-PASS WEBGL RENDER (3D WORLD -> WATER -> DECALS -> BILLBOARDS -> SPRITES -> BLOOM -> TILT-SHIFT DoF!)
    // -----------------------------------------------------------------------
    render(targetCanvas, scene, g, time) {
      if (!this.ready || !this.ensureUnderlay(targetCanvas)) return false;
      const gl = this.gl;
      const w = Math.max(1, Math.round(scene.width * (scene.dpr || 1)));
      const h = Math.max(1, Math.round(scene.height * (scene.dpr || 1)));
      this.ensureFBOs(w, h);

      const isCoast = scene.battleMap === 'coast' ? 1.0 : 0.0;
      // Dynamic Midnight (0.0) -> Pre-Dawn (0.35) -> Crimson Sunrise (0.72) -> Blazing Morning (1.0)!
      const dawn = Math.max(0, Math.min(1, typeof scene.dawnProgress === 'number' ? scene.dawnProgress : 0));
      const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      const fogNight = isCoast > 0.5 ? [0.08, 0.14, 0.25] : [0.07, 0.10, 0.19];
      const fogPre   = [0.24, 0.16, 0.28];
      const fogRise  = [0.62, 0.28, 0.18];
      const fogDay   = [0.74, 0.52, 0.34];
      const fogCol = dawn < 0.38 ? mix3(fogNight, fogPre, dawn / 0.38)
        : dawn < 0.74 ? mix3(fogPre, fogRise, (dawn - 0.38) / 0.36)
        : mix3(fogRise, fogDay, (dawn - 0.74) / 0.26);

      // Pack 16 dynamic 3D point lights + 8 screen-projected warm lights for real-time sprite rim-lighting!
      const lCount = this.lights.length;
      const lPosArr = new Float32Array(16 * 4);
      const lColArr = new Float32Array(16 * 3);
      const sprLightUV = new Float32Array(8 * 4);
      const sprLightCol = new Float32Array(8 * 3);
      let sprLightCount = 0;
      for (let i = 0; i < lCount; i++) {
        const L = this.lights[i];
        lPosArr[i * 4] = L.u; lPosArr[i * 4 + 1] = L.v; lPosArr[i * 4 + 2] = L.z; lPosArr[i * 4 + 3] = L.r;
        lColArr[i * 3] = L.col[0]; lColArr[i * 3 + 1] = L.col[1]; lColArr[i * 3 + 2] = L.col[2];
        if (sprLightCount < 8) {
          const spP = projectUVZ(L.u, L.v, 22);
          if (!spP.behind) {
            const uvX = spP.x / Math.max(1, cam.width);
            const uvY = 1 - spP.y / Math.max(1, cam.height);
            if (uvX > -0.25 && uvX < 1.25 && uvY > -0.25 && uvY < 1.25) {
              const radUv = Math.max(0.10, Math.min(0.45, (L.r * spP.scale) / Math.max(1, cam.height)));
              sprLightUV[sprLightCount * 4]     = uvX;
              sprLightUV[sprLightCount * 4 + 1] = uvY;
              sprLightUV[sprLightCount * 4 + 2] = radUv;
              sprLightUV[sprLightCount * 4 + 3] = 1.0;
              sprLightCol[sprLightCount * 3]     = L.col[0];
              sprLightCol[sprLightCount * 3 + 1] = L.col[1];
              sprLightCol[sprLightCount * 3 + 2] = L.col[2];
              sprLightCount++;
            }
          }
        }
      }

      // Vehicle 3D spotlight headlights in (U, V, Z)
      const headOn = (scene.state !== 'briefing' && g && !(typeof g.deathTime === 'number' && g.deathTime >= 0.12)) ? 1.0 : 0.0;
      const gU = g ? (g.x - g.y) * S : 0, gV = g ? (g.x + g.y) * S : 0;
      const hCos = Math.cos(g?.hull || 0), hSin = Math.sin(g?.hull || 0);
      const hDirU = (hCos - hSin) * S, hDirV = (hCos + hSin) * S;

      // ==== PASS 1: RENDER 3D BACKGROUND WORLD INTO FULL-HD FBO (WITHOUT ACTORS — FOR SEPARATED DoF!) ====
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboScene.fbo);
      gl.viewport(0, 0, w, h);
      gl.clearColor(fogCol[0], fogCol[1], fogCol[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // 1A) Dynamic Midnight -> Sunrise Sky Horizon Backdrop
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(this.progSky);
      gl.uniform1f(gl.getUniformLocation(this.progSky, 'uIsCoast'), isCoast);
      gl.uniform1f(gl.getUniformLocation(this.progSky, 'uDawn'), dawn);
      this._drawFullQuad(this.progSky);

      // 1B) All 3D Polygonal World Geometry
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.useProgram(this.progWorld);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.progWorld, 'uVP'), false, cam.vp);
      gl.uniform3fv(gl.getUniformLocation(this.progWorld, 'uCamPos'), cam.eye);
      gl.uniform3fv(gl.getUniformLocation(this.progWorld, 'uFogCol'), fogCol);
      gl.uniform1f(gl.getUniformLocation(this.progWorld, 'uIsCoast'), isCoast);
      gl.uniform1f(gl.getUniformLocation(this.progWorld, 'uDawn'), dawn);
      gl.uniform3f(gl.getUniformLocation(this.progWorld, 'uHeadPos'), gU + hDirU * 48, gV + hDirV * 48, 22);
      gl.uniform2f(gl.getUniformLocation(this.progWorld, 'uHeadDir'), hDirU, hDirV);
      gl.uniform1f(gl.getUniformLocation(this.progWorld, 'uHeadOn'), headOn);
      gl.uniform1i(gl.getUniformLocation(this.progWorld, 'uLightCount'), lCount);
      if (lCount > 0) {
        gl.uniform4fv(gl.getUniformLocation(this.progWorld, 'uLightPos'), lPosArr);
        gl.uniform3fv(gl.getUniformLocation(this.progWorld, 'uLightCol'), lColArr);
      }

      const locPos = gl.getAttribLocation(this.progWorld, 'aPos');
      const locNorm = gl.getAttribLocation(this.progWorld, 'aNorm');
      const locUv = gl.getAttribLocation(this.progWorld, 'aUv');
      const locCol = gl.getAttribLocation(this.progWorld, 'aCol');
      const locEmis = gl.getAttribLocation(this.progWorld, 'aEmis');
      const locTexSize = gl.getUniformLocation(this.progWorld, 'uTexSize');
      const locAlpha = gl.getUniformLocation(this.progWorld, 'uAlpha');
      gl.uniform1f(locAlpha, 1.0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboWorld);
      gl.enableVertexAttribArray(locPos); gl.enableVertexAttribArray(locNorm);
      gl.enableVertexAttribArray(locUv); gl.enableVertexAttribArray(locCol); gl.enableVertexAttribArray(locEmis);
      const stride = 12 * 4;
      gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, stride, 0);
      gl.vertexAttribPointer(locNorm, 3, gl.FLOAT, false, stride, 12);
      gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, stride, 24);
      gl.vertexAttribPointer(locCol, 3, gl.FLOAT, false, stride, 32);
      gl.vertexAttribPointer(locEmis, 1, gl.FLOAT, false, stride, 44);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(gl.getUniformLocation(this.progWorld, 'uTex'), 0);

      const drawBatchDict = (dict, alphaVal) => {
        gl.uniform1f(locAlpha, alphaVal);
        for (const mat of Object.keys(dict)) {
          const arr = dict[mat];
          if (!arr.length) continue;
          gl.bindTexture(gl.TEXTURE_2D, this.getTex(mat));
          const ts = this.texSizes[mat] || [64, 64];
          gl.uniform2f(locTexSize, ts[0], ts[1]);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STREAM_DRAW);
          gl.drawArrays(gl.TRIANGLES, 0, arr.length / 12);
        }
      };
      drawBatchDict(this.batches, 1.0);

      // 1B-FG) Render Foreground Occluding Buildings into fboBldgFg (solid alpha=1.0 for enemy-only occlusion, translucent alpha~0.40 for player occlusion!)
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboBldgFg.fbo);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (this.fgBuildings.length) {
        drawBatchDict(this.bldgFgOpaqueBatches, 1.0);
        drawBatchDict(this.bldgFgFadeBatches, this.playerBldgAlpha);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboScene.fbo);
      gl.viewport(0, 0, w, h);
      gl.disableVertexAttribArray(locNorm); gl.disableVertexAttribArray(locUv); gl.disableVertexAttribArray(locCol); gl.disableVertexAttribArray(locEmis);

      // 1C) Real-Time 3D Reflective Water Shader (Ocean & Park Fountain!)
      if (this.waterVerts.length) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.progWater);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.progWater, 'uVP'), false, cam.vp);
        gl.uniform1f(gl.getUniformLocation(this.progWater, 'uTime'), time);
        gl.uniform1f(gl.getUniformLocation(this.progWater, 'uDawn'), dawn);
        gl.uniform3fv(gl.getUniformLocation(this.progWater, 'uCamPos'), cam.eye);
        gl.uniform3fv(gl.getUniformLocation(this.progWater, 'uFogCol'), fogCol);
        gl.uniform1i(gl.getUniformLocation(this.progWater, 'uLightCount'), lCount);
        if (lCount > 0) {
          gl.uniform4fv(gl.getUniformLocation(this.progWater, 'uLightPos'), lPosArr);
          gl.uniform3fv(gl.getUniformLocation(this.progWater, 'uLightCol'), lColArr);
        }
        const wPos = gl.getAttribLocation(this.progWater, 'aPos');
        const wShore = gl.getAttribLocation(this.progWater, 'aShore');
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboWater);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.waterVerts), gl.STREAM_DRAW);
        gl.enableVertexAttribArray(wPos); gl.enableVertexAttribArray(wShore);
        gl.vertexAttribPointer(wPos, 3, gl.FLOAT, false, 20, 0);
        gl.vertexAttribPointer(wShore, 2, gl.FLOAT, false, 20, 12);
        gl.drawArrays(gl.TRIANGLES, 0, this.waterVerts.length / 5);
        gl.disableVertexAttribArray(wShore);
      }

      // 1D) 3D Perspective Ground Decals (tire tracks, shadows, sight rings, fire fields, chainsaw arcs!)
      gl.useProgram(this.progQuad);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.progQuad, 'uVP'), false, cam.vp);
      gl.uniform1f(gl.getUniformLocation(this.progQuad, 'uDawn'), dawn);
      gl.uniform3fv(gl.getUniformLocation(this.progQuad, 'uFogCol'), fogCol);
      gl.uniform1i(gl.getUniformLocation(this.progQuad, 'uLightCount'), lCount);
      if (lCount > 0) {
        gl.uniform4fv(gl.getUniformLocation(this.progQuad, 'uLightPos'), lPosArr);
        gl.uniform3fv(gl.getUniformLocation(this.progQuad, 'uLightCol'), lColArr);
      }
      const qPos = gl.getAttribLocation(this.progQuad, 'aPos');
      const qUv = gl.getAttribLocation(this.progQuad, 'aUv');
      const qEmis = gl.getAttribLocation(this.progQuad, 'aEmis');
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboQuad);
      gl.enableVertexAttribArray(qPos); gl.enableVertexAttribArray(qUv); gl.enableVertexAttribArray(qEmis);
      gl.vertexAttribPointer(qPos, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(qUv, 2, gl.FLOAT, false, 24, 12);
      gl.vertexAttribPointer(qEmis, 1, gl.FLOAT, false, 24, 20);

      if (this.decalDirty) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.bindTexture(gl.TEXTURE_2D, this.texDecal);
        if (this.decalTexW !== this.decalCanvas.width) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.decalCanvas);
          this.decalTexW = this.decalCanvas.width;
        } else {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.decalCanvas);
        }
        gl.uniform1f(gl.getUniformLocation(this.progQuad, 'uAlphaCut'), 0.01);
        gl.uniform1f(gl.getUniformLocation(this.progQuad, 'uLit'), 0.0);
        const hs = this.decalSpan * 0.5, zD = 4.65;
        const dVerts = new Float32Array([
          cam.u - hs, cam.v - hs, zD, 0, 0, 0,
          cam.u + hs, cam.v - hs, zD, 1, 0, 0,
          cam.u + hs, cam.v + hs, zD, 1, 1, 0,
          cam.u - hs, cam.v - hs, zD, 0, 0, 0,
          cam.u + hs, cam.v + hs, zD, 1, 1, 0,
          cam.u - hs, cam.v + hs, zD, 0, 1, 0
        ]);
        gl.bufferData(gl.ARRAY_BUFFER, dVerts, gl.STREAM_DRAW);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.depthMask(true);
      }

      // 1E) Upright 3D Pixel-Art Billboard Sprites (Trees, Glowing Streetlamps, Boats standing upright in 3D depth buffer!)
      if (this.billboards.length) {
        gl.uniform1f(gl.getUniformLocation(this.progQuad, 'uAlphaCut'), 0.35);
        gl.uniform1f(gl.getUniformLocation(this.progQuad, 'uLit'), 1.0);
        gl.disable(gl.BLEND);
        const bySpr = Object.create(null);
        for (const bb of this.billboards) {
          (bySpr[bb.sprKey] ||= []).push(bb);
        }
        for (const sprKey of Object.keys(bySpr)) {
          const list = bySpr[sprKey];
          const verts = [];
          for (const bb of list) {
            const hw = bb.w * 0.5, uL = bb.flip ? 1 : 0, uR = bb.flip ? 0 : 1;
            // Upright vertical plane facing camera (+V), tilted very slightly toward camera for full Octopath volume!
            const vTop = bb.v - bb.h * 0.16;
            verts.push(
              bb.u - hw, bb.v, bb.z, uL, 1, bb.emis,
              bb.u + hw, bb.v, bb.z, uR, 1, bb.emis,
              bb.u + hw, vTop, bb.z + bb.h, uR, 0, bb.emis,
              bb.u - hw, bb.v, bb.z, uL, 1, bb.emis,
              bb.u + hw, vTop, bb.z + bb.h, uR, 0, bb.emis,
              bb.u - hw, vTop, bb.z + bb.h, uL, 0, bb.emis
            );
          }
          gl.bindTexture(gl.TEXTURE_2D, this.getTex(sprKey));
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STREAM_DRAW);
          gl.drawArrays(gl.TRIANGLES, 0, verts.length / 6);
        }
      }
      gl.disableVertexAttribArray(qUv); gl.disableVertexAttribArray(qEmis);

      // ==== PASS 2: UPLOAD CRISP 2D LAYERED GAMEPLAY SPRITES (FRONT, BEHIND-PLAYER/PROPS, BEHIND-ENEMIES!) ====
      gl.disable(gl.DEPTH_TEST);
      const uploadSpr = (tex, cv, resize) => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        if (resize) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      };
      const needResize = (this.spriteTexW !== this.spriteCanvas.width || this.spriteTexH !== this.spriteCanvas.height);
      uploadSpr(this.texSprite, this.spriteCanvas, needResize);
      uploadSpr(this.texSpriteBehind, this.spriteBehindCanvas, needResize);
      uploadSpr(this.texEnemyBehind, this.enemyBehindCanvas, needResize);
      if (needResize) { this.spriteTexW = this.spriteCanvas.width; this.spriteTexH = this.spriteCanvas.height; }

      // ==== PASS 3: GPU HDR BLOOM EXTRACT (3D WORLD + FOREGROUND BUILDINGS + BRIGHT SPRITE FLAMES) + GAUSSIAN BLUR ====
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboBloomA.fbo);
      gl.viewport(0, 0, this.fboBloomA.w, this.fboBloomA.h);
      gl.useProgram(this.progBloomExtract);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fboScene.tex);
      gl.uniform1i(gl.getUniformLocation(this.progBloomExtract, 'uTex'), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.texSprite);
      gl.uniform1i(gl.getUniformLocation(this.progBloomExtract, 'uSprite'), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.fboBldgFg.tex);
      gl.uniform1i(gl.getUniformLocation(this.progBloomExtract, 'uBldgFg'), 2);
      this._drawFullQuad(this.progBloomExtract);

      // Horizontal blur -> BloomB
      gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboBloomB.fbo);
      gl.useProgram(this.progBlur);
      gl.uniform2f(gl.getUniformLocation(this.progBlur, 'uDir'), 1.8 / this.fboBloomA.w, 0);
      gl.bindTexture(gl.TEXTURE_2D, this.fboBloomA.tex);
      gl.uniform1i(gl.getUniformLocation(this.progBlur, 'uTex'), 0);
      this._drawFullQuad(this.progBlur);

      // Vertical blur -> BloomA
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboBloomA.fbo);
      gl.uniform2f(gl.getUniformLocation(this.progBlur, 'uDir'), 0, 1.8 / this.fboBloomA.h);
      gl.bindTexture(gl.TEXTURE_2D, this.fboBloomB.tex);
      this._drawFullQuad(this.progBlur);

      // ==== PASS 4: FINAL HD-2D COMPOSITE (BACKGROUND DoF -> BEHIND ACTORS -> FOREGROUND BUILDINGS [TRANSLUCENT FOR PLAYER] -> ENEMY-ONLY X-RAY OUTLINE -> FRONT ACTORS -> BLOOM) ====
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.useProgram(this.progFinal);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fboScene.tex);
      gl.uniform1i(gl.getUniformLocation(this.progFinal, 'uScene'), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fboBloomA.tex);
      gl.uniform1i(gl.getUniformLocation(this.progFinal, 'uBloom'), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.texSprite);
      gl.uniform1i(gl.getUniformLocation(this.progFinal, 'uSprite'), 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.texSpriteBehind);
      gl.uniform1i(gl.getUniformLocation(this.progFinal, 'uSpriteBehind'), 3);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.texEnemyBehind);
      gl.uniform1i(gl.getUniformLocation(this.progFinal, 'uEnemyBehind'), 4);
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.fboBldgFg.tex);
      gl.uniform1i(gl.getUniformLocation(this.progFinal, 'uBldgFg'), 5);
      gl.uniform2f(gl.getUniformLocation(this.progFinal, 'uTexel'), 1 / w, 1 / h);
      gl.uniform1f(gl.getUniformLocation(this.progFinal, 'uTime'), time);
      gl.uniform1f(gl.getUniformLocation(this.progFinal, 'uIsCoast'), isCoast);
      gl.uniform1f(gl.getUniformLocation(this.progFinal, 'uDawn'), dawn);
      gl.uniform1i(gl.getUniformLocation(this.progFinal, 'uSprLightCount'), sprLightCount);
      if (sprLightCount > 0) {
        gl.uniform4fv(gl.getUniformLocation(this.progFinal, 'uSprLightUV'), sprLightUV);
        gl.uniform3fv(gl.getUniformLocation(this.progFinal, 'uSprLightCol'), sprLightCol);
      }
      this._drawFullQuad(this.progFinal);
      gl.activeTexture(gl.TEXTURE0);

      return true;
    }

    _drawFullQuad(prog) {
      const gl = this.gl;
      const loc = gl.getAttribLocation(prog, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboFull);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  let engine = null;
  function instance() {
    if (!engine) engine = new HD2DEngine();
    return engine;
  }

  function isActive() { return cam.active; }
  function setActive(v) { cam.active = !!v; }

  globalThis.IronHD2D = {
    cam,
    isActive,
    setActive,
    updateCamera,
    projectUVZ,
    projectWorld,
    unprojectScreen,
    visibleWorld,
    isScreenVisible,
    instance
  };
})();
