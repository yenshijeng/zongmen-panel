/* 門派面板主程式：畫面、送出、和對話對齊。
   對齊原理：每則送出的訊息都帶〔檔 存檔編號-回合|完整狀態〕。看畫面上最後一行就知道對話走到哪一回合，
   比本機舊＝玩家回溯了；比本機新或本機沒有＝用那一行重建。 */
(function () {
  var D = ZMD, E = ZME, L = ZML, ST = ZMStore, VER = '0.6.1', cp = E.cp, $ = function (i) { return document.getElementById(i); };
  var LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname), HOST = LOCAL ? location.origin : 'https://lunatalk.ai', EMB = parent !== window;
  var role = '', conv = '', where = null, V = null, msgs = [], last = null, busy = false, busyAt = 0, tab = 'mid', chain = Promise.resolve(), lost = false, canStore = true, line = null, CL = null, atSig = '', held = null, holdT = 0, clr = false, late = false, demo = !EMB, waitDraft = '';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function post(m) { if (EMB) parent.postMessage(Object.assign({ zm: 1 }, m), HOST); }
  var tt; function toast(s) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(function () { $('toast').hidden = true; }, 4200); }
  var key = function () { return 's:' + role + ':' + conv; };
  /* at 只在內容真的變了才更新，光是打開對話不算玩過 */
  function save() { if (!V) return; var g = JSON.stringify([V.aid, V.n, V.s, V.notes, V.log.length]); if (!V.at || atSig && atSig !== g) V.at = Date.now(); atSig = g; if (conv) ST.set(key(), V); arm(); CL.queue(); }
  function S() { return V && V.s; }
  function top() { return V && V.snaps[V.snaps.length - 1]; }
  var rid = function (n) { var a = '23456789abcdefghjkmnpqrstuvwxyz', r = ''; crypto.getRandomValues(new Uint8Array(n)).forEach(function (x) { r += a[x % a.length]; }); return r; };
  var hash = function (s) { s = s.replace(/\s+/g, ''); var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36) + ':' + s.length; };

  var SUM = /^[#\s]*(📍|[剧劇]情摘要)/;                        /* 平台自動插入的摘要，不是回覆 */
  /* ================= 對齊 ================= */
  function scanLine(list) { for (var i = list.length - 1; i >= 0; i--) if (list[i].r === 'u') { var x = L.dec(list[i].t); if (x) { x.i = i; x.text = list[i].t; return x; } } return null; }
  function replyAfter(list, i) { var r = null; for (var k = i + 1; k < list.length && list[k].r !== 'u'; k++) if (!SUM.test(list[k].t)) { var x = L.reply(list[k].t); if (!r || x.ok) r = { t: list[k].t, x: x }; } return r; }
  function applyReply(r) {
    var p = top(); if (!p || !r) return; var h = hash(r.t); if (p.h === h) return;
    var again = !!p.h; if (again && p.dirty) toast('這則回覆換過了。之後在面板排的事已退回，請再看一次');
    var keep = p.h ? null : p.dirty ? V.s : null;               /* 回覆到之前玩家就先排了事：保留，直接疊上去 */
    V.s = keep || cp(p.sent); if (again) V.notes = [];
    var out = E.applyRec(V.s, r.x); p.h = h; p.dirty = !!keep; V.log = V.log.filter(function (g) { return !(g.n === V.n && (g.k === 'r' || g.k === 'f' && !keep)); });
    out.forEach(function (s) { V.log.push({ n: V.n, t: V.s.t, k: 'r', s: s }); });
    if (r.x.saw.length && out.some(function (s) { return s.indexOf('珠子') > 0; })) toast(out.filter(function (s) { return s.indexOf('珠子') > 0; }).join('、'));
  }
  function adopt(x, log) { V = { v: 1, role: role, aid: x.aid, n: x.n, s: cp(x.S), notes: [], log: log || [], snaps: [{ n: x.n, before: null, sent: cp(x.S), say: L.ruling(x.text), text: L.userText(x.text), seen: true, at: 0 }] }; }
  function sync(st) {
    msgs = st.msgs; lost = false;
    var x = line = scanLine(msgs), p = top(), msg = '';
    if (x && clr) closeM();                                   /* 訊息晚到：先前問的「只剩開場白」不算數 */
    if (!x) {
      if (!V) arm();                                          /* 這個對話還沒有門派：請載入器丟掉上一個對話備好的狀態 */
      var said = msgs.some(function (m) { return m.r === 'u'; });
      if (V && p && !p.seen) { draw(); return; }              /* 剛送出，還沒出現在畫面上 */
      if (!said && V && V.n && (st.op || st.total <= 2)) { draw(); if (!V.asked) askCleared(); return; }
      if (!V && said) lost = true;
      draw(); return;
    }
    var r = replyAfter(msgs, x.i);
    if (!V) { adopt(x); msg = '已從對話接回進度：' + E.date(V.s.t); }
    else if (V.aid !== x.aid) { ST.set('old:' + role + ':' + conv, V); adopt(x); msg = '對話是另一局的進度，已照對話接回'; }
    else if (x.n > V.n) { ST.set('old:' + role + ':' + conv, V); adopt(x, V.log); msg = '對話比這台的存檔新，已照對話接回'; }
    else if (x.n === V.n) { p.seen = true; }
    else {
      if (!p.seen && x.n >= V.n - 1) { draw(); return; }      /* 上一則剛送出 */
      ST.set('old:' + role + ':' + conv, V);
      var i = V.snaps.length - 1; while (i >= 0 && V.snaps[i].n !== x.n) i--;
      var log = V.log.filter(function (g) { return g.n <= x.n && !(g.n === x.n && g.k === 'f'); });
      if (i >= 0) { V.snaps = V.snaps.slice(0, i + 1); V.n = x.n; V.s = cp(V.snaps[i].sent); V.snaps[i].h = ''; V.snaps[i].dirty = false; V.notes = []; V.log = log; } else adopt(x, log);
      msg = '對話往回走了，門派已退回 ' + E.date(V.s.t);
    }
    applyReply(r); last = r && r.x || null; save(); draw(); if (msg) toast(msg);
  }
  /* ---------- 換對話的空檔 ----------
     聊天畫面和對話編號不會同時換。讀到的訊息可能屬於別的對話時先等，不寫存檔、不讓送出；等不到變化才照畫面處理 */
  function owner(aid, cv) {   /* 這台有沒有別的對話存著這一局 */
    return ST.keys('s:' + role + ':').then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== 's:' + role + ':' + cv; }).map(function (k) { return ST.get(k); })); }).then(function (a) { return a.some(function (v) { return v && v.aid === aid; }); });
  }
  function doubt(st, v) {   /* 要先等幾毫秒，0＝不用等 */
    var x = scanLine(st.msgs), p = v && v.snaps[v.snaps.length - 1];
    if (!x) return Promise.resolve(v && v.n && !v.asked && !(p && !p.seen) && !st.msgs.some(function (m) { return m.r === 'u'; }) ? 5000 : 0);
    if (v && x.aid === v.aid) return Promise.resolve(0);
    return owner(x.aid, st.conv).then(function (o) { return o ? 15000 : v ? 5000 : 0; });
  }
  function wait(st, ms) { held = st; arm(); draw1(); holdT = setTimeout(function () { chain = chain.then(function () { if (held === st) { held = null; return step(st, true); } }); }, ms); }
  function onState(st) { clearTimeout(holdT); held = null; return step(st, false); }
  function step(st, force) {
    var id = st.role + '|' + st.conv, x0;
    if (!st.conv && conv && st.role === role) {              /* 編號暫時讀不到：同一局就照舊，不是就等 */
      x0 = scanLine(st.msgs); if (V && x0 && x0.aid === V.aid) return sync(st);
      if (!force) return wait(st, 5000);
    }
    if (where === id) return (force ? Promise.resolve(0) : doubt(st, V)).then(function (ms) { if (ms) return wait(st, ms); sync(st); if (late) { late = false; CL.open(st.cloud); } });
    /* 剛立派或剛接續時，平台才給出對話編號：沿用手上的，不要重讀 */
    if (where && where.split('|')[0] === st.role && !conv && V && st.conv) return ST.get('s:' + role + ':' + st.conv).then(function (v) {
      if (v && v.v === 1 && v.role === role && v.s) V = v; conv = st.conv; where = id; sync(st); CL.open(st.cloud);   /* 這個對話原本就有存檔：用它，不拿手上的蓋過去 */
    });
    CL.leave(); late = false; atSig = ''; line = null; role = st.role; conv = st.conv; V = null; last = null; msgs = []; arm();
    return (conv ? ST.get(key()) : Promise.resolve(null)).then(function (v) { where = id; if (v && v.v === 1 && v.role === role && v.s) V = v; closeM();
      return (force ? Promise.resolve(0) : doubt(st, V)).then(function (ms) { if (ms) { draw(); late = true; wait(st, ms); } else { sync(st); CL.open(st.cloud); } });
    });
  }
  function askCleared() {
    modal('<h3>對話只剩開場白</h3><p>這台存著「' + esc(S().u.sect) + '」' + E.date(S().t) + ' 的進度。要重新立派，還是帶著進度繼續？</p><div class="row"><button class="gold" data-a="keep">帶著進度繼續</button><button data-a="refound">重新立派</button></div>'); clr = true;
  }

  /* ================= 送出 ================= */
  var homeIds = function (s) { return s.dis.filter(function (x) { return !x.back; }).map(function (x) { return x.id; }); };
  function present(s, text, say, all) {
    var ids = homeIds(s), hot = ids.filter(function (id) { var n = D.P[id].n; return (say || '').indexOf(n) >= 0 || text.indexOf(n) >= 0 || (!all && last && last.at.indexOf(n) >= 0); });
    if (all) ids.forEach(function (id) { if (hot.indexOf(id) < 0) hot.push(id); });
    var names = D.P.map(function (p) { return p.n; }), oth = all || !last ? [] : last.at.filter(function (n) { return names.indexOf(n) < 0 && n !== s.u.name && !/^(你|門主|玩家)$/.test(n); }).map(function (n) { return L.clean(n, 10); }).slice(0, 4);
    return { at: hot.slice(0, 5), others: oth };
  }
  function build(n, s, say, text, all) { var p = present(s, text, say, all); return L.msg({ aid: V.aid, n: n, S: s, say: say, at: p.at, others: p.others, text: text }); }
  function notes() { var a = V.notes.slice(); if (V.cont) a.unshift('這是接著先前進度新開的對話，請簡短交代現在的處境，接著寫下去，不要重演開場。最近的事：' + V.log.slice(-5).map(function (g) { return g.s; }).join('；') + '。'); return a.join(''); }
  function commit(before, say, text, logs) {
    var bn = V.notes; V.n++; V.notes = []; V.snaps.push({ n: V.n, before: before, bn: bn, cont: V.cont, sent: cp(V.s), say: say, text: text, seen: false, at: Date.now(), ln: V.log.length }); V.cont = 0; V.asked = 0;
    while (V.snaps.length > 10) V.snaps.shift();
    (logs || []).forEach(function (s) { V.log.push({ n: V.n, t: V.s.t, k: 'p', s: s }); }); V.log = V.log.slice(-200);
  }
  function undo() { var p = top(); if (!p) return; if (!p.before) { ST.del(key()); V = null; draw(); return; } V.s = p.before; V.notes = p.bn || []; V.cont = p.cont; V.snaps.pop(); V.n--; V.log = V.log.slice(0, p.ln); save(); draw(); }
  function ready() {
    if (held) { toast('對話還在切換，請稍候'); return false; }
    if (busy) { toast('AI 還在回覆，請稍候'); return false; }
    var p = top(); if (p && !p.seen && Date.now() - p.at < 9000) { toast('上一則還在送出，請稍候'); return false; }
    if (p && !p.seen) { pend(); return false; } return true;
  }
  /* before：算之前的狀態。say 已含結果 */
  function go(before, say, text, logs, all) {
    commit(before, say, text, logs); var m = build(V.n, V.s, say, text, all); top().raw = m; save(); draw();
    if (demo) { top().seen = true; msgs.push({ r: 'u', t: m }); draw(); return; }
    post({ t: 'fill', n: V.n, text: m, conv: conv });
  }
  function talk(text) {
    text = String(text || '').trim(); if (!text) return toast('先寫下你要做什麼'); if (!ready()) return;
    var b = cp(V.s), saw = $('sawWho').value, say = notes();
    if (saw && E.saw(V.s, saw)) { say += saw + '看見了你的珠子。'; V.log.push({ n: V.n + 1, t: V.s.t, k: 'p', s: saw + '看見了珠子' }); }
    waitDraft = text; $('input').value = ''; go(b, say + CHAT, text);
  }
  var CHAT = '除了玩家這句話，沒有別的結果。日期不變，錢糧不變。';
  function pass() {
    if (!ready()) return; var b = cp(V.s), pre = notes(), r = E.pass(V.s);
    closeM(); go(b, pre + r.say, '我照這旬的安排過完十天。', r.log.concat('銀兩 ' + sg(r.sum.dg) + '、糧食 ' + sg(r.sum.df)), true); setTab('mid');
  }
  var sg = function (n) { return (n >= 0 ? '+' : '') + n; };
  function arm() { if (V && EMB && !held) { var m = build(V.n + 1, V.s, notes() + CHAT, ''); post({ t: 'arm', n: V.n + 1, text: m, conv: conv }); } else post({ t: 'arm' }); }
  function pend() {
    modal('<h3>上一則訊息沒有送到</h3><p>畫面上找不到你剛才送出的訊息。門派的數字已經先算好，選一個處理方式。</p><p class="q">' + esc((top().text || '').slice(0, 80)) + '</p><div class="row"><button class="gold" data-a="resend">重新送出，數字不再變</button><button data-a="undo">撤回，回到按之前</button></div>');
  }
  window.addEventListener('message', function (e) {
    var d = e.data; if (!EMB || e.source !== parent || e.origin !== HOST || !d || d.zm !== 1) return;
    if (d.t === 'state') chain = chain.then(function () { return onState(d); }).catch(function (x) { toast('讀取對話出錯：' + x.message); });
    else if (d.t === 'busy') { if (d.on && !busy) busyAt = Date.now(); busy = d.on; draw1(); }
    else if (d.t === 'consumed') { if (V && d.n === V.n + 1 && (d.conv === undefined || d.conv === conv)) { commit(cp(V.s), notes() + CHAT, d.text); save(); draw(); } }
    else if (d.t === 'filled' && d.err) { toast(d.err); if (V && top() && top().n === d.n && !top().seen) { var t = top().text; undo(); if (V && waitDraft === t) $('input').value = t; } }
    else if (d.t === 'unsent') pend();
    else if (d.t === 'shown') [60, 300, 900].forEach(function (ms) { setTimeout(bottom, ms); });   /* 剛顯示時框架尺寸還是 0，等它更新 */
  });

  /* ================= 畫面 ================= */
  function setTab(t) { tab = t; document.body.setAttribute('data-tab', t);[].forEach.call(document.querySelectorAll('#tabs button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-t') === t); }); if (t === 'mid') bottom(); }
  function bottom() { var s = $('stream'); s.scrollTop = s.scrollHeight; }
  function draw1() {
    var p = top(), wait = p && !p.seen, on = busy || (wait && Date.now() - p.at < 9000); $('busy').hidden = !on && !held; $('busyT').textContent = held ? '等對話載入' : busy ? 'AI 回覆中，' + Math.floor((Date.now() - busyAt) / 1000) + ' 秒' : '送出中';
    $('stuck').hidden = !(wait && !on);
  }
  setInterval(draw1, 1000);
  function draw() {
    draw1(); CL.tip(); var s = S(), show = !!s; $('game').hidden = !show; $('found').hidden = show || lost || (!where && !demo); $('lost').hidden = show || !lost; $('load').hidden = show || !!where || demo;
    if (!show) { if (!$('found').hidden) drawFound(); return; }
    $('sect').textContent = s.u.sect; $('sub').textContent = D.STAGE[s.stage] + '・' + D.FAME[E.fame(s.fame)][1] + '・' + D.PLACE[s.u.place].n;
    var net = E.heads(s);
    $('date').textContent = E.date(s.t); $('gold').innerHTML = '<b>' + s.g + '</b> 兩<small>' + E.moneyWord(s.g) + '</small>'; $('food').innerHTML = '<b>' + s.f + '</b> 糧<small>' + E.foodWord(s) + '<span>，每旬吃 ' + net + '</span></small>';
    /* 左：珠子、建築 */
    var pi = E.pearl(s.t), nx = E.pearlNext(s.t);
    $('pearl').innerHTML = '<i class="orb o' + pi + '"></i><div><b>' + D.PEARL[pi] + '</b><span>' + D.PEARL_NOTE[pi] + '</span><span>' + (nx ? '再 ' + nx + ' 旬進入「' + D.PEARL[pi + 1] + '」' : '化形會在之後的版本開放') + '</span><span>知情：' + (s.know.length ? esc(s.know.join('、')) : '沒有人') + '</span></div>';
    $('blds').innerHTML = mapHtml(s);
    $('goal').innerHTML = goal(s);
    /* 右：門主與弟子 */
    var fj = document.activeElement && document.activeElement.getAttribute('data-job');
    $('ppl').innerHTML = person(s, 'me') + s.dis.map(function (x) { return person(s, x.id); }).join('') + '<p class="dim">雜役 ' + s.w + '／' + E.cap(s) + ' 人。每三人抵一個工，平時種糧，冬天沒有收成。</p>';
    $('cand').hidden = !s.cand; if (s.cand) $('cand').innerHTML = (s.cand[0] === 'w' ? '' : faceB(+s.cand)) + '<p>' + esc(E.candText(s)) + '。</p><div class="row"><button class="gold" data-a="cy">收下</button><button data-a="cn">不收</button></div><small>過了這旬，人就走了</small>';
    var on = E.K(s).on; $('kxBar').hidden = !on; if (on) $('kxBar').innerHTML = '<b>有口信</b>' + esc(E.kxBy(s)) + '：' + esc(D.KX[on.i].n);
    if (fj) { var fe = $('ppl').querySelector('[data-job="' + fj + '"]'); if (fe) fe.focus(); }
    drawStream(); saws(s);
  }
  /* 弟子頭像：img/av/編號.webp，編號同 D.P 順序。讀不到就藏起來，名字仍在 */
  function face(id) { return '<img class="av" src="img/av/' + id + '.webp?v=' + VER + '" alt="" onerror="this.remove()">'; }
  function faceB(id) { return '<button class="avb" data-a="pt" data-i="' + id + '" aria-label="看' + D.P[id].n + '的立繪">' + face(id) + '</button>'; }
  /* 整張立繪：img/pt/編號.webp */
  function mPt(id, head) {
    var P = D.P[id], s = S(), x = s && E.who(s, id);
    modal('<img class="pt" src="img/pt/' + id + '.webp?v=' + VER + '" alt="' + P.n + '"><div class="ptx">' + (head ? '<p class="gd">' + esc(head) + '</p>' : '') + '<h3>' + P.n + '<small>' + E.realm(x ? x.lv : P.lv) + '</small></h3><p>' + esc([P.sex, P.age + ' 歲', P.from, '用' + P.wp].join('，')) + '</p><p>' + esc(P.way) + '</p></div>'); $('modal').className = 'ptm';
  }
  /* 山門圖：底圖＋建築牌＋這旬在場的人。小圖用名字最後一字，放大才寫全名 */
  function mapHtml(s) {
    var at = D.B.map(function () { return []; }), out = [];
    ['me'].concat(s.dis.map(function (x) { return x.id; })).forEach(function (id) {
      var x = E.who(s, id), i = x.back ? -1 : x.inj ? 5 : x.job === 'b' ? s.pj : D.AT[x.job]; (i >= 0 ? at[i] : out).push(id);
    });
    var chip = function (id) { var n = E.nameOf(s, id), x = E.who(s, id), z = Array.from(n); return '<i class="' + (id === 'me' ? 'me' : '') + (x.inj ? ' hurt' : '') + '" title="' + esc(n) + '">' + (id === 'me' ? '<em>' + esc(z[z.length - 1]) + '</em>' : face(id)) + '<u>' + esc(n) + '</u></i>'; };
    var h = D.B.map(function (b, i) {
      var lv = s.b[i], on = s.pj === i, p = D.SPOT[i], st = on ? '還要 ' + s.pw + ' 工' : lv ? (lv === 1 ? '一級' : '二級') : '未建';
      return '<button class="bd' + (lv ? '' : ' no') + (on ? ' on' : '') + '" data-a="bd" data-i="' + i + '" style="left:' + p[0] + '%;top:' + p[1] + '%;width:' + p[2] + '%;height:' + p[3] + '%"><span class="tag"><b>' + b.n + '</b><small>' + st + '</small></span>' + (at[i].length ? '<span class="who">' + at[i].map(chip).join('') + '</span>' : '') + '</button>';
    }).join('');
    if (out.length) h += '<div class="out"><small>下山</small>' + out.map(chip).join('') + '</div>';
    var vs = (E.K(s).on ? '<button data-a="kx">有口信</button>' : '') + (s.cand ? '<button data-a="visit">' + (s.cand[0] === 'w' ? '流民' : esc(D.P[+s.cand].n)) + '等你答覆</button>' : ''); if (vs) h += '<div class="visit">' + vs + '</div>';
    return h;
  }
  /* 口信：誰來、什麼事、兩邊各說一句，再由門主選 */
  function mKx() {
    var s = S(), on = E.K(s).on; if (!on) return; var e = D.KX[on.i], sp = function (id, t) { return id === -2 || !t ? '' : '<div class="sp">' + (id >= 0 ? faceB(id) : '') + '<p><b>' + E.kxSp(id) + '</b>「' + esc(t) + '」</p></div>'; }, d = e.def;
    modal('<h3>' + esc(e.n) + '</h3><div class="kq">' + (e.night ? faceB(on.a) : '') + '<p><b>' + esc((e.night ? '守夜的' : '') + E.kxBy(s)) + '</b>「' + esc(e.x) + '」</p></div>' + sp(on.a, e.la) + sp(on.b, e.lb) + (e.own && on.a !== e.who && on.b !== e.who ? sp(e.who, e.own) : '') +
      '<div class="ko">' + e.opt.map(function (o, i) {
        var no = E.kxNo(s, i), pk = o.pick && !no ? '<label>誰去<select id="kxP">' + E.kxPick(s).map(function (id) { return '<option value="' + id + '">' + D.P[id].n + '（' + E.realm(E.who(s, id).lv) + '）</option>'; }).join('') + '</select></label>' : '';
        return pk + '<button data-a="kxo" data-i="' + i + '"' + (no ? ' disabled' : '') + '><b>' + esc(o.t) + '</b>' + E.kxTip(s, i).map(function (t) { return '<small>' + esc(t) + '</small>'; }).join('') + (no ? '<small class="r">' + no + '</small>' : '') + '</button>';
      }).join('') + '</div><p class="dim">想先問清楚，關掉這張直接打字。過了這旬還沒答，' + esc(typeof d === 'number' ? '就會變成「' + e.opt[d].t + '」' : d.s) + '。</p>'); $('modal').className = 'kxm';
  }
  function doKx(i) {
    if (!ready()) return; var s = V.s, on = E.K(s).on; if (!on) return closeM(); var no = E.kxNo(s, i); if (no) return toast(no);
    var e = D.KX[on.i], o = e.opt[i], pk = o.pick ? +$('kxP').value : null, b = cp(s), pre = notes(), r = E.answer(s, i, pk); closeM();
    go(b, pre + r.say + '日期不變。', '「' + e.n + '」這件事，我決定：' + o.t + (pk != null ? '，讓' + D.P[pk].n + '去' : '') + '。', [r.log], true); setTab('mid');
  }
  function mMap() { modal('<h3>' + esc(S().u.sect) + '</h3><div class="map">' + mapHtml(S()) + '</div>'); $('modal').className = 'wide'; }
  function goal(s) {
    var c = function (ok, t) { return '<li class="' + (ok ? 'ok' : '') + '">' + t + '</li>'; };
    if (s.stage === 0) return '<h4>到「立足」還差</h4><ul>' + c(s.b[0] >= 1, '山門一級') + c(s.dis.length >= 3, '核心弟子三人（' + s.dis.length + '）') + c(s.fame >= 25, '名望二十五（' + s.fame + '）') + '</ul>';
    if (s.stage === 1) return '<h4>到「小有名氣」還差</h4><ul>' + c(s.fame >= 80, '名望八十（' + s.fame + '）') + c(s.b.filter(function (b) { return b > 1; }).length > 1, '兩座建築二級') + c(!!s.win, '動手贏過一場') + '</ul>';
    return '<h4>小有名氣</h4><p class="dim">名望 ' + s.fame + '。第一版到這裡，之後可以繼續經營。</p>';
  }
  function person(s, id) {
    var me = id === 'me', x = E.who(s, id), P = me ? { sex: s.u.sex, age: s.u.age, from: '現代人' + D.WAY[s.u.way], way: s.u.aim, wp: s.u.wp } : D.P[id], md = x.mood || 0, st = [];
    if (x.back) st.push('<em class="t">在外，' + (x.back > 1 ? x.back + ' 旬後' : '下旬') + '回來</em>'); if (x.inj) st.push('<em class="r">休養，還要 ' + x.inj + ' 旬</em>');
    if (!me) st.push('<em class="' + (md <= -3 ? 'r' : '') + '">' + (md <= -4 ? '想離開' : md <= -2 ? '心裡有怨' : md < 2 ? '平常' : md < 4 ? '信服' : '死心塌地') + '</em>');
    if (x.xp >= 100) st.push('<em class="t">差一個契機</em>');
    var js = Object.keys(D.JOB).filter(function (j) { return D.JOB[j].who.indexOf(me ? 'm' : 'd') >= 0; });
    return '<article class="pp' + (me ? '' : ' hv') + '">' + (me ? '' : faceB(id)) + '<header><b>' + esc(me ? s.u.name : P.n) + '</b>' + (me ? '<i>門主</i>' : '') + '<span>' + E.realm(x.lv) + '</span></header><p>' + esc([P.sex, P.age + ' 歲', P.from, P.way, '用' + P.wp].filter(Boolean).join('，')) + '</p><div class="xp"><i style="width:' + Math.min(100, x.xp | 0) + '%"></i></div><div class="st">' + st.join('') + '</div>' +
      '<label>這旬<select data-job="' + id + '"' + (x.back ? ' disabled' : '') + '>' + js.map(function (j) { var e = E.canJob(s, id, j); return '<option value="' + j + '"' + (x.job === j ? ' selected' : '') + (e && x.job !== j ? ' disabled' : '') + '>' + D.JOB[j].n + (e && x.job !== j ? '（' + e + '）' : '') + '</option>'; }).join('') + '</select></label><small>' + D.JOB[x.job].tip + '</small></article>';
  }
  function saws(s) { var v = $('sawWho').value, a = s.dis.map(function (x) { return D.P[x.id].n; }).concat(last ? last.at : []).filter(function (n, i, z) { return z.indexOf(n) === i && n !== s.u.name && s.know.indexOf(L.clean(n, 6)) < 0; }); $('sawWho').innerHTML = '<option value="">沒有人看見珠子</option>' + a.map(function (n) { return '<option value="' + esc(L.clean(n, 6)) + '">' + esc(n) + '看見珠子</option>'; }).join(''); $('sawWho').value = a.map(function (n) { return L.clean(n, 6); }).indexOf(v) >= 0 ? v : ''; }
  var sig = '';
  function para(t) { return t.split(/\n+/).map(function (l) { l = l.trim(); if (!l) return ''; var m = l.match(/^([^：:「」\s]{1,10})[：:]\s*([「『][\s\S]*)$/); var k = m ? D.P.map(function (p) { return p.n; }).indexOf(L.clean(m[1], 10)) : -1; return m ? '<p class="say">' + (k >= 0 ? faceB(k) : '') + '<b>' + esc(m[1]) + '</b>' + esc(m[2]) + '</p>' : '<p>' + esc(l) + '</p>'; }).join(''); }
  function drawStream() {
    var li = msgs.length - 1, p = top(); while (li > 0 && SUM.test(msgs[li].t)) li--;   /* 摘要排在最後時，選項仍要出現 */
    var h = msgs.map(function (m, i) {
      if (m.r === 'u') { var ru = L.ruling(m.t).replace(CHAT, '').trim(); return '<div class="u">' + (ru ? '<details' + (i >= li - 1 ? ' open' : '') + '><summary>面板結算</summary>' + esc(ru) + '</details>' : '') + '<p>' + esc(L.userText(m.t)) + '</p></div>'; }
      if (SUM.test(m.t)) return ''; var x = L.reply(m.t), o = i === li && !busy && x.opts.length ? '<div class="opts">' + x.opts.map(function (t) { return '<button data-a="opt" data-s="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>' : '';
      return '<div class="a">' + (x.place ? '<h5>' + esc(x.place) + '</h5>' : '') + para(x.body) + o + '</div>';
    }).join('');
    if (p && !p.seen) h += '<div class="u wait"><p>' + esc(p.text) + '</p></div>'; if (!h) h = '<p class="dim">' + (V.cont ? '寫下一句話或按「過這一旬」，劇情會接著先前的進度寫下去。' : '門派立好了，等第一段劇情。') + '</p>';
    if (h === sig) return; sig = h; $('stream').innerHTML = h; bottom();
  }

  /* ---------- 立派 ---------- */
  var F = { way: 0, place: 1, dis: [0, 1], sex: '男' }, fDone = false;
  function drawFound() {
    if (fDone) return; fDone = true;
    $('fWay').innerHTML = [['魂穿', '附身此世的人。開局凝勁境，前三個月身體不熟，動手會吃虧'], ['身穿', '帶著原本的身體。開局引氣境，練功快一倍']].map(function (a, i) { return '<button data-f="way" data-v="' + i + '"><b>' + a[0] + '</b><span>' + a[1] + '</span></button>'; }).join('');
    $('fSex').innerHTML = ['男', '女'].map(function (a) { return '<button data-f="sex" data-v="' + a + '"><b>' + a + '</b></button>'; }).join('');
    $('fPlace').innerHTML = D.PLACE.map(function (a, i) { return '<button data-f="place" data-v="' + i + '"><b>' + a.n + '</b><span>' + a.perk + '</span></button>'; }).join('');
    $('fDis').innerHTML = D.START.map(function (i) { var P = D.P[i]; return '<button data-f="dis" data-v="' + i + '">' + face(i) + '<b>' + P.n + '</b><span>' + [P.sex, P.age + ' 歲', P.from, E.realm(P.lv), P.way].join('，') + '</span></button>'; }).join('');
    paintF();
    ST.keys('s:' + role + ':').then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== key(); }).map(function (k) { return ST.get(k); })); }).then(function (a) {
      a = a.filter(function (v) { return v && v.s && v.role === role; }).sort(function (x, y) { return y.at - x.at; }).slice(0, 3); if (!a.length) return; $('fCont').hidden = false;
      $('fCont').innerHTML = '<h3>接續先前的門派</h3>' + a.map(function (v, i) { return '<button data-c="' + i + '"><b>' + esc(v.s.u.sect) + '</b><span>' + E.date(v.s.t) + '，' + D.STAGE[v.s.stage] + '，弟子 ' + v.s.dis.length + ' 人</span></button>'; }).join('');
      [].forEach.call($('fCont').querySelectorAll('button'), function (b) { b.onclick = function () { carry(a[+b.getAttribute('data-c')]); }; });
    });
  }
  /* 雲端或存檔碼的進度接進這個對話：還沒立派就當成接續，已經有進度就換掉、下一則送出 */
  function into(v) {
    if (!V) return carry(v); ST.set('old:' + role + ':' + conv, V);
    V = { v: 1, role: role, aid: V.aid, n: V.n, s: v.s, notes: [], log: (v.log || []).map(function (g) { return { n: 0, t: g.t, k: g.k, s: g.s }; }), snaps: V.snaps.slice(-1), cont: 1, asked: 1 }; if (top()) { top().dirty = true; top().h = top().h || ''; } save(); draw(); toast('已載入');
  }
  CL = ZMCloud({ V: function () { return V; }, role: function () { return role; }, conv: function () { return demo ? '' : conv; }, line: function () { return line; }, lost: function () { return lost; }, busy: function () { return busy; }, into: into, toast: toast, modal: modal, closeM: closeM, post: post, esc: esc,
    setV: function (v, fresh) { V = v; lost = false; sig = ''; if (fresh) { atSig = ''; if (line && line.aid === V.aid && line.n === V.n) { var r = replyAfter(msgs, line.i); if (r && top() && top().h) top().h = hash(r.t); if (r) { applyReply(r); last = r.x; } } } save(); draw(); } });
  function carry(v) { V = { v: 1, role: role, aid: rid(3), n: 1000 + Math.floor(Math.random() * 8000), s: cp(v.s), notes: [], log: v.log.map(function (g) { return { n: 0, t: g.t, k: g.k, s: g.s }; }), snaps: [], cont: 1, asked: 1 }; save(); draw(); toast('已接上「' + v.s.u.sect + '」的進度'); }
  function paintF() { [].forEach.call(document.querySelectorAll('[data-f]'), function (b) { var k = b.getAttribute('data-f'), v = b.getAttribute('data-v'); b.setAttribute('aria-pressed', k === 'dis' ? F.dis.indexOf(+v) >= 0 : String(F[k]) === v); }); }
  function found() {
    var g = function (i, n) { return L.clean($(i).value, n); }, e = '', age = parseInt($('fAge').value, 10), u = { name: g('fName', 8), sect: g('fSect', 8), wp: g('fWp', 8) || '鐵棍', aim: g('fAim', 24), look: g('fLook', 24), sex: F.sex, age: age, way: F.way, place: F.place, dis: F.dis };
    if (!u.name) e = '請填你的名字'; else if (!u.sect) e = '請填門派名'; else if (!(age >= 18 && age <= 80)) e = '年齡要在 18 到 80 之間'; else if (F.dis.length !== 2) e = '請選兩位最早跟著你的人'; else if (D.P.some(function (p) { return p.n === u.name; })) e = '這個名字和門裡的人撞名，請換一個';
    $('fErr').textContent = e; if (e) return; if (busy) return toast('AI 還在回覆，請稍候'); if (held) return toast('對話還在切換，請稍候');
    V = { v: 1, role: role, aid: rid(3), n: 1000 + Math.floor(Math.random() * 8000), s: E.found(u, crypto.getRandomValues(new Uint32Array(1))[0]), notes: [], log: [], snaps: [] };
    var A = D.P[F.dis[0]].n, B = D.P[F.dis[1]].n;
    go(null, '立派。' + u.name + '三月初七夜裡穿越到此，半個月來一路逃難，在' + D.PLACE[u.place].n + '落腳，結識' + A + '和' + B + '。今天立下「' + u.sect + '」，兩人成為最早的弟子，另有四名雜役。現在是三月下旬，還沒有建築，沒有別的結果。請用一兩段交代這半個月，再演立派當天。', '在' + D.PLACE[u.place].n + '，我當著' + A + '和' + B + '的面，說出門派的名字：' + u.sect + (u.aim ? '。宗旨是' + u.aim : '') + '。', ['立下「' + u.sect + '」'], true); setTab('mid');
  }

  /* ---------- 視窗 ---------- */
  function modal(h) { clr = false; $('modal').className = ''; $('mBody').innerHTML = h; $('modal').hidden = false; }
  function closeM() { clr = false; $('modal').hidden = true; }
  function free(e, note, log) { if (e) return toast(e); var p = top(); if (p) p.dirty = true; if (note) V.notes.push(note); if (log) V.log.push({ n: V.n, t: V.s.t, k: 'f', s: log }); save(); draw(); }
  function mBuild(i) {
    var s = S(), b = D.B[i], lv = s.b[i], on = s.pj === i;
    modal('<h3>' + b.n + (lv ? '・' + (lv === 1 ? '一級' : '二級') : '') + '</h3><p>' + b.fx + '</p>' + (on ? '<p>還要 ' + s.pw + ' 工。派人「建設」一人一工，雜役每三人一工。</p><div class="row"><button data-a="stopb">停工，拿回一半銀兩</button></div>' : lv < 2 ? '<p>' + (lv ? '升二級' : '動工') + '要 ' + b.cost[lv] + ' 兩、' + b.work[lv] + ' 工。</p><div class="row"><button class="gold" data-a="dob" data-i="' + i + '">動工</button></div>' : '<p class="dim">第一版最高二級。</p>'));
  }
  function mFood() { var s = S(), p = E.price(s), q = [5, 10, 20].filter(function (g) { return g <= s.g; }); modal('<h3>買糧</h3><p>一兩買 ' + p + ' 糧。現在有 ' + s.g + ' 兩、' + s.f + ' 糧，每旬吃 ' + E.heads(s) + '。</p><div class="row">' + (q.length ? q.map(function (g) { return '<button data-a="buy" data-i="' + g + '">' + g + ' 兩買 ' + g * p + ' 糧</button>'; }).join('') : '銀兩不夠') + '</div>'); }
  var A = { who: 'me', kind: 'fight', arg: 4 };
  function mAct() {
    var s = S(), ids = ['me'].concat(homeIds(s)); if (ids.indexOf(A.who) < 0) A.who = 'me'; if (A.kind !== 'fight' && A.arg > 3) A.arg = 1;
    var op = function (v, t, c) { return '<option value="' + v + '"' + (String(c) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>'; }, foe = last ? last.at.filter(function (n) { return n !== s.u.name && !D.P.some(function (p) { return p.n === n; }); }) : [];
    modal('<h3>當場分勝負</h3><p class="dim">結果由面板擲骰，AI 照結果演。不花時間。</p><label>誰上場<select id="aWho">' + ids.map(function (i) { return op(i, E.nameOf(s, i) + '（' + E.realm(E.who(s, i).lv) + (E.who(s, i).inj ? '，有傷' : '') + '）', A.who); }).join('') + '</select></label><label>做什麼<select id="aKind">' + Object.keys(E.ACT).map(function (k) { return op(k, E.ACT[k], A.kind); }).join('') + '</select></label><label>對象<input id="aFoe" maxlength="12" value="' + esc(foe[0] || '') + '" placeholder="對方的名字或身分"></label><label>' + (A.kind === 'fight' ? '對方境界' : '難度') + '<select id="aArg">' +
      (A.kind === 'fight' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (v) { return op(v, E.realm(v), A.arg); }) : E.DIFF.map(function (d, i) { return op(i, d[0], A.arg); })).join('') + '</select></label><label>怎麼做<input id="aText" maxlength="60" placeholder="可留白"></label><p>成功機會 <b id="aP">' + Math.round(E.actP(s, A.who === 'me' ? 'me' : +A.who, A.kind, +A.arg) * 100) + '%</b></p><div class="row"><button class="gold" data-a="doact">決定了</button></div>');
  }
  function doAct() {
    if (!ready()) return; var foe = L.clean($('aFoe').value, 12) || '對方', how = $('aText').value.trim().slice(0, 60), b = cp(V.s), pre = notes(), id = A.who === 'me' ? 'me' : +A.who, N = E.nameOf(V.s, id), r = E.act(V.s, id, A.kind, +A.arg, foe); closeM();
    var v = { fight: '跟' + foe + '動手', talk: '跟' + foe + '交涉', sneak: '潛進' + foe + '那裡', ask: '向' + foe + '打聽' }[A.kind]; go(b, pre + r.say + '日期不變。', (id === 'me' ? '我' : '我讓' + N) + v + '。' + how, [N + E.ACT[A.kind] + '（' + foe + '）：' + (r.ok ? '成' : '敗')]); setTab('mid');
  }
  function mLog() { var g = {}, o = []; V.log.forEach(function (x) { if (!g[x.t]) { g[x.t] = []; o.push(x.t); } g[x.t].push(x.s); }); var op = V ? E.open(V.s) : []; modal('<h3>江湖紀事</h3>' + (op.length ? '<h4>還沒了結</h4><ul>' + op.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '') + (o.length ? o.reverse().map(function (t) { return '<h4>' + E.date(t) + '</h4><ul>' + g[t].map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>'; }).join('') : '<p class="dim">還沒有紀錄。</p>')); }
  function mMenu() { if (CL.compare()) return; modal('<div id="clBox">' + CL.html() + '</div><h3>這台的存檔</h3><p>進度存在這個瀏覽器，每則對話也帶著完整狀態，換裝置打開同一個對話就會接回來。沒開雲端存檔時，紀事只存在這台。</p>' + (canStore ? '' : '<p class="r">這個瀏覽器不讓面板存檔，重新整理後會從對話接回。</p>') + '<div class="row"><button data-a="exp">匯出存檔碼</button><button data-a="imp">匯入存檔碼</button></div><textarea id="code" rows="4" placeholder="存檔碼"></textarea><div class="row"><button data-a="log">江湖紀事</button><button data-a="reread">從對話重讀</button><button data-a="refound">重新立派</button></div><p class="dim">數字和對話對不上時按「從對話重讀」。面板 v' + VER + '</p>'); }

  document.addEventListener('click', function (e) {
    var f = e.target.closest('[data-f]'); if (f) { var k = f.getAttribute('data-f'), v = f.getAttribute('data-v'); if (k === 'dis') { var i = F.dis.indexOf(+v); if (i >= 0) F.dis.splice(i, 1); else { if (F.dis.length > 1) F.dis.shift(); F.dis.push(+v); } } else F[k] = k === 'sex' ? v : +v; paintF(); return; }
    var b = e.target.closest('[data-a]'); if (!b) { if (e.target === $('modal')) closeM(); return; } var a = b.getAttribute('data-a'), n = +b.getAttribute('data-i'); if (a.indexOf('cl-') === 0) return CL.act(a, b);
    if (a === 'min') post({ t: 'min' }); else if (a === 'x') closeM(); else if (a === 'found') found(); else if (a === 'menu') mMenu(); else if (a === 'log') mLog(); else if (a === 'bd') mBuild(n); else if (a === 'map') mMap(); else if (a === 'pt') mPt(n); else if (a === 'kx') mKx(); else if (a === 'kxo') doKx(n); else if (a === 'visit') { closeM(); setTab('right'); $('right').scrollTop = 0; } else if (a === 'food') mFood(); else if (a === 'act') mAct(); else if (a === 'doact') doAct(); else if (a === 'pass') mPass(); else if (a === 'dopass') pass();
    else if (a === 'send') talk($('input').value); else if (a === 'opt') talk(b.getAttribute('data-s'));
    else if (a === 'dob') { var er = E.build(V.s, n); free(er, er ? '' : '門主決定動工蓋' + D.B[n].n + '，銀兩已付。', er ? '' : '動工蓋' + D.B[n].n); if (!er) { closeM(); toast('已動工，記得派人「建設」'); } }
    else if (a === 'stopb') { var bn = D.B[V.s.pj].n; free(E.cancelBuild(V.s), bn + '停工了。', bn + '停工'); closeM(); }
    else if (a === 'buy') { free(E.buyFood(V.s, n), '', '買糧，花 ' + n + ' 兩'); mFood(); }
    else if (a === 'cy' || a === 'cn') { var c0 = V.s.cand, s0 = E.takeCand(V.s, a === 'cy'); free('', s0, s0.replace(/。$/, '')); if (a === 'cy' && c0 && c0[0] !== 'w' && E.who(V.s, +c0)) mPt(+c0, '入門'); }
    else if (a === 'stuck') pend(); else if (a === 'undo') { closeM(); undo(); toast('已撤回'); } else if (a === 'resend') { closeM(); if (busy) return toast('AI 還在回覆，請稍候'); var p = top(); p.at = Date.now(); post({ t: 'fill', n: V.n, text: p.raw || build(V.n, p.sent, p.say, p.text) }); draw(); }
    else if (a === 'keep') { V.asked = 1; V.cont = 1; V.snaps = []; V.aid = rid(3); save(); closeM(); draw(); }
    else if (a === 'reread') { if (!scanLine(msgs)) return toast('畫面上的訊息沒有帶進度，請先回聊天往上翻'); ST.set('old:' + role + ':' + conv, V); V = null; ST.del(key()); closeM(); sync({ msgs: msgs, op: false, total: msgs.length }); }
    else if (a === 'refound') { if (V && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = '再按一次，確定重新立派'; return; } if (V) { ST.set('old:' + role + ':' + conv, V); ST.del(key()); } V = null; sig = ''; fDone = false; lost = false; closeM(); post({ t: 'arm' }); draw(); }
    else if (a === 'exp') ST.exportCodeZ(V).then(function (c) { $('code').value = c; $('code').select(); try { navigator.clipboard.writeText(c).then(function () { toast('已複製存檔碼'); }, function () { toast('請自行複製存檔碼'); }); } catch (x) {} });
    else if (a === 'imp') ST.importCodeZ($('code').value).then(function (v) { if (!v || v.v !== 1 || !v.s || !v.s.u) throw 0; if (v.role !== role) return toast('這是另一張卡的存檔碼'); if (!L.dec(L.enc('x', 1, v.s))) throw 0; ST.set('old:' + role + ':' + conv, V); var n0 = V.n; V = { v: 1, role: role, aid: V.aid, n: n0, s: v.s, notes: [], log: v.log || [], snaps: V.snaps.slice(-1), cont: 1, asked: 1 }; if (top()) { top().dirty = true; top().h = top().h || ''; } save(); closeM(); draw(); toast('已匯入'); }).catch(function () { toast('存檔碼讀不出來'); });
  });
  function mPass() {
    if (!ready()) return; var s = S(), idle = ['me'].concat(s.dis.map(function (x) { return x.id; })), w = [];
    if (s.f + (E.month(s.t + 1) % 10 === 0 || E.month(s.t + 1) === 11 ? 0 : Math.round(s.w * 1.5)) < E.heads(s)) w.push('糧食不夠吃完這旬'); if (s.g < E.upkeep(s)) w.push('銀兩不夠付開銷'); if (s.pj >= 0 && s.w < 3 && !idle.some(function (i) { return E.who(s, i).job === 'b'; })) w.push('有建築在蓋，但沒有人出工'); if (s.cand) w.push('山門外還有人等你答覆，過了這旬就走'); if (E.K(s).on) w.push('口信「' + D.KX[s.k.on.i].n + '」還沒答覆');
    modal('<h3>過這一旬</h3><ul class="plan">' + idle.map(function (i) { var x = E.who(s, i); return '<li><b>' + esc(E.nameOf(s, i)) + '</b>' + (x.back ? '還在路上' : D.JOB[x.job].n) + '</li>'; }).join('') + '</ul><p>固定開銷 ' + E.upkeep(s) + ' 兩、' + E.heads(s) + ' 糧。</p>' + w.map(function (t) { return '<p class="r">' + t + '</p>'; }).join('') + '<div class="row"><button class="gold" data-a="dopass">過十天</button><button data-a="x">再安排一下</button></div>');
  }
  document.addEventListener('change', function (e) {
    var t = e.target, j = t.getAttribute('data-job'); if (j) { free(E.setJob(V.s, j === 'me' ? 'me' : +j, t.value)); return; }
    var foe = $('aFoe') && $('aFoe').value, tx = $('aText') && $('aText').value; if (t.id === 'aWho') A.who = t.value; else if (t.id === 'aKind') { A.kind = t.value; A.arg = A.kind === 'fight' ? 4 : 1; } else if (t.id === 'aArg') A.arg = +t.value; else return; mAct(); $('aFoe').value = foe; $('aText').value = tx;
  });
  $('input').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && innerWidth > 860) { e.preventDefault(); talk(this.value); } });
  $('tabs').addEventListener('click', function (e) { var t = e.target.getAttribute('data-t'); if (t) setTab(t); });
  setTab('mid'); ST.probe().then(function (ok) { canStore = ok; if (demo) { where = 'demo|demo'; role = 'demo'; conv = 'demo'; } draw(); post({ t: 'hello', ver: VER }); });
  if (LOCAL) window.ZMT = { get V() { return V; }, get last() { return last; }, get busy() { return busy; } };
})();
