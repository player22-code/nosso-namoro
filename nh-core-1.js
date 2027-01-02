
const SUPABASE_URL='https://xttqhfaapgimaxfendzr.supabase.co';
const SUPABASE_KEY='sb_publishable_S-9cgYjs3tAlrb0_Z21pvg_PhQlr-GI';
const db=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
let usuario=null, perfil=null, historias=[], historiaAtual=null, fotosUrls=[];
let modoAtual=null, soloStoryId=null, modoTrocando=false;
let nhSoloMensagemRevelada=false;
function aviso(t){$('aviso-global').textContent=t||'';window.nhQuality?.toast(t)}
function erro(e){aviso(e?.message||String(e));}
async function rpc(nome,args={}){const {data,error}=await db.rpc(nome,args);if(error)throw error;return data;}
// Mensagem do dia: mesma frase para os dois integrantes da mesma história e dia (horário de Brasília).
let nhMensagemUltimaChave='';
async function nhAtualizarMensagemDoDia(){
 const alvo=$('mensagem-romantica-dia');if(!alvo||!historiaAtual?.historia_id)return;
 if(modoAtual==='solo'){alvo.textContent='Você merece carinho, leveza e um dia cheio de coisas boas. 💗';return;}
 const dataHoje=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const chave=historiaAtual.historia_id+'|'+dataHoje;
 if(chave===nhMensagemUltimaChave)return;
 nhMensagemUltimaChave=chave;
 try{
  const {data,error}=await db.from('nh_mensagens_romanticas').select('id,texto').order('id',{ascending:true}).limit(500);
  if(error)throw error;
  if(!data?.length)throw new Error('Nenhuma mensagem cadastrada.');
  // Escolha determinística: todos do mesmo casal veem a mesma frase durante o dia.
  let h=2166136261;for(const c of chave){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
  const pos=(h>>>0)%data.length;
  if(historiaAtual?.historia_id===chave.split('|')[0])alvo.textContent=data[pos].texto;
 }catch(e){nhMensagemUltimaChave='';alvo.textContent='Hoje é mais um dia especial para cuidar do nosso amor. ❤️';console.warn('Mensagem do dia:',e.message);}
}
(function(){
 const titulo=$('titulo-site');let cliques=0,ultimo=0;
 titulo.addEventListener('click',()=>{
  if(modoAtual!=='solo')return;
  const agora=Date.now();cliques=(agora-ultimo>2500)?1:cliques+1;ultimo=agora;
  if(cliques>=5){cliques=0;nhSoloMensagemRevelada=!nhSoloMensagemRevelada;atualizarInterfaceModo();
   if(!nhSoloMensagemRevelada)$('aba-btn-inicio')?.click();
   else $('aba-btn-mensagem')?.click();
  }
 });
 setInterval(()=>{if(usuario&&historiaAtual&&modoAtual==='casal')nhAtualizarMensagemDoDia().catch(console.warn)},60000);
})();
function botao(id,fn){$(id).addEventListener('click',async()=>{const b=$(id);if(b.disabled||b.getAttribute('aria-busy')==='true')return;b.disabled=true;b.setAttribute('aria-busy','true');try{await fn()}catch(e){erro(e)}finally{b.disabled=false;b.removeAttribute('aria-busy')}})}
function elemento(tag,text,classe){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(classe)el.className=classe;return el;}
function limpar(el){el.replaceChildren()}
function adicionarMeses(data,n){const d=new Date(data),dia=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(dia,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return d;}
function atualizarContador(){const campos=['anos','meses','dias','horas','minutos','segundos'];if(!historiaAtual?.data_inicio){campos.forEach(k=>$(k).textContent='00');return;}const inicio=new Date(historiaAtual.data_inicio),agora=new Date();if(isNaN(inicio)||inicio>agora){campos.forEach(k=>$(k).textContent='00');return;}let anos=agora.getFullYear()-inicio.getFullYear(),marco=adicionarMeses(inicio,anos*12);if(marco>agora){anos--;marco=adicionarMeses(inicio,anos*12);}let meses=0;while(adicionarMeses(marco,1)<=agora){marco=adicionarMeses(marco,1);meses++;}let r=agora-marco;const dias=Math.floor(r/86400000);r%=86400000;const horas=Math.floor(r/3600000);r%=3600000;const minutos=Math.floor(r/60000);const segundos=Math.floor((r%60000)/1000);[anos,meses,dias,horas,minutos,segundos].forEach((v,i)=>$(campos[i]).textContent=String(v).padStart(2,'0'));}
setInterval(atualizarContador,1000);
function atualizarTitulo(){if(!historiaAtual)return;const solo=modoAtual==='solo';const nome=solo?'Meu Espaço Solo':`História de ${historiaAtual.meu_nome} + ${historiaAtual.parceiro_nome}`;$('titulo-historia').textContent=nome;const tituloTopo=$('titulo-site');const linha=document.createElement('span');linha.textContent=solo?'Meu Espaço':'História de';const nomes=document.createElement('span');if(!solo&&window.nhProfilePhotos)window.nhProfilePhotos.couple(nomes,historiaAtual);else nomes.textContent=solo?'Solo ♡':historiaAtual.meu_nome+' + '+historiaAtual.parceiro_nome+' ♡';tituloTopo.replaceChildren(linha,nomes);const data=!solo&&historiaAtual.data_inicio?new Date(historiaAtual.data_inicio):null;$('inicio-status').textContent=solo?'Seu espaço individual 💗':data?'Desde '+data.toLocaleString('pt-BR')+' ❤️':'Aguardando a data de início ❤️';$('data-inicio').value=data?new Date(data.getTime()-data.getTimezoneOffset()*60000).toISOString().slice(0,16):'';const sec=$('contador')?.closest('section');if(sec)sec.hidden=solo;const cinema=$('nosso-cineminha');if(cinema)cinema.hidden=solo;const mascotTitle=$('mascote-nome-titulo');if(mascotTitle)mascotTitle.textContent=solo?'Meu coelhinho':'Juntos';const mascotHeading=$('mascote-titulo');if(mascotHeading)mascotHeading.innerHTML=solo?'🐰 Meu mascote: <span id="mascote-nome-titulo">Meu coelhinho</span> 💗':'🐰 Nosso mascote: <span id="mascote-nome-titulo">Juntos</span> 💕';const desc=$('mascote-juntos')?.querySelector('.muted');if(desc)desc.textContent=solo?'Um coelhinho só seu para cuidar e evoluir!':'Um coelhinho para vocês cuidarem juntos, em tempo real!';atualizarContador();nhMensagemUltimaChave='';nhAtualizarMensagemDoDia().catch(console.warn);}
function atualizarInterfaceModo(){const painel=$('modo-seletor');if(!painel)return; painel.hidden=!usuario; $('modo-btn-solo').classList.toggle('ativo',modoAtual==='solo');$('modo-btn-casal').classList.toggle('ativo',modoAtual==='casal');$('secao-historias').hidden=modoAtual!=='casal';const casal=modoAtual==='casal';['aba-btn-galeria','aba-btn-conexao'].forEach(id=>{const b=$(id);if(b)b.hidden=!casal;});const mensagemTab=$('aba-btn-mensagem');if(mensagemTab)mensagemTab.hidden=!(casal||nhSoloMensagemRevelada);['aba-galeria','aba-conexao'].forEach(id=>{const e=$(id);if(e&&!casal)e.hidden=true;});if(!casal&&!nhSoloMensagemRevelada){const e=$('aba-mensagem');if(e)e.hidden=true;}const chat=$('abrir-chat');if(chat&&!casal)chat.hidden=true;const quizzes=$('quiz-amor'),compat=$('compat-casal');if(quizzes)quizzes.hidden=!casal;if(compat)compat.hidden=!casal;const plans=$('planos-casal');if(plans)plans.hidden=!casal;const cinema=$('nosso-cineminha');if(cinema)cinema.hidden=!casal;}
async function carregarModoUsuario(){const s=sessaoId;const {data,error}=await db.from('nh_modos').select('modo,solo_story_id').eq('user_id',usuario.id).maybeSingle();if(s!==sessaoId)return;if(error)throw error;modoAtual=data?.modo||null;nhSoloMensagemRevelada=false;soloStoryId=data?.solo_story_id||null;atualizarInterfaceModo();}
async function selecionarModo(modo){if(modoTrocando||!usuario)return;modoTrocando=true;$('modo-btn-solo').disabled=$('modo-btn-casal').disabled=true;$('modo-status').textContent='Preparando seu espaço...';try{const resultado=await rpc('nh_escolher_modo',{p_modo:modo});modoAtual=resultado?.modo||modo;nhSoloMensagemRevelada=false;soloStoryId=resultado?.solo_story_id||soloStoryId;atualizarInterfaceModo();$('aba-btn-inicio')?.click();if(modo==='solo'){historias=historias||[];await selecionarHistoriaSolo(soloStoryId);}else{await carregarHistorias();if(!historias.length){historiaAtual=null;mascoteDesligar();chatDesligar();vozDesligar();cinemaDesligar();$('historia-painel').hidden=true;$('modo-status').textContent='Modo Casal selecionado. Conecte-se com alguém para abrir uma história compartilhada.';}else $('modo-status').textContent='Modo Casal ativo 💗';}}catch(e){$('modo-status').textContent='Não foi possível trocar de modo: '+(e?.message||e);throw e;}finally{modoTrocando=false;$('modo-btn-solo').disabled=$('modo-btn-casal').disabled=false;}}
async function selecionarHistoriaSolo(id){if(!id)throw new Error('O Supabase não retornou o ID da sua história Solo.');historiaAtual={historia_id:id,meu_nome:perfil?.username||'Você',parceiro_nome:'Solo',data_inicio:null,modo:'solo'};window.dispatchEvent(new Event('nh-context'));$('historia-painel').hidden=false;atualizarTitulo();mascoteDesligar();chatDesligar();vozDesligar();cinemaDesligar();$('abrir-chat').hidden=true;$('janela-chat').hidden=true;nhFotoObserver?.disconnect();nhGaleriaStory=null;++nhFotosGeracao;for(const v of nhFotosCache.values())URL.revokeObjectURL(v.url);nhFotosCache.clear();fotosUrls=[];limpar($('galeria'));await mascoteConectarHistoria();$('modo-status').textContent='Modo Solo ativo. Seu mascote e suas moedas são individuais. 🌷';}
$('modo-btn-solo').addEventListener('click',()=>selecionarModo('solo').catch(erro));
$('modo-btn-casal').addEventListener('click',()=>selecionarModo('casal').catch(erro));
function abrirConfiguracoes(){window.nhUpdateNumbers?.();if(!$('janela-configuracoes').hidden)return;$('janela-configuracoes').hidden=false;$('fechar-configuracoes').focus();}
function fecharConfiguracoes(){$('janela-configuracoes').hidden=true;$('botao-configuracoes').focus();}
$('botao-configuracoes').addEventListener('click',abrirConfiguracoes);
$('fechar-configuracoes').addEventListener('click',fecharConfiguracoes);
$('janela-configuracoes').addEventListener('click',evento=>{if(evento.target===$('janela-configuracoes')&&historias.length>0)fecharConfiguracoes();});
document.addEventListener('keydown',evento=>{if(evento.key==='Escape'&&!$('janela-configuracoes').hidden&&historias.length>0)fecharConfiguracoes();});
async function carregarPerfil(){const s=sessaoId,data=await rpc('criar_meu_perfil');if(s!==sessaoId)return;perfil=data;$('nome-usuario').value=perfil.username;$('codigo-conexao').textContent=perfil.connection_code;window.nhProfilePhotos?.sync();}
async function carregarPedidos(){const s=sessaoId,pedidos=await rpc('minhas_solicitacoes');if(s!==sessaoId)return;const area=$('solicitacoes');limpar(area);window.nhUpdateNumbers?.();if(!pedidos?.length){area.append(elemento('p','Nenhuma solicitação pendente.','muted'));return;}for(const p of pedidos){const item=elemento('div',undefined,'item');item.dataset.request=p.pedido_id;item.append(elemento('div',`${p.nome_usuario} — ${p.tipo==='recebida'?'recebida':'enviada'}`));const a=elemento('div',undefined,'actions');const acao=(titulo,fn)=>{const b=elemento('button',titulo,'secondary');b.onclick=async()=>{b.disabled=true;const haviaVinculo=historias.length>0;try{await fn();await carregarPedidos();await carregarHistorias();if(!haviaVinculo&&historias.length>0)$('janela-configuracoes').hidden=true}catch(e){erro(e)}finally{b.disabled=false}};a.append(b)};if(p.tipo==='recebida'){acao('Aceitar',()=>rpc('aceitar_conexao',{pedido_id:p.pedido_id}));acao('Recusar',()=>rpc('responder_solicitacao',{pedido_id:p.pedido_id,nova_situacao:'rejected'}));}else{acao('Cancelar',()=>rpc('responder_solicitacao',{pedido_id:p.pedido_id,nova_situacao:'cancelled'}));}item.append(a);area.append(item);}}
/* Atualização automática dos pedidos de conexão (sem recarregar a página). */
let conexaoMonitorTimer=null, conexaoPedidosAnterior=null, conexaoMonitorOcupado=false;
function assinaturaPedidos(pedidos){return JSON.stringify((pedidos||[]).map(p=>[p.pedido_id,p.tipo,p.nome_usuario]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))));}
async function verificarNovasConexoes(){
 if(!usuario||document.hidden||conexaoMonitorOcupado)return;
 conexaoMonitorOcupado=true;
 try{
  const pedidos=await rpc('minhas_solicitacoes');
  const assinatura=assinaturaPedidos(pedidos);
  if(conexaoPedidosAnterior===null){conexaoPedidosAnterior=assinatura;return;}
  if(assinatura!==conexaoPedidosAnterior){
   const anteriores=new Set(JSON.parse(conexaoPedidosAnterior).filter(p=>p[1]==='recebida').map(p=>p[0]));
   const novos=(pedidos||[]).filter(p=>p.tipo==='recebida'&&!anteriores.has(p.pedido_id));
   conexaoPedidosAnterior=assinatura;
   await carregarPedidos();
   if(novos.length){
    window.nhQuality?.notifyConnection();
    aviso('💌 Você recebeu uma solicitação de conexão! Aceite ou recuse em Solicitações pendentes.');
   }else{
    await carregarHistorias();
   }
  }
 }catch(e){console.warn('Verificação de solicitações:',e)}
 finally{conexaoMonitorOcupado=false}
}
function iniciarMonitorConexoes(){
 clearInterval(conexaoMonitorTimer);
 conexaoPedidosAnterior=null;
 if(!usuario)return;
 conexaoMonitorTimer=setInterval(verificarNovasConexoes,20000);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)verificarNovasConexoes()});
