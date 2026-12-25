/* 컷신. 각 장면은 (c, vw, t, u) 를 받는다. t 는 장면 시작 후 초, u 는 0..1 진행도. */
const HOODIE = { ...PLAYER_LOOK, hood: [74, 69, 70], pants: [50, 47, 50], bare: true, boot: [40, 36, 38] };
const step01 = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

function speedLines(c, vw, cx, cy, seed, n, col) {
  const r = seeded(seed * 7919 + 13);
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = 240 + r() * 240; FX.cut(c, cx, cy, a, d + 900, -(900 - r() * 200), 3 + r() * 15, col); }
}

/* 붕대 감는 손 */
function drawWrapHand(c, prog, t) {
  const lut = toneLUT(PLAYER_LOOK.skin);
  c.lineJoin = 'round';
  const arm = [[-760, -96], [-420, -108], [-170, -78], [-70, -74], [-60, 84], [-170, 84], [-420, 120], [-760, 118]];
  const hand = [[-120, -76], [-20, -112], [90, -124], [170, -104], [196, -30], [190, 60], [130, 108], [20, 112], [-80, 94]];
  const body = (pts, y, w) => { smooth(c, pts); c.fillStyle = cyl(c, lut, 0, y, .12, -.99, w, .95); c.fill(); c.strokeStyle = 'rgba(8,5,6,.7)'; c.lineWidth = 4; c.stroke(); };
  body(arm, 4, 118);
  c.strokeStyle = 'rgba(20,8,9,.26)'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-700, -28); c.quadraticCurveTo(-440, -56, -190, -18); c.stroke(); c.beginPath(); c.moveTo(-640, 40); c.quadraticCurveTo(-420, 52, -200, 26); c.stroke();
  body(hand, 0, 122);
  // 접은 손가락 네 개
  for (let i = 0; i < 4; i++) {
    const y = -84 + i * 47, x = 176 - Math.abs(i - 1) * 7;
    smooth(c, [[x - 40, y - 24], [x + 22, y - 27], [x + 62, y - 14], [x + 66, y + 9], [x + 34, y + 23], [x - 36, y + 22]]);
    c.fillStyle = cyl(c, lut, x, y, .2, -.98, 27, 1 - i * .13); c.fill(); c.strokeStyle = 'rgba(8,5,6,.66)'; c.lineWidth = 3.5; c.stroke();
    c.strokeStyle = 'rgba(20,8,9,.32)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 20, y - 15); c.quadraticCurveTo(x + 27, y - 2, x + 19, y + 12); c.stroke();
  }
  // 엄지
  smooth(c, [[-40, 70], [40, 44], [124, 60], [168, 88], [150, 116], [90, 118], [0, 116]]);
  c.fillStyle = cyl(c, lut, 60, 88, .1, -.99, 36, .8); c.fill(); c.strokeStyle = 'rgba(8,5,6,.66)'; c.lineWidth = 3.5; c.stroke();
  // 붕대: [x위, y위, x아래, y아래]
  const bands = [[-250, -98, -238, 102], [-216, -92, -200, 96], [-182, -88, -164, 94], [-148, -84, -130, 94], [-110, -88, -86, 98], [-60, -106, 24, 118], [30, -124, -64, 104], [104, -128, 92, 118], [70, -128, 58, 118], [136, -122, 126, 116], [-116, -86, -96, 98]];
  const cloth = toneLUT([214, 201, 176]), pos = prog * bands.length;
  let tip = null;
  bands.forEach((b, i) => {
    const k = clamp(pos - i, 0, 1); if (k <= 0) return;
    const x = lerp(b[0], b[2], k), y = lerp(b[1], b[3], k), nx = b[3] - b[1], ny = -(b[2] - b[0]), L = Math.hypot(nx, ny), w = 24;
    const ox = nx / L * w, oy = ny / L * w, bow = 13;
    c.beginPath(); c.moveTo(b[0] - ox, b[1] - oy); c.quadraticCurveTo((b[0] + x) / 2 - ox + bow, (b[1] + y) / 2 - oy, x - ox, y - oy);
    c.lineTo(x + ox, y + oy); c.quadraticCurveTo((b[0] + x) / 2 + ox + bow, (b[1] + y) / 2 + oy, b[0] + ox, b[1] + oy); c.closePath();
    const g = c.createLinearGradient(0, -120, 0, 116); [[0, .86], [.3, .66], [.62, .44], [1, .14]].forEach(s => g.addColorStop(s[0], tone(cloth, s[1]))); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(20,14,12,.55)'; c.lineWidth = 2.4; c.stroke();
    c.strokeStyle = 'rgba(40,28,24,.16)'; c.lineWidth = 1.4; for (let q = -2; q <= 2; q++) { c.beginPath(); c.moveTo(b[0] + ox * q / 3, b[1] + oy * q / 3); c.quadraticCurveTo((b[0] + x) / 2 + ox * q / 3 + bow, (b[1] + y) / 2 + oy * q / 3, x + ox * q / 3, y + oy * q / 3); c.stroke(); }
    if (k < 1) tip = [x, y];
  });
  if (tip) {                                     // 팽팽하게 당긴 끝자락
    const ex = tip[0] - 210 + Math.sin(t * 5) * 60, ey = 520;
    c.fillStyle = tone(cloth, .4); c.beginPath(); c.moveTo(tip[0] - 24, tip[1]); c.lineTo(tip[0] + 24, tip[1]); c.lineTo(ex + 21, ey); c.lineTo(ex - 21, ey); c.fill();
    c.strokeStyle = 'rgba(20,14,12,.5)'; c.lineWidth = 2; c.stroke();
  }
}

