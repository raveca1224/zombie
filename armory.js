/* Physical part hierarchy and combat-effect compiler. No DOM dependencies. */
(() => {
  'use strict';
  const PARTS = {
    barrel_service: {name:'M-01 표준 포신', short:'표준 포신', code:'B-20 / SERVICE', kind:'barrel', mount:['M01-B'], tags:['M20'], icon:'barrel', desc:'M-01 기본 포신'},
    barrel_heavy: {name:'HB-28 중포신', short:'중포신', code:'B-28 / HEAVY', kind:'barrel', mount:['M01-B'], tags:['M28'], icon:'barrel', desc:'M28 규격의 중포신. 본탄 피해 +10%, 기본 발사 속도 −10%.', damage:1.1, rate:.9},
    magazine_standard: {name:'20mm 표준 탄창', short:'표준 탄창', code:'MAG-20 / STANDARD', kind:'magazine', mount:['M01-F'], tags:['20mm'], icon:'magazine', desc:'20mm 일반 탄약 전용 급탄부. 분열 탄약은 20mm-S 분열 급탄부가 필요합니다.'},
    magazine_split: {name:'20mm-S 분열 급탄부', short:'분열 급탄부', code:'MAG-S / CASSETTE', kind:'magazine', mount:['M01-F'], tags:['20mm','20mm-S'], icon:'magazine', desc:'분열 카세트를 수용하는 확장 급탄부. 일반 탄약과 분열 탄약을 모두 지원합니다.'},
    ammo_ball: {name:'20mm 일반 탄약', short:'일반 탄약', code:'20MM / BALL', kind:'ammo', mount:['20mm'], tags:['CORE-DATA','CORE-HEAD','CORE-SEEK'], icon:'ammo', desc:'표준 본탄'},
    burst: {name:'BC-3 3점사 캠 제어기', short:'3점사 제어기', code:'BC-3 / FIRE CONTROL', kind:'control', mount:['PIC-R'], tags:[], icon:'control', effect:'burst', desc:'총기 측면에 연결되어 매 공격에 추가 연속 발사를 적용합니다.'},
    multi: {name:'SP 덕빌 확산 소염기', short:'확산 소염기', code:'SP / MULTI-PORT', kind:'muzzle', mount:['M20','M28'], tags:[], icon:'muzzle', effect:'multi', desc:'포구에서 본탄을 부채꼴로 발사합니다. 확산 사격 시 각 발의 피해는 기본 피해의 70%입니다.'},
    split: {name:'FRG 톱날 분열 탄피', short:'분열 탄피', code:'20MM-S / FRAGMENT', kind:'ammo', mount:['20mm-S'], tags:['CORE-DATA','CORE-HEAD','CORE-SEEK','FRAG-DATA','FRAG-HEAD'], icon:'ammo', effect:'split', desc:'명중 시 본탄 피해의 45%인 파편 생성'},
    pierce: {name:'AP 텅스텐 철갑 탄두', short:'철갑 탄두', code:'AP / PENETRATOR', kind:'core', mount:['CORE-DATA','FRAG-DATA'], tags:[], icon:'core', effect:'pierce', desc:'장착한 탄환 계통에 추가 관통을 적용합니다.'},
    bounce: {name:'RC 자성 도탄 탄피', short:'자성 도탄', code:'RC / RICOCHET', kind:'core', mount:['CORE-DATA','FRAG-DATA'], tags:[], icon:'core', effect:'bounce', desc:'명중한 탄환이 가까운 다른 적을 향해 궤도를 바꿉니다.'},
    explosive: {name:'HE 폭발 탄두', short:'폭발 탄두', code:'HE / EXPLOSIVE', kind:'payload', mount:['CORE-HEAD','FRAG-HEAD'], tags:[], icon:'payload', effect:'explosive', desc:'본탄 탄두 또는 파편 탄두 장착점에서 명중 시 범위 폭발을 적용합니다.'},
    cryo: {name:'CR 냉각 탄두', short:'냉각 탄두', code:'CR / CRYOGENIC', kind:'payload', mount:['CORE-HEAD','FRAG-HEAD'], tags:[], icon:'payload', effect:'cryo', desc:'장착한 탄환에 적의 이동 속도를 낮추는 냉각 효과를 적용합니다.'},
    chain: {name:'ARC 전격 코일', short:'전격 코일', code:'ARC / CONDUCTOR', kind:'payload', mount:['CORE-HEAD','FRAG-HEAD'], tags:[], icon:'payload', effect:'chain', desc:'명중 지점에서 주변 적으로 전격을 연결합니다.'},
    range: {name:'AC 가속 장약', short:'가속 장약', code:'AC / ACCELERATOR', kind:'propellant', mount:['20mm'], tags:[], icon:'core', effect:'range', desc:'본탄과 파편의 탄속과 피해가 증가합니다.'}
  };
  Object.assign(PARTS, {
    power:{name:'HV 과부하 리액터 장약',short:'과부하 장약',code:'HV / POWER',kind:'core',mount:['CORE-DATA','FRAG-DATA'],tags:[],icon:'core',effect:'power',desc:'장착한 계통의 탄환 피해를 단계당 20% 높입니다.'},
    rapid:{name:'RF 점증 급탄 제어기',short:'점증 급탄',code:'RF / RAPID FEED',kind:'control',mount:['PIC-R'],tags:[],icon:'control',effect:'rapid',desc:'연속 사격 12회에 걸쳐 발사 속도가 오릅니다. 사격을 쉬면 보너스가 줄어듭니다. 드럼 탄창이나 처치 급탄으로 오래 유지할 수 있습니다.'},
    critical:{name:'CRIT 정밀 코어',short:'정밀 코어',code:'CRIT / PRECISION',kind:'core',mount:['CORE-DATA','FRAG-DATA'],tags:[],icon:'core',effect:'critical',desc:'단계당 15% 확률로 2배 피해를 주는 정밀 탄환을 발사합니다.'},
    knockback:{name:'KB 충격 코어',short:'충격 코어',code:'KB / KNOCKBACK',kind:'core',mount:['CORE-DATA','FRAG-DATA'],tags:[],icon:'core',effect:'knockback',desc:'명중한 적을 단계당 30만큼 밀어냅니다. 보스에게는 25%만 적용됩니다.'},
    proximity:{name:'PF 근접 파편 뇌관',short:'근접 파편',code:'PF / PROXIMITY',kind:'core',mount:['CORE-DATA','FRAG-DATA'],tags:[],icon:'core',effect:'proximity',desc:'적 가까이에서 기폭해 범위 폭발과 함께 사방으로 파편을 사출합니다.'},
    burn:{name:'INC 소이 탄두',short:'소이 탄두',code:'INC / INCENDIARY',kind:'payload',mount:['CORE-HEAD','FRAG-HEAD'],tags:[],icon:'payload',effect:'burn',desc:'명중한 적에게 3초 동안 지속 화상 피해를 줍니다. 재명중 시 지속 시간을 갱신합니다.'},
    frostburst:{name:'FB 서리 파열 탄두',short:'서리 파열',code:'FB / FROSTBURST',kind:'payload',mount:['CORE-HEAD','FRAG-HEAD'],tags:[],icon:'payload',effect:'frostburst',desc:'직격 지점에 냉기가 퍼져 근처 적의 이동 속도를 낮춥니다.'},
    stun:{name:'EMP 감전 탄두',short:'감전 탄두',code:'EMP / STUN',kind:'payload',mount:['CORE-HEAD','FRAG-HEAD'],tags:[],icon:'payload',effect:'stun',desc:'2초 동안 짧은 간격으로 적을 멈춥니다. 강화하면 정지 효과가 늘어납니다.'},
    volley:{name:'V4 일제사격 제어기',short:'일제사격',code:'V4 / SALVO',kind:'control',mount:['PIC-R'],tags:[],icon:'control',effect:'volley',desc:'네 번째 공격마다 단계 수만큼 탄환을 추가 발사합니다. 확산 소염기와 함께 사용할 수 있습니다.'},
    shatter:{name:'SH 쇄빙 탄두',short:'쇄빙 탄두',code:'SH / SHATTER',kind:'payload',mount:['CORE-HEAD','FRAG-HEAD'],tags:[],icon:'payload',effect:'shatter',desc:'냉기에 걸린 적에게 단계당 40%의 추가 직격 피해를 줍니다. 다른 냉기 부품과 조합하세요.'}
  });
  const MAGAZINE_PARTS={
    mag_extension:{name:'MX 연장 박스 탄창',short:'연장 박스',code:'MX / LONG BOX',kind:'magazine',capacityStep:15,reloadStep:.04,desc:'길고 좁은 탄창으로 교체합니다.'},
    mag_casket:{name:'C60 복열 카세트 탄창',short:'복열 카세트',code:'C60 / CASSETTE',kind:'magazine',capacityStep:24,reloadStep:.08,desc:'폭이 넓은 복열 탄창입니다.'},
    mag_drum:{name:'D90 드럼 탄창',short:'드럼 탄창',code:'D90 / DRUM',kind:'magazine',capacityStep:36,reloadStep:.13,desc:'장탄수가 크게 늘어나는 원형 탄창입니다.'},
    mag_speed:{name:'QL 퀵로드 탄창',short:'퀵로드',code:'QL / QUICKLOAD',kind:'magazine',capacityStep:6,reloadStep:-.05,desc:'장탄수가 늘고 재장전 시간이 줄어듭니다.'},
    mag_light:{name:'LM 공용 급탄 탄창',short:'공용 급탄',code:'LM / CREW FEED',kind:'magazine',capacityStep:0,reloadStep:0,feature:'crewFeed',desc:'소총을 장전하면 뒷좌석 사수의 재장전이 빨라집니다.'},
    mag_stub:{name:'SC 단축 탄창',short:'단축 탄창',code:'SC / SHORT CELL',kind:'magazine',capacityStep:-3,reloadStep:-.14,desc:'단계당 최대 탄약 −3발, 재장전 시간 −14%. 자주 재장전하는 빌드에 어울립니다.'},
    mag_surge:{name:'SVL 관통 벨트 탄창',short:'관통 벨트',code:'SVL / BELT BOX',kind:'magazine',capacityStep:20,reloadStep:0,feature:'beltPierce',desc:'계속 연사하면 뒤이어 발사하는 탄환이 적을 추가로 관통합니다.'},
    mag_split:{name:'SPC 파편 카트리지 탄창',short:'파편 탄창',code:'SPC / FRAGMENT',kind:'magazine',capacityStep:10,reloadStep:0,fragmentStep:.18,feature:'magSplit',desc:'주기적으로 사방 파편을 사출하며 분열 파편 피해가 오릅니다.'},
    mag_twin:{name:'TG 병렬 보조 탄창',short:'병렬 탄창',code:'TG / TWIN',kind:'magazine',color:'#9fd4e6',baseTag:'MAG-BOX',capacityStep:6,reloadStep:.07,feature:'twin',desc:'격발마다 보조탄을 한 발 더 쏩니다.'},
    mag_ram:{name:'IR 충격 실린더 탄창',short:'충격 실린더',code:'IR / RAM',kind:'magazine',color:'#e9a873',baseTag:'MAG-HEAVY',capacityStep:4,reloadStep:.06,feature:'ram',desc:'명중 시 적을 밀고 감전시킵니다.'},
    mag_dense:{name:'PD 압축 급탄 탄창',short:'압축 급탄',code:'PD / DENSE',kind:'magazine',color:'#adc9f2',baseTag:'MAG-COMPACT',capacityStep:-2,reloadStep:-.045,feature:'dense',desc:'탄환이 더 많은 적을 관통합니다.'},
    mag_return:{name:'RK 역급탄 탄창',short:'역급탄',code:'RK / RETURN',kind:'magazine',color:'#dbc992',baseTag:'MAG-BOX',capacityStep:2,reloadStep:.02,feature:'return',critStep:.15,demerit:{damage:-.08},desc:'치명타 시 탄약 +1발'},
    mag_phase:{name:'PX 한랭 카세트 탄창',short:'한랭 카세트',code:'PX / PHASE',kind:'magazine',color:'#b3dceb',baseTag:'MAG-HEAVY',capacityStep:10,reloadStep:.04,desc:'탄약 절반 이하일 때 명중 시 주변 냉기'},
    mag_base_pull:{name:'PL 회수고리',short:'회수고리',code:'PL / PULL LOOP',kind:'magazineBase',color:'#efc584',feature:'recovery',mount:['MAG-BOX','MAG-COMPACT'],capacityStep:0,reloadStep:-.10,reloadRule:'empty',desc:'기본 피해 증가 · 빈 탄창 재장전 단축'},
    mag_base_flip:{name:'FV 교대 래치',short:'교대 래치',code:'FV / FLIP LATCH',kind:'magazineBase',color:'#ecc88d',mount:['MAG-BOX','MAG-HEAVY'],capacityStep:0,reloadStep:-.11,reloadRule:'half',desc:'탄약 절반 이상일 때 재장전 단축'},
    mag_base_dash:{name:'MS 다발 사격 밑판',short:'다발 사격 밑판',code:'MS / MULTISHOT',kind:'magazineBase',color:'#91dad8',feature:'multishot',capacityStep:0,reloadStep:0,mount:['MAG-BOX','MAG-COMPACT'],desc:'탄환 추가 발사'},
    mag_base_ram:{name:'BP 충격 완충판',short:'충격 완충판',code:'BP / SHOCK PAD',kind:'magazineBase',color:'#eac389',feature:'pulse',capacityStep:0,reloadStep:.06,mount:['MAG-BOX','MAG-HEAVY'],desc:'빈 탄창 재장전 시 충격파'},
    mag_base_weight:{name:'CW 평형 추 밑판',short:'평형 추',code:'CW / COUNTERWEIGHT',kind:'magazineBase',color:'#b1c7d9',feature:'weight',capacityStep:0,reloadStep:.035,mount:['MAG-BOX','MAG-HEAVY'],desc:'연사 시 탄 퍼짐 감소'},
    mag_base_tracer:{name:'LB 발화 급탄판',short:'발화 급탄판',code:'LB / EMBER BASE',kind:'magazineBase',color:'#f0ad83',feature:'ignition',capacityStep:0,reloadStep:0,mount:['MAG-BOX','MAG-COMPACT','MAG-HEAVY'],desc:'명중 시 화상'},
    trigger_assist:{name:'RA 재장전 보조 트리거',short:'보조 트리거',code:'RA / ASSIST',kind:'trigger',capacityStep:0,reloadStep:-.08,desc:'재장전 단축'},
    trigger_empty:{name:'EB 빈 탄창 연동 트리거',short:'빈 탄창 연동',code:'EB / EMPTY BOLT',kind:'trigger',capacityStep:0,reloadStep:-.16,reloadRule:'empty',desc:'빈 탄창 재장전 단축'},
    trigger_tactical:{name:'TC 택티컬 트리거',short:'택티컬',code:'TC / TACTICAL',kind:'trigger',capacityStep:0,reloadStep:-.12,reloadRule:'partial',desc:'탄약이 남았을 때 재장전 단축'},
    trigger_servo:{name:'SV 서보 트리거',short:'서보 트리거',code:'SV / SERVO',kind:'trigger',capacityStep:-2,reloadStep:-.12,desc:'재장전 단축 · 장탄 감소'},
    trigger_early:{name:'DR 니트로 대시 트리거',short:'대시 재장전',code:'DR / DASH RELOAD',kind:'trigger',capacityStep:0,reloadStep:0,dashReload:true,desc:'대시 시 즉시 재장전'},
    trigger_active:{name:'AR 퀵볼트 급속 트리거',short:'급속 재장전',code:'AR / ACTIVE RELOAD',kind:'trigger',capacityStep:0,reloadStep:0,activeReload:true,demerit:{reload:.12},desc:'재장전 타이밍(R) 적중 시 즉시 장전 · 연사 폭주'}
  };
  const BASE_MOUNTS=['MAG-BOX','MAG-COMPACT','MAG-HEAVY'];
  const BASE_BY_MAGAZINE={mag_casket:'MAG-HEAVY',mag_drum:'MAG-HEAVY',mag_surge:'MAG-HEAVY',mag_light:'MAG-COMPACT',mag_stub:'MAG-COMPACT'};
  for(const [id,part] of Object.entries(MAGAZINE_PARTS)){
    const magazine=part.kind==='magazine';
    PARTS[id]={...part,mount:part.mount||[magazine?'M01-F':'M01-T'],
      tags:magazine?['20mm','20mm-S',part.baseTag||BASE_BY_MAGAZINE[id]||'MAG-BOX']:[],
      icon:part.kind,effect:id};
  }
  for(const id of ['magazine_standard','magazine_split'])PARTS[id].tags.push('MAG-BOX');
  const magazineEffect={
    twin:rank=>.25+.05*rank,
    ramPush:rank=>12+8*rank,
    ramShock:rank=>.15+.05*rank,
    dense:rank=>1+Math.floor((rank-1)/2),
    ignition:rank=>.20+.08*rank,
    recovery:rank=>.12*rank
  };
  const magazineInterval=()=>0;
  const dashReloadMultiplier=rank=>[4,3.6,2.5,1.5,1,.72][Math.max(1,Math.min(5,rank))]??1;
  function activeReloadStats(rank){
    const level=Math.max(1,Math.min(5,rank));
    return {window:.24+.045*(level-1),rate:.15+.06*(level-1),duration:2+.55*(level-1),cooldown:0};
  }
  const STAT_LABELS={
    '장탄수':'장탄','집탄 회복':'탄 퍼짐 회복','집탄':'탄 퍼짐 회복',
    '탄 퍼짐 누적':'연사 시 탄 퍼짐','연사 중 탄 퍼짐 누적':'연사 시 탄 퍼짐','발열 퍼짐':'연사 시 탄 퍼짐',
    '발사각 오차':'유탄 퍼짐','유탄 발사각 오차':'유탄 퍼짐','연사':'연사'
  };
  const number=value=>String(Math.round(Number(value)||0)||0);
  const percent=value=>number(value*100)+'%';
  const EXTRA_PROJECTILE_DAMAGE=.55;
  const projectileText=count=>`탄환 +${count}발 (피해 ${percent(EXTRA_PROJECTILE_DAMAGE)})`;
  function demeritText(d){
    if(!d)return '';
    const map={damage:'피해',rate:'연사',velocity:'탄속',spread:'탄 퍼짐',reload:'재장전',clip:'장탄'};
    const list=Object.entries(d).filter(([,v])=>v).map(([k,v])=>k==='clip'?`장탄 ${signed(v,'발')}`:`${map[k]||k} ${signed(v*100,'%')}`);
    return list.length?'▼ '+list.join(' · '):'';
  }
  function bulletWidth(bonus,rank){
    return bonus>0?Math.max(bonus*rank*1.65,.85+1.15*(rank-1)):0;
  }
  const signed=(change,unit)=>`${change>0?'+':'−'}${number(Math.abs(change))}${unit}`;
  function statText(label,change){
    if(!change)return '';
    return `${STAT_LABELS[label]||label} ${signed(change*100,label.includes('확률')?'%p':'%')}`;
  }
  function magazinePartDetail(id,rank=1){
    const p=MAGAZINE_PARTS[id];if(!p)return '';rank=Math.max(1,Math.min(5,rank));
    if(p.dashReload){
      const scale=dashReloadMultiplier(rank);
      return `대시 시 즉시 장전 · 대시 쿨 ×${number(scale)}`;
    }
    if(p.activeReload){
      const timing=activeReloadStats(rank);
      return `재장전 타이밍(R) 적중 시 즉시 장전 · ${number(timing.duration)}초간 연사 +${percent(timing.rate)} · ${demeritText(p.demerit)}`;
    }
    const condition={empty:'빈 탄창',partial:'탄약 남김',half:'탄약 절반 이상'}[p.reloadRule];
    const handling=[
      p.capacityStep?`장탄 ${signed(p.capacityStep*rank,'발')}`:'',
      statText(condition?condition+' 재장전':'재장전',p.reloadStep*rank),
      statText('치확',p.critStep*rank)
    ];
    const behavior={
      twin:`보조탄 +1발 (${percent(magazineEffect.twin(rank))})`,
      ram:`밀치기 ${magazineEffect.ramPush(rank)} · ${globalThis.IronStatus?.describe('shock',magazineEffect.ramShock(rank))??'감전'}`,
      dense:`관통 +${magazineEffect.dense(rank)}`,
      return:`치명타 시 탄약 +1발`,
      multishot:projectileText(rank),
      pulse:`빈 탄창 재장전 시 감전 폭발 (반경 ${55+15*rank})`,
      weight:statText('연사 시 탄 퍼짐',-.15*rank),
      ignition:`화상 3초(${percent(magazineEffect.ignition(rank))})`,
      recovery:statText('피해',magazineEffect.recovery(rank)),
      crewFeed:`재장전 시 승무원 재장전 −${percent(.28+.14*rank)}`,
      beltPierce:`연사 ${Math.max(4,14-2*rank)}발째부터 관통 +${1+Math.floor(rank/2)}`,
      magSplit:`${Math.max(2,5-rank)}발마다 사방 파편 ${2+rank}발 (40%) · ${statText('파편 피해',.18*rank)}`
    }[p.feature];
    const effect=behavior||(p.fragmentStep?statText('파편 피해',p.fragmentStep*rank):'');
    return [effect,...handling,demeritText(p.demerit)].filter(Boolean).join(' · ');
  }
  // Four cartridge components. Stock pieces can be replaced once by a level-up reward.
  const RETIRED_ELEMENTAL_DUPLICATES=new Set([
    'frostburst','stun','shatter','mag_phase','mag_base_tracer',
    'barrel_vented','barrel_fluted','barrel_lumen','scope_ember','scope_frost','scope_arc',
    'barrel_railbore','muzzle_backdraft','warhead_ember','casing_hoarfrost','propellant_relay','primer_escape','grenadeFuse_trip','scope_halo'
  ]);
  const AMMO_SLOTS=['ammoHead','ammoCase','ammoPowder','ammoPrimer'];
  const AMMO_PARTS={
    ammo_ball:{name:'FMJ 표준 탄두',short:'표준 탄두',code:'20MM / HEAD',kind:'warhead',mount:['20mm'],tags:[],icon:'payload',desc:'기본 금속 탄두. 레벨업에서 특수 탄두를 고르면 이번 작전 동안 고정됩니다.'},
    case_standard:{name:'표준 탄피',short:'표준 탄피',code:'20MM / CASE',kind:'casing',mount:['20mm'],tags:[],icon:'ammo',desc:'탄두와 장약을 수용하는 기본 탄피. 특수 탄피는 분열 또는 도탄 효과를 제공합니다.'},
    powder_standard:{name:'표준 장약',short:'표준 장약',code:'20MM / PROPELLANT',kind:'propellant',mount:['20mm'],tags:[],icon:'core',desc:'기본 추진 장약. 강화 장약은 탄속이나 피해, 충격을 높입니다.'},
    primer_standard:{name:'표준 뇌관',short:'표준 뇌관',code:'20MM / PRIMER',kind:'primer',mount:['20mm'],tags:[],icon:'core',desc:'기본 점화 부품. 스마트 뇌관의 전격·근접 감지는 SF 게임 효과입니다.'}
  };
  Object.assign(PARTS,AMMO_PARTS);
  const componentGroups={warhead:['pierce','explosive','cryo','critical','burn','frostburst','stun','shatter'],casing:['split','bounce'],propellant:['range','power','knockback'],primer:['chain','proximity']};
  for(const [kind,ids] of Object.entries(componentGroups))for(const id of ids)Object.assign(PARTS[id],{kind,mount:[id==='split'?'20mm-S':'20mm'],tags:[],icon:kind==='warhead'?'payload':kind==='casing'?'ammo':'core'});
  const descriptions={
    split:['FRG 분열 탄피','분열 탄피','명중하면 파편이 각각 무작위 방향으로 날아갑니다. 파편은 탄두·장약·뇌관의 효과를 함께 사용합니다.'],
    bounce:['RC 도탄 탄피','도탄 탄피','탄환이 명중 후 가까운 다른 적으로 궤도를 바꿉니다. 본탄과 파편에 적용됩니다.'],
    pierce:['AP 관통 탄두','관통 탄두','본탄과 파편에 추가 관통을 적용합니다.'],
    critical:['CRIT 정밀 탄두','정밀 탄두','단계당 15% 확률로 2배 피해를 주는 탄두입니다.'],
    power:['HV 공명 장약','공명 장약','같은 적에게 2초 안에 세 번 직격하면 세 번째 명중에서 공명 충격파가 퍼집니다. 분열 파편도 직격 횟수에 포함됩니다.'],
    range:['AC 가속 장약','가속 장약','본탄과 파편의 탄속과 피해가 증가합니다.'],
    knockback:['KB 충격 장약','충격 장약','명중한 적을 단계당 30만큼 밀어냅니다. 보스에게는 25%만 적용됩니다.'],
    chain:['ARC 전격 뇌관','전격 뇌관','본탄과 파편이 명중하면 주변 적에게 전격이 연결되어 감전을 일으킵니다.'],
    proximity:['PF 근접 파편 뇌관','근접 파편 뇌관','적 가까이에서 반응해 폭발과 동시에 사방으로 파편을 사출합니다.']
  };
  for(const [id,[name,short,desc]] of Object.entries(descriptions))Object.assign(PARTS[id],{name,short,desc});
  for(const id of ['explosive','cryo'])PARTS[id].desc=PARTS[id].desc.replace('본탄 탄두 또는 파편 탄두 장착점에서','탄두 장착점에서 본탄과 파편에').replace('장착한 탄환에','본탄과 파편에');
  PARTS.magazine_standard.desc='표준 20mm 급탄부. 특수 분열 탄피는 20mm-S 분열 급탄부가 필요합니다.';
  PARTS.magazine_split.name='M-01 기본 탄창';
  PARTS.magazine_split.short='기본 탄창';
  PARTS.magazine_split.desc='기본 30발 탄창. 레벨업에서 새 탄창을 고르면 이 탄창을 교체합니다. 20mm와 20mm-S 탄피를 모두 지원합니다.';
  const SLOTS = {
    barrel:{name:'포신',code:'01',parent:null,kinds:['barrel'],tags:['M01-B'],depth:0,branch:'main'},
    muzzle:{name:'포구 부착물',code:'02',parent:'barrel',kinds:['muzzle'],depth:1,branch:'main'},
    control:{name:'사격 제어',code:'04',parent:null,kinds:['control'],tags:['PIC-R'],depth:0,branch:'main'},
    magazine:{name:'탄창',code:'05',parent:null,kinds:['magazine'],tags:['M01-F'],depth:0,branch:'weapon'},
    magazineBase:{name:'탄창 하부',code:'06',parent:'magazine',kinds:['magazineBase'],tags:BASE_MOUNTS,depth:1,branch:'weapon'},
    trigger:{name:'트리거',code:'07',parent:null,kinds:['trigger'],tags:['M01-T'],depth:0,branch:'weapon'},
    ammoHead:{name:'탄두',code:'08',parent:'magazine',kinds:['warhead'],tags:['20mm'],depth:1,branch:'main'},
    ammoCase:{name:'탄피',code:'09',parent:'magazine',kinds:['casing'],tags:['20mm','20mm-S'],depth:1,branch:'main'},
    ammoPowder:{name:'장약(화약)',code:'10',parent:'magazine',kinds:['propellant'],tags:['20mm'],depth:1,branch:'main'},
    ammoPrimer:{name:'뇌관',code:'11',parent:'magazine',kinds:['primer'],tags:['20mm'],depth:1,branch:'main'}
  };
  SLOTS.controlForward={name:'전방 측면 레일',code:'12',parent:null,kinds:['control'],tags:['PIC-R'],depth:0,branch:'main'};
  SLOTS.chassisDash={name:'차체 돌진기',code:'30',parent:null,kinds:['chassisDash'],tags:['CHASSIS-DASH'],depth:0,branch:'chassis'};
  SLOTS.chassisSub={name:'돌진기 보조 모듈',code:'31',parent:'chassisDash',kinds:['chassisSub'],tags:['DASH-SUB'],depth:1,branch:'chassis'};
  const DEFAULTS={barrel:'barrel_service',magazine:'magazine_split',ammoHead:'ammo_ball',ammoCase:'case_standard',ammoPowder:'powder_standard',ammoPrimer:'primer_standard'};
  const maxRank=id=>PARTS[id]?.maxRank??5;
  const rankLabel=(id,rank)=>maxRank(id)===1?'Lv.1 고정':`Lv.${rank} / ${maxRank(id)}`;
  const layoutFor=weapon=>weapon==='pistol'&&globalThis.IronPistol?IronPistol.slots:weapon==='shotgun'&&globalThis.IronShotgun?IronShotgun.slots:weapon==='chainsaw'&&globalThis.IronChainsaw?IronChainsaw.slots:SLOTS;
  function supports(weapon,id){
    const part=PARTS[id];
    if(!part)return false;
    if(part.kind==='chassisDash'||part.kind==='chassisSub')return true;
    if(weapon==='pistol')return part.weapon==='pistol'||!!globalThis.IronPistol?.shared.includes(id);
    if(weapon==='shotgun')return globalThis.IronShotgun?IronShotgun.supportsPart(id):part.weapon!=='pistol'&&part.weapon!=='chainsaw';
    if(weapon==='chainsaw')return globalThis.IronChainsaw?IronChainsaw.supportsPart(id):part.weapon==='chainsaw';
    return part.weapon!=='pistol'&&part.weapon!=='shotgun'&&part.weapon!=='chainsaw';
  }
  class Armory {
    constructor(inventory,unlocks=[],weapon='rifle',exclusions=[],blockedSlots=[]) {
      this.weapon=weapon==='pistol'&&globalThis.IronPistol?'pistol':weapon==='shotgun'&&globalThis.IronShotgun?'shotgun':weapon==='chainsaw'&&globalThis.IronChainsaw?'chainsaw':'rifle';
      this.blockedSlots=new Set(blockedSlots||[]);
      const rawLayout=layoutFor(this.weapon);
      this.layout=Object.fromEntries(Object.entries(rawLayout).filter(([id])=>!this.blockedSlots.has(id)));
      this.defaults=this.weapon==='pistol'?IronPistol.defaults:this.weapon==='shotgun'?IronShotgun.defaults:this.weapon==='chainsaw'?IronChainsaw.defaults:DEFAULTS;
      this.exclusions=new Set(globalThis.IronSynergy?.exclusions(exclusions,this.weapon)||[]);
      this.inventory=inventory;this.unlocks=new Set(unlocks);this.ranks={};
      this.slots=Object.fromEntries(Object.keys(this.layout).map(id=>[id,this.defaults[id]||null]));
      this.reconcile();
    }
    owned(id) {const p=PARTS[id];return !!p&&(!p.effect||!!this.inventory[p.effect]);}
    level(id,slot=null) {
      if(!PARTS[id]?.effect)return 1;
      const location=slot||this.location(id);
      const mountedRank=location&&this.slots[location]===id?this.ranks[location]:null;
      return Math.min(maxRank(id),mountedRank??this.inventory[id]??0);
    }
    locations(id) {return Object.keys(this.layout).filter(s=>this.slots[s]===id);}
    location(id) {return this.locations(id)[0]||null;}
    baselineAmmo(slot) {return (AMMO_SLOTS.includes(slot)||slot==='barrel'||slot==='magazine')&&this.slots[slot]===this.defaults[slot];}
    availableTags(slot) {
      const s=this.layout[slot];if(!s)return [];
      if(!s.parent)return s.tags;
      const parent=this.slots[s.parent];if(!parent||!this.active(s.parent))return [];
      return PARTS[parent].tags.filter(t=>!s.tags||s.tags.includes(t));
    }
    active(slot) {
      const id=this.slots[slot],s=this.layout[slot],p=PARTS[id];
      return !!s&&!!p&&supports(this.weapon,id)&&this.owned(id)&&s.kinds.includes(p.kind)&&this.availableTags(slot).some(t=>p.mount.includes(t));
    }
    slotReason(slot) {
      const s=this.layout[slot];if(!s)return '존재하지 않는 장착점입니다.';
      if(s.parent==='underbarrel'&&!this.slots.underbarrel)return '하부 유탄발사기를 먼저 장착하세요.';
      if(s.parent&&!this.slots[s.parent])return `${this.layout[s.parent].name}을 먼저 장착하세요.`;
      if(s.parent==='underbarrel'&&PARTS[this.slots.underbarrel]?.kind==='grip')return '보조 손잡이가 하부 레일을 사용 중입니다. 유탄발사기 전용 장착점입니다.';
      if(!this.availableTags(slot).length)return '상위 부품이 제공하지 않는 장착 규격입니다.';
      return '';
    }
    compatibility(slot,id,{requireOwned=true,replace=false}={}) {
      const s=this.layout[slot],p=PARTS[id];
      if(!s||!p)return {ok:false,reason:'존재하지 않는 부품 또는 장착점입니다.'};
      if(!supports(this.weapon,id))return {ok:false,reason:p.weapon==='pistol'?'권총 전용 부품입니다.':p.weapon==='shotgun'?'샷건 전용 부품입니다.':p.weapon==='chainsaw'?'전기톱 전용 부품입니다.':'소총 전용 부품입니다.'};
      if(!s.kinds.includes(p.kind))return {ok:false,reason:`${s.name}에 장착할 수 없는 부품 종류입니다.`};
      if(this.slots[slot]&&this.slots[slot]!==id&&!replace&&!this.baselineAmmo(slot))return {ok:false,reason:`${this.layout[slot].name}에 이미 다른 부품이 장착되어 있습니다.`};
      if(this.slots[slot]&&this.slots[slot]!==id){
        const blocked=Object.entries(this.layout).find(([child,layout])=>layout.parent===slot&&this.active(child)&&
          !p.tags.some(tag=>(!layout.tags||layout.tags.includes(tag))&&PARTS[this.slots[child]].mount.includes(tag)));
        if(blocked)return {ok:false,reason:`현재 장착된 ${PARTS[this.slots[blocked[0]]].name}과 호환되지 않습니다.`};
      }
      if(requireOwned&&!this.owned(id))return {ok:false,reason:'미획득 · 레벨업으로 회수하세요.'};
      const reason=this.slotReason(slot);if(reason)return {ok:false,reason};
      if(!this.availableTags(slot).some(t=>p.mount.includes(t)))return {ok:false,reason:slot==='ammoCase'&&id==='split'?'20mm-S 분열 급탄부가 필요합니다.':`규격 불일치 · 필요 ${p.mount.join(' / ')}`};
      return {ok:true,reason:'장착 가능'};
    }
    _invalidateCache() {
      this.synergyCache=null;
      this._modCache=null;
      this._dashCache=null;
      this._demeritCache=null;
      this._settingsCache=null;
      this._readyCache=null;
    }
    reconcile() {
      this._invalidateCache();
      const returned=[];
      for(const slot of Object.keys(this.layout))if(this.slots[slot]&&!this.active(slot)){returned.push(this.slots[slot]);this.slots[slot]=null;delete this.ranks[slot];}
      return returned;
    }
    equip(slot,id,{rank=null}={}) {
      const c=this.compatibility(slot,id);if(!c.ok)return {...c,returned:[]};
      const alreadyEquipped=this.slots[slot]===id;
      this.slots[slot]=id;
      if(!alreadyEquipped){
        this.ranks[slot]=Math.max(1,Math.min(maxRank(id),rank??this.inventory[id]??1));
        this._invalidateCache();
      }
      return {ok:true,returned:[],movedFrom:null,alreadyEquipped};
    }
    remove() {return [];}
    fitSlots(id,options={}) {return Object.keys(this.layout).filter(s=>this.compatibility(s,id,options).ok);}
    preferredSlots() {return Object.keys(this.layout);}
    canOffer(id) {
      const part=PARTS[id];
      // Deduplicated elemental pool: keep 1 crisp attachment per elemental effect (burn, residue, cryo, chain)!
      if(RETIRED_ELEMENTAL_DUPLICATES.has(id))return false;
      return supports(this.weapon,id)&&!!part.effect&&
        (!(part.quest||globalThis.IronMerchant?.has(id))||this.unlocks.has(id))&&
        !part.synergies?.some(tag=>this.exclusions.has(tag));
    }
    rewardOptions(id) {
      if(!this.canOffer(id))return [];
      return Object.keys(this.layout).flatMap(slot=>{
        if(!this.compatibility(slot,id,{requireOwned:false}).ok)return [];
        const fitted=this.slots[slot]===id;
        if(fitted&&(!this.active(slot)||this.level(id,slot)>=maxRank(id)))return [];
        return [{kind:fitted?'equipped':'auto',slot,text:`${fitted?'강화':'새로 장착'} · ${this.layout[slot].name}`}];
      });
    }
    rewardPlacement(id,slot=null) {
      const options=this.rewardOptions(id);
      return slot?options.find(p=>p.slot===slot)||null:options.find(p=>p.kind==='equipped')||options[0]||null;
    }
    rewardCandidates(ids=Object.keys(PARTS)) {return ids.filter(id=>this.rewardOptions(id).length);}
    rewardEntries(ids=Object.keys(PARTS)) {return ids.flatMap(id=>this.rewardOptions(id).map(p=>({id,slot:p.slot})));}
    grant(id,slot=null) {
      const placement=this.rewardPlacement(id,slot);
      if(!placement)return {ok:false,reason:'현재 총기에 장착하거나 강화할 수 없는 부품입니다.'};
      const previous=this.inventory[id]||0,rank=placement.kind==='equipped'?this.level(id,placement.slot)+1:1;
      this.inventory[id]=previous+1;
      if(placement.kind==='auto'){
        const result=this.equip(placement.slot,id,{rank});
        if(!result.ok){if(previous)this.inventory[id]=previous;else delete this.inventory[id];return result;}
      }else{this.ranks[placement.slot]=rank;this._invalidateCache();}
      return {ok:true,rank,...placement};
    }
    exchangeOptions(slot) {
      const from=this.slots[slot],fitted=PARTS[from];
      if(!fitted?.effect||!this.active(slot))return [];
      const children=Object.values(this.layout).filter(child=>child.parent===slot);
      const opensMount=part=>children.some(child=>part.tags.some(tag=>!child.tags||child.tags.includes(tag)));
      if(opensMount(fitted))return [];
      const rank=this.level(from,slot);
      const alternatives=Object.entries(PARTS).filter(([id,part])=>
        id!==from&&part.rarity===fitted.rarity&&part.kind===fitted.kind&&maxRank(id)>=rank&&
        this.canOffer(id)&&!opensMount(part)&&this.compatibility(slot,id,{requireOwned:false,replace:true}).ok
      );
      return alternatives.length>=2?alternatives.map(([id])=>({id,slot,from,rank})):[];
    }
    exchange(slot,from,id) {
      const choice=this.exchangeOptions(slot).find(candidate=>candidate.from===from&&candidate.id===id);
      if(!choice)return {ok:false,reason:'현재 이 부품을 교체할 수 없습니다.'};
      const {rank}=choice;
      this.inventory[id]=(this.inventory[id]||0)+rank;
      this.inventory[from]-=rank;
      if(this.inventory[from]<=0)delete this.inventory[from];
      this.slots[slot]=id;
      this.ranks[slot]=rank;
      this._invalidateCache();
      return {ok:true,rank,slot};
    }
    placement(id,slot=null) {return this.rewardPlacement(id,slot)||{kind:'blocked',slot:null,text:'현재 장착하거나 강화할 수 있는 위치가 없습니다.'};}
    autoEquip(id) {
      for(const slot of this.preferredSlots(id))if((!this.slots[slot]||this.baselineAmmo(slot))&&this.compatibility(slot,id).ok){this.equip(slot,id);return slot;}
    }
    settings(branch) {
      if(this._settingsCache&&Object.hasOwn(this._settingsCache,branch))return this._settingsCache[branch];
      const out={};
      for(const [slot,s] of Object.entries(this.layout)){
        const id=this.slots[slot],p=PARTS[id],include=branch==='child'?AMMO_SLOTS.includes(slot)&&!['split','timerSplit'].includes(id):s.branch===branch;
        if(include&&p?.effect&&this.active(slot))out[p.effect]=(out[p.effect]||0)+this.level(id,slot);
      }
      (this._settingsCache??={})[branch]=out;
      return out;
    }
    slotProgress() {
      const installed=Object.values(this.slots).filter(id=>PARTS[id]?.effect).length;
      const max=Object.keys(this.layout).length;
      return {installed,max};
    }
    ready() {return this._readyCache??=(this.weapon==='chainsaw'?['barrel','magazine']:['barrel','magazine',...AMMO_SLOTS]).every(s=>this.active(s));}
    dashStats() {return this._dashCache??=(globalThis.IronChainsaw?IronChainsaw.dashStats(this):{invul:false,invulExtra:0,durationBonus:0,cooldownMult:1,ramDamageMult:1,hitHeal:0,killHeal:0,postLeech:0,endShield:0,endNovaRadius:0,endNovaDmg:0,overShield:false});}
    synergies() {return this.synergyCache??=(globalThis.IronSynergy?.evaluate(this)||{counts:{},bonuses:{}});}
    demerits() {
      if(this._demeritCache)return this._demeritCache;
      const out={damage:0,rate:0,velocity:0,spread:0,reload:0,clip:0};
      for(const [slot,id] of Object.entries(this.slots)){
        const d=PARTS[id]?.demerit;
        if(!d||!this.active(slot))continue;
        for(const [k,v] of Object.entries(d))out[k]=(out[k]||0)+v;
      }
      return this._demeritCache=out;
    }
    magazineStats(ammo=0,baseCapacity,baseReload,capacityBonus=0){
      if(this.weapon==='chainsaw')return {capacity:0,reloadDuration:0};
      const profile=globalThis.IronFirearm?.profile(this.weapon);
      baseCapacity??=profile?.capacity??30;baseReload??=profile?.reload??1.8;
      const mounted=['magazine','magazineBase','trigger'].filter(s=>this.active(s)).map(s=>({part:PARTS[this.slots[s]],rank:this.level(this.slots[s],s)}));
      const f=globalThis.IronVariants?.stats(this)||{};
      const dm=this.demerits();
      const combos=this.synergies().bonuses;
      const modifiedCapacity=baseCapacity*(1+(combos.clip||0))+(f.clip||0)+(dm.clip||0)+mounted.reduce((n,{part,rank})=>n+(part.capacityStep||0)*rank,0);
      const capacity=this.weapon==='shotgun'?1:Math.max(6,Math.round(modifiedCapacity)+capacityBonus),remaining=Math.max(0,Math.min(capacity,ammo));
      let factor=globalThis.IronSynthesis?IronSynthesis.stockStats(this).reload:1;
      for(const {part,rank} of mounted){const rule=part.reloadRule,applies=!rule||rule==='empty'&&remaining===0||rule==='partial'&&remaining>0&&remaining<capacity||rule==='half'&&remaining>=capacity/2&&remaining<capacity;if(applies)factor*=Math.max(.25,1+(part.reloadStep||0)*rank);}
      if(this.weapon==='shotgun'){
        const rateMult=Math.max(1,this.modifiers().rate||1);
        return {capacity:1,reloadDuration:Math.max(.24,baseReload/(1+(rateMult-1)*.60))};
      }
      return {capacity,reloadDuration:Math.max(.42,baseReload*factor*Math.max(.35,1+(f.reload||0)+(dm.reload||0))*(1-(combos.reload||0)))};
    }
    preview(slot,id,rank=1){
      const level=Math.max(1,Math.min(maxRank(id),rank));
      const model=new Armory({...this.inventory,[id]:level},this.unlocks,this.weapon,[...this.exclusions]);
      model.slots={...this.slots,[slot]:id};
      model.ranks={...this.ranks,[slot]:level};
      model.reconcile();
      return model;
    }
    previewMagazine(slot,id,rank=1,ammo=0){return this.preview(slot,id,rank).magazineStats(ammo);}
    modifiers() {
      if(this._modCache)return this._modCache;
      const base=globalThis.IronCombat?IronCombat.barrelStats(this):{damage:1,rate:1,velocity:1,spread:1,recovery:1,crit:0};
      const scope=globalThis.IronCombat?.scopeStats(this);
      const stock=globalThis.IronSynthesis?IronSynthesis.stockStats(this):{spread:1,heat:1,recovery:1,crit:0};
      const f=globalThis.IronVariants?.stats(this)||{};
      const magazine=this.active('magazine')?PARTS[this.slots.magazine]:null;
      const magazineCrit=(magazine?.critStep||0)*this.level(this.slots.magazine,'magazine');
      const grip=globalThis.IronForegrips?.active(this);
      const extraRounds=this.slots.magazineBase==='mag_base_dash'&&this.active('magazineBase')?this.level('mag_base_dash','magazineBase'):0;
      const weight=this.slots.magazineBase==='mag_base_weight'&&this.active('magazineBase')?this.level('mag_base_weight','magazineBase'):0;
      const loop=this.slots.magazineBase==='mag_base_pull'&&this.active('magazineBase')?magazineEffect.recovery(this.level('mag_base_pull','magazineBase')):0;
      const propellant=this.slots.ammoPowder==='range'&&this.active('ammoPowder')?this.level('range','ammoPowder'):0;
      const combos=this.synergies().bonuses,dm=this.demerits();
      return this._modCache={...base,damage:base.damage*Math.max(.38,1+(f.damage||0)+(dm.damage||0)+.24*propellant+loop)*(1+(combos.damage||0)),rate:base.rate*Math.max(.42,1+(f.rate||0)+(dm.rate||0))*(1+(combos.rate||0)),
        velocity:base.velocity*(scope?.velocity||1)*Math.max(.45,1+(f.velocity||0)+(dm.velocity||0))*(1+(combos.velocity||0)),
        spread:base.spread*stock.spread*Math.max(.45,1+(f.spread||0)+(dm.spread||0))*(1-(combos.spread||0)),
        recovery:base.recovery*stock.recovery*(1+(f.recovery||0)),crit:base.crit+stock.crit+magazineCrit+(f.crit||0)+(combos.crit||0),
        projectiles:extraRounds+(f.projectiles||0)+(combos.projectiles||0),
        range:Math.max(.45,1+(f.range||0)+(combos.range||0)+(combos.cleaveRange||0)),
        fan:Math.max(.45,1+(f.fan||0)+(combos.fan||0)+(combos.cleaveArc||0)),
        width:1+(base.width||0)+(grip?.bulletWidth||0)+(f.width||0)+(combos.width||0)+(scope?.width||0)+(stock.width||0),
        heat:stock.heat*Math.max(.25,1-.12*weight)*Math.max(.35,1+(f.heat||0))*(1-(combos.heat||0))};
    }
  }
  globalThis.IronArmory={PARTS,SLOTS,Armory,layoutFor,supports,AMMO_SLOTS,DEFAULTS,MAGAZINE_PARTS,maxRank,rankLabel,statText,number,percent,bulletWidth,signed,demeritText,magazinePartDetail,magazineEffect,magazineInterval,dashReloadMultiplier,activeReloadStats,EXTRA_PROJECTILE_DAMAGE,projectileText};
})();
