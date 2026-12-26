/* 펀치, 기술, 상대, 훈련 수치. 밸런스는 여기서만 고친다. */
const SC = 1.22;                 // 선수 확대 비율
const DMG = .47;                 // 전체 피해 배율 (경기 길이)
const FOE_POW = .82;             // 도전기 상대의 힘 보정 (낮을수록 쉽다)
const GROUND = 628;
const RING = { l: 70, r: 1210 };

/* lv: high 얼굴 / body 몸통 / upper 올려치기,  lunge: 치면서 파고드는 거리 */
const MOVES = {
  jab:      { name: '잽',       dmg: [3.6], cost: 5,  range: 300, lv: 'high',  weight: .3,  react: 'hitHigh', lunge: 26 },
  straight: { name: '스트레이트', dmg: [8.4], cost: 11, range: 318, lv: 'high',  weight: .6,  react: 'hitHigh', lunge: 34 },
  hook:     { name: '훅',       dmg: [9.2], cost: 12, range: 256, lv: 'high',  weight: .65, react: 'hitHook', lunge: 44 },
  body:     { name: '바디',     dmg: [7.4], cost: 10, range: 288, lv: 'body',  weight: .55, react: 'hitBody', lunge: 30, drain: 12 },
  upper:    { name: '어퍼컷',   dmg: [13],  cost: 18, range: 232, lv: 'upper', weight: .95, react: 'hitUpper', lunge: 58 },
  lowKick:  { name: '로우킥',   dmg: [6.6], cost: 11, range: 268, lv: 'low',   weight: .55, react: 'hitLow', lunge: 34, limp: 2.4, kick: true },
  highKick: { name: '하이킥',   dmg: [14],  cost: 20, range: 250, lv: 'high',  weight: 1,   react: 'hitHook', lunge: 50, push: 330, kick: true },

  spinKick:        { name: '뒤돌려차기',     dmg: [17], cost: 24, cd: 7, range: 296, lv: 'body', weight: 1.1, react: 'hitBody', lunge: 90, drain: 18, push: 460, kick: true },
  doubleJab:       { name: '더블 잽',        dmg: [4.2, 5], cost: 9,  cd: 2.5, range: 318, lv: 'high', weight: .4, react: 'hitHigh', lunge: 70 },
  counterStraight: { name: '카운터 스트레이트', dmg: [12], cost: 14, cd: 5, range: 330, lv: 'high', weight: .85, react: 'hitHigh', lunge: 60, evade: [.03, .24], forceCounter: true },
  liver:           { name: '리버 블로',      dmg: [12.5], cost: 17, cd: 6, range: 262, lv: 'body', weight: .9, react: 'hitBody', lunge: 60, drain: 42 },
  checkHook:       { name: '체크 훅',        dmg: [10.5], cost: 13, cd: 5, range: 268, lv: 'high', weight: .75, react: 'hitHook', lunge: 0, back: 120, push: 320 },
  dashUpper:       { name: '대시 어퍼컷',    dmg: [16], cost: 22, cd: 7, range: 244, lv: 'upper', weight: 1, react: 'hitUpper', lunge: 240, evade: [.1, .34] },
  dempsey:         { name: '뎀프시 롤',      dmg: [6, 6.5, 7, 10], cost: 34, cd: 11, range: 272, lv: 'high', weight: .7, react: 'hitHook', lunge: 150, evade: [.08, 1.05] },
  guardBreak:      { name: '가드 브레이크',  dmg: [11], cost: 20, cd: 8, range: 290, lv: 'high', weight: 1, react: 'hitHook', lunge: 70, breaks: true },
  anotherRush:     { name: '어나더 러시',    dmg: [5, 9, 16], cost: 28, cd: 10, range: 300, lv: 'high', weight: .85, react: 'hitHook', lunge: 120, push: 200 },
  finalUpper:      { name: '라스트 어퍼',    dmg: [32], cost: 20, cd: 3, range: 262, lv: 'upper', weight: 1.2, react: 'hitUpper', lunge: 130, spirit: 100 }
};