async function carregarHistorias(initial=false){
 const session=sessaoId,rows=await rpc('minhas_historias');
 if(session!==sessaoId)return;
 historias=rows||[];const area=$('lista-historias');limpar(area);$('sem-historias').hidden=historias.length>0;if(!historias.length){if(modoAtual==='casal'){historiaAtual=null;mascoteDesligar();chatDesligar();vozDesligar();cinemaDesligar();$('abrir-chat').hidden=true;$('janela-chat').hidden=true;$('historia-painel').hidden=true;$('titulo-site').textContent='Modo Casal';}return;}for(const h of historias){const b=elemento('button',`❤️ ${h.meu_nome} + ${h.parceiro_nome}`,'secondary');b.style.margin='5px';b.onclick=()=>selecionarHistoria(h.historia_id);area.append(b);}if(modoAtual==='solo')return;if(modoAtual==='casal'){const salvo=window.nhPreferencias?.valor('historiaId');const id=historias.some(h=>h.historia_id===historiaAtual?.historia_id)?historiaAtual.historia_id:historias.some(h=>h.historia_id===salvo)?salvo:historias[0].historia_id;if(historiaAtual?.historia_id===id&&historiaAtual.modo!=='solo'){const next=historias.find(h=>h.historia_id===id);const changed=historiaAtual.meu_nome!==next.meu_nome||historiaAtual.parceiro_nome!==next.parceiro_nome||historiaAtual.data_inicio!==next.data_inicio;historiaAtual=next;if(changed)atualizarTitulo();window.nhProfilePhotos?.sync();return;}const ready=selecionarHistoria(id);
 if(initial)ready.catch(e=>{if(session===sessaoId)erro(e)});
 else await ready;
}}
async function selecionarHistoria(id){modoAtual='casal';atualizarInterfaceModo();historiaAtual=historias.find(h=>h.historia_id===id)||null;$('historia-painel').hidden=!historiaAtual;if(!historiaAtual)return;atualizarTitulo();window.dispatchEvent(new Event('nh-context'));await Promise.allSettled([carregarFotos(),chatConectarHistoria(),vozConectarHistoria(),mascoteConectarHistoria()]);if(historiaAtual?.historia_id!==id)return;$('modo-status').textContent='Modo Casal ativo 💗';window.nhPreferencias?.historia(historiaAtual?.historia_id);}
// Galeria: downloads privados paralelos e cache somente na memoria desta aba.
// Nao persiste fotos privadas no armazenamento local ou em service workers.
const nhFotosCache=new Map();
let nhFotosGeracao=0,nhGaleriaStory=null,nhFotoTrabalhando=false,nhFotoObserver=null;
const nhFotosPendentes=new Map();
function nhBaixarFoto(path){
 if(nhFotosPendentes.has(path))return nhFotosPendentes.get(path);
 const tarefa=db.storage.from('fotos-privadas').download(path);
 const promessa=Promise.resolve(tarefa).finally(()=>{if(nhFotosPendentes.get(path)===promessa)nhFotosPendentes.delete(path)});
 nhFotosPendentes.set(path,promessa);return promessa;
}
async function carregarFotos(){
 const geracao=++nhFotosGeracao,area=$('galeria'),id=historiaAtual?.historia_id;
 if(nhGaleriaStory!==id){nhFotoObserver?.disconnect();limpar(area);for(const v of nhFotosCache.values())URL.revokeObjectURL(v.url);nhFotosCache.clear();fotosUrls=[];nhGaleriaStory=id;delete area.dataset.treeStory;window.nhLoveTree?.set(null,[]);}
 if(!id)return;
 if(!area.children.length||!area.querySelector('.item-foto'))area.replaceChildren(window.nhUX?.skeleton('Carregando lembranças…')||elemento('p','Carregando lembranças…','muted'));
 const {data,error}=await db.from('story_photos').select('id,file_path,uploaded_by,created_at,memory_date').eq('story_id',id).order('created_at',{ascending:true});
 if(geracao!==nhFotosGeracao||historiaAtual?.historia_id!==id)return;
 if(error){limpar(area);const retry=elemento('button','Tentar carregar fotos novamente','secondary');retry.onclick=()=>carregarFotos();area.append(retry);return;}
 const lista=data||[];area.dataset.treeStory=id;window.nhLoveTree?.set(id,lista);
 const ativos=new Set(lista.map(f=>f.file_path));for(const [path,v] of nhFotosCache){if(!ativos.has(path)){URL.revokeObjectURL(v.url);nhFotosCache.delete(path)}}
 fotosUrls=[...nhFotosCache.values()].map(v=>v.url);if(!lista.length){limpar(area);const empty=elemento('div',undefined,'nh-ux-empty');empty.append(elemento('strong','Seu mural está esperando novas lembranças.'),elemento('p','Adicione uma foto para começar.'),elemento('button','Adicionar primeira foto','secondary'));empty.lastChild.type='button';empty.lastChild.onclick=()=>$('arquivo-foto').click();area.append(empty);return;}
 const fragment=document.createDocumentFragment();
 for(const f of lista){const item=elemento('div',undefined,'item-foto'),img=elemento('img');img.alt='Uma lembrança nossa';img.className='foto';img.loading='lazy';img.decoding='async';img.dataset.fotoPath=f.file_path;img.dataset.treeDate=f.created_at||'';img.dataset.photoId=f.id;img.dataset.memoryDate=f.memory_date||'';img.style.minHeight='140px';const v=nhFotosCache.get(f.file_path);if(v){img.src=v.url;img.style.minHeight=''}item.append(img);const excluir=elemento('button','Excluir foto','botao-excluir');excluir.onclick=()=>excluirFoto(f);item.append(excluir);fragment.append(item)}
 area.replaceChildren(fragment);
 nhFotoObserver?.disconnect();if('IntersectionObserver'in window){nhFotoObserver=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)nhFotoCarregar(e.target,geracao,id)},{rootMargin:'300px'});area.querySelectorAll('img:not([src])').forEach(im=>nhFotoObserver.observe(im))}
 // Only a small preview is loaded on the dashboard. The rest loads on demand.
 const imgs=[...area.querySelectorAll('img[data-foto-path]')];await Promise.all(imgs.slice(0,3).map(im=>nhFotoCarregar(im,geracao,id)));nhFotosVisiveis();
}
async function nhFotoCarregar(img,geracao=nhFotosGeracao,id=historiaAtual?.historia_id){
 if(img.src||!img.isConnected||img.dataset.nhLoading||!id||nhGaleriaStory!==id)return;img.dataset.nhLoading='1';const path=img.dataset.fotoPath;
 try{let v=nhFotosCache.get(path);if(!v){const {data,error}=await nhBaixarFoto(path);if(error||!data)throw Error('Foto indisponível');if(geracao!==nhFotosGeracao||historiaAtual?.historia_id!==id||!img.isConnected)return;v=nhFotosCache.get(path);if(!v){v={url:URL.createObjectURL(data)};nhFotosCache.set(path,v);fotosUrls=[...nhFotosCache.values()].map(x=>x.url)}}if(geracao===nhFotosGeracao&&historiaAtual?.historia_id===id&&img.isConnected){img.src=v.url;img.style.minHeight='';nhFotoObserver?.unobserve(img);}}
 catch{img.alt='Foto indisponível. Toque para tentar novamente.';img.onclick=()=>nhFotoCarregar(img,geracao,id)}finally{delete img.dataset.nhLoading}
}
async function nhFotosVisiveis(){
 const b=document.body;if(document.hidden||nhFotoTrabalhando||!['galeria','timeline'].includes(b.dataset.aba)&&!['arvore','timeline','diary'].includes(b.dataset.nhWorkspace)&&!['timeline','diary'].includes(b.dataset.nhMobileScreen))return;
 const id=historiaAtual?.historia_id,geracao=nhFotosGeracao,imgs=[...$('galeria').querySelectorAll('img:not([src])')];nhFotoTrabalhando=true;let cursor=0;try{await Promise.all(Array.from({length:Math.min(3,imgs.length)},async()=>{while(cursor<imgs.length&&geracao===nhFotosGeracao)await nhFotoCarregar(imgs[cursor++],geracao,id)}))}finally{nhFotoTrabalhando=false}
}
new MutationObserver(nhFotosVisiveis).observe(document.body,{attributes:true,attributeFilter:['data-aba','data-nh-workspace','data-nh-mobile-screen']});

