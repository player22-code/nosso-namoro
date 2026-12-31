"""Regression for the Android/WebView desktop-width viewport and CSS zoom bug.
From the repository root: python -m http.server 8765
Then CHROMIUM_PATH=/path/to/chromium python poupy-v4/tests/test_zoom.py
"""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, height, phone in [(980, 1900, 390), (980, 1900, 360), (1024, 2200, 320)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto("http://127.0.0.1:8765/poupy-v4/tests/test.html")
        page.add_style_tag(content="html.nh-phone-wide body{zoom:var(--nh-phone-scale);width:var(--nh-phone-width)!important;max-width:var(--nh-phone-width)!important;margin:0!important;overflow-x:clip;box-sizing:border-box}")
        page.evaluate("""phone => {
            const html = document.documentElement;
            html.classList.add('nh-phone-device','nh-phone-wide','nh-mobile-ux');
            html.style.setProperty('--nh-phone-width', phone+'px');
            html.style.setProperty('--nh-phone-scale', String(innerWidth/phone));
            html.style.setProperty('--nh-phone-height', Math.floor(innerHeight/(innerWidth/phone))+'px');
        }""", phone)
        page.wait_for_function("document.querySelector('#p4-coins').textContent==='120'")
        assert page.evaluate("""() => {
            const card=document.querySelector('.p4').getBoundingClientRect();
            const world=document.querySelector('.p4-world').getBoundingClientRect();
            const needs=document.querySelector('.p4-needs').getBoundingClientRect();
            const tabs=[...document.querySelectorAll('.p4-rooms button')];
            return world.width>=card.width*.86 &&
                needs.top>=world.bottom-2 &&
                document.querySelector('.p4-stage').offsetWidth>=200 &&
                tabs.every(b=>b.scrollWidth<=b.offsetWidth+1) &&
                document.documentElement.scrollWidth<=innerWidth;
        }"""), f"Squeezed game at virtual size {width}px and device {phone}px"
        page.get_by_role("button",name="Cozinha",exact=False).click()
        page.get_by_role("button",name="Comprar comida",exact=False).click()
        box=page.locator(".p4-dialog").bounding_box()
        assert box["x"]>=-1 and box["x"]+box["width"]<=width+1 and box["y"]>=-1 and box["y"]+box["height"]<=height+1, box
        page.get_by_role("button",name="Fechar",exact=True).click()
        page.locator("[data-food=apple]").click()
        page.wait_for_function("document.querySelector('[data-need=hunger] b').textContent==='78%'")
        assert not errors, errors
        print(f"OK virtual {width}px, phone {phone}px: full-width world, usable tabs, modal, feeding")
        page.close()
    browser.close()
