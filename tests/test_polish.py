import os, tempfile, zipfile
from playwright.sync_api import sync_playwright
MOCK=open('tests/ux-mock.js').read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (320,390,1366):
        c=b.new_context(viewport={'width':width,'height':840},is_mobile=width<600,has_touch=width<600,accept_downloads=True)
        page=c.new_page()
        page.route('https://**/*',lambda route:route.fulfill(status=204,body=''))
        page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js**',lambda route:route.fulfill(status=200,content_type='application/javascript',body=MOCK))
        errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto('http://127.0.0.1:8765/',wait_until='domcontentloaded')
        page.wait_for_function("window.nhUX && document.body.classList.contains('nh-clean-active')",timeout=15000)
        page.wait_for_timeout(500)
        if width<600:
            assert page.locator('#nh-clean-nav nav button[data-nh-go=galeria]').is_visible()==False
            assert page.locator('#nh-work-tabs').is_visible()==False
            menu=page.locator('#nh-clean-more summary');menu.click()
            group=page.locator('.nh-polish-menu-pages')
            group.wait_for(state='visible')
            box=group.bounding_box();assert box['x']>=-3 and box['x']+box['width']<=width+3,box
            page.screenshot(path=f'/tmp/nh-polish-menu-{width}.png')
            group.get_by_role('button',name='Galeria').click()
            assert not page.locator('#nh-clean-more').evaluate('(n)=>n.open')
        else:
            assert page.locator('#nh-clean-nav nav button[data-nh-go=galeria]').is_visible()
            page.locator('#nh-clean-nav nav button[data-nh-go=galeria]').click()
        page.locator('#galeria .item-foto').first.wait_for()
        page.get_by_role('button',name='Selecionar fotos').click()
        page.get_by_role('button',name='Selecionar visíveis').click()
        assert page.get_by_text('2 selecionadas',exact=True).is_visible()
        assert page.locator('#galeria .nh-polish-selected').count()==2
        with page.expect_download() as info:page.get_by_role('button',name='Baixar ZIP').click()
        d=info.value
        with zipfile.ZipFile(d.path()) as z:
            assert len(z.namelist())==2 and z.testzip() is None
        page.get_by_role('button',name='Limpar',exact=True).click()
        assert page.get_by_role('button',name='Baixar ZIP').is_disabled()
        page.get_by_role('button',name='Concluir seleção').click()
        c.set_offline(True);page.get_by_text('Sem internet. Seus rascunhos continuam nesta aba.').wait_for()
        c.set_offline(False);page.get_by_text('Conexão de internet restabelecida').wait_for()
        assert not errors,errors
        print(f'PASS {width}: menu, seleção, ZIP íntegro, estado offline/online, sem erros',flush=True)
        c.close()
    b.close()
