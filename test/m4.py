"""python3 test/m4.py：陪伴、往事、下山走走、見過的人、珠子起疑與收藏；截圖放 /tmp/zm"""
import os,threading,http.server,functools
from playwright.sync_api import sync_playwright
repo=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs('/tmp/zm',exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8796),functools.partial(Q,directory=repo));threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=0;errs=[]
def ok(c,m,x=''):
    global bad;print('✓' if c else '✗',m,'' if c else x);bad+=(not c)
def page(ctx,conv,seed=None,size=(1366,820)):
    pg=ctx.new_page();pg.set_viewport_size({'width':size[0],'height':size[1]});pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto('http://127.0.0.1:8796/test/host.html?roleId=r1');pg.wait_for_function('window.R!==undefined')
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
SENT='SENT[SENT.length-1]'
def ev(f,js):return f.evaluate(js)
def redraw(f):f.evaluate("document.querySelector('[data-job=me]').dispatchEvent(new Event('change',{bubbles:true}))")
def close(pg,f,mo=None):
    f.click('[data-a=close]')
    if mo:f.select_option('#zMo',str(mo))
    f.fill('#zW','誰也不許打架');f.click('[data-a=doclose]')
def through(pg,f,out=False):
    """一路答到出關，回傳敲門次數"""
    k=0
    while f.evaluate("!!ZMT.V.s.cl"):
        f.wait_for_selector('[data-a=kn]');k+=1
        if k==1:pg.screenshot(path='/tmp/zm/m3_knock.png')
        f.click('[data-a=kn][data-i="%d"]'%(1 if out else 0))
    f.wait_for_selector('.mb [data-a=x].gold');return k
with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context();pg,f=page(cx,'d1');f.wait_for_selector('#found:not([hidden])');found(f);idle(pg,f)
    ok('●●' in f.inner_text('#hp'),'心力兩點');ok('生疏' in f.inner_text('#ppl'),'顯示交情')
    i0=ev(f,'ZMT.V.s.dis[0].id');A=ev(f,line);f.click('[data-a=wi][data-i="%d"]'%i0);t=f.inner_text('#mBody');ok('談心' in t and '一起下山' in t,'陪伴視窗',t);pg.screenshot(path='/tmp/zm/m4_with.png');ok(ev(f,line)==A,'只看不改狀態')
    d0=ev(f,'ZMT.V.s.t');f.click('[data-a=wd][data-k="1"]');idle(pg,f);m=pg.evaluate(SENT);ok('往事' in m and '日期不變' in m and ev(f,'ZMT.V.s.t')==d0 and ev(f,'ZMT.V.s.hp')==1,'談心送出一則',m);ok(m.split('【在場】')[1].split('\n')[0].count('用')==1,'只有兩個人在場',m);print(m)
    f.click('.pp .avb[data-i="%d"]'%i0);ok('說過的往事' in f.inner_text('#mBody'),'往事留在人物頁');pg.wait_for_timeout(400);pg.screenshot(path='/tmp/zm/m4_story.png');f.click('.mx')
    f.click('[data-a=wi][data-i="%d"]'%i0);ok('已經陪過' in f.inner_text('#mBody') and f.locator('[data-a=wd]:not([disabled])').count()==0,'一旬一次');f.click('.mx')
    pg.evaluate('LIST=LIST.slice(0,-2);rend()');pg.wait_for_timeout(4500);ok(ev(f,'ZMT.V.s.hp')==2 and ev(f,'ZMT.V.s.dis[0].tk')==0,'回溯退回陪伴前')
    # 下山走走
    f.select_option('[data-job=me]','a');f.select_option('#goSel','3');ok(ev(f,'ZMT.V.s.go')==3,'選地方');f.click('[data-a=pass]');ok('災民聚集處' in f.inner_text('#mBody') and '心力沒用' in f.inner_text('#mBody'),'過旬前提醒');f.click('[data-a=dopass]');idle(pg,f);m=pg.evaluate(SENT);ok('災民聚集處' in m,'下山結果',m);print(m.split('【目前】')[0])
    ev(f,"(()=>{var s=ZMT.V.s;s.met=[[3,2,s.t,0],[5,1,s.t,0],[2137,2,s.t,0]];s.g=100;s.hp=2;s.k.on=null;s.cand='';s.m.inj=0})()");redraw(f);say(pg,f,'看看');f.click('[data-a=met]');t=f.inner_text('#mBody');ok('方苓' in t and '藥快用完' in t and '見過一面' in t,'見過的人',t);pg.screenshot(path='/tmp/zm/m4_met.png');ok('undefined' not in t,'文字完整',t)
    n=ev(f,'ZMT.V.s.dis.length');f.click('[data-a=help][data-i="3"][data-k="1"]');idle(pg,f);m=pg.evaluate(SENT);ok(ev(f,'ZMT.V.s.dis.length')==n+1 and ev(f,'ZMT.V.s.g')==86 and '拜入門下' in m,'出錢了結入門',m);ok('入門' in f.inner_text('#mBody'),'立繪');f.click('.mx');print(m)
    # 珠子
    f.select_option('#sawWho','方苓');say(pg,f,'我把手收進袖子');ok('起了疑心' in pg.evaluate(SENT) and '起疑：方苓' in f.inner_text('#pearl') and '知情：沒有人' in f.inner_text('#pearl'),'第一次起疑',f.inner_text('#pearl'));f.click('[data-a=pass]');f.click('[data-a=dopass]');idle(pg,f);f.select_option('#sawWho','方苓');say(pg,f,'又被看到');ok('知情：方苓' in f.inner_text('#pearl'),'第二次知情',f.inner_text('#pearl'))
    f.click('[data-a=hid]');say(pg,f,'走吧');ok('收在石室' in pg.evaluate(SENT),'收進石室');X=ev(f,line);seed=pg.evaluate('LIST');cx2=b.new_context();p2,f2=page(cx2,'d1',seed);p2.wait_for_timeout(1500);ok(ev(f2,line)==X,'清掉本機從對話接回');p2.close();pg.screenshot(path='/tmp/zm/m4_main.png')
    old=__import__('json').load(open(repo+'/test/old_line2.json'))[1];cx3=b.new_context();p3,f3=page(cx3,'d9',[{'r':'a','t':'開場白'},{'r':'u','t':old+'\n【裁定】過旬。【目前】x\n【玩家】走'},{'r':'a','t':'【記】地點=甲｜在場=無\n【選】甲｜乙｜丙\n【文】\n舊局。'}]);p3.wait_for_timeout(1500);ok(ev(f3,"ZMT.V.s.v")==3 and ev(f3,"ZMT.V.s.dis.length")>0,'第二版存檔讀得進來');p3.close()
    q,g=page(cx,'d1',seed,(390,844));q.wait_for_timeout(800);g.click('[data-t=right]');q.wait_for_timeout(200);q.screenshot(path='/tmp/zm/m4_m_ppl.png')
    for nm,c in [('with','[data-a=wi]'),('met','[data-a=met]')]:
        g.locator(c).first.click();q.wait_for_timeout(250);q.screenshot(path='/tmp/zm/m4_m_%s.png'%nm);bx=g.locator('.mb').bounding_box();ok(bx['x']>=0 and bx['x']+bx['width']<=390,'手機視窗不超出 '+nm);g.click('.mx')
    g.click('[data-t=left]');q.wait_for_timeout(200);q.screenshot(path='/tmp/zm/m4_m_left.png')
    print('JS 錯誤',errs);bad+=len(errs);print('失敗',bad);b.close()
raise SystemExit(1 if bad else 0)
