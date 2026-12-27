/* CS-09 Siege Chainsaw (melee directional AoE cleave, zero ammo, zero pierce)
 * + Universal Chassis Dash attachments (Invincibility & Lifesteal) usable on all weapons!
 */
(() => {
  'use strict';
  const {PARTS,SLOTS,statText,number,percent}=IronArmory;
  const MODULES={};
  const rarities={c:'common',r:'rare',e:'epic',l:'legendary'};
  const colors={c:'#c8bfb2',r:'#84c7df',e:'#c7a5f3',l:'#f3c277'};

  /* =========================================================================
   * 1. UNIVERSAL CHASSIS DASH ATTACHMENTS (차체 돌진기 무적 · 흡혈 부착물)
   *    Available on ALL weapons (rifle, pistol, shotgun, chainsaw).
   * ========================================================================= */
  SLOTS.chassisDash={
    name:'차체 돌진기',code:'30',parent:null,kinds:['chassisDash'],
    tags:['CHASSIS-DASH'],depth:0,branch:'chassis'
  };
  SLOTS.chassisSub={
    name:'돌진기 보조 모듈',code:'31',parent:'chassisDash',kinds:['chassisSub'],
    tags:['DASH-SUB'],depth:1,branch:'chassis'
  };

  const DASH_PARTS=[
    // Primary chassis dash rigs (mount: CHASSIS-DASH, provides: DASH-SUB)
    ['dash_aegis','위상 무적 범퍼','무적 범퍼','chassisDash','r',['chassis','impact'],{
      invul:true,invulExtra:.25,ramDamage:.15
    }],
    ['dash_phantom','잔상 위상 추진기','위상 추진기','chassisDash','e',['chassis','barrage'],{
      invul:true,invulExtra:.32,duration:.035,cooldown:-.06
    }],
    ['dash_fortress','절대 방벽 충각','방벽 충각','chassisDash','l',['chassis','explosion'],{
      invul:true,invulExtra:.42,ramDamage:.45,endNova:140,endNovaDmg:1.8
    }],
    ['dash_fang','흡혈 톱니 범퍼','흡혈 범퍼','chassisDash','c',['chassis','impact'],{
      killHeal:.55,ramDamage:.22
    }],
    ['dash_siphon','혈류 포식 충각','혈류 충각','chassisDash','r',['chassis','impact'],{
      hitHeal:.35,killHeal:.55,cooldown:-.05
    }],
    ['dash_crimson','진홍 흡혈 엔진','흡혈 엔진','chassisDash','e',['chassis','burn'],{
      hitHeal:.55,killHeal:.85,postLeech:.40,ramDamage:.25
    }],
    ['dash_immortal','불멸 혈갑 돌진기','불멸 혈갑','chassisDash','l',['chassis','explosion'],{
      invul:true,invulExtra:.32,hitHeal:.55,killHeal:.95,overShield:true,ramDamage:.35
    }],
    // Secondary dash sub-modules (mount: DASH-SUB)
    ['dashsub_phase','무적 잔향 코일','무적 코일','chassisSub','r',['chassis','precision'],{
      invul:true,invulExtra:.28
    }],
    ['dashsub_ward','역장 지속 콘덴서','역장 콘덴서','chassisSub','e',['chassis','impact'],{
      invul:true,invulExtra:.34,duration:.04,endShield:3
    }],
    ['dashsub_leech','혈액 회수 펌프','회수 펌프','chassisSub','c',['chassis','impact'],{
      killHeal:.50,ramDamage:.18
    }],
    ['dashsub_vamp','고압 흡혈 인젝터','흡혈 인젝터','chassisSub','r',['chassis','impact'],{
      hitHeal:.40,postLeech:.35
    }],
    ['dashsub_overdrive','혈전 무적 코어','혈전 무적','chassisSub','l',['chassis','barrage'],{
      invul:true,invulExtra:.28,hitHeal:.45,killHeal:.80,cooldown:-.08,overShield:true
    }]
  ];

  function dashDetail(d,rank=1){
    const r=Math.max(1,Math.min(5,rank)),lines=[];
    if(d.invul){
      lines.push(d.invulExtra?`돌진 중 완전 무적 · 종료 후 +${number(d.invulExtra*r)}초 무적`:'돌진 중 완전 무적');
    }else if(d.invulExtra){
      lines.push(`돌진 무적 시간 +${number(d.invulExtra*r)}초`);
    }
    if(d.hitHeal)lines.push(`돌진 적중 시 체력 +${number(d.hitHeal*r)} 흡혈`);
    if(d.killHeal)lines.push(`돌진 처치 시 체력 +${number(d.killHeal*r)} 흡혈`);
    if(d.postLeech)lines.push(`돌진 후 3초간 처치 시 체력 +${number(d.postLeech*r)} 흡혈`);
    if(d.overShield)lines.push('흡혈 초과분 임시 보호막 전환');
    if(d.ramDamage)lines.push(`돌진 충돌 피해 +${percent(d.ramDamage*r)}`);
    if(d.duration)lines.push(`돌진 지속 +${number(d.duration*r)}초`);
    if(d.cooldown)lines.push(statText('돌진 쿨타임',d.cooldown*r));
    if(d.endShield)lines.push(`돌진 종료 시 보호막 +${number(d.endShield*r)}`);
    if(d.endNova)lines.push(`돌진 종료 시 반경 ${d.endNova+12*(r-1)} 충격파 (${percent(d.endNovaDmg*(1+.25*(r-1)))})`);
    return lines.join(' · ');
  }

  DASH_PARTS.forEach(([id,name,short,kind,tier,synergies,dashData],index)=>{
    const rarity=rarities[tier],color=colors[tier];
    const isMain=kind==='chassisDash';
    const detail=rank=>dashDetail(dashData,rank);
    PARTS[id]={
      name,short,code:(isMain?'DASH':'DASH-SUB')+' / '+id.split('_')[1].toUpperCase(),
      kind,effect:id,rarity,color,icon:isMain?'core':'extension',
      mount:[isMain?'CHASSIS-DASH':'DASH-SUB'],
      tags:isMain?['DASH-SUB']:[],
      variant:index,finish:index,synergies,dashData,desc:detail(1)
    };
    MODULES[id]={name,short,icon:isMain?'⟁':'◈',color,detail};
  });

  function dashStats(model){
    const out={
      invul:false,invulExtra:0,durationBonus:0,cooldownMult:1,
      ramDamageMult:1,hitHeal:0,killHeal:0,postLeech:0,
      endShield:0,endNovaRadius:0,endNovaDmg:0,overShield:false
    };
    if(!model)return out;
    for(const slot of ['chassisDash','chassisSub']){
      if(!model.active(slot))continue;
      const id=model.slots[slot],d=PARTS[id]?.dashData;
      if(!d)continue;
      const r=model.level(id,slot);
      if(d.invul)out.invul=true;
      if(d.invulExtra)out.invulExtra+=d.invulExtra*r;
      if(d.duration)out.durationBonus+=d.duration*r;
      if(d.cooldown)out.cooldownMult*=Math.max(.45,1+d.cooldown*r);
      if(d.ramDamage)out.ramDamageMult+=d.ramDamage*r;
      if(d.hitHeal)out.hitHeal+=d.hitHeal*r;
      if(d.killHeal)out.killHeal+=d.killHeal*r;
      if(d.postLeech)out.postLeech+=d.postLeech*r;
      if(d.endShield)out.endShield+=d.endShield*r;
      if(d.endNova){
        out.endNovaRadius=Math.max(out.endNovaRadius,d.endNova+12*(r-1));
        out.endNovaDmg+=d.endNovaDmg*(1+.25*(r-1));
      }
      if(d.overShield)out.overShield=true;
    }
    return out;
  }

  /* =========================================================================
   * 2. CS-09 SIEGE CHAINSAW (전기톱 근접 무기)
   *    - Zero ammo, zero reload, directional AoE cleave scaled by attack speed
   *    - Cannot gain pierce from any attachment (inherently hits all enemies in arc)
   *    - Dedicated `cleave` (거대 참격) range-expanding synergy!
   * ========================================================================= */
  const chainsawSlots={};
  const copySlot=(id,overrides={})=>{
    const base=SLOTS[id];
    if(!base)return;
    chainsawSlots[id]={...base,...overrides};
  };
  copySlot('barrel',{name:'가이드 바(톱대)',kinds:['barrel'],tags:['CS-BAR']});
  copySlot('muzzle',{name:'톱날 체인',parent:'barrel',kinds:['muzzle'],tags:['CS-CHAIN'],depth:1});
  copySlot('magazine',{name:'구동 모터',kinds:['magazine'],tags:['CS-MOTOR']});
  copySlot('magazineBase',{name:'엔진 하부 가드',parent:'magazine',kinds:['magazineBase'],tags:['CS-GUARD'],depth:1});
  copySlot('trigger',{name:'스로틀 레버',kinds:['trigger'],tags:['CS-THROTTLE']});
  copySlot('stock',{name:'후방 핸들',kinds:['stock'],tags:['CS-HANDLE','M01-STOCK']});
  copySlot('scope',{name:'상부 가드 레일',kinds:['scope'],tags:['CS-RAIL']});
  copySlot('control',{name:'기어박스 제어',kinds:['control'],tags:['PIC-R','CS-CTRL']});
  copySlot('controlForward',{name:'전방 보조 레일',kinds:['control'],tags:['PIC-R','CS-CTRL']});
  copySlot('coreRear',{name:'후방 동력 코어',kinds:['core'],tags:[...(SLOTS.coreRear?.tags||[]),'CS-CORE']});
  copySlot('coreForward',{name:'전방 절단 코어',kinds:['core'],tags:[...(SLOTS.coreForward?.tags||[]),'CS-CORE']});
  copySlot('chassisDash');
  copySlot('chassisSub');

  // 28 Chainsaw-exclusive melee attachments (ZERO pierce, ZERO reload/clip, rich `cleave` range synergy!)
  const exclusiveSpecs=[
    // Guide Bars (CS-BAR -> provides CS-CHAIN)
    ['barrel','longbar','장축 가이드 바','c',[['range',.18],['fan',.10]],['cleave']],
    ['barrel','greatsaw','대검형 중량 톱대','r',[['range',.24],['damage',.16]],['cleave','impact']],
    ['barrel','craneboom','크레인 붐 연장 톱대','e',[['range',.34],['fan',.20]],['cleave','chassis']],
    ['barrel','twinrail','쌍열 중절단 톱대','e',[['damage',.22],['rate',.12]],['impact','barrage']],
    ['barrel','titanbar','거신 공성 톱대','l',[['range',.44],['fan',.28],['damage',.18]],['cleave','chassis']],
    // Saw Chains (CS-CHAIN)
    ['muzzle','widechain','광각 확장 톱날','c',[['fan',.16],['range',.10]],['cleave']],
    ['muzzle','ripper','파편 톱니 체인','r','always/splinters',.42,['explosion','impact'],[['damage',.14]]],
    ['muzzle','thermite','작열 용접 체인','r','always/burn',.45,['burn','cleave'],[['range',.14]]],
    ['muzzle','cryoteeth','질소 빙결 체인','e','always/spreadIce',.68,['chill','cleave'],[['fan',.18]]],
    ['muzzle','arcchain','고압 뇌격 체인','e','always/arc',.72,['shock','barrage'],[['rate',.12]]],
    ['muzzle','eclipse','일식 대절단 체인','l','critical/echoBlast',.92,['cleave','explosion'],[['range',.30],['fan',.24]]],
    // Drive Motors (CS-MOTOR -> provides CS-GUARD)
    ['magazine','rpm','고회전 2행정 모터','c',[['rate',.14]],['barrage']],
    ['magazine','torque','고토크 산업 모터','r',[['damage',.18],['range',.14]],['impact','cleave']],
    ['magazine','v8','V8 과급 절단 모터','e',[['rate',.22],['damage',.14]],['barrage','impact']],
    ['magazine','gyro','자이로 확장 모터','e',[['range',.26],['fan',.22]],['cleave','barrage']],
    ['magazine','reactor','아크 과부하 모터','l','crowd/arc',1.05,['shock','barrage'],[['rate',.24]]],
    // Engine Under-Guards (CS-GUARD)
    ['magazineBase','sweepguard','원심 확장 가드','c',[['fan',.16],['range',.12]],['cleave']],
    ['magazineBase','flameguard','배기 화염 가드','r','near/spreadFire',.58,['burn','explosion'],[['damage',.10]]],
    ['magazineBase','quakeguard','충격 와류 가드','e','crowd/vortex',.74,['explosion','chassis'],[['range',.16]]],
    ['magazineBase','vortexguard','흡인 와류 가드','l','always/vortex',.82,['cleave','reaction'],[['fan',.22]]],
    // Throttle Levers (CS-THROTTLE)
    ['trigger','hair','급가속 스로틀 레버','c',[['rate',.12],['crit',.10]],['barrage','precision']],
    ['trigger','cleave','대스윙 광각 스로틀','r',[['range',.18],['fan',.18]],['cleave']],
    ['trigger','butcher','도살자 강타 스로틀','e','critical/nova',.80,['precision','impact'],[['crit',.16]]],
    ['trigger','overdrive','한계 돌파 스로틀','l',[['rate',.26],['range',.24],['fan',.20]],['cleave','chassis']],
    // Rear Handles (CS-HANDLE)
    ['stock','counterweight','균형추 장거리 핸들','r',[['range',.22],['fan',.14]],['cleave','impact']],
    ['stock','gyrohandle','진동 제어 속사 핸들','e',[['rate',.18],['crit',.15]],['barrage','precision']],
    // Top Guard Rails (CS-RAIL)
    ['scope','rangefinder','광역 절단 레일','r',[['range',.22],['fan',.16]],['cleave']],
    ['scope','weakspot','약점 절개 센서','e','critical/mark',.30,['precision','crew'],[['crit',.18]]],
    // Gearbox Controls & Cores (CS-CTRL / CS-CORE)
    ['control','widener','광역 기어 증폭기','r',[['range',.20],['fan',.20]],['cleave']],
    ['control','stormgear','폭풍 회전 기어박스','e',[['rate',.22],['range',.16]],['barrage','cleave']],
    ['core','cleavecore','거대 참격 코어','e',[['range',.28],['fan',.24]],['cleave','impact']],
    ['core','inferno','열폭주 절단 코어','l','kill/spreadFire',.95,['burn','explosion'],[['damage',.22],['range',.18]]],

    // === CURATED ELITE CHAINSAW ARSENAL (~104 iconic parts across all 11 synergies -> ~120 total!) ===
    // 1) impact (직격 +8)
    ['barrel','beam','H빔 중량 톱대','r','elite/force',.30,['impact'],[['damage',.16]]],
    ['muzzle','cleaver','정육점 대칼 체인','r',[['damage',.22]],['impact']],
    ['magazine','tractor','트랙터 고압 모터','e','boss/force',.42,['impact','chassis'],[['damage',.18]]],
    ['magazineBase','wreckball','철구 중량 가드','e','repeat/force',.38,['chassis','impact'],[['damage',.16]]],
    ['trigger','crushlever','파쇄 레버 스로틀','r','elite/force',.34,['impact']],
    ['stock','sledgehandle','오함마 균형 핸들','c','near/push',38,['chassis','impact'],[['damage',.12]]],
    ['scope','breakerrail','장갑 파쇄 가이드','e','double/force',.36,['chassis','impact']],
    ['core','executioner','처형인 대절단 코어','l','boss/force',.58,['impact'],[['damage',.28]]],

    // 2) precision (정밀 +8)
    ['barrel','surgical','외과 절개 가이드 바','r','critical/force',.34,['precision'],[['crit',.14]]],
    ['muzzle','diamondcut','다이아몬드 연마 체인','e','critical/critShot',.26,['precision'],[['damage',.16]]],
    ['magazine','cncmotor','CNC 절삭 모터','e','still/critShot',.30,['precision'],[['crit',.16]]],
    ['magazineBase','caliper','캘리퍼스 조준 가드','r','critical/force',.32,['precision','impact']],
    ['trigger','vitalcut','급소 절단 트리거','r','elite/critShot',.26,['precision']],
    ['stock','targetgrip','조준 안정 핸들','r',[['crit',.16],['damage',.12]],['precision','impact']],
    ['scope','anatomy','해부학 급소 스캐너','e','critical/force',.44,['precision'],[['crit',.18]]],
    ['core','heartseeker','심장 절개 정밀 코어','l','critical/echoBlast',.96,['precision','explosion'],[['crit',.24]]],

    // 3) barrage (속사 +8)
    ['barrel','carbonguide','카본 고속 톱대','r',[['rate',.22]],['barrage']],
    ['muzzle','hyperchain','고속 회전 톱날 체인','e','cycle/rateShot',.34,['barrage'],[['rate',.18]]],
    ['magazine','turbo2t','터보 2행정 모터','r',[['rate',.24]],['barrage']],
    ['magazineBase','ventguard','강제 공랭 가드','r','kill/rateShot',.28,['barrage'],[['rate',.14]]],
    ['trigger','twincam','더블 캠 스로틀','r',[['rate',.20],['crit',.10]],['barrage','precision']],
    ['stock','racinggrip','레이싱 그립 핸들','r','repeat/rateShot',.30,['barrage','chassis'],[['rate',.16]]],
    ['control','pulsecam','연참 펄스 제어기','e','cycle/rateShot',.38,['barrage'],[['rate',.20]]],
    ['core','godspeed','광속 난도질 코어','l',[['rate',.38],['damage',.18]],['barrage','impact']],

    // 4) cleave (거대 참격 +8)
    ['barrel','ladderbar','사다리 용접 대톱대','r',[['range',.28],['fan',.16]],['cleave']],
    ['muzzle','halberd','미늘창 광각 톱날','e',[['range',.32],['fan',.26]],['cleave']],
    ['magazine','flywheel','대형 플라이휠 모터','r',[['fan',.24],['range',.22]],['cleave','chassis']],
    ['magazineBase','boomguard','지브 붐 연장 가드','e',[['range',.34],['fan',.22]],['cleave']],
    ['trigger','horizonpull','지평선 절단 스로틀','e',[['range',.32],['fan',.28]],['cleave']],
    ['stock','greatsword','대검 양손 핸들','e',[['range',.30],['fan',.26],['damage',.14]],['cleave','impact']],
    ['control','galebox','돌풍 원심 제어기','e',[['fan',.30],['range',.30],['rate',.14]],['cleave','barrage']],
    ['core','worldcutter','세계 절단 대검 코어','l',[['range',.48],['fan',.42],['damage',.22]],['cleave','impact']],

    // 5) explosion (폭발 +10 — splinters, vortex, pull, echo, echoBlast & meteor!)
    ['barrel','tntbar','덕테이프 TNT 파편 톱대','c','near/splinters',.46,['explosion']],
    ['muzzle','c4teeth','C4 톱니 폭파 체인','e','crowd/echoBlast',.80,['explosion']],
    ['muzzle','hookchain','갈고리 견인 체인','c','always/pull',30,['explosion','impact']],
    ['magazine','grindmotor','고물 압착 흡인 모터','e','crowd/pull',44,['explosion','chassis'],[['damage',.16]]],
    ['magazineBase','blastshield','폭압 반사 방패 가드','r','crowd/echoBlast',.74,['chassis','explosion']],
    ['trigger','blastlever','연쇄 폭파 트리거','r','cycle/echoBlast',.78,['explosion']],
    ['stock','mortarbutt','박격포 반동 핸들','r','near/echoBlast',.70,['chassis','explosion']],
    ['scope','vortexrail','와류 흡인 가이드','e','crowd/pull',46,['explosion','cleave'],[['fan',.18]]],
    ['control','maelstrom','소용돌이 흡인 제어기','e','crowd/vortex',.78,['explosion','cleave']],
    ['core','nukesaw','전술 핵톱날 코어','l','crowd/meteor',1.08,['explosion','cleave'],[['range',.24]]],

    // 6) crew (협공 +8)
    ['barrel','flagbar','군기 깃발 공성 톱대','r','crewHit/force',.34,['crew']],
    ['muzzle','rallychain','돌격 호루라기 체인','r','kill/crew',.42,['crew']],
    ['magazine','sirenmotor','사이렌 지휘 모터','r','crowd/crew',.44,['crew']],
    ['magazineBase','commandpad','전술 무전 하부 가드','e','kill/crew',.52,['crew']],
    ['trigger','focuslever','집중 사격 스로틀','r','crewHit/critShot',.28,['crew','precision']],
    ['stock','commsbutt','분대 교신 핸들','r','critical/crew',.46,['crew']],
    ['scope','spotterrail','협동 관측 가이드','e','crewHit/nova',.82,['crew','explosion']],
    ['core','warlordcore','전장 군주 지휘 코어','l','crowd/crew',.68,['crew','cleave'],[['range',.24],['damage',.20]]],

    // 7) burn (화상 +8)
    ['barrel','furnacebar','용광로 가열 톱대','r','near/spreadFire',.58,['burn','explosion']],
    ['muzzle','napalmchain','네이팜 도포 체인','e','crowd/spreadFire',.78,['burn','explosion']],
    ['magazine','magmamotor','용암 분사 모터','e','fire/nova',.82,['burn','explosion']],
    ['magazineBase','stoveplate','연탄 화덕 가드','r','kill/spreadFire',.68,['burn','explosion']],
    ['trigger','arsonlever','방화범 스로틀','r','fire/force',.36,['burn','impact']],
    ['stock','grillhandle','바비큐 석쇠 핸들','r','near/spreadFire',.64,['burn','explosion']],
    ['control','backdraft','역화 폭연 제어기','e','fire/echoBlast',.86,['burn','explosion']],
    ['core','sunforge','태양로 절단 코어','l','fire/meteor',1.02,['burn','explosion'],[['damage',.24]]],

    // 8) chill (냉기 +8)
    ['barrel','glacierbar','빙하 쇄빙 톱대','r','near/spreadIce',.58,['chill','explosion']],
    ['muzzle','iciclechain','고드름 절단 체인','e','ice/force',.42,['chill','impact']],
    ['magazine','cryomotor','액체질소 구동 모터','e','crowd/spreadIce',.78,['chill','cleave'],[['fan',.18]]],
    ['magazineBase','snowplow','제설기 서리 가드','r','kill/spreadIce',.68,['chill','chassis']],
    ['trigger','shatterpull','쇄빙 강타 스로틀','r','ice/critShot',.28,['chill','precision']],
    ['stock','polarhandle','극지 방한 핸들','r','near/spreadIce',.64,['chill']],
    ['control','hailbox','우박 파쇄 제어기','e','ice/nova',.84,['chill','explosion']],
    ['core','absolutezero','절대영도 대빙하 코어','l','crowd/spreadIce',.98,['chill','cleave'],[['range',.26],['fan',.24]]],

    // 9) shock (감전 +8)
    ['barrel','taserbar','고압 테이저 톱대','r','always/arc',.56,['shock']],
    ['muzzle','voltchain','고전압 방전 체인','e','crowd/arc',.82,['shock','explosion']],
    ['magazine','teslamotor','테슬라 코일 모터','e','shock/nova',.84,['shock','explosion']],
    ['magazineBase','jumperpad','악어집게 점퍼 가드','c','near/spreadShock',.56,['shock']],
    ['trigger','overvolt','과전압 방아쇠','r','shock/critShot',.28,['shock','precision']],
    ['stock','carbattery','차량 배터리 핸들','c','always/arc',.52,['shock','chassis']],
    ['control','empbox','EMP 펄스 제어기','e','shock/echoBlast',.88,['shock','explosion']],
    ['core','zeuscore','제우스 뇌전 절단 코어','l','crowd/arc',1.08,['shock','cleave'],[['range',.26],['rate',.22]]],

    // 10) reaction (상태 연계 +8)
    ['barrel','chembar','폐화학 드럼 톱대','c','fire/spreadIce',.56,['reaction','chill']],
    ['muzzle','fusionchain','융합 원소 체인','e','fire/arc',.80,['reaction','shock']],
    ['magazine','reactormix','원소 반응로 모터','e','shock/spreadIce',.82,['reaction','chill']],
    ['magazineBase','thermalpad','열충격 파쇄 가드','r','ice/nova',.72,['reaction','explosion']],
    ['trigger','chainreact','연쇄 반응 트리거','r','fire/echoBlast',.78,['reaction','explosion']],
    ['stock','alchembutt','연금술 혼합 핸들','r','shock/nova',.74,['reaction','explosion']],
    ['control','meltdown','열폭주 융합 제어기','e','fire/vortex',.86,['reaction','explosion']],
    ['core','singularity','원소 특이점 절단 코어','l','crowd/vortex',1.06,['reaction','explosion'],[['damage',.24],['range',.22]]]
  ];

  const icons={
    barrel:'═',muzzle:'✺',magazine:'⬡',magazineBase:'▰',trigger:'⊕',
    stock:'⊏',scope:'⌖',control:'◈',core:'✦'
  };
  const csStatScale={range:.62,fan:.62,rate:.65,damage:.72,crit:.78};
  const csActionDemerit={
    meteor:{rate:-.08},vortex:{rate:-.06},echoBlast:{rate:-.06},nova:{damage:-.07},
    splinters:{damage:-.06},arc:{damage:-.07},
    spreadFire:{damage:-.07},spreadIce:{damage:-.07},spreadShock:{damage:-.07},
    pull:{rate:-.05},push:{rate:-.04},crew:{damage:-.06},mark:{damage:-.05}
  };
  exclusiveSpecs.forEach((row,index)=>{
    const [kind,key,name,tier,spec,arg5,arg6,arg7]=row;
    const isAction=typeof spec==='string';
    const [when,action]=isAction?spec.split('/'):[];
    const power=isAction?arg5:0;
    const synergies=isAction?arg6:arg5;
    const rawStats=isAction?(arg7?arg7.slice():[]):spec.slice();
    const stats=rawStats.map(([k,v])=>[k,+(v*(csStatScale[k]||1)).toFixed(3)]);
    const id='chainsaw_'+kind+'_'+key,rarity=rarities[tier],color=colors[tier];
    const mount=kind==='barrel'?['CS-BAR']:kind==='muzzle'?['CS-CHAIN']:kind==='magazine'?['CS-MOTOR']:kind==='magazineBase'?['CS-GUARD']:kind==='trigger'?['CS-THROTTLE']:kind==='stock'?['CS-HANDLE']:kind==='scope'?['CS-RAIL']:kind==='control'?['CS-CTRL']:['CS-CORE'];
    const tags=kind==='barrel'?['CS-CHAIN']:kind==='magazine'?['CS-GUARD']:[];
    const demerit=action&&csActionDemerit[action]?{...csActionDemerit[action]}:undefined;
    const p={
      name,short:name,code:'CS-09 / '+key.toUpperCase(),kind,weapon:'chainsaw',effect:id,rarity,color,
      icon:kind==='scope'?'optic':kind,mount,tags,variant:index,finish:index,synergies,demerit,
      forge:{grenade:false,stats,when:IronVariants.firingWindow(when),tagWhen:when,action,power}
    };
    if(kind==='barrel'||kind==='scope')p.combatData={};
    if(kind==='stock')p.stockData={};
    const detail=rank=>IronVariants.detail(p,rank);
    p.desc=detail(1);
    PARTS[id]=p;
    MODULES[id]={name,short:name,icon:icons[kind]||'═',color,detail};
  });

  // Chainsaw defaults (baseline guide bar & drive motor)
  const defaults={
    barrel:'chainsaw_default_bar',
    magazine:'chainsaw_default_motor'
  };
  PARTS.chainsaw_default_bar={
    name:'CS-09 기본 톱대',short:'기본 톱대',code:'CS09 / BAR',kind:'barrel',weapon:'chainsaw',
    icon:'barrel',variant:0,mount:['CS-BAR'],tags:['CS-CHAIN'],
    color:'#d4954a',desc:'기본 근접 절단 톱대 · 범위 안 모든 적 동시 타격'
  };
  PARTS.chainsaw_default_motor={
    name:'CS-09 기본 구동 모터',short:'기본 모터',code:'CS09 / MOTOR',kind:'magazine',weapon:'chainsaw',
    icon:'magazine',variant:0,mount:['CS-MOTOR'],tags:['CS-GUARD'],
    color:'#b57b42',desc:'탄약 불필요 · 공격 속도에 비례해 연속 범위 절단'
  };

  // STRICTLY block ALL pierce-granting attachments, ammo/reload/clip/spread/multishot/bounce/split/grenade attachments!
  const BLOCKED_ACTIONS=new Set(['pierce','pierceHit','refill','reloadNext','feedCrew','spreadShot','velocityShot','widthShot','heatShot','drone']);
  const BLOCKED_WHEN=new Set(['last','lastKill','low','reloadShot','emptyReload','hot','heated','far']);
  const BLOCKED_STATS=new Set(['pierce','reload','clip','spread','heat','velocity','projectiles','width','gdmg','gvelocity','gspread','grange','cd','radius']);
  const BLOCKED_SYNERGIES=new Set(['pierce','feed','ordnance','ballistic','multishot','sweep','drone']);
  const ALLOWED_SHARED_KINDS=new Set(['stock','control','core']);

  function grantsPierce(id,p){
    if(id==='pierce'||p.combatData?.coldPierce||p.feature==='dense'||p.feature==='beltPierce')return true;
    const f=p.forge;
    if(f){
      if(f.action==='pierce'||f.action==='pierceHit')return true;
      if(Array.isArray(f.stats)&&f.stats.some(([k])=>k==='pierce'))return true;
    }
    if(Array.isArray(p.synergies)&&p.synergies.includes('pierce'))return true;
    const tags=globalThis.IronSynergy?.of?.(id);
    if(Array.isArray(tags)&&tags.includes('pierce'))return true;
    return false;
  }

  function isBlockedForChainsaw(id,p){
    if(grantsPierce(id,p))return true;
    if(p.kind==='droneBay'||p.kind==='droneWing'||p.kind==='droneCore'||p.kind==='droneRig')return true;
    if(p.droneData||p.droneEnhancer||p.veteran?.action==='drone'||/drone/i.test(id))return true;
    if(p.reloadStep||p.capacityStep||p.activeReload||p.dashReload||p.fragmentStep)return true;
    if(p.combatData?.hotDamage||p.ailment?.hot||p.ailment?.low||p.condition==='heated'||p.condition==='low'||p.trigger==='heated')return true;
    if(p.stockData&&(p.stockData.reload||p.stockData.spread||p.stockData.heat||p.stockData.width||p.stockData.killRecovery))return true;
    const synStock=globalThis.IronSynthesis?.STOCKS?.[id];
    if(synStock&&(synStock.reload||synStock.spread||synStock.heat||synStock.width))return true;
    if(['burst','multi','split','bounce','volley','echo','timerSplit','expanding','colossus','ramp','range'].includes(id))return true;
    const f=p.forge;
    if(f){
      if(f.grenade)return true;
      if(Array.isArray(f.stats)&&f.stats.some(([k])=>BLOCKED_STATS.has(k)))return true;
      if(BLOCKED_ACTIONS.has(f.action)||BLOCKED_WHEN.has(f.tagWhen)||BLOCKED_WHEN.has(f.when))return true;
    }
    if(Array.isArray(p.synergies)&&p.synergies.some(t=>BLOCKED_SYNERGIES.has(t)))return true;
    const tags=globalThis.IronSynergy?.of?.(id);
    if(Array.isArray(tags)&&tags.some(t=>BLOCKED_SYNERGIES.has(t)))return true;
    return false;
  }

  function supportsPart(id){
    const p=PARTS[id];
    if(!p)return false;
    if(p.kind==='chassisDash'||p.kind==='chassisSub')return true;
    if(p.weapon==='chainsaw')return true;
    if(p.weapon==='pistol'||p.weapon==='shotgun')return false;
    if(!ALLOWED_SHARED_KINDS.has(p.kind))return false;
    if(isBlockedForChainsaw(id,p))return false;
    return true;
  }

  globalThis.IronChainsaw={slots:chainsawSlots,defaults,MODULES,supportsPart,dashStats,dashDetail,grantsPierce};
})();
