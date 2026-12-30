"""python3 test/cloud.py：雲端存檔（假 lt-save），兩個 context 當兩台裝置"""
import os,json,re
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ui.py')).read()
exec(src[:src.index("with sync_playwright")].replace('os.path.abspath(__file__)',repr(os.path.abspath(__file__))).replace('8791','8794'))
DB={};LOG=[];MODE={'down':False}
from urllib.parse import urlparse,parse_qs
H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}
def api(rt):
    r=rt.request;u=urlparse(r.url);q={k:v[0] for k,v in parse_qs(u.query).items()};code=r.headers.get('x-sync-code','')
    def out(b,s=200):rt.fulfill(status=s,headers=H,content_type='application/json',body=json.dumps(b))
    if r.method=='OPTIONS':return out({})
    if MODE['down']:return rt.abort()
    if len(code)!=16:return out({'error':'bad_code'},400)
    LOG.append((r.method,u.path))
    if u.path=='/v1/list':return out({'items':[dict(key=k[3],ver=v['ver'],updated=v['updated'],size=1,label=v['label']) for k,v in DB.items() if k[:3]==(code,q['game'],q['role'])]})
    if r.method=='POST':
        b=json.loads(r.post_data);k=(code,b['game'],b['role'],b['key']);c=DB.get(k)
        if (c['ver'] if c else 0)!=b['base']:return out({'error':'conflict','remote':c and {'ver':c['ver']}},409)
        import time;DB[k]=dict(ver=b['base']+1,updated=int(time.time()*1000),label=b['label'],data=b['data']);return out({'ver':b['base']+1,'updated':DB[k]['updated']})
    k=(code,q['game'],q['role'],q['key'])
    if k not in DB:return out({'error':'not_found'},404)
    if r.method=='DELETE':del DB[k];return out({'ok':True})
    return out(DB[k])
def dev(b,**o):
    c=b.new_context(**o);c.add_init_script("window.ZM_CLOUD_DELAY=600;window.ZM_CLOUD_GAP=800");c.route('https://lt-save.chicofy.workers.dev/**',api);return c