/* 궁극기는 누구나 처음부터 쓴다. 상점에서 고르는 기술과 따로 E에 있다 */
const ULT = { id: 'finalUpper', desc: '기세를 모두 태우는 한 방. 기세가 가득 차야 나간다. 누구나 처음부터 쓸 수 있다.', when: '승부를 걸 때' };
const SKILLS = [
  { id: 'doubleJab',       price: 300,  desc: '두 번째 잽이 한 발 더 깊이 들어간다.', when: '거리를 좁힐 때' },
  { id: 'checkHook',       price: 550,  desc: '물러서며 돌려 친다. 맞은 상대는 멀리 밀려난다.', when: '몰아붙이는 상대에게' },
  { id: 'liver',           price: 800,  desc: '옆구리를 찍는다. 상대 체력보다 숨을 먼저 끊는다.', when: '가드가 단단한 상대에게' },
  { id: 'guardBreak',      price: 1100, desc: '느리지만 막을 수 없다. 가드를 부수고 비틀거리게 한다.', when: '웅크린 상대에게' },
  { id: 'spinKick',        price: 1300, desc: '한 바퀴 돌아 뒤꿈치를 꽂는다. 맞은 상대는 멀리 밀려난다.', when: '거리가 벌어졌을 때' },
  { id: 'counterStraight', price: 1500, desc: '몸을 빼서 흘린 뒤 받아친다. 맞으면 반드시 카운터.', when: '상대가 먼저 뻗을 때' },
  { id: 'dashUpper',       price: 2000, desc: '펀치 밑으로 파고들어 턱을 올린다.', when: '멀리서 단번에' },
  { id: 'dempsey',         price: 2800, desc: '몸을 흔들며 좌우로 네 번. 흔드는 동안 얼굴 공격을 피한다.', when: '끝낼 기회가 왔을 때' }
];

SKILLS.push({ id: 'anotherRush', price: 0, road: true, desc: '잽, 스트레이트, 하이킥이 한 호흡에 이어진다. 살 수 없는 기술.', when: '트로피 진척도의 마지막 보상' });

/* 트로피 진척도. 조각 10개가 모이면 기술을 배우고, 모은 만큼 상점 값도 내려간다 */
const SHARD_NEED = 10;
const ROAD = [
  { at: 30, money: 300 }, { at: 60, shard: 'doubleJab', n: 5 }, { at: 90, shard: 'liver', n: 5 }, { at: 125, shard: 'doubleJab', n: 5 },
  { at: 160, shard: 'spinKick', n: 5 }, { at: 200, skill: 'checkHook' }, { at: 250, shard: 'guardBreak', n: 5 }, { at: 300, money: 1500 },
  { at: 360, shard: 'counterStraight', n: 5 }, { at: 420, shard: 'spinKick', n: 5 }, { at: 500, shard: 'dashUpper', n: 5 }, { at: 580, shard: 'dempsey', n: 5 },
  { at: 670, money: 3000 }, { at: 760, shard: 'dempsey', n: 5 }, { at: 880, skill: 'anotherRush' }
];
const trophyFor = (kind, again, n, ko) => (kind === 'endless' ? 20 + Math.min(20, n * 2) : again ? 15 : 30) + (ko ? 5 : 0);
const skillPrice = (s, have = 0) => Math.round(s.price * (1 - Math.min(have, SHARD_NEED) / SHARD_NEED) / 10) * 10;

const TRAIN = [
  { id: 'pow', name: '힘',     desc: '펀치 피해' },
  { id: 'spd', name: '속도',   desc: '펀치와 발의 빠르기' },
  { id: 'hp',  name: '맷집',   desc: '최대 체력' },
  { id: 'sta', name: '지구력', desc: '스태미나와 회복' }
];
const TRAIN_MAX = 20;
const ENDLESS_AT = 15;           // 이만큼 이겨야 끝없는 도전이 열린다
/* 어드민의 수련장: 때린 방법에 맞는 능력이 오른다. 단계가 높을수록 더 많이 때려야 한다 */
const DOJO = { name: '수련 상대', tag: '가만히 서 있는다', line: '', venue: 0, prize: 0, st: { pow: 0, spd: 0, hp: 0, sta: 0 } };
const dojoStat = m => m === MOVES.jab || m === MOVES.doubleJab ? 'spd' : m.kick ? 'sta' : m.lv === 'body' ? 'hp' : 'pow', dojoNeed = lv => 10 + lv * 2;
const trainCost = lv => 80 + lv * 55 + lv * lv * 8;