const Shots = {
  alley(c, vw, t, u) {
    const g = c.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#0b0b0f'); g.addColorStop(.7, '#1a1718'); g.addColorStop(1, '#0a090b'); c.fillStyle = g; c.fillRect(0, 0, vw, 720);
    c.save(); c.translate(vw / 2 - 640 - u * 46, 0);
    const r = seeded(5);
    for (const [y0, tone, a] of [[70, 20, .5], [170, 13, 1]]) for (let x = -120; x < 1500;) {
      const w = 90 + r() * 170, h = y0 + r() * 150; c.fillStyle = `rgb(${tone},${tone - 1},${tone + 2})`; c.fillRect(x, h, w, 540 - h);
      for (let q = 0; q < 9; q++) if (r() < .16 * (a + .4)) { c.fillStyle = `rgba(232,196,140,${.14 + r() * .3})`; c.fillRect(x + 14 + (q % 3) * 32, h + 26 + Math.floor(q / 3) * 58, 17, 25); }
      x += w + (a === 1 && r() < .3 ? 46 : 0);
    }
    c.strokeStyle = 'rgba(4,4,5,.9)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-100, 120 + i * 13); c.quadraticCurveTo(420, 240 + i * 9, 770, 96 + i * 5); c.quadraticCurveTo(1100, 190, 1500, 110 + i * 10); c.stroke(); }
    // 체육관 입구와 간판
    c.fillStyle = '#100d0e'; c.fillRect(1010, 190, 300, 356);
    const on = Math.sin(t * 31) * Math.sin(t * 7.3) > -.55 ? 1 : .35;
    c.fillStyle = `rgba(150,20,30,${.92 * on})`; c.fillRect(1026, 206, 64, 238); c.fillStyle = `rgba(255,232,200,${on})`; c.font = `700 40px ${SERIF}`; c.textAlign = 'center';
    '복싱체육관'.split('').forEach((s, i) => c.fillText(s, 1058, 252 + i * 44));
    let q = c.createRadialGradient(1058, 330, 10, 1058, 330, 260); q.addColorStop(0, `rgba(190,30,40,${.24 * on})`); q.addColorStop(1, 'rgba(190,30,40,0)'); c.fillStyle = q; c.fillRect(780, 60, 560, 600);
    c.fillStyle = 'rgba(238,198,140,.6)'; c.fillRect(1140, 356, 90, 190); c.fillStyle = '#0d0b0c'; c.fillRect(1183, 356, 4, 190); c.fillRect(1140, 430, 90, 4);
    // 젖은 바닥
    q = c.createLinearGradient(0, 540, 0, 720); q.addColorStop(0, '#211c1c'); q.addColorStop(1, '#09080a'); c.fillStyle = q; c.fillRect(-200, 544, 1800, 200);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [x, w, col, a] of [[640, 90, '244,204,146', .3], [1058, 50, '180,26,36', .34 * on], [1186, 60, '238,198,140', .22]]) for (let i = 0; i < 13; i++) {
      const y = 552 + i * 13, ww = w * (.5 + .5 * Math.abs(Math.sin(i * 2.3 + t * 2.4))); c.fillStyle = `rgba(${col},${a * (1 - i / 14)})`; c.beginPath(); c.ellipse(x + Math.sin(i * 1.7 + t * 3) * 7, y, ww, 3.4, 0, 0, TAU); c.fill(); }
    c.restore();
    // 가로등
    c.fillStyle = '#080708'; c.fillRect(556, 130, 9, 420); c.fillRect(556, 126, 96, 7); c.fillRect(626, 130, 40, 9);
    c.save(); c.globalCompositeOperation = 'lighter'; q = c.createLinearGradient(0, 138, 0, 580); q.addColorStop(0, 'rgba(255,220,164,.5)'); q.addColorStop(1, 'rgba(255,214,156,.05)'); c.fillStyle = q; c.beginPath(); c.moveTo(630, 139); c.lineTo(662, 139); c.lineTo(860, 580); c.lineTo(430, 580); c.fill(); c.restore();
    const x = 180 + t * 118, lit = Math.max(0, 1 - Math.abs(x - 645) / 260), J = solve(samplePose('walk', t));
    c.save(); c.globalAlpha = .26; c.translate(0, 1210); c.scale(1, -1); Rig.draw(c, x, 608, 1, .98, J, HOODIE, { dark: .6, rim: .3 }); c.restore();
    Rig.draw(c, x, 604, 1, .98, J, HOODIE, { dark: .62 - lit * .4, rim: .35 + lit * .6, rimX: x < 645 ? -2.2 : 2.2, rimY: 2 });
    c.restore();
    const s = seeded(9); c.lineCap = 'butt';
    for (let i = 0; i < 190; i++) { const z = .4 + s() * .9, xx = (s() * (vw + 300) - t * 130 * z + 9000) % (vw + 300) - 100, yy = (s() * 800 + t * 1250 * z) % 800 - 60; c.strokeStyle = `rgba(214,210,204,${.09 + z * .13})`; c.lineWidth = z * 1.5; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx - 5 * z, yy + 44 * z); c.stroke(); }
  },
  gym(c, vw, t, u) {
    c.fillStyle = '#0c0a0b'; c.fillRect(0, 0, vw, 720);
    c.save(); c.translate(vw / 2, 360); c.scale(1.02 + u * .06, 1.02 + u * .06); c.translate(-640, -360);
    const r = seeded(21);
    for (let y = 0; y < 560; y += 20) for (let x = (y / 20 % 2) * 26 - 160; x < 1480; x += 52) { c.fillStyle = `rgba(150,112,88,${.04 + r() * .05})`; c.fillRect(x, y, 50, 18); }
    c.fillStyle = '#d8ceb8'; for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { c.globalAlpha = .5 + r() * .34; c.fillRect(196 + a * 74, 84 + b * 84, 68, 78); } c.globalAlpha = 1;
    let g = c.createLinearGradient(0, 556, 0, 720); g.addColorStop(0, '#2a211d'); g.addColorStop(1, '#0c090a'); c.fillStyle = g; c.fillRect(-160, 556, 1700, 200);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; for (let i = -10; i < 24; i++) { c.beginPath(); c.moveTo(i * 90, 556); c.lineTo(640 + (i * 90 - 640) * 1.7, 730); c.stroke(); }
    c.fillStyle = 'rgba(224,212,188,.3)'; c.font = `600 21px ${SERIF}`; c.textAlign = 'left'; c.fillText('쓰러지는 건 괜찮다', 1010, 190); c.fillText('누워 있지만 마라', 1010, 224);
    // 샌드백. 맞는 순간 흔들린다
    const beat = 1.5, ph = t % beat, sw = (ph > .29 ? Math.sin((ph - .29) * 6.2) * .13 * Math.exp(-(ph - .29) * 1.6) : 0);
    c.save(); c.translate(826, -10); c.rotate(-sw); c.strokeStyle = '#6d6259'; c.lineWidth = 4; c.setLineDash([9, 5]); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 212); c.stroke(); c.setLineDash([]);
    smooth(c, [[-44, 208], [0, 200], [44, 208], [48, 300], [50, 470], [40, 498], [0, 504], [-40, 498], [-50, 470], [-48, 300]]); c.fillStyle = cyl(c, toneLUT([116, 26, 30]), 0, 350, -1, 0, 52, .95); c.fill(); c.strokeStyle = EDGE; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(206,192,166,.36)'; c.fillRect(-49, 326, 98, 34); c.restore();
    let an = 'idle', at = 0; if (ph < .52) { an = 'straight'; at = ph + .08; } else if (ph > .95 && ph < 1.31) { an = 'jab'; at = ph - .95; }
    const p = samplePose(an, at); p.hy += Math.sin(t * 5) * 2;
    c.save(); c.scale(1, 1); c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(600, 646, 110, 13, 0, 0, TAU); c.fill(); c.restore();
    Rig.draw(c, 592, 642, 1, 1.22, solve(p), PLAYER_LOOK, { dark: .34, rim: 1, rimX: 2.6, rimY: 2, angry: 1 });
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let a = 0; a < 5; a++) { const x = 196 + a * 74; g = c.createLinearGradient(x, 100, x + 420, 640); g.addColorStop(0, 'rgba(236,222,194,.15)'); g.addColorStop(1, 'rgba(236,222,194,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 84); c.lineTo(x + 68, 84); c.lineTo(x + 540, 660); c.lineTo(x + 400, 660); c.lineTo(x, 330); c.fill(); }
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,240,212,${.12 + r() * .4})`; const s = 1 + r() * 2; c.fillRect(230 + r() * 720 + Math.sin(t * .5 + i) * 16, (r() * 620 + t * (5 + r() * 12)) % 640, s, s); }
    c.restore(); c.restore();
  },
  wrap(c, vw, t, u) {
    const g = c.createRadialGradient(vw * .56, 250, 40, vw / 2, 360, 780); g.addColorStop(0, '#352b27'); g.addColorStop(1, '#070607'); c.fillStyle = g; c.fillRect(0, 0, vw, 720);
    c.save(); c.translate(vw / 2 + 40 - u * 30, 380 + Math.sin(t * 1.6) * 4); c.rotate(-.1 + u * .025); const z = 1.5 + u * .1; c.scale(z, z); drawWrapHand(c, clamp((t - .25) / 3.5, 0, 1), t); c.restore();
  },
  corridor(c, vw, t, u) {
    c.fillStyle = '#050405'; c.fillRect(0, 0, vw, 720);
    c.save(); c.translate(vw / 2, 330); const z = 1 + u * .42; c.scale(z, z);
    const W = 760, H = 460, n = 9, at = k => .13 + .87 * Math.pow(k / n, 2.1);
    for (let k = n; k > 0; k--) {
      const a = at(k), b = at(k - 1), L = 1 - (k / n) * .86;
      const q = (x1, y1, x2, y2, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x1 * W * a, y1 * H * a); c.lineTo(x2 * W * a, y2 * H * a); c.lineTo(x2 * W * b, y2 * H * b); c.lineTo(x1 * W * b, y1 * H * b); c.fill(); };
      const s = v => `rgb(${v * L + 6 | 0},${v * L * .86 + 5 | 0},${v * L * .72 + 6 | 0})`;
      q(-1, -1, 1, -1, s(46)); q(-1, 1, 1, 1, s(168)); q(-1, -1, -1, 1, s(k % 2 ? 78 : 92)); q(1, -1, 1, 1, s(k % 2 ? 70 : 84));
    }
    const d = at(0); c.fillStyle = '#fff3da'; c.fillRect(-W * d, -H * d, W * d * 2, H * d * 2);
    c.globalCompositeOperation = 'lighter'; let g = c.createRadialGradient(0, 0, 20, 0, 0, 470); g.addColorStop(0, 'rgba(255,232,192,.75)'); g.addColorStop(.3, 'rgba(255,220,170,.24)'); g.addColorStop(1, 'rgba(255,214,160,0)'); c.fillStyle = g; c.fillRect(-500, -500, 1000, 1000); c.globalCompositeOperation = 'source-over';
    // 가운을 입은 뒷모습
    const s = 1.12 - u * .32, w = t * 5.6, bob = Math.abs(Math.sin(w)) * 5; c.translate(Math.sin(w) * 3, 40 + (1 - s) * 60 - bob); c.scale(s, s);
    const leg = (x, k) => { const L = Math.sin(w + k) * 9; limb(c, [x, 118], [x + 1, 226 + L], [[0, 21, 21], [.5, 15, 15], [1, 11, 11]], toneLUT([20, 17, 18]), .6); c.fillStyle = '#080607'; c.beginPath(); c.ellipse(x, 231 + L, 15, 7, 0, 0, TAU); c.fill(); };
    c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.moveTo(-34, 230 + bob); c.lineTo(34, 230 + bob); c.lineTo(120, 420); c.lineTo(-120, 420); c.fill();
    leg(-23, 0); leg(23, Math.PI);
    const robe = [[-30, -128], [0, -138], [30, -128], [70, -106], [88, -40], [96, 34], [74, 50], [66, 14], [72, 140], [0, 152], [-72, 140], [-66, 14], [-74, 50], [-96, 34], [-88, -40], [-70, -106]];
    smooth(c, robe); g = c.createLinearGradient(-95, 0, 95, 0); g.addColorStop(0, '#5c1218'); g.addColorStop(.22, '#1d090c'); g.addColorStop(.78, '#1a080b'); g.addColorStop(1, '#5c1218'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,226,180,.85)'; c.lineWidth = 2.4; c.stroke();
    smooth(c, [[-30, -122], [-37, -168], [-22, -200], [0, -207], [22, -200], [37, -168], [30, -122], [0, -112]]); c.fillStyle = '#17080b'; c.fill(); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 3; for (const x of [-34, -6, 30]) { c.beginPath(); c.moveTo(x, -70); c.quadraticCurveTo(x + 7 + Math.sin(w) * 5, 40, x * 1.5, 138); c.stroke(); }
    c.fillStyle = 'rgba(224,206,174,.62)'; c.font = `700 25px ${SERIF}`; c.textAlign = 'center'; c.fillText('도 전 자', 0, -42);
    c.restore();
  },
  ring(c, vw, t, u) {
    c.fillStyle = '#030203'; c.fillRect(0, 0, vw, 720);
    const n = clamp(Math.floor((t - .3) / .34) + 1, 0, 5), dim = n / 5, title = step01(t, 2.7, 3.5);
    c.save(); c.translate(vw / 2, 0); const z = 1.03 + u * .05; c.scale(z, z); c.translate(-640, -14);
    if (n) { Scene.draw(c, 2, t, 0, dim); c.fillStyle = `rgba(3,2,4,${.8 - dim * .64})`; c.fillRect(-500, -100, 2300, 900); }
    for (const [x, d, L] of [[400, 1, PLAYER_LOOK], [880, -1, FOES[5].look]]) { const p = samplePose('stand', t); if (n) Rig.draw(c, x, GROUND, d, SC, solve(p), L, { dark: .96 - dim * .5, rim: dim, angry: 1 }); }
    Scene.lights(c, t, 1.25, n); c.restore();
    if (title > 0) {
      c.fillStyle = `rgba(4,3,5,${title * .62})`; c.fillRect(0, 0, vw, 720); c.globalAlpha = title; c.textAlign = 'center'; c.fillStyle = '#efe4cb'; c.font = `700 92px ${SERIF}`; spaced(c, '어나더 파이터', vw / 2, 372, 10 + (1 - title) * 26);
      c.fillStyle = '#9c161e'; c.fillRect(vw / 2 - 190 * title, 414, 380 * title, 3); c.globalAlpha = 1;
    }
  },
  belt(c, vw, t, u) {
    c.save(); c.translate(vw / 2, 0); const z = 1.14 - u * .1; c.scale(z, z); c.translate(-640, -(660 - 660 / z)); Scene.hype = .9;
    Scene.draw(c, 2, t, 0, 1.2); shadow(c, 640, GROUND, 1); Rig.draw(c, 640, GROUND, 1, SC, solve(samplePose('win', t)), myLook(), { rim: 1, reflect: .16 });
    const bx = 641, by = GROUND - SC * 158; c.save(); c.translate(bx, by); c.rotate(-.05);
    const g = c.createLinearGradient(-20, -26, 20, 28); g.addColorStop(0, '#f3dfac'); g.addColorStop(.5, '#a07c3c'); g.addColorStop(1, '#4a3517'); c.fillStyle = '#171214'; c.fillRect(-35, -11, 70, 22); c.fillStyle = g; c.beginPath(); c.ellipse(4, 0, 23, 20, 0, 0, TAU); c.fill(); c.strokeStyle = '#2a1d0c'; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.ellipse(4, 0, 15, 12.5, 0, 0, TAU); c.stroke(); c.fillStyle = '#6d1118'; c.beginPath(); c.ellipse(4, 0, 6, 6, 0, 0, TAU); c.fill(); c.restore();
    Scene.lights(c, t, 1.1); const r = seeded(33);
    for (let i = 0; i < 120; i++) { const x = r() * 1500 - 110, y = (r() * 800 + t * (50 + r() * 70)) % 800 - 40, a = t * (1 + r() * 3) + i; c.save(); c.translate(x + Math.sin(a * .7) * 18, y); c.rotate(a); c.scale(1, Math.cos(a * 1.7)); c.fillStyle = i % 5 ? 'rgba(232,220,196,.75)' : 'rgba(156,22,30,.85)'; c.fillRect(-4, -6, 8, 12); c.restore(); }
    c.restore();
  },
  night(c, vw, t, u) { Shots.corridor(c, vw, t, u * .5); c.fillStyle = 'rgba(4,3,5,.25)'; c.fillRect(0, 0, vw, 720); }
};

function spaced(c, s, x, y, gap) {
  const w = [...s].map(k => c.measureText(k).width), tot = w.reduce((a, b) => a + b + gap, -gap); let p = x - tot / 2; const al = c.textAlign; c.textAlign = 'left';
  [...s].forEach((k, i) => { c.fillText(k, p, y); p += w[i] + gap; }); c.textAlign = al;
}
function shadow(c, x, y, a) { c.save(); c.translate(x, y + 3); c.scale(1, .12); const g = c.createRadialGradient(0, 0, 10, 0, 0, 125); g.addColorStop(0, `rgba(0,0,0,${.72 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-130, -130, 260, 260); c.restore(); }

const REELS = {
  intro: [
    { shot: 'alley', dur: 6.6, cap: [[.9, 3, '막차가 끊긴 시간.'], [3.5, 6.2, '3년 만에 돌아온 동네였다.']], cue: () => { Snd.wet(.13); [45, 52, 57, 60].forEach((n, i) => Snd.piano(n, .1, .6 + i * 1.3)); } },
    { shot: 'gym', dur: 5.4, cap: [[.6, 4.9, '체육관은 아직 그 자리에 있었다.']], cue: () => { Snd.wet(.025); [41, 48, 56].forEach((n, i) => Snd.piano(n, .1, .3 + i * 1.5)); for (let i = 0; i < 4; i++) setTimeout(() => Cut.on && Cut.name === 'gym' && Snd.hit(.7), 130 + i * 1500); } },
    { shot: 'wrap', dur: 4.8, cap: [[.6, 4.3, '머리보다 손이 먼저 기억했다.']], cue: () => { Snd.wet(0); for (let i = 0; i < 9; i++) Snd.hiss('bandpass', 1500, 2600, .22, .05, false, .3 + i * .38); [43, 50, 58].forEach((n, i) => Snd.piano(n, .1, .2 + i * 1.4)); } },
    { shot: 'corridor', dur: 4.6, cap: [[.5, 4.1, '이번엔 끝까지 서 있기로 했다.']], cue: () => { Snd.room(.5); for (let i = 0; i < 8; i++) Snd.tone('sine', 74, 40, .13, .3, true, i * .56); } },
    { shot: 'ring', dur: 6, cap: [], cue: () => { for (let i = 0; i < 5; i++) setTimeout(() => Cut.on && Cut.name === 'ring' && Snd.lamp(), 300 + i * 340); [33, 45, 52, 57].forEach(n => Snd.piano(n, .13, 2.7)); Snd.room(1); } }
  ],
  ending: [
    { shot: 'belt', dur: 7.4, cap: [[.8, 3.6, '서른한 번의 승리가 멈춘 밤.'], [4, 7, '벨트는 생각보다 무거웠다.']], cue: () => { Snd.room(1.6); [45, 52, 57, 61, 64].forEach((n, i) => Snd.piano(n, .12, .3 + i * .8)); } },
    { shot: 'night', dur: 5.4, cap: [[.6, 5, '그리고 문밖에는 벌써 다음 상대가 서 있다.']], cue: () => { Snd.room(.2); [41, 48, 57].forEach((n, i) => Snd.piano(n, .11, .3 + i * 1.1)); } }
  ]
};

const Cut = {
  on: false, reel: null, i: 0, t: 0, done: null, name: '',
  play(id, done) { this.reel = REELS[id]; this.i = 0; this.t = 0; this.done = done; this.on = true; this.name = this.reel[0].shot; this.reel[0].cue(); },
  skip() { if (!this.on) return; this.on = false; Snd.wet(0); Snd.room(0); const d = this.done; this.done = null; if (d) d(); },
  step(dt) { this.t += dt; if (this.t >= this.reel[this.i].dur) { this.i++; this.t = 0; if (this.i >= this.reel.length) { this.skip(); return; } this.name = this.reel[this.i].shot; this.reel[this.i].cue(); } },
  draw(c, vw) {
    const s = this.reel[this.i], t = this.t; c.save(); Shots[s.shot](c, vw, t, t / s.dur); c.restore();
    c.fillStyle = '#000'; c.fillRect(0, 0, vw, 62); c.fillRect(0, 658, vw, 62);
    const f = 1 - Math.min(step01(t, 0, .5), 1 - step01(t, s.dur - .45, s.dur)); if (f > 0) { c.fillStyle = `rgba(0,0,0,${f})`; c.fillRect(0, 0, vw, 720); }
    for (const [a, b, str] of s.cap) { const k = Math.min(step01(t, a, a + .5), 1 - step01(t, b - .4, b)); if (k > 0) { c.globalAlpha = k; c.textAlign = 'center'; c.font = `500 25px ${SERIF}`; c.fillStyle = '#ece0c6'; spaced(c, str, vw / 2, 698, 1.5); c.globalAlpha = 1; } }
  }
};

/* 어퍼컷 컷신: 주먹 → 턱 → 떠오름 */
const Upper = {
  on: false, t: 0, D: 1.75,
  play(f, o, big, done) { Object.assign(this, { on: true, t: 0, f, o, big, done, hitDone: false, D: big ? 2.05 : 1.6, drops: [] });
    const r = seeded(17); for (let i = 0; i < 70; i++) this.drops.push([r() * 2.3 - 2.2, 200 + r() * 1100, 2 + r() * 9, r()]); Snd.hiss('bandpass', 260, 2400, .42, .5, true); },
  step(dt) { this.t += dt; if (!this.hitDone && this.t > .42) { this.hitDone = true; Snd.upper(); Snd.cheer(this.big ? 2 : 1.4); } if (this.t >= this.D) { this.on = false; const d = this.done; this.done = null; d && d(); } },
  draw(c, vw) {
    const { t, f, o } = this, dir = f.dir, calm = Save.d.calm;
    c.save(); if (dir < 0) { c.translate(vw, 0); c.scale(-1, 1); }
    if (t < .36) {                                // 1. 솟는 주먹
      const u = t / .36; c.fillStyle = '#0a0607'; c.fillRect(0, 0, vw, 720);
      const g = c.createRadialGradient(vw * .55, 300, 30, vw * .55, 300, 700); g.addColorStop(0, '#6d1118'); g.addColorStop(1, 'rgba(10,6,7,0)'); c.fillStyle = g; c.fillRect(0, 0, vw, 720);
      const r = seeded(Math.floor(t * 40) + 3); for (let i = 0; i < 46; i++) FX.cut(c, r() * vw, 780, -Math.PI / 2 + .16, r() * 200, 300 + r() * 620, 2 + r() * 9, i % 4 ? 'rgba(240,228,204,.32)' : 'rgba(8,5,6,.8)');
      c.save(); c.translate(vw * .40 + u * 130, 800 - EASE.out(u) * 390); c.rotate(-1.32); const z = 8.6 + u * 1.4; c.scale(z, z); const sk = { ...f.look };
      limb(c, [-74, 6], [-12, 0], [[0, 15, 14], [.4, 14, 13], [1, 9, 9]], toneLUT(sk.skin), 1); drawGlove(c, 0, 0, 0, sk, 1); c.restore();
    } else if (t < .92) {                         // 2. 턱
      const u = (t - .36) / .56, h = step01(t, .36, .42), k = Math.max(0, t - .42), inv = !calm && t > .415 && t < .475;
      c.fillStyle = inv ? '#efe3c9' : '#0b0708'; c.fillRect(0, 0, vw, 720);
      const cx = vw * .53, cy = 440; if (!inv) { const g = c.createRadialGradient(cx, 380, 20, cx, 380, 760); g.addColorStop(0, `rgba(150,24,32,${.75 - u * .3})`); g.addColorStop(1, 'rgba(12,7,8,0)'); c.fillStyle = g; c.fillRect(0, 0, vw, 720); }
      speedLines(c, vw, cx, cy, Math.floor(t * 30), 46, inv ? 'rgba(10,6,7,.92)' : 'rgba(240,228,204,.3)');
      const sh = calm ? 0 : Math.exp(-k * 9) * 26 * (t > .42); c.translate(Math.sin(t * 190) * sh, Math.cos(t * 160) * sh);
      const lift = 1 - Math.exp(-k * 5);
      c.save(); c.translate(cx + 60 + lift * 74, 270 - lift * 96); c.rotate(h * .16 + lift * .62); c.scale(-7.4, 7.4);
      if (inv) c.filter = 'brightness(0)'; limb(c, [-14, 66], [-7, 14], [[0, 23, 20], [.5, 17, 17], [1, 15, 15]], toneLUT(o.look.skin), .7); drawHead(c, o.look, { closed: k > 0, open: lift * 5, bruise: .5 }); c.restore();
      c.save(); c.translate(cx - 92 + h * 30 + lift * 24, 760 - h * 150 - lift * 92); c.rotate(-1.24); c.scale(8.2, 8.2);
      limb(c, [-74, 6], [-12, 0], [[0, 15, 14], [.4, 14, 13], [1, 9, 9]], toneLUT(f.look.skin), 1); drawGlove(c, 0, 0, 0, f.look, 1); c.restore();
      if (k > 0 && !inv) for (const [a, v, r, q] of this.drops) { const d = v * (1 - Math.exp(-k * 3.4)) * 1.1, x = cx + 40 + Math.cos(a) * d, y = 420 + Math.sin(a) * d + k * k * 260; c.fillStyle = `rgba(255,244,224,${.35 + q * .6})`; c.beginPath(); c.ellipse(x, y, r * 1.7, r * .72, a, 0, TAU); c.fill(); }
    } else {                                      // 3. 느린 떠오름
      const k = t - .92, u = k / (this.D - .92), e = EASE.out(u); c.fillStyle = '#080607'; c.fillRect(0, 0, vw, 720); const cx = vw / 2;
      const R = 296 + u * 26, g = c.createRadialGradient(cx + 40, 330, 20, cx + 40, 330, R); g.addColorStop(0, '#f6ead0'); g.addColorStop(.72, '#dccaa6'); g.addColorStop(1, '#a98d68'); c.fillStyle = g; c.beginPath(); c.arc(cx + 40, 330, R, 0, TAU); c.fill();
      c.fillStyle = '#0d0a0b'; c.fillRect(0, 600, vw, 120); c.fillStyle = 'rgba(240,226,198,.35)'; c.fillRect(0, 600, vw, 2);
      const z = 1.12; Rig.draw(c, cx - 58, 604, 1, z, solve(samplePose('finalUpper', .6 + e * .13)), f.look, { dark: .4, rim: .9, rimX: -2.4, rimY: 1.4 });
      const p = this.big ? mixPose(samplePose('hitUpper', .07), samplePose('fall', .36), .2 + e * .8) : samplePose('hitUpper', .06 + e * .14); if (this.big) { p.fy += 18; p.by += 20; p.bx += 26; }
      Rig.draw(c, cx + 132 + e * (this.big ? 84 : 30), 604 - (this.big ? Math.sin(Math.min(1, .3 + u * .5) * Math.PI) * 88 : 0), -1, z, solve(p), o.look, { dark: .4, rim: .9, rimX: 2.4, rimY: 1.4, closed: 1, open: 3 });
      for (const [a, v, r, q] of this.drops) { const d = v * (.2 + e * .28), x = cx + 128 + Math.cos(a) * d, y = 262 + Math.sin(a) * d * .8 + u * u * 90; c.fillStyle = q > .5 ? 'rgba(250,240,218,.85)' : 'rgba(70,50,42,.55)'; c.beginPath(); c.arc(x, y, r * .5, 0, TAU); c.fill(); }
      if (u > .86) { c.fillStyle = `rgba(6,4,5,${(u - .86) / .14})`; c.fillRect(0, 0, vw, 720); }
    }
    c.restore(); c.fillStyle = '#000'; const b = 66 * step01(t, 0, .1); c.fillRect(0, 0, vw, b); c.fillRect(0, 720 - b, vw, b);
  }
};
