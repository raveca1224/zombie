/* World geometry for the named places used by personal field objectives. */
(() => {
  'use strict';
  const {FIELD_MAP,locations}=IronContactJobs,TAU=Math.PI*2;
  const steel='#9baeb1',dark='#455763',concrete='#777e7e',trim='#e2bb7e',edge='#19252e';

  function mesh(scene,site){
    const {x,y}=site.origin;
    const point=(a,b,z=0)=>[x+a,y+b,z];
    const polygon=(points,color,stroke=edge)=>scene.polygon(points.map(p=>point(...p)),color,stroke,.85);
    const line=(points,color,width=1)=>scene.line(points.map(p=>point(...p)),color,width);
    const rectangle=(a,b,w,d)=>[[a,b],[a+w,b],[a+w,b+d],[a,b+d]];
    const prism=(foot,z0,z1,top,side)=>scene.prism(foot.map(p=>point(...p).slice(0,2)),z0,z1,top,side,edge);
    function block(a,b,w,d,z0,z1,top,side=dark){prism(rectangle(a,b,w,d),z0,z1,top,side);}
    function drum(a,b,r,z0,z1,top,side=dark){
      const foot=Array.from({length:12},(_,i)=>[a+Math.cos(i*TAU/12)*r,b+Math.sin(i*TAU/12)*r]);
      prism(foot,z0,z1,top,side);
    }
    function front(a,w,b,z,h,color,stroke=edge){
      polygon([[a,b,z],[a+w,b,z],[a+w,b,z+h],[a,b,z+h]],color,stroke);
    }
    function sign(label,a,b,height,color=trim){
      const {x,y}=scene.at(...point(a,b,height)),c=scene.ctx;
      c.save();c.font='700 11px Arial, "Malgun Gothic", sans-serif';c.textAlign='center';
      const width=c.measureText(label).width+10;
      c.fillStyle='#253139';c.fillRect(x-width/2,y-12,width,16);
      c.fillStyle=color;c.fillText(label,x,y);c.restore();
    }
    function lamp(a,b,z,color){
      const {x,y}=scene.at(...point(a,b,z)),c=scene.ctx;
      c.save();c.fillStyle=color;c.globalAlpha=.28;c.beginPath();c.arc(x,y,7.5,0,TAU);c.fill();
      c.globalAlpha=1;c.beginPath();c.arc(x,y,3.5,0,TAU);c.fill();c.restore();
    }
    return {block,drum,polygon,line,front,sign,lamp};
  }
  function crate(m,a,b,w=24){
    m.block(a,b,w,19,0,15,'#a18b63','#5b594a');
    m.line([[a+3,b+19.1,3],[a+w-3,b+19.1,12]],'#beaa7a',1.8);
    m.line([[a+2,b+5,15.3],[a+w-2,b+5,15.3]],'#605a49',1.1);
  }
  function window(m,a,w,b,z,h){
    m.front(a,w,b,z,h,'#233943','#819c9d');
    m.line([[a+w*.5,b,z],[a+w*.5,b,z+h]],'#556d72');
    m.line([[a+1,b,z+h-3],[a+w-1,b,z+h-3]],'#b2c9c685',1);
  }
  function railing(m,a,b,w,d,z){
    for(const [x,y] of [[a,b],[a+w,b],[a+w,b+d],[a,b+d]]){
      m.block(x-1.8,y-1.8,3.6,3.6,z,z+13,steel,dark);
    }
    m.line([[a,b,z+11],[a+w,b,z+11],[a+w,b+d,z+11],[a,b+d,z+11]],'#adb7b5',2);
  }
  function watch(m){
    m.block(-31,-30,62,60,0,5,concrete,'#44494c');
    const legs=[[-24,-23],[24,-23],[-24,23],[24,23]];
    for(const [x,y] of legs)m.block(x-3,y-3,6,6,5,86,'#a6997e','#676351');
    for(const y of [-23,23]){
      m.line([[-22,y,7],[22,y,77]],'#ad9979',3);
      m.line([[22,y,7],[-22,y,77]],'#786f5b',3);
    }
    m.block(-36,-32,72,66,81,87,'#aca38c','#6e695e');
    railing(m,-34,-30,68,61,87);
    m.block(-25,-22,50,44,87,117,'#b1ab92','#7e7970');
    window(m,-19,38,22.4,100,12);
    m.block(-33,-29,66,58,117,123,'#77645e','#4d4c50');
    for(let x=-28;x<32;x+=9){
      m.line([[x,-28,123.4],[x,28,123.4]],'#aa8576',1);
    }
    for(const x of [15,27])m.line([[x,39,1],[x,27,87]],'#bab19a',2);
    for(let z=8;z<84;z+=8){
      m.line([[15,39-z*.137,z],[27,39-z*.137,z]],'#8b8c7c',2);
    }
    m.block(11,-5,4,4,123,145,steel,dark);m.lamp(13,-3,146,'#e59862');
    m.sign('감시대',0,23,94);
  }
  function pump(m){
    m.block(-41,-29,81,58,0,7,concrete,'#4a5555');
    for(const x of [-20,20])for(const y of [-15,15])m.block(x-3,y-3,6,6,7,47,'#89999b','#607078');
    m.drum(0,0,33,42,77,'#a9b0a6','#596c71');
    m.drum(0,0,34.5,44,48,'#b1b2a4','#788480');
    m.drum(0,0,34.5,67,71,'#a1aeaa','#7b8e8d');
    m.drum(-3,1,11,77,81,'#a1b3b4',dark);
    m.line([[13,26,55],[13,41,54],[13,43,11],[42,43,11]],'#79978e',5);
    m.block(30,32,28,19,0,9,'#8b8f87','#5b6563');
    m.block(33,35,22,13,8,9.5,'#427473','#416060');
    m.line([[14,38,24],[22,38,24],[22,45,24],[14,45,24],[14,38,24]],'#cc825f',2.1);
    m.block(-60,9,19,28,0,30,'#808e83','#4d645f');
    m.lamp(-49,38,24,'#9bc7ac');m.sign('급수',-7,28,57,'#c9e1ce');
  }
  function cache(m){
    m.block(-52,-28,104,56,0,4,'#6b6860','#4b4841');
    for(const x of [-47,47])for(const b of [-25,25])m.block(x-2,b-2,4,4,4,37,'#aaa78b','#555d52');
    m.polygon([[-51,29,35],[51,29,35],[51,0,57],[-51,0,57]],'#929579');
    m.polygon([[-51,-30,35],[-51,29,35],[-51,0,57]],'#56655b');
    m.polygon([[-51,-30,35],[51,-30,35],[51,0,57],[-51,0,57]],'#6d7769');
    m.line([[-51,0,57.4],[51,0,57.4]],'#bcad88',2.2);
    for(const x of [-45,-17,12,40])m.line([[x,28,35.5],[x,0,57.5]],'#b4ad8c',1);
    for(const a of [-39,-11,20])crate(m,a,10,24);
    crate(m,35,39,20);crate(m,-47,39,19);
    m.sign('비축',0,29,33);m.lamp(43,29,31,'#e4c48d');
  }
  function shelter(m){
    m.block(-42,-31,84,58,0,5,concrete,'#535855');
    m.block(-43,-28,86,49,5,58,'#768273','#596862');
    m.front(-18,32,21.2,5,38,'#25353c','#acae9b');
    window(m,20,18,21.3,23,20);
    m.polygon([[-52,27,56],[52,27,56],[52,-32,74],[-52,-32,74]],'#9c9d7d');
    for(let x=-47;x<51;x+=13)m.line([[x,27,56.5],[x,-32,74.5]],'#6b725f',1);
    m.block(26,-23,8,9,69,92,'#74665d','#4f4b4c');
    m.block(-16,21,31,10,0,5,'#998d73','#4e5048');
    m.block(-40,32,19,10,0,14,'#b2a184','#677369');
    m.lamp(-22,23,44,'#f4cc82');m.sign('쉼터',0,22,47,'#e8e5c9');
  }
  function beacon(m){
    for(let i=0;i<7;i++)m.block(-69+i*21,46+(i%2)*7,24,24,0,11+i%3*5,'#78838a','#4b5963');
    m.block(-38,-27,76,56,0,12,'#a6ada9','#57656c');
    m.drum(0,0,24,12,37,'#c1c4b8','#838f91');
    m.drum(0,0,18,36,67,'#976c65','#765758');
    m.drum(0,0,17,67,85,'#bfc6bf','#879999');
    m.drum(0,0,22,85,90,'#c9cdc1','#647779');
    m.drum(0,0,13,90,106,'#c6e1d6','#578084');
    m.drum(0,0,17,106,111,'#596d71','#454e58');
    m.lamp(0,-9,98,'#9ce8e1');
    m.sign('신호탑',0,-21,36,'#e7f1ec');
  }
  function freight(m){
    m.block(-83,-44,166,77,0,10,concrete,dark);
    m.block(-78,-42,156,74,10,65,'#979995','#565d63');
    m.front(-39,61,-42.7,10,47,'#202c33',steel);
    for(let z=36;z<57;z+=5)m.line([[-39,-42.9,z],[22,-42.9,z]],'#858c89',1.7);
    for(const a of [-68,45])window(m,a,19,-42.8,25,20);
    m.block(-79,-51,158,12,58,64,'#a18163','#62544b');
    m.block(-75,-66,146,23,0,5,'#777a77','#454b52');
    for(let x=-66;x<65;x+=14)m.front(x,7,-66.2,2,3,'#c3a36d',null);
    crate(m,-68,-65);crate(m,41,-64);crate(m,27,-87,18);
    m.lamp(51,-44,54,'#f1cb84');m.sign('하역장',-12,-46,69);
  }
  function patrol(m){
    m.block(-26,-20,52,40,0,4,'#777d78','#474e54');
    m.block(-24,-18,48,36,4,46,'#adb2a5','#6b7980');
    window(m,-18,36,18.3,23,16);
    m.block(-30,-23,60,46,46,51,'#756d64','#515961');
    m.block(25,27,6,6,0,22,'#a69f84','#646b6b');
    m.line([[30,30,21],[73,30,35]],'#d5c8a9',5);
    for(const x of [38,53,66])m.line([[x-2,30,21+(x-30)*.33],[x+3,30,22.7+(x-30)*.33]],'#a36558',4);
    m.block(-32,-9,5,5,0,84,steel,dark);m.lamp(-29,-6,85,'#8fdbd5');
    m.sign('순찰 초소',0,19,16);
  }
  function pharmacy(m){
    m.block(-63,-35,126,65,0,7,'#8b9286','#515c5a');
    m.block(-60,-34,120,62,7,76,'#9aa69f','#596f70');
    m.block(-66,-39,132,72,75,81,'#899a91','#516363');
    m.front(-16,30,-34.6,7,32,'#293e42','#99b8a8');
    for(const a of [-50,23])window(m,a,24,-34.5,14,22);
    m.polygon([[-58,-36,45],[58,-36,45],[58,-51,38],[-58,-51,38]],'#648d7b');
    m.front(-9,18,-35,51,18,'#344c46','#abc9ad');
    m.line([[-6,-35.5,60],[6,-35.5,60]],'#a9e6bd',3.4);
    m.line([[0,-35.5,54],[0,-35.5,66]],'#a9e6bd',3.4);
    m.lamp(30,-38,44,'#a3dcc4');m.sign('약국',-34,-35,58,'#bce7c7');
  }
  function junction(m){
    for(const a of [-61,61]){
      m.block(a-6,-6,12,12,0,6,concrete,'#535b61');
      m.block(a-2.8,-2.8,5.6,5.6,6,105,steel,dark);
    }
    m.block(-64,-5,128,10,94,100,'#9ba1a1','#606b75');
    m.block(-64,-5,128,10,104,110,'#a9aca8','#53636e');
    for(let a=-60;a<56;a+=16)m.line([[a,-5.2,98],[a+13,-5.2,107]],'#a1aaa9',2);
    m.front(-32,64,-5.6,75,24,'#384b53','#a0aaab');
    m.sign('합류로',0,-6,85,'#e1e7e2');
    m.lamp(54,0,103,'#eec078');
    for(const a of [-60,59]){
      m.block(a-19,-7,13,8,0,5,'#94928b','#595b5b');
      m.front(a-19,9,-7.2,3,2,'#e8b470',null);
    }
  }
  function barricade(m){
    for(const a of [-52,-6,40]){
      m.block(a,-11,40,22,0,6,concrete,'#4d565b');
      m.block(a+4,-6,32,12,6,33,'#a5a39a','#6d7779');
      for(let x=a+7;x<a+31;x+=8)m.line([[x,-6.4,8],[x+6,-6.4,19]],'#d3b07d',1.9);
    }
    m.block(-49,27,28,24,0,44,'#7c8882','#5c6a68');
    window(m,-46,22,51.3,25,12);
    m.block(-40,35,4,4,44,66,steel,dark);
    m.lamp(-38,37,67,'#edaf6e');m.sign('방책',7,-6.8,28);
  }

  const plans={
    forest_watch:{offset:[-84,-53],solid:[31,30],draw:watch},
    forest_pump:{offset:[-83,45],solid:[42,30],draw:pump},
    forest_cache:{offset:[88,-37],solid:[50,29],draw:cache},
    forest_shelter:{offset:[-81,-69],solid:[42,30],draw:shelter},
    forest_beacon:{offset:[10,-123],solid:[38,29],draw:beacon},
    forest_freight:{offset:[0,170],solid:[83,44],draw:freight},
    forest_patrol:{offset:[47,-119],solid:[26,22],draw:patrol},
    forest_pharmacy:{offset:[10,165],solid:[66,39],draw:pharmacy},
    forest_junction:{offset:[46,132],draw:junction},
    forest_barricade:{offset:[0,128],solid:[64,12],draw:barricade}
  };
  function create(id){
    const location=locations[id],plan=plans[id];
    if(!location||!plan)return null;
    const [dx,dy]=plan.offset,origin={x:location.x+dx,y:location.y+dy};
    const approach=IronBattleMaps.openForestPoint(location.x,location.y,46);
    const solid=plan.solid?{...origin,halfX:plan.solid[0],halfY:plan.solid[1]}:null;
    return {id,name:location.name,map:FIELD_MAP,origin,world:origin,solid,...approach,radius:64,range:location.range??64};
  }
  const contains=(site,point,range=site.range)=>!!point&&Math.hypot(site.x-point.x,site.y-point.y)<=range;
  function draw(scene,site){
    scene.shadow(site.world.x,site.world.y,62,36,.48);
    plans[site.id].draw(mesh(scene,site));
  }
  function drawCache(scene,site){
    const m=mesh(scene,{origin:site});
    crate(m,-16,-10,32);
    m.line([[-8,-8,15.4],[12,-8,15.4]],'#b8dfc3',2.4);
    m.sign('회수품',0,-11,27,'#c7e7cf');
  }
  globalThis.IronQuestLandmarks={create,contains,draw,drawCache};
})();
