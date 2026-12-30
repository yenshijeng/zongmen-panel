/* node tools/kx_md.js > 口信30件.md：從面板資料產生給人看的清單，改口信請改 js/kx.js */
globalThis.window = globalThis; ['data', 'kx', 's2t', 'engine', 'line'].forEach(f => require('../js/' + f + '.js'));
const D = ZMD, E = ZME, S0 = who => { const S = E.found({ name: '門主', sex: '男', age: 25, way: 0, place: 1, wp: '', sect: '', aim: '', dis: [0, 1] }, 1); S.t = 26; S.g = 200; S.f = 80; S.w = 3; S.b = [1, 1, 0, 0, 0, 1]; S.pj = 3; S.pw = 4; S.dis = [...new Set([who == null ? 0 : who, 10])].map(id => ({ id, lv: D.P[id].lv, xp: 0, mood: 0, job: 'x', back: 0, inj: 0, mv: 0 })); return S; };
const N = a => a.map(i => D.P[i].n).join('、'), T = { 門內: '門內的事', 鄉里: '山下鄉里', 江湖: '江湖來人', 弟子: '弟子的私事', 珠子: '珠子' };
let o = `# 神兵隕世錄・門派面板｜口信 ${D.KX.length} 件（面板 v0.5.1 實際使用的內容）

- 平均不到兩旬來一件，每局每件最多一次，一年大約二十件。
- 選了誰的意見，那位弟子心情 +1，另一位 −1；選第三條路兩人都不變。當事人另有寫明的照條目。
- 過旬沒答就照「不答」處理。變成某一個選項時，被否決的那位照樣 −1，另一位不加。
- 成算是示範值，實際看出手的人的境界；每人發一份的錢也看弟子人數。
- 「記下」的事現在不會發作，留給 M3 的八方勢力。

`, last = '';
D.KX.slice().sort((a, b) => Object.keys(T).indexOf(a.c) - Object.keys(T).indexOf(b.c) || a.i - b.i).forEach(e => {
  if (e.c !== last) { o += `## ${T[e.c]}\n\n`; last = e.c; } const S = S0(e.who); E.K(S).on = { i: e.i, a: e.night ? 0 : -2, b: -2 };
  o += `### ${e.i + 1}. ${e.n}\n\n**${e.night ? '守夜的弟子' : e.by}**：「${e.x}」\n\n什麼時候會來：${e.when || '隨時'}\n\n| 選擇 | 結果 |\n|---|---|\n` + e.opt.map((p, i) => `| ${'ABC'[i]}. ${p.t} | ${E.kxTip(S, i).join('<br>').replace('銀兩 −6，全體', '銀兩 −（弟子數 ×3），全體').replace('煉丹房少做', '正在蓋的建築少做').replace(/石礪/g, e.night ? '守夜的弟子' : '石礪')} |\n`).join('') + '\n';
  if (e.la) o += `- 贊成 A（${N(e.a)}）：「${e.la}」\n- 贊成 B（${N(e.b)}）：「${e.lb}」\n`; if (e.own) o += `- ${D.P[e.who].n}自己說：「${e.own}」\n`;
  o += `- 不答：${typeof e.def === 'number' ? '變成 ' + 'ABC'[e.def] : e.def.s + (e.def.fame ? '，名望 ' + e.def.fame : '') + (e.def.md ? '，' + D.P[e.who].n + '心情 ' + Object.values(e.def.md)[0] : '')}\n\n`;
}); process.stdout.write(o);
