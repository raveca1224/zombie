/* Trigger / timer / payload combinations, and optional shoulder stocks. */
(() => {
  'use strict';
  const {PARTS,SLOTS,statText,number,percent,bulletWidth}=IronArmory, MODULES={},COLORS={};
  const SPLIT_DELAY=.08, EXPAND_TIME=.13, RAMP_TIME=.14;
  const COLOSSUS_WIDTH=[0,4.5,11,20,32,46];
  const effects=[
    ['echo','EC 잔향 사격 제어기','잔향 사격','control',['PIC-R'],'#a3cfee',r=>`0.18초 뒤 잔향탄 +1발 (${percent(.25*r)})`],
    ['timerSplit','TS 시한 분열 탄피','시한 분열','casing',['20mm','20mm-S'],'#b9d0a2',r=>`명중·0.08초 후 파편 ${2+r}개 (35%)`],
    ['residue','RF 잿불 탄두','잿불 지대','warhead',['20mm'],'#f5af80',r=>`불바닥 1.6초 (반경 ${38+7*r} · 초당 ${percent(.18*r)} 화상)`],
    ['expanding','EX 팽창 탄두','팽창','warhead',['20mm'],'#d4b5e4',r=>`탄환 크기 +${percent(bulletWidth(.85,r))} → +${percent(5.5*r)} · 피해 최대 +${percent(.22*r)}`],
    ['colossus','CL 40mm 초거대 탄두','초거대','warhead',['20mm'],'#ffd188',r=>`탄환 크기 +${percent(COLOSSUS_WIDTH[Math.min(5,r)])}`],
    ['ramp','RA 점증 연소 장약','점증 연소','propellant',['20mm'],'#e0b58a',r=>`비행 가속 최대 +${percent(.35*r)} · 피해 +${percent(.08*r)}→+${percent(.24*r)}`],
    ['deathNova','DN 유폭 기폭 뇌관','사후 기폭','primer',['20mm'],'#e0a3b0',r=>`처치 시 폭발 (반경 ${50+12*r} · ${percent(.35*r)})`]
  ];
  for(const [id,name,short,kind,mount,color,detail] of effects){
    const desc=detail(1);
    PARTS[id]={name,short,kind,mount,tags:[],code:'SYN / '+id.toUpperCase(),icon:kind==='control'?'control':kind==='warhead'?'payload':'core',effect:id,desc};
    COLORS[id]=color;MODULES[id]={name,short,icon:kind==='control'?'◌':'◇',color,child:kind!=='control',desc,detail};
  }
  const stocks=[
    ['stock_skeleton','SK 스켈레톤 대구경 개머리판','스켈레톤',{spread:.9,recovery:.12,width:.45},'#b4c8cf'],
    ['stock_buffer','RB 반동 완충 개머리판','반동 완충',{heat:.84,spread:.92,crit:.06},'#c1b28f'],
    ['stock_precision','PR 표적 인계 개머리판','표적 인계',{crewMark:true,crit:.16},'#acbfd9'],
    ['stock_light','LW 경량 속사 개머리판','경량 속사',{reload:.92,recovery:.12,crit:.05},'#d1c5a7'],
    ['stock_balanced','CB 처치 안정 개머리판','처치 안정',{killRecovery:true,crit:.05},'#b4cda6'],
    ['stock_hydraulic','HY 유압 거포 개머리판','유압 거포',{heat:.8,width:.52},'#b8bacf']
  ];
  SLOTS.stock={name:'개머리판',code:'20',parent:null,kinds:['stock'],tags:['M01-STOCK'],depth:0,branch:'weapon'};
  const pistolStocks={stock_skeleton:{width:.65,crit:.05},stock_light:{reload:.9,crit:.06}};
  const stockDataFor=(id,weapon)=>(weapon==='pistol'?pistolStocks[id]:null)||PARTS[id]?.stockData||{};
  stocks.forEach(([id,name,short,stockData,color],variant)=>{
    const detail=(r,weapon)=>{
      const data=weapon==='pistol'&&pistolStocks[id]||stockData;
      if(data.crewMark)return `치명타 시 뒷좌석 집중 표식 ${number(2+r*.75)}초 (피해 +${percent(.16+.12*r)}) · ${statText('치명타 확률',data.crit*r)}`;
      if(data.killRecovery)return `처치 시 탄 퍼짐 −${percent(.15*r)}p${data.crit?' · '+statText('치명타 확률',data.crit*r):''}`;
      return [
        statText('탄 퍼짐',(data.spread||1)**r-1),
        statText('연사 중 탄 퍼짐 누적',(data.heat||1)**r-1),
        statText('집탄 회복',(data.recovery||0)*r),
        statText('재장전 시간',(data.reload||1)**r-1),
        statText('치명타 확률',(data.crit||0)*r),
        statText('탄환 크기',bulletWidth(data.width||0,r))
      ].filter(Boolean).join(' · ');
    };
    PARTS[id]={name,short,code:'STOCK / '+id.slice(6).toUpperCase(),kind:'stock',mount:['M01-STOCK'],tags:[],icon:'stock',effect:id,variant,stockData,desc:detail(1)};
    COLORS[id]=color;MODULES[id]={name,short,icon:'⊏',color,child:false,desc:PARTS[id].desc,detail};
  });
  function stockStats(model){
    const base={spread:1,heat:1,recovery:1,crit:0,reload:1};if(!model.active('stock'))return base;
    const id=model.slots.stock,d=stockDataFor(id,model.weapon),r=model.level(id,'stock');
    return {spread:(d.spread||1)**r,heat:(d.heat||1)**r,recovery:1+(d.recovery||0)*r,crit:(d.crit||0)*r,reload:(d.reload||1)**r,width:bulletWidth(d.width||0,r)};
  }
  function shellStats(s,age){
    const ramp=s.ramp||0,accel=Math.min(1,age/RAMP_TIME);
    const rank=s.expanding||0,growth=Math.min(1,age/EXPAND_TIME),initial=rank?bulletWidth(.85,rank):0;
    return {speed:1+.35*ramp*accel,radius:1+initial+(5.5*rank-initial)*growth+(COLOSSUS_WIDTH[Math.min(5,s.colossus||0)]||0),damage:1+.22*rank*growth+ramp*(.08+.16*accel)};
  }
  function projectileRadius(base,staticBonus,shellRadius){
    return Math.min(360,base*(staticBonus+shellRadius));
  }
  globalThis.IronSynthesis={projectileRadius,MODULES,COLORS,effects,stocks,stockStats,stockDataFor,shellStats,SPLIT_DELAY};
})();
