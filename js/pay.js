/* 현질: 실제 결제로 사는 상품. 산 것은 결제 서버만 적을 수 있고 게임은 NET.paid를 읽기만 한다.
   url이 비어 있거나 서버가 준비되지 않았으면 현질 탭이 나오지 않는다. 비밀 키는 여기에 절대 쓰지 않는다. */
const CASH = [
  { id: 'toxin', name: '맹독', won: 300, kind: '인피니티 글러브' },
  { id: 'vip', name: 'VIP', won: 200, kind: '이용권', line: '한 번 사면 이 계정에서 계속 쓴다.', perk: ['이길 때 받는 기본 트로피 1.4배', '상금 1.2배', '메뉴와 친구 대전에 VIP 표시'] },
  { id: 'vipplus', name: 'VIP 플러스', won: 500, kind: '이용권', need: 'vip', line: 'VIP를 산 사람만 올릴 수 있다. VIP 대신 이 혜택을 받는다.', perk: ['이길 때 받는 기본 트로피 1.8배', '상금 1.5배', '메뉴와 친구 대전에 VIP 플러스 표시'] }
];
const VIPS = { none: { tro: 1, prize: 1, name: '' }, vip: { tro: 1.4, prize: 1.2, name: 'VIP' }, vipplus: { tro: 1.8, prize: 1.5, name: 'VIP 플러스' } };
const vipOf = paid => VIPS[paid && paid.vipplus ? 'vipplus' : paid && paid.vip ? 'vip' : 'none'], myVip = () => vipOf(NET.paid);

