/* The last encounter starts when the map's survival timer expires. */
(() => {
  'use strict';

  const NAME='붉은 포식자';
  const LAND_RADIUS=134, HOWL_COUNT=100;
  const DROP_SECONDS=1.45, LEAP_SECONDS=1.3, LUNGE_SPEED=565;
  const attackOrder=['windup','howl','leap'];
  const airPhases=new Set(['arrival','leap']);

  function phase(enemy,name,duration){
    Object.assign(enemy.finale,{phase:name,left:duration,duration});
  }

  function create(id,time,point,angle){
    const form=IronCampaign.enemyForm('boss',time);
    const maxHp=Math.round(6200*form.hp);
    return {
      id,kind:'boss',...point,z:350,r:58*form.size,tier:form.tier,angle,
      hp:maxHp,maxHp,speed:IronProgress.UPGRADES.engine.value(0)*1.05,
      impact:IronProgress.UPGRADES.hull.value(0)/3,
      hit:0,slow:0,slowAmount:0,vx:0,vy:0,dead:false,
      finale:{phase:'arrival',left:DROP_SECONDS,duration:DROP_SECONDS,nextAttack:0}
    };
  }

  function airborne(enemy){
    return airPhases.has(enemy.finale?.phase);
  }

  function landing(enemy){
    const action=enemy.finale;
    if(action?.phase==='arrival')return {x:enemy.x,y:enemy.y,r:LAND_RADIUS};
    if(action?.phase==='leap')return {x:action.targetX,y:action.targetY,r:LAND_RADIUS};
    return null;
  }

  function selectAttack(enemy,player,world){
    const action=enemy.finale;
    let move=attackOrder[action.nextAttack++%attackOrder.length];
    if(move==='howl'&&!world.canHowl())move='leap';
    const dx=player.x-enemy.x,dy=player.y-enemy.y;
    const angle=Math.atan2(dy,dx);
    enemy.angle=angle;
    if(move==='windup'){
      Object.assign(action,{angle,x:enemy.x,y:enemy.y,travel:0,distance:Math.max(240,Math.min(590,Math.hypot(dx,dy)+110))});
      phase(enemy,'windup',.82);
    }else if(move==='howl'){
      phase(enemy,'howl',1.2);
    }else{
      const spot=world.point(player.x+player.vx*.18,player.y+player.vy*.18,enemy.r);
      Object.assign(action,{x:enemy.x,y:enemy.y,targetX:spot.x,targetY:spot.y});
      phase(enemy,'leap',LEAP_SECONDS);
    }
  }

  function advance(enemy,player,dt,world){
    const action=enemy.finale;
    const {phase:current}=action;
    const slow=IronStatus.has(enemy,'chill')?1-enemy.slowAmount:1;
    const stopped=IronStatus.stopped(enemy);
    if((current==='pursuit'||current==='charge')&&stopped)return;

    if(current==='charge'){
      action.travel=Math.min(action.distance,action.travel+LUNGE_SPEED*slow*dt);
      const x=action.x+Math.cos(action.angle)*action.travel;
      const y=action.y+Math.sin(action.angle)*action.travel;
      if(world.move(enemy,x,y,enemy.r)||action.travel>=action.distance)phase(enemy,'recovery',.88);
      return;
    }

    action.left=Math.max(0,action.left-dt);
    if(airPhases.has(current)){
      const t=1-action.left/action.duration;
      if(current==='arrival'){
        enemy.z=350*(1-t*t);
      }else{
        enemy.x=action.x+(action.targetX-action.x)*t;
        enemy.y=action.y+(action.targetY-action.y)*t;
        enemy.z=206*Math.sin(Math.PI*t);
      }
      if(action.left<=1e-9){
        enemy.z=0;
        phase(enemy,'recovery',.9);
        world.land(enemy,current==='arrival');
      }
    }else if(current==='pursuit'){
      const distance=Math.hypot(player.x-enemy.x,player.y-enemy.y);
      if(distance>enemy.r*.65){
        const angle=world.approach(enemy,player,enemy.r);
        enemy.angle=world.turn(enemy.angle,angle,dt*7);
        const step=Math.min(distance-enemy.r*.65,enemy.speed*slow*dt);
        world.move(enemy,enemy.x+Math.cos(angle)*step,enemy.y+Math.sin(angle)*step,enemy.r);
      }
      if(action.left<=1e-9)selectAttack(enemy,player,world);
    }else if(action.left<=1e-9){
      if(current==='windup'){
        phase(enemy,'charge',action.distance/LUNGE_SPEED);
      }else if(current==='howl'){
        world.howl(enemy);
        phase(enemy,'pursuit',4.6);
      }else{
        phase(enemy,'pursuit',current==='recovery'&&action.nextAttack===0?2.2:3.8);
      }
    }
  }

  globalThis.IronFinalBoss={NAME,LAND_RADIUS,HOWL_COUNT,create,airborne,landing,advance};
})();
