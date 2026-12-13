/* ===== ЗАПОЛНИ ПЕРЕД ЗАПУСКОМ — одно место, потом можно убрать ===== */
var CFG={vkCommunityUrl:'',tgChatUrl:'',tgBot:'',vkAppId:'',vkProviderId:'',aiEndpoint:'',proPriceRub:149,proStars:100,maxFreeDateDays:1};
/* ====================================================================== */
var secMode='timer';
var PLAT={kind:'web',tg:null};
var tgMBFn=null;

(function(){try{var sc=document.createElement('script');sc.src='https://telegram.org/js/telegram-web-app.js';sc.async=true;sc.onerror=function(){};document.head.appendChild(sc)}catch(e){}})();

function pad2(n){return String(n).padStart(2,'0')}
function fmtLeft(ms){var s=Math.max(0,Math.floor(ms/1000));var d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),ss=s%60;
if(d>0)return d+'д '+pad2(h)+':'+pad2(m)+':'+pad2(ss);if(h>0)return pad2(h)+':'+pad2(m)+':'+pad2(ss);return pad2(m)+':'+pad2(ss)}
var MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
function fmtDateTime(ms){if(!ms)return '';var d=new Date(ms);return d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear()+', '+pad2(d.getHours())+':'+pad2(d.getMinutes())}
function fmtDateShort(ms){if(!ms)return '';var d=new Date(ms);return d.getDate()+' '+MON[d.getMonth()]+' '+pad2(d.getHours())+':'+pad2(d.getMinutes())}
function readDateInput(){var el=document.getElementById('sAt');if(!el||!el.value)return 0;var d=new Date(el.value);return isNaN(d.getTime())?0:d.getTime()}
function writeDateInput(ms){var el=document.getElementById('sAt');if(!el)return;var d=new Date(ms);
el.value=d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())+'T'+pad2(d.getHours())+':'+pad2(d.getMinutes())}
function setDatePreset(k){var now=new Date(),d=new Date(now.getTime());
if(k==='today'){d.setHours(20,0,0,0);if(d.getTime()<=now.getTime())d.setDate(d.getDate()+1)}
else if(k==='tomorrow'){d.setDate(d.getDate()+1);d.setHours(12,0,0,0)}
else if(k==='week'){d.setDate(d.getDate()+7);d.setHours(12,0,0,0)}
else return;writeDateInput(d.getTime())}

