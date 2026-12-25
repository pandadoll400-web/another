/* 관절 계산과 선수 그리기. 그림 파일 없이 근육 윤곽을 직접 그린다. */
const BODY = { thigh: 80, shin: 80, spine: 104, upper: 57, fore: 56, ankle: 13 };
const LIGHT = { x: .34, y: -.94 };

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const rgb = (c, a) => a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* 밝기 0..1 을 색으로. 세 단계로 살짝 끊어 붓칠한 느낌을 낸다 */
const _luts = new Map();
function toneLUT(base) {
  const key = base.join();
  if (_luts.has(key)) return _luts.get(key);
  const dark = [base[0] * .13 + 5, base[1] * .11 + 4, base[2] * .13 + 7];
  const mid = [base[0] * .52, base[1] * .47, base[2] * .46];
  const hi = mixc(base, [255, 236, 208], .34);
  const st = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const out = [];
  for (let i = 0; i <= 40; i++) {
    const b = i / 40;
    let c = mixc(dark, mid, st(b, .1, .38));
    c = mixc(c, base, st(b, .42, .62));
    c = mixc(c, hi, st(b, .8, .97));
    out.push(rgb(c));
  }
  _luts.set(key, out);
  return out;
}
const tone = (lut, b) => lut[clamp(Math.round(b * 40), 0, 40)];

/* 원통 조명: n 방향으로 폭 w 인 덩어리의 그라데이션 */
function cyl(c, lut, x, y, nx, ny, w, gain = 1) {
  const g = c.createLinearGradient(x - nx * w, y - ny * w, x + nx * w, y + ny * w);
  const k = nx * LIGHT.x + ny * LIGHT.y;
  for (let i = 0; i <= 6; i++) {
    const p = i / 3 - 1;
    const b = (p * k * .72 + Math.sqrt(Math.max(0, 1 - p * p)) * .5 + .14) * gain;
    g.addColorStop(i / 6, tone(lut, b));
  }
  return g;
}

function smooth(c, pts) {
  const n = pts.length;
  c.beginPath();
  c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  }
  c.closePath();
}

const EDGE = 'rgba(8,5,6,.62)';
/* prof: [위치 0..1, 한쪽 폭, 반대쪽 폭] */
function limb(c, a, b, prof, lut, gain, bulk = 1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L, nx = uy, ny = -ux;
  const A = [], B = [];
  let mw = 0;
  for (const [t, w1, w2] of prof) {
    const x = a[0] + dx * t, y = a[1] + dy * t;
    A.push([x + nx * w1 * bulk, y + ny * w1 * bulk]);
    B.unshift([x - nx * w2 * bulk, y - ny * w2 * bulk]);
    mw = Math.max(mw, w1, w2);
  }
  smooth(c, A.concat(B));
  c.fillStyle = cyl(c, lut, a[0] + dx / 2, a[1] + dy / 2, nx, ny, mw * bulk, gain);
  c.fill();
  c.strokeStyle = EDGE; c.lineWidth = 1.5; c.stroke();
}

function ik(a, h, l1, l2, bend, kneeSide) {
  let dx = h[0] - a[0], dy = h[1] - a[1], d = Math.hypot(dx, dy) || .01;
  const max = l1 + l2 - .5;
  let e = h;
  if (d > max) { e = [a[0] + dx / d * max, a[1] + dy / d * max]; dx = e[0] - a[0]; dy = e[1] - a[1]; d = max; }
  const m = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const q = Math.sqrt(Math.max(0, l1 * l1 - m * m)) * bend;
  const ux = dx / d, uy = dy / d;
  const px = kneeSide ? uy : -uy, py = kneeSide ? -ux : ux;
  return { mid: [a[0] + ux * m + px * q, a[1] + uy * m + py * q], end: e };
}

/* 자세 값 → 관절 위치. 원점은 두 발 사이 바닥, 위가 -y */
function solve(p, feet) {
  const hip = [p.hx, -p.hy];
  const r = p.ln * Math.PI / 180, ux = Math.sin(r), uy = -Math.cos(r);
  const fx = -uy, fy = ux;               // 상체 기준 앞쪽
  const at = (u, v) => [hip[0] + ux * u + fx * v, hip[1] + uy * u + fy * v];
  const neck = at(BODY.spine, 0);
  const shR = at(BODY.spine - 13, -19 + 35 * Math.max(0, p.tw) + 14 * Math.min(0, p.tw));
  const shL = at(BODY.spine - 13, 18 - 31 * Math.max(0, p.tw) - 15 * Math.min(0, p.tw));
  const aL = ik(shL, [neck[0] + p.lx, neck[1] + p.ly], BODY.upper, BODY.fore, p.lb);
  const aR = ik(shR, [neck[0] + p.rx, neck[1] + p.ry], BODY.upper, BODY.fore, p.rb);
  const fL = feet ? feet.l : [p.fx, p.fy], fR = feet ? feet.r : [p.bx, p.by];
  const hL = at(-2, 5), hR = at(-2, -6);
  const lL = ik(hL, [fL[0], -BODY.ankle - fL[1]], BODY.thigh, BODY.shin, 1, true);
  const lR = ik(hR, [fR[0], -BODY.ankle - fR[1]], BODY.thigh, BODY.shin, 1, true);
  const head = at(BODY.spine + 30, 7 + p.hdx); head[1] += p.hdy;
  return { hip, neck, at, shL, shR, aL, aR, hL, hR, lL, lR, head, headA: (p.ln * .55 + p.ha) * Math.PI / 180,
    ux, uy, fx, fy, tw: p.tw, lean: p.ln, kk: p.kk || 0 };
}

