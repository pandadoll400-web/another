/* 메뉴, 대진, 상점, 결과 화면 */
const $ = s => document.querySelector(s);
const won = n => n.toLocaleString('ko-KR') + '원';
const isTouch = matchMedia('(pointer: coarse)').matches;

const UI = {
  el: $('#ui'), name: '', preview: null, sel: null, foeI: 0, armed: false,
  show(name, html, bind) {
    this.name = name; this.el.innerHTML = html; this.wallet(['menu', 'card', 'endless', 'road', 'shop', 'result', 'options'].includes(name));
    this.el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { Snd.unlock(); Snd.ui(); this[b.dataset.go](b.dataset.arg); });
    if (bind) bind();
    const f = this.el.querySelector('.go:not(:disabled), .menu button'); if (f && !isTouch) f.focus({ preventScroll: true });
  },
  hide() { this.name = ''; this.el.innerHTML = ''; this.wallet(false); },
  /* 오른쪽 위 소지금과 트로피. 값이 바뀌면 숫자가 굴러간다 */
  wallet(on) {
    $('#wallet').hidden = !on; if (!on) return;
    for (const [id, to] of [['#wM', Save.d.money], ['#wT', Save.d.trophy]]) {
      const e = $(id), from = e._v === undefined ? to : e._v; e._v = to; if (from === to) { e.textContent = to.toLocaleString('ko-KR'); continue; }
      const t0 = performance.now(), run = () => { if (e._v !== to) return; const u = Math.min(1, (performance.now() - t0) / 700); e.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - u, 3))).toLocaleString('ko-KR'); if (u < 1) requestAnimationFrame(run); };
      e.parentNode.classList.remove('up'); void e.offsetWidth; e.parentNode.classList.add('up'); run();
    }
  },

  menu() {
    Game.mode = 'menu'; Snd.room(0); this.preview = null; this.armed = false;
    const d = Save.d, began = d.wins + d.losses > 0;
    this.show('menu', `<section class="screen"><h1>어나더<br>파이터</h1><div class="rule"></div>
      <p class="dim num">${began ? `${d.wins}승 ${d.losses}패 ${d.kos}KO${d.stage >= FOES.length ? ', 세계 챔피언' : d.champion ? ', 챔피언' : ''}` : '첫 경기를 기다리는 중'}</p><button class="acct" data-go="account">${NET.user ? safe(NET.user.name || '선수') + (NET.synced ? ' 접속 중' : ' 연결 중') : '로그인하고 기록 지키기'}</button>
      <nav class="menu home"><button data-go="card">${began ? '다음 경기' : '첫 경기'}</button><button data-go="shop">상점${limitedNow().length ? ' <span class="badge">한정 판매</span>' : lucky() ? ` <span class="badge">${lucky() === 'luck4' ? 4 : 2}배럭</span>` : d.shopSeen !== shopTurn() ? ' <span class="badge">새 상품</span>' : ''}</button><button data-go="road">트로피${this.waiting() ? ` <span class="badge">받을 보상 ${this.waiting()}</span>` : ''}</button>
      ${this.endlessOpen() ? '<button data-go="endless">끝없는 도전</button>' : ''}<button data-go="friend">친구 대전</button>${Abuse.on('dojo') ? '<button data-go="dojo">수련장 <span class="badge">열림</span></button>' : ''}${NET.admin ? '<button data-go="admin">어드민</button>' : ''}<button data-go="options">설정</button></nav></section>`);
  },
  options() {
    const d = Save.d;
    this.show('options', `<section class="screen"><div class="top"><h2>설정</h2><button class="back" data-go="menu">뒤로</button></div>
      <nav class="menu" style="margin-top:0"><button id="oS">소리 ${d.sound ? '켜짐' : '꺼짐'}</button><button id="oC">번쩍임과 흔들림 ${d.calm ? '줄임' : '보통'}</button>
      <button data-go="howto">조작법</button><button id="oI">시작 컷신 다시 보기</button><button id="oW">${this.armed ? '한 번 더 누르면 모두 지워집니다' : '기록 지우기'}</button></nav></section>`, () => {
      $('#oS').onclick = () => { d.sound = !d.sound; Save.put(); Snd.unlock(); Snd.volume(); Snd.ui(); this.options(); };
      $('#oC').onclick = () => { d.calm = !d.calm; Save.put(); Snd.ui(); this.options(); };
      $('#oI').onclick = () => { Snd.unlock(); Game.intro(); };
      $('#oW').onclick = () => { if (this.armed) { Save.wipe(); this.menu(); } else { this.armed = true; this.options(); } };
    });
  },
  keysHTML() {
    return isTouch ? `<dl class="keys"><dt>조이스틱</dt><dd>좌우로 이동</dd><dt>무빙 누르기</dt><dd>머리를 뒤로 뺀다</dd><dt>무빙 아래로</dt><dd>숙이기. 얼굴 공격을 피한다</dd><dt>무빙 옆으로</dt><dd>허리로 발차기와 바디를 막는다</dd><dt>가드</dt><dd>얼굴을 막는다</dd><dt>오른쪽</dt><dd>펀치, 발차기, 장착한 기술</dd><dt>궁극기</dt><dd>기세가 가득 차면 라스트 어퍼</dd><dt>쓰러지면</dt><dd>아무 펀치나 빠르게 연타</dd></dl>`
      : `<dl class="keys"><dt>← →</dt><dd>이동</dd><dt>↑</dt><dd>머리를 뒤로 뺀다</dd><dt>↓</dt><dd>숙이기. 어퍼컷은 조심</dd><dt>C</dt><dd>허리로 발차기와 바디를 막는다</dd><dt>Space</dt><dd>가드</dd><dt>A S D</dt><dd>잽, 스트레이트, 훅</dd><dt>F</dt><dd>바디. 가드 밑을 때린다</dd><dt>W</dt><dd>어퍼컷</dd><dt>Z</dt><dd>로우킥. 맞은 상대는 한동안 느려진다</dd><dt>X</dt><dd>하이킥. 느리지만 강하다</dd><dt>Q</dt><dd>장착한 기술</dd><dt>E</dt><dd>궁극기. 기세가 가득 차면 라스트 어퍼</dd><dt>쓰러지면</dt><dd>펀치 키를 빠르게 연타</dd></dl>`;
  },
  howto() { this.show('howto', `<section class="screen"><div class="top"><h2>조작법</h2><button class="back" data-go="options">뒤로</button></div>${this.keysHTML()}<p class="dim" style="max-width:460px">상대가 헛치거나 막 치려는 순간에 맞히면 카운터가 된다. 카운터로 들어간 어퍼컷은 경기를 뒤집는다.</p></section>`); },

  card(i) {
    Game.mode = 'menu';
    this.foeI = i === undefined ? Math.min(Save.d.stage, FOES.length - 1) : +i;
    const f = FOES[this.foeI], st = Save.d.stage, beaten = this.foeI < st; this.preview = { look: f.look, anim: null, dir: -1 };
    this.show('card', `<section class="screen"><div class="top"><h2>대진표</h2><button class="back" data-go="menu">뒤로</button></div>
      <ol class="ladder">${FOES.map((q, k) => `<li><button data-go="card" data-arg="${k}" class="${k === this.foeI ? 'on' : ''}" ${k > st ? 'disabled' : ''}><span class="num">${k + 1}</span><b>${k > st ? '미정' : q.name}</b><span>${k < st ? '승리' : k > st ? '' : q.tag}</span></button></li>`).join('')}</ol>
      <div class="foe"><p>${f.line}</p><p class="dim num" style="font:14px var(--sans)">${f.tag}, 상금 ${won(beaten ? f.prize / 2 : f.prize)}${beaten ? ' (재대결)' : ''}</p></div>
      <button class="go" data-go="fight">링에 오르기</button></section>`, () => { const l = $('.ladder'), e = l.children[this.foeI]; l.scrollTop = e.offsetTop - l.offsetTop - (l.clientHeight - e.offsetHeight) / 2; });
  },
  fight() { const f = FOES[this.foeI]; this.tryStart({ foe: f, kind: 'story', i: this.foeI }); },
  /* 끝없는 도전은 대진표의 열다섯 번째 상대까지 이겨야 열린다. 예전에 하던 사람도 같다 */
  endlessOpen() { return Save.d.stage >= ENDLESS_AT; },
  endless() {
    if (!this.endlessOpen()) return this.menu(); Game.mode = 'menu'; const n = Save.d.streak, f = endlessFoe(n); this.preview = { look: f.look, anim: null, dir: -1 };
    this.show('endless', `<section class="screen"><div class="top"><h2>끝없는 도전</h2><button class="back" data-go="menu">뒤로</button></div>
      <p class="num">방어 ${n}회 <span class="dim">최고 ${Save.d.best}회</span></p><div class="rule"></div><h2>${f.name}</h2><p class="dim">${f.tag}</p>
      <div class="foe"><p>${f.line}</p><p class="dim num" style="font:14px var(--sans)">상금 ${won(f.prize)}. 지면 방어 횟수가 처음으로 돌아간다.</p></div><button class="go" data-go="fightE">링에 오르기</button></section>`);
  },
  fightE() { if (!this.endlessOpen()) return this.menu(); this.tryStart({ foe: endlessFoe(Save.d.streak), kind: 'endless', i: Save.d.streak }); },
  tryStart(cfg) {
    if (Save.d.taught && Save.d.kicks && Save.d.moves) return Game.start(cfg);
    this.preview = null;
    this.show('teach', `<section class="screen"><h2>${Save.d.taught ? '무빙이 새로 생겼다' : '링에 오르기 전에'}</h2><div class="rule"></div>${this.keysHTML()}<button class="go">시작</button></section>`, () => { $('.go').onclick = () => { Save.d.taught = Save.d.kicks = Save.d.moves = true; Save.put(); Snd.unlock(); Game.start(cfg); }; });
  },

  /* 상점: 글러브, 기술, 훈련 */
  shopTabs() { const n = GLOVES.filter(ownGlove).length; return `<div class="tabs">${[['stock', '글러브'], ['skill', '기술'], ['train', '훈련'], ['mine', '내 글러브 ' + n]].map(([k, t]) => `<button data-go="shop" data-arg="${k}" class="${this.gTab === k ? 'on' : ''}">${t}</button>`).join('')}</div>`; },
  shop(tab, msg) {
    Game.mode = 'menu'; if (tab) { this.gTab = tab; this.gSel = null; } this.gTab = this.gTab || 'stock'; if (this.gTab === 'skill' || this.gTab === 'train') return this.lessons(tab);
    const d = Save.d, turn = shopTurn(), stock = this.gTab === 'stock'; if (d.shopSeen !== turn) { d.shopSeen = turn; Save.put(); }
    if (this.turn !== turn) { if (this.turn && stock) msg = '새 상품이 들어왔다'; this.turn = turn; if (stock) this.gSel = null; }
    const lim = stock ? limitedNow() : [], fresh = stock ? shopStock(turn) : [], list = stock ? [...lim, ...fresh, gloveOf('toxin')] : GLOVES.filter(ownGlove).sort((a, b) => b.r - a.r || b.price - a.price);
    const sel = list.find(g => g.id === this.gSel) || (stock ? lim[0] || fresh[fresh.length - 1] : list.find(g => g === myGlove())); this.gSel = sel.id;
    const own = ownGlove(sel), on = myGlove() === sel, cur = myGlove(), R = RARITY[sel.r]; this.preview = { glove: sel };
    const stat = (n, k) => { const v = sel[k], z = v - cur[k]; return `<div><dt>${n}</dt><dd>+${v}%</dd><small class="${z > 0 ? 'plus' : ''}">${on ? '장착 중' : z === 0 ? '지금과 같음' : z > 0 ? `지금보다 ${z} 높음` : `지금보다 ${-z} 낮음`}</small></div>`; };
    const top = this.name === 'shop' && !tab && $('.screen') ? $('.screen').scrollTop : 0;
    this.show('shop', `<section class="screen shop"><div class="top"><h2>상점</h2><button class="back" data-go="menu">뒤로</button></div>
      ${this.shopTabs()}
      <div class="cols">${stock ? '<p class="restock">다음 상품까지 <b class="num" id="left"></b></p>' : ''}
      ${list.map(g => `<button class="glove ${g === sel ? 'sel' : ''}" data-g="${g.id}" style="--r:${RARITY[g.r].col}"><canvas width="128" height="128" data-art="${g.id}"></canvas><span><em>${RARITY[g.r].name}${lim.includes(g) ? ` <i class="num" data-lim="${g.id}">${clock(Abuse.left('lim_' + g.id))}</i> 남음` : ''}</em><b>${g.name}</b></span><span class="num">${myGlove() === g ? '장착 중' : ownGlove(g) ? '보유' : won(g.price)}</span></button>`).join('')}
      ${stock ? `<p class="odds">${turn >= LUCK4_BASE ? '4배럭 확률' : turn >= LUCK_BASE ? '2배럭 확률' : '등장 확률'} ${oddsOf(turn).map((w, i) => w ? `<span style="color:${RARITY[i].col}">${RARITY[i].name} ${w}%</span>` : '').join(' ')}</p>` : ''}</div>
      <aside class="detail" style="--r:${R.col}"><em>${R.name}</em><h2>${sel.name}</h2><p>${msg || sel.line}</p><dl class="stats">${stat('체력', 'hp')}${stat('데미지', 'dmg')}${stat('트로피', 'tro')}</dl>${sel.id === 'toxin' ? `<p class="perk"><b>전용 기술: 독왕 변신.</b> 기세가 가득 차면 ${isTouch ? '변신 버튼' : 'R 키'}로 ${VENOM.time}초 동안 변신한다. 때린 상대에게 독이 퍼진다.</p>` : ''}
      ${on ? '<button class="go" disabled>장착 중</button>' : own ? '<button class="go" id="wear">장착하기</button>' : `<button class="go" id="gBuy" ${d.money < sel.price ? 'disabled' : ''}>${d.money < sel.price ? `${won(sel.price - d.money)} 부족` : `${won(sel.price)}에 구매`}</button>`}</aside></section>`, () => {
      $('.screen').scrollTop = top; if (document.activeElement) document.activeElement.blur(); this.shopClock();
      this.el.querySelectorAll('[data-art]').forEach(k => k.getContext('2d').drawImage(gloveArt(gloveOf(k.dataset.art)), 0, 0, 128, 128));
      this.el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { this.gSel = b.dataset.g; Snd.unlock(); Snd.ui(); this.shop(); });
      if ($('#wear')) $('#wear').onclick = () => { d.glove = sel.id; Save.put(); Snd.unlock(); Snd.block(); this.shop(); };
      if ($('#gBuy')) $('#gBuy').onclick = () => {
        if (shopTurn() !== turn || sel.r === 6 && !Abuse.on('lim_' + sel.id)) return this.shop();             // 사는 순간 진열이 바뀌었으면 새 진열을 보여준다
        if (d.money < sel.price || d.gloves.includes(sel.id)) return; d.money -= sel.price; d.gloves.push(sel.id); d.glove = sel.id; Save.put(); Snd.unlock(); Snd.buy(); if (sel.r >= 3) Snd.bell(1); this.shop(null, '새 글러브를 손에 꼈다'); };
    });
  },
  shopClock() {
    if (this.name !== 'shop' || this.gTab !== 'stock' && this.gTab !== 'mine') return; if (shopTurn() !== this.turn) { this.shop(); return; }
    const e = $('#left'); if (e) { const s = Math.ceil(shopLeft() / 1000); e.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  },

  /* 트로피 진척도 */
  waiting() { return ROAD.filter(r => r.at <= Save.d.trophy && !Save.d.claimed.includes(r.at)).length; },
  rewardName(r) { return r.money ? `상금 ${won(r.money)}` : r.skill ? MOVES[r.skill].name : `${MOVES[r.shard].name} 조각 ${r.n}개`; },
  learn(id) { const d = Save.d; if (d.skills.includes(id)) return; d.skills.push(id); if (!d.equip[0]) d.equip[0] = id; },
  claim(at) {
    const d = Save.d, r = ROAD.find(q => q.at === +at); if (!r || r.at > d.trophy || d.claimed.includes(r.at)) return '';
    d.claimed.push(r.at); let msg = this.rewardName(r) + '을 받았다'; const id = r.skill || r.shard;
    if (r.money) d.money += r.money;
    else if (d.skills.includes(id)) { const c = Math.max(200, Math.round(SKILLS.find(s => s.id === id).price * (r.skill ? .5 : .25) / 10) * 10); d.money += c; msg = `이미 배운 기술이라 ${won(c)}으로 받았다`; }
    else if (r.skill) { this.learn(id); msg = `${MOVES[id].name}, 새 기술을 배웠다`; }
    else { d.shards[id] = (d.shards[id] || 0) + r.n; if (d.shards[id] >= SHARD_NEED) { this.learn(id); msg = `조각이 다 모여 ${MOVES[id].name}, 새 기술을 배웠다`; } else msg = `${MOVES[id].name} 조각 ${d.shards[id]}/${SHARD_NEED}`; }
    Save.put(); return msg;
  },
  road(_, msg) {
    Game.mode = 'menu'; const d = Save.d, next = ROAD.find(r => r.at > d.trophy), prev = [...ROAD].reverse().find(r => r.at <= d.trophy), a = prev ? prev.at : 0;
    const top = this.name === 'road' && $('.screen') ? $('.screen').scrollTop : null;
    const show = this.pick || (ROAD.find(r => (r.skill || r.shard) && !d.claimed.includes(r.at)) || ROAD[ROAD.length - 1]).at, sel = ROAD.find(r => r.at === show), id = sel.skill || sel.shard;
    if (!this.preview || this.preview.anim !== id || !id) this.preview = { look: myLook(), anim: id || 'combo', dir: 1, t: 0 };
    this.show('road', `<section class="screen"><div class="top"><h2>트로피</h2><button class="back" data-go="menu">뒤로</button></div>
      <div class="cols"><div class="count"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h4v3a5 5 0 0 1-4.6 5A5 5 0 0 1 13 15.9V18h3v3H8v-3h3v-2.1A5 5 0 0 1 7.6 13 5 5 0 0 1 3 8V5h4zM5 7v1a3 3 0 0 0 2 2.8V7zm14 0h-2v3.8A3 3 0 0 0 19 8z"/></svg><b class="num">${d.trophy}</b>
      <span class="dim num">${next ? `다음 보상까지 ${next.at - d.trophy}개` : '모든 단계에 도달'}</span></div>
      <div class="meter"><i style="width:${next ? (d.trophy - a) / (next.at - a) * 100 : 100}%"></i></div>
      ${ROAD.map(r => { const got = d.claimed.includes(r.at), can = r.at <= d.trophy && !got;
        return `<div class="step ${got ? 'got' : can ? 'can' : ''} ${r.at === show ? 'sel' : ''}"><button class="pick" data-p="${r.at}"><span class="num">${r.at}</span><b>${this.rewardName(r)}</b></button>${can ? `<button class="take" data-c="${r.at}">받기</button>` : `<span class="dim">${got ? '받음' : ''}</span>`}</div>`; }).join('')}</div>
      <aside class="detail"><h2>${id ? MOVES[id].name : this.rewardName(sel)}</h2><p>${msg || (id ? SKILLS.find(s => s.id === id).desc : '훈련이나 기술에 쓸 수 있다.')}</p>${id && !d.skills.includes(id) && sel.shard ? `<p class="dim num">조각 ${d.shards[id] || 0}/${SHARD_NEED}. 모은 만큼 상점 값도 내려간다.</p>` : ''}</aside></section>`, () => {
      const s = $('.screen'), mark = $('.step.can') || $('.step:not(.got)'); if (top !== null) s.scrollTop = top; else if (mark) s.scrollTop = Math.max(0, mark.offsetTop - s.clientHeight * .45);
      if (document.activeElement) document.activeElement.blur();
      this.el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { this.pick = +b.dataset.p; Snd.unlock(); Snd.ui(); this.road(); });
      this.el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { this.pick = +b.dataset.c; const m = this.claim(b.dataset.c); Snd.unlock(); Snd.buy(); this.road(0, m); });
    });
  },

  /* 상점의 기술 탭과 훈련 탭 */
  lessons(fresh) {
    const d = Save.d;
    if (!this.sel) this.sel = 'doubleJab';
    let list, det = '';
    if (this.gTab === 'skill') {
      list = `<button class="item own ${ULT.id === this.sel ? 'sel' : ''}" data-s="${ULT.id}"><b>${MOVES[ULT.id].name}</b><span class="num">${isTouch ? '궁극기' : 'E 궁극기'}</span><small>${ULT.when}</small></button>` + SKILLS.map(s => { const own = d.skills.includes(s.id), e = d.equip[0] === s.id;
        return `<button class="item ${own ? 'own' : ''} ${s.id === this.sel ? 'sel' : ''}" data-s="${s.id}"><b>${MOVES[s.id].name}</b><span class="num">${e ? (isTouch ? '장착 중' : 'Q 장착') : own ? '보유' : s.road ? '트로피 보상' : won(skillPrice(s, d.shards[s.id]))}</span><small>${!own && d.shards[s.id] ? `조각 ${d.shards[s.id]}/${SHARD_NEED}` : s.when}</small></button>`; }).join('');
      const ult = this.sel === ULT.id, s = ult ? ULT : SKILLS.find(q => q.id === this.sel), own = d.skills.includes(s.id), cost = ult ? 0 : skillPrice(s, d.shards[s.id]);
      det = `<aside class="detail"><h2>${MOVES[s.id].name}</h2><p>${s.desc}</p>${ult ? `<p class="dim">${isTouch ? '궁극기 버튼' : 'E 키'}로 쓴다.</p>` : own ? `<button class="line" id="eq">${d.equip[0] === s.id ? '빼기' : d.equip[0] ? `${MOVES[d.equip[0]].name} 대신 장착` : '장착하기'}</button>`
        : s.road ? `<p class="dim num">트로피 ${ROAD.find(r => r.skill === s.id).at}개에서 얻는다. 지금 ${d.trophy}개.</p>`
        : `<button class="go" id="buy" ${d.money < cost ? 'disabled' : ''}>${d.money < cost ? `${won(cost - d.money)} 부족` : `${won(cost)}에 배우기`}</button>`}</aside>`;
      this.preview = { look: myLook(), anim: s.id, dir: 1, t: 0 };
    } else {
      list = TRAIN.map(q => { const lv = d.st[q.id], c = trainCost(lv), max = lv >= TRAIN_MAX;
        return `<div class="item"><div><b>${q.name}</b> <small>${q.desc}</small><div class="pips">${Array.from({ length: TRAIN_MAX }, (_, i) => `<i class="${i < lv ? 'f' : ''}"></i>`).join('')}</div></div><button class="line num" data-t="${q.id}" ${max || d.money < c ? 'disabled style="opacity:.4"' : ''}>${max ? '완성' : won(c)}</button></div>`; }).join('');
      this.preview = { look: myLook(), anim: 'combo', dir: 1, t: 0 };
    }
    const top = this.name === 'shop' && !fresh && $('.screen') ? $('.screen').scrollTop : 0;
    this.show('shop', `<section class="screen"><div class="top"><h2>상점</h2><button class="back" data-go="menu">뒤로</button></div>
      ${this.shopTabs()}
      <div class="cols">${list}</div>${det}</section>`, () => {
      $('.screen').scrollTop = top; if (document.activeElement) document.activeElement.blur();
      this.el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { this.sel = b.dataset.s; Snd.unlock(); Snd.ui(); this.lessons(); });
      if ($('#eq')) $('#eq').onclick = () => { d.equip = [d.equip[0] === this.sel ? null : this.sel]; Save.put(); Snd.ui(); this.lessons(); };
      this.el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const id = b.dataset.t, c = trainCost(d.st[id]); if (d.money < c || d.st[id] >= TRAIN_MAX) return; d.money -= c; d.st[id]++; Save.put(); Snd.unlock(); Snd.buy(); this.lessons(); });
      if ($('#buy')) $('#buy').onclick = () => { const s = SKILLS.find(q => q.id === this.sel); const c = skillPrice(s, d.shards[s.id]); if (s.road || d.money < c || d.skills.includes(s.id)) return; d.money -= c; this.learn(s.id); Save.put(); Snd.unlock(); Snd.buy(); this.lessons(); };
    });
  },

  result(r) {
    const { over, me, foe, prize, kind } = r, how = over.how === 'KO' ? `${over.round}라운드 KO` : '판정';
    this.preview = null;
    this.show('result', `<section class="screen center"><h1>${over.win ? '승리' : '패배'}</h1><div class="rule"></div><p class="dim">${foe.name}, ${how}${over.how === 'KO' ? '' : ` ${me.cards} 대 ${foe.cards}`}</p>
      <dl class="tally" style="margin-top:18px"><dt>맞힌 펀치</dt><dd>${me.landed}</dd><dt>다운</dt><dd>${foe.downs} 대 ${me.downs}</dd><dt>상금</dt><dd>${won(prize)}</dd><dt>트로피</dt><dd>${r.got ? `+${r.got}${r.extra || r.mul > 1 ? ` <small>(${[r.extra ? `글러브 +${r.extra}` : '', r.mul > 1 ? `이벤트 ${r.mul}배` : ''].filter(Boolean).join(', ')})</small>` : ''}` : '0'}</dd>${kind === 'endless' ? `<dt>방어</dt><dd>${over.win ? Save.d.streak : r.streak}회</dd>` : ''}</dl>
      <div class="row" style="justify-content:center"><button class="go" data-go="${kind === 'endless' ? 'endless' : 'card'}">${over.win ? '다음 경기' : '다시 도전'}</button><button class="line" data-go="shop">상점</button>${this.waiting() ? '<button class="line" data-go="road">트로피 보상 받기</button>' : ''}</div></section>`);
  },
  dojo() { if (!Abuse.on('dojo')) return this.menu(); Abuse.called = NET.live.ev.dojo; Game.dojo(); },
  dojoEnd(g) {
    this.preview = null; const up = TRAIN.filter(t => g[t.id]);
    this.show('dojoEnd', `<section class="screen center"><h1>수련 끝</h1><div class="rule"></div>${up.length ? `<dl class="tally" style="margin-top:18px">${up.map(t => `<dt>${t.name}</dt><dd>${Save.d.st[t.id]} <small>(+${g[t.id]})</small></dd>`).join('')}</dl>` : '<p class="dim">오른 능력은 없지만, 때린 만큼은 다음 수련에 이어진다.</p>'}<div class="row" style="justify-content:center;margin-top:20px"><button class="go" data-go="menu">메뉴</button>${Abuse.on('dojo') ? '<button class="line" data-go="dojo">다시 들어가기</button>' : ''}</div></section>`);
  },
  pause() { this.show('pause', `<section class="screen center"><h2>${VS.playing ? '경기는 계속되고 있다' : '일시정지'}</h2><nav class="menu"><button data-go="resume">계속하기</button><button data-go="quit">${Game.cfg.kind === 'dojo' ? '수련장 나가기' : '경기 포기'}</button></nav></section>`); },
  resume() { this.hide(); Game.paused = false; }, quit() { Game.paused = false; Game.leave(); }
};
setInterval(() => UI.shopClock(), 500);
