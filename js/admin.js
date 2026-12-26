/* 어드민. 관리자 계정에서만 보이고, 서버 규칙도 그 계정의 쓰기만 받는다.
   시간제 어뷰즈는 아래 목록에 한 줄씩 더하고, 게임에서는 Abuse.on('영문이름')으로 지금 켜져 있는지 본다. */
const ABUSES = [
  { id: 'trophy2', name: '트로피 2배', desc: '모두가 이길 때 받는 트로피가 두 배가 된다', mins: [5, 10, 30] },
  { id: 'luck2', name: '네잎클로버', desc: '2배럭. 초희귀부터 두 배로 잘 나오고 상점이 5분마다 바뀐다', mins: [5, 10, 20] },
  { id: 'trophy3', name: '트로피 3배', desc: '모두가 이길 때 받는 트로피가 세 배가 된다. 2배와 같이 켜면 3배만 된다', mins: [5, 10, 30] },
  { id: 'luck4', name: '황금 클로버', desc: '4배럭. 영웅부터 네 배로 잘 나오고 상점이 5분마다 바뀐다', mins: [5, 10, 20] },
  { id: 'dmg14', name: '데미지 1.4배', desc: '모두의 주먹이 1.4배 세진다. 친구 대전에서는 켜지지 않는다', mins: [5, 10, 30] },
  { id: 'dojo', name: '어드민의 수련장', desc: '모두를 바로 수련장으로 부른다. 가만히 있는 상대를 때릴수록 능력이 오른다', mins: [3, 5, 10] }
];
const LIMIT_MIN = 2;                             // 한정 글러브 판매 시간(분)
const clock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const refused = e => /permission/i.test(String(e && (e.code || e.message))) ? '서버가 거부했다. 콘솔에 규칙을 다시 붙여넣어야 한다' : '보내지 못했다. 인터넷을 확인하자';
/* 이벤트 칸에 넣는 그림. 새 어뷰즈를 만들면 같은 이름으로 하나 더한다 */
const ART = {
  trophy2: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#fbe3a2"/><stop offset=".45" stop-color="#d9a441"/><stop offset="1" stop-color="#8a5a1c"/></linearGradient></defs><g stroke="#120c0a" stroke-width="3" stroke-linejoin="round"><path d="M17 13H7v6c0 8 5 13 13 14M47 13h10v6c0 8-5 13-13 14" fill="none" stroke-width="8"/><path d="M17 13H7v6c0 8 5 13 13 14M47 13h10v6c0 8-5 13-13 14" fill="none" stroke="#c48e36" stroke-width="3.4"/><path d="M15 6h34v14c0 12-7 20-17 20S15 32 15 20z" fill="url(#tg)"/><path d="M28 39h8v9h-8z" fill="#a87328"/><path d="M19 48h26v9H19z" fill="#5a2025"/></g><path d="M20 11c0 9 1 16 6 21" fill="none" stroke="#fff6d8" stroke-width="3" stroke-linecap="round" opacity=".8"/><text x="45" y="42" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="25" fill="#fff" stroke="#120c0a" stroke-width="6" stroke-linejoin="round" paint-order="stroke">x2</text></svg>`,
  luck2: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="lg" cx=".4" cy=".35"><stop offset="0" stop-color="#a5dc86"/><stop offset=".6" stop-color="#4f9b50"/><stop offset="1" stop-color="#245c37"/></radialGradient></defs><g stroke="#0d140e" stroke-width="2.6" stroke-linejoin="round"><path d="M31 32q-1 15-9 24" fill="none" stroke-width="7" stroke-linecap="round"/><path d="M31 32q-1 15-9 24" fill="none" stroke="#3d7d42" stroke-width="3" stroke-linecap="round"/>${[0, 90, 180, 270].map(r => `<path transform="rotate(${r + 45} 31 28)" d="M31 28C20 21 18 13 21 8.500c3-4 8-3 10 1 2-4 7-5 10-1 3 4.500 1 12.500-10 19.500z" fill="url(#lg)"/>`).join('')}</g><g stroke="#d6f0b8" stroke-width="1.5" stroke-linecap="round" opacity=".7">${[0, 90, 180, 270].map(r => `<path transform="rotate(${r + 45} 31 28)" d="M31 24V14"/>`).join('')}</g><text x="47" y="46" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="24" fill="#fff" stroke="#0d140e" stroke-width="6" stroke-linejoin="round" paint-order="stroke">x2</text></svg>`
};
Object.assign(ART, {
  trophy3: ART.trophy2.replace(/\btg\b/g, 'tg3').replace('>x2<', '>x3<'),
  luck4: ART.luck2.replace(/\blg\b/g, 'lg4').replace('>x2<', '>x4<').replace('#a5dc86', '#ffe9a6').replace('#4f9b50', '#d9a441').replace('#245c37', '#7a4f16').replace('#d6f0b8', '#fff6d8'),
  dmg14: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8545c"/><stop offset="1" stop-color="#7c141d"/></linearGradient></defs><g stroke="#120c0a" stroke-width="3" stroke-linejoin="round"><path d="M16 38C8 30 9 14 22 9c12-5 27-1 30 11 2 9-3 17-11 20z" fill="url(#dg)"/><path d="M17 37l24 4-3 13-20-4z" fill="#e2d6be"/><path d="M12 25c-5 2-6 10 1 12 6 1 11-2 13-7" fill="#a31c27"/></g><path d="M23 15c6-3 13-3 18 0" fill="none" stroke="#ffc9b8" stroke-width="3" stroke-linecap="round" opacity=".8"/><text x="38" y="45" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="20" fill="#fff" stroke="#120c0a" stroke-width="6" stroke-linejoin="round" paint-order="stroke">x1.4</text></svg>`,
  dojo: `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#120c0a" stroke-width="3" stroke-linejoin="round"><path d="M12 5h40v6H12z" fill="#8b949b"/><path d="M32 11l-9 9M32 11l9 9" fill="none"/><path d="M21 19h22q3 0 3 3v28q0 7-14 7t-14-7V22q0-3 3-3z" fill="#a31c27"/><path d="M18 29h28v8H18z" fill="#e2d6be"/></g><path d="M24 23v27" stroke="#ff9c8a" stroke-width="3" stroke-linecap="round" opacity=".6"/></svg>`
});
const TILE_COL = { luck2: '#6fae62', luck4: '#f0c85a', dmg14: '#d8505a', dojo: '#7f9fb8' };
const miniArt = (cv, g) => { const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(gloveArt(g), 0, 0, cv.width, cv.height); };
const GIFT_DAYS = 30, GIFT_MAX = 100000000, nickKey = email => String(email).split('@')[0];
const Abuse = {
  seen: '', limKey: '', tileKey: '', hideT: 0,
  left(id) { const e = NET.live.ev && +NET.live.ev[id] || 0; return Math.max(0, e - NET.now()); },
  on(id) { return this.left(id) > 0; },
  async set(id, min) {
    if (!NET.admin) return '관리자만 쓸 수 있다';
    try { if (min > 0) await NET.b.set('live/ev/' + id, Math.round(NET.now() + min * 60000)); else await NET.b.remove('live/ev/' + id); return ''; } catch (e) { return refused(e); }
  },
  async say(text) {
    text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!NET.admin) return '관리자만 쓸 수 있다'; if (!text) return '보낼 글을 적자';
    try { await NET.b.set('live/msg', { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, at: NET.b.TS }); return ''; } catch (e) { return refused(e); }
  },
  /* 돈 보내기: 받을 사람의 계정 이름표를 붙여 두면 그 사람의 게임이 접속했을 때 한 번만 받는다 */
  async gift(name, money) {
    if (!NET.admin) return '관리자만 쓸 수 있다';
    try { await NET.b.set(`live/ev/gift_${Math.round(NET.now()).toString(36)}_${Math.random().toString(36).slice(2, 7)}_${nickKey(nickEmail(name))}`, money); return ''; } catch (e) { return refused(e); }
  },
  giftAge(id) { return NET.now() - parseInt(id.split('_')[1], 36); },
  claim() {
    if (!NET.user || !NET.synced || NET.kicked || !NET.live.ev) return; const d = Save.d, me = nickKey(NET.user.email), old = GIFT_DAYS * 864e5; let sum = 0;
    for (const id in NET.live.ev) { const q = id.split('_'), n = Math.floor(+NET.live.ev[id]); if (q[0] !== 'gift' || q[3] !== me || d.gifts.includes(id) || !(n > 0 && n <= GIFT_MAX) || !(this.giftAge(id) < old)) continue; d.gifts.push(id); sum += n; }
    if (!sum) return; d.gifts = d.gifts.filter(id => this.giftAge(id) < old * 2); d.money += sum; Save.put(); NET.flush().catch(() => { }); this.notice(`${won(sum)}을 받았다`); Snd.buy(); if (!['account', 'admin'].includes(UI.name)) NET.changed(true);
  },
  notice(text) {
    const e = $('#notice'); $('#noticeT').textContent = text; e.hidden = false; e.classList.remove('in'); e.classList.toggle('calm', !!Save.d.calm); void e.offsetWidth; e.classList.add('in'); clearTimeout(this.hideT); this.hideT = setTimeout(() => { e.hidden = true; }, 2000); setTimeout(() => Snd.anvil(), 260);
  },
  /* 새 신호가 왔을 때. 15초보다 오래된 글은 띄우지 않는다 */
  got() {
    const m = NET.live.msg; if (m && typeof m.text === 'string' && m.id !== this.seen) {
      this.seen = m.id; if (NET.now() - (+m.at || 0) < 15000) this.notice(m.text.slice(0, 80));
    }
    this.tick();
  },
  /* 수련장이 열리면 메뉴에 있는 사람을 바로 부른다. 경기나 입력을 하던 사람은 메뉴로 나왔을 때 온다. 켠 사람은 메뉴의 단추로 들어간다 */
  called: 0,
  call() {
    const on = this.on('dojo'), k = on ? NET.live.ev.dojo : 0; if (!on) { if (Game.mode === 'fight' && Game.cfg.kind === 'dojo') Game.endDojo(); return; }
    if (this.called === k || NET.admin || Cut.on || VS.on || Game.mode !== 'menu' || !['menu', 'shop', 'card', 'road', 'endless', 'options', 'howto', 'friend', 'friendEnd', 'dojoEnd'].includes(UI.name)) return;
    this.called = k; Game.dojo(); this.notice('어드민의 수련장으로 불려 왔다');
  },
  tick() {
    this.claim(); this.call();
    const lim = limitedNow(), on = [...ABUSES.filter(a => this.on(a.id)).map(a => ({ id: a.id, name: a.name })), ...lim.map(g => ({ id: 'lim_' + g.id, name: '한정 글러브 ' + g.name, g }))], h = $('#events');
    h.hidden = !on.length || UI.name === 'admin' || typeof Cut !== 'undefined' && Cut.on; h.classList.toggle('many', on.length > 3); h.classList.toggle('fight', Game.mode === 'fight');
    const key = on.map(q => q.id).join(); if (key !== this.tileKey) {
      this.tileKey = key; h.innerHTML = on.map(q => `<div class="tile" role="img" aria-label="${q.name}" style="--r:${q.g ? RARITY[6].col : TILE_COL[q.id] || '#c9a45c'}">${q.g ? '<canvas width="112" height="112"></canvas>' : ART[q.id] || ''}<b></b></div>`).join(''); on.forEach((q, i) => { if (q.g) miniArt(h.children[i].firstChild, q.g); });
    }
    on.forEach((q, i) => { const b = h.children[i].lastChild, ms = this.left(q.id); b.textContent = clock(ms).padStart(5, '0'); b.classList.toggle('soon', ms <= 10000); });
    const k = lim.map(g => g.id).join() + '/' + (UI.name === 'menu' && [lucky(), this.on('dojo')]); if (k !== this.limKey) { const was = this.limKey.split('/')[0]; this.limKey = k; if (UI.name === 'menu') UI.menu(); else if (UI.name === 'shop' && was !== k.split('/')[0]) { UI.gSel = lim.length ? lim[0].id : null; UI.shop(null, lim.length ? '한정 글러브가 들어왔다' : '한정 판매가 끝났다'); } }
    document.querySelectorAll('[data-lim]').forEach(e => { e.textContent = clock(this.left('lim_' + e.dataset.lim)); });
    if (UI.name === 'admin') UI.adminList();
  }
};
setInterval(() => { if (typeof Game !== 'undefined' && Game.ready) Abuse.tick(); }, 500);