const P = {
  upper: [[-.1, 7, 7], [.02, 15, 14], [.22, 17, 15], [.5, 14, 13], [.78, 11.5, 11], [1.02, 9, 9]],
  fore: [[-.06, 9, 9], [.16, 13, 12], [.4, 12.5, 11], [.75, 8.5, 8], [1.02, 7.5, 7.5]],
  thigh: [[-.06, 16, 18], [.2, 22, 21], [.5, 20, 18], [.82, 13.5, 13], [1.03, 11, 11]],
  shin: [[-.05, 10.5, 10], [.12, 11.5, 13], [.34, 10.5, 16], [.62, 8.5, 11], [1, 7.5, 8]],
  boot: [[-.02, 11, 13], [.35, 10.5, 12], [.7, 10, 11], [1.08, 10, 11]],
  short: [[-.12, 21, 23], [.2, 27, 27], [.6, 30, 29], [.92, 31, 30]],
  pants: [[-.1, 21, 22], [.4, 22, 21], [1.02, 15, 15]],
  pantsLow: [[-.05, 15, 15], [.4, 15, 16], [1.05, 13, 14]],
  sleeve: [[-.12, 10, 10], [.05, 20, 19], [.5, 18, 18], [1.04, 14, 14]],
  sleeveLow: [[-.06, 14, 14], [.5, 15, 14], [.95, 10, 10]]
};

