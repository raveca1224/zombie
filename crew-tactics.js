/* Signature techniques unlocked at Lv.10, 13 and 16. Effects run once per crew member. */
(() => {
  'use strict';
  const LEVELS=[10,13,16];
  const TRIGGERS={
    rear:'장비 사용 시', dash:'대시 시작 시', reload:'소총 재장전 완료 시',
    hurt:'차체 피격 후', kill:'플레이어가 적 처치 시', grenade:'플레이어 유탄 폭발 시',
    impact:'플레이어 본탄 직격 시', critical:'플레이어 본탄 치명타 시'
  };
  const technique=(name,kind,trigger,description,options={})=>({name,kind,trigger,description,...options});
  const T=technique;
  const SIGNATURES={
    repair:[
      T('구조 비콘','ward','hurt','비콘이 차체를 수리하고 접근한 적에게 밀쳐내는 충격파를 보냅니다.',{heal:.24,shield:.12,radius:105}),
      T('구난 구역','zone','reload','차량 뒤에 견인장을 펼칩니다. 적을 한곳에 모은 뒤 튕겨냅니다.',{mode:'gravity',placement:'self',radius:135,duration:3.8}),
      T('긴급 구난 돔','ward','hurt','견고한 보호막을 씌우고 차량을 따라가는 돔이 세 차례의 충격파로 포위를 끊습니다.',{heal:.32,shield:.6,radius:178,duration:5})
    ],
    breacher:[
      T('돌파선','beam','dash','차체 앞쪽으로 넓은 관통 충격파를 쏘아 진행로를 비웁니다.',{width:53,reach:265,push:52}),
      T('교차 산탄','beam','reload','정면과 좌우로 갈라지는 세 줄의 충격파를 쏩니다.',{rays:3,spread:.4,width:26,reach:285,push:25}),
      T('철갑 쇄도','barrage','dash','돌진 경로를 따라 세 번 폭발하고 마지막 대형 폭발이 적을 넉백시킵니다.',{pattern:'advance',count:4,radius:76,push:70})
    ],
    sentinel:[
      T('약점 표식','duel','impact','보스 약점을 조준해 노출이 유지되는 동안 아군 피해가 증가합니다.',{expose:.29,duration:4.5}),
      T('관측 교정','duel','critical','보스에게 두 발을 명중시켜 약점을 크게 노출하고 냉기를 겁니다.',{count:2,expose:.4,slow:.45,duration:5.5}),
      T('관측 완료','duel','impact','보스에게 정밀 사격을 집중하고 약점을 오래 드러냅니다.',{count:3,expose:.55,duration:7,strength:1.2})
    ],
    anchor:[
      T('냉기 제압선','beam','reload','냉각 사격이 전방의 적을 꿰뚫고 이동을 늦춥니다.',{width:36,reach:550,slow:.55}),
      T('회전 탄띠','deploy','kill','두 대의 자동포가 차량 양옆에 설치돼 교차 사격합니다.',{device:'turret',count:2,duration:5.8}),
      T('기관총 장벽','beam','reload','정면에 다섯 줄의 감전 사격을 쓸어 적의 접근을 끊습니다.',{rays:5,spread:.28,width:24,reach:560,push:55,stun:.65})
    ],
    triad:[
      T('집중 3점사','duel','impact','보스 한 마리에게 피해가 차례로 커지는 점사를 퍼붓습니다.',{count:3,ramp:.28}),
      T('장갑 파쇄 점사','duel','reload','보스에게 네 발을 연달아 꽂고 감전을 겁니다.',{count:4,ramp:.31,stun:.48}),
      T('최종 집중사격','duel','impact','보스 장갑 한 점에 피해가 계속 커지는 여섯 발을 집중합니다.',{count:6,ramp:.36})
    ],
    sprint:[
      T('견제 사격','duel','dash','보스를 견제하는 동안 플레이어의 소총 연사를 가속합니다.',{rate:.24,duration:4}),
      T('교대 엄호','duel','reload','보스에게 감전을 걸고 잠시 플레이어 소총 연사를 더 높입니다.',{count:3,rate:.32,duration:5,stun:.42}),
      T('전술 화력 집중','duel','dash','보스를 향한 엄호 사격으로 플레이어가 긴 시간 더 빠르게 쏠 수 있습니다.',{count:4,rate:.48,duration:7})
    ],
    widow:[
      T('수평선 저격','duel','critical','보스 한 마리에게 장거리 저격으로 큰 피해를 줍니다.',{strength:2.1,reach:1050}),
      T('숨 고르기','duel','reload','보스의 체력이 낮으면 다음 저격탄의 피해가 크게 늘어납니다.',{execute:2.1,strength:2.35,reach:1050}),
      T('마지막 사선','duel','critical','잠시 조준한 뒤 보스의 약점을 꿰뚫어 마무리합니다.',{delay:.58,execute:2.6,strength:3.1,reach:1120})
    ],
    doublefang:[
      T('쌍열 넉백','beam','reload','두 줄의 굵은 산탄 충격으로 가까운 적을 밀어냅니다.',{rays:2,spread:.22,width:36,reach:215,push:69}),
      T('원형 소탕','barrage','hurt','차량을 둘러싼 여섯 지점으로 산탄 충격을 터뜨립니다.',{placement:'self',pattern:'ring',count:6,radius:61,push:45}),
      T('일제 압쇄','beam','dash','짧지만 넓은 다섯 줄의 충격파가 적을 바깥쪽으로 날립니다.',{rays:5,spread:.33,width:38,reach:285,push:102,stun:1.05})
    ],
    frag:[
      T('삼점 투척','barrage','grenade','표적 주변에 수류탄 폭발 세 곳을 펼칩니다.',{pattern:'ring',count:3,radius:72}),
      T('잔류 파편장','zone','reload','탄착점에 파편 지대를 남겨 새로 들어오는 적도 여러 번 맞힙니다.',{mode:'shrapnel',radius:128,duration:3.4}),
      T('군집 분해','barrage','grenade','중앙 타격 뒤 바깥 다섯 곳으로 군집 폭발이 번집니다.',{pattern:'bloom',count:6,radius:96,push:32})
    ],
    rocket:[
      T('쌍발 로켓','barrage','impact','전방 두 지점에 연달아 로켓이 떨어집니다.',{pattern:'line',count:2,radius:91,push:26}),
      T('폭압 통로','beam','grenade','폭압이 땅을 가르며 맞은 적을 밀어내고 멈춥니다.',{width:55,reach:450,push:55,stun:.65}),
      T('로켓 사격장','barrage','grenade','전방으로 이동하는 다섯 번의 폭발이 무리를 한쪽으로 밀어냅니다.',{pattern:'advance',count:5,radius:105,push:60})
    ],
    bazooka:[
      T('중장갑 격파','beam','impact','강한 적을 우선 노려 전방에 묵직한 장갑 파쇄 충격을 보냅니다.',{width:28,reach:510,priority:'heavy',stun:.85,strength:1.22}),
      T('역충격 지대','zone','hurt','가까운 적을 계속 밖으로 밀어내는 충격장을 남깁니다.',{placement:'self',mode:'repel',radius:144,duration:3.8}),
      T('중심부 붕괴','barrage','grenade','강한 적 주변을 교차 타격한 다음 중앙에서 대폭발을 일으킵니다.',{priority:'heavy',pattern:'ring',count:5,radius:121,stun:1.2,push:60})
    ],
    mine:[
      T('매복 파편장','zone','dash','대시 출발점에 남긴 지뢰밭으로 들어오는 적에게 연쇄 파편이 터집니다.',{placement:'self',mode:'shrapnel',radius:128,duration:4}),
      T('흡착 지뢰장','zone','kill','처치 지점에 견인장이 열려 적을 중앙으로 끌어모았다가 터집니다.',{mode:'gravity',radius:150,duration:3.5}),
      T('전장 봉쇄','barrage','dash','차량 주변의 일곱 지점을 잇는 원형 연쇄 기폭으로 퇴로를 열어줍니다.',{placement:'self',pattern:'ring',count:7,radius:110,stun:1.1})
    ],
    missile:[
      T('쌍발 직하','barrage','impact','강한 적 주변 두 지점에 표식이 뜨고 미사일이 떨어집니다.',{priority:'heavy',pattern:'line',count:2,radius:84,delay:.68}),
      T('경로 차단','barrage','reload','표적 좌우로 미사일이 순차 낙하해 무리가 흩어지게 합니다.',{pattern:'cross',count:4,radius:88,delay:.7,push:38}),
      T('위성 포격','barrage','kill','뚜렷한 원형 경고 표시 후 6곳과 중앙에 미사일을 집중시킵니다.',{priority:'heavy',pattern:'ring',count:7,radius:104,delay:.95,stun:1})
    ],
    drone:[
      T('선회 폭격','fleet','reload','드론이 전장에 퍼져 더 큰 폭발을 더 자주 일으킵니다.',{duration:4.8}),
      T('광역 정찰망','fleet','impact','최대 5대의 편대가 여러 지역에서 강화된 폭격을 이어갑니다.',{duration:6.2}),
      T('전면 포화','fleet','kill','5대의 편대가 강화 폭격을 오래 유지하며 흩어진 무리를 동시에 공격합니다.',{duration:8})
    ],
    arc:[
      T('전격 사슬','chain','impact','엄호 전류가 주변 여섯 적에게 번져 일시 감전을 일으킵니다.',{count:6,jump:153,stun:1}),
      T('전류 울타리','zone','dash','출발점에 생긴 전류장이 들어오는 적을 주기적으로 감전시킵니다.',{placement:'self',mode:'electric',radius:144,duration:4.6}),
      T('뇌우 결계','zone','reload','넓은 번개장을 열어 안의 적에게 반복해서 낙뢰를 떨어뜨립니다.',{mode:'electric',radius:217,duration:5.8})
    ],
    thermal:[
      T('잔불 통로','zone','dash','돌진 자리의 화염 지대가 지나가는 적에게 불을 붙입니다.',{placement:'self',mode:'fire',radius:124,duration:4.8}),
      T('열파 분출','beam','reload','넓은 부채꼴 화염이 적을 관통하며 차례로 화상을 남깁니다.',{rays:3,spread:.29,width:34,reach:270,burn:24}),
      T('용광로','zone','grenade','착탄점을 거대한 화염 지대로 바꾸어 여러 차례 불기둥이 솟습니다.',{mode:'fire',radius:196,duration:6.2})
    ],
    cryo:[
      T('빙결 구역','zone','impact','직격 지점에 얼음 장판을 남깁니다. 안에 든 적은 반복해 감속됩니다.',{mode:'frost',radius:132,duration:4.5}),
      T('결빙지 파열','barrage','grenade','얼음 결정이 네 곳에서 솟아올라 감속된 적을 더 강하게 타격합니다.',{pattern:'ring',count:4,radius:84,stun:.85,shatter:true}),
      T('백야 동결','zone','reload','광범위 지대를 얼리고 마지막에 큰 쇄빙 충격으로 주변을 타격합니다.',{mode:'frost',radius:205,duration:6,finish:true})
    ],
    mark:[
      T('전도 추적','chain','impact','직격한 적 사이로 신호가 이어져 일시 감전을 일으킵니다.',{count:5,jump:168,stun:.55}),
      T('교란 신호','zone','critical','표적 주변 적을 끌어모으고 반복 감전으로 이동을 끊습니다.',{mode:'gravity',radius:147,duration:4.5,stun:.34}),
      T('연쇄 추적','chain','kill','전류가 아홉 적 사이로 번져 피해를 주고 감전시킵니다.',{count:9,jump:220,stun:1.12})
    ],
    barrier:[
      T('역장 전개','ward','hurt','차량을 보호하는 막을 만들고 가까운 적을 밀쳐냅니다.',{shield:.43,radius:128}),
      T('이동식 방벽','ward','dash','차량을 이동하며 따라오는 방벽이 수차례 적을 밀어냅니다.',{shield:.32,radius:147,duration:4.5}),
      T('철벽 반격','ward','hurt','큰 보호막을 펼치고 마지막 파동이 방벽 밖으로 적을 날립니다.',{shield:.78,radius:190,duration:6,finish:true})
    ],
    turret:[
      T('이중 포대','deploy','reload','두 개의 자동포를 놓아 서로 다른 사선에서 엄호합니다.',{device:'turret',count:2,duration:6.7}),
      T('진지 차단','beam','impact','자동포 신호와 함께 긴 두 줄의 관통 사격이 접근로를 지킵니다.',{rays:2,pattern:'cross',reach:535,width:24,stun:.6}),
      T('삼각 포진','deploy','dash','삼각형으로 자동포 세 대를 설치합니다. 이동한 뒤에도 포대가 남아 사격합니다.',{device:'turret',count:3,duration:10,pierce:2})
    ]
  };
  const PALETTE={gravity:'#c8adff',fire:'#ffa36b',frost:'#9af1ff',electric:'#c6b4ff',shrapnel:'#ffd079',repel:'#e0cb91',guard:'#9bf2c8'};
  const COOLDOWNS=[9,16,26];
  const perks=(id,front=false)=>SIGNATURES[id].map((tech,i)=>{
    const trigger=front?tech.trigger:'rear';
    const size=Object.fromEntries(['radius','width','jump'].filter(key=>tech[key]).map(key=>[key,tech[key]*2]));
    return {...tech,...size,rank:i,level:LEVELS[i],cooldown:COOLDOWNS[i],description:TRIGGERS[trigger]+' · '+tech.description,trigger};
  });
  const point=(p,angle,distance)=>({x:p.x+Math.cos(angle)*distance,y:p.y+Math.sin(angle)*distance});
  const toward=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const COMMANDS=new Map();
  function loadout(id,front){
    const key=id+'/'+front;
    if(!COMMANDS.has(key))COMMANDS.set(key,perks(id,front));
    return COMMANDS.get(key);
  }

  class Tactics {
    constructor(api){this.api=api;this.clear();}
    clear(){this.effects=[];this.jobs=[];}
    add(effect){
      if(this.effects.length>=57)this.effects.shift();
      this.effects.push({...effect,age:0});
    }
    schedule(delay,perform){if(this.jobs.length<45)this.jobs.push({delay,perform});}
    targets(p,r){return this.api.nearby(p.x,p.y,r+76).filter(e=>!e.dead&&distance(e,p)<=r+e.r);}
    try(npc,event,context={}){
      const car=this.api.vehicle(),level=npc?.level||1;
      if(level<10||car.time<(npc.techGap||0))return false;
      const list=loadout(npc.weapon.id,npc.seat==='front');
      const tech=list.findLast(t=>t.level<=level&&t.trigger===event&&car.time>=(npc.techReady?.[t.level]||0));
      if(!tech)return false;
      const from=context.origin||{x:car.x,y:car.y,z:54};
      const heading=context.angle??car.turret;
      const priority=tech.priority||'close';
      const target=tech.kind==='duel'?(this.api.acquire(from.x,from.y,tech.reach||850,'helper','boss')||this.api.acquire(from.x,from.y,tech.reach||850,'helper','heavy')):tech.placement==='self'?car:
        (tech.priority?this.api.acquire(from.x,from.y,820,'helper',priority):null)||
        context.target||this.api.acquire(from.x,from.y,545,'helper',priority);
      if(!target&&(tech.kind==='chain'||tech.kind==='duel'))return false;
      const p=target?{x:target.x,y:target.y}:point(from,heading,180);
      const angle=tech.placement==='self'||event==='dash'?heading:distance(from,p)>8?toward(from,p):heading;
      npc.techReady??={};
      npc.techReady[tech.level]=car.time+tech.cooldown;
      npc.techGap=car.time+2.6;
      const c=this.api.character(npc.characterId);
      const color=PALETTE[tech.mode]||c.color;
      const base=[82,138,234][tech.rank]+(level-tech.level)*3;
      const power=base*(tech.strength||1);
      this.add({kind:'signal',p:{x:car.x,y:car.y},color,radius:56+tech.rank*12,life:.55,rank:tech.rank});
      this.api.notice(npc,tech,color);
      const input={tech,from,p,angle,target,color,power,npc};
      this[tech.kind](input);
      return true;
    }
    fleet({tech,npc}){
      this.api.boostDrones(npc,tech);
    }
    duel({tech,from,target,color,power}){
      const car=this.api.vehicle();
      if(tech.expose)exposeBoss(target,tech.expose,car.time,tech.duration);
      if(tech.rate)boostAgainstBoss(car,target,tech.rate,tech.duration);
      const count=tech.count||1,delay=tech.delay??.15;
      for(let i=0;i<count;i++)this.schedule(delay+i*.105,()=>{
        if(target.dead)return;
        const p={x:target.x,y:target.y},execute=tech.execute&&target.hp<target.maxHp*.45?tech.execute:1;
        this.add({kind:'bolt',from,p,color,life:.33,rank:tech.rank});
        this.damage(target,power*(1+(tech.ramp||0)*i)*execute,tech,p);
      });
    }
    damage(e,power,{slow,stun,burn,push,shatter},p){
      if(e.dead)return;
      if(shatter&&IronStatus.has(e,'chill'))power*=1.7;
      this.api.damage(e,power,'helper');
      if(e.dead)return;
      if(slow)this.api.status(e,'chill',1.35,slow);
      if(stun)this.api.status(e,'shock',stun);
      if(burn)this.api.status(e,'burn',2.5,burn,'helper');
      if(push)this.api.push(e,p.x,p.y,push);
    }
    pulse(p,radius,power,tech,color){
      this.add({kind:'impact',p,radius,life:.53,color,rank:tech.rank,shape:tech.shatter?'frost':tech.mode||tech.pattern});
      for(const e of this.targets(p,radius))this.damage(e,power,tech,p);
    }
    beam({tech,from,p,angle,color,power}){
      const count=tech.rays||1,reach=tech.reach||490,width=tech.width||22,delay=tech.delay??.2;
      const rays=Array.from({length:count},(_,i)=>{
        const offset=i-(count-1)/2;
        const start=tech.pattern==='cross'?point(from,angle+Math.PI/2,offset*112):from;
        const heading=tech.pattern==='cross'?toward(start,distance(from,p)>60?p:point(from,angle,225)):angle+offset*(tech.pattern==='wings'?1.35:tech.spread||.18);
        return {start,heading,end:point(start,heading,reach)};
      });
      this.add({kind:'beam',rays,width,color,rank:tech.rank,delay,life:delay+.45});
      this.schedule(delay,()=>{
        const hit=new Set();
        for(const ray of rays){
          const mid=point(ray.start,ray.heading,reach*.5),dx=Math.cos(ray.heading),dy=Math.sin(ray.heading);
          for(const e of this.targets(mid,reach*.5+width)){
            const x=e.x-ray.start.x,y=e.y-ray.start.y,along=x*dx+y*dy,cross=Math.abs(x*dy-y*dx);
            if(hit.has(e.id)||along<-e.r||along>reach+e.r||cross>width+e.r)continue;
            hit.add(e.id);
            this.damage(e,power*(count>1?.83:1),tech,ray.start);
          }
        }
      });
    }
    barrage({tech,p,from,angle,color,power}){
      const count=tech.count,radius=tech.radius,delay=tech.delay??.43;
      const spots=Array.from({length:count},(_,i)=>{
        if(tech.pattern==='advance')return point(from,angle,65+i*62);
        if(tech.pattern==='line'||tech.pattern==='cross')return point(p,angle+(tech.pattern==='cross'?Math.PI/2:0),(i-(count-1)/2)*86);
        if(tech.pattern==='bloom')return i===0?p:point(p,angle+(i-1)*Math.PI*2/(count-1),radius*1.02);
        if(i===count-1&&count>=5)return p;
        const circleCount=count>=5?count-1:count;
        return point(p,angle+i*Math.PI*2/circleCount,radius*(circleCount>4?1.23:.81));
      });
      spots.forEach((spot,i)=>{
        const wait=delay+i*(tech.rank===2?.135:.105);
        this.add({kind:'warning',p:spot,radius,color,rank:tech.rank,life:wait+.08,delay:wait});
        this.schedule(wait,()=>{
          const final=spot===p&&i===count-1;
          this.pulse(spot,radius*(final?1.33:1),power*(final?.82:.56),tech,color);
        });
      });
    }
    zone({tech,p,color,power}){
      const {radius,duration,mode}=tech;
      const zone={kind:'zone',mode,p:{x:p.x,y:p.y},radius,color,rank:tech.rank,life:duration,anchor:tech.anchor,interval:0,power,tech};
      this.add(zone);
    }
    tickZone(effect){
      const {p,mode,radius,tech,power,color}=effect;
      const burn=mode==='fire'?power*.19:0;
      const slow=mode==='frost'?.72:mode==='gravity'?.28:0;
      const push={gravity:-28,repel:42,guard:34}[mode];
      const stun=mode==='electric'?.58:tech.stun||0;
      const targets=this.targets(p,radius);
      for(const e of targets){
        this.damage(e,power*(mode==='guard'?.19:.31),{...tech,slow,burn,push,stun},p);
      }
      if(!targets.length)return;
      if(mode==='electric'){
        for(const e of targets.slice(0,4))this.add({kind:'bolt',from:{...e,z:145},p:{x:e.x,y:e.y},color,life:.27,rank:tech.rank});
      }else{
        this.add({kind:'impact',p:{...p},radius,rank:tech.rank,shape:mode,color,life:.4,soft:true});
      }
    }
    ward({tech,p,color,power}){
      const car=this.api.vehicle();
      if(tech.heal&&car.hp<car.maxHp)this.api.heal(car.maxHp*tech.heal);
      if(tech.shield)this.api.shield(car,car.maxHp*tech.shield,tech.duration||3);
      this.zone({tech:{...tech,mode:'guard',duration:tech.duration||2.5,anchor:true},p:car,color,power});
    }
    chain({tech,from,p,target,color,power}){
      const hit=new Set();
      let e=target&&!target.dead?target:this.api.acquire(p.x,p.y,190,'helper');
      let start=from;
      for(let i=0;i<tech.count&&e;i++){
        const link={x:e.x,y:e.y};
        hit.add(e.id);
        const enemy=e,startAt={...start};
        this.schedule(.075*i,()=>{
          this.add({kind:'bolt',from:startAt,p:link,color,life:.44,rank:tech.rank});
          this.damage(enemy,power*.82**i,tech,link);
        });
        start=link;
        e=this.api.acquire(link.x,link.y,tech.jump,'helper','close',hit);
      }
    }
    deploy({tech,from,angle,npc,color,power}){
      for(let i=0;i<tech.count;i++){
        const phase=i*Math.PI*2/tech.count+angle+Math.PI/2;
        const p=point(from,phase,tech.device==='drone'?54:70);
        this.api.deploy(npc,tech,p,phase,power,color);
        this.add({kind:'signal',p,radius:43,color,rank:tech.rank,life:.85});
      }
    }
    update(dt){
      const zones=this.effects.filter(e=>e.kind==='zone');
      for(const effect of this.effects)effect.age+=dt;
      this.effects=this.effects.filter(e=>e.age<e.life);
      const jobs=this.jobs;this.jobs=[];
      for(const job of jobs){
        job.delay-=dt;
        if(job.delay<=0)job.perform();
        else this.jobs.push(job);
      }
      const car=this.api.vehicle();
      for(const zone of zones){
        if(zone.anchor){zone.p.x=car.x;zone.p.y=car.y;}
        if(zone.age>=zone.life){
          if(zone.tech.finish||zone.mode==='gravity')this.pulse(zone.p,zone.radius*1.13,zone.power*.88,{...zone.tech,push:57,shatter:zone.mode==='frost'},zone.color);
          continue;
        }
        zone.interval-=dt;
        if(zone.interval<=0){zone.interval+=zone.mode==='guard'?1.65:.72;this.tickZone(zone);}
      }
    }
  }
  function exposeBoss(enemy,amount,time,duration){
    if((enemy.crewExposureUntil||0)>time&&enemy.crewExposure>amount)return;
    enemy.crewExposure=amount;
    enemy.crewExposureUntil=time+duration;
  }
  function boostAgainstBoss(car,target,rate,duration){
    const active=car.bossAssist;
    if(active?.until>car.time&&!active.target.dead&&active.rate>rate)return;
    car.bossAssist={target,rate,until:car.time+duration};
  }
  function bossImpact(enemy,{role,bonus,rank},car){
    if(enemy.kind!=='boss')return 1;
    let multiplier=1+bonus;
    if(role==='expose')exposeBoss(enemy,.12+.016*rank,car.time,2.4);
    if(role==='burst'){
      const prior=enemy.crewBurstUntil>car.time?enemy.crewBurst:0;
      enemy.crewBurst=Math.min(7,prior+1);
      enemy.crewBurstUntil=car.time+1.2;
      multiplier*=1+(enemy.crewBurst-1)*(.045+.006*rank);
    }
    if(role==='execute'&&enemy.hp<enemy.maxHp*.45)multiplier*=1.55;
    if(role==='support')boostAgainstBoss(car,enemy,.095+.013*rank,2);
    return multiplier;
  }
  globalThis.IronCrewTactics={Tactics,perks,LEVELS,bossImpact};
})();
