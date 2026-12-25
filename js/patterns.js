/* 글러브 겉면 문양. 손등 가운데가 (13, 0)이고 x는 -7~32, y는 -18~16 안에 그린다.
   ink(투명도)는 문양 색, base는 글러브 바탕색 */
const GPAT = {
  sea(c, ink, poly, base) {                      // 초승달과 물결
    c.beginPath(); c.arc(17, -7, 6.2, 0, TAU); c.fill(); c.fillStyle = base; c.beginPath(); c.arc(19.6, -8.6, 5.4, 0, TAU); c.fill();
    c.lineWidth = 1.5; for (const [y, k] of [[4, .95], [8.5, .7], [13, .45]]) { c.strokeStyle = ink(k); c.beginPath(); c.moveTo(-9, y); for (let x = -9; x < 34; x += 9) c.quadraticCurveTo(x + 2.2, y - 4, x + 4.5, y), c.quadraticCurveTo(x + 6.8, y + 3, x + 9, y); c.stroke(); }
  },
  nail(c, ink, poly) {                           // 못 세 개
    for (const [x, y, t, s] of [[4, -8, 1.15, 1], [13, -11, 1.5, 1.12], [23, -9, 1.9, 1]]) { c.save(); c.translate(x, y); c.rotate(t); c.scale(s, s); poly([0, -3.4], [2, -3.4], [2, -1.3], [17, -1.1], [21, 0], [17, 1.1], [2, 1.3], [2, 3.4], [0, 3.4]); c.closePath(); c.fill(); c.restore(); }
  },
  maple(c, ink, poly) {
    const half = [[0, -13], [2.6, -8], [5.2, -9.4], [4.6, -3.6], [9, -7.2], [9.6, -4.6], [13, -4.4], [10.4, .4], [11.6, 2], [4.6, 6], [5, 8.4], [.8, 7.6]];
    c.save(); c.translate(13, 1); c.rotate(.28); c.scale(.98, .98); poly(...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])); c.closePath(); c.fill(); c.lineWidth = 1.5; poly([0, 6], [.6, 14]); c.stroke(); c.restore();
  },
  web(c, ink, poly) {
    const X = -4, Y = -15, A = [-.12, .28, .68, 1.08, 1.5]; c.lineWidth = 1; for (const t of A) { poly([X, Y], [X + Math.cos(t) * 48, Y + Math.sin(t) * 48]); c.stroke(); }
    for (const r of [9, 16, 24, 33]) { c.beginPath(); A.forEach((t, i) => { const x = X + Math.cos(t) * r, y = Y + Math.sin(t) * r; if (!i) return c.moveTo(x, y); const m = (t + A[i - 1]) / 2; c.quadraticCurveTo(X + Math.cos(m) * r * .84, Y + Math.sin(m) * r * .84, x, y); }); c.stroke(); }
    c.beginPath(); c.ellipse(17, 5, 2.1, 2.8, .5, 0, TAU); c.fill(); c.lineWidth = .8; for (const s of [-1, 1]) for (const k of [-2.5, 0, 2.5]) { poly([17, 5 + k * .4], [17 + s * 4, 4 + k], [17 + s * 5.4, 7 + k * 1.3]); c.stroke(); }
  },
  snake(c, ink, poly, base) {
    c.lineWidth = 5; c.beginPath(); c.moveTo(-6, 12); c.bezierCurveTo(10, 20, 26, 8, 13, 2); c.bezierCurveTo(1, -4, 6, -13, 18, -10); c.stroke();
    c.beginPath(); c.ellipse(21, -9.4, 5.6, 3.9, .2, 0, TAU); c.fill(); c.strokeStyle = base; c.lineWidth = 1; for (const [x, y] of [[0, 13], [6, 14], [12, 13.4], [17, 11], [17.4, 6], [12, 2], [7, -2], [6.4, -7], [11, -10]]) { poly([x - 1.6, y - 1.6], [x + 1.6, y + 1.6]); c.stroke(); }
    c.fillStyle = base; c.beginPath(); c.arc(22.6, -10.6, 1.1, 0, TAU); c.fill(); c.strokeStyle = ink(); c.lineWidth = .9; poly([26, -8.6], [29.4, -7.6], [31, -9]); c.stroke(); poly([29.4, -7.6], [31, -5.8]); c.stroke();
  },
  gem(c, ink, poly) {
    for (const [x, y, t, w, h] of [[5, 9, -.5, 4, 15], [22, 9, .5, 4, 15], [13.4, 10, 0, 5.4, 23]]) { c.save(); c.translate(x, y); c.rotate(t); c.fillStyle = ink(.95); poly([-w, 0], [-w, -h * .68], [0, -h], [0, 0]); c.fill(); c.fillStyle = ink(.55); poly([0, 0], [0, -h], [w, -h * .68], [w, 0]); c.fill(); c.strokeStyle = 'rgba(20,8,30,.6)'; c.lineWidth = .8; poly([-w, -h * .68], [0, -h * .56], [w, -h * .68]); c.stroke(); poly([0, -h * .56], [0, 0]); c.stroke(); c.restore(); }
  },
  panther(c, ink, poly, base) {                  // 어둠 속의 눈과 이빨
    for (const s of [-1, 1]) { c.save(); c.translate(13 + s * 7.4, -5); c.scale(s, 1); poly([-5, 2.4], [0, -2.6], [7, -5]); c.quadraticCurveTo(5.4, 2.8, -5, 2.4); c.fill(); c.fillStyle = base; c.beginPath(); c.ellipse(1.4, -.8, .9, 2.6, .3, 0, TAU); c.fill(); c.restore(); }
    c.fillStyle = ink(.9); for (const [x, h] of [[6, 8], [10, 4.4], [13, 3.6], [16, 4.4], [20, 8]]) { poly([x - 1.8, 4], [x + 1.8, 4], [x, 4 + h]); c.fill(); }
    c.lineWidth = .8; c.strokeStyle = ink(.5); for (const s of [-1, 1]) for (const y of [1, 3]) { poly([13 + s * 9, y], [13 + s * 18, y - 2 + (y - 1) * 1.6]); c.stroke(); }
  },
  wave(c, ink, poly, base) {
    c.beginPath(); c.moveTo(-10, 18); c.lineTo(-10, 4); c.bezierCurveTo(-2, 2, 0, -14, 14, -14); c.bezierCurveTo(24, -14, 28, -5, 22, .5); c.bezierCurveTo(22, -5, 17, -7, 13.6, -3); c.bezierCurveTo(9.6, 3, 18, 10, 36, 7); c.lineTo(36, 18); c.fill();
    c.strokeStyle = base; c.lineWidth = 1.2; for (const k of [0, 4, 8]) { c.beginPath(); c.moveTo(-8, 9 + k); c.bezierCurveTo(2, 6 + k * .6, 3, -7 + k, 11 - k * .3, -9.6 + k); c.stroke(); }
    c.fillStyle = ink(1); for (const [x, y, r] of [[24.4, 2.4, 1.2], [27, -1.4, .9], [20.6, 3.4, .8], [26.4, -11, .9], [29, -7, .7]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  },
  forge(c, ink, poly) {                          // 모루와 불꽃
    c.beginPath(); c.moveTo(-3, -1); c.lineTo(28, -1); c.lineTo(28, 3.4); c.quadraticCurveTo(20, 4, 18.6, 8.6); c.lineTo(23, 13.4); c.lineTo(5, 13.4); c.lineTo(9.4, 8.6); c.quadraticCurveTo(8, 4.6, 3.4, 4.2); c.quadraticCurveTo(-1.4, 3.4, -3, -1); c.fill();
    c.lineWidth = 1.2; for (const [t, a, b] of [[-2.7, 5, 9], [-2.2, 5, 13], [-1.57, 5, 14], [-.95, 5, 13], [-.45, 5, 9]]) { poly([14 + Math.cos(t) * a, -2 + Math.sin(t) * a], [14 + Math.cos(t) * b, -2 + Math.sin(t) * b]); c.stroke(); }
    for (const [x, y] of [[5.5, -10], [23, -10], [18, -15]]) { c.beginPath(); c.arc(x, y, 1, 0, TAU); c.fill(); }
  },
  coil(c, ink, poly, base) {                     // 몸을 감은 백룡
    const P = i => { const t = i / 60, a = 5.6 - t * 7.4, r = 3 + t * 11.6; return [13 + Math.cos(a) * r * 1.12, 1 + Math.sin(a) * r * .98, a]; };
    for (let i = 0; i < 60; i++) { const [x, y] = P(i), [u, v] = P(i + 1); c.lineWidth = 1 + i / 60 * 4; poly([x, y], [u, v]); c.stroke(); }
    c.fillStyle = ink(.95); for (let i = 14; i < 58; i += 5) { const [x, y, a] = P(i), r = 3.2 + i / 60 * 1.8; poly([x + Math.cos(a - .3) * 1.4, y + Math.sin(a - .3) * 1.4], [x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3], [x + Math.cos(a + .3) * 1.4, y + Math.sin(a + .3) * 1.4]); c.fill(); }
    const [hx, hy] = P(60); c.save(); c.translate(hx, hy); c.rotate(-2.9); poly([-3, -3.6], [4, -3.2], [9, -.6], [4.4, .8], [8, 2.6], [2, 3.8], [-3, 3]); c.closePath(); c.fill(); c.lineWidth = 1.1; poly([-1, -3], [-6, -7]); c.stroke(); poly([1.6, -3], [-1.6, -7.6]); c.stroke(); c.fillStyle = base; c.beginPath(); c.arc(2.4, -1.4, .8, 0, TAU); c.fill(); c.restore();
  },
  fox(c, ink, poly, base) {                      // 아홉 꼬리와 여우 얼굴
    for (let i = 0; i < 9; i++) { const t = -1.57 + (i - 4) * .33; c.fillStyle = ink(i % 2 ? .62 : .95); FX_petal(c, 13, 8, t, 22 - Math.abs(i - 4) * .5, 2.6); }
    c.fillStyle = base; c.beginPath(); c.arc(13, 8, 8.2, 0, TAU); c.fill(); c.fillStyle = ink(1); poly([5.6, 1], [10, 4], [16, 4], [20.4, 1], [19.4, 8.4], [13, 15], [6.6, 8.4]); c.closePath(); c.fill();
    c.strokeStyle = base; c.lineWidth = 1.2; poly([8.8, 7], [11.4, 8.8]); c.stroke(); poly([17.2, 7], [14.6, 8.8]); c.stroke();
  },
  thunder(c, ink, poly) {                        // 세 갈래 소용돌이와 북
    c.lineWidth = 1.4; c.beginPath(); c.arc(13, 0, 13, 0, TAU); c.stroke();
    for (let i = 0; i < 3; i++) { c.save(); c.translate(13, 0); c.rotate(i * TAU / 3); c.beginPath(); c.arc(0, -5.6, 3.6, 0, TAU); c.fill(); c.beginPath(); c.moveTo(3.5, -6.4); c.quadraticCurveTo(11.4, -3, 8.6, 5.4); c.quadraticCurveTo(7, -1.6, -.6, -2.2); c.fill(); c.restore(); }
    for (let i = 0; i < 8; i++) { const t = i / 8 * TAU + .39; c.beginPath(); c.arc(13 + Math.cos(t) * 16.6, Math.sin(t) * 16.6, 1.5, 0, TAU); c.fill(); }
  },
  abyss(c, ink) {                                // 아래로 꺼지는 고리와 불빛 하나
    for (let i = 0; i < 6; i++) { const r = 19 - i * 3.1; c.strokeStyle = ink(.22 + i * .14); c.lineWidth = .8 + i * .2; c.beginPath(); c.ellipse(13, -3 + i * 1.7, r, r * .62, 0, 0, TAU); c.stroke(); }
    const g = c.createRadialGradient(13, 6, 0, 13, 6, 6); g.addColorStop(0, ink(1)); g.addColorStop(.3, ink(.8)); g.addColorStop(1, ink(0)); c.fillStyle = g; c.fillRect(6, -1, 14, 14);
  },
  mirror(c, ink, poly) {                         // 깨진 거울
    const o = [11, -1], R = [[-10, -20], [4, -22], [17, -22], [36, -18], [36, 0], [34, 18], [18, 20], [4, 20], [-10, 16], [-10, -3]], K = [.9, .35, .7, .2, .8, .45, .95, .3, .65, .15];
    R.forEach((p, i) => { c.fillStyle = ink(K[i]); poly(o, p, R[(i + 1) % R.length]); c.fill(); }); c.strokeStyle = 'rgba(24,26,34,.85)'; c.lineWidth = .9; R.forEach(p => { poly(o, p); c.stroke(); }); poly([4, -9], [16, -9.6], [22, -1], [17, 8], [6, 7], [2, -1], [4, -9]); c.stroke();
  },
  bell(c, ink, poly, base) {
    c.beginPath(); c.moveTo(13, -14); c.bezierCurveTo(22, -13, 20, -1, 25, 7); c.lineTo(1, 7); c.bezierCurveTo(6, -1, 4, -13, 13, -14); c.fill(); c.beginPath(); c.arc(13, 10.4, 2.6, 0, TAU); c.fill(); c.lineWidth = 1.5; c.beginPath(); c.arc(13, -15, 2, 0, TAU); c.stroke();
    c.strokeStyle = base; c.lineWidth = 1.1; poly([4.4, 2.6], [21.6, 2.6]); c.stroke(); c.lineWidth = 1; poly([15, -10], [12, -5], [14.4, -2], [12.6, 2]); c.stroke();
    c.strokeStyle = ink(.6); c.lineWidth = 1.1; for (const r of [15, 18.4]) for (const a of [0, Math.PI]) { c.beginPath(); c.arc(13, -1, r, a - .5, a + .5); c.stroke(); }
  },
  blossom(c, ink, poly, base) {
    const flower = (x, y, r, t0) => { for (let i = 0; i < 5; i++) { const t = t0 + i * TAU / 5; c.fillStyle = ink(.95); c.beginPath(); c.ellipse(x + Math.cos(t) * r * .58, y + Math.sin(t) * r * .58, r * .5, r * .36, t, 0, TAU); c.fill(); c.fillStyle = base; c.beginPath(); c.arc(x + Math.cos(t) * r * 1.1, y + Math.sin(t) * r * 1.1, r * .13, 0, TAU); c.fill(); } c.fillStyle = 'rgb(150,40,70)'; c.beginPath(); c.arc(x, y, r * .17, 0, TAU); c.fill(); };
    c.strokeStyle = 'rgba(84,40,44,.9)'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-8, 13); c.quadraticCurveTo(8, 10, 27, -13); c.stroke(); flower(9, 3, 9.4, -1.2); flower(22, -7, 7, .2); flower(23, 9, 4.6, .9); flower(0, -11, 4, .4);
  },
  burst(c, ink, poly) {                          // 불꽃놀이
    for (const [x, y, r, n, k] of [[11, -1, 13, 16, 1], [26, -10, 6.6, 10, .8], [25, 10, 5.4, 9, .7]]) for (let i = 0; i < n; i++) { const t = i / n * TAU, a = r * .28, b = r * (i % 2 ? .74 : 1); c.strokeStyle = i % 2 ? `rgba(232,96,84,${k})` : ink(k); c.lineWidth = r > 9 ? 1.3 : .9; poly([x + Math.cos(t) * a, y + Math.sin(t) * a], [x + Math.cos(t) * b * .84, y + Math.sin(t) * b * .84]); c.stroke(); c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(x + Math.cos(t) * b, y + Math.sin(t) * b, r > 9 ? 1 : .7, 0, TAU); c.fill(); }
  },
  eye(c, ink, poly) {                            // 용의 눈
    c.strokeStyle = ink(.4); c.lineWidth = .9; for (const r of [15, 18.5, 22]) for (let i = 0; i < 12; i++) { const t = i / 12 * TAU + r; c.beginPath(); c.arc(13 + Math.cos(t) * r, Math.sin(t) * r * .8, 2.8, t - 1.5, t + 1.5); c.stroke(); }
    c.fillStyle = 'rgb(14,10,10)'; c.beginPath(); c.moveTo(-3.6, 1); c.quadraticCurveTo(12, -15, 29.6, -2); c.quadraticCurveTo(14, 13, -3.6, 1); c.fill();
    const g = c.createRadialGradient(13, -.6, 1, 13, -.6, 8); g.addColorStop(0, 'rgb(255,240,170)'); g.addColorStop(.55, ink(1)); g.addColorStop(1, 'rgb(120,40,16)'); c.fillStyle = g; c.beginPath(); c.arc(13, -.8, 6.7, 0, TAU); c.fill();
    c.fillStyle = 'rgb(14,8,8)'; c.beginPath(); c.ellipse(13, -.8, 1.5, 6.3, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(10.4, -3.6, 1.1, 0, TAU); c.fill();
    c.strokeStyle = ink(.95); c.lineWidth = 1.5; c.beginPath(); c.moveTo(-3.6, 1); c.quadraticCurveTo(12, -15, 29.6, -2); c.stroke();
  }
};
/* 위아래가 있는 문양은 글러브를 세워 든 각도에 맞춰 돌린다 */
for (const k of ['sea', 'gem', 'panther', 'forge', 'fox', 'bell', 'eye', 'abyss', 'burst']) { const f = GPAT[k]; GPAT[k] = (c, ...q) => { c.translate(13, -1); c.rotate(1.12); c.translate(-13, 1); f(c, ...q); }; }