/* 문양과 박음질. 몸통 윤곽 안에만 그린다 */
function gloveSkin(c, look, near) {
  const p = look.gpat, a = look.gcol || [255, 255, 255], ink = (k = .9) => rgb([a[0] * (.35 + .65 * near), a[1] * (.35 + .65 * near), a[2] * (.35 + .65 * near)], k);
  c.save();
  smooth(c, [[-7, -13], [4, -18.5], [18, -19], [29, -13], [32.5, -1], [29, 11], [17, 16.5], [3, 16], [-7, 12]]); c.clip();
  c.strokeStyle = ink(); c.fillStyle = ink(); c.lineCap = 'round'; c.lineWidth = 1.5;
  const poly = (...q) => { c.beginPath(); q.forEach((v, i) => i ? c.lineTo(...v) : c.moveTo(...v)); };
  if (p === 'band') { c.fillStyle = ink(.8); c.beginPath(); c.moveTo(3, -22); c.quadraticCurveTo(8, 0, 3, 20); c.lineTo(7.5, 20); c.quadraticCurveTo(12.5, 0, 7.5, -22); c.fill(); }
  else if (p === 'cross') { c.lineWidth = 3.4; c.strokeStyle = ink(.7); poly([4, -6], [18, 10]); c.stroke(); poly([18, -6], [4, 10]); c.stroke(); }
  else if (p === 'panel') { c.fillStyle = ink(.85); c.beginPath(); c.moveTo(-10, 4); c.quadraticCurveTo(12, -3, 36, 6); c.lineTo(36, 24); c.lineTo(-10, 24); c.fill(); }
  else if (p === 'marble') { for (const [y, w] of [[-10, 1.6], [-1, .8], [5, 2], [12, .9]]) { c.lineWidth = w; c.strokeStyle = ink(.5); c.beginPath(); c.moveTo(-10, y); c.bezierCurveTo(4, y - 9, 12, y + 10, 36, y - 4); c.stroke(); } }
  else if (p === 'claw') for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(2 + i * 7, -13 + i); c.quadraticCurveTo(12 + i * 6, -2, 8 + i * 7, 14); c.quadraticCurveTo(8 + i * 6, -1, 2 + i * 7, -13 + i); c.fill(); }
  else if (p === 'crack' || p === 'kintsugi') { const q = p === 'crack' ? [[-8, 3], [1, -1], [6, 5], [13, -2], [19, 3], [25, -5], [34, -3]] : [[-8, -4], [2, 1], [8, -6], [15, 1], [22, -3], [34, 5]];
    c.lineWidth = 1.8; poly(...q); c.stroke(); c.lineWidth = 1.1; poly(q[2], [q[2][0] + 1, 12], [q[2][0] - 4, 20]); c.stroke(); poly(q[3], [q[3][0] + 2, -10], [q[3][0] - 2, -20]); c.stroke(); poly(q[4], [q[4][0] + 2, 10], [q[4][0] - 2, 19]); c.stroke();
    c.strokeStyle = ink(.18); c.lineWidth = 5; poly(...q); c.stroke(); }
  else if (p === 'crest') { c.lineWidth = 1.3; c.beginPath(); c.arc(12, 1, 8.4, 0, TAU); c.stroke(); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; FX_petal(c, 12 + Math.cos(t) * 3.4, 1 + Math.sin(t) * 3.4, t, 4.2, 1.1); } c.beginPath(); c.arc(12, 1, 2.6, 0, TAU); c.fill(); }
  else if (p === 'bolt') { poly([15, -14], [5, 2], [12, 2], [7, 15], [20, -2], [13, -2], [19, -14]); c.closePath(); c.fill(); }
  else if (p === 'scale') { c.lineWidth = .9; c.strokeStyle = ink(.75); for (let r = 0; r < 7; r++) for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(-6 + r * 6, -17 + q * 7 + (r % 2) * 3.5, 4, -1.5, 1.5); c.stroke(); } }
  else if (p === 'feather') for (let i = 0; i < 6; i++) { const t = -1.05 + i * .42; FX_petal(c, -5, 1, t, 34 - Math.abs(i - 2.5) * 3, 2.5); }
  else if (p === 'eclipse') { c.beginPath(); c.arc(13, 1, 8.6, 0, TAU); c.fill(); c.fillStyle = rgb(look.glove); c.beginPath(); c.arc(15.6, -.8, 7.2, 0, TAU); c.fill(); c.strokeStyle = ink(.5); c.lineWidth = .8; c.beginPath(); c.arc(13, 1, 11, 0, TAU); c.stroke(); }
  else if (p === 'snow') { c.lineWidth = 1.3; for (let i = 0; i < 6; i++) { const t = i / 6 * TAU, u = Math.cos(t), v = Math.sin(t), P = (r, w) => [13 + u * r - v * w, 1 + v * r + u * w]; poly([13, 1], P(11.5, 0)); c.stroke(); poly(P(9.8, 2.7), P(6.6, 0), P(9.8, -2.7)); c.stroke(); poly(P(5.6, 1.7), P(3.6, 0), P(5.6, -1.7)); c.stroke(); } for (const [x, y, r] of [[-3, -8, 1], [-1, 9, .8], [27, -9, .9], [27, 9, 1], [1, 0, .7]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } }
  else if (p === 'comet') { const g = c.createLinearGradient(-8, 11, 20, -5); g.addColorStop(0, ink(0)); g.addColorStop(1, ink(.95)); c.fillStyle = g; c.beginPath(); c.moveTo(-10, 14); c.quadraticCurveTo(6, 0, 18.5, -9.5); c.lineTo(23, -2.5); c.quadraticCurveTo(8, 5, -10, 14); c.fill(); c.fillStyle = ink(1); c.beginPath(); c.arc(20.6, -5.6, 4.3, 0, TAU); c.fill(); for (const [x, y, r] of [[2, -11, .9], [9, -14, .6], [15, 9, .9], [26, 7, .7], [6, 11, .6], [-4, -3, .7]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } }
  else if (p === 'crown') { poly([2, 8], [.5, -6], [7, .5], [13, -10.5], [19, .5], [25.5, -6], [24, 8]); c.closePath(); c.fill(); for (const [x, y] of [[.5, -7.4], [13, -12], [25.5, -7.4]]) { c.beginPath(); c.arc(x, y, 1.7, 0, TAU); c.fill(); } c.fillStyle = rgb(look.glove); c.fillRect(2, 4.2, 22.4, 1.1); for (const x of [7.5, 13, 18.5]) { c.beginPath(); c.arc(x, 1.7, 1, 0, TAU); c.fill(); } }
  else if (GPAT[p]) { c.save(); GPAT[p](c, ink, poly, rgb([look.glove[0] * (.35 + .65 * near), look.glove[1] * (.35 + .65 * near), look.glove[2] * (.35 + .65 * near)])); c.restore(); }
  // 문양 위에도 같은 빛과 그늘이 지나가게
  if (p) { const g = c.createLinearGradient(0, -19, 0, 17); g.addColorStop(0, 'rgba(255,244,220,.12)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(6,3,5,.55)'); c.fillStyle = g; c.fillRect(-10, -22, 46, 42); }
  c.restore();
  // 박음질과 손목 끈
  c.strokeStyle = 'rgba(255,238,210,.26)'; c.lineWidth = .7; c.setLineDash([1.7, 1.5]);
  c.beginPath(); c.moveTo(-4, 9.5); c.quadraticCurveTo(12, 15, 27, 8.5); c.stroke(); c.setLineDash([]);
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .9; for (const x of [-15.5, -12, -8.5]) { c.beginPath(); c.moveTo(x, -5); c.lineTo(x + 2.4, 5); c.stroke(); }
  // 가죽 광
  c.strokeStyle = `rgba(255,248,232,${.34 * near})`; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(24.5, -13); c.quadraticCurveTo(29.5, -8, 30, -2); c.stroke();
}
function FX_petal(c, x, y, a, L, w) { const ca = Math.cos(a), sa = Math.sin(a), p = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v]; c.beginPath(); c.moveTo(...p(0, 0)); c.quadraticCurveTo(...p(L * .5, w), ...p(L, 0)); c.quadraticCurveTo(...p(L * .5, -w), ...p(0, 0)); c.fill(); }

