/* 門派引擎：純函式，不碰畫面。S 是目前狀態，所有骰子都用狀態裡的種子，回溯後同樣的安排得到同樣結果 */
(function (G) {
  var D = G.ZMD, E = {};
  var cp = function (v) { return JSON.parse(JSON.stringify(v)); };
  var cl = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  E.cp = cp;
  /* ---------- 骰子 ---------- */
  function rnd(S) { S.seed = (Math.imul(S.seed, 1664525) + 1013904223) >>> 0; var t = S.seed; t ^= t >>> 15; t = Math.imul(t, 0x2c1b3c6d); t ^= t >>> 12; return (t >>> 0) / 4294967296; }
  function ri(S, a, b) { return a + Math.floor(rnd(S) * (b - a + 1)); }
  function hit(S, p) { return rnd(S) < p; }
  function pick(S, a) { return a[Math.floor(rnd(S) * a.length)]; }
  /* ---------- 日期：t＝從靖武二十四年正月上旬起算的旬數 ---------- */
  var MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'], XN = ['上旬', '中旬', '下旬'];
  E.month = function (t) { return Math.floor(t / 3) % 12; };
  E.xun = function (t) { return MN[E.month(t)] + '月' + XN[t % 3]; };
  E.date = function (t) { var y = 24 + Math.floor(t / 36), c = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']; return '靖武' + c[Math.floor(y / 10)].replace('一', '') + '十' + c[y % 10] + '年' + E.xun(t); };
  E.T0 = 8;                                                   /* 三月下旬立派 */
  /* 沉睡→微動（第一年六月）→共鳴（第三年九月）→將化形（第八年九月） */
  E.pearl = function (t) { return t >= 276 ? 3 : t >= 96 ? 2 : t >= 15 ? 1 : 0; };
  E.pearlNext = function (t) { return t >= 276 ? 0 : (t >= 96 ? 276 : t >= 15 ? 96 : 15) - t; };
  /* ---------- 查詢 ---------- */
  E.realm = function (lv) { return lv < 1 ? '未入境' : D.REALM[Math.floor((lv - 1) / 3)] + D.STEP[(lv - 1) % 3]; };
  E.big = function (lv) { return lv < 1 ? '未入境' : D.REALM[Math.floor((lv - 1) / 3)]; };
  E.fame = function (w) { var i = 0; D.FAME.forEach(function (f, k) { if (w >= f[0]) i = k; }); return i; };
  E.heads = function (S) { return 1 + S.dis.length + (S.el || []).length + S.w; };
  E.cap = function (S) { return 6 + S.b[5] * 4; };
  E.price = function (S) { return S.u.place === 3 ? 4 : 3; };
  E.moneyWord = function (g) { return g < 20 ? '拮据' : g < 70 ? '尚可' : g < 160 ? '寬裕' : '富足'; };
  E.foodWord = function (S) { var r = S.f / E.heads(S); return r < 2 ? '短缺' : r < 5 ? '勉強' : r < 10 ? '充足' : '有餘'; };
  E.upkeep = function (S) { return 2 + S.dis.length + (S.el || []).length + Math.floor(S.b.reduce(function (a, b) { return a + b; }, 0) * 0.7); };
  E.mlvEff = function (S) { return S.m.lv - (S.u.way === 0 && S.t < E.T0 + 9 ? 1 : 0); };   /* 魂穿前三個月身體還不熟 */
  E.who = function (S, id) { return id === 'me' ? S.m : S.dis.concat(S.el || []).filter(function (x) { return x.id === id; })[0]; };
  E.nameOf = function (S, id) { return id === 'me' ? S.u.name : D.p(id).n; };
  E.canJob = function (S, id, j) {
    var J = D.JOB[j], x = E.who(S, id); if (!J || !x) return '沒有這件差事';
    if (J.who.indexOf(id === 'me' ? 'm' : 'd') < 0) return '這件事不歸他做';
    if (x.back) return '還在路上';
    if (id !== 'me' && 'eft'.indexOf(j) >= 0 && E.age(S, id) < 16) return '年紀還小';
    if (j === 'q' && !S.why.length) return '沒有要查的事';
    if (x.inj && j !== 'r') return '傷還沒好';
    if (J.need != null && !S.b[J.need]) return '要先有' + D.B[J.need].n;
    if (j === 'b' && S.pj < 0) return '現在沒有在蓋的建築';
    return '';
  };
  E.setJob = function (S, id, j) { var e = E.canJob(S, id, j); if (!e) E.who(S, id).job = j; return e; };
  /* ---------- 立派 ---------- */
  function mk(S, id) { return { id: id, lv: D.p(id).lv, xp: 0, mood: 0, job: 'x', back: 0, inj: 0, mv: 0, j: S.t, st: 0, sc: 0, pr: 0, bd: 0, be: 0, tk: 0, bt: S.t, bw: 0, lo: 0, kn: 0, al: 0, lc: 0 }; }
  E.mk = mk;
  /* 第二版多出來的欄位：ex 閱歷（6＝一點）、gate 契機、stuck 卡住幾旬、sd 這局的底（決定私心與壽命）、dep 上次誰代掌門與連續次數、us 不肯交還的人、why 來由不明的事、cl 閉關中、el 長老。舊存檔補上 */
  E.up = function (S) {
    if (S.v === 3) return E.fill(S); if (S.v === 2) return up3(S); var one = function (x) { x.xp = Math.min(10000, Math.round((x.xp || 0) * 100)); };
    S.v = 2; S.ex = 18; S.gate = 0; S.stuck = 0; S.sd = Math.imul(S.seed || 1, 2246822519) >>> 0 || 1; S.dep = { id: -1, n: 0 }; S.us = -1; S.why = []; S.cl = null; S.el = []; one(S.m); S.m.sc = 0;
    S.dis.forEach(function (x) { one(x); x.j = E.T0; x.st = 0; x.sc = 0; x.pr = 0; }); return up3(S);
  };
  /* 第三版：hp 這旬的心力、hid 珠子收在哪、go 下山去哪、tog 有人同行、sus 起疑的人、met 見過的人；門人多了交情 */
  function up3(S) {
    S.v = 3; S.hp = 2; S.hid = 0; S.go = 0; S.tog = 0; S.sus = []; S.met = [];
    S.dis.concat(S.el).forEach(function (x) { var y = Math.floor((S.t - x.j) / 36); x.bd = cl(2 + y + Math.max(0, x.mood), 0, 10); x.be = 0; x.tk = 0; x.bt = S.t; x.bw = 0; }); return E.fill(S);
  }
  E.found = function (u, seed) {
    var ids = (u.dis || [0, 1]).slice(0, 2);
    var S = { v: 1, t: E.T0, stage: 0, g: 60, f: 45, w: 4, fame: u.place === 0 ? 3 : 0, win: 0, hungry: 0, edge: 0,
      m: { lv: u.way === 0 ? 5 : 2, xp: 0, job: 'x', back: 0, inj: 0 }, b: [0, 0, 0, 0, 0, 0], pj: -1, pw: 0,
      dis: [], cand: '', gone: [], know: [], used: 0, seed: (seed >>> 0) || 1,
      u: { name: u.name, sex: u.sex, age: u.age, way: u.way, place: u.place, wp: u.wp, sect: u.sect, aim: u.aim, look: u.look || '' } };
    S.dis = ids.map(function (i) { return mk(S, i); }); E.up(S); S.fk = u.fk ? 1 : 0; return S;
  };
  /* ---------- 面板內操作（不耗旬） ---------- */
  E.build = function (S, i) {
    var L = S.b[i]; if (S.pj >= 0) return '一次只能蓋一座'; if (L >= 3) return '已經是最高三級';
    if (L === 2 && S.stage < 2) return '要先到「小有名氣」才能升三級';
    if (L === 1 && S.stage < 1) return '要先到「立足」才能升二級';
    var c = D.B[i].cost[L]; if (S.g < c) return '銀兩不夠，要 ' + c + ' 兩';
    S.g -= c; S.pj = i; S.pw = D.B[i].work[L]; return '';
  };
  E.cancelBuild = function (S) { if (S.pj < 0) return '沒有在蓋的建築'; var c = D.B[S.pj].cost[S.b[S.pj]]; S.g += Math.floor(c / 2); S.pj = -1; S.pw = 0;[S.m].concat(S.dis).forEach(function (x) { if (x.job === 'b') x.job = 'x'; }); return ''; };
  E.buyFood = function (S, g) { g = Math.floor(g); if (!(g > 0)) return '數量不對'; if (S.g < g) return '銀兩不夠'; if (S.f + g * E.price(S) > 999) return '糧倉放不下'; S.g -= g; S.f += g * E.price(S); return ''; };
  /* 投奔者：收或不收。回傳給 AI 的裁定句 */
  E.takeCand = function (S, yes) {
    var c = S.cand; S.cand = ''; if (!c) return '';
    if (c[0] === 'w') { var n = Math.min(+c.slice(1), E.cap(S) - S.w); if (yes) S.w += n; return yes ? '門主收下 ' + n + ' 名流民當雜役。' : '門主沒有收下流民，他們離開了。'; }
    var id = +c, P = D.p(id);
    if (yes && S.dis.length < 6) { S.dis.push(mk(S, id)); return '門主收' + P.n + '入門。'; }
    E.away(S, id); return '門主沒有收' + P.n + '，他離開了。'.replace('他', P.sex === '女' ? '她' : '他');
  };
  E.candText = function (S) { var c = S.cand; if (!c) return ''; if (c[0] === 'w') return c.slice(1) + ' 名流民想留下來當雜役'; var P = D.p(+c); return P.n + '（' + P.sex + '，' + P.age + '，' + P.from + '，' + E.realm(P.lv) + '，' + P.way + '）想拜入門下'; };
  /* ---------- 修煉與突破 ---------- */
  /* 進境：xp 0～10000。mon＝相當於專心閉關幾個月 */
  function grow(S, x, mon, me, note) {
    var b = Math.floor((x.lv - 1) / 3), id = x.id, k = 1 + S.b[1] * 0.05 + S.b[2] * 0.03 + (S.u.place === 2 ? 0.05 : 0);
    if (me) k *= S.u.way === 1 && x.lv < 7 ? 2 : 1;            /* 身穿：罡氣境之前進步是兩倍 */
    else { if (x.lv >= 16 || E.age(S, id) >= 50 && x.lv < 13) return; k *= D.TAL[D.p(id).tl] * (x.lv < 7 ? 1.6 : 1); }
    x.xp = Math.round(x.xp + mon * k / D.NEED[b] * 10000); if (x.xp < 10000) return;
    if (x.lv % 3 === 0 || x.lv >= 21) { x.xp = 10000; return; } /* 跨大境界要有契機 */
    x.lv++; x.xp = 0; if (note) note(x);
  }
  /* base 13＝這旬都在練功；一旬是三分之一個月，平時效率是閉關的一半 */
  function train(S, x, base, me, note) { grow(S, x, base / 13 / 6, me, note); }
  /* 契機：罡氣境以下與門人當場跨過去；門主到了罡氣境圓滿以上，要閉關衝關 */
  function chance(S, x, p, note) {
    if (x.lv % 3 || x.xp < 10000 || x.lv > (x === S.m ? 18 : 12) || x === S.m && S.gate || !hit(S, p + S.b[2] * 0.04)) return false;
    if (x === S.m && x.lv >= 9) { S.gate = 1; S.stuck = 0; if (note) note(x, 2); return true; }
    x.lv++; x.xp = 0; if (x === S.m) S.stuck = 0; if (note) note(x, 1); return true;
  }
  function hurt(S, x, a, b) { x.inj = Math.max(x.inj, Math.max(1, ri(S, a, b) - (S.b[3] ? 1 : 0))); x.job = 'r'; if (x.inj >= 3) x.sc = Math.min(9, (x.sc || 0) + 1); }
  var HW = function (n) { return n >= 3 ? '重傷' : n === 2 ? '受傷' : '擦傷'; };
  /* ---------- 口信（資料在 kx.js）。S.k＝{on:目前的口信, dn:來過的, fl:記下的事, q:延後效果, gap:上一件的旬數, eye:留意珠子的弟子} ---------- */
  var K = E.K = function (S) { return S.k || (S.k = { on: null, dn: [], fl: [], q: [], gap: S.t - 1, eye: [] }); };
  E.flag = function (S, i) { return K(S).fl.indexOf(i) >= 0; };
  var qon = function (S, c) { return K(S).q.some(function (x) { return x[0] === c; }); };
  var homeD = function (S) { return S.dis.filter(function (x) { return !x.back; }); };
  var val = function (v, S) { return typeof v === 'function' ? v(S) : v || 0; }, sgn = function (n) { return (n > 0 ? '+' : '−') + Math.abs(n); };
  var pron = function (id) { return D.p(id).sex === '女' ? '她' : '他'; };
  function moodBy(S, id, n) { var x = E.who(S, id); if (x) x.mood = cl(x.mood + n, -5, 5); }
  /* 出手的人：編號、me、a（守夜的人）、best（勝算最高）、heal（方苓優先） */
  E.kxWho = function (S, o) {
    var r = o.roll, h = homeD(S).filter(function (x) { return !x.inj; }); if (r.who === 'a') return K(S).on.a; if (r.who === 'heal') return (h.filter(function (x) { return x.id === 3; })[0] || h[0] || { id: 'me' }).id;
    if (r.who !== 'best') return r.who; var b = 'me', bp = E.actP(S, 'me', r.k, r.arg); h.forEach(function (x) { var p = E.actP(S, x.id, r.k, r.arg); if (p > bp) { b = x.id; bp = p; } }); return b;
  };
  E.kxP = function (S, o) { var r = o.roll; return r.k === 'p' ? val(r.p, S) : E.actP(S, E.kxWho(S, o), r.k, r.arg); };
  /* 按鈕上的說明：直接讀 fx */
  function fxTip(S, x) {
    var t = [], u = function (n, v) { v = val(v, S); if (v) t.push(n + ' ' + sgn(v)); };
    u('銀兩', x.g); u('糧食', x.f); if (x.w) t.push('雜役 ' + sgn(x.w) + (x.w > 0 && S.w + x.w > E.cap(S) ? '（住不下的不算）' : '')); u('名望', x.fame); if (x.all) t.push('全體弟子心情 ' + sgn(x.all));
    Object.keys(x.md || {}).forEach(function (i) { var id = i === 'a' ? K(S).on.a : +i; if (E.who(S, id)) t.push(D.p(id).n + '心情 ' + sgn(x.md[i])); });
    if (x.pw) t.push(S.pj >= 0 ? D.B[S.pj].n + '少做 ' + -x.pw + ' 工' : '現在沒有在蓋，沒有額外好處'); if (x.inj) t.push('出手的人受傷'); if (x.sick) t.push('去的人休養 ' + x.sick + ' 旬'); if (x.sickId && E.who(S, x.sickId[0])) t.push(D.p(x.sickId[0]).n + '休養 ' + x.sickId[1] + ' 旬');
    if (x.away) { var a = x.away[0]; t.push(a === 'pick' ? '離開 ' + x.away[1] + ' 旬' : E.who(S, a).mood <= -2 ? D.p(a).n + '心裡有怨，這一去不會回來' : D.p(a).n + '離開 ' + x.away[1] + ' 旬'); if (a !== 'pick' && E.who(S, a).mood <= -2) return t; }
    if (x.q) t.push(D.KQ[x.q[0]].n); if (x.q2) t.push(D.KQ[x.q2[0]].n); if (x.know) t.push('多一個知道珠子的人'); if (x.eye) t.push('有人開始留意你'); if (x.n) t.push(x.n); if (x.fl != null) t.push('記下「' + D.FL[x.fl] + '」');
    return t.filter(Boolean);
  }
  var KW = { fight: '動手', talk: '交涉', sneak: '潛入', ask: '打聽' };
  E.kxTip = function (S, i) {
    var on = K(S).on, e = D.KX[on.i], o = e.opt[i], st = function (x) {   /* 兩邊的人聽了會怎樣；當事人另有寫明的不重複 */
      if (i > 1 || e.night) return []; var own = Object.keys(x.md || {}).map(Number); return [[i ? on.b : on.a, '+1'], [i ? on.a : on.b, '−1']].filter(function (z) { return z[0] >= 0 && own.indexOf(z[0]) < 0 && E.who(S, z[0]); }).map(function (z) { return D.p(z[0]).n + '心情 ' + z[1]; });
    }, j = function (x) { return fxTip(S, x).concat(st(x)).join('，') || '沒有別的影響'; };
    if (o.duel) return ['贏的人心情 +1，名望 +1；四成機率輸的人休養 1 旬'].concat(st({}).join('，') || []);
    if (!o.roll) return [j(o.fx)]; var id = E.kxWho(S, o), p = Math.round(E.kxP(S, o) * 100), N = E.nameOf(S, id);
    return [N + (KW[o.roll.k] || '') + (o.roll.k === 'fight' ? '，' + o.roll.foe + '是' + E.realm(o.roll.arg) : '') + (o.roll.w ? o.roll.w : '') + '，成算 ' + p + '%', '成：' + j(o.ok)].concat(p < 100 ? ['未成：' + j(o.no)] : []);
  };
  /* 不能選的理由。借人時要指定一位在山上、沒受傷的弟子 */
  E.kxNo = function (S, i) {
    var o = D.KX[K(S).on.i].opt[i], ng = 0, nf = 0;[o.fx, o.ok, o.no].forEach(function (x) { if (x) { ng = Math.min(ng, val(x.g, S)); nf = Math.min(nf, val(x.f, S)); } });
    if (S.g < -ng) return '銀兩不夠，要備 ' + -ng + ' 兩'; if (S.f < -nf) return '糧食不夠'; if (o.pick && !E.kxPick(S).length) return '沒有人能去'; if (o.duel && E.kxPick(S).length < 2) return '沒受傷的弟子不到兩人'; return '';
  };
  E.kxPick = function (S) { return homeD(S).filter(function (x) { return !x.inj; }).map(function (x) { return x.id; }); };
  function apply(S, x, who, pickId) {
    var t = [], add = function (k, n, v, hi) { v = val(v, S); if (!v) return; var o = S[k]; S[k] = cl(o + v, 0, hi); if (S[k] !== o) t.push(n + ' ' + sgn(S[k] - o)); }, k = K(S), extra = '';
    add('g', '銀兩', x.g, 9999); add('f', '糧食', x.f, 999); add('w', '雜役', x.w, Math.max(S.w, E.cap(S))); add('fame', '名望', x.fame, 9999);
    if (x.all) { S.dis.forEach(function (d) { moodBy(S, d.id, x.all); }); t.push('全體弟子心情 ' + sgn(x.all)); }
    Object.keys(x.md || {}).forEach(function (i) { var id = i === 'a' ? k.on.a : +i; if (E.who(S, id)) { moodBy(S, id, x.md[i]); t.push(D.p(id).n + '心情 ' + sgn(x.md[i])); } });
    if (x.pw && S.pj >= 0) { S.pw = Math.max(0, S.pw + x.pw); t.push(D.B[S.pj].n + '少做 ' + -x.pw + ' 工'); }
    var h = E.who(S, who); if (x.inj && h) { hurt(S, h, 1, x.inj); extra += E.nameOf(S, who) + HW(h.inj) + '，要養 ' + h.inj + ' 旬。'; }
    if (x.sick && h) { h.inj = Math.max(h.inj, x.sick); h.job = 'r'; extra += E.nameOf(S, who) + '要休養 ' + x.sick + ' 旬。'; }
    if (x.sickId && (h = E.who(S, x.sickId[0]))) { h.inj = Math.max(h.inj, x.sickId[1]); h.job = 'r'; }
    if (x.fl != null && k.fl.indexOf(x.fl) < 0) k.fl.push(x.fl);
    if (x.know) E.saw(S, D.p(k.on.a).n); if (x.eye && k.eye.indexOf(k.on.a) < 0) k.eye.push(k.on.a);
    [x.q, x.q2].forEach(function (q) { if (q) k.q.push([q[0], q[0] === 'f' ? Math.floor(S.t / 36) * 36 + 26 - S.t : q[0] === 'h' ? ri(S, 1, q[1]) : q[1], -1]); });
    if (x.away) {
      var id = x.away[0] === 'pick' ? pickId : x.away[0], d = E.who(S, id);
      if (x.away[0] !== 'pick' && d.mood <= -2) { E.drop(S, id); extra += D.p(id).n + '心裡早有怨，' + pron(id) + '這一去沒有打算回來，已經離開門派。'; }
      else { d.back = x.away[1]; d.job = 'x'; k.q.push([x.away[2], x.away[1], id]); extra += D.p(id).n + '要 ' + x.away[1] + ' 旬後才回來。'; }
    }
    return { say: (x.s ? x.s + '。' : '') + extra, d: t };
  }
  /* 答覆。i 是選項，pickId 是借出去的人。auto＝過旬沒答 */
  E.answer = function (S, i, pickId, auto) {
    var k = K(S), on = k.on, e = D.KX[on.i], o, r, res, who = -1, say, d0, md0 = {}; S.dis.forEach(function (x) { md0[x.id] = x.mood; });
    if (typeof i === 'object') { r = apply(S, i, 'me'); say = r.say; d0 = r.d; o = null; }
    else {
      o = e.opt[i];
      if (o.duel) {
        var h = homeD(S).filter(function (x) { return !x.inj; }), a = E.who(S, on.a), b = E.who(S, on.b); if (!a || a.inj) a = h.filter(function (x) { return x !== b; })[0]; if (!b || b.inj || b === a) b = h.filter(function (x) { return x !== a; })[0];
        var win = hit(S, cl(0.5 + (a.lv - b.lv) * 0.15, 0.05, 0.95)) ? a : b, lose = win === a ? b : a; moodBy(S, win.id, 1); S.fame = cl(S.fame + 1, 0, 9999); d0 = [D.p(win.id).n + '心情 +1', '名望 +1'];
        say = D.p(win.id).n + '贏了' + D.p(lose.id).n + '，當上大弟子。'; if (hit(S, 0.4)) { lose.inj = 1; lose.job = 'r'; say += D.p(lose.id).n + '扭傷了，要休養 1 旬。'; }
      } else if (o.roll) {
        who = E.kxWho(S, o); res = hit(S, E.kxP(S, o)); if (o.roll.k === 'fight') { if (res) S.win = 1; S.used = 1; }
        r = apply(S, res ? o.ok : o.no, who); d0 = r.d; say = (o.roll.who === 'a' ? '' : E.nameOf(S, who) + (KW[o.roll.k] || '出面')) + (o.roll.k === 'fight' ? '，對手是' + o.roll.foe + '（' + E.big(o.roll.arg) + '）' : '') + (o.roll.who === 'a' ? '結果：' : '，結果：') + (res ? '成' : '未成') + '。' + r.say;
      } else { r = apply(S, o.fx, pickId, pickId); d0 = r.d; say = (pickId != null && pickId >= 0 ? '去的人是' + D.p(pickId).n + '。' : '') + r.say; }
      /* 誰的話被聽進去：當事人另有寫明心情的，不再重複算 */
      if (i < 2) {
        var fx = o.fx || (res ? o.ok : o.no) || {}, own = Object.keys(fx.md || {}).map(Number), up = i ? on.b : on.a, dn = i ? on.a : on.b;
        if (!e.night) { if (!auto && up >= 0 && own.indexOf(up) < 0 && E.who(S, up)) { moodBy(S, up, 1); d0.push(D.p(up).n + '心情 +1'); } if (dn >= 0 && own.indexOf(dn) < 0 && E.who(S, dn)) { moodBy(S, dn, -1); d0.push(D.p(dn).n + '心情 −1'); } }
      }
    }
    /* 面板已經算過心情的人，這旬 AI 不能再記一次 */
    S.dis.forEach(function (x) { if (md0[x.id] != null && md0[x.id] !== x.mood) x.mv = 1; });
    if (!auto && e.who != null && E.who(S, e.who)) { E.share(S, e.who); E.bondUp(S, E.who(S, e.who), 2); }   /* 替他了結自己的事 */
    k.on = null; var head = '「' + e.n + '」這件事，' + (auto ? '門主一直沒有答覆' + (o ? '，最後成了「' + o.t + '」' : '') : '門主決定：' + o.t) + '。';
    return { say: head + say + (d0.length ? '帳面：' + d0.join('、') + '，都已算好。' : ''), log: '口信「' + e.n + '」：' + (auto ? '沒有答覆' : o.t) + (o && o.roll ? (res ? '，成' : '，未成') : '') + (d0.length ? '（' + d0.join('、') + '）' : ''), ok: res };
  };
  /* 挑下一件。平均約兩旬一件 */
  function nextKx(S) {
    var k = K(S), gap = S.t - k.gap; if (k.on || !hit(S, gap <= 1 ? 0.35 : gap === 2 ? 0.7 : 1)) return null;
    var h = homeD(S), pool = D.KX.filter(function (e) { return k.dn.indexOf(e.i) < 0 && (e.who == null || h.some(function (x) { return x.id === e.who; })) && e.ok(S, h); }); if (!pool.length) return null;
    var e = pick(S, pool), sp = function (list, no) { var c = h.map(function (x) { return x.id; }).filter(function (id) { return list.indexOf(id) >= 0 && id !== no; }); return c.length ? pick(S, c) : S.w > 0 ? -1 : -2; };
    var a, b; if (e.night) { var g = h.filter(function (x) { return x.job === 'g'; }); a = (g[0] || pick(S, h)).id; b = -2; } else { a = sp(e.a); b = sp(e.b, a); }
    k.on = { i: e.i, a: a, b: b }; k.dn.push(e.i); k.gap = S.t; return e;
  }
  E.kxSp = function (id) { return id === -1 ? '年紀最大的雜役' : id >= 0 ? D.p(id).n : ''; };
  E.kxBy = function (S) { var on = K(S).on, e = D.KX[on.i]; return e.night ? D.p(on.a).n : e.by; };
  function kxArrive(S) {
    var on = K(S).on, e = D.KX[on.i], v = []; if (on.a !== -2 && e.la) v.push(E.kxSp(on.a) + '說：「' + e.la + '」'); if (on.b !== -2 && e.lb) v.push(E.kxSp(on.b) + '說：「' + e.lb + '」'); if (e.own && on.a !== e.who && on.b !== e.who) v.push(D.p(e.who).n + '自己說：「' + e.own + '」');
    return '這旬最後來了一件要門主拿主意的事：' + (e.night ? '守夜的' : '') + E.kxBy(S) + '說：「' + e.x + '」' + v.join('') + '門主還沒有答覆，演到他們說完為止，不要替門主決定，也不要演出結果；他們只是各說各的，心情還沒變。';
  }
  /* 延後效果，每旬走一格 */
  function tickQ(S, big, say) {
    var k = K(S), keep = []; k.q.forEach(function (it) {
      var c = it[0], n = --it[1], id = it[2], x, v; if (n > 0) keep.push(it);
      if (c === 'd') { if (n > 0) { S.g += 8; say.push('鹽販照約放下銀兩 8'); } else if (hit(S, 0.4)) { v = Math.min(S.g, 20); S.g -= v; S.fame -= 3; big.push('官府查到後山走私鹽的腳印，罰走銀兩 ' + v + '，名望受損'); } else say.push('鹽販沒有再來'); }
      else if (c === 'i') { S.f = Math.max(0, S.f - 1); if (!n) say.push('礦工傷好了，夜裡離開後山'); }
      else if (c === 'k') { S.g += 4; say.push('渡口分來銀兩 4'); }
      else if (n > 0) return;
      else if (c === 'f') { v = hit(S, 0.8) ? 18 : 6; S.f += v; big.push(v > 6 ? '里正照約還糧，送來糧食 18' : '村裡歉收，里正只還得出糧食 6'); }
      else if (c === 'g') { if (S.g >= 36) { S.g -= 36; k.fl = k.fl.filter(function (i) { return i !== 0; }); big.push('鑄兵樓來收帳，付清銀兩 36'); } else { v = S.g; S.g = 0; S.fame -= 5; big.push('鑄兵樓來收帳，只付得出銀兩 ' + v + '，欠著的事傳了出去'); } }
      else if (c === 'h') { v = ri(S, 5, 9); S.f += v; big.push('先前發熱的那個村子送來糧食 ' + v); }
      else if (c === 'j') { if (hit(S, 0.6)) { S.g += 50; big.push('兩匹馬脫手，得銀兩 50'); } else { S.fame -= 3; big.push('兩匹馬被官府認出印子，牽走了，沒有收到錢'); } }
      else if ((x = E.who(S, id))) {
        var N = D.p(id).n, up = ''; x.back = 0; var note = function (y) { up = '，路上抓住契機，跨入' + E.realm(y.lv); };
        if (c === 'p') { moodBy(S, id, -2); big.push('崔九回來了，瘦了一圈，話說清楚了，人也冷了些'); }
        else if (c === 'q') { x.xp = Math.min(10000, x.xp + 3000); chance(S, x, 0.5, note); if (hit(S, 0.5)) hurt(S, x, 1, 2); big.push(N + '從北邊回來' + up + (x.inj ? '，' + HW(x.inj) : '，人沒事')); }
        else if (c === 'r') { moodBy(S, id, 2); chance(S, x, 0.5, note); big.push('程秋送完師父回來，換回了平常的衣服' + up); }
        else if (c === 's') { moodBy(S, id, 1); big.push('羅雁從武館回來，婚書已經退了'); }
        else if (c === 'u') { if (hit(S, 0.7)) { S.g += 15; moodBy(S, id, 2); big.push('葛長順打成了那口刀，帶回銀兩 15'); } else { v = Math.min(S.g, 10); S.g -= v; moodBy(S, id, -1); big.push('葛長順那口刀淬火時裂了，賠了銀兩 ' + v + ' 才回來'); } }
      }
    }); k.q = keep;
  }
  /* 紀事裡的「還沒了結」 */
  E.open = function (S) { var k = K(S), t = k.q.map(function (x) { return x[0] === 'h' || x[0] === 'f' ? D.KQ[x[0]].t : (x[0] === 'q' ? D.p(x[2]).n : '') + D.KQ[x[0]].t + '，還有 ' + x[1] + ' 旬'; }); return t.concat(k.fl.map(function (i) { return D.FL[i]; }), k.eye.filter(function (i) { return E.who(S, i); }).map(function (i) { return D.p(i).n + '在留意你屋裡的光'; }), S.why.map(function (w) { return D.p(w[0]).n + '的事來由不明，可以讓門主花一旬「追查」'; })); };
  /* ---------- 過一旬。回傳 { say:裁定, log:紀事, sum:{gi,go,fi,fo} } ---------- */
  E.pass = function (S) {
    E.up(S); var hi = [], say = [], big = [], inG = 0, outG = 0, inF = 0, outF = 0, g0 = S.g, f0 = S.f, klog = [];
    var edge = S.edge; S.edge = 0; S.t++; S.used = 0;
    var kd = function (fn) { var a = S.g, b = S.f, x; fn(); x = S.g - a; S.g = a; if (x > 0) inG += x; else outG -= x; x = S.f - b; S.f = b; if (x > 0) inF += x; else outF -= x; };   /* 口信動到的錢糧併進這旬的帳 */
    var kpre = ''; if (K(S).on) kd(function () { var z = E.answer(S, D.KX[S.k.on.i].def, null, true); kpre = z.say; klog.push(z.log); });
    var slow = qon(S, 'a') ? 0.8 : 1, crop = (qon(S, 'b') ? 0.5 : 1) * (qon(S, 'c') ? 1.5 : 1); if (qon(S, 'e')) edge++;
    var all = [{ id: 'me', x: S.m, lv: E.mlvEff(S) }].concat(S.dis.map(function (x) { return { id: x.id, x: x, lv: x.lv }; }));
    var nm = function (o) { return E.nameOf(S, o.id); };
    var up = function (o) { return function (x, jump) { if (jump === 2) { big.push(nm(o) + '抓住了跨入' + E.realm(x.lv + 1) + '的契機，要閉關才衝得過去'); return; } var z = nm(o) + (jump ? '抓住契機，跨入' : '進境，升到') + E.realm(x.lv); big.push(z); if (x.lv % 3 === 1) hi.push(z); }; };
    var teach = S.m.job === 'c' && !S.m.inj, tool = S.b[4] * 0.06 + edge * 0.08, works = Math.floor(S.w / 3), builder = 0, guard = 0, seek = false;
    all.forEach(function (o) { o.x.mv = 0; });
    if (S.cand) { say.push(S.cand[0] === 'w' ? '流民等不到答覆，已經走了' : D.p(+S.cand).n + '等不到答覆，已經走了'); if (S.cand[0] !== 'w') E.away(S, +S.cand); S.cand = ''; }
    all.forEach(function (o) {
      var x = o.x, j = x.job, N = nm(o), p, n, note = up(o), me = o.id === 'me';
      if (x.back && j !== 'f') { x.back--; return; }           /* 因口信離開的人 */
      if (x.inj > 0) { x.inj--; if (!x.inj) { say.push(N + '的傷好了'); x.job = 'x'; } if (!me && x.mood < 0) x.mood++; return; }
      if (j !== 'x' && j !== 'r' && j !== 'c') train(S, x, 4 * slow, me, note);
      if (j === 'x') train(S, x, 13 * slow * (!me && teach ? 1.4 : 1) * (!me ? 1 + S.el.length * 0.1 : 1), me, note);
      else if (j === 'c') { train(S, x, 4 * slow, me, note); say.push(N + '這旬親自教弟子練功'); }
      else if (j === 'r') { if (!me && x.mood < 2) x.mood++; }
      else if (j === 'b') builder++;
      else if (j === 'g') guard++;
      else if (j === 'e') {
        p = cl(0.55 + (o.lv - 3) * 0.05 + tool, 0.3, 0.93); n = Math.round((8 + o.lv * 1.5 + ri(S, 0, 4)) * (S.u.place === 1 ? 1.2 : 1));
        if (hit(S, p)) { inG += n; if (hit(S, 0.6)) S.fame += 1; say.push(N + '護送商隊：成，收銀兩 ' + n); chance(S, x, 0.15, note); }
        else { var h = hit(S, 0.4); if (h) hurt(S, x, 1, 2); big.push(N + '護送商隊：未成，沒有收到錢' + (h ? '，' + HW(x.inj) : '，人沒事')); if (h) chance(S, x, 0.2, note); }
      }
      else if (j === 'f') {
        if (!x.back) { x.back = 1; say.push(N + '接了遠鏢上路，下旬才回來'); return; }
        x.back = 0; p = cl(0.48 + (o.lv - 4) * 0.05 + tool, 0.2, 0.9); n = Math.round((24 + o.lv * 3 + ri(S, 0, 8)) * (S.u.place === 1 ? 1.2 : 1));
        if (hit(S, p)) { inG += n; S.fame += 3; big.push(N + '走完遠鏢回來：成，收銀兩 ' + n); chance(S, x, 0.25, note); }
        else { hurt(S, x, 2, 4); big.push(N + '遠鏢被劫：未成，沒有收到錢，' + HW(x.inj) + '回來'); chance(S, x, 0.3, note); }
        if (x.job === 'f') x.job = 'x';
      }
      else if (j === 'm') { if (hit(S, 0.88)) { n = 5 + S.b[3] * 4 + ri(S, 0, 3); inG += n; if (hit(S, 0.5)) S.fame += 1; say.push(N + '替鎮民看病，收銀兩 ' + n); } else big.push(N + '看病出了差錯：病人家屬上門理論，這旬沒有收入'); }
      else if (j === 'h') {
        p = cl(0.62 + o.lv * 0.03, 0.4, 0.92); n = Math.round((7 + o.lv + ri(S, 0, 4)) * (S.u.place === 4 ? 1.3 : 1));
        if (hit(S, p)) { inF += n; say.push(N + '打獵：成，得糧食 ' + n); } else { var h2 = hit(S, 0.25); if (h2) hurt(S, x, 1, 1); say.push(N + '打獵：未成，空手而回' + (h2 ? '，' + HW(x.inj) : '')); }
      }
      else if (j === 't') { if (hit(S, cl(0.6 + o.lv * 0.03, 0, 0.9))) { S.edge = 1; big.push(N + '打探到一條消息：「' + pick(S, D.RUMOR) + '」'); } else say.push(N + '打探：未成，沒有任何消息'); }
      else if (j === 'a') seek = true;
      else if (j === 'q') { var w = S.why.shift(); if (w) { n = E.whyText(w[1], w[0]); big.push(N + '花了一旬追查' + D.p(w[0]).n + '的事，查清楚了：' + n); hi.push('查清' + D.p(w[0]).n + '的事：' + n); } x.job = 'x'; }
    });
    if (seek) E.seek(S, big, hi); E.metTick(S, big); E.fade(S); E.susTick(S); S.hp = 2; S.tog = 0; if (S.hid === 2) S.hid = 0; S.dis.concat(S.el).forEach(function (x) { x.bw = 0; });
    S.el.forEach(function (x) { if (x.inj > 0) x.inj--; train(S, x, 13, false, up({ id: x.id })); });
    /* 閱歷與契機 */
    S.ex = Math.min(360, S.ex + 6 + (S.ux ? 6 : 0)); S.ux = 0;
    if (S.m.lv % 3 === 0 && S.m.xp >= 10000 && !S.gate && S.m.lv <= 18 && !S.m.inj) { S.stuck = Math.min(99, S.stuck + 1); chance(S, S.m, 0.06 + 0.05 * S.stuck, up({ id: 'me' })); }
    /* 建設 */
    if (S.pj >= 0) {
      S.pw -= builder + works;
      if (S.pw <= 0) { S.b[S.pj]++; S.fame += 2; big.push(D.B[S.pj].n + '完工，現在' + E.LV[S.b[S.pj]]); S.pj = -1; S.pw = 0; all.forEach(function (o) { if (o.x.job === 'b') o.x.job = 'x'; }); }
      else say.push(D.B[S.pj].n + (builder + works ? '還在蓋' : '停工，沒有人出工'));
    }
    if (S.b[4]) { inG += S.b[4] * 3; say.push('鑄兵房修農具，收銀兩 ' + S.b[4] * 3); }
    S.fame += S.b[0];
    /* 雜役種糧，冬天沒有收成 */
    var mo = E.month(S.t), winter = mo === 10 || mo === 11 || mo === 0; if (!winter) inF += Math.round(S.w * 1.5 * crop);
    kd(function () { tickQ(S, big, say); E.darkTick(S, big, hi); });
    /* 每旬小事 */
    var ev = event(S, guard, big); inG += ev.g > 0 ? ev.g : 0; outG += ev.g < 0 ? -ev.g : 0; inF += ev.f > 0 ? ev.f : 0; outF += ev.f < 0 ? -ev.f : 0;
    /* 開銷 */
    var up1 = E.upkeep(S), eat = E.heads(S); outG += up1; outF += eat;
    S.g += inG - outG; S.f += inF - outF;
    if (S.g < 0) { outG += S.g; S.g = 0; S.dis.forEach(function (x) { x.mood = cl(x.mood - 1, -5, 5); }); big.push('銀兩見底，弟子有怨言'); }
    if (S.f < 0) { outF += S.f; S.f = 0; S.hungry = Math.min(9, S.hungry + 1); big.push('斷糧第 ' + S.hungry + ' 旬'); if (S.hungry >= 2) S.dis.forEach(function (x) { x.mood = cl(x.mood - 1, -5, 5); }); if (S.w > 0) { var q = Math.min(S.w, 2); S.w -= q; big.push(q + ' 名雜役離開'); } }
    else S.hungry = 0;
    /* 求去 */
    var lv = S.dis.filter(function (x) { return x.mood <= -4 && !x.back && x.lo !== 2 && x.lo !== 3 && !(x.id === 2 && E.flag(S, 9)); })[0];
    if (lv && hit(S, [0.5, 0.4, 0.2, 0.05][E.bst(lv)])) { E.drop(S, lv.id); big.unshift(D.p(lv.id).n + '離開門派，不回來了；' + E.whyText(0, lv.id)); hi.push(D.p(lv.id).n + '離開門派'); }
    var kd2 = function (fn) { var a = S.g, b = S.f; fn(); if (S.g < a) outG += a - S.g; if (S.f > b) inF += S.f - b; };   /* 帳已結過，之後少掉的銀兩補記支出 */
    kd2(function () { E.plot(S, 1 / 3, big, hi, false); E.loveTick(S, 1 / 3, big, hi, false); });
    /* 投奔 */
    if (!S.cand) {
      var pr = 0.03 + S.b[5] * 0.03 + E.fame(S.fame) * 0.02 + (S.u.place === 0 ? 0.03 : 0);   /* 寫好的十四位不會自己上門，要下山去遇見 */
      if (S.dis.length < 6 && hit(S, pr)) { S.cand = String(E.newId(S)); big.push(E.candText(S) + '，人在山門外等門主答覆'); }
    }
    if (S.m.job === 'a') S.m.job = 'x';
    S.dis.forEach(function (x) { if (x.job === 'm' && !S.b[3]) x.job = 'x'; });
    S.fame = cl(S.fame, 0, 9999); S.g = cl(S.g, 0, 9999); S.f = cl(S.f, 0, 999);
    /* 階段 */
    var st = S.stage; if (st === 0 && S.b[0] >= 1 && S.dis.length >= 3 && S.fame >= 25) S.stage = 1;
    if (S.stage === 1 && st === 1 && S.fame >= 80 && S.win && S.b.filter(function (b) { return b >= 2; }).length >= 2) S.stage = 2;
    if (S.stage > st) { big.unshift('門派正式稱得上「' + D.STAGE[S.stage] + '」'); hi.push('門派稱得上「' + D.STAGE[S.stage] + '」'); }
    if (E.month(S.t) === 0 && S.t % 3 === 0) kd2(function () { E.newYear(S, big, hi, say); });
    if (E.pearl(S.t) > E.pearl(S.t - 1)) hi.push('珠子進入「' + D.PEARL[E.pearl(S.t)] + '」');
    if (E.pearl(S.t) > E.pearl(S.t - 1)) big.unshift('珠子起了變化，進入「' + D.PEARL[E.pearl(S.t)] + '」：' + D.PEARL_NOTE[E.pearl(S.t)] + '，這件事只有門主自己知道');
    var kin = nextKx(S);
    var sum = { gi: inG, go: outG, fi: inF, fo: outF, dg: S.g - g0, df: S.f - f0 };
    var head = '過旬，現在是' + E.date(S.t) + '。';
    var money = '這旬銀兩收入合計 ' + inG + ' 兩、支出合計 ' + outG + ' 兩；糧食進 ' + inF + '、出 ' + outF + '，都已入帳。';
    var body = (big.length ? '重點演：' + big[0] + '。' + big.slice(1).map(function (s) { return s + '。'; }).join('') : '');
    var rest = say.length ? '其他一句帶過：' + say.join('；') + '。' : '';
    return { say: head + kpre + body + rest + money + (kin ? kxArrive(S) : ''), log: klog.concat(big, say, kin ? ['口信「' + kin.n + '」：' + E.kxBy(S) + '在等答覆'] : []), hi: hi, sum: sum };
  };
  function event(S, guard, big) {
    var W = function (e) { return e.w * (e.k === 'refugee' && E.flag(S, 3) || e.k === 'thanks' && E.flag(S, 8) ? 2 : 1); }, tot = D.EV.reduce(function (a, e) { return a + W(e); }, 0), r = rnd(S) * tot, k = 'none', o = { g: 0, f: 0 }, n, x;
    for (var i = 0; i < D.EV.length; i++) { r -= W(D.EV[i]); if (r < 0) { k = D.EV[i].k; break; } }
    var home = S.dis.filter(function (d) { return !d.back && !d.inj; });
    if (k === 'thief') { if (guard || S.b[0] >= 2) { S.fame += 1; big.push('夜裡有賊摸上山，被守山的人趕跑，沒有損失'); } else { n = Math.min(S.g, ri(S, 3, 7)); o.g = -n; if (n) big.push('夜裡有賊摸上山，偷走銀兩 ' + n + '，沒有抓到人'); } }
    else if (k === 'rain') { if (S.pj >= 0) { S.pw++; big.push('連日大雨，工程拖慢'); } else { n = Math.min(S.f, ri(S, 2, 6)); o.f = -n; if (n) big.push('連日大雨，倉裡發霉丟掉糧食 ' + n); } }
    else if (k === 'merchant') { n = ri(S, 4, 9); o.g = n; big.push('過路商隊借宿一晚，留下銀兩 ' + n); }
    else if (k === 'refugee') { n = Math.min(ri(S, 1, 3), E.cap(S) - S.w); if (n > 0 && !S.cand) { S.cand = 'w' + n; big.push(n + ' 名流民想留下來當雜役，在山門外等門主答覆'); } }
    else if (k === 'sick') { x = home.length ? pick(S, home) : null; if (x) { if (S.b[3]) big.push(D.p(x.id).n + '染了風寒，藥房有藥，已經退燒'); else { x.inj = 1; x.job = 'r'; big.push(D.p(x.id).n + '染了風寒，要躺一旬'); } } }
    else if (k === 'thanks') { n = ri(S, 3, 8); o.f = n; S.fame += 1; big.push('山下農家送來糧食 ' + n + '，謝門裡先前幫忙'); }
    else if (k === 'quarrel') { if (home.length >= 2) { x = home[0].mood <= home[1].mood ? home[0] : home[1]; x.mood = cl(x.mood - 1, -5, 5); big.push(D.p(home[0].id).n + '和' + D.p(home[1].id).n + '為了分工吵起來，還沒和好'); } }
    else if (k === 'beast') { if (guard) { n = ri(S, 6, 10); o.f = n; big.push('野豬闖進菜地，被守山的人打死，得糧食 ' + n); } else { n = Math.min(S.f, ri(S, 3, 7)); o.f = -n; if (n) big.push('野豬闖進菜地，毀掉糧食 ' + n); } }
    else if (k === 'spar') { x = home.length ? pick(S, home) : null; if (x) { x.mood = cl(x.mood + 1, -5, 5); S.fame += 1; big.push('路過的武人來切磋，' + D.p(x.id).n + '和他打成平手，彼此服氣'); } }
    else if (k === 'old') { x = home.length ? pick(S, home) : null; if (x) big.push(D.p(x.id).n + '收到舊識託人帶來的口信，看完沒有說內容'); }
    return o;
  }
  /* ---------- 當場判定：動手、交涉、潛入、打聽。戰鬥制度定案（M4）前先一擲定勝負 ---------- */
  E.ACT = { fight: '動手', talk: '交涉', sneak: '潛入', ask: '打聽' };
  E.DIFF = [['容易', 0.8], ['普通', 0.6], ['困難', 0.38], ['極難', 0.15]];
  E.actP = function (S, id, kind, arg) {
    var x = E.who(S, id); if (!x) return 0; var lv = id === 'me' ? E.mlvEff(S) : x.lv;
    if (kind === 'fight') return cl(0.5 + (lv - arg) * 0.15 - (x.inj ? 0.2 : 0), 0.05, 0.95);
    return cl(E.DIFF[arg][1] + (kind === 'sneak' ? (lv - 4) * 0.03 : 0) - (x.inj ? 0.1 : 0), 0.05, 0.95);
  };
  E.act = function (S, id, kind, arg, foe) {
    var p = E.actP(S, id, kind, arg), ok = hit(S, p), N = E.nameOf(S, id), x = E.who(S, id), up = '', first = !S.used, s;
    foe = foe || '對方'; S.used = 1; S.ux = 1;
    var note = function (y, k) { up = N + (k === 2 ? '在生死關頭抓住了跨入' + E.realm(y.lv + 1) + '的契機，要閉關才衝得過去。' : '在生死關頭抓住契機，跨入' + E.realm(y.lv) + '。'); };
    if (kind === 'fight') {
      if (ok) { if (first) { S.fame = cl(S.fame + (arg >= 7 ? 4 : 2), 0, 9999); } S.win = 1; s = '動手，結果：勝。' + N + '打贏' + foe + '（' + E.big(arg) + '），' + pick(S, ['三合之內分出高下', '硬拚之後佔了上風', '抓住一個破綻得手']) + '，沒有受重傷。沒有得到錢糧物品。'; chance(S, x, 0.12, note); }
      else { hurt(S, x, 1, arg - x.lv >= 4 ? 4 : 2); s = '動手，結果：敗。' + N + '打不過' + foe + '（' + E.big(arg) + '），' + pick(S, ['兵器被震脫手', '被看穿起手，挨了重重一下', '第二合就跟不上對方的步子']) + '，' + HW(x.inj) + '，要養 ' + x.inj + ' 旬。'; chance(S, x, 0.2, note); }
    } else {
      var A = E.ACT[kind];
      s = A + '，結果：' + (ok ? '成。' + N + { talk: '說動了' + foe + '，對方讓了一步，但開口要一個人情', sneak: '沒有被發現，看清了裡面的情形，沒有帶走東西', ask: '問到了要問的事' }[kind] + '。' : '未成。' + { talk: foe + '不肯讓步，話說到這裡為止', sneak: N + '半途被發現，只能退回來，沒有拿到任何東西，也沒有看到有用的線索', ask: N + '沒有問到任何線索' }[kind] + '。');
    }
    return { ok: ok, p: p, say: s + up };
  };
  /* ---------- AI 回覆的記錄：只收心情與見到珠子 ---------- */
  E.applyRec = function (S, rec) {
    var out = [];
    (rec.mood || []).forEach(function (m) {
      var x = S.dis.filter(function (d) { return D.p(d.id).n === m[0]; })[0]; if (!x || x.mv || !m[1]) return;   /* 每旬每人最多變 1 */
      x.mv = 1; x.mood = cl(x.mood + (m[1] > 0 ? 1 : -1), -5, 5); out.push(m[0] + '心情 ' + (m[1] > 0 ? '+1' : '-1'));
    });
    (rec.saw || []).forEach(function (n) { var k = E.glimpse(S, n); if (k) out.push(n + (k === 1 ? '看見珠子發光，起了疑心' : '又看見珠子，知情了')); });
    return out;
  };
  E.saw = function (S, n) { n = String(n || '').replace(/[|,;〕〔\s]/g, '').slice(0, 6); if (!n || n === S.u.name || n === '無' || n === '名字' || S.know.indexOf(n) >= 0 || S.know.length >= 8) return false; S.know.push(n); return true; };
  /* 由這局的底與編號算出的固定機率，不寫進存檔 */
  E.mix = function (a, b, c) { var h = (a ^ Math.imul(b + 7, 2654435761) ^ Math.imul(c + 3, 1597334677)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12; h = Math.imul(h, 0x297a2d39) >>> 0; return ((h ^ h >>> 15) >>> 0) / 4294967296; };
  E.rnd = rnd; E.LV = ['未建', '一級', '二級', '三級'];
  /* ---------- 年紀、來去 ---------- */
  E.year = function (t) { return 24 + Math.floor(t / 36); };
  E.age = function (S, id) { if (id === 'me') return S.u.age + E.year(S.t) - 24; var P = D.p(id), x = E.who(S, id); if (P.born != null) return E.year(S.t) - P.born; return P.age + E.year(S.t) - (P.gen ? E.year(x ? x.j : S.t) : 24); };
  E.kid = function (S, id) { return !!D.p(id).gen && D.p(id).age < 18; };      /* 認識門主時未滿十八：永遠只有師徒、親人之情 */
  E.away = function (S, id) { S.gone = S.gone.filter(function (i) { return i !== id; }); S.gone.push(id); var g = S.gone.filter(function (i) { return i >= 100; }); if (g.length > 6) S.gone.splice(S.gone.indexOf(g[0]), 1); };
  E.drop = function (S, id) { S.dis = S.dis.filter(function (x) { return x.id !== id; }); S.el = S.el.filter(function (x) { return x.id !== id; }); E.away(S, id); K(S).eye = K(S).eye.filter(function (i) { return i !== id; }); if (S.dep.id === id) S.dep = { id: -1, n: 0 }; };
  E.whyText = function (c, id) { var t = D.WHY[c]; return id != null && D.p(id).sex === '女' ? t.replace(/^他/, '她').replace(/，他/g, '，她') : t; };
  E.newId = function (S) {
    var used = D.P.map(function (p) { return p.n; }).concat([S.u.name], S.know, S.gone.concat(S.dis.map(function (x) { return x.id; }), S.el.map(function (x) { return x.id; }), (S.kids || []).map(function (k) { return k.id; }), (S.met || []).map(function (m) { return m[0]; })).map(function (i) { return D.p(i).n; })), i;
    for (var k = 0; k < 40; k++) { i = ri(S, 100, 46655); if (used.indexOf(D.gen(i).n) < 0) break; } return i;
  };
  E.$ = { ri: ri, hit: hit, pick: pick, cl: cl, grow: grow, chance: chance, hurt: hurt, HW: HW, moodBy: moodBy, tickQ: tickQ, pron: pron };
  G.ZME = E;
})(typeof window === 'undefined' ? globalThis : window);
