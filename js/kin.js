/* 感情與家人。純函式，不碰畫面。
   門人的 lo：0 沒有 1 有意 2 相許 3 成親 4 說清楚了只當門主 5 分開了 6 對方先開口，等答覆
   kn 知不知道門主還有別人：0 不知道 1 知道也接受 2 知道但不接受；al 疏遠走到第幾步；lc 有意之後陪過幾次
   S.fk 1 感情會有變故；S.wk 1 先不要孩子；S.kids＝{ id, n 名字, sex, b 出生的旬, p 另一位雙親, st 0 在家 1 入門 2 出門在外, c 陪過幾次 } */
(function (G) {
  var D = G.ZMD, E = G.ZME, X = E.$, ri = X.ri, hit = X.hit, pick = X.pick, cl = X.cl, mix = E.mix;
  var N = function (S, id) { return E.nameOf(S, id); }, all = function (S) { return S.dis.concat(S.el); }, year = E.year;
  D.LOVE = ['', '有意', '相許', '成親', '', '分開了', '在等你回應'];
  E.fill = function (S) {
    if (S.kids === undefined) { S.kids = []; S.fk = 0; S.wk = 0; S.dk = E.darkDraw(S); all(S).forEach(function (x) { x.lo = x.kn = x.al = x.lc = 0; }); }
    E.reg(S); return S;
  };
  /* 孩子的資料放在存檔裡，用到前先登記，之後和別人一樣用 D.p 查 */
  D.KID = {};
  E.reg = function (S) {
    (S.kids || []).forEach(function (k) {
      var g = D.gen(100 + k.id % 40000), pa = S.dis.concat(S.el).filter(function (x) { return x.id === k.p; }).length || k.p >= 0 ? D.p(k.p).tl : 0;
      D.KID[k.id] = Object.assign({}, g, { n: k.n || (k.sex === '女' ? '還沒取名的女兒' : '還沒取名的兒子'), sex: k.sex, age: 16, from: '門主的' + (k.sex === '女' ? '女兒' : '兒子'), lv: 2 + Math.min(3, Math.floor(k.c / 3)), tl: Math.max(pa, g.tl), born: year(k.b), gen: 1, kin: 1 });
    });
  };
  E.partners = function (S) { return all(S).filter(function (x) { return x.lo >= 1 && x.lo <= 3; }); };
  /* 認識時未滿十八的人與自己的孩子，任何時候都不行 */
  E.canLove = function (S, id) { return !D.p(id).kin && !E.kid(S, id) && E.age(S, id) >= 18; };
  var fate = function (S, id) { var r = mix(S.sd, id, 21); return r < 0.12 ? 1 : r < 0.3 ? 2 : 0; };   /* 1 心裡有人 2 只當門主 */
  var okOther = function (S, id) { return mix(S.sd, id, 22) < [0.85, 0.6, 0.9, 0.7][D.p(id).tr]; };
  var others = function (S, id) { return E.partners(S).filter(function (x) { return x.id !== id; }); };
  function begin(S, x) { x.lo = 1; x.lc = 0; x.al = 0; var o = others(S, x.id); x.kn = 0; o.forEach(function (y) { y.kn = 0; }); }
  /* 陪伴視窗裡多出來的選項：[代號, 名稱, 說明, 不能按的理由] */
  E.loveOpts = function (S, id) {
    var x = E.who(S, id), a = [], hp = S.hp < 1 ? '這旬的心力用完了' : x && x.back ? '人不在山上' : '', o; if (!x || !E.canLove(S, id)) return a; o = others(S, id).length;
    if (x.lo === 0 && E.bst(x) >= 2) a.push(['say', '表明心意', '對方不一定答應，被拒絕交情不會掉', hp]);
    if (x.lo === 6) { a.push(['yes', '回應這份心意', '兩人就算有意', hp]); a.push(['nay', '婉拒', '交情不會掉', hp]); }
    if (x.lo === 2) a.push(['wed', '提親', '辦一場喜事，花 30 兩，全體弟子心情 +1', hp || (x.kn === 2 ? X.pron(id) + '不接受你還有別人' : o && x.kn !== 1 ? '先告訴' + X.pron(id) + '你還有別人' : S.g < 30 ? '銀兩不夠' : '')]);
    if (x.lo >= 1 && x.lo <= 3 && o && !x.kn) a.push(['tell', '說出你還有別人', '自己說，比' + X.pron(id) + '從別人那裡聽來好得多', hp]);
    if (x.lo >= 1 && x.lo <= 3) a.push(['end', x.lo === 3 ? '和離' : '分開', '心情 −3，回到同門', hp]); return a;
  };
  E.love = function (S, id, k) {
    var z = E.loveOpts(S, id).filter(function (a) { return a[0] === k; })[0]; if (!z) return { err: '現在不行' }; if (z[3]) return { err: z[3] };
    var x = E.who(S, id), n = N(S, id), he = X.pron(id), s = '', hi = '', b = S.g; S.hp--; x.bt = S.t; x.bw = 1; x.mv = 1;
    if (k === 'say') { var f = fate(S, id); if (f) { x.lo = 4; s = '門主向' + n + '表明心意，結果：沒有答應。' + (f === 1 ? he + '說心裡已經有人了，沒有說是誰' : he + '說' + he + '敬重門主，也只當門主是門主') + '。兩人的交情沒有變。'; } else { begin(S, x); s = '門主向' + n + '表明心意，' + he + '沒有拒絕。還只是有意，沒有許下什麼。'; hi = '向' + n + '表明心意'; } }
    else if (k === 'yes') { begin(S, x); s = '先前' + n + '說出心意，門主這次回應了' + he + '。還只是有意，沒有許下什麼。'; hi = '回應了' + n + '的心意'; }
    else if (k === 'nay') { x.lo = 4; s = '先前' + n + '說出心意，門主婉拒了。' + he + '說知道了，兩人的交情沒有變。'; }
    else if (k === 'wed') { S.g -= 30; x.lo = 3; x.be = 1; x.bd = cl(x.bd + 2, 0, 20); S.dis.forEach(function (y) { X.moodBy(S, y.id, 1); }); s = '門主和' + n + '成親，在山門裡辦了一場喜事，花銀兩 30，已付。這一則演喜事當天，全門的人都在。'; hi = '和' + n + '成親'; }
    else if (k === 'tell') {
      var nm = others(S, id).map(function (y) { return N(S, y.id); }).join('、'), ok = okOther(S, id), tr = D.p(id).tr; x.kn = ok ? 1 : 2; X.moodBy(S, id, ok ? [0, -1, -2, 0][tr] : -2);
      s = '門主親口告訴' + n + '，自己和' + nm + '也有情。' + (ok ? ['聽完沉默了一會兒，接受了', '接受了，心裡卻在比較', '嘴上說沒關係，看得出來難過', '先問清楚自己的位置，然後接受了'][tr] : '聽完說清楚了，' + he + '不接受' + (x.lo === 3 ? '，但沒有說要走' : '，要門主自己決定') + '。門主還沒有回應') + '。';
    } else { var m = x.lo === 3; x.lo = 5; x.al = 0; X.moodBy(S, id, -3); s = '門主和' + n + (m ? '和離' : '分開') + '，' + he + '留在門裡，往後只是同門。'; hi = '和' + n + (m ? '和離' : '分開'); }
    return { say: s + (k === 'wed' ? '' : '這一段只演這兩個人，不要帶出別的事。'), log: s.split('。')[0], hi: hi, wed: k === 'wed', cost: b - S.g };
  };
  /* 陪伴之後：有意三次成相許；疏遠可以挽回 */
  E.loveWith = function (S, x, w) {
    var n = N(S, x.id), s = '';
    if (x.lo === 1 && ++x.lc >= 3) { x.lo = 2; s = '兩人把話說開，互許終身，還沒有成親。'; }
    if (x.al === 3) { if (w === 1 && hit(S, 0.4 + x.bd * 0.03)) { x.al = 1; s = '說到最後，' + n + '願意再試試看。'; } else s = '兩人還沒有說開，' + n + '還在想要不要一起過下去。'; } else if (x.al) x.al--;
    return s;
  };
  var guest = function (S, x) { var o = S.dis.filter(function (y) { return y !== x && !y.lo && !y.back && E.canLove(S, y.id); }); return o.length && mix(S.sd, x.id, 24) < 0.5 ? N(S, o[Math.floor(mix(S.sd, x.id, 25) * o.length)].id) : '一個叫' + D.gen(100 + Math.floor(mix(S.sd, x.id, 26) * 46000)).n + '的客人'; };
  /* 隨時間發生的事。mon＝幾個月 */
  E.loveTick = function (S, mon, bigs, hi, closed) {
    var P = E.partners(S);
    P.forEach(function (x) {
      if (x.back) return; var n = N(S, x.id), he = X.pron(x.id), o = others(S, x.id);
      if (o.length && !x.kn && hit(S, 0.12 * mon)) { x.kn = okOther(S, x.id) ? 1 : 2; X.moodBy(S, x.id, -3); x.bd = cl(x.bd - 3, 0, 20); bigs.push(n + '從別人口中知道，門主和' + N(S, pick(S, o).id) + '也有情。' + he + '沒有來問，只是不說話'); if (S.fk && x.lo === 3) x.al = Math.min(2, x.al + 1); return; }
      if (x.kn === 2 && x.lo < 3 && x.mood <= -2 && hit(S, 0.3 * mon)) { x.lo = 5; bigs.push(n + '把話說清楚了，' + he + '不等了，往後只是同門'); hi.push(n + '離開了這段感情'); return; }
      if (o.length && x.kn === 1 && hit(S, 0.04 * mon)) { var y = pick(S, o); if (D.p(x.id).tr === 1 && hit(S, 0.6)) { X.moodBy(S, x.id, -1); X.moodBy(S, y.id, -1); bigs.push(n + '和' + N(S, y.id) + '為了小事爭執，誰也沒有說真正的原因'); } else { X.moodBy(S, x.id, 1); X.moodBy(S, y.id, 1); bigs.push(n + '和' + N(S, y.id) + '這陣子處得好，一起打理門裡的事'); } }
      if (!S.fk || x.lo !== 3 || mix(S.sd, x.id, 23) < 0.3 || !(closed || S.t - x.bt > 9) || !hit(S, (closed ? 0.05 : 0.1) * mon * (x.mood < 0 ? 1.6 : 1) * (x.al === 3 ? 2 : 1))) return;
      x.al++;
      if (x.al === 1) bigs.push(n + '話變少了，不再等門主吃飯');
      else if (x.al === 2) bigs.push('常看見' + guest(S, x) + '來陪' + n + '說話，' + he + '那時候會笑');
      else if (x.al === 3) { bigs.push(n + '對門主說，' + he + '想知道兩個人還要不要一起過下去。門主還沒有回答'); hi.push(n + '和門主攤牌'); }
      else { x.al = 0; x.lo = 5; if (hit(S, 0.6)) { E.drop(S, x.id); bigs.unshift(n + '和門主和離，收拾了一個包袱下山，不回來了；原因是' + he + '等得太久'); hi.push('和' + n + '和離，' + he + '離開了'); } else { X.moodBy(S, x.id, -1); bigs.unshift(n + '和門主和離，留在門裡，往後只是同門；原因是' + he + '等得太久'); hi.push('和' + n + '和離'); } }
    });
    /* 對方先開口 */
    if (!closed) all(S).forEach(function (x) { if (!x.lo && !x.back && E.bst(x) >= 2 && x.mood >= 2 && E.canLove(S, x.id) && !fate(S, x.id) && mix(S.sd, x.id, 27) < 0.4 && hit(S, 0.12 * mon)) { x.lo = 6; bigs.push(N(S, x.id) + '找了個沒人的時候，對門主說出了自己的心意。門主還沒有回應，演到' + X.pron(x.id) + '說完為止'); hi.push(N(S, x.id) + '說出心意'); } });
  };
  /* ---------- 孩子 ---------- */
  E.kidAge = function (S, k) { return year(S.t) - year(k.b); };
  function born(S, p, sex, b) { var id; do { id = 50000 + ri(S, 0, 9999); } while (S.kids.some(function (k) { return k.id === id; })); var k = { id: id, n: '', sex: sex, b: b, p: p, st: 0, c: 0 }; S.kids.push(k); E.reg(S); return k; }
  E.kidYear = function (S, bigs, hi, say) {
    if (!S.wk && !(S.cl && S.cl.done > 9)) E.partners(S).forEach(function (x) {
      if (x.lo !== 3 || S.kids.length >= 6 || D.p(x.id).sex === S.u.sex || E.age(S, D.p(x.id).sex === '女' ? x.id : 'me') > 45 || !hit(S, 0.3)) return;
      var sex = hit(S, 0.5) ? '女' : '男', me = S.u.sex === '女'; born(S, x.id, sex, S.t); bigs.push((me ? '門主' : N(S, x.id)) + '平安生下一個' + (sex === '女' ? '女兒' : '兒子') + '，還沒有取名'); hi.push('和' + N(S, x.id) + '有了一個' + (sex === '女' ? '女兒' : '兒子'));
    });
    S.kids.forEach(function (k) {
      var a = E.kidAge(S, k), n = D.p(k.id).n; if (k.st) return;
      if (a === 12) { say.push(n + '十二歲，開始跟著練武'); hi.push(n + '開始練武'); } else if (a === 16) { say.push(n + '十六歲了，可以正式入門'); }
      else if (a >= 18 && mix(S.sd, k.id, 28) < 0.35) { k.st = 2; bigs.push(n + '說想出去看看外面的天下，不想一輩子只當門主的孩子，留下一封信下山去了'); hi.push(n + '離家遠遊'); }
    });
  };
  E.nameKid = function (S, id, nm) { var k = S.kids.filter(function (y) { return y.id === id; })[0]; if (!k || !nm) return '先給孩子取個名字'; if (nm === S.u.name || D.P.concat(S.kids.filter(function (y) { return y !== k; }), all(S).map(function (x) { return D.p(x.id); })).some(function (p) { return p.n === nm; })) return '這個名字已經有人用了'; k.n = nm; E.reg(S); return ''; };
  E.adoptNo = function (S) { return !E.partners(S).some(function (x) { return x.lo === 3; }) ? '成親之後才行' : S.kids.length >= 6 ? '家裡已經有六個孩子' : S.g < 10 ? '安頓要 10 兩' : S.hp < 1 ? '這旬的心力用完了' : ''; };
  E.adopt = function (S) { var e = E.adoptNo(S); if (e) return { err: e }; S.hp--; S.g -= 10; var p = E.partners(S).filter(function (x) { return x.lo === 3; })[0], a = ri(S, 2, 8), k = born(S, p.id, hit(S, 0.5) ? '女' : '男', S.t - a * 36); a = E.kidAge(S, k); return { kid: k.id, say: '門主和' + N(S, p.id) + '收養了一個' + (a ? a + ' 歲的' : '還在襁褓裡的') + (k.sex === '女' ? '女孩' : '男孩') + '，花銀兩 10 安頓，已付。孩子還沒有正式的名字。', log: '收養了一個孩子', hi: '收養了一個孩子' }; };
  E.kidJoinNo = function (S, k) { return k.st ? '' : E.kidAge(S, k) < 16 ? '滿十六歲才能入門' : !k.n ? '先取名' : S.dis.length >= 6 ? '核心弟子已滿六人' : ''; };
  E.kidJoin = function (S, id) { var k = S.kids.filter(function (y) { return y.id === id; })[0], e = !k || k.st ? '不在家裡' : E.kidJoinNo(S, k); if (e) return { err: e }; k.st = 1; E.reg(S); var x = E.mk(S, id); x.bd = Math.min(15, 5 + k.c); x.mood = 2; S.dis.push(x); return { say: '門主的' + (k.sex === '女' ? '女兒' : '兒子') + k.n + '今天正式入門，成為核心弟子。', log: k.n + '入門', hi: k.n + '入門' }; };
  E.kidWith = function (S, id) { var k = S.kids.filter(function (y) { return y.id === id; })[0]; if (!k || k.st) return { err: '不在家裡' }; if (S.hp < 1) return { err: '這旬的心力用完了' }; S.hp--; k.c = Math.min(9, k.c + 1); var a = E.kidAge(S, k), P = D.p(id); return { say: '門主這旬陪自己的' + (k.sex === '女' ? '女兒' : '兒子') + '，' + P.n + '，' + (a ? '今年 ' + a + ' 歲' : '還沒滿週歲') + '。照這個年紀寫樣貌、動作和說話' + (a < 2 ? '，還不會說話' : '') + '。這一段只演父母與孩子的相處，不要帶出別的事。', log: '陪' + P.n, who: P.n + '（' + P.sex + '，' + (a ? a + '歲' : '還沒滿週歲') + '，' + P.from + '，未成年的孩子）' }; };
  /* 給 AI 的一句話 */
  E.family = function (S) {
    var a = E.partners(S).filter(function (x) { return x.lo === 3; }).map(function (x) { return (D.p(x.id).sex === '女' ? '妻子' : '丈夫') + N(S, x.id); });
    return a.concat(S.kids.filter(function (k) { return k.st !== 1; }).map(function (k) { return D.p(k.id).n + '（' + (k.sex === '女' ? '女兒' : '兒子') + '，' + (E.kidAge(S, k) ? E.kidAge(S, k) + '歲' : '還在襁褓裡') + (k.st === 2 ? '，出門在外' : '') + '）'; })).join('、');
  };
  E.loveTag = function (S, x) { return ['', '和門主彼此有意', '和門主互許終身', '門主的' + (D.p(x.id).sex === '女' ? '妻子' : '丈夫')][x.lo] || ''; };
})(typeof window === 'undefined' ? globalThis : window);
