"""Authenticated site fixture: the UI is exercised without real private data."""
import os
from playwright.sync_api import sync_playwright
MOCK=open('tests/ux-mock.js').read()
BASE='http://127.0.0.1:8765/'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in [320,360,390,430,1366]:
        mobile=width<600
        context=browser.new_context(viewport={'width':width,'height':820},screen={'width':width,'height':820},is_mobile=mobile,has_touch=mobile,device_scale_factor=1,user_agent='Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36' if mobile else None)
        page=context.new_page()
        page.add_init_script(MOCK)
        page.route('https://**/*',lambda route:route.fulfill(status=204,body=''))
        page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js',lambda route:route.fulfill(status=200,content_type='application/javascript',body=MOCK))
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(BASE,wait_until='domcontentloaded')
        page.wait_for_function("window.nhUX && document.body.classList.contains('nh-clean-active')")
        page.locator('#nh-home-preview').wait_for(state='visible')
        page.wait_for_timeout(350)
        cards=page.locator('#nh-home-preview .nh-hp-card')
        assert cards.count()==8
        assert cards.locator('.nh-ui-icon').count()==8
        assert page.evaluate("async()=>{const im=new Image();im.src='nh-section-icons.webp';await im.decode();return im.naturalWidth===768}")
        collisions=cards.evaluate_all("""cards=>cards.flatMap(c=>{const box=c.getBoundingClientRect();return [...c.querySelectorAll('.nh-hp-label,.nh-hp-cardhead,.nh-hp-footer,.nh-hp-game-chip,.nh-hp-photo-caption')].filter(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.height>0&&(r.left<box.left-1||r.right>box.right+1||r.bottom>box.bottom+1||r.top<box.top-1)}).map(n=>[c.className,n.textContent])})""")
        assert not collisions,collisions
        if mobile:
            cols=page.locator("#nh-home-preview .nh-hp-card:visible").evaluate_all("(a)=>[...new Set(a.map(x=>Math.round(x.getBoundingClientRect().left)))].length")
            assert cols==2,cols
        cinema=page.locator('#nh-hp-cinema-text')
        assert cinema.evaluate("(n)=>getComputedStyle(n).color")== 'rgb(255, 242, 232)'
        page.locator('#nh-home-preview').scroll_into_view_if_needed()
        page.screenshot(path=f'/tmp/nh-icons-home-{width}.png')
        page.locator('.nh-ux-search-trigger').click()
        page.locator('.nh-ux-search-dialog').wait_for(state='visible')
        page.wait_for_timeout(450)
        rows=page.locator('.nh-ux-search-results .nh-ux-result')
        assert rows.count()==16,rows.count()
        assert rows.locator('.nh-ui-icon').count()==16
        positions=rows.locator('.nh-ui-icon').evaluate_all("a=>a.map(x=>getComputedStyle(x).backgroundPosition)")
        assert len(set(positions))==16,positions
        overlaps=rows.evaluate_all("""rows=>rows.flatMap(b=>{const box=b.getBoundingClientRect(),title=b.querySelector('strong').getBoundingClientRect(),sub=b.querySelector('small').getBoundingClientRect(),icon=b.querySelector('.nh-ui-icon').getBoundingClientRect();return sub.bottom>box.bottom-1 || title.top<box.top || sub.top<title.bottom-1 || title.left<icon.right-1 || sub.right>box.right ? [b.innerText] : []})""")
        assert not overlaps,overlaps
        page.screenshot(path=f'/tmp/nh-icons-search-{width}.png')
        page.get_by_role('button',name='Fechar',exact=True).last.click()
        page.wait_for_timeout(300)
        assert page.locator('#girininho-modal,#nh-jogar-girinnho').count()==0
        assert page.evaluate("typeof window.abrirGirininhoSecreto")=='undefined'
        assert not errors,errors
        print(f'PASS {width}px: 8 cards, 16 unique icons, text contained, game removed, no JS errors',flush=True)
        context.close()
    browser.close()
