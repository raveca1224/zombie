/* Sephiria-inspired 9-Keystone binary evolution tree (9 base × 6 evolutions = 54 evolutions / 36 finals). */
(() => {
  'use strict';

  const TREE=[
    {
      id:'overheat',name:'무한 과열 코어',icon:'♨',color:'#ff8a4c',
      summary:'탄약 무한·재장전 제거. 사격할수록 과열되어 연사(+45%)·피해(+30%) 상승, 100% 도달 시 화염 냉각 폭발.',
      tradeoff:'과열 시 잠시 쿨다운 폭발',
      mods:{infiniteAmmo:true,overheatRate:.45,overheatDmg:.30,ventDamage:2.2,ventRadius:125},
      branches:[
        {
          id:'thermal_vent',name:'열기 방출형',
          summary:'과열 폭발 시 360° 화염 탄환 12발 + 소이 장판 생성, 폭발 피해 ×1.8.',
          mods:{ventRing:12,ventField:true,ventDamage:3.8,ventRadius:155},
          finals:[
            {id:'solar_flare',name:'태양 플레어',summary:'과열 폭발 반경 2배 + 화면 내 화상 적 전원 즉시 점화 폭쇄!',mods:{ventRadius:240,ventDamage:5.4,solarDetonate:true}},
            {id:'magma_trail',name:'용암 추진 엔진',summary:'과열 60%+ 유지 시 이동 경로에 지속 용암 장판 생성 · 이동속도 +25%.',mods:{magmaTrail:true,moveBonus:.25,ventRing:16}}
          ]
        },
        {
          id:'cryo_throttle',name:'극저온 제어형',
          summary:'과열 80%+ 유지 시 자동 폭발 대신 임계 오버드라이브(연사 +65%, 화염+냉기탄). 사격 중단 시 급속 냉각.',
          mods:{redlineMode:true,overheatRate:.65,fastCool:true,redlineDualElement:true},
          finals:[
            {id:'eternal_redline',name:'영구 레드라인',summary:'임계 오버드라이브 중 피해 +75%, 치명타 +25%p, 3발마다 열파 빔 분출!',mods:{redlineDmg:.75,redlineCrit:.25,redlineBeam:3}},
            {id:'frost_vent',name:'서리 폭냉',summary:'사격을 멈춰 급속 냉각할 때마다 차량 주변 절대영도 빙결파 + 얼음 파편 10발 폭발!',mods:{frostCoolNova:true,frostCoolShards:10}}
          ]
        }
      ]
    },
    {
      id:'grenade_gun',name:'유탄포 개조',icon:'◉',color:'#f59c52',
      summary:'총알 대신 폭발 유탄 발사 (피해 ×2.3 · 반경 80).',
      tradeoff:'연사 속도 −60%',
      mods:{grenadeCannon:true,rateMult:.40,gcDamageMult:2.3,gcRadius:80,gcSpeed:.58,gcColor:'#f59c52'},
      branches:[
        {
          id:'gg_cluster',name:'집속 박격포',
          summary:'폭발 시 소형 자탄 3발 추가 기폭 · 폭발 반경 +25% · 연사 −65%.',
          mods:{gcCluster:3,gcClusterDmg:.48,gcRadius:100,rateMult:.35},
          finals:[
            {id:'gg_carpet',name:'융단 폭격포',summary:'자탄 5발로 증가 + 착탄 지점 3초 소이 불바닥 생성!',mods:{gcCluster:5,gcClusterDmg:.55,gcNapalm:true,gcRadius:112}},
            {id:'gg_gravity',name:'특이점 박격포',summary:'착탄 시 주변 적 중력 흡인 후 2차 고압 폭발!',mods:{gcGravityPull:true,gcSecondBlast:1.25,gcRadius:122,gcColor:'#c19bff'}}
          ]
        },
        {
          id:'gg_siege',name:'철갑 공성포',
          summary:'연사 패널티 완화(−48%) · 탄속 +45% · 보스·강한 적 피해 +75% · 반경 +30%.',
          mods:{rateMult:.52,gcSpeed:.84,gcBossMult:1.75,gcRadius:104,gcDamageMult:2.7},
          finals:[
            {id:'gg_nuke',name:'전술 핵포탄',summary:'연사 −75% · 대신 반경 210 · 피해 ×6.2 초대형 전술 폭발!',mods:{rateMult:.25,gcRadius:210,gcDamageMult:6.2,gcNuke:true,gcColor:'#ff6e54'}},
            {id:'gg_autocannon',name:'기관유탄포',summary:'연사 −30% · 3발마다 고속 유탄 3연발 일제 발사!',mods:{rateMult:.70,gcBurstEvery:3,gcBurstCount:3,gcDamageMult:2.1,gcRadius:88}}
          ]
        }
      ]
    },
    {
      id:'rammer',name:'돌격 장갑차 코어',icon:'⟁',color:'#e8a85c',
      summary:'부스터 쿨타임 −40% · 대시 충돌 피해 ×4 · 대시 종료 시 전방위 충격파 발사.',
      tradeoff:'원거리 사격 의존도 ↓ / 근접 돌진 특화',
      mods:{dashCdMult:.60,ramMult:4,dashEndNova:true,dashNovaRadius:135,dashNovaDmg:2.4},
      branches:[
        {
          id:'siege_plow',name:'공성 쇄도형',
          summary:'대시 중 연쇄 지진 충격파 3회 발생 · 충돌 처치 시 체력 0.5 회복.',
          mods:{ramQuakes:true,ramHeal:.5,ramMult:5.5},
          finals:[
            {id:'titan_charge',name:'타이탄 쇄도',summary:'대시 중 완전 무적 + 이동 경로에 거대 화염 균열 폭발 · 보스 충돌 피해 ×3 추가!',mods:{dashFireTrail:true,bossRamMult:3,ramMult:7.5}},
            {id:'wrecking_nova',name:'파쇄 연쇄 돌진',summary:'대시 한 번에 적 3명 이상 처치 시 부스터 쿨타임 즉시 초기화!',mods:{ramResetKills:3,dashNovaRadius:185,dashNovaDmg:3.8}}
          ]
        },
        {
          id:'drift_gunner',name:'드리프트 포격형',
          summary:'대시할 때마다 탄창 즉시 재장전 + 대시 중 전방위 자동 유탄 3발 투하!',
          mods:{dashInstantReload:true,dashGrenades:3},
          finals:[
            {id:'carpet_drift',name:'융단 폭격 드리프트',summary:'대시 궤적을 따라 시한 폭탄 5개 매설 + 폭발 피해 +85%!',mods:{dashMines:5,blastMult:1.85}},
            {id:'nitro_barrage',name:'니트로 오버클럭',summary:'대시 후 3초간 연사 속도 +80% · 탄환 크기 +60% · 이동속도 +25%!',mods:{nitroSeconds:3,nitroRate:.80,nitroWidth:.60,moveBonus:.25}}
          ]
        }
      ]
    },
    {
      id:'elemental',name:'원소 융합로',icon:'✦',color:'#82e8c0',
      summary:'상태이상·원소 반응 피해 ×1.8 · 매 3발마다 화상/냉기/감전 순환 부여.',
      tradeoff:'본탄 직격 피해 −20%',
      mods:{statusMult:1.8,cycleElementEvery:3,damageMult:.80},
      branches:[
        {
          id:'prismatic_cataclysm',name:'삼원소 대격변',
          summary:'2종 이상 상태이상이 겹친 적 명중 시 삼원소 융합 폭발(피해 220%, 반경 135).',
          mods:{fusionBlast:true,fusionDmg:2.2,fusionRadius:135,fusionCd:.75},
          finals:[
            {id:'supernova_core',name:'초신성 융합',summary:'3종 상태이상 동시 부여 시 화면을 흔드는 초신성 폭발(반경 225, 피해 450%) + 3중 전염!',mods:{supernova:true,fusionDmg:4.5,fusionRadius:225}},
            {id:'chain_plague',name:'원소 역병 전파',summary:'원소 폭발 발생 시 주변 5명에게 모든 상태이상이 연쇄 전파 + 지속시간 ×1.6!',mods:{plagueSpread:5,ailmentDurMult:1.6,fusionCd:.45}}
          ]
        },
        {
          id:'storm_weaver',name:'폭풍 소환사',
          summary:'주변 상태이상 적에게 1.2초마다 낙뢰·화염기둥·서리파동이 자동 낙하!',
          mods:{autoStormEvery:1.2,autoStormDmg:2.0},
          finals:[
            {id:'tempest_domain',name:'영구 폭풍 영역',summary:'차량 주위에 상시 회전하는 화염·냉기·전격 3원소 오라 전개!',mods:{tempestAura:true,tempestRadius:155,autoStormEvery:.85}},
            {id:'elemental_harvest',name:'원소 수확',summary:'화상·원소 지속 피해 2배 가속 + 상태이상 처치마다 경험치 2배!',mods:{burnTickMult:2,statusXpBonus:1,statusMult:2.5}}
          ]
        }
      ]
    },
    {
      id:'commander',name:'지휘관 교향곡',icon:'♛',color:'#9fb8ff',
      summary:'뒷좌석 승무원 공격속도 ×1.7 · 승무원 피해 ×1.45 · 자율 지원 드론 1기 상시 동행.',
      tradeoff:'본탄 직격 피해 −25%',
      mods:{crewRateMult:1.7,crewDmgMult:1.45,escortDrones:1,damageMult:.75},
      branches:[
        {
          id:'tactical_squad',name:'화력 편대 지휘',
          summary:'플레이어 명중 시 승무원 쿨타임 실시간 단축 + 지원 드론 화력 ×1.6.',
          mods:{hitCrewCd:.12,droneDmgMult:1.6,crewRateMult:2.0},
          finals:[
            {id:'grand_salvo',name:'총력 일제 사격',summary:'5초마다 모든 승무원과 드론이 3배 피해 과충전 일제 포화 동시 발사!',mods:{grandSalvoEvery:5,grandSalvoMult:3}},
            {id:'drone_armada',name:'드론 편대장',summary:'차량 주위를 호위하며 자동 사격·폭격하는 전술 드론 3기 상시 전개!',mods:{escortDrones:3,droneDmgMult:2.1}}
          ]
        },
        {
          id:'vanguard_link',name:'선봉 공명 링크',
          summary:'승무원이 맞힌 적을 플레이어가 쏘면 공명 2.8배 치명타 폭발!',
          mods:{vanguardCritMult:2.8,vanguardBlast:true},
          finals:[
            {id:'synchronized_beam',name:'공명 협동 광선',summary:'승무원/드론이 공격할 때마다 플레이어에서 같은 표적으로 협동 전격 광선 발사!',mods:{syncBeam:true,crewDmgMult:2.1}},
            {id:'field_fortress',name:'이동 요새',summary:'최대 체력 +25 · 초당 체력 재생 +0.9 · 8초마다 자동 에너지 방벽 전개!',mods:{fortressHp:25,fortressRegen:.9,fortressShieldEvery:8}}
          ]
        }
      ]
    },
    {
      id:'vampire',name:'혈전 버서커',icon:'❖',color:'#f06c7a',
      summary:'8처치마다 체력 1 회복 · 잃은 체력 1%당 피해 +1.2% · 근거리(230) 피해 +45%.',
      tradeoff:'원거리(340+) 피해 −15%',
      mods:{leechKills:8,missingHpDmg:1.2,closeBonus:.45,farPenalty:.85},
      branches:[
        {
          id:'crimson_scythe',name:'핏빛 학살자',
          summary:'처치 시 4초간 광폭 스택(+4% 연사·+4% 피해, 최대 25중첩) + 근접 처치 시 혈액 충격파.',
          mods:{frenzyCap:25,frenzyPerStack:.04,bloodNova:true},
          finals:[
            {id:'blood_frenzy',name:'무한 혈광폭',summary:'광폭 최대치 50중첩 확장 + 20중첩 이상 시 차량 주변 회전 혈류 톱날 상시 전개!',mods:{frenzyCap:50,bloodSaw:true}},
            {id:'crimson_reaper',name:'처형 수확기',summary:'체력 38% 이하 일반·엘리트 적 즉사 처형 + 처형마다 거대 핏빛 폭발!',mods:{reaperThreshold:.38,bloodNovaRadius:145}}
          ]
        },
        {
          id:'martyr_shell',name:'과부하 장갑',
          summary:'만피 회복 시 초과 보호막(최대 체력의 100%) 충전 · 보호막 보유 시 피해 +55%!',
          mods:{overShield:true,shieldDmgBonus:.55,leechKills:6},
          finals:[
            {id:'aegis_burst',name:'보호막 폭주',summary:'피격되거나 보호막이 가득 찰 때마다 초대형 반격 충격파(반경 210, 피해 350%)!',mods:{shieldBurst:true,shieldBurstDmg:3.5,shieldBurstRadius:210}},
            {id:'undying_engine',name:'불멸의 심장',summary:'치명 피해 시 1회 무적 부활 + 20초마다 보호막 자동 충전 + 보호막 시 연사 +40%!',mods:{undyingRevive:true,autoShieldEvery:20,shieldRateBonus:.40}}
          ]
        }
      ]
    },
    {
      id:'ricochet',name:'핀볼 리코셰',icon:'◈',color:'#6ee6d8',
      summary:'모든 탄환 도탄 +3회 · 도탄할 때마다 탄속 +15% · 피해 +28% 증폭!',
      tradeoff:'초기 직격 피해 −15%',
      mods:{bonusBounce:3,bounceDmgStep:.28,bounceSpeedStep:.15,damageMult:.85},
      branches:[
        {
          id:'splitter_pinball',name:'분열 핀볼',
          summary:'도탄할 때마다 탄환이 2발로 분열(최대 2회) + 자동 추적 도탄!',
          mods:{bounceSplit:true,bonusBounce:4},
          finals:[
            {id:'prism_storm',name:'프리즘 탄막 지옥',summary:'최대 6회 연쇄 도탄 + 매 도탄마다 주변 적에게 전격 스파크 폭발!',mods:{bonusBounce:6,bounceSpark:true,bounceDmgStep:.35}},
            {id:'mirror_nova',name:'거울 폭발',summary:'마지막 도탄 종료 시 누적 도탄 횟수만큼 증폭된 거대 폭발(회당 +60%)!',mods:{bounceEndBlast:true,bounceEndMult:.60}}
          ]
        },
        {
          id:'boomerang_orbit',name:'부메랑 궤도',
          summary:'2회 도탄 또는 사거리 끝 탄환이 차량으로 되돌아오며 경로상 적 전부 관통!',
          mods:{boomerang:true,bonusPierce:2},
          finals:[
            {id:'sawblade_orbit',name:'회전 탄환 위성',summary:'되돌아온 탄환이 차량 주위를 3초간 공전하며 접근하는 적을 갈아버림!',mods:{orbitSawblades:true,orbitLimit:12}},
            {id:'kinetic_return',name:'운동 에너지 회수',summary:'탄환이 차량에 돌아올 때마다 탄창 1발 회복 + 다음 사격 피해 +40% 중첩!',mods:{returnRefill:true,returnCharge:.40}}
          ]
        }
      ]
    },
    {
      id:'demolition',name:'폭파 전문가',icon:'✹',color:'#f2995a',
      summary:'5발마다 자동 유탄 발사 · 모든 폭발 피해 +40% · 폭발 반경 +25%.',
      tradeoff:'비폭발 본탄 피해 −20%',
      mods:{autoGrenadeEvery:5,blastMult:1.40,blastRadiusMult:1.25,damageMult:.80},
      branches:[
        {
          id:'cluster_barrage',name:'집속 포격수',
          summary:'모든 폭발이 2차 소형 폭탄 3발로 분열 + 유탄 쿨타임 −40%!',
          mods:{ksCluster:3,grenadeCdMult:.60,blastMult:1.65},
          finals:[
            {id:'nuke_warhead',name:'전술 핵탄두',summary:'12발마다 화면을 뒤덮는 초거대 전술 폭탄(반경 240, 피해 500% + 화염 지대) 투하!',mods:{nukeEvery:12,nukeRadius:240,nukeDmg:5.0}},
            {id:'chain_detonator',name:'연쇄 기폭장치',summary:'폭발로 적이 죽으면 그 자리에서 동일 위력 폭발이 연쇄 기폭!',mods:{chainDetonate:true,blastMult:2.0}}
          ]
        },
        {
          id:'mine_layer',name:'지뢰 매설가',
          summary:'이동 시 0.7초마다 고폭 지뢰 자동 매설 · 기폭 시 주변 적을 끌어당겨 폭발!',
          mods:{mineEvery:.7,minePull:true,mineMax:12},
          finals:[
            {id:'gravity_mines',name:'블랙홀 지뢰',summary:'지뢰가 주변 적을 강력하게 블랙홀 흡인한 뒤 초대형 폭발(반경 165)!',mods:{blackHoleMines:true,mineRadius:165,blastMult:1.9}},
            {id:'homing_mines',name:'자폭 크롤러 지뢰',summary:'매설된 지뢰가 가까운 적을 향해 스스로 돌진해 폭발 + 최대 설치 수 2배!',mods:{crawlerMines:true,mineMax:24,mineEvery:.45}}
          ]
        }
      ]
    },
    {
      id:'chrono',name:'시간 왜곡 엔진',icon:'⌛',color:'#c6a4ff',
      summary:'차량 반경 210 적 상시 감속(−30%) · 재장전/유탄/대시 쿨타임 −22% · 탄속 +25%.',
      tradeoff:'시간 제어 기반 / 후반 폭발력 특화',
      mods:{chronoAuraRadius:210,chronoAuraSlow:.30,allCdMult:.78,velocityMult:1.25},
      branches:[
        {
          id:'time_echo',name:'잔상 메아리',
          summary:'발사한 모든 공격이 0.45초 뒤 같은 궤적으로 시간 잔상 1회 추가 재현(피해 75%)!',
          mods:{echoCount:1,echoDelay:.45,echoPower:.75},
          finals:[
            {id:'triple_echo',name:'삼중 시간 분신',summary:'시간 잔상이 2회 연속 재현(피해 85%) + 치명타 시 적 0.5초 시간 정지!',mods:{echoCount:2,echoDelay:.28,echoPower:.85,critFreeze:.5}},
            {id:'echo_detonation',name:'시간 붕괴',summary:'잔상에 3회 맞은 적에게 그동안 받은 피해의 60%를 즉시 시공간 폭발!',mods:{echoCollapse:true,echoCollapseMult:.60}}
          ]
        },
        {
          id:'stasis_field',name:'시공 정지장',
          summary:'7초마다 또는 대시 시 주변 적들을 2초간 완전 시간 정지 + 정지 적 피해 +65%!',
          mods:{stasisEvery:7,stasisDur:2.0,stasisDmgBonus:.65},
          finals:[
            {id:'void_collapse',name:'시공간 붕괴',summary:'시간 정지가 끝나는 순간 정지 중 입힌 누적 피해의 100%를 일괄 추가 폭발!',mods:{voidCollapse:true,stasisDur:2.5}},
            {id:'hyper_accel',name:'초가속 영역',summary:'차량 이동·연사·재장전 +45% 상시 가속 + 정지장 쿨타임 절반 단축!',mods:{hyperAccel:true,rateMult:1.45,moveBonus:.35,allCdMult:.58,stasisEvery:3.8}}
          ]
        }
      ]
    }
  ];

  const SHOTGUN_TREE=[
    {
      id:'sg_slug',name:'철갑 대포 슬러그',icon:'◈',color:'#f2b866',
      summary:'산탄을 1발 초대형 철갑 포탄으로 압축! 피해 ×9.0 · 탄 크기 +220% · 관통 +6 · 사거리 ×2.',
      tradeoff:'산탄 확산 제거 (단발 거포 특화)',
      mods:{sgSlug:true,damageMult:9.0,sgWidthBonus:2.2,sgPierce:6,sgRangeMult:2.0},
      branches:[
        {
          id:'sg_rail_slug',name:'레일 슬러그포',
          summary:'탄속 ×1.8 · 매 격발마다 직선 관통 고출력 레일 빔 동시 발사!',
          mods:{sgSpeedMult:1.8,sgRailEvery:1,sgRailDmg:2.0,sgRailWidth:30},
          finals:[
            {id:'sg_orbital_slug',name:'궤도 천공탄',summary:'2발마다 폭 52 초대형 오메가 레일 빔(피해 380%) + 경로 감전!',mods:{sgRailOmega:2,sgRailWidth:52,sgRailDmg:3.8}},
            {id:'sg_pierce_nova',name:'관통 폭쇄탄',summary:'거대 슬러그가 적을 관통할 때마다 그 자리에서 반경 95 연쇄 폭발!',mods:{sgPierceNova:95,sgPierceNovaDmg:.85}}
          ]
        },
        {
          id:'sg_boulder_slug',name:'거암 파쇄탄',
          summary:'탄 크기 +400% · 적을 휩쓸며 화면 끝까지 튕기는 핀볼 거대탄(도탄 +4)!',
          mods:{sgWidthBonus:4.0,bonusBounce:4,bounceDmgStep:.30,damageMult:10.5},
          finals:[
            {id:'sg_meteor_slug',name:'유성 충돌탄',summary:'거대 슬러그가 도탄할 때마다 반경 155 대형 운석 폭발 연쇄!',mods:{sgBounceMeteor:155,sgBounceMeteorDmg:1.6}},
            {id:'sg_gravity_slug',name:'블랙홀 포탄',summary:'궤적 주변 적 전원 흡인 + 소멸 시 반경 190 특이점 대폭발!',mods:{sgGravityPull:150,sgGravityEnd:190,sgGravityDmg:2.8}}
          ]
        }
      ]
    },
    {
      id:'sg_dragonsbreath',name:'용숨결 화염산탄',icon:'♨',color:'#ff7842',
      summary:'모든 산탄이 작열 화염탄으로 변형! 전방 화염 방사 + 전 펠릿 화상 + 불장판 생성.',
      tradeoff:'초근접 화염 폭주 특화',
      mods:{sgDragon:true,sgBurnField:true,sgFireDmg:.25},
      branches:[
        {
          id:'sg_hellfire_cone',name:'지옥불 화염파',
          summary:'전방 화염 폭발 반경 ×1.6 · 화상 적 직격 피해 +70%!',
          mods:{sgFireConeMult:1.6,sgBurnDirectMult:.70,blastMult:1.4},
          finals:[
            {id:'sg_solar_pump',name:'태양열 펌프포',summary:'화상 적 처치 시 화면 내 주변 화상 적 전원 연쇄 폭쇄!',mods:{solarDetonate:true,sgBurnDirectMult:1.0}},
            {id:'sg_napalm_carpet',name:'네이팜 융단산탄',summary:'산탄 착탄마다 4초 용암 불장판 생성 · 차량 이동속도 +25%!',mods:{sgNapalmDur:4,moveBonus:.25,magmaTrail:true}}
          ]
        },
        {
          id:'sg_thermal_shock',name:'열충격 폭연',
          summary:'화염 산탄 명중 시 30% 확률로 즉시 반경 110 열폭풍 폭발 + 강력 넉백!',
          mods:{sgFireBlastChance:.30,sgFireBlastRadius:110,sgFireBlastDmg:1.2},
          finals:[
            {id:'sg_volcano_core',name:'활화산 코어',summary:'3발마다 사방 360° 16발 화염 유성 산탄 분출!',mods:{sgVolcanoEvery:3,sgVolcanoCount:16}},
            {id:'sg_cinder_storm',name:'잿불 폭풍',summary:'차량 주변 상시 화염 오라 전개 + 동시 산탄 +4발!',mods:{tempestAura:true,tempestRadius:155,sgPellets:4}}
          ]
        }
      ]
    },
    {
      id:'sg_blunderbuss',name:'고물상 나팔총',icon:'✺',color:'#e8c474',
      summary:'동시 산탄 +6발 · 부채꼴 대확산 · 근거리(230) 피해 +50%!',
      tradeoff:'사거리 −18% · 넓은 확산',
      mods:{sgPellets:6,sgSpreadMult:1.65,sgRangeMult:.82,closeBonus:.50},
      branches:[
        {
          id:'sg_scrap_wall',name:'고철 탄막벽',
          summary:'동시 산탄 +10발 · 명중 시 고철 파편 3개 추가 사출!',
          mods:{sgPellets:10,sgHitSplinters:3},
          finals:[
            {id:'sg_360_blast',name:'전방위 360° 폭격총',summary:'격발 시 전후좌우 360° 사방으로 산탄 24발 동시 난사!',mods:{sg360:24,sgRangeMult:.95}},
            {id:'sg_junk_ricochet',name:'고철 핀볼벽',summary:'모든 산탄 도탄 +3회 · 도탄할 때마다 피해 +35% 증폭!',mods:{bonusBounce:3,bounceDmgStep:.35,bounceSpeedStep:.12}}
          ]
        },
        {
          id:'sg_pointblank',name:'영거리 분쇄총',
          summary:'사거리 −30% 대신 근거리(210) 피해 ×2.2 + 극강 넉백!',
          mods:{sgRangeMult:.70,closeBonus:1.20,sgKnockback:2.5},
          finals:[
            {id:'sg_shockwave_cone',name:'음속 충격 나팔',summary:'격발할 때마다 전방 반경 175 초대형 충격파 폭발 동시 발생!',mods:{sgFireShockwave:175,sgFireShockwaveDmg:2.2}},
            {id:'sg_execution_blast',name:'영거리 즉결처형',summary:'체력 45% 이하 일반·엘리트 적 1발에 즉사 처형 + 거대 폭발!',mods:{reaperThreshold:.45,bloodNova:true,bloodNovaRadius:145}}
          ]
        }
      ]
    },
    {
      id:'sg_flak',name:'대공 집속 파편포',icon:'◉',color:'#f59c52',
      summary:'모든 산탄이 명중 또는 사거리 끝에서 공중 폭발(반경 68)하는 대공 유탄탄으로 변형!',
      tradeoff:'탄속 −18%',
      mods:{sgFlak:true,sgFlakRadius:68,sgFlakDmg:.75,sgSpeedMult:.82},
      branches:[
        {
          id:'sg_cluster_flak',name:'집속 산탄폭격',
          summary:'공중 폭발마다 소형 자탄 2발 연쇄 기폭 · 폭발 반경 +25%!',
          mods:{sgFlakCluster:2,sgFlakRadius:85,blastMult:1.35},
          finals:[
            {id:'sg_carpet_flak',name:'하늘 융단폭격',summary:'자탄 4발 + 반경 +45% + 착탄 지점 3초 소이 불바닥!',mods:{sgFlakCluster:4,sgFlakRadius:102,sgFlakNapalm:true}},
            {id:'sg_nuke_shell',name:'전술 12G 핵산탄',summary:'산탄 3발로 압축 대신 각 발이 반경 185 · 피해 ×2.6 전술 핵폭발!',mods:{sgNukeShell:3,sgFlakRadius:185,damageMult:2.6,sgFlakDmg:1.0}}
          ]
        },
        {
          id:'sg_shrapnel_flak',name:'초고밀도 파편포',
          summary:'공중 폭발마다 사방으로 관통 파편 4발씩 비산!',
          mods:{sgFlakShrapnel:4,sgFlakRadius:78},
          finals:[
            {id:'sg_minefield_flak',name:'지뢰 살포 샷건',summary:'공중 폭발 지점마다 시한 폭탄 연쇄 매설 + 폭발 피해 +85%!',mods:{sgFlakMine:true,blastMult:1.85}},
            {id:'sg_vortex_flak',name:'중력 집속포',summary:'공중 폭발이 주변 적을 중심으로 흡인 후 2차 고압 폭발!',mods:{sgFlakVortex:true,sgFlakRadius:110}}
          ]
        }
      ]
    },
    {
      id:'sg_tesla',name:'테슬라 전격 산탄',icon:'⚡',color:'#c59bff',
      summary:'산탄이 고압 전격을 띠며 명중한 적들 사이로 전기 사슬(최대 3명) 자동 연결!',
      tradeoff:'다중 전격 연쇄·낙뢰 특화',
      mods:{sgTeslaChain:3,sgTeslaDmg:.90},
      branches:[
        {
          id:'sg_chain_web',name:'고압 전기그물',
          summary:'전격 연쇄 6명 확장 · 감전 적 직격 피해 +65%!',
          mods:{sgTeslaChain:6,sgShockDirectMult:.65,sgTeslaDmg:1.25},
          finals:[
            {id:'sg_thunder_barrage',name:'뇌우 산탄포',summary:'산탄 명중 시마다 하늘에서 수직 벼락 3발 낙하!',mods:{sgThunderDrop:3,sgThunderDmg:2.4}},
            {id:'sg_emp_overload',name:'EMP 과부하 방전',summary:'2발마다 차량 주변 반경 210 초대형 EMP 감전 폭발!',mods:{sgEmpEvery:2,sgEmpRadius:210,sgEmpDmg:2.8}}
          ]
        },
        {
          id:'sg_arc_beam',name:'아크 방전총',
          summary:'산탄이 사거리 내 적을 자동 추적하는 유도 번개탄으로 진화!',
          mods:{sgArcHoming:true,sgTeslaChain:4,sgRangeMult:1.25},
          finals:[
            {id:'sg_storm_pillar',name:'폭풍 피뢰침',summary:'감전 적 처치 시 주변 5명에게 벼락 연쇄 전파 + 지속시간 ×1.6!',mods:{plagueSpread:5,ailmentDurMult:1.6,autoStormEvery:.9,autoStormDmg:2.0}},
            {id:'sg_rail_arc',name:'플라즈마 아크빔',summary:'매 격발마다 전방 3갈래 관통 번개 광선 동시 방출!',mods:{sgArcBeams:3,sgRailDmg:1.65}}
          ]
        }
      ]
    },
    {
      id:'sg_cryo',name:'절대영도 쇄빙포',icon:'❄',color:'#7de6ff',
      summary:'산탄이 초저온 빙결탄으로 변형! 적 강력 감속 + 냉기 적 피해 +65% + 처치 시 얼음 파편 6발!',
      tradeoff:'빙결 연쇄 쇄빙 특화',
      mods:{sgCryo:true,sgChillDirectMult:.65,sgCryoShards:6},
      branches:[
        {
          id:'sg_ice_shatter',name:'빙하 대파쇄',
          summary:'냉기 적 처치 시 반경 145 절대영도 폭발 + 얼음 파편 12발 폭산!',
          mods:{sgCryoNova:145,sgCryoShards:12,sgChillDirectMult:.90},
          finals:[
            {id:'sg_avalanche',name:'눈사태 연쇄폭쇄',summary:'얼음 파편이 다시 적을 얼리며 처치 시 무한 연쇄 쇄빙 폭발!',mods:{sgAvalanche:true,sgCryoNova:175}},
            {id:'sg_permafrost',name:'영구 동토대',summary:'격발 시 전방에 4초 빙결 장판 생성 · 빙결 적 치명타 +35%p!',mods:{sgCryoField:true,sgCryoCrit:.35}}
          ]
        },
        {
          id:'sg_cryo_lance',name:'고드름 관통산탄',
          summary:'산탄이 거대 얼음 창으로 변형! 관통 +4 · 탄속 +50% · 사거리 +45%!',
          mods:{sgCryoLance:true,sgPierce:4,sgSpeedMult:1.5,sgRangeMult:1.45},
          finals:[
            {id:'sg_glacial_prism',name:'빙정 프리즘포',summary:'얼음 창이 적을 관통할 때마다 좌우로 빙결 파편 2발씩 분열!',mods:{sgPierceSplit:2}},
            {id:'sg_zero_beam',name:'절대영도 냉각빔',summary:'2발마다 전방 모든 적을 얼리는 극저온 광선 동시 발사!',mods:{sgCryoBeamEvery:2,sgRailDmg:2.4}}
          ]
        }
      ]
    },
    {
      id:'sg_recoil',name:'반동 추진 로켓샷건',icon:'⟁',color:'#f08e5a',
      summary:'부스터 쿨 −45% · 대시 충돌 피해 ×4.5 · 대시 종료 시 충격파 & 다음 산탄 피해 ×2!',
      tradeoff:'초공격적 근접 돌진 특화',
      mods:{dashCdMult:.55,ramMult:4.5,dashEndNova:true,dashNovaRadius:145,dashNovaDmg:2.6,sgDashDoubleShot:2.0},
      branches:[
        {
          id:'sg_juggernaut',name:'돌격 파쇄 샷건',
          summary:'대시 중 지진 충격파 3연쇄 · 충돌 처치 시 체력 0.6 회복!',
          mods:{ramQuakes:true,ramHeal:.6,ramMult:6.0},
          finals:[
            {id:'sg_ram_reset',name:'무한 돌격 샷건',summary:'대시 1회에 3처치 시 부스터 즉시 초기화 + 반경 195 대폭발!',mods:{ramResetKills:3,dashNovaRadius:195,dashNovaDmg:4.0}},
            {id:'sg_nitro_pump',name:'니트로 추진 샷건',summary:'대시 후 3초간 탄 크기 +120% · 피해 +60% · 이동속도 +30%!',mods:{nitroSeconds:3,nitroWidth:1.20,moveBonus:.30,damageMult:1.35}}
          ]
        },
        {
          id:'sg_driveby',name:'드라이브바이 폭격',
          summary:'대시하는 동안 사방으로 자동 산탄 12발 + 유탄 3발 동시 투하!',
          mods:{sgDashPellets:12,dashGrenades:3},
          finals:[
            {id:'sg_mine_drift',name:'지뢰 드리프트 샷건',summary:'대시 궤적에 시한 폭탄 6개 매설 + 폭발 피해 +90%!',mods:{dashMines:6,blastMult:1.90}},
            {id:'sg_rocket_jump',name:'로켓 추진 포격',summary:'샷건 격발마다 차량 주변 반경 140 후폭풍 폭발 동시 발생!',mods:{sgRecoilBlast:140,sgRecoilBlastDmg:2.0}}
          ]
        }
      ]
    },
    {
      id:'sg_vampire',name:'도살자 혈전 샷건',icon:'❖',color:'#f06c7a',
      summary:'6처치마다 체력 1 회복 · 잃은 체력 1%당 피해 +1.4% · 근거리(240) 피해 +55%!',
      tradeoff:'원거리(320+) 피해 −15%',
      mods:{leechKills:6,missingHpDmg:1.4,closeBonus:.55,farPenalty:.85},
      branches:[
        {
          id:'sg_butcher',name:'광폭 도살자',
          summary:'처치 시 4초간 광폭 스택(피해 +5%, 최대 30중첩) + 근접 처치 혈액 충격파!',
          mods:{frenzyCap:30,frenzyPerStack:.05,bloodNova:true},
          finals:[
            {id:'sg_blood_saw',name:'혈류 회전톱 샷건',summary:'광폭 50중첩 확장 + 18중첩 이상 시 차량 주변 혈류 톱날 상시 전개!',mods:{frenzyCap:50,bloodSaw:true}},
            {id:'sg_crimson_reaper',name:'도살 처형인',summary:'체력 40% 이하 일반·엘리트 즉사 처형 + 반경 155 거대 핏빛 폭발!',mods:{reaperThreshold:.40,bloodNovaRadius:155}}
          ]
        },
        {
          id:'sg_blood_aegis',name:'혈갑 방벽',
          summary:'만피 회복 시 초과 보호막(최대 체력 100%) 충전 · 보호막 보유 시 피해 +65%!',
          mods:{overShield:true,shieldDmgBonus:.65,leechKills:5},
          finals:[
            {id:'sg_aegis_blast',name:'혈갑 폭주 샷건',summary:'피격되거나 보호막이 가득 찰 때마다 반경 220 초대형 반격 폭발!',mods:{shieldBurst:true,shieldBurstDmg:3.8,shieldBurstRadius:220}},
            {id:'sg_immortal_pump',name:'불멸의 도살자',summary:'치명 피해 시 1회 무적 부활 + 18초마다 보호막 자동 충전!',mods:{undyingRevive:true,autoShieldEvery:18}}
          ]
        }
      ]
    },
    {
      id:'sg_squad',name:'분대 지원 브리처',icon:'♛',color:'#9fb8ff',
      summary:'뒷좌석 승무원 공격속도 ×1.8 · 피해 ×1.5 · 자율 지원 드론 1기 상시 동행!',
      tradeoff:'본탄 직격 피해 −20%',
      mods:{crewRateMult:1.8,crewDmgMult:1.5,escortDrones:1,damageMult:.80},
      branches:[
        {
          id:'sg_breach_squad',name:'돌입 분대 지휘',
          summary:'산탄 명중마다 승무원 쿨타임 실시간 단축 + 지원 드론 화력 ×1.7!',
          mods:{hitCrewCd:.14,droneDmgMult:1.7,crewRateMult:2.1},
          finals:[
            {id:'sg_full_salvo',name:'전원 일제 브리칭',summary:'4.5초마다 모든 승무원·드론이 3배 피해 과충전 일제 포화!',mods:{grandSalvoEvery:4.5,grandSalvoMult:3}},
            {id:'sg_drone_swarm',name:'샷건 드론 편대',summary:'차량 주위를 호위하며 자동 사격·폭격하는 전술 드론 3기 상시 전개!',mods:{escortDrones:3,droneDmgMult:2.2}}
          ]
        },
        {
          id:'sg_mark_breach',name:'협동 표적 파쇄',
          summary:'승무원이 맞힌 적에게 샷건 명중 시 ×3.0 공명 치명타 폭발!',
          mods:{vanguardCritMult:3.0,vanguardBlast:true},
          finals:[
            {id:'sg_sync_arc',name:'협동 전격 링크',summary:'승무원/드론 사격마다 플레이어에서 협동 전격 광선 동시 발사!',mods:{syncBeam:true,crewDmgMult:2.2}},
            {id:'sg_bunker_truck',name:'이동 벙커 장갑차',summary:'최대 체력 +30 · 초당 재생 +1.0 · 7초마다 자동 에너지 방벽 전개!',mods:{fortressHp:30,fortressRegen:1.0,fortressShieldEvery:7}}
          ]
        }
      ]
    }
  ];

  const CHAINSAW_TREE=[
    {
      id:'cs_colossus',name:'거신 대검 톱날',icon:'◔',color:'#ff9e64',
      summary:'전기톱 공격 범위 ×1.38 · 휘두름 각도 ×1.28 · 근접 피해 +30%!',
      tradeoff:'공격 속도 −12% / 초대형 광역 절단 특화',
      mods:{csReachMult:1.38,csArcMult:1.28,damageMult:1.30,rateMult:.88},
      branches:[
        {
          id:'cs_worldsplitter',name:'지평선 대절단',
          summary:'공격 범위 ×1.65 · 매 2타마다 전방 초장거리 검기 파동(범위 ×1.8) 발사!',
          mods:{csReachMult:1.65,csWaveEvery:2,csWaveMult:1.8,csWaveDmg:1.35},
          finals:[
            {id:'cs_horizon_cleave',name:'천지 가르기',summary:'공격 범위 ×2.0 · 매 타격마다 전방 초광역 충격파 + 보스 피해 +65%!',mods:{csReachMult:2.0,csWaveEvery:1,csWaveMult:2.0,csWaveDmg:1.65,gcBossMult:1.65}},
            {id:'cs_vortex_blade',name:'흡인 대톱날',summary:'절단 시 범위 외곽의 적까지 안쪽으로 끌어당겨 한 번에 분쇄!',mods:{csPull:125,csReachMult:1.8,damageMult:1.55}}
          ]
        },
        {
          id:'cs_cyclone',name:'전방위 회전 절단기',
          summary:'모든 휘두름이 360° 전방위 원형 절단으로 변형! 이동속도 +18%!',
          mods:{csFull360:true,moveBonus:.18,rateMult:1.05},
          finals:[
            {id:'cs_blender_storm',name:'폭풍 분쇄기',summary:'360° 회전 절단 속도 +45% · 3타마다 주변 반경 210 대폭발 충격파!',mods:{csFull360:true,rateMult:1.45,csNovaEvery:3,csNovaRadius:210,csNovaDmg:2.2}},
            {id:'cs_orbital_saws',name:'위성 톱날 회전진',summary:'차량 주위를 고속 공전하는 회전 톱날 6개 상시 전개 + 범위 ×1.5!',mods:{csFull360:true,csReachMult:1.5,csOrbitSaws:6}}
          ]
        }
      ]
    },
    {
      id:'cs_vampire',name:'혈전 도살 전기톱',icon:'❖',color:'#f06c7a',
      summary:'5처치마다 체력 1 흡혈 · 잃은 체력 1%당 피해 +1.4% · 공격 속도 +15%!',
      tradeoff:'근접 혈전·흡혈 생존 특화',
      mods:{leechKills:5,missingHpDmg:1.4,rateMult:1.15},
      branches:[
        {
          id:'cs_butcher',name:'핏빛 광전사',
          summary:'처치 시 4.5초간 광폭 스택(+4.5% 공속·피해, 최대 30중첩) + 처치 시 혈액 폭발!',
          mods:{frenzyCap:30,frenzyPerStack:.045,bloodNova:true},
          finals:[
            {id:'cs_blood_frenzy',name:'무한 혈광폭 톱',summary:'광폭 최대치 50중첩 + 18중첩 이상 시 차량 주변 혈류 톱날 상시 전개!',mods:{frenzyCap:50,bloodSaw:true}},
            {id:'cs_crimson_reaper',name:'도살 처형 톱',summary:'체력 42% 이하 일반·엘리트 적 즉사 처형 + 반경 160 거대 핏빛 폭발!',mods:{reaperThreshold:.42,bloodNovaRadius:160}}
          ]
        },
        {
          id:'cs_blood_aegis',name:'혈갑 보호막 코어',
          summary:'만피 흡혈 시 초과 보호막(최대 체력 100%) 충전 · 보호막 보유 시 피해 +65%!',
          mods:{overShield:true,shieldDmgBonus:.65,leechKills:4},
          finals:[
            {id:'cs_aegis_burst',name:'혈갑 반격 폭주',summary:'피격되거나 보호막이 가득 찰 때마다 반경 220 초대형 반격 폭발!',mods:{shieldBurst:true,shieldBurstDmg:3.8,shieldBurstRadius:220}},
            {id:'cs_immortal_saw',name:'불멸의 도살기',summary:'치명 피해 시 1회 무적 부활 + 18초마다 보호막 자동 충전 + 공속 +35%!',mods:{undyingRevive:true,autoShieldEvery:18,shieldRateBonus:.35}}
          ]
        }
      ]
    },
    {
      id:'cs_rammer',name:'돌격 파쇄 전기톱',icon:'⟁',color:'#e8a85c',
      summary:'부스터 쿨타임 −45% · 돌진 충돌 피해 ×4.5 · 돌진 중 완전 무적 + 종료 시 충격파!',
      tradeoff:'차체 돌진 + 근접 절단 연계 특화',
      mods:{dashCdMult:.55,ramMult:4.5,dashFireTrail:true,dashEndNova:true,dashNovaRadius:150,dashNovaDmg:2.6},
      branches:[
        {
          id:'cs_juggernaut',name:'공성 흡혈 쇄도',
          summary:'돌진 중 연쇄 지진 충격파 · 돌진 처치 시 체력 +0.8 흡혈 · 충돌 피해 ×6!',
          mods:{ramQuakes:true,ramHeal:.8,ramMult:6.0},
          finals:[
            {id:'cs_titan_charge',name:'타이탄 불멸 쇄도',summary:'돌진 1회에 3처치 시 부스터 즉시 초기화 + 보스 충돌 피해 ×3.5!',mods:{ramResetKills:3,bossRamMult:3.5,ramMult:8.0,dashNovaRadius:200,dashNovaDmg:4.0}},
            {id:'cs_nitro_saw',name:'니트로 광속 절단',summary:'돌진 후 3.5초간 전기톱 공속 +90% · 공격 범위 +45% · 이동속도 +30%!',mods:{nitroSeconds:3.5,nitroRate:.90,csNitroReach:.45,moveBonus:.30}}
          ]
        },
        {
          id:'cs_drift_cleave',name:'드리프트 회전참',
          summary:'돌진하는 동안 자동으로 주변 360° 초고속 전기톱 절단 연쇄 발동!',
          mods:{csDashSpin:true,dashMines:4},
          finals:[
            {id:'cs_carpet_saw',name:'폭파 드리프트',summary:'돌진 궤적에 시한 폭탄 6개 매설 + 폭발 피해 +90%!',mods:{dashMines:6,blastMult:1.90}},
            {id:'cs_siphon_rush',name:'혈류 무한 돌진',summary:'돌진 처치마다 체력 +1.2 흡혈 + 돌진 쿨타임 −60%!',mods:{ramHeal:1.2,dashCdMult:.40,ramMult:7.0}}
          ]
        }
      ]
    },
    {
      id:'cs_inferno',name:'용암 화염 전기톱',icon:'♨',color:'#ff7842',
      summary:'모든 절단에 강력한 화상 부여 + 화상 적 직격 피해 +55% + 공격 범위 +18%!',
      tradeoff:'화염 지속 피해·연쇄 폭쇄 특화',
      mods:{sgDragon:true,sgBurnField:true,sgBurnDirectMult:.55,csReachMult:1.18},
      branches:[
        {
          id:'cs_hellfire',name:'지옥불 톱날파',
          summary:'화상 적 직격 피해 +85% · 절단마다 전방 용암 불장판 생성!',
          mods:{sgBurnDirectMult:.85,sgNapalmDur:3.8,blastMult:1.4},
          finals:[
            {id:'cs_solar_cleave',name:'태양열 연쇄폭쇄',summary:'화상 적 처치 시 주변 화상 적 전원 연쇄 폭발!',mods:{solarDetonate:true,sgBurnDirectMult:1.1}},
            {id:'cs_magma_trail',name:'용암 추진 차체',summary:'이동 경로에 지속 용암 장판 + 이동속도 +25% + 범위 +35%!',mods:{magmaTrail:true,moveBonus:.25,csReachMult:1.35}}
          ]
        },
        {
          id:'cs_volcano',name:'열충격 폭연 톱',
          summary:'절단 명중 시 35% 확률로 반경 115 열폭풍 폭발 + 강력 넉백!',
          mods:{sgFireBlastChance:.35,sgFireBlastRadius:115,sgFireBlastDmg:1.3},
          finals:[
            {id:'cs_volcano_core',name:'활화산 절단 코어',summary:'3타마다 사방 360° 16발 화염 유성 분출!',mods:{sgVolcanoEvery:3,sgVolcanoCount:16}},
            {id:'cs_cinder_aura',name:'잿불 화염 영역',summary:'차량 주변 상시 화염 오라 전개 + 공격 속도 +30%!',mods:{tempestAura:true,tempestRadius:170,rateMult:1.30}}
          ]
        }
      ]
    },
    {
      id:'cs_cryo',name:'절대영도 빙결 톱',icon:'❄',color:'#7de6ff',
      summary:'모든 절단이 적을 강력 감속 + 냉기 적 피해 +65% + 처치 시 얼음 파편 6발!',
      tradeoff:'빙결 제어·연쇄 쇄빙 특화',
      mods:{sgCryo:true,sgChillDirectMult:.65,sgCryoShards:6,csReachMult:1.15},
      branches:[
        {
          id:'cs_ice_shatter',name:'빙하 대파쇄',
          summary:'냉기 적 처치 시 반경 150 절대영도 폭발 + 얼음 파편 12발 폭산!',
          mods:{sgCryoNova:150,sgCryoShards:12,sgChillDirectMult:.95},
          finals:[
            {id:'cs_avalanche',name:'눈사태 연쇄폭쇄',summary:'얼음 파편이 적을 얼리며 처치 시 무한 연쇄 쇄빙 폭발!',mods:{sgAvalanche:true,sgCryoNova:180}},
            {id:'cs_permafrost',name:'영구 동토대',summary:'절단 시 전방 4초 빙결 장판 생성 · 빙결 적 치명타 +35%p!',mods:{sgCryoField:true,sgCryoCrit:.35}}
          ]
        },
        {
          id:'cs_frost_tempest',name:'서리 폭풍 톱날',
          summary:'차량 반경 220 상시 감속(−38%) + 공격 속도 +28%!',
          mods:{chronoAuraRadius:220,chronoAuraSlow:.38,rateMult:1.28},
          finals:[
            {id:'cs_zero_ring',name:'절대영도 충격환',summary:'2타마다 전방 빙결 충격파 + 범위 ×1.45!',mods:{csWaveEvery:2,csWaveMult:1.55,csWaveDmg:1.5,csReachMult:1.45}},
            {id:'cs_frozen_exec',name:'빙결 처형톱',summary:'냉기 걸린 체력 40% 이하 적 즉시 분쇄 처형 + 빙결 폭발!',mods:{reaperThreshold:.40,sgCryoNova:165}}
          ]
        }
      ]
    },
    {
      id:'cs_tesla',name:'테슬라 뇌전 전기톱',icon:'⚡',color:'#c59bff',
      summary:'절단 명중 시 적들 사이로 고압 전기 사슬(최대 4명) 자동 연쇄 + 감전 부여!',
      tradeoff:'다중 전격 연쇄·낙뢰 특화',
      mods:{sgTeslaChain:4,sgTeslaDmg:.68,rateMult:1.12},
      branches:[
        {
          id:'cs_chain_web',name:'고압 전기그물',
          summary:'전격 연쇄 7명 확장 · 감전 적 직격 피해 +70%!',
          mods:{sgTeslaChain:7,sgShockDirectMult:.70,sgTeslaDmg:.88},
          finals:[
            {id:'cs_thunder_cleave',name:'뇌우 참격',summary:'절단 명중마다 하늘에서 수직 벼락 3발 낙하!',mods:{sgThunderDrop:3,sgThunderDmg:1.65}},
            {id:'cs_emp_overload',name:'EMP 과부하 방전',summary:'2타마다 차량 주변 반경 220 초대형 EMP 감전 폭발!',mods:{sgEmpEvery:2,sgEmpRadius:220,sgEmpDmg:2.9}}
          ]
        },
        {
          id:'cs_storm_engine',name:'폭풍 피뢰 엔진',
          summary:'주변 상태이상 적에게 1.0초마다 자동 낙뢰·원소 폭풍 낙하!',
          mods:{autoStormEvery:1.0,autoStormDmg:2.1,ailmentDurMult:1.4},
          finals:[
            {id:'cs_tempest_domain',name:'영구 뇌전 영역',summary:'차량 주위 상시 원소 오라 + 공격 범위 ×1.35!',mods:{tempestAura:true,tempestRadius:165,csReachMult:1.35}},
            {id:'cs_arc_slash',name:'플라즈마 아크 참격',summary:'매 절단마다 전방 3갈래 관통 번개 광선 동시 방출!',mods:{sgArcBeams:3,sgRailDmg:1.75}}
          ]
        }
      ]
    },
    {
      id:'cs_saw_chassis',name:'[차체] 회전 톱날 궤도차',icon:'⚙',color:'#f2995a',
      summary:'차체 좌우 대형 원형 톱날 4기 상시 공전(반경 150 · 피해 135%) · 차체 이속 +15%!',
      tradeoff:'차체 부착 회전 톱날·철구 분쇄 특화',
      mods:{hullOrbitSaws:4,hullOrbitRadius:150,hullOrbitDmg:1.35,moveBonus:.15},
      branches:[
        {
          id:'cs_twin_wheel_saws',name:'쌍열 톱바퀴 궤도차',
          summary:'차체 공전 톱날 8기 확장(반경 175 · 피해 175%) + 주행 중 바닥 회전 톱날 자동 투하!',
          mods:{hullOrbitSaws:8,hullOrbitRadius:175,hullOrbitDmg:1.75,mineEvery:.75,mineMax:12,mineRadius:110},
          finals:[
            {id:'cs_buzzsaw_storm',name:'전기톱 폭풍 장갑차',summary:'2.4초마다 차체에서 8방향 대형 관통 원형 톱날 사출 + 공전 반경 210 확장!',mods:{hullSawThrowEvery:2.4,hullSawThrowCount:8,hullOrbitRadius:210}},
            {id:'cs_shredder_rig',name:'고철 파쇄 궤도전차',summary:'공전 톱날 명중 시 방어 파쇄 + 처치마다 반경 135 고철 파편 폭발!',mods:{hullSawShred:true,hullSawBurst:135,hullOrbitDmg:2.25}}
          ]
        },
        {
          id:'cs_wrecking_rig',name:'철구 공성 장갑차',
          summary:'차체 후방 쇠사슬 초대형 철구 2개 전개! 이동·선회 시 주변 적 강타 압사(피해 260%)!',
          mods:{hullWreckBalls:2,hullWreckDmg:2.6,hullWreckRadius:135},
          finals:[
            {id:'cs_meteor_ball',name:'화염 철구 전차',summary:'초대형 철구 4개로 증설 + 타격마다 반경 145 화염 폭발 + 용암 불장판 생성!',mods:{hullWreckBalls:4,hullWreckFire:145,hullWreckDmg:3.2}},
            {id:'cs_gravity_ball',name:'중력 철구 공성차',summary:'철구가 주변 적을 안쪽으로 끌어모아 압사 + 보스 철구·충돌 피해 ×2.5!',mods:{hullWreckPull:165,bossRamMult:2.5,hullWreckDmg:3.4}}
          ]
        }
      ]
    },
    {
      id:'cs_rail_chassis',name:'[차체] 전자기 레일 장갑차',icon:'⌘',color:'#80d8ff',
      summary:'차체 반경 230 전자기 감속장(−35%) + 0.55초마다 차체에서 적 3명에게 자동 고압 방전(145%)!',
      tradeoff:'차체 전자기장·자동 방전·워프 특화',
      mods:{chronoAuraRadius:230,chronoAuraSlow:.35,hullArcEvery:.55,hullArcCount:3,hullArcDmg:1.45},
      branches:[
        {
          id:'cs_magnet_chassis',name:'자기장 흡인 장갑차',
          summary:'차체가 반경 250 내 적을 끌어당기며 2.2초마다 반경 200 자기장 EMP 폭발(240%)!',
          mods:{hullMagnetRadius:250,hullEmpEvery:2.2,hullEmpRadius:200,hullEmpDmg:2.4},
          finals:[
            {id:'cs_blackhole_rig',name:'특이점 중력 장갑차',summary:'돌진 종료 시 3초간 적을 빨아들이고 대폭발하는 미니 블랙홀 차체 코어 투하!',mods:{hullBlackholeDash:true,hullEmpRadius:235,hullEmpDmg:3.1}},
            {id:'cs_rail_emp_rig',name:'과부하 EMP 전차',summary:'EMP 반경 265 · 피해 360% + 범위 적 1.5초 완전 마비 + 돌진 쿨 −45%!',mods:{hullEmpRadius:265,hullEmpDmg:3.6,hullEmpStun:1.5,dashCdMult:.55}}
          ]
        },
        {
          id:'cs_warp_chassis',name:'워프 부스터 장갑차',
          summary:'돌진 쿨 −45% · 돌진 출발지·도착지 양쪽에서 반경 175 시공 전격 폭발(260%)!',
          mods:{dashCdMult:.55,hullWarpBlast:175,hullWarpDmg:2.6},
          finals:[
            {id:'cs_blink_rig',name:'연속 점멸 전차',summary:'돌진 후 2.8초간 차체 이속 +45% · 전기톱 공속 +55% · 4.2초마다 정지장 전개!',mods:{nitroSeconds:2.8,nitroRate:.55,moveBonus:.35,stasisEvery:4.2,stasisDur:2.0}},
            {id:'cs_prism_hull',name:'프리즘 방전 전차',summary:'차체 주변 4방향 회전 플라즈마 레이저 날개 상시 전개(접근 적 연속 관통 절단)!',mods:{hullLaserWings:4,hullLaserRadius:185,hullLaserDmg:1.75}}
          ]
        }
      ]
    },
    {
      id:'cs_squad',name:'선봉 지휘 전기톱',icon:'♛',color:'#9fb8ff',
      summary:'뒷좌석 승무원 공속 ×1.9 · 피해 ×1.6 · 전기톱 명중 시 승무원 집중 화력 지원!',
      tradeoff:'근접 선봉 + 승무원 협공 극대화',
      mods:{crewRateMult:1.9,crewDmgMult:1.6,hitCrewCd:.08},
      branches:[
        {
          id:'cs_vanguard_squad',name:'돌입 편대 지휘',
          summary:'전기톱 명중마다 승무원 쿨타임 대폭 단축 + 승무원 공속 ×2.3 · 피해 ×1.9!',
          mods:{hitCrewCd:.16,crewRateMult:2.3,crewDmgMult:1.9},
          finals:[
            {id:'cs_grand_salvo',name:'전원 일제 포화',summary:'4.2초마다 모든 승무원이 3.2배 피해 과충전 일제 포화 동시 발사!',mods:{grandSalvoEvery:4.2,grandSalvoMult:3.2}},
            {id:'cs_warhorn_charge',name:'선봉 돌격 호령',summary:'승무원 공속 ×2.8 · 피해 ×2.4 · 6초마다 돌격 호령(3.5초간 전기톱 공속 +45% · 절단 범위 +35%)!',mods:{crewRateMult:2.8,crewDmgMult:2.4,warhornEvery:6.0,nitroRate:.45,csNitroReach:.35}}
          ]
        },
        {
          id:'cs_fortress_lead',name:'이동 요새 선봉',
          summary:'승무원이 맞힌 적을 전기톱으로 베면 ×3.0 공명 치명타 폭발!',
          mods:{vanguardCritMult:3.0,vanguardBlast:true},
          finals:[
            {id:'cs_sync_beam',name:'협동 전격 링크',summary:'승무원 사격마다 플레이어에서 협동 전격 광선 동시 발사 · 승무원 피해 ×2.3!',mods:{syncBeam:true,crewDmgMult:2.3}},
            {id:'cs_mobile_fort',name:'불침 이동 요새',summary:'최대 체력 +35 · 초당 체력 재생 +1.2 · 7초마다 자동 에너지 방벽!',mods:{fortressHp:35,fortressRegen:1.2,fortressShieldEvery:7}}
          ]
        }
      ]
    },
    {
      id:'cs_fortress_hull',name:'[차체] 철갑 공성 장갑차',icon:'⛨',color:'#89c9e8',
      summary:'차체 최대 체력 +45 · 받는 피해 −25% · 차체 주변(120) 가시 장갑이 접촉 적을 자동 분쇄(초당 140%)!',
      tradeoff:'무기 대신 장갑차 본체 방어·반격 극대화',
      mods:{fortressHp:45,hullReduction:.25,hullGrindRadius:120,hullGrindDmg:1.4},
      branches:[
        {
          id:'cs_thorn_fortress',name:'가시 철조망 요새',
          summary:'피격 시 반경 195 강철 가시 반격 폭발(260%) + 차체 자동 분쇄 범위 165 · 피해 220%!',
          mods:{thornBurstRadius:195,thornBurstDmg:2.6,hullGrindRadius:165,hullGrindDmg:2.2},
          finals:[
            {id:'cs_iron_maiden',name:'강철 처녀 장갑차',summary:'받는 피해 −40% · 초당 체력 +2.0 재생 · 가시 분쇄/피격 시 체력 +0.8 역흡혈!',mods:{hullReduction:.40,fortressRegen:2.0,hullGrindLeech:.8,thornLeech:1.5}},
            {id:'cs_spike_nova',name:'전방위 강철 파쇄차',summary:'3초마다 차체에서 16방향 관통 강철 가시 발사 + 반경 210 차체 충격파!',mods:{hullSpikeEvery:3.0,hullSpikeCount:16,hullSpikeDmg:1.8}}
          ]
        },
        {
          id:'cs_aegis_hull',name:'에너지 방벽 장갑차',
          summary:'6초마다 최대 체력 35% 에너지 방벽 충전 · 방벽 유지 중 이속 +25% · 주변 적 감속 −45%!',
          mods:{hullAegisEvery:6.0,hullAegisPct:.35,hullAegisMove:.25,chronoAuraRadius:205,chronoAuraSlow:.45},
          finals:[
            {id:'cs_juggernaut_citadel',name:'불침 중장갑 요새',summary:'최대 체력 +90 · 방벽 피격·재충전마다 반경 230 초대형 방어 폭발(380%)!',mods:{fortressHp:90,shieldBurst:true,shieldBurstRadius:230,shieldBurstDmg:3.8}},
            {id:'cs_overdrive_hull',name:'과충전 장갑 전차',summary:'방벽 보유 중 전기톱 공속 +45% · 차체 충돌 피해 ×5.5!',mods:{shieldRateBonus:.45,ramMult:5.5,shieldDmgBonus:.45}}
          ]
        }
      ]
    },
    {
      id:'cs_bulldozer_hull',name:'[차체] 무한궤도 불도저',icon:'⟐',color:'#f0ad52',
      summary:'차체 이속 +24% · 부스터 쿨 −35% · 주행만 해도 전방 좀비를 짓밟아 압사(절단 피해 180%)!',
      tradeoff:'차체 기동·상시 주행 로드킬 극대화',
      mods:{moveBonus:.24,dashCdMult:.65,driveRoadkill:true,driveRoadkillDmg:1.8,ramMult:3.2},
      branches:[
        {
          id:'cs_grinder_bumper',name:'전방 회전 분쇄 롤러',
          summary:'차체 정면 강철 분쇄 롤러 장착! 주행 압사 피해 ×2.5 · 로드킬 처치 시 체력 +0.6 흡혈!',
          mods:{driveRoadkillDmg:3.6,driveRoadkillHeal:.6,ramMult:5.0},
          finals:[
            {id:'cs_meat_grinder',name:'도로 분쇄기 탱크',summary:'주행/돌진 로드킬마다 이속 가속(최대 +55%) + 반경 155 압사 충격파 연쇄!',mods:{roadkillSpeedCap:.55,driveRoadkillNova:155}},
            {id:'cs_boss_crusher',name:'공성 파쇄 전차',summary:'보스·엘리트 차체 충돌 피해 ×4.5 + 돌진 종료 시 반경 225 초대형 지진 폭발(420%)!',mods:{bossRamMult:4.5,ramMult:7.5,dashEndNova:true,dashNovaRadius:225,dashNovaDmg:4.2}}
          ]
        },
        {
          id:'cs_nitro_chassis',name:'트윈 터보 배기 차체',
          summary:'주행 중 뒤로 작열 화염 궤적 상시 생성 + 부스터 지속 +50% + 부스터 중 완전 무적!',
          mods:{driveFireTrail:true,dashDurMult:1.5,dashFireTrail:true},
          finals:[
            {id:'cs_hell_racer',name:'지옥불 폭주 전차',summary:'주행 화염 궤적 폭 2배 · 화상 적 로드킬 시 반경 145 연쇄 화염 폭발!',mods:{driveFireWide:true,driveFireRoadkill:145,moveBonus:.38}},
            {id:'cs_turbo_drift',name:'터보 드리프트 탱크',summary:'부스터 쿨 −55% · 돌진할 때마다 사방 화염 유탄 4발 + 360° 차체 충격파!',mods:{dashCdMult:.45,dashGrenades:4,dashEndNova:true,dashNovaRadius:175,dashNovaDmg:3.0}}
          ]
        }
      ]
    }
  ];

  const PISTOL_DRONE_KEYS=[
    {
      id:'ps_carrier_mothership',name:'[드론] 프로토스 고물 모선',icon:'❖',color:'#7ce8ff',
      tradeoff:'특수 캐리어 지휘선 전개 · 전 드론 화력·광선 특화',
      summary:'차체 상공에 [캐리어 지휘선] 상시 전개 · 전 드론 화력 +35% · 공속 +25% · 권총 명중 시 집중 포화!',
      mods:{ksCarrierShip:true,ksDroneDmg:.35,ksDroneRate:.25,ksDroneSpeed:.18},
      branches:[
        {
          id:'ps_armada_cmd',name:'아르마다 편대장',
          summary:'전 드론 화력 +65% · 지휘선이 2.5초마다 황금 요격기 3기 자동 사출!',
          mods:{ksDroneDmg:.65,ksDroneRate:.40,ksAutoLaunchEvery:2.5,ksAutoLaunchCount:3},
          finals:[
            {id:'ps_gantrithor',name:'황금 모선 [간트리서]',summary:'초대형 황금 모선 각성 · 전 드론 트윈 플라즈마 광선화 · 3초마다 화면 전역 궤도 레이저 폭격!',mods:{ksMothershipMax:true,ksDroneTwin:true,ksDroneDmg:1.10,ksOrbitalBarrageEvery:3.0,ksOrbitalCount:5}},
            {id:'ps_kamikaze_hive',name:'자폭 벌집 모선',summary:'1.8초마다 폭죽 자폭 드론 2기 무한 사출 + 모든 드론 폭발 반경 +65% · 처치 연쇄 폭발!',mods:{ksKamikazeEvery:1.8,ksKamikazeCount:2,ksDroneSplash:.65,ksDroneCritBlast:true}}
          ]
        },
        {
          id:'ps_orbital_net',name:'궤도 전술 관제탑',
          summary:'전 드론 치확 +25%p · 관통 +2 · 지휘선이 보스·엘리트에게 초장거리 레일 빔 연사!',
          mods:{ksDroneCrit:.25,ksDronePierce:2,ksCarrierSniper:true,ksDroneDmg:.55},
          finals:[
            {id:'ps_ion_satellites',name:'이온 캐논 위성망',summary:'3.6초마다 하늘에서 거대 이온 캐논 광선 3줄기 낙하(피해 380%) + 전 드론 화력 ×1.8!',mods:{ksIonEvery:3.6,ksIonCount:3,ksIonDmg:3.8,ksDroneDmg:1.20}},
            {id:'ps_prism_relay',name:'프리즘 굴절 중계망',summary:'전 드론 명중 시 사방 관통 프리즘 파편 4발 사출 + 전 드론 공속 +65%!',mods:{ksDronePrism:4,ksDroneRate:.85,ksDroneCrit:.35}}
          ]
        }
      ]
    },
    {
      id:'ps_drone_hive',name:'[드론] 마개조 벌집 드론차',icon:'⬢',color:'#ffd670',
      tradeoff:'차체 드론 발사탑 · 원소/폭주 드론 군단 특화',
      summary:'차체 지붕에 회전 드론 발사탑 장착 · 3.5초마다 특수 전투 드론 2기 자동 출격 · 전 드론 비행속도 +35%!',
      mods:{ksHiveRoof:true,ksHiveSpawnEvery:3.5,ksHiveSpawnCount:2,ksDroneSpeed:.35,ksDroneDmg:.25},
      branches:[
        {
          id:'ps_elem_swarm',name:'원소 융합 드론 편대',
          summary:'모든 드론 공격에 화상·냉기·감전 순환 부여 + 원소 적 대상 드론 피해 +85%!',
          mods:{ksDroneElemCycle:true,ksDroneElemBonus:.85,ksDroneRate:.35},
          finals:[
            {id:'ps_storm_legion',name:'폭풍 원소 드론 군단',summary:'전 드론 공격 시 35% 확률로 낙뢰·화염기둥·냉기폭발 동시 발동 + 드론 연사 +65%!',mods:{ksDroneStormChance:.35,ksDroneRate:.90,ksDroneDmg:.85}},
            {id:'ps_singularity_hive',name:'중력 특이점 드론핵',summary:'4.5초마다 적 무리를 한 점으로 끌어모으는 블랙홀 생성 후 전 드론 집중 폭격!',mods:{ksDroneVortexEvery:4.5,ksDroneVortexRadius:185,ksDroneDmg:1.05}}
          ]
        },
        {
          id:'ps_turbo_hangar',name:'과부하 터보 격납고',
          summary:'재장전·부스터 돌진 시 전 드론 3초간 공속 ×2.2 광폭화 + 임시 요격기 4기 즉시 출격!',
          mods:{ksDroneDashOverdrive:3.0,ksDroneDashSpawn:4,ksDroneRate:.45},
          finals:[
            {id:'ps_infinite_sortie',name:'무한 출격 오버드라이브',summary:'부스터 쿨 −45% · 돌진할 때마다 드론 전원 240% 자폭 충격파 투하 + 보호막 +25!',mods:{dashCdMult:.55,ksDroneDashBomb:2.4,ksDroneDashShield:25,ksDroneDmg:.95}},
            {id:'ps_blade_tempest',name:'초고속 톱날 드론 폭풍',summary:'차체 주변을 초고속 공전하는 대형 회전 칼날 드론 6기 상시 전개 + 전 드론 치명타 피해 +120%!',mods:{ksBladeSwarm:6,ksDroneCrit:.22,ksDroneCritDmg:1.20}}
          ]
        }
      ]
    }
  ];

  const PISTOL_TREE=[...TREE,...PISTOL_DRONE_KEYS];
  const BY_ID=Object.fromEntries([...TREE,...SHOTGUN_TREE,...CHAINSAW_TREE,...PISTOL_DRONE_KEYS].map(k=>[k.id,k]));
  const treeFor=weapon=>weapon==='shotgun'?SHOTGUN_TREE:weapon==='chainsaw'?CHAINSAW_TREE:weapon==='pistol'?PISTOL_TREE:TREE;
  const escape=text=>String(text??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

  function freshState(){
    return {
      baseId:null,tier2Id:null,tier3Id:null,
      heat:0,overheated:false,coolAt:0,
      frenzy:0,frenzyUntil:0,
      shield:0,shieldMax:0,reviveUsed:false,
      hunterTarget:null,hunterStacks:0,
      orbitals:[],mines:[],echoes:[],
      timers:{orbital:0,storm:0,salvo:0,shield:0,mine:0,stasis:0,reflex:0,fusion:0,aura:0,fortress:0,saw:0},
      shotCount:0,killCount:0,returnCharge:0,nitroUntil:0,stasisUntil:0
    };
  }

  function variantAccent(baseId,variantId,baseColor){
    if(variantId==='cryo_throttle'||variantId==='frost_vent')return '#7be3ff';
    if(variantId==='gg_gravity'||variantId==='gravity_mines')return '#c19bff';
    if(variantId==='gg_nuke'||variantId==='nuke_warhead'||variantId==='solar_flare')return '#ff6448';
    if(variantId==='martyr_shell'||variantId==='aegis_burst'||variantId==='undying_engine')return '#ffb36b';
    if(variantId==='boomerang_orbit'||variantId==='sawblade_orbit')return '#98f5ff';
    if(variantId==='stasis_field'||variantId==='void_collapse')return '#9ec4ff';
    return baseColor||'#f3b553';
  }

  // Distinct illustrated tactical hardware SVG for each of the 9 Key Parts, visibly evolving T1 -> T2 -> T3!
  function art(baseId,tier=1,variantId=null){
    const base=BY_ID[baseId],col=variantAccent(baseId,variantId,base?.color||'#f3b553');
    const t2=tier>=2,t3=tier>=3;
    const halo=t3?`<circle cx="32" cy="32" r="27" fill="none" stroke="${col}" stroke-width="1.3" stroke-dasharray="5 3" opacity=".82"/><circle cx="32" cy="32" r="21" fill="${col}" opacity=".16"/>`
      :t2?`<circle cx="32" cy="32" r="24" fill="${col}" opacity=".12"/>`:'';
    let body='';
    switch(baseId){
      case 'overheat': // Thermal plasma core + cooling fins (cryo branch shifts to frost-blue tubes; T3 adds corona rings)
        body=`<rect x="18" y="14" width="28" height="36" rx="6" fill="#232a36" stroke="#8595aa" stroke-width="1.8"/>
          <path d="M12 20h6M12 27h6M12 34h6M12 41h6M46 20h6M46 27h6M46 34h6M46 41h6" stroke="${t2?col:'#a4b3c4'}" stroke-width="2.6" stroke-linecap="round"/>
          <rect x="24" y="19" width="16" height="26" rx="4" fill="#131923" stroke="${col}" stroke-width="1.6"/>
          <circle cx="32" cy="32" r="${t3?8.5:t2?7:5.5}" fill="${col}"/>
          <circle cx="32" cy="32" r="3" fill="#fff7dc"/>
          ${t2?`<path d="M23 14v-5h18v5M23 50v5h18v-5" fill="#2d3847" stroke="${col}" stroke-width="1.5"/>`:''}
          ${t3?`<path d="M8 32c5-14 43-14 48 0M8 32c5 14 43 14 48 0" fill="none" stroke="${col}" stroke-width="1.6" opacity=".85"/>`:''}`;
        break;
      case 'grenade_gun': // Heavy rotary grenade launcher drum + wide mortar muzzle (T2 cluster pods/siege shroud, T3 nuke/gravity/autocannon)
        body=`<rect x="8" y="25" width="38" height="14" rx="3" fill="#273140" stroke="#8d9db0" stroke-width="1.8"/>
          <rect x="44" y="22" width="12" height="20" rx="2.5" fill="#1b2330" stroke="${col}" stroke-width="2"/>
          <circle cx="24" cy="38" r="${t2?11:9}" fill="#1a212c" stroke="${col}" stroke-width="1.8"/>
          <circle cx="24" cy="38" r="3.2" fill="${col}"/>
          <circle cx="19" cy="35" r="2" fill="#ffd9a8"/><circle cx="29" cy="35" r="2" fill="#ffd9a8"/><circle cx="24" cy="43.5" r="2" fill="#ffd9a8"/>
          ${t2?`<path d="M12 21h30l4 4H12z" fill="#323f52" stroke="${col}" stroke-width="1.4"/>`:''}
          ${t3?`<circle cx="51" cy="32" r="4.2" fill="${col}"/><circle cx="51" cy="32" r="2" fill="#fff5d4"/><path d="M44 16l10 3M44 48l10-3" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`:''}`;
        break;
      case 'rammer': // Spiked siege bulldozer ram + rear nitro thrusters
        body=`<path d="M14 18h20l14 14-14 14H14l5-14z" fill="#28313e" stroke="#96a6b8" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M36 14l16 18-16 18 6-18z" fill="${col}" stroke="#141820" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M46 21l9-2M49 32h9M46 43l9 2" stroke="#fff0cc" stroke-width="2.2" stroke-linecap="round"/>
          ${t2?`<rect x="7" y="20" width="10" height="7" rx="2" fill="#18202c" stroke="${col}" stroke-width="1.5"/><rect x="7" y="37" width="10" height="7" rx="2" fill="#18202c" stroke="${col}" stroke-width="1.5"/>`:''}
          ${t3?`<path d="M4 23.5h6M4 40.5h6M32 10l12 10M32 54l12-10" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`:''}`;
        break;
      case 'elemental': // Tri-chamber elemental fusion prism (Fire + Frost + Shock orbs wired into core)
        body=`<polygon points="32,12 50,44 14,44" fill="#1a2430" stroke="${col}" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="32" cy="15" r="${t2?6.2:5.2}" fill="#ff7b47" stroke="#181c24" stroke-width="1.4"/>
          <circle cx="16" cy="43" r="${t2?6.2:5.2}" fill="#6fe6ff" stroke="#181c24" stroke-width="1.4"/>
          <circle cx="48" cy="43" r="${t2?6.2:5.2}" fill="#c68cff" stroke="#181c24" stroke-width="1.4"/>
          <circle cx="32" cy="33" r="${t3?7.5:5}" fill="${col}"/><circle cx="32" cy="33" r="2.6" fill="#ffffff"/>
          ${t2?`<circle cx="32" cy="33" r="14" fill="none" stroke="${col}" stroke-width="1.3" stroke-dasharray="3 3"/>`:''}
          ${t3?`<path d="M32 6v6M9 48l5-3M55 48l-5-3" stroke="#fff3c9" stroke-width="2" stroke-linecap="round"/>`:''}`;
        break;
      case 'commander': // Command radar dish + tactical uplink mast + flanking micro-drones
        body=`<rect x="26" y="35" width="12" height="17" rx="2" fill="#253042" stroke="#8da2bf" stroke-width="1.7"/>
          <path d="M16 20c5 12 27 12 32 0" fill="#1b2535" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M32 28V14" stroke="#dceaff" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="32" cy="13" r="3.8" fill="${col}"/>
          ${t2?`<path d="M10 35l6-3 6 3-6 3zM42 35l6-3 6 3-6 3z" fill="${col}" stroke="#131924" stroke-width="1.2"/>`:''}
          ${t3?`<path d="M22 10c6-5 14-5 20 0M18 15c8-6 20-6 28 0" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/>`:''}`;
        break;
      case 'vampire': // Crimson bio-siphon injector + serrated fangs / blood sawblade halo
        body=`<polygon points="32,10 47,29 32,54 17,29" fill="#26141b" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>
          <polygon points="32,17 40,29 32,45 24,29" fill="${col}"/>
          <polygon points="32,23 36,30 32,38 28,30" fill="#ffe0e5"/>
          ${t2?`<path d="M10 25l8 4-6 9M54 25l-8 4 6 9" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`:''}
          ${t3?`<path d="M32 4l4 6M56 18l-6 4M56 46l-6-4M32 60l-4-6M8 46l6-4M8 18l6 4" stroke="#ff9aa8" stroke-width="2.2" stroke-linecap="round"/>`:''}`;
        break;
      case 'ricochet': // Geometric cyan prism deflector + zigzag ricochet laser path
        body=`<polygon points="32,11 52,32 32,53 12,32" fill="#14262e" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>
          <polyline points="10,16 32,28 52,18 32,40 54,48" fill="none" stroke="#e2fffb" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="32" cy="28" r="3" fill="${col}"/><circle cx="32" cy="40" r="3" fill="${col}"/>
          ${t2?`<polygon points="32,18 44,32 32,46 20,32" fill="none" stroke="${col}" stroke-width="1.5"/>`:''}
          ${t3?`<circle cx="14" cy="18" r="3" fill="${col}"/><circle cx="52" cy="18" r="3" fill="${col}"/><circle cx="52" cy="48" r="3" fill="${col}"/>`:''}`;
        break;
      case 'demolition': // Heavy ordnance C4/HE warhead drum + hazard stripes + cluster pods
        body=`<rect x="17" y="16" width="30" height="34" rx="5" fill="#2a2420" stroke="#a69582" stroke-width="1.8"/>
          <path d="M19 25h26M19 39h26" stroke="${col}" stroke-width="3.5"/>
          <path d="M23 25l4 14M31 25l4 14M39 25l4 14" stroke="#181615" stroke-width="2.4"/>
          <rect x="26" y="10" width="12" height="7" rx="2" fill="${col}"/>
          <circle cx="32" cy="32" r="${t3?6.5:4.5}" fill="${col}" stroke="#191614" stroke-width="1.4"/>
          ${t2?`<circle cx="12" cy="32" r="5" fill="#23201e" stroke="${col}" stroke-width="1.6"/><circle cx="52" cy="32" r="5" fill="#23201e" stroke="${col}" stroke-width="1.6"/>`:''}
          ${t3?`<path d="M12 14l6 6M52 14l-6 6M12 50l6-6M52 50l-6-6" stroke="#ffdf9e" stroke-width="2.2" stroke-linecap="round"/>`:''}`;
        break;
      case 'chrono': // Violet chronometer gyro-ring + quantum hourglass core
        body=`<circle cx="32" cy="32" r="19" fill="#17162b" stroke="${col}" stroke-width="2.2"/>
          <path d="M22 18h20L32 32l10 14H22l10-14z" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="32" cy="32" r="3.4" fill="#ffffff"/>
          ${t2?`<ellipse cx="32" cy="32" rx="26" ry="10" fill="none" stroke="${col}" stroke-width="1.6" transform="rotate(-24 32 32)"/>`:''}
          ${t3?`<ellipse cx="32" cy="32" rx="26" ry="10" fill="none" stroke="#f0d9ff" stroke-width="1.5" transform="rotate(24 32 32)"/>`:''}`;
        break;
      case 'sg_slug':
        body=`<path d="M12 22h24l16 10-16 10H12z" fill="#2c2218" stroke="${col}" stroke-width="2.4"/>
          <path d="M16 26h18l10 6-10 6H16z" fill="${col}" fill-opacity=".45"/>
          ${t2?`<line x1="8" y1="32" x2="58" y2="32" stroke="#fff2be" stroke-width="2.2"/>`:''}
          ${t3?`<circle cx="48" cy="32" r="8" fill="none" stroke="#fff2be" stroke-width="2"/>`:''}`;
        break;
      case 'sg_dragonsbreath':
        body=`<path d="M32 10c10 10 16 18 16 28a16 16 0 1 1-32 0c0-10 6-18 16-28z" fill="#361913" stroke="${col}" stroke-width="2.4"/>
          <path d="M32 22c6 6 9 11 9 16a9 9 0 1 1-18 0c0-5 3-10 9-16z" fill="${col}"/>
          ${t2?`<circle cx="32" cy="39" r="4.5" fill="#fff6c4"/>`:''}
          ${t3?`<path d="M14 20l6 6M50 20l-6 6M32 6v6" stroke="#fff2b0" stroke-width="2.2"/>`:''}`;
        break;
      case 'sg_blunderbuss':
        body=`<path d="M10 26h20l22-12v36L30 38H10z" fill="#2b2419" stroke="${col}" stroke-width="2.4"/>
          <circle cx="44" cy="24" r="3" fill="${col}"/><circle cx="48" cy="32" r="3.4" fill="#fff2be"/><circle cx="44" cy="40" r="3" fill="${col}"/>
          ${t2?`<circle cx="38" cy="32" r="2.6" fill="${col}"/>`:''}
          ${t3?`<path d="M54 14l6-4M56 32h6M54 50l6 4" stroke="#fff2be" stroke-width="2.2"/>`:''}`;
        break;
      case 'sg_flak':
        body=`<polygon points="32,8 38,22 54,18 44,32 54,46 38,42 32,56 26,42 10,46 20,32 10,18 26,22" fill="#301d15" stroke="${col}" stroke-width="2.2"/>
          <circle cx="32" cy="32" r="8" fill="${col}"/>
          ${t2?`<circle cx="32" cy="32" r="4" fill="#fff8d4"/>`:''}
          ${t3?`<circle cx="32" cy="32" r="24" fill="none" stroke="#ffd89c" stroke-width="1.6" stroke-dasharray="4 4"/>`:''}`;
        break;
      case 'sg_tesla':
        body=`<path d="M36 10L18 34h12l-4 20 20-26H34z" fill="${col}" fill-opacity=".35" stroke="${col}" stroke-width="2.4" stroke-linejoin="round"/>
          ${t2?`<circle cx="32" cy="32" r="22" fill="none" stroke="${col}" stroke-width="1.6" stroke-dasharray="6 4"/>`:''}
          ${t3?`<path d="M12 20l8 4M52 44l-8-4M14 46l6-6M50 18l-6 6" stroke="#f0dcff" stroke-width="2"/>`:''}`;
        break;
      case 'sg_cryo':
        body=`<path d="M32 10v44M13 21l38 22M51 21L13 43" stroke="${col}" stroke-width="3" stroke-linecap="round"/>
          <polygon points="32,20 42,26 42,38 32,44 22,38 22,26" fill="#172d3a" stroke="${col}" stroke-width="2"/>
          ${t2?`<circle cx="32" cy="32" r="5" fill="#e6fbff"/>`:''}
          ${t3?`<circle cx="32" cy="32" r="25" fill="none" stroke="#c8f6ff" stroke-width="1.6" stroke-dasharray="5 3"/>`:''}`;
        break;
      case 'sg_recoil':
        body=`<path d="M12 18l22 14-22 14V18zm20 0l22 14-22 14V18z" fill="#301e17" stroke="${col}" stroke-width="2.3" stroke-linejoin="round"/>
          ${t2?`<path d="M18 24l12 8-12 8z" fill="${col}"/>`:''}
          ${t3?`<path d="M38 24l12 8-12 8z" fill="#fff0b8"/>`:''}`;
        break;
      case 'sg_vampire':
        body=`<path d="M32 12l16 20-16 20-16-20z" fill="#32151c" stroke="${col}" stroke-width="2.4"/>
          <path d="M32 20l8 12-8 12-8-12z" fill="${col}"/>
          ${t2?`<circle cx="32" cy="32" r="22" fill="none" stroke="${col}" stroke-width="1.8" stroke-dasharray="5 3"/>`:''}
          ${t3?`<circle cx="32" cy="32" r="4" fill="#ffe4ea"/>`:''}`;
        break;
      case 'sg_squad':
        body=`<path d="M12 42l6-20 14 10 14-10 6 20z" fill="#1d253a" stroke="${col}" stroke-width="2.3" stroke-linejoin="round"/>
          <circle cx="32" cy="18" r="5" fill="${col}"/>
          ${t2?`<circle cx="16" cy="20" r="3.5" fill="${col}"/><circle cx="48" cy="20" r="3.5" fill="${col}"/>`:''}
          ${t3?`<line x1="12" y1="48" x2="52" y2="48" stroke="#dbe8ff" stroke-width="2.6"/>`:''}`;
        break;
      case 'cs_fortress_hull': // Heavy armored steel fortress shield hull + perimeter spikes + energy dome
        body=`<path d="M12 18l20-8 20 8v17c0 12-9 20-20 23-11-3-20-11-20-23z" fill="#1b2938" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M18 22l14-6 14 6v12c0 8-6 14-14 16-8-2-14-8-14-16z" fill="${col}" fill-opacity=".26" stroke="#dff6ff" stroke-width="1.4"/>
          <path d="M24 31h16M32 23v16" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>
          ${t2?`<path d="M7 22l5 2M7 34l5-1M57 22l-5 2M57 34l-5-1" stroke="#ffe7a8" stroke-width="2.2" stroke-linecap="round"/>`:''}
          ${t3?`<circle cx="32" cy="32" r="24" fill="none" stroke="${col}" stroke-width="1.8" stroke-dasharray="6 3"/>`:''}`;
        break;
      case 'cs_bulldozer_hull': // Tracked siege bulldozer chassis + spinning front steel grinder roller + twin turbo flames
        body=`<rect x="12" y="20" width="28" height="24" rx="4" fill="#2c241c" stroke="${col}" stroke-width="2.2"/>
          <rect x="15" y="15" width="22" height="5" rx="2" fill="#52463a" stroke="#d8c6aa" stroke-width="1.2"/>
          <rect x="15" y="44" width="22" height="5" rx="2" fill="#52463a" stroke="#d8c6aa" stroke-width="1.2"/>
          <rect x="42" y="14" width="11" height="36" rx="3" fill="${col}" stroke="#1a1612" stroke-width="1.8"/>
          <path d="M53 19l6-2M53 27l7 0M53 37l7 0M53 45l6 2" stroke="#fff3c9" stroke-width="2.2" stroke-linecap="round"/>
          ${t2?`<path d="M5 25h7M5 39h7" stroke="#ff7a36" stroke-width="3.2" stroke-linecap="round"/>`:''}
          ${t3?`<path d="M2 25l8-3M2 39l8 3M47 10v44" stroke="#fff4b8" stroke-width="2" stroke-linecap="round"/>`:''}`;
        break;
      case 'cs_saw_chassis': // Armored vehicle hull with massive circular buzzsaw wheels + swinging wrecking ball
        body=`<circle cx="32" cy="32" r="17" fill="#29211a" stroke="${col}" stroke-width="2.4"/>
          <path d="M32 9l4 6-4 2-4-2zM55 32l-6 4-2-4 2-4zM32 55l-4-6 4-2 4 2zM9 32l6-4 2 4-2 4zM48 16l-2 7-4-3 3-4zM48 48l-7-2 3-4 4 3zM16 48l2-7 4 3-3 4zM16 16l7 2-3 4-4-3z" fill="${col}"/>
          <circle cx="32" cy="32" r="7.5" fill="#181512" stroke="#ffe7b0" stroke-width="1.8"/>
          <circle cx="32" cy="32" r="3" fill="#fff4cf"/>
          ${t2?`<circle cx="32" cy="32" r="24" fill="none" stroke="${col}" stroke-width="1.5" stroke-dasharray="4 4"/>`:''}
          ${t3?`<circle cx="12" cy="14" r="4.5" fill="${col}" stroke="#fff2cc" stroke-width="1.4"/><circle cx="52" cy="50" r="4.5" fill="${col}" stroke="#fff2cc" stroke-width="1.4"/>`:''}`;
        break;
      case 'cs_rail_chassis': // Twin electromagnetic hull rail coils + plasma laser cross + EMP field ring
        body=`<rect x="19" y="18" width="26" height="28" rx="5" fill="#162230" stroke="${col}" stroke-width="2"/>
          <path d="M11 24h8M11 40h8M45 24h8M45 40h8" stroke="${col}" stroke-width="2.8" stroke-linecap="round"/>
          <circle cx="32" cy="32" r="8" fill="${col}" fill-opacity=".35" stroke="#e4fbff" stroke-width="1.8"/>
          <path d="M29 26l6 5-5 2 5 6" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          ${t2?`<circle cx="32" cy="32" r="22" fill="none" stroke="${col}" stroke-width="1.5" stroke-dasharray="5 3"/>`:''}
          ${t3?`<path d="M32 6v9M32 49v9M6 32h9M49 32h9" stroke="#e0faff" stroke-width="2.4" stroke-linecap="round"/>`:''}`;
        break;
      case 'ps_carrier_mothership': // Protoss golden-cyan Carrier hull + launching Interceptors + halo ring
        body=`<path d="M52 32L38 19H18L11 26l4 6-4 6 7 7h20z" fill="#1c2738" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M48 32L36 22H20l-4 5 3 5-3 5 4 5h16z" fill="${t3?'#ffd670':col}" fill-opacity=".35" stroke="#fff2c8" stroke-width="1.3"/>
          <circle cx="33" cy="32" r="${t3?6.2:4.8}" fill="#ffffff" stroke="${col}" stroke-width="2"/>
          <path d="M18 11l6 3-6 3 2-3zM18 47l6 3-6 3 2-3z" fill="${t3?'#ffd670':'#7ce8ff'}"/>
          ${t2?`<path d="M44 12l7 3-7 3 2-3zM44 46l7 3-7 3 2-3z" fill="#ffd670"/>`:''}
          ${t3?`<circle cx="32" cy="32" r="25" fill="none" stroke="#ffd670" stroke-width="1.6" stroke-dasharray="6 3"/>`:''}`;
        break;
      case 'ps_drone_hive': // Hexagonal honeycomb scrapyard drone launcher turret + orbiting micro-drones
        body=`<polygon points="32,12 49,22 49,42 32,52 15,42 15,22" fill="#231e18" stroke="${col}" stroke-width="2.3" stroke-linejoin="round"/>
          <circle cx="32" cy="24" r="4" fill="#13171f" stroke="${col}" stroke-width="1.5"/>
          <circle cx="24" cy="36" r="4" fill="#13171f" stroke="${col}" stroke-width="1.5"/>
          <circle cx="40" cy="36" r="4" fill="#13171f" stroke="${col}" stroke-width="1.5"/>
          <circle cx="32" cy="24" r="1.8" fill="#7ce8ff"/><circle cx="24" cy="36" r="1.8" fill="#ff9d5c"/><circle cx="40" cy="36" r="1.8" fill="#c79dff"/>
          ${t2?`<circle cx="32" cy="32" r="24" fill="none" stroke="${col}" stroke-width="1.5" stroke-dasharray="4 4"/>`:''}
          ${t3?`<path d="M32 4l3 6-6 0zM32 60l3-6-6 0zM4 32l6-3v6zM60 32l-6-3v6z" fill="#fff2c2"/>`:''}`;
        break;
      default:
        body=`<circle cx="32" cy="32" r="18" fill="#1f2735" stroke="${col}" stroke-width="2.2"/>`;
    }
    return `<svg class="ks-part-svg" viewBox="0 0 64 64" aria-hidden="true">${halo}${body}</svg>`;
  }

  function resolve(state){
    if(!state?.baseId)return null;
    const base=BY_ID[state.baseId];
    if(!base)return null;
    const tier2=state.tier2Id?base.branches.find(b=>b.id===state.tier2Id)||null:null;
    const tier3=tier2&&state.tier3Id?tier2.finals.find(f=>f.id===state.tier3Id)||null:null;
    const tier=tier3?3:tier2?2:1;
    const mods={...base.mods,...(tier2?.mods||{}),...(tier3?.mods||{})};
    const chain=[base.name,...(tier2?[tier2.name]:[]),...(tier3?[tier3.name]:[])];
    const current=tier3||tier2||base;
    const color=variantAccent(base.id,current.id,base.color);
    return {base,tier2,tier3,tier,mods,chain,name:current.name,color,icon:base.icon,art:art(base.id,tier,current.id),summary:current.summary};
  }

  function offer(state,random=Math.random,excludeIds=[],weapon='rifle'){
    if(!state?.baseId){
      const poolSource=treeFor(weapon);
      const exclude=new Set(excludeIds||[]);
      const filtered=poolSource.filter(k=>!exclude.has(k.id));
      const pool=filtered.length>=3?[...filtered]:[...poolSource];
      const picks=[];
      while(picks.length<3&&pool.length){
        picks.push(pool.splice(Math.floor(random()*pool.length),1)[0]);
      }
      return {
        stage:1,
        eyebrow:'1번째 보스 격파 · 오버클럭 키 파츠 개방',
        title:'핵심 키 파츠를 선택하세요',
        subtitle:'3개 중 1개를 고릅니다. 다음 보스 처치마다 2갈래씩 세분화되어 총 6개 파생(최종 4종)으로 진화합니다.',
        choices:picks.map(base=>({
          stage:1,id:base.id,baseId:base.id,name:base.name,icon:base.icon,color:base.color,
          summary:base.summary,tradeoff:base.tradeoff,
          nextPreview:base.branches.map(b=>b.name)
        }))
      };
    }
    const base=BY_ID[state.baseId];
    if(!base)return null;
    if(!state.tier2Id){
      return {
        stage:2,
        eyebrow:`2번째 보스 격파 · ${base.name} 2단계 진화`,
        title:'키 파츠 진화 분기를 선택하세요',
        subtitle:'선택한 분기에 따라 3번째 보스에서 최종 각성 2종 중 하나를 고르게 됩니다.',
        choices:base.branches.map(branch=>({
          stage:2,id:branch.id,baseId:base.id,name:branch.name,icon:base.icon,color:variantAccent(base.id,branch.id,base.color),
          summary:branch.summary,parentName:base.name,
          nextPreview:branch.finals.map(f=>f.name)
        }))
      };
    }
    const tier2=base.branches.find(b=>b.id===state.tier2Id);
    if(!tier2||state.tier3Id)return null;
    return {
      stage:3,
      eyebrow:`3번째 보스 격파 · ${tier2.name} 최종 진화`,
      title:'최종 키 파츠 형태를 완성하세요',
      subtitle:`${base.name} → ${tier2.name} 트리의 최종 진화입니다.`,
      choices:tier2.finals.map(final=>({
        stage:3,id:final.id,baseId:base.id,name:final.name,icon:base.icon,color:variantAccent(base.id,final.id,base.color),
        summary:final.summary,parentName:`${base.name} → ${tier2.name}`,
        nextPreview:[]
      }))
    };
  }

  function applyChoice(state,choice){
    if(!state||!choice)return null;
    if(choice.stage===1){state.baseId=choice.id;state.tier2Id=null;state.tier3Id=null;}
    else if(choice.stage===2){state.tier2Id=choice.id;state.tier3Id=null;}
    else if(choice.stage===3){state.tier3Id=choice.id;}
    return resolve(state);
  }

  function renderChoiceModal(offerData,state,rerollsLeft=null){
    const current=resolve(state);
    const breadcrumb=current
      ?`<div class="ks-breadcrumb" style="--ks:${current.color}"><span class="ks-emblem">${current.art}</span><span>${current.chain.map(escape).join(' → ')}</span><em>T${current.tier} → T${offerData.stage}</em></div>`
      :'';
    const cards=offerData.choices.map((c,index)=>{
      const preview=c.nextPreview?.length
        ?`<div class="ks-preview"><small>${c.stage===1?'2단계 분기 예고':'3단계 최종 진화 예고'}</small><div>${c.nextPreview.map(n=>`<span>${escape(n)}</span>`).join('')}</div></div>`
        :'<div class="ks-preview final"><small>FINAL EVOLUTION</small><div><span>최종 각성 완성</span></div></div>';
      const tradeoff=c.tradeoff?`<p class="ks-tradeoff">대가 · ${escape(c.tradeoff)}</p>`:'';
      const svgArt=art(c.baseId||c.id,c.stage,c.id);
      return `<button type="button" class="ks-card" data-keystone-choice="${index}" data-tier="${c.stage}" style="--ks:${c.color}">
        <div class="ks-card-head"><span class="ks-card-icon" aria-hidden="true">${svgArt}</span><div><small>KEY PART · T${c.stage}</small><strong>${escape(c.name)}</strong></div><kbd>${index+1}</kbd></div>
        <p class="ks-card-summary">${escape(c.summary)}</p>
        ${tradeoff}
        ${preview}
      </button>`;
    }).join('');
    const rerollBtn=offerData.stage===1&&rerollsLeft!==null
      ?`<button type="button" class="secondary-btn ks-reroll-btn" id="rerollKeystone" ${rerollsLeft>0?'':'disabled'}>키 파츠 새로고침 · 남은 ${rerollsLeft}회 <kbd>Q</kbd></button>`
      :'';
    return `<div class="ks-modal-head">
        <div class="overline"><i></i> ${escape(offerData.eyebrow)}</div>
        <h2 class="modal-title" id="modalTitle" tabindex="-1">${escape(offerData.title)}</h2>
        <p class="modal-copy">${escape(offerData.subtitle)}</p>
        ${breadcrumb}
      </div>
      <div class="ks-grid cols-${offerData.choices.length}">${cards}</div>
      <div class="ks-footer-row"><p class="ks-footer-note">숫자키 ${offerData.choices.map((_,i)=>i+1).join(' / ')} 또는 클릭으로 선택하세요.</p>${rerollBtn}</div>`;
  }

  function renderHudBadge(state){
    const resolved=resolve(state);
    if(!resolved)return '';
    let meter='';
    if(state.baseId==='overheat'){
      const pct=Math.min(100,Math.round((state.heat||0)*100));
      meter=`<div class="ks-meter"><i style="width:${pct}%;background:${pct>=80?'#ff5f45':'#ffa252'}"></i></div><small>${state.overheated?'냉각 중':`과열 ${pct}%`}</small>`;
    }else if((state.baseId==='vampire'||state.baseId==='sg_vampire'||state.baseId==='cs_vampire')&&resolved.mods.frenzyCap){
      const pct=Math.min(100,Math.round(100*(state.frenzy||0)/resolved.mods.frenzyCap));
      meter=`<div class="ks-meter"><i style="width:${pct}%;background:#f06c7a"></i></div><small>광폭 ${state.frenzy||0}/${resolved.mods.frenzyCap}</small>`;
    }else if((state.baseId==='vampire'||state.baseId==='sg_vampire'||state.baseId==='cs_vampire')&&resolved.mods.overShield){
      meter=`<small>초과 보호막 ${Math.round(state.shield||0)}</small>`;
    }else if((state.baseId==='chrono'||state.baseId==='cs_chrono')&&state.stasisUntil>0){
      meter=`<small>시공 제어 활성</small>`;
    }else{
      meter=`<small>${resolved.chain.length>1?escape(resolved.base.name):'보스 격파 시 진화'}</small>`;
    }
    return `<div class="ks-badge" style="--ks:${resolved.color}" title="${escape(resolved.chain.join(' → ')+'\n'+resolved.summary)}">
      <span class="ks-badge-icon">${resolved.art}</span>
      <div class="ks-badge-body">
        <div class="ks-badge-top"><strong>${escape(resolved.name)}</strong><b>T${resolved.tier}</b></div>
        ${meter}
      </div>
    </div>`;
  }

  globalThis.IronKeystones={TREE,SHOTGUN_TREE,CHAINSAW_TREE,PISTOL_TREE,PISTOL_DRONE_KEYS,BY_ID,treeFor,freshState,resolve,art,offer,applyChoice,renderChoiceModal,renderHudBadge};
})();
