/* Octopath Traveler–Inspired HD-2D Pixel-Art Tileset, Architectural Textures & Diorama Props (IronOctopath)
 * - Pre-baked offscreen pixel-art ground tiles (world-locked CanvasPatterns, zero runtime overhead!)
 * - Pre-baked pixel-art roof shingle & masonry/half-timber wall patterns anchored cleanly to each 3D building
 * - Hand-pixeled HD-2D diorama sprites: lush layered Pine/Oak trees, ornate glowing streetlamps, wooden fishing boats
 * - Signature Octopath HD-2D atmosphere pass: warm golden lantern bloom pools, soft tilt-shift diorama depth bands,
 *   and gently drifting luminous pixel dust motes / coastal fireflies!
 */
(() => {
  'use strict';
  const TAU = Math.PI * 2;

  function hash(a, b) {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function makeCanvas(w, h, drawFn) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    drawFn(g, w, h);
    return cv;
  }

  // Helper: draw integer pixel block (1 texel = scale px on offscreen tile)
  function px(g, col, x, y, w = 1, h = 1, s = 4) {
    g.fillStyle = col;
    g.fillRect(x * s, y * s, w * s, h * s);
  }

  // =========================================================================
  // 1. PRE-BAKED OCTOPATH HD-2D PIXEL GROUND TILES (128x128 = 32x32 pixel art!)
  // =========================================================================
  const TILES = {};

  function buildGroundTiles() {
    if (TILES.road_cobble) return;

    // 1) Weathered Urban Slate Cobblestone / Pixel Asphalt (Octopath Clockbank / New Delsta style!)
    TILES.road_cobble = makeCanvas(128, 128, g => {
      g.fillStyle = '#191f2a'; g.fillRect(0, 0, 128, 128);
      const S = 4; // 32x32 pixel grid
      for (let row = 0; row < 8; row++) {
        const y0 = row * 4;
        const off = (row % 2) * 4;
        for (let col = -1; col < 5; col++) {
          const x0 = col * 8 + off;
          const n = hash(col * 3.1 + row * 1.7, row * 5.3 + 2);
          const base = n > 0.76 ? '#2d3545' : n > 0.42 ? '#262e3c' : n > 0.16 ? '#222936' : '#1e2531';
          const hi   = n > 0.65 ? '#3e485c' : '#343d4f';
          const sh   = '#131821';
          // Stone body (leave 1px mortar seam on bottom & right)
          for (let dx = 0; dx < 7; dx++) {
            const wx = ((x0 + dx) % 32 + 32) % 32;
            px(g, hi, wx, y0, 1, 1, S);
            px(g, base, wx, y0 + 1, 1, 2, S);
            px(g, sh, wx, y0 + 3, 1, 1, S);
          }
          // Subtle bevel shadow & occasional weathered ochre pebble or moss speck
          const wx0 = ((x0) % 32 + 32) % 32;
          px(g, '#161b24', wx0, y0, 1, 3, S);
          if (n > 0.88) px(g, '#524b3d', ((x0 + 3) % 32 + 32) % 32, y0 + 1, 1, 1, S);
          if (n < 0.08) px(g, '#294032', ((x0 + 5) % 32 + 32) % 32, y0 + 2, 1, 1, S);
        }
      }
    });

    // 2) Coastal Village / Side-Street Warm Stone Flagstone Lane
    TILES.road_lane = makeCanvas(128, 128, g => {
      g.fillStyle = '#242930'; g.fillRect(0, 0, 128, 128);
      const S = 4;
      for (let row = 0; row < 8; row++) {
        const y0 = row * 4, off = (row % 2) * 3;
        for (let col = -1; col < 6; col++) {
          const x0 = col * 6 + off;
          const n = hash(col * 4.7 + 9, row * 3.3 + 5);
          const base = n > 0.72 ? '#44464a' : n > 0.36 ? '#3a3d42' : '#32353b';
          const hi   = n > 0.55 ? '#585754' : '#4a4c50';
          for (let dx = 0; dx < 5; dx++) {
            const wx = ((x0 + dx) % 32 + 32) % 32;
            px(g, hi, wx, y0, 1, 1, S);
            px(g, base, wx, y0 + 1, 1, 2, S);
            px(g, '#1e2229', wx, y0 + 3, 1, 1, S);
          }
          if (n > 0.86) px(g, '#695f4b', ((x0 + 2) % 32 + 32) % 32, y0 + 1, 1, 1, S);
        }
      }
    });

    // 3) Warm Sandstone Sidewalk & Town Square Pavers
    TILES.sidewalk = makeCanvas(128, 128, g => {
      g.fillStyle = '#333236'; g.fillRect(0, 0, 128, 128);
      const S = 4;
      for (let ty = 0; ty < 4; ty++) {
        for (let tx = 0; tx < 4; tx++) {
          const x0 = tx * 8, y0 = ty * 8;
          const n = hash(tx * 7.1 + 1, ty * 5.9 + 3);
          const base = n > 0.68 ? '#5c584e' : n > 0.35 ? '#504e49' : '#464544';
          const hi   = '#736c5e';
          const sh   = '#2e2e33';
          px(g, base, x0, y0, 7, 7, S);
          px(g, hi, x0, y0, 7, 1, S);
          px(g, hi, x0, y0, 1, 6, S);
          px(g, sh, x0 + 7, y0, 1, 8, S);
          px(g, sh, x0, y0 + 7, 8, 1, S);
          if (n > 0.78) px(g, '#3d4c36', x0 + 6, y0 + 6, 1, 1, S); // tiny moss pixel in corner
          if (n < 0.25) px(g, '#3b3a3c', x0 + 3, y0 + 3, 2, 1, S); // weathered stone crack
        }
      }
    });

    // 4) Iconic Octopath Lush Layered Pixel Meadow Grass (with blade tufts & tiny wildflowers!)
    TILES.grass = makeCanvas(128, 128, g => {
      g.fillStyle = '#25422c'; g.fillRect(0, 0, 128, 128);
      const S = 4;
      // Soft painterly turf mottling
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const n = hash(x * 1.3 + 4, y * 1.9 + 8);
          if (n > 0.76) px(g, '#2e5234', x, y, 1, 1, S);
          else if (n < 0.20) px(g, '#1c3423', x, y, 1, 1, S);
        }
      }
      // Clustered 16-bit Octopath grass blades (dark base + olive-emerald stem + warm sunlit tip!)
      for (let i = 0; i < 24; i++) {
        const bx = Math.floor(hash(i * 5.3, 11.7) * 30);
        const by = Math.floor(hash(13.1, i * 7.9) * 29) + 2;
        px(g, '#182d1f', bx, by, 3, 1, S);
        px(g, '#3b663d', bx, by - 1, 1, 1, S);
        px(g, '#477844', bx + 1, by - 1, 1, 1, S);
        px(g, '#3b663d', bx + 2, by - 1, 1, 1, S);
        if (i % 2 === 0) px(g, '#669452', bx + 1, by - 2, 1, 1, S);
        // Scattered warm wildflowers (golden buttercup / soft clover!)
        if (i === 3 || i === 15) px(g, '#e6cc7a', bx + 1, by - 2, 1, 1, S);
        if (i === 9) px(g, '#e6a593', bx, by - 2, 1, 1, S);
      }
    });

    // 5) Natural Pale-Ivory Korean Swimming-Beach Sand (해운대·광안리 백사장 — crisp & natural under both Midnight & Morning sun!)
    TILES.sand = makeCanvas(128, 128, g => {
      g.fillStyle = '#bfb092'; g.fillRect(0, 0, 128, 128);
      const S = 4;
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const wave = Math.sin((x + y * 0.55) * 0.44);
          const n = hash(x * 2.3 + 1, y * 3.1 + 7);
          if (wave > 0.50 && n > 0.22) px(g, '#cfc0a2', x, y, 1, 1, S);
          else if (wave < -0.56 && n > 0.32) px(g, '#ab9c7e', x, y, 1, 1, S);
          else if (n > 0.87) px(g, '#ddd0b4', x, y, 1, 1, S);
          else if (n < 0.08) px(g, '#9a8b6f', x, y, 1, 1, S);
        }
      }
      // Sun-bleached white seashells, tiny coral starfish & quartz glints
      px(g, '#f7f1e3', 6, 9, 1, 1, S); px(g, '#de9680', 22, 18, 2, 1, S);
      px(g, '#de9680', 22, 17, 1, 2, S); px(g, '#c9bca0', 14, 26, 2, 1, S);
      px(g, '#f5efe2', 27, 5, 1, 1, S);
    });

    // 5B) Sun-Bleached Sand-Dusted Coastal Road (clearly distinct from City's dark urban asphalt!)
    TILES.road_coast = makeCanvas(128, 128, g => {
      g.fillStyle = '#5c5548'; g.fillRect(0, 0, 128, 128);
      const S = 4;
      for (let row = 0; row < 8; row++) {
        const y0 = row * 4, off = (row % 2) * 4;
        for (let col = -1; col < 5; col++) {
          const x0 = col * 8 + off;
          const n = hash(col * 3.7 + row * 2.1, row * 4.9 + 5);
          const base = n > 0.72 ? '#736854' : n > 0.38 ? '#665d4d' : '#595246';
          const hi   = n > 0.62 ? '#877a63' : '#786d59';
          for (let dx = 0; dx < 7; dx++) {
            const wx = ((x0 + dx) % 32 + 32) % 32;
            px(g, hi, wx, y0, 1, 1, S);
            px(g, base, wx, y0 + 1, 1, 2, S);
            px(g, '#474137', wx, y0 + 3, 1, 1, S);
          }
          // Golden wind-blown beach sand dusting crevices!
          if (n > 0.78) px(g, '#b8a276', ((x0 + 2) % 32 + 32) % 32, y0 + 2, 2, 1, S);
          if (n < 0.16) px(g, '#a38f67', ((x0 + 5) % 32 + 32) % 32, y0 + 1, 1, 1, S);
        }
      }
    });

    // 5C) Sun-Warmed Coastal Dune Grass (bright coastal sea-oat turf mixed with golden sand patches!)
    TILES.coast_grass = makeCanvas(128, 128, g => {
      g.fillStyle = '#4e6b44'; g.fillRect(0, 0, 128, 128);
      const S = 4;
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const n = hash(x * 1.7 + 9, y * 2.3 + 3);
          if (n > 0.78) px(g, '#9e8c63', x, y, 1, 1, S);      // sandy dune patch peeking through!
          else if (n > 0.60) px(g, '#61804f', x, y, 1, 1, S);
          else if (n < 0.18) px(g, '#3d5738', x, y, 1, 1, S);
        }
      }
      for (let i = 0; i < 20; i++) {
        const bx = Math.floor(hash(i * 6.1, 13.3) * 30);
        const by = Math.floor(hash(17.7, i * 5.9) * 29) + 2;
        px(g, '#324a2e', bx, by, 3, 1, S);
        px(g, '#6c9154', bx, by - 1, 2, 1, S);
        px(g, '#8cb068', bx + 1, by - 2, 1, 1, S);
        if (i % 5 === 0) px(g, '#f0d88b', bx + 1, by - 2, 1, 1, S);
      }
    });

    // 6) Natural Wave-Washed Warm Sandy Swimming-Beach Shoreline (해수욕장 젖은 모래 — ZERO gray mudflat!)
    TILES.wet_sand = makeCanvas(128, 128, g => {
      g.fillStyle = '#a89674'; g.fillRect(0, 0, 128, 128);
      const S = 4;
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const wave = Math.sin((x * 0.65 + y * 0.45) * 0.42);
          const n = hash(x * 3.7, y * 2.9);
          if (wave > 0.48 && n > 0.25) px(g, '#b9a784', x, y, 1, 1, S);
          else if (n < 0.20) px(g, '#948363', x, y, 1, 1, S);
          else if (n > 0.84) px(g, '#c8b694', x, y, 1, 1, S);
          if (y % 9 === 0 && (x + y) % 6 === 0) px(g, '#e4dac4', x, y, 2, 1, S);
        }
      }
    });

    // 7) 3-Frame Animated Octopath Prussian-Teal Pixel Ocean Waves!
    for (let f = 0; f < 3; f++) {
      TILES['ocean_' + f] = makeCanvas(128, 128, g => {
        g.fillStyle = '#17364a'; g.fillRect(0, 0, 128, 128);
        const S = 4;
        const shift = f * 11;
        // Subtle deep current bands
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            const wx = (x + shift) % 32;
            const n = hash(x * 1.7 + f * 3, y * 2.3);
            if (((y + Math.floor(wx / 8)) % 4 === 0) && n > 0.35) px(g, '#1e465e', x, y, 1, 1, S);
            else if (n < 0.14) px(g, '#112a3b', x, y, 1, 1, S);
          }
        }
        // Crisp 16-bit stepped wave crests & sparkling moonlit/sunlit foam pixels!
        const crests = [[3, 4], [18, 8], [9, 14], [25, 19], [4, 24], [19, 28]];
        for (const [cx, cy] of crests) {
          const x = (cx + shift) % 32;
          const wrap = (dx, dy, col) => px(g, col, (x + dx + 32) % 32, (cy + dy + 32) % 32, 1, 1, S);
          wrap(0, 1, '#265c75'); wrap(1, 0, '#2e6e8a'); wrap(2, 0, '#448ca6');
          wrap(3, 0, '#448ca6'); wrap(4, 0, '#2e6e8a'); wrap(5, 1, '#265c75');
          // Shimmer highlight pixel cycling smoothly per frame!
          wrap(2 + (f % 2), 0, '#9be2eb');
          if ((cx + f) % 2 === 0) wrap(3, -1, '#d8f7fa');
        }
      });
    }

    // 8) Aged Cedar Harbor Pier / Cafe Boardwalk Pixel Planks
    TILES.wood_pier = makeCanvas(128, 128, g => {
      g.fillStyle = '#5c432d'; g.fillRect(0, 0, 128, 128);
      const S = 4;
      for (let col = 0; col < 8; col++) {
        const x0 = col * 4;
        const n = hash(col * 6.1, 2.3);
        const mid = n > 0.65 ? '#75563b' : n > 0.32 ? '#664a32' : '#59402b';
        const hi  = n > 0.5 ? '#8c694a' : '#7a5a3e';
        px(g, hi, x0, 0, 1, 32, S);
        px(g, mid, x0 + 1, 0, 2, 32, S);
        px(g, '#302115', x0 + 3, 0, 1, 32, S); // crisp plank gap
        // Cross butt-joint & iron nail heads!
        const jy = ((col * 11 + 5) % 28) + 2;
        px(g, '#2b1d12', x0, jy, 3, 1, S);
        px(g, '#29221c', x0 + 1, jy - 2, 1, 1, S);
        px(g, '#29221c', x0 + 1, jy + 2, 1, 1, S);
        // Wood grain fleck
        px(g, '#4d3623', x0 + 2, (jy + 9) % 32, 1, 3, S);
      }
    });

    // 9) Warm Terracotta / Sienna Villa Brick Courtyard
    TILES.terracotta = makeCanvas(128, 128, g => {
      g.fillStyle = '#38251f'; g.fillRect(0, 0, 128, 128);
      const S = 4;
      for (let row = 0; row < 8; row++) {
        const y0 = row * 4, off = (row % 2) * 4;
        for (let col = -1; col < 5; col++) {
          const x0 = col * 8 + off;
          const n = hash(col * 5.1 + row, row * 4.3);
          const base = n > 0.65 ? '#734d3e' : n > 0.3 ? '#634135' : '#57382e';
          const hi = '#8c6250';
          for (let dx = 0; dx < 7; dx++) {
            const wx = ((x0 + dx) % 32 + 32) % 32;
            px(g, hi, wx, y0, 1, 1, S);
            px(g, base, wx, y0 + 1, 1, 2, S);
            px(g, '#2e1e19', wx, y0 + 3, 1, 1, S);
          }
        }
      }
    });

    // 10) Checkered Department Store Pixel Marble
    TILES.marble = makeCanvas(128, 128, g => {
      const S = 4;
      for (let ty = 0; ty < 2; ty++) {
        for (let tx = 0; tx < 2; tx++) {
          const light = (tx + ty) % 2 === 0;
          const x0 = tx * 16, y0 = ty * 16;
          px(g, light ? '#5c6270' : '#323947', x0, y0, 16, 16, S);
          px(g, light ? '#737987' : '#404859', x0, y0, 15, 1, S);
          px(g, light ? '#737987' : '#404859', x0, y0, 1, 15, S);
          px(g, '#232833', x0 + 15, y0, 1, 16, S);
          px(g, '#232833', x0, y0 + 15, 16, 1, S);
          // Subtle diagonal marble vein pixels
          const vc = light ? '#4e5461' : '#3d4657';
          px(g, vc, x0 + 4, y0 + 5, 3, 1, S); px(g, vc, x0 + 7, y0 + 6, 4, 1, S);
          px(g, vc, x0 + 10, y0 + 11, 3, 1, S);
        }
      }
    });

    // 11) Industrial Riveted Concrete Slabs
    TILES.concrete = makeCanvas(128, 128, g => {
      g.fillStyle = '#333840'; g.fillRect(0, 0, 128, 128);
      const S = 4;
      for (let ty = 0; ty < 2; ty++) {
        for (let tx = 0; tx < 2; tx++) {
          const x0 = tx * 16, y0 = ty * 16;
          const n = hash(tx * 3.1, ty * 7.7);
          px(g, n > 0.5 ? '#3d434d' : '#363c45', x0 + 1, y0 + 1, 14, 14, S);
          px(g, '#4f5661', x0 + 1, y0 + 1, 14, 1, S);
          px(g, '#22262e', x0, y0, 16, 1, S); px(g, '#22262e', x0, y0, 1, 16, S);
          // Corner bolt rivets & subtle rust speckles
          px(g, '#252a32', x0 + 2, y0 + 2, 1, 1, S); px(g, '#252a32', x0 + 13, y0 + 2, 1, 1, S);
          px(g, '#252a32', x0 + 2, y0 + 13, 1, 1, S); px(g, '#252a32', x0 + 13, y0 + 13, 1, 1, S);
          if (n > 0.45) px(g, '#5e4434', x0 + 6, y0 + 9, 2, 1, S);
        }
      }
    });

    // 12) Outer Quarantine Border Twilight Stone/Earth
    TILES.wasteland = makeCanvas(128, 128, g => {
      g.fillStyle = '#121824'; g.fillRect(0, 0, 128, 128);
      const S = 4;
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const n = hash(x * 3.3, y * 4.1);
          if (n > 0.86) px(g, '#1c2434', x, y, 2, 1, S);
          else if (n < 0.12) px(g, '#0c101a', x, y, 1, 1, S);
        }
      }
    });

    // 13) Authentic South Korean Pedestrian Sidewalk Interlocking Paving Blocks (한국 보도블록 인도!)
    TILES.kr_sidewalk = makeCanvas(128, 128, g => {
      g.fillStyle = '#5c5856'; g.fillRect(0, 0, 128, 128);
      const S = 4; // 32x32 logical pixels -> crisp interlocking Korean brick pavers!
      for (let row = 0; row < 8; row++) {
        const y0 = row * 4, off = (row % 2) * 4;
        for (let col = -1; col < 5; col++) {
          const x0 = col * 8 + off;
          const n = hash(col * 5.7 + row, row * 3.9);
          // Iconic Korean alternating warm-salmon terracotta & light stone-gray sidewalk paving bricks!
          const isCoral = ((col + row) & 3) === 0;
          const body = isCoral
            ? (n > 0.5 ? '#9e7066' : '#8c6158')
            : (n > 0.65 ? '#999794' : n > 0.30 ? '#878582' : '#7a7875');
          const hi = isCoral ? '#b5867b' : '#b0aeaa';
          const sh = '#4d4a49';
          for (let dx = 0; dx < 7; dx++) {
            const wx = ((x0 + dx) % 32 + 32) % 32;
            px(g, hi, wx, y0, 1, 1, S);
            px(g, body, wx, y0 + 1, 1, 2, S);
            px(g, sh, wx, y0 + 3, 1, 1, S);
          }
          px(g, sh, ((x0 + 7) % 32 + 32) % 32, y0, 1, 4, S);
        }
      }
    });
  }

  // =========================================================================
  // 2. PRE-BAKED BUILDING ROOF SHINGLES & MASONRY/TIMBER PIXEL WALL PATTERNS
  // =========================================================================
  const SURFACES = {};

  function buildSurfaceTiles() {
    if (SURFACES.shingle_terracotta) return;
    const S = 2; // 32x32 crisp pixel art -> 64x64 screen-space tile!

    const makeShingle = (dark, mid, hi, shadow) => makeCanvas(64, 64, g => {
      g.fillStyle = shadow; g.fillRect(0, 0, 64, 64);
      for (let row = 0; row < 8; row++) {
        const y0 = row * 4, off = (row % 2) * 2;
        for (let col = -1; col < 9; col++) {
          const x0 = col * 4 + off;
          const n = hash(col * 3.7 + row, row * 6.1);
          const body = n > 0.65 ? hi : n > 0.25 ? mid : dark;
          for (let dx = 0; dx < 3; dx++) {
            const wx = ((x0 + dx) % 32 + 32) % 32;
            px(g, dx === 1 ? hi : body, wx, y0, 1, 1, S);
            px(g, body, wx, y0 + 1, 1, 2, S);
            px(g, shadow, wx, y0 + 3, 1, 1, S);
          }
          px(g, shadow, ((x0 + 3) % 32 + 32) % 32, y0, 1, 4, S);
        }
      }
    });

    SURFACES.shingle_terracotta = makeShingle('#733c2f', '#8f4d3b', '#ad634c', '#422019');
    SURFACES.shingle_slate      = makeShingle('#384659', '#495b70', '#60758c', '#202936');
    SURFACES.shingle_teal       = makeShingle('#2b5254', '#3b6b6e', '#528a8c', '#183033');
    SURFACES.shingle_ochre      = makeShingle('#705836', '#8a6d43', '#a88856', '#42331e');

    SURFACES.roof_gravel = makeCanvas(64, 64, g => {
      g.fillStyle = '#3f4652'; g.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const n = hash(x * 2.9, y * 3.7);
          if (x % 16 === 0 || y % 16 === 0) px(g, '#2b303a', x, y, 1, 1, S);
          else if (n > 0.78) px(g, '#525b69', x, y, 1, 1, S);
          else if (n < 0.18) px(g, '#323842', x, y, 1, 1, S);
        }
      }
    });

    // Running-bond Octopath weathered brick wall
    SURFACES.brick_warm = makeCanvas(64, 64, g => {
      g.fillStyle = '#2d1c18'; g.fillRect(0, 0, 64, 64);
      for (let row = 0; row < 10; row++) {
        const y0 = row * 3, off = (row % 2) * 3;
        for (let col = -1; col < 6; col++) {
          const x0 = col * 6 + off;
          const n = hash(col * 4.3 + row, row * 5.7);
          const b = n > 0.7 ? '#7d4d3e' : n > 0.35 ? '#694034' : '#57352c';
          for (let dx = 0; dx < 5; dx++) {
            const wx = ((x0 + dx) % 32 + 32) % 32;
            px(g, b, wx, y0, 1, 2, S);
          }
        }
      }
    });

    // Classic Octopath Medieval/Coastal Half-Timbered Warm Plaster Wall!
    SURFACES.timber_plaster = makeCanvas(64, 64, g => {
      g.fillStyle = '#756856'; g.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const n = hash(x * 3.1, y * 2.7);
          if (n > 0.78) px(g, '#877965', x, y, 1, 1, S);
          else if (n < 0.18) px(g, '#635848', x, y, 1, 1, S);
        }
      }
      // Dark oak vertical & horizontal timber framing beams!
      px(g, '#38281d', 0, 0, 2, 32, S);
      px(g, '#4d3828', 1, 0, 1, 32, S);
      px(g, '#38281d', 16, 0, 2, 32, S);
      px(g, '#38281d', 0, 0, 32, 2, S);
      px(g, '#38281d', 0, 16, 32, 2, S);
      px(g, '#4d3828', 0, 17, 32, 1, S);
    });

    // Urban Ashlar Masonry Stone Wall
    SURFACES.stone_urban = makeCanvas(64, 64, g => {
      g.fillStyle = '#242a34'; g.fillRect(0, 0, 64, 64);
      for (let row = 0; row < 8; row++) {
        const y0 = row * 4, off = (row % 2) * 4;
        for (let col = -1; col < 5; col++) {
          const x0 = col * 8 + off;
          const n = hash(col * 5.3, row * 3.9);
          const b = n > 0.65 ? '#4e5869' : n > 0.3 ? '#424b59' : '#38404d';
          for (let dx = 0; dx < 7; dx++) {
            const wx = ((x0 + dx) % 32 + 32) % 32;
            px(g, '#5d687a', wx, y0, 1, 1, S);
            px(g, b, wx, y0 + 1, 1, 2, S);
          }
        }
      }
    });

    // Rustic Coastal Clapboard Wood Siding
    SURFACES.wood_siding = makeCanvas(64, 64, g => {
      g.fillStyle = '#574333'; g.fillRect(0, 0, 64, 64);
      for (let row = 0; row < 8; row++) {
        const y0 = row * 4;
        const n = hash(row * 7.1, 3.3);
        px(g, n > 0.5 ? '#755c47' : '#6b533f', 0, y0, 32, 1, S);
        px(g, n > 0.5 ? '#614b39' : '#574333', 0, y0 + 1, 32, 2, S);
        px(g, '#2e2219', 0, y0 + 3, 32, 1, S);
      }
    });

    // Pixelated Glass Curtain-Wall Skyscraper
    SURFACES.glass_tower = makeCanvas(64, 64, g => {
      g.fillStyle = '#1d2f42'; g.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 32; y += 4) {
        px(g, '#2c4a66', 0, y, 32, 3, S);
        for (let x = 0; x < 32; x += 8) {
          px(g, '#142230', x, y, 1, 4, S);
          if ((x + y) % 16 === 0) px(g, '#568bb0', x + 2, y + 1, 3, 1, S);
        }
      }
    });

    // Rusted Steel Freighter Shipwreck Hull
    SURFACES.rust_hull = makeCanvas(64, 64, g => {
      g.fillStyle = '#4f2a1f'; g.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const n = hash(x * 3.7, y * 2.9);
          if (y % 8 === 0) px(g, '#2b150e', x, y, 1, 1, S);
          else if (x % 16 === 0) px(g, '#361b13', x, y, 1, 1, S);
          else if (n > 0.78) px(g, '#7a422d', x, y, 2, 1, S);
          else if (n < 0.16) px(g, '#3b1f17', x, y, 1, 1, S);
        }
      }
    });

    // Iconic South Korean Emerald-Green Urethane Waterproof Rooftop (한국 옥상 초록 우레탄 방수!)
    SURFACES.roof_kr_green = makeCanvas(64, 64, g => {
      g.fillStyle = '#2d6e52'; g.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const n = hash(x * 3.1, y * 4.3);
          if (x === 0 || y === 0 || x === 31 || y === 31) px(g, '#526166', x, y, 1, 1, S);
          else if (x === 1 || y === 1) px(g, '#1f4f3b', x, y, 1, 1, S);
          else if (n > 0.80) px(g, '#398564', x, y, 1, 1, S);
          else if (n < 0.15) px(g, '#235942', x, y, 1, 1, S);
        }
      }
      // Subtle roof drainage seam lines
      px(g, '#21543e', 16, 2, 1, 28, S);
      px(g, '#21543e', 2, 16, 28, 1, S);
    });

    // Modern Korean Beachfront Hotel Ivory-Cream Stone & Balcony Facade (한국 해변 오션뷰 호텔 외벽!)
    SURFACES.hotel_facade = makeCanvas(64, 64, g => {
      g.fillStyle = '#cfc9be'; g.fillRect(0, 0, 64, 64);
      for (let row = 0; row < 4; row++) {
        const y0 = row * 8;
        // Bright ivory architectural cladding band
        px(g, '#e3ddd2', 0, y0, 32, 2, S);
        px(g, '#c2bbb0', 0, y0 + 2, 32, 4, S);
        // Subtle shadow line under balcony slab + vertical joint dividers
        px(g, '#7c828c', 0, y0 + 6, 32, 1, S);
        px(g, '#969188', 0, y0 + 7, 32, 1, S);
        for (let cx = 0; cx < 32; cx += 8) px(g, '#a8a298', cx, y0, 1, 6, S);
      }
    });
  }

  // Pattern cache per CanvasRenderingContext2D (WeakMap so offscreen/main contexts never leak!)
  const patCache = new WeakMap();

  function getPatternMap(ctx) {
    let map = patCache.get(ctx);
    if (!map) { map = Object.create(null); patCache.set(ctx, map); }
    return map;
  }

  function groundPattern(ctx, kind, time = 0) {
    buildGroundTiles();
    let key = kind;
    if (kind === 'ocean') key = 'ocean_' + (Math.floor(time * 2.1) % 3);
    const tile = TILES[key] || TILES.road_cobble;
    const map = getPatternMap(ctx);
    if (!map[key]) map[key] = ctx.createPattern(tile, 'repeat');
    return map[key];
  }

  function surfacePattern(ctx, kind, anchorX = 0, anchorY = 0) {
    buildSurfaceTiles();
    const tile = SURFACES[kind] || SURFACES.stone_urban;
    const map = getPatternMap(ctx);
    const key = 's_' + kind;
    if (!map[key]) map[key] = ctx.createPattern(tile, 'repeat');
    const pat = map[key];
    if (pat && typeof pat.setTransform === 'function' && typeof DOMMatrix !== 'undefined') {
      pat.setTransform(new DOMMatrix().translate(Math.round(anchorX), Math.round(anchorY)));
    }
    return pat;
  }

  // =========================================================================
  // 3. HAND-PIXELED OCTOPATH HD-2D DIORAMA SPRITES (TREES, LAMPS, BOATS)
  // =========================================================================
  const SPRITES = {};

  function buildSprites() {
    if (SPRITES.pine) return;
    const S = 2;

    // Lush Layered Octopath Coastal Pine Tree (26x38 logical pixels -> 52x76!)
    SPRITES.pine = makeCanvas(52, 76, g => {
      // Trunk
      px(g, '#2e1f16', 11, 27, 4, 10, S);
      px(g, '#4f3626', 12, 27, 2, 9, S);
      px(g, '#6b4a33', 12, 28, 1, 7, S);
      // 4 tiered pixel conifer boughs (deep indigo shadow -> pine green -> sunlit sage tips!)
      const tiers = [
        [24, 10, '#162922', '#214232', '#346344', '#508253'],
        [18, 8,  '#172d25', '#254a37', '#3b6e49', '#5b9158'],
        [12, 6,  '#193228', '#2a543c', '#457c50', '#6da360'],
        [6,  4,  '#1b362b', '#316143', '#4f8a57', '#82b56e']
      ];
      for (const [yBot, hw, cSh, cDk, cMd, cHi] of tiers) {
        for (let r = 0; r < 8; r++) {
          const w = Math.max(1, Math.round(hw * (1 - r / 8.2)));
          const y = yBot - r;
          px(g, cSh, 13 - w, y + 1, w * 2, 1, S);
          px(g, cDk, 13 - w, y, w * 2, 1, S);
          px(g, cMd, 13 - Math.max(1, w - 1), y, Math.max(1, w * 2 - 2), 1, S);
          if (r >= 2) px(g, cHi, 13 - Math.max(1, Math.floor(w * 0.7)), y, Math.max(1, Math.floor(w * 0.9)), 1, S);
        }
      }
      px(g, '#96c77b', 12, 1, 2, 2, S);
    });

    // Lush Round Octopath Village/Park Oak Tree (30x36 logical pixels -> 60x72!)
    const makeOak = (sh, dk, md, hi, topHi) => makeCanvas(60, 72, g => {
      // Textured trunk + roots
      px(g, '#291c15', 12, 24, 6, 11, S);
      px(g, '#4f3828', 13, 24, 4, 10, S);
      px(g, '#6e5038', 13, 25, 2, 8, S);
      px(g, '#3d2b1e', 10, 33, 3, 2, S);
      px(g, '#3d2b1e', 17, 33, 3, 2, S);
      // Clustered leafy canopy clouds (painterly Octopath leaf-tuft silhouette!)
      const blobs = [[15, 13, 10], [8, 17, 7], [22, 17, 7], [11, 10, 6], [19, 10, 6], [15, 7, 5]];
      for (const [cx, cy, rad] of blobs) {
        for (let dy = -rad; dy <= rad; dy++) {
          for (let dx = -rad; dx <= rad; dx++) {
            const d2 = dx * dx + dy * dy;
            if (d2 > rad * rad) continue;
            const x = cx + dx, y = cy + dy;
            const n = hash(x * 3.1, y * 4.7);
            let col = md;
            if (dy > rad * 0.35 || dx > rad * 0.55) col = sh;
            else if (dy > 0) col = n > 0.65 ? md : dk;
            else if (dy < -rad * 0.32 && dx < rad * 0.25) col = n > 0.4 ? topHi : hi;
            else col = n > 0.55 ? hi : md;
            px(g, col, x, y, 1, 1, S);
          }
        }
      }
    });
    SPRITES.oak    = makeOak('#152921', '#214231', '#346342', '#52854d', '#79ad64');
    SPRITES.autumn = makeOak('#3b201c', '#5e3123', '#8c4b2b', '#b86d35', '#dea04b');

    // Ornate Octopath Wrought-Iron Streetlamp Post (14x32 logical pixels -> 28x64!)
    SPRITES.lamp = makeCanvas(28, 64, g => {
      // Base pedestal
      px(g, '#181e28', 4, 28, 6, 4, S);
      px(g, '#343e4f', 5, 28, 4, 3, S);
      // Slender iron post
      px(g, '#181e28', 6, 7, 2, 22, S);
      px(g, '#434f63', 6, 8, 1, 20, S);
      // Ornate curved iron bracket arm + lantern cap
      px(g, '#1c2330', 6, 6, 6, 2, S);
      px(g, '#4d5a70', 7, 6, 4, 1, S);
      px(g, '#181e28', 9, 4, 4, 2, S);
      // Warm glowing amber pixel lantern glass!
      px(g, '#ff9f38', 9, 6, 4, 5, S);
      px(g, '#ffe082', 10, 7, 2, 3, S);
      px(g, '#fff9db', 10, 8, 2, 1, S);
      px(g, '#181e28', 9, 11, 4, 1, S);
    });

    // Hand-Pixeled Coastal Wooden Fishing Boat (34x18 logical pixels -> 68x36!)
    SPRITES.boat = makeCanvas(68, 36, g => {
      // Boat shadow hull
      px(g, '#291c14', 4, 11, 25, 5, S);
      px(g, '#5c3f2b', 3, 8, 27, 5, S);
      px(g, '#78543a', 4, 7, 25, 2, S);
      // Painted coastal blue-white stripe along gunwale
      px(g, '#3b7496', 5, 10, 23, 2, S);
      px(g, '#d9d0bd', 4, 8, 25, 1, S);
      // Interior wooden thwarts (benches)
      px(g, '#3d291c', 7, 8, 19, 2, S);
      px(g, '#8c6647', 11, 7, 2, 3, S);
      px(g, '#8c6647', 19, 7, 2, 3, S);
      // Pointed bow prow & coiled orange rope
      px(g, '#78543a', 29, 6, 3, 4, S);
      px(g, '#d9d0bd', 30, 5, 2, 2, S);
      px(g, '#d48d46', 8, 6, 3, 2, S);
    });

    // Cozy Octopath Wooden Park & Promenade Bench (24x16 logical pixels -> 48x32!)
    SPRITES.bench = makeCanvas(48, 32, g => {
      // Wrought-iron legs
      px(g, '#1c222e', 3, 10, 2, 5, S); px(g, '#1c222e', 19, 10, 2, 5, S);
      px(g, '#364152', 3, 6, 2, 4, S);  px(g, '#364152', 19, 6, 2, 4, S);
      // Warm cedar backrest planks
      px(g, '#382417', 2, 4, 20, 5, S);
      px(g, '#7a5234', 3, 4, 18, 2, S);
      px(g, '#966844', 3, 4, 18, 1, S);
      px(g, '#664329', 3, 7, 18, 1, S);
      // Bench seat slat
      px(g, '#382417', 2, 9, 20, 3, S);
      px(g, '#8c5f3d', 3, 9, 18, 2, S);
      px(g, '#ab784e', 3, 9, 18, 1, S);
    });

    // Striped Coastal Cafe & Beach Parasol Umbrella (26x28 logical pixels -> 52x56!)
    SPRITES.parasol = makeCanvas(52, 56, g => {
      // Wooden pole & stone stand
      px(g, '#3b281c', 12, 10, 2, 16, S);
      px(g, '#6e4e36', 12, 10, 1, 15, S);
      px(g, '#292d36', 9, 25, 8, 2, S);
      px(g, '#525866', 10, 24, 6, 2, S);
      // Striped scalloped parasol canopy (warm terracotta-red & cream!)
      const rows = [
        [2, 11, 4], [3, 9, 8], [4, 7, 12], [5, 5, 16],
        [6, 3, 20], [7, 2, 22], [8, 1, 24], [9, 1, 24], [10, 2, 22]
      ];
      for (const [ry, x0, w] of rows) {
        for (let dx = 0; dx < w; dx++) {
          const cx = x0 + dx;
          const stripe = Math.floor((cx - 1) / 4) % 2 === 0;
          const shade = ry >= 9 ? (stripe ? '#8a3529' : '#b8ad96')
            : ry <= 4 ? (stripe ? '#de654c' : '#fff6e0')
            : (stripe ? '#bd4c3a' : '#e8dec5');
          px(g, shade, cx, ry, 1, 1, S);
        }
      }
      // Wooden finial tip
      px(g, '#d9b562', 12, 1, 2, 1, S);
    });

    // Rustic Octopath Wooden Direction Signpost (18x28 logical pixels -> 36x56!)
    SPRITES.signpost = makeCanvas(36, 56, g => {
      px(g, '#291c14', 8, 4, 3, 23, S);
      px(g, '#5c3e2a', 8, 4, 2, 22, S);
      px(g, '#7a553a', 8, 5, 1, 20, S);
      // Upper directional arrow board pointing right
      px(g, '#2e1f15', 6, 6, 11, 5, S);
      px(g, '#96704b', 7, 7, 8, 3, S);
      px(g, '#ba9166', 7, 7, 8, 1, S);
      px(g, '#96704b', 15, 8, 2, 1, S);
      // Lower directional arrow board pointing left
      px(g, '#2e1f15', 1, 12, 11, 5, S);
      px(g, '#876342', 3, 13, 8, 3, S);
      px(g, '#a88058', 3, 13, 8, 1, S);
      px(g, '#876342', 1, 14, 2, 1, S);
    });

    // === ICONIC TROPICAL COASTAL / BEACH DIORAMA SPRITES ===

    // Towering Curving Tropical Coconut Palm Tree (38x56 logical -> 76x112!)
    SPRITES.palm = makeCanvas(76, 112, g => {
      // Gently curving ringed palm trunk from bottom-left up toward crown (x=21, y=16)
      for (let i = 0; i < 38; i++) {
        const t = i / 37;
        const y = 53 - i;
        const x = Math.round(14 + Math.sin(t * 1.45) * 6.5);
        const w = i < 6 ? 4 : i < 24 ? 3 : 2;
        const ring = i % 3 === 0;
        px(g, '#3d281a', x - 1, y, w + 1, 1, S);
        px(g, ring ? '#69472d' : '#855c3c', x, y, w, 1, S);
        if (!ring) px(g, '#a67953', x, y, 1, 1, S);
      }
      // Cluster of brown coconuts tucked under the frond crown
      px(g, '#3b2416', 18, 17, 6, 4, S);
      px(g, '#6e4528', 19, 17, 2, 2, S); px(g, '#7d5131', 21, 18, 2, 2, S);
      px(g, '#5c3921', 20, 19, 2, 2, S);
      // 7 Sweeping Layered Tropical Palm Fronds radiating outward & drooping gracefully!
      const drawFrond = (dxDir, dyPeak, len, droop) => {
        for (let k = 0; k <= len; k++) {
          const t = k / len;
          const fx = Math.round(20 + dxDir * k);
          const fy = Math.round(15 + dyPeak * Math.sin(t * Math.PI * 0.78) + droop * t * t);
          const leafH = k < 3 ? 2 : k < len - 3 ? 3 : 2;
          px(g, '#1b4024', fx, fy + 1, 2, leafH, S);
          px(g, '#2e6935', fx, fy, 2, Math.max(1, leafH - 1), S);
          px(g, t < 0.65 ? '#59a148' : '#43853c', fx, fy, 1, 1, S);
          if (k % 2 === 1 && k > 2 && k < len - 1) {
            px(g, '#22522b', fx, fy + leafH, 1, 2, S); // feathered frond tips hanging down!
          }
        }
      };
      drawFrond(-1.15, -5, 16, 13);
      drawFrond(-0.95, -9, 15, 7);
      drawFrond(-0.45, -11, 11, 3);
      drawFrond( 0.45, -11, 11, 3);
      drawFrond( 0.95, -9, 15, 7);
      drawFrond( 1.15, -5, 16, 13);
      drawFrond( 0.0,  -4, 9,  10);
    });

    // Colorful Striped Surfboard planted upright in the beach sand (18x30 logical -> 36x60!)
    SPRITES.surfboard = makeCanvas(36, 60, g => {
      // Sand mound at base
      px(g, '#8c7852', 5, 26, 8, 3, S); px(g, '#bfa87a', 6, 25, 6, 2, S);
      // Tapered surfboard silhouette (turquoise + coral racing stripe + cream!)
      const rows = [
        [2,8,2],[3,7,4],[4,6,6],[5,6,6],[6,5,8],[7,5,8],[8,5,8],[9,5,8],[10,5,8],
        [11,5,8],[12,5,8],[13,5,8],[14,5,8],[15,5,8],[16,5,8],[17,5,8],[18,5,8],
        [19,5,8],[20,6,6],[21,6,6],[22,6,6],[23,6,6],[24,7,4],[25,7,4]
      ];
      for (const [ry, x0, w] of rows) {
        px(g, '#182530', x0 - 1, ry, w + 2, 1, S);
        const col = (ry >= 10 && ry <= 14) ? '#f06449' : (ry === 9 || ry === 15) ? '#fff5dc' : '#35b4c9';
        px(g, col, x0, ry, w, 1, S);
        px(g, '#7ae0eb', x0, ry, 1, 1, S); // glossy highlight rim
        if (w >= 6) px(g, '#fff5dc', 8, ry, 2, 1, S); // center stringer stripe
      }
    });

    // Classic Wooden Coastal Lifeguard Watchtower on Stilts (34x46 logical -> 68x92!)
    SPRITES.lifeguard = makeCanvas(68, 92, g => {
      // 4 sturdy angled timber stilt legs + cross bracing
      px(g, '#4a3220', 6, 22, 3, 22, S); px(g, '#785337', 7, 22, 1, 21, S);
      px(g, '#4a3220', 25, 22, 3, 22, S); px(g, '#785337', 26, 22, 1, 21, S);
      px(g, '#5c3f29', 9, 32, 16, 2, S); px(g, '#5c3f29', 9, 38, 16, 2, S);
      // Wooden entry ladder on right side
      px(g, '#8c6544', 21, 24, 1, 20, S); px(g, '#8c6544', 24, 24, 1, 20, S);
      for (let ly = 26; ly <= 42; ly += 4) px(g, '#ab815c', 21, ly, 4, 1, S);
      // Elevated wooden balcony deck + white railing
      px(g, '#3d281a', 3, 21, 28, 3, S); px(g, '#966d4a', 4, 21, 26, 2, S);
      px(g, '#d6dde3', 4, 17, 26, 1, S);
      for (let rx = 4; rx <= 28; rx += 4) px(g, '#c2cbd4', rx, 17, 1, 4, S);
      // White-painted lifeguard cabin + turquoise observation window + red rescue life-ring!
      px(g, '#1f2833', 7, 8, 20, 13, S);
      px(g, '#e6ecee', 8, 9, 18, 11, S);
      px(g, '#c8d2d9', 22, 9, 4, 11, S);
      px(g, '#294d66', 10, 10, 14, 5, S);
      px(g, '#69c8e0', 11, 11, 12, 3, S);
      // Iconic red-and-white lifebuoy ring hung on front rail!
      px(g, '#d94538', 11, 18, 5, 5, S); px(g, '#fff6e8', 12, 18, 3, 1, S);
      px(g, '#fff6e8', 12, 22, 3, 1, S); px(g, '#634730', 13, 20, 1, 1, S);
      // Sloped coastal crimson roof + rooftop red flag
      px(g, '#78261e', 4, 6, 26, 3, S);
      px(g, '#c74336', 6, 4, 22, 3, S);
      px(g, '#e0604f', 9, 3, 16, 2, S);
      px(g, '#c4ccd4', 16, 0, 1, 4, S); px(g, '#f05246', 17, 0, 4, 2, S);
    });

    // Sun-Bleached Beach Lounger / Sunbed Chair (26x16 logical -> 52x32!)
    SPRITES.lounger = makeCanvas(52, 32, g => {
      px(g, '#4a3220', 4, 11, 2, 4, S); px(g, '#4a3220', 20, 11, 2, 4, S);
      px(g, '#7a5436', 3, 9, 20, 3, S);
      // Striped turquoise & white reclining cushion + backrest
      px(g, '#1f2b36', 2, 4, 8, 6, S);
      px(g, '#3eb0c9', 3, 5, 6, 4, S); px(g, '#f2f0e6', 5, 5, 2, 4, S);
      px(g, '#3eb0c9', 8, 8, 15, 3, S);
      px(g, '#f2f0e6', 11, 8, 3, 3, S); px(g, '#f2f0e6', 17, 8, 3, 3, S);
    });

    // Harbor Bollard + Red/White Lifebuoy + Fishing Net Rack (28x22 logical -> 56x44!)
    SPRITES.buoy_rack = makeCanvas(56, 44, g => {
      // Wooden harbor crate & net post
      px(g, '#362317', 2, 10, 11, 10, S); px(g, '#785234', 3, 11, 9, 8, S);
      px(g, '#966945', 3, 11, 9, 2, S);
      // Draped turquoise fishing net over crate
      px(g, '#296b6e', 5, 11, 9, 7, S); px(g, '#4ea3a1', 6, 12, 2, 2, S);
      px(g, '#4ea3a1', 10, 14, 2, 2, S); px(g, '#4ea3a1', 8, 16, 2, 1, S);
      // Weathered timber piling post + orange/white striped buoy
      px(g, '#332217', 16, 4, 5, 16, S); px(g, '#694932', 17, 5, 3, 14, S);
      px(g, '#8a6244', 17, 5, 1, 13, S);
      px(g, '#c94334', 20, 11, 6, 8, S); px(g, '#f5efe1', 21, 13, 4, 2, S);
      px(g, '#e6674c', 21, 11, 4, 2, S);
    });

    // === ESCAPE FROM TARKOV & ESCAPE FROM DUCKOV ICONIC ROAD / CHECKPOINT PROPS ===

    // Concrete Jersey Highway Barrier with Yellow/Black Hazard Stripes (32x18 logical -> 64x36!)
    SPRITES.jersey_barrier = makeCanvas(64, 36, g => {
      // Dark outline & wide concrete foot
      px(g, '#181e26', 1, 4, 30, 13, S);
      px(g, '#525b66', 2, 12, 28, 4, S);
      // Sloped weathered concrete wall body
      px(g, '#707985', 3, 7, 26, 6, S);
      px(g, '#8e98a6', 4, 5, 24, 2, S);
      px(g, '#a9b3bf', 5, 5, 22, 1, S);
      // Tarkov/Duckov iconic black-and-yellow diagonal caution stripes along top shoulder!
      for (let sx = 4; sx < 26; sx += 4) {
        px(g, '#e3ad30', sx, 7, 2, 3, S);
        px(g, '#1d2229', sx + 2, 7, 2, 3, S);
      }
      // Chipped concrete crack detail
      px(g, '#39404a', 11, 10, 1, 4, S); px(g, '#39404a', 22, 11, 2, 2, S);
    });

    // Stacked Military Khaki Sandbag Emplacement (32x17 logical -> 64x34!)
    SPRITES.sandbag = makeCanvas(64, 34, g => {
      const bag = (x, y, w, c1, c2) => {
        px(g, '#29241b', x - 1, y, w + 2, 5, S);
        px(g, c2, x, y + 1, w, 3, S);
        px(g, c1, x + 1, y + 1, w - 2, 1, S);
      };
      // Bottom row (3 wide burlap sandbags)
      bag(2, 11, 8, '#a69672', '#7d6f52');
      bag(11, 11, 9, '#9e8e6b', '#75684d');
      bag(21, 11, 8, '#a69672', '#7d6f52');
      // Middle row (3 staggered)
      bag(4, 7, 8, '#b5a47d', '#877858');
      bag(13, 7, 8, '#ad9c76', '#807253');
      bag(21, 7, 7, '#b5a47d', '#877858');
      // Top crown sandbags
      bag(7, 3, 8, '#c2b086', '#918260');
      bag(16, 3, 8, '#baa87f', '#8a7b5b');
    });

    // Red-White Quarantine Roadblock Sawhorse with Flashing Amber Beacon (32x20 logical -> 64x40!)
    SPRITES.roadblock = makeCanvas(64, 40, g => {
      // A-frame metal legs
      px(g, '#1c222b', 4, 11, 3, 8, S); px(g, '#495361', 5, 11, 1, 7, S);
      px(g, '#1c222b', 25, 11, 3, 8, S); px(g, '#495361', 26, 11, 1, 7, S);
      // Horizontal caution barricade plank (bold red & white diagonal hazard stripes!)
      px(g, '#161b22', 2, 6, 28, 7, S);
      for (let bx = 3; bx < 29; bx += 4) {
        const red = ((bx - 3) / 4) % 2 === 0;
        px(g, red ? '#d94136' : '#f0ece1', bx, 7, 4, 5, S);
        px(g, red ? '#f06254' : '#ffffff', bx, 7, 4, 1, S);
      }
      // Twin glowing amber warning blinker lamps mounted on top!
      px(g, '#292e36', 6, 3, 4, 3, S); px(g, '#ffbe3d', 7, 2, 2, 3, S); px(g, '#fff2ad', 7, 2, 2, 1, S);
      px(g, '#292e36', 22, 3, 4, 3, S); px(g, '#ffbe3d', 23, 2, 2, 3, S); px(g, '#fff2ad', 23, 2, 2, 1, S);
    });

    // Bright Orange Traffic Cone with Reflective White Stripes (14x17 logical -> 28x34!)
    SPRITES.cone = makeCanvas(28, 34, g => {
      px(g, '#1d2229', 2, 13, 10, 3, S); px(g, '#3b434f', 3, 13, 8, 2, S);
      px(g, '#bd461a', 4, 10, 6, 3, S); px(g, '#f06524', 4, 10, 5, 3, S);
      px(g, '#f5f2e9', 5, 8, 4, 2, S);  // white reflective collar
      px(g, '#f06524', 5, 5, 4, 3, S);
      px(g, '#f5f2e9', 6, 4, 2, 1, S);
      px(g, '#ff8438', 6, 2, 2, 2, S);
    });

    // Rusty Tarkov / Duckov Industrial Oil Drum / Fuel Barrel (18x22 logical -> 36x44!)
    SPRITES.oil_drum = makeCanvas(36, 44, g => {
      px(g, '#181c22', 3, 2, 12, 19, S);
      px(g, '#8c3127', 4, 3, 10, 17, S);
      px(g, '#b84637', 5, 3, 5, 16, S);
      px(g, '#d9694c', 5, 4, 2, 14, S);
      // Twin pressed steel barrel ribs + white hazard band
      px(g, '#591f1a', 4, 8, 10, 1, S); px(g, '#591f1a', 4, 14, 10, 1, S);
      px(g, '#e0d6c1', 4, 10, 10, 3, S); px(g, '#c2b69f', 10, 10, 4, 3, S);
      // Top steel rim + fuel cap
      px(g, '#5e6670', 4, 2, 10, 2, S); px(g, '#96a0ad', 5, 2, 6, 1, S);
      px(g, '#292e36', 11, 2, 2, 1, S);
    });

    // Stacked Weathered Black Rubber Tire Pile (22x18 logical -> 44x36!)
    SPRITES.tire_stack = makeCanvas(44, 36, g => {
      const tire = (x, y) => {
        px(g, '#10141a', x, y, 12, 6, S);
        px(g, '#28303b', x + 1, y + 1, 10, 4, S);
        px(g, '#414c5c', x + 2, y + 1, 8, 1, S);
        px(g, '#151a21', x + 4, y + 2, 4, 2, S);
      };
      tire(2, 11); tire(9, 10); tire(5, 6); tire(7, 2);
    });

    // Military Wooden Supply Crate / Shipping Pallet Stack (28x21 logical -> 56x42!)
    SPRITES.wood_pallet = makeCanvas(56, 42, g => {
      // Wooden shipping pallet base slats
      px(g, '#362316', 2, 16, 24, 4, S); px(g, '#7a5536', 3, 16, 22, 2, S);
      // Lower military olive-wood crate
      px(g, '#261b12', 3, 7, 13, 10, S); px(g, '#5e6945', 4, 8, 11, 8, S);
      px(g, '#7a875b', 4, 8, 11, 2, S); px(g, '#3f472e', 4, 12, 11, 1, S);
      px(g, '#d6c89c', 7, 10, 4, 1, S); // stencil marking
      // Side supply crate
      px(g, '#291c13', 15, 9, 10, 8, S); px(g, '#8a623f', 16, 10, 8, 6, S);
      px(g, '#ab7d54', 16, 10, 8, 1, S);
      // Small ammo box stacked on top
      px(g, '#1f2419', 7, 3, 9, 5, S); px(g, '#4d5c3b', 8, 4, 7, 3, S);
      px(g, '#e3be59', 10, 5, 3, 1, S);
    });

    // === UTILITY POLES (WORKING & BROKEN / LEANING WITH SPARKING WIRES) ===

    // Tall Working Concrete/Timber Utility Pole with Crossarms, Insulators, Transformer & Warm Lamp (28x58 logical -> 56x116!)
    SPRITES.pole_working = makeCanvas(56, 116, g => {
      // Concrete base pedestal & vertical weathered utility pole shaft
      px(g, '#1a2029', 11, 52, 6, 5, S); px(g, '#4b535e', 12, 52, 4, 4, S);
      px(g, '#181e26', 12, 4, 4, 49, S);
      px(g, '#5e646b', 13, 5, 2, 47, S);
      px(g, '#82878e', 13, 5, 1, 47, S);
      // Black/yellow street-level warning wrap stripes near bottom
      px(g, '#d4a337', 12, 42, 4, 2, S); px(g, '#1b1f26', 12, 44, 4, 2, S);
      px(g, '#d4a337', 12, 46, 4, 2, S);
      // Upper & lower steel crossarms with porcelain glass insulators!
      for (const cy of [8, 15]) {
        px(g, '#1a2029', 3, cy, 22, 3, S);
        px(g, '#4e5866', 4, cy + 1, 20, 1, S);
        for (const ix of [5, 9, 18, 22]) {
          px(g, '#7ccfe0', ix, cy - 2, 2, 2, S);
          px(g, '#d4f6ff', ix, cy - 2, 1, 1, S);
        }
      }
      // Cylindrical pole-mounted steel transformer box
      px(g, '#181d24', 16, 19, 7, 10, S);
      px(g, '#46505c', 17, 20, 5, 8, S);
      px(g, '#697585', 17, 20, 2, 8, S);
      px(g, '#2b323b', 17, 23, 5, 1, S);
      // Curved streetlamp arm + bright warm glowing lantern head!
      px(g, '#232a34', 6, 20, 7, 2, S);
      px(g, '#495463', 7, 20, 5, 1, S);
      px(g, '#ff9f38', 4, 22, 5, 4, S);
      px(g, '#ffe38a', 5, 22, 3, 3, S);
      px(g, '#fffbe0', 5, 23, 2, 1, S);
    });

    // Broken, Tilted & Sparking Utility Pole with Exposed Rebar, Crooked Crossarm & Dangling Wires (36x56 logical -> 72x112!)
    SPRITES.pole_broken = makeCanvas(72, 112, g => {
      // Cracked concrete stump at ground (x=12, y=52)
      px(g, '#1a1f26', 10, 48, 6, 7, S); px(g, '#525861', 11, 49, 4, 5, S);
      px(g, '#707782', 11, 49, 2, 4, S);
      // Leaning snapped upper concrete pole angled ~22 deg right!
      for (let i = 0; i < 40; i++) {
        const py = 47 - i;
        const px0 = Math.round(12 + i * 0.36);
        px(g, '#181d24', px0 - 1, py, 5, 1, S);
        px(g, '#545a63', px0, py, 3, 1, S);
        px(g, '#787e87', px0, py, 1, 1, S);
      }
      // Exposed bent rusted steel rebar rods at the snap fracture (y=46..48)!
      px(g, '#b85c34', 10, 45, 3, 4, S); px(g, '#d97848', 15, 44, 4, 3, S);
      px(g, '#8f4627', 9, 43, 2, 3, S);
      // Crooked tilted steel crossarm hanging off the leaning top (around x=25, y=10)
      for (let k = -9; k <= 9; k++) {
        const cx = 24 + k, cy = Math.round(11 + k * 0.32);
        px(g, '#1b2029', cx, cy, 2, 3, S);
        px(g, '#505966', cx, cy + 1, 2, 1, S);
      }
      // Damaged tilted transformer box
      px(g, '#181d24', 18, 17, 7, 9, S); px(g, '#3d4550', 19, 18, 5, 7, S);
      // Frayed loose black cables dangling down from crooked crossarm!
      for (let d = 0; d < 24; d++) {
        const wx1 = Math.round(16 - Math.sin(d * 0.25) * 2.5);
        const wx2 = Math.round(31 + Math.cos(d * 0.22) * 2.2);
        px(g, '#141820', wx1, 11 + d, 1, 2, S);
        if (d < 20) px(g, '#141820', wx2, 16 + d, 1, 2, S);
      }
      // Bright cyan-white electric spark bursts snapping at damaged transformer & dangling wire end!
      px(g, '#3bc6e8', 19, 15, 5, 5, S); px(g, '#9ff5ff', 20, 16, 3, 3, S); px(g, '#ffffff', 21, 17, 1, 1, S);
      px(g, '#3bc6e8', 14, 33, 4, 4, S); px(g, '#bdf8ff', 15, 34, 2, 2, S); px(g, '#ffffff', 15, 34, 1, 1, S);
    });

    // === AUTHENTIC SOUTH KOREAN COASTAL STREET & NIGHTLIFE SPRITES ===

    // Iconic Korean Orange-Red Vinyl Pojangmacha Tent Stall (한국 해변 낭만 포장마차, 38x28 -> 76x56!)
    SPRITES.pocha_tent = makeCanvas(76, 56, g => {
      // Dark outline & warm glowing vinyl tent walls (signature Korean red-orange tarpaulin!)
      px(g, '#241010', 2, 6, 34, 21, S);
      // Sloped orange-red ribbed vinyl roof canopy
      for (let rx = 3; rx <= 34; rx++) {
        const stripe = rx % 4 < 2;
        px(g, stripe ? '#e84a2a' : '#cc381d', rx, 4, 1, 5, S);
        px(g, stripe ? '#ff7447' : '#e0502e', rx, 3, 1, 2, S);
      }
      px(g, '#ffb86c', 3, 9, 32, 1, S); // warm roof eaves rim
      // Glowing translucent vinyl sides (warm interior tungsten glow shining through orange plastic!)
      px(g, '#bf341b', 3, 10, 8, 16, S);
      px(g, '#e04f2b', 4, 11, 6, 13, S);
      px(g, '#bf341b', 27, 10, 8, 16, S);
      px(g, '#e04f2b', 28, 11, 6, 13, S);
      // Open warm glowing front doorway + hanging clear plastic curtain strips + steaming food counter!
      px(g, '#3d1c12', 11, 10, 16, 16, S);
      px(g, '#ffbe55', 12, 11, 14, 9, S);
      px(g, '#ffe494', 14, 12, 10, 6, S);
      // Glowing bare tungsten lightbulb hanging inside!
      px(g, '#2b1b12', 18, 10, 2, 2, S);
      px(g, '#ffffff', 18, 12, 2, 2, S);
      px(g, '#fff2b0', 17, 12, 4, 3, S);
      // Clear vinyl strip curtains flanking doorway
      px(g, '#f0d8b0', 11, 11, 2, 13, S);
      px(g, '#f0d8b0', 25, 11, 2, 13, S);
      // Stainless steel pocha cooking bar counter + red pots & bowls
      px(g, '#3b424c', 11, 19, 16, 7, S);
      px(g, '#96a4b5', 12, 19, 14, 2, S);
      px(g, '#d9483b', 14, 17, 4, 2, S); // tteokbokki / seafood pot
      px(g, '#e6ecee', 21, 17, 3, 2, S); // plates
      // Tiny glowing yellow menu banner strip hung under the front eave!
      px(g, '#1c1816', 6, 6, 26, 3, S);
      px(g, '#ffe270', 7, 7, 24, 1, S);
      // Tent steel corner legs
      px(g, '#2b3038', 3, 25, 2, 2, S); px(g, '#2b3038', 33, 25, 2, 2, S);
    });

    // Iconic Korean Outdoor Round Plastic Dining Table & Colorful Stools (한국 야장 플라스틱 테이블 + 소주병, 26x19 -> 52x38!)
    SPRITES.pocha_table = makeCanvas(52, 38, g => {
      // Left red plastic stool
      px(g, '#1f1014', 2, 10, 5, 7, S);
      px(g, '#d63e38', 3, 10, 3, 3, S); px(g, '#f06356', 3, 10, 3, 1, S);
      px(g, '#9c2924', 3, 13, 1, 4, S); px(g, '#9c2924', 5, 13, 1, 4, S);
      // Right blue plastic stool
      px(g, '#101824', 19, 10, 5, 7, S);
      px(g, '#2d7ad6', 20, 10, 3, 3, S); px(g, '#5ca3f5', 20, 10, 3, 1, S);
      px(g, '#1e5499', 20, 13, 1, 4, S); px(g, '#1e5499', 22, 13, 1, 4, S);
      // Front-center stool tucked near table
      px(g, '#1f1014', 10, 13, 6, 5, S);
      px(g, '#d63e38', 11, 13, 4, 2, S); px(g, '#9c2924', 11, 15, 1, 3, S); px(g, '#9c2924', 14, 15, 1, 3, S);
      // Table folding metal legs
      px(g, '#1c222b', 9, 10, 2, 6, S); px(g, '#1c222b', 15, 10, 2, 6, S);
      // Iconic Korean bright blue/cobalt round plastic tabletop!
      px(g, '#132236', 6, 5, 14, 6, S);
      px(g, '#2e78c7', 7, 6, 12, 4, S);
      px(g, '#56a2f0', 8, 6, 10, 2, S);
      // Iconic green Korean soju bottles + stainless seafood plate + red dipping sauce bowl on table!
      px(g, '#2eb85c', 9, 3, 2, 4, S); px(g, '#72f098', 9, 3, 1, 2, S);
      px(g, '#2eb85c', 16, 4, 2, 3, S);
      px(g, '#e6eef5', 11, 6, 4, 2, S); // plate of sashimi / grilled clams
      px(g, '#e04f3d', 12, 6, 2, 1, S);
    });

    // Glowing Cyan Korean Hoejip Live Seafood Aquarium Tank Showcase (횟집 활어 수족관, 32x24 -> 64x48!)
    SPRITES.fish_tank_stall = makeCanvas(64, 48, g => {
      // Heavy stainless metal stand frame
      px(g, '#161d26', 2, 2, 28, 21, S);
      px(g, '#546170', 3, 18, 26, 4, S);
      px(g, '#7d8c9e', 4, 18, 24, 1, S);
      // Lower bright turquoise illuminated fish tank!
      px(g, '#176d8a', 4, 11, 24, 7, S);
      px(g, '#3ec7e8', 5, 12, 22, 5, S);
      px(g, '#96f2ff', 5, 12, 22, 1, S); // bright water surface LED strip
      // Upper dual glowing live-fish tanks!
      px(g, '#176d8a', 4, 3, 11, 7, S); px(g, '#4ad6f5', 5, 4, 9, 5, S); px(g, '#c2fbff', 5, 4, 9, 1, S);
      px(g, '#176d8a', 17, 3, 11, 7, S); px(g, '#4ad6f5', 18, 4, 9, 5, S); px(g, '#c2fbff', 18, 4, 9, 1, S);
      // Silhouetted swimming fish & rising air bubbles inside the tanks!
      px(g, '#1b475e', 7, 6, 4, 2, S); px(g, '#e6763e', 20, 6, 4, 2, S);
      px(g, '#1b475e', 9, 14, 5, 2, S); px(g, '#1b475e', 19, 13, 4, 2, S);
      px(g, '#ffffff', 6, 5, 1, 1, S); px(g, '#ffffff', 13, 13, 1, 1, S); px(g, '#ffffff', 25, 14, 1, 1, S);
      // Stainless tank divider posts
      px(g, '#8a99ab', 15, 3, 2, 15, S);
    });

    // Illuminated Korean Sidewalk Standing Neon Signboard / A-Frame (한국 네온 입간판, 16x28 -> 32x56!)
    SPRITES.kr_stand_sign = makeCanvas(32, 56, g => {
      // Weighted black metal base stand
      px(g, '#141820', 3, 23, 10, 4, S); px(g, '#39414f', 4, 23, 8, 2, S);
      // Outer glowing signboard frame
      px(g, '#181e28', 2, 2, 12, 22, S);
      px(g, '#ff4d6a', 3, 3, 10, 20, S); // vivid Korean neon pink-red edge!
      px(g, '#fff2b0', 4, 4, 8, 18, S);  // glowing cream-amber illuminated acrylic face!
      // Bold colorful Korean Hangul stroke hints across the illuminated board!
      px(g, '#d92b3a', 5, 6, 6, 2, S);
      px(g, '#1e3557', 5, 10, 6, 2, S);
      px(g, '#1e3557', 5, 14, 5, 2, S);
      px(g, '#228c6e', 5, 18, 6, 2, S);
    });

    // Iconic Korean Coastal Concrete Breakwater Tetrapod (해안 방파제 테트라포드, 28x22 -> 56x44!)
    SPRITES.tetrapod = makeCanvas(56, 44, g => {
      // 4 chunky tapered gray concrete breakwater legs meeting at a heavy center hub!
      px(g, '#222830', 10, 2, 8, 10, S);  // top vertical leg outline
      px(g, '#7c8591', 11, 3, 6, 9, S);   // top leg lit body
      px(g, '#a4aeb8', 11, 3, 3, 7, S);   // sunlit bevel highlight
      // Left-front leg
      px(g, '#222830', 2, 11, 11, 9, S);
      px(g, '#6a737f', 3, 12, 9, 7, S);
      px(g, '#939da8', 3, 12, 6, 3, S);
      // Right-front leg
      px(g, '#222830', 15, 11, 11, 9, S);
      px(g, '#5d6672', 16, 12, 9, 7, S);
      px(g, '#818b96', 16, 12, 5, 3, S);
      // Center concrete junction + algae/sea-spray tint at base
      px(g, '#727b87', 9, 9, 10, 8, S);
      px(g, '#4b5952', 4, 17, 7, 2, S); px(g, '#4b5952', 17, 17, 7, 2, S);
    });
  }

  function drawPixelTree(scene, x, y, seed = 0.5, variant = 'oak') {
    buildSprites();
    const spr = SPRITES[variant] || (seed > 0.78 ? SPRITES.autumn : seed > 0.35 ? SPRITES.oak : SPRITES.pine);
    const q = scene.at(x, y, 0);
    const sc = 0.92 + (seed % 1) * 0.42;
    const dw = Math.round(spr.width * sc), dh = Math.round(spr.height * sc);
    const c = scene.ctx;
    c.save();
    // Soft pixel ground shadow
    c.fillStyle = 'rgba(10, 14, 24, 0.44)';
    c.beginPath(); c.ellipse(q.x + 5, q.y + 2, dw * 0.38, dw * 0.16, 0, 0, TAU); c.fill();
    c.imageSmoothingEnabled = false;
    c.drawImage(spr, Math.round(q.x - dw * 0.5), Math.round(q.y - dh + 6), dw, dh);
    c.restore();
  }

  function drawPixelLamp(scene, x, y, color = '#ffcf78', time = 0) {
    buildSprites();
    const q = scene.at(x, y, 0);
    const c = scene.ctx;
    const flicker = 0.88 + 0.12 * Math.sin(time * 6.5 + x * 0.05 + y * 0.03);
    c.save();
    c.fillStyle = 'rgba(10, 14, 24, 0.38)';
    c.beginPath(); c.ellipse(q.x + 2, q.y + 2, 10, 5, 0, 0, TAU); c.fill();
    c.imageSmoothingEnabled = false;
    c.drawImage(SPRITES.lamp, Math.round(q.x - 14), Math.round(q.y - 60), 28, 64);
    // Warm pixel lantern core twinkle
    c.globalAlpha = 0.65 * flicker;
    c.fillStyle = color;
    c.fillRect(Math.round(q.x + 4), Math.round(q.y - 48), 8, 8);
    c.restore();
  }

  function drawPixelBoat(scene, x, y, seed = 0.5) {
    buildSprites();
    const q = scene.at(x, y, 0);
    const c = scene.ctx;
    const sc = 0.95 + (seed % 1) * 0.25;
    const dw = Math.round(SPRITES.boat.width * sc), dh = Math.round(SPRITES.boat.height * sc);
    c.save();
    c.fillStyle = 'rgba(10, 15, 24, 0.42)';
    c.beginPath(); c.ellipse(q.x + 4, q.y + 6, dw * 0.44, dh * 0.26, 0, 0, TAU); c.fill();
    c.imageSmoothingEnabled = false;
    if (seed > 0.5) {
      c.translate(Math.round(q.x), Math.round(q.y));
      c.scale(-1, 1);
      c.drawImage(SPRITES.boat, -Math.round(dw * 0.5), -Math.round(dh * 0.72), dw, dh);
    } else {
      c.drawImage(SPRITES.boat, Math.round(q.x - dw * 0.5), Math.round(q.y - dh * 0.72), dw, dh);
    }
    c.restore();
  }

  function drawPixelProp(scene, p) {
    buildSprites();
    const spr = SPRITES[p.kind];
    if (!spr) return;
    const q = scene.at(p.x, p.y, 0);
    const sc = p.kind === 'palm' ? 1.32 : p.kind === 'lifeguard' ? 1.25 : p.kind === 'pole_working' || p.kind === 'pole_broken' ? 1.22 : p.kind === 'pocha_tent' ? 1.26 : p.kind === 'fish_tank_stall' ? 1.15 : p.kind === 'parasol' ? 1.18 : p.kind === 'bench' || p.kind === 'pocha_table' ? 1.08 : 1.0;
    const dw = Math.round(spr.width * sc), dh = Math.round(spr.height * sc);
    const c = scene.ctx;
    c.save();
    c.fillStyle = 'rgba(10, 14, 24, 0.38)';
    c.beginPath(); c.ellipse(q.x + 3, q.y + 3, dw * 0.40, dw * 0.16, 0, 0, TAU); c.fill();
    c.imageSmoothingEnabled = false;
    c.drawImage(spr, Math.round(q.x - dw * 0.5), Math.round(q.y - dh + 4), dw, dh);
    c.restore();
  }

  // Crisp multi-pane Octopath pixel-art window with warm golden interior light!
  function drawPixelWindow(scene, quad3d, lit = true, warmCol = '#ffd682') {
    const pts = quad3d.map(pt => scene.at(...pt));
    const c = scene.ctx;
    c.save();
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.closePath();
    c.fillStyle = lit ? warmCol : '#1a2333';
    c.fill();
    c.strokeStyle = '#151924'; c.lineWidth = 1.4; c.stroke();
    // Wooden cross mullion bars (+)
    const mid = (a, b) => ({ x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 });
    const topM = mid(pts[2], pts[3]), botM = mid(pts[0], pts[1]);
    const leftM = mid(pts[0], pts[3]), rightM = mid(pts[1], pts[2]);
    c.strokeStyle = lit ? '#6e4c2e' : '#2c3648'; c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(topM.x, topM.y); c.lineTo(botM.x, botM.y);
    c.moveTo(leftM.x, leftM.y); c.lineTo(rightM.x, rightM.y);
    c.stroke();
    // Sunlit wooden window sill along bottom edge
    c.strokeStyle = '#997c5c'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(pts[0].x, pts[0].y + 1); c.lineTo(pts[1].x, pts[1].y + 1); c.stroke();
    c.restore();
  }

  // =========================================================================
  // 4. SIGNATURE OCTOPATH HD-2D ATMOSPHERE PASS
  //    - Warm golden lantern bloom pools around streetlamps & landmarks
  //    - Subtle top/bottom miniature-diorama tilt-shift depth bands
  //    - Gently drifting luminous pixel dust motes / coastal fireflies!
  // =========================================================================
  let warmLampStamp = null;
  let crimsonLampStamp = null;

  function makeGlowStamp(inner, mid, outer) {
    return makeCanvas(128, 128, g => {
      const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
      gr.addColorStop(0, inner);
      gr.addColorStop(0.42, mid);
      gr.addColorStop(1, outer);
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
  }

  function drawHd2dAtmosphere(scene, g, time = 0) {
    const c = scene.ctx, W = scene.width, H = scene.height;
    if (!warmLampStamp) {
      warmLampStamp = makeGlowStamp('rgba(255, 228, 152, 0.44)', 'rgba(255, 178, 82, 0.19)', 'rgba(255, 140, 48, 0)');
      crimsonLampStamp = makeGlowStamp('rgba(255, 128, 152, 0.42)', 'rgba(255, 68, 98, 0.18)', 'rgba(220, 40, 70, 0)');
    }

    c.save();
    // 1) Warm Golden Octopath Lantern Bloom Pools (additive glow over streetlamps & seaside beacons!)
    c.globalCompositeOperation = 'lighter';
    for (const lamp of scene.cityLamps || []) {
      const p = scene.at(lamp.x, lamp.y, 26);
      if (p.x < -260 || p.x > W + 260 || p.y < -260 || p.y > H + 260) continue;
      const rad = Math.min(260, (lamp.radius || 165) * 0.92);
      const pulse = 0.90 + 0.10 * Math.sin(time * 4.5 + lamp.x * 0.03);
      const isRed = typeof lamp.color === 'string' && lamp.color.startsWith('#ff5');
      c.globalAlpha = (lamp.exit ? 0.85 : 0.62) * pulse;
      c.drawImage(isRed ? crimsonLampStamp : warmLampStamp, p.x - rad, p.y - rad * 0.78, rad * 2, rad * 1.56);
    }

    // 2) Floating Luminous Pixel Dust Motes / Fireflies (iconic Octopath HD-2D floating particles!)
    if (!scene.reducedMotion) {
      const isCoast = scene.battleMap === 'coast';
      const camX = scene.camera?.x || 0, camY = scene.camera?.y || 0;
      for (let i = 0; i < 28; i++) {
        const s1 = hash(i * 13.7, 4.1), s2 = hash(7.3, i * 19.1);
        const driftX = (s1 * 1800 - camX * 0.35 + time * (10 + s2 * 14)) % (W + 80);
        const driftY = (s2 * 1200 - camY * 0.25 + Math.sin(time * (0.9 + s1) + i) * 28 - time * (6 + s1 * 7)) % (H + 80);
        const mx = ((driftX + W + 80) % (W + 80)) - 40;
        const my = ((driftY + H + 80) % (H + 80)) - 40;
        const twinkle = 0.28 + 0.68 * Math.max(0, Math.sin(time * (2.2 + s1 * 2.5) + i * 2.1));
        const sz = s2 > 0.65 ? 3 : 2;
        c.globalAlpha = twinkle * 0.72;
        c.fillStyle = (isCoast && i % 3 === 0) ? '#9ceeff' : '#ffe39c';
        c.fillRect(Math.round(mx), Math.round(my), sz, sz);
      }
    }

    // 3) Subtle Octopath HD-2D Tilt-Shift Diorama Depth Framing (shifts from Midnight Indigo -> Crimson Sunrise!)
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    const dawn = Math.max(0, Math.min(1, typeof scene.dawnProgress === 'number' ? scene.dawnProgress : 0));
    const topBand = c.createLinearGradient(0, 0, 0, Math.round(H * 0.22));
    if (dawn > 0.35) {
      const a = Math.min(0.46, 0.22 + (dawn - 0.35) * 0.36);
      topBand.addColorStop(0, `rgba(235, 96, 48, ${a.toFixed(3)})`);
      topBand.addColorStop(0.55, `rgba(255, 162, 76, ${(a * 0.42).toFixed(3)})`);
      topBand.addColorStop(1, 'rgba(255, 162, 76, 0)');
    } else {
      topBand.addColorStop(0, 'rgba(13, 21, 38, 0.44)');
      topBand.addColorStop(0.55, 'rgba(16, 26, 46, 0.14)');
      topBand.addColorStop(1, 'rgba(16, 26, 46, 0)');
    }
    c.fillStyle = topBand;
    c.fillRect(0, 0, W, Math.round(H * 0.22));

    const botBand = c.createLinearGradient(0, H, 0, Math.round(H * 0.87));
    botBand.addColorStop(0, 'rgba(15, 19, 32, 0.42)');
    botBand.addColorStop(0.55, 'rgba(15, 19, 32, 0.12)');
    botBand.addColorStop(1, 'rgba(15, 19, 32, 0)');
    c.fillStyle = botBand;
    c.fillRect(0, Math.round(H * 0.87), W, Math.round(H * 0.14));

    c.restore();
  }

  // =========================================================================
  // 5. PRE-BAKED KOREAN HANGUL HORIZONTAL & VERTICAL NEON SIGNBOARDS (3D WebGL!)
  // =========================================================================
  const SIGNS = {};

  function buildSignboards() {
    if (SIGNS.h_hotel) return;
    const makeHoriz = (bg, border, textCol, text, sub = '', accentStrip = null) => makeCanvas(256, 64, g => {
      g.fillStyle = bg; g.fillRect(0, 0, 256, 64);
      if (accentStrip) {
        g.fillStyle = accentStrip[0]; g.fillRect(0, 0, 256, 8);
        g.fillStyle = accentStrip[1]; g.fillRect(0, 56, 256, 8);
      }
      g.strokeStyle = border; g.lineWidth = 4; g.strokeRect(3, 3, 250, 58);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = border; g.shadowBlur = 10;
      g.fillStyle = textCol;
      if (sub) {
        g.font = '900 26px "Malgun Gothic", "Noto Sans KR", Arial, sans-serif';
        g.fillText(text, 128, 25);
        g.shadowBlur = 4;
        g.font = '800 13px "Malgun Gothic", Arial, sans-serif';
        g.fillStyle = border;
        g.fillText(sub, 128, 49);
      } else {
        g.font = '900 30px "Malgun Gothic", "Noto Sans KR", Arial, sans-serif';
        g.fillText(text, 128, 34);
      }
      g.shadowBlur = 0;
    });

    const makeVert = (bg, border, textCol, chars) => makeCanvas(64, 192, g => {
      g.fillStyle = bg; g.fillRect(0, 0, 64, 192);
      g.strokeStyle = border; g.lineWidth = 4; g.strokeRect(3, 3, 58, 186);
      g.strokeStyle = textCol; g.lineWidth = 1.5; g.strokeRect(8, 8, 48, 176);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = border; g.shadowBlur = 12;
      g.fillStyle = textCol;
      const n = chars.length;
      const fontSz = n <= 2 ? 40 : n === 3 ? 34 : 28;
      g.font = `900 ${fontSz}px "Malgun Gothic", "Noto Sans KR", Arial, sans-serif`;
      const step = 162 / Math.max(1, n);
      for (let i = 0; i < n; i++) {
        g.fillText(chars[i], 32, 16 + step * (i + 0.5));
      }
      g.shadowBlur = 0;
    });

    // Coastal Korean Horizontal Storefront & Hotel Signboards
    SIGNS.h_hotel   = makeHoriz('#101d36', '#ffd26b', '#fff5d4', '오션뷰 호텔', 'GRAND OCEAN HOTEL ★');
    SIGNS.h_resort  = makeHoriz('#162442', '#64e6ff', '#ffffff', '비치 리조트 호텔', 'BEACH RESORT HOTEL');
    SIGNS.h_pocha   = makeHoriz('#4a1010', '#ff6e3d', '#fff0a8', '낭만 바다포차', '산낙지 · 조개구이 · 소주');
    SIGNS.h_hoejip  = makeHoriz('#0e3259', '#4fe3ff', '#ffffff', '싱싱 활어횟집', '자연산 회 · 물회 · 매운탕');
    SIGNS.h_jogae   = makeHoriz('#3d1912', '#ff8c42', '#ffe9a6', '바다 조개구이', '대게 · 전복 · 가리비');
    SIGNS.h_cafe    = makeHoriz('#261d17', '#f0c47a', '#fff6e3', '오션뷰 커피', 'OCEAN ROASTERY CAFE');
    SIGNS.h_mart    = makeHoriz('#18362a', '#64f0a8', '#ffffff', '24시 해안편의점', 'ICE · BEER · MART', ['#2cc974', '#2e88e6']);
    SIGNS.h_pension = makeHoriz('#1a3a4a', '#7ce6ff', '#fff7dc', '파도소리 민박', '오션뷰 펜션 · 게스트하우스');
    SIGNS.h_police  = makeHoriz('#122a52', '#ffd23d', '#ffffff', '해안 파출소', 'POLICE · 해안경비치안', ['#ffd23d', '#2466cc']);
    SIGNS.h_coast_guard = makeHoriz('#0e2b54', '#5ee6ff', '#ffffff', '해안보호센터', 'COAST GUARD · 해양안전구조대', ['#ff5a2b', '#2272d9']);
    SIGNS.h_safety_tower = makeHoriz('#163866', '#ff8c38', '#ffffff', '해안안전감시탑', 'LIFEGUARD RESCUE');
    // Urban Korean Horizontal Signboards (City)
    SIGNS.h_gukbap  = makeHoriz('#3d1c12', '#ffad4d', '#fff2c2', '24시 가마솥국밥', '순대국 · 해장국 · 수육');
    SIGNS.h_pc      = makeHoriz('#181238', '#ff54d6', '#7cf0ff', 'PC방 · 노래연습장', '24H GAME & KARAOKE');
    SIGNS.h_hof     = makeHoriz('#2e1c0e', '#ffb838', '#fff0a8', '생맥주 · 치킨호프', 'DRAFT BEER & CHICKEN');
    SIGNS.h_pharm   = makeHoriz('#12382b', '#52ffa8', '#ffffff', '온누리 약국', 'PHARMACY · 처방조제');
    SIGNS.h_motel   = makeHoriz('#33122c', '#ff64c4', '#ffe4f6', '센트럴 모텔', 'HOTEL · STAY 24H');

    // Iconic South Korean Projecting Vertical Corner Neon Pillar Signs (돌출 세로 네온간판!)
    SIGNS.v_hotel   = makeVert('#101d38', '#ffd26b', '#fff5cc', ['호', '텔']);
    SIGNS.v_pocha   = makeVert('#4f1010', '#ff5a36', '#ffe88a', ['포', '차']);
    SIGNS.v_hoejip  = makeVert('#0d3054', '#48e0ff', '#e8fcff', ['횟', '집']);
    SIGNS.v_cafe    = makeVert('#261d17', '#f0be6e', '#fff5db', ['카', '페']);
    SIGNS.v_24h     = makeVert('#133b2a', '#5effa8', '#ffffff', ['24', '시']);
    SIGNS.v_motel   = makeVert('#38102e', '#ff5ec8', '#ffe3f6', ['민', '박']);
    SIGNS.v_coast_guard = makeVert('#0e2d59', '#ff6e36', '#d8f8ff', ['구', '조', '대']);
    SIGNS.v_pc      = makeVert('#16103a', '#48e8ff', '#ff70e0', ['P', 'C', '방']);
    SIGNS.v_hof     = makeVert('#331d0c', '#ffb638', '#fff2b0', ['호', '프']);
    SIGNS.v_pharm   = makeVert('#103828', '#52ffa8', '#ffffff', ['약', '국']);

    // Busan International Rock Festival — GREEN STAGE Concert Header, Center Laser LED Wall & Twin Wing Jumbotrons!
    SIGNS.stage_header = makeCanvas(512, 128, g => {
      g.fillStyle = '#0c0d18'; g.fillRect(0, 0, 512, 128);
      // Dark steel truss diagonal cross-lattice background
      g.strokeStyle = '#283044'; g.lineWidth = 3;
      for (let x = 0; x < 512; x += 32) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 64); g.moveTo(x + 32, 0); g.lineTo(x, 64); g.stroke();
      }
      // Subtle top text: BUSAN INTERNATIONAL ROCK FESTIVAL
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#a4c8ff'; g.font = '800 13px Arial, "Malgun Gothic", sans-serif';
      g.fillText('BUSAN INTERNATIONAL ROCK FESTIVAL · 부산 국제 록 페스티벌', 256, 17);
      // Giant glowing 'GREEN STAGE' marquee!
      g.shadowColor = '#66b8ff'; g.shadowBlur = 16;
      g.fillStyle = '#eef7ff'; g.font = '900 34px Arial, sans-serif';
      g.fillText('GREEN STAGE', 256, 46);
      // Lower crimson/magenta concert stage strobe light bank (matching real photo!)
      const grad = g.createLinearGradient(0, 68, 0, 128);
      grad.addColorStop(0, '#ff2666'); grad.addColorStop(0.5, '#d81b78'); grad.addColorStop(1, '#581242');
      g.fillStyle = grad; g.fillRect(14, 68, 484, 54);
      g.shadowColor = '#ff7eb3'; g.shadowBlur = 12;
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 12; i++) {
          const lx = 36 + i * 40, ly = 82 + row * 24;
          g.fillStyle = (i + row) % 3 === 0 ? '#ffffff' : '#ffb8d8';
          g.beginPath(); g.arc(lx, ly, 7, 0, Math.PI * 2); g.fill();
        }
      }
      g.shadowBlur = 0;
    });

    SIGNS.stage_main_led = makeCanvas(512, 256, g => {
      // Electric sapphire-violet concert visual backdrop with radiating white-cyan geometric stage lasers!
      const bg = g.createRadialGradient(256, 138, 18, 256, 138, 280);
      bg.addColorStop(0, '#a8e8ff');
      bg.addColorStop(0.28, '#3876ff');
      bg.addColorStop(0.68, '#2b1e88');
      bg.addColorStop(1, '#120a38');
      g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
      // Sweeping perspective geometric tunnel & crisscrossing laser beams
      g.strokeStyle = 'rgba(130, 230, 255, 0.72)'; g.lineWidth = 3;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        g.beginPath(); g.moveTo(256, 138); g.lineTo(256 + Math.cos(a) * 320, 138 + Math.sin(a) * 240); g.stroke();
      }
      g.strokeStyle = 'rgba(255, 118, 230, 0.78)'; g.lineWidth = 2.5;
      for (let r = 28; r <= 200; r += 34) {
        g.beginPath(); g.moveTo(256 - r * 1.4, 138); g.lineTo(256, 138 - r * 0.8);
        g.lineTo(256 + r * 1.4, 138); g.lineTo(256, 138 + r * 0.8); g.closePath(); g.stroke();
      }
      // Dazzling white-cyan stage floodlight hotspots along bottom edge & center
      for (const sx of [64, 148, 256, 364, 448]) {
        const lg = g.createRadialGradient(sx, 236, 4, sx, 236, 72);
        lg.addColorStop(0, 'rgba(255,255,255,0.98)');
        lg.addColorStop(0.35, 'rgba(130,225,255,0.62)');
        lg.addColorStop(1, 'rgba(80,120,255,0)');
        g.fillStyle = lg; g.fillRect(sx - 72, 164, 144, 92);
      }
      // Pixel LED scanline texture
      g.fillStyle = 'rgba(8,10,24,0.22)';
      for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 512, 1);
      g.strokeStyle = '#70d4ff'; g.lineWidth = 5; g.strokeRect(3, 3, 506, 250);
    });

    SIGNS.stage_side_led = makeCanvas(256, 192, g => {
      // Side Jumbotron LED Screen with emerald green festival header + live concert violet-cyan visual!
      const bg = g.createLinearGradient(0, 32, 0, 192);
      bg.addColorStop(0, '#3a46c8'); bg.addColorStop(0.52, '#8b36d6'); bg.addColorStop(1, '#1d144a');
      g.fillStyle = bg; g.fillRect(0, 0, 256, 192);
      // Iconic bright green festival top banner strip (matching real Busan Green Stage side screens!)
      g.fillStyle = '#18b86a'; g.fillRect(0, 0, 256, 30);
      g.fillStyle = '#ffffff'; g.font = '900 14px "Malgun Gothic", Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('부산 록페스티벌 · LIVE', 128, 16);
      // Live stage spotlight rays & silhouette guitarist/crowd glow on screen
      for (const lx of [52, 128, 204]) {
        const rg = g.createRadialGradient(lx, 56, 4, lx, 118, 92);
        rg.addColorStop(0, 'rgba(230,250,255,0.92)');
        rg.addColorStop(0.4, 'rgba(130,210,255,0.45)');
        rg.addColorStop(1, 'rgba(90,40,180,0)');
        g.fillStyle = rg; g.fillRect(0, 30, 256, 162);
      }
      // Stage performer silhouette + glowing guitar sparks
      g.fillStyle = '#120a24';
      g.beginPath(); g.arc(128, 114, 15, 0, Math.PI * 2); g.fill();
      g.fillRect(114, 128, 28, 46);
      g.fillStyle = '#70f2ff'; g.fillRect(102, 142, 54, 7);
      // Crowd silhouette wave along bottom
      g.fillStyle = '#0e081c';
      for (let x = 0; x < 256; x += 14) {
        g.beginPath(); g.arc(x + 7, 182 - (x % 3) * 4, 10, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = 'rgba(8,10,24,0.20)';
      for (let y = 30; y < 192; y += 4) g.fillRect(0, y, 256, 1);
      g.strokeStyle = '#58e0ff'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 188);
    });
  }

  function getTileCanvas(kind) { buildGroundTiles(); return TILES[kind] || TILES.road_cobble; }
  function getSurfaceCanvas(kind) { buildSurfaceTiles(); return SURFACES[kind] || SURFACES.stone_urban; }
  function getSpriteCanvas(kind) { buildSprites(); return SPRITES[kind] || SPRITES.oak; }
  function getSignCanvas(kind) { buildSignboards(); return SIGNS[kind] || SIGNS.h_pocha; }

  globalThis.IronOctopath = {
    groundPattern,
    surfacePattern,
    getTileCanvas,
    getSurfaceCanvas,
    getSpriteCanvas,
    getSignCanvas,
    drawPixelTree,
    drawPixelLamp,
    drawPixelBoat,
    drawPixelProp,
    drawPixelWindow,
    drawHd2dAtmosphere
  };
})();