/* ---------------- МУЗЫКА: синтез + затухание ---------------- */
var MUSIC={
 ctx:null,master:null,sched:null,fadeT:null,playing:false,theme:'soft',fadeSec:25,nextT:0,idx:0,
 themes:{
  soft:{n:'Нежная',wave:'triangle',gain:.13,base:261.63,step:.46,prog:[[0,4,7],[-3,0,4],[-5,-1,2],[-7,-3,0]]},
  festive:{n:'Праздничная',wave:'sine',gain:.15,base:392.00,step:.30,prog:[[0,4,7,12],[5,9,12,16],[-3,0,4,9],[-5,-1,2,7]]},
  classic:{n:'Классическая',wave:'sawtooth',gain:.07,base:196.00,step:.52,prog:[[0,3,7,10],[-4,0,5,9],[-2,3,5,10],[-5,0,3,7]]}
 },
 ensure:function(){
  if(this.ctx)return this.ctx;
  var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
  try{this.ctx=new AC()}catch(e){return null}
  var c=this.ctx;
  try{c.onstatechange=function(){try{if(typeof syncMusicBtn==='function')syncMusicBtn()}catch(e){}}}catch(e){}
  this.master=c.createGain();this.master.gain.value=0;
  var lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3200;
  var lp2=c.createBiquadFilter();lp2.type='lowpass';lp2.frequency.value=1200;
  this.master.connect(lp);lp.connect(lp2);lp2.connect(c.destination);
  return c},
 start:function(theme,fadeSec){
  var c=this.ensure();if(!c)return false;
  this.hardStop();this.theme=this.themes[theme]?theme:'soft';
  this.fadeSec=(typeof fadeSec==='number'&&fadeSec>=0)?fadeSec:25;
  var th=this.themes[this.theme],t=c.currentTime;
  try{this.master.gain.cancelScheduledValues(t);this.master.gain.setValueAtTime(0.0001,t);this.master.gain.linearRampToValueAtTime(th.gain,t+1.4)}catch(e){}
  this.nextT=t+0.12;this.idx=0;var self=this;
  this.sched=setInterval(function(){self.pump()},120);this.pump();
  this.playing=true;
  if(this.fadeSec>0){this.fadeT=setTimeout(function(){self.stop(3.2)},this.fadeSec*1000)}
  return true},
 pump:function(){
  var c=this.ctx;if(!c)return;var th=this.themes[this.theme];if(!th)return;
  while(this.nextT<c.currentTime+0.9){
   var ch=th.prog[this.idx%th.prog.length];this.idx++;
   for(var i=0;i<ch.length;i++)this.note(th.base*Math.pow(2,ch[i]/12),this.nextT+i*th.step*0.45,th);
   this.nextT+=th.step*2}},
 note:function(f,t,th){
  var c=this.ctx;if(!c)return;
  var o=c.createOscillator(),g=c.createGain();o.type=th.wave;o.frequency.value=f;
  g.gain.setValueAtTime(0.0001,t);
  g.gain.linearRampToValueAtTime(th.gain*0.42,t+0.05);
  g.gain.exponentialRampToValueAtTime(0.0001,t+th.step*2.6);
  o.connect(g);g.connect(this.master);
  try{o.start(t);o.stop(t+th.step*2.8)}catch(e){}},
 hardStop:function(){
  if(this.sched){clearInterval(this.sched);this.sched=null}
  if(this.fadeT){clearTimeout(this.fadeT);this.fadeT=null}
  this.playing=false},
 stop:function(fade){
  var c=this.ctx;
  if(c&&this.master){var t=c.currentTime;try{
   this.master.gain.cancelScheduledValues(t);
   this.master.gain.setValueAtTime(Math.max(0.0001,this.master.gain.value),t);
   this.master.gain.exponentialRampToValueAtTime(0.0001,t+Math.max(0.15,fade||1))}catch(e){}}
  this.hardStop()},
 toggle:function(theme,fadeSec){if(this.playing){this.stop(1.2);return false}return this.start(theme||this.theme,fadeSec)}
};
function unlockAudio(){try{var c=MUSIC.ensure();if(c&&c.state==='suspended'&&c.resume)c.resume()}catch(e){}}
document.addEventListener('pointerdown',unlockAudio,{passive:true});
document.addEventListener('touchstart',unlockAudio,{passive:true});

function musicLive(){return !!(MUSIC.ctx&&MUSIC.ctx.state==='running')}
function syncMusicBtn(){
 var btn=document.getElementById('rMusicBtn');if(!btn)return;
 var p=revealP;
 if(!p||!p.mu||p.mu==='none'){btn.classList.remove('show');btn.textContent='🎵';return}
 btn.classList.add('show');
 btn.textContent=musicLive()?'🎵':'🔇'}
function startRevealMusic(){
 var p=revealP;if(!p||!p.mu||p.mu==='none')return;
 var btn=document.getElementById('rMusicBtn');
 var ok=MUSIC.start(p.mu,p.mf);
 if(!btn)return;
 syncMusicBtn();
 setTimeout(function(){syncMusicBtn();if(!musicLive())toast('Нажми 🔇 — включить музыку')},500)}
function toggleRevealMusic(){
 var p=revealP||{};var btn=document.getElementById('rMusicBtn');
 if(MUSIC.playing&&musicLive()){MUSIC.stop(1.2);if(btn)btn.textContent='🔇';return}
 unlockAudio();
 var ok=MUSIC.start((p.mu&&p.mu!=='none')?p.mu:'soft',p.mf);
 setTimeout(function(){
  var live=musicLive();
  syncMusicBtn();
  if(ok&&live)toast('Музыка включена');
  else if(!live)toast('Браузер не даёт включить звук — нажми ещё раз');
 },260)}

