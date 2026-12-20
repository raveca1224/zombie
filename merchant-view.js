/* The draw is committed by IronMerchant before this view reveals the result. */
(() => {
  'use strict';
  const caseArt=`<div class="merchant-case" aria-hidden="true"><div class="merchant-case-lid"></div><div class="merchant-case-body"><i></i><i></i></div></div>`;
  const readyLabel=available=>`${available.toLocaleString()}장 수령 가능`;

  function ticketDispenser(merchant){
    const {available,progress,goal}=IronMerchant.ticketProgress(merchant);
    return `<section class="merchant-tickets" aria-labelledby="merchantTicketsTitle">
      <div class="merchant-ticket-machine" id="merchantTicketMachine" data-ready="${available>0}" aria-hidden="true">
        <span class="merchant-ticket-paper merchant-ticket-ready"></span>
        <template><span class="merchant-ticket-paper merchant-ticket-pulled"></span></template>
      </div>
      <div class="merchant-ticket-content">
        <div class="merchant-ticket-head">
          <h3 id="merchantTicketsTitle">처치 보상</h3>
          <strong id="merchantTicketsAvailable">${readyLabel(available)}</strong>
        </div>
        <div class="merchant-ticket-progress">
          <label for="merchantTicketProgress">다음 뽑기권</label>
          <b id="merchantTicketKills">${progress} / ${goal}마리</b>
        </div>
        <progress id="merchantTicketProgress" value="${progress}" max="${goal}"></progress>
        <button type="button" class="primary-btn" id="merchantClaimTicket" ${available?'':'disabled'}>뽑기권 1장 받기</button>
        <p id="merchantClaimStatus" class="merchant-ticket-status" role="status"></p>
      </div>
    </section>`;
  }

  function updateTickets(root,merchant,result,motion){
    const {available,progress,goal}=IronMerchant.ticketProgress(merchant);
    const tickets=merchant.tickets.toLocaleString()+'장';
    root.querySelector('#merchantWalletCount').textContent=tickets;
    root.querySelector('#merchantTicketsAvailable').textContent=readyLabel(available);
    root.querySelector('#merchantTicketKills').textContent=`${progress} / ${goal}마리`;
    root.querySelector('#merchantTicketProgress').value=progress;
    root.querySelector('#merchantClaimTicket').disabled=!available;
    root.querySelector('#merchantClaimStatus').textContent=result.claimed?`1장 받았습니다. 공용 뽑기권 ${tickets}`:result.message;
    for(const button of root.querySelectorAll('[data-merchant-draw]')){
      button.disabled=!merchant.tickets||!IronMerchant.remaining(button.dataset.merchantDraw,merchant.unlocked).length;
    }
    const machine=root.querySelector('#merchantTicketMachine');
    machine.setAttribute('data-ready',String(available>0));
    if(result.claimed&&motion){
      const ticket=machine.querySelector?.('template')?.content.firstElementChild.cloneNode(true);
      if(ticket){
        ticket.addEventListener('animationend',()=>ticket.remove(),{once:true});
        machine.append(ticket);
      }
    }
  }

  function resultCard(id,opening=false,spotlight=false){
    const part=IronArmory.PARTS[id];
    const {color}=IronRarity.TIERS[part.rarity];
    const rays=spotlight?Array.from({length:14},(_,i)=>
      `<i style="--ray-angle:${i*360/14}deg;--ray-delay:${(i%4)*45}ms"></i>`).join(''):'';
    return `<section class="merchant-stage${spotlight?' merchant-cinematic-stage':''}" data-phase="${opening?'opening':'revealed'}" style="--drop-color:${color}" aria-label="부착물 뽑기 결과">
      ${spotlight?`<div class="merchant-case-screen" aria-hidden="true"><div class="merchant-stage-floor"></div><div class="merchant-reveal-beam"></div><div class="merchant-rays">${rays}</div>${caseArt}</div>`:''}
      <div class="merchant-result" data-merchant-result="${id}" data-rarity="${part.rarity}" ${opening?'aria-hidden="true"':'role="status"'}>
        <div class="merchant-part-art">${IronWeaponArt.part(id,{prefix:'merchant-result'})}</div>
        <div>
          <div class="merchant-result-caption">${IronRarity.badge(id)} <span>${spotlight?'해금 완료':'최근 해금'}</span></div>
          <h3 id="merchantResultTitle" tabindex="-1">${part.name}</h3>
          <p><b>Lv.1 효과</b> ${part.desc}</p>
        </div>
      </div>
    </section>`;
  }

  function offers(base){
    return Object.entries(IronMerchant.catalogs).map(([id,{name,parts}])=>{
      const {tickets,unlocked}=base.merchant;
      const left=IronMerchant.remaining(id,unlocked).length;
      const label=!parts.length?'준비 중':!left?'모두 해금 완료':`미해금 ${left} / ${parts.length}종`;
      return `<article class="merchant-offer">
        <div><h3>${name} 뽑기</h3><p>${label}</p></div>
        <button class="primary-btn" data-merchant-draw="${id}" ${!left||!tickets?'disabled':''}>${name} 부착물 1종 뽑기</button>
      </article>`;
    }).join('');
  }

  function collection(unlocked){
    if(!unlocked.length)return '';
    return `<details class="merchant-collection">
      <summary>해금한 부착물 <b>${unlocked.length}종</b></summary>
      <ul>${unlocked.slice().reverse().map(id=>{
        const part=IronArmory.PARTS[id];
        return `<li>${IronRarity.badge(id)} <strong>${part.name}</strong><p>Lv.1 · ${part.desc}</p></li>`;
      }).join('')}</ul>
    </details>`;
  }

  function revealPanel(base,reveal,close){
    return `${close}<div class="merchant-cinematic">
      <div class="merchant-cinematic-head"><h2 class="modal-title" id="modalTitle">수현의 부품 상자</h2>
        <span>남은 뽑기권 <b>${base.merchant.tickets.toLocaleString()}장</b></span></div>
      ${resultCard(reveal.part,reveal.opening,true)}
      <div class="merchant-cinematic-controls">${reveal.opening?
        '<span role="status">부품 상자 개봉 중</span><button type="button" class="secondary-btn" id="merchantSkipReveal">연출 넘기기 <kbd>ESC</kbd></button>':
        '<span>출격 중 레벨업에서 획득할 수 있습니다.</span><button type="button" class="primary-btn" id="merchantConfirmReveal">상점으로 돌아가기</button>'}</div>
    </div>`;
  }

  function panel(base,reveal,close,note){
    if(reveal)return revealPanel(base,reveal,close);
    const {tickets,unlocked}=base.merchant;
    const id=unlocked.at(-1);
    return `${close}<div class="merchant-layout">
      <figure class="merchant-portrait">
        <img src="assets/crew/suhyeon.png?v=6" width="864" height="1152" alt="야시장 고물상 수현">
      </figure>
      <div class="merchant-counter">
        <div class="merchant-intro"><div>
          <h2 class="modal-title" id="modalTitle">야시장 고물상 수현</h2>
          <p>“어이 사장님~ 딱 하나 남은 특급 미개봉 부품이야! 뽑기권 있으면 지금 바로 까 봐, 밑지고 파는 거야~”</p>
        </div><div class="merchant-wallet"><span>공용 뽑기권</span><strong id="merchantWalletCount">${tickets.toLocaleString()}장</strong></div></div>
        ${note}
        ${ticketDispenser(base.merchant)}
        ${id?resultCard(id):`<div class="merchant-stage merchant-stage-empty">${caseArt}<p>해금한 부착물은 출격 중 레벨업 후보에 들어갑니다.</p></div>`}
        <p class="merchant-cost">뽑기 한 번에 공용 뽑기권 1장</p>
        <div class="merchant-offers">${offers(base)}</div>
        ${collection(unlocked)}
      </div>
    </div>`;
  }
  globalThis.IronMerchantView={panel,updateTickets,revealDuration:2150};
})();
