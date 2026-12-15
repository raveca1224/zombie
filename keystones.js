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

  const BY_ID=Object.fromEntries(TREE.map(k=>[k.id,k]));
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

  function offer(state,random=Math.random,excludeIds=[]){
    if(!state?.baseId){
      const exclude=new Set(excludeIds||[]);
      const filtered=TREE.filter(k=>!exclude.has(k.id));
      const pool=filtered.length>=3?[...filtered]:[...TREE];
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
    }else if(state.baseId==='vampire'&&resolved.mods.frenzyCap){
      const pct=Math.min(100,Math.round(100*(state.frenzy||0)/resolved.mods.frenzyCap));
      meter=`<div class="ks-meter"><i style="width:${pct}%;background:#f06c7a"></i></div><small>광폭 ${state.frenzy||0}/${resolved.mods.frenzyCap}</small>`;
    }else if(state.baseId==='vampire'&&resolved.mods.overShield){
      meter=`<small>초과 보호막 ${Math.round(state.shield||0)}</small>`;
    }else if(state.baseId==='chrono'&&state.stasisUntil>0){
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

  globalThis.IronKeystones={TREE,BY_ID,freshState,resolve,art,offer,applyChoice,renderChoiceModal,renderHudBadge};
})();
