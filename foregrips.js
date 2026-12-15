/* Foregrips occupy the same front underside rail as the launcher. */
(() => {
  'use strict';
  const {PARTS,SLOTS,number,percent}=IronArmory;
  const MODULES={},COLORS={};
  const GRIPS={
    grip_guard:{
      name:'VG 제압 수직 손잡이',short:'근접 제압',color:'#e5b887',demerit:{rate:-.08},
      desc:'근거리 명중 시 주변 밀치기·둔화',
      stats:rank=>({distance:180,radius:64+rank*10,push:12+rank*6,cooldown:0}),
      detail(r){const s=this.stats(r);return `근거리 명중 시 주변 밀치기 ${s.push} (반경 ${s.radius}) · 둔화 1초 · ${IronArmory.demeritText(this.demerit)}`;}
    },
    grip_lamp:{
      name:'FL 발열 손잡이',short:'근접 발화',color:'#f5a77b',demerit:{spread:.12},
      desc:'근거리 명중 시 주변 화상',
      stats:rank=>({distance:195,radius:50+rank*12,heatBurn:.14+rank*.08,cooldown:0}),
      detail(r){const s=this.stats(r);return `근거리 명중 시 반경 ${s.radius} ${IronStatus.describe('burn',3,s.heatBurn)} · ${IronArmory.demeritText(this.demerit)}`;}
    },
    grip_salvage:{
      name:'RC 회수 손잡이',short:'처치 급탄',color:'#9edcb9',demerit:{reload:.15},
      desc:'직격 처치 시 탄약 회복',
      stats:rank=>({refund:rank,cooldown:0}),
      detail(r){const s=this.stats(r);return `처치 시 탄약 +${s.refund}발 · ${IronArmory.demeritText(this.demerit)}`;}
    },
    grip_dash:{
      name:'DX 전격 압착 손잡이',short:'탄폭 확대 · 감전',color:'#8bcbe4',
      desc:'탄환 크기 확대 · 주기 감전',
      stats:rank=>({bulletWidth:1.55*rank,shock:.16+.10*rank,interval:Math.max(2,6-Math.floor(rank/2))}),
      detail(r){const s=this.stats(r);return `${IronArmory.statText('탄환 크기',s.bulletWidth)} · ${s.interval}발마다 ${IronStatus.describe('shock',s.shock)}`;}
    },
    grip_smoke:{
      name:'SM 서리 분사 손잡이',short:'재장전 냉기',color:'#a4d5ec',demerit:{reload:.12},
      desc:'재장전 시 냉기 장판 생성',
      stats:rank=>({radius:62+rank*10,duration:2+rank*.25,slow:.45,cooldown:0}),
      detail(r){const s=this.stats(r);return `재장전 시 냉기 장판 ${number(s.duration)}초 (반경 ${s.radius} · 감속 ${percent(s.slow)}) · ${IronArmory.demeritText(this.demerit)}`;}
    }
  };
  Object.entries(GRIPS).forEach(([id,grip],variant)=>{
    const {name,short,color,desc}=grip;
    PARTS[id]={
      name,short,code:'UB / '+(id==='grip_dash'?'ARC':id.slice(5).toUpperCase()),kind:'grip',mount:['UB-40'],tags:[],
      icon:'grip',effect:id,variant,demerit:grip.demerit,desc
    };
    COLORS[id]=color;
    MODULES[id]={name,short,color,icon:'┬',desc:PARTS[id].desc,detail:rank=>grip.detail(rank)};
  });
  SLOTS.underbarrel.name='총열 하부 레일';
  SLOTS.underbarrel.kinds.push('grip');
  function active(model){
    const id=model.slots.underbarrel,grip=GRIPS[id];
    if(!model.active('underbarrel'))return null;
    const part=PARTS[id];
    if(!grip)return part.kind==='grip'&&part.forge?{id,short:part.short,color:globalThis.IronVariants.COLORS[id],variant:true}:null;
    return {id,short:grip.short,color:grip.color,...grip.stats(model.level(id,'underbarrel'))};
  }
  globalThis.IronForegrips={MODULES,COLORS,active};
})();
