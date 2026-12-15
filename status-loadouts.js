/* Ailment sources, damage bonuses and attacks that require a single ailment. */
(() => {
  'use strict';
  const {PARTS,statText,percent,number,signed,demeritText}=IronArmory,{TYPES,has,affected,apply}=IronStatus;
  const MODULES={},COLORS={};
  const elements=Object.keys(TYPES);
  const title={burn:'화상',chill:'냉기',shock:'감전',random:'무작위 상태이상',cycle:'화상·냉기·감전'};
  const catalog=[
    ['muzzle_cinders','CS 불씨 분사 소염기','rare','multi','burn',{mode:'splash',extra:1,radius:102,power:.085,demerit:{damage:-.07}}],
    ['grip_sleet','SL 진눈깨비 손잡이','rare','grip_guard','chill',{mode:'burst',extra:0,radius:105,power:.33,demerit:{rate:-.07}}],
    ['triggerContact_field','ES 정전 방출 접점','rare','contact_arc','shock',{mode:'scatter',extra:0,radius:350,demerit:{damage:-.08}}],
    ['stockPad_icefield','IS 한랭 신호 패드','rare','pad_frost','chill',{mode:'scatter',extra:1,radius:430,power:.32,demerit:{damage:-.08}}],
    ['casing_thermite','TM 축열 탄피','rare','bounce','burn',{mode:'direct',power:.13,hot:true}],
    ['grenadeBarrel_staticrim','SR 외곽 방전 총열','rare','gl_tube_long','shock',{mode:'edge'}],
    ['baseLatch_foundry','FO 용광로 급탄 래치','epic','latch_heat','burn',{mode:'scatter',extra:2,radius:420,power:.22,event:'reload',demerit:{reload:.08}}],
    ['propellant_permafrost','PF 저온 팽창 장약','epic','power','chill',{mode:'direct',every:4,power:.41,bonus:.14}],
    ['trigger_staticguard','SG 낙뢰 격발기','epic','trigger_early','shock',{mode:'splash',extra:2,radius:175,event:'kill',demerit:{rate:-.07}}],
    ['grenadeFuse_cryoseed','CR 서리꽃 신관','epic','fuse_frost','chill',{mode:'field',event:'burst',power:.42}],
    ['grenadeChamber_hail','HL 우박 관제 약실','epic','gl_chamber_punch','random',{mode:'scatter',event:'burst',extra:3,radius:460}],
    ['primer_tricolour','TC 삼상 점화 뇌관','legendary','chain','cycle',{mode:'direct',power:.21}],
    ['muzzle_aurora','AU 극광 분산 소염기','legendary','multi','random',{mode:'burst',extra:3,radius:185,demerit:{damage:-.10}}],
    ['grenadeLiner_storm','ST 폭풍 분할 코팅','legendary','gl_liner_arc','cycle',{mode:'sectors'}]
  ];
  const revised={
    scope_pursuit:['chill',{mode:'direct',every:4,power:.33,maxRange:260}],
    scope_ember:['burn',{mode:'splash',extra:0,radius:110,power:.14,demerit:{damage:-.07}}],
    scope_frost:['chill',{mode:'burst',extra:0,radius:140,power:.42,event:'kill',demerit:{damage:-.07}}],
    scope_arc:['shock',{mode:'scatter',extra:2,radius:425,demerit:{damage:-.08}}],
    lens_frost:['chill',{mode:'bonus',distance:330,power:.25}],
    mag_phase:['chill',{mode:'splash',radius:108,extra:0,power:.38,low:true,demerit:{damage:-.07}}],
    gl_liner_arc:['shock',{mode:'center'}]
  };
  const offense=[
    ['control_thunderrod','TR 뇌우 피뢰기','legendary','rapid','shock','storm',{damage:-.10}],
    ['casing_cinderwake','CW 잔불 탄피','epic','bounce','burn','death',{spread:.10}],
    ['propellant_icespike','IS 빙정 장약','rare','ramp','chill','ice',{rate:-.08}],
    ['triggerContact_backdraft','BD 역화 접점','epic','contact_heat','burn','reload',{reload:.08}]
  ];
  function offenseStats(kind,rank){
    if(kind==='death')return {radius:88+20*rank,life:2.55+.5*rank,burn:.14+.045*rank,ground:.24+.10*rank};
    if(kind==='storm')return {every:5,count:5+Math.max(0,rank-3),damage:1.2+.45*rank};
    if(kind==='ice')return {every:4,radius:510,count:rank+2,damage:.55+.24*rank};
    return {radius:430,count:rank+2,damage:.75+.46*rank};
  }
  function offenseDetail(kind,rank,demerit){
    const s=offenseStats(kind,rank),dm=demeritText(demerit);
    if(kind==='death')return `화상 적 처치 시 불바닥 ${number(s.life)}초 (반경 ${s.radius} · ${percent(s.ground)}) · ${dm}`;
    const lead=kind==='storm'?`${s.every}발마다 감전 5명+ 시 낙뢰`:kind==='ice'?`${s.every}발마다 주변 냉기 적 ${s.count}명 빙정`:`재장전 시 주변 화상 적 ${s.count}명 폭격`;
    return `${lead} (피해 ${percent(s.damage)}) · ${dm}`;
  }
  const offenseSlots={shot:['control','controlForward','ammoPowder'],death:['ammoCase'],reload:['triggerContact']};
  const getType=(type,index)=>type==='random'?elements[Math.floor(Math.random()*elements.length)]:
    type==='cycle'?elements[((index%elements.length)+elements.length)%elements.length]:type;
  const interval=(rule,rank)=>Math.max(2,rule.every-rank+1);
  function values(type,rule,rank){
    if(type==='burn')return {seconds:3,power:(rule.power||.14)+.045*(rank-1)};
    if(type==='chill')return {seconds:2.1+.24*rank,power:Math.min(.80,(rule.power||.31)+.085*(rank-1))};
    return {seconds:Math.min(1.25,.36+.17*(rank-1)),power:0};
  }
  function describe(rule,rank){
    const {mode,type,power,distance,maxRange,hot,low,every,event,extra}=rule;
    const count=rank+(extra||0),name=title[type]||'상태이상';
    const describeStatus=element=>{
      const a=values(element,rule,rank);
      return IronStatus.describe(element,a.seconds,a.power,rule.grenade?'유탄 피해':'직격 피해');
    };
    const status=elements.includes(type)?describeStatus(type):elements.map(describeStatus).join(' / ');
    const bonus=rule.bonus?statText(name+' 상태의 적에게 주는 피해',rule.bonus*rank):'';
    if(mode==='bonus')return statText((distance?'원거리 ':'')+name+' 적 피해',power*rank);
    if(mode==='edge'||mode==='center')return `유탄 ${mode==='edge'?'외곽':'중심'} · ${status}`;
    if(mode==='field')return `유탄 냉기 장판 ${number(2.1+.45*rank)}초 (감속 ${percent(Math.min(.82,power+.075*(rank-1)))})`;
    if(mode==='sectors')return `유탄 3구역 원소 폭발 (${status})`;
    const lead=event==='reload'?'재장전 시':event==='kill'?'처치 시':
      event==='burst'?'유탄 폭발 시':low?'잔탄 절반 이하':'명중 시';
    const random=type==='random'?'무작위 상태이상 ':'';
    const dm=demeritText(rule.demerit);
    if(mode==='scatter')return [`${lead} 무작위 ${count}명 (반경 ${rule.radius}) · ${random}${status}`,dm].filter(Boolean).join(' · ');
    if(mode==='splash'||mode==='burst'){
      return [`${lead} 주변 ${count}명 (반경 ${rule.radius}) · ${random}${status}`,dm].filter(Boolean).join(' · ');
    }
    const condition=[hot?'과열 시':'',every?`${interval(rule,rank)}발마다`:'',maxRange?'근거리':''].filter(Boolean);
    const direct=type==='cycle'?'순환 적용':'명중 시';
    return [...condition,direct,status,bonus,dm].filter(Boolean).join(' · ');
  }
  function register(id,type,rule){
    const part=PARTS[id],color=TYPES[type]?.color||'#e4d4f3';
    const ailment={...rule,type,grenade:part.kind==='launcher'||part.kind.startsWith('grenade')};
    const detail=rank=>[
      describe(ailment,rank),
      part.capacityStep?`탄창 용량 ${signed(part.capacityStep*rank,'발')}`:'',
      part.reloadStep?statText('재장전 시간',part.reloadStep*rank):''
    ].filter(Boolean).join(' · ');
    part.ailment=ailment;
    part.element=type;
    if(rule.demerit)part.demerit={...rule.demerit};
    part.desc=detail(1);
    COLORS[id]=color;
    MODULES[id]={name:part.name,short:part.short,icon:'◇',color,detail};
  }
  function setPart(id,name,rarity,artOf){
    const art=PARTS[artOf],{kind,mount,tags,icon,variant}=art;
    const short=name.slice(3),code=mount.join(' / ');
    const part=PARTS[id]={name,short,code,kind,mount:[...mount],tags:[...tags],icon,variant,artOf,rarity,effect:id};
    if(kind==='stock')part.stockData={};
    if(kind.startsWith('grenade'))part.launcherData={};
    return part;
  }
  for(const [id,name,rarity,artOf,type,rule] of catalog){
    setPart(id,name,rarity,artOf);
    register(id,type,rule);
  }
  for(const [id,[type,rule]] of Object.entries(revised))register(id,type,rule);
  for(const [id,name,rarity,artOf,type,statusOffense,demerit] of offense){
    const part=setPart(id,name,rarity,artOf),color=TYPES[type].color;
    const detail=rank=>offenseDetail(statusOffense,rank,demerit);
    Object.assign(part,{element:type,statusOffense,demerit,desc:detail(1)});
    COLORS[id]=color;
    MODULES[id]={name,short:part.short,color,icon:'✦',detail};
  }
  function activeOffense(model,event){
    return offenseSlots[event].flatMap(slot=>{
      const id=model.slots[slot],part=PARTS[id];
      return part?.statusOffense&&model.active(slot)?[{slot,kind:part.statusOffense,rank:model.level(id,slot)}]:[];
    });
  }
  function capture(model,shot,grenade=false,event='impact'){
    return Object.entries(model.slots).flatMap(([slot,id])=>{
      const rule=PARTS[id]?.ailment;
      if(!rule||rule.grenade!==grenade||!model.active(slot)||(rule.event==='reload'?'reload':'impact')!==event)return [];
      const rank=model.level(id,slot);
      if(rule.hot&&shot.bloom<.55||rule.low&&shot.remaining>shot.capacity*.5)return [];
      if(rule.every&&shot.cycle%interval(rule,rank)!==0){
        return rule.bonus?[{slot,ammo:true,...rule,power:rule.bonus,mode:'bonus',rank}]:[];
      }
      const ammo=['ammoHead','ammoCase','ammoPowder','ammoPrimer'].includes(slot);
      return [{slot,rank,ammo,...rule,type:rule.type==='cycle'&&rule.mode==='direct'?getType('cycle',shot.cycle-1):rule.type}];
    });
  }
  function multiplier(rules,enemy,distance){
    let bonus=0;
    for(const rule of rules){
      const amount=rule.mode==='bonus'?rule.power:rule.bonus;
      if(amount&&(!rule.distance||distance>=rule.distance)&&(rule.type==='any'?affected(enemy):has(enemy,rule.type)))bonus+=amount*rule.rank;
    }
    return 1+bonus;
  }
  function effect(target,type,rule,damage){
    const a=values(type,rule,rule.rank);
    apply(target,type,a.seconds,type==='burn'?a.power*damage:a.power);
  }
  function near(api,center,radius,exclude){
    return api.nearby(center.x,center.y,radius+70).filter(e=>e!==exclude&&!e.dead&&Math.hypot(e.x-center.x,e.y-center.y)<=radius+e.r);
  }
  function impact(rules,{target,center=target,damage,distance=0,radius=0,rim=false,kill=false,event='hit',now},api,ready){
    for(const rule of rules){
      const {mode,type,rank}=rule;
      if(mode==='bonus'||(rule.event||'hit')!==event||rule.maxRange&&distance>rule.maxRange)continue;
      if(['direct','edge','center','sectors'].includes(mode)){
        if(!target||target.dead||mode==='edge'&&!rim||mode==='center'&&rim)continue;
        const angle=Math.atan2(target.y-center.y,target.x-center.x);
        const sector=Math.min(2,Math.floor((angle+Math.PI)/(2*Math.PI/3)));
        effect(target,getType(type,sector),rule,damage);
        continue;
      }
      if(mode==='field'){
        api.frost(center,radius*.85,2.1+.45*rank,rule.power+.075*(rank-1));
        continue;
      }
      const pool=near(api,center,rule.radius,target),targets=[];
      if(mode==='burst'&&!kill&&target&&!target.dead)targets.push(target);
      if(mode!=='scatter')pool.sort((a,b)=>(a.x-center.x)**2+(a.y-center.y)**2-(b.x-center.x)**2-(b.y-center.y)**2);
      const count=(rule.extra||0)+rank,element=getType(type,0);
      while(pool.length&&targets.length<(mode==='burst'&&!kill?count+1:count)){
        const index=mode==='scatter'?Math.floor(Math.random()*pool.length):0;
        targets.push(pool.splice(index,1)[0]);
      }
      if(!targets.length)continue;
      api.ring(center.x,center.y,rule.radius,TYPES[element].color);
      for(const enemy of targets){
        effect(enemy,element,rule,damage);
        if(enemy!==target)api.link(center,enemy,TYPES[element].color);
      }
    }
  }
  globalThis.IronStatusLoadouts={MODULES,COLORS,capture,multiplier,impact,activeOffense,offenseStats};
})();
