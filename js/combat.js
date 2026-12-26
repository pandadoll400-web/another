/* 경기 규칙. 그리기와 분리되어 있어 화면 없이도 돌아간다. */
/* 맹독 글러브의 변신. 때린 상대에게는 독이 남지만 독만으로 쓰러지지는 않는다 */
const VENOM = { time: 12, dmg: 1.25, take: .85, spd: 1.12, poison: 3, bite: 1.4, look: { skin: [92, 62, 128], hair: [150, 224, 74], hairStyle: 'mohawk', beard: 0, trunk: [22, 18, 28], trim: [150, 224, 74], boot: [40, 26, 56], band: null } };
const EVADES = ['lean', 'duck', 'waistF', 'waistB'], DUCK_MAX = .9;
class Boxer {
  constructor(name, st, look, x, dir) {
    this.name = name; this.look = look; this.x = x; this.dir = dir;
    this.maxHp = 100 + st.hp * 9; this.hp = this.maxHp;
    this.maxSt = 100 + st.sta * 7; this.st = this.maxSt; this.regen = 19 + st.sta * 1.4;
    this.pow = 1 + st.pow * .065; this.spd = 1 + st.spd * .024;
    this.spirit = 0; this.downs = 0; this.vx = 0; this.mv = 0;
    this.state = 'idle'; this.t = 0; this.lock = 0; this.move = null; this.hitI = 0;
    this.buf = null; this.bufT = 0; this.cd = {}; this.guard = false; this.hold = ''; this.spent = false; this.want = ''; this.wantT = 0; this.leanCd = 0; this.slipT = 0; this.combo = 0; this.comboT = 0; this.taken = 0;
    this.boost = 1; this.toxic = false; this.venom = 0; this.poison = 0; this.landed = 0; this.dealt = 0; this.roundDealt = 0; this.cards = 0; this.thrown = {};
    this.anim = 'idle'; this.animT = 0; this.flash = 0; this.bob = Math.random() * 6;
    this.pose = { ...STANCE }; this.from = null; this.blend = 1; this.feet = null;
  }
  get tired() { return this.st < 14; }
  get free() { return this.state === 'idle' || this.state === 'block'; }
  play(a) { this.ease = /^(lean|duck|waist)/.test(this.anim) || /^(duck|waist[FB])/.test(a) ? .1 : .065; if (/^waist[FB]/.test(a)) this.wAnim = a; this.seq = (this.seq || 0) + 1; this.from = { ...this.pose }; this.blend = 0; this.anim = a; this.animT = 0; }
  set(state, anim, lock) { this.state = state; this.t = 0; this.lock = lock || 0; this.play(anim || state); }
}

class Fight {
  constructor(a, b, opt = {}) {
    this.a = a; this.b = b; this.on = opt.on || (() => {});
    this.round = 1; this.rounds = 3; this.time = 60; this.phase = 'ready'; this.pt = 0; this.over = null;
    this.count = 0; this.mash = 0; this.down = null; this.riseAt = 0; this.rng = opt.rng || Math.random; this.autoRise = opt.autoRise;
  }
  other(f) { return f === this.a ? this.b : this.a; }
  get dist() { return Math.abs(this.a.x - this.b.x); }

