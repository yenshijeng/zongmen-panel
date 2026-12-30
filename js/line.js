/* 狀態行與訊息格式。每則送出的訊息都帶完整狀態，任何一則還在畫面上就能重建 */
(function (G) {
  var D = G.ZMD, E = G.ZME, L = {};
  var T = function (s) { return G.ZMW ? G.ZMW.s2t(s) : s; };   /* 簡體介面時 AI 會把名字寫成簡體，比對前先轉繁 */
  function crc(s) { var c = -1, i, k; s = unescape(encodeURIComponent(s)); for (i = 0; i < s.length; i++) { c ^= s.charCodeAt(i); for (k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; } return ('000' + ((c ^ -1) >>> 0 & 0xffff).toString(16)).slice(-4); }
  L.clean = function (s, n) { return String(s == null ? '' : s).replace(/[|,;:〔〕【】<>\[\]`\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 12); };
  var r1 = function (v) { return Math.floor(v); };
  /* 口信：目前(編號.甲.乙)、來過的、記下的、延後、上一件的旬、留意的人。舊存檔沒有這一欄，讀到時補空的 */
  var kenc = function (S) { var k = E.K(S), p = function (a) { return a.map(function (i) { return i.toString(36); }).join(''); }; return [k.on ? [k.on.i, k.on.a, k.on.b].join('.') : '', p(k.dn), p(k.fl), k.q.map(function (x) { return x[0] + x[1] + (x[2] >= 0 ? '.' + x[2] : ''); }).join(','), k.gap, k.eye.join('.')].join(';'); };
  var kdec = function (s, t) {
    if (!s) return { on: null, dn: [], fl: [], q: [], gap: t - 1, eye: [] }; var a = s.split(';'), P = D.P.length - 1, c = function (z, n) { return z.split('').filter(Boolean).map(function (x) { return int(parseInt(x, 36), 0, n - 1); }); }, o = a[0] ? a[0].split('.') : null;
    return { on: o && { i: int(o[0], 0, D.KX.length - 1), a: int(o[1], -2, P), b: int(o[2], -2, P) }, dn: c(a[1], D.KX.length), fl: c(a[2], D.FL.length), q: a[3] ? a[3].split(',').map(function (x) { var m = x.match(/^([a-z])(\d+)(?:\.(\d+))?$/); if (!m || !D.KQ[m[1]]) throw Error('延後'); return [m[1], int(m[2], 1, 99), m[3] == null ? -1 : int(m[3], 0, P)]; }) : [], gap: int(a[4], -1, 999), eye: a[5] ? a[5].split('.').map(function (x) { return int(x, 0, P); }) : [] };
  };
  /* K存檔編號-回合|版本|… */
  L.enc = function (aid, n, S) {
    var u = S.u, f = [1, S.t, S.stage, S.g, S.f, S.w, S.fame, [S.win, S.hungry, S.edge, S.used].join(''), S.b.join(''), S.pj + '.' + S.pw,
      [S.m.lv, r1(S.m.xp), S.m.job, S.m.inj].join('.'),
      S.dis.map(function (x) { return [x.id, x.lv, r1(x.xp), x.mood, x.job, x.back, x.inj, x.mv].join('.'); }).join(';'),
      S.cand, S.gone.join('.'), S.know.join(','), S.seed.toString(36), [u.name, u.sex, u.age, u.way, u.place, u.wp, u.sect, u.aim, u.look].join(','), kenc(S)];
    var b = 'K' + aid + '-' + n + '|' + f.join('|'); return '〔檔 ' + b + '|' + crc(b) + '〕';
  };
  var int = function (v, a, b) { v = Number(v); if (!Number.isInteger(v) || v < a || v > b) throw Error('範圍'); return v; };
  L.dec = function (text) {
    var m = String(text || '').match(/〔檔\s*(K[^〕]*)\|([0-9a-f]{4})〕/); if (!m) return null;
    var b = m[1].replace(/[\r\n]/g, ''); if (crc(b) !== m[2]) return null;
    try {
      var p = b.split('|'), h = p[0].match(/^K([a-z0-9]+)-(\d+)$/), v = p.slice(1); if (!h || v[0] !== '1') return null;
      var fl = v[7].split('').map(Number), pj = v[9].split('.'), me = v[10].split('.'), u = v[16].split(',');
      var J = function (j) { if (!D.JOB[j]) throw Error('差事'); return j; };
      return { aid: h[1], n: +h[2], S: {
        v: 1, t: int(v[1], 0, 999), stage: int(v[2], 0, 2), g: int(v[3], 0, 9999), f: int(v[4], 0, 999), w: int(v[5], 0, 99), fame: int(v[6], 0, 999),
        win: fl[0], hungry: fl[1], edge: fl[2], used: fl[3], b: v[8].split('').map(function (x) { return int(x, 0, 2); }), pj: int(pj[0], -1, 5), pw: int(pj[1], 0, 99),
        m: { lv: int(me[0], 0, 21), xp: int(me[1], 0, 100), job: J(me[2]), inj: int(me[3], 0, 9), back: 0, mv: 0 },
        dis: v[11] ? v[11].split(';').map(function (s) { var a = s.split('.'); return { id: int(a[0], 0, D.P.length - 1), lv: int(a[1], 1, 21), xp: int(a[2], 0, 100), mood: int(a[3], -5, 5), job: J(a[4]), back: int(a[5], 0, 9), inj: int(a[6], 0, 9), mv: int(a[7], 0, 1) }; }) : [],
        cand: v[12], gone: v[13] ? v[13].split('.').map(Number) : [], know: v[14] ? v[14].split(',') : [], seed: parseInt(v[15], 36) >>> 0,
        u: { name: u[0], sex: u[1], age: +u[2], way: int(u[3], 0, 1), place: int(u[4], 0, D.PLACE.length - 1), wp: u[5], sect: u[6], aim: u[7], look: u[8] || '' }, k: kdec(v[17], +v[1]) } };
    } catch (e) { return null; }
  };
  /* ---------- 送給 AI 的訊息 ---------- */
  var FMT = '【格式】第一行從【記】地點=…｜在場=…開始，接著【選】三個短句，再單獨一行【文】，然後才是正文，正文六百到九百字。照【裁定】寫，不加減錢糧，失敗就是什麼都沒得到。';
  L.person = function (S, id) { var P = D.P[id], x = E.who(S, id), t = [P.sex, P.age, P.from, x ? E.big(x.lv) : E.big(P.lv), P.way, '用' + P.wp]; if (x && x.inj) t.push('有傷'); if (x && x.mood <= -2) t.push('心裡有怨'); if (x && x.mood >= 3) t.push('很服門主'); return P.n + '（' + t.join('，') + '）'; };
  L.now = function (S) {
    var bs = S.b.map(function (b, i) { return b ? D.B[i].n + (b === 1 ? '一級' : '二級') : ''; }).filter(Boolean), u = S.u, a = [E.xun(S.t), D.PLACE[u.place].n + '，' + u.sect + '（' + D.STAGE[S.stage] + '，' + D.FAME[E.fame(S.fame)][1] + '）', '銀兩' + S.g + ' 糧食' + S.f, bs.length ? bs.join('、') : '還沒有像樣的建築'];
    if (S.pj >= 0) a.push('正在蓋' + D.B[S.pj].n);
    a.push('雜役' + S.w + '人', '珠子：' + D.PEARL[E.pearl(S.t)], '門主：' + u.name + '（' + u.age + '歲，' + u.sex + '，現代人' + D.WAY[u.way] + '，' + E.big(S.m.lv) + '，用' + u.wp + (u.look ? '，' + u.look : '') + (S.m.inj ? '，身上有傷' : '') + '）');
    if (u.aim) a.push('宗旨：' + u.aim); if (E.K(S).on) a.push('還沒答覆：' + E.kxBy(S) + '為「' + D.KX[S.k.on.i].n + '」在等門主拿主意，這件事還沒有結果');
    var out = S.dis.filter(function (x) { return x.back; }).map(function (x) { return D.P[x.id].n; }); if (out.length) a.push('不在山上：' + out.join('、'));
    return a.join('｜');
  };
  L.msg = function (o) {   /* o: aid,n,S,say,at:[id],others:[名字],text */
    var at = o.at.map(function (id) { return L.person(o.S, id); }).concat(o.others || []);
    return [L.enc(o.aid, o.n, o.S), '【裁定】' + o.say, '【目前】' + L.now(o.S), '【在場】' + (at.length ? at.join('、') : '只有門主一人'), FMT, '【玩家】' + o.text].join('\n');
  };
  L.userText = function (t) { t = String(t || ''); var i = t.lastIndexOf('【玩家】'); return (i >= 0 ? t.slice(i + 4) : t.replace(/〔檔[\s\S]*?〕/g, '')).trim(); };
  L.ruling = function (t) { var m = String(t || '').match(/【裁定】([\s\S]*?)【目前】/); return m ? m[1].trim() : ''; };
  /* ---------- 讀 AI 回覆：逐項收，壞一項丟一項 ---------- */
  L.reply = function (t) {
    t = T(String(t || '').replace(/\r/g, '')).replace(/【记】/g, '【記】').replace(/【选】/g, '【選】'); var r = { place: '', at: [], mood: [], saw: [], opts: [], body: '', ok: false }, i = t.indexOf('【文】'), head;
    if (i >= 0) { head = t.slice(0, i); r.body = t.slice(i + 3).trim(); }
    else { var k = t.lastIndexOf('【選】'), z = k >= 0 ? t.indexOf('\n', k) : -1; if (k < 0) { k = t.lastIndexOf('【記】'); z = k >= 0 ? t.indexOf('\n', k) : -1; } head = k >= 0 ? (z < 0 ? t : t.slice(0, z)) : ''; r.body = (k >= 0 ? (z < 0 ? '' : t.slice(z)) : t).trim(); }
    head.split(/(?=【[記選]】)/).forEach(function (s) {
      s = s.trim();
      if (s.indexOf('【選】') === 0) { r.opts = s.slice(3).split(/[｜|\n]/).map(function (x) { return x.replace(/^\s*[\d一二三][.、．]\s*/, '').trim().slice(0, 40); }).filter(Boolean).slice(0, 4); return; }
      if (s.indexOf('【記】') !== 0) return; s = s.slice(3).trim();
      var m; if ((m = s.match(/地[點点]\s*[=＝:：]\s*([^｜|\n]+)/))) r.place = m[1].trim().slice(0, 30);
      if ((m = s.match(/在[場场]\s*[=＝:：]\s*([^｜|\n]+)/))) r.at = T(m[1]).split(/[、,，]/).map(function (x) { return x.trim().slice(0, 12); }).filter(function (x) { return x && x !== '無'; }).slice(0, 8);
      if ((m = s.match(/^心情\s*([^=＝\n]+)[=＝]\s*([+＋\-－−]?)\s*(\d)/))) r.mood.push([T(m[1]).trim(), /[\-－−]/.test(m[2]) ? -1 : 1]);
      if ((m = s.match(/[見见]到珠子\s*[=＝:：]\s*([^｜|\n]+)/))) T(m[1]).split(/[、,，]/).forEach(function (x) { x = x.trim(); if (x) r.saw.push(x); });
    });
    r.ok = !!(r.place && r.opts.length); return r;
  };
  G.ZML = L;
})(typeof window === 'undefined' ? globalThis : window);
