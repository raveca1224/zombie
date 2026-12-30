/* Decisions for a single city sortie. All movement, damage and rewards use game rules. */
(() => {
  'use strict';
  const city = IronBattleMaps.city, loot = IronLoot;
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const zero = {x:0,y:0};
  const density = item => {
    const def = loot.ITEMS[item.defId];
    return def.price / ((def.area || (def.w * def.h)) + .35 * def.weight);
  };

  // Try a complete repack on empty grids first. Never lose cargo on a failed fit.
  function protectCargo(inv) {
    const bag = loot.activeBagGrid(inv);
    if (!bag) return;
    const safeCopy = {...inv.safe,items:[]}, bagCopy = {...bag,items:[]};
    const items = [...inv.safe.items,...bag.items].sort((a,b)=>density(b)-density(a));
    for (const item of items) {
      if (!loot.autoPlace(safeCopy,item) && !loot.autoPlace(bagCopy,item)) return;
    }
    if (loot.gridStats(safeCopy).value < loot.gridStats(inv.safe).value) return;
    inv.safe.items = safeCopy.items;
    bag.items = bagCopy.items;
  }

  function escapeGoal(g) {
    const gate = city.EXITS.reduce((a,b)=>distance(a,g)<distance(b,g)?a:b);
    const outside = city.world(gate.u+(gate.dir==='east'?240:0),
      gate.v+(gate.dir==='north'?-240:gate.dir==='south'?240:0));
    return {...outside,id:gate.id,label:gate.name,exit:true};
  }

  class Pilot {
    constructor(strategy) {
      this.strategy=strategy;
      this.motion=zero;
      this.path=[];
      this.nextAim=this.nextThink=this.nextPack=this.nextPlan=0;
      this.label='출격 준비';
      this.levelTimes={};
      this.skipped=new Set();
      this.lastHit='';
    }

    pack(g,trailers,ground,actions,pressure) {
      const ext=g.extraction, inv=ext.inv;
      let changed=false;
      if (this.strategy!=='direct'&&!inv.trailer) {
        const tr=trailers.find(t=>distance(g,t)<169);
        if (tr) changed=actions.hitchTrailer(tr);
      }
      const nearby=ground.filter(it=>!it.dead&&distance(g,it)<175)
        .sort((a,b)=>density(b)-density(a));
      for (const item of nearby) {
        if (actions.takeGroundLoot(inv,item)) changed=true;
      }
      if (changed) protectCargo(inv);

      const bag=loot.activeBagGrid(inv);
      let best=0, chosen=null;
      const missing=1-g.hp/g.maxHp;
      for (const grid of [bag,inv.safe]) {
        for (const item of grid?.items||[]) {
          const def=loot.ITEMS[item.defId], use=def.use;
          if (!use) continue;
          let score=0;
          if (missing>=.45&&use.healPct)
            score=100+Math.min(missing,use.healPct)*80-Math.max(0,use.healPct-missing)*24;
          else if (use.shield&&!use.healPct&&pressure&&!(g.crewShield>0&&g.crewShieldUntil>g.time)) score=80;
          else if (pressure>=3&&(use.empRadius||use.fragBlast||use.molotov)) score=65;
          else if (use.addRerolls) score=45;
          else if (this.evacuating&&use.extractFlare&&!ext.flare&&this.strategy!=='direct'&&
                   this.goal?.exit&&distance(g,this.goal)>g.speed*36&&g.hp>g.maxHp*.68&&pressure<3) score=40;
          else if (this.evacuating&&!ext.flare&&use.speedSec&&!use.healPct&&ext.buffs.speedUntil<=g.time) score=25;
          if (score>best) {best=score;chosen={grid,uid:item.uid};}
        }
      }
      if (chosen) actions.useStoredItem(chosen.grid,chosen.uid);
      const cargo=loot.gridStats(bag);
      this.value=ext.credits+cargo.value+loot.gridStats(inv.safe).value;
      this.loaded=!!bag&&cargo.used>=cargo.total*.82;
    }

    objective(g,trailers,pressure) {
      const ext=g.extraction;
      if (ext.flare) return {...ext.flare,id:'flare',hold:245,label:'신호탄 구역 방어'};
      if (g.finalBoss&&!g.finalBoss.dead) {
        const boss=g.finalBoss;
        return {id:'boss',x:boss.x,y:boss.y,hold:g.weapon.melee?125:Math.min(470,g.weapon.range*.67),label:'최종 보스 교전'};
      }
      if (this.strategy!=='direct'&&!ext.inv.trailer&&g.time<6&&!this.skipped.has('trailer')) {
        const trailer=trailers.find(t=>distance(g,t)<780);
        if (trailer) return {x:trailer.x,y:trailer.y,id:'trailer',label:'트레일러 연결',hold:115};
      }
      const survive=this.strategy==='survive', farm=this.strategy==='farm';
      const danger=g.hp<g.maxHp*.43||pressure>=5;
      if (!survive&&(this.strategy==='direct'||this.loaded||g.time>150||
          (ext.raided.size>0&&(danger||this.value>=(farm?1500:650)||ext.raided.size>=(farm?3:2)))))
        this.evacuating=true;
      if (this.evacuating) return this.goal?.exit?this.goal:escapeGoal(g);

      // Lock a destination until it is cleared so a changing threat score cannot
      // keep the vehicle driving back and forth between two blocks.
      if (this.goal?.landmark&&!ext.raided.has(this.goal.id)&&!this.skipped.has(this.goal.id)) return this.goal;
      const targets=city.LANDMARKS.filter(l=>!ext.raided.has(l.id)&&!this.skipped.has(l.id));
      const priorities=['lm_pharm_central','lm_police_hq','lm_bank_iron'];
      const lm=priorities.map(id=>targets.find(l=>l.id===id)).find(Boolean)||
        targets.sort((a,b)=>distance(g,a.pad)-distance(g,b.pad))[0];
      if (lm) return {...lm.pad,id:lm.id,label:lm.name,landmark:true,hold:105};
      if (survive) return {x:0,y:0,id:'plaza',label:'광장 생존',hold:340};
      this.evacuating=true;
      return escapeGoal(g);
    }

    step(g,enemies,hostile,trailers,ground,actions) {
      if (g.time<this.nextThink) return;
      this.nextThink=g.time+.065;
      if (!(g.level in this.levelTimes)) this.levelTimes[g.level]=+g.time.toFixed(2);
      const local=enemies.filter(e=>!e.dead&&distance(g,e)<850);
      const pressure=local.filter(e=>distance(g,e)<215).length;
      if (g.time>=this.nextPack) {
        this.nextPack=g.time+.24;
        this.pack(g,trailers,ground,actions,pressure);
      }
      // Move to the middle of the pad to pick up drops before departing.
      if (this.goal?.landmark&&g.extraction.raided.has(this.goal.id)) {
        this.leaveAt??=g.time+.85;
        if (g.time<this.leaveAt) {
          this.label='전리품 회수';
          this.motion=this.steer(g,this.goal,local,hostile,actions,34);
          return;
        }
      }
      const goal=this.objective(g,trailers,pressure);
      if (goal.id!==this.goal?.id||(goal.id==='boss'&&distance(goal,this.goal)>170)) {
        this.goal=goal;this.path=[];this.nextPlan=0;this.leaveAt=null;
        this.lastProgress=g.time;this.bestDistance=Infinity;this.attempts=0;
      }
      this.label=goal.label;
      const d=distance(g,goal);
      if (goal.hold&&d<goal.hold+28) {
        this.lastProgress=g.time;
        this.motion=this.steer(g,goal,local,hostile,actions,goal.hold);
        return;
      }
      if (d<this.bestDistance-60) {this.bestDistance=d;this.lastProgress=g.time;this.attempts=0;}
      const stalled=g.time-this.lastProgress>2.2;
      if ((!this.path.length||stalled)&&g.time>=this.nextPlan) {
        this.path=IronDevRoute.plan(g,goal);
        this.nextPlan=g.time+1;
        this.lastProgress=g.time;
        this.bestDistance=d;
        if (stalled||!this.path.length) this.attempts++;
        if (this.attempts>=3&&!goal.exit) this.skipped.add(goal.id);
      }
      const predicted={x:g.x+g.vx*.065,y:g.y+g.vy*.065};
      while (this.path.length>1&&distance(predicted,this.path[0])<Math.max(23,Math.hypot(g.vx,g.vy)*.044)) this.path.shift();
      const point=this.path[0]||goal;
      this.motion=this.steer(g,point,local,hostile,actions,0);
      if (!g.boostCd&&Math.hypot(this.motion.x,this.motion.y)>.9&&
          (pressure>1||this.dodging||(!pressure&&distance(g,point)>850&&g.hp>g.maxHp*.6))) actions.boost();
    }

    steer(g,point,foes,rounds,actions,hold) {
      const threats=[];
      const line=(e,angle,len,width)=>threats.push([e.x,e.y,e.x+Math.cos(angle)*len,e.y+Math.sin(angle)*len,width]);
      for (const e of foes) {
        const s=e.sniper, attack=e.elite||e.charge||e.finale;
        const landing=e.finale&&IronFinalBoss.landing(e);
        if (landing) line(landing,0,0,landing.r+48);
        if (s?.phase==='aim'&&(s.lock||s.progress>.55)) line(e,s.aimAngle,s.aimLength+66,58);
        if (e.arming!=null||e.elite?.pattern==='pulse') line(e,0,0,(e.elite?.radius||98)+55);
        else if (attack&&['charge','windup'].includes(attack.phase)) line(e,attack.angle,attack.distance||430,e.r+50);
        if (e.roll&&['dash','windup'].includes(e.roll.phase)) line(e,e.roll.dir,435,e.r+44);
      }
      for (const h of rounds) if (!h.dead&&distance(g,h)<600)
        threats.push([h.x,h.y,h.x+h.vx*.4,h.y+h.vy*.4,h.r+44]);
      const unsafe=p=>threats.some(t=>actions.segmentDistance(p.x,p.y,t[0],t[1],t[2],t[3])<t[4]);
      this.dodging=unsafe(g);
      const near=foes.filter(e=>distance(g,e)<340);
      const dx=point.x-g.x-g.vx*.061,dy=point.y-g.y-g.vy*.061;
      const length=Math.hypot(dx,dy), angle=Math.atan2(dy,dx);
      const pace=Math.min(1,length/(g.speed*.09));
      const forward={x:Math.cos(angle)*pace,y:Math.sin(angle)*pace};
      if (!near.length&&!threats.length) return hold&&length<hold*.6?zero:forward;
      // Sample safe, physically reachable headings around the planned route.
      const horizon=.24, travel=g.speed*horizon, gap=g.weapon.melee?77:g.weapon.id==='shotgun'?116:162;
      let best=-Infinity, motion=zero;
      for (const turn of [0,.48,-.48,.95,-.95,1.57,-1.57,2.35,-2.35,Math.PI,null]) {
        const speed=turn===null?0:turn===0?pace:1;
        const x=Math.cos(angle+turn)*speed,y=Math.sin(angle+turn)*speed;
        const next={x:g.x,y:g.y};
        const blocked=city.move(next,g.x+x*travel,g.y+y*travel,42,[],true);
        const remaining=distance(next,point);
        let score=(distance(g,point)-remaining)/travel*3;
        if (hold) score=-Math.max(0,remaining-hold)*.12-remaining*.005;
        if (blocked&&distance(g,next)<travel*speed*.5) score-=3;
        if (unsafe(next)) score-=16;
        for (const e of near) {
          const ax=e.x+(e.vx||0)*horizon,ay=e.y+(e.vy||0)*horizon;
          const sep=Math.hypot(next.x-ax,next.y-ay)-e.r;
          const closest=actions.segmentDistance(0,0,e.x-g.x,e.y-g.y,ax-next.x,ay-next.y);
          if (closest<e.r+38) score-=12;
          score-=Math.max(0,1-sep/gap)*(g.weapon.melee?3:5);
          if (g.weapon.melee&&sep>55&&sep<g.weapon.reach*.87) score+=.65;
        }
        if (score>best) {best=score;motion={x,y};}
      }
      return motion;
    }
  }

  globalThis.IronDevPilot=Pilot;
})();
