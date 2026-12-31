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
    if(globalThis.IronHD2D?.isActive?.())return IronHD2D.visibleWorld(x,y,pad+180,z);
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
    let x,y;
    if(globalThis.IronHD2D?.isActive?.()){
      const p3=IronHD2D.projectWorld(npc.x,npc.y,32);
      if(!p3.behind){
        if(!keepVisible&&p3.x>=margin&&p3.x<=width-margin&&p3.y>=margin&&p3.y<=height-margin)return null;
        x=p3.x-width/2;y=p3.y-height/2;
      }else{
        const p=project(npc.x-camera.x,npc.y-camera.y,32);
        x=p.x;y=p.y+12;
      }
    }else{
      const p=project(npc.x-camera.x,npc.y-camera.y,32);
      x=p.x;y=p.y+12;
      if(!keepVisible&&Math.abs(x)<width/2-margin&&Math.abs(y)<height/2-margin)return null;
    }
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
    const raider=kind==='raider'||kind==='raider_mule'||kind==='raider_truck'||kind==='raider_tank'||kind==='raider_hunter';
    const strong=tier>0||sniper||raider||['shambler','brute','boss','flesh_wall','splitter','crawler','bomber','roller'].includes(kind);
    const sniperColors={sniper:'#ff5e7e',sniper2:'#ff446b',sniper3:'#ff2e58',sniper4:'#ff1e4c'};
    const raiderColors={raider_mule:'#ffd24c',raider_truck:'#ff5842',raider_tank:'#ff9238',raider_hunter:'#58d6b8',raider:'#58d6b8'};
    const edge=kind==='flesh_wall'?'#ff4268':bomber?'#b8ff70':sniper?sniperColors[kind]:raider?raiderColors[kind]:kind==='roller'?'#ff3b5c':(strong?'#ffa2b0':'#e4f5f0');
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
    // The cursor selects the enemy torso plane (Z=28). In True 3D HD-2D mode, raycasts directly onto the 3D Z=28 plane!
    const target=globalThis.IronHD2D?.isActive?.()
      ? {...IronHD2D.unprojectScreen(x,y,28),r:11.2}
      : (()=>{const w=unproject(x-width/2,y-height/2-12+28);return {x:camera.x+w.x,y:camera.y+w.y,r:11.2};})();
    const hatch=playerHatch(g),dx=target.x-hatch.x,dy=target.y-hatch.y,d=Math.hypot(dx,dy);
    const lateral=gunnerPose([0,0],0).weapon.muzzle[1];
    target.angle=d>5?Math.atan2(dy,dx)-Math.asin(Math.max(-1,Math.min(1,lateral/d))):g.turret;
    return target;
  }
  class Scene {
    constructor(ctx){this.ctx=ctx;this.textLayer=null;this._hd2d=false;this.fogCanvas=globalThis.OffscreenCanvas?new OffscreenCanvas(1,1):globalThis.document?.createElement?.('canvas')||null;}
    deferText(fn){if(this.textLayer)this.textLayer.push(fn);else fn(this.ctx);}
    at(x,y,z=0){
      if(this._hd2d&&globalThis.IronHD2D)return IronHD2D.projectWorld(x,y,z);
      const p=project(x-this.camera.x,y-this.camera.y,z);return {x:p.x+this.cx,y:p.y+this.cy};
    }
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
    floor(fn){
      if(this._hd2d&&globalThis.IronHD2D){IronHD2D.instance().drawDecal(fn);return;}
      const c=this.ctx,pc=project(this.camera.x,this.camera.y);c.save();c.transform(AX,AY,-AX,AY,this.cx-pc.x,this.cy-pc.y);fn(c);c.restore();
    }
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
      const c=this.ctx,b=groundBounds(this.camera,this.width,this.height),tile=240;this.props=[];this.roadWrecks=[];this.shops=[];this.trees=[];this.fireProps=[];this.cityStructures=[];this.cityLamps=[];this.dioramaProps=[];
      const extMapApi=this.battleMap==='coast'?IronBattleMaps.coast:this.battleMap==='city'?IronBattleMaps.city:null;
      if(extMapApi){
        if(!this._hd2d){c.fillStyle=this.battleMap==='coast'?'#153042':'#131924';c.fillRect(0,0,this.width,this.height);}
        extMapApi.drawGround(this);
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
        const hd=vehicle.hitchDist||49;
        const pin=[vehicle.x-Math.cos(vehicle.hull)*hd,vehicle.y-Math.sin(vehicle.hull)*hd,13];
        this.line([tongueTip,pin],'#151a22',5.6);
        this.line([tongueTip,pin],'#a9b6c4',2.4);
        const pq=this.at(...pin);
        c.fillStyle=vehicle.raiderCol||'#ffe084';c.beginPath();c.arc(pq.x,pq.y,3.2,0,TAU);c.fill();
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
      if(sp.id==='micro'){
        // Compact 3x3 micro starter steel cart with short side walls & mini cargo crate when loaded
        box(-halfL+1.5,halfL-1.5,-halfW+1.5,halfW-1.5,12,18,'#6a7686','#3f4854','#9db0c4');
        box(-halfL+3,halfL-3,-halfW+3,halfW-3,13,14,'#2f3742','#232933','#5a687a');
        if(count>0){
          box(-halfL*.52,halfL*.42,-halfW*.46,halfW*.46,14,22,'#c79e54','#7e5f2b','#f2d38a');
        }
      }else if(sp.id==='utility'){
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
    drawLootContainer(box){
      const sp=box.spec;
      if(!sp)return;
      const c=this.ctx;
      const isWeapon=!!(sp.isWeaponCrate||box.isWeaponCrate);
      const checked=isWeapon?!!(box.opened||box.inspected):!!(box.inspected||box.opened||!box.grid?.items?.length);
      const ca=Math.cos(box.angle||0),sa=Math.sin(box.angle||0);
      const L=(lx,ly,z=0)=>[box.x+lx*ca-ly*sa,box.y+lx*sa+ly*ca,z];
      const hw=(sp.w||26)*.5,hd=(sp.d||22)*.5,h=sp.h||24;
      // Soft ground shadow
      this.polygon([L(-hw-4,-hd-4,0),L(hw+4,-hd-4,0),L(hw+4,hd+4,0),L(-hw-4,hd+4,0)],'rgba(6,9,14,.55)');
      // Crisp WHITE when uninspected -> DEEP DARK CHARCOAL GRAY + OPENED state after first interaction!
      const topCol=checked?'#3b424c':'#f7faff';
      const side1=checked?'#2c323b':'#dce4ef';
      const side2=checked?'#1f242b':'#bac6d6';
      const edgeCol=checked?'#10141a':'#384659';
      const seamCol=checked?'#1d2229':'#ffffff';
      const interiorCol='#0e1218';

      // Helper for tires
      const drawWheels=(xs,wyOff=hd+1,rx=6.2,ry=4.0)=>{
        for(const wx of xs){
          for(const wy of [-wyOff,wyOff]){
            const wq=this.at(...L(wx,wy,6));
            c.fillStyle='#0c1016';c.beginPath();c.ellipse(wq.x,wq.y,rx,ry,0,0,TAU);c.fill();
            c.fillStyle=checked?'#29303a':'#69788b';c.beginPath();c.ellipse(wq.x,wq.y,rx*.42,ry*.42,0,0,TAU);c.fill();
          }
        }
      };

      // --- 1) WEAPON CRATE ("군용 무기 상자": tactical arms trunk -> hinged OPEN lid + foam interior!) ---
      if(sp.shape==='weapon_crate'){
        const b0=L(-hw,-hd,2),b1=L(hw,-hd,2),b2=L(hw,hd,2),b3=L(-hw,hd,2);
        const t0=L(-hw,-hd,h),t1=L(hw,-hd,h),t2=L(hw,hd,h),t3=L(-hw,hd,h);
        // If OPENED: draw rear hinged lid tilted open BEHIND the crate first!
        if(checked){
          const lidBackY=-hd-hd*.52,lidTopZ=h+hd*1.65;
          const lb0=L(-hw,-hd,h),lb1=L(hw,-hd,h),lt1=L(hw,lidBackY,lidTopZ),lt0=L(-hw,lidBackY,lidTopZ);
          this.polygon([lb0,lb1,lt1,lt0],'#272d36',edgeCol,1.4);
          // Inner dark foam padding inside open lid
          this.polygon([L(-hw+4,-hd-1,h+3),L(hw-4,-hd-1,h+3),L(hw-4,lidBackY+2,lidTopZ-3),L(-hw+4,lidBackY+2,lidTopZ-3)],'#141921','#2f3742',1);
          // Twin metal hinge brackets
          for(const hx of [-hw*.55,hw*.55])this.line([L(hx,-hd,h-2),L(hx,-hd-2,h+5)],'#5a6472',2.4);
        }
        // Crate walls
        this.polygon([b3,b2,t2,t3],side1,edgeCol,1.4);
        this.polygon([b2,b1,t1,t2],side2,edgeCol,1.4);
        if(checked){
          // Recessed open cavity on top + empty rifle foam cutout!
          this.polygon([t0,t1,t2,t3],topCol,edgeCol,1.35);
          this.polygon([L(-hw+4,-hd+4,h),L(hw-4,-hd+4,h),L(hw-4,hd-4,h),L(-hw+4,hd-4,h)],interiorCol,'#2a313b',1.2);
          // Empty rifle cutout silhouette inside dark foam
          this.line([L(-hw+8,0,h),L(hw-8,0,h)],'#222a34',4.2);
          this.line([L(-hw+14,-3,h),L(-hw+14,4,h)],'#222a34',3.0);
        }else{
          // Closed bright tactical white/gold weapon case!
          this.polygon([t0,t1,t2,t3],topCol,edgeCol,1.4);
          // Reinforced lid ribs
          for(const rx of [-hw*.55,0,hw*.55])this.line([L(rx,-hd+2,h+.5),L(rx,hd-2,h+.5)],'#9aa9bc',1.8);
          // Twin golden clasp latches on front wall
          for(const lx of [-hw*.45,hw*.45]){
            const lq=this.at(...L(lx,hd+1,h*.62));
            c.fillStyle='#ffd45c';c.strokeStyle='#291d06';c.lineWidth=1;
            c.fillRect(lq.x-3,lq.y-3,6,6);c.strokeRect(lq.x-3,lq.y-3,6,6);
          }
          // Gold tactical rifle/star emblem on lid top
          const mid=this.at(...L(0,0,h+1));
          c.fillStyle='#f2b842';c.strokeStyle='#2b1f08';c.lineWidth=1.1;
          c.fillRect(mid.x-9,mid.y-2.5,18,5);c.strokeRect(mid.x-9,mid.y-2.5,18,5);
          c.fillStyle='#fff6d4';c.fillRect(mid.x-3,mid.y-1.2,6,2.4);
          this.line([t0,t1,t2],seamCol,1.4);
        }
        return;
      }

      // --- 2) BROKEN SEDAN CAR ("고장난 승용차": 4 wheels + cabin + popped trunk/hood when opened!) ---
      if(sp.shape==='car'){
        drawWheels([-hw*.6,hw*.6],hd+.5,6.0,3.8);
        const lowH=14;
        // Lower chassis body
        this.polygon([L(-hw,hd,4),L(hw,hd,4),L(hw,hd,lowH),L(-hw,hd,lowH)],side1,edgeCol,1.3);
        this.polygon([L(hw,hd,4),L(hw,-hd,4),L(hw,-hd,lowH),L(hw,hd,lowH)],side2,edgeCol,1.3);
        this.polygon([L(-hw,-hd,lowH),L(hw,-hd,lowH),L(hw,hd,lowH),L(-hw,hd,lowH)],topCol,edgeCol,1.25);
        // Cabin greenhouse (mid section)
        const c0=-hw*.42,c1=hw*.36,cabH=h;
        this.polygon([L(c0,hd-2,lowH),L(c1,hd-2,lowH),L(c1-5,hd-3,cabH),L(c0+4,hd-3,cabH)],side1,edgeCol,1.2);
        this.polygon([L(c1,hd-2,lowH),L(c1,-hd+2,lowH),L(c1-5,-hd+3,cabH),L(c1-5,hd-3,cabH)],checked?'#1a2029':'#445e78',edgeCol,1.2);
        this.polygon([L(c0+4,-hd+3,cabH),L(c1-5,-hd+3,cabH),L(c1-5,hd-3,cabH),L(c0+4,hd-3,cabH)],topCol,edgeCol,1.2);
        // Side window stripe
        this.polygon([L(c0+4,hd-2,lowH+2),L(c1-4,hd-2,lowH+2),L(c1-6,hd-3,cabH-2),L(c0+6,hd-3,cabH-2)],checked?'#161b22':'#385068');
        if(checked){
          // Dark open trunk cavity + propped-up trunk lid & popped hood!
          this.polygon([L(-hw+3,-hd+3,lowH+.5),L(c0-1,-hd+3,lowH+.5),L(c0-1,hd-3,lowH+.5),L(-hw+3,hd-3,lowH+.5)],interiorCol,edgeCol,1);
          this.polygon([L(c0-1,-hd+3,lowH),L(c0-1,hd-3,lowH),L(-hw+4,hd-3,lowH+14),L(-hw+4,-hd+3,lowH+14)],'#2f3640',edgeCol,1.2);
          this.polygon([L(c1+2,-hd+3,lowH),L(c1+2,hd-3,lowH),L(hw-3,hd-3,lowH+8),L(hw-3,-hd+3,lowH+8)],'#363d48',edgeCol,1.1);
        }else{
          // Headlights & crisp top highlight
          for(const hy of [-hd+5,hd-5]){const hq=this.at(...L(hw+1,hy,lowH-4));c.fillStyle='#ffe7a3';c.fillRect(hq.x-2,hq.y-2,4,4);}
          this.line([L(-hw,-hd,lowH),L(hw,-hd,lowH),L(hw,hd,lowH)],seamCol,1.2);
        }
        return;
      }

      // --- 3) ABANDONED SUV ("버려진 SUV 차량": tall wagon body + roof bars + open rear liftgate!) ---
      if(sp.shape==='suv'){
        drawWheels([-hw*.62,hw*.58],hd+.5,6.8,4.2);
        const lowH=16,c0=-hw*.88,c1=hw*.42;
        this.polygon([L(-hw,hd,4),L(hw,hd,4),L(hw,hd,lowH),L(-hw,hd,lowH)],side1,edgeCol,1.3);
        this.polygon([L(hw,hd,4),L(hw,-hd,4),L(hw,-hd,lowH),L(hw,hd,lowH)],side2,edgeCol,1.3);
        this.polygon([L(-hw,-hd,lowH),L(hw,-hd,lowH),L(hw,hd,lowH),L(-hw,hd,lowH)],topCol,edgeCol,1.2);
        // Boxy SUV upper cabin
        this.polygon([L(c0,hd-2,lowH),L(c1,hd-2,lowH),L(c1-4,hd-3,h),L(c0+2,hd-3,h)],side1,edgeCol,1.25);
        this.polygon([L(c1,hd-2,lowH),L(c1,-hd+2,lowH),L(c1-4,-hd+3,h),L(c1-4,hd-3,h)],checked?'#1a2029':'#45607a',edgeCol,1.2);
        this.polygon([L(c0+2,-hd+3,h),L(c1-4,-hd+3,h),L(c1-4,hd-3,h),L(c0+2,hd-3,h)],topCol,edgeCol,1.25);
        // Side windows + roof rack rails
        this.polygon([L(c0+4,hd-2,lowH+2),L(c1-4,hd-2,lowH+2),L(c1-6,hd-3,h-3),L(c0+4,hd-3,h-3)],checked?'#151a21':'#385169');
        for(const ry of [-hd+6,hd-6])this.line([L(c0+6,ry,h+2),L(c1-8,ry,h+2)],checked?'#20262e':'#78899e',1.8);
        if(checked){
          // Rear liftgate swung upward + dark cargo bay!
          this.polygon([L(-hw,-hd+3,lowH-2),L(-hw,hd-3,lowH-2),L(-hw-14,hd-3,h+9),L(-hw-14,-hd+3,h+9)],'#343b45',edgeCol,1.25);
          this.polygon([L(-hw,-hd+4,6),L(-hw,hd-4,6),L(-hw,hd-4,h-2),L(-hw,-hd+4,h-2)],interiorCol,edgeCol,1);
        }else{
          for(const hy of [-hd+6,hd-6]){const hq=this.at(...L(hw+1,hy,lowH-4));c.fillStyle='#ffe8a8';c.fillRect(hq.x-2.2,hq.y-2,4.4,4);}
          this.line([L(c0+2,-hd+3,h),L(c1-4,-hd+3,h),L(c1-4,hd-3,h)],seamCol,1.2);
        }
        return;
      }

      // --- 4) BROKEN PICKUP TRUCK ("고장난 픽업트럭": front cab + open bed + dropped tailgate when opened!) ---
      if(sp.shape==='pickup'){
        drawWheels([-hw*.58,hw*.6],hd+.5,6.8,4.2);
        const bedX0=-hw,bedX1=hw*.06,bedH=17,cabX0=hw*.06,cabX1=hw;
        // Rear cargo bed
        this.polygon([L(bedX0,hd,5),L(bedX1,hd,5),L(bedX1,hd,bedH),L(bedX0,hd,bedH)],side1,edgeCol,1.3);
        this.polygon([L(bedX0,-hd,bedH),L(bedX1,-hd,bedH),L(bedX1,hd,bedH),L(bedX0,hd,bedH)],checked?interiorCol:'#4e5b6b',edgeCol,1.2);
        if(!checked){
          // Covered cargo crates / tarp sitting inside unsearched pickup bed!
          this.polygon([L(bedX0+5,-hd+5,bedH),L(bedX1-4,-hd+5,bedH),L(bedX1-4,hd-5,bedH),L(bedX0+5,hd-5,bedH)],'#e8eff8',edgeCol,1.1);
          this.line([L(bedX0+5,0,bedH+1),L(bedX1-4,0,bedH+1)],'#8c9cb0',1.8);
        }else{
          // Dropped-down rear tailgate behind bed!
          this.polygon([L(bedX0,-hd+2,bedH-2),L(bedX0,hd-2,bedH-2),L(bedX0-12,hd-2,8),L(bedX0-12,-hd+2,8)],'#2f3640',edgeCol,1.2);
        }
        // Front truck cab + engine hood
        this.polygon([L(cabX0,hd,5),L(cabX1,hd,5),L(cabX1,hd,bedH),L(cabX0,hd,bedH)],side1,edgeCol,1.3);
        this.polygon([L(cabX1,hd,5),L(cabX1,-hd,5),L(cabX1,-hd,bedH),L(cabX1,hd,bedH)],side2,edgeCol,1.3);
        this.polygon([L(cabX0,-hd,bedH),L(cabX1,-hd,bedH),L(cabX1,hd,bedH),L(cabX0,hd,bedH)],topCol,edgeCol,1.2);
        const cabTopX1=hw*.55;
        this.polygon([L(cabX0,hd-2,bedH),L(cabTopX1,hd-2,bedH),L(cabTopX1-4,hd-3,h),L(cabX0+2,hd-3,h)],side1,edgeCol,1.25);
        this.polygon([L(cabTopX1,hd-2,bedH),L(cabTopX1,-hd+2,bedH),L(cabTopX1-4,-hd+3,h),L(cabTopX1-4,hd-3,h)],checked?'#181e27':'#45627d',edgeCol,1.2);
        this.polygon([L(cabX0+2,-hd+3,h),L(cabTopX1-4,-hd+3,h),L(cabTopX1-4,hd-3,h),L(cabX0+2,hd-3,h)],topCol,edgeCol,1.25);
        if(!checked)this.line([L(cabX0+2,-hd+3,h),L(cabTopX1-4,-hd+3,h),L(cabTopX1-4,hd-3,h)],seamCol,1.2);
        return;
      }

      // --- 5) ABANDONED SEMI-TRAILER ("방치된 대형 트레일러": dual rear wheels + front support legs + twin open doors!) ---
      if(sp.shape==='semi_trailer'){
        drawWheels([-hw*.72,-hw*.44],hd+.5,6.8,4.2);
        // Front landing-gear support legs holding up the detached trailer nose
        for(const ly of [-hd+6,hd-6]){
          this.line([L(hw*.62,ly,2),L(hw*.62,ly,10)],checked?'#252b33':'#7c8a9c',3.0);
        }
        const z0=10;
        const b0=L(-hw,-hd,z0),b1=L(hw,-hd,z0),b2=L(hw,hd,z0),b3=L(-hw,hd,z0);
        const t0=L(-hw,-hd,h),t1=L(hw,-hd,h),t2=L(hw,hd,h),t3=L(-hw,hd,h);
        this.polygon([b3,b2,t2,t3],side1,edgeCol,1.35);
        this.polygon([b2,b1,t1,t2],side2,edgeCol,1.35);
        this.polygon([t0,t1,t2,t3],topCol,edgeCol,1.35);
        // Corrugated freight wall ribs
        for(let rx=-hw+12;rx<hw-8;rx+=14){
          this.line([L(rx,hd,z0+2),L(rx,hd,h-2)],checked?'#20252d':'#b7c3d3',1.3);
        }
        // Horizontal warning bumper bar
        this.line([L(-hw+2,hd,z0+5),L(hw-2,hd,z0+5)],checked?'#383f49':'#8a99ad',2.2);
        if(checked){
          // Twin rear freight doors swung wide open at the back (-hw)!
          this.polygon([L(-hw,-hd+2,z0+1),L(-hw,hd-2,z0+1),L(-hw,hd-2,h-1),L(-hw,-hd+2,h-1)],interiorCol,edgeCol,1.2);
          this.polygon([L(-hw,hd,z0),L(-hw-16,hd+10,z0),L(-hw-16,hd+10,h),L(-hw,hd,h)],'#313842',edgeCol,1.2);
          this.polygon([L(-hw,-hd,z0),L(-hw-16,-hd-10,z0),L(-hw-16,-hd-10,h),L(-hw,-hd,h)],'#252b34',edgeCol,1.2);
        }else{
          this.line([t0,t1,t2],seamCol,1.4);
        }
        return;
      }

      // --- 6) EXISTING EVERYDAY CONTAINERS & CARGO TRUCK (white closed -> deep charcoal gray + OPEN lid!) ---
      const b0=L(-hw,-hd,2),b1=L(hw,-hd,2),b2=L(hw,hd,2),b3=L(-hw,hd,2);
      const t0=L(-hw,-hd,h),t1=L(hw,-hd,h),t2=L(hw,hd,h),t3=L(-hw,hd,h);
      // Special truck cab front for abandoned cargo_truck!
      if(sp.shape==='truck'){
        const cabX0=hw*.42,cabX1=hw+22,cabH=h*.84;
        const cb0=L(cabX0,-hd+3,4),cb1=L(cabX1,-hd+3,4),cb2=L(cabX1,hd-3,4),cb3=L(cabX0,hd-3,4);
        const ct0=L(cabX0,-hd+3,cabH),ct1=L(cabX1,-hd+3,cabH),ct2=L(cabX1,hd-3,cabH),ct3=L(cabX0,hd-3,cabH);
        this.polygon([cb1,cb2,ct2,ct1],checked?'#2a3038':'#cdd7e4',edgeCol,1.2);
        this.polygon([cb2,cb3,ct3,ct2],checked?'#1e232a':'#b1bece',edgeCol,1.2);
        this.polygon([ct0,ct1,ct2,ct3],checked?'#383f49':'#eef3fa',edgeCol,1.2);
        // Windshield
        this.polygon([L(cabX1-2,-hd+6,cabH*.55),L(cabX1-2,hd-6,cabH*.55),L(cabX1-2,hd-6,cabH-4),L(cabX1-2,-hd+6,cabH-4)],checked?'#151a22':'#3b566e');
        drawWheels([-hw*.65,hw*.15,hw+10],hd+1,6.5,4.2);
      }
      // If searched/opened regular box: draw hinged open lid behind top face!
      if(checked&&sp.shape!=='truck'&&sp.shape!=='pallet'){
        const lidY=-hd-hd*.45,lidZ=h+hd*1.35;
        this.polygon([t0,t1,L(hw,lidY,lidZ),L(-hw,lidY,lidZ)],'#2b313a',edgeCol,1.2);
      }
      // Main isometric box body (crisp white uninspected / deep charcoal gray inspected)
      this.polygon([b3,b2,t2,t3],side1,edgeCol,1.25);
      this.polygon([b2,b1,t1,t2],side2,edgeCol,1.25);
      this.polygon([t0,t1,t2,t3],topCol,edgeCol,1.25);
      if(checked){
        // Dark hollow open top cavity on searched containers (or swung-open rear door on cargo_truck)
        if(sp.shape==='truck'){
          this.polygon([L(-hw,-hd+3,6),L(-hw,hd-3,6),L(-hw,hd-3,h-2),L(-hw,-hd+3,h-2)],interiorCol,edgeCol,1.1);
          this.polygon([L(-hw,hd,6),L(-hw-13,hd+8,6),L(-hw-13,hd+8,h),L(-hw,hd,h)],'#2d333d',edgeCol,1.1);
        }else{
          this.polygon([L(-hw+3,-hd+3,h),L(hw-3,-hd+3,h),L(hw-3,hd-3,h),L(-hw+3,hd-3,h)],interiorCol,'#272d36',1.0);
        }
      }else{
        // Clean structural lid & shape details (monochrome white/silver when fresh)
        if(sp.shape==='post'||sp.shape==='toolbox'||sp.shape==='dumpster'||sp.shape==='truck'||sp.shape==='crate'){
          this.line([L(-hw+2,hd,h*.55),L(hw-2,hd,h*.55)],'#8a99ad',2.0);
          this.line([L(hw,-hd+2,h*.55),L(hw,hd-2,h*.55)],'#78879b',1.8);
        }else if(sp.shape==='cabinet'){
          const mid=this.at(...L(0,hd+1,h*.55));
          c.fillStyle='#5e6e82';
          c.fillRect(mid.x-5,mid.y-1.5,10,3);c.fillRect(mid.x-1.5,mid.y-5,3,10);
        }else if(sp.shape==='fridge'||sp.shape==='locker'||sp.shape==='safe'){
          this.line([L(0,-hd+2,h),L(0,hd-2,h)],'#8b9ab0',1.8);
          this.line([L(-hw+3,hd,h*.65),L(hw-3,hd,h*.65)],'#8b9ab0',1.8);
        }else if(sp.shape==='pallet'){
          this.line([L(-hw+3,-hd+4,h+1),L(hw-3,-hd+4,h+1)],seamCol,1.8);
          this.line([L(-hw+3,0,h+1),L(hw-3,0,h+1)],seamCol,1.8);
          this.line([L(-hw+3,hd-4,h+1),L(hw-3,hd-4,h+1)],seamCol,1.8);
        }else if(sp.shape==='bin'){
          this.line([L(-hw+2,0,h+1),L(hw-2,0,h+1)],'#68788c',2.6);
        }
        // Bright crisp top edge highlight so uninspected white boxes pop immediately along curbs
        this.line([t0,t1,t2],seamCol,1.3);
      }
    }
    drawWorldLootPostFog(g,time){
      if(!globalThis.IronLoot)return;
      const c=this.ctx;
      const inv=g.extraction?.inv;
      let nearestItem=null,nearItemD=175;
      let nearestTr=null,nearTrD=175;
      let nearestBox=null,nearBoxD=175;
      c.save();
      // 0) Remote Button-Lever Switch Pedestals for Lever-Locked Exits!
      let nearestLever=null,nearLevD=180;
      const extMapApi=this.battleMap==='coast'?IronBattleMaps.coast:this.battleMap==='city'?IronBattleMaps.city:null;
      if(extMapApi?.getRunExits){
        for(const ex of extMapApi.getRunExits()){
          if(!ex.active||ex.kind!=='lever'||!ex.lever)continue;
          const lv=ex.lever;
          if(!visible(lv.x,lv.y,this.camera,this.width,this.height,140))continue;
          const col=lv.pulled?'#52ffa8':'#ffbe42';
          const pulse=.6+.4*Math.sin(time*5.5);
          // 3D steel breaker console + push-button lever handle
          this.prism([[lv.x-15,lv.y-12],[lv.x+15,lv.y-12],[lv.x+15,lv.y+12],[lv.x-15,lv.y+12]],0,30,'#2b3748','#161e29',col);
          this.prism([[lv.x-9,lv.y-7],[lv.x+9,lv.y-7],[lv.x+9,lv.y+7],[lv.x-9,lv.y+7]],30,36,col,'#1a222e','#ffffff');
          // Articulated lever arm (upright amber when locked, pulled down green when open!)
          const armZ=lv.pulled?22:50,armDx=lv.pulled?18:6;
          this.line([[lv.x,lv.y,33],[lv.x+armDx,lv.y-4,armZ]],'#d9e4f2',3.2);
          const knob=this.at(lv.x+armDx,lv.y-4,armZ);
          c.globalAlpha=1;c.fillStyle=col;c.strokeStyle='#0a0f18';c.lineWidth=1.5;
          c.beginPath();c.arc(knob.x,knob.y,5.2,0,TAU);c.fill();c.stroke();
          // Ground beacon ring
          const gq=this.at(lv.x,lv.y,3);
          c.globalAlpha=lv.pulled?.35:.55+.25*pulse;c.strokeStyle=col;c.lineWidth=2;
          c.beginPath();c.ellipse(gq.x,gq.y,30,18,0,0,TAU);c.stroke();
          // Floating world tag
          const tq=this.at(lv.x,lv.y,64);
          const ltxt=lv.pulled?`✓ ${lv.exitShort} 차단문 개방됨`:`⚡ ${lv.exitShort} 차단문 레버`;
          c.globalAlpha=.95;c.font='800 11px "Malgun Gothic", Arial, sans-serif';c.textAlign='center';
          const tw=c.measureText(ltxt).width+14;
          c.fillStyle='rgba(10,14,22,.88)';c.strokeStyle=col;c.lineWidth=1.4;
          c.fillRect(tq.x-tw/2,tq.y-11,tw,17);c.strokeRect(tq.x-tw/2,tq.y-11,tw,17);
          c.fillStyle=col;c.fillText(ltxt,tq.x,tq.y+1);
          const ld=Math.hypot(lv.x-g.x,lv.y-g.y);
          if(!lv.pulled&&ld<nearLevD){nearLevD=ld;nearestLever=lv;}
        }
      }
      // 1) World Containers: unified crisp WHITE when uninspected -> DEEP CHARCOAL GRAY once inspected/opened!
      for(const box of this.worldContainers||[]){
        if(!visible(box.x,box.y,this.camera,this.width,this.height,110))continue;
        const d=Math.hypot(box.x-g.x,box.y-g.y);
        const isWeapon=!!(box.spec?.isWeaponCrate||box.isWeaponCrate);
        const empty=!isWeapon&&box.inspected&&!box.grid.items.length;
        const checked=isWeapon?!!(box.opened||box.inspected):!!(box.inspected||box.opened||!box.grid?.items?.length);
        if(d<340){
          const q=this.at(box.x,box.y,6);
          const acc=checked?'#505864':isWeapon?'#ffd45c':'#ffffff';
          c.globalAlpha=checked?.22:isWeapon?.86:.72;
          c.strokeStyle=acc;c.lineWidth=checked?1.1:isWeapon?2.2:1.7;
          c.beginPath();c.ellipse(q.x,q.y+4,Math.max(16,box.spec.w*.58),Math.max(11,box.spec.d*.52),0,0,TAU);c.stroke();
          if(d<260){
            const tagQ=this.at(box.x,box.y,(box.spec.h||24)+18);
            const txt=isWeapon
              ?(checked?'무기 상자 (개봉됨)':'★ 무기 상자 · 대량 XP')
              :(empty?`${box.spec.short} (비어 있음)`:checked?`${box.spec.short} (확인됨 · ${box.grid.items.length}개)`:`${box.spec.short} ${box.spec.cols}×${box.spec.rows}`);
            c.globalAlpha=checked?.64:.95;
            c.font='700 10px "Malgun Gothic", Arial, sans-serif';
            c.textAlign='center';
            const tw=c.measureText(txt).width+10;
            c.fillStyle='rgba(10,14,22,.84)';
            c.fillRect(tagQ.x-tw/2,tagQ.y-10,tw,15);
            if(!checked){c.strokeStyle=isWeapon?'rgba(255,212,92,.78)':'rgba(255,255,255,.42)';c.lineWidth=1;c.strokeRect(tagQ.x-tw/2,tagQ.y-10,tw,15);}
            c.fillStyle=checked?'#6b7482':isWeapon?'#ffe07a':'#ffffff';
            c.fillText(txt,tagQ.x,tagQ.y+1);
          }
        }
        if(!(isWeapon&&checked)&&d<nearBoxD){nearBoxD=d;nearestBox=box;}
      }
      // 2) Parked Cargo Trailer beacon highlights above night fog!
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
        const tagQ=this.at(tr.x,tr.y,tr.spec.height+24);
        const rGrade=tr.fromRaider?IronLoot.RAIDER_GRADES?.[(tr.raiderGrade||1)-1]:null;
        const tagText=rGrade?`${rGrade.stars} 전리품 · ${tr.spec.short}`:`${tr.spec.short} ${tr.spec.cols}×${tr.spec.rows}`;
        c.globalAlpha=.94;
        c.font='700 10px "Malgun Gothic", Arial, sans-serif';
        c.textAlign='center';
        const tw=c.measureText(tagText).width+10;
        c.fillStyle='rgba(10,14,22,.86)';
        c.fillRect(tagQ.x-tw/2,tagQ.y-10,tw,15);
        c.fillStyle=rGrade?rGrade.color:rar.color;
        c.fillText(tagText,tagQ.x,tagQ.y+1);
        const d=Math.hypot(tr.x-g.x,tr.y-g.y);
        if(d<nearTrD){nearTrD=d;nearestTr=tr;}
      }
      // 3) Loose Ground Loot items above night fog!
      for(const it of this.worldLoot||[]){
        if(it.dead||!visible(it.x,it.y,this.camera,this.width,this.height,50))continue;
        const def=IronLoot.ITEMS[it.defId];
        if(!def)continue;
        const wModel=it.weaponDropId?globalThis.IronGuns?.get?.(it.weaponDropId):null;
        const rar=wModel?(IronGuns.RARITIES[wModel.rarity]||IronLoot.RARITIES.epic):IronLoot.RARITIES[def.rarity];
        const bob=Math.sin(time*4.2+it.phase)*2.4;
        const q=this.at(it.x,it.y,10+bob);
        const pulse=.65+.35*Math.sin(time*5.5+it.phase);
        const rad=wModel?26:def.rarity==='legendary'?22:def.rarity==='epic'?18:14;
        c.globalAlpha=.32+.22*pulse;
        c.fillStyle=rar.color;
        c.beginPath();c.ellipse(q.x,q.y+6,rad,rad*.62,0,0,TAU);c.fill();
        c.globalAlpha=.92;
        c.strokeStyle=rar.color;c.lineWidth=wModel||def.rarity==='legendary'?2.4:1.5;
        c.beginPath();c.ellipse(q.x,q.y+6,rad*.82,rad*.5,0,0,TAU);c.stroke();
        const bw=wModel?28:Math.min(24,12+def.w*4),bh=wModel?20:Math.min(20,10+def.h*3.5);
        c.globalAlpha=1;
        c.fillStyle='#0a0d13';c.fillRect(q.x-bw/2-1.5,q.y-bh/2-1.5,bw+3,bh+3);
        c.fillStyle=rar.bg;c.fillRect(q.x-bw/2,q.y-bh/2,bw,bh);
        c.strokeStyle=rar.color;c.lineWidth=1.6;c.strokeRect(q.x-bw/2,q.y-bh/2,bw,bh);
        c.fillStyle=rar.color;c.fillRect(q.x-bw/2+2,q.y-bh/2+2,bw-4,2.5);
        if(wModel){
          const tag=`★ 완제품 [${wModel.code} ${wModel.name}]`;
          c.font='800 10.5px "Malgun Gothic", Arial, sans-serif';c.textAlign='center';
          const tw=c.measureText(tag).width+12;
          c.fillStyle='rgba(10,12,18,.9)';c.fillRect(q.x-tw/2,q.y-30,tw,16);
          c.fillStyle=rar.color;c.fillText(tag,q.x,q.y-18);
        }
        if(def.rarity==='legendary'||def.rarity==='epic'){
          const sp=4+pulse*4;
          c.fillStyle='#ffffff';
          c.beginPath();c.moveTo(q.x,q.y-bh/2-sp);c.lineTo(q.x+1.5,q.y-bh/2-1.5);c.lineTo(q.x+sp,q.y-bh/2);c.lineTo(q.x+1.5,q.y-bh/2+1.5);c.lineTo(q.x,q.y-bh/2+sp);c.lineTo(q.x-1.5,q.y-bh/2+1.5);c.lineTo(q.x-sp,q.y-bh/2);c.lineTo(q.x-1.5,q.y-bh/2-1.5);c.closePath();c.fill();
        }
        const d=Math.hypot(it.x-g.x,it.y-g.y);
        if(d<nearItemD){nearItemD=d;nearestItem=it;}
      }
      // 4) Unified [E] interaction prompt (Lever takes top priority, then Trailer, Container, Ground Item!)
      if(this.state==='playing'){
        if(nearestLever){
          const label=`[E] ${nearestLever.exitShort} 버튼 레버 작동 · 차단문 개방!`;
          const q=this.at(nearestLever.x,nearestLever.y,86);
          c.globalAlpha=1;c.font='800 12.5px "Malgun Gothic", Arial, sans-serif';c.textAlign='center';
          const tw=c.measureText(label).width+20;
          c.fillStyle='rgba(34,24,8,.96)';c.strokeStyle='#ffd26b';c.lineWidth=2;
          c.fillRect(q.x-tw/2,q.y-17,tw,24);c.strokeRect(q.x-tw/2,q.y-17,tw,24);
          c.fillStyle='#ffe496';c.fillText(label,q.x,q.y);
        }else{
        const pickTr=nearestTr&&nearTrD<=nearBoxD+24&&nearTrD<=nearItemD+42;
        const pickBox=!pickTr&&nearestBox&&nearBoxD<=nearItemD+24;
        if(pickTr){
          const sp=nearestTr.spec,rar=IronLoot.RARITIES[sp.rarity];
          const hasTr=!!inv?.trailer;
          const isOwn=!!nearestTr.playerDropped;
          const mystery=nearestTr.inspected?`화물 ${nearestTr.grid.items.length}개`:'화물 ???';
          const label=hasTr
            ?`[E] ${sp.name} 화물 확인 / 교체 (${sp.cols}×${sp.rows} · 감속 −${Math.round(sp.speedPenalty*100)}%)`
            :isOwn
            ?`[E/X] 내 트레일러 재연결 · ${sp.name} (화물 ${nearestTr.grid.items.length}개)`
            :`[E] ${sp.name} 즉시 연결 (${sp.cols}×${sp.rows} · ${mystery})`;
          const q=this.at(nearestTr.x,nearestTr.y,sp.height+42);
          c.globalAlpha=1;c.font='800 12px "Malgun Gothic", Arial, sans-serif';c.textAlign='center';
          const tw=c.measureText(label).width+18;
          c.fillStyle=isOwn?'rgba(32,26,10,.95)':'rgba(10,15,24,.94)';c.strokeStyle=isOwn?'#ffe066':rar.color;c.lineWidth=1.8;
          c.fillRect(q.x-tw/2,q.y-16,tw,22);c.strokeRect(q.x-tw/2,q.y-16,tw,22);
          c.fillStyle=isOwn?'#ffe680':rar.color;c.fillText(label,q.x,q.y);
        }else if(pickBox){
          const sp=nearestBox.spec;
          const isWeapon=!!(sp.isWeaponCrate||nearestBox.isWeaponCrate);
          const empty=!isWeapon&&nearestBox.inspected&&!nearestBox.grid.items.length;
          const checked=isWeapon?!!(nearestBox.opened||nearestBox.inspected):!!(nearestBox.inspected||nearestBox.opened||!nearestBox.grid?.items?.length);
          const col=checked?'#6b7482':isWeapon?'#ffd45c':'#ffffff';
          const status=empty?'비어 있음':checked?`확인됨 · 물품 ${nearestBox.grid.items.length}개`:'미확인 · +XP';
          const label=isWeapon?`[E] ${sp.name} 개봉 (대량 경험치 50~80%)`:`[E] ${sp.name} 수색 (${sp.cols}×${sp.rows} · ${status})`;
          const q=this.at(nearestBox.x,nearestBox.y,(sp.h||24)+36);
          c.globalAlpha=1;c.font='800 12px "Malgun Gothic", Arial, sans-serif';c.textAlign='center';
          const tw=c.measureText(label).width+18;
          c.fillStyle=isWeapon?'rgba(34,25,8,.95)':'rgba(10,15,24,.94)';c.strokeStyle=col;c.lineWidth=isWeapon?2.0:1.7;
          c.fillRect(q.x-tw/2,q.y-16,tw,22);c.strokeRect(q.x-tw/2,q.y-16,tw,22);
          c.fillStyle=col;c.fillText(label,q.x,q.y);
        }else if(nearestItem){
          const def=IronLoot.ITEMS[nearestItem.defId],rar=IronLoot.RARITIES[def.rarity];
          const bag=IronLoot.activeBagGrid(inv);
          const canBelt=IronLoot.isConsumable(def.id)&&IronLoot.findEmptyBeltSlot(inv)>=0;
          const canFit=!inv||canBelt||!!((bag&&IronLoot.findFirstFit(bag,def.id))||IronLoot.findFirstFit(inv.safe,def.id));
          const q=this.at(nearestItem.x,nearestItem.y,30);
          const dimStr=def.isPoly?`테트리스 ${def.area}칸`:`${def.w}×${def.h}`;
          const label=canFit
            ?`[E] ${def.name} (${dimStr} · ${Math.round(def.weight)}kg · ${def.price}C)`
            :`[E] 공간 부족 · 정리 (${def.name} ${dimStr})`;
          c.globalAlpha=1;c.font='800 11.5px "Malgun Gothic", Arial, sans-serif';c.textAlign='center';
          const tw=c.measureText(label).width+16;
          c.fillStyle=canFit?'rgba(10,14,22,.92)':'rgba(46,16,20,.94)';
          c.strokeStyle=canFit?rar.color:'#ff6874';c.lineWidth=1.6;
          c.fillRect(q.x-tw/2,q.y-15,tw,21);c.strokeRect(q.x-tw/2,q.y-15,tw,21);
          c.fillStyle=canFit?rar.color:'#ffd0d6';c.fillText(label,q.x,q.y);
        }
        }
      }
      c.restore();
    }
    drawExtractionFloor(g,time){
      const ext=g?.extraction;
      if(!ext)return;
      if(ext.flare){
        const fl=ext.flare,frac=Math.max(0,Math.min(1,1-fl.left/Math.max(1,fl.total)));
        this.floor(fc=>{
          fc.save();
          if(fl.airstrikeCalled){
            fc.strokeStyle='rgba(255,144,72,.82)';
            fc.lineWidth=4.2;
            fc.setLineDash([16,12]);
            fc.beginPath();fc.arc(fl.x,fl.y,fl.r*1.26,0,TAU);fc.stroke();
            fc.setLineDash([]);
          }
          fc.fillStyle=fl.inside?'rgba(82,255,168,.18)':'rgba(255,172,68,.15)';
          fc.beginPath();fc.arc(fl.x,fl.y,fl.r,0,TAU);fc.fill();
          fc.strokeStyle=fl.inside?'#52ffa8':'#ffae42';
          fc.lineWidth=5.0;
          fc.beginPath();fc.arc(fl.x,fl.y,fl.r,0,TAU);fc.stroke();
          fc.strokeStyle='#ffffff';
          fc.lineWidth=6.2;
          fc.beginPath();fc.arc(fl.x,fl.y,fl.r-9,-Math.PI/2,-Math.PI/2+TAU*frac);fc.stroke();
          fc.restore();
        });
      }else if(ext.rescue&&ext.rescue.phase==='approach'&&this.state!=='ended'){
        const rv=ext.rescue;
        this.floor(fc=>{
          fc.save();
          fc.fillStyle='rgba(82,255,168,.14)';
          fc.beginPath();fc.arc(rv.flareX,rv.flareY,rv.flareR||295,0,TAU);fc.fill();
          fc.strokeStyle='rgba(82,255,168,.80)';fc.lineWidth=4.5;
          fc.beginPath();fc.arc(rv.flareX,rv.flareY,rv.flareR||295,0,TAU);fc.stroke();
          fc.restore();
        });
      }
    }
    drawExtractionOverlays(g,time){
      const ext=g?.extraction;
      if(!ext)return;
      const c=this.ctx;
      const animT=this.state==='ended'?this.idleTime:time;
      // 1) 30s Extraction Flare Light Beam & Countdown HUD (ground ring rendered pre-3D in drawExtractionFloor!)
      if(ext.flare){
        const fl=ext.flare,frac=Math.max(0,Math.min(1,1-fl.left/Math.max(1,fl.total)));
        const pulse=.7+.3*Math.sin(animT*7);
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
        if(this.state!=='ended'){
          const cx=this.width*.5,by=178;
          const msg=fl.airstrikeCalled
            ?(fl.inside
              ?`✈ 외곽 공중 폭격 진행 중 · ${Math.round(fl.left)}초 후 아군 호송차 도착 (원 안 유지!)`
              :`⚠ 외곽 폭격 진행 중! ${Math.round(fl.left)}초 안에 초록 원 안으로 진입!`)
            :(fl.inside
              ?`▶ 아군 호송차 도착까지 ${Math.round(fl.left)}초 · 0초 시점 원 안 유지 시 탈출`
              :`⚠ 구역 밖 (시간 계속 진행!) · ${Math.round(fl.left)}초 안에 초록 원 안으로 복귀!`);
          c.font='800 13px "Malgun Gothic", Arial, sans-serif';
          c.textAlign='center';
          const bw=Math.max(360,c.measureText(msg).width+30);
          c.fillStyle=fl.inside?'rgba(10,36,24,.92)':'rgba(58,24,10,.94)';
          c.strokeStyle=fl.airstrikeCalled?'#ffbe66':fl.inside?'#52ffa8':'#ffae42';
          c.lineWidth=2;
          c.fillRect(cx-bw/2,by,bw,32);
          c.strokeRect(cx-bw/2,by,bw,32);
          c.fillStyle=fl.inside?'#8cffc8':'#ffd58c';
          c.fillText(msg,cx,by+20);
          c.fillStyle=fl.airstrikeCalled?'#ffbe66':fl.inside?'#52ffa8':'#ffae42';
          c.fillRect(cx-bw/2+2,by+27,(bw-4)*frac,3);
        }
        c.restore();
      }else if(ext.rescue&&ext.rescue.phase==='approach'&&this.state!=='ended'){
        c.save();
        const cx=this.width*.5,by=178;
        const msg='▶ 아군 구조 호송차 진입 중 · 합류 후 안전 구역으로 이송!';
        c.font='800 13px "Malgun Gothic", Arial, sans-serif';
        c.textAlign='center';
        const bw=Math.max(360,c.measureText(msg).width+30);
        c.fillStyle='rgba(8,40,28,.94)';c.strokeStyle='#52ffa8';c.lineWidth=2.2;
        c.fillRect(cx-bw/2,by,bw,32);c.strokeRect(cx-bw/2,by,bw,32);
        c.fillStyle='#a8ffd8';c.fillText(msg,cx,by+20);
        c.restore();
      }
      if(this.state==='ended')return;
      // 2) Active Megaphone / Nitro status pill at top-center
      const pills=[];
      if(ext.megaphone&&ext.megaphone.until>time){
        pills.push({text:`📢 확성기 작동 중 · ${Math.ceil(ext.megaphone.until-time)}초 (스폰 ×${ext.megaphone.mult})`,col:'#ffba66',bg:'rgba(46,24,10,.9)'});
      }
      if((ext.buffs?.ignoreWeightUntil||0)>time){
        pills.push({text:`⚡ 니트로 과적 무시 · ${Math.ceil(ext.buffs.ignoreWeightUntil-time)}초`,col:'#7ceeff',bg:'rgba(10,32,46,.9)'});
      }
      if((g.burnTimer||0)>0){
        pills.push({text:`🔥 차체 화상 · ${Math.round(g.burnTimer)}초`,col:'#ff8a3d',bg:'rgba(58,18,8,.92)'});
        const bq=this.at(g.x,g.y,26);
        c.save();
        for(let i=0;i<5;i++){
          const ang=time*6+i*1.25,rx=Math.cos(ang)*22,ry=Math.sin(ang)*12;
          const h=14+Math.sin(time*22+i*2)*6;
          c.globalAlpha=.86;c.fillStyle='#ff5e18';
          c.beginPath();c.moveTo(bq.x+rx-5,bq.y+ry);c.quadraticCurveTo(bq.x+rx,bq.y+ry-h,bq.x+rx+5,bq.y+ry);c.closePath();c.fill();
          c.fillStyle='#ffe878';
          c.beginPath();c.moveTo(bq.x+rx-2.5,bq.y+ry);c.quadraticCurveTo(bq.x+rx,bq.y+ry-h*.65,bq.x+rx+2.5,bq.y+ry);c.closePath();c.fill();
        }
        c.restore();
      }
      if(pills.length){
        c.save();
        c.font='800 11.5px "Malgun Gothic", Arial, sans-serif';
        c.textAlign='center';
        let py=(ext.flare||ext.rescue?.phase==='approach')?216:178;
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
      if((this.battleMap!=='city'&&this.battleMap!=='coast')||this.state!=='playing'||!globalThis.IronLoot||!g?.extraction?.inv)return;
      const list=IronLoot.quickConsumables(g.extraction.inv);
      const count=list.length||4;
      const c=this.ctx;
      const maxBarW=Math.min(this.width-260,720);
      const gap=count>=7?4:6;
      const slotW=Math.max(58,Math.min(78,Math.floor((maxBarW-gap*(count-1))/count)));
      const slotH=44,totalW=slotW*count+gap*(count-1);
      const x0=Math.round(this.width*.5-totalW*.5);
      const y0=this.height-114;
      c.save();
      for(let i=0;i<count;i++){
        const sx=x0+i*(slotW+gap),entry=list[i];
        const rar=entry?IronLoot.RARITIES[entry.def.rarity]:null;
        c.fillStyle=entry?'rgba(14,20,30,.92)':'rgba(10,14,20,.66)';
        c.strokeStyle=entry?rar.border:'rgba(160,140,104,.35)';
        c.lineWidth=entry?1.6:1;
        c.fillRect(sx,y0,slotW,slotH);
        c.strokeRect(sx,y0,slotW,slotH);
        // Keycap badge [1]~[N]
        c.fillStyle=entry?'#f0be67':'rgba(255,255,255,.14)';
        c.fillRect(sx+3,y0+3,14,14);
        c.font='800 10px Arial, sans-serif';
        c.fillStyle=entry?'#161209':'#dce6f2';c.textAlign='center';
        c.fillText(String(i+1),sx+10,y0+13);
        if(entry){
          c.fillStyle=rar.color;
          c.fillRect(sx+2,y0+slotH-3,slotW-4,2);
          c.font=slotW<66?'800 9.5px "Malgun Gothic", Arial, sans-serif':'800 10.5px "Malgun Gothic", Arial, sans-serif';
          c.fillStyle='#f4f8ff';c.textAlign='left';
          const shortTxt=slotW<66?entry.def.short.slice(0,4):entry.def.short;
          c.fillText(shortTxt,sx+20,y0+15);
          c.font='600 8.5px "Malgun Gothic", Arial, sans-serif';
          c.fillStyle=rar.color;
          const sub=entry.def.use.extractFlare?'30초 탈출':entry.def.use.strikeFlare?'공중 폭격':entry.def.use.addRerolls?('새로고침+'+entry.def.use.addRerolls):entry.def.use.megaphone?'스폰 폭증':entry.def.use.fragBlast?'대형 폭파':entry.def.use.molotov?'화염 장판':entry.def.use.empRadius?'광역 기절':entry.def.use.ignoreWeightSec?'과적 무시':entry.def.use.repairPlate?'차체 수리':'즉시 사용';
          c.fillText(sub,sx+5,y0+33);
          if((entry.qty||1)>1){
            c.font='900 10px Arial, sans-serif';
            c.fillStyle='#ffe484';c.textAlign='right';
            c.fillText('×'+entry.qty,sx+slotW-4,y0+34);
          }
        }else{
          c.font='600 9px "Malgun Gothic", Arial, sans-serif';
          c.fillStyle='#5c6a7d';c.textAlign='center';
          c.fillText('퀵 벨트',sx+slotW*.5+4,y0+28);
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
      // 2) Topmost Hostile Projectiles (crimson sniper bolts + fiery Tank AP cannon shells + amber Raider rounds!)
      for(const b of this.hostile||[]){
        if(b.dead)continue;
        const isTank=!!b.tankShell,isRaider=!!b.raiderShot,isAcid=!!b.wallSpit;
        const tier=b.tier||1,rad=(b.r||7.5)*(isTank?1.22:isAcid?1.15:isRaider?1.02:1.08);
        const tailLen=isTank?74:isAcid?48:isRaider?36:(44+tier*11);
        const q=this.at(b.x,b.y,isTank?32:isRaider?28:26);
        const t=this.at(b.x-Math.cos(b.angle)*tailLen,b.y-Math.sin(b.angle)*tailLen,isTank?32:isRaider?28:26);
        const sa=Math.atan2(q.y-t.y,q.x-t.x);
        const outerCol=isAcid?'#9eff3b':isTank?'#ff6a18':isRaider?'#ff8822':'#ff1442';
        const glowCol=isAcid?'#ff3b6b':isTank?'#ffae36':isRaider?'#ff6e14':'#ff0d3c';
        const coreCol=isAcid?'#f4ffd4':isTank?'#fffbe0':isRaider?'#fff4cc':'#fff0f4';
        // 3-layer high-contrast trail
        c.globalAlpha=.86;c.strokeStyle='#08040a';c.lineWidth=rad*(isTank?1.75:1.55);
        c.beginPath();c.moveTo(t.x,t.y);c.lineTo(q.x,q.y);c.stroke();
        c.globalAlpha=.96;c.strokeStyle=outerCol;c.lineWidth=rad*(isTank?1.2:1.05);
        c.beginPath();c.moveTo(t.x,t.y);c.lineTo(q.x,q.y);c.stroke();
        c.globalAlpha=.94;c.strokeStyle=coreCol;c.lineWidth=rad*(isTank?.52:.42);
        c.beginPath();c.moveTo(t.x+(q.x-t.x)*.2,t.y+(q.y-t.y)*.2);c.lineTo(q.x,q.y);c.stroke();
        // Elongated fluorescent energy/cannon warhead
        c.save();c.translate(q.x,q.y);c.rotate(sa);
        c.globalAlpha=isTank?.56:.42;c.fillStyle=glowCol;
        c.beginPath();c.ellipse(0,0,rad*(isTank?2.8:2.35),rad*(isTank?1.85:1.55),0,0,TAU);c.fill();
        c.globalAlpha=1;
        c.fillStyle='#08040a';
        c.beginPath();c.moveTo(rad*2.2,0);c.lineTo(-rad*.35,-rad*1.15);c.lineTo(-rad*1.7,0);c.lineTo(-rad*.35,rad*1.15);c.closePath();c.fill();
        c.fillStyle=outerCol;
        c.beginPath();c.moveTo(rad*1.95,0);c.lineTo(-rad*.3,-rad*.88);c.lineTo(-rad*1.4,0);c.lineTo(-rad*.3,rad*.88);c.closePath();c.fill();
        c.fillStyle='#ffffff';
        c.beginPath();c.moveTo(rad*1.3,0);c.lineTo(-rad*.15,-rad*.44);c.lineTo(-rad*.9,0);c.lineTo(-rad*.15,rad*.44);c.closePath();c.fill();
        if(!isRaider&&!isTank&&tier>=3){
          c.strokeStyle='#ff486b';c.lineWidth=1.6;
          c.beginPath();c.moveTo(-rad*.4,-rad*1.45);c.lineTo(rad*.5,0);c.lineTo(-rad*.4,rad*1.45);c.stroke();
        }
        c.restore();
      }
      // 3) Topmost Luminous Rolling Enemies (Roller) & Ranged Sniper Glow (always bright crimson through night fog!)
      for(const e of this.enemies||[]){
        const vm=e.kind==='raider_truck'?360:e.kind==='raider_tank'?280:globalThis.IronCombat?.isRaider?.(e.kind)?140:55;
        if(e.dead||!visible(e.x,e.y,this.camera,w,h,vm))continue;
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
            const prog=1-Math.max(0,(rl.timer||0)/.68);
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
        }else if(globalThis.IronCombat?.isRaider?.(e.kind)){
          const ca=Math.cos(e.angle),sa=Math.sin(e.angle),rd=e.raider||{};
          const sBase=rd.gradeSpec?.sizeMult||1;
          const isMule=e.kind==='raider_mule',isTruck=e.kind==='raider_truck',isTank=e.kind==='raider_tank',isSquad=e.kind==='raider_squad';
          const vScale=isTruck?sBase*4.8:isTank?sBase*3.0:sBase;
          const L=(lx,ly,lz)=>[e.x+(lx*ca-ly*sa)*vScale,e.y+(lx*sa+ly*ca)*vScale,lz*vScale];
          const boosting=(rd.boostLeft||0)>0||(isTruck&&(rd.phase==='charge'||rd.phase==='windup'));
          // Surviving Raider Active Looting Visual Animation (Crane Tether Beam + Sliding Cargo Crates + Radial Progress Ring)!
          if(rd.lootState==='looting'&&rd.lootTargetPos){
            const ltx=rd.lootTargetPos.x,lty=rd.lootTargetPos.y;
            const prog=Math.max(0,Math.min(1,rd.lootProg||0));
            const rTop=this.at(e.x,e.y,Math.min(150,42*vScale));
            const tTop=this.at(ltx,lty,18);
            const pulse=.65+.35*Math.sin(time*14);
            // Glowing magnetic salvage crane beam
            c.save();
            c.globalAlpha=.38*pulse;c.strokeStyle='#ffb830';c.lineWidth=10;
            c.beginPath();c.moveTo(rTop.x,rTop.y);c.lineTo(tTop.x,tTop.y);c.stroke();
            c.globalAlpha=.92;c.strokeStyle='#ffe680';c.lineWidth=2.6;c.setLineDash([8,6]);
            c.beginPath();c.moveTo(rTop.x,rTop.y);c.lineTo(tTop.x,tTop.y);c.stroke();
            c.setLineDash([]);
            // 2 animated stolen cargo crates sliding from dead raider's trailer into surviving raider!
            for(let k=0;k<2;k++){
              const frac=((time*1.35+k*.5)%1);
              const px=tTop.x+(rTop.x-tTop.x)*frac,py=tTop.y+(rTop.y-tTop.y)*frac-Math.sin(frac*Math.PI)*18;
              c.fillStyle='#ffae28';c.strokeStyle='#181108';c.lineWidth=1.8;
              c.fillRect(px-6,py-6,12,12);c.strokeRect(px-6,py-6,12,12);
              c.fillStyle='#fff4b8';c.fillRect(px-3,py-3,6,6);
            }
            // Radial looting progress ring around the fallen trailer
            c.globalAlpha=.92;c.strokeStyle='rgba(12,16,22,.82)';c.lineWidth=5.5;
            c.beginPath();c.arc(tTop.x,tTop.y,26,0,TAU);c.stroke();
            c.strokeStyle='#ffd25c';c.lineWidth=3.4;
            c.beginPath();c.arc(tTop.x,tTop.y,26,-Math.PI/2,-Math.PI/2+TAU*prog);c.stroke();
            c.font='900 11px "Malgun Gothic", Arial, sans-serif';c.textAlign='center';
            const lbl=`📦 약탈 중 ${Math.round(prog*100)}%`;
            const lw=c.measureText(lbl).width+12;
            c.fillStyle='rgba(14,12,8,.86)';c.fillRect(tTop.x-lw/2,tTop.y-42,lw,17);
            c.fillStyle='#ffe066';c.fillText(lbl,tTop.x,tTop.y-30);
            c.restore();
          }else if(rd.lootState==='approach'&&rd.lootTargetPos){
            const tTop=this.at(rd.lootTargetPos.x,rd.lootTargetPos.y,18);
            const rTop=this.at(e.x,e.y,Math.min(130,36*vScale));
            c.save();
            c.globalAlpha=.42;c.strokeStyle='#ffd25c';c.lineWidth=2;c.setLineDash([6,8]);
            c.beginPath();c.moveTo(rTop.x,rTop.y);c.lineTo(tTop.x,tTop.y);c.stroke();
            c.setLineDash([]);
            c.restore();
          }
          // Tank straight-line cannon aiming corridor telegraph!
          if(isTank&&rd.phase==='aim'){
            const aa=rd.aimAngle??rd.turret??e.angle,prog=rd.progress||0,locked=!!rd.lock;
            const len=rd.aimLength||820,ca2=Math.cos(aa),sa2=Math.sin(aa);
            const mOff=68*vScale;
            const mx=e.x+ca2*mOff,my=e.y+sa2*mOff,ex=mx+ca2*len,ey=my+sa2*len;
            const flash=locked?(.62+.38*Math.sin(time*52)):(.75+.25*Math.sin(time*14));
            this.floor(fc=>{
              fc.save();
              const nx=-sa2*28,ny=ca2*28;
              fc.globalAlpha=locked?.40*flash:.16+prog*.16;
              fc.fillStyle=locked?'#ff3b1e':'#ff9238';
              fc.beginPath();
              fc.moveTo(mx+nx,my+ny);fc.lineTo(ex+nx,ey+ny);fc.lineTo(ex-nx,ey-ny);fc.lineTo(mx-nx,my-ny);
              fc.closePath();fc.fill();
              fc.globalAlpha=locked?.96:.58+prog*.34;
              fc.strokeStyle=locked?'#fff4cc':'#ff9c3b';
              fc.lineWidth=locked?4.4:2.5;
              fc.setLineDash(locked?[]:[16,10]);
              fc.beginPath();fc.moveTo(mx+nx,my+ny);fc.lineTo(ex+nx,ey+ny);fc.moveTo(mx-nx,my-ny);fc.lineTo(ex-nx,ey-ny);fc.stroke();
              fc.setLineDash([]);
              fc.restore();
            });
            const p0=this.at(mx,my,37*vScale),p1=this.at(ex,ey,37*vScale);
            c.globalAlpha=locked?1:.82;c.strokeStyle=locked?'#ff381c':'#ff9238';c.lineWidth=locked?7.5:3.8;
            c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.stroke();
            c.strokeStyle='#fffbe0';c.lineWidth=locked?3.0:1.4;c.stroke();
            c.fillStyle=locked?'#ffffff':'#ffb84d';c.beginPath();c.arc(p0.x,p0.y,locked?15:7+prog*7,0,TAU);c.fill();
          }
          // Monster Truck body-slam ramming lane telegraph (scaled for colossal 5x Monster Truck)!
          if(isTruck&&rd.phase==='windup'){
            const aa=rd.chargeAngle??e.angle,ca2=Math.cos(aa),sa2=Math.sin(aa);
            const len=540,nx=-sa2*(24*vScale),ny=ca2*(24*vScale);
            this.floor(fc=>{
              fc.save();
              fc.globalAlpha=.26+.14*Math.sin(time*28);
              fc.fillStyle='#ff4428';
              fc.beginPath();
              fc.moveTo(e.x+nx,e.y+ny);fc.lineTo(e.x+ca2*len+nx,e.y+sa2*len+ny);
              fc.lineTo(e.x+ca2*len-nx,e.y+sa2*len-ny);fc.lineTo(e.x-nx,e.y-ny);
              fc.closePath();fc.fill();
              fc.globalAlpha=.94;fc.strokeStyle='#ff844c';fc.lineWidth=4.2;
              fc.stroke();
              fc.restore();
            });
          }
          // Post-fog headlights per archetype (scaled for 5x Monster Truck & 3x Tank!)
          const beamColor=isMule?'rgba(255,218,108,.30)':isTruck?'rgba(255,96,48,.38)':isTank?'rgba(255,158,64,.30)':isSquad?'rgba(255,76,112,.34)':'rgba(110,235,205,.28)';
          const frontX=(isTank?42:isTruck?38:isMule?37:33)*vScale;
          const beamLen=isTruck?280:isTank?230:165;
          const beamW0=isTruck?52:isTank?38:16,beamW1=isTruck?145:isTank?105:56;
          this.floor(fc=>{
            fc.save();
            const bx=e.x+ca*frontX,by=e.y+sa*frontX,tx=e.x+ca*(frontX+beamLen),ty=e.y+sa*(frontX+beamLen);
            const gr=fc.createLinearGradient(bx,by,tx,ty);
            gr.addColorStop(0,beamColor);gr.addColorStop(1,'rgba(0,0,0,0)');
            fc.fillStyle=gr;
            fc.beginPath();
            fc.moveTo(e.x+ca*(frontX-4)-sa*beamW0,e.y+sa*(frontX-4)+ca*beamW0);
            fc.lineTo(e.x+ca*(frontX+beamLen)-sa*beamW1,e.y+sa*(frontX+beamLen)+ca*beamW1);
            fc.lineTo(e.x+ca*(frontX+beamLen)+sa*beamW1,e.y+sa*(frontX+beamLen)-ca*beamW1);
            fc.lineTo(e.x+ca*(frontX-4)+sa*beamW0,e.y+sa*(frontX-4)-ca*beamW0);
            fc.closePath();fc.fill();
            fc.restore();
          });
          for(const side of [-1,1]){
            const hq=this.at(...L(isTank?42:isTruck?38:isMule?37:33,side*(isTank?16:isTruck?15:12),isTruck?26:isTank?20:15));
            c.globalAlpha=.48;c.fillStyle=isMule?'#ffd24c':isTruck?'#ff5842':isTank?'#ff9238':isSquad?'#ff4c70':'#58d6b8';
            c.beginPath();c.arc(hq.x,hq.y,isTruck?18:isTank?13:7.2,0,TAU);c.fill();
            c.globalAlpha=.96;c.fillStyle='#fff6d4';c.beginPath();c.arc(hq.x,hq.y,isTruck?6.8:isTank?5.0:2.7,0,TAU);c.fill();
          }
          // Mule roof gold hazard beacon
          if(isMule){
            const blink=Math.sin(time*14)>0;
            const bq=this.at(...L(14,0,47));
            c.globalAlpha=blink?.68:.24;c.fillStyle='#ffd24c';c.beginPath();c.arc(bq.x,bq.y,blink?14:7,0,TAU);c.fill();
            c.globalAlpha=1;c.fillStyle='#fff6c8';c.beginPath();c.arc(bq.x,bq.y,3.2,0,TAU);c.fill();
          }
          if(boosting){
            const flen=(isTruck?24:26)+Math.sin(time*44)*9;
            for(const side of [-1,1]){
              const p0=this.at(...L(-34,side*(isTruck?14:9),isTruck?34:12));
              const p1=this.at(...L(-34-flen,side*(isTruck?14:9),isTruck?38:11));
              c.globalAlpha=.88;c.strokeStyle=isTruck?'#ff441c':'#ff6a18';c.lineWidth=isTruck?18:6.5;c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.stroke();
              c.globalAlpha=.98;c.strokeStyle='#fff4b8';c.lineWidth=isTruck?7:3;c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p0.x+(p1.x-p0.x)*.6,p0.y+(p1.y-p0.y)*.6);c.stroke();
            }
          }
        }
      }
      // 4) Topmost Allied Rescue Convoy headlights + flashing emerald/cyan siren glow!
      const rv=this.vehicleState?.extraction?.rescue||this.vehicleState?.extraction?.missedConvoy;
      if(rv&&visible(rv.x,rv.y,this.camera,w,h,260)){
        const ca=Math.cos(rv.angle),sa=Math.sin(rv.angle);
        const L=(lx,ly,lz)=>[rv.x+lx*ca-ly*sa,rv.y+lx*sa+ly*ca,lz];
        const st=this.idleTime||time;
        this.floor(fc=>{
          fc.save();
          const bx=rv.x+ca*48,by=rv.y+sa*48,tx=rv.x+ca*285,ty=rv.y+sa*285;
          const gr=fc.createLinearGradient(bx,by,tx,ty);
          gr.addColorStop(0,'rgba(220,255,238,.44)');
          gr.addColorStop(.55,'rgba(120,245,210,.16)');
          gr.addColorStop(1,'rgba(82,255,168,0)');
          fc.fillStyle=gr;
          fc.beginPath();
          fc.moveTo(rv.x+ca*46-sa*18,rv.y+sa*46+ca*18);
          fc.lineTo(rv.x+ca*290-sa*88,rv.y+sa*290+ca*88);
          fc.lineTo(rv.x+ca*290+sa*88,rv.y+sa*290-ca*88);
          fc.lineTo(rv.x+ca*46+sa*18,rv.y+sa*46-ca*18);
          fc.closePath();fc.fill();
          fc.restore();
        });
        const alt=Math.sin(st*16)>0;
        const sL=this.at(...L(14,-11,48)),sR=this.at(...L(14,11,48));
        c.globalAlpha=alt?.52:.18;c.fillStyle='#52ffa8';c.beginPath();c.arc(sL.x,sL.y,alt?18:9,0,TAU);c.fill();
        c.globalAlpha=alt?.18:.52;c.fillStyle='#64d2ff';c.beginPath();c.arc(sR.x,sR.y,alt?9:18,0,TAU);c.fill();
        c.globalAlpha=1;c.fillStyle=alt?'#e6fff2':'#52ffa8';c.beginPath();c.arc(sL.x,sL.y,3.4,0,TAU);c.fill();
        c.fillStyle=alt?'#64d2ff':'#e6f8ff';c.beginPath();c.arc(sR.x,sR.y,3.4,0,TAU);c.fill();
      }
      c.restore();
    }
    raiderVehicle(e,time){
      const c=this.ctx,ca=Math.cos(e.angle),sa=Math.sin(e.angle);
      const L=(lx,ly,lz=0)=>[e.x+lx*ca-ly*sa,e.y+lx*sa+ly*ca,lz];
      const box=(x0,x1,y0,y1,z0,z1,topCol,sideCol,edgeCol)=>{
        const pts=[L(x0,y0,0),L(x1,y0,0),L(x1,y1,0),L(x0,y1,0)].map(p=>[p[0],p[1]]);
        this.prism(pts,z0,z1,topCol,sideCol,edgeCol);
      };
      const hit=e.hit>0,chilled=e.slow>0,rd=e.raider||{};
      const gs=rd.gradeSpec||null,gLvl=rd.grade||1,gCol=gs?.color||null,s=gs?.sizeMult||1;
      const SL=(lx,ly,lz=0)=>[e.x+(lx*ca-ly*sa)*s,e.y+(lx*sa+ly*ca)*s,lz*s];
      const sBox=(x0,x1,y0,y1,z0,z1,topCol,sideCol,edgeCol)=>{
        const pts=[SL(x0,y0,0),SL(x1,y0,0),SL(x1,y1,0),SL(x0,y1,0)].map(p=>[p[0],p[1]]);
        this.prism(pts,z0*s,z1*s,topCol,sideCol,edgeCol);
      };
      // Grade-driven visual threat aura + heavy armor skirts + roof beacons + war spikes (T1 -> T5)!
      const auraScale=e.kind==='raider_truck'?4.4:e.kind==='raider_tank'?2.8:1;
      if(gLvl>=4){
        const aq=this.at(e.x,e.y,3);
        const pulse=.55+.35*Math.sin(time*(gLvl>=5?7.5:5.5));
        const rx=(gLvl>=5?62:52)*s*auraScale,ry=(gLvl>=5?41:34)*s*auraScale;
        c.save();
        c.globalAlpha=pulse*(gLvl>=5?.32:.22);
        c.fillStyle=gCol;
        c.beginPath();c.ellipse(aq.x,aq.y,rx,ry,0,0,TAU);c.fill();
        c.globalAlpha=.72+.22*pulse;
        c.strokeStyle=gLvl>=5?'#ffe684':'#d9a6ff';
        c.lineWidth=(gLvl>=5?2.8:2.1)*(auraScale>1?1.6:1);
        c.beginPath();c.ellipse(aq.x,aq.y,rx,ry,0,0,TAU);c.stroke();
        c.restore();
      }
      const drawGradeArmor=(roofZ,halfW,frontX)=>{
        if(gLvl<2)return;
        const trimCol=gCol||'#5fe397';
        const darkMetal=gLvl>=5?'#232018':gLvl>=4?'#251b33':'#222c38';
        // T2+: Reinforced front bumper bullbar + grade-colored tactical side trim stripe
        this.line([SL(frontX,-halfW,15),SL(frontX,halfW,15)],'#12161d',6.2);
        this.line([SL(frontX,-halfW,15),SL(frontX,halfW,15)],trimCol,2.5);
        for(const side of [-1,1]){
          this.line([SL(-28,side*(halfW+.8),18),SL(24,side*(halfW+.8),18)],trimCol,gLvl>=4?3.2:2.2);
        }
        // T3+: Heavy bolted side armor skirts + flashing roof beacon!
        if(gLvl>=3){
          for(const side of [-1,1]){
            sBox(-26,22,side>0?halfW-1:-(halfW+3.5),side>0?halfW+3.5:-(halfW-1),10,20,darkMetal,'#13171e',trimCol);
          }
          const blink=Math.sin(time*(8+gLvl*2))>0;
          if(gLvl===3){
            const bq=this.at(...SL(0,0,roofZ+4));
            c.fillStyle=blink?'#7ad4ff':'#225882';
            c.beginPath();c.arc(bq.x,bq.y,3.6,0,TAU);c.fill();
          }
        }
        // T4+: Side steel spikes + twin flashing command lightbar!
        if(gLvl>=4){
          for(const side of [-1,1]){
            for(const sx of [-18,0,18]){
              this.line([SL(sx,side*(halfW+3),15),SL(sx+4,side*(halfW+11),14)],gLvl>=5?'#ffe27a':'#e5c4ff',2.6);
            }
          }
          const alt=Math.sin(time*14)>0;
          sBox(-4,6,-12,12,roofZ,roofZ+4.5,darkMetal,'#11131a',trimCol);
          const bL=this.at(...SL(1,-8,roofZ+5.5)),bR=this.at(...SL(1,8,roofZ+5.5));
          c.fillStyle=alt?trimCol:'#ff683b';c.beginPath();c.arc(bL.x,bL.y,gLvl>=5?4.2:3.6,0,TAU);c.fill();
          c.fillStyle=alt?'#fff2b2':trimCol;c.beginPath();c.arc(bR.x,bR.y,gLvl>=5?4.2:3.6,0,TAU);c.fill();
        }
        // T5 Legendary: Giant golden spiked war-ram plow + glowing crown plate!
        if(gLvl>=5){
          for(const sy of [-14,-7,0,7,14]){
            this.line([SL(frontX+1,sy,15),SL(frontX+13,sy*.9,13)],'#ffe680',3.0);
          }
          sBox(-14,14,-10,10,roofZ-1,roofZ+2.5,'#ffc64a','#8f6818','#fff6c8');
        }
      };
      const trTag=rd.trailer?.spec?.short?` · ${rd.trailer.spec.short}`:'';
      const gradePrefix=gs?`${gs.stars} [${gs.label}] `:'';
      const barW=48+gLvl*6,barH=4+gLvl*.5;
      const wSpin=(rd.odometer||time*140)*.09;
      const isMule=e.kind==='raider_mule',isTruck=e.kind==='raider_truck',isTank=e.kind==='raider_tank',isSquad=e.kind==='raider_squad';

      if(isMule){
        // PATTERN 1: Armored Loot Hauler Van — bulky, heavy gold-trimmed treasure truck fleeing from player!
        this.shadow(e.x,e.y,45*s,28*s,.56);
        for(const wx of [-26,-2,24]){
          for(const side of [-1,1]){
            const wq=this.at(...SL(wx,side*21,8.5));
            c.save();c.translate(wq.x,wq.y);
            c.fillStyle='#0e0d0c';c.strokeStyle=gCol||'#4c402c';c.lineWidth=1.4;
            c.beginPath();c.ellipse(0,0,8.2*s,6.4*s,0,0,TAU);c.fill();c.stroke();
            c.fillStyle=gCol||'#b8944a';c.beginPath();c.ellipse(0,0,3.2*s,2.4*s,0,0,TAU);c.fill();
            c.restore();
          }
        }
        const topC=hit?'#fff0c2':chilled?'#4f88a8':(gLvl>=5?'#8f7228':gLvl>=4?'#5a4270':'#78643c');
        const sideC=hit?'#d8bd80':chilled?'#2d5670':(gLvl>=5?'#4d3c14':gLvl>=4?'#312142':'#453820');
        sBox(-38,37,-19,19,8,20,topC,sideC,'#221b10');
        // High-capacity armored cargo box + forward cab
        sBox(-36,16,-18,18,20,38,gLvl>=5?'#a88836':gLvl>=4?'#6d4f8a':'#917a48',sideC,gCol||'#ffd24c');
        sBox(16,36,-16,16,20,34,topC,sideC,gCol||'#d9b45b');
        this.polygon([SL(36,-13,21),SL(36,13,21),SL(30,12,33),SL(30,-12,33)],'#1d303c',gCol||'#ffd24c',1.3);
        // Strapped high-value treasure crates on the roof rack!
        sBox(-30,-12,-12,12,38,46,'#ffd24c','#9c7420','#fff5c2');
        sBox(-9,10,-11,11,38,45,'#a868e8','#542d80','#e2c2ff');
        sBox(11,17,-9,9,34,43,'#2b3038','#181b20',gCol||'#ffd24c');
        drawGradeArmor(46,19,38);
        const roofQ=this.at(e.x,e.y,52*s),bodyQ=this.at(e.x,e.y,26*s);
        this.zombieAilments(e,roofQ,this.reducedMotion?0:time,bodyQ);
        const barQ=this.at(e.x,e.y,68*s);
        c.fillStyle='#1f190e';c.fillRect(barQ.x-barW/2,barQ.y,barW,barH);
        c.fillStyle=gCol||'#ffd24c';c.fillRect(barQ.x-barW/2,barQ.y,barW*Math.max(0,e.hp/Math.max(1,e.maxHp)),barH);
        this.deferText(tc=>{
          tc.save();tc.font=`800 ${gLvl>=4?11.5:10.5}px "Malgun Gothic", Arial, sans-serif`;tc.textAlign='center';
          tc.fillStyle=gCol||'#ffe680';tc.fillText(`${gradePrefix}수송 레이더${trTag}`,barQ.x,barQ.y-5);
          tc.restore();
        });
        return;
      }

      if(isTruck){
        // PATTERN 2a: GIGANTIC 5x COLOSSAL Lifted Hellfire Monster Truck (~4.8x base scale + blazing monster tires + V8 supercharger + razor ram!)
        const charging=rd.phase==='charge',winding=rd.phase==='windup';
        const ms=s*4.8;
        const ML=(lx,ly,lz=0)=>[e.x+(lx*ca-ly*sa)*ms,e.y+(lx*sa+ly*ca)*ms,lz*ms];
        const mBox=(x0,x1,y0,y1,z0,z1,topCol,sideCol,edgeCol)=>{
          const pts=[ML(x0,y0,0),ML(x1,y0,0),ML(x1,y1,0),ML(x0,y1,0)].map(p=>[p[0],p[1]]);
          this.prism(pts,z0*ms,z1*ms,topCol,sideCol,edgeCol);
        };
        this.shadow(e.x,e.y,52*ms,36*ms,.64);
        // 4 GIGANTIC deep-treaded offroad monster tires with glowing fiery hubs!
        for(const wx of [-24,24]){
          for(const side of [-1,1]){
            const wq=this.at(...ML(wx,side*25,13.5));
            c.save();c.translate(wq.x,wq.y);
            if(wx<0){
              c.fillStyle='rgba(255,102,24,.32)';
              c.beginPath();c.ellipse(0,8,17*ms,11*ms,0,0,TAU);c.fill();
            }
            c.fillStyle='#09080a';c.strokeStyle=charging?'#ff8c38':wx<0?'#ff5a22':(gCol||'#523a3a');c.lineWidth=4.5;
            c.beginPath();c.ellipse(0,0,14.8*ms,11.6*ms,0,0,TAU);c.fill();c.stroke();
            c.strokeStyle='#2c282b';c.lineWidth=3.2;
            c.beginPath();c.ellipse(0,0,11.2*ms,8.6*ms,0,0,TAU);c.stroke();
            c.fillStyle=gLvl>=5?'#d49c24':gLvl>=4?'#7d3cc4':'#b52822';
            c.beginPath();c.ellipse(0,0,6.0*ms,4.6*ms,0,0,TAU);c.fill();
            c.fillStyle='#ffe28c';c.fillRect(Math.cos(wSpin)*3.4*ms-4,Math.sin(wSpin)*2.4*ms-4,8,8);
            c.restore();
          }
        }
        // Heavy lifted twin coil-over suspension axles & struts
        for(const wx of [-22,22]){
          this.line([ML(wx,-23,13),ML(wx,23,13)],'#85909c',11);
          this.line([ML(wx,-16,13),ML(wx,-14,22)],'#ff8c32',6.5);
          this.line([ML(wx,16,13),ML(wx,14,22)],'#ff8c32',6.5);
        }
        const topC=hit?'#ffd0c4':chilled?'#4f88a8':(charging?'#d92d20':gLvl>=5?'#8f601a':gLvl>=4?'#642878':'#a62124');
        const sideC=hit?'#c9968a':chilled?'#2d5670':(gLvl>=5?'#4a2f0c':gLvl>=4?'#32123d':'#521014');
        mBox(-36,37,-19,19,20,33,topC,sideC,'#1c090b');
        mBox(-34,-14,-18,18,31,37,'#2c191a','#1a0d0e','#ff6e38');
        mBox(-14,17,-16,16,33,47,topC,sideC,gCol||'#ff7a3c');
        this.polygon([ML(17,-14,34),ML(17,14,34),ML(11,13,46),ML(11,-13,46)],'#182430',gCol||'#ff8c4c',2.8);
        // Exposed massive chrome V8 supercharger blower + roaring intake flames!
        mBox(19,32,-7,7,33,42,'#cfd8e2','#6b7885','#ff9838');
        const flH=3+Math.sin(time*26)*2.5;
        this.line([ML(23,0,42),ML(21,0,46+flH)],'#ff681c',14);
        this.line([ML(23,0,42),ML(22,0,44+flH*.7)],'#fff088',7);
        // Twin tall armored chrome exhaust stacks belching heat behind the cab!
        for(const side of [-1,1]){
          this.line([ML(-15,side*15,28),ML(-20,side*17,53)],'#cbd6e2',10);
          this.line([ML(-20,side*17,52),ML(-23,side*17,58+flH)],'#ff7024',11);
        }
        // Heavy roof roll cage + floodlights!
        this.line([ML(-12,-14,47),ML(12,-14,47),ML(12,14,47),ML(-12,14,47)],'#232830',7.5);
        for(const sy of [-8,0,8]){
          const fq=this.at(...ML(12,sy,49));
          c.fillStyle='#fff4b8';c.beginPath();c.arc(fq.x,fq.y,2.2*ms,0,TAU);c.fill();
        }
        // Colossal jagged molten-tipped steel razor-ram plow across the entire nose!
        this.line([ML(38,-23,23),ML(38,23,23)],'#1a1e26',18);
        this.line([ML(38,-23,23),ML(38,23,23)],gCol||'#e6edf5',7);
        for(const sy of [-19,-11,-4,4,11,19]){
          this.line([ML(38,sy,23),ML(52,sy*.92,20)],charging?'#fff082':'#ff8a3d',7.5);
        }
        const roofQ=this.at(e.x,e.y,55*ms),bodyQ=this.at(e.x,e.y,34*ms);
        this.zombieAilments(e,roofQ,this.reducedMotion?0:time,bodyQ);
        const barQ=this.at(e.x,e.y,50*ms),tBarW=barW+58;
        c.fillStyle='#1f1012';c.fillRect(barQ.x-tBarW/2,barQ.y,tBarW,barH+3.5);
        c.fillStyle=charging?'#ffe066':(gCol||'#ff5842');
        c.fillRect(barQ.x-tBarW/2,barQ.y,tBarW*Math.max(0,e.hp/Math.max(1,e.maxHp)),barH+3.5);
        this.deferText(tc=>{
          tc.save();tc.font=`900 ${gLvl>=4?14:13}px "Malgun Gothic", Arial, sans-serif`;tc.textAlign='center';
          tc.fillStyle=rd.lootState==='looting'?'#ffe066':charging||winding?'#ffe066':(gCol||'#ff8a75');
          const stTxt=rd.lootState==='looting'?`📦 ${gradePrefix}전리품 파밍 중!`:charging?`🔥 ${gradePrefix}화염 돌진 몬스터 트럭!`:winding?`⚠ ${gradePrefix}거대 돌진 준비`:`🔥 ${gradePrefix}초대형 몬스터 트럭${trTag}`;
          tc.fillText(stTxt,barQ.x,barQ.y-7);
          tc.restore();
        });
        return;
      }

      if(isTank){
        // PATTERN 2b: GIGANTIC 3x COLOSSAL Heavy Main Battle Tank (3.0x base scale + ERA armor + twin fuel drums + long 120mm cannon!)
        const aiming=rd.phase==='aim',locked=!!rd.lock;
        const ts=s*3.0;
        const TL=(lx,ly,lz=0)=>[e.x+(lx*ca-ly*sa)*ts,e.y+(lx*sa+ly*ca)*ts,lz*ts];
        const tBox=(x0,x1,y0,y1,z0,z1,topCol,sideCol,edgeCol)=>{
          const pts=[TL(x0,y0,0),TL(x1,y0,0),TL(x1,y1,0),TL(x0,y1,0)].map(p=>[p[0],p[1]]);
          this.prism(pts,z0*ts,z1*ts,topCol,sideCol,edgeCol);
        };
        this.shadow(e.x,e.y,58*ts,39*ts,.66);
        for(const side of [-1,1]){
          tBox(-42,42,side>0?16:-28,side>0?28:-16,2,18,'#2c3238','#15181c',gCol||'#64707d');
          tBox(-38,38,side>0?25:-29,side>0?29:-25,11,20,'#3e474f','#1f252b',gCol||'#8a97a3');
          for(const rx of [-32,-20,-8,4,16,28]){
            const wq=this.at(...TL(rx,side*23,8));
            c.fillStyle=gCol||'#5a6672';c.beginPath();c.arc(wq.x,wq.y,3.8*ts,0,TAU);c.fill();
            c.fillStyle='#191d22';c.beginPath();c.arc(wq.x,wq.y,1.6*ts,0,TAU);c.fill();
          }
        }
        const topC=hit?'#f7dcc4':chilled?'#4f88a8':(gLvl>=5?'#635530':gLvl>=4?'#4d3d66':'#526068');
        const sideC=hit?'#c9a68a':chilled?'#2d5670':(gLvl>=5?'#362d16':gLvl>=4?'#2a203b':'#2b343a');
        tBox(-39,41,-19,19,9,27,topC,sideC,'#14181c');
        for(const sy of [-13,-4,4,13]){
          tBox(34,43,sy-3.5,sy+3.5,14,25,'#3c464d','#1f252a',gCol||'#ff9238');
        }
        tBox(-37,-18,-15,15,27,31,'#343d42','#1e2428',gCol||'#7d8b96');
        tBox(-44,-37,-14,-2,15,24,'#7a3e28','#421f14','#d4925c');
        tBox(-44,-37,2,14,15,24,'#7a3e28','#421f14','#d4925c');
        const ta=rd.turret??e.angle,ct=Math.cos(ta),st=Math.sin(ta);
        const LT=(lx,ly,lz)=>[e.x+(lx*ct-ly*st)*ts,e.y+(lx*st+ly*ct)*ts,lz*ts];
        const tPts=[LT(-22,-16,0),LT(19,-14,0),LT(22,-8,0),LT(22,8,0),LT(19,14,0),LT(-22,16,0)].map(p=>[p[0],p[1]]);
        this.prism(tPts,27*ts,43*ts,hit?'#ffe4c8':(gLvl>=5?'#856f38':gLvl>=4?'#654f85':'#687780'),sideC,aiming?'#ffae42':(gCol||'#a2b2bd'));
        const cup=[LT(-12,-9,0),LT(-2,-9,0),LT(-2,-1,0),LT(-12,-1,0)].map(p=>[p[0],p[1]]);
        this.prism(cup,43*ts,48*ts,'#4a565e','#283036',gCol||'#c0ced8');
        this.line([LT(16,8,37),LT(38,8,37)],'#1a2026',4.2*ts);
        const rec=(rd.recoil||0)*14;
        const bStart=LT(18-rec,0,37),bEnd=LT(68-rec,0,37);
        this.line([bStart,bEnd],'#12161a',11.2*ts);
        this.line([bStart,bEnd],'#94a4b0',5.6*ts);
        this.line([LT(34-rec,0,37),LT(46-rec,0,37)],'#3b444c',13.5*ts);
        this.line([LT(60-rec,0,37),LT(70-rec,0,37)],aiming?'#ffae38':(gCol||'#ff9238'),9.2*ts);
        if((rd.muzzle||0)>0){
          this.line([bEnd,LT(102,0,37)],'#ff7e24',24);
          this.line([bEnd,LT(88,0,37)],'#fff6cc',11);
        }
        const roofQ=this.at(e.x,e.y,54*ts),bodyQ=this.at(e.x,e.y,30*ts);
        this.zombieAilments(e,roofQ,this.reducedMotion?0:time,bodyQ);
        const barQ=this.at(e.x,e.y,50*ts),tBarW=barW+46;
        c.fillStyle='#1a1410';c.fillRect(barQ.x-tBarW/2,barQ.y,tBarW,barH+3);
        c.fillStyle=locked?'#ff3b1e':(gCol||'#ff9238');
        c.fillRect(barQ.x-tBarW/2,barQ.y,tBarW*Math.max(0,e.hp/Math.max(1,e.maxHp)),barH+3);
        this.deferText(tc=>{
          tc.save();tc.font=`900 ${gLvl>=4?13.5:12.5}px "Malgun Gothic", Arial, sans-serif`;tc.textAlign='center';
          tc.fillStyle=rd.lootState==='looting'?'#ffe066':locked?'#ff8266':(gCol||'#ffc078');
          const stTxt=rd.lootState==='looting'?`📦 ${gradePrefix}전리품 파밍 중!`:locked?`🔴 ${gradePrefix}초중전차 포격!`:aiming?`🎯 ${gradePrefix}초중전차 조준`:`🛡 ${gradePrefix}초중전차${trTag}`;
          tc.fillText(stTxt,barQ.x,barQ.y-7);
          tc.restore();
        });
        return;
      }

      if(isSquad){
        // PATTERN 4: Raider Squad (3-Vehicle Allied Assault Team) — crimson-obsidian war guntruck with squad pennant!
        this.shadow(e.x,e.y,40*s,25*s,.56);
        for(const wx of [-22,21]){
          for(const side of [-1,1]){
            const wq=this.at(...SL(wx,side*20,8.5));
            c.save();c.translate(wq.x,wq.y);
            c.fillStyle='#0c0c0f';c.strokeStyle='#ff4c70';c.lineWidth=1.5;
            c.beginPath();c.ellipse(0,0,8.2*s,6.4*s,0,0,TAU);c.fill();c.stroke();
            c.fillStyle='#b8324c';c.beginPath();c.ellipse(0,0,3.2*s,2.5*s,0,0,TAU);c.fill();
            c.restore();
          }
        }
        const isLead=rd.squadRole==='leader';
        const topHull=hit?'#ffd8e0':chilled?'#4f88a8':(isLead?'#5a2030':'#3b242c');
        const sideHull=hit?'#c99ca8':chilled?'#2d5670':'#201218';
        sBox(-33,33,-17,17,7,19,topHull,sideHull,'#12080c');
        sBox(10,34,-14,14,19,23,topHull,sideHull,'#ff4c70');
        sBox(-9,13,-14,14,19,32,topHull,sideHull,isLead?'#ffd25c':'#ff5c7c');
        this.polygon([SL(13,-12,20),SL(13,12,20),SL(9,11,31),SL(9,-11,31)],'#261822','#ff6685',1.3);
        // Crimson-gold tactical war stripe + squad antenna pennant!
        for(const side of [-1,1])this.line([SL(-28,side*17.5,16),SL(28,side*17.5,16)],isLead?'#ffd25c':'#ff4c70',2.8);
        this.line([SL(-28,-12,20),SL(-32,-12,48)],'#cfd8e2',2.0);
        this.polygon([SL(-32,-12,48),SL(-46,-12,44),SL(-32,-12,39)],isLead?'#ffd25c':'#ff4c70','#1a0c10',1);
        drawGradeArmor(32,17,35);
        const ta=rd.turret??e.angle,ct=Math.cos(ta),st=Math.sin(ta);
        const tBase=[e.x+ca*2*s,e.y+sa*2*s,34*s];
        const tHead=this.at(tBase[0]-ct*5,tBase[1]-st*5,43*s);
        c.fillStyle='#1f1016';c.strokeStyle='#ff4c70';c.lineWidth=1.5;
        c.beginPath();c.arc(tHead.x,tHead.y,5.2*s,0,TAU);c.fill();c.stroke();
        const gunStart=[tBase[0]+ct*2,tBase[1]+st*2,38*s];
        const gunTip=[tBase[0]+ct*27*s,tBase[1]+st*27*s,38*s];
        this.line([gunStart,gunTip],'#140d10',5.4);
        this.line([gunStart,gunTip],'#e6cfd4',2.3);
        if((rd.muzzle||0)>0){
          this.line([gunTip,[tBase[0]+ct*44*s,tBase[1]+st*44*s,38*s]],'#ff5e7e',6.8);
          this.line([gunTip,[tBase[0]+ct*36*s,tBase[1]+st*36*s,38*s]],'#ffffff',2.8);
        }
        const roofQ=this.at(e.x,e.y,47*s),bodyQ=this.at(e.x,e.y,25*s);
        this.zombieAilments(e,roofQ,this.reducedMotion?0:time,bodyQ);
        const barQ=this.at(e.x,e.y,60*s);
        c.fillStyle='#210f14';c.fillRect(barQ.x-barW/2,barQ.y,barW,barH);
        c.fillStyle=isLead?'#ffd25c':'#ff4c70';c.fillRect(barQ.x-barW/2,barQ.y,barW*Math.max(0,e.hp/Math.max(1,e.maxHp)),barH);
        const sqTag=rd.squadId?`#${rd.squadId}`:'';
        this.deferText(tc=>{
          tc.save();tc.font=`800 ${gLvl>=4?11:10}px "Malgun Gothic", Arial, sans-serif`;tc.textAlign='center';
          tc.fillStyle=isLead?'#ffe084':'#ff7894';
          tc.fillText(`⚔ ${gradePrefix}스쿼드${sqTag}${isLead?' 대장':''}${trTag}`,barQ.x,barQ.y-4);
          tc.restore();
        });
        return;
      }

      // PATTERN 3: Zombie-Hunting Scavenger Raider — teal-steel wasteland pickup visibly carrying cargo & towing trailer!
      this.shadow(e.x,e.y,38*s,24*s,.54);
      for(const wx of [-21,20]){
        for(const side of [-1,1]){
          const wq=this.at(...SL(wx,side*19,8));
          c.save();c.translate(wq.x,wq.y);
          c.fillStyle='#0e1012';c.strokeStyle=gCol||'#344a48';c.lineWidth=1.4;
          c.beginPath();c.ellipse(0,0,7.8*s,6.2*s,0,0,TAU);c.fill();c.stroke();
          c.fillStyle=gCol||'#4e8c82';c.beginPath();c.ellipse(0,0,3.2*s,2.5*s,0,0,TAU);c.fill();
          c.fillStyle='#d0fff5';c.fillRect(Math.cos(wSpin)*1.8-1,Math.sin(wSpin)*1.3-1,2,2);
          c.restore();
        }
      }
      const topHull=hit?'#d8fff6':chilled?'#4f88a8':(gLvl>=5?'#7a6328':gLvl>=4?'#4d3666':gLvl>=3?'#2d4f6e':'#2f635e');
      const sideHull=hit?'#9cd4c8':chilled?'#2d5670':(gLvl>=5?'#423414':gLvl>=4?'#291a38':gLvl>=3?'#192f42':'#1a3836');
      sBox(-32,31,-16,16,7,18,topHull,sideHull,'#102120');
      sBox(10,33,-13,13,18,22,topHull,sideHull,gCol||'#58d6b8');
      sBox(-8,12,-14,14,18,31,topHull,sideHull,gCol||'#70ebd0');
      this.polygon([SL(12,-12,19),SL(12,12,19),SL(8,11,30),SL(8,-11,30)],'#182d36',gCol||'#58d6b8',1.2);
      // Visible packed cargo crates in the rear pickup bed proportional to carried weight!
      const kg=rd.cargoKg||0;
      const bedH=Math.min(34,21+kg*.12);
      sBox(-30,-10,-12,12,18,bedH,'#8c734b','#57452c',gCol||'#d4ba88');
      drawGradeArmor(31,16,34);
      // Roof gunner + MG
      const ta=rd.turret??e.angle,ct=Math.cos(ta),st=Math.sin(ta);
      const tBase=[e.x+ca*2*s,e.y+sa*2*s,33*s];
      const tHead=this.at(tBase[0]-ct*5,tBase[1]-st*5,42*s);
      c.fillStyle='#132224';c.strokeStyle=gCol||'#58d6b8';c.lineWidth=1.4;
      c.beginPath();c.arc(tHead.x,tHead.y,5*s,0,TAU);c.fill();c.stroke();
      const gunStart=[tBase[0]+ct*2,tBase[1]+st*2,37*s];
      const gunTip=[tBase[0]+ct*26*s,tBase[1]+st*26*s,37*s];
      this.line([gunStart,gunTip],'#11191a',5.2);
      this.line([gunStart,gunTip],'#c8deda',2.2);
      if((rd.muzzle||0)>0){
        this.line([gunTip,[tBase[0]+ct*42*s,tBase[1]+st*42*s,37*s]],gCol||'#7ef5d8',6.4);
        this.line([gunTip,[tBase[0]+ct*35*s,tBase[1]+st*35*s,37*s]],'#ffffff',2.6);
      }
      const roofQ=this.at(e.x,e.y,45*s),bodyQ=this.at(e.x,e.y,24*s);
      this.zombieAilments(e,roofQ,this.reducedMotion?0:time,bodyQ);
      const barQ=this.at(e.x,e.y,58*s);
      c.fillStyle='#101d1c';c.fillRect(barQ.x-barW/2,barQ.y,barW,barH);
      c.fillStyle=gCol||'#58d6b8';c.fillRect(barQ.x-barW/2,barQ.y,barW*Math.max(0,e.hp/Math.max(1,e.maxHp)),barH);
      this.deferText(tc=>{
        tc.save();tc.font=`800 ${gLvl>=4?11:10}px "Malgun Gothic", Arial, sans-serif`;tc.textAlign='center';
        tc.fillStyle=gCol||'#8ff5de';tc.fillText(`${gradePrefix}사냥 레이더${trTag}`,barQ.x,barQ.y-4);
        tc.restore();
      });
    }
    friendlyRescueVehicle(rv,time){
      const c=this.ctx,ca=Math.cos(rv.angle),sa=Math.sin(rv.angle);
      const L=(lx,ly,lz=0)=>[rv.x+lx*ca-ly*sa,rv.y+lx*sa+ly*ca,lz];
      const box=(x0,x1,y0,y1,z0,z1,topCol,sideCol,edgeCol)=>{
        const pts=[L(x0,y0,0),L(x1,y0,0),L(x1,y1,0),L(x0,y1,0)].map(p=>[p[0],p[1]]);
        this.prism(pts,z0,z1,topCol,sideCol,edgeCol);
      };
      const wSpin=(rv.odometer||0)*.08;
      this.shadow(rv.x,rv.y,56,34,.56);
      // 6x6 Heavy Allied Armored Rescue Carrier wheels
      for(const wx of [-33,-2,29]){
        for(const side of [-1,1]){
          const wq=this.at(...L(wx,side*26,9.5));
          c.save();c.translate(wq.x,wq.y);
          c.fillStyle='#10161c';c.strokeStyle='#435461';c.lineWidth=1.5;
          c.beginPath();c.ellipse(0,0,9.2,7.2,0,0,TAU);c.fill();c.stroke();
          c.fillStyle='#88a8b5';c.beginPath();c.ellipse(0,0,3.8,2.9,0,0,TAU);c.fill();
          c.fillStyle='#d8fff0';c.fillRect(Math.cos(wSpin)*2.2-1,Math.sin(wSpin)*1.5-1,2,2);
          c.restore();
        }
      }
      // Reinforced armored hull (tactical slate + clean rescue white + emerald livery)
      box(-48,47,-23,23,9,24,'#4d646b','#2a393f','#8db0b8');
      // Armored front engine hood & bullbar
      box(22,49,-20,20,24,29,'#c2d6dc','#6e8991','#52ffa8');
      this.line([L(50,-22,15),L(50,22,15)],'#202b30',6.5);
      this.line([L(50,-22,15),L(50,22,15)],'#b5ccd4',2.6);
      // Tall troop transport / medical rescue bay + armored cab
      box(-45,24,-21,21,24,44,'#e4f0f4','#7e9aa3','#52ffa8');
      // Emerald rescue stripe along both sides
      for(const side of [-1,1]){
        this.line([L(-43,side*21.6,31),L(22,side*21.6,31)],'#52ffa8',4.2);
      }
      // Armored panoramic cab windshield
      this.polygon([L(24,-18,26),L(24,18,26),L(19,17,41),L(19,-17,41)],'#1a3f4e','#8ee8ff',1.4);
      // Roof Allied Rescue emblem (emerald cross + chevrons) & emergency lightbar
      this.line([L(-24,0,45),L(-6,0,45)],'#52ffa8',5.2);
      this.line([L(-15,-9,45),L(-15,9,45)],'#52ffa8',5.2);
      box(10,18,-15,15,44,48,'#243238','#152024','#64d2ff');
      const alt=Math.sin((this.idleTime||time)*16)>0;
      const bL=this.at(...L(14,-10,48)),bR=this.at(...L(14,10,48));
      c.fillStyle=alt?'#52ffa8':'#1d5940';c.beginPath();c.arc(bL.x,bL.y,3.8,0,TAU);c.fill();
      c.fillStyle=alt?'#1e4d66':'#64d2ff';c.beginPath();c.arc(bR.x,bR.y,3.8,0,TAU);c.fill();
      // Bright twin headlights & rear amber-red convoy tail lamps
      for(const side of [-1,1]){
        const hq=this.at(...L(49,side*15,19));
        c.fillStyle='#ffffff';c.beginPath();c.arc(hq.x,hq.y,3.2,0,TAU);c.fill();
        const tq=this.at(...L(-48,side*16,20));
        c.fillStyle='#ff5268';c.fillRect(tq.x-2.4,tq.y-1.8,4.8,3.6);
      }
      if(this.state!=='ended'){
        const lq=this.at(rv.x,rv.y,68);
        this.deferText(tc=>{
          tc.save();tc.font='800 12px "Malgun Gothic", Arial, sans-serif';tc.textAlign='center';
          const lbl='★ 아군 구조 호송차';
          const tw=tc.measureText(lbl).width+16;
          tc.fillStyle='rgba(8,38,26,.92)';tc.strokeStyle='#52ffa8';tc.lineWidth=1.6;
          tc.fillRect(lq.x-tw/2,lq.y-15,tw,21);tc.strokeRect(lq.x-tw/2,lq.y-15,tw,21);
          tc.fillStyle='#96ffd0';tc.fillText(lbl,lq.x,lq.y);
          tc.restore();
        });
      }
    }
    fleshWallEnemy(e,time){
      const c=this.ctx,w=e.wall;
      if(!w)return;
      const now=this.vehicleState?.time||time;
      const ax=Math.cos(w.axisAngle),ay=Math.sin(w.axisAngle);
      const fx=Math.cos(w.facingAngle),fy=Math.sin(w.facingAngle);
      const halfSpan=w.halfSpan||225,depth=36;
      const L=(along,front,z=0)=>[e.x+ax*along+fx*front,e.y+ay*along+fy*front,z];
      const stunned=now<(w.stunUntil||0),charging=w.phase==='charge',regen=!!w.regenerating;

      // 1) Draw active telegraphed acid mortar landing circles!
      for(const pool of w.mortarPools||[]){
        const prog=Math.min(1,pool.t/pool.delay);
        const pq=this.at(pool.x,pool.y,2);
        c.save();
        c.fillStyle=`rgba(168,255,66,${(.14+.16*prog).toFixed(3)})`;
        c.strokeStyle=prog>.72?'#ff4268':'#a8ff42';c.lineWidth=2.2;
        c.beginPath();c.ellipse(pq.x,pq.y,pool.r*.95,pool.r*.56,0,0,TAU);c.fill();c.stroke();
        c.fillStyle='rgba(255,66,104,.28)';
        c.beginPath();c.ellipse(pq.x,pq.y,pool.r*.95*prog,pool.r*.56*prog,0,0,TAU);c.fill();
        c.restore();
      }

      // 2) Grotesque organic ground shadow & bio-ooze tendrils
      this.polygon([L(-halfSpan-18,-depth-16,1),L(halfSpan+18,-depth-16,1),L(halfSpan+18,depth+22,1),L(-halfSpan-18,depth+22,1)],'rgba(32,8,16,.66)');
      // Pulsing flesh rampart body segments across the entire exit corridor!
      const hitFlash=e.hit>0;
      const bodyTop=hitFlash?'#c25870':regen?'#4d7858':'#5c1f30';
      const bodySide=hitFlash?'#8a3248':regen?'#2b4a36':'#38101c';
      const veinCol=stunned?'#7ce8ff':regen?'#66ff9e':charging?'#c8ff52':'#ff3b6b';
      const segs=7,segW=(halfSpan*2)/segs;
      for(let i=0;i<segs;i++){
        const a0=-halfSpan+i*segW,a1=a0+segW+4;
        const bulge=Math.sin(time*3.2+i*1.15)*4;
        const sh=54+(i%2===0?14:4)+Math.sin(time*2.6+i)*3;
        this.prism([L(a0,-depth*.75,0).slice(0,2),L(a1,-depth*.75,0).slice(0,2),L(a1,depth*.85+bulge,0).slice(0,2),L(a0,depth*.85+bulge,0).slice(0,2)],0,sh,bodyTop,bodySide,veinCol);
        // Embedded fused zombie torso, skull & writhing clawed arms along the living wall!
        const midA=(a0+a1)*.5;
        const reach=Math.sin(time*5.2+i*1.7)*7;
        const headQ=this.at(...L(midA,depth*.55,sh+10));
        c.fillStyle=hitFlash?'#ffd8e0':'#160b10';
        c.strokeStyle=veinCol;c.lineWidth=1.6;
        c.beginPath();c.arc(headQ.x,headQ.y,7.2,0,TAU);c.fill();c.stroke();
        // Glowing infected eyes
        c.fillStyle=stunned?'#8ef5ff':charging?'#e4ff66':'#ff3658';
        c.fillRect(headQ.x-3,headQ.y-1.5,2.2,2.2);c.fillRect(headQ.x+1,headQ.y-1.5,2.2,2.2);
        // Reaching zombie arms protruding forward from the wall
        this.line([L(midA-10,depth*.5,sh*.75),L(midA-14,depth+14+reach,sh*.65)],'#240c14',4.2);
        this.line([L(midA-10,depth*.5,sh*.75),L(midA-14,depth+14+reach,sh*.65)],'#a64a5e',1.6);
        this.line([L(midA+10,depth*.5,sh*.75),L(midA+14,depth+16-reach,sh*.62)],'#240c14',4.2);
        this.line([L(midA+10,depth*.5,sh*.75),L(midA+14,depth+16-reach,sh*.62)],'#a64a5e',1.6);
      }
      // 5 glowing acid-spitter bio-maws along wall front (flare bright lime while charging ranged volley!)
      for(const off of [-165,-82,0,82,165]){
        const mq=this.at(...L(off,depth*.95,38));
        const rMaw=charging?8.5+Math.sin(time*28)*2.2:5.5;
        c.save();
        c.fillStyle=stunned?'#5cb2ff':charging?'#c4ff4d':'#82ff4a';
        c.globalAlpha=charging?.95:.65;
        c.beginPath();c.arc(mq.x,mq.y,rMaw,0,TAU);c.fill();
        c.fillStyle='#ffffff';c.beginPath();c.arc(mq.x,mq.y,rMaw*.42,0,TAU);c.fill();
        c.restore();
      }

      // 3) Dedicated Segmented Boss HP Bar & 30s Regeneration Countdown HUD!
      const hq=this.at(e.x,e.y,112);
      const ratio=Math.max(0,Math.min(1,e.hp/Math.max(1,e.maxHp)));
      const idleSec=w.lastDamagedAt>=0?Math.max(0,now-w.lastDamagedAt):0;
      const remainRegen=Math.max(0,Math.ceil(30-idleSec));
      this.deferText(tc=>{
        tc.save();tc.textAlign='center';
        const bw=210,bh=10;
        tc.fillStyle='rgba(14,10,18,.92)';tc.strokeStyle=regen?'#5fe397':stunned?'#67c8e6':'#ff4268';tc.lineWidth=1.6;
        tc.fillRect(hq.x-bw/2-8,hq.y-30,bw+16,52);tc.strokeRect(hq.x-bw/2-8,hq.y-30,bw+16,52);
        tc.font='800 12px "Malgun Gothic", Arial, sans-serif';
        tc.fillStyle='#ff8fa6';
        tc.fillText(`☠ 살점 장벽 · ${Math.ceil(e.hp).toLocaleString()} / ${e.maxHp.toLocaleString()}`,hq.x,hq.y-14);
        tc.fillStyle='#1b1219';tc.fillRect(hq.x-bw/2,hq.y-6,bw,bh);
        tc.fillStyle=regen?'#5fe397':'#ff3b60';tc.fillRect(hq.x-bw/2,hq.y-6,bw*ratio,bh);
        tc.font='700 10px "Malgun Gothic", Arial, sans-serif';
        const sub=stunned?`⚡ EMP 원거리 마비 (${Math.ceil(w.stunUntil-now)}초)`
          :regen?'✚ 30초 미피격 · 체력 생체 재생 중!'
          :(e.hp<e.maxHp&&w.lastDamagedAt>=0)?`체력 재생까지 ${remainRegen}초 · 폭탄·화염·EMP·공습 특효`
          :'화력 돌파 또는 소모품(폭탄·화염·EMP·공습) 총동원';
        tc.fillStyle=stunned?'#8ce9ff':regen?'#7dffb2':'#ffd98a';
        tc.fillText(sub,hq.x,hq.y+16);
        tc.restore();
      });
    }
    _advanceMarineGait(e,time,targetFreq,speedFactor){
      const dt=(e._gaitTime!==undefined&&time>=e._gaitTime&&time-e._gaitTime<0.35)?(time-e._gaitTime):0.016;
      e._gaitTime=time;
      if(e._gaitPhase===undefined){
        e._gaitPhase=(e.phase||0);
        e._gaitFreq=targetFreq;
        e._moveBlend=speedFactor;
      }
      const sm=Math.min(1,dt*6.2);
      e._gaitFreq+=(targetFreq-e._gaitFreq)*sm;
      e._moveBlend+=(speedFactor-e._moveBlend)*Math.min(1,dt*5.0);
      if(!this.reducedMotion)e._gaitPhase+=dt*e._gaitFreq;
      return {phase:e._gaitPhase,blend:e._moveBlend,dt};
    }
    _bioStep(phase){
      // Asymmetric Biomechanical Gait: 62% firm ground push stance + 38% smooth arched swing lift with trailing claw drag!
      const u=((phase/TAU)%1+1)%1;
      const stance=0.62;
      if(u<stance){
        const t=u/stance;
        return {swing:1-2*t,lift:0,drag:Math.sin(t*Math.PI)*0.22,planted:true};
      }
      const t=(u-stance)/(1-stance);
      const st=t*t*(3-2*t);
      return {swing:-1+2*st,lift:Math.pow(Math.sin(t*Math.PI),1.32),drag:-Math.sin(t*Math.PI)*0.90,planted:false};
    }
    seaSharkBoss(e,time){
      // Colossal Tangled-Fish Colony Shark ('심해 군체 상어') —
      // Overhauled with Bloodborne 'The One Reborn'-inspired grotesque multi-jointed corpse/bone tripod legs,
      // dangling weeping pale human arms off joints, withered belly legs, AND fluid continuous biomechanical gait!
      const c=this.ctx,s=e.r/46,cos=Math.cos(e.angle),sin=Math.sin(e.angle);
      const phase=e.finale?.phase||'pursuit';
      const up=e.z||0,spd=Math.hypot(e.vx||0,e.vy||0),moving=spd>5,charged=phase==='charge',howling=phase==='howl';
      const windup=phase==='windup',recovering=phase==='recovery';
      const tAnim=this.reducedMotion?0:time;

      // Smoothly integrated continuous gait (ZERO snapping/stiff phase jumps when switching idle <-> walk <-> charge!)
      const targetFreq=charged?9.8:moving?Math.min(7.4,3.4+spd*0.022):1.55;
      const targetBlend=charged?1.32:moving?Math.min(1.08,0.42+spd*0.0045):0.12;
      const gait=this._advanceMarineGait(e,tAnim,targetFreq,targetBlend);
      const ph=gait.phase,mb=gait.blend;

      // 3-Legged Tripod Asymmetric Biomechanical Steps (120 degrees apart!)
      const stL=this._bioStep(ph);
      const stR=this._bioStep(ph+TAU/3);
      const stB=this._bioStep(ph+TAU*2/3);

      // Organic Heavy Weight-Shift: torso sways toward planted leg & heaves smoothly on each heavy footfall!
      const swayY=(stR.lift-stL.lift)*3.8*mb;
      const heaveZ=((stL.lift+stR.lift+stB.lift)*1.5-1.4)*mb+Math.sin(tAnim*2.4)*1.5;
      const tailWag=Math.sin(ph*0.72)*(4.5+9.5*mb);
      const wriggle=Math.sin(tAnim*(howling?10.5:5.2));
      const crouch=(windup?11:recovering?6:charged?4:0)-heaveZ;
      const liftHead=howling?25:windup?-7:charged?-5:0;

      const hit=e.hit>0,slowTint=e.slow>0;
      const darkOutline='#0d0509';
      const edgeCol=hit?'#fff2e8':slowTint?'#9be8ff':'#ffa2b0';
      const fleshCore=hit?'#5e2430':slowTint?'#1c4f73':'#12060b';
      const seamCol=hit?'#ffccd6':slowTint?'#5ec6e8':'#9c324c';
      const boneCol=hit?'#ffffff':slowTint?'#c6f2ff':'#e8bec8';
      const eyeCol=slowTint?'#aef4ff':'#ff2e55';

      // Body-shifted coordinate transform vs ground-referenced leg transform (feet plant cleanly without sliding with torso sway!)
      const Lg=(lx,ly,lz)=>[e.x+(lx*cos-ly*sin)*s,e.y+(lx*sin+ly*cos)*s,Math.max(0,lz*s)+up];
      const L=(lx,ly,lz)=>[e.x+(lx*cos-(ly+swayY)*sin)*s,e.y+(lx*sin+(ly+swayY)*cos)*s,Math.max(0,(lz-crouch)*s)+up];
      const P=(lx,ly,lz)=>this.at(...L(lx,ly,lz));

      c.save();c.lineCap='round';c.lineJoin='round';
      const shSc=Math.max(.42,1-up/340);
      this.shadow(e.x,e.y,72*s*shSc,48*s*shSc,.66*shSc);

      if(e.leash&&!e.leash.aggro){
        const gVeh=this.vehicleState;
        const dP=gVeh?Math.hypot(gVeh.x-e.x,gVeh.y-e.y):9999;
        if(dP<e.leash.sightRange+520){
          this.floor(fc=>{
            fc.save();
            fc.strokeStyle='rgba(255,162,176,.46)';
            fc.lineWidth=2.6;
            fc.setLineDash([14,10]);
            fc.beginPath();fc.arc(e.x,e.y,e.leash.sightRange,0,TAU);fc.stroke();
            fc.setLineDash([]);
            fc.restore();
          });
        }
      }

      // 1) THREE BLOODBORNE 'THE ONE REBORN' GROTESQUE AMALGAM TRIPOD LEGS:
      //    4-Segment Ossified Corpse-Bone Limbs (Gnarled Hip Lump -> Inverted Bony Knee -> Bowed Tibia -> Splayed 5-Digit Grasping Hand-Claw)
      //    + Limp Weeping Corpse Arms dangling organically from knees & hips + 4 Withered Belly Legs!
      const stepAmp=15.5*mb,liftAmp=14.5*mb;
      const buildRebornLeg=(hipPt,sideY,baseX,baseY,st,seedSign,isRear)=>{
        const fx=baseX+st.swing*stepAmp*(isRear?0.85:1.0);
        const fy=baseY+(isRear?tailWag*0.35:sideY*st.lift*3.2);
        const fz=1.5+st.lift*liftAmp;
        // High inverted grotesque arachnid/corpse knee that arches smoothly upward when lifted!
        const kx=(hipPt[0]+fx)*0.5+(isRear?-8:6)+st.swing*stepAmp*0.32;
        const ky=(hipPt[1]+fy)*0.5+(isRear?tailWag*0.20:sideY*12.5);
        const kz=37+st.lift*13.5-crouch*0.4;
        // Crooked mid-shin bone bend with natural trailing ankle lag!
        const ax=fx-st.drag*4.8+(isRear?4:-4);
        const ay=fy+(isRear?0:sideY*3.2);
        const az=13+st.lift*9.5;

        const pHip=L(hipPt[0],hipPt[1],hipPt[2]);
        const pKnee=Lg(kx,ky,kz);
        const pAnk=Lg(ax,ay,az);
        const pFoot=Lg(fx,fy,fz);
        const spread=st.planted?1.15:0.72; // Grasping corpse-fingers splay wide on touchdown, curl inward during swing!
        const curlZ=st.planted?0.4:(st.lift*6.5);
        // 5 Splayed Grasping Pale Corpse-Hand Talons!
        const digits=isRear?[
          [pFoot,Lg(fx-13*spread,fy-14*spread,curlZ)],
          [pFoot,Lg(fx-16*spread,fy-6*spread,curlZ)],
          [pFoot,Lg(fx-17*spread,fy,curlZ)],
          [pFoot,Lg(fx-16*spread,fy+6*spread,curlZ)],
          [pFoot,Lg(fx-13*spread,fy+14*spread,curlZ)]
        ]:[
          [pFoot,Lg(fx+14*spread,fy+sideY*4*spread,curlZ)],
          [pFoot,Lg(fx+11*spread,fy+sideY*12*spread,curlZ)],
          [pFoot,Lg(fx+4*spread,fy+sideY*16*spread,curlZ)],
          [pFoot,Lg(fx-4*spread,fy+sideY*14*spread,curlZ)],
          [pFoot,Lg(fx-10*spread,fy+sideY*8*spread,curlZ)]
        ];
        // Weeping limp human corpse arms dangling from knee & upper thigh (lagging smoothly with swing motion!)
        const pend=Math.sin(tAnim*3.4+seedSign*2.1)*3.6-st.swing*5.2;
        const pend2=Math.cos(tAnim*2.9+seedSign*1.3)*3.0-st.drag*4.5;
        const danglingArms=[
          [pKnee,Lg(kx+pend*0.55,ky+sideY*5.5,Math.max(4,kz-14)),Lg(kx+pend,ky+sideY*7.2,Math.max(2,kz-25))],
          [pKnee,Lg(kx-4+pend2*0.6,ky+sideY*2.5,Math.max(4,kz-12)),Lg(kx-6+pend2,ky+sideY*4.0,Math.max(2,kz-22))],
          [pAnk,Lg(ax+pend2*0.5,ay+sideY*5.0,Math.max(2,az-7)),Lg(ax+pend2*0.9,ay+sideY*6.5,Math.max(1,az-12))]
        ];
        // Gnarled bone-spur protrusions jutting out of the inverted knee joint + fleshy fin membrane web
        const boneSpurs=[
          [pKnee,Lg(kx+(isRear?-7:7),ky+(isRear?-6:sideY*8),kz+9)],
          [pKnee,Lg(kx+(isRear?-10:2),ky+(isRear?6:sideY*5),kz+6)]
        ];
        const finWeb=[pHip,L(hipPt[0]-16,hipPt[1]+(isRear?0:sideY*15),hipPt[2]-4),pKnee];
        const kneeSkull=Lg(kx+(isRear?-2:2),ky+(isRear?0:sideY*2.5),kz+2.5);
        return {stalk:[pHip,pKnee,pAnk,pFoot],digits,danglingArms,boneSpurs,finWeb,kneeSkull,pHip,pKnee,pAnk,pFoot};
      };

      const tripodLegs=[
        buildRebornLeg([16,-16,39],-1,32,-46,stL,-1,false),
        buildRebornLeg([16,16,39],1,32,46,stR,1,false),
        buildRebornLeg([-20,tailWag*0.16,35],0,-36,0,stB,2.4,true)
      ];

      // 4 Withered Dead Corpse-Legs hanging & twitching beneath the shark's torso (signature Bloodborne The One Reborn detail!)
      const bellyDeadLegs=[];
      for(let i=0;i<4;i++){
        const side=i%2?-1:1,bx=4-Math.floor(i/2)*16;
        const tw=Math.sin(tAnim*4.2+i*1.9)*3.8-stL.swing*2.2*mb;
        const p0=L(bx,side*10,33);
        const p1=L(bx+tw*0.5,side*15,21+Math.cos(tAnim*3.6+i)*2.2);
        const p2=L(bx+tw,side*13,11+Math.sin(tAnim*5.1+i)*2.5);
        bellyDeadLegs.push([p0,p1,p2]);
      }

      // 2) COLOSSAL SHARK BODY SEGMENTS, DORSAL FIN, HIGH CRESCENT TAIL & TANGLED FISH MASS!
      const segs=[
        {pt:P(-46,tailWag*.85,43),rx:9.5,ry:8.0},
        {pt:P(-30,tailWag*.40,44),rx:15.5,ry:13.0},
        {pt:P(-10,tailWag*.12,46),rx:22.2,ry:18.2},
        {pt:P(12,0,47+liftHead*.25),rx:22.8,ry:19.0},
        {pt:P(31,0,44+liftHead*.55),rx:16.5,ry:14.0},
        {pt:P(48,0,41+liftHead*.75),rx:11.2,ry:9.2}
      ];
      const dorsalPoly=[P(12,0,59+liftHead*.2),P(-15,tailWag*.15,90+wriggle*2),P(-25,tailWag*.25,56),P(0,0,56)];
      const tailPoly=[
        P(-44,tailWag*.82,45),
        P(-72,tailWag*1.38-5,79+wriggle*3),
        P(-58,tailWag*1.08,47),
        P(-69,tailWag*1.26+5,29-wriggle*2)
      ];
      const fishClusters=[
        {head:P(26,-15,51+liftHead*.3), tail:P(12,-25,57+wriggle*2),  forkA:P(6,-29,62+wriggle*2),  forkB:P(7,-26,52+wriggle*2),  r:6.2},
        {head:P(24,15,51+liftHead*.3),  tail:P(10,25,56-wriggle*2),   forkA:P(4,29,61-wriggle*2),   forkB:P(5,26,51-wriggle*2),   r:6.2},
        {head:P(5,-19,48),              tail:P(-10,-28,54-wriggle*2), forkA:P(-17,-32,59-wriggle*2),forkB:P(-15,-29,49-wriggle*2),r:6.8},
        {head:P(5,19,48),               tail:P(-10,28,53+wriggle*2),  forkA:P(-17,32,58+wriggle*2), forkB:P(-15,29,48+wriggle*2), r:6.8},
        {head:P(-14,-16,46+tailWag*.15),tail:P(-29,-24,52+wriggle*2), forkA:P(-36,-28,57+wriggle*2),forkB:P(-35,-25,47+wriggle*2),r:6.0},
        {head:P(-14,16,46+tailWag*.15), tail:P(-29,24,51-wriggle*2),  forkA:P(-36,28,56-wriggle*2), forkB:P(-35,25,46-wriggle*2), r:6.0},
        {head:P(8,0,62+liftHead*.2),    tail:P(-7,-6,72+wriggle*2),   forkA:P(-13,-9,77+wriggle*2), forkB:P(-12,-5,68+wriggle*2), r:5.8},
        {head:P(-8,0,61),               tail:P(-23,7,71-wriggle*2),   forkA:P(-29,10,76-wriggle*2), forkB:P(-28,6,67-wriggle*2),  r:5.6},
        {head:P(36,-8,49+liftHead*.55), tail:P(24,-18,57),            forkA:P(18,-22,61),           forkB:P(19,-18,53),           r:5.2},
        {head:P(36,8,49+liftHead*.55),  tail:P(24,18,57),             forkA:P(18,22,61),            forkB:P(19,18,53),            r:5.2},
        {head:P(18,-26,35),             tail:P(6,-35,39+wriggle*2),   forkA:P(0,-39,43+wriggle*2),  forkB:P(1,-35,35+wriggle*2),  r:5.0},
        {head:P(18,26,35),              tail:P(6,35,39-wriggle*2),    forkA:P(0,39,43-wriggle*2),   forkB:P(1,35,35-wriggle*2),   r:5.0}
      ];

      // 3-Pass Unified Silhouette Rendering (#0d0509 outline -> #ffa2b0 crimson rim -> #12060b dark amalgam core!)
      const layers=[
        [darkOutline,15.5,6.4,5.4,4.5],
        [edgeCol,11.6,4.5,3.7,2.2],
        [fleshCore,6.2,2.1,1.7,0]
      ];
      for(const [col,legW,clawW,armW,pad] of layers){
        c.strokeStyle=col;c.fillStyle=col;
        // Withered belly dead-legs dangling underneath the shark mass
        c.lineWidth=armW*s;
        c.beginPath();
        for(const dl of bellyDeadLegs){
          const q0=this.at(...dl[0]),q1=this.at(...dl[1]),q2=this.at(...dl[2]);
          c.moveTo(q0.x,q0.y);c.lineTo(q1.x,q1.y);c.lineTo(q2.x,q2.y);
        }
        c.stroke();

        // 3 Bloodborne Reborn Grotesque Tripod Amalgam Legs!
        for(const leg of tripodLegs){
          const stPts=leg.stalk.map(pt=>this.at(...pt));
          // Tapered muscular upper thigh + sinuous lower bone shin
          c.lineWidth=legW*s;
          c.beginPath();c.moveTo(stPts[0].x,stPts[0].y);c.lineTo(stPts[1].x,stPts[1].y);c.stroke();
          c.lineWidth=(legW*0.78)*s;
          c.beginPath();c.moveTo(stPts[1].x,stPts[1].y);c.lineTo(stPts[2].x,stPts[2].y);c.lineTo(stPts[3].x,stPts[3].y);c.stroke();
          // Bulbous gnarled hip & fused-skull knee knobs
          const hipQ=stPts[0],knQ=this.at(...leg.kneeSkull),ankQ=stPts[2];
          c.beginPath();c.arc(hipQ.x,hipQ.y,(8.5+pad*.7)*s,0,TAU);c.fill();
          c.beginPath();c.arc(knQ.x,knQ.y,(7.6+pad*.7)*s,0,TAU);c.fill();
          c.beginPath();c.arc(ankQ.x,ankQ.y,(4.8+pad*.5)*s,0,TAU);c.fill();
          // Fleshy shredded fin-membrane web stretching between flank and bony knee
          const wPts=leg.finWeb.map(pt=>this.at(...pt));
          c.beginPath();c.moveTo(wPts[0].x,wPts[0].y);c.lineTo(wPts[1].x,wPts[1].y);c.lineTo(wPts[2].x,wPts[2].y);c.closePath();
          c.fill();if(pad>0){c.lineWidth=(pad*1.9)*s;c.stroke();}
          // Protruding jagged bone spurs erupting from the inverted knee!
          c.lineWidth=clawW*s;
          c.beginPath();
          for(const sp of leg.boneSpurs){const a=this.at(...sp[0]),b=this.at(...sp[1]);c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);}
          c.stroke();
          // Splayed 5-digit grasping corpse-hand claws!
          c.lineWidth=(clawW*0.92)*s;
          c.beginPath();
          for(const dg of leg.digits){const a=this.at(...dg[0]),b=this.at(...dg[1]);c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);}
          c.stroke();
          // Limp weeping pale corpse arms dangling & swaying from every joint!
          c.lineWidth=armW*s;
          c.beginPath();
          for(const da of leg.danglingArms){
            const q0=this.at(...da[0]),q1=this.at(...da[1]),q2=this.at(...da[2]);
            c.moveTo(q0.x,q0.y);c.lineTo(q1.x,q1.y);c.lineTo(q2.x,q2.y);
          }
          c.stroke();
        }
        // Shark Dorsal Fin & Crescent Tail Fin
        for(const poly of [tailPoly,dorsalPoly]){
          c.beginPath();c.moveTo(poly[0].x,poly[0].y);
          for(let i=1;i<poly.length;i++)c.lineTo(poly[i].x,poly[i].y);
          c.closePath();c.fill();
          if(pad>0){c.lineWidth=(pad*2.1)*s;c.stroke();}
        }
        // Main Shark Torso Segments
        for(const sg of segs){
          c.beginPath();c.ellipse(sg.pt.x,sg.pt.y,(sg.rx+pad)*s,(sg.ry+pad)*s,0,0,TAU);c.fill();
        }
        // Intertwined Fish Masses + Forked Fish Tails bulging over the shark body!
        for(const fc of fishClusters){
          c.beginPath();c.ellipse(fc.head.x,fc.head.y,(fc.r+pad*.85)*s,(fc.r*.76+pad*.85)*s,0,0,TAU);c.fill();
          c.lineWidth=(fc.r*.92+pad*.9)*s;
          c.beginPath();c.moveTo(fc.head.x,fc.head.y);c.lineTo(fc.tail.x,fc.tail.y);c.stroke();
          c.beginPath();c.moveTo(fc.tail.x,fc.tail.y);c.lineTo(fc.forkA.x,fc.forkA.y);c.lineTo(fc.forkB.x,fc.forkB.y);c.closePath();
          c.fill();if(pad>0){c.lineWidth=(pad*1.5)*s;c.stroke();}
        }
      }

      // 3) Grotesque Bone Ridges, Fused Knee-Skull Faces, Pale Ossified Spurs, Razor Shark Jaws & Glowing Eyes!
      const fishLineCol=hit?'#fff0f4':slowTint?'#7de3ff':'#d45874';
      for(const leg of tripodLegs){
        const stPts=leg.stalk.map(pt=>this.at(...pt));
        // Pale rib/bone tendon striations running along each gnarled leg
        c.strokeStyle=boneCol;c.lineWidth=1.55*s;
        c.beginPath();c.moveTo(stPts[0].x,stPts[0].y);c.lineTo(stPts[1].x,stPts[1].y);c.lineTo(stPts[2].x,stPts[2].y);c.stroke();
        // Exposed pale bone spurs & bony finger knuckles
        c.lineWidth=1.6*s;
        c.beginPath();
        for(const sp of leg.boneSpurs){const a=this.at(...sp[0]),b=this.at(...sp[1]);c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);}
        c.stroke();
        // Tiny weeping pale fingers at the tips of dangling knee arms + eerie fused-skull eyes embedded in each knee!
        c.fillStyle=boneCol;
        for(const da of leg.danglingArms){
          const tip=this.at(...da[2]);
          c.beginPath();c.arc(tip.x,tip.y,1.8*s,0,TAU);c.fill();
        }
        const knQ=this.at(...leg.kneeSkull);
        c.strokeStyle=fishLineCol;c.lineWidth=1.4*s;
        c.beginPath();c.arc(knQ.x,knQ.y,5.4*s,-.35,2.5);c.stroke();
        c.fillStyle=eyeCol;
        c.beginPath();c.arc(knQ.x-1.6*s,knQ.y-.5*s,1.35*s,0,TAU);c.arc(knQ.x+1.9*s,knQ.y-.4*s,1.35*s,0,TAU);c.fill();
      }
      // Gaping Shark Jaws with Razor Teeth
      const jawOpen=howling?12:charged?9:5;
      const jawTip=P(56,0,34+liftHead*.75-jawOpen);
      const jawL=P(37,-11,39+liftHead*.6);
      const jawR=P(37,11,39+liftHead*.6);
      c.fillStyle='#3d0c18';c.strokeStyle=edgeCol;c.lineWidth=1.8*s;
      c.beginPath();c.moveTo(jawL.x,jawL.y);c.lineTo(jawTip.x,jawTip.y);c.lineTo(jawR.x,jawR.y);c.closePath();c.fill();c.stroke();
      c.strokeStyle='#ffdde4';c.lineWidth=1.8*s;
      for(let ti=-2;ti<=2;ti++){
        const tBase=P(45-Math.abs(ti)*3,ti*4.2,40+liftHead*.65);
        const tTip=P(47-Math.abs(ti)*3,ti*4.2,33+liftHead*.65-jawOpen*.35);
        c.beginPath();c.moveTo(tBase.x,tBase.y);c.lineTo(tTip.x,tTip.y);c.stroke();
      }
      // Tangled fish contours, gill slits & eyes
      for(const fc of fishClusters){
        c.strokeStyle=fishLineCol;c.lineWidth=1.7*s;
        c.beginPath();c.arc(fc.head.x,fc.head.y,fc.r*.88*s,-.45,2.55);c.stroke();
        c.strokeStyle=seamCol;c.lineWidth=1.5*s;
        c.beginPath();c.moveTo(fc.head.x,fc.head.y);c.lineTo(fc.tail.x,fc.tail.y);
        c.moveTo(fc.forkA.x,fc.forkA.y);c.lineTo(fc.tail.x,fc.tail.y);c.lineTo(fc.forkB.x,fc.forkB.y);
        c.stroke();
      }
      c.strokeStyle=fishLineCol;c.lineWidth=1.8*s;
      for(const side of [-1,1]){
        for(const gx of [18,12,6]){
          const gTop=P(gx,side*17,50),gBot=P(gx-3,side*19,37);
          c.beginPath();c.moveTo(gTop.x,gTop.y);c.lineTo(gBot.x,gBot.y);c.stroke();
        }
      }
      for(const side of [-1,1]){
        const se=P(43,side*8,46+liftHead*.65);
        c.fillStyle=eyeCol;c.beginPath();c.arc(se.x,se.y,3.2*s,0,TAU);c.fill();
        c.fillStyle='#fff2f5';c.beginPath();c.arc(se.x+.6*s,se.y-.5*s,1.15*s,0,TAU);c.fill();
      }
      c.fillStyle=eyeCol;
      for(const fc of fishClusters){
        c.beginPath();c.arc(fc.head.x+1.5*s,fc.head.y-.6*s,1.65*s,0,TAU);c.fill();
      }

      // 4) Boss Health Bar + Apex Coastal Name & Leash Status Badge!
      const barQ=this.at(e.x,e.y,94*s+up),bw=Math.max(84,e.r*1.9);
      c.fillStyle='rgba(16,8,12,.92)';c.fillRect(barQ.x-bw/2-1,barQ.y-1,bw+2,8);
      c.fillStyle='#ff3b5c';c.fillRect(barQ.x-bw/2,barQ.y,bw*Math.max(0,e.hp/Math.max(1,e.maxHp)),6);
      c.strokeStyle='#ffa2b0';c.lineWidth=1;c.strokeRect(barQ.x-bw/2-1,barQ.y-1,bw+2,8);
      const ls=e.leash;
      const stTxt=ls?(ls.aggro?'! 추적 중':ls.returning?'↩ 복귀 중':'👁 바닷길 중앙 (경계)'):'! 추적 중';
      const stCol=ls?(ls.aggro?'#ff687d':ls.returning?'#9ed4f5':'#ffd984'):'#ff687d';
      this.deferText(tc=>{
        tc.save();tc.textAlign='center';
        tc.font='900 12px "Malgun Gothic", Arial, sans-serif';
        tc.fillStyle='#ffa2b0';
        tc.fillText(`🦈 심해 군체 상어 · ${Math.ceil(e.hp).toLocaleString()} / ${e.maxHp.toLocaleString()}`,barQ.x,barQ.y-6);
        tc.font='800 10px "Malgun Gothic", Arial, sans-serif';
        tc.fillStyle=stCol;
        tc.fillText(stTxt,barQ.x,barQ.y-20);
        tc.restore();
      });
      c.restore();
    }
    coastMarineMonster(e,time){
      // Coastline-Exclusive Legged Marine Horror Large Monsters (replacing urban Minotaur/Centaur on Coastline!):
      //  1) angler_boss   ('심연 다각 아귀')   -> Colossal hunched deep-sea Anglerfish on 6 Bloodborne-style corpse legs + glowing lure!
      //  2) crab_brute    ('심해 다각 거대게') -> Armored Giant Deep-Sea Spider-Crab on 6 jagged crab/bone legs + 2 colossal serrated pincers!
      //  3) squid_splitter('각족 심해 오징어') -> Bulbous Giant Squid Mantle with arrow fins & beak striding on 6 skeletal tentacle-legs!
      const c=this.ctx,form=e.seaForm,boss=e.kind==='boss';
      const s=e.r/(boss?34:e.kind==='brute'?22:18);
      const cos=Math.cos(e.angle),sin=Math.sin(e.angle);
      const tAnim=this.reducedMotion?0:time;
      const spd=Math.hypot(e.vx||0,e.vy||0),moving=spd>4;
      const act=e.charge||e.elite;
      const charging=act?.phase==='charge',winding=act?.phase==='windup';
      const targetFreq=charging?10.6:moving?Math.min(7.8,3.6+spd*0.025):1.7;
      const targetBlend=charging?1.32:moving?Math.min(1.08,0.45+spd*0.005):0.14;
      const gait=this._advanceMarineGait(e,tAnim,targetFreq,targetBlend);
      const ph=gait.phase,mb=gait.blend;
      const wriggle=Math.sin(tAnim*5.4+(e.phase||0));

      const hit=e.hit>0,slowTint=e.slow>0;
      const darkOutline='#0d0509';
      const edgeCol=hit?'#fff2e8':slowTint?'#9be8ff':(e.elite?.color||'#ffa2b0');
      const fleshCore=hit?'#5e2430':slowTint?'#1c4f73':'#12060b';
      const seamCol=hit?'#ffccd6':slowTint?'#5ec6e8':'#b03854';
      const boneCol=hit?'#ffffff':slowTint?'#c6f2ff':'#ecc4cc';
      const eyeCol=slowTint?'#aef4ff':'#ff2e55';

      // Smooth alternating hexapod/tripod body sway & heave
      const stA=this._bioStep(ph),stB=this._bioStep(ph+Math.PI);
      const swayY=(stB.lift-stA.lift)*2.8*mb;
      const heaveZ=((stA.lift+stB.lift)*1.2-0.8)*mb+Math.sin(tAnim*2.8+(e.phase||0))*1.2;
      const crouch=(winding?6.5:charging?3.5:0)-heaveZ;

      const Lg=(lx,ly,lz)=>[e.x+(lx*cos-ly*sin)*s,e.y+(lx*sin+ly*cos)*s,Math.max(0,lz*s)];
      const L=(lx,ly,lz)=>[e.x+(lx*cos-(ly+swayY)*sin)*s,e.y+(lx*sin+(ly+swayY)*cos)*s,Math.max(0,(lz-crouch)*s)];
      const P=(lx,ly,lz)=>this.at(...L(lx,ly,lz));

      c.save();c.lineCap='round';c.lineJoin='round';
      let mainHead=P(16,0,34),barZ=64;

      if(form==='angler_boss'){
        // =========================================================================
        // 1) 심연 다각 아귀 (Abyssal Many-Legged Anglerfish Boss — Bloodborne-esque!)
        // =========================================================================
        barZ=84;
        const legDefs=[
          // [hipX, hipY, hipZ, footX, footY, side, phaseOff]
          [16,-16,32, 29,-40,-1, 0],
          [16, 16,32, 29, 40, 1, Math.PI],
          [ 0,-20,30,  2,-46,-1, Math.PI],
          [ 0, 20,30,  2, 46, 1, 0],
          [-16,-16,28,-25,-39,-1, 0.5],
          [-16, 16,28,-25, 39, 1, Math.PI+0.5]
        ];
        const legs=legDefs.map(([hx,hy,hz,fx0,fy0,side,po],idx)=>{
          const st=this._bioStep(ph+po);
          const fx=fx0+st.swing*12.5*mb,fy=fy0+side*st.lift*2.8,fz=1.2+st.lift*11.5*mb;
          const kx=(hx+fx)*0.5+3,ky=(hy+fy)*0.5+side*9.5,kz=31+st.lift*10.0*mb-crouch*0.3;
          const ax=fx-st.drag*3.4,ay=fy+side*2.2,az=11+st.lift*7.5*mb;
          const pH=L(hx,hy,hz),pK=Lg(kx,ky,kz),pA=Lg(ax,ay,az),pF=Lg(fx,fy,fz);
          const spread=st.planted?1.12:0.74;
          const claws=[
            [pF,Lg(fx+8*spread,fy+side*6*spread,st.planted?0.4:4)],
            [pF,Lg(fx+2*spread,fy+side*11*spread,st.planted?0.4:4)],
            [pF,Lg(fx-6*spread,fy+side*9*spread,st.planted?0.4:4)]
          ];
          const pend=Math.sin(tAnim*3.4+idx*1.7)*3.2-st.swing*4.0;
          const dangle=idx<4?[pK,Lg(kx+pend*0.6,ky+side*4.5,Math.max(3,kz-12)),Lg(kx+pend,ky+side*6.0,Math.max(1,kz-20))]:null;
          return {stalk:[pH,pK,pA,pF],claws,dangle,pK};
        });

        // Colossal Anglerfish Stalk & Glowing Bioluminescent Esca Lantern swaying out in front of jaws!
        const lureBob=Math.sin(tAnim*3.6+(e.phase||0))*4.5+stA.swing*3.2*mb;
        const lureSide=Math.cos(tAnim*2.7+(e.phase||0))*5.5;
        const stalkPts=[L(16,0,52),L(28,lureSide*0.4,69+lureBob*0.4),L(45,lureSide*0.8,63+lureBob*0.7),L(52,lureSide,47+lureBob)];
        const lurePt=this.at(...stalkPts[3]);

        // Swept spiny dorsal crest + muscular fanned anglerfish tail fin
        const dorsalCrest=[P(10,0,53),P(-6,wriggle*2,70),P(-20,wriggle*3,57),P(-14,0,47)];
        const tailFin=[P(-24,wriggle*4,34),P(-45,wriggle*8-5,52),P(-37,wriggle*6,34),P(-44,wriggle*7+5,21)];
        const bodyRear=P(-14,wriggle*2,34),bodyMain=P(6,0,37),headDome=P(21,0,39);
        mainHead=headDome;

        const layers=[[darkOutline,11.5,5.2,3.8,4.0],[edgeCol,8.4,3.5,2.5,1.9],[fleshCore,4.2,1.6,1.2,0]];
        for(const [col,lw,cw,dw,pad] of layers){
          c.strokeStyle=col;c.fillStyle=col;
          for(const leg of legs){
            const pts=leg.stalk.map(pt=>this.at(...pt));
            c.lineWidth=lw*s;c.beginPath();c.moveTo(pts[0].x,pts[0].y);c.lineTo(pts[1].x,pts[1].y);c.stroke();
            c.lineWidth=(lw*0.76)*s;c.beginPath();c.moveTo(pts[1].x,pts[1].y);c.lineTo(pts[2].x,pts[2].y);c.lineTo(pts[3].x,pts[3].y);c.stroke();
            c.beginPath();c.arc(pts[1].x,pts[1].y,(5.4+pad*.55)*s,0,TAU);c.fill();
            c.lineWidth=cw*s;c.beginPath();
            for(const cl of leg.claws){const a=this.at(...cl[0]),b=this.at(...cl[1]);c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);}
            c.stroke();
            if(leg.dangle){
              const dq=leg.dangle.map(pt=>this.at(...pt));
              c.lineWidth=dw*s;c.beginPath();c.moveTo(dq[0].x,dq[0].y);c.lineTo(dq[1].x,dq[1].y);c.lineTo(dq[2].x,dq[2].y);c.stroke();
            }
          }
          // Dorsal spine crest + tail fin
          for(const poly of [tailFin,dorsalCrest]){
            c.beginPath();c.moveTo(poly[0].x,poly[0].y);
            for(let i=1;i<poly.length;i++)c.lineTo(poly[i].x,poly[i].y);
            c.closePath();c.fill();if(pad>0){c.lineWidth=(pad*1.9)*s;c.stroke();}
          }
          // Bloated hunched abyssal anglerfish body & oversized bulbous jaw-head
          c.beginPath();c.ellipse(bodyRear.x,bodyRear.y,(14.5+pad)*s,(12.2+pad)*s,0,0,TAU);c.fill();
          c.beginPath();c.ellipse(bodyMain.x,bodyMain.y,(21.0+pad)*s,(17.8+pad)*s,0,0,TAU);c.fill();
          c.beginPath();c.ellipse(headDome.x,headDome.y,(16.5+pad)*s,(14.2+pad)*s,0,0,TAU);c.fill();
          // Curved Anglerfish Lure Stalk (Illicium)
          const stQ=stalkPts.map(pt=>this.at(...pt));
          c.lineWidth=(dw*1.25)*s;c.beginPath();c.moveTo(stQ[0].x,stQ[0].y);
          for(let i=1;i<stQ.length;i++)c.lineTo(stQ[i].x,stQ[i].y);
          c.stroke();
        }

        // Cavernous Underbite Jaw packed with long curved translucent-pale needle fangs!
        const jawDrop=charging?11:winding?13:6;
        const jL=P(24,-13,34),jR=P(24,13,34),jTip=P(40,0,28-jawDrop);
        c.fillStyle='#3d0916';c.strokeStyle=edgeCol;c.lineWidth=1.8*s;
        c.beginPath();c.moveTo(jL.x,jL.y);c.lineTo(jTip.x,jTip.y);c.lineTo(jR.x,jR.y);c.closePath();c.fill();c.stroke();
        c.strokeStyle='#ffe4ea';c.lineWidth=1.7*s;
        for(let ti=-3;ti<=3;ti++){
          const fBase=P(36-Math.abs(ti)*2.6,ti*3.5,29-jawDrop*0.8);
          const fTip=P(38-Math.abs(ti)*2.4,ti*3.3,39-jawDrop*0.15);
          c.beginPath();c.moveTo(fBase.x,fBase.y);c.lineTo(fTip.x,fTip.y);c.stroke();
        }
        // Barnacle ridges, bone leg seams & glowing crimson abyssal eyes
        c.strokeStyle=seamCol;c.lineWidth=1.6*s;
        c.beginPath();c.arc(bodyMain.x,bodyMain.y,13.5*s,-.35,2.55);c.stroke();
        for(const leg of legs){
          const qk=this.at(...leg.pK);
          c.fillStyle=boneCol;c.beginPath();c.arc(qk.x,qk.y,2.0*s,0,TAU);c.fill();
        }
        for(const side of [-1,1]){
          const ey=P(29,side*9.5,43);
          c.fillStyle=eyeCol;c.beginPath();c.arc(ey.x,ey.y,2.9*s,0,TAU);c.fill();
          c.fillStyle='#fff2f6';c.beginPath();c.arc(ey.x+.6*s,ey.y-.4*s,1.1*s,0,TAU);c.fill();
        }
        // Pulsing Bioluminescent Angler Esca Lure Orb ('초롱 발광구')!
        const pulse=0.78+0.28*Math.sin(tAnim*7.2+(e.phase||0));
        c.fillStyle='rgba(115,245,255,0.28)';c.beginPath();c.arc(lurePt.x,lurePt.y,11.5*s*pulse,0,TAU);c.fill();
        c.fillStyle='#66f2ff';c.beginPath();c.arc(lurePt.x,lurePt.y,5.6*s*pulse,0,TAU);c.fill();
        c.fillStyle='#ffffff';c.beginPath();c.arc(lurePt.x,lurePt.y,2.5*s,0,TAU);c.fill();

      }else if(form==='crab_brute'){
        // =========================================================================
        // 2) 심해 다각 거대게 (Armored Deep-Sea Spider-Crab Brute!)
        // =========================================================================
        barZ=64;
        const legDefs=[
          [10,-15,24, 24,-40,-1, 0],
          [10, 15,24, 24, 40, 1, Math.PI],
          [-2,-17,24, -1,-45,-1, Math.PI],
          [-2, 17,24, -1, 45, 1, 0],
          [-14,-14,22,-24,-37,-1, 0.55],
          [-14, 14,22,-24, 37, 1, Math.PI+0.55]
        ];
        const crabLegs=legDefs.map(([hx,hy,hz,fx0,fy0,side,po])=>{
          const st=this._bioStep(ph+po);
          const fx=fx0+st.swing*11.5*mb,fy=fy0+side*st.lift*3.0,fz=1.2+st.lift*11.0*mb;
          // High arched spider-crab knee crest!
          const kx=(hx+fx)*0.45+2,ky=(hy+fy)*0.55+side*8.5,kz=34+st.lift*9.5*mb-crouch*0.35;
          const ax=fx-st.drag*3.2,ay=fy+side*2.0,az=12+st.lift*6.5*mb;
          return [L(hx,hy,hz),Lg(kx,ky,kz),Lg(ax,ay,az),Lg(fx,fy,fz)];
        });
        // 2 COLOSSAL Asymmetrical Serrated Crab Pincer-Claws (snapping forward on charge/windup!)
        const snap=charging?0.15:winding?0.95:(0.32+0.28*Math.sin(tAnim*4.8+(e.phase||0)));
        const reachF=charging?12:winding?-5:2;
        const buildPincer=(side,scaleM)=>{
          const sh=L(14,side*14,26);
          const el=L(22+reachF*0.5,side*(24+winding*5),23);
          const wr=L(32+reachF,side*(18+winding*3),21);
          const topJaw=L(45+reachF*1.2,side*(13-snap*4),25+snap*5);
          const botJaw=L(44+reachF*1.1,side*(17+snap*4),17-snap*3);
          return {arm:[sh,el,wr],wr,topJaw,botJaw,scaleM};
        };
        const pincers=[buildPincer(-1,1.18),buildPincer(1,0.96)];
        const shellBack=P(-6,0,28),shellFront=P(6,0,29);
        const skullL=P(-2,-11,34),skullR=P(-2,11,34),skullC=P(2,0,38);
        mainHead=P(16,0,30);
        // Jagged dorsal carapace bone spikes
        const spikes=[
          [L(-8,-12,32),L(-16,-19,43)],
          [L(-8, 12,32),L(-16, 19,43)],
          [L(-14,0,31),L(-24,0,42)],
          [L(2,-14,32),L(4,-22,41)],
          [L(2, 14,32),L(4, 22,41)]
        ];

        const layers=[[darkOutline,9.8,11.5,3.8],[edgeCol,7.0,8.6,1.9],[fleshCore,3.4,4.4,0]];
        for(const [col,lw,pw,pad] of layers){
          c.strokeStyle=col;c.fillStyle=col;
          for(const lg of crabLegs){
            const q=lg.map(pt=>this.at(...pt));
            c.lineWidth=lw*s;c.beginPath();c.moveTo(q[0].x,q[0].y);c.lineTo(q[1].x,q[1].y);c.stroke();
            c.lineWidth=(lw*0.74)*s;c.beginPath();c.moveTo(q[1].x,q[1].y);c.lineTo(q[2].x,q[2].y);c.lineTo(q[3].x,q[3].y);c.stroke();
            c.beginPath();c.arc(q[1].x,q[1].y,(4.2+pad*.45)*s,0,TAU);c.fill();
          }
          // Carapace armor spikes
          c.lineWidth=(lw*0.62)*s;c.beginPath();
          for(const sp of spikes){const a=this.at(...sp[0]),b=this.at(...sp[1]);c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);}
          c.stroke();
          // Broad armored oval spider-crab carapace + embedded fused skulls!
          c.beginPath();c.ellipse(shellBack.x,shellBack.y,(18.5+pad)*s,(15.5+pad)*s,0,0,TAU);c.fill();
          c.beginPath();c.ellipse(shellFront.x,shellFront.y,(17.0+pad)*s,(14.8+pad)*s,0,0,TAU);c.fill();
          for(const sk of [skullL,skullR,skullC]){c.beginPath();c.arc(sk.x,sk.y,(5.2+pad*.65)*s,0,TAU);c.fill();}
          // Colossal Serrated Crab Pincer-Claws (open V-jaws!)
          for(const pc of pincers){
            const aq=pc.arm.map(pt=>this.at(...pt));
            const wq=this.at(...pc.wr),tq=this.at(...pc.topJaw),bq=this.at(...pc.botJaw);
            c.lineWidth=(pw*pc.scaleM)*s;c.beginPath();c.moveTo(aq[0].x,aq[0].y);c.lineTo(aq[1].x,aq[1].y);c.lineTo(aq[2].x,aq[2].y);c.stroke();
            c.beginPath();c.arc(wq.x,wq.y,(7.2*pc.scaleM+pad*.7)*s,0,TAU);c.fill();
            c.lineWidth=(pw*0.76*pc.scaleM)*s;
            c.beginPath();c.moveTo(wq.x,wq.y);c.lineTo(tq.x,tq.y);c.moveTo(wq.x,wq.y);c.lineTo(bq.x,bq.y);c.stroke();
          }
        }
        // Carapace chitin armor plate seams, skull details & stalked glowing red crab eyes!
        c.strokeStyle=seamCol;c.lineWidth=1.7*s;
        c.beginPath();c.ellipse(shellFront.x,shellFront.y,12.2*s,9.5*s,0,-.2,2.7);c.stroke();
        c.strokeStyle=boneCol;c.lineWidth=1.4*s;
        for(const pc of pincers){
          const wq=this.at(...pc.wr),tq=this.at(...pc.topJaw),bq=this.at(...pc.botJaw);
          c.beginPath();c.moveTo(wq.x,wq.y);c.lineTo(tq.x,tq.y);c.moveTo(wq.x,wq.y);c.lineTo(bq.x,bq.y);c.stroke();
        }
        for(const side of [-1,1]){
          const es=P(18,side*6.5,33),eb=P(14,side*5.5,29);
          c.strokeStyle=edgeCol;c.lineWidth=2.0*s;c.beginPath();c.moveTo(eb.x,eb.y);c.lineTo(es.x,es.y);c.stroke();
          c.fillStyle=eyeCol;c.beginPath();c.arc(es.x,es.y,2.6*s,0,TAU);c.fill();
          c.fillStyle='#fff4f6';c.beginPath();c.arc(es.x+.5*s,es.y-.4*s,1.0*s,0,TAU);c.fill();
        }
        c.fillStyle=eyeCol;
        for(const sk of [skullL,skullR,skullC]){c.beginPath();c.arc(sk.x+1.4*s,sk.y-.5*s,1.35*s,0,TAU);c.fill();}

      }else{
        // =========================================================================
        // 3) 각족 심해 오징어 (Many-Legged Skeletal Deep-Sea Squid Splitter!)
        // =========================================================================
        barZ=68;
        const pulseM=1+Math.sin(ph*0.95)*0.07;
        const legDefs=[
          [ 8,-10,24, 24,-30,-1, 0],
          [ 8, 10,24, 24, 30, 1, Math.PI],
          [-2,-12,23,  2,-36,-1, Math.PI*0.66],
          [-2, 12,23,  2, 36, 1, Math.PI*1.66],
          [-12,-10,22,-20,-30,-1, Math.PI*1.33],
          [-12, 10,22,-20, 30, 1, Math.PI*0.33]
        ];
        const tentLegs=legDefs.map(([hx,hy,hz,fx0,fy0,side,po])=>{
          const st=this._bioStep(ph+po);
          const fx=fx0+st.swing*11.5*mb,fy=fy0+side*st.lift*3.2,fz=1.2+st.lift*11.5*mb;
          const kx=(hx+fx)*0.5+3,ky=(hy+fy)*0.5+side*8.0,kz=29+st.lift*9.5*mb-crouch*0.3;
          const ax=fx-st.drag*3.8,ay=fy+side*2.6,az=11+st.lift*7.0*mb;
          const tipCurl=Lg(fx+(st.planted?6:3),fy+side*(st.planted?7:11),st.planted?0.6:5.5);
          return [L(hx,hy,hz),Lg(kx,ky,kz),Lg(ax,ay,az),Lg(fx,fy,fz),tipCurl];
        });
        // Twin long lashing feeding tentacles undulating out in front of the squid beak!
        const whips=[-1,1].map(side=>[
          L(13,side*6,24),
          L(24,side*(11+wriggle*3.5),21+side*wriggle*2.5),
          L(36,side*(8-wriggle*4.5),18-side*wriggle*3.5),
          L(44,side*(12+wriggle*5.5),22+wriggle*2.5)
        ]);
        // Towering tilted bulbous squid mantle + iconic twin diamond arrowhead mantle fins!
        const headCollar=P(10,0,26),mantleMid=P(-4,0,41*pulseM),mantleTip=P(-19,wriggle*2.5,57*pulseM);
        const finPoly=[
          P(-10,wriggle*1.5,46*pulseM),
          P(-15,-19+wriggle*2,51*pulseM),
          P(-29,wriggle*3.5,64*pulseM),
          P(-15, 19+wriggle*2,51*pulseM)
        ];
        mainHead=headCollar;

        const layers=[[darkOutline,9.4,5.6,3.8],[edgeCol,6.8,3.8,1.9],[fleshCore,3.3,1.7,0]];
        for(const [col,lw,ww,pad] of layers){
          c.strokeStyle=col;c.fillStyle=col;
          for(const lg of tentLegs){
            const q=lg.map(pt=>this.at(...pt));
            c.lineWidth=lw*s;c.beginPath();c.moveTo(q[0].x,q[0].y);c.lineTo(q[1].x,q[1].y);c.stroke();
            c.lineWidth=(lw*0.72)*s;c.beginPath();c.moveTo(q[1].x,q[1].y);c.lineTo(q[2].x,q[2].y);c.lineTo(q[3].x,q[3].y);c.lineTo(q[4].x,q[4].y);c.stroke();
            c.beginPath();c.arc(q[1].x,q[1].y,(4.0+pad*.45)*s,0,TAU);c.fill();
          }
          c.lineWidth=ww*s;
          for(const wh of whips){
            const q=wh.map(pt=>this.at(...pt));
            c.beginPath();c.moveTo(q[0].x,q[0].y);for(let i=1;i<q.length;i++)c.lineTo(q[i].x,q[i].y);c.stroke();
          }
          // Twin Diamond Mantle Fins
          c.beginPath();c.moveTo(finPoly[0].x,finPoly[0].y);
          for(let i=1;i<finPoly.length;i++)c.lineTo(finPoly[i].x,finPoly[i].y);
          c.closePath();c.fill();if(pad>0){c.lineWidth=(pad*1.9)*s;c.stroke();}
          // Elongated Cephalopod Mantle Dome + Head Collar
          c.beginPath();c.ellipse(headCollar.x,headCollar.y,(11.5+pad)*s,(10.2+pad)*s,0,0,TAU);c.fill();
          c.beginPath();c.ellipse(mantleMid.x,mantleMid.y,(13.8*pulseM+pad)*s,(12.5*pulseM+pad)*s,0,0,TAU);c.fill();
          c.beginPath();c.ellipse(mantleTip.x,mantleTip.y,(8.5+pad)*s,(7.8+pad)*s,0,0,TAU);c.fill();
        }
        // Mantle bio-ridges, pale bone-sucker studs along tentacle legs, hooked beak & huge glowing squid eyes!
        c.strokeStyle=seamCol;c.lineWidth=1.6*s;
        c.beginPath();c.moveTo(headCollar.x,headCollar.y);c.lineTo(mantleTip.x,mantleTip.y);c.stroke();
        c.fillStyle=boneCol;
        for(const lg of tentLegs){
          const qk=this.at(...lg[1]),qa=this.at(...lg[2]);
          c.beginPath();c.arc(qk.x,qk.y,1.8*s,0,TAU);c.arc(qa.x,qa.y,1.4*s,0,TAU);c.fill();
        }
        // Hooked dark-rimmed parrot beak
        const beakPt=P(18,0,22);
        c.fillStyle=boneCol;c.beginPath();c.arc(beakPt.x,beakPt.y,3.2*s,0,TAU);c.fill();
        // Oversized gleaming crimson cephalopod eyes
        for(const side of [-1,1]){
          const ey=P(13,side*7.2,28);
          c.fillStyle=eyeCol;c.beginPath();c.arc(ey.x,ey.y,3.1*s,0,TAU);c.fill();
          c.fillStyle='#ffffff';c.beginPath();c.arc(ey.x+.6*s,ey.y-.5*s,1.15*s,0,TAU);c.fill();
        }
      }

      // Shared HUD overlays (resonance marks, crew exposure, HP bar, boss nameplate & leash detection ring!)
      if(e.resonanceHits>0&&e.resonanceUntil>time){
        const mark=this.at(e.x,e.y,(barZ+5)*s);
        for(let i=0;i<e.resonanceHits;i++){c.fillStyle='#e6bdf5';c.fillRect(mark.x-4+i*6,mark.y,4,2);}
      }
      if(e.crewExposureUntil>time){
        c.strokeStyle='#ffd79b';c.lineWidth=1.6;
        c.beginPath();c.moveTo(mainHead.x-11*s,mainHead.y);c.lineTo(mainHead.x,mainHead.y-11*s);c.lineTo(mainHead.x+11*s,mainHead.y);
        c.lineTo(mainHead.x,mainHead.y+11*s);c.closePath();c.stroke();
      }
      if(e.hp<e.maxHp||boss||e.elite){
        const q=this.at(e.x,e.y,barZ*s),w=Math.max(boss?72:30,e.r*2.1);
        c.fillStyle='rgba(16,8,12,.90)';c.fillRect(q.x-w/2-1,q.y-1,w+2,boss?7:4);
        c.fillStyle=boss?'#ff3b5c':edgeCol;c.fillRect(q.x-w/2,q.y,w*Math.max(0,e.hp/Math.max(1,e.maxHp)),boss?5:3);
        if(boss){
          c.strokeStyle='#ffa2b0';c.lineWidth=1;c.strokeRect(q.x-w/2-1,q.y-1,w+2,7);
          const lbl=e.name||'심연 다각 아귀';
          this.deferText(tc=>{
            tc.save();tc.textAlign='center';
            tc.font='900 11px "Malgun Gothic", Arial, sans-serif';
            tc.fillStyle='#ffa2b0';
            tc.fillText(`🐡 ${lbl}`,q.x,q.y-5);
            tc.restore();
          });
        }
      }
      if(e.leash){
        const ls=e.leash,gVeh=this.vehicleState;
        const dP=gVeh?Math.hypot(gVeh.x-e.x,gVeh.y-e.y):9999;
        if(!ls.aggro&&dP<ls.sightRange+420){
          this.floor(fc=>{
            fc.save();
            fc.strokeStyle=boss?'rgba(255,196,94,.42)':'rgba(196,214,230,.28)';
            fc.lineWidth=boss?2.2:1.5;
            fc.setLineDash([12,10]);
            fc.beginPath();fc.arc(e.x,e.y,ls.sightRange,0,TAU);fc.stroke();
            fc.setLineDash([]);
            fc.restore();
          });
        }
        if(boss||e.elite||dP<ls.sightRange+240){
          const q=this.at(e.x,e.y,(barZ+(boss?18:9))*s);
          const txt=ls.aggro?'! 추적 중':ls.returning?'↩ 복귀 중':'👁 경계';
          const col=ls.aggro?'#ff687d':ls.returning?'#9ed4f5':'#ffd984';
          this.deferText(tc=>{
            tc.save();tc.textAlign='center';tc.font='800 10px "Malgun Gothic", Arial, sans-serif';
            tc.fillStyle=col;tc.fillText(txt,q.x,q.y);tc.restore();
          });
        }
      }
      c.restore();
    }
    zombie(e,time){
      if(e.seaBoss){this.seaSharkBoss(e,time);return;}
      if(e.finale){this.finalBoss(e,time);return;}
      if(e.kind==='flesh_wall'){this.fleshWallEnemy(e,time);return;}
      if(globalThis.IronCombat?.isRaider?.(e.kind)){this.raiderVehicle(e,time);return;}
      if(e.sniper||globalThis.IronCombat?.SNIPERS?.[e.kind]){this.sniperEnemy(e,time);return;}
      if(e.seaForm&&e.elite?.pattern!=='pulse'&&e.kind!=='bomber'){this.coastMarineMonster(e,time);return;}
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
        if(e.leash){
          const ls=e.leash,gVeh=this.vehicleState;
          const dP=gVeh?Math.hypot(gVeh.x-e.x,gVeh.y-e.y):9999;
          if(!ls.aggro&&dP<ls.sightRange+420){
            // Draw crisp ground sight-recognition perimeter so players can stealth around or choose to engage!
            this.floor(fc=>{
              fc.save();
              fc.strokeStyle=boss?'rgba(255,196,94,.42)':'rgba(196,214,230,.28)';
              fc.lineWidth=boss?2.2:1.5;
              fc.setLineDash([12,10]);
              fc.beginPath();fc.arc(e.x,e.y,ls.sightRange,0,TAU);fc.stroke();
              fc.setLineDash([]);
              fc.restore();
            });
          }
          if(boss||e.elite||dP<ls.sightRange+240){
            const tq=this.at(e.x,e.y,(barZ+8)*s);
            const tag=ls.aggro?'! 추적 중':ls.returning?'↩ 복귀 중':(e.legendGuard?'👁 전설 수호 (경계)':'👁 경계 중');
            const col=ls.aggro?'#ff687d':ls.returning?'#9ed4f5':'#ffd984';
            this.deferText(tc=>{
              tc.save();tc.font=`800 ${boss?11:9.5}px "Malgun Gothic", Arial, sans-serif`;tc.textAlign='center';
              tc.fillStyle=col;tc.fillText(tag,tq.x,tq.y-2);tc.restore();
            });
          }
        }else if(e.timedBoss&&boss){
          const tq=this.at(e.x,e.y,(barZ+8)*s);
          this.deferText(tc=>{
            tc.save();tc.font='900 11px "Malgun Gothic", Arial, sans-serif';tc.textAlign='center';
            tc.fillStyle='#ff5268';tc.fillText('⏱ 시간 보스 · 끝까지 추적',tq.x,tq.y-2);tc.restore();
          });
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
      const origin=this.vehicleState||this.camera;
      const NEAR_DIST=700;
      const RARITY_RANK={common:1,uncommon:2,rare:3,epic:4,legendary:5};
      // Higher rarity/grade -> detectable from MUCH farther away; beyond maxDist the indicator disappears completely!
      const LOOT_RANGE=[0,1800,2600,3800,5600,8200];
      const BOSS_RANGE=[0,2400,4000,5400,6400,9500];
      const maxGridRank=(grid,baseRank=1)=>{
        let best=baseRank;
        const defs=globalThis.IronLoot?.ITEMS;
        if(defs&&grid?.items){
          for(let i=0;i<grid.items.length;i++){
            const r=RARITY_RANK[defs[grid.items[i].defId]?.rarity]||1;
            if(r>best)best=r;
          }
        }
        return Math.max(1,Math.min(5,best));
      };
      const bossRank=e=>{
        if(e.seaBoss||e.finale)return 5;       // 전설/최종보스급 (9,500u)
        if(e.rockBoss)return 4;                // 영웅~전설 록페 무대 보스 (6,400u)
        if(e.legendGuard)return 3;             // 전설 물자 수호 보스 (5,400u)
        if(e.timedBoss)return 2;               // 시간 출현 추격 보스 (4,000u)
        return 1;                              // 일반 배회 보스 (2,400u)
      };
      const distScale=(entity,maxDist)=>{
        const d=Math.hypot(entity.x-origin.x,entity.y-origin.y);
        if(d>maxDist)return null; // Too far -> disappear completely!
        const t=Math.max(0,Math.min(1,1-(d-NEAR_DIST)/Math.max(1,maxDist-NEAR_DIST)));
        return 0.10+0.90*t; // 10% at maxDist -> 100% (current max size) when close!
      };

      const isOnScreen=(entity,pad=12)=>{
        if(globalThis.IronHD2D?.isActive?.()){
          const p3=IronHD2D.projectWorld(entity.x,entity.y,24);
          return !p3.behind&&p3.x>=pad&&p3.x<=this.width-pad&&p3.y>=pad&&p3.y<=this.height-pad;
        }
        const p=project(entity.x-this.camera.x,entity.y-this.camera.y,24);
        return Math.abs(p.x)<this.width/2-pad&&Math.abs(p.y)<this.height/2-pad;
      };
      // Once a raider trailer enters the player's viewport even once, stop indicating its location!
      for(const tr of this.worldTrailers||[]){
        if(tr.fromRaider&&!tr.playerDropped&&!tr.seenOnScreen&&isOnScreen(tr,12))tr.seenOnScreen=true;
      }

      const signals=[
        ...(this.questTargets||[]).map(({site})=>({entity:site,label:site.name,color:'#a4ddff',accent:'#173040',quest:true,scale:1})),
        ...(this.worldTrailers||[]).filter(tr=>tr.playerDropped).map(entity=>({
          entity,label:`내 트레일러 (${entity.grid?.items?.length||0}개)`,color:'#ffe066',accent:'#33270d',margin:38,scale:1
        })),
        ...(this.worldTrailers||[]).filter(tr=>tr.fromRaider&&!tr.playerDropped&&!tr.inspected&&!tr.seenOnScreen&&(tr.grid?.items?.length||0)>0).flatMap(entity=>{
          const rank=maxGridRank(entity.grid,entity.raiderGrade||1);
          const sc=distScale(entity,LOOT_RANGE[rank]);
          if(sc===null)return [];
          const rg=globalThis.IronLoot?.RAIDER_GRADES?.[rank-1];
          return [{entity,label:`${rg?.stars||'★'} 레이더 전리품`,color:rg?.color||'#ffc64a',accent:'#291c08',margin:40,scale:sc}];
        }),
        ...(this.worldContainers||[]).filter(box=>box.type==='raider_wreck'&&!box.inspected&&(box.grid?.items?.length||0)>0).flatMap(entity=>{
          const rank=maxGridRank(entity.grid,1);
          const sc=distScale(entity,LOOT_RANGE[rank]);
          if(sc===null)return [];
          const rg=globalThis.IronLoot?.RAIDER_GRADES?.[rank-1];
          return [{entity,label:`${rg?.stars||'★'} 레이더 잔해`,color:rg?.color||'#ffc64a',accent:'#291c08',margin:40,scale:sc}];
        }),
        ...this.enemies.filter(e=>e.kind==='boss'&&!e.dead).flatMap(entity=>{
          const rank=bossRank(entity);
          const sc=distScale(entity,BOSS_RANGE[rank]);
          if(sc===null)return [];
          return [{entity,label:entity.name||(entity.finale?IronFinalBoss.NAME:'변이체'),color:rank>=5?'#ff5c7c':rank>=4?'#e07bff':'#ff9a86',accent:rank>=4?'#2b1236':'#3d2125',margin:46,scale:sc}];
        }),
        ...(this.rescues||[]).filter(npc=>!npc.dead).map(entity=>({
          entity,label:'구조 · '+IronCrew.character(entity.characterId).name,color:'#b8f9f4',accent:'#14242e',margin:0,scale:1
        }))
      ];
      // Place closer / larger indicators first so high-priority close threats claim clean slots
      signals.sort((a,b)=>(b.scale||1)-(a.scale||1));

      const placedLabels=[];
      for(const {entity,label,color,accent,margin,quest,scale=1} of signals){
        const mark=quest?questIndicator(entity,this.vehicleState,this.camera,this.width,this.height):
          rescueIndicator(entity,this.camera,this.width,this.height,margin);
        if(!mark)continue;
        let {x,y}=mark;
        const slotW=Math.max(20,68*scale),slotH=Math.max(18,60*scale);
        for(const shift of [0,-60,60,-112,112]){
          const r=mark.radius+shift,tryX=this.width/2+Math.cos(mark.angle)*r,tryY=this.height/2+Math.sin(mark.angle)*r;
          if(r<46||tryX<64||tryX>this.width-64||tryY<82||tryY>this.height-126)continue;
          if(placed.some(p=>Math.abs(tryX-p.x)<Math.max(slotW,p.w)&&Math.abs(tryY-p.y)<Math.max(slotH,p.h)))continue;
          x=tryX;y=tryY;break;
        }
        y=Math.max(76,Math.min(this.height-126,y));
        placed.push({x,y,w:slotW,h:slotH});
        // Circle removed: arrow scaled -30% from v26 (56x49 at 100%, 5.6x4.9 at 10%)
        c.save();
        c.translate(x,y);c.rotate(mark.angle);c.scale(scale,scale);
        c.globalAlpha=Math.max(0.62,Math.min(1,0.52+scale*0.55));
        c.beginPath();
        c.moveTo(28,0);c.lineTo(-28,-24.5);c.lineTo(-17.5,0);c.lineTo(-28,24.5);c.closePath();
        c.lineJoin='round';
        c.strokeStyle='#070a0f';
        c.lineWidth=Math.min(7,2.8/Math.max(0.35,scale));
        c.stroke();
        c.fillStyle=color;
        c.fill();
        c.strokeStyle='rgba(255,255,255,0.42)';
        c.lineWidth=Math.min(2.6,1.1/Math.max(0.45,scale));
        c.stroke();
        c.restore();
        if(scale>=0.26){
          c.save();
          const lblScale=Math.max(0.68,Math.min(1,0.48+scale*0.58));
          const vReach=(Math.abs(Math.sin(mark.angle))*28+Math.abs(Math.cos(mark.angle))*24.5)*scale;
          c.font='bold 20px Arial, "Malgun Gothic", sans-serif';
          const rawW=Math.max(114,c.measureText(label).width+22);
          const rawH=33;
          const lblW=rawW*lblScale,lblH=rawH*lblScale;
          const placeAbove=(y+vReach+lblH+8)>(this.height-118);
          let labelX=Math.max(lblW/2+12,Math.min(this.width-lblW/2-12,x-Math.cos(mark.angle)*(this.width<560?20:8)*scale));
          let labelY=placeAbove?(y-vReach-lblH-5):(y+vReach+5);
          const lblFits=(tx,ty)=>ty>=62&&ty+lblH<=this.height-114&&tx>=lblW/2+10&&tx<=this.width-lblW/2-10&&
            !placedLabels.some(p=>Math.abs(tx-p.x)<(lblW+p.w)*0.5+6&&Math.abs((ty+lblH/2)-(p.y+p.h/2))<(lblH+p.h)*0.5+5);
          let foundLbl=false;
          for(const [dx,dy] of [[0,0],[0,-(lblH+6)],[0,lblH+6],[0,-(lblH+6)*2],[0,(lblH+6)*2],[-lblW*0.65,0],[lblW*0.65,0],[0,-(lblH+6)*3]]){
            const tx=labelX+dx,ty=labelY+dy;
            if(lblFits(tx,ty)){labelX=tx;labelY=ty;foundLbl=true;break;}
          }
          if(!foundLbl)labelY=Math.max(62,Math.min(this.height-114-lblH,labelY));
          placedLabels.push({x:labelX,y:labelY,w:lblW,h:lblH});
          c.translate(labelX,labelY);c.scale(lblScale,lblScale);
          c.globalAlpha=Math.max(0.55,Math.min(1,(scale-0.16)*1.35));
          c.fillStyle=accent;c.fillRect(-rawW/2,0,rawW,rawH);
          c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,rawH*0.52);
          c.restore();
        }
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
      const z=box.airborne?(box.dropZ||0):0;
      const t=this.vehicleState?.time||this.idleTime||0;
      if(box.airborne){
        // Ground landing zone target reticle + shrinking shadow as event crate drops from above screen!
        const frac=Math.max(0,Math.min(1,1-z/680));
        const gnd=this.at(x,y,2);
        const pulse=.6+.4*Math.sin(t*14);
        c.save();
        // Expanding shadow ellipse on ground
        c.fillStyle=`rgba(6,8,14,${(.18+.42*frac).toFixed(3)})`;
        c.beginPath();c.ellipse(gnd.x,gnd.y,10+18*frac,6+10*frac,0,0,TAU);c.fill();
        // Pulsing violet-gold drop zone ring + shrinking lock circle
        c.strokeStyle='#d6a8ff';c.lineWidth=2;c.globalAlpha=.85*pulse;
        c.beginPath();c.ellipse(gnd.x,gnd.y,36,21,0,0,TAU);c.stroke();
        c.strokeStyle='#ffe184';c.lineWidth=1.5;c.globalAlpha=.9;
        c.beginPath();c.ellipse(gnd.x,gnd.y,Math.max(8,36*(1-frac*.75)),Math.max(5,21*(1-frac*.75)),0,0,TAU);c.stroke();
        // Vertical descent guide beam
        const topQ=this.at(x,y,z+14);
        const grad=c.createLinearGradient(topQ.x,topQ.y,gnd.x,gnd.y);
        grad.addColorStop(0,'rgba(214,168,255,0.06)');grad.addColorStop(1,'rgba(255,225,132,0.42)');
        c.strokeStyle=grad;c.lineWidth=3;c.setLineDash([8,6]);
        c.beginPath();c.moveTo(topQ.x,topQ.y);c.lineTo(gnd.x,gnd.y);c.stroke();
        c.setLineDash([]);
        c.restore();
      }
      const sway=box.airborne?Math.sin(t*5.5+box.id)*9*(z/680):0;
      const cx=x+sway,cy=y;
      const top=box.hit>0?(box.boss?'#d4b5ef':'#a7b9c5'):box.boss?'#79618f':'#4e6576';
      this.prism([[cx-19,cy-16],[cx+19,cy-16],[cx+19,cy+16],[cx-19,cy+16]],z,z+27,top,box.boss?'#4b385e':'#2b3b4a',edge);
      if(box.boss){
        this.line([[cx-10,cy,z+28],[cx,cy-8,z+28],[cx+10,cy,z+28],[cx,cy+8,z+28],[cx-10,cy,z+28]],'#f0cb86',2.5);
        this.line([[cx,cy+16,z+26],[cx,cy+16,z+9]],'#f0cb86',4);
      }else{
        this.line([[cx-6,cy-16,z+28],[cx-6,cy+16,z+28],[cx-6,cy+16,z+3]],'#c0b58c',3);
        this.line([[cx+7,cy-16,z+28],[cx+7,cy+16,z+28],[cx+7,cy+16,z+3]],'#c0b58c',3);
      }
      if(box.airborne&&box.chuteOpen){
        // Overhead tactical cargo parachute canopy + 4 rigging shrouds!
        const chZ=z+86;
        for(const [dx,dy] of [[-16,-12],[16,-12],[16,12],[-16,12]]){
          this.line([[cx+dx,cy+dy,z+27],[cx+dx*1.45,cy+dy*1.2,chZ]],'rgba(232,216,255,.78)',1.25);
        }
        const cp=this.at(cx,cy,chZ+8);
        c.save();
        c.fillStyle='#5c3d82';c.strokeStyle='#f2cf7e';c.lineWidth=2;
        c.beginPath();c.arc(cp.x,cp.y+10,30,Math.PI,0,false);c.closePath();c.fill();c.stroke();
        c.fillStyle='#a875e6';
        c.beginPath();c.arc(cp.x,cp.y+10,20,Math.PI,0,false);c.closePath();c.fill();
        c.restore();
      }
      const q=this.at(box.airborne?x:cx,y,box.airborne?28:42),isBoss=!!box.boss,ratio=Math.max(0,box.hp/box.maxHp);
      this.deferText(tc=>{
        tc.save();tc.textAlign='center';tc.font='bold 11px Arial';
        if(box.airborne){
          const txt='🪂 이벤트 상자 공중 투하';
          const tw=tc.measureText(txt).width+14;
          tc.fillStyle='rgba(24,14,34,.92)';tc.strokeStyle='#f0cb86';tc.lineWidth=1.2;
          tc.fillRect(q.x-tw/2,q.y-13,tw,18);tc.strokeRect(q.x-tw/2,q.y-13,tw,18);
          tc.fillStyle='#ffe69e';tc.fillText(txt,q.x,q.y);
        }else{
          if(isBoss){tc.fillStyle='#18121f';tc.fillRect(q.x-33,q.y-12,66,16);}
          tc.fillStyle=edge;tc.fillText(isBoss?'이벤트 상자':'보급',q.x,q.y);
          tc.fillStyle='#101923';tc.fillRect(q.x-19,q.y+5,38,3);tc.fillStyle=edge;tc.fillRect(q.x-19,q.y+5,38*ratio,3);
        }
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
        const dmgTxt=strike.label||('AIR SUPPORT · '+Math.round(strike.damage)+' DMG');
        this.deferText(tc=>{tc.save();tc.fillStyle=strike.label?'#96ffd0':'#e5c597';tc.font='bold 13px Arial';tc.textAlign='center';tc.fillText(dmgTxt,w/2,80);tc.restore();});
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
      const isHd2d=(globalThis.IronPixelShader?.getMode?.()?.hd2d||0)>0.5;
      const f=layer?layer.getContext('2d'):c;
      if(layer){f.setTransform(fw/this.width,0,0,fh/this.height,0,0);f.globalCompositeOperation='source-over';f.clearRect(0,0,this.width,this.height);}
      const fog=f.createRadialGradient(origin.x,origin.y,r*(isHd2d?.26:.14),origin.x,origin.y,r*(isHd2d?1.45:1));
      if(isHd2d){
        // Octopath Traveler HD-2D Twilight Veil: keeps the entire pixel-art map richly visible while framing warm golden lantern pools!
        fog.addColorStop(0,'rgba(12,18,34,0)');
        fog.addColorStop(.32,'rgba(12,18,34,.04)');
        fog.addColorStop(.60,'rgba(12,18,34,.18)');
        fog.addColorStop(.82,'rgba(10,16,32,.36)');
        fog.addColorStop(1,'rgba(9,14,28,.52)');
      }else{
        fog.addColorStop(0,'rgba(0,0,0,0)');
        fog.addColorStop(.18,'rgba(0,0,0,.04)');
        fog.addColorStop(.36,'rgba(0,0,0,.22)');
        fog.addColorStop(.54,'rgba(0,0,0,.52)');
        fog.addColorStop(.72,'rgba(0,0,0,.80)');
        fog.addColorStop(.86,'rgba(0,0,0,.95)');
        fog.addColorStop(1,'rgba(0,0,0,.995)');
      }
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
        // 1d) Fire fields (불장판 & 몬스터 트럭 타이어 화염) brightly illuminate the night fog!
        for(const field of this.fields||[]){
          if(!(field.groundDamage||field.kind==='ember'||field.kind==='fire'||field.kind==='truck_fire'))continue;
          if(!visible(field.x,field.y,this.camera,this.width,this.height,(field.r||60)*2))continue;
          const strength=field.kind==='truck_fire'?Math.max(0,Math.min(1,field.life/Math.max(.01,field.max))):Math.min(1,field.life/.3);
          const p=this.at(field.x,field.y,14);
          const rad=Math.max(field.kind==='truck_fire'?85:150,(field.r||60)*(field.kind==='truck_fire'?2.6:2.05))+Math.sin(nowT*13+field.x*.07)*9;
          f.globalAlpha=(field.kind==='truck_fire'?.82:.96)*strength;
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
      if(field.kind==='truck_fire'){
        const strength=Math.max(0,Math.min(1,life/Math.max(.01,max)));
        const eased=strength*strength; // Smooth natural flame taper down to embers!
        c.save();
        c.translate(x,y);c.rotate(field.angle||0);
        // Scorched charcoal rubber tire track beneath the flames
        c.globalAlpha=Math.min(.72,strength*.85);
        c.fillStyle='#140a07';
        c.fillRect(-20,-7.5,40,15);
        // Hot orange-crimson glow bed shrinking as fire weakens
        const glowR=(field.baseR||24)*(.55+.65*strength);
        if(!this._heatStamp)this._heatStamp=this._makeRadialStamp([[0,'#ff6a18a8'],[.55,'#e03e1278'],[.84,'#8f1c0a38'],[1,'#5e201500']]);
        c.globalAlpha=.90*strength;
        c.drawImage(this._heatStamp,-glowR,-glowR*.72,glowR*2,glowR*1.44);
        // Directional burning tire ember streaks
        for(let i=-1;i<=1;i++){
          const lx=i*11,ly=Math.sin(time*15+x*.1+i*2.1)*3;
          c.globalAlpha=(.35+.58*strength);
          c.fillStyle=i===0?'#ffbe42':'#ff5a18';
          c.beginPath();c.ellipse(lx,ly,(7+eased*6)*strength,(3.5+eased*3)*strength,0,0,TAU);c.fill();
          if(strength>.32){
            c.globalAlpha=.75*eased;c.fillStyle='#fff6b8';
            c.beginPath();c.ellipse(lx,ly,3.5*strength,2.0*strength,0,0,TAU);c.fill();
          }
        }
        c.restore();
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
        const isTruckFire=field.kind==='truck_fire';
        if(!(field.groundDamage||field.kind==='ember'||field.kind==='fire'||isTruckFire))continue;
        if(!visible(field.x,field.y,this.camera,this.width,this.height,field.r+40))continue;
        if(isTruckFire){
          const strength=Math.max(0,Math.min(1,field.life/Math.max(.01,field.max)));
          const cnt=strength>.45?4:strength>.2?2:1;
          for(let i=0;i<cnt;i++){
            const off=(i-(cnt-1)*.5)*10,ca=Math.cos(field.angle||0),sa=Math.sin(field.angle||0);
            const q=this.at(field.x+ca*off,field.y+sa*off,3);
            const wave=Math.sin(time*17+i*3.7+field.x*.08);
            const h=(6+18*strength)+(wave+1)*(3+5*strength);
            const w=(2.8+4.2*strength)+(wave+1)*1.4*strength;
            c.globalAlpha=.88*strength;c.fillStyle='#ff5814';
            c.beginPath();c.moveTo(q.x-w,q.y);c.quadraticCurveTo(q.x-w*.7,q.y-h*.55,q.x+wave*2.6,q.y-h);c.quadraticCurveTo(q.x+w*.7,q.y-h*.5,q.x+w,q.y);c.closePath();c.fill();
            if(strength>.24){
              c.globalAlpha=.94*strength;c.fillStyle='#ffe878';
              c.beginPath();c.moveTo(q.x-w*.55,q.y);c.quadraticCurveTo(q.x-w*.3,q.y-h*.38,q.x+wave*1.4,q.y-h*.68);c.quadraticCurveTo(q.x+w*.3,q.y-h*.35,q.x+w*.55,q.y);c.closePath();c.fill();
            }
          }
          continue;
        }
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
      const shakeX=(kick.x||0)+(recoil.x||0)+(shake?Math.random()*shake*2-shake:0);
      const shakeY=(kick.y||0)+(recoil.y||0)+(shake?Math.random()*shake*2-shake:0);
      this.cx=this.width/2+shakeX;
      this.cy=this.height/2+12+shakeY;
      const pixelMode=globalThis.IronPixelShader?.getMode?.();
      const hd2dEngine=globalThis.IronHD2D?.instance?.();
      const modeWants3D=pixelMode ? (pixelMode.hd2d!==undefined ? pixelMode.hd2d>0.5 : pixelMode.id==='hd2d') : true;
      const useHd2d3D=!!(modeWants3D&&!this.cityFullMap&&(this.battleMap==='city'||this.battleMap==='coast')&&hd2dEngine?.ready);
      if(document.body)document.body.dataset.hd2d=useHd2d3D?'3d':'2d';
      const usePixel=!useHd2d3D&&!!(pixelMode&&pixelMode.pixelSize>1);
      if(useHd2d3D){
        this._hd2d=true;
        IronHD2D.setActive(true);
        globalThis.IronPixelShader?.pipeline?.()?.hideUnderlay?.();
        IronHD2D.updateCamera(this.camera.x,this.camera.y,this.width,this.height,shakeX,shakeY);
        const pass3d=hd2dEngine.resetFrame(this.width,this.height);
        this.ctx=pass3d.spriteCtx;
        this.textLayer=[];
      }else{
        this._hd2d=false;
        globalThis.IronHD2D?.setActive?.(false);
        hd2dEngine?.hideUnderlay?.();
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
      }
      const c=this.ctx;this.ground();
      const propTime=(this.state==='briefing'||this.state==='ended')?this.idleTime:(this.vehicleState?.time||0);
      const demo=this.state==='briefing',actors=[];
      if(demo){for(let i=0;i<9;i++){const a=TAU*i/9+this.idleTime*.025;actors.push({x:Math.cos(a)*(240+i*19),y:Math.sin(a)*(170+i*11),r:12,angle:a+Math.PI,phase:i,kind:i%3===0?'shambler':i%3===1?'walker':'runner',hp:24,maxHp:24,hit:0});}}
      else{for(let i=0;i<this.enemies.length;i++){const e=this.enemies[i];const m=e.kind==='flesh_wall'||e.kind==='raider_truck'?380:e.kind==='raider_tank'?280:160;if(!e.dead&&visible(e.x,e.y,this.camera,this.width,this.height,m))actors.push(e);}}
      this._visibleActors=actors;
      if(useHd2d3D)hd2dEngine.buildWorld(this,propTime);
      this.bloodFloor();
      this.floor(c=>{for(const t of this.tracks){c.save();c.translate(t.x,t.y);c.rotate(t.a);c.globalAlpha=t.life/7*.26;c.fillStyle='#868b96';c.fillRect(-5,-32,10,7);c.fillRect(-5,25,10,7);c.restore();}});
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
      if(!demo){for(const e of actors)if(e.seaBoss&&e.finale&&(!e.leash||e.leash.aggro))this.finalBossWarning(e);}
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
      const rescueVeh=!demo?(g.extraction?.rescue||g.extraction?.missedConvoy||null):null;
      const queue=[...(this.rescues||[]).filter(npc=>!npc.dead).map(npc=>({x:npc.x,y:npc.y,draw:()=>this.rescueNpc(npc)})),...(this.effects?.wreckage||[]).filter(item=>visible(item.x,item.y,this.camera,this.width,this.height,50)).map(item=>({x:item.x,y:item.y,draw:()=>this.vehicleDebris(item)})),...gibList.filter(item=>visible(item.x,item.y,this.camera,this.width,this.height,40)).map(item=>({x:item.x,y:item.y,draw:()=>this.debris(item)})),...casingList.filter(item=>visible(item.x,item.y,this.camera,this.width,this.height,30)).map(item=>({x:item.x,y:item.y,draw:()=>this.debris(item,true)})),...(this.supplies||[]).filter(box=>!box.dead&&(box.airborne||visible(box.x,box.y,this.camera,this.width,this.height,80))).map(box=>({x:box.x,y:box.y,draw:()=>this.supplyCrate(box)})),...(!demo?(this.worldContainers||[]).filter(box=>visible(box.x,box.y,this.camera,this.width,this.height,120)).map(box=>({x:box.x,y:box.y,draw:()=>this.drawLootContainer(box)})):[]),...(!demo?(this.worldTrailers||[]).filter(tr=>visible(tr.x,tr.y,this.camera,this.width,this.height,130)).map(tr=>({x:tr.x,y:tr.y,draw:()=>this.drawCargoTrailer(tr,null)})):[]),...(!demo&&g.extraction?.inv?.trailer?[{x:g.extraction.inv.trailer.x,y:g.extraction.inv.trailer.y,draw:()=>this.drawCargoTrailer(g.extraction.inv.trailer,g)}]:[]),...(!demo?actors.filter(e=>e.raider?.trailer&&visible(e.raider.trailer.x,e.raider.trailer.y,this.camera,this.width,this.height,220)).map(e=>{const sB=e.raider.gradeSpec?.sizeMult||1;const hd=e.kind==='raider_truck'?Math.round(38*4.8*sB):e.kind==='raider_tank'?Math.round(44*3.0*sB):Math.round(37*sB);return {x:e.raider.trailer.x,y:e.raider.trailer.y,draw:()=>this.drawCargoTrailer(e.raider.trailer,{x:e.x,y:e.y,hull:e.angle,hitchDist:hd,raiderCol:e.raider.gradeSpec?.color})};}):[]),...(rescueVeh?[{x:rescueVeh.x,y:rescueVeh.y,draw:()=>this.friendlyRescueVehicle(rescueVeh,propTime)}]:[]),...this.props.map(p=>({x:p.x,y:p.y,draw:()=>this.stone(p)})),...(this.fireProps||[]).map(p=>({x:p.x,y:p.y,draw:()=>this.drawFireProp(p,propTime)})),...this.roadWrecks.map(p=>({x:p.x,y:p.y,draw:()=>IronBattleMaps.drawWreck(this,p)})),...(!useHd2d3D?(this.cityStructures||[]).map(b=>({x:b.x,y:b.y,draw:()=>(this.battleMap==='coast'?IronBattleMaps.coast:IronBattleMaps.city)?.drawStructure?.(this,b,propTime)})):[]),...this.shops.map(p=>({x:p.x,y:p.y,draw:()=>IronBattleMaps.drawStorefront(this,p)})),...(!useHd2d3D?(this.dioramaProps||[]).map(p=>({x:p.x,y:p.y,draw:()=>{if(!globalThis.IronOctopath)return;if(p.kind==='lamp')IronOctopath.drawPixelLamp(this,p.x,p.y,p.color||'#ffcf78',propTime);else if(p.kind==='boat')IronOctopath.drawPixelBoat(this,p.x,p.y,p.seed||.5);else if(p.kind==='tree')IronOctopath.drawPixelTree(this,p.x,p.y,p.seed||.5,p.variant||'oak');else IronOctopath.drawPixelProp?.(this,p);}})):[]),...this.trees.filter(tree=>visible(tree.x,tree.y,this.camera,this.width,this.height,150)).map(tree=>({x:tree.x,y:tree.y,draw:()=>IronBattleMaps.drawTree(this,tree)})),...actors.map(e=>({x:e.x,y:e.y,isEnemy:true,draw:()=>this.zombie(e,propTime)})),{x:g.x,y:g.y,isPlayer:true,draw:()=>this.vehicle(g,this.armory,demo?1.5:1,demo)}];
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
      queue.sort((a,b)=>depth(a.x,a.y)-depth(b.x,b.y));
      if(useHd2d3D&&hd2dEngine.fgBuildings.length){
        const frontCtx=hd2dEngine.spriteCtx,behCtx=hd2dEngine.spriteBehindCtx,enCtx=hd2dEngine.enemyBehindCtx;
        for(const item of queue){
          const behind=hd2dEngine.isBehindFgBuilding(item.x,item.y,item.isPlayer?44:30);
          this.ctx=behind?(item.isEnemy?enCtx:behCtx):frontCtx;
          item.draw();
        }
        this.ctx=frontCtx;
      }else{
        for(const item of queue)item.draw();
      }
      if(!useHd2d3D&&this.utilityPoles?.length){
        const byLine=Object.create(null);
        for(const p of this.utilityPoles)(byLine[p.lineId||'misc']||=[]).push(p);
        for(const lid of Object.keys(byLine)){
          const list=byLine[lid].sort((a,b)=>(a.order??a.u)-(b.order??b.u));
          for(let i=0;i<list.length-1;i++){
            const a=list[i],b=list[i+1],d=Math.hypot(b.u-a.u,b.v-a.v);
            if(d<80||d>1080)continue;
            const az=(a.h||140)-14,bz=(b.h||140)-14,sag=Math.min(48,d*((a.broken||b.broken)?.07:.03)),pts=[];
            for(let k=0;k<=8;k++){const t=k/8;pts.push([a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,az+(bz-az)*t-sag*Math.sin(t*Math.PI)]);}
            this.line(pts,'#1c202aaa',1.0);
          }
        }
      }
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
      if(!useHd2d3D){
        this.fog(g);
        if(globalThis.IronOctopath?.drawHd2dAtmosphere)IronOctopath.drawHd2dAtmosphere(this,g,propTime);
        if(!demo&&!(typeof g.deathTime==='number'&&g.deathTime>=.12))this.vehicleHeadlightsFloor(g);
        this.drawNpcFlashlightsPostFog(g,demo);
        this.drawFireAndBloodGlowPostFog(propTime);
      }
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
      if(!demo)this.drawExtractionFloor(g,this.vehicleState.time||0);
      if(useHd2d3D){
        // Now that ALL ground decals (fields, extraction flare zone, chainsaw arcs, rings) & bright sprites (bullets, blasts, flames, lightning) are drawn,
        // run the full 4-pass WebGL 3D HD-2D render (3D World -> Reflective Water -> 3D Decals -> 3D Billboards -> Sprite Composite -> HDR Bloom -> Optical Tilt-Shift DoF)!
        hd2dEngine.render(mainCtx.canvas,this,g,propTime);
        this.ctx=mainCtx;
        mainCtx.setTransform(this.dpr,0,0,this.dpr,0,0);
        mainCtx.clearRect(0,0,this.width,this.height);
      }
      if(!demo)this.drawWorldLootPostFog(g,this.vehicleState.time||0);
      if(!demo)this.drawExtractionOverlays(g,this.vehicleState.time||0);
      if(!demo)this.drawTopmostHostileThreats(this.vehicleState.time||0);
      this.damageFeedback();
      if(this.textLayer){for(const fn of this.textLayer)fn(mainCtx);this.textLayer=null;}
      for(const text of this.texts)this.floatingText(text);
      if(this.state==='playing'){this.boostMeter(g);this.drawQuestTargets();this.drawDirectionIndicators();const mapApi=this.battleMap==='coast'?IronBattleMaps.coast:this.battleMap==='city'?IronBattleMaps.city:null;if(mapApi){mapApi.drawMinimap?.(this,g);this.drawQuickConsumablesHud(g);}}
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
