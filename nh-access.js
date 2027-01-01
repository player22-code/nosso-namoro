(()=>{
'use strict';
const $=id=>document.getElementById(id);
const dialog=document.createElement('dialog');dialog.id='nh-access';dialog.setAttribute('aria-labelledby','nh-access-title');document.body.append(dialog);
const mk=(tag,t)=>{const n=document.createElement(tag);n.textContent=t;return n};
const message=mk('p','');message.setAttribute('role','status');
function button(t,fn,primary=false){
 const b=mk('button',t);b.type='button';if(primary)b.className='primary';
 b.onclick=async()=>{b.disabled=true;message.textContent='';try{await fn()}catch(e){message.textContent=e.message||'Confira a conexão.'}finally{b.disabled=false}};
 return b;
}
function open(t,...els){
 const h=mk('h2',t);h.id='nh-access-title';const row=mk('div','');row.className='cc-row';row.append(h,button('Fechar',()=>dialog.close()));
 message.textContent='';dialog.replaceChildren(row,...els,message);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren()});
const p=t=>mk('p',t),h=t=>mk('h3',t);
function privacy(){
 open('Privacidade e uso',h('Conta e conteúdo'),p('A identificação da sua conta, suas preferências e os arquivos que você enviar são usados para manter seu espaço e as funções que escolher. O site usa Supabase para autenticação, banco e armazenamento. O acesso pelo Google usa sua conta Google.'),
 h('Compartilhamento'),p('O espaço de casal e cada círculo têm participantes próprios. Quem entra num círculo pode consultar o histórico compartilhado. Outros participantes podem guardar cópias. Sair do grupo não apaga suas publicações. Exclua o que não quiser manter antes de sair.'),
 h('Permissões'),p('Microfone, câmera e localização dependem da sua escolha. Em chamadas diretas, os participantes podem receber informações de rede. A localização aproximada compartilhada fica visível no círculo por 15 minutos ou até você interromper. Dados vencidos são limpos em novos acessos.'),
 h('Dados no dispositivo'),p('O navegador guarda a sessão, escolhas de tema, rascunhos e preferências. Serviços externos, como vídeos incorporados, mapas e login, têm seus próprios avisos de privacidade. Não compartilhe dispositivos com a conta aberta.'),
 h('Uso responsável'),p('Publique apenas o que você tem autorização para compartilhar. Não divulgue conversas ou imagens de terceiros sem permissão. Evite informações sensíveis. Denuncie abusos ao responsável pelo grupo.'),
 h('Compras e suporte'),p('Confira o valor, o produto e o provedor antes de confirmar uma compra. O registro de despesas entre amigos não transfere dinheiro. Para solicitar revisão de uma compra ou reembolso, entre na conta e use Segurança e dados → Solicitar atendimento. Guarde seu comprovante.'),
 h('Seus dados'),p('Em Configurações → Segurança e dados, você pode registrar pedidos de acesso e exclusão para análise manual. A exclusão de um item da interface pode não apagar cópias, backups ou arquivos imediatamente.'))
}
const mail=button('Continuar com e-mail',()=>{
 const n=mk('input','');n.type='email';n.autocomplete='email';n.placeholder='Seu e-mail';n.required=true;n.setAttribute('aria-label','Seu e-mail');
 const send=button('Enviar link de acesso',async()=>{
  if(!n.reportValidity())return;
  if(Date.now()<Number(sessionStorage.getItem('nh-mail-cooldown')))throw Error('Aguarde um minuto antes de solicitar outro link.');
  const {error}=await db.auth.signInWithOtp({email:n.value.trim(),options:{emailRedirectTo:location.origin+location.pathname}});
  if(error)throw Error('Não foi possível enviar o link. Confira o endereço e tente novamente mais tarde.');
  sessionStorage.setItem('nh-mail-cooldown',Date.now()+60000);localStorage.setItem('nh-last-login','email');open('Confira seu e-mail',p('Procure o link de acesso, inclusive na pasta de spam. Abra o link neste navegador.'));
 },true);
 n.onkeydown=e=>{if(e.key==='Enter')send.click()};
 open('Entrar por e-mail',p('Use o link enviado ao seu e-mail. Não é preciso definir uma senha.'),n,send);n.focus();
});
mail.id='nh-mail';$('login-google').after(mail);
$('login-google').addEventListener('click',()=>localStorage.setItem('nh-last-login','google'));
const last=localStorage.getItem('nh-last-login');
if(last)$('login-painel').querySelector('.nh-login-note').textContent='Último método usado · '+(last==='email'?'E-mail':'Google');
const info=button('Privacidade e uso',privacy);info.className='nh-link';$('login-painel').append(info);
const check=async promise=>{const {data,error}=await promise;if(error)throw error;return data};
async function requests(){
 const entries=await check(db.rpc('nh_circulos',{op:'requests',p:{}}));
 const buttons=Object.entries({export:'Solicitar cópia dos dados',delete:'Solicitar exclusão da conta',support:'Solicitar atendimento'}).map(([kind,t])=>{
  const active=entries?.some(x=>x.kind===kind);
  return button(active?'Cancelar · '+t:t,()=>open(t,p(active?'Cancelar o pedido em aberto?':'O pedido ficará registrado para análise manual. A confirmação não apaga dados nem gera um reembolso automático.'),
   button('Confirmar',async()=>{await check(db.rpc('nh_circulos',{op:active?'cancel_request':'request',p:{kind}}));await requests();message.textContent=active?'Pedido cancelado.':'Pedido registrado.'},true)));
 });
 open('Pedidos da conta',p('Pedidos em aberto podem ser cancelados aqui.'),...buttons);
}
function challenge(factorId,success,qr){
 const n=mk('input','');n.inputMode='numeric';n.maxLength=6;n.autocomplete='one-time-code';n.placeholder='Código de 6 dígitos';n.setAttribute('aria-label',n.placeholder);
 open('Verificação em duas etapas',...(qr?[p('Use um aplicativo autenticador para ler o código. Mantenha o acesso a esse aplicativo para futuros logins.'),qr]:[]),n,button('Verificar',async()=>{
  if(!/^\d{6}$/.test(n.value))throw Error('Informe os seis dígitos.');
  await check(db.auth.mfa.challengeAndVerify({factorId,code:n.value}));dialog.close();success();
 },true));
 n.focus();
}
async function factors(){
 const f=await check(db.auth.mfa.listFactors()),factor=f.totp?.[0];
 if(factor){
  open('Autenticador ativo',p('Para remover a proteção, confirme um novo código.'),button('Remover autenticador',()=>challenge(factor.id,async()=>{
   try{await check(db.auth.mfa.unenroll({factorId:factor.id}));await db.auth.refreshSession();open('Autenticador removido',p('Verificação desativada.'))}catch(e){open('Não foi possível remover',p(e.message))}
  })));return;
 }
 const result=await check(db.auth.mfa.enroll({factorType:'totp',friendlyName:'Nossa História '+Date.now()}));
 const qr=mk('img','');qr.src=result.totp.qr_code;qr.alt='QR do autenticador';qr.width=205;
 challenge(result.id,()=>open('Autenticador ativado',p('Nos próximos acessos use o código do seu aplicativo.')),qr);
}
let waiting=false;
window.nhAccessCheck=async u=>{
 if(!u||!db.auth.mfa||!u.factors?.some(f=>f.status==='verified'&&f.factor_type==='totp'))return true;
 const level=await check(db.auth.mfa.getAuthenticatorAssuranceLevel());
 if(level.currentLevel==='aal2')return true;
 if(!waiting){
  waiting=true;
  const f=u.factors.find(f=>f.status==='verified'&&f.factor_type==='totp');
  challenge(f.id,()=>location.reload());
  dialog.addEventListener('close',()=>{waiting=false},{once:true});
 }
 return false;
};
function center(){
 open('Segurança e dados',button('Verificação em duas etapas',factors),button('Sair dos outros dispositivos',async()=>{
  await check(db.auth.signOut({scope:'others'}));message.textContent='Renovação das outras sessões encerrada. Sessões já abertas podem durar até o token expirar.';
 }),button('Pedidos da conta e atendimento',requests),button('Privacidade e uso',privacy));
}
const entry=button('Segurança e dados',center);entry.id='nh-security';$('barra-conta').after(entry);
window.addEventListener('nh-sessao',e=>{if(!e.detail)dialog.close()});
})();
