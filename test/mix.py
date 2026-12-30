"""python3 test/mix.py：換對話不能混檔。甲、乙兩局來回切換，比對切換前後的存檔"""
import os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ui.py')).read()
exec(src[:src.index("with sync_playwright")].replace('os.path.abspath(__file__)',repr(os.path.abspath(__file__))).replace('8791','8795'))
OPEN=[{'r':'a','t':'[[ZM_OP]]三月初七，子時。'}]
def play(pg,f,sect,k):
    f.wait_for_selector('#found:not([hidden])');f.fill('#fName','林遠舟');f.fill('#fSect',sect);f.click('[data-a=found]');idle(pg,f)
    for _ in range(k):pas(pg,f)
def get(f,c):return f.evaluate("c=>ZMStore.get('s:r1:'+c)",c)
def core(v):return v and {k:v[k] for k in('aid','n','s','notes','log','snaps')}
def own(m):return '甲門' if '甲門' in m else '乙門' if '乙門' in m else ''
with sync_playwright() as p:
    b=p.chromium.launch()
    def sw(l,c):pg.evaluate("([l,c])=>{if(l){LIST=l;rend()}if(c!==null)window.__zmConv=c}",[l,c])
    def native(t):pg.fill('textarea',t);pg.evaluate("document.querySelector('[data-lt=send]').click()")
    def same(c,old,m):ok(core(get(f,c))==core(old),m,[(k,str((core(get(f,c))or{}).get(k))[:400],str((old or{}).get(k))[:400]) for k in('aid','n','s','notes','log','snaps') if (get(f,c)or{}).get(k)!=(old or{}).get(k)])
    sent=lambda:pg.evaluate('SENT.length');lastm=lambda:pg.evaluate('SENT[SENT.length-1]')
    cx=b.new_context();pg,f=page(cx,'cA',OPEN);play(pg,f,'甲門',2);LA=pg.evaluate('LIST');sw(OPEN,'cB');pg.wait_for_timeout(4500);play(pg,f,'乙門',1);LB=pg.evaluate('LIST')
    sw(LA,'cA');pg.wait_for_timeout(5000);f.select_option('[data-job=me]','h');pg.wait_for_timeout(500);A=get(f,'cA');B=get(f,'cB');ok(own(str(A))=='甲門'and own(str(B))=='乙門','兩局各自開好')
    def back():
        sw(LA,'cA');pg.wait_for_timeout(5500);f.is_visible('#modal')and f.click('[data-a=x]')
    sw(LB,'cB');pg.wait_for_timeout(4500);same('cA',A,'0 乾淨切換：甲不變');back();same('cB',B,'0 乾淨切換：乙不變');same('cA',A,'0 切回來：甲不變')
    sw(OPEN,'cC');pg.wait_for_timeout(5000);native('你好');ok(own(lastm())=='','1 新對話用聊天框說話，不帶甲局');pg.wait_for_timeout(4500);ok(get(f,'cC')is None,'1 新對話沒有被寫入甲局');back();same('cA',A,'1 甲不變')
    for i,t in enumerate((300,1400)):
        sw(LB,'cB');pg.wait_for_timeout(t);native('乙局的話');ok(own(lastm())!='甲門','2 剛換到乙就用聊天框說話（%d ms）：不帶甲局'%t);pg.wait_for_timeout(6500);same('cA',A,'2 甲不變');ok(own(str(get(f,'cB')))=='乙門','2 乙還是乙');back()
    B=get(f,'cB');sw(LB,'cB');pg.wait_for_timeout(5500);back();B=get(f,'cB')
    n=sent();sw(LB,'cB');pg.wait_for_timeout(300);f.click('[data-a=pass]')
    if f.is_visible('[data-a=dopass]'):f.click('[data-a=dopass]')
    pg.wait_for_timeout(800);ok(sent()==n or own(lastm())!='甲門','3 剛換到乙就按過旬：不送甲局');pg.wait_for_timeout(6500);same('cA',A,'3 甲不變');same('cB',B,'3 乙不變');back()
    sw(LB,None);pg.wait_for_timeout(4000);same('cA',A,'4 訊息先換：甲不變');n=sent();f.click('[data-a=pass]');pg.wait_for_timeout(300);ok(not f.is_visible('[data-a=dopass]'),'4 等待中不能過旬');sw(None,'cB');pg.wait_for_timeout(4500);same('cB',B,'4 編號到了：乙不變');ok(f.inner_text('#sect')=='乙門','4 畫面換成乙');back();same('cA',A,'4 回甲：甲不變')
    sw(None,'cB');pg.wait_for_timeout(4500);same('cB',B,'5 編號先換：乙不變');native('嗨');ok(own(lastm())!='甲門','5 這時說話不帶甲局');pg.wait_for_timeout(900);sw(LB,None);pg.wait_for_timeout(5000);same('cB',B,'5 訊息到了：乙不變');back();same('cA',A,'5 甲不變')
    sw(None,'');pg.wait_for_timeout(4500);sw(None,'cA');pg.wait_for_timeout(4500);same('cA',A,'6 編號短暫讀不到：甲不變')
    sw(LB,'');pg.wait_for_timeout(4500);sw(None,'cB');pg.wait_for_timeout(4500);same('cA',A,'7 中間讀不到編號：甲不變');same('cB',B,'7 乙不變');back()
    # 訊息晚到不能問「只剩開場白」；真的清空還是要問
    sw(OPEN,'cA');pg.wait_for_timeout(3500);ok(not f.is_visible('[data-a=keep]'),'8 訊息還沒到先不問');pg.wait_for_timeout(6000);ok(f.is_visible('[data-a=keep]'),'8 一直只有開場白才問');sw(LA,None);pg.wait_for_timeout(3500);ok(not f.is_visible('[data-a=keep]'),'8 訊息到了視窗自己關');same('cA',A,'8 甲不變')
    # 真的把甲的內容放進沒有存檔的新對話（平台複製對話）：等過之後照畫面接
    sw(LA,'cD');pg.wait_for_timeout(8000);ok(get(f,'cD')is None,'9 內容像別局：先等');pg.wait_for_timeout(13000);ok(own(str(get(f,'cD')))=='甲門','9 一直沒變就照對話接上');same('cA',A,'9 甲不變')
    sw(LB,'cB');pg.wait_for_timeout(5000);x=f.evaluate(G+'.t');pas(pg,f);ok(f.evaluate(G+'.t')==x+1 and own(lastm())=='乙門','10 切完照常玩')
    pg.fill('textarea','直接聊');pg.evaluate("document.querySelector('[data-lt=send]').click()");idle(pg,f);ok(own(lastm())=='乙門','10 聊天框照常帶狀態');b.close()
ok(not errs,'沒有程式錯誤',errs[:3]);print('失敗',bad)
