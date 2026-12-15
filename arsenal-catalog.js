/* Curated high-impact rifle blueprints: compressed from 249 diluted variants to 62 build-defining parts. */
(() => {
  'use strict';
  const families={
    barrel:[
      ['howitzer','곡사 대구경 포신','elite/force',.24,'width',.95,'rare'],
      ['railbore','전자기 레일 포신','cycle/arc',.55,'velocity',.12,'epic'],
      ['triage','미라의 의무대 포신','kill/crew',.55,'reload',-.08,'rare']
    ],
    muzzle:[
      ['megaphone','확성 폭압 소염기','near/nova',.52,'width',.90,'rare'],
      ['splitfan','부채꼴 산개 소염기','critical/fan',.46,'epic'],
      ['cone','깃살 소염기','full/splinters',.30,'rare'],
      ['backdraft','레온의 역화 소염기','repeat/burn',.48,'width',.65,'epic']
    ],
    control:[
      ['overclock','임계 과충전 제어기','crit',.18,'rate',.07,'rare'],
      ['singularity','중력 집속 제어기','cycle/vortex',.58,'epic'],
      ['parallax','시차 연산기','far/splinters',.46,'legendary']
    ],
    magazine:[
      ['colossus','거포 탄띠 탄창','width',.95,'clip',12,'rare'],
      ['stovepipe','잔광 급탄 탄창','last/nova',.68,'legendary'],
      ['convoy','루카의 순환 탄창','emptyReload/crew',.78,'rare']
    ],
    magazineBase:[
      ['ricochet','반동 산탄 밑판','reloadShot/fan',.46,'rare'],
      ['gatecrash','쇄도 탄창 밑판','last/splinters',.68,'legendary'],
      ['spur','로언의 박동 받침','reloadShot/push',28,'epic']
    ],
    trigger:[
      ['hairpin','초치명 헤어 트리거','crit',.19,'rate',.07,'rare'],
      ['tide','조수 트리거','repeat/arc',.52,'legendary'],
      ['watch','재민의 교대 트리거','emptyReload/splinters',.40,'epic']
    ],
    warhead:[
      ['planetoid','유성핵 대구경 탄두','kill/meteor',.95,'width',1.15,'epic'],
      ['blackhole','특이점 흡인 탄두','crowd/vortex',.65,'epic'],
      ['ember','모건의 불씨 탄두','near/spreadFire',.44,'width',.65,'epic']
    ],
    casing:[
      ['starburst','성운 파열 탄피','critical/meteor',.90,'epic'],
      ['lattice','격자 분열 탄피','cycle/splinters',.70,'legendary'],
      ['hoarfrost','소라의 서리꽃 탄피','cycle/spreadIce',.62,'reload',-.08,'epic']
    ],
    propellant:[
      ['titan','타이탄 압축 장약','width',1.05,'velocity',.18,'rare'],
      ['flashover','연쇄 개화 장약','crowd/spreadFire',.50,'legendary'],
      ['relay','케인의 중계 장약','repeat/spreadShock',.52,'velocity',.14,'epic']
    ],
    primer:[
      ['supernova','초신성 뇌관','kill/meteor',.92,'epic'],
      ['whiteout','백야 신호 뇌관','far/spreadShock',.54,'legendary'],
      ['escape','나리의 탈출 뇌관','crowd/arc',.45,'epic']
    ],
    stock:[
      ['juggernaut','저거너트 거포 개머리판','still/widthShot',1.15,'damage',.10,'rare'],
      ['kite','분기 사격 개머리판','projectiles',1,'epic'],
      ['threshold','세나의 문턱 개머리판','near/vortex',.62,'width',.70,'epic']
    ],
    grip:[
      ['gravity','중력 앵커 손잡이','near/vortex',.60,'epic'],
      ['overwatch','린의 엄호 손잡이','critical/crew',.72,'crit',.15,'epic']
    ],
    launcher:[
      ['daybreak','여명 유탄발사기','crowd/arc',.46,'legendary']
    ],
    grenadeAmmo:[
      ['orbital','궤도 유도 유탄','direct/meteor',.90,'radius',.14,'epic'],
      ['snowstorm','눈보라 유탄','crowd/spreadIce',.56,'legendary'],
      ['signal','아이리스의 신호 유탄','direct/meteor',.85,'radius',.14,'epic']
    ],
    grenadeBarrel:[
      ['fall','낙뢰 하부 총열','direct/spreadShock',.50,'legendary']
    ],
    grenadeSight:[
      ['bluezone','청색 지대 유탄 조준기','rim/spreadIce',.60,'epic'],
      ['beacon','유리의 비콘 조준기','direct/meteor',.95,'radius',.12,'epic']
    ],
    grenadeChamber:[
      ['overtone','배음 약실','crowd/echoBlast',.48,'legendary'],
      ['gantry','단테의 유도등 약실','direct/meteor',.92,'gdmg',.14,'epic']
    ],
    grenadeCollar:[
      ['tidal','밀물 총구 링','crowd/pull',60,'legendary'],
      ['bastion','보리스의 방책 링','crowd/vortex',.68,'radius',.14,'epic']
    ],
    grenadeLiner:[
      ['blackice','살얼음 탄두 코팅','rim/echoBlast',.48,'legendary']
    ],
    scopeLens:[
      ['deadeye','데드아이 과치명 렌즈','crit',.22,'damage',.08,'rare'],
      ['wings','쌍익 보조 렌즈','projectiles',1,'crit',.15,'epic'],
      ['supernova','초신성 보조 렌즈','critical/nova',.58,'legendary'],
      ['horizon','오토의 지평선 렌즈','far/echo',.48,'epic']
    ],
    stockPad:[
      ['moonwalk','분기 견착 패드','projectiles',1,'epic'],
      ['shotput','포환 견착 패드','emptyReload/pierce',2,'legendary'],
      ['bulkhead','유나의 방벽 패드','near/nova',.58,'width',.70,'epic']
    ],
    triggerContact:[
      ['vortex','공진 소용돌이 접점','critical/pull',42,'legendary'],
      ['lockstep','정렬 접점','repeat/pierceHit',1,'epic']
    ],
    baseLatch:[
      ['breakout','결속 해제 래치','emptyReload/echo',.58,'legendary'],
      ['hopper','도약 보조 래치','critical/refill',1,'rare']
    ],
    grenadeFuse:[
      ['maelstrom','소용돌이 유탄 신관','crowd/echoBlast',.46,'legendary'],
      ['trip','미나의 경보기 신관','direct/spreadShock',.52,'radius',.14,'rare']
    ]
  };
  const optics=[
    ['watchfire','하나의 새벽 조준경','opening/critShot',.28,'epic'],
    ['lynx','진의 추적 조준경','far/splinters',.54,'epic'],
    ['halo','헤일로 프리즘 조준경','critical/spreadShock',.56,'legendary']
  ];
  globalThis.IronArsenalCatalog={families,optics};
})();
