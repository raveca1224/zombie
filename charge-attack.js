/* Shared timing, impact area and posture for charging mutants. */
(() => {
  'use strict';
  const profiles={
    boss:{range:440,minimum:0,overshoot:150,windup:1.15,speed:530,impact:24,fall:.34,slide:46,hold:.78,rise:.48,reach:3.2,width:.77,slam:17,delay:0},
    brute:{range:245,minimum:74,overshoot:72,windup:.92,speed:315,impact:17,fall:.31,slide:30,hold:.57,rise:.36,reach:3.65,width:.82,slam:11,delay:3.2}
  };
  const clamp01=n=>Math.max(0,Math.min(1,n));
  const progress=attack=>clamp01(1-attack.left/attack.duration);
  const recovering=attack=>['fall','down','rise'].includes(attack?.phase);
  function zone(enemy){
    const {r,x,y,charge}=enemy,tune=profiles[enemy.kind],ux=Math.cos(charge.angle),uy=Math.sin(charge.angle);
    return {x,y,ux,uy,start:r*.38,end:r*tune.reach,width:r*tune.width+8};
  }
  function catches(area,target,radius){
    const dx=target.x-area.x,dy=target.y-area.y;
    const along=dx*area.ux+dy*area.uy;
    if(along<=0)return false;
    const forward=Math.max(area.start,Math.min(area.end,along));
    return Math.hypot(dx-area.ux*forward,dy-area.uy*forward)<=area.width+radius;
  }
  function posture(attack){
    if(!attack||attack.phase==='approach')return null;
    const t=progress(attack),stride=Math.sin((attack.travel||0)*.15);
    if(attack.phase==='windup')return {lean:-.22*t,hip:22-5*t,reach:.08,low:.21*t,stride:0,kneel:0};
    if(attack.phase==='charge')return {lean:.43,hip:19.8+1.7*Math.abs(stride),reach:.36,low:.14,stride,kneel:0};
    if(attack.phase==='fall'){
      const fall=t*t*(3-2*t);
      return {lean:.43+1.03*fall,hip:20-14*fall,reach:.36+.64*fall,low:fall,stride:stride*(1-t),kneel:0};
    }
    if(attack.phase==='down')return {lean:1.46,hip:6,reach:1,low:1,stride:0,kneel:0};
    const rise=t*t*(3-2*t);
    return {lean:1.46*(1-rise),hip:6+16*rise,reach:1-rise,low:1-rise,stride:0,kneel:Math.sin(t*Math.PI)};
  }
  globalThis.IronCharge={profiles,recovering,progress,zone,catches,posture};
})();
