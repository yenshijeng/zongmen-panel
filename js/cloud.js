/* 雲端存檔。用戶端是共用模組 lt-cloud.js，後端是 lt-save；這裡只管門派面板什麼時候傳、兩台不同時怎麼選。
   原則：對話裡的〔檔〕行是準的。能照對話判斷就不問玩家；分不出來才並排比較。
   同步碼等於鑰匙：只放在請求 header、本機儲存與 LunaTalk 頁面的 localStorage，不能進對話、狀態行、存檔碼、紀事。
   X：主程式給的介面 { V(), setV(v), role(), conv(), line(), lost(), chat(), busy(), draw(), into(v), toast, modal, closeM, post, esc } */
window.ZMCloud = function (X) {
  var D = ZMD, E = ZME, L = ZML, ST = ZMStore, LT = LTCloud, DELAY = window.ZM_CLOUD_DELAY || 10000, GAP = window.ZM_CLOUD_GAP || 45000;
  var C = LT.create({ game: 'zongmen', store: ST, role: X.role }), auto = true, tipOff = true, show = false;
  var cs = fresh();
  function fresh() { return { st: '', msg: '', t: 0, rt: 0, pt: 0, pre: null, ver: 0, sig: '', on: false, fly: false, more: false, need: false, last: 0, offer: false, ask: null }; }
  var hash = function (s) { for (var h = 5381, i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length; };
  var key = function () { return X.conv() ? 'conv:' + X.conv() : ''; };
  /* 版本號跟著同步碼分開記，換碼後不會把別組的版本號當成自己的 */
  var vk = function (k) { return k + '#' + hash(C.code()); }, sk = function (k, r) { return 'cloud.sig.' + r + '.' + vk(k); };
  var id = function () { return X.role() + '|' + X.conv(); };
  function st(s, m) { cs.st = s; cs.msg = m || ''; paint(); }
  var ICON = { ok: '✓', wait: '…', up: '↑', fail: '✕', ask: '⚠' };
  function paint() { var e = document.getElementById('clI'); if (!e) return; e.textContent = C.code() ? '☁' + (ICON[cs.st] || '') : ''; e.className = cs.st; var b = document.getElementById('clSt'); if (b) b.textContent = words(); tip(); }
  function words() { return !key() ? '這個對話還沒有編號，送出第一句話後才會上傳' : cs.st === 'ok' ? '已同步' : cs.st === 'wait' ? (auto ? '等一下就上傳' : '有還沒上傳的進度') : cs.st === 'up' ? '上傳中' : cs.st === 'fail' ? '沒有傳上去：' + cs.msg : cs.st === 'ask' ? '雲端和這台不一樣，等你選' : '還沒上傳'; }

  /* ---------- 存檔內容：不含回溯快照，只留最後一則的對齊資料 ---------- */
  function body(V) { var p = V.snaps[V.snaps.length - 1]; return { v: 1, role: V.role, aid: V.aid, n: V.n, s: V.s, notes: V.notes, log: V.log, cont: V.cont || 0, top: p ? { n: p.n, sent: p.sent, say: p.say, text: p.text, h: p.h || '', dirty: !!p.dirty } : null }; }
  function hydrate(r) { var t = r.top; return { v: 1, role: r.role, aid: r.aid, n: r.n, s: r.s, notes: r.notes || [], log: r.log || [], cont: r.cont || 0, asked: 1, at: r.at, snaps: t ? [{ n: t.n, before: null, sent: t.sent, say: t.say, text: t.text, h: t.h, dirty: t.dirty, seen: true, at: 0 }] : [] }; }
  function valid(r) { return !!(r && r.v === 1 && r.s && r.s.u && r.role === X.role() && L.dec(L.enc('x', 1, r.s))); }
  function fetchOne(k) {
    return C.get(k).then(function (a) {
      if (!a.ok) return { err: LT.msg(a.err) };
      return ST.importCodeZ(a.body.data).then(function (v) { return valid(v) ? { v: v, ver: a.body.ver, updated: a.body.updated } : { err: v && v.role !== X.role() ? '這是另一張卡的存檔，不能載入' : '雲端那份讀不出來' }; }, function () { return { err: '雲端那份讀不出來' }; });
    });
  }
  var pending = function (V) { var p = V && V.snaps[V.snaps.length - 1]; return !!p && !p.seen; };   /* 上一則還沒出現在對話裡：先不傳，免得雲端跑到對話前面 */

  /* ---------- 上傳 ---------- */
  function prep() {
    var V = X.V(), k = key(), me = id(); if (!V || !k || !C.code() || pending(V) || V.role !== X.role()) return Promise.resolve(null);
    var b = body(V), g = hash(JSON.stringify(b)); if (cs.pre && cs.pre.g === g) return Promise.resolve(cs.pre); b.at = V.at || Date.now();
    var o = { g: g, k: k, role: V.role, label: V.s.u.sect + '・' + E.date(V.s.t) + '・弟子 ' + V.s.dis.length + ' 人', n: V.n };
    return ST.exportCodeZ(b).then(function (d) { o.data = d; if (me !== id()) return null; cs.pre = o; return o; });
  }
  function queue() {
    if (!C.code() || !cs.on || cs.ask) return; var V = X.V(); if (!V || pending(V)) return; if (cs.need) { cs.need = false; check(); return; }
    clearTimeout(cs.pt); cs.pt = setTimeout(function () {                          /* 先備好內容，離開頁面時才來得及在同一輪送出 */
      prep().then(function (o) { if (!o) return; if (o.g === cs.sig) { if (!cs.fly) { clearTimeout(cs.t); cs.t = 0; st('ok'); } return; } if (cs.st !== 'up') st('wait'); if (auto && !cs.t) cs.t = setTimeout(function () { cs.t = 0; push(); }, DELAY); });
    }, 150);
  }
  function push(keep) {
    var me = id(), S = cs, o0 = keep ? Promise.resolve(cs.pre) : prep();
    if (cs.fly && !keep) { cs.more = true; return Promise.resolve(); }
    if (keep) return send(cs.pre, me, S, true);
    return o0.then(function (o) { if (o && S === cs) return send(o, me, S); });
  }
  function send(o, me, S, keep) {
    if (!o || o.g === S.sig) { if (o && S === cs) st('ok'); return Promise.resolve(); }
    S.fly = true; clearTimeout(S.rt); if (S === cs) st('up'); var k = vk(o.k), sg = sk(o.k, o.role);
    return C.put(o.k, { base: S.ver, label: o.label, uSeen: o.n, data: o.data }, { role: o.role, keep: keep }).then(function (r) {
      S.fly = false;
      if (r.ok) { S.ver = r.body.ver; S.sig = o.g; C.setVer(k, r.body.ver, o.role); ST.set(sg, o.g); if (S === cs) { st('ok'); if (S.more) { S.more = false; queue(); } } return; }
      if (S !== cs) return; S.more = false;
      if (r.err === 'conflict') { if (!r.body.remote) { S.ver = 0; if (S.again) return st('fail', LT.msg('server')); S.again = 1; return push(); } return check(); }
      st('fail', LT.msg(r.err)); if (/^(net|timeout|slow_down|server)$/.test(r.err) && auto) { clearTimeout(S.rt); S.rt = setTimeout(function () { if (S === cs && !S.ask) push(); }, 60000); }
    });
  }
  function flush() { if (!(cs.t || cs.rt && cs.st === 'fail') || !cs.pre || cs.ask) return; clearTimeout(cs.t); cs.t = 0; push(true); }

  /* ---------- 打開對話、切回來時對一次 ---------- */
  function check() {
    var k = key(), me = id(), S = cs; cs.last = Date.now(); if (!C.code() || !k || !X.role()) { paint(); return Promise.resolve(); }
    if (pending(X.V())) { cs.need = true; return Promise.resolve(); }
    var gone = function () { return me !== id() || S !== cs; };
    return Promise.all([C.list(), C.ver(vk(k)), ST.get(sk(k, X.role()))]).then(function (a) {
      if (gone()) return; var r = a[0]; if (!r.ok) { cs.on = true; return st('fail', LT.msg(r.err)); }
      var it = r.body.items.filter(function (x) { return x.key === k; })[0], V = X.V(); cs.on = true;
      if (!it) { cs.ver = 0; cs.sig = ''; if (V) return push(); return st(''); }
      if (V && it.ver === a[1]) { cs.ver = it.ver; cs.sig = a[2] || ''; cs.pre = null; return prep().then(function (o) { if (o && !gone()) return o.g === cs.sig ? st('ok') : auto ? push() : st('wait'); }); }
      return fetchOne(k).then(function (f) { if (gone()) return; if (f.err) return st('fail', f.err); if (pending(X.V())) { cs.need = true; return; } decide(f.v, f.ver, f.updated); });
    });
  }
  function decide(r, ver, upd) {
    var V = X.V(), x = X.line(), ask = function (why) { cs.ask = { r: r, ver: ver, why: why, upd: upd }; st('ask'); compare(); };
    if (!V) { if (X.lost()) { take(r, ver); return X.toast('畫面上讀不到進度，已從雲端接回'); } if (cs.offer) return; cs.offer = true; cs.ask = { r: r, ver: ver, why: 'none', upd: upd }; st('ask'); return compare(); }
    var same = r.aid === V.aid && r.n === V.n, eq = same && L.enc('x', 1, r.s) === L.enc('x', 1, V.s), p = V.snaps[V.snaps.length - 1];
    if (eq && JSON.stringify(r.notes || []) === JSON.stringify(V.notes)) return keep(ver, r);
    if (!x || x.aid !== V.aid || x.n !== V.n) return ask('diff');                   /* 對話裡沒有進度可以對照 */
    if (r.aid !== V.aid || r.n < V.n) return keep(ver, r);                          /* 雲端比對話舊，或是另一局：照對話 */
    if (r.n > V.n) return ask('ahead');
    var mine = !!(p && p.dirty) || V.notes.length > 0, his = !!(r.top && r.top.dirty) || (r.notes || []).length > 0;
    if (!mine && his) { take(r, ver); return X.toast('已接上另一台排好的安排'); }
    if (!his || !mine) return keep(ver, r);
    ask('diff');
  }
  /* 用這台的。同一局時，把雲端多出來的紀事補回來 */
  function keep(ver, r) {
    var V = X.V(); cs.ver = ver; cs.sig = ''; cs.ask = null; C.setVer(vk(key()), ver);
    if (r && r.aid === V.aid) { var have = {}, lg = r.log || []; V.log.forEach(function (g) { have[g.n] = 1; }); if (r.n === V.n && lg.length > V.log.length) V.log = lg.slice(-200); else V.log = lg.filter(function (g) { return g.n <= V.n && !have[g.n]; }).concat(V.log).sort(function (a, b) { return a.n - b.n; }).slice(-200); X.setV(V); }
    cs.pre = null; return push();
  }
  function take(r, ver) {
    var V = X.V(), h = hydrate(r); if (V) ST.set('old:' + X.role() + ':' + X.conv(), V);
    cs.ver = ver; cs.ask = null; cs.pre = null; C.setVer(vk(key()), ver); cs.sig = hash(JSON.stringify(body(h))); ST.set(sk(key(), X.role()), cs.sig);
    if (!V && !X.lost()) { h = null; X.into(hydrate(r)); } else X.setV(h, true); st('ok');
  }

  /* ---------- 並排比較 ---------- */
  var when = function (t) { if (!t) return '不明'; var d = new Date(t), z = function (n) { return ('0' + n).slice(-2); }; return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); };
  function compare() {
    var a = cs.ask; if (!a) return; var r = a.r, V = X.V(), e = X.esc, ra = r.at || a.upd;
    if (a.why === 'none') return X.modal('<h3>雲端有這個對話的進度</h3><p>「' + e(r.s.u.sect) + '」' + E.date(r.s.t) + '，弟子 ' + r.s.dis.length + ' 人，最後存檔 ' + when(ra) + '。</p><div class="row"><button class="gold" data-a="cl-take">接著玩</button><button data-a="cl-later">不要，重新立派</button></div>');
    var newer = ra > (V.at || 0) ? 0 : 1, far = r.aid === V.aid ? (r.n === V.n ? -1 : r.n > V.n ? 0 : 1) : r.s.t === V.s.t ? -1 : r.s.t > V.s.t ? 0 : 1;
    var hd = function (i, t) { return '<th>' + t + (newer === i ? '<em>較新</em>' : '') + (far === i ? '<em>進度較多</em>' : '') + '</th>'; }, tr = function (t, f) { return '<tr><td>' + t + '</td><td>' + e(f(r)) + '</td><td>' + e(f(V)) + '</td></tr>'; };
    var why = a.why === 'ahead' ? '雲端那份比這頁的對話走得更遠。多半是另一台剛玩過，這頁還沒更新，重新整理就會接上；如果是你自己把對話退回去的，就照這頁繼續。' : '兩台都改過，請選一份。' + (far >= 0 && far !== newer ? '較新的那份進度反而少，可能是退回過。' : '');
    X.modal('<h3>雲端和這台不一樣</h3><p>' + why + '</p><table class="cmp"><tr><th></th>' + hd(0, '雲端') + hd(1, '這台') + '</tr>' + tr('門派', function (z) { return z.s.u.sect; }) + '<tr><td>最後存檔</td><td>' + when(ra) + '</td><td>' + when(V.at) + '</td></tr>' + tr('日期', function (z) { return E.date(z.s.t); }) + tr('階段', function (z) { return D.STAGE[z.s.stage] + '，弟子 ' + z.s.dis.length + ' 人'; }) + tr('差事', function (z) { return [['me', z.s.m]].concat(z.s.dis.map(function (x) { return [x.id, x]; })).map(function (q) { return E.nameOf(z.s, q[0]) + D.JOB[q[1].job].n; }).join('、') + (z.s.pj >= 0 ? '；在蓋' + D.B[z.s.pj].n : ''); }) + tr('紀事', function (z) { return (z.log || []).length + ' 條'; }) + '</table><div class="row">' +
      (a.why === 'ahead' ? '<button class="gold" data-a="cl-reload">重新整理</button><button data-a="cl-keep">照這頁繼續，覆蓋雲端</button>' : '<button' + (newer ? '' : ' class="gold"') + ' data-a="cl-take">用雲端的</button><button' + (newer ? ' class="gold"' : '') + ' data-a="cl-keep">用這台的，覆蓋雲端</button>') + '<button data-a="x">先不要決定</button></div><p class="dim">決定之前不會上傳。</p>');
  }

  /* ---------- 選單 ---------- */
  function html() {
    var c = C.code(), f = LT.fmt(c);
    if (!c) return '<h3>雲端存檔</h3><p>電腦和手機輪流玩同一局，清掉瀏覽器資料也接得回來。不用註冊，用一組同步碼就好。</p><div class="row"><button class="gold" data-a="cl-new">開啟雲端存檔</button></div><label>已經有同步碼<input id="clIn" autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX-XXXX"></label><div class="row"><button data-a="cl-paste">用這組同步碼</button></div>';
    return '<h3>雲端存檔</h3><p id="clSt">' + X.esc(words()) + '</p><p class="code">' + (show ? f : f.slice(0, 4) + '-••••-••••-' + f.slice(-4)) + '</p><p class="dim">同步碼像鑰匙：在另一台輸入它就能接著玩。不要給別人，也不要貼進聊天。</p><div class="row"><button data-a="cl-show">' + (show ? '遮起來' : '顯示同步碼') + '</button><button data-a="cl-copy">複製</button></div><div class="row"><button data-a="cl-sync">現在同步</button><button data-a="cl-list">雲端清單</button></div><div class="row"><button data-a="cl-auto">自動上傳：' + (auto ? '開' : '關') + '</button><button data-a="cl-off">在這台移除同步碼</button></div>';
  }
  function menu() { X.modal('<div id="clBox">' + html() + '</div>'); }
  function redraw() { var b = document.getElementById('clBox'); if (b) b.innerHTML = html(); paint(); }
  function list() {
    var me = id(); X.modal('<h3>雲端清單</h3><p>讀取中</p>');
    C.list().then(function (r) {
      if (me !== id()) return; if (!r.ok) return X.modal('<h3>雲端清單</h3><p class="r">' + X.esc(LT.msg(r.err)) + '</p>');
      X.modal('<h3>雲端清單</h3>' + (r.body.items.length ? r.body.items.map(function (i) { var own = i.key === key(); return '<div class="cli"><p><b>' + X.esc(i.label) + '</b><small>' + when(i.updated) + (own ? '，這個對話' : '') + '</small></p>' + (own && X.V() ? '' : '<button data-a="cl-load" data-k="' + X.esc(i.key) + '">載入</button><button data-a="cl-del" data-k="' + X.esc(i.key) + '">刪除</button>') + '</div>'; }).join('') : '<p>這張卡還沒有雲端存檔。</p>') + '<p class="dim">只列這張卡的存檔。別的卡看不到，也讀不進來。</p>');
    });
  }
  function setCode(c) { return C.setCode(c).then(function () { ST.del('cloud.off'); X.post({ t: 'cloud', code: c }); cs.st === 'ask' && X.closeM(); var on = cs; cs = fresh(); clearTimeout(on.t); clearTimeout(on.pt); redraw(); return check(); }); }
  function sure(b, t) { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = t; return false; }
  function act(a, b) {
    if (a === 'cl-menu') menu();
    else if (a === 'cl-new') { show = true; setCode(LT.genCode()); X.toast('已開啟。把同步碼記下來，換裝置時要用'); }
    else if (a === 'cl-paste') { var c = LT.norm(document.getElementById('clIn').value); if (!c) return X.toast(LT.msg('bad_code')); show = false; setCode(c).then(function () { if (!X.V() && cs.st !== 'ask') list(); }); }
    else if (a === 'cl-show') { show = !show; redraw(); }
    else if (a === 'cl-copy') { var f = LT.fmt(C.code()); try { navigator.clipboard.writeText(f).then(function () { X.toast('已複製同步碼'); }, function () { show = true; redraw(); X.toast('不能自動複製，請自己抄下來'); }); } catch (e) { show = true; redraw(); } }
    else if (a === 'cl-sync') { if (cs.ask) return compare(); clearTimeout(cs.t); cs.t = 0; check().then(function () { if (!cs.ask && cs.st === 'wait') return push(); }).then(function () { if (cs.st === 'ok') X.toast('已同步'); }); }
    else if (a === 'cl-list') list();
    else if (a === 'cl-auto') { auto = !auto; ST.set('cloud.auto', auto ? 1 : 0); if (auto) queue(); redraw(); }
    else if (a === 'cl-off') { if (!sure(b, '再按一次，雲端的存檔會留著')) return; clearTimeout(cs.t); clearTimeout(cs.rt); clearTimeout(cs.pt); cs = fresh(); C.setCode(''); ST.set('cloud.off', 1); X.post({ t: 'cloud', code: '' }); show = false; redraw(); }
    else if (a === 'cl-take') { var q = cs.ask; if (!q) return; X.closeM(); take(q.r, q.ver); X.toast('已從雲端載入'); }
    else if (a === 'cl-keep') { var w = cs.ask; if (!w) return; X.closeM(); keep(w.ver, w.r); }
    else if (a === 'cl-later') { cs.ask = null; st(''); X.closeM(); }
    else if (a === 'cl-reload') X.post({ t: 'reload' });
    else if (a === 'cl-load') { if (X.busy()) return X.toast('AI 還在回覆，請稍候'); if (X.V() && !sure(b, '再按一次，換掉這台')) return; fetchOne(b.getAttribute('data-k')).then(function (r) { if (r.err) return X.toast(r.err); X.closeM(); X.into(hydrate(r.v)); }); }
    else if (a === 'cl-del') { if (!sure(b, '再按一次，刪掉')) return; C.del(b.getAttribute('data-k')).then(function (r) { if (!r.ok) return X.toast(LT.msg(r.err)); list(); }); }
    else if (a === 'cl-no') { tipOff = true; ST.set('cloud.tip', 1); tip(); }
    else if (a === 'cl-yes') { tipOff = true; ST.set('cloud.tip', 1); menu(); tip(); }
  }
  /* 過了第一旬提示一次，之後不再跳 */
  function tip() { var e = document.getElementById('clTip'), V = X.V(); if (e) e.hidden = tipOff || !!C.code() || !V || V.s.t <= E.T0; }

  /* host：LunaTalk 頁面記著的同步碼（別張卡開過也算）。玩家在這台移除過就不再自動採用 */
  function open(host) {
    leave(); host = LT.norm(host);
    return Promise.all([C.load(), ST.get('cloud.off'), ST.get('cloud.auto'), ST.get('cloud.tip')]).then(function (a) {
      auto = a[2] !== 0; tipOff = !!a[3]; var c = C.code();
      if (!c && host && !a[1]) return C.setCode(host).then(function () { X.post({ t: 'cloud', code: host }); });
      if (c && c !== host) X.post({ t: 'cloud', code: c });
    }).then(function () { paint(); return check(); }).catch(function () { st('fail', LT.msg('server')); });
  }
  function leave() { flush(); clearTimeout(cs.t); clearTimeout(cs.rt); clearTimeout(cs.pt); cs = fresh(); paint(); }
  function back() { if (C.code() && cs.on && !cs.ask && !cs.fly && !X.busy() && Date.now() - cs.last > GAP) { flush(); check(); } }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); else back(); });
  window.addEventListener('pagehide', flush); window.addEventListener('focus', back); document.addEventListener('pointerdown', back);
  return { open: open, leave: leave, queue: queue, act: act, html: html, compare: function () { if (cs.ask) { compare(); return true; } return false; }, tip: tip, paint: paint, dbg: function () { return cs; } };
};
