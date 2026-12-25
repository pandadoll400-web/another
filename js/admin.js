/* 어드민. 관리자 계정에서만 보이고, 서버 규칙도 그 계정의 쓰기만 받는다.
   시간제 어뷰즈는 아래 목록에 한 줄씩 더하고, 게임에서는 Abuse.on('영문이름')으로 지금 켜져 있는지 본다. */
const ABUSES = [
  { id: 'trophy2', name: '트로피 2배', desc: '모두가 이길 때 받는 트로피가 두 배가 된다', mins: [5, 10, 30] }
];
const LIMIT_MIN = 2;                             // 한정 글러브 판매 시간(분)
const clock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const refused = e => /permission/i.test(String(e && (e.code || e.message))) ? '서버가 거부했다. 콘솔에 규칙을 다시 붙여넣어야 한다' : '보내지 못했다. 인터넷을 확인하자';
const Abuse = {
  seen: '', limKey: '', hideT: 0,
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
  /* 새 신호가 왔을 때. 15초보다 오래된 글은 띄우지 않는다 */
  got() {
    const m = NET.live.msg; if (m && typeof m.text === 'string' && m.id !== this.seen) {
      this.seen = m.id; if (NET.now() - (+m.at || 0) < 15000) { const e = $('#notice'); $('#noticeT').textContent = m.text.slice(0, 80); e.hidden = false; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); clearTimeout(this.hideT); this.hideT = setTimeout(() => { e.hidden = true; }, 7000); Snd.tick(); }
    }
    this.tick();
  },
  tick() {
    const lim = limitedNow(), on = [...ABUSES.filter(a => this.on(a.id)).map(a => [a.name, this.left(a.id)]), ...lim.map(g => [`한정 글러브 ${g.name}`, this.left('lim_' + g.id)])], h = $('#events');
    h.hidden = !on.length || UI.name === 'admin' || typeof Cut !== 'undefined' && Cut.on; if (h.children.length !== on.length) h.innerHTML = '<span><i></i><b></b></span>'.repeat(on.length);
    on.forEach(([n, ms], i) => { const s = h.children[i]; s.firstChild.textContent = n; s.lastChild.textContent = clock(ms); });
    const k = lim.map(g => g.id).join(); if (k !== this.limKey) { this.limKey = k; if (UI.name === 'menu') UI.menu(); else if (UI.name === 'shop') { UI.gSel = lim.length ? lim[0].id : null; UI.shop(null, lim.length ? '한정 글러브가 들어왔다' : '한정 판매가 끝났다'); } }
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
      <p class="msg" role="status" id="adM"></p><div class="cols" id="adL"></div></section>`, () => {
      const say = $('.say'); say.onsubmit = async e => { e.preventDefault(); const t = $('#adT'), b = say.querySelector('.go'); if (b.disabled) return; b.disabled = true; const r = await Abuse.say(t.value); b.disabled = false; $('#adM').textContent = r || '모두에게 보냈다'; if (!r) t.value = ''; };
      $('#adL').onclick = async e => { const b = e.target.closest('[data-ab]'); if (!b || b.disabled) return; b.disabled = true; Snd.ui(); const r = await Abuse.set(b.dataset.ab, +b.dataset.min); const m = $('#adM'); if (m) m.textContent = r || (+b.dataset.min ? '모두에게 켰다' : '껐다'); b.disabled = false; Abuse.tick(); };
      this.adminList();
    });
  },
  adminList() {
    const box = $('#adL'); if (!box) return; if (!NET.admin) return this.menu(); $('#adN').textContent = `지금 접속 ${NET.online}명`;
    const rows = [...ABUSES, ...GLOVES.filter(g => g.r === 6).map(g => ({ id: 'lim_' + g.id, name: `한정 글러브 ${g.name}`, desc: `체력 +${g.hp}%, 데미지 +${g.dmg}%, 트로피 +${g.tro}%, ${won(g.price)}`, mins: [LIMIT_MIN] }))], key = rows.map(a => Abuse.on(a.id)).join();
    if (key !== this.listKey) { this.listKey = key; box.innerHTML = rows.map(a => `<div class="item ab"><b>${a.name}</b><span class="row">${Abuse.on(a.id) ? `<span class="num" data-left="${a.id}"></span><button class="line" data-ab="${a.id}" data-min="0">끄기</button>` : a.mins.map(m => `<button class="line" data-ab="${a.id}" data-min="${m}">${m}분</button>`).join('')}</span><small>${a.desc}</small></div>`).join(''); }
    box.querySelectorAll('[data-left]').forEach(e => { e.textContent = clock(Abuse.left(e.dataset.left)); });
  }
});
