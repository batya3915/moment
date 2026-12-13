// ---- core A ----
    // ---- VK Mini App layer ----
(function(){
function vb(){return window.vkBridge||null}
function sup(m){var b=vb();if(!b)return false;
try{return typeof b.supports==='function'?b.supports(m):true}catch(e){return true}}
function send(m,p){var b=vb();if(!b||!sup(m))return Promise.resolve(null);
try{var r=b.send(m,p||{});return (r&&r.catch)?r.catch(function(){return null}):Promise.resolve(r)}
catch(e){return Promise.resolve(null)}}
function bg(){return document.documentElement.getAttribute('data-theme')==='day'?'#f5f0e6':'#120d07'}
function syncVK(){var night=document.documentElement.getAttribute('data-theme')!=='day';
send('VKWebAppSetViewSettings',{status_bar_style:night?'light':'dark',
action_bar_color:bg(),navigation_bar_color:bg()})}
send('VKWebAppInit');
syncVK();
try{new MutationObserver(syncVK).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})}catch(e){}
window.addEventListener('load',function(){
syncVK();
var os=shareText;
shareText=function(ti,te){if(sup('VKWebAppShare')){
return send('VKWebAppShare',{link:te}).then(function(r){return r===null?os(ti,te):r})}
return os(ti,te)};
var ob=burst;
burst=function(x,y,n){ob(x,y,n);send('VKWebAppTapticImpactOccurred',{style:'light'})};
});
})();
function $(s){return document.querySelector(s)}
function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,v);return true}catch(e){if(e&&(e.name==='QuotaExceededError'||e.code===22))console.warn('quota exceeded for '+k);return false}}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function pad(n){return String(n).padStart(2,'0')}
function dstr(s){if(!s)return '';var p=s.split('-');return p[2]+'.'+p[1]+'.'+p[0]}
var snackT=null;
function toast(m,label,fn){var s=$('#snack');$('#snackMsg').textContent=m;var b=$('#snackAct');
if(label){b.style.display='';b.textContent=label;b.onclick=function(){fn();hideSnack()}}else b.style.display='none';
s.classList.add('show');clearTimeout(snackT);snackT=setTimeout(hideSnack,label?6000:2600)}
function hideSnack(){$('#snack').classList.remove('show');clearTimeout(snackT)}
window.addEventListener('error',function(e){toast('Ошибка: '+(e.message||''))});

var theme=lsGet('moment.theme')||'night';
function applyTheme(t){theme=t==='day'?'day':'night';document.documentElement.setAttribute('data-theme',theme);lsSet('moment.theme',theme);
var b=$('#btnTheme');if(b)b.textContent=theme==='night'?'☀️':'🌙';
var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',theme==='night'?'#120d07':'#f5f0e6')}

var cv=$('#confetti'),cx=cv.getContext('2d'),parts=[],raf=null,DPR=Math.min(2,window.devicePixelRatio||1);
function sizeCv(){cv.width=innerWidth*DPR;cv.height=innerHeight*DPR;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px'}
sizeCv();addEventListener('resize',sizeCv);
var CC=['#f6a21b','#ff7a1a','#3ecf8e','#57a8ff','#ff4d8d','#7c5cff','#b6e02f'];
function burst(x,y,n){for(var i=0;i<(n||60);i++){var a=Math.random()*Math.PI*2,v=3+Math.random()*7;parts.push({x:x*DPR,y:y*DPR,vx:Math.cos(a)*v*DPR,vy:Math.sin(a)*v*DPR-4*DPR,g:.22*DPR,s:(3+Math.random()*5)*DPR,r:Math.random()*Math.PI,vr:(Math.random()-.5)*.3,c:CC[i%CC.length],l:1})}if(!raf)loop()}
function loop(){raf=requestAnimationFrame(loop);cx.clearRect(0,0,cv.width,cv.height);parts=parts.filter(function(p){return p.l>0&&p.y<cv.height+40});if(!parts.length){cancelAnimationFrame(raf);raf=null;return}
parts.forEach(function(p){p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.r+=p.vr;p.l-=.008;cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);cx.globalAlpha=Math.max(0,p.l);cx.fillStyle=p.c;cx.fillRect(-p.s/2,-p.s/2,p.s,p.s*.6);cx.restore()})}

function legacyCopy(t){try{var a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.focus();a.select();var ok=document.execCommand('copy');a.remove();toast(ok?'Скопировано':'Не удалось скопировать');return ok}catch(e){return false}}
function copyText(t){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t).then(function(){toast('Скопировано')}).catch(function(){legacyCopy(t)});return Promise.resolve(legacyCopy(t))}
function shareText(ti,te){if(navigator.share)return navigator.share({title:ti,text:te}).catch(function(e){if(e&&e.name!=='AbortError')copyText(te)});return copyText(te)}
var NAVKEYS={home:'home',tpl:'tpl',lib:'lib',secret:'secret'};
var PRO=false,FREE_USED=false;
var RESTRICTED_TIMERS=['30','60','300','3600'],RESTRICTED_ANIM=['wave','fade'],RESTRICTED_EFFECT=['stars','hearts'];
function proPriceLabel(){var rub=(typeof CFG!=='undefined'&&CFG.proPriceRub)||149;
var st=(typeof CFG!=='undefined'&&CFG.proStars)||100;
return (typeof PLAT!=='undefined'&&PLAT.kind==='tg')?(st+' ⭐'):(rub+' ₽')}
function showPaymentModal(){var m=$('#paymentModal');if(m)m.classList.add('open')}
function hidePaymentModal(){var m=$('#paymentModal');if(m)m.classList.remove('open')}
function refreshProUI(){
var paid=!!PRO;
[['#sPresets .preset',RESTRICTED_TIMERS],['#sAnim button',RESTRICTED_ANIM],['#sEffect button',RESTRICTED_EFFECT]].forEach(function(pair){
$$(pair[0]).forEach(function(b){var v=b.getAttribute('data-arg');var lock=!paid&&pair[1].indexOf(v)>=0;
var base=b.getAttribute('data-label')||b.textContent.replace(' 🔒','');
b.setAttribute('data-label',base);b.classList.toggle('locked',lock);b.textContent=lock?base+' 🔒':base})});
if(paid){$$('.pro-badge').forEach(function(b){b.remove()})}else{
var lbls=$$('#view-secret .field label').filter(function(h){return h.textContent.indexOf('Анимация')>=0||h.textContent.indexOf('Эффект')>=0});
lbls.forEach(function(lbl){if(lbl&&!lbl.querySelector('.pro-badge')){var sp=document.createElement('span');sp.className='pro-badge';
sp.style.cssText='position:static;background:var(--amber);color:#1a1206;font-size:10px;font-weight:900;border-radius:4px;padding:2px 6px;margin-left:6px';
sp.textContent='PRO';lbl.appendChild(sp)}})}
var ub=document.getElementById('unlockProBtn');
if(!ub){var createBtn=document.querySelector('[data-act="sCreate"]');
if(createBtn){ub=document.createElement('button');ub.id='unlockProBtn';ub.className='btn btn-primary';
ub.style.cssText='margin-top:12px;background:linear-gradient(120deg,#7c5cff,#57a8ff);color:#fff';
ub.addEventListener('click',showPaymentModal);createBtn.parentNode.insertBefore(ub,createBtn.nextSibling)}}
if(ub){ub.textContent=paid?'✅ PRO активен':'🚀 Разблокировать PRO за '+proPriceLabel();
ub.style.display=paid?'none':'flex'}}
function showView(id){$$('.view').forEach(function(v){v.classList.remove('active')});var v=$('#view-'+id);if(v)v.classList.add('active');
var nav=$('#mainNav');if(nav){var k=NAVKEYS[id]||null;nav.style.display=k?'flex':'none';
$$('#mainNav button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-nav')===k)})}
$('#btnHome').style.display=(id==='home'||id==='reveal')?'none':'flex';scrollTo(0,0)}
var lastFocus=null;
function openSheet(s){lastFocus=document.activeElement;$('#scrim').classList.add('show');var el=$(s);el.classList.add('show');el.setAttribute('aria-hidden','false');
var f=el.querySelector('button,input,select,textarea,[tabindex]:not([tabindex="-1"])');if(f){try{f.focus()}catch(e){}}}
function closeSheets(){$('#scrim').classList.remove('show');$$('.sheet').forEach(function(s){s.classList.remove('show');s.setAttribute('aria-hidden','true')});
if(lastFocus&&lastFocus.focus){try{lastFocus.focus()}catch(e){}}lastFocus=null}
function topLayer(){var a=$('#authModal');if(a&&a.classList.contains('open'))return a;var m=$('#paymentModal');if(m&&m.classList.contains('open'))return m;
var sh=$$('.sheet.show');if(sh.length)return sh[sh.length-1];
if($('#animOverlay').classList.contains('show'))return $('#animOverlay');
if($('#vidOverlay').classList.contains('show'))return $('#vidOverlay');return null}
document.addEventListener('keydown',function(e){
if(e.key==='Escape'){var lay=topLayer();
if(lay&&lay.id==='paymentModal'){hidePaymentModal();return}
if(lay&&lay.id==='authModal'){closeAuthModal();return}
if(lay&&lay.id==='animOverlay'){closeAnim();return}
if(lay&&lay.id==='vidOverlay'){cancelVideo();return}
if(lay&&lay.classList.contains('sheet')){closeSheets();return}
if(lay)return}
if(e.key==='Tab'){var lay=topLayer();if(!lay)return;
var f=lay.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])');
if(!f.length)return;var first=f[0],last=f[f.length-1];
if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});

