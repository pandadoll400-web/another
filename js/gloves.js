/* 글러브 상점. 등급마다 체력, 데미지, 받는 트로피가 달라진다 (단위 %) */
const RARITY = [
  { name: '일반',   col: '#a89d8b', w: 45 },
  { name: '희귀',   col: '#7f9fb8', w: 28 },
  { name: '초희귀', col: '#5fa68c', w: 15 },
  { name: '영웅',   col: '#cfa75a', w: 8 },
  { name: '신화',   col: '#d8505a', w: 3.5 },
  { name: '비밀',   col: '#f4ead2', w: .5 },
  { name: '한정',   col: '#a9d3e6', w: 0 }        // 어드민이 켠 동안에만 판다. 진열 추첨에는 나오지 않는다
];
const G_GOLD = [206, 164, 88], G_BONE = [226, 214, 190], G_COAL = [38, 35, 38];
/* pat: 겉면 문양, a: 문양 색 */
const GLOVES = [
  { id: 'basic',   name: '낡은 붉은 글러브', r: 0, price: 0, hp: 0, dmg: 0, tro: 0, c: [156, 22, 30], cuff: G_BONE, pat: '', a: G_BONE, line: '처음부터 함께한 글러브.' },
  { id: 'gray',    name: '연습생',     r: 0, price: 250,   hp: 4,  dmg: 2,  tro: 0,   c: [112, 106, 102], cuff: [60, 56, 56], pat: '', a: G_BONE, line: '손등이 두툼해 오래 버틴다.' },
  { id: 'brown',   name: '구식 가죽',  r: 0, price: 300,   hp: 2,  dmg: 4,  tro: 0,   c: [122, 74, 44], cuff: [66, 42, 30], pat: '', a: G_BONE, line: '무겁다. 맞는 쪽은 더 무겁다.' },
  { id: 'navy',    name: '구민회관',   r: 0, price: 350,   hp: 3,  dmg: 3,  tro: 5,   c: [44, 56, 84], cuff: G_BONE, pat: 'band', a: G_BONE, line: '대회 참가 기념품.' },
  { id: 'steel',   name: '새벽 강철',  r: 1, price: 800,   hp: 8,  dmg: 5,  tro: 10,  c: [92, 112, 130], cuff: G_COAL, pat: 'band', a: [190, 204, 214], line: '차갑고 단단하다.' },
  { id: 'olive',   name: '야전',       r: 1, price: 850,   hp: 5,  dmg: 8,  tro: 10,  c: [84, 88, 56], cuff: [48, 44, 34], pat: 'cross', a: [176, 168, 120], line: '흙먼지 속에서 길들였다.' },
  { id: 'wine',    name: '묵은 와인',  r: 1, price: 950,   hp: 7,  dmg: 7,  tro: 15,  c: [98, 22, 44], cuff: G_BONE, pat: 'panel', a: [52, 12, 26], line: '시간이 갈수록 깊어진다.' },
  { id: 'jade',    name: '비취',       r: 2, price: 2000,  hp: 14, dmg: 9,  tro: 25,  c: [40, 112, 92], cuff: G_BONE, pat: 'marble', a: [176, 214, 190], line: '깨지지 않는 돌로 만들었다는 소문.' },
  { id: 'tiger',   name: '백호',       r: 2, price: 2300,  hp: 9,  dmg: 14, tro: 25,  c: [222, 212, 194], cuff: G_COAL, pat: 'claw', a: [40, 36, 38], line: '세 번 할퀴고 한 번 문다.' },
  { id: 'ember',   name: '잿불',       r: 2, price: 2500,  hp: 12, dmg: 12, tro: 30,  c: [52, 46, 46], cuff: [120, 34, 22], pat: 'crack', a: [226, 98, 40], line: '꺼진 줄 알았던 불.' },
  { id: 'lion',    name: '황금 사자',  r: 3, price: 5000,  hp: 18, dmg: 18, tro: 45,  c: [176, 128, 52], cuff: [92, 20, 26], pat: 'crest', a: [255, 226, 160], line: '챔피언의 색.' },
  { id: 'storm',   name: '먹구름',     r: 3, price: 5400,  hp: 15, dmg: 22, tro: 45,  c: [46, 48, 62], cuff: G_GOLD, pat: 'bolt', a: G_GOLD, line: '번쩍인 다음에 소리가 온다.' },
  { id: 'dragon',  name: '적룡',       r: 4, price: 11000, hp: 25, dmg: 28, tro: 70,  c: [150, 16, 28], cuff: G_GOLD, pat: 'scale', a: G_GOLD, line: '비늘 하나마다 이긴 이름이 새겨져 있다.' },
  { id: 'phoenix', name: '불사조',     r: 4, price: 12000, hp: 32, dmg: 22, tro: 70,  c: [196, 82, 28], cuff: [92, 14, 22], pat: 'feather', a: [255, 214, 128], line: '열을 세기 전에 돌아온다.' },
  { id: 'noname',  name: '무명',       r: 5, price: 28000, hp: 40, dmg: 40, tro: 120, c: [20, 18, 21], cuff: [12, 11, 13], pat: 'kintsugi', a: [240, 206, 128], line: '만든 사람도, 쓰던 사람도 알려지지 않았다.' },
  { id: 'another', name: '어나더',     r: 5, price: 30000, hp: 36, dmg: 45, tro: 120, c: [234, 226, 208], cuff: [150, 18, 28], pat: 'eclipse', a: [150, 18, 28], line: '또 하나의 나를 이긴 사람만 낀다.' },
  { id: 'snow',    name: '첫눈',       r: 6, price: 15000, hp: 50, dmg: 42, tro: 150, c: [188, 206, 216], cuff: [40, 54, 78], pat: 'snow', a: [38, 66, 104], line: '녹기 전에 잡은 사람의 것.' },
  { id: 'comet',   name: '혜성',       r: 6, price: 18000, hp: 42, dmg: 52, tro: 150, c: [24, 30, 58], cuff: [168, 184, 204], pat: 'comet', a: [220, 234, 246], line: '다음에 언제 올지는 아무도 모른다.' },
  { id: 'crown',   name: '왕관',       r: 6, price: 20000, hp: 50, dmg: 50, tro: 160, c: [92, 12, 34], cuff: [232, 224, 206], pat: 'crown', a: [244, 206, 116], line: '왕은 매번 바뀐다. 왕관은 하나다.' }
];
/* 지금 한정 판매 중인 글러브 */
const limitedNow = () => GLOVES.filter(g => g.r === 6 && Abuse.on('lim_' + g.id));
const gloveOf = id => GLOVES.find(g => g.id === id) || GLOVES[0];
const gloveLook = (g, base) => ({ ...base, glove: g.c, cuff: g.cuff, gpat: g.pat, gcol: g.a });
const myGlove = () => gloveOf(Save.d.glove);
const myLook = () => gloveLook(myGlove(), PLAYER_LOOK);

