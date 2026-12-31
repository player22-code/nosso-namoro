"""Regression: an awake pet stays in front of furniture; sleeping uses the correct depth."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for name,width,height,phone in [('mobile',390,844,None),('small',320,720,None),('zoom',980,1900,390),('desktop',1366,920,None)]:
        page=browser.new_page(viewport={'width':width,'height':height},has_touch=name=='mobile')
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8766/poupy-v4/tests/test.html')
        if phone:
            page.add_style_tag(content="html.nh-phone-wide body{zoom:var(--nh-phone-scale);width:var(--nh-phone-width)!important;max-width:var(--nh-phone-width)!important;margin:0!important;overflow-x:clip;box-sizing:border-box}")
            page.evaluate("""phone=>{let h=document.documentElement;h.classList.add('nh-phone-device','nh-phone-wide','nh-mobile-ux');h.style.setProperty('--nh-phone-width',phone+'px');h.style.setProperty('--nh-phone-scale',innerWidth/phone);h.style.setProperty('--nh-phone-height',Math.floor(innerHeight/(innerWidth/phone))+'px')}""",phone)
        page.wait_for_function("document.querySelector('#p4-coins').textContent==='120'")
        page.evaluate("mock.level=1;mock.outfit='none'")
        page.locator('.p4-rooms [data-room=bedroom]').click()
        # Test the actual awake state with the fixture layers and stage bounds.
        page.wait_for_timeout(1000)
        assert page.locator('.p4-petwrap').get_attribute('data-pose')=='floor'
        assert page.evaluate("Number(getComputedStyle(document.querySelector('.p4-fixtures')).zIndex)<Number(getComputedStyle(document.querySelector('.p4-petwrap')).zIndex)")
        assert page.evaluate("""()=>{const p=document.querySelector('.p4-petwrap').getBoundingClientRect(),b=document.querySelector('.p4-bed').getBoundingClientRect();return p.top+p.height*.5>b.top+b.height*.5}""")
        assert page.locator('.p4-rooms [data-room=bedroom]').evaluate("n=>getComputedStyle(n).webkitTapHighlightColor==='rgba(0, 0, 0, 0)'")
        page.locator('.p4-stage').screenshot(path=f'/tmp/p4-awake-{name}.png')
        page.get_by_role('button',name='Dormir na cama',exact=True).click()
        page.wait_for_function("mock.sleeping===true && document.querySelector('.p4-petwrap').dataset.pose==='bed'")
        page.wait_for_timeout(1000)
        assert page.locator('.p4-stage').get_attribute('data-relax')=='sleeping'
        assert page.evaluate("Number(getComputedStyle(document.querySelector('.p4-fixtures')).zIndex)>Number(getComputedStyle(document.querySelector('.p4-petwrap')).zIndex)")
        assert page.evaluate("""()=>{const p=document.querySelector('.p4-petwrap').getBoundingClientRect(),b=document.querySelector('.p4-bed').getBoundingClientRect();return p.x+p.width/2>=b.x&&p.x+p.width/2<=b.right&&Math.abs(p.y+p.height/2-b.y-b.height/2)<5}""")
        page.locator('.p4-stage').screenshot(path=f'/tmp/p4-sleep-depth-{name}.png')
        page.get_by_role('button',name='Acordar na cama',exact=True).click()
        page.wait_for_function("mock.sleeping===false && document.querySelector('.p4-stage').dataset.activity===''")
        page.locator('.p4-rooms [data-room=bathroom]').click()
        assert page.evaluate("Number(getComputedStyle(document.querySelector('.p4-fixtures')).zIndex)<Number(getComputedStyle(document.querySelector('.p4-petwrap')).zIndex)")
        page.get_by_role('button',name='Entrar na banheira',exact=True).click()
        page.wait_for_function("mock.clean===100 && document.querySelector('.p4-petwrap').dataset.pose==='tub'")
        assert page.evaluate("Number(getComputedStyle(document.querySelector('.p4-fixtures')).zIndex)>Number(getComputedStyle(document.querySelector('.p4-petwrap')).zIndex)")
        page.locator('.p4-stage').screenshot(path=f'/tmp/p4-bath-depth-{name}.png')
        page.wait_for_function("document.querySelector('.p4-stage').dataset.activity===''")
        assert page.evaluate("Number(getComputedStyle(document.querySelector('.p4-fixtures')).zIndex)<Number(getComputedStyle(document.querySelector('.p4-petwrap')).zIndex)")
        assert not errors,errors
        print(name,'PASS: awake, pillow, sleep/wake, bath, depth and tap highlight',flush=True)
        page.close()
    browser.close()
