"""python3 test/ui.py：模擬聊天頁整套測試，截圖放 /tmp/zm"""
import os,threading,http.server,functools
from playwright.sync_api import sync_playwright
repo=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs('/tmp/zm',exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8791),functools.partial(Q,directory=repo));threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=0;errs=[]
def ok(c,m,x=''):
    global bad;print('✓' if c else '✗',m,'' if c else x);bad+=(not c)
def page(ctx,conv,seed=None,size=(1366,820)):
    pg=ctx.new_page();pg.set_viewport_size({'width':size[0],'height':size[1]});pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto('http://127.0.0.1:8791/test/host.html?roleId=r1');pg.wait_for_function('window.R!==undefined')
    if seed is not None: pg.evaluate('l=>{LIST=l;rend()}',seed)
    pg.evaluate('c=>boot(c)',conv);f=None
    for _ in range(50):
        pg.wait_for_timeout(200);f=next((f for f in pg.frames if '/?_=' in f.url),None)
        if f:
            try:
                if f.evaluate("typeof ZMT!=='undefined'&&document.getElementById('load').hidden"):break
            except Exception:pass
    return pg,f
G="ZMT.V&&ZMT.V.s"
def idle(pg,f):
    for _ in range(60):
        pg.wait_for_timeout(250)
        if f.evaluate("!!ZMT.V&&!ZMT.busy&&(p=>!p||(p.seen&&p.h))(ZMT.V.snaps[ZMT.V.snaps.length-1])"):return
    raise AssertionError('等不到回覆 '+str(f.evaluate('JSON.stringify(ZMT.V&&ZMT.V.snaps.map(s=>[s.n,s.seen,s.h]))')))
