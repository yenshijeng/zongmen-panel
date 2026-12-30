globalThis.window = globalThis; require('../js/data.js'); require('../js/kx.js'); require('../js/s2t.js'); require('../js/engine.js'); require('../js/line.js');
const D = ZMD, E = ZME, L = ZML, fs = require('fs'); let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('✗', m); } };
const U = (o) => Object.assign({ name: '林遠舟', sex: '男', age: 28, way: 1, place: 1, wp: '鐵棍', sect: '守望門', aim: '不讓弱者被丟下', look: '短髮高瘦', dis: [0, 1] }, o);
/* 會玩的機器人。KM：口信怎麼答（隨機／一律 A／B／不答／沒有口信） */
let KM = 'r';
function ans(S) { if (!E.K(S).on || KM === 'n') return; const o = D.KX[S.k.on.i].opt, can = o.map((_, i) => i).filter(i => !E.kxNo(S, i)); if (!can.length) return; const w = KM === 'a' ? 0 : KM === 'b' ? 1 : can[Math.floor(E.rnd(S) * can.length)], i = can.includes(w) ? w : can[0], p = E.kxPick(S); return E.answer(S, i, o[i].pick ? p[0] : null); }
function bot(S) {
  if (KM === 'x') { E.K(S).on = null; S.k.dn = D.KX.map((_, i) => i); }
  const out = []; ans(S); if (S.cand) E.takeCand(S, S.cand[0] === 'w' ? S.f > E.heads(S) * 2 : true);
  if (S.f < E.heads(S) * 2) E.buyFood(S, Math.min(S.g, Math.ceil(E.heads(S) * 2 / E.price(S))));
  if (S.pj < 0) for (const i of [0, 3, 1, 5, 4, 2]) if (S.b[i] <= (S.stage >= 1 ? 1 : 0) && S.g > D.B[i].cost[S.b[i]] + 12) { E.build(S, i); break; }
  const ids = ['me'].concat(S.dis.map(x => x.id)); let i = 0;
  ids.forEach(id => { const x = E.who(S, id); if (x.back) return; if (x.inj) { x.job = 'r'; return; }
    const want = [S.g < 35 ? 'e' : 'x', S.pj >= 0 ? 'b' : 'e', S.f < E.heads(S) * 4 ? 'h' : 'x', S.b[3] ? 'm' : 'e', 'x', 'g'][i++ % 6];
    E.setJob(S, id, want) && E.setJob(S, id, 'x'); });
}
/* 1 狀態行往返、守恆、範圍 */
let maxLen = 0, maxMsg = 0, maxSay = 0;
for (let k = 0; k < 600; k++) {
  const S = E.found(U({ place: k % 5, way: k % 2, dis: [k % 4, (k + 1) % 4] }), k * 7919 + 1); S.m.mv = 0;
  for (let t = 0; t < 45; t++) {
    if (k % 3) bot(S); else { const js = Object.keys(D.JOB); ['me'].concat(S.dis.map(x => x.id)).forEach(id => E.setJob(S, id, js[Math.floor(E.rnd(S) * js.length)])); if (E.rnd(S) < .3) E.build(S, Math.floor(E.rnd(S) * 6)); if (S.cand && E.rnd(S) < .6) E.takeCand(S, E.rnd(S) < .7); }
    const g = S.g, f = S.f, r = E.pass(S);
    ok(S.g === g + r.sum.gi - r.sum.go, `帳不平 g ${g} ${JSON.stringify(r.sum)} ${S.g}`); ok(S.f === Math.min(999, f + r.sum.fi - r.sum.fo), '糧不平');
    ok(S.g >= 0 && S.f >= 0 && S.dis.length <= 6 && S.w >= 0 && S.w <= E.cap(S), '範圍');
    if (t % 4 === 1) E.act(S, 'me', ['fight', 'talk', 'sneak', 'ask'][t % 16 >> 2], t % 4, '甲');
    const x = L.enc('ab3', 1000 + t, S), y = L.dec('前面\n' + x + '\n後面'); maxLen = Math.max(maxLen, x.length);
    ok(y && L.enc(y.aid, y.n, y.S) === x, '狀態行往返');
    const a = E.cp(S), b = y.S;[S.m].concat(S.dis).forEach(q => 0); const m = L.msg({ aid: 'ab3', n: 1, S, say: r.say, at: S.dis.map(q => q.id), text: '我把這旬過完。' }); maxMsg = Math.max(maxMsg, m.length); maxSay = Math.max(maxSay, r.say.length);
  }
}
/* 2 同樣狀態、同樣安排 → 同樣結果（從狀態行重建後也一樣） */
{ const S = E.found(U(), 77), A = L.dec(L.enc('q', 1, S)).S; for (let t = 0; t < 30; t++) { bot(S); bot(A); const a = E.pass(S).say, b = E.pass(A).say; ok(a === b, '重建後結果不同 ' + t + '\n' + a + '\n' + b); const Z = L.dec(L.enc('q', 1, A)).S; Object.assign(A, Z); Object.assign(S, L.dec(L.enc('q', 1, S)).S); } }
/* 2b 口信：每一件、每個選項、每種擲骰結果；按鈕寫的和實際扣的一致 */
{ const seen = new Set(), txt = new Set();
  for (const e of D.KX) e.opt.forEach((o, i) => { for (let s = 1; s <= 40; s++) {
    const S = E.found(U({ dis: [0, 1] }), s * 7717); S.t = 26; S.g = 80; S.f = 60; S.fame = 40; S.w = 4; S.b = [1, 1, 0, s % 2, 0, 1]; const mk = id => ({ id, lv: D.P[id].lv, xp: 100, mood: s % 5 === 0 ? -3 : 0, job: 'x', back: 0, inj: 0, mv: 0 }); S.dis = [...new Set([e.who == null ? 3 : e.who, e.a[0] ?? 2, e.b[0] ?? 10, 10])].map(mk);
    E.K(S).on = { i: e.i, a: e.night ? 3 : e.a[0] ?? -1, b: e.night ? -2 : e.b[0] ?? -1 }; if (e.night) S.dis.push(...(S.dis.some(x => x.id === 3) ? [] : [mk(3)]));
    const line = L.enc('q', 1, S); ok(L.enc('q', 1, L.dec(line).S) === line, '口信狀態往返 ' + e.n);
    const tip = E.kxTip(S, i); ok(tip.join().indexOf('undefined') < 0 && tip.join().indexOf('NaN') < 0, '說明 ' + e.n + tip); if (s < 3) txt.add(e.n + '/' + o.t + '：' + tip.join('｜'));
    ok(!E.kxNo(S, i), '應可選 ' + e.n); const B = E.cp(S), r = E.answer(S, i, o.pick ? E.kxPick(S)[0] : null), fx = o.fx || (o.duel ? { fame: 1 } : r.ok ? o.ok : o.no), v = x => typeof x === 'function' ? x(B) : x || 0; seen.add(e.i + '.' + i + '.' + (r.ok === undefined ? '' : r.ok));
    ok(S.g === B.g + v(fx.g) && S.f === B.f + v(fx.f) && S.fame === B.fame + v(fx.fame), '數字不符 ' + e.n + o.t); ok(!S.k.on && r.say.indexOf('undefined') < 0, '裁定 ' + r.say);
    for (const id in fx.md || {}) if (id !== 'a') { const x = E.who(S, +id), y = E.who(B, +id); if (x && y) ok(x.mood === Math.max(-5, Math.min(5, y.mood + fx.md[id])), '心情 ' + e.n + id); }
    for (let t = 0; t < 20; t++) { const g = S.g, q = E.pass(S); ok(S.g === g + q.sum.gi - q.sum.go, '延後帳不平 ' + e.n); const l = L.enc('q', 1, S); ok(L.enc('q', 1, L.dec(l).S) === l, '延後往返 ' + e.n); } ok(!S.k.q.some(x => x[0] !== 'g' && D.KX[e.i].opt[i].fx && x[2] === e.who), '延後未清 ' + e.n); } });
  { const S = E.found(U(), 5); E.K(S).on = { i: 4, a: 0, b: 1 }; E.answer(S, 0); E.applyRec(S, { mood: [['石礪', 1], ['阿綾', -1]] }); ok(S.dis[0].mood === 1 && S.dis[1].mood === -1, '口信心情不重複算'); const r = L.reply('【記】地點=甲｜在場=無\n【選】问话｜走｜看\n【文】\n门主，这份情，村里记下了。'); ok(r.body === '門主，這份情，村里記下了。' && r.opts[0] === '問話', '簡體正文轉繁 ' + r.body); }
  let want = 0; D.KX.forEach(e => e.opt.forEach(o => want += o.roll ? 2 : 1)); console.log('口信結果種類', seen.size, '／', want); ok(seen.size >= want - 1, '有結果沒走到'); if (process.argv[2] === 'tip') console.log([...txt].join('\n'));
  /* 舊版 0.4.0 的狀態行（沒有口信欄）要讀得進來 */
  const old = require('./old_line.json'); old.forEach(l => { const y = L.dec(l); ok(y && y.S.k.on === null && y.S.dis.length, '舊狀態行'); E.pass(y.S); ok(L.dec(L.enc('q', 1, y.S)), '舊局過旬'); }); }
