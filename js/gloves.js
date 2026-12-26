/* 글러브 상점. 등급마다 체력, 데미지, 받는 트로피가 달라진다 (단위 %) */
const RARITY = [
  { name: '일반',   col: '#a89d8b', w: 45 },
  { name: '희귀',   col: '#7f9fb8', w: 28 },
  { name: '초희귀', col: '#5fa68c', w: 15 },
  { name: '영웅',   col: '#cfa75a', w: 8 },
  { name: '신화',   col: '#d8505a', w: 3.5 },
  { name: '비밀',   col: '#f4ead2', w: .5 },
  { name: '한정',   col: '#a9d3e6', w: 0 },        // 어드민이 켠 동안에만 판다. 진열 추첨에는 나오지 않는다
  { name: '인피니티', col: '#a6e05a', w: 0 }    // 진열대 맨 아래에 늘 있다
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
  { id: 'crown',   name: '왕관',       r: 6, price: 20000, hp: 50, dmg: 50, tro: 160, c: [92, 12, 34], cuff: [232, 224, 206], pat: 'crown', a: [244, 206, 116], line: '왕은 매번 바뀐다. 왕관은 하나다.' },
  { id: 'toxin', name: '맹독', r: 7, price: 100000, hp: 55, dmg: 55, tro: 170, c: [58, 34, 82], cuff: [22, 18, 28], pat: 'snake', a: [150, 224, 74], line: '낀 사람의 피까지 바꾼다는 글러브.' },
  // 등급마다 세 개씩 더한 것
  { id: 'alley', name: '골목', r: 0, price: 280, hp: 4, dmg: 3, tro: 0, c: [70,74,70], cuff: [126,44,36], pat: '', a: [226,214,190], line: '넘어진 곳에서 주웠다.' },
  { id: 'sand', name: '모래주머니', r: 0, price: 300, hp: 5, dmg: 1, tro: 0, c: [172,146,104], cuff: [92,72,50], pat: '', a: [226,214,190], line: '맞는 데에는 익숙하다.' },
  { id: 'payday', name: '첫 월급', r: 0, price: 380, hp: 2, dmg: 3, tro: 5, c: [46,84,66], cuff: G_BONE, pat: 'band', a: [214,190,130], line: '다 써 버리고 이것만 남았다.' },
  { id: 'sea', name: '밤바다', r: 1, price: 820, hp: 9, dmg: 4, tro: 10, c: [26,44,72], cuff: [150,164,178], pat: 'sea', a: [196,212,222], line: '파도 소리에 맞춰 숨을 쉰다.' },
  { id: 'nail', name: '녹슨 못', r: 1, price: 900, hp: 4, dmg: 9, tro: 10, c: [74,68,66], cuff: [112,60,34], pat: 'nail', a: [188,104,58], line: '한번 박히면 빠지지 않는다.' },
  { id: 'maple', name: '단풍', r: 1, price: 980, hp: 6, dmg: 7, tro: 15, c: [70,40,30], cuff: [196,150,84], pat: 'maple', a: [214,96,42], line: '지기 직전이 가장 붉다.' },
  { id: 'web', name: '거미줄', r: 2, price: 2100, hp: 13, dmg: 10, tro: 25, c: [44,40,54], cuff: [146,140,152], pat: 'web', a: [208,204,214], line: '들어온 주먹은 나가지 못한다.' },
  { id: 'viper', name: '독사', r: 2, price: 2400, hp: 9, dmg: 15, tro: 25, c: [30,48,36], cuff: G_COAL, pat: 'snake', a: [162,190,82], line: '물린 줄도 모르고 쓰러진다.' },
  { id: 'amethyst', name: '자수정', r: 2, price: 2600, hp: 13, dmg: 12, tro: 30, c: [50,36,66], cuff: G_BONE, pat: 'gem', a: [176,140,206], line: '어두운 굴에서 혼자 자랐다.' },
  { id: 'panther', name: '흑표', r: 3, price: 5100, hp: 15, dmg: 21, tro: 45, c: [26,25,30], cuff: [74,70,76], pat: 'panther', a: [222,190,92], line: '보였을 때는 이미 늦었다.' },
  { id: 'wave', name: '파도', r: 3, price: 5200, hp: 21, dmg: 15, tro: 45, c: [26,62,92], cuff: G_BONE, pat: 'wave', a: [214,226,224], line: '밀려날수록 크게 돌아온다.' },
  { id: 'forge', name: '대장간', r: 3, price: 5600, hp: 18, dmg: 19, tro: 50, c: [66,44,36], cuff: [40,36,38], pat: 'forge', a: [246,156,64], line: '두드려 맞을수록 단단해진다.' },
  { id: 'whitedragon', name: '백룡', r: 4, price: 11500, hp: 31, dmg: 24, tro: 70, c: [72,96,118], cuff: [226,230,232], pat: 'coil', a: [238,242,240], line: '구름 위에서 내려온 적이 없다.' },
  { id: 'fox', name: '구미호', r: 4, price: 12000, hp: 24, dmg: 31, tro: 70, c: [112,26,40], cuff: [240,226,206], pat: 'fox', a: [250,226,190], line: '꼬리를 세는 사이에 끝난다.' },
  { id: 'thunder', name: '천둥신', r: 4, price: 13000, hp: 28, dmg: 28, tro: 75, c: [42,38,74], cuff: G_GOLD, pat: 'thunder', a: [246,208,110], line: '북이 울리면 하늘이 갈라진다.' },
  { id: 'abyss', name: '심연', r: 5, price: 28000, hp: 45, dmg: 35, tro: 120, c: [8,16,24], cuff: [6,9,14], pat: 'abyss', a: [96,206,204], line: '들여다보면 저쪽도 이쪽을 본다.' },
  { id: 'mirror', name: '거울', r: 5, price: 29500, hp: 38, dmg: 42, tro: 125, c: [142,152,164], cuff: [40,42,50], pat: 'mirror', a: [236,242,248], line: '때린 만큼 네가 보인다.' },
  { id: 'lastbell', name: '마지막 종', r: 5, price: 31000, hp: 40, dmg: 43, tro: 125, c: [60,14,20], cuff: [196,152,76], pat: 'bell', a: [232,188,102], line: '이 종이 울리면 아무도 일어나지 못했다.' },
  { id: 'blossom', name: '벚꽃', r: 6, price: 16000, hp: 48, dmg: 46, tro: 155, c: [92,52,70], cuff: [244,224,228], pat: 'blossom', a: [250,206,216], line: '이 분을 피고 진다.' },
  { id: 'fireworks', name: '불꽃놀이', r: 6, price: 18000, hp: 44, dmg: 52, tro: 155, c: [20,20,40], cuff: [172,40,46], pat: 'burst', a: [255,214,120], line: '모두가 고개를 든 순간.' },
  { id: 'dragoneye', name: '용의 눈', r: 6, price: 20000, hp: 52, dmg: 48, tro: 160, c: [34,72,52], cuff: [206,164,88], pat: 'eye', a: [244,170,48], line: '한 번 뜨면 이 분 뒤에 감는다.' }
];
/* 지금 한정 판매 중인 글러브 */
const limitedNow = () => GLOVES.filter(g => g.r === 6 && Abuse.on('lim_' + g.id));
const gloveOf = id => GLOVES.find(g => g.id === id) || GLOVES[0];
const gloveLook = (g, base) => ({ ...base, glove: g.c, cuff: g.cuff, gpat: g.pat, gcol: g.a });
const ownGlove = g => Save.d.gloves.includes(g.id);
const myGlove = () => gloveOf(Save.d.glove);
const myLook = () => gloveLook(myGlove(), PLAYER_LOOK);