/* ---------------- AI-ПОМОЩНИК ---------------- */
var AIB={
bday:{o:['{N}, сегодня твой день — и пусть он начнётся с самого тёплого.','{N}, ты столько раз делал других счастливее. Сегодня твой черёд.','{N}, пусть этот день будет таким же светлым, как ты сам.'],
 op:['Сегодня твой день — и пусть он начнётся с самого тёплого.','Пусть этот день будет таким же светлым, как ты сам.'],
 of:['День рождения — официальное разрешение радовать без объяснений.','С днём рождения! По закону сегодня можно делать глупости и дарить подарки.'],
 ofc:['Пусть в следующем году будет больше поводов для смеха, чем для вздохов.','Пусть тортик будет огромным, а подарки — неожиданными.'],
 oco:['Поздравляю с днём рождения. Желаю крепкого здоровья, новых достижений и хорошего настроения.'],
 oc:['Пусть этот год будет тёплым, дерзким и добрым к тебе.','Пусть сбудется то, что ты сам себе пожелал, и даже лучше.','Пусть год начнётся с тишины, в которой слышно себя.'],
 p:'Желаем счастья, тепла и смеха,\nПусть обходит стороной скука.\nПусть каждый день приносит успеха,\nПусть не приходит на сердце тоска.',
 ih:'Идея для дня рождения:'},
wedding:{o:['{N}, пусть этот день станет началом вашей долгой, тёплой и настоящей истории.','{N}, желаю вам того, что не купишь: смеха, тишины и понимания друг с другом.','{N}, пусть каждый ваш день будет как этот — с близкими и любимыми людьми.'],
 op:['Пусть этот день станет началом долгой, тёплой и настоящей истории.','Пусть каждый ваш день будет как этот — с близкими и любимыми людьми.'],
 of:['Совет да любовь! Главное — не потерять друг друга в бытовых мелочах.','Пусть в вашей семье всегда будет место и для смеха, и для серьёзных разговоров.'],
 ofc:['Пусть ссоры заканчиваются через минуту, а счастье длится всю ночь.','Пусть ваш дом всегда полон гостей и тепла.'],
 oco:['Поздравляю. Желаю долгих лет вместе, взаимного уважения и тепла в доме.'],
 oc:['Пусть в вашей жизни будет много тишины вдвоём и много смеха в компании.','Пусть любовь растёт не праздниками, а маленькими обычными днями.'],
 p:'Желаем вам тепла и вдохновенья,\nПусть счастье дарит вам мгновенья.\nПусть страсть в вашей жизни не тает\nИ счастьем в каждом сердце загорает.',
 ih:'Идея для свадьбы:'},
m8:{o:['{N}, с праздником! Пусть в этот день тепло будет и в окне, и в душе.','{N}, сегодня можно не делать ничего, а просто быть любимой и любимой в ответ.','{N}, пусть весна не только за окном, но и в настроении.'],
 op:['С праздником! Пусть в этот день тепло будет и в окне, и в душе.','Пусть весна не только за окном, но и в настроении.'],
 of:['Пусть в этот день цветы завянут от количества, а от количества обещаний — нет.','Пусть сегодня можно не делать ничего, а просто быть любимой.'],
 ofc:['Пусть подруги, семья и немного тишины сделают этот день идеальным.','Пусть в этот день никто не спрашивает, чем ты занята.'],
 oco:['Поздравляю с праздником. Желаю здоровья, душевного спокойствия и исполнения желаний.'],
 oc:['Пусть в этот день будет тепло, тихо и всё, чего ты хотела, но не решалась попросить.','Пусть жизнь будет к тебе добрее, чем ты к ней.'],
 p:'Пусть в этот день приходит красота,\nПусть в этот день приходит и мечта.\nПусть каждое утро встречает забота,\nПусть в сердце поселится теплота.',
 ih:'Идея для 8 Марта:'},
f23:{o:['{N}, с праздником! Пусть сегодня можно скинуть все тяжёлое и выдохнуть.','{N}, желаю силы, выдержки и того, чтобы всё, за что берёшься, получалось.','{N}, пусть за твоей спиной будет надёжный тыл, а в глазах — спокойствие.'],
 op:['С праздником! Пусть сегодня можно скинуть все тяжёлое и выдохнуть.','Пусть за твоей спиной будет надёжный тыл, а в глазах — спокойствие.'],
 of:['С праздником, мужик! Пусть в этот день никто не дёргает по мелочам.','Пусть рядом будет тот, на кого можно положиться, и тот, с кем можно посмеяться.'],
 ofc:['Пусть техника не ломается, а маршрут не заканчивается пробкой.','Пусть в этот день ты будешь главным среди всех, кто сегодня отдыхает.'],
 oco:['Поздравляю с праздником. Желаю выдержки, здоровья и надёжных партнёров.'],
 oc:['Пусть за твоей спиной будет надёжный тыл, а в глазах — спокойствие.','Пусть силы хватает и на дело, и на жизнь.'],
 p:'Пусть в этот день принесёт удача,\nПусть в бою не дрогнет, крепнет рука.\nПусть сбудется задуманная задача,\nПусть обходит стороной скука.',
 ih:'Идея для 23 Февраля:'},
work:{o:['{N}, с днём профессионального праздника! Пусть работа радует чаще, чем утомляет.','{N}, желаю, чтобы твой труд замечали и ценили — и деньги, и people.','{N}, пусть рабочие задачи решаются быстро, а планы не разъезжаются с реальностью.'],
 op:['С днём профессионального праздника! Пусть работа радует чаще, чем утомляет.','Пусть рабочие задачи решаются быстро, а планы не разъезжаются с реальностью.'],
 of:['С профессиональным праздником! Пусть совещания заканчиваются делом, а не планами на следующий год.','Пусть задачи будут по силам, а дедлайны — по совести.'],
 ofc:['Пусть ни один звонок в этот день не останется без ответа, а каждый ответ — без вопросов.','Пусть рабочий день закончится вовремя и досрочно.'],
 oco:['Поздравляю с профессиональным праздником. Желаю признания, стабильности и интересных задач.'],
 oc:['Пусть твой труд приносит не только деньги, но и смысл.','Пусть рядом будут сильные коллеги, а задачи — интересные.'],
 p:'Пусть наступит для тебя новая пора,\nПусть в каждом начинании будет вера.\nПусть обходит стороной скука,\nПусть в трудный час найдётся нужная рука.',
 ih:'Идея для профессионального праздника:'},
newyear:{o:['{N}, с Новым годом! Пусть этот год начнётся спокойно, а продолжится интересно.','{N}, желаю, чтобы в новом году всё, что ты задумал, хотя бы однажды сбылось.','{N}, пусть следующий двенадцать месяцев будут добрее к тебе, чем прошлые.'],
 op:['С Новым годом! Пусть этот год начнётся спокойно, а продолжится интересно.','Пусть следующий двенадцать месяцев будут добрее к тебе, чем прошлые.'],
 of:['С Новым годом! Пусть в этот раз планы на год поместятся в один вечер, а не в две недели.','Пусть 1 января не будет тяжёлым, а 31 декабря — грустным.'],
 ofc:['Пусть оливье будет вкуснее, чем в прошлом году, а мандаринов — больше.','Пусть в новом году будет ровно столько праздников, сколько ты планируешь.'],
 oco:['Поздравляю с Новым годом. Желаю стабильности, новых проектов и благополучия.'],
 oc:['Пусть в новом году будет много поводов собираться и поводов не разъезжаться.','Пусть год начнётся с тишины, в которой слышно себя.'],
 p:'Пусть Новый год начнётся с чуда,\nПусть в новый год приходит победа.\nПусть наступит для тебя новая пора,\nПусть счастье в новый год приходит с утра.',
 ih:'Идея для Нового года:'},
other:{o:['{N}, хочу сказать тебе кое-что тёплое — просто так, без повода.','{N}, пусть в твоей жизни будет место для хороших новостей без всяких причин.','{N}, иногда достаточно просто сказать: я рад, что ты есть.'],
 op:['Хочу сказать тебе кое-что тёплое — просто так, без повода.','Иногда достаточно просто сказать: я рад, что ты есть.'],
 of:['Пусть этот день будет таким, каким ты его хочешь видеть, а не таким, каким он выдался.','Пусть из сегодняшнего дня вырастет что-то, чего ты пока не планировал.'],
 ofc:['Пусть всё, о чём ты сегодня подумал, окажется к лучшему.','Пусть вечер будет тёплым, а планы — выполнимыми.'],
 oco:['Поздравляю. Желаю хорошего дня, сил и благополучия.'],
 oc:['Пусть всё, что сегодня было хорошего, останется с тобой подольше.','Пусть вечер будет тёплым, а планы — выполнимыми.'],
 p:'Пусть в этот день приходит красота,\nПусть в этот день приходит и мечта.\nПусть в этот день приходит награда,\nПусть в этой жизни будет вечная победа.',
 ih:'Идея для поздравления:'}
};
var AITH={
warm:{n:'Тёплые слова',style:0,styleName:'Праздник',
 m:['Пусть рядом всегда будут люди, ради которых хочется улыбаться.','Ты из тех, рядом с кем тепло даже в самый обычный вторник.','Пусть в твоей жизни будет много поводов для тихого счастья.'],
 fm:['Пусть в этом году будет хотя бы один курьер, который принесёт то, что ты заказывал.','Пусть мелкие неприятности решатся сами, а крупные не возникнут вовсе.'],
 fo:['Пусть работа и дела обстоят дельно, а планы сбываются в срок.','Желаю добрых новостей в профессиональной сфере и признания заслуг.'],
 ideas:['Начни с одного простого: «я рад(а), что ты есть». Дальше — конкретика: за что именно ты благодарен(на).','Опиши один вечер, который вы провели вместе так, будто это было вчера.']},
mem:{n:'Воспоминания',style:1,styleName:'Закат',
 m:['Вспомни тот день, когда вы познакомились — и как всё сложилось удачно.','Вот что я ценю в тебе больше всего: за то, каким ты был в самые сложные моменты.','У каждого человека есть человек, рядом с которым мир выглядит проще.'],
 fm:['Помнишь, как мы клялись, что «больше никогда»? Вот именно это и есть «больше никогда».','Пусть следующая общая глупость будет ещё смешнее прежней.'],
 fo:['Вспомни первый совместный проект — и то, каким ты стал после него.','Помнишь, с чего всё началось? Вот с этого и продолжим.'],
 ideas:['Вспомни случайный разговор, который изменил твоё решение. Начни с одной фразы из него.','Опиши день, когда всё пошло не так, — и как вы справились вместе.']},
dream:{n:'Мечты и планы',style:2,styleName:'Океан',
 m:['Пусть сбудется то, что ты пока только решаешься захотеть.','Пусть мечты не откладываются на потом — пусть начинают сбываться сегодня.','Пусть в этом году ты решишься на то, что давно откладывал.'],
 fm:['Пусть мечта сдвинется с мёртвой точки хотя бы на сантиметр — и уже победа.','Пусть в этом году ты наконец сделаешь то, что «всё собирался».'],
 fo:['Пусть в новом году сбудутся цели, которые пока только в плане.','Пусть амбиции найдут понятные шаги, а не только красивые формулировки.'],
 ideas:['Опиши, как выглядит идеальный год: одно утро, одно место, одна фраза.','Пусть в тексте будет одно конкретное желание, а не пожелание вообще.']},
grat:{n:'Благодарность',style:6,styleName:'Мята',
 m:['Спасибо, что ты был рядом тогда, когда это было нужно.','Ты сделал для меня больше, чем я когда-либо смогу отплатить.','Спасибо за терпение, за поддержку и за то, что ты — это ты.'],
 fm:['Спасибо, что вовремя прислал мем, когда я был на дне.','Ты — тот человек, который звонит первым. Это дорогого стоит.'],
 fo:['Благодарю за поддержку и помощь в непростом деле.','Ценю ваше внимание, участие и профессионализм.'],
 ideas:['Назови три вещи, которые он сделал для тебя. Конкретно, с деталями.','Опиши момент, когда ты подумал(а): «вот это я запомню надолго».']},
fun:{n:'Юмор',style:5,styleName:'Графит',
 m:['Пусть в этом году будет хотя бы один курьер, который принесёт то, что ты заказывал.','Пусть мелкие неприятности решатся сами, а крупные не возникнут вовсе.','Пусть жизнь подкидывает только приятные сюрпризы — мелкие, но частые.'],
 fm:['Пусть Wi-Fi не пропадёт в самый важный момент, а тосты не подгорают.','Пусть пробки исчезают, а очереди в поликлинике — нет.'],
 fo:['Пусть задачи решаются в срок, а совещания заканчиваются раньше.','Пусть всё складывается по плану, а план — по факту.'],
 ideas:['Собери «коллективную подпись» из мелких историй про него — пять по одному предложению.','Вспомни самый нелепый случай с ним — и расскажи его как герой эпоса.']},
wish:{n:'Пожелания',style:4,styleName:'Золото',
 m:['Пусть будет крепкое здоровье, спокойные нервы и деньги в нужный момент.','Пусть всё задуманное получится хотя бы на семьдесят процентов.','Пусть удача не ждёт, а приходит вовремя.'],
 fm:['Пусть желания сбываются быстрее, чем заказываешь пиццу.','Пусть сегодня всё получится, а завтра — ещё лучше.'],
 fo:['Желаю здоровья, благополучия и достижения намеченных целей.','Пусть все планы реализуются в срок.'],
 ideas:['Пожелай конкретно: здоровье, сон, деньги, людей — четыре пункта, по строке на каждый.','Пусть одно желание будет про то, чего он сам себе не разрешает.']},
future:{n:'Вместе вперёд',style:3,styleName:'Неон',
 m:['Пусть мы идём в одну сторону — даже когда карта подсказывает разное.','Вместе мы уже прошли немало — впереди будет только интереснее.','Пусть впереди будет больше «вместе», чем «по отдельности».'],
 fm:['Пусть групповой чат не взрывается стикерами в три часа ночи.','Пусть совместные планы реализуются быстрее, чем совместные собрания.'],
 fo:['Желаю успехов в совместных делах и надёжного партнёрства.','Пусть наши общие цели остаются достижимыми.'],
 ideas:['Напиши, как вы встретите следующий круговорот: год, день рождения, любой праздник.','Представь, что этот год уже прошёл и всё получилось. Опиши это в настоящем времени.']}
};
var AI={
 occs:[{id:'bday',n:'День рождения'},{id:'wedding',n:'Свадьба'},{id:'m8',n:'8 Марта'},{id:'f23',n:'23 Февраля'},{id:'work',n:'Профессиональный повод'},{id:'newyear',n:'Новый год'},{id:'other',n:'Другое'}],
 thms:[{id:'warm',n:'Тёплые слова'},{id:'mem',n:'Воспоминания'},{id:'dream',n:'Мечты и планы'},{id:'grat',n:'Благодарность'},{id:'fun',n:'Юмор'},{id:'wish',n:'Пожелания'},{id:'future',n:'Вместе вперёд'}],
 st:{occ:'bday',thm:'warm',tone:'warm',len:'mid',name:'',out:'',kind:'text',target:'secret',style:0,seed:0},
 init:function(){
  var o=document.getElementById('aiOcc'),t=document.getElementById('aiTheme');
  if(o){o.innerHTML=this.occs.map(function(x){return '<option value="'+x.id+'">'+x.n+'</option>'}).join('')}
  if(t){t.innerHTML=this.thms.map(function(x){return '<option value="'+x.id+'">'+x.n+'</option>'}).join('')}
  this.sync()},
 sync:function(){
  var self=this;
  var o=document.getElementById('aiOcc');if(o)o.value=this.st.occ;
  var t=document.getElementById('aiTheme');if(t)t.value=this.st.thm;
  var n=document.getElementById('aiName');if(n&&this.st.name)n.value=this.st.name;
  var m=[['aiTone','tone'],['aiLen','len']];
  for(var i=0;i<m.length;i++){var host=document.getElementById(m[i][0]);if(!host)continue;
   var btns=host.querySelectorAll('button');
   for(var j=0;j<btns.length;j++)btns[j].classList.toggle('on',btns[j].getAttribute('data-arg')===self.st[m[i][1]])}},
 pick:function(){this.st.seed++;return this.st.seed},
 text:function(){
  var s=this.st,occ=AIB[s.occ]||AIB.bday,thm=AITH[s.thm]||AITH.warm;
  var name=(s.name||'').trim(),i=this.pick();
  var opens,closes,mids;
  if(s.tone==='funny'){opens=occ.of;closes=occ.ofc;mids=thm.fm}
  else if(s.tone==='formal'){opens=[occ.oco];closes=[occ.oco];mids=thm.fo}
  else{opens=occ.o;closes=occ.oc;mids=thm.m}
  var op=name?opens[i%opens.length]:(occ.op&&occ.op[i%occ.op.length])||opens[i%opens.length];
  var parts=[op];
  var cnt=s.len==='short'?0:(s.len==='long'?2:1);
  for(var k=0;k<cnt;k++)parts.push(mids[(i+k)%mids.length]);
  parts.push(closes[i%closes.length]);
  var txt=parts.join(' ');
  if(name)txt=txt.replace(/\{N\}/g,name);
  return txt},
 poem:function(){
  var s=this.st,occ=AIB[s.occ]||AIB.bday;
  var p=occ.p||'';
  if(s.name)p=s.name+', это для тебя.\n\n'+p;
  return p},
 idea:function(){
  var s=this.st,occ=AIB[s.occ]||AIB.bday,thm=AITH[s.thm]||AITH.warm,i=this.pick();
  var head=occ.ih||'Вот идея:';
  var body=thm.ideas[i%thm.ideas.length];
  return head+'\n'+body+'\n\nОформление под стать: «'+thm.styleName+'».'},
 compose:function(kind){
  if(kind==='poem')return this.poem();
  if(kind==='idea')return this.idea();
  return this.text()},
 open:function(target){
  this.st.target=target||'secret';
  var nm=document.getElementById(this.st.target==='card'?'cName':'sName');
  if(nm&&nm.value)this.st.name=nm.value.trim();
  this.init();this.sync();
  var o=document.getElementById('aiOut');if(o){o.textContent='';o.classList.add('empty')}
  openSheet('#aiModal')},
 gen:function(kind){
  var out='';
  try{out=this.compose(kind)}catch(e){out=''}
  if(!out){toast('Не удалось придумать текст');return}
  this.st.kind=kind;this.st.out=out;
  var th=AITH[this.st.thm]||AITH.warm;this.st.style=th.style;
  var o=document.getElementById('aiOut');if(o){o.textContent=out;o.classList.remove('empty')}},
 use:function(){
  var out=this.st.out;if(!out){toast('Сначала нажми «Текст», «Стих» или «Идея»');return}
  var sel=this.st.target==='card'?'#cText':'#sText';
  var el=document.querySelector(sel);if(!el)return;
  el.value=(el.value&&el.value.trim())?el.value.trim()+'\n\n'+out:out;
  if(el.id==='sText'){if(typeof updateSecretPreview==='function')updateSecretPreview();$('#sCount').textContent=el.value.length}
  else if(el.id==='cText'&&typeof B!=='undefined'&&B){B.text=el.value;if(typeof renderPreview==='function')renderPreview()}
  closeSheets();toast('Текст вставлен')},
 applyStyle:function(){
  var idx=this.st.style||0;
  if(this.st.target==='card'){if(typeof B!=='undefined'&&B){B.style=idx;B.ca='';B.cb='';if(typeof syncControls==='function')syncControls()}}
  else{var s=document.getElementById('sStyle');if(s)s.value=String(idx);if(typeof updateSecretPreview==='function')updateSecretPreview()}
  closeSheets();toast('Стиль применён')}
};