const RED = [156, 22, 30], IVORY = [224, 212, 188], INK = [36, 33, 36];
const PLAYER_LOOK = { skin: [210, 156, 122], glove: RED, cuff: IVORY, trunk: INK, trim: RED, boot: [42, 38, 40], hair: [38, 31, 30], bulk: 1.06 };

const FOES = [
  { name: '오복동', tag: '시장통 신인', line: '배운 지 석 달. 겁은 없다.', venue: 0, prize: 500,
    st: { pow: 0, spd: 0, hp: 0, sta: 0 },
    look: { skin: [222, 172, 138], glove: [70, 64, 62], cuff: IVORY, trunk: [118, 108, 96], trim: [52, 46, 44], boot: [70, 62, 56], hair: [52, 38, 30], bulk: 1.14 },
    ai: { react: .4, aggr: .34, guard: .24, weave: .02, counter: .1, dist: 285, adapt: 0, combos: [['jab'], ['straight'], ['jab', 'straight'], ['hook']], skills: [] } },
  { name: '류진서', tag: '아웃복서', line: '열두 경기. 얼굴을 맞은 적이 거의 없다.', venue: 0, prize: 800,
    st: { pow: 1, spd: 4, hp: 1, sta: 3 },
    look: { skin: [198, 146, 112], glove: IVORY, cuff: INK, trunk: IVORY, trim: INK, boot: IVORY, hair: [30, 26, 28], hairStyle: 'long', bulk: .97 },
    ai: { react: .36, aggr: .38, guard: .34, weave: .14, counter: .25, dist: 320, adapt: .2, combos: [['jab'], ['jab', 'jab'], ['doubleJab'], ['jab', 'straight'], ['jab', 'jab', 'straight'], ['lowKick']], skills: ['doubleJab'] } },
  { name: '마태산', tag: '인파이터', line: '물러서는 법을 배우지 않았다.', venue: 1, prize: 1200,
    st: { pow: 4, spd: 2, hp: 5, sta: 4 },
    look: { skin: [150, 100, 74], glove: INK, cuff: RED, trunk: RED, trim: IVORY, boot: INK, hairStyle: 'bald', hair: [26, 22, 22], beard: .75, bulk: 1.24 },
    ai: { react: .32, aggr: .58, guard: .36, weave: .16, counter: .22, dist: 215, adapt: .3, combos: [['body', 'hook'], ['jab', 'body', 'hook'], ['hook', 'upper'], ['body', 'upper'], ['liver'], ['hook', 'hook'], ['lowKick', 'hook']], skills: ['liver'] } },
  { name: '한시우', tag: '카운터 펀처', line: '먼저 치지 않는다. 그래서 무섭다.', venue: 1, prize: 1700,
    st: { pow: 6, spd: 6, hp: 4, sta: 5 },
    look: { skin: [214, 164, 132], glove: [66, 60, 62], cuff: IVORY, trunk: INK, trim: IVORY, boot: IVORY, hair: [86, 78, 74], scar: true, bulk: 1.05 },
    ai: { react: .26, aggr: .42, guard: .46, weave: .34, counter: .7, dist: 290, adapt: .5, combos: [['jab'], ['straight'], ['jab', 'straight'], ['counterStraight'], ['checkHook'], ['jab', 'hook'], ['lowKick']], skills: ['counterStraight', 'checkHook'] } },
  { name: '백도하', tag: '변칙 복서', line: '아무도 그 박자를 따라가지 못했다.', venue: 2, prize: 2400,
    st: { pow: 7, spd: 9, hp: 5, sta: 8 },
    look: { skin: [122, 80, 60], glove: RED, cuff: INK, trunk: IVORY, trim: RED, boot: RED, hair: [24, 20, 21], hairStyle: 'mohawk', band: null, bulk: 1.02 },
    ai: { react: .25, aggr: .64, guard: .34, weave: .46, counter: .42, dist: 250, adapt: .55, combos: [['upper'], ['jab', 'upper'], ['hook', 'body', 'hook'], ['dashUpper'], ['body', 'jab', 'straight'], ['dempsey'], ['highKick'], ['jab', 'lowKick'], ['spinKick']], skills: ['dashUpper', 'dempsey', 'spinKick'] } },
  { name: '강무결', tag: '무패의 챔피언', line: '서른한 번 싸워 서른한 번 이겼다.', venue: 2, prize: 5000,
    st: { pow: 9, spd: 8, hp: 9, sta: 9 },
    look: { skin: [184, 130, 98], glove: INK, cuff: IVORY, trunk: INK, trim: IVORY, boot: INK, hair: [28, 24, 25], beard: .55, scar: true, bulk: 1.18 },
    ai: { react: .23, aggr: .62, guard: .5, weave: .36, counter: .6, dist: 262, adapt: .75, combos: [['jab', 'straight'], ['jab', 'body', 'hook'], ['jab', 'straight', 'hook'], ['body', 'upper'], ['liver'], ['guardBreak'], ['dashUpper'], ['finalUpper'], ['lowKick', 'straight'], ['jab', 'highKick']], skills: ['liver', 'guardBreak', 'dashUpper', 'finalUpper'] } }
];

