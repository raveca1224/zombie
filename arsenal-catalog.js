/* Curated elite rifle blueprints: 20 NPC quest unlocks + 10 iconic build-defining parts (30 total). */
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
      ['singularity','중력 집속 제어기','cycle/vortex',.58,'epic']
    ],
    magazine:[
      ['convoy','루카의 순환 탄창','emptyReload/crew',.78,'rare']
    ],
    magazineBase:[
      ['spur','로언의 박동 받침','reloadShot/push',28,'epic']
    ],
    trigger:[
      ['watch','재민의 교대 트리거','emptyReload/splinters',.40,'epic']
    ],
    warhead:[
      ['planetoid','유성핵 대구경 탄두','kill/meteor',.95,'width',1.15,'epic'],
      ['blackhole','특이점 흡인 탄두','crowd/vortex',.65,'epic'],
      ['ember','모건의 불씨 탄두','near/spreadFire',.44,'width',.65,'epic']
    ],
    casing:[
      ['hoarfrost','소라의 서리꽃 탄피','cycle/spreadIce',.62,'reload',-.08,'epic']
    ],
    propellant:[
      ['relay','케인의 중계 장약','repeat/spreadShock',.52,'velocity',.14,'epic']
    ],
    primer:[
      ['supernova','초신성 뇌관','kill/meteor',.92,'epic'],
      ['escape','나리의 탈출 뇌관','crowd/arc',.45,'epic']
    ],
    stock:[
      ['kite','분기 사격 개머리판','projectiles',1,'epic'],
      ['threshold','세나의 문턱 개머리판','near/vortex',.62,'width',.70,'epic']
    ],
    grip:[
      ['overwatch','린의 엄호 손잡이','critical/crew',.72,'crit',.15,'epic']
    ],
    grenadeAmmo:[
      ['signal','아이리스의 신호 유탄','rim/vortex',.82,'gdmg',.16,'epic']
    ],
    grenadeSight:[
      ['beacon','유리의 비콘 조준기','direct/meteor',.95,'radius',.12,'epic']
    ],
    grenadeChamber:[
      ['gantry','단테의 유도등 약실','direct/meteor',.92,'gdmg',.14,'epic']
    ],
    grenadeCollar:[
      ['bastion','보리스의 방책 링','crowd/vortex',.68,'radius',.14,'epic']
    ],
    scopeLens:[
      ['horizon','오토의 지평선 렌즈','far/echo',.48,'epic']
    ],
    stockPad:[
      ['bulkhead','유나의 방벽 패드','near/nova',.58,'width',.70,'epic']
    ],
    grenadeFuse:[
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
