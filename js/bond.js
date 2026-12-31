/* 日常：陪伴、交情、往事、下山走走、見過的人、珠子起疑。純函式，不碰畫面。資料只能往後加 */
(function (G) {
  var D = G.ZMD, E = G.ZME, X = E.$, ri = X.ri, hit = X.hit, pick = X.pick, cl = X.cl;
  D.BOND = ['生疏', '熟識', '信任', '生死之交'];
  D.GO = ['市集', '渡口', '鎮上武館', '災民聚集處', '山路', '舊戰場邊'];
  D.WITH = [{ n: '指導武功', tip: '這旬進境加快，你也多一點閱歷' }, { n: '談心', tip: '心情 +1；交情夠了，會說出自己的往事' }, { n: '一起下山', tip: '這旬較容易遇到人，路上也可能出事' }];
  /* 十四位的往事，依交情說出 */
  D.STORY = [
    ['他會敲石頭聽聲音，是爹教的。爹在他十四歲那年下了坑，沒有出來', '城破那天礦坑塌了，他聽見裡面有人敲石頭求救，敲了一整夜，他沒有回去', '他認得那個敲法，是當年爹不在以後，把他帶大的老師傅'],
    ['第一張弓是偷爹的木料做的，挨了打。隔天醒來，爹把弓臂重新修好放在她枕邊', '她娘是跟一個過路商人走的。那年她九歲，親眼看見了，沒有告訴爹', '有一年大雪封山，她只背得動一個人。她背了弟弟，爹留在山裡'],
    ['他算帳的本事是在軍中學的，替軍需官做了三年假帳', '他逃的那一夜，同帳的弟兄替他值更。後來聽說，那人被當成同謀砍了', '他知道那座城的牆哪一段是空的，修牆的錢就是他做帳做掉的。後來城守住了沒有，他從來不敢問'],
    ['她替人試藥試得多了，舌頭有一塊嘗不出味道', '十六歲時她配錯一帖藥，一個孩子沒有醒來。那家人不知道，還提了雞蛋來謝她', '有一年發疫，她只有一車藥。她選了近的村子。遠的那個，她後來去看過，沒有人了'],
    ['他爹在街上讓人出錢打，打一拳一文。他從小發誓只做打人的那個', '他收過一個徒弟，學會了他的脾氣，死在一場本來可以認輸的擂台上', '江州那一拳他沒有使詐。可是賽後他才知道，有人在對手的水裡動了手腳。他知道，卻沒有說'],
    ['他考了四回，卷子背得一字不差，就是寫不出奉承話', '抄那本賑糧帳抄了七天，他看著糧一車一車出城，一句話也沒說', '那封送不出去的信是寫給妻子的。她回娘家避荒，死在等那批糧的路上'],
    ['她走繩索從來不往下看，因為底下的人都在等她掉下來', '班裡還有一個更小的女孩。她逃的那晚說，等我，我回來接你', '她真的回去過。那女孩已經頂了她的位置，看見她，張口喊人來抓'],
    ['他走鏢從來睡在貨旁邊，只有那一趟沒有', '那一晚他不在，是去看一間宅子。他想收手，娶一個人', '劫匪的頭子放過他，是因為認得他。年輕的時候，他也做過那一行'],
    ['爹教她，在水上說話，聲音要比浪大', '她男人是淹死的。人人都說是風浪，其實那天他們吵了架，他喝了酒才下水', '有一年她載一船人逃命，船吃水太深，追兵又到了。她把最後上來的那個人推回岸上'],
    ['他收過一個徒弟，嫌他慢，走了。如今是城裡大鋪子的東家', '他打過一口自己最滿意的刀，買主第二天就用它殺了人', '他以前是方圓百里最快的。有一爐為了趕工，燙傷了拉風箱的兒子，那孩子後來沒有再叫過他爹'],
    ['他撿箭頭不全是為了還人。城破以前，他家就靠撿箭頭賣錢過日子', '妹妹的墓是空的。他沒有找到人，只埋了一隻鞋', '城破那晚，開側門放人逃的是他。有一隊草原人，就是從那道門進來的'],
    ['她吃飯一定坐在看得見門口的地方', '當年師父冤枉她偷了劍譜，其實她知道是誰拿的。她沒說，因為那是她喜歡的人', '那個人後來帶著劍譜來找她，要她一起走。她拔了劍'],
    ['他說爹是馬販，其實是偷馬的。所以他看蹄印特別準', '他騙走過一戶人家唯一的耕牛。兩年後路過，那戶的田已經荒了', '他這輩子第一次說實話，是在官府裡，指認的是他爹'],
    ['她爹教拳時把她和男弟子排在一起，可是上擂台，從來不叫她的名字', '武館的債是她欠下的。她瞞著爹接了一場重注的比武，輸了', '那場她本來會贏。對手貼在她耳邊說，你爹收了錢，要你輸。她到現在沒有敢問']];
  /* 隨機人物的往事。kid＝未成年入門的人只用這幾件 */
  D.STORYG = ['他用的名字不是自己的，是一個死在路上的同伴的', '他有過一個同門，兩個人約好誰先出人頭地，就回來接對方', '他離家那天和家裡說的最後一句話，是氣話', '他救過一個人，那個人後來做了很壞的事', '他小時候餓得受不了，偷過一戶更窮的人家', '他其實怕黑，小時候在地窖裡躲過三天', '有人一直寄錢給他，他不知道是誰', '他學武是為了報仇，等學成了，仇人已經病死了', '他贏過一場不該贏的比試，毀了對方一輩子', '他來過這裡，在門主立派之前，那時候這裡住著別人'];
  var KID = [1, 2, 4, 5, 6];
  /* 十四位的相遇：go 在哪裡、see 第一眼、want 牽掛、g 花錢了結、r 出力了結 [做法, 難度或對手境界, 說明]、end 了結之後 */
  D.MEET = [
    { go: 3, see: '他替人挖井不收錢，只要一頓飯', want: '井邊有一根大梁壓著他同鄉的屍骨，他一個人抬不起來', g: 8, r: ['talk', 0, '去說動災民一起抬'], end: '梁抬開了，他把同鄉埋了' },
    { go: 4, see: '她拿箭指著門主，說這片山有套索，別亂踩', want: '她弟弟病了，缺一味城裡才有的藥', g: 12, r: ['ask', 1, '打聽山裡哪裡有替代的草藥'], end: '藥送到，她弟弟退了燒' },
    { go: 0, see: '他在替人算帳，一有兵丁經過就蹲下繫鞋', want: '他在當鋪扣著一件冬衣，裡面縫著回鄉的路費', g: 10, r: ['talk', 1, '去跟當鋪的人講價'], end: '冬衣贖回來了，路費他數了三遍' },
    { go: 3, see: '她一個人照顧四十幾個病人，三天沒睡', want: '藥快用完了，藥商坐地起價', g: 14, r: ['talk', 1, '去跟藥商理論'], end: '藥有了，病人陸續退燒，她靠著牆睡著了' },
    { go: 2, see: '他在武館門口跟人賭氣，連打七場不肯停', want: '館主要他當眾輸一場，換一個月的租', g: 15, r: ['fight', 5, '替他上場打館主的大弟子'], end: '他沒有輸那一場，租也清了' },
    { go: 0, see: '他替人寫家書，寫到一半自己先紅了眼', want: '他有一封寫好的信，自己送不出去', g: 6, r: ['ask', 1, '打聽收信的人如今在哪裡'], end: '信送到了該去的地方，他沒有問回音' },
    { go: 0, see: '她偷了門主的錢袋，又自己還回來，說太輕了', want: '她躲著雜耍班的人，三天沒敢睡同一個地方', g: 10, r: ['sneak', 1, '帶她甩開跟著的人'], end: '跟著的人不見了，她睡了一整天' },
    { go: 1, see: '他坐在空鏢車上，誰問都說不走鏢了', want: '七個死去兄弟的撫恤，還差兩家沒送到', g: 20, r: ['ask', 2, '去找搬走的那兩家人'], end: '最後兩家的撫恤送到了，他把鏢旗收了起來' },
    { go: 1, see: '她罵走一個不付船錢的人，自己倒貼送難民過江', want: '船底漏了，沒有船，她在這裡就待不下去', g: 16, r: ['talk', 1, '去跟船匠賒木料'], end: '船補好了，她說船可以給別人撐了' },
    { go: 0, see: '一把鋤頭他打了三天，客人急，他不急', want: '他的爐子要被債主搬走', g: 18, r: ['talk', 2, '去跟債主談寬限'], end: '爐子留下了，他卻說想換個地方生火' },
    { go: 5, see: '他一個人在撿箭頭，說要還給射箭的人', want: '他想回燼石鎮找妹妹的墓，沒有人敢陪他去', g: 12, r: ['sneak', 2, '陪他繞過草原人的哨回去一趟'], end: '他在墓前坐了一夜，天亮時站起來了' },
    { go: 4, see: '有人圍攻她，她打贏了，坐在地上不走', want: '她傷口有毒，不肯讓陌生人碰', g: 18, r: ['talk', 2, '說服她讓人看傷'], end: '毒逼出來了，她說欠門主一條命，會還' },
    { go: 1, see: '他十句話有八句是假的，剩下兩句值錢', want: '他答應賣給兩個人同一匹馬，兩個人都找上門來了', g: 14, r: ['talk', 1, '去當和事的人'], end: '兩個人都走了，馬也沒了，他笑得有點僵' },
    { go: 2, see: '她在教一群孩子扎馬步，教得比館主好', want: '武館要關門，她不肯讓孩子們散掉', g: 16, r: ['talk', 1, '去跟孩子的爹娘談'], end: '孩子們有了去處，她把木刀一把一把收好' }];
  D.WANT = [
    { want: '欠鎮上一筆錢，債主三天兩頭來要人', g: 14, r: ['talk', 1, '去跟債主談'], end: '債了了' },
    { want: '有個老人要安頓，走不開', g: 10, r: ['ask', 1, '打聽誰家肯照顧老人'], end: '老人有人照顧了' },
    { want: '替人背了黑鍋，沒有人肯替他作證', g: 12, r: ['ask', 2, '去找看見的人'], end: '有人站出來作了證' },
    { want: '祖上傳下的兵器當在鋪子裡，期限快到了', g: 14, r: ['talk', 2, '去跟當鋪商量延期'], end: '兵器拿回來了' },
    { want: '答應過一個死人，要把東西送到', g: 8, r: ['ask', 1, '打聽收東西的人在哪裡'], end: '東西送到了' },
    { want: '正被人追，不肯說為什麼', g: 12, r: ['fight', 4, '替他擋下追來的人'], end: '追的人退了' },
    { want: '上一個門派不肯放人，說他學了功夫就得留下', g: 16, r: ['talk', 2, '去跟那個門派交涉'], end: '那邊鬆了口' },
    { want: '想先打一場，看門主值不值得跟', g: 0, r: ['fight', 0, '跟他打一場'], end: '他服了' },
    { want: '身上的傷拖了很久，沒錢治', g: 12, r: ['ask', 1, '打聽治這種傷的方子'], end: '傷口總算收了' },
    { want: '養著一條老狗，沒有地方肯連狗一起收', g: 0, r: ['talk', 0, '跟門裡的人說好讓狗進門'], end: '老狗趴在山門口，不走了' }];

  var hash = E.mix, N = E.nameOf;
  /* ---------- 交情：bd 0～20，be 一起經歷過大事，tk 說過幾件往事，bt 上次陪伴的時間 ---------- */
  E.bst = function (x) { return x.bd >= 16 && x.be ? 3 : x.bd >= 9 ? 2 : x.bd >= 3 ? 1 : 0; };
  E.bondUp = function (S, x, n) { var a = E.bst(x); x.bd = cl(x.bd + n, 0, 20); var b = E.bst(x); return b > a ? D.BOND[b] : ''; };
  E.share = function (S, id) { var x = E.who(S, id); if (x && id !== 'me') x.be = 1; };
  /* 久沒陪伴會淡，最多淡到熟識 */
  E.fade = function (S) { S.dis.concat(S.el).forEach(function (x) { if (S.t - x.bt >= 30) { if (x.bd > 3) x.bd--; x.bt += 24; } }); };
  E.story = function (S, x) {
    var s = E.bst(x); if (D.p(x.id).kin) return ''; return D.p(x.id).gen ? !x.tk && s >= 2 ? genStory(S, x.id) : '' : x.tk < s ? D.STORY[x.id][x.tk] : '';
  };
  /* 已經說過的往事 */
  E.told = function (S, x) { return D.p(x.id).gen ? x.tk ? [genStory(S, x.id)] : [] : D.STORY[x.id].slice(0, x.tk); };
  function genStory(S, id) {
    var k = E.kid(S, id) ? KID[Math.floor(hash(S.sd, id, 5) * KID.length)] : Math.floor(hash(S.sd, id, 5) * D.STORYG.length), t = D.STORYG[k]; return D.p(id).sex === '女' ? t.replace(/他/g, '她') : t;
  }
  E.withNo = function (S, id, w) { var x = E.who(S, id); return !x ? '不在門裡' : S.hp < 1 ? '這旬的心力用完了' : x.back ? '人不在山上' : x.bt === S.t && x.bw ? '這旬已經陪過了' : w !== 1 && x.inj ? '傷還沒好，只能陪著說話' : w === 2 && S.m.inj ? '你的傷還沒好' : ''; };
  E.with = function (S, id, w) {
    var e = E.withNo(S, id, w); if (e) return { err: e }; var x = E.who(S, id), n = N(S, id), he = X.pron(id), s = '門主這旬陪' + n, up = '', t = '', a, lv0 = x.lv, b0 = E.bst(x);
    S.hp--; x.bt = S.t; x.bw = 1; x.mv = 1; a = E.bondUp(S, x, 1);
    if (w === 0) { X.grow(S, x, 1 / 3, false, function (y) { up = n + '當場進境，升到' + E.realm(y.lv) + '。'; }); X.chance(S, x, 0.12, function (y) { up = n + '忽然想通一處，跨入' + E.realm(y.lv) + '。'; }); S.ex = Math.min(360, S.ex + 2); s += '練功，親手指點' + he + '用' + D.p(id).wp + '。' + (up || (x.lv % 3 === 0 && x.xp >= 10000 ? n + '卡在關口，還差一個契機。' : n + '有進步，境界沒有變。')); }
    else if (w === 1) {
      x.mood = cl(x.mood + 1, -5, 5); t = E.story(S, x); s += '說話。';
      if (t) { x.tk++; x.bd = cl(x.bd + 1, 0, 20); s += n + '說起自己的一件往事，大意是：' + t + '。用' + he + '自己的口氣說，可以說得零碎，不必照字面。只說這一件：家人和相關的人後來怎樣、是生是死，' + he + '都不說，被問到就岔開，正文也不要補上。門主還沒有回應，演到' + he + '說完為止。'; } else s += '說的是近來的事，沒有說起從前。';
    } else {
      S.tog = 1; if (hit(S, 0.14)) { x.be = 1; x.bd = cl(x.bd + 2, 0, 20); s += '下山，路上遇上一夥劫匪，兩人背靠背打退了，誰也沒有重傷，沒有得到錢糧。'; } else if (hit(S, 0.3)) { S.edge = 1; s += '下山走走，聽到一條消息：「' + pick(S, D.RUMOR) + '」。'; } else s += '下山走走，沒有遇到特別的事。';
    }
    return { say: s + E.loveWith(S, x, w) + '兩人的交情是「' + D.BOND[E.bst(x)] + '」' + ((a = E.bst(x) > b0 ? D.BOND[E.bst(x)] : '') ? '，這次又近了一步' : '') + '。這一段只演這兩個人，不要帶出別的事。', log: '陪' + n + D.WITH[w].n + (t ? '，' + he + '說起一件往事' : '') + (a ? '，交情到了「' + a + '」' : ''), story: t, up: a, hi: a && E.bst(x) >= 2 ? '和' + n + '的交情到了「' + a + '」' : up && x.lv % 3 === 1 && x.lv > lv0 ? n + '跨入' + E.realm(x.lv) : '' };
  };

  /* ---------- 下山走走。S.met＝[編號, 1 遇見過／2 知道牽掛／3 願意來等位子, 上次的時間, 這旬試過] ---------- */
  E.meetOf = function (S, id) { return id < 100 ? D.MEET[id] : D.WANT[Math.floor(hash(S.sd, id, 7) * D.WANT.length)]; };
  E.wantText = function (S, id) { var t = E.meetOf(S, id).want; return D.p(id).sex === '女' ? t.replace(/他/g, '她') : t; };
  var she = function (id, t) { return D.p(id).gen && D.p(id).sex === '女' ? t.replace(/他/g, '她') : t; };
  E.metAt = function (S, id) { return S.met.filter(function (m) { return m[0] === id; })[0]; };
  function intro(S, id) { var P = D.p(id); return P.n + '（' + [P.sex, E.age(S, id) + ' 歲', P.from, E.big(P.lv), P.way, '用' + P.wp].join('，') + '）'; }
  E.seek = function (S, bigs, hi) {
    var g = S.go, me = S.u.name, wait = S.met.filter(function (m) { return m[1] === 1 && D.MEET[m[0]] && D.MEET[m[0]].go === g; }), id, m;
    if (!hit(S, 0.72 + (S.tog ? 0.2 : 0))) { bigs.push(me + '去' + D.GO[g] + '走了一趟，沒有遇到特別的人'); return; }
    if (wait.length && hit(S, 0.85)) { m = pick(S, wait); id = m[0]; m[1] = 2; m[2] = S.t; bigs.unshift(me + '在' + D.GO[g] + '又遇見' + intro(S, id) + '，這次知道了' + X.pron(id) + '的牽掛：' + E.wantText(S, id) + '。門主還沒有決定要不要幫忙，不要替門主決定'); return; }
    var fix = D.MEET.map(function (_, i) { return i; }).filter(function (i) { return D.MEET[i].go === g && !E.who(S, i) && !E.metAt(S, i) && S.gone.indexOf(i) < 0 && D.p(i).lv <= 6 + S.stage; });
    if (S.met.length >= 5) { bigs.push(me + '去' + D.GO[g] + '走了一趟，見到的都是見過的人'); return; }
    if (fix.length && hit(S, 0.75)) { id = pick(S, fix); S.met.push([id, 1, S.t, 0]); bigs.unshift(me + '在' + D.GO[g] + '遇見' + intro(S, id) + '：' + D.MEET[id].see + '。' + X.pron(id) + '沒有要拜師的意思，還不熟，臨走時讓門主知道了名字'); hi.push('在' + D.GO[g] + '遇見' + D.p(id).n); return; }
    id = E.newId(S); S.met.push([id, 2, S.t, 0]); bigs.unshift(me + '在' + D.GO[g] + '遇見' + intro(S, id) + '，' + X.pron(id) + '有心學武，卻有一件事放不下：' + E.wantText(S, id) + '。門主還沒有決定要不要幫忙，不要替門主決定'); hi.push('在' + D.GO[g] + '遇見' + D.p(id).n);
  };
  /* 擱一年沒理，人就去了別處 */
  E.metTick = function (S, bigs) { S.met = S.met.filter(function (m) { m[3] = 0; if (S.t - m[2] < 36) return true; E.away(S, m[0]); bigs.push('聽說先前見過的' + D.p(m[0]).n + '投了別的門派'); return false; }); };
  E.helpP = function (S, id) { var r = E.meetOf(S, id).r; return E.actP(S, 'me', r[0], r[0] === 'fight' ? r[1] || D.p(id).lv : r[1]); };
  E.helpNo = function (S, id, pay) { var m = E.metAt(S, id), M = E.meetOf(S, id); return !m || m[1] < 2 ? '還不知道牽掛' : m[1] === 3 ? '' : m[3] ? '這旬試過了' : S.hp < 1 ? '這旬的心力用完了' : pay && S.g < M.g ? '銀兩不夠' : !pay && S.m.inj ? '你的傷還沒好' : ''; };
  function join(S, id) { if (S.dis.length >= 6) return false; S.met = S.met.filter(function (m) { return m[0] !== id; }); var x = E.mk(S, id); x.bd = 3; x.bt = S.t; x.mood = 2; S.dis.push(x); return true; }
  E.help = function (S, id, pay) {
    var e = E.helpNo(S, id, pay), m = E.metAt(S, id), M = E.meetOf(S, id), n = D.p(id).n, he = X.pron(id), s, ok; if (e) return { err: e };
    if (m[1] === 3) { if (!join(S, id)) return { err: '核心弟子已滿六人' }; return { ok: true, join: 1, say: n + '依約上山，門主收' + he + '入門。', log: n + '入門', hi: n + '入門' }; }
    S.hp--; m[2] = S.t; S.ux = 1;
    if (pay) { S.g -= M.g; ok = true; s = '門主出銀兩 ' + M.g + '，幫' + n + '了結牽掛。'; }
    else { var r = M.r, arg = r[0] === 'fight' ? r[1] || D.p(id).lv : r[1]; ok = hit(S, E.helpP(S, id)); if (r[0] === 'fight') { S.used = 1; if (ok) S.win = 1; else X.hurt(S, S.m, 1, 2); } s = '門主' + she(id, r[2]) + '，結果：' + (ok ? '成。' : '未成。' + (S.m.inj ? '門主' + X.HW(S.m.inj) + '，要養 ' + S.m.inj + ' 旬。' : '') + n + '的牽掛還在，之後可以再試。'); }
    if (!ok) { m[3] = 1; return { ok: false, say: s, log: '幫' + n + '了結牽掛：未成' }; }
    s += she(id, M.end) + '。'; if (join(S, id)) return { ok: true, join: 1, say: s + n + '拜入門下。', log: '幫' + n + '了結牽掛，' + he + '入門了', hi: n + '入門' };
    m[1] = 3; return { ok: true, say: s + n + '願意來，只是門裡的核心弟子已滿，先在山下等消息。', log: n + '願意入門，等有位子' };
  };

  /* ---------- 珠子：先起疑，換一旬再看到才知情。hid 0 貼身 1 收在石室 2 剛出關還沒拿回來 ---------- */
  E.glimpse = function (S, n) {
    n = String(n || '').replace(/[|,;.〕〔\s]/g, '').slice(0, 6); if (S.hid || !n || n === S.u.name || n === '無' || n === '名字' || S.know.indexOf(n) >= 0) return 0;
    var a = S.sus.filter(function (x) { return x[0] === n; })[0], eye = E.K(S).eye.some(function (i) { return D.p(i).n === n; });
    if (a ? S.t > a[1] : eye) { S.sus = S.sus.filter(function (x) { return x !== a; }); return E.saw(S, n) ? 2 : 0; }
    if (a) return 0; if (S.sus.length >= 5) S.sus.shift(); S.sus.push([n, S.t]); return 1;
  };
  E.susTick = function (S) { S.sus = S.sus.filter(function (x) { return S.t - x[1] < 36 && S.know.indexOf(x[0]) < 0; }); };
})(typeof window === 'undefined' ? globalThis : window);
