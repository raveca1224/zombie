/* Orthographic side-profile illustration. Attachments come from the live assembly. */
(() => {
  'use strict';
  const {PARTS,SLOTS,AMMO_SLOTS}=IronArmory;
  const COLORS={burst:'#ddbd7f',multi:'#c8b58d',split:'#c4cf91',pierce:'#a8bec0',bounce:'#aebba9',explosive:'#d49b70',cryo:'#8fc9d8',chain:'#b3a3ca',range:'#9cb8cd',power:'#d0b67d',rapid:'#b3c392',critical:'#c8bd8c',knockback:'#a8b8a2',proximity:'#c4ae87',burn:'#d3936a',frostburst:'#a3e7fa',stun:'#9cb8d4',volley:'#b6a5c4',shatter:'#a6d0d1'};
  Object.assign(COLORS,{mag_extension:'#c6ad82',mag_casket:'#b5b68d',mag_drum:'#d2a37b',mag_speed:'#90c5d0',mag_light:'#b6ccd7',mag_stub:'#cad498',mag_surge:'#b9a489',mag_split:'#accc8d',trigger_active:'#f3ce79',trigger_assist:'#a3c6dd',trigger_empty:'#e1ab83',trigger_tactical:'#b1bfdc',trigger_servo:'#8dc8c9',trigger_early:'#d7c38a'});
  for(const [id,part] of Object.entries(IronArmory.MAGAZINE_PARTS))if(part.color)COLORS[id]=part.color;
  Object.assign(COLORS,IronLauncher.COLORS,globalThis.IronCombat?.COLORS||{},globalThis.IronSynthesis?.COLORS||{},globalThis.IronForegrips?.COLORS||{},globalThis.IronExtensions?.COLORS||{},globalThis.IronVariants?.COLORS||{},globalThis.IronStatusLoadouts?.COLORS||{},globalThis.IronContactRewards?.COLORS||{});
  const FRAME={wide:{x:95,y:72,width:835,height:320},bench:{x:0,y:0,width:1000,height:600},shop:{x:128,y:159,width:770,height:172}};
  const PISTOL_FRAME={wide:{x:70,y:16,width:560,height:316},bench:{x:45,y:14,width:600,height:326},shop:{x:255,y:101,width:275,height:154}};
  const PISTOL_MOUNTS={
    slide:{x:395,y:126,sx:2.05,sy:1.45},barrel:{x:495,y:126,sx:1.45,sy:1.45},muzzle:{x:548,y:124,sx:1.35,sy:1.35},
    scope:{x:382,y:72,s:1.25},
    frame:{x:392,y:166,sx:1.55,sy:1.25},stock:{x:196,y:158,sx:1.55,sy:1.45},
    gripPanel:{x:308,y:210,s:1.25},trigger:{x:380,y:184,s:.88},
    magazine:{x:302,y:246,sx:1.25,sy:1.35},magazineBase:{x:295,y:296,sx:1.1,sy:1.05},
    coreRear:{x:316,y:132,s:.85},coreForward:{x:448,y:160,s:.88}
  };
  const magazineOffset=p=>p?.effect?[9,-4,15,1,4,18][p.variant]??0:0;
  function pistolMount(slot,slots){
    const m=PISTOL_MOUNTS[slot];
    if(slot!=='magazineBase')return m;
    const offset=magazineOffset(PARTS[slots.magazine]);
    return {...m,x:m.x-offset*.23,y:m.y+offset};
  }
  // Oversized, hilarious Franken-gun mount coordinates so stacked attachments bury the base rifle!
  const MOUNTS={barrel:{x:732,y:214,sx:2.45,sy:2.25},muzzle:{x:872,y:212,sx:1.95,sy:1.95},control:{x:378,y:212,s:1.3},magazine:{x:446,y:314,sx:1.9,sy:2.0},trigger:{x:396,y:266,s:1.1},underbarrel:{x:650,y:310,sx:2.1,sy:2.0},grenadeAmmo:{x:591,y:282,s:.68},grenadeBarrel:{x:786,y:308,sx:1.75,sy:1.7},grenadeSight:{x:592,y:136,s:1.55}};
  MOUNTS.stock={x:196,y:232,sx:2.3,sy:2.15};MOUNTS.scope={x:462,y:136,s:1.95};MOUNTS.controlForward={x:572,y:212,s:1.3};MOUNTS.grenadeSightForward={x:714,y:136,s:1.5};
  MOUNTS.magazineBase={x:446,y:372,sx:1.48,sy:1.38};
  MOUNTS.coreRear={x:496,y:226,s:1.22};
  MOUNTS.coreForward={x:656,y:214,s:1.3};
  const MAGAZINE_BOTTOM={
    mag_extension:[45,.54],mag_casket:[43,.74],mag_drum:[45,.64],mag_speed:[38,.62],
    mag_light:[30,.55],mag_stub:[13,.46],mag_surge:[42,.94],mag_split:[45,.57],
    mag_twin:[43,.72],mag_ram:[44,.65],mag_dense:[27,.50],mag_return:[45,.6],mag_phase:[46,.7]
  };
  Object.assign(MOUNTS,{
    scopeLens:{x:524,y:134,s:.92},stockPad:{x:108,y:232,sx:1.15,sy:1.3},
    triggerContact:{x:392,y:272,s:.82},baseLatch:{x:476,y:372,s:.85},
    grenadeFuse:{x:615,y:286,s:.72},grenadeChamber:{x:660,y:292,s:1.05},
    grenadeCollar:{x:835,y:302,s:1.08},grenadeLiner:{x:605,y:286,s:.72}
  });
  const INTERNAL=new Set(['grenadeAmmo','grenadeFuse','grenadeLiner']);
  function mountFor(slot,id,slots={}){
    const m={...MOUNTS[slot]};
    const p=PARTS[id];
    // Baseline stock parts stay neat so unmodded gun looks clean; upgraded parts explode in size!
    if(p&&!p.effect){
      if(slot==='barrel')return {x:690,y:219,sx:1.55,sy:.78};
      if(slot==='magazine')return {x:432,y:287,sx:.78,sy:1};
    }
    if(slot==='magazineBase'){
      const magP=PARTS[slots.magazine];
      const baseOff=magP?.effect?58:(MAGAZINE_BOTTOM[magP?.artOf||slots.magazine]?.[0]||47);
      return {x:m.x,y:MOUNTS.magazine.y+baseOff,sx:m.sx,sy:m.sy};
    }
    if(slot==='baseLatch'){
      const floor=mountFor('magazineBase',slots.magazineBase,slots);
      return {...m,x:floor.x+42,y:floor.y+6};
    }
    if(slot==='underbarrel'&&p?.kind==='grip')return {x:656,y:294,sx:1.48,sy:1.55};
    return m;
  }
  function defs(p){return `<defs><linearGradient id="${p}-metal" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8b989f"/><stop offset=".18" stop-color="#5d6a70"/><stop offset=".52" stop-color="#354046"/><stop offset=".84" stop-color="#222b31"/><stop offset="1" stop-color="#4e5a60"/></linearGradient><linearGradient id="${p}-dark" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#424e56"/><stop offset=".55" stop-color="#1e272e"/><stop offset="1" stop-color="#10161c"/></linearGradient><linearGradient id="${p}-tan" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b4a78b"/><stop offset=".48" stop-color="#877c64"/><stop offset="1" stop-color="#585243"/></linearGradient><linearGradient id="${p}-brass" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e0cb93"/><stop offset=".45" stop-color="#ad975f"/><stop offset="1" stop-color="#6c5d39"/></linearGradient><linearGradient id="${p}-lens" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#59b4cc"/><stop offset=".45" stop-color="#1a4a5e"/><stop offset="1" stop-color="#0b1d26"/></linearGradient><filter id="${p}-glow" x="-50%" y="-70%" width="200%" height="240%"><feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#e3c485" flood-opacity=".65"/></filter></defs>`;}
  const rail=(x,y,w,h=4)=>Array.from({length:Math.max(2,Math.floor(w/7))},(_,i)=>`<rect x="${x+i*7}" y="${y}" width="4" height="${h}" rx=".6" fill="#232d34" stroke="#6f7d85" stroke-width=".5"/>`).join('');
  const bolts=(a,r=2)=>a.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#84908c" stroke="#1a2429" stroke-width=".8"/><path d="M${x-r*.5} ${y}h${r}" stroke="#172127" stroke-width=".8"/>`).join('');
  const vents=(n,x,y,gap=10)=>Array.from({length:n},(_,i)=>`<rect x="${x+i*gap}" y="${y}" width="6" height="11" rx="2" fill="#111c22" stroke="#79857d" stroke-width=".6"/>`).join('');
  function tubeDrawing(id,metal,dark,tan,color){
    const bodies={
      barrel_service:`<path d="M-91-8H-52V-6H89V6H-52V8H-91Z" fill="${metal}"/><path d="M-59-11H39V11H-59Z" fill="${dark}"/><path d="M-51-4H85" stroke="#97a199" stroke-width="2"/>`,
      barrel_heavy:`<path d="M-83-15H56L72-11H90V11H72L56 15H-83Z" fill="${metal}"/><path d="M-46-18H46V18H-46Z" fill="${dark}"/>${vents(6,-38,-6,13)}<path d="M43-15H63V15H43Z" fill="${tan}"/>`,
      barrel_short:`<path d="M-91-7H-63L-52-15H37L43-8H91V8H43L37 15H-52L-63 7H-91Z" fill="${dark}"/><path d="M-45-9H33V9H-45Z" fill="${metal}"/><path d="M50-14H67V14H50Z" fill="${tan}"/>`,
      barrel_long:`<path d="M-90-11H-27L-8-7H92V7H-8L-27 11H-90Z" fill="${metal}"/><path d="M-58-8H-17V8H-58Z" fill="${tan}"/><path d="M15-9V9M58-9V9" stroke="${color}" stroke-width="4"/><path d="M-5-3H88" stroke="#b3c3cc"/>`,
      barrel_match:`<path d="M-86-11H-27L-12-15H52L82-8H91V8H82L52 15H-12L-27 11H-86Z" fill="${metal}"/><path d="M-8-12H51L68-6H-8Z" fill="${tan}"/><path d="M-9 3H74" stroke="${color}" stroke-width="3"/>`,
      barrel_vented:`<path d="M-87-7H91V7H-87Z" fill="${metal}"/><path d="M-48-20H53L66-10V11L53 20H-48Z" fill="${dark}"/>${vents(8,-42,-6,12)}<path d="M-47-16H53M-47 16H53" stroke="${color}" stroke-width="2"/>`,
      barrel_fluted:`<path d="M-88-10H-25L-14-13H68L77-8H92V8H77L68 13H-14L-25 10H-88Z" fill="${tan}"/><path d="M-14-8H68M-14 0H68M-14 8H68" stroke="#263941" stroke-width="3"/><path d="M-14-10H68" stroke="${color}"/>`,
      barrel_braked:`<path d="M-90-10H62V10H-90Z" fill="${metal}"/><path d="M48-19H82L93-11V11L82 19H48Z" fill="${dark}"/><path d="M52-11H61V11H52ZM67-11H76V11H67ZM81-9H87V9H81Z" fill="${color}"/>`,
      barrel_ceramic:`<path d="M-89-9H92V9H-89Z" fill="${metal}"/><path d="M-60-17H-15V17H-60ZM-5-17H42V17H-5ZM52-16H82V16H52Z" fill="#b7a090"/><path d="M-59-13H-16M-4-13H41M54-12H80" stroke="#e4be99" stroke-width="3"/>`,
      barrel_cold:`<path d="M-91-8H91V8H-91Z" fill="${metal}"/><path d="M-59-12H36L68-7V7L36 12H-59Z" fill="#4b6370"/><path d="M-60-8H37L59 0 36 8H-60Z" fill="#89b7c1"/><path d="M-48-12V12M-35-12V12" stroke="${dark}" stroke-width="5"/>`,
      barrel_lumen:`<path d="M-92-12H55L77-8H91V8H77L55 12H-92Z" fill="${dark}"/><path d="M-56-12H43V12H-56Z" fill="#4b6267"/><path d="M-48-5H35M-48 5H35" stroke="#f3d58e" stroke-width="3"/><path d="M50-16H65V16H50Z" fill="${tan}"/>`
    };
    return (bodies[id]||bodies.barrel_service)+`<path d="M-88-13H-69V13H-88Z" fill="${dark}"/><path d="M88-7V7" stroke="#111c22" stroke-width="3"/>`;
  }
  function launcherDrawing(variant,metal,dark,tan,builtTube){
    const receivers=[
      `<path d="M-74-23H58L75-13V17L59 28H-70L-80 15V-11Z" fill="${metal}"/><path d="M-68-15H39V15H-67Z" fill="${tan}"/><path d="M-51 24H-29L-24 61H-45L-56 44Z" fill="${dark}"/><path d="M-10-19V23M24-19V23" stroke="#343f43" stroke-width="3"/>`,
      `<path d="M-67-22H-19L-6-29H57L74-19V18L15 19-3 46H-27L-44 20H-71Z" fill="${dark}"/><path d="M-15-18H56V8H-15Z" fill="#5f8895"/><path d="M-52-13H-33V5H-52Z" fill="#b3c6cf"/>`,
      `<path d="M-83-16-68-30H53L74-17V17L56 32H-69L-84 19Z" fill="${metal}"/><path d="M-66-27H-46V27H-66ZM40-27H61V27H40Z" fill="${tan}"/><path d="M-35 23H-4L4 57H-33L-46 43Z" fill="${dark}"/><path d="M-37 6H26V20H-37Z" fill="#bc794e"/>`,
      `<path d="M-78-22H63L74-14V22L57 32H-75Z" fill="${dark}"/><path d="M-70-15H72V0H-70ZM-70 10H72V25H-70Z" fill="${metal}"/><path d="M-42 32H-20V55H-37Z" fill="${tan}"/><path d="M-72 3H72" stroke="#e2b587" stroke-width="3"/>`,
      `<path d="M-83-24H57L74-15V18L59 30H-70L-84 18Z" fill="${metal}"/><path d="M-71-15H52V18H-53L-70 7Z" fill="#133339"/><path d="M-66-15-39 17-11-15 13 17 38-15M-51-19H52" stroke="#76abb1" fill="none" stroke-width="5"/><path d="M-20 26H10L6 62H-13Z" fill="${dark}"/>`
    ];
    const [end,width]=[[173,15],[140,14],[179,23],[174,10],[181,16]][variant];
    const pipe=(y,d)=>`<path d="M64 ${y-d}H${end-9}L${end} ${y-d*.68}V${y+d*.68}L${end-9} ${y+d}H64Z" fill="${metal}"/><path d="M${end-4} ${y-d*.64}V${y+d*.64}" stroke="#162125" stroke-width="4"/>`;
    const tubes=builtTube?'':variant===3?pipe(-9,width)+pipe(15,width):pipe(0,width);
    return tubes+receivers[variant]+`<path d="M-56-38H32V-26H-56Z" fill="${tan}"/>${bolts([[-65,-9],[51,11]],2.2)}`;
  }
  function grenadeTubeDrawing(v,metal,dark,tan,color){
    const tubes=[
      `<path d="M-72-15H19L26-23H48V23H26L19 15H-72Z" fill="${metal}"/><path d="M27-17V17" stroke="${color}" stroke-width="4"/>`,
      `<path d="M-72-14H-21L-6-9H91V9H-6L-21 14H-72Z" fill="${metal}"/><path d="M39-14H53V14H39ZM75-14H89V14H75Z" fill="${tan}"/>`,
      `<path d="M-72-12H-15L43-28H65V28H43L-15 12H-72Z" fill="${metal}"/><path d="M47-23V23" stroke="${color}" stroke-width="5"/>`,
      `<path d="M-72-16H-26L-16-22H68L80-16V16L68 22H-16L-26 16H-72Z" fill="${metal}"/><path d="M-16-23H-2V23H-16ZM47-23H62V23H47Z" fill="${tan}"/>`,
      `<path d="M-72-12H56L67-8V8L56 12H-72Z" fill="${metal}"/><path d="M-38-23H41V23H-38Z" fill="${dark}"/>${vents(6,-32,-5,12)}<path d="M-33 19H35M-33-19H35" stroke="${color}" stroke-width="3"/>`
    ];
    return tubes[v]+`<path d="M-72-22H-52V22H-72Z" fill="${tan}"/>`;
  }
  function grenadeSightDrawing(v,metal,dark,tan,color){
    const bodies=[
      `<path d="M-26 19V-20L-12-34H17L33-20V19ZM-14 12H20V-16L10-24H-4L-14-16Z" fill="${metal}" fill-rule="evenodd"/><path d="M0-15V-3M-5-9H5" stroke="${color}" stroke-width="2"/>`,
      `<path d="M-38 17V-30H39V17Z" fill="${dark}"/><path d="M-28 9V-21H28V9Z" fill="#173a4c" stroke="${color}"/><path d="M-15-6H15M0-16V4" stroke="${color}" stroke-width="2"/>`,
      `<path d="M-59-12H48L61-20H74V19H61L48 11H-59Z" fill="${metal}"/><path d="M-48-7H13V7H-48Z" fill="#395e6a"/><ellipse cx="69" cy="0" rx="6" ry="16" fill="#263838" stroke="${color}"/>`,
      `<path d="M-50-24H41L55-13V17H-49Z" fill="${dark}"/><path d="M-37-16H21V8H-37Z" fill="#725b42" stroke="${color}"/><path d="M-32 3-21-8-11 2 0-10 16 3" fill="none" stroke="#efb685" stroke-width="2"/>`,
      `<path d="M-51 8-21-36H33L51-13 24 18H-51Z" fill="${metal}"/><path d="M-21-28H23L32-16 8 4H-35Z" fill="#26343b" stroke="${color}"/><path d="M-8-18H19M-16-10H9M-23-2H0" stroke="${color}" stroke-width="2"/>`
    ];
    return `<path d="M-43 16H48V30H-43Z" fill="${tan}"/>`+bodies[v];
  }
  function pistolGlyph(p,metal,dark,tan,color){
    const v=p.variant||0;
    const accent=`<path d="M-35 0H${-11+v*5}" stroke="${color}" stroke-width="2.2"/>`;
    if(p.kind==='slide')return `<path d="M-62-15H${48+v}L62-9V10L52 16H-62Z" fill="${metal}"/><path d="M-59-11H53L57-6V7H-58Z" fill="${tan}"/>${Array.from({length:3+v%4},(_,i)=>`<path d="M${-50+i*5} 10l3-16" stroke="#29383f" stroke-width="2"/>`).join('')}<path d="M25-8h24v7H25z" fill="${dark}"/>${accent}`;
    if(p.kind==='frame')return `<path d="M-63-13H54L62-5V8H20L7 19H-25L-39 11H-63Z" fill="${dark}"/><path d="M-56-8H${36+v*4}V3H12L0 13H-23L-38 5H-56Z" fill="${metal}"/>${accent}`;
    if(p.kind==='gripPanel')return `<path d="M-20-39H27L19 34H-29L-34 28Z" fill="${tan}"/>${Array.from({length:4+v%3},(_,i)=>`<path d="M${-17-i*1.6} ${-21+i*8}h${36+i*.4}" stroke="#263740" stroke-width="2.7"/>`).join('')}<path d="M-18-30h${17+v*3}" stroke="${color}" stroke-width="3"/>`;
    if(p.kind==='barrel')return `<path d="M-65-9H${57+v*2}V9H-65Z" fill="${metal}"/><path d="M-56-4H56" stroke="#c3c9bc" stroke-width="1.2"/><path d="M-59-12V12M${23+v*4}-10V10" stroke="${color}" stroke-width="4"/><path d="M52-5h10v10H52z" fill="${dark}"/>`;
    if(p.kind==='muzzle')return `<path d="M-48-12H${36+v*3}L55-6V6L45 12H-48Z" fill="${metal}"/>${Array.from({length:2+v%4},(_,i)=>`<rect x="${-32+i*12}" y="-6" width="7" height="12" rx="2" fill="${dark}"/>`).join('')}<path d="M-43-14V14M44-9V9" stroke="${color}" stroke-width="2"/>`;
    if(p.kind==='trigger')return `<path d="M-48-21H${40-v*3}L46-7 30 15H-39L-48 5Z" fill="${metal}"/><path d="M5 2Q-5 24 9 35H22Q9 21 24 3" fill="${tan}"/>${accent}`;
    if(p.kind==='magazine'){
      const offset=magazineOffset(p),y=35+offset;
      return `<path d="M-14-32H35L${24-offset*.23} ${y}H${-29-offset*.23}Z" fill="${dark}"/><path d="M-10-28H31L${20-offset*.23} ${y-4}H${-25-offset*.23}Z" fill="${metal}"/><path d="M-7-20H23M-10-5H20M-13 10H17" stroke="${color}" stroke-opacity=".65" stroke-width="1.5"/>`;
    }
    if(p.kind==='magazineBase')return `<path d="M-39-8H35l${6+v} 9-12 10h-54l-14-9Z" fill="${metal}"/><path d="M-30 0H${18+v*2}" stroke="${color}" stroke-width="3"/>`;
    return '';
  }
  function hashId(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h;}

  function detectAbility(originalId,p){
    const id=originalId.toLowerCase(),act=p.forge?.action||'',vet=p.veteran?.effect||'',feat=p.feature||'',el=p.element||'';
    const statKeys=(p.forge?.stats||[]).map(s=>s[0]);
    const txt=`${id} ${act} ${vet} ${feat} ${el} ${p.name||''} ${p.desc||''}`.toLowerCase();
    if(id==='colossus'||id==='expanding'||id.includes('howitzer')||id.includes('titan')||id.includes('juggernaut')||id.includes('planetoid')||statKeys.includes('width')||act==='widthShot'||p.combatData?.width||p.stockData?.width)return 'colossus';
    if(act==='vortex'||act==='pull'||vet==='gravity'||id.includes('vortex')||id.includes('blackhole')||id.includes('singularity')||id.includes('gravity')||id.includes('tidal')||id.includes('maelstrom'))return 'vortex';
    if(act==='meteor'||vet==='salvoAir'||id==='range'||id.includes('orbital')||id.includes('beacon')||id.includes('gantry')||id.includes('signal')||id.includes('meteor')||id.includes('supernova'))return 'meteor';
    if(el==='shock'||act==='arc'||act==='spreadShock'||vet==='grid'||id==='chain'||id==='stun'||id.includes('arc')||id.includes('emp')||id.includes('halo')||id.includes('kane')||id.includes('fall')||p.combatData?.conduction)return 'arc';
    if(el==='chill'||act==='chill'||act==='spreadIce'||vet==='whiteout'||id==='cryo'||id==='frostburst'||id.includes('frost')||id.includes('cold')||id.includes('ice')||id.includes('snow')||id.includes('sora')||id.includes('bluezone')||id==='mag_phase')return 'cryo';
    if(el==='burn'||act==='burn'||act==='spreadFire'||vet==='fireline'||id==='burn'||id==='residue'||id.includes('ember')||id.includes('backdraft')||id.includes('flashover')||id.includes('incendiary')||id.includes('morgan')||feat==='ignition'||p.combatData?.hotDamage)return 'thermal';
    if(act==='pierce'||act==='pierceHit'||vet==='rail'||id==='pierce'||id.includes('rail')||id.includes('shotput')||id.includes('lockstep')||id==='barrel_long'||feat==='beltPierce'||feat==='dense'||p.combatData?.coldPierce)return 'railgun';
    if(act==='splinters'||id==='split'||id==='timerSplit'||id==='shatter'||id.includes('lattice')||id.includes('cone')||id.includes('split')||p.fragmentStep)return 'shatter';
    if(act==='echo'||id==='bounce'||id==='echo'||id.includes('ricochet')||id.includes('horizon')||id.includes('breakout')||id.includes('parallax'))return 'ricochet';
    if(act==='nova'||act==='echoBlast'||vet==='cluster'||vet==='siege'||vet==='mines'||id==='explosive'||id==='deathNova'||id==='proximity'||id.includes('gl_he')||id.includes('hedp')||id.includes('overtone')||feat==='pulse')return 'explosive';
    if(act==='fan'||statKeys.includes('projectiles')||id==='multi'||id==='volley'||id.includes('twin')||id.includes('kite')||id.includes('wings')||id.includes('splitfan')||feat==='twin'||feat==='multishot')return 'multishot';
    if(p.dashReload||p.activeReload||act==='refill'||act==='reloadNext'||vet==='reserve'||id.includes('speed')||id.includes('hopper')||id.includes('return')||id.includes('salvage')||txt.includes('탄약 +')||p.reloadStep<=-.05)return 'speedload';
    if(act==='crew'||act==='feedCrew'||act==='mark'||vet==='triage'||vet==='drone'||id.includes('mira')||id.includes('rin')||id.includes('convoy')||id.includes('overwatch')||feat==='crewFeed'||p.combatData?.crewCover||p.stockData?.crewMark)return 'crew';
    if(act==='critShot'||statKeys.includes('crit')||vet==='breachMark'||id==='critical'||id.includes('deadeye')||id.includes('hairpin')||id.includes('watchfire')||id.includes('lynx')||id.includes('precision')||id.includes('holo')||id.includes('reflex')||p.combatData?.crit)return 'precision';
    if(act==='push'||vet==='breach'||id==='knockback'||id.includes('ram')||id.includes('megaphone')||id.includes('bulkhead')||id.includes('spur')||feat==='ram')return 'knockback';
    if(act==='rateShot'||vet==='salvo'||id==='burst'||id==='rapid'||id==='ramp'||id.includes('overclock')||id==='barrel_short'||p.combatData?.rate)return 'overclock';
    if(id==='power'||id.includes('stovepipe')||id==='barrel_heavy'||id==='mag_drum'||id==='mag_casket'||txt.includes('피해'))return 'power';
    return 'stabilizer';
  }

  function slotMountBase(p,metal,dark,tan,brass,accent){
    const k=p.kind||'';
    if(['scope','grenadeSight','scopeLens'].includes(k))
      return `<rect x="-38" y="23" width="76" height="8" rx="1.5" fill="${dark}" stroke="#0d1318" stroke-width="1.2"/>${rail(-34,21,68,3)}<rect x="-24" y="16" width="10" height="8" fill="${metal}"/><rect x="14" y="16" width="10" height="8" fill="${metal}"/>`;
    if(['stock','stockPad'].includes(k))
      return `<rect x="-74" y="-32" width="12" height="64" rx="2" fill="${dark}" stroke="#0d1318" stroke-width="1.4"/><path d="M-70-26v52" stroke="${accent}" stroke-width="2.2"/><rect x="-62" y="-10" width="14" height="20" fill="${metal}"/>`;
    if(['magazine','magazineBase','baseLatch'].includes(k))
      return `<path d="M-28 24H28L23 36H-23Z" fill="${dark}" stroke="${accent}" stroke-width="1.4"/><rect x="-22" y="-36" width="44" height="8" rx="1.5" fill="${metal}" stroke="#0d1318" stroke-width="1.2"/>`;
    if(['warhead','casing','propellant','primer','ammo'].includes(k))
      return `<rect x="-66" y="-20" width="15" height="40" rx="2" fill="${brass}" stroke="#231a0d" stroke-width="1.4"/><rect x="-71" y="-23" width="6" height="46" rx="1.5" fill="${metal}" stroke="#0e141a" stroke-width="1.1"/><circle cx="-68" cy="0" r="3.8" fill="${accent}"/>`;
    if(['barrel','muzzle','grenadeBarrel','slide','grenadeCollar'].includes(k))
      return `<rect x="-74" y="-14" width="18" height="28" rx="2" fill="${dark}" stroke="#0d1318" stroke-width="1.3"/><path d="M-70-14v28M-64-14v28M-58-14v28" stroke="${metal}" stroke-width="1.6"/>`;
    if(['trigger','triggerContact','frame'].includes(k))
      return `<path d="M-32 16h64v12q0 11-14 11H-18q-14 0-14-11Z" fill="none" stroke="${dark}" stroke-width="4.5"/><path d="M3 16q-9 13 2 20" fill="none" stroke="${accent}" stroke-width="3.6" stroke-linecap="round"/>`;
    if(['grip','gripPanel','launcher','grenadeChamber'].includes(k))
      return `<rect x="-42" y="-34" width="84" height="8" rx="1.5" fill="${dark}" stroke="#0d1318" stroke-width="1.3"/>${rail(-38,-36,76,3)}`;
    return `<rect x="-46" y="-24" width="92" height="48" rx="4" fill="none" stroke="${dark}" stroke-width="2" stroke-dasharray="9 5"/>`;
  }

  // Rarity-scaled tactical upgrade hardware layered onto the gritty B-movie DIY prop
  function rarityUpgrade(rarity,h,metal,dark,tan,brass,lens,col){
    const s=(h>>>6)%4;
    if(rarity==='common')return `${bolts([[-44,-14],[-44,14]],1.4)}`;
    if(rarity==='rare'){
      if(s===0)return `<g><rect x="-4" y="-33" width="32" height="8" rx="1.5" fill="${dark}" stroke="${col}" stroke-width="1.1"/><path d="M28-29h22" stroke="#ff4858" stroke-width="1.4" stroke-dasharray="4 2"/><circle cx="28" cy="-29" r="2.2" fill="#ff4858"/></g>`;
      if(s===1)return `<g><circle cx="-36" cy="24" r="7" fill="#142028" stroke="${col}" stroke-width="1.3"/><path d="M-36 24l3.5-3.5" stroke="#e6eff5" stroke-width="1.3"/><path d="M-29 24h26" stroke="${brass}" stroke-width="2.2"/></g>`;
      if(s===2)return `<g>${rail(-26,-32,52,3)}<rect x="28" y="-31" width="12" height="7" rx="1.5" fill="${metal}" stroke="${col}" stroke-width="1"/></g>`;
      return `<g><path d="M-36 22q18 10 38 4t26-8" fill="none" stroke="#c78846" stroke-width="2.2"/><rect x="-42" y="17" width="12" height="10" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.1"/></g>`;
    }
    if(rarity==='epic'){
      if(s===0)return `<g><rect x="-32" y="-35" width="64" height="8" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.2"/>${[-22,-10,2,14,26].map(x=>`<rect x="${x}" y="-37" width="4" height="10" fill="#c78846"/>`).join('')}<circle cx="38" cy="-31" r="3" fill="${col}"/></g>`;
      if(s===1)return `<g><path d="M-46-28H36L46-18" fill="none" stroke="${metal}" stroke-width="3"/><rect x="-24" y="23" width="52" height="8" rx="3" fill="#14222c" stroke="${col}" stroke-width="1.2"/><path d="M-18 27H22" stroke="${col}" stroke-width="2.4" stroke-dasharray="6 3"/></g>`;
      if(s===2)return `<g><rect x="26" y="-35" width="28" height="12" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.2"/><ellipse cx="54" cy="-29" rx="3.5" ry="6" fill="${lens}" stroke="#7de8ff" stroke-width="1.1"/><path d="M-38 26H38" stroke="${col}" stroke-width="2" stroke-dasharray="8 4"/></g>`;
      return `<g><rect x="-42" y="-33" width="18" height="10" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.2"/><path d="M-24-28h54" stroke="${col}" stroke-width="2.2"/><path d="M30-32l12 4-12 4z" fill="${col}"/>${bolts([[-36,24],[36,24]],1.8)}</g>`;
    }
    // Legendary: exotic gold-anodized tactical CNC clamp + glowing containment conduit + wild side micro-weapon!
    const mash=s===0
      ?`<g transform="translate(36 -28)"><path d="M-18-5H16L22 0L16 5H-18Z" fill="#2a353d" stroke="#f0c869" stroke-width="1.2"/><path d="M-14 2H18" stroke="#85f4ff" stroke-width="1.6"/></g>`
      :s===1
      ?`<g transform="translate(34 -30)"><path d="M-16-4H14L18 0V6H-4L-8 12H-16Z" fill="${metal}" stroke="#f0c869" stroke-width="1.2"/><path d="M-12-1H14" stroke="${col}" stroke-width="1.6"/></g>`
      :s===2
      ?`<g transform="translate(38 -27)"><circle r="10" fill="${dark}" stroke="#f0c869" stroke-width="1.3"/><path d="M0-13l3 4h-6zM0 13l-3-4h6zM13 0l-4 3v-6zM-13 0l4-3v6z" fill="#dce7ef"/><circle r="3.5" fill="${col}"/></g>`
      :`<g transform="translate(36 -27)"><rect x="-14" y="-6" width="28" height="12" rx="2" fill="${dark}" stroke="#f0c869" stroke-width="1.2"/><path d="M-8 0h16" stroke="${col}" stroke-width="2.6"/><circle cx="16" cy="0" r="3" fill="#ff5448"/></g>`;
    return `<g><path d="M-54-30h18M-54 30h18M36 30h18" stroke="#f0c869" stroke-width="2.4" stroke-linecap="round"/><rect x="-48" y="-26" width="8" height="52" rx="1.5" fill="none" stroke="#f0c869" stroke-width="1.4" opacity=".85"/><path d="M-54-32l2.5 5 5.5.8-4 3.8 1 5.4-5-2.6-5 2.6 1-5.4-4-3.8 5.5-.8z" fill="#f5d278" stroke="#3b2608" stroke-width=".9"/>${mash}</g>`;
  }

  // 68 distinct B-movie DIY concepts rendered in sharp, gritty TACTICAL MILITARY art style!
  function tacticalBMovieProp(ability,rarity,p,h,metal,dark,tan,brass,lens,col){
    const kindSeed=(p.kind||'').split('').reduce((a,c)=>a+c.charCodeAt(0),0);
    const v=((h^(h>>>7)^(h>>>13))+kindSeed+(p.variant||0)*3)&3;
    const tilt=(((h>>>9)%3)-1)*3;
    const mount=slotMountBase(p,metal,dark,tan,brass,col);
    const upg=rarityUpgrade(rarity,h,metal,dark,tan,brass,lens,col);
    let body='';
    switch(ability){
      case 'colossus': // 0:40mm 무반동포 1:택티컬 못박힌 야구배트 2:유압 슬레지해머 3:강철 대포알 나팔총
        if(v===0)body=`<rect x="-54" y="-20" width="96" height="40" rx="4" fill="${dark}" stroke="#0b1015" stroke-width="1.5"/><rect x="-46" y="-12" width="82" height="24" rx="2" fill="${metal}"/><rect x="38" y="-26" width="22" height="52" rx="3" fill="${metal}" stroke="#0b1015" stroke-width="1.5"/>${vents(3,42,-16,6)}<path d="M-36-24h70M-36 24h70" stroke="${tan}" stroke-width="4"/><text x="-4" y="3" text-anchor="middle" font-size="8" font-weight="800" font-family="monospace" fill="${col}">40MM</text>`;
        else if(v===1)body=`<path d="M-68-4L34-16Q58-18 62 0Q58 18 34 16L-68 4Z" fill="#5e4934" stroke="#0d1318" stroke-width="1.6"/><path d="M-64-3L34-12M-64 3L34 12" stroke="#36281c" stroke-width="1.4"/><rect x="-72" y="-8" width="10" height="16" rx="2" fill="${dark}"/><path d="M-62-4v8M-56-4v8M-50-5v10" stroke="#8a282e" stroke-width="2.2"/><path d="M2-23l4 10M20-25l2 10M40-22l-2 9M10 23l3-10M30 24l1-10M48 19l-3-8" stroke="#cfdbe3" stroke-width="2.6" stroke-linecap="round"/><rect x="-24" y="-14" width="16" height="28" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.2"/>${rail(-22,-17,12,3)}`;
        else if(v===2)body=`<rect x="-64" y="-5" width="76" height="10" rx="2" fill="${dark}" stroke="#0d1318" stroke-width="1.4"/><path d="M-56-5v10M-44-5v10M-32-5v10" stroke="${tan}" stroke-width="2.6"/><rect x="8" y="-30" width="42" height="60" rx="4" fill="${metal}" stroke="#0b1015" stroke-width="1.6"/><path d="M12-22h34M12 22h34" stroke="${col}" stroke-width="2.6"/><path d="M50-24l12 7v34l-12 7z" fill="${dark}" stroke="#0b1015" stroke-width="1.3"/>${bolts([[15,-14],[43,-14],[15,14],[43,14]],1.6)}`;
        else body=`<path d="M-60-11H8L52-28V28L8 11H-60Z" fill="${dark}" stroke="#0b1015" stroke-width="1.6"/><path d="M-46-11v22M-12-11v22" stroke="${brass}" stroke-width="4"/><circle cx="46" cy="0" r="20" fill="#1b232b" stroke="${metal}" stroke-width="2.4"/><circle cx="42" cy="-5" r="5" fill="#9fb0bc" opacity=".35"/>${rail(-54,-15,44,3)}`;
        break;
      case 'knockback': // 0:택티컬 유압 강철주먹 1:세라코트 가시 철퇴 2:군용 폭압 확성기 3:공압 공성 파쇄 램
        if(v===0)body=`<rect x="-64" y="-9" width="54" height="18" rx="2" fill="${dark}" stroke="#0b1015" stroke-width="1.4"/><path d="M-58 0h42" stroke="${col}" stroke-width="3" stroke-dasharray="7 5"/><path d="M-10-20H34Q58-20 58 0Q58 20 34 20H-10Z" fill="${metal}" stroke="#0b1015" stroke-width="1.6"/><path d="M8-20v-7h16v7M26-18v36M42-14v28" stroke="${dark}" stroke-width="3"/><rect x="-14" y="-22" width="11" height="44" rx="2" fill="${tan}" stroke="#0d1318" stroke-width="1.3"/>${bolts([[-8,-15],[-8,15]],1.5)}`;
        else if(v===1)body=`<rect x="-66" y="-6" width="44" height="12" rx="2" fill="${dark}" stroke="#0b1015" stroke-width="1.4"/>${rail(-62,-10,36,3)}<path d="M-22 0h26" stroke="#9eaab3" stroke-width="4.5" stroke-dasharray="5 3"/><circle cx="28" cy="0" r="22" fill="${dark}" stroke="${metal}" stroke-width="2"/><path d="M28-31l4 10h-8zM28 31l-4-10h8zM59 0l-10 4v-8zM49-21l-5 10-6-6zM49 21l-10-5 6-6zM7-21l10 5-6 6zM7 21l5-10 6 6z" fill="#cfdbe3" stroke="#0d1318" stroke-width="1.2"/><circle cx="28" cy="0" r="7" fill="${col}" stroke="#0d1318" stroke-width="1.3"/>`;
        else if(v===2)body=`<path d="M-50-9H-14L42-29V29L-14 9H-50Z" fill="${metal}" stroke="#0b1015" stroke-width="1.6"/><path d="M-50-9H-14V9H-50Z" fill="${tan}"/><path d="M32-26H42V26H32Z" fill="${dark}" stroke="${col}" stroke-width="1.3"/><path d="M-34 9l-7 21h12l7-21z" fill="${dark}"/><path d="M52-15a16 16 0 0 1 0 30M61-22a24 24 0 0 1 0 44" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/>`;
        else body=`<rect x="-58" y="-9" width="64" height="18" rx="2" fill="${dark}" stroke="#0b1015" stroke-width="1.5"/><path d="M-48-15h50M-48 15h50" stroke="${metal}" stroke-width="3.5"/><path d="M6-24H44L58-15V15L44 24H6Z" fill="${metal}" stroke="#0b1015" stroke-width="1.6"/><path d="M58-16l7-4v9l-7-2zM58 0l7-3v6l-7-3zM58 16l7 4v-9l-7 2z" fill="#dbe6ee"/><rect x="16" y="-16" width="10" height="32" rx="1.5" fill="${col}"/>`;
        break;
      case 'precision': // 0:3단 겹친 전술 망원경+돋보기 1:철제 사격 과녁+레이저 2:황동 단안경+각도기 3:쌍안경+듀얼 레이저
        if(v===0)body=`<rect x="-54" y="-21" width="68" height="13" rx="2.5" fill="${metal}" stroke="#0d1318" stroke-width="1.3"/><rect x="-44" y="-6" width="72" height="15" rx="2.5" fill="${dark}" stroke="#0d1318" stroke-width="1.3"/><rect x="-50" y="11" width="60" height="12" rx="2.5" fill="${tan}" stroke="#0d1318" stroke-width="1.3"/><circle cx="42" cy="-2" r="20" fill="${lens}" stroke="${metal}" stroke-width="3.5"/><path d="M33-9q8-5 15 0" stroke="#bdefff" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M26 12l-12 20" stroke="${dark}" stroke-width="5" stroke-linecap="round"/><rect x="-18" y="-24" width="10" height="48" rx="1.5" fill="${dark}" stroke="${col}" stroke-width="1.2"/>`;
        else if(v===1)body=`<circle cx="16" cy="0" r="27" fill="#3a454d" stroke="#0d1318" stroke-width="1.6"/><circle cx="16" cy="0" r="19" fill="#8f2c34"/><circle cx="16" cy="0" r="11" fill="#c7d2d9"/><circle cx="16" cy="0" r="4.5" fill="#b8303b"/><rect x="-62" y="-7" width="50" height="14" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.3"/>${rail(-58,-11,42,3)}<path d="M-12 0H46M16-30V30" stroke="#62ffba" stroke-width="1.5" stroke-dasharray="4 3"/>`;
        else if(v===2)body=`<path d="M-60-8h28v16h-28z" fill="${dark}" stroke="#0d1318" stroke-width="1.4"/><path d="M-32-12h36v24h-36z" fill="${brass}" stroke="#1c150a" stroke-width="1.4"/><path d="M4-16h44v32H4z" fill="${metal}" stroke="#0d1318" stroke-width="1.5"/><ellipse cx="48" cy="0" rx="5.5" ry="16" fill="${lens}" stroke="#7de8ff" stroke-width="1.4"/><path d="M-12-23a24 24 0 0 1 48 0Z" fill="#7be8ff22" stroke="${col}" stroke-width="1.6"/>`;
        else body=`<rect x="-54" y="-22" width="100" height="16" rx="4" fill="${dark}" stroke="${metal}" stroke-width="1.4"/><rect x="-54" y="6" width="100" height="16" rx="4" fill="${dark}" stroke="${metal}" stroke-width="1.4"/><rect x="-12" y="-10" width="20" height="20" fill="${tan}"/><ellipse cx="46" cy="-14" rx="4.5" ry="8" fill="${lens}" stroke="#7de8ff" stroke-width="1.2"/><ellipse cx="46" cy="14" rx="4.5" ry="8" fill="${lens}" stroke="#7de8ff" stroke-width="1.2"/><path d="M51-14h18M51 14h18" stroke="#ff4858" stroke-width="1.8"/>`;
        break;
      case 'overclock': // 0:전동드릴 미니건 1:손크랭크 탄띠 기관총 2:태엽 톱니 드라이브 3:5연장 파이프 오르간포
        if(v===0)body=`<rect x="-56" y="-17" width="46" height="34" rx="4" fill="#9c8032" stroke="#0d1318" stroke-width="1.6"/>${vents(3,-48,-8,11)}<rect x="-10" y="-19" width="70" height="6.5" rx="1.5" fill="${metal}"/><rect x="-10" y="-8.5" width="74" height="6.5" rx="1.5" fill="${dark}"/><rect x="-10" y="2" width="74" height="6.5" rx="1.5" fill="${metal}"/><rect x="-10" y="12.5" width="70" height="6.5" rx="1.5" fill="${dark}"/><rect x="20" y="-22" width="10" height="44" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.3"/><rect x="46" y="-22" width="9" height="44" rx="2" fill="${tan}"/>`;
        else if(v===1)body=`<rect x="-48" y="-18" width="104" height="9" rx="2" fill="${metal}"/><rect x="-48" y="-4.5" width="110" height="9" rx="2" fill="${dark}"/><rect x="-48" y="9" width="104" height="9" rx="2" fill="${metal}"/><rect x="24" y="-22" width="11" height="44" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.3"/><path d="M-38 18q12 16 30 12t30-12" fill="none" stroke="${brass}" stroke-width="8" stroke-dasharray="5 2.5"/><circle cx="-46" cy="0" r="13" fill="#7c2828" stroke="#0d1318" stroke-width="1.6"/><path d="M-46 0l-14-16h-10" fill="none" stroke="#cfdbe3" stroke-width="3.2" stroke-linecap="round"/>`;
        else if(v===2)body=`<circle cx="-18" cy="2" r="22" fill="${brass}" stroke="#1a1308" stroke-width="1.6"/><circle cx="22" cy="-6" r="15" fill="${metal}" stroke="#0d1318" stroke-width="1.6"/><circle cx="-18" cy="2" r="7" fill="${dark}"/><circle cx="22" cy="-6" r="5" fill="${col}"/><path d="M-18-30v12M-30-26h24" stroke="${metal}" stroke-width="4.2" stroke-linecap="round"/><rect x="32" y="-11" width="34" height="10" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.3"/>`;
        else body=`${[-20,-10,0,10,20].map((y,i)=>`<rect x="-54" y="${y-3.5}" width="${114-Math.abs(i-2)*11}" height="7" rx="1.5" fill="${i%2?dark:metal}" stroke="#0d1318" stroke-width="1.1"/>`).join('')}<rect x="-24" y="-24" width="14" height="48" rx="2" fill="${tan}" stroke="#0d1318" stroke-width="1.3"/><rect x="16" y="-22" width="10" height="44" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.3"/>`;
        break;
      case 'speedload': // 0:3중 클램프 바나나 탄창 1:철제 탄약 깔때기 호퍼 2:니트로 공압 자동장전기 3:군용 AMMO 탄약통+탄띠
        if(v===0)body=`<path d="M-40-30h22l-7 60h-22z" fill="${dark}" stroke="#0d1318" stroke-width="1.5"/><path d="M-11-32h22l-4 64h-22z" fill="${tan}" stroke="#0d1318" stroke-width="1.5"/><path d="M18-30h22l-2 60H16z" fill="${metal}" stroke="#0d1318" stroke-width="1.5"/><rect x="-46" y="-14" width="92" height="10" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.2"/><rect x="-44" y="4" width="88" height="9" rx="2" fill="${metal}" stroke="#0d1318" stroke-width="1.1"/>${bolts([[-36,-9],[36,-9]],1.5)}`;
        else if(v===1)body=`<path d="M-44-30H44L16 4V28H-16V4Z" fill="${metal}" stroke="#0d1318" stroke-width="1.6"/><ellipse cx="0" cy="-30" rx="44" ry="7" fill="${dark}" stroke="${metal}" stroke-width="1.4"/><circle cx="-16" cy="-30" r="4.5" fill="${brass}"/><circle cx="0" cy="-32" r="4.5" fill="${brass}"/><circle cx="16" cy="-30" r="4.5" fill="${brass}"/><path d="M-12 10h24M-12 20h24" stroke="${col}" stroke-width="2.4"/>${bolts([[-32,-22],[32,-22]],1.5)}`;
        else if(v===2)body=`<rect x="-54" y="-17" width="74" height="34" rx="3" fill="${dark}" stroke="#0b1015" stroke-width="1.6"/><rect x="-46" y="-9" width="42" height="18" rx="2" fill="${metal}"/><path d="M-40 0l7-5 7 5 7-5 7 5" fill="none" stroke="${col}" stroke-width="2.2"/><rect x="20" y="-11" width="38" height="10" rx="3" fill="#2c638c" stroke="#0d1318" stroke-width="1.3"/><rect x="20" y="2" width="38" height="9" rx="2" fill="${metal}" stroke="#0d1318" stroke-width="1.2"/><text x="39" y="-4" text-anchor="middle" font-size="6.5" font-weight="800" font-family="monospace" fill="#d9f4ff">N2O</text>`;
        else body=`<rect x="-52" y="-17" width="68" height="40" rx="3" fill="#3f4d3b" stroke="#0e140e" stroke-width="1.6"/><rect x="-56" y="-23" width="76" height="9" rx="2" fill="${dark}" stroke="#0e140e" stroke-width="1.4"/><text x="-18" y="8" text-anchor="middle" font-size="11" font-weight="800" font-family="monospace" fill="#d8c88c">AMMO</text><path d="M16-11q22-11 46 5" fill="none" stroke="${brass}" stroke-width="10" stroke-dasharray="5 2.5"/>`;
        break;
      case 'railgun': // 0:택티컬 카타나 총검 1:공사장 나선 드릴 2:작살총 하푼 3:전술 식칼 3자루 부채꼴
        if(v===0)body=`<path d="M-24-8H50L74-1L56 8H-24Z" fill="#2b363e" stroke="#0b1015" stroke-width="1.5"/><path d="M-20 4H64L72-1" fill="none" stroke="#9cf4ff" stroke-width="2"/><path d="M-18-3H46" stroke="#7c8e99" stroke-width="1.4"/><rect x="-30" y="-19" width="8" height="38" rx="2" fill="${brass}" stroke="#1c150a" stroke-width="1.3"/><rect x="-64" y="-8" width="34" height="16" rx="2" fill="${dark}" stroke="#0b1015" stroke-width="1.4"/><path d="M-58-6l7 12M-48-6l7 12M-38-6l7 12" stroke="#9c2c34" stroke-width="2"/>${rail(-60,-12,28,3)}`;
        else if(v===1)body=`<path d="M-56-22H-16L72 0L-16 22H-56Z" fill="${metal}" stroke="#0b1015" stroke-width="1.6"/><path d="M-14-20L2 18M8-16L22 14M28-11L40 10M48-6L56 5" stroke="${col}" stroke-width="3.6" stroke-linecap="round"/><rect x="-68" y="-18" width="18" height="36" rx="3" fill="${tan}" stroke="#0d1318" stroke-width="1.5"/>${bolts([[-60,-10],[-60,10]],1.5)}`;
        else if(v===2)body=`<rect x="-66" y="-4.5" width="100" height="9" rx="2" fill="${metal}" stroke="#0d1318" stroke-width="1.4"/><path d="M22-20L74 0L22 20L36 0Z" fill="#cfdbe3" stroke="#0d1318" stroke-width="1.6"/><path d="M-44 4q18 20 42 8t30-12" fill="none" stroke="${col}" stroke-width="2.4" stroke-dasharray="5 3"/>${rail(-62,-8,38,3)}`;
        else body=`<g transform="rotate(-17)"><path d="M-22-11H54L62 2H-22Z" fill="${metal}" stroke="#0d1318" stroke-width="1.4"/><rect x="-52" y="-7" width="30" height="9" rx="2" fill="${dark}"/></g><g transform="rotate(17)"><path d="M-22-2H62L54 11H-22Z" fill="#707e87" stroke="#0d1318" stroke-width="1.4"/><rect x="-52" y="-2" width="30" height="9" rx="2" fill="${dark}"/></g><path d="M-18-9H64L74 0L64 9H-18Z" fill="#cfdbe3" stroke="${col}" stroke-width="1.5"/><rect x="-60" y="-6" width="42" height="12" rx="2" fill="${tan}" stroke="#0d1318" stroke-width="1.3"/>`;
        break;
      case 'shatter': // 0:택티컬 피카티니 전기톱 1:장갑 회전 원형톱날 2:가시 분쇄기 롤러 3:3연 수리검 슈트
        if(v===0)body=`<rect x="-58" y="-20" width="42" height="40" rx="4" fill="${dark}" stroke="#0b1015" stroke-width="1.6"/><rect x="-52" y="-14" width="30" height="13" rx="2" fill="#9c5424"/><rect x="-52" y="3" width="30" height="10" rx="2" fill="#202a31" stroke="${col}" stroke-width="1.1"/>${rail(-52,-24,32,3)}<path d="M-16-10H54Q68 0 54 10H-16Z" fill="${metal}" stroke="#0d1318" stroke-width="1.5"/><path d="M-10-14l6 4 6-4 6 4 6-4 6 4 6-4 6 4 6-4 6 4 6-4M-10 14l6-4 6 4 6-4 6 4 6-4 6 4 6-4 6 4 6-4 6 4" fill="none" stroke="#dce7ef" stroke-width="2"/><path d="M-6 0H52" stroke="${col}" stroke-width="1.8" stroke-dasharray="7 4"/>`;
        else if(v===1)body=`<rect x="-60" y="-10" width="44" height="20" rx="3" fill="${dark}" stroke="${col}" stroke-width="1.3"/>${rail(-54,-14,34,3)}<circle cx="14" cy="0" r="28" fill="#8b98a1" stroke="#0d1318" stroke-width="1.6"/><path d="M14-34l6 8h-12zM14 34l-6-8h12zM48 0l-8 6v-12zM-20 0l8-6v12zM38-24l-2 9-7-7zM-10 24l2-9 7 7zM38 24l-9-2 7-7zM-10-24l9 2-7 7z" fill="#dbe6ee" stroke="#182028" stroke-width="1.1"/><path d="M-12-22H26L34-14V14L26 22H-12Z" fill="${dark}" opacity=".75"/><circle cx="14" cy="0" r="8" fill="#9c2c34" stroke="#0d1318" stroke-width="1.5"/>`;
        else if(v===2)body=`<rect x="-52" y="-19" width="104" height="38" rx="6" fill="${metal}" stroke="#0d1318" stroke-width="1.6"/>${[-34,-17,0,17,34].map(x=>`<path d="M${x}-19l4-9 4 9M${x} 19l4 9 4-9" fill="#dce7ef" stroke="#0d1318" stroke-width="1.2"/><path d="M${x+4}-17v34" stroke="${col}" stroke-width="2.4"/>`).join('')}`;
        else body=`<rect x="-54" y="-12" width="108" height="24" rx="3" fill="${dark}" stroke="#0b1015" stroke-width="1.4"/>${[[-28,-6,12],[6,8,-14],[38,-5,20]].map(([cx,cy,r])=>`<g transform="translate(${cx} ${cy}) rotate(${r})"><path d="M0-20 5-5 20 0 5 5 0 20-5 5-20 0-5-5Z" fill="#cfdbe3" stroke="#0d1318" stroke-width="1.4"/><circle r="4.5" fill="${col}"/></g>`).join('')}`;
        break;
      case 'multishot': // 0:총 위 마이크로 SMG 1:Y자 3갈래 총열 2:쌍 리볼버 실린더 3:4연장 배관 산탄구
        if(v===0)body=`<rect x="-54" y="10" width="108" height="10" rx="2" fill="${dark}" stroke="#0b1015" stroke-width="1.4"/>${rail(-48,7,96,3)}<path d="M-42-20H34L44-12V2H2L-6 18H-22L-16 2H-42Z" fill="${metal}" stroke="#0b1015" stroke-width="1.6"/><rect x="34" y="-15" width="30" height="7" rx="1.5" fill="${dark}"/><rect x="-28" y="-26" width="22" height="6" rx="1.5" fill="${dark}" stroke="${col}" stroke-width="1.1"/><rect x="4" y="2" width="11" height="26" rx="2" transform="rotate(10 9 15)" fill="${tan}" stroke="#0d1318" stroke-width="1.2"/><path d="M-34-14H28" stroke="${col}" stroke-width="2"/>`;
        else if(v===1)body=`<path d="M-60-9H-8L44-30L54-19L8 0L54 19L44 30L-8 9H-60Z" fill="${metal}" stroke="#0d1318" stroke-width="1.6"/><rect x="-12" y="-5.5" width="72" height="11" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.3"/><circle cx="52" cy="-24" r="4.5" fill="${col}"/><circle cx="62" cy="0" r="4.5" fill="${col}"/><circle cx="52" cy="24" r="4.5" fill="${col}"/>`;
        else if(v===2)body=`${[-21,21].map(cx=>`<g transform="translate(${cx} 0)"><circle r="22" fill="${metal}" stroke="#0d1318" stroke-width="1.6"/>${[0,60,120,180,240,300].map(a=>`<circle cx="${(Math.cos(a*Math.PI/180)*12).toFixed(1)}" cy="${(Math.sin(a*Math.PI/180)*12).toFixed(1)}" r="4.2" fill="#141c24" stroke="${brass}" stroke-width="1.2"/>`).join('')}<circle r="3.5" fill="${col}"/></g>`).join('')}`;
        else body=`<rect x="-58" y="-14" width="36" height="28" rx="3" fill="${dark}" stroke="#0b1015" stroke-width="1.5"/>${[-21,-7,7,21].map((y,i)=>`<rect x="-22" y="${y-5}" width="${78-(i%2)*8}" height="10" rx="2" fill="${i%2?metal:tan}" stroke="#0d1318" stroke-width="1.3"/><circle cx="${56-(i%2)*8}" cy="${y}" r="3.5" fill="${col}"/>`).join('')}<rect x="10" y="-26" width="9" height="52" rx="1.5" fill="${dark}" stroke="${col}" stroke-width="1.1"/>`;
        break;
      case 'explosive': // 0:택티컬 TNT 다이너마이트 묶음 1:주철 해골 폭탄 2:파인애플 수류탄 3개 묶음 3:C4 0:03 시한폭탄
        if(v===0)body=`<rect x="-52" y="-22" width="90" height="13" rx="3" fill="#7c2828" stroke="#180a0a" stroke-width="1.4"/><rect x="-52" y="-6.5" width="90" height="13" rx="3" fill="#913030" stroke="#180a0a" stroke-width="1.4"/><rect x="-52" y="9" width="90" height="13" rx="3" fill="#6b2222" stroke="#180a0a" stroke-width="1.4"/><rect x="-24" y="-24" width="12" height="48" fill="${dark}" stroke="#0b1015" stroke-width="1.2"/><rect x="10" y="-24" width="12" height="48" fill="${dark}" stroke="#0b1015" stroke-width="1.2"/><rect x="-16" y="-9" width="32" height="18" rx="1.5" fill="${tan}" stroke="#0d1318" stroke-width="1.1"/><text x="0" y="3.5" text-anchor="middle" font-size="10" font-weight="900" font-family="monospace" fill="#8f1e1e">TNT</text><path d="M38 0q16-9 26-22" fill="none" stroke="${brass}" stroke-width="2.6"/><circle cx="64" cy="-22" r="5" fill="#f0b848"/>`;
        else if(v===1)body=`<circle cx="4" cy="3" r="26" fill="${dark}" stroke="#0b1015" stroke-width="1.8"/><circle cx="4" cy="3" r="20" fill="#232c35" stroke="#4f5c66" stroke-width="1"/><rect x="-5" y="-28" width="18" height="9" rx="2" fill="${metal}" stroke="#0d1318" stroke-width="1.3"/><path d="M4-28q14-12 32-5" fill="none" stroke="${brass}" stroke-width="2.8"/><circle cx="38" cy="-32" r="6" fill="#f0a838"/><circle cx="38" cy="-32" r="2.8" fill="#fff5cc"/><circle cx="-3" cy="1" r="3.5" fill="#d0dce3"/><circle cx="11" cy="1" r="3.5" fill="#d0dce3"/><path d="M-1 12h10" stroke="#d0dce3" stroke-width="2.5"/>`;
        else if(v===2)body=`${[-28,0,28].map(cx=>`<g transform="translate(${cx} 3)"><ellipse rx="13" ry="19" fill="#3f5237" stroke="#0d140c" stroke-width="1.5"/><path d="M-11-6h22M-12 6h24M0-17v34" stroke="#1e2919" stroke-width="1.6"/><rect x="-4" y="-25" width="8" height="7" fill="${metal}"/><circle cx="9" cy="-22" r="4.5" fill="none" stroke="${brass}" stroke-width="1.8"/></g>`).join('')}<rect x="-42" y="-3" width="84" height="7" rx="1.5" fill="${dark}" stroke="${col}" stroke-width="1.1"/>`;
        else body=`<rect x="-48" y="-22" width="96" height="44" rx="4" fill="${tan}" stroke="#0b1015" stroke-width="1.6"/><rect x="-42" y="-16" width="84" height="32" rx="2" fill="${dark}" stroke="#f0a858" stroke-width="1.1"/><rect x="-24" y="-10" width="48" height="20" rx="2" fill="#121a16" stroke="#5c7066" stroke-width="1.1"/><text x="0" y="4.5" text-anchor="middle" font-size="13" font-weight="900" font-family="monospace" fill="#ff5248">0:03</text><path d="M-48-8h-12q-6 0-6 8t6 8h12" fill="none" stroke="#c94040" stroke-width="2.6"/><path d="M48-8h12q6 0 6 8t-6 8H48" fill="none" stroke="#4b8ec7" stroke-width="2.6"/>`;
        break;
      case 'meteor': // 0:택티컬 ACME 로켓 1:상어이빨 항공폭탄 2:RPG 탄두 3:경고줄무늬 박격포
        if(v===0)body=`<path d="M-44-18H26Q54-14 68 0Q54 14 26 18H-44Z" fill="#8c2c2c" stroke="#0d1318" stroke-width="1.6"/><rect x="-22" y="-18" width="14" height="36" fill="#cdd6dc"/><rect x="8" y="-17" width="12" height="34" fill="#cdd6dc"/><path d="M-44-18l-18-10 7 15zM-44 18l-18 10 7-15z" fill="${dark}" stroke="#0d1318" stroke-width="1.3"/><path d="M-46-8l-24 8 24 8-7-8z" fill="#f0a838"/>${rail(-20,-22,36,3)}`;
        else if(v===1)body=`<path d="M-36-19H26Q54-17 66 0Q54 17 26 19H-36L-52 11V-11Z" fill="#3c4740" stroke="#0b1015" stroke-width="1.6"/><path d="M-52-11l-14-12v46l14-12z" fill="${dark}" stroke="#0b1015" stroke-width="1.4"/><path d="M16 4l9-7 9 7 9-7 9 7H16Z" fill="#dfe6eb" stroke="#8f2424" stroke-width="1.3"/><circle cx="36" cy="-7" r="3.5" fill="#f0c869"/><circle cx="37" cy="-7" r="1.6" fill="#111"/>`;
        else if(v===2)body=`<rect x="-64" y="-9" width="64" height="18" rx="2" fill="#5e4730" stroke="#0d1318" stroke-width="1.5"/><path d="M0-9L22-22L70 0L22 22L0 9Z" fill="#3f5237" stroke="#0d140c" stroke-width="1.6"/><path d="M22-22v44" stroke="${col}" stroke-width="3.2"/><circle cx="68" cy="0" r="3.5" fill="#e04838"/>${rail(-54,-13,44,3)}`;
        else body=`<rect x="-54" y="-20" width="102" height="40" rx="6" fill="#2e3832" stroke="#0b1015" stroke-width="1.6"/><rect x="40" y="-24" width="16" height="48" rx="3" fill="${dark}" stroke="${col}" stroke-width="1.5"/><path d="M-32-20l13 40M-10-20l13 40M12-20l13 40" stroke="#c99e38" stroke-width="5.5"/><circle cx="58" cy="0" r="9" fill="${metal}" stroke="#0d1318" stroke-width="1.4"/>`;
        break;
      case 'ricochet': // 0:전술 강철 새총 1:코일 스프링 투석기 2:텅스텐 도탄 반사 프리즘 3:택티컬 카본 부메랑
        if(v===0)body=`<path d="M-60 0H-18L16-25M-18 0L16 25" fill="none" stroke="${metal}" stroke-width="9" stroke-linecap="round"/><path d="M16-25L-40 0L16 25" fill="none" stroke="#a63238" stroke-width="4.2"/><circle cx="-40" cy="0" r="12" fill="${dark}" stroke="${col}" stroke-width="2"/><path d="M22 0h40l-10-8M62 0l-10 8" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/>`;
        else if(v===1)body=`<rect x="-64" y="-17" width="16" height="34" rx="2" fill="${dark}" stroke="#0b1015" stroke-width="1.5"/><path d="M-48-11l11 22 11-22 11 22 11-22 11 22 11-22" fill="none" stroke="${metal}" stroke-width="4.2" stroke-linejoin="round"/><path d="M18-20h16l28 20-28 20H18Z" fill="${dark}" stroke="${col}" stroke-width="1.6"/>`;
        else if(v===2)body=`<polygon points="-44,-21 18,-25 56,0 18,25 -44,21 -54,0" fill="${dark}" stroke="#7de8d8" stroke-width="1.5"/><polygon points="-24,-13 14,-15 38,0 14,15 -24,13" fill="${metal}" stroke="#0d1318" stroke-width="1.3"/><path d="M-38 9L-10-9L12 9L42-9" fill="none" stroke="#9ef7ea" stroke-width="2.4" stroke-linecap="round"/>`;
        else body=`<path d="M-44-24L44-6Q58 0 44 6L-44 24L-30 10L20 0L-30-10Z" fill="${dark}" stroke="${metal}" stroke-width="1.6"/><path d="M-32-16L42-2M-32 16L42 2" stroke="${col}" stroke-width="2.2"/><rect x="-54" y="-12" width="18" height="24" rx="2" fill="${tan}" stroke="#0d1318" stroke-width="1.3"/>`;
        break;
      case 'thermal': // 0:군용 프로판 가스통 토치 1:철망 화염병 2:지포라이터+스프레이 화염방사기 3:장갑 숯불 화로
        if(v===0)body=`<rect x="-60" y="-20" width="60" height="40" rx="14" fill="#7c2624" stroke="#0d1318" stroke-width="1.6"/><path d="M-42-20v40M-18-20v40" stroke="${metal}" stroke-width="3"/><path d="M0-7H34V7H0Z" fill="${metal}" stroke="#0d1318" stroke-width="1.4"/><path d="M34-9q20-12 36 9q-16 21-36 9z" fill="#eb6320"/><path d="M36-4q12-7 22 4q-10 11-22 4z" fill="#ffe47a"/>`;
        else if(v===1)body=`<rect x="-50" y="-13" width="60" height="30" rx="8" fill="#3a593d" stroke="#0e180f" stroke-width="1.6"/><rect x="-44" y="-7" width="48" height="18" rx="5" fill="#c76022" opacity=".85"/><rect x="10" y="-5" width="22" height="12" rx="2" fill="${metal}" stroke="#0d1318" stroke-width="1.3"/><path d="M-38-14v32M-16-14v32M4-14v32" stroke="${dark}" stroke-width="2.4"/><path d="M32 0q16-20 34-5q-10 7-4 15q-16 5-30-10z" fill="#eb6824"/><path d="M38 0q10-10 19-2q-7 5-3 9z" fill="#ffe57a"/>`;
        else if(v===2)body=`<rect x="-54" y="-16" width="52" height="32" rx="4" fill="${metal}" stroke="#0d1318" stroke-width="1.6"/><rect x="-46" y="-10" width="36" height="12" rx="1.5" fill="#9c7e2c"/><rect x="-2" y="-7" width="14" height="14" rx="2" fill="${dark}"/><rect x="12" y="4" width="20" height="24" rx="2" fill="${brass}" stroke="#1c150a" stroke-width="1.4"/><path d="M22 4q16-22 40-9q-9 11 4 18q-22 10-44-9z" fill="#eb5c20"/><path d="M28 2q10-10 21-3q-7 7-2 10z" fill="#ffeb85"/>`;
        else body=`<path d="M-50 6H50L38 26H-38Z" fill="${dark}" stroke="#0b1015" stroke-width="1.6"/><path d="M-38 6q11-24 22-7q13-28 28-4q15-22 22 11Z" fill="#e0561c" stroke="#240c08" stroke-width="1.2"/><path d="M-22 6q9-14 18-3q9-16 20 3Z" fill="#ffe066"/>${vents(4,-28,11,16)}`;
        break;
      case 'cryo': // 0:청강 소화기 냉각통 1:고드름 장갑 선풍기 2:전술 아이스박스 3:액체질소 LN2 탱크
        if(v===0)body=`<rect x="-54" y="-19" width="72" height="38" rx="12" fill="#22577a" stroke="#0d1822" stroke-width="1.6"/><rect x="-32" y="-11" width="30" height="22" rx="2" fill="#d8edf7"/><path d="M-17-7v14M-24 0h14M-21-4l8 8M-21 4l8-8" stroke="#22577a" stroke-width="2"/><path d="M18-7H34L54-20V20L34 7H18Z" fill="${dark}" stroke="#85e0ff" stroke-width="1.5"/><path d="M54-14l12-5M54 0h14M54 14l12 5" stroke="#b3f0ff" stroke-width="2.4" stroke-linecap="round"/>`;
        else if(v===1)body=`<circle cx="14" cy="0" r="26" fill="#162833" stroke="${metal}" stroke-width="2.4"/><path d="M14-22q12 9 0 22q-12-9 0-22zM36 0q-9 12-22 0q9-12 22 0zM14 22q-12-9 0-22q12 9 0 22zM-8 0q9-12 22 0q-9 12-22 0z" fill="#6ecae8"/><path d="M-54-14l9 30 8-25 8 22 8-20" fill="#bceeff" stroke="#23556e" stroke-width="1.4"/><rect x="-58" y="-18" width="42" height="9" rx="2" fill="${dark}" stroke="#85e0ff" stroke-width="1.2"/>`;
        else if(v===2)body=`<rect x="-48" y="-11" width="96" height="36" rx="4" fill="#2c6385" stroke="#0d1c26" stroke-width="1.6"/><rect x="-52" y="-20" width="104" height="12" rx="3" fill="#cfdbe3" stroke="#0d1c26" stroke-width="1.5"/><path d="M-30-20l7-12 9 12M0-20l10-16 9 16M22-20l7-11 7 11" fill="#aeeeff" stroke="#245d78" stroke-width="1.3"/>${bolts([[-40,16],[40,16]],1.6)}`;
        else body=`<rect x="-54" y="-17" width="90" height="34" rx="8" fill="${metal}" stroke="#0d1c26" stroke-width="1.6"/><rect x="-22" y="-17" width="36" height="34" fill="#22577a"/><text x="-4" y="5" text-anchor="middle" font-size="12" font-weight="900" font-family="monospace" fill="#dff8ff">LN2</text><path d="M36-7h22v14H36z" fill="${dark}"/><path d="M58-12l12 12-12 12z" fill="#85e8ff"/>`;
        break;
      case 'arc': // 0:12V 차량 배터리 1:구리 테슬라 코일+전구 2:점퍼 케이블 집게 3:밀스펙 전기충격기
        if(v===0)body=`<rect x="-52" y="-22" width="80" height="44" rx="4" fill="${dark}" stroke="#0b1015" stroke-width="1.6"/><rect x="-52" y="-22" width="80" height="11" rx="2" fill="#8a282c"/><rect x="-40" y="-29" width="12" height="9" rx="1.5" fill="#b33438"/><rect x="4" y="-29" width="12" height="9" rx="1.5" fill="${metal}"/><text x="-12" y="9" text-anchor="middle" font-size="15" font-weight="900" font-family="monospace" fill="#f0cf69">12V</text><path d="M28-9l24-13-5 13 18-4-24 22 5-13-18 4z" fill="#c8a8ff" stroke="#231442" stroke-width="1.2"/>`;
        else if(v===1)body=`<rect x="-52" y="-17" width="52" height="34" rx="4" fill="${dark}" stroke="#b494ff" stroke-width="1.5"/><path d="M-42-17v34M-31-17v34M-20-17v34M-9-17v34" stroke="#c7833e" stroke-width="4"/><circle cx="32" cy="0" r="22" fill="#f0d98c2a" stroke="#d8bfff" stroke-width="2"/><path d="M22-7l9 10-5 4 13 7" fill="none" stroke="#e4c7ff" stroke-width="2.6" stroke-linecap="round"/>`;
        else if(v===2)body=`<path d="M-62-12q22 0 34-4" fill="none" stroke="#9e2c2c" stroke-width="6"/><path d="M-62 12q22 0 34 4" fill="none" stroke="#232b34" stroke-width="6"/><path d="M-28-22L42-25L54-11L-28-7Z" fill="#9e2c2c" stroke="#180a0a" stroke-width="1.5"/><path d="M-28 7L54 11L42 25L-28 22Z" fill="${dark}" stroke="#0b1015" stroke-width="1.5"/><path d="M50-9l11 5-7 4 9 7" fill="none" stroke="#dfc7ff" stroke-width="2.8" stroke-linecap="round"/>`;
        else body=`<rect x="-54" y="-17" width="72" height="34" rx="5" fill="${dark}" stroke="#b494ff" stroke-width="1.5"/><rect x="18" y="-13" width="30" height="7" rx="1.5" fill="${metal}"/><rect x="18" y="6" width="30" height="7" rx="1.5" fill="${metal}"/><path d="M48-9l11 5-11 7 12 5" fill="none" stroke="#e6d4ff" stroke-width="2.6" stroke-linecap="round"/><path d="M-34-4l14-7-3 7 12-3-14 12 3-7z" fill="#f0cf69"/>`;
        break;
      case 'vortex': // 0:3연 매드사이언스 플라스크 1:3연 네온 주사기 2:방사능 드럼통 3:중력 자이로 코어
        if(v===0)body=`<path d="M-50 22L-36-15h11L-10 22Z" fill="#d96b38" stroke="#cfdbe3" stroke-width="1.5"/><path d="M-20 22L-5-21H5L20 22Z" fill="#46cc7d" stroke="#cfdbe3" stroke-width="1.5"/><path d="M10 22L25-15H36L50 22Z" fill="#a868e0" stroke="#cfdbe3" stroke-width="1.5"/><circle cx="-30" cy="-22" r="3.5" fill="#f09260"/><circle cx="0" cy="-29" r="4.5" fill="#78f0a8"/><circle cx="30" cy="-22" r="3.5" fill="#c89eff"/><rect x="-52" y="16" width="104" height="9" rx="2" fill="${dark}" stroke="${metal}" stroke-width="1.3"/>`;
        else if(v===1)body=`<rect x="-46" y="-22" width="70" height="12" rx="2.5" fill="#18262e" stroke="#62d98a" stroke-width="1.4"/><rect x="-41" y="-20" width="40" height="8" fill="#46cc7d"/><rect x="-46" y="-6" width="70" height="12" rx="2.5" fill="#221a2e" stroke="#b678f0" stroke-width="1.4"/><rect x="-41" y="-4" width="48" height="8" fill="#a868e0"/><rect x="-46" y="10" width="70" height="12" rx="2.5" fill="#2b1e16" stroke="#eb8846" stroke-width="1.4"/><rect x="-41" y="12" width="34" height="8" fill="#d97036"/><path d="M24-16h34M24 0h40M24 16h34" stroke="#cfdbe3" stroke-width="2.2"/>`;
        else if(v===2)body=`<rect x="-34" y="-26" width="68" height="52" rx="5" fill="#a89128" stroke="#181408" stroke-width="1.6"/><path d="M-34-9h68M-34 9h68" stroke="${dark}" stroke-width="3.5"/><circle cx="0" cy="0" r="13" fill="${dark}"/><circle cx="0" cy="0" r="3.5" fill="#62f08a"/><path d="M0-13l5.5 9h-11zM11 6.5l-9 2.5 3.5-9zM-11 6.5l9 2.5-3.5-9z" fill="#c9ae38"/><path d="M34-10q18 0 22 13" fill="none" stroke="#62f08a" stroke-width="4" stroke-linecap="round"/>`;
        else body=`<circle cx="0" cy="0" r="28" fill="none" stroke="${metal}" stroke-width="4"/><ellipse cx="0" cy="0" rx="34" ry="12" fill="none" stroke="#b694ff" stroke-width="2" transform="rotate(-26)"/><ellipse cx="0" cy="0" rx="34" ry="12" fill="none" stroke="#78d4ff" stroke-width="2" transform="rotate(26)"/><circle cx="0" cy="0" r="12" fill="#120d22" stroke="#d8bfff" stroke-width="1.8"/><circle cx="0" cy="0" r="4.5" fill="#ffffff"/>`;
        break;
      case 'crew': // 0:군용 무전기+돌격 깃발 1:전술 황동 나팔 2:레이더 접시 3:자율 마이크로 드론+의무팩
        if(v===0)body=`<rect x="-48" y="-11" width="24" height="40" rx="3" fill="#3a473d" stroke="#0d140f" stroke-width="1.6"/><path d="M-36-11V-36" stroke="#c5d6e8" stroke-width="3"/><path d="M-36-34L34-20L-36-6Z" fill="#9c2c34" stroke="#0d1318" stroke-width="1.5"/><path d="M-24-20h26" stroke="#e6d4a8" stroke-width="2.4"/><circle cx="46" cy="-20" r="3.5" fill="${col}"/><path d="M53-27a10 10 0 0 1 0 14M60-32a17 17 0 0 1 0 24" fill="none" stroke="${col}" stroke-width="1.8"/>`;
        else if(v===1)body=`<path d="M-60-4L36-22Q52-24 52 0Q52 24 36 22L-60 4Z" fill="${brass}" stroke="#1c150a" stroke-width="1.6"/><ellipse cx="48" cy="0" rx="7" ry="20" fill="${dark}" stroke="${brass}" stroke-width="1.8"/><path d="M-28-10v20M0-14v28" stroke="${dark}" stroke-width="4.2"/>${rail(-54,-8,32,3)}`;
        else if(v===2)body=`<path d="M-12-31Q-38 0-12 31L5 18Q-12 0 5-18Z" fill="${metal}" stroke="#0d1318" stroke-width="1.6"/><path d="M-10 0H42" stroke="#7c8f9e" stroke-width="3.5"/><circle cx="44" cy="0" r="7" fill="${dark}" stroke="${col}" stroke-width="1.6"/><path d="M54-13a16 16 0 0 1 0 26M63-20a24 24 0 0 1 0 40" fill="none" stroke="${col}" stroke-width="2.2"/>`;
        else body=`<rect x="-42" y="-11" width="84" height="24" rx="4" fill="${dark}" stroke="#7be0c8" stroke-width="1.4"/><path d="M-42-11l-16-14M42-11l16-14M-42 13l-12 12M42 13l12 12" stroke="${metal}" stroke-width="4" stroke-linecap="round"/><ellipse cx="-56" cy="-24" rx="13" ry="3.5" fill="#7be0c8" opacity=".65"/><ellipse cx="56" cy="-24" rx="13" ry="3.5" fill="#7be0c8" opacity=".65"/><path d="M-8 1h16M0-7v16" stroke="#7be0c8" stroke-width="3"/>`;
        break;
      default: // power / stabilizer — 0:페인트통 드럼 탄창 1:오버드라이브 리액터 2:이중 유압 쇼크업소버 3:대장장이 강철 모루(Anvil)!
        if(v===0)body=`<circle cx="0" cy="2" r="29" fill="${dark}" stroke="#0b1015" stroke-width="1.8"/><circle cx="0" cy="2" r="20" fill="${metal}" stroke="${col}" stroke-width="1.5"/><circle cx="0" cy="2" r="7" fill="${brass}"/><rect x="-15" y="-32" width="30" height="12" rx="2" fill="${tan}" stroke="#0d1318" stroke-width="1.4"/>${[0,60,120,180,240,300].map(a=>`<circle cx="${(Math.cos(a*Math.PI/180)*14).toFixed(1)}" cy="${(2+Math.sin(a*Math.PI/180)*14).toFixed(1)}" r="3.4" fill="${brass}"/>`).join('')}`;
        else if(v===1)body=`<rect x="-52" y="-20" width="104" height="40" rx="5" fill="${dark}" stroke="${col}" stroke-width="1.5"/>${[-34,-20,20,34].map(x=>`<path d="M${x}-20v40" stroke="${metal}" stroke-width="4.5"/>`).join('')}<rect x="-15" y="-13" width="30" height="26" rx="3" fill="#181510" stroke="${col}" stroke-width="1.4"/><circle cx="0" cy="0" r="8" fill="${col}" opacity=".85"/><circle cx="0" cy="0" r="3.5" fill="#fff6d6"/>`;
        else if(v===2)body=`<rect x="-54" y="-18" width="52" height="14" rx="3" fill="${dark}" stroke="#0b1015" stroke-width="1.4"/><rect x="-54" y="4" width="52" height="14" rx="3" fill="${dark}" stroke="#0b1015" stroke-width="1.4"/><path d="M-2-11H56M-2 11H56" stroke="#c8d4dc" stroke-width="5"/><path d="M4-16l7 10 7-10 7 10 7-10M4 16l7-10 7 10 7-10 7 10" fill="none" stroke="${col}" stroke-width="2"/><rect x="48" y="-20" width="10" height="40" rx="2" fill="${metal}"/>`;
        else body=`<path d="M-54-16H42L66-4H34Q22 6 38 18H-42Q-28 6-38-4H-54Z" fill="${metal}" stroke="#0b1015" stroke-width="1.7"/><rect x="-46" y="16" width="88" height="9" rx="2" fill="${dark}" stroke="${col}" stroke-width="1.3"/><path d="M-38-12H36" stroke="#d4e0e8" stroke-width="1.6" opacity=".6"/>${bolts([[-36,20.5],[32,20.5]],1.6)}`;
        break;
    }
    const isSmallAmmo=['warhead','casing','propellant','primer'].includes(p.kind);
    return isSmallAmmo
      ?`<g transform="scale(.76)">${mount}<g transform="rotate(${tilt})">${body}</g>${upg}</g>`
      :`${mount}<g transform="rotate(${tilt})">${body}</g>${upg}`;
  }

  function glyph(id,rank=1,prefix='part',assemblySlots=null){
    const p=PARTS[id];if(!p)return '';const originalId=id;const color=COLORS[id]||p.color||'#b6bfaa',metal=`url(#${prefix}-metal)`,dark=`url(#${prefix}-dark)`,tan=`url(#${prefix}-tan)`,brass=`url(#${prefix}-brass)`,lens=`url(#${prefix}-lens)`;let b='';id=p.artOf||id;
    const rarity=p.effect?(p.rarity||'common'):null;
    const ability=p.effect?detectAbility(originalId,p):null;
    const h=hashId(originalId);
    const pistolPart=!p.effect&&p.weapon==='pistol'?pistolGlyph(p,metal,dark,tan,color):'';
    const isPixel=!!(p.effect&&globalThis.IronPixelArt);
    if(isPixel){
      const small=['warhead','casing','propellant','primer'].includes(p.kind);
      b=IronPixelArt.renderPart(originalId,ability,p,color,small);
    }else if(pistolPart)b=pistolPart;
    else if(p.icon==='extension'){
      const outlines={
        scopeLens:'M-28-30H18L30-18V18L18 30H-28Z',
        stockPad:'M-23-43H11L27-31V25L13 43H-23Z',
        triggerContact:'M-39-17H-12L3-27H29L40-13V17H-39Z',
        baseLatch:'M-35-12H29L41-2 29 17H6L-1 25H-35Z',
        grenadeFuse:'M-34-19H15L35-8V8L15 19H-34Z',
        grenadeChamber:'M-40-17-29-31H29L41-17V17L29 31H-29L-40 17Z',
        grenadeCollar:'M-28-29H16L32-20V20L16 29H-28L-37 19V-19Z',
        grenadeLiner:'M-41-22H7L37-13 53 0 37 13 7 22H-41L-32 12H5L29 6 36 0 29-6 5-12H-32Z'
      };
      const marks=['M-9 12Q-17 4-7-9-4 2 5-12 19 8 8 14Z','M-13 0H13M0-13V13M-8-8L8 8M-8 8 8-8','M3-14-11 3H-1L-5 14 12-4H2Z'];
      b=`<path d="${outlines[p.kind]}" fill="${metal}"/><path d="${marks[p.variant]}" stroke="${color}" fill="none" stroke-width="3" stroke-linejoin="round"/><path d="M-21-15V15M20-10V10" stroke="${color}" stroke-opacity=".46"/>`;
    }else if(['warhead','casing','propellant','primer'].includes(p.kind)){
      const marks={colossus:'M-20-12H10L26 0 10 12H-20ZM-8-6H8L16 0 8 6H-8Z',timerSplit:'M-19-10-5 0-19 10M1-10 15 0 1 10M0-22V-16M-4-22H4',residue:'M-20 9Q-10-8 0 9Q10 26 20 9M-16-4Q-8-17 0-4Q8 9 16-4',expanding:'M-20 0H20M0-20V20M-20-8V0H-12M12 0H20V8M-8-20H0V-12M0 12V20H8',ramp:'M-25 9-7-9M-12 9 6-9M1 9 19-9M14 9 32-9',deathNova:'M0-18 5-7 18-5 9 3 12 17 0 10-12 17-9 3-18-5-5-7ZM0-6V4M0 7V9',pierce:'M-20 0H30L17-9M30 0 17 9',explosive:'M3-13-8 2H2L-2 14 13-3H3Z',cryo:'M0-14V14M-14 0H14M-10-10 10 10M-10 10 10-10',critical:'M0-17V17M-17 0H17M-8-8H8V8H-8Z',burn:'M-11 10Q-20-1-5-16Q-7-2 3-10Q20 9 6 15Z',frostburst:'M0-17 8-8 18 0 8 8 0 17-8 8-18 0-8-8ZM0-10V10M-10 0H10',stun:'M-12-12H12V12H-12ZM-5-19V-12M5 12V19',shatter:'M0-16 5-5 16 0 5 5 0 16-5 5-16 0-5-5Z',split:'M-19-13-7-1-19 12M-2-13 10-1-2 12M14-13 26-1 14 12',bounce:'M-25 10-8-10 7 5 25-13M12-13H25V0',power:'M-12 0H12M0-12V12',range:'M-23-10-9 0-23 10M-5-10 9 0-5 10M13-10 27 0 13 10',knockback:'M-22-6H1V-15L24 0 1 15V6H-22Z',chain:'M4-15-10 3H0L-3 15 12-4H3Z',proximity:'M-13-12Q0-25 13-12M-18-18Q0-35 18-18M-13 12Q0 25 13 12'};
      const mark=marks[id]?`<path d="${marks[id]}" fill="none" stroke="${color}" stroke-width="2.7" stroke-linejoin="round"/>`:'';
      if(p.kind==='warhead')b=`<path d="M-43-19H13Q31-17 48 0Q31 17 13 19H-43Z" fill="${tan}"/><path d="M-43-19H-31V19H-43Z" fill="${metal}"/><path d="M15-17Q33-11 45 0Q33 11 15 17" fill="${brass}"/><path d="M-25-17V17" stroke="${color}" stroke-width="5"/><g transform="translate(-3 0) scale(.72)">${mark}</g>`;
      if(p.kind==='casing')b=`<path d="M-45-27H23L35-19H44V19H35L23 27H-45Z" fill="${brass}"/><ellipse cx="-45" rx="8" ry="31" fill="${metal}" stroke="#d8c799"/><path d="M-47-23V23" stroke="#9b8a58" stroke-width="3"/><path d="M-35-19H19L30-13V13L19 19H-35Z" fill="${dark}" stroke="#d9c99c" stroke-width="1.4"/><ellipse cx="44" rx="4" ry="19" fill="${dark}" stroke="${color}" stroke-width="2.5"/>${id==='split'?'<path d="M-23-24V-18M-8-24V-18M7-24V-18M22-24V-18M-23 18V24M-8 18V24M7 18V24M22 18V24" stroke="#e1dcac" stroke-width="3"/>':''}${mark}`;
      if(p.kind==='propellant'){
        const variant={powder_standard:0,power:1,range:2,knockback:3,ramp:4}[id]||0;
        b=`<path d="M-49 21H49L39 31H-39Z" fill="${metal}"/><path d="M-43 20H43" stroke="${color}" stroke-width="3"/>${Array.from({length:24+variant*3},(_,i)=>{const x=-35+(i%8)*10+Math.sin(i*7)*2,y=15-Math.floor(i/8)*10-(Math.sin(i*3)+1)*3;return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${variant===2?8:5}" height="${variant===3?3:5}" rx="1.5" transform="rotate(${i*37%90} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i%3===0?color:'#9c9b86'}"/>`;}).join('')}<g transform="translate(0 -28) scale(.4)">${mark}</g>`;
      }
      if(p.kind==='primer'){
        const variant={primer_standard:0,chain:2,proximity:3,deathNova:4}[id]||0;
        b=`<path d="M-29-21H15Q30-17 30 0Q30 17 15 21H-29Z" fill="${brass}"/><ellipse cx="-27" rx="11" ry="24" fill="${metal}"/><ellipse cx="-28" rx="7" ry="17" fill="${dark}" stroke="${color}" stroke-width="2"/><path d="M-18-20H10M-18 20H10" stroke="#e0d4ac" stroke-width="2"/><g transform="translate(5 0) scale(.65)">${mark}</g>${Array.from({length:variant},(_,i)=>`<path d="M${-12+i*11}-18V-10M${-12+i*11} 10V18" stroke="${color}" stroke-width="3"/>`).join('')}`;
      }
    }else if(p.kind==='grip'){
      const shapes=[
        `<path d="M-19-9H16L22 11 14 47H-12L-21 42Z" fill="${metal}"/><path d="M-13 7H14M-13 16H12M-13 25H10M-13 34H8" stroke="${color}" stroke-width="3"/>`,
        `<path d="M-18-9H7L21 8 6 41H-17Z" fill="${tan}"/><path d="M13-6H47L55 1V21L47 27H13Z" fill="${metal}"/><path d="M50 0V22" stroke="${color}" stroke-width="5"/><path d="M23-6V27M31-6V27" stroke="#263645" stroke-width="3"/>`,
        `<path d="M-28-9H16L25 3 15 17H1L-12 39H-28Z" fill="${dark}"/><path d="M-23-5H12L16 4 5 13H-21Z" fill="${tan}"/><path d="M-21 17H-8M-22 26H-13" stroke="${color}" stroke-width="3"/><circle cx="9" cy="4" r="4" fill="${color}"/>`,
        `<path d="M-34-9H12L31 3 15 28H7L-6 16H-27Z" fill="${metal}"/><path d="M-20 4H17L12 13H-15Z" fill="#233744" stroke="${color}"/><path d="M-10 8H8" stroke="${color}" stroke-width="3"/>`,
        `<path d="M-18-9H14L28 5 16 40H-7L-21 29Z" fill="${tan}"/><path d="M-12 7H12V29H-12Z" fill="${metal}"/><path d="M-8 12H8M-8 18H8M-8 24H8" stroke="${color}" stroke-width="2.7"/><path d="M17 5H34V13H17Z" fill="${metal}"/>`
      ];
      b=`<path d="M-38-15H36V-3H-38Z" fill="${dark}"/><path d="M-33-12H31" stroke="${color}" stroke-width="2"/>${shapes[p.variant]}${bolts([[-28,-9],[26,-9]],2)}`;
    }else if(p.kind==='launcher'){
      b=launcherDrawing(p.variant,metal,dark,tan,assemblySlots?.grenadeBarrel);
    }else if(p.kind==='grenadeAmmo'){
      const symbols=['<path d="m0-13-9 15h8l-3 10 13-16H2l5-9" fill="#efd7a3"/>','<path d="M-15 0 9-11 19 0 9 11Z" fill="#eee0c3"/>','<path d="M-8 10q-9-9 2-20 0 11 7-4 17 23-1 27" fill="#ffc68c"/>','<path d="M0-14V14M-14 0H14M-9-9 9 9M-9 9 9-9" stroke="#b4ecf7" stroke-width="2.5"/>','<path d="m5-15-14 18H0l-3 12L13-5H4Z" fill="#c3d4ff"/>'];
      const hue=['#dfbf77','#c5a98a','#df9464','#91cbdc','#aab6e5'][p.variant];
      const shells=['M-65-23H35L60-13 71 0 60 13 35 23H-65Z','M-65-20H30L79 0 30 20H-65Z','M-65-22H56L66-16V16L56 22H-65Z','M-65-18H-10L0-27H45L68-12V12L45 27H0L-10 18H-65Z','M-65-20H38L51-25H67V25H51L38 20H-65Z'];
      b=`<path d="${shells[p.variant]}"  fill="${metal}"/><path d="M-65-23H-76V23H-65M-55-23V23M-44-23V23" fill="${dark}" stroke="#819499" stroke-width="2"/><rect x="-31" y="-23" width="13" height="46" fill="${hue}"/><path d="M36-21 58-12 68 0 58 12 36 21Z" fill="${tan}"/>${symbols[p.variant]}`;
    }else if(p.kind==='grenadeBarrel'){
      b=grenadeTubeDrawing(p.variant,metal,dark,tan,color);
    }else if(p.kind==='grenadeSight'){
      b=grenadeSightDrawing(p.variant,metal,dark,tan,color);
    }else if(p.kind==='scope'&&p.variant>=5){
      const variants=[
        `<path d="M-47 17-36-20-21-34H30L43-25 36 17Z" fill="${metal}"/><path d="M-27 5-19-19H24L29-12 23 5Z" fill="#172f3c" stroke="${color}" stroke-width="2"/><path d="M-6-13 6-5-6 3M6-13 18-5 6 3" fill="none" stroke="${color}" stroke-width="2"/>`,
        `<path d="M-60-20H-35L-21-30H29L42-21H62V19H42L29 15H-21L-35 8H-60Z" fill="${metal}"/><path d="M-21-26H27V11H-21Z" fill="${dark}"/><path d="M-13 1-5-13 4-2 13-17 24 2" fill="none" stroke="${color}" stroke-width="2.5"/><ellipse cx="60" cy="-1" rx="6" ry="18" fill="#322527" stroke="${color}" stroke-width="2"/>`,
        `<path d="M-66-17H-29L-14-26H23L41-19H71V18H41L23 24H-14L-29 13H-66Z" fill="${metal}"/><path d="M-29-21V16M41-23V22" stroke="#192c37" stroke-width="5"/><path d="M3-16V13M-11-2H17M-7-12 13 8M-7 8 13-12" stroke="${color}" stroke-width="2.2"/><ellipse cx="70" rx="5" ry="17" fill="#1c3b4b" stroke="${color}" stroke-width="2"/>`,
        `<path d="M-52-8-32-31H-2L7-22H44L62-13V14H-52Z" fill="${metal}"/><path d="M-45-5-28-24H-9L2-12V9H-45Z" fill="#302747" stroke="${color}" stroke-width="2"/><path d="M12-14H48V7H12Z" fill="${dark}" stroke="${color}" stroke-width="2"/><path d="M29-13 21-2H32L26 7 39-5H29Z" fill="${color}"/>`
      ];
      b=`<path d="M-31 22H31V31H-31Z" fill="${dark}"/><path d="M-20 12H20V23H-20Z" fill="${tan}"/>${variants[p.variant-5]}${bolts([[-22,27],[22,27]],2)}`;
    }else if(p.kind==='scope'){
      const v=p.variant,tube=v>=2;b=`<path d="M-28 22H28V31H-28Z" fill="${dark}"/><path d="M-17 13V23H18V13" fill="${tan}"/>${tube?`<path d="M-58-13H35L54-20H70V20H54L35 13H-58Z" fill="${metal}"/><ellipse cx="68" rx="5" ry="19" fill="#204656" stroke="${color}" stroke-width="2"/><path d="M-46-18V18M-32-16V16M28-14V14" stroke="#192b34" stroke-width="5"/>${v===3?'<path d="M-64-22H-46V22H-64Z" fill="#435b68"/><rect x="-3" y="-27" width="17" height="13" rx="2" fill="#6b808b"/>':''}${v===4?'<path d="M-21-17V-37H9V-17Z" fill="#3f5666" stroke="#b1d6de"/><path d="M-15-24H3V-32H-15Z" fill="#112d3b"/>':''}`:`<path d="M-36 13V-${24+v*12}L-24-${34+v*12}H25L38-${21+v*12}V13Z" fill="${metal}"/><path d="M-24 6V-${18+v*12}L-16-${25+v*12}H18L26-${16+v*12}V6Z" fill="#173444" stroke="${color}" stroke-width="2"/><path d="M-10-9H12M1-20V2" stroke="${color}" stroke-width="1.5"/>`}`;
    }else if(p.kind==='stock'){
      const v=p.variant;
      const bodies=[
        '<path d="M-99-35H-79L-12-23H91V-5H14L-41 34H-98Z"/><path d="M-78-13H-21L-48 14H-78Z" fill="#111b22"/>',
        '<path d="M-100-37H-78L-21-25H90V-4H16L-38 37H-100Z"/><path d="M-65-5H3L-36 23H-65Z" fill="#17232a"/><rect x="-6" y="-30" width="63" height="13" rx="5" fill="#a4b8bd"/>',
        '<path d="M-100-38H-13L14-23H92V-3H13L-31 38H-100Z"/><path d="M-91-43H-5V-28H-91Z" fill="#9faeb2"/><path d="M-83-12H-14L-38 22H-83Z" fill="#192830"/><path d="M-57 29V50H-33V31Z" fill="#53656d"/>',
        '<path d="M-99-32H-80L-20-19H91V-4H-9L-70 32H-99Z"/><path d="M-76-7H-24L-67 17H-76Z" fill="#122029"/><path d="M42-28V13H57V-28Z" fill="#a7ada4"/>',
        '<path d="M-99-35H-64L-12-25H91V-3H8L-33 35H-99Z"/><path d="M-82-15H-25L-44 14H-82Z" fill="#17242a"/><path d="M-91-37H-18V-28H-91Z" fill="#9da99c"/><rect x="18" y="-18" width="48" height="9" rx="3" fill="#455c66"/>',
        '<path d="M-100-40H-72L-25-28H91V-3H10L-34 37H-100Z"/><path d="M-72-10H-24L-43 18H-72Z" fill="#14222b"/><rect x="-26" y="-27" width="66" height="15" rx="5" fill="#8798ac"/><path d="M-15-25V-14M-4-25V-14M7-25V-14M18-25V-14" stroke="#253746" stroke-width="4"/>'
      ];
      b=`<g fill="${tan}">${bodies[v]}</g><path d="M-105-39H-96V39H-105Z" fill="${dark}"/><path d="M-102-30V29" stroke="${color}" stroke-width="3"/><path d="M59-12H94V1H59Z" fill="${metal}"/>${bolts([[-86,-25],[53,-9]],2.5)}`;
    }else if(p.kind==='barrel'){
      b=tubeDrawing(id,metal,dark,tan,color);
    }else if(p.kind==='magazine'){
      const bodies={
        mag_extension:`<path d="M-30-40H30V38L23 45H-23L-30 38Z" fill="${metal}"/><path d="M-36-43H36V-32H-36Z" fill="${tan}"/><path d="M-24 40H24" stroke="${color}" stroke-width="4"/>${[-17,-6,6,17].map(x=>`<path d="M${x}-24V30" stroke="#1b2931" stroke-width="4"/>`).join('')}`,
        mag_casket:`<path d="M-26-40H26V-24H44V31L32 43H-32L-44 31V-24H-26Z" fill="${dark}"/><path d="M-39-18H-3V34H-31L-39 26ZM3-18H39V26L31 34H3Z" fill="${tan}"/><path d="M-25-35H25M0-20V37" stroke="${color}" stroke-width="3"/>${bolts([[-29,23],[29,23]])}`,
        mag_drum:`<path d="M-23-44H23V-14H-23Z" fill="${metal}"/><ellipse cy="9" rx="46" ry="36" fill="${dark}"/><ellipse cy="9" rx="36" ry="28" fill="${tan}"/><ellipse cy="9" rx="26" ry="19" fill="${metal}"/><circle cy="9" r="8" fill="${dark}" stroke="${color}" stroke-width="3"/><path d="M-21-38H21M-38 10H-28M28 10H38M0-18V-9M0 28V36" stroke="${color}" stroke-width="3"/>`,
        mag_speed:`<path d="M-27-42H27L44-13 31 24H-29L-44-13Z" fill="${tan}"/><path d="M-25-19H25L32-3 19 10H-19L-32-3Z" fill="${dark}"/><path d="M-30 19V37H30V19M-20 23V29H20V23" stroke="${color}" stroke-width="5" fill="none"/>${bolts([[-32,0],[32,0]])}`,
        mag_light:`<path d="M-28-42H28L42-17V18H29L22 30H-22L-29 18H-42Z" fill="${metal}"/><path d="M-34-8H-16V9H-34ZM-9-8H9V9H-9ZM16-8H34V9H16Z" fill="#11232e" stroke="${color}"/><path d="M-39-18H39M-23 24H23" stroke="${color}" stroke-width="3"/>`
        ,mag_stub:`<path d="M-29-42H29V3L20 13H-20L-29 6Z" fill="${dark}"/><path d="M-24-5H24V5H-24Z" fill="${color}"/><path d="M-22-27H22" stroke="#a1afaf"/>`,
        mag_surge:`<path d="M-23-42H23V-21H52L65 0V42H-57V-14L-31-23H-23Z" fill="${dark}"/><path d="M-51-11H46L55 1V32H-51Z" fill="${tan}"/><path d="M-45 4H48M-45 14H48M-45 24H48" stroke="#464752" stroke-width="4"/>`,
        mag_twin:`<path d="M-27-43H24V-26H49V30L36 43H-34L-45 28V-14H-27Z" fill="${metal}"/><path d="M-36-8H-7V34H-29L-36 25ZM5-16H41V26L32 35H5Z" fill="${dark}" stroke="${color}"/><path d="M-22-31H21M-28 36H34" stroke="${color}" stroke-width="3"/><path d="M-27 22h12M12 20h18" stroke="#a3c0c4" stroke-width="3"/>`,
        mag_ram:`<path d="M-26-43H26V-25L43-9 38 26 26 44H-26L-38 26-43-9-26-25Z" fill="${dark}"/><path d="M-32-19H32V28H-32Z" fill="${tan}"/><path d="M-25-15v33m17-33v33m16-33v33m17-33v33" stroke="#2e3b46" stroke-width="6"/><path d="M-37 21H37L24 41H-24Z" fill="${color}"/>`,
        mag_dense:`<path d="M-28-42H29L34-20V11L23 27H-22L-33 10-33-17Z" fill="${metal}"/><path d="M-26-24H27L21 16H-21Z" fill="#23344d" stroke="${color}"/><path d="M-13-14H13M-13-5H13M-13 4H13" stroke="${color}" stroke-width="3"/><path d="M-25 19H25" stroke="#c4ccd8" stroke-width="3"/>`,
        mag_return:`<path d="M-27-43H30L38-29 30 11 15 45H-28L-38 30-33-15Z" fill="${tan}"/><path d="M-23-28H23L16 10 3 34H-26L-29 26Z" fill="${dark}"/><path d="M-16 12 1 22 13 0M-16-1 1 7 17-16" fill="none" stroke="${color}" stroke-width="3"/>`,
        mag_phase:`<path d="M-27-43H27V-25H38L50 7 41 36 30 46H-32L-44 35-49 7-38-25H-27Z" fill="${metal}"/><path d="M-23-12-12-22H12L23-12V21L12 34H-12L-23 21Z" fill="#2d273e" stroke="${color}" stroke-width="2"/><path d="M-12 6H-6L-2-8 6 18 10 6H15M-40 7H-30M30 7H41" stroke="${color}" stroke-width="3" fill="none"/>`,
        mag_split:`<path d="M-30-42H30L36-21V18L28 45H-28L-36 18V-21Z" fill="${metal}"/><path d="M-23-24H23V23L16 32H-16L-23 23Z" fill="#30483a" stroke="${color}"/><path d="M-18 13h10l-6-15m14 15h10l-6-15M-29 36H29" stroke="${color}" fill="none" stroke-width="3"/>`
      };
      if(bodies[id])b=bodies[id];
      else{const split=id==='magazine_split';b=`<path d="M-35-39H34L40 28 30 47H-29L-40 28Z" fill="${dark}"/><path d="M-34-38H33V-25H-34Z" fill="${metal}"/><path d="M-31 36H31V46H-29Z" fill="#6f735f"/><path d="M-30-19-32 26M-19-19-21 29M20-19 22 29M30-19 33 25" stroke="#64716a" stroke-width="2"/><rect x="-13" y="-23" width="26" height="54" rx="4" fill="#0d1b20" stroke="#8b9785" stroke-width="1.2"/>${split?'<path d="M-29-31H28" stroke="#c4cf91" stroke-width="3"/><path d="M-8 37h5v5h-5m10-5h5v5H2" fill="#c4cf91"/>':'<path d="M-29-31H28" stroke="#a1aaa3" stroke-width="2"/>'}${bolts([[-27,-30],[26,-30],[-24,40],[23,40]],1.8)}`;}

    }else if(p.kind==='magazineBase'){
      const shapes={
        mag_base_pull:['M-46-7H46V7H19V22H-19V7H-46Z','M-11 5H11V16H-11ZM-41-2H41'],
        mag_base_flip:['M-47-8H35L45-4V9H24L17 18H-9L-16 8H-47Z','M-26-1H27M-7 8H12'],
        mag_base_dash:['M-46-6H44L47 10H35L28 18H-27L-35 10H-47Z','M-29 1-21 10-13 1-5 10 3 1 11 10 19 1 27 10 35 1'],
        mag_base_ram:['M-47-8H47V10L33 23H-33L-47 10Z','M-42 5H42M-30 14H30'],
        mag_base_weight:['M-44-7H44V4L33 10H15L8 21H-8L-15 10H-33L-44 4Z','M-10 5H10M-4 9V15M-32 1H-16M16 1H32'],
        mag_base_tracer:['M-42-7H42L50 1 42 13H26L19 17H-19L-26 13H-42L-50 1Z','M-38 2H-22M-14 4H14M22 2H38']
      };
      const [outline,mark]=shapes[id];
      b=`<path d="${outline}" fill="${metal}"/><path d="${mark}" fill="none" stroke="${color}" stroke-width="3"/>${bolts([[-34,-3],[34,-3]])}`;
    }else if(p.kind==='trigger'){
      const outlines={trigger_assist:'M-31-29H13L32-11V10L17 30H-22L-34 13Z',trigger_empty:'M-39-30H25V-15H38V14L12 30H-30L-39 12Z',trigger_tactical:'M-37-26H32L39-6 24 27H-29L-40 8Z',trigger_servo:'M-27-31H15L37-10V22L18 31H-31L-39 4Z',trigger_early:'M-39-23-21-34H22L38-12V15L17 32H-26L-39 8Z',trigger_active:'M-38 1Q-38-34-10-34H19L40-10V13L15 31H-25Z'};
      const marks={trigger_assist:'M-21-8H17M-2-20V11M-11 2H8',trigger_empty:'M-24-15H18V7H-24ZM-15-7H9M-6 12V23',trigger_tactical:'M-23-13H16M-23-3H6M-23 7H-4M17-15V14',trigger_servo:'M-19-13H15V14H-19ZM-28-5H-20M15-5H27M-2-23V-14M-2 14V25',trigger_early:'M-24 8V-15H-11V8ZM-4 8V-15H9V8ZM17-15V8',trigger_active:'M-19 10A17 17 0 1 1 15 10M-3-4 9-18M-23 11H-13M12 11H22'};
      b=`<path d="${outlines[id]}" fill="${dark}"/><path d="M-26-22H14L26-10V17H-23L-29 8Z" fill="${metal}"/><path d="${marks[id]}" stroke="${color}" stroke-width="2.7" fill="none"/><path d="M13 8Q-1 27 11 42L23 46 28 38Q14 35 25 14" fill="${tan}" stroke="#9aabaf"/><path d="M-32 18H-40V-17H-31" stroke="#718996" stroke-width="3" fill="none"/>${bolts([[-28,-20],[29,14]],2)}`;
    }else if(p.kind==='ammo'){
      b=`<rect x="-46" y="-26" width="90" height="52" rx="5" fill="${dark}"/><path d="M-45-21H41M-45 22H41" stroke="#68766d" stroke-width="2"/>${(id==='split'?[-15,0,15]:[-10,10]).map(y=>`<path d="M-36 ${y-4}H18L31 ${y} 18 ${y+4}H-36Z" fill="${brass}"/><path d="M-28 ${y-5}v10" stroke="${id==='split'?'#c4cf91':'#a3afa8'}" stroke-width="4"/><path d="M-37 ${y-5}v10" stroke="#d3c8a0" stroke-width="2"/>`).join('')}${id==='split'?'<path d="M36-20V20" stroke="#b8cc95" stroke-width="3"/>':''}`;
    }else if(p.kind==='control'){
      const slats=id==='rapid'?5:id==='volley'?4:2;b=`<path d="M-45-23-35-31H33L44-20V20L33 29H-36L-45 19Z" fill="${dark}"/><path d="M-40-23H34V23H-35L-40 17Z" fill="${tan}"/><rect x="-28" y="-16" width="48" height="32" rx="3" fill="#18282c" stroke="#84958b"/>${id==='echo'?'<circle cx="-4" cy="0" r="10" fill="none" stroke="#a3cfee" stroke-width="2"/><path d="M12-11Q25 0 12 11M-20-11Q-33 0-20 11" fill="none" stroke="#a3cfee" stroke-width="2"/>':''}${Array.from({length:id==='echo'?0:slats},(_,i)=>`<path d="M${-21+i*8}-9V9" stroke="${color}" stroke-width="3"/>`).join('')}<circle cx="30" cy="-7" r="4" fill="#142429" stroke="#b1ba9f"/><circle cx="30" cy="8" r="3" fill="${color}"/><path d="M-40 22V39H-20" stroke="#121e24" stroke-width="5" fill="none"/><path d="M-40 22V39H-20" stroke="#84907c" stroke-width="1.2" fill="none"/>${bolts([[-34,-22],[34,21]])}`;
    }else if(p.kind==='muzzle'){
      b=`<path d="M-73-14H57L73-8V8L57 14H-73Z" fill="${metal}"/><path d="M-72-14V14M68-9V9" stroke="#101b21" stroke-width="4"/>${[-44,-16,12,40].map(x=>`<path d="M${x-6}-10H${x+6}V10H${x-6}Z" fill="#111e24"/><path d="M${x-3}-7V7" stroke="#46585b" stroke-width="2"/>`).join('')}<path d="M-67-11H54M-67 11H54" stroke="#9aa48f" stroke-width="1"/>`;
    }else if(p.kind==='accelerator'){
      b=`<path d="M-78-13H66L78-6V6L66 13H-78Z" fill="${dark}"/>${[-63,-36,-9,18,45].map(x=>`<rect x="${x}" y="-17" width="13" height="34" rx="2" fill="${metal}"/><path d="M${x+4}-10V10" stroke="${color}" stroke-width="2"/>`).join('')}<path d="M-76 0H73" stroke="#92bec8" stroke-width="2"/><path d="M-77-13V13M75-6V6" stroke="#b2b8a2" stroke-width="3"/>`;
    }else if(p.kind==='core'){
      b=`<path d="M-52-11-31-32H32L52-11V16L34 31H-34L-52 16Z" fill="${metal}"/><path d="M-31-21H30L40-10V13L27 22H-28L-40 12V-10Z" fill="#182731" stroke="${color}"/><path d="m0-17 20 13-6 17H-14l-6-17Z" fill="${color}" fill-opacity=".5"/><path d="m0-11 10 8-4 9H-6l-4-9Z" fill="${color}"/><path d="M-47-4H-33M-47 7H-33M33-4H47M33 7H47" stroke="#b7c1be" stroke-width="1.6"/>`;
    }else if(p.kind==='payload'){
      const marks={explosive:'<path d="m1-14-10 15H0l-4 12 14-18H2l5-9" fill="#dec196"/>',cryo:'<path d="M0-14v28M-13 0h26M-9-9l18 18M-9 9 9-9" stroke="#a9dce0" stroke-width="2"/>',chain:'<path d="M5-15-10 3H0L-3 14 12-4H3Z" fill="#c9b6e1"/>',burn:'<path d="M-9 8c-4-8 2-12 2-12 1 5 4 3 6-10 13 17 14 23 4 26-5 1-10-1-12-4" fill="#dcb480"/>',frostburst:'<path d="M0-15 5-6 15 0 5 6 0 15-5 6-15 0-5-6Z" fill="#a3e7fa"/>',stun:'<path d="M-10-10H10V10H-10ZM-4-15V-9M4-15V-9M-4 9V15M4 9V15" stroke="#b5d0e3" fill="none" stroke-width="2"/>',shatter:'<path d="M0-15 4-4 15 0 4 4 0 15-4 4-15 0-4-4Z" fill="#c6e2df"/>'};
      b=`<path d="M-70-18H43L69-9 78 0 69 9 43 18H-70Z" fill="${metal}"/><path d="M-68-18V18M-60-18V18M37-18V18" stroke="#17252b" stroke-width="4"/><rect x="-53" y="-18" width="11" height="36" fill="${color}"/><path d="M42-16 68-8 76 0 68 8 42 16Z" fill="${tan}"/><path d="M-38-12H33M-38 12H33" stroke="#82928a" stroke-width="1"/>${marks[id]||''}<path d="M-69-18H-77V18H-69" fill="#45554e"/>`;
    }else{
      const marks={pierce:'<path d="M-22 0 15-12 24 0 15 12Z" fill="#b2c6c4"/><path d="M15-12V12" stroke="#5f797a"/>',bounce:'<path d="M-20 10-6-8 8 5 22-12M11-12H22V-1" stroke="#bbcab9" fill="none" stroke-width="3"/>',power:'<circle r="13" fill="none" stroke="#cdb784" stroke-width="3"/><path d="M-8 0H8M0-8V8" stroke="#d4c08d" stroke-width="2"/>',critical:'<circle r="13" stroke="#cec28f" fill="none" stroke-width="2"/><circle r="3" fill="#e3d6a6"/><path d="M0-20V-9M0 9V20M-20 0H-9M9 0H20" stroke="#cec28f" stroke-width="2"/>',knockback:'<path d="M-21-5H4V-14L24 0 4 14V5H-21Z" fill="#b8c6b0"/>',proximity:'<circle r="4" fill="#d6c195"/><path d="M-12-12a17 17 0 0 1 24 0M-19-19a27 27 0 0 1 38 0M-12 12a17 17 0 0 0 24 0" stroke="#d6c195" fill="none" stroke-width="2"/>'};
      b=`<path d="M-44-24-34-33H32L44-21V22L33 32H-34L-44 21Z" fill="${dark}"/><path d="M-36-25H31L37-19V23H-34L-37 18Z" fill="${metal}"/><rect x="-28" y="-20" width="52" height="40" rx="3" fill="#172b31" stroke="#6e898b"/><g transform="scale(.8)">${marks[id]||''}</g><path d="M-44-12H-50M-44 0H-50M-44 12H-50M44-12H50M44 0H50M44 12H50" stroke="#a6ad8d" stroke-width="3"/><path d="M-24 25H16" stroke="${color}" stroke-width="2"/>${bolts([[-35,-22],[33,22]])}`;
    }
    const lightCount=p.effect?Math.min(IronArmory.maxRank(originalId),Math.max(1,rank)):0;
    const lights=lightCount?Array.from({length:lightCount},(_,i)=>`<rect x="${-(lightCount*8-3)/2+i*8}" y="${['warhead','casing','propellant','primer'].includes(p.kind)?37:46}" width="5" height="2" rx=".5" fill="${color}" shape-rendering="crispEdges"/>`).join(''):'';
    if(isPixel)return `${b}${lights}`;
    const stamp=p.finish?`<path d="M-9 0H9M${-11+p.finish*2} -5v10" stroke="${color}" stroke-opacity=".72" stroke-width="2"/>`:'';
    return `<g stroke="#111c22" stroke-width="1.2" stroke-linejoin="round">${b}</g>${stamp}${lights}`;
  }
  function part(id,{prefix='item',rank=1}={}){const p=PARTS[id];return p?`<svg class="weapon-part-illustration" data-view="side" shape-rendering="crispEdges" viewBox="${p.kind==='launcher'&&!p.effect?'-110 -65 310 145':['warhead','casing','propellant','primer'].includes(p.kind)?'-64 -44 128 88':'-100 -58 200 116'}" role="img" aria-label="${p.name} 측면 부품 그림">${defs(prefix)}${glyph(id,rank,prefix)}</svg>`:'';}
  function finish(look){
    if(!look)return '';
    const paths={
      square:'M280 115H484L494 121V139H281Z',
      open:'M280 117H337V122H421V117H479L489 122V140H280Z M340 116H421V120H340Z',
      sport:'M278 119 293 111H483L493 115H503V138L484 146H278Z',
      carbine:'M327 199H394L410 205H515L538 211V232H327Z M553 201H746L767 208V232H553Z',
      ridge:'M327 201 348 190H510L545 203V234H327Z M545 193H556L564 183H746L764 192V230H545Z',
      bridge:'M326 201H393L409 185H493L518 195H549V235H326Z M546 203H771V233H546Z M431 183V167H561L585 179H448V183Z'
    };
    const sidearm=['square','open','sport'].includes(look.shape);
    const trim=sidearm?'M286 136H331M432 135H475':'M341 220H388M569 226H747';
    const panels=sidearm?'M290 163H335L318 229H277Z':'M343 253H370L356 305H341Z';
    const vents=sidearm?'M301 122l-6 8m14-8-6 8m14-8-6 8':'M575 205v13m14-13v13m14-13v13m14-13v13m14-13v13m14-13v13m14-13v13m14-13v13m14-13v13m14-13v13';
    return `<g stroke-linejoin="round"><path d="${paths[look.shape]}" fill="${look.metal}" stroke="#142126" stroke-width="1.8"/>
      <path d="${panels}" fill="${look.panel}" stroke="#1b2a2c" stroke-width="1.5"/>
      <path d="${vents}" fill="none" stroke="#25353b" stroke-width="4.4"/><path d="${trim}" fill="none" stroke="${look.trim}" stroke-width="2"/></g>`;
  }
  function keystoneWeaponOverlay(keystone,sidearm=false,centered=false){
    const res=globalThis.IronKeystones?.resolve?.(keystone);
    if(!res)return '';
    const {base,tier,color}=res,t2=tier>=2,t3=tier>=3;
    const cx=centered?0:sidearm?395:505,cy=centered?0:sidearm?134:214,sc=centered?1:sidearm?.72:1;
    let mod='';
    switch(base.id){
      case 'overheat':
        mod=`<rect x="-44" y="-15" width="88" height="30" rx="5" fill="#1b222d" stroke="${color}" stroke-width="2.2"/><path d="M-34-18v36M-20-18v36M-6-18v36M8-18v36M22-18v36M34-18v36" stroke="${color}" stroke-width="3" opacity=".85"/><rect x="-32" y="-7" width="64" height="14" rx="4" fill="${color}" opacity="${t3?.85:.58}"/>${t2?`<rect x="-48" y="-22" width="96" height="6" rx="2" fill="${color}" opacity=".75"/>`:''}`;
        break;
      case 'grenade_gun':
        mod=`<rect x="65" y="-20" width="165" height="38" rx="6" fill="#202a38" stroke="${color}" stroke-width="2.6"/><rect x="220" y="-25" width="24" height="48" rx="4" fill="#171f2a" stroke="${color}" stroke-width="2.6"/><circle cx="120" cy="22" r="${t2?28:22}" fill="#171f2b" stroke="${color}" stroke-width="2.5"/><circle cx="120" cy="22" r="9" fill="${color}"/>${t3?`<path d="M85-26h130l12 6H85z" fill="${color}" opacity=".82"/>`:''}`;
        break;
      case 'rammer':
        mod=`<path d="M165-22l62 22-62 22 14-22z" fill="${color}" stroke="#121820" stroke-width="2.4"/><path d="M-38-18h76l16 18-16 18h-76z" fill="#202834" stroke="${color}" stroke-width="2.2"/>${t2?`<path d="M196-14l26-6M206 0h26M196 14l26 6" stroke="#fff0c4" stroke-width="3" stroke-linecap="round"/>`:''}`;
        break;
      case 'elemental':
        mod=`<rect x="-42" y="-14" width="84" height="28" rx="14" fill="#15202b" stroke="${color}" stroke-width="2"/><circle cx="-22" cy="0" r="${t2?9.5:8}" fill="#ff7846"/><circle cx="0" cy="0" r="${t2?9.5:8}" fill="#6fe6ff"/><circle cx="22" cy="0" r="${t2?9.5:8}" fill="#c68cff"/>${t3?`<ellipse cx="0" cy="0" rx="54" ry="22" fill="none" stroke="${color}" stroke-width="1.8" stroke-dasharray="6 4"/>`:''}`;
        break;
      case 'commander':
        mod=`<rect x="-36" y="-28" width="72" height="18" rx="4" fill="#1b2535" stroke="${color}" stroke-width="2"/><path d="M-24-28l24-22 24 22" fill="none" stroke="${color}" stroke-width="2.6"/><circle cx="0" cy="-50" r="${t2?7:5}" fill="${color}"/>${t3?`<path d="M-24-56c14-10 34-10 48 0" fill="none" stroke="#dbeaff" stroke-width="2.2"/>`:''}`;
        break;
      case 'vampire':
        mod=`<path d="M-46-12l18-10 34 10 34-10 18 10-16 24-36-8-36 8z" fill="#261219" stroke="${color}" stroke-width="2.2"/><polygon points="0,-16 14,0 0,16 -14,0" fill="${color}"/>${t2?`<path d="M140-18l74 10-62 20 18-16z" fill="${color}" stroke="#1a0d12" stroke-width="2"/>`:''}`;
        break;
      case 'ricochet':
        mod=`<polygon points="0,-24 44,0 0,24 -44,0" fill="#13252c" stroke="${color}" stroke-width="2.2"/><polyline points="-34,0 -10,-12 12,12 36,0" fill="none" stroke="#e4fffb" stroke-width="2.6"/>${t2?`<polygon points="150,-16 196,0 150,16 162,0" fill="${color}" opacity=".85"/>`:''}`;
        break;
      case 'demolition':
        mod=`<rect x="-44" y="-17" width="88" height="34" rx="5" fill="#28211c" stroke="${color}" stroke-width="2.4"/><path d="M-34-14l14 28M-10-14l14 28M14-14l14 28" stroke="${color}" stroke-width="4.5" opacity=".9"/>${t2?`<circle cx="0" cy="0" r="${t3?13:9}" fill="${color}" stroke="#191512" stroke-width="2"/>`:''}`;
        break;
      case 'chrono':
        mod=`<circle cx="0" cy="0" r="${t2?26:21}" fill="#16142a" stroke="${color}" stroke-width="2.4"/><path d="M-13-13h26L0 0l13 13H-13L0 0z" fill="${color}" fill-opacity=".42" stroke="${color}" stroke-width="2"/>${t3?`<ellipse cx="0" cy="0" rx="44" ry="15" fill="none" stroke="#f0d9ff" stroke-width="1.8" transform="rotate(-18)"/>`:''}`;
        break;
    }
    const tierBadge=t3?`<circle cx="0" cy="0" r="34" fill="none" stroke="${color}" stroke-width="1.4" stroke-dasharray="6 4" opacity=".7"/>`:'';
    return `<g class="weapon-keypart-overlay" data-keypart="${base.id}" data-tier="${tier}" transform="translate(${cx} ${cy}) scale(${sc})"><title>키 파츠 · ${res.name} (T${tier})</title>${tierBadge}${mod}</g>`;
  }
  function pistolAssembly(model,slots,{prefix,candidate,selectedSlot,frame,skin,keystone=null}){
    const box=PISTOL_FRAME[frame]||PISTOL_FRAME.wide,selected=candidate?.slot||selectedSlot;
    const mounted=slot=>{
      const id=slots[slot],part=PARTS[id];
      if(!part)return '';
      const m=pistolMount(slot,slots),rank=candidate?.slot===slot?candidate.rank:model.level(id,slot),active=slot===selected;
      return `<g class="weapon-mounted-part ${active?'part-highlight':''} ${candidate?.slot===slot?'part-proposed':''}" data-art-slot="${slot}" data-art-part="${id}" data-art-rank="${rank}" data-art-placement="mounted">
        <title>${model.layout[slot].name} · ${part.name}</title>
        <g transform="translate(${m.x} ${m.y}) scale(${m.sx||m.s} ${m.sy||m.s})" ${active?`filter="url(#${prefix}-glow)"`:''}>${glyph(id,rank,prefix,slots)}</g></g>`;
    };
    return `<svg class="assembled-weapon" data-view="side" data-weapon="pistol" data-weapon-skin="${skin?.id||'p08'}" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" role="img" aria-label="${skin?skin.code+' '+skin.name:'P-08 정밀 권총'} 측면도${candidate?' · 장착 미리보기':''}">${defs(prefix)}
      ${mounted('stock')}${mounted('magazine')}
      ${globalThis.IronPixelArt?IronPixelArt.renderBaseWeapon(true):''}
      ${mounted('frame')}${mounted('slide')}${mounted('barrel')}${mounted('scope')}
      ${mounted('gripPanel')}${mounted('trigger')}${mounted('magazineBase')}
      ${mounted('coreRear')}${mounted('coreForward')}${mounted('muzzle')}${keystoneWeaponOverlay(keystone,true)}
      <text x="416" y="142" fill="#c9d1c3" font-family="monospace" font-size="6" letter-spacing="1">IC · ${skin?.code||'P-08'}</text></svg>`;
  }
  function assembly(model,{prefix='weapon',candidate=null,selectedSlot=null,frame='wide',skin:id,keystone=null}={}){
    const slots={...model.slots};if(candidate)slots[candidate.slot]=candidate.id;
    const appearance=globalThis.IronGuns?.get(id),skin=appearance?.family===model.weapon?appearance:null;
    const isPistol=model.weapon==='pistol';
    if(globalThis.IronPixelArt?.buildChainedAssembly){
      const ksOverlay=globalThis.IronPixelHD?null:keystoneWeaponOverlay(keystone,isPistol,true);
      return IronPixelArt.buildChainedAssembly({
        isPistol,weapon:model.weapon,slots,PARTS,SLOTS,detectAbility,COLORS,model,candidate,selectedSlot,skin,keystone,keystoneOverlay:ksOverlay,prefix,frame
      }).svg;
    }
    if(isPistol)return pistolAssembly(model,slots,{prefix,candidate,selectedSlot,frame,skin,keystone});
    const box=FRAME[frame]||FRAME.wide,selected=candidate?.slot||selectedSlot;
    const mounted=slot=>{const id=slots[slot];if(!id||!PARTS[id])return '';const m=mountFor(slot,id,slots),rank=candidate?.slot===slot?candidate.rank:model.level(id,slot),active=selected===slot,inside=INTERNAL.has(slot),clip='grenade-cut';return `<g class="weapon-mounted-part ${active?'part-highlight':''} ${candidate?.slot===slot?'part-proposed':''}" data-art-slot="${slot}" data-art-part="${id}" data-art-rank="${rank}" data-art-placement="${inside?'internal':'mounted'}" ${inside?`clip-path="url(#${prefix}-${clip})"`:''}><title>${SLOTS[slot].name} · ${PARTS[id].name}${PARTS[id].effect?` Lv.${rank}`:''}${inside?' · 탄약 내부 단면':''}</title><g transform="translate(${m.x} ${m.y}) scale(${m.sx||m.s} ${m.sy||m.s})" ${active?`filter="url(#${prefix}-glow)"`:''}>${glyph(id,rank,prefix,slots)}${active&&!inside?'<path d="M-91-49H-73M-91-49V-33M91 43H73M91 43V27" stroke="#e6cc93" stroke-width="2" fill="none"/>':''}</g></g>`;};

    return `<svg class="assembled-weapon" data-view="side" data-design="huntdown-pixel" data-weapon-skin="${skin?.id||'m01'}" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${skin?skin.code+' '+skin.name:'M-01 전술 총기'} 완전 측면도와 현재 장착 부품${candidate?' · 선택 부품 장착 미리보기':''}">${defs(prefix)}<defs><clipPath id="${prefix}-grenade-cut"><rect x="562" y="269" width="60" height="25" rx="3"/></clipPath></defs>
      ${mounted('stock')}${mounted('stockPad')}
      ${mounted('barrel')}
      ${globalThis.IronPixelArt?IronPixelArt.renderBaseWeapon(false):''}
      ${mounted('scope')}${mounted('scopeLens')}${mounted('magazine')}${mounted('magazineBase')}${mounted('baseLatch')}${mounted('trigger')}${mounted('triggerContact')}
      ${mounted('underbarrel')}${mounted('grenadeBarrel')}${mounted('grenadeChamber')}${mounted('grenadeCollar')}
      ${mounted('grenadeAmmo')}${mounted('grenadeFuse')}${mounted('grenadeLiner')}
      ${mounted('grenadeSight')}${mounted('grenadeSightForward')}${mounted('control')}${mounted('controlForward')}${mounted('coreRear')}${mounted('coreForward')}${mounted('muzzle')}
      ${keystoneWeaponOverlay(keystone,false)}<text x="438" y="233" fill="#e2d2a2" font-family="monospace" font-size="7.5" letter-spacing="1.2">${skin?.code||'M-01'} · 20MM</text></svg>`;
  }
  function cartridge(model,{prefix='cartridge',candidate=null,selectedSlot=null,interactive=false}={}){
    const slots={...model.slots};if(candidate)slots[candidate.slot]=candidate.id;
    return `<section class="ammo-breakdown" aria-label="탄약 4개 부품 확대 분해도"><header><strong>탄약 확대 분해도</strong><span>20mm / 탄두 · 탄피 · 장약 · 뇌관</span></header><div class="ammo-components">${AMMO_SLOTS.map(slot=>{
      const id=slots[slot],p=PARTS[id],rank=candidate?.slot===slot?candidate.rank:model.level(id),selected=candidate?.slot===slot||selectedSlot===slot,tag=interactive?'button':'div';
      return `<${tag} class="ammo-component ${selected?'selected':''} ${candidate?.slot===slot?'proposed':''}" ${interactive?`data-mount="${slot}" aria-pressed="${selected}"`:''} data-art-slot="${slot}" data-art-part="${id||''}" data-art-rank="${rank}" data-art-placement="expanded"><small>${SLOTS[slot].name}</small>${p?part(id,{prefix:prefix+'-'+slot,rank}):'<span class="missing-component">＋</span>'}<strong>${p?p.short:'미장착'}</strong><em>${p?.effect?'Lv.'+rank+' / 3':'기본 부품'}${candidate?.slot===slot?' · 미리보기':''}</em></${tag}>`;
    }).join('')}</div></section>`;
  }
  function ammunition(model,{prefix='ammo-profile',candidate=null}={}){
    if(model.weapon==='chainsaw'){
      const bar=PARTS[model.slots.barrel],chain=PARTS[model.slots.muzzle],motor=PARTS[model.slots.magazine];
      return `<section class="ammo-profile" aria-label="근접 전기톱 절단 사양"><div class="ammo-profile-copy"><small>근접 무기 · 탄약 없음</small><strong>${bar?.short||'기본 톱대'} · ${chain?.short||'기본 톱날'}</strong><span>${motor?.short||'기본 모터'} · 범위 내 모든 적 동시 절단 (관통 적용 불가)</span></div></section>`;
    }
    const slots={...model.slots};if(candidate)slots[candidate.slot]=candidate.id;
    const id=slots.ammoHead,changed=candidate&&AMMO_SLOTS.includes(candidate.slot),sidearm=model.weapon==='pistol',shotgun=model.weapon==='shotgun';
    const art=globalThis.IronPixelArt?.renderCartridge
      ?IronPixelArt.renderCartridge(slots,{weapon:model.weapon,mode:'profile',px:6})
      :'';
    return `<section class="ammo-profile ${changed?'proposed':''}" aria-label="현재 완성 탄약" ${AMMO_SLOTS.map(slot=>`data-${slot.toLowerCase()}="${slots[slot]||''}"`).join(' ')}><div class="ammo-profile-art">${art}</div><div class="ammo-profile-copy"><small>${sidearm?'권총':shotgun?'12G 산탄':'20mm'} 탄약${changed?' · 변경 미리보기':''}</small><strong>${PARTS[id]?.short||'탄두 미장착'}</strong><span>${AMMO_SLOTS.map(slot=>PARTS[slots[slot]]?.short||'미장착').join(' · ')}</span></div></section>`;
  }
  function grenade(model,{prefix='grenade-profile',candidate=null}={}){
    const proposed=candidate&&SLOTS[candidate.slot]?.branch==='grenade';
    const build=proposed?model.preview(candidate.slot,candidate.id,candidate.rank):model;
    const stats=IronLauncher.stats(build);
    if(!stats.ready)return '';
    const id=build.slots.grenadeAmmo,fuse=build.slots.grenadeFuse,liner=build.slots.grenadeLiner;
    const statsLabel=[
      stats.shots>1?'쌍발 폭발':'광역 폭발',
      stats.burn?'화상':'',stats.slow?'냉기':'',stats.stun?'감전':'',stats.chilledBonus?'냉기 적 추가 피해':'',
      stats.chillShock?'냉기 적 감전':'',stats.emberField?'잔화 지대':'',stats.pull?'견인':'',stats.directBonus?'직격 강화':''
    ].filter(Boolean).join(' · ');
    const art=id?glyph(id,stats.ammoRank,prefix):`<g stroke="#18212b" stroke-width="2"><path d="M-71-20H32L57-14 71 0 57 14 32 20H-71Z" fill="url(#${prefix}-metal)"/><path d="M-72-22h13v44h-13Z" fill="#b89c68"/><path d="M-51-18v36M-43-18v36" stroke="#a09478" stroke-width="3"/><path d="M27-18H45L68 0 45 18H27Z" fill="#bb955b"/></g>`;
    const fuseArt=fuse?`<g transform="translate(55 0) scale(.49)">${glyph(fuse,build.level(fuse,'grenadeFuse'),prefix)}</g>`:'';
    const linerArt=liner?`<g transform="translate(43 0) scale(.53)">${glyph(liner,build.level(liner,'grenadeLiner'),prefix)}</g>`:'';
    const pixelGrenade=globalThis.IronPixelArt?.renderGrenadeRound?IronPixelArt.renderGrenadeRound(build.slots,{px:5}):'';
    return `<section class="ammo-profile grenade-profile ${proposed?'proposed':''}" data-grenade-ammo="${id||'standard'}" data-grenade-rank="${stats.ammoRank}" aria-label="현재 완성 유탄"><div class="ammo-profile-art">${pixelGrenade||`<svg viewBox="-88 -47 176 94" role="img" aria-label="현재 유탄 완성 모습">${defs(prefix)}${art}${fuseArt}${linerArt}</svg>`}</div><div class="ammo-profile-copy"><small>40mm 유탄${proposed?' · 변경 미리보기':''}${id?' · Lv.'+stats.ammoRank:''}</small><strong>${id?PARTS[id].name:'표준 유탄'}</strong><span>${statsLabel}${fuse?' · '+PARTS[fuse].short:''}${liner?' · '+PARTS[liner].short:''}</span></div></section>`;
  }
  function layout(width,height,zoom=1,frame='bench',slots={},weapon='rifle'){
    const sidearm=weapon==='pistol',frames=sidearm?PISTOL_FRAME:FRAME,mounts=sidearm?PISTOL_MOUNTS:MOUNTS;
    const b=frames[frame]||frames.bench,scale=Math.min(width/b.width,height/b.height),ox=(width-b.width*scale)/2,oy=(height-b.height*scale)/2;
    return Object.fromEntries(Object.keys(mounts).map(id=>{
      const p=sidearm?pistolMount(id,slots):mountFor(id,slots[id],slots);
      return [id,{x:width/2+(ox+(p.x-b.x)*scale-width/2)*zoom,y:height/2+(oy+(p.y-b.y)*scale-height/2)*zoom}];
    }));
  }
  globalThis.IronWeaponArt={COLORS,MOUNTS,FRAME,INTERNAL,mountFor,part,assembly,cartridge,ammunition,grenade,layout,detectAbility};
})();
