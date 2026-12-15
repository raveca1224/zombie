/* Legendary survivor designs use the normal combat and status systems. */
(() => {
  'use strict';
  const {PARTS}=IronArmory;
  const amp=r=>1+.3*(r-1);
  const owner='attachment';
  const cooldown=(move,rank)=>Math.max(move.cooldown*.48,move.cooldown-(rank-1)*Math.min(.32,move.cooldown*.09));
  function pulse(api,point,radius,damage,color,options={}){
    if(options.explosive)({radius,damage}=api.explosion(radius,damage));
    const enemies=api.targets(point,radius);
    api.blast(point,radius,color);
    for(const e of enemies){
      api.damage(e,damage,owner);
      if(e.dead)continue;
      if(options.push)api.push(e,point,options.push);
      if(options.status)api.status(e,options.status,options.duration||2,options.power||0,owner);
    }
    return enemies.length;
  }
  function mark(api,enemy,g,rank,color){
    if(enemy.dead)return;
    enemy.veteranMark={until:g.time+2.4+rank*.55,bonus:.27+rank*.11};
    api.flash(enemy,34,color);
  }
  function suppress(api,g,n){
    api.crew().forEach(npc=>{
      if(npc.seat==='front'||!npc.weapon.capacity)return;
      npc.ammo=npc.weapon.capacity;npc.reload=0;npc.fire=Math.min(npc.fire,n);
    });
  }
  const demerits={
    triage:{reload:.08},breachMark:{rate:-.07},reserve:{damage:-.08},salvo:{spread:.10},
    rail:{rate:-.08},breach:{velocity:-.08},cluster:{reload:.08},siege:{reload:.08},
    gravity:{reload:.08},mines:{reload:.10},salvoAir:{damage:-.10},drone:{damage:-.08},
    grid:{damage:-.10},fireline:{spread:.08},whiteout:{damage:-.10},trail:{rate:-.08},
    bulwark:{velocity:-.08},turret:{reload:.10}
  };
  const recipes={
    triage:{event:'reload',test:({empty})=>empty,run(a,g,c,r,color){
      a.heal(4.2*r);
      pulse(a,g,125+24*r,a.power()*1.8*amp(r),color,{status:'chill',power:.45,duration:2.4});
    }},
    breachMark:{event:'hit',test:({target})=>(target.kind==='boss'||target.elite)&&!target.dead,run(a,g,{target,damage},r,color){
      mark(a,target,g,r,color);
      a.damage(target,damage*1.2*amp(r),owner);
    }},
    reserve:{event:'reload',test:({empty})=>empty,run(a,g,c,r,color){
      g.reserveRounds=Math.max(g.reserveRounds,6+3*(r-1));
      suppress(a,g,.12);
      a.flash(g,69,color);
    }},
    salvo:{event:'hit',test:({repeat})=>repeat,run(a,g,{target,damage},r,color){
      if(!target.dead)a.damage(target,damage*2.2*amp(r),owner);
      pulse(a,target,72+17*r,damage*.65*amp(r),color,{explosive:true});
    }},
    rail:{event:'hit',test:({distance})=>distance>=365,run(a,g,{target,damage,bullet},r,color){
      if(!target.dead)a.damage(target,damage*1.1*amp(r),owner);
      a.ray(target,bullet,damage*1.4*amp(r),color);
    }},
    breach:{event:'hit',test:({distance})=>distance<=205,run(a,g,{target,damage},r,color){
      pulse(a,target,112+24*r,damage*1.4*amp(r),color,{push:54+14*r,explosive:true});
      a.shield(2+r*1.5,2.1);
    }},
    cluster:{event:'grenade',run(a,g,{point,damage,radius},r,color){
      for(let i=0;i<3;i++){
        const angle=i*Math.PI*2/3+g.turret;
        const next={x:point.x+Math.cos(angle)*radius*.44,y:point.y+Math.sin(angle)*radius*.44};
        const size=radius*(.48+.05*r);
        a.flash(next,size*.62,color);
        a.later(.25+i*.15,()=>pulse(a,next,size,damage*.68*amp(r),color));
      }
    }},
    siege:{event:'grenade',test:({target})=>target&&(target.kind==='boss'||target.elite),run(a,g,{target,damage,radius},r,color){
      a.blast(target,radius*.62,color);
      if(!target.dead)a.damage(target,damage*1.35*amp(r),owner);
    }},
    gravity:{event:'grenade',run(a,g,{point,damage,radius},r,color){
      const size=radius*(1.12+r*.1);
      a.flash(point,size,color);
      for(const enemy of a.targets(point,size))a.pull(enemy,point,.55+r*.085);
      a.later(.38,()=>pulse(a,point,size*.85,damage*.75*amp(r),color));
    }},
    mines:{event:'reload',run(a,g,c,r,color){
      a.device('mine',g,a.power()*3.0*amp(r),color,r);
    }},
    salvoAir:{event:'hit',test:({critical})=>critical,run(a,g,{target,damage},r,color){
      const targets=a.targets(target,520).sort((x,y)=>(y.kind==='boss')-(x.kind==='boss')||y.maxHp-x.maxHp).slice(0,2+r);
      if(!targets.length)targets.push(target);
      for(const [i,enemy] of targets.entries()){
        a.flash(enemy,29,color);
        a.later(.15+i*.13,()=>pulse(a,enemy,42+6*r,damage*1.45*amp(r),color,{explosive:true}));
      }
    }},
    drone:{event:'hit',test:({kill})=>kill,run(a,g,{target},r,color){
      a.device('drone',target,a.power()*2.8*amp(r),color,r);
    }},
    grid:{event:'hit',test:({shock})=>shock,run(a,g,{target,damage},r,color){
      for(const enemy of a.targets(target,195+28*r))if(enemy!==target)a.link(target,enemy,color);
      pulse(a,target,195+28*r,damage*1.5*amp(r),color,{status:'shock',duration:1.8});
    }},
    fireline:{event:'hit',test:({burn,kill})=>burn&&kill,run(a,g,{target,damage},r,color){
      a.firefield(target,105+23*r,damage*1.35*amp(r),3+r*.45,color);
    }},
    whiteout:{event:'hit',test:({chill})=>chill,run(a,g,{target,damage},r,color){
      pulse(a,target,139+23*r,damage*1.5*amp(r),color,{status:'chill',duration:3,power:.63});
    }},
    trail:{event:'hit',test:({critical,distance})=>critical&&distance>=365,run(a,g,{target,damage},r,color){
      mark(a,target,g,r,color);
      if(!target.dead)a.damage(target,damage*1.8*amp(r),owner);
      for(const next of a.targets(target,155+20*r).filter(e=>e!==target).slice(0,2+r))mark(a,next,g,r,color);
    }},
    bulwark:{event:'hurt',test:(c,g)=>g.hp>0&&g.hp<=g.maxHp*.52,run(a,g,c,r,color){
      a.shield(8+3*(r-1),3+r*.45);
      pulse(a,g,132+28*r,a.power()*2.4*amp(r),color,{push:100+20*r,explosive:true});
    }},
    turret:{event:'reload',run(a,g,c,r,color){
      a.device('turret',g,a.power()*2.5*amp(r),color,r);
    }}
  };
  function detail(action,r){
    const {number,percent,demeritText}=IronArmory,damage=n=>percent(n*amp(r));
    const descriptions={
      triage:`빈 탄창 장전 시 수리 +${number(4.2*r)} · 냉기 충격파 (반경 ${125+24*r} · ${damage(1.8)})`,
      breachMark:`보스·강한 적 직격 시 추가 피해 ${damage(1.2)} · 약점 표식 +${percent(.27+r*.11)}`,
      reserve:`빈 탄창 장전 시 첫 ${6+3*(r-1)}발 탄약 면제 · 뒷좌석 즉시 장전`,
      salvo:`3연타 시 추가 피해 ${damage(2.2)} · 파편 폭발 (${damage(.65)})`,
      rail:`원거리 직격 시 추가 피해 ${damage(1.1)} · 관통 레일 (${damage(1.4)})`,
      breach:`근거리 명중 시 충격파 (${damage(1.4)}) · 보호막 +${number(2+r*1.5)}`,
      cluster:`유탄 폭발 후 3연쇄 추가 폭발 (${damage(.68)})`,
      siege:`보스·강한 적 유탄 직격 시 공성 추가 피해 ${damage(1.35)}`,
      gravity:`유탄 폭발 시 흡인 + 2차 폭발 (${damage(.75)})`,
      mines:`재장전 시 지뢰 ${2+r}개 매설 (${damage(3.0)})`,
      salvoAir:`치명타 시 최대 ${2+r}명 공습 폭격 (${damage(1.45)})`,
      drone:`처치 시 폭격 드론 출격 (${damage(2.8)})`,
      grid:`감전 적 명중 시 광역 전격망 (반경 ${195+28*r} · ${damage(1.5)})`,
      fireline:`화상 적 처치 시 불바닥 생성 (반경 ${105+23*r})`,
      whiteout:`냉기 적 명중 시 눈보라 폭발 (반경 ${139+23*r} · ${damage(1.5)})`,
      trail:`원거리 치명타 시 추가 피해 ${damage(1.8)} · 주변 약점 표식`,
      bulwark:`체력 52% 이하 피격 시 보호막 +${8+3*(r-1)} · 충격파`,
      turret:`재장전 시 자동포탑 설치 (${damage(2.5)})`
    };
    return [descriptions[action],demeritText(demerits[action])].filter(Boolean).join(' · ');
  }
  function trigger(model,g,api,event,context){
    for(const [slot,id] of Object.entries(model.slots)){
      const part=PARTS[id]?.veteran,move=recipes[part?.action];
      if(move?.event!==event||!model.active(slot)||move.test&&!move.test(context,g))continue;
      const rank=model.level(id,slot);
      move.run(api,g,context,rank,part.color);
      api.notice(PARTS[id].short);
    }
  }
  globalThis.IronVeteranCombat={trigger,detail,demerits};
})();
