/* Reference cadence and game-specific dispersion. No DOM or ballistic targeting. */
(() => {
  'use strict';
  const RPM=850,MIN_SPREAD=.012,MAX_SPREAD=.19,HEAT_PER_SHOT=.06,COOL_DELAY=.18,COOL_RATE=.8;
  // World speeds are tuned for the quarter view; range is independent of this scale.
  const RIFLE_VELOCITY=1700,FRAGMENT_VELOCITY=1250,RIFLE_RANGE=918,FRAGMENT_RANGE=574;
  const PLAYER_ROUND_RADIUS=6.3,PLAYER_FRAGMENT_RADIUS=4.2;
  const CRIT_DAMAGE=2,CRIT_CAP=1,DASH_DURATION=.22;
  function resolveCrit(rawChance,baseCritDamage=CRIT_DAMAGE){
    const raw=Math.max(0,rawChance||0),chance=Math.min(CRIT_CAP,raw),overflow=Math.max(0,raw-CRIT_CAP);
    return {rawChance:raw,chance,overflow,critDamage:baseCritDamage+overflow};
  }
  const weapons={
    rifle:{id:'rifle',name:'소총',title:'M-01 전술 소총',code:'M-01',ammoLabel:'20mm',capacity:30,reload:1.8,
      rate:RPM/60,damage:20,spread:1,heat:1,velocity:RIFLE_VELOCITY,range:RIFLE_RANGE},
    pistol:{id:'pistol',name:'권총',title:'P-08 정밀 권총',code:'P-08',ammoLabel:'권총',capacity:12,reload:1.35,
      rate:4.5,damage:52,spread:0,heat:.68,velocity:RIFLE_VELOCITY,range:RIFLE_RANGE},
    shotgun:{id:'shotgun',name:'샷건',title:'S-12 펌프 샷건',code:'S-12',ammoLabel:'12G',capacity:1,reload:.62,
      rate:2.2,damage:34,pellets:7,pelletSpread:.28,knockback:1.35,spread:.55,heat:.42,velocity:1450,range:410},
    chainsaw:{id:'chainsaw',name:'전기톱',title:'CS-09 공성 전기톱',code:'CS-09',ammoLabel:'근접',melee:true,capacity:0,reload:0,
      rate:1.30,damage:108,reach:165,arc:Math.PI*.72,knockback:1.35,spread:0,heat:0,velocity:950,range:165}
  };
  const profile=id=>Object.hasOwn(weapons,id)?weapons[id]:weapons.rifle;
  const FEED_CAP=12;
  const feedRate=(charge,rank)=>1+Math.min(1,charge/FEED_CAP)*.18*rank;
  const spread=heat=>MIN_SPREAD+(MAX_SPREAD-MIN_SPREAD)*Math.max(0,Math.min(1,heat));
  const heatAfterShot=(heat,multiplier=1)=>Math.min(1,heat+HEAT_PER_SHOT*multiplier);
  const cool=(heat,elapsed,dt)=>Math.max(0,heat-COOL_RATE*Math.min(dt,Math.max(0,elapsed-COOL_DELAY)));
  function cartridgeGrid(capacity,width,height,weapon='rifle'){
    const compact=width<560,base=compact?64:98;
    const usable=Math.max(138,height-(height<570?232:270));
    const rowMax=weapon==='pistol'||weapon==='shotgun'?(compact?12:18):null;
    const slotsPerLane=Math.max(rowMax?8:13,Math.floor(usable/(rowMax?rowMax+1:compact?10:13)));
    const columns=Math.max(1,Math.ceil(capacity/slotsPerLane)),rows=Math.max(1,Math.ceil(capacity/columns));
    return {rows,columns,rowMax,width:columns===1?base:Math.max(base,Math.min(width*.41,columns*(compact?34:43)+14))};
  }
  function cartridge(spent=false,ammoSlots=null,weapon='rifle'){
    if(globalThis.IronPixelArt?.renderCartridge)return IronPixelArt.renderCartridge(ammoSlots||{},{weapon,spent,mode:'hud',px:3});
    return `<svg class="ammo-round${spent?' is-spent':''}" viewBox="0 0 76 15" aria-hidden="true"><path d="M43 3H51C60 3 68 5 74 7.5 68 10 60 12 51 12H43Z" class="bullet-tip"/><path d="M6 1.5H44L49 4V11L44 13.5H6Z" class="bullet-case"/><path d="M1 1.5H6V13.5H1Z" class="bullet-rim"/><path d="M9 3.4H42L46 5" class="bullet-glint"/><path d="M50 4.5C57 4.5 63 5.3 68 6.4" class="bullet-glint bullet-tip-glint"/><path d="M10 3V12M43 3V12" class="bullet-groove"/><ellipse class="case-mouth" cx="48" cy="7.5" rx="1.5" ry="3.4"/></svg>`;
  }
  function cartridges(count,capacity=count,opts={}){
    return Array.from({length:capacity},(_,i)=>cartridge(i>=count,opts.ammoSlots,opts.weapon||'rifle')).join('');
  }
  function grenades(count){return Array.from({length:Math.max(0,Math.floor(count))},()=>'<svg class="grenade-round" viewBox="0 0 48 18" aria-hidden="true"><path d="M3 5H30L37 8 42 9 37 11 30 14H3Z" fill="#d5b67922" stroke="currentColor" stroke-width="1.6"/><path d="M8 5V14M27 5V14M2 4V15" stroke="currentColor" stroke-width="1.8"/></svg>').join('');}
  const reloadVisual=(remaining,duration)=>{const progress=remaining>0&&duration>0?Math.max(0,Math.min(1,1-remaining/duration)):1;return {active:remaining>0,progress,dash:progress*100,angle:progress*360,seconds:Math.max(0,remaining).toFixed(1)};};
  globalThis.IronFirearm={weapons,profile,reloadVisual,resolveCrit,RPM,MIN_SPREAD,MAX_SPREAD,RIFLE_VELOCITY,FRAGMENT_VELOCITY,RIFLE_RANGE,FRAGMENT_RANGE,PLAYER_ROUND_RADIUS,PLAYER_FRAGMENT_RADIUS,CRIT_DAMAGE,CRIT_CAP,DASH_DURATION,FEED_CAP,feedRate,spread,heatAfterShot,cool,cartridgeGrid,cartridges,grenades};
})();