async function excluirFoto(f){if(!historiaAtual||!confirm('Excluir esta foto definitivamente?'))return;const {error:e}=await db.storage.from('fotos-privadas').remove([f.file_path]);if(e){erro(e);return;}const {error}=await db.from('story_photos').delete().eq('id',f.id);if(error){erro(error);return;}const antiga=nhFotosCache.get(f.file_path);if(antiga){URL.revokeObjectURL(antiga.url);nhFotosCache.delete(f.file_path);}await carregarFotos();}
function abrirAvisoLimite(quantidade){
 const modal=$('modal-limite-fotos');
 $('texto-limite-fotos').textContent=quantidade===null
   ? 'Você atingiu o limite de fotos do seu plano. Para continuar, escolha um plano maior.'
   : `Vocês já guardaram ${quantidade} fotos. Para adicionar mais lembranças, atualize o plano do casal.`;
 $('limite-status').textContent='';
 modal.hidden=false;modal.style.display='flex';
 $('limite-fechar').focus();
}
function fecharAvisoLimite(){const modal=$('modal-limite-fotos');modal.hidden=true;modal.style.display='none';}
$('limite-fechar').addEventListener('click',fecharAvisoLimite);
$('modal-limite-fotos').addEventListener('click',e=>{if(e.target===$('modal-limite-fotos'))fecharAvisoLimite()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal-limite-fotos').hidden)fecharAvisoLimite()});
function erroDeLimiteFotos(e){
 const texto=[e?.message,e?.details,e?.hint].filter(Boolean).join(' ').toLowerCase();
 return /limite.{0,90}(foto|imagem)|(foto|imagem).{0,90}limite|maximum.{0,40}(photo|image)|photo.{0,40}limit/.test(texto);
}
async function comprarDoAviso(plano){
 const status=$('limite-status');
 const botoes=[$('limite-comprar-essencial'),$('limite-comprar-memorias')];
 botoes.forEach(b=>b.disabled=true);
 status.textContent='Preparando pagamento seguro...';
 try{await iniciarCompraCasal(plano)}catch(e){status.textContent=e?.message||'Não foi possível abrir o pagamento.'}
 finally{botoes.forEach(b=>b.disabled=false)}
}
$('limite-comprar-essencial').addEventListener('click',()=>comprarDoAviso('essencial'));
$('limite-comprar-memorias').addEventListener('click',()=>comprarDoAviso('memorias'));
async function enviarFoto(arquivo){if(!historiaAtual)return;const tipos=['image/jpeg','image/png','image/webp','image/gif'];if(!tipos.includes(arquivo.type)||arquivo.size>10*1024*1024){aviso('Escolha JPG, PNG, WEBP ou GIF de até 10 MB.');return;}const id=crypto.randomUUID(),caminho=`${historiaAtual.historia_id}/${id}`;const {error:cadastroErro}=await db.from('story_photos').insert({id,story_id:historiaAtual.historia_id,uploaded_by:usuario.id,file_path:caminho});if(cadastroErro){
  if(erroDeLimiteFotos(cadastroErro)){
    const {count}=await db.from('story_photos').select('id',{count:'exact',head:true}).eq('story_id',historiaAtual.historia_id);
    abrirAvisoLimite(typeof count==='number'?count:null);
  }else{erro(cadastroErro)}
  return;
 }const {error:uploadErro}=await db.storage.from('fotos-privadas').upload(caminho,arquivo,{contentType:arquivo.type,upsert:false});if(uploadErro){await db.from('story_photos').delete().eq('id',id);erro(uploadErro);return;}if(historiaAtual&&caminho.startsWith(historiaAtual.historia_id+'/'))nhFotosCache.set(caminho,{url:URL.createObjectURL(arquivo)});aviso('Foto enviada! ❤️');await carregarFotos();}
botao('salvar-nome',async()=>{const nome=$('nome-usuario').value.trim();if(!nome||nome.length>40){aviso('Digite um nome de 1 a 40 caracteres.');return;}const {error}=await db.from('profiles').update({username:nome}).eq('id',usuario.id);if(error)throw error;aviso('Nome atualizado! ❤️');await carregarPerfil();await carregarHistorias();});
botao('copiar-codigo',async()=>{await navigator.clipboard.writeText(perfil.connection_code);aviso('Código copiado!');});
botao('enviar-pedido',async()=>{await rpc('enviar_solicitacao',{codigo_digitado:$('codigo-outra-pessoa').value.trim()});$('codigo-outra-pessoa').value='';aviso('Solicitação enviada! ❤️');await carregarPedidos();});
botao('salvar-inicio',async()=>{if(!historiaAtual)return;const valor=$('data-inicio').value;if(!valor){aviso('Escolha uma data e horário.');return;}const data=new Date(valor);if(isNaN(data)||data>new Date()){aviso('Escolha uma data válida, que não seja futura.');return;}await rpc('configurar_inicio',{historia:historiaAtual.historia_id,nova_data:data.toISOString()});aviso('Data salva! ❤️');await carregarHistorias();});
botao('desfazer-conexao',async()=>{if(!historiaAtual||!confirm('Desfazer a conexão? As duas pessoas perderão o acesso à história.'))return;await rpc('desfazer_conexao',{historia:historiaAtual.historia_id});aviso('Conexão desfeita.');historiaAtual=null;await carregarHistorias();if(!historias.length)abrirConfiguracoes();});
$('adicionar-foto').onclick=()=>$('arquivo-foto').click();$('arquivo-foto').onchange=async()=>{const f=$('arquivo-foto').files?.[0];if(!f)return;$('adicionar-foto').disabled=true;$('adicionar-foto').setAttribute('aria-busy','true');const label=$('adicionar-foto').textContent;$('adicionar-foto').textContent='Enviando foto…';aviso('Enviando sua lembrança…');try{await enviarFoto(f)}catch(e){erro(e)}finally{$('arquivo-foto').value='';$('adicionar-foto').disabled=false;$('adicionar-foto').removeAttribute('aria-busy');$('adicionar-foto').textContent=label}};
const animacaoCabecalho=$('animacao-cabecalho');
let beijoEmReproducao=false;
let temporizadorBeijo=null;
let temaEscuro=document.body.classList.contains('tema-escuro');

const animacoesTema={
    claro:{normal:'danca.png',beijo:'beijo.gif'},
    escuro:{normal:'kuromid.gif',beijo:'kuromib.gif'}
};

function definirAnimacaoCabecalho(arquivo,reiniciar=false){
    if(!animacaoCabecalho)return;
    nhDefinirImagem(animacaoCabecalho,arquivo,reiniciar);
}

function lerDuracaoGif(arquivo){
    return nhImagemBlob(arquivo).then(blob=>blob.arrayBuffer()).then(buffer=>{
        const bytes=new Uint8Array(buffer);
        let pos=13;
        const packed=bytes[10];
        if(packed&0x80)pos+=3*(1<<((packed&0x07)+1));
        let duracao=0;
        while(pos<bytes.length){
            const bloco=bytes[pos++];
            if(bloco===0x3B)break;
            if(bloco===0x21){
                const etiqueta=bytes[pos++];
                if(etiqueta===0xF9){
                    const tamanho=bytes[pos++];
                    if(tamanho>=4){
                        const atraso=bytes[pos+1]|(bytes[pos+2]<<8);
                        duracao+=atraso*10;
                    }
                    pos+=tamanho;
                    if(bytes[pos]===0)pos++;
                }else{
                    while(pos<bytes.length){
                        const tamanho=bytes[pos++];
                        if(tamanho===0)break;
                        pos+=tamanho;
                    }
                }
            }else if(bloco===0x2C){
                pos+=9;
                const flags=bytes[pos-1];
                if(flags&0x80)pos+=3*(1<<((flags&0x07)+1));
                pos++; // tamanho mínimo do código LZW
                while(pos<bytes.length){
                    const tamanho=bytes[pos++];
                    if(tamanho===0)break;
                    pos+=tamanho;
                }
            }else{
                break;
            }
        }
        return Math.max(duracao,100);
    });
}

function animacaoNormalAtual(){
    return animacoesTema[temaEscuro?'escuro':'claro'].normal;
}

async function reproduzirBeijo(){
    if(beijoEmReproducao)return;
    beijoEmReproducao=true;
    clearTimeout(temporizadorBeijo);
    const arquivo=animacoesTema[temaEscuro?'escuro':'claro'].beijo;
    definirAnimacaoCabecalho(arquivo,true);
    let duracao=2000;
    try{
        duracao=await lerDuracaoGif(arquivo);
    }catch(e){
        // Se o navegador não conseguir ler a duração, usa uma duração de segurança.
    }
    if(!beijoEmReproducao)return;
    temporizadorBeijo=setTimeout(()=>{
        beijoEmReproducao=false;
        definirAnimacaoCabecalho(animacaoNormalAtual(),true);
    },duracao);
}

function trocarAnimacaoDoTema(escuro){
    temaEscuro=escuro;
    clearTimeout(temporizadorBeijo);
    beijoEmReproducao=false;
    definirAnimacaoCabecalho(animacaoNormalAtual(),true);
}

animacaoCabecalho.addEventListener('click',reproduzirBeijo);
animacaoCabecalho.addEventListener('keydown',evento=>{
    if(evento.key==='Enter'||evento.key===' '){
        evento.preventDefault();
        reproduzirBeijo();
    }
});
const temaBotao=$('botao-tema');
temaBotao.onclick=()=>{
    const escuro=document.body.classList.toggle('tema-escuro');
    trocarAnimacaoDoTema(escuro);
    temaBotao.textContent=escuro?'☀️':'🌙';
    temaBotao.setAttribute('aria-label',escuro?'Ativar tema claro':'Ativar tema escuro');
    document.querySelector('meta[name="theme-color"]').content=escuro?'#171321':'#fff5f7';
};
const musica=$('musica'),musicaBotao=$('botao-musica');
const faixasMusicais=[{"nome": "01 - Cafe de Carinhos", "arquivo": "01 - Cafe de Carinhos.mp3"}, {"nome": "02 - Dois Coracoes e um Cafe", "arquivo": "02 - Dois Coracoes e um Cafe.mp3"}, {"nome": "03 - Abraco de Algodao", "arquivo": "03 - Abraco de Algodao.mp3"}, {"nome": "04 - Encontro sob as Estrelas", "arquivo": "04 - Encontro sob as Estrelas.mp3"}, {"nome": "05 - Nosso Cantinho de Paz", "arquivo": "05 - Nosso Cantinho de Paz.mp3"}];
let faixaAtual=-1;
const listaMusicas=$('lista-musicas');
function atualizarMusica(){
 musicaBotao.classList.toggle('tocando',!musica.paused);
 $('alternar-musica').textContent=musica.paused?'▶ Tocar aleatório':'⏸ Pausar';
 document.querySelectorAll('.faixa-musica').forEach((b,i)=>{
  b.classList.toggle('ativa',i===faixaAtual);
  b.setAttribute('aria-pressed',String(i===faixaAtual));
 });
}
function selecionarProximaAleatoria(){
 if(faixasMusicais.length===1)return 0;
 let i;do{i=Math.floor(Math.random()*faixasMusicais.length)}while(i===faixaAtual);
 return i;
}
async function tocarFaixa(i){
 faixaAtual=i;
 const faixa=faixasMusicais[i];
 faixa.tentativaAlternativa=false;
 musica.src=encodeURI(faixa.arquivo);
 $('musica-atual').textContent='🎵 '+faixa.nome;
 atualizarMusica();
 try{await musica.play();}catch(e){$('musica-atual').textContent='Toque em ▶ para iniciar a música';}
 atualizarMusica();
}
faixasMusicais.forEach((faixa,i)=>{
 const b=document.createElement('button');b.type='button';b.className='faixa-musica';
 b.textContent='♡ '+faixa.nome;b.addEventListener('click',()=>tocarFaixa(i));
 listaMusicas.appendChild(b);
});
function fecharNuvem(){$('janela-musicas').hidden=true;musicaBotao.setAttribute('aria-expanded','false');}
musicaBotao.onclick=()=>{
 const nuvem=$('janela-musicas');nuvem.hidden=!nuvem.hidden;
 musicaBotao.setAttribute('aria-expanded',String(!nuvem.hidden));
};
$('fechar-musicas').onclick=fecharNuvem;
$('alternar-musica').onclick=async()=>{
 if(!musica.paused)musica.pause();
 else if(faixaAtual<0)await tocarFaixa(selecionarProximaAleatoria());
 else try{await musica.play();}catch(e){$('musica-atual').textContent='Não foi possível tocar. Confira os arquivos MP3.';}
 atualizarMusica();
};
$('proxima-musica').onclick=()=>tocarFaixa(selecionarProximaAleatoria());
// Se o arquivo sem acentos não existir, tenta automaticamente o nome com acentos.
const nomesComAcentos=[
 '01 - Café de Carinhos.mp3',
 '02 - Dois Corações e um Café.mp3',
 '03 - Abraço de Algodão.mp3',
 '04 - Encontro sob as Estrelas.mp3',
 '05 - Nosso Cantinho de Paz.mp3'
];
musica.addEventListener('error',async()=>{
 if(faixaAtual<0)return;
 const faixa=faixasMusicais[faixaAtual];
 if(!faixa.tentativaAlternativa){
  faixa.tentativaAlternativa=true;
  musica.src=encodeURI(nomesComAcentos[faixaAtual]);
  try{await musica.play();}catch(e){}
 }else{
  $('musica-atual').textContent='Arquivo não encontrado: confira o nome da música no GitHub.';
 }
});
musica.addEventListener('ended',()=>tocarFaixa(selecionarProximaAleatoria()));
musica.addEventListener('play',atualizarMusica);
musica.addEventListener('pause',atualizarMusica);
musica.volume=.35;

/* Abre e fecha os planos no mesmo lugar, sem interferir nos botões de pagamento. */
const botaoAbrirPlanos=$('abrir-planos'), conteudoPlanos=$('conteudo-planos'), botaoFecharPlanos=$('fechar-planos');
function alternarPlanos(abrir){
  conteudoPlanos.hidden=!abrir;
  botaoAbrirPlanos.setAttribute('aria-expanded',String(abrir));
  if(abrir)botaoFecharPlanos.focus();else botaoAbrirPlanos.focus();
}
botaoAbrirPlanos.addEventListener('click',()=>alternarPlanos(true));
botaoFecharPlanos.addEventListener('click',()=>alternarPlanos(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!conteudoPlanos.hidden)alternarPlanos(false)});
/* Checkout dos planos: habilitado para teste integrado; publicar somente após validação de pagamento e liberação do plano. */
const PAGAMENTOS_VALIDADOS=true;
async function iniciarCompraCasal(plano){
  if(!PAGAMENTOS_VALIDADOS){$('status-pagamentos').textContent='Pagamentos ainda em validação. Nenhuma cobrança foi iniciada.';return;}
  if(!historiaAtual?.historia_id){$('status-pagamentos').textContent='Selecione uma história do casal antes de comprar.';return;}
  const {data:{session},error:erroSessao}=await db.auth.getSession();
  if(erroSessao||!session?.access_token){$('status-pagamentos').textContent='Faça login novamente para continuar.';return;}
  const resposta=await fetch(SUPABASE_URL+'/functions/v1/criar-checkout-casal',{
    method:'POST',
    headers:{'Content-Type':'application/json','apikey':SUPABASE_KEY,'Authorization':'Bearer '+session.access_token},
    body:JSON.stringify({historia_id:historiaAtual.historia_id,plano})
  });
  const dados=await resposta.json().catch(()=>({}));
  if(!resposta.ok||!/^https:\/\//i.test(dados.url||''))throw new Error(dados.erro||'Não foi possível preparar o pagamento.');
  const destino=new URL(dados.url);
  if(destino.protocol!=='https:')throw new Error('Endereço de pagamento inválido.');
  window.location.assign(destino.href);
}
for(const [id,plano] of [['comprar-essencial','essencial'],['comprar-memorias','memorias']]){
  const b=$(id);
  b.disabled=!PAGAMENTOS_VALIDADOS;
  if(PAGAMENTOS_VALIDADOS)b.textContent='Comprar agora';
  b.addEventListener('click',async()=>{
    b.disabled=true;
    $('status-pagamentos').textContent='Preparando pagamento...';
    try{await iniciarCompraCasal(plano)}catch(e){$('status-pagamentos').textContent=e.message||String(e)}
    finally{b.disabled=!PAGAMENTOS_VALIDADOS;}
  });
}
const redirectTo=location.origin+location.pathname;
botao('login-google',async()=>{if(!db)return;const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo}});if(error)throw error;});
botao('sair-conta',async()=>{await window.nhPush?.beforeSignOut();const {error}=await db.auth.signOut();if(error)throw error;await mostrarSessao(null);});
let sessaoId=0,sessaoInicializada=false;
async function mostrarSessao(u){
 if(u&&window.nhAccessCheck&&!(await window.nhAccessCheck(u))){
  if(usuario)await mostrarSessao(null);
  $('login-painel').hidden=false;
  return;
 }
 const anterior=usuario?.id||null,proximo=u?.id||null;
 // Supabase may repeat SIGNED_IN on focus or token restoration. Do not rebuild
 // settings, navigation, galleries, recording drafts or live chat for the same account.
 if(sessaoInicializada&&anterior===proximo){usuario=u;return;}
 if(anterior&&proximo&&anterior!==proximo){await mostrarSessao(null);return mostrarSessao(u);}
 sessaoInicializada=true;const token=++sessaoId;usuario=u;window.dispatchEvent(new CustomEvent('nh-sessao',{detail:u}));window.nhPreferencias?.entrar(u);$('login-painel').hidden=!!u;$('conteudo-privado').style.display=u?'block':'none';$('barra-conta').style.display=u?'flex':'none';musicaBotao.style.display=u?'flex':'none';$('botao-configuracoes').style.display=u?'flex':'none';if(!u){clearInterval(conexaoMonitorTimer);conexaoMonitorTimer=null;conexaoPedidosAnterior=null;$('janela-configuracoes').hidden=true;historiaAtual=null;historias=[];perfil=null;modoAtual=null;soloStoryId=null;atualizarInterfaceModo();mascoteDesligar();chatDesligar();vozDesligar();cinemaDesligar();$('abrir-chat').hidden=true;$('janela-chat').hidden=true;musica.pause();fecharNuvem();fotosUrls.forEach(url=>URL.revokeObjectURL(url));fotosUrls=[];nhFotosCache.clear();nhGaleriaStory=null;nhFotoObserver?.disconnect();limpar($('galeria'));++nhFotosGeracao;nhFotosPendentes.clear();return;}$('janela-configuracoes').hidden=true;$('dados-conta').textContent=u.email||'Conectado';aviso('');
 try{
  await Promise.all([carregarPerfil(),carregarModoUsuario(),window.nhPreferencias?.prontas()]);
  if(token!==sessaoId)return;
  carregarPedidos().catch(e=>{if(token===sessaoId)erro(e)});
  iniciarMonitorConexoes();
  await carregarHistorias(true);
  if(token!==sessaoId)return;
  if(modoAtual==='solo'&&soloStoryId)selecionarHistoriaSolo(soloStoryId).catch(e=>{if(token===sessaoId)erro(e)});
  if(!historiaAtual||$('historia-painel').hidden)$('janela-configuracoes').hidden=false;
  else window.nhPreferencias?.navegar()
 }catch(e){
  if(token===sessaoId){$('janela-configuracoes').hidden=false;erro(e)}
 }
}
async function iniciar(){ $('modo-seletor').hidden=true;$('login-painel').hidden=false;if(!db){$('mensagem-login').textContent='Falha ao carregar o login. Atualize a página.';return;}const login=$('login-google'),msg=$('mensagem-login');login.disabled=true;login.setAttribute('aria-busy','true');msg.textContent='Verificando sua sessão…';try{const {data,error}=await db.auth.getSession();if(error)throw error;await mostrarSessao(data?.session?.user||null);msg.textContent='';}catch(e){msg.textContent='Não foi possível verificar sua sessão. Confira a conexão e tente novamente.';}finally{login.disabled=false;login.removeAttribute('aria-busy')}db.auth.onAuthStateChange((event,session)=>{
 const next=session?.user||null;
 // Run application work outside the auth callback, which may hold an auth lock.
 if(event==='SIGNED_IN'||event==='SIGNED_OUT'){if(sessaoInicializada&&(usuario?.id||null)===(next?.id||null)){usuario=next;return;}setTimeout(()=>mostrarSessao(next).catch(erro),0);}
 else if((event==='TOKEN_REFRESHED'||event==='USER_UPDATED')&&next?.id===usuario?.id)usuario=next;
});}
window.addEventListener('DOMContentLoaded',()=>iniciar().finally(()=>window.nhStarted?.()),{once:true});


/* Nosso Chat: mensagens privadas com Supabase Realtime. */
let chatCanal=null,chatHistoriaId=null;
const chatStatus=t=>{$('chat-status').textContent=t||''};
function chatDesligar(){window.nhChat?.reset();if(chatCanal&&db)db.removeChannel(chatCanal);chatCanal=null;chatHistoriaId=null;$('chat-mensagens').replaceChildren();}
function chatNomeUsuario(id){return id===usuario?.id?(perfil?.username||historiaAtual?.meu_nome||'Você'):id===historiaAtual?.parceiro_id?(historiaAtual.parceiro_nome||'Meu amor'):'Meu amor';}
function chatAvatarUsuario(id){return window.nhProfilePhotos?.url(id)||'Cinnamoroll.png';}
function chatRenderMensagem(m){
 const area=$('chat-mensagens');if(area.querySelector('[data-chat-id="'+m.id+'"]'))return;
 const pertoFim=area.scrollHeight-area.scrollTop-area.clientHeight<95;
 area.querySelector('.nh-chat-empty')?.remove();
 const date=new Date(m.created_at),day=d=>[d.getFullYear(),d.getMonth(),d.getDate()].join('-'),key=day(date);
 const prior=area.querySelectorAll('.chat-linha[data-chat-id]'),previous=prior.length?prior[prior.length-1]:null;
 const sameDay=previous?.dataset.nhChatDay===key;
 if(!sameDay){
  const now=new Date(),yesterday=new Date(now);yesterday.setDate(now.getDate()-1);
  const label=key===day(now)?'Hoje':key===day(yesterday)?'Ontem':date.toLocaleDateString('pt-BR',{day:'numeric',month:'long',...(date.getFullYear()!==now.getFullYear()?{year:'numeric'}:{})});
  const divider=elemento('div',label,'nh-chat-date');divider.dataset.nhChatDay=key;area.append(divider);
 }
 const linha=document.createElement('div');linha.className='chat-linha '+(m.sender_id===usuario?.id?'minha':'outra');linha.dataset.chatId=m.id;linha.dataset.createdAt=m.created_at;linha.dataset.nhChatDay=key;linha.dataset.nhChatSender=m.sender_id;
 if(sameDay&&previous?.dataset.nhChatSender===m.sender_id&&Math.abs(date.getTime()-Date.parse(previous.dataset.createdAt))<=180000){previous.classList.add('nh-chat-group-next');linha.classList.add('nh-chat-group-prev')}
 const foto=window.nhProfilePhotos?.avatar(m.sender_id,chatNomeUsuario(m.sender_id),'chat-foto')||elemento('span',chatNomeUsuario(m.sender_id).slice(0,1).toUpperCase(),'chat-foto nh-profile-avatar');
 const balao=document.createElement('div');balao.className='chat-balao';
 const nome=elemento('div',chatNomeUsuario(m.sender_id),'chat-nome');nome.dataset.nhProfileChatName=m.sender_id;
 const texto=elemento('div',m.content||'','chat-texto');if(m.media_kind)texto.classList.add('nh-chat-media-label');
 const meta=elemento('div',undefined,'nh-chat-meta'),hora=elemento('time',date.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),'chat-hora');hora.dateTime=m.created_at;hora.title=date.toLocaleString('pt-BR');meta.append(hora);
 balao.append(nome,texto,meta);linha.append(foto,balao);area.append(linha);window.nhChat?.decorate(linha,m);if(pertoFim)area.scrollTop=area.scrollHeight;
}
async function chatCarregarPerfis(id){if(chatHistoriaId===id)window.nhProfilePhotos?.sync();}
// Chat implementation: loaded before session initiation resolves.
async function chatCarregarMensagens(id){return window.nhChat?.load(id,true)}
async function chatConectarHistoria(){return window.nhChat?.connect()}
$('abrir-chat').onclick=async()=>{if(modoAtual==='solo'&&(!nhSoloMensagemRevelada||document.body.dataset.aba!=='mensagem'))return;const abrir=$('janela-chat').hidden,mobile=!!window.nhMobileUX?.active();if(mobile&&!abrir)return;$('janela-chat').hidden=!abrir;$('abrir-chat').setAttribute('aria-expanded',String(abrir));if(abrir){await chatConectarHistoria();if(!mobile&&!$('janela-chat').hidden)$('chat-texto-enviar').focus();}};
$('chat-fechar').onclick=()=>{$('janela-chat').hidden=true;$('abrir-chat').setAttribute('aria-expanded','false')};
$('chat-rodape').onsubmit=e=>{e.preventDefault();window.nhChat?.send()};
$('chat-texto-enviar').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('chat-rodape').requestSubmit()}});

