/* Impact reactions use the ailments already present before the shot landed. */
(() => {
  'use strict';
  const {has,apply,TYPES,describe}=IronStatus,{PARTS,SLOTS,percent,demeritText}=IronArmory;
  const MODULES={},CORE_SLOTS=['coreRear','coreForward'];
  const closeRange=220;
  const fuseBonus=rank=>.15+.15*rank;
  const fanDamage=rank=>.22+.05*rank;
  const heatSeconds=rank=>.5+.22*(rank-1);
  const iceRadius=rank=>58+14*rank;
  const iceDamage=rank=>.40+.15*rank;
  const arcRadius=rank=>66+14*rank;
  const arcDamage=rank=>.45+.16*rank;
  const coreDemerits={
    chillFan:{spread:.10},heatBurst:{damage:-.08},overload:{damage:-.09},
    spreadBurn:{damage:-.07},spreadShock:{damage:-.07},rupture:{reload:.09},
    flashFreeze:{damage:-.08},thermalArc:{damage:-.08}
  };
  const descriptions={
    chillFan:r=>`냉기 적 명중 시 후방 파편 ${r+1}발 (${percent(fanDamage(r))}) · ${demeritText(coreDemerits.chillFan)}`,
    heatBurst:r=>`화상 적 명중 시 화상 ${heatSeconds(r).toFixed(2)}초 소모 → 160% 즉시 폭쇄 · ${demeritText(coreDemerits.heatBurst)}`,
    iceWave:r=>`냉기 적 처치 시 충격파 (반경 ${iceRadius(r)} · ${percent(iceDamage(r))})`,
    overload:r=>`화상+감전 적 명중 시 과부하 폭발 (반경 ${arcRadius(r)} · ${percent(arcDamage(r))}) · ${demeritText(coreDemerits.overload)}`,
    spreadBurn:r=>`근거리 화상 적 생존 시 주변 ${r}명 화상 전이 · ${demeritText(coreDemerits.spreadBurn)}`,
    spreadShock:r=>`감전 적 명중 시 주변 ${r}명 감전 전이 · ${demeritText(coreDemerits.spreadShock)}`,
    igniteShock:r=>`감전 적 명중 시 ${describe('burn',3,.14+.08*r)}`,
    deathSpread:r=>`화상 적 처치 시 주변 ${r+1}명 화상 전이`,
    relay:r=>`명중한 적의 상태이상을 주변 1명에게 복제`,
    rupture:r=>`잔탄 절반 이하 · 상태이상 적 명중 시 파열 (반경 ${70+12*r} · ${percent(.18+.10*r)}) · ${demeritText(coreDemerits.rupture)}`,
    flashFreeze:r=>`감전 적 명중 시 주변 ${r+1}명 ${describe('chill',2.3,.34+.08*r)} · ${demeritText(coreDemerits.flashFreeze)}`,
    thermalArc:r=>`화상 적 명중 시 주변 ${r+1}명 ${describe('shock',.4+.12*r)} · ${demeritText(coreDemerits.thermalArc)}`
  };
  const coreParts=[
    ['rime','서리 파편 코어','rare','chillFan','chill'],
    ['kindle','잔열 폭쇄 코어','rare','heatBurst','burn'],
    ['glacier','빙쇄 파동 코어','epic','iceWave','chill'],
    ['overload','열전 과부하 코어','legendary','overload','shock'],
    ['ember','불씨 중계 코어','rare','spreadBurn','burn'],
    ['induction','잔류 전류 코어','rare','spreadShock','shock'],
    ['ignition','전류 점화 코어','epic','igniteShock','burn'],
    ['cinders','잔불 파편 코어','epic','deathSpread','burn'],
    ['relay','상태 복제 코어','epic','relay',null],
    ['rupture','공명 파열 코어','rare','rupture',null],
    ['flashfreeze','한랭 전이 코어','epic','flashFreeze','chill'],
    ['thermal','열전 전이 코어','epic','thermalArc','shock']
  ];
  for(const [i,slot] of CORE_SLOTS.entries())SLOTS[slot]={
    name:i?'전방 연계 코어':'후방 연계 코어',code:String(30+i),parent:null,kinds:['core'],
    tags:['IC-CORE'],depth:0,branch:'weapon'
  };
  for(const [key,name,rarity,combo,theme] of coreParts){
    const id='core_'+key,short=name.replace(' 코어',''),color=TYPES[theme]?.color||'#b8dcdb';
    const detail=rank=>descriptions[combo](rank);
    PARTS[id]={name,short,rarity,combo,theme,kind:'core',code:'IC / '+key.toUpperCase(),tags:[],mount:['IC-CORE'],icon:'core',effect:id,color,demerit:coreDemerits[combo],desc:detail(1)};
    MODULES[id]={name,short,icon:'⬡',color,detail};
  }
  function snapshot(e){
    return {chilled:has(e,'chill'),shock:has(e,'shock'),burn:Math.max(0,e.burn||0),burnDps:e.burnDps||0};
  }
  function capture(model,shot){
    const reactions=[];
    for(const slot of CORE_SLOTS){
      const id=model.slots[slot];
      if(!id||!model.active(slot))continue;
      const part=IronArmory.PARTS[id],combo=part.combo,rank=model.level(id,slot);
      if(!combo)continue;
      if(combo==='rupture'&&shot.remaining>shot.capacity*.5)continue;
      reactions.push({combo,rank,slot});
    }
    return reactions;
  }
  function targets(center,radius,{nearby}){
    return nearby(center.x,center.y,radius+70).filter(t=>t!==center&&!t.dead&&Math.hypot(t.x-center.x,t.y-center.y)<=radius+t.r);
  }
  function spread(e,api,type,radius,count,seconds,power,owner){
    const matches=targets(e,radius,api).filter(t=>!has(t,type))
      .sort((a,b)=>(a.x-e.x)**2+(a.y-e.y)**2-(b.x-e.x)**2-(b.y-e.y)**2);
    for(const target of matches.slice(0,count)){
      apply(target,type,seconds,power,owner);
      api.link(e,target,TYPES[type].color);
    }
    return matches.length>0;
  }
  function wave(e,api,radius,damage,color,owner,hitCenter=false){
    api.pulse(e,radius,color);
    if(hitCenter&&!e.dead)api.damage(e,damage,owner);
    for(const target of targets(e,radius,api))api.damage(target,damage,owner);
  }
  function impact(reactions,{enemy:e,before,distance,directKill,damage,bullet:b},api){
    for(const {combo,rank:r} of reactions){
      switch(combo){
        case 'chillFan':
          if(before.chilled)api.fan(e,b,r+1,damage*fanDamage(r));
          break;
        case 'heatBurst': {
          if(e.dead||!before.burn)break;
          const consumed=Math.min(before.burn,e.burn,heatSeconds(r));
          if(consumed<=0)break;
          e.burn=Math.max(0,e.burn-consumed);
          api.pulse(e,31,TYPES.burn.color);
          api.damage(e,before.burnDps*consumed*1.6,b.owner);
          break;
        }
        case 'iceWave':
          if(directKill&&before.chilled)wave(e,api,iceRadius(r),damage*iceDamage(r),TYPES.chill.color,b.owner);
          break;
        case 'overload':
          if(before.burn&&before.shock)wave(e,api,arcRadius(r),damage*arcDamage(r),TYPES.shock.color,b.owner,true);
          break;
        case 'spreadBurn':
          if(!e.dead&&before.burn&&distance<=closeRange)spread(e,api,'burn',91+12*r,r,Math.min(before.burn,1.8),before.burnDps*.75,b.owner);
          break;
        case 'spreadShock':
          if(before.shock)spread(e,api,'shock',90+14*r,r,.25+.1*r,0,b.owner);
          break;
        case 'igniteShock':
          if(before.shock)apply(e,'burn',3,damage*(.14+.08*r),b.owner);
          break;
        case 'deathSpread':
          if(directKill&&before.burn)spread(e,api,'burn',112+13*r,r+1,Math.min(before.burn,2.4),before.burnDps*.85,b.owner);
          break;
        case 'relay': {
          if(!before.chilled&&!before.shock&&!before.burn)break;
          const target=targets(e,125+15*r,api).sort((a,b)=>(a.x-e.x)**2+(a.y-e.y)**2-(b.x-e.x)**2-(b.y-e.y)**2)
            .find(next=>['burn','chill','shock'].some(type=>has(e,type)&&!has(next,type)));
          if(target){
            applyFromImpact(e,before,target,b.owner);
            api.link(e,target,'#91e0d9');
          }
          break;
        }
        case 'rupture':
          if(before.chilled||before.shock||before.burn)wave(e,api,70+12*r,damage*(.18+.10*r),'#d9b4f5',b.owner,true);
          break;
        case 'flashFreeze':
          if(before.shock)spread(e,api,'chill',95+16*r,r+1,2.3,.34+.08*r,b.owner);
          break;
        case 'thermalArc':
          if(before.burn)spread(e,api,'shock',95+16*r,r+1,.4+.12*r,0,b.owner);
          break;
      }
    }
  }
  function applyFromImpact(enemy,before,target,owner){
    if(before.burn)apply(target,'burn',before.burn,before.burnDps,owner);
    if(before.chilled)apply(target,'chill',enemy.slow,enemy.slowAmount/(enemy.kind==='boss'?.58:1),owner);
    if(before.shock)apply(target,'shock',enemy.shockPause?Math.max(.1,(enemy.shockPause/(enemy.kind==='boss'?.25:1)-.11)/.16):.35,0,owner);
  }
  const detail=(combo,rank)=>descriptions[combo](rank);
  globalThis.IronStatusCombos={CORE_SLOTS,MODULES,detail,capture,snapshot,impact,fuseBonus};
})();
