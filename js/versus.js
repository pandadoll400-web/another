/* 친구 대전. 방을 만든 쪽이 경기를 계산하고, 들어온 쪽은 입력을 보내고 받은 상태를 그린다.
   두 기기를 직접 잇고(WebRTC), 안 되면 서버를 거친다. 들어온 쪽 화면은 좌우를 뒤집어 자기가 왼쪽에 선다. */
const RIVAL_LOOK = { skin: [198, 146, 112], trunk: IVORY, trim: RED, boot: [120, 112, 100], hair: [92, 80, 72], bulk: 1.06 };
const r3 = v => Math.round(v * 1000) / 1000, num = (v, d = 0) => Number.isFinite(+v) ? +v : d;

/* 연결 하나. 방이 바뀌면 새로 만든다 */
class Link {
  constructor(code, host, cb) { this.p = 'rooms/' + code; this.host = host; this.me = host ? 'h' : 'g'; this.you = host ? 'g' : 'h'; this.cb = cb; this.offs = []; this.n = 0; this.seen = 0; this.sn = 0; this.lastS = -1; this.mode = ''; this.dead = false; }
  on(path, f) { this.offs.push(NET.b.on(`${this.p}/${path}`, v => { if (!this.dead && v !== null) f(v); }, () => { })); }
  put(path, v) { return NET.b.set(`${this.p}/x/${this.me}/${path}`, v).catch(() => { }); }
  async connect() {
    let pc = null; if (this.host) this.timer = setTimeout(() => this.decide('relay'), 7000); else this.on('x/h/mode', m => this.up(m));
    try {
      if (window.NO_P2P) throw 0;
      pc = this.pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] });
      const wire = ch => { this[ch.label] = ch; ch.onmessage = e => this.take(e.data); ch.onopen = () => { if (this.host && this.r && this.s && this.r.readyState === 'open' && this.s.readyState === 'open') this.decide('p2p'); else if (this.mode === 'p2p') this.flush(); }; ch.onclose = () => { if (!this.dead && this.mode === 'p2p') this.cb.lost(); }; };
      const ice = () => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
      const local = async d => { await pc.setLocalDescription(d); await ice(); if (!this.dead) this.put('sig', JSON.stringify(pc.localDescription)); };
      if (this.host) { wire(pc.createDataChannel('r')); wire(pc.createDataChannel('s', { ordered: false, maxRetransmits: 0 })); let got = false; this.on('x/g/sig', v => { if (!got) { got = true; pc.setRemoteDescription(JSON.parse(v)).catch(() => { }); } }); await local(await pc.createOffer()); }
      else { pc.ondatachannel = e => wire(e.channel); let got = false; this.on('x/h/sig', async v => { if (got) return; got = true; try { await pc.setRemoteDescription(JSON.parse(v)); await local(await pc.createAnswer()); } catch (e) { } }); }
    } catch (e) { if (this.host && !this.dead) this.decide('relay'); }
  }
  decide(m) { if (this.mode || this.dead) return; clearTimeout(this.timer); this.put('mode', m); this.up(m); }
  up(m) {
    if (this.mode || this.dead) return; this.mode = m === 'p2p' ? 'p2p' : 'relay'; this.wait = [];
    if (this.mode === 'relay') {
      if (this.pc) { this.pc.close(); this.pc = null; }
      this.on(`x/${this.you}/q`, q => { for (const k of Object.keys(q).sort()) { const n = +k.slice(1); if (n > this.seen) { this.seen = n; this.take(q[k]); } } }); this.on(`x/${this.you}/s`, v => this.take(v));
    }
    this.cb.up();
  }
  take(raw) { if (this.dead) return; let o; try { o = JSON.parse(raw); } catch (e) { return; } if (!o || typeof o !== 'object') return; if (o.k === 's') { if (!(o.n > this.lastS)) return; this.lastS = o.n; } this.cb.msg(o); }
  flush() { while (this.wait.length && this.r && this.r.readyState === 'open') this.r.send(this.wait.shift()); }
  send(o) {
    if (this.dead || !this.mode) return; const s = JSON.stringify(o);
    if (this.mode === 'p2p') { this.wait.push(s); this.flush(); return; }
    const n = ++this.n, key = i => 'k' + String(i).padStart(7, '0'); this.put('q/' + key(n), s); if (n > 40) this.put('q/' + key(n - 40), null);
  }
  snap(o) { if (this.dead || !this.mode) return; o.n = ++this.sn; const s = JSON.stringify(o); if (this.mode === 'p2p') { if (this.s && this.s.readyState === 'open' && this.s.bufferedAmount < 20000) this.s.send(s); } else if ((this.fly || 0) < 2) { this.fly = (this.fly || 0) + 1; this.put('s', s).then(() => { this.fly--; }); } }   // 밀리면 쌓지 않고 건너뛴다
  close() {
    if (this.dead) return; this.send({ k: 'bye' }); this.dead = true; clearTimeout(this.timer); for (const f of this.offs) f(); const pc = this.pc, p = this.host ? this.p : this.p + '/g', b = NET.b;
    setTimeout(() => { if (pc) pc.close(); b.offDisc(p); b.remove(p).catch(() => { }); }, 900);
  }
}