var POEMS=['Пусть счастье льётся через край,\nПусть будет ярким каждый день,\nМечтай, люби и расцветай,\nИ пусть сбывается всё скорей!','С днём рождения! Пусть года\nПриносят только свет,\nПусть в сердце будет навсегда\nТепло счастливых лет.','Желаю радости, добра,\nУлыбок, солнца и тепла,\nЧтоб жизнь, как праздник, шла всегда,\nИ чтоб удача рядом шла.','Пусть каждый миг дарит вдохновенье,\nПусть ждут успехи и везенье,\nЗдоровья, сил и долгих лет,\nИ самых радостных побед!'];
var HOLIDAYS=[{n:'Новый год',t:'С Новым годом! Пусть он принесёт новые победы, крепкое здоровье и уверенность в завтрашнем дне. Спасибо за твой труд и надёжность!',d:'12-31'},{n:'23 Февраля',t:'С Днём защитника Отечества! Стойкости, силы духа, мирного неба и надёжного плеча рядом.',d:'02-23'},{n:'8 Марта',t:'С 8 Марта! Пусть весна живёт в душе, работа приносит радость, а дома ждут тепло и забота.',d:'03-08'},{n:'День учителя',t:'С Днём учителя! Спасибо за терпение, мудрость и свет. Здоровья и благодарных учеников!',d:'10-05'},{n:'День медика',t:'С Днём медицинского работника! Спасибо за заботу и чуткость. Крепкого здоровья и спокойных дежурств!',d:'06-21'},{n:'Повышение',t:'Поздравляю с повышением! Заслуженный шаг вперёд. Пусть новая должность откроет большие возможности.',d:''},{n:'Юбилей компании',t:'С юбилеем компании! Пусть команда растёт, проекты процветают, а каждый год приносит новые достижения.',d:''}];
var STYLES=[{n:'Праздник',a:'#ff4d8d',b:'#7c5cff'},{n:'Закат',a:'#ff7a45',b:'#ffb020'},{n:'Океан',a:'#4da3ff',b:'#2ee6a8'},{n:'Неон',a:'#7c5cff',b:'#00e5ff'},{n:'Золото',a:'#ffb020',b:'#8a5a2b'},{n:'Графит',a:'#2b323e',b:'#ffa01c'},{n:'Мята',a:'#0f9d76',b:'#b6e02f'},{n:'Магента',a:'#e0357a',b:'#ff7a1a'}];
var FONTS=[{n:'Современный',css:"-apple-system,'Segoe UI',Roboto,sans-serif",cv:'sans-serif'},{n:'Классический',css:"Georgia,'Times New Roman',serif",cv:'Georgia,serif'},{n:'Строгий',css:"'Trebuchet MS',Verdana,sans-serif",cv:'Trebuchet MS,sans-serif'},{n:'Рукописный',css:"'Segoe Script','Comic Sans MS',cursive",cv:'cursive'}];
var RATIOS={'4:5':[1080,1350],'1:1':[1080,1080],'9:16':[1080,1920]};
var PAL={bday:['🎂','❤️','🌹','🎁','✨','🥳','🎈','💫'],pro:['💼','🌟','👔','📈','🏆','🤝','💡','🎯']};
var TPL=[
{n:'Тёплый праздник',type:'bday',style:0,frame:'gold',font:1,veil:30,st:['🎂','❤️'],text:''},
{n:'Закатный',type:'bday',style:1,frame:'minimal',font:0,veil:25,st:['🥳','✨'],text:''},
{n:'Океан спокойствия',type:'bday',style:2,frame:'none',font:0,veil:20,st:['🎁','✨'],text:''},
{n:'Неоновая ночь',type:'bday',style:3,frame:'neon',font:2,veil:40,st:['🥳','⚡'],text:''},
{n:'Деловой графит',type:'pro',style:5,frame:'minimal',font:2,veil:35,st:['💼','📈'],holiday:0},
{n:'Золото успеха',type:'pro',style:4,frame:'gold',font:1,veil:30,st:['🏆'],holiday:5},
{n:'Мятная свежесть',type:'bday',style:6,frame:'none',font:0,veil:20,st:['🌿','✨'],text:''},
{n:'Магента-праздник',type:'pro',style:7,frame:'neon',font:0,veil:30,st:['🤝','🌟'],holiday:6}];

function defCard(type){return{id:uid(),type:type||'bday',name:'',date:'',poem:0,holiday:0,text:'',style:0,ca:'',cb:'',frame:'none',font:0,tsize:100,align:'center',veil:30,photo:'',pfit:'cover',pblur:0,ratio:'4:5',stickers:(type==='pro'?[{e:'💼',x:14,y:14},{e:'🌟',x:86,y:13}]:[{e:'🎂',x:14,y:14},{e:'🎈',x:86,y:13}]),fav:false,vdur:10,created:Date.now(),order:0}}
function colors(c){var s=STYLES[c.style]||STYLES[0];return[c.ca||s.a,c.cb||s.b]}
function bodyText(c){if(c.text&&c.text.trim())return c.text.trim();return c.type==='bday'?(POEMS[c.poem]||POEMS[0]):(HOLIDAYS[c.holiday]||HOLIDAYS[0]).t}
function fontCss(c){return (FONTS[c.font]||FONTS[0]).css}
function ratioCss(c){var r=RATIOS[c.ratio]||RATIOS['4:5'];return r[0]+'/'+r[1]}

var LIB=[];
function loadLib(){try{var a=JSON.parse(lsGet('moment.lib.v3'));if(Array.isArray(a))return a}catch(e){}return null}
var DB=null,DBP=null;
function idbOpen(){if(DBP)return DBP;DBP=new Promise(function(res,rej){try{
var rq=indexedDB.open('moment-cards',1);
rq.onupgradeneeded=function(ev){var db=ev.target.result;if(!db.objectStoreNames.contains('cards'))db.createObjectStore('cards',{keyPath:'id'})};
rq.onsuccess=function(ev){DB=ev.target.result;res(DB)};
rq.onerror=function(){rej(rq.error||new Error('idb'))};rq.onblocked=function(){rej(new Error('idb blocked'))};
}catch(e){rej(e)}});return DBP}
function idbAll(){return idbOpen().then(function(db){return new Promise(function(res,rej){var rq=db.transaction('cards','readonly').objectStore('cards').getAll();rq.onsuccess=function(){res(rq.result||[])};rq.onerror=function(){rej(rq.error)}})})}
function idbPutAll(list){return idbOpen().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('cards','readwrite'),st=tx.objectStore('cards');st.clear();list.forEach(function(c){st.put(c)});tx.oncomplete=function(){res(true)};tx.onerror=function(){rej(tx.error)};tx.onabort=function(){rej(tx.error||new Error('abort'))}})})}
function saveLib(){return idbPutAll(LIB.map(function(c){return JSON.parse(JSON.stringify(c))})).then(function(){return true},function(){
return Promise.resolve(lsSet('moment.lib.v3',JSON.stringify(LIB)))})}
function hydrateLib(){return idbAll().then(function(cards){if(cards&&cards.length)LIB=cards;else return saveLib();renderLib()},function(){renderLib()})}
var stored=loadLib();LIB=stored||[];