/* 3 壞掉的狀態行 */
{ const x = L.enc('ab3', 5, E.found(U(), 3)); ok(!L.dec(x.replace('守望門', '守望们')), '改一字要擋'); ok(!L.dec(x.slice(0, -9)), '截斷要擋'); ok(!L.dec('〔檔 abc〕'), '亂碼要擋'); ok(L.dec(x.replace('|1|8|', '|1|8|\n').replace(/\n/g, '')) !== null, '原樣可讀');
  const U2 = U({ name: L.clean('林|遠;舟〕', 6), sect: L.clean('<b>守望', 8) }); ok(L.dec(L.enc('a', 1, E.found(U2, 1))), '特殊字元'); }
/* 4 讀回覆：M0 的 10 則真實 DS 回覆 */
if (fs.existsSync(__dirname + '/m0_replies.json')) JSON.parse(fs.readFileSync(__dirname + '/m0_replies.json')).forEach((t, i) => { for (const v of [t, t.replace(/\n+/g, '\n')]) { const r = L.reply(v); ok(r.ok && r.opts.length === 3 && r.body.length > 500 && r.body.indexOf('【') < 0, 'M0 回覆 ' + (i + 1)); } });
{ let r = L.reply('【記】地點=甲｜在場=石礪、阿綾 【記】心情 石礪=＋1 【記】心情 阿綾=-9 【選】1. 走｜留 【文】 內文'); ok(r.ok && r.mood.length === 2 && r.opts[0] === '走' && r.body === '內文', '擠在同一行'); r = L.reply('【记】地点=山门｜在场=石砺、阿绫\n【记】心情 石砺=+1\n【记】见到珠子=马青\n【选】走｜留｜看\n【文】\n正文'); ok(r.ok && r.at.join() === '石礪,阿綾' && r.mood[0][0] === '石礪' && r.saw[0] === '馬青', '簡體回覆 ' + JSON.stringify(r)); r = L.reply('只有正文'); ok(!r.ok && r.body === '只有正文', '完全沒格式'); r = L.reply('【記】地點=甲｜在場=無\n【選】一｜二｜三\n正文忘了標'); ok(r.ok && r.body === '正文忘了標' && !r.at.length, '漏寫【文】');
  const S = E.found(U(), 9); E.applyRec(S, { mood: [['石礪', -1], ['石礪', -1], ['路人', 1]], saw: ['阿綾', '林遠舟', '無'] }); ok(S.dis[0].mood === -1 && S.know.join() === '阿綾', '記錄上限'); }
