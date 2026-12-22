/* Combat runtime engine for all 15 Synergy Apex evolutions and the 9-Keystone 6-branch evolution tree. */
(() => {
  'use strict';
  const TAU=Math.PI*2;

  function mods(G){return IronKeystones.resolve(G?.keystone)?.mods||null;}

  function beamVisual(api,x0,y0,x1,y1,color,width=26){
    api.bolt({x:x0,y:y0,tx:x1,ty:y1,life:.26,max:.26,color});
    const steps=6;
    for(let i=1;i<=steps;i++){
      const t=i/steps;
      api.ring(x0+(x1-x0)*t,y0+(y1-y0)*t,width*.65,color,.22);
    }
  }

  function fireRailBeam(api,G,angle,damage,width,color='#b8f7d4',shockPath=false){
    const origin=api.muzzle(angle),len=760;
    const x1=origin.x+Math.cos(angle)*len,y1=origin.y+Math.sin(angle)*len;
    beamVisual(api,origin.x,origin.y,x1,y1,color,width);
    api.shake(3.2);
    for(const e of api.enemies()){
      if(e.dead||IronFinalBoss.airborne(e))continue;
      if(api.segDist(e.x,e.y,origin.x,origin.y,x1,y1)<=e.r+width*.6){
        api.damage(e,damage,'player',null,true,'blast');
        if(shockPath&&!e.dead)IronStatus.apply(e,'shock',.45);
      }
    }
  }

  function fireSeeker(api,G,from,damage,color='#9ef5dc',excludeId=null){
    const target=api.nearest(from.x,from.y,480,excludeId?new Set([excludeId]):null);
    if(!target)return false;
    const a=Math.atan2(target.y-from.y,target.x-from.x);
    api.spawnBullet(from.x,from.y,a,damage,{magGlow:color,pierce:1,velocityShot:.55},true,{z:46,owner:'player'});
    return true;
  }

  function spawnCluster(api,point,count,damage,radius,color='#ffaa6b'){
    for(let i=0;i<count;i++){
      const a=i*TAU/count+Math.random()*.45,d=radius*.85+Math.random()*36;
      const tx=point.x+Math.cos(a)*d,ty=point.y+Math.sin(a)*d;
      api.queuePulse({at:api.time()+.18+i*.06,x:tx,y:ty,radius,damage,color,owner:'player'});
    }
  }

  function onFire({api,G,armory,angle,origin,baseDamage,damage,projectile,target}){
    const combos=armory.synergies().bonuses;
    const ks=G.keystone,m=mods(G);
    ks.shotCount++;

    // 1) Overheat Keystone
    if(m?.infiniteAmmo){
      G.ammo=G.magazineSize;
      const gain=G.weapon.id==='shotgun'?.16:G.weapon.id==='pistol'?.085:.032;
      ks.heat=Math.min(1,(ks.heat||0)+gain);
      if(m.redlineBeam&&ks.heat>=.78&&ks.shotCount%m.redlineBeam===0){
        fireRailBeam(api,G,angle,baseDamage*2.4,28,'#ff9b59',false);
      }
      if(ks.heat>=1&&!m.redlineMode){
        ks.heat=0;ks.overheated=true;ks.coolAt=G.time+1.15;
        const r=m.ventRadius||125,dmg=baseDamage*(m.ventDamage||2.2);
        api.pulse(G,r,dmg,'#ff8a4c','player');
        api.onOverheat?.();
        if(m.ventRing){
          for(let i=0;i<m.ventRing;i++){
            api.spawnBullet(G.x,G.y,i*TAU/m.ventRing,baseDamage*1.15,{magGlow:'#ff944d',burn:2,pierce:1},true,{z:42,owner:'player'});
          }
        }
        if(m.ventField)api.addField({kind:'ember',x:G.x,y:G.y,r:r*.85,life:3.2,max:3.2,dps:baseDamage*.9,owner:'player',tick:.1,color:'#ff8e47'});
        if(m.solarDetonate){
          for(const e of api.enemies()){
            if(!e.dead&&IronStatus.has(e,'burn')){
              api.pulse(e,92,baseDamage*2.6,'#ffb85c','player');
            }
          }
        }
      }
    }

    // 2) Synergy: Barrage tempoShot & Bullet Storm Apex
    if(combos.tempoShot&&G.cartridgesFired%combos.tempoShot===0){
      api.spawnBullet(origin.x,origin.y,angle,damage*1.1,{...projectile,velocityShot:.5,magGlow:'#ffe28c'},true,{...origin,target});
    }
    if(combos.bulletStorm&&G.cartridgesFired%combos.bulletStorm.every===0){
      const {count,damage:mult}=combos.bulletStorm;
      for(let i=0;i<count;i++){
        const spreadAngle=angle+(i-(count-1)/2)*.14;
        api.spawnBullet(origin.x,origin.y,spreadAngle,baseDamage*mult,{magGlow:'#ffdf78',pierce:1,velocityShot:.4},true,{...origin,target});
      }
    }

    // 3) Synergy: Pierce Rail Beam Apex
    if(combos.railBeam&&G.cartridgesFired%combos.railBeam.every===0){
      fireRailBeam(api,G,angle,baseDamage*combos.railBeam.damage,combos.railBeam.width,combos.railBeam.omega?'#c7f7ff':'#9ef5b8',combos.railBeam.omega);
    }

    // 4) Synergy: Multishot Homing Volley Apex
    if(combos.homingVolley&&G.cartridgesFired%combos.homingVolley.every===0){
      for(let i=0;i<combos.homingVolley.count;i++){
        fireSeeker(api,G,origin,baseDamage*combos.homingVolley.damage,'#8fdebf');
      }
    }

    // 4b) Synergy: Sweep Wide-Range Wave Apex (광역 소탕파)
    if(combos.sweepWave&&G.cartridgesFired%combos.sweepWave.every===0){
      const {count,damage:mult,rangeBoost,pierce}=combos.sweepWave;
      const fanMult=armory.modifiers().fan||1;
      const arc=Math.min(Math.PI*1.35,.72*Math.max(1,fanMult*.75));
      api.ring(origin.x+Math.cos(angle)*38,origin.y+Math.sin(angle)*38,88,'#72e0d4',.32);
      for(let i=0;i<count;i++){
        const dir=angle+(i-(count-1)/2)*(arc/Math.max(1,count-1));
        api.spawnBullet(origin.x,origin.y,dir,baseDamage*mult,{magGlow:'#72e0d4',pierce:pierce?3:1,velocityShot:.25},true,{...origin,target,rangeMult:1+(rangeBoost||.5),radius:8});
      }
    }

    // 5) Keystone: Grenade Cannon Autocannon Burst (every Nth shot fires extra cannon grenades)
    if(m?.grenadeCannon&&m.gcBurstEvery&&ks.shotCount%m.gcBurstEvery===0){
      const extraCount=Math.max(1,(m.gcBurstCount||3)-1);
      for(let i=0;i<extraCount;i++){
        const spreadAngle=angle+(i%2?1:-1)*(.13+.05*Math.floor(i/2));
        api.spawnBullet(origin.x,origin.y,spreadAngle,damage,{...projectile,magGlow:m.gcColor||'#f59c52'},false,{...origin,target,isBurstGrenade:true});
      }
    }

    // 6) Keystone: Demolition auto-grenade & nuke warhead
    if(m?.autoGrenadeEvery&&ks.shotCount%m.autoGrenadeEvery===0){
      api.spawnAutoGrenade(angle,baseDamage*2.4,96*(m.blastRadiusMult||1),'#f2995a');
    }
    if(m?.nukeEvery&&ks.shotCount%m.nukeEvery===0){
      api.spawnAutoGrenade(angle,baseDamage*(m.nukeDmg||5),m.nukeRadius||240,'#ff6e42',true);
    }

    // 7) Keystone: Chrono Time Echo
    if(m?.echoCount&&ks.echoes.length<36){
      for(let i=1;i<=m.echoCount;i++){
        ks.echoes.push({at:G.time+i*(m.echoDelay||.42),angle,damage:baseDamage*(m.echoPower||.75),color:'#c6a4ff'});
      }
    }
    // 7b) Chainsaw Keystone: Time Echo Melee Slash & Colossus Nova/Wave
    if(m?.csEchoCount&&ks.echoes.length<36){
      for(let i=1;i<=m.csEchoCount;i++){
        ks.echoes.push({at:G.time+i*(m.csEchoDelay||.32),angle,damage:baseDamage*(m.csEchoPower||.80),color:'#c6a4ff',melee:true});
      }
    }
    if(m?.csNovaEvery&&ks.shotCount%m.csNovaEvery===0){
      api.pulse(G,m.csNovaRadius||210,baseDamage*(m.csNovaDmg||2.2),'#ff9e64','player');
      api.shake(6);
    }

    // 8) Shotgun Key Parts onFire triggers
    if(m?.sgRailEvery&&ks.shotCount%m.sgRailEvery===0){
      const omega=!!(m.sgRailOmega&&ks.shotCount%m.sgRailOmega===0);
      fireRailBeam(api,G,angle,baseDamage*(m.sgRailDmg||2.0),omega?(m.sgRailWidth||52):(m.sgRailWidth||30),omega?'#ffe69c':'#f2c575',omega);
    }
    if(m?.sgDragon){
      const fx=origin.x+Math.cos(angle)*76,fy=origin.y+Math.sin(angle)*76;
      api.pulse({x:fx,y:fy},78*(m.sgFireConeMult||1),baseDamage*1.15,'#ff7842','player');
      for(const e of api.neighbors({x:fx,y:fy},88*(m.sgFireConeMult||1))){
        if(!e.dead)IronStatus.apply(e,'burn',3,baseDamage*.55,'player');
      }
    }
    if(m?.sgVolcanoEvery&&ks.shotCount%m.sgVolcanoEvery===0){
      const vc=m.sgVolcanoCount||16;
      for(let i=0;i<vc;i++){
        api.spawnBullet(G.x,G.y,i*TAU/vc,baseDamage*1.25,{magGlow:'#ff8242',burn:2,pierce:1},true,{z:42,owner:'player'});
      }
      api.shake(6);
    }
    if(m?.sgFireShockwave){
      const sx=origin.x+Math.cos(angle)*72,sy=origin.y+Math.sin(angle)*72;
      api.pulse({x:sx,y:sy},m.sgFireShockwave,baseDamage*(m.sgFireShockwaveDmg||2.2),'#f2cf84','player');
      api.shake(6);
    }
    if(m?.sgEmpEvery&&ks.shotCount%m.sgEmpEvery===0){
      api.pulse(G,m.sgEmpRadius||210,baseDamage*(m.sgEmpDmg||2.8),'#c59bff','player');
      for(const e of api.neighbors(G,m.sgEmpRadius||210))if(!e.dead)IronStatus.apply(e,'shock',.85);
      api.shake(5.5);
    }
    if(m?.sgArcBeams){
      for(const off of [-.20,0,.20])fireRailBeam(api,G,angle+off,baseDamage*(m.sgRailDmg||1.65),22,'#c59bff',true);
    }
    if(m?.sgCryoField){
      const cx=origin.x+Math.cos(angle)*115,cy=origin.y+Math.sin(angle)*115;
      api.addField({kind:'frost',x:cx,y:cy,r:96,life:4,max:4,dps:baseDamage*.5,slow:.55,owner:'player',tick:.14,color:'#7de6ff'});
    }
    if(m?.sgCryoBeamEvery&&ks.shotCount%m.sgCryoBeamEvery===0){
      fireRailBeam(api,G,angle,baseDamage*(m.sgRailDmg||2.4),32,'#8ef0ff',false);
      const ex=origin.x+Math.cos(angle)*320,ey=origin.y+Math.sin(angle)*320;
      for(const e of api.enemies())if(!e.dead&&api.segDist(e.x,e.y,origin.x,origin.y,ex,ey)<=e.r+36)IronStatus.apply(e,'chill',3,.62);
    }
    if(m?.sgRecoilBlast){
      api.pulse(G,m.sgRecoilBlast,baseDamage*(m.sgRecoilBlastDmg||2.0),'#f08e5a','player');
      api.shake(5);
    }
    if(m?.sgDashDoubleShot&&G.time<(ks.dashShotUntil||0)){
      ks.dashShotUntil=0;
    }
  }

  function modifyDirectDamage({G,armory,enemy,bullet,distance,direct,critical}){
    const combos=armory.synergies().bonuses;
    const ks=G.keystone,m=mods(G);
    let out=direct;
    // Synergy modifiers
    if(combos.opener&&enemy.hp/enemy.maxHp>=.7)out*=1+combos.opener;
    if(combos.execute&&enemy.hp/enemy.maxHp<=.3)out*=1+combos.execute;
    if(critical&&combos.critDmg)out*=1+combos.critDmg;
    if(combos.freshRounds&&G.shotsSinceReload<=combos.freshRounds.count)out*=1+combos.freshRounds.bonus;
    if(combos.longShot&&distance>=260)out*=1+combos.longShot;
    if(combos.pierceRamp&&bullet.piercedCount>0)out*=1+combos.pierceRamp*bullet.piercedCount;
    if(enemy.weakMarkUntil>G.time)out*=1+(enemy.weakMarkBonus||.2);
    if(enemy.shredUntil>G.time)out*=1.25;
    if(enemy.stasisUntil>G.time&&m?.stasisDmgBonus)out*=1+m.stasisDmgBonus;

    // Keystone modifiers
    if(m){
      if(m.damageMult)out*=m.damageMult;
      if(m.overheatDmg&&ks.heat>0)out*=1+m.overheatDmg*ks.heat;
      if(m.redlineDmg&&ks.heat>=.78)out*=1+m.redlineDmg;
      if(m.hunterFocus){
        if(ks.hunterTarget===enemy.id)ks.hunterStacks=Math.min(m.hunterCap/(m.hunterPerHit||.06),(ks.hunterStacks||0)+1);
        else{ks.hunterTarget=enemy.id;ks.hunterStacks=1;}
        out*=1+Math.min(m.hunterCap,(ks.hunterStacks||0)*(m.hunterPerHit||.06));
      }
      if(m.vanguardCritMult&&G.time-(enemy.crewHitAt??-Infinity)<=2.2)out*=m.vanguardCritMult;
      if(m.missingHpDmg){
        const missing=Math.max(0,1-G.hp/Math.max(1,G.maxHp));
        out*=1+missing*m.missingHpDmg;
      }
      if(m.closeBonus&&distance<=230)out*=1+m.closeBonus;
      if(m.farPenalty&&distance>=340)out*=m.farPenalty;
      if(m.frenzyCap&&ks.frenzy>0&&G.time<ks.frenzyUntil)out*=1+ks.frenzy*(m.frenzyPerStack||.04);
      if(m.shieldDmgBonus&&ks.shield>0)out*=1+m.shieldDmgBonus;
      if(m.bounceDmgStep&&bullet.bouncedCount>0)out*=1+m.bounceDmgStep*bullet.bouncedCount;
      if(m.returnCharge&&ks.returnCharge>0){
        out*=1+ks.returnCharge;
        ks.returnCharge=0;
      }
      if(m.sgBurnDirectMult&&IronStatus.has(enemy,'burn'))out*=1+m.sgBurnDirectMult;
      if(m.sgShockDirectMult&&IronStatus.has(enemy,'shock'))out*=1+m.sgShockDirectMult;
      if(m.sgChillDirectMult&&IronStatus.has(enemy,'chill'))out*=1+m.sgChillDirectMult;
      if(m.sgDashDoubleShot&&G.time<(ks.dashShotUntil||0))out*=m.sgDashDoubleShot;
    }
    return out;
  }

  function onBulletHit({api,G,armory,enemy,bullet,damage,directKill,critical}){
    const combos=armory.synergies().bonuses;
    const ks=G.keystone,m=mods(G);
    const now=G.time;

    // Precision: Weak Mark & Crit Seeker Apex
    if(critical&&combos.weakMark&&!enemy.dead){
      enemy.weakMarkUntil=now+combos.weakMark.duration;
      enemy.weakMarkBonus=combos.weakMark.bonus;
    }
    if(critical&&combos.critSeeker&&now>=(G.synergyReady.critSeeker||0)){
      G.synergyReady.critSeeker=now+combos.critSeeker.cooldown;
      for(let i=0;i<combos.critSeeker.count;i++){
        fireSeeker(api,G,enemy,damage*combos.critSeeker.damage,'#a9e0c9',enemy.id);
      }
    }

    // Impact: Heavy Slam Apex (cap to 1 trigger per melee cleave swing to prevent O(N^2) blowups)
    if(combos.heavySlam&&!bullet.child&&!(bullet.isMelee&&bullet.swingBudget?.slam)){
      G.synergySlam=(G.synergySlam||0)+1;
      if(G.synergySlam>=combos.heavySlam.hits){
        G.synergySlam=0;
        if(bullet.isMelee&&bullet.swingBudget)bullet.swingBudget.slam=true;
        const {radius,damage:mult,shred}=combos.heavySlam;
        api.pulse(enemy,radius,damage*mult,'#f5c478','player');
        for(const t of api.neighbors(enemy,radius)){
          api.push(t,enemy.x,enemy.y,38);
          if(shred)t.shredUntil=now+4;
        }
      }
    }

    // Ballistic: Wake Pull & Sonic Boom Apex
    if(combos.wakePull&&!bullet.child){
      for(const t of api.neighbors(enemy,combos.wakePull)){
        const dx=enemy.x-t.x,dy=enemy.y-t.y,d=Math.hypot(dx,dy)||1;
        api.move(t,t.x+dx/d*16,t.y+dy/d*16,t.r);
      }
    }
    if(combos.sonicBoom&&!bullet.child){
      G.synergyBoom=(G.synergyBoom||0)+1;
      if(G.synergyBoom>=combos.sonicBoom.every){
        G.synergyBoom=0;
        api.pulse(enemy,combos.sonicBoom.radius,damage*combos.sonicBoom.damage,'#9ad1eb','player');
      }
    }

    // Explosion: Shatter Burst Apex (alongside pulse)
    if(combos.shatterBurst&&!bullet?.child&&G.synergyImpacts===0){
      const {count,damage:mult}=combos.shatterBurst;
      for(let i=0;i<count;i++){
        api.spawnBullet(enemy.x,enemy.y,i*TAU/count+Math.random()*.3,damage*mult,{magGlow:'#f0b494'},true,{z:36,owner:'player',exclude:[enemy.id]});
      }
    }

    // Shock: Thunder Drop Apex
    if(combos.thunderDrop&&IronStatus.has(enemy,'shock')&&now>=(G.synergyReady.thunder||0)){
      G.synergyReady.thunder=now+combos.thunderDrop.cooldown;
      const targets=api.neighbors(enemy,240).slice(0,combos.thunderDrop.count);
      if(!targets.length&&!enemy.dead)targets.push(enemy);
      for(const t of targets){
        api.bolt({x:t.x,y:t.y,vertical:265,color:'#d8bfff',life:.38,max:.38});
        api.pulse(t,combos.thunderDrop.radius,damage*combos.thunderDrop.damage,'#c9b3f6','player');
        if(!t.dead)IronStatus.apply(t,'shock',.4);
      }
    }

    // Reaction: Elemental Singularity Apex
    const ailCount=['burn','chill','shock'].filter(k=>IronStatus.has(enemy,k)).length;
    if(combos.singularity&&ailCount>=2&&now>=(G.synergyReady.singularity||0)){
      G.synergyReady.singularity=now+combos.singularity.cooldown;
      const {radius,damage:mult,tri}=combos.singularity;
      api.ring(enemy.x,enemy.y,radius,'#e2b2f5',.5);
      for(const t of api.neighbors(enemy,radius)){
        const dx=enemy.x-t.x,dy=enemy.y-t.y,d=Math.hypot(dx,dy)||1;
        api.move(t,t.x+dx/d*Math.min(d*.75,65),t.y+dy/d*Math.min(d*.75,65),t.r);
        api.damage(t,damage*mult,'player',null,false,'status');
        if(tri&&!t.dead){IronStatus.apply(t,'burn',3,damage*.45,'player');IronStatus.apply(t,'chill',2,.45);IronStatus.apply(t,'shock',.35);}
      }
    }

    // Keystone: Elemental cycle, Fusion Blast, Supernova, Plague
    if(m?.cycleElementEvery&&!bullet.child&&ks.shotCount%m.cycleElementEvery===0&&!enemy.dead){
      const el=['burn','chill','shock'][Math.floor(ks.shotCount/m.cycleElementEvery)%3];
      IronStatus.apply(enemy,el,el==='shock'?.45:3,el==='burn'?damage*.6:el==='chill'?.45:0,'player');
    }
    if(m?.redlineDualElement&&ks.heat>=.78&&!enemy.dead){
      IronStatus.apply(enemy,'burn',2.5,damage*.35,'player');
      IronStatus.apply(enemy,'chill',1.8,.38);
    }
    if(m?.fusionBlast&&ailCount>=2&&now>=(ks.timers.fusion||0)){
      ks.timers.fusion=now+(m.fusionCd||.75);
      const isSuper=m.supernova&&ailCount>=3;
      const r=isSuper?m.fusionRadius:135,mult=isSuper?m.fusionDmg:2.2;
      api.pulse(enemy,r,damage*mult,isSuper?'#a6ffe0':'#82e8c0','player');
      if(isSuper)api.shake(5);
      if(m.plagueSpread){
        for(const t of api.neighbors(enemy,r+40).slice(0,m.plagueSpread)){
          IronStatus.copy(enemy,t,'player');
        }
      }
    }

    // Keystone: Commander Vanguard Blast
    if(m?.vanguardBlast&&G.time-(enemy.crewHitAt??-Infinity)<=2.2&&!bullet.child){
      api.pulse(enemy,78,damage*.9,'#9fb8ff','player');
    }
    if(m?.hitCrewCd){
      for(const npc of api.companions()){
        if(npc.seat!=='front')npc.fire=Math.max(0,(npc.fire||0)-m.hitCrewCd);
      }
    }

    // Keystone: Vampire Crimson Reaper Execute
    if(m?.reaperThreshold&&!enemy.dead&&enemy.kind!=='boss'&&enemy.hp/enemy.maxHp<=m.reaperThreshold){
      api.damage(enemy,enemy.hp+1,'player',null,true,'blast');
      api.pulse(enemy,m.bloodNovaRadius||140,damage*1.5,'#f06c7a','player');
    }

    // Keystone: Chrono Echo Collapse & Crit Freeze & Void Stasis damage accumulation
    if(bullet.isChronoEcho&&m?.echoCollapse&&!enemy.dead){
      enemy.echoMarks=(enemy.echoMarks||0)+1;
      enemy.echoBank=(enemy.echoBank||0)+damage;
      if(enemy.echoMarks>=3){
        enemy.echoMarks=0;
        const burst=enemy.echoBank*(m.echoCollapseMult||.6);
        enemy.echoBank=0;
        api.pulse(enemy,95,burst,'#d2b8ff','player');
      }
    }
    if(critical&&m?.critFreeze&&!enemy.dead){
      enemy.stasisUntil=Math.max(enemy.stasisUntil||0,now+m.critFreeze);
    }
    if(enemy.stasisUntil>now&&m?.voidCollapse){
      enemy.stasisBank=(enemy.stasisBank||0)+damage;
    }

    // Keystone: Ricochet Bounce Spark
    if(m?.bounceSpark&&bullet.bouncedCount>0){
      api.pulse(enemy,62,damage*.55,'#6ee6d8','player');
    }

    // Shotgun Key Parts onBulletHit triggers
    if(m?.sgPierceNova&&bullet.piercedCount>0){
      api.pulse(enemy,m.sgPierceNova,damage*(m.sgPierceNovaDmg||.85),'#f2b866','player');
    }
    if(m?.sgBounceMeteor&&bullet.bouncedCount>0){
      api.pulse(enemy,m.sgBounceMeteor,damage*(m.sgBounceMeteorDmg||1.6),'#ff9848','player');
      api.shake(5);
    }
    if(m?.sgGravityPull&&!bullet.child){
      for(const other of api.neighbors(enemy,m.sgGravityPull)){
        if(other.dead||other.id===enemy.id)continue;
        const d=Math.hypot(other.x-enemy.x,other.y-enemy.y);
        const f=Math.min(.62,m.sgGravityPull*.45/Math.max(1,d))*(other.kind==='boss'?.2:1);
        other.x+=(enemy.x-other.x)*f;other.y+=(enemy.y-other.y)*f;
      }
    }
    if(m?.sgDragon&&!enemy.dead){
      IronStatus.apply(enemy,'burn',3,damage*.55,'player');
      if(m.sgBurnField&&now>=(ks.timers.sgField||0)){
        ks.timers.sgField=now+.32;
        api.addField({kind:'ember',x:enemy.x,y:enemy.y,r:62,life:m.sgNapalmDur||2.6,max:m.sgNapalmDur||2.6,dps:damage*.48,owner:'player',tick:.12,color:'#ff7842'});
      }
      if(m.sgFireBlastChance&&Math.random()<m.sgFireBlastChance){
        api.pulse(enemy,m.sgFireBlastRadius||110,damage*(m.sgFireBlastDmg||1.2),'#ff7842','player');
      }
    }
    if(m?.sgHitSplinters&&!bullet.child&&now>=(ks.timers.sgSplinter||0)){
      ks.timers.sgSplinter=now+.08;
      for(let i=0;i<m.sgHitSplinters;i++){
        api.spawnBullet(enemy.x,enemy.y,i*TAU/m.sgHitSplinters+Math.random()*.4,damage*.5,{magGlow:'#e8c474'},true,{z:34,owner:'player'});
      }
    }
    if(m?.sgFlak&&!bullet.child){
      const rad=(m.sgFlakRadius||68)*(1+(combos.explosionRadius||0))*(m.blastRadiusMult||1);
      const bDmg=damage*(m.sgFlakDmg||.75)*(1+(combos.explosionDamage||0))*(m.blastMult||1);
      api.pulse(enemy,rad,bDmg,m.sgNukeShell?'#ff6e54':'#f59c52','player');
      if(m.sgNukeShell){api.shake(8);api.boom?.('grenade');}
      if(m.sgFlakCluster&&now>=(ks.timers.sgCluster||0)){
        ks.timers.sgCluster=now+.18;
        spawnCluster(api,enemy,m.sgFlakCluster,bDmg*.55,Math.max(46,rad*.6),'#f59c52');
      }
      if(m.sgFlakNapalm&&now>=(ks.timers.sgFlakField||0)){
        ks.timers.sgFlakField=now+.30;
        api.addField({kind:'ember',x:enemy.x,y:enemy.y,r:rad*.75,life:3,max:3,dps:bDmg*.4,owner:'player',tick:.12,color:'#ff8e47'});
      }
      if(m.sgFlakShrapnel&&now>=(ks.timers.sgShrapnel||0)){
        ks.timers.sgShrapnel=now+.14;
        for(let i=0;i<m.sgFlakShrapnel;i++)api.spawnBullet(enemy.x,enemy.y,i*TAU/m.sgFlakShrapnel+Math.random()*.3,bDmg*.55,{magGlow:'#f5c575',pierce:1},true,{z:32,owner:'player'});
      }
      if(m.sgFlakMine&&now>=(ks.timers.sgMine||0)){
        ks.timers.sgMine=now+.22;
        api.queuePulse({at:now+1.2,x:enemy.x,y:enemy.y,radius:rad*.95,damage:bDmg*1.2,color:'#ff8a4c',owner:'player'});
      }
      if(m.sgFlakVortex&&now>=(ks.timers.sgVortex||0)){
        ks.timers.sgVortex=now+.22;
        for(const other of api.neighbors(enemy,rad*1.25)){
          if(other.dead)continue;
          const d=Math.hypot(other.x-enemy.x,other.y-enemy.y);
          const f=Math.min(.75,rad*.7/Math.max(1,d))*(other.kind==='boss'?.22:1);
          other.x+=(enemy.x-other.x)*f;other.y+=(enemy.y-other.y)*f;
        }
        api.queuePulse({at:now+.28,x:enemy.x,y:enemy.y,radius:rad*.9,damage:bDmg*1.1,color:'#c19bff',owner:'player'});
      }
    }
    if(m?.sgTeslaChain&&!bullet.child&&now>=(ks.timers.sgTesla||0)){
      ks.timers.sgTesla=now+.06;
      if(!enemy.dead)IronStatus.apply(enemy,'shock',.45);
      const targets=api.neighbors(enemy,175).filter(t=>t.id!==enemy.id).slice(0,m.sgTeslaChain);
      let prev=enemy;
      for(const t of targets){
        api.bolt({x:prev.x,y:prev.y,tx:t.x,ty:t.y,life:.18,max:.18,color:'#c59bff'});
        api.damage(t,damage*(m.sgTeslaDmg||.62),'player','shock',false,'status');
        IronStatus.apply(t,'shock',.45);
        prev=t;
      }
      if(m.sgThunderDrop&&now>=(ks.timers.sgThunder||0)){
        ks.timers.sgThunder=now+.12;
        const dropTargets=api.neighbors(enemy,195).slice(0,m.sgThunderDrop);
        if(!dropTargets.length&&!enemy.dead)dropTargets.push(enemy);
        else if(!enemy.dead&&enemy.kind==='boss'&&!dropTargets.includes(enemy))dropTargets[0]=enemy;
        for(const t of dropTargets){
          api.bolt({x:t.x,y:t.y,vertical:true,life:.28,max:.28,color:'#d8b8ff'});
          api.pulse(t,76,damage*(m.sgThunderDmg||2.2),'#c59bff','player');
        }
      }
    }
    if(m?.sgCryo&&!enemy.dead){
      IronStatus.apply(enemy,'chill',2.6,.55);
      if(m.sgPierceSplit&&bullet.piercedCount>0){
        const ba=Math.atan2(bullet.vy,bullet.vx);
        for(const s of [-.45,.45])api.spawnBullet(enemy.x,enemy.y,ba+s,damage*.6,{magGlow:'#8ef0ff',chill:.45},true,{z:36,owner:'player'});
      }
    }

    // Keystone: Grenade Cannon explosion on hit
    if(bullet.isCannonGrenade&&m?.grenadeCannon){
      const col=m.gcColor||'#f59c52';
      const sizeBoost=Math.max(1,bullet.r/14);
      const rad=Math.min(340,(m.gcRadius||80)*(1+(combos.explosionRadius||0)+(combos.grenadeRadius||0))*(m.blastRadiusMult||1)*(1+(sizeBoost-1)*.25));
      const bossMult=m.gcBossMult&&(enemy.kind==='boss'||enemy.elite)?m.gcBossMult:1;
      const blastDmg=damage*bossMult*(1+(combos.explosionDamage||0)+(combos.grenadeDamage||0))*(m.blastMult||1);
      api.pulse(enemy,rad,blastDmg,col,'player');
      api.ring(enemy.x,enemy.y,rad*.55,'#fff2c6',.28);
      if(m.gcNuke){api.ring(enemy.x,enemy.y,rad*1.15,'#ff6e54',.55);api.shake(13);api.hitstop?.(.042);api.boom?.('grenade');}
      else api.shake(4.5);
      if(m.gcCluster){
        spawnCluster(api,enemy,m.gcCluster,blastDmg*(m.gcClusterDmg||.48),Math.max(48,rad*.52),col);
      }
      if(m.gcNapalm){
        api.addField({kind:'ember',x:enemy.x,y:enemy.y,r:rad*.72,life:3,max:3,dps:blastDmg*.42,owner:'player',tick:.1,color:'#ff8e47'});
      }
      if(m.gcGravityPull){
        const pullR=rad*1.28;
        api.ring(enemy.x,enemy.y,pullR,'#c19bff',.42);
        for(const other of api.neighbors(enemy,pullR)){
          if(other.dead)continue;
          const d=Math.hypot(other.x-enemy.x,other.y-enemy.y);
          const f=Math.min(.84,pullR*.72/Math.max(1,d))*(other.kind==='boss'?.24:1);
          other.x+=(enemy.x-other.x)*f;other.y+=(enemy.y-other.y)*f;
        }
        api.queuePulse({at:G.time+.34,x:enemy.x,y:enemy.y,radius:rad*.92,damage:blastDmg*(m.gcSecondBlast||1.25),color:'#c19bff',owner:'player'});
      }
    }
  }

  function onKill({api,G,armory,enemy,source}){
    if(source==='rescue')return;
    const combos=armory.synergies().bonuses;
    const ks=G.keystone,m=mods(G);
    const now=G.time,dmg=api.weaponDamage();

    // Feed: Kill Refill
    if(combos.killRefill&&G.reload===0&&Math.random()<combos.killRefill){
      G.ammo=Math.min(G.magazineSize,G.ammo+2);
    }
    // Crew: Crew Tempo
    if(combos.crewTempo){
      for(const npc of api.companions())if(npc.seat!=='front')npc.fire=Math.max(0,(npc.fire||0)-combos.crewTempo);
    }
    // Burn: Inferno Pillar Apex
    if(combos.infernoPillar&&IronStatus.has(enemy,'burn')&&now>=(G.synergyReady.inferno||0)){
      G.synergyReady.inferno=now+combos.infernoPillar.cooldown;
      const {radius,damage:mult}=combos.infernoPillar;
      api.pulse(enemy,radius,dmg*mult,'#ff8c47','player');
      api.addField({kind:'ember',x:enemy.x,y:enemy.y,r:radius*.8,life:3,max:3,dps:dmg*.75,owner:'player',tick:.1,color:'#ff8e47'});
    }
    // Chill: Absolute Zero Ice Shatter Apex
    if(combos.iceShatter&&IronStatus.has(enemy,'chill')&&now>=(G.synergyReady.iceShatter||0)){
      G.synergyReady.iceShatter=now+combos.iceShatter.cooldown;
      const {count,damage:mult}=combos.iceShatter;
      for(let i=0;i<count;i++){
        api.spawnBullet(enemy.x,enemy.y,i*TAU/count,dmg*mult,{magGlow:'#98e3f2',cryo:2,pierce:1},true,{z:36,owner:'player',exclude:[enemy.id]});
      }
    }

    // Keystone: Vampire Leech, Frenzy, Blood Nova, Over-Shield
    if(m?.leechKills){
      ks.killCount=(ks.killCount||0)+1;
      if(ks.killCount%m.leechKills===0){
        if(m.overShield&&G.hp>=G.maxHp-.1){
          ks.shieldMax=G.maxHp;
          ks.shield=Math.min(ks.shieldMax,(ks.shield||0)+2.5);
          if(m.shieldBurst&&ks.shield>=ks.shieldMax-.1){
            api.pulse(G,m.shieldBurstRadius||210,dmg*(m.shieldBurstDmg||3.5),'#f06c7a','player');
          }
        }else api.heal(1);
      }
    }
    if(m?.frenzyCap){
      ks.frenzy=Math.min(m.frenzyCap,(ks.frenzy||0)+1);
      ks.frenzyUntil=now+4.5;
    }
    if(m?.bloodNova&&Math.hypot(enemy.x-G.x,enemy.y-G.y)<=240){
      api.pulse(enemy,m.bloodNovaRadius||95,dmg*1.2,'#f06c7a','player');
    }

    // Keystone: Rammer Reset on dash kills
    if(m?.ramResetKills&&G.boost>0){
      ks.dashKills=(ks.dashKills||0)+1;
      if(ks.dashKills>=m.ramResetKills){G.boostCd=0;ks.dashKills=0;api.ring(G.x,G.y,85,'#ffd482',.4);}
    }

    // Keystone: Elemental Harvest XP bonus
    if(m?.statusXpBonus&&(IronStatus.has(enemy,'burn')||IronStatus.has(enemy,'chill')||IronStatus.has(enemy,'shock'))){
      api.addXP(IronProgress.XP_REWARDS[enemy.kind]||1);
    }

    // Shotgun Key Parts onKill: Cryo shatter shards/nova & Solar burn chain detonate
    if(m?.sgCryoShards&&IronStatus.has(enemy,'chill')&&now>=(ks.timers.sgCryoKill||0)){
      ks.timers.sgCryoKill=now+(m.sgAvalanche?.06:.16);
      const count=m.sgCryoShards;
      for(let i=0;i<count;i++){
        api.spawnBullet(enemy.x,enemy.y,i*TAU/count+Math.random()*.35,dmg*.72,{magGlow:'#8ef0ff',cryo:m.sgAvalanche?2:1,pierce:1},true,{z:36,owner:'player',exclude:[enemy.id]});
      }
      if(m.sgCryoNova){
        api.pulse(enemy,m.sgCryoNova,dmg*1.35,'#7de6ff','player');
        if(m.sgAvalanche){
          for(const t of api.neighbors(enemy,m.sgCryoNova))if(!t.dead)IronStatus.apply(t,'chill',2.4,.55);
        }
      }
    }
    if(m?.solarDetonate&&IronStatus.has(enemy,'burn')&&now>=(ks.timers.sgSolar||0)){
      ks.timers.sgSolar=now+.22;
      const burning=api.neighbors(enemy,280).filter(t=>!t.dead&&IronStatus.has(t,'burn')).slice(0,5);
      for(const t of burning)api.pulse(t,105,dmg*1.55,'#ff7842','player');
    }
  }

  function onExplosion({api,G,armory,point,damage,radius,isCluster=false}){
    if(isCluster)return;
    const combos=armory.synergies().bonuses,m=mods(G),now=G.time;
    if(combos.clusterBombs&&now>=(G.synergyReady.cluster||0)){
      G.synergyReady.cluster=now+combos.clusterBombs.cooldown;
      spawnCluster(api,point,combos.clusterBombs.count,damage*combos.clusterBombs.damage,combos.clusterBombs.radius,'#f59f76');
    }
    if(m?.ksCluster&&now>=(G.keystone.timers.cluster||0)){
      G.keystone.timers.cluster=now+.55;
      spawnCluster(api,point,m.ksCluster,damage*.58,64,'#ff9a59');
    }
  }

  function onReload({api,G,armory}){
    const combos=armory.synergies().bonuses;
    if(combos.reloadNova){
      const {count,damage:mult,haste}=combos.reloadNova,dmg=api.weaponDamage()*mult;
      api.ring(G.x,G.y,90,'#b5d2f3',.38);
      for(let i=0;i<count;i++){
        api.spawnBullet(G.x,G.y,i*TAU/count,dmg,{magGlow:'#b5d2f3',pierce:2},true,{z:44,owner:'player'});
      }
      if(haste){G.activeReloadUntil=Math.max(G.activeReloadUntil||0,G.time+2.5);G.activeReloadRate=Math.max(G.activeReloadRate||0,haste);}
    }
  }

  function onDash({api,G}){
    const m=mods(G),ks=G.keystone,dmg=api.weaponDamage();
    ks.dashKills=0;
    if(m?.dashInstantReload&&G.ammo<G.magazineSize){api.finishReload(true);}
    if(m?.dashGrenades){
      for(let i=0;i<m.dashGrenades;i++){
        api.spawnAutoGrenade(G.boostHeading+i*TAU/m.dashGrenades,dmg*2.2,92,'#f2a55a');
      }
    }
    if(m?.dashMines){
      for(let i=0;i<m.dashMines;i++){
        ks.mines.push({x:G.x+Math.cos(i*TAU/m.dashMines)*35,y:G.y+Math.sin(i*TAU/m.dashMines)*35,r:105,dmg:dmg*2.4,life:12,pull:true});
      }
    }
    if(m?.nitroSeconds)ks.nitroUntil=G.time+m.nitroSeconds;
    if(m?.sgDashDoubleShot)ks.dashShotUntil=G.time+3.0;
    if(m?.sgDashPellets){
      for(let i=0;i<m.sgDashPellets;i++){
        api.spawnBullet(G.x,G.y,G.boostHeading+i*TAU/m.sgDashPellets,dmg*.95,{magGlow:'#f08e5a',pierce:1},true,{z:40,owner:'player'});
      }
    }
    if(m?.hullWarpBlast){
      api.pulse(G,m.hullWarpBlast,dmg*(m.hullWarpDmg||2.6),'#80d8ff','ram');
      for(const e of api.neighbors(G,m.hullWarpBlast))if(!e.dead)IronStatus.apply(e,'shock',.75);
    }
    if(m?.stasisEvery)triggerStasis(api,G,m);
  }

  function onDashEnd({api,G,armory}){
    const m=mods(G);
    const combos=armory?.synergies?.().bonuses;
    if(m?.sgDashDoubleShot)G.keystone.dashShotUntil=G.time+2.8;
    if(m?.dashEndNova){
      api.pulse(G,m.dashNovaRadius||135,api.weaponDamage()*(m.dashNovaDmg||2.4),'#e8a85c','ram');
    }
    if(m?.hullWarpBlast){
      api.pulse(G,m.hullWarpBlast,api.weaponDamage()*(m.hullWarpDmg||2.6),'#80d8ff','ram');
      for(const e of api.neighbors(G,m.hullWarpBlast))if(!e.dead)IronStatus.apply(e,'shock',.85);
    }
    if(m?.hullBlackholeDash){
      G.keystone.mines.push({x:G.x,y:G.y,r:m.hullEmpRadius||235,dmg:api.weaponDamage()*(m.hullEmpDmg||3.1),life:3.0,pull:true,blackHole:true});
      api.ring(G.x,G.y,110,'#9ec8ff',.48);
    }
    if(combos?.chassisCharge){
      G.crewShield=Math.max(G.crewShield||0,combos.chassisCharge.shield||10);
      G.crewShieldUntil=Math.max(G.crewShieldUntil||0,G.time+5);
      api.ring(G.x,G.y,92,'#8ecae6',.42);
    }
  }

  function triggerStasis(api,G,m){
    const dur=m.stasisDur||2;
    G.keystone.stasisUntil=G.time+dur;
    api.ring(G.x,G.y,310,'#c6a4ff',.55);
    for(const e of api.enemies()){
      if(!e.dead&&Math.hypot(e.x-G.x,e.y-G.y)<=310){
        e.stasisUntil=Math.max(e.stasisUntil||0,G.time+dur);
      }
    }
  }

  function onTick({api,G,armory,dt,firing}){
    const combos=armory.synergies().bonuses,ks=G.keystone,m=mods(G),now=G.time,dmg=api.weaponDamage();
    if(ks.frenzy>0&&now>=ks.frenzyUntil)ks.frenzy=0;

    // 1) Overheat cooling, frost vent, magma trail
    if(m?.infiniteAmmo){
      if(ks.overheated&&now>=ks.coolAt)ks.overheated=false;
      if(!firing&&ks.heat>0){
        const wasHot=ks.heat>=.65;
        ks.heat=Math.max(0,ks.heat-dt*(m.fastCool?1.1:.35));
        if(m.frostCoolNova&&wasHot&&ks.heat<.25&&now>=(ks.timers.frostVent||0)){
          ks.timers.frostVent=now+1.4;
          api.pulse(G,165,dmg*2.4,'#98e3f2','player');
          for(let i=0;i<(m.frostCoolShards||10);i++){
            api.spawnBullet(G.x,G.y,i*TAU/(m.frostCoolShards||10),dmg*1.3,{magGlow:'#a4edff',cryo:2,pierce:1},true,{z:40,owner:'player'});
          }
        }
      }
      if(m.magmaTrail&&ks.heat>=.55&&Math.hypot(G.vx,G.vy)>35&&now>=(ks.timers.magma||0)){
        ks.timers.magma=now+.32;
        api.addField({kind:'ember',x:G.x,y:G.y,r:46,life:2.6,max:2.6,dps:dmg*.8,owner:'player',tick:.1,color:'#ff7c3a'});
      }
    }

    // 2) (Autoturret AI moved to top HUD test toggle)

    // 3) Rammer: dash fire trail & quakes
    if(G.boost>0){
      if(m?.dashFireTrail&&now>=(ks.timers.dashFire||0)){
        ks.timers.dashFire=now+.09;
        api.addField({kind:'ember',x:G.x,y:G.y,r:62,life:3,max:3,dps:dmg*1.1,owner:'player',tick:.1,color:'#ff8e42'});
      }
      if(m?.ramQuakes&&now>=(ks.timers.quake||0)){
        ks.timers.quake=now+.11;
        api.pulse(G,105,dmg*1.4,'#f0b367','ram');
      }
      if(m?.csDashSpin&&now>=(ks.timers.dashSpin||0)){
        ks.timers.dashSpin=now+.10;
        api.meleeSpin?.(dmg*1.25,'#f0a45a');
      }
      if(combos.chassisCharge&&now>=(ks.timers.chassisCharge||0)){
        const cc=combos.chassisCharge;
        ks.timers.chassisCharge=now+(cc.omega?.11:.14);
        api.pulse(G,cc.radius||135,dmg*(cc.damage||1.45),'#8ecae6','ram');
      }
    }
    if(combos.chassisCharge?.omega&&Math.hypot(G.vx||0,G.vy||0)>42&&now>=(ks.timers.chassisCrush||0)){
      ks.timers.chassisCrush=now+.14;
      const fx=G.x+Math.cos(G.hull||0)*44,fy=G.y+Math.sin(G.hull||0)*44;
      for(const e of api.neighbors({x:fx,y:fy},58)){
        if(e.dead)continue;
        api.damage(e,dmg*1.55,'ram',null,false,'vehicle');
        api.push(e,G.x,G.y,38);
      }
    }
    if(m?.csOrbitSaws&&now>=(ks.timers.orbitSaw||0)){
      ks.timers.orbitSaw=now+.18;
      const count=m.csOrbitSaws,rad=118;
      for(let i=0;i<count;i++){
        const a=now*5.2+i*TAU/count,sx=G.x+Math.cos(a)*rad,sy=G.y+Math.sin(a)*rad;
        api.ring(sx,sy,18,'#ffaa68',.14);
        for(const e of api.neighbors({x:sx,y:sy},28))api.damage(e,dmg*.75,'player',null,false,'blast');
      }
    }

    // 4) Elemental: Storm Weaver & Tempest Domain
    if(m?.autoStormEvery&&now>=(ks.timers.storm||0)){
      ks.timers.storm=now+m.autoStormEvery;
      const afflicted=api.enemies().filter(e=>!e.dead&&(IronStatus.has(e,'burn')||IronStatus.has(e,'chill')||IronStatus.has(e,'shock'))&&Math.hypot(e.x-G.x,e.y-G.y)<460);
      const pick=afflicted[Math.floor(Math.random()*afflicted.length)];
      if(pick){
        const colors=['#ff9452','#98e3f2','#c9b3f6'];
        const col=colors[Math.floor(Math.random()*3)];
        api.bolt({x:pick.x,y:pick.y,vertical:250,color:col,life:.36,max:.36});
        api.pulse(pick,82,dmg*(m.autoStormDmg||2),'#82e8c0','player');
      }
    }
    if(m?.tempestAura&&now>=(ks.timers.aura||0)){
      ks.timers.aura=now+.45;
      const r=m.tempestRadius||155;
      api.ring(G.x,G.y,r,'#82e8c0',.35);
      for(const e of api.neighbors(G,r)){
        api.damage(e,dmg*.65,'player',null,false,'status');
        if(!e.dead){IronStatus.apply(e,'burn',2,dmg*.3,'player');IronStatus.apply(e,'chill',1.5,.35);}
      }
    }

    // 5) Commander: Escort Drones, Grand Salvo, Field Fortress
    if(m?.escortDrones&&now>=(ks.timers.drone||0)){
      ks.timers.drone=now+.85;
      const mult=m.droneDmgMult||1;
      for(let i=0;i<m.escortDrones;i++){
        const a=now*1.8+i*TAU/m.escortDrones;
        const dx=G.x+Math.cos(a)*78,dy=G.y+Math.sin(a)*78;
        const t=api.nearest(dx,dy,420);
        if(t){
          api.bolt({x:dx,y:dy,tx:t.x,ty:t.y,life:.16,max:.16,color:'#9fb8ff'});
          api.damage(t,dmg*1.15*mult,'helper',null,false,'crew');
          if(m.syncBeam&&!t.dead){
            api.bolt({x:G.x,y:G.y,tx:t.x,ty:t.y,life:.18,max:.18,color:'#c8dcff'});
            api.damage(t,dmg*.9,'player',null,false,'crew');
          }
        }
      }
    }
    if(m?.grandSalvoEvery&&now>=(ks.timers.salvo||0)){
      ks.timers.salvo=now+m.grandSalvoEvery;
      api.ring(G.x,G.y,130,'#9fb8ff',.45);
      for(const t of api.enemies().filter(e=>!e.dead&&Math.hypot(e.x-G.x,e.y-G.y)<520).slice(0,8)){
        api.bolt({x:G.x,y:G.y,tx:t.x,ty:t.y,life:.26,max:.26,color:'#b7ccff'});
        api.damage(t,dmg*(m.grandSalvoMult||3),'helper',null,true,'crew');
      }
    }
    if(m?.fortressRegen)api.heal(m.fortressRegen*dt);
    if(m?.fortressShieldEvery&&now>=(ks.timers.fortress||0)){
      ks.timers.fortress=now+m.fortressShieldEvery;
      G.crewShield=Math.max(G.crewShield||0,12);G.crewShieldUntil=now+4.5;
      api.ring(G.x,G.y,75,'#a9c4ff',.45);
    }

    // 5b) Chainsaw Chassis Key Parts: Iron Fortress Hull & Tracked Bulldozer Hull
    if(m?.hullGrindRadius&&now>=(ks.timers.hullGrind||0)){
      ks.timers.hullGrind=now+.34;
      const r=m.hullGrindRadius,gDmg=dmg*(m.hullGrindDmg||1.4)*.36;
      const hitList=api.neighbors(G,r);
      if(hitList.length){
        api.ring(G.x,G.y,r,'#89c9e8',.24);
        let healed=false;
        for(const e of hitList){
          api.damage(e,gDmg,'ram',null,false,'vehicle');
          api.push(e,G.x,G.y,22);
          if(m.hullGrindLeech&&!healed){api.heal(m.hullGrindLeech*.35);healed=true;}
        }
      }
    }
    if(m?.hullSpikeEvery&&now>=(ks.timers.hullSpike||0)){
      ks.timers.hullSpike=now+m.hullSpikeEvery;
      const count=m.hullSpikeCount||16;
      api.pulse(G,210,dmg*(m.hullSpikeDmg||1.8),'#89c9e8','ram');
      for(let i=0;i<count;i++){
        api.spawnBullet(G.x,G.y,i*TAU/count,dmg*(m.hullSpikeDmg||1.8)*.75,{magGlow:'#aee6ff',pierce:3},true,{z:36,owner:'player'});
      }
    }
    if(m?.hullAegisEvery&&now>=(ks.timers.hullAegis||0)){
      ks.timers.hullAegis=now+m.hullAegisEvery;
      ks.shieldMax=G.maxHp;
      ks.shield=Math.min(ks.shieldMax,(ks.shield||0)+G.maxHp*(m.hullAegisPct||.35));
      api.ring(G.x,G.y,88,'#89d8ff',.45);
      if(m.shieldBurst)api.pulse(G,m.shieldBurstRadius||230,dmg*(m.shieldBurstDmg||3.8),'#89d8ff','ram');
    }
    const moveSpeed=Math.hypot(G.vx||0,G.vy||0);
    if(m?.driveRoadkill&&moveSpeed>42&&now>=(ks.timers.driveRam||0)){
      ks.timers.driveRam=now+.12;
      const fx=G.x+Math.cos(G.hull||0)*46,fy=G.y+Math.sin(G.hull||0)*46;
      const crushR=62;
      for(const e of api.neighbors({x:fx,y:fy},crushR)){
        if(e.dead)continue;
        const wasBurn=IronStatus.has(e,'burn');
        const mult=(m.driveRoadkillDmg||1.8)*(e.kind==='boss'?(m.bossRamMult||1.5):1);
        api.damage(e,dmg*mult,'ram',null,false,'vehicle');
        api.push(e,G.x,G.y,44);
        if(e.dead){
          if(m.driveRoadkillHeal)api.heal(m.driveRoadkillHeal);
          if(m.roadkillSpeedCap){ks.roadkillSpeed=Math.min(m.roadkillSpeedCap,(ks.roadkillSpeed||0)+.06);ks.roadkillUntil=now+3.5;}
          if(m.driveRoadkillNova)api.pulse(e,m.driveRoadkillNova,dmg*1.75,'#f0ad52','ram');
          if(m.driveFireRoadkill&&wasBurn)api.pulse(e,m.driveFireRoadkill,dmg*2.2,'#ff7a38','ram');
        }
      }
    }
    if(ks.roadkillSpeed>0&&now>(ks.roadkillUntil||0))ks.roadkillSpeed=0;
    if(m?.driveFireTrail&&moveSpeed>45&&now>=(ks.timers.driveFire||0)){
      ks.timers.driveFire=now+.18;
      const rx=G.x-Math.cos(G.hull||0)*38,ry=G.y-Math.sin(G.hull||0)*38;
      api.addField({kind:'ember',x:rx,y:ry,r:m.driveFireWide?78:48,life:2.8,max:2.8,dps:dmg*.72,owner:'player',tick:.12,color:'#ff7c3a'});
    }

    // 5c) Chainsaw Chassis Key Parts: Sawblade Orbit Rig (`cs_saw_chassis`) & Electromagnetic Rail Rig (`cs_rail_chassis`)
    if(m?.hullOrbitSaws&&now>=(ks.timers.hullSaw||0)){
      ks.timers.hullSaw=now+.18;
      const count=m.hullOrbitSaws,rad=m.hullOrbitRadius||150,sDmg=dmg*(m.hullOrbitDmg||1.35)*.45;
      for(let i=0;i<count;i++){
        const a=now*4.6+i*TAU/count,sx=G.x+Math.cos(a)*rad,sy=G.y+Math.sin(a)*rad;
        api.ring(sx,sy,22,'#f2995a',.14);
        for(const e of api.neighbors({x:sx,y:sy},34)){
          if(e.dead)continue;
          if(m.hullSawShred)e.shredUntil=Math.max(e.shredUntil||0,now+4);
          api.damage(e,sDmg,'ram',null,false,'vehicle');
          if(e.dead&&m.hullSawBurst)api.pulse(e,m.hullSawBurst,dmg*1.35,'#f2a866','ram');
        }
      }
    }
    if(m?.hullSawThrowEvery&&now>=(ks.timers.hullSawThrow||0)){
      ks.timers.hullSawThrow=now+m.hullSawThrowEvery;
      const n=m.hullSawThrowCount||8;
      api.ring(G.x,G.y,96,'#ffb366',.34);
      for(let i=0;i<n;i++){
        api.spawnBullet(G.x,G.y,i*TAU/n+now*.6,dmg*1.55,{magGlow:'#ffb366',pierce:4},true,{z:36,owner:'player',radius:11});
      }
    }
    if(m?.hullWreckBalls&&now>=(ks.timers.hullWreck||0)){
      ks.timers.hullWreck=now+.22;
      const count=m.hullWreckBalls,rad=m.hullWreckRadius||135,wDmg=dmg*(m.hullWreckDmg||2.6)*.42;
      for(let i=0;i<count;i++){
        const a=now*3.1+i*TAU/count,bx=G.x+Math.cos(a)*rad,by=G.y+Math.sin(a)*rad;
        api.ring(bx,by,28,m.hullWreckFire?'#ff7838':'#d9c5a0',.18);
        if(m.hullWreckPull){
          for(const other of api.neighbors({x:bx,y:by},m.hullWreckPull)){
            if(other.dead)continue;
            const d=Math.hypot(other.x-bx,other.y-by)||1;
            const f=Math.min(.55,60/d)*(other.kind==='boss'?.18:1);
            api.move(other,other.x+(bx-other.x)*f,other.y+(by-other.y)*f,other.r);
          }
        }
        let hitAny=false;
        for(const e of api.neighbors({x:bx,y:by},42)){
          if(e.dead)continue;
          hitAny=true;
          const mult=e.kind==='boss'?(m.bossRamMult||1):1;
          api.damage(e,wDmg*mult,'ram',null,false,'vehicle');
          api.push(e,G.x,G.y,42);
        }
        if(hitAny&&m.hullWreckFire){
          api.pulse({x:bx,y:by},m.hullWreckFire,dmg*1.45,'#ff7a38','ram');
          api.addField({kind:'ember',x:bx,y:by,r:62,life:2.6,max:2.6,dps:dmg*.55,owner:'player',tick:.14,color:'#ff7a38'});
        }
      }
    }
    if(m?.hullArcEvery&&now>=(ks.timers.hullArc||0)){
      ks.timers.hullArc=now+m.hullArcEvery;
      const near=api.neighbors(G,270).slice(0,m.hullArcCount||3);
      for(const t of near){
        api.bolt({x:G.x,y:G.y,tx:t.x,ty:t.y,life:.22,max:.22,color:'#80d8ff'});
        api.damage(t,dmg*(m.hullArcDmg||1.45),'player','shock',false,'vehicle');
        if(!t.dead)IronStatus.apply(t,'shock',.45);
      }
    }
    if(m?.hullMagnetRadius&&now>=(ks.timers.hullMag||0)){
      ks.timers.hullMag=now+.15;
      for(const e of api.neighbors(G,m.hullMagnetRadius)){
        if(e.dead)continue;
        const dx=G.x-e.x,dy=G.y-e.y,d=Math.hypot(dx,dy)||1;
        if(d>76){
          const pull=Math.min(26,d*.18)*(e.kind==='boss'?.2:1);
          api.move(e,e.x+dx/d*pull,e.y+dy/d*pull,e.r);
        }
      }
    }
    if(m?.hullEmpEvery&&now>=(ks.timers.hullEmp||0)){
      ks.timers.hullEmp=now+m.hullEmpEvery;
      const r=m.hullEmpRadius||200;
      api.pulse(G,r,dmg*(m.hullEmpDmg||2.4),'#80d8ff','ram');
      for(const e of api.neighbors(G,r))if(!e.dead)IronStatus.apply(e,'shock',m.hullEmpStun||.65);
    }
    if(m?.hullLaserWings&&now>=(ks.timers.hullLaser||0)){
      ks.timers.hullLaser=now+.14;
      const wings=m.hullLaserWings,len=m.hullLaserRadius||185,lDmg=dmg*(m.hullLaserDmg||1.75)*.32;
      for(let i=0;i<wings;i++){
        const a=now*2.8+i*TAU/wings,ex=G.x+Math.cos(a)*len,ey=G.y+Math.sin(a)*len;
        api.bolt({x:G.x,y:G.y,tx:ex,ty:ey,life:.16,max:.16,color:'#92ecff'});
        for(const e of api.neighbors(G,len+24)){
          if(!e.dead&&api.segDist(e.x,e.y,G.x,G.y,ex,ey)<=e.r+18)api.damage(e,lDmg,'player','shock',false,'vehicle');
        }
      }
    }

    // Crew Synergy Barrage Apex
    if(combos.crewBarrage&&now>=(G.synergyReady.crewBarrage||0)&&api.companions().some(c=>c.seat!=='front')){
      G.synergyReady.crewBarrage=now+combos.crewBarrage.cooldown;
      for(const npc of api.companions()){if(npc.seat!=='front')npc.fire=0;}
      api.ring(G.x,G.y,85,'#9fbaf8',.36);
    }

    // 6) Vampire: Blood Saw & Auto-Shield
    if(m?.bloodSaw&&ks.frenzy>=20&&now>=(ks.timers.saw||0)){
      ks.timers.saw=now+.22;
      api.ring(G.x,G.y,108,'#f06c7a',.2);
      for(const e of api.neighbors(G,108))api.damage(e,dmg*.85,'player',null,false,'blast');
    }
    if(m?.autoShieldEvery&&now>=(ks.timers.shield||0)){
      ks.timers.shield=now+m.autoShieldEvery;
      ks.shieldMax=G.maxHp;ks.shield=Math.min(ks.shieldMax,(ks.shield||0)+G.maxHp*.45);
      api.ring(G.x,G.y,72,'#f79ea8',.4);
    }

    // 7) Ricochet: Orbit Sawblades
    if(ks.orbitals.length){
      for(const orb of ks.orbitals){
        orb.life-=dt;orb.angle+=dt*6.2;
        const ox=G.x+Math.cos(orb.angle)*orb.radius,oy=G.y+Math.sin(orb.angle)*orb.radius;
        if((orb.vis=(orb.vis||0)-dt)<=0){api.ring(ox,oy,10,'#6ee6d8',.11);orb.vis=.07;}
        if((orb.hitCd=(orb.hitCd||0)-dt)<=0){
          for(const e of api.neighbors({x:ox,y:oy},26)){
            api.damage(e,orb.damage,'player',null,false,'blast');
            api.ring(ox,oy,22,'#6ee6d8',.18);
            orb.hitCd=.16;break;
          }
        }
      }
      ks.orbitals=ks.orbitals.filter(o=>o.life>0);
    }

    // 8) Demolition: Mines (Mine Layer, Black Hole Mines, Crawler Mines)
    if(m?.mineEvery&&Math.hypot(G.vx,G.vy)>30&&now>=(ks.timers.mine||0)&&ks.mines.length<(m.mineMax||12)){
      ks.timers.mine=now+m.mineEvery;
      ks.mines.push({x:G.x,y:G.y,r:m.mineRadius||105,dmg:dmg*2.2*(m.blastMult||1),life:14,pull:!!(m.minePull||m.blackHoleMines),blackHole:!!m.blackHoleMines,crawler:!!m.crawlerMines});
    }
    if(ks.mines.length){
      for(const mine of ks.mines){
        mine.life-=dt;
        if((mine.vis=(mine.vis||0)-dt)<=0){api.ring(mine.x,mine.y,mine.blackHole?22:14,mine.blackHole?'#c6a4ff':'#f2995a',.22);mine.vis=.22;}
        if(mine.crawler){
          const t=api.nearest(mine.x,mine.y,260);
          if(t){const a=Math.atan2(t.y-mine.y,t.x-mine.x);mine.x+=Math.cos(a)*165*dt;mine.y+=Math.sin(a)*165*dt;}
        }
        if(mine.blackHole){
          for(const e of api.neighbors(mine,mine.r*1.15)){
            const dx=mine.x-e.x,dy=mine.y-e.y,d=Math.hypot(dx,dy)||1;
            api.move(e,e.x+dx/d*95*dt,e.y+dy/d*95*dt,e.r);
          }
        }
        const trigger=api.nearest(mine.x,mine.y,36);
        if(trigger||mine.life<=0){
          mine.dead=true;
          if(mine.pull){
            for(const e of api.neighbors(mine,mine.r)){
              const dx=mine.x-e.x,dy=mine.y-e.y,d=Math.hypot(dx,dy)||1;
              api.move(e,e.x+dx/d*Math.min(d*.7,55),e.y+dy/d*Math.min(d*.7,55),e.r);
            }
          }
          api.pulse(mine,mine.r,mine.dmg,'#f2995a','player');
        }
      }
      ks.mines=ks.mines.filter(mine=>!mine.dead);
    }

    // 9) Chrono: Time Echoes & Stasis Field & Void Collapse
    if(ks.echoes.length){
      const due=ks.echoes.filter(ec=>ec.at<=now);
      ks.echoes=ks.echoes.filter(ec=>ec.at>now);
      for(const ec of due){
        if(ec.melee&&api.meleeEcho){api.meleeEcho(ec.angle,ec.damage,ec.color);continue;}
        const orig=api.muzzle(ec.angle);
        api.spawnBullet(orig.x,orig.y,ec.angle,ec.damage,{magGlow:ec.color,pierce:1,isChronoEcho:true},true,{...orig,owner:'player'});
      }
    }
    if(m?.stasisEvery&&now>=(ks.timers.stasis||0)){
      ks.timers.stasis=now+m.stasisEvery;
      triggerStasis(api,G,m);
    }
    if(m?.voidCollapse){
      for(const e of api.enemies()){
        if(!e.dead&&e.stasisBank>0&&!(e.stasisUntil>now)){
          const burst=e.stasisBank;e.stasisBank=0;
          api.pulse(e,105,burst,'#d7b8ff','player');
        }
      }
    }
  }

  function onHurt({api,G,damage}){
    const ks=G.keystone,m=mods(G);
    if(!m)return damage;
    let rem=damage*(m.hullReduction?Math.max(.35,1-m.hullReduction):1);
    if(m.thornBurstRadius){
      api.pulse(G,m.thornBurstRadius,api.weaponDamage()*(m.thornBurstDmg||2.6),'#89c9e8','ram');
      if(m.thornLeech)api.heal(m.thornLeech);
    }
    if(ks.shield>0){
      const abs=Math.min(ks.shield,rem);
      ks.shield-=abs;rem-=abs;
      api.ring(G.x,G.y,68,'#89d8ff',.35);
      if(m.shieldBurst)api.pulse(G,m.shieldBurstRadius||210,api.weaponDamage()*(m.shieldBurstDmg||3.5),'#89d8ff','ram');
    }
    return rem;
  }

  function tryRevive({api,G}){
    const ks=G.keystone,m=mods(G);
    if(m?.undyingRevive&&!ks.reviveUsed){
      ks.reviveUsed=true;
      G.hp=G.maxHp*.6;
      ks.shieldMax=G.maxHp;ks.shield=G.maxHp*.5;
      api.pulse(G,240,api.weaponDamage()*5,'#f06c7a','player');
      api.banner('❖ 불멸의 심장 발동 · 무적 부활!');
      return true;
    }
    return false;
  }

  globalThis.IronKeystoneCombat={mods,onFire,modifyDirectDamage,onBulletHit,onKill,onExplosion,onReload,onDash,onDashEnd,onTick,onHurt,tryRevive};
})();