Object.assign(UI, {
  admin() {
    if (!NET.admin) return this.menu(); if (this.name === 'admin') return this.adminList();     // 글을 쓰는 중에는 입력 칸을 다시 그리지 않는다
    Game.mode = 'menu'; this.preview = null; this.listKey = '';
    this.show('admin', `<section class="screen"><div class="top"><h2>어드민</h2><button class="back" data-go="menu">뒤로</button></div><p class="dim num" id="adN"></p><div class="rule"></div>
      <form class="login say"><label>모두에게 보낼 글<input id="adT" maxlength="80" autocomplete="off" placeholder="모두의 화면 위쪽에 뜬다"></label><div class="row"><button class="go">보내기</button></div></form>
      <form class="login say gift"><label>돈 받을 닉네임<input id="gN" maxlength="12" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label>금액(원)<input id="gA" inputmode="numeric" maxlength="11" autocomplete="off"></label><div class="row"><button class="go">돈 보내기</button></div></form>
      <p class="msg" role="status" id="adM"></p><div class="cols" id="adL"></div></section>`, () => {
      const say = $('.say'); say.onsubmit = async e => { e.preventDefault(); const t = $('#adT'), b = say.querySelector('.go'); if (b.disabled) return; b.disabled = true; const r = await Abuse.say(t.value); b.disabled = false; $('#adM').textContent = r || '모두에게 보냈다'; if (!r) t.value = ''; };
      const gf = $('.gift'), gN = $('#gN'), gA = $('#gA'), gB = gf.querySelector('.go'); let sure = ''; const calm = () => { sure = ''; gB.textContent = '돈 보내기'; };
      gN.oninput = calm; gA.oninput = () => { calm(); const n = +gA.value.replace(/\D/g, ''); gA.value = n ? n.toLocaleString('ko-KR') : ''; };
      gf.onsubmit = async e => {                 // 되돌릴 수 없으므로 한 번 더 누르게 한다
        e.preventDefault(); if (gB.disabled) return; const name = gN.value.trim(), n = +gA.value.replace(/\D/g, ''), M = $('#adM');
        if (!NICK_RE.test(name)) { M.textContent = '닉네임을 다시 확인하자'; return; } if (!(n > 0 && n <= GIFT_MAX)) { M.textContent = '1원부터 1억 원까지 보낼 수 있다'; return; }
        const on = NET.names.includes(name.toLowerCase()); if (sure !== name + n) { sure = name + n; gB.textContent = '한 번 더 누르면 보낸다'; M.textContent = `${name}에게 ${won(n)}. ${on ? '지금 접속 중이다' : '지금은 접속해 있지 않다. 닉네임이 맞는지 확인하자'}`; return; }
        gB.disabled = true; const r = await Abuse.gift(name, n); gB.disabled = false; calm(); M.textContent = r || `${name}에게 ${won(n)}을 보냈다. ${on ? '곧 받는다' : '다음에 접속하면 받는다'}`; if (!r) gN.value = gA.value = '';
      };
      for (const id in NET.live.ev || {}) if (id.startsWith('gift_') && !(Abuse.giftAge(id) < GIFT_DAYS * 864e5)) NET.b.remove('live/ev/' + id).catch(() => { });
      $('#adL').onclick = async e => { const b = e.target.closest('[data-ab]'); if (!b || b.disabled) return; b.disabled = true; Snd.ui(); const r = await Abuse.set(b.dataset.ab, +b.dataset.min); const m = $('#adM'); if (m) m.textContent = r || (+b.dataset.min ? '모두에게 켰다' : '껐다'); b.disabled = false; Abuse.tick(); };
      this.adminList();
    });
  },
  adminList() {
    const box = $('#adL'); if (!box) return; if (!NET.admin) return this.menu(); $('#adN').textContent = `지금 접속 ${NET.online}명`;
    const rows = [...ABUSES, ...GLOVES.filter(g => g.r === 6).map(g => ({ id: 'lim_' + g.id, name: `한정 글러브 ${g.name}`, desc: `체력 +${g.hp}%, 데미지 +${g.dmg}%, 트로피 +${g.tro}%, ${won(g.price)}`, mins: [LIMIT_MIN], g }))], key = rows.map(a => Abuse.on(a.id)).join();
    if (key !== this.listKey) { this.listKey = key; box.innerHTML = rows.map(a => `<div class="item ab"><b>${a.g ? `<canvas width="72" height="72" data-mini="${a.g.id}"></canvas>` : ART[a.id] || ''}${a.name}</b><span class="row">${Abuse.on(a.id) ? `<span class="num" data-left="${a.id}"></span><button class="line" data-ab="${a.id}" data-min="0">끄기</button>` : a.mins.map(m => `<button class="line" data-ab="${a.id}" data-min="${m}">${m}분</button>`).join('')}</span><small>${a.desc}</small></div>`).join(''); box.querySelectorAll('[data-mini]').forEach(e => miniArt(e, gloveOf(e.dataset.mini))); }
    box.querySelectorAll('[data-left]').forEach(e => { e.textContent = clock(Abuse.left(e.dataset.left)); });
  }
});
