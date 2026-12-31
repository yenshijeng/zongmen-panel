/* 閉關與歲月：逐月結算、託付、敲門、非出關不可、私心、過年、奪權。純函式，不碰畫面 */
(function (G) {
  var D = G.ZMD, E = G.ZME, X = E.$, ri = X.ri, hit = X.hit, pick = X.pick, cl = X.cl, CN = ['一', '二', '三', '四', '五'];
  var N = function (S, id) { return E.nameOf(S, id); }, big = function (lv) { return Math.floor((lv - 1) / 3); }, all = function (S) { return S.dis.concat(S.el); };
  var home = function (S) { return all(S).filter(function (x) { return !x.back; }); }, adult = function (S) { return function (x) { return E.age(S, x.id) >= 16; }; };
  var mix = E.mix;
  /* 私心：0 沒有 1 想出頭 2 貪財 3 另有主子 4 記著舊仇 5 惦記珠子。由這局的底與編號算出，不寫進存檔，也不告訴 AI */
  E.heart = function (S, id) { return D.p(id).kin ? 0 : mix(S.sd, id, 1) < 0.17 ? 1 + Math.floor(mix(S.sd, id, 2) * 5) : 0; };
  E.life = function (S, x) { var b = big(x.lv); return 62 + Math.floor(mix(S.sd, x.id, 3) * 27) + (b >= 6 ? 60 : b >= 5 ? 30 : b >= 4 ? 10 : 0) - 2 * (x.sc || 0); };
  /* 壞事的來由。known＝有人知道；不知道就記下來，花一旬可以查清 */
  function blame(S, id, code, known) { if (known) return '；原因是' + E.whyText(code, id); S.why = S.why.filter(function (w) { return w[0] !== id; }); S.why.push([id, code]); if (S.why.length > 4) S.why.shift(); return '；原因不明'; }

  /* ---------- 過年：長一歲、發年例、老死 ---------- */
  E.newYear = function (S, bigs, hi, say) {
    var c = S.dis.reduce(function (s, x) { return s + 2 + x.lv * 2; }, 0) + S.el.length * 30 + S.w * 2 + S.b.reduce(function (a, b) { return a + b * b * 3; }, 0) + Math.floor(Math.max(0, S.g - 600) * 0.15), p = Math.min(S.g, c); S.g -= p;
    if (p < c) { S.dis.forEach(function (x) { X.moodBy(S, x.id, -1); }); say.push(p ? '過年只發得出銀兩 ' + p + ' 的年例，大家嘴上不說' : '過年發不出年例，大家嘴上不說'); } else say.push('過年發年例、修房子，用掉銀兩 ' + p);
    all(S).forEach(function (x) {
      var a = E.age(S, x.id), n = N(S, x.id); if (a > E.life(S, x)) { E.drop(S, x.id); bigs.unshift(n + '過世了，享年 ' + a + ' 歲，走得安詳'); hi.push(n + '過世，享年 ' + a + ' 歲'); }
      else if (a >= 60 && a >= E.life(S, x) - 3) say.push(n + pick(S, ['夜裡常咳', '上山要歇兩次', '開始記不清昨天的事', '把兵器收進了箱子']));
    });
    E.kidYear(S, bigs, hi, say); E.darkYear(S, say);
  };

  /* ---------- 私心一步步發展。回傳 'pearl' 表示有人對閉關中的門主下手 ---------- */
  function sign(S, x) { return pick(S, D.SIGN).replace(/\{n\}/g, N(S, x.id)); }
  E.plot = function (S, mon, bigs, hi, closed) {
    var r = ''; all(S).forEach(function (x) {
      if (x.back || !S.fk && (x.lo === 2 || x.lo === 3) || E.age(S, x.id) < 18 || S.t - x.j < 36 || !E.who(S, x.id)) return; var h = E.heart(S, x.id), n = N(S, x.id), v;
      if (!h) { if (hit(S, 0.003 * mon)) bigs.push(sign(S, x)); return; }
      if (x.st < 3) { if (hit(S, 0.034 * mon * (x.mood >= 3 ? 0.7 : 1) * [1, 1, 0.7, 0.45][E.bst(x)] * (closed ? 1.4 : 1))) { x.st++; if (x.st < 3) bigs.push(sign(S, x)); } return; }
      if (h === 1) {                                             /* 想出頭：代掌門時不交還（見 closeEnd）；等太久就帶人走 */
        if (S.cl && S.cl.dep === x.id || !hit(S, 0.03 * mon)) return; var f = S.dis.filter(function (y) { return y !== x && y.mood < 0 && !y.back; })[0]; E.drop(S, x.id); if (f) E.drop(S, f.id);
        bigs.unshift(n + '帶著' + (f ? N(S, f.id) : '兩名雜役') + '下山，自立門戶去了' + blame(S, x.id, 5, true)); if (!f) S.w = Math.max(0, S.w - 2); hi.push(n + '自立門戶');
      } else if (h === 2) { if (!hit(S, 0.12 * mon) || S.g < 40) return; v = Math.round(S.g * (0.4 + X.ri(S, 0, 2) / 10)); S.g -= v; E.drop(S, x.id); bigs.unshift(n + '半夜走了，庫房少了銀兩 ' + v + blame(S, x.id, 6, hit(S, 0.5))); hi.push(n + '捲走銀兩 ' + v); }
      else if (h === 3) { if (!hit(S, 0.12 * mon)) return; S.fame = Math.max(0, S.fame - 10); E.drop(S, x.id); bigs.unshift(n + '不見了，門裡的底細跟著外流，名望受損' + blame(S, x.id, 7, hit(S, 0.4))); hi.push(n + '叛出門派'); }
      else if (h === 4) {
        var t = S.dis.filter(function (y) { return y !== x && !y.back && E.age(S, y.id) >= 16; }); if (!t.length || !hit(S, 0.12 * mon)) return; t = pick(S, t); E.drop(S, x.id);
        if (hit(S, 0.35)) { E.drop(S, t.id); bigs.unshift(n + '夜裡殺了' + N(S, t.id) + '，逃下山去' + blame(S, x.id, 8, hit(S, 0.4))); hi.push(N(S, t.id) + '死在' + n + '手裡'); }
        else { t.inj = Math.max(t.inj, 4); t.job = 'r'; t.sc = Math.min(9, t.sc + 1); bigs.unshift(n + '夜裡刺傷' + N(S, t.id) + '，逃下山去' + blame(S, x.id, 8, hit(S, 0.4))); hi.push(n + '刺傷' + N(S, t.id) + '後逃走'); }
      } else if (closed && !r && hit(S, 0.12 * mon)) { E.drop(S, x.id); E.saw(S, n); S.m.inj = Math.max(S.m.inj, 3); S.m.job = 'r'; bigs.unshift(n + '趁門主閉關闖進石室搶珠子，門主負傷把' + X.pron(x.id) + '逼退，珠子還在，人逃了' + blame(S, x.id, 9, true)); hi.push(n + '闖關搶珠'); r = 'pearl'; }
    }); return r;
  };
  /* 逐出門派。真有鬼的人，事後翻得出東西；冤枉了人，其他弟子會寒心 */
  E.expel = function (S, id) {
    var x = E.who(S, id), h = E.heart(S, id) && x.st > 0, n = N(S, id); E.drop(S, id); S.why = S.why.filter(function (w) { return w[0] !== id; });
    if (h && hit(S, 0.8)) return n + '被逐出門派。收拾' + X.pron(id) + '的床鋪時，翻出了' + ['', '一張寫滿名字的名單，都是' + X.pron(id) + '拉攏過的人', '庫房鑰匙的泥模', '半封寫給別人的密信', '一塊刻著日期的舊木牌', '一張畫著門主住處的圖'][E.heart(S, id)] + '。';
    S.dis.forEach(function (y) { X.moodBy(S, y.id, -1); }); return n + '被逐出門派。' + X.pron(id) + '的東西裡沒有翻出任何可疑的，弟子們都看在眼裡，心情 −1。';
  };
  E.elderNo = function (S, id) { var x = S.dis.filter(function (y) { return y.id === id; })[0]; return !x ? '不是核心弟子' : S.el.length >= 4 ? '長老已有四位' : S.t - x.j < 360 ? '入門要滿十年' : x.lv < 7 ? '要到罡氣境' : x.back ? '人不在山上' : ''; };
  E.elder = function (S, id) { var e = E.elderNo(S, id); if (e) return e; var x = E.who(S, id); S.dis.splice(S.dis.indexOf(x), 1); x.job = 'x'; x.mood = cl(x.mood + 1, -5, 5); S.el.push(x); return ''; };

  /* ================= 閉關 ================= */
  E.closeNo = function (S) { return S.cl ? '已經在閉關' : S.us >= 0 ? '掌門之位還沒收回來' : S.t < E.T0 + 9 ? '門派剛立，前三個月離不開人' : S.m.inj ? '傷還沒好' : ''; };
  E.deps = function (S) { return home(S).filter(function (x) { return !x.inj && E.age(S, x.id) >= 16; }); };
  E.closeMax = function (S) { return E.deps(S).length ? D.CAPM[big(S.m.lv)] : Math.max(1, E.br(S)); };
  E.br = function (S) { return S.gate ? (S.m.lv < 12 ? 1 : 3) : 0; };         /* 衝關要的月數 */
  E.exMon = function (S) { return Math.floor(S.ex / D.COST[big(S.m.lv)]); };   /* 閱歷還能撐幾個月 */
  var P = function (S) { return S.t < 116 ? 0 : S.t < 440 ? 1 : 2; };
  /* 閉關前看得出來的隱憂 */
  E.risks = function (S, mo) {
    var r = [], fm = Math.floor(S.f / (E.heads(S) * 3)), ex = E.exMon(S); all(S).forEach(function (x) { if (x.mood <= -2) r.push(N(S, x.id) + (x.mood <= -4 ? '想離開' : '心裡有怨')); if (x.inj) r.push(N(S, x.id) + '還在養傷'); });
    if (fm < 2 && S.g < 60) r.push(fm ? '存糧只夠吃 ' + fm + ' 個月，銀兩也不多' : '存糧吃不到一個月，銀兩也不多'); if (S.g < E.upkeep(S) * 3) r.push('銀兩付不了一個月的開銷'); if (S.pj >= 0) r.push(D.B[S.pj].n + '還沒蓋好，會慢慢蓋');
    if (S.m.lv % 3 === 0 && S.m.xp >= 10000 && !S.gate) r.push('你差一個契機，現在閉關不會有進境'); else if (ex < mo) r.push('閱歷只夠撐 ' + ex + ' 個月，再久進境只剩四分之一'); if (!E.deps(S).length) r.push('沒有人可以託付，最多一個月，也較容易出事');
    if (S.why.length) r.push('還有來由不明的事沒查：' + S.why.map(function (w) { return D.p(w[0]).n; }).join('、')); if (E.K(S).on) r.push('口信還沒答覆，閉關後就當作不答'); if (S.cand) r.push('山門外還有人等答覆，閉關後就走了'); return r;
  };
  /* 順利的話能練到哪裡，只算門主自己 */
  E.estimate = function (S, mo) {
    var T = E.cp({ m: S.m, ex: S.ex, b: S.b, u: S.u, gate: S.gate }), br = E.br(S), lv = T.m.lv, i, c; if (lv % 3 === 0 && T.m.xp >= 10000 && !S.gate) return '差一個契機，不會有進境';
    for (i = 0; i < mo; i++) { c = D.COST[big(T.m.lv)]; var f = T.ex >= c; T.ex = Math.max(0, T.ex - c); if (br > 0) { if (!--br) { T.m.lv++; T.m.xp = 0; } } else X.grow(T, T.m, f ? 1 : 0.25, true); }
    return T.m.lv > lv ? '順利的話升到' + E.realm(T.m.lv) + (T.m.xp >= 10000 ? '，練滿' : '') : '這一小階從 ' + Math.floor(S.m.xp / 100) + '% 練到 ' + Math.floor(T.m.xp / 100) + '%';
  };
  E.closeStart = function (S, mo, dep, pol) {
    var e = E.closeNo(S), pre = ''; if (e) return { err: e }; if (mo > E.closeMax(S)) return { err: '這個境界一次最多閉關 ' + E.closeMax(S) + ' 個月' }; if (mo < E.br(S)) return { err: '衝關至少要 ' + E.br(S) + ' 個月' };
    if (dep >= 0 && !E.deps(S).some(function (x) { return x.id === dep; })) return { err: '這個人現在不能代掌門' }; if (dep < 0 && E.deps(S).length) return { err: '請選一位代掌門' };
    var logs = []; if (E.K(S).on) { var z = E.answer(S, D.KX[S.k.on.i].def, null, true); pre = z.say; logs.push(z.log); } if (S.cand) { if (S.cand[0] !== 'w') E.away(S, +S.cand); S.cand = ''; }
    S.dis.forEach(function (x) { if (x.job === 'f' && x.back) { x.back = 0; S.g = cl(S.g + 24, 0, 9999); } x.job = x.inj ? 'r' : 'x'; }); S.m.job = 'x';
    S.cl = { mo: mo, done: 0, dep: dep, pol: pol, br: E.br(S), g0: S.g, f0: S.f, t0: S.t, pend: null, ev: [] }; return { pre: pre, logs: logs };
  };
  function month(S) {
    var C = S.cl, ev = C.ev, Dp = C.dep >= 0 ? D.DEP[D.p(C.dep).tr] : [2, 2, 0.5, 0.8, 1.2], Po = D.POL[C.pol], ph = P(S), tmp = [], hi = [], say = [], i, m = S.m, a, n;
    var put = function (p, s, h) { ev.push([p, s, S.t, h || '']); }, name = function (x) { return N(S, x.id); };
    for (i = 0; i < 3; i++) {
      S.t++; all(S).forEach(function (x) { if (x.back) x.back--; if (x.inj > 0) { x.inj--; if (!x.inj && x.job === 'r') x.job = 'x'; } }); X.tickQ(S, tmp, say);
      E.metTick(S, tmp); E.susTick(S);
      if (E.month(S.t) === 0 && S.t % 3 === 0) { var nb = [], nh = []; E.newYear(S, nb, nh, say); nb.forEach(function (s, i) { put(0, s, i ? '' : nh.join('；')); }); if (!nb.length && nh.length) put(6, nh.join('；'), nh.join('；')); }
      if (E.pearl(S.t) > E.pearl(S.t - 1)) put(4, '珠子進入「' + D.PEARL[E.pearl(S.t)] + '」：' + D.PEARL_NOTE[E.pearl(S.t)], '珠子進入「' + D.PEARL[E.pearl(S.t)] + '」');
    }
    tmp.forEach(function (s) { put(6, s); }); say.forEach(function (s) { put(7, s); }); tmp = []; hi = [];
    C.done++; E.fade(S); var lb = [], lh = []; E.loveTick(S, 1, lb, lh, true); E.darkTick(S, lb, lh, true); lb.forEach(function (s, i) { put(/和離|下山種田/.test(s) ? 1 : 4, s, i ? '' : lh.join('；')); });
    /* 門主練功 */
    var c = D.COST[big(m.lv)], full = S.ex >= c; S.ex = Math.max(0, S.ex - c);
    if (C.br > 0) { if (!--C.br) { m.lv++; m.xp = 0; S.gate = 0; S.stuck = 0; put(4, '門主衝關成功，跨入' + E.realm(m.lv), '門主跨入' + E.realm(m.lv)); } }
    else X.grow(S, m, full ? 1 : 0.25, true, function (x) { put(4, '門主進境，升到' + E.realm(x.lv)); });
    /* 門人練功 */
    var note = function (x, j) { put(j || x.lv % 3 === 1 ? 4 : 5, name(x) + (j ? '抓住契機，跨入' : '進境，升到') + E.realm(x.lv), j ? name(x) + '跨入' + E.realm(x.lv) : ''); };
    home(S).forEach(function (x) { if (x.inj) return; X.grow(S, x, 0.6 * (1 + S.el.length * 0.1), false, note); X.chance(S, x, 0.05, note); });
    /* 錢糧 */
    var w = S.dis.filter(function (x) { return !x.back && !x.inj && adult(S)(x); }), inc = Math.round((w.reduce(function (s, x) { return s + 8 + x.lv * 0.4; }, 0) + S.b[4] * 9 + S.b[3] * 6) * Dp[3] * Po.g), out = E.upkeep(S) * 3, mo = E.month(S.t), winter = mo === 10 || mo === 11 || mo === 0, eat = E.heads(S) * 3;
    S.g += inc - out; if (S.g < 0) { S.g = 0; S.dis.forEach(function (x) { if (hit(S, 0.4)) X.moodBy(S, x.id, -1); }); if (!C.poor) { C.poor = 1; put(6, '庫房見底，發不出月錢'); } }
    S.f += (winter ? 0 : Math.round(S.w * 4.5)) - eat; if (S.f < eat) { n = Math.min(S.g, Math.ceil((eat - S.f) / E.price(S))); S.g -= n; S.f += n * E.price(S); }
    if (S.f < 0) { S.f = 0; S.hungry = Math.min(9, S.hungry + 3); S.dis.forEach(function (x) { X.moodBy(S, x.id, -1); }); n = Math.min(S.w, 2); S.w -= n; put(2, '斷糧了' + (n ? '，' + n + ' 名雜役離開' : ''), '門裡斷糧'); } else S.hungry = 0;
    S.f = cl(S.f, 0, 999); S.g = cl(S.g, 0, 9999); S.fame = cl(S.fame + S.b[0] + Po.f, 0, 9999);
    if (S.pj >= 0) { S.pw -= Math.floor(S.w / 3) * 2 + 2; if (S.pw <= 0) { S.b[S.pj]++; put(5, D.B[S.pj].n + '完工，現在' + E.LV[S.b[S.pj]]); S.pj = -1; S.pw = 0; } }
    /* 人心、來去 */
    S.dis.slice().forEach(function (x) {
      if (hit(S, 0.12)) x.mood = cl(x.mood + (C.dep === x.id ? 0 : C.dep >= 0 && D.p(C.dep).tr === 2 ? 1 : C.dep >= 0 && D.p(C.dep).tr === 1 && hit(S, 0.6) ? -1 : x.mood > 0 ? -1 : x.mood < 0 ? 1 : 0), -5, 5); if (C.done > 6 && hit(S, 0.05)) x.mood = cl(x.mood - 1, -5, 5);
      if (x.back || x.id === C.dep) return; var k = 0.0045 * Dp[4] * (x.mood <= -4 ? 40 : x.mood < 0 ? 1.6 : x.mood >= 3 ? 0.3 : 1) * (S.hungry ? 3 : 1) * [1, 0.85, 0.4, 0.08][E.bst(x)];
      if (adult(S)(x) && x.lo !== 2 && x.lo !== 3 && hit(S, k)) { a = S.hungry ? 3 : x.mood <= -2 ? 0 : pick(S, [1, 2, 4]); E.drop(S, x.id); put(1, name(x) + '走了' + blame(S, x.id, a, x.mood <= -4 || hit(S, 0.65)), name(x) + '離開門派'); }
      else if (adult(S)(x) && hit(S, 0.0012 * Po.r)) { a = x.sc > 1 ? 13 : pick(S, [12, 14]); E.drop(S, x.id); put(0, name(x) + '死了；原因是' + D.WHY[a], name(x) + '身故'); }
    });
    if (hit(S, 0.05 * Dp[2] * Po.j * (1 + S.b[5] * 0.2) * (S.dis.length < 3 ? 3 : 1))) {
      if (S.dis.length < 6) { var id = E.newId(S), Q = D.p(id); S.dis.push(E.mk(S, id)); put(3, '收了一個新人' + Q.n + '（' + Q.sex + '，' + E.age(S, id) + ' 歲，' + Q.from + '）', Q.n + '入門'); }
      else if (S.w < E.cap(S)) { S.w++; put(7, '多了一名雜役'); }
    } else if (S.w < E.cap(S) && S.f > eat * 2 && hit(S, 0.12)) S.w++;
    var r = E.plot(S, 1, tmp, hi, true); hi.reverse(); tmp.forEach(function (s, i) { put(hi.length && i < hi.length ? 1 : 6, s, hi[i]); }); if (r) return { stop: 'force' };
    if (C.dep >= 0 && !E.who(S, C.dep)) { put(2, '代掌門的人不在了，門裡沒有人主事'); return { stop: 'force' }; }
    /* 大事與敲門 */
    var f = [0.01, 0.02, 0.025][ph] * Dp[1] * Po.r, kn = [0.1, 0.08, 0.07][ph] * Dp[0] * Po.r, x = E.rnd(S);
    if (x < f) { force(S, put); return { stop: 'force' }; } if (x < f + kn && C.done < C.mo) { C.pend = knock(S); if (C.pend) return { stop: 'knock' }; } return null;
  }
  /* 非出關不可的事 */
  function force(S, put) {
    var C = S.cl, h = home(S).filter(adult(S)), can = h.filter(function (x) { return !x.inj; }), k = E.rnd(S), v, u, f, a, b;
    if (k < 0.5 || !h.length) {
      var av = h.length ? h.reduce(function (s, x) { return s + x.lv; }, 0) / h.length : 3, foe = cl(Math.round(av) + ri(S, 0, 3), 4, 15), d = C.dep >= 0 ? E.who(S, C.dep).lv : 2, why = E.K(S).fl.some(function (i) { return i === 0 || i === 6 || i === 10 || i === 11; }) ? 11 : 10;
      if (E.darkGuard(S)) { S.fame += 5; put(2, '山門被攻打，那個只管掃地的雜役走出來，一個人把來的人都打退了，領頭的是' + E.realm(foe) + '。第二天他不見了；原因是' + D.WHY[why], '掃地的雜役擋下一次攻山'); }
      else if (hit(S, cl(0.5 + (d - foe) * 0.1 + S.b[0] * 0.08 + can.length * 0.04, 0.1, 0.9))) { S.fame += 5; if (can.length) { a = pick(S, can); X.hurt(S, a, 2, 4); } put(2, '山門被攻打，擋下來了' + (a ? '，' + N(S, a.id) + X.HW(a.inj) : '') + '，領頭的是' + E.realm(foe) + '；原因是' + D.WHY[why], '擋下一次攻山'); }
      else {
        v = Math.round(S.g * ri(S, 30, 50) / 100); f = Math.round(S.f * ri(S, 20, 40) / 100); S.g -= v; S.f -= f; S.fame = Math.max(0, S.fame - 6); a = can.length ? pick(S, can) : null; var dead = a && hit(S, 0.3); if (dead) E.drop(S, a.id); else if (a) X.hurt(S, a, 3, 5);
        b = S.b.map(function (l, i) { return l > 0 ? i : -1; }).filter(function (i) { return i >= 0; }); u = b.length && hit(S, 0.4) ? pick(S, b) : -1; if (u >= 0) S.b[u]--;
        put(dead ? 0 : 2, '山門被攻破，搶走銀兩 ' + v + '、糧食 ' + f + (a ? '，' + N(S, a.id) + (dead ? '戰死' : X.HW(a.inj)) : '') + (u >= 0 ? '，' + D.B[u].n + '被砸，剩' + E.LV[S.b[u]] : '') + '。領頭的是' + E.realm(foe) + '，人已經退走；原因是' + D.WHY[why], '山門被攻破' + (dead ? '，' + N(S, a.id) + '戰死' : ''));
      }
    } else if (k < 0.7 && C.dep >= 0) { a = E.who(S, C.dep); a.inj = Math.max(a.inj, ri(S, 4, 6)); a.job = 'r'; a.sc = Math.min(9, a.sc + 1); put(2, '代掌門的' + N(S, a.id) + '倒下了，要養 ' + a.inj + ' 旬；原因是' + D.WHY[a.sc > 1 ? 13 : 17], N(S, a.id) + '倒下'); }
    else if (k < 0.88 && can.length > 1) {
      a = can.slice().sort(function (p, q) { return p.mood - q.mood; }); b = a[1]; a = a[0]; if (hit(S, 0.2)) { E.drop(S, b.id); put(0, N(S, a.id) + '和' + N(S, b.id) + '動了刀，' + N(S, b.id) + '死了，' + N(S, a.id) + '跪在院子裡等門主發落；原因是' + D.WHY[15], N(S, b.id) + '死在同門刀下'); X.moodBy(S, a.id, -2); }
      else { X.hurt(S, b, 3, 4); X.moodBy(S, a.id, -1); X.moodBy(S, b.id, -2); put(2, N(S, a.id) + '和' + N(S, b.id) + '動了刀，' + N(S, b.id) + X.HW(b.inj) + '；原因是' + D.WHY[15], N(S, a.id) + '和' + N(S, b.id) + '動刀'); }
    } else { v = Math.round(S.g * 0.15); f = Math.round(S.f * 0.3); S.g -= v; S.f -= f; put(2, '夜裡起火，燒掉糧食 ' + f + '、銀兩 ' + v + '，火剛撲滅；原因是' + D.WHY[16], '門裡失火'); }
  }
  /* 敲門：a 求見 b 戰帖 c 錢糧見底 d 病重 e 訪客 g 爭執 */
  function knock(S) {
    var C = S.cl, h = S.dis.filter(function (x) { return !x.back && x.id !== C.dep; }), o = [['b', 3], ['e', 3]], low = h.slice().sort(function (a, b) { return a.mood - b.mood; })[0], ok = h.filter(function (x) { return !x.inj; });
    if (low) o.push(['a', 3]); if (S.g < 20 || S.hungry) o.push(['c', 8]); if (ok.length) o.push(['d', 2]); if (h.length > 1) o.push(['g', 2]);
    var t = o.reduce(function (a, z) { return a + z[1]; }, 0), r = E.rnd(S) * t, k = 'e', i; for (i = 0; i < o.length; i++) { r -= o[i][1]; if (r < 0) { k = o[i][0]; break; } }
    var av = S.dis.length ? Math.round(S.dis.reduce(function (s, x) { return s + x.lv; }, 0) / S.dis.length) : 4; return { k: k, id: k === 'a' ? low.id : k === 'd' ? pick(S, ok).id : k === 'g' ? h[0].id : -1, b: k === 'g' ? h[1].id : -1, lv: k === 'b' ? cl(av + ri(S, 0, 3), 4, 15) : 0 };
  }
  E.knockInfo = function (S) {
    var q = S.cl.pend, d = S.cl.dep, by = d >= 0 ? N(S, d) : '守門的雜役', n = q.id >= 0 ? N(S, q.id) : '', m = q.b >= 0 ? N(S, q.b) : '', p = Math.round(E.fightP(S, d, q.lv) * 100);
    return { a: { by: n, id: q.id, x: '門主，我知道不該來。有些話，我只能跟你說。', out: n + '心情 +2', stay: n + '心情 −1' },
      b: { by: by, id: d, x: '有人送戰帖來，是' + E.realm(q.lv) + '的人，指名要見掌門。說三天不應，就在鎮上貼告示。', out: '出關親自應付，還沒交手', stay: by + '代你出戰，成算 ' + p + '%。贏了名望 +4，輸了受傷、名望 −4' },
      c: { by: by, id: d, x: '庫房空了，灶上只剩一鍋稀的。門主，再沒有人出面，雜役就要走光了。', out: '你出面借到銀兩 30', stay: '雜役走兩人，全體弟子心情 −1' },
      d: { by: by, id: d, x: n + '燒了三天，一直喊你。大夫說今晚過得去，才算過得去。', out: '你運功護住' + n + '，花藥錢 15 兩，人保得住，' + n + '心情 +2', stay: '能不能活看運氣' + (S.b[3] ? '，有煉丹房，多半救得回來' : '') },
      e: { by: by, id: d, x: '山下來了一位路過的前輩，說和門主有緣，只等到天黑。', out: '多兩點閱歷，名望 +2', stay: '人就走了' },
      g: { by: by, id: d, x: n + '和' + m + '鬧翻了，兩邊都說要等門主評理，誰也不肯退。', out: '兩人都服氣，心情 +1', stay: '兩人心情 −1' } }[q.k];
  };
  E.fightP = function (S, id, lv) { return id < 0 ? 0.2 : cl(0.5 + (E.who(S, id).lv - lv) * 0.15, 0.05, 0.95); };
  /* 答門外的人。out＝出關。回傳要不要結束閉關 */
  E.knockAns = function (S, out) {
    var C = S.cl, q = C.pend, x = q.id >= 0 ? E.who(S, q.id) : null, d = C.dep >= 0 ? E.who(S, C.dep) : null, n = x ? N(S, q.id) : '', m = q.b >= 0 ? N(S, q.b) : '', v, put = function (p, s, h) { C.ev.push([p, s, S.t, h || '']); }; C.pend = null;
    if (q.k === 'a') { X.moodBy(S, q.id, out ? 2 : -1); if (out) { E.bondUp(S, x, 1); E.share(S, q.id); } put(out ? 2 : 6, out ? n + '在石門外求見，門主為此出關，話還沒說' : n + '求見，門主沒有出來'); }
    else if (q.k === 'b') {
      if (out) put(2, '有人下戰帖，是' + E.realm(q.lv) + '的人，門主為此出關，還沒有交手'); else if (!d) { S.fame = Math.max(0, S.fame - 4); put(2, '有人下戰帖，門裡沒有人應戰，名望受損'); }
      else if (hit(S, E.fightP(S, C.dep, q.lv))) { S.fame += 4; S.win = 1; put(2, N(S, C.dep) + '代門主應戰，打贏了' + E.realm(q.lv) + '的對手', N(S, C.dep) + '代門主應戰得勝'); } else { S.fame = Math.max(0, S.fame - 4); X.hurt(S, d, 2, 4); put(2, N(S, C.dep) + '代門主應戰，輸給' + E.realm(q.lv) + '的對手，' + X.HW(d.inj)); }
    } else if (q.k === 'c') { if (out) { S.g += 30; put(2, '庫房空了，門主出關借到銀兩 30'); } else { v = Math.min(2, S.w); S.w -= v; S.dis.forEach(function (y) { X.moodBy(S, y.id, -1); }); put(2, '庫房空了，' + v + ' 名雜役離開，門主沒有出面'); } }
    else if (q.k === 'd') {
      if (out) { v = Math.min(15, S.g); S.g -= v; x.inj = 3; x.job = 'r'; X.moodBy(S, q.id, 2); E.bondUp(S, x, 2); E.share(S, q.id); put(2, n + '病重，門主出關運功，人保住了，要養 3 旬'); }
      else if (hit(S, S.b[3] ? 0.1 : 0.3)) { E.drop(S, q.id); S.dis.forEach(function (y) { X.moodBy(S, y.id, -1); }); put(0, n + '病死了，臨走前一直在等門主', n + '病故'); } else { x.inj = 5; x.job = 'r'; X.moodBy(S, q.id, -2); put(2, n + '大病一場，撐過來了，門主沒有去看' + X.pron(q.id)); }
    } else if (q.k === 'e') { if (out) { S.ex = Math.min(360, S.ex + 12); S.fame += 2; put(2, '一位路過的前輩指名要見門主，門主為此出關，人還在山門外'); } else put(6, '有位前輩來訪，等到天黑走了'); }
    else { v = out ? 1 : -1; X.moodBy(S, q.id, v); X.moodBy(S, q.b, v); put(out ? 2 : 6, n + '和' + m + '鬧翻，' + (out ? '門主出關評理，兩人都等著聽' : '門主沒有出面')); }
    return out;
  };
  /* 一直算到有事或期滿。回傳 'knock'、'force'、'done' */
  E.closeRun = function (S) { while (S.cl.done < S.cl.mo) { var r = month(S); if (r) return r.stop; } return 'done'; };
  /* 出關：整理這段日子，算出給 AI 的裁定 */
  E.closeEnd = function (S, how, word) {
    var C = S.cl, ev = C.ev, d = C.dep, x = d >= 0 ? E.who(S, d) : null, us = false; S.cl = null; S.hp = 2; S.tog = 0; if (!S.hid) S.hid = 2; S.dis.concat(S.el).forEach(function (y) { y.bw = 0; });
    if (C.br > 0) { S.m.xp = Math.max(0, S.m.xp - 3300); S.m.inj = Math.max(S.m.inj, 3); S.m.job = 'r'; ev.push([2, '門主衝關到一半被打斷，氣血逆行，要養 ' + S.m.inj + ' 旬', S.t, '門主衝關被打斷']); if (S.m.xp < 10000) { S.gate = 1; } }
    if (x) {
      S.dep = { id: d, n: S.dep.id === d ? S.dep.n + 1 : 1 }; x.pr = Math.min(9, x.pr + 1); var h = E.heart(S, d) === 1 && x.st >= 2, t = D.p(d).tr;
      var pu = x.lo === 3 || D.p(d).kin ? 0 : h ? 0.75 : (t === 1 || t === 3) && x.mood <= 1 && x.pr >= 2 && E.bst(x) < 3 ? (0.03 + (x.mood < 0 ? 0.06 : 0) + (x.mood <= -2 ? 0.16 : 0)) * (C.done >= 6 ? 1.6 : 1) : 0;
      if (how !== 'force' && C.done >= 3 && !x.inj && hit(S, pu)) { us = h ? '早就想自己當掌門' : '認定這段日子是自己撐過來的'; S.us = d; }
    }
    ev.sort(function (a, b) { return a[0] - b[0]; }); var top = ev.filter(function (e) { return e[0] <= 4; }).slice(0, 5); if (!top.length) top = ev.slice(0, 1); var rest = ev.filter(function (e) { return top.indexOf(e) < 0; });
    var s = '門主閉關 ' + C.done + ' 個月出關' + (how === 'done' ? '' : how === 'force' ? '，是被大事叫出來的，原本要閉 ' + C.mo + ' 個月' : '，為了門外的事提早出來') + '。現在是' + E.date(S.t) + '。' + (d >= 0 ? '這段日子代掌門的是' + N(S, d) + '（' + D.TR[D.p(d).tr] + '），方針是' + D.POL[C.pol].n + '。' : '這段日子沒有託付給誰。') + (word ? '門主閉關前交代過一句：「' + word + '」。' : '');
    s += (top.length ? '這幾件都要讓門主在這一段裡知道，由在場的人說出口：' : '重點演：') + (top.length ? top.map(function (e, i) { return CN[i] + '、' + (C.done > 1 && !/現在|還沒交手|還沒有交手|還沒說|還在山門外|等著聽|剛撲滅/.test(e[1]) ? E.xun(e[2]).replace(/[上中下]旬/, '') + '，' : '') + e[1] + '。'; }).join('') : '門裡平靜無事。'); if (us) s += '最後演：' + N(S, d) + '不肯交還掌門之位，' + X.pron(d) + us + '，當著眾人的面把話說出來，門主還沒有回應，演到' + X.pron(d) + '說完為止，不要演出結果。';
    if (rest.length) { var q = [], len = 0; rest.forEach(function (e) { if (q.length < 8 && len < 200) { q.push(e[1]); len += e[1].length; } }); s += '其他一句帶過：' + q.join('；') + '。'; }
    s += '門主現在是' + E.realm(S.m.lv) + '。帳面：銀兩從 ' + C.g0 + ' 變成 ' + S.g + '，糧食從 ' + C.f0 + ' 變成 ' + S.f + '，都已算好。珠子收在石室裡，沒有人看見。';
    var gone = ev.filter(function (e) { return e[0] < 2; }).length ? S.gone.slice(-3).map(function (i) { return D.p(i).n; }) : []; if (gone.length) s += '已經不在門裡的人：' + gone.join('、') + '，本人不能出場，但要有人說起。';
    ev.sort(function (a, b) { return a[2] - b[2]; }); return { say: s, ev: ev, us: !!us, done: C.done, mo: C.mo };
  };

  /* ================= 代掌門不肯交還 ================= */
  E.usInfo = function (S) {
    var id = S.us, x = E.who(S, id), o = S.dis.concat(S.el).filter(function (y) { return y.id !== id; }), av = o.length ? o.reduce(function (a, y) { return a + y.mood + E.bst(y) * 0.8; }, 0) / o.length : 0;
    return { id: id, talk: cl(0.4 + x.mood * 0.08 + E.bst(x) * 0.08 + (D.p(id).tr === 3 ? 0.1 : 0), 0.1, 0.85), duel: cl(0.5 + (S.m.lv - x.lv) * 0.15 - (S.m.inj ? 0.2 : 0), 0.05, 0.95), side: cl(0.5 + av * 0.14, 0.1, 0.92), go: o.filter(function (y) { return y.mood >= 1 || E.bst(y) >= 2 || y.lo === 2 || y.lo === 3 || D.p(y.id).kin; }).map(function (y) { return y.id; }) };
  };
  E.usDo = function (S, k, sect) {
    var I = E.usInfo(S), id = I.id, n = N(S, id), x = E.who(S, id), he = X.pron(id), ok, hi = ''; S.ux = 1;
    if (k === 'talk') { ok = hit(S, I.talk); if (ok) { S.us = -1; x.mood = cl(x.mood + 2, 0, 5); return { ok: ok, say: '門主和' + n + '談，結果：成。' + n + '交還掌門之位，門主當眾封' + he + '為副掌門。', hi: n + '交還掌門之位，封副掌門' }; } x.mood = cl(x.mood - 1, -5, 5); return { ok: ok, say: '門主和' + n + '談，結果：未成。' + n + '不肯交還，話說僵了，掌門之位還在' + he + '手上。' }; }
    if (k === 'duel') {
      ok = hit(S, I.duel); if (ok) { S.us = -1; S.win = 1; S.fame += 3; X.hurt(S, x, 2, 4); var go = hit(S, 0.5); if (go) E.drop(S, id); else x.mood = cl(x.mood - 1, -5, 5); return { ok: ok, say: '門主和' + n + '當眾比武，結果：勝。門主收回掌門之位，' + n + (go ? '帶著傷下山，不再回來。' : '認輸留下，要養 ' + x.inj + ' 旬。'), hi: '比武勝過' + n + '，收回掌門之位' }; }
      X.hurt(S, S.m, 1, 3); S.fame = Math.max(0, S.fame - 8); return { ok: ok, say: '門主和' + n + '當眾比武，結果：敗。門主受傷，要養 ' + S.m.inj + ' 旬，名望受損，掌門之位還在' + n + '手上。', hi: '比武輸給' + n };
    }
    if (k === 'side') {
      ok = hit(S, I.side); if (ok) { S.us = -1; E.drop(S, id); return { ok: ok, say: '門主問門人站哪一邊，結果：成。多數人站到門主身後，' + n + '一個人走下山，不再回來。', hi: '門人站在門主這邊，' + n + '離開' }; }
      var w = S.dis.filter(function (y) { return y.id !== id; }).sort(function (a, b) { return a.mood - b.mood; })[0]; if (w) w.mood = cl(w.mood - 1, -5, 5); S.fame = Math.max(0, S.fame - 3); return { ok: ok, say: '門主問門人站哪一邊，結果：未成。' + (w ? N(S, w.id) + '先低下頭，站到' + n + '那邊，' : '') + '沒有幾個人替門主說話，掌門之位還在' + n + '手上。' };
    }
    /* 讓位：帶願意走的人另立門戶 */
    var old = S.u.sect, keep = I.go; S.dis.concat(S.el).forEach(function (y) { if (keep.indexOf(y.id) < 0) E.drop(S, y.id); }); S.us = -1; S.dep = { id: -1, n: 0 }; S.b = [0, 0, 0, 0, 0, 0]; S.pj = -1; S.pw = 0; S.stage = 0; S.g = Math.max(30, Math.round(S.g * 0.3)); S.f = Math.max(30, Math.round(S.f * 0.3)); S.w = Math.floor(S.w / 2); S.fame = Math.round(S.fame * 0.6); S.why = []; S.u.sect = sect || old; S.u.place = (S.u.place + 1) % D.PLACE.length;
    return { ok: true, say: '門主把「' + old + '」讓給' + n + '，' + (keep.length ? '帶著' + keep.map(function (i) { return N(S, i); }).join('、') : '獨自') + '下山，在' + D.PLACE[S.u.place].n + '重新立派，取名「' + S.u.sect + '」，從頭開始。「' + old + '」還在，掌門是' + n + '。', hi: '讓出「' + old + '」，另立「' + S.u.sect + '」' };
  };
})(typeof window === 'undefined' ? globalThis : window);
