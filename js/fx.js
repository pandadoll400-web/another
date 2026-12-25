/* 타격 이펙트, 카메라, 시간 정지 */
const FX = {
  p: [], rings: [], cuts: [], words: [], trail: [], stop: 0, slow: 0, shake: 0, sx: 0, sy: 0, punch: 0, flash: 0, t: 0,
  cam: { x: 640, y: 360, z: 1 },
  reset() { this.p = []; this.rings = []; this.cuts = []; this.words = []; this.trail = []; this.stop = this.slow = this.shake = this.punch = this.flash = 0; },
  calm() { return Save.d.calm; },
  sweat(x, y, dir, up, n, sp) {
    for (let i = 0; i < n; i++) {
      const a = up ? -Math.PI / 2 + dir * (.1 + Math.random() * .8) + (Math.random() - .5) * .9 : (dir > 0 ? 0 : Math.PI) - dir * (Math.random() * 1.1 - .25);
      const v = sp * (.25 + Math.random());
      this.p.push({ x: x + (Math.random() - .5) * 20, y: y + (Math.random() - .5) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: .8 + Math.random() * 2.4, l: .35 + Math.random() * .7, m: 1, g: 1150 });
    }
  },
  impact(x, y, dir, w, up) {
    const base = up ? -Math.PI / 2 + dir * .25 : dir > 0 ? 0 : Math.PI;
    this.rings.push({ x, y, a: base, r: 12, v: 420 + w * 520, l: .24 + w * .1, m: .24 + w * .1, w });
    const n = 5 + Math.round(w * 9);
    for (let i = 0; i < n; i++) {
      const a = base + (Math.random() - .5) * (up ? 2.2 : 4.4), q = Math.random();
      this.cuts.push({ x, y, a, r0: 16 + q * 16, len: (40 + q * 110) * (.5 + w), w: 1.5 + Math.random() * 6 * w, l: .13 + q * .13, m: .26, red: Math.random() < .2 });
    }
  },
  dustUp(x, n) { for (let i = 0; i < n; i++) { const s = Math.random() < .5 ? -1 : 1; this.p.push({ x: x + s * Math.random() * 90, y: GROUND, vx: s * (40 + Math.random() * 230), vy: -Math.random() * 80, r: 8 + Math.random() * 20, l: .6 + Math.random() * .5, m: 1.1, g: -20, dust: 1 }); } },
  word(x, y, s) { this.words.push({ x, y, s, l: .85, m: .85 }); },
  hit(d) {
    const { f, o, m } = d, w = m.weight, up = m.lv === 'upper';
    const x = o.x - f.dir * (m.lv === 'low' ? 0 : m.lv === 'body' ? 30 : up ? 10 : 22), y = GROUND - SC * (m.lv === 'low' ? 84 : m.lv === 'body' ? 205 : up ? 262 : 285);
    this.impact(x, y, f.dir, w * (d.counter ? 1.25 : 1), up);
    this.sweat(x, y - 14, f.dir, up, Math.round(8 + w * 24), 260 + w * 520);
    this.stop = Math.max(this.stop, .035 + w * .075 + (d.counter ? .05 : 0));
    this.shake = Math.max(this.shake, 3 + w * 13 + (d.counter ? 5 : 0)); this.punch = Math.max(this.punch, w * .05 + (d.counter ? .03 : 0));
    if (up) {                                     // 어퍼컷: 솟구치는 빛줄기
      for (let i = 0; i < 9; i++) this.cuts.push({ x: x + (Math.random() - .5) * 90, y: y + 90 - Math.random() * 60, a: -Math.PI / 2 + f.dir * .12, r0: 0, len: 190 + Math.random() * 270, w: 1 + Math.random() * 5, l: .2 + Math.random() * .22, m: .42 });
      this.flash = Math.max(this.flash, .3); this.slow = Math.max(this.slow, .28);
      Scene.hype = 1; this.dustUp(f.x, 7);
    }
    Scene.hype = Math.min(1, Scene.hype + w * .35);
    if (d.counter) this.word(x, y - 92, '카운터'); else if (d.broke) this.word(x, y - 92, '가드 붕괴');
  },
  step(dt, real) {
    this.t += real;
    for (const q of this.p) { q.l -= dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.dust) { q.vx *= .95; q.r += 20 * dt; } else if (q.y > GROUND + 24) q.l = 0; }
    this.p = this.p.filter(q => q.l > 0);
    for (const q of this.rings) { q.l -= real; q.r += q.v * real; } this.rings = this.rings.filter(q => q.l > 0);
    for (const q of this.cuts) q.l -= real; this.cuts = this.cuts.filter(q => q.l > 0);
    for (const q of this.words) { q.l -= real; q.y -= 16 * real; } this.words = this.words.filter(q => q.l > 0);
    for (const q of this.trail) q.l -= dt; this.trail = this.trail.filter(q => q.l > 0);
    this.shake *= Math.pow(.0016, real); this.punch *= Math.pow(.004, real); this.flash = Math.max(0, this.flash - real * 3.4);
    const s = this.shake * (this.calm() ? .25 : 1); this.sx = Math.sin(this.t * 91) * s; this.sy = Math.cos(this.t * 77) * s * .7;
  },
  follow(a, b, dt, extra = 0) {
    const mid = (a.x + b.x) / 2, d = Math.abs(a.x - b.x), z = clamp(1.17 - (d - 220) * .00055, .98, 1.17) + extra;
    const k = 1 - Math.pow(.02, dt);
    this.cam.x += (clamp(mid, 480, 800) - this.cam.x) * k; this.cam.z += (z - this.cam.z) * k; this.cam.y += ((720 - 376 / this.cam.z) - 4 - this.cam.y) * k * 2;
  },
  apply(c, vw) {
    const z = this.cam.z + this.punch;
    c.translate(vw / 2 + this.sx, 360 + this.sy); c.scale(z, z); c.translate(-this.cam.x, -this.cam.y);
  },
  /* 주먹 궤적 */
  trace(f, x, y) { this.trail.push({ f, x, y, l: .13, id: f.move + f.hitI }); },
  drawTrail(c) {
    for (const f of new Set(this.trail.map(q => q.f))) {
      const q = this.trail.filter(z => z.f === f); if (q.length < 3) continue;
      const col = f.look.glove, L = q.length;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 1; i < L; i++) {
        if (q[i].id !== q[i - 1].id || Math.hypot(q[i].x - q[i - 1].x, q[i].y - q[i - 1].y) > 170) continue;
        const u = i / L; c.lineCap = 'round';
        c.strokeStyle = `rgba(${col[0] * .6 + 70 | 0},${col[1] * .6 + 50 | 0},${col[2] * .6 + 44 | 0},${u * .34})`; c.lineWidth = 34 * u; c.beginPath(); c.moveTo(q[i - 1].x, q[i - 1].y); c.lineTo(q[i].x, q[i].y); c.stroke();
        c.strokeStyle = `rgba(255,238,212,${u * .42})`; c.lineWidth = 5 * u; c.beginPath(); c.moveTo(q[i - 1].x, q[i - 1].y - 11 * u); c.lineTo(q[i].x, q[i].y - 11 * u); c.stroke();
      }
      c.restore();
    }
  },
  cut(c, x, y, a, r0, len, w, col) {              // 양 끝이 뾰족한 붓자국
    const ca = Math.cos(a), sa = Math.sin(a), p = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v];
    c.fillStyle = col; c.beginPath(); c.moveTo(...p(r0, 0)); c.quadraticCurveTo(...p(r0 + len * .3, w), ...p(r0 + len, 0)); c.quadraticCurveTo(...p(r0 + len * .3, -w), ...p(r0, 0)); c.fill();
  },
  draw(c) {
    for (const q of this.cuts) { const u = q.l / q.m; this.cut(c, q.x, q.y, q.a, q.r0 + (1 - u) * 60, q.len * (.4 + .6 * u), q.w * u * 1.6, q.red ? `rgba(176,26,36,${Math.min(1, u * 1.5)})` : `rgba(255,242,218,${Math.min(1, u * 1.4)})`); }
    for (const q of this.rings) {
      const u = q.l / q.m; c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.scale(.42, 1);
      c.strokeStyle = `rgba(255,238,210,${u * .8})`; c.lineWidth = 13 * u * (.5 + q.w); c.beginPath(); c.arc(0, 0, q.r, 0, TAU); c.stroke(); c.restore();
    }
    for (const q of this.p) {
      const u = Math.min(1, q.l / .4);
      if (q.dust) { const g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r); g.addColorStop(0, `rgba(214,196,168,${.13 * u})`); g.addColorStop(1, 'rgba(214,196,168,0)'); c.fillStyle = g; c.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); }
      else { c.strokeStyle = `rgba(255,244,226,${u * .85})`; c.lineWidth = q.r; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .018, q.y - q.vy * .018); c.stroke(); }
    }
    for (const q of this.words) {
      const u = q.l / q.m, a = Math.min(1, u * 3), e = 1 + Math.max(0, u - .85) * 3;
      c.save(); c.translate(q.x, q.y); c.scale(e, e); c.globalAlpha = a; c.font = `700 30px ${SERIF}`; c.textAlign = 'center';
      c.lineWidth = 6; c.strokeStyle = 'rgba(10,7,8,.8)'; c.lineJoin = 'round'; c.strokeText(q.s, 0, 0); c.fillStyle = '#f1e6cd'; c.fillText(q.s, 0, 0); c.restore();
    }
  }
};
