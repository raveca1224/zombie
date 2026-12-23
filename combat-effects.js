/* Bounded world-space casings, dismemberment, blood and explosion animation. */
(() => {
  'use strict';
  const rand=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
  class Effects {
    constructor(){this.casings=[];this.gibs=[];this.blood=[];this.blasts=[];this.wreckage=[];}
    casing(origin,angle,grenade=false,shotgun=false){
      const side=angle+Math.PI/2,a=side+rand(-.3,.3),speed=rand(55,100);
      this.casings.push({x:origin.x-Math.cos(angle)*26,y:origin.y-Math.sin(angle)*26,z:origin.z||40,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,vz:rand(80,125),angle:rand(0,TAU),spin:rand(-12,12),life:6,bounces:0,grenade,shotgun});if(this.casings.length>110)this.casings.shift();
    }
    stain(x,y,size=15){this.blood.push({x,y,r:size,angle:rand(0,TAU),seed:Math.random(),life:65,max:65});if(this.blood.length>150)this.blood.shift();}
    dismember(enemy,legsOnly=false){
      const types=legsOnly?['leg','leg']:enemy.kind==='crawler'?['head','torso','arm','arm']:enemy.kind==='roller'?['head','head','arm','arm','leg','leg']:enemy.kind==='beast'?['head','torso','leg','leg','leg','leg']:['head','torso','arm','arm','leg','leg'];
      this.stain(enemy.x,enemy.y,enemy.kind==='boss'?36:legsOnly?10:18);
      types.forEach((type,i)=>{const a=i*TAU/types.length+rand(-.3,.3),speed=rand(55,150)*(enemy.kind==='boss'?1.4:enemy.kind==='roller'?1.25:1);this.gibs.push({x:enemy.x,y:enemy.y,z:rand(12,35),vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,vz:rand(90,180),angle:rand(0,TAU),spin:rand(-9,9),life:5,max:5,type,size:type==='torso'?9:type==='head'?5:7,bounces:0,stained:false,edge:['brute','boss','splitter','crawler','bomber','roller','sniper','sniper2','sniper3','sniper4'].includes(enemy.kind)?'#b84250':'#adadaf'});});
      if(this.gibs.length>90)this.gibs.splice(0,this.gibs.length-90);
    }
    blast(x,y,r,color='#f4b46f'){this.blasts.push({x,y,r,color,time:0,seed:Math.random()});if(this.blasts.length>24)this.blasts.shift();}
    vehicleBreakup(vehicle){
      const ca=Math.cos(vehicle.hull),sa=Math.sin(vehicle.hull);
      for(let i=0;i<20;i++){
        const wheel=i<4,lx=wheel?(i<2?-38:35):rand(-47,46),ly=wheel?(i%2?-32:32):rand(-20,20);
        const angle=Math.atan2(ly,lx)+vehicle.hull+rand(-.25,.25),speed=rand(80,190);
        this.wreckage.push({
          x:vehicle.x+lx*ca-ly*sa,y:vehicle.y+lx*sa+ly*ca,z:wheel?14:rand(20,47),
          vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,vz:rand(120,220),angle:rand(0,TAU),spin:rand(-11,11),
          life:8,max:8,type:wheel?'wheel':'panel',size:wheel?10:rand(5,13),bounces:0,metal:true
        });
      }
      if(this.wreckage.length>40)this.wreckage.splice(0,this.wreckage.length-40);
    }
    update(dt,player){
      const px=player?.x||0,py=player?.y||0,maxD2=2200*2200;
      const stepPhysics=(list)=>{
        let w=0;
        for(let i=0;i<list.length;i++){
          const item=list[i];
          item.life-=dt;
          if(item.life<=0)continue;
          item.vz-=420*dt;item.x+=item.vx*dt;item.y+=item.vy*dt;item.z+=item.vz*dt;item.angle+=item.spin*dt;
          if(item.z<=1){item.z=1;if(item.vz<0){item.vz=item.bounces<2?-item.vz*.3:0;item.vx*=.45;item.vy*=.45;item.spin*=.35;item.bounces++;}if(item.type&&!item.metal&&!item.stained){item.stained=true;this.stain(item.x,item.y,item.type==='torso'?12:6);}}
          if(player){const dx=item.x-px,dy=item.y-py;if(dx*dx+dy*dy>=maxD2)continue;}
          list[w++]=item;
        }
        list.length=w;
      };
      stepPhysics(this.casings);stepPhysics(this.gibs);stepPhysics(this.wreckage);
      let bw=0;
      for(let i=0;i<this.blood.length;i++){
        const stain=this.blood[i];
        stain.life-=dt;
        if(stain.life<=0)continue;
        if(player){const dx=stain.x-px,dy=stain.y-py;if(dx*dx+dy*dy>=maxD2)continue;}
        this.blood[bw++]=stain;
      }
      this.blood.length=bw;
      let ew=0;
      for(let i=0;i<this.blasts.length;i++){
        const blast=this.blasts[i];
        blast.time+=dt;
        if(blast.time<1.3)this.blasts[ew++]=blast;
      }
      this.blasts.length=ew;
    }
  }
  globalThis.IronEffects={Effects};
})();
