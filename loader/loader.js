/* 神兵隕世錄・門派面板 載入器 v0.2.1：跑在聊天頁。只做四件事：開面板、把畫面上的訊息交給面板、代送訊息、玩家用原生輸入框時附上狀態。
   數值、回溯、重建全部由面板依〔檔〕行判斷。協定記號 zm:1 */
(function () {
  if (window.ZMP) return;
  var PANEL = 'https://yenshijeng.github.io/zongmen-panel/', ORI = new URL(PANEL).origin, UIK = 'zm.ui.v1';
  var roleNow = function () { return new URL(location.href).searchParams.get('roleId') || ''; };
  var ROLE = roleNow(), L0 = window.luna, root, frame, fail, timer, ready = false, gone = false, armed = null, failT = 0, open = true;
  try { open = localStorage.getItem(UIK) !== 'min'; } catch (e) {}
  /* 雲端同步碼（一位玩家一組，各面板共用）：自己的沒有就看別張卡存的。只交給面板，不能寫進聊天 */
  var CLK = ['zm.cloud.code', 'sim.cloud.code', 'xx.cloud.code', 'sz.cloud.code', 'isk.cloud.code', 'xmas.cloud.code', 'fp.cloud.code', 'wg.cloud.code'];
  function cloud() { try { for (var i = 0; i < CLK.length; i++) { var c = localStorage.getItem(CLK[i]); if (c) return c; } } catch (e) {} return ''; }
  function seen(e) { return e.getClientRects().length > 0; }
  function post(m) { try { frame.contentWindow.postMessage(Object.assign({ zm: 1 }, m), ORI); } catch (e) {} }

  /* ---------- 讀訊息 ---------- */
  function isUser(e) { return e.classList.contains('is-user') || e.getAttribute('data-lt-role') === 'user'; }
  function all() {
    var a = [].slice.call(document.querySelectorAll('.message-item,[data-lt="message"]')).filter(function (e) {
      return !root.contains(e) && !e.matches('.summary-message,.is-system-only') && !(e.parentElement && e.parentElement.closest('.message-item,[data-lt="message"]'));
    });
    if (a.some(seen)) a = a.filter(seen);
    for (var i = a.length - 1; i >= 0; i--) if (a[i].querySelector('.zm-op')) return { op: true, a: a.slice(i + 1), raw: a };
    return { op: false, a: a, raw: a };
  }
  var BLK = /^(P|DIV|LI|UL|OL|H[1-6]|BLOCKQUOTE|SECTION|PRE|TR|UNI-VIEW)$/, memo = new WeakMap();
  /* 連隱藏的節點也讀：狀態行與記錄都被版面規則藏起來了。手機上不在畫面內的訊息 innerText 是空的，所以自己走節點 */
  function text(m) {
    var b = m.querySelector('.message-bubble') || m.querySelector('.msg-content-wrap') || m, raw = b.textContent || '', h = memo.get(m);
    if (h && h[0] === raw) return h[1];
    var t = '';
    (function walk(n) {
      if (n.nodeType === 3) { t += n.nodeValue; return; }
      if (n.nodeType !== 1 || /^(SCRIPT|STYLE|IMG)$/.test(n.tagName) || n.matches('.thinking-panel,.message-actions,.action-buttons')) return;
      if (n.tagName === 'BR') { t += '\n'; return; }
      var k = BLK.test(n.tagName); if (k) t += '\n';
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
      if (k) t += '\n';
    })(b);
    t = t.replace(/[ \t]*\n\s*/g, '\n').trim(); memo.set(m, [raw, t]); return t;
  }
  function busy() {
    if (document.querySelector('[data-lt="send"].is-stop,.cv2-state-stop')) return true;   /* 電腦版、手機版的停止鈕 */
    if (/正在回[覆复]/.test(document.body.innerText || '')) return true;
    return [].some.call(document.querySelectorAll('uni-text span'), function (e) { return e.textContent.trim() === '思考' + '中'; });
  }
  function near(e) { return e.scrollHeight - e.scrollTop - e.clientHeight < Math.max(1200, e.clientHeight * 2); }
  function atEnd(m) {
    for (var e = m && m.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      var o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 20) return near(e);
    }
    return near(document.scrollingElement || document.documentElement);
  }

  /* ---------- 對話編號（手冊 4-6）---------- */
  var SRC = ['conversation-notepad-modal', 'user-directive-modal', 'MemoryPanel', 'rw-chatDetail'];
  function convId() {
    if (window.__zmConv) return window.__zmConv;              /* 只給本機測試頁用 */
    try {
      var got = {};
      (function walk(v, d) {
        if (!v || typeof v !== 'object' || d > 400) return;
        var c = v.component;
        if (c) {
          var name = c.type && (c.type.name || c.type.__name), p = c.props || {};
          if (p.conversationId && SRC.indexOf(name) >= 0) {
            var rid = '', off = false;
            for (var q = c; q; q = q.parent) { if (q.isDeactivated || q.isUnmounted) off = true; if (!rid) rid = (q.props && q.props.roleId) || (q.attrs && q.attrs.roleId) || ''; }
            if (!off && (!rid || String(rid) === ROLE)) got[name] = String(p.conversationId);
          }
          walk(c.subTree, d + 1);
        }
        if (v.suspense) walk(v.suspense.activeBranch, d + 1);
        if (Array.isArray(v.children)) v.children.forEach(function (x) { walk(x, d + 1); });
      })({ component: document.querySelector('#app').__vue_app__._instance }, 0);
      for (var i = 0; i < SRC.length; i++) if (got[SRC[i]]) return got[SRC[i]];
    } catch (e) {}
    return '';
  }

  /* ---------- 代送 ---------- */
  /* cv：這則訊息屬於哪個對話。畫面已經換成別的對話就不送，免得把這一局寫進另一局 */
  function fill(t, cv) {
    if (cv !== undefined && cv !== convId()) return '對話已經換了，這則沒有送出';
    var ta = [].slice.call(document.querySelectorAll('textarea.uni-textarea-textarea')).filter(seen)[0];
    if (!ta) return '找不到聊天輸入框，請回聊天看看';
    if (ta.value.trim() && ta.value !== t) return '聊天輸入框裡還有草稿，請先送出或清掉';
    if (busy()) return 'AI 還在回覆，請稍候';
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, t);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    var left = function () { return ta.isConnected && ta.value === t; }, click = function () {
      if (cv !== undefined && cv && cv !== convId()) { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, ''); ta.dispatchEvent(new Event('input', { bubbles: true })); return; }
      var b = document.querySelector('[data-lt="send"]'); if (b) b.click();
    };
    setTimeout(click, 150);
    setTimeout(function () { if (left()) click(); }, 1350);
    setTimeout(function () { if (left()) post({ t: 'unsent' }); }, 2600);
    return '';
  }

  /* ---------- 外殼 ---------- */
  function setOpen(v) {
    open = v; try { localStorage.setItem(UIK, v ? 'open' : 'min'); } catch (e) {}
    frame.style.display = v ? 'block' : 'none'; root.querySelector('.zm-fab').style.display = v ? 'none' : 'block';
    root.style.cssText = 'position:fixed;z-index:9999;' + (v ? 'inset:0;background:#0f141d' : 'right:10px;bottom:calc(110px + env(safe-area-inset-bottom,0px))');
    clearTimeout(failT); fail.style.display = 'none'; if (v) post({ t: 'shown' });   /* 收起時畫的內容沒有高度，打開後請面板捲到最新 */
    if (v && !ready) failT = setTimeout(function () { if (!ready) fail.style.display = 'block'; }, 12000);
  }
  function load() { ready = false; frame.src = PANEL + '?_=' + Date.now(); }
  function onMsg(e) {
    var d = e.data; if (!d || d.zm !== 1 || e.source !== frame.contentWindow || e.origin !== ORI) return;
    if (d.t === 'hello') { ready = true; last = ''; clearTimeout(failT); fail.style.display = 'none'; }
    else if (d.t === 'arm') armed = d.text ? { n: d.n, text: String(d.text), cv: d.conv === undefined ? cvNow : d.conv } : null;
    else if (d.t === 'fill') { var r = fill(String(d.text || ''), d.conv); post({ t: 'filled', n: d.n, err: r }); }
    else if (d.t === 'min') setOpen(false);
    else if (d.t === 'reload') location.reload();
    else if (d.t === 'cloud') { try { if (d.code) localStorage.setItem(CLK[0], String(d.code)); else localStorage.removeItem(CLK[0]); } catch (x) {} last = ''; }
  }

  /* ---------- 每秒 ---------- */
  var last = '', cvNow = '', prev = '', same = 0, wasBusy = null, idle = 0, auto = '';
  function tick() {
    var r = roleNow();
    if (r && ROLE && r !== ROLE) { dispose(); rearm(); return; }
    var on = !!r && !/historySelect|modelSelect/.test(location.pathname); root.hidden = !on;
    if (!on) root.style.display = 'none'; else if (root.style.display === 'none') { root.style.display = ''; last = ''; }
    if (!on || !ready) return;                                /* 分頁被蓋住時也要回報，不然切回來會看到舊畫面 */
    var b = busy(); if (b) idle = 0; else if (idle < 9) idle++;
    b = b || idle < 2;                                        /* 送出後到開始回覆之間有空檔，連續兩秒都閒著才算閒 */
    if (b !== wasBusy) { wasBusy = b; post({ t: 'busy', on: b }); }
    if (b) { prev = ''; return; }
    var m = all(); if (m.raw.length && !atEnd(m.raw[m.raw.length - 1])) { prev = ''; return; }
    var s = { t: 'state', role: ROLE, conv: convId(), cloud: cloud(), op: m.op, total: m.raw.length, msgs: m.a.slice(-40).map(function (e) { return { r: isUser(e) ? 'u' : 'a', t: text(e) }; }) }, k = JSON.stringify(s);
    if (k !== prev) { prev = k; same = 0; return; }
    if (++same < 1 || k === last) return;
    last = k; cvNow = s.conv; post(s);
    if (s.op && !s.msgs.length && s.conv !== auto) { if (!open) setOpen(true); auto = s.conv; }   /* 開了新對話：自動打開立派畫面 */
  }
  function dispose() {
    if (gone) return; gone = true; clearInterval(timer); clearTimeout(failT); window.removeEventListener('message', onMsg);
    try { if (L0 && L0.beforeSend) L0.beforeSend(null); } catch (e) {}
    if (root) root.remove(); delete window.ZMP;
  }
  function rearm() {
    var n = 0, t = setInterval(function () {
      if (window.ZMP || ++n > 40) { clearInterval(t); return; }
      var im = [].slice.call(document.querySelectorAll('img[onerror*="_LOADER"],img[onerror*="SIM_MODE"]')).filter(function (i) { return i.parentElement && seen(i.parentElement); }).pop(); if (!im) return;
      clearInterval(t); var h = im.getAttribute('onerror'); im.removeAttribute('onerror'); im.setAttribute('onerror', h); im.src = 'data:,' + Date.now();
    }, 500);
  }

  /* ---------- 啟動 ---------- */
  root = document.createElement('div'); root.id = 'zm-root';
  root.innerHTML = '<iframe title="門派面板" allow="clipboard-write" style="display:block;width:100%;height:100%;border:0"></iframe>' +
    '<button class="zm-fab" style="display:none;min-width:58px;height:58px;border-radius:29px;background:#16202f;border:2px solid #d9b25a;color:#f0d48a;font-size:16px;cursor:pointer">山門</button>' +
    '<div class="zm-fail" style="display:none;position:absolute;left:10%;right:10%;top:34%;max-width:360px;margin:auto;background:#16202f;color:#eee;border:1px solid #d9b25a;padding:16px;border-radius:10px;text-align:center;line-height:1.7">面板載入不出來，可能是網路連不到 github.io。<br><button data-a="retry" style="padding:8px 16px;margin:8px 4px 0">重試</button><button data-a="back" style="padding:8px 16px;margin:8px 4px 0">回聊天</button></div>';
  frame = root.querySelector('iframe'); fail = root.querySelector('.zm-fail');
  root.addEventListener('click', function (e) { var a = e.target.getAttribute('data-a'); if (a === 'back') setOpen(false); else if (a === 'retry') { load(); setOpen(true); } else if (e.target.classList.contains('zm-fab')) setOpen(true); });
  document.body.appendChild(root); window.addEventListener('message', onMsg);
  window.ZMP = { ver: '0.2.1', dispose: dispose }; load(); setOpen(open);
  function hook(t) {
    try {
      if (gone || !armed || typeof t !== 'string' || !t.trim() || t.indexOf('〔檔') >= 0 || /^\s*[（(]場外/.test(t) || roleNow() !== ROLE) return t;
      var a = armed; armed = null; if (a.cv !== convId()) return t;   /* 備好的是別的對話的狀態：不附 */
      post({ t: 'consumed', n: a.n, text: t, conv: a.cv }); return a.text + t;   /* 前綴以【玩家】結尾，玩家的話放最後 */
    } catch (e) { return t; }
  }
  if (L0 && typeof L0.beforeSend === 'function') { L0.beforeSend(hook); [1500, 4000].forEach(function (ms) { setTimeout(function () { try { if (!gone && window.luna === L0) L0.beforeSend(hook); } catch (e) {} }, ms); }); }
  timer = setInterval(function () { try { tick(); } catch (e) {} }, 1000);
})();