var libState={view:lsGet('moment.libview')||'all',q:'',sort:'order',sel:{},drag:null};
function libFiltered(){var a=LIB.slice();
if(libState.view==='bday')a=a.filter(function(c){return c.type==='bday'});
if(libState.view==='pro')a=a.filter(function(c){return c.type==='pro'});
if(libState.view==='fav')a=a.filter(function(c){return c.fav});
if(libState.q){var q=libState.q.toLowerCase();a=a.filter(function(c){return (c.name+' '+bodyText(c)).toLowerCase().indexOf(q)>=0})}
if(libState.sort==='new')a.sort(function(x,y){return y.created-x.created});
else if(libState.sort==='old')a.sort(function(x,y){return x.created-y.created});
else if(libState.sort==='name')a.sort(function(x,y){return (x.name||'').localeCompare(y.name||'')});
else a.sort(function(x,y){return x.order-y.order});
return a}
function renderLib(){var a=libFiltered();$('#libBadge').textContent=LIB.length;
$('#libSub').textContent='Всего '+LIB.length+' · показано '+a.length;
$('#libEmpty').style.display=a.length?'none':'block';
var n=Object.keys(libState.sel).length;$('#bulkBar').classList.toggle('show',n>0);$('#bulkN').textContent='Выбрано '+n;
$('#libList').innerHTML=a.map(function(c){var col=colors(c);
return '<div class="libitem'+(libState.sel[c.id]?' sel':'')+'" data-id="'+c.id+'" draggable="true">'
+'<input type="checkbox" data-act="libSel" data-arg="'+c.id+'"'+(libState.sel[c.id]?' checked':'')+'>'
+'<div class="sw" style="background:linear-gradient(150deg,'+col[0]+','+col[1]+')"></div>'
+'<div data-act="libOpen" data-arg="'+c.id+'" style="min-width:0"><div class="tt">'+esc(c.name||'Без имени')+'</div><div class="ss">'+(c.type==='bday'?'🎂 День рождения':'💼 '+(HOLIDAYS[c.holiday]||HOLIDAYS[0]).n)+' · '+new Date(c.created).toLocaleDateString('ru-RU')+'</div></div>'
+'<div class="acts"><button type="button" class="mini-btn'+(c.fav?' fav':'')+'" data-act="libFav" data-arg="'+c.id+'">'+(c.fav?'★':'☆')+'</button><button type="button" class="mini-btn" data-act="libUp" data-arg="'+c.id+'">↑</button><button type="button" class="mini-btn" data-act="libDown" data-arg="'+c.id+'">↓</button></div></div>'}).join('');
$$('#libViews .vchip').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-arg')===libState.view)})}
function libById(id){return LIB.filter(function(c){return c.id===id})[0]}
function reorder(id,dir){var a=LIB.slice().sort(function(x,y){return x.order-y.order});var i=a.map(function(c){return c.id}).indexOf(id);var j=i+dir;if(i<0||j<0||j>=a.length)return;var t=a[i];a[i]=a[j];a[j]=t;a.forEach(function(c,k){c.order=k});saveLib();renderLib()}
function removeCards(ids){var removed=LIB.filter(function(c){return ids.indexOf(c.id)>=0}).map(function(c){return {c:c,i:LIB.indexOf(c)}});
LIB=LIB.filter(function(c){return ids.indexOf(c.id)<0});ids.forEach(function(i){delete libState.sel[i]});saveLib();renderLib();closeSheets();
toast(removed.length>1?('Удалено '+removed.length):'Открытка удалена','Вернуть',function(){removed.sort(function(a,b){return a.i-b.i}).forEach(function(r){LIB.splice(Math.min(r.i,LIB.length),0,r.c)});saveLib();renderLib()})}

var B=null,editingId=null,draftCache=null;
var cardImgCache={src:'',img:null};
function getPhoto(src,cb){if(!src){cb(null);return}
if(cardImgCache.src===src&&cardImgCache.img){cb(cardImgCache.img);return}
loadPhoto(src).then(function(i){cardImgCache={src:src,img:i};cb(i)},function(){cb(null)})}
function cardEl(c,opt){opt=opt||{};var r=RATIOS[c.ratio]||RATIOS['4:5'];
var cn=document.createElement('canvas');cn.width=r[0];cn.height=r[1];
cn.style.width='100%';cn.style.height='auto';cn.style.display='block';
cn.className='cardCanvas';cn.__img=null;cn.__card=c;
getPhoto(c.photo,function(img){cn.__img=img;drawCard(cn.getContext('2d'),cn.width,cn.height,c,img,opt.t||0,opt.anim||null)});
return cn}
var prevCn=null;
function renderPreview(){if(!B)return;var host=$('#bPreview');var r=RATIOS[B.ratio]||RATIOS['4:5'];
if(!prevCn||prevCn.parentNode!==host||prevCn.width!==r[0]||prevCn.height!==r[1]){
prevCn=document.createElement('canvas');prevCn.width=r[0];prevCn.height=r[1];prevCn.className='cardCanvas';
prevCn.style.touchAction='none';host.innerHTML='';host.appendChild(prevCn)}
prevCn.__card=B;
getPhoto(B.photo,function(img){prevCn.__img=img;drawCard(prevCn.getContext('2d'),prevCn.width,prevCn.height,B,img,0)})}
function syncControls(){if(!B)return;
$('#cName').value=B.name;$('#cDate').value=B.date;$('#cText').value=B.text;
$('#cFont').value=B.font;$('#cStyle').value=B.style;$('#cFrame').value=B.frame;
$('#cPoem').value=B.poem;$('#cHol').value=B.holiday;
var col=colors(B);$('#cA').value=col[0];$('#cB').value=col[1];
$('#cSize').value=B.tsize;$('#cSizeV').textContent=B.tsize+'%';
$('#cVeil').value=B.veil;$('#cVeilV').textContent=B.veil+'%';
$('#cBlur').value=B.pblur;$('#cBlurV').textContent=B.pblur+'px';
$('#cPoemWrap').style.display=B.type==='bday'?'block':'none';
$('#cHolWrap').style.display=B.type==='pro'?'block':'none';
$$('#cAlign button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-arg')===B.align)});
$$('#cFit button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-arg')===B.pfit)});
$$('#cRatio button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-arg')===B.ratio)});
$$('#cDur button').forEach(function(b){b.classList.toggle('on',parseInt(b.getAttribute('data-arg'),10)===(B.vdur||10))});
$('#cPal').innerHTML=(PAL[B.type]||PAL.bday).map(function(e){return '<button type="button" class="stk" data-act="stkAdd" data-arg="'+e+'">'+e+'</button>'}).join('');
$('#bFavBtn').textContent=B.fav?'★ В избранном':'☆ В избранное';
renderTray();renderPreview()}
function renderTray(){var t=$('#cTray');if(!B.stickers.length){t.innerHTML='<span class="none">Пусто — добавь из палитры</span>';return}
t.innerHTML=B.stickers.map(function(s,i){return '<span class="tchip">'+s.e+'<button type="button" data-act="stkRm" data-arg="'+i+'">×</button></span>'}).join('')}
function openBuilder(type,card){B=card?JSON.parse(JSON.stringify(card)):((draftCache&&draftCache.type===type)?draftCache:defCard(type));editingId=card?card.id:(B&&B.id)||null;
$('#bCrumb').textContent=(B.type==='bday'?'День рождения':'Профессиональный')+' · редактор';
$('#bFmtTitle').textContent=B.type==='bday'?'🎂 День рождения':'💼 Профессиональный';
var f=B.type==='bday'?[['poem','📝','Стихотворение'],['card','💌','Открытка'],['img','🖼️','Картинка']]:[['card','💌','Открытка'],['img','🖼️','Картинка']];
$('#bFmtList').className='fmts'+(B.type==='pro'?' two':'');
$('#bFmtList').innerHTML=f.map(function(x){return '<button type="button" class="fmt" data-act="fmt" data-arg="'+x[0]+'"><span class="e">'+x[1]+'</span>'+x[2]+'</button>'}).join('');
if(card){$('#bFormat').style.display='none';$('#bData').style.display='block';syncControls()}
else{$('#bFormat').style.display='block';$('#bData').style.display='none'}
showView('builder')}
function openData(){$('#bFormat').style.display='none';$('#bData').style.display='block';syncControls()}
function storeCard(){if(!B)return;
var i=-1;
for(var k=0;k<LIB.length;k++){if(LIB[k].id===B.id||(editingId&&LIB[k].id===editingId)){i=k;break}}
if(i>=0){B.id=LIB[i].id;B.created=LIB[i].created;B.order=LIB[i].order;LIB[i]=JSON.parse(JSON.stringify(B))}
else{B.order=LIB.length;LIB.push(JSON.parse(JSON.stringify(B)))}
editingId=B.id;
saveLib().then(function(ok){renderLib();
if(!ok)toast('Не сохранилось: хранилище переполнено — убери фото или старые открытки');
else toast('Сохранено в библиотеку');burst(innerWidth/2,innerHeight*.4,50)})}
var drawerId=null;
function openDrawer(id){var c=libById(id);if(!c)return;drawerId=id;
$('#ldTitle').textContent=c.name||'Без имени';
$('#ldSub').textContent=(c.type==='bday'?'День рождения':(HOLIDAYS[c.holiday]||HOLIDAYS[0]).n)+' · создано '+new Date(c.created).toLocaleDateString('ru-RU');
$('#ldPreview').innerHTML='';$('#ldPreview').appendChild(cardEl(c));
$('#ldMeta').innerHTML='<div class="drow"><span class="k">Стиль</span><span class="v">'+esc((STYLES[c.style]||STYLES[0]).n)+'</span></div><div class="drow"><span class="k">Шрифт</span><span class="v">'+esc((FONTS[c.font]||FONTS[0]).n)+'</span></div><div class="drow"><span class="k">Формат</span><span class="v">'+c.ratio+'</span></div><div class="drow"><span class="k">Стикеров</span><span class="v">'+c.stickers.length+'</span></div>';
$('#ldFavBtn').textContent=c.fav?'★ В избранном':'☆ В избранное';openSheet('#libDrawer')}

var dragS=null;
function stickerHit(cn,c,x,y){var W=cn.width,H=cn.height,size=96*(W/1080)*1.25;
for(var i=c.stickers.length-1;i>=0;i--){var st=c.stickers[i];
if(Math.abs(x-W*st.x/100)<=size/2&&Math.abs(y-H*st.y/100)<=size/2)return i}
return -1}
function canvasPos(cn,e){var r=cn.getBoundingClientRect();
return{x:(e.clientX-r.left)*(cn.width/r.width),y:(e.clientY-r.top)*(cn.height/r.height)}}
document.addEventListener('pointerdown',function(e){if(!B||!prevCn||e.target!==prevCn)return;
var p=canvasPos(prevCn,e);var i=stickerHit(prevCn,B,p.x,p.y);if(i<0)return;
dragS={i:i};prevCn.setPointerCapture&&prevCn.setPointerCapture(e.pointerId);e.preventDefault()});
document.addEventListener('pointermove',function(e){if(!dragS||!B||!prevCn)return;
var p=canvasPos(prevCn,e);
var px=Math.max(4,Math.min(96,p.x/prevCn.width*100)),py=Math.max(4,Math.min(96,p.y/prevCn.height*100));
B.stickers[dragS.i].x=Math.round(px);B.stickers[dragS.i].y=Math.round(py);
drawCard(prevCn.getContext('2d'),prevCn.width,prevCn.height,B,prevCn.__img,0)});
document.addEventListener('pointerup',function(){dragS=null});document.addEventListener('pointercancel',function(){dragS=null});
// ---- /core A ----
    // ---- core B ----
