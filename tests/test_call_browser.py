"""Two isolated page identities, real browser WebRTC and synthetic devices.
Shared localStorage substitutes for the two Supabase tables, with polling only.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

mock = Path("tests/ux-mock.js").read_text()
calls = """
Q.prototype.neq=function(k,v){this.filters.push(r=>r[k]!==v);return this};
const query=Q.prototype.then;
Q.prototype.then=function(ok,fail){
 if(!['voz_chamadas','voz_sinais'].includes(this.table))return query.call(this,ok,fail);
 return navigator.locks.request(this.table,()=>{
   const rows=JSON.parse(localStorage.getItem(this.table)||'[]');
   let found=rows.filter(row=>this.filters.every(f=>f(row)));
   if(this.method==='insert'){
     const row={id:crypto.randomUUID(),created_at:new Date().toISOString(),...this.value};
     rows.push(row);found=[row];
   }
   if(this.method==='update')found.forEach(row=>Object.assign(row,this.value));
   if(this.method!=='select')localStorage.setItem(this.table,JSON.stringify(rows));
   return {data:this.one?found[0]||null:found,error:null};
 }).then(ok,fail);
};
window.NH_ICE_SERVERS=[];
"""
mock = mock.replace("window.mockRows=", calls+"window.mockRows=")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
        args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
    context = browser.new_context(viewport={"width":390,"height":844},
        is_mobile=True, has_touch=True, service_workers="block")
    context.route("https://**/*",lambda r:r.fulfill(status=204,body=""))
    pages = [context.new_page(),context.new_page()]
    for page,uid in zip(pages,["test-user","ally"]):
        page.set_default_timeout(16000)
        page.on("pageerror",lambda e:print("Page error",e,flush=True))
        page.add_init_script(mock.replace("uid='test-user'",f"uid='{uid}'"))
        page.goto("http://127.0.0.1:8765/",wait_until="domcontentloaded")
        page.locator("#nh-home-preview").wait_for()
        page.evaluate("window.nhUX.search()")
        page.get_by_role("searchbox",name="Buscar no site").fill("chat")
        page.get_by_role("button",name="Chat Mensagens e chamadas").click()
    for mode,button in [("audio","ligar"),("video","video")]:
        caller,partner=pages
        try:
            caller.locator("#chat-"+button).click()
            partner.locator("#voz-atender").click()
            for page in pages:
                page.wait_for_function("""mode=>{
                  const el=document.querySelector('#voz-'+mode+'-remoto');
                  return vozPc?.connectionState==='connected' && el.srcObject &&
                    !el.paused && el.currentTime>0.25 && (mode==='audio'||el.videoWidth>0);
                }""",arg=mode)
                received=page.evaluate("""async mode=>{
                  const el=document.querySelector('#voz-'+mode+'-remoto');
                  if(!el.srcObject||el.paused||el.currentTime<=0||vozPc?.connectionState!=='connected')return false;
                  const stats=[...(await vozPc.getStats()).values()];
                  return (mode==='video'?['audio','video']:['audio']).every(kind=>
                    stats.some(s=>s.type==='inbound-rtp'&&s.kind===kind&&s.bytesReceived>0&&
                      (kind!=='video'||s.framesDecoded>0)));
                }""",arg=mode)
                assert received, f"Missing inbound RTP for {mode}"
                if mode=="audio":
                    assert page.locator("#voz-estado-central").inner_text()=="Conectados ♡"
                else:
                    assert page.locator("#voz-sem-video").is_hidden()
            caller.locator("#voz-microfone").click()
            assert caller.evaluate("!vozLocal.getAudioTracks()[0].enabled")
            caller.locator("#voz-encerrar").click()
            for page in pages:
                page.locator("#voz-tela").wait_for(state="hidden")
                assert page.evaluate("!vozLocal && !vozPc")
            print("PASS bidirectional media, mute and hangup:",mode,flush=True)
            pages.reverse()
        except Exception:
            for page in pages:
                print(page.evaluate("""()=>[document.querySelector('#voz-status').textContent,
                  vozPc?.connectionState,vozUltimaFalha,vozChamada?.status]"""),flush=True)
            raise
    browser.close()
