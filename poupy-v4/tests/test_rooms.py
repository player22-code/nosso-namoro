"""Test local room actions, actual pointer gestures, sleep and bath layers."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for name,width,height,phone in [('mobile',390,844,None),('small',320,720,None),('zoom',980,1900,390),('desktop',1366,920,None)]:
        page=browser.new_page(viewport={'width':width,'height':height},has_touch=name=='mobile')
        errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto('http://127.0.0.1:8765/poupy-v4/tests/test.html')
        if phone:
            page.add_style_tag(content="html.nh-phone-wide body{zoom:var(--nh-phone-scale);width:var(--nh-phone-width)!important;max-width:var(--nh-phone-width)!important;margin:0!important;overflow-x:clip;box-sizing:border-box}")
            page.evaluate("""phone=>{let h=document.documentElement;h.classList.add('nh-phone-device','nh-phone-wide','nh-mobile-ux');h.style.setProperty('--nh-phone-width',phone+'px');h.style.setProperty('--nh-phone-scale',innerWidth/phone);h.style.setProperty('--nh-phone-height',Math.floor(innerHeight/(innerWidth/phone))+'px')}""",phone)
        page.wait_for_function("document.querySelector('#p4-coins').textContent==='120'")
        def room(label):page.get_by_role('button',name=label,exact=False).filter(has=page.locator('xpath=.')).first.click()
        def go(key):page.locator('.p4-rooms [data-room='+key+']').click()
        def visible_actions():return page.locator('.p4-actions button:visible').evaluate_all("(els)=>els.map(n=>n.dataset.action)")
        assert visible_actions()==['pet','toy'],visible_actions()
        go('kitchen')
        assert visible_actions()==['food'],visible_actions()
        assert page.locator('.p4-table').is_visible() and page.locator('[data-food=apple]').is_visible()
        page.wait_for_timeout(250)
        page.screenshot(path=f'/tmp/p4-kitchen-{name}.png',full_page=True)
        # Tap on a food: no dialog, atomic consumption.
        if name=='mobile':page.locator('[data-food=apple]').tap()
        else:page.locator('[data-food=apple]').click()
        page.wait_for_function("mock.inventory.apple===2 && mock.hunger===78")
        assert not page.locator('.p4-dialog').is_visible()
        assert page.locator('.p4-stage').get_attribute('data-activity')=='feed'
        page.wait_for_timeout(700)
        page.screenshot(path=f'/tmp/p4-eating-{name}.png',full_page=False)
        page.wait_for_function("document.querySelector('.p4-stage').dataset.activity===''")
        # Drag from food to the pet. A wrong drop must not consume food.
        a=page.locator('[data-food=apple]');a.scroll_into_view_if_needed()
        ar=a.bounding_box();pr=page.locator('.p4-pet').bounding_box();sx,sy=ar['x']+ar['width']/2,ar['y']+ar['height']/2
        page.mouse.move(sx,sy);page.mouse.down();page.mouse.move(pr['x']+pr['width']/2,pr['y']+pr['height']*.55,steps=12);page.mouse.up()
        page.wait_for_function("mock.inventory.apple===1 && mock.hunger===96")
        page.wait_for_function("document.querySelector('.p4-stage').dataset.activity===''")
        go('bedroom')
        assert visible_actions()==['sleep'],visible_actions()
        page.get_by_role('button',name='Dormir na cama',exact=True).click()
        page.wait_for_function("mock.sleeping===true && document.querySelector('.p4-petwrap').dataset.pose==='bed'")
        page.wait_for_timeout(800)
        assert page.locator('.p4-stage').get_attribute('data-relax')=='sleeping'
        assert page.locator('.p4-bed-quilt').is_visible()
        page.screenshot(path=f'/tmp/p4-bed-{name}.png',full_page=True)
        go('kitchen')
        assert page.locator('.p4-away').is_visible() and not page.locator('.p4-petwrap').is_visible()
        assert page.locator('[data-food=apple]').is_disabled()
        page.get_by_role('button',name='Ir ao quarto',exact=True).click()
        page.get_by_role('button',name='Acordar na cama',exact=True).click()
        page.wait_for_function("mock.sleeping===false && document.querySelector('.p4-stage').dataset.activity===''")
        go('bathroom')
        assert visible_actions()==['bath'],visible_actions()
        page.get_by_role('button',name='Entrar na banheira',exact=True).click()
        page.wait_for_function("mock.clean===100 && document.querySelector('.p4-petwrap').dataset.pose==='tub'")
        page.wait_for_timeout(500)
        page.screenshot(path=f'/tmp/p4-bath-{name}.png',full_page=True)
        assert page.locator('.p4-stage').get_attribute('data-relax')=='bathing'
        go('garden')
        assert visible_actions()==['garden'],visible_actions()
        assert not page.locator('.p4-bath-front').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
        assert not errors,(name,errors)
        print(name,'OK: click feeding, drag feeding, one room per action, sleep on bed, wake, wash, no JS errors',flush=True)
        page.close()
    browser.close()
