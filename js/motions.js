/* 캐릭터 모션.
 * 좌표는 오른쪽을 보는 선수 기준. x는 앞, 손의 y는 목에서 아래가 +.
 *  hx/hy 골반   ln 상체 기울기(도)   tw 어깨 회전(-1 앞손쪽, 1 뒷손쪽)
 *  lx/ly/lb 앞손과 팔꿈치 굽힘   rx/ry/rb 뒷손   fx/fy 앞발   bx/by 뒷발
 *  키에 없는 값은 기본 자세를 따른다. e: 이 키로 들어올 때의 속도감
 */
const STANCE = {
  hx: 0, hy: 155, ln: 11, tw: 0, hdx: 0, hdy: 0, ha: 0,
  lx: 52, ly: -10, lb: .85, rx: 27, ry: -3, rb: .85,
  fx: 48, fy: 0, bx: -46, by: 0,
  kk: 0                          // 1이면 뒷발이 정강이를 따라 뻗는다 (발차기)
};
const POSE_KEYS = Object.keys(STANCE);

const EASE = {
  io: t => t * t * (3 - 2 * t),
  in: t => t * t,
  out: t => 1 - (1 - t) * (1 - t),
  snap: t => 1 - Math.pow(1 - t, 3.2),
  lin: t => t
};