/* Compartilhar memórias — adição isolada, sem alterar autenticação ou galeria */
(function(){
 const area=$('memorias-fotos'),status=$('memorias-status');
 const resultado=$('memorias-resultado'),previa=$('memorias-previa');
 const urlSite='https://nossahistoria-8zr.pages.dev/';
 let selecionada=null,imagemGerada=null,legendaGerada='';
 const falar=t=>{status.textContent=t;};
 function fotosDaGaleria(){return [...document.querySelectorAll('#galeria .item-foto img')];}
 function atualizarEscolha(){
  const fotos=fotosDaGaleria(),urls=fotos.map(img=>img.getAttribute('src')).filter(Boolean);
  if(selecionada&&!urls.includes(selecionada)){selecionada=null;resultado.hidden=true;}
  const existentes=new Map([...area.querySelectorAll('button[data-foto]')].map(b=>[b.dataset.foto,b]));
  if(!fotos.length){area.replaceChildren(elemento('p','Adicione uma foto em Nossas lembranças para começar.','muted'));return;}
  area.querySelectorAll(':scope > p').forEach(e=>e.remove());
  const ativos=new Set();
  fotos.forEach((img,i)=>{
   const chave=img.dataset.fotoPath||String(i),src=img.getAttribute('src')||'';
   ativos.add(chave);let b=existentes.get(chave);
   if(!b){b=elemento('button',undefined,'memoria-foto-opcao');b.type='button';b.dataset.foto=chave;area.append(b);}
   b.setAttribute('aria-label','Escolher foto '+(i+1));b.disabled=!src;
   b.setAttribute('aria-pressed',String(!!src&&src===selecionada));b.classList.toggle('selecionada',!!src&&src===selecionada);
   if(src){
    let mini=b.querySelector('img');
    if(!mini){mini=elemento('img');mini.decoding='async';mini.loading='eager';mini.alt='Foto '+(i+1);b.replaceChildren(mini);}
    mini.alt='Foto '+(i+1);if(mini.getAttribute('src')!==src)mini.src=src;
   }else if(!b.querySelector('span')){
    const aviso=elemento('span',img.alt==='Não foi possível abrir esta foto'?'Não foi possível carregar':'Carregando foto…');b.replaceChildren(aviso);
   }else b.querySelector('span').textContent=img.alt==='Não foi possível abrir esta foto'?'Não foi possível carregar':'Carregando foto…';
   b.onclick=()=>{if(!src)return;selecionada=src;resultado.hidden=true;atualizarEscolha();};
  });
  for(const [chave,b] of existentes)if(!ativos.has(chave))b.remove();window.nhPreferencias?.restaurarFoto();
 }
 // O src chega depois do download: observar só childList deixava as miniaturas vazias.
 const observador=new MutationObserver(atualizarEscolha);
 observador.observe($('galeria'),{childList:true,subtree:true,attributes:true,attributeFilter:['src','alt']});
 atualizarEscolha();
 function carregarImagem(src){return new Promise((resolve,reject)=>{
  const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Não foi possível abrir a imagem: '+src));im.src=src;
 });}
 function desenharCobrindo(ctx,img,x,y,w,h){
  const proporcao=Math.max(w/img.width,h/img.height),iw=img.width*proporcao,ih=img.height*proporcao;
  ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
 }
 function escreverCentral(ctx,texto,y,tamanho,cor,maxLargura,peso='bold'){
  ctx.fillStyle=cor;ctx.textAlign='center';ctx.textBaseline='middle';
  let f=tamanho;
  do{ctx.font=`${peso} ${f}px Arial, sans-serif`;f-=2;}while(ctx.measureText(texto).width>maxLargura&&f>26);
  ctx.fillText(texto,540,y);
 }
 function duracaoRelacionamento(data){
  const inicio=new Date(data),agora=new Date();
  if(!data||isNaN(inicio)||inicio>agora)return null;
  let anos=agora.getFullYear()-inicio.getFullYear();
  let marco=adicionarMeses(inicio,anos*12);
  if(marco>agora){anos--;marco=adicionarMeses(inicio,anos*12);}
  let meses=0;while(adicionarMeses(marco,1)<=agora){marco=adicionarMeses(marco,1);meses++;}
  const dias=Math.floor((agora-marco)/86400000);
  const partes=[];
  if(anos)partes.push(anos+' '+(anos===1?'ano':'anos'));
  if(meses)partes.push(meses+' '+(meses===1?'mês':'meses'));
  if(!anos&&!meses)partes.push(dias+' '+(dias===1?'dia':'dias'));
  return partes.join(' e ');
 }
 function baixar(blob){
  const u=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=u;a.download='nossa-memoria.png';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),10000);
 }
 async function gerar(){
  if(!historiaAtual){falar('Escolha uma história primeiro.');return;}
  if(!selecionada){falar('Escolha uma foto da galeria.');return;}
  const duracao=duracaoRelacionamento(historiaAtual.data_inicio);
  if(!duracao){falar('Configure primeiro a data de início do relacionamento no contador.');return;}
  const tema=document.querySelector('input[name="memorias-tema"]:checked').value;
  const nomes=`${historiaAtual.meu_nome} e ${historiaAtual.parceiro_nome}`;
  const bot=$('memorias-gerar');bot.disabled=true;falar('Gerando sua memória...');
  try{
   const foto=await carregarImagem(selecionada);
   const arquivosPorTema={claro:['template_hello_kitty.webp','template_hello_kitty.png'],escuro:['template_kuromi.webp','template_kuromi.png'],melody:['mymelodytemplate.webp','mymelodytemplate.png'],cinnamoroll:['cinnamorolltemplate.webp','cinnamorolltemplate.png']};
   const arquivos=arquivosPorTema[tema]||arquivosPorTema.claro;
   const estilosPorTema={claro:{fundo:'#fff5f7',cor:'#77364e',destaque:'#bd3267'},escuro:{fundo:'#171321',cor:'#f4eaff',destaque:'#e0b5ff'},melody:{fundo:'#fff5f7',cor:'#77364e',destaque:'#bd3267'},cinnamoroll:{fundo:'#f2f8ff',cor:'#3d5878',destaque:'#2f7fd1'}};
   const estilo=estilosPorTema[tema]||estilosPorTema.claro;
   let moldura=null;
   for(const arquivo of arquivos){
    try{moldura=await carregarImagem(arquivo);break;}catch(e){}
   }
   if(!moldura)throw new Error('Moldura não encontrada no GitHub: '+arquivos.join(' ou ')+'. Confira o nome do PNG enviado e aguarde alguns minutos após o envio, para o GitHub Pages publicar.');
   const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle=estilo.fundo;ctx.fillRect(0,0,1080,1920);
   // Abertura transparente dos templates: região da fotografia.
   ctx.save();ctx.beginPath();ctx.roundRect(64,222,952,1082,38);ctx.clip();
   desenharCobrindo(ctx,foto,64,222,952,1082);ctx.restore();
   ctx.drawImage(moldura,0,0,1080,1920);
   const cor=estilo.cor;
   const destaque=estilo.destaque;
   escreverCentral(ctx,nomes,1470,67,cor,920);
   escreverCentral(ctx,'estão juntos há',1570,42,cor,880,'normal');
   escreverCentral(ctx,duracao,1680,92,destaque,910);
   escreverCentral(ctx,'Crie sua história de amor ♡',1810,31,cor,850,'normal');
   escreverCentral(ctx,'nossahistoria-8zr.pages.dev/',1855,29,cor,950,'normal');
   const blob=await new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error('Falha ao gerar PNG')),'image/png'));
   imagemGerada=blob;
   previa.src=URL.createObjectURL(blob);
   legendaGerada=`💕 ${nomes} estão juntos há ${duracao}!\n\nNossa história merece ser lembrada. ❤️\n\nCrie também sua história de amor! 💌\n🔗 ${urlSite}`;
   $('memorias-legenda').textContent=legendaGerada;
   resultado.hidden=false;falar('Sua memória está pronta! ❤️');
  }catch(e){falar(e.message||String(e));}finally{bot.disabled=false;}
 }
 $('memorias-gerar').addEventListener('click',gerar);
 $('memorias-salvar').addEventListener('click',()=>{if(imagemGerada)baixar(imagemGerada);});
 $('memorias-copiar').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(legendaGerada);falar('Descrição e link copiados!');}
  catch(e){falar('Não foi possível copiar automaticamente. Selecione a descrição acima para copiar.');}
 });
 $('memorias-compartilhar').addEventListener('click',async()=>{
  if(!imagemGerada)return;
  const arquivo=new File([imagemGerada],'nossa-memoria.png',{type:'image/png'});
  try{
   if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[arquivo]}))){
    await navigator.share({files:[arquivo],text:legendaGerada,title:'Nossa História ❤️'});
   }else if(navigator.share){
    await navigator.share({text:legendaGerada,title:'Nossa História ❤️'});
    falar('O aplicativo não aceitou a imagem. Use Salvar imagem para publicá-la.');
   }else{
    baixar(imagemGerada);
    falar('Imagem salva. Copie a descrição e compartilhe no aplicativo desejado.');
   }
  }catch(e){if(e.name!=='AbortError')falar('Não foi possível compartilhar diretamente. Salve a imagem e copie a descrição.');}
 });
 document.querySelectorAll('input[name="memorias-tema"]').forEach(r=>r.addEventListener('change',()=>{resultado.hidden=true;}));
 atualizarEscolha();
})();


