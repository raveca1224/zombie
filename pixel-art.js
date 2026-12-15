/* Metal Slug / Neo Geo high-density 16-bit military pixel-art weapon & attachment engine.
 * UNIFIED HD PIXEL GRID (px = 3, 4x total pixel count):
 * - Hand-crafted 76x24 rifle & 48x24 pistol Metal Slug receivers with picatinny rails,
 *   ejection ports, brass rounds, cooling vents, rivets, and checkered grips.
 * - EPX diagonal smoothing + 6-tone SNK directional lighting + cylindrical dithering + plate rivets
 *   applied to every attachment & cartridge for razor-sharp high-density arcade detail.
 */
(() => {
  'use strict';

  const PALETTE = {
    k: '#0a0c12', // deep arcade ink
    D: '#141924', // gunmetal abyss / recessed seam
    d: '#202838', // dark steel shadow
    s: '#3b485e', // gunmetal mid-dark
    M: '#53647d', // slate mid-steel
    m: '#6e829c', // brushed steel
    L: '#92a8c2', // bright machined steel
    l: '#b8cce2', // chrome highlight
    w: '#eef6ff', // razor specular white
    x: '#261812', // dark wood / rubber shadow
    u: '#6e4024', // mid wood
    U: '#b07040', // light wood
    W: '#d89b64', // wood specular
    t: '#574d38', // dark FDE tan / military olive shadow
    q: '#7d7052', // mid-dark FDE tan
    T: '#a89670', // FDE tan
    Q: '#cbb98e', // light FDE tan
    f: '#eae0ba', // sand / tape highlight
    X: '#4a1019', // deep crimson shadow
    r: '#821c29', // dark crimson
    R: '#dc3040', // arcade red
    h: '#ff726a', // red highlight
    o: '#b84c18', // dark orange
    O: '#f28228', // neon orange
    F: '#ffb34d', // flame gold-orange
    y: '#c2861c', // brass / gold shadow
    Y: '#f5cc42', // bright brass / yellow
    z: '#fff5ab', // spark / brass specular
    j: '#173422', // deep olive shadow
    g: '#265236', // military olive
    G: '#42a854', // neon green
    e: '#98ff8a', // toxic highlight
    b: '#183f6e', // deep blue
    B: '#2e88d4', // cobalt / cryo blue
    c: '#2ec8e8', // neon cyan
    C: '#a8f8ff', // ice highlight
    v: '#482070', // deep violet
    V: '#9e52e8', // synthwave purple
    P: '#e2b4ff'  // electric lavender
  };

  // Hand-crafted Metal Slug HD Base Receivers (2x native pixel density, px = 3!)
  // Rifle Receiver Core: 76 cols x 24 rows (matches 2x of legacy 38x12 anchor ports!)
  //   stock: (2, 7), barrel: (74, 7), top rail: row 2, magazine: (34, 12), underbarrel: (48/54, 12),
  //   trigger: (18, 12), controls/cores: (8,4), (28,4), (46,4), (62,4)
  const RIFLE_CORE_HD = [
    '..........ss..ss..ss..ss..ss..ss..ss..ss..ss..ss..ss..ss..ss..ss..ss..ss....',
    '........ssllDDllDDllDDllDDllDDllDDllDDllDDllDDllDDllDDllDDllDDllDDllDDllss..',
    '....ssssllwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwllms..',
    '..ssllLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLMs..',
    '.sllMMQQQQQQQQQQQQQQmmddddddddddddmmQQQQQQQQQQQQmmddddddddddddddddddddMMMs..',
    '.sLmMQTTTTTTTTTTTTTTmdDDDDDDDDDDDDdmQTTTTTTTTTTTmdDDlMTTDDlMTTDDlMTTDDdMMs..',
    '.sMmMQTTdTTTTTTTTTTTmdDDyyzzzzzyDDdmQTTdTTTTTTTTmdDDlMTTDDlMTTDDlMTTDDdMMs..',
    '.sMmMQTTTTTTTTTTTTTTmdDDYYYYYYYYDDdmQTTTTTTTTTTTmdDDdMTTDDdMTTDDdMTTDDdMMs..',
    '.sMmMQTTqqqqqqqqqqTTmdDDDDDDDDDDDDdmQTTqqqqqqqqTmdDDdMqqDDdMqqDDdMqqDDdMMs..',
    '.sMsMqqqqqqqqqqqqqqqmmddddddddddddmmqqqqqqqqqqqqmmddddddddddddddddddddMMMs..',
    '.sMsMsssssssssssssssMMssssddddssssMMssssssssssssMMssssssddddssssssssssMMMs..',
    '.sddssDDMMddRhhhddMMddddsDllllDsddddMMMMttttMMMMddddddddddddddddddddddMMds..',
    '....sdddMMddRrrrddMMdd..sD....Ds..sdMMqTTTTTTqMMddss..ss..ss..ss..ss..ss....',
    '.....sddMMddddddddMMs...sD..l.Ds..sdMMqTTqqTTqMMd...........................',
    '.....sddMMsMsMsMsMMs....sD.lM.Ds..sdMMqTTTTTTqMMd...........................',
    '.....sddMMsMsMsMsMMs....sD.d..Ds..sdMMqqqqqqqqMMd...........................',
    '....sddMMsMsMsMsMMs......ssDDss....sdddddddddddds...........................',
    '....sddMMsMsMsMsMMs.........................................................',
    '...sddMMsMsMsMsMMs..........................................................',
    '...sddMMsMsMsMsMMs..........................................................',
    '..sddMMsMsMsMsMMs...........................................................',
    '..sddMMddddddddMs...........................................................',
    '..sddddssssssssds...........................................................',
    '...sssssssssssss............................................................'
  ];

  // Heavy Metal Slug Crane Stock with rubber buttpad ribs, truss cutout, and steel buffer tube (28x14)
  const RIFLE_DEFAULT_STOCK_HD = [
    '..ssssssssss................',
    '.sDDllLLLLLLssss............',
    '.sDdlMTTTTTTMMMMssssssssssss',
    'sDdsMTTQQQQQMMMMlllllllllllm',
    'sDdsMTTqqqqqMMMMMMMMMMMMMMMM',
    'sDdsMTTqqqddddddddddMMMMMMMM',
    'sDdsMTTqqqd........dMMMMMMMM',
    'sDdsMTTqqqd..ssss..dssssssss',
    'sDdsMTTqqqddddddddddss......',
    'sDdsMTTqqqqqqqqqMMss........',
    'sDdsMttttttttttMMs..........',
    '.sDdsddddddddddMs...........',
    '.sDDssssssssssss............',
    '..ssssssssss................'
  ];

  // Heavy 20mm Fluted Autocannon Barrel with Gas Block, Tritium Front Sight & 3-Port Tank Muzzle Brake (30x8)
  const RIFLE_DEFAULT_BARREL_HD = [
    '........ssll..................',
    '.......sllwwl.........ssssss..',
    'lllllllMMllMllllllllllwllllMs.',
    'MMMMMMMDDDDDMMMMMMMMMMlDdDdMs.',
    'mmmmmmmmmmmmmmmmmmmmmmlDdDdMs.',
    'sssssssMMMMMssssssssssmDdDdMs.',
    'dddddddsssssddddddddddmssssds.',
    '......................dddddd..'
  ];

  // Curved Tactical Waffle-Ribbed Magazine with Brass Ammo Window (14x13)
  const RIFLE_DEFAULT_MAG_HD = [
    '..mmmmmmmmmm..',
    '..sMTTTTTTMs..',
    '..sMTqqqqTMs..',
    '..sMTdzzdTMs..',
    '.sMTTdYYdTTMs.',
    '.sMTqqqqqqTMs.',
    '.sMTTdzzdTTMs.',
    '.sMTTdYYdTTMs.',
    'sMTqqqqqqqqTMs',
    'sMTTttttttTTMs',
    'sMddddddddddMs',
    'sDssssssssssDs',
    '.dddddddddddd.'
  ];

  // Heavy Metal Slug Tactical Hand Cannon (Desert Eagle / Arcade Sidearm): 48 cols x 24 rows
  const PISTOL_CORE_HD = [
    '....ssss................................ssll....',
    '..ssllLLllllllllllllllllllllllllllllllllllwwss..',
    '.sllwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwls..',
    '.sLmMMMMMMddMMddMMddddddddddddMMMMMMddMMddMMMs..',
    '.sMmMMMMMMddMMddMMddyyzzzzzyddMMMMMMddMMddMMMs..',
    '.sMmMMMMMMddMMddMMddYYYYYYYYddMMMMMMddMMddMMMs..',
    '.sMsMMMMMMddMMddMMddddddddddddMMMMMMddMMddMMMs..',
    '.sdddddddddddddddddddddddddddddddddddddddddddd..',
    '...sssMMQQQQQQQQMMssssssssssssssssssssMMMMMMds..',
    '.....sMQTTTTTTTTMMdd..sDllllDs..ss..ss..ss..ss..',
    '.....sMQTTqqqqTTMMd...sD....Ds..................',
    '.....sMQTTqMMqTTMMd...sD..l.Ds..................',
    '....sMQTTqqqqqqTTMd...sD.lM.Ds..................',
    '....sMQTTqMMqTTMMd.....ssDDss...................',
    '....sMQTTqqqqqqTTMd.............................',
    '...sMQTTqMMqTTMMd...............................',
    '...sMQTTqqqqqqTTMd..............................',
    '...sMQTTqMMqTTMMd...............................',
    '..sMQTTqqqqqqTTMd...............................',
    '..sMQTTttttttTTMd...............................',
    '..sMdddddddddddds...............................',
    '.sDDllllllllllllDs..............................',
    '.sddddddddddddddds..............................',
    '..sssssssssssssss...............................'
  ];

  // Sprites designed directly at proportional native pixel dimensions!
  // Small parts (triggers, controls, lenses, pads, latches, collars) are naturally compact (6-11px wide).
  // Hero B-movie parts (spiked bat barrel, katana, chainsaw, megaphone, TNT mag, drum, shovel stock, CRT scope)
  // are genuinely larger on the same pixel grid — exaggerated & hilarious, zero blurry scaling!
  const SPRITES = {
    /* ===================== 1. CASING (탄피: 황동 탄피 실루엣 + B급 개조) ===================== */
    casing_ice: [
      '.......C..C.......',
      '...C.ccCwCcc.C....',
      '.ll.cYYYYYYYc.....',
      'lmm.cYzzzzzzYcBB..',
      'lmm.cYYYYYYYYcBd..',
      'lmm.cyyyyyyyycBB..',
      '.ll..ccyyyycc.....',
      '......cC..Cc......'
    ],
    casing_saw: [
      '.......w..w.......',
      '......lmllml......',
      '.ll.yyylllllyy....',
      'lmm.Yzzlmllzzzmd..',
      'lmm.YYYlmllYYYmd..',
      'lmm.yyylmllyyymd..',
      '.ll.yyylllllyy....',
      '......ldlldl......',
      '.......w..w.......'
    ],
    casing_spring: [
      '.....cc.cc.cc.....',
      '.ll.ycYycYycYy....',
      'lmm.YcYzcYzcYzd...',
      'lmm.YcYYcYYcYYd...',
      'lmm.ycyycyycyyd...',
      '.ll.ycYycYycYy....',
      '.....cc.cc.cc.....'
    ],
    casing_tnt: [
      '...............z..',
      '..............YOY.',
      '.ll.yRRRRRRRy..O..',
      'lmm.YRhhhhhRzff...',
      'lmm.YRRdddRRYd....',
      'lmm.yRrrrrrRyd....',
      '.ll.yrrrrrrry.....'
    ],
    casing_clock: [
      '......smmmms......',
      '.....smdRRdms.....',
      '.ll.yymdRRdmyy....',
      'lmm.Yzsssssszzd...',
      'lmm.YYYYYYYYYYd...',
      'lmm.yyyyyyyyyyd...',
      '.ll.yyyyyyyyyy....'
    ],
    casing_shock: [
      '.......P...P......',
      '.....O.PO.OPO.....',
      '.ll.yOyOyOyOyy....',
      'lmm.YOzOzOzOzzd...',
      'lmm.YOYOYOYOYYd...',
      'lmm.yOyOyOyOyyd...',
      '.ll..O.O.O.O......'
    ],

    /* ===================== 2. WARHEAD / PAYLOAD / AMMO (탄두) ===================== */
    warhead_drill: [
      '...yyyys..........',
      '.yyYYYYsllmm......',
      '.yYzzzzsmYmml.....',
      '.yYYYYYsmYmmYmmlw.',
      '.yYYYYYsmYmmYmmlw.',
      '.yyyyyysdYddYdl...',
      '...yyyydd.........'
    ],
    warhead_bat: [
      '.........l..l.....',
      '.yyyy..uuUUUUUl...',
      '.YzzzRuUUUUUUUUl..',
      '.YYYYRUUUUUuuuUl..',
      '.YzzzRuuuuuuuuUl..',
      '.yyyy..uuuuu.l....',
      '..........l.......'
    ],
    warhead_tnt: [
      '.........RRRR.....',
      '.yyyyysRRRRRRR....',
      '.YzzzzmRhYhRROz...',
      '.YYYYYmRRYRRROz...',
      '.YYYYYmRrrrrrRR...',
      '.yyyyysrrrrrrr....',
      '.........rrrr.....'
    ],
    warhead_ice: [
      '..........C.......',
      '.yyyyyscCCCc......',
      '.YzzzzmBCwwwCCc...',
      '.YYYYYmBBCCwwwCw..',
      '.YYYYYmBBcccCCC...',
      '.yyyyysbBBcc......',
      '..........B.......'
    ],
    warhead_fire: [
      '...........O......',
      '.yyyyys..OOYO.....',
      '.YzzzzmORhOZYO....',
      '.YYYYYmORRZZZYO...',
      '.YYYYYmOOROOYO....',
      '.yyyyys..OOO......'
    ],
    warhead_shock: [
      '..........P.P.....',
      '.yyyyysOmPVPP.....',
      '.YzzzzmOmVwwPP....',
      '.YYYYYmOmVVwwPP...',
      '.YYYYYmOmPVPP.....',
      '.yyyyysOmP..P.....'
    ],
    warhead_void: [
      '..........PP......',
      '.yyyyys.VVVVV.....',
      '.YzzzzmVkkkkkVP...',
      '.YYYYYmVkvkvkVP...',
      '.YYYYYmVkkkkkV....',
      '.yyyyys.VVVVV.....'
    ],
    warhead_anvil: [
      '..........lllll...',
      '.yyyyys..lmmmml...',
      '.YzzzzmmmlmYmml...',
      '.YYYYYmmmlmYmml...',
      '.YYYYYdddlmYmml...',
      '.yyyyys..dddddd...'
    ],

    /* ===================== 3. PROPELLANT (장약) ===================== */
    powder_keg: [
      '...........z......',
      '..........YOY.....',
      '...ssssssffO......',
      '..suuuuuuuus......',
      '..sRRRRRRRRs......',
      '..suUYYYYUus......',
      '..sRRRRRRRRs......',
      '...dddddddd.......'
    ],
    powder_chili: [
      '......ss.O........',
      '.....sllsOYO......',
      '.....smms.O.......',
      '...ssRRRRss.......',
      '..sRRhhhhRRs......',
      '..sRROYYORRs......',
      '..sRRRRRRRRs......',
      '...srrrrrrs.......'
    ],
    powder_rocket: [
      '....RR............',
      '.....RRR.ll.......',
      '..O..RRRRllRRRR...',
      '.OYO.RhhhllhhhRR..',
      'OZYO.RRRRllRRRRR..',
      '.OYO.rrrrddrrrr...',
      '....rr............'
    ],
    powder_battery: [
      '...RR.....ss......',
      '..RRRRRRRRRR.P....',
      '..ddddddddddPP....',
      '..ddYdYYdYddPPP...',
      '..ddYddYdYddPP....',
      '..ssssssssss.P....'
    ],
    powder_nitro: [
      '.............mm...',
      '..bbbbbbbbb.mllm..',
      '.bBBBBBBBBBbbmmm..',
      '.bBBCBBBCBBbddd...',
      '.bBBBBBBBBBb......',
      '..bbbbbbbbb.......'
    ],

    /* ===================== 4. PRIMER / FUSE (뇌관 — 작고 콤팩트!) ===================== */
    primer_sparkplug: [
      '.............P....',
      '.ll......mm.P.P...',
      'lmmwwwssmmml.P....',
      'lmmwRwslmmmlPP....',
      'lmmwwwsdmmm.......',
      '.dd......dd.......'
    ],
    primer_button: [
      '...RRRRR..........',
      '..RhhhhhR.........',
      '..RRRRRRR.........',
      '.smmmmmmms........',
      '.smYmmYmmms.......',
      '.sdddddddds.......'
    ],
    primer_radar: [
      '.....h............',
      '....hRh...c.......',
      '..ssRRRss..c......',
      '.sllllllls.c......',
      '.smmcccmmms.......',
      '..yyyyyyy.........'
    ],
    primer_cap: [
      '...........z......',
      '...yyyyy..YOY.....',
      '..yYYYYYyffO......',
      '.yYwYYYwYy........',
      '.yYYwwwYYy........',
      '..yyyyyyy.........'
    ],

    /* ===================== 5. GRIP (손잡이: 상단 레일 클램프 + 자연스러운 손잡이 / B급 조이스틱·렌치!) ===================== */
    grip_joystick: [
      '.dddddddddd.',
      '.slsslsslss.',
      '....mmmm....',
      '.....sl.....',
      '.....sl.....',
      '....RRRR....',
      '...RhhhhR...',
      '...RRRRRR...',
      '....rrrr....'
    ],
    grip_wrench: [
      '.dddddddddd.',
      '.slsslsslss.',
      '....mRRm....',
      '....RRRR....',
      '....RhhR....',
      '....RRRR....',
      '...sRllRs...',
      '..sll..lls..',
      '..smm..mms..'
    ],
    grip_knuckle: [
      '.dddddddddd.',
      '.slsslsslss.',
      '...sTTTsYY..',
      '...sTTTs..Y.',
      '..sTTTs...Y.',
      '..sTTTs..Y..',
      '..sdddsYYY..'
    ],
    grip_katana: [
      '.dddddddddd.',
      '.slsslsslss.',
      '...YYYYYY...',
      '....RdRd....',
      '....dRdR....',
      '....RdRd....',
      '....YYYY....'
    ],
    grip_flashlight: [
      '.dddddddddd.',
      '.slsslsslss.',
      '..sdddsmmmC.',
      '..sTTTslllCC',
      '..sTTTsdddC.',
      '.sTTTs......',
      '.sddds......'
    ],
    grip_grenade: [
      '.dddddddddd.',
      '.slsslsslss.',
      '....smmYY...',
      '...gGgGg.Y..',
      '..gGGgGGgY..',
      '..gGgGgGg...',
      '...ggggg....'
    ],
    grip_c4: [
      '.dddddddddd.',
      '.slsslsslss.',
      '..RTTTTTTB..',
      '..RTddddTB..',
      '..RTdRRdTB..',
      '..RTddddTB..',
      '..RttttttB..'
    ],

    /* ===================== 6. SCOPE / SIGHT (조준경: 하단 레일 + 개성적 광학/과장된 B급 모니터·망원경!) ===================== */
    // 과장된 B급 히어로: 3단 망원경 + 커다란 돋보기!
    scope_magnifier: [
      '...........CCC....',
      '..ssmmmmssCwwwC...',
      '.slllllllsCwwwC...',
      '.sddffddds.CCC....',
      '....sffsssmm......',
      '....dd...dd.......',
      '..dddddddddddd....'
    ],
    // 과장된 B급 히어로: 긴 황동 해적 단안경!
    scope_spyglass: [
      '............YYYYY.',
      '..yyYYYYYYYYzzzzYC',
      '.yYYYYYYYYYYYYYYCC',
      '.yyyyyyyyyyyyyyyCC',
      '.....dd...ddyyyy..',
      '...dddddddddddd...'
    ],
    scope_binos: [
      '...ssss.ssss...',
      '..smGGmsmGGms..',
      '..smGgmsmGgms..',
      '...sdds.sdds...',
      '.....dd..dd....',
      '..ddddddddddd..'
    ],
    // 과장된 B급 히어로: 80년대 미니 CRT 레이더 모니터!
    scope_crt: [
      '...ssssssssss...',
      '..sddddddddddss.',
      '..sdGGGGGGGeGds.',
      '..sdGGGeGGGGdds.',
      '..sdGGGGGGGGdds.',
      '...ssddRRdddds..',
      '..dddddddddddd..'
    ],
    // 과장된 B급 히어로: 테슬라 코일 타워 조준경!
    scope_tesla: [
      '.....PP..PP.....',
      '....PVVwwVVP....',
      '..ssmOOOOmmss...',
      '.slllooooolllsP.',
      '.sdddddddddddPP.',
      '....dd...dd.....',
      '..ddddddddddd...'
    ],
    scope_cryo: [
      '.....C..C......',
      '..ssBCCCCBBss..',
      '.sllBBBBBBllsC.',
      '.sddbbbbbbddsC.',
      '....dd..dd.....',
      '..dddddddddd...'
    ],
    scope_thermal: [
      '.......RR......',
      '..ssmmRRRRmss..',
      '.sllllOOOOllsO.',
      '.sddddrrrrddsO.',
      '....dd..dd.....',
      '..dddddddddd...'
    ],
    scope_holo: [
      '...ssssssss...',
      '..sllcccclls..',
      '..slc.R.ccls..',
      '..slcRRR.cls..',
      '..slc.R.ccls..',
      '..sdddddddds..',
      '.dddddddddddd.'
    ],
    scope_detonator: [
      '.......z.......',
      '......YOY......',
      '...ssssOsss....',
      '..sRRRRRRRRs...',
      '.sRdRYYYYRdRs..',
      '..sdddddddds...',
      '.dddddddddddd..'
    ],
    // 자연스럽게 작은 보조 렌즈 (scopeLens: 스코프 앞에 딱 달라붙는 소형 광학 프리즘!)
    lens_prism: [
      '.sss..',
      'smCCs.',
      'smCwC.',
      'smCCs.',
      '.sdds.'
    ],
    lens_laser: [
      '.ssss.',
      'slllR.',
      'sdddRR',
      '.ssss.'
    ],

    /* ===================== 7. BARREL (총열: 좌측 결합부 -> 우측 포구 끝! 길이가 제각각!) ===================== */
    // 과장된 B급 히어로: 초대형 못 박힌 야구배트 중총열 (24px long!)
    barrel_bat: [
      '............l...l.......',
      'd.........uuUUUUUl......',
      'mRRssssssuUUUUUUUUUl....',
      'mRRllllllUUUUUUUUUUUl...',
      'mRRddddddUUUUuuuuUUUl...',
      'd.........uuuuuuu.l.....',
      '.............l..........'
    ],
    // 과장된 B급 히어로: 길쭉한 일본도 카타나 총검 총열 (27px long!)
    barrel_katana: [
      'dllllllllllllllllllllll....',
      'mmmmmmmmmmmmmmmmmmmmmmml...',
      'dddddddddddddddddddddddd...',
      '.....Y.wwwwwwwwwwwwwwwwl...',
      '...RRYYllllllllllllllllllw.',
      '...ddY.mmmmmmmmmmmmmmmmml..'
    ],
    // 과장된 B급 히어로: 총열 하단 대형 오렌지 전기톱 (24px long!)
    barrel_chainsaw: [
      'dlllllllllllllllllllll..',
      'mmmmmmmmmmmmmmmmmmmmmml.',
      'ddddOOOOOOOOOOOOOOOO....',
      '...OORROO.w.w.w.w.w.w...',
      '...OOOOOOlllllllllllll..',
      '...oooooo.w.w.w.w.w.w...'
    ],
    // 과장된 B급 히어로: 6연장 회전 미니건 총열 (23px long!)
    barrel_minigun: [
      'dssllllllllllllllsslll.',
      'mssddddddddddddddssddd.',
      'mYYllllllllllllllYYlll.',
      'mYYddddddddddddddYYddd.',
      'mssllllllllllllllsslll.',
      'dssddddddddddddddssddd.'
    ],
    // 전자기 레일 포신 (22px long!)
    barrel_rail: [
      'dmmOOmOOmOOmOOmOOmOOll',
      'mllOOmOOmOOmOOmOOmOOll',
      'mccccccccccccccccccccC',
      'mddOOmOOmOOmOOmOOmOOll',
      'dmmOOmOOmOOmOOmOOmOOll'
    ],
    // 화염 토치 총열 (21px long!)
    barrel_torch: [
      'dlllllllllllllll..O..',
      'mmmmmmmmmmmmmmll.OYO.',
      'dddRRRRRRRRRRdmmOZYZO',
      '...RhhhhhhhhRddd.OYO.',
      '...rrrrrrrrrr.....O..'
    ],
    // 해적 나팔총 깔때기 총열 (21px long!)
    barrel_blunderbuss: [
      '..............ssss...',
      '............ssmmmmss.',
      'dlllllllllssmmddddmms',
      'mYYmmmmmmmmmddmmmmdds',
      'mYYmmmmmmmmmddmmmmdds',
      'ddddddddddssmmddddmms',
      '............ssddddss.'
    ],
    // 냉각 방열 총열 (18px long!)
    barrel_cryo: [
      'dllBBllBBllBBllBBl',
      'mllCCllCCllCCllCCl',
      'mddBBddBBddBBddBBd',
      'd..BB..BB..BB..BB.'
    ],
    // 다연장 미니 미사일 포격 총열 (21px long!)
    barrel_missile: [
      '.....ssRRRRllRR......',
      'dllllllRhhhllhhRR....',
      'mmmmmmmRRRRllRRRRw...',
      'mmmmmmmssmmYYmmssl...',
      'dddddddRRRRllRRRRw...',
      '.......rrrrddrrrr....'
    ],
    // 폭발 TNT 묶음 총열 (20px long!)
    barrel_tnt_muzzle: [
      '.................z..',
      '................YOY.',
      'dllllRRRRdRRRRff.O..',
      'mmmmmRhhhTRhhhR.....',
      'mmmmmRRRRdRRRRR.....',
      'dddddrrrrdrrrrr.....'
    ],

    /* ===================== 7B. MUZZLE (포구 부착물: 총열의 실제 끝(tipX)에 딱 붙음!) ===================== */
    // 과장된 B급 히어로: 총구 끝에 꽂힌 거대 빨강·하양 확성기!
    muzzle_megaphone: [
      '.........RR....',
      '.......wwRR..c.',
      'dllllwwwwRR...c',
      'mRRRwwwwwRR.c.c',
      'dRRRwwwwwRR...c',
      '.......wwRR..c.',
      '.........RR....'
    ],
    // 3갈래 Y자 확산 소염기 (컴팩트~중형!)
    muzzle_duckbill: [
      '.....llllR.',
      '...llmmmmR.',
      'dlllllssss.',
      'mmmmmmmmmmR',
      'ddddddssss.',
      '...ddmmmmR.',
      '.....ddddR.'
    ],
    // 총구 TNT 폭압 소염기!
    muzzle_tnt: [
      '..........z.',
      '.........YOY',
      'dllRRRRRffO.',
      'mmmRhhhR....',
      'mmmRRRRR....',
      'dddrrrrr....'
    ],
    // 화염 토치 포구!
    muzzle_torch: [
      '.......O...',
      'dllll.OYO..',
      'mmmmmOZYZO.',
      'ddddd.OYO..',
      '.......O...'
    ],
    // 톱날 파쇄 소염기!
    muzzle_saw: [
      '....w.w.w..',
      'dlllllllll.',
      'mmmmmmmmmml',
      'dddddddddd.',
      '....w.w.w..'
    ],

    /* ===================== 8. MAGAZINE (탄창: 상단 급탄구가 리시버 하부에 쏙! 높이가 제각각!) ===================== */
    // 은색 덕트테이프 3중 바나나 탄창 (tall: 10px!)
    mag_triple: [
      '..mmmmmmmm..',
      '.sdd.TT.mml.',
      '.sdd.TT.mml.',
      'llllllllllll',
      'mmmmmmmmmmmm',
      '.sdd.TT.mml.',
      '.sdd.TT.mml.',
      'sdd.tt.mdd..',
      'sss.tt.ddd..'
    ],
    // 과장된 B급 히어로: 거대 토미건 원형 드럼 탄창 (11px tall!)
    mag_drum: [
      '....mmmm....',
      '....mllm....',
      '..ssmmmmss..',
      '.smYmmYmms..',
      'smYdmmmdYms.',
      'smmdRRRdms..',
      'smYdmmmdYms.',
      '.smYmmYmms..',
      '..ssddddss..'
    ],
    // 과장된 B급 히어로: 군용 AMMO 탄약통 + 탄띠!
    mag_ammobox: [
      '....mmmm....',
      '.ggggggggg.Y',
      'gGGGGGGGGGgY',
      'gGGGYGYGGGgY',
      'gGGYYYYYGGgY',
      'gGGGGGGGGGg.',
      '.ggggggggg..'
    ],
    // 과장된 B급 히어로: 탄창 자리에 꽂힌 12V 자동차 배터리!
    mag_battery: [
      '...mm..mm...',
      '.RRRRRRRRR.P',
      '.dddddddddPP',
      '.dYdYYdYddPP',
      '.dYddYdYddP.',
      '.sssssssss..'
    ],
    mag_cryo: [
      '...mmmm...',
      '.bbbbbbbb.',
      'bBBBBBBBBb',
      'bBBCwCCBBb',
      'bBBCCCCBBb',
      '.bbbbbbbb.'
    ],
    mag_saw: [
      '..mmmmmm..',
      '.sdddddds.',
      'wlmmmmmmwl',
      'wlmmRRmmwl',
      'wlmmmmmmwl',
      '.sdddddds.'
    ],
    mag_radio: [
      '..mmmm..l.',
      '.sdddds.lc',
      '.sTTTTsgGc',
      '.sTTTTsgdg',
      '.sTTTTsgGg',
      '.sddddsggg'
    ],
    // 과장된 B급 히어로: 빨간 TNT 다이너마이트 묶음 탄창!
    mag_tnt: [
      '..mmmmmm..z.',
      '.RRdRRdR.YOY',
      '.RhdRhdRffO.',
      'llllllllll..',
      '.RRdRRdR....',
      '.RRdRRdR....',
      '.rrdrdrr....'
    ],
    // 자연스럽게 작은 탄창 밑판 (magazineBase: 탄창 맨 아래(bottomY)에 딱 맞음!)
    mag_base_spring: [
      '.dddddddddd.',
      'slllllllllls',
      'smmYYYYYYmms',
      '..m......m..',
      '..mYYYYYYm..'
    ],
    mag_base_c4: [
      '.dddddddddd.',
      'sRRTTTTTTBBs',
      '.R.TdRRdT.B.',
      '...tttttt...'
    ],
    // 자연스럽게 작은 탄창 래치 (baseLatch: 밑판 옆에 딱 붙는 소형 래치!)
    latch_quick: [
      'slll.',
      'smYYs',
      'sddd.'
    ],

    /* ===================== 9. STOCK (개머리판: 우측 결합부가 리시버 뒤(col=0)에 딱! 길이가 제각각!) ===================== */
    // 과장된 B급 히어로: 길쭉한 야전삽 손잡이 개머리판 (21px long!)
    stock_shovel: [
      '.uuuuu...............',
      'uUU.UUuuuuuuuuuuusss.',
      'uUU.UUUUUUUUUUUUUlll.',
      'uUU.UUUUUUUUUUUUUmmm.',
      'uUU.UUuuuuuuuuuuuddd.',
      '.uuuuu...............'
    ],
    // 유압 쇼크업소버 피스톤 개머리판 (18px long!)
    stock_piston: [
      '.dsssss...........',
      '.dsllllsmmmmmmmss.',
      '.dsddddsmYmmYmmll.',
      '.d.ssssllllllllmm.',
      '.dsllllsmYmmYmmdd.',
      '.dsddddsmmmmmmm...'
    ],
    // 방탄 방벽 개머리판 (17px long!)
    stock_shield: [
      '.dsssssss........',
      '.dsllllls........',
      '.dsmCCCmsssssmmm.',
      '.dsmYYYmlllllmmm.',
      '.dsmmmmmdddddddd.',
      '.dsddddds........'
    ],
    // 코일 스프링 반동 완충 개머리판 (17px long!)
    stock_spring: [
      '.dm..............',
      '.dm.ll.ll.ll.sss.',
      '.dm.l.ll.ll.llll.',
      '.dml...l...l.mmm.',
      '.dm.l.ll.ll.lddd.',
      '.dm.ll.ll.ll.ddd.'
    ],
    // 야구배트 자루 개머리판 (19px long!)
    stock_bat: [
      '.d..l..............',
      'dmuuUUUUuuuuuRRsss.',
      'dmUUUUUUUUUUUURlll.',
      'dmUUUUuuuuuuuRRddd.',
      '.d..l..............'
    ],
    // 의무 구급팩 개머리판 (16px long!)
    stock_med: [
      '.dwwwwwwww......',
      '.dwlwRRwlwsssll.',
      '.dwwRRRRwwlllmm.',
      '.dwlwRRwlwddddd.',
      '.dmmmmmmmm......'
    ],
    // 무전기 교신 개머리판 (16px long!)
    stock_radio: [
      '....l...........',
      '....l.c.........',
      '.dgGGg.c........',
      '.dgddgsssssllmm.',
      '.dgGGglllllmmdd.',
      '.dggggddddd.....'
    ],
    // 과장된 B급 히어로: 빨간 항공폭탄/다이너마이트 개머리판 (20px long!)
    stock_bomb: [
      '.rr...........z.....',
      '.rrr.RRRRRRR.YOY....',
      '.rrrrRRRhhhRffOsss..',
      '.rrrRRRRYYYRRRRlll..',
      '.rrrrRRRrrrRRRRddd..',
      '.rr..rrrrrrr........'
    ],
    // 자연스럽게 작은 견착 패드 (stockPad: 개머리판 맨 왼쪽 끝(rearX)에 딱 붙음!)
    pad_rubber: [
      'sss.',
      'sTTs',
      'sTTs',
      'sTTs',
      'sTTs',
      'sdds'
    ],
    pad_shield: [
      'ssss.',
      'sCCs.',
      'sYYs.',
      'smms.',
      'sdds.'
    ],
    pad_bomb: [
      'rrr.',
      'rRRs',
      'rYYs',
      'rRRs',
      'rrrs'
    ],

    /* ===================== 10. TRIGGER / CONTROL / CORE (자연스럽게 콤팩트한 트리거 & 측면 제어 모듈!) ===================== */
    // 콤팩트 오락실 터보 버튼 제어기 (10x6!)
    ctrl_arcade: [
      '.ssssssss.',
      'slllllllls',
      'smRRmYYmYs',
      'smhhmzzmYs',
      'smRRmYYmYs',
      '.dddddddd.'
    ],
    // 콤팩트 태엽 크랭크 제어기 (10x6!)
    ctrl_crank: [
      '....lll...',
      '...lmm....',
      '.ssmmssss.',
      'smRRmmYms.',
      'smRRmmYms.',
      '.dddddddd.'
    ],
    // 콤팩트 N2O 니트로 트리거 (8x6!)
    ctrl_nitro: [
      '.bbbbbb.',
      'bBBCCBBm',
      'bBBBBBBd',
      '..s.Y.s.',
      '..sYY.s.',
      '...sss..'
    ],
    // 콤팩트 황금 퀵볼트 트리거 (8x6!)
    ctrl_bolt: [
      '.ssssss.',
      'sllYYlls',
      'sdddddds',
      '..sYY.s.',
      '..sY..s.',
      '...sYs..'
    ],
    // 콤팩트 헤어 트리거 (7x6!)
    ctrl_hair: [
      '.sssss.',
      'sRRRRRs',
      'sddddds',
      '..sR.s.',
      '..sR.s.',
      '...ss..'
    ],
    // 콤팩트 네온 칩셋 제어기 (10x6!)
    ctrl_cpu: [
      '..l.l.l...',
      '.smmmmmms.',
      'smGGeGGms.',
      'smGeGeGms.',
      '.sdddddds.',
      '..l.l.l...'
    ],
    // 콤팩트 보라 중력 코어 (9x6!)
    ctrl_blackhole: [
      '.smmmmms.',
      'smVVVVVms',
      'smVkPPkVs',
      'smVkPPkVs',
      'smVVVVVms',
      '.sddddds.'
    ],
    // 콤팩트 방사능 과부하 코어 (9x6!)
    ctrl_reactor: [
      '.smmmmms.',
      'smYYYYYms',
      'smYkYkYms',
      'smYkkYYms',
      'smYYYYYms',
      '.sddddds.'
    ],
    // 콤팩트 드론 관제 패드 (10x6!)
    ctrl_drone: [
      'cc......cc',
      '.s.ssss.s.',
      '..smmmms..',
      '..smRRms..',
      '..sdddds..'
    ],
    // T자형 다이너마이트 플런저 기폭기 (10x7!)
    ctrl_detonator: [
      '..RRRRRR..',
      '....ll....',
      '.smmmmmms.',
      'smRYYYYRms',
      'smRdRRdRms',
      '.sdddddds.'
    ],

    /* ===================== 11. LAUNCHER & 40mm GRENADE (하부 유탄발사기 & 부속 + 40mm 유탄!) ===================== */
    // 과장된 B급 히어로: 해적 대포/경고줄 박격포 하부 유탄발사기 (18px long!)
    gl_cannon: [
      '.dddddddddddddd...',
      '.slsslsslsslssl...',
      'ssmmmmmmmmmmmmmmss',
      'smYmmYmmYmmYmmYmml',
      'sdYddYddYddYddYddd',
      '...sdds...........',
      '..sdds............'
    ],
    // 2연장 유탄발사기 (17px long!)
    gl_twin: [
      '.dddddddddddddd..',
      '.slsslsslsslssl..',
      'sllllllllllllllls',
      'sddddddddddddddds',
      'sllllllllllllllls',
      'sddddddddddddddds',
      '...sdds..........'
    ],
    // 하부 유탄 연장 총열 (grenadeBarrel: 발사기 앞(frontX)에 딱 붙음!)
    gl_tube_ext: [
      'sllllllllll.',
      'smmYYmmmmmml',
      'sdddddddddd.'
    ],
    // 하부 유탄 총구 링 (grenadeCollar: 연장 총열 끝에 딱 붙음!)
    collar_ring: [
      '.ssss.',
      'smYYms',
      'smYYms',
      '.sdds.'
    ],
    // 하부 유탄 약실 모듈 (grenadeChamber: 발사기 측면에 콤팩트 장착!)
    chamber_box: [
      '.ssssss.',
      'smRRRRms',
      'smYYYYms',
      '.sdddds.'
    ],
    // 40mm 유탄 탄약들
    gl_shell_frag: [
      '..yyyy.gGg..',
      '.yYYYYgGGgg.',
      '.yYzzYgGgGgG',
      '.yYYYYgGGggG',
      '..yyyy.gggg.'
    ],
    gl_shell_shark: [
      '..yyyygggggg..',
      '.yYYYYgGGGGgg.',
      '.yYzzYgGGwYGgg',
      '.yYYYYgggwwwgg',
      '.yYYYYgggRRRg.',
      '..yyyygggggg..'
    ],
    gl_shell_cryo: [
      '..yyyybBBBBb.',
      '.yYYYYbBCwCBb',
      '.yYzzYbBCCCbC',
      '.yYYYYbBBBBb.',
      '..yyyybbbbbb.'
    ],
    gl_shell_fire: [
      '..yyyyRRRRRR..',
      '.yYYYYRhhhhRO.',
      '.yYzzYRRYYROYO',
      '.yYYYYRrrrrRO.',
      '..yyyyrrrrrr..'
    ],
    gl_shell_emp: [
      '..yyyyVVVVVV.P',
      '.yYYYYVPPPPVP.',
      '.yYzzYVwwwwVPP',
      '.yYYYYvvvvvv.P',
      '..yyyyvvvvvv..'
    ]
  };

  const SLOT_POOLS = {
    casing:         ['casing_ice', 'casing_saw', 'casing_spring', 'casing_tnt', 'casing_clock', 'casing_shock'],
    warhead:        ['warhead_drill', 'warhead_bat', 'warhead_tnt', 'warhead_ice', 'warhead_fire', 'warhead_shock', 'warhead_void', 'warhead_anvil'],
    payload:        ['warhead_tnt', 'warhead_ice', 'warhead_fire', 'warhead_shock', 'warhead_void', 'warhead_anvil', 'warhead_drill'],
    ammo:           ['warhead_bat', 'warhead_tnt', 'warhead_drill', 'warhead_anvil', 'casing_saw'],
    propellant:     ['powder_keg', 'powder_chili', 'powder_rocket', 'powder_battery', 'powder_nitro'],
    primer:         ['primer_sparkplug', 'primer_button', 'primer_radar', 'primer_cap'],
    grip:           ['grip_joystick', 'grip_wrench', 'grip_knuckle', 'grip_katana', 'grip_flashlight', 'grip_grenade', 'grip_c4'],
    gripPanel:      ['grip_knuckle', 'grip_katana', 'grip_joystick', 'grip_wrench'],
    scope:          ['scope_magnifier', 'scope_spyglass', 'scope_binos', 'scope_crt', 'scope_tesla', 'scope_cryo', 'scope_thermal', 'scope_holo', 'scope_detonator'],
    grenadeSight:   ['scope_crt', 'scope_holo', 'scope_thermal', 'scope_cryo', 'scope_detonator'],
    scopeLens:      ['lens_prism', 'lens_laser'],
    barrel:         ['barrel_bat', 'barrel_katana', 'barrel_chainsaw', 'barrel_minigun', 'barrel_rail', 'barrel_torch', 'barrel_blunderbuss', 'barrel_cryo', 'barrel_missile', 'barrel_tnt_muzzle'],
    muzzle:         ['muzzle_megaphone', 'muzzle_duckbill', 'muzzle_tnt', 'muzzle_torch', 'muzzle_saw'],
    slide:          ['barrel_minigun', 'barrel_rail', 'barrel_katana', 'barrel_torch'],
    grenadeBarrel:  ['gl_tube_ext'],
    grenadeCollar:  ['collar_ring'],
    magazine:       ['mag_triple', 'mag_drum', 'mag_ammobox', 'mag_battery', 'mag_cryo', 'mag_saw', 'mag_radio', 'mag_tnt'],
    magazineBase:   ['mag_base_spring', 'mag_base_c4'],
    baseLatch:      ['latch_quick'],
    stock:          ['stock_shovel', 'stock_piston', 'stock_shield', 'stock_spring', 'stock_bat', 'stock_med', 'stock_radio', 'stock_bomb'],
    stockPad:       ['pad_rubber', 'pad_shield', 'pad_bomb'],
    trigger:        ['ctrl_nitro', 'ctrl_bolt', 'ctrl_hair', 'ctrl_detonator'],
    triggerContact: ['ctrl_bolt', 'ctrl_hair', 'ctrl_blackhole', 'ctrl_cpu'],
    frame:          ['ctrl_arcade', 'ctrl_nitro', 'ctrl_cpu', 'ctrl_bolt'],
    control:        ['ctrl_arcade', 'ctrl_crank', 'ctrl_cpu', 'ctrl_blackhole', 'ctrl_drone', 'ctrl_detonator'],
    core:           ['ctrl_reactor', 'ctrl_blackhole', 'ctrl_cpu', 'ctrl_drone', 'ctrl_detonator'],
    launcher:       ['gl_cannon', 'gl_twin'],
    grenadeAmmo:    ['gl_shell_frag', 'gl_shell_shark', 'gl_shell_cryo', 'gl_shell_fire', 'gl_shell_emp'],
    grenadeChamber: ['chamber_box'],
    grenadeFuse:    ['primer_radar', 'primer_button', 'primer_sparkplug'],
    grenadeLiner:   ['gl_shell_cryo', 'gl_shell_emp', 'gl_shell_fire', 'gl_shell_frag']
  };

  const cache = new Map();

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h;
  }

  function pickFromPool(pool, originalId, kind, usedSprites) {
    if (!pool || !pool.length) return 'ctrl_arcade';
    const h = hashStr(originalId);
    if (!usedSprites) return pool[((h ^ (h >>> 7)) >>> 0) % pool.length];
    // Pick least-used sprite inside the slot+synergy pool so neighboring attachments look wildly distinct!
    const start = ((h ^ (h >>> 7)) >>> 0) % pool.length;
    let bestKey = pool[start], bestScore = Infinity;
    for (let i = 0; i < pool.length; i++) {
      const cand = pool[(start + i) % pool.length];
      const kindCount = usedSprites.get(`${kind}|${cand}`) || 0;
      const globalCount = usedSprites.get(cand) || 0;
      const score = kindCount * 10 + globalCount;
      if (score < bestScore) { bestScore = score; bestKey = cand; }
    }
    return bestKey;
  }

  // Strictly synergy-matched multi-item scrapyard pools per attachment slot!
  // Shock = batteries/chargers/powerstrip/swatter/taser/sparkplug/tesla
  // Chill = ice/fridge/popsicle/snowglobe/extinguisher/cooling-fan/goggles/iceblock
  // Burn  = iron/hairdryer/stove/matchbox/lighter/torch/hotsauce/molotov
  // Explosion = TNT/C4/mine/pressure-cooker/firecracker/propane/grenade/detonator
  const SYNERGY_POOLS = {
    warhead: {
      explosion: ['warhead_tnt', 'exp_firecracker', 'exp_mine'],
      shock:     ['warhead_shock', 'shock_taser', 'primer_sparkplug'],
      chill:     ['warhead_ice', 'cryo_iceblock', 'cryo_snowglobe'],
      burn:      ['warhead_fire', 'burn_matchbox', 'burn_iron'],
      pierce:    ['warhead_drill', 'warhead_anvil'],
      impact:    ['warhead_bat', 'warhead_anvil', 'junk_brick'],
      ballistic: ['warhead_void', 'warhead_bat', 'warhead_drill'],
      shatter:   ['warhead_anvil', 'warhead_drill', 'casing_saw'],
      _default:  ['warhead_anvil', 'warhead_drill', 'warhead_bat', 'warhead_void']
    },
    casing: {
      explosion: ['casing_tnt', 'exp_firecracker', 'casing_clock'],
      shock:     ['casing_shock', 'shock_charger', 'shock_taser'],
      chill:     ['casing_ice', 'cryo_iceblock'],
      burn:      ['burn_matchbox', 'casing_tnt', 'warhead_fire'],
      shatter:   ['casing_saw', 'casing_spring'],
      ballistic: ['casing_spring', 'casing_clock', 'casing_saw'],
      _default:  ['casing_saw', 'casing_spring', 'casing_clock', 'casing_tnt', 'casing_ice', 'casing_shock']
    },
    propellant: {
      explosion: ['powder_keg', 'exp_firecracker', 'powder_rocket'],
      shock:     ['powder_battery', 'shock_charger', 'shock_powerstrip'],
      chill:     ['powder_nitro', 'cryo_iceblock'],
      burn:      ['powder_chili', 'burn_matchbox', 'burn_stove'],
      ballistic: ['powder_rocket', 'powder_nitro', 'powder_keg'],
      barrage:   ['powder_rocket', 'powder_battery', 'powder_keg'],
      _default:  ['powder_keg', 'powder_rocket', 'powder_nitro', 'powder_chili', 'powder_battery']
    },
    primer: {
      explosion: ['primer_button', 'exp_mine', 'exp_firecracker', 'primer_cap'],
      shock:     ['primer_sparkplug', 'shock_charger', 'shock_taser'],
      chill:     ['cryo_iceblock', 'cryo_snowglobe', 'primer_radar'],
      burn:      ['burn_matchbox', 'burn_lighter_scope', 'primer_cap'],
      precision: ['primer_radar', 'primer_cap'],
      _default:  ['primer_radar', 'primer_button', 'primer_cap', 'primer_sparkplug']
    },
    barrel: {
      explosion: ['exp_c4_barrel', 'barrel_tnt_muzzle', 'barrel_missile'],
      shock:     ['shock_jumper_barrel', 'barrel_rail', 'shock_swatter'],
      chill:     ['cryo_extinguisher', 'barrel_cryo'],
      burn:      ['burn_hairdryer', 'barrel_torch'],
      pierce:    ['barrel_katana', 'junk_crowbar', 'barrel_rail'],
      shatter:   ['barrel_chainsaw', 'junk_crowbar', 'barrel_katana'],
      impact:    ['barrel_bat', 'junk_sledge', 'barrel_blunderbuss'],
      barrage:   ['barrel_minigun', 'barrel_chainsaw'],
      ballistic: ['barrel_blunderbuss', 'junk_sledge', 'barrel_katana'],
      multishot: ['barrel_blunderbuss', 'barrel_minigun', 'barrel_missile'],
      crew:      ['junk_vacuum', 'barrel_minigun', 'barrel_rail'],
      _default:  ['barrel_minigun', 'barrel_chainsaw', 'barrel_bat', 'barrel_katana', 'barrel_blunderbuss', 'junk_crowbar', 'junk_sledge', 'junk_vacuum']
    },
    muzzle: {
      explosion: ['muzzle_tnt', 'exp_firecracker', 'exp_mine'],
      shock:     ['shock_swatter', 'shock_taser', 'shock_charger'],
      chill:     ['cryo_fan_muzzle', 'cryo_iceblock'],
      burn:      ['muzzle_torch', 'burn_iron', 'burn_matchbox'],
      multishot: ['junk_wateringcan', 'muzzle_duckbill', 'junk_trumpet'],
      impact:    ['muzzle_megaphone', 'junk_trumpet', 'junk_brick'],
      shatter:   ['muzzle_saw', 'muzzle_duckbill'],
      pierce:    ['muzzle_saw', 'junk_trumpet'],
      _default:  ['muzzle_megaphone', 'muzzle_duckbill', 'muzzle_saw', 'junk_wateringcan', 'junk_trumpet']
    },
    magazine: {
      explosion: ['mag_tnt', 'exp_pressurecooker', 'exp_propane_mag'],
      shock:     ['mag_battery', 'shock_powerstrip', 'shock_charger'],
      chill:     ['cryo_fridge', 'cryo_popsicle_mag', 'mag_cryo'],
      burn:      ['burn_stove', 'burn_matchbox', 'burn_iron'],
      barrage:   ['mag_drum', 'mag_ammobox', 'mag_triple'],
      feed:      ['mag_triple', 'mag_drum', 'mag_ammobox'],
      shatter:   ['mag_saw', 'mag_triple'],
      crew:      ['mag_radio', 'mag_ammobox', 'mag_drum'],
      _default:  ['mag_drum', 'mag_ammobox', 'mag_triple', 'mag_saw', 'mag_radio']
    },
    magazineBase: {
      explosion: ['mag_base_c4', 'exp_mine', 'exp_firecracker'],
      shock:     ['shock_charger', 'shock_taser', 'shock_powerstrip'],
      chill:     ['cryo_iceblock', 'cryo_fan_muzzle'],
      burn:      ['burn_iron', 'burn_matchbox'],
      impact:    ['junk_brick', 'mag_base_spring'],
      _default:  ['mag_base_spring', 'junk_brick', 'mag_base_c4']
    },
    baseLatch: {
      explosion: ['exp_mine', 'mag_base_c4'],
      shock:     ['shock_charger', 'shock_taser'],
      chill:     ['cryo_iceblock'],
      burn:      ['burn_matchbox'],
      _default:  ['latch_quick', 'ctrl_bolt', 'junk_brick']
    },
    stock: {
      explosion: ['stock_bomb', 'exp_pressurecooker', 'exp_propane_mag'],
      shock:     ['shock_battery_stock', 'shock_powerstrip', 'shock_swatter'],
      chill:     ['cryo_extinguisher', 'cryo_fridge', 'cryo_iceblock'],
      burn:      ['burn_iron', 'burn_stove'],
      impact:    ['stock_shield', 'stock_shovel', 'stock_bat'],
      feed:      ['stock_piston', 'stock_spring', 'junk_plunger'],
      barrage:   ['stock_piston', 'stock_spring', 'stock_shovel'],
      crew:      ['stock_radio', 'stock_med'],
      _default:  ['stock_shovel', 'stock_piston', 'stock_shield', 'stock_spring', 'stock_bat', 'stock_med', 'stock_radio', 'junk_plunger']
    },
    stockPad: {
      explosion: ['pad_bomb', 'exp_mine', 'exp_firecracker'],
      shock:     ['shock_charger', 'shock_taser', 'shock_powerstrip'],
      chill:     ['cryo_iceblock', 'cryo_fan_muzzle'],
      burn:      ['burn_iron', 'burn_matchbox'],
      impact:    ['pad_shield', 'junk_brick', 'pad_rubber'],
      _default:  ['pad_rubber', 'pad_shield', 'junk_brick']
    },
    scope: {
      explosion: ['scope_detonator', 'exp_mine', 'exp_firecracker'],
      shock:     ['scope_tesla', 'shock_charger', 'shock_taser'],
      chill:     ['cryo_snowglobe', 'scope_cryo', 'cryo_iceblock'],
      burn:      ['burn_lighter_scope', 'scope_thermal', 'burn_matchbox'],
      precision: ['junk_camera', 'scope_spyglass', 'scope_binos', 'scope_magnifier', 'scope_holo'],
      crew:      ['scope_crt', 'scope_holo', 'junk_camera'],
      multishot: ['scope_binos', 'scope_holo', 'junk_camera'],
      ballistic: ['scope_spyglass', 'scope_magnifier', 'scope_crt'],
      _default:  ['scope_crt', 'scope_holo', 'scope_spyglass', 'scope_binos', 'scope_magnifier', 'junk_camera']
    },
    scopeLens: {
      explosion: ['exp_mine', 'lens_laser'],
      shock:     ['shock_charger', 'scope_tesla'],
      chill:     ['cryo_snowglobe', 'cryo_iceblock'],
      burn:      ['burn_lighter_scope', 'scope_thermal'],
      _default:  ['lens_laser', 'lens_prism', 'junk_camera']
    },
    grip: {
      explosion: ['grip_grenade', 'grip_c4', 'exp_firecracker'],
      shock:     ['shock_taser', 'shock_swatter', 'shock_charger'],
      chill:     ['cryo_iceblock', 'cryo_fan_muzzle'],
      burn:      ['burn_iron', 'burn_matchbox', 'burn_lighter_scope'],
      impact:    ['grip_knuckle', 'junk_brick', 'grip_wrench'],
      crew:      ['grip_flashlight', 'grip_joystick'],
      feed:      ['grip_wrench', 'grip_joystick'],
      pierce:    ['grip_katana', 'grip_knuckle'],
      shatter:   ['grip_katana', 'grip_wrench'],
      _default:  ['grip_joystick', 'grip_wrench', 'grip_knuckle', 'grip_katana', 'grip_flashlight']
    },
    trigger: {
      explosion: ['ctrl_detonator', 'exp_mine', 'exp_firecracker'],
      shock:     ['shock_taser', 'shock_charger', 'shock_powerstrip'],
      chill:     ['cryo_iceblock', 'cryo_fan_muzzle'],
      burn:      ['burn_matchbox', 'burn_lighter_scope', 'burn_iron'],
      feed:      ['ctrl_bolt', 'ctrl_nitro', 'ctrl_hair'],
      barrage:   ['ctrl_crank', 'ctrl_arcade', 'ctrl_hair'],
      crew:      ['ctrl_drone', 'ctrl_cpu', 'ctrl_arcade'],
      _default:  ['ctrl_hair', 'ctrl_nitro', 'ctrl_bolt', 'ctrl_arcade', 'ctrl_crank', 'ctrl_cpu']
    },
    control: {
      explosion: ['ctrl_detonator', 'exp_mine', 'exp_firecracker', 'exp_pressurecooker'],
      shock:     ['shock_powerstrip', 'shock_charger', 'shock_taser', 'shock_swatter', 'ctrl_reactor'],
      chill:     ['cryo_iceblock', 'cryo_fan_muzzle', 'cryo_snowglobe'],
      burn:      ['burn_iron', 'burn_matchbox', 'burn_lighter_scope'],
      barrage:   ['ctrl_crank', 'ctrl_arcade', 'ctrl_nitro'],
      feed:      ['ctrl_bolt', 'ctrl_nitro', 'ctrl_cpu'],
      precision: ['ctrl_cpu', 'junk_camera', 'ctrl_arcade'],
      impact:    ['ctrl_blackhole', 'junk_brick', 'ctrl_reactor'],
      crew:      ['ctrl_drone', 'ctrl_cpu', 'scope_crt'],
      reaction:  ['ctrl_reactor', 'ctrl_blackhole', 'ctrl_cpu'],
      _default:  ['ctrl_arcade', 'ctrl_crank', 'ctrl_cpu', 'ctrl_blackhole', 'ctrl_reactor', 'ctrl_drone', 'ctrl_nitro', 'ctrl_bolt', 'junk_vacuum']
    },
    launcher: {
      _default:  ['gl_cannon', 'gl_twin']
    },
    grenadeAmmo: {
      chill:     ['gl_shell_cryo', 'cryo_iceblock'],
      burn:      ['gl_shell_fire', 'burn_matchbox'],
      shock:     ['gl_shell_emp', 'shock_taser'],
      explosion: ['gl_shell_frag', 'gl_shell_shark', 'exp_pressurecooker', 'exp_firecracker'],
      _default:  ['gl_shell_frag', 'gl_shell_shark', 'gl_shell_cryo', 'gl_shell_fire', 'gl_shell_emp']
    }
  };

  function pickSpriteKey(originalId, ability, p, usedSprites = null) {
    // Once locked at boot by applyScrapyardNames, always return the exact same sprite!
    if (p && p._spriteKey) return p._spriteKey;

    const kind = p?.kind || 'core';
    const id = String(originalId || '').toLowerCase();
    const name = (p?.origName || p?.name || '').toLowerCase();
    const txt = `${id} ${name} ${ability || ''} ${p?.element || ''}`;
    const syns = globalThis.IronSynergy?.of?.(originalId) || [];

    // Fixed launcher sub-parts
    if (kind === 'grenadeBarrel') return 'gl_tube_ext';
    if (kind === 'grenadeCollar') return 'collar_ring';
    if (kind === 'grenadeChamber') return 'chamber_box';
    if (kind === 'launcher') return txt.includes('쌍발') || id === 'gl_twin' ? 'gl_twin' : 'gl_cannon';

    // Map kind -> slot group
    let group = kind;
    if (kind === 'payload' || kind === 'ammo') group = 'warhead';
    else if (kind === 'grenadeFuse') group = 'primer';
    else if (kind === 'slide') group = 'barrel';
    else if (kind === 'grenadeSight') group = 'scope';
    else if (kind === 'gripPanel') group = 'grip';
    else if (kind === 'triggerContact' || kind === 'frame') group = 'trigger';
    else if (kind === 'core') group = 'control';
    else if (kind === 'grenadeLiner') group = 'grenadeAmmo';

    const table = SYNERGY_POOLS[group] || SYNERGY_POOLS.control;

    // 1) Element / Signature Synergy Priority (strict visual matching!)
    const hasSyn = s => syns.includes(s);
    const isShock = hasSyn('shock') || p?.element === 'shock' || ability === 'arc' || /감전|전격|방전|낙뢰|전도|과전압|emp|스파크|코일/.test(txt);
    const isChill = hasSyn('chill') || p?.element === 'chill' || ability === 'cryo' || /냉기|서리|빙결|얼음|한랭|동결|눈보라|살얼음|청색|방열/.test(txt);
    const isBurn  = hasSyn('burn')  || p?.element === 'burn'  || ability === 'thermal' || /화상|소이|화염|불씨|잿불|작열|열화상|열점|화재|개화|역화/.test(txt);
    const isExp   = hasSyn('explosion') || hasSyn('ordnance') || ability === 'explosive' || ability === 'meteor' || /폭발|폭압|기폭|유탄|유폭|파열|포격|폭격|지뢰|신관|초신성|성운/.test(txt);

    // Pick elemental / explosive synergy pool first (matching user's primary request!)
    const elemCandidates = [];
    if (isShock && table.shock) elemCandidates.push('shock');
    if (isChill && table.chill) elemCandidates.push('chill');
    if (isBurn && table.burn) elemCandidates.push('burn');
    if (isExp && table.explosion) elemCandidates.push('explosion');

    if (elemCandidates.length) {
      // If part has multiple elemental tags (e.g. shock + explosion), prefer its primary IronSynergy tag or hash-pick!
      let chosen = elemCandidates.find(e => syns[0] === e) || elemCandidates[0];
      if (elemCandidates.length > 1 && !syns.includes(chosen)) {
        chosen = elemCandidates[hashStr(originalId) % elemCandidates.length];
      }
      return pickFromPool(table[chosen], originalId, kind, usedSprites);
    }

    // 2) Secondary Non-Elemental Synergy Priority (pierce, shatter, impact, precision, barrage, feed, ballistic, multishot, crew, reaction)
    for (const s of syns) {
      if (table[s]) return pickFromPool(table[s], originalId, kind, usedSprites);
    }

    // 3) Ability fallback when no synergy matched a dedicated sub-pool
    const abMap = {
      railgun: 'pierce', shatter: 'shatter', knockback: 'impact', colossus: 'impact',
      precision: 'precision', overclock: 'barrage', speedload: 'feed',
      ricochet: 'ballistic', multishot: 'multishot', crew: 'crew', vortex: 'reaction'
    };
    if (ability && abMap[ability] && table[abMap[ability]]) {
      return pickFromPool(table[abMap[ability]], originalId, kind, usedSprites);
    }

    // 4) Rich default pool for this slot (spread across ALL unused silhouettes!)
    return pickFromPool(table._default || SLOT_POOLS[kind] || SLOT_POOLS.control, originalId, kind, usedSprites);
  }

  // SNK Metal Slug 6-stop hue-shifted shading ramps for 2x HD pixel-art upscaling
  const LIGHTER = {
    k: 'D', D: 'd', d: 's', s: 'M', M: 'm', m: 'L', L: 'l', l: 'w', w: 'w',
    x: 'u', u: 'U', U: 'W', W: 'f',
    t: 'q', q: 'T', T: 'Q', Q: 'f', f: 'w',
    X: 'r', r: 'R', R: 'h', h: 'w',
    o: 'O', O: 'F', F: 'Y',
    y: 'Y', Y: 'z', z: 'w',
    j: 'g', g: 'G', G: 'e', e: 'w',
    b: 'B', B: 'c', c: 'C', C: 'w',
    v: 'V', V: 'P', P: 'w'
  };
  const DARKER = {
    w: 'l', l: 'L', L: 'm', m: 'M', M: 's', s: 'd', d: 'D', D: 'k', k: 'k',
    W: 'U', U: 'u', u: 'x', x: 'D',
    f: 'Q', Q: 'T', T: 'q', q: 't', t: 'x',
    h: 'R', R: 'r', r: 'X', X: 'D',
    F: 'O', O: 'o', o: 'x',
    z: 'Y', Y: 'y', y: 'o',
    e: 'G', G: 'g', g: 'j', j: 'D',
    C: 'c', c: 'B', B: 'b', b: 'D',
    P: 'V', V: 'v', v: 'D'
  };
  const PLATE_MATS = new Set(['d', 's', 'M', 'm', 'L', 'l', 't', 'q', 'T', 'Q', 'g', 'G', 'r', 'R', 'u', 'U']);
  const hdCache = new Map();

  // Metal Slug 2x HD Pixel-Art Detailer:
  // 1) EPX diagonal silhouette chamfering (turns chunky 2x2 steps into crisp 1px arcade diagonals)
  // 2) Top-left directional rim lighting + underside AO shadow + right-edge drop shade
  // 3) Cylindrical checkerboard dithering on wide barrels/tubes/housings
  // 4) Recessed mechanical plate rivets & specular micro-glints on flat armor surfaces
  function upscaleMetalSlug2x(rows, cacheKey = null) {
    if (cacheKey && hdCache.has(cacheKey)) return hdCache.get(cacheKey);
    const h = rows.length;
    const w = Math.max(...rows.map(r => r.length));
    const src = (x, y) => {
      if (y < 0 || y >= h || x < 0 || x >= w) return null;
      const ch = rows[y][x];
      return (!ch || ch === '.' || ch === ' ') ? null : ch;
    };

    const W = w * 2, H = h * 2;
    const g = Array.from({ length: H }, () => Array(W).fill(null));

    // Pass 1: EPX / Scale2x diagonal bevel smoothing (preserves 1px spikes & isolated sparks!)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const C = src(x, y);
        const U = src(x, y - 1), D = src(x, y + 1), L = src(x - 1, y), R = src(x + 1, y);
        let tl = C, tr = C, bl = C, br = C;
        if (U !== D && L !== R) {
          // Guard against thinning 1px-wide protruding details into nothing
          const neighbors = (U ? 1 : 0) + (D ? 1 : 0) + (L ? 1 : 0) + (R ? 1 : 0);
          if (!C || neighbors >= 2) {
            if (U === L) tl = U;
            if (U === R) tr = U;
            if (D === L) bl = D;
            if (D === R) br = D;
          }
        }
        g[y * 2][x * 2] = tl;
        g[y * 2][x * 2 + 1] = tr;
        g[y * 2 + 1][x * 2] = bl;
        g[y * 2 + 1][x * 2 + 1] = br;
      }
    }

    // Pass 2: Directional SNK arcade lighting, cylindrical dithering & mechanical rivets
    const out = g.map(r => r.slice());
    const at = (x, y) => (y >= 0 && y < H && x >= 0 && x < W) ? g[y][x] : null;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = g[y][x];
        if (!c || c === 'k') continue;
        const u = at(x, y - 1), d = at(x, y + 1), l = at(x - 1, y), r = at(x + 1, y);
        const u2 = at(x, y - 2), d2 = at(x, y + 2);

        if (!u && d) {
          // Exposed top bevel: crisp top-left arcade highlight
          out[y][x] = !l ? (LIGHTER[LIGHTER[c] || c] || c) : (LIGHTER[c] || c);
        } else if (!d && u) {
          // Exposed bottom underside: deep ambient occlusion shade
          out[y][x] = DARKER[c] || c;
        } else if (!r && l && u && d) {
          // Right-facing drop shadow edge
          out[y][x] = DARKER[c] || c;
        } else if (!l && r && u && d) {
          // Left-facing catchlight edge
          out[y][x] = LIGHTER[c] || c;
        } else if (u && d && l && r) {
          // Interior cylindrical shading & Metal Slug dithering
          if (!d2 && (x + y) % 2 === 0 && l === c && r === c) {
            out[y][x] = DARKER[c] || c;
          } else if (!u2 && (x + y) % 2 === 0 && l === c && r === c && PLATE_MATS.has(c)) {
            out[y][x] = LIGHTER[c] || c;
          } else if (u !== c && d === c && PLATE_MATS.has(c) && u !== LIGHTER[c]) {
            // Subtle machined plate seam highlight when material changes vertically
            out[y][x] = LIGHTER[c] || c;
          }
        }
      }
    }

    // Pass 3: Recessed 1px Metal Slug plate rivets on large uniform armor panels
    for (let y = 2; y < H - 2; y++) {
      for (let x = 2; x < W - 2; x++) {
        const c = g[y][x];
        if (!PLATE_MATS.has(c)) continue;
        if ((x % 7 !== 3) || (y % 5 !== 2)) continue;
        if (g[y - 1][x] === c && g[y + 1][x] === c && g[y][x - 1] === c && g[y][x + 1] === c &&
            g[y - 1][x - 1] === c && g[y + 1][x + 1] === c && g[y - 2][x] && g[y + 2][x]) {
          out[y][x] = DARKER[DARKER[c] || c] || 'D';
          out[y - 1][x - 1] = LIGHTER[c] || c;
        }
      }
    }

    const result = out.map(row => row.map(ch => ch || '.').join(''));
    if (cacheKey) hdCache.set(cacheKey, result);
    return result;
  }

  // Maps gunsmith skin look ({metal, trim, panel}) onto the HD receiver's khaki/tan channels
  function skinTint(skin) {
    const lk = skin?.look;
    if (!lk) return null;
    return { T: lk.metal, Q: lk.trim, q: lk.panel, t: '#262d38', f: lk.trim };
  }

  function compileGrid(rows, { px = 3, accent = '#f2c575', outline = '#0a0c12', tint = null, origin = 'center' } = {}) {
    const h = rows.length;
    const w = Math.max(...rows.map(r => r.length));
    const grid = Array.from({ length: h + 2 }, () => Array(w + 2).fill(null));
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch !== '.' && ch !== ' ') grid[y + 1][x + 1] = ch;
      }
    }
    if (outline) {
      const out = [];
      for (let y = 0; y < h + 2; y++) {
        for (let x = 0; x < w + 2; x++) {
          if (grid[y][x]) continue;
          if ((y > 0 && grid[y - 1][x]) || (y < h + 1 && grid[y + 1][x]) ||
              (x > 0 && grid[y][x - 1]) || (x < w + 1 && grid[y][x + 1])) {
            out.push([x, y]);
          }
        }
      }
      for (const [x, y] of out) grid[y][x] = '_';
    }

    const totalW = (w + 2) * px;
    const totalH = (h + 2) * px;
    // 'topleft' uses (0,0) at content pixel (0,0) (with 1px outline at -px) so grid coords align pixel-perfectly!
    const ox = origin === 'topleft' ? -px : -totalW / 2;
    const oy = origin === 'topleft' ? -px : -totalH / 2;
    // Color-grouped SVG <path> batching: ~20 DOM nodes instead of 1,500+ <rect> nodes at HD density!
    const byColor = new Map();
    const fmt = n => Number.isInteger(n) ? String(n) : n.toFixed(1);

    for (let y = 0; y < h + 2; y++) {
      let x = 0;
      while (x < w + 2) {
        const ch = grid[y][x];
        if (!ch) { x++; continue; }
        let run = 1;
        while (x + run < w + 2 && grid[y][x + run] === ch) run++;
        const fill = ch === '_' ? outline : ch === 'a' || ch === 'A' ? accent : (tint?.[ch] || PALETTE[ch] || accent);
        let segs = byColor.get(fill);
        if (!segs) { segs = []; byColor.set(fill, segs); }
        const rw = run * px;
        segs.push(`M${fmt(ox + x * px)} ${fmt(oy + y * px)}h${fmt(rw)}v${fmt(px)}h-${fmt(rw)}Z`);
        x += run;
      }
    }
    const paths = [];
    for (const [fill, segs] of byColor) {
      paths.push(`<path fill="${fill}" d="${segs.join('')}"/>`);
    }
    return { rects: paths.join(''), cols: w, rows: h, width: totalW, height: totalH, px };
  }

  function rarityFrame(rarity, w, h) {
    const hw = w / 2 + 6, hh = h / 2 + 5;
    if (rarity === 'rare') {
      return `<g shape-rendering="crispEdges" opacity=".9"><rect x="${(hw - 6).toFixed(1)}" y="${(-hh).toFixed(1)}" width="3" height="9" fill="#7be8ff"/><rect x="${(hw - 9).toFixed(1)}" y="${(-hh + 3).toFixed(1)}" width="9" height="3" fill="#7be8ff"/></g>`;
    }
    if (rarity === 'epic') {
      return `<g shape-rendering="crispEdges" opacity=".92"><rect x="${(-hw).toFixed(1)}" y="${(-hh).toFixed(1)}" width="9" height="3" fill="#d094ff"/><rect x="${(-hw).toFixed(1)}" y="${(-hh).toFixed(1)}" width="3" height="9" fill="#d094ff"/><rect x="${(hw - 9).toFixed(1)}" y="${(hh - 3).toFixed(1)}" width="9" height="3" fill="#d094ff"/><rect x="${(hw - 3).toFixed(1)}" y="${(hh - 9).toFixed(1)}" width="3" height="9" fill="#d094ff"/><rect x="${(hw - 6).toFixed(1)}" y="${(-hh).toFixed(1)}" width="3" height="9" fill="#f0d4ff"/><rect x="${(hw - 9).toFixed(1)}" y="${(-hh + 3).toFixed(1)}" width="9" height="3" fill="#f0d4ff"/></g>`;
    }
    if (rarity === 'legendary') {
      return `<g shape-rendering="crispEdges"><rect x="${(-hw - 2).toFixed(1)}" y="${(-hh).toFixed(1)}" width="12" height="3" fill="#ffe169"/><rect x="${(-hw - 2).toFixed(1)}" y="${(-hh).toFixed(1)}" width="3" height="12" fill="#ffe169"/><rect x="${(hw - 10).toFixed(1)}" y="${(hh - 3).toFixed(1)}" width="12" height="3" fill="#ffe169"/><rect x="${(hw - 1).toFixed(1)}" y="${(hh - 12).toFixed(1)}" width="3" height="12" fill="#ffe169"/><rect x="${(hw - 6).toFixed(1)}" y="${(-hh - 2).toFixed(1)}" width="3" height="11" fill="#fff2a6"/><rect x="${(hw - 10).toFixed(1)}" y="${(-hh + 2).toFixed(1)}" width="11" height="3" fill="#fff2a6"/><rect x="${(-hw + 4).toFixed(1)}" y="${(hh - 8).toFixed(1)}" width="3" height="7" fill="#ffe169"/><rect x="${(-hw + 2).toFixed(1)}" y="${(hh - 6).toFixed(1)}" width="7" height="3" fill="#ffe169"/></g>`;
    }
    return '';
  }

  const VARIANT_TINTS = [
    null,
    { T: '#7e8ea3', Q: '#a3b3c9', q: '#556478', t: '#3b4859', f: '#cddae8' },
    { T: '#8c6b48', Q: '#b08b63', q: '#694e32', t: '#4f3a24', f: '#d9bc96' },
    { R: '#e87628', r: '#8c3c14', X: '#521e08', h: '#ffbe70' },
    { j: '#1c2b36', g: '#2d3f4d', G: '#4a7fa3', e: '#96d8ff' }
  ];

  // Standalone card / Codex renderer (Metal Slug Ultra-HD PixelCanvas when available!)
  function renderPart(originalId, ability, p, color, small = false) {
    const key = pickSpriteKey(originalId, ability, p);
    const rarity = p?.rarity || 'common';
    const h = hashStr(originalId);
    const tintIdx = (h >>> 10) % VARIANT_TINTS.length;
    if (globalThis.IronPixelHD?.renderPartSVG) {
      const hdKey = `hdcard|${key}|${rarity}|${small ? 1 : 0}|${tintIdx}|${h & 7}|${color}`;
      if (cache.has(hdKey)) return cache.get(hdKey);
      const out = IronPixelHD.renderPartSVG(key, rarity, color, VARIANT_TINTS[tintIdx], small, h);
      cache.set(hdKey, out);
      return out;
    }
    const cacheKey = `cardhd|${key}|${rarity}|${small ? 1 : 0}|${tintIdx}|${color}`;
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    const rawRows = SPRITES[key] || SPRITES.ctrl_arcade;
    const rows = upscaleMetalSlug2x(rawRows, `spr|${key}`);
    const wCols = Math.max(...rows.map(r => r.length)) + 2;
    const hRows = rows.length + 2;
    const maxW = small ? 108 : 180;
    const maxH = small ? 74 : 102;
    const px = Math.max(1.5, Math.min(4, Math.floor((Math.min(maxW / wCols, maxH / hRows)) * 2) / 2));
    const compiled = compileGrid(rows, { px, accent: color, tint: VARIANT_TINTS[tintIdx], origin: 'center' });
    const frame = rarityFrame(rarity, compiled.width, compiled.height);
    const glow = rarity === 'legendary'
      ? 'filter="drop-shadow(0 0 6px rgba(255,215,105,.55))"'
      : rarity === 'epic'
      ? 'filter="drop-shadow(0 0 4px rgba(200,136,255,.4))"'
      : '';
    const out = `<g class="pixel-sprite" shape-rendering="crispEdges" ${glow}>${frame}${compiled.rects}</g>`;
    cache.set(cacheKey, out);
    return out;
  }

  // Unified-grid HD mounted part renderer (px = 3, EXACT same square pixel size as HD Metal Slug receiver!)
  function renderMountedSprite(rows, { px = 3, accent = '#f2c575', tint = null } = {}) {
    return compileGrid(rows, { px, accent, tint, origin: 'topleft' });
  }

  function mountedInfo(originalId, ability, p, color, px = 3) {
    const key = pickSpriteKey(originalId, ability, p);
    const h = hashStr(originalId);
    const tintIdx = (h >>> 10) % VARIANT_TINTS.length;
    const cacheKey = `mnthd|${key}|${px}|${tintIdx}|${color}`;
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    const rawRows = SPRITES[key] || SPRITES.ctrl_arcade;
    const rows = upscaleMetalSlug2x(rawRows, `spr|${key}`);
    const compiled = renderMountedSprite(rows, { px, accent: color, tint: VARIANT_TINTS[tintIdx] });
    const info = { key, ...compiled };
    cache.set(cacheKey, info);
    return info;
  }

  // Computes exact pixel-chained positions on the Metal Slug HD grid!
  function buildChainedAssembly({ isPistol, slots, PARTS, SLOTS, detectAbility, COLORS, model, candidate, selectedSlot, skin, keystone, keystoneOverlay, prefix, frame }) {
    if (globalThis.IronPixelHD?.buildHDAssembly) {
      const variantTint = id => VARIANT_TINTS[(hashStr(id) >>> 10) % VARIANT_TINTS.length];
      return IronPixelHD.buildHDAssembly({
        isPistol, slots, PARTS, SLOTS, detectAbility, COLORS, model, candidate, selectedSlot, skin, keystone, prefix, pickSpriteKey, variantTint
      });
    }
    const px = 3;
    const selected = candidate?.slot || selectedSlot;
    const baseTint = skinTint(skin);
    const coreRows = isPistol ? PISTOL_CORE_HD : RIFLE_CORE_HD;
    const coreKey = `core|${isPistol ? 'p' : 'r'}|${skin?.id || 'std'}|${px}`;
    let core = cache.get(coreKey);
    if (!core) {
      core = compileGrid(coreRows, { px, tint: baseTint, origin: 'topleft' });
      cache.set(coreKey, core);
    }

    // Bounds tracker in SVG coordinates (1 HD grid col/row = 3 SVG units)
    let minX = -px, minY = -px, maxX = (core.cols + 1) * px, maxY = (core.rows + 1) * px;
    const include = (x, y, cols, rows) => {
      minX = Math.min(minX, x - px);
      minY = Math.min(minY, y - px);
      maxX = Math.max(maxX, x + (cols + 1) * px);
      maxY = Math.max(maxY, y + (rows + 1) * px);
    };

    const placed = {};
    const layers = [];
    const getInfo = slot => {
      const id = slots[slot];
      if (!id || !PARTS[id]) return null;
      const p = PARTS[id];
      if (!p.effect) return null;
      const ability = detectAbility(id, p);
      const color = COLORS[id] || p.color || '#f2c575';
      return { id, p, ...mountedInfo(id, ability, p, color, px) };
    };

    const emit = (slot, info, gx, gy, zOrder = 1) => {
      const x = Math.round(gx) * px;
      const y = Math.round(gy) * px;
      include(x, y, info.cols, info.rows);
      placed[slot] = { x, y, gx: Math.round(gx), gy: Math.round(gy), cols: info.cols, rows: info.rows, cx: x + info.cols * px / 2, cy: y + info.rows * px / 2 };
      const rank = candidate?.slot === slot ? candidate.rank : model.level(info.id, slot);
      const active = slot === selected;
      const label = `${model.layout[slot]?.name || SLOTS[slot]?.name || slot} · ${info.p.name}${info.p.effect ? ` Lv.${rank}` : ''}`;
      const hi = active ? `<rect x="${-px}" y="${-px}" width="${(info.cols + 2) * px}" height="${(info.rows + 2) * px}" fill="none" stroke="#ffe169" stroke-width="2" stroke-dasharray="6 4"/>` : '';
      layers.push({
        z: zOrder,
        svg: `<g class="weapon-mounted-part ${active ? 'part-highlight' : ''} ${candidate?.slot === slot ? 'part-proposed' : ''}" data-art-slot="${slot}" data-art-part="${info.id}" data-art-rank="${rank}" data-art-placement="mounted" transform="translate(${x} ${y})" ${active ? `filter="url(#${prefix}-glow)"` : ''}><title>${label}</title>${info.rects}${hi}</g>`
      });
    };

    if (!isPistol) {
      // === METAL SLUG HD RIFLE DYNAMIC ANCHOR CHAIN (76x24 core, px = 3) ===
      // 1) Stock -> extends LEFT from receiver rear (col 2, center row 7); stockPad chains to stock's LEFT edge!
      const stockInfo = getInfo('stock');
      let stockLeftCol = 0;
      if (stockInfo) {
        const sx = 2 - stockInfo.cols;
        const sy = Math.round(7 - stockInfo.rows / 2);
        emit('stock', stockInfo, sx, sy, 0);
        stockLeftCol = sx;
      } else {
        const defStock = compileGrid(RIFLE_DEFAULT_STOCK_HD, { px, tint: baseTint, origin: 'topleft' });
        const sx = 2 - defStock.cols, sy = 1;
        include(sx * px, sy * px, defStock.cols, defStock.rows);
        layers.push({ z: 0, svg: `<g transform="translate(${sx * px} ${sy * px})">${defStock.rects}</g>` });
        stockLeftCol = sx;
      }
      const padInfo = getInfo('stockPad');
      if (padInfo) {
        emit('stockPad', padInfo, stockLeftCol - padInfo.cols + 2, Math.round(7 - padInfo.rows / 2), 2);
      }

      // 2) Barrel -> extends RIGHT from receiver front (col 74, center row 7); muzzle chains to barrel's RIGHT tip!
      const barrelInfo = getInfo('barrel');
      let barrelTipCol = 74;
      if (barrelInfo) {
        const bx = 74;
        const by = Math.round(7 - barrelInfo.rows / 2);
        emit('barrel', barrelInfo, bx, by, 0);
        barrelTipCol = bx + barrelInfo.cols;
      } else {
        const defBarrel = compileGrid(RIFLE_DEFAULT_BARREL_HD, { px, origin: 'topleft' });
        const bx = 74, by = 3;
        include(bx * px, by * px, defBarrel.cols, defBarrel.rows);
        layers.push({ z: 0, svg: `<g transform="translate(${bx * px} ${by * px})">${defBarrel.rects}</g>` });
        barrelTipCol = bx + defBarrel.cols;
      }
      const muzzleInfo = getInfo('muzzle');
      if (muzzleInfo) {
        emit('muzzle', muzzleInfo, barrelTipCol - 2, Math.round(7 - muzzleInfo.rows / 2), 3);
      }

      // 3) Magazine -> tucks cleanly into flared magwell (center col 41, row 15); magazineBase -> baseLatch!
      const magInfo = getInfo('magazine');
      let magBottomRow = 28, magCenterCol = 41;
      if (magInfo) {
        const mx = Math.round(41 - magInfo.cols / 2);
        const my = 15;
        emit('magazine', magInfo, mx, my, 0);
        magBottomRow = my + magInfo.rows;
        magCenterCol = mx + Math.round(magInfo.cols / 2);
      } else {
        const defMag = compileGrid(RIFLE_DEFAULT_MAG_HD, { px, tint: baseTint, origin: 'topleft' });
        const mx = 34, my = 15;
        include(mx * px, my * px, defMag.cols, defMag.rows);
        layers.push({ z: 0, svg: `<g transform="translate(${mx * px} ${my * px})">${defMag.rects}</g>` });
        magBottomRow = my + defMag.rows;
        magCenterCol = mx + Math.round(defMag.cols / 2);
      }
      const baseInfo = getInfo('magazineBase');
      if (baseInfo) {
        const bx = Math.round(magCenterCol - baseInfo.cols / 2);
        const by = magBottomRow - 2;
        emit('magazineBase', baseInfo, bx, by, 2);
        const latchInfo = getInfo('baseLatch');
        if (latchInfo) emit('baseLatch', latchInfo, bx + baseInfo.cols - 2, by, 3);
      }

      // 4) Scope -> sits flush on machined picatinny top rail (row 2); scopeLens chains to front optic!
      const scopeInfo = getInfo('scope');
      if (scopeInfo) {
        const scx = Math.round(28 - scopeInfo.cols / 2);
        const scy = 2 - scopeInfo.rows;
        emit('scope', scopeInfo, scx, scy, 2);
        const lensInfo = getInfo('scopeLens');
        if (lensInfo) emit('scopeLens', lensInfo, scx + scopeInfo.cols - 2, scy + Math.round((scopeInfo.rows - lensInfo.rows) / 2), 3);
      }

      // 5) Grenade Sights on forward top rail (avoid overlapping scope!)
      const scopeRight = placed.scope ? placed.scope.gx + placed.scope.cols + 2 : 42;
      const gSight1 = getInfo('grenadeSight');
      if (gSight1) {
        const gx = Math.max(scopeRight, Math.round(50 - gSight1.cols / 2));
        emit('grenadeSight', gSight1, gx, 2 - gSight1.rows, 2);
      }
      const gSight2 = getInfo('grenadeSightForward');
      if (gSight2) {
        const prevRight = placed.grenadeSight ? placed.grenadeSight.gx + placed.grenadeSight.cols + 2 : Math.max(scopeRight, 60);
        emit('grenadeSightForward', gSight2, prevRight, 2 - gSight2.rows, 2);
      }

      // 6) Underbarrel (Launcher or Foregrip) -> clamps flush under forward handguard rail (row 12), clearing wide mags!
      const ubInfo = getInfo('underbarrel');
      if (ubInfo) {
        const magRightCol = placed.magazine ? placed.magazine.gx + placed.magazine.cols : 49;
        const ux = Math.max(ubInfo.p.kind === 'launcher' ? 50 : 54, magRightCol + 1);
        const uy = 12;
        emit('underbarrel', ubInfo, ux, uy, 2);
        if (ubInfo.p.kind === 'launcher') {
          let tubeEndCol = ux + ubInfo.cols;
          const gBarrel = getInfo('grenadeBarrel');
          if (gBarrel) {
            emit('grenadeBarrel', gBarrel, tubeEndCol - 2, uy + 4, 2);
            tubeEndCol = tubeEndCol - 2 + gBarrel.cols;
          }
          const gCollar = getInfo('grenadeCollar');
          if (gCollar) emit('grenadeCollar', gCollar, tubeEndCol - 2, uy + 2, 3);
          const gChamber = getInfo('grenadeChamber');
          if (gChamber) emit('grenadeChamber', gChamber, ux + 6, uy + 4, 3);
        }
      }

      // 7) Compact Receiver Modules: Trigger, Controls, Cores
      const trigInfo = getInfo('trigger');
      if (trigInfo) emit('trigger', trigInfo, 20, 12, 2);
      const trigCInfo = getInfo('triggerContact');
      if (trigCInfo) emit('triggerContact', trigCInfo, 22, 14, 3);

      const ctrl1 = getInfo('control');
      if (ctrl1) emit('control', ctrl1, 8, 4, 3);
      const core1 = getInfo('coreRear');
      if (core1) emit('coreRear', core1, 28, 4, 3);
      const ctrl2 = getInfo('controlForward');
      if (ctrl2) emit('controlForward', ctrl2, 46, 4, 3);
      const core2 = getInfo('coreForward');
      if (core2) emit('coreForward', core2, 60, 4, 3);
    } else {
      // === METAL SLUG HD PISTOL DYNAMIC ANCHOR CHAIN (48x24 core, px = 3) ===
      const stockInfo = getInfo('stock');
      if (stockInfo) emit('stock', stockInfo, 4 - stockInfo.cols, Math.round(8 - stockInfo.rows / 2), 0);

      const barrelInfo = getInfo('barrel');
      let pTip = 46;
      if (barrelInfo) {
        emit('barrel', barrelInfo, 44, Math.round(5 - barrelInfo.rows / 2), 0);
        pTip = 44 + barrelInfo.cols;
      }
      const muzzleInfo = getInfo('muzzle');
      if (muzzleInfo) emit('muzzle', muzzleInfo, pTip - 2, Math.round(5 - muzzleInfo.rows / 2), 3);

      const scopeInfo = getInfo('scope');
      if (scopeInfo) emit('scope', scopeInfo, Math.round(22 - scopeInfo.cols / 2), 2 - scopeInfo.rows, 2);

      const magInfo = getInfo('magazine');
      let magBot = 24;
      if (magInfo) {
        const mx = Math.round(10 - magInfo.cols / 2);
        emit('magazine', magInfo, mx, 20, 0);
        magBot = 20 + magInfo.rows;
      }
      const baseInfo = getInfo('magazineBase');
      if (baseInfo) emit('magazineBase', baseInfo, Math.round(10 - baseInfo.cols / 2), magBot - 2, 2);

      const gripInfo = getInfo('gripPanel');
      if (gripInfo) emit('gripPanel', gripInfo, 5, 10, 2);
      const trigInfo = getInfo('trigger');
      if (trigInfo) emit('trigger', trigInfo, 20, 10, 2);
      const slideInfo = getInfo('slide');
      if (slideInfo) emit('slide', slideInfo, 4, 0, 2);
      const frameInfo = getInfo('frame');
      if (frameInfo) emit('frame', frameInfo, 20, 8, 2);
      const core1 = getInfo('coreRear');
      if (core1) emit('coreRear', core1, 8, 2, 3);
      const core2 = getInfo('coreForward');
      if (core2) emit('coreForward', core2, 28, 6, 3);
    }

    // Receiver Core sits cleanly at zOrder = 1 (above stock/barrel/mag, below scope/grip/controls!)
    layers.push({ z: 1, svg: `<g class="pixel-base-weapon">${core.rects}</g>` });
    layers.sort((a, b) => a.z - b.z);

    // Auto-fit crisp viewBox with comfortable padding so NOTHING clips and the HD Metal Slug gun fills #rewardWeaponArt!
    const padX = 20, padY = 14;
    const vx = Math.floor(minX - padX);
    const vy = Math.floor(minY - padY);
    const vw = Math.max(isPistol ? 220 : 380, Math.ceil(maxX - minX + padX * 2));
    const vh = Math.max(isPistol ? 120 : 136, Math.ceil(maxY - minY + padY * 2));
    const codeY = vy + vh - 6;
    const codeX = vx + 8;

    const ksSvg = keystoneOverlay ? `<g transform="translate(${(core.cols * px / 2).toFixed(1)} ${(core.rows * px / 2).toFixed(1)}) scale(.48)">${keystoneOverlay}</g>` : '';

    return {
      svg: `<svg class="assembled-weapon" data-view="side" data-design="metalslug-hd" data-weapon="${isPistol ? 'pistol' : 'rifle'}" data-weapon-skin="${skin?.id || (isPistol ? 'p08' : 'm01')}" shape-rendering="crispEdges" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${skin ? skin.code + ' ' + skin.name : (isPistol ? 'P-08 권총' : 'M-01 소총')} 측면도${candidate ? ' · 장착 미리보기' : ''}"><defs><filter id="${prefix}-glow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#ffe169" flood-opacity=".75"/></filter></defs>${layers.map(l => l.svg).join('')}${ksSvg}<text x="${codeX}" y="${codeY}" fill="#c8d4dc" font-family="monospace" font-size="9" letter-spacing="1.2" opacity=".72">${skin?.code || (isPistol ? 'P-08' : 'M-01')}</text></svg>`,
      viewBox: { x: vx, y: vy, width: vw, height: vh },
      placed
    };
  }

  // Classifies all 4 ammo slots so HUD cartridges, Level-Up ammo preview, and live fired bullets match 100%!
  function classifyAmmo(slots = {}) {
    const PARTS = globalThis.IronArmory?.PARTS || {};
    const txtOf = id => {
      if (!id || !PARTS[id]?.effect) return '';
      const p = PARTS[id];
      const syns = (globalThis.IronSynergy?.of?.(id) || []).join(' ');
      return `${id} ${p.name || ''} ${p.element || ''} ${p.forge?.action || ''} ${syns}`.toLowerCase();
    };
    const hTxt = txtOf(slots.ammoHead);
    const cTxt = txtOf(slots.ammoCase);
    const pTxt = txtOf(slots.ammoPowder);
    const rTxt = txtOf(slots.ammoPrimer);

    let head = 'standard';
    if (hTxt) {
      if (hTxt.includes('colossus') || hTxt.includes('초거대') || hTxt.includes('유성핵') || hTxt.includes('planetoid')) head = 'bat';
      else if (hTxt.includes('blackhole') || hTxt.includes('특이점') || hTxt.includes('vortex')) head = 'void';
      else if (hTxt.includes('explosive') || hTxt.includes('explosion') || hTxt.includes('폭발') || hTxt.includes('he')) head = 'tnt';
      else if (hTxt.includes('cryo') || hTxt.includes('frost') || hTxt.includes('냉각') || hTxt.includes('서리') || hTxt.includes('얼음')) head = 'ice';
      else if (hTxt.includes('burn') || hTxt.includes('residue') || hTxt.includes('ember') || hTxt.includes('소이') || hTxt.includes('화상') || hTxt.includes('불씨') || hTxt.includes('잿불')) head = 'fire';
      else if (hTxt.includes('stun') || hTxt.includes('chain') || hTxt.includes('shock') || hTxt.includes('감전') || hTxt.includes('전격')) head = 'shock';
      else if (hTxt.includes('pierce') || hTxt.includes('관통') || hTxt.includes('철갑')) head = 'drill';
      else if (hTxt.includes('expanding') || hTxt.includes('knockback') || hTxt.includes('shatter') || hTxt.includes('팽창') || hTxt.includes('충격') || hTxt.includes('쇄빙')) head = 'anvil';
      else head = 'custom';
    }

    let casing = 'standard';
    if (cTxt) {
      if (cTxt.includes('서리') || cTxt.includes('냉각') || cTxt.includes('chill') || cTxt.includes('ice') || cTxt.includes('소라')) casing = 'ice';
      else if (cTxt.includes('timersplit') || cTxt.includes('시한')) casing = 'clock';
      else if (cTxt.includes('bounce') || cTxt.includes('도탄')) casing = 'spring';
      else if (cTxt.includes('split') || cTxt.includes('분열') || cTxt.includes('격자') || cTxt.includes('shatter')) casing = 'saw';
      else if (cTxt.includes('explosion') || cTxt.includes('성운') || cTxt.includes('폭발') || cTxt.includes('burn') || cTxt.includes('잔불') || cTxt.includes('축열')) casing = 'tnt';
      else if (cTxt.includes('shock') || cTxt.includes('감전')) casing = 'shock';
      else casing = 'saw';
    }

    let powder = 'standard';
    if (pTxt) {
      if (pTxt.includes('burn') || pTxt.includes('화재') || pTxt.includes('개화') || pTxt.includes('화상') || pTxt.includes('ramp')) powder = 'chili';
      else if (pTxt.includes('shock') || pTxt.includes('중계') || pTxt.includes('power') || pTxt.includes('공명') || pTxt.includes('과부하')) powder = 'battery';
      else if (pTxt.includes('titan') || pTxt.includes('타이탄') || pTxt.includes('chill') || pTxt.includes('냉')) powder = 'nitro';
      else if (pTxt.includes('range') || pTxt.includes('가속') || pTxt.includes('explosion') || pTxt.includes('폭발')) powder = 'rocket';
      else powder = 'keg';
    }

    let primer = 'standard';
    if (rTxt) {
      if (rTxt.includes('chain') || rTxt.includes('shock') || rTxt.includes('전격') || rTxt.includes('케인') || rTxt.includes('탈출')) primer = 'spark';
      else if (rTxt.includes('proximity') || rTxt.includes('근접') || rTxt.includes('백야')) primer = 'radar';
      else if (rTxt.includes('deathnova') || rTxt.includes('explosion') || rTxt.includes('기폭') || rTxt.includes('초신성')) primer = 'button';
      else primer = 'cap';
    }

    return { head, casing, powder, primer };
  }

  // Builds a crisp 27x9 Huntdown 16-bit pixel-art cartridge composed live from all 4 ammo slots!
  function buildCartridgeGrid(slots = {}, weapon = 'rifle') {
    const isPistol = weapon === 'pistol';
    const { head, casing, powder, primer } = classifyAmmo(slots);
    const W = isPistol ? 22 : 27;
    const H = 9;
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const set = (x, y, ch) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = ch; };

    const bodyEnd = isPistol ? 13 : 16;
    const neckEnd = isPistol ? 13 : 18;

    // 1) Base Brass Casing Body (rows 2..6, cols 1..bodyEnd)
    for (let x = 2; x <= bodyEnd; x++) {
      set(x, 2, 'Y');
      set(x, 3, 'z');
      set(x, 4, 'Y');
      set(x, 5, 'Y');
      set(x, 6, 'y');
    }
    // Bottleneck shoulder for 20mm rifle rounds
    if (!isPistol) {
      for (let x = bodyEnd + 1; x <= neckEnd; x++) {
        set(x, 3, 'z');
        set(x, 4, 'Y');
        set(x, 5, 'y');
      }
    }

    // 2) Primer / Rear Rim (cols 0..2)
    for (let y = 1; y <= 7; y++) set(1, y, y === 1 || y === 7 ? 's' : (y === 2 || y === 3 ? 'l' : 'm'));
    if (primer === 'spark') {
      set(0, 3, 'P'); set(0, 5, 'P'); set(1, 4, 'V'); set(2, 3, 'P'); set(2, 5, 'P');
    } else if (primer === 'button') {
      set(0, 3, 'R'); set(0, 4, 'h'); set(0, 5, 'R'); set(1, 3, 'R'); set(1, 4, 'R'); set(1, 5, 'R');
    } else if (primer === 'radar') {
      set(0, 4, 'C'); set(1, 3, 'c'); set(1, 4, 'C'); set(1, 5, 'c');
    } else if (primer === 'cap') {
      set(1, 4, 'Y'); set(0, 4, 'z');
    }

    // 3) Powder / Propellant Mid-Stripe (cols 4..9)
    const pStart = 4, pEnd = isPistol ? 8 : 10;
    if (powder === 'chili') {
      for (let x = pStart; x <= pEnd; x++) { set(x, 3, 'R'); set(x, 4, 'O'); set(x, 5, 'R'); }
      set(pStart + 2, 4, 'Y');
    } else if (powder === 'battery') {
      for (let x = pStart; x <= pEnd; x++) { set(x, 3, 'd'); set(x, 4, x % 2 ? 'P' : 'Y'); set(x, 5, 'd'); }
    } else if (powder === 'nitro') {
      for (let x = pStart; x <= pEnd; x++) { set(x, 2, 'B'); set(x, 3, 'C'); set(x, 4, 'B'); set(x, 5, 'B'); set(x, 6, 'b'); }
    } else if (powder === 'rocket') {
      for (let x = pStart; x <= pEnd; x++) {
        const ch = (x - pStart) % 2 === 0 ? 'R' : 'w';
        set(x, 2, ch); set(x, 3, ch); set(x, 4, ch); set(x, 5, ch); set(x, 6, ch === 'R' ? 'r' : 'l');
      }
    } else if (powder === 'keg') {
      for (let x = pStart; x <= pEnd; x++) { set(x, 2, 'R'); set(x, 6, 'r'); }
    }

    // 4) Casing Modifier (cols 10..bodyEnd)
    const cStart = isPistol ? 9 : 11;
    if (casing === 'ice') {
      for (let x = cStart; x <= bodyEnd; x++) { set(x, 2, 'C'); set(x, 3, 'c'); set(x, 6, 'B'); }
      set(cStart + 1, 1, 'C'); set(cStart + 3, 0, 'w'); set(cStart + 4, 1, 'C');
      set(cStart + 2, 7, 'c'); set(cStart + 4, 8, 'C');
    } else if (casing === 'saw') {
      set(cStart + 1, 0, 'w'); set(cStart + 1, 1, 'l'); set(cStart + 3, 0, 'w'); set(cStart + 3, 1, 'l');
      set(cStart + 1, 8, 'w'); set(cStart + 1, 7, 'l'); set(cStart + 3, 8, 'w'); set(cStart + 3, 7, 'l');
      for (let x = cStart; x <= bodyEnd; x++) { set(x, 2, 'l'); set(x, 6, 'm'); }
    } else if (casing === 'spring') {
      for (let x = cStart; x <= bodyEnd; x += 2) {
        set(x, 1, 'c'); set(x, 2, 'C'); set(x, 3, 'c'); set(x, 4, 'C'); set(x, 5, 'c'); set(x, 6, 'C'); set(x, 7, 'c');
      }
    } else if (casing === 'clock') {
      for (let x = cStart; x <= cStart + 3; x++) { set(x, 0, 's'); set(x, 1, 'd'); set(x, 2, 's'); }
      set(cStart + 1, 1, 'R'); set(cStart + 2, 1, 'R');
    } else if (casing === 'tnt') {
      for (let x = cStart; x <= bodyEnd; x++) { set(x, 2, 'R'); set(x, 3, 'h'); set(x, 4, 'R'); set(x, 5, 'R'); set(x, 6, 'r'); }
      set(cStart + 2, 1, 'f'); set(cStart + 3, 0, 'z');
    } else if (casing === 'shock') {
      for (let x = cStart; x <= bodyEnd; x += 2) { set(x, 1, 'P'); set(x, 2, 'O'); set(x, 6, 'O'); set(x, 7, 'P'); }
    }

    // 5) Warhead Tip (cols neckEnd+1 .. W-1)
    const tip = neckEnd + 1;
    if (head === 'bat') {
      // Oversized spiked bat-slug nose!
      for (let x = tip; x < W - 1; x++) {
        set(x, 1, 'U'); set(x, 2, 'U'); set(x, 3, 'U'); set(x, 4, 'U'); set(x, 5, 'u'); set(x, 6, 'u'); set(x, 7, 'u');
      }
      set(W - 1, 2, 'U'); set(W - 1, 3, 'U'); set(W - 1, 4, 'U'); set(W - 1, 5, 'u'); set(W - 1, 6, 'u');
      set(tip + 1, 0, 'w'); set(tip + 4, 0, 'w'); set(tip + 2, 8, 'w'); set(tip + 5, 8, 'w');
    } else if (head === 'drill') {
      for (let x = tip; x < W; x++) {
        const half = Math.max(0, Math.floor((W - 1 - x) / 2.2));
        for (let dy = -half; dy <= half; dy++) set(x, 4 + dy, (x + dy) % 2 === 0 ? 'w' : 'm');
      }
      set(W - 1, 4, 'w');
    } else if (head === 'tnt') {
      for (let x = tip; x < W - 2; x++) { set(x, 2, 'R'); set(x, 3, 'h'); set(x, 4, 'R'); set(x, 5, 'R'); set(x, 6, 'r'); }
      set(W - 2, 3, 'O'); set(W - 2, 4, 'Y'); set(W - 2, 5, 'O');
      set(W - 1, 4, 'z'); set(W - 1, 2, 'Y'); set(W - 1, 6, 'Y');
    } else if (head === 'ice') {
      set(tip, 2, 'B'); set(tip, 3, 'C'); set(tip, 4, 'w'); set(tip, 5, 'c'); set(tip, 6, 'B');
      set(tip + 1, 1, 'C'); set(tip + 1, 2, 'c'); set(tip + 1, 3, 'w'); set(tip + 1, 4, 'C'); set(tip + 1, 5, 'c'); set(tip + 1, 6, 'c'); set(tip + 1, 7, 'C');
      for (let x = tip + 2; x < W; x++) {
        set(x, 4, x === W - 1 ? 'w' : 'C');
        if (x < W - 1) { set(x, 3, 'w'); set(x, 5, 'c'); }
      }
    } else if (head === 'fire') {
      for (let x = tip; x < W - 2; x++) { set(x, 2, 'O'); set(x, 3, 'Y'); set(x, 4, 'z'); set(x, 5, 'O'); set(x, 6, 'R'); }
      set(W - 2, 3, 'O'); set(W - 2, 4, 'Y'); set(W - 2, 5, 'O'); set(W - 1, 4, 'O'); set(W - 3, 1, 'O'); set(W - 3, 7, 'O');
    } else if (head === 'shock') {
      for (let x = tip; x < W - 2; x++) { set(x, 2, 'V'); set(x, 3, 'P'); set(x, 4, 'w'); set(x, 5, 'P'); set(x, 6, 'v'); }
      set(W - 2, 2, 'P'); set(W - 2, 4, 'w'); set(W - 2, 6, 'P'); set(W - 1, 3, 'P'); set(W - 1, 5, 'P');
    } else if (head === 'void') {
      for (let x = tip; x < W - 1; x++) { set(x, 2, 'V'); set(x, 3, 'k'); set(x, 4, 'v'); set(x, 5, 'k'); set(x, 6, 'V'); }
      set(tip + 2, 1, 'P'); set(tip + 2, 7, 'P'); set(W - 1, 3, 'V'); set(W - 1, 4, 'P'); set(W - 1, 5, 'V');
    } else if (head === 'anvil') {
      for (let x = tip; x < W; x++) { set(x, 1, 'l'); set(x, 2, 'w'); set(x, 3, 'l'); set(x, 4, 'm'); set(x, 5, 'm'); set(x, 6, 's'); set(x, 7, 'd'); }
    } else {
      // Standard crisp copper/steel Huntdown bullet tip
      const hi = head === 'custom' ? 'C' : 'O', mid = head === 'custom' ? 'c' : 'o', lo = head === 'custom' ? 'B' : 'r';
      for (let x = tip; x < W - 2; x++) {
        set(x, 3, hi); set(x, 4, mid); set(x, 5, lo);
        if (isPistol && x < W - 3) { set(x, 2, hi); set(x, 6, lo); }
      }
      set(W - 2, 3, hi); set(W - 2, 4, hi); set(W - 2, 5, mid);
      set(W - 1, 4, hi);
    }

    return g.map(row => row.join(''));
  }

  function renderCartridge(slots = {}, { weapon = 'rifle', spent = false, mode = 'hud', px = 3 } = {}) {
    const ammo = classifyAmmo(slots);
    if (globalThis.IronPixelHD?.renderCartridgeSVG) {
      return IronPixelHD.renderCartridgeSVG(ammo, { weapon, spent, mode });
    }
    const hdPx = mode === 'profile' ? Math.max(2, Math.round(px / 2)) : 2;
    const cacheKey = `carthd|${weapon}|${mode}|${hdPx}|${ammo.head}|${ammo.casing}|${ammo.powder}|${ammo.primer}`;
    let inner = cache.get(cacheKey);
    if (!inner) {
      const raw = buildCartridgeGrid(slots, weapon);
      const rows = upscaleMetalSlug2x(raw, `cart2x|${weapon}|${ammo.head}|${ammo.casing}|${ammo.powder}|${ammo.primer}`);
      const compiled = compileGrid(rows, { px: hdPx, origin: 'center' });
      inner = { rects: compiled.rects, w: compiled.width, h: compiled.height };
      cache.set(cacheKey, inner);
    }
    const vx = (-inner.w / 2).toFixed(1), vy = (-inner.h / 2).toFixed(1);
    if (mode === 'profile') {
      return `<svg viewBox="${vx} ${vy} ${inner.w} ${inner.h}" shape-rendering="crispEdges" role="img" aria-label="현재 탄약 완성 모습">${inner.rects}</svg>`;
    }
    return `<svg class="ammo-round${spent ? ' is-spent' : ''}" viewBox="${vx} ${vy} ${inner.w} ${inner.h}" shape-rendering="crispEdges" aria-hidden="true">${inner.rects}</svg>`;
  }

  function renderGrenadeRound(slots = {}, { px = 4 } = {}) {
    const id = slots.grenadeAmmo || '';
    const PARTS = globalThis.IronArmory?.PARTS || {};
    const p = PARTS[id];
    const key = p?.effect ? pickSpriteKey(id, '', p) : 'gl_shell_frag';
    if (globalThis.IronPixelHD?.renderGrenadeSVG) {
      return IronPixelHD.renderGrenadeSVG(key);
    }
    const rawRows = SPRITES[key] || SPRITES.gl_shell_frag;
    const hdPx = Math.max(2, Math.round(px / 2));
    const cacheKey = `glrndhd|${key}|${hdPx}`;
    let inner = cache.get(cacheKey);
    if (!inner) {
      const rows = upscaleMetalSlug2x(rawRows, `spr|${key}`);
      const compiled = compileGrid(rows, { px: hdPx, origin: 'center' });
      inner = { rects: compiled.rects, w: compiled.width, h: compiled.height };
      cache.set(cacheKey, inner);
    }
    return `<svg viewBox="${(-inner.w / 2).toFixed(1)} ${(-inner.h / 2).toFixed(1)} ${inner.w} ${inner.h}" shape-rendering="crispEdges" role="img" aria-label="현재 유탄 완성 모습">${inner.rects}</svg>`;
  }

  globalThis.IronPixelArt = { SPRITES, SLOT_POOLS, renderPart, pickSpriteKey, buildChainedAssembly, classifyAmmo, renderCartridge, renderGrenadeRound };
})();
