/* 모든 소리는 합성한다. 첫 입력이 있기 전에는 브라우저가 소리를 막으므로 unlock 이 필요하다. */
const Snd = {
  ac: null, out: null, noise: null, crowd: null, rain: null,
  unlock() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const ac = this.ac = new A(), comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    this.out = ac.createGain(); this.out.connect(comp); comp.connect(ac.destination); this.volume();
    const b = this.noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = ac.createBuffer(2, ac.sampleRate * 1.8, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3); }
    this.verb = ac.createConvolver(); this.verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .3; this.verb.connect(vg); vg.connect(this.out);
    this.crowd = this.loop(420, .5, 0); this.crowd2 = this.loop(1150, .8, 0); this.rain = this.loop(3600, .3, 0);
  },
  volume() { if (this.out) this.out.gain.value = Save.d.sound ? .8 : 0; },
  loop(freq, q, g) {
    const s = this.ac.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = .8 + Math.random() * .3;
    const f = this.ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; const v = this.ac.createGain(); v.gain.value = g; s.connect(f); f.connect(v); v.connect(this.out); s.start(); return v;
  },
  env(peak, a, d, t) { const g = this.ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; },
  hiss(type, f0, f1, dur, vol, wet, at = 0) {
    if (!this.ac) return; const t = this.ac.currentTime + at, s = this.ac.createBufferSource(); s.buffer = this.noise;
    const f = this.ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = .8;
    const g = this.env(vol, .002, dur, t); s.connect(f); f.connect(g); g.connect(this.out); if (wet) g.connect(this.verb); s.start(t, Math.random()); s.stop(t + dur + .05);
  },
  tone(type, f0, f1, dur, vol, wet, at = 0, a = .003) {
    if (!this.ac) return; const t = this.ac.currentTime + at, o = this.ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = this.env(vol, a, dur, t); o.connect(g); g.connect(this.out); if (wet) g.connect(this.verb); o.start(t); o.stop(t + a + dur + .05);
  },
  hit(w) { const r = .9 + Math.random() * .2; this.tone('sine', (150 + 30 * w) * r, 42, .1 + w * .16, .5 + w * .4, w > .8); this.hiss('lowpass', 2600 * r, 260, .07 + w * .07, .5 + w * .4, w > .5); this.hiss('highpass', 2600, 1700, .035, .24 + w * .16); },
  upper() { this.tone('sine', 210, 30, .55, 1, true); this.tone('triangle', 96, 26, .8, .5, true); this.hiss('lowpass', 5200, 150, .34, 1, true); },
  block() { this.tone('sine', 118, 60, .08, .4); this.hiss('lowpass', 850, 220, .08, .5); },
  anvil() { for (const [f, v, d, at] of [[1240, .2, .5, 0], [2130, .13, .7, 0], [3370, .08, .45, 0], [1240, .07, .3, .17], [2130, .05, .4, .17]]) this.tone('triangle', f, f * .996, d, v, true, at, .001); this.hiss('highpass', 3200, 1800, .04, .25); this.tone('sine', 150, 60, .09, .35); },
  waist() { this.tone('sine', 92, 44, .12, .55); this.hiss('lowpass', 520, 130, .11, .6); },
  whoosh(w) { this.hiss('bandpass', 500 + w * 200, 1500, .11 + w * .05, .1 + w * .1); },
  bell(n = 1) { for (let i = 0; i < n; i++) for (const [m, v, d] of [[1, .3, 1.8], [2.41, .16, 1.2], [3.93, .1, .7], [5.6, .05, .4]]) this.tone('sine', 640 * m, 636 * m, d, v, true, i * .32); },
  thud() { this.tone('sine', 92, 30, .4, .9, true); this.hiss('lowpass', 480, 90, .3, .7, true); },
  tick() { this.tone('triangle', 190, 170, .1, .3, true); },
  ui() { this.hiss('bandpass', 1900, 1300, .03, .16); this.tone('sine', 220, 190, .05, .08); },
  buy() { this.tone('triangle', 330, 328, .24, .14, true); this.tone('triangle', 495, 493, .4, .13, true, .09); },
  lamp() { this.hiss('lowpass', 1600, 90, .24, .7, true); this.tone('square', 60, 58, .5, .07, true); },
  cheer(v) { if (!this.ac) return; const t = this.ac.currentTime; for (const [g, k] of [[this.crowd, .34], [this.crowd2, .13]]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(k * v, t, .07); g.gain.setTargetAtTime(this.base * k, t + .45 + v * .8, .9); } },
  base: 0,
  room(v) { this.base = v; if (this.ac) { const t = this.ac.currentTime; this.crowd.gain.cancelScheduledValues(t); this.crowd2.gain.cancelScheduledValues(t); this.crowd.gain.setTargetAtTime(v * .34, t, .6); this.crowd2.gain.setTargetAtTime(v * .13, t, .6); } },
  wet(v) { if (this.ac) this.rain.gain.setTargetAtTime(v, this.ac.currentTime, .5); },
  piano(midi, vol = .12, at = 0) { const f = 440 * Math.pow(2, (midi - 69) / 12); this.tone('sine', f, f * .999, 2.8, vol, true, at, .006); this.tone('triangle', f * 2, f * 1.998, 1.3, vol * .22, true, at, .004); }
};