/* Áudio e vídeo: WebRTC; sinalização e permissões da história continuam no Supabase. */
let vozStory=null,vozCanal=null,vozChamada=null,vozPc=null,vozLocal=null,vozRemoto=null,vozPoll=null,vozRelogio=null,vozInicio=null,vozOcupado=false,vozSinaisPendentes=[],vozProcessados=new Set(),vozCriando=false;
let vozAceita=false,vozVersao=0,vozLendo=false,vozTipo='audio',vozFrontal=true,vozMidiaPromessa=null,vozOfertaEnviada=false,vozLimite=null;
let vozPeerPromessa=null,vozFilaSinais=Promise.resolve(),vozEmFila=new Set(),vozNegociacao=null,vozReconexaoTimer=null,vozTentativas=0,vozConexaoTimer=null,vozUltimaFalha=null,vozConexaoFalhou=false;
const vozRtcConfig=()=>({iceServers:window.NH_ICE_SERVERS||[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun2.l.google.com:19302']}],iceCandidatePoolSize:0});
const vozEl=id=>document.getElementById(id),vozAvisar=t=>{
 const status=vozEl('voz-status');
 if(status.textContent!==t)status.textContent=t;
 const central=vozEl('voz-estado-central')||vozEl('voz-sem-video')?.querySelector?.('span');
 if(central&&central.textContent!==t)central.textContent=t;
};
const vozToques={entrada:new Audio('toque-ligacao.mp3'),saida:new Audio('chamando-ligacao.mp3')};let vozToqueAtual=null;
Object.values(vozToques).forEach(a=>{a.loop=true;a.preload='none'});
function vozTocar(tipo){
 if(vozToqueAtual===tipo)return;
 for(const a of Object.values(vozToques)){a.pause();a.currentTime=0;}
 vozToqueAtual=tipo;
 if(tipo&&vozEl('nh-sons-avisos')?.checked!==false){const a=vozToques[tipo];a.volume=Number(vozEl('nh-volume-avisos')?.value??.5);a.play().catch(()=>{});}
}
document.addEventListener('pointerdown',()=>{if(vozToqueAtual&&vozEl('nh-sons-avisos')?.checked!==false)vozToques[vozToqueAtual].play().catch(()=>{})},{passive:true});
function vozTela(mostrar){vozEl('voz-tela').hidden=!mostrar;if(mostrar){vozEl('voz-tela').dataset.minimizada='false';vozEl('voz-minimizar').setAttribute('aria-expanded','true');vozEl('voz-minimizar').setAttribute('aria-label','Minimizar chamada');}else vozEl('voz-tela').classList.remove('nh-fullscreen');}
function vozBotoes(estado){
 const receber=estado==='tocando';vozEl('voz-atender').textContent='Atender';vozEl('voz-atender').hidden=!receber;vozEl('voz-recusar').hidden=!receber;
 for(const id of ['voz-microfone','voz-encerrar'])vozEl(id).hidden=receber;
 for(const id of ['voz-camera','voz-trocar-camera'])vozEl(id).hidden=receber||vozTipo!=='video';
 vozEl('voz-video-local').hidden=vozTipo!=='video';vozEl('voz-altofalante').hidden=receber;
}
function vozParceiro(){const id=historiaAtual?.parceiro_id;vozEl('voz-nome').textContent=historiaAtual?.parceiro_nome||'Meu amor ♡';vozEl('voz-avatar').src=id?chatAvatarUsuario(id):'Cinnamoroll.png';}
function vozCronometro(){if(!vozInicio)return;const t=Math.floor((Date.now()-vozInicio)/1000);vozEl('voz-tempo').textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}
function vozLimparMidia(){
 window.dispatchEvent(new Event('nh-call-cleared'));vozEl('voz-video-remoto').removeAttribute('data-nh-camera');
 ++vozVersao;clearTimeout(vozLimite);clearTimeout(vozReconexaoTimer);clearTimeout(vozConexaoTimer);vozLimite=vozReconexaoTimer=vozConexaoTimer=null;
 vozTocar(null);window.nhOcultarLigacao?.();clearInterval(vozRelogio);vozRelogio=null;vozInicio=null;vozAceita=false;vozOfertaEnviada=false;vozNegociacao=null;vozTentativas=0;vozUltimaFalha=null;vozConexaoFalhou=false;vozEl('voz-atender').disabled=false;
 vozPeerPromessa=vozMidiaPromessa=null;vozFilaSinais=Promise.resolve();vozEmFila=new Set();vozCriando=vozOcupado=false;
 if(vozPc){const peer=vozPc;vozPc=null;peer.onicecandidate=peer.ontrack=peer.onconnectionstatechange=peer.oniceconnectionstatechange=null;peer.close();}
 if(vozLocal){vozLocal.getTracks().forEach(t=>t.stop());vozLocal=null;}
 for(const id of ['voz-audio-remoto','voz-video-local','voz-video-remoto']){const media=vozEl(id);media.onloadeddata=null;media.srcObject=null;}
 vozRemoto=null;vozSinaisPendentes=[];vozProcessados.clear();vozEl('voz-tempo').textContent='00:00';vozEl('voz-sem-video').hidden=false;
 vozFrontal=true;
 const preview=vozEl('voz-video-local');
 if(preview.style)preview.style.transform='scaleX(-1)';
 vozEl('voz-microfone').setAttribute('aria-label','Silenciar microfone');
 vozEl('voz-camera').setAttribute('aria-label','Desativar câmera');
 vozEl('voz-microfone').setAttribute('aria-pressed','false');vozEl('voz-camera').setAttribute('aria-pressed','true');
}
const vozValida=(id,versao)=>!!usuario&&vozVersao===versao&&vozChamada?.id===id&&vozStory===vozChamada.story_id;
function vozErro(e){
 if(e?.name==='NotAllowedError'||e?.name==='PermissionDeniedError')return 'Permita o acesso ao microfone e à câmera no navegador.';
 if(e?.name==='NotFoundError'||e?.name==='DevicesNotFoundError')return 'Nenhum microfone ou câmera foi encontrado.';
 if(e?.name==='NotReadableError')return 'O microfone ou a câmera está em uso por outro aplicativo.';
 return e?.message||'Tente novamente.';
}
async function vozSinal(tipo,conteudo={},id=vozChamada?.id,versao=vozVersao){
 if(!vozValida(id,versao))throw new Error('Chamada encerrada.');
 const row={id:crypto.randomUUID(),call_id:id,story_id:vozChamada.story_id,sender_id:usuario.id,kind:tipo,payload:conteudo};
 let falha;
 // Keep the same ID when retrying a request whose response may have been lost.
 for(let tentativa=0;tentativa<3;tentativa++){
  if(!vozValida(id,versao))throw new Error('Chamada encerrada.');
  try{const {error}=await db.from('voz_sinais').insert(row);if(!error||error.code==='23505')return;falha=error;if(error.code==='42501')break;}
  catch(e){falha=e;}
  if(tentativa<2)await new Promise(r=>setTimeout(r,220*(tentativa+1)));
 }
 throw new Error(falha?.message||'A sinalização não respondeu.');
}
async function vozObterMidia(){
 if(vozLocal)return vozLocal;
 if(vozMidiaPromessa)return vozMidiaPromessa;
 if(!navigator.mediaDevices?.getUserMedia)throw new Error('Microfone e câmera exigem HTTPS e um navegador compatível.');
 if(!window.RTCPeerConnection)throw new Error('Este navegador não suporta chamadas. Abra no Chrome ou Safari atualizado.');
 const versao=vozVersao;
 const tarefa=(async()=>{
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:vozTipo==='video'?{facingMode:{ideal:'user'},width:{ideal:1280},height:{ideal:720}}:false});
  if(versao!==vozVersao){stream.getTracks().forEach(t=>t.stop());throw new Error('Chamada cancelada.');}
  vozLocal=stream;const local=vozEl('voz-video-local');local.srcObject=stream;local.muted=true;local.play().catch(()=>{});return stream;
 })();
 vozMidiaPromessa=tarefa;
 try{return await tarefa;}finally{if(vozMidiaPromessa===tarefa)vozMidiaPromessa=null;}
}
function vozConectado(peer){
 return peer?.connectionState==='connected'||(!peer?.connectionState&&['connected','completed'].includes(peer?.iceConnectionState));
}
function vozVigiarConexao(id,versao){
 if(!vozValida(id,versao)||vozConectado(vozPc)||vozConexaoFalhou)return;
 if(!vozReconexaoTimer&&vozChamada.caller_id===usuario.id&&vozTentativas<1)vozReconexaoTimer=setTimeout(async()=>{
  vozReconexaoTimer=null;if(!vozValida(id,versao)||vozConectado(vozPc))return;
  if(vozChamada.caller_id===usuario.id&&vozTentativas<1&&!vozOcupado){
   vozTentativas++;vozAvisar('Reconectando…');await vozOferecer(true);
  }else if(vozChamada.caller_id===usuario.id&&vozOcupado){vozVigiarConexao(id,versao);return;}
  if(!vozValida(id,versao)||vozConectado(vozPc))return;
  vozAvisar('Tentando estabelecer a conexão…');
 },12000);
 if(!vozConexaoTimer)vozConexaoTimer=setTimeout(()=>{
  vozConexaoTimer=null;
  if(!vozValida(id,versao)||vozConectado(vozPc))return;
  vozConexaoFalhou=true;vozTocar(null);vozAvisar('Não foi possível conectar os aparelhos. Encerre e tente novamente ou use outra rede.');
 },40000);
}
function vozEstadoPeer(peer,id,versao){
 if(vozPc!==peer||!vozValida(id,versao))return;
 if(vozConectado(peer)){
  vozTocar(null);clearTimeout(vozLimite);clearTimeout(vozReconexaoTimer);clearTimeout(vozConexaoTimer);
  vozLimite=vozReconexaoTimer=vozConexaoTimer=null;vozTentativas=0;vozUltimaFalha=null;vozConexaoFalhou=false;window.nhOcultarLigacao?.();
  vozAvisar('Conectados ♡');if(!vozInicio){vozInicio=Date.now();vozRelogio=setInterval(vozCronometro,1000);}
 }else if(['failed','disconnected'].includes(peer.connectionState)||['failed','disconnected'].includes(peer.iceConnectionState)){
  vozTocar(null);if(!vozConexaoFalhou){vozAvisar('Conexão instável. Tentando reconectar…');vozVigiarConexao(id,versao);}
 }
}
async function vozCriarPeer(){
 if(vozPc)return vozPc;if(vozPeerPromessa)return vozPeerPromessa;
 const versao=vozVersao,id=vozChamada?.id;
 const tarefa=(async()=>{
  const stream=await vozObterMidia();if(!vozValida(id,versao))throw new Error('Chamada cancelada.');
  if(vozPc)return vozPc;
  const peer=new RTCPeerConnection(vozRtcConfig());vozPc=peer;
  stream.getTracks().forEach(t=>peer.addTrack(t,stream));
  peer.onicecandidate=e=>{
   if(e.candidate&&vozPc===peer&&vozValida(id,versao))vozSinal('ice',e.candidate.toJSON(),id,versao).catch(()=>{if(vozValida(id,versao))vozUltimaFalha='Sinal de rede não confirmado.';});
  };
  peer.ontrack=e=>{
   if(vozPc!==peer||!vozValida(id,versao))return;
   // Preserve the same stream when audio and video arrive in separate events.
   if(!vozRemoto)vozRemoto=new MediaStream();
   for(const track of [...(e.streams?.[0]?.getTracks()||[]),e.track])if(!vozRemoto.getTracks().includes(track))vozRemoto.addTrack(track);
   const video=vozTipo==='video',media=vozEl(video?'voz-video-remoto':'voz-audio-remoto');
   media.muted=false;if(media.srcObject!==vozRemoto)media.srcObject=vozRemoto;
   if(video&&e.track.kind==='video'){media.dataset.nhCamera='true';e.track.addEventListener('unmute',()=>{if(vozPc===peer)vozEl('voz-sem-video').hidden=true;},{once:true});}
   media.onloadeddata=()=>{if(vozPc===peer&&video&&media.videoWidth)vozEl('voz-sem-video').hidden=true;};
   media.play().catch(()=>{if(vozPc===peer)vozAvisar('Toque em Ativar áudio para ouvir.');});
  };
  peer.onconnectionstatechange=peer.oniceconnectionstatechange=()=>vozEstadoPeer(peer,id,versao);
  return peer;
 })();
 vozPeerPromessa=tarefa;
 try{return await tarefa;}finally{if(vozPeerPromessa===tarefa)vozPeerPromessa=null;}
}
// Include the first gathered candidates in SDP as a second delivery path;
 // trickle ICE continues in parallel for slower networks.
function vozEsperarIce(peer){
 if(peer.iceGatheringState==='complete'||typeof peer.addEventListener!=='function')return Promise.resolve();
 return new Promise(resolve=>{
  let timer;const finish=()=>{clearTimeout(timer);peer.removeEventListener('icegatheringstatechange',change);resolve();};
  const change=()=>{if(peer.iceGatheringState==='complete'||peer.signalingState==='closed')finish();};
  peer.addEventListener('icegatheringstatechange',change);timer=setTimeout(finish,850);change();
 });
}
function vozIceCompativel(peer,c){
 if(!peer.remoteDescription)return false;
 const fragment=c.usernameFragment;
 if(!fragment)return true;const fragments=[...String(peer.remoteDescription.sdp||'').matchAll(/^a=ice-ufrag:([^\r\n]+)/gm)].map(m=>m[1].trim());
 return !fragments.length||fragments.includes(fragment);
}
async function vozAdicionarIce(peer,c){
 if(!vozIceCompativel(peer,c)){if(vozSinaisPendentes.length<300)vozSinaisPendentes.push(c);return;}
 try{await peer.addIceCandidate(new RTCIceCandidate(c));}
 catch(e){if(!peer.remoteDescription&&vozSinaisPendentes.length<300)vozSinaisPendentes.push(c);else vozUltimaFalha='Um candidato de rede não pôde ser aplicado.';}
}
async function vozEsvaziarIce(peer){
 const pendentes=vozSinaisPendentes.splice(0);
 for(const c of pendentes){if(vozPc!==peer)return;await vozAdicionarIce(peer,c);}
}
async function vozAplicarSinal(s,id,versao){
 if(!vozValida(id,versao)||!vozAceita)return false;
 if(s.kind==='ice'){
  if(!vozPc){if(vozSinaisPendentes.length<300)vozSinaisPendentes.push(s.payload);return true;}
  await vozAdicionarIce(vozPc,s.payload);return true;
 }
 if(s.kind==='offer'){
  const peer=await vozCriarPeer();if(!vozValida(id,versao)||vozPc!==peer)return false;
  if(peer.signalingState==='have-local-offer')return false;
  await peer.setRemoteDescription(new RTCSessionDescription(s.payload));if(!vozValida(id,versao)||vozPc!==peer)return false;
  // First install the offer, then previously received candidates, then answer.
  await vozEsvaziarIce(peer);
  const answer=await peer.createAnswer();await peer.setLocalDescription(answer);await vozEsperarIce(peer);
  if(!vozValida(id,versao)||vozPc!==peer)return false;
  await vozSinal('answer',{...peer.localDescription.toJSON(),nh_reply_to:s.payload.nh_negotiation_id||null},id,versao);
  vozVigiarConexao(id,versao);return true;
 }
 if(s.kind==='answer'){
  const peer=vozPc;if(!peer)return false;
  if(s.payload.nh_reply_to&&vozNegociacao&&s.payload.nh_reply_to!==vozNegociacao)return true;
  if(peer.signalingState!=='have-local-offer')return peer.remoteDescription?.sdp===s.payload.sdp;
  await peer.setRemoteDescription(new RTCSessionDescription(s.payload));if(!vozValida(id,versao)||vozPc!==peer)return false;
  await vozEsvaziarIce(peer);return true;
 }
 return true;
}
function vozProcessarSinal(s){
 if(!s||!vozChamada||s.call_id!==vozChamada.id||s.sender_id===usuario?.id||!vozAceita||vozProcessados.has(s.id)||vozEmFila.has(s.id))return Promise.resolve();
 const id=vozChamada.id,versao=vozVersao,fila=vozEmFila;fila.add(s.id);
 // Realtime and polling may deliver the same signal or ICE ahead of SDP.
 // Serialize every operation on the peer; mark it only after handling it.
 const tarefa=vozFilaSinais.catch(()=>{}).then(async()=>{
  if(!vozValida(id,versao)||!vozAceita||vozProcessados.has(s.id))return;
  try{if(await vozAplicarSinal(s,id,versao)&&vozValida(id,versao))vozProcessados.add(s.id);}
  catch(e){if(vozValida(id,versao)){vozUltimaFalha=vozErro(e);vozAvisar('Tentando restabelecer a sinalização…');}}
 }).finally(()=>fila.delete(s.id));
 vozFilaSinais=tarefa;return tarefa;
}
async function vozLerSinais(){
 if(!vozChamada||!vozAceita)return;const id=vozChamada.id,versao=vozVersao;
 try{const {data,error}=await db.from('voz_sinais').select('*').eq('call_id',id).neq('sender_id',usuario.id).order('created_at',{ascending:true}).limit(300);
  if(error||!vozValida(id,versao))return;
  for(const s of data||[]){if(!vozValida(id,versao))return;await vozProcessarSinal(s);}
 }catch{}
}
async function vozOferecer(restart=false){
 if(!vozAceita||(!restart&&vozOfertaEnviada)||vozOcupado||vozChamada?.status!=='ativa')return;
 const id=vozChamada.id,versao=vozVersao;vozOcupado=true;
 const tarefa=vozFilaSinais.catch(()=>{}).then(async()=>{
  if(!vozValida(id,versao))return;
  try{
   const peer=await vozCriarPeer();if(!vozValida(id,versao)||vozPc!==peer)return;
   if(restart&&vozConectado(peer))return;
   if(restart&&typeof peer.restartIce==='function')peer.restartIce();
   const negotiation=crypto.randomUUID(),offer=await peer.createOffer(restart?{iceRestart:true}:undefined);
   if(!vozValida(id,versao)||vozPc!==peer)return;
   vozNegociacao=negotiation;await peer.setLocalDescription(offer);await vozEsperarIce(peer);
   if(!vozValida(id,versao)||vozPc!==peer)return;
   await vozSinal('offer',{...peer.localDescription.toJSON(),nh_negotiation_id:negotiation},id,versao);
   if(!vozValida(id,versao))return;vozOfertaEnviada=true;if(!vozConectado(peer))vozAvisar(restart?'Reconectando…':'Conectando…');
   vozVigiarConexao(id,versao);
  }catch(e){if(vozValida(id,versao)){vozUltimaFalha=vozErro(e);vozAvisar('Tentando restabelecer a sinalização…');vozVigiarConexao(id,versao);}}
 });
 vozFilaSinais=tarefa;
 try{await tarefa;}finally{if(vozVersao===versao)vozOcupado=false;}
}
function vozAgendarToque(c){
 clearTimeout(vozLimite);const id=c.id,versao=vozVersao;
 vozLimite=setTimeout(async()=>{
  if(!vozValida(id,versao))return;
  try{const {data,error}=await db.from('voz_chamadas').update({status:'encerrada',ended_at:new Date().toISOString()}).eq('id',id).eq('status','tocando').select('id').maybeSingle();
   if(error||!vozValida(id,versao))return;if(data){vozChamada=null;vozLimparMidia();vozTela(false);}else await vozLerChamada();
  }catch{}
 },Math.max(0,60000-(Date.now()-Date.parse(c.created_at))));
}
async function vozLerChamada(){
 if(!vozStory||!usuario||vozCriando||vozLendo)return;vozLendo=true;const story=vozStory,me=usuario.id,versaoLida=vozVersao,chamadaLida=vozChamada?.id;
 try{
  const {data,error}=await db.from('voz_chamadas').select('*').eq('story_id',story).in('status',['tocando','ativa']).order('created_at',{ascending:false}).limit(1);
  if(error||story!==vozStory||usuario?.id!==me||vozVersao!==versaoLida||vozCriando||(vozChamada&&vozChamada.id!==chamadaLida))return;const c=data?.[0];
  if(!c){if(vozChamada){vozChamada=null;vozLimparMidia();vozTela(false);}return;}
  if(vozChamada&&vozChamada.id!==c.id){vozLimparMidia();vozChamada=null;}
  const nova=!vozChamada;
  if(nova){vozChamada=c;vozTipo=c.media_type==='video'?'video':'audio';vozParceiro();vozTela(true);vozBotoes('tocando');if(c.status==='tocando')vozAgendarToque(c);}
  // A slower poll must not overwrite a successful local accept.
  if(vozChamada?.status==='ativa'&&c.status==='tocando'&&vozAceita)return;
  vozChamada=c;
  if(c.status==='tocando'){
   if(c.caller_id!==me){vozBotoes('tocando');vozAvisar(vozTipo==='video'?'Videochamada recebida':'Seu amor está ligando ♡');vozTocar('entrada');window.nhNotificarLigacao?.(c);}
   else{vozBotoes('ligando');vozAvisar('Chamando seu amor…');vozTocar('saida');}
  }else{
   vozTocar(null);window.nhOcultarLigacao?.();clearTimeout(vozLimite);vozLimite=null;
   if(!vozAceita){vozBotoes('tocando');vozEl('voz-atender').textContent='Ligar novamente';vozAvisar('A chamada anterior foi interrompida. Toque para ligar novamente.');return;}
   vozBotoes('ligando');if(c.caller_id===me)await vozOferecer();await vozLerSinais();vozVigiarConexao(c.id,vozVersao);
  }
 }catch(e){if(story===vozStory&&vozChamada)vozUltimaFalha=vozErro(e);}
 finally{vozLendo=false;}
}
async function vozIniciar(tipo='audio'){
 if(vozCriando)return;if(!usuario||!historiaAtual?.historia_id){chatStatus('Abra a história do casal antes de ligar.');return;}
 if(!vozStory)await vozConectarHistoria();if(!vozStory||!usuario)return;
 if(vozChamada){vozTela(true);return;}
 vozCriando=true;vozTipo=tipo==='video'?'video':'audio';const story=vozStory,me=usuario.id,versao=vozVersao;
 vozParceiro();vozTela(true);vozBotoes('ligando');vozAvisar('Preparando chamada…');
 try{
  const {data:existente,error:consulta}=await db.from('voz_chamadas').select('id').eq('story_id',story).in('status',['tocando','ativa']).limit(1);
  if(versao!==vozVersao||story!==vozStory||usuario?.id!==me)return;
  if(consulta)throw consulta;
  if(existente?.length){vozCriando=false;await vozLerChamada();return;}
  await vozObterMidia();if(versao!==vozVersao||story!==vozStory||usuario?.id!==me)return;
  const {data,error}=await db.from('voz_chamadas').insert({story_id:story,caller_id:me,status:'tocando',media_type:vozTipo}).select().single();if(error)throw error;
  if(versao!==vozVersao||story!==vozStory||usuario?.id!==me){await db.from('voz_chamadas').update({status:'encerrada',ended_at:new Date().toISOString()}).eq('id',data.id).eq('status','tocando');return;}
  vozChamada=data;vozAceita=true;vozParceiro();vozTela(true);vozBotoes('ligando');vozAvisar('Chamando seu amor…');vozTocar('saida');vozAgendarToque(data);
 }catch(e){if(story===vozStory&&usuario?.id===me&&versao===vozVersao){vozLimparMidia();vozTela(true);vozBotoes('ligando');vozAvisar('Não foi possível ligar: '+vozErro(e));}}
 finally{if(vozVersao===versao)vozCriando=false;}
}
async function vozAtender(){
 if(!vozChamada||vozOcupado)return;const c=vozChamada,versao=vozVersao;
 if(c.status==='ativa'&&!vozAceita){const tipo=c.media_type;await vozEncerrar();if(usuario&&vozStory===c.story_id)await vozIniciar(tipo);return;}
 vozOcupado=true;vozEl('voz-atender').disabled=true;
 try{
  vozTipo=c.media_type==='video'?'video':'audio';vozAvisar(vozTipo==='video'?'Preparando microfone e câmera…':'Preparando microfone…');
  await vozCriarPeer();if(!vozValida(c.id,versao))return;
  const {data,error}=await db.from('voz_chamadas').update({status:'ativa'}).eq('id',c.id).eq('status','tocando').select().maybeSingle();
  if(error)throw error;if(!data)throw new Error('A ligação foi encerrada antes de atender.');
  if(!vozValida(c.id,versao))return;
  vozAceita=true;vozChamada=data;clearTimeout(vozLimite);vozLimite=null;vozTocar(null);window.nhOcultarLigacao?.();vozBotoes('ligando');vozAvisar('Conectando…');vozVigiarConexao(c.id,versao);
 }catch(e){if(vozValida(c.id,versao)){vozLimparMidia();vozChamada=c;vozBotoes('tocando');vozAgendarToque(c);vozAvisar('Não foi possível atender: '+vozErro(e));vozTocar('entrada');}}
 finally{if(vozVersao===versao){vozOcupado=false;vozEl('voz-atender').disabled=false;}}
 if(vozValida(c.id,versao)&&vozAceita){if(c.caller_id===usuario?.id)await vozOferecer();else await vozLerSinais();}
}
async function vozEncerrar(){
 const c=vozChamada;vozChamada=null;vozLimparMidia();vozEl('voz-atender').disabled=false;vozTela(false);
 if(document.fullscreenElement===vozEl('voz-tela'))document.exitFullscreen().catch(()=>{});
 if(c){try{const {error}=await db.from('voz_chamadas').update({status:'encerrada',ended_at:new Date().toISOString()}).eq('id',c.id).in('status',['tocando','ativa']);if(error)console.warn('Não foi possível finalizar a sinalização:',error.message);}catch(e){console.warn('Não foi possível finalizar a sinalização:',e?.message);}}
}
function vozDesligar(){clearInterval(vozPoll);vozPoll=null;if(vozCanal&&db)db.removeChannel(vozCanal);vozCanal=null;vozStory=null;if(vozChamada)vozEncerrar().catch(()=>{});else{vozLimparMidia();vozTela(false);}}
async function vozConectarHistoria(){
 const story=historiaAtual?.historia_id;if(!story){vozDesligar();return;}if(vozStory===story)return;vozDesligar();vozStory=story;
 vozCanal=db.channel('voz-notificacoes-'+story).on('postgres_changes',{event:'*',schema:'public',table:'voz_chamadas',filter:'story_id=eq.'+story},()=>vozLerChamada()).on('postgres_changes',{event:'INSERT',schema:'public',table:'voz_sinais',filter:'story_id=eq.'+story},e=>vozProcessarSinal(e.new)).subscribe(status=>{if(status==='SUBSCRIBED')vozLerChamada().catch(()=>{});});
 let idle=0;vozPoll=setInterval(()=>{if(vozChamada||(!document.hidden&&++idle%3===0))vozLerChamada().catch(()=>{});},1500);await vozLerChamada();
}
window.addEventListener('online',()=>{if(vozStory){vozLerChamada();if(vozChamada?.status==='ativa'&&vozAceita){vozConexaoFalhou=false;vozTentativas=0;vozVigiarConexao(vozChamada.id,vozVersao);}}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&vozStory)vozLerChamada();});
vozEl('chat-ligar').onclick=()=>vozIniciar('audio');vozEl('chat-video').onclick=()=>vozIniciar('video');vozEl('voz-atender').onclick=()=>vozAtender();vozEl('voz-recusar').onclick=vozEl('voz-encerrar').onclick=()=>vozEncerrar();
vozEl('voz-microfone').onclick=()=>{const t=vozLocal?.getAudioTracks()[0];if(!t)return;t.enabled=!t.enabled;vozEl('voz-microfone').setAttribute('aria-pressed',String(!t.enabled));vozEl('voz-microfone').setAttribute('aria-label',t.enabled?'Silenciar microfone':'Ativar microfone');};
vozEl('voz-camera').onclick=()=>{const t=vozLocal?.getVideoTracks()[0];if(!t)return;t.enabled=!t.enabled;vozEl('voz-camera').setAttribute('aria-pressed',String(t.enabled));vozEl('voz-camera').setAttribute('aria-label',t.enabled?'Desativar câmera':'Ativar câmera');};
vozEl('voz-trocar-camera').onclick=async()=>{if(!vozLocal?.getVideoTracks().length)return;const versao=vozVersao;vozFrontal=!vozFrontal;let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:vozFrontal?'user':'environment'}}});if(versao!==vozVersao){stream.getTracks().forEach(t=>t.stop());return;}const novo=stream.getVideoTracks()[0],antigo=vozLocal.getVideoTracks()[0];novo.enabled=antigo.enabled;const sender=vozPc?.getSenders().find(s=>s.track?.kind==='video');if(sender)await sender.replaceTrack(novo);vozLocal.removeTrack(antigo);antigo.stop();vozLocal.addTrack(novo);vozEl('voz-video-local').srcObject=new MediaStream(vozLocal.getTracks());vozEl('voz-video-local').style.transform=vozFrontal?'scaleX(-1)':'none';}catch(e){stream?.getTracks().forEach(t=>t.stop());vozAvisar('Não foi possível trocar a câmera.');}};
vozEl('voz-altofalante').onclick=async()=>{try{await vozEl(vozTipo==='video'?'voz-video-remoto':'voz-audio-remoto').play();if(vozConectado(vozPc))vozAvisar('Conectados ♡');}catch{vozAvisar('Toque novamente para permitir o áudio.');}};