  act(f, id) {
    if (this.phase !== 'fight' || !MOVES[id]) return false;
    f.buf = id; f.bufT = .2; return true;
  }
  canMorph(f) { return this.phase === 'fight' && f.toxic && !(f.venom > 0) && f.spirit >= 100 && ['idle', 'block', 'lean', 'duck', 'waist', 'punch'].includes(f.state); }
  morph(f) {
    if (!this.canMorph(f)) { if (f.toxic) this.on('refuse', { f, id: 'venom' }); return false; }
    f.spirit = 0; f.venom = VENOM.time; f.poison = 0; f.st = f.maxSt; this.on('morph', { f }); return true;
  }
  can(f, id) {
    const m = MOVES[id];
    return !(f.cd[id] > 0) && f.st >= Math.min(m.cost, 8) && (!m.spirit || f.spirit >= m.spirit);
  }
  /* 무빙: lean 머리 빼기, duck 숙이기, waistF·waistB 허리 막기.
     아직 움직일 수 없으면 잠깐 기억했다가 풀리는 대로 나간다 */
  evade(f, id) {
    if (this.phase !== 'fight' || !EVADES.includes(id)) return false;
    const s = f.state, to = id === 'lean' ? 'lean' : id === 'duck' ? 'duck' : 'waist', turn = to !== 'lean' && (s === 'duck' || s === 'waist' || s === 'lean' && f.t < .16);
    if (to === 'waist' && s === 'waist' && !/^waistH/.test(f.anim)) { if (f.anim !== id) f.play(id); return true; }
    if (to === s) return true;
    if (!(f.free || turn) || to === 'lean' && f.leanCd > 0) { f.want = id; f.wantT = .16; return false; }
    const cost = to === 'waist' ? 4 : 8; if (f.st < cost && s !== 'lean') return false;
    f.st = Math.max(0, f.st - (s === 'lean' ? 0 : cost)); f.want = ''; f.spent = false; f.guard = false; f.buf = null; f.set(to, id, to === 'lean' ? MOTIONS.lean.dur : 0);
    if (to === 'lean') { f.leanCd = .58; f.vx -= f.dir * 130; }
    this.on('evade', { f, id }); return true;
  }
  start(f, id) {
    const m = MOVES[id];
    f.buf = null;
    if (!this.can(f, id)) { this.on('refuse', { f, id }); return; }
    f.speed = f.spd * (f.tired ? .72 : 1) * (f.venom > 0 ? VENOM.spd : 1);
    f.st = Math.max(0, f.st - m.cost); if (m.cd) f.cd[id] = m.cd; if (m.spirit) f.spirit = 0;
    f.move = id; f.hitI = 0; f.whiff = false; f.hitAny = false;
    f.wasSlip = f.slipT > 0; f.thrown[id] = (f.thrown[id] || 0) + 1;
    f.set('punch', id, MOTIONS[id].dur); f.state = 'punch';
    const o = this.other(f);
    // 파고들기: 필요한 만큼만 다가간다
    const gap = this.dist - m.range * .84;
    f.lunge = m.back ? -m.back : Math.sign(m.lunge) * clamp(gap, 0, m.lunge);
    f.lungeT = MOTIONS[id].hit[MOTIONS[id].hit.length - 1];
    f.lungeV = f.lunge / f.lungeT;
    this.on('swing', { f, id, o });
  }

  step(dt) {
    this.pt += dt;
    const { a, b } = this;
    if (this.phase === 'ready') { if (this.pt > 1.6) { this.phase = 'fight'; this.pt = 0; this.on('bell', { start: true }); } }
    else if (this.phase === 'fight') {
      this.time -= dt;
      if (this.time <= 0) { this.time = 0; this.endRound(); }
    } else if (this.phase === 'count') this.stepCount(dt);
    else if (this.phase === 'break') { if (this.pt > 3.4) this.nextRound(); }

    for (const f of [a, b]) this.stepBoxer(f, dt);
    // 겹침 방지
    const min = 158, d = b.x - a.x, s = d >= 0 ? 1 : -1;
    if (Math.abs(d) < min && a.state !== 'down' && b.state !== 'down') {
      const push = (min - Math.abs(d)) / 2; a.x -= s * push; b.x += s * push;
    }
    for (const f of [a, b]) {
      const o = this.other(f), lim = clamp(f.x, RING.l + 60, RING.r - 60);
      if (lim !== f.x && Math.abs(o.x - lim) < min && o.state !== 'down') o.x = lim + Math.sign(o.x - lim || -f.dir) * min;
      f.x = lim;
      if (f.free) f.dir = o.x >= f.x ? 1 : -1;
    }
  }

