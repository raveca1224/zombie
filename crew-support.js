/* Companion equipment. The source is captured at release and stays attached to effects. */
(() => {
  'use strict';
  const MAX_ITEMS=52;
  const TAU=Math.PI*2;

  class Support {
    constructor(api){
      this.api=api;
      this.items=[];
    }
    clear(){this.items=[];}
    add(item){
      if(item?.kind==='drone'&&this.api.vehicle?.()?.weapon?.id==='chainsaw')return false;
      if(this.items.length>=MAX_ITEMS)return false;
      this.items.push(item);
      return true;
    }
    targets(x,y,radius,owner){
      return this.api.nearby(x,y,radius+65).filter(e=>
        !e.dead&&(owner!=='rescue'||e.kind!=='boss')&&Math.hypot(e.x-x,e.y-y)<=radius+e.r
      );
    }
    acquire(x,y,range,owner,priority='close',excluded=null){
      let target=null,score=Infinity;
      const vehicle=this.api.vehicle(),focus=owner==='helper'&&vehicle.crewFocus?.until>vehicle.time?vehicle.crewFocus:null;
      for(const e of this.api.nearby(x,y,range)){
        if(e.dead||(owner==='rescue'&&e.kind==='boss')||excluded?.has(e.id))continue;
        const distance=Math.hypot(e.x-x,e.y-y);
        if(distance>range)continue;
        const priorityScore=priority==='boss'&&e.kind==='boss'?distance-20000:e.id===focus?.id?-10000:
          priority==='heavy'?distance-Math.min(1200,e.maxHp||e.hp)*1.6:distance;
        if(priorityScore<score){score=priorityScore;target=e;}
      }
      return target;
    }
    shock(x,y,weapon,owner){
      this.api.ring(x,y,weapon.radius,weapon.color,.42);
      for(const e of this.targets(x,y,weapon.radius,owner)){
        this.api.damage(e,weapon.damage,owner);
        if(e.dead)continue;
        if(weapon.push)this.api.push(e,x,y,weapon.push);
        if(weapon.slow)this.api.status(e,'chill',2.4,weapon.slow);
        else if(!weapon.push)this.api.status(e,'shock',.42);
      }
    }
    use(npc,pose,origin,target,owner,w=npc.weapon){
      const action=w.action,vehicle=this.api.vehicle();
      if(action==='repair'){
        if(owner==='helper'&&vehicle.maxHp-vehicle.hp>=2){
          this.api.heal(w.heal);
          if(w.pulse)this.shock(vehicle.x,vehicle.y,w,owner);
          if(w.shield)this.shield(vehicle,w.shield,3.2);
          this.api.ring(vehicle.x,vehicle.y,65,w.color,.65);
          return true;
        }
        if(!target||owner==='helper'&&!w.pulse||Math.hypot(target.x-pose.x,target.y-pose.y)>w.radius+target.r)return false;
        this.shock(pose.x,pose.y,w,owner);
        return true;
      }
      if(!target)return false;

      switch(action){
        case 'barrier':
          if(owner==='helper'){
            this.shield(vehicle,w.shield,w.duration);
            if(w.pulse)this.shock(vehicle.x,vehicle.y,w,owner);
            if(w.heal)this.api.heal(w.heal);
            this.api.ring(vehicle.x,vehicle.y,64,w.color,.5);
          }else{
            if(Math.hypot(target.x-pose.x,target.y-pose.y)>w.radius+target.r)return false;
            this.shock(pose.x,pose.y,w,owner);
          }
          return true;
        case 'mark': {
          const affected=[target,...this.targets(target.x,target.y,w.markRange||215,owner).filter(e=>e!==target).slice(0,w.marks||0)];
          for(const enemy of affected){
            this.api.damage(enemy,w.damage,owner);
            this.api.status(enemy,'shock',w.stun);
            if(w.expose&&!enemy.dead)enemy.veteranMark={until:Math.max(enemy.veteranMark?.until||0,vehicle.time+4),bonus:Math.max(enemy.veteranMark?.bonus||0,w.expose)};
            this.api.bolt(origin,enemy,w.color);
          }
          return true;
        }
        case 'arc': {
          const used=new Set();
          let current=target,start=origin;
          for(let i=0;i<w.chain&&current;i++){
            this.api.bolt(start,current,w.color);
            this.api.damage(current,w.damage*(w.chain>=5?.87:.77)**i,owner);
            this.api.status(current,'shock',.32+(w.stun||0));
            used.add(current.id);
            start=current;
            current=this.acquire(start.x,start.y,w.jump,owner,'close',used);
          }
          return true;
        }
        case 'thermal': {
          const angle=Math.atan2(target.y-origin.y,target.x-origin.x);
          for(const e of this.targets(origin.x,origin.y,w.range,owner)){
            const heading=Math.atan2(e.y-origin.y,e.x-origin.x);
            const relative=Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle));
            if(Math.abs(relative)>w.halfAngle)continue;
            this.api.damage(e,w.damage,owner);
            this.api.status(e,'burn',w.duration,w.burn,owner);
          }
          this.add({kind:'cone',x:origin.x,y:origin.y,z:origin.z,angle,life:.25,duration:.25,weapon:w});
          return true;
        }
        case 'mine': {
          const angle=Math.atan2(target.y-pose.y,target.x-pose.x),dx=Math.cos(angle),dy=Math.sin(angle);
          const spacing=Math.max(72,w.radius*.42);
          let placed=false;
          for(let i=0;i<w.mines;i++){
            const side=(i%2?1:-1)*Math.ceil(i/2),spread=side*spacing,forward=20+Math.abs(side)*38;
            placed=this.add({kind:'mine',x:pose.x+dx*forward-dy*spread,y:pose.y+dy*forward+dx*spread,
              age:0,life:w.duration,owner,weapon:w})||placed;
          }
          return placed;
        }
        case 'drone':
          return this.syncDrones(npc,pose,w,owner,false)>0;
        case 'turret':
          return this.add({kind:action,x:pose.x,y:pose.y,z:16,age:0,life:w.duration,fire:0,owner,actorId:npc.id,weapon:w});
        case 'strike':
        case 'lob':
          return this.add({
            kind:action,x:origin.x,y:origin.y,z:origin.z,from:origin,
            tx:target.x,ty:target.y,age:0,life:w.flight,owner,weapon:w
          });
        case 'rocket': {
          const angle=Math.atan2(target.y-origin.y,target.x-origin.x);
          return this.add({kind:'rocket',x:origin.x,y:origin.y,z:origin.z,px:origin.x,py:origin.y,angle,remaining:w.range,weapon:w,owner});
        }
        default:return false;
      }
    }
    syncDrones(npc,pose,w,owner,persistent){
      if(this.api.vehicle?.()?.weapon?.id==='chainsaw')return 0;
      const fleet=this.items.filter(item=>item.roaming&&item.actorId===npc.id&&item.owner===owner&&!item.dead);
      const count=owner==='helper'?w.count:1;
      for(const drone of fleet){
        drone.weapon=w;
        if(persistent)drone.life=Infinity;
      }
      let launched=0;
      while(fleet.length+launched<count){
        const index=fleet.length+launched,phase=index*TAU/5+(npc.turret||0);
        if(!this.add({kind:'drone',roaming:true,x:pose.x,y:pose.y,z:83,age:0,life:persistent?Infinity:w.duration,
          fire:.2+index*.18,routeLeft:0,routeNumber:0,owner,actorId:npc.id,phase,weapon:w}))break;
        launched++;
      }
      return launched;
    }
    boostDrones(npc,tech,pose,w){
      if(this.api.vehicle?.()?.weapon?.id==='chainsaw')return;
      this.syncDrones(npc,pose,w,'helper',npc.seat!=='front');
      for(const drone of this.items){
        if(!drone.roaming||drone.actorId!==npc.id||drone.owner!=='helper'||drone.dead)continue;
        drone.boostUntil=this.api.vehicle().time+tech.duration;
        drone.signature=tech.level;
        if(npc.seat==='front')drone.life=Math.max(drone.life,tech.duration);
      }
    }
    shield(vehicle,amount,duration){
      const current=vehicle.time<vehicle.crewShieldUntil?vehicle.crewShield:0;
      vehicle.crewShield=Math.max(amount,current);
      vehicle.crewShieldUntil=Math.max(vehicle.crewShieldUntil,vehicle.time+duration);
    }
    explode(item){
      const {weapon:w,owner,x,y}=item;
      this.api.ring(x,y,w.radius,w.color,.48);
      if(!w.slow)this.api.blast(x,y,w.radius,w.color);
      for(const e of this.targets(x,y,w.radius,owner)){
        const falloff=Math.max(.64,1-.36*Math.hypot(e.x-x,e.y-y)/w.radius);
        const strong=e.kind==='boss'||['brute','shambler','splitter','bomber'].includes(e.kind);
        const role=e.kind==='boss'?(w.bossFactor??1):1;
        this.api.damage(e,w.damage*falloff*(strong?1+(w.elite||0):1)*role,owner);
        if(!e.dead&&w.push)this.api.push(e,x,y,w.push);
        if(w.stun)this.api.status(e,'shock',w.stun);
      }
      if(w.slow)this.add({kind:'frost',x,y,owner,weapon:w,life:w.duration,duration:w.duration,tick:.62});
    }
    patrol(item,anchor,dt){
      const w=item.weapon;
      item.routeLeft-=dt;
      if(item.routeLeft<=0||Math.hypot(item.routeX-item.x,item.routeY-item.y)<50){
        const leg=item.routeNumber++,heading=item.phase+leg*(1.05+.23*Math.sin(item.phase));
        const dx=Math.cos(heading),dy=Math.sin(heading),lead=item.owner==='rescue'?440:740+175*Math.sin(leg*1.47+item.phase);
        const guide={x:anchor.x+dx*lead,y:anchor.y+dy*lead};
        const claimed=new Set(this.items.filter(other=>other!==item&&other.roaming&&other.routeLeft>0).map(other=>other.routeTarget));
        let target=null,best=Infinity;
        const field=item.owner==='rescue'?this.targets(anchor.x,anchor.y,625,item.owner):(this.api.enemies?.()||[]);
        for(const e of field){
          if(e.dead)continue;
          const score=Math.hypot(e.x-guide.x,e.y-guide.y)+Math.hypot(e.x-item.x,e.y-item.y)*.32+
            (claimed.has(e.id)?640:0)+(e.kind==='boss'?2400:0);
          if(score<best){best=score;target=e;}
        }
        item.routeTarget=target?.id;
        item.routeX=target?.x??guide.x;
        item.routeY=target?.y??guide.y;
        item.routeLeft=Math.max(1.65,Math.min(5,Math.hypot(item.routeX-item.x,item.routeY-item.y)/w.cruise+.65));
      }
      const dx=item.routeX-item.x,dy=item.routeY-item.y,distance=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
      const step=Math.min(distance,w.cruise*dt);
      item.x+=Math.cos(angle)*step;item.y+=Math.sin(angle)*step;
      item.z=86+Math.sin(item.age*4+item.phase)*6;
      item.angle=angle;
      item.fire-=dt;
      if(item.fire>0)return;
      const target=this.targets(item.x,item.y,w.range,item.owner)
        .sort((a,b)=>((a.kind==='boss')-(b.kind==='boss'))*1800+Math.hypot(a.x-item.x,a.y-item.y)-Math.hypot(b.x-item.x,b.y-item.y))[0];
      if(!target){item.fire=.16;return;}
      const boosted=item.boostUntil>this.api.vehicle().time;
      const shot={...w,damage:w.damage*(boosted?1.3:1),radius:w.radius*(boosted?1.22:1),bossFactor:.35};
      if(!this.add({kind:'droneBomb',x:item.x,y:item.y,z:item.z,from:{x:item.x,y:item.y,z:item.z},
        tx:target.x,ty:target.y,age:0,life:.39,time:.39,owner:item.owner,weapon:shot}))return;
      item.fire=w.cadence*(boosted?.66:1);
      item.flash=.16;
    }
    deployableStep(item,dt){
      const w=item.weapon;
      if(item.kind==='drone'){
        const anchor=this.api.anchor(item.actorId,item.owner);
        if(!anchor)return false;
        if(item.roaming){this.patrol(item,anchor,dt);return true;}
        const angle=item.age*(item.signature?1.8:2.4)+(item.phase||0);
        const radius=item.signature?72:57;
        item.x=anchor.x+Math.cos(angle)*radius;
        item.y=anchor.y+Math.sin(angle)*radius;
        item.z=86+Math.sin(item.age*4+(item.phase||0))*6;
      }
      item.fire-=dt;
      const target=this.acquire(item.x,item.y,w.range,item.owner);
      if(!target)return true;
      item.angle=Math.atan2(target.y-item.y,target.x-item.x);
      if(item.fire>0)return true;
      if(item.kind==='turret'&&w.radius){
        this.explode({x:target.x,y:target.y,weapon:w,owner:item.owner});
        this.api.bolt(item,target,w.color);
      }else{
      const origin={x:item.x+Math.cos(item.angle)*9,y:item.y+Math.sin(item.angle)*9,z:item.z};
      const count=1+(w.shots||0);
      for(let i=0;i<count;i++)this.api.shot(origin,item.angle+(i-(count-1)/2)*.027,w.damage,target,item.owner,1650,w.range,w.pierce||0);
      }
      item.fire=w.cadence;
      item.flash=.09;
      return true;
    }
    update(dt){
      for(const item of this.items.slice()){
        if(!this.api.active())return;
        const w=item.weapon;
        if(item.kind==='rocket'){
          const step=Math.min(item.remaining,w.speed*dt);
          item.px=item.x;item.py=item.y;
          const x=item.x+Math.cos(item.angle)*step,y=item.y+Math.sin(item.angle)*step;
          const candidates=this.targets((x+item.x)/2,(y+item.y)/2,step/2+65,item.owner);
          const hit=this.api.firstHit(item.x,item.y,x,y,6,candidates);
          item.x=hit?.x??x;item.y=hit?.y??y;
          item.remaining-=step;
          if(hit)this.explode(item);
          if(hit||item.remaining<=1e-6)item.dead=true;
          continue;
        }

        item.life=Math.max(0,item.life-dt);
        item.age=(item.age||0)+dt;
        if(item.kind==='droneBomb'){
          const t=Math.min(1,item.age/item.time);
          item.x=item.from.x+(item.tx-item.from.x)*t;item.y=item.from.y+(item.ty-item.from.y)*t;item.z=item.from.z*(1-t*t);
          if(item.life===0)this.explode(item);
        }else if(item.kind==='lob'||item.kind==='strike'){
          const t=Math.min(1,item.age/w.flight);
          if(item.kind==='lob'){
            item.x=item.from.x+(item.tx-item.from.x)*t;
            item.y=item.from.y+(item.ty-item.from.y)*t;
            item.z=item.from.z*(1-t)+4*w.height*t*(1-t);
          }else{
            const dive=Math.max(0,(t-.54)/.46);
            item.x=item.tx-90*(1-dive);
            item.y=item.ty-72*(1-dive);
            item.z=255*(1-dive);
          }
          if(item.life===0){
            item.x=item.tx;item.y=item.ty;this.explode(item);
            for(let i=0;i<(w.satellites||0);i++){
              const angle=i*TAU/w.satellites+.4,reach=w.radius*.82;
              this.explode({...item,x:item.x+Math.cos(angle)*reach,y:item.y+Math.sin(angle)*reach,weapon:{...w,damage:w.damage*.58,radius:w.radius*.68,satellites:0}});
            }
          }
        }else if(item.kind==='mine'&&item.life>0&&item.age>=w.arm){
          if(this.targets(item.x,item.y,w.trigger,item.owner).length){this.explode(item);item.dead=true;}
        }else if((item.kind==='drone'||item.kind==='turret')&&item.life>0){
          item.flash=Math.max(0,(item.flash||0)-dt);
          if(!this.deployableStep(item,dt))item.dead=true;
        }else if(item.kind==='frost'&&item.life>0){
          item.tick-=dt;
          const pulse=w.frostPulse&&item.tick<=0;
          if(pulse)item.tick=.62;
          for(const e of this.targets(item.x,item.y,w.radius,item.owner)){
            if(pulse)this.api.damage(e,w.damage*w.frostPulse,item.owner);
            this.api.status(e,'chill',.28,w.slow);
          }
        }
        if(item.life===0)item.dead=true;
      }
      this.items=this.items.filter(item=>!item.dead);
    }
  }

  globalThis.IronCrewSupport={Support};
})();