/* Nosso Cineminha: estado persistente e sincronização entre parceiros pelo Supabase. */
let cinemaHistoriaId=null,cinemaCanal=null,cinemaEstado=null,cinemaPlayer=null,cinemaPronto=false;
let cinemaAplicando=false,cinemaUltimaAcao=0,cinemaPoll=null,cinemaHeartbeat=null,cinemaVersao=0;
const cinemaAviso=t=>{$('cinema-status').textContent=t};
function cinemaIdYoutube(link){
 try{
  const u=new URL(link.trim());const h=u.hostname.toLowerCase();let id='';
  if(h==='youtu.be'||h==='www.youtu.be')id=u.pathname.split('/')[1]||'';
  else if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(h)){
   if(u.pathname==='/watch')id=u.searchParams.get('v')||'';
   else if(/^\/(shorts|live|embed)\//.test(u.pathname))id=u.pathname.split('/')[2]||'';
  }
  return /^[a-zA-Z0-9_-]{11}$/.test(id)?id:null;
 }catch{return null;}
}
function cinemaTempoEsperado(e){return Math.max(0,Number(e.position_seconds||0)+(e.playing?Math.max(0,(Date.now()-Date.parse(e.updated_at))/1000):0));}
function cinemaDesligar(){
 cinemaVersao++;cinemaHistoriaId=null;cinemaEstado=null;
 if(cinemaCanal&&db)db.removeChannel(cinemaCanal);cinemaCanal=null;
 clearInterval(cinemaPoll);clearInterval(cinemaHeartbeat);cinemaPoll=null;cinemaHeartbeat=null;
 if(cinemaPlayer&&cinemaPronto){cinemaAplicando=true;try{cinemaPlayer.stopVideo()}catch{}setTimeout(()=>cinemaAplicando=false,300)}
 cinemaAviso('Escolha uma história para assistir juntos.');
}
function cinemaCriarPlayer(){
 if(!window.YT?.Player)return;
 if(cinemaPlayer)return;
 cinemaPlayer=new YT.Player('cinema-video',{
  width:'100%',height:'100%',videoId:'',playerVars:{playsinline:1,rel:0,origin:location.origin},
  events:{onReady:()=>{cinemaPronto=true;if(cinemaEstado)cinemaAplicar(cinemaEstado,true)},
   onStateChange:e=>{
    if(cinemaAplicando||!cinemaHistoriaId||!cinemaEstado)return;
    if(Date.now()-cinemaUltimaAcao<1600)return;
    if(e.data===YT.PlayerState.PLAYING||e.data===YT.PlayerState.PAUSED){
     const pos=cinemaPlayer.getCurrentTime();const previsto=cinemaTempoEsperado(cinemaEstado);
     if(Math.abs(pos-previsto)>3||((e.data===YT.PlayerState.PLAYING)!==cinemaEstado.playing)){
      cinemaSalvar({playing:e.data===YT.PlayerState.PLAYING,position_seconds:pos});
     }
    }
   },onError:()=>cinemaAviso('O YouTube não permitiu reproduzir este vídeo. Experimente outro link.')}
 });
}
window.onYouTubeIframeAPIReady=cinemaCriarPlayer;
function cinemaAplicar(e,forcar=false){
 if(!e||!cinemaPronto||!cinemaPlayer)return;
 const id=e.video_id,atual=cinemaPlayer.getVideoData?.()?.video_id;
 const pos=cinemaTempoEsperado(e);const troca=id!==atual;
 const divergencia=Math.abs((cinemaPlayer.getCurrentTime?.()||0)-pos);
 if(!forcar&&!troca&&divergencia<2.5&&((cinemaPlayer.getPlayerState()===YT.PlayerState.PLAYING)===e.playing))return;
 cinemaAplicando=true;cinemaUltimaAcao=Date.now();
 try{
  if(troca){if(e.playing)cinemaPlayer.loadVideoById({videoId:id,startSeconds:pos});else cinemaPlayer.cueVideoById({videoId:id,startSeconds:pos});}
  else {if(divergencia>2.5||forcar)cinemaPlayer.seekTo(pos,true);if(e.playing)cinemaPlayer.playVideo();else cinemaPlayer.pauseVideo();}
 }catch(err){cinemaAviso('Erro ao sincronizar: '+err.message)}
 setTimeout(()=>{cinemaAplicando=false},1700);
}
async function cinemaBuscar(id=cinemaHistoriaId){
 if(!id)return;
 const {data,error}=await db.from('cinema_casal').select('story_id,video_id,playing,position_seconds,updated_at,updated_by').eq('story_id',id).maybeSingle();
 if(error){if(cinemaHistoriaId===id)cinemaAviso('Erro ao carregar o Cineminha: '+error.message);return;}
 if(cinemaHistoriaId!==id)return;
 if(data){const mudou=!cinemaEstado||data.updated_at!==cinemaEstado.updated_at||data.video_id!==cinemaEstado.video_id;
  cinemaEstado=data;$('cinema-link').value='https://www.youtube.com/watch?v='+data.video_id;
  if(mudou)cinemaAplicar(data);
  cinemaAviso(data.playing?'💕 Assistindo juntos — vídeo em reprodução.':'🍿 Vídeo pronto ou pausado para os dois.');
 }else{cinemaEstado=null;cinemaAviso('Cole um link e clique em Assistir juntos 💗');}
}
async function cinemaSalvar(campos){
 const id=cinemaHistoriaId;if(!id||!usuario)return;
 const atual=cinemaEstado||{video_id:null,playing:false,position_seconds:0};
 const novo={story_id:id,video_id:campos.video_id||atual.video_id,playing:campos.playing??atual.playing,position_seconds:campos.position_seconds??cinemaTempoEsperado(atual),updated_by:usuario.id,updated_at:new Date().toISOString()};
 if(!novo.video_id){cinemaAviso('Escolha primeiro um vídeo do YouTube.');return;}
 const {error}=await db.from('cinema_casal').upsert(novo,{onConflict:'story_id'});
 if(error){cinemaAviso('Erro ao sincronizar: '+error.message);return;}
 if(cinemaHistoriaId!==id)return;
 cinemaEstado=novo;cinemaAplicar(novo,true);
 cinemaAviso('💗 Sincronizado! O vídeo será atualizado para o casal.');
}
async function cinemaConectarHistoria(){
 const id=historiaAtual?.historia_id;
 if(!id||document.hidden||document.body.dataset.nhWorkspace!=='cinema'){if(cinemaHistoriaId)cinemaDesligar();return;}
 if(!document.getElementById('nh-youtube-api')){const api=document.createElement('script');api.id='nh-youtube-api';api.src='https://www.youtube.com/iframe_api';api.async=true;document.head.append(api)}
 if(cinemaHistoriaId===id)return;
 cinemaDesligar();cinemaHistoriaId=id;const versao=cinemaVersao;
 await cinemaBuscar(id);
 if(cinemaVersao!==versao||cinemaHistoriaId!==id)return;
 cinemaCanal=db.channel('cinema-'+id).on('postgres_changes',{event:'*',schema:'public',table:'cinema_casal',filter:'story_id=eq.'+id},()=>cinemaBuscar(id)).subscribe();
 cinemaPoll=setInterval(()=>{if(cinemaHistoriaId===id)cinemaBuscar(id)},12000);
 // Ajuste periódico do vídeo sem gravar no banco nem criar disputa entre aparelhos.
 cinemaHeartbeat=setInterval(()=>{if(cinemaHistoriaId===id&&cinemaEstado)cinemaAplicar(cinemaEstado)},2500);
}
$('cinema-carregar').onclick=async()=>{
 const id=cinemaIdYoutube($('cinema-link').value);
 if(!id){cinemaAviso('Cole um link válido do YouTube (vídeo, Shorts ou youtu.be).');return;}
 const b=$('cinema-carregar');b.disabled=true;
 try{await cinemaSalvar({video_id:id,playing:true,position_seconds:0})}finally{b.disabled=false}
};
$('cinema-play').onclick=()=>cinemaSalvar({playing:true,position_seconds:cinemaPronto&&cinemaEstado?cinemaPlayer.getCurrentTime():cinemaTempoEsperado(cinemaEstado||{})});
$('cinema-pausa').onclick=()=>cinemaSalvar({playing:false,position_seconds:cinemaPronto&&cinemaEstado?cinemaPlayer.getCurrentTime():cinemaTempoEsperado(cinemaEstado||{})});
$('cinema-sincronizar').onclick=async()=>{await cinemaBuscar();if(cinemaEstado)cinemaAplicar(cinemaEstado,true)};

/* Navegação por abas — só reorganiza a interface; nenhuma função anterior foi alterada. */
(function(){
 const ABAS=['inicio','galeria','mensagem','jogos','conexao'];
 const nav=$('abas-nav'),painel=$('historia-painel');
 function mostrarAba(nome,opcoes){
  opcoes=opcoes||{};
  if(!ABAS.includes(nome))nome='inicio';
  // Modo Solo: ao sair de Mensagem, revoga o acesso temporário imediatamente.
  // Só outros cinco cliques no título poderão revelar a aba novamente.
  if(modoAtual==='solo' && nome!=='mensagem' && nhSoloMensagemRevelada){
   $('janela-chat').hidden=true;
   $('abrir-chat').setAttribute('aria-expanded','false');
   chatDesligar();
   nhSoloMensagemRevelada=false;
   atualizarInterfaceModo();
  }
  if(nome==='mensagem'&&modoAtual==='solo'&&!nhSoloMensagemRevelada)nome='inicio';
  if(modoAtual==='solo'&&['galeria','conexao'].includes(nome))nome='inicio';
  ABAS.forEach(a=>{
   const ativa=a===nome,b=$('aba-btn-'+a);
   b.classList.toggle('ativa',ativa);
   b.setAttribute('aria-selected',String(ativa));
   b.tabIndex=ativa?0:-1;
   $('aba-'+a).hidden=!ativa;
  });
  document.body.dataset.aba=nome;
  if(nome==='jogos'&&historiaAtual){quizCarregar().catch(e=>quizStatus(e.message));compatCarregar().catch(e=>compatStatus(e.message));}
  try{sessionStorage.setItem('aba-ativa',nome)}catch(e){}
  if(opcoes.rolar){const topo=painel.getBoundingClientRect().top+window.scrollY;if(window.scrollY>topo)window.scrollTo(0,topo);}
  if(opcoes.foco)$('aba-btn-'+nome).focus();
  atualizarBarraFixa();
 }
 function atualizarBarraFixa(){nav.classList.toggle('fixa',!painel.hidden&&nav.getBoundingClientRect().top<=0.5);}
 ABAS.forEach((a,i)=>{
  const b=$('aba-btn-'+a);
  b.addEventListener('click',()=>mostrarAba(a,{rolar:true}));
  b.addEventListener('keydown',e=>{
   let j=null;
   if(e.key==='ArrowRight')j=(i+1)%ABAS.length;
   else if(e.key==='ArrowLeft')j=(i+ABAS.length-1)%ABAS.length;
   else if(e.key==='Home')j=0;
   else if(e.key==='End')j=ABAS.length-1;
   if(j!==null){e.preventDefault();const destino=ABAS[j];if(!$('aba-btn-'+destino).hidden)mostrarAba(destino,{foco:true,rolar:true});}
  });
 });
 window.addEventListener('scroll',atualizarBarraFixa,{passive:true});
 window.addEventListener('resize',atualizarBarraFixa);
 /* Atalhos que usam funções e elementos já existentes. */
 $('aba-abrir-chat').addEventListener('click',()=>{if(modoAtual==='casal'||(modoAtual==='solo'&&nhSoloMensagemRevelada&&document.body.dataset.aba==='mensagem'))$('abrir-chat').click()});
 $('aba-abrir-perfil').addEventListener('click',()=>{abrirConfiguracoes();$('config-secao-perfil').scrollIntoView({block:'start'})});
 $('aba-abrir-conectar').addEventListener('click',()=>{abrirConfiguracoes();$('config-secao-conectar').scrollIntoView({block:'start'})});
 let salva='inicio';try{salva=sessionStorage.getItem('aba-ativa')||'inicio'}catch(e){}
 mostrarAba(salva);
})();


