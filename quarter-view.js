/* Quarter-view projection and procedural 3D illustrations. Physics stays in world XY. */
(() => {
  'use strict';
  const AX=.82, AY=.46, TAU=Math.PI*2, HATCH_DROP=23;
  const ROOF_Z=49, PLAYER_HATCH_X=-3, REAR_SCALE=.76, BOOST_TRAIL_SECONDS=.39;
  const ARMOR={
    deck:'#b7afa1',roof:'#c7c0b2',side:'#938c80',farSide:'#6c6b65',
    nose:'#a39b8b',edge:'#3b4044',seam:'#625f58',glass:'#233845',
    glassEdge:'#a0adb0',bumper:'#4e5353',trim:'#d5cdbc'
  };
  const BELLY=[[-57,-17,10],[-49,-24,10],[36,-24,10],[54,-15,12],[54,15,12],[36,24,10],[-49,24,10],[-57,17,10]];
  const WAIST=[[-58,-20,32],[-50,-28,32],[41,-27,28],[58,-17,22],[58,17,22],[41,27,28],[-50,28,32],[-58,20,32]];
  const CAB_BASE=[[-58,-20,32],[-51,-28,32],[19,-27,33],[24,-19,33],[24,19,33],[19,27,33],[-51,28,32],[-58,20,32]];
  const CAB_ROOF=[[-52,-16,ROOF_Z],[-47,-22,ROOF_Z],[8,-22,ROOF_Z],[13,-16,ROOF_Z],[13,16,ROOF_Z],[8,22,ROOF_Z],[-47,22,ROOF_Z],[-52,16,ROOF_Z]];
  const VEHICLE_SHELLS={
    scout:{
      belly:[[-51,-16,11],[-43,-21,11],[34,-19,11],[48,-13,13],[48,13,13],[34,19,11],[-43,21,11],[-51,16,11]],
      waist:[[-50,-19,29],[-44,-24,30],[34,-22,25],[50,-13,23],[50,13,23],[34,22,25],[-44,24,30],[-50,19,29]],
      cab:[[-50,-18,29],[-44,-24,30],[18,-23,30],[23,-16,29],[23,16,29],[18,23,30],[-44,24,30],[-50,18,29]],
      roof:[[-47,-16,ROOF_Z],[-43,-23,ROOF_Z],[6,-21,ROOF_Z],[12,-15,ROOF_Z],[12,15,ROOF_Z],[6,21,ROOF_Z],[-43,23,ROOF_Z],[-47,16,ROOF_Z]],
      wheels:[-32,32],track:29,radius:11.8,side:'#89865e',far:'#676549',roofPaint:'#b5ae79',hood:'#9f9a69',glass:'#304954',stripe:'#dfaa58',
      windows:[[-39,-23],[-18,4]]
    },
    bastion:{
      belly:[[-61,-25,8],[-54,-32,8],[43,-29,8],[63,-20,12],[63,20,12],[43,29,8],[-54,32,8],[-61,25,8]],
      waist:[[-61,-26,32],[-53,-33,35],[44,-32,36],[63,-21,29],[63,21,29],[44,32,36],[-53,33,35],[-61,26,32]],
      cab:[[-59,-26,32],[-53,-32,35],[23,-30,36],[30,-21,35],[30,21,35],[23,30,36],[-53,32,35],[-59,26,32]],
      roof:[[-57,-19,ROOF_Z],[-48,-25,ROOF_Z],[14,-23,ROOF_Z],[23,-15,ROOF_Z],[23,15,ROOF_Z],[14,23,ROOF_Z],[-48,25,ROOF_Z],[-57,19,ROOF_Z]],
      wheels:[-43,-9,36],track:36,radius:14,side:'#63747a',far:'#435358',roofPaint:'#8d9a99',hood:'#788d90',glass:'#21343e',stripe:'#d1bc86',
      windows:[[-34,-23],[-6,8]]
    }
  };
  const project=(x,y,z=0)=>({x:(x-y)*AX,y:(x+y)*AY-z});
  const unproject=(x,y)=>({x:x/(2*AX)+y/(2*AY),y:y/(2*AY)-x/(2*AX)});
  function inputToWorld(x,y){
    const length=Math.min(1,Math.hypot(x,y));
    if(!length)return {x:0,y:0};
    const p=unproject(x,y),n=Math.hypot(p.x,p.y);
    return {x:p.x/n*length,y:p.y/n*length};
  }
  function visible(x,y,camera,width,height,pad=80,z=0){
    const p=project(x-camera.x,y-camera.y,z);
    return Math.abs(p.x)<width/2+pad&&Math.abs(p.y)<height/2+pad;
  }
  function entryRadius(angle,width,height,margin=80){
    const p=project(Math.cos(angle),Math.sin(angle));
    return Math.min((width/2+margin)/(Math.abs(p.x)||1e-9),(height/2+margin)/(Math.abs(p.y)||1e-9));
  }
  function boostReadiness(vehicle){
    const cycle=vehicle.boostCycle||vehicle.boostCooldown||1;
    return Math.max(0,Math.min(1,1-(vehicle.boostCd||0)/cycle));
  }
  function rescueIndicator(npc,camera,width,height,margin=0,keepVisible=false){
    const p=project(npc.x-camera.x,npc.y-camera.y,32);
    const x=p.x,y=p.y+12;
    if(!keepVisible&&Math.abs(x)<width/2-margin&&Math.abs(y)<height/2-margin)return null;
    const angle=Math.atan2(y,x),radius=Math.min(width,height)*.31;
    return {x:width/2+Math.cos(angle)*radius,y:height/2+Math.sin(angle)*radius,angle,radius};
  }
  function questIndicator(site,vehicle,camera,width,height){
    const distant=Math.hypot(site.x-vehicle.x,site.y-vehicle.y)>185;
    return rescueIndicator(site,camera,width,height,38,distant);
  }
  function groundBounds(camera,width,height,pad=120){
    const corners=[[-width/2-pad,-height/2-pad],[width/2+pad,-height/2-pad],[-width/2-pad,height/2+pad],[width/2+pad,height/2+pad]].map(([x,y])=>unproject(x,y));
    return {minX:camera.x+Math.min(...corners.map(p=>p.x)),maxX:camera.x+Math.max(...corners.map(p=>p.x)),minY:camera.y+Math.min(...corners.map(p=>p.y)),maxY:camera.y+Math.max(...corners.map(p=>p.y))};
  }
  const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
  const depth=(x,y)=>(x+y)*AY;
  const enemyStyle=(kind,tier=0)=>{
    const bomber=kind==='bomber';
    const sniper=kind==='sniper'||kind==='sniper2'||kind==='sniper3'||kind==='sniper4';
    const strong=tier>0||sniper||['shambler','brute','boss','splitter','crawler','bomber','roller'].includes(kind);
    const sniperColors={sniper:'#ff5e7e',sniper2:'#ff446b',sniper3:'#ff2e58',sniper4:'#ff1e4c'};
    const edge=bomber?'#b8ff70':sniper?sniperColors[kind]:kind==='roller'?'#ff3b5c':(strong?'#ffa2b0':'#e4f5f0');
    return {strong,fill:'#080b0e',edge};
  };
  const fogRadius=(width,height,bonus=0)=>Math.max(260,Math.min(720,Math.min(width,height)*.72))*(1+bonus);
  function gunnerPose(pivot,angle,scale=1,recoil=0,reload=0,weapon=null,foregrip=false,baseZ=0){
    const ca=Math.cos(angle),sa=Math.sin(angle),p=(x,y,z)=>[pivot[0]+(x*ca-y*sa)*scale,pivot[1]+(x*sa+y*ca)*scale,(z-HATCH_DROP)*scale+baseZ],reach=weapon?.reach||44;
    if(weapon?.sidearm){
      const center=weapon.stock?14:21,tip=center+12,ahead=center-recoil;
      return {
        head:p(-11-recoil*.25,0,91),hips:p(-17,0,59),
        arms:[{side:-1,shoulder:p(-16,-8,77),elbow:p(ahead*.48,-10,69),hand:p(ahead+2,1,72-reload*9)},
          {side:1,shoulder:p(-17,3,79),elbow:p(ahead*.33,13,67),hand:p(ahead,3,73-reload*8)}],
        weapon:{stock:p(-17,3,77),breech:p(ahead-4,3,78),muzzle:p(tip-recoil,3,78),extendedMuzzle:p(tip+5-recoil,3,78)}
      };
    }
    // Butt meets the firing shoulder, firing hand meets the grip, support hand meets the fore-end.
    return {
      head:p(-11-recoil*.35,0,91),hips:p(-17,0,59),
      arms:[{side:-1,shoulder:p(-16-recoil*.35,-8,77),elbow:p(7-recoil*.4,-12,65-reload*3),hand:p((foregrip?29:27)-recoil-reload*12,3,(foregrip?67:77)-reload*14)},
        {side:1,shoulder:p(-17-recoil*.35,3,79),elbow:p(-13-recoil*.45,15,64),hand:p(7-recoil,3,72)}],
      weapon:{stock:p(-17-recoil,3,79),breech:p(10-recoil,3,79),muzzle:p(reach-recoil,3,79),extendedMuzzle:p(reach+9-recoil,3,79)}
    };
  }
  function rescueRig(npc){
    const scale=.86,angle=npc.turret||0,phase=(npc.walk||0)/TAU,blend=npc.walkBlend||0;
    const bob=(1-Math.cos(phase*TAU*2))*blend*1.05;
    const {pivot,baseZ}=hatchRig(npc,angle,scale,(59-HATCH_DROP)*scale+bob);
    return {pivot,baseZ,angle,scale,stride:{x:npc.x,y:npc.y,direction:npc.direction??angle,phase,blend}};
  }
  function rescueMuzzle(npc){
    const rig=rescueRig(npc);
    return gunnerPose(rig.pivot,rig.angle,rig.scale,0,0,npc.weapon,false,rig.baseZ).weapon.muzzle;
  }
  function walkingFoot(phase,side,blend=1){
    const cycle=(phase+(side===1?.5:0))%1,stance=.61;
    if(cycle<stance)return {forward:(12-24*cycle/stance)*blend,lift:0};
    const swing=(cycle-stance)/(1-stance),ease=swing*swing*(3-2*swing);
    return {forward:(-12+24*ease)*blend,lift:Math.sin(Math.PI*swing)*8*blend};
  }
  const playerKick=g=>g.gunKick||0;
  const playerHatch=(g,scale=1)=>({x:g.x+PLAYER_HATCH_X*Math.cos(g.hull)*scale,y:g.y+PLAYER_HATCH_X*Math.sin(g.hull)*scale});
  function hatchRig(hatch,angle,scale,roof=ROOF_Z){
    const along=17*scale;
    return {pivot:[hatch.x+Math.cos(angle)*along,hatch.y+Math.sin(angle)*along],baseZ:roof-(59-HATCH_DROP)*scale};
  }
  function mountedGunnerPose(hatch,angle,scale=1,recoil=0,reload=0,weapon=null,foregrip=false){
    const {pivot,baseZ}=hatchRig(hatch,angle,scale);
    return gunnerPose(pivot,angle,scale,recoil,reload,weapon,foregrip,baseZ);
  }
  function crewMuzzle(hatch,angle,weapon){return mountedGunnerPose(hatch,angle,REAR_SCALE,0,0,weapon).weapon.muzzle;}
  const playerWeapon=(model,g)=>{
    const look=globalThis.IronGuns?.get(g?.weapon?.skinId)?.look;
    return model?.weapon==='pistol'?{sidearm:true,stock:model.active('stock'),look}:model?.weapon==='shotgun'?{family:'shotgun',reach:36,color:'#b07040',look}:model?.weapon==='chainsaw'?{family:'chainsaw',reach:52,color:look?.trim||'#e88b3a',look}:look?{look}:null;
  };
  function weaponMuzzle(g,angle,model){
    const pose=mountedGunnerPose(playerHatch(g),angle,1,playerKick(g),0,playerWeapon(model));
    const [x,y,z]=model?.slots.muzzle?pose.weapon.extendedMuzzle:pose.weapon.muzzle;
    return {x,y,z};
  }
  const launcherReach=model=>({gl_tube_short:43,gl_tube_long:54,gl_tube_wide:48,gl_tube_heavy:50,gl_tube_vented:46}[(IronArmory.PARTS[model?.slots.grenadeBarrel]?.artOf||model?.slots.grenadeBarrel)]||48);
  function grenadeMuzzle(g,angle,model){const p=weaponMuzzle(g,angle,null),offset=launcherReach(model)-44;return {x:p.x+Math.cos(angle)*offset,y:p.y+Math.sin(angle)*offset,z:p.z-11};}
  function tracer(b){
    const speed=b.speed||Math.hypot(b.vx,b.vy),distance=b.traceDistance??Infinity;
    const streak=b.owner==='player'?(b.child?.018:.027):(b.child?.024:.037);
    const length=Math.min(distance,speed*streak);
    if(!(length>0))return null;
    const z=b.z??(b.child?28:56);
    let tailZ=z-(b.zStep||0)*length;
    if(Number.isFinite(distance)&&Number.isFinite(b.traceZ)){
      const risen=b.traceZ+b.zStep*(distance-length);
      tailZ=b.zStep>0?Math.min(b.zGoal,risen):Math.max(b.zGoal,risen);
    }
    const helper=b.owner==='helper';
    return {
      from:[b.x-b.vx/speed*length,b.y-b.vy/speed*length,tailZ],
      to:[b.x,b.y,z],color:b.color,crew:helper,
      width:Math.min(115,(helper?(b.child?2.8:4.4):(b.child?1.6:2.4))*(b.r?(b.r/(b.child?3:4.2))**.68:1))
    };
  }
  function screenAim(x,y,camera,width,height,g,model){
    // The cursor selects the enemy torso plane. Only projection is inverted; no target is acquired.
    const world=unproject(x-width/2,y-height/2-12+28),hatch=playerHatch(g);
    const target={x:camera.x+world.x,y:camera.y+world.y,r:11.2},dx=target.x-hatch.x,dy=target.y-hatch.y,d=Math.hypot(dx,dy);
    const lateral=gunnerPose([0,0],0).weapon.muzzle[1];
    target.angle=d>5?Math.atan2(dy,dx)-Math.asin(Math.max(-1,Math.min(1,lateral/d))):g.turret;
    return target;
  }
  class Scene {
    constructor(ctx){this.ctx=ctx;this.textLayer=null;this.fogCanvas=globalThis.OffscreenCanvas?new OffscreenCanvas(1,1):globalThis.document?.createElement?.('canvas')||null;}
    deferText(fn){if(this.textLayer)this.textLayer.push(fn);else fn(this.ctx);}
    at(x,y,z=0){const p=project(x-this.camera.x,y-this.camera.y,z);return {x:p.x+this.cx,y:p.y+this.cy};}
    polygon(points,fill,stroke=null,width=1){
      const c=this.ctx;c.beginPath();points.forEach((v,i)=>{const p=this.at(...v);i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);});c.closePath();
      if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
    }
    line(points,color,width=1){const c=this.ctx;c.beginPath();points.forEach((v,i)=>{const p=this.at(...v);i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);});c.strokeStyle=color;c.lineWidth=width;c.stroke();}
    prism(base,z0,z1,top,side='#344236',edge='#19271e'){
      const faces=base.map((a,i)=>({a,b:base[(i+1)%base.length]})).sort((a,b)=>depth(a.a[0]+a.b[0],a.a[1]+a.b[1])-depth(b.a[0]+b.b[0],b.a[1]+b.b[1]));
      for(const {a,b} of faces)this.polygon([[...a,z0],[...b,z0],[...b,z1],[...a,z1]],side,edge,.8);
      this.polygon(base.map(p=>[...p,z1]),top,edge,.9);
    }
    floor(fn){const c=this.ctx,pc=project(this.camera.x,this.camera.y);c.save();c.transform(AX,AY,-AX,AY,this.cx-pc.x,this.cy-pc.y);fn(c);c.restore();}
    shadow(x,y,rx,ry,alpha=.3){this.floor(c=>{c.fillStyle=`rgba(0,0,0,${alpha})`;c.beginPath();c.ellipse(x+10,y+10,rx,ry,0,0,TAU);c.fill();});}
    drawTracer(trace,alpha=1){
      if(!trace)return;
      const a=this.at(...trace.from),b=this.at(...trace.to),c=this.ctx;
      if(Math.abs(b.x-a.x)+Math.abs(b.y-a.y)<.4)return;
      c.save();c.lineCap='round';
      c.strokeStyle=trace.color;
      c.globalAlpha=Math.min(1,alpha*(trace.crew?.98:.86));
      c.lineWidth=trace.width*(trace.crew?1.25:1);
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
      if(trace.crew||trace.width>=3.2){
        c.strokeStyle='#ffffff';
        c.globalAlpha=Math.min(1,alpha*.92);
        c.lineWidth=Math.max(1.4,trace.width*.46);
        c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
      }
      c.restore();
    }
    glowSprite(color,giant){
      if(!this.glowCache)this.glowCache=new Map();
      const key=(color||'#fff2b5')+(giant?'|g':'|s');
      let sprite=this.glowCache.get(key);
      if(sprite)return sprite;
      if(this.glowCache.size>64)this.glowCache.clear();
      const sz=giant?96:48,half=sz/2;
      const off=document.createElement('canvas');off.width=sz;off.height=sz;
      const gctx=off.getContext('2d'),col=/^#[0-9a-f]{6}$/i.test(color||'')?color:'#f3c87b';
      const glow=gctx.createRadialGradient(half,half,0,half,half,half);
      glow.addColorStop(0,'#fff8dccc');
      glow.addColorStop(.32,col+(giant?'c8':'96'));
      glow.addColorStop(.76,col+(giant?'72':'36'));
      glow.addColorStop(1,col+'00');
      gctx.fillStyle=glow;gctx.beginPath();gctx.arc(half,half,half,0,TAU);gctx.fill();
      if(giant){
        gctx.strokeStyle=col;gctx.globalAlpha=.62;gctx.lineWidth=2.6;
        gctx.beginPath();gctx.arc(half,half,half*.94,0,TAU);gctx.stroke();
      }
      this.glowCache.set(key,off);
      return off;
    }
    projectileHalo(q,radius,color,alpha=1){
      const c=this.ctx,giant=radius>=28,sprite=this.glowSprite(color,giant);
      c.save();c.globalAlpha=alpha;
      c.drawImage(sprite,q.x-radius,q.y-radius,radius*2,radius*2);
      c.restore();
    }
    _litWarhead(sprite,rimColor){
      if(!sprite?.canvas)return null;
      this._litWarheadCache??=new Map();
      const key=(sprite.url||sprite.w+'x'+sprite.h)+'|'+rimColor;
      let hit=this._litWarheadCache.get(key);
      if(hit)return hit;
      const pad=2,w=sprite.w+pad*2,h=sprite.h+pad*2;
      const cv=document.createElement('canvas');cv.width=w;cv.height=h;
      const g=cv.getContext('2d');g.imageSmoothingEnabled=false;
      // 1) Crisp 1px luminous outer silhouette rim (Metal Slug / Dead Cells night contrast!)
      const sil=document.createElement('canvas');sil.width=sprite.w;sil.height=sprite.h;
      const sg=sil.getContext('2d');sg.imageSmoothingEnabled=false;
      sg.drawImage(sprite.canvas,0,0);
      sg.globalCompositeOperation='source-in';sg.fillStyle=rimColor;sg.fillRect(0,0,sprite.w,sprite.h);
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]])g.drawImage(sil,pad+dx,pad+dy);
      // 2) Original exact scrapyard warhead sprite + crisp bright highlight lift
      g.drawImage(sprite.canvas,pad,pad);
      g.globalCompositeOperation='source-atop';
      g.fillStyle='rgba(255,248,225,0.28)';g.fillRect(pad,pad,sprite.w,sprite.h);
      g.globalCompositeOperation='source-over';
      hit={canvas:cv,w,h};
      if(this._litWarheadCache.size>64)this._litWarheadCache.clear();
      this._litWarheadCache.set(key,hit);
      return hit;
    }
    projectile(b){
      const player=b.owner==='player';
      // Only draw long bright tracer bars for rear-seat crew weapons; player rounds get crisp Metal Slug tapered comet tails + glowing rimmed warheads!
      if(!player)this.drawTracer(tracer(b));
      const c=this.ctx,q=this.at(b.x,b.y,b.z??(b.child?28:56));
      const base=b.baseRadius??(b.child?3:4.2),full=b.r??base,growth=Math.max(0,full-base);
      const core=player?base*.73:(b.child?1.25:1.8);
      const giant=growth>14;
      const radius=giant?Math.max(core+Math.sqrt(growth)*.62,full*.52):core+Math.sqrt(growth)*.62;
      if(player){
        const rawSprite=this._frameWarhead;
        const pv=project(b.vx||1,b.vy||0),ang=Math.atan2(pv.y,pv.x);
        const tailCol=b.s?.magGlow||(b.element==='burn'?'#ff8638':b.element==='chill'?'#74eeff':b.element==='shock'?'#cfa3ff':b.critical?'#ffe86e':'#ffb84d');
        const rimCol=b.s?.magGlow||(b.element==='burn'?'#ffd199':b.element==='chill'?'#d8fbff':b.element==='shock'?'#f0e0ff':'#fff6cc');
        // Soft radiant glow behind every player round so it pops cleanly over midnight darkness!
        this.projectileHalo(q,Math.max(growth>2?Math.max(core+growth,full):0,b.child?14:21),tailCol,growth>2?.66:.48);
        const sprite=this._litWarhead(rawSprite,rimCol)||rawSprite;
        if(sprite?.canvas){
          const targetH=b.child?Math.max(15,radius*2.9):(giant?Math.max(32,full*1.5):Math.max(22,radius*4.1));
          const scale=targetH/Math.max(12,sprite.h);
          const dw=Math.max(9,Math.round(sprite.w*scale));
          const dh=Math.max(8,Math.round(sprite.h*scale));
          const tailLen=Math.min(44,Math.max(b.child?14:20,dw*(b.child?1.05:1.35)));
          const tailHalf=Math.max(2.6,dh*.28);
          c.save();
          c.translate(Math.round(q.x),Math.round(q.y));
          c.rotate(ang);
          // Tapered Metal Slug flame/spark comet tail behind warhead (NO rectangular bar!)
          c.globalAlpha=.86;
          c.fillStyle=tailCol;
          c.beginPath();
          c.moveTo(-dw*.22,-tailHalf);
          c.lineTo(-dw*.22-tailLen,0);
          c.lineTo(-dw*.22,tailHalf);
          c.closePath();
          c.fill();
          c.globalAlpha=.96;
          c.fillStyle='#ffffff';
          c.beginPath();
          c.moveTo(-dw*.18,-tailHalf*.48);
          c.lineTo(-dw*.18-tailLen*.58,0);
          c.lineTo(-dw*.18,tailHalf*.48);
          c.closePath();
          c.fill();
          c.globalAlpha=1;
          c.imageSmoothingEnabled=false;
          c.drawImage(sprite.canvas,-Math.round(dw*.52),-Math.round(dh*.5),dw,dh);
          c.restore();
          return;
        }
        // Fallback crisp warhead-only polygon if HD sprite unavailable
        const s=Math.max(2,Math.round(radius*.45));
        c.save();c.translate(Math.round(q.x),Math.round(q.y));c.rotate(ang);
        const pxRect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x*s,y*s,w*s,h*s);};
        pxRect(-2.5,-2,5,4,rimCol);pxRect(2,-1.5,2.5,3,rimCol);
        pxRect(-1.5,-1,2.5,2,tailCol);pxRect(1,-1,2,2,'#fff4cc');pxRect(3,-.5,1,1,'#ffffff');
        c.restore();
        return;
      }
      if(growth>2)this.projectileHalo(q,Math.max(core+growth,full),b.color);
      // Bright high-visibility rear-seat crew projectile (vivid outer rim + pure white core!)
      c.fillStyle=b.color||'#aef0ff';
      c.beginPath();c.arc(q.x,q.y,radius+3.2,0,TAU);c.fill();
      c.fillStyle='#ffffff';
      c.beginPath();c.arc(q.x,q.y,radius+1.1,0,TAU);c.fill();
    }
    floatingText(text){
      const c=this.ctx,damage=text.kind==='damage',crit=text.style==='critical';
      const rise=damage&&!this.reducedMotion?(text.max-text.life)*30:0;
      const q=this.at(text.x,text.y,(text.z??45)+rise),x=q.x+(text.offset??0);
      c.save();
      c.globalAlpha=Math.min(1,text.life*(damage?5:2));
      c.fillStyle=damage?({critical:'#ffca75',status:'#c6df9c',support:'#a9d8ed',direct:'#fff3dd'}[text.style]):text.color||'#ead18d';
      c.font=damage?(crit?'900 22px Arial':'800 17px Arial'):'bold 13px Arial';
      c.textAlign='center';c.lineJoin='round';c.lineWidth=damage?3.5:2;c.strokeStyle='#131820';
      c.strokeText(text.label,x,q.y);c.fillText(text.label,x,q.y);c.restore();
    }
    ground(){
      const c=this.ctx,b=groundBounds(this.camera,this.width,this.height),tile=240;this.props=[];this.roadWrecks=[];this.shops=[];this.trees=[];this.fireProps=[];this.cityStructures=[];this.cityLamps=[];
      if(this.battleMap==='city'&&IronBattleMaps.city){
        c.fillStyle='#0d1015';c.fillRect(0,0,this.width,this.height);IronBattleMaps.city.drawGround(this);
        return;
      }
      if(this.battleMap==='coast'){
        c.fillStyle='#0a0b0e';c.fillRect(0,0,this.width,this.height);IronBattleMaps.drawGround(this);
        // Sparse burning barrels & crimson road flares along the coastal highway!
        const cTile=540,gx0=Math.floor(b.minX/cTile)-1,gx1=Math.ceil(b.maxX/cTile)+1,gy0=Math.floor(b.minY/cTile)-1,gy1=Math.ceil(b.maxY/cTile)+1;
        for(let gx=gx0;gx<=gx1;gx++)for(let gy=gy0;gy<=gy1;gy++){
          const n=hash(gx*3.1+19,gy*5.7-11);
          if(n<.76)continue;
          const fx=gx*cTile+hash(gx+4.3,gy+8.1)*cTile,fy=gy*cTile+hash(gy+2.7,gx+6.9)*cTile;
          if(Math.hypot(fx,fy)<155)continue;
          if(!visible(fx,fy,this.camera,this.width,this.height,260))continue;
          const kind=n>.92?'brazier':n>.84?'flare':'barrel';
          this.fireProps.push({x:fx,y:fy,kind,seed:n,r:kind==='brazier'?250:kind==='barrel'?230:195});
        }
        return;
      }
      // Dark-night seamless grassy field (NO trees, NO rocks!) + sparse burning blood/fire light props!
      c.fillStyle='#1b2b20';c.fillRect(0,0,this.width,this.height);
      this.floor(c=>{
        const gx0=Math.floor(b.minX/tile),gx1=Math.ceil(b.maxX/tile),gy0=Math.floor(b.minY/tile),gy1=Math.ceil(b.maxY/tile);
        for(let gx=gx0;gx<=gx1;gx++)for(let gy=gy0;gy<=gy1;gy++){
          const x=gx*tile,y=gy*tile;
          if(!visible(x+120,y+120,this.camera,this.width,this.height,240))continue;
          const n=hash(gx,gy);
          if(n>.42){
            c.fillStyle=n>.72?'#223527':'#17251b';
            c.beginPath();
            c.ellipse(x+55+n*120,y+55+hash(gy,gx)*120,56+n*40,38+n*26,n*3,0,TAU);
            c.fill();
          }
          for(let i=0;i<7;i++){
            const q=hash(gx+i*3.7,gy-i*2.3),rx=x+hash(gx+i*1.9,gy+7.1)*tile,ry=y+q*tile;
            c.strokeStyle=q>.52?'#2f4b34':'#243b29';
            c.lineWidth=1.7;
            c.beginPath();
            c.moveTo(rx,ry);c.lineTo(rx-4.5,ry-7.5-q*3);
            c.moveTo(rx+1,ry);c.lineTo(rx+1,ry-9.5-q*3);
            c.moveTo(rx+2,ry);c.lineTo(rx+6,ry-7-q*2.5);
            c.stroke();
          }
        }
      });
      // Sparse non-blocking burning oil drums, flaming tire pyres & crimson-amber blood-stained road flares!
      const fTile=520,fgx0=Math.floor(b.minX/fTile)-1,fgx1=Math.ceil(b.maxX/fTile)+1,fgy0=Math.floor(b.minY/fTile)-1,fgy1=Math.ceil(b.maxY/fTile)+1;
      for(let gx=fgx0;gx<=fgx1;gx++)for(let gy=fgy0;gy<=fgy1;gy++){
        const n=hash(gx*4.13+7.1,gy*6.37-3.9);
        if(n<.73)continue;
        const fx=gx*fTile+70+hash(gx+9.1,gy+1.7)*(fTile-140);
        const fy=gy*fTile+70+hash(gy+5.3,gx+2.9)*(fTile-140);
        if(Math.hypot(fx,fy)<150)continue;
        if(!visible(fx,fy,this.camera,this.width,this.height,270))continue;
        const kind=n>.91?'brazier':n>.81?'flare':'barrel';
        this.fireProps.push({x:fx,y:fy,kind,seed:n,r:kind==='brazier'?250:kind==='barrel'?230:200});
      }
      // Guarantee two atmospheric starter light landmarks near spawn so the dark night opens with fire & blood glow!
      for(const starter of [{x:210,y:-155,kind:'barrel',seed:.31,r:235},{x:-225,y:140,kind:'flare',seed:.67,r:205}]){
        if(visible(starter.x,starter.y,this.camera,this.width,this.height,270))this.fireProps.push(starter);
      }
    }
    stone(p){const {x,y,n}=p;this.prism([[x-17,y-7],[x-3,y-18],[x+18,y-9],[x+22,y+9],[x-9,y+12]],0,7+n*5,'#55575d','#303239','#70727a');this.line([[x-12,y-5,12],[x+2,y,12],[x+9,y-7,12]],'#272a30',1);}
    crewHead(head,angle,scale,look){
      const c=this.ctx,q=this.at(...head),side=Math.max(-1,Math.min(1,Math.cos(angle)-Math.sin(angle)));
      const oval=(x,y,rx,ry,color,outline=null)=>{
        c.beginPath();
        c.ellipse(q.x+x*scale,q.y+y*scale,rx*scale,ry*scale,0,0,TAU);
        c.fillStyle=color;c.fill();
        if(outline){c.strokeStyle=outline;c.lineWidth=1.1*scale;c.stroke();}
      };
      const patch=(points,color)=>{
        c.beginPath();
        points.forEach(([x,y],i)=>{if(i)c.lineTo(q.x+x*scale,q.y+y*scale);else c.moveTo(q.x+x*scale,q.y+y*scale);});
        c.closePath();c.fillStyle=color;c.fill();
      };
      if(look.gear==='visor'){
        patch([[-5-side*3,-6],[-9-side*3,1],[-10-side*3,11],[-5-side*3,16],[-4-side*3,6],[1,-3]],look.shade);
        patch([[-5-side*3,-5],[-8-side*3,2],[-8-side*3,12],[-5-side*3,14],[-4-side*3,5]],look.hair);
      }
      if(look.gear==='braid'){
        for(let i=0;i<5;i++)oval(-side*(4+i*.65),2+i*2.65,2.8-i*.18,2.3,look.hair,look.shade);
      }
      if(look.gear==='hood')oval(0,3,8.7,7.1,look.coat,look.trim);
      oval(0,0,6.1,6.8,look.skin,'#171820');
      if(look.gear==='medic'){
        oval(-1,-2.5,6.6,5.8,look.hair,look.shade);
        patch([[-7,-6],[4,-7],[2,-2],[-2,2],[-3,6],[-6,5],[-7,0]],look.hair);
        patch([[-4,-5],[3,-6],[-2,-1],[-5,1]],'#f5f4f8');
      }else if(look.gear==='scarf'||look.gear==='commander'){
        patch([[-7,-2],[-6,-6],[-1,-8],[1,-6],[4,-8],[7,-4],[5,0],[2,-3],[-2,2],[-5,1]],look.hair);
        patch([[-6,-5],[-2,-7],[1,-6],[-3,-2]],look.shade);
      }else{
        oval(-side*.6,-4.1,6.2,3.1,look.hair,look.shade);
        if(look.gear==='hood'){
          for(let i=-2;i<=2;i++)oval(i*2,-5.2+Math.abs(i)*.45,.7,.7,look.shade);
        }else patch([[-6,-5],[2,-7],[6,-3],[3,-2],[.5,-5],[-3,3],[-5,5]],look.hair);
      }
      oval(side*3.4,0,look.gear==='visor'?1.9:1.05,look.gear==='visor'?1.55:.7,look.gear==='visor'?'#fa666f':'#584644');
      if(look.gear==='curls'){
        for(let i=0;i<8;i++){
          const a=i*Math.PI/7;
          oval(Math.cos(a)*6,-Math.sin(a)*5.8-2.3,2.65,2.55,look.hair,look.shade);
        }
      }
      if(look.gear==='swept'||look.gear==='headset')patch([[-7,-5],[-1,-8],[7,-6],[4,-3],[2,-4],[-1,1],[-5,4]],look.hair);
      if(look.gear==='aviator'||look.gear==='goggles'||look.gear==='commander'){
        for(const x of [-2.6,2.6])oval(x,-3,2.6,1.75,'#30373e',look.trim);
      }
      if(look.gear==='beard')patch([[-5,1],[-3,3],[4,3],[5,1],[5,6],[1,9],[-3,7]],look.hair);
      if(look.gear==='headset')for(const x of [-5,5])oval(x,7.6,2.2,2.6,look.trim,'#28282e');
      if(look.gear==='bandanna')patch([[-6,4],[0,5],[6,3],[5,8],[0,10],[-5,8]],'#a75151');
    }
    crewVest(T,recoil,scale,look){
      const width=8*look.fit;
      this.polygon([
        T(-18-recoil*.35,-width,79),T(-13-recoil*.35,width,78),T(-15,5.3*look.fit,60),T(-21,-5.3*look.fit,60)
      ],look.coat,'#151b22',1.25*scale);
      this.polygon([
        T(-16-recoil*.35,-width*.78,75),T(-12-recoil*.35,width*.78,74),T(-15,4.8*look.fit,61),T(-20,-4.8*look.fit,61)
      ],look.vest,look.trim,.75*scale);
      this.line([T(-17,-width*.8,70),T(-13,width*.8,69)],look.trim,1.5*scale);
      this.line([T(-18,-width*.77,78),T(-16,-width*.68,64)],'#272b32',1.7*scale);
      this.line([T(-14,width*.65,78),T(-15,width*.54,64)],'#272b32',1.7*scale);
      if(look.gear==='medic'){
        const q=this.at(...T(-14,3,70)),c=this.ctx;
        c.fillStyle='#e0f4e9';c.fillRect(q.x-2.7*scale,q.y-.85*scale,5.4*scale,1.7*scale);
        c.fillRect(q.x-.85*scale,q.y-2.7*scale,1.7*scale,5.4*scale);
      }
      if(look.gear==='scarf'||look.gear==='commander')this.line([T(-17,-6,81),T(-12,0,78),T(-16,6,80)],look.trim,3.4*scale);
    }
    standingPerson(x,y,angle,scale,look,stride=null){
      const c=this.ctx,ca=Math.cos(angle),sa=Math.sin(angle);
      const phase=stride?.phase||0,blend=stride?.blend||0;
      const bob=(1-Math.cos(phase*TAU*2))*blend*1.05;
      const along=17*scale,pivot=[x+ca*along,y+sa*along],baseZ=bob;
      const T=(lx,ly,lz)=>[pivot[0]+(lx*ca-ly*sa)*scale,pivot[1]+(lx*sa+ly*ca)*scale,(lz-HATCH_DROP)*scale+baseZ];
      const fit=look.fit||1;
      c.save();c.lineCap='round';c.lineJoin='round';
      const dir=stride?.direction??angle,cos=Math.cos(dir),sin=Math.sin(dir);
      const foot=(fx,fy,fz)=>[x+(fx*cos-fy*sin)*scale,y+(fx*sin+fy*cos)*scale,fz*scale];
      const hipsZ=59-HATCH_DROP+bob/scale;
      for(const side of cos-sin>0?[-1,1]:[1,-1]){
        const {forward,lift}=walkingFoot(phase,side,blend);
        const leg=[foot(0,side*4,hipsZ),foot(2.5+forward*.5,side*5.2,17+lift*.55),foot(forward-1.5,side*5.8,2+lift)];
        this.line(leg,'#151b22',8*scale);
        this.line(leg,look.pants,5.8*scale);
        this.line([leg[2],foot(forward+5.5,side*5.8,2+lift*.85)],'#252b32',5.8*scale);
      }
      const farSide=ca-sa>0?-1:1,swing=Math.sin(phase*TAU)*blend;
      const armFor=side=>{
        const reach=side*swing;
        return {
          shoulder:T(-16,side*7.8*fit,77),
          elbow:T(-16+reach*4.5,side*9.5*fit,66),
          hand:T(-14+reach*10.5,side*9.2*fit,55+Math.abs(reach)*2)
        };
      };
      const drawArm=arm=>{
        const points=[arm.shoulder,arm.elbow,arm.hand];
        this.line(points,'#0b1017',7*scale);
        this.line(points,look.coat,5.4*fit*scale);
        const wrist=arm.elbow.map((v,i)=>v+(arm.hand[i]-v)*.68);
        this.line([wrist,arm.hand],look.skin,3.7*scale);
        const sleeve=arm.shoulder.map((v,i)=>v+(arm.elbow[i]-v)*.34);
        const cuff=arm.shoulder.map((v,i)=>v+(arm.elbow[i]-v)*.53);
        this.line([sleeve,cuff],look.trim,4.7*scale);
      };
      drawArm(armFor(farSide));
      this.crewVest(T,0,scale,look);
      this.crewHead(T(-14.5,0,91),angle,scale,look);
      drawArm(armFor(-farSide));
      c.restore();
    }
    gunner(pivot,angle,scale,recoil=0,model,reload=0,weapon=null,look=null,mounted=true,stride=null,baseZ=0){
      const c=this.ctx,ca=Math.cos(angle),sa=Math.sin(angle);
      const T=(x,y,z)=>[pivot[0]+(x*ca-y*sa)*scale,pivot[1]+(x*sa+y*ca)*scale,(z-HATCH_DROP)*scale+baseZ],R=(x,y,z)=>T(x-recoil,y,z);
      const frontPart=globalThis.IronArmory?.PARTS[model?.slots.underbarrel];
      const grip=frontPart?.kind==='grip'&&model.active('underbarrel')?frontPart:null;
      const pose=gunnerPose(pivot,angle,scale,recoil,reload,weapon,!!grip,baseZ),reach=weapon?.reach||44,finish=weapon?.look;
      c.save();c.lineCap='round';c.lineJoin='round';
      // The torso emerges from an open hatch; the lower body stays below the roof.
      if(!mounted&&look&&stride){
        const {direction,phase,blend}=stride,cos=Math.cos(direction),sin=Math.sin(direction);
        const foot=(x,y,z)=>[stride.x+(x*cos-y*sin)*scale,stride.y+(x*sin+y*cos)*scale,z*scale];
        for(const side of [-1,1]){
          const {forward,lift}=walkingFoot(phase,side,blend);
          const leg=[foot(0,side*4,pose.hips[2]/scale),foot(3+forward*.5,side*6,17+lift*.55),foot(forward-2,side*7,2+lift)];
          this.line(leg,'#151b22',8*scale);
          this.line(leg,look.pants,5.8*scale);
          this.line([leg[2],foot(forward+6,side*7,2+lift*.85)],'#252b32',5.8*scale);
        }
      }
      const farSide=ca-sa>0?-1:1;
      const drawArm=arm=>{
        const points=[arm.shoulder,arm.elbow,arm.hand];
        this.line(points,'#0b1017',7*scale);
        this.line(points,look?.coat||'#f5f6f7',(look?5.4*look.fit:4.5)*scale);
        if(look){
          const wrist=arm.elbow.map((v,i)=>v+(arm.hand[i]-v)*.68);
          this.line([wrist,arm.hand],look.skin,3.7*scale);
          const sleeve=arm.shoulder.map((v,i)=>v+(arm.elbow[i]-v)*.34);
          const cuff=arm.shoulder.map((v,i)=>v+(arm.elbow[i]-v)*.53);
          this.line([sleeve,cuff],look.trim,4.7*scale);
        }
      };
      drawArm(pose.arms.find(a=>a.side===farSide));
      const spine=[pose.hips,T(-16-recoil*.35,0,77),T(-12-recoil*.35,0,85)];
      if(look){this.crewVest(T,recoil,scale,look);this.crewHead(pose.head,angle,scale,look);}
      else{
        this.line(spine,'#0b1017',8*scale);this.line(spine,'#f5f6f7',5*scale);
        this.line(pose.arms.map(arm=>arm.shoulder),'#0b1017',7*scale);this.line(pose.arms.map(arm=>arm.shoulder),'#f5f6f7',4.5*scale);
        const h=this.at(...pose.head);for(const [fill,radius] of [['#0b1017',7.9],['#f5f6f7',6.4]]){c.fillStyle=fill;c.beginPath();c.arc(h.x,h.y,radius*scale,0,TAU);c.fill();}
      }
      const rifleBox=(x,y,w,d,z0,z1,top,side='#424c55')=>this.prism([[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(p=>R(...p,0).slice(0,2)),(z0-HATCH_DROP)*scale+baseZ,(z1-HATCH_DROP)*scale+baseZ,top,side,'#151b22');
      if(weapon?.action&&weapon.action!=='gun'){
        this.crewHandheld(weapon,rifleBox,R,scale);
      }else if(weapon?.family==='chainsaw'){
        const bodyCol=finish?.trim||weapon.color||'#e88b3a',metalCol=finish?.metal||'#7f8e9a',panelCol=finish?.panel||'#463222';
        const barLen=Math.min(54,32+Math.max(0,((model?.modifiers?.().range||1)-1)*18));
        // Rear D-handle + chunky 2-stroke engine block + top rollbar handle
        rifleBox(-10,0,10,6,72,78,'#2c333b','#191f26');
        rifleBox(0,-2,18,10,72,84,bodyCol,panelCol);
        rifleBox(4,-3,10,12,84,88,'#b5c2cc','#4a5662'); // top handlebar
        // Heavy long steel guide bar + hazard stripe
        rifleBox(18,0.5,barLen,5,74,82,metalCol,'#3f4a54');
        rifleBox(22,1.5,Math.max(8,barLen-8),3,81,83,bodyCol,panelCol);
        // Animated spinning saw teeth along guide bar edge!
        const tOff=((this.vehicleState?.time||this.idleTime||0)*42)%5;
        for(let tx=20+tOff;tx<18+barLen-2;tx+=5){
          rifleBox(tx,-1.2,2.2,1.8,76,81,'#eef6ff','#8ea0b2');
          rifleBox(tx,5.3,2.2,1.8,76,81,'#eef6ff','#8ea0b2');
        }
        rifleBox(18+barLen-2,0.5,5,5,75,81,'#eef6ff','#8496a8'); // nose sprocket
      }else if(weapon?.sidearm){
        const x=weapon.stock?14:21,paint=(slot,fallback)=>IronArmory.PARTS[model.slots[slot]]?.color||IronWeaponArt.COLORS[model.slots[slot]]||fallback;
        if(weapon.stock)rifleBox(-17,1,x+14,4,75,80,paint('stock','#819297'));
        if(model.active('frame'))rifleBox(x-9,-1,25,8,72,77,paint('frame','#5d7680'));
        rifleBox(x-9,0,23,6,76,82,finish?.metal||paint('slide','#a2aaa7'),finish?.panel||'#445659');
        if(finish){
          const detail=finish.shape==='sport'?9:finish.shape==='open'?4:2;
          rifleBox(x+9-detail,0,detail,6,82,84,finish.trim,finish.metal);
        }
        rifleBox(x+9,1,6,4,77,81,paint('barrel','#a8b3ae'));
        if(model.active('muzzle'))rifleBox(x+12,0,6,6,76,82,paint('muzzle','#bcaa82'));
        this.line([R(x-2,3,76),R(x-6,3,65)],paint('gripPanel','#4e605b'),5.5*scale);
        this.line([R(x+2,3,77),R(x+1,3,72),R(x-4,3,72)],paint('trigger','#84928d'),1.7*scale);
        rifleBox(x-7,1,5,4,63-reload*5,67-reload*5,paint('magazineBase',paint('magazine','#65787a')));
        if(model.active('scope'))rifleBox(x-3,1,10,4,84,90,paint('scope','#8eb5bd'));
        if(model.active('coreRear'))rifleBox(x-9,5,4,1.5,76,80,paint('coreRear','#d0bb83'));
        if(model.active('coreForward'))rifleBox(x+6,5,4,1.5,76,80,paint('coreForward','#d0bb83'));
      }else{
        if(!model||model.active('stock')){const variant=model?IronArmory.PARTS[model.slots.stock].variant:0;rifleBox(-17,0,21,6,76,82,model?(IronSynthesis.COLORS[model.slots.stock]||globalThis.IronVariants?.COLORS[model.slots.stock]):weapon?.color||'#c0ad8b','#68716b');this.line([R(-17,0,75),R(-17,6,83)],'#c4cad0',2*scale);if(variant===0||variant===3)rifleBox(-12,1,11,4,77,80,'#263640','#1a2530');}else rifleBox(-2,1,6,4,77,81,'#5b6b77','#303e49');
        rifleBox(4,0,16,6,75,83,finish?.metal||'#8796a3',finish?.panel||'#4b5965');
        rifleBox(20,0,Math.max(5,reach-29),6,76,82,finish?.metal||weapon?.color||'#c4b18c',finish?.panel||'#65727c');
        if(finish){
          const height=finish.shape==='bridge'?91:finish.shape==='ridge'?87:85;
          rifleBox(13,1,14,4,82,height,finish.trim,finish.metal);
        }
        rifleBox(Math.max(25,reach-9),1.5,9,3,78,80,'#b8c4cd','#505c65');if(weapon?.family==='shotgun')rifleBox(22,1,Math.max(5,reach-28),4,71,74,'#a39a83','#465965');if(weapon?.family==='sniper'||weapon?.family==='marksman')rifleBox(5,0,18,6,85,91,'#a2bfd1','#304c62');if(weapon?.family==='lmg')rifleBox(7,-2,16,10,64,75,'#9f987d','#354451');
        this.line([R(9,3,76),R(7,4,69)],'#222a32',3*scale);
        this.rifleMagazine(model?.slots.magazine,model?.slots.magazineBase,rifleBox,R,scale,reload);
        if(model?.slots.barrel&&model.slots.barrel!=='barrel_service'){
          const barrel=IronArmory.PARTS[model.slots.barrel],v=barrel.variant;
          const accent=['#9d988a','#8194a0','#b1bdbe','#d9c6a3','#8aa3a7','#b3be9e','#bfa17b','#e2ba9f','#a7cfdc','#ebd089'][v];
          rifleBox(27,0,[10,5,13,10,12,11,8,12,13,10][v],v===0||v===6?8:6,75,84,accent,'#53626d');
          if(v===4||v===5||v===7)for(let j=0;j<3;j++)rifleBox(28+j*3,0,1.2,6,83,85,'#2b3b45');
          if(v===9)this.line([R(28,3,85),R(39,3,85)],'#ffe6a3',1.8*scale);
        }
        if(model?.slots.trigger)rifleBox(3,5,6,3,69,74,'#a1c5dc','#3e5d73');
        this.line([R(6,3,84),R(32,3,84)],'#c0c8cc',1.4*scale);
        if(model?.active('scope')){
          const id=model.slots.scope,v=IronArmory.PARTS[id].variant;
          rifleBox(v===5?9:7,0,[12,12,17,21,17,11,18,22,16][v],6,85,v===1||v===8?95:92,IronCombat.COLORS[id],'#284455');
        }
        if(model?.slots.muzzle)rifleBox(42,-.5,11,7,76,82,model.slots.muzzle==='range'?'#9ab8c9':'#c5b18b');
        if(frontPart?.kind==='launcher'&&model.active('underbarrel')){
          const variant=frontPart.variant,reach=launcherReach(model),paint=['#897e6a','#7294a2','#af876e','#bd9b72','#83abad'][variant];
          rifleBox(22,0,3,7,71,77,'#98a5af','#435664');rifleBox(32,0,3,7,71,77,'#98a5af','#435664');
          rifleBox(20,0,21,variant===2?10:7,variant===2?62:65,72,paint,'#344451');
          rifleBox(35,1,reach-35,variant===1?4:5,66,71,'#b5c3cc','#3e5264');
          if(variant===1)rifleBox(20,0,11,7,63,67,'#78a2ad','#344959');
          if(variant===2)rifleBox(reach-7,0,7,8,63,73,'#ba9c84','#514639');
          if(variant===3)rifleBox(31,1,reach-31,5,60,64,'#a79883','#3e5264');
          if(variant===4)for(let i=0;i<3;i++)rifleBox(23+i*4,-.5,2.5,8,64,72,'#607b80','#27373f');
          if(model.slots.grenadeChamber)rifleBox(25,-1,8,9,63,72,IronLauncher.COLORS[model.slots.grenadeChamber],'#605347');
          if(model.slots.grenadeCollar)rifleBox(reach-4,0,4,7,65,72,IronLauncher.COLORS[model.slots.grenadeCollar],'#384653');
          if(model.slots.grenadeSight){
            const sight=IronArmory.PARTS[model.slots.grenadeSight].variant;
            rifleBox(22,0,[5,7,12,10,8][sight],6,82,85,'#7c97a8','#344959');
            rifleBox(22,0,[4,7,11,9,7][sight],6,85,[93,94,90,92,95][sight],'#92c9cf','#28404e');
          }
        }
        if(grip){
          const color=IronForegrips.COLORS[grip.effect]||globalThis.IronVariants?.COLORS[grip.effect],height=[13,9,11,10,12][grip.variant];
          rifleBox(24,0,12,6,73,77,'#a6b3ba','#455566');
          rifleBox(27,1,5,4,75-height,75,color,'#495662');
          if(grip.variant===1){rifleBox(29,0,11,6,68,72,color,'#655c4c');rifleBox(39,1,1,4,69,72,'#fff0bb','#a28f65');}
          else if(grip.variant!==0)rifleBox(27,0,7,6,66,70,color,'#384955');
        }
        if(model?.slots.control)rifleBox(18,6,7,4,75,81,'#acb6bd','#4b5664');if(model?.slots.controlForward)rifleBox(32,6,7,4,75,81,'#b3c6d0','#425c6b');if(model?.slots.grenadeSightForward)rifleBox(34,0,8,6,84,91,'#a4cdd4','#2d4759');
        const tuned=globalThis.IronArmory?.AMMO_SLOTS.some(slot=>model?.active(slot)&&globalThis.IronArmory.PARTS[model.slots[slot]]?.effect);
        if(tuned){rifleBox(13,4.8,6,1.2,65,74,'#25424c','#182f38');const q=this.at(...R(16,6,70));c.fillStyle='#c2d6bf';c.fillRect(q.x-1.5*scale,q.y-2*scale,3*scale,4*scale);}
      }
      if(!model&&look){
        // Top-mounted tactical weapon flashlight on every NPC (both field rescues & vehicle crew!)
        const fx=weapon?.action&&weapon.action!=='gun'?Math.max(10,Math.min(20,reach-13)):Math.max(18,reach-16);
        rifleBox(fx,1.1,9.5,3.8,83.2,88.2,'#3c4957','#1c242d');
        rifleBox(fx+8.8,0.8,2.6,4.4,82.6,88.8,'#d7e7f2','#6d8090');
        const lens=this.at(...R(fx+11.6,3,85.7));
        c.fillStyle='#ffffff';
        c.beginPath();c.arc(lens.x,lens.y,2.3*scale,0,TAU);c.fill();
      }
      drawArm(pose.arms.find(a=>a.side!==farSide));
      c.restore();
      return pose;
    }
    rifleMagazine(id,plate,box,R,scale,reload){
      const c=this.ctx,shift=reload*8,colors=globalThis.IronWeaponArt?.COLORS||{};
      const color=colors[id]||'#71818c';
      const bases={mag_extension:54,mag_casket:60,mag_speed:61,mag_light:65,mag_stub:70,mag_surge:57,mag_split:60,mag_twin:56,mag_ram:58,mag_dense:63,mag_return:57,mag_phase:56,mag_drum:57};
      const widths={mag_surge:11,mag_casket:9,mag_twin:10,mag_ram:9,mag_phase:10,mag_dense:5,mag_drum:9};
      const width=widths[id]||6,base=(bases[id]??64)-shift,left=16-width*.5;
      if(id==='mag_drum'){
        box(13,1,7,4,66-shift,76-shift,color);
        const q=this.at(...R(16,3,63-shift));
        c.fillStyle='#3c4a55';c.strokeStyle=color;c.lineWidth=1.3*scale;
        c.beginPath();c.ellipse(q.x,q.y,7*scale,5.4*scale,0,0,TAU);c.fill();c.stroke();
      }else{
        box(left,1,width,id==='mag_surge'?7:4,base,76-shift,color,'#304150');
        if(['mag_speed','mag_split','mag_surge','mag_phase','mag_return'].includes(id))box(left,0,width,5,base,base+2.3,'#a6b1ab','#344555');
        if(id==='mag_twin')box(left+width*.52,-1,width*.4,2,base+1,74-shift,'#243541');
        if(id==='mag_ram')box(left+1,-1,width-2,5,base+4,base+9,'#b48b64');
      }
      if(plate){
        const thick=plate==='mag_base_ram'?3.4:plate==='mag_base_pull'?1.5:2.5;
        box(left-.6,.2,width+1.2,5.5,base-thick,base+.4,colors[plate]||'#a2b6ba','#344654');
        if(plate==='mag_base_pull')this.line([R(left+.6,0,base),R(left+.6,0,base-4),R(left+width-.6,0,base-4),R(left+width-.6,0,base)],colors[plate],1.4*scale);
        if(plate==='mag_base_tracer')this.line([R(left,0,base-1),R(left+width,0,base-1)],'#d9fff2',1.8*scale);
      }
    }
    crewHandheld(w,box,R,scale){
      const c=this.ctx;
      if(w.action==='rocket'){
        const heavy=w.id==='bazooka',width=heavy?10:7;
        box(-14,-2,w.reach+8,width,74,83,w.color,'#544a41');
        box(w.reach-9,-3,9,width+2,72,85,'#a58d79','#534942');
        box(-16,-3,7,width+2,72,85,'#a58d79','#534942');
        box(8,0,6,5,68,76,'#3d4246');
        return;
      }
      if(w.action==='lob'){
        const q=this.at(...R(w.reach,3,78));
        c.fillStyle=w.color;c.strokeStyle='#151b22';c.lineWidth=1.2*scale;
        c.beginPath();c.ellipse(q.x,q.y,4.5*scale,6*scale,0,0,TAU);c.fill();c.stroke();
        return;
      }
      const long=['arc','thermal','mark'].includes(w.action);
      box(5,-1,w.reach-7,long?7:10,73,82,w.color,'#40505b');
      box(9,0,5,4,67,74,'#58626b');
      box(15,0,long?11:6,4,82,84,'#d5e9e7','#2b383f');
      if(w.action==='arc')this.line([R(w.reach-5,0,84),R(w.reach,2,80),R(w.reach-5,6,84)],'#e9e0ff',1.8*scale);
      if(w.action==='thermal')box(7,-3,13,10,68,73,'#b47b61','#4f3e3a');
      if(w.action==='barrier')box(15,-3,9,13,72,85,'#ccb991','#695d4e');
    }
    drawVehicleTyre(L,axle,side,spin,ghost,track=34,r=13.7){
      const segments=ghost?10:16,hub=r/13.7;
      const ring=(y,radius)=>Array.from({length:segments},(_,i)=>L(axle+Math.cos(i*TAU/segments)*radius,y,14+Math.sin(i*TAU/segments)*radius));
      const outer=ring(side*track,r),inner=ring(side*(track-9),r);
      if(!ghost)for(let i=0;i<segments;i++){
        const j=(i+1)%segments;
        this.polygon([outer[i],outer[j],inner[j],inner[i]],i<segments/2?'#292b2c':'#141619','#202325',.65);
      }
      this.polygon(outer,'#181c21','#555958',1);
      this.polygon(ring(side*(track+.3),7.2*hub),'#8f8d83','#b7b2a5',.9);
      this.polygon(ring(side*(track+.6),2.6*hub),'#515553');
      if(!ghost)for(let i=0;i<5;i++){
        const a=i*TAU/5+spin;
        this.line([L(axle+Math.cos(a)*4.6*hub,side*(track+.8),14+Math.sin(a)*4.6*hub),L(axle+Math.cos(a)*6*hub,side*(track+.8),14+Math.sin(a)*6*hub)],'#383e40',1.35);
      }
    }
    vehicleBody(g,scale,ghost=false){
      const h=g.hull,cos=Math.cos(h),sin=Math.sin(h),side=cos-sin>=0?1:-1,front=cos+sin>=0;
      const L=(x,y,z=0)=>[g.x+(x*cos-y*sin)*scale,g.y+(x*sin+y*cos)*scale,z*scale];
      const poly=(points,fill,edge=ARMOR.edge,width=1)=>this.polygon(points.map(p=>L(...p)),fill,edge,width);
      const line=(points,fill,width)=>this.line(points.map(p=>L(...p)),fill,width);
      const shell=(base,top,paint,frontColor,farColor=ARMOR.farSide)=>{
        const faces=base.map((a,i)=>{
          const j=(i+1)%base.length,points=[L(...a),L(...base[j]),L(...top[j]),L(...top[i])];
          const d=points.reduce((sum,p)=>sum+depth(p[0],p[1]),0);
          return {points,depth:d,color:i===3?frontColor:i===1||i===5?paint:farColor};
        }).sort((a,b)=>a.depth-b.depth);
        for(const face of faces)this.polygon(face.points,face.color,ARMOR.edge,.8);
      };
      const spin=(g.odometer||0)/14;
      const variant=VEHICLE_SHELLS[g.skin];
      if(variant){
        const heavy=g.skin==='bastion',sideY=side*(heavy?31:24.6);
        for(const axle of variant.wheels)this.drawVehicleTyre(L,axle,-side,spin,ghost,variant.track,variant.radius);
        shell(variant.belly,variant.waist,variant.side,variant.hood,variant.far);
        poly(variant.waist,variant.hood);
        shell(variant.cab,variant.roof,variant.side,variant.hood,variant.far);
        poly(variant.roof,variant.roofPaint,'#363e3d',1.1);
        const topY=side*(heavy?24:22.4),z=heavy?36:30.6;
        for(const [a,b] of variant.windows){
          poly([[a,topY,45.8],[b,topY,45.8],[b+3,sideY,z+3],[a+1,sideY,z+3]],variant.glass,'#b9c3b3',.9);
          if(!ghost)line([[a+2,topY,45.2],[b+1,topY,45.2]],'#91a5a2',.8);
        }
        if(front){
          const start=heavy?22:11,end=heavy?31:23;
          for(const [a,b] of [[-12,-1],[1,12]]){
            poly([[start,a,47],[start,b,47],[end,b*1.17,z+1],[end,a*1.17,z+1]],variant.glass,'#b9c3b3',.9);
          }
        }
        if(!ghost){
          const stripe=heavy?32:25;
          line([[-43,sideY,stripe],[22,sideY,stripe]],variant.stripe,1.55);
          for(const x of heavy?[-43,-21,1,23]:[-22,8]){
            const y=sideY+side*.55;
            poly([[x,y,stripe-4],[x+10,y,stripe-4],[x+8,y,stripe-7],[x,y,stripe-7]],heavy?'#45575e':'#5e604b','#353f41',.65);
          }
        }
        for(const axle of variant.wheels)this.drawVehicleTyre(L,axle,side,spin,ghost,variant.track,variant.radius);
        if(heavy){
          const y=side*36.4;
          poly([[-55,y,31],[42,y,32],[49,y,23],[15,y,22],[-1,y,26],[-49,y,22]],'#586c74','#a1b1ad',1.15);
          if(!ghost)for(const x of [-44,-22,4,26]){
            line([[x,y,24],[x+4,y,29]],'#b1beb6',1.4);
          }
        }else if(!ghost){
          line([[-43,side*26,22],[-19,side*26,20],[12,side*25,20],[38,side*21,21]],'#454937',2.2);
        }
        const end=front?(heavy?64:51):(heavy?-62:-51),bumper=heavy?21:17;
        line([[end,-19,bumper],[end,19,bumper]],ARMOR.bumper,heavy?6:3);
        if(front&&!ghost)line([[end,-8,bumper+5],[end,8,bumper+5]],'#2d3536',heavy?3:2);
        if(!ghost)for(const y of [-13,13]){
          if(front){
            line([[end,y-3.4,bumper+5],[end,y+3.4,bumper+5]],'#22282d',4.6);
            line([[end+.4,y-2.5,bumper+5],[end+.4,y+2.5,bumper+5]],'#fffbe2',3.2);
          }else{
            line([[end,y-2,bumper+5],[end,y+2,bumper+5]],'#d48065',2.5);
          }
        }
        return L;
      }
      for(const axle of [-38,35])this.drawVehicleTyre(L,axle,-side,spin,ghost);
      shell(BELLY,WAIST,ARMOR.side,ARMOR.nose);
      poly([[-58,-20,32],[-50,-28,32],[19,-27,33],[41,-27,28],[58,-17,22],[58,17,22],[41,27,28],[19,27,33],[-50,28,32],[-58,20,32]],ARMOR.deck);
      poly([[21,-20,34],[45,-17,29],[56,-12,24],[56,12,24],[45,17,29],[21,20,34]],ARMOR.deck,'#ddd5c6',.9);

      shell(CAB_BASE,CAB_ROOF,ARMOR.side,ARMOR.nose);
      poly(CAB_ROOF,ARMOR.roof,ARMOR.seam,1.1);
      const hoodSlots=[[28,-12,32.8],[42,-9,30],[42,9,30],[28,12,32.8]];
      if(!ghost&&front){
        poly(hoodSlots,'#676862','#d5cdbc',.8);
        for(let x=30;x<=40;x+=2.5)line([[x,-.22*(42-x)-9,32.8-(x-28)*.2],[x,.22*(42-x)+9,32.8-(x-28)*.2]],'#292f33',.78);
      }

      // Grilles follow the surface of the sloped armoured glass.
      const grille=(points)=>{
        poly(points,ARMOR.glass,ARMOR.glassEdge,1);
        if(ghost)return;
        const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
        const [a,b,c,d]=points;
        for(const t of [.22,.4,.6,.78])line([mix(a,b,t),mix(d,c,t)],'#74828b',.52);
        for(const t of [.3,.6])line([mix(a,d,t),mix(b,c,t)],'#74828b',.52);
      };
      for(const [from,to] of [[-17,-1.5],[1.5,17]]){
        if(front)grille([[13,from*.83,46.8],[13,to*.83,46.8],[22.5,to,35],[22.5,from,35]]);
      }
      const glass=(from,to)=>grille([[from,side*23.7,45.8],[to,side*23.7,45.8],[to+3,side*26.9,35.5],[from+1,side*26.9,35.5]]);
      glass(-42,-31);glass(-25,-12);glass(-5,7);
      if(!ghost){
        for(const [from,to] of [[-46,-28],[-27,-10],[-9,13]]){
          line([[from,side*27.9,32],[from+1,side*26.4,15.5],[to,side*26.4,15.5],[to+1,side*27.9,32]],ARMOR.seam,.85);
          line([[from+4,side*28.2,29],[from+8,side*28.2,29]],ARMOR.trim,1.45);
        }
        line([[0,side*27,12],[-1,side*31,8],[-21,side*31,8],[-22,side*27,12]],ARMOR.trim,1.4);
        line([[16,side*19,41],[20,side*31,40]],ARMOR.edge,1.4);
        poly([[17,side*30,41],[20,side*32,41],[20,side*32,36],[17,side*30,36]],'#353c3e');
        line([[-54,side*22,36],[-53,side*25,19],[-40,side*28,20]],'#4e5353',2);
      }
      const upgrades=g.upgrades;
      if(upgrades&&(upgrades.hull||upgrades.plating)){
        const panels=Math.min(3,Math.ceil(((upgrades.hull||0)+(upgrades.plating||0))/3));
        for(let i=0;i<panels;i++){
          const x=-24+i*17,y=side*29.8;
          poly([[x,y,17],[x+15,y,17],[x+16,y,28],[x+1,y,29]],'#747c7b','#aab1a5',.8);
          line([[x+2,y,26],[x+13,y,26]],ARMOR.edge,.9);
        }
      }
      if(upgrades?.boost){
        const y=side*29;
        poly([[-49,y,34],[-35,y,34],[-34,y,24],[-47,y,24]],'#46535a','#b8bcad',.8);
        for(let i=0;i<Math.min(4,upgrades.boost);i++){
          const x=-47+i*3.5;
          line([[x,y,27],[x,y,32]],'#a4dfd2',1.1);
        }
      }
      for(const axle of [-38,35])this.drawVehicleTyre(L,axle,side,spin,ghost);
      line([[58.5,-15,17],[58.5,15,17]],ARMOR.bumper,4.4);
      if(front){
        line([[57,-6.5,20],[57,6.5,20]],'#272e31',2.2);
        for(const y of [-12,12]){
          line([[57.2,y-3.2,21],[57.2,y+3.2,21]],'#23292e',4.4);
          line([[57.8,y-2.4,21],[57.8,y+2.4,21]],'#fffbe0',3.1);
        }
      }else{
        line([[-58,-14,17],[-58,14,17]],ARMOR.bumper,3);
        for(const y of [-11,11])line([[-58.5,y-2,26],[-58.5,y+2,26]],'#b96355',2.4);
      }
      return L;
    }
    vehicleHatch(L,x,y,main,open){
      const rx=main?13.8:11.6,ry=main?11.8:8.8;
      const octagon=(sx,sy,z)=>[[-1,-.58],[-.65,-1],[.65,-1],[1,-.58],[1,.58],[.65,1],[-.65,1],[-1,.58]].map(([a,b])=>L(x+a*sx,y+b*sy,z));
      const outer=octagon(rx,ry,ROOF_Z+1.25);
      this.polygon(outer,'#8f897c','#57564f',.9);
      this.polygon(octagon(rx-1.8,ry-1.7,ROOF_Z+1.5),open?'#152029':'#afa899','#58574f',.8);
      this.line([L(x-rx-1,y-ry*.63,ROOF_Z+1.8),L(x-rx-1,y+ry*.63,ROOF_Z+1.8)],ARMOR.trim,1.7);
      if(!open)this.line([L(x-2.4,y-3.6,ROOF_Z+2),L(x+2.4,y-3.6,ROOF_Z+2)],'#575a55',1.3);
      return ()=>{
        const center=L(x,y);
        for(let i=0;i<outer.length;i++){
          const a=outer[i],b=outer[(i+1)%outer.length];
          if(depth((a[0]+b[0])/2-center[0],(a[1]+b[1])/2-center[1])>0)this.line([a,b],ARMOR.trim,1.35);
        }
      };
    }
    parkedVehicle(g,scale=1){
      const L=this.vehicleBody(g,scale);
      this.vehicleHatch(L,PLAYER_HATCH_X,0,true,false);
      for(const y of [-14,14])this.vehicleHatch(L,-35,y,false,false);
    }
    boostMeter(g){
      if(!(g.boostCd>0))return;
      const point=this.at(g.x,g.y),sin=Math.sin(g.hull),cos=Math.cos(g.hull);
      const floorEdge=AY*(59*Math.abs(cos+sin)+35*Math.abs(cos-sin));
      const c=this.ctx,x=point.x-34,y=point.y+floorEdge+8,ready=boostReadiness(g);
      c.fillStyle='#0b111ce0';c.fillRect(x-2,y-2,72,8);
      c.fillStyle='#6c7580';c.fillRect(x,y,68,4);
      c.fillStyle='#fafcff';c.fillRect(x,y,68*ready,4);
    }
    chargeLanes(actors){
      for(const enemy of actors){
        const p=enemy.charge||enemy.finale||(enemy.elite?.pattern==='rush'?enemy.elite:null);
        if(p?.phase==='fall'){
          const a=IronCharge.zone(enemy),point=(along,across)=>[a.x+a.ux*along-a.uy*across,a.y+a.uy*along+a.ux*across,2];
          const end=a.end+a.width*.55,start=a.start*.5;
          this.polygon([point(start,a.width*.45),point(end,a.width),point(end+a.width*.18,0),point(end,-a.width),point(start,-a.width*.45)],'#e9825436','#f3a27da6',1.3);
          const lift=IronCharge.progress(p);
          this.line([point(end*.81,a.width*.63),point(end*.91,0),point(end*.81,-a.width*.63)],lift>.62?'#ffe0a8':'#f0a786',2.2);
          continue;
        }
        if(!p||p.phase!=='windup'&&p.phase!=='charge')continue;
        const ux=Math.cos(p.angle),uy=Math.sin(p.angle),sideX=-uy*enemy.r,sideY=ux*enemy.r;
        const startX=p.phase==='charge'?enemy.x:p.x,startY=p.phase==='charge'?enemy.y:p.y;
        const x=p.x+ux*p.distance,y=p.y+uy*p.distance;
        this.polygon([[startX+sideX,startY+sideY,1],[x+sideX,y+sideY,1],[x-sideX,y-sideY,1],[startX-sideX,startY-sideY,1]],'#eb524535','#f27a688a',1.2);
        const span=Math.max(90,p.distance-(p.phase==='charge'?p.travel:0));
        for(let d=22;d<Math.min(span-10,420);d+=48){
          this.line([[x-ux*(d+14)+sideX*.35,y-uy*(d+14)+sideY*.35,2],[x-ux*d,y-uy*d,2],[x-ux*(d+14)-sideX*.35,y-uy*(d+14)-sideY*.35,2]],'#ffb291',1.8);
        }
      }
    }
    eliteWarnings(actors){
      for(const enemy of actors){
        const p=enemy.elite;
        if(p?.pattern!=='pulse'||p.phase!=='windup')continue;
        this.floor(c=>{
          const col=p.color||'#b8f06a';
          c.beginPath();c.arc(p.x,p.y,p.radius,0,TAU);
          c.fillStyle=col+'30';c.fill();
          c.strokeStyle=col+'cc';c.lineWidth=2.2;c.stroke();
          c.beginPath();c.arc(p.x,p.y,p.radius*(1-p.left/p.duration),0,TAU);
          c.strokeStyle='#eaff9e';c.lineWidth=3;c.stroke();
        });
      }
    }
    finalBossWarning(enemy){
      const {phase,left,duration}=enemy.finale,zone=IronFinalBoss.landing(enemy);
      const progress=Math.max(0,Math.min(1,1-left/duration));
      this.floor(c=>{
        if(zone){
          const {x,y,r}=zone;
          c.beginPath();c.arc(x,y,r,0,TAU);
          c.fillStyle='#91233d55';c.fill();
          c.strokeStyle='#fc5065';c.lineWidth=4;c.stroke();
          c.beginPath();c.arc(x,y,r*progress,0,TAU);
          c.fillStyle='#ff3f5734';c.fill();
          c.strokeStyle='#ff9a97';c.lineWidth=2;c.stroke();
        }else if(phase==='howl'){
          c.strokeStyle='#ee506884';c.lineWidth=2.3;
          for(let i=0;i<3;i++){
            const r=enemy.r+(progress*.8+i*.18)*168;
            c.beginPath();c.arc(enemy.x,enemy.y,r,0,TAU);c.stroke();
          }
        }
      });
    }
    finalBoss(e,time){
      // Colossal quadrupedal Bear/Tank-posture "군체 (Colony)" behemoth: dozens of tangled human zombies fused into a massive 4-legged hulk!
      const c=this.ctx,s=e.r/48,cos=Math.cos(e.angle),sin=Math.sin(e.angle),phase=e.finale.phase;
      const up=e.z||0,moving=Math.hypot(e.vx,e.vy)>6,charged=phase==='charge',howling=phase==='howl';
      const windup=phase==='windup',recovering=phase==='recovery',airborne=IronFinalBoss.airborne(e);
      const tAnim=this.reducedMotion?0:time;
      const gait=this.reducedMotion||!moving?0:Math.sin(tAnim*(charged?14.5:8.5));
      const gaitCos=this.reducedMotion||!moving?0:Math.cos(tAnim*(charged?14.5:8.5));
      const wriggle=Math.sin(tAnim*(howling?12:6));
      const heave=Math.sin(tAnim*(recovering?6.5:4))*2.5;
      const crouch=windup?15:recovering?8:charged?6:0;
      const rearLift=howling?28:airborne?10:0;
      const headPitch=howling?22:charged?-10:windup?-8:0;
      const slowTint=e.slow>0;
      const edgeCol='#ffa2b0',darkOutline='#0d0509';
      const fleshCore=slowTint?'#1c4f73':'#12060b';
      const fleshShadow=slowTint?'#11324a':'#090306';
      const seamCol=slowTint?'#368cc2':'#6e1d30';
      const veinCol=windup||charged||howling?'#ff667c':'#c93048';
      const eyeCol='#ff4a62';
      const L=(x,y,z)=>[e.x+(x*cos-y*sin)*s,e.y+(x*sin+y*cos)*s,up+z*s];
      const P=(x,y,z)=>this.at(...L(x,y,z));
      const D=(x,y,z)=>{const w=L(x,y,z);return depth(w[0],w[1])+z*.03;};

      this.shadow(e.x,e.y,82*s,46*s,Math.max(.12,.52-up*.0011));

      // 1) Compact powerful rear legs (braided human limbs & clinging arms driving a 4-legged Bear/Tank gait)
      const rearLegs=[-1,1].map(side=>{
        const stride=airborne?-.4:howling?-.15:(charged?gait:gait*side);
        const hip=[-46,side*23,44-crouch*.5];
        const knee=[-35+stride*9,side*31,24-crouch*.25];
        const pawX=-52+stride*(charged?22:14),pawZ=airborne?14:Math.max(0,moving?-stride*side*10:0);
        const paw=[pawX,side*29,7+pawZ];
        // Reaching human arms bursting from the rear ankles/haunches
        const tangleArms=[
          [[hip[0]-4,hip[1]+side*4,hip[2]-4],[hip[0]-14,hip[1]+side*12,hip[2]-11+wriggle*3],[hip[0]-20,hip[1]+side*15,hip[2]-16]],
          [[pawX+4,side*32,10+pawZ],[pawX+14,side*36,6+pawZ],[pawX+20,side*33,2+pawZ]]
        ];
        return {side,pts:[hip,knee,paw],widths:[21,18],tangleArms,zKey:D(knee[0],knee[1],knee[2])};
      });

      // 2) Enormous front L4D2 Tank / Bear-posture forelimbs built from braided human corpses + splayed grasping human arms at fists
      const frontLegs=[-1,1].map(side=>{
        const bound=charged?-gait:gait*side;
        const shZ=66-crouch*.9+rearLift*.95+heave*.5;
        const shoulder=[26,side*36,shZ];
        let elbow,fist,fistArms;
        if(howling){
          const wave=Math.sin(tAnim*11+side)*7;
          elbow=[31,side*54,shZ+8+wave];
          fist=[48,side*51,shZ+30-wave*.6];
          fistArms=[-1,0,1].map(k=>[
            [fist[0]+2,fist[1]+side*k*5,fist[2]+3],
            [fist[0]+10,fist[1]+side*(k*10+4),fist[2]+15+wriggle*k*3],
            [fist[0]+18,fist[1]+side*(k*13+6),fist[2]+23]
          ]);
        }else if(airborne){
          elbow=[38,side*49,shZ-14];
          fist=[59,side*42,shZ-28];
          fistArms=[-1,0,1].map(k=>[
            [fist[0]+4,fist[1]+side*k*5,fist[2]-2],
            [fist[0]+14,fist[1]+side*k*9,fist[2]-10],
            [fist[0]+21,fist[1]+side*k*11,fist[2]-16]
          ]);
        }else{
          const stride=windup?0:bound*(charged?26:16);
          const lift=windup?0:Math.max(0,(charged?-gaitCos:bound)*15);
          const brace=windup?10:0;
          elbow=[18+stride*.45,side*(47+brace*.5),36-crouch*.55+lift*.55];
          const fx=52+stride+brace,fy=side*(38+brace*.6),fz=10+lift;
          fist=[fx,fy,fz];
          // Grasping human arms & hands thrusting out from the giant Tank-like knuckle fist & forearm!
          fistArms=[
            [[fx+5,fy-7,fz+2],[fx+15,fy-11,fz+5+wriggle*2],[fx+23,fy-9,Math.max(2,fz-1)]],
            [[fx+7,fy,fz+4],[fx+18,fy+side*2,fz+2],[fx+25,fy+side*4,Math.max(1,fz-4)]],
            [[fx+5,fy+7,fz+2],[fx+15,fy+12,fz+5-wriggle*2],[fx+22,fy+10,Math.max(2,fz-1)]],
            [[elbow[0]+2,elbow[1]+side*6,elbow[2]+4],[elbow[0]+10,elbow[1]+side*16,elbow[2]+10+wriggle*3],[elbow[0]+17,elbow[1]+side*19,elbow[2]+6]]
          ];
        }
        return {side,shoulder,pts:[shoulder,elbow,fist],widths:[29,33],fistArms,zKey:D(elbow[0],elbow[1],elbow[2])};
      });

      const rumpPt=P(-40,0,43-crouch*.5+heave*.3);
      const midPt=P(-8,0,50-crouch*.7+rearLift*.32+heave*.45);
      const chestPt=P(22,0,58-crouch*.85+rearLift*.75+heave*.6);
      const humpPt=P(16,0,80-crouch+rearLift*.92+heave*.8);

      // Writhing human-swarm arms erupting from the colossal hunched shoulder mountain & flanks
      const humpArms=[
        [L(6,-14,84-crouch+rearLift*.8),L(2,-25,98-crouch+rearLift*.9+wriggle*4),L(10,-28,108-crouch+rearLift)],
        [L(6,14,84-crouch+rearLift*.8),L(2,25,98-crouch+rearLift*.9-wriggle*4),L(10,28,108-crouch+rearLift)],
        [L(22,-18,80-crouch+rearLift*.9),L(30,-28,92-crouch+rearLift-wriggle*3),L(38,-25,98-crouch+rearLift)],
        [L(22,18,80-crouch+rearLift*.9),L(30,28,92-crouch+rearLift+wriggle*3),L(38,25,98-crouch+rearLift)],
        [L(-16,-15,67-crouch*.6+rearLift*.3),L(-22,-27,78-crouch*.6+wriggle*3),L(-16,-31,86-crouch*.6)],
        [L(-16,15,67-crouch*.6+rearLift*.3),L(-22,27,78-crouch*.6-wriggle*3),L(-16,31,86-crouch*.6)],
        [L(-32,0,61-crouch*.4),L(-44,wriggle*5,71-crouch*.4),L(-52,-wriggle*4,78-crouch*.4)]
      ];

      // Multi-headed human-swarm "head" cluster sunken between the huge hunched shoulders (NO animal ears/snout!)
      const headZ=54-crouch*.95+rearLift*1.12+headPitch+heave*.5;
      const headCluster=[
        {loc:[57,0,headZ+2],r:12.5,main:true},
        {loc:[50,-14,headZ+7+wriggle*1.4],r:9.2},
        {loc:[50,14,headZ+7-wriggle*1.4],r:9.2},
        {loc:[63,-7,headZ-7-wriggle*1.2],r:8.4},
        {loc:[63,7,headZ-7+wriggle*1.2],r:8.4}
      ];
      // Fused human skulls & upper torsos embedded across the massive arched back/shoulders
      const backHeads=[
        {loc:[16,0,94-crouch+rearLift*.92],r:9.2},
        {loc:[2,-14,83-crouch*.8+rearLift*.6],r:8.4},
        {loc:[2,14,83-crouch*.8+rearLift*.6],r:8.4},
        {loc:[-18,-10,69-crouch*.6+rearLift*.25],r:7.8},
        {loc:[-18,10,69-crouch*.6+rearLift*.25],r:7.8},
        {loc:[30,-20,70-crouch*.85+rearLift*.85],r:8.2},
        {loc:[30,20,70-crouch*.85+rearLift*.85],r:8.2}
      ];
      const allSwarmArms=[...humpArms,...rearLegs.flatMap(l=>l.tangleArms.map(a=>a.map(pt=>L(...pt)))),...frontLegs.flatMap(a=>a.fistArms.map(f=>f.map(pt=>L(...pt))))];

      const strokeLimb=(pts,widths,col,pad)=>{
        const q=pts.map(pt=>P(...pt));
        c.strokeStyle=col;c.fillStyle=col;
        for(let i=0;i<q.length-1;i++){
          c.lineWidth=(widths[i]+pad)*s;
          c.beginPath();c.moveTo(q[i].x,q[i].y);c.lineTo(q[i+1].x,q[i+1].y);c.stroke();
        }
        for(let i=0;i<q.length;i++){
          c.beginPath();c.arc(q[i].x,q[i].y,(widths[Math.min(i,widths.length-1)]*.52+pad*.48)*s,0,TAU);c.fill();
        }
      };

      const drawSilhouettePass=(col,pad,armW)=>{
        c.fillStyle=col;c.strokeStyle=col;
        // All writhing human arms jutting out of the colossal 4-legged mass
        c.beginPath();
        for(const pts of allSwarmArms)pts.forEach((pt,i)=>{const q=this.at(...pt);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});
        c.lineWidth=armW*s;c.stroke();
        // 4 massive braided limbs + hulking Bear/Tank torso silhouette
        for(const leg of rearLegs)strokeLimb(leg.pts,leg.widths,col,pad);
        for(const [pt,rx,ry] of [[rumpPt,29,23],[midPt,37,28],[chestPt,41,34],[humpPt,36,28]]){
          c.beginPath();c.ellipse(pt.x,pt.y,(rx+pad)*s,(ry+pad)*s,0,0,TAU);c.fill();
        }
        for(const arm of frontLegs){
          const sh=P(...arm.shoulder);
          c.beginPath();c.arc(sh.x,sh.y,(21+pad*.6)*s,0,TAU);c.fill();
          strokeLimb(arm.pts,arm.widths,col,pad);
        }
        // Embedded human heads along the hunched back & multi-headed front cluster
        for(const h of [...backHeads,...headCluster]){
          const pt=P(...h.loc);
          c.beginPath();c.arc(pt.x,pt.y,(h.r+pad*.62)*s,0,TAU);c.fill();
        }
      };

      c.save();c.lineCap='round';c.lineJoin='round';
      // PASS 1: Unified razor-sharp Colony silhouette (dark halo -> vivid crimson rim -> obsidian flesh core)
      drawSilhouettePass(darkOutline,8.5,10.2);
      drawSilhouettePass(edgeCol,4.4,7.0);
      drawSilhouettePass(fleshCore,0,3.2);

      // PASS 2: Depth-sorted interior tangled-corpse seam lines so you clearly read dozens of fused human bodies inside the silhouette!
      const details=[];
      const addDetail=(zKey,fn)=>details.push({zKey,fn});

      for(const leg of rearLegs){
        addDetail(leg.zKey,()=>{
          strokeLimb(leg.pts,leg.widths,fleshShadow,1.2);
          strokeLimb(leg.pts,leg.widths.map(w=>w*.86),fleshCore,0);
          const q=leg.pts.map(pt=>P(...pt));
          c.strokeStyle=seamCol;c.lineWidth=2.1*s;
          c.beginPath();c.moveTo(q[0].x-3*s,q[0].y);c.lineTo(q[1].x,q[1].y);c.lineTo(q[2].x+2*s,q[2].y);c.stroke();
        });
      }

      addDetail(D(-4,0,48),()=>{
        // Subtle entangled human torso/spine contour arcs across the giant shoulder hump
        c.strokeStyle=seamCol;c.lineWidth=2.1*s;
        for(const [pt,rx,ry] of [[rumpPt,21,15],[midPt,29,20],[chestPt,33,24],[humpPt,27,19]]){
          c.beginPath();c.ellipse(pt.x,pt.y-2*s,rx*s,ry*s,0,.3,2.8);c.stroke();
        }
        // Individual half-emerged human heads fused into the massive back & shoulders
        for(const h of backHeads){
          const pt=P(...h.loc);
          c.fillStyle=fleshCore;c.strokeStyle=seamCol;c.lineWidth=1.9*s;
          c.beginPath();c.arc(pt.x,pt.y,h.r*s,0,TAU);c.fill();c.stroke();
          c.fillStyle=eyeCol;c.beginPath();c.arc(pt.x+2.2*s,pt.y-.8*s,1.8*s,0,TAU);c.fill();
        }
        // Pulsing crimson sinew threads binding the fused bodies along the hunched spine
        const spinePts=[[-38,0,60-crouch*.4],[-16,0,72-crouch*.6+rearLift*.2],[6,0,89-crouch*.85+rearLift*.65],[24,0,92-crouch*.95+rearLift*.9],[40,0,78-crouch*.85+rearLift]];
        this.line(spinePts.map(pt=>L(...pt)),veinCol,2.5*s);
      });

      for(const arm of frontLegs){
        addDetail(arm.zKey,()=>{
          const sh=P(...arm.shoulder),q=arm.pts.map(pt=>P(...pt));
          strokeLimb(arm.pts,arm.widths,fleshShadow,1.8);
          strokeLimb(arm.pts,arm.widths.map(w=>w*.88),fleshCore,0);
          // Braided human-limb seam lines running down each massive Tank-like forearm
          c.strokeStyle=seamCol;c.lineWidth=2.2*s;
          c.beginPath();c.arc(sh.x,sh.y,15.5*s,-.4,2.4);c.stroke();
          for(const off of [-4,4]){
            c.beginPath();c.moveTo(q[0].x+off*s,q[0].y);c.lineTo(q[1].x-off*.7*s,q[1].y);c.lineTo(q[2].x+off*.8*s,q[2].y);c.stroke();
          }
          // Embedded skull on outer elbow/shoulder
          const elbowHead=P(arm.pts[1][0]+2,arm.pts[1][1]+arm.side*4,arm.pts[1][2]+6);
          c.fillStyle=fleshCore;c.strokeStyle=seamCol;c.lineWidth=1.8*s;
          c.beginPath();c.arc(elbowHead.x,elbowHead.y,6.8*s,0,TAU);c.fill();c.stroke();
          c.fillStyle=eyeCol;c.beginPath();c.arc(elbowHead.x+1.8*s,elbowHead.y-.5*s,1.6*s,0,TAU);c.fill();
        });
      }

      addDetail(D(headCluster[0].loc[0],headCluster[0].loc[1],headCluster[0].loc[2]+14),()=>{
        // Multi-headed human-swarm face mass (5 screaming fused human heads with glowing crimson eyes & mouths)
        for(const h of headCluster){
          const pt=P(...h.loc);
          c.fillStyle=fleshCore;c.strokeStyle=h.main?edgeCol:seamCol;c.lineWidth=(h.main?2.3:1.8)*s;
          c.beginPath();c.arc(pt.x,pt.y,h.r*s,0,TAU);c.fill();c.stroke();
          // Glowing crimson eyes on every fused human head
          const eyeSpan=h.main?3.6:2.2;
          c.fillStyle=eyeCol;
          c.beginPath();c.arc(pt.x-eyeSpan*.5*s,pt.y-1.6*s,(h.main?2.4:1.6)*s,0,TAU);c.fill();
          c.beginPath();c.arc(pt.x+eyeSpan*.8*s,pt.y-1.2*s,(h.main?2.4:1.6)*s,0,TAU);c.fill();
          if(howling||charged||h.main){
            c.fillStyle=howling?'#ff445c':'#8a152a';
            c.beginPath();c.ellipse(pt.x+1*s,pt.y+3.2*s,(h.main?3.8:2.1)*s,(howling?4.4:2.2)*s,0,0,TAU);c.fill();
          }
        }
      });

      details.sort((a,b)=>a.zKey-b.zKey);
      for(const d of details)d.fn();

      const headPt=P(...headCluster[0].loc),shoulderPt=P(16,0,72-crouch+rearLift*.8);
      this.zombieAilments(e,headPt,tAnim,shoulderPt);
      if(!airborne){
        const q=P(14,0,120+rearLift*.7),width=114*s;
        c.fillStyle='#20171d';c.fillRect(q.x-width/2,q.y,width,5.5);
        c.fillStyle='#ff8c9c';c.fillRect(q.x-width/2,q.y,width*Math.max(0,e.hp/e.maxHp),5.5);
      }
      c.restore();
    }
    vehicleAfterimages(g){
      if(this.reducedMotion||!g.boostTrail?.length)return;
      const c=this.ctx;
      for(const pose of g.boostTrail){
        const age=g.time-pose.time;
        if(age<=0||age>=BOOST_TRAIL_SECONDS||Math.hypot(pose.x-g.x,pose.y-g.y)<10)continue;
        c.save();
        c.globalAlpha=.27*(1-age/BOOST_TRAIL_SECONDS)**1.55;
        this.vehicleBody(pose,1,true);
        c.restore();
      }
    }
    vehicleKeyPart(g,L,s,pose,angle,time){
      const res=globalThis.IronKeystones?.resolve?.(g.keystone);
      if(!res)return;
      const c=this.ctx,id=res.base.id,tier=res.tier,col=res.color,t=this.reducedMotion?0:time;
      c.save();c.lineCap='round';c.lineJoin='round';
      if(id==='cs_fortress_hull'){
        // Heavy bolted side-skirt steel armor plates + perimeter spikes + glowing fortress barrier dome!
        for(const side of [-1,1]){
          this.polygon([L(-44,side*25,11),L(48,side*25,11),L(52,side*31,26),L(-42,side*31,26)],'#243344',col,2*s);
          for(const sx of [-30,-12,6,24,42]){
            this.line([L(sx,side*30,19),L(sx,side*(37+tier*2),17)],'#e6f7ff',2.2*s);
          }
        }
        // Reinforced front armored shield bumper
        this.polygon([L(49,-26,12),L(63,-24,14),L(65,0,15),L(63,24,14),L(49,26,12),L(52,22,30),L(52,-22,30)],'#2d435a',col,1.8*s);
        if(tier>=2){
          this.floor(fc=>{
            const pulse=.55+.25*Math.sin(t*5);
            fc.save();fc.strokeStyle=col;fc.globalAlpha=pulse;fc.lineWidth=2.6;
            fc.beginPath();fc.arc(g.x,g.y,68+tier*6,0,TAU);fc.stroke();
            fc.globalAlpha=pulse*.16;fc.fillStyle=col;fc.fill();
            fc.restore();
          });
        }
      }else if(id==='cs_bulldozer_hull'){
        // Massive spinning front spiked steel road-grinder roller + reinforced hazard flanks + roaring twin turbo flames!
        const reach=tier>=3?78:tier>=2?73:67;
        for(const side of [-1,1]){
          this.line([L(42,side*25,18),L(reach-4,side*29,14)],'#342c24',5.5*s);
          this.polygon([L(-36,side*25,13),L(36,side*25,13),L(36,side*30,24),L(-36,side*30,24)],'#3d3124',col,1.6*s);
        }
        // Horizontal rotating steel grinder drum across the front nose!
        this.line([L(reach,-30,15),L(reach,30,15)],'#24201c',12*s);
        this.line([L(reach,-29,15),L(reach,29,15)],col,7*s);
        const spin=Math.sin(t*22);
        for(const sy of [-25,-15,-5,5,15,25]){
          const off=(sy%10===0?spin:-spin)*4;
          this.line([L(reach,sy,15),L(reach+11+off,sy,13)],'#fff2c4',2.5*s);
        }
        // Twin roaring turbo exhaust pipes at rear!
        for(const side of [-1,1]){
          this.line([L(-48,side*15,25),L(-64,side*17,25)],'#2b2724',5.5*s);
          this.line([L(-63,side*17,25),L(-74-Math.sin(t*20+side)*6,side*17,25)],tier>=2?'#ff7832':col,(3.2+tier*.8)*s);
        }
      }else if(id==='rammer'||id==='cs_rammer'||id==='sg_recoil'){
        // Massive spiked siege bulldozer plow bolted to the front bumper + glowing twin rear nitro thrusters
        const reach=tier>=3?77:tier>=2?72:67;
        this.polygon([L(51,-26,12),L(reach,-28,10),L(reach+4,0,12),L(reach,28,10),L(51,26,12),L(55,22,29),L(reach-4,0,28),L(55,-22,29)],'#2b3340',col,1.8*s);
        this.polygon([L(57,-21,15),L(reach,0,15),L(57,21,15),L(59,0,25)],col,'#141922',1.1*s);
        for(const sy of [-22,-11,0,11,22]){
          this.line([L(reach-2,sy,15),L(reach+(sy===0?14:10),sy*1.06,12)],'#ffecc2',2.4*s);
        }
        if(tier>=2){
          for(const side of [-1,1]){
            this.line([L(-49,side*15,24),L(-65,side*17,24)],'#2a3240',5*s);
            this.line([L(-64,side*17,24),L(-72-Math.sin(t*18)*4,side*17,24)],col,3.2*s);
          }
        }
      }else if(id==='grenade_gun'&&pose?.weapon){
        // Bulky wide-bore rotary grenade cannon shroud + thick glowing mortar muzzle mounted on player's gun!
        const b=pose.weapon.breech,m=pose.weapon.muzzle;
        const mid=[(b[0]+m[0])*.5,(b[1]+m[1])*.5,(b[2]+m[2])*.5];
        this.line([b,m],'#1a222e',(tier>=3?11.5:tier>=2?9.8:8.4)*s);
        this.line([b,m],col,(tier>=3?4.4:3.2)*s);
        const mq=this.at(...m),dq=this.at(mid[0],mid[1],mid[2]-4*s);
        c.fillStyle='#1b2432';c.strokeStyle=col;c.lineWidth=1.8*s;
        c.beginPath();c.arc(dq.x,dq.y,(tier>=2?6.8:5.4)*s,0,TAU);c.fill();c.stroke();
        c.fillStyle=col;c.beginPath();c.arc(mq.x,mq.y,(tier>=3?5.6:4.2)*s,0,TAU);c.fill();
        if(tier>=3){c.strokeStyle='#fff1be';c.lineWidth=1.5*s;c.beginPath();c.arc(mq.x,mq.y,7.8*s,0,TAU);c.stroke();}
      }else if(id==='overheat'||id==='cs_inferno'||id==='sg_dragonsbreath'){
        // Glowing plasma radiator fins along upper roof flanks + fiery/cryo core aura
        const heat=Math.min(1,g.keystone?.heat||0),pulse=.55+.45*Math.sin(t*9);
        for(const side of [-1,1]){
          this.line([L(-24,side*23,41),L(22,side*23,41)],'#202834',5.5*s);
          this.line([L(-20,side*23,42),L(18,side*23,42)],col,(2.2+heat*2.4)*s);
        }
        if(pose?.weapon){
          const q=this.at(...pose.weapon.breech);
          c.globalAlpha=.35+heat*.45*pulse;c.fillStyle=col;
          c.beginPath();c.arc(q.x,q.y,(8+tier*3)*s,0,TAU);c.fill();
        }
      }else if(id==='elemental'||id==='cs_cryo'||id==='cs_tesla'||id==='sg_cryo'||id==='sg_tesla'){
        // 3 glowing elemental crystal orbs (Fire / Frost / Shock) orbiting the armored vehicle!
        const cols=['#ff7846','#6fe6ff','#c88dff'],rad=44*s;
        if(tier>=2){
          this.floor(fc=>{fc.strokeStyle=col+'55';fc.lineWidth=1.6;fc.beginPath();fc.arc(g.x,g.y,rad,0,TAU);fc.stroke();});
        }
        for(let i=0;i<3;i++){
          const oa=t*(2.2+tier*.5)+i*TAU/3,ox=g.x+Math.cos(oa)*rad,oy=g.y+Math.sin(oa)*rad,oz=56+Math.sin(t*4+i)*6;
          const q=this.at(ox,oy,oz);
          c.fillStyle=cols[i]+'44';c.beginPath();c.arc(q.x,q.y,(8+tier*1.5)*s,0,TAU);c.fill();
          c.fillStyle=cols[i];c.beginPath();c.arc(q.x,q.y,(4.2+tier*.7)*s,0,TAU);c.fill();
          c.fillStyle='#ffffff';c.beginPath();c.arc(q.x,q.y,1.8*s,0,TAU);c.fill();
        }
      }else if(id==='commander'||id==='cs_squad'||id==='sg_squad'){
        // Tactical radar uplink mast + dish mounted on rear roof with pulsing signal rings
        const basePt=L(-42,0,46),topPt=L(-42,0,72+tier*5);
        this.line([basePt,topPt],'#8aa4c2',2.4*s);
        const q=this.at(...topPt);
        c.fillStyle='#1d2838';c.strokeStyle=col;c.lineWidth=1.8*s;
        c.beginPath();c.arc(q.x,q.y,(5.5+tier)*s,0,TAU);c.fill();c.stroke();
        const wave=(t*1.6)%1;
        c.globalAlpha=(1-wave)*.65;c.strokeStyle=col;c.lineWidth=1.6*s;
        c.beginPath();c.arc(q.x,q.y,(8+wave*(20+tier*7))*s,0,TAU);c.stroke();
      }else if(id==='vampire'||id==='cs_vampire'||id==='sg_vampire'){
        // Jagged crimson bio-blades along both flanks + crimson pulse halo (sawblade ring at T3!)
        for(const side of [-1,1]){
          this.polygon([L(4,side*24,25),L(44,side*31,22),L(28,side*42,20),L(-12,side*32,24)],'#281018',col,1.7*s);
          if(tier>=2)this.line([L(22,side*33,23),L(54,side*34,19)],'#ff9aa8',2.0*s);
        }
        if(tier>=3){
          this.floor(fc=>{
            fc.strokeStyle=col+'88';fc.lineWidth=2;
            for(let i=0;i<6;i++){const a=t*4+i*TAU/6;fc.beginPath();fc.arc(g.x,g.y,68,a,a+.45);fc.stroke();}
          });
        }
      }else if(id==='ricochet'){
        // Glowing cyan prism deflector vanes + rotating geometric orbit diamond around turret
        if(pose?.weapon){
          const m=pose.weapon.muzzle,q=this.at(...m);
          c.strokeStyle=col;c.lineWidth=1.8*s;
          const r=(8+tier*2)*s;
          c.beginPath();c.moveTo(q.x,q.y-r);c.lineTo(q.x+r,q.y);c.lineTo(q.x,q.y+r);c.lineTo(q.x-r,q.y);c.closePath();c.stroke();
        }
        this.floor(fc=>{
          fc.save();fc.translate(g.x,g.y);fc.rotate(t*(1.4+tier*.4));fc.strokeStyle=col+'80';fc.lineWidth=1.7;
          const r=56+tier*4;fc.beginPath();
          for(let i=0;i<4;i++){const a=i*TAU/4;i?fc.lineTo(Math.cos(a)*r,Math.sin(a)*r):fc.moveTo(Math.cos(a)*r,Math.sin(a)*r);}
          fc.closePath();fc.stroke();fc.restore();
        });
      }else if(id==='cs_saw_chassis'){
        // Side-mounted spinning giant circular buzzsaw wheels welded to left/right flanks + glowing saw orbit ring!
        for(const side of [-1,1]){
          this.line([L(-18,side*26,20),L(24,side*26,20)],'#2c231c',6*s);
          for(const sx of [-16,22]){
            const wp=this.at(...L(sx,side*32,16));
            c.fillStyle='#2a2420';c.strokeStyle=col;c.lineWidth=2*s;
            c.beginPath();c.arc(wp.x,wp.y,(9+tier*1.5)*s,0,TAU);c.fill();c.stroke();
            for(let k=0;k<6;k++){
              const a=t*14*side+k*TAU/6;
              c.strokeStyle='#ffeec2';c.lineWidth=1.8*s;
              c.beginPath();c.moveTo(wp.x+Math.cos(a)*6*s,wp.y+Math.sin(a)*6*s);c.lineTo(wp.x+Math.cos(a)*(12+tier*1.5)*s,wp.y+Math.sin(a)*(12+tier*1.5)*s);c.stroke();
            }
          }
        }
        this.floor(fc=>{
          fc.save();fc.strokeStyle=col+'88';fc.lineWidth=2.2;
          const orbR=tier>=3?165:tier>=2?148:132;
          fc.setLineDash([12,10]);fc.beginPath();fc.arc(g.x,g.y,orbR,0,TAU);fc.stroke();fc.setLineDash([]);
          fc.restore();
        });
      }else if(id==='cs_rail_chassis'){
        // Twin electromagnetic Tesla rail towers bolted to both flanks + glowing cyan EMP field ring!
        for(const side of [-1,1]){
          this.polygon([L(-28,side*24,22),L(22,side*24,22),L(22,side*32,38),L(-28,side*32,38)],'#182838',col,1.8*s);
          const coilTop=this.at(...L(18,side*28,44+tier*3));
          c.fillStyle=col;c.beginPath();c.arc(coilTop.x,coilTop.y,(4.5+tier)*s,0,TAU);c.fill();
          c.fillStyle='#ffffff';c.beginPath();c.arc(coilTop.x,coilTop.y,2.2*s,0,TAU);c.fill();
        }
        this.floor(fc=>{
          const pulse=.45+.3*Math.sin(t*7);
          fc.save();fc.strokeStyle=col;fc.globalAlpha=pulse;fc.lineWidth=2.2;
          fc.beginPath();fc.arc(g.x,g.y,82+tier*12,0,TAU);fc.stroke();
          fc.globalAlpha=pulse*.12;fc.fillStyle=col;fc.fill();
          fc.restore();
        });
      }else if(id==='ps_carrier_mothership'){
        // Golden-cyan Carrier flight-deck bays + spinning radar beacon on armored vehicle roof
        for(const side of [-1,1]){
          this.polygon([L(-24,side*20,30),L(20,side*20,30),L(16,side*30,36),L(-20,side*30,36)],'#1d2a3d',tier>=3?'#ffd670':col,1.7*s);
          const bay=this.at(...L(10,side*25,36));
          c.fillStyle=tier>=3?'#ffd670':'#7ce8ff';c.fillRect(bay.x-3*s,bay.y-2*s,6*s,4*s);
        }
        const mast=this.at(...L(-4,0,50+tier*3));
        c.strokeStyle=tier>=3?'#ffd670':col;c.lineWidth=2*s;
        c.beginPath();c.arc(mast.x,mast.y,(8+tier*2)*s,t*3,t*3+Math.PI*1.3);c.stroke();
      }else if(id==='ps_drone_hive'){
        // Hexagonal rotating scrapyard drone launcher hive turret on roof
        const hub=this.at(...L(-2,0,46));
        c.save();c.translate(hub.x,hub.y);c.rotate(t*2.4);
        c.fillStyle='#241e18';c.strokeStyle=col;c.lineWidth=1.8*s;
        c.beginPath();
        for(let k=0;k<6;k++){const a=k*TAU/6,rx=Math.cos(a)*(10+tier)*s,ry=Math.sin(a)*(7+tier*.7)*s;if(!k)c.moveTo(rx,ry);else c.lineTo(rx,ry);}
        c.closePath();c.fill();c.stroke();
        c.fillStyle='#7ce8ff';c.fillRect(-2*s,-2*s,4*s,4*s);
        c.restore();
      }else if(id==='demolition'||id==='sg_flak'||id==='sg_blunderbuss'){
        // Twin heavy side-mounted ordnance missile/warhead pods bolted to left & right APC flanks
        for(const side of [-1,1]){
          this.polygon([L(-18,side*26,28),L(26,side*26,28),L(26,side*36,28),L(-18,side*36,28)],'#28231e',col,1.6*s);
          this.polygon([L(-16,side*26,38),L(24,side*26,38),L(24,side*35,38),L(-16,side*35,38)],'#362d24',col,1.6*s);
          const tip=this.at(...L(28,side*31,33));
          c.fillStyle=col;c.beginPath();c.arc(tip.x,tip.y,(3.6+tier*.8)*s,0,TAU);c.fill();
        }
      }else if(id==='chrono'||id==='cs_colossus'){
        // Rotating violet holographic chronometer clockwork ring beneath the vehicle
        this.floor(fc=>{
          fc.save();fc.translate(g.x,g.y);fc.strokeStyle=col+'88';fc.lineWidth=1.8;
          const r=60+tier*5;fc.beginPath();fc.arc(0,0,r,0,TAU);fc.stroke();
          if(tier>=2){fc.setLineDash([7,6]);fc.beginPath();fc.arc(0,0,r*.78,0,TAU);fc.stroke();fc.setLineDash([]);}
          for(let i=0;i<12;i++){const a=i*TAU/12+t*.35;fc.beginPath();fc.moveTo(Math.cos(a)*(r-6),Math.sin(a)*(r-6));fc.lineTo(Math.cos(a)*r,Math.sin(a)*r);fc.stroke();}
          fc.strokeStyle='#f0dcffaa';fc.lineWidth=2;
          fc.beginPath();fc.moveTo(0,0);fc.lineTo(Math.cos(t*1.6)*r*.62,Math.sin(t*1.6)*r*.62);
          fc.moveTo(0,0);fc.lineTo(Math.cos(-t*.55)*r*.42,Math.sin(-t*.55)*r*.42);fc.stroke();
          fc.restore();
        });
      }
      c.restore();
    }
    vehicle(g,model,scale=1,demo=false){
      if(!demo&&typeof g.deathTime==='number'&&g.deathTime>=.12){this.wreck(g);return;}
      const c=this.ctx,s=scale;
      const hurtFlash=!demo&&g.hurt>0&&Math.floor(g.hurt*22)%2===0;
      const renderAll=()=>{
        const L=this.vehicleBody(g,s),a=g.turret,recoil=demo?0:playerKick(g);
        const frontRims=new Map();
        const playerSeat=playerHatch(g,s),occupants=demo?[]:(this.companions||[]).filter(npc=>npc.seat!=='front');
        const playerRim=this.vehicleHatch(L,PLAYER_HATCH_X,0,true,true);
        for(const [seat,y] of [['rearLeft',-14],['rearRight',14]]){
          frontRims.set(seat,this.vehicleHatch(L,-35,y,false,occupants.some(npc=>npc.seat===seat)));
        }
        const actors=occupants.map(npc=>{
          const pos=IronCrew.pose(g,npc.seat);
          return {pos,paint:()=>{this.companion(npc,pos);frontRims.get(npc.seat)();}};
        });
        let playerPose=null;
        actors.push({pos:playerSeat,paint:()=>{
          const swMax=g.swingAnimMax||.46;
          const swP=!demo&&model?.weapon==='chainsaw'&&g.swingAnim>0?Math.max(0,Math.min(1,1-g.swingAnim/swMax)):0;
          const swEase=swP<.5?2*swP*swP:1-Math.pow(-2*swP+2,2)/2;
          const drawAngle=swP>0?a+(g.swingAnimDir||1)*(swEase*2-1)*.92:a;
          const mount=hatchRig(playerSeat,drawAngle,s,ROOF_Z*s);
          const reload=!demo&&g.reload>0?Math.sin((1-g.reload/g.reloadDuration)*Math.PI):0;
          const pose=this.gunner(mount.pivot,drawAngle,s,recoil,model,reload,playerWeapon(model,g),globalThis.IronCrew?.playerAppearance||null,true,null,mount.baseZ);
          playerPose=pose;
          playerRim();
          if(!demo&&g.muzzle>0){
            const m=model?.slots.muzzle?pose.weapon.extendedMuzzle:pose.weapon.muzzle;
            const ca=Math.cos(a),sa=Math.sin(a);
            this.polygon([[m[0]-sa*4*s,m[1]+ca*4*s,m[2]],[m[0]+ca*21*s,m[1]+sa*21*s,m[2]],[m[0]+sa*4*s,m[1]-ca*4*s,m[2]],m],'#fff1ba');
            const q=this.at(...m);this.ctx.fillStyle='#ffd08533';this.ctx.beginPath();this.ctx.arc(q.x,q.y,18*s,0,TAU);this.ctx.fill();
          }
        }});
        actors.sort((v,w)=>depth(v.pos.x,v.pos.y)-depth(w.pos.x,w.pos.y));
        for(const actor of actors)actor.paint();
        if(!demo&&g.keystone?.baseId)this.vehicleKeyPart(g,L,s,playerPose,a,g.time||0);
        if(!demo&&g.grenadeMuzzle>0){
          const p=grenadeMuzzle(g,g.turret,model),q=this.at(p.x,p.y,p.z);
          this.ctx.fillStyle='#ffc97988';this.ctx.beginPath();this.ctx.arc(q.x,q.y,10*s,0,TAU);this.ctx.fill();
        }
      };
      c.save();
      if(hurtFlash){
        // Classic retro NES/SNES/Metal Slug full-sprite pure-white invincibility blink across vehicle + player + all rear crew!
        if(!this._hurtCanvas){
          this._hurtCanvas=document.createElement('canvas');
          this._hurtCanvas.width=260;this._hurtCanvas.height=260;
          this._hurtCtx=this._hurtCanvas.getContext('2d');
        }
        const hc=this._hurtCtx,anchor=this.at(g.x,g.y,26*s),ox=Math.round(anchor.x-130),oy=Math.round(anchor.y-130);
        hc.setTransform(1,0,0,1,0,0);
        hc.globalCompositeOperation='source-over';
        hc.clearRect(0,0,260,260);
        const origCtx=this.ctx,origCx=this.cx,origCy=this.cy;
        this.ctx=hc;this.cx=origCx-ox;this.cy=origCy-oy;
        try{renderAll();}finally{this.ctx=origCtx;this.cx=origCx;this.cy=origCy;}
        hc.globalCompositeOperation='source-atop';
        hc.fillStyle='rgba(255,255,255,0.92)';
        hc.fillRect(0,0,260,260);
        hc.globalCompositeOperation='source-over';
        c.drawImage(this._hurtCanvas,ox,oy);
      }else{
        renderAll();
      }
      // Initial white/red hit impact ring for first 0.18s of i-frames
      if(!demo&&g.hurt>.165){
        const p=this.at(g.x,g.y,22*s),t=(.325-g.hurt)/.16;
        c.strokeStyle=t<.5?'#ffffff':'#ff7a84';
        c.lineWidth=3.5;c.globalAlpha=Math.max(0,1-t);
        c.beginPath();c.arc(p.x,p.y,(42+t*44)*s,0,TAU);c.stroke();
      }
      c.restore();
    }
    wreck(g){
      const ca=Math.cos(g.hull),sa=Math.sin(g.hull),L=(x,y,z)=>[g.x+x*ca-y*sa,g.y+x*sa+y*ca,z];
      this.shadow(g.x,g.y,64,39,.55);
      const lowerHull=VEHICLE_SHELLS[g.skin]?.belly??BELLY;
      this.prism(lowerHull.map(([x,y])=>L(x,y).slice(0,2)),5,17,'#353330','#211f21','#595650');
      this.polygon([L(-51,-14,19),L(4,-18,22),L(15,-10,20),L(8,16,17),L(-49,16,21)],'#494641','#6d675d',1);
      this.line([L(-44,-11,21),L(-10,-2,20),L(7,10,19)],'#101519',3);
      this.polygon([L(20,-15,17),L(45,-10,16),L(42,11,15),L(18,13,17)],'#333634','#595d55',.8);
      const c=this.ctx;for(let i=0;i<5;i++){const q=this.at(...L(-22+i*10,(i%2?1:-1)*9,18));c.fillStyle=i%2?'#df783e':'#bc5436';c.fillRect(q.x-2,q.y-1,4,2);}
    }
    vehicleDebris(item){
      const c=this.ctx,q=this.at(item.x,item.y,item.z);c.save();c.translate(q.x,q.y);c.rotate(item.angle);c.globalAlpha=Math.min(1,item.life/2);c.strokeStyle='#9ba3aa';c.lineWidth=1;
      if(item.type==='wheel'){c.fillStyle='#14191f';c.beginPath();c.ellipse(0,0,item.size,item.size*.75,0,0,TAU);c.fill();c.stroke();c.strokeStyle='#667785';c.beginPath();c.arc(0,0,item.size*.42,0,TAU);c.stroke();}
      else{c.fillStyle='#4a555f';c.beginPath();c.moveTo(-item.size,-item.size*.4);c.lineTo(item.size*.7,-item.size*.6);c.lineTo(item.size,item.size*.3);c.lineTo(-item.size*.6,item.size*.5);c.closePath();c.fill();c.stroke();c.strokeStyle='#be734f';c.beginPath();c.moveTo(-item.size*.3,0);c.lineTo(item.size*.5,1);c.stroke();}c.restore();
    }
    damageFeedback(){
      const c=this.ctx,flash=this.hitFeedback?.flash||0;
      if(flash>0){const r=Math.hypot(this.width,this.height)*.6,v=c.createRadialGradient(this.width/2,this.height/2,r*.3,this.width/2,this.height/2,r);v.addColorStop(0,'#ed435400');v.addColorStop(1,`rgba(239,64,80,${flash})`);c.fillStyle=v;c.fillRect(0,0,this.width,this.height);}
      const time=this.vehicleState.deathTime;if(typeof time==='number'&&time<.13){c.fillStyle=`rgba(255,221,164,${.34*(1-time/.13)})`;c.fillRect(0,0,this.width,this.height);}
    }
    sniperEnemy(e,time){
      const c=this.ctx,cfg=globalThis.IronCombat?.SNIPERS?.[e.kind],sTier=cfg?.tier||1;
      const s=e.r/12,sn=e.sniper,aiming=sn?.phase==='aim',locked=!!sn?.lock,prog=sn?.progress||0;
      const angle=aiming?sn.aimAngle:e.angle;
      const ca=Math.cos(angle),sa=Math.sin(angle);
      const L=(x,y,z)=>[e.x+(x*ca-y*sa)*s,e.y+(x*sa+y*ca)*s,z*s];
      const moving=!aiming&&Math.hypot(e.vx||0,e.vy||0)>4;
      const gait=moving&&e.stun<=0?Math.sin(time*5.8+(e.phase||0)):0;
      const accent=['#ff5e7e','#ff446b','#ff2e58','#ff1e4c'][sTier-1];
      const trim=['#ffb8c8','#ffd0da','#ffe6ec','#ffffff'][sTier-1];
      const coreCol=e.slow>0?'#3298d4':e.hit>0?'#ff7892':'#9e1a36';
      const tall=44+sTier*3.5,gunZ=29+sTier*2.2,gunLen=26+sTier*5.5;
      const headPt=L(aiming?4:1,0,tall);
      const shoulderPt=L(-1,0,tall-10);
      const hipPt=L(-2,0,20+sTier);
      const head=this.at(...headPt),sh=this.at(...shoulderPt),hip=this.at(...hipPt);
      const muzzlePt=L(gunLen,3.5,gunZ),breechPt=L(-7,4.2,gunZ+1);
      const muzzle=this.at(...muzzlePt),breech=this.at(...breechPt);
      c.save();c.lineCap='round';c.lineJoin='round';
      // 1) Long reverse-jointed strider / tripod legs (distinct non-zombie silhouette!)
      const legs=sTier>=3?[
        [L(-2,-5,21+sTier),L(-10+gait*3,-11,13),L(-7+gait*5,-12,2)],
        [L(-2,5,21+sTier),L(-10-gait*3,11,13),L(-7-gait*5,12,2)],
        [L(4,0,20+sTier),L(10+gait*2,0,12),L(13+gait*4,0,2)]
      ]:[
        [L(-2,-4,20+sTier),L(-7+gait*3,-7,11),L(-2+gait*5,-7,2)],
        [L(-2,4,20+sTier),L(-7-gait*3,7,11),L(-2-gait*5,7,2)]
      ];
      for(const [col,lw] of [['#09060d',7.2],[accent,4.4],[coreCol,2.2]]){
        c.strokeStyle=col;c.lineWidth=lw*s;
        c.beginPath();
        for(const pts of legs)pts.forEach((pt,i)=>{const q=this.at(...pt);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});
        c.stroke();
      }
      // 2) Tier-specific rear silhouettes: hooded cloak (T1) -> dorsal fins (T2) -> reactor drum & halo (T3) -> serrated wings & double halo (T4)
      if(sTier===1){
        const c1=this.at(...L(-3,-6,tall-9)),c2=this.at(...L(-15,-9,12)),c3=this.at(...L(-18,0,8)),c4=this.at(...L(-15,9,12)),c5=this.at(...L(-3,6,tall-9));
        c.fillStyle='#78162c';c.strokeStyle=accent;c.lineWidth=2.0*s;
        c.beginPath();c.moveTo(c1.x,c1.y);c.lineTo(c2.x,c2.y);c.lineTo(c3.x,c3.y);c.lineTo(c4.x,c4.y);c.lineTo(c5.x,c5.y);c.closePath();c.fill();c.stroke();
      }else if(sTier===2){
        for(const side of [-1,1]){
          const b0=this.at(...L(-4,side*6,tall-10)),b1=this.at(...L(-12,side*11,tall+10)),b2=this.at(...L(-8,side*7,tall-4));
          c.fillStyle='#8c1832';c.strokeStyle=accent;c.lineWidth=2.3*s;
          c.beginPath();c.moveTo(b0.x,b0.y);c.lineTo(b1.x,b1.y);c.lineTo(b2.x,b2.y);c.closePath();c.fill();c.stroke();
        }
      }else if(sTier===3){
        const drum=this.at(...L(-10,0,tall-8));
        c.fillStyle='#961634';c.strokeStyle=accent;c.lineWidth=2.5*s;
        c.beginPath();c.ellipse(drum.x,drum.y,8.5*s,10.5*s,0,0,TAU);c.fill();c.stroke();
        c.fillStyle=aiming?'#ffffff':accent;
        c.beginPath();c.arc(drum.x,drum.y,(3.2+prog*2)*s,0,TAU);c.fill();
        // Glowing optical halo behind head
        c.strokeStyle=aiming?trim:accent;c.lineWidth=(1.8+prog*1.2)*s;
        c.beginPath();c.arc(head.x,head.y-2*s,10.5*s,0,TAU);c.stroke();
      }else{
        // Tier 4: Wide serrated apex wing-fins + twin pulsing crimson-white halo!
        const pulse=1+Math.sin(time*10+(e.phase||0))*.08+prog*.18;
        for(const side of [-1,1]){
          const w0=this.at(...L(-4,side*6,tall-9));
          const w1=this.at(...L(-16,side*22*pulse,tall+18));
          const w2=this.at(...L(-18,side*16*pulse,tall-2));
          const w3=this.at(...L(-13,side*11,tall-15));
          c.fillStyle='#100712';c.strokeStyle=accent;c.lineWidth=2.4*s;
          c.beginPath();c.moveTo(w0.x,w0.y);c.lineTo(w1.x,w1.y);c.lineTo(w2.x,w2.y);c.lineTo(w3.x,w3.y);c.closePath();c.fill();c.stroke();
          c.strokeStyle=trim;c.lineWidth=1.1*s;
          c.beginPath();c.moveTo(w0.x,w0.y);c.lineTo(w1.x,w1.y);c.stroke();
        }
        c.strokeStyle=accent;c.lineWidth=(2.4+prog*1.5)*s;
        c.beginPath();c.arc(head.x,head.y-3*s,13.5*s*pulse,0,TAU);c.stroke();
        c.strokeStyle='#ffffff';c.lineWidth=1.1*s;
        c.beginPath();c.arc(head.x,head.y-3*s,9.5*s,0,TAU);c.stroke();
      }
      // 3) Armored torso, angular pauldrons & head
      for(const [col,lw] of [['#09060d',11.5],[accent,8.4],[coreCol,5.2]]){
        c.strokeStyle=col;c.lineWidth=lw*s;
        c.beginPath();c.moveTo(hip.x,hip.y);c.lineTo(sh.x,sh.y);c.stroke();
      }
      if(sTier>=2){
        const pL=this.at(...L(0,-9-sTier,tall-10)),pR=this.at(...L(0,9+sTier,tall-10));
        c.strokeStyle='#09060d';c.lineWidth=(7+sTier)*s;c.beginPath();c.moveTo(pL.x,pL.y);c.lineTo(pR.x,pR.y);c.stroke();
        c.strokeStyle=accent;c.lineWidth=(4.2+sTier*.6)*s;c.beginPath();c.moveTo(pL.x,pL.y);c.lineTo(pR.x,pR.y);c.stroke();
        c.strokeStyle=coreCol;c.lineWidth=2.2*s;c.beginPath();c.moveTo(pL.x,pL.y);c.lineTo(pR.x,pR.y);c.stroke();
      }
      if(sTier===4){
        const chest=this.at(...L(2,0,tall-13));
        c.fillStyle=aiming?'#ffffff':accent;
        c.beginPath();c.arc(chest.x,chest.y,(3.6+prog*1.8)*s,0,TAU);c.fill();
      }
      // Angular marksman helm + glowing crimson optics
      const hr=(6.4+sTier*.65)*s;
      c.fillStyle='#09060d';c.beginPath();c.arc(head.x,head.y,hr+2*s,0,TAU);c.fill();
      c.fillStyle=accent;c.beginPath();c.arc(head.x,head.y,hr+.9*s,0,TAU);c.fill();
      c.fillStyle=coreCol;c.beginPath();c.arc(head.x,head.y,hr-.5*s,0,TAU);c.fill();
      const visorDir=this.at(...L(8,0,tall));
      const vx=(visorDir.x-head.x)*.45,vy=(visorDir.y-head.y)*.45;
      c.fillStyle=locked?'#ffffff':aiming?'#ff8ea4':'#ff1845';
      if(sTier===1){
        c.beginPath();c.arc(head.x+vx,head.y+vy,2.6*s,0,TAU);c.fill();
      }else if(sTier===2){
        c.strokeStyle=locked?'#ffffff':'#ff224e';c.lineWidth=2.3*s;
        c.beginPath();c.moveTo(head.x+vx-3*s,head.y+vy-1.5*s);c.lineTo(head.x+vx,head.y+vy+1.2*s);c.lineTo(head.x+vx+3*s,head.y+vy-1.5*s);c.stroke();
      }else if(sTier===3){
        for(const [ox,oy] of [[0,-2.3],[-2.4,1.6],[2.4,1.6]]){c.beginPath();c.arc(head.x+vx+ox*s,head.y+vy+oy*s,1.7*s,0,TAU);c.fill();}
      }else{
        // Crowned T4 helm horns + blazing crimson slit
        for(const side of [-1,1]){
          const h0=this.at(...L(0,side*4,tall+2)),h1=this.at(...L(-3,side*9,tall+13));
          c.strokeStyle=accent;c.lineWidth=2.2*s;c.beginPath();c.moveTo(h0.x,h0.y);c.lineTo(h1.x,h1.y);c.stroke();
        }
        c.strokeStyle='#ffffff';c.lineWidth=2.4*s;
        c.beginPath();c.moveTo(head.x+vx-4*s,head.y+vy);c.lineTo(head.x+vx+4*s,head.y+vy);c.stroke();
      }
      // 4) Elongated Sniper Bio-Rifle / Twin-Rail Plasma Lance
      const gw=(3.6+sTier*.9)*s;
      c.strokeStyle='#09060d';c.lineWidth=gw+3.4*s;c.beginPath();c.moveTo(breech.x,breech.y);c.lineTo(muzzle.x,muzzle.y);c.stroke();
      c.strokeStyle=accent;c.lineWidth=gw+.9*s;c.beginPath();c.moveTo(breech.x,breech.y);c.lineTo(muzzle.x,muzzle.y);c.stroke();
      c.strokeStyle='#1d1322';c.lineWidth=Math.max(1.4,gw-.9*s);c.beginPath();c.moveTo(breech.x,breech.y);c.lineTo(muzzle.x,muzzle.y);c.stroke();
      // Glowing rail energy nodes along the barrel
      for(let k=1;k<=sTier;k++){
        const frac=.32+k*(.58/(sTier+.4));
        const nx=breech.x+(muzzle.x-breech.x)*frac,ny=breech.y+(muzzle.y-breech.y)*frac;
        c.fillStyle=aiming?'#ffffff':accent;
        c.beginPath();c.arc(nx,ny,(1.6+sTier*.35)*s,0,TAU);c.fill();
      }
      if(sTier>=4){
        const prong1=this.at(...L(gunLen+7,6.2,gunZ+2)),prong2=this.at(...L(gunLen+7,.8,gunZ-2));
        c.strokeStyle=trim;c.lineWidth=1.8*s;
        c.beginPath();c.moveTo(muzzle.x,muzzle.y);c.lineTo(prong1.x,prong1.y);c.moveTo(muzzle.x,muzzle.y);c.lineTo(prong2.x,prong2.y);c.stroke();
      }
      this.zombieAilments(e,head,this.reducedMotion?0:time,sh);
      if(e.hp<e.maxHp||sTier>=2){
        const q=this.at(e.x,e.y,(tall+13)*s),w=Math.max(24,e.r*2.15);
        c.fillStyle='#1c0d14';c.fillRect(q.x-w/2,q.y,w,3.2);
        c.fillStyle=accent;c.fillRect(q.x-w/2,q.y,w*Math.max(0,e.hp/e.maxHp),3.2);
      }
      c.restore();
    }
    drawCargoTrailer(tr,vehicle=null){
      if(!tr?.spec)return;
      const c=this.ctx,sp=tr.spec,ca=Math.cos(tr.angle),sa=Math.sin(tr.angle);
      const L=(lx,ly,lz)=>[tr.x+lx*ca-ly*sa,tr.y+lx*sa+ly*ca,lz];
      const box=(x0,x1,y0,y1,z0,z1,topCol,sideCol,edgeCol)=>{
        const pts=[L(x0,y0,0),L(x1,y0,0),L(x1,y1,0),L(x0,y1,0)].map(p=>[p[0],p[1]]);
        this.prism(pts,z0,z1,topCol,sideCol,edgeCol);
      };
      const halfL=sp.len*.5,halfW=sp.wid*.5,h=sp.height;
      const rarCol=globalThis.IronLoot?.RARITIES?.[sp.rarity]?.color||sp.trim;
      this.shadow(tr.x,tr.y,halfL*1.12,halfW*1.32,.48);

      // Articulated steel A-frame tongue & hitch bar connected to armored vehicle rear bumper!
      const tongueTip=L(halfL+11,0,12);
      this.line([L(halfL,-halfW*.46,11),tongueTip,L(halfL,halfW*.46,11)],'#252c35',4.2);
      this.line([L(halfL,-halfW*.46,11),tongueTip,L(halfL,halfW*.46,11)],'#7f8e9e',1.8);
      if(vehicle){
        const pin=[vehicle.x-Math.cos(vehicle.hull)*49,vehicle.y-Math.sin(vehicle.hull)*49,13];
        this.line([tongueTip,pin],'#151a22',5.6);
        this.line([tongueTip,pin],'#a9b6c4',2.4);
        const pq=this.at(...pin);
        c.fillStyle='#ffe084';c.beginPath();c.arc(pq.x,pq.y,3.2,0,TAU);c.fill();
      }else{
        // Parked stabilizer jack stand
        this.line([tongueTip,L(halfL+11,0,1)],'#7f8e9e',2.4);
      }

      // Axle wheels (1, 2, or 3 axles depending on trailer tier!)
      const axleXs=sp.axles===3?[-halfL*.54,-halfL*.04,halfL*.44]:sp.axles===2?[-halfL*.34,halfL*.28]:[-halfL*.08];
      const wheelSpin=(tr.odometer||0)*.08;
      for(const ax of axleXs){
        for(const side of [-1,1]){
          const wq=this.at(...L(ax,side*(halfW+3),7.5));
          c.save();c.translate(wq.x,wq.y);
          c.fillStyle='#10141a';c.strokeStyle='#39434f';c.lineWidth=1.3;
          c.beginPath();c.ellipse(0,0,7.2,5.6,0,0,TAU);c.fill();c.stroke();
          c.fillStyle='#788796';c.beginPath();c.ellipse(0,0,3.1,2.4,0,0,TAU);c.fill();
          c.fillStyle='#dce6f0';
          c.fillRect(Math.cos(wheelSpin)*1.8-1,Math.sin(wheelSpin)*1.3-1,2,2);
          c.restore();
        }
      }

      // Heavy steel flatbed chassis frame
      box(-halfL,halfL,-halfW,halfW,7,13,'#3b424d','#21262e','#626e7d');

      // Type-specific 3D Cargo Superstructure!
      const count=tr.grid?.items?.length||0;
      if(sp.id==='utility'){
        // Open flatbed with wooden deck, steel side rails, and visible dynamic cargo crates!
        box(-halfL+2,halfL-2,-halfW+2,halfW-2,13,14.5,'#7d674d','#544331','#a68d6c');
        // Side rail posts & horizontal bars
        for(const side of [-1,1]){
          this.line([L(-halfL+2,side*(halfW-1.5),21),L(halfL-2,side*(halfW-1.5),21)],'#8f9aa6',2.2);
          for(const px of [-halfL+4,0,halfL-4])this.line([L(px,side*(halfW-1.5),13),L(px,side*(halfW-1.5),21)],'#6c7682',2);
        }
        this.line([L(halfL-2,-halfW+1.5,21),L(halfL-2,halfW-1.5,21)],'#8f9aa6',2.2);
        // Visible cargo boxes inside the open cart!
        const crates=Math.min(4,Math.max(count>0?1:0,Math.ceil(count/2)));
        const slots=[[-halfL*.5,-halfW*.4,12,10,9],[halfL*.1,-halfW*.35,13,11,11],[-halfL*.35,halfW*.1,14,10,10],[halfL*.15,halfW*.15,11,9,8]];
        for(let i=0;i<crates;i++){
          const [cx0,cy0,cl,cw,ch]=slots[i];
          box(cx0,cx0+cl,cy0,cy0+cw,14.5,14.5+ch,i%2?'#b58b4e':'#627d60',i%2?'#75562b':'#3e523d','#e0c78d');
        }
      }else if(sp.id==='covered'){
        // Military olive arched canvas tarp with structural ribs!
        box(-halfL+1,halfL-1,-halfW+1,halfW-1,13,13+h*.72,sp.body,sp.side,'#394534');
        box(-halfL+2,halfL-2,-halfW*.76,halfW*.76,13+h*.72,13+h,sp.top,sp.body,sp.trim);
        for(const rx of [-halfL*.62,0,halfL*.62]){
          this.line([L(rx,-halfW+1,14),L(rx,-halfW*.76,13+h),L(rx,halfW*.76,13+h),L(rx,halfW-1,14)],'#344030',1.8);
        }
      }else if(sp.id==='van'){
        // Tall corrugated box cargo van with logistics blue stripe & roof vent!
        box(-halfL+1,halfL-1,-halfW+1,halfW-1,13,13+h,sp.top,sp.side,'#ced7e0');
        // Logistics racing stripe along top edge & sides
        box(-halfL+3,halfL-3,-halfW*.35,halfW*.35,13+h,13+h+3,'#5c6672','#3a424d','#95a4b5');
        for(const side of [-1,1]){
          this.line([L(-halfL+3,side*halfW,13+h*.52),L(halfL-3,side*halfW,13+h*.52)],sp.trim,3.2);
        }
        // Rear cargo door center seam
        this.line([L(-halfL,0,14),L(-halfL,0,13+h-1)],'#252c35',1.8);
      }else if(sp.id==='military'){
        // Sloped armored tactical carrier with side armor skirts, roof rack & flashing beacons!
        box(-halfL+1,halfL-1,-halfW+1,halfW-1,13,13+h*.62,sp.body,sp.side,'#7e9491');
        box(-halfL+4,halfL-4,-halfW*.84,halfW*.84,13+h*.62,13+h,sp.top,sp.body,sp.trim);
        // Rooftop spare fuel/gear rack + twin beacons
        box(-halfL*.55,halfL*.35,-halfW*.58,halfW*.58,13+h,13+h+4.5,'#354242','#222b2b',sp.trim);
        const blink=Math.sin((this.vehicleState?.time||this.idleTime||0)*8)>0;
        for(const side of [-1,1]){
          const bq=this.at(...L(halfL-6,side*(halfW*.62),13+h+3));
          c.fillStyle=blink?sp.trim:'#ffbf5e';
          c.beginPath();c.arc(bq.x,bq.y,2.8,0,TAU);c.fill();
        }
      }else{
        // heavy_rig: Massive 3-axle armored twin-container convoy rig with gold hazard striping!
        box(-halfL+1,-2,-halfW+1,halfW-1,13,13+h,sp.top,sp.side,sp.trim);
        box(2,halfL-1,-halfW+1,halfW-1,13,13+h*.92,'#555c6b','#2d323d',sp.trim);
        // Gold armored top vault lid & twin flashing convoy beacons!
        box(-halfL+5,-5,-halfW*.68,halfW*.68,13+h,13+h+5,'#3b3f4a','#23262e','#ffd970');
        for(const side of [-1,1]){
          this.line([L(-halfL+3,side*(halfW+.4),22),L(halfL-3,side*(halfW+.4),22)],'#ffc64a',3.4);
          this.line([L(-halfL+3,side*(halfW+.4),22),L(halfL-3,side*(halfW+.4),22)],'#161920',1.1);
        }
        const blink=Math.sin((this.vehicleState?.time||this.idleTime||0)*9)>0;
        for(const lx of [-halfL+7,halfL-7]){
          const bq=this.at(...L(lx,0,13+h+6));
          c.fillStyle=blink?'#ffe884':'#ff9d3b';
          c.beginPath();c.arc(bq.x,bq.y,3.6,0,TAU);c.fill();
        }
      }

      // Rear red tail lights (brake lamps) + rarity rear trim bar
      for(const side of [-1,1]){
        const tq=this.at(...L(-halfL-1,side*(halfW-4),11.5));
        c.fillStyle=vehicle?'#ff2e4c':'#962d3c';
        c.fillRect(tq.x-2.2,tq.y-1.6,4.4,3.2);
      }
      this.line([L(-halfL-1,-halfW+2,13),L(-halfL-1,halfW-2,13)],rarCol,2);
    }
    drawWorldLootPostFog(g,time){
      if(!globalThis.IronLoot)return;
      const c=this.ctx;
      const inv=g.extraction?.inv;
      let nearestItem=null,nearItemD=175;
      let nearestTr=null,nearTrD=175;
      c.save();
      // 1) Parked Cargo Trailer beacon highlights above night fog!
      for(const tr of this.worldTrailers||[]){
        if(!visible(tr.x,tr.y,this.camera,this.width,this.height,95))continue;
        const rar=IronLoot.RARITIES[tr.spec.rarity];
        const q=this.at(tr.x,tr.y,10);
        const pulse=.6+.4*Math.sin(time*4.5+tr.tid);
        const rx=tr.spec.len*.64,ry=tr.spec.wid*.78;
        c.globalAlpha=.22+.16*pulse;
        c.fillStyle=rar.color;
        c.beginPath();c.ellipse(q.x,q.y+6,rx,ry,0,0,TAU);c.fill();
        c.globalAlpha=.82;
        c.strokeStyle=rar.color;c.lineWidth=tr.spec.rarity==='legendary'?2.4:1.7;
        c.setLineDash([7,5]);
        c.beginPath();c.ellipse(q.x,q.y+6,rx,ry,0,0,TAU);c.stroke();
        c.setLineDash([]);
        // Compact floating tier tag above parked trailer
        const tagQ=this.at(tr.x,tr.y,tr.spec.height+24);
        const tagText=`${tr.spec.short} ${tr.spec.cols}×${tr.spec.rows}`;
        c.globalAlpha=.92;
        c.font='700 10px "Malgun Gothic", Arial, sans-serif';
        c.textAlign='center';
        const tw=c.measureText(tagText).width+10;
        c.fillStyle='rgba(10,14,22,.82)';
        c.fillRect(tagQ.x-tw/2,tagQ.y-10,tw,15);
        c.fillStyle=rar.color;
        c.fillText(tagText,tagQ.x,tagQ.y+1);
        const d=Math.hypot(tr.x-g.x,tr.y-g.y);
        if(d<nearTrD){nearTrD=d;nearestTr=tr;}
      }
      // 2) Ground Loot items above night fog!
      for(const it of this.worldLoot||[]){
        if(it.dead||!visible(it.x,it.y,this.camera,this.width,this.height,50))continue;
        const def=IronLoot.ITEMS[it.defId];
        if(!def)continue;
        const rar=IronLoot.RARITIES[def.rarity];
        const bob=Math.sin(time*4.2+it.phase)*2.4;
        const q=this.at(it.x,it.y,10+bob);
        const pulse=.65+.35*Math.sin(time*5.5+it.phase);
        const rad=def.rarity==='legendary'?22:def.rarity==='epic'?18:14;
        c.globalAlpha=.32+.22*pulse;
        c.fillStyle=rar.color;
        c.beginPath();c.ellipse(q.x,q.y+6,rad,rad*.62,0,0,TAU);c.fill();
        c.globalAlpha=.92;
        c.strokeStyle=rar.color;c.lineWidth=def.rarity==='legendary'?2.2:1.5;
        c.beginPath();c.ellipse(q.x,q.y+6,rad*.82,rad*.5,0,0,TAU);c.stroke();
        const bw=Math.min(24,12+def.w*4),bh=Math.min(20,10+def.h*3.5);
        c.globalAlpha=1;
        c.fillStyle='#0a0d13';c.fillRect(q.x-bw/2-1.5,q.y-bh/2-1.5,bw+3,bh+3);
        c.fillStyle=rar.bg;c.fillRect(q.x-bw/2,q.y-bh/2,bw,bh);
        c.strokeStyle=rar.color;c.lineWidth=1.5;c.strokeRect(q.x-bw/2,q.y-bh/2,bw,bh);
        c.fillStyle=rar.color;c.fillRect(q.x-bw/2+2,q.y-bh/2+2,bw-4,2.5);
        if(def.rarity==='legendary'||def.rarity==='epic'){
          const sp=4+pulse*4;
          c.fillStyle='#ffffff';
          c.beginPath();c.moveTo(q.x,q.y-bh/2-sp);c.lineTo(q.x+1.5,q.y-bh/2-1.5);c.lineTo(q.x+sp,q.y-bh/2);c.lineTo(q.x+1.5,q.y-bh/2+1.5);c.lineTo(q.x,q.y-bh/2+sp);c.lineTo(q.x-1.5,q.y-bh/2+1.5);c.lineTo(q.x-sp,q.y-bh/2);c.lineTo(q.x-1.5,q.y-bh/2-1.5);c.closePath();c.fill();
        }
        const d=Math.hypot(it.x-g.x,it.y-g.y);
        if(d<nearItemD){nearItemD=d;nearestItem=it;}
      }
      // 3) Unified Tarkov [E] interaction prompt (Trailer hitch/swap OR instant item pickup!)
      if(this.state==='playing'){
        if(nearestTr&&(!nearestItem||nearTrD<=nearItemD+42)){
          const sp=nearestTr.spec,rar=IronLoot.RARITIES[sp.rarity];
          const hasTr=!!inv?.trailer;
          const mystery=nearestTr.inspected?`화물 ${nearestTr.grid.items.length}개`:'화물 ???';
          const label=hasTr
            ?`[E] ${sp.name} 화물 확인 / 교체 (${sp.cols}×${sp.rows} · 감속 −${Math.round(sp.speedPenalty*100)}%)`
            :`[E] ${sp.name} 즉시 연결 (${sp.cols}×${sp.rows} · ${mystery})`;
          const q=this.at(nearestTr.x,nearestTr.y,sp.height+42);
          c.globalAlpha=1;
          c.font='800 12px "Malgun Gothic", Arial, sans-serif';
          c.textAlign='center';
          const tw=c.measureText(label).width+18;
          c.fillStyle='rgba(10,15,24,.94)';
          c.strokeStyle=rar.color;
          c.lineWidth=1.8;
          c.fillRect(q.x-tw/2,q.y-16,tw,22);
          c.strokeRect(q.x-tw/2,q.y-16,tw,22);
          c.fillStyle=rar.color;
          c.fillText(label,q.x,q.y);
        }else if(nearestItem){
          const def=IronLoot.ITEMS[nearestItem.defId],rar=IronLoot.RARITIES[def.rarity];
          const bag=IronLoot.activeBagGrid(inv);
          const canFit=!inv||!!((bag&&IronLoot.findFirstFit(bag,def.id))||IronLoot.findFirstFit(inv.safe,def.id));
          const q=this.at(nearestItem.x,nearestItem.y,30);
          const label=canFit
            ?`[E] ${def.name} (${def.w}×${def.h} · ${def.weight}kg · ${def.price}C)`
            :`[E] 공간 부족 · 정리 (${def.name} ${def.w}×${def.h})`;
          c.globalAlpha=1;
          c.font='800 11.5px "Malgun Gothic", Arial, sans-serif';
          c.textAlign='center';
          const tw=c.measureText(label).width+16;
          c.fillStyle=canFit?'rgba(10,14,22,.92)':'rgba(46,16,20,.94)';
          c.strokeStyle=canFit?rar.color:'#ff6874';
          c.lineWidth=1.6;
          c.fillRect(q.x-tw/2,q.y-15,tw,21);
          c.strokeRect(q.x-tw/2,q.y-15,tw,21);
          c.fillStyle=canFit?rar.color:'#ffd0d6';
          c.fillText(label,q.x,q.y);
        }
      }
      c.restore();
    }
    drawExtractionOverlays(g,time){
      const ext=g?.extraction;
      if(!ext)return;
      const c=this.ctx;
      // 1) 30s Extraction Flare Holdout Zone & Emerald Sky Beam!
      if(ext.flare){
        const fl=ext.flare,frac=Math.max(0,Math.min(1,1-fl.left/Math.max(1,fl.total)));
        const pulse=.7+.3*Math.sin(time*7);
        this.floor(fc=>{
          fc.save();
          fc.fillStyle=fl.inside?'rgba(82,255,168,.13)':'rgba(255,180,72,.12)';
          fc.beginPath();fc.arc(fl.x,fl.y,fl.r,0,TAU);fc.fill();
          fc.strokeStyle=fl.inside?'#52ffa8':'#ffbf5e';
          fc.lineWidth=3.6;
          fc.beginPath();fc.arc(fl.x,fl.y,fl.r,0,TAU);fc.stroke();
          fc.strokeStyle='#ffffff';
          fc.lineWidth=5;
          fc.beginPath();fc.arc(fl.x,fl.y,fl.r-7,-Math.PI/2,-Math.PI/2+TAU*frac);fc.stroke();
          fc.restore();
        });
        // Tall vertical emerald flare smoke & light beam!
        const base=this.at(fl.x,fl.y,6),top=this.at(fl.x,fl.y,420);
        c.save();
        const beamG=c.createLinearGradient(base.x,base.y,top.x,top.y);
        beamG.addColorStop(0,'rgba(82,255,168,.78)');
        beamG.addColorStop(.5,'rgba(82,255,168,.30)');
        beamG.addColorStop(1,'rgba(82,255,168,0)');
        c.strokeStyle=beamG;c.lineWidth=18+6*pulse;
        c.beginPath();c.moveTo(base.x,base.y);c.lineTo(top.x,top.y);c.stroke();
        c.strokeStyle='rgba(235,255,244,.85)';c.lineWidth=4;
        c.beginPath();c.moveTo(base.x,base.y);c.lineTo(top.x,top.y);c.stroke();
        c.fillStyle='#ffffff';c.beginPath();c.arc(base.x,base.y,6+2*pulse,0,TAU);c.fill();
        // Top-center live flare countdown HUD strip (cleanly below keystone badge & sandbox toolbar!)
        const cx=this.width*.5,by=178;
        const msg=fl.inside
          ?`▶ 탈출 신호탄 방어 중 · 남은 시간 ${fl.left.toFixed(1)}초 (초록 구역 유지)`
          :`⚠ 탈출 신호탄 구역 이탈! 초록 구역으로 복귀하세요 (${fl.left.toFixed(1)}초 남음)`;
        c.font='800 13px "Malgun Gothic", Arial, sans-serif';
        c.textAlign='center';
        const bw=Math.max(330,c.measureText(msg).width+28);
        c.fillStyle=fl.inside?'rgba(10,36,24,.92)':'rgba(54,26,12,.94)';
        c.strokeStyle=fl.inside?'#52ffa8':'#ffae42';
        c.lineWidth=2;
        c.fillRect(cx-bw/2,by,bw,32);
        c.strokeRect(cx-bw/2,by,bw,32);
        c.fillStyle=fl.inside?'#8cffc8':'#ffd58c';
        c.fillText(msg,cx,by+20);
        c.fillStyle=fl.inside?'#52ffa8':'#ffae42';
        c.fillRect(cx-bw/2+2,by+27,(bw-4)*frac,3);
        c.restore();
      }
      // 2) Active Megaphone / Nitro status pill at top-center
      const pills=[];
      if(ext.megaphone&&ext.megaphone.until>time){
        pills.push({text:`📢 확성기 작동 중 · ${Math.ceil(ext.megaphone.until-time)}초 (스폰 ×${ext.megaphone.mult})`,col:'#ffba66',bg:'rgba(46,24,10,.9)'});
      }
      if((ext.buffs?.ignoreWeightUntil||0)>time){
        pills.push({text:`⚡ 니트로 과적 무시 · ${Math.ceil(ext.buffs.ignoreWeightUntil-time)}초`,col:'#7ceeff',bg:'rgba(10,32,46,.9)'});
      }
      if(pills.length){
        c.save();
        c.font='800 11.5px "Malgun Gothic", Arial, sans-serif';
        c.textAlign='center';
        let py=ext.flare?216:178;
        for(const p of pills){
          const bw=c.measureText(p.text).width+22;
          c.fillStyle=p.bg;c.strokeStyle=p.col;c.lineWidth=1.4;
          c.fillRect(this.width*.5-bw/2,py,bw,22);
          c.strokeRect(this.width*.5-bw/2,py,bw,22);
          c.fillStyle=p.col;c.fillText(p.text,this.width*.5,py+15);
          py+=26;
        }
        c.restore();
      }
    }
    drawQuickConsumablesHud(g){
      if(this.battleMap!=='city'||this.state!=='playing'||!globalThis.IronLoot||!g?.extraction?.inv)return;
      const list=IronLoot.quickConsumables(g.extraction.inv);
      const c=this.ctx;
      const slotW=78,slotH=44,gap=6,totalW=slotW*4+gap*3;
      const x0=Math.round(this.width*.5-totalW*.5);
      const y0=this.height-114;
      c.save();
      for(let i=0;i<4;i++){
        const sx=x0+i*(slotW+gap),entry=list[i];
        const rar=entry?IronLoot.RARITIES[entry.def.rarity]:null;
        c.fillStyle=entry?'rgba(14,20,30,.92)':'rgba(10,14,20,.62)';
        c.strokeStyle=entry?rar.border:'rgba(120,140,166,.32)';
        c.lineWidth=entry?1.6:1;
        c.fillRect(sx,y0,slotW,slotH);
        c.strokeRect(sx,y0,slotW,slotH);
        // Keycap badge [1]~[4]
        c.fillStyle='rgba(255,255,255,.12)';
        c.fillRect(sx+3,y0+3,14,14);
        c.font='800 10px Arial, sans-serif';
        c.fillStyle='#dce6f2';c.textAlign='center';
        c.fillText(String(i+1),sx+10,y0+13);
        if(entry){
          c.fillStyle=rar.color;
          c.fillRect(sx+2,y0+slotH-3,slotW-4,2);
          c.font='800 10.5px "Malgun Gothic", Arial, sans-serif';
          c.fillStyle='#f4f8ff';c.textAlign='left';
          c.fillText(entry.def.short,sx+21,y0+15);
          c.font='600 9px "Malgun Gothic", Arial, sans-serif';
          c.fillStyle=rar.color;
          const sub=entry.def.use.extractFlare?'30초 탈출':entry.def.use.strikeFlare?'공중 폭격':entry.def.use.randomBox?'랜덤 부착물':entry.def.use.megaphone?'스폰 폭증':entry.def.use.fragBlast?'대형 폭파':entry.def.use.molotov?'화염 장판':entry.def.use.empRadius?'광역 기절':entry.def.use.ignoreWeightSec?'과적 무시':entry.def.use.repairPlate?'차체 수리':'즉시 사용';
          c.fillText(sub,sx+6,y0+33);
        }else{
          c.font='600 9.5px "Malgun Gothic", Arial, sans-serif';
          c.fillStyle='#5c6a7d';c.textAlign='center';
          c.fillText('소모품 없음',sx+slotW*.5+4,y0+28);
        }
      }
      c.restore();
    }
    drawTopmostHostileThreats(time){
      const c=this.ctx,w=this.width,h=this.height;
      c.save();c.lineCap='round';c.lineJoin='round';
      // 1) Topmost Fluorescent Red Aiming Lasers (always above fog, explosions, flames, bullets, melee!)
      for(const e of this.enemies||[]){
        if(e.dead||!e.sniper||e.sniper.phase!=='aim')continue;
        const sn=e.sniper,cfg=globalThis.IronCombat?.SNIPERS?.[e.kind],tier=cfg?.tier||1;
        const aimA=sn.aimAngle,prog=sn.progress||0,locked=!!sn.lock;
        const barrelLen=e.r*1.85+10,mz=(29+tier*2.2)*(e.r/12);
        const mx=e.x+Math.cos(aimA)*barrelLen,my=e.y+Math.sin(aimA)*barrelLen;
        const g=this.vehicleState;
        const distToPlayer=g?Math.max(8,Math.hypot(g.x-mx,g.y-my)):(sn.aimLength||420);
        const len=locked?Math.max(10,sn.aimLength||distToPlayer):distToPlayer;
        const ex=mx+Math.cos(aimA)*len,ey=my+Math.sin(aimA)*len;
        const p0=this.at(mx,my,mz),p1=this.at(ex,ey,mz);
        const flash=locked?(.68+.32*Math.sin(time*58)):(.75+.25*Math.sin(time*(10+prog*22)));
        // Layer A: Dark high-contrast outer casing so the beam is impossible to lose over bright white/orange VFX
        c.globalAlpha=locked?.92:.58+prog*.28;
        c.strokeStyle='#08040a';
        c.lineWidth=locked?(8.2+tier*.9):(4.8+prog*2.6+tier*.35);
        c.setLineDash([]);
        c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.stroke();
        // Layer B: Blazing fluorescent crimson outer glow
        c.globalAlpha=locked?.46*flash:(.20+prog*.22)*flash;
        c.strokeStyle='#ff0d3c';
        c.lineWidth=locked?(14+tier*1.6):(8+prog*4.5);
        c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.stroke();
        // Layer C: Vivid fluorescent red laser body (dashed while tracking -> solid thick flash when locked!)
        c.globalAlpha=locked?1:(.78+prog*.22);
        c.strokeStyle='#ff1442';
        c.lineWidth=locked?(4.6+tier*.55):(2.4+prog*1.8+tier*.25);
        if(!locked){c.setLineDash([16,7]);c.lineDashOffset=-time*(130+prog*140);}
        c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.stroke();
        c.setLineDash([]);
        // Layer D: Pure white razor inner core + endpoint laser dot right on player!
        c.globalAlpha=locked?(.88+.12*flash):(.48+prog*.42);
        c.strokeStyle='#ffffff';
        c.lineWidth=locked?(1.9+tier*.22):(.95+prog*.75);
        c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.stroke();
        // Crisp red laser dot terminating at the player target
        const dotR=locked?5.5:3.2+prog*2.2;
        c.globalAlpha=.92;c.fillStyle='#ff1442';c.beginPath();c.arc(p1.x,p1.y,dotR,0,TAU);c.fill();
        c.fillStyle='#ffffff';c.beginPath();c.arc(p1.x,p1.y,dotR*.45,0,TAU);c.fill();
        // Muzzle charging sight ring (or offscreen edge warning arrow if sniper is offscreen!)
        const onScreen=p0.x>=12&&p0.x<=w-12&&p0.y>=12&&p0.y<=h-12;
        if(onScreen){
          const ringR=Math.max(5,(24+tier*3.5)*(1-prog*.74));
          c.globalAlpha=.9;
          c.strokeStyle='#08040a';c.lineWidth=4.2;c.beginPath();c.arc(p0.x,p0.y,ringR,0,TAU);c.stroke();
          c.strokeStyle=locked?'#ffffff':'#ff1442';c.lineWidth=2.1;c.beginPath();c.arc(p0.x,p0.y,ringR,0,TAU);c.stroke();
          const flareR=(locked?8.5:4+prog*4.2)+tier*.7;
          c.fillStyle='#ff1442';c.beginPath();c.arc(p0.x,p0.y,flareR,0,TAU);c.fill();
          c.fillStyle='#ffffff';c.beginPath();c.arc(p0.x,p0.y,flareR*.5,0,TAU);c.fill();
        }else{
          const cx=Math.max(22,Math.min(w-22,p0.x)),cy=Math.max(22,Math.min(h-22,p0.y));
          const ia=Math.atan2(p1.y-p0.y,p1.x-p0.x);
          c.save();c.translate(cx,cy);c.rotate(ia);c.globalAlpha=.95;
          c.fillStyle='#08040a';c.beginPath();c.moveTo(13,0);c.lineTo(-9,-9);c.lineTo(-5,0);c.lineTo(-9,9);c.closePath();c.fill();
          c.fillStyle=locked?'#ffffff':'#ff1442';c.beginPath();c.moveTo(10,0);c.lineTo(-7,-6.5);c.lineTo(-4,0);c.lineTo(-7,6.5);c.closePath();c.fill();
          c.restore();
        }
      }
      // 2) Topmost Fluorescent Red Hostile Projectiles (always crisp above every player VFX!)
      for(const b of this.hostile||[]){
        if(b.dead)continue;
        const tier=b.tier||1,rad=(b.r||7.5)*1.08;
        const tailLen=44+tier*11;
        const q=this.at(b.x,b.y,26);
        const t=this.at(b.x-Math.cos(b.angle)*tailLen,b.y-Math.sin(b.angle)*tailLen,26);
        const sa=Math.atan2(q.y-t.y,q.x-t.x);
        // 3-layer high-contrast trail
        c.globalAlpha=.84;c.strokeStyle='#08040a';c.lineWidth=rad*1.55;
        c.beginPath();c.moveTo(t.x,t.y);c.lineTo(q.x,q.y);c.stroke();
        c.globalAlpha=.95;c.strokeStyle='#ff1442';c.lineWidth=rad*1.05;
        c.beginPath();c.moveTo(t.x,t.y);c.lineTo(q.x,q.y);c.stroke();
        c.globalAlpha=.92;c.strokeStyle='#fff0f4';c.lineWidth=rad*.42;
        c.beginPath();c.moveTo(t.x+(q.x-t.x)*.25,t.y+(q.y-t.y)*.25);c.lineTo(q.x,q.y);c.stroke();
        // Elongated fluorescent crimson-white energy bolt head
        c.save();c.translate(q.x,q.y);c.rotate(sa);
        c.globalAlpha=.42;c.fillStyle='#ff0d3c';
        c.beginPath();c.ellipse(0,0,rad*2.35,rad*1.55,0,0,TAU);c.fill();
        c.globalAlpha=1;
        c.fillStyle='#08040a';
        c.beginPath();c.moveTo(rad*2.1,0);c.lineTo(-rad*.35,-rad*1.12);c.lineTo(-rad*1.65,0);c.lineTo(-rad*.35,rad*1.12);c.closePath();c.fill();
        c.fillStyle='#ff1442';
        c.beginPath();c.moveTo(rad*1.85,0);c.lineTo(-rad*.3,-rad*.86);c.lineTo(-rad*1.35,0);c.lineTo(-rad*.3,rad*.86);c.closePath();c.fill();
        c.fillStyle='#ffffff';
        c.beginPath();c.moveTo(rad*1.25,0);c.lineTo(-rad*.15,-rad*.42);c.lineTo(-rad*.85,0);c.lineTo(-rad*.15,rad*.42);c.closePath();c.fill();
        if(tier>=3){
          c.strokeStyle='#ff486b';c.lineWidth=1.6;
          c.beginPath();c.moveTo(-rad*.4,-rad*1.45);c.lineTo(rad*.5,0);c.lineTo(-rad*.4,rad*1.45);c.stroke();
        }
        c.restore();
      }
      // 3) Topmost Luminous Rolling Enemies (Roller) & Ranged Sniper Glow (always bright crimson through night fog!)
      for(const e of this.enemies||[]){
        if(e.dead||!visible(e.x,e.y,this.camera,w,h,55))continue;
        if(e.kind==='roller'){
          const s=e.r/12,rl=e.roll;
          const dashing=rl?.phase==='dash',windup=rl?.phase==='windup';
          const spin=rl?rl.spin:(e.stun>0?(e.phase||0):time*16+(e.phase||0));
          const hop=dashing?Math.abs(Math.sin(spin*.6))*6.5*s:windup?Math.sin(time*48)*1.6*s:Math.abs(Math.sin(spin*.5))*2.4*s;
          const ca=Math.cos(e.angle),sa=Math.sin(e.angle);
          const L=(x,y,z)=>[e.x+(x*ca-y*sa)*s,e.y+(x*sa+y*ca)*s,z*s];
          const cz=15.5+hop/s,R=13.2;
          const q=this.at(...L(0,0,cz));
          const pulse=.78+.22*Math.sin(time*(dashing?28:18)+(e.phase||0));

          // Windup telegraph: charging crimson ring + forward rolling chevron lane!
          if(windup){
            const prog=1-Math.max(0,(rl.timer||0)/.52);
            const wf=this.at(...L(28+prog*26,0,6)),w0=this.at(...L(14,0,6));
            c.globalAlpha=.45+prog*.45;c.strokeStyle='#ff1848';c.lineWidth=4.5*s;
            c.beginPath();c.moveTo(w0.x,w0.y);c.lineTo(wf.x,wf.y);c.stroke();
            const cL=this.at(...L(20+prog*26,-10,6)),cR=this.at(...L(20+prog*26,10,6));
            c.strokeStyle='#ffffff';c.lineWidth=2.2*s;
            c.beginPath();c.moveTo(cL.x,cL.y);c.lineTo(wf.x,wf.y);c.lineTo(cR.x,cR.y);c.stroke();
            c.globalAlpha=.55*pulse;c.strokeStyle='#ff3b5c';c.lineWidth=2.5*s;
            c.beginPath();c.arc(q.x,q.y,(22-prog*7)*s,0,TAU);c.stroke();
          }

          // Rolling tread skid streaks + kicked-up sparks behind the tumbling wheel!
          const trailLen=dashing?62:windup?24:28;
          const t0=this.at(...L(-8,0,4)),t1=this.at(...L(-8-trailLen,0,4));
          c.globalAlpha=(dashing?.58:.30)*pulse;c.strokeStyle='#ff1442';c.lineWidth=(dashing?17:10)*s;
          c.beginPath();c.moveTo(t1.x,t1.y);c.lineTo(t0.x,t0.y);c.stroke();
          c.globalAlpha=dashing?.88:.52;c.strokeStyle='#ff8fa6';c.lineWidth=(dashing?5.5:3)*s;
          c.beginPath();c.moveTo(t1.x+(t0.x-t1.x)*.35,t1.y+(t0.y-t1.y)*.35);c.lineTo(t0.x,t0.y);c.stroke();

          // Ground contact shadow directly beneath the hopping rolling wheel
          const gShadow=this.at(...L(0,0,1));
          c.globalAlpha=.55;c.fillStyle='#090206';
          c.beginPath();c.ellipse(gShadow.x,gShadow.y,(13-hop*.35)*s,(7.5-hop*.2)*s,0,0,TAU);c.fill();

          // True 3D perspective-projected tumbling wheel rim! (Top visibly rolls FORWARD, bottom rolls BACKWARD along e.angle!)
          c.globalAlpha=(dashing?.44:.28)*pulse;c.fillStyle='#ff0d3c';
          c.beginPath();c.arc(q.x,q.y,(dashing?23:18)*s,0,TAU);c.fill();

          // Draw 3D tumbling wheel tire ring projected in the vertical rolling plane (x = cos(a)*R, z = cz + sin(a)*R)
          const rimPts=[];
          for(let k=0;k<12;k++){
            const a=spin+k*TAU/12;
            const rSpike=k%2===0?R+4.2:R-1.0; // jagged rolling spiked treads!
            rimPts.push(this.at(...L(Math.cos(a)*rSpike,Math.sin(a*2)*2.2,Math.max(2,cz+Math.sin(a)*rSpike))));
          }
          c.globalAlpha=.98;
          c.fillStyle='#0c0308';c.strokeStyle='#0c0308';c.lineWidth=4.5*s;
          c.beginPath();rimPts.forEach((pt,i)=>{if(i)c.lineTo(pt.x,pt.y);else c.moveTo(pt.x,pt.y);});c.closePath();c.fill();c.stroke();
          c.fillStyle=dashing?'#ff1e4a':'#d91d42';c.strokeStyle='#ff7a96';c.lineWidth=2.2*s;
          c.beginPath();rimPts.forEach((pt,i)=>{if(i)c.lineTo(pt.x,pt.y);else c.moveTo(pt.x,pt.y);});c.closePath();c.fill();c.stroke();

          // 3D tumbling curled-body ribs & glowing eyes rotating OVER the top of the wheel
          for(let k=0;k<3;k++){
            const a=spin+k*TAU/3,a2=a+.85;
            const pA=this.at(...L(Math.cos(a)*(R-1.5),2.8,Math.max(2,cz+Math.sin(a)*(R-1.5))));
            const pB=this.at(...L(Math.cos(a2)*(R-1.5),-2.8,Math.max(2,cz+Math.sin(a2)*(R-1.5))));
            c.strokeStyle='#ffd6df';c.lineWidth=2.3*s;
            c.beginPath();c.moveTo(pA.x,pA.y);c.lineTo(pB.x,pB.y);c.stroke();
            c.fillStyle='#ffffff';
            c.beginPath();c.arc(pA.x,pA.y,2.2*s,0,TAU);c.fill();
          }
          // Glowing red-white axle hub
          c.fillStyle='#ff3d60';c.beginPath();c.arc(q.x,q.y,5.2*s,0,TAU);c.fill();
          c.fillStyle='#ffffff';c.beginPath();c.arc(q.x,q.y,2.4*s,0,TAU);c.fill();
        }else if(e.sniper||globalThis.IronCombat?.SNIPERS?.[e.kind]){
          const s=e.r/12,cfg=globalThis.IronCombat?.SNIPERS?.[e.kind],sTier=cfg?.tier||1;
          const qBody=this.at(e.x,e.y,(24+sTier*2)*s),qHead=this.at(e.x,e.y,(42+sTier*3)*s);
          const pulse=.75+.25*Math.sin(time*12+(e.phase||0));
          // Luminous crimson aura + glowing red silhouette accent visible even in deep night fog
          c.globalAlpha=.30*pulse;c.fillStyle='#ff1e4c';
          c.beginPath();c.ellipse(qBody.x,qBody.y,17*s,22*s,0,0,TAU);c.fill();
          c.globalAlpha=.88;c.strokeStyle='#ff486b';c.lineWidth=2.2*s;
          c.beginPath();c.ellipse(qBody.x,qBody.y,11*s,15*s,0,0,TAU);c.stroke();
          c.globalAlpha=.96;c.fillStyle='#ff2450';
          c.beginPath();c.arc(qHead.x,qHead.y,4.6*s,0,TAU);c.fill();
          c.fillStyle='#ffffff';
          c.beginPath();c.arc(qHead.x,qHead.y,2.1*s,0,TAU);c.fill();
        }
      }
      c.restore();
    }
    zombie(e,time){
      if(e.finale){this.finalBoss(e,time);return;}
      if(e.sniper||globalThis.IronCombat?.SNIPERS?.[e.kind]){this.sniperEnemy(e,time);return;}
      const c=this.ctx,tier=e.tier||0,style=enemyStyle(e.kind,tier),boss=e.kind==='boss',s=e.r/12;
      const ca=Math.cos(e.angle),sa=Math.sin(e.angle),L=(x,y,z)=>[e.x+(x*ca-y*sa)*s,e.y+(x*sa+y*ca)*s,z*s];
      const elite=e.elite,action=e.charge||(elite?.pattern==='rush'&&['windup','charge'].includes(elite.phase)?elite:null);
      const pose=action?globalThis.IronCharge?.posture(action):null;
      const gait=e.stun>0?0:Math.sin(time*(e.kind==='runner'?13:8)+(e.phase||0)),reach=e.melee>0?7:0;
      let torso=null,armor=L,headPoint=L(2,0,43),limbs=[
        [L(0,-2,22),L(gait*3,-4,12),L(gait*6-2,-5,2)],
        [L(0,2,22),L(-gait*3,4,12),L(-gait*6-2,5,2)],
        [L(0,0,24),L(1,0,35)],
        [L(1,-2,33),L(8,-8,27),L(15+reach,-8,24+reach*.5)],
        [L(1,2,33),L(8,8,27),L(15+reach,8,24+reach*.5)]
      ];
      if(pose){
        const {hip,lean,low,reach,stride,kneel}=pose,cant=Math.cos(lean),pitch=Math.sin(lean);
        const upper=(x,y,z)=>L(x*cant+z*pitch,y,Math.max(2,hip+z*cant-x*pitch));
        headPoint=upper(2.3,0,22);
        torso=[upper(0,0,1),upper(.7,0,14)];
        armor=(x,y,z)=>upper(x,y,z-22);
        limbs=[-1,1].flatMap(side=>{
          const lead=side*stride,step=side===1?kneel:0;
          return [
            [L(0,side*3,hip),L(-9*low+lead*7+step*6,side*5,2+hip*.43+step*2),L(lead*13-2-23*low+step*14,side*6,2+Math.max(0,lead)*5)],
            [upper(1,side*3,12),upper(5.5+side*stride*4,side*(7-low*2),10+reach*4),upper(13-5*reach+side*stride*5,side*(9-low*3),6+reach*24)]
          ];
        });
      }else if(e.kind==='beast'){
        headPoint=L(19,0,27);torso=[L(-12,0,20),L(12,0,23)];limbs=[[-11,-5,1],[-11,5,-1],[10,-5,-1],[10,5,1]].map(([x,y,step])=>[L(x,y,19),L(x+gait*step*5,y*1.3,10),L(x+gait*step*9+4,y*1.4,2)]);limbs.push([L(-12,0,22),L(-24,0,27),L(-29,gait*3,25)]);
      }else if(e.kind==='crawler'){
        headPoint=L(12,0,22);torso=[L(-11,0,10),L(5,0,15)];limbs=[[-1,-1],[1,1]].map(([side,step])=>[L(3,side*4,14),L(11+gait*step*5,side*10,7),L(22+gait*step*4,side*9,2)]);
      }else if(e.kind==='runner'){
        headPoint=L(13,0,38);torso=[L(-5,0,22),L(7,0,31)];
        limbs=[
          ...[-1,1].map(side=>[L(-4,side*3,22),L(gait*side*11-1,side*5,11),L(gait*side*14-6,side*6,2)]),
          ...[-1,1].map(side=>[L(6,side*3,31),L(2-gait*side*7,side*8,23),L(15-gait*side*9+reach,side*9,26)])
        ];
      }
      if(tier>0&&e.kind!=='crawler'){limbs.push([armor(-1,-9-tier,34),armor(2,0,37+tier),armor(-1,9+tier,34)]);if(tier>1){torso=torso||[L(0,0,23),L(1,0,35)];limbs.push([armor(-1,-10,34),armor(-6,-14,40+tier*2)],[armor(-1,10,34),armor(-6,14,40+tier*2)]);}if(tier>2)limbs.push([armor(-2,-4,42),armor(-6,-7,52)],[armor(-2,4,42),armor(-6,7,52)]);}
      const isBoomer=elite?.pattern==='pulse'||e.kind==='bomber';
      const isCharger=elite?.pattern==='rush';
      c.save();c.lineCap='round';c.lineJoin='round';
      if(isBoomer){
        // L4D2 Boomer: massively bloated wobbling belly, stubby wide legs, tiny arms, glowing bile pustules.
        const edgeCol=elite?.color||'#b8f06a',coreCol=e.slow>0?'#2581b6':'#0c120b';
        const wind=elite?.phase==='windup'?1-elite.left/elite.duration:e.arming!==undefined?1-Math.max(0,e.arming)/.8:0;
        const swell=1+wind*.36+Math.sin(time*4.5+(e.phase||0))*.05;
        const wobble=gait*2.2;
        headPoint=L(6,wobble*.25,38);
        const belly=this.at(...L(5,wobble*.3,21));
        const chest=this.at(...L(-1,wobble*.2,31));
        const head=this.at(...headPoint);
        const stubLegs=[
          [L(-2,-7,17),L(gait*2.5-1,-9,9),L(gait*4-2,-8.5,2)],
          [L(-2,7,17),L(-gait*2.5-1,9,9),L(-gait*4-2,8.5,2)]
        ];
        const stubArms=[
          [L(1,-11*swell,31),L(8,-13*swell,25),L(14,-11*swell,22)],
          [L(1,11*swell,31),L(8,13*swell,25),L(14,11*swell,22)]
        ];
        const layers=[['#100c13',11.5,3.2],[edgeCol,9.0,1.6],[coreCol,4.8,0]];
        for(const [color,lw,pad] of layers){
          c.beginPath();
          for(const pts of [...stubLegs,...stubArms])pts.forEach((pt,i)=>{const q=this.at(...pt);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});
          c.strokeStyle=color;c.lineWidth=lw*s*.82;c.stroke();
          c.fillStyle=color;
          // Huge protruding Boomer belly + bloated upper chest + sunken head
          c.beginPath();c.ellipse(belly.x,belly.y,(15.5*swell+pad)*s,(13.8*swell+pad)*s,0,0,TAU);c.fill();
          c.beginPath();c.ellipse(chest.x,chest.y,(11.8*swell+pad)*s,(9.6*swell+pad)*s,0,0,TAU);c.fill();
          c.beginPath();c.arc(head.x,head.y,(7.0+pad)*s,0,TAU);c.fill();
        }
        // Glowing swollen toxic bile pustules on the belly
        const pulseGlow=wind>0||Math.sin(time*8+(e.phase||0))>.2;
        const boils=[[-5,-2,3.4],[4,2,4.1],[-1,5,3.0],[7,-4,2.8],[-6,4,2.6],[1,-6,2.9]];
        for(const [bx,by,br] of boils){
          c.fillStyle=wind>.45?'#f4ff9c':pulseGlow?'#cbff6b':'#8fd649';
          c.beginPath();c.arc(belly.x+bx*s*swell,belly.y+by*s*swell,br*s*(.85+wind*.35),0,TAU);c.fill();
        }
        if(e.kind==='bomber'&&e.arming!==undefined){const q=this.at(e.x,e.y,56*s),col=Math.sin(time*25)>0?'#f4ff9c':'#b8f06a';this.deferText(tc=>{tc.save();tc.fillStyle=col;tc.font='bold 15px Arial';tc.textAlign='center';tc.fillText('!',q.x,q.y);tc.restore();});this.floor(c=>{c.strokeStyle='#b8f06aa8';c.lineWidth=1.8;c.beginPath();c.arc(e.x,e.y,98*(1-Math.max(0,e.arming)/.8),0,TAU);c.stroke();});}
        this.zombieAilments(e,head,this.reducedMotion?0:time,belly);
        if(e.hp<e.maxHp||boss||elite){
          const q=this.at(e.x,e.y,55*s),w=Math.max(26,e.r*2.1);
          c.fillStyle='#20171d';c.fillRect(q.x-w/2,q.y,w,3);
          c.fillStyle=edgeCol;c.fillRect(q.x-w/2,q.y,w*Math.max(0,e.hp/e.maxHp),3);
        }
        c.restore();
        return;
      }
      if(isCharger){
        // L4D2 Charger: colossal overgrown muscular right arm & shoulder hump + tiny withered left arm!
        const edgeCol=elite?.color||'#ffcd86',coreCol=e.slow>0?'#2581b6':'#0f0b0a';
        const charging=elite.phase==='charge',winding=elite.phase==='windup';
        const lean=charging?.52:winding?-.18:.18;
        const cant=Math.cos(lean),pitch=Math.sin(lean),hip=charging?20:winding?18:22;
        const U=(x,y,z)=>L(x*cant+z*pitch,y,Math.max(2,hip+z*cant-x*pitch));
        const stride=charging?Math.sin((elite.travel||0)*.14)*1.35:winding?0:gait;
        const legs=[
          [L(-1,-5.5,hip),L(stride*6-1,-6.5,11),L(stride*11-3,-7,2)],
          [L(-1,5.5,hip),L(-stride*6-1,6.5,11),L(-stride*11-3,7,2)]
        ];
        // Tiny withered left arm (-y side)
        const tinyArm=[U(0,-7.5,13),U(3,-10,7),U(6,-9,3)];
        // GIGANTIC overgrown right arm (+y side): braces back on windup, thrusts straight forward on charge!
        const armX=charging?26:winding?-6:15,armZ=charging?11:winding?9:5;
        const bigArm=[U(1,7.5,15),U(armX*.52,13.5,armZ+4),U(armX,10.5,armZ)];
        const bigShoulder=this.at(...U(1,8.5,17));
        const bigFist=this.at(...U(armX+3,10,armZ));
        const torsoLine=[U(-1,1,1),U(2,3,15)];
        headPoint=U(4,-2,21);
        const head=this.at(...headPoint);
        const layers=[['#100c13',11.5,21,5.2,9.8,3.2],[edgeCol,8.8,17.2,3.4,8.2,1.6],[coreCol,4.5,11.0,1.6,5.8,0]];
        for(const [color,legW,bigW,tinyW,headR,pad] of layers){
          c.strokeStyle=color;
          // Legs & torso
          c.beginPath();for(const pts of legs)pts.forEach((pt,i)=>{const q=this.at(...pt);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});c.lineWidth=legW*s;c.stroke();
          this.line(torsoLine,color,(legW+6.5)*s);
          // Tiny withered left arm
          this.line(tinyArm,color,tinyW*s);
          // Small hunched head
          c.fillStyle=color;c.beginPath();c.arc(head.x,head.y,headR*s,0,TAU);c.fill();
          // Colossal right shoulder hump + giant overgrown muscular arm + club fist
          c.beginPath();c.ellipse(bigShoulder.x,bigShoulder.y,(11+pad)*s,(9.5+pad)*s,0,0,TAU);c.fill();
          this.line(bigArm,color,bigW*s);
          c.beginPath();c.arc(bigFist.x,bigFist.y,(9.2+pad)*s,0,TAU);c.fill();
        }
        // Glowing amber ridge highlight on giant fist/forearm during charge/windup
        c.fillStyle=charging?'#fff0b8':edgeCol;
        c.beginPath();c.arc(bigFist.x,bigFist.y,3.6*s,0,TAU);c.fill();
        this.zombieAilments(e,head,this.reducedMotion?0:time,bigShoulder);
        if(e.hp<e.maxHp||boss||elite){
          const q={x:head.x,y:head.y-17*s},w=Math.max(28,e.r*2.2);
          c.fillStyle='#20171d';c.fillRect(q.x-w/2,q.y,w,3);
          c.fillStyle=edgeCol;c.fillRect(q.x-w/2,q.y,w*Math.max(0,e.hp/e.maxHp),3);
        }
        c.restore();
        return;
      }
      // "군체 (Colony)" fused-zombie monsters for non-shambler red enemies:
      // roller -> Fast-rolling 1-hit tangled human wheel, splitter -> Centaur-posture swarm, crawler -> 3-headed scuttling swarm, brute/boss -> Minotaur-posture human swarm
      const isColonyMonster=!elite&&(e.kind==='brute'||e.kind==='splitter'||e.kind==='crawler'||e.kind==='roller'||boss);
      if(isColonyMonster){
        const edgeCol=style.edge,coreCol=e.slow>0?'#236a99':'#16080e',seamCol=e.slow>0?'#7dd8ff':'#dc4c66';
        const eyeCol='#ffd4dc';
        const P=(x,y,z)=>this.at(...L(x,y,z));
        const wriggle=this.reducedMotion?0:Math.sin(time*7+(e.phase||0));
        let mainHead=null,bodyAnchor=null,barZ=56;
        if(e.kind==='roller'){
          // 군체 굴림체 (Colony Roller): 3 fused human zombies curled into a fast-spinning wheel/ball rolling toward the vehicle (1-hit kill!)
          const spin=e.stun>0?(e.phase||0):(this.reducedMotion?0:time*14.5)+(e.phase||0);
          const R=12.5,cz=16.5;
          const wheelArms=[],wheelHeads=[],wheelTorsos=[];
          for(let i=0;i<3;i++){
            const a=spin+i*TAU/3,aNext=a+1.05,side=(i%2?1:-1)*3.6;
            const c0=Math.cos(a),s0=Math.sin(a),c1=Math.cos(aNext),s1=Math.sin(aNext);
            const cm=Math.cos(a+.52),sm=Math.sin(a+.52);
            // Curled human torso segment forming the spinning rim
            wheelTorsos.push([L(c0*R,side,cz+s0*R),L(cm*(R+2.2),side*.4,cz+sm*(R+2.2)),L(c1*R,-side*.6,cz+s1*R)]);
            // Tumbling human head on the rim
            wheelHeads.push(P(c1*(R+2.2),-side*.6,cz+s1*(R+2.2)));
            // Flailing human arm/leg spokes kicking outward as the corpse-ball rolls!
            const aLimb=a+.35,cl=Math.cos(aLimb),sl=Math.sin(aLimb);
            wheelArms.push([L(cl*R,side*.8,cz+sl*R),L(cl*(R+7.5),side*2.1,Math.max(2,cz+sl*(R+7.5)))]);
          }
          const coreCenter=P(0,0,cz);
          mainHead=wheelHeads[0];bodyAnchor=coreCenter;barZ=42;
          // Crisp speed-blur streaks trailing behind the rolling zombie ball
          if(!this.reducedMotion&&e.stun<=0){
            c.strokeStyle='#ff8fa088';c.lineWidth=2.0*s;
            for(const [dy,dz,len] of [[-6,9,18],[6,13,16],[0,23,20]]){
              const t0=P(-10,dy,dz),t1=P(-10-len,dy,dz);
              c.beginPath();c.moveTo(t0.x,t0.y);c.lineTo(t1.x,t1.y);c.stroke();
            }
          }
          const layers=[['#1c040b',9.6,6.4,3.2],['#ff385c',7.4,4.8,1.7],['#c21b3b',3.8,2.2,0]];
          for(const [col,lw,aw,pad] of layers){
            c.strokeStyle=col;c.fillStyle=col;
            c.beginPath();c.arc(coreCenter.x,coreCenter.y,(10.5+pad)*s,0,TAU);c.fill();
            c.beginPath();for(const pts of wheelTorsos)pts.forEach((pt,i)=>{const q=this.at(...pt);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});c.lineWidth=lw*s;c.stroke();
            c.beginPath();for(const pts of wheelArms)pts.forEach((pt,i)=>{const q=this.at(...pt);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});c.lineWidth=aw*s;c.stroke();
            for(const h of wheelHeads){c.beginPath();c.arc(h.x,h.y,(4.8+pad*.7)*s,0,TAU);c.fill();}
          }
          c.strokeStyle='#ff94a8';c.lineWidth=1.9*s;
          c.beginPath();c.arc(coreCenter.x,coreCenter.y,6.8*s,spin,spin+2.1);c.stroke();
          c.beginPath();c.arc(coreCenter.x,coreCenter.y,6.8*s,spin+Math.PI,spin+Math.PI+2.1);c.stroke();
          for(const h of wheelHeads){
            c.fillStyle='#ffffff';c.beginPath();c.arc(h.x+1.2*s,h.y-.4*s,1.65*s,0,TAU);c.fill();
          }
        }else if(e.kind==='splitter'){
          // 군체 켄타우로스 (Colony Centaur): 4-legged galloping equine mass of fused zombies + towering humanoid upper torso & clinging fused heads/arms
          const gallop=gait;
          const horseLegs=[
            [L(-15,-6,18),L(-18+gallop*7,-8,10),L(-20+gallop*11,-7,2)],
            [L(-15,6,18),L(-18-gallop*7,8,10),L(-20-gallop*11,7,2)],
            [L(8,-6.5,20),L(10-gallop*7,-8.5,11),L(14-gallop*12,-7.5,2)],
            [L(8,6.5,20),L(10+gallop*7,8.5,11),L(14+gallop*12,7.5,2)]
          ];
          const tail=[L(-18,0,21),L(-27,wriggle*4,19),L(-34,-wriggle*5,14)];
          const upperArms=[
            [L(10,-7,36),L(18,-12,30),L(25+reach,-10,27+wriggle*2)],
            [L(10,7,36),L(18,12,30),L(25+reach,10,27-wriggle*2)]
          ];
          // Extra fused zombie arms clawing from the equine belly/flanks
          const colonyArms=[
            [L(-4,-7,20),L(-2,-14,15+wriggle*2),L(4,-16,12)],
            [L(-4,7,20),L(-2,14,15-wriggle*2),L(4,16,12)],
            [L(8,-4,28),L(16,-7,25-wriggle*2)]
          ];
          const croup=P(-14,0,20),midBody=P(-2,0,21),chest=P(10,0,29),upperTorso=P(11,0,37);
          const fusedSideL=P(-7,-7.5,23),fusedSideR=P(-7,7.5,23);
          mainHead=P(13,0,46);bodyAnchor=chest;barZ=60;
          const layers=[['#10070c',10.2,6.2,3.4],[edgeCol,7.6,4.2,1.6],[coreCol,3.8,1.9,0]];
          for(const [col,lw,aw,pad] of layers){
            c.strokeStyle=col;c.fillStyle=col;
            c.beginPath();for(const pts of [...horseLegs,tail,...upperArms])pts.forEach((pt,i)=>{const q=this.at(...pt);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});c.lineWidth=lw*s;c.stroke();
            c.beginPath();for(const pts of colonyArms)pts.forEach((pt,i)=>{const q=this.at(...pt);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});c.lineWidth=aw*s;c.stroke();
            for(const [pt,rx,ry] of [[croup,8.2,6.8],[midBody,10.5,7.8],[chest,8.8,7.6],[upperTorso,7.6,6.8]]){
              c.beginPath();c.ellipse(pt.x,pt.y,(rx+pad)*s,(ry+pad)*s,0,0,TAU);c.fill();
            }
            for(const [pt,r] of [[fusedSideL,4.6],[fusedSideR,4.6],[mainHead,6.8]]){
              c.beginPath();c.arc(pt.x,pt.y,(r+pad*.8)*s,0,TAU);c.fill();
            }
          }
          c.strokeStyle=seamCol;c.lineWidth=1.6*s;
          c.beginPath();c.ellipse(midBody.x,midBody.y,6.8*s,4.2*s,0,.2,2.8);c.stroke();
          for(const pt of [mainHead,fusedSideL,fusedSideR]){
            c.fillStyle=eyeCol;c.beginPath();c.arc(pt.x+1.5*s,pt.y-.6*s,1.5*s,0,TAU);c.fill();
          }
        }else if(e.kind==='crawler'){
          // 군체 크롤러 (Colony Scuttling Swarm): 3 fused human zombie torsos/heads scuttling on 6 tangled human arms
          const scurryLegs=[
            [L(5,-5,12),L(13+gait*5,-13,8),L(21+gait*6,-12,2)],
            [L(5,5,12),L(13-gait*5,13,8),L(21-gait*6,12,2)],
            [L(-2,-6,11),L(1-gait*5,-16,7),L(6-gait*6,-18,2)],
            [L(-2,6,11),L(1+gait*5,16,7),L(6+gait*6,18,2)],
            [L(-10,-5,10),L(-12+gait*4,-13,6),L(-16+gait*5,-14,2)],
            [L(-10,5,10),L(-12-gait*4,13,6),L(-16-gait*5,14,2)]
          ];
          const massRear=P(-6,0,10),massFront=P(3,0,12);
          const headC=P(13,0,17+wriggle*1.4),headL=P(9,-8.5,14-wriggle*1.6),headR=P(9,8.5,14+wriggle*1.6);
          mainHead=headC;bodyAnchor=massFront;barZ=36;
          const projScurry=scurryLegs.map(pts=>pts.map(pt=>this.at(...pt)));
          const layers=[['#10070c',8.6,3.1],[edgeCol,6.3,1.5],[coreCol,3.1,0]];
          for(const [col,lw,pad] of layers){
            c.strokeStyle=col;c.fillStyle=col;
            c.beginPath();for(const pts of projScurry){c.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);}c.lineWidth=lw*s;c.stroke();
            c.beginPath();c.ellipse(massRear.x,massRear.y,(8.5+pad)*s,(7+pad)*s,0,0,TAU);c.fill();
            c.beginPath();c.ellipse(massFront.x,massFront.y,(9.5+pad)*s,(8.2+pad)*s,0,0,TAU);c.fill();
            for(const [pt,r] of [[headC,5.8],[headL,4.9],[headR,4.9]]){
              c.beginPath();c.arc(pt.x,pt.y,(r+pad*.75)*s,0,TAU);c.fill();
            }
          }
          c.strokeStyle=seamCol;c.lineWidth=1.5*s;
          c.beginPath();c.ellipse(massFront.x,massFront.y,5.6*s,4.2*s,0,.2,2.7);c.stroke();
          for(const pt of [headC,headL,headR]){
            c.fillStyle=eyeCol;c.beginPath();c.arc(pt.x+1.3*s,pt.y-.5*s,1.4*s,0,TAU);c.fill();
          }
        }else{
          // 군체 미노타우로스 체형 (brute) & 군체 거대 미노타우로스 체형 (boss):
          // Hulking Minotaur silhouette sculpted PURELY out of tangled human zombies!
          // Twin curved "horn-like" arches are formed by fused human bodies & outstretched arms arching forward from the shoulders (NO animal horns!).
          const titan=boss;
          const bullLean=pose?pose.lean:.14;
          const cant=Math.cos(bullLean),pitch=Math.sin(bullLean),hip=pose?pose.hip:21;
          const U=(x,y,z)=>L(x*cant+z*pitch,y,Math.max(2,hip+z*cant-x*pitch));
          const stride=pose?pose.stride:gait;
          const legs=[
            [L(-2,-7,hip),L(-6+stride*5,-9,12),L(stride*9-1,-8.5,2)],
            [L(-2,7,hip),L(-6-stride*5,9,12),L(-stride*9-1,8.5,2)]
          ];
          const mainArms=[
            [U(1,-12,18),U(7-stride*3,-16,10),U(15+reach-stride*4,-13,5)],
            [U(1,12,18),U(7+stride*3,16,10),U(15+reach+stride*4,13,5)]
          ];
          // Arched human-arm "horn" silhouettes erupting from shoulder-fused zombies and curving upward/forward!
          const span=titan?1.2:1;
          const humanHornArches=[
            [U(1,-11,22),U(5,-16*span,31*span+wriggle*1.2),U(16*span,-13*span,35*span)],
            [U(1,11,22),U(5,16*span,31*span-wriggle*1.2),U(16*span,13*span,35*span)],
            [U(-1,-10,21),U(2,-17*span,27*span-wriggle),U(11*span,-15*span,32*span)],
            [U(-1,10,21),U(2,17*span,27*span+wriggle),U(11*span,15*span,32*span)]
          ];
          // Extra fused human arms clawing out of the tangled chest/belly/back
          const colonyArms=[
            ...humanHornArches,
            [U(4,-6,11),U(12,-11,9+wriggle*2.2),U(18,-10,7)],
            [U(4,6,11),U(12,11,9-wriggle*2.2),U(18,10,7)]
          ];
          if(titan){
            colonyArms.push(
              [U(-3,-10,16),U(-9,-18,22+wriggle*2),U(-4,-22,27)],
              [U(-3,10,16),U(-9,18,22-wriggle*2),U(-4,22,27)],
              [U(5,-3,6),U(13,-5,4+wriggle*1.6),U(19,-4,3)],
              [U(5,3,6),U(13,5,4-wriggle*1.6),U(19,4,3)]
            );
          }
          const belly=this.at(...U(0,0,7)),chest=this.at(...U(2,0,17));
          const shL=this.at(...U(1,-11,21)),shR=this.at(...U(1,11,21));
          const skullL=this.at(...U(2,-12.5,25.5+wriggle*.9)),skullR=this.at(...U(2,12.5,25.5-wriggle*.9));
          const chestSkull=this.at(...U(6,0,12));
          const extraSkulls=titan?[this.at(...U(-3,-7,24)),this.at(...U(-3,7,24))]:[];
          const headLoc=U(7,0,22);
          mainHead=this.at(...headLoc);bodyAnchor=chest;barZ=titan?64:58;
          const projMain=[...legs,...mainArms].map(pts=>pts.map(pt=>this.at(...pt)));
          const projColony=colonyArms.map(pts=>pts.map(pt=>this.at(...pt)));
          const layers=[['#10070c',12.0,6.6,3.4],[edgeCol,9.0,4.5,1.6],[coreCol,4.5,2.0,0]];
          for(const [col,lw,aw,pad] of layers){
            c.strokeStyle=col;c.fillStyle=col;
            c.beginPath();for(const pts of projMain){c.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);}c.lineWidth=lw*s;c.stroke();
            c.beginPath();for(const pts of projColony){c.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);}c.lineWidth=aw*s;c.stroke();
            // Hulking tangled-corpse torso & broad hunched shoulder humps
            c.beginPath();c.ellipse(belly.x,belly.y,(10.2+pad)*s,(8.8+pad)*s,0,0,TAU);c.fill();
            c.beginPath();c.ellipse(chest.x,chest.y,(14.2+pad)*s,(11.8+pad)*s,0,0,TAU);c.fill();
            for(const sh of [shL,shR]){c.beginPath();c.arc(sh.x,sh.y,(7.6+pad*.8)*s,0,TAU);c.fill();}
            // Multiple fused human heads clustered on shoulders, crown & chest
            const sideR=titan?6.0:5.0;
            for(const sk of [skullL,skullR,chestSkull,...extraSkulls]){c.beginPath();c.arc(sk.x,sk.y,(sideR+pad*.7)*s,0,TAU);c.fill();}
            c.beginPath();c.arc(mainHead.x,mainHead.y,(7.6+pad*.8)*s,0,TAU);c.fill();
          }
          // Internal crimson tangle seams separating the fused human heads/torsos inside the black silhouette
          c.strokeStyle=seamCol;c.lineWidth=1.6*s;
          for(const [sk,r] of [[skullL,titan?5.8:4.8],[skullR,titan?5.8:4.8],[chestSkull,4.6],[mainHead,7.2]]){
            c.beginPath();c.arc(sk.x,sk.y,r*s,-.4,2.6);c.stroke();
          }
          // Glowing crimson eyes across the clustered human zombie heads
          for(const [pt,er] of [[mainHead,1.9],[skullL,1.5],[skullR,1.5],[chestSkull,1.3],...extraSkulls.map(sk=>[sk,1.3])]){
            c.fillStyle=eyeCol;c.beginPath();c.arc(pt.x+1.6*s,pt.y-.6*s,er*s,0,TAU);c.fill();
          }
        }
        if(e.resonanceHits>0&&e.resonanceUntil>time){
          const mark=this.at(e.x,e.y,(barZ+5)*s);
          for(let i=0;i<e.resonanceHits;i++){c.fillStyle='#e6bdf5';c.fillRect(mark.x-4+i*6,mark.y,4,2);}
        }
        // Ailments are rendered once post-fog in zombieElementalPostFog() to avoid 2x duplicate draw cost!
        if(e.crewExposureUntil>time){
          c.strokeStyle='#ffd79b';c.lineWidth=1.6;
          c.beginPath();c.moveTo(mainHead.x-11*s,mainHead.y);c.lineTo(mainHead.x,mainHead.y-11*s);c.lineTo(mainHead.x+11*s,mainHead.y);
          c.lineTo(mainHead.x,mainHead.y+11*s);c.closePath();c.stroke();
        }
        if(e.hp<e.maxHp||boss){
          const q=this.at(e.x,e.y,barZ*s),w=Math.max(26,e.r*2.1);
          c.fillStyle='#20171d';c.fillRect(q.x-w/2,q.y,w,3);
          c.fillStyle=edgeCol;c.fillRect(q.x-w/2,q.y,w*Math.max(0,e.hp/e.maxHp),3);
        }
        c.restore();
        return;
      }
      const head=this.at(...headPoint);
      const projLimbs=limbs.map(pts=>pts.map(pt=>this.at(...pt)));
      const projTorso=torso?torso.map(pt=>this.at(...pt)):null;
      const silhouetteLayers=[
        ['#080c0f',12.2,11.0],
        [elite?.color||style.edge,10.2,9.8],
        [e.slow>0?'#3698d4':style.fill,4.5,6.2]
      ];
      for(const [color,width,radius] of silhouetteLayers){
        c.beginPath();for(const pts of projLimbs){c.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);}c.strokeStyle=color;c.lineWidth=width*s;c.stroke();
        if(projTorso){c.beginPath();c.moveTo(projTorso[0].x,projTorso[0].y);for(let i=1;i<projTorso.length;i++)c.lineTo(projTorso[i].x,projTorso[i].y);c.lineWidth=(width+5)*s;c.stroke();}
        c.fillStyle=color;c.beginPath();c.arc(head.x,head.y,radius*s,0,TAU);c.fill();
      }
      if(e.kind==='bomber'&&e.arming!==undefined){const q=this.at(e.x,e.y,57*s),col=Math.sin(time*25)>0?'#ffbb85':'#ed4354';this.deferText(tc=>{tc.save();tc.fillStyle=col;tc.font='bold 15px Arial';tc.textAlign='center';tc.fillText('!',q.x,q.y);tc.restore();});this.floor(c=>{c.strokeStyle='#f36f6d88';c.lineWidth=1.4;c.beginPath();c.arc(e.x,e.y,90*(1-Math.max(0,e.arming)/.8),0,TAU);c.stroke();});}
      if(e.resonanceHits>0&&e.resonanceUntil>time){
        const mark=this.at(e.x,e.y,62*s);
        for(let i=0;i<e.resonanceHits;i++){c.fillStyle='#e6bdf5';c.fillRect(mark.x-4+i*6,mark.y,4,2);}
      }
      // Ailments rendered once post-fog in zombieElementalPostFog()!
      if(e.crewExposureUntil>time){
        c.strokeStyle='#ffd79b';c.lineWidth=1.6;
        c.beginPath();c.moveTo(head.x-11*s,head.y);c.lineTo(head.x,head.y-11*s);c.lineTo(head.x+11*s,head.y);
        c.lineTo(head.x,head.y+11*s);c.closePath();c.stroke();
      }
      if(e.hp<e.maxHp||boss||elite){
        const q=pose?{x:head.x,y:head.y-14*s}:this.at(e.x,e.y,(e.kind==='beast'||e.kind==='crawler'?37:57)*s),w=Math.max(24,e.r*2);
        c.fillStyle='#20171d';c.fillRect(q.x-w/2,q.y,w,3);
        c.fillStyle=elite?.color||style.edge;c.fillRect(q.x-w/2,q.y,w*Math.max(0,e.hp/e.maxHp),3);
      }
      c.restore();
    }
    zombieAilments(e,head,time,anchor=null,lite=false){
      if(!(e.burn>0||e.slow>0||e.shock>0))return;
      const c=this.ctx,s=Math.max(.85,e.r/11.5),body=anchor||this.at(e.x,e.y,(e.kind==='crawler'?9:23)*s);
      c.save();c.lineCap='round';c.lineJoin='round';
      if(e.slow>0){
        const crystals=lite?[[head.x+5*s,head.y-3*s,7],[body.x-7*s,body.y-3*s,9]]:[[head.x+5*s,head.y-3*s,7],[body.x-7*s,body.y-3*s,9],[body.x+4*s,body.y+8*s,7]];
        for(const [x,y,h] of crystals){
          c.beginPath();c.moveTo(x-4.5*s,y);c.lineTo(x-2*s,y-h*s);c.lineTo(x+2*s,y-(h+2.5)*s);c.lineTo(x+4.5*s,y);c.lineTo(x+1*s,y+4.5*s);c.closePath();
          c.fillStyle='#5be3ff';c.fill();c.strokeStyle='#e8fdff';c.lineWidth=1.1*s;c.stroke();
          if(!lite){
            c.beginPath();c.moveTo(x-1.8*s,y-h*s);c.lineTo(x+1.8*s,y-(h+2)*s);c.lineTo(x+1*s,y-1*s);c.closePath();
            c.fillStyle='#ffffff';c.fill();
          }
        }
      }
      if(e.burn>0){
        const flames=lite?2:4;
        for(let i=0;i<flames;i++){
          const x=body.x+(i-(flames-1)*.5)*6.5*s,y=body.y+(i%2?7:-1)*s;
          const lean=Math.sin(time*13+i*4+(e.phase||0))*4.5*s,h=(20+Math.sin(time*18+i*2)*6)*s;
          c.beginPath();c.moveTo(x-5*s,y+2*s);c.quadraticCurveTo(x-9*s,y-h*.5,x+lean,y-h);
          c.quadraticCurveTo(x-1*s,y-h*.42,x+5*s,y-h*.58);c.quadraticCurveTo(x+10*s,y+3*s,x-5*s,y+2*s);
          c.fillStyle=i%2?'#ff6518':'#ff9926';c.fill();
          c.beginPath();c.moveTo(x-2.6*s,y+2*s);c.quadraticCurveTo(x-3.5*s,y-h*.24,x+lean*.42,y-h*.64);
          c.quadraticCurveTo(x+6*s,y-h*.18,x+2.4*s,y+1*s);c.fillStyle='#fff3a6';c.fill();
          if(!lite){
            c.fillStyle='#ffffff';
            const phase=(time*.95+i*.27)%1;
            c.fillRect(x+lean*phase-1,y-h-(12*phase+2)*s,2.4*s,2.4*s);
          }
        }
      }
      if(e.shock>0){
        const pulse=e.stun>0?1:.75,frame=Math.floor(time*22),arcs=lite?1:3;
        for(let i=0;i<arcs;i++){
          const x=head.x+(body.x-head.x)*(i+1)/(arcs+1),y=head.y+(body.y-head.y)*(i+1)/(arcs+1)+4*s;
          c.beginPath();c.moveTo(x-15*s,y+3*s);
          for(let j=1;j<=5;j++)c.lineTo(x+(-15+j*6)*s,y+(j%2?1:-1)*(4+hash(frame+j,i)*6.5)*s);
          if(!lite){c.globalAlpha=.42*pulse;c.strokeStyle='#7a4dff';c.lineWidth=7.5*s;c.stroke();}
          c.globalAlpha=.96*pulse;c.strokeStyle=e.stun>0?'#c585ff':'#99d8ff';c.lineWidth=3.2*s;c.stroke();
          c.globalAlpha=1;c.strokeStyle='#ffffff';c.lineWidth=1.5*s;c.stroke();
        }
      }
      c.restore();
    }
    zombieElementalPostFog(actors,time){
      let afflicted=0;
      for(let i=0;i<actors.length;i++){const e=actors[i];if(!e.dead&&(e.burn>0||e.slow>0||e.shock>0))afflicted++;}
      const lite=afflicted>24;
      for(let i=0;i<actors.length;i++){
        const e=actors[i];
        if(e.dead||!(e.burn>0||e.slow>0||e.shock>0))continue;
        const s=Math.max(.85,e.r/11.5);
        const body=this.at(e.x,e.y,(e.kind==='crawler'?9:24)*s);
        const head=this.at(e.x,e.y,(e.kind==='crawler'?15:39)*s);
        if(e.burn>0)this.projectileHalo(body,22*s,'#ff7c24',.46);
        if(e.shock>0)this.projectileHalo(body,24*s,'#a96bff',.50);
        if(e.slow>0)this.projectileHalo(body,18*s,'#6de8ff',.34);
        this.zombieAilments(e,head,time,body,lite);
      }
    }
    rescueNpc(npc){
      const c=this.ctx,q=this.at(npc.x,npc.y,0),a=npc.turret||0;
      const character=IronCrew.character(npc.characterId),look=IronCrew.appearance(npc.characterId);
      this.floor(c=>{
        const light=c.createRadialGradient(npc.x,npc.y,12,npc.x,npc.y,150);
        light.addColorStop(0,'#94d7ed20');light.addColorStop(1,'#94d7ed00');
        c.fillStyle=light;c.beginPath();c.arc(npc.x,npc.y,150,0,TAU);c.fill();
      });
      const rig=rescueRig(npc);
      this.shadow(npc.x,npc.y,13,9,.36);
      this.gunner(rig.pivot,a,rig.scale,0,null,npc.reload>0?.5:0,npc.weapon,look,false,rig.stride,rig.baseZ);
      if(npc.muzzle>0)this.crewMuzzleFlash(rescueMuzzle(npc),a,npc.weapon);
      const label=character.name+(npc.engaged?' · 교전 중':npc.moving?' · 접근 중':''),color=character.color;
      this.deferText(tc=>{
        tc.save();
        tc.fillStyle=color;tc.font='bold 13px Arial';tc.textAlign='center';
        tc.fillText(label,q.x,q.y-85);
        tc.font='12px Arial';tc.fillStyle='#c2dbe7';tc.fillText('접근해서 좌석 선택',q.x,q.y-69);
        tc.restore();
      });
    }
    crewMuzzleFlash(muzzle,angle,weapon){
      const [x,y,z]=muzzle;
      const flash=weapon?.action==='rocket'?22:18;
      if(!weapon||['gun','rocket'].includes(weapon.action)){
        this.line([muzzle,[x+Math.cos(angle)*flash,y+Math.sin(angle)*flash,z]],weapon?.color||'#ffe29e',6.2);
        this.line([muzzle,[x+Math.cos(angle)*flash*.85,y+Math.sin(angle)*flash*.85,z]],'#ffffff',2.8);
      }
    }
    companion(npc,pos){
      const look=IronCrew.appearance(npc.characterId),a=npc.turret||0;
      const mount=hatchRig(pos,a,REAR_SCALE);
      const pose=this.gunner(mount.pivot,a,REAR_SCALE,0,null,npc.reload>0?.5:0,npc.weapon,look,true,null,mount.baseZ);
      if(npc.muzzle>0)this.crewMuzzleFlash(pose.weapon.muzzle,a,npc.weapon);
    }
    drawDirectionIndicators(){
      const c=this.ctx,placed=[];
      const signals=[
        ...(this.questTargets||[]).map(({site})=>({entity:site,label:site.name,color:'#a4ddff',accent:'#173040',quest:true})),
        ...this.enemies.filter(e=>e.kind==='boss'&&!e.dead).map(entity=>({
          entity,label:entity.finale?IronFinalBoss.NAME:'변이체',color:'#ff9a86',accent:'#3d2125',margin:46
        })),
        ...(this.rescues||[]).filter(npc=>!npc.dead).map(entity=>({
          entity,label:'구조 · '+IronCrew.character(entity.characterId).name,color:'#b8f9f4',accent:'#14242e',margin:0
        }))
      ];
      for(const {entity,label,color,accent,margin,quest} of signals){
        const mark=quest?questIndicator(entity,this.vehicleState,this.camera,this.width,this.height):
          rescueIndicator(entity,this.camera,this.width,this.height,margin);
        if(!mark)continue;
        let {x,y}=mark;
        for(const shift of [0,-49,49,-90,90]){
          const r=mark.radius+shift,tryX=this.width/2+Math.cos(mark.angle)*r,tryY=this.height/2+Math.sin(mark.angle)*r;
          if(r<42||tryX<54||tryX>this.width-54||tryY<74||tryY>this.height-66)continue;
          if(placed.some(p=>Math.abs(tryX-p.x)<84&&Math.abs(tryY-p.y)<36))continue;
          x=tryX;y=tryY;break;
        }
        placed.push({x,y});
        c.save();
        c.translate(x,y);c.rotate(mark.angle);
        c.fillStyle=accent;c.strokeStyle=color;c.lineWidth=1.6;
        c.beginPath();c.arc(0,0,16,0,TAU);c.fill();c.stroke();
        c.beginPath();c.moveTo(10,0);c.lineTo(-6,-7);c.lineTo(-3,0);c.lineTo(-6,7);c.closePath();
        c.fillStyle=color;c.fill();c.restore();
        c.save();
        const labelX=x-Math.cos(mark.angle)*(this.width<560?30:10);
        c.font='bold 13px Arial, "Malgun Gothic", sans-serif';
        const width=Math.max(78,c.measureText(label).width+15);
        c.fillStyle=accent;c.fillRect(labelX-width/2,y+20,width,22);
        c.fillStyle=color;c.textAlign='center';c.fillText(label,labelX,y+35);
        c.restore();
      }
    }
    drawQuestTargets(){
      const c=this.ctx;
      for(const {site,kind,zone} of this.questTargets||[]){
        const {x,y}=site;
        if(!visible(x,y,this.camera,this.width,this.height,zone))continue;
        const arrow=questIndicator(site,this.vehicleState,this.camera,this.width,this.height);
        if(arrow&&zone<=90)continue;
        this.floor(c=>{
          c.strokeStyle='#8fd8f0a8';c.lineWidth=1.7;c.setLineDash(zone>90?[11,8]:[]);
          c.beginPath();c.arc(x,y,zone,0,TAU);c.stroke();
        });
        if(arrow)continue;
        const label=site.name+' · '+{survey:'조사',recover:'회수',rescue:'구조',activity:'임무 구역'}[kind];
        const q=this.at(x,y,kind==='recover'?33:10);
        c.save();c.translate(q.x,q.y);c.fillStyle='#b7e6f9';
        c.beginPath();c.moveTo(0,-8);c.lineTo(8,0);c.lineTo(0,8);c.lineTo(-8,0);c.closePath();c.fill();
        c.font='600 12px Arial, "Malgun Gothic", sans-serif';c.textAlign='center';
        const width=c.measureText(label).width+14;
        c.fillStyle='#142932';c.fillRect(-width/2,-31,width,19);
        c.fillStyle='#d3efff';c.fillText(label,0,-17);
        c.restore();
      }
    }
    crewGroundRing(x,y,r,color,progress=1,dashed=false){
      this.floor(c=>{
        c.strokeStyle=color;c.lineWidth=2.8;
        if(dashed)c.setLineDash([8,6]);
        c.globalAlpha=.20;c.fillStyle=color;
        c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
        c.globalAlpha=.94;c.stroke();
        c.setLineDash([]);
        c.strokeStyle='#ffffff';c.lineWidth=1.1;c.globalAlpha=.55;
        c.beginPath();c.arc(x,y,Math.max(4,r-2),0,TAU);c.stroke();
        if(progress<1){c.strokeStyle='#ffffff';c.lineWidth=2.6;c.globalAlpha=.92;c.beginPath();c.arc(x,y,r+5,-Math.PI/2,TAU*progress-Math.PI/2);c.stroke();}
      });
    }
    crewItem(item){
      const {kind,weapon:w,x,y,z=0}=item,c=this.ctx,color=w.color;
      if(kind==='frost'){
        this.crewGroundRing(x,y,w.radius,color,1,true);
        this.floor(c=>{
          c.fillStyle='#c6eff5';
          for(let i=0;i<13;i++){
            const a=i*2.399+item.age*.45,r=w.radius*(.28+(i%4)*.15);
            c.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r,2.6,2.6);
          }
        });
        return;
      }
      if(kind==='cone'){
        this.floor(c=>{
          const intensity=item.life/item.duration;
          c.fillStyle='#eb7e43';c.globalAlpha=intensity*.22;
          c.beginPath();c.moveTo(x,y);c.arc(x,y,w.range,item.angle-w.halfAngle,item.angle+w.halfAngle);c.closePath();c.fill();
        });
        for(let i=-2;i<=2;i++){
          const a=item.angle+i*w.halfAngle*.43,reach=w.range*(.82+.04*(2-Math.abs(i)));
          this.drawTracer({from:[x,y,z],to:[x+Math.cos(a)*reach,y+Math.sin(a)*reach,8],color,crew:true,width:6.8-Math.abs(i)},item.life/item.duration*.88);
        }
        return;
      }
      if(kind==='strike'){
        const t=Math.min(1,item.age/w.flight);
        this.crewGroundRing(item.tx,item.ty,w.radius,color,t,true);
        if(t<.54)return;
        this.drawTracer({from:[x-24,y-18,z+75],to:[x,y,z],color,crew:true,width:6.8});
      }
      if(kind==='droneBomb'){
        const progress=Math.min(1,item.age/item.time);
        this.crewGroundRing(item.tx,item.ty,w.radius,color,progress,true);
        const rise=Math.max(0,1-progress)*14+18;
        this.drawTracer({from:[x,y,z+rise],to:[x,y,z],color:'#ffe194',crew:true,width:4.0});
      }
      if(kind==='rocket'){
        const trail=w.id==='bazooka'?62:46;
        this.drawTracer({from:[x-Math.cos(item.angle)*trail,y-Math.sin(item.angle)*trail,z],to:[x,y,z],color,crew:true,width:w.id==='bazooka'?6.8:5.0});
      }
      if(kind==='lob'){
        this.shadow(x,y,5.3,4,.5);
        this.line([[x,y,z+14],[x,y,z]],color,1.4);
      }
      if(kind==='mine'&&item.age>=w.arm)this.crewGroundRing(x,y,w.trigger,color,1,true);
      if(kind==='drone'||kind==='turret'){
        const drone=kind==='drone',a=item.angle||0,T=(ox,oy,oz)=>[x+ox*Math.cos(a)-oy*Math.sin(a),y+ox*Math.sin(a)+oy*Math.cos(a),oz];
        this.shadow(x,y,drone?17:12,7,.55);
        if(drone){
          this.line([T(0,-14,z),T(0,14,z)],'#96b8b3',2.5);
          for(const side of [-1,1]){
            const p=this.at(...T(0,side*13,z+2));
            c.fillStyle='#517a77';c.strokeStyle=color;c.lineWidth=1;
            c.beginPath();c.ellipse(p.x,p.y,6,2.6,0,0,TAU);c.fill();c.stroke();
          }
          if(item.roaming){
            this.line([T(-25,0,z),T(-7,0,z)],'#7ddfc594',1.9);
            this.line([T(-19,-6,z),T(-7,-3,z)],'#75bfa56b',1.1);
            this.line([T(-19,6,z),T(-7,3,z)],'#75bfa56b',1.1);
          }
        }else{
          for(const [dx,dy] of [[-10,-9],[-10,9],[8,0]])this.line([T(0,0,z),T(dx,dy,1)],'#768d76',2.8);
        }
        this.polygon([T(-8,-4,z),T(5,-4,z),T(8,0,z),T(5,4,z),T(-8,4,z)],'#394d58',color,1.2);
        this.line([T(1,0,z),T(15,0,z)],'#a6b7b5',2);
        if(item.signature){
          const q=this.at(...T(0,0,z));c.save();c.strokeStyle=color;c.globalAlpha=.65;c.lineWidth=1.6;
          c.beginPath();c.arc(q.x,q.y,12+item.signature/4,item.age*2,item.age*2+4.4);c.stroke();c.restore();
        }
        if(item.flash>0)this.crewMuzzleFlash(T(15,0,z),a);
        return;
      }
      const p=this.at(x,y,z);
      c.fillStyle=kind==='mine'?'#4c343b':color;c.strokeStyle=kind==='mine'?color:'#f9ead4';c.lineWidth=1;
      c.beginPath();c.ellipse(p.x,p.y,kind==='mine'?9:4.6,kind==='mine'?3.5:2.9,0,0,TAU);c.fill();c.stroke();
      if(kind==='mine'&&item.age>=w.arm){c.fillStyle='#ffd5c5';c.fillRect(p.x-1,p.y-2,2,2);}
    }
    bloodFloor(){
      const stains=this.effects?.blood;
      if(!stains?.length)return;
      this.floor(c=>{
        let drawn=0;
        for(let idx=stains.length-1;idx>=0&&drawn<44;idx--){
          const b=stains[idx];
          if(!visible(b.x,b.y,this.camera,this.width,this.height,85))continue;
          drawn++;
          c.globalAlpha=Math.min(.82,b.life/12*.78);
          c.fillStyle=b.seed>.5?'#58111e':'#701626';
          c.beginPath();c.ellipse(b.x,b.y,b.r,b.r*.62,b.angle,0,TAU);c.fill();
        }
        c.globalAlpha=1;
      });
    }
    debris(item,casing=false){
      const c=this.ctx,q=this.at(item.x,item.y,item.z);c.save();c.translate(q.x,q.y);c.rotate(item.angle);c.globalAlpha=Math.min(1,item.life/(casing?1:2));
      if(casing){if(item.shotgun){c.fillStyle='#d4343e';c.fillRect(-3.5,-1.5,5.2,3);c.fillStyle='#e0be68';c.fillRect(-3.5,-1.5,1.8,3);c.strokeStyle='#241418';c.lineWidth=.6;c.strokeRect(-3.5,-1.5,5.2,3);}else{c.fillStyle=item.grenade?'#9b9c82':'#c8ad70';c.strokeStyle='#5d5946';c.lineWidth=.6;c.fillRect(-3,-1.2,item.grenade?8:5,item.grenade?3.5:2);c.strokeRect(-3,-1.2,item.grenade?8:5,item.grenade?3.5:2);}}
      else{c.fillStyle='#0b0b0e';c.strokeStyle=item.edge;c.lineWidth=1.1;c.beginPath();if(item.type==='head')c.ellipse(0,0,item.size,item.size*.86,0,0,TAU);else{c.moveTo(-item.size,-2);c.lineTo(item.size,-3);c.lineTo(item.size+2,3);c.lineTo(-item.size,4);c.closePath();}c.fill();c.stroke();c.strokeStyle='#a52b3f';c.beginPath();c.moveTo(-item.size,0);c.lineTo(-item.size-3,2);c.stroke();}c.restore();
    }
    _orbPuffs(bx,by,lt,scale,seed){
      if(lt<0||lt>.82)return null;
      const p=this.at(bx,by,12);
      const x=Math.round(p.x),y=Math.round(p.y);
      const s=scale;
      const hash=n=>{const v=Math.sin(seed*91.7+n*17.3)*43758.5453;return v-Math.floor(v);};
      const bloom=Math.min(1,lt/.18);
      const grow=.58+Math.sin(bloom*Math.PI*.5)*.54+Math.min(.16,lt*.24);
      const fade=lt<.44?1:Math.max(0,1-(lt-.44)/.38);
      if(fade<=.02)return null;
      const shrink=lt>.50?(.62+fade*.45):1;
      const lift=lt*11*s;
      // Round, chunky 360-degree spherical Metal Slug fireball lobes (NO skinny vertical tower!)
      const spec=[
        [0, 0, 19.5, 0],
        [-14, -7, 13.5, .04],
        [14, -6, 13.5, .05],
        [-15, 7, 13.0, .06],
        [15, 8, 13.0, .07],
        [0, -14, 14.0, .08],
        [0, 12, 13.0, .09],
        [-7, -12, 11.5, .10],
        [8, -11, 11.5, .11]
      ];
      const lobes=[];
      for(let i=0;i<spec.length;i++){
        const [ox,oy,br,bias]=spec[i];
        const jx=(hash(i*3+1)-.5)*5*s;
        const jy=(hash(i*3+2)-.5)*4*s;
        const spread=.65+bloom*.42;
        const px=x+(ox*spread+jx)*s;
        const py=y+(oy*spread+jy)*s-lift;
        const pr=Math.max(3,br*s*grow*shrink);
        lobes.push({px,py,pr,age:lt+bias*.25});
      }
      return {x,y,lt,s,fade,lobes,hash};
    }
    _blastSprite(palKey,pal,frameIdx){
      this._blastSprites??=new Map();
      const key=palKey+'|'+frameIdx;
      let cv=this._blastSprites.get(key);
      if(cv)return cv;
      const sz=96,cx=48,cy=52,lt=(frameIdx+.5)/9*.82;
      cv=document.createElement('canvas');cv.width=sz;cv.height=sz;
      const c=cv.getContext('2d');
      const bloom=Math.min(1,lt/.18),grow=.58+Math.sin(bloom*Math.PI*.5)*.54+Math.min(.16,lt*.24);
      const fade=lt<.44?1:Math.max(0,1-(lt-.44)/.38),shrink=lt>.50?(.62+fade*.45):1;
      const spec=[[0,0,19.5,0],[-14,-7,13.5,.04],[14,-6,13.5,.05],[-15,7,13.0,.06],[15,8,13.0,.07],[0,-14,14.0,.08],[0,12,13.0,.09],[-7,-12,11.5,.10],[8,-11,11.5,.11]];
      const spread=.65+bloom*.42;
      const lobes=spec.map(([ox,oy,br,bias])=>({px:cx+ox*spread,py:cy+oy*spread,pr:Math.max(3,br*grow*shrink),age:lt+bias*.25}));
      c.fillStyle=pal.outline;c.globalAlpha=Math.min(1,fade*1.4);
      c.beginPath();
      if(lt<.10){const fr=22+lt*110;c.moveTo(cx+fr+3,cy);c.arc(cx,cy,fr+3,0,TAU);}
      for(const lb of lobes){c.moveTo(lb.px+lb.pr+2.8,lb.py);c.arc(lb.px,lb.py,lb.pr+2.8,0,TAU);}
      c.fill();
      c.globalAlpha=Math.min(1,fade*1.25);
      for(const lb of lobes){c.fillStyle=lb.age<.18?pal.hot:lb.age<.34?pal.mid:lb.age<.50?pal.outer:lb.age<.65?pal.smoke:pal.smokeDark;c.beginPath();c.arc(lb.px,lb.py,lb.pr,0,TAU);c.fill();}
      c.globalAlpha=Math.min(1,fade*1.3);
      if(lt<.50){
        for(const lb of lobes){if(lb.age>.46)continue;c.fillStyle=lb.age<.16?pal.core:lb.age<.30?pal.hot:pal.mid;c.beginPath();c.arc(lb.px-lb.pr*.14,lb.py-lb.pr*.16,lb.pr*.68,0,TAU);c.fill();}
        c.fillStyle=pal.core;c.beginPath();
        for(const lb of lobes){if(lb.age>.24)continue;const lx=lb.px-lb.pr*.18,ly=lb.py-lb.pr*.20,lr=lb.pr*.38;c.moveTo(lx+lr,ly);c.arc(lx,ly,lr,0,TAU);}
        c.fill();
      }else{
        c.fillStyle=pal.smokeHi;c.beginPath();
        for(const lb of lobes){const lx=lb.px-lb.pr*.22,ly=lb.py-lb.pr*.22,lr=lb.pr*.45;c.moveTo(lx+lr,ly);c.arc(lx,ly,lr,0,TAU);}
        c.fill();
      }
      if(lt<.08){c.fillStyle=pal.core;c.beginPath();c.arc(cx,cy,18+lt*95,0,TAU);c.fill();}
      this._blastSprites.set(key,cv);
      return cv;
    }
    grenadeBlast(blast){
      const c=this.ctx,t=blast.time,r=Math.max(28,blast.r);
      if(!visible(blast.x,blast.y,this.camera,this.width,this.height,r+70))return;
      const col=String(blast.color||'#ff9838').toLowerCase();
      const isIce=/^#(7|8|9|a)[a-f0-9][c-f]/.test(col)||col.includes('e7fa')||col.includes('def1');
      const isShock=/^#(b|c|d)[0-9a-f][9a-f]/.test(col)&&!col.includes('d5c1');
      const palKey=isIce?'ice':isShock?'shock':'fire';
      const pal=isIce
        ? {outline:'#102030',core:'#ffffff',hot:'#d8fbff',mid:'#66dcff',outer:'#2578ba',smoke:'#4a6070',smokeHi:'#7898ad',smokeDark:'#283642',ring:'#aaf2ff'}
        : isShock
        ? {outline:'#181028',core:'#ffffff',hot:'#f4deff',mid:'#c284ff',outer:'#6e36c4',smoke:'#4b405c',smokeHi:'#786a8f',smokeDark:'#282036',ring:'#dcc0ff'}
        : {outline:'#1c0d10',core:'#fffce0',hot:'#ffe252',mid:'#ff8e24',outer:'#d9331e',smoke:'#4d4240',smokeHi:'#7a6a64',smokeDark:'#2b2424',ring:'#ffd078'};

      if(t<.34){
        const k=t/.34;
        this.floor(fc=>{
          fc.save();
          fc.globalAlpha=(1-k)*.75;
          fc.strokeStyle=pal.ring;fc.lineWidth=3*(1-k*.4);
          fc.beginPath();fc.arc(blast.x,blast.y,r*(.42+k*.58),0,TAU);fc.stroke();
          if(t<.13){fc.globalAlpha=(1-t/.13)*.26;fc.fillStyle=pal.hot;fc.beginPath();fc.arc(blast.x,blast.y,r,0,TAU);fc.fill();}
          fc.restore();
        });
      }

      // Cache orb layout once per blast instance (eliminates per-frame orb generation & sorting)
      let orbs=blast._orbs;
      if(!orbs){
        orbs=[{x:blast.x,y:blast.y,delay:0,scale:1.18,seed:blast.seed+.11}];
        const h=(n)=>{const v=Math.sin((blast.seed||.37)*127.1+n*31.7)*43758.5453;return v-Math.floor(v);};
        if(r>38){
          const maxRingR=Math.max(24,r-18),ringCount=r<76?1:r<125?2:3;
          let idx=0;
          for(let ri=1;ri<=ringCount;ri++){
            const ringR=ringCount===1?Math.min(maxRingR,Math.max(24,r*.50)):(maxRingR*(ri/ringCount));
            const count=Math.min(ri===3?8:7,Math.max(4,Math.round((TAU*ringR)/42)));
            const a0=h(ri*7)*TAU;
            for(let i=0;i<count&&orbs.length<14;i++){
              idx++;
              const ang=a0+i*(TAU/count)+(h(idx*3+10)-.5)*.26,dist=ringR*(.88+h(idx*3+11)*.20);
              orbs.push({x:blast.x+Math.cos(ang)*dist,y:blast.y+Math.sin(ang)*dist,delay:ri*.028+(i%3)*.014+h(idx*3+12)*.016,scale:.98+h(idx*3+13)*.24,seed:blast.seed+idx*.17+.29});
            }
          }
        }
        orbs.sort((a,b)=>(a.x+a.y)-(b.x+b.y));
        blast._orbs=orbs;
      }

      c.save();
      for(let oi=0;oi<orbs.length;oi++){
        const o=orbs[oi],lt=t-o.delay;
        if(lt<0||lt>.82)continue;
        const frameIdx=Math.min(8,Math.floor(lt/.82*9));
        const sp=this._blastSprite(palKey,pal,frameIdx);
        const p=this.at(o.x,o.y,12),s=o.scale,sz=96*s;
        c.globalAlpha=1;
        c.drawImage(sp,Math.round(p.x-48*s),Math.round(p.y-52*s-lt*11*s),Math.round(sz),Math.round(sz));
        if(lt<.38){
          const sk=lt/.38;
          c.globalAlpha=1-sk;
          for(let i=0;i<2;i++){
            const v=Math.sin(o.seed*91.7+(i*7+20)*17.3)*43758.5453,ang=(v-Math.floor(v))*TAU;
            const v2=Math.sin(o.seed*91.7+(i*7+21)*17.3)*43758.5453,spd=(22+(v2-Math.floor(v2))*34)*s;
            const sx=p.x+Math.cos(ang)*spd*sk,sy=p.y+Math.sin(ang)*spd*sk*.75-Math.sin(sk*Math.PI)*12*s;
            c.fillStyle=i%2?pal.core:pal.hot;
            c.fillRect(Math.round(sx)-2,Math.round(sy)-2,4,4);
          }
        }
      }
      c.restore();
    }
    supplyCrate(box){
      const {x,y}=box,c=this.ctx,edge=box.boss?'#e6c6ff':'#a0bacb';
      const top=box.hit>0?(box.boss?'#d4b5ef':'#a7b9c5'):box.boss?'#79618f':'#4e6576';
      this.prism([[x-19,y-16],[x+19,y-16],[x+19,y+16],[x-19,y+16]],0,27,top,box.boss?'#4b385e':'#2b3b4a',edge);
      if(box.boss){
        this.line([[x-10,y,28],[x,y-8,28],[x+10,y,28],[x,y+8,28],[x-10,y,28]],'#f0cb86',2.5);
        this.line([[x,y+16,26],[x,y+16,9]],'#f0cb86',4);
      }else{
        this.line([[x-6,y-16,28],[x-6,y+16,28],[x-6,y+16,3]],'#c0b58c',3);
        this.line([[x+7,y-16,28],[x+7,y+16,28],[x+7,y+16,3]],'#c0b58c',3);
      }
      const q=this.at(x,y,42),isBoss=!!box.boss,ratio=Math.max(0,box.hp/box.maxHp);
      this.deferText(tc=>{
        tc.save();tc.textAlign='center';tc.font='bold 11px Arial';
        if(isBoss){tc.fillStyle='#18121f';tc.fillRect(q.x-33,q.y-12,66,16);}
        tc.fillStyle=edge;tc.fillText(isBoss?'이벤트 상자':'보급',q.x,q.y);
        tc.fillStyle='#101923';tc.fillRect(q.x-19,q.y+5,38,3);tc.fillStyle=edge;tc.fillRect(q.x-19,q.y+5,38*ratio,3);
        tc.restore();
      });
    }
    supplyPickup(item){
      const c=this.ctx,t=this.vehicleState.time,bob=Math.sin(t*4.2+item.phase)*3.5;
      const gnd=this.at(item.x,item.y,1),q=this.at(item.x,item.y,20+bob);
      const glow={heal:'#64f096',magnet:'#ff6b72',radar:'#5ad6ff'}[item.kind]||'#ffe28a';
      c.save();
      // Subtle pulsing ground beacon ellipse so pickups pop cleanly off the night forest floor
      const pulse=.65+.35*Math.sin(t*5+item.phase);
      c.fillStyle='rgba(8,12,18,0.55)';
      c.beginPath();c.ellipse(gnd.x,gnd.y,15,8,0,0,TAU);c.fill();
      c.strokeStyle=glow;c.globalAlpha=.55*pulse;c.lineWidth=2;
      c.beginPath();c.ellipse(gnd.x,gnd.y,16+pulse*2.5,8.5+pulse*1.4,0,0,TAU);c.stroke();

      c.globalAlpha=1;
      c.translate(Math.round(q.x),Math.round(q.y));
      if(item.kind==='heal'){
        // Chunky First-Aid Medkit Case (white case + emerald trim + bold crimson cross, unmistakable without text!)
        c.fillStyle='#0c1018';
        c.fillRect(-15,-12,30,24);
        c.fillRect(-7,-17,14,6);
        // Handle
        c.fillStyle='#90aab8';
        c.fillRect(-5,-15,10,3);
        c.fillStyle='#0c1018';
        c.fillRect(-3,-13,6,2);
        // Case body
        c.fillStyle='#f4f8fa';
        c.fillRect(-13,-10,26,20);
        // Bottom tactical emerald stripe & top rim highlight
        c.fillStyle='#3fd478';
        c.fillRect(-13,6,26,4);
        c.fillStyle='#ffffff';
        c.fillRect(-13,-10,26,3);
        // Bold crimson medical cross (+)
        c.fillStyle='#e8283c';
        c.fillRect(-3,-8,6,14);
        c.fillRect(-8,-4,16,6);
        c.fillStyle='#ff7886';
        c.fillRect(-2,-7,2,11);
      }else if(item.kind==='magnet'){
        // Bold Classic Red U-Shaped Horseshoe Magnet with gleaming silver tips & crackling sparks
        c.fillStyle='#0c1018';
        c.beginPath();
        c.arc(0,2,14,0,Math.PI,false);
        c.lineTo(-14,-13);c.lineTo(-4,-13);c.lineTo(-4,1);
        c.arc(0,1,4,Math.PI,0,true);
        c.lineTo(4,-13);c.lineTo(14,-13);
        c.closePath();c.fill();
        // Red U body
        c.fillStyle='#eb2c3b';
        c.beginPath();
        c.arc(0,2,12,0,Math.PI,false);
        c.lineTo(-12,-6);c.lineTo(-6,-6);c.lineTo(-6,1);
        c.arc(0,1,6,Math.PI,0,true);
        c.lineTo(6,-6);c.lineTo(12,-6);
        c.closePath();c.fill();
        // Bright red inner sheen
        c.fillStyle='#ff7a84';
        c.fillRect(-10,-5,3,8);
        c.fillRect(7,-5,3,8);
        // Gleaming silver magnet poles at top
        c.fillStyle='#e8f4ff';
        c.fillRect(-12,-11,6,6);
        c.fillRect(6,-11,6,6);
        c.fillStyle='#8aa2b8';
        c.fillRect(-12,-7,6,2);
        c.fillRect(6,-7,6,2);
        // Animated electric spark between poles
        const sp=Math.sin(t*14+item.phase)>0?1:-1;
        c.strokeStyle='#ffe866';c.lineWidth=2;
        c.beginPath();c.moveTo(-5,-10);c.lineTo(0,-13+sp*2);c.lineTo(5,-10);c.stroke();
      }else{
        // Bold Tactical Radar Dish / Air-Strike Beacon with pulsing cyan scan arcs!
        // Dark silhouette base & dish
        c.fillStyle='#0c1018';
        c.fillRect(-11,6,22,7);
        c.fillRect(-4,-2,8,10);
        c.beginPath();c.arc(-3,-4,13,Math.PI*.72,Math.PI*1.92);c.lineTo(-3,-4);c.closePath();c.fill();
        // Metallic stand
        c.fillStyle='#6d8699';
        c.fillRect(-9,8,18,3);
        c.fillStyle='#96b2c6';
        c.fillRect(-2,0,4,9);
        // Angled cyan-white parabolic dish
        c.fillStyle='#3cc4ff';
        c.beginPath();c.arc(-3,-4,11,Math.PI*.75,Math.PI*1.88);c.lineTo(-3,-4);c.closePath();c.fill();
        c.fillStyle='#d8f7ff';
        c.beginPath();c.arc(-3,-4,7.5,Math.PI*.82,Math.PI*1.78);c.lineTo(-3,-4);c.closePath();c.fill();
        // Emitter rod + glowing amber beacon tip
        c.strokeStyle='#0c1018';c.lineWidth=4;
        c.beginPath();c.moveTo(-3,-4);c.lineTo(7,-13);c.stroke();
        c.strokeStyle='#ffe184';c.lineWidth=2;
        c.beginPath();c.moveTo(-3,-4);c.lineTo(7,-13);c.stroke();
        c.fillStyle='#ff5238';
        c.fillRect(5,-15,5,5);
        c.fillStyle='#fff49c';
        c.fillRect(6,-14,2,2);
        // Animated radar signal wave arcs radiating top-right
        const wave=(t*2.6+item.phase)%1;
        c.strokeStyle='#88eeff';c.lineWidth=2;
        c.globalAlpha=.9*(1-wave*.6);
        c.beginPath();c.arc(8,-13,6+wave*8,-Math.PI*.62,Math.PI*.12);c.stroke();
        c.globalAlpha=.65*(1-((wave+.5)%1)*.6);
        c.beginPath();c.arc(8,-13,6+((wave+.5)%1)*8,-Math.PI*.62,Math.PI*.12);c.stroke();
      }
      c.restore();
    }
    airSupport(){
      const c=this.ctx,w=this.width,h=this.height;
      for(const strike of this.airstrikes||[]){
        const t=strike.time;c.save();
        if(t<1.4)for(let i=0;i<2;i++){const x=-130+(w+320)*(t/1.4)-i*160,y=h*.2+i*h*.22+t*45;c.save();c.translate(x,y);c.rotate(.18);c.fillStyle='#263544';c.strokeStyle='#a8c1cd';c.lineWidth=1.2;c.beginPath();[[30,0],[3,-5],[-10,-26],[-20,-26],[-12,-4],[-31,-4],[-40,-12],[-47,-12],[-42,0],[-47,12],[-40,12],[-31,4],[-12,4],[-20,26],[-10,26],[3,5]].forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.stroke();c.restore();}
        for(const impact of strike.impacts||[]){
          const remaining=impact.at-t;
          if(remaining<0||remaining>.33)continue;
          const q=this.at(impact.x,impact.y,remaining*470);
          c.strokeStyle='#f7d8a9bf';c.lineWidth=2;c.beginPath();
          c.moveTo(q.x-10,q.y-48);c.lineTo(q.x,q.y);c.stroke();
          c.fillStyle='#fff2bd';c.beginPath();c.arc(q.x,q.y,3.5,0,TAU);c.fill();
        }
        if(!this.reducedMotion&&t>.8&&t<1.15){c.fillStyle=`rgba(255,190,120,${Math.max(0,.14*(1-(t-.8)/.35))})`;c.fillRect(0,0,w,h);}
        const dmgTxt='AIR SUPPORT · '+Math.round(strike.damage)+' DMG';
        this.deferText(tc=>{tc.save();tc.fillStyle='#e5c597';tc.font='bold 13px Arial';tc.textAlign='center';tc.fillText(dmgTxt,w/2,80);tc.restore();});
        c.restore();
      }
    }
    grenadePreview(g){
      if(!this.grenadeAim)return;const s=globalThis.IronLauncher?.stats(this.armory);if(!s?.ready)return;
      const origin=grenadeMuzzle(g,g.turret,this.armory),dx=Math.cos(g.turret)*s.range,dy=Math.sin(g.turret)*s.range;
      const hitE=IronLauncher.firstHit(origin.x,origin.y,origin.x+dx,origin.y+dy,5,this._visibleActors||this.enemies);
      const hitS=this.supplies?.length?IronLauncher.firstHit(origin.x,origin.y,origin.x+dx,origin.y+dy,5,this.supplies):null;
      const hit=hitE&&hitS?(hitE.t<=hitS.t?hitE:hitS):(hitE||hitS),end=hit||{x:origin.x+dx,y:origin.y+dy};
      const a=this.at(origin.x,origin.y,origin.z),b=this.at(end.x,end.y,origin.z),c=this.ctx;
      c.save();c.strokeStyle=g.grenadeCd>0?'#acb8c536':'#edc38d70';c.lineWidth=1;c.setLineDash([5,9]);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.setLineDash([]);
      if(hit){c.strokeStyle='#f3cb91';c.beginPath();c.moveTo(b.x-5,b.y-5);c.lineTo(b.x+5,b.y+5);c.moveTo(b.x+5,b.y-5);c.lineTo(b.x-5,b.y+5);c.stroke();}c.restore();
    }
    shotLights(){
      const lights=[],cells=new Set();
      const add=(x,y,z,radius,strength)=>{
        if(lights.length>=22)return;
        const p=this.at(x,y,z);
        if(p.x<-radius||p.x>this.width+radius||p.y<-radius||p.y>this.height+radius)return;
        const cell=Math.floor(p.x/53)+','+Math.floor(p.y/53);
        if(cells.has(cell))return;
        cells.add(cell);
        lights.push({...p,radius,strength});
      };
      for(const blast of this.effects?.blasts||[]){
        if(blast.time<.76)add(blast.x,blast.y,26,Math.max(125,blast.r*1.58),Math.min(1,1.2-blast.time));
      }
      for(const item of this.supplyDrops||[]){
        if(!item.dead)add(item.x,item.y,22,58,1);
      }
      for(const box of this.supplies||[]){
        if(!box.dead)add(box.x,box.y,28,box.boss?74:54,.92);
      }
      for(const field of this.fields||[]){
        add(field.x,field.y,18,Math.max(105,(field.r||50)*1.55),Math.min(1,field.life/.28));
      }
      for(const bolt of this.bolts||[]){
        if(bolt.vertical)add(bolt.x,bolt.y,26,145,Math.min(1,bolt.life/.28));
        else add(bolt.tx??bolt.x,bolt.ty??bolt.y,28,96,Math.min(.92,bolt.life/.2));
      }
      for(const b of this.bullets||[]){
        if(!b.dead)add(b.x,b.y,b.z??32,(b.child?58:102)*(1+(b.light||0)),b.child?.66:.96);
        if(lights.length>=14)break;
      }
      for(const t of this.spentTracers||[]){
        if(lights.length>=18)break;
        add(...t.to,75*(1+(t.light||0)),.8*t.life/t.max);
      }
      return lights;
    }
    _makeRadialStamp(stops){
      const cv=document.createElement('canvas');cv.width=64;cv.height=64;
      const gx=cv.getContext('2d'),gr=gx.createRadialGradient(32,32,2,32,32,32);
      for(const [off,col] of stops)gr.addColorStop(off,col);
      gx.fillStyle=gr;gx.fillRect(0,0,64,64);
      return cv;
    }
    drawFireProp(prop,time){
      const {x,y,kind,seed}=prop,c=this.ctx;
      if(kind==='burningCar')return;
      const flick=Math.sin(time*11+seed*23)*.5+.5;
      // Scorched dark base & crimson blood puddle around flare/brazier so props feel grounded in the combat zone!
      this.floor(fc=>{
        fc.save();
        if(kind==='flare'){
          fc.fillStyle='rgba(128,18,38,.78)';
          fc.beginPath();fc.ellipse(x+9,y+5,28,17,seed*3,0,TAU);fc.fill();
          fc.fillStyle='rgba(198,32,62,.62)';
          fc.beginPath();fc.ellipse(x+5,y+3,16,10,seed*3,0,TAU);fc.fill();
        }else{
          fc.fillStyle='rgba(8,6,6,.56)';
          fc.beginPath();fc.ellipse(x,y,kind==='brazier'?29:22,kind==='brazier'?19:15,0,0,TAU);fc.fill();
          fc.fillStyle='rgba(140,22,38,.44)';
          fc.beginPath();fc.ellipse(x+14,y+10,16,10,seed*4,0,TAU);fc.fill();
        }
        fc.restore();
      });
      if(kind==='barrel'){
        const base=[[x-11,y-9],[x+11,y-9],[x+13,y+9],[x-13,y+9]];
        this.prism(base,0,28,'#2c1b18','#3e2824','#140d0c');
        const top=this.at(x,y,28),mid=this.at(x,y,14);
        c.save();
        c.strokeStyle='#5c3f36';c.lineWidth=1.5;
        c.beginPath();c.ellipse(mid.x,mid.y,12.5,6.2,0,0,Math.PI);c.stroke();
        c.fillStyle=flick>.5?'#ffae42':'#ff6b26';
        c.fillRect(mid.x-5,mid.y-3,3.5,5);
        c.fillRect(mid.x+2,mid.y-1,3.5,5);
        c.fillStyle='#ff7c2b';
        c.beginPath();c.ellipse(top.x,top.y,10.5,5.5,0,0,TAU);c.fill();
        c.fillStyle='#ffe680';
        c.beginPath();c.ellipse(top.x,top.y,6.8,3.4,0,0,TAU);c.fill();
        c.restore();
      }else if(kind==='brazier'){
        const q0=this.at(x,y,4),q1=this.at(x,y,12),q2=this.at(x+2,y-2,19);
        c.save();
        for(const [pt,rx,ry] of [[q0,20,10.5],[q1,17.5,9.2],[q2,13.5,7.2]]){
          c.fillStyle='#19171b';c.strokeStyle='#342a2d';c.lineWidth=1.6;
          c.beginPath();c.ellipse(pt.x,pt.y,rx,ry,0,0,TAU);c.fill();c.stroke();
        }
        c.fillStyle='#ff5824';
        c.beginPath();c.ellipse(q2.x,q2.y,9.5,5,0,0,TAU);c.fill();
        c.fillStyle='#ffd86b';
        c.beginPath();c.ellipse(q2.x,q2.y,5.5,3,0,0,TAU);c.fill();
        c.restore();
      }else{
        const a=this.at(x-8,y-3,3),b=this.at(x+6,y+3,5);
        c.save();
        c.strokeStyle='#1c090e';c.lineWidth=6.5;c.lineCap='round';
        c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
        c.strokeStyle='#c92c46';c.lineWidth=3.8;
        c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
        c.fillStyle='#fff6d6';
        c.beginPath();c.arc(b.x,b.y,3.4+flick*1.4,0,TAU);c.fill();
        c.restore();
      }
    }
    _npcFlashlights(g,demo=false){
      const list=[];
      // 1) Field rescue NPCs aiming in the dark
      for(const npc of this.rescues||[]){
        if(npc.dead||!visible(npc.x,npc.y,this.camera,this.width,this.height,420))continue;
        const a=npc.turret??npc.direction??0;
        const m=rescueMuzzle(npc);
        list.push({x:m[0],y:m[1],z:(m[2]||52)+5,angle:a,beamLen:345,spreadOut:108,spreadIn:56});
      }
      // 2) Boarded vehicle crew NPCs aiming from the rear hatches
      if(!demo&&g&&!(typeof g.deathTime==='number'&&g.deathTime>=.12)){
        for(const npc of this.companions||[]){
          if(npc.seat==='front')continue;
          const pos=IronCrew.pose(g,npc.seat);
          const a=npc.turret??g.turret??0;
          const m=crewMuzzle(pos,a,npc.weapon);
          list.push({x:m[0],y:m[1],z:(m[2]||56)+5,angle:a,beamLen:380,spreadOut:118,spreadIn:62});
        }
      }
      return list;
    }
    drawNpcFlashlightsPostFog(g,demo=false){
      const lights=this._npcFlashlights(g,demo);
      if(!lights.length)return;
      this.floor(fc=>{
        fc.save();
        fc.globalCompositeOperation='lighter';
        for(const fl of lights){
          fc.save();
          fc.translate(fl.x,fl.y);
          fc.rotate(fl.angle);
          const outer=fc.createLinearGradient(0,0,fl.beamLen,0);
          outer.addColorStop(0,'rgba(240,250,255,.20)');
          outer.addColorStop(.40,'rgba(225,244,255,.105)');
          outer.addColorStop(.78,'rgba(210,238,255,.038)');
          outer.addColorStop(1,'rgba(200,232,255,0)');
          fc.fillStyle=outer;
          fc.beginPath();
          fc.moveTo(-2,-7);
          fc.lineTo(fl.beamLen,-fl.spreadOut);
          fc.quadraticCurveTo(fl.beamLen+32,0,fl.beamLen,fl.spreadOut);
          fc.lineTo(-2,7);
          fc.closePath();fc.fill();
          const inner=fc.createLinearGradient(0,0,fl.beamLen*.88,0);
          inner.addColorStop(0,'rgba(255,255,246,.26)');
          inner.addColorStop(.45,'rgba(240,250,255,.12)');
          inner.addColorStop(1,'rgba(220,244,255,0)');
          fc.fillStyle=inner;
          fc.beginPath();
          fc.moveTo(-1,-4);
          fc.lineTo(fl.beamLen*.88,-fl.spreadIn);
          fc.quadraticCurveTo(fl.beamLen*.96,0,fl.beamLen*.88,fl.spreadIn);
          fc.lineTo(-1,4);
          fc.closePath();fc.fill();
          fc.restore();
        }
        fc.restore();
      });
      // Bright tactical LED lens bloom right on top of each NPC's gun!
      const c=this.ctx;
      c.save();
      for(const fl of lights){
        const pt=this.at(fl.x,fl.y,fl.z);
        const lg=c.createRadialGradient(pt.x,pt.y,1,pt.x,pt.y,11);
        lg.addColorStop(0,'rgba(255,255,252,.94)');
        lg.addColorStop(.38,'rgba(222,246,255,.46)');
        lg.addColorStop(1,'rgba(195,235,255,0)');
        c.fillStyle=lg;
        c.beginPath();c.arc(pt.x,pt.y,11,0,TAU);c.fill();
      }
      c.restore();
    }
    drawFireAndBloodGlowPostFog(time){
      const c=this.ctx;
      const hasProps=!!this.fireProps?.length;
      const hasExitLamps=!!this.cityLamps?.some(l=>l.exit);
      const hasFields=!!this.fields?.length;
      const hasBolts=!!this.bolts?.length;
      const hasTech=!!this.crewTech?.length;
      if(hasProps||hasExitLamps||hasFields||hasBolts||hasTech){
        this.floor(fc=>{
          fc.save();
          fc.globalCompositeOperation='lighter';
          for(const lamp of this.cityLamps||[]){
            if(!lamp.exit)continue;
            const pulse=.78+.22*Math.sin(time*5.5),rad=310*pulse;
            const eg=fc.createRadialGradient(lamp.x,lamp.y,10,lamp.x,lamp.y,rad);
            eg.addColorStop(0,'rgba(92,255,178,.42)');
            eg.addColorStop(.45,'rgba(44,218,136,.18)');
            eg.addColorStop(1,'rgba(16,120,70,0)');
            fc.fillStyle=eg;fc.beginPath();fc.arc(lamp.x,lamp.y,rad,0,TAU);fc.fill();
          }
          // 1) Burning field props (barrels, tire pyres, road flares)
          for(const prop of this.fireProps||[]){
            const flick=Math.sin(time*11+prop.seed*23)*.5+.5;
            const rad=prop.r*(.86+flick*.14);
            const g=fc.createRadialGradient(prop.x,prop.y,4,prop.x,prop.y,rad);
            if(prop.kind==='flare'){
              g.addColorStop(0,'rgba(255,90,108,.44)');
              g.addColorStop(.32,'rgba(255,62,76,.22)');
              g.addColorStop(.68,'rgba(195,28,54,.08)');
              g.addColorStop(1,'rgba(140,12,32,0)');
            }else{
              g.addColorStop(0,'rgba(255,212,118,.38)');
              g.addColorStop(.30,'rgba(255,126,46,.22)');
              g.addColorStop(.68,'rgba(210,56,24,.07)');
              g.addColorStop(1,'rgba(160,24,10,0)');
            }
            fc.fillStyle=g;
            fc.beginPath();fc.arc(prop.x,prop.y,rad,0,TAU);fc.fill();
          }
          // 2) Fire fields (불장판) illuminate surrounding ground with warm flickering firelight!
          for(const field of this.fields||[]){
            if(!(field.groundDamage||field.kind==='ember'||field.kind==='fire'))continue;
            if(!visible(field.x,field.y,this.camera,this.width,this.height,(field.r||60)*2))continue;
            const fade=Math.min(1,field.life/.3);
            const flick=Math.sin(time*13+field.x*.07+field.y*.05)*.5+.5;
            const rad=Math.max(125,(field.r||60)*1.95)*(.90+flick*.12);
            const fg=fc.createRadialGradient(field.x,field.y,6,field.x,field.y,rad);
            fg.addColorStop(0,`rgba(255,204,104,${(.38*fade).toFixed(3)})`);
            fg.addColorStop(.36,`rgba(255,108,36,${(.22*fade).toFixed(3)})`);
            fg.addColorStop(.72,`rgba(210,48,18,${(.07*fade).toFixed(3)})`);
            fg.addColorStop(1,'rgba(160,20,8,0)');
            fc.fillStyle=fg;
            fc.beginPath();fc.arc(field.x,field.y,rad,0,TAU);fc.fill();
          }
          // 3) Electric lightning bolts (전기 이펙트) flash-illuminate the ground around strikes & arcs!
          for(const b of this.bolts||[]){
            const alpha=Math.min(1,(b.life/Math.max(.01,b.max))*1.25);
            const bx=b.vertical?b.x:(b.tx??b.x),by=b.vertical?b.y:(b.ty??b.y);
            const rad=b.vertical?215:145;
            const eg=fc.createRadialGradient(bx,by,4,bx,by,rad);
            eg.addColorStop(0,`rgba(215,240,255,${(.44*alpha).toFixed(3)})`);
            eg.addColorStop(.34,`rgba(154,108,255,${(.24*alpha).toFixed(3)})`);
            eg.addColorStop(.72,`rgba(110,64,235,${(.08*alpha).toFixed(3)})`);
            eg.addColorStop(1,'rgba(80,36,200,0)');
            fc.fillStyle=eg;
            fc.beginPath();fc.arc(bx,by,rad,0,TAU);fc.fill();
            if(!b.vertical&&b.tx!=null){
              const mx=(b.x+b.tx)*.5,my=(b.y+b.ty)*.5,mr=115;
              const mg=fc.createRadialGradient(mx,my,3,mx,my,mr);
              mg.addColorStop(0,`rgba(195,226,255,${(.30*alpha).toFixed(3)})`);
              mg.addColorStop(.45,`rgba(148,100,255,${(.15*alpha).toFixed(3)})`);
              mg.addColorStop(1,'rgba(90,44,210,0)');
              fc.fillStyle=mg;
              fc.beginPath();fc.arc(mx,my,mr,0,TAU);fc.fill();
            }
          }
          // 4) Crew tactic electric & fire zones illuminate surrounding ground!
          for(const tech of this.crewTech||[]){
            if(!tech.p)continue;
            if(tech.kind==='zone'&&(tech.mode==='electric'||tech.mode==='fire')){
              const rad=(tech.radius||80)*1.75;
              const tg=fc.createRadialGradient(tech.p.x,tech.p.y,6,tech.p.x,tech.p.y,rad);
              if(tech.mode==='fire'){
                tg.addColorStop(0,'rgba(255,194,96,.34)');
                tg.addColorStop(.45,'rgba(255,104,34,.16)');
                tg.addColorStop(1,'rgba(180,30,10,0)');
              }else{
                tg.addColorStop(0,'rgba(200,234,255,.34)');
                tg.addColorStop(.45,'rgba(148,102,255,.18)');
                tg.addColorStop(1,'rgba(90,46,210,0)');
              }
              fc.fillStyle=tg;
              fc.beginPath();fc.arc(tech.p.x,tech.p.y,rad,0,TAU);fc.fill();
            }
          }
          fc.restore();
        });
      }
      if(!hasProps)return;
      c.save();
      for(const prop of this.fireProps){
        const zBase=prop.kind==='burningCar'?26:prop.kind==='barrel'?28:prop.kind==='brazier'?20:6;
        const p=this.at(prop.x,prop.y,zBase);
        const flick=Math.sin(time*14+prop.seed*29)*.5+.5;
        const sway=Math.sin(time*8.5+prop.seed*17)*3.6;
        if(prop.kind==='flare'){
          const rg=c.createRadialGradient(p.x,p.y-2,2,p.x,p.y-2,36+flick*10);
          rg.addColorStop(0,'rgba(255,245,220,.95)');
          rg.addColorStop(.28,'rgba(255,78,104,.72)');
          rg.addColorStop(.68,'rgba(220,28,58,.24)');
          rg.addColorStop(1,'rgba(180,10,36,0)');
          c.fillStyle=rg;c.beginPath();c.arc(p.x,p.y-2,36+flick*10,0,TAU);c.fill();
          c.fillStyle='#ffffff';
          c.beginPath();c.arc(p.x,p.y-1,4.2+flick*1.5,0,TAU);c.fill();
          for(let i=0;i<5;i++){
            const ph=(time*2.6+prop.seed*7+i*.2)%1;
            const sx=p.x+(Math.sin(i*4.1+prop.seed*11)*14+sway)*ph;
            const sy=p.y-4-ph*34;
            c.globalAlpha=(1-ph)*.92;
            c.fillStyle=i%2?'#ffd2a6':'#ff5c7a';
            c.fillRect(sx-1.5,sy-1.5,3,3);
          }
          c.globalAlpha=1;
          continue;
        }
        const scale=prop.kind==='burningCar'?1.42:prop.kind==='brazier'?1.22:1.0;
        const h=28*scale+flick*10*scale,w=14*scale;
        const hg=c.createRadialGradient(p.x,p.y-h*.42,3,p.x,p.y-h*.42,42*scale);
        hg.addColorStop(0,'rgba(255,196,92,.58)');
        hg.addColorStop(.48,'rgba(255,96,34,.24)');
        hg.addColorStop(1,'rgba(200,36,12,0)');
        c.fillStyle=hg;c.beginPath();c.arc(p.x,p.y-h*.42,42*scale,0,TAU);c.fill();
        c.fillStyle='#ff4d1f';
        c.beginPath();
        c.moveTo(p.x-w,p.y+2);
        c.quadraticCurveTo(p.x-w*.85,p.y-h*.55,p.x+sway,p.y-h*1.12);
        c.quadraticCurveTo(p.x+w*.85,p.y-h*.52,p.x+w,p.y+2);
        c.closePath();c.fill();
        c.fillStyle='#ff7e26';
        for(const sgn of [-1,1]){
          const sh=h*(.68+.16*Math.sin(time*17+prop.seed*13+sgn));
          c.beginPath();
          c.moveTo(p.x+sgn*w*.15,p.y+2);
          c.quadraticCurveTo(p.x+sgn*w*.95,p.y-sh*.45,p.x+sgn*w*.58+sway*.6,p.y-sh);
          c.quadraticCurveTo(p.x+sgn*w*.2,p.y-sh*.55,p.x+sgn*w*.75,p.y+2);
          c.closePath();c.fill();
        }
        c.fillStyle='#ffcb47';
        c.beginPath();
        c.moveTo(p.x-w*.58,p.y+1);
        c.quadraticCurveTo(p.x-w*.45,p.y-h*.42,p.x+sway*.55,p.y-h*.78);
        c.quadraticCurveTo(p.x+w*.45,p.y-h*.40,p.x+w*.58,p.y+1);
        c.closePath();c.fill();
        c.fillStyle='#fff7d2';
        c.beginPath();
        c.moveTo(p.x-w*.28,p.y+1);
        c.quadraticCurveTo(p.x,p.y-h*.48,p.x+w*.28,p.y+1);
        c.closePath();c.fill();
        for(let i=0;i<5;i++){
          const ph=(time*1.45+prop.seed*9+i*.21)%1;
          const sx=p.x+Math.sin(time*5+i*3.7+prop.seed*19)*11*ph+sway*ph*.8;
          const sy=p.y-h*.55-ph*44*scale;
          c.globalAlpha=(1-ph)*.9;
          c.fillStyle=i%2?'#ffe68a':'#ff7d38';
          c.fillRect(sx-1.4,sy-1.4,2.8,2.8);
        }
        c.globalAlpha=1;
      }
      c.restore();
    }
    vehicleHeadlightsFloor(g){
      const heavy=g.skin==='bastion',frontX=heavy?63:g.skin==='apc'?51:57,lampZ=heavy?26:g.skin==='apc'?22:21;
      const beamLen=640,spreadOut=218,spreadIn=124;
      this.floor(fc=>{
        fc.save();
        fc.translate(g.x,g.y);
        fc.rotate(g.hull);
        fc.globalCompositeOperation='lighter';
        const outerGrad=fc.createLinearGradient(frontX,0,frontX+beamLen,0);
        outerGrad.addColorStop(0,'rgba(255,250,220,.20)');
        outerGrad.addColorStop(.38,'rgba(255,244,200,.115)');
        outerGrad.addColorStop(.74,'rgba(255,238,182,.045)');
        outerGrad.addColorStop(1,'rgba(255,232,164,0)');
        fc.fillStyle=outerGrad;
        fc.beginPath();
        fc.moveTo(frontX-4,-24);
        fc.lineTo(frontX+beamLen,-spreadOut);
        fc.quadraticCurveTo(frontX+beamLen+48,0,frontX+beamLen,spreadOut);
        fc.lineTo(frontX-4,24);
        fc.closePath();fc.fill();
        const innerGrad=fc.createLinearGradient(frontX,0,frontX+beamLen*.90,0);
        innerGrad.addColorStop(0,'rgba(255,254,238,.28)');
        innerGrad.addColorStop(.45,'rgba(255,248,216,.145)');
        innerGrad.addColorStop(.82,'rgba(255,242,196,.048)');
        innerGrad.addColorStop(1,'rgba(255,240,192,0)');
        fc.fillStyle=innerGrad;
        fc.beginPath();
        fc.moveTo(frontX-2,-16);
        fc.lineTo(frontX+beamLen*.90,-spreadIn);
        fc.quadraticCurveTo(frontX+beamLen*.98,0,frontX+beamLen*.90,spreadIn);
        fc.lineTo(frontX-2,16);
        fc.closePath();fc.fill();
        fc.restore();
      });
      const cos=Math.cos(g.hull),sin=Math.sin(g.hull),c=this.ctx;
      if(cos+sin>=-.15){
        c.save();
        for(const y of [-12.5,12.5]){
          const hl=this.at(g.x+(frontX+1)*cos-y*sin,g.y+(frontX+1)*sin+y*cos,lampZ);
          const lg=c.createRadialGradient(hl.x,hl.y,1,hl.x,hl.y,16);
          lg.addColorStop(0,'rgba(255,255,246,.95)');
          lg.addColorStop(.38,'rgba(255,248,204,.48)');
          lg.addColorStop(1,'rgba(255,240,175,0)');
          c.fillStyle=lg;
          c.beginPath();c.arc(hl.x,hl.y,16,0,TAU);c.fill();
        }
        c.restore();
      }
    }
    fog(g){
      const c=this.ctx,layer=this.fogCanvas;
      const fogScale=.34,fw=Math.max(1,Math.ceil(this.width*fogScale)),fh=Math.max(1,Math.ceil(this.height*fogScale));
      const resized=layer&&(layer.width!==fw||layer.height!==fh);
      if(resized){layer.width=fw;layer.height=fh;}
      const hullMoved=Math.abs((g.hull||0)-(this._lastFogHull||0))>.025;
      const hasDynamic=(this.meleeSwings?.length||0)>0||(this.bolts?.length||0)>0||(this.fields?.length||0)>0||(this.companions?.length||0)>0||(this.rescues?.length||0)>0;
      this._fogTick=(this._fogTick||0)+1;
      if(layer&&!resized&&this.state==='playing'&&!hullMoved&&!hasDynamic&&(this._fogTick&1)===0&&this._fogReady){
        c.save();c.imageSmoothingEnabled=true;
        c.drawImage(layer,0,0,this.width,this.height);
        c.restore();
        return;
      }
      this._lastFogHull=g.hull||0;
      if(!this._lightStamp)this._lightStamp=this._makeRadialStamp([
        [0,'rgba(0,0,0,1)'],
        [.18,'rgba(0,0,0,.85)'],
        [.38,'rgba(0,0,0,.52)'],
        [.60,'rgba(0,0,0,.22)'],
        [.80,'rgba(0,0,0,.06)'],
        [1,'rgba(0,0,0,0)']
      ]);
      const origin=this.at(g.x,g.y,18),r=fogRadius(this.width,this.height);
      const f=layer?layer.getContext('2d'):c;
      if(layer){f.setTransform(fw/this.width,0,0,fh/this.height,0,0);f.globalCompositeOperation='source-over';f.clearRect(0,0,this.width,this.height);}
      const fog=f.createRadialGradient(origin.x,origin.y,r*.14,origin.x,origin.y,r);
      fog.addColorStop(0,'rgba(0,0,0,0)');
      fog.addColorStop(.18,'rgba(0,0,0,.04)');
      fog.addColorStop(.36,'rgba(0,0,0,.22)');
      fog.addColorStop(.54,'rgba(0,0,0,.52)');
      fog.addColorStop(.72,'rgba(0,0,0,.80)');
      fog.addColorStop(.86,'rgba(0,0,0,.95)');
      fog.addColorStop(1,'rgba(0,0,0,.995)');
      f.fillStyle=fog;f.fillRect(0,0,this.width,this.height);
      if(layer){
        const stamp=this._lightStamp,nowT=this.vehicleState?.time||this.idleTime||0;
        f.globalCompositeOperation='destination-out';
        if(!(typeof g.deathTime==='number'&&g.deathTime>=.12)){
          const h=g.hull||0,cos=Math.cos(h),sin=Math.sin(h),frontX=g.skin==='bastion'?60:g.skin==='apc'?48:54;
          const beamLen=680;
          const pt=(lx,ly,lz=10)=>this.at(g.x+lx*cos-ly*sin,g.y+lx*sin+ly*cos,lz);
          const pStart=pt(frontX-8,0,18),pEnd=pt(frontX+beamLen,0,8);
          const drawCone=(wNear,wFar,s0,s1,s2)=>{
            const grad=f.createLinearGradient(pStart.x,pStart.y,pEnd.x,pEnd.y);
            grad.addColorStop(0,`rgba(0,0,0,${s0})`);
            grad.addColorStop(.45,`rgba(0,0,0,${s1})`);
            grad.addColorStop(.80,`rgba(0,0,0,${s2})`);
            grad.addColorStop(1,'rgba(0,0,0,0)');
            const nL=pt(frontX,-wNear,18),nR=pt(frontX,wNear,18),fL=pt(frontX+beamLen,-wFar,8),fR=pt(frontX+beamLen,wFar,8),fM=pt(frontX+beamLen+56,0,8);
            f.fillStyle=grad;
            f.beginPath();
            f.moveTo(nL.x,nL.y);f.lineTo(fL.x,fL.y);f.quadraticCurveTo(fM.x,fM.y,fR.x,fR.y);f.lineTo(nR.x,nR.y);
            f.closePath();f.fill();
          };
          f.globalAlpha=1;
          drawCone(26,265,.88,.68,.30);
          drawCone(16,168,1.0,.94,.56);
          const mid1=pt(frontX+170,0,12),mid2=pt(frontX+345,0,10),mid3=pt(frontX+520,0,8);
          f.globalAlpha=.86;f.drawImage(stamp,mid1.x-195,mid1.y-195,390,390);
          f.globalAlpha=.74;f.drawImage(stamp,mid2.x-235,mid2.y-235,470,470);
          f.globalAlpha=.50;f.drawImage(stamp,mid3.x-250,mid3.y-250,500,500);
        }
        // 1b) NPC gun-mounted tactical flashlights (field rescues & vehicle crew!) carve aimed light cones through night fog!
        for(const fl of this._npcFlashlights(g,this.state==='briefing')){
          const cos=Math.cos(fl.angle),sin=Math.sin(fl.angle);
          const pt=(lx,ly,lz=12)=>this.at(fl.x+lx*cos-ly*sin,fl.y+lx*sin+ly*cos,lz);
          const pS=pt(-4,0,fl.z),pE=pt(fl.beamLen,0,10);
          const drawNpcCone=(wNear,wFar,s0,s1,s2)=>{
            const grad=f.createLinearGradient(pS.x,pS.y,pE.x,pE.y);
            grad.addColorStop(0,`rgba(0,0,0,${s0})`);
            grad.addColorStop(.45,`rgba(0,0,0,${s1})`);
            grad.addColorStop(.82,`rgba(0,0,0,${s2})`);
            grad.addColorStop(1,'rgba(0,0,0,0)');
            const nL=pt(0,-wNear,fl.z),nR=pt(0,wNear,fl.z),fL=pt(fl.beamLen,-wFar,10),fR=pt(fl.beamLen,wFar,10),fM=pt(fl.beamLen+36,0,10);
            f.fillStyle=grad;
            f.beginPath();
            f.moveTo(nL.x,nL.y);f.lineTo(fL.x,fL.y);f.quadraticCurveTo(fM.x,fM.y,fR.x,fR.y);f.lineTo(nR.x,nR.y);
            f.closePath();f.fill();
          };
          f.globalAlpha=1;
          drawNpcCone(10,fl.spreadOut*1.12,.84,.64,.26);
          drawNpcCone(6,fl.spreadIn*1.15,.98,.88,.48);
          const m1=pt(fl.beamLen*.34,0,14),m2=pt(fl.beamLen*.68,0,12);
          f.globalAlpha=.76;f.drawImage(stamp,m1.x-135,m1.y-135,270,270);
          f.globalAlpha=.56;f.drawImage(stamp,m2.x-165,m2.y-165,330,330);
        }
        // 1c-city) Soft urban intersection streetlight pools & glowing extraction gate floodlights!
        for(const lamp of this.cityLamps||[]){
          const p=this.at(lamp.x,lamp.y,22),rad=lamp.radius||135;
          f.globalAlpha=lamp.exit?.96:.56;
          f.drawImage(stamp,p.x-rad,p.y-rad,rad*2,rad*2);
        }
        // 1c) Sparse burning field objects (barrels, tire pyres, crimson road flares) cut flickering firelight through night fog!
        for(const prop of this.fireProps||[]){
          const p=this.at(prop.x,prop.y,18);
          const rad=prop.r+Math.sin(nowT*11+prop.seed*23)*12;
          f.globalAlpha=.96;
          f.drawImage(stamp,p.x-rad,p.y-rad,rad*2,rad*2);
        }
        // 1d) Fire fields (불장판) brightly illuminate the night fog!
        for(const field of this.fields||[]){
          if(!(field.groundDamage||field.kind==='ember'||field.kind==='fire'))continue;
          if(!visible(field.x,field.y,this.camera,this.width,this.height,(field.r||60)*2))continue;
          const fade=Math.min(1,field.life/.3);
          const p=this.at(field.x,field.y,14);
          const rad=Math.max(150,(field.r||60)*2.05)+Math.sin(nowT*13+field.x*.07)*9;
          f.globalAlpha=.96*fade;
          f.drawImage(stamp,p.x-rad,p.y-rad,rad*2,rad*2);
        }
        // 1e) Electric lightning bolts (전기 이펙트) cut vivid flash light through the night fog!
        for(const b of this.bolts||[]){
          const alpha=Math.min(1,(b.life/Math.max(.01,b.max))*1.35);
          if(b.vertical){
            const p=this.at(b.x,b.y,18),rad=225;
            f.globalAlpha=alpha;f.drawImage(stamp,p.x-rad,p.y-rad,rad*2,rad*2);
          }else{
            const p1=this.at(b.x,b.y,26),p2=this.at(b.tx??b.x,b.ty??b.y,26);
            const pm={x:(p1.x+p2.x)*.5,y:(p1.y+p2.y)*.5},rad=145;
            f.globalAlpha=alpha*.88;f.drawImage(stamp,p1.x-rad*.85,p1.y-rad*.85,rad*1.7,rad*1.7);
            f.globalAlpha=alpha*.92;f.drawImage(stamp,pm.x-rad,pm.y-rad,rad*2,rad*2);
            f.globalAlpha=alpha;f.drawImage(stamp,p2.x-rad,p2.y-rad,rad*2,rad*2);
          }
        }
        // 1f) Burning & shocked zombies + tesla aura illuminate the surrounding night fog!
        let litBurn=0,litShock=0;
        for(const e of this._visibleActors||[]){
          if(e.burn>0&&litBurn<16){
            litBurn++;
            const p=this.at(e.x,e.y,24);
            f.globalAlpha=.82;
            f.drawImage(stamp,p.x-115,p.y-115,230,230);
          }
          if(e.shock>0&&litShock<16){
            litShock++;
            const p=this.at(e.x,e.y,24);
            f.globalAlpha=.82;
            f.drawImage(stamp,p.x-115,p.y-115,230,230);
          }
        }
        if(this.armory?.synergies?.().bonuses?.teslaAura){
          const tp=this.at(g.x,g.y,20),tr=185+Math.sin(nowT*16)*12;
          f.globalAlpha=.72;f.drawImage(stamp,tp.x-tr,tp.y-tr,tr*2,tr*2);
        }
        for(const sw of this.meleeSwings||[]){
          const p=Math.max(0,Math.min(1,1-Math.max(0,sw.life)/sw.max));
          const ease=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
          const fade=p>.70?Math.max(0,(1-p)/.30):1;
          const full=sw.full||sw.halfArc>=Math.PI-.04;
          const visHalf=full?Math.PI:sw.halfArc*.92;
          const startA=full?(sw.angle-Math.PI):(sw.dir>0?sw.angle-visHalf:sw.angle+visHalf);
          const curA=full?(startA+sw.dir*ease*TAU):(sw.angle+sw.dir*(ease*2-1)*visHalf);
          const cPt=this.at(sw.x,sw.y,18);
          const cRad=Math.max(195,sw.reach*(full?1.52:sw.heavy?1.36:1.22));
          f.globalAlpha=(sw.heavy?.96:.88)*fade;
          f.drawImage(stamp,cPt.x-cRad,cPt.y-cRad,cRad*2,cRad*2);
          const tipPt=this.at(sw.x+Math.cos(curA)*sw.reach*.66,sw.y+Math.sin(curA)*sw.reach*.66,18);
          const tipRad=Math.max(148,sw.reach*.96);
          f.globalAlpha=.94*fade;
          f.drawImage(stamp,tipPt.x-tipRad,tipPt.y-tipRad,tipRad*2,tipRad*2);
          const aimPt=this.at(sw.x+Math.cos(sw.angle)*sw.reach*.58,sw.y+Math.sin(sw.angle)*sw.reach*.58,18);
          const aimRad=Math.max(135,sw.reach*.88);
          f.globalAlpha=.72*fade;
          f.drawImage(stamp,aimPt.x-aimRad,aimPt.y-aimRad,aimRad*2,aimRad*2);
        }
        f.globalAlpha=1;
        for(const npc of this.rescues||[]){
          if(npc.dead)continue;
          const p=this.at(npc.x,npc.y,22);
          f.globalAlpha=1;f.drawImage(stamp,p.x-165,p.y-165,330,330);
        }
        for(const drone of this.crewItems||[]){
          if(!drone.roaming||drone.dead||!visible(drone.x,drone.y,this.camera,this.width,this.height,80,drone.z))continue;
          const p=this.at(drone.x,drone.y,drone.z);
          f.globalAlpha=.85;f.drawImage(stamp,p.x-76,p.y-76,152,152);
        }
        for(const {x,y,radius,strength} of this.shotLights()){
          f.globalAlpha=strength;f.drawImage(stamp,x-radius,y-radius,radius*2,radius*2);
        }
        const techs=this.crewTech||[];
        for(let i=Math.max(0,techs.length-10);i<techs.length;i++){
          const tech=techs[i],center=tech.p;
          if(!center){
            f.globalAlpha=1;
            for(const ray of tech.rays||[]){
              const from=this.at(ray.start.x,ray.start.y,22),to=this.at(ray.end.x,ray.end.y,20);
              f.strokeStyle=tech.age<tech.delay?'#0000003c':'#000000a0';f.lineWidth=32+tech.rank*13;f.lineCap='round';
              f.beginPath();f.moveTo(from.x,from.y);f.lineTo(to.x,to.y);f.stroke();
            }
            continue;
          }
          const isLitZone=tech.kind==='zone'&&(tech.mode==='electric'||tech.mode==='fire');
          const p=this.at(center.x,center.y,16),radius=(tech.radius||44)*(isLitZone?1.85:1.18);
          f.globalAlpha=isLitZone?.95:(tech.kind==='zone'?.65:.92);f.drawImage(stamp,p.x-radius,p.y-radius,radius*2,radius*2);
        }
        f.globalAlpha=1;f.globalCompositeOperation='source-over';
        this._fogReady=true;
        c.save();c.imageSmoothingEnabled=true;
        c.drawImage(layer,0,0,this.width,this.height);
        c.restore();
      }
    }
    techniqueEffect(effect){
      const {kind,p,color,age,life,radius,rank}=effect,c=this.ctx,t=age/life;
      if(kind==='beam'){
        const warm=age<effect.delay;
        c.save();c.lineCap='round';c.lineJoin='round';
        for(const ray of effect.rays){
          const z=ray.start.z??32,from=[ray.start.x,ray.start.y,z],to=[ray.end.x,ray.end.y,18];
          if(warm){
            c.globalAlpha=.36+.24*age/effect.delay;c.setLineDash([9,10]);this.line([from,to],color,rank+1.5);c.setLineDash([]);
          }else{
            const glow=Math.max(0,1-(age-effect.delay)/.45);
            c.globalAlpha=glow*.19;this.line([from,to],color,13+rank*7);
            c.globalAlpha=glow*.75;this.line([from,to],color,5+rank*4);
            c.globalAlpha=glow;this.line([from,to],'#fff8da',2+rank);
          }
        }
        c.restore();
        return;
      }
      if(!visible(p.x,p.y,this.camera,this.width,this.height,(radius||50)+80))return;
      if(kind==='bolt'){
        const {from}=effect,points=[];
        for(let i=0;i<=7;i++){
          const f=i/7,wiggle=i===0||i===7?0:Math.sin(i*15.71)*9;
          points.push([from.x+(p.x-from.x)*f+wiggle,from.y+(p.y-from.y)*f-wiggle,(from.z??34)*(1-f)+18*f]);
        }
        c.save();c.lineJoin='round';c.lineCap='round';
        c.globalAlpha=(1-t)*.37;this.line(points,color,13+rank*3);
        c.globalAlpha=1-t;this.line(points,color,4+rank);
        c.globalAlpha=(1-t)*.93;this.line(points,'#fbf5ff',1.8);c.restore();
        return;
      }
      const {x,y}=p;
      if(kind==='warning'){
        const progress=Math.min(1,age/effect.delay);
        this.crewGroundRing(x,y,radius,color,progress,true);
        if(progress>.54){
          const z=(1-progress)*280;
          this.drawTracer({from:[x-12,y-8,z+65],to:[x,y,z],color,width:4+rank*2},.75);
        }
        return;
      }
      if(kind==='signal'){
        this.floor(c=>{
          c.globalAlpha=(1-t)*.86;c.strokeStyle=color;c.lineWidth=2.5+rank;
          c.beginPath();c.arc(x,y,radius*(.34+t*.8),0,TAU);c.stroke();
          for(let i=0;i<4;i++){
            const a=.6+i*TAU/4,r=radius*(.47+t*.94);
            c.beginPath();c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.lineTo(x+Math.cos(a)*(r+11),y+Math.sin(a)*(r+11));c.stroke();
          }
        });
        return;
      }
      if(kind==='zone'){
        const {mode}=effect,fade=Math.min(1,(life-age)*2.5),shape=mode==='guard'?8:mode==='frost'?6:mode==='shrapnel'?12:0;
        this.floor(c=>{
          c.translate(x,y);c.rotate(age*(mode==='gravity'?-1.15:.44));c.fillStyle=color;c.strokeStyle=color;
          c.globalAlpha=fade*(mode==='guard'?.075:.14);c.beginPath();c.arc(0,0,radius,0,TAU);c.fill();
          c.globalAlpha=fade*.63;c.lineWidth=2.4;
          c.beginPath();
          if(shape){
            for(let i=0;i<=shape;i++){const a=i*TAU/shape,r=i%2&&mode==='shrapnel'?radius*.87:radius;i?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(Math.cos(a)*r,Math.sin(a)*r);}
          }else c.arc(0,0,radius,0,TAU);
          c.stroke();
          if(mode==='gravity'||mode==='electric'||mode==='repel'){
            for(let i=0;i<4;i++){
              c.globalAlpha=fade*(.55-i*.1);c.beginPath();
              c.arc(0,0,radius*(1-i*.19),i*1.6,i*1.6+2.45);c.stroke();
            }
          }else{
            for(let i=0;i<shape;i++){
              const a=i*TAU/shape;c.beginPath();c.moveTo(Math.cos(a)*radius*.86,Math.sin(a)*radius*.86);c.lineTo(Math.cos(a)*radius,Math.sin(a)*radius);c.stroke();
            }
          }
        });
        if(mode==='guard'){
          const q=this.at(x,y,11),shell=radius*1.15;
          c.save();c.globalAlpha=fade*.38;c.strokeStyle=color;c.lineWidth=2.5;
          c.beginPath();c.ellipse(q.x,q.y,shell,shell*.54,0,Math.PI,TAU);c.stroke();c.restore();
        }
        if(mode==='fire'||mode==='frost'){
          for(let i=0;i<(this.reducedMotion?5:12);i++){
            const a=i*2.399,r=radius*(.25+(i%4)*.18),z=9+(1+Math.sin(age*6+i*3))*(mode==='fire'?14:9),px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
            c.save();c.globalAlpha=fade*(mode==='fire'?.52:.62);
            this.polygon([[px-6,py,1],[px+3,py+6,2],[px+5,py,z*.56],[px+1,py-2,z]],color,'#fff0da',.6);c.restore();
          }
        }
        return;
      }
      const icy=effect.shape==='frost',soft=effect.soft;
      this.floor(c=>{
        c.strokeStyle=color;c.lineWidth=soft?2:4+rank;c.globalAlpha=(1-t)*(soft?.51:.87);
        c.beginPath();c.arc(x,y,radius*(.23+t*.97),0,TAU);c.stroke();
        c.globalAlpha*=.58;c.beginPath();c.arc(x,y,radius*(.2+t*.7),0,TAU);c.stroke();
      });
      if(!soft&&!this.reducedMotion){
        for(let i=0;i<7+rank*2;i++){
          const a=i*2.399,r=radius*(.17+t*.56),px=x+Math.cos(a)*r,py=y+Math.sin(a)*r,z=(icy?12:7)+Math.sin(t*Math.PI)*(28+i%4*7);
          c.save();c.globalAlpha=(1-t)*.76;
          this.polygon([[px-4,py,1],[px,py-4,z],[px+5,py+2,3]],color,icy?'#dff9ff':null,1);c.restore();
        }
      }
      if(t<.27){
        const q=this.at(x,y,9);
        c.save();c.globalAlpha=(1-t/.27)*(soft?.17:.6);c.fillStyle='#fffae7';
        c.beginPath();c.arc(q.x,q.y,radius*(soft?.09:.17),0,TAU);c.fill();c.restore();
      }
    }
    fieldEffect(c,field){
      const {x,y,r,life,max,color}=field,fade=Math.min(1,life/.3),progress=1-life/max;
      const time=this.reducedMotion?0:this.vehicleState.time;
      if(field.kind==='frost'){
        if(!this._frostStamp)this._frostStamp=this._makeRadialStamp([[0,'#8ef3ff88'],[.55,'#55d6f555'],[1,'#55d6f500']]);
        c.globalAlpha=fade;c.drawImage(this._frostStamp,x-r,y-r,r*2,r*2);
        c.globalAlpha=fade*.82;c.strokeStyle='#b6f7ff';c.lineWidth=2.2;c.setLineDash([8,10]);
        c.beginPath();c.arc(x,y,r*.96,0,TAU);c.stroke();c.setLineDash([]);
        for(let i=0;i<6;i++){
          const a=i*TAU/6+time*.35,fx=x+Math.cos(a)*r*.62,fy=y+Math.sin(a)*r*.62;
          c.globalAlpha=fade*.78;c.fillStyle='#e8fdff';
          c.beginPath();c.moveTo(fx,fy-6);c.lineTo(fx+4,fy);c.lineTo(fx,fy+6);c.lineTo(fx-4,fy);c.closePath();c.fill();
        }
        return;
      }
      const isFire=!!(field.groundDamage||field.kind==='ember'||field.kind==='fire');
      if(isFire){
        if(!this._heatStamp)this._heatStamp=this._makeRadialStamp([[0,'#ff6a18a8'],[.55,'#e03e1278'],[.84,'#8f1c0a38'],[1,'#5e201500']]);
        c.globalAlpha=fade;c.drawImage(this._heatStamp,x-r,y-r,r*2,r*2);
        c.globalAlpha=fade*.78;c.strokeStyle='#ff9a3d';c.lineWidth=2.2;
        c.beginPath();c.arc(x,y,r*.95,0,TAU);c.stroke();
        const count=Math.min(14,Math.max(8,Math.round(r/9)));
        for(let i=0;i<count;i++){
          const a=i*2.39996+hash(x,y)*TAU,d=r*Math.sqrt((i+.5)/count)*.88;
          const fx=x+Math.cos(a)*d,fy=y+Math.sin(a)*d,glow=(Math.sin(time*11+i*2.7)+1)/2;
          c.globalAlpha=fade*(.62+.34*glow);c.fillStyle=i%2?'#ff7524':'#ffbe42';
          c.beginPath();c.ellipse(fx,fy,5+glow*7,3.5+glow*5,a,0,TAU);c.fill();
          c.globalAlpha=fade*(.55+.4*glow);c.fillStyle='#fff6b8';
          c.beginPath();c.ellipse(fx,fy,2.4+glow*3.2,1.8+glow*2.4,a,0,TAU);c.fill();
        }
        return;
      }
      c.globalAlpha=.24*fade;c.fillStyle=color;c.strokeStyle=color;c.lineWidth=2.2;
      c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
      c.globalAlpha=.78*fade;c.stroke();c.beginPath();c.arc(x,y,r*(.3+progress*.7),0,TAU);c.stroke();
    }
    fieldFlamesPostFog(fields){
      if(!fields?.length)return;
      const c=this.ctx,time=this.reducedMotion?0:this.vehicleState.time;
      c.save();
      for(const field of fields){
        if(!(field.groundDamage||field.kind==='ember'||field.kind==='fire'))continue;
        if(!visible(field.x,field.y,this.camera,this.width,this.height,field.r+40))continue;
        const fade=Math.min(1,field.life/.3),count=Math.min(9,Math.max(5,Math.round(field.r/14)));
        for(let i=0;i<count;i++){
          const a=i*2.39996+hash(field.x,field.y)*TAU,d=field.r*Math.sqrt((i+.45)/count)*.82;
          const q=this.at(field.x+Math.cos(a)*d,field.y+Math.sin(a)*d,2);
          const wave=Math.sin(time*14+i*3.1),h=15+(wave+1)*7,w=5.5+(wave+1)*2;
          c.globalAlpha=fade*.86;c.fillStyle='#ff6a1c';
          c.beginPath();c.moveTo(q.x-w,q.y);c.quadraticCurveTo(q.x-w*.7,q.y-h*.55,q.x+wave*3,q.y-h);c.quadraticCurveTo(q.x+w*.7,q.y-h*.5,q.x+w,q.y);c.closePath();c.fill();
          c.globalAlpha=fade*.94;c.fillStyle='#ffe878';
          c.beginPath();c.moveTo(q.x-w*.55,q.y);c.quadraticCurveTo(q.x-w*.3,q.y-h*.38,q.x+wave*1.5,q.y-h*.65);c.quadraticCurveTo(q.x+w*.3,q.y-h*.35,q.x+w*.55,q.y);c.closePath();c.fill();
        }
      }
      c.restore();
    }
    boltEffect(b){
      const c=this.ctx,points=[],alpha=Math.min(1,(b.life/Math.max(.01,b.max))*1.25);
      const midCol=b.color||'#c78aff';
      c.save();c.lineCap='round';c.lineJoin='round';
      if(b.vertical){
        const height=typeof b.vertical==='number'?b.vertical:260;
        for(let i=8;i>=0;i--){
          const sway=i===0?0:(hash(b.x+i*11,b.y+i*7)-.5)*56;
          points.push([b.x+sway,b.y-sway*.3,i/8*height]);
        }
        c.globalAlpha=alpha*.36;this.line(points,'#7c3dff',18);
        c.globalAlpha=alpha*.88;this.line(points,midCol,7.5);
        c.globalAlpha=alpha;this.line(points,'#ffffff',3.2);
        const hit=this.at(b.x,b.y,10);
        this.projectileHalo(hit,42,midCol,alpha*.72);
        c.globalAlpha=alpha;c.fillStyle='#ffffff';
        c.beginPath();c.arc(hit.x,hit.y,9*alpha,0,TAU);c.fill();
        c.restore();
        return;
      }
      points.push([b.x,b.y,34]);
      const segs=6;
      for(let i=1;i<segs;i++){
        const t=i/segs,jx=Math.sin(i*11.3+b.life*32)*13,jy=Math.cos(i*9.7+b.life*28)*11;
        points.push([b.x+(b.tx-b.x)*t+jx,b.y+(b.ty-b.y)*t+jy,34]);
      }
      points.push([b.tx,b.ty,34]);
      c.globalAlpha=alpha*.36;this.line(points,'#7a3dff',12);
      c.globalAlpha=alpha*.94;this.line(points,midCol,5.2);
      c.globalAlpha=alpha;this.line(points,'#ffffff',2.2);
      const endPt=this.at(b.tx,b.ty,34);
      this.projectileHalo(endPt,24,midCol,alpha*.62);
      c.globalAlpha=alpha;c.fillStyle='#ffffff';
      c.beginPath();c.arc(endPt.x,endPt.y,4.8*alpha,0,TAU);c.fill();
      c.restore();
    }
    draw(data){
      Object.assign(this,data);const mainCtx=this.ctx,kick=this.hitFeedback||{x:0,y:0},recoil=this.recoilFeedback||{x:0,y:0},shake=this.reducedMotion?0:this.shake;
      this.cx=this.width/2+(kick.x||0)+(recoil.x||0)+(shake?Math.random()*shake*2-shake:0);
      this.cy=this.height/2+12+(kick.y||0)+(recoil.y||0)+(shake?Math.random()*shake*2-shake:0);
      const pixelMode=globalThis.IronPixelShader?.getMode?.();
      const usePixel=!!(pixelMode&&pixelMode.pixelSize>1);
      if(usePixel){
        const pass=IronPixelShader.pipeline().begin(this.width,this.height,pixelMode);
        const ps=pass.pixelSize,pc=project(this.camera.x,this.camera.y);
        this.cx=Math.round((this.cx-pc.x)/ps)*ps+pc.x;
        this.cy=Math.round((this.cy-pc.y)/ps)*ps+pc.y;
        this.ctx=pass.ctx;
        this.textLayer=[];
      }else{
        mainCtx.setTransform(this.dpr,0,0,this.dpr,0,0);
        this.textLayer=null;
      }
      const c=this.ctx;this.ground();this.bloodFloor();
      this.floor(c=>{for(const t of this.tracks){c.save();c.translate(t.x,t.y);c.rotate(t.a);c.globalAlpha=t.life/7*.26;c.fillStyle='#868b96';c.fillRect(-5,-32,10,7);c.fillRect(-5,25,10,7);c.restore();}});
      const demo=this.state==='briefing',actors=[];
      if(demo){for(let i=0;i<9;i++){const a=TAU*i/9+this.idleTime*.025;actors.push({x:Math.cos(a)*(240+i*19),y:Math.sin(a)*(170+i*11),r:12,angle:a+Math.PI,phase:i,kind:i%3===0?'shambler':i%3===1?'walker':'runner',hp:24,maxHp:24,hit:0});}}
      else{for(let i=0;i<this.enemies.length;i++){const e=this.enemies[i];if(!e.dead&&visible(e.x,e.y,this.camera,this.width,this.height,160))actors.push(e);}}
      this._visibleActors=actors;
      if(!demo&&this.armory){
        const sl=this.armory.slots,aKey=`${this.armory.weapon}|${sl.ammoHead||''}|${sl.ammoCase||''}|${sl.ammoPowder||''}|${sl.ammoPrimer||''}`;
        if(this._frameWarheadKey!==aKey){
          this._frameWarheadKey=aKey;
          const ammo=globalThis.IronPixelArt?.classifyAmmo?.(sl)||{head:'standard',casing:'standard'};
          const isPistol=this.armory.weapon==='pistol'||this.armory.weapon==='shotgun';
          this._frameWarhead=globalThis.IronPixelHD?.warheadOnlyImage?.(ammo,isPistol)||null;
        }
      }
      const g=demo?{x:0,y:0,hull:-.5,turret:Math.sin(this.idleTime*.4)*.4-.8}:this.vehicleState;
      this.chargeLanes(actors);
      this.eliteWarnings(actors);
      if(!demo&&g.finalBoss&&!g.finalBoss.dead)this.finalBossWarning(g.finalBoss);
      this.vehicleAfterimages(g);
      if(!demo&&this.meleeAim){
        const ma=this.meleeAim,full=ma.arc>=TAU-.04,visReach=ma.reach*.85,visHalf=full?Math.PI:ma.arc*.46;
        this.floor(fc=>{
          fc.save();
          fc.fillStyle='rgba(255,158,100,.065)';
          fc.strokeStyle='rgba(255,178,118,.34)';
          fc.lineWidth=1.8;
          fc.setLineDash([8,6]);
          fc.beginPath();
          if(full){fc.arc(g.x,g.y,visReach,0,TAU);}
          else{fc.moveTo(g.x,g.y);fc.arc(g.x,g.y,visReach,ma.angle-visHalf,ma.angle+visHalf);fc.closePath();}
          fc.fill();fc.stroke();
          fc.setLineDash([]);
          fc.restore();
        });
      }
      this.floor(c=>{
        c.fillStyle='rgba(0,0,0,.44)';c.beginPath();c.ellipse(g.x+10,g.y+10,66,38,0,0,TAU);c.fill();
        if(actors.length){
          c.fillStyle='rgba(0,0,0,.3)';c.beginPath();
          for(const e of actors){const rx=e.r*1.2,ry=e.r*.8;c.moveTo(e.x+10+rx,e.y+10);c.ellipse(e.x+10,e.y+10,rx,ry,0,0,TAU);}
          c.fill();
        }
      });
      if(!demo){for(const item of this.supplyDrops||[])if(!item.dead)this.supplyPickup(item);for(const trail of this.goldTrails||[]){const p=1-trail.life/trail.max,x=trail.x+(g.x-trail.x)*p*p,y=trail.y+(g.y-trail.y)*p*p;this.line([[x,y,15],[x+(g.x-x)*.12,y+(g.y-y)*.12,15]],'#f0d08b',2);}this.grenadePreview(g);}
      const gibList=actors.length>65?(this.effects?.gibs||[]).slice(-26):(this.effects?.gibs||[]);
      const casingList=actors.length>65?(this.effects?.casings||[]).slice(-22):(this.effects?.casings||[]);
      const propTime=demo?this.idleTime:(this.vehicleState?.time||0);
      const queue=[...(this.rescues||[]).filter(npc=>!npc.dead).map(npc=>({x:npc.x,y:npc.y,draw:()=>this.rescueNpc(npc)})),...(this.effects?.wreckage||[]).filter(item=>visible(item.x,item.y,this.camera,this.width,this.height,50)).map(item=>({x:item.x,y:item.y,draw:()=>this.vehicleDebris(item)})),...gibList.filter(item=>visible(item.x,item.y,this.camera,this.width,this.height,40)).map(item=>({x:item.x,y:item.y,draw:()=>this.debris(item)})),...casingList.filter(item=>visible(item.x,item.y,this.camera,this.width,this.height,30)).map(item=>({x:item.x,y:item.y,draw:()=>this.debris(item,true)})),...(this.supplies||[]).filter(box=>!box.dead&&visible(box.x,box.y,this.camera,this.width,this.height,80)).map(box=>({x:box.x,y:box.y,draw:()=>this.supplyCrate(box)})),...(!demo?(this.worldTrailers||[]).filter(tr=>visible(tr.x,tr.y,this.camera,this.width,this.height,130)).map(tr=>({x:tr.x,y:tr.y,draw:()=>this.drawCargoTrailer(tr,null)})):[]),...(!demo&&g.extraction?.inv?.trailer?[{x:g.extraction.inv.trailer.x,y:g.extraction.inv.trailer.y,draw:()=>this.drawCargoTrailer(g.extraction.inv.trailer,g)}]:[]),...this.props.map(p=>({x:p.x,y:p.y,draw:()=>this.stone(p)})),...(this.fireProps||[]).map(p=>({x:p.x,y:p.y,draw:()=>this.drawFireProp(p,propTime)})),...this.roadWrecks.map(p=>({x:p.x,y:p.y,draw:()=>IronBattleMaps.drawWreck(this,p)})),...(this.cityStructures||[]).map(b=>({x:b.x,y:b.y,draw:()=>IronBattleMaps.city.drawStructure(this,b,propTime)})),...this.shops.map(p=>({x:p.x,y:p.y,draw:()=>IronBattleMaps.drawStorefront(this,p)})),...this.trees.filter(tree=>visible(tree.x,tree.y,this.camera,this.width,this.height,150)).map(tree=>({x:tree.x,y:tree.y,draw:()=>IronBattleMaps.drawTree(this,tree)})),...actors.map(e=>({x:e.x,y:e.y,draw:()=>this.zombie(e,propTime)})),{x:g.x,y:g.y,draw:()=>this.vehicle(g,this.armory,demo?1.5:1,demo)}];
      if(!demo){
        for(const site of this.questSites||[]){
          const {x,y}=site.world;
          if(visible(x,y,this.camera,this.width,this.height,238))queue.push({x,y,draw:()=>IronQuestLandmarks.draw(this,site)});
        }
        for(const {site,kind} of this.questTargets||[]){
          const {x,y}=site;
          if(kind==='recover'&&visible(x,y,this.camera,this.width,this.height,32))queue.push({x,y,draw:()=>IronQuestLandmarks.drawCache(this,site)});
        }
      }
      queue.sort((a,b)=>depth(a.x,a.y)-depth(b.x,b.y));for(const item of queue)item.draw();
      if(!demo){
        for(const item of this.crewItems||[])if(!item.dead&&visible(item.x,item.y,this.camera,this.width,this.height,250,item.z))this.crewItem(item);
        if(g.crewShield>0&&g.crewShieldUntil>g.time){
          const q=this.at(g.x,g.y,25);
          c.save();c.strokeStyle='#ebcf8c';c.lineWidth=1.8;c.globalAlpha=Math.min(.83,(g.crewShieldUntil-g.time)*2);
          c.beginPath();c.ellipse(q.x,q.y,54,37,0,0,TAU);c.stroke();c.restore();
        }
        if(g.time<(g.dashInvulUntil||0)){
          const q=this.at(g.x,g.y,24),pulse=.65+.35*Math.sin((g.time||0)*26);
          c.save();
          c.fillStyle='rgba(125,240,255,.16)';
          c.strokeStyle='#9cf6ff';
          c.lineWidth=2.6;
          c.globalAlpha=Math.min(.95,pulse);
          c.beginPath();c.ellipse(q.x,q.y,60,42,0,0,TAU);c.fill();c.stroke();
          c.strokeStyle='#ffffff';c.lineWidth=1.2;
          c.beginPath();c.ellipse(q.x,q.y,52,35,0,0,TAU);c.stroke();
          c.restore();
        }
      }
      const focus=g.crewFocus?.until>g.time&&actors.find(e=>e.id===g.crewFocus.id);
      if(focus){
        const q=this.at(focus.x,focus.y,focus.r*2.9+16),r=9;
        c.strokeStyle='#98e4e5';c.lineWidth=2;c.beginPath();
        c.moveTo(q.x-r,q.y);c.lineTo(q.x,q.y-r);c.lineTo(q.x+r,q.y);c.lineTo(q.x,q.y+r);c.closePath();c.stroke();
      }
      if(usePixel){
        IronPixelShader.pipeline().present(mainCtx,this.width,this.height,this.dpr,pixelMode);
        this.ctx=mainCtx;
      }
      this.fog(g);
      if(!demo&&!(typeof g.deathTime==='number'&&g.deathTime>=.12))this.vehicleHeadlightsFloor(g);
      this.drawNpcFlashlightsPostFog(g,demo);
      this.drawFireAndBloodGlowPostFog(propTime);
      // Luminous elemental effects rendered crisp ABOVE night fog so fire, lightning, frost, explosions & status glow vividly!
      this.floor(fc=>{for(const field of this.fields||[])this.fieldEffect(fc,field);fc.globalAlpha=1;for(const sw of this.meleeSwings||[]){
        const p=Math.max(0,Math.min(1,1-Math.max(0,sw.life)/sw.max));
        const ease=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
        const bladeAlpha=p>.84?Math.max(0,(1-p)/.16):1;
        const trailAlpha=Math.max(0,1-p*.82);
        const full=sw.full||sw.halfArc>=Math.PI-.04;
        const rOut=sw.reach*.86,rIn=sw.reach*(sw.heavy?.34:.42);
        const visHalf=full?Math.PI:sw.halfArc*.92;
        const startA=full?(sw.angle-Math.PI):(sw.dir>0?sw.angle-visHalf:sw.angle+visHalf);
        const curA=full?(startA+sw.dir*ease*TAU):(sw.angle+sw.dir*(ease*2-1)*visHalf);
        const trailSpan=full?Math.min(Math.PI*1.35,ease*TAU):Math.min(visHalf*1.45,Math.abs(curA-startA));
        const trailBackA=curA-sw.dir*trailSpan;
        fc.save();
        // 0) Warm illuminating light flash cast across the ground around the chainsaw swing!
        const flashA=p>.74?Math.max(0,(1-p)/.26):1;
        const glowR=sw.reach*(sw.heavy?1.32:1.18);
        const gx=sw.x+Math.cos(curA)*sw.reach*.38,gy=sw.y+Math.sin(curA)*sw.reach*.38;
        const lg=fc.createRadialGradient(gx,gy,14,gx,gy,glowR);
        lg.addColorStop(0,'rgba(255,246,208,.34)');
        lg.addColorStop(.45,'rgba(255,204,124,.16)');
        lg.addColorStop(1,'rgba(255,160,72,0)');
        fc.globalAlpha=flashA;
        fc.fillStyle=lg;
        fc.beginPath();fc.arc(gx,gy,glowR,0,TAU);fc.fill();
        // 1) Swept Chainsaw Grind Trail ONLY behind the moving saw blade (clearly tracks left <-> right motion!)
        if(trailSpan>.04){
          const a0=sw.dir>0?trailBackA:curA,a1=sw.dir>0?curA:trailBackA;
          fc.globalAlpha=trailAlpha*(sw.heavy?.28:.20);
          fc.fillStyle=sw.color;
          fc.beginPath();
          fc.arc(sw.x,sw.y,rOut,a0,a1);
          fc.arc(sw.x,sw.y,rIn,a1,a0,true);
          fc.closePath();fc.fill();
          fc.globalAlpha=trailAlpha*.78;
          fc.strokeStyle=sw.color;
          fc.lineWidth=sw.heavy?4.5:3.2;
          fc.beginPath();fc.arc(sw.x,sw.y,rOut,a0,a1);fc.stroke();
          fc.globalAlpha=trailAlpha*.55;
          fc.strokeStyle='#fff4cc';
          fc.lineWidth=1.6;
          fc.beginPath();fc.arc(sw.x,sw.y,rOut-4,a0,a1);fc.stroke();
        }
        // 2) ACTUAL INDUSTRIAL GIANT CHAINSAW BLADE SWEEPING LEFT <-> RIGHT AROUND THE VEHICLE!
        const sawTime=(this.vehicleState?.time||this.idleTime||0);
        const barStart=26,barEnd=rOut-4,barLen=Math.max(46,barEnd-barStart);
        const barW=sw.heavy?16:12.5,halfW=barW*.5;
        const leadSide=sw.dir>=0?1:-1; // side of the guide bar currently chewing forward into zombies!
        fc.translate(sw.x,sw.y);
        fc.rotate(curA);
        fc.globalAlpha=bladeAlpha;
        // Heavy armored chainsaw motor casing & top roll-bar handle near the vehicle
        fc.fillStyle='#10151c';
        fc.fillRect(barStart-14,-halfW-4,26,barW+8);
        fc.fillStyle=sw.heavy?'#f0a442':'#d97834';
        fc.fillRect(barStart-11,-halfW-2,21,barW+4);
        fc.fillStyle='#2a333e';
        fc.fillRect(barStart-15,-halfW+1,6,barW-2); // rear grip block
        fc.fillStyle='#dce6f0';
        fc.fillRect(barStart-4,-halfW-5,5,barW+10); // steel wrap handle bar
        // Long beveled steel chainsaw guide bar + dark ink outline + nose sprocket
        fc.fillStyle='#0e131a';
        fc.beginPath();
        fc.moveTo(barStart+8,-halfW-2);
        fc.lineTo(barEnd,-halfW-2);
        fc.arc(barEnd,0,halfW+2,-Math.PI/2,Math.PI/2);
        fc.lineTo(barStart+8,halfW+2);
        fc.closePath();fc.fill();
        fc.fillStyle='#8c9aa8';
        fc.beginPath();
        fc.moveTo(barStart+9,-halfW);
        fc.lineTo(barEnd,-halfW);
        fc.arc(barEnd,0,halfW,-Math.PI/2,Math.PI/2);
        fc.lineTo(barStart+9,halfW);
        fc.closePath();fc.fill();
        // Bright steel center groove & glowing elemental/hazard racing stripe
        fc.fillStyle='#3b4652';
        fc.fillRect(barStart+14,-halfW*.55,Math.max(12,barLen-20),barW*.55);
        fc.fillStyle=sw.color;
        fc.fillRect(barStart+16,-2.2,Math.max(10,barLen-24),4.4);
        // Nose sprocket rivets
        fc.fillStyle='#dce6f0';
        fc.beginPath();fc.arc(barEnd,0,halfW*.52,0,TAU);fc.fill();
        fc.fillStyle='#222b36';
        fc.beginPath();fc.arc(barEnd,0,halfW*.22,0,TAU);fc.fill();
        // Rapidly whirling serrated steel chain teeth along BOTH edges + nose sprocket!
        const toothStep=11,toothPhase=(sawTime*195)%toothStep;
        fc.fillStyle='#fff6dc';
        fc.strokeStyle='#141922';
        fc.lineWidth=1.1;
        for(let x=barStart+10+toothPhase;x<barEnd-1;x+=toothStep){
          // Cutting front teeth (larger, glowing hot!)
          fc.beginPath();
          fc.moveTo(x-3.5,leadSide*halfW);
          fc.lineTo(x+2,leadSide*(halfW+6.2));
          fc.lineTo(x+5,leadSide*halfW);
          fc.closePath();fc.fill();fc.stroke();
          // Return edge teeth (reverse motion!)
          const rx=barEnd-(x-(barStart+10));
          if(rx>barStart+12){
            fc.beginPath();
            fc.moveTo(rx-3,-leadSide*halfW);
            fc.lineTo(rx-1,-leadSide*(halfW+4.6));
            fc.lineTo(rx+3.5,-leadSide*halfW);
            fc.closePath();fc.fill();fc.stroke();
          }
        }
        // Spinning teeth around the rounded nose tip
        for(let k=0;k<5;k++){
          const na=-Math.PI*.42+((k/5+(sawTime*3.5)%1)%1)*Math.PI*.84;
          const nx=barEnd+Math.cos(na)*(halfW+1),ny=Math.sin(na)*(halfW+1);
          fc.beginPath();
          fc.moveTo(nx-Math.sin(na)*2.5,ny+Math.cos(na)*2.5);
          fc.lineTo(barEnd+Math.cos(na)*(halfW+6.5),Math.sin(na)*(halfW+6.5));
          fc.lineTo(nx+Math.sin(na)*2.5,ny-Math.cos(na)*2.5);
          fc.closePath();fc.fill();
        }
        // White-hot glowing cutting rim + sparks flying off the forward cutting edge!
        fc.globalAlpha=bladeAlpha*.92;
        fc.strokeStyle='#fff4cc';
        fc.lineWidth=2.4;
        fc.beginPath();
        fc.moveTo(barStart+12,leadSide*(halfW+2.5));
        fc.lineTo(barEnd+2,leadSide*(halfW+2.5));
        fc.stroke();
        fc.fillStyle='#ffd278';
        for(let k=0;k<5;k++){
          const sx=barStart+22+((k*29+sawTime*210)%Math.max(24,barLen-18));
          const sy=leadSide*(halfW+4+((k*7)%6));
          fc.fillRect(sx-2,sy-1.5,4,3);
        }
        fc.restore();
      }fc.globalAlpha=1;if(!demo)this.drawSynergyFloor(fc,g,this.armory);for(const r of this.rings){const p=1-r.life/r.max;fc.globalAlpha=(1-p)*.85;fc.strokeStyle=r.color;fc.lineWidth=2.6;fc.beginPath();fc.arc(r.x,r.y,r.r*(.35+p*.65),0,TAU);fc.stroke();fc.globalAlpha=(1-p)*.18;fc.fillStyle=r.color;fc.fill();}fc.globalAlpha=1;});
      this.fieldFlamesPostFog(this.fields);
      if(!demo)this.zombieElementalPostFog(actors,this.vehicleState.time);
      for(const b of this.bolts)this.boltEffect(b);
      for(const p of this.particles){const q=this.at(p.x,p.y,18);this.ctx.globalAlpha=Math.min(1,p.life/.2);this.ctx.fillStyle=p.color;this.ctx.fillRect(q.x-p.size/2,q.y-p.size/2,p.size,p.size);}
      this.ctx.globalAlpha=1;
      for(const blast of this.effects?.blasts||[])this.grenadeBlast(blast);
      for(const tech of this.crewTech||[])this.techniqueEffect(tech);
      this.airSupport();
      if(!demo)globalThis.IronDroneSwarm?.drawPostFog(this,this.vehicleState,this.armory);
      if(!demo)this.drawSynergyOverhead(g,this.armory,actors);
      if(!demo&&this.creditDrops?.length){
        const pc=this.ctx,ct=this.vehicleState.time||0;
        for(const item of this.creditDrops){
          if(item.dead||!visible(item.x,item.y,this.camera,this.width,this.height,24))continue;
          const bob=Math.sin(ct*3.6+item.phase)*1.6;
          const q=this.at(item.x,item.y,4+bob);
          const tw=Math.max(0,Math.sin(ct*5.2+item.phase*2.3));
          const flash=tw*tw*tw; // crisp periodic star glint!
          const big=item.value>=5,rx=big?7.2:5.4,ry=big?5.2:4.0;
          pc.save();
          pc.translate(q.x,q.y);
          // Warm golden shimmer aura when gleaming
          if(flash>.12){
            pc.globalAlpha=flash*.36;
            pc.fillStyle='#ffe884';
            pc.beginPath();pc.arc(0,0,rx+4.5*flash,0,TAU);pc.fill();
          }
          // Crisp golden coin body + specular highlight
          pc.globalAlpha=1;
          pc.fillStyle='#1d150b';
          pc.beginPath();pc.ellipse(0,1,rx+1.2,ry+1.2,0,0,TAU);pc.fill();
          pc.fillStyle='#d89c2e';
          pc.beginPath();pc.ellipse(0,0.8,rx,ry,0,0,TAU);pc.fill();
          pc.fillStyle='#ffe27a';
          pc.beginPath();pc.ellipse(0,0,rx*.86,ry*.82,0,0,TAU);pc.fill();
          pc.fillStyle='#fff9d6';
          pc.fillRect(-rx*.45,-ry*.45,2.4,2.2);
          // Animated 4-point star sparkle glint!
          if(flash>.22){
            const sp=3.5+flash*7.5;
            const sx=rx*.45,sy=-ry*.65;
            pc.globalAlpha=Math.min(1,.45+flash*.55);
            pc.fillStyle='#ffffff';
            pc.beginPath();
            pc.moveTo(sx,sy-sp);pc.lineTo(sx+1.3,sy-1.3);pc.lineTo(sx+sp,sy);
            pc.lineTo(sx+1.3,sy+1.3);pc.lineTo(sx,sy+sp);pc.lineTo(sx-1.3,sy+1.3);
            pc.lineTo(sx-sp,sy);pc.lineTo(sx-1.3,sy-1.3);pc.closePath();pc.fill();
            pc.fillStyle='#ffe98a';
            pc.fillRect(sx-1,sy-1,2,2);
          }
          pc.restore();
          if(big){
            const val=String(item.value);
            this.deferText(tc=>{tc.save();tc.font='bold 9px Arial';tc.textAlign='center';tc.fillStyle='#ffe89c';tc.fillText(val,q.x,q.y-8);tc.restore();});
          }
        }
        pc.globalAlpha=1;
      }
      if(!demo){
        const pc=this.ctx;
        for(const trace of this.spentTracers||[]){
          const fade=trace.life/trace.max;
          if(trace.crew)this.drawTracer(trace,fade*.85);
          if(trace.growth>2)this.projectileHalo(this.at(...trace.to),trace.growth+1.8,trace.color,fade*.7);
        }
        for(const b of this.bullets)this.projectile(b);
        for(const p of this.grenades||[]){
          const radius=p.r||5,q=this.at(p.x,p.y,p.z);
          this.shadow(p.x,p.y,radius*1.2,radius*.8,.4);
          this.line([[p.x-p.vx/p.speed*radius*4.4,p.y-p.vy/p.speed*radius*4.4,p.z],[p.x,p.y,p.z]],p.stats.color,radius*.4);
          pc.save();pc.translate(q.x,q.y);pc.rotate(Math.atan2(p.vy,p.vx));
          pc.fillStyle=p.stats.color;pc.strokeStyle='#fff1d1';pc.lineWidth=1.4;pc.beginPath();pc.ellipse(0,0,radius,radius*.7,0,0,TAU);pc.fill();pc.stroke();
          pc.fillStyle='#6d8390';pc.fillRect(-radius,-radius*.4,radius*.6,radius*.8);pc.restore();
        }
        pc.globalAlpha=1;
      }
      if(!demo)this.drawWorldLootPostFog(g,this.vehicleState.time||0);
      if(!demo)this.drawExtractionOverlays(g,this.vehicleState.time||0);
      if(!demo)this.drawTopmostHostileThreats(this.vehicleState.time||0);
      this.damageFeedback();
      if(this.textLayer){for(const fn of this.textLayer)fn(mainCtx);this.textLayer=null;}
      for(const text of this.texts)this.floatingText(text);
      if(this.state==='playing'){this.boostMeter(g);this.drawQuestTargets();this.drawDirectionIndicators();if(this.battleMap==='city'){IronBattleMaps.city?.drawMinimap?.(this,g);this.drawQuickConsumablesHud(g);}}
    }
    drawSynergyFloor(fc,g,armory){
      if(!g||!armory?.synergies)return;
      const combos=armory.synergies().bonuses,t=g.time||0;
      fc.save();
      if(combos.duelist&&(g.duelistStacks||0)>0){
        const frac=Math.min(1,(g.duelistStacks||0)/Math.max(1,combos.duelist.max));
        const hyper=combos.duelist.hyper&&frac>=.99;
        fc.globalAlpha=hyper?.85:.62;
        fc.strokeStyle=hyper?'#fff3a0':'#ffe066';
        fc.lineWidth=hyper?4.5:3;
        fc.beginPath();fc.arc(g.x,g.y,62,-Math.PI/2,-Math.PI/2+TAU*frac);fc.stroke();
        if(hyper){
          fc.globalAlpha=.26+.14*Math.sin(t*14);
          fc.fillStyle='#ffe066';
          fc.beginPath();fc.arc(g.x,g.y,70,0,TAU);fc.fill();
        }
      }
      if(combos.chassisCharge){
        const r=combos.chassisCharge.spikes?78:66,rot=t*1.2;
        fc.globalAlpha=.68;fc.strokeStyle='#76d4ff';fc.lineWidth=combos.chassisCharge.spikes?3.4:2.4;
        fc.beginPath();
        for(let i=0;i<6;i++){
          const a=rot+i*TAU/6,px=g.x+Math.cos(a)*r,py=g.y+Math.sin(a)*r;
          if(i===0)fc.moveTo(px,py);else fc.lineTo(px,py);
        }
        fc.closePath();fc.stroke();
        fc.globalAlpha=.11;fc.fillStyle='#76d4ff';fc.fill();
      }
      if(combos.frostAura){
        const r=combos.frostAura.radius;
        fc.globalAlpha=.38;fc.strokeStyle='#82ebff';fc.lineWidth=2.2;
        fc.beginPath();fc.arc(g.x,g.y,r,0,TAU);fc.stroke();
        fc.globalAlpha=.07;fc.fillStyle='#82ebff';fc.fill();
        fc.globalAlpha=.72;fc.fillStyle='#d2f8ff';
        for(let i=0;i<8;i++){
          const a=t*1.6+i*TAU/8;
          fc.beginPath();fc.arc(g.x+Math.cos(a)*r,g.y+Math.sin(a)*r,3.5,0,TAU);fc.fill();
        }
      }
      if(combos.fireMeteor?.sunAura){
        const pulse=158+Math.sin(t*7)*9;
        fc.globalAlpha=.55;fc.strokeStyle='#ff8647';fc.lineWidth=3.2;
        fc.beginPath();fc.arc(g.x,g.y,pulse,0,TAU);fc.stroke();
        fc.globalAlpha=.10;fc.fillStyle='#ff6e30';fc.fill();
      }
      if(combos.teslaAura){
        const r=combos.teslaAura.storm?82:70;
        fc.globalAlpha=.55+.25*Math.sin(t*18);fc.strokeStyle='#caa6ff';fc.lineWidth=2.4;
        fc.beginPath();
        for(let i=0;i<=12;i++){
          const a=t*2.6+i*TAU/12,jit=(i%2?6:-4),px=g.x+Math.cos(a)*(r+jit),py=g.y+Math.sin(a)*(r+jit);
          if(i===0)fc.moveTo(px,py);else fc.lineTo(px,py);
        }
        fc.stroke();
      }
      if(combos.cleaveSpin?.orbitSaws){
        const n=combos.cleaveSpin.orbitSaws,rad=132;
        for(let i=0;i<n;i++){
          const a=t*5.2+i*TAU/n,sx=g.x+Math.cos(a)*rad,sy=g.y+Math.sin(a)*rad;
          fc.save();fc.translate(sx,sy);fc.rotate(t*14+i);
          fc.globalAlpha=.92;fc.fillStyle='#ff9e54';fc.strokeStyle='#fff2b8';fc.lineWidth=2;
          fc.beginPath();
          for(let k=0;k<8;k++){
            const ka=k*TAU/8,r1=k%2?22:13;
            if(k===0)fc.moveTo(Math.cos(ka)*r1,Math.sin(ka)*r1);else fc.lineTo(Math.cos(ka)*r1,Math.sin(ka)*r1);
          }
          fc.closePath();fc.fill();fc.stroke();
          fc.restore();
        }
      }
      if(combos.elementOrbs){
        const {count,radius:rad}=combos.elementOrbs;
        const cols=['#ff8647','#82ebff','#caa6ff'];
        fc.globalAlpha=.22;fc.strokeStyle='#e39eff';fc.lineWidth=1.4;
        fc.beginPath();fc.arc(g.x,g.y,rad,0,TAU);fc.stroke();
        for(let i=0;i<count;i++){
          const a=t*3.4+i*TAU/count,ox=g.x+Math.cos(a)*rad,oy=g.y+Math.sin(a)*rad,col=cols[i%3];
          fc.globalAlpha=.32;fc.fillStyle=col;fc.beginPath();fc.arc(ox,oy,18,0,TAU);fc.fill();
          fc.globalAlpha=.95;fc.fillStyle=col;fc.beginPath();fc.arc(ox,oy,9,0,TAU);fc.fill();
          fc.fillStyle='#ffffff';fc.beginPath();fc.arc(ox-2,oy-2,3.2,0,TAU);fc.fill();
        }
      }
      for(const v of g.synergyVfx||[]){
        const p=Math.max(0,Math.min(1,1-v.life/Math.max(.01,v.max))),fade=1-p;
        if(v.kind==='guillotine'){
          const sz=v.cross?68:40;
          fc.globalAlpha=fade*.95;fc.strokeStyle='#ffd466';fc.lineWidth=v.cross?5.5:3.8;
          fc.beginPath();
          fc.moveTo(v.x-sz,v.y-sz);fc.lineTo(v.x+sz,v.y+sz);
          fc.moveTo(v.x+sz,v.y-sz);fc.lineTo(v.x-sz,v.y+sz);
          fc.stroke();
          fc.strokeStyle='#fff8d2';fc.lineWidth=2;fc.stroke();
        }else if(v.kind==='orbitalLock'){
          const rr=v.r*(1.35-p*.9);
          fc.globalAlpha=.88;fc.strokeStyle='#ff5470';fc.lineWidth=2.6;
          fc.beginPath();fc.arc(v.x,v.y,rr,0,TAU);fc.stroke();
          fc.beginPath();
          fc.moveTo(v.x-rr-12,v.y);fc.lineTo(v.x+rr+12,v.y);
          fc.moveTo(v.x,v.y-rr-12);fc.lineTo(v.x,v.y+rr+12);
          fc.stroke();
        }else if(v.kind==='chronoNova'){
          const rr=v.r*(.25+p*.75);
          fc.globalAlpha=fade*.9;fc.strokeStyle='#a8d8ff';fc.lineWidth=3.2;
          fc.beginPath();fc.arc(v.x,v.y,rr,0,TAU);fc.stroke();
          fc.globalAlpha=fade*.16;fc.fillStyle='#a8d8ff';fc.fill();
          fc.globalAlpha=fade*.85;fc.lineWidth=2;
          for(let i=0;i<12;i++){
            const a=i*TAU/12;
            fc.beginPath();fc.moveTo(v.x+Math.cos(a)*(rr-12),v.y+Math.sin(a)*(rr-12));
            fc.lineTo(v.x+Math.cos(a)*rr,v.y+Math.sin(a)*rr);fc.stroke();
          }
        }else if(v.kind==='rail'){
          fc.globalAlpha=fade*.9;fc.strokeStyle=v.color||'#9ef59a';fc.lineWidth=(v.width||28)*fade*.65;
          fc.beginPath();fc.moveTo(v.x0,v.y0);fc.lineTo(v.x1,v.y1);fc.stroke();
          fc.strokeStyle='#ffffff';fc.lineWidth=Math.max(2,(v.width||28)*fade*.22);fc.stroke();
        }else if(v.kind==='blackhole'){
          const rr=v.r*(1-p*.55);
          fc.globalAlpha=fade*.85;fc.strokeStyle=v.color||'#7ce4ff';fc.lineWidth=3;
          fc.beginPath();fc.arc(v.x,v.y,rr,0,TAU);fc.stroke();
          fc.globalAlpha=fade*.35;fc.fillStyle='#1d1138';fc.beginPath();fc.arc(v.x,v.y,rr*.45,0,TAU);fc.fill();
        }else if(v.kind==='tsunami'){
          const rr=v.r*(.35+p*.85);
          fc.globalAlpha=fade*.9;fc.strokeStyle='#5ef0e0';fc.lineWidth=5.5;
          fc.beginPath();
          if(v.full360)fc.arc(v.x,v.y,rr,0,TAU);
          else fc.arc(v.x,v.y,rr,v.angle-v.arc*.5,v.angle+v.arc*.5);
          fc.stroke();
        }else if(v.kind==='nukeTarget'||v.kind==='airstrike'||v.kind==='meteor'){
          const col=v.kind==='airstrike'?'#90b8ff':v.kind==='meteor'?'#ff7c3a':'#ff4d38';
          fc.globalAlpha=.85;fc.strokeStyle=col;fc.lineWidth=2.6;
          fc.beginPath();fc.arc(v.x,v.y,v.r,0,TAU);fc.stroke();
          fc.globalAlpha=.16+.12*p;fc.fillStyle=col;fc.beginPath();fc.arc(v.x,v.y,v.r*p,0,TAU);fc.fill();
        }else if(v.kind==='frostBurst'){
          const rr=v.r*(.2+p*.8);
          fc.globalAlpha=fade*.9;fc.strokeStyle='#82ebff';fc.lineWidth=3.2;
          fc.beginPath();fc.arc(v.x,v.y,rr,0,TAU);fc.stroke();
          for(let i=0;i<8;i++){
            const a=i*TAU/8;
            fc.beginPath();fc.moveTo(v.x,v.y);fc.lineTo(v.x+Math.cos(a)*rr,v.y+Math.sin(a)*rr);fc.stroke();
          }
        }
      }
      fc.restore();
    }
    drawSynergyOverhead(g,armory,actors){
      if(!g||!armory?.synergies)return;
      const combos=armory.synergies().bonuses,t=g.time||0,c=this.ctx;
      const guil=combos.guillotine;
      c.save();
      for(const e of actors||[]){
        if(e.dead||!visible(e.x,e.y,this.camera,this.width,this.height,50))continue;
        if(guil&&e.hp/Math.max(1,e.maxHp)<=guil.threshold){
          const q=this.at(e.x,e.y,e.r*2.6+18+Math.sin(t*10)*2);
          c.strokeStyle='#ffd466';c.fillStyle='#ff9a2e';c.lineWidth=2;
          c.beginPath();c.moveTo(q.x,q.y-8);c.lineTo(q.x+7,q.y);c.lineTo(q.x,q.y+8);c.lineTo(q.x-7,q.y);c.closePath();c.fill();c.stroke();
        }
        if(e.weakMarkUntil>t){
          const q=this.at(e.x,e.y,e.r*2.2+14);
          c.strokeStyle='#ff5470';c.lineWidth=1.8;
          c.beginPath();c.arc(q.x,q.y,8,0,TAU);c.stroke();
          c.beginPath();c.moveTo(q.x-12,q.y);c.lineTo(q.x+12,q.y);c.moveTo(q.x,q.y-12);c.lineTo(q.x,q.y+12);c.stroke();
        }
        if(e.stasisUntil>t){
          const q=this.at(e.x,e.y,e.r*1.2),rr=e.r*1.15+6;
          c.strokeStyle='#b8f2ff';c.fillStyle='rgba(130,235,255,.22)';c.lineWidth=2;
          c.beginPath();c.moveTo(q.x,q.y-rr);c.lineTo(q.x+rr*.85,q.y);c.lineTo(q.x,q.y+rr);c.lineTo(q.x-rr*.85,q.y);c.closePath();c.fill();c.stroke();
        }
      }
      for(const v of g.synergyVfx||[]){
        if(v.kind!=='meteor'&&v.kind!=='nukeTarget')continue;
        const p=Math.max(0,Math.min(1,1-v.life/Math.max(.01,v.max)));
        const z=(1-p)*380;
        const q=this.at(v.x,v.y,z),qTail=this.at(v.x-42*(1-p),v.y-28*(1-p),z+95);
        c.strokeStyle=v.kind==='meteor'?'#ff8647':'#ff4d38';c.lineWidth=v.kind==='meteor'?7:9;
        c.beginPath();c.moveTo(qTail.x,qTail.y);c.lineTo(q.x,q.y);c.stroke();
        c.fillStyle='#fff4cc';c.beginPath();c.arc(q.x,q.y,v.kind==='meteor'?8:11,0,TAU);c.fill();
      }
      c.restore();
    }
  }
  function paintVehiclePreview(canvas,skin,upgrades){
    if(!(canvas?.width>0&&canvas.height>0))return;
    const context=canvas.getContext('2d');
    if(!context)return;
    const scene=new Scene(context),{width,height}=canvas;
    const scale=Math.min(width/170,height/143);
    scene.camera={x:0,y:0};scene.cx=width/2;scene.cy=height*.63;
    context.clearRect(0,0,width,height);
    scene.shadow(0,0,66*scale,35*scale,.6);
    scene.parkedVehicle({x:0,y:0,hull:-.16,skin,upgrades},scale);
  }
  globalThis.IronQuarter={project,unproject,inputToWorld,visible,entryRadius,boostReadiness,rescueIndicator,questIndicator,groundBounds,depth,enemyStyle,fogRadius,gunnerPose,playerHatch,mountedGunnerPose,crewMuzzle,rescueMuzzle,walkingFoot,weaponMuzzle,grenadeMuzzle,launcherReach,screenAim,tracer,BOOST_TRAIL_SECONDS,paintVehiclePreview,Scene};
})();