console.log(`檢查 ${n} 項，失敗 ${bad}。狀態行最長 ${maxLen} 字，裁定最長 ${maxSay}，整則最長 ${maxMsg}`);
/* 平衡：node test/engine.test.js sim */
if (process.argv[2] === 'sim') for (const m of ['x', 'n', 'r', 'a', 'b']) for (const [place, way] of [[1, 0], [1, 1], [2, 0], [3, 1]]) {
  KM = m; const R = [], ev = {}; for (let k = 0; k < 400; k++) { const S = E.found(U({ place, way, dis: [k % 4, (k + 1 + (k >> 2) % 3) % 4] }), k * 104729 + 5), r = { a: 99, b: 99, hun: 0, neg: 0, min: 999 }; for (let t = 1; t <= 36; t++) { bot(S); E.pass(S); if (t > 12 && t % 6 === 0) E.act(S, 'me', 'fight', 4, 'x'); if (S.stage >= 1) r.a = Math.min(r.a, t); if (S.stage >= 2) r.b = Math.min(r.b, t); r.hun += S.hungry > 0; r.min = Math.min(r.min, S.g); } r.g = S.g; r.f = S.f; r.fame = S.fame; r.d = S.dis.length; r.kx = m === 'x' ? 0 : S.k.dn.length; r.gone = S.gone.length; r.md = S.dis.reduce((a, x) => a + x.mood, 0) / (S.dis.length || 1); if (m !== 'x') S.k.dn.forEach(i => ev[i] = (ev[i] || 0) + 1); R.push(r); }
  const q = (k, p) => +R.map(r => r[k]).sort((a, b) => a - b)[Math.floor(R.length * p)].toFixed(1);
  console.log({ x: '無口信', n: '都不答', r: '隨機答', a: '全選A', b: '全選B' }[m], D.PLACE[place].n.slice(0, 4), D.WAY[way], '立足', q('a', .2), q('a', .5), q('a', .8), '小有', q('b', .2), q('b', .5), q('b', .8), '銀', q('g', .5), '最低', q('min', .2), '名望', q('fame', .5), '弟子', q('d', .5), '心情', q('md', .5), '斷糧', q('hun', .8), '口信', q('kx', .1), q('kx', .5), q('kx', .9)); if (m === 'r' && place === 3) console.log(D.KX.map(e => e.n + ' ' + Math.round((ev[e.i] || 0) / 4) + '%').join('、'));
}
process.exit(bad ? 1 : 0);