def wait(f,js,t=9000):
    for _ in range(t//150):
        if f.evaluate(js):return True
        f.page.wait_for_timeout(150)
    return False
ICON="document.getElementById('clI').textContent"
def synced(f):
    f.page.wait_for_timeout(350);return wait(f,ICON+"==='☁✓'")
posts=lambda:sum(1 for m,p in LOG if m=='POST')
EQ=line+"+JSON.stringify(ZMT.V.log)"
CODE='7KQ4M2XP9RTD8HVA'
def cloudv(f,code,conv='c1',role='r1'):d=DB.get((code,'zongmen',role,'conv:'+conv));return d and f.evaluate('d=>ZMStore.importCodeZ(d)',d['data'])
with sync_playwright() as p:
    b=p.chromium.launch();A=dev(b);B=dev(b,viewport={'width':375,'height':740},has_touch=True,is_mobile=True)
    a,f=page(A,'c1');found(f);idle(a,f);ok(not LOG,'沒開雲端就不連線');ok(not f.is_visible('#clTip'),'剛立派不提示');pas(a,f);ok(f.is_visible('#clTip'),'過第一旬提示一次');a.screenshot(path='/tmp/zm/c_tip.png')
    f.click('[data-a=cl-yes]');a.screenshot(path='/tmp/zm/c_menu0.png');f.click('[data-a=cl-new]');ok(synced(f),'開啟後馬上上傳',f.evaluate(ICON));code=f.evaluate("document.querySelector('.code').textContent").replace('-','');ok(len(code)==16 and (code,'zongmen','r1','conv:c1') in DB,'存檔綁卡片與對話');a.screenshot(path='/tmp/zm/c_menu.png');f.click('[data-a=x]');ok(not f.is_visible('#clTip'),'提示不再出現')
    ok(a.evaluate("localStorage.getItem('zm.cloud.code')")==code,'頁面記住同步碼')
    n=posts();pas(a,f);ok(wait(f,'!!ZMT.V')and synced(f)and posts()==n+1,'過一旬自動上傳一次',posts()-n);v=cloudv(f,code);ok(v['n']==f.evaluate('ZMT.V.n')and v['s']['t']==f.evaluate(G+'.t'),'雲端內容正確')
    f.select_option('[data-job="0"]','h');a.wait_for_timeout(250);ok(synced(f)and cloudv(f,code)['s']['dis'][0]['job']=='h','只排差事也會上傳')
    n=posts();a.wait_for_timeout(1500);ok(posts()==n,'沒變就不傳')
    # 裝置 B：同一個對話、輸入同步碼。對話相同，但紀事與排好的差事只有雲端有
    LST=a.evaluate('LIST');c,g=page(B,'c1',LST,(375,740));wait(g,'!!ZMT.V');ok(g.evaluate(G+'.dis[0].job')!='h','B 還沒接雲端');g.click('[data-a=menu]');g.fill('#clIn','-'.join(code[i:i+4] for i in range(0,16,4)).lower());c.screenshot(path='/tmp/zm/c_m.png');n=posts();g.click('[data-a=cl-paste]');ok(wait(g,"ZMT.V.s.dis[0].job==='h'"),'B 接上 A 排好的差事');ok(g.evaluate(EQ)==f.evaluate(EQ),'紀事也接上');ok(synced(g)and posts()==n,'載入後不回傳');ok(not g.is_visible('.cmp'),'分得出來就不問')
    g.is_visible('[data-a=x]')and g.click('[data-a=x]')
    # B 玩一旬，A 沒重新整理就回來操作
    pas(c,g);ok(synced(g),'B 上傳');a.wait_for_timeout(900);f.click('#pearl');ok(wait(f,"!!document.querySelector('.cmp')"),'A 發現另一台走得更遠');ok('重新整理' in f.inner_text('#mBody'),'建議重新整理');a.screenshot(path='/tmp/zm/c_ahead.png');n=posts();a.wait_for_timeout(1200);ok(posts()==n,'決定前不上傳')
    LST=c.evaluate('LIST');a.close();a,f=page(A,'c1',LST);ok(wait(f,"ZMT.V&&ZMT.V.n===%d"%g.evaluate('ZMT.V.n')),'A 重新整理後跟上');ok(synced(f)and f.evaluate(EQ)==g.evaluate(EQ)and not f.is_visible('.cmp'),'紀事補齊、不問',f.evaluate(EQ)[-300:]+'\n'+g.evaluate(EQ)[-300:])
    # 兩台都排了不同的事
    c.close();c,g=page(B,'c1',LST,(375,740));wait(g,'!!ZMT.V');synced(g);MODE['down']=True;f.select_option('[data-job=me]','h');a.wait_for_timeout(1200);ok(f.evaluate(ICON)=='☁✕','斷線顯示失敗',f.evaluate(ICON));MODE['down']=False
    c.evaluate('0');g.click('#tabs [data-t=right]');g.select_option('[data-job="1"]','h');c.wait_for_timeout(250);ok(synced(g),'B 先傳');f.select_option('[data-job="0"]','x');ok(wait(f,"!!document.querySelector('.cmp')"),'兩台都改過就問');a.screenshot(path='/tmp/zm/c_cmp.png');f.click('[data-a=cl-keep]');ok(synced(f)and cloudv(f,code)['s']['m']['job']=='h','用這台的，覆蓋雲端')
    c.close();c,g=page(B,'c1',LST,(375,740));ok(wait(g,"!!document.querySelector('.cmp')"),'B 打開時問');c.screenshot(path='/tmp/zm/c_cmp_m.png');ok(g.evaluate('document.documentElement.scrollWidth')<=375,'手機比較視窗沒有溢出');g.click('[data-a=cl-take]');ok(wait(g,"ZMT.V.s.m.job==='h'")and synced(g),'B 用雲端的')
    # 離開頁面時送出
    c.close();f.select_option('[data-job="0"]','g');a.wait_for_timeout(300);f.evaluate("dispatchEvent(new Event('pagehide'))");a.wait_for_timeout(200);ok(cloudv(f,code)['s']['dis'][0]['job']=='g','離開頁面時送出')
    # 關掉前沒傳成功，重開補傳
    MODE['down']=True;f.select_option('[data-job="0"]','r');a.wait_for_timeout(400);L3=a.evaluate('LIST');a.close();MODE['down']=False;a,f=page(A,'c1',L3);ok(synced(f)and cloudv(f,code)['s']['dis'][0]['job']=='r','重開補傳')
    # 回溯後照對話
    pas(a,f);synced(f);t=f.evaluate(G+'.t');a.evaluate('LIST=LIST.slice(0,-2);rend()');a.wait_for_timeout(4500);ok(f.evaluate(G+'.t')==t-1 and synced(f)and cloudv(f,code)['s']['t']==t-1,'回溯後雲端跟著退')
    # 同步碼沒有外流
    a.fill('textarea','聊一句');a.evaluate("document.querySelector('[data-lt=send]').click()");idle(a,f);z=a.evaluate('JSON.stringify(SENT)+JSON.stringify(LIST)');fm='-'.join(code[i:i+4] for i in range(0,16,4));ex=f.evaluate("ZMStore.exportCodeZ(ZMT.V).then(c=>ZMStore.importCodeZ(c)).then(v=>JSON.stringify(v))");ok(all(k not in z+ex for k in(code,fm)),'同步碼不在對話與存檔碼裡')
    # 新對話從雲端清單接續；別張卡看不到
    synced(f);c=B.new_page();c.close();c,g=page(B,'c5');g.wait_for_selector('#found:not([hidden])');g.click('#found [data-a=cl-menu]');g.click('[data-a=cl-list]');g.wait_for_selector('.cli');c.screenshot(path='/tmp/zm/c_list.png');g.click('[data-a=cl-load]');ok(wait(g,'!!ZMT.V'),'新對話從清單載入');say(c,g,'我醒過來');ok('新開的對話' in c.evaluate('SENT[0]')and synced(g)and (code,'zongmen','r1','conv:c5') in DB,'新對話自己一份')
    ok(g.evaluate("fetch('https://lt-save.chicofy.workers.dev/v1/list?game=zongmen&role=r2',{headers:{'X-Sync-Code':'%s'}}).then(r=>r.json()).then(j=>j.items.length)"%code)==0,'別張卡查不到')
    k=(code,'zongmen','r1','conv:c7');w=dict(DB[(code,'zongmen','r1','conv:c5')]);DB[k]=w;w['data']=g.evaluate("(()=>{var v=JSON.parse(JSON.stringify(ZMT.V));v.role='r2';return ZMStore.exportCodeZ(v)})()");c.close();c,g=page(B,'c7');c.wait_for_timeout(2500);ok(not g.evaluate('!!ZMT.V')and g.evaluate(ICON)=='☁✕','別張卡的內容讀不進來');del DB[k];c.close()
    # 同一對話、頁面讀不到狀態行
    D3=dev(b);D3.add_init_script("try{localStorage.setItem('sim.cloud.code','%s')}catch(e){}"%code);c,g=page(D3,'c1',[{'r':'a','t':'[[ZM_OP]]開場'},{'r':'u','t':'你好'},{'r':'a','t':'沒有格式'}]);ok(wait(g,'!!ZMT.V')and g.is_visible('#game'),'對話讀不到時從雲端接回；沿用別張卡的同步碼');c.close()
    c,g=page(D3,'c5',[{'r':'a','t':'[[ZM_OP]]開場'}]);ok(wait(g,"!!document.querySelector('[data-a=cl-take]')"),'雲端有、對話是空的就問');g.click('[data-a=cl-take]');ok(wait(g,'!!ZMT.V'),'接著玩');
    g.click('[data-a=menu]');g.click('[data-a=cl-off]');g.click('[data-a=cl-off]');c.wait_for_timeout(300);ok(g.evaluate(ICON)=='','移除同步碼');c.close();c,g=page(D3,'c5',[{'r':'a','t':'[[ZM_OP]]開場'}]);c.wait_for_timeout(1500);ok(g.evaluate(ICON)=='','移除後不會自己裝回來');c.close()
    b.close()
ok(not errs,'沒有程式錯誤',errs[:3]);print('失敗',bad)