/* Juntos: usa o cliente Supabase existente e RPC transacional no banco. */
let mascoteDados=null,mascoteCanal=null,mascoteHistoriaId=null,mascoteVersao=0,mascoteOcupado=false;
const mascoteLimitar=v=>Math.max(0,Math.min(100,Number(v)||0));
function mascoteBotoes(habilitar){
 const dormindo=mascoteDados?.estado==='dormindo';
 document.querySelectorAll('[data-mascote-acao]').forEach(b=>{
  b.disabled=!habilitar||(dormindo&&b.dataset.mascoteAcao!=='dormir');
 });
}
function mascoteMensagem(t){$('mascote-status').textContent=t||'';}
const mascoteGifs={triste:'triste.gif',parado:'coelho.gif',alimentar:'comendo.gif',dormir:'sono.gif',banho:'banho.gif',carinho:'carinho.gif',brincar:'brincadeira.gif'};
// A idade é visual: usa a experiência existente, sem mudar saldo ou regras de cuidado.
const mascoteIdades=[{id:'bebe',nome:'Bebê',min:1,roupa:'Macacão e babador'},{id:'filhote',nome:'Filhote',min:5,roupa:'Jardineira'},{id:'juvenil',nome:'Juvenil',min:10,roupa:'Camiseta e short'},{id:'jovem',nome:'Jovem',min:20,roupa:'Moletom e calça'},{id:'adulto',nome:'Adulto',min:30,roupa:'Camisa e cardigan'}];
function mascoteIdadeAtual(){
 const xp=Math.max(0,Number(mascoteDados?.experiencia)||0),nivel=Math.floor(xp/100)+1;
 return [...mascoteIdades].reverse().find(idade=>nivel>=idade.min)||mascoteIdades[0];
}
function mascoteMostrarProgresso(nivel){
 const lista=$('mascote-fases');if(!lista)return;
 const atual=mascoteIdadeAtual();
 if(!lista.children.length){
  for(const idade of mascoteIdades){
   const item=document.createElement('li');item.dataset.idade=idade.id;
   const img=document.createElement('img');img.src='pet-'+idade.id+'-parado.gif';img.alt='Pet na fase '+idade.nome;img.loading='lazy';img.width=100;img.height=100;
   const nome=document.createElement('strong');nome.textContent=idade.nome;
   const requisito=document.createElement('span');requisito.textContent='Desbloqueia no nível '+idade.min;
   const estado=document.createElement('small');estado.className='nh-fase-estado';
   item.append(img,nome,requisito,estado);lista.append(item);
  }
 }
 for(const item of lista.children){
  const idade=mascoteIdades.find(i=>i.id===item.dataset.idade);
  const estado=item.querySelector('.nh-fase-estado');
  estado.textContent=idade.id===atual.id?'Fase atual':nivel>=idade.min?'Conquistado':'A conquistar';
  if(idade.id===atual.id)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
 }
 const xp=Math.max(0,Number(mascoteDados?.experiencia)||0),restante=xp%100;
 $('mascote-xp-etapa').textContent=restante+' / 100 XP para o próximo nível';
 $('mascote-xp-trilho').setAttribute('aria-valuenow',String(restante));
 $('mascote-xp-trilho').setAttribute('aria-valuetext','Nível '+nivel+', '+restante+' de 100 XP para o próximo nível');
}
function mascoteArquivo(acao){return 'pet-'+mascoteIdadeAtual().id+'-'+(Object.hasOwn(mascoteGifs,acao)?acao:'parado')+'.gif';}
let mascoteAnimacaoTimer=null,mascoteAnimacaoAtiva=false;
function mascoteGif(acao,temporaria=false){
 const figura=$('mascote-figura');if(!figura)return;
 if(mascoteAnimacaoTimer){clearTimeout(mascoteAnimacaoTimer);mascoteAnimacaoTimer=null;}
 const img=figura.querySelector('img')||document.createElement('img');
 img.alt=''; // Não exibir texto gigante caso o GIF não seja encontrado.
 const arquivo=mascoteArquivo(acao);
 const caminhos=[arquivo,mascoteGifs[acao]||mascoteGifs.parado];
 figura.dataset.idade=mascoteIdadeAtual().id;
 figura.dataset.acao=acao;
 img.alt=mascoteIdadeAtual().nome+' — '+acao;
 let tentativa=0;
 img.onerror=()=>{
  tentativa++;
  if(tentativa<caminhos.length){
   nhDefinirImagem(img,caminhos[tentativa],temporaria);
  }else{
   img.onerror=null;
   img.style.display='none';
   console.warn('GIF do mascote não encontrado:',arquivo,'— confira o nome e a pasta no GitHub');
  }
 };
 img.onload=()=>{img.style.display='block';};
 nhDefinirImagem(img,caminhos[0],temporaria);
 nhPrepararImagens(Object.keys(mascoteGifs).map(acao=>mascoteArquivo(acao)));
 figura.replaceChildren(img);
 mascoteAnimacaoAtiva=temporaria;
 if(temporaria){
  // GIF não oferece evento de fim no navegador: após ~3 s retorna ao estado permanente.
  mascoteAnimacaoTimer=setTimeout(()=>{mascoteAnimacaoAtiva=false;mascoteAnimacaoTimer=null;atualizarInterfaceMascote();},3200);
 }
}
function mascoteNecessidadesAtuais(d){
 const hora=new Date(d.necessidades_at||d.updated_at||Date.now()).getTime();
 const horas=Math.max(0,(Date.now()-hora)/3600000);
 const dormindo=d.estado==='dormindo';
 const ajustar=(n,delta)=>mascoteLimitar((Number(n)||0)+delta);
 return {...d,
  fome:ajustar(d.fome,horas*(dormindo?1.5:3)),
  energia:ajustar(d.energia,horas*(dormindo?8:-2)),
  sono:ajustar(d.sono,horas*(dormindo?-9:4)),
  felicidade:ajustar(d.felicidade,horas*(dormindo?-0.5:-2))};
}
function atualizarInterfaceMascote(){
 if(!mascoteDados)return;
 const d=mascoteNecessidadesAtuais(mascoteDados),dormindo=d.estado==='dormindo';
 $('mascote-nome-titulo').textContent=modoAtual==='solo'?'Meu coelhinho':(d.nome||'Juntos');
 for(const [chave,valorId,barraId] of [['fome','val-fome','barra-fome'],['felicidade','val-felicidade','barra-felicidade'],['energia','val-energia','barra-energia'],['sono','val-sono','barra-sono']]){
  const valor=mascoteLimitar(d[chave]);$(valorId).textContent=Math.round(valor)+'%';$(barraId).style.width=valor+'%';
 }
 const xp=Math.max(0,Number(d.experiencia)||0),nivel=Math.floor(xp/100)+1;
 $('mascote-saldo').textContent='🪙 '+(window.nhSaldoIndividual??'--');mascoteAtualizarPremios();$('mascote-nivel').textContent=nivel;const idade=mascoteIdadeAtual();$('mascote-idade').textContent=idade.nome+' · '+idade.roupa;$('mascote-xp').textContent=xp+' XP';$('mascote-xp-barra').style.width=(xp%100)+'%';mascoteMostrarProgresso(nivel);
 const figura=$('mascote-figura');figura.classList.toggle('dormindo',dormindo);
 const cenarioMascote=$('mascote-cenario');if(cenarioMascote)cenarioMascote.classList.toggle('nh-noite',dormindo);
 const problemasMascote=[];
 if(d.fome>50)problemasMascote.push('🥕 Estou com fome! Me alimente! 🥺');
 if(d.sono>50)problemasMascote.push('🌙 Estou com soninho! Preciso dormir! 😴');
 if(d.energia<50)problemasMascote.push('⚡ Estou sem energia! Preciso descansar! 🥺');
 if(d.felicidade<50)problemasMascote.push('💗 Estou tristinho! Me dê carinho! 💕');
 const estadoGif=dormindo?'dormir':problemasMascote.length?'triste':'parado';
 if(!mascoteAnimacaoAtiva){
  const img=figura.querySelector('img');
  const alvo=mascoteArquivo(estadoGif);
  if(!img||img.dataset.nhSource!==alvo)mascoteGif(estadoGif);
 }
 $('mascote-balao-mensagem').textContent=dormindo?'Zzz... Que soninho bom! 😴':problemasMascote.length
  ? problemasMascote[Math.floor(Date.now()/4000)%problemasMascote.length]
  : 'Amo estar com vocês! 💕';
 $('btn-mascote-dormir').textContent=dormindo?'☀️ Acordar · grátis':'😴 Dormir · grátis';
 mascoteBotoes(!mascoteOcupado);
}
function mascoteDesligar(){
 window.dispatchEvent(new Event('nh-patch-desligar'));++mascoteVersao;
 if(mascoteCanal&&db)db.removeChannel(mascoteCanal);
 mascoteCanal=null;mascoteHistoriaId=null;mascoteDados=null;mascoteOcupado=false;
 if(mascoteAnimacaoTimer)clearTimeout(mascoteAnimacaoTimer);mascoteAnimacaoTimer=null;mascoteAnimacaoAtiva=false;
 mascoteBotoes(false);mascoteMensagem('Aguardando história...');
}
async function mascoteBuscar(id,versao){
 const {data,error}=await db.from('mascote_casal').select('*').eq('story_id',id).maybeSingle();
 if(error)throw error;
 if(versao!==mascoteVersao||mascoteHistoriaId!==id)return;
 mascoteDados=data;window.dispatchEvent(new CustomEvent('nh-mascote-atualizado',{detail:{storyId:id}}));
 if(data){await nhAtualizarSaldo();await nhAtualizarColeta();atualizarInterfaceMascote();mascoteBotoes(!mascoteOcupado);mascoteMensagem(modoAtual==='solo'?'Seu coelhinho está conectado! 🐰':'Conectado ao mascote do casal 💗');}
 else {mascoteBotoes(false);mascoteMensagem('Mascote ainda não criado. Execute o SQL de instalação.');}
}
async function mascoteConectarHistoria(){
 const id=historiaAtual?.historia_id;
 if(!id){mascoteDesligar();return;}
 if(mascoteHistoriaId===id)return;
 mascoteDesligar();mascoteHistoriaId=id;
 const versao=mascoteVersao;
 mascoteMensagem(modoAtual==='solo'?'Carregando seu coelhinho...':'Carregando Juntos...');
 try{
  // A RPC cria o mascote uma única vez com validação de participação.
  const novoPatch=await db.rpc('patch_ler',{p_story:id});
  if(novoPatch.error){const {error}=await db.rpc('mascote_casal_iniciar',{p_story_id:id});if(error)throw error;}
  if(versao!==mascoteVersao||mascoteHistoriaId!==id)return;
  await mascoteBuscar(id,versao);
  if(versao!==mascoteVersao||mascoteHistoriaId!==id)return;
  mascoteCanal=db.channel('mascote-juntos-'+id).on('postgres_changes',{event:'*',schema:'public',table:'mascote_casal',filter:'story_id=eq.'+id},()=>{
   if(versao===mascoteVersao&&mascoteHistoriaId===id)mascoteBuscar(id,versao).catch(e=>mascoteMensagem(e.message));
  }).subscribe(status=>{if(status==='CHANNEL_ERROR'&&versao===mascoteVersao)mascoteMensagem('Realtime indisponível. Atualize a página para sincronizar.');});
 }catch(e){if(versao===mascoteVersao){mascoteBotoes(false);mascoteMensagem('Erro ao carregar: '+e.message);}}
}
async function mascoteExecutar(acao){
 if(mascoteOcupado||!mascoteDados||!historiaAtual||mascoteHistoriaId!==historiaAtual.historia_id)return;
 if(mascoteDados.estado==='dormindo'&&acao!=='dormir'){mascoteMensagem('O coelhinho está dormindo. Acorde antes de cuidar dele. 😴');return;}
 const id=mascoteHistoriaId,versao=mascoteVersao;
 mascoteOcupado=true;mascoteBotoes(false);mascoteMensagem(modoAtual==='solo'?'Cuidando do seu coelhinho...':'Cuidando do Juntos... 💕');
 try{
  const {data,error}=await db.rpc('mascote_casal_acao',{p_story_id:id,p_acao:acao});
  if(error)throw error;
  if(versao!==mascoteVersao||mascoteHistoriaId!==id)return;
  mascoteDados=data;await nhAtualizarSaldo();atualizarInterfaceMascote();
  if(acao==='dormir'){
   // Ao dormir, GIF persistente; ao acordar, recalcular status antes de escolher GIF.
   mascoteGif(data.estado==='dormindo'?'dormir':(mascoteNecessidadesAtuais(data).fome>50||mascoteNecessidadesAtuais(data).sono>50||mascoteNecessidadesAtuais(data).energia<50||mascoteNecessidadesAtuais(data).felicidade<50?'triste':'parado'));
  }else{mascoteGif(acao,true);}
  mascoteMensagem(acao==='dormir'?'Tudo certo! 😴':(modoAtual==='solo'?'Prontinho! Seu coelhinho está feliz 💗':'Prontinho! O Juntos está feliz 💗'));
 }catch(e){if(versao===mascoteVersao)mascoteMensagem('Não foi possível: '+e.message);}
 finally{if(versao===mascoteVersao){mascoteOcupado=false;mascoteBotoes(!!mascoteDados);}}
}
document.querySelectorAll('[data-mascote-acao]').forEach(b=>b.addEventListener('click',()=>mascoteExecutar(b.dataset.mascoteAcao)));

/* Recompensa diária: saldo e horários sempre validados pelo Supabase. */
let mascoteRelogio=null;
function mascoteAtualizarPremios(){
 const d=mascoteDados;if(!d)return;
 const coleta=window.nhColetaIndividual||{};
 const ultimo=coleta.ultima_coleta_em?new Date(coleta.ultima_coleta_em).getTime():null;
 const proximo=ultimo===null?0:ultimo+24*60*60*1000;
 const pode=!ultimo||Date.now()>=proximo;
 const contagem=Math.max(0,Number(coleta.dias_seguidos)||0);
 const diaAtual=contagem===0?1:((contagem%7)+1);
 const area=$('mascote-dias');area.replaceChildren();
 for(let i=1;i<=7;i++){
  const concluido=contagem>0 && (contagem%7===0 || i<=contagem%7);
  const cel=document.createElement('div');cel.className='mascote-dia'+(concluido?' concluido':'')+(i===diaAtual?' atual':'');
  const rotulo=document.createElement('span');rotulo.textContent='Dia '+i;
  const icone=document.createElement('strong');icone.textContent=concluido?'✅':i===diaAtual?'🎁':'🔒';
  const premio=document.createElement('span');premio.textContent='+20';
  cel.append(rotulo,icone,premio);area.append(cel);
 }
 $('mascote-coletar').disabled=!pode||mascoteOcupado;
 $('mascote-proxima').textContent=pode?'🎉 Presente disponível! Entre e colete suas 20 moedas.':
  '⏳ Próxima coleta em '+mascoteFormatarTempo(proximo-Date.now());
}
function mascoteFormatarTempo(ms){const t=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(t/3600)).padStart(2,'0')+':'+String(Math.floor(t%3600/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}
$('mascote-premios-abrir').addEventListener('click',()=>{$('mascote-premios').hidden=false;mascoteAtualizarPremios();});
$('mascote-premios-fechar').addEventListener('click',()=>{$('mascote-premios').hidden=true;});
$('mascote-premios').addEventListener('click',e=>{if(e.target===$('mascote-premios'))$('mascote-premios').hidden=true;});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('mascote-premios').hidden=true;});
$('mascote-coletar').addEventListener('click',async()=>{
 if(!mascoteHistoriaId||mascoteOcupado)return;
 const id=mascoteHistoriaId,versao=mascoteVersao;
 mascoteOcupado=true;mascoteBotoes(false);$('mascote-coletar').disabled=true;
 try{
  const {data,error}=await db.rpc('mascote_casal_coletar',{p_story_id:id});
  if(error)throw error;
  if(versao!==mascoteVersao||mascoteHistoriaId!==id)return;
  mascoteDados=data;await nhAtualizarSaldo();await nhAtualizarColeta();atualizarInterfaceMascote();mascoteMensagem('🎁 Você ganhou 20 moedinhas!');
 }catch(e){mascoteMensagem('Recompensa: '+e.message);alert(e.message||'Não foi possível coletar.');}
 finally{if(versao===mascoteVersao){mascoteOcupado=false;mascoteBotoes(!!mascoteDados);mascoteAtualizarPremios();}}
});
mascoteRelogio=setInterval(()=>{if(mascoteDados&&!document.hidden){mascoteAtualizarPremios();atualizarInterfaceMascote();}},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&mascoteHistoriaId)mascoteBuscar(mascoteHistoriaId,mascoteVersao).catch(console.warn);});



