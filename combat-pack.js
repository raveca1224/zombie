/* New weapon parts, companion loadouts and enemy definitions. Pure game data. */
(() => {
  'use strict';
  const {PARTS,SLOTS,statText,percent}=IronArmory, MODULES={},COLORS={};
  const barrels=[
    ['barrel_heavy','HB-28 대구경 중총열','대구경 중총열',{damage:.18,width:.58},'대구경 총열로 탄 크기와 피해를 대폭 높입니다.'],
    ['barrel_short','CQB 돌격 단축 총열','돌격 총열',{rate:.20,crit:.12},'연사와 치확이 크게 오릅니다.'],
    ['barrel_long','LR 저격 장총열','저격 총열',{damage:.16,velocity:.30},'피해와 탄속이 크게 오릅니다.'],
    ['barrel_match','MT 정밀 총열','정밀 총열',{spread:.84,crit:.18},'탄 퍼짐 감소 · 치확 대폭 증가'],
    ['barrel_vented','VT 방열 총열','방열 총열',{recovery:.20,vent:true},'과열되지 않았을 때 사격 시 냉기 · 탄 퍼짐 회복 +20%'],
    ['barrel_fluted','FL 전도 엄호 총열','전도 엄호',{crewCover:true,demerit:{damage:-.10}},'감전 적 명중 시 승무원 강화'],
    ['barrel_braked','CB 반동 제동 총열','반동 제동',{spread:.84,crit:.12},'탄 퍼짐 감소 · 치확 증가'],
    ['barrel_ceramic','HT 세라믹 총열','세라믹 총열',{hotDamage:.16},'연사 과열 시 피해 크게 증가'],
    ['barrel_cold','CBR 냉간 관통 총열','냉간 관통',{coldPierce:1,crit:.16},'관통과 치확이 증가합니다.'],
    ['barrel_lumen','LMN 전도 총열','전도 총열',{conduction:true,velocity:.12},'일정 간격마다 감전탄 발사']
  ];
  const scopes=[
    ['scope_assault','AR 돌격 배율 조준경','돌격 배율',{far:280,damage:.18,spread:.9},'원거리 피해 +18% · 탄 퍼짐 −10%'],
    ['scope_precision','LR 원거리 정밀 조준경','원거리 정밀',{far:380,damage:.25,crit:.15},'원거리 피해 +25% · 치명타 확률 +15%p'],
    ['scope_ember','TH 열점 조준경','열점 조준경',{element:'burn'},'적을 맞히면 이웃한 적에게 화상을 입힙니다.'],
    ['scope_frost','FC 빙결 파편 조준경','빙결 파편',{element:'chill'},'직격으로 처치하면 주변 적에게 냉기를 겁니다.'],
    ['scope_arc','OX 방전 탐지 조준경','방전 탐지',{element:'shock'},'적을 맞히면 근처 무작위 적을 감전시킵니다.']
  ];
  const pistolScopes={};
  for(const [kind,list] of [['barrel',barrels],['scope',scopes]])list.forEach(([id,name,short,data,description],variant)=>{
    const mount=kind==='barrel'?'M01-B':`TOP-${name.split(' ')[0]}`;
    PARTS[id]={name,short,code:(kind==='barrel'?'BARREL':'OPTIC')+' / '+id.split('_')[1].toUpperCase(),kind,mount:[mount],tags:kind==='barrel'?['M20','M28','UB-40']:[],icon:kind==='barrel'?'barrel':'optic',effect:id,variant,combatData:data,demerit:data.demerit,element:data.element,desc:description};
    COLORS[id]=kind==='barrel'?'#b9c7d0':data.element?IronStatus.TYPES[data.element].color:'#9cced9';
    MODULES[id]={name,short,icon:kind==='barrel'?'═':'⌖',color:COLORS[id],child:false,desc:PARTS[id].desc,detail:(rank,weapon)=>partDetail(id,rank,weapon)};
  });
  SLOTS.scope={name:'소총 조준경',code:'19',parent:null,kinds:['scope'],tags:scopes.flatMap(([id])=>PARTS[id].mount),depth:0,branch:'weapon'};
  const combatData=(id,weapon)=>(weapon==='pistol'?pistolScopes[id]:null)||PARTS[id].combatData;
  function partDetail(id,rank=1,weapon){
    const d=combatData(id,weapon),r=Math.max(1,Math.min(5,rank)),values=[];
    if(d.element&&PARTS[id].kind==='scope'){
      return globalThis.IronStatusLoadouts?.MODULES[id]?.detail(r)||`${PARTS[id].desc} ${statText('상태이상 효과',.1*r)}`;
    }
    if(d.crewCover)return `감전 적 명중 시 승무원 위력 +${percent(.23*r)} · 범위 +${percent(.15*r)} · ${IronArmory.demeritText(d.demerit)}`;
    if(d.damage){
      const label=d.near&&d.far?'근·원거리 피해':d.near?'근거리 피해':d.far?'원거리 피해':'피해';
      values.push(statText(label,d.damage*r));
    }
    for(const [key,label] of [['rate','연사'],['velocity','탄속'],['crit','치확'],['recovery','탄 퍼짐 회복'],['width','탄 크기']]){
      if(d[key])values.push(statText(label,key==='width'?IronArmory.bulletWidth(d[key],r):d[key]*r));
    }
    if(d.spread)values.push(statText('탄 퍼짐',d.spread**r-1));
    if(d.vent)values.unshift(`과열되지 않았을 때 사격 시 ${IronStatus.describe('chill',.8+.35*r,.42)}`);
    if(d.recoil)values.push(statText('반동',-d.recoil*r));
    if(d.hotDamage)values.push(statText('연사 과열 시 피해',d.hotDamage*r));
    if(d.coldPierce)values.push(`관통 +${d.coldPierce*r}`);
    if(d.conduction)values.push(`${Math.max(2,7-r)}발마다 ${IronStatus.describe('shock',.28+.12*r)}`);
    return values.join(' · ');
  }
  function barrelStats(model){
    if(!model.active('barrel'))return {damage:1,rate:1,velocity:1,spread:1,recovery:1,crit:0,width:0};
    const id=model.slots.barrel,p=PARTS[id],d=p.combatData||{},r=model.level(id,'barrel');
    return {
      damage:d.damage?1+d.damage*r:p.damage||1,rate:d.rate?Math.max(.45,1+d.rate*r):p.rate||1,
      velocity:1+(d.velocity||0)*r,spread:(d.spread||1)**r,recovery:1+(d.recovery||0)*r,crit:(d.crit||0)*r,
      width:IronArmory.bulletWidth(d.width||0,r),
      recoil:Math.max(.2,1-(d.recoil||0)*r),hotDamage:(d.hotDamage||0)*r,coldPierce:(d.coldPierce||0)*r,conduction:d.conduction?r:0
    };
  }
  function scopeStats(model){
    if(!model.active('scope'))return {near:0,far:0,damage:0,spread:1,recovery:1,crit:0};
    const id=model.slots.scope,d=combatData(id,model.weapon),r=model.level(id,'scope');
    return {near:d.near||0,far:d.far||0,damage:(d.damage||0)*r,spread:(d.spread||1)**r,
      recovery:1+(d.recovery||0)*r,crit:(d.crit||0)*r,width:IronArmory.bulletWidth(d.width||0,r),velocity:1+(d.velocity||0)*r};
  }
  const hitMultiplier=(scope,distance)=>1+(scope&&((scope.near&&distance<=scope.near)||(scope.far&&distance>=scope.far))?scope.damage:0);
  const ENEMIES={
    walker:[12,24,55],runner:[9.7,14,109],roller:[11.5,1,172],brute:[18,145,33],shambler:[13.2,48,50],beast:[14,38,116],splitter:[14,82,48],crawler:[11,35,81],bomber:[13,36,72],
    raider:[24,220,176],
    raider_mule:[27,440,98],
    raider_truck:[36,480,186],
    raider_tank:[42,640,72],
    raider_hunter:[24,220,176],
    raider_squad:[25,245,170],
    sniper:[12.5,36,38],sniper2:[14,72,33],sniper3:[15.5,135,29],sniper4:[17.2,230,24]
  };
  const RAIDER={
    name:'레이더',range:460,fireCooldown:2.1,burstCount:3,burstGap:.13,
    projSpeed:460,projRadius:6.2,damage:10,boostCooldown:5.2,boostDur:1.35,boostMult:1.45,maxActive:5
  };
  const RAIDER_TYPES={
    raider_mule:{
      id:'raider_mule',tier:1,name:'수송 레이더',badge:'💰 수송 레이더',color:'#ffd24c',
      role:'flee',maxActive:1,panicCooldown:6.5,panicDur:.95,panicMult:1.32
    },
    raider_truck:{
      id:'raider_truck',tier:2,name:'몬스터 트럭',badge:'🔥 몬스터 트럭',color:'#ff5842',
      role:'ram',maxActive:1,chargeRange:460,windup:.72,chargeDur:1.0,chargeMult:1.72,recover:.85,cooldown:3.4,ramDamage:28
    },
    raider_tank:{
      id:'raider_tank',tier:2,name:'레이더 탱크',badge:'🎯 레이더 탱크',color:'#ff9238',
      role:'cannon',maxActive:1,range:740,minRange:220,aimTime:1.95,lockTime:.44,cooldown:3.2,projSpeed:790,projRadius:14,damage:32
    },
    raider_hunter:{
      id:'raider_hunter',tier:3,name:'사냥 레이더',badge:'🔫 사냥 레이더',color:'#58d6b8',
      role:'hunt',maxActive:2,range:440,fireCooldown:1.45,burstCount:3,burstGap:.12,projSpeed:500,zombieDmg:48
    },
    raider_squad:{
      id:'raider_squad',tier:2,name:'레이더 스쿼드',badge:'⚔ 레이더 스쿼드',color:'#ff4c70',
      role:'squad',maxActive:3,squadSize:3,range:470,fireCooldown:1.65,burstCount:3,burstGap:.11,projSpeed:500,damage:8.5,zombieDmg:44
    }
  };
  const isRaider=kind=>kind==='raider'||Object.hasOwn(RAIDER_TYPES,kind);
  function chooseRaiderArchetype(threat=0,roll=Math.random()){
    // Pattern 2 (Monster Truck / Tank) climbs with loot threat; Raider Squad (3-car team), Mule & Hunter mix in!
    const p2=Math.max(.08,Math.min(.54,.10+threat*.44));
    const pSquad=.22;
    const p1=.16;
    if(roll<p2){
      const sub=roll/p2;
      return sub<.52?'raider_truck':'raider_tank';
    }
    if(roll<p2+pSquad)return 'raider_squad';
    if(roll<p2+pSquad+p1)return 'raider_mule';
    return 'raider_hunter';
  }
  const SNIPERS={
    sniper:{tier:1,name:'스포어 저격수',aimTime:2.80,lockTime:.35,cooldown:2.5,damage:10,projSpeed:600,range:560,projRadius:7.2},
    sniper2:{tier:2,name:'장갑 사수',aimTime:2.25,lockTime:.30,cooldown:2.2,damage:15,projSpeed:680,range:620,projRadius:8.4},
    sniper3:{tier:3,name:'광학 포병',aimTime:1.75,lockTime:.26,cooldown:1.95,damage:21,projSpeed:760,range:680,projRadius:9.6},
    sniper4:{tier:4,name:'심연의 선고자',aimTime:1.32,lockTime:.23,cooldown:1.68,damage:28,projSpeed:840,range:750,projRadius:11.0}
  };
  function chooseSniperTier(time,roll){
    const t=Math.max(0,time),r=Math.max(0,Math.min(.9999,roll));
    if(t<240)return 'sniper';
    if(t<360)return r<(t-240)/120?'sniper2':'sniper';
    if(t<540)return 'sniper2';
    if(t<660)return r<(t-540)/120?'sniper3':'sniper2';
    if(t<840)return 'sniper3';
    if(t<960)return r<(t-840)/120?'sniper4':'sniper3';
    return 'sniper4';
  }
  function chooseNormalZombie(time,nr){
    // Normal horde: runner (fast normal) + walker -> shambler (0% at 0:00 -> 100% shambler at 10:00+!)
    const t=Math.max(0,time);
    const runnerShare=t<8?0:.22;
    if(nr<runnerShare)return 'runner';
    const u=(nr-runnerShare)/Math.max(.001,1-runnerShare);
    const shamblerRate=Math.min(1,t/600);
    return u<shamblerRate?'shambler':'walker';
  }
  function chooseEnemy(time,roll){
    // Keep special zombies at ~10% relative to normal zombies (~8% here + ~1.2% elite = ~9.1% special vs ~90.9% normal!)
    if(time<40){
      if(roll<.03)return chooseSniperTier(time,roll/.03);
      if(time>=24&&roll<.06)return 'beast';
      const nr=(roll-(time>=24?.06:.03))/(time>=24?.94:.97);
      return chooseNormalZombie(time,nr);
    }
    const specialChance=.08;
    if(roll<specialChance){
      const specials=['sniper','roller','beast'];
      if(time>=45)specials.push('raider');
      if(time>=95)specials.push('splitter');
      if(time>=110)specials.push('brute');
      if(time>=130)specials.push('bomber');
      const scaled=(roll/specialChance)*specials.length;
      const idx=Math.min(specials.length-1,Math.floor(scaled));
      const pick=specials[idx];
      if(pick==='raider'){
        // Halve normal-wave raider spawn frequency (50% chance to convert to regular zombie)
        const frac=scaled-idx;
        return frac<.5?'raider':chooseNormalZombie(time,(frac-.5)*2);
      }
      return pick==='sniper'?chooseSniperTier(time,scaled-idx):pick;
    }
    const nr=(roll-specialChance)/(1-specialChance);
    return chooseNormalZombie(time,nr);
  }
  function companionPose(vehicle,side){if(globalThis.IronCrew)return IronCrew.pose(vehicle,side===-1?'rearLeft':'rearRight');const h=vehicle.hull;return {x:vehicle.x-27*Math.cos(h)-side*18*Math.sin(h),y:vehicle.y-27*Math.sin(h)+side*18*Math.cos(h)};}
  globalThis.IronCombat={MODULES,COLORS,barrels,scopes,partDetail,barrelStats,scopeStats,hitMultiplier,ENEMIES,SNIPERS,RAIDER,RAIDER_TYPES,isRaider,chooseRaiderArchetype,chooseSniperTier,chooseEnemy,companionPose};
})();