function drawGlove(c, x, y, ang, look, near, bare) {
  c.save(); c.translate(x, y); c.rotate(ang);
  if (Math.cos(ang) < -.2) c.scale(1, -1);
  if (bare) {
    smooth(c, [[-8, -8], [6, -10], [16, -7], [18, 2], [12, 9], [-6, 8]]);
    c.fillStyle = cyl(c, toneLUT(look.skin), 4, 0, 0, -1, 11, near); c.fill();
    c.strokeStyle = EDGE; c.lineWidth = 1.2; c.stroke();
    c.restore(); return;
  }
  const lut = toneLUT(look.glove);
  const a = -ang, sy = Math.cos(ang) < -.2 ? -1 : 1;
  const Lx = LIGHT.x * Math.cos(a) - LIGHT.y * Math.sin(a), Ly = (LIGHT.x * Math.sin(a) + LIGHT.y * Math.cos(a)) * sy;
  // 손목 밴드
  smooth(c, [[-19, -10], [-6, -12.5], [-2, -12], [-2, 12], [-6, 12.5], [-19, 10]]);
  c.fillStyle = cyl(c, toneLUT(look.cuff), -10, 0, 0, -1, 13, near); c.fill();
  c.strokeStyle = EDGE; c.lineWidth = 1.4; c.stroke();
  // 몸통
  smooth(c, [[-7, -13], [4, -18.5], [18, -19], [29, -13], [32.5, -1], [29, 11], [17, 16.5], [3, 16], [-7, 12]]);
  const g = c.createRadialGradient(12 + Lx * 11, Ly * 11, 1, 12 - Lx * 3, -Ly * 3, 29);
  [[0, .98], [.16, .84], [.42, .62], [.68, .34], [1, .06]].forEach(s => g.addColorStop(s[0], tone(lut, s[1] * near)));
  c.fillStyle = g; c.fill(); c.stroke();
  // 엄지
  smooth(c, [[-1, -14], [7, -21], [18, -20.5], [22, -14], [16, -9], [5, -8]]);
  c.fillStyle = cyl(c, lut, 10, -14, 0, -1, 9, near); c.fill(); c.stroke();
  gloveSkin(c, look, near);
  // 접힌 선
  c.strokeStyle = 'rgba(0,0,0,.32)'; c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(24, -10); c.quadraticCurveTo(19, 1, 23, 11); c.stroke();
  c.restore();
}

function drawBoot(c, knee, ank, look, near, kk = 0) {
  const lut = toneLUT(look.boot);
  const kx = lerp(ank[0], knee[0], .5), ky = lerp(ank[1], knee[1], .5);
  limb(c, [kx, ky], ank, P.boot, lut, near);
  // 종아리가 누우면 발끝이 선다
  const d = Math.atan2(ank[1] - knee[1], ank[0] - knee[0]);
  const lift = clamp((-ank[1] - BODY.ankle) / 40, 0, 1);
  const a = lerp(Math.abs(d) < .7 ? -1.15 * (1 - kk) : lift * .6, d + .12, kk);
  c.save(); c.translate(ank[0], ank[1]); c.rotate(a);
  smooth(c, [[-12, -8], [4, -10], [13, -3], [27, 2], [33, 8], [31, 13], [-11, 13], [-14, 5]]);
  c.fillStyle = cyl(c, lut, 6, 2, 0, -1, 13, near); c.fill();
  c.strokeStyle = EDGE; c.lineWidth = 1.4; c.stroke();
  c.fillStyle = rgb(look.sole || [196, 184, 162], .55 * near); c.fillRect(-11, 10, 42, 2.6);
  c.strokeStyle = rgb(look.sole || [196, 184, 162], .5 * near); c.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(5 - i * 1.6, -5 - i * 6); c.lineTo(12 - i * 2.6, -3 - i * 6); c.stroke(); }
  c.restore();
}