  stepBoxer(f, dt) {
    const o = this.other(f), fight = this.phase === 'fight';
    f.t += dt; f.flash = Math.max(0, f.flash - dt * 6); f.slipT = Math.max(0, f.slipT - dt); f.limp = Math.max(0, (f.limp || 0) - dt); f.leanCd = Math.max(0, f.leanCd - dt); if (f.wantT > 0) f.wantT -= dt; else f.want = ''; if (!f.hold) f.spent = false;
    if (fight) { f.venom = Math.max(0, f.venom - dt); if (f.poison > 0) { f.poison -= dt; if (f.hp > 1) f.hp = Math.max(1, f.hp - VENOM.bite * dt); } }
    f.comboT -= dt; if (f.comboT <= 0) f.combo = 0;
    for (const k in f.cd) f.cd[k] = Math.max(0, f.cd[k] - dt);
    if (f.bufT > 0) { f.bufT -= dt; if (f.bufT <= 0) f.buf = null; }
    f.vx *= Math.pow(.0009, dt); f.x += f.vx * dt;
    let vel = 0;

    if (f.state === 'punch') {
      const M = MOTIONS[f.move], m = MOVES[f.move], v = f.speed; f.t += dt * (v - 1);
      if (f.t < f.lungeT) f.x += f.dir * f.lungeV * v * dt;
      while (f.hitI < M.hit.length && f.t >= M.hit[f.hitI]) { const i = f.hitI++; if (fight) this.resolve(f, o, m, i); if (f.state !== 'punch') return; }
      const last = M.hit[M.hit.length - 1], cancel = last + (M.dur - last) * (f.hitAny ? .34 : .72);
      if (f.t >= M.dur) f.set('idle');
      else if (f.hitI >= M.hit.length && f.buf && f.t >= cancel && fight) this.start(f, f.buf);
    } else if (f.state === 'lean') {
      if (f.t >= f.lock || (f.t > .2 && f.buf)) { if (f.buf && fight) this.start(f, f.buf); else f.set('idle'); }
    } else if (f.state === 'duck' || f.state === 'waist') {
      const duck = f.state === 'duck'; if (duck) f.st = Math.max(0, f.st - 14 * dt); else { vel = f.mv * 70; f.x += vel * dt; }
      if (!fight) f.set('idle');
      else if (f.buf && f.t > (duck ? .16 : .12)) this.start(f, f.buf);
      else if (!f.hold && f.t > (duck ? .3 : .24) || duck && (f.t > DUCK_MAX || f.st <= 0)) { if (f.hold) f.spent = true; f.set('idle'); }
    } else if (f.state === 'hit' || f.state === 'stun') {
      if (f.t >= f.lock) f.set('idle');
    } else if (f.state === 'getup') { if (f.t >= f.lock) f.set('idle'); }
    else if (f.free) {
      if (fight) {
        if (f.buf) { this.start(f, f.buf); f.st = Math.min(f.maxSt, f.st); }
        else if (f.want && this.evade(f, f.want)) { }
        else if (f.hold && !f.spent && !f.guard && this.evade(f, f.hold)) { }
        else {
          if (f.guard && f.state !== 'block') f.set('block');
          if (!f.guard && f.state === 'block') f.set('idle');
          vel = f.mv * (f.mv * f.dir > 0 ? 235 : 205) * (f.state === 'block' ? .45 : 1) * (.8 + .2 * f.spd) * (f.tired ? .75 : 1) * (f.limp > 0 ? .55 : 1);
          f.x += vel * dt;
        }
      } else if (f.state === 'block') f.set('idle');
    }
    if (this.phase === 'count' && f !== this.down && f.free) {   // 중립 코너로 물러난다
      const goal = this.down.x < 640 ? this.down.x + 420 : this.down.x - 420, d = goal - f.x;
      if (Math.abs(d) > 6) f.x += Math.sign(d) * 150 * dt;
    }
    const rate = f.state === 'punch' || f.state === 'hit' ? .15 : f.state === 'block' ? .5 : f.state === 'waist' ? .4 : f.state === 'duck' || f.state === 'lean' ? .3 : 1;
    if (this.phase !== 'break') f.st = Math.min(f.maxSt, f.st + f.regen * rate * dt);
  }

