(function(){var hidden=false,ready=false,w=[];
function fin(){if(ready)return;ready=true;var l=w.slice();w=[];for(var i=0;i<l.length;i++){try{l[i]()}catch(e){}}}
window.__whenSplashDone=function(f){if(ready){try{f()}catch(e){}}else w.push(f)};
function hide(){if(hidden)return;hidden=true;var s=document.getElementById('splash');if(!s){fin();return}s.classList.add('hide');setTimeout(function(){if(s.parentNode)s.parentNode.removeChild(s);fin()},420)}
var isSecret=/[#&]s=/.test(location.hash);
var seen=false;try{seen=sessionStorage.getItem('moment.splash')==='1'}catch(e){}
if(!isSecret&&seen){var sp=document.getElementById('splash');if(sp&&sp.parentNode)sp.parentNode.removeChild(sp);fin();return}
try{sessionStorage.setItem('moment.splash','1')}catch(e){}
var d=isSecret?1300:1800;
function arm(){setTimeout(hide,d)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arm);else arm();
setTimeout(hide,d+2500);
document.addEventListener('click',function(e){var t=e.target;if(t&&t.closest&&t.closest('#splash'))hide()});})();
