"""Synthetic group server for UI checks. Database permissions are tested in circulos.sql."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
OUT=Path(os.getenv("NH_SCREENSHOTS","/tmp/groups"))
OUT.mkdir(exist_ok=True,parents=True)
fixture=Path('tests/ux-mock.js').read_text().replace('window.supabase={',"""
const store=client.storage.from;
client.storage.from=name=>name!=='nh-circulos'?store(name):{
 ...store(name),upload:async(key,data)=>{window.voiceSample=data;return {error:null}},
 download:async key=>({data:window.voiceSample})
};
const baseRpc=client.rpc;
client.rpc=async (method,args)=>{
 if(method==='nh_uid'){
  const {op,p}=args;
  if(op==='me')return {data:{number:'1',invites:window.pendingUID?[{id:'demo',title:'Café',sender:'Bia',number:'2'}]:[],requests:{}}};
  if(op==='search')return {data:p.number==='2'?{name:'Bia',number:'2'}:{error:'Pessoa não encontrada.'}};
  if(op==='decline')window.pendingUID=false;
  window.lastUid={op,p};return {data:{}}
 }
 if(method!=='nh_circulos')return baseRpc(method,args);
 return navigator.locks.request('fixture-circles',()=>{
 const {op,p}=args,s=JSON.parse(localStorage.getItem('fixture')||'{"members":[],"posts":[],"signals":[],"rev":1}');
 const me=s.members.find(m=>m.id===uid);
 let data={};
 if(op==='create'||op==='join'){
  s.members.push({id:uid,nick:p.nick,role:op==='create'?'owner':'member',online:true,points:0,visits:0,decor:'rose',x:50,y:50});
  s.rev++;data={id:'sample'};
 }
 if(op==='invite')data={token:'a'.repeat(36)};
 if(op==='preview')data={title:'Turma do café'};
 if(op==='list')data=me?[{id:'sample',title:'Turma do café',count:s.members.length,last:s.posts.at(-1)?.body,sent:s.posts.at(-1)?.created,unread:s.posts.filter(x=>x.author!==uid&&x.created>(p.seen?.sample||'')).length}]:[];
 if(op==='read'&&window.failOnce){window.failOnce=false;return {data:null,error:{message:'Sem conexão'}}}
 if(op==='read')data={members:s.members,rev:s.rev,...(p.rev===s.rev?{}:{group:{id:'sample',title:'Turma do café',pet:'Pipoca',care:5,theme:'rosa'},posts:s.posts})};
 if(op==='post'){s.posts.push({id:crypto.randomUUID(),author:uid,nick:me.nick,created:new Date().toISOString(),kind:p.kind,body:p.text,reactions:{},votes:{},extra:{options:p.options,file:p.file,reply:p.target}});s.rev++}
 if(op==='call'){me.call=crypto.randomUUID();me.video=p.video;data={id:me.call}}
 if(op==='exit')me.call=null;
 if(op==='signal')s.signals.push({id:s.signals.length+1,src:p.session,dst:p.target,data:p.packet});
 if(op==='inbox')data={peers:s.members.filter(m=>m.call&&m.id!==uid).map(m=>({id:m.call,nick:m.nick,video:m.video})),packets:s.signals.filter(x=>x.id>p.after&&x.dst===p.session)};
 if(['create','join','post','call','exit','signal'].includes(op))localStorage.setItem('fixture',JSON.stringify(s));
 return {data,error:null}
 });
};
window.NH_ICE_SERVERS=[];
window.supabase={""")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required'])
    ctx=browser.new_context(service_workers='block',is_mobile=True,has_touch=True)
    ctx.route('https://**/*',lambda r:r.fulfill(status=204,body=''))
    pages=[];errors=[]
    for i,w in enumerate([390,320,430,1366]):
        page=ctx.new_page();pages.append(page)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(12000)
        page.set_viewport_size({'width':w,'height':844})
        mode_fixture=fixture.replace("modo:'casal'", "modo:'solo',solo_story_id:'test-solo'") if i==2 else fixture
        page.add_init_script(mode_fixture.replace("uid='test-user'",f"uid='participant{i}'"))
        page.goto('http://127.0.0.1:8765/',wait_until='domcontentloaded')
        if i==2:
            page.locator('#modo-btn-solo.ativo').wait_for(state='attached')
        else:
            page.locator('#nh-home-preview').wait_for()
        if i==0:
            page.evaluate('window.pendingUID=true')
            page.locator('#abrir-chat').click()
            page.locator('#uid-inbox').get_by_text('Meu ID · 1').wait_for()
            page.locator('#uid-inbox').get_by_text('Convite · Café',exact=False).click()
            page.get_by_role('button',name='Recusar convite').click()
            page.locator('#uid-inbox').get_by_text('Buscar por ID').click()
            page.get_by_placeholder('ID da pessoa').fill('2')
            page.locator('#cc-sheet').get_by_text('Buscar',exact=True).tap()
            page.locator('#cc-sheet').get_by_text('Bia · ID 2').wait_for()
            page.get_by_role('button',name='Enviar pedido de namoro').tap()
            assert page.evaluate("window.lastUid.op==='couple'&&window.lastUid.p.number==='2'")
            page.locator('#cc-sheet').get_by_text('Fechar',exact=True).click()
            page.locator('.im-thread').first.wait_for()
            thread=page.locator('.im-thread').first
            for action in ['Fixar conversa','Adicionar aos favoritos','Arquivar conversa']:
                thread.click(button='right')
                page.locator('#cc-sheet').get_by_text(action,exact=True).tap()
            assert not thread.is_visible()
            page.locator('.im-filters').get_by_text('Arquivadas').tap()
            thread.click(button='right')
            page.locator('#cc-sheet').get_by_text('Desarquivar conversa').tap()
            page.locator('.im-filters').get_by_text('Favoritas').tap()
            thread.wait_for()
            page.locator('#im-style').select_option('dark')
            page.locator('.im-thread').first.click()
            page.locator('#chat-texto-enviar').wait_for()
            page.wait_for_function('!!window.nhChat.scope()')
            page.locator('.nh-chat-message-menu').first.click()
            page.get_by_role('button',name='Favoritar mensagem',exact=True).tap()
            page.locator('.chat-linha.im-starred').wait_for()
            page.locator('#janela-chat .vn-mic').tap()
            page.locator('.vn-pause').wait_for()
            page.wait_for_timeout(1350)
            page.locator('.vn-pause').tap()
            page.screenshot(path=str(OUT/'voice-private.png'))
            page.locator('.vn-wave audio').evaluate('a=>a.play()')
            page.wait_for_function("document.querySelector('.vn-wave audio').currentTime>0.1")
            page.locator('.vn-resume').tap()
            page.wait_for_timeout(1150)
            page.evaluate('''()=>{window.oldSend=window.nhChat.sendMedia;window.nhChat.sendMedia=async d=>{
                const ctx=new AudioContext();
                window.voiceDuration=(await ctx.decodeAudioData(await d.blob.arrayBuffer())).duration;
                ctx.close()
            }}''')
            page.locator('.vn-send').tap()
            page.wait_for_function("window.voiceDuration>2")
            page.evaluate('()=>{window.nhChat.sendMedia=window.oldSend}')
            page.locator('#cc-strip button').click()
            page.locator('#im-style').select_option('light')
            page.get_by_role('button',name='+ Criar círculo',exact=True).click()
            page.get_by_placeholder('Nome do círculo').fill('Turma do café')
        else:
            page.locator('#cc-home:visible, #cc-solo:visible').first.click()
            page.get_by_role('button',name='Usar convite').click()
            page.get_by_placeholder('Código de convite').fill('a'*36)
            page.get_by_role('button',name='Ver convite').click()
        page.get_by_placeholder('Seu apelido').fill(['Ana','Bia','Carla','Davi'][i])
        page.locator('#cc-sheet .primary').click()
        page.locator('.cc-hero').wait_for()
        page.screenshot(path=str(OUT/f'circulo-{w}.png'))
        assert page.locator('.cc-main').evaluate('n=>n.scrollWidth<=n.clientWidth+2')
        if i==0:
            page.locator('#circulos>.cc-row>button').first.tap()
            page.evaluate("window.failOnce=true")
            page.locator('.im-thread[data-type=Grupos]').tap()
            page.get_by_role('button',name='Tentar novamente',exact=True).tap()
            page.get_by_text('Ainda não há mensagens').wait_for()
            page.locator('#circulos [title="Anexar"]').tap()
            page.locator('.vn-grid .vn-poll').wait_for()
            page.wait_for_function('''()=>{
                const items=[...document.querySelectorAll('.vn-grid button')],v=visualViewport;
                return items.length===4 && items.every(b=>{
                    const r=b.getBoundingClientRect();
                    return r.left>=v.offsetLeft-1 && r.right<=v.offsetLeft+v.width+1 &&
                      r.top>=v.offsetTop-1 && r.bottom<=v.offsetTop+v.height+1 && r.width>=44 && r.height>=44
                })
            }''')
            page.screenshot(path=str(OUT/'attachments.png'))
            page.get_by_role('button',name='Cancelar',exact=True).tap()
            for dx,dy in [(-100,0),(0,-80)]:
                rect=page.locator('#circulos .vn-mic').bounding_box()
                x,y=rect['x']+20,rect['y']+20
                page.mouse.move(x,y)
                page.mouse.down()
                page.locator('.vn-hint').wait_for()
                page.mouse.move(x+dx,y+dy,steps=6)
                page.mouse.up()
                if dy:
                    page.locator('.vn-pause').wait_for()
                    page.screenshot(path=str(OUT/'voice-group.png'))
                    page.locator('.vn-delete').tap()
                page.locator('#circulos .vn-mic').wait_for()
                assert not page.evaluate("JSON.parse(localStorage.fixture).posts.length")
            # Android desktop layout fallback, then pinch zoom and simulated keyboard.
            def check_fit(tag):
                page.wait_for_function("""()=>{
                  const v=visualViewport, d=document.querySelector('#circulos');
                  const fits=n=>{
                    const b=n.getBoundingClientRect();
                    return b.width>8 && b.height>8 && b.x>=v.offsetLeft-2 && b.y>=v.offsetTop-2 &&
                      b.right<=v.offsetLeft+v.width+2 && b.bottom<=v.offsetTop+v.height+2
                  };
                  return fits(d) && fits(d.querySelector('#cc-title')) && fits(d.querySelector('.cc-foot textarea')) &&
                    fits(d.querySelector('.cc-foot button.primary:not([hidden])')) && fits(d.querySelector('.cc-main .cc-box button'))
                }""",timeout=4000)
                page.screenshot(path=str(OUT/f'chat-fit-{tag}.png'))
            check_fit('empty')
            page.set_viewport_size({'width':780,'height':1528})
            page.evaluate("document.body.style.setProperty('zoom','2','important');window.dispatchEvent(new Event('resize'))")
            check_fit('wide')
            page.evaluate("document.body.style.removeProperty('zoom')")
            page.set_viewport_size({'width':390,'height':844})
            mobile=ctx.new_cdp_session(page)
            mobile.send('Emulation.setPageScaleFactor',{'pageScaleFactor':1.25})
            check_fit('pinch')
            mobile.send('Emulation.setPageScaleFactor',{'pageScaleFactor':1})
            page.set_viewport_size({'width':360,'height':410})
            page.get_by_placeholder('Mensagem para o grupo').fill('Teste')
            check_fit('keyboard')
            page.set_viewport_size({'width':390,'height':844})
            mobile.detach()
            page.locator('#circulos>.cc-row>button').first.tap()
            page.locator('.im-thread[data-type=Grupos]').tap()
            page.get_by_placeholder('Mensagem para o grupo').fill('Rascunho')
            page.locator('#cc-title').tap()
            page.locator('#im-info .im-add').tap()
            page.locator('#cc-sheet').get_by_text('Convidar por ID',exact=True).tap()
            page.get_by_placeholder('ID da pessoa').fill('2')
            page.locator('#cc-sheet').get_by_text('Buscar',exact=True).tap()
            page.locator('#cc-sheet').get_by_text('Convidar para o grupo',exact=True).tap()
            assert page.evaluate("window.lastUid.op==='invite'&&window.lastUid.p.room==='sample'&&window.lastUid.p.number==='2'")
            page.locator('#cc-sheet').get_by_text('Fechar',exact=True).click()
            page.locator('#im-info .im-add').tap()
            page.get_by_role('button',name='Convidar via link').tap()
            assert '#circulo=' in page.get_by_label('Link de convite',exact=True).input_value()
            page.locator('#cc-sheet').get_by_text('Fechar',exact=True).click()
            page.locator('#im-info').get_by_text('Mídias',exact=True).tap()
            page.get_by_text('Nenhuma foto ou vídeo ainda.').wait_for()
            page.locator('#im-info').get_by_text('Configurações',exact=True).tap()
            page.get_by_label('Voltar ao chat').tap()
            assert page.locator('.cc-foot textarea').input_value()=='Rascunho'
            page.get_by_text('Ainda não há mensagens').wait_for()
            page.get_by_role('button',name='Ver atividades do grupo').tap()
            page.locator('.cc-grid').wait_for()
            print('PASS empty inbox group, failed read and retry, empty chat and group hub')
            for tab in ['Chat','Álbum','Agenda','Enquetes','Gastos','Jogos','Vila','Cinema','Playlist','Pessoas','Ajustes','Início']:
                if not page.locator('.cc-nav').is_visible():page.get_by_label('Opções do grupo').click()
                page.locator('.cc-nav').get_by_role('button',name=tab,exact=True).click()
                if tab=='Chat':
                    page.get_by_placeholder('Mensagem para o grupo').fill('Olá, turma!')
                    page.locator('.cc-foot [aria-label=Enviar]').click()
                    page.locator('.cc-bubble').wait_for()
                if tab in ('Chat','Vila','Pessoas'):page.screenshot(path=str(OUT/f'group-{tab}.png'))
            assert not page.locator('#chat-mensagens').get_by_text('Olá, turma!').count()
        if i==1:
            page.locator('.cc-nav').get_by_role('button',name='Chat',exact=True).click()
            page.locator('.cc-bubble').get_by_text('Olá, turma!').wait_for()
            page.get_by_label('Opções do grupo').click()
            page.locator('.cc-nav').get_by_role('button',name='Início',exact=True).click()
        page.get_by_role('button',name='Com vídeo',exact=True).click()
        page.locator('.cc-live .danger').wait_for()
    for page in pages:
        page.wait_for_function("""()=>{const list=[...document.querySelectorAll('.cc-videos .cc-box video')];return list.length===3 && list.every(v=>v.videoWidth>0&&v.currentTime>0&&v.srcObject.getAudioTracks().length===1)}""",timeout=28000)
    for page in pages:
        page.locator('.cc-live .danger').click()
        assert not page.locator('.cc-videos').count()
    # Exercise a crowded room under CPU throttling, with touch and live changes.
    page=pages[0]
    page.bring_to_front()
    cdp=ctx.new_cdp_session(page)
    cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
    page.evaluate("""()=>{
      const s=JSON.parse(localStorage.fixture);
      for(let i=0;i<49;i++)s.posts.push({...s.posts[0],id:'msg-'+i,body:'Texto longo de exemplo '+i,created:new Date(Date.now()+i).toISOString()});
      s.rev++;localStorage.fixture=JSON.stringify(s);
      document.dispatchEvent(new Event('visibilitychange'))
    }""")
    def touch_tab(name):
        if not page.locator('.cc-nav').is_visible():page.get_by_label('Opções do grupo').tap()
        page.locator('.cc-nav').get_by_role('button',name=name,exact=True).tap()
    touch_tab('Chat')
    page.get_by_text('Texto longo de exemplo 48',exact=True).wait_for()
    assert page.locator('.cc-bubble').count()==30
    page.get_by_text('Mostrar mensagens anteriores').tap()
    assert page.locator('.cc-bubble').count()==50
    page.locator('.cc-main').evaluate('''async n=>{
        n.scrollTop=0;
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        if(n.scrollHeight<=n.clientHeight||n.scrollTop>2)throw Error('Chat não está no início do histórico')
    }''')
    page.screenshot(path=str(OUT/'history-start.png'))
    bounds=page.locator('.cc-main').bounding_box()
    for i in range(12):
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart' if i==0 else 'touchMove','touchPoints':[{'x':155,'y':bounds['y']+bounds['height']*(.85-i*.052)}]})
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.wait_for_function("document.querySelector('.cc-main').scrollTop>40")
    page.evaluate("""()=>{
      window.keptBubble=document.querySelector('.cc-bubble');
      const s=JSON.parse(localStorage.fixture);s.posts[49].reactions={u:'❤️'};s.rev++;
      localStorage.fixture=JSON.stringify(s);document.dispatchEvent(new Event('visibilitychange'))
    }""")
    page.wait_for_function("document.querySelector('.cc-main').textContent.includes('❤️')")
    assert page.evaluate("window.keptBubble.isConnected")
    # Let the fling end before tapping a different scroll surface.
    page.locator('.cc-main').evaluate('''async n=>{
        let y=n.scrollTop,steady=0;
        for(let i=0;i<160&&steady<5;i++){
            await new Promise(requestAnimationFrame);
            steady=n.scrollTop===y?steady+1:0;y=n.scrollTop;
        }
    }''')
    y=page.locator('.cc-main').evaluate('n=>n.scrollTop')
    page.locator('#circulos>.cc-row>.im-avatar').tap()
    assert page.locator('.im-member').count()==4
    page.screenshot(path=str(OUT/'members.png'))
    page.get_by_placeholder('Pesquisar membros').fill('Bia')
    assert page.locator('.im-member:visible').count()==1
    page.keyboard.press('Escape')
    page.locator('#im-info').wait_for(state='hidden')
    assert abs(page.locator('.cc-main').evaluate('n=>n.scrollTop')-y)<2
    for name in ['Vila','Início','Pessoas','Chat','Agenda','Vila','Chat','Início']:
        touch_tab(name)
        print('Tapped',name,'active',page.locator('.cc-nav [aria-current=page]').inner_text(),flush=True)
        page.wait_for_function("name=>document.querySelector('.cc-nav [aria-current=page]')?.textContent===name",arg=name,timeout=3000)
    print('PASS touch scrolling, incremental chat, 50 messages and tab switches with 4x CPU slowdown')
    page.evaluate("""()=>{
      const s=JSON.parse(localStorage.fixture);
      s.posts.push({...s.posts[0],id:'new-reply',author:s.members[1].id,nick:'Bia',body:'Resposta nova',created:new Date(Date.now()+2000).toISOString()});
      s.rev++;localStorage.fixture=JSON.stringify(s)
    }""")
    page.locator('#circulos>.cc-row>button').first.click()
    page.locator('.im-thread[data-type=Grupos]').wait_for()
    page.get_by_role('button',name='Não lidas',exact=True).tap()
    assert page.locator('.im-thread[data-type=Grupos] .im-counter').inner_text()=='1'
    page.screenshot(path=str(OUT/'inbox.png'))
    page.locator('.im-search').fill('café')
    assert page.locator('.im-thread:visible').count()==1
    page.locator('#im-style').select_option('dark')
    page.locator('.im-thread:visible').click()
    page.locator('.cc-bubble').first.wait_for()
    page.locator('.im-unread').wait_for()
    assert page.locator('#circulos').evaluate("n=>getComputedStyle(n).backgroundColor")=='rgb(16, 25, 30)'
    page.screenshot(path=str(OUT/'dark.png'))
    rect=page.locator('.cc-bubble p').last.bounding_box()
    for i in range(7):
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart' if i==0 else 'touchMove','touchPoints':[{'x':rect['x']+8+i*12,'y':rect['y']+10}]})
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.locator('.cc-reply').wait_for()
    page.locator('.cc-reply button').click()
    page.locator('.cc-bubble').last.get_by_label('Ações da mensagem').click()
    page.get_by_role('button',name='Responder',exact=True).click()
    page.locator('.cc-reply').wait_for()
    page.locator('.cc-foot [aria-label=Emojis]').click()
    page.locator('.im-emoji button').first.click()
    assert page.locator('.cc-foot textarea').input_value()=='❤️'
    page.get_by_placeholder('Mensagem para o grupo').fill('')
    rect=page.locator('#circulos .vn-mic').bounding_box()
    point={'x':rect['x']+22,'y':rect['y']+22}
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
    page.locator('.vn-hint').wait_for()
    page.wait_for_timeout(900)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.wait_for_function("JSON.parse(localStorage.fixture).posts.at(-1).kind==='audio'")
    page.locator('#circulos .vn-mic').wait_for()
    page.locator('.im-play').last.tap()
    page.wait_for_function("document.querySelector('.im-sound').currentTime>0.05")
    page.locator('.im-speed').last.tap()
    assert page.locator('.im-sound').last.evaluate('a=>a.playbackRate')==1.5
    page.wait_for_function("!!document.querySelector('.im-wave i[style]')")
    page.screenshot(path=str(OUT/'voice-player.png'))
    page.locator('.im-speed').last.tap()
    assert page.locator('.im-sound').last.evaluate('a=>a.playbackRate')==2
    page.locator('.im-speed').last.tap()
    assert page.locator('.im-sound').last.evaluate('a=>a.playbackRate')==1
    page.locator('.cc-bubble blockquote').last.tap()
    assert page.locator('.cc-bubble').get_by_text('Resposta nova',exact=True).first.is_visible()
    page.locator('.cc-bubble').last.get_by_label('Ações da mensagem').click()
    page.get_by_role('button',name='Favoritar mensagem',exact=True).tap()
    page.locator('.cc-bubble.im-starred').wait_for()
    page.get_by_label('Buscar no grupo',exact=True).click()
    page.locator('#cc-sheet').get_by_text('★ Favoritas',exact=True).tap()
    page.locator('#cc-sheet').get_by_text('Ana · Mídia',exact=True).tap()
    assert not errors,errors
    print('PASS circles, navigation, private chat isolation, 4 simultaneous video peers')
    browser.close()

# Check the public entry screen without authenticating or sending mail.
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for w in (320,390,1366):
        page=browser.new_page(viewport={'width':w,'height':824},service_workers='block')
        page.set_default_timeout(8000)
        page.route('https://**/*',lambda r:r.fulfill(status=204,body=''))
        page.add_init_script("localStorage.setItem('nh-last-login','email');window.supabase={createClient:()=>({auth:{signInWithOAuth:async opts=>{window.loginOptions=opts;return {error:null}},getSession:async()=>({data:{session:null}}),onAuthStateChange(){}}})}")
        page.goto('http://127.0.0.1:8765/',wait_until='domcontentloaded')
        page.wait_for_function("!document.documentElement.hasAttribute('data-starting')")
        google=page.get_by_role('button',name='Continuar com Google')
        google.wait_for()
        assert not page.locator('#nh-mail,#login-painel input[type=email]').count()
        assert 'e-mail' not in page.locator('#login-painel').inner_text().lower()
        page.screenshot(path=str(OUT/f'entrar-{w}.png'))
        google.click()
        page.wait_for_function("window.loginOptions?.provider==='google' && window.loginOptions.options.redirectTo===location.origin+location.pathname")
        page.locator('#login-painel .nh-link').click()
        page.locator('#nh-access-title').wait_for()
        assert not page.locator('#cc-solo').is_visible()
        page.close()
    browser.close()
    print('PASS login and privacy, no live auth')
