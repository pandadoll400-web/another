/* 상대 AI. 상대의 '조금 전 모습'만 보고 판단하므로 입력을 미리 읽지 못한다. */
class Brain {
  constructor(fight, me, cfg) {
    this.g = fight; this.me = me; this.op = fight.other(me); this.c = cfg;
    this.log = []; this.t = 0; this.next = .4; this.queue = []; this.plan = 'move'; this.planT = 0; this.seen = null; this.side = 0; this.holdT = 0; this.read = null; this.kicks = cfg.combos.some(q => q.includes('lowKick'));
  }
  r() { return this.g.rng(); }
  habit() {                                      // 상대가 자주 쓰는 공격의 비율
    const h = this.op.thrown; let sum = 0, low = 0;
    for (const k in h) { sum += h[k]; if (MOVES[k].lv !== 'high') low += h[k]; }
    return sum < 8 ? null : low / sum;
  }
  step(dt) {
    const { g, me, op, c } = this;
    this.t += dt;
    this.log.push({ t: this.t, s: op.state, m: op.move, st: op.t, w: op.whiff, x: op.x, id: op.state === 'punch' ? op.move + (this.t - op.t).toFixed(1) : null, ev: ['lean', 'duck', 'waist'].includes(op.state) ? op.state + (this.t - op.t).toFixed(1) : null });
    while (this.log.length > 1 && this.log[1].t <= this.t - c.react) this.log.shift();
    if (g.phase !== 'fight') { me.mv = 0; me.guard = false; me.hold = ''; this.holdT = 0; this.queue.length = 0; return; }
    if (this.holdT > 0) { this.holdT -= dt; if (this.holdT <= 0) me.hold = ''; }
    const v = this.log[0], d = g.dist;

    // 본 것에 대한 반응 (펀치 하나당 한 번만 판단)
    if (v.id && v.id !== this.seen && me.free) {
      this.seen = v.id;
      const m = MOVES[v.m], inRange = d < m.range + 60, r = this.r();
      if (inRange) {
        const face = m.lv === 'high', kick = m.kick && r < (c.weave + c.guard) * .55;
        if (kick && !(face && this.r() < .5) || m.lv === 'body' && r < c.guard * .3) { this.dodge(this.r() < .5 ? 'waistF' : 'waistB', .34); this.after = this.r() < c.counter; return; }
        if (face && r < c.weave || m.lv === 'upper' && r < c.weave * .5) { this.dodge(face && this.r() < .55 ? 'duck' : 'lean', .3); this.after = this.r() < c.counter + .25; return; }
        if (r < c.weave + c.guard + .2) { this.plan = 'guard'; this.planT = .3 + this.r() * .3; }
      }
    }
    if (v.w && v.s === 'punch' && me.free && this.punished !== v.id && d < 300) {
      this.punished = v.id;
      if (this.r() < c.counter) this.queue = [d < 235 ? (this.r() < .4 ? 'upper' : 'hook') : 'straight'];
    }
    // 피하는 버릇을 읽는다: 숙이면 아래에서, 허리를 막으면 얼굴로
    if (v.ev && v.ev !== this.read && me.free && d < 310) {
      this.read = v.ev; const r = this.r(), low = this.kicks && this.r() < .5 ? 'lowKick' : 'body';
      if (v.s === 'duck' && r < .22 + c.adapt * .6) this.queue = [d < 270 && this.r() < .6 ? 'upper' : low];
      else if (v.s === 'waist' && r < .25 + c.adapt * .6) this.queue = d < 250 ? ['hook', 'straight'] : ['jab', 'straight'];
      else if (v.s === 'lean' && r < .08 + c.adapt * .4) this.queue = [low];
    }
    if (this.after && !['idle', 'block', 'lean', 'duck', 'waist'].includes(me.state)) this.after = false;
    if (this.after && ['lean', 'duck', 'waist'].includes(me.state) && me.t > .2) { this.after = false; g.act(me, d < 235 ? (this.r() < .5 ? 'upper' : 'hook') : 'straight'); }
    if (v.s === 'stun' && !this.queue.length && this.r() < dt * 6) this.queue = d < 240 ? ['hook', 'upper'] : ['straight', 'hook'];

    // 연타 이어가기
    if (this.queue.length) {
      const id = this.queue[0], m = MOVES[id], reach = m.range * .84 + Math.max(0, m.lunge) + 10;
      me.guard = false;
      if (d > reach) { me.mv = me.dir; this.qT = (this.qT || 0) + dt; if (this.qT > 1) { this.queue.length = 0; this.qT = 0; } return; }
      if ((me.free || (me.state === 'punch' && me.hitI >= MOTIONS[me.move].hit.length)) && !me.buf) {
        if (me.state === 'punch' && !me.hitAny && this.r() < .55) { this.queue.length = 0; return; }
        g.act(me, id); this.queue.shift(); this.qT = 0; if (!this.queue.length && c.lull) this.next = Math.max(this.next, 0) + c.lull;   // 몰아친 뒤 숨을 고른다
      }
      return;
    }

    this.planT -= dt; this.next -= dt;
    if (this.next <= 0 && me.free) { this.next = c.react * (.7 + this.r() * .9); this.think(d); }

    me.guard = this.plan === 'guard' && this.planT > 0;
    const want = this.plan === 'rest' ? 400 : c.dist, off = d - want;
    me.mv = this.plan === 'guard' ? 0 : Math.abs(off) > 22 ? Math.sign(off) * me.dir : this.side * .5;
    if (me.mv * me.dir < 0 && (me.x < RING.l + 90 || me.x > RING.r - 90)) me.mv = 0;
  }
  dodge(id, t) { if (this.g.evade(this.me, id) && id !== 'lean') { this.me.hold = id; this.holdT = t; } }
  think(d) {
    const { g, me, op, c } = this, tired = me.st < me.maxSt * .26;
    this.side = this.r() < .4 ? (this.r() < .5 ? 1 : -1) : 0;
    if (tired && this.r() < .75) { this.plan = 'rest'; this.planT = .8; return; }
    let aggr = c.aggr; if (op.st < 20) aggr += .15; if (op.hp < op.maxHp * .25) aggr += .12;
    if (this.r() < aggr) {
      const list = c.combos.filter(q => q.every(id => g.can(me, id)) && (d < 330 || MOVES[q[0]].lunge > 60));
      if (list.length && d < MOVES.straight.range + 60) {
        let q = list[Math.floor(this.r() * list.length)];
        const fin = list.find(z => z[0] === 'finalUpper'); if (fin && this.r() < .5) q = fin;
        // 가드가 굳은 상대에게는 아래로
        if (this.log[0].s === 'block' && this.r() < .3 + c.adapt * .6) q = this.r() < .6 ? ['body', ...(this.r() < .5 ? ['upper'] : ['hook'])] : ['upper'];
        this.queue = q.slice(); return;
      }
    }
    if (d < 320 && this.r() < c.guard) {
      const low = this.habit();                  // 습관에 맞춰 막는 방법을 바꾼다
      if (low !== null && this.r() < c.adapt) {
        if (low > .5) { this.plan = 'rest'; this.planT = .35; return; }
        if (low < .25 && this.r() < .4) { this.dodge(this.r() < .6 ? 'duck' : 'lean', .3); return; }
      }
      this.plan = 'guard'; this.planT = .35 + this.r() * .5; return;
    }
    this.plan = 'move';
  }
}
