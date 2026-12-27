/* Walkable Midgar-slums-inspired Rustbelt settlement, projected with the combat scene's quarter view. */
(() => {
  'use strict';
  const {project,Scene}=IronQuarter;
  const bounds={left:-510,right:530,top:-430,bottom:410};
  const arrival={x:-24,y:218};
  const parked={id:'parked',name:'내 차량',x:-102,y:42,hull:-.1,color:'#e5c38b'};
  const annex={x:320,y:158,w:184,d:174};
  const gate={id:'gate',name:'출격문',prompt:'출격 준비',x:10,y:336,color:'#e8d8b0',type:'gate'};
  const gateFrame={left:-66,right:86,y:382};
  const alertStyles={
    ready:{label:'완료 보고 가능',fill:'#ffdc91'},
    new:{label:'수락할 의뢰',fill:'#f2c983'},
    claim:{label:'받을 뽑기권 있음',fill:'#ffdc91'},
    draw:{label:'부착물 뽑기 가능',fill:'#f1cb88'},
    gift:{label:'받을 선물',fill:'#a6ded3'}
  };
  const stations=[
    {id:'garage',name:'정비소',prompt:'차량 영구 강화',x:-156,y:122,color:'#78cbc0',type:'wrench',direction:.7,
      look:{fit:1.08,gear:'goggles',coat:'#44595c',vest:'#334144',trim:'#78cbc0',hair:'#38302b',shade:'#615147',skin:'#cfa082',pants:'#3b4245'}},
    {id:'stash',name:'보관 창고',prompt:'200칸 창고 정리 · 업그레이드 재료',x:-52,y:128,color:'#f2c66d',type:'stash',locker:true},
    {id:'story',name:'통신소',prompt:'메인 스토리 · 기지 의뢰',x:-224,y:-162,color:'#c1b9ef',type:'radio',direction:.95,
      look:{fit:.94,gear:'headset',coat:'#4c4e70',vest:'#343652',trim:'#c1b9ef',hair:'#252638',shade:'#55587a',skin:'#e6c2b0',pants:'#35384d'}},
    {id:'gunsmith',name:'무기점 · 총기 상인',prompt:'총기 제작 · 외형 변경',x:208,y:-88,color:'#93c9b0',type:'gunsmith',direction:1.35,
      look:{fit:1.06,gear:'scarf',coat:'#3b4754',vest:'#5b4b3d',trim:'#93c9b0',hair:'#323038',shade:'#5b5866',skin:'#cfa080',pants:'#3f404c'}},
    {id:'merchant',name:'부품 상인 수현',prompt:'뽑기권 수령 · 부착물 뽑기',x:166,y:126,color:'#d8aa72',type:'merchant',direction:2.15,
      look:{fit:.92,gear:'swept',coat:'#687257',vest:'#9c6e3f',trim:'#e2ac6d',hair:'#2b2727',shade:'#534945',skin:'#e3bfa4',pants:'#585343'}},
    gate
  ];
  const buildings=[
    {x:-108,y:-420,w:64,d:64,h:192,roof:'#3d3839',wall:'#312c2d',rust:'#7c4b35',kind:'pylon'},
    {x:-12,y:-404,w:84,d:84,h:126,roof:'#444a48',wall:'#323a3a',rust:'#6e4938',kind:'tank'},
    {x:344,y:-418,w:68,d:68,h:186,roof:'#3d3839',wall:'#312c2d',rust:'#7c4b35',kind:'pylon'},
    {x:-350,y:-336,w:202,d:130,h:106,roof:'#4f4743',wall:'#3a3437',rust:'#8f533a',kind:'relay'},
    {x:-488,y:-202,w:96,d:158,h:72,roof:'#6e4c3c',wall:'#4a3832',rust:'#965339',kind:'traincar'},
    {x:-352,y:-16,w:162,d:140,h:78,roof:'#6c5342',wall:'#3d3c3b',rust:'#96583e',kind:'garage'},
    {x:112,y:-252,w:200,d:122,h:98,roof:'#694a3c',wall:'#43332d',rust:'#9d573b',kind:'weaponshop'},
    {x:382,y:-282,w:124,d:134,h:112,roof:'#634c43',wall:'#3a3536',rust:'#8d513b',kind:'tavern'},
    {x:204,y:10,w:112,d:84,h:66,roof:'#725942',wall:'#453d34',rust:'#9a5d3d',kind:'partsstall'},
    {x:408,y:-32,w:92,d:96,h:58,roof:'#685948',wall:'#423c36',rust:'#8a523c',kind:'shack'}
  ];
  const crates=[
    [-322,166,36,30,24],[-280,168,30,28,18],[-456,18,28,30,32],
    [116,-296,34,34,26],[156,-304,32,30,32],[328,18,30,34,22],
    [360,14,32,28,30],[188,294,36,34,20],[-328,292,46,28,30],
    [-278,296,44,34,24]
  ].map(([x,y,w,d,h])=>({x,y,w,d,h}));
  const barrels=[
    {x:56,y:52,w:22,d:22,h:28,lit:true},
    {x:-248,y:228,w:22,d:22,h:28,lit:true},
    {x:342,y:-96,w:22,d:22,h:28,lit:true}
  ];
  const posts=[
    {x:-248,y:-176,color:'#c2b4ff'},
    {x:-146,y:164,color:'#ffb969'},
    {x:88,y:-106,color:'#ffbe73'},
    {x:86,y:112,color:'#ffb766'},
    {x:148,y:318,color:'#f2c67c'},
    {x:-128,y:-322,color:'#63e6ab'}
  ];
  const barriers=[
    {x:-486,y:-420,w:370,d:12,h:34},{x:82,y:-420,w:254,d:12,h:34},{x:418,y:-420,w:102,d:12,h:34},
    {x:520,y:-404,w:10,d:790,h:32},{x:-504,y:-404,w:10,d:790,h:32},
    {x:-498,y:394,w:422,d:12,h:36},{x:90,y:394,w:436,d:12,h:36},
    {x:annex.x,y:annex.y,w:annex.w,d:8,h:22},{x:annex.x,y:annex.y,w:8,d:annex.d,h:22},
    {x:annex.x+annex.w,y:annex.y,w:8,d:annex.d,h:22},
    {x:annex.x,y:annex.y+annex.d,w:annex.w,d:8,h:22}
  ];
  const obstacles=[...buildings,...crates,...barriers,...barrels,{x:parked.x-62,y:parked.y-31,w:122,d:63}];
  const slab=(x,y,w,d,z=0)=>[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]];
  const base=o=>slab(o.x,o.y,o.w,o.d).map(p=>p.slice(0,2));
  const noise=(x,y)=>{const n=Math.sin(x*137.15+y*71.973)*43758.547;return n-Math.floor(n);};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const baseZoom=width=>clamp(width/960,.66,1.2);
  function walkable(x,y,r=11){
    if(x-r<bounds.left||x+r>bounds.right||y-r<bounds.top||y+r>bounds.bottom)return false;
    return !obstacles.some(o=>{
      const dx=x-clamp(x,o.x,o.x+o.w),dy=y-clamp(y,o.y,o.y+o.d);
      return dx*dx+dy*dy<r*r;
    });
  }
  // Topological isometric painter's sort for AABBs (+x down-right, +y down-left).
  function sortProps(items){
    const n=items.length;
    items.sort((a,b)=>(a.minX+a.maxX+a.minY+a.maxY)-(b.minX+b.maxX+b.minY+b.maxY));
    const adj=Array.from({length:n},()=>[]);
    const indeg=new Int32Array(n);
    for(let i=0;i<n;i++){
      const a=items[i];
      for(let j=i+1;j<n;j++){
        const b=items[j];
        const aBefore=(a.maxX<=b.minX+.5&&a.minY<b.maxY-.5)||(a.maxY<=b.minY+.5&&a.minX<b.maxX-.5);
        const bBefore=(b.maxX<=a.minX+.5&&b.minY<a.maxY-.5)||(b.maxY<=a.minY+.5&&b.minX<a.maxX-.5);
        if(aBefore&&!bBefore){adj[i].push(j);indeg[j]++;}
        else if(bBefore&&!aBefore){adj[j].push(i);indeg[i]++;}
      }
    }
    const ready=[],out=[];
    for(let i=0;i<n;i++)if(!indeg[i])ready.push(i);
    while(ready.length){
      const idx=ready.shift();
      out.push(items[idx]);
      for(const next of adj[idx])if(--indeg[next]===0){
        let pos=ready.length;
        while(pos>0&&ready[pos-1]>next)pos--;
        ready.splice(pos,0,next);
      }
    }
    if(out.length<n)for(let i=0;i<n;i++)if(indeg[i]>0)out.push(items[i]);
    return out;
  }
  // The first routes are closest to the player's arrival point.
  const stops=[[-44,148],[18,140],[-212,186],[112,-14],[-178,280],[-88,-132],[124,-100],[-72,324],[252,138],[-16,-244]];
  const usualCount=stops.length;
  for(let y=bounds.top+62;y<bounds.bottom-44;y+=76){
    for(let x=bounds.left+58;x<bounds.right-44;x+=76){
      if(x>=annex.x-8&&x<=annex.x+annex.w+8&&y>=annex.y-8&&y<=annex.y+annex.d+8)continue;
      if(walkable(x,y,22)&&stops.every(([a,b])=>Math.hypot(x-a,y-b)>64)&&
        stations.every(s=>Math.hypot(x-s.x,y-s.y)>84))stops.push([x,y]);
    }
  }
  function contactActors(progress,previous=[]){
    const ordered=IronCrew.CHARACTERS.filter(character=>IronBaseCampaign.canVisit(progress,character.id))
      .map(character=>{
        const alert=IronBaseCampaign.contactAlert(progress,character.id);
        return {character,alert,priority:IronBaseCampaign.contactPriority(progress,character.id,alert)};
      }).sort((a,b)=>b.priority-a.priority);
    const actionable=ordered.filter(({alert})=>alert==='ready'||alert==='new').length;
    const roster=ordered.slice(0,Math.max(usualCount,actionable));
    const actors=new Map(previous.map(npc=>[npc.id,npc]));
    const occupied=new Set(roster.map(({character})=>actors.get(character.id)?.home));
    const available=stops.map((_,i)=>i).filter(i=>!occupied.has(i));
    return roster.map(({character:c})=>{
      const npc=actors.get(c.id);
      if(npc)return npc;
      const i=available.shift();
      const [x,y]=stops[i];
      const path=Array.from({length:4},(_,index)=>{
        const angle=i*.79+index*Math.PI/2,next={x:x+Math.cos(angle)*24,y:y+Math.sin(angle)*22};
        return walkable(next.x,next.y)?next:{x,y};
      });
      return {id:c.id,type:'contact',name:c.name,prompt:'대화하기',color:c.color,look:IronCrew.appearance(c.id),
        x,y,home:i,step:0,walkBlend:0,direction:i%2===0?-.7:2,path,target:i%4,wait:.5+i%5*.38,moving:false};
    });
  }
  function roam(npc,dt){
    npc.moving=false;
    if(npc.wait>0){
      npc.wait-=dt;
      npc.walkBlend=Math.max(0,(npc.walkBlend||0)-dt*5);
      return;
    }
    const next=npc.path[npc.target],dx=next.x-npc.x,dy=next.y-npc.y,distance=Math.hypot(dx,dy);
    if(distance<=1){
      npc.target=(npc.target+1)%npc.path.length;npc.wait=.7+(npc.target%3)*.5;
      npc.walkBlend=Math.max(0,(npc.walkBlend||0)-dt*5);
      return;
    }
    const travel=Math.min(distance,22*dt),x=npc.x+dx/distance*travel,y=npc.y+dy/distance*travel;
    if(!walkable(x,y)){
      npc.target=(npc.target+1)%npc.path.length;npc.wait=.65;
      npc.walkBlend=Math.max(0,(npc.walkBlend||0)-dt*5);
      return;
    }
    npc.x=x;npc.y=y;npc.direction=Math.atan2(dy,dx);npc.step+=travel*.17;npc.moving=true;
    npc.walkBlend=Math.min(1,(npc.walkBlend||0)+dt*6);
  }
  class Settlement {
    constructor(ctx){this.scene=new Scene(ctx);this.ctx=ctx;this.reset();}
    reset(progress){
      this.contacts=contactActors(progress);
      this.rosterProgress=progress;
      this.alertProgress=null;
      this.questMarkers=[];
      this.player={...arrival,step:0,walkBlend:0,direction:-Math.PI/2,moving:false,look:IronCrew.playerAppearance};
      this.camera={x:arrival.x+6,y:arrival.y-76};this.clock=0;
    }
    refreshContacts(progress){
      if(this.rosterProgress===progress)return;
      this.contacts=contactActors(progress,this.contacts);
      this.rosterProgress=progress;
      this.alertProgress=null;
    }
    update(direction,dt,reducedMotion=false){
      const p=this.player,move=Math.hypot(direction.x,direction.y);
      p.moving=false;
      if(move){
        p.direction=Math.atan2(direction.y,direction.x);
        let remaining=Math.min(.25,dt);
        while(remaining>0){
          const step=Math.min(1/60,remaining),oldX=p.x,oldY=p.y;
          const x=p.x+direction.x*176*step,y=p.y+direction.y*176*step;
          if(walkable(x,p.y))p.x=x;
          if(walkable(p.x,y))p.y=y;
          const traveled=Math.hypot(p.x-oldX,p.y-oldY);
          p.step+=traveled*.10;p.moving||=traveled>0;
          remaining-=step;
        }
      }
      p.walkBlend=p.moving?Math.min(1,(p.walkBlend||0)+dt*8):Math.max(0,(p.walkBlend||0)-dt*7);
      const follow=reducedMotion?1:Math.min(1,dt*7);
      this.camera.x+=(p.x+6-this.camera.x)*follow;
      this.camera.y+=(p.y-65-this.camera.y)*follow;
      for(const npc of this.contacts)roam(npc,dt);
      this.clock+=dt;
    }
    contactMarkers(progress){
      if(this.alertProgress!==progress){
        this.alertProgress=progress;
        this.questMarkers=[...stations,...this.contacts].flatMap(npc=>{
          const kind=npc.type==='contact'?IronBaseCampaign.contactAlert(progress,npc.id):IronBaseCampaign.stationAlert(progress,npc.id);
          return kind?[{npc,kind}]:[];
        });
      }
      return this.questMarkers;
    }
    nearby(){
      let closest=null,distance=64;
      for(const station of stations){
        const d=Math.hypot(station.x-this.player.x,station.y-this.player.y);
        if(d<distance){closest=station;distance=d;}
      }
      if(closest)return closest;
      distance=51;
      for(const npc of this.contacts){
        const d=Math.hypot(npc.x-this.player.x,npc.y-this.player.y);
        if(d<distance){closest=npc;distance=d;}
      }
      if(closest)return closest;
      const {x,y}=this.player;
      return x>=gateFrame.left-9&&x<=gateFrame.right+9&&y>=gate.y-70&&y<=gateFrame.y+19?gate:null;
    }
    gateButtonPoint(width,height){
      const zoom=baseZoom(width);
      const p=project((gateFrame.left+gateFrame.right)/2-this.camera.x,gateFrame.y-this.camera.y,77);
      return {x:width/2+p.x*zoom,y:height*.51+p.y*zoom};
    }
    box(x,y,w,d,h,top,wall,z=0,edge='#1b1819'){
      this.scene.prism(base({x,y,w,d}),z,z+h,top,wall,edge);
    }
    ground(lampsOn,flicker){
      const s=this.scene;
      s.floor(c=>{
        // Deep Midgar under-plate shadow soil
        c.fillStyle='#191516';c.fillRect(bounds.left-140,bounds.top-120,1320,1100);
        // Packed rust-ochre slum dirt
        c.fillStyle='#312722';c.fillRect(-485,-405,1000,795);
        // Subtle darker damp drainage pockets
        c.fillStyle='#27211f';c.fillRect(-450,-380,940,120);c.fillRect(-445,255,920,125);

        // Sunken Mako drainage culvert & rusted iron grating across central slum alley
        c.fillStyle='#141f1c';c.fillRect(-175,-122,520,26);
        const makoGlow=c.createLinearGradient(-175,-109,345,-109);
        makoGlow.addColorStop(0,'#2b7a5e22');makoGlow.addColorStop(.5,'#4ee6a63d');makoGlow.addColorStop(1,'#2b7a5e18');
        c.fillStyle=makoGlow;c.fillRect(-170,-118,510,18);
        c.strokeStyle='#393b37';c.lineWidth=2;
        for(let gx=-166;gx<342;gx+=14){c.beginPath();c.moveTo(gx,-122);c.lineTo(gx,-96);c.stroke();}
        c.strokeStyle='#5a4b3f';c.lineWidth=1.5;c.strokeRect(-175,-122,520,26);

        // Main slum roads: patched steel plates & worn compacted earth
        c.fillStyle='#3f342d';c.fillRect(-74,-345,164,735);
        c.fillStyle='#3d332c';c.fillRect(-360,-94,740,92);
        const plates=[
          [-68,145,150,96],[-68,244,150,98],[-68,42,150,98],[-68,-58,150,96],
          [86,-102,226,92],[86,98,145,92],[-210,104,138,78],[-256,-195,148,74]
        ];
        for(const [px,py,pw,pd] of plates){
          c.fillStyle='#3c3836';c.fillRect(px,py,pw,pd);
          c.strokeStyle='#241e1d';c.lineWidth=1.4;c.strokeRect(px,py,pw,pd);
          c.strokeStyle='#7a635036';c.lineWidth=1;c.strokeRect(px+3,py+3,pw-6,pd-6);
          c.fillStyle='#6b594b66';
          for(const rx of [px+7,px+pw-9])for(const ry of [py+7,py+pd-9])c.fillRect(rx,ry,2.5,2.5);
        }

        // Wooden plank boardwalks in front of Weapon Shop, Parts Stall, and Comms Shack
        const decks=[
          [110,-128,204,48],[146,96,170,40],[-336,-204,186,44]
        ];
        for(const [dx,dy,dw,dd] of decks){
          c.fillStyle='#4a3627';c.fillRect(dx,dy,dw,dd);
          c.strokeStyle='#231710';c.lineWidth=1.2;c.strokeRect(dx,dy,dw,dd);
          for(let px=dx+11;px<dx+dw;px+=11){
            c.fillStyle=noise(px,dy)>.5?'#5c4330':'#3e2d20';
            c.fillRect(px-10,dy+2,9,dd-4);
          }
          c.fillStyle='#2a1e16';c.fillRect(dx,dy+dd-4,dw,3);
        }

        // Parked vehicle steel repair pad
        c.fillStyle='#2c2b2c';c.fillRect(parked.x-72,parked.y-40,144,80);
        c.strokeStyle='#d69d5a80';c.lineWidth=1.8;c.strokeRect(parked.x-71,parked.y-38,142,76);
        for(let i=-64;i<70;i+=16){c.fillStyle='#d69d5a70';c.fillRect(parked.x+i,parked.y+33,8,3);}

        // Annex expansion scrapyard lot
        c.fillStyle='#2e2824';c.fillRect(annex.x,annex.y,annex.w,annex.d);
        c.save();c.beginPath();c.rect(annex.x+7,annex.y+7,annex.w-14,annex.d-14);c.clip();
        c.strokeStyle='#b8863e38';c.lineWidth=6;
        for(let i=-190;i<240;i+=26){c.beginPath();c.moveTo(annex.x+i,annex.y);c.lineTo(annex.x+i+202,annex.y+203);c.stroke();}
        c.restore();

        // Scattered slum grime, rust patches, and oil stains
        for(let y=-390;y<398;y+=27)for(let x=-492;x<516;x+=31){
          const n=noise(x,y);
          if(n<.32)continue;
          c.fillStyle=n<.56?'#1d171588':n<.80?'#8d573a2c':'#9c886826';
          c.fillRect(x+n*19,y+n*23,2+n*11,1+n*4);
          if(n>.93){c.fillStyle='#6d4c3b48';c.fillRect(x+10,y+8,20,3);c.fillRect(x+28,y+8,2,8);}
        }

        // Hazard lane chevrons leading south to the Exit Gate
        c.strokeStyle='#c2975852';c.lineWidth=1.3;
        for(const x of [-44,58]){c.beginPath();c.moveTo(x,180);c.lineTo(x,386);c.stroke();}
        c.fillStyle='#c49550';
        for(let y=200;y<376;y+=22){c.fillRect(-51,y,7,10);c.fillRect(61,y,7,10);}

        // Rusted Sector 7 Rail Track along the west edge
        c.fillStyle='#2b211c';c.fillRect(-474,-404,64,678);
        c.fillStyle='#594234';for(let y=-398;y<270;y+=16)c.fillRect(-476,y,68,5);
        c.fillStyle='#8c7462';c.fillRect(-464,-404,3.5,678);c.fillRect(-420,-404,3.5,678);
        c.fillStyle='#b89e8655';c.fillRect(-463,-404,1.2,678);c.fillRect(-419,-404,1.2,678);

        // Warm shopfront spill lights on the ground
        const groundSpills=[
          {x:210,y:-104,r:132,color:'#ffad5c',a:'58'},
          {x:210,y:-112,r:78,color:'#6fe8b6',a:'2b'},
          {x:246,y:112,r:96,color:'#f2b368',a:'42'},
          {x:-248,y:-188,r:98,color:'#b7a8ff',a:'38'},
          {x:-242,y:126,r:104,color:'#ffc373',a:'3d'},
          {x:32,y:-304,r:94,color:'#58e8a8',a:'36'}
        ];
        for(const sp of groundSpills){
          const g=c.createRadialGradient(sp.x,sp.y,4,sp.x,sp.y,sp.r);
          g.addColorStop(0,sp.color+sp.a);g.addColorStop(1,sp.color+'00');
          c.fillStyle=g;c.fillRect(sp.x-sp.r,sp.y-sp.r,sp.r*2,sp.r*2);
        }
        // Streetlamp & burn barrel ground light pools
        for(const lamp of posts){
          const r=lampsOn?128:98;
          const glow=c.createRadialGradient(lamp.x,lamp.y,2,lamp.x,lamp.y,r);
          glow.addColorStop(0,lamp.color+(lampsOn?'66':'45'));glow.addColorStop(1,lamp.color+'00');
          c.fillStyle=glow;c.fillRect(lamp.x-r,lamp.y-r,r*2,r*2);
        }
        for(const b of barrels){
          const r=82+flicker*10;
          const glow=c.createRadialGradient(b.x+11,b.y+11,2,b.x+11,b.y+11,r);
          glow.addColorStop(0,'#ff8f3a6e');glow.addColorStop(.5,'#e062242c');glow.addColorStop(1,'#e0622400');
          c.fillStyle=glow;c.fillRect(b.x+11-r,b.y+11-r,r*2,r*2);
        }
      });
    }
    barrel(o,flicker){
      const s=this.scene,{x,y,w,d,h}=o;
      s.shadow(x+w*.5,y+d*.5,15,11,.42);
      this.box(x,y,w,d,h,'#3d2c26','#5b3b2e',0,'#1e1412');
      s.line([[x,y+d+.5,h*.35],[x+w,y+d+.5,h*.35]],'#2a1d19',2);
      s.line([[x,y+d+.5,h*.72],[x+w,y+d+.5,h*.72]],'#2a1d19',2);
      // Glowing ember fire inside barrel
      const cx=x+w*.5,cy=y+d*.5;
      s.polygon([[x+3,y+3,h],[x+w-3,y+3,h],[x+w-3,y+d-3,h],[x+3,y+d-3,h]],'#ff8933','#301912',1);
      const flameH=12+flicker*6;
      s.polygon([[cx-6,cy,h+1],[cx,cy-4,h+flameH],[cx+6,cy,h+1]],'#ff9d3b');
      s.polygon([[cx-3,cy,h+1],[cx,cy-2,h+flameH*.72],[cx+3,cy,h+1]],'#fff0a8');
      this.glow(cx,cy,h+8,'#ff943b',20+flicker*5);
    }
    building(o,networkOn,flicker){
      const s=this.scene,c=this.ctx,{x,y,w,d,h}=o,front=y+d,right=x+w;
      if(o.kind==='pylon'){
        // Monumental Midgar Plate Support Steel Girder
        s.shadow(x+w*.5,y+d*.5,w*.68,d*.68,.42);
        this.box(x-6,y-6,w+12,d+12,18,'#4f4640','#312b2a',0,'#191616');
        this.box(x,y,w,d,h-18,o.roof,o.wall,18,'#1b1819');
        for(let z=28;z<h-10;z+=28){
          s.line([[x,front+.6,z],[right,front+.6,z+26]],'#5c4c42',2.2);
          s.line([[right,front+.6,z],[x,front+.6,z+26]],'#5c4c42',2.2);
          s.line([[x,front+.6,z],[right,front+.6,z]],'#7a6454',1.8);
          s.line([[right+.6,y,z],[right+.6,front,z+26]],'#4a3f3a',1.8);
        }
        // Yellow-black hazard band at base
        s.polygon([[x,front+.7,18],[right,front+.7,18],[right,front+.7,27],[x,front+.7,27]],'#c9963c','#221c18',1);
        for(let hx=x+6;hx<right-6;hx+=14)s.line([[hx,front+.9,18],[hx+6,front+.9,27]],'#221c18',3.5);
        this.glow(x+w*.5,front,h-12,'#ff694a',12);
        return;
      }
      if(o.kind==='tank'){
        // Midgar Mako / Coolant Industrial Tank with glowing emerald sight-glass
        s.shadow(x+w*.5,y+d*.5,w*.65,d*.65,.38);
        this.box(x-4,y-4,w+8,d+8,14,'#4a4844','#2e3130',0);
        this.box(x,y,w,d,h-14,o.roof,o.wall,14);
        this.box(x-3,y-3,w+6,d+6,6,'#595d57','#303736',h-4);
        for(let z=34;z<h-12;z+=24){
          s.line([[x,front+.6,z],[right,front+.6,z]],'#6d655b',2.5);
          s.line([[right+.6,y,z],[right+.6,front,z]],'#524d47',2);
        }
        // Glowing Mako emerald sight-glass tube
        const gx=x+w*.5;
        s.polygon([[gx-7,front+.8,24],[gx+7,front+.8,24],[gx+7,front+.8,h-20],[gx-7,front+.8,h-20]],'#1b362e','#6d7a72',1.6);
        s.polygon([[gx-4.5,front+1,26],[gx+4.5,front+1,26],[gx+4.5,front+1,h-32],[gx-4.5,front+1,h-32]],'#52e6a6');
        this.glow(gx,front+2,h*.52,'#58f0b0',24);
        // Horizontal overhead industrial pipes connecting out from the tank
        s.line([[x-36,y+d*.5,h*.62],[x,y+d*.5,h*.62]],'#525b58',7);
        s.line([[right,y+d*.5,h*.62],[right+56,y+d*.5,h*.62]],'#525b58',7);
        s.line([[right,y+d*.5,h*.62+2],[right+56,y+d*.5,h*.62+2]],'#88948e',1.6);
        return;
      }
      if(o.kind==='traincar'){
        // Iconic FF7 Sector 7 Slums Repurposed Freight Train Car Shack!
        s.shadow(x+w*.52,y+d*.5,w*.62,d*.62,.38);
        // Undercarriage & bogie wheels
        this.box(x+6,y+8,w-12,d-16,12,'#2a2626','#1c1a1a',0);
        // Rusty corrugated steel train car body
        this.box(x,y,w,d,h-16,o.roof,o.wall,12);
        // Arched metal roof cap
        this.box(x+6,y-2,w-12,d+4,9,'#7d5a46','#4d372d',h-4);
        // Faded ochre stripe along side (Shinra/Midgar rail stripe!)
        s.polygon([[right+.6,y+4,30],[right+.6,front-4,30],[right+.6,front-4,38],[right+.6,y+4,38]],'#c78c4888');
        for(let j=12;j<d-8;j+=14)s.line([[right+.6,y+j,14],[right+.6,y+j,h-6]],'#2e221e',1.2);
        // Warm illuminated train windows on the east side facing the street
        for(const wy of [y+32,y+76,y+118]){
          s.polygon([[right+.8,wy-11,42],[right+.8,wy+11,42],[right+.8,wy+11,56],[right+.8,wy-11,56]],'#f0a6529c','#291f1c',1.8);
          s.line([[right+.9,wy,42],[right+.9,wy,56]],'#2b201c',1.4);
        }
        // Sliding cargo door on south end + small awning
        s.polygon([[x+w*.24,front+.6,12],[x+w*.76,front+.6,12],[x+w*.76,front+.6,56],[x+w*.24,front+.6,56]],'#2a221f','#8e664b',1.6);
        this.box(x+w*.3,y+24,18,22,14,'#59524d','#393533',h+4);
        return;
      }
      if(o.kind==='weaponshop'){
        // ★ FF7 Midgar Slums WEAPON SHOP (무기상인의 무기점) ★
        s.shadow(x+w*.52,y+d*.52,w*.64,d*.68,.4);
        // Concrete & timber foundation plinth
        this.box(x-4,y-3,w+8,d+6,9,'#4b413b','#2b2523',0);
        // Main weathered corrugated iron shop body
        this.box(x,y,w,d,h-10,o.roof,o.wall,9);
        // Layered mismatched corrugated iron roof (Midgar patchwork!)
        this.box(x-6,y-6,w+12,d+12,8,'#6c4c3d','#382822',h-2);
        this.box(x+8,y+4,w*.56,d*.52,7,'#55635c','#303a37',h+5);
        // Roof ribs & scrap metal patches
        for(let j=0;j<d;j+=10){
          const at=y+j;
          s.line([[x-4,at,h+6],[right+5,at,h+6]],noise(x,j)>.45?'#b98e6844':'#241c1a88',1.2);
        }
        // Vertical corrugated siding & rust streaks
        for(let j=10;j<w-6;j+=12){
          const at=x+j,v=noise(at,front);
          s.line([[at,front+.5,10],[at,front+.5,h-5]],v>.64?o.rust:'#261d1b',v>.64?2.4:1.1);
        }
        for(let j=10;j<d-4;j+=14)s.line([[right+.5,y+j,10],[right+.5,y+j,h-5]],'#281f1d',1.1);

        // Open-air illuminated Weapon Display Alcove on the left/center-left of the facade!
        const winL=x+16,winR=x+108,winB=26,winT=68;
        s.polygon([[winL,front+.6,winB],[winR,front+.6,winB],[winR,front+.6,winT],[winL,front+.6,winT]],'#241a15','#8d6b4c',2);
        // Warm recessed pegboard back wall
        s.polygon([[winL+3,front+.8,winB+2],[winR-3,front+.8,winB+2],[winR-3,front+.8,winT-3],[winL+3,front+.8,winT-3]],'#453023');
        // Mounted weapon silhouettes on the display rack (rifles & pistols!)
        // Top rifle
        s.line([[winL+12,front+1.1,56],[winR-14,front+1.1,56]],'#1a1c20',5);
        s.line([[winL+14,front+1.2,56],[winL+42,front+1.2,56]],'#a7875c',2.6);
        s.line([[winL+42,front+1.2,56],[winR-16,front+1.2,56]],'#b6c4c6',2.2);
        s.line([[winL+44,front+1.2,56],[winL+41,front+1.2,49]],'#7d8d91',2.6);
        // Second rifle below
        s.line([[winL+16,front+1.1,44],[winR-18,front+1.1,44]],'#1a1c20',4.5);
        s.line([[winL+18,front+1.2,44],[winR-20,front+1.2,44]],'#8cb5a8',2.2);
        s.line([[winL+48,front+1.2,44],[winL+46,front+1.2,37]],'#d6a667',2.4);
        // Sidearm pistols on lower right
        s.line([[winL+22,front+1.1,33],[winL+38,front+1.1,33]],'#d1b07d',3.2);
        s.line([[winL+24,front+1.1,33],[winL+22,front+1.1,28]],'#5e4a38',2.4);
        s.line([[winL+58,front+1.1,33],[winL+74,front+1.1,33]],'#9fb8b6',3.2);
        s.line([[winL+60,front+1.1,33],[winL+58,front+1.1,28]],'#5e4a38',2.4);
        // Display showcase glass sheen & counter ledge
        s.line([[winL+8,front+1.3,winT-4],[winL+22,front+1.3,winB+4]],'#ffd99a30',3);
        this.box(winL-4,front-1,winR-winL+8,14,19,'#7d5c40','#4c3726',8,'#211712');
        s.line([[winL-4,front+13,27],[winR+4,front+13,27]],'#caa06e',1.8);

        // Shop Entrance Door (right half of facade) with warm interior light spilling out
        const doorX=x+148;
        s.polygon([[doorX-22,front+.6,9],[doorX+22,front+.6,9],[doorX+22,front+.6,60],[doorX-22,front+.6,60]],'#261b14','#a27c54',1.8);
        s.polygon([[doorX-16,front+.9,36],[doorX+16,front+.9,36],[doorX+16,front+.9,54],[doorX-16,front+.9,54]],'#ffb866a8','#2c2019',1.6);
        s.line([[doorX,front+1,36],[doorX,front+1,54]],'#2e221b',1.6);
        for(let j=14;j<34;j+=6)s.line([[doorX-19,front+.9,j],[doorX+19,front+.9,j]],'#5d4838',1.3);

        // Projecting Striped Rusty Corrugated Awning spanning the full shopfront!
        s.polygon([[x+6,front+.8,76],[right-6,front+.8,76],[right-4,front+36,64],[x+4,front+36,64]],'#8d442d','#301c16',1.8);
        for(let j=10;j<w-10;j+=14){
          const stripe=Math.floor(j/14)%2===0;
          s.line([[x+j,front+1.5,76],[x+j,front+35,64]],stripe?'#d9935755':'#2e1a1466',stripe?4:1.6);
        }
        // Iron awning support struts & hanging warm tungsten shop bulbs
        s.line([[x+14,front+33,9],[x+14,front+33,64]],'#3c3634',2.6);
        s.line([[right-14,front+33,9],[right-14,front+33,64]],'#3c3634',2.6);
        this.glow(x+58,front+24,62,'#ffbe69',24+flicker*4);
        this.glow(doorX,front+24,62,'#ffaa54',20+flicker*3);

        // Side exhaust stack & rooftop gun-shop crates
        this.box(x+14,y+16,16,16,32,'#5a5650','#383533',h+6);
        this.box(x+w-38,y+14,24,24,18,'#6c5d49','#473d31',h+6);

        // ★ Iconic FF7 Rooftop Neon Signboard: "WEAPON" ★
        const sx0=x+30,sx1=x+w-22,sy=front-12,sz0=h+12,sz1=h+42;
        s.line([[sx0+14,sy,h+5],[sx0+14,sy,sz0+2]],'#3a393a',3);
        s.line([[sx1-14,sy,h+5],[sx1-14,sy,sz0+2]],'#3a393a',3);
        s.polygon([[sx0,sy,sz0],[sx1,sy,sz0],[sx1,sy,sz1],[sx0,sy,sz1]],'#1b2324','#d99b56',2.2);
        s.polygon([[sx0+4,sy+.5,sz0+3],[sx1-4,sy+.5,sz0+3],[sx1-4,sy+.5,sz1-3],[sx0+4,sy+.5,sz1-3]],'#222c2c','#6be2b688',1.2);
        // Project text cleanly in isometric slope onto the signboard!
        const pL=s.at(sx0+10,sy+1,(sz0+sz1)*.5),pR=s.at(sx1-10,sy+1,(sz0+sz1)*.5);
        const angle=Math.atan2(pR.y-pL.y,pR.x-pL.x),midX=(pL.x+pR.x)*.5,midY=(pL.y+pR.y)*.5;
        c.save();
        c.translate(midX,midY);c.rotate(angle);
        c.fillStyle='#143b2e';c.font='900 13px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillText('★ WEAPON ★',1,2);
        c.fillStyle='#ffe2a8';
        c.fillText('★ WEAPON ★',0,1);
        c.restore();
        this.glow(sx0+6,sy+1,sz1-2,'#ffba62',10);
        this.glow(sx1-6,sy+1,sz1-2,'#70e8ba',10);
        return;
      }
      if(o.kind==='partsstall'){
        // FF7 Wall Market Style Salvage & Parts Stall (부품 상인 수현의 노점)
        s.shadow(x+w*.5,y+d*.5,w*.62,d*.64,.36);
        this.box(x-3,y-2,w+6,d+4,7,'#473f38','#2a2522',0);
        this.box(x,y,w,d,h-8,o.roof,o.wall,7);
        // Slanted corrugated tarp roof
        this.box(x-5,y-4,w+10,d+10,6,'#7d5f43','#443528',h-2);
        for(let j=6;j<w;j+=12)s.line([[x+j,y-4,h+4],[x+j,front+6,h+4]],'#30241b70',1.1);
        // Open salvage shelf counter facing south
        s.polygon([[x+10,front+.6,24],[right-10,front+.6,24],[right-10,front+.6,52],[x+10,front+.6,52]],'#231c18','#9b7850',1.8);
        // Glowing salvage jars & parts boxes on the shelf
        for(let i=0;i<5;i++){
          const px=x+18+i*18,col=['#eab763','#75c7bd','#aebbf6','#ed9e78','#a9d68b'][i];
          s.polygon([[px,front+1,36],[px+10,front+1,36],[px+10,front+1,45],[px,front+1,45]],col+'c8','#241d19',1);
          s.polygon([[px+1,front+1,26],[px+11,front+1,26],[px+11,front+1,33],[px+1,front+1,33]],'#6b5540','#241d19',1);
        }
        // Striped market awning
        s.polygon([[x-2,front+.8,58],[right+2,front+.8,58],[right+4,front+28,48],[x-4,front+28,48]],'#9b6a3b','#392718',1.6);
        for(let j=8;j<w;j+=16)s.line([[x+j,front+1,58],[x+j,front+27,48]],'#f0c67d66',4);
        this.glow(x+w*.5,front+16,46,'#ffc573',22+flicker*3);
        // Small rooftop "PARTS" sign
        const sx0=x+18,sx1=right-18,sy=front-6,sz0=h+6,sz1=h+26;
        s.polygon([[sx0,sy,sz0],[sx1,sy,sz0],[sx1,sy,sz1],[sx0,sy,sz1]],'#26201c','#e0ae6a',1.8);
        const pL=s.at(sx0+6,sy+1,(sz0+sz1)*.5),pR=s.at(sx1-6,sy+1,(sz0+sz1)*.5);
        c.save();
        c.translate((pL.x+pR.x)*.5,(pL.y+pR.y)*.5);c.rotate(Math.atan2(pR.y-pL.y,pR.x-pL.x));
        c.fillStyle='#f7d294';c.font='900 10px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillText('PARTS',0,1);
        c.restore();
        return;
      }

      // Standard FF7 Midgar Slums buildings (relay / garage / tavern / shack)
      s.shadow(x+w*.52,y+d*.5,w*.62,d*.68,.35);
      this.box(x-3,y-2,w+6,d+4,9,'#433d39','#292524',0);
      this.box(x,y,w,d,h-8,o.roof,o.wall,8);
      this.box(x-5,y-5,w+10,d+10,7,o.roof,'#2c2726',h-2);
      for(let j=0;j<d;j+=10){
        const at=y+j;
        s.line([[x-3,at,h+6],[right+4,at,h+6]],noise(x,j)>.46?'#c49c7444':'#221c1b88',1.2);
      }
      for(let j=9;j<w-4;j+=13){
        const at=x+j,v=noise(at,front);
        s.line([[at,front+.5,9],[at,front+.5,h-6]],v>.63?o.rust:'#282323',v>.63?2.4:1);
      }
      for(let j=8;j<d-3;j+=15)s.line([[right+.4,y+j,7],[right+.4,y+j,h-5]],'#272426',1);
      const door=x+w*.48;
      if(o.kind==='garage'){
        // Wide open-bay auto garage door with warm workbench light inside
        s.polygon([[door-38,front+.5,8],[door+38,front+.5,8],[door+38,front+.5,54],[door-38,front+.5,54]],'#1c1c1e','#967554',1.6);
        s.polygon([[door-34,front+.8,44],[door+34,front+.8,44],[door+34,front+.8,52],[door-34,front+.8,52]],'#5b574f');
        // Warm overhead bay lamp
        s.line([[door-18,front+1,41],[door+18,front+1,41]],'#ffd288',2.8);
        this.glow(door,front+8,42,'#ffbe6b',22);
      }else{
        s.polygon([[door-22,front+.5,8],[door+22,front+.5,8],[door+22,front+.5,52],[door-22,front+.5,52]],'#211d1d','#9a7352',1.4);
        for(let j=14;j<47;j+=7)s.line([[door-19,front+.8,j],[door+19,front+.8,j]],'#5d4e44',1.2);
      }
      const light=o.kind==='relay'&&networkOn?'#b8b5ff':o.kind==='garage'?'#7dd8c5':o.kind==='tavern'?'#ffae5c':'#e0a059';
      const windows=o.kind==='garage'?[x+w*.14]:[x+w*.17,x+w*.8];
      for(const wx of windows){
        s.polygon([[wx-14,front+1,h*.54],[wx+14,front+1,h*.54],[wx+14,front+1,h*.72],[wx-14,front+1,h*.72]],light+'ab','#2b2523',2);
        s.line([[wx,front+1,h*.54],[wx,front+1,h*.72]],'#2c2624',1.7);
        s.line([[wx-14,front+1,h*.63],[wx+14,front+1,h*.63]],'#2c2624',1.3);
      }
      // Corrugated scrap porch awning
      const aw=o.kind==='garage'?46:34;
      s.polygon([[door-aw,front+1,60],[door+aw,front+1,60],[door+aw+2,front+36,50],[door-aw-2,front+36,50]],o.rust,'#3d2922',1.5);
      for(let j=-aw+4;j<aw;j+=10)s.line([[door+j,front+2,60],[door+j,front+35,50]],'#e6ac7445',1.2);
      // Rooftop junk/vents
      this.box(x+w*.64,y+12,24,26,16,'#7c766b','#44423e',h+5);
      this.box(x+14,y+16,14,16,26,'#5d5852','#383838',h+5);
      if(o.kind==='relay'){
        // Comms Shack upper tier & radio mast
        const ax=x+w*.5,ay=y+d*.42;
        this.box(x+28,y+18,w-56,d-40,22,'#46444c','#33323a',h+4);
        s.line([[ax,ay,h+24],[ax,ay,h+98]],'#8f9b9e',3.2);
        for(let j=38;j<86;j+=18){
          s.line([[ax-22,ay,h+j],[ax+26,ay,h+j]],'#aba9a0',1.6);
          s.line([[ax-8,ay-15,h+j],[ax+8,ay+15,h+j]],'#7f8a89',1.5);
        }
        this.glow(ax,ay,h+98,networkOn?'#b2ccff':'#e07b63',11);
      }
      if(o.kind==='tavern'){
        // Seventh Heaven-style vertical slum neon sign & rooftop water tank
        this.box(x+24,y+24,38,38,34,'#5c524a','#3e3936',h+5);
        s.polygon([[x-2,front-18,38],[x-2,front-2,38],[x-2,front-2,84],[x-2,front-18,84]],'#231c20','#f09654',1.8);
        this.glow(x-3,front-10,68,'#ff964f',16);
        this.glow(x-3,front-10,48,'#60e6b4',14);
      }
    }
    glow(x,y,z,color,radius){
      const c=this.ctx,p=this.scene.at(x,y,z);
      const glow=c.createRadialGradient(p.x,p.y,1,p.x,p.y,radius);
      glow.addColorStop(0,color+'c9');glow.addColorStop(1,color+'00');
      c.fillStyle=glow;c.beginPath();c.arc(p.x,p.y,radius,0,Math.PI*2);c.fill();
      c.fillStyle=color;c.fillRect(p.x-1.5,p.y-1.5,3,3);
    }
    infrastructure(lampsOn){
      const s=this.scene;
      // Overhead steel pipes spanning the north Midgar wall
      s.line([[-490,-385,122],[515,-385,122]],'#262426',7);
      s.line([[-490,-385,124],[515,-385,124]],'#635750',2);
      s.line([[-490,-368,108],[515,-368,108]],'#2a3634',5);
      s.line([[-490,-368,110],[515,-368,110]],'#4f967c',1.4);

      for(const p of posts){
        this.box(p.x-5,p.y-5,10,10,10,'#5c534c','#342f2d');
        s.line([[p.x,p.y,9],[p.x,p.y,112],[p.x,p.y+18,116]],'#252224',4.2);
        s.line([[p.x+1,p.y,14],[p.x+1,p.y,112]],'#7d6b5c',1.25);
        this.glow(p.x,p.y+18,115,p.color,lampsOn?27:20);
      }
      // Sagging slum power lines & warm hanging string bulbs across the plaza
      const spans=[[0,2],[2,3],[3,1],[3,4],[2,5],[5,0]];
      for(const [ia,ib] of spans){
        const a=posts[ia],b=posts[ib],points=[];
        for(let j=0;j<=10;j++){
          const t=j/10;
          points.push([a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,116-24*Math.sin(t*Math.PI)]);
        }
        s.line(points,'#19171a',2.4);s.line(points,'#8a6d5548',.85);
        if(lampsOn&&(ia===2&&ib===3||ia===3&&ib===1)){
          for(const j of [3,5,7]){
            const [bx,by,bz]=points[j];
            this.glow(bx,by,bz-2,j===5?'#6be8b8':'#ffc470',11);
          }
        }
      }
    }
    person(p,isPlayer=false){
      const s=this.scene;
      const look=p.look||(isPlayer?IronCrew.playerAppearance:IronCrew.appearance(p.id));
      const a=p.direction??.8;
      const scale=isPlayer?.88:.86;
      const stride={direction:a,phase:(p.step||0)/(Math.PI*2),blend:p.walkBlend||0};
      s.shadow(p.x,p.y,12,8.5,.45);
      s.standingPerson(p.x,p.y,a,scale,look,stride);
    }
    sign(station,active){
      const c=this.ctx,s=this.scene,p=s.at(station.x,station.y,78);
      const label=station.name;
      c.font='700 13px Arial, "Malgun Gothic", sans-serif';
      const w=c.measureText(label).width+36;
      c.fillStyle=active?'#342921f2':'#1b1819ec';c.strokeStyle=active?'#f5d293':station.color+'a8';
      c.lineWidth=1.2;c.beginPath();c.roundRect(p.x-w/2,p.y-18,w,26,3);c.fill();c.stroke();
      c.fillStyle=station.color;c.fillRect(p.x-w/2+9,p.y-10,5,7);
      c.fillStyle='#f6ecda';c.textAlign='center';c.fillText(label,p.x+4,p.y);
    }
    questMark(npc,kind,nearby){
      const c=this.ctx,p=this.scene.at(npc.x,npc.y,npc.type==='contact'&&!nearby?78:116),{fill}=alertStyles[kind];
      c.save();
      c.fillStyle=fill;c.strokeStyle='#1c262b';c.lineWidth=2;
      c.beginPath();c.roundRect(p.x-10,p.y-11,20,22,5);c.fill();c.stroke();
      c.fillStyle='#222930';c.textAlign='center';c.textBaseline='middle';
      c.font='900 16px Arial, sans-serif';c.fillText('!',p.x,p.y+1);
      c.restore();
    }
    draw(width,height,dpr,reducedMotion,baseProgress,upgrades,skin){
      const mainCtx=this.ctx,s=this.scene,zoom=baseZoom(width);
      const w=width/zoom,h=height/zoom;
      s.camera=this.camera;s.cx=w/2;s.cy=h*.51;
      const pixelMode=globalThis.IronPixelShader?.getMode?.();
      const usePixel=!!(pixelMode&&pixelMode.pixelSize>1);
      if(usePixel){
        const pass=IronPixelShader.pipeline().begin(width,height,pixelMode);
        const ps=pass.pixelSize,pc=IronQuarter.project(this.camera.x,this.camera.y),step=ps/zoom;
        s.cx=Math.round((s.cx-pc.x)/step)*step+pc.x;
        s.cy=Math.round((s.cy-pc.y)/step)*step+pc.y;
        pass.ctx.setTransform(zoom/ps,0,0,zoom/ps,0,0);
        this.ctx=pass.ctx;s.ctx=pass.ctx;
      }else{
        mainCtx.setTransform(dpr*zoom,0,0,dpr*zoom,0,0);
      }
      const c=this.ctx;
      c.fillStyle='#141112';c.fillRect(0,0,w,h);
      const lampsOn=baseProgress.quests.corridor_lamps==='done',networkOn=baseProgress.quests.dark_relay==='done';
      const flicker=reducedMotion?.5:.5+.5*Math.sin(this.clock*9.5)*Math.cos(this.clock*5.3);
      this.ground(lampsOn,flicker);
      const propBox=(o,draw)=>({minX:o.x,maxX:o.x+o.w,minY:o.y,maxY:o.y+o.d,draw});
      const propActor=(a,r,draw)=>({minX:a.x-r,maxX:a.x+r,minY:a.y-r,maxY:a.y+r,draw});
      const props=sortProps([
        ...buildings.map(o=>propBox(o,()=>this.building(o,networkOn,flicker))),
        ...crates.map(o=>propBox(o,()=>this.box(o.x,o.y,o.w,o.d,o.h,'#7c5b43','#4e3a2d'))),
        ...barrels.map(o=>propBox(o,()=>this.barrel(o,flicker))),
        ...barriers.map(o=>propBox(o,()=>this.box(o.x,o.y,o.w,o.d,o.h,'#5a4c42','#342e2c'))),
        {minX:parked.x-62,maxX:parked.x+60,minY:parked.y-31,maxY:parked.y+32,
          draw:()=>{s.shadow(parked.x,parked.y,68,35,.6);s.parkedVehicle({...parked,upgrades,skin});}},
        ...stations.filter(station=>station.id!=='gate').map(o=>o.locker
          ?propBox({x:o.x-22,y:o.y-16,w:44,d:32},()=>{this.box(o.x-22,o.y-16,44,32,36,'#596678','#2b3442');this.box(o.x-20,o.y-14,40,28,5,'#f2c66d','#9a7a3a',36);this.glow(o.x,o.y+12,26,'#f2c66d',14);})
          :propActor(o,11,()=>this.person(o))),
        ...this.contacts.map(npc=>propActor(npc,11,()=>this.person(npc))),
        propActor(this.player,11,()=>this.person(this.player,true))
      ]);
      for(const o of props)o.draw();
      this.infrastructure(lampsOn);
      // Heavy riveted Midgar Exit Gate frame
      const {left,right,y}=gateFrame;
      for(const x of [left,right]){
        this.box(x,y-6,13,14,66,'#675d52','#3f3b38');
        s.polygon([[x,y+8.5,10],[x+13,y+8.5,10],[x+13,y+8.5,22],[x,y+8.5,22]],'#cf9c44','#221c18',1);
        this.glow(x+6,y+1,68,networkOn?'#76eba8':'#eba959',19);
      }
      s.line([[left+6,y,62],[right+6,y,62]],'#524c47',8);
      s.line([[left+6,y,65],[right+6,y,65]],'#d19f54',2.2);
      if(usePixel){
        IronPixelShader.pipeline().present(mainCtx,width,height,dpr,pixelMode);
        this.ctx=mainCtx;s.ctx=mainCtx;
        mainCtx.setTransform(dpr*zoom,0,0,dpr*zoom,0,0);
      }
      // Midgar Under-Plate ambient shadow vignette (smooth post-shader radial gradient)
      const tint=mainCtx.createRadialGradient(w*.49,h*.46,Math.min(w,h)*.26,w*.49,h*.51,Math.max(w,h)*.74);
      tint.addColorStop(0,'#1a141200');tint.addColorStop(1,'#09070ac4');mainCtx.fillStyle=tint;mainCtx.fillRect(0,0,w,h);
      const plan=s.at(annex.x+annex.w*.48,annex.y+annex.d*.58,1);
      mainCtx.fillStyle='#c9ad7c';mainCtx.font='bold 12px Arial, "Malgun Gothic", sans-serif';mainCtx.textAlign='center';
      mainCtx.fillText('증설 부지',plan.x,plan.y);
      const nearby=this.nearby();
      for(const station of stations)if(station!==gate)this.sign(station,station===nearby);
      this.sign(parked,false);
      if(nearby?.type==='contact')this.sign(nearby,true);
      for(const {npc,kind} of this.contactMarkers(baseProgress))this.questMark(npc,kind,npc===nearby);
      if(!reducedMotion&&networkOn){
        const p=s.at(-249,-282,204);
        mainCtx.strokeStyle='#bfc9f5'+(Math.floor(42+25*Math.sin(this.clock*1.3))).toString(16).padStart(2,'0');
        mainCtx.beginPath();mainCtx.arc(p.x,p.y,9+4*(1+Math.sin(this.clock)),0,Math.PI*2);mainCtx.stroke();
      }
      mainCtx.setTransform(dpr,0,0,dpr,0,0);
    }
  }
  globalThis.IronBase={Settlement,bounds,stations,parked,walkable,alertStyles};
})();
