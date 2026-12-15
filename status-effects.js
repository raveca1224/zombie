/* Shared enemy ailments. All damage-over-time, slow and stop effects use these rules. */
(() => {
  'use strict';
  const TYPES={
    burn:{name:'화상',color:'#ffae75',effect:'매초 최소 10 피해'},
    chill:{name:'냉기',color:'#a3e7fa',effect:'이동 속도 감소'},
    shock:{name:'감전',color:'#c6afff',effect:'1.8초 동안 0.6초마다 잠시 정지'}
  };
  const BASE_PARTS={
    burn:['burn','residue','grip_lamp','mag_base_tracer','gl_incendiary','gl_sight_thermal'],
    chill:['cryo','frostburst','barrel_vented','grip_guard','grip_smoke','gl_cryo'],
    shock:['stun','chain','barrel_lumen','mag_ram','mag_base_ram','gl_emp','grip_dash']
  };
  const PART_TYPES=Object.fromEntries(Object.entries(BASE_PARTS).flatMap(([type,parts])=>parts.map(id=>[id,type])));
  const SHOCK_DURATION=1.8,SHOCK_INTERVAL=.6;
  const shockPause=(strength,boss=false)=>(.11+Math.min(.13,strength*.16))*(boss?.25:1);
  const burnBase=(rank=1)=>Math.min(20,10+5*Math.max(0,rank-1));
  function describe(type,seconds,power=0,damageLabel='피해',minimum=burnBase()){
    const {number,percent}=IronArmory;
    if(type==='burn')return `화상 ${number(seconds)}초 (초당 ${percent(power)})`;
    if(type==='chill')return `냉기 ${number(seconds)}초 (감속 ${percent(Math.min(.8,power))})`;
    return `감전 ${SHOCK_DURATION}초 (경직 ${number(shockPause(seconds),2)}초)`;
  }
  const has=(enemy,type)=>(type==='chill'?enemy.slow:type==='shock'?enemy.shock:enemy.burn)>0;
  const stopped=enemy=>enemy.stun>0;
  const affected=enemy=>Object.keys(TYPES).some(type=>has(enemy,type));
  function apply(enemy,type,seconds,power=0,owner='player'){
    if(enemy.dead||seconds<=0)return;
    const boss=enemy.kind==='boss';
    if(type==='burn'&&power>0){
      const dps=Math.max(burnBase(),power);
      if(enemy.burn>0&&enemy.burnDps>dps)return;
      enemy.burn=Math.max(enemy.burn||0,seconds);
      enemy.burnDps=dps;
      enemy.burnOwner=owner;
    }else if(type==='chill'){
      enemy.slowAmount=Math.max(enemy.slow>0?enemy.slowAmount:0,Math.min(.8,power)*(boss?.58:1));
      enemy.slow=Math.max(enemy.slow||0,seconds);
    }else if(type==='shock'){
      const pause=shockPause(seconds,boss);
      if(has(enemy,'shock')){
        enemy.shockPause=Math.max(enemy.shockPause,pause);
        return;
      }
      enemy.shock=SHOCK_DURATION;
      enemy.shockPause=pause;
      enemy.stun=pause;
    }
  }
  function copy(from,to,owner){
    if(has(from,'burn'))apply(to,'burn',from.burn,from.burnDps,owner);
    if(has(from,'chill')){
      const originalChill=from.slowAmount/(from.kind==='boss'?.58:1);
      apply(to,'chill',from.slow,originalChill,owner);
    }
    if(has(from,'shock')){
      const strength=Math.max(.01,(from.shockPause/(from.kind==='boss'?.25:1)-.11)/.16);
      apply(to,'shock',strength,0,owner);
    }
  }
  function update(enemy,dt,damage){
    if(has(enemy,'burn')){
      const elapsed=Math.min(dt,enemy.burn);
      enemy.burn-=elapsed;
      damage(enemy,enemy.burnDps*elapsed,enemy.burnOwner||'player','burn');
    }
    enemy.slow=Math.max(0,(enemy.slow||0)-dt);
    if(has(enemy,'shock')){
      const before=SHOCK_DURATION-enemy.shock;
      const elapsed=Math.min(SHOCK_DURATION,before+dt);
      const pulse=Math.floor((elapsed+1e-9)/SHOCK_INTERVAL)*SHOCK_INTERVAL;
      enemy.shock=SHOCK_DURATION-elapsed;
      const nextPause=pulse>before+1e-9&&pulse<SHOCK_DURATION-1e-9?enemy.shockPause-(elapsed-pulse):0;
      enemy.stun=Math.max(0,enemy.stun-dt,nextPause);
    }else if(enemy.stun){
      enemy.stun=Math.max(0,enemy.stun-dt);
    }
  }
  const partType=(id,part)=>part?.element||PART_TYPES[id];
  function partBadge(id,part){
    const type=part.theme||partType(id,part),info=TYPES[type];
    if(part.kind==='core'&&part.combo)return {name:'상태이상 연계',effect:'연계 코어 장착 전용',color:info?.color||'#d5bcff'};
    if(part.statusOffense)return {name:info.name+' 추가 공격',effect:'해당 상태이상만으로 발동',color:info.color};
    if(part.ailment?.mode==='bonus'||part.forge?.action==='force'&&['fire','ice','shock'].includes(part.forge.when)||['fuse_frost','shatter'].includes(id)){
      const name=info?.name||TYPES[{fire:'burn',ice:'chill',shock:'shock'}[part.forge?.when]]?.name||'상태이상';
      return {name:name+' 피해 증폭',effect:'이미 상태이상에 걸린 적에게 추가 피해',color:info?.color||'#b5d0e0'};
    }
    if(type==='cycle'||type==='random')return {name:'복합 상태이상',effect:'화상 · 냉기 · 감전',color:'#d8bbf7'};
    return info;
  }
  globalThis.IronStatus={TYPES,SHOCK_DURATION,SHOCK_INTERVAL,burnBase,describe,has,stopped,affected,apply,copy,update,partType,partBadge};
})();
