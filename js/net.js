/* 온라인: 닉네임 로그인, 계정 저장, 접속 표시, 모두에게 보내는 신호.
   인터넷이 없거나 로그인하지 않아도 게임은 이 기기 저장으로 그대로 돌아간다. */
const FB_VERSION = '13.4.0';
const FB_CONFIG = {
  apiKey: 'AIzaSyA8HKIKUlb5P3j0QPwJ8L6cPStp9tclfKk', authDomain: 'jinmoon-1b77f.firebaseapp.com',
  databaseURL: 'https://jinmoon-1b77f-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'jinmoon-1b77f', storageBucket: 'jinmoon-1b77f.firebasestorage.app', messagingSenderId: '127605638855', appId: '1:127605638855:web:4f124d5ce69d832f9260e2'
};
const ADMIN_NICK = 'weqwxe3';                    // 서버 규칙에도 이 닉네임의 계정만 적혀 있다
const NICK_RE = /^[가-힣a-zA-Z0-9_]{2,12}$/;
/* 닉네임을 로그인용 주소로 바꾼다. 대소문자만 다른 닉네임은 같은 계정이다 */
function nickEmail(name) {
  const A = 'abcdefghijklmnopqrstuvwxyz234567'; let bits = 0, v = 0, out = '';
  for (const b of new TextEncoder().encode(name.toLowerCase())) { v = (v << 8 | b) & 0xffff; bits += 8; while (bits >= 5) { out += A[v >>> (bits - 5) & 31]; bits -= 5; } }
  if (bits) out += A[v << (5 - bits) & 31];
  return 'n' + out + '@anotherfighter.game';
}
/* 로그인용 주소를 닉네임으로 되돌린다. 신청한 사람이 남의 닉네임을 적을 수 없게 서버가 확인한 주소에서 읽는다 */
function nickOf(email) {
  const A = 'abcdefghijklmnopqrstuvwxyz234567', out = []; let bits = 0, v = 0;
  for (const c of String(email).split('@')[0].slice(1)) { v = (v << 5 | A.indexOf(c)) & 0xffff; bits += 5; if (bits >= 8) { bits -= 8; out.push(v >>> bits & 255); } }
  const s = new TextDecoder().decode(new Uint8Array(out)); return nickEmail(s) === email && NICK_RE.test(s) ? s : '알 수 없는 계정';
}
const AUTH_ERR = {
  'auth/email-already-in-use': '이미 있는 닉네임입니다', 'auth/weak-password': '비밀번호는 6자 이상이어야 합니다',
  'auth/invalid-credential': '닉네임이나 비밀번호가 맞지 않습니다. 처음이면 가입하기를 누르세요', 'auth/wrong-password': '비밀번호가 맞지 않습니다', 'auth/user-not-found': '없는 닉네임입니다. 가입하기를 누르세요',
  'auth/network-request-failed': '인터넷 연결을 확인하세요', 'auth/too-many-requests': '너무 많이 시도했습니다. 잠시 뒤에 다시 하세요', 'auth/operation-not-allowed': '서버에서 로그인이 꺼져 있습니다'
};
const inTime = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

