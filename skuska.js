/* Skúška na e-maile (text ostáva v prehliadači) a prepočet hodín. */
(function(){
var $=function(s,e){return (e||document).querySelector(s)},S=window.__udolie||{},UV=window.UV||{},L=document.documentElement.lang.slice(0,2),low=matchMedia('(prefers-reduced-motion:reduce)').matches;
var sk=$('.skus'),pre=$('pre',sk),ta=$('textarea',sk),tb=$('tbody',sk),upr=$('.upr',sk),od=$('.od',sk),odp=$('.odp',sk),kop=$('.kop',sk),vz=[].slice.call(sk.querySelectorAll('[data-v]')),T=[],C=window.Citaj;
var esc=function(s){return s.replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})};
function kresli(anim){T.forEach(clearTimeout);T=[];var t=ta.value,R=C.citaj(t),h='',p=0,n=R.filter(function(r){return r.v}).length,mam=0;
 [].concat.apply([],R.map(function(r){return r.P.map(function(x){return {s:x.s,e:x.e,k:r.k}})})).sort(function(a,b){return a.s-b.s}).forEach(function(r){if(r.s<p)return;h+=esc(t.slice(p,r.s))+'<mark data-k="'+r.k+'"'+(anim?' class="off"':'')+'>'+esc(t.slice(r.s,r.e))+'</mark>';p=r.e});
 pre.innerHTML=h+esc(t.slice(p));
 var obs=function(r){return r.v?esc(r.v):r.ask&&n?UV.chyba:UV.neuv},tr=function(r){return r.v?'':r.ask&&n?'pyt':'nie'};
 tb.innerHTML=R.map(function(r){return '<tr data-k="'+r.k+'"><th scope="row">'+r.n+'</th><td class="'+tr(r)+'">'+(anim?'&nbsp;':obs(r))+'</td></tr>'}).join('');
 od.hidden=!n;odp.textContent=n?C.odpoved(R):'';kop.hidden=!n;if(!n&&t.trim())tb.innerHTML='<tr><td class="nie">'+UV.nic+'</td></tr>';
 if(!anim){S.skl=n/Math.max(6,R.length-2);return}
 S.skl=0;od.style.opacity=0;var d=420;R.forEach(function(r,i){T.push(setTimeout(function(){[].forEach.call(pre.querySelectorAll('mark[data-k="'+r.k+'"]'),function(m){m.classList.remove('off')});if(tb.rows[i]&&tb.rows[i].cells[1])tb.rows[i].cells[1].innerHTML=obs(r);if(r.v){mam++;S.skl=Math.min(1,mam/n)}},d));d+=r.v?250:90});
 T.push(setTimeout(function(){od.style.opacity=1},d+150))}
od.style.transition='opacity .5s';
function pis(ano){pre.hidden=ano;ta.hidden=!ano;upr.textContent=ano?UV.citaj:UV.uprav;if(ano)ta.focus({preventScroll:true})}
function tlac(n){vz.forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.v===n))})}
vz.forEach(function(b){b.addEventListener('click',function(){var n=b.dataset.v;tlac(n);if(n==='x'){ta.value='';pis(true);kresli(false)}else{ta.value=C.vzory[n];pis(false);kresli(!low)}})});
upr.addEventListener('click',function(){if(ta.hidden){pis(true);tlac('x')}else if(ta.value.trim()){pis(false);kresli(!low)}});
ta.addEventListener('input',function(){kresli(false)});
ta.addEventListener('paste',function(){setTimeout(function(){if(ta.value.trim()){pis(false);kresli(!low)}},0)});
tb.addEventListener('mouseover',function(e){var r=e.target.closest('tr');[].forEach.call(pre.querySelectorAll('mark'),function(m){m.classList.toggle('zvyr',!!r&&m.dataset.k===r.dataset.k)})});
tb.addEventListener('mouseleave',function(){[].forEach.call(pre.querySelectorAll('.zvyr'),function(m){m.classList.remove('zvyr')})});
var kt=kop.textContent;kop.addEventListener('click',function(){var R=C.citaj(ta.value),s=R.map(function(r){return r.n}).join('\t')+'\n'+R.map(function(r){return r.v}).join('\t'),ok=function(){kop.textContent=UV.skop;setTimeout(function(){kop.textContent=kt},2600)},zal=function(){var x=document.createElement('textarea');x.value=s;document.body.appendChild(x);x.select();var v=false;try{v=document.execCommand('copy')}catch(e){}x.remove();if(v)ok();else kop.textContent=UV.neskop};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(s).then(ok,zal);else zal()});
var prve=true;addEventListener('skuska',function(){if(prve){prve=false;ta.value=C.vzory[0]}if(ta.hidden)setTimeout(function(){kresli(!low)},low?0:450)});
ta.value=C.vzory[0];
/* hodiny */
var ih=$('#ih'),ic=$('#ic'),okna=[].slice.call(document.querySelectorAll('.dm i')),f=function(n){return Math.round(n).toLocaleString({sk:'sk-SK',en:'en-GB',de:'de-DE'}[L])};
/* tvary slova hodina: [1, 2 až 4, 5 a viac]; eur() dá znak € na miesto podľa jazyka */
var tvar=function(h,t){return h===1?t[0]:h<5?t[1]:t[2]},eur=function(n){return L==='en'?'€'+f(n):f(n)+' €'};
function rat(){var h=+ih.value,c=+ic.value,m=h*c*52/12;$('#oh').textContent=h+' '+tvar(h,UV.hod);$('#oc').textContent=eur(c);$('#ov').textContent=eur(m);$('#or').textContent=UV.rok.replace('{x}',eur(h*c*52));[ih,ic].forEach(function(i){i.style.setProperty('--v',((i.value-i.min)/(i.max-i.min)*100)+'%')});okna.forEach(function(o){o.classList.toggle('sv',+o.dataset.o<h)})}
ih.addEventListener('input',rat);ic.addEventListener('input',rat);rat();
$('#oz').addEventListener('click',function(){var t=$('#aMsg'),h=+ih.value,u=UV.veta.replace('{x}',h+' '+tvar(h,UV.hodk));if(window.__meraj)window.__meraj('prepocet_hodin',{hodiny:h});if(!t.value||S.zakl){t.value=u;S.zakl=u.length;t.dispatchEvent(new Event('input'))}if(matchMedia('(pointer:fine)').matches)setTimeout(function(){t.focus({preventScroll:true});t.setSelectionRange(t.value.length,t.value.length)},900)});
})();