const VS = {
  link: null, host: false, code: '', fair: false, peer: null, playing: false, inp: { mv: 0, g: false, w: '' }, again: [false, false], rx: 0, acc: 0, pingT: 0, seqR: 0,
  get on() { return !!this.link; }, get guest() { return !!this.link && !this.host && Game.cfg && Game.cfg.kind === 'versus'; },
  profile() { const d = Save.d; return { name: NET.user.name, st: d.st, glove: myGlove().id, equip: d.equip, w: d.vs.w, l: d.vs.l }; },
  clean(p) {                                     // 상대가 보낸 값은 정해진 범위로 맞춘다
    p = p && typeof p === 'object' ? p : {}; const st = {}, q = p.st || {}; for (const k of ['pow', 'spd', 'hp', 'sta']) st[k] = clamp(Math.floor(num(q[k])), 0, TRAIN_MAX);
    return { name: NICK_RE.test(p.name) ? p.name : '상대', st, glove: gloveOf(p.glove).id, equip: (Array.isArray(p.equip) ? p.equip : []).slice(0, 2).filter(id => SKILLS.some(s => s.id === id)), w: Math.max(0, Math.floor(num(p.w))), l: Math.max(0, Math.floor(num(p.l))) };
  },
  /* 친구가 낀 결제 글러브와 VIP는 서버에서 확인한다. 산 적이 없으면 기본 글러브로 싸운다 */
  async prove(p) {
    let paid = null; try { const who = await inTime(NET.b.get(`rooms/${this.code}/${this.host ? 'g' : 'h'}/u`), 5000); if (who) paid = await inTime(NET.b.get('paid/' + who), 5000); } catch (e) { }
    if (gloveOf(p.glove).cash && !(paid && paid[p.glove])) p.glove = 'basic'; p.vip = vipOf(paid).name;
  },
  open(code, host) {
    const mine = this.link = new Link(code, host, { up: () => { this.rx = performance.now(); mine.send({ k: 'hi', p: this.profile() }); }, msg: o => { if (this.link === mine) { this.rx = performance.now(); this.take(o); } }, lost: () => { if (this.link === mine) this.ended('lost'); } });
    this.host = host; this.code = code; this.peer = null; this.playing = false; this.again = [false, false]; return mine;
  },
  async create() {
    if (!NET.user) return ''; this.leave(); const u = { u: NET.user.uid, n: NET.user.name.slice(0, 12) };
    for (let i = 0; i < 4; i++) {
      const code = String(100000 + Math.floor(Math.random() * 900000)), p = 'rooms/' + code;
      try { await inTime(NET.b.set(p, { h: u, at: NET.b.TS }), 8000); } catch (e) { if (/permission/i.test(String(e && (e.code || e.message))) && i < 3) continue; return '방을 만들지 못했다. 잠시 뒤에 다시 해 보자.'; }
      NET.b.onDisc(p); const L = this.open(code, true); let come = false; L.on('g', () => { if (!come) { come = true; L.connect(); UI.friendWait('친구가 들어왔다. 연결하는 중'); } }); L.offs.push(NET.b.on(p + '/g', v => { if (!v && come && !L.dead && !L.mode) this.ended('bye'); }, () => { })); return '';
    }
  },
  async join(code) {
    code = String(code).replace(/\D/g, ''); if (code.length !== 6) return '코드는 숫자 6자리다.'; if (!NET.user) return ''; this.leave();
    const p = `rooms/${code}/g`; try { await inTime(NET.b.set(p, { u: NET.user.uid, n: NET.user.name.slice(0, 12) }), 8000); } catch (e) { return '방이 없거나 이미 시작했다. 코드를 다시 확인하자.'; }
    NET.b.onDisc(p); const L = this.open(code, false); L.offs.push(NET.b.on(`rooms/${code}/h`, v => { if (!v && !L.dead && !L.mode) this.ended('bye'); }, () => { if (!L.dead && !L.mode) this.ended('bye'); })); L.connect(); return '';
  },
  leave() { const L = this.link; if (!L) return; this.link = null; this.playing = false; L.close(); },
  /* quit: 상대가 나감, lost: 연결이 끊김 */
  ended(why) {
    if (!this.link) return; const live = this.playing && Game.fight && !Game.fight.over; this.leave(); if (live && why === 'bye') { Save.d.vs.w++; Save.put(); }
    if (live || !['result'].includes(UI.name)) { Game.stopFight(); UI.friendEnd(live && why === 'bye' ? '승리' : '연결 끝', why === 'bye' ? '상대가 링을 떠났다.' : '연결이 끊겼다. 이 경기는 세지 않는다.'); }
    else { const b = $('#vAgain'), m = $('.msg'); if (b) b.disabled = true; if (m) m.textContent = '상대가 나갔다.'; }
  },
  boxer(p, x, dir, mine) {
    const g = gloveOf(p.glove), b = new Boxer(p.name, this.fair ? { pow: 4, spd: 4, hp: 4, sta: 4 } : p.st, gloveLook(g, mine ? PLAYER_LOOK : { ...PLAYER_LOOK, ...RIVAL_LOOK }), x, dir);
    if (!this.fair) { b.maxHp *= 1 + g.hp / 100; b.hp = b.maxHp; b.pow *= 1 + g.dmg / 100; b.toxic = g.id === 'toxin'; } return b;
  },
  begin() {                                      // 양쪽이 같은 때에 시작
    this.again = [false, false]; this.inp = { mv: 0, g: false, w: '' }; this.sentI = ''; this.playing = true; this.warned = false; const mine = this.clean(this.profile()), p = this.peer;
    Game.start({ kind: 'versus', i: 0, me: this.boxer(mine, 490, 1, true), you: this.boxer(p, 790, -1, false), foe: { name: p.name, tag: `${p.vip ? p.vip + ', ' : ''}${p.w}승 ${p.l}패, ${gloveOf(p.glove).name}`, venue: 1 } }); Game.fight.versus = true;
  },
  ready(i) { this.again[i] = true; if (this.host && this.again[0] && this.again[1]) { this.link.send({ k: 'start', fair: this.fair }); this.begin(); } },
  take(o) {
    const g = Game.fight;
    if (o.k === 'hi') { if (this.peer) return; const L = this.link; this.peer = this.clean(o.p); this.proof = this.prove(this.peer); if (this.host) this.proof.then(() => { if (this.link !== L) return; L.send({ k: 'start', fair: this.fair }); this.begin(); }); }
    else if (o.k === 'bye') this.ended('bye');
    else if (o.k === 'again') this.ready(1);
    else if (this.host) {
      if (o.k === 'i') this.inp = { mv: -clamp(Math.sign(num(o.mv)), -1, 1), g: !!o.g, w: EVADES.includes(o.w) && o.w !== 'lean' ? o.w : '' };
      else if (o.k === 'a' && this.playing && g && !Upper.on) {
        if (g.phase === 'count') { if (g.down === Game.foe) g.tapRise(Game.foe); }
        else if (o.id === 'venom') g.morph(Game.foe); else if (EVADES.includes(o.id)) g.evade(Game.foe, o.id); else if (MOVES[o.id] && (this.peer.equip.includes(o.id) || !SKILLS.some(s => s.id === o.id))) g.act(Game.foe, o.id);
      }
    }
    else if (o.k === 'start' && this.peer) { const L = this.link; this.fair = !!o.fair; this.proof.then(() => { if (this.link === L) this.begin(); }); }
    else if (o.k === 's' && this.playing && g) this.apply(o);
    else if (o.k === 'e' && this.playing && g) this.event(o);
  },
  /* 경기 사건을 글로 바꿔 보낸다. 선수는 @, 기술은 # */
  tell(e, q) {
    const g = Game.fight, o = { k: 'e', e }; for (const k in q || {}) { const v = q[k]; if (v === g.a) o[k] = '@b'; else if (v === g.b) o[k] = '@a'; else if (k === 'm') o.m = '#' + Object.keys(MOVES).find(i => MOVES[i] === v); else o[k] = typeof v === 'number' ? r3(v) : v; }
    if (e === 'over') { o.win = !q.win; } this.link.send(o);
  },
  event(o) {
    const g = Game.fight, q = {}; for (const k in o) { const v = o[k]; q[k] = v === '@a' ? g.a : v === '@b' ? g.b : k === 'm' ? MOVES[String(v).slice(1)] : v; }
    if (['swing', 'evade', 'hit', 'blocked', 'broken', 'slip', 'whiff', 'down', 'rise', 'refuse', 'morph'].includes(o.e) && !(q.f instanceof Boxer)) return; if (['hit', 'blocked', 'broken', 'slip'].includes(o.e) && !(q.m && q.o instanceof Boxer)) return; if (o.e === 'swing' && !MOVES[q.id]) return;
    if (o.e === 'hit') q.o.flash = .55;
    if (o.e === 'round') { g.round = num(o.n, 1); [[g.a, 490, 1], [g.b, 790, -1]].forEach(([f, x, d]) => { f.x = f.tx = x; f.tv = 0; f.dir = d; f.feet = null; }); }
    if (o.e === 'over') { if (g.over) return; g.over = { win: !!o.win, how: o.how === 'KO' ? 'KO' : '판정', w: o.win ? g.a : g.b, round: num(o.round, 1) }; g.phase = 'over'; g.a.cards = num(this.cards && this.cards[0]); g.b.cards = num(this.cards && this.cards[1]); }
    if (o.e === 'count') q.n = num(o.n); if (o.e === 'break') q.next = num(o.next, 2);
    Game.event(o.e, q);
  },
  pack(f) {
    const cd = {}; for (const k in f.cd) if (f.cd[k] > 0) cd[k] = r3(f.cd[k]); const v = this.pv && this.pv.get(f), dt = this.dtS || .033, vx = v === undefined ? 0 : (f.x - v) / dt; (this.pv = this.pv || new Map()).set(f, f.x);
    return { x: r3(f.x), v: Math.round(clamp(vx, -900, 900)), d: f.dir, hp: r3(f.hp), st: r3(f.st), sp: r3(f.spirit), dn: f.downs, s: f.state, t: r3(f.t), lk: r3(f.lock), m: f.move, i: f.hitI, an: f.anim, at: r3(f.animT), q: f.seq || 0, sd: r3(f.speed || 1), cb: f.combo, ld: f.landed, cd, c: f.cards, lm: r3(f.limp || 0), vn: r3(f.venom), ps: r3(Math.max(0, f.poison)) };
  },
  apply(o) {
    const g = Game.fight; if (!o.a || !o.b) return;
    for (const [f, s] of [[g.a, o.b], [g.b, o.a]]) {
      f.tx = 1280 - num(s.x, 640); f.tv = -num(s.v); f.age = 0; f.dir = s.d > 0 ? -1 : 1; f.hp = num(s.hp); f.st = num(s.st); f.spirit = num(s.sp); f.downs = num(s.dn); f.combo = num(s.cb); f.landed = num(s.ld); f.limp = num(s.lm); f.venom = clamp(num(s.vn), 0, VENOM.time); f.poison = num(s.ps); f.cards = num(s.c); f.lock = num(s.lk); f.speed = num(s.sd, 1); f.cd = s.cd && typeof s.cd === 'object' ? s.cd : {};
      if (MOVES[s.m]) f.move = s.m; f.hitI = num(s.i); const t = num(s.t); f.state = s.s === 'punch' && !f.move ? 'idle' : String(s.s);
      if (f.rq !== s.q) { f.rq = s.q; if (MOTIONS[s.an]) { f.play(s.an); f.animT = num(s.at); } f.t = t; } else if (Math.abs(f.t - t) > .1) f.t = t;
    }
    if (!g.over) { g.phase = String(o.ph); g.time = clamp(num(o.tm), 0, 60); g.round = num(o.r, 1); g.count = num(o.ct); g.mash = num(o.ms); g.down = o.dw === 'a' ? g.b : o.dw === 'b' ? g.a : null; this.cards = [g.a.cards, g.b.cards]; }
  },
  /* 들어온 쪽: 다음 상태가 올 때까지 움직임을 이어 그린다 */
  puppet(dt) {
    const g = Game.fight; g.pt += dt; if (g.phase === 'fight') g.time = Math.max(0, g.time - dt);
    for (const f of [g.a, g.b]) { f.t += dt * (f.state === 'punch' ? f.speed || 1 : 1); f.flash = Math.max(0, f.flash - dt * 6); if (f.tx === undefined) continue;
      f.age += dt; const to = f.tx + f.tv * Math.min(f.age, .1), d = to - f.x; f.x = Math.abs(d) > 170 ? to : f.x + d * Math.min(1, dt * 24); }
  },
  act(id) { this.link.send({ k: 'a', id }); },
  tick(real) {
    const L = this.link; if (!L.mode) return; const now = performance.now(), quiet = now - this.rx;
    if (quiet > 10000) { this.ended('lost'); return; }
    if (this.playing && quiet > 1800 && !(Game.note && Game.note.l > .3)) Game.say('상대를 기다리는 중', .6);
    this.pingT += real; if (this.pingT > .5) { this.pingT = 0; L.send({ k: 'p' }); }
    if (!this.playing || !Game.fight) return;
    if (this.host) { this.acc += real; const gap = L.mode === 'p2p' ? 1 / 31 : 1 / 20; if (this.acc >= gap) { this.dtS = this.acc; this.acc = 0; const g = Game.fight; L.snap({ k: 's', a: this.pack(g.a), b: this.pack(g.b), ph: g.phase, tm: r3(g.time), r: g.round, ct: g.count, ms: r3(g.mash), dw: g.down === g.a ? 'a' : g.down === g.b ? 'b' : '' }); } }
    else { const h = Game.held, s = JSON.stringify({ k: 'i', mv: (h.right ? 1 : 0) - (h.left ? 1 : 0), g: !!h.guard, w: h.dodge }); if (s !== this.sentI) { this.sentI = s; L.send(JSON.parse(s)); } }
  }
};
addEventListener('pagehide', () => { if (VS.link) VS.link.send({ k: 'bye' }); });

