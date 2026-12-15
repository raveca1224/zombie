/* Roll rarity independently of combat level, then a part and mount in that rarity. */
(() => {
  'use strict';
  const {PARTS}=IronArmory;
  const TIERS={
    common:{name:'일반',color:'#bbcad4'},rare:{name:'희귀',color:'#81c7ff'},
    epic:{name:'영웅',color:'#cba2fc'},legendary:{name:'전설',color:'#ffd188'}
  };
  const curated={
    legendary:'colossus split power bounce trigger_active trigger_early mag_base_pull gl_heavy gl_hedp gl_chamber_boost scope_arc deathNova',
    epic:'multi chain explosive shatter frostburst volley scope_precision scope_ember scope_frost barrel_fluted barrel_cold mag_drum mag_surge mag_phase mag_base_ram gl_twin gl_modular gl_cryo gl_emp gl_chamber_punch gl_collar_wide gl_collar_vortex gl_liner_arc fuse_frost grip_dash timerSplit residue',
    rare:'burst pierce cryo range critical knockback burn proximity stun rapid scope_reflex scope_holo scope_pursuit scope_assault scope_dual barrel_lumen barrel_ceramic barrel_match mag_casket mag_twin mag_return mag_speed mag_dense gl_he gl_incendiary gl_tube_vented gl_sight_thermal grip_guard grip_lamp grip_salvage grip_smoke echo expanding'
  };
  const ratings=new Map(Object.entries(curated).flatMap(([tier,ids])=>ids.split(' ').map(id=>[id,tier])));
  const subparts=['grenadeFuse','grenadeLiner','baseLatch','scopeLens','stockPad','triggerContact'];
  for(const [id,p] of Object.entries(PARTS))if(p.effect&&!p.rarity)p.rarity=ratings.get(id)||(subparts.includes(p.kind)?'rare':'common');
  function weights(luck=0){
    const rank=Math.max(0,Math.min(3,luck));
    return [58-4*rank,27+2*rank,11+1.5*rank,4+.5*rank];
  }
  function partWeight(id){
    const part=PARTS[id];
    if(part.combo)return .32;
    if(part.statusOffense)return 1.35;
    const status=globalThis.IronStatus;
    const type=status?.partType(id,part);
    if(!type||part.ailment?.mode==='bonus'||part.forge?.action==='force'||id==='fuse_frost')return 1;
    return 1.75;
  }
  function draw(entries,count=3,{luck=0,omit=[],random=Math.random}={}){
    const rankWeights=weights(luck),tierIds=Object.keys(TIERS),blocked=new Set(omit),parts=new Map();
    for(const entry of entries){
      if(!parts.has(entry.id))parts.set(entry.id,[]);
      parts.get(entry.id).push(entry);
    }
    const groups=tierIds.map(tier=>[...parts.keys()].filter(id=>PARTS[id].rarity===tier)),offers=[];
    while(offers.length<count&&groups.some(group=>group.length)){
      const fresh=groups.map(group=>group.filter(id=>!blocked.has(id)));
      const pool=fresh.some(group=>group.length)?fresh:groups;
      const active=pool.map((group,i)=>group.length?rankWeights[i]:0);
      let spin=random()*active.reduce((total,n)=>total+n,0),tier=active.findLastIndex(n=>n>0);
      for(let i=0;i<active.length;i++){
        if(spin<active[i]){tier=i;break;}
        spin-=active[i];
      }
      const ids=pool[tier],chances=ids.map(partWeight);
      let partRoll=random()*chances.reduce((sum,weight)=>sum+weight,0);
      const selected=chances.findIndex(weight=>{partRoll-=weight;return partRoll<0;});
      const id=selected<0?ids.at(-1):ids[selected];
      groups[tier].splice(groups[tier].indexOf(id),1);
      const locations=parts.get(id);
      offers.push(locations.length===1?locations[0]:locations[Math.min(locations.length-1,Math.floor(random()*locations.length))]);
    }
    return offers;
  }
  function badge(id){
    const rarity=PARTS[id]?.rarity||'common',tier=TIERS[rarity];
    return `<span class="part-rarity" data-rarity="${rarity}" style="--rarity-color:${tier.color}">${tier.name}</span>`;
  }
  globalThis.IronRarity={TIERS,weights,partWeight,draw,badge};
})();
