"""python3 test/m4b.py：感情、家人、變故開關、暗線；截圖放 /tmp/zm"""
import os,threading,http.server,functools
from playwright.sync_api import sync_playwright
repo=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs('/tmp/zm',exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8797),functools.partial(Q,directory=repo));threading.Thread(target=srv.serve_forever,daemon=True).start()
bad=0;errs=[]
def ok(c,m,x=''):
    global bad;print('✓' if c else '✗',m,'' if c else x);bad+=(not c)
def page(ctx,conv,seed=None,size=(1366,820)):
    pg=ctx.new_page();pg.set_viewport_size({'width':size[0],'height':size[1]});pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto('http://127.0.0.1:8797/test/host.html?roleId=r1');pg.wait_for_function('window.R!==undefined')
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
    b=p.chromium.launch();cx=b.new_context();pg,f=page(cx,'k1');f.wait_for_selector('#found:not([hidden])');ok('會有變故' in f.inner_text('#fFk'),'立派可選變故');pg.screenshot(path='/tmp/zm/m4_found.png');found(f);idle(pg,f);ok(ev(f,'ZMT.V.s.fk')==1 and ev(f,'ZMT.V.s.dk.length')==5,'開關與五條暗線')
    i0=ev(f,'ZMT.V.s.dis[0].id');i1=ev(f,'ZMT.V.s.dis[1].id')
    W=lambda i:f.click('[data-a=wi][data-i="%d"]'%i)
    ev(f,"(()=>{var s=ZMT.V.s;s.g=200;s.t=60;for(var k=1;k<400;k++){s.sd=k*7919;var z=ZME.cp(s);z.dis.forEach(x=>x.bd=10);if(!ZME.love(z,%d,'say').err&&z.dis[0].lo===1){z.hp=2;if(!ZME.love(z,%d,'say').err&&z.dis[1].lo===1)break}}s.dis.forEach(x=>x.bd=10)})()"%(i0,i1));redraw(f)
    W(i0);ok('表明心意' in f.inner_text('#mBody'),'信任後可表明心意');pg.screenshot(path='/tmp/zm/m4_love.png');f.click('[data-a=lv][data-k=say]');idle(pg,f);m=pg.evaluate(SENT);ok('有意' in m and '彼此有意' in m,'表明心意送出',m);print(m)
    ev(f,"(()=>{var s=ZMT.V.s;s.hp=2;s.dis[0].bw=0;s.dis[0].lo=2;s.dis[0].lc=3})()");redraw(f);W(i0);f.click('[data-a=lv][data-k=wed]');idle(pg,f);m=pg.evaluate(SENT);ok(ev(f,'ZMT.V.s.dis[0].lo')==3 and ev(f,'ZMT.V.s.g')==170 and '家人：' in m,'成親',m);print(m)
    W(i1);f.click('[data-a=lv][data-k=say]');idle(pg,f);f.click('[data-a=fam]');t=f.inner_text('#mBody');ok('還不知道你有別人' in t,'兩位伴侶',t);f.click('.mx');ev(f,"ZMT.V.s.hp=2");redraw(f);W(i0);f.click('[data-a=lv][data-k=tell]');idle(pg,f);m=pg.evaluate(SENT);ok('也有情' in m and ev(f,'ZMT.V.s.dis[0].kn')>0,'說出還有別人',m);print(m.split('【目前】')[0])
    ev(f,"ZMT.V.s.hp=2");redraw(f);f.click('[data-a=fam]');f.click('[data-a=adopt]');idle(pg,f);m=pg.evaluate(SENT);ok('收養' in m,'收養',m);t=f.inner_text('#mBody');ok('取名' in t,'要取名',t);k=ev(f,'ZMT.V.s.kids[0].id');f.fill('#kn%d'%k,'小滿');f.click('[data-a=kname]');ok(ev(f,'ZMT.V.s.kids[0].n')=='小滿' and '小滿' in f.inner_text('#mBody'),'取好名字');pg.screenshot(path='/tmp/zm/m4_fam.png');f.click('[data-a=kwith]');idle(pg,f);m=pg.evaluate(SENT);ok('小滿' in m and '父母與孩子' in m,'陪孩子',m);print(m)
    ev(f,"ZMT.V.s.kids[0].b=ZMT.V.s.t-36*17");redraw(f);f.click('[data-a=fam]');f.click('[data-a=kjoin]');idle(pg,f);ok(ev(f,'ZMT.V.s.dis.length')==3 and '小滿' in f.inner_text('#ppl'),'孩子入門');W(k);ok('表明' not in f.inner_text('#mBody'),'孩子沒有感情選項');f.click('.mx')
    f.click('[data-a=fam]');f.click('[data-a=fk]');ok(ev(f,'ZMT.V.s.fk')==0 and '不會有變故' in f.inner_text('#mBody'),'關掉變故');f.click('.mx')
    # 暗線
    ev(f,"(()=>{var s=ZMT.V.s;s.k.on=null;s.cand='';s.dk=[[6,3,s.t,-1,-1,-1],[0,9,0,-1,-1,-1]];s.w=6})()");redraw(f);ok('雜役裡的高手' in f.inner_text('#kxBar'),'暗線提示');f.click('#kxBar');t=f.inner_text('#mBody');ok('當作沒看見' in t,'暗線選擇',t);pg.screenshot(path='/tmp/zm/m4_dark.png');f.click('[data-a=dko][data-i="0"]');idle(pg,f);m=pg.evaluate(SENT);ok('繼續掃地' in m and ev(f,'ZMT.V.s.dk[0][1]')==7,'暗線決定',m);print(m.split('【目前】')[0])
    X=ev(f,line);seed=pg.evaluate('LIST');cx2=b.new_context();p2,f2=page(cx2,'k1',seed);p2.wait_for_timeout(1500);ok(ev(f2,line)==X and '小滿' in f2.inner_text('#ppl'),'清掉本機從對話接回，孩子名字還在');p2.close()
    f.click('[data-a=pass]');f.click('[data-a=dopass]');idle(pg,f);pg.evaluate('LIST=LIST.slice(0,-2);rend()');pg.wait_for_timeout(4500);ok(ev(f,line)==X,'回溯')
    q,g=page(cx,'k1',seed,(390,844));q.wait_for_timeout(800);g.click('[data-t=right]');g.click('[data-a=fam]');q.wait_for_timeout(250);q.screenshot(path='/tmp/zm/m4_m_fam.png');bx=g.locator('.mb').bounding_box();ok(bx['x']>=0 and bx['x']+bx['width']<=390,'手機家人頁');g.click('.mx');q.screenshot(path='/tmp/zm/m4_m_ppl.png')
    print('JS 錯誤',errs);bad+=len(errs);print('失敗',bad);b.close()
raise SystemExit(1 if bad else 0)
