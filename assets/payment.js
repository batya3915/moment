// ---- payment layer ----
var paymentStatus={paid:false,freeUsed:lsGet('freeUsed')==='true'};
var paymentCheckInterval=null;

function authHeaders(){
const token=lsGet('moment.authToken');
return token?{Authorization:'Bearer '+token}:{};
}

function openAuthModal(){
const modal=document.getElementById('authModal');if(!modal)return;
modal.classList.add('open');
refreshAccountStatus();
}

function closeAuthModal(){
const modal=document.getElementById('authModal');if(modal)modal.classList.remove('open');
}

function setAccountUI(email){
const btn=document.getElementById('accountBtn');
const status=document.getElementById('authStatus');
const logout=document.getElementById('authLogoutBtn');
const form=document.getElementById('authForm');
if(email){
if(btn){btn.textContent='✓';btn.title=email;btn.setAttribute('aria-label','Аккаунт '+email)}
if(status)status.textContent='Вы вошли как '+email+'. Аккаунт можно восстановить по этому email на другом устройстве.';
if(logout)logout.style.display='flex';
if(form)form.style.display='none';
}else{
if(btn){btn.textContent='👤';btn.title='Войти по email';btn.setAttribute('aria-label','Войти по email')}
if(status)status.textContent='Укажите email — отправим одноразовый код. Он позволит восстановить PRO на другом устройстве.';
if(logout)logout.style.display='none';
if(form)form.style.display='';
}
}

async function refreshAccountStatus(){
const token=lsGet('moment.authToken');
if(!token){setAccountUI('');return}
try{
const r=await withTimeout(fetch(SERVER_URL+'?action=auth-status',{headers:authHeaders()}),6000);
if(r.status===401){
lsSet('moment.authToken','');lsSet('moment.authEmail','');setAccountUI('');return}
if(!r.ok)throw new Error('Не удалось проверить аккаунт');
const d=await r.json();
if(!d||!d.email||!d.userId)throw new Error('Некорректный ответ авторизации');
lsSet('userId',d.userId);lsSet('moment.authEmail',d.email);
setAccountUI(d.email);
}catch(e){
const email=lsGet('moment.authEmail');
setAccountUI(email);
if(email){const status=document.getElementById('authStatus');if(status)status.textContent='Не удалось проверить сессию. Проверь подключение и попробуй ещё раз.'}
}
}

async function requestEmailCode(){
const emailInput=document.getElementById('authEmail');
const status=document.getElementById('authStatus');
const email=(emailInput&&emailInput.value||'').trim().toLowerCase();
if(!emailInput||!emailInput.checkValidity()){toast('Укажи корректный email');return}
const button=document.getElementById('authSendBtn');button.disabled=true;
try{
const r=await withTimeout(fetch(SERVER_URL+'?action=auth-request',{
method:'POST',headers:{'Content-Type':'application/json'},
body:JSON.stringify({email:email,userId:myUserId()})
}),10000);
const d=await r.json();
if(!r.ok)throw new Error(d.error||'Не удалось отправить код');
document.getElementById('authCodeField').style.display='';
document.getElementById('authVerifyBtn').style.display='flex';
status.textContent='Если адрес введён верно, письмо с кодом уже отправлено. Код действует 10 минут.';
toast('Проверь почту и папку «Спам»');
}catch(e){status.textContent=e.message||'Ошибка отправки письма';toast(status.textContent)}
finally{button.disabled=false}
}

async function verifyEmailCode(){
const email=(document.getElementById('authEmail').value||'').trim().toLowerCase();
const code=(document.getElementById('authCode').value||'').trim();
const status=document.getElementById('authStatus');
if(!/^\d{8}$/.test(code)){toast('Введи код из 8 цифр');return}
const button=document.getElementById('authVerifyBtn');button.disabled=true;
try{
const r=await withTimeout(fetch(SERVER_URL+'?action=auth-verify',{
method:'POST',headers:{'Content-Type':'application/json'},
body:JSON.stringify({email:email,code:code,userId:myUserId()})
}),10000);
const d=await r.json();
if(!r.ok)throw new Error(d.error||'Код не принят');
if(!d.sessionToken||!d.userId||!d.email)throw new Error('Сервер вернул неполные данные');
lsSet('moment.authToken',d.sessionToken);lsSet('moment.authEmail',d.email);lsSet('userId',d.userId);
setAccountUI(d.email);
await checkPaymentStatus();
applyPaymentState();
if(lsGet('lastPaymentId'))startPaymentCheck();
closeAuthModal();
toast('Вход выполнен — доступ привязан к email');
}catch(e){status.textContent=e.message||'Не удалось войти';toast(status.textContent)}
finally{button.disabled=false}
}