  resolve(f, o, m, i) {
    const reachable = this.dist <= m.range + 14 && (o.x - f.x) * f.dir > 0;
    if (!reachable || !['idle', 'block', 'lean', 'duck', 'waist', 'punch', 'hit', 'stun'].includes(o.state)) { f.whiff = true; this.on('whiff', { f, m }); return; }
    const om = o.state === 'punch' ? MOVES[o.move] : null;
    const evading = (o.state === 'lean' && o.t > .03 && o.t < .31) || (o.state === 'duck' && o.t > .05) || (om && om.evade && o.t > om.evade[0] && o.t < om.evade[1]);
    if (evading && (m.lv === 'high' || m.lv === 'upper' && o.state === 'lean')) {
      f.whiff = true; o.slipT = .75; o.spirit = Math.min(100, o.spirit + 6); this.on('slip', { f, o, m }); return;
    }
    const waist = o.state === 'waist' && o.t > .03 && (m.kick || m.lv === 'body');
    if (m.limp && !waist) o.limp = m.limp;                 // 다리를 맞으면 한동안 발이 무겁다
    let dmg = m.dmg[i] * DMG * f.pow * (f.tired ? .7 : 1) * (.94 + this.rng() * .12) * (f.venom > 0 ? VENOM.dmg : 1) * f.boost * (o.venom > 0 ? VENOM.take : 1);
    const heavy = m.weight;
    if (waist) {                                 // 허리로 받는다. 닿기 직전에 받아내면 되받아칠 틈이 생긴다
      const sharp = o.t < .2; o.st -= dmg * .8; dmg *= m.kick ? .15 : .3; o.hp -= dmg; f.dealt += dmg; f.roundDealt += dmg; f.hitAny = true; o.vx = f.dir * 90 * heavy;
      f.spirit = Math.min(100, f.spirit + dmg); o.spirit = Math.min(100, o.spirit + (sharp ? 8 : 3)); if (sharp) { o.slipT = .75; f.hitAny = false; f.whiff = true; }
      if (o.st <= 0) { o.st = 0; o.spent = true; o.set('stun', 'stun', 1); this.on('broken', { f, o, m }); } else { o.play(m.lv === 'high' ? 'waistHigh' : 'waistHit'); this.on('blocked', { f, o, m, waist: true, sharp }); }
      if (o.hp <= 0) this.knock(f, o);
      return;
    }
    if (o.state === 'duck' && m.lv === 'upper') dmg *= 1.2;   // 숙인 얼굴로 올라오는 주먹은 더 아프다
    if (o.state === 'block' && !m.breaks) {
      const thru = m.lv === 'low' ? .7 : m.lv === 'body' ? .5 : m.lv === 'upper' ? .45 : .14;
      const cost = dmg * (m.lv === 'high' ? 1.5 : 1.1); dmg *= thru;
      o.st -= cost; o.hp -= dmg; f.dealt += dmg; f.roundDealt += dmg; f.hitAny = true;
      o.vx = f.dir * 120 * heavy; f.spirit = Math.min(100, f.spirit + dmg); o.spirit = Math.min(100, o.spirit + 2);
      if (o.st <= 0) { o.st = 0; o.guard = false; o.set('stun', 'stun', 1.1); this.on('broken', { f, o, m }); }
      else { o.play('blockHit'); this.on('blocked', { f, o, m }); }
      if (o.hp <= 0) {                            // 가드 위로 끝낸 어퍼컷도 컷신을 보여준다
        if (m.lv === 'upper') this.on('hit', { f, o, m, dmg, counter: false, broke: false, lethal: true, cine: true });
        this.knock(f, o);
      }
      return;
    }
    const broke = m.breaks && o.state === 'block';
    const counter = !broke && o.state !== 'stun' && ((om && (o.whiff || o.hitI < MOTIONS[o.move].hit.length)) || f.wasSlip || (m.forceCounter && om));
    const stunned = o.state === 'stun';
    dmg *= counter || m.forceCounter ? 1.55 : stunned ? 1.25 : 1;
    f.combo = f.comboT > 0 ? f.combo + 1 : 1; f.comboT = 1.1;
    if (f.combo > 4) dmg *= .8;
    f.wasSlip = false;
    o.hp -= dmg; f.dealt += dmg; f.roundDealt += dmg; f.landed++; f.hitAny = true; o.flash = .55; o.combo = 0;
    if (f.venom > 0 && !(o.venom > 0)) o.poison = VENOM.poison;
    if (m.drain) o.st = Math.max(0, o.st - m.drain);
    f.spirit = Math.min(100, f.spirit + dmg * 1.1 + (counter ? 8 : 0)); o.spirit = Math.min(100, o.spirit + dmg * .9);
    o.vx = f.dir * (m.push || 90 + 200 * heavy) * (counter ? 1.3 : 1);
    o.guard = false; o.buf = null;
    const lethal = o.hp <= 0;
    if (broke) o.set('stun', 'stun', 1.15);
    else {
      const lock = Math.max(.14, (.2 + heavy * .2 + (counter ? .14 : 0)) * Math.pow(.86, f.combo - 1));
      o.set('hit', m.react, lock);
    }
    const uppercut = m.lv === 'upper';
    this.on('hit', { f, o, m, dmg, counter: counter || !!m.forceCounter, broke, lethal, cine: uppercut && (counter || lethal || !!m.spirit) });
    if (lethal) this.knock(f, o, m, true);
  }