def found(f):f.fill('#fName','林遠舟');f.fill('#fSect','守望門');f.fill('#fAim','不讓弱者被丟下');f.click('[data-a=found]')
def pas(pg,f):f.click('[data-a=pass]');f.click('[data-a=dopass]');idle(pg,f)
def say(pg,f,t):f.fill('#input',t);f.click('[data-a=send]');idle(pg,f)
def st(f):return f.evaluate("JSON.stringify(ZMT.V.s)")
line="ZML.enc('x',1,ZMT.V.s)"
with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context()
    pg,f=page(cx,'c1');f.wait_for_selector('#found:not([hidden])');pg.wait_for_timeout(300);pg.screenshot(path='/tmp/zm/found.png');f.click('[data-a=found]');ok('名字' in f.inner_text('#fErr'),'沒填名字會提示')
    found(f);idle(pg,f);ok(f.evaluate(G+".t")==8,'立派');m=pg.evaluate('SENT[0]');ok(m.startswith('〔檔') and '【玩家】' in m,'第一則格式');print(m)
    ok(f.evaluate(G+".dis[0].mood")==1,'心情入帳');f.click('.bd[data-i="0"]');f.click('[data-a=dob]');f.select_option('[data-job=me]','b');f.select_option('[data-job="0"]','e');pas(pg,f)
    ok(f.evaluate(G+".t")==9 and '動工蓋山門' in pg.evaluate('SENT[1]'),'過旬與動工帶進裁定');print(pg.evaluate('SENT[1]'));pg.screenshot(path='/tmp/zm/desk.png')
    ok(f.locator('#blds .bd').count()==6 and f.evaluate("document.querySelector('#blds .bd.on .who')!==null"),'山門圖六座、建設的人在工地');f.click('[data-a=map]');pg.wait_for_timeout(300);pg.screenshot(path='/tmp/zm/map.png');f.click('[data-a=x]')
    f.click('.pp.hv .avb');pg.wait_for_timeout(500);ok(f.evaluate("document.querySelector('.pt').naturalWidth")==720,'點頭像看立繪');pg.screenshot(path='/tmp/zm/pt.png');f.click('[data-a=x]')
    say(pg,f,'我問石礪路上的事');ok(f.evaluate(G+".t")==9,'聊天不過旬');ok(f.evaluate(G+".dis[0].mood")<=2,'每旬心情上限')
    # 選項、判定
    f.click('.opts button');idle(pg,f);f.click('[data-a=act]');pg.screenshot(path='/tmp/zm/act.png');ok(f.input_value('#aFoe')=='韓奎','自動帶入對手');f.click('[data-a=doact]');idle(pg,f);ok('動手，結果' in pg.evaluate('SENT[SENT.length-1]'),'判定送出')
    # 原生輸入框
    pg.fill('textarea','我直接在聊天輸入');n0=f.evaluate('ZMT.V.n');pg.evaluate("document.querySelector('[data-lt=send]').click()");idle(pg,f);ok(f.evaluate('ZMT.V.n')==n0+1 and pg.evaluate('SENT[SENT.length-1]').startswith('〔檔'),'原生輸入也帶狀態')
    # 回溯兩回合：同樣安排得到同樣結果
    A=f.evaluate(line);pas(pg,f);B=f.evaluate(line);r1=pg.evaluate('SENT[SENT.length-1].split("【裁定】")[1].split("【目前】")[0]');pas(pg,f);pg.evaluate('LIST=LIST.slice(0,-4);rend()')
    pg.wait_for_timeout(4500);ok(f.evaluate(line)==A,'回溯兩回合退回');pas(pg,f);r2=pg.evaluate('SENT[SENT.length-1].split("【裁定】")[1].split("【目前】")[0]');ok(r1==r2 and f.evaluate(line)==B,'回溯後結果相同')
    # 重說
    pg.evaluate("LIST[LIST.length-1].t='【記】地點=甲｜在場=阿綾\\n【記】心情 阿綾=-1\\n【記】見到珠子=阿綾\\n【選】甲｜乙｜丙\\n【文】\\n換了一版';rend()");pg.wait_for_timeout(3500);ok(f.evaluate(G+".sus.map(x=>x[0]).join()")=='阿綾' and '阿綾' in f.inner_text('#pearl'),'重說後照新回覆')
    # 口信：掛著時訊息會提、答覆入帳、回溯後可以重答且同答案同結果、不答有後果
    def setk():f.evaluate("(()=>{var s=ZMT.V.s;s.k.on={i:8,a:1,b:0};s.g=50;s.w=Math.max(s.w,3);document.querySelector('[data-job=me]').dispatchEvent(new Event('change',{bubbles:true}))})()")
    setk();ok(f.is_visible('#kxBar') and f.locator('.visit [data-a=kx]').count()>=1,'口信出現');say(pg,f,'我先問清楚是誰欠的');ok('還沒答覆' in pg.evaluate('SENT[SENT.length-1]') and f.is_visible('#kxBar'),'聊天時口信還在');K0=f.evaluate(line)
    def kans(i):f.click('#kxBar');pg.screenshot(path='/tmp/zm/kx.png');f.click('[data-a=kxo][data-i="%d"]'%i);idle(pg,f);return pg.evaluate('SENT[SENT.length-1].split("【裁定】")[1].split("【目前】")[0]')
    r1=kans(2);ok('門主決定：把他們趕走' in r1 and not f.is_visible('#kxBar'),'口信答覆送出',r1);print(r1);K1=f.evaluate(line);pg.evaluate('LIST=LIST.slice(0,-2);rend()');pg.wait_for_timeout(4500);ok(f.evaluate(line)==K0 and f.is_visible('#kxBar'),'回溯後口信回來')
    ok(kans(2)==r1 and f.evaluate(line)==K1,'同樣答案同樣結果');pg.evaluate('LIST=LIST.slice(0,-2);rend()');pg.wait_for_timeout(4500);w=f.evaluate(G+".w");kans(1);ok(f.evaluate(G+".w")==w-1,'改選別的有不同結果')
    setk();pas(pg,f);ok('一直沒有答覆' in pg.evaluate('SENT[SENT.length-1]'),'過旬沒答照不答處理');f.click('[data-a=log]');ok('口信' in f.inner_text('#mBody'),'紀事有口信');f.click('[data-a=x]')
    # 沒送到
    x=st(f);pg.evaluate('DROP=true');f.click('[data-a=pass]');f.click('[data-a=dopass]');f.wait_for_selector('[data-a=undo]',timeout=15000);ok('沒有送到' in f.inner_text('#mBody'),'沒送到會問');f.click('[data-a=undo]');ok(st(f)==x,'撤回回到原狀');pg.evaluate("DROP=false;document.querySelector('textarea').value=''")
    # 重新整理沿用本機
    x=f.evaluate(line);L=pg.evaluate('LIST');lg=f.evaluate('ZMT.V.log.length');pg.close();pg,f=page(cx,'c1',L);idle(pg,f);ok(f.evaluate(line)==x and f.evaluate('ZMT.V.log.length')==lg,'重新整理沿用本機')
    x=f.evaluate(line);f.click('[data-a=menu]');f.click('[data-a=reread]');pg.wait_for_timeout(500);ok(f.evaluate(line)==x,'從對話重讀')
    # 平台摘要不會被當成回覆
    h=f.evaluate('ZMT.V.snaps.at(-1).h');pg.evaluate("LIST.push({r:'a',t:'剧情摘要'});rend()");pg.wait_for_timeout(3000);ok(f.evaluate('ZMT.V.snaps.at(-1).h')==h and '摘要' not in f.inner_text('#stream'),'摘要不算回覆');ok(f.locator('.opts button').count()==3,'有摘要時選項還在');pg.evaluate('LIST.pop();rend()')
    # 長對話＋清本機
    for i in range(22):
        if f.evaluate(G+".cand"):
                f.click('[data-a=cy]')
                if f.is_visible('#modal'):pg.wait_for_timeout(400);pg.screenshot(path='/tmp/zm/join.png');f.click('[data-a=x]')
        pas(pg,f) if i%2 else say(pg,f,'第%d句'%i)
    x=f.evaluate(line);L=pg.evaluate('LIST');print('對話則數',len(L),'畫面則數',pg.evaluate("document.querySelectorAll('.message-item').length"));pg.close()
    c2=b.new_context();pg,f=page(c2,'c1',L);idle(pg,f);ok(f.evaluate(line)==x,'清掉本機後從對話完整接回',f.evaluate(line)+'\n'+x);pg.screenshot(path='/tmp/zm/long.png');pg.close()
    c3=b.new_context(viewport={'width':375,'height':740},has_touch=True,is_mobile=True);pg,f=page(c3,'c1',L,(375,740));idle(pg,f);ok(f.evaluate(line)==x,'手機尺寸接回');pg.screenshot(path='/tmp/zm/m_mid.png')
    for t in('left','right'):f.click('#tabs [data-t=%s]'%t);pg.wait_for_timeout(150);pg.screenshot(path='/tmp/zm/m_%s.png'%t)
    ok(f.evaluate('document.documentElement.scrollWidth')<=375,'手機沒有橫向溢出');pg.close()
    # 對話較新（另一台玩過）、新對話接續、全新對話、讀不到
    pg,f=page(cx,'c1',L);pg.evaluate("0");pas(pg,f);L2=pg.evaluate('LIST');y=f.evaluate(line);pg.close();pg,f=page(c2,'c1',L2);pg.wait_for_timeout(2500);ok(f.evaluate(line)==y,'對話比本機新，照對話接回');pg.close()
    pg,f=page(cx,'c2');f.wait_for_selector('#fCont button',timeout=8000);f.click('#fCont button');say(pg,f,'我醒過來');ok('新開的對話' in pg.evaluate('SENT[0]'),'新對話接續先前門派');pg.close()
    pg,f=page(c3,'c9',[{'r':'a','t':'[[ZM_OP]]開場'},{'r':'u','t':'你好'},{'r':'a','t':'沒有格式'}]);pg.wait_for_timeout(2500);ok(f.is_visible('#lost'),'讀不到時不顯示預設值');pg.close()
    # 清空對話
    pg,f=page(cx,'c1',[{'r':'a','t':'[[ZM_OP]]開場'}]);f.wait_for_selector('[data-a=keep]',timeout=8000);ok(True,'清空對話會問');f.click('[data-a=keep]');pas(pg,f);ok('新開的對話' in pg.evaluate('SENT[0]'),'保留進度繼續');pg.close()
    b.close()
ok(not errs,'沒有程式錯誤',errs[:3]);print('失敗',bad)