const PAY = {
  url: window.PAY_URL || '', info: null, busy: false, key: 'lastround.pay',
  get open() { return !!this.info && (this.info.mode === 'live' || NET.admin); },
  async call(name, q) {
    const token = await NET.b.token(), r = await inTime(fetch(`${this.url}/${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...q, token }) }), 20000), j = await r.json();
    if (!r.ok) throw Object.assign(new Error(j.error || '잠시 뒤에 다시 해 주세요'), { said: true, status: r.status }); return j;
  },
  async start() {
    this.back(); if (!this.url) return;
    try { const r = await inTime(fetch(this.url + '/info'), 12000), j = await r.json(); if (r.ok && CASH.every(c => j.items[c.id] && j.items[c.id].won === c.won)) { this.info = j; NET.changed(true); } } catch (e) { }
  },
  /* 결제창에서 돌아왔을 때. 승인이 끝날 때까지 이 기기에 적어 둔다 */
  back() {
    const q = new URLSearchParams(location.search), how = q.get('pay'); if (!how) return;
    if (how === 'ok') this.keep({ orderId: q.get('orderId'), paymentKey: q.get('paymentKey'), amount: q.get('amount'), at: Date.now() }); else this.note = q.get('code') === 'PAY_PROCESS_CANCELED' ? '결제를 취소했다. 돈은 나가지 않았다' : '결제하지 못했다. 돈은 나가지 않았다';
    history.replaceState(null, '', location.pathname);
  },
  keep(v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(this.key)); if (v) localStorage.setItem(this.key, JSON.stringify(v)); else localStorage.removeItem(this.key); } catch (e) { return null; } },
  tell(msg) { if (['menu', 'shop'].includes(UI.name) && this.open) { UI.shop('cash', msg); } Abuse.notice(msg); },
  /* 1초마다: 알릴 말과 끝나지 않은 승인을 처리한다 */
  async tick() {
    if (typeof Game === 'undefined' || !Game.ready || Cut.on || Game.mode !== 'menu') return;
    if (this.note) { const n = this.note; this.note = ''; this.tell(n); }
    if (!this.info || this.busy || !NET.user || !(performance.now() > (this.next || 0))) return; const p = this.keep();
    if (p) {
      this.busy = true;
      try { const r = await this.call('confirm', p); if (r.state === 'wait' && Date.now() - p.at < 9e5) this.next = performance.now() + 4000; else { this.keep(null); this.tell(r.state === 'done' ? `${(CASH.find(c => c.id === r.item) || {}).name} 구매를 마쳤다` : r.state === 'wait' ? '결제를 확인하는 중이다. 잠시 뒤에 다시 들어오면 받는다' : '결제가 되지 않았다. 돈은 나가지 않았다'); } }
      catch (e) { if (e.said && e.status < 500 && ![401, 403, 429].includes(e.status)) { this.keep(null); this.tell(e.message); } else this.next = performance.now() + 5000; }
      finally { this.busy = false; }
    } else if (this.synced !== NET.user.uid && this.open) { this.synced = NET.user.uid; this.call('sync', {}).catch(() => { }); }
  },
  async buy(id) {
    const o = await this.call('order', { item: id, agree: true }), at = location.href.split(/[?#]/)[0]; NET.flush().catch(() => { });
    if (!window.TossPayments) await inTime(new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://js.tosspayments.com/v2/standard'; s.onload = ok; s.onerror = no; document.head.append(s); }), 15000);
    await window.TossPayments(o.clientKey).payment({ customerKey: o.customerKey }).requestPayment({ method: 'CARD', amount: { currency: 'KRW', value: o.won }, orderId: o.orderId, orderName: o.name, successUrl: at + '?pay=ok', failUrl: at + '?pay=no' });
  }
};
setInterval(() => PAY.tick(), 1000);
const VIP_ART = p => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 4h24l-7 20H27z" fill="${p ? '#5b2a86' : '#7c141d'}"/><circle cx="32" cy="40" r="19" fill="#c9a45c" stroke="#5e4518" stroke-width="2"/><circle cx="32" cy="40" r="14.500" fill="none" stroke="#7a5a22" stroke-width="1.500"/><path d="M22 34l10 15 10-15" fill="none" stroke="#2a1c0a" stroke-width="4.500" stroke-linejoin="round"/>${p ? '<path d="M50 6v14M43 13h14" stroke="#f1e6cd" stroke-width="4"/>' : ''}</svg>`;

Object.assign(UI, {
  shopTabs() { const t = this.gTab, n = GLOVES.filter(ownGlove).length; return `<div class="tabs"><button data-go="shop" data-arg="stock" class="${t === 'stock' ? 'on' : ''}">진열대</button>${PAY.open ? `<button data-go="shop" data-arg="cash" class="${t === 'cash' ? 'on' : ''}">현질</button>` : ''}<button data-go="shop" data-arg="mine" class="${t === 'mine' ? 'on' : ''}">내 글러브 ${n}</button></div>`; },
  cash(msg) {
    this.turn = shopTurn(); const sel = CASH.find(c => c.id === this.gSel) || CASH[0], g = GLOVES.find(q => q.id === sel.id), own = !!NET.paid[sel.id], lock = sel.need && !NET.paid[sel.need]; this.gSel = sel.id; this.preview = g ? { glove: g } : { empty: true };
    const price = c => NET.paid[c.id] ? '보유' : `<small>실제 결제</small> ${won(c.won)}`;
    this.show('shop', `<section class="screen shop"><div class="top"><h2>상점</h2><button class="back" data-go="menu">뒤로</button></div>${this.shopTabs()}
      <div class="cols">${PAY.info.mode === 'test' ? '<p class="restock">시험 중. 진짜 돈은 나가지 않는다</p>' : ''}${CASH.map(c => `<button class="glove ${c === sel ? 'sel' : ''}" data-c="${c.id}" style="--r:${RARITY[7].col}">${c.perk ? `<i class="vipart">${VIP_ART(c.need)}</i>` : `<canvas width="128" height="128"></canvas>`}<span><em>${c.kind}</em><b>${c.name}</b></span><span class="num">${price(c)}</span></button>`).join('')}</div>
      <aside class="detail" style="--r:${RARITY[7].col}"><em>${sel.kind}</em><h2>${sel.name}</h2><p>${safe(msg || (g ? g.line : sel.line))}</p>
      ${g ? `<dl class="stats"><div><dt>체력</dt><dd>+${g.hp}%</dd></div><div><dt>데미지</dt><dd>+${g.dmg}%</dd></div><div><dt>트로피</dt><dd>+${g.tro}%</dd></div></dl><p class="perk"><b>전용 기술: 독왕 변신.</b> 기세가 가득 차면 ${isTouch ? '변신 버튼' : 'R 키'}로 ${VENOM.time}초 동안 변신한다. 더 세고 빨라지고, 때린 상대에게 독이 퍼진다.</p>` : `<ul class="perk">${sel.perk.map(p => `<li>${p}</li>`).join('')}</ul>`}
      ${own ? g ? `<button class="go" id="cWear" ${myGlove() === g ? 'disabled' : ''}>${myGlove() === g ? '장착 중' : '장착하기'}</button>` : '<button class="go" disabled>사용 중</button>' : lock ? '<button class="go" disabled>VIP를 먼저 사야 한다</button>' : `<button class="go" id="cBuy">${won(sel.won)} 결제하기</button>`}</aside></section>`, () => {
      const k = this.el.querySelector('.glove canvas'); if (k) k.getContext('2d').drawImage(gloveArt(gloveOf('toxin')), 0, 0, 128, 128);
      this.el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { this.gSel = b.dataset.c; Snd.unlock(); Snd.ui(); this.shop(); });
      if ($('#cWear')) $('#cWear').onclick = () => { Save.d.glove = sel.id; Save.put(); Snd.unlock(); Snd.block(); this.shop(); };
      if ($('#cBuy')) $('#cBuy').onclick = () => { Snd.unlock(); Snd.ui(); if (NET.user) this.checkout(sel.id); else this.account(null, '결제하려면 먼저 로그인하세요'); };
    });
  },
  checkout(id) {
    const c = CASH.find(q => q.id === id); this.preview = { empty: true };
    this.show('checkout', `<section class="screen"><div class="top"><h2>결제 확인</h2><button class="back" data-go="shop" data-arg="cash">뒤로</button></div><div class="rule"></div>
      <h3>${c.kind} ${c.name}</h3><p class="num">실제 결제 금액 <b>${won(c.won)}</b> <span class="dim">(게임 속 돈이 아니다)</span></p>
      <p class="dim checkT">${safe(NET.user.name || '')} 계정에 바로 들어가고 다른 계정으로 옮길 수 없다. 환불은 판매자에게 요청하며, 환불되면 상품이 사라진다. 미성년자가 보호자 동의 없이 결제하면 본인이나 보호자가 취소할 수 있다.${PAY.info.seller ? '<br>판매자: ' + safe(PAY.info.seller) : ''}</p>
      <label class="agree"><input type="checkbox" id="cA"> 만 19세 이상이거나 보호자의 동의를 받았다</label>
      <div class="row"><button class="go" id="cGo" disabled>${won(c.won)} 결제하기</button></div><p class="msg" role="status" id="cM">${PAY.info.mode === 'test' ? '시험 결제라서 진짜 돈은 나가지 않는다' : ''}</p></section>`, () => {
      const b = $('#cGo'), a = $('#cA'), m = $('#cM'); a.onchange = () => { b.disabled = !a.checked; };
      b.onclick = async () => { b.disabled = a.disabled = true; m.textContent = '결제창을 여는 중'; try { await PAY.buy(id); } catch (e) { if (!m.isConnected) return; m.textContent = e.said ? e.message : e.code === 'USER_CANCEL' ? '결제를 취소했다' : '결제창을 열지 못했다. 인터넷을 확인하고 다시 누르자'; a.disabled = false; b.disabled = false; } };
    });
  },
  /* 어드민: 결제 내역과 환불 */
  async payList() {
    const box = $('#adP'); if (!box || !PAY.info) return; let r; try { r = await PAY.call('list', {}); } catch (e) { return; } if (!box.isConnected) return;
    box.innerHTML = `<h3>결제 내역</h3>` + (r.orders.length ? r.orders.map(o => `<div class="item ab"><b>${safe(o.name || '선수')}, ${safe((CASH.find(c => c.id === o.item) || {}).name || o.item)}</b><span class="row">${o.state === 'back' ? '<span class="dim">환불됨</span>' : `<button class="line" data-back="${safe(o.id)}">환불</button>`}</span><small>${new Date(o.at).toLocaleString('ko-KR')}, ${won(o.won)}${o.mode === 'test' ? ', 시험 결제' : ''}</small></div>`).join('') : '<p class="dim">아직 없다</p>');
    box.querySelectorAll('[data-back]').forEach(b => { let sure = false; b.onclick = async () => { if (!sure) { sure = true; b.textContent = '한 번 더 누르면 환불'; return; } b.disabled = true; let t = '환불했다'; try { await PAY.call('refund', { orderId: b.dataset.back }); } catch (e) { t = e.said ? e.message : '환불하지 못했다. 다시 눌러 보자'; } const m = $('#adM'); if (m) m.textContent = t; this.payList(); }; });
  }
});
addEventListener('load', () => PAY.start());