  knock(f, o) {
    o.hp = 0; o.downs++; o.set('down', 'fall'); o.vx = f.dir * 190; f.guard = false; o.guard = false; f.buf = null;
    this.down = o; this.phase = 'count'; this.pt = 0; this.count = 0; this.mash = 0;
    const chance = [1, .86, .5][o.downs] || 0;
    this.riseAt = this.rng() < chance ? 5 + Math.floor(this.rng() * 4) : 99;
    if (o.downs >= 3) { this.finish(f, 'KO'); this.on('down', { f, o, final: true }); return; }
    this.on('down', { f, o, final: false });
  }
  get mashNeed() { return this.down ? 9 + this.down.downs * 7 : 1; }
  tapRise(f = this.a) { if (this.phase === 'count' && this.down === f) this.mash += 1; }
  stepCount(dt) {
    if (this.pt < 1.3) return;
    const n = Math.min(10, Math.floor((this.pt - 1.3) / .92) + 1);
    if (n !== this.count) { this.count = n; this.on('count', { n }); }
    this.mash = Math.max(0, this.mash - dt * 1.6);
    const human = (this.down === this.a || this.versus) && !this.autoRise;   // 친구 대전은 양쪽 모두 사람
    const up = human ? this.mash >= this.mashNeed && n >= 2 : n >= this.riseAt;
    if (n >= 10) { this.finish(this.other(this.down), 'KO'); return; }
    if (up) {
      const d = this.down; d.hp = d.maxHp * (d.downs === 1 ? .46 : .32); d.st = d.maxSt * .7;
      d.set('getup', 'getup', 1.2); this.phase = 'fight'; this.pt = 0; this.down = null; this.on('rise', { f: d });
    }
  }
  score() {
    const { a, b } = this, t = a.roundDealt >= b.roundDealt;
    a.cards += t ? 10 : 9; b.cards += t ? 9 : 10;
    const da = a.downs - (a._d || 0), db = b.downs - (b._d || 0);
    a.cards -= da; b.cards -= db; a._d = a.downs; b._d = b.downs;
    a.roundDealt = b.roundDealt = 0;
  }
  endRound() {
    this.score(); this.on('bell', { end: true });
    const { a, b } = this;
    a.guard = b.guard = false; a.buf = b.buf = null; a.mv = b.mv = 0;
    if (this.round >= this.rounds) {
      const w = a.cards === b.cards ? (a.dealt >= b.dealt ? a : b) : a.cards > b.cards ? a : b;
      this.finish(w, '판정');
    } else { this.phase = 'break'; this.pt = 0; this.on('break', { next: this.round + 1 }); }
  }
  nextRound() {
    this.round++; this.time = 60; this.phase = 'ready'; this.pt = .5;
    for (const [f, x, d] of [[this.a, 490, 1], [this.b, 790, -1]]) {
      f.hp = Math.min(f.maxHp, f.hp + f.maxHp * .16); f.st = f.maxSt; f.x = x; f.dir = d; f.vx = 0; f.feet = null; f.set('idle');
    }
    this.on('round', { n: this.round });
  }
  finish(w, how) {
    if (this.over) return;
    this.over = { win: w === this.a, how, w, round: this.round }; this.phase = 'over'; this.pt = 0; this.on('over', this.over);
  }
}