/* 챔피언이 된 뒤의 상대들 */
FOES.push(
  { name: '서이룬', tag: '왼손의 유령', line: '왼손이 먼저 닿고, 모습은 나중에 보인다.', venue: 0, prize: 6000,
    st: { pow: 12, spd: 11, hp: 12, sta: 10 },
    look: { skin: [226, 180, 150], glove: [62, 74, 92], cuff: IVORY, trunk: [62, 74, 92], trim: IVORY, boot: IVORY, hair: [168, 160, 150], hairStyle: 'long', bulk: .98 },
    ai: { react: .25, aggr: 0.64, guard: .4, weave: .3, counter: .42, dist: 315, adapt: .5, combos: [['jab'], ['jab', 'jab'], ['doubleJab'], ['jab', 'straight'], ['checkHook'], ['doubleJab', 'straight'], ['jab', 'lowKick']], skills: ['doubleJab', 'checkHook'] } },
  { name: '곽두만', tag: '철문', line: '열리지 않는 문은 부수는 사람도 지치게 한다.', venue: 1, prize: 7000,
    st: { pow: 14, spd: 7, hp: 14, sta: 11 },
    look: { skin: [176, 124, 92], glove: [84, 82, 84], cuff: INK, trunk: [84, 82, 84], trim: RED, boot: INK, hair: [30, 26, 26], hairStyle: 'bald', beard: .9, bulk: 1.28 },
    ai: { react: .24, aggr: 0.6, guard: .7, weave: .08, counter: .5, dist: 240, adapt: .5, combos: [['guardBreak'], ['jab', 'hook'], ['straight'], ['body', 'hook'], ['guardBreak', 'hook'], ['upper']], skills: ['guardBreak'] } },
  { name: '나겸', tag: '발의 명인', line: '주먹만 보고 있으면 이미 늦었다.', venue: 0, prize: 8000,
    st: { pow: 15.5, spd: 12, hp: 12, sta: 12 },
    look: { skin: [140, 92, 66], glove: IVORY, cuff: RED, trunk: RED, trim: INK, boot: IVORY, hair: [28, 23, 23], band: RED, bulk: 1.03 },
    ai: { react: .24, aggr: 0.64, guard: .36, weave: .32, counter: .4, dist: 285, adapt: .55, combos: [['lowKick'], ['lowKick', 'straight'], ['jab', 'highKick'], ['spinKick'], ['jab', 'lowKick'], ['highKick'], ['lowKick', 'highKick']], skills: ['spinKick'] } },
  { name: '도칠성', tag: '갈비 사냥꾼', line: '얼굴은 거들떠보지도 않는다.', venue: 1, prize: 9000,
    st: { pow: 10, spd: 10, hp: 12, sta: 13 },
    look: { skin: [204, 150, 116], glove: [98, 26, 30], cuff: INK, trunk: INK, trim: [98, 26, 30], boot: [98, 26, 30], hair: [70, 52, 42], beard: .6, scar: true, bulk: 1.2 },
    ai: { react: .24, aggr: 0.52, guard: .42, weave: .26, counter: .35, dist: 235, adapt: .55, combos: [['body'], ['body', 'hook'], ['liver'], ['jab', 'body'], ['body', 'body', 'upper'], ['jab', 'liver']], skills: ['liver'] } },
  { name: '윤새벽', tag: '그림자', line: '때린 줄 알았는데 맞은 건 나였다.', venue: 2, prize: 10000,
    st: { pow: 17, spd: 14, hp: 13, sta: 13 },
    look: { skin: [216, 168, 136], glove: INK, cuff: INK, trunk: INK, trim: [92, 84, 78], boot: INK, hair: [24, 21, 24], hairStyle: 'long', band: IVORY, bulk: 1 },
    ai: { react: .23, aggr: 0.58, guard: .38, weave: .55, counter: .75, dist: 285, adapt: .6, combos: [['jab'], ['counterStraight'], ['jab', 'straight'], ['checkHook'], ['hook'], ['jab', 'body']], skills: ['counterStraight', 'checkHook'] } },
  { name: '황보강', tag: '불도저', line: '뒤로 걷는 모습을 본 사람이 없다.', venue: 1, prize: 11500,
    st: { pow: 14, spd: 11, hp: 17, sta: 15 },
    look: { skin: [128, 84, 62], glove: [150, 104, 52], cuff: INK, trunk: [150, 104, 52], trim: INK, boot: INK, hair: [26, 22, 22], hairStyle: 'mohawk', beard: .7, bulk: 1.3 },
    ai: { react: .24, aggr: .7, guard: .4, weave: .16, counter: .3, dist: 210, adapt: .6, combos: [['hook', 'hook'], ['body', 'hook'], ['hook', 'body', 'hook'], ['jab', 'hook', 'upper'], ['liver'], ['lowKick', 'hook']], skills: ['liver'] } },
  { name: '채노을', tag: '폭풍', line: '종이 울리면 끝날 때까지 멎지 않는다.', venue: 2, prize: 13000,
    st: { pow: 13, spd: 18, hp: 13, sta: 17 },
    look: { skin: [196, 140, 104], glove: [178, 84, 44], cuff: IVORY, trunk: IVORY, trim: [178, 84, 44], boot: [178, 84, 44], hair: [124, 58, 38], hairStyle: 'mohawk', bulk: 1 },
    ai: { react: .22, aggr: .74, guard: .34, weave: .4, counter: .42, dist: 255, adapt: .6, combos: [['jab', 'jab', 'straight'], ['dempsey'], ['jab', 'straight', 'hook'], ['doubleJab', 'hook'], ['body', 'hook', 'upper'], ['jab', 'highKick']], skills: ['doubleJab', 'dempsey'] } },
  { name: '문무영', tag: '턱을 부수는 손', line: '그의 경기에는 두 번째 다운이 없다.', venue: 2, prize: 15000,
    st: { pow: 18, spd: 13, hp: 15, sta: 15 },
    look: { skin: [168, 114, 84], glove: RED, cuff: INK, trunk: INK, trim: RED, boot: RED, hair: [150, 146, 142], beard: .5, scar: true, bulk: 1.22 },
    ai: { react: .23, aggr: .58, guard: .44, weave: .32, counter: .5, dist: 260, adapt: .65, combos: [['dashUpper'], ['jab', 'upper'], ['body', 'upper'], ['straight'], ['jab', 'dashUpper'], ['hook', 'upper']], skills: ['dashUpper'] } },
  { name: '독고현', tag: '읽는 자', line: '두 번 본 주먹에는 맞지 않는다.', venue: 2, prize: 17000,
    st: { pow: 21, spd: 16, hp: 18, sta: 17 },
    look: { skin: [220, 172, 142], glove: IVORY, cuff: [58, 52, 66], trunk: [58, 52, 66], trim: IVORY, boot: INK, hair: [196, 188, 176], bulk: 1.08 },
    ai: { react: .21, aggr: 0.68, guard: .52, weave: .46, counter: .8, dist: 280, adapt: 1, combos: [['jab'], ['counterStraight'], ['jab', 'straight'], ['guardBreak'], ['jab', 'body', 'hook'], ['checkHook'], ['lowKick', 'straight']], skills: ['counterStraight', 'guardBreak', 'checkHook'] } },
  { name: '천하랑', tag: '어나더', line: '모두가 이 이름 앞에서 멈췄다.', venue: 2, prize: 30000,
    st: { pow: 20, spd: 18, hp: 22, sta: 19 },
    look: { skin: [188, 134, 102], glove: [176, 138, 66], cuff: INK, trunk: INK, trim: [176, 138, 66], boot: INK, hair: [22, 19, 21], hairStyle: 'long', band: [176, 138, 66], beard: .45, scar: true, bulk: 1.16 },
    ai: { react: .2, aggr: 0.7, guard: .52, weave: .44, counter: .68, dist: 262, adapt: .9, combos: [['jab', 'straight'], ['anotherRush'], ['jab', 'body', 'hook'], ['dashUpper'], ['finalUpper'], ['dempsey'], ['liver'], ['lowKick', 'straight'], ['jab', 'highKick'], ['guardBreak'], ['body', 'upper']], skills: ['anotherRush', 'dashUpper', 'dempsey', 'liver', 'guardBreak', 'finalUpper'] } }
);