const MOTIONS = {
  idle:  { dur: 1, loop: true, keys: [{ t: 0 }, { t: 1 }] },
  block: { dur: 1, loop: true, keys: [
    { t: 0, hy: 139, ln: 17, lx: 40, ly: -27, rx: 33, ry: -22, ha: 9 },
    { t: 1, hy: 139, ln: 17, lx: 40, ly: -27, rx: 33, ry: -22, ha: 9 }] },
  /* 무빙. 숙이기와 허리 막기는 누르고 있는 동안 이어진다 */
  lean: { dur: .4, keys: [
    { t: 0 },
    { t: .08, e: 'out', hx: -20, hy: 147, ln: -17, hdx: -7, ha: -9, lx: 45, ly: -6, rx: 31, ry: -12, tw: .25 },
    { t: .25, hx: -23, hy: 145, ln: -20, hdx: -9, ha: -11, lx: 45, ly: -6, rx: 31, ry: -12, tw: .25 },
    { t: .4 }] },
  duck: { dur: .8, loop: true, keys: [
    { t: 0, hy: 104, ln: 34, hx: 4, tw: -.22, lx: 40, ly: -20, rx: 30, ry: -15, ha: -15 },
    { t: .4, hy: 101, ln: 37, hx: 12, tw: .22, lx: 40, ly: -20, rx: 30, ry: -15, ha: -16 },
    { t: .8, hy: 104, ln: 34, hx: 4, tw: -.22, lx: 40, ly: -20, rx: 30, ry: -15, ha: -15 }] },
  waistF: { dur: 1, loop: true, keys: [
    { t: 0, hy: 138, ln: 15, hx: 6, tw: -.7, lx: 36, ly: 58, lb: 1, rx: 32, ry: 36, rb: 1, ha: 4 },
    { t: 1, hy: 138, ln: 15, hx: 6, tw: -.7, lx: 36, ly: 58, lb: 1, rx: 32, ry: 36, rb: 1, ha: 4 }] },
  waistB: { dur: 1, loop: true, keys: [
    { t: 0, hy: 138, ln: 5, hx: -8, tw: .7, lx: 38, ly: 40, lb: 1, rx: 34, ry: 60, rb: 1, ha: 8 },
    { t: 1, hy: 138, ln: 5, hx: -8, tw: .7, lx: 38, ly: 40, lb: 1, rx: 34, ry: 60, rb: 1, ha: 8 }] },
  waistHit: { dur: .2, keys: [
    { t: 0, hy: 136, ln: 12, hx: -4, lx: 34, ly: 52, lb: 1, rx: 32, ry: 44, rb: 1, ha: 4 },
    { t: .06, e: 'out', hy: 131, ln: 19, hx: -18, lx: 28, ly: 50, lb: 1, rx: 28, ry: 44, rb: 1, ha: 10 },
    { t: .2, hy: 137, ln: 12, hx: -2, lx: 35, ly: 52, lb: 1, rx: 32, ry: 44, rb: 1, ha: 4 }] },
  waistHigh: { dur: .2, keys: [           // 하이킥은 앞팔을 세워 함께 받는다
    { t: 0, hy: 136, ln: 4, hx: -8, lx: 34, ly: -34, lb: 1, rx: 32, ry: 40, rb: 1, ha: 8 },
    { t: .06, e: 'out', hy: 130, ln: -3, hx: -20, lx: 27, ly: -38, lb: 1, rx: 28, ry: 42, rb: 1, ha: 13 },
    { t: .2, hy: 137, ln: 6, hx: -4, lx: 34, ly: -30, lb: 1, rx: 32, ry: 42, rb: 1, ha: 6 }] },

  jab: { dur: .36, hit: [.12], hand: ['l'], keys: [
    { t: 0 },
    { t: .05, lx: 44, tw: .15, rx: 27, ry: -14 },
    { t: .12, e: 'snap', lx: 134, ly: -24, lb: .12, tw: -.6, ln: 15, hx: 14, fx: 60, rx: 26, ry: -15 },
    { t: .17, lx: 131, ly: -24, lb: .14, tw: -.6, ln: 15, hx: 14, fx: 60, rx: 26, ry: -15 },
    { t: .36 }] },
  straight: { dur: .52, hit: [.21], hand: ['r'], keys: [
    { t: 0 },
    { t: .11, e: 'out', rx: 12, ry: 0, tw: -.35, hx: -7, ln: 6, lx: 48, ly: -16 },
    { t: .21, e: 'snap', rx: 137, ry: -25, rb: .08, tw: 1, ln: 20, hx: 22, hy: 142, bx: -32, by: 3, lx: 34, ly: -14, ha: 6 },
    { t: .27, rx: 134, ry: -25, rb: .1, tw: 1, ln: 20, hx: 22, hy: 142, bx: -32, by: 3, lx: 34, ly: -14, ha: 6 },
    { t: .52 }] },
  hook: { dur: .56, hit: [.24], hand: ['l'], keys: [
    { t: 0 },
    { t: .14, e: 'out', lx: 28, ly: 12, lb: .8, tw: .55, hy: 138, ln: 13, hx: -4, ry: -16 },
    { t: .24, e: 'snap', lx: 99, ly: -27, lb: -.42, tw: -.95, hy: 146, ln: 13, hx: 15, ry: -18 },
    { t: .31, e: 'out', lx: 56, ly: -26, lb: -.62, tw: -1, hy: 146, ln: 10, hx: 14, ry: -18 },
    { t: .56 }] },
  body: { dur: .5, hit: [.21], hand: ['r'], keys: [
    { t: 0 },
    { t: .11, e: 'out', hy: 122, ln: 22, rx: 8, ry: 26, tw: -.3, lx: 44, ly: -18 },
    { t: .21, e: 'snap', hy: 112, ln: 31, hx: 24, rx: 118, ry: 26, rb: .15, tw: 1, lx: 36, ly: -20, bx: -40 },
    { t: .27, hy: 112, ln: 31, hx: 24, rx: 114, ry: 27, rb: .2, tw: 1, lx: 36, ly: -20, bx: -40 },
    { t: .5 }] },
  upper: { dur: .7, hit: [.29], hand: ['r'], keys: [
    { t: 0 },
    { t: .18, e: 'out', hy: 114, ln: 27, hx: 5, tw: -.45, rx: 18, ry: 58, rb: .8, lx: 44, ly: -18, ha: -10 },
    { t: .29, e: 'snap', hy: 158, ln: 2, hx: 26, tw: 1, rx: 74, ry: -52, rb: .8, lx: 26, ly: -6, bx: -28, by: 6 },
    { t: .39, e: 'out', hy: 164, ln: -6, hx: 28, tw: 1, rx: 50, ry: -96, rb: .45, lx: 24, ly: 2, bx: -28, by: 10, ha: -6 },
    { t: .7 }] },

  /* 발차기: 뒷발이 돌아 나온다 */
  lowKick: { dur: .56, hit: [.23], hand: ['f'], keys: [
    { t: 0 },
    { t: .12, e: 'out', hy: 150, ln: 5, tw: .3, hx: 4, bx: -16, by: 34, kk: .5, lx: 46, ly: -16, rx: 22, ry: -8 },
    { t: .23, e: 'snap', hy: 146, ln: -9, tw: .9, hx: 20, bx: 146, by: 52, kk: 1, lx: 40, ly: -12, rx: -12, ry: 44, rb: .5, fx: 40 },
    { t: .3, hy: 146, ln: -9, tw: .9, hx: 20, bx: 140, by: 48, kk: 1, lx: 40, ly: -12, rx: -10, ry: 42, rb: .5, fx: 40 },
    { t: .42, hy: 150, ln: 4, tw: .4, hx: 8, bx: 20, by: 26, kk: .5 },
    { t: .56 }] },
  highKick: { dur: .84, hit: [.35], hand: ['f'], keys: [
    { t: 0 },
    { t: .2, e: 'out', hy: 154, ln: -4, tw: .4, hx: 6, bx: 26, by: 92, kk: .7, lx: 44, ly: -16, rx: 18, ry: 0, fx: 34 },
    { t: .35, e: 'snap', hy: 162, ln: -34, tw: 1, hx: 22, bx: 128, by: 258, kk: 1, lx: 44, ly: -6, rx: -34, ry: 58, rb: .4, fx: 24, ha: 24 },
    { t: .44, hy: 162, ln: -35, tw: 1, hx: 22, bx: 134, by: 246, kk: 1, lx: 44, ly: -4, rx: -36, ry: 60, rb: .4, fx: 24, ha: 24 },
    { t: .62, hy: 154, ln: -8, tw: .5, hx: 10, bx: 44, by: 84, kk: .7, fx: 34 },
    { t: .84 }] },

  /* 상점 기술 */
  spinKick: { dur: 1, hit: [.46], hand: ['f'], keys: [
    { t: 0 },
    { t: .18, e: 'out', hy: 142, ln: 16, tw: -1, hx: 0, lx: 26, ly: 2, rx: 20, ry: 2, bx: -40, ha: -10 },
    { t: .32, hy: 148, ln: -10, tw: -.2, hx: 6, lx: 12, ly: 24, rx: -10, ry: 22, bx: -10, by: 74, kk: .8, fx: 30 },
    { t: .46, e: 'snap', hy: 160, ln: -46, tw: 1, hx: 26, lx: 30, ly: 26, rx: -46, ry: 34, rb: .3, bx: 172, by: 190, kk: 1, fx: 22, ha: 30 },
    { t: .56, hy: 160, ln: -47, tw: 1, hx: 26, lx: 30, ly: 28, rx: -48, ry: 36, rb: .3, bx: 168, by: 180, kk: 1, fx: 22, ha: 30 },
    { t: .76, hy: 150, ln: -8, tw: .5, hx: 14, bx: 60, by: 60, kk: .7, fx: 34 },
    { t: 1 }] },
  doubleJab: { dur: .56, hit: [.11, .29], hand: ['l', 'l'], keys: [
    { t: 0 },
    { t: .11, e: 'snap', lx: 130, ly: -22, lb: .12, tw: -.5, ln: 14, hx: 12, fx: 60, ry: -15 },
    { t: .2, lx: 66, ly: -16, tw: 0, hx: 14, fx: 62, ry: -15 },
    { t: .29, e: 'snap', lx: 138, ly: -27, lb: .06, tw: -.8, ln: 19, hx: 28, fx: 72, ry: -15 },
    { t: .34, lx: 135, ly: -27, lb: .08, tw: -.8, ln: 19, hx: 28, fx: 72, ry: -15 },
    { t: .56 }] },
  counterStraight: { dur: .6, hit: [.29], hand: ['r'], keys: [
    { t: 0 },
    { t: .16, e: 'out', hx: -30, ln: -9, tw: -.6, rx: 12, ry: 2, lx: 46, ly: -20, hdx: -8, hy: 136 },
    { t: .29, e: 'snap', rx: 139, ry: -26, rb: .04, tw: 1, ln: 24, hx: 32, hy: 140, bx: -26, by: 5, lx: 22, ly: 2, ha: 8 },
    { t: .37, rx: 137, ry: -26, rb: .06, tw: 1, ln: 24, hx: 32, hy: 140, bx: -26, by: 5, lx: 22, ly: 2, ha: 8 },
    { t: .6 }] },
  liver: { dur: .62, hit: [.27], hand: ['l'], keys: [
    { t: 0 },
    { t: .16, e: 'out', hy: 112, ln: 26, hx: 12, tw: .7, lx: 20, ly: 46, lb: .8, ry: -18, fx: 58 },
    { t: .27, e: 'snap', hy: 122, ln: 21, hx: 32, tw: -1, lx: 96, ly: 32, lb: .5, ry: -20, fx: 62 },
    { t: .36, hy: 126, ln: 18, hx: 32, tw: -1, lx: 88, ly: 22, lb: .6, ry: -20, fx: 62 },
    { t: .62 }] },
  checkHook: { dur: .6, hit: [.2], hand: ['l'], keys: [
    { t: 0 },
    { t: .09, e: 'out', lx: 34, ly: 0, tw: .5, hx: -12, ln: 4 },
    { t: .2, e: 'snap', lx: 103, ly: -28, lb: -.35, tw: -1, hx: -6, ln: 9, ry: -18, bx: -60 },
    { t: .32, e: 'out', lx: 40, ly: -24, lb: -.7, tw: -1, hx: -20, ln: 0, ry: -18, bx: -66 },
    { t: .6 }] },
  dashUpper: { dur: .82, hit: [.4], hand: ['r'], keys: [
    { t: 0 },
    { t: .1, e: 'out', hy: 118, ln: 34, hx: 0, tw: -.4, rx: 18, ry: 40, lx: 46, ly: -16 },
    { t: .28, hy: 104, ln: 40, hx: 20, tw: -.6, rx: 12, ry: 62, lx: 44, ly: -18, ha: -16 },
    { t: .4, e: 'snap', hy: 164, ln: -2, hx: 30, tw: 1, rx: 74, ry: -58, rb: .8, lx: 20, ly: 6, bx: -24, by: 14 },
    { t: .52, e: 'out', hy: 172, ln: -9, hx: 30, tw: 1, rx: 46, ry: -102, rb: .4, lx: 16, ly: 14, bx: -24, by: 20 },
    { t: .82 }] },
  dempsey: { dur: 1.46, hit: [.34, .62, .9, 1.16], hand: ['l', 'r', 'l', 'r'], keys: [
    { t: 0 },
    { t: .2, hy: 104, ln: 38, hx: 0, tw: .8, lx: 24, ly: 0, rx: 28, ry: -12 },
    { t: .34, e: 'snap', hy: 134, ln: 20, hx: 26, tw: -1, lx: 98, ly: -20, lb: -.4, ry: -14 },
    { t: .48, hy: 104, ln: 38, hx: 20, tw: -.9, lx: 40, ly: -14, rx: 10, ry: 4 },
    { t: .62, e: 'snap', hy: 134, ln: 20, hx: 30, tw: 1, rx: 100, ry: -20, rb: -.4, lx: 34 },
    { t: .76, hy: 104, ln: 38, hx: 20, tw: .9, lx: 22, ly: 2, rx: 30, ry: -12 },
    { t: .9, e: 'snap', hy: 134, ln: 20, hx: 30, tw: -1, lx: 100, ly: -20, lb: -.4, ry: -14 },
    { t: 1.03, hy: 102, ln: 40, hx: 22, tw: -.9, lx: 40, ly: -14, rx: 8, ry: 8 },
    { t: 1.16, e: 'snap', hy: 146, ln: 14, hx: 34, tw: 1, rx: 104, ry: -26, rb: -.35, lx: 28 },
    { t: 1.24, e: 'out', hy: 146, ln: 12, hx: 34, tw: 1, rx: 62, ry: -28, rb: -.6, lx: 28 },
    { t: 1.46 }] },
  guardBreak: { dur: .92, hit: [.46], hand: ['r'], keys: [
    { t: 0 },
    { t: .3, e: 'out', hx: -20, ln: -10, tw: -.9, rx: -26, ry: -38, rb: -.6, lx: 62, ly: -18, hy: 152, fy: 16, fx: 58 },
    { t: .46, e: 'in', hx: 36, ln: 34, tw: 1, rx: 118, ry: -10, rb: -.18, lx: 20, ly: 12, hy: 128, fx: 74, bx: -34 },
    { t: .56, hx: 36, ln: 38, tw: 1, rx: 100, ry: 28, rb: -.2, lx: 20, ly: 16, hy: 122, fx: 74, bx: -34 },
    { t: .92 }] },
  finalUpper: { dur: 1.1, hit: [.54], hand: ['r'], keys: [
    { t: 0 },
    { t: .22, e: 'out', hy: 96, ln: 38, hx: -8, tw: -.8, rx: -8, ry: 60, rb: .8, lx: 44, ly: -16, ha: -18 },
    { t: .42, hy: 90, ln: 40, hx: 6, tw: -1, rx: -14, ry: 64, rb: .8, lx: 44, ly: -16, ha: -18 },
    { t: .54, e: 'snap', hy: 170, ln: -4, hx: 36, tw: 1, rx: 70, ry: -66, rb: .75, lx: 14, ly: 14, bx: -16, by: 22 },
    { t: .72, e: 'out', hy: 184, ln: -14, hx: 36, tw: 1, rx: 36, ry: -106, rb: .2, lx: 4, ly: 26, bx: -16, by: 32, fy: 10, ha: -10 },
    { t: 1.1 }] },

  anotherRush: { dur: 1.36, hit: [.14, .4, .82], hand: ['l', 'r', 'f'], keys: [
    { t: 0 },
    { t: .14, e: 'snap', lx: 134, ly: -24, lb: .1, tw: -.6, ln: 15, hx: 14, fx: 60, ry: -15 },
    { t: .26, lx: 52, ly: -14, tw: -.3, rx: 12, ry: 0, hx: 8, fx: 60 },
    { t: .4, e: 'snap', rx: 137, ry: -25, rb: .08, tw: 1, ln: 20, hx: 24, bx: -32, lx: 34, ly: -14, fx: 58 },
    { t: .62, e: 'out', hy: 154, ln: -4, tw: .4, hx: 10, bx: 26, by: 92, kk: .7, lx: 44, ly: -16, rx: 18, ry: 0, fx: 36 },
    { t: .82, e: 'snap', hy: 162, ln: -36, tw: 1, hx: 26, bx: 132, by: 256, kk: 1, lx: 44, ly: -6, rx: -36, ry: 58, rb: .4, fx: 26, ha: 24 },
    { t: .94, hy: 162, ln: -36, tw: 1, hx: 26, bx: 136, by: 244, kk: 1, lx: 44, ly: -4, rx: -38, ry: 60, rb: .4, fx: 26, ha: 24 },
    { t: 1.12, hy: 154, ln: -8, tw: .5, hx: 10, bx: 44, by: 84, kk: .7, fx: 34 },
    { t: 1.36 }] },

  /* 맞는 동작 */
  hitHigh: { dur: .3, keys: [
    { t: 0 },
    { t: .05, e: 'snap', ln: -11, ha: -22, hdx: -9, hx: -10, lx: 44, ly: 6, rx: 22, ry: 10, tw: .3 },
    { t: .3 }] },
  hitHook: { dur: .36, keys: [
    { t: 0 },
    { t: .06, e: 'snap', ln: 4, ha: 24, hdx: -5, hdy: 5, hx: -9, lx: 40, ly: 16, rx: 14, ry: 18, tw: .8 },
    { t: .36 }] },
  hitBody: { dur: .42, keys: [
    { t: 0 },
    { t: .06, e: 'snap', ln: 36, ha: 12, hx: -20, hy: 134, lx: 42, ly: 26, rx: 26, ry: 34 },
    { t: .18, ln: 32, ha: 12, hx: -16, hy: 132, lx: 38, ly: 22, rx: 26, ry: 30 },
    { t: .42 }] },
  hitLow: { dur: .4, keys: [
    { t: 0 },
    { t: .06, e: 'snap', hy: 132, ln: 20, ha: 10, hx: -4, fx: 22, fy: 10, lx: 46, ly: 8, rx: 22, ry: 14 },
    { t: .2, hy: 130, ln: 18, ha: 8, hx: -6, fx: 28, lx: 44, ly: 8, rx: 22, ry: 12 },
    { t: .4 }] },
  hitUpper: { dur: .62, keys: [
    { t: 0 },
    { t: .07, e: 'snap', ln: -25, ha: -40, hx: -8, hy: 163, lx: 54, ly: 14, rx: 14, ry: 26, by: 8, fy: 14 },
    { t: .26, ln: -21, ha: -24, hx: -18, hy: 148, lx: 50, ly: 26, rx: 10, ry: 34 },
    { t: .62 }] },
  blockHit: { dur: .2, keys: [
    { t: 0, hy: 139, ln: 17, lx: 40, ly: -27, rx: 33, ry: -22, ha: 9 },
    { t: .04, e: 'snap', hy: 137, ln: 5, hx: -8, lx: 32, ly: -28, rx: 27, ry: -22, ha: 9 },
    { t: .2, hy: 139, ln: 17, lx: 40, ly: -27, rx: 33, ry: -22, ha: 9 }] },
  stun: { dur: 1.1, loop: true, keys: [
    { t: 0, hy: 138, ln: 16, ha: 14, lx: 42, ly: 42, rx: 22, ry: 50 },
    { t: .55, hy: 132, ln: 3, ha: -10, hx: -12, lx: 36, ly: 48, rx: 16, ry: 46 },
    { t: 1.1, hy: 138, ln: 16, ha: 14, lx: 42, ly: 42, rx: 22, ry: 50 }] },
  fall: { dur: .95, keys: [
    { t: 0, ln: -20, ha: -34, hy: 158, lx: 56, ly: 4, rx: 14, ry: 16 },
    { t: .34, e: 'lin', hx: -46, hy: 122, ln: -52, ha: -22, lx: 58, ly: -34, rx: 26, ry: -42, fx: 62, fy: 26, bx: 0, by: 6 },
    { t: .6, e: 'in', hx: -72, hy: 33, ln: -80, ha: -10, lx: 10, ly: -44, rx: 24, ry: -30, fx: 76, fy: 34, bx: 30, by: 4 },
    { t: .72, e: 'out', hx: -74, hy: 40, ln: -76, ha: 8, lx: -22, ly: -14, rx: 40, ry: -20, fx: 82, fy: 10, bx: 26, by: 0 },
    { t: .95, hx: -76, hy: 31, ln: -86, ha: 0, lx: -52, ly: 6, lb: .3, rx: 46, ry: -6, rb: -.5, fx: 84, fy: 0, bx: 28, by: 0 }] },
  down: { dur: 1, loop: true, keys: [
    { t: 0, hx: -76, hy: 31, ln: -86, lx: -52, ly: 6, lb: .3, rx: 46, ry: -6, rb: -.5, fx: 84, bx: 28 },
    { t: 1, hx: -76, hy: 31, ln: -86, lx: -52, ly: 6, lb: .3, rx: 46, ry: -6, rb: -.5, fx: 84, bx: 28 }] },
  getup: { dur: 1.2, keys: [
    { t: 0, hx: -76, hy: 31, ln: -86, lx: -52, ly: 6, lb: .3, rx: 46, ry: -6, rb: -.5, fx: 84, bx: 28 },
    { t: .4, hx: -60, hy: 38, ln: -30, ha: 18, lx: 60, ly: 60, rx: -30, ry: 92, rb: .3, fx: 50, bx: 6 },
    { t: .8, hx: -24, hy: 82, ln: 40, ha: 14, lx: 58, ly: 66, rx: 40, ry: 74, fx: 48, bx: -52 },
    { t: 1.2 }] },
  win: { dur: 2.4, loop: true, keys: [
    { t: 0, hy: 154, ln: -3, ha: -10, tw: .5, rx: 24, ry: -112, rb: .2, lx: 38, ly: 42, fx: 34, bx: -32 },
    { t: 1.2, hy: 157, ln: -5, ha: -14, tw: .5, rx: 28, ry: -118, rb: .15, lx: 38, ly: 40, fx: 34, bx: -32 },
    { t: 2.4, hy: 154, ln: -3, ha: -10, tw: .5, rx: 24, ry: -112, rb: .2, lx: 38, ly: 42, fx: 34, bx: -32 }] },

  /* 컷신과 메뉴용 */
  stand: { dur: 3, loop: true, keys: [
    { t: 0, hy: 169, ln: 1, ha: 12, tw: .1, lx: 24, ly: 92, lb: .25, rx: 2, ry: 94, rb: .25, fx: 20, bx: -20 },
    { t: 1.5, hy: 168, ln: 3, ha: 14, tw: .1, lx: 25, ly: 93, lb: .25, rx: 3, ry: 95, rb: .25, fx: 20, bx: -20 },
    { t: 3, hy: 169, ln: 1, ha: 12, tw: .1, lx: 24, ly: 92, lb: .25, rx: 2, ry: 94, rb: .25, fx: 20, bx: -20 }] },
  walk: { dur: 1.12, loop: true, keys: [
    { t: 0,   hy: 162, ln: 5, ha: 14, lx: -4, ly: 92, lb: .3, rx: 34, ry: 86, rb: .4, fx: 42, bx: -40, by: 5 },
    { t: .28, hy: 169, ln: 5, ha: 14, lx: 14, ly: 95, lb: .3, rx: 14, ry: 94, rb: .3, fx: 2, bx: 4, by: 14 },
    { t: .56, hy: 162, ln: 5, ha: 14, lx: 38, ly: 86, lb: .4, rx: -8, ry: 92, rb: .3, fx: -40, fy: 5, bx: 42 },
    { t: .84, hy: 169, ln: 5, ha: 14, lx: 14, ly: 95, lb: .3, rx: 14, ry: 94, rb: .3, fx: 4, fy: 14, bx: 2 },
    { t: 1.12, hy: 162, ln: 5, ha: 14, lx: -4, ly: 92, lb: .3, rx: 34, ry: 86, rb: .4, fx: 42, bx: -40, by: 5 }] }
};

function samplePose(name, t, base) {
  const m = MOTIONS[name] || MOTIONS.idle, ks = m.keys;
  t = m.loop ? t % m.dur : Math.min(t, m.dur);
  let i = 0;
  while (i < ks.length - 2 && t > ks[i + 1].t) i++;
  const a = ks[i], b = ks[i + 1];
  const u = (EASE[b.e] || EASE.io)(Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))));
  const p = {};
  for (const k of POSE_KEYS) {
    const d = base ? base[k] : STANCE[k];
    const v0 = a[k] === undefined ? d : a[k], v1 = b[k] === undefined ? d : b[k];
    p[k] = v0 + (v1 - v0) * u;
  }
  return p;
}
function mixPose(a, b, u) {
  const p = {};
  for (const k of POSE_KEYS) p[k] = a[k] + (b[k] - a[k]) * u;
  return p;
}
