/* 경기장. 바뀌지 않는 부분은 미리 그려 두고 조명과 관중만 움직인다. */
const SERIF = '"HCR Batang","함초롬바탕","Noto Serif KR","Nanum Myeongjo","AppleMyungjo",Batang,serif';
const SANS = '"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

const Scene = {
  cache: {}, grain: null, vig: null, flashes: [], dust: [], hype: .2,
  venue(i) {
    if (this.cache[i]) return this.cache[i];
    const r = seeded(77 + i * 131), v = { rows: [] };
    const back = makeCanvas(2000, 620), b = back.getContext('2d');
    const g = b.createLinearGradient(0, 0, 0, 620);
    g.addColorStop(0, '#060507'); g.addColorStop(.55, i === 0 ? '#1d1715' : '#120e10'); g.addColorStop(1, '#070607');
    b.fillStyle = g; b.fillRect(0, 0, 2000, 620);
    if (i === 0) {                               // 동네 체육관: 벽돌, 창, 현수막
      for (let y = 60; y < 470; y += 17) for (let x = (y / 17 % 2) * 22 - 22; x < 2000; x += 44) {
        b.fillStyle = `rgba(${120 + r() * 40},${88 + r() * 20},${70 + r() * 16},${.05 + r() * .07})`; b.fillRect(x, y, 42, 15);
      }
      for (const x of [330, 860, 1390]) {
        b.fillStyle = '#0a090b'; b.fillRect(x - 6, 74, 252, 172);
        for (let a = 0; a < 4; a++) for (let d = 0; d < 2; d++) { b.fillStyle = `rgba(176,170,156,${.1 + r() * .1})`; b.fillRect(x + a * 61, 80 + d * 82, 56, 76); }
      }
      b.fillStyle = 'rgba(112,18,26,.55)'; b.fillRect(640, 270, 720, 52);
      b.fillStyle = 'rgba(224,212,188,.5)'; b.font = `600 27px ${SERIF}`; b.textAlign = 'center'; b.fillText('제 8 회   구 민 아 마 추 어   복 싱 의   밤', 1000, 306);
    } else {
      for (let x = 0; x < 2000; x += 125) {      // 상층 관중석 난간
        b.fillStyle = 'rgba(210,190,160,.05)'; b.fillRect(x, 0, 3, 420);
      }
      for (let y = 190; y < 350; y += 40) { b.fillStyle = 'rgba(210,190,160,.06)'; b.fillRect(0, y, 2000, 2);
        for (let x = 0; x < 2000; x += 11 + r() * 17) { b.fillStyle = `rgba(96,80,68,${r() < .16 ? 0 : .05 + r() * .13})`; b.beginPath(); b.arc(x, y - 13 + r() * 9, 4.4 + r() * 1.8, 0, TAU); b.fill(); b.fillRect(x - 7, y - 5, 14, 13); } }
      if (i === 2) for (const x of [420, 1330]) { b.fillStyle = 'rgba(224,212,188,.07)'; b.fillRect(x, 50, 250, 116); b.strokeStyle = 'rgba(224,212,188,.2)'; b.strokeRect(x, 50, 250, 116);
        b.fillStyle = 'rgba(224,212,188,.45)'; b.font = `600 30px ${SERIF}`; b.textAlign = 'center'; b.fillText('타이틀전', x + 125, 118); }
    }
    v.back = back;
    const dens = [54, 40, 34][i];
    for (let k = 0; k < 3; k++) {
      const c = makeCanvas(2000, 220), q = c.getContext('2d'), s = 1 + k * .34;
      for (let x = -20; x < 2020; x += dens * s * (.7 + r() * .65)) {
        if (i === 0 && r() < .35) continue;
        const y = 78 - k * 6 + r() * 22, w = 17 * s, L = [50, 36, 20][k], tone = `rgb(${L + r() * 9 | 0},${L * .82 + r() * 6 | 0},${L * .8 + r() * 6 | 0})`;
        q.fillStyle = tone;
        q.beginPath(); q.ellipse(x, y, w * .62, w * .8, r() * .3 - .15, 0, TAU); q.fill();
        q.beginPath(); q.moveTo(x - w * 1.5, 220); q.quadraticCurveTo(x - w * 1.5, y + w * 1.1, x - w * .35, y + w * .75); q.lineTo(x + w * .35, y + w * .75); q.quadraticCurveTo(x + w * 1.5, y + w * 1.1, x + w * 1.5, 220); q.fill();
        if (r() < .13) { q.lineWidth = w * .5; q.lineCap = 'round'; q.strokeStyle = tone; const d = r() < .5 ? -1 : 1; q.beginPath(); q.moveTo(x + d * w, y + w * 1.4); q.lineTo(x + d * w * 1.5, y - w * .4); q.lineTo(x + d * w * 1.1, y - w * 1.9); q.stroke(); }
        q.strokeStyle = `rgba(255,226,186,${.3 - k * .06})`; q.lineWidth = 1.5; q.beginPath(); q.arc(x, y, w * .68, -2.5, -.7); q.stroke();
      }
      v.rows.push(c);
    }
    const mat = makeCanvas(2000, 260), m = mat.getContext('2d');
    const mg = m.createLinearGradient(0, 0, 0, 260);
    mg.addColorStop(0, '#4c443d'); mg.addColorStop(.35, '#6e6358'); mg.addColorStop(1, '#241f1e');
    m.fillStyle = mg; m.fillRect(0, 0, 2000, 260);
    for (let n = 0; n < 1500; n++) { m.fillStyle = r() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,240,215,.035)'; m.fillRect(r() * 2000, r() * 260, 10 + r() * 70, 1 + r() * 2); }
    m.save(); m.translate(1000, 128); m.scale(1, .26); m.strokeStyle = 'rgba(120,20,28,.5)'; m.lineWidth = 16; m.beginPath(); m.arc(0, 0, 250, 0, TAU); m.stroke();
    m.fillStyle = 'rgba(120,20,28,.42)'; m.font = `700 150px ${SERIF}`; m.textAlign = 'center'; m.fillText('拳', 0, 54); m.restore();
    for (let n = 0; n < 26; n++) { m.fillStyle = `rgba(20,12,12,${.04 + r() * .09})`; m.beginPath(); m.ellipse(r() * 2000, 30 + r() * 200, 10 + r() * 44, 3 + r() * 7, 0, 0, TAU); m.fill(); }
    v.mat = mat;
    return this.cache[i] = v;
  },
  rope(c, y, col, w, x0, x1, sag) {
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = w + 2; c.beginPath(); c.moveTo(x0, y + 2); c.quadraticCurveTo((x0 + x1) / 2, y + sag + 2, x1, y); c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + sag, x1, y); c.stroke();
    c.strokeStyle = 'rgba(255,240,214,.3)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, y - w * .3); c.quadraticCurveTo((x0 + x1) / 2, y + sag - w * .3, x1, y - w * .3); c.stroke();
  },
  /* px: 카메라 중심의 이동량. 층마다 다르게 밀어 깊이를 만든다 */
  draw(c, vi, t, px, dim = 1) {
    const v = this.venue(vi);
    c.drawImage(v.back, -360 + px * .55, -90);
    this.hype += (.2 - this.hype) * .012;
    for (let k = 0; k < 3; k++) {
      const h = this.hype * (5 + k * 3), y = 252 + k * 46 + Math.sin(t * (2.1 + k * .7) + k * 2) * (1.2 + h * .5) - Math.abs(Math.sin(t * 6 + k)) * h;
      c.drawImage(v.rows[k], -360 + px * (.42 - k * .1), y);
      if (k < 2) { c.fillStyle = 'rgba(8,6,8,.24)'; c.fillRect(-500, 252, 2300, 300); }
    }
    for (const f of this.flashes) {              // 관중석 플래시
      const a = f.l / f.m, g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, 46 * a + 6);
      g.addColorStop(0, `rgba(255,250,236,${a})`); g.addColorStop(.2, `rgba(255,240,214,${a * .4})`); g.addColorStop(1, 'rgba(255,240,214,0)');
      c.fillStyle = g; c.fillRect(f.x - 55, f.y - 55, 110, 110);
    }
    c.globalAlpha = 1; c.drawImage(this.ringLayer(vi), -500, 290);
    if (dim !== 1) { c.fillStyle = dim < 1 ? `rgba(4,3,5,${(1 - dim) * .3})` : 'rgba(255,226,186,.03)'; c.fillRect(-500, 512, 2300, 260); }
  },
  ringLayer(vi) {
    const v = this.venue(vi); if (v.ring) return v.ring;
    const k = v.ring = makeCanvas(2300, 480), c = k.getContext('2d'), dim = 1; c.translate(500, -290);
    c.fillStyle = '#0c0a0b'; c.fillRect(-500, 494, 2300, 40);
    c.drawImage(v.mat, -360, 512);
    c.fillStyle = 'rgba(255,236,204,.24)'; c.fillRect(-500, 512, 2300, 2);
    c.lineCap = 'butt';
    for (const x of [18, 1262]) {
      const g = c.createLinearGradient(x - 11, 0, x + 11, 0); g.addColorStop(0, '#0d0b0c'); g.addColorStop(.45, '#6a5f55'); g.addColorStop(1, '#151214');
      c.fillStyle = g; c.fillRect(x - 9, 296, 18, 232); c.fillStyle = x < 640 ? '#7c151e' : '#b9ad97'; c.fillRect(x - 15, 312, 30, 178);
      c.fillStyle = 'rgba(0,0,0,.36)'; c.fillRect(x + 3, 312, 12, 178);
    }
    this.rope(c, 330, '#b9ad97', 6, -420, 1700, 5); this.rope(c, 392, '#7c151e', 6, -420, 1700, 7); this.rope(c, 454, '#b9ad97', 6, -420, 1700, 5);
    // 조명 웅덩이
    c.save(); c.globalCompositeOperation = 'lighter'; c.translate(640, 632); c.scale(1, .2);
    let g = c.createRadialGradient(0, 0, 30, 0, 0, 700); g.addColorStop(0, `rgba(255,222,176,${.32 * dim})`); g.addColorStop(.55, `rgba(255,210,160,${.1 * dim})`); g.addColorStop(1, 'rgba(255,210,160,0)');
    c.fillStyle = g; c.fillRect(-720, -720, 1440, 1440); c.restore();
    return k;
  },
  beams: {},
  beam(n) {                                      // 반 크기로 구워 두는 조명 줄기
    if (this.beams[n]) return this.beams[n];
    const k = this.beams[n] = makeCanvas(800, 390), c = k.getContext('2d'), dim = 1; c.scale(.5, .5); c.translate(160, 130); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const x = 640 + (i - 2) * 236, tx = 640 + (i - 2) * 118;
      const g = c.createLinearGradient(x, -120, tx, 620);
      g.addColorStop(0, `rgba(255,228,188,${.17 * dim})`); g.addColorStop(.5, `rgba(255,218,172,${.05 * dim})`); g.addColorStop(1, 'rgba(255,214,166,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - 26, -120); c.lineTo(x + 26, -120); c.lineTo(tx + 200, 640); c.lineTo(tx - 200, 640); c.fill();
    }
    return k;
  },
  lights(c, t, dim = 1, n = 5) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, dim);
    if (n) c.drawImage(this.beam(n), -160 + Math.sin(t * .23) * 9, -130, 1600, 780);
    c.fillStyle = '#ffe6bd';
    for (const d of this.dust) { c.globalAlpha = d.a * dim * (.5 + .5 * Math.sin(t * d.s + d.p)); c.fillRect(d.x, d.y, d.r, d.r); }
    c.restore();
  },
  front(c, px) {
    c.lineCap = 'butt';
    c.strokeStyle = 'rgba(5,4,5,.9)'; c.lineWidth = 17; c.beginPath(); c.moveTo(-600, 704); c.quadraticCurveTo(640 - px * .3, 714, 1900, 704); c.stroke();
    c.strokeStyle = 'rgba(255,226,186,.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-600, 696); c.quadraticCurveTo(640 - px * .3, 706, 1900, 696); c.stroke();
  },
  step(dt) {
    while (this.dust.length < 70) this.dust.push({ x: Math.random() * 1500 - 110, y: Math.random() * 620, r: .8 + Math.random() * 1.8, a: .14 + Math.random() * .4, s: .4 + Math.random(), p: Math.random() * 9, v: 4 + Math.random() * 9 });
    for (const d of this.dust) { d.y += d.v * dt; d.x += Math.sin(d.p + d.y * .02) * 6 * dt; if (d.y > 630) d.y = -10; }
    if (Math.random() < dt * (.1 + this.hype * 5)) this.bulb();
    for (const f of this.flashes) f.l -= dt; this.flashes = this.flashes.filter(f => f.l > 0);
  },
  bulb() { if (typeof Save !== 'undefined' && Save.d.calm) return; const m = .16 + Math.random() * .12; this.flashes.push({ x: Math.random() * 1500 - 110, y: 270 + Math.random() * 150, l: m, m }); },
  post(c, w, h, k = 1) {                         // 비네트와 필름 입자. 화면 좌표
    if (!this.vig || this.vig.width !== Math.ceil(w / 4)) { this.vig = makeCanvas(Math.ceil(w / 4), Math.ceil(h / 4)); const q = this.vig.getContext('2d'), W = this.vig.width, H = this.vig.height;
      const g = q.createRadialGradient(W / 2, H * .5, H * .4, W / 2, H * .5, W * .64); g.addColorStop(0, 'rgba(4,3,5,0)'); g.addColorStop(1, 'rgba(4,3,5,.82)'); q.fillStyle = g; q.fillRect(0, 0, W, H); }
    c.globalAlpha = k; c.drawImage(this.vig, 0, 0, w, h); c.globalAlpha = 1;
  }
};

/* 필름 입자는 화면 위의 별도 층. 캔버스를 다시 칠하지 않아 가볍다 */
(() => {
  const g = makeCanvas(256, 256), q = g.getContext('2d'), d = q.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 17; }
  q.putImageData(d, 0, 0); document.getElementById('grain').style.backgroundImage = `url(${g.toDataURL()})`;
})();
