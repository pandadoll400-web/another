const Save = {
  key: 'lastround.v1',           // 예전 이름 그대로 둬야 기존 저장이 이어진다
  fresh: () => ({ money: 0, st: { pow: 0, spd: 0, hp: 0, sta: 0 }, skills: [], equip: [null], stage: 0, champion: false, streak: 0, best: 0, wins: 0, losses: 0, kos: 0, intro: false, taught: false, kicks: false, moves: false, trophy: 0, claimed: [], shards: {}, gloves: ['basic'], glove: 'basic', shopSeen: 0, vs: { w: 0, l: 0 }, gifts: [], dojo: { pow: 0, spd: 0, hp: 0, sta: 0 }, at: 0, sound: true, calm: false }),
  d: null,
  /* 예전 저장이나 계정 저장을 지금 형식에 맞춘다 */
  read(s) {
    const f = this.fresh(); if (!s || typeof s !== 'object') return f;
    const d = { ...f, ...s, st: { ...f.st, ...s.st }, vs: { ...f.vs, ...s.vs }, dojo: { ...f.dojo, ...s.dojo }, gifts: Array.isArray(s.gifts) ? s.gifts : [] };
    if (s.trophy === undefined) d.trophy = d.stage * 30 + Math.max(0, d.wins - d.stage) * 15;   // 트로피가 생기기 전의 승리도 쳐준다
    /* 기술은 하나만 장착한다. 상점에서 팔던 라스트 어퍼는 모두의 궁극기가 되어 값을 돌려준다 */
    const had = d.skills.includes(ULT.id), n = d.shards[ULT.id] || 0; d.skills = d.skills.filter(id => id !== ULT.id); d.shards = { ...d.shards }; delete d.shards[ULT.id]; d.money += had ? 4000 : n * 200;
    d.equip = [(Array.isArray(d.equip) ? d.equip : []).find(id => id && d.skills.includes(id)) || null];
    return d;
  },
  load() {
    this.d = this.fresh();
    try { this.d = this.read(JSON.parse(localStorage.getItem(this.key))); } catch (e) { /* 저장이 막힌 브라우저에서는 이번 판만 유지된다 */ }
  },
  put() { this.d.at = Date.now(); if (typeof NET !== 'undefined') NET.mark(); try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) { } },
  wipe() { const { sound, calm, gifts } = this.d; this.d = { ...this.fresh(), sound, calm, gifts, intro: true }; this.put(); }
};
Save.load();