/* 끝없는 도전: 앞선 상대들의 성향을 섞고 능력치를 계속 올린다 */
const E_FAMILY = ['도', '남', '표', '구', '석', '옥', '채', '피'], E_GIVEN = ['건영', '상철', '윤재', '태오', '기혁', '우람', '세찬', '민복'];
/* 상대의 실력을 한꺼번에 조절한다. react는 클수록 느리고 나머지는 작을수록 쉽다. lull은 몰아친 뒤 쉬는 시간(초) */
const softer = (ai, e = 0) => ({ ...ai, react: ai.react * 1.27 * (1 + e * .9), aggr: ai.aggr * .83 * (1 - e * .45), guard: ai.guard * .8 * (1 - e * .5), weave: ai.weave * .88 * (1 - e * .7), counter: ai.counter * .85 * (1 - e * .7), adapt: ai.adapt * .85 * (1 - e * .7), lull: .46 + e * .6, combos: e > .4 ? ai.combos.map(q => q.slice(0, 2)) : ai.combos });
/* 초반 상대는 몸도 약하다. GENTLE은 첫 상대부터의 쉬운 정도(0이면 그대로, 1이면 아주 쉽다) */
const GENTLE = [.4, .35, .64, .43, .59, .7], easeOf = i => GENTLE[i] || 0;
const weaken = (foe, e) => { foe.pow *= 1 - e * .4; foe.maxHp *= 1 - e * .35; foe.hp = foe.maxHp; };
/* 상대의 스태미나는 차는 속도도 최대치도 나를 넘지 못한다 */
const evenStamina = (me, foe) => { foe.regen = Math.min(foe.regen, me.regen); foe.maxSt = Math.min(foe.maxSt, me.maxSt); foe.st = Math.min(foe.st, foe.maxSt); };
function endlessFoe(n) {
  const src = FOES[(n * 5 + 2) % 6], base = 5 + n * .9;
  const r = k => { const s = Math.sin(n * 91.7 + k * 37.3) * 9999; return s - Math.floor(s); };
  const pick = [RED, IVORY, INK, [92, 84, 78]];
  const skins = [[222, 172, 138], [198, 146, 112], [150, 100, 74], [116, 76, 58]];
  const gi = Math.floor(r(2) * 4);
  let ti = Math.floor(r(3) * 4);
  return {
    name: E_FAMILY[Math.floor(r(6) * 8)] + E_GIVEN[Math.floor(r(7) * 8)], tag: `${n + 1}번째 도전자`, line: src.tag + '의 싸움을 한다.', venue: 2, prize: 700 + n * 130,
    st: { pow: base * (.8 + r(8) * .4), spd: Math.min(14, base * (.8 + r(9) * .4)), hp: base * 1.05, sta: base },
    look: { ...src.look, skin: skins[Math.floor(r(1) * 4)], glove: pick[gi], trunk: pick[ti], trim: ti === 1 ? INK : IVORY,
      hairStyle: ['crop', 'bald', 'long', 'mohawk'][Math.floor(r(4) * 4)], beard: r(5) > .6 ? .6 : 0, bulk: .98 + r(10) * .24 },
    ai: { ...src.ai, react: Math.max(.2, src.ai.react - n * .006), aggr: Math.min(.8, src.ai.aggr + n * .012), adapt: .7 }
  };
}