/* Quiz do Amor v2: catálogo no Supabase, perguntas por rodada e gabarito privado. */
let quizRodadaAtual=null,quizModo=null,quizUltimoResultado=null,quizCarregando=false,quizBanco=[],quizSelecionadas=[],quizUsadas=new Set();
const quizStatus=t=>{$('quiz-status').textContent=t||''};
function quizFormFechar(){$('quiz-formulario').hidden=true;quizModo=null;quizRodadaAtual=null;}
function quizSorteio(){const candidatas=quizBanco.filter(q=>!quizUsadas.has(q.id));if(!candidatas.length)return null;const q=candidatas[Math.floor(Math.random()*candidatas.length)];quizUsadas.add(q.id);return {id:q.id,pergunta:q.pergunta,opcoes:[...q.opcoes],personalizada:false};}
function quizDesenhar(){const area=$('quiz-perguntas');area.replaceChildren();quizSelecionadas.forEach((q,i)=>{
 const bloco=document.createElement('div');bloco.className='quiz-pergunta';const titulo=document.createElement('strong');titulo.textContent=(i+1)+'. '+q.pergunta;bloco.append(titulo);
 if(quizModo==='criar'){
 const barra=document.createElement('div');barra.className='actions';
 const trocar=document.createElement('button');trocar.type='button';trocar.className='secondary';trocar.textContent='🔀 Trocar pergunta';trocar.onclick=()=>{const nova=quizSorteio();if(!nova)return quizStatus('Todas as 50 perguntas já foram mostradas nesta partida.');quizSelecionadas[i]=nova;quizDesenhar();};
 const editar=document.createElement('button');editar.type='button';editar.className='secondary';editar.textContent='✏️ Escrever pergunta';editar.onclick=()=>{quizSelecionadas[i]={id:null,pergunta:q.personalizada?q.pergunta:'',opcoes:q.personalizada?[...q.opcoes]:['','','',''],personalizada:true};quizDesenhar();};barra.append(trocar,editar);bloco.append(barra);
 if(q.personalizada){const inp=document.createElement('input');inp.placeholder='Digite sua pergunta';inp.maxLength=180;inp.value=q.pergunta;inp.oninput=()=>{q.pergunta=inp.value};bloco.append(inp);
 const legenda=document.createElement('p');legenda.className='muted';legenda.textContent='Escreva quatro alternativas e marque a resposta verdadeira.';bloco.append(legenda);
 q.opcoes.forEach((op,j)=>{const linha=document.createElement('div');linha.style.cssText='display:flex;align-items:center;gap:8px;margin-top:7px';const radio=document.createElement('input');radio.type='radio';radio.name='quiz-q-'+i;radio.value=String(j);radio.style.width='auto';radio.checked=q.escolha===j;radio.onchange=()=>{q.escolha=j};const campo=document.createElement('input');campo.placeholder='Alternativa '+(j+1);campo.maxLength=100;campo.value=op;campo.oninput=()=>{q.opcoes[j]=campo.value};linha.append(radio,campo);bloco.append(linha)});area.append(bloco);return;}
 }
 const lista=document.createElement('div');lista.className='quiz-opcoes';q.opcoes.forEach((op,j)=>{const rotulo=document.createElement('label');const radio=document.createElement('input');radio.type='radio';radio.name='quiz-q-'+i;radio.value=String(j);radio.checked=q.escolha===j;radio.onchange=()=>{q.escolha=j};rotulo.append(radio,document.createTextNode(op));lista.append(rotulo)});bloco.append(lista);area.append(bloco);
 });}
async function quizMostrarPerguntas(modo,rodada){quizModo=modo;quizRodadaAtual=rodada||null;$('quiz-resultado').hidden=true;quizStatus('Preparando perguntas...');
 try{if(modo==='criar'){
 if(!quizBanco.length)quizBanco=await rpc('quiz_amor_catalogo');quizUsadas=new Set();quizSelecionadas=Array.from({length:5},()=>quizSorteio());if(quizSelecionadas.some(q=>!q))throw Error('Catálogo de perguntas incompleto');
 }else{const dados=await rpc('quiz_amor_obter_perguntas',{p_rodada_id:rodada});quizSelecionadas=dados.map(q=>({...q,escolha:null}));}
 $('quiz-form-titulo').textContent=modo==='criar'?'💗 Escolha ou escreva 5 perguntas':'💌 Quanto você conhece seu amor?';quizDesenhar();$('quiz-formulario').hidden=false;$('quiz-formulario').scrollIntoView({behavior:'smooth',block:'start'});quizStatus('');
 }catch(e){quizStatus('Não foi possível abrir: '+e.message);quizFormFechar();}}
async function quizCarregar(){if(!historiaAtual||quizCarregando)return;const id=historiaAtual.historia_id;quizCarregando=true;quizStatus('Carregando quizzes...');
 try{const rodadas=await rpc('quiz_amor_listar_v2',{p_story_id:id});if(historiaAtual?.historia_id!==id)return;const area=$('quiz-lista');area.replaceChildren();
 if(!rodadas?.length){const p=document.createElement('p');p.className='muted';p.textContent='Nenhum quiz ainda. Crie o primeiro para seu amor! 💕';area.append(p)}
 (rodadas||[]).slice().sort((a,b)=>new Date(b.criado_em)-new Date(a.criado_em)).slice(0,1).forEach(r=>{const item=document.createElement('div');item.className='quiz-item';const titulo=document.createElement('strong');titulo.textContent=r.sou_criador?'💌 Quiz que você criou':'💖 Quiz criado pelo seu amor';const info=document.createElement('div');info.className='muted';info.textContent=new Date(r.criado_em).toLocaleString('pt-BR');item.append(titulo,info);
 if(r.concluido){const p=document.createElement('p');p.textContent='🏆 Resultado: '+r.acertos+'/5 acertos ('+(r.acertos*20)+'%)';item.append(p);const b=document.createElement('button');b.className='secondary';b.textContent='📲 Ver e compartilhar resultado';b.onclick=()=>quizResultado(r.acertos);item.append(b)}
 else if(r.sou_criador){const p=document.createElement('p');p.textContent='⏳ Aguardando seu amor responder.';item.append(p)}
 else{const b=document.createElement('button');b.className='primary';b.textContent='💘 Responder quiz';b.onclick=()=>quizMostrarPerguntas('responder',r.id);item.append(b)}area.append(item)});quizStatus('');
 }catch(e){quizStatus('Não foi possível carregar: '+e.message)}finally{quizCarregando=false}}
function quizResultado(acertos){const porcentagem=acertos*20;const frase=acertos===5?'Almas conectadas! Vocês se conhecem demais! 💞':acertos>=4?'Que sintonia linda! 💖':acertos>=3?'O amor está no caminho certo! 🌷':acertos>=1?'Ainda há muito para descobrir juntos! 💌':'Toda história tem novas descobertas! ✨';quizUltimoResultado={acertos,porcentagem,frase};$('quiz-resultado-numero').textContent=porcentagem+'%';$('quiz-resultado-frase').textContent=frase;$('quiz-resultado-detalhe').textContent='Você acertou '+acertos+' de 5 respostas e errou '+(5-acertos)+'.';$('quiz-resultado').hidden=false;$('quiz-resultado').scrollIntoView({behavior:'smooth',block:'center'});}
function quizTextoCompartilhar(){const r=quizUltimoResultado;return '💘 Fiz o Quiz do Amor e acertei '+r.acertos+'/5 ('+r.porcentagem+'%)! '+r.frase+'\n💕 Descubra quanto você conhece seu amor no Nossa História: '+location.origin+location.pathname;}
$('quiz-criar').onclick=()=>{if(!historiaAtual)return quizStatus('Selecione uma história primeiro.');quizMostrarPerguntas('criar')};$('quiz-atualizar').onclick=()=>quizCarregar();$('quiz-cancelar').onclick=quizFormFechar;
$('quiz-enviar').onclick=async()=>{if(!historiaAtual||!quizModo)return;const escolhas=quizSelecionadas.map(q=>q.escolha);if(escolhas.some(v=>!Number.isInteger(v)||v<0||v>3))return quizStatus('Marque uma alternativa em cada pergunta. 💗');
 if(quizModo==='criar'&&quizSelecionadas.some(q=>!q.pergunta.trim()||q.opcoes.some(o=>!o.trim())))return quizStatus('Preencha todas as perguntas e alternativas personalizadas.');
 const b=$('quiz-enviar');b.disabled=true;quizStatus('Salvando...');try{if(quizModo==='criar'){await rpc('quiz_amor_criar_v2',{p_story_id:historiaAtual.historia_id,p_perguntas:quizSelecionadas.map(q=>({id:q.id,pergunta:q.pergunta.trim(),opcoes:q.opcoes.map(o=>o.trim())})),p_respostas:escolhas});quizFormFechar();quizStatus('💌 Quiz criado! Peça ao seu amor para responder.');}
 else{const resultado=await rpc('quiz_amor_responder_v2',{p_rodada_id:quizRodadaAtual,p_escolhas:escolhas});quizFormFechar();quizResultado(Number(resultado.acertos));quizStatus('Quiz concluído! 💕 Vocês ganharam 3 moedas cada (+6 para o pet)! 🪙');mascoteRecarregarRecompensa();}await quizCarregar();}catch(e){quizStatus('Erro: '+e.message)}finally{b.disabled=false}};
$('quiz-compartilhar').onclick=async()=>{if(!quizUltimoResultado)return;const texto=quizTextoCompartilhar();if(navigator.share){try{await navigator.share({title:'Quiz do Amor 💘',text:texto});return}catch(e){if(e.name==='AbortError')return}}window.open('https://wa.me/?text='+encodeURIComponent(texto),'_blank','noopener')};
$('quiz-copiar').onclick=async()=>{if(!quizUltimoResultado)return;try{await navigator.clipboard.writeText(quizTextoCompartilhar());quizStatus('Resultado e link copiados! 💗')}catch(e){quizStatus('Não foi possível copiar automaticamente. Use Compartilhar.')}};

/* Recarrega o saldo compartilhado após uma recompensa validada no servidor. */
async function mascoteRecarregarRecompensa(){
 if(!historiaAtual || !db)return;
 const id=historiaAtual.historia_id;
 try{
  const {data,error}=await db.from('mascote_casal').select('*').eq('story_id',id).maybeSingle();
  if(error)throw error;
  if(data && historiaAtual?.historia_id===id){mascoteDados=data;atualizarInterfaceMascote();}
 }catch(e){console.warn('Não foi possível atualizar as moedas do mascote:',e);}
}
/* Teste de Compatibilidade - 500 perguntas, 10 por partida */
let compatId=null,compatQuestoes=[],compatUltimo=null;
function compatStatus(t){$('compat-status').textContent=t||''}
async function compatCarregar(){
 if(!historiaAtual)return;
 const id=historiaAtual.historia_id;
 compatStatus('Carregando testes...');
 try{
  const dados=await rpc('compat_listar',{p_story_id:id});
  if(historiaAtual?.historia_id!==id)return;
  const area=$('compat-lista');area.replaceChildren();
  if(!dados.length){const p=document.createElement('p');p.className='muted';p.textContent='Nenhum teste ainda. Crie o primeiro! 💗';area.append(p)}
  for(const d of [...dados].sort((a,b)=>new Date(b.criado_em)-new Date(a.criado_em)).slice(0,1)){
   const card=document.createElement('div');card.className='quiz-item';
   const titulo=document.createElement('strong');titulo.textContent='💞 Teste de '+new Date(d.criado_em).toLocaleString('pt-BR');card.append(titulo);
   const descricao=document.createElement('p');descricao.className='muted';descricao.textContent=d.respostas_recebidas+' de 2 respostas recebidas';card.append(descricao);
   const b=document.createElement('button');b.className='primary';b.type='button';
   if(!d.minha_resposta){b.textContent='💗 Responder';b.onclick=()=>compatAbrir(d.id)}
   else{b.textContent=d.respostas_recebidas===2?'🏆 Ver resultado':'⏳ Aguardando parceiro';b.onclick=()=>compatVerResultado(d.id)}
   card.append(b);area.append(card);
  }
  compatStatus('');
 }catch(e){compatStatus('Erro: '+e.message)}
}
async function compatAbrir(id){
 try{
  compatStatus('Abrindo perguntas...');compatId=id;compatQuestoes=(await rpc('compat_perguntas',{p_partida_id:id})).map(q=>({...q,escolha:null}));
  const area=$('compat-perguntas');area.replaceChildren();
  compatQuestoes.forEach((q,i)=>{
   const card=document.createElement('div');card.className='quiz-pergunta';
   const t=document.createElement('strong');t.textContent=(i+1)+'. '+q.pergunta;card.append(t);
   const opts=document.createElement('div');opts.className='quiz-opcoes';
   q.opcoes.forEach((op,j)=>{const label=document.createElement('label');const radio=document.createElement('input');radio.type='radio';radio.name='compat-'+i;radio.value=j;radio.onchange=()=>q.escolha=j;label.append(radio,document.createTextNode(op));opts.append(label)});
   card.append(opts);area.append(card);
  });
  $('compat-resultado').hidden=true;$('compat-form').hidden=false;compatStatus('');$('compat-form').scrollIntoView({behavior:'smooth',block:'start'});
 }catch(e){compatStatus('Erro: '+e.message)}
}
async function compatVerResultado(id){
 try{
  const r=await rpc('compat_resultado',{p_partida_id:id});
  if(!r.pronto){compatStatus('⏳ Aguardando a outra pessoa responder.');return}
  compatUltimo=r;
  $('compat-placar').textContent=r.porcentagem+'% de compatibilidade 💞';
  $('compat-frase').textContent='Vocês combinaram em '+r.iguais+' de 10 respostas! '+(r.porcentagem>=80?'Sintonia incrível! 💖':r.porcentagem>=50?'Vocês têm muito em comum! 💕':'Cada diferença é uma chance de se conhecer melhor! 🌷');
  $('compat-resultado').hidden=false;compatStatus('🪙 Teste completo: +3 moedas para cada um (+6 no pet), concedidas uma vez por partida.');mascoteRecarregarRecompensa();$('compat-resultado').scrollIntoView({behavior:'smooth',block:'center'});
 }catch(e){compatStatus('Erro: '+e.message)}
}
$('compat-criar').onclick=async()=>{
 if(!historiaAtual)return compatStatus('Selecione um casal primeiro.');
 const b=$('compat-criar');b.disabled=true;compatStatus('Sorteando 10 perguntas...');
 try{const id=await rpc('compat_criar',{p_story_id:historiaAtual.historia_id});await compatCarregar();await compatAbrir(id)}
 catch(e){compatStatus('Erro: '+e.message)}finally{b.disabled=false}
};
$('compat-atualizar').onclick=()=>compatCarregar();
$('compat-cancelar').onclick=()=>{$('compat-form').hidden=true;compatId=null};
$('compat-enviar').onclick=async()=>{
 if(!compatId)return;
 const escolhas=compatQuestoes.map(q=>q.escolha);
 if(escolhas.some(v=>!Number.isInteger(v)))return compatStatus('Responda todas as 10 perguntas.');
 const b=$('compat-enviar');b.disabled=true;compatStatus('Salvando...');
 try{const id=compatId;await rpc('compat_responder',{p_partida_id:id,p_escolhas:escolhas});$('compat-form').hidden=true;compatId=null;await compatCarregar();await compatVerResultado(id)}
 catch(e){compatStatus('Erro: '+e.message)}finally{b.disabled=false}
};
$('compat-compartilhar').onclick=async()=>{
 if(!compatUltimo)return;
 const texto='💞 Nosso Teste de Compatibilidade: '+compatUltimo.porcentagem+'%! Combinamos em '+compatUltimo.iguais+' de 10 respostas! Faça o seu em '+location.origin+location.pathname;
 if(navigator.share){try{await navigator.share({text:texto,title:'Nossa História 💞'});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(texto);compatStatus('Resultado copiado! 💗')}catch(e){window.open('https://wa.me/?text='+encodeURIComponent(texto),'_blank','noopener')}
};