/* 진열은 시각으로 정해진다. 새로고침해도 같은 시간 안에는 모두에게 같은 상품이 나온다.
   네잎클로버가 켜져 있으면 5분마다 바뀌고 좋은 등급이 두 배로 나온다. 이때의 진열 번호는 LUCK_BASE부터 센다.
   황금 클로버(4배럭)는 LUCK4_BASE부터 세고, 둘 다 켜져 있으면 이쪽을 쓴다 */
const SHOP_MS = 10 * 60 * 1000, SHOP_SLOTS = 4;
const LUCK_MS = 5 * 60 * 1000, LUCK_BASE = 1e8, LUCK_W = [18, 28, 30, 16, 7, 1], LUCK4_BASE = 2e8, LUCK4_W = [4, 10, 38, 32, 14, 2];
const lucky = () => Abuse.on('luck4') ? 'luck4' : Abuse.on('luck2') ? 'luck2' : '';
const shopTurn = (now = Date.now()) => lucky() ? (lucky() === 'luck4' ? LUCK4_BASE : LUCK_BASE) + Math.floor(now / LUCK_MS) : Math.floor(now / SHOP_MS);
const shopLeft = (now = Date.now()) => lucky() ? Math.min(LUCK_MS - now % LUCK_MS, Abuse.left(lucky())) : SHOP_MS - now % SHOP_MS;
const oddsOf = turn => RARITY.map((q, i) => turn >= LUCK4_BASE ? LUCK4_W[i] || 0 : turn >= LUCK_BASE ? LUCK_W[i] || 0 : q.w);
function shopStock(turn) {
  let s = (turn * 48271 + 11) % 2147483647; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; r(); r(); r();
  const out = [], W = oddsOf(turn), total = W.reduce((a, w) => a + w, 0);
  while (out.length < SHOP_SLOTS) {
    let k = r() * total, i = 0; while (i < 5 && (k -= W[i]) > 0) i++;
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
