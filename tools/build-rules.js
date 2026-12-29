/* 產生版面規則 loader/rules.json。改載入器只要推上去就生效，不必重貼規則 */
const fs = require('fs'), SRC = 'https://yenshijeng.github.io/zongmen-panel/loader/loader.js';
const boot = `<span hidden></span><img src="data:," alt="" style="display:none" onerror="this.onerror=null;window.ZM_LOADER=1;if(!window.ZMP&&!document.getElementById('zm-ld')){var s=document.createElement('script');s.id='zm-ld';s.src='${SRC}?v='+Math.floor(Date.now()/600000);s.onload=s.onerror=function(){s.remove()};document.head.appendChild(s)}">`;
const rules = [
  { id: 'zm-panel', name: '門派面板載入器', find: '[[ZM_PANEL]]', replace: boot },
  { id: 'zm-op', name: '本局起點', find: '[[ZM_OP]]', replace: '<span class="zm-op" style="display:none"></span>' },
  { id: 'zm-state', name: '收起面板資料', find: '/(〔檔[\\s\\S]*?【玩家】)/g', replace: '<span class="zm-s" style="display:none">$1</span>' },
  { id: 'zm-rec', name: '收起 AI 的記錄', find: '/(【[記记]】[\\s\\S]*?【文】)\\s*/g', replace: '<span class="zm-s" style="display:none">$1</span>' }
].map(r => ({ ...r, enabled: true }));
fs.writeFileSync(__dirname + '/../loader/rules.json', JSON.stringify(rules, null, 1));