/* 머리. 오른쪽을 보는 옆얼굴, 중심 (0,0), 높이 약 58 */
function drawHead(c, look, st = {}) {
  const lut = toneLUT(look.skin), hair = toneLUT(look.hair || [34, 28, 27]);
  const open = st.open || 0;
  const face = () => {
    c.beginPath();
    c.moveTo(-17, 24);
    c.bezierCurveTo(-20, 16, -27, 9, -27, -5);
    c.bezierCurveTo(-27, -23, -13, -32, 2, -31);
    c.bezierCurveTo(14, -30.5, 21, -23, 21.5, -13);
    c.lineTo(24, -8.5);                           // 눈썹뼈
    c.quadraticCurveTo(20.5, -6, 21.5, -3.5);     // 콧등 시작
    c.lineTo(28.5, 4.5);
    c.quadraticCurveTo(30, 7.5, 24, 8.5);
    c.lineTo(23.5, 11);
    c.quadraticCurveTo(27.5, 12.5, 25.5, 14.8);   // 윗입술
    c.lineTo(21 - open, 15.8 + open * .4);
    c.lineTo(25 - open, 17.4 + open * 2);
    c.quadraticCurveTo(26 - open, 20 + open * 2, 22.5 - open, 21 + open * 2);
    c.quadraticCurveTo(25.5 - open, 27 + open * 2, 18 - open, 30 + open * 2);
    c.quadraticCurveTo(10, 32 + open * 2, 2, 25);
    c.quadraticCurveTo(-5, 21, -7, 26);
    c.closePath();
  };
  face();
  const g = c.createLinearGradient(12, -30, -8, 30);
  [[0, .86], [.24, .7], [.48, .56], [.72, .36], [1, .14]].forEach(s => g.addColorStop(s[0], tone(lut, s[1])));
  c.fillStyle = g; c.fill();
  c.strokeStyle = EDGE; c.lineWidth = 1.5; c.stroke();
  c.save(); face(); c.clip();
  // 광대 아래, 턱 아래 그늘
  c.fillStyle = 'rgba(16,7,9,.4)';
  c.beginPath(); c.moveTo(-6, 7); c.quadraticCurveTo(8, 9, 15, 5); c.quadraticCurveTo(12, 16, 15, 22); c.quadraticCurveTo(4, 24, -8, 16); c.fill();
  c.fillStyle = 'rgba(16,7,9,.34)';
  c.beginPath(); c.moveTo(-10, 19); c.quadraticCurveTo(8, 30, 26, 27); c.lineTo(20, 38); c.lineTo(-20, 36); c.fill();
  // 눈두덩
  c.fillStyle = 'rgba(14,6,9,.72)';
  c.beginPath(); c.moveTo(24, -9); c.quadraticCurveTo(14, -11, 7, -6); c.quadraticCurveTo(12, 1, 20, -.5); c.closePath(); c.fill();
  if (!st.closed) {
    c.fillStyle = 'rgba(232,222,204,.92)';
    c.beginPath(); c.moveTo(12, -4); c.quadraticCurveTo(16, -6.8, 19.5, -4.2); c.quadraticCurveTo(16, -2.2, 12, -4); c.fill();
    c.fillStyle = '#0b0808'; c.beginPath(); c.arc(17, -4.4, 1.75, 0, TAU); c.fill();
  } else {
    c.strokeStyle = 'rgba(8,4,5,.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(11, -3.5); c.quadraticCurveTo(16, -1.5, 20, -4); c.stroke();
  }
  // 콧방울, 입
  c.strokeStyle = 'rgba(16,6,8,.55)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(22, 3.5); c.quadraticCurveTo(19.5, 6, 22, 8.5); c.stroke();
  c.beginPath(); c.moveTo(25, 15.6); c.lineTo(17, 16.4 + open); c.stroke();
  if (open) { c.fillStyle = 'rgba(22,6,8,.9)'; c.beginPath(); c.moveTo(26, 14.8); c.lineTo(15, 16.5); c.lineTo(23 - open, 17.4 + open * 2); c.fill();
    c.fillStyle = 'rgba(235,228,214,.85)'; c.fillRect(19, 15.2, 5, 1.8); }
  if (look.beard) {
    c.fillStyle = rgb(look.hair || [34, 28, 27], look.beard);
    c.beginPath(); c.moveTo(-9, 4); c.quadraticCurveTo(-1, 15, 13, 14); c.lineTo(23, 9.5); c.lineTo(26, 13); c.lineTo(18, 15.5); c.lineTo(18, 19); c.lineTo(28, 20);
    c.lineTo(26, 34); c.lineTo(0, 34); c.lineTo(-10, 22); c.closePath(); c.fill();
  }
  if (st.bruise) {
    const b = c.createRadialGradient(13, 3, 1, 13, 3, 12);
    b.addColorStop(0, `rgba(104,18,30,${.6 * st.bruise})`); b.addColorStop(1, 'rgba(104,18,30,0)');
    c.fillStyle = b; c.fillRect(-2, -10, 30, 28);
  }
  // 머리카락
  const hs = look.hairStyle || 'crop';
  if (hs !== 'bald') {
    c.fillStyle = cyl(c, hair, 0, -14, .2, -.98, 20, 1.1);
    c.beginPath();
    if (hs === 'mohawk') { c.moveTo(18, -23); c.quadraticCurveTo(6, -26, -6, -25); c.quadraticCurveTo(-18, -20, -22, -6); c.lineTo(-40, -10); c.lineTo(-20, -44); c.lineTo(26, -40); }
    else {
      c.moveTo(21.5, -15.5); c.quadraticCurveTo(12, -19.5, 6, -17); c.lineTo(4, -10); c.lineTo(1, -2); c.lineTo(-3, -4);
      c.quadraticCurveTo(-6, 2, -8, 9); c.quadraticCurveTo(-14, 14, -30, 14); c.lineTo(-34, -40); c.lineTo(28, -40);
    }
    c.closePath(); c.fill();
    // 짧게 민 옆머리
    if (hs === 'crop' || hs === 'long') { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(-30, -10, 34, 26); }
  } else {
    c.fillStyle = 'rgba(255,240,216,.28)'; c.beginPath(); c.ellipse(3, -24, 10, 3.4, .2, 0, TAU); c.fill();
  }
  c.restore();
  if (hs === 'crop' || hs === 'long') {          // 윗머리 결
    c.fillStyle = cyl(c, hair, 0, -28, 0, -1, 9, 1.1);
    c.beginPath(); c.moveTo(22, -16);
    c.quadraticCurveTo(27, -24, 21, -30); c.lineTo(17, -31); c.lineTo(15, -36); c.lineTo(8, -34); c.lineTo(3, -38); c.lineTo(-4, -35);
    c.lineTo(-12, -35); c.quadraticCurveTo(-26, -29, -28, -10); c.quadraticCurveTo(-12, -26, 22, -16); c.fill();
  }
  if (hs === 'mohawk') { c.fillStyle = cyl(c, hair, 0, -30, 0, -1, 14, 1.2);
    c.beginPath(); c.moveTo(20, -21); c.quadraticCurveTo(25, -33, 17, -40); c.quadraticCurveTo(-6, -46, -22, -30); c.quadraticCurveTo(-32, -16, -29, 0); c.quadraticCurveTo(-22, -22, 20, -21); c.fill(); }
  if (hs === 'long') { c.fillStyle = cyl(c, hair, -28, -4, -1, 0, 8, 1); 
    smooth(c, [[-24, -18], [-33, -14], [-39, 0], [-38, 15], [-33, 22], [-31, 6], [-25, -5]]); c.fill(); }
  if (look.band) { c.strokeStyle = rgb(look.band); c.lineWidth = 5; c.beginPath(); c.moveTo(22, -16.5); c.quadraticCurveTo(-2, -21, -27, -10); c.stroke(); }
  // 귀
  c.fillStyle = tone(lut, .5); c.strokeStyle = EDGE; c.lineWidth = 1.2;
  c.beginPath(); c.ellipse(-5, 0, 4.6, 7.4, -.2, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(16,6,8,.5)'; c.beginPath(); c.arc(-4.6, -.6, 2.6, 2, 5.4); c.stroke();
  // 눈썹
  c.strokeStyle = rgb(look.hairStyle === 'bald' ? [30, 22, 20] : (look.hair || [34, 28, 27])); c.lineWidth = 2.8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(9.5, -9.4); c.quadraticCurveTo(15, -12.4, 22.4, -9.4 + (st.angry ? 1.4 : 0)); c.stroke();
  if (look.scar) { c.strokeStyle = 'rgba(232,190,170,.75)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(8, 1); c.lineTo(15, 8); c.stroke(); }
}

function drawHood(c, look) {
  const lut = toneLUT(look.hood);
  c.beginPath();
  c.moveTo(-26, 34); c.bezierCurveTo(-38, 10, -38, -30, -8, -39);
  c.bezierCurveTo(12, -43, 27, -33, 28, -18); c.bezierCurveTo(20, -12, 17, 4, 19, 20);
  c.bezierCurveTo(18, 32, 4, 38, -4, 40); c.closePath();
  c.fillStyle = cyl(c, lut, -6, 0, .5, -.86, 38, 1); c.fill();
  c.strokeStyle = EDGE; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = 'rgba(5,4,6,.88)';
  c.beginPath(); c.moveTo(27, -19); c.bezierCurveTo(15, -14, 11, 6, 18, 21); c.bezierCurveTo(27, 16, 31, -4, 27, -19); c.fill();
}

function drawTorso(c, J, look, bulk) {
  const lut = toneLUT(look.hood || look.skin), at = J.at, tw = J.tw;
  const b = bulk, back = -31 * b - 4 * Math.max(0, -tw) + 5 * Math.max(0, tw), front = 30 * b + 5 * Math.abs(tw);
  if (!look.hood) {                              // 목
    limb(c, at(BODY.spine - 14, -1), [J.head[0] - J.fx * 5, J.head[1] - J.fy * 5 + 10], [[0, 18, 19], [.5, 14.5, 15], [1.05, 14, 14]], lut, .74);
  }
  const outline = [at(-10, -24), at(10, -25 * b), at(34, -22 * b), at(58, -27 * b), at(78, back), at(94, back + 3), at(105, -20), at(111, -9),
    at(110, 9), at(103, 20), at(92, front), at(76, front + 1), at(56, 25 * b), at(34, 21 * b), at(10, 23 * b), at(-10, 22)];
  smooth(c, outline);
  const m = at(56, 0);
  c.fillStyle = cyl(c, lut, m[0], m[1], J.fx, J.fy, 33 * b, 1.02); c.fill();
  c.strokeStyle = EDGE; c.lineWidth = 1.6; c.stroke();
  // 위에서 내려오는 조명: 가슴 위 밝고 배 쪽 어둡게
  const t0 = at(108, 0), t1 = at(0, 0), g = c.createLinearGradient(t0[0], t0[1], t1[0], t1[1]);
  g.addColorStop(0, 'rgba(255,232,200,.16)'); g.addColorStop(.32, 'rgba(255,232,200,.02)'); g.addColorStop(.42, 'rgba(12,5,8,.2)'); g.addColorStop(1, 'rgba(12,5,8,.46)');
  smooth(c, outline); c.fillStyle = g; c.fill();
  const line = (w, a, ...q) => { c.strokeStyle = `rgba(20,7,9,${a})`; c.lineWidth = w; c.lineCap = 'round'; q = q.map(v => [v[0], clamp(v[1], -19 * b, 18 * b)]); c.beginPath(); c.moveTo(...at(...q[0]));
    for (let i = 1; i + 1 < q.length; i += 2) c.quadraticCurveTo(...at(...q[i]), ...at(...q[i + 1])); c.stroke(); };
  const mid = 9 - tw * 11;                       // 몸통 정중선
  if (!look.hood) {
    const shade = (a, ...q) => { smooth(c, q.map(v => at(v[0], clamp(v[1], -22 * b, 20 * b)))); c.fillStyle = `rgba(20,7,9,${a})`; c.fill(); };
    shade(.34, [70, mid], [66, mid - 16], [71, mid - 31], [76, mid - 34], [71, mid - 16]);
    shade(.34, [70, mid], [66, mid + 13], [72, mid + 26], [76, mid + 27], [71, mid + 12]);
    line(2, .5, [96, mid + 1], [82, mid - 1], [68, mid]);
    line(1.8, .42, [66, mid], [40, mid - 1], [14, mid]);
    for (const u of [57, 44, 31]) { line(1.5, .34, [u, mid - 12], [u - 3, mid - 5], [u, mid - 1]); line(1.5, .34, [u, mid + 1], [u - 3, mid + 6], [u, mid + 11]); }
    line(1.7, .36, [64, mid - 15], [42, mid - 18], [16, mid - 13]);
    line(1.7, .36, [64, mid + 13], [42, mid + 16], [16, mid + 11]);
    for (let i = 0; i < 3; i++) line(1.8, .32, [62 - i * 9, mid - 30], [57 - i * 9, mid - 26], [57 - i * 9, mid - 20]);
    line(1.6, .4, [101, mid + 3], [99, mid + 12], [101, mid + 22]);
    line(1.6, .4, [101, mid - 3], [99, mid - 14], [102, mid - 26]);
  } else {
    line(2.2, .5, [104, mid], [60, mid + 3], [4, mid]);
    line(2, .4, [30, mid - 16], [22, mid - 6], [24, mid + 14]);
    line(2, .3, [80, mid - 24], [60, mid - 12], [48, mid - 20]);
  }
}

function drawShorts(c, J, look) {
  const lut = toneLUT(look.trunk), at = J.at;
  const leg = (h, k, near) => {
    const e = [lerp(h[0], k[0], .84), lerp(h[1], k[1], .84)];
    limb(c, h, e, P.short, lut, near);
    const dx = e[0] - h[0], dy = e[1] - h[1], L = Math.hypot(dx, dy) || 1, nx = dy / L, ny = -dx / L;
    c.lineCap = 'butt'; c.strokeStyle = rgb(look.trim, .85 * near); c.lineWidth = 4;
    c.beginPath(); c.moveTo(h[0] + dx * .89 + nx * 28, h[1] + dy * .89 + ny * 28);
    c.quadraticCurveTo(h[0] + dx * .97, h[1] + dy * .97, h[0] + dx * .89 - nx * 27, h[1] + dy * .89 - ny * 27); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(h[0] + dx * .1 + nx * 6, h[1] + dy * .1 + ny * 6); c.quadraticCurveTo(h[0] + dx * .5 + nx * 14, h[1] + dy * .5 + ny * 14, h[0] + dx * .8 + nx * 10, h[1] + dy * .8 + ny * 10); c.stroke();
  };
  leg(J.hL, J.lL.mid, .62);
  return () => {
    leg(J.hR, J.lR.mid, 1);
    smooth(c, [at(18, -26), at(20, 0), at(18, 25), at(4, 27), at(-14, 22), at(-20, 0), at(-14, -25), at(4, -28)]);
    const m = at(2, 0); c.fillStyle = cyl(c, lut, m[0], m[1], J.fx, J.fy, 28, .95); c.fill();
    c.lineCap = 'butt'; c.strokeStyle = rgb(look.trim); c.lineWidth = 10;
    c.beginPath(); c.moveTo(...at(15, -25.5)); c.quadraticCurveTo(...at(11, 0), ...at(15, 24.5)); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.2;
    for (const o of [20.5, 9.5]) { c.beginPath(); c.moveTo(...at(o, -25.5)); c.quadraticCurveTo(...at(o - 4, 0), ...at(o, 24.5)); c.stroke(); }
  };
}

function drawArm(c, sh, arm, look, near, bulk, bare) {
  const lut = toneLUT(look.hood || look.skin), h = !!look.hood;
  limb(c, sh, arm.mid, h ? P.sleeve : P.upper, lut, near, bulk);
  if (!h) {                                      // 삼각근
    const dx = arm.mid[0] - sh[0], dy = arm.mid[1] - sh[1], L = Math.hypot(dx, dy) || 1;
    c.strokeStyle = 'rgba(20,7,9,.34)'; c.lineWidth = 1.7; c.lineCap = 'round';
    const ux = dx / L, uy = dy / L, q = (u, v) => [sh[0] + ux * u - uy * v, sh[1] + uy * u + ux * v];
    c.beginPath(); c.moveTo(...q(14, -13 * bulk)); c.quadraticCurveTo(...q(31, -4), ...q(27, 0)); c.quadraticCurveTo(...q(30, 5), ...q(13, 13 * bulk)); c.stroke();
  }
  limb(c, arm.mid, arm.end, h ? P.sleeveLow : P.fore, lut, near, bulk);
  const a = Math.atan2(arm.end[1] - arm.mid[1], arm.end[0] - arm.mid[0]);
  Sprite.glove(c, arm.end[0], arm.end[1], a, look, near, bare);
}

/* 머리와 글러브는 상태별로 한 번만 그려 두고 다시 쓴다 */
const Sprite = {
  m: new Map(),
  get(key, w, h, ox, oy, paint) {
    let s = this.m.get(key);
    if (!s) {
      if (this.m.size > 260) this.m.clear();
      s = document.createElement('canvas'); s.width = w * 2; s.height = h * 2;
      const c = s.getContext('2d'); c.scale(2, 2); c.translate(ox, oy); c.lineJoin = 'round'; paint(c); this.m.set(key, s);
    }
    return s;
  },
  head(c, look, st) {
    const o = Math.round((st.open || 0) * 2) / 2, b = Math.round((st.bruise || 0) * 4) / 4;
    const key = ['h', look.skin, look.hair, look.hairStyle, look.beard, look.scar, look.band, o, b, !!st.closed, !!st.angry].join('|');
    c.drawImage(this.get(key, 96, 100, 48, 52, q => drawHead(q, look, { open: o, bruise: b, closed: st.closed, angry: st.angry })), -48, -52, 96, 100);
  },
  glove(c, x, y, a, look, near, bare) {
    if (bare) return drawGlove(c, x, y, a, look, near, bare);
    const i = Math.round(a / TAU * 24), q = i / 24 * TAU, key = ['g', look.glove, look.cuff, look.gpat, look.gcol, near, ((i % 24) + 24) % 24].join('|');
    const s = this.get(key, 84, 84, 42, 42, z => drawGlove(z, 0, 0, q, look, near));
    c.save(); c.translate(x, y); c.rotate(a - q); c.drawImage(s, -42, -42, 84, 84); c.restore();
  }
};

function drawBody(c, J, look, st) {
  const bulk = look.bulk || 1, bare = look.bare;
  c.lineJoin = 'round';
  drawArm(c, J.shL, J.aL, look, .7, bulk, bare);
  const leg = (h, l, near, kk) => {
    const lut = toneLUT(look.pants || look.skin);
    limb(c, h, l.mid, look.pants ? P.pants : P.thigh, lut, near, bulk);
    limb(c, l.mid, l.end, look.pants ? P.pantsLow : P.shin, lut, near, bulk);
    drawBoot(c, l.mid, l.end, look, near, kk);
  };
  leg(J.hL, J.lL, .62);
  let after = null;
  if (!look.pants) after = drawShorts(c, J, look);
  leg(J.hR, J.lR, 1, J.kk);
  if (look.pants) drawTorso(c, J, look, bulk);
  else { drawTorso(c, J, look, bulk); after(); }
  c.save(); c.translate(J.head[0], J.head[1]); c.rotate(J.headA);
  if (look.hood) drawHood(c, look); else Sprite.head(c, look, st);
  c.restore();
  drawArm(c, J.shR, J.aR, look, 1, bulk, bare);
}

/* 몸 전체를 따로 그린 뒤 윤곽 역광과 바닥 쪽 어둠을 한 번에 입힌다 */
const Rig = {
  pool: [], n: 0,
  pair() {                                       // 한 프레임에 여러 명을 그려도 캔버스를 다시 쓰지 않게 돌려 쓴다
    const i = this.n++ % 3;
    return this.pool[i] || (this.pool[i] = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = 16; return c; }));
  },
  draw(ctx, x, y, dir, scale, J, look, st = {}) {
    const m = ctx.getTransform(), k = Math.min(2.4, Math.hypot(m.a, m.b) * scale);
    let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
    for (const [p, w] of [[J.head, 52], [J.neck, 44], [J.hip, 40], [J.shL, 30], [J.shR, 30], [J.aL.mid, 26], [J.aR.mid, 26], [J.aL.end, 42], [J.aR.end, 42], [J.lL.mid, 40], [J.lR.mid, 40], [J.lL.end, 40], [J.lR.end, 48]]) {
      l = Math.min(l, p[0] - w); r = Math.max(r, p[0] + w); t = Math.min(t, p[1] - w); b = Math.max(b, p[1] + w);
    }
    if (dir < 0) [l, r] = [-r, -l];
    const W = Math.ceil((r - l) * k), H = Math.ceil((b - t) * k), [ca, cb] = this.pair();
    for (const q of [ca, cb]) if (q.width < W || q.height < H) { q.width = Math.max(q.width, W + 40); q.height = Math.max(q.height, H + 40); }
    const A = ca.getContext('2d'), B = cb.getContext('2d');
    A.setTransform(1, 0, 0, 1, 0, 0); A.globalCompositeOperation = 'source-over'; A.clearRect(0, 0, W, H);
    A.setTransform(k * dir, 0, 0, k, -l * k, -t * k);
    drawBody(A, J, look, st);
    A.setTransform(1, 0, 0, 1, 0, 0);
    A.globalCompositeOperation = 'source-atop';
    const g = A.createLinearGradient(0, (-340 - t) * k, 0, -t * k);
    const d = st.dark || 0;
    g.addColorStop(0, `rgba(6,5,8,${d})`); g.addColorStop(.5, `rgba(6,5,8,${1 - (1 - d) * .9})`); g.addColorStop(1, `rgba(6,5,8,${1 - (1 - d) * .42})`);
    A.fillStyle = g; A.fillRect(0, 0, W, H);
    if (st.flash) { A.fillStyle = `rgba(255,244,226,${st.flash})`; A.fillRect(0, 0, W, H); }
    A.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.imageSmoothingEnabled = true;
    const s = scale / k, X = x + l * scale, Y = y + t * scale;
    ctx.drawImage(ca, 0, 0, W, H, X, Y, W * s, H * s);
    if (st.reflect) {                            // 광택 나는 바닥에 비친 모습
      ctx.save(); ctx.globalAlpha *= st.reflect; ctx.translate(0, 2 * y + 6); ctx.scale(1, -1); ctx.drawImage(ca, 0, 0, W, H, X, Y, W * s, H * s); ctx.restore();
    }
    const rim = st.rim === undefined ? .8 : st.rim;
    if (rim > 0) {                               // 윤곽 역광
      const rx = (st.rimX === undefined ? -1.6 : st.rimX) * k, ry = (st.rimY === undefined ? 2.4 : st.rimY) * k;
      B.setTransform(1, 0, 0, 1, 0, 0); B.globalCompositeOperation = 'copy'; B.drawImage(ca, 0, 0, W, H, 0, 0, W, H);
      B.globalCompositeOperation = 'destination-out'; B.drawImage(ca, 0, 0, W, H, rx, ry, W, H);
      B.globalCompositeOperation = 'source-in'; B.fillStyle = 'rgb(255,234,204)'; B.fillRect(0, 0, W, H);
      ctx.globalAlpha *= rim; ctx.drawImage(cb, 0, 0, W, H, X, Y, W * s, H * s);
    }
    ctx.restore();
  }
};
