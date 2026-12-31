# zongmen-panel
LunaTalk《神兵隕世錄・開宗立派的我，身上帶著第八顆珠子 V2.0》門派面板。面板算數值與骰子，AI 只負責敘事。

- `js/data.js` 建築、差事、弟子、小事（順序是狀態行代號，只能往後加）。隨機門人由編號推算，名字與出身的表定案後不能改，改了舊存檔的人會變
- `js/kx.js` 口信 30 件（只能往後加）；給人看的清單用 `node tools/kx_md.js` 產生
- `js/engine.js` 過一旬的規則，不碰畫面；`js/bond.js` 陪伴、交情、往事、下山走走、見過的人、珠子起疑；`js/kin.js` 感情、變故、孩子；`js/dark.js` 暗線；`js/years.js` 閉關、過年、私心、奪權；`js/line.js` 狀態行、訊息格式、讀 AI 回覆
- `img/sect_base.webp` 山門圖底圖；建築座標在 `js/data.js` 的 `D.SPOT`
- `img/av/編號.webp` 弟子頭像，編號同 `D.P` 順序
- `img/pt/編號.webp` 弟子整張立繪（720 寬），頭像由它裁切
- `js/app.js` 畫面與對話對齊；`js/store.js` 本機存檔（IndexedDB）
- `js/cloud.js` 雲端存檔（什麼時候傳、兩台不同怎麼選）；`js/lt-cloud.js` 是各面板共用模組，正本在 sim-panel
- `loader/loader.js` 跑在聊天頁；`loader/rules.json` 版面規則（`node tools/build-rules.js` 產生）
- 開場白要放 `[[ZM_OP]]`，版面規則常駐觸發字 `[[ZM_PANEL]]`

測試：`node test/engine.test.js`（加參數 `sim` 看平衡、`tip` 看口信按鈕說明、`life` 看 22 年長局），`python3 test/ui.py`（模擬聊天頁）、`python3 test/cloud.py`（假雲端、兩台裝置）、`python3 test/mix.py`（換對話不混檔）、`python3 test/m3.py`（閉關、奪權、舊存檔）、`python3 test/m4.py`（陪伴、下山、珠子）、`python3 test/m4b.py`（感情、家人、暗線）。
改版時 index.html 裡的 `?v=` 要一起改。