function compressImage(file,maxPx,q){return new Promise(function(res,rej){
var fr=new FileReader();fr.onerror=function(){rej(fr.error||new Error('read'))};
fr.onload=function(){var img=new Image();img.onerror=function(){rej(new Error('decode'))};
img.onload=function(){var w=img.width||1,h=img.height||1,s=Math.min(1,maxPx/Math.max(w,h));
var cn=document.createElement('canvas');cn.width=Math.max(1,Math.round(w*s));cn.height=Math.max(1,Math.round(h*s));
var x=cn.getContext('2d');x.drawImage(img,0,0,cn.width,cn.height);
try{res(cn.toDataURL('image/jpeg',q))}catch(e){rej(e)}};img.src=fr.result};fr.readAsDataURL(file)})}
function loadPhoto(src){return new Promise(function(res){if(!src){res(null);return}
var i=new Image();i.onload=function(){res(i)};i.onerror=function(){res(null)};i.src=src})}
function wrapText(x,text,cx,y,maxW,lh,maxLines,align,offFn,alpha){var out=[];
text.split('\n').forEach(function(ln){var w=ln.split(' '),cur='';
w.forEach(function(t){var test=cur?cur+' '+t:t;
if(x.measureText(test).width>maxW&&cur){out.push(cur);cur=t}else cur=test});out.push(cur)});
if(out.length>maxLines){out=out.slice(0,maxLines);if(out.length)out[out.length-1]+='…'}
var prevA=x.globalAlpha;
for(var i=0;i<out.length;i++){if(alpha!==undefined)x.globalAlpha=alpha;x.fillText(out[i],cx,y+i*lh+(offFn?offFn(i):0))}
x.globalAlpha=prevA;return out.length}
var STAR=new Path2D('M50 20 Q56 47 80 55 Q56 63 50 90 Q44 63 20 55 Q44 47 50 20 Z');
function drawCard(x,W,H,c,img,t,opt){
t=t||0;opt=opt||{};var col=colors(c);
var g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);x.fillStyle=g;x.fillRect(0,0,W,H);
if(img){x.save();if(c.pblur&&x.filter!==undefined)x.filter='blur('+(c.pblur*W/1080*2)+'px)';
var s=c.pfit==='contain'?Math.min(W/img.width,H/img.height):Math.max(W/img.width,H/img.height);
var dw=img.width*s,dh=img.height*s;x.drawImage(img,(W-dw)/2,(H-dh)/2,dw,dh);x.restore()}
var vg=x.createLinearGradient(0,0,0,H);vg.addColorStop(0,'rgba(8,8,12,'+(c.veil/200)+')');vg.addColorStop(1,'rgba(8,8,12,'+(c.veil/100)+')');x.fillStyle=vg;x.fillRect(0,0,W,H);
if(t){var sx=((t*0.35)%1.6-0.3)*W;var sg=x.createLinearGradient(sx,0,sx+W*0.35,H);
sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,255,255,.09)');sg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=sg;x.fillRect(0,0,W,H)}
if(c.frame==='minimal'){x.strokeStyle='rgba(255,255,255,.6)';x.lineWidth=6;x.strokeRect(24,24,W-48,H-48)}
if(c.frame==='gold'){x.strokeStyle='#f6a21b';x.lineWidth=14;x.strokeRect(26,26,W-52,H-52);x.lineWidth=4;x.strokeRect(48,48,W-96,H-96)}
if(c.frame==='neon'){x.strokeStyle='#57a8ff';x.lineWidth=10;x.shadowColor='#57a8ff';x.shadowBlur=30;x.strokeRect(26,26,W-52,H-52);x.shadowBlur=0}
var fc=(FONTS[c.font]||FONTS[0]).cv,fs=c.tsize/100;
var al=c.align||'center';var tx=al==='left'?110:al==='right'?W-110:W/2;
x.textAlign=al==='left'?'left':al==='right'?'right':'center';
x.textBaseline='middle';x.fillStyle='#fff';x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=18;
c.stickers.forEach(function(st,i){var bob=t?Math.sin(t*2.2+i)*10:0;x.save();
x.font=(96*(t?1+Math.sin(t*2.2+i)*.06:1))+'px serif';x.textAlign='center';
x.fillText(st.e,W*st.x/100,H*st.y/100+bob);x.restore()});
var nameY=H*0.24;
if(!c.__blank){x.font='900 '+(76*fs)+'px '+fc;x.fillText(c.name||'Дорогой друг',tx,nameY);}
var y=nameY+70*fs;
if(!c.__blank&&c.date){x.font='700 '+(40*fs)+'px '+fc;x.fillText(dstr(c.date),tx,y);y+=76*fs}
var btxt=bodyText(c);
if(opt.typewriter)btxt=btxt.slice(0,Math.max(0,opt.n|0));
if(c.__blank)btxt='';
var lh=66*fs;
var offFn=opt.wave?function(i){return Math.sin((opt.t||0)*3+i*0.9)*12}:null;
x.font='400 '+(46*fs)+'px '+fc;wrapText(x,btxt,tx,y+40,W-220,lh,Math.max(1,Math.floor((H-y-200)/lh)),al,offFn,opt.fade?opt.alpha:undefined);
x.shadowBlur=0;x.save();x.translate(W/2-24,H-118);x.scale(.48,.48);x.fillStyle='#f6a21b';
x.shadowColor='rgba(246,162,27,.8)';x.shadowBlur=18;x.fill(STAR);x.restore();
x.textAlign='center';x.font='800 34px '+fc;x.globalAlpha=.9;x.fillStyle='#fff';x.fillText('М О М Е Н Т',W/2,H-58);x.globalAlpha=1;
if(t){for(var i=0;i<26;i++){var px=(i*137.5)%W,py=((t*160+i*90)%(H+120))-60;x.save();x.globalAlpha=.7;
x.fillStyle=CC[i%CC.length];x.translate(px,py);x.rotate(t*2+i);x.fillRect(-5,-3,10,6);x.restore()}}}
function renderCardImage(c){var r=RATIOS[c.ratio]||RATIOS['4:5'];
return loadPhoto(c.photo).then(function(img){var cn=document.createElement('canvas');cn.width=r[0];cn.height=r[1];
drawCard(cn.getContext('2d'),r[0],r[1],c,img,0);return cn.toDataURL('image/png')})}
var lastImg='';
function openSave(d){lastImg=d;$('#saveImg').src=d;openSheet('#saveModal')}
function downloadImg(){try{var a=document.createElement('a');a.href=lastImg;a.download='moment.png';
document.body.appendChild(a);a.click();a.remove();toast('Сохраняю…')}catch(e){toast('Зажми картинку, чтобы сохранить')}}
function shareImg(){fetch(lastImg).then(function(r){return r.blob()}).then(function(b){
var f=new File([b],'moment.png',{type:'image/png'});
if(navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f],title:'Момент'});throw 0})
.catch(function(){toast('Открой «Скачать» или зажми картинку')})}

var animInt=null,animRaf=null;
function openAnim(){if(!B)return;$('#animCard').innerHTML='';var cn=cardEl(B);cn.style.maxWidth='400px';$('#animCard').appendChild(cn);
$('#animOverlay').classList.add('show');burst(innerWidth/2,innerHeight*.3,70);clearInterval(animInt);animInt=null;
if(animRaf)cancelAnimationFrame(animRaf);
var t0=performance.now();
(function loop(now){if(!$('#animOverlay').classList.contains('show'))return;
var t=(now-t0)/1000;drawCard(cn.getContext('2d'),cn.width,cn.height,B,cn.__img,Math.min(t,20));animRaf=requestAnimationFrame(loop)})(t0);
animInt=setInterval(function(){burst(Math.random()*innerWidth,innerHeight*.25,22)},900)}
function closeAnim(){$('#animOverlay').classList.remove('show');clearInterval(animInt);animInt=null;if(animRaf){cancelAnimationFrame(animRaf);animRaf=null}}

var vidRec=null,vidRaf=null,vidCancel=false;
function exportVideo(){if(!B)return;
if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){toast('Видео не поддерживается — сохрани PNG');return}
closeAnim();var r=RATIOS[B.ratio]||RATIOS['4:5'];var W=Math.round(r[0]/2),H=Math.round(r[1]/2);
var cn=$('#vidCanvas');cn.width=W;cn.height=H;var x=cn.getContext('2d');
$('#vidOverlay').classList.add('show');$('#vidProg').style.width='0%';$('#vidMsg').textContent='Записываем видео…';vidCancel=false;
loadPhoto(B.photo).then(function(img){
var mime='video/webm;codecs=vp9';if(!MediaRecorder.isTypeSupported(mime))mime='video/webm;codecs=vp8';
if(!MediaRecorder.isTypeSupported(mime))mime='video/webm';
var chunks=[],stream;
try{stream=cn.captureStream(30);vidRec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4000000})}
catch(e){$('#vidOverlay').classList.remove('show');toast('Не удалось начать запись');return}
vidRec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data)};
vidRec.onstop=function(){cancelAnimationFrame(vidRaf);vidRaf=null;$('#vidOverlay').classList.remove('show');
if(vidCancel){toast('Запись отменена');return}
var blob=new Blob(chunks,{type:'video/webm'});var url=URL.createObjectURL(blob);
var a=document.createElement('a');a.href=url;a.download='moment.webm';document.body.appendChild(a);a.click();a.remove();
setTimeout(function(){URL.revokeObjectURL(url)},4000);toast('Видео сохранено');burst(innerWidth/2,innerHeight*.4,70)};
var DUR=B.vdur||10,t0=performance.now();vidRec.start();
function frame(now){var t=(now-t0)/1000;drawCard(x,W,H,B,img,t);$('#vidProg').style.width=Math.min(100,t/DUR*100)+'%';
if(t>=DUR||vidCancel){try{vidRec.stop()}catch(e){}return}vidRaf=requestAnimationFrame(frame)}
vidRaf=requestAnimationFrame(frame)})}
function cancelVideo(){vidCancel=true;if(vidRec&&vidRec.state!=='inactive'){try{vidRec.stop()}catch(e){}}
else{$('#vidOverlay').classList.remove('show')}}
// ---- /core B ----
    // ---- core C ----