/* ---------------- ПЛАТФОРМЫ: VK / Telegram ---------------- */
function myUserId(){var u=lsGet('userId');if(!/^acct_[\da-f]{48}$/i.test(u||'')){var b=new Uint8Array(24);if(!window.crypto||!crypto.getRandomValues)throw new Error('Безопасный идентификатор недоступен');crypto.getRandomValues(b);u='acct_'+Array.prototype.map.call(b,function(x){return x.toString(16).padStart(2,'0')}).join('');lsSet('userId',u)}return u}
function detectPlatform(){
  try{var tg=window.Telegram&&window.Telegram.WebApp;if(tg&&tg.initData)PLAT.kind='tg'}catch(e){}
  if(PLAT.kind==='web'&&window.vkBridge)PLAT.kind='vk';
  if(PLAT.kind==='web'&&/[?&]tgWebAppData=/.test(location.search))PLAT.kind='tg';
  if(PLAT.kind==='web'&&/(^|\.)vk\.(com|ru)\//i.test(location.hostname+'/'))PLAT.kind='vk';
}
function setupTG(){
  var tg=window.Telegram&&window.Telegram.WebApp;if(!tg)return;
  PLAT.tg=tg;
  try{tg.ready()}catch(e){}
  try{tg.expand()}catch(e){}
  try{tg.disableVerticalSwipes()}catch(e){}
  try{tg.setHeaderColor('#120d07')}catch(e){}
  try{tg.setBackgroundColor('#120d07')}catch(e){}
  try{if(tg.BackButton)tg.BackButton.hide()}catch(e){}
  try{if(tg.MainButton){
    tg.MainButton.onClick(function(){if(tgMBFn)try{tgMBFn()}catch(e){}});
    tg.MainButton.setParams({color:'#f6a21b',text_color:'#1a1206',is_active:false,is_visible:false});
  }}catch(e){}
  try{tg.onEvent('invoice_paid',function(){onStarsPaid()})}catch(e){}
}
function tgMain(text,fn){
  var tg=PLAT.tg;if(!tg||!tg.MainButton)return;
  tgMBFn=fn;
  try{tg.MainButton.setParams({text:text,color:'#f6a21b',text_color:'#1a1206',is_active:true,is_visible:true})}catch(e){}}
function tgMainHide(){
  var tg=PLAT.tg;if(!tg||!tg.MainButton)return;tgMBFn=null;
  try{tg.MainButton.hide()}catch(e){}}
function tgBack(show,fn){
  var tg=PLAT.tg;if(!tg||!tg.BackButton)return;
  try{if(show){tg.BackButton.onClick(function(){try{fn()}catch(e){}});tg.BackButton.show()}else{tg.BackButton.hide()}}catch(e){}}
async function payStars(){
  var tg=PLAT.tg;if(!tg){toast('Оплата Stars доступна только в Telegram');return}
  try{
   var r=await withTimeout(fetch(SERVER_URL+'?action=stars-invoice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:tg.initData})}),8000);
   var d=await r.json();
   if(!d||!d.invoiceLink){toast('Не удалось создать счёт');return}
   try{tg.openInvoice(d.invoiceLink)}catch(e){window.location.href=d.invoiceLink}
  }catch(e){toast('Ошибка оплаты: сервер недоступен')}
}
async function checkStarsPaid(attempt){
  attempt=attempt||0;
  var tg=PLAT.tg;
  if(!tg){toast('Не удалось проверить платёж');return}
  try{
   var r=await withTimeout(fetch(SERVER_URL+'?action=stars-check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:tg&&tg.initData||''})}),8000);
   var d=await r.json();
   if(d&&d.paid){unlockPro();return}
   if(attempt<14){setTimeout(function(){checkStarsPaid(attempt+1)},1000);return}
   toast('Платёж ещё обрабатывается');
  }catch(e){if(attempt<14){setTimeout(function(){checkStarsPaid(attempt+1)},1000);return}toast('Не удалось проверить платёж')}
}
function onStarsPaid(){
  var tg=PLAT.tg;
  try{if(tg&&tg.HapticFeedback)tg.HapticFeedback.notificationOccurred('success')}catch(e){}
  setTimeout(checkStarsPaid,700);
}
function initPlatform(){
  detectPlatform();
  if(PLAT.kind==='tg')setupTG();
  var vk=document.getElementById('platVK'),tg=document.getElementById('platTG'),row=document.getElementById('platRow');
  var show=false;
  if(vk&&CFG.vkCommunityUrl){vk.href=CFG.vkCommunityUrl;show=true}
  if(tg&&CFG.tgChatUrl){tg.href=CFG.tgChatUrl;show=true}
  if(row)row.style.display=show?'grid':'none';
  var pr=document.getElementById('payPrice');if(pr)pr.textContent=(PLAT.kind==='tg'?CFG.proStars+' ⭐':CFG.proPriceRub+' ₽');
  var pv=document.getElementById('payVia');if(pv)pv.textContent=(PLAT.kind==='tg'?'Оплата через Telegram Stars':'Оплата через ЮKassa');
  try{if(typeof refreshProUI==='function')refreshProUI()}catch(e){}
}
window.addEventListener('load',function(){setTimeout(initPlatform,60)});
