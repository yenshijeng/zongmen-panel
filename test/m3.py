"""python3 test/m3.py：閉關、敲門、出關、奪權、年表、舊存檔；截圖放 /tmp/zm"""
import os,threading,http.server,functools
from playwright.sync_api import sync_playwright
repo=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs('/tmp/zm',exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8795),functools.partial(Q,directory=repo));threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=0;errs=[]
def ok(c,m,x=''):
    global bad;print('✓' if c else '✗',m,'' if c else x);bad+=(not c)
def page(ctx,conv,seed=None,size=(1366,820)):
    pg=ctx.new_page();pg.set_viewport_size({'width':size[0],'height':size[1]});pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto('http://127.0.0.1:8795/test/host.html?roleId=r1');pg.wait_for_function('window.R!==undefined')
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
    b=p.chromium.launch();cx=b.new_context()
    pg,f=page(cx,'m1');f.wait_for_selector('#found:not([hidden])');found(f);idle(pg,f)
    f.click('[data-a=close]');ok('前三個月' in f.inner_text('#mBody'),'剛立派不能閉關');f.click('[data-a=x]')
    ev(f,"(()=>{var s=ZMT.V.s;s.t=40;s.g=300;s.f=300;s.fame=60;s.b=[1,1,0,1,0,1];s.dis.push(ZME.mk(s,2137),ZME.mk(s,3),ZME.mk(s,777));s.ex=60;s.k.on=null;s.k.dn=ZMD.KX.map((_,i)=>i)})()");redraw(f)
    pg.wait_for_timeout(200);pg.screenshot(path='/tmp/zm/m3_people.png');ok(f.locator('.gl').count()>=2,'隨機門人有字牌');f.click('.pp .avb:has(.gl)');ok('歲' in f.inner_text('#mBody'),'點字牌看資料');f.click('.mx')
    say(pg,f,'我看看大家');
    A=ev(f,line);f.click('[data-a=close]');t=f.inner_text('#mBody');ok('隱憂' in t and '託付給' in t,'閉關畫面',t);pg.screenshot(path='/tmp/zm/m3_close.png');f.select_option('#zPol','1');ok('惹事' in f.inner_text('#mBody'),'方針說明會換');f.click('.mx');ok(ev(f,line)==A,'只看不閉關不改狀態')
    n0=ev(f,'ZMT.V.n');close(pg,f,3);k=through(pg,f);pg.screenshot(path='/tmp/zm/m3_out.png');f.click('.mb [data-a=x].gold');idle(pg,f);m=pg.evaluate(SENT);ok('閉關 3 個月出關' in m and '誰也不許打架' in m and ev(f,'ZMT.V.n')==n0+1,'出關只送一則',m);print(m);ok(ev(f,"ZMT.V.s.t")==49,'日期往前三個月')
    B=ev(f,line);pg.evaluate('LIST=LIST.slice(0,-2);rend()');pg.wait_for_timeout(4500);ok(ev(f,"ZMT.V.s.t")==40 and not ev(f,"!!ZMT.V.s.cl"),'回溯退回閉關前',ev(f,line))
    # 敲門時：重新整理還在、不能聊天、可以出關
    ev(f,"(()=>{var s=ZMT.V.s;for(var i=0;i<400;i++){s.seed=i*7919+3;var z=ZME.cp(s);z.seed=s.seed;ZME.closeStart(z,3,ZME.deps(z)[0].id,0);if(ZME.closeRun(z)==='knock'&&z.cl.done<3)break}})()");redraw(f);say(pg,f,'今天先到這裡')
    f.click('[data-a=close]');f.select_option('#zMo','3');f.select_option('#zDep',ev(f,"String(ZME.deps(ZMT.V.s)[0].id)"));f.select_option('#zPol','0');f.click('[data-a=doclose]');f.wait_for_selector('[data-a=kn]');pg.screenshot(path='/tmp/zm/m3_knock.png')
    f.click('.mx');ok('閉關中' in f.inner_text('#kxBar'),'關掉視窗仍提示閉關中');f.fill('#input','有人嗎');f.click('[data-a=send]');ok(f.is_visible('[data-a=kn]'),'閉關中不能聊天，回到敲門');n1=ev(f,'ZMT.V.n');pg.wait_for_timeout(800)
    seed=pg.evaluate('LIST');pg.close();pg,f=page(cx,'m1',seed);pg.wait_for_timeout(600);ok('閉關中' in f.inner_text('#kxBar') and ev(f,'ZMT.V.n')==n1,'重新整理後還在敲門')
    f.click('#kxBar');f.click('[data-a=kn][data-i="1"]');f.wait_for_selector('.mb [data-a=x].gold');f.click('.mb [data-a=x].gold');idle(pg,f);m=pg.evaluate(SENT);ok('提早出來' in m,'出關應門',m);ok(ev(f,"ZMT.V.snaps[ZMT.V.snaps.length-1].before.t")==40,'撤回點是閉關前')
    # 奪權
    ev(f,"(()=>{var s=ZMT.V.s,x=s.dis[0];s.us=x.id;x.pr=2;x.mood=-2;s.m.inj=0})()");redraw(f);ok('不肯交還' in f.inner_text('#kxBar'),'奪權提示');f.click('[data-a=pass]');ok('不肯交還' in f.inner_text('#mBody'),'沒了結不能過旬');pg.screenshot(path='/tmp/zm/m3_us.png')
    f.click('[data-k=talk]');idle(pg,f);ok('談，結果' in pg.evaluate(SENT),'談送出');ev(f,"ZMT.V.s.us<0&&(ZMT.V.s.us=ZMT.V.s.dis[0].id)");redraw(f);f.click('#kxBar');f.click('[data-k=yield]');ok('取個名字' in f.inner_text('#toast'),'讓位要取名');f.fill('#uSect','聽松門');f.click('[data-k=yield]');idle(pg,f);ok(f.inner_text('#sect')=='聽松門' and ev(f,"ZMT.V.s.stage")==0 and '從頭開始' in pg.evaluate(SENT),'另立門戶');print(pg.evaluate(SENT))
    f.click('[data-a=log]');f.click('[data-a=year]');t=f.inner_text('#mBody');ok('年表' in t and '聽松門' in t,'年表',t);pg.screenshot(path='/tmp/zm/m3_year.png');f.click('.mx')
    # 逐出、長老
    ev(f,"(()=>{var s=ZMT.V.s;s.t=420;var a=ZME.mk(s,5),b=ZME.mk(s,6);a.lv=8;a.j=8;b.j=400;s.dis=[a,b];s.el=[]})()");redraw(f);f.click('[data-a=elder]');ok(ev(f,"ZMT.V.s.el.length")==1 and '長老' in f.inner_text('#ppl'),'升長老');f.click('[data-a=exp0][data-i="6"]');f.click('[data-a=exp1]');idle(pg,f);ok(ev(f,"ZMT.V.s.dis.length")==0 and '逐出' in pg.evaluate(SENT),'逐出');ok('長老：鄧勉' in pg.evaluate(SENT) and '38歲' in pg.evaluate(SENT) or '長老：鄧勉' in pg.evaluate(SENT),'長老寫進目前')
    # 清掉本機，從對話接回
    X=ev(f,line);seed=pg.evaluate('LIST');cx2=b.new_context();p2,f2=page(cx2,'m1',seed);p2.wait_for_timeout(1500);ok(ev(f2,line)==X,'清掉本機從對話接回');p2.close()
    # 舊版狀態行
    old=__import__('json').load(open(repo+'/test/old_line.json'))[0];cx3=b.new_context();p3,f3=page(cx3,'m9',[{'r':'a','t':'開場白'},{'r':'u','t':old+'\n【裁定】過旬。【目前】x\n【玩家】走'},{'r':'a','t':'【記】地點=甲｜在場=無\n【選】甲｜乙｜丙\n【文】\n舊局。'}]);p3.wait_for_timeout(1500);ok(ev(f3,"ZMT.V.s.v")==2 and ev(f3,"ZMT.V.s.dis.length")>0,'舊存檔讀得進來');pas(p3,f3);ok('〔檔 K' in p3.evaluate(SENT) and '|2|' in p3.evaluate(SENT)[:40],'舊局照常過旬');p3.close()
    # 手機
    for nm,click in [('close','[data-a=close]')]:
        q,g=page(cx,'m1',seed,(390,844));q.wait_for_timeout(800);q.screenshot(path='/tmp/zm/m3_m_mid.png');ok(g.evaluate("document.documentElement.scrollWidth<=390"),'手機不橫捲');g.click(click);q.wait_for_timeout(200);q.screenshot(path='/tmp/zm/m3_m_close.png');bx=g.locator('.mb').bounding_box();ok(bx['x']>=0 and bx['x']+bx['width']<=390,'手機閉關視窗不超出');g.click('.mx');g.click('[data-t=right]');q.wait_for_timeout(200);q.screenshot(path='/tmp/zm/m3_m_ppl.png')
    print('JS 錯誤',errs);bad+=len(errs);print('失敗',bad);b.close()
raise SystemExit(1 if bad else 0)