/* QR: byte mode, level L, версии 1–20 */
var QT=[[1,7,[[1,19]]],[2,10,[[1,34]]],[3,15,[[1,55]]],[4,20,[[1,80]]],[5,26,[[1,108]]],[6,18,[[2,68]]],[7,20,[[2,78]]],[8,24,[[2,97]]],[9,30,[[2,116]]],[10,18,[[2,68],[2,69]]]];
var QA=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
(function(){
function rawCW(v){var r=(16*v+128)*v+64;if(v>=2){var na=Math.floor(v/7)+2;r-=(25*na-10)*na-55;if(v>=7)r-=36}return Math.floor(r/8)}
var ECL=[7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28];
var BLK=[1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8];
for(var v=11;v<=20;v++){
var R=rawCW(v),B=BLK[v-1],E=ECL[v-1];
var sh=Math.floor(R/B),ns=B-(R%B),dS=sh-E,dL=dS+1,g=[];
if(ns>0)g.push([ns,dS]);if(B-ns>0)g.push([B-ns,dL]);
QT.push([v,E,g])}
QA.push([6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90]);
})();
var GE=new Array(512),GL=new Array(256);
(function(){var v=1;for(var i=0;i<255;i++){GE[i]=v;GL[v]=i;v<<=1;if(v&256)v^=285}for(var i=255;i<512;i++)GE[i]=GE[i-255]})();
function gm(a,b){return a===0||b===0?0:GE[GL[a]+GL[b]]}
function rgen(n){var p=[1];for(var i=0;i<n;i++){var q=[];for(var k=0;k<=p.length;k++)q[k]=0;
for(var j=0;j<p.length;j++){q[j]^=p[j];q[j+1]^=gm(p[j],GE[i])}p=q}return p}
function rsec(d,n){var g=rgen(n),r=[];for(var i=0;i<n;i++)r[i]=0;
for(var i=0;i<d.length;i++){var f=d[i]^r[0];r.shift();r.push(0);if(f)for(var j=0;j<n;j++)r[j]^=gm(g[j+1],f)}return r}
function utf8(s){if(window.TextEncoder)return Array.prototype.slice.call(new TextEncoder().encode(s));
var u=unescape(encodeURIComponent(s)),a=[];for(var i=0;i<u.length;i++)a.push(u.charCodeAt(i));return a}
function qrMatrix(text){
var bytes=utf8(text),tb=null,ver=0;
for(var i=0;i<QT.length;i++){var dc=0;QT[i][2].forEach(function(g){dc+=g[0]*g[1]});var cb=QT[i][0]<=9?8:16;
if(4+cb+bytes.length*8<=dc*8){tb=QT[i];ver=tb[0];break}}
if(!tb)return null;
var bits=[],cb=ver<=9?8:16;
function put(v,n){for(var i=n-1;i>=0;i--)bits.push((v>>i)&1)}
put(4,4);put(bytes.length,cb);bytes.forEach(function(b){put(b,8)});
var dcw=0;tb[2].forEach(function(g){dcw+=g[0]*g[1]});var cap=dcw*8;
for(var i=0;i<4&&bits.length<cap;i++)bits.push(0);
while(bits.length%8)bits.push(0);
var data=[];for(var i=0;i<bits.length;i+=8){var v=0;for(var j=0;j<8;j++)v=(v<<1)|bits[i+j];data.push(v)}
var pads=[236,17],pi=0;while(data.length<dcw)data.push(pads[pi++%2]);
var blocks=[],off=0;tb[2].forEach(function(g){for(var b=0;b<g[0];b++){var d=data.slice(off,off+g[1]);off+=g[1];blocks.push({d:d,e:rsec(d,tb[1])})}});
var out=[],maxD=0;blocks.forEach(function(b){maxD=Math.max(maxD,b.d.length)});
for(var i=0;i<maxD;i++)blocks.forEach(function(b){if(i<b.d.length)out.push(b.d[i])});
for(var i=0;i<tb[1];i++)blocks.forEach(function(b){out.push(b.e[i])});
var N=17+ver*4,m=[],res=[];
for(var r=0;r<N;r++){m[r]=[];res[r]=[];for(var c=0;c<N;c++){m[r][c]=null;res[r][c]=false}}
function finder(r,c){for(var i=-1;i<=7;i++)for(var j=-1;j<=7;j++){var rr=r+i,cc=c+j;if(rr<0||rr>=N||cc<0||cc>=N)continue;
var on=(i>=0&&i<=6&&(j===0||j===6))||(j>=0&&j<=6&&(i===0||i===6))||(i>=2&&i<=4&&j>=2&&j<=4);m[rr][cc]=on;res[rr][cc]=true}}
finder(0,0);finder(N-7,0);finder(0,N-7);
for(var i=8;i<N-8;i++){if(m[6][i]===null){m[6][i]=i%2===0;res[6][i]=true}if(m[i][6]===null){m[i][6]=i%2===0;res[i][6]=true}}
var ap=QA[ver-1];ap.forEach(function(r){ap.forEach(function(c){if((r===6&&c===6)||(r===6&&c===N-7)||(r===N-7&&c===6))return;
for(var i=-2;i<=2;i++)for(var j=-2;j<=2;j++){m[r+i][c+j]=Math.max(Math.abs(i),Math.abs(j))!==1;res[r+i][c+j]=true}})});
for(var i=0;i<9;i++){if(m[8][i]===null){m[8][i]=false;res[8][i]=true}if(m[i][8]===null){m[i][8]=false;res[i][8]=true}}
for(var i=0;i<8;i++){m[8][N-1-i]=false;res[8][N-1-i]=true;m[N-1-i][8]=false;res[N-1-i][8]=true}
m[N-8][8]=true;res[N-8][8]=true;
if(ver>=7){var vb=ver<<12,rm=ver<<12;for(var i=17;i>=12;i--)if(rm&(1<<i))rm^=0x1F25<<(i-12);vb=(ver<<12)|rm;
for(var i=0;i<18;i++){var b=((vb>>i)&1)===1;m[Math.floor(i/3)][i%3+N-11]=b;res[Math.floor(i/3)][i%3+N-11]=true;
m[i%3+N-11][Math.floor(i/3)]=b;res[i%3+N-11][Math.floor(i/3)]=true}}
function maskAt(p,r,c){switch(p){case 0:return (r+c)%2===0;case 1:return r%2===0;case 2:return c%3===0;case 3:return (r+c)%3===0;
case 4:return (Math.floor(r/2)+Math.floor(c/3))%2===0;case 5:return (r*c)%2+(r*c)%3===0;case 6:return ((r*c)%2+(r*c)%3)%2===0;
default:return ((r*c)%3+(r+c)%2)%2===0}}
function fmt(mask){var d=(1<<3)|mask,rm=d<<10;for(var i=14;i>=10;i--)if(rm&(1<<i))rm^=0x537<<(i-10);return ((d<<10)|rm)^0x5412}
function build(mask){var g=[];for(var r=0;r<N;r++){g[r]=[];for(var c=0;c<N;c++)g[r][c]=m[r][c]}
var inc=-1,row=N-1,bi=7,by=0;
for(var col=N-1;col>0;col-=2){if(col===6)col--;
while(true){for(var k=0;k<2;k++){var cc=col-k;if(g[row][cc]===null){var dark=false;if(by<out.length)dark=((out[by]>>>bi)&1)===1;
if(maskAt(mask,row,cc))dark=!dark;g[row][cc]=dark;bi--;if(bi===-1){by++;bi=7}}}
row+=inc;if(row<0||row>=N){row-=inc;inc=-inc;break}}}
var f=fmt(mask);
for(var i=0;i<15;i++){var b=((f>>i)&1)===1;
if(i<6)g[i][8]=b;else if(i<8)g[i+1][8]=b;else g[N-15+i][8]=b;
if(i<8)g[8][N-i-1]=b;else if(i<9)g[8][15-i]=b;else g[8][14-i]=b}
g[N-8][8]=true;return g}
function penalty(g){var p=0,i,j;
for(i=0;i<N;i++){var run=1;for(j=1;j<N;j++){if(g[i][j]===g[i][j-1])run++;else{if(run>=5)p+=3+run-5;run=1}}if(run>=5)p+=3+run-5}
for(j=0;j<N;j++){var run=1;for(i=1;i<N;i++){if(g[i][j]===g[i-1][j])run++;else{if(run>=5)p+=3+run-5;run=1}}if(run>=5)p+=3+run-5}
for(i=0;i<N-1;i++)for(j=0;j<N-1;j++){var v=g[i][j];if(v===g[i][j+1]&&v===g[i+1][j]&&v===g[i+1][j+1])p+=3}
var pat=[true,false,true,true,true,false,true,false,false,false,false],pat2=pat.slice().reverse();
function match(get,start,pp){for(var k=0;k<11;k++)if(get(start,k)!==pp[k])return false;return true}
for(i=0;i<N;i++)for(j=0;j<=N-11;j++){if(match(function(s,k){return g[i][s+k]},j,pat))p+=40;if(match(function(s,k){return g[i][s+k]},j,pat2))p+=40}
for(j=0;j<N;j++)for(i=0;i<=N-11;i++){if(match(function(s,k){return g[s+k][j]},i,pat))p+=40;if(match(function(s,k){return g[s+k][j]},i,pat2))p+=40}
var dark=0;for(i=0;i<N;i++)for(j=0;j<N;j++)if(g[i][j])dark++;
p+=Math.floor(Math.abs(dark*100/(N*N)-50)/5)*10;return p}
var best=null,bp=Infinity;for(var mk=0;mk<8;mk++){var g=build(mk),p=penalty(g);if(p<bp){bp=p;best=g}}
return best}
function drawQR(text,box){var m=qrMatrix(text);
if(!m){box.innerHTML='<div class="hintbox" style="margin-top:13px">Ссылка длиннее, чем вмещает QR. Отправь её кнопкой «Поделиться» или «Скопировать» — так надёжнее.</div>';return}
var N=m.length,q=4,S=6,size=(N+q*2)*S;
var cn=document.createElement('canvas');cn.width=size;cn.height=size;var x=cn.getContext('2d');
x.fillStyle='#fff';x.fillRect(0,0,size,size);x.fillStyle='#111';
for(var r=0;r<N;r++)for(var c=0;c<N;c++)if(m[r][c])x.fillRect((c+q)*S,(r+q)*S,S,S);
box.innerHTML='<div class="qrbox"><div class="qh">Наведи камеру — откроется сюрприз</div></div>';
box.firstChild.appendChild(cn);
var b=document.createElement('button');b.type='button';b.className='btn btn-ghost btn-sm';b.style.width='auto';b.textContent='💾 Скачать QR';
b.onclick=function(){var a=document.createElement('a');a.href=cn.toDataURL('image/png');a.download='moment-qr.png';a.click();toast('QR сохранён')};
box.firstChild.appendChild(b)}

