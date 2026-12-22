/* Underbarrel launchers and their ammunition, tubes and sights. */
(() => {
  'use strict';
  const {PARTS,SLOTS,statText,number,percent}=IronArmory;
  const WORLD_UNITS_PER_METRE=16,BASE_VELOCITY_MPS=76;
  const BLAST_DAMAGE=3,BLAST_RADIUS=2,PROJECTILE_RADIUS=10;
  const AMMO_DAMAGE=[1,2.2,3.6,5.2,7.0];
  const ammoDamage=(part,rank)=>part.damage*AMMO_DAMAGE[Math.max(1,Math.min(5,rank))-1];
  const groups={
    launcher:[
      ['gl_service','GL-40 다목적 발사기','다목적','GL-40 / SERVICE',{damage:80,radius:85,speed:76*WORLD_UNITS_PER_METRE,range:720},'기본 80 피해 · 폭발 반경 85 · 재사용 3초.'],
      ['gl_compact','GL-C 단축 발사기','단축형','GL-C / COMPACT',{damage:68,radius:75,speed:80*WORLD_UNITS_PER_METRE,range:620},'탄속 80m/s · 68 피해 · 폭발 반경 75.'],
      ['gl_heavy','GL-H 중형 발사기','중형','GL-H / HEAVY',{damage:110,radius:105,speed:70*WORLD_UNITS_PER_METRE,range:680,heavy:true},'넓은 폭발 범위'],
      ['gl_twin','GL-T 쌍열 발사기','쌍열','GL-T / TWIN',{damage:55,radius:70,speed:76*WORLD_UNITS_PER_METRE,range:650,shots:2},'한 번에 유탄 2발 · 발당 55 피해 · 반경 70.'],
      ['gl_modular','GL-M 모듈 발사기','모듈형','GL-M / MODULAR',{damage:108,radius:88,speed:78*WORLD_UNITS_PER_METRE,range:720,heavy:true},'폭발 피해 증가']
    ],
    grenadeAmmo:[
      ['gl_he','40-HE 고폭 유탄','고폭','40-HE / FRAGMENT',{damage:1.25,radius:1.15},'유탄 피해 +25% · 폭발 반경 +15%.'],
      ['gl_hedp','40-HEDP 고압 성형 유탄','성형','40-HEDP / PRESSURE',{damage:1.6,radius:1,boss:1.35,heavy:true},'유탄 피해가 크게 늘고, 강한 적에게 추가 피해를 줍니다.'],
      ['gl_incendiary','40-INC 소이 유탄','소이','40-INC / INCENDIARY',{damage:.8,radius:1.1,burn:.25},'직격 피해 −20% · 3초간 초당 유탄 피해의 25% 화상.'],
      ['gl_cryo','40-CR 냉기 유탄','냉기','40-CR / CRYOGENIC',{damage:.75,radius:1.1,slow:.45},'피해 −25% · 2.5초간 이동 속도 45% 감소.'],
      ['gl_emp','40-EMP 감전 유탄','감전','40-EMP / PULSE',{damage:.9,radius:1,stun:.4},'피해 −10% · 범위 내 적 0.4초 감전. 보스 지속 시간 25%.']
    ],
    grenadeBarrel:[
      ['gl_tube_short','UB-S 단축 총열','단축 총열','UB-S / SHORT',{speed:.25,range:-.12},'탄속 +25% · 사거리 −12%.'],
      ['gl_tube_long','UB-L 가압 총열','가압 총열','UB-L / PRESSURE',{speed:.15,damage:.30},'유탄 피해와 탄속이 증가합니다.'],
      ['gl_tube_wide','UB-W 파편 확산 총열','파편 총열','UB-W / WIDE',{radius:.14,shrapnel:4},'유탄 폭발 시 사방 파편 사출 · 폭발 반경 증가.'],
      ['gl_tube_heavy','UB-H 공명 연쇄 총열','공명 총열','UB-H / REINFORCED',{damage:.12,aftershock:.52,heavy:true},'유탄 폭발 0.32초 후 2차 공명 폭발. 중형·모듈형 발사기 필요.'],
      ['gl_tube_vented','UB-V 냉각 총열','냉각 총열','UB-V / VENTED',{cooldown:-.15},'유탄 재사용 대기시간 −15%.']
    ],
    grenadeSight:[
      ['gl_sight_reflex','GS-R 반사 조준기','반사식','GS-R / REFLEX',{spread:.55},'유탄 발사각 오차를 45% 줄입니다.'],
      ['gl_sight_holo','GS-H 홀로 조준기','홀로식','GS-H / HOLO',{assist:.045},'발사 시 조준 방향 근처 적에게 각도를 보정합니다.'],
      ['gl_sight_range','GS-L 탄착 보정 조준기','탄착 보정','GS-L / IMPACT',{damage:.20},'유탄 피해가 증가합니다. 유탄이 날아갈 경로를 표시합니다.'],
      ['gl_sight_thermal','GS-T 열원 조준기','열원 조준','GS-T / THERMAL',{burnAddon:.09},'폭발 범위 내 적에게 3초 동안 화상 피해를 더합니다.'],
      ['gl_sight_ballistic','GS-B 탄도 계산 조준기','탄도 계산','GS-B / BALLISTIC',{speed:.12,assist:.025},'탄속 +12% · 작은 각도 안에서 적의 이동을 예측해 발사각을 보정합니다.']
    ]
  };
  const MODULES={},COLORS={},baseColors={launcher:'#e1b17c',grenadeAmmo:'#d4c18a',grenadeBarrel:'#9bbbc7',grenadeSight:'#a0d5d1'};
  for(const [kind,items] of Object.entries(groups))items.forEach(([id,name,short,code,data,desc],index)=>{
    const tags=kind==='launcher'?['GL-40','GL-TUBE','GL-SIGHT',...(data.heavy?['GL-PRESSURE','GL-HEAVY']:[])]:[];
    const mount=kind==='launcher'?['UB-40']:kind==='grenadeAmmo'?[data.heavy?'GL-PRESSURE':'GL-40']:kind==='grenadeBarrel'?[data.heavy?'GL-HEAVY':'GL-TUBE']:['GL-SIGHT'];
    PARTS[id]={name,short,code,kind,mount,tags,icon:kind==='grenadeSight'?'optic':kind==='grenadeAmmo'?'payload':'barrel',effect:id,desc,launcherData:data,variant:index};
    COLORS[id]=baseColors[kind];
    MODULES[id]={name,short,icon:kind==='launcher'?'▰':kind==='grenadeAmmo'?'✹':kind==='grenadeBarrel'?'═':'⌖',desc,child:kind!=='launcher',color:baseColors[kind],detail:rank=>detail(id,rank)};
  });
  const fittings={
    grenadeChamber:{
      name:'유탄 약실 모듈',code:'26',parent:'underbarrel',depth:2,
      mounts:{
        'GL-BOOST':['gl_service','gl_heavy','gl_modular'],
        'GL-HIT':['gl_compact','gl_twin','gl_modular']
      },
      parts:[
        ['gl_chamber_boost','BC 파편 폭포 약실','파편 약실','GL-BOOST','#f4b47e',{damage:.14,shrapnel:5}],
        ['gl_chamber_punch','IC 분열 자탄 약실','분열 자탄','GL-HIT','#edc795',{directBonus:.32,splitCluster:3}]
      ]
    },
    grenadeCollar:{
      name:'유탄 총구 링',code:'27',parent:'grenadeBarrel',depth:3,
      mounts:{
        'GL-WIDE':['gl_tube_long','gl_tube_wide','gl_tube_heavy'],
        'GL-DRAW':['gl_tube_short','gl_tube_wide','gl_tube_vented']
      },
      parts:[
        ['gl_collar_wide','WR 흡인 파편 링','흡인 파편','GL-WIDE','#ffd488',{radius:.14,pull:30,shrapnel:3}],
        ['gl_collar_vortex','VX 중력 공명 링','중력 공명','GL-DRAW','#c1a9f4',{pull:42,aftershock:.45}]
      ]
    },
    grenadeLiner:{
      name:'유탄 탄두 코팅',code:'28',parent:'grenadeAmmo',depth:3,
      mounts:{
        'GL-LINER-METAL':['gl_he','gl_hedp','gl_emp'],
        'GL-LINER-ELEMENT':['gl_incendiary','gl_cryo','gl_emp']
      },
      parts:[
        ['gl_liner_ember','FL 잔화 코팅','잔화 코팅','GL-LINER-METAL','#ffac7e',{emberField:.17},'burn'],
        ['gl_liner_frost','CL 서리 코팅','서리 코팅','GL-LINER-METAL','#a3e7fa',{slowAddon:.19},'chill'],
        ['gl_liner_arc','AL 대전 코팅','대전 코팅','GL-LINER-ELEMENT','#cab4ff',{},'shock']
      ]
    }
  };
  for(const [kind,{name,code,parent,depth,mounts,parts}] of Object.entries(fittings)){
    SLOTS[kind]={name,code,parent,depth,kinds:[kind],tags:Object.keys(mounts),branch:'grenade'};
    for(const [tag,ids] of Object.entries(mounts))for(const id of ids)PARTS[id].tags.push(tag);
    parts.forEach(([id,name,short,tag,color,launcherData,element],variant)=>{
      PARTS[id]={name,short,code:tag,kind,mount:[tag],tags:[],icon:'extension',effect:id,launcherData,element,variant,desc:''};
      COLORS[id]=color;
      MODULES[id]={name,short,color,icon:'◇',child:true,detail:rank=>detail(id,rank)};
    });
  }
  for(const id of ['barrel_service','barrel_heavy'])PARTS[id].tags.push('UB-40');
  Object.assign(SLOTS,{
    underbarrel:{name:'하부 유탄발사기',code:'14',parent:'barrel',kinds:['launcher'],tags:['UB-40'],depth:1,branch:'grenade',x:66,y:51},
    grenadeAmmo:{name:'유탄',code:'15',parent:'underbarrel',kinds:['grenadeAmmo'],tags:['GL-40','GL-PRESSURE'],depth:2,branch:'grenade',x:56,y:62},
    grenadeBarrel:{name:'하부 총열',code:'16',parent:'underbarrel',kinds:['grenadeBarrel'],tags:['GL-TUBE','GL-HEAVY'],depth:2,branch:'grenade',x:79,y:50},
    grenadeSight:{name:'유탄 조준기',code:'17',parent:'underbarrel',kinds:['grenadeSight'],tags:['GL-SIGHT'],depth:2,branch:'grenade',x:64,y:44}
  });
  SLOTS.grenadeSightForward={name:'전방 상부 조준점',code:'18',parent:'underbarrel',kinds:['grenadeSight'],tags:['GL-SIGHT'],depth:2,branch:'grenade'};
  function launcherBase(part,rank){
    return {damage:part.damage*BLAST_DAMAGE*(1+.18*(rank-1)),radius:part.radius*BLAST_RADIUS*(1+.04*(rank-1))};
  }
  function launcherSpec(part,rank){
    const {damage,radius}=launcherBase(part,rank);
    return `유탄 ${part.shots||1}발 · 피해 ${number(damage)} · 반경 ${number(radius)} · 사거리 ${part.range}`;
  }
  function detail(id,rank){
    const p=PARTS[id],d=p.launcherData,r=Math.max(1,Math.min(5,rank));
    if(p.ailment)return IronStatusLoadouts.MODULES[id].detail(r);
    if(p.kind==='launcher')return launcherSpec(d,r);
    if(p.kind==='grenadeAmmo'){
      const effect=d.burn?IronStatus.describe('burn',3,d.burn*r,'유탄'):
        d.slow?IronStatus.describe('chill',2.5,d.slow+.08*(r-1)):
        d.stun?IronStatus.describe('shock',d.stun*r):d.boss?statText('강한 적·보스 피해',d.boss-1):'';
      return [effect,statText('유탄 피해',ammoDamage(d,r)-1),d.radius!==1?statText('폭발 반경',d.radius*(1+.04*(r-1))-1):''].filter(Boolean).join(' · ');
    }
    if(id==='gl_liner_arc')return `폭발 중심 · ${IronStatus.describe('shock',.36+.17*(r-1))}`;
    if(d.slowAddon)return `폭발 명중 · ${IronStatus.describe('chill',2.5,d.slowAddon*r)}`;
    if(d.emberField)return `불바닥 2.5초 · ${IronStatus.describe('burn',2.4,d.emberField*r,'유탄')}`;
    const words={damage:'유탄 피해',radius:'폭발 반경',speed:'탄속',range:'사거리',cooldown:'유탄 장전'};
    const effects=Object.keys(words).filter(key=>d[key]).map(key=>statText(words[key],d[key]*r));
    if(d.directBonus)effects.unshift(statText('유탄 직격 피해',d.directBonus*r));
    if(d.shrapnel)effects.unshift(`폭발 시 사방 파편 ${d.shrapnel+r-1}발`);
    if(d.aftershock)effects.unshift(`0.32초 후 2차 공명 폭발 (${percent(d.aftershock*(1+.25*(r-1)))})`);
    if(d.splitCluster)effects.unshift(`직격 시 분열 자탄 ${d.splitCluster+Math.floor((r-1)/2)}발 연쇄 폭발`);
    if(d.pull)effects.push(`폭발 흡인 ${d.pull*r}`);
    if(d.spread)effects.push(statText('유탄 퍼짐',d.spread**r-1));
    if(d.assist)effects.push(`조준 보정 ${number(d.assist*r*180/Math.PI)}°`);
    if(d.burnAddon)effects.push(IronStatus.describe('burn',3,d.burnAddon*r,'유탄'));
    if(id==='gl_sight_range')effects.push('탄도선 표시');
    return effects.join(' · ');
  }
  function stats(model){
    if(!model.active('underbarrel')||PARTS[model.slots.underbarrel].kind!=='launcher')return {ready:false,cooldown:3};
    const id=model.slots.underbarrel,level=model.level(id,'underbarrel'),p=PARTS[id].launcherData;
    const out={ready:true,name:PARTS[id].name,...launcherBase(p,level),projectileRadius:PROJECTILE_RADIUS,speed:p.speed,range:p.range,cooldown:3,shots:p.shots||1,spread:.028,burn:0,slow:0,stun:0,boss:1,assist:0,coldSeconds:2.5,burnSeconds:3,ammoRank:0,color:'#efbf78'};
    for(const slot of ['grenadeAmmo','grenadeBarrel','grenadeSight','grenadeSightForward','grenadeChamber','grenadeCollar','grenadeLiner']){
      if(!model.active(slot))continue;const part=PARTS[model.slots[slot]],rank=model.level(model.slots[slot],slot),d=part.launcherData;
      if(slot==='grenadeAmmo'){
        out.damage*=ammoDamage(d,rank);out.ammoRank=rank;out.radius*=d.radius===1?1:d.radius*(1+.04*(rank-1));out.burn=(d.burn||0)*rank;out.slow=d.slow?Math.min(.8,d.slow+.08*(rank-1)):0;out.stun=(d.stun||0)*rank;out.boss=d.boss||1;
        out.color=d.burn?'#f4a16d':d.slow?'#a7e9f2':d.stun?'#acbff5':'#efbf78';
      }else{
        for(const key of ['damage','radius','speed','range','cooldown'])if(d[key])out[key]*=Math.max(.35,1+d[key]*rank);
        if(d.spread)out.spread*=d.spread**rank;out.assist+=(d.assist||0)*rank;out.burn+=(d.burnAddon||0)*rank;
        if(d.slowAddon)out.slow=Math.min(.8,Math.max(out.slow,d.slowAddon*rank));
        for(const key of ['directBonus','pull','emberField'])if(d[key])out[key]=(out[key]||0)+d[key]*rank;
        if(d.shrapnel)out.shrapnel=(out.shrapnel||0)+d.shrapnel+rank-1;
        if(d.aftershock)out.aftershock=(out.aftershock||0)+d.aftershock*(1+.25*(rank-1));
        if(d.splitCluster)out.splitCluster=(out.splitCluster||0)+d.splitCluster+Math.floor((rank-1)/2);
      }
    }
    const fuse=globalThis.IronExtensions?.grenadeEffect(model);
    if(fuse?.type==='burn'){out.burn+=fuse.power;out.burnSeconds=Math.max(out.burnSeconds,fuse.seconds);}
    if(fuse?.chilledBonus)out.chilledBonus=fuse.chilledBonus;
    if(fuse?.type==='shock')out.stun=Math.max(out.stun,fuse.seconds);
    if(fuse)out.color=globalThis.IronStatus?.TYPES[fuse.type].color||out.color;
    if(!out.ammoRank&&(out.burn||out.slow||out.stun))out.color=out.burn?'#f4a16d':out.slow?'#a7e9f2':'#acbff5';
    const f=globalThis.IronVariants?.stats(model,true)||{};
    for(const [key,value] of Object.entries({damage:f.gdmg,radius:f.radius,speed:f.gvelocity,range:f.grange,cooldown:f.cd,spread:f.gspread})){
      if(value)out[key]*=Math.max(.4,1+value);
    }
    const combos=model.synergies?.().bonuses||{};
    out.damage*=1+(combos.grenadeDamage||0);
    out.radius*=1+(combos.grenadeRadius||0);
    out.damage*=1+(combos.explosionDamage||0);
    out.radius*=1+(combos.explosionRadius||0);
    out.cooldown=Math.max(1.2,out.cooldown);out.velocityMps=out.speed/WORLD_UNITS_PER_METRE;return out;
  }
  // First circle entry along a swept segment, independent of grid iteration order.
  function firstHit(ax,ay,bx,by,radius,enemies){
    const dx=bx-ax,dy=by-ay,length2=dx*dx+dy*dy;let hit=null;
    for(const enemy of enemies){
      if(enemy.dead)continue;const ox=ax-enemy.x,oy=ay-enemy.y,r=radius+enemy.r,c=ox*ox+oy*oy-r*r;let t=0;
      if(c>0){if(length2===0)continue;const b=ox*dx+oy*dy,discriminant=b*b-length2*c;if(discriminant<0)continue;t=(-b-Math.sqrt(discriminant))/length2;if(t<0||t>1)continue;}
      if(!hit||t<hit.t)hit={enemy,t,x:ax+dx*t,y:ay+dy*t};
    }return hit;
  }
  const extraSlots=Object.keys(fittings);
  const unlockedSlots=id=>extraSlots.filter(slot=>SLOTS[slot].tags.some(tag=>PARTS[id]?.tags.includes(tag)));
  globalThis.IronLauncher={groups,MODULES,COLORS,detail,launcherSpec,ammoDamage,stats,firstHit,extraSlots,unlockedSlots,AMMO_DAMAGE,WORLD_UNITS_PER_METRE,BASE_VELOCITY_MPS};
})();
