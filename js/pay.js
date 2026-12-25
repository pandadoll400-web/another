/* 현질: 상점에서 신청하면 판매자가 돈을 확인하고 어드민에서 승인한다. 게임은 돈이 들어왔는지 알 수 없다.
   받은 상품은 관리자만 적을 수 있고 게임은 NET.paid를 읽기만 한다. 계좌 번호나 연락처는 여기에 절대 쓰지 않는다. */
const CASH = [
  { id: 'toxin', name: '맹독', won: 300, kind: '인피니티 글러브' },
  { id: 'vip', name: 'VIP', won: 200, kind: '이용권', line: '한 번 사면 이 계정에서 계속 쓴다.', perk: ['이길 때 받는 기본 트로피 1.4배', '상금 1.2배', '메뉴와 친구 대전에 VIP 표시'] },
  { id: 'vipplus', name: 'VIP 플러스', won: 500, kind: '이용권', need: 'vip', line: 'VIP를 산 사람만 올릴 수 있다. VIP 대신 이 혜택을 받는다.', perk: ['이길 때 받는 기본 트로피 1.8배', '상금 1.5배', '메뉴와 친구 대전에 VIP 플러스 표시'] }
];
const VIPS = { none: { tro: 1, prize: 1, name: '' }, vip: { tro: 1.4, prize: 1.2, name: 'VIP' }, vipplus: { tro: 1.8, prize: 1.5, name: 'VIP 플러스' } };
const vipOf = paid => VIPS[paid && paid.vipplus ? 'vipplus' : paid && paid.vip ? 'vip' : 'none'], myVip = () => vipOf(NET.paid);

