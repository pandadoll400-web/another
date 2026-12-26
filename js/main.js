/* 게임 루프, 입력, 화면 그리기 */
const view = $('#view'), ctx = view.getContext('2d');
const Game = {
  mode: 'boot', q: 1, slowT: 0, vw: 1280, k: 1, fight: null, paused: false, keys: {}, t: 0, held: { left: 0, right: 0, guard: 0, dodge: '' },

  resize() {
    const w = innerWidth, h = innerHeight, port = w / h < 1.2, dpr = Math.min(devicePixelRatio || 1, 1.5) * this.q;
    this.port = port; this.vw = port ? 900 : clamp(720 * w / h, 1180, 1620);
    let cw = w, ch = cw * 720 / this.vw; if (ch > h) { ch = h; cw = ch * this.vw / 720; }
    view.width = Math.round(cw * dpr); view.height = Math.round(ch * dpr); view.style.width = cw + 'px'; view.style.height = ch + 'px';
    view.style.left = (w - cw) / 2 + 'px'; view.style.top = (port ? Math.max(0, (h * .54 - ch) / 2) : (h - ch) / 2) + 'px'; this.k = view.width / this.vw;
  },
  intro() { UI.hide(); this.mode = 'cut'; $('#skip').hidden = false; Cut.play('intro', () => { Save.d.intro = true; Save.put(); $('#skip').hidden = true; UI.menu(); }); },
  start(cfg) {
    const d = Save.d, vs = cfg.kind === 'versus', me = cfg.me || new Boxer('도전자', d.st, myLook(), 490, 1), foe = cfg.you || new Boxer(cfg.foe.name, cfg.foe.st, cfg.foe.look, 790, -1);
    if (d.champion && !vs) me.name = '챔피언';
    const ease = cfg.kind === 'story' ? easeOf(cfg.i) : 0; if (cfg.kind === 'story') { foe.pow *= FOE_POW; weaken(foe, ease); } if (!vs) evenStamina(me, foe);
    const gv = myGlove(); if (!vs) { me.maxHp *= 1 + gv.hp / 100; me.hp = me.maxHp; me.pow *= 1 + gv.dmg / 100; me.toxic = gv.id === 'toxin'; } $('#morph').hidden = !me.toxic; Upper.on = false; this.lastDown = null; this.acc = 0;
    this.introT = cfg.kind === 'warm' || this.noIntro ? 0 : 2.5; veil(); if (this.introT) Snd.lamp();
    this.cfg = cfg; this.me = me; this.foe = foe; this.paused = false; FX.reset(); FX.cam = { x: 640, y: 360, z: 1 }; this.note = null;
    this.fight = new Fight(me, foe, { on: (e, q) => this.event(e, q) }); this.brain = vs ? { step() { foe.mv = VS.inp.mv; foe.guard = VS.inp.g; foe.hold = VS.inp.w; } } : new Brain(this.fight, foe, softer(cfg.foe.ai, ease));
    this.mode = 'fight'; UI.hide(); this.endT = 0; this.held = { left: 0, right: 0, guard: 0, dodge: '' }; this.say('1라운드', 1.5);
    $('#pad').hidden = !isTouch; $('#pauseBtn').hidden = !isTouch;
    document.querySelectorAll('[data-skill]').forEach(b => { const s = b.dataset.skill === '1' ? ULT.id : d.equip[0]; b.hidden = !s; b.textContent = s ? { doubleJab: '더블잽', checkHook: '체크훅', liver: '리버', guardBreak: '브레이크', counterStraight: '카운터', dashUpper: '대시', dempsey: '뎀프시', finalUpper: '궁극기', spinKick: '돌려차기', anotherRush: '러시' }[s] : ''; });
    Snd.room(.6 + cfg.foe.venue * .25);
  },
  say(s, l, sub) { this.note = { s, sub, l, m: l }; },
  event(e, q) {
    if (VS.playing && VS.host && this.cfg.kind === 'versus') VS.tell(e, q);
    if (e === 'bell') Snd.bell(q.start ? 1 : 3);
    else if (e === 'swing') Snd.whoosh(MOVES[q.id].weight);
    else if (e === 'hit') {
      if (this.cfg.kind === 'dojo' && q.f === this.me) this.train(q.m);
      FX.hit(q); if (q.m.lv === 'upper' && !q.cine) Snd.upper(); else Snd.hit(q.m.weight * (q.counter ? 1.2 : 1));
      if (q.counter || q.m.weight > .8) Snd.cheer(.9 + q.m.weight * .4);
      if (q.cine) { this.pendDown = null; Upper.play(q.f, q.o, q.lethal || !!q.m.spirit, () => { FX.stop = 0; FX.slow = .4; FX.shake = 12; }); }
    } else if (e === 'evade') { if (q.id !== 'lean' || q.f === this.me) Snd.whoosh(.1); }
    else if (e === 'blocked' && q.waist) { Snd.waist(); if (q.sharp) FX.word(q.o.x, GROUND - SC * 330, '받아냄'); FX.shake = Math.max(FX.shake, 4); FX.stop = Math.max(FX.stop, q.sharp ? .06 : .035); FX.impact(q.o.x - q.f.dir * 44, GROUND - SC * (q.m.lv === 'high' ? 262 : 168), q.f.dir, .2); }
    else if (e === 'blocked') { Snd.block(); FX.shake = Math.max(FX.shake, 3); FX.stop = Math.max(FX.stop, .03); FX.impact(q.o.x - q.f.dir * 48, GROUND - SC * 276, q.f.dir, .14); }
    else if (e === 'broken') { Snd.block(); Snd.hit(.8); FX.word(q.o.x, GROUND - SC * 350, q.o.anim === 'stun' && q.o.spent ? '숨이 찼다' : '가드 붕괴'); FX.shake = 10; }
    else if (e === 'morph') { FX.word(q.f.x, GROUND - SC * 350, '독왕'); FX.shake = 18; FX.stop = Math.max(FX.stop, .12); FX.slow = Math.max(FX.slow, .5); FX.dustUp(q.f.x, 18); Snd.upper(); Snd.cheer(1.8); }
    else if (e === 'slip') { FX.word(q.o.x, GROUND - SC * 330, '흘림'); }
    else if (e === 'down') { FX.slow = Math.max(FX.slow, .7); FX.shake = 14; Scene.hype = 1.4; Snd.cheer(1.8); this.fell = false; this.lastDown = q.o; }
    else if (e === 'count') { Snd.tick(); }
    else if (e === 'rise') { Snd.cheer(1.2); this.say('파이트', .7); }
    else if (e === 'break') { this.say(`${q.next - 1}라운드 종료`, 3.1); }
    else if (e === 'round') this.say(`${q.n}라운드`, 1.3);
    else if (e === 'refuse' && q.f === this.me) { if (this.fight.pt % .4 < .1) Snd.block(); this.low = .4; }
    else if (e === 'over') { Snd.bell(3); Snd.cheer(2.2); this.say(q.how === 'KO' ? 'KO' : '판정', 2.6, q.how === 'KO' ? '' : `${this.me.cards} 대 ${this.foe.cards}`); }
  },
  settle() {
    if (this.cfg.kind === 'versus') { const o = this.fight.over, v = Save.d.vs; VS.playing = false; if (o.win) v.w++; else v.l++; Save.put(); this.clearPad(); this.mode = 'after'; veil(); UI.friendResult(o); return; }
    const o = this.fight.over, d = Save.d, { cfg } = this, before = d.streak; let prize, crown = false;
    const base = o.win ? trophyFor(cfg.kind, cfg.kind === 'story' && cfg.i < d.stage, before, o.how === 'KO')  : 0, extra = Math.round(base * myGlove().tro / 100), mul = Abuse.on('trophy3') ? 3 : Abuse.on('trophy2') ? 2 : 1, got = (base + extra) * mul; d.trophy += got;
    if (cfg.kind === 'endless') { prize = o.win ? cfg.foe.prize : Math.round(cfg.foe.prize * .3 / 10) * 10; if (o.win) { d.streak++; d.best = Math.max(d.best, d.streak); } else d.streak = 0; }
    else { const again = cfg.i < d.stage; prize = o.win ? (again ? cfg.foe.prize / 2 : cfg.foe.prize) : Math.round(cfg.foe.prize * .3 / 10) * 10;
      if (o.win && !again) { d.stage = Math.min(FOES.length, d.stage + 1); if (cfg.i === 5 && !d.champion) { d.champion = true; crown = true; } } }
    d.money += prize; if (o.win) { d.wins++; if (o.how === 'KO') d.kos++; } else d.losses++; Save.put();
    this.clearPad(); this.mode = 'after'; const show = () => { this.mode = 'after'; veil(); UI.result({ over: o, me: this.me, foe: this.foe, prize, got, extra, mul, kind: cfg.kind, streak: before }); };
    if (crown) { this.mode = 'cut'; $('#skip').hidden = false; Cut.play('ending', () => { $('#skip').hidden = true; show(); }); } else show();
  },
  clearPad() { $('#pad').hidden = $('#pauseBtn').hidden = true; },
  /* 결과 없이 경기를 접는다 */
  stopFight() { this.clearPad(); this.fight = null; Upper.on = false; this.paused = false; $('#skip').hidden = true; if (Cut.on) Cut.on = false; this.mode = 'menu'; Snd.room(0); },
  /* 어드민의 수련장. 상대는 때리지도 쓰러지지도 않고, 이기고 지는 것도 없다 */
  dojo() {
    this.gain = { pow: 0, spd: 0, hp: 0, sta: 0 }; this.start({ foe: { ...DOJO, look: FOES[0].look, ai: FOES[0].ai }, kind: 'dojo', i: 0 });
    this.introT = 0; this.foe.maxHp = this.foe.hp = 1e7; this.brain = { step() { } }; this.fight.phase = 'fight'; this.say('수련장', 1.6, '때릴수록 능력이 오른다');
  },
  train(m) {
    const d = Save.d, k = dojoStat(m); if (d.st[k] >= TRAIN_MAX) return; d.dojo[k]++;
    if (d.dojo[k] >= dojoNeed(d.st[k])) { d.dojo[k] = 0; d.st[k]++; this.gain[k]++; Save.put(); FX.word(this.me.x, GROUND - SC * 300, `${TRAIN.find(t => t.id === k).name} +1`); Snd.buy(); }
  },
  endDojo() { Save.put(); veil(); this.stopFight(); UI.dojoEnd(this.gain); },
  leave() { if (this.cfg.kind === 'dojo') return this.endDojo(); veil(); if (this.cfg.kind === 'versus') { if (!this.fight.over) { Save.d.vs.l++; Save.put(); } VS.leave(); this.stopFight(); UI.menu(); return; } Save.d.losses++; if (this.cfg.kind === 'endless') Save.d.streak = 0; Save.put(); this.clearPad(); this.fight = null; Upper.on = false; UI.menu(); },
  pauseNow() { if (this.mode === 'fight' && !this.paused && !this.fight.over) { this.paused = this.cfg.kind !== 'versus'; UI.pause(); } },

  tap(a) {
    if (this.introT > 0 && !this.paused) { if (this.cfg.kind !== 'versus') this.introT = 0; return; }
    if (this.mode !== 'fight' || this.paused || Upper.on) return;
    const g = this.fight; if (g.phase === 'count') { if (g.down === this.me) { if (VS.guest) VS.act('rise'); else g.tapRise(); Snd.ui(); } return; }
    if (VS.guest) { if (a) VS.act(a); return; }
    if (a === 'venom') g.morph(this.me); else if (EVADES.includes(a)) g.evade(this.me, a); else if (a) g.act(this.me, a);
  },
  /* 숙이기와 허리 막기는 누르는 순간 나가고, 놓을 때까지 이어진다. side는 화면에서 민 방향 */
  dodge(k, side) { if (k === 'waist') k = side * (this.me ? this.me.dir : 1) < 0 ? 'waistB' : 'waistF'; if (this.held.dodge === k) return; this.held.dodge = k; if (k) this.tap(k); },
  skill(i) { const s = i ? ULT.id : Save.d.equip[0]; if (s || this.fight && this.fight.phase === 'count') this.tap(s || 'jab'); },

  frame(now) {
    requestAnimationFrame(q => this.frame(q));
    if (!this.ready) { this.last = now; Boot.step(); return; }
    const raw = (now - (this.last || now)) / 1000, real = Math.min(.05, raw);
    // 느린 기기에서는 해상도를 조금씩 낮춰 부드러움을 지킨다
    this.slowT = raw > .5 ? 0 : clamp(this.slowT + (raw > .021 ? raw : -raw * 1.5), 0, 3);
    if (this.slowT > 1.6 && this.q > .62) { this.q = Math.max(.62, this.q * .86); this.slowT = 0; this.resize(); } this.last = now; this.t += real; this.tick(real); this.render(real);
  },
  tick(real) {
    if (VS.on) VS.tick(real);
    if (this.mode === 'cut') { Cut.step(real); return; }
    Scene.step(real);
    if (this.mode !== 'fight' && this.mode !== 'after' || !this.fight || this.paused) return;
    if (this.introT > 0) { this.introT -= real; for (const f of [this.me, this.foe]) this.animate(f, real); FX.follow(this.me, this.foe, real, .16 - .05 * this.introT); return; }
    if (Upper.on) { Upper.step(real); return; }
    let dt = real; if (FX.stop > 0) { FX.stop -= real; dt = 0; } else if (FX.slow > 0) { FX.slow -= real; dt *= .34; }
    const g = this.fight, m = this.me, kind = this.cfg.kind; m.boost = kind !== 'versus' && Abuse.on('dmg14') ? 1.4 : 1; if (kind === 'dojo') { g.time = 60; this.foe.mv = 0; }
    if (this.mode === 'fight') {
      m.mv = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0); m.guard = !!this.held.guard; m.hold = this.held.dodge;
      if (VS.guest) VS.puppet(dt); else this.acc = (this.acc || 0) + dt; while (this.acc >= 1 / 120) { this.acc -= 1 / 120; this.brain.step(1 / 120); g.step(1 / 120); if (Upper.on) break; }
      if (this.lastDown && !this.fell && this.lastDown.anim === 'fall' && this.lastDown.animT > .58) { this.fell = true; Snd.thud(); FX.shake = 16; FX.dustUp(this.lastDown.x - this.lastDown.dir * 90, 16); }
      if (g.over) { this.endT += real; const w = g.over.w; if (this.endT > 1.1 && w.anim !== 'win' && w.state === 'idle') w.play('win'); if (this.endT > 3.4) { this.settle(); return; } }
    }
    for (const f of [m, this.foe]) this.animate(f, dt, real);
    FX.step(dt, real); FX.follow(m, this.foe, real, g.phase === 'count' ? .05 : 0); if (this.note) { this.note.l -= real; if (this.note.l <= 0) this.note = null; } this.low = Math.max(0, (this.low || 0) - real);
  },

  animate(f, dt) {
    if ((f.venom > 0) !== !!f.beast) { f.beast = f.venom > 0; if (f.beast) f.human = f.look; f.look = f.beast ? { ...f.human, ...VENOM.look, bulk: (f.human.bulk || 1) + .12 } : f.human; f.pic = null; }
    const an = f.anim, M = MOTIONS[an]; f.bob += dt * (f.tired ? 3.4 : 5.2);
    if (f.state === 'punch' && an === f.move) f.animT = f.t;
    else if (f.state === 'hit') f.animT += dt * Math.max(.7, M.dur / Math.max(.2, f.lock)); else f.animT += dt;
    if (an === 'blockHit' && f.animT > .2) { f.anim = f.state === 'block' ? 'block' : 'idle'; f.animT = 0; }
    if ((an === 'waistHit' || an === 'waistHigh') && f.animT > .2) { f.anim = f.state === 'waist' ? f.wAnim || 'waistF' : 'idle'; f.animT = 0; }
    if (an === 'fall' && f.animT >= M.dur) { f.anim = 'down'; f.animT = 0; }
    let p = samplePose(f.anim, f.animT);
    if (f.anim === 'idle' || f.anim === 'block') {
      const s = Math.sin(f.bob), q = f.anim === 'idle' ? 1 : .4, mv = f.vis || 0; p.hy += s * 3.2 * q; p.ly += Math.sin(f.bob + .7) * 2.6 * q; p.ry += Math.sin(f.bob + 1.1) * 2.2 * q; p.lx += Math.cos(f.bob * .5) * 2 * q; p.ln += mv * 5 + s * .8;
      if (f.tired) { p.ly += 15; p.ry += 17; p.ln += 6; p.hy -= 5; }
    }
    // 주먹이 상대를 뚫지 않게 거리에 맞춰 멈춘다
    if (f.state === 'punch') {
      const o = f === this.me ? this.foe : this.me, m = MOVES[f.move], gap = Math.abs(o.x - f.x) / SC - (m.lv === 'body' ? 24 : 36) - 30, base = p.hx + Math.sin(p.ln * Math.PI / 180) * BODY.spine;
      if (o.state !== 'down' && o.state !== 'getup') for (const h of ['lx', 'rx']) if (p[h] > 56) p[h] = Math.max(46, Math.min(p[h], gap - base));
    }
    if (f.state === 'punch' && p.kk > .8) { const o = f === this.me ? this.foe : this.me; if (o.state !== 'down' && o.state !== 'getup') p.bx = Math.max(60, Math.min(p.bx, Math.abs(o.x - f.x) / SC - (MOVES[f.move].lv === 'low' ? 10 : 34))); }   // 발도 몸 앞에서 멈춘다
    if (f.from && f.blend < 1) { f.blend = Math.min(1, f.blend + dt / (f.ease || .065)); p = mixPose(f.from, p, EASE.io(f.blend)); }
    f.pose = p; f.vis = lerp(f.vis || 0, clamp((f.x - (f.px === undefined ? f.x : f.px)) / Math.max(dt, .001) / 230, -1, 1) * f.dir, .2); f.px = f.x;
    // 발은 바닥에 붙어 있다가 몸이 멀어지면 한 발씩 옮긴다
    const tgt = { l: f.x + f.dir * SC * p.fx, r: f.x + f.dir * SC * p.bx };
    if (!f.feet) f.feet = { l: { x: tgt.l, u: 1 }, r: { x: tgt.r, u: 1 } };
    const F = f.feet, planted = ['idle', 'block', 'hit', 'lean', 'duck', 'waist', 'stun'].includes(f.state);
    for (const s of ['l', 'r']) {
      const q = F[s], o = F[s === 'l' ? 'r' : 'l'], T = tgt[s]; q.y = s === 'l' ? p.fy : p.by;
      if (!planted) { q.u = 1; q.x += (T - q.x) * (s === 'r' && p.kk > .05 ? 1 : Math.min(1, dt * 20)); continue; }
      if (q.u < 1) { q.u = Math.min(1, q.u + dt / .13); q.x = lerp(q.a, T, EASE.io(q.u)); q.y += Math.sin(q.u * Math.PI) * 9; }
      else if (Math.abs(T - q.x) > 26 && (o.u >= 1 || Math.abs(T - q.x) > 60) && Math.abs(T - q.x) >= Math.abs(tgt[s === 'l' ? 'r' : 'l'] - o.x) - 1) { q.u = 0; q.a = q.x; }
    }
    const loc = q => [(q.x - f.x) * f.dir / SC, q.y]; f.J = solve(p, { l: loc(F.l), r: loc(F.r) });
    if (f.state === 'punch' && dt > 0) { const M2 = MOTIONS[f.move], i = Math.min(f.hitI, M2.hit.length - 1), at = f.t - M2.hit[Math.max(0, f.hitI - 1)]; if (M2.hit[i] - f.t < .1 && M2.hit[i] - f.t > 0 || (f.hitI && at < .07)) { const hd = M2.hand[Math.max(0, f.t < M2.hit[i] ? i : f.hitI - 1)], e = (hd === 'f' ? f.J.lR : hd === 'l' ? f.J.aL : f.J.aR).end; FX.trace(f, f.x + f.dir * SC * e[0], GROUND + SC * e[1]); } }
  },
  /* 독왕의 기운 */
  fume(c, f) {
    const t = this.t, x = f.x, y = GROUND - SC * 170, a = Math.min(1, f.venom) * (.8 + Math.sin(t * 7) * .2), g = c.createRadialGradient(x, y, 20, x, y, 250); g.addColorStop(0, `rgba(140,220,70,${.34 * a})`); g.addColorStop(1, 'rgba(90,30,140,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - 250, y - 250, 500, 500);
    if (!Save.d.calm) for (let i = 0; i < 12; i++) { const u = (t * (.5 + i % 3 * .16) + i * .37) % 1, s = (1 - u) * (5 + i % 4 * 2); c.fillStyle = i % 3 ? `rgba(150,224,74,${.5 * (1 - u) * a})` : `rgba(150,80,220,${.6 * (1 - u) * a})`; c.beginPath(); c.arc(x + Math.sin(i * 2.4 + t * 2) * (46 + i * 4), GROUND - 20 - u * 330, s, 0, TAU); c.fill(); }
    c.restore();
  },
  boxer(c, f) {
    if (!f.J) return; if (f.venom > 0) this.fume(c, f); const low = f.hp / f.maxHp;
    shadow(c, f.x + f.dir * SC * f.pose.hx * .6, GROUND, 1);
    Rig.draw(c, f.x, GROUND, f.dir, SC, f.J, f.look, { flash: f.flash * .3 * (Save.d.calm ? .3 : 1), angry: 1, reflect: .15, bruise: clamp(1.1 - low * 1.4, 0, 1), closed: f.state === 'hit' && f.t < .12 || f.anim === 'down', open: f.state === 'hit' && MOVES ? 2.5 : f.tired ? 1.6 : 0, rimX: f.x < 640 ? -2 : 2 });
  },

  render(real) {
    const c = ctx, vw = this.vw; c.setTransform(this.k, 0, 0, this.k, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#050405'; c.fillRect(0, 0, vw, 720);
    if (this.mode === 'cut' && Cut.on) Cut.draw(c, vw);
    else if ((this.mode === 'fight' || this.mode === 'after') && this.fight) {
      if (Upper.on) Upper.draw(c, vw);
      else {
        c.save(); FX.apply(c, vw); const px = (FX.cam.x - 640); Scene.draw(c, this.cfg.foe.venue, this.t, px); FX.drawTrail(c);
        const [a, b] = this.me.state === 'punch' || this.foe.state === 'down' ? [this.foe, this.me] : [this.me, this.foe]; this.boxer(c, a); this.boxer(c, b);
        Scene.lights(c, this.t, .8); FX.draw(c); Scene.front(c, px); c.restore();
        if (FX.flash > 0 && !Save.d.calm) { c.fillStyle = `rgba(255,240,214,${FX.flash * .5})`; c.fillRect(0, 0, vw, 720); }
      }
    } else if (this.mode === 'menu') this.backdrop(c, vw, real);
    c.setTransform(1, 0, 0, 1, 0, 0); Scene.post(c, view.width, view.height, this.mode === 'fight' ? .75 : 1);
    if (this.mode === 'fight' && !Upper.on) { c.setTransform(this.k, 0, 0, this.k, 0, 0); this.hud(c, vw); }
  },
  /* 메뉴 뒤 무대. 상점의 기술 탭에서는 고른 기술을 직접 보여준다 */
  backdrop(c, vw, real) {
    const q = UI.preview; c.save(); const z = 1.24; c.translate(vw / 2, 0); c.scale(z, z); const fx = this.port ? 640 : 640 + vw * .2; const show = q && q.anim && !this.port; c.translate(-640, show ? -210 : -118);
    Scene.draw(c, UI.name === 'card' ? FOES[UI.foeI].venue : UI.name === 'endless' ? 2 : 0, this.t, Math.sin(this.t * .1) * 20, .9); c.fillStyle = 'rgba(5,4,5,.4)'; c.fillRect(-500, -100, 2300, 900);
    if (q && q.glove) { this.showcase(c, q.glove, fx); c.restore(); return; }
    let p, look = myLook(), dir = -1;
    if (q && q.anim) { q.t += real; dir = q.dir; let id = q.anim, D = MOTIONS[id] ? MOTIONS[id].dur : 0, t = q.t;
      if (id === 'combo') { const seq = ['jab', 'jab', 'straight', 'hook', 'lowKick', 'upper', 'highKick'], full = seq.reduce((a, s) => a + MOTIONS[s].dur + .12, .9); t %= full; id = 'idle'; for (const s of seq) { const L = MOTIONS[s].dur + .12; if (t < L) { id = t < MOTIONS[s].dur ? s : 'idle'; break; } t -= L; } p = samplePose(id, t); }
      else { t %= D + .8; p = t < D ? samplePose(id, t) : samplePose('idle', 0); } p.hy += Math.sin(this.t * 5) * 2.4; p.ly += Math.sin(this.t * 5 + .8) * 2;
    } else if (q) { look = q.look; dir = q.dir; p = samplePose('idle', 0); p.hy += Math.sin(this.t * 4.6) * 3; p.ly += Math.sin(this.t * 4.6 + .8) * 2.6; p.ry += Math.sin(this.t * 4.6 + 1.2) * 2.4; }
    else p = samplePose('stand', this.t);
    const x = fx - (q && q.anim ? 70 : 0); shadow(c, x, GROUND, 1); Rig.draw(c, x, GROUND, dir, show ? 1.12 : 1.34, solve(p), look, { dark: q ? .06 : .24, rim: 1, rimX: 2.2, angry: 1, reflect: .16 }); Scene.lights(c, this.t, .9); c.restore();
  },

  /* 글러브 진열대 */
  showcase(c, g, x) {
    const t = this.t, R = RARITY[g.r], y = 416 + Math.sin(t * 1.3) * 7, n = parseInt(R.col.slice(1), 16), col = `${n >> 16},${n >> 8 & 255},${n & 255}`;
    c.fillStyle = 'rgba(4,3,4,.58)'; c.fillRect(-500, -100, 2300, 900);
    // 설명 글자 위쪽에만 놓이도록 받침대 기준으로 줄인다
    const low = innerHeight <= 460 && !this.port, zs = low ? .46 : .7; c.save(); c.translate(x, low ? 350 : 408); c.scale(zs, zs); c.translate(-x, -580);
    c.save(); c.globalCompositeOperation = 'lighter';
    let q = c.createLinearGradient(0, -60, 0, 620); q.addColorStop(0, 'rgba(255,232,194,.26)'); q.addColorStop(1, 'rgba(255,226,184,.02)'); c.fillStyle = q; c.beginPath(); c.moveTo(x - 40, -60); c.lineTo(x + 40, -60); c.lineTo(x + 210, 610); c.lineTo(x - 210, 610); c.fill();
    q = c.createRadialGradient(x, y - 40, 10, x, y - 40, 270); q.addColorStop(0, `rgba(${col},${.12 + g.r * .05})`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.fillRect(x - 280, y - 320, 560, 560);
    if (g.r >= 4) for (let i = 0; i < 14; i++) FX.cut(c, x, y - 40, i / 14 * TAU + t * .07, 130, 130 + (i % 3) * 46, 7, `rgba(${col},.13)`);
    if (g.r >= 3) for (let i = 0; i < 22; i++) { const u = (t * (.05 + i % 5 * .012) + i * .37) % 1; c.fillStyle = `rgba(${col},${Math.sin(u * Math.PI) * .7})`; const s = 1.4 + i % 3; c.fillRect(x + Math.sin(i * 2.4 + t * .3) * 150, 580 - u * 380, s, s); }
    c.restore();
    // 받침대
    const top = 580; let k = c.createLinearGradient(x - 130, 0, x + 130, 0); k.addColorStop(0, '#0b090a'); k.addColorStop(.4, '#3b3330'); k.addColorStop(.62, '#2a2422'); k.addColorStop(1, '#080607');
    c.fillStyle = k; c.beginPath(); c.moveTo(x - 128, top); c.lineTo(x + 128, top); c.lineTo(x + 122, 650); c.quadraticCurveTo(x, 684, x - 122, 650); c.fill();
    k = c.createLinearGradient(0, top, 0, 660); k.addColorStop(0, 'rgba(5,4,5,0)'); k.addColorStop(1, 'rgba(5,4,5,.96)'); c.fillStyle = k; c.fillRect(x - 132, top, 264, 100);
    k = c.createRadialGradient(x, top - 4, 6, x, top, 128); k.addColorStop(0, '#8d7d6b'); k.addColorStop(1, '#2d2623'); c.fillStyle = k; c.beginPath(); c.ellipse(x, top, 128, 21, 0, 0, TAU); c.fill(); c.strokeStyle = `rgba(${col},.75)`; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(x, top, 74 - Math.sin(t * 1.3) * 4, 11, 0, 0, TAU); c.fill();
    const a = gloveArt(g), z = 330; c.save(); c.translate(x, y - 30); c.save(); c.translate(42, 10); c.scale(-1, 1); c.rotate(-.1); c.globalAlpha = 1; c.drawImage(a, -z / 2, -z / 2, z, z); c.restore(); c.rotate(Math.sin(t * .9) * .035); c.drawImage(a, -z / 2 - 34, -z / 2 + 8, z, z); c.restore(); c.restore();
    Scene.lights(c, t, .35);
  },
  /* 경기 전 선수 소개 */
  tale(c, vw) {
    const T = 2.5 - this.introT, a = step01(T, .1, .6) * (1 - step01(T, 2.15, 2.5)), sl = (1 - step01(T, .1, .8)) * 60, w = Math.min(430, vw * .36);
    c.save(); const b = 84 * step01(T, 0, .35) * (1 - step01(T, 2.2, 2.5)); c.fillStyle = '#040304'; c.fillRect(0, 0, vw, b); c.fillRect(0, 720 - b, vw, b); c.globalAlpha = a;
    const d = Save.d;
    for (const [f, s, sub] of [[this.me, 0, `${d.wins}승 ${d.losses}패, ${myGlove().name}`], [this.foe, 1, this.cfg.foe.tag]]) {
      const x = s ? vw - 56 + sl : 56 - sl, al = s ? 'right' : 'left', g = c.createLinearGradient(s ? vw : 0, 0, s ? vw - w - 150 : w + 150, 0); g.addColorStop(0, 'rgba(5,4,5,.9)'); g.addColorStop(1, 'rgba(5,4,5,0)'); c.fillStyle = g; c.fillRect(s ? vw - w - 150 : 0, 462, w + 150, 258);
      c.textAlign = al; c.font = `700 54px ${SERIF}`; c.fillStyle = '#f1e6cd'; c.fillText(f.name, x, 540); c.font = `500 18px ${SERIF}`; c.fillStyle = '#c9a45c'; c.fillText(sub, x, 576); c.fillStyle = s ? '#c9a45c' : '#b01c27'; c.fillRect(s ? x - 96 : x, 482, 96, 2);
    }
    c.restore();
  },
  portrait(f, side) {                            // 체력바 옆 초상
    if (f.pic) return f.pic; const k = f.pic = makeCanvas(148, 148), c = k.getContext('2d'); c.scale(2, 2); c.beginPath(); c.arc(37, 37, 33, 0, TAU); c.save(); c.clip();
    const g = c.createRadialGradient(37, 22, 4, 37, 37, 40); g.addColorStop(0, '#5d4b40'); g.addColorStop(1, '#0d0a0b'); c.fillStyle = g; c.fillRect(0, 0, 74, 74);
    c.translate(37, 42); if (side) c.scale(-1, 1); limb(c, [-4, 44], [-3, 14], [[0, 30, 34], [.5, 17, 17], [1, 14, 14]], toneLUT(f.look.skin), .8); drawHead(c, f.look, { angry: 1 }); c.restore();
    c.strokeStyle = '#0a0809'; c.lineWidth = 5; c.stroke(); c.strokeStyle = side ? '#c9a45c' : '#b01c27'; c.lineWidth = 1.8; c.stroke(); return k;
  },

  /* 수련장: 남은 시간과 네 가지 능력이 얼마나 올랐는지 */
  dojoHud(c, vw, y, tx) {
    const ms = Abuse.left('dojo'), w = 138, x0 = vw / 2 - w * 2, d = Save.d; tx(clock(ms), vw / 2, y + 14, `700 34px ${SERIF}`, 'center', ms <= 10000 ? '#d3434c' : '#ece0c6'); tx('수련장', vw / 2, y + 36, `400 14px ${SANS}`, 'center', '#a1957f');
    c.fillStyle = 'rgba(8,6,7,.86)'; c.fillRect(x0 - 8, 98, w * 4 + 16, 66);
    TRAIN.forEach((t, i) => { const x = x0 + i * w + 8, lv = d.st[t.id], max = lv >= TRAIN_MAX, r = max ? 1 : d.dojo[t.id] / dojoNeed(lv); tx(t.name, x, 119, `600 17px ${SERIF}`, 'left', '#ece0c6'); tx(max ? '완성' : String(lv), x + w - 18, 119, `700 17px ${SERIF}`, 'right', '#c9a45c'); c.fillStyle = 'rgba(236,224,198,.16)'; c.fillRect(x, 127, w - 18, 6); c.fillStyle = max ? '#c9a45c' : '#d2333f'; c.fillRect(x, 127, (w - 18) * r, 6); tx({ pow: '훅, 어퍼', spd: '잽', hp: '바디', sta: '발차기' }[t.id], x, 153, `400 14px ${SANS}`, 'left', '#a1957f'); });
  },
  hud(c, vw) {
    if (this.introT > 0) { this.tale(c, vw); return; }
    const g = this.fight, W = Math.min(430, (vw - 224) / 2 - 78), y = 44, tx = (s, x, yy, f, al, col) => { c.font = f; c.textAlign = al; c.fillStyle = col; c.fillText(s, x, yy); };
    c.save(); const gr = c.createLinearGradient(0, 0, 0, 120); gr.addColorStop(0, 'rgba(5,4,5,.75)'); gr.addColorStop(1, 'rgba(5,4,5,0)'); c.fillStyle = gr; c.fillRect(0, 0, vw, 120);
    for (const [f, side] of [[this.me, 0], [this.foe, 1]]) {
      const x0 = side ? vw - 112 - W : 112, u = clamp(f.hp / f.maxHp, 0, 1); f.lag = f.lag === undefined || f.lag < u ? u : lerp(f.lag, u, f.state === 'hit' ? .01 : .06);
      const bar = (v, yy, h, col) => { if (v <= 0) return; const s = h * .5 * (side ? 1 : -1), l = side ? x0 : x0 + W * (1 - v), r = l + W * v; c.fillStyle = col; c.beginPath(); c.moveTo(l - s, yy); c.lineTo(r - s, yy); c.lineTo(r, yy + h); c.lineTo(l, yy + h); c.fill(); };
      c.drawImage(this.portrait(f, side), side ? vw - 98 : 24, 14, 74, 74); const hg = c.createLinearGradient(0, y, 0, y + 15); hg.addColorStop(0, '#fff6df'); hg.addColorStop(.45, '#e6d8ba'); hg.addColorStop(1, '#a89675'); const lo = c.createLinearGradient(0, y, 0, y + 15); lo.addColorStop(0, '#f0b08a'); lo.addColorStop(1, '#a5543c');
      tx(f.name, side ? x0 + W : x0, y - 9, `700 23px ${SERIF}`, side ? 'right' : 'left', '#ece0c6');
      if (this.cfg.foe.tag && side) { const w = c.measureText(f.name).width; tx(this.cfg.foe.tag, x0 + W - w - 12, y - 10, `400 14px ${SANS}`, 'right', '#a1957f'); }
      bar(1, y, 15, 'rgba(236,224,198,.13)'); bar(f.lag, y, 15, '#8d1720'); bar(u, y, 15, u < .25 ? lo : hg); bar(1, y + 16, 1, side ? 'rgba(201,164,92,.7)' : 'rgba(176,28,39,.8)');
      const s = f.st / f.maxSt; bar(1, y + 20, 5, 'rgba(236,224,198,.1)'); bar(s, y + 20, 5, f.tired || (!side && this.low > 0) ? '#b01c27' : '#9b8f7a');
      for (let i = 0; i < 3; i++) { const bx = side ? x0 + W - 13 - i * 18 : x0 + i * 18; c.strokeStyle = 'rgba(236,224,198,.3)'; c.lineWidth = 1; c.strokeRect(bx + .5, y + 33.5, 12, 6); if (i < f.downs) { c.fillStyle = '#b01c27'; c.fillRect(bx, y + 33, 13, 7); } }
    }
    if (this.cfg.kind === 'dojo') this.dojoHud(c, vw, y, tx);
    else { tx(String(Math.ceil(g.time)), vw / 2, y + 17, `700 42px ${SERIF}`, 'center', g.time <= 10 && g.phase === 'fight' ? '#d3434c' : '#ece0c6'); tx(`${g.round}라운드`, vw / 2, y + 39, `400 14px ${SANS}`, 'center', '#a1957f'); }
    // 기세와 장착 기술
    const eq = [Save.d.equip[0], ULT.id], bx = 40; let by = 690;
    if (!this.port && !isTouch) {
      tx('기세', bx, by - 13, `400 14px ${SANS}`, 'left', '#a1957f'); c.fillStyle = 'rgba(236,224,198,.13)'; c.fillRect(bx, by - 4, 210, 5); c.fillStyle = this.me.spirit >= 100 ? '#d2333f' : '#9c1820'; c.fillRect(bx, by - 4, 2.1 * this.me.spirit, 5);
      eq.forEach((s, i) => { if (!s) return; const x = vw - 40 - (1 - i) * 210, m = MOVES[s], cd = this.me.cd[s] || 0, ok = g.can(this.me, s); tx(`${i ? 'E  궁극기' : 'Q  ' + m.name}`, x, by - 13, `600 16px ${SERIF}`, 'right', ok ? '#ece0c6' : '#766c5e'); const r = m.spirit ? this.me.spirit / 100 : 1 - cd / m.cd; c.fillStyle = 'rgba(236,224,198,.13)'; c.fillRect(x - 170, by - 4, 170, 3); c.fillStyle = ok ? '#ece0c6' : '#766c5e'; c.fillRect(x - 170 * r, by - 4, 170 * r, 3); });
    } else { c.fillStyle = 'rgba(236,224,198,.13)'; c.fillRect(112, 88, W * .6, 4); c.fillStyle = '#b01c27'; c.fillRect(112, 88, W * .6 * this.me.spirit / 100, 4);
      eq.forEach((s, i) => { const b = document.querySelector(`[data-skill="${i}"]`); if (s) { const ok = g.can(this.me, s); b.classList.toggle('off', !ok); b.classList.toggle('lit', !!i && ok); } }); }
    if (this.me.toxic) {
      const m = this.me, ok = g.canMorph(m), r = m.venom > 0 ? m.venom / VENOM.time : m.spirit / 100; $('#morph').classList.toggle('off', !ok && !(m.venom > 0)); $('#morph').classList.toggle('lit', ok);
      if (!isTouch && !this.port) { tx(m.venom > 0 ? `독왕 ${Math.ceil(m.venom)}초` : 'R  독왕 변신', bx, by - 45, `600 16px ${SERIF}`, 'left', ok || m.venom > 0 ? '#a6e05a' : '#766c5e'); c.fillStyle = 'rgba(236,224,198,.13)'; c.fillRect(bx, by - 37, 210, 3); c.fillStyle = '#a6e05a'; c.fillRect(bx, by - 37, 210 * r, 3); }
    }
    if (this.me.combo > 1) { tx(`${this.me.combo}연타`, 40, 148, `700 30px ${SERIF}`, 'left', '#ece0c6'); }
    if (g.phase === 'count' && g.count) {
      tx(String(g.count), vw / 2, 330, `700 150px ${SERIF}`, 'center', 'rgba(240,230,206,.95)');
      if (g.down === this.me) { const r = clamp(g.mash / g.mashNeed, 0, 1); tx(isTouch ? '펀치 버튼을 연타해서 일어나라' : '펀치 키를 연타해서 일어나라', vw / 2, 384, `500 20px ${SERIF}`, 'center', '#ece0c6'); c.fillStyle = 'rgba(236,224,198,.2)'; c.fillRect(vw / 2 - 150, 404, 300, 7); c.fillStyle = '#b01c27'; c.fillRect(vw / 2 - 150, 404, 300 * r, 7); }
    } else if (this.note) { const n = this.note, a = Math.min(1, n.l * 4, (n.m - n.l) * 6); c.globalAlpha = clamp(a, 0, 1); c.font = `700 ${n.s === 'KO' ? 150 : 72}px ${SERIF}`; c.fillStyle = '#f1e6cd'; c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 24; c.textAlign = 'center'; spaced(c, n.s, vw / 2, 300, 6); if (n.sub) { c.font = `500 26px ${SERIF}`; c.fillText(n.sub, vw / 2, 346); } }
    c.restore();
  }
};

/* 장면이 바뀔 때 검은 막에서 서서히 밝아진다 */
function veil() { const v = $('#veil'); v.classList.remove('lift'); void v.offsetWidth; v.classList.add('lift'); }

const KEYS = { KeyA: 'jab', KeyS: 'straight', KeyD: 'hook', KeyF: 'body', KeyW: 'upper', KeyZ: 'lowKick', KeyX: 'highKick', KeyR: 'venom', ArrowUp: 'lean' }, HOLD = { ArrowLeft: 'left', ArrowRight: 'right', Space: 'guard' }, DODGE = { ArrowDown: 'duck', KeyC: 'waist' };
addEventListener('keydown', e => {
  Snd.unlock();
  if (Cut.on) { if (['Escape', 'Enter', 'Space'].includes(e.code) && !e.repeat) { e.preventDefault(); Cut.skip(); } return; }
  if (Game.mode !== 'fight') { if (e.code === 'Escape' && ['options', 'card', 'endless', 'road', 'shop', 'account', 'friend', 'admin'].includes(UI.name)) UI.menu(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (Game.paused || UI.name === 'pause') UI.resume(); else Game.pauseNow(); return; }
  if (Game.paused) return;
  if (HOLD[e.code]) { e.preventDefault(); if (!e.repeat && Game.fight.phase === 'count') Game.tap(); Game.held[HOLD[e.code]] = 1; }
  else if (DODGE[e.code]) { e.preventDefault(); if (!e.repeat) Game.dodge(DODGE[e.code], Game.held.left ? -1 : Game.held.right ? 1 : Game.me.dir); }
  else if (!e.repeat && KEYS[e.code]) { e.preventDefault(); Game.tap(KEYS[e.code]); } else if (!e.repeat && (e.code === 'KeyQ' || e.code === 'KeyE')) Game.skill(e.code === 'KeyQ' ? 0 : 1);
});
addEventListener('keyup', e => { if (DODGE[e.code] && Game.held.dodge.startsWith(DODGE[e.code])) Game.dodge(''); if (HOLD[e.code]) Game.held[HOLD[e.code]] = 0; });
const letGo = () => { Game.held = { left: 0, right: 0, guard: 0, dodge: '' }; if (!VS.playing) Game.pauseNow(); };
addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
addEventListener('pointerdown', () => Snd.unlock()); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', () => Game.resize());
document.querySelectorAll('#pad button').forEach(b => {
  const up = () => { b.classList.remove('down'); if (b.dataset.hold) Game.held[b.dataset.hold] = 0; };
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { } b.classList.add('down'); Snd.unlock(); const q = b.dataset; if (q.hold) { Game.held[q.hold] = 1; if (Game.fight && Game.fight.phase === 'count') Game.tap(); } else if (q.tap) Game.tap(q.tap); else Game.skill(+q.skill); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up);
});
/* 조이스틱: 가운데에서 조금만 벗어나도 그쪽으로 걷는다 */
{
  const s = $('#stick'), k = s.firstElementChild; let id = null;
  const at = e => { const r = s.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
    k.style.transform = `translate(${x * R * .52}px, ${y * R * .52}px)`; Game.held.left = x < -.24 ? 1 : 0; Game.held.right = x > .24 ? 1 : 0; };
  const off = e => { if (e.pointerId !== id) return; id = null; k.style.transform = ''; s.classList.remove('down'); Game.held.left = Game.held.right = 0; };
  s.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { s.setPointerCapture(id); } catch (_) { } s.classList.add('down'); Snd.unlock(); if (Game.fight && Game.fight.phase === 'count') Game.tap(); at(e); });
  s.addEventListener('pointermove', e => { if (e.pointerId === id) at(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(n, off);
}
/* 무빙 버튼: 그냥 누르면 머리 빼기, 아래로 숙이기, 옆으로 허리 막기.
   누른 자리를 기준으로 재므로 버튼 어디를 눌러도 같고, 멀리 끌면 기준점이 따라와 되돌리기 쉽다 */
{
  const s = $('#dodge'), k = s.querySelector('i'); let id = null, x0 = 0, y0 = 0, cur = '', done = false, timer = 0;
  const show = d => { cur = d; s.dataset.dir = d; }, lean = () => { clearTimeout(timer); if (done || cur) return; done = true; show('lean'); Game.tap('lean'); };
  const move = e => {
    const R = s.offsetWidth, T = clamp(R * .18, 9, 15); let x = e.clientX - x0, y = e.clientY - y0, d = Math.hypot(x, y); const far = Math.min(R * .6, 42);
    if (d > far) { x0 += x * (1 - far / d); y0 += y * (1 - far / d); x *= far / d; y *= far / d; d = far; }
    k.style.transform = `translate(${x * .42}px, ${y * .42}px)`; const held = cur && cur !== 'lean';
    if (d < (held ? T * .55 : T)) { if (held) { show(''); done = true; Game.dodge(''); } return; }
    const down = y > Math.abs(x) * (cur === 'duck' ? .7 : held ? 1.4 : 1), side = !down && Math.abs(x) > -y;
    if (!down && !side) { if (held) { show(''); Game.dodge(''); } lean(); return; }
    const to = down ? 'duck' : x < 0 ? 'left' : 'right'; if (to === cur) return; clearTimeout(timer); done = true; show(to); Game.dodge(down ? 'duck' : 'waist', x);
  };
  const off = e => { if (e.pointerId !== id) return; if (e.type === 'pointerup') lean(); clearTimeout(timer); id = null; show(''); k.style.transform = ''; s.classList.remove('down'); Game.dodge(''); };
  s.addEventListener('pointerdown', e => {
    e.preventDefault(); if (id !== null) return; id = e.pointerId; try { s.setPointerCapture(id); } catch (_) { } s.classList.add('down'); Snd.unlock(); x0 = e.clientX; y0 = e.clientY; show(''); done = false;
    if (Game.fight && Game.fight.phase === 'count') { done = true; Game.tap(); return; } timer = setTimeout(lean, 70);
  });
  s.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(n, off);
}
/* 휴대폰은 가로로 한다. 되는 기기에서는 화면을 가로로 고정하고, 안 되면 돌려 달라고 안내한다 */
const Turn = {
  need: matchMedia('(orientation: portrait) and (pointer: coarse)'),
  async lock() { const e = document.documentElement; if (!isTouch || !e.requestFullscreen) return; try { if (!document.fullscreenElement) await e.requestFullscreen(); await screen.orientation.lock('landscape'); } catch (_) { } }
};
Turn.need.addEventListener('change', () => { if (Turn.need.matches && !document.body.classList.contains('tall')) letGo(); });
$('#turnGo').hidden = !document.documentElement.requestFullscreen; $('#turnGo').onclick = () => Turn.lock(); $('#turnNo').onclick = () => document.body.classList.add('tall');
$('#boot').addEventListener('click', () => Turn.lock());
$('#skip').onclick = () => Cut.skip(); $('#pauseBtn').onclick = () => Game.pauseNow();

/* 준비 화면. 처음 그리는 그림은 브라우저가 준비하느라 멈칫하므로, 가림막 뒤에서 모든 장면을 한 번씩 그려 둔다 */
const Boot = {
  i: 0, steps: [], rest: 0,
  build() {
    const s = this.steps, shot = (n, ...ts) => ts.forEach(t => s.push(() => { ctx.save(); Shots[n](ctx, Game.vw, t, t / 6); ctx.restore(); }));
    for (const v of [0, 1, 2]) s.push(() => Scene.ringLayer(v));
    if (!Save.d.intro) { shot('alley', 1, 4); shot('gym', .3, 1.7); shot('wrap', .8, 2.6, 3.7); shot('corridor', 1, 3); shot('ring', .5, 1.4, 4); }
    s.push(() => { Game.start({ foe: FOES[2], kind: 'warm', i: 0 }); Game.clearPad(); Game.brain.step = () => { }; const g = Game.fight; g.phase = 'fight'; Game.me.x = 555; Game.foe.x = 745; });
    for (const id of ['jab', 'straight', 'hook', 'body', 'upper', 'lowKick', 'highKick']) s.push(() => { Game.me.st = 100; Game.fight.act(Game.me, id); }, null, null, null);
    s.push(() => { Game.foe.guard = true; Game.fight.act(Game.me, 'hook'); }, null, null, () => { Game.fight.knock(Game.me, Game.foe); }, null, null, null, null);
    for (const t of [.1, .3, .43, .5, .8, 1, 1.4]) s.push(() => { Upper.play(Game.me, Game.foe, true, null); Upper.hitDone = true; Upper.t = t; });
    s.push(() => { Upper.on = false; FX.reset(); Game.fight = null; Game.note = null; Game.lastDown = null; Snd.base = 0; Scene.hype = .2; });
  },
  step() {
    if (!this.steps.length) this.build();
    if (this.i < this.steps.length) {
      const c = ctx, f = this.steps[this.i++]; c.setTransform(Game.k, 0, 0, Game.k, 0, 0); if (f) f();
      if (Game.fight) { if (!Upper.on) { Game.tick(.05); Game.tick(.05); } Game.render(.05); }
      $('#boot i').style.transform = `scaleX(${this.i / this.steps.length})`; return;
    }
    if (this.rest++ < 3) return;
    Game.mode = 'idle'; Game.slowT = 0; Game.ready = true; NET.start();
    if (Save.d.intro) { $('#boot').remove(); UI.menu(); return; }
    const b = $('#boot'); b.classList.add('ready'); b.querySelector('p').textContent = isTouch ? '화면을 눌러 시작' : '클릭하거나 아무 키나 눌러 시작';
    const go = e => { if (e) e.preventDefault(); removeEventListener('keydown', go, true); b.remove(); Snd.unlock(); Game.intro(); };
    b.onclick = go; addEventListener('keydown', go, true);
  }
};

Game.resize();
requestAnimationFrame(t => Game.frame(t));