Object.assign(UI, {
  friend(_, msg) {
    Game.mode = 'menu'; this.preview = null; if (VS.on) VS.leave();
    if (!NET.user) { this.after = 'friend'; this.account(0); const m = $('.msg'); if (m && !m.textContent) m.textContent = '친구 대전은 로그인하면 할 수 있다.'; return; }
    const v = Save.d.vs;
    this.show('friend', `<section class="screen"><div class="top"><h2>친구 대전</h2><button class="back" data-go="menu">뒤로</button></div><p class="dim num">친구 상대 ${v.w}승 ${v.l}패</p><div class="rule"></div>
      <h3>방 만들기</h3><div class="tabs"><button id="fO" class="${VS.fair ? '' : 'on'}">내 능력 그대로</button><button id="fF" class="${VS.fair ? 'on' : ''}">같은 조건</button></div>
      <p class="dim acctLine">${VS.fair ? '훈련과 글러브 효과를 빼고 똑같은 몸으로 싸운다. 장착한 기술은 쓸 수 있다.' : '훈련한 능력과 글러브 효과를 그대로 쓴다.'}</p><button class="go" id="fC">방 만들기</button>
      <form class="login join"><h3>친구 방에 들어가기</h3><div class="row"><input id="fJ" inputmode="numeric" maxlength="6" placeholder="코드 6자리" aria-label="방 코드" autocomplete="off"><button class="line">들어가기</button></div><p class="msg" role="status">${msg || ''}</p></form>
      <p class="dim acctLine">돈과 트로피는 걸리지 않는다. 두 기기를 직접 연결하므로 아는 사람하고만 하자.</p></section>`, () => {
      const say = s => { const m = $('.join .msg'); if (m) m.textContent = s; }, hold = v => this.el.querySelectorAll('button').forEach(b => b.disabled = v);
      $('#fO').onclick = () => { VS.fair = false; Snd.ui(); this.friend(); }; $('#fF').onclick = () => { VS.fair = true; Snd.ui(); this.friend(); };
      const go = async (p, done) => { Snd.unlock(); Snd.ui(); hold(true); say('연결하는 중'); const r = await p; if (this.name !== 'friend') { if (!r) VS.leave(); return; } hold(false); if (r) say(r); else done(); };
      $('#fC').onclick = () => go(VS.create(), () => this.friendWait()); $('.join').onsubmit = e => { e.preventDefault(); go(VS.join($('#fJ').value), () => { if (VS.on && !VS.playing) this.friendWait('방에 들어왔다. 연결하는 중'); }); };
      if (document.activeElement) document.activeElement.blur();
    });
  },
  friendWait(msg) {
    if (!VS.on || VS.playing) return;
    this.show('friendWait', `<section class="screen center"><p class="dim">방 코드</p><p class="code num">${VS.code.slice(0, 3)} ${VS.code.slice(3)}</p><div class="rule"></div><p class="msg" role="status">${msg || '친구에게 이 숫자를 알려주자. 들어오면 바로 시작한다.'}</p><button class="line" id="wX" style="margin-top:22px">취소</button></section>`, () => { $('#wX').onclick = () => { VS.leave(); this.friend(); }; });
  },
  friendEnd(t, msg) { Game.mode = 'menu'; this.preview = null; this.show('friendEnd', `<section class="screen center"><h1>${t}</h1><div class="rule"></div><p class="dim">${msg}</p><div class="row" style="justify-content:center;margin-top:22px"><button class="go" data-go="friend">친구 대전</button><button class="line" data-go="menu">메뉴</button></div></section>`); },
  friendResult(o) {
    const { me, foe } = Game, v = Save.d.vs; this.preview = null;
    this.show('result', `<section class="screen center"><h1>${o.win ? '승리' : '패배'}</h1><div class="rule"></div><p class="dim">${safe(foe.name)}, ${o.how === 'KO' ? `${o.round}라운드 KO` : `판정 ${me.cards} 대 ${foe.cards}`}</p>
      <dl class="tally" style="margin-top:18px"><dt>맞힌 펀치</dt><dd>${me.landed} 대 ${foe.landed}</dd><dt>다운</dt><dd>${foe.downs} 대 ${me.downs}</dd><dt>친구 상대 전적</dt><dd>${v.w}승 ${v.l}패</dd></dl>
      <div class="row" style="justify-content:center"><button class="go" id="vAgain" ${VS.on ? '' : 'disabled'}>다시 하기</button><button class="line" id="vOut">나가기</button></div><p class="msg" role="status">${VS.on ? '' : '상대가 나갔다.'}</p></section>`, () => {
      $('#vAgain').onclick = e => { e.target.disabled = true; Snd.ui(); $('.msg').textContent = '상대의 대답을 기다리는 중'; VS.link.send({ k: 'again' }); VS.ready(0); }; $('#vOut').onclick = () => { VS.leave(); this.menu(); };
      this.wallet(false);
    });
  }
});