/* 신청은 asks/계정, 받은 상품은 paid/계정, 준 기록은 sold/계정에 적힌다 */
const PAY = {
  key: 'lastround.ask', ask: null, asks: {}, sold: {}, ready: 0, gone: 0, busy: false, bad: false, was: null,
  get sale() { return !!NET.live.ev && NET.live.ev.cash === 1; },
  get open() { return this.sale || NET.admin; },                 // 판매가 꺼져 있으면 관리자에게만 보인다
  get waiting() { return NET.admin ? Object.keys(this.asks).length : 0; },
  item: id => CASH.find(c => c.id === id) || { name: '알 수 없는 상품', won: 0 },
  /* 로그인했을 때. 돌려준 함수들은 로그아웃할 때 불린다 */
  enter(u) {
    const obj = v => v && typeof v === 'object' ? v : {}; this.clear();
    const offs = [NET.b.on('asks/' + u.uid, v => { this.ask = v && v.item ? v : null; this.ready |= 2; if (this.ask) this.keep({ uid: u.uid, item: v.item }); NET.changed(true); }, () => { })];
    if (NET.admin) offs.push(NET.b.on('asks', v => { this.asks = obj(v); this.bad = false; NET.changed(); }, () => { this.bad = true; NET.changed(); }), NET.b.on('sold', v => { this.sold = obj(v); NET.changed(); }, () => { }));
    return offs;
  },
  clear() { this.ask = null; this.asks = {}; this.sold = {}; this.ready = this.gone = 0; this.bad = false; },
  /* 내 신청을 이 기기에 적어 두었다가, 꺼져 있는 동안 승인되거나 거절된 것도 알려 준다 */
  keep(v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(this.key)); if (v) localStorage.setItem(this.key, JSON.stringify(v)); else localStorage.removeItem(this.key); } catch (e) { return null; } },
  tell(msg) { if (UI.name === 'shop' && UI.gTab === 'cash' && this.open) UI.shop(null, msg); Abuse.notice(msg); },
  tick() {
    if (typeof Game === 'undefined' || !Game.ready) return; if (this.was !== this.open) { this.was = this.open; NET.changed(true); }
    if (Cut.on || Game.mode !== 'menu') return; const p = this.keep();
    if (!p || !NET.user || p.uid !== NET.user.uid || this.ready !== 3 || this.ask || this.busy) { this.gone = 0; return; }
    if (NET.paid[p.item]) { this.keep(null); this.tell(`${this.item(p.item).name}${p.item === 'toxin' ? '을' : '를'} 받았다`); Snd.buy(); }
    else if (!this.gone) this.gone = performance.now(); else if (performance.now() - this.gone > 1800) { this.gone = 0; this.keep(null); this.tell('신청이 거절됐다'); }
  },
  async send(id) {
    this.busy = true;
    try { await inTime(NET.b.set('asks/' + NET.user.uid, { item: id, no: 1000 + Math.floor(Math.random() * 9000), e: NET.user.email, at: NET.b.TS }), 12000); return ''; }
    catch (e) { this.keep(null); return /permission/i.test(String(e && (e.code || e.message))) ? '지금은 신청할 수 없다' : '신청하지 못했다. 인터넷을 확인하자'; } finally { this.busy = false; }
  },
  async cancel() { this.busy = true; try { await inTime(NET.b.remove('asks/' + NET.user.uid), 12000); this.keep(null); return '신청을 취소했다'; } catch (e) { return '취소하지 못했다. 다시 눌러 보자'; } finally { this.busy = false; } },
  /* ---- 관리자 ---- */
  async sell(on) { try { if (on) await NET.b.set('live/ev/cash', 1); else await NET.b.remove('live/ev/cash'); return on ? '판매를 켰다' : '판매를 껐다. 이미 받은 상품은 그대로다'; } catch (e) { return refused(e); } },
  async allow(uid, no) {
    try {
      const a = await inTime(NET.b.get('asks/' + uid), 12000); if (!a || a.no !== no) return '취소했거나 바뀐 신청이다';
      await NET.b.update('/', { [`paid/${uid}/${a.item}`]: true, [`sold/${uid}/e`]: a.e, [`sold/${uid}/${a.item}`]: NET.b.TS, [`asks/${uid}`]: null }); return `${nickOf(a.e)}에게 ${this.item(a.item).name} 승인`;
    } catch (e) { return refused(e); }
  },
  async deny(uid) { try { await NET.b.remove('asks/' + uid); return '신청을 거절했다'; } catch (e) { return refused(e); } },
  async take(uid, id) {
    const s = this.sold[uid] || {}; if (CASH.some(c => c.need === id && s[c.id])) return 'VIP 플러스를 먼저 거둬야 한다';
    try { await NET.b.update('/', { [`paid/${uid}/${id}`]: null, [`sold/${uid}/${id}`]: null }); return `${nickOf(s.e)}에게서 ${this.item(id).name} 거둠`; } catch (e) { return refused(e); }
  }
};
setInterval(() => PAY.tick(), 1000);
const VIP_ART = p => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 4h24l-7 20H27z" fill="${p ? '#5b2a86' : '#7c141d'}"/><circle cx="32" cy="40" r="19" fill="#c9a45c" stroke="#5e4518" stroke-width="2"/><circle cx="32" cy="40" r="14.500" fill="none" stroke="#7a5a22" stroke-width="1.500"/><path d="M22 34l10 15 10-15" fill="none" stroke="#2a1c0a" stroke-width="4.500" stroke-linejoin="round"/>${p ? '<path d="M50 6v14M43 13h14" stroke="#f1e6cd" stroke-width="4"/>' : ''}</svg>`;