var secretPayload=null,secretURL='',secretMode='local',revealB=null,revealP=null,revealCn=null,revealIv=null,rTotal=10,rUnlock=0,cStarted=false,RC=326.726,secAnim='none',revealA='none',secEffect='none',revealE='none';
var secretCreating=false,secretFetchPending=false;
function setRing(f){var r=$('#rRing');if(r)r.style.strokeDashoffset=String(RC*(1-Math.max(0,Math.min(1,f))))}
function readSecret(){var n=$('#sName').value.trim(),t=$('#sText').value.trim(),s=parseInt($('#sSec').value,10);
if(!isFinite(s))s=10;s=Math.max(3,Math.min(3600,s));
var m=secMode==='date'?'date':'timer',at=0;
if(m==='date'){at=readDateInput();if(!at)at=Date.now()+3600000}
var muEl=document.getElementById('sMusic'),mfEl=document.getElementById('sFade');
var mf=mfEl?(parseInt(mfEl.value,10)||0):25;if(mf<0)mf=0;if(mf>180)mf=180;
return{n:n,t:t,d:s,s:parseInt($('#sStyle').value,10)||0,a:secAnim,e:secEffect,m:m,at:at,mu:muEl?muEl.value:'none',mf:mf}}
var SERVER_URL='https://functions.yandexcloud.net/d4edlasmsjm5n6c0aa26';
function withTimeout(p,ms){return Promise.race([p,new Promise(function(_,rej){setTimeout(function(){rej(new Error('timeout'))},ms)})])}
function b64bytes(arr){var s='';for(var i=0;i<arr.length;i++)s+=String.fromCharCode(arr[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function unb64bytes(str){str=str.replace(/-/g,'+').replace(/_/g,'/');while(str.length%4)str+='=';var bin=atob(str),a=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return a}
function randomBytes(n){var a=new Uint8Array(n);if(window.crypto&&window.crypto.getRandomValues)window.crypto.getRandomValues(a);else for(var i=0;i<n;i++)a[i]=Math.floor(Math.random()*256);return a}
function payloadBytes(obj){var json=JSON.stringify(obj);
if(window.CompressionStream&&window.DecompressionStream){
try{var st=new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'));
return new Response(st).arrayBuffer().then(function(ab){var u=new Uint8Array(ab);var o=new Uint8Array(u.length+1);o[0]=122;o.set(u,1);return o})}catch(e){}}
var e=new TextEncoder().encode(json),o2=new Uint8Array(e.length+1);o2[0]=106;o2.set(e,1);return Promise.resolve(o2)}
function payloadJson(buf){var u=new Uint8Array(buf),tag=u[0];
if(tag===122&&window.DecompressionStream){
try{var st=new Blob([u.slice(1)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
return new Response(st).arrayBuffer().then(function(ab){return JSON.parse(new TextDecoder().decode(ab))})}catch(e){return Promise.resolve(null)}}
if(tag===106)return Promise.resolve(JSON.parse(new TextDecoder().decode(u.slice(1))));
return Promise.resolve(JSON.parse(new TextDecoder().decode(u)))}
function encPayload(obj,keyBytes){return payloadBytes(obj).then(function(data){
return crypto.subtle.importKey('raw',keyBytes,'AES-GCM',false,['encrypt','decrypt']).then(function(key){
var iv=randomBytes(12);
return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,data).then(function(ct){return b64bytes(iv)+'.'+b64bytes(new Uint8Array(ct))})})})}
function decPayload(blob,keyBytes){var parts=blob.split('.');
return crypto.subtle.importKey('raw',keyBytes,'AES-GCM',false,['encrypt','decrypt']).then(function(key){
return crypto.subtle.decrypt({name:'AES-GCM',iv:unb64bytes(parts[0])},key,unb64bytes(parts[1]))}).then(function(buf){return payloadJson(buf)})}
function compactPayload(p){var o={n:p.n,t:p.t,d:p.d,s:p.s||0};
if(p.a&&p.a!=='none')o.a=p.a;
if(p.e&&p.e!=='none')o.e=p.e;
if(p.m==='date'){o.m='date';o.at=p.at}
if(p.mu&&p.mu!=='none'){o.mu=p.mu;o.mf=p.mf}
return o}
async function saveSecretRemote(p){var tg=typeof PLAT!=='undefined'&&PLAT.kind==='tg'&&PLAT.tg;
var payload=tg?{initData:tg.initData||'',data:p}:{userId:myUserId(),data:p};
var headers=Object.assign({'Content-Type':'application/json'},authHeaders());
var r=await withTimeout(fetch(SERVER_URL+'?action=save-secret',{method:'POST',headers:headers,body:JSON.stringify(payload)}),5000);
if(!r.ok){var err=new Error('http '+r.status);err.status=r.status;throw err}var d=await r.json();
if(!d||typeof d.token!=='string'||!d.token)throw new Error('bad payload');return d.token}
function saveSecretLocal(p){var key=randomBytes(16);return encPayload(p,key).then(function(blob){return 'l.'+blob+'.'+b64bytes(key)})}
function loadSecretFromHash(raw){if(!raw)return Promise.resolve(null);
if(raw.indexOf('l.')===0){var rest=raw.slice(2);var ix=rest.lastIndexOf('.');
return decPayload(rest.slice(0,ix),unb64bytes(rest.slice(ix+1))).catch(function(){return null})}
return withTimeout(fetch(SERVER_URL+'?action=get-secret&token='+encodeURIComponent(raw)),5000).then(function(r){if(!r.ok)return null;return r.json()}).then(function(d){
if(!d||!d.data)return null;
if(d.locked)return{m:d.data.m||'timer',d:d.data.d,at:d.data.at,s:d.data.s||0,__locked:true,__token:raw,__unlockAt:Number(d.unlockAt)};
return d.data}).catch(function(){return null})}
function secretCard(p){var c=defCard('bday');c.name=p.n;c.text=p.t;c.style=p.s||0;c.stickers=[{e:'🎁',x:15,y:14},{e:'✨',x:85,y:15}];return c}
var secPrevCn=null;
function updateSecretPreview(){var p=readSecret();$('#sCount').textContent=$('#sText').value.length;
var host=$('#sPreview');
if(!host.querySelector('.p-blur')){host.innerHTML='';var w0=document.createElement('div');w0.className='p-blur';host.appendChild(w0);
var l0=document.createElement('div');l0.className='p-lock';host.appendChild(l0)}
var wrap=host.querySelector('.p-blur'),lk=host.querySelector('.p-lock'),sc=secretCard(p);
if(!secPrevCn||secPrevCn.parentNode!==wrap){if(secPrevCn&&secPrevCn.parentNode)secPrevCn.parentNode.removeChild(secPrevCn);
secPrevCn=cardEl(sc);wrap.appendChild(secPrevCn)}
else{getPhoto(sc.photo,function(img){drawCard(secPrevCn.getContext('2d'),secPrevCn.width,secPrevCn.height,sc,img,0)})}
secPrevCn.__card=sc;
if(p.m==='date')lk.innerHTML='<div class="p-num">📅</div><div class="p-wait">откроется '+esc(fmtDateShort(p.at))+'</div>';
else lk.innerHTML='<div class="p-num">'+p.d+'</div><div class="p-wait">отсчёт после заставки</div>';
$$('#sPresets .preset').forEach(function(b){b.classList.toggle('on',parseInt(b.getAttribute('data-arg'),10)===p.d)})}
async function createSecret(){if(secretCreating)return;secretCreating=true;
try{var p=readSecret();if(!p.n||!p.t){toast('Заполни имя и текст');return}
var consumeFree=false,freeMessage='';
if(!PRO){
if(FREE_USED){showPaymentModal();return}
if(p.m==='date'){
if(p.at<=Date.now()){toast('Выбери дату в будущем');return}
if(p.at-Date.now()>CFG.maxFreeDateDays*86400000){toast('Бесплатно — открытие не дальше чем через '+CFG.maxFreeDateDays+' дн.');return}
consumeFree=true;freeMessage='Первая бесплатно: открытие по дате'
}else{
p.d=Math.min(p.d,5);p.a='none';p.e='none';consumeFree=true;freeMessage='Первая бесплатно: таймер 5 с, без эффектов'}}
secretPayload=p;var token=null,mode='local';
var pack=compactPayload(p);
try{token=await saveSecretRemote(pack);mode='remote'}catch(e){if(e&&e.status===401){toast('Войди по email, чтобы восстановить доступ');openAuthModal();return}
if(e&&e.status>=400&&e.status<500){toast(e.status===403?'Нужен PRO или доступная бесплатная попытка':'Не удалось проверить доступ');return}
if(PRO){toast('Для PRO нужна связь с сервером');return}
try{token=await saveSecretLocal(pack);mode='local'}catch(e2){toast('Не удалось создать ссылку');return}}
secretMode=mode;secretURL=location.href.split('#')[0]+'#s='+token;
if(consumeFree){FREE_USED=true;lsSet('freeUsed','true');toast(freeMessage)}
$('#sLink').textContent=secretURL;var L=secretURL.length,ok=L<600;
$('#sMeta').innerHTML='<span class="dot" style="background:'+(ok?'var(--teal)':'var(--amber)')+'"></span>'+L+' символов · '+(mode==='remote'?'серверное хранение, текст не в ссылке':'ссылка зашифрована, ключ внутри');
$('#sResult').style.display='block';drawQR(secretURL,$('#sQR'));
var dRows='<div class="drow"><span class="k">Имя</span><span class="v">'+esc(p.n)+'</span></div>'
+'<div class="drow"><span class="k">Текст</span><span class="v">'+p.t.length+' симв.</span></div>'
+(p.m==='date'?'<div class="drow"><span class="k">Откроется</span><span class="v">'+esc(fmtDateTime(p.at))+'</span></div>':'<div class="drow"><span class="k">Таймер</span><span class="v">'+p.d+' с</span></div>')
+'<div class="drow"><span class="k">Старт</span><span class="v">'+(p.m==='date'?'по назначенной дате':'после заставки')+'</span></div>'
+'<div class="drow"><span class="k">Музыка</span><span class="v">'+(p.mu&&p.mu!=='none'?esc((MUSIC.themes[p.mu]||{n:p.mu}).n)+', гаснет через '+p.mf+' с':'без музыки')+'</span></div>'
+'<div class="drow"><span class="k">Стиль</span><span class="v">'+esc((STYLES[p.s]||STYLES[0]).n)+'</span></div>';
$('#sDiagBox').innerHTML=dRows;
updateSecretPreview();burst(innerWidth/2,innerHeight*.4,60);$('#sResult').scrollIntoView({behavior:'smooth',block:'nearest'})
}finally{secretCreating=false}}
function renderReveal(p){revealP=p;revealA=p.a||'none';revealE=p.e||'none';cStarted=false;clearInterval(revealIv);revealIv=null;
var dm=(p.m==='date');
rTotal=(!dm&&typeof p.d==='number'&&p.d>0)?p.d:10;
if(dm&&p.at)rTotal=Math.max(1,Math.round((p.at-Date.now())/1000));
var ph=secretCard(p);ph.__blank=true;
var host=$('#revealCard');host.innerHTML='';var bl=document.createElement('div');bl.className='blurcard';
bl.appendChild(cardEl(ph));host.appendChild(bl);
$('#reveal').classList.remove('open');$('#reveal').classList.add('waiting');$('#rActions').style.display='none';
$('#rNum').textContent=rTotal;$('#rHint').textContent='готовим сюрприз…';
$('#rSub').textContent=dm?'Твоё поздравление откроется в':'Твоё поздравление откроется через';
$('#reveal').classList.toggle('datemode',dm);
var dc=document.getElementById('rDateCal');if(dc)dc.textContent=dm?fmtDateTime(p.at):'';
var mb=document.getElementById('rMusicBtn');if(mb){if(p.mu&&p.mu!=='none')mb.classList.add('show');else mb.classList.remove('show')}
setRing(1);showView('reveal')}
function tickReveal(){var ms=rUnlock-Date.now(),left=Math.max(0,Math.ceil(ms/1000));$('#rNum').textContent=left;
setRing(rTotal>0?Math.max(0,ms/1000)/rTotal:0);
if(revealP&&revealP.m==='date'){var db=document.getElementById('rDateBig');if(db)db.textContent=fmtLeft(ms);
var ds=document.getElementById('rDateSub');if(ds)ds.textContent='до открытия осталось'}
if(ms<=0&&revealP&&revealP.__locked){
if(secretFetchPending)return;secretFetchPending=true;
loadSecretFromHash(revealP.__token).then(function(p){secretFetchPending=false;
if(p&&!p.__locked){renderReveal(p);cStarted=true;rTotal=1;rUnlock=Date.now();tickReveal();return}
if(p&&p.__locked)revealP=p;
rUnlock=p&&p.__unlockAt>Date.now()?p.__unlockAt:Date.now()+1000;rTotal=Math.max(1,Math.ceil((rUnlock-Date.now())/1000));
revealIv=setInterval(tickReveal,250)}).catch(function(){secretFetchPending=false;rUnlock=Date.now()+1000;revealIv=setInterval(tickReveal,250)});
return}
if(ms<=0){clearInterval(revealIv);revealIv=null;$('#reveal').classList.remove('waiting');$('#reveal').classList.add('open');
var host=$('#revealCard');host.innerHTML='';revealB=secretCard(revealP||{n:'',t:'',d:10});
var cn=cardEl(revealB);host.appendChild(cn);revealCn=cn;
$('#rActions').style.display='grid';$('#rSub').textContent='Сюрприз открыт 🎉';burst(innerWidth/2,innerHeight*.35,110);playTextAnim();playRevealEffect();startRevealMusic()}}
function playRevealEffect(){if(!revealE||revealE==='none')return;
var syms={confetti:['🎉','','✨'],stars:['⭐','🌟','✨'],hearts:['❤️','💖','💕']}[revealE]||['🎉'];
for(var i=0;i<24;i++){var sp=document.createElement('span');sp.textContent=syms[i%syms.length];
sp.style.cssText='position:fixed;top:-40px;left:'+(Math.random()*100)+'%;font-size:'+(18+Math.random()*18)+'px;z-index:95;pointer-events:none;animation:fallEmoji '+(2+Math.random()*2)+'s linear '+(Math.random()*1.5)+'s forwards';
document.body.appendChild(sp);setTimeout(function(s){return function(){if(s.parentNode)s.parentNode.removeChild(s)}}(sp),7000)}}
function playTextAnim(){if(!revealA||revealA==='none'||!revealCn)return;
var full=bodyText(revealB),t0=performance.now();
var dur=revealA==='typewriter'?Math.max(1200,full.length*42):1800;
function step(now){var t=(now-t0)/1000;var opt={};
if(revealA==='typewriter'){opt.typewriter=1;opt.n=Math.max(1,Math.floor(full.length*Math.min(1,t*1000/dur)))}
else if(revealA==='wave'){opt.wave=1;opt.t=t}
else if(revealA==='fade'){opt.fade=1;opt.alpha=Math.min(1,t/1.2)}
drawCard(revealCn.getContext('2d'),revealCn.width,revealCn.height,revealB,revealCn.__img,t,opt);
if(t<dur/1000+0.3)requestAnimationFrame(step)}
requestAnimationFrame(step)}
function beginCountdown(p,key,test){if(cStarted)return;cStarted=true;clearInterval(revealIv);
if(p&&p.__locked){rUnlock=Number(p.__unlockAt)||Date.now()+1000;rTotal=Math.max(1,Math.ceil((rUnlock-Date.now())/1000));
$('#rHint').textContent='наберись терпения 😉';tickReveal();if(rUnlock>Date.now())revealIv=setInterval(tickReveal,250);return}
if(p&&p.m==='date'){
var at=Number(p.at)||0;if(!at)at=Date.now()+10000;
rUnlock=at;rTotal=Math.max(1,Math.round((at-Date.now())/1000));
if(!test){var kd='moment.rev.'+(key||'x');if(!lsGet(kd))lsSet(kd,String(at))}
}else if(typeof p.d==='number'){
var k='moment.rev.'+(key||'x'),f=lsGet(k);if(test||!f){f=String(Date.now());if(!test)lsSet(k,f)}
rTotal=p.d>0?p.d:10;rUnlock=parseInt(f,10)+rTotal*1000
}else{rTotal=10;rUnlock=Date.now()+10000}
$('#reveal').classList.remove('waiting');
$('#rHint').textContent=(p&&p.m==='date')?'приходится подождать 😉':'наберись терпения 😉';
tickReveal();
if(rUnlock-Date.now()>0)revealIv=setInterval(tickReveal,250)}
function startReveal(p,key,test){renderReveal(p);(window.__whenSplashDone||function(f){f()})(function(){beginCountdown(p,key,test)})}
document.addEventListener('visibilitychange',function(){if(!document.hidden&&cStarted&&revealIv)tickReveal()});

function renderUpcoming(){var now=new Date(),y=now.getFullYear();
var list=HOLIDAYS.filter(function(h){return h.d}).map(function(h){var p=h.d.split('-');var d=new Date(y,+p[0]-1,+p[1]);
if(d<new Date(now.getFullYear(),now.getMonth(),now.getDate()))d=new Date(y+1,+p[0]-1,+p[1]);
var days=Math.round((d-new Date(now.getFullYear(),now.getMonth(),now.getDate()))/86400000);return {n:h.n,d:d,days:days}});
list.sort(function(a,b){return a.days-b.days});
$('#upList').innerHTML=list.slice(0,3).map(function(x){return '<div class="uprow"><span class="d">'+pad(x.d.getDate())+'.'+pad(x.d.getMonth()+1)+'</span><span class="n">'+esc(x.n)+'</span><span class="ago">'+(x.days===0?'сегодня':x.days+' дн.')+'</span></div>'}).join('')}
function renderTpl(){$('#tplGrid').innerHTML=TPL.map(function(t,i){var s=STYLES[t.style];
return '<div class="tpl" data-act="tplUse" data-arg="'+i+'"><div class="thumb" style="background:linear-gradient(150deg,'+s.a+','+s.b+')"><div class="te">'+t.st.join(' ')+'</div><div class="tn">'+esc(t.n)+'</div></div><div class="meta">'+esc(t.n)+'<span>'+(t.type==='bday'?'День рождения':'Профессиональный')+' · '+esc(s.n)+'</span></div></div>'}).join('')}
function useTpl(i){var t=TPL[i];if(!t)return;var c=defCard(t.type);c.style=t.style;c.frame=t.frame;c.font=t.font;c.veil=t.veil;c.holiday=t.holiday||0;
c.stickers=t.st.map(function(e,k){return {e:e,x:k%2?86:14,y:k<2?14:84}});c.name='';openBuilder(t.type,c);toast('Шаблон загружен — впиши имя')}
// ---- /core C ----
    // ---- core D ----
NAVKEYS.builder='bday';
function route(act,arg,el){switch(act){
case 'home':closeAnim();closeSheets();clearInterval(revealIv);revealIv=null;cStarted=false;try{MUSIC.stop(0.6)}catch(e){}try{tgMainHide();tgBack(false)}catch(e){}try{history.replaceState(null,'',location.href.split('#')[0])}catch(e){}showView('home');renderLib();break;
case 'theme':applyTheme(theme==='night'?'day':'night');toast(theme==='day'?'Дневная тема':'Ночная тема');break;
case 'authOpen':openAuthModal();break;
case 'authClose':closeAuthModal();break;
case 'authRequest':requestEmailCode();break;
case 'authVerify':verifyEmailCode();break;
case 'authLogout':logoutAccount();break;
case 'open':if(arg==='bday'||arg==='pro')openBuilder(arg);else if(arg==='secret'){showView('secret');updateSecretPreview();try{tgMain('🎁 Создать ссылку',function(){createSecret()})}catch(e){}}else if(arg==='tpl'){renderTpl();showView('tpl')}else if(arg==='lib'){renderLib();showView('lib')}break;
case 'bBack':if($('#bData').style.display==='none'){showView('home');break}draftCache=B;$('#bFormat').style.display='block';$('#bData').style.display='none';showView('builder');break;
case 'fmt':openData();break;
case 'cAlign':B.align=arg;syncControls();break;
case 'cFit':B.pfit=arg;syncControls();break;
case 'cRatio':B.ratio=arg;syncControls();break;
case 'cDur':B.vdur=parseInt(arg,10)||10;syncControls();break;
case 'stkAdd':if(B.stickers.length>=8){toast('Максимум 8 стикеров');break}B.stickers.push({e:arg,x:20+Math.random()*60,y:20+Math.random()*60});renderTray();renderPreview();break;
case 'stkRm':B.stickers.splice(parseInt(arg,10),1);renderTray();renderPreview();break;
case 'cPhotoClear':B.photo='';$('#cPhoto').value='';renderPreview();break;
case 'bReset':var t=B.type,id=editingId,cr=B.created,od=B.order;B=defCard(t);B.id=id||B.id;B.created=cr||B.created;B.order=od||B.order;editingId=B.id;draftCache=null;syncControls();toast('Настройки сброшены');break;
case 'bRand':B.style=Math.floor(Math.random()*STYLES.length);B.ca='';B.cb='';B.frame=['none','minimal','gold','neon'][Math.floor(Math.random()*4)];B.font=Math.floor(Math.random()*FONTS.length);B.veil=15+Math.floor(Math.random()*10)*5;B.tsize=90+Math.floor(Math.random()*5)*10;syncControls();burst(innerWidth/2,innerHeight*.35,40);break;
case 'bFav':B.fav=!B.fav;$('#bFavBtn').textContent=B.fav?'★ В избранном':'☆ В избранное';if(editingId){var c=libById(editingId);if(c){c.fav=B.fav;saveLib();renderLib()}}break;
case 'bStore':storeCard();break;
case 'bSave':if(B)renderCardImage(B).then(openSave).catch(function(e){toast('Не удалось собрать картинку: '+(e&&e.message||'ошибка'))});break;
case 'bAnim':openAnim();break;
case 'bVideo':exportVideo();break;
case 'aClose':closeAnim();break;
case 'vClose':cancelVideo();break;
case 'mDownload':downloadImg();break;
case 'mShare':shareImg();break;
case 'closeSheets':closeSheets();break;
case 'sPreset':if(!PRO&&RESTRICTED_TIMERS.indexOf(String(arg))>=0){showPaymentModal();break}$('#sSec').value=arg;updateSecretPreview();break;
case 'sAnim':if(!PRO&&RESTRICTED_ANIM.indexOf(arg)>=0){showPaymentModal();break}$$('#sAnim button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-arg')===arg)});secAnim=arg;break;
case 'sEffect':if(!PRO&&RESTRICTED_EFFECT.indexOf(arg)>=0){showPaymentModal();break}$$('#sEffect button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-arg')===arg)});secEffect=arg;break;
case 'sMode':secMode=(arg==='date')?'date':'timer';
$$('#sMode button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-arg')===secMode)});
var tw=document.getElementById('sTimerWrap'),dw=document.getElementById('sDateWrap');
if(tw)tw.style.display=secMode==='date'?'none':'block';
if(dw)dw.style.display=secMode==='date'?'block':'none';
var hint=document.getElementById('sModeHint');
if(hint)hint.textContent=secMode==='date'?'Откроется ровно в указанный момент у всех, кто откроет ссылку. Раньше — только «ещё не открыто».':'Таймер идёт у получателя, когда он открыл ссылку. Раньше срока — нельзя.';
if(secMode==='date'&&!readDateInput()){var dnew=new Date(Date.now()+3600000);dnew.setMinutes(0,0,0);writeDateInput(dnew.getTime())}
updateSecretPreview();break;
case 'sDatePreset':setDatePreset(arg);updateSecretPreview();break;
case 'aiOpen':AI.open(arg);break;
case 'aiTone':AI.st.tone=arg;AI.sync();break;
case 'aiLen':AI.st.len=arg;AI.sync();break;
case 'aiGen':AI.gen(arg);break;
case 'aiUse':AI.use();break;
case 'aiStyle':AI.applyStyle();break;
case 'rMusic':toggleRevealMusic();break;
case 'sCreate':createSecret();break;
case 'sClose':$('#sResult').style.display='none';break;
case 'sShare':shareText('Момент — сюрприз',secretURL);break;
case 'sCopy':copyText(secretURL);break;
case 'sTest':var tp=readSecret();if(tp.t){secretPayload=tp;startReveal(tp,'test-'+Date.now(),true)}else{toast('Заполни текст')};break;
case 'notify':toast('Подписка скоро будет доступна!');break;
case 'sDiag':var d=$('#sDiagBox');d.style.display=d.style.display!=='none'?'none':'block';break;
case 'rSave':if(revealB)renderCardImage(revealB).then(openSave).catch(function(e){toast('Не удалось собрать картинку')});break;
case 'tplUse':useTpl(parseInt(arg,10));break;
case 'libView':libState.view=arg;lsSet('moment.libview',arg);libState.sel={};renderLib();break;
case 'libSel':if(libState.sel[arg])delete libState.sel[arg];else libState.sel[arg]=1;renderLib();break;
case 'libOpen':openDrawer(arg);break;
case 'libFav':var c=libById(arg);if(c){c.fav=!c.fav;saveLib();renderLib();if(drawerId===arg)$('#ldFavBtn').textContent=c.fav?'★ В избранном':'☆ В избранное'}break;
case 'libUp':reorder(arg,-1);break;
case 'libDown':reorder(arg,1);break;
case 'bulkDel':removeCards(Object.keys(libState.sel));break;
case 'bulkClear':libState.sel={};renderLib();break;
case 'ldEdit':var c2=libById(drawerId);if(c2){closeSheets();openBuilder(c2.type,c2)}break;
case 'ldDup':var c3=libById(drawerId);if(c3){var n=JSON.parse(JSON.stringify(c3));n.id=uid();n.name=c3.name+' (копия)';n.created=Date.now();n.order=LIB.length;LIB.push(n);saveLib();renderLib();closeSheets();toast('Копия создана')}break;
case 'ldFav':var c4=libById(drawerId);if(c4){c4.fav=!c4.fav;saveLib();renderLib();$('#ldFavBtn').textContent=c4.fav?'★ В избранном':'☆ В избранное'}break;
case 'ldDel':if(drawerId)removeCards([drawerId]);break;
}}
document.addEventListener('click',function(e){var t=e.target;if(!t||!t.closest)return;var el=t.closest('[data-act]');if(!el)return;
if(el.tagName==='INPUT'&&el.type==='checkbox')return;
try{flushFieldUpdates();route(el.getAttribute('data-act'),el.getAttribute('data-arg'),el)}catch(err){toast('Ошибка: '+err.message)}});
document.addEventListener('change',function(e){if(e.target.type==='checkbox'&&e.target.getAttribute('data-act')==='libSel'){var id=e.target.getAttribute('data-arg');if(e.target.checked)libState.sel[id]=1;else delete libState.sel[id];renderLib()}});