async function firebaseBackend() {
  const V = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`, [A, U, D] = await Promise.all(['firebase-app', 'firebase-auth', 'firebase-database'].map(m => import(V + m + '.js')));
  const app = A.initializeApp(FB_CONFIG), auth = U.getAuth(app), db = D.getDatabase(app), ref = p => D.ref(db, p), me = u => u && { uid: u.uid, email: u.email, name: u.displayName || '' };
  let offset = 0; D.onValue(ref('.info/serverTimeOffset'), s => { offset = s.val() || 0; });
  return {
    TS: D.serverTimestamp(), now: () => Date.now() + offset,
    signUp: async (email, pw, name) => { const c = await U.createUserWithEmailAndPassword(auth, email, pw); try { await U.updateProfile(c.user, { displayName: name }); } catch (e) { /* 이름은 계정 저장에도 있다 */ } return { ...me(c.user), name }; },
    signIn: async (email, pw) => me((await U.signInWithEmailAndPassword(auth, email, pw)).user), signOut: () => U.signOut(auth), onAuth: cb => U.onAuthStateChanged(auth, u => cb(me(u))),
    get: async p => (await inTime(D.get(ref(p)), 12000)).val(), set: (p, v) => D.set(ref(p), v), update: (p, v) => D.update(ref(p), v), remove: p => D.remove(ref(p)),
    on: (p, cb, err) => D.onValue(ref(p), s => cb(s.val()), e => err && err(e)),
    onDisc: p => D.onDisconnect(ref(p)).remove(), offDisc: p => D.onDisconnect(ref(p)).cancel(), onConn: cb => D.onValue(ref('.info/connected'), s => cb(!!s.val()))
  };
}

const NET = {
  b: null, state: 'off', user: null, conn: false, synced: false, kicked: false, choice: null, live: {}, online: 0, names: [], paid: {}, offs: [], timer: 0, busy: false,
  acctKey: 'lastround.acct', device: Math.random().toString(36).slice(2) + Date.now().toString(36),
  get admin() { return !!this.user && this.user.email === nickEmail(ADMIN_NICK); },
  now() { return this.b ? this.b.now() : Date.now(); },
  /* 이 기기의 기록이 어느 계정의 어느 저장에서 이어진 것인지 {uid, at} */
  acct(v) {
    try { if (v === undefined) { const o = JSON.parse(localStorage.getItem(this.acctKey)); return o && o.uid ? o : null; } if (v) localStorage.setItem(this.acctKey, JSON.stringify(v)); else localStorage.removeItem(this.acctKey); } catch (e) { return null; }
  },
  async start() {
    if (this.state !== 'off') return; this.state = 'wait';
    try { this.use(await inTime((window.NET_BACKEND || firebaseBackend)(), 20000)); } catch (e) { this.state = 'off'; }
    this.changed();
  },
  use(b) {
    this.b = b; this.state = 'ready';
    b.on('live', v => { this.live = v && typeof v === 'object' ? v : {}; Abuse.got(); }, () => { });
    b.onConn(c => { this.conn = c; if (c && this.user && !this.kicked) { this.presence(); if (!this.synced && !this.choice && !this.syncing) this.sync(); } this.changed(); });
    b.onAuth(u => { if (u) this.enter(u); else if (this.user) this.exit(false); });
  },
  async auth(name, pw, fresh) {
    name = String(name || '').trim();
    if (!NICK_RE.test(name)) return '닉네임은 2~12자, 한글과 영문, 숫자, _만 쓸 수 있습니다';
    if (String(pw || '').length < 6) return '비밀번호는 6자 이상이어야 합니다';
    if (this.state !== 'ready') { this.start(); return '서버에 연결하는 중입니다. 잠시 뒤에 다시 누르세요'; }
    if (this.busy) return ''; this.busy = true;
    try { const u = await this.b[fresh ? 'signUp' : 'signIn'](nickEmail(name), pw, name); await this.enter({ ...u, name: u.name || name }); return ''; }
    catch (e) { return AUTH_ERR[e && e.code] || '잠시 뒤에 다시 하세요'; } finally { this.busy = false; }
  },
  enter(u) {
    if (this.user && this.user.uid === u.uid) { if (u.name) this.user.name = u.name; return this.entering; }
    this.drop(); this.user = { ...u }; this.kicked = this.synced = false; this.choice = null; this.presence();
    this.offs.push(this.b.on('paid/' + u.uid, v => { this.paid = v && typeof v === 'object' ? v : {}; PAY.ready |= 1; this.changed(true); }, () => { }), ...PAY.enter(this.user));
    if (this.admin) this.offs.push(this.b.on('presence', p => { this.online = p ? Object.keys(p).length : 0; this.names = Object.values(p || {}).map(q => String(q && q.n || '').toLowerCase()); this.changed(); }, () => { }));
    return this.entering = this.sync();
  },
  drop() { this.paid = {}; PAY.clear(); for (const f of this.offs) f(); this.offs = []; if (this.sessOff) this.sessOff(); this.sessOff = null; },
  /* wipe: 직접 로그아웃했을 때만 이 기기를 새 기록으로 되돌린다 */
  exit(wipe) {
    clearTimeout(this.timer); this.timer = 0; this.drop(); this.user = null; this.synced = this.kicked = false; this.choice = null; this.online = 0; VS.leave();
    if (wipe) { this.acct(null); Save.wipe(); } this.changed();
  },
  async signOut() {
    if (!this.user) return '';
    if (this.synced && !this.kicked) { try { await inTime(this.flush(), 6000); } catch (e) { return '기록을 올리지 못해 로그아웃을 멈췄습니다. 인터넷 연결을 확인하세요'; } }
    try { if (!this.kicked) await inTime(this.b.remove('presence/' + this.user.uid), 3000); } catch (e) { }
    this.exit(true); try { await this.b.signOut(); } catch (e) { } return '';
  },
  presence() { const p = 'presence/' + this.user.uid; this.b.set(p, { n: (this.user.name || '선수').slice(0, 12), t: this.b.TS }).catch(() => { }); this.b.onDisc(p); },

  /* ---- 계정 저장 ---- */
  async sync() {
    const uid = this.user.uid, mine = () => this.user && this.user.uid === uid; this.syncing = true;
    try {
      const cloud = await this.b.get('users/' + uid) || {}; if (!mine()) return;
      if (!this.user.name) this.user.name = cloud.name || '선수';
      await this.b.set(`users/${uid}/session`, this.device); if (!mine()) return;
      if (this.sessOff) this.sessOff();
      this.sessOff = this.b.on(`users/${uid}/session`, v => { if (v && v !== this.device && mine() && !this.kicked) { this.kicked = true; this.synced = false; clearTimeout(this.timer); this.timer = 0; VS.leave(); UI.kicked(); } }, () => { });
      const a = this.acct(); let far = null; try { far = cloud.save ? JSON.parse(cloud.save) : null; } catch (e) { }
      if (!far) { this.adopt(a && a.uid !== uid ? Save.fresh() : Save.d, 0); return; }      // 새 계정: 이 기기의 기록을 올린다
      const at = +cloud.at || 0, d = Save.d;
      if (a && a.uid === uid) { this.adopt(a.at === at ? d : far, at); return; }             // 그 뒤로 다른 기기가 쓰지 않았으면 이 기기 것을 잇는다
      if (a || !(d.wins + d.losses + d.trophy + d.money)) { this.adopt(far, at); return; }
      this.choice = { far: Save.read(far), at }; UI.pickSave();
    } catch (e) { /* 다시 연결되면 onConn에서 이어 한다 */ } finally { this.syncing = false; this.changed(); }
  },
  adopt(s, at) {
    const { sound, calm, intro } = Save.d; if (s !== Save.d) Save.d = { ...Save.read(s), sound, calm, intro };
    this.choice = null; this.synced = true; this.acct({ uid: this.user.uid, at }); Save.put(); this.flush().catch(() => { }); this.changed(true);
  },
  mark() { if (this.synced && !this.kicked && !this.timer) this.timer = setTimeout(() => this.flush().catch(() => { }), 3000); },
  async flush() {
    clearTimeout(this.timer); this.timer = 0; if (!this.synced || this.kicked || !this.user) return;
    const uid = this.user.uid, at = Save.d.at || Date.now();
    await this.b.update('users/' + uid, { save: JSON.stringify(Save.d), at, name: this.user.name.slice(0, 12) });
    if (this.user && this.user.uid === uid && this.synced) this.acct({ uid, at });
  },
  /* 화면을 새 상태로. 입력 중인 칸은 건드리지 않는다 */
  changed(all) { if (typeof Game === 'undefined' || !Game.ready) return; const n = UI.name; if (n === 'menu' || n === 'admin' || all && ['shop', 'gym', 'road', 'card', 'endless', 'account'].includes(n)) UI[n](); }
};
addEventListener('online', () => NET.start());
addEventListener('pagehide', () => { if (NET.timer) NET.flush().catch(() => { }); });

const safe = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
Object.assign(UI, {
  account(_, msg) {
    Game.mode = 'menu'; this.preview = null; const u = NET.user, off = NET.state !== 'ready';
    if (u) {
      this.show('account', `<section class="screen"><div class="top"><h2>계정</h2><button class="back" data-go="menu">뒤로</button></div><h2>${safe(u.name)}</h2><div class="rule"></div>
        <p class="dim acctLine">${NET.synced ? '기록이 계정에 저장되고 있다. 다른 기기에서도 이 닉네임으로 이어서 할 수 있다.' : '서버와 기록을 맞추는 중이다.'}</p><p class="msg" role="status">${msg || ''}</p><button class="line" id="aOut" style="align-self:flex-start">로그아웃</button></section>`, () => {
        $('#aOut').onclick = async e => { e.target.disabled = true; const m = await NET.signOut(); if (m) this.account(0, m); else this.menu(); }; });
      return;
    }
    this.show('account', `<section class="screen"><div class="top"><h2>로그인</h2><button class="back" data-go="menu">뒤로</button></div>
      <form class="login"><label>닉네임<input id="aN" maxlength="12" autocomplete="username" spellcheck="false" autocapitalize="off"></label><label>비밀번호<input id="aP" type="password" maxlength="64" autocomplete="current-password"></label>
      <p class="msg" role="status">${off ? '서버에 연결하는 중이다. 인터넷이 필요하다.' : ''}</p><div class="row"><button class="go">로그인</button><button class="line" type="button" id="aNew">가입하기</button></div></form>
      <p class="dim acctLine">가입하면 지금 기록이 계정으로 올라간다. 비밀번호를 찾아주는 기능은 없으니 꼭 기억해 두자. 다른 곳에서 쓰는 비밀번호는 쓰지 말자.</p></section>`, () => {
      const run = async fresh => { const m = $('.msg'), bs = this.el.querySelectorAll('.login button'); m.textContent = '확인하는 중'; bs.forEach(b => b.disabled = true); Snd.unlock(); Snd.ui();
        const r = await NET.auth($('#aN').value, $('#aP').value, fresh); if (this.name !== 'account') return; bs.forEach(b => b.disabled = false); if (r) m.textContent = r; else if (this.after) { const f = this.after; this.after = null; this[f](); } else this.menu(); };
      $('.login').onsubmit = e => { e.preventDefault(); run(false); }; $('#aNew').onclick = () => run(true); if (!isTouch) $('#aN').focus();
    });
    if (off) NET.start().then(() => { const m = $('.login .msg'); if (m && this.name === 'account') m.textContent = NET.state === 'ready' ? '' : '서버에 연결하지 못했다. 인터넷을 확인하자.'; });
  },
  pickSave() {
    if (Game.mode === 'fight' || Game.mode === 'after' || Game.mode === 'cut') { setTimeout(() => NET.choice && this.name !== 'pickSave' && this.pickSave(), 1000); return; }
    const row = (t, d) => `<dt>${t}</dt><dd>${d.wins}승 ${d.losses}패, 트로피 ${d.trophy}, ${won(d.money)}</dd>`, f = NET.choice.far; Game.mode = 'menu'; this.preview = null;
    this.show('pickSave', `<section class="screen center"><h2>어느 기록으로 할까</h2><div class="rule"></div><dl class="tally">${row('계정', f)}${row('이 컴퓨터', Save.d)}</dl><p class="dim">고르지 않은 기록은 지워진다.</p>
      <div class="row" style="justify-content:center;margin-top:18px"><button class="go" id="pF">계정 기록 쓰기</button><button class="line" id="pH">이 컴퓨터 기록 쓰기</button><button class="line" id="pX">취소하고 로그아웃</button></div></section>`, () => {
      const take = s => { const c = NET.choice; if (!c) return this.menu(); NET.adopt(s || c.far, c.at); this.menu(); };
      $('#pF').onclick = () => take(); $('#pH').onclick = () => take(Save.d); $('#pX').onclick = async () => { NET.exit(false); try { await NET.b.signOut(); } catch (e) { } this.menu(); };
    });
  },
  kicked() {
    Game.stopFight(); this.preview = null;
    this.show('kicked', `<section class="screen center"><h2>다른 기기에서 접속했다</h2><div class="rule"></div><p class="dim">기록이 섞이지 않도록 이 기기는 멈췄다.</p><div class="row" style="justify-content:center;margin-top:20px"><button class="go" id="kB">여기서 계속하기</button><button class="line" id="kO">로그아웃</button></div></section>`, () => {
      $('#kB').onclick = async e => { e.target.disabled = true; NET.kicked = false; await NET.sync(); if (NET.synced) this.menu(); else if (!NET.choice) { NET.kicked = true; this.kicked(); } }; $('#kO').onclick = async () => { await NET.signOut(); this.menu(); };
    });
  }
});