/* 진열은 시각으로 정해진다. 새로고침해도 10분 안에는 같은 상품이 나온다 */
const SHOP_MS = 10 * 60 * 1000, SHOP_SLOTS = 4;
const shopTurn = (now = Date.now()) => Math.floor(now / SHOP_MS);
function shopStock(turn) {
  let s = (turn * 48271 + 11) % 2147483647; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; r(); r(); r();
  const out = [], total = RARITY.reduce((a, q) => a + q.w, 0);
  while (out.length < SHOP_SLOTS) {
    let k = r() * total, i = 0; while (i < 5 && (k -= RARITY[i].w) > 0) i++;
    const pool = GLOVES.filter(g => g.price && g.r === i && !out.includes(g)); if (pool.length) out.push(pool[Math.floor(r() * pool.length)]);
  }
  return out.sort((a, b) => a.r - b.r || a.price - b.price);
}
/* 크게 보여줄 그림은 한 번만 그린다 */
const _art = {};
function gloveArt(g) {
  if (_art[g.id]) return _art[g.id];
  const k = _art[g.id] = makeCanvas(640, 640), c = k.getContext('2d'), look = gloveLook(g, PLAYER_LOOK);
  c.lineJoin = 'round'; c.translate(300, 372); c.scale(10.2, 10.2); drawGlove(c, 0, 0, -1.12, look, 1); return k;
}
