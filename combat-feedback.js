/* Brief, damped hit feedback and a timed vehicle-destruction presentation. */
(() => {
  'use strict';
  const HIT_SECONDS=.28,DEATH_SECONDS=1.65;
  class Impact {
    constructor(){this.age=HIT_SECONDS;this.strength=0;}
    hit(damage=10){this.age=0;this.strength=Math.min(5.5,3.2+Math.max(0,damage)*.07);}
    update(dt){this.age=Math.min(HIT_SECONDS,this.age+Math.max(0,dt));}
    sample(reducedMotion=false){const t=this.age/HIT_SECONDS,e=Math.max(0,1-t)**2;return {x:reducedMotion?0:Math.sin(this.age*94)*this.strength*e,y:reducedMotion?0:Math.sin(this.age*71+1.1)*this.strength*.6*e,flash:e*.1};}
  }
  class Recoil {
    constructor(){this.age=.12;this.x=0;this.y=0;this.strength=0;}
    fire(direction,strength){
      const length=Math.hypot(direction.x,direction.y)||1;
      const carry=this.strength*Math.max(0,1-this.age/.12)*.18;
      this.x=direction.x/length;
      this.y=direction.y/length;
      this.strength=Math.min(8,strength+carry);
      this.age=0;
    }
    update(dt){this.age=Math.min(.12,this.age+dt);}
    sample(reducedMotion=false){
      if(reducedMotion||this.age>=.12)return {x:0,y:0};
      const kick=this.strength*(1-this.age/.12)**2*Math.cos(this.age*35);
      return {x:this.x*kick,y:(this.y*.66+.32)*kick};
    }
  }
  globalThis.IronFeedback={Impact,Recoil,HIT_SECONDS,DEATH_SECONDS};
})();
