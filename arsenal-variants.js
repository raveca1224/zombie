/* Shared rules for the catalog's passive, shot and impact effects. */
(() => {
  'use strict';
  const {PARTS,SLOTS,statText,number,percent,signed,bulletWidth,demeritText}=IronArmory,{families,optics}=IronArsenalCatalog;
  const MODULES={},COLORS={},personal=new Map(Object.values(IronContacts.CONTACTS).map(c=>[c.quest.unlock,c.id]));
  const tierByRow=['common','common','common','rare','rare','rare','epic','epic','legendary','rare'];
  const palette={common:'#aebdc4',rare:'#8dc3e1',epic:'#b7a1e0',legendary:'#f3c385'};
  const elemental={burn:'burn',chill:'chill',shock:'shock',arc:'shock',spreadFire:'burn',spreadIce:'chill',spreadShock:'shock'};
  const originals={};
  for(const [id,p] of Object.entries(PARTS))(originals[p.kind]??=[]).push(id);
  originals.barrel=['barrel_service','barrel_match','barrel_short','barrel_cold','barrel_vented','barrel_long','barrel_ceramic','barrel_heavy','barrel_lumen','barrel_fluted'];
  originals.magazine=['mag_extension','mag_speed','mag_stub','mag_light','mag_twin','mag_casket','mag_split','mag_surge','mag_ram','mag_phase'];
  const labels={
    damage:'피해',velocity:'탄속',rate:'연사',crit:'치확',spread:'탄 퍼짐',heat:'연사 시 탄 퍼짐',
    recovery:'탄 퍼짐 회복',reload:'재장전',width:'탄 크기',clip:'장탄',range:'사거리',fan:'확산각',gdmg:'유탄 피해',
    gvelocity:'유탄 탄속',gspread:'유탄 퍼짐',grange:'유탄 사거리',cd:'유탄 쿨',radius:'유탄 범위'
  };
  const conditionText={
    still:'차량 정지 시',hot:'연사 과열 시',
    low:'탄약 절반 이하일 때',cycle:'5발마다',near:'근거리 적에게',far:'원거리 적에게',
    elite:'강한 적에게',fire:'화상 적에게',ice:'냉기 적에게',shock:'감전 적에게',
    crowd:'적이 뭉쳐 있을 때',critical:'치명타 시',repeat:'같은 적 3연속 명중 시',
    double:'같은 적 2연속 명중 시',boss:'보스에게',
    crewHit:'승무원과 같은 적 공격 시',
    kill:'처치 시',direct:'유탄 직격 시',rim:'폭발 가장자리 명중 시'
  };
  const allRounds=new Set(['full','last','opening','reloadShot','emptyReload']);
  const firingWindow=when=>allRounds.has(when)?'always':when==='lastKill'?'kill':when;
  const shotActions=new Set(['pierce','heatShot','rateShot','velocityShot','spreadShot','widthShot']);
  const shotConditions=new Set(['still','hot','low','cycle']);
  const actionDemerit={
    meteor:{rate:-.08},vortex:{velocity:-.10},echoBlast:{reload:.08},nova:{damage:-.08},
    fan:{spread:.12},splinters:{spread:.10},echo:{rate:-.06},arc:{damage:-.07},
    spreadFire:{damage:-.07},spreadIce:{damage:-.07},spreadShock:{damage:-.07},
    refill:{reload:.10},pull:{velocity:-.08},push:{velocity:-.06},
    crew:{damage:-.06},feedCrew:{damage:-.06},mark:{damage:-.05},
    pierceHit:{damage:-.05},reloadNext:{damage:-.05}
  };
  const procScale={meteor:.62,vortex:.62,echoBlast:.62,nova:.62,fan:.62,splinters:.65,echo:.7,arc:.72,spreadFire:.75,spreadIce:.85,spreadShock:.85};
  function powerAt(part,rank){
    const {action,power}=part;
    if(action==='critShot')return Math.max(.18,power*.82)*rank;
    if(action==='widthShot')return bulletWidth(power,rank);
    const scale=procScale[action]||1;
    return ['pierce','pierceHit','refill'].includes(action)?power+Math.floor((rank-1)/2):power*scale*(1+.38*(rank-1));
  }
  const statAt=(key,n,rank)=>key==='width'?bulletWidth(n,rank):key==='crit'&&n>0?Math.max(.15,n)*rank:n*rank;
  function detail(part,rank){
    const f=part.forge,value=powerAt(f,rank),radius=61+rank*13,share=percent(value);
    const status=IronStatus.describe;
    const rPre=r=>f.grenade?'':`반경 ${number(r)} · `;
    const words={
      force:statText(f.grenade?'유탄 피해':'피해',value),pierce:`관통 +${number(value)}`,
      pierceHit:`관통 +${number(value)}`,
      burn:status('burn',3,value),chill:status('chill',2.4,Math.min(.74,value)),
      shock:status('shock',Math.min(.92,value)),echo:`추가탄 +1발 (${share})`,
      splinters:`파편 ${2+rank}개 (${share})`,
      fan:`산탄 ${2+Math.floor((rank+1)/2)}발 (${share})`,
      nova:`폭발 (${rPre(radius)}${share})`,
      echoBlast:`2차 폭발 (${rPre(radius*1.25)}${share})`,
      meteor:`궤도 폭발 (${rPre(95+rank*18)}${share})`,
      vortex:`중력 폭발 (${rPre(105+rank*18)}${share})`,
      arc:`전격 연쇄 (${share})`,
      refill:`탄약 +${number(value)}발`,crew:`승무원 공격 대기 −${number(value)}초`,
      mark:`승무원 집중 표식 ${number(2.5+value*1.5)}초 (아군 피해 +${percent(.25+value*.75)})`,
      feedCrew:`승무원 재장전 −${number(value)}초`,
      reloadNext:statText('다음 재장전',-Math.min(.52,value)),
      push:`밀치기 ${number(value)}`,
      pull:f.grenade?'적 끌어당김':`적 끌어당김 (반경 ${radius})`,
      spreadFire:`화염 폭발 (${rPre(radius)}${share})`,
      spreadIce:`냉기 폭발 (${rPre(radius)}감속 ${percent(Math.min(.76,value))})`,
      spreadShock:f.grenade?'전격 폭발':`전격 폭발 (반경 ${radius})`,
      rateShot:statText('연사',value),heatShot:statText('연사 시 탄 퍼짐',-value),
      critShot:statText('치확',value),spreadShot:statText('탄 퍼짐',-value),velocityShot:statText('탄속',value),
      widthShot:statText('탄 크기',value)
    };
    const text=f.stats.map(([id,n])=>id==='projectiles'?IronArmory.projectileText(n*rank):
      id==='clip'?`장탄 ${signed(n*rank,'발')}`:statText(labels[id],statAt(id,n,rank)));
    if(f.action){
      const lead=f.when==='always'?(shotActions.has(f.action)||f.action==='force'||f.action==='critShot'?'':'명중 시 '):conditionText[f.when]+' ';
      text.unshift(`${lead}${words[f.action]}`);
    }
    if(part.kind==='launcher')text.unshift(IronLauncher.launcherSpec(part.launcherData,rank));
    if(part.kind==='grenadeAmmo')text.unshift(statText('유탄 피해',IronLauncher.ammoDamage(part.launcherData,rank)-1)||'유탄 피해 ×1');
    const dm=demeritText(part.demerit);
    if(dm)text.push(dm);
    return [...new Set(text.filter(Boolean))].join(' · ');
  }
  function register(kind,row,index,forcedRarity){
    const validTiers=new Set(['common','rare','epic','legendary']);
    let rarity=forcedRarity,data=row;
    if(!rarity&&validTiers.has(row.at(-1))){rarity=row.at(-1);data=row.slice(0,-1);}
    rarity=rarity||tierByRow[index%tierByRow.length];
    const [key,name,rule,rawPower,stat2,value2]=data,id=kind+'_'+key;
    if(id==='magazine_escort')return;
    const artOf=originals[kind][index%originals[kind].length],base=PARTS[artOf];
    const [when,action]=rule.split('/');
    let power=rawPower;
    let stats=action?(stat2?[[stat2,value2]]:[]):[[when,power],...(stat2?[[stat2,value2]]:[])];
    // Only add bonus crit when condition is 'critical' (never duplicate critShot!)
    if(when==='critical'&&action!=='critShot')stats.push(['crit',.065]);
    // Merge identical stat keys so the same ability NEVER appears twice!
    const merged=new Map();
    for(const [k,v] of stats)merged.set(k,(merged.get(k)||0)+v);
    if(action==='critShot'&&merged.has('crit')){power+=merged.get('crit');merged.delete('crit');}
    stats=[...merged.entries()];
    // Trim overloaded multi-effect items and buff remaining primary effect for crisp readability!
    if(action&&stats.length>1){
      stats=stats.slice(0,1);
      power=typeof power==='number'?+(power*1.18).toFixed(3):power;
    }else if(!action&&stats.length>2){
      stats=stats.slice(0,2);
      stats[0]=[stats[0][0],+(stats[0][1]*1.18).toFixed(3)];
    }
    const grenade=kind==='launcher'||kind.startsWith('grenade');
    let tags=[...base.tags],mount=[...base.mount];
    if(kind==='barrel')tags=[index%2===1?'M28':'M20','UB-40'];
    if(kind==='muzzle')mount=['M20','M28'];
    if(kind==='magazine')tags=['20mm','20mm-S',base.tags.find(t=>t.startsWith('MAG-'))||'MAG-BOX'];
    if(kind==='casing')mount=['20mm'];
    if(kind==='stock')tags=[index%2===0?'PAD-LIGHT':'PAD-BRACED'];
    if(kind==='trigger')tags=[index%2===0?'CONTACT-HEAVY':'CONTACT-QUICK'];
    if(kind==='magazineBase')tags=[index%2===0?'LATCH-GUIDE':'LATCH-SPRING'];
    if(kind==='grenadeAmmo')tags=index%2===0?['FUSE-ELEM','GL-LINER-ELEMENT']:['FUSE-BLAST','GL-LINER-METAL'];
    if(kind==='scope'){
      mount=['TOP-VARIANT-'+key.toUpperCase()];
      tags=[['LENS-CLOSE','LENS-LONG','LENS-ELEMENT'][index%3]];
      SLOTS.scope.tags.push(mount[0]);
    }
    const part={name,short:name.replace(/ (조준경|탄두 코팅|개머리판|유탄발사기|하부 총열|보조 손잡이)$/,''),
      code:mount.join(' / '),kind,mount,tags,icon:base.icon,effect:id,variant:base.variant??0,
      artOf,finish:index+1,rarity,demerit:action&&actionDemerit[action]?{...actionDemerit[action]}:undefined,forge:{grenade,stats,when:firingWindow(when),tagWhen:when,action,power},quest:personal.get(id),element:elemental[action]};
    if(kind==='scope'||kind==='barrel')part.combatData={};
    if(kind==='stock')part.stockData={};
    if(kind==='launcher'){
      const d=base.launcherData,scale=rarity==='common'?.84:rarity==='rare'?.90:.96;
      part.launcherData={damage:Math.round(d.damage*scale),radius:Math.round(d.radius*.95),range:d.range,speed:d.speed,shots:d.shots};
    }else if(kind==='grenadeAmmo')part.launcherData={damage:[1.02,1.08,1,1.04][index%4],radius:1};
    else if(grenade)part.launcherData={};
    if(PARTS[id])throw new Error('Duplicate attachment '+id);
    part.desc=detail(part,1);
    PARTS[id]=part;COLORS[id]=part.element?IronStatus.TYPES[part.element].color:palette[rarity];
    MODULES[id]={name,short:part.short,color:COLORS[id],icon:'◇',detail:rank=>detail(part,rank)};
  }
  for(const [kind,rows] of Object.entries(families))rows.forEach((row,i)=>register(kind,row,i));
  optics.forEach(([id,name,rule,power,tier],i)=>register('scope',[id,name,rule,power],i,tier));
  function stats(model,grenade=false){
    const out={};
    for(const [slot,id] of Object.entries(model.slots)){
      const f=PARTS[id]?.forge;
      if(f?.grenade!==grenade||!f.stats.length||!model.active(slot))continue;
      const rank=model.level(id,slot);
      for(const [key,value] of f.stats)out[key]=(out[key]||0)+statAt(key,value,rank);
    }
    return out;
  }
  function matches(when,shot,hit){
    switch(when){
      case 'always':return true;
      case 'still':return shot.speed<=30;
      case 'hot':return shot.bloom>=.55;
      case 'low':return shot.remaining<=shot.capacity*.5;
      case 'cycle':return shot.cycle%5===0;
      case 'near':return (hit?.distance??shot.distance)<=205;
      case 'far':return (hit?.distance??shot.distance)>=365;
      case 'fire':return hit?.burn;
      case 'ice':return hit?.chill;
      default:return hit?.[when];
    }
  }
  function capture(model,shot,grenade=false){
    const effects=[],bonuses={};
    for(const [slot,id] of Object.entries(model.slots)){
      const part=PARTS[id],f=part?.forge;
      if(f?.grenade!==grenade||!f.action||!model.active(slot))continue;
      if(shotConditions.has(f.when)&&!matches(f.when,shot))continue;
      const rank=model.level(id,slot),power=powerAt(f,rank);
      if(shotActions.has(f.action)){
        if(matches(f.when,shot))bonuses[f.action]=(bonuses[f.action]||0)+power;
      }else effects.push({key:slot+':'+id,rank,when:f.when,action:f.action,power,color:part.color||COLORS[id]});
    }
    return {effects,bonuses,shot};
  }
  const hit=(preset,target)=>preset?.effects.filter(f=>target.kill===(f.when==='kill')&&matches(f.when,preset.shot,target))||[];
  const bonus=(effects,action)=>effects.reduce((n,f)=>n+(f.action===action?f.power:0),0);
  function gate(){
    return true;
  }
  globalThis.IronVariants={MODULES,COLORS,detail,stats,capture,hit,bonus,gate,firingWindow,actionDemerit};
})();
