/* 暗線：每局從池子抽五條，三幕散在兩三年裡，第三幕由門主決定。真相由這局的底算出，不寫進存檔也不告訴 AI。
   S.dk 每筆＝[哪一條, 走到第幾幕, 下次的時間, 甲, 乙, 丙或記號]。幕：0 還沒開始 1 2 3 等門主決定 4 留兩年 5 每年送東西 6 教一年 7 隱居的高手 9 結束 */
(function (G) {
  var D = G.ZMD, E = G.ZME, X = E.$, ri = X.ri, hit = X.hit, pick = X.pick, mix = E.mix;
  var nm = function (S, id) { return E.nameOf(S, id); }, he = function (id) { return X.pron(id); }, md = function (S, id, n) { X.moodBy(S, id, n); };
  var adu = function (S) { return S.dis.filter(function (x) { return !x.back && !x.lo && E.canLove(S, x.id); }); };
  var truth = function (S, e) { return Math.floor(mix(S.sd, e[0], 33) * 3); };
  /* c 條件，回傳牽涉的人或 null；a 三幕的文字；o 選項 [名稱, 說明, 做法, 不能選的理由] */
  D.DARK = [
    { n: '失散的親人', c: function (S) { var a = adu(S); return a.length ? [pick(S, a).id] : null; },
      a: [function (S, e) { return '有人來到山門，說是' + nm(S, e[3]) + '失散多年的哥哥。說得出小時候的事，也說錯了一件'; }, function (S, e) { return '那位自稱是' + nm(S, e[3]) + '哥哥的人在客舍住下了，人緣很好，借過兩次錢，都還了'; }, function (S, e) { return '那位自稱是' + nm(S, e[3]) + '哥哥的人說家裡還有田，要帶' + nm(S, e[3]) + '走'; }],
      o: [['讓他們自己決定', '看交情，留下或離開', function (S, e) { var x = E.who(S, e[3]), n = nm(S, e[3]); if (hit(S, [0.3, 0.5, 0.75, 0.95][E.bst(x)])) { x.bd = Math.min(20, x.bd + 2); return n + '送走了那個人，自己留了下來，沒有說為什麼。'; } E.drop(S, e[3]); return n + '跟著那個人走了，下山前對門主行了大禮。'; }],
        ['先查清楚', '用 1 點心力，一定查得到真假；' + '弟子心情 −1', function (S, e) { S.hp--; e[5] = 1; md(S, e[3], -1); return '查清楚了：' + ['這人真的是' + nm(S, e[3]) + '的哥哥，也是真心來接人', '這人真的是' + nm(S, e[3]) + '的哥哥，可是欠了一大筆債，想拿' + he(e[3]) + '去抵', '這人是假的，那些事是從真哥哥那裡聽來的，真的那位已經死了'][truth(S, e)] + '。' + nm(S, e[3]) + '知道門主在查，還沒有人告訴' + he(e[3]) + '結果。要不要讓人走，門主還沒有決定。'; }, function (S, e) { return e[5] ? '已經查過了' : S.hp < 1 ? '這旬的心力用完了' : ''; }, 1],
        ['把人趕走', '是假的就沒事，是真的' + '弟子不會原諒你', function (S, e) { var t = truth(S, e), x = E.who(S, e[3]), n = nm(S, e[3]); if (t === 0) { md(S, e[3], -5); x.bd = Math.min(x.bd, 2); return '門主把那人趕下山。' + n + '站在山門口看了很久，沒有再跟門主說話。'; } md(S, e[3], t === 1 ? -2 : e[5] ? 1 : 0); return '門主把那人趕下山。' + (t === 1 ? n + '心裡不好受。' : '過了幾天，有人說那人在別的鎮上又認了一個弟弟。'); }]] },
    { n: '喜歡上同一個人', c: function (S) { var a = adu(S), i = a.length > 2 ? ri(S, 0, a.length - 1) : -1; if (i < 0) return null; var x = a.splice(i, 1)[0]; return [x.id, a[0].id, a[1].id]; },
      a: [function (S, e) { return nm(S, e[4]) + '和' + nm(S, e[5]) + '同時搶著替' + nm(S, e[3]) + '值夜'; }, function (S, e) { return nm(S, e[4]) + '和' + nm(S, e[5]) + '在練武場切磋，打得太重，被人拉開'; }, function (S, e) { return nm(S, e[3]) + '來問門主，能不能派' + he(e[3]) + '下山一陣子，沒有說原因，但人人都看得出來'; }],
      o: [['要' + '當事人自己選', '選了就定了，落選的人心情大跌', function (S, e) { var a = e[3], b = e[4], c = e[5], t = truth(S, e); if (t === 0) { md(S, b, 2); md(S, a, 1); md(S, c, -4); return nm(S, a) + '選了' + nm(S, b) + '。' + nm(S, c) + '說了一聲恭喜，轉身走開。'; } if (t === 2 && !E.who(S, a).lo) { E.who(S, a).lo = 6; md(S, b, -2); md(S, c, -2); return nm(S, a) + '說' + he(a) + '兩個都不選，' + he(a) + '喜歡的是門主。門主還沒有回應，演到' + he(a) + '說完為止。'; } E.drop(S, a); md(S, b, -1); md(S, c, -1); return nm(S, a) + '說' + he(a) + '兩個都不喜歡，早就打算離開了。第二天' + he(a) + '下了山。'; }],
        ['三個人分開派差事', '拖住一年，之後還會再來', function (S, e) { e[1] = 2; e[2] = S.t + 36; e[6] = 1; return '門主把三個人的差事錯開，暫時沒有人再提這件事。'; }], ['當眾說清楚規矩', '三人心情 +1，交情變淡', function (S, e) { [e[3], e[4], e[5]].forEach(function (i) { md(S, i, 1); var x = E.who(S, i); x.bd = Math.max(0, x.bd - 2); }); return '門主當眾說清楚門裡的規矩，三個人都服，只是不再跟門主說心事。'; }]] },
    { n: '救過的人回來了', c: function (S) { return S.t > 100 ? [] : null; },
      a: [function (S) { S.f = Math.min(999, S.f + 15); return '有人送來一車糧食 15，不留名字，趕車的說是還人情'; }, function () { return '一隊人馬上山，領頭的下馬行禮。當年他一身是傷，是門裡給了他一碗熱粥，如今已經有名有姓。他說改天再來正式道謝'; }, function () { return '那個人又來了，說要報恩，也有一件事想請門主幫忙：借門派的名號，在江湖上替他說幾句話'; }],
      o: [['收下謝禮，也幫他', '銀兩 +50，名望可能升也可能降', function (S, e) { var t = truth(S, e); S.g += 50; if (t === 1) { S.fame = Math.max(0, S.fame - 6); return '門主收下銀兩 50，也替他說了話。事後才知道，他是要借門派的名聲洗清自己做過的事，名望受損。'; } S.fame += 8; return '門主收下銀兩 50，也替他說了話。事情辦成了，名望上升，他的仇家也記住了這個門派。'; }],
        ['只收謝禮，不幫忙', '銀兩 +30，兩清', function (S) { S.g += 30; return '門主收下銀兩 30，沒有答應幫忙。那人說，這樣就兩清了。'; }], ['都不收', '名望 +5', function (S) { S.fame += 5; return '門主什麼都沒收，只請他吃了一碗粥。那人走的時候，又行了一次禮。這件事傳了出去，名望上升。'; }]] },
    { n: '要去投朝廷的弟子', c: function (S) { var a = adu(S).concat(S.dis.filter(function (x) { return x.lo === 5 || x.lo === 4; })).filter(function (x) { return x.lv >= 7 && !x.back; }).sort(function (p, q) { return q.bd - p.bd; })[0]; return a && E.bst(a) ? [a.id] : null; },
      a: [function (S, e) { return nm(S, e[3]) + '房裡多了一卷朝廷的告示，被門主看見，' + he(e[3]) + '沒有藏'; }, function (S, e) { return '有官面上的人請' + nm(S, e[3]) + '喝酒，' + he(e[3]) + '去了，回來自己告訴了門主'; }, function (S, e) { return nm(S, e[3]) + '跪下來說想去投朝廷。在這裡' + he(e[3]) + '永遠是門主的徒弟，' + he(e[3]) + '想知道自己是誰'; }],
      o: [['送' + '人走，給盤纏', '銀兩 −15，離開但記得你', function (S, e) { S.g -= 15; E.drop(S, e[3]); return '門主給了銀兩 15 當盤纏，送' + nm(S, e[3]) + '到山門口。' + he(e[3]) + '往洛都去了。'; }, function (S) { return S.g < 15 ? '銀兩不夠' : ''; }], ['不准', '留下，心情大跌', function (S, e) { md(S, e[3], -4); var x = E.who(S, e[3]); x.bd = Math.max(0, x.bd - 5); return '門主不准。' + nm(S, e[3]) + '留了下來，把那卷告示燒了，之後很少說話。'; }],
        ['打贏我就走', '照境界比一場', function (S, e) { var x = E.who(S, e[3]), n = nm(S, e[3]); x.be = 1; x.bd = Math.min(20, x.bd + 2); if (hit(S, E.actP(S, 'me', 'fight', x.lv))) return '門主和' + n + '當眾比武，門主勝。' + n + '擦掉嘴角的血，笑了，說不走了。'; E.drop(S, e[3]); return '門主和' + n + '當眾比武，' + n + '勝。' + he(e[3]) + '跪下磕了三個頭，下山往洛都去了。'; }, function (S, e) { return S.m.inj ? '你的傷還沒好' : E.who(S, e[3]).inj ? he(e[3]) + '還有傷' : ''; }]] },
    { n: '跪在山門外的年輕人', c: function (S) { if (!S.win || S.cand || S.dis.length >= 6) return null; for (var i = 0, id; i < 60; i++) { id = E.newId(S); if (D.p(id).age >= 15 && D.p(id).age <= 24) return [id]; } return null; },
      a: [function (S, e) { S.cand = String(e[3]); return nm(S, e[3]) + '（' + D.p(e[3]).sex + '，' + D.p(e[3]).age + ' 歲）在山門外跪著，只說想學武，不肯說來歷，在等門主答覆'; }, function (S, e) { return nm(S, e[3]) + '練得比誰都苦，從不和人一起吃飯'; }, function (S, e) { return '有人認出' + nm(S, e[3]) + '的臉。' + he(e[3]) + '爹，就是當年敗在門主手上的人。' + nm(S, e[3]) + '還不知道自己被認出來了'; }],
      o: [['當面問清楚', '會承認，走或留看交情', function (S, e) { var x = E.who(S, e[3]), n = nm(S, e[3]), w = ['本來是來報仇的', '只是想弄清楚爹是怎樣的人', '是爹叫' + he(e[3]) + '來的，說這輩子只服門主一個'][truth(S, e)]; if (hit(S, [0.3, 0.6, 0.85, 1][E.bst(x)])) { x.bd = Math.min(20, x.bd + 3); x.be = 1; return n + '承認了，說' + he(e[3]) + w + '。說完' + he(e[3]) + '沒有走。'; } E.drop(S, e[3]); return n + '承認了，說' + he(e[3]) + w + '。說完就下了山。'; }],
        ['裝作不知道，繼續教', '進境加快，日後會攤牌', function (S, e) { var x = E.who(S, e[3]); x.xp = Math.min(10000, x.xp + 4000); x.bd = Math.min(20, x.bd + 1); return '門主沒有說破，照樣教' + nm(S, e[3]) + '。' + he(e[3]) + '練得更勤了。'; }], ['送' + '人下山', '離開門派', function (S, e) { E.drop(S, e[3]); return '門主沒有說破原因，只讓' + nm(S, e[3]) + '下山。' + he(e[3]) + '像是明白了，沒有問。'; }]] },
    { n: '想過平常日子的一對', c: function (S) { var a = adu(S).filter(function (x) { return x.mood >= 0; }); return a.length > 1 && S.dis.length > 3 ? [a[0].id, a[1].id] : null; },
      a: [function (S, e) { return nm(S, e[3]) + '和' + nm(S, e[4]) + '總是一起下山採買，回來時鞋上有同一種泥'; }, function (S, e) { return '山下有人說，' + nm(S, e[3]) + '和' + nm(S, e[4]) + '在看一塊地'; }, function (S, e) { return nm(S, e[3]) + '和' + nm(S, e[4]) + '一起來見門主，說不想再打打殺殺，想成親，種田'; }],
      o: [['替他們主婚，送他們下山', '失去兩人，全體弟子心情 +2，每年會收到東西', function (S, e) { E.drop(S, e[3]); E.drop(S, e[4]); S.dis.forEach(function (x) { md(S, x.id, 2); }); e[1] = 5; e[6] = 1; return '門主替' + nm(S, e[3]) + '和' + nm(S, e[4]) + '主婚，全門的人送他們到山下。兩人從此離開門派，去過平常日子。'; }], ['請他們再留兩年', '兩年後一定走', function (S, e) { e[1] = 4; e[2] = S.t + 72; e[6] = 1; return nm(S, e[3]) + '和' + nm(S, e[4]) + '答應再留兩年，兩年後就走。'; }], ['不准', '兩人會自己走', function (S, e) { E.drop(S, e[3]); E.drop(S, e[4]); return '門主不准。當天夜裡，' + nm(S, e[3]) + '和' + nm(S, e[4]) + '走了，什麼都沒有帶。'; }]] },
    { n: '雜役裡的高手', c: function (S) { return S.w >= 5 ? [] : null; },
      a: [function () { return '有個雜役劈的柴太整齊了，每一塊都一樣厚'; }, function () { return '夜裡有賊進來，早上發現賊被綁在樹上，沒有人承認是自己做的'; }, function () { return '門主認出是哪個雜役做的了。那人還在掃地，頭也不抬，問門主能不能當作沒看見'; }],
      o: [['當作沒看見', '留下。日後山門有難，會出手一次', function (S, e) { e[1] = 7; e[6] = 1; return '門主什麼都沒有說。那人點了點頭，繼續掃地。'; }], ['請' + '出來教弟子', '教一年就走，弟子進境大增', function (S, e) { e[1] = 6; e[2] = S.t + 36; e[6] = 1; S.w = Math.max(0, S.w - 1); return '那人放下掃帚，答應教弟子一年，一年後就走。'; }], ['問是什麼人', '會說，隔天就走', function (S, e) { S.w = Math.max(0, S.w - 1); S.ex = Math.min(360, S.ex + 24); return '那人說了：' + ['他是一個小門派的末代掌門，門派是他自己解散的', '他殺過很多人，在這裡掃地贖罪', '他在等一個人，那個人也許永遠不會來'][truth(S, e)] + '。隔天他就不見了，掃帚靠在牆邊，底下壓著一頁練功的心得。'; }]] },
    { n: '有人冒名', c: function (S) { return S.fame >= 80 ? [] : null; },
      a: [function () { return '有人拿著一張欠條上山，上面是門主的名字，不是門主的字'; }, function () { return '鄰縣有人說，守山的錢早就交給門主了，怎麼人一直沒有來。門主從來沒有收過'; }, function () { return '門裡的人找到了那個冒名的人。他也有一間小小的山門，和三個真心叫他掌門的孩子'; }],
      o: [['帶回來當眾揭穿', '名望 +8', function (S, e) { S.fame += 8; var t = ['為了錢', '他真心崇拜門主，學得不像', '有人花錢請他敗壞門主的名聲'][truth(S, e)], s = '門主把冒名的人帶回來當眾揭穿，名望上升。他說了原因：' + t + '。'; if (!S.cand && S.dis.length < 6) { for (var i = 0, id = 0; i < 80 && !id; i++) { var q = E.newId(S); if (D.p(q).age < 16) id = q; } if (id) { S.cand = String(id); return s + '三個孩子裡，兩個小的被鄉親領走，最大的' + D.p(id).n + '（' + D.p(id).sex + '，' + D.p(id).age + ' 歲）想拜入門下，在等門主答覆。'; } } return s + '三個孩子被鄉親領走了。'; }], ['讓他把錢還清就算了', '替他墊銀兩 25，名望 +3', function (S) { S.g -= 25; S.fame += 3; return '門主替他墊了銀兩 25，讓他慢慢還清。欠條一張一張收了回來，名望慢慢恢復。'; }, function (S) { return S.g < 25 ? '銀兩不夠' : ''; }], ['讓他當分舵', '雜役 +2，日後的事算在你頭上', function (S, e) { S.w = Math.max(S.w, Math.min(E.cap(S), S.w + 2)); if (truth(S, e) === 2) S.fame = Math.max(0, S.fame - 6); return '門主讓他掛上門派的名號，算是山下的一處分舵。他愣了很久，跪下來磕頭。'; }]] }];
  /* 立派時抽五條，錯開時間 */
  E.darkDraw = function (S) { return D.DARK.slice(0, 8).map(function (_, i) { return [i, mix(S.sd, i, 31)]; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 5).map(function (z, k) { return [z[0], 0, Math.max(S.t, E.T0) + 14 + k * 110 + Math.floor(mix(S.sd, z[0], 32) * 40), -1, -1, -1]; }); };
  E.darkOn = function (S) { return S.dk.filter(function (e) { return e[1] === 3; })[0]; };
  var alive = function (S, e) { var L = D.DARK[e[0]], n = e[0] === 1 ? 3 : e[0] === 5 ? 2 : e[0] === 0 || e[0] === 3 || e[0] === 4 ? 1 : 0; for (var i = 0; i < n; i++) { var x = E.who(S, e[3 + i]); if (!x || (e[0] === 1 || e[0] === 5) && x.lo && x.lo !== 4 && x.lo !== 5) return false; } return !!L; };
  /* 每旬走一步，一次最多一件 */
  E.darkTick = function (S, bigs, hi, quiet) {
    var did = quiet || !!E.darkOn(S);
    S.dk.forEach(function (e) {
      var L = D.DARK[e[0]], w; if (e[1] === 9 || e[1] === 5 || e[1] === 7) return;
      if (e[1] >= 1 && e[1] <= 4 && !alive(S, e)) { e[1] = 9; return; }
      if (S.t < e[2]) return;
      if (e[1] === 4) { E.drop(S, e[3]); E.drop(S, e[4]); bigs.push('兩年到了，' + nm(S, e[3]) + '和' + nm(S, e[4]) + '照約定成親，下山種田去了'); hi.push(nm(S, e[3]) + '和' + nm(S, e[4]) + '下山成家'); e[1] = 9; return; }
      if (e[1] === 6) { S.dis.forEach(function (x) { if (E.age(S, x.id) >= 12) x.xp = Math.min(10000, x.xp + 5000); }); bigs.push('教了弟子一年的那位老雜役走了，沒有告別，弟子們的底子都紮實了許多'); e[1] = 9; return; }
      if (did || e[1] === 3) return;
      if (!e[1]) { w = L.c(S); if (!w) { e[2] = S.t + 6; return; } e[3] = w.length ? w[0] : -1; e[4] = w.length > 1 ? w[1] : -1; e[5] = w.length > 2 ? w[2] : -1; }
      did = true; bigs.push(L.a[e[1]](S, e) + (e[1] === 2 ? '。門主還沒有回應，演到這裡為止' : '') + '。背後有沒有別的原因，在場沒有人知道，不要點破'); e[1]++; e[2] = S.t + ri(S, 6, 18);
    });
  };
  E.darkYear = function (S, say) { S.dk.forEach(function (e) { if (e[1] === 5) { S.f = Math.min(999, S.f + 6); say.push('下山成家的' + nm(S, e[3]) + '和' + nm(S, e[4]) + '託人送來一籃東西，有糧食 6'); } }); };
  /* 山門被攻打時，隱居的人出手一次 */
  E.darkGuard = function (S) { var e = S.dk.filter(function (y) { return y[1] === 7; })[0]; if (!e) return false; e[1] = 9; return true; };
  E.darkText = function (S) { var e = E.darkOn(S); return e ? D.DARK[e[0]].a[2](S, e) : ''; };
  E.darkNo = function (S, i) { var e = E.darkOn(S), o = D.DARK[e[0]].o[i]; return !alive(S, e) ? '人已經不在了' : o[3] ? o[3](S, e) : ''; };
  E.darkDo = function (S, i) {
    var e = E.darkOn(S), L, o, g, f, s, v; if (!e) return { err: '沒有要決定的事' }; L = D.DARK[e[0]]; if (!alive(S, e)) { e[1] = 9; return { err: '人已經不在了，這件事不了了之' }; } if (E.darkNo(S, i)) return { err: E.darkNo(S, i) };
    o = L.o[i]; g = S.g; f = S.fame; s = o[2](S, e); if (o[4]) { return { say: '「' + L.n + '」這件事，門主決定：' + o[0] + '。' + s, log: L.n + '：' + s.split('。')[0], hi: '', more: 1 }; }
    if (e[6]) e.length = 6; else e[1] = 9; S.g = X.cl(S.g, 0, 9999); S.fame = X.cl(S.fame, 0, 9999); return { say: '「' + L.n + '」這件事，門主決定：' + o[0] + '。' + s, log: L.n + '：' + o[0], hi: L.n + '：' + s.split('。')[0] };
  };
})(typeof window === 'undefined' ? globalThis : window);
