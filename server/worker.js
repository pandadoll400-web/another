/* 어나더 파이터 결제 서버 (Cloudflare Workers).
   비밀 값은 이 파일에 쓰지 않는다. Cloudflare의 Secrets에만 넣는다:
     TOSS_SECRET  토스페이먼츠 시크릿 키 (test_sk_... 또는 live_sk_...)
     FB_ACCOUNT   Firebase 서비스 계정 JSON 전체
   보통 값: TOSS_CLIENT(클라이언트 키), ORIGIN(게임 주소), MODE(test 또는 live), SELLER(live일 때 판매자 정보) */
const DB = 'https://jinmoon-1b77f-default-rtdb.asia-southeast1.firebasedatabase.app', PROJECT = 'jinmoon-1b77f';
const ADMIN = 'no5sxc53ymuzq@anotherfighter.game', TOSS = 'https://api.tosspayments.com/v1/payments';
export const ITEMS = { toxin: { name: '맹독 글러브', won: 300 }, vip: { name: 'VIP', won: 200 }, vipplus: { name: 'VIP 플러스', won: 500, need: 'vip' } };
const CLAIM_MS = 15 * 60 * 1000;                 // 토스 승인은 10분 안에 끝난다

class Stop extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const b64 = s => { const t = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(t, c => c.charCodeAt(0)); };
const url64 = v => btoa(typeof v === 'string' ? v : String.fromCharCode(...new Uint8Array(v))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const RS = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };

/* ---- 로그인 확인 ---- */
let keys = null, keysEnd = 0;
async function who(token) {
  try {
    const [h, p, s] = String(token || '').split('.'), dec = q => JSON.parse(new TextDecoder().decode(b64(q))), head = dec(h), c = dec(p), now = Date.now() / 1000;
    if (head.alg !== 'RS256') throw 0;
    if (!keys || Date.now() > keysEnd || !keys.some(k => k.kid === head.kid)) {
      const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'); if (!r.ok) throw 0;
      keys = (await r.json()).keys; keysEnd = Date.now() + 1000 * Math.min(21600, +(/max-age=(\d+)/.exec(r.headers.get('cache-control') || '') || [0, 600])[1]);
    }
    const k = keys.find(q => q.kid === head.kid); if (!k) throw 0;
    const key = await crypto.subtle.importKey('jwk', { kty: k.kty, n: k.n, e: k.e }, RS, false, ['verify']);
    if (!await crypto.subtle.verify(RS, key, b64(s), new TextEncoder().encode(h + '.' + p))) throw 0;
    if (c.aud !== PROJECT || c.iss !== 'https://securetoken.google.com/' + PROJECT || !(c.exp > now) || !(c.iat < now + 60) || !(c.auth_time < now + 60) || !/^[\w-]{1,128}$/.test(c.sub || '')) throw 0;
    return { uid: c.sub, admin: c.email === ADMIN, name: String(c.name || '').slice(0, 12) };
  } catch (e) { throw new Stop('다시 로그인해 주세요', 401); }
}

