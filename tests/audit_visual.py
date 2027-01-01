from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json, re
OUT=Path('/tmp/nh-design-screenshots');OUT.mkdir(exist_ok=True)
MOCK=Path('tests/ux-mock.js').read_text()
TARGETS=[('home',None),('menu',None),('memorias','Memórias'),('galeria','Galeria'),('cartas','Cartas'),('arvore','Árvore do amor'),('pet','Nosso pet'),('jogos','Jogos'),('cinema','Cineminha'),('chat','Chat'),('playlist','Playlist'),('planner','Planejamento'),('datas','Datas especiais'),('perfil','Meu perfil'),('plano','Plano e armazenamento'),('convites','Convites')]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(390,844),(1366,900)]:
  mobile=w<600
  c=b.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':h},is_mobile=mobile,has_touch=mobile,device_scale_factor=1,user_agent='Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36' if mobile else None,service_workers='block')
  c.route('https://**/*',lambda r:r.fulfill(status=204,body=''))
  c.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body=MOCK))
  c.add_init_script(MOCK)
  for key,label in TARGETS:
   pg=c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
   try:
    pg.goto('http://127.0.0.1:8765/',wait_until='domcontentloaded')
    pg.wait_for_function("window.nhUX && document.body.classList.contains('nh-clean-active')",timeout=10000)
    pg.locator('#nh-home-preview').wait_for(state='visible',timeout=10000)
    pg.wait_for_timeout(350)
    if key=='menu':
     pg.locator('#nh-clean-more summary').click(timeout=3000)
    elif label:
     pg.locator('.nh-ux-search-trigger').click(timeout=3000)
     pg.locator('.nh-ux-search-results .nh-ux-result').filter(has=pg.get_by_text(label,exact=True)).first.click(timeout=3500)
    pg.wait_for_timeout(650)
    pg.screenshot(path=str(OUT/f'{w}-{key}.png'))
    if key not in ('menu','chat','planner','plano','convites','perfil','playlist'):
     pg.evaluate("window.scrollBy(0, Math.round(innerHeight*.75))")
     pg.wait_for_timeout(250)
     pg.screenshot(path=str(OUT/f'{w}-{key}-below.png'))
    info=pg.evaluate("""()=>({page:document.body.dataset.nhWorkspace,tab:document.body.dataset.aba,scroll:document.documentElement.scrollHeight,wide:document.documentElement.scrollWidth-innerWidth,dialog:[...document.querySelectorAll('dialog[open]')].map(n=>n.getAttribute('aria-label')||n.querySelector('h2')?.textContent),headings:[...document.querySelectorAll('h1,h2,h3')].filter(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0).map(n=>n.innerText.slice(0,90)).slice(0,20),visibleButtons:[...document.querySelectorAll('button')].filter(n=>{let r=n.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight}).length})""")
    print('AUDIT',w,key,json.dumps(info,ensure_ascii=False),'errors',errors,flush=True)
   except Exception as e:
    print('AUDIT ERROR',w,key,str(e)[:500],flush=True)
    pg.screenshot(path=str(OUT/f'{w}-{key}-error.png'))
   finally: pg.close()
  c.close()
 b.close()
