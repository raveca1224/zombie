/* Local developer controls. Results belong to this tab, not the campaign. */
(() => {
  'use strict';
  const weapons={pistol:'권총',rifle:'소총',shotgun:'샷건',chainsaw:'전기톱'};
  const strategies={balanced:'파밍 후 탈출',direct:'최단 탈출',farm:'고가치 파밍',survive:'최종 보스 생존전'};
  const options=items=>Object.entries(items).map(([id,name])=>`<option value="${id}">${name}</option>`).join('');
  const average=(rows,key)=>rows.length?(rows.reduce((sum,r)=>sum+r[key],0)/rows.length).toFixed(1):'—';

  function mount(game) {
    const box=document.createElement('details');
    box.id='devAI';
    box.open=true;
    box.innerHTML=`
      <summary><b>DEV</b><span id="devStatus">구도심 자동 플레이</span></summary>
      <section>
        <p>구도심 중심가 · 일반 출격 · 임시 세이브</p>
        <fieldset>
          <label>무기<select id="devWeapon"><option value="all">4종 순회</option>${options(weapons)}</select></label>
          <label>시작 조건<select id="devLoadout"><option value="basic">기본형 · 승무원 없음</option><option value="full">올해금 · 승무원 포함</option></select></label>
          <label>작전<select id="devStrategy">${options(strategies)}</select></label>
          <label>배속<select id="devSpeed"><option value="1">1×</option><option value="2">2×</option><option selected value="3">3×</option></select></label>
          <label>무기당 횟수<input id="devRuns" type="number" min="1" max="100" step="1" value="1"></label>
          <strong id="devTotal"></strong>
        </fieldset>
        <div class="dev-actions">
          <button id="devStart">자동 출격</button><button id="devPause" disabled>일시정지</button>
          <button id="devStop" disabled>중단</button><button id="devCsv" disabled>CSV 저장</button>
        </div>
        <p id="devNote" role="status">Esc 일시정지 · G 수동 전환 · 일반 세이브와 분리</p>
        <div id="devResults" hidden>
          <table><thead><tr><th>무기</th><th>성공/판</th><th>킬</th><th>DPS</th><th>완료(초)</th><th>회수 C</th></tr></thead><tbody></tbody></table>
          <small>킬·DPS·회수액은 전체 평균, 완료 시간은 성공한 판의 평균입니다. 새 측정을 시작하면 표가 초기화됩니다.</small>
        </div>
      </section>`;
    document.body.append(box);
    const el=id=>box.querySelector('#dev'+id);
    const fields=box.querySelector('fieldset');
    const rows=[];
    let batch=null, nextAt=0, controlAt=0, updateAt=0;
    const note=text=>{el('Note').textContent=text;};
    const status=text=>{el('Status').textContent=text;};
    function count(){
      const n=el('Runs').valueAsNumber;
      el('Total').textContent=Number.isInteger(n)&&n>=1&&n<=100?
        '총 '+n*(el('Weapon').value==='all'?4:1)+'판':'1~100 사이 정수';
    }
    function render(){
      el('Results').hidden=!rows.length;
      el('Csv').disabled=!rows.length;
      box.querySelector('tbody').innerHTML=[...new Set(rows.map(row=>row.weapon))].map(weapon=>{
        const group=rows.filter(r=>r.weapon===weapon), wins=group.filter(r=>r.won);
        return `<tr><th>${weapon}</th><td>${wins.length}/${group.length}</td><td>${average(group,'kills')}</td>
          <td>${average(group,'dps')}</td><td>${average(wins,'clearSeconds')}</td><td>${average(group,'credits')}</td></tr>`;
      }).join('');
    }
    function closeBatch(message){
      const prev=batch;
      batch=null;nextAt=0;
      fields.disabled=false;
      el('Start').disabled=false;
      el('Stop').disabled=el('Pause').disabled=true;
      status(message);box.open=true;
      prev?.resolve(rows.slice());
    }
    function cancel(){
      if (batch) closeBatch('측정 중단 · '+rows.length+'판 완료');
      else {
        status('구도심 자동 플레이');
        el('Pause').disabled=el('Stop').disabled=true;
      }
      note('완료된 판만 집계했습니다.');
    }
    function launch(){
      nextAt=0;
      const weapon=batch.weapons[rows.length%batch.weapons.length];
      if (!game.start(weapon,batch.loadout,batch.speed)){
        closeBatch('출격 대기');
        note('타이틀, 기지, 출격 준비 또는 결과 화면에서 시작하세요.');
        return;
      }
      note('Esc 일시정지 · G 수동 전환 시 반복 측정 종료');
      controlAt=performance.now()+250;
      box.open=false;
    }
    function run({weapon='all',loadout='basic',strategy='balanced',runs=1,speed=3}={}){
      if (batch) throw new Error('이미 측정 중입니다.');
      if (!(weapon==='all'||Object.hasOwn(weapons,weapon))||!['basic','full'].includes(loadout)||
          !Object.hasOwn(strategies,strategy)||![1,2,3].includes(speed)||
          !Number.isInteger(runs)||runs<1||runs>100) throw new Error('출격 설정과 무기당 횟수(1~100)를 확인하세요.');
      if (!game.canStart()) throw new Error('타이틀, 기지, 출격 준비 또는 결과 화면에서 시작하세요.');
      const list=weapon==='all'?Object.keys(weapons):[weapon];
      rows.length=0;render();
      fields.disabled=el('Start').disabled=true;
      el('Pause').disabled=el('Stop').disabled=false;
      return new Promise(resolve=>{
        batch={resolve,weapons:list,total:runs*list.length,loadout,strategy,speed};
        launch();
      });
    }
    function finish(g,snapshot,pilot){
      if (!batch){cancel();return;}
      if (snapshot.aborted){cancel();return;}
      const seconds=+g.time.toFixed(2),ext=g.extraction;
      const row={
        run:rows.length+1,weapon:g.weapon.code,loadout:batch.loadout,strategy:batch.strategy,
        crew:snapshot.crew.length,won:snapshot.won,kills:snapshot.kills,dps:snapshot.dps.avg,
        peakDps:snapshot.dps.peak,seconds,clearSeconds:snapshot.won?seconds:null,
        level:snapshot.level,raids:ext.raided.size,credits:ext.settled?.securedCredits||0,
        exit:ext.exitName||(snapshot.won?'최종 보스':''),lastHit:snapshot.won?'':pilot.lastHit,
        levelTimes:{...pilot.levelTimes}
      };
      rows.push(row);render();
      note(`${row.weapon} · ${row.exit||'전사'} · ${row.kills}킬 · ${row.dps} DPS · ${seconds}초`);
      if (rows.length>=batch.total) closeBatch('측정 완료 · '+rows.length+'판');
      else {status(`${rows.length}/${batch.total} · 다음 출격 준비`);nextAt=performance.now()+850;}
    }
    function frame(now,state,g,pilot){
      if (nextAt&&now>=nextAt){
        if (state==='ended') launch();
        else cancel();
        return;
      }
      if (!pilot) return;
      if (now>=controlAt&&['levelup','keystone','rescue','bossEvent'].includes(state)){
        controlAt=now+240;
        game.choice();
      }
      if (now<updateAt) return;
      updateAt=now+180;
      const round=batch?`${rows.length+1}/${batch.total} · `:'';
      const action=state==='paused'?'일시정지':state==='dying'?'전사':pilot.label;
      status(`${round}${g.weapon.code} · ${action} · ${g.kills}킬`);
      el('Pause').textContent=state==='paused'?'계속':'일시정지';
      el('Pause').disabled=!['playing','paused','levelup'].includes(state);
      el('Stop').disabled=false;
    }
    function stop(){
      cancel();game.stop();
      el('Pause').disabled=el('Stop').disabled=true;
      note('완료된 판만 집계했습니다.');
    }
    function download(){
      if (!rows.length) return;
      const columns=Object.keys(rows[0]);
      const quote=v=>'"'+String(typeof v==='object'&&v!==null?JSON.stringify(v):v??'').replaceAll('"','""')+'"';
      const csv=[columns.join(','),...rows.map(r=>columns.map(k=>quote(r[k])).join(','))].join('\r\n');
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
      link.download='iron-circuit-city-'+Date.now()+'.csv';link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    }
    box.addEventListener('input',count);
    box.addEventListener('click',event=>event.stopPropagation());
    box.addEventListener('keydown',event=>{
      if (event.key!=='Escape'&&event.target.matches('input,select,button')) event.stopPropagation();
    });
    el('Start').onclick=()=>{
      try{
        run({weapon:el('Weapon').value,loadout:el('Loadout').value,strategy:el('Strategy').value,
          runs:el('Runs').valueAsNumber,speed:Number(el('Speed').value)}).catch(error=>note(error.message));
      }catch(error){note(error.message);}
    };
    el('Stop').onclick=stop;
    el('Pause').onclick=()=>{game.pause();el('Pause').blur();};
    el('Csv').onclick=download;
    count();
    globalThis.IronDevAI={run,stop,download,get results(){return rows.slice();},get running(){return !!batch;}};
    return {frame,finish,cancel,get strategy(){return batch?.strategy||el('Strategy').value;}};
  }
  globalThis.IronDevPanel={mount};
})();