function onField(e){var el=e.target;if(!el)return;try{
if(el.id==='cPhoto'){var f=el.files&&el.files[0];if(!f||!B)return;
compressImage(f,1600,0.82).then(function(d){B.photo=d;photoCache=null;renderPreview();toast('Фото добавлено ('+Math.round(d.length/1024)+' КБ)')}).catch(function(){toast('Не удалось прочитать фото')});return}
if(el.id==='libSearch'){libState.q=el.value.trim();renderLib();return}
if(el.id==='libSort'){libState.sort=el.value;renderLib();return}
if(el.id==='sName'||el.id==='sText'||el.id==='sSec'||el.id==='sStyle'||el.id==='sAt'||el.id==='sMusic'||el.id==='sFade'){updateSecretPreview();return}
var k=el.getAttribute&&el.getAttribute('data-k');
if(k&&B){var v=el.value;if(k==='poem'||k==='holiday'||k==='style'||k==='font')v=parseInt(v,10)||0;
if(k==='tsize'||k==='veil'||k==='pblur')v=parseInt(v,10)||0;B[k]=v;
if(k==='style'){B.ca='';B.cb='';var c=colors(B);$('#cA').value=c[0];$('#cB').value=c[1]}
if(k==='tsize')$('#cSizeV').textContent=v+'%';if(k==='veil')$('#cVeilV').textContent=v+'%';if(k==='pblur')$('#cBlurV').textContent=v+'px';
renderPreview()}}catch(err){toast('Ошибка: '+err.message)}}
var fieldTimers=new Map();
function scheduleField(e){var el=e.target,timer=fieldTimers.get(el);if(timer)clearTimeout(timer);
if(e.type==='change'){fieldTimers.delete(el);onField(e);return}
fieldTimers.set(el,setTimeout(function(){fieldTimers.delete(el);onField(e)},90))}
function flushFieldUpdates(){fieldTimers.forEach(function(timer,el){clearTimeout(timer);onField({target:el,type:'input'})});fieldTimers.clear()}
document.addEventListener('input',scheduleField);document.addEventListener('change',scheduleField);

