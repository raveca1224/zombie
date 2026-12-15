/* Battlefield bounds, obstacles and terrain shared by the simulation and renderer. */
(() => {
  'use strict';
  const S=Math.SQRT1_2, CHUNK=960, EPS=.01;
  const COAST_DEPTH_SCALE=2, LANE=132*COAST_DEPTH_SCALE, EDGE=4*LANE, LIMIT=598*COAST_DEPTH_SCALE;
  const maps={
    forest:{name:'숲 (Forest)',detail:'마른 나무 사이로 달리는 무한 지형',duration:1200,salvage:{cell:20,coil:24,data:14,metal:14,filter:28}},
    coast:{name:'해안 대로',detail:'해안선을 따라 이어지는 8차선 도로',duration:600,salvage:{cell:20,coil:14,data:23,metal:29,filter:14}}
  };
  const local=(x,y)=>({u:(x-y)*S,v:(x+y)*S});
  const world=(u,v)=>({x:(v+u)*S,y:(v-u)*S});
  const clamp=(v,r)=>Math.max(-LIMIT+r,Math.min(LIMIT-r,v));
  function noise(a,b){
    const n=Math.sin(a*127.1+b*311.7)*43758.5453;
    return n-Math.floor(n);
  }
  function wrecks(from,to){
    const result=[];
    for(let chunk=Math.floor((from-100)/CHUNK);chunk<=Math.floor((to+100)/CHUNK);chunk++){
      const count=noise(chunk,3)>.62?2:1;
      for(let i=0;i<count;i++){
        const u=chunk*CHUNK+(i?610:215)+noise(chunk,9+i)*125;
        if(u<from-100||u>to+100)continue;
        const kind=['car','truck','police'][Math.floor(noise(chunk,13+i)*3)];
        const v=(noise(chunk,6+i)<.5?-1:1)*(i||noise(chunk,4)>.43?432:75)*COAST_DEPTH_SCALE;
        result.push({u,v,kind,halfU:kind==='truck'?73:44,halfV:kind==='truck'?24:21,...world(u,v)});
      }
    }
    return result;
  }
  function sweptAxis(value,next,cross,items,axis,r){
    const other={u:'v',v:'u',x:'y',y:'x'}[axis],half='half'+axis.toUpperCase(),crossHalf='half'+other.toUpperCase();
    for(const item of items){
      if(Math.abs(cross-item[other])>=item[crossHalf]+r)continue;
      const near=item[axis]-item[half]-r-EPS,far=item[axis]+item[half]+r+EPS;
      if(value<=near+EPS*.5&&next>near)next=near;
      if(value>=far-EPS*.5&&next<far)next=far;
    }
    return next;
  }
  function move(actor,x,y,r,solids=[]){
    const from=local(actor.x,actor.y),to=local(x,y);
    const items=wrecks(Math.min(from.u,to.u)-r,Math.max(from.u,to.u)+r).concat(solids);
    const u=sweptAxis(from.u,to.u,from.v,items,'u',r);
    const v=sweptAxis(from.v,clamp(to.v,r),u,items,'v',r);
    Object.assign(actor,world(u,v));
    return Math.abs(u-to.u)>EPS||Math.abs(v-to.v)>EPS;
  }
  function openPoint(x,y,r,solids=[]){
    const {u,v:initial}=local(x,y);
    let v=clamp(initial,r);
    for(const item of wrecks(u-r,u+r).concat(solids)){
      if(Math.abs(u-item.u)>=item.halfU+r||Math.abs(v-item.v)>=item.halfV+r)continue;
      const offset=item.halfV+r+2;
      v=clamp(item.v+(item.v>0?-offset:offset),r);
    }
    return world(u,v);
  }
  function direction(actor,target,r,solids=[]){
    const from=local(actor.x,actor.y),to=local(target.x,target.y);
    const du=to.u-from.u;
    if(Math.abs(du)>1){
      const forward=Math.sign(du),reach=Math.min(155,Math.abs(du));
      const items=wrecks(from.u-reach-r,from.u+reach+r);
      if(solids.length){items.push(...solids);items.sort((a,b)=>a.u-b.u);}
      if(forward<0)items.reverse();
      for(const item of items){
        const distance=(item.u-from.u)*forward;
        if(distance < -item.halfU||distance > reach+item.halfU+r)continue;
        const progress=Math.max(0,Math.min(1,(distance-item.halfU-r)/Math.abs(du)));
        const projected=from.v+(to.v-from.v)*progress;
        const clearance=item.halfV+r+12;
        if(Math.abs(projected-item.v)>clearance)continue;
        const above=item.v-clearance,below=item.v+clearance;
        const useAbove=below>clamp(below,r)||above===clamp(above,r)&&Math.abs(from.v-above)<=Math.abs(from.v-below);
        const side=actor.roadWreck===item.u?actor.roadSide:useAbove?-1:1;
        actor.roadWreck=item.u;actor.roadSide=side;
        // When following the edge, keep the waypoint outside collision padding.
        const point=world(item.u+forward*(item.halfU+r+16),item.v+side*clearance);
        return Math.atan2(point.y-actor.y,point.x-actor.x);
      }
    }
    return Math.atan2(target.y-actor.y,target.x-actor.x);
  }
  function entry(camera,width,margin,side,sample,r){
    const u=local(camera.x,camera.y).u+side*(width/2+margin)/1.16;
    const v=(sample*2-1)*(LIMIT-r-18);
    const p=world(u,v);
    return openPoint(p.x,p.y,r);
  }
  function drawGround(scene){
    const {u,v}=local(scene.camera.x,scene.camera.y);
    const left=u-scene.width/2-230,right=u+scene.width/2+230;
    const top=Math.min(-LIMIT-180,v-scene.height-160),bottom=Math.max(LIMIT+80,v+scene.height+160);
    scene.floor(c=>{
      c.transform(S,-S,S,S,0,0);
      const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
      rect('#25313a',left,top,right-left,-LIMIT-15-top);
      rect('#1a2932',left,-LIMIT-75,right-left,63);
      rect('#28282c',left,LIMIT,right-left,bottom-LIMIT);
      rect('#373339',left,LIMIT+9,right-left,49);
      rect('#4a4140',left,LIMIT+45,right-left,2);
      rect('#22252a',left,-LIMIT,right-left,LIMIT*2);
      rect('#191c21',left,-EDGE,right-left,EDGE*2);
      // Asphalt seams and chipped lane paint are tied to world coordinates.
      for(let x=Math.floor(left/96)*96;x<right;x+=96){
        const n=noise(x,4);
        for(let i=0;i<12*COAST_DEPTH_SCALE;i++){
          const y=(noise(x,i+50)*2-1)*LIMIT;
          rect(i%3?'#a7a9a414':'#05060866',x+noise(x,i+1)*95,y,1+noise(x,i+31)*12,1.5);
        }
        for(let lane=-3;lane<=3;lane++){
          const y=lane*LANE;
          if(lane===0){rect('#ad8a4a',x,y-3,96.1,1.65);rect('#806535',x,y+2,96.1,1.65);}
          else rect('#899092',x,y,45+n*5,1.75);
        }
        for(let i=0;i<4;i++){
          const waveY=-LIMIT-26-noise(x,i+77)*225;
          rect(i%2?'#8eb8c229':'#05091042',x+noise(x,i+12)*76,waveY,12+noise(x,i+52)*70,1.7);
        }
        rect('#3d4246',x,-LIMIT-12,90,11);
        rect('#92928a',x,-LIMIT-12,90,3);
        rect('#685c52',x,LIMIT-2,90,7);
        rect(n>.52?'#555150':'#403e43',x+20,LIMIT+23,64+n*22,11);
        if(n>.53)rect('#353235',x+51,LIMIT+82,110,54);
        rect('#201e23',x,LIMIT+34,1.4,22);
      }
      for(const side of [-1,1]){
        rect('#838581',left,side*EDGE,right-left,2);
        rect('#454443',left,side*(LIMIT-7),right-left,1);
      }
    });
    scene.roadWrecks=wrecks(left,right);
    if(v+scene.height*.77>LIMIT-125)scene.shops=storefronts(left,right);
  }
  function storefronts(from,to){
    const span=370,result=[];
    for(let block=Math.floor((from-210)/span);block<=Math.floor((to+210)/span);block++){
      const u=block*span+185+(noise(block,63)-.5)*46,v=LIMIT+113;
      if(u<from-210||u>to+210)continue;
      result.push({u,v,...world(u,v),width:206+noise(block,66)*75,height:72+noise(block,68)*62,variant:Math.floor(noise(block,71)*4)});
    }
    return result;
  }
  function drawStorefront(scene,shop){
    const {u,v,width,height,variant}=shop,a=width/2,b=46;
    const [roof,wall,trim,sign,name]=[
      ['#666461','#423d39','#a48f68','#d6b97d','식료품'],
      ['#536365','#3b4648','#718c8c','#a4bfb4','약국'],
      ['#555760','#42434b','#787f87','#b3b8cb','세탁'],
      ['#6b5855','#4b3d40','#a2766d','#d5a096','카페']
    ][variant];
    const p=(x,y,z)=>{const q=world(u+x,v+y);return [q.x,q.y,z];};
    const face=(x1,x2,y,z0,z1,fill,edge='#1b1b20')=>scene.polygon([p(x1,y,z0),p(x2,y,z0),p(x2,y,z1),p(x1,y,z1)],fill,edge);
    const box=(x1,x2,y1,y2,z0,z1,top,side)=>scene.prism([[x1,y1],[x2,y1],[x2,y2],[x1,y2]].map(([x,y])=>p(x,y,0).slice(0,2)),z0,z1,top,side);
    const front=-b-.3;
    box(-a-7,a+7,-b-10,b+8,0,6,'#514a43','#242124');
    box(-a,a,-b,b,6,height,roof,wall);
    box(-a-3,a+3,-b-4,b+3,height-5,height+5,roof,trim);
    box(a*.43,a*.7,4,25,height+5,height+19,'#85837b','#4b4b4a');
    for(let x=-a+15;x<a-23;x+=34){
      face(x,x+24,b+.2,32,54,'#1f292e','#6b6965');
      scene.line([p(x+11,b+.3,32),p(x+11,b+.3,54)],'#575653');
    }
    const awning=height*.58;
    for(let x=-a+9;x<a-8;x+=15){
      const tone=Math.round((x+a-9)/15)%2===0?trim:wall;
      scene.polygon([p(x,-b-1,awning+8),p(x+14,-b-1,awning+8),p(x+14,-b-26,awning),p(x,-b-26,awning)],tone,'#302929',.35);
    }
    scene.line([p(-a+8,-b-26,awning),p(a-7,-b-26,awning)],trim,2);
    face(-a*.58,a*.58,front,awning+16,awning+43,'#28262b',trim);
    const position=scene.at(...p(0,front-.3,awning+24)),c=scene.ctx;
    c.save();c.font='600 13px Arial, sans-serif';c.textAlign='center';c.fillStyle=sign;c.fillText(name,position.x,position.y);c.restore();
  }
  function drawWreck(scene,item){
    const {u,v,kind,halfU:a,halfV:b}=item;
    const p=(x,y,z)=>{const q=world(u+x,v+y);return [q.x,q.y,z];};
    const form=(points,z)=>points.map(([x,y])=>p(x,y,z));
    const box=(x1,y1,x2,y2)=>form([[x1,y1],[x2,y1],[x2,y2],[x1,y2]],0).map(point=>point.slice(0,2));
    const [metal,side,roof]=kind==='police'?['#848b8f','#323b43','#a7afb1']:kind==='truck'?['#7c6954','#4e4542','#978270']:['#626a72','#393d46','#737982'];
    scene.polygon(form([[-a-9,-b-1],[a+3,-b+4],[a+20,b+8],[-a+5,b+14]],0),'#06070ad0');
    for(const x of [-a*.68,a*.60])for(const y of [-b+2,b-2]){
      scene.prism(box(x-10,y-4,x+11,y+4),0,12,'#25262a','#121317','#101114');
    }
    const shell=[[-a,-b+5],[-a+5,-b],[a-7,-b],[a-2,-b+8],[a,b-8],[a-10,b],[-a+4,b]];
    scene.prism(form(shell,0).map(point=>point.slice(0,2)),5,kind==='truck'?21:15,metal,side,'#1d2026');
    if(kind==='truck'){
      scene.prism(box(-a+4,-b+2,a*.1,b-2),18,49,roof,side,'#343236');
      for(let x=-a+8;x<0;x+=9)scene.line([p(x,b-1,21),p(x,b-1,48)],'#aea29544');
    }
    const start=kind==='truck'?a*.16:-a*.55, end=kind==='truck'?a*.76:a*.29, top=kind==='truck'?44:33;
    scene.prism(box(start,-b+5,end,b-5),14,top,roof,side,'#30343a');
    scene.polygon([p(end,-b+6,top-2),p(end+9,-b+4,17),p(end+9,b-5,17),p(end,b-6,top-2)],'#1d2a34','#252830');
    scene.line([p(end+4,0,24),p(end+6,-4,20),p(end+8,6,19)],'#7b909699');
    scene.line([p(-a+3,b-4,11),p(-a+3,b-12,11)],'#8a3431',2.5);
    scene.polygon([p(a-3,-b+7,17),p(a+12,-b+2,8),p(a+5,b-3,6),p(a-6,b-5,15)],side,'#252730');
    if(kind==='police'){
      scene.line([p(-5,-b+9,top+2),p(-5,0,top+2)],'#985169',3);
      scene.line([p(-5,0,top+2),p(-5,b-9,top+2)],'#4e789b',3);
    }
  }
  const TREE_TILE=310, MAX_TRUNK=15, TREE_SPAWN_CHANCE=.25;
  const forestCache=new Map();
  function treeTile(column,row){
    const key=column+','+row;
    if(forestCache.has(key))return forestCache.get(key);
    const trees=[];
    for(let i=0;i<2;i++){
      if(noise(column+i*.79,row+21.9)>=TREE_SPAWN_CHANCE)continue;
      const seed=noise(column+i*.79,row+6.3);
      const x=column*TREE_TILE+(i===0?52:179)+noise(column+i+3.5,row)*93;
      const y=row*TREE_TILE+48+noise(column+.57,row+i+4.3)*214;
      if(Math.hypot(x,y)<160)continue;
      trees.push({x,y,seed,r:9+seed*6,height:72+noise(column+i+.31,row+12)*55});
    }
    if(forestCache.size>=240)forestCache.delete(forestCache.keys().next().value);
    forestCache.set(key,trees);
    return trees;
  }
  function forestTrees(left,top,right,bottom){
    const trees=[];
    for(let col=Math.floor(left/TREE_TILE);col<=Math.floor(right/TREE_TILE);col++){
      for(let row=Math.floor(top/TREE_TILE);row<=Math.floor(bottom/TREE_TILE);row++){
        for(const tree of treeTile(col,row)){
          if(tree.x>=left&&tree.x<=right&&tree.y>=top&&tree.y<=bottom)trees.push(tree);
        }
      }
    }
    return trees;
  }
  function clearTreeAxis(start,end,cross,trees,axis,radius){
    const other=axis==='x'?'y':'x';
    for(const tree of trees){
      const offset=cross-tree[other],combined=radius+tree.r;
      if(Math.abs(offset)>=combined)continue;
      const edge=Math.sqrt(combined**2-offset**2)+EPS;
      const near=tree[axis]-edge,far=tree[axis]+edge;
      if(start<=near+EPS*.5&&end>near)end=near;
      if(start>=far-EPS*.5&&end<far)end=far;
    }
    return end;
  }
  const occupiesTree=(solids,tree)=>solids.some(item=>Math.abs(tree.x-item.x)<item.halfX+tree.r&&Math.abs(tree.y-item.y)<item.halfY+tree.r);
  function moveForest(actor,x,y,r,solids=[]){
    const pad=r+MAX_TRUNK;
    const trees=forestTrees(Math.min(actor.x,x)-pad,Math.min(actor.y,y)-pad,Math.max(actor.x,x)+pad,Math.max(actor.y,y)+pad)
      .filter(tree=>!occupiesTree(solids,tree));
    actor.x=sweptAxis(actor.x,clearTreeAxis(actor.x,x,actor.y,trees,'x',r),actor.y,solids,'x',r);
    actor.y=sweptAxis(actor.y,clearTreeAxis(actor.y,y,actor.x,trees,'y',r),actor.x,solids,'y',r);
  }
  function openForestPoint(x,y,r){
    const pad=r+MAX_TRUNK;
    for(const tree of forestTrees(x-pad,y-pad,x+pad,y+pad)){
      const dx=x-tree.x,dy=y-tree.y,distance=Math.hypot(dx,dy);
      if(distance>=r+tree.r)continue;
      const separation=tree.r+r+2;
      x=tree.x+(distance?dx/distance:1)*separation;
      y=tree.y+(distance?dy/distance:0)*separation;
    }
    return {x,y};
  }
  function drawTree(scene,tree){
    const {x,y,seed,r,height:h}=tree;
    const c=scene.ctx,bend=(seed-.48)*31,s=seed>.5?-1:1;
    const anchor=scene.at(x,y);
    c.save();c.lineCap='round';c.lineJoin='round';
    c.fillStyle='#111016';
    c.beginPath();c.ellipse(anchor.x+9,anchor.y+4,r*2.1,r*.65,.18,0,Math.PI*2);c.fill();
    const rotation=(noise(y,x)-.5)*1.9,cos=Math.cos(rotation),sin=Math.sin(rotation);
    const form=(points,color,width)=>scene.line(points.map(([dx,dy,z])=>[x+dx*cos-dy*sin,y+dx*sin+dy*cos,z*h]),color,width);
    for(const side of [-1,1]){
      form([[side*(r+7),side*9,.005],[side*5,side*4,.04],[0,0,.12]],'#3e3532',4);
    }
    scene.polygon([
      [x-r*.81,y-2,0],[x+r*.71,y+2,0],
      [x+bend*.66+r*.21,y+4,h*.68],[x+bend+r*.07,y-2,h],
      [x+bend-r*.16,y-5,h*.98],[x+bend*.43-r*.34,y-4,h*.42]
    ],'#4d403a','#282328',1);
    scene.line([[x-r*.34,y-2,h*.04],[x+bend*.19,y-3,h*.29],[x+bend*.56,y-4,h*.68],[x+bend,y-2,h*.97]],'#837162',1.7);
    const branches=[
      [[bend*.18,0,.4],[-s*22,-7,.56],[-s*49,-18,.71],[-s*56,-21,.82]],
      [[bend*.31,0,.51],[s*19,4,.62],[s*43,14,.76],[s*48,19,.88]],
      [[bend*.63,-1,.69],[-s*10,4,.79],[-s*20,11,.97]]
    ];
    for(const [i,branch] of branches.entries()){
      form(branch.slice(0,3),'#574940',i===2?3:5);
      form(branch.slice(1),'#786658',1.8);
      const [bx,by,bz]=branch[1];
      form([[bx,by,bz],[bx+s*(i===0?6:-7),by-5,bz+.15],[bx+s*(i===0?2:-5),by-7,bz+.22]],'#69594e',1.5);
    }
    c.restore();
  }
  globalThis.IronBattleMaps={maps,move,openPoint,direction,entry,drawGround,drawWreck,drawStorefront,storefronts,local,world,wrecks,LIMIT,forestTrees,moveForest,openForestPoint,drawTree,occupiesTree};
})();