/* ---- 데이터베이스 (관리 권한) ---- */
let pass = '', passEnd = 0;
async function access(env) {
  if (pass && Date.now() < passEnd) return pass;
  const a = JSON.parse(env.FB_ACCOUNT), t = Math.floor(Date.now() / 1000);
  const body = url64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + url64(JSON.stringify({ iss: a.client_email, scope: 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.database', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 }));
  const key = await crypto.subtle.importKey('pkcs8', b64(a.private_key.replace(/-----[^-]+-----|\s/g, '')), RS, false, ['sign']);
  const jwt = body + '.' + url64(await crypto.subtle.sign(RS, key, new TextEncoder().encode(body)));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt });
  if (!r.ok) throw new Error('google token ' + r.status); const j = await r.json(); pass = j.access_token; passEnd = Date.now() + Math.max(60, (j.expires_in || 3600) - 300) * 1000; return pass;
}
async function db(env, path, method = 'GET', body, tag) {
  const headers = { authorization: 'Bearer ' + await access(env) }; if (method === 'GET') headers['X-Firebase-ETag'] = 'true'; if (tag) headers['if-match'] = tag;
  const [p, q] = path.split('?'), r = await fetch(`${DB}/${p}.json${q ? '?' + q : ''}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (r.status === 412) return { lost: true }; if (!r.ok) throw new Error('db ' + r.status); return { v: await r.json(), tag: r.headers.get('etag') };
}

/* ---- 토스 ---- */
async function toss(env, path, body, idem) {
  const headers = { authorization: 'Basic ' + btoa(env.TOSS_SECRET + ':') }; if (body) { headers['content-type'] = 'application/json'; headers['Idempotency-Key'] = idem; }
  try { const r = await fetch(TOSS + path, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body) }); return { ok: r.ok, status: r.status, j: await r.json() }; } catch (e) { return { ok: false, status: 0, j: {} }; }
}

/* ---- 주문 처리 ---- */
const grant = (env, id, o, key) => db(env, '', 'PATCH', { [`paid/${o.uid}/${o.item}`]: true, [`owner/${o.uid}/${o.item}`]: id, [`orders/${id}/state`]: 'done', [`orders/${id}/key`]: key, [`claims/${o.uid}/${o.item}`]: null });
async function drop(env, id, o, state) {        // 실패나 환불. 이 주문으로 받은 것일 때만 거둔다
  const [own, cl] = await Promise.all([db(env, `owner/${o.uid}/${o.item}`), db(env, `claims/${o.uid}/${o.item}`)]), up = { [`orders/${id}/state`]: state };
  if (own.v === id) { up[`paid/${o.uid}/${o.item}`] = null; up[`owner/${o.uid}/${o.item}`] = null; } if (cl.v && cl.v.o === id) up[`claims/${o.uid}/${o.item}`] = null;
  await db(env, '', 'PATCH', up);
}
/* 토스에 실제 상태를 물어 그대로 맞춘다. 남이 보낸 값은 믿지 않는다 */
async function settle(env, id, o) {
  const r = await toss(env, '/orders/' + id), p = r.j;
  if (r.ok && p.orderId === id) {
    if (p.status === 'DONE' && p.totalAmount === o.won) { if (o.state !== 'done') await grant(env, id, o, p.paymentKey); return 'done'; }
    if (p.status === 'CANCELED') { if (o.state !== 'back') await drop(env, id, o, 'back'); return 'back'; }
    if (p.status === 'ABORTED' || p.status === 'EXPIRED') { await drop(env, id, o, 'fail'); return 'fail'; }
    return 'wait';
  }
  if (r.status === 404 && Date.now() - o.at > CLAIM_MS) { await drop(env, id, o, 'fail'); return 'fail'; }
  return 'wait';
}
const orderOf = async (env, id) => { if (!/^af_[0-9a-f]{32}$/.test(id || '')) throw new Stop('없는 주문입니다', 404); const o = (await db(env, 'orders/' + id)).v; if (!o) throw new Stop('없는 주문입니다', 404); return o; };

function mode(env) {                             // 설정이 어긋나면 아무것도 팔지 않는다
  const live = env.MODE === 'live', k = live ? 'live_' : 'test_';
  if (!env.TOSS_SECRET || !env.TOSS_CLIENT || !env.FB_ACCOUNT || !env.TOSS_SECRET.startsWith(k + 'sk_') || !env.TOSS_CLIENT.startsWith(k + 'ck_') || live && !env.SELLER) throw new Stop('결제를 준비하는 중입니다', 503);
  return live ? 'live' : 'test';
}

const API = {
  async order(env, q) {
    const m = mode(env), u = await who(q.token), it = Object.hasOwn(ITEMS, q.item) && ITEMS[q.item]; if (!it) throw new Stop('없는 상품입니다');
    if (m === 'test' && !u.admin) throw new Stop('아직 판매하지 않습니다', 403); if (q.agree !== true) throw new Stop('안내를 확인해 주세요');
    const [own, last] = await Promise.all([db(env, `paid/${u.uid}/${q.item}`), db(env, 'buyers/' + u.uid)]);
    if (own.v) throw new Stop('이미 가진 글러브입니다', 409); if (Date.now() - (last.v || 0) < 3000) throw new Stop('잠시 뒤에 다시 눌러 주세요', 429);
    if (it.need && !(await db(env, `paid/${u.uid}/${it.need}`)).v) throw new Stop('VIP를 먼저 사야 합니다', 409);
    const hex = () => crypto.randomUUID().replace(/-/g, ''), id = 'af_' + hex();
    await db(env, '', 'PATCH', { ['orders/' + id]: { uid: u.uid, name: u.name, item: q.item, won: it.won, state: 'new', at: Date.now(), mode: m }, ['buyers/' + u.uid]: Date.now() });
    return { orderId: id, name: '어나더 파이터 ' + it.name, won: it.won, clientKey: env.TOSS_CLIENT, customerKey: hex() };
  },
  async confirm(env, q) {
    mode(env); const u = await who(q.token), id = q.orderId, o = await orderOf(env, id);
    if (o.uid !== u.uid) throw new Stop('다른 계정의 주문입니다', 403); if (Number(q.amount) !== o.won) throw new Stop('금액이 맞지 않습니다. 결제되지 않았습니다');
    if (o.state === 'done') return { state: 'done', item: o.item }; if (o.state === 'back' || o.state === 'fail') return { state: o.state };
    if (typeof q.paymentKey !== 'string' || !q.paymentKey || q.paymentKey.length > 200) throw new Stop('결제 정보가 없습니다');
    // 같은 글러브를 두 번 결제하지 않게 자리를 먼저 잡는다
    const seat = `claims/${o.uid}/${o.item}`; let c = await db(env, seat);
    if (c.v && c.v.o !== id) { const s = await settle(env, c.v.o, await orderOf(env, c.v.o)); if (s === 'wait') throw new Stop('같은 글러브의 다른 결제를 처리하고 있습니다', 409); c = await db(env, seat); }
    if ((await db(env, `paid/${o.uid}/${o.item}`)).v) { await db(env, `orders/${id}/state`, 'PUT', 'fail'); throw new Stop('이미 가진 글러브입니다. 결제되지 않았습니다', 409); }
    if (!c.v || c.v.o !== id) if ((await db(env, seat, 'PUT', { o: id, at: Date.now() }, c.tag)).lost) throw new Stop('같은 글러브의 다른 결제를 처리하고 있습니다', 409);
    const r = await toss(env, '/confirm', { paymentKey: q.paymentKey, orderId: id, amount: o.won }, 'confirm-' + id);
    if (r.ok && r.j.status === 'DONE' && r.j.orderId === id && r.j.totalAmount === o.won) { await grant(env, id, o, r.j.paymentKey); return { state: 'done', item: o.item }; }
    const s = await settle(env, id, o); if (s !== 'wait') return { state: s, item: o.item };
    if (r.status >= 400 && r.status < 500 && r.status !== 409 && !/^ALREADY/.test(r.j.code || '')) { await drop(env, id, o, 'fail'); return { state: 'fail', msg: String(r.j.message || '').slice(0, 120) }; }
    return { state: 'wait' };
  },
  /* 승인된 뒤 게임이 꺼졌던 주문을 다시 맞춘다 */
  async sync(env, q) {
    mode(env); const u = await who(q.token), c = (await db(env, 'claims/' + u.uid)).v || {}; let n = 0;
    for (const k in c) if (await settle(env, c[k].o, await orderOf(env, c[k].o)) === 'done') n++; return { got: n };
  },
  async list(env, q) {
    const u = await who(q.token); if (!u.admin) throw new Stop('관리자만 쓸 수 있습니다', 403);
    const v = (await db(env, 'orders?orderBy="at"&limitToLast=60')).v || {};
    return { orders: Object.entries(v).filter(([, o]) => o.state === 'done' || o.state === 'back').sort((a, b) => b[1].at - a[1].at).slice(0, 30).map(([id, o]) => ({ id, name: o.name, item: o.item, won: o.won, at: o.at, state: o.state, mode: o.mode })) };
  },
  async refund(env, q) {
    mode(env); const u = await who(q.token); if (!u.admin) throw new Stop('관리자만 쓸 수 있습니다', 403);
    const o = await orderOf(env, q.orderId); if (o.state === 'back') return { state: 'back' }; if (o.state !== 'done') throw new Stop('결제된 주문이 아닙니다');
    for (const k in ITEMS) if (ITEMS[k].need === o.item && (await db(env, `paid/${o.uid}/${k}`)).v) throw new Stop(ITEMS[k].name + '를 먼저 환불해야 합니다', 409);
    const r = await toss(env, `/${encodeURIComponent(o.key)}/cancel`, { cancelReason: '구매자 요청 환불' }, 'cancel-' + q.orderId);
    if (r.ok && r.j.status === 'CANCELED') { await drop(env, q.orderId, o, 'back'); return { state: 'back' }; }
    const s = await settle(env, q.orderId, o); if (s !== 'back') throw new Stop(String(r.j.message || '환불하지 못했습니다. 다시 눌러 주세요').slice(0, 120), 502); return { state: s };
  },
  /* 토스가 알려 주는 상태 변화. 내용은 믿지 않고 주문 번호만 써서 다시 물어본다 */
  async hook(env, q) { mode(env); const id = q && q.data && q.data.orderId; let o; try { o = await orderOf(env, id); } catch (e) { if (e instanceof Stop) return {}; throw e; } await settle(env, id, o); return {}; }
};

export default {
  async fetch(req, env) {
    const from = req.headers.get('origin'), ok = !!env.ORIGIN && from === env.ORIGIN, name = new URL(req.url).pathname.slice(1);
    const head = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin', ...(ok ? { 'access-control-allow-origin': from, 'access-control-allow-headers': 'content-type' } : {}) }, say = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: head });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    try {
      if (name === 'info' && req.method === 'GET') return say({ mode: mode(env), items: ITEMS, seller: env.SELLER || '' });
      if (req.method !== 'POST' || !Object.hasOwn(API, name)) return say({ error: '없는 주소' }, 404); if (!ok && name !== 'hook') return say({ error: '허용되지 않은 곳' }, 403);
      const text = await req.text(); if (text.length > 20000) throw new Stop('너무 큽니다', 413); let q; try { q = JSON.parse(text); } catch (e) { throw new Stop('잘못된 요청입니다'); }
      return say(await API[name](env, q && typeof q === 'object' ? q : {}));
    } catch (e) { if (e instanceof Stop) return say({ error: e.message }, e.status); console.error(e && e.message); return say({ error: '잠시 뒤에 다시 해 주세요' }, 500); }
  }
};
