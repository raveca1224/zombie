/* New weapon parts, companion loadouts and enemy definitions. Pure game data. */
(() => {
  'use strict';
  const {PARTS,SLOTS,statText,percent}=IronArmory, MODULES={},COLORS={};
  const barrels=[
    ['barrel_heavy','HB-28 대구경 중총열','대구경 중총열',{damage:.14,width:.52,rate:-.04},'대구경 총열로 탄환 크기와 피해를 대폭 높입니다.'],
    ['barrel_short','CQB 돌격 단축 총열','돌격 총열',{rate:.16,crit:.08,spread:1.07},'연사와 치명타 확률이 크게 오릅니다.'],
    ['barrel_long','LR 저격 장총열','저격 총열',{damage:.10,velocity:.24,crit:.08},'탄속, 피해, 치명타 확률이 함께 오릅니다.'],
    ['barrel_match','MT 정밀 총열','정밀 총열',{spread:.86,crit:.16},'탄 퍼짐 감소 · 치명타 확률 대폭 증가'],
    ['barrel_vented','VT 방열 총열','방열 총열',{recovery:.16,vent:true},'과열 후 식히면 다음 사격에 둔화 · 집탄 회복 +16%'],
    ['barrel_fluted','FL 전도 엄호 총열','전도 엄호',{crewCover:true,demerit:{damage:-.10}},'감전 적 명중 시 뒷좌석 지원 강화'],
    ['barrel_braked','CB 반동 제동 총열','반동 제동',{spread:.88,recoil:.14,crit:.07},'제동 포트로 반동·분산을 줄이고 치명타 확률을 높입니다.'],
    ['barrel_ceramic','HT 세라믹 총열','세라믹 총열',{hotDamage:.12},'높은 열을 버텨 연사로 분산이 쌓일 때 피해가 오릅니다.'],
    ['barrel_cold','CBR 냉간 관통 총열','냉간 관통',{coldPierce:1,crit:.15},'탄환 관통과 치명타 확률이 증가합니다.'],
    ['barrel_lumen','LMN 전도 총열','전도 총열',{conduction:true,velocity:.08},'일정한 격발 간격마다 감전탄을 발사합니다.']
  ];
  const scopes=[
    ['scope_reflex','RX 근접 반사 조준경','근접 반사',{near:220,damage:.16,spread:.85},'근거리 피해 +16% · 탄 퍼짐 −15%'],
    ['scope_holo','HX 근접 홀로 조준경','근접 홀로',{near:180,damage:.2,crit:.15},'근거리 피해 +20% · 치명타 확률 +15%p'],
    ['scope_assault','AR 돌격 배율 조준경','돌격 배율',{far:280,damage:.18,spread:.9},'원거리 피해 +18% · 탄 퍼짐 −10%'],
    ['scope_precision','LR 원거리 정밀 조준경','원거리 정밀',{far:380,damage:.25,crit:.15},'원거리 피해 +25% · 치명타 확률 +15%p'],
    ['scope_dual','DV 이중 거리 조준경','이중 거리',{near:160,far:400,damage:.14,recovery:.15},'근거리·원거리 피해 +14% · 집탄 회복 +15%'],
    ['scope_pursuit','TX 서리 반사 조준경','서리 반사',{element:'chill'},'근거리에서 일정 격발마다 냉기를 겁니다.'],
    ['scope_ember','TH 열점 조준경','열점 조준경',{element:'burn'},'적을 맞히면 이웃한 적에게 화상을 입힙니다.'],
    ['scope_frost','FC 빙결 파편 조준경','빙결 파편',{element:'chill'},'직격으로 처치하면 주변 적에게 냉기를 겁니다.'],
    ['scope_arc','OX 방전 탐지 조준경','방전 탐지',{element:'shock'},'적을 맞히면 근처 무작위 적을 감전시킵니다.']
  ];
  const pistolScopes={
    scope_reflex:{near:220,damage:.16,width:.45},
    scope_dual:{near:160,far:400,damage:.14,velocity:.14,width:.32}
  };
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
    if(d.crewCover)return `감전 적 명중 시 뒷좌석 위력 +${percent(.23*r)} · 범위 +${percent(.15*r)} · ${IronArmory.demeritText(d.demerit)}`;
    if(d.damage){
      const label=d.near&&d.far?'근·원거리 피해':d.near?'근거리 피해':d.far?'원거리 피해':'피해';
      values.push(statText(label,d.damage*r));
    }
    for(const [key,label] of [['rate','연사'],['velocity','탄속'],['crit','치명타 확률'],['recovery','집탄 회복'],['width','탄환 크기']]){
      if(d[key])values.push(statText(label,key==='width'?IronArmory.bulletWidth(d[key],r):d[key]*r));
    }
    if(d.spread)values.push(statText('탄 퍼짐',d.spread**r-1));
    if(d.vent)values.unshift(`저열 사격 시 ${IronStatus.describe('chill',.8+.35*r,.42)}`);
    if(d.recoil)values.push(statText('반동',-d.recoil*r));
    if(d.hotDamage)values.push(statText('과열 시 피해',d.hotDamage*r));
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
  const ENEMIES={walker:[12,24,73],runner:[9.7,13,145],roller:[11.5,1,228],brute:[18,145,43],shambler:[12,48,62],beast:[14,38,155],splitter:[14,82,64],crawler:[11,35,108],bomber:[13,36,96]};
  function chooseEnemy(time,roll){
    if(time<40)return time>=24&&roll<.16?'beast':time>=8&&roll>=.82?'runner':'walker';
    if(time>=130&&roll<.11)return 'bomber';
    if(time>=95&&roll>=.11&&roll<.23)return 'splitter';
    if(roll>=.23&&roll<.35)return 'roller';
    if(roll>=.35&&roll<.47)return 'beast';
    if(time>=110&&roll>=.47&&roll<.59)return 'brute';
    if(time>=65&&roll>=.59&&roll<.71)return 'shambler';
    return roll>=.85?'runner':'walker';
  }
  function companionPose(vehicle,side){if(globalThis.IronCrew)return IronCrew.pose(vehicle,side===-1?'rearLeft':'rearRight');const h=vehicle.hull;return {x:vehicle.x-27*Math.cos(h)-side*18*Math.sin(h),y:vehicle.y-27*Math.sin(h)+side*18*Math.cos(h)};}
  globalThis.IronCombat={MODULES,COLORS,barrels,scopes,partDetail,barrelStats,scopeStats,hitMultiplier,ENEMIES,chooseEnemy,companionPose};
})();
