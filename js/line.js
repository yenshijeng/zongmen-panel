/* 狀態行與訊息格式。每則送出的訊息都帶完整狀態，任何一則還在畫面上就能重建 */
(function (G) {
  var D = G.ZMD, E = G.ZME, L = {};
  var T = function (s) { return G.ZMW ? G.ZMW.s2t(s) : s; };   /* 簡體介面時 AI 會把名字寫成簡體，比對前先轉繁 */
  function crc(s) { var c = -1, i, k; s = unescape(encodeURIComponent(s)); for (i = 0; i < s.length; i++) { c ^= s.charCodeAt(i); for (k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; } return ('000' + ((c ^ -1) >>> 0 & 0xffff).toString(16)).slice(-4); }
  L.clean = function (s, n) { return String(s == null ? '' : s).replace(/[|,;:〔〕【】<>\[\]`\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 12); };
  /* 口信：目前(編號.甲.乙)、來過的、記下的、延後、上一件的旬、留意的人。舊存檔沒有這一欄，讀到時補空的 */
  /* 來過的口信記成位元，每 30 件一組 */
  var bits = function (a) { var r = []; a.forEach(function (i) { var g = Math.floor(i / 30); while (r.length <= g) r.push(0); r[g] += Math.pow(2, i % 30); }); return r.map(function (n) { return n.toString(36); }).join('-'); }, unbits = function (s, n) { var a = []; if (s) s.split('-').forEach(function (g, k) { var v = parseInt(g, 36); if (!(v >= 0)) throw Error('口信'); for (var i = 0; i < 30; i++) if (Math.floor(v / Math.pow(2, i)) % 2) a.push(int(k * 30 + i, 0, n - 1)); }); return a; };
  var kenc = function (S) { var k = E.K(S), p = function (a) { return a.map(function (i) { return i.toString(36); }).join(''); }; return [k.on ? [k.on.i, k.on.a, k.on.b].join('.') : '', bits(k.dn), p(k.fl), k.q.map(function (x) { return x[0] + x[1] + (x[2] >= 0 ? '.' + x[2] : ''); }).join(','), k.gap, k.eye.join('.')].join(';'); };
  var kdec = function (s, t, v3) {
    if (!s) return { on: null, dn: [], fl: [], q: [], gap: t - 1, eye: [] }; var a = s.split(';'), P = 59999, c = function (z, n) { return z.split('').filter(Boolean).map(function (x) { return int(parseInt(x, 36), 0, n - 1); }); }, o = a[0] ? a[0].split('.') : null;
    return { on: o && { i: int(o[0], 0, D.KX.length - 1), a: int(o[1], -2, P), b: int(o[2], -2, P) }, dn: v3 ? unbits(a[1], D.KX.length) : c(a[1], D.KX.length), fl: c(a[2], D.FL.length), q: a[3] ? a[3].split(',').map(function (x) { var m = x.match(/^([a-z])(\d+)(?:\.(\d+))?$/); if (!m || !D.KQ[m[1]]) throw Error('延後'); return [m[1], int(m[2], 1, 99), m[3] == null ? -1 : int(m[3], 0, P)]; }) : [], gap: int(a[4], -1, 1439), eye: a[5] ? a[5].split('.').map(function (x) { return int(x, 0, P); }) : [] };
  };
  /* 第二版多的欄位，門人的編號一律 36 進位 */
  var b36 = function (n) { return n < 0 ? '' : n.toString(36); }, un = function (s) { return s ? int(parseInt(s, 36), 0, 59999) : -1; };
  var r36 = function (n) { return cl36(n).toString(36); }, cl36 = function (n) { return Math.max(0, Math.min(35, n)); };
  var pe = function (x, t) { return [b36(x.id), x.lv, x.xp, x.mood, x.job, x.back, x.inj, x.mv, x.j, x.st, x.sc, x.pr, r36(x.bd) + (x.tk + 4 * x.be) + r36(t - x.bt) + x.bw + (x.lo ? '' + x.lo + x.kn + x.al + x.lc : '')].join('.'); };
  /* K存檔編號-回合|版本|… */
  L.enc = function (aid, n, S) {
    E.up(S); var C = S.cl, u = S.u, P1 = function (x) { return pe(x, S.t); }, f = [3, S.t, S.stage, S.g, S.f, S.w, S.fame, [S.win, S.hungry, S.edge, S.used].join(''), S.b.join(''), S.pj + '.' + S.pw,
      [S.m.lv, S.m.xp, S.m.job, S.m.inj, S.m.sc || 0].join('.'),
      S.dis.map(P1).join(';'),
      S.cand, S.gone.map(b36).join('.'), S.know.join(','), S.seed.toString(36), [u.name, u.sex, u.age, u.way, u.place, u.wp, u.sect, u.aim, u.look].join(','), kenc(S),
      [S.ex, S.gate, S.stuck, S.sd.toString(36), b36(S.dep.id), S.dep.n, b36(S.us)].join('.'), S.why.map(function (w) { return b36(w[0]) + '.' + w[1]; }).join(','),
      C ? [C.mo, C.done, b36(C.dep), C.pol, C.br, C.g0, C.f0, C.t0].join('.') + (C.pend ? ',' + [C.pend.k, b36(C.pend.id), b36(C.pend.b), C.pend.lv].join('.') : '') : '', S.el.map(P1).join(';'),
      [S.hp, S.hid, S.go, S.tog].join(''), S.sus.map(function (x) { return x[0] + r36(S.t - x[1]); }).join(','), S.met.map(function (m) { return b36(m[0]) + '.' + m[1] + m[3] + r36(S.t - m[2]); }).join(','),
      '' + S.fk + S.wk, S.kids.map(function (k) { return [b36(k.id), k.n, k.sex === '女' ? 1 : 0, k.b, b36(k.p), k.st, k.c].join('.'); }).join(','), S.dk.map(function (e) { return e[0] + '.' + e[1] + '.' + (e[1] === 9 ? '' : [e[2], b36(e[3]), b36(e[4]), b36(e[5])].join('.').replace(/\.+$/, '')); }).join(',')];
    var b = 'K' + aid + '-' + n + '|' + f.join('|'); return '〔檔 ' + b + '|' + crc(b) + '〕';
  };
  var int = function (v, a, b) { v = Number(v); if (!Number.isInteger(v) || v < a || v > b) throw Error('範圍'); return v; };
  L.dec = function (text) {
    var m = String(text || '').match(/〔檔\s*(K[^〕]*)\|([0-9a-f]{4})〕/); if (!m) return null;
    var b = m[1].replace(/[\r\n]/g, ''); if (crc(b) !== m[2]) return null;
    try {
      var p = b.split('|'), h = p[0].match(/^K([a-z0-9]+)-(\d+)$/), v = p.slice(1); if (!h || !/^[123]$/.test(v[0])) return null; var two = v[0] !== '1', v3 = v[0] === '3';
      var fl = v[7].split('').map(Number), pj = v[9].split('.'), me = v[10].split('.'), u = v[16].split(',');
      var J = function (j) { if (!D.JOB[j]) throw Error('差事'); return j; };
      var XP = two ? 10000 : 100, ps = function (q) { return q ? q.split(';').map(function (s) { var a = s.split('.'), o = { id: two ? un(a[0]) : int(a[0], 0, 13), lv: int(a[1], 1, 21), xp: int(a[2], 0, XP), mood: int(a[3], -5, 5), job: J(a[4]), back: int(a[5], 0, 9), inj: int(a[6], 0, 9), mv: int(a[7], 0, 1) }; if (two) { o.j = int(a[8], 0, 1439); o.st = int(a[9], 0, 3); o.sc = int(a[10], 0, 9); o.pr = int(a[11], 0, 9); } if (v3) { var w = a[12], k = int(+w[1], 0, 7); o.bd = int(parseInt(w[0], 36), 0, 20); o.tk = k % 4; o.be = k > 3 ? 1 : 0; o.bt = +v[1] - parseInt(w[2], 36); o.bw = int(+w[3], 0, 1); o.lo = int(+(w[4] || 0), 0, 6); o.kn = int(+(w[5] || 0), 0, 2); o.al = int(+(w[6] || 0), 0, 3); o.lc = int(+(w[7] || 0), 0, 9); } return o; }) : []; };
      var out = { aid: h[1], n: +h[2], S: {
        v: 1, t: int(v[1], 0, 1439), stage: int(v[2], 0, 2), g: int(v[3], 0, 9999), f: int(v[4], 0, 999), w: int(v[5], 0, 99), fame: int(v[6], 0, 9999),
        win: fl[0], hungry: fl[1], edge: fl[2], used: fl[3], b: v[8].split('').map(function (x) { return int(x, 0, 3); }), pj: int(pj[0], -1, 5), pw: int(pj[1], 0, 99),
        m: { lv: int(me[0], 0, 21), xp: int(me[1], 0, XP), job: J(me[2]), inj: int(me[3], 0, 9), back: 0, mv: 0 },
        dis: ps(v[11]),
        cand: v[12], gone: v[13] ? v[13].split('.').map(two ? un : Number) : [], know: v[14] ? v[14].split(',') : [], seed: parseInt(v[15], 36) >>> 0,
        u: { name: u[0], sex: u[1], age: +u[2], way: int(u[3], 0, 1), place: int(u[4], 0, D.PLACE.length - 1), wp: u[5], sect: u[6], aim: u[7], look: u[8] || '' }, k: kdec(v[17], +v[1], v3) } }, S = out.S;
      if (!two) { E.up(S); return out; }
      var z = v[18].split('.'), c = v[20] ? v[20].split(',') : null, q = c && c[0].split('.'), pd = c && c[1] ? c[1].split('.') : null; S.v = 2; S.m.sc = int(me[4], 0, 9); S.ex = int(z[0], 0, 360); S.gate = int(z[1], 0, 1); S.stuck = int(z[2], 0, 99); S.sd = parseInt(z[3], 36) >>> 0; S.dep = { id: un(z[4]), n: int(z[5], 0, 99) }; S.us = un(z[6]);
      S.why = v[19] ? v[19].split(',').map(function (x) { var a = x.split('.'); return [un(a[0]), int(a[1], 0, D.WHY.length - 1)]; }) : []; S.el = ps(v[21]);
      S.cl = q ? { mo: int(q[0], 1, 24), done: int(q[1], 0, 24), dep: un(q[2]), pol: int(q[3], 0, 2), br: int(q[4], 0, 3), g0: int(q[5], 0, 9999), f0: int(q[6], 0, 999), t0: int(q[7], 0, 1439), pend: pd ? { k: pd[0], id: un(pd[1]), b: un(pd[2]), lv: int(pd[3], 0, 21) } : null, ev: [] } : null;
      if (!v3) { E.up(S); return out; }
      var h4 = v[22]; S.v = 3; S.hp = int(+h4[0], 0, 2); S.hid = int(+h4[1], 0, 2); S.go = int(+h4[2], 0, D.GO.length - 1); S.tog = int(+h4[3], 0, 1); S.sus = v[23] ? v[23].split(',').map(function (x) { return [x.slice(0, -1), S.t - parseInt(x.slice(-1), 36)]; }) : []; S.met = v[24] ? v[24].split(',').map(function (x) { var a = x.split('.'), i = un(a[0]); if (i > 13 && i < 100) throw Error('人'); return [i, int(+a[1][0], 1, 3), S.t - parseInt(a[1][2], 36), int(+a[1][1], 0, 1)]; }) : [];
      if (v[25]) {
        S.fk = int(+v[25][0], 0, 1); S.wk = int(+v[25][1], 0, 1);
        S.kids = v[26] ? v[26].split(',').map(function (x) { var a = x.split('.'); return { id: un(a[0]), n: L.clean(a[1], 8), sex: a[2] === '1' ? '女' : '男', b: int(a[3], -720, 1439), p: un(a[4]), st: int(a[5], 0, 2), c: int(a[6], 0, 9) }; }) : [];
        S.dk = v[27] ? v[27].split(',').map(function (x) { var a = x.split('.'), i = int(a[0], 0, D.DARK.length - 1), act = int(a[1], 0, 9); return act === 9 ? [i, 9, 0, -1, -1, -1] : [i, act, int(a[2], 0, 2999), un(a[3]), un(a[4]), un(a[5])]; }) : [];
      }
      E.up(S); return out;
    } catch (e) { return null; }
  };
  /* ---------- 送給 AI 的訊息 ---------- */
  var FMT = '【格式】第一行從【記】地點=…｜在場=…開始，接著【選】三個短句，再單獨一行【文】，然後才是正文，正文六百到九百字。照【裁定】寫，不加減錢糧，失敗就是什麼都沒得到。';
  L.person = function (S, id) { var P = D.p(id), x = E.who(S, id), t = [P.sex, E.age(S, id) + '歲', P.from, x ? E.big(x.lv) : E.big(P.lv), P.way, '用' + P.wp]; if (S.el.some(function (y) { return y.id === id; })) t.push('門裡的長老'); if (P.gen && E.kid(S, id)) t.push(E.age(S, id) < 18 ? '未成年的孩子' : '從小在門裡長大，和門主情同親人'); if (x && E.loveTag(S, x)) t.push(E.loveTag(S, x)); if (x && x.inj) t.push('有傷'); if (x && x.mood <= -2) t.push('心裡有怨'); if (x && x.mood >= 3) t.push('很服門主'); if (x && E.bst(x) >= 2) t.push(E.bst(x) === 3 ? '和門主是生死之交' : '信任門主'); var td = x ? E.told(S, x) : []; if (td.length && !x.bw) t.push('跟門主說過：' + td[td.length - 1]); return P.n + '（' + t.join('，') + '）'; };
  L.now = function (S) {
    var bs = S.b.map(function (b, i) { return b ? D.B[i].n + E.LV[b] : ''; }).filter(Boolean), u = S.u, a = [E.date(S.t), D.PLACE[u.place].n + '，' + u.sect + '（' + D.STAGE[S.stage] + '，' + D.FAME[E.fame(S.fame)][1] + '）', '銀兩' + S.g + ' 糧食' + S.f, bs.length ? bs.join('、') : '還沒有像樣的建築'];
    if (S.pj >= 0) a.push('正在蓋' + D.B[S.pj].n);
    a.push('雜役' + S.w + '人', '珠子：' + D.PEARL[E.pearl(S.t)] + (S.hid ? '（收在石室，不在身上，不會發光）' : ''), '門主：' + u.name + '（' + E.age(S, 'me') + '歲，' + u.sex + '，現代人' + D.WAY[u.way] + '，' + E.big(S.m.lv) + '，用' + u.wp + (u.look ? '，' + u.look : '') + (S.m.inj ? '，身上有傷' : '') + '）');
    if (u.aim) a.push('宗旨：' + u.aim); if (E.K(S).on) a.push('還沒答覆：' + E.kxBy(S) + '為「' + D.KX[S.k.on.i].n + '」在等門主拿主意，這件事還沒有結果');
    var out = S.dis.filter(function (x) { return x.back; }).map(function (x) { return D.p(x.id).n; }); if (out.length) a.push('不在山上：' + out.join('、'));
    if (E.family(S)) a.push('家人：' + E.family(S)); if (E.darkOn(S)) a.push('等門主決定：' + E.darkText(S)); if (S.el.length) a.push('長老：' + S.el.map(function (x) { return D.p(x.id).n; }).join('、')); if (S.us >= 0) a.push(D.p(S.us).n + '不肯交還掌門之位，還沒有結果（不要替這個人編出裁定沒寫過的戰事、欠債或新弟子）');
    var gn = S.gone.slice(-4).map(function (i) { return D.p(i).n; }); if (gn.length) a.push('不在門裡的人：' + gn.join('、'));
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
