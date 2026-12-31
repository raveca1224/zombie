/* Browser-local permanent vehicle upgrades. Weapon rewards live in armory.js. */
(() => {
  'use strict';
  const KEY='iron-circuit-garage-v1';
  const CHASSIS=[
    {id:'scout',name:'스카우트 경장갑차',code:'RCV-04',materials:{}},
    {id:'apc',name:'APC-07 장갑차',code:'APC-07',materials:{plate_u:2,car_battery:1,ifak:1}},
    {id:'bastion',name:'배스천 중장갑차',code:'HAC-12',materials:{plate_r:2,tac_core:1,armor_plate:2,ssd:2}}
  ];
  const UPGRADES={
    hull:{name:'증설 장갑',icon:'▱',perTier:3,cost:30,value:n=>30+n*4.5,display:n=>`${Math.round(30+n*4.5)} HP`,desc:'최대 내구도 증가'},
    engine:{name:'엔진 튜닝',icon:'»',perTier:2,cost:40,value:n=>340*(1+n*.06),display:n=>`${Math.round(340*(1+n*.06))} SPD`,desc:'기본 이동 속도의 6% 증가'},
    magnet:{name:'회수 장치',icon:'◎',perTier:2,cost:25,value:n=>110+n*20,display:n=>`${110+n*20} 범위`,desc:'크레딧 회수 반경 +20'},
    boost:{name:'부스터 냉각',icon:'≋',perTier:2,cost:50,value:n=>2.6-n*.16,display:n=>`${Math.round(2.6-n*.16)}초`,desc:'부스터 재사용 대기시간 단축'},
    plating:{name:'충격 흡수 장갑',icon:'◇',perTier:2,cost:70,value:n=>n*.04,display:n=>`${n*4}% 감소`,desc:'받는 피해 감소율 +4%p'},
    cargo:{name:'짐칸 확장',icon:'▣',perTier:1,cost:65,value:n=>2+n,display:n=>`${2+n}명`,desc:'짐칸 구조 정원 +1명'}
  };
  const UPGRADE_IDS=Object.keys(UPGRADES);
  for(const u of Object.values(UPGRADES))u.max=u.perTier*CHASSIS.length;
  const legacyCaps={hull:8,engine:5,magnet:6,boost:5,plating:5};
  const price=(base,level)=>Math.ceil(base*1.65**level);
  const upgradesPerTier=Object.values(UPGRADES).reduce((sum,u)=>sum+u.perTier,0);
  const BOUNTIES={walker:1,runner:1,roller:1,shambler:1,brute:1,beast:1,splitter:1,crawler:1,bomber:1,raider:4,raider_mule:8,raider_truck:5,raider_tank:6,raider_hunter:4,raider_squad:5,sniper:1,sniper2:1,sniper3:1,sniper4:1,boss:1};
  const XP_REWARDS={walker:.45,runner:.45,roller:.45,shambler:.90,crawler:1.5,beast:2.2,splitter:2.4,bomber:2.6,raider:55,raider_mule:55,raider_truck:55,raider_tank:55,raider_hunter:55,raider_squad:55,sniper:1.8,sniper2:2.6,sniper3:3.8,sniper4:5.5,brute:4.5,boss:55};
  const integer=(x,max)=>Number.isFinite(x)?Math.min(max,Math.max(0,Math.floor(x))):0;
  function clean(data){
    const current=data?.version===2;
    const tier=current?Math.max(1,integer(data.garage?.tier,CHASSIS.length)):1;
    const unlocked=CHASSIS.slice(0,tier);
    const skin=unlocked.find(chassis=>chassis.id===data?.garage?.skin)?.id??unlocked.at(-1).id;
    const levels=Object.fromEntries(UPGRADE_IDS.map(id=>[id,integer(data?.levels?.[id],current?UPGRADES[id].max:legacyCaps[id]??0)]));
    const repairRanks=current?0:integer(data?.levels?.repair,6);
    let refund=0;
    for(let level=0;level<repairRanks;level++)refund+=price(60,level);
    return {
      version:2,credits:Math.min(1e9,integer(data?.credits,1e9)+refund),earned:integer(data?.earned,1e12),
      levels,garage:{tier,skin},base:globalThis.IronBaseCampaign?.clean(data?.base)??{items:{},quests:{}}
    };
  }
  class Profile {
    constructor(storage){
      this.storage=storage;this.saved=!!storage;this.data=clean(null);
      try{
        const raw=storage?.getItem(KEY);
        if(raw)this.data=clean(JSON.parse(raw));
        // v52 recorded forest clears in the slot's separate best record.
        if(!this.data.base.forestCleared&&globalThis.IronSortie?.record(storage).forestCleared)this.data.base.forestCleared=true;
      }catch{this.saved=false;}
    }
    commit(next,{requireSave=false}={}){
      try{if(!this.storage)throw new Error('storage unavailable');this.storage.setItem(KEY,JSON.stringify(next));this.saved=true;}catch{this.saved=false;}
      if(this.saved||!requireSave)this.data=next;
      return this.saved;
    }
    collectCredits(value){const n=integer(value,1e9);if(!n)return 0;this.commit({...this.data,credits:Math.min(1e9,this.data.credits+n),earned:Math.min(1e12,this.data.earned+n)});return n;}
    earn(kind){return this.collectCredits(BOUNTIES[kind]||1);}
    tierProgress(){
      const {levels,garage:{tier}}=this.data;
      const bought=UPGRADE_IDS.reduce((sum,id)=>{
        const {perTier}=UPGRADES[id];
        return sum+integer(levels[id]-perTier*(tier-1),perTier);
      },0);
      return {bought,total:upgradesPerTier,complete:bought===upgradesPerTier};
    }
    cost(id){
      if(!Object.hasOwn(UPGRADES,id))return null;
      const {perTier,cost}=UPGRADES[id],level=this.data.levels[id];
      return level<perTier*this.data.garage.tier?price(cost,level):null;
    }
    buy(id){
      if(!Object.hasOwn(UPGRADES,id))return {ok:false,reason:'존재하지 않는 강화입니다.'};
      const cost=this.cost(id);
      if(cost===null)return {ok:false,reason:'현재 차량 단계에서 가능한 강화를 마쳤습니다.'};
      const {credits,levels}=this.data;
      if(credits<cost)return {ok:false,reason:`${cost-credits} 크레딧이 더 필요합니다.`};
      const level=levels[id]+1;
      const next={...this.data,credits:credits-cost,levels:{...levels,[id]:level}};
      if(!this.commit(next,{requireSave:true}))return {ok:false,reason:'강화를 저장하지 못했습니다. 다시 시도하세요.'};
      return {ok:true,level,cost};
    }
    replaceChassis(id){
      const {base,garage:{tier}}=this.data,chassis=CHASSIS[tier];
      if(!chassis||chassis.id!==id)return {ok:false,reason:'다음 단계 차량만 해금할 수 있습니다.'};
      if(!this.tierProgress().complete)return {ok:false,reason:'현재 차량의 강화를 모두 완료하세요.'};
      const stash=globalThis.IronLoot?IronLoot.cloneStash(base.stash||IronLoot.createStash(1)):null;
      const items=stash?IronLoot.countsInGrid(stash):{...base.items};
      for(const [material,need] of Object.entries(chassis.materials)){
        if((items[material]||0)<need)return {ok:false,reason:'차량 교체에 필요한 창고 재료가 부족합니다.'};
        if(stash)IronLoot.removeByDefId(stash,material,need);
        else{items[material]-=need;if(!items[material])delete items[material];}
      }
      const nextBase=stash?{...base,stash,items:IronLoot.countsInGrid(stash)}:{...base,items};
      const next={...this.data,base:nextBase,garage:{tier:tier+1,skin:chassis.id}};
      if(!this.commit(next,{requireSave:true}))return {ok:false,reason:'차량 교체를 저장하지 못했습니다. 다시 시도하세요.'};
      return {ok:true,chassis};
    }
    selectSkin(id){
      const garage=this.data.garage;
      if(!CHASSIS.slice(0,garage.tier).some(chassis=>chassis.id===id))return {ok:false,reason:'해금한 차량 외형을 선택하세요.'};
      if(id===garage.skin)return {ok:true};
      if(!this.commit({...this.data,garage:{...garage,skin:id}},{requireSave:true}))return {ok:false,reason:'선택한 외형을 저장할 수 없습니다.'};
      return {ok:true};
    }
    vehicle(){
      const {levels:l,garage:{tier,skin}}=this.data;
      return {tier,skin,maxHp:UPGRADES.hull.value(l.hull),speed:UPGRADES.engine.value(l.engine),
        magnet:UPGRADES.magnet.value(l.magnet),boostCooldown:UPGRADES.boost.value(l.boost),
        reduction:UPGRADES.plating.value(l.plating),cargo:UPGRADES.cargo.value(l.cargo)};
    }
  }
  globalThis.IronProgress={KEY,CHASSIS,UPGRADES,BOUNTIES,XP_REWARDS,Profile};
})();
