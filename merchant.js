/* Permanent attachment unlocks and independent weapon catalogs. */
(() => {
  'use strict';
  const catalogs={
    rifle:{name:'소총',parts:[
      // rare
      'barrel_howitzer', 'barrel_ceramic', 'barrel_lumen', 'barrel_match', 'baseLatch_hopper',
      'burst', 'casing_thermite', 'contact_frost', 'control_overclock', 'core_ember',
      'core_induction', 'core_rime', 'critical', 'echo', 'expanding',
      'fuse_arc', 'fuse_ember', 'gl_he', 'gl_incendiary', 'grip_guard',
      'grip_lamp', 'grip_sleet', 'knockback', 'latch_arc', 'latch_heat',
      'lens_arc', 'lens_ember', 'lens_frost', 'mag_return', 'magazine_colossus',
      'magazineBase_ricochet', 'muzzle_cone', 'muzzle_megaphone', 'pad_ember', 'pad_frost',
      'pierce', 'propellant_titan', 'proximity', 'scope_assault', 'scope_pursuit',
      'scopeLens_deadeye', 'stock_juggernaut', 'stun', 'trigger_hairpin',
      // epic
      'barrel_cold', 'barrel_fluted', 'barrel_railbore', 'baseLatch_foundry', 'casing_cinderwake',
      'casing_starburst', 'chain', 'control_singularity', 'core_glacier', 'core_ignition',
      'explosive', 'gl_chamber_punch', 'gl_liner_arc', 'gl_modular', 'gl_twin',
      'grenadeAmmo_orbital', 'grenadeChamber_hail', 'grenadeFuse_cryoseed', 'grenadeSight_bluezone', 'grip_gravity',
      'mag_base_ram', 'mag_surge', 'multi', 'muzzle_splitfan', 'primer_supernova',
      'scope_frost', 'scope_precision', 'scopeLens_wings', 'shatter', 'stock_kite',
      'stockPad_moonwalk', 'trigger_staticguard', 'triggerContact_backdraft', 'triggerContact_lockstep', 'volley',
      'warhead_blackhole', 'warhead_planetoid',
      // legendary
      'baseLatch_breakout', 'casing_lattice', 'colossus', 'control_parallax', 'core_overload',
      'deathNova', 'gl_chamber_boost', 'grenadeAmmo_snowstorm', 'grenadeBarrel_fall', 'grenadeCollar_tidal',
      'grenadeFuse_maelstrom', 'grenadeLiner_blackice', 'grenadeLiner_storm', 'launcher_daybreak', 'mag_base_pull',
      'magazine_stovepipe', 'magazineBase_gatecrash', 'muzzle_aurora', 'power', 'primer_tricolour',
      'primer_whiteout', 'propellant_flashover', 'scope_halo', 'scopeLens_supernova', 'stockPad_shotput',
      'trigger_tide', 'triggerContact_vortex'
    ]},
    shotgun:{name:'샷건',parts:[]}
  };
  const ids=new Set(Object.values(catalogs).flatMap(catalog=>catalog.parts));
  const KILLS_PER_TICKET=100;
  const has=id=>ids.has(id);
  function clean(saved){
    const tickets=Number.isSafeInteger(saved?.tickets)?Math.max(0,saved.tickets):0;
    const unclaimedKills=Number.isSafeInteger(saved?.unclaimedKills)?Math.max(0,saved.unclaimedKills):0;
    const previous=Array.isArray(saved?.unlocked)?saved.unlocked:[];
    const refunded=previous.filter(id=>!has(id)).length;
    return {tickets:Math.min(Number.MAX_SAFE_INTEGER,tickets+refunded),
      unlocked:[...new Set(previous.filter(has))],unclaimedKills};
  }
  function ticketProgress({unclaimedKills=0}){
    return {available:Math.floor(unclaimedKills/KILLS_PER_TICKET),progress:unclaimedKills%KILLS_PER_TICKET,goal:KILLS_PER_TICKET};
  }
  function claimTicket(profile){
    const data=profile.data,base=data.base,merchant=base.merchant;
    if(!ticketProgress(merchant).available)return {message:'아직 받을 수 있는 뽑기권이 없습니다.'};
    if(merchant.tickets===Number.MAX_SAFE_INTEGER)return {message:'뽑기권을 더 보관할 수 없습니다.'};
    const next={...merchant,tickets:merchant.tickets+1,unclaimedKills:merchant.unclaimedKills-KILLS_PER_TICKET};
    if(!profile.commit({...data,base:{...base,merchant:next}},{requireSave:true})){
      return {message:'저장하지 못했습니다. 다시 눌러 주세요.'};
    }
    return {claimed:true};
  }
  function remaining(weapon,unlocked){
    const drawn=new Set(unlocked);
    return catalogs[weapon].parts.filter(id=>!drawn.has(id));
  }
  function draw(profile,weapon,random=Math.random){
    if(!Object.hasOwn(catalogs,weapon))return {message:'등록되지 않은 뽑기입니다.'};
    const data=profile.data,merchant=data.base.merchant;
    const pool=remaining(weapon,merchant.unlocked);
    if(!pool.length)return {message:'이 목록에서 더 해금할 부착물이 없습니다.'};
    if(merchant.tickets<1)return {message:'부착물 뽑기권이 필요합니다.'};
    const part=pool[Math.floor(random()*pool.length)];
    const next={...merchant,tickets:merchant.tickets-1,unlocked:[...merchant.unlocked,part]};
    if(!profile.commit({...data,base:{...data.base,merchant:next}},{requireSave:true})){
      return {message:'저장하지 못했습니다. 뽑기권은 그대로입니다.'};
    }
    return {part};
  }
  globalThis.IronMerchant={catalogs,clean,claimTicket,ticketProgress,draw,has,remaining};
})();
