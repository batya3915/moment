// ---- payment layer ----
var paymentStatus={paid:false,freeUsed:lsGet('freeUsed')==='true'};
var paymentCheckInterval=null;

async function checkPaymentStatus(){
try{
const tg=typeof PLAT!=='undefined'&&PLAT.kind==='tg'&&PLAT.tg;
const url=SERVER_URL+'?action=check-status';
const options=tg?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:tg.initData||''})}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:myUserId()})};
const r=await withTimeout(fetch(url,options),6000);
if(r.ok){const d=await r.json();
paymentStatus.paid=!!d.paid;
paymentStatus.freeUsed=paymentStatus.freeUsed||!!d.freeUsed}
}catch(e){}}

async function createPayment(){
try{
const userId=myUserId();
const r=await withTimeout(fetch(SERVER_URL+'?action=create-payment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:userId})}),8000);
if(r.ok){const d=await r.json();if(d.paymentId)lsSet('lastPaymentId',d.paymentId);return d.confirmationUrl||null}
}catch(e){}
return null}

async function checkPaymentById(paymentId){
try{const q=new URLSearchParams({paymentId:paymentId,userId:myUserId()});
const r=await withTimeout(fetch(SERVER_URL+'?action=check-payment&'+q.toString()),6000);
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
checkPaymentStatus().then(function(){
if(paymentStatus.paid)unlockPro();
else applyPaymentState();
if(lsGet('lastPaymentId'))startPaymentCheck();});},600);
document.addEventListener('visibilitychange',function(){
if(document.visibilityState==='visible'&&lsGet('lastPaymentId')&&paymentStatus.paid!==true){startPaymentCheck()}});
window.addEventListener('focus',function(){if(lsGet('lastPaymentId')&&paymentStatus.paid!==true){startPaymentCheck()}});
