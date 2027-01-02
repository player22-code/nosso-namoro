"""Browser regression checks using synthetic users only (no real backend)."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:8765/"
MOCK = Path("tests/ux-mock.js").read_text()
OUT = Path(os.getenv("NH_SCREENSHOTS", "/tmp/nh-design-screenshots"))
OUT.mkdir(parents=True, exist_ok=True)

def assert_inside(page, selector, width):
    bad = page.locator(selector).evaluate_all(
        "(nodes,w)=>nodes.filter(n=>{const r=n.getBoundingClientRect();return r.width>0&&(r.left < -2||r.right>w+2)}).map(n=>[n.id,n.className,n.getBoundingClientRect().toJSON()])", width
    )
    assert not bad, (selector, bad)

with sync_playwright() as p:
    launch = dict(args=["--no-sandbox", "--disable-dev-shm-usage"])
    if os.getenv("CHROMIUM_PATH"):
        launch["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = p.chromium.launch(**launch)
    # A restored session must never show the onboarding modal, even when slow.
    for mode in ['casal','solo','guest','new']:
        ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
        boot=ctx.new_page()
        fx=MOCK.replace('getSession:async()=>({data:', 'getSession:async()=> (await new Promise(r=>setTimeout(r,220)),{data:')
        if mode=='solo':
            fx=fx.replace("modo:'casal'","modo:'solo',solo_story_id:'example-solo'")
        if mode=='guest':
            fx=fx.replace("session:{user:{id:uid,email:'test@example.invalid'},access_token:'test-token'}","session:null")
        if mode=='new':
            fx=fx.replace("modo:'casal'","modo:null").replace("minhas_historias:[{","minhas_historias:[],ignored:[{")
        boot.add_init_script(fx)
        boot.route('https://**/*',lambda r:r.fulfill(status=204,body=''))
        boot.add_init_script("""window.flashes=[];
        function sample(){
          if(!document.body)return requestAnimationFrame(sample);
          if(document.documentElement.hasAttribute('data-starting')){
            if(getComputedStyle(document.body).opacity!=='0')flashes.push('visible');
            if(document.getElementById('janela-configuracoes')?.hidden===false)flashes.push('settings');
            requestAnimationFrame(sample)
          }
        }requestAnimationFrame(sample)""")
        boot.goto(BASE,wait_until='domcontentloaded')
        boot.wait_for_function("!document.documentElement.hasAttribute('data-starting')",timeout=8000)
        assert boot.locator('#login-painel').is_visible()==(mode=='guest'),mode
        assert boot.locator('#janela-configuracoes').is_visible()==(mode=='new'),mode
        if mode in ('casal','solo'):
            assert not boot.evaluate('flashes'),mode
            assert boot.locator('#historia-painel').is_visible(),mode
        ctx.close()
        print('PASS startup',mode,flush=True)
    for width, height, reduce in [(320, 800, False), (390, 844, False), (430, 920, True), (1366, 900, False)]:
        mobile = width < 600
        context = browser.new_context(
            viewport={"width":width,"height":height}, screen={"width":width,"height":height},
            is_mobile=mobile, has_touch=mobile, device_scale_factor=1,
            reduced_motion="reduce" if reduce else "no-preference",
            user_agent="Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36" if mobile else None,
            service_workers="block",
        )
        page = context.new_page()
        fixture=MOCK
        if width==430:
            fixture=MOCK.replace("function Q(table)", "photoRows.push(...[3,4].map(i=>({...photoRows[0],id:'f'+i,file_path:'test-story/f'+i})));function Q(table)")
        page.add_init_script(fixture)
        page.route("https://**/*", lambda r:r.fulfill(status=204,body=""))
        page.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js", lambda r:r.fulfill(status=200,content_type="application/javascript",body=fixture))
        errors=[]
        page.on("pageerror", lambda e:(errors.append(str(e)),print("PAGEERROR",str(e),flush=True)))
        page.goto(BASE, wait_until="domcontentloaded")
        try:
            page.wait_for_function("window.nhUX && document.body.classList.contains('nh-clean-active')", timeout=15000)
        except Exception:
            print("BOOT DIAGNOSTIC",page.evaluate("""()=>({url:location.pathname,title:document.title,ready:document.readyState,body:document.body.className,mock:typeof window.mockRows,supabase:typeof window.supabase,ux:typeof window.nhUX,core:typeof window.nhQuality,login:document.getElementById('mensagem-login')?.textContent,notice:document.getElementById('aviso-global')?.textContent,story:typeof historiaAtual !== 'undefined' ? historiaAtual?.historia_id : null,mode:typeof modoAtual !== 'undefined' ? modoAtual:null,privateVisible:document.getElementById('conteudo-privado')?.style.display})"""),flush=True)
            page.screenshot(path=str(OUT/f"boot-failure-{width}.png"))
            raise
        page.locator("#nh-home-preview").wait_for(state="visible")
        page.wait_for_timeout(600)
        page.evaluate("window.__nhDesignStay = 'same document'")
        assert page.locator("#nh-home-preview .nh-hp-card").count() == 8
        assert page.evaluate("Boolean(document.querySelector('.nh-clean-hero').nextElementSibling.matches('#nh-home-preview'))")
        columns = page.locator("#nh-home-preview .nh-hp-card").evaluate_all("(a)=>new Set(a.map(n=>Math.round(n.getBoundingClientRect().left))).size")
        assert columns == (2 if mobile else 4), (width, columns)
        assert_inside(page, "#nh-clean-nav,.nh-clean-hero,#nh-home-preview,.nh-hp-card,.nh-clean-timeline", width)
        # No unnecessary per-digit DOM elements, or continuous animation.
        assert page.locator("#nh-clean-seconds").evaluate("(n)=>n.children.length===0&&!n.getAnimations().length")
        page.screenshot(path=str(OUT/f"home-{width}.png"), full_page=False)
        assert not page.locator("#modo-seletor").is_visible()
        page.locator("#nh-photo-next").click()
        total=4 if width==430 else 2
        assert page.locator("#nh-photo-count").inner_text()==f"2 / {total}"
        page.locator("#nh-photo-back").click()
        assert page.locator("#nh-photo-count").inner_text()==f"1 / {total}"
        if width==430:
            page.locator("#nh-photo-back").click()
            assert page.locator("#nh-photo-count").inner_text()=="4 / 4"
            page.locator("#nh-photo-next").click()
        if mobile:
            assert_inside(page, "#nh-dock button:visible", width)
            assert page.locator("#nh-dock button:visible").evaluate_all("""buttons=>buttons.length===3&&buttons.every(b=>{
              const r=b.getBoundingClientRect();
              return r.width>=44 && r.height>=44 && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
            })""")
        if width==390:
            page.locator("#nh-dock [data-nh-go=pet]").click()
            page.locator("#mascote-juntos").wait_for()
            page.wait_for_timeout(500)
            page.screenshot(path=str(OUT/"pet.png"))
            page.locator("#nh-dock [data-nh-go=galeria]").click()
            page.locator("#galeria .item-foto").first.wait_for()
            page.locator(".nh-ux-gallery-controls select").select_option("new")
            page.locator(".nh-ux-gallery-controls button").wait_for()
            page.screenshot(path=str(OUT/"gallery.png"))
            page.locator(".nh-ux-gallery-controls button").click()
            assert page.locator(".nh-ux-gallery-controls select").input_value()=="old"
            page.locator("#nh-dock [data-nh-go=inicio]").click()
            page.locator(".nh-hp-plan").click()
            page.locator("#nh-planner-title").wait_for()
            page.wait_for_timeout(320)
            page.screenshot(path=str(OUT/"planner.png"))
            page.get_by_role("button",name="Fechar planejamento").click()
            page.locator("#nh-clean-more summary").click()
            page.locator('#nh-clean-more [data-nh-go=modo]').click()
            page.locator("#modo-seletor").wait_for()
            page.locator(".nh-dismiss-mode").click()
            assert not page.locator("#modo-seletor").is_visible()
            page.locator("#nh-dock [data-nh-go=inicio]").click()
        page.locator("#nh-home-preview").scroll_into_view_if_needed()
        page.screenshot(path=str(OUT/f"previews-{width}.png"))
        # Both floating controls stay in the viewport and retain their actions.
        for selector in ["#abrir-chat","#nh-floating-theme-switch"]:
            control=page.locator(selector)
            assert control.is_visible(), selector
            box=control.bounding_box()
            assert box and box["y"]+box["height"]<=height+2 and box["y"]>=0, (selector, box)
        if mobile:
            menu = page.locator("#nh-clean-more summary")
            menu.click()
            page.locator(".nh-polish-menu-pages").wait_for(state="visible")
            assert_inside(page, "#nh-clean-more .nh-clean-menu", width)
            page.screenshot(path=str(OUT/f"menu-{width}.png"))
            page.locator(".nh-polish-menu-pages").get_by_role("button",name="Galeria",exact=True).click()
            page.locator("#galeria .item-foto").first.wait_for(state="visible")
            assert not page.locator("#nh-clean-more").evaluate("(n)=>n.open")
            page.locator("#nh-clean-more summary").click()
            page.locator(".nh-polish-menu-pages").get_by_role("button",name="Início",exact=True).click()
            page.locator("#nh-home-preview").wait_for(state="visible")
        # Search can scroll without losing its own input. Opening it does not
        # restart any application state or animate the frequently used dialog.
        page.evaluate("window.nhUX.search()")
        search=page.get_by_role("searchbox",name="Buscar no site")
        search.wait_for()
        assert page.locator(".nh-ux-search-dialog").evaluate("(n)=>getComputedStyle(n).animationName==='none'")
        assert page.locator(".nh-ux-search-results").evaluate("(n)=>['auto','scroll'].includes(getComputedStyle(n).overflowY)")
        page.screenshot(path=str(OUT/f"search-{width}.png"))
        search.fill("chat")
        page.get_by_role("button",name="Chat Mensagens e chamadas").click()
        chat=page.locator("#janela-chat")
        chat.wait_for(state="visible")
        assert page.locator("#chat-ligar").is_visible() and page.locator("#chat-video").is_visible()
        page.wait_for_timeout(320)
        assert page.locator("#chat-ligar").bounding_box()["width"] >= 39, page.locator("#chat-ligar").evaluate("(n)=>({box:n.getBoundingClientRect().toJSON(), width:getComputedStyle(n).width, zoom:getComputedStyle(n).zoom, chatClass:n.closest('#janela-chat').className})")
        assert not page.locator("#chat-texto-enviar").is_disabled()
        page.screenshot(path=str(OUT/f"chat-{width}.png"))
        page.locator("#chat-fechar").click()
        chat.wait_for(state="hidden")
        assert page.evaluate("window.__nhDesignStay==='same document'")
        # Appearance toggle still works on the website, and never moves the launcher.
        theme=page.locator("#nh-floating-theme-switch")
        state=theme.get_attribute("aria-checked")
        theme.click()
        page.wait_for_function("(v)=>document.querySelector('#nh-floating-theme-switch').getAttribute('aria-checked')!==v",arg=state)
        assert_inside(page,"#abrir-chat,#nh-floating-theme-switch",width)
        page.screenshot(path=str(OUT/f"theme-{width}.png"))
        if width==390:
            page.locator(".nh-hp-plan").click()
            page.locator("#nh-planner-title").wait_for()
            page.wait_for_timeout(320)
            page.screenshot(path=str(OUT/"planner-dark.png"))
            page.get_by_role("button",name="Fechar planejamento").click()
        assert not errors, errors
        print(f"PASS {width}px: {columns} columns, no cropped section, search, chat, theme, reduced-motion={reduce}; same document",flush=True)
        context.close()
    browser.close()

# Also exercise media transport in the browser CI job.
if __name__ == "__main__":
    import runpy
    runpy.run_path("tests/test_call_browser.py", run_name="__main__")
    runpy.run_path("tests/test_circulos.py", run_name="__main__")
