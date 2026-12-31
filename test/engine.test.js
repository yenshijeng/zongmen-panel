globalThis.window = globalThis; require('../js/data.js'); require('../js/kx.js'); require('../js/s2t.js'); require('../js/engine.js'); require('../js/bond.js'); require('../js/kin.js'); require('../js/dark.js'); require('../js/years.js'); require('../js/line.js');
const D = ZMD, E = ZME, L = ZML, fs = require('fs'); let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('✗', m); } };
const U = (o) => Object.assign({ name: '林遠舟', sex: '男', age: 28, way: 1, place: 1, wp: '鐵棍', sect: '守望門', aim: '不讓弱者被丟下', look: '短髮高瘦', dis: [0, 1], fk: 1 }, o);
/* 會玩的機器人。KM：口信怎麼答（隨機／一律 A／B／不答／沒有口信） */
let KM = 'r';
function ans(S) { if (!E.K(S).on || KM === 'n') return; const o = D.KX[S.k.on.i].opt, can = o.map((_, i) => i).filter(i => !E.kxNo(S, i)); if (!can.length) return; const w = KM === 'a' ? 0 : KM === 'b' ? 1 : can[Math.floor(E.rnd(S) * can.length)], i = can.includes(w) ? w : can[0], p = E.kxPick(S); return E.answer(S, i, o[i].pick ? p[0] : null); }
/* 日常：DM＝用不用心力；有空位就下山走走，心力用在幫人或陪交情最淺的人 */
let DM = 1; const DC = { w: 0, st: 0, join: 0, help: 0, fail: 0, met: 0 }; let onSay = () => {};
let LM = 1; const LC = {}; const lc = k => LC[k] = (LC[k] || 0) + 1;
function heartside(S) {
  for (const x of E.partners(S)) ok(E.canLove(S, x.id), '不該談感情的人'); for (const x of S.dis.concat(S.el)) ok(!(x.lo && x.lo !== 4 && !E.canLove(S, x.id)), '孩子不進感情');
  if (E.darkOn(S)) { const c = [0, 1, 2].filter(i => !E.darkNo(S, i)); if (c.length) { const i = c[Math.floor(E.rnd(S) * c.length)], nm = D.DARK[E.darkOn(S)[0]].n, r = E.darkDo(S, i); ok(!r.err, '暗線 ' + r.err); onSay(r.say); lc('暗' + nm); } else { E.darkDo(S, 0); lc('暗線人不在'); } }
  S.kids.forEach((k, i) => { if (!k.n) { ok(E.nameKid(S, k.id, '小' + '甲乙丙丁戊己'[i]) === '', '取名'); lc('孩子'); } if (!k.st && !E.kidJoinNo(S, k)) { ok(!E.kidJoin(S, k.id).err, '孩子入門'); lc('孩子入門'); } });
  if (!LM) return; const mx = LM;
  for (const x of S.dis.concat(S.el)) for (const o of E.loveOpts(S, x.id)) { if (o[3] || o[0] === 'end' || o[0] === 'nay' || S.hp < 1) continue; if ((o[0] === 'say' || o[0] === 'yes') && E.partners(S).length >= mx) continue; const r = E.love(S, x.id, o[0]); ok(!r.err, '感情 ' + r.err); onSay(r.say); lc(o[0] + (o[0] === 'say' ? x.lo === 4 ? '拒' : '成' : '')); break; }
}
function daily(S) {
  heartside(S); if (!DM) return; const m0 = S.met.length;
  for (let g = 0; g < 6; g++) {
    const m = S.met.find(m => m[1] === 3 && S.dis.length < 6 || m[1] === 2 && S.hp > 0 && !E.helpNo(S, m[0], false) && S.dis.length < 6); if (m) { const id = m[0], pay = D.p(id) && m[1] === 2 && S.g > E.meetOf(S, id).g + 40, r = E.help(S, id, pay); ok(!r.err, '幫忙 ' + r.err); onSay(r.say); DC.help++; if (r.join) DC.join++; if (!r.ok) DC.fail++; continue; }
    if (S.hp < 1) break; const h = S.dis.concat(S.el).filter(x => !E.withNo(S, x.id, 1)).sort((a, b) => E.rnd(S) < 0.7 ? b.bd - a.bd : a.bd - b.bd)[0]; if (!h) break;
    const w = E.withNo(S, h.id, 0) || E.story(S, h) ? 1 : [0, 1, 2][Math.floor(E.rnd(S) * 3)], w2 = E.withNo(S, h.id, w) ? 1 : w, r = E.with(S, h.id, w2); ok(!r.err, '陪伴 ' + r.err); onSay(r.say); DC.w++; if (r.story) DC.st++;
  }
}
function bot(S) {
  if (KM === 'x') { E.K(S).on = null; S.k.dn = D.KX.map((_, i) => i); }
  const out = []; ans(S); if (S.cand) E.takeCand(S, S.cand[0] === 'w' ? S.f > E.heads(S) * 2 : true);
  if (S.f < E.heads(S) * 2) E.buyFood(S, Math.min(S.g, Math.ceil(E.heads(S) * 2 / E.price(S))));
  if (S.pj < 0) for (const i of [0, 3, 1, 5, 4, 2]) if (S.b[i] <= (S.stage >= 1 ? 1 : 0) && S.g > D.B[i].cost[S.b[i]] + 12) { E.build(S, i); break; }
  const ids = ['me'].concat(S.dis.map(x => x.id)); let i = 0;
  ids.forEach(id => { const x = E.who(S, id); if (x.back) return; if (x.inj) { x.job = 'r'; return; }
    const want = [S.g < 35 ? 'e' : 'x', S.pj >= 0 ? 'b' : 'e', S.f < E.heads(S) * 4 ? 'h' : 'x', S.b[3] ? 'm' : 'e', 'x', 'g'][i++ % 6];
    E.setJob(S, id, want) && E.setJob(S, id, 'x'); });
  onSay = say => ok(!/undefined|NaN|null/.test(say) && say.length < 460, '日常文字 ' + say); daily(S);
  if (DM && !S.m.inj && S.dis.length < 6 && S.met.length < 3 && S.g > 25 && E.rnd(S) < 0.6) { const w = S.met.find(m => m[1] === 1); S.go = w ? D.MEET[w[0]].go : Math.floor(E.rnd(S) * 6); S.m.job = 'a'; }
  if (E.pearl(S.t) >= 2 && !S.hid && S.dis.length && E.rnd(S) < 0.05) E.glimpse(S, D.p(S.dis[0].id).n);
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
    const S = E.found(U({ dis: [0, 1] }), s * 7717); S.t = 26; S.g = 80; S.f = 60; S.fame = 40; S.w = 4; S.b = [1, 1, 0, s % 2, 0, 1]; const mk = id => Object.assign(E.mk(S, id), { xp: 10000, mood: s % 5 === 0 ? -3 : 0 }); S.dis = [...new Set([e.who == null ? 3 : e.who, e.a[0] ?? 2, e.b[0] ?? 10, 10])].map(mk);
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
{ const x = L.enc('ab3', 5, E.found(U(), 3)); ok(!L.dec(x.replace('守望門', '守望们')), '改一字要擋'); ok(!L.dec(x.slice(0, -9)), '截斷要擋'); ok(!L.dec('〔檔 abc〕'), '亂碼要擋'); ok(L.dec(x.replace('|2|8|', '|2|8|\n').replace(/\n/g, '')) !== null, '原樣可讀');
  const U2 = U({ name: L.clean('林|遠;舟〕', 6), sect: L.clean('<b>守望', 8) }); ok(L.dec(L.enc('a', 1, E.found(U2, 1))), '特殊字元'); }
/* 4 讀回覆：M0 的 10 則真實 DS 回覆 */
if (fs.existsSync(__dirname + '/m0_replies.json')) JSON.parse(fs.readFileSync(__dirname + '/m0_replies.json')).forEach((t, i) => { for (const v of [t, t.replace(/\n+/g, '\n')]) { const r = L.reply(v); ok(r.ok && r.opts.length === 3 && r.body.length > 500 && r.body.indexOf('【') < 0, 'M0 回覆 ' + (i + 1)); } });
{ let r = L.reply('【記】地點=甲｜在場=石礪、阿綾 【記】心情 石礪=＋1 【記】心情 阿綾=-9 【選】1. 走｜留 【文】 內文'); ok(r.ok && r.mood.length === 2 && r.opts[0] === '走' && r.body === '內文', '擠在同一行'); r = L.reply('【记】地点=山门｜在场=石砺、阿绫\n【记】心情 石砺=+1\n【记】见到珠子=马青\n【选】走｜留｜看\n【文】\n正文'); ok(r.ok && r.at.join() === '石礪,阿綾' && r.mood[0][0] === '石礪' && r.saw[0] === '馬青', '簡體回覆 ' + JSON.stringify(r)); r = L.reply('只有正文'); ok(!r.ok && r.body === '只有正文', '完全沒格式'); r = L.reply('【記】地點=甲｜在場=無\n【選】一｜二｜三\n正文忘了標'); ok(r.ok && r.body === '正文忘了標' && !r.at.length, '漏寫【文】');
  const S = E.found(U(), 9); E.applyRec(S, { mood: [['石礪', -1], ['石礪', -1], ['路人', 1]], saw: ['阿綾', '林遠舟', '無'] }); ok(S.dis[0].mood === -1 && !S.know.length && S.sus.length === 1 && S.sus[0][0] === '阿綾', '記錄上限'); }
/* 5 二十二年：親自過旬＋閉關。每一步都檢查範圍、狀態行往返、壞事有來由、重建後結果相同 */
const RT = (S, w) => { const l = L.enc('q', 7, S), y = L.dec(l); maxLen = Math.max(maxLen, l.length); ok(y && L.enc('q', 7, y.S) === l, '往返 ' + w + ' ' + l); return y && y.S; };
function chk(S, w) { ok([S.g, S.f, S.w, S.fame, S.ex].every(v => Number.isInteger(v) && v >= 0) && S.g <= 9999 && S.dis.length <= 6 && S.el.length <= 4 && S.b.every(b => b >= 0 && b <= 3), '範圍 ' + w + JSON.stringify([S.g, S.f, S.w, S.fame, S.ex, S.b])); S.dis.concat(S.el).forEach(x => ok(x.lv >= 1 && x.lv <= 21 && x.xp >= 0 && x.xp <= 10000 && x.mood >= -5 && x.mood <= 5 && x.inj <= 9 && Number.isInteger(x.xp), '人 ' + w + JSON.stringify(x))); const ids = S.dis.concat(S.el).map(x => x.id); ok(new Set(ids).size === ids.length, '重複的人'); }
function life(seed, o) {
  const S = E.found(U({ way: o.way || 0, place: seed % 5, dis: [seed % 4, (seed + 1) % 4] }), seed * 104729 + 5), R = { ex: 1, live: 0, clo: 0, mon: 0, force: 0, knock: 0, leave: 0, dead: 0, us: 0, heart: 0, elder: 0, hun: 0, bad: 0, unk: 0, lv: {}, g: {}, st: {}, tops: [] }, mark = [36, 72, 108, 432, 792]; let q = 0;
  const post = say => { ok(!/undefined|NaN|null|\{n\}/.test(say), '文字 ' + say); maxSay = Math.max(maxSay, say.length); const m = L.msg({ aid: 'ab3', n: 1, S, say, at: S.dis.map(x => x.id).slice(0, 5), text: '我把這旬過完。' }); maxMsg = Math.max(maxMsg, m.length); };
  while (S.t < 792) {
    const ph = S.t < 116 ? 0 : S.t < 440 ? 1 : 2, need = o.min ? 1 : Math.max(1, Math.round([3.6, 2.5, 2.9][ph] * (o.k || 1) + E.rnd(S) * 2 - 1));
    for (let i = 0; i < need || S.t < E.T0 + 9 || S.m.inj; i++) {
      bot(S); for (const x of S.dis.slice()) if (!E.elderNo(S, x.id) && x.lv < 13 && S.dis.length > 4) { E.elder(S, x.id); R.elder++; }
      if (S.why.length && !S.m.inj) S.m.job = 'q'; const g = S.g, f = S.f, z = o.re ? RT(S, '過旬') : 0, r = E.pass(S); if (z) { const a = E.pass(z); ok(a.say === r.say, '重建後過旬不同\n' + a.say + '\n' + r.say); }
      ok(S.g === Math.min(9999, g + r.sum.gi - r.sum.go), '帳 ' + g + JSON.stringify(r.sum) + S.g); post(r.say); chk(S, '旬'); R.live++; R.ex += 1.5; R.hun += S.hungry > 0; if (i % 3 === 0 && !S.m.inj && ph) { E.act(S, 'me', 'fight', Math.max(1, S.m.lv - 2), '甲'); }
      if (S.t > 900) break;
    }
    if (S.pj < 0) for (const i of [0, 3, 1, 5, 4, 2]) if (S.b[i] <= S.stage && S.b[i] < 3 && S.g > D.B[i].cost[S.b[i]] + 60) { E.build(S, i); break; }
    const dp = E.deps(S).sort((a, b) => b.mood - a.mood || a.id - b.id), mx = E.closeMax(S), ops = [1, 3, 6, 12, 24].filter(v => v <= mx && v >= E.br(S)), m = o.min ? ops[ops.length - 1] : ops.filter(v => v <= Math.max(1, E.exMon(S), E.br(S))).pop() || ops[0], dep = dp.length ? (o.dep == null ? dp[Math.floor(E.rnd(S) * dp.length)] : dp.find(x => D.p(x.id).tr === o.dep) || dp[0]).id : -1;
    if (S.m.lv % 3 === 0 && S.m.xp >= 10000 && !S.gate && !o.min) continue;
    E.risks(S, m); const names = S.dis.concat(S.el).length, r0 = E.closeStart(S, m, dep, o.pol == null ? seed % 3 : o.pol); ok(!r0.err, '閉關 ' + r0.err); R.clo++; R.ex += 2; let how;
    for (;;) { let z = o.re ? RT(S, '閉關') : 0; how = E.closeRun(S); if (z) { E.closeRun(z); ok(L.enc('q', 7, z) === L.enc('q', 7, S), '重建後閉關不同'); } if (how !== 'knock') break; R.knock++; const I = E.knockInfo(S); ok(I && I.x && I.by && !/undefined|NaN/.test(JSON.stringify(I)), '敲門 ' + JSON.stringify(I)); RT(S, '敲門'); if (E.knockAns(S, E.rnd(S) < .35)) break; }
    if (how === 'force') R.force++; const e = E.closeEnd(S, how, ''); R.mon += e.done; post(e.say); chk(S, '出關'); RT(S, '出關');
    e.ev.forEach(v => { if (v[0] < 3) { const badOne = /走了|死了|戰死|攻破|動了刀|倒下|起火|叛|不見了|捲|搶珠|自立/.test(v[1]); if (badOne) { R.bad++; ok(/原因|不明|病/.test(v[1]), '沒有來由 ' + v[1]); if (/不明/.test(v[1])) R.unk++; } if (/走了|離開門派/.test(v[1])) R.leave++; if (/死/.test(v[1])) R.dead++; } if (/自立門戶|半夜走了|底細|夜裡殺|夜裡刺|搶珠/.test(v[1])) R.heart++; });
    if (e.us) { R.us++; for (let i = 0; S.us >= 0; i++) { const u = E.usDo(S, i > 5 ? 'yield' : ['talk', 'duel', 'side'][Math.floor(E.rnd(S) * 3)], '新門'); post(u.say); RT(S, '奪權'); chk(S, '奪權'); } }
    mark.forEach(k => { if (S.t >= k && !(k in R.lv)) { R.lv[k] = S.m.lv; R.g[k] = S.g; R.st[k] = S.stage; } });
  }
  R.top = Math.max(0, ...S.dis.concat(S.el).map(x => x.lv)); R.bs = [0, 1, 2, 3].map(k => S.dis.concat(S.el).filter(x => E.bst(x) === k).length); R.n = S.dis.length; R.fame = S.fame; R.b = S.b.reduce((a, b) => a + b, 0); return R;
}
KM = 'r'; for (let k = 0; k < 60; k++) life(k + 1, { re: 1, way: k % 2 });
/* 日常的規則 */
{ const S = E.found(U(), 77), x = S.dis[0]; ok(S.hp === 2 && x.bd === 2, '起始'); let r = E.with(S, x.id, 1); ok(S.hp === 1 && r.up === '熟識' && r.story === D.STORY[x.id][0], '第一次談心 ' + JSON.stringify(r)); ok(/陪過/.test(E.with(S, x.id, 0).err || ''), '一旬一次');
  E.with(S, S.dis[1].id, 0); ok(/心力/.test(E.withNo(S, x.id, 1)), '心力用完'); E.pass(S); ok(S.hp === 2 && !x.bw, '心力回滿'); r = E.with(S, x.id, 1); ok(!r.story && E.told(S, x).length === 1, '說往事'); ok(L.person(S, x.id).includes('跟門主說過') === false, '這旬剛說的不重複'); E.pass(S); ok(L.person(S, x.id).includes('跟門主說過'), 'AI 知道說過');
  x.bd = 20; ok(E.bst(x) === 2, '沒經歷過大事到不了生死之交'); x.be = 1; ok(E.bst(x) === 3, '生死之交'); x.bt = S.t - 30; E.fade(S); ok(x.bd === 19, '會淡'); for (let i = 0; i < 60; i++) { x.bt = S.t - 30; E.fade(S); } ok(x.bd === 3 && E.bst(x) === 1, '最低熟識');
  ok(E.glimpse(S, '方苓') === 1 && !S.know.length && E.glimpse(S, '方苓') === 0, '起疑'); S.t++; ok(E.glimpse(S, '方苓') === 2 && S.know[0] === '方苓' && !S.sus.length, '知情'); S.hid = 1; ok(E.glimpse(S, '崔九') === 0, '收起來看不到'); S.hid = 0; E.glimpse(S, '崔九'); S.t += 36; E.susTick(S); ok(!S.sus.length, '起疑會淡');
  ok(D.STORY.length === 14 && D.STORY.every(a => a.length === 3) && D.MEET.length === 14 && D.P.length === 14, '每個人都有');
  for (let k = 0; k < 14; k++) { const Z = E.found(U({ dis: [k ? 0 : 1, k > 1 ? 1 : 2].filter(i => i !== k).concat(3).slice(0, 2) }), k + 5); if (E.who(Z, k)) continue; Z.met = [[k, 2, Z.t, 0]]; Z.g = 200; const q = E.help(Z, k, true); ok(q.join && E.who(Z, k) && !Z.met.length && Z.g === 200 - D.MEET[k].g, '了結 ' + k); RT(Z, '了結'); }
  const Z = E.found(U(), 9); while (Z.dis.length < 6) Z.dis.push(E.mk(Z, 100 + Z.dis.length * 7)); Z.met = [[5, 2, Z.t, 0]]; Z.g = 99; ok(E.help(Z, 5, true).ok && Z.met[0][1] === 3 && /已滿/.test(E.help(Z, 5).err), '滿了先等'); Z.dis.pop(); ok(E.help(Z, 5).join && E.who(Z, 5), '有位子就來');
  JSON.parse(fs.readFileSync(__dirname + '/old_line2.json')).forEach((l, i) => { const y = L.dec(l); ok(y && y.S.v === 3 && y.S.hp === 2 && y.S.dis.every(x => x.bd >= 0), '第二版 ' + i); if (y) { RT(y.S, '第二版'); y.S.cl ? E.closeRun(y.S) : E.pass(y.S); } }); }
/* 感情、孩子、暗線的規則 */
{ let acc = 0, ref = 0; for (let k = 0; k < 200; k++) { const S = E.found(U({ fk: k % 2 }), k * 31 + 1), x = S.dis[1]; x.bd = 10; S.g = 500; const r = E.love(S, x.id, 'say'); x.lo === 1 ? acc++ : ref++; ok(!r.err && x.bd === 10, '被拒交情不掉');
    if (x.lo === 1) { for (let i = 0; i < 3; i++) { S.hp = 2; x.bw = 0; E.with(S, x.id, 1); } ok(x.lo === 2, '相許'); S.hp = 2; ok(!E.love(S, x.id, 'wed').err && x.lo === 3, '成親'); RT(S, '成親'); if (k < 40) { S.wk = 0; for (let i = 0; i < 260; i++) { S.g = 500; S.f = 500; if (S.k.on) E.answer(S, 0, E.kxPick(S)[0]); S.m.job = 'x'; if (E.darkOn(S)) E.darkOn(S)[1] = 9; const lo = x.lo; E.pass(S); if (k % 2 === 0) ok(!x.al && !(lo === 3 && x.lo === 5), '關掉就不變心'); else if (x.lo === 5 && lo === 3) lc('冷落後和離'); S.kids.forEach((q, j) => q.n || E.nameKid(S, q.id, '阿' + '一二三四五六'[j])); if (S.t % 20 === 0) RT(S, '家人'); } } } }
  ok(acc > 120 && ref > 30, '答應與拒絕 ' + acc + '/' + ref);
  const S = E.found(U(), 5), kid = Array.from({ length: 200 }, (_, i) => 100 + i).find(i => D.p(i).age === 17); S.dis.push(E.mk(S, kid)); S.t += 36 * 6; E.who(S, kid).bd = 20; ok(!E.loveOpts(S, kid).length && E.age(S, kid) === 23, '小時候認識的人長大也不行');
  const Y = E.found(U(), 6), a = Y.dis[0], b = Y.dis[1]; a.lo = 3; a.kn = 1; b.bd = 10; b.lo = 2; b.lc = 3; Y.g = 99; ok(/告訴/.test(E.loveOpts(Y, b.id).find(o => o[0] === 'wed')[3]), '沒說清楚不能成親'); E.love(Y, b.id, 'tell'); ok(b.kn > 0, '說了就知道');
  Y.t = 36 * 3; ok(!E.adopt(Y).err && Y.kids.length === 1, '收養'); const q = Y.kids[0]; ok(E.nameKid(Y, q.id, '石礪') !== '' && E.nameKid(Y, q.id, '小滿') === '' && D.p(q.id).n === '小滿', '取名不撞名'); q.b = Y.t - 36 * 17; ok(!E.kidJoin(Y, q.id).err && !E.loveOpts(Y, q.id).length && E.heart(Y, q.id) === 0 && E.age(Y, q.id) === 17, '孩子入門'); const l = L.enc('q', 1, Y); D.KID = {}; const z = L.dec(l).S; ok(D.p(q.id).n === '小滿' && /女兒|兒子/.test(L.person(z, q.id)), '接回來名字還在'); RT(Y, '孩子');
  for (let i = 0; i < 8; i++) for (let c = 0; c < 3; c++) for (let k = 0; k < 30; k++) { const Z = E.found(U({ dis: [0, 1] }), k * 77 + i); Z.t = 200; [2, 3, 4].forEach(j => Z.dis.push(E.mk(Z, j))); Z.dis.forEach(x => { x.lv = 8; x.bd = 10; }); Z.win = 1; Z.w = 6; Z.fame = 100; Z.g = 200; Z.dk = [[i, 0, 200, -1, -1, -1]]; const e = Z.dk[0]; for (let g = 0; g < 3; g++) { const o = [], h = []; Z.t = e[2] + 1; E.darkTick(Z, o, h); if (!o.length) { ok(false, D.DARK[i].n + ' 第' + (g + 1) + '幕沒出來'); break; } ok(!/undefined|NaN|null/.test(o[0]), o[0]); if (Z.cand) { E.takeCand(Z, true); } RT(Z, '暗線'); if (k === 0 && c === 0 && process.argv[2] === 'dark') console.log(o[0]); } if (e[1] !== 3) continue; ok(E.darkText(Z) && L.now(Z).includes('等門主決定'), '等決定'); const no = E.darkNo(Z, c), r = E.darkDo(Z, c); ok(no || !r.err, D.DARK[i].n + c + r.err); if (!r.err) { ok(!/undefined|NaN|null/.test(r.say), r.say); if (process.argv[2] === 'dark' && k < 6) console.log('   ' + r.say); } RT(Z, '暗線後'); } }
{ const S = E.found(U(), 12), z = L.dec(L.enc('q', 1, S)).S; ok(E.closeNo(S) !== '', '前三個月不能閉關'); let c = 0; for (let i = 0; i < 4000; i++) { S.sd = i * 7919 + 1; c += E.heart(S, i % 14) > 0; } ok(c > 560 && c < 800, '私心比例 ' + c / 4000);
  const kid = Array.from({ length: 200 }, (_, i) => 100 + i).find(i => D.p(i).age < 16); S.dis.push(E.mk(S, kid)); ok(E.canJob(S, kid, 'e') === '年紀還小' && /未成年/.test(L.person(S, kid)), '孩子不接鏢'); S.t += 36 * 8; ok(E.kid(S, kid) && /情同親人/.test(L.person(S, kid)) && E.age(S, kid) === D.p(kid).age + 8, '長大後標記還在'); }
console.log(`檢查 ${n} 項，失敗 ${bad}。狀態行最長 ${maxLen} 字，裁定最長 ${maxSay}，整則最長 ${maxMsg}`);
/* 平衡：node test/engine.test.js sim */
if (process.argv[2] === 'sim') for (const m of ['x', 'n', 'r', 'a', 'b']) for (const [place, way] of [[1, 0], [1, 1], [2, 0], [3, 1]]) {
  KM = m; const R = [], ev = {}; for (let k = 0; k < 400; k++) { const S = E.found(U({ place, way, dis: [k % 4, (k + 1 + (k >> 2) % 3) % 4] }), k * 104729 + 5), r = { a: 99, b: 99, hun: 0, neg: 0, min: 999 }; for (let t = 1; t <= 36; t++) { bot(S); E.pass(S); if (t > 12 && t % 6 === 0) E.act(S, 'me', 'fight', 4, 'x'); if (S.stage >= 1) r.a = Math.min(r.a, t); if (S.stage >= 2) r.b = Math.min(r.b, t); r.hun += S.hungry > 0; r.min = Math.min(r.min, S.g); } r.g = S.g; r.f = S.f; r.fame = S.fame; r.d = S.dis.length; r.kx = m === 'x' ? 0 : S.k.dn.length; r.gone = S.gone.length; r.md = S.dis.reduce((a, x) => a + x.mood, 0) / (S.dis.length || 1); if (m !== 'x') S.k.dn.forEach(i => ev[i] = (ev[i] || 0) + 1); R.push(r); }
  const q = (k, p) => +R.map(r => r[k]).sort((a, b) => a - b)[Math.floor(R.length * p)].toFixed(1);
  console.log({ x: '無口信', n: '都不答', r: '隨機答', a: '全選A', b: '全選B' }[m], D.PLACE[place].n.slice(0, 4), D.WAY[way], '立足', q('a', .2), q('a', .5), q('a', .8), '小有', q('b', .2), q('b', .5), q('b', .8), '銀', q('g', .5), '最低', q('min', .2), '名望', q('fame', .5), '弟子', q('d', .5), '心情', q('md', .5), '斷糧', q('hun', .8), '口信', q('kx', .1), q('kx', .5), q('kx', .9)); if (m === 'r' && place === 3) console.log(D.KX.map(e => e.n + ' ' + Math.round((ev[e.i] || 0) / 4) + '%').join('、'));
}
if (process.argv[2] === 'life') for (const [nm, o] of [['魂穿一般', {}], ['身穿一般', { way: 1 }], ['多過日常', { k: 1.5 }], ['好勝＋擴張', { dep: 1, pol: 1 }], ['沉穩＋低調', { dep: 0, pol: 2 }], ['精明＋守成', { dep: 3, pol: 0 }], ['出關一旬就再閉', { min: 1 }], ['不理人', { nod: 1 }], ['三位伴侶', { lm: 3 }], ['不談感情', { lm: 0 }]]) {
  DM = o.nod ? 0 : 1; LM = o.lm == null ? 1 : o.lm; Object.keys(LC).forEach(k => delete LC[k]); Object.keys(DC).forEach(k => DC[k] = 0);
  const R = []; for (let k = 0; k < 400; k++) R.push(life(k + 1, o)); const q = f => { const a = R.map(f).sort((x, y) => x - y); return [.1, .5, .9].map(p => Math.round(a[Math.floor(a.length * p)])).join('/'); }, av = f => (R.reduce((a, r) => a + f(r), 0) / R.length).toFixed(1);
  console.log(nm, '境界 1年', q(r => r.lv[36]), '3年', q(r => r.lv[108]), '12年', q(r => r.lv[432]), '22年', q(r => r.lv[792]), '｜來回', q(r => r.ex), '親自', q(r => r.live), '閉關', q(r => r.clo), '月', q(r => r.mon));
  console.log('   強制', q(r => r.force), '敲門', q(r => r.knock), '走', q(r => r.leave), '死', q(r => r.dead), '私心發作 平均', av(r => r.heart), '零次', av(r => r.heart === 0 ? 100 : 0) + '%', '奪權 平均', av(r => r.us), '長老', q(r => r.elder), '壞事', q(r => r.bad), '不明', q(r => r.unk), '最高門人', q(r => r.top), '人數', q(r => r.n));
  console.log('   銀 1/3/12/22年', [36, 108, 432, 792].map(k => q(r => r.g[k])).join('　'), '階段', [36, 72, 108, 432].map(k => q(r => r.st[k])).join('　'), '名望', q(r => r.fame), '建築級數', q(r => r.b), '斷糧旬', q(r => r.hun));
  console.log('   每局 陪伴', DC.w / 400, '往事', DC.st / 400, '幫忙', DC.help / 400, '未成', DC.fail / 400, '入門', DC.join / 400, '終局交情 疏/熟/信/死', [0, 1, 2, 3].map(k => av(r => r.bs[k])).join('/')); console.log('   每百局 ' + Object.keys(LC).map(k => k + ' ' + Math.round(LC[k] / 4)).join('、'));
}
process.exit(bad ? 1 : 0);
