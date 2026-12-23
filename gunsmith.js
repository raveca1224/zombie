/* Persistent weapon builds. Models in a family use that family's armory layout. */
(() => {
  'use strict';
  const models={
    pistol:[
      {id:'p08',code:'P-08',name:'정밀 권총',price:0,burst:1},
      {id:'p17',code:'P-17',name:'제식 권총',price:180,burst:1,damage:57,capacity:14,reload:1.27,rate:4.7,
        look:{metal:'#776b53',trim:'#d4b78e',panel:'#60513e',shape:'square'}},
      {id:'p93',code:'P-93',name:'선봉 권총',price:430,burst:2,damage:61,capacity:16,reload:1.21,rate:4.9,
        look:{metal:'#749193',trim:'#d2e2da',panel:'#426260',shape:'open'}},
      {id:'p21',code:'P-21',name:'경기 권총',price:760,burst:1,damage:69,capacity:18,reload:1.12,rate:5.2,
        look:{metal:'#8e99a3',trim:'#dbb377',panel:'#504c5d',shape:'sport'}}
    ],
    rifle:[
      {id:'m01',code:'M-01',name:'전술 소총',price:0,burst:1},
      {id:'m04',code:'M-04',name:'기동 소총',price:280,burst:1,damage:23,capacity:32,reload:1.72,rate:14.5,
        look:{metal:'#717f69',trim:'#b4c39a',panel:'#445140',shape:'carbine'}},
      {id:'m16',code:'M-16',name:'선봉 소총',price:590,burst:3,damage:26,capacity:34,reload:1.63,rate:14.8,
        look:{metal:'#68818d',trim:'#b9d0d9',panel:'#38545f',shape:'ridge'}},
      {id:'m36',code:'M-36',name:'돌파 소총',price:1040,burst:1,damage:30,capacity:38,reload:1.54,rate:15.25,
        look:{metal:'#96806d',trim:'#e4c09b',panel:'#614944',shape:'bridge'}}
    ],
    shotgun:[
      {id:'s12',code:'S-12',name:'펌프 샷건',price:0,burst:1,pellets:7,damage:34,capacity:1,reload:.62,rate:2.2,range:410},
      {id:'s24',code:'S-24',name:'단축 샷건',price:220,burst:1,pellets:7,damage:38,capacity:1,reload:.54,rate:2.4,range:385,
        look:{metal:'#6f6b58',trim:'#cfa97a',panel:'#4b4235',shape:'sawed'}},
      {id:'s87',code:'S-87',name:'참호 샷건',price:520,burst:1,pellets:8,damage:41,capacity:1,reload:.58,rate:2.3,range:430,
        look:{metal:'#647582',trim:'#d8c29a',panel:'#394752',shape:'trench'}},
      {id:'s99',code:'S-99',name:'파쇄 샷건',price:960,burst:1,pellets:9,damage:48,capacity:1,reload:.52,rate:2.5,range:445,
        look:{metal:'#8a6661',trim:'#f0be86',panel:'#593435',shape:'riot'}}
    ],
    chainsaw:[
      {id:'cs09',code:'CS-09',name:'공성 전기톱',price:0,burst:1,damage:108,capacity:0,reload:0,rate:1.30,reach:165,arc:Math.PI*.72},
      {id:'cs24',code:'CS-24',name:'벌목 전기톱',price:220,burst:1,damage:120,capacity:0,reload:0,rate:1.40,reach:178,arc:Math.PI*.76,
        look:{metal:'#996b45',trim:'#e5be75',panel:'#5c3825',shape:'timber'}},
      {id:'cs55',code:'CS-55',name:'파쇄 톱날',price:540,burst:1,damage:132,capacity:0,reload:0,rate:1.50,reach:192,arc:Math.PI*.80,
        look:{metal:'#6d7c86',trim:'#f0a55e',panel:'#38464e',shape:'ripper'}},
      {id:'cs99',code:'CS-99',name:'둠스데이 톱',price:980,burst:1,damage:148,capacity:0,reload:0,rate:1.60,reach:208,arc:Math.PI*.86,
        look:{metal:'#8a4b4b',trim:'#ffd07a',panel:'#4a2328',shape:'doom'}}
    ]
  };
  const byId=Object.fromEntries(Object.entries(models).flatMap(([family,list])=>list.map(model=>[model.id,{...model,family}])));
  const get=id=>Object.hasOwn(byId,id)?byId[id]:null;
  const owned=(guns,model)=>!!model&&(!model.price||guns?.owned?.includes(model.id));
  function clean(raw){
    const ids=Array.isArray(raw?.owned)?[...new Set(raw.owned.filter(id=>get(id)?.price>0))]:[];
    const guns={owned:ids,loadouts:{}};
    for(const [family,list] of Object.entries(models)){
      const selected=raw?.loadouts?.[family];
      const valid=id=>get(id)?.family===family&&owned(guns,get(id));
      guns.loadouts[family]={model:valid(selected?.model)?selected.model:list[0].id,skin:valid(selected?.skin)?selected.skin:null};
    }
    return guns;
  }
  function spec(id){
    const {family,code,name,burst,damage,capacity,reload,rate,pellets,range,reach,arc}=get(id);
    const base=IronFirearm.profile(family);
    return {...base,title:code+' '+name,code,modelId:id,burst,damage:damage??base.damage,
      capacity:capacity??base.capacity,reload:reload??base.reload,rate:rate??base.rate,
      pellets:pellets??base.pellets??1,range:range??reach??base.range,reach:reach??base.reach,arc:arc??base.arc};
  }
  function configure(family,guns){
    const selected=guns?.loadouts?.[family];
    const id=selected?.model??models[family]?.[0].id;
    return id?{...spec(id),skinId:selected?.skin??id}:IronFirearm.profile(family);
  }
  const mode=spec=>spec.melee?'근접 광역':spec.pellets>1?spec.pellets+'발 산탄':spec.burst>1?spec.burst+'점사':'단발';
  const locked=(base,family)=>family==='rifle'&&!IronBaseCampaign.rifleUnlocked(base);
  function change(profile,action,id){
    const model=get(id);
    if(!model)return {ok:false,message:'총기를 찾을 수 없습니다.'};
    const {base,credits}=profile.data,{family,price,name}=model;
    if(locked(base,family))return {ok:false,message:'통신소에 메인 스토리 3장 완료를 보고하면 소총이 해금됩니다.'};
    const guns=clean(base.guns);
    let cost=0,message;
    if(action==='buy'){
      if(owned(guns,model))return {ok:false,message:'이미 보유 중입니다.'};
      if(credits<price)return {ok:false,message:'제작에 필요한 크레딧이 부족합니다.'};
      guns.owned.push(id);
      cost=price;
      message=name+' 제작 완료. 성능이나 외형으로 적용할 수 있습니다.';
    }else{
      if(!owned(guns,model))return {ok:false,message:'먼저 총기를 제작하세요.'};
      const selected=guns.loadouts[family];
      if(action==='equip'){
        selected.model=id;
        message=name+' 성능을 적용했습니다.';
      }else if(action==='skin'||action==='match'){
        selected.skin=action==='skin'?id:null;
        message=action==='skin'?name+' 외형을 적용했습니다.':'성능을 적용한 총기의 외형을 사용합니다.';
      }else return {ok:false,message:'선택한 작업을 확인하세요.'};
    }
    const next={...profile.data,credits:credits-cost,base:{...base,guns}};
    return profile.commit(next,{requireSave:true})?{ok:true,message}:{ok:false,message:'총기 변경을 저장하지 못했습니다. 다시 시도하세요.'};
  }
  globalThis.IronGuns={models,get,owned,clean,spec,configure,mode,locked,change};
})();