var dragId=null;
document.addEventListener('dragstart',function(e){var it=e.target.closest&&e.target.closest('.libitem');if(!it)return;dragId=it.getAttribute('data-id');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',dragId)}catch(x){}});
document.addEventListener('dragover',function(e){var it=e.target.closest&&e.target.closest('.libitem');if(!it||!dragId)return;e.preventDefault();it.classList.add('dragover')});
document.addEventListener('dragleave',function(e){var it=e.target.closest&&e.target.closest('.libitem');if(it)it.classList.remove('dragover')});
document.addEventListener('drop',function(e){var it=e.target.closest&&e.target.closest('.libitem');if(!it||!dragId)return;e.preventDefault();it.classList.remove('dragover');
var to=it.getAttribute('data-id');if(to===dragId){dragId=null;return}
var a=LIB.slice().sort(function(x,y){return x.order-y.order});var from=a.map(function(c){return c.id}).indexOf(dragId),ti=a.map(function(c){return c.id}).indexOf(to);
if(from<0||ti<0){dragId=null;return}var m=a.splice(from,1)[0];a.splice(ti,0,m);a.forEach(function(c,i){c.order=i});saveLib();renderLib();dragId=null;toast('Порядок изменён')});

function init(){applyTheme(theme);
$('#cFont').innerHTML=FONTS.map(function(f,i){return '<option value="'+i+'">'+f.n+'</option>'}).join('');
$('#cStyle').innerHTML=STYLES.map(function(s,i){return '<option value="'+i+'">'+s.n+'</option>'}).join('');
$('#cPoem').innerHTML=POEMS.map(function(p,i){return '<option value="'+i+'">Вариант '+(i+1)+'</option>'}).join('');
$('#cHol').innerHTML=HOLIDAYS.map(function(h,i){return '<option value="'+i+'">'+esc(h.n)+'</option>'}).join('');
$('#sStyle').innerHTML=STYLES.map(function(s,i){return '<option value="'+i+'">'+s.n+'</option>'}).join('');
renderUpcoming();renderLib();renderTpl();updateSecretPreview();setRing(1);hydrateLib();
try{AI.init();initPlatform();var ddef=new Date(Date.now()+3600000);ddef.setMinutes(0,0,0);if(!readDateInput())writeDateInput(ddef.getTime())}catch(e){}
var m=location.hash.match(/[#&]s=([^&]+)/);
if(m){var raw=decodeURIComponent(m[1]);
loadSecretFromHash(raw).then(function(p){
if(!p){toast('Ссылка повреждена или срок вышел');showView('home');return}
secretPayload=p;renderReveal(p);(window.__whenSplashDone||function(f){f()})(function(){beginCountdown(p,raw,false)})})}}
try{init()}catch(e){toast('Ошибка запуска: '+e.message)}