Object.assign(UI, {
  shopTabs() { const t = this.gTab, n = GLOVES.filter(ownGlove).length; return `<div class="tabs"><button data-go="shop" data-arg="stock" class="${t === 'stock' ? 'on' : ''}">진열대</button>${PAY.open ? `<button data-go="shop" data-arg="cash" class="${t === 'cash' ? 'on' : ''}">현질</button>` : ''}<button data-go="shop" data-arg="mine" class="${t === 'mine' ? 'on' : ''}">내 글러브 ${n}</button></div>`; },
  cash(msg) {
    this.turn = shopTurn(); const sel = CASH.find(c => c.id === this.gSel) || CASH[0], g = GLOVES.find(q => q.id === sel.id), own = !!NET.paid[sel.id], ask = PAY.ask, lock = sel.need && !NET.paid[sel.need]; this.gSel = sel.id; this.preview = g ? { glove: g } : { empty: true };
    const price = c => NET.paid[c.id] ? '보유' : ask && ask.item === c.id ? '신청 중' : `<small>실제 돈</small> ${won(c.won)}`;
    this.show('shop', `<section class="screen shop"><div class="top"><h2>상점</h2><button class="back" data-go="menu">뒤로</button></div>${this.shopTabs()}
      <div class="cols">${PAY.sale ? '' : '<p class="restock">판매가 꺼져 있어 관리자에게만 보인다</p>'}${CASH.map(c => `<button class="glove ${c === sel ? 'sel' : ''}" data-c="${c.id}" style="--r:${RARITY[7].col}">${c.perk ? `<i class="vipart">${VIP_ART(c.need)}</i>` : `<canvas width="128" height="128"></canvas>`}<span><em>${c.kind}</em><b>${c.name}</b></span><span class="num">${price(c)}</span></button>`).join('')}</div>
      <aside class="detail" style="--r:${RARITY[7].col}"><em>${sel.kind}</em><h2>${sel.name}</h2><p>${safe(msg || (g ? g.line : sel.line))}</p>
      ${g ? `<dl class="stats"><div><dt>체력</dt><dd>+${g.hp}%</dd></div><div><dt>데미지</dt><dd>+${g.dmg}%</dd></div><div><dt>트로피</dt><dd>+${g.tro}%</dd></div></dl><p class="perk"><b>전용 기술: 독왕 변신.</b> 기세가 가득 차면 ${isTouch ? '변신 버튼' : 'R 키'}로 ${VENOM.time}초 동안 변신한다. 더 세고 빨라지고, 때린 상대에게 독이 퍼진다.</p>` : `<ul class="perk">${sel.perk.map(p => `<li>${p}</li>`).join('')}</ul>`}
      ${own ? g ? `<button class="go" id="cWear" ${myGlove() === g ? 'disabled' : ''}>${myGlove() === g ? '장착 중' : '장착하기'}</button>` : '<button class="go" disabled>사용 중</button>' : ask ? ask.item === sel.id ? `<p class="num">승인을 기다리는 중, 신청 번호 <b>${+ask.no}</b></p><button class="line" id="cNo">신청 취소</button>` : '<button class="go" disabled>먼저 한 신청을 기다리는 중</button>' : lock ? '<button class="go" disabled>VIP를 먼저 사야 한다</button>' : `<button class="go" id="cBuy">${won(sel.won)} 구매 신청</button>`}</aside></section>`, () => {
      const k = this.el.querySelector('.glove canvas'); if (k) k.getContext('2d').drawImage(gloveArt(gloveOf('toxin')), 0, 0, 128, 128);
      this.el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { this.gSel = b.dataset.c; Snd.unlock(); Snd.ui(); this.shop(); });
      if ($('#cWear')) $('#cWear').onclick = () => { Save.d.glove = sel.id; Save.put(); Snd.unlock(); Snd.block(); this.shop(); };
      if ($('#cBuy')) $('#cBuy').onclick = () => { Snd.unlock(); Snd.ui(); if (NET.user) this.checkout(sel.id); else this.account(null, '신청하려면 먼저 로그인하세요'); };
      if ($('#cNo')) $('#cNo').onclick = async e => { e.target.disabled = true; Snd.ui(); const m = await PAY.cancel(); if (this.name === 'shop') this.shop(null, m); };
    });
  },
  checkout(id) {
    const c = PAY.item(id); this.preview = { empty: true };
    this.show('checkout', `<section class="screen"><div class="top"><h2>구매 신청</h2><button class="back" data-go="shop" data-arg="cash">뒤로</button></div><div class="rule"></div>
      <h3>${c.kind} ${c.name}</h3><p class="num">실제 돈 <b>${won(c.won)}</b> <span class="dim">(게임 속 돈이 아니다)</span></p>
      <p class="dim checkT">신청하면 번호가 나온다. 돈은 판매하는 어른께 직접 물어보고 보낸다. 확인되면 ${safe(NET.user.name || '')} 계정에 들어가고 다른 계정으로 옮길 수 없다. 환불은 판매자에게 요청하며, 환불되면 상품이 사라진다. 미성년자가 보호자 동의 없이 사면 본인이나 보호자가 취소할 수 있다.</p>
      <label class="agree"><input type="checkbox" id="cA"> 만 19세 이상이거나 보호자의 동의를 받았다</label>
      <div class="row"><button class="go" id="cGo" disabled>신청하기</button></div><p class="msg" role="status" id="cM"></p></section>`, () => {
      const b = $('#cGo'), a = $('#cA'), m = $('#cM'); a.onchange = () => { b.disabled = !a.checked; };
      b.onclick = async () => { b.disabled = a.disabled = true; m.textContent = '신청하는 중'; const r = await PAY.send(id); if (!m.isConnected) return; if (!r) { this.gSel = id; return this.shop(null, '신청했다. 판매자에게 신청 번호를 알려 주자'); } m.textContent = r; a.disabled = b.disabled = false; };
    });
  },
  /* 어드민: 판매 켜기, 신청 승인, 준 상품 거두기. 되돌리기 어려운 것은 두 번 눌러야 된다 */
  payList() {
    const box = $('#adP'); if (!box) return; const key = JSON.stringify([PAY.sale, PAY.bad, PAY.asks, PAY.sold]); if (key === box._k) return; box._k = key;
    const when = t => new Date(+t).toLocaleString('ko-KR'), row = (t, bs, s) => `<div class="item ab"><b>${t}</b><span class="row">${bs}</span><small>${s}</small></div>`, bt = (act, t, u, x, sure) => `<button class="line" data-act="${act}" data-u="${safe(u || '')}" data-x="${safe(x || '')}" data-sure="${sure || ''}">${t}</button>`;
    const asks = Object.entries(PAY.asks).sort((a, b) => a[1].at - b[1].at), sold = Object.entries(PAY.sold).flatMap(([u, s]) => CASH.filter(c => s[c.id]).map(c => ({ u, c, e: s.e, at: s[c.id] }))).sort((a, b) => b.at - a.at);
    box.innerHTML = `<h3>현질</h3>` + (PAY.bad ? '<p class="msg">Firebase에 새 규칙을 붙여넣어야 쓸 수 있다</p>' : row(`판매 ${PAY.sale ? '켜짐' : '꺼짐'}`, PAY.sale ? bt('off', '끄기') : bt('on', '켜기', '', '', '한 번 더 누르면 켬'), '부모님이 된다고 한 뒤에만 켠다. 꺼져 있으면 아무도 신청할 수 없다')
      + `<h3>구매 신청 ${asks.length}</h3>` + (asks.map(([u, a]) => row(`${safe(nickOf(a.e))}, ${PAY.item(a.item).name}`, bt('ok', '승인', u, a.no, '한 번 더 누르면 승인') + bt('no', '거절', u), `신청 번호 ${+a.no}, ${won(PAY.item(a.item).won)}, ${when(a.at)}. 돈이 들어온 것을 확인하고 승인한다`)).join('') || '<p class="dim">아직 없다</p>')
      + `<h3>준 상품</h3>` + (sold.map(s => row(`${safe(nickOf(s.e))}, ${s.c.name}`, bt('back', '거두기', s.u, s.c.id, '한 번 더 누르면 거둠'), `${won(s.c.won)}, ${when(s.at)}`)).join('') || '<p class="dim">아직 없다</p>'));
    box.onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; Snd.ui(); if (b.dataset.sure) { b.textContent = b.dataset.sure; b.dataset.sure = ''; return; }
      b.disabled = true; const { act, u, x } = b.dataset, r = await (act === 'on' || act === 'off' ? PAY.sell(act === 'on') : act === 'ok' ? PAY.allow(u, +x) : act === 'no' ? PAY.deny(u) : PAY.take(u, x)); b.disabled = false; const m = $('#adM'); if (m) m.textContent = r; this.payList();
    };
  }
});