async function logoutAccount(){
const token=lsGet('moment.authToken');
try{
if(token)await withTimeout(fetch(SERVER_URL+'?action=auth-logout',{method:'POST',headers:authHeaders()}),5000);
}catch(e){}
lsSet('moment.authToken','');lsSet('moment.authEmail','');
setAccountUI('');
if(paymentCheckInterval){clearInterval(paymentCheckInterval);paymentCheckInterval=null}
paymentStatus.paid=false;paymentStatus.freeUsed=false;PRO=false;FREE_USED=false;
refreshProUI();
toast('Вы вышли из аккаунта');
}

async function checkPaymentStatus(){
try{
const tg=typeof PLAT!=='undefined'&&PLAT.kind==='tg'&&PLAT.tg;
const url=SERVER_URL+'?action=check-status';
const headers=Object.assign({'Content-Type':'application/json'},authHeaders());
const options=tg?{method:'POST',headers:headers,body:JSON.stringify({initData:tg.initData||''})}:{method:'POST',headers:headers,body:JSON.stringify({userId:myUserId()})};
const r=await withTimeout(fetch(url,options),6000);
if(r.ok){const d=await r.json();
paymentStatus.paid=!!d.paid;
paymentStatus.freeUsed=!!d.freeUsed}
else if(r.status===401&&lsGet('moment.authToken')){
paymentStatus.paid=false;PRO=false;lsSet('moment.authToken','');lsSet('moment.authEmail','');setAccountUI('');refreshProUI();
}
}catch(e){}}

async function createPayment(){
if(typeof PLAT==='undefined'||PLAT.kind!=='tg'){
const token=lsGet('moment.authToken');
if(!token){toast('Привяжи email перед оплатой — это сохранит доступ к PRO');openAuthModal();return null}
}
try{
const userId=myUserId();
const r=await withTimeout(fetch(SERVER_URL+'?action=create-payment',{method:'POST',headers:Object.assign({'Content-Type':'application/json'},authHeaders()),body:JSON.stringify({userId:userId})}),8000);
if(r.ok){const d=await r.json();if(d.paymentId)lsSet('lastPaymentId',d.paymentId);return d.confirmationUrl||null}
if(r.status===401){toast('Войди по email, чтобы продолжить оплату');openAuthModal()}
}catch(e){}
return null}

async function checkPaymentById(paymentId){
try{const q=new URLSearchParams({paymentId:paymentId,userId:myUserId()});
const r=await withTimeout(fetch(SERVER_URL+'?action=check-payment&'+q.toString(),{headers:authHeaders()}),6000);
if(r.ok){const d=await r.json();return !!d.paid}}catch(e){}
return false}

function startPaymentCheck(){
const paymentId=lsGet('lastPaymentId');
if(!paymentId)return;
if(paymentCheckInterval)clearInterval(paymentCheckInterval);
checkPaymentById(paymentId).then(function(paid){if(paid){unlockPro();return}
paymentCheckInterval=setInterval(async function(){const ok=await checkPaymentById(paymentId);if(ok){clearInterval(paymentCheckInterval);unlockPro()}},5000)})}

function unlockPro(){
paymentStatus.paid=true;lsSet('paid','true');
PRO=true;FREE_USED=false;lsSet('freeUsed','false');
refreshProUI();
try{localStorage.removeItem('lastPaymentId')}catch(e){}
toast('🎉 PRO разблокирован!')}

function applyPaymentState(){PRO=!!paymentStatus.paid;FREE_USED=!!paymentStatus.freeUsed;refreshProUI()}

document.addEventListener('click',function(e){
if(e.target.id==='payNowBtn'){e.target.disabled=true;e.target.textContent='Создаём...';
if(typeof PLAT!=='undefined'&&PLAT.kind==='tg'&&typeof payStars==='function'){payStars();
setTimeout(function(){e.target.disabled=false;e.target.textContent='💳 Оплатить'},2500);return}
createPayment().then(function(url){
if(url){window.location.href=url}
else{toast('Ошибка создания платежа');e.target.disabled=false;e.target.textContent='💳 Оплатить'}})}
else if(e.target.id==='payCancelBtn'){hidePaymentModal()}});

applyPaymentState();
setTimeout(function(){
Promise.all([checkPaymentStatus(),refreshAccountStatus()]).then(function(){
if(paymentStatus.paid)unlockPro();
else applyPaymentState();
if(lsGet('lastPaymentId'))startPaymentCheck();});},600);
document.addEventListener('visibilitychange',function(){
if(document.visibilityState==='visible'&&lsGet('lastPaymentId')&&paymentStatus.paid!==true){startPaymentCheck()}});
window.addEventListener('focus',function(){if(lsGet('lastPaymentId')&&paymentStatus.paid!==true){startPaymentCheck()}});
