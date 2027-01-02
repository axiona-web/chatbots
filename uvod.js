/* Axiona Group — úvodná stránka. Texty podľa jazyka sú v window.UV (vkladá ich zostavenie stránky). */
// Živé údolie: deň → večer → noc → let ku firmám → ráno. Jedna scéna, WebGL2, hĺbková mapa.
(function(){
var UV=window.UV||{},CESTA='/img/udolie/scena-';
/* alpha:true: pri nepriehľadnom plátne Chrome nakreslí čierne miesta tam, kde ho prekryje pätička */
var cv=document.getElementById('scena'),root=document.documentElement,body=document.body,low=matchMedia('(prefers-reduced-motion:reduce)').matches;
var $=function(s,e){return (e||document).querySelector(s)},$$=function(s,e){return [].slice.call((e||document).querySelectorAll(s))};
var cl=function(v,a,b){return Math.min(b===undefined?1:b,Math.max(a||0,v))},sm=function(a,b,v){v=cl((v-a)/(b-a));return v*v*(3-2*v)},mx=function(a,b,t){return a+(b-a)*t};
/* budovy: poradie v mape 1 dom, 2 stodola, 3 hala, 4 obchod, 5 kancelária, 6 sklad */
var B={1:[.409,.57],2:[.682,.548],3:[.258,.672],4:[.402,.768],5:[.536,.648],6:[.738,.76]};
/* príbeh: úseky podľa posunu */
var K={den:[0,.075],vecer:[.105,.205],noc:[.24,.335],s5:[.385,.5],s6:[.54,.65],s3:[.69,.8],rano:[.86,1.01]};
var CAS=[[0,1000],[.08,1020],[.15,1160],[.2,1210],[.26,1300],[.335,1311],[.4,1312],[.5,1335],[.6,1385],[.7,1500],[.8,1560],[.85,1790],[.9,1845],[1,1860]];
var S={p:0,pt:0,dk:0,dkt:0,mx:0,my:0,cx:0,cy:0,vyb:0,vy:0,hov:0,sk:0,sv:0,skl:0,cak:0,zakl:0,kon:0,zh:0,L:[0,0,0,0,0,0,0]},W=1,H=1,mob=false,A=16/9;
var pin=$('.pribeh'),kon=$('.kon'),pevna=/[?&]q=1/.test(location.search),gl=cv.getContext('webgl2',{antialias:false,alpha:true,preserveDrawingBuffer:pevna,powerPreference:'high-performance',failIfMajorPerformanceCaveat:!pevna}),U={},ok=false;
/* počítač bez grafickej karty: namiesto živej scény dva obrázky, deň a noc */
if(gl&&!pevna){var inf=gl.getExtension('WEBGL_debug_renderer_info');if(/swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(inf?inf.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||''))gl=null}
if(!gl){body.classList.add('bezgl')}
var VS='#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
var FS=`#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D uDay,uNight,uOff,uMap,uDep;uniform vec2 uRes,uPar;uniform vec3 uCam;uniform float uN,uWm,uW,uT,uL[7],uHaze,uDim;out vec4 o;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}
void main(){
 float V=uRes.x/uRes.y,A=16./9.;vec2 q=gl_FragCoord.xy/uRes-.5;q.y=-q.y;vec2 s=V>A?vec2(1.,A/V):vec2(V/A,1.);
 vec2 u0=uCam.xy+q*s/uCam.z,uv=u0;
 for(int i=0;i<4;i++){uv=u0+uPar*(texture(uDep,uv).r-.5);}
 uv=clamp(uv,.001,.999);
 vec2 dm=texture(uDep,uv).rg;float dep=dm.r,M=dm.g;
 vec3 day=texture(uDay,uv).rgb,nig=texture(uNight,uv).rgb,off=texture(uOff,uv).rgb,mp=texture(uMap,uv).rgb;
 int id=int(texelFetch(uMap,ivec2(uv*vec2(1280,720)),0).r*255./36.+.5);float L=uL[clamp(id,0,6)];
 float wz=smoothstep(0.,.05,uW-mp.b),b=fract(mp.b*2.6-uT*.16),pu=smoothstep(0.,.05,b)*smoothstep(.2,.05,b);
 float wa=wz*(.78+.22*sin(uT*.7)*0.+pu*1.5);
 float f=mix(L,wa,mp.g);
 vec3 dif=max(nig-off,0.);
 vec3 N=mix(nig,off,clamp(M,0.,1.))+dif*clamp(M,0.,1.)*f;
 float wm=textureLod(uMap,uv,3.).g;vec3 bl=max(textureLod(uNight,uv,4.).rgb-textureLod(uOff,uv,3.).rgb,0.)+max(textureLod(uNight,uv,6.).rgb-textureLod(uOff,uv,5.).rgb,0.)*.9;
 float wk=clamp(wm*3.5,0.,1.);N+=bl*(L*.3*(1.-wk*.5)+wz*wk*wk*.34*(1.-step(.5,M)*.85));
 float sky=1.-smoothstep(.02,.07,dep),dno=smoothstep(.93,1.02,u0.y);
 /* súmrak */
 float nl=clamp(uN*1.55-.55*uv.x,0.,1.);nl=nl*nl*(3.-2.*nl);
 vec3 D=day*mix(vec3(1.),vec3(1.1,.84,.7),uWm*.9);
 float hz=exp(-pow((uv.y-.35)/.13,2.))*(1.-smoothstep(.12,.34,dep));
 D+=vec3(.52,.2,.03)*uWm*hz*.85;
 D+=dif*clamp(M,0.,1.)*L*.8*(1.-mp.g);
 vec3 c=mix(D,N,nl);
 c+=vec3(.42,.17,.07)*uWm*hz*nl*(1.-nl)*1.6;
 /* hviezdy */
 vec2 g=uv*vec2(210.,118.);vec2 ci=floor(g);float r=h1(ci);vec2 sp=vec2(h1(ci+3.1),h1(ci+8.7))*.7+.15;float st=smoothstep(.13,.0,length(fract(g)-sp))*step(.93,r);
 c+=vec3(.85,.9,1.)*st*sky*nl*smoothstep(.36,.05,uv.y)*(.45+.55*sin(uT*(.6+r*2.)+r*40.))*.85;
 /* opar v doline */
 float fg=fb(vec2(uv.x*5.-uT*.018,uv.y*9.+uT*.006))*smoothstep(.72,.3,dep)*smoothstep(.0,.1,dep)*smoothstep(.2,.42,uv.y);
 c=mix(c,mix(vec3(.86,.9,.93),vec3(.16,.22,.33),nl)+vec3(.16,.05,.0)*uWm,fg*uHaze);
 float vg=dot(q,q);c*=1.-vg*mix(.12,.42,nl);c*=uDim;c=mix(c,mix(vec3(.13,.19,.3),vec3(.04,.065,.12),nl),dno);
 c+=(h1(gl_FragCoord.xy+fract(uT)*61.)-.5)*.018;
 o=vec4(c,1.);}`;
function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(x);return x}
function tex(i,im,mip){var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,im);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 if(mip){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)}
function img(u){return new Promise(function(y,n){var i=new Image();i.onload=function(){(i.decode?i.decode():Promise.resolve()).then(function(){y(i)},function(){y(i)})};i.onerror=n;i.src=u})}
function gls(){var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);gl.useProgram(p);
 var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 ['uDay','uNight','uOff','uMap','uDep','uRes','uPar','uCam','uN','uWm','uW','uT','uHaze','uDim'].forEach(function(n){U[n]=gl.getUniformLocation(p,n)});U.uL=gl.getUniformLocation(p,'uL[0]')||gl.getUniformLocation(p,'uL');
 ['uDay','uNight','uOff','uMap','uDep'].forEach(function(n,i){gl.uniform1i(U[n],i)});
 var big=Math.max(innerWidth,innerHeight)*Math.min(devicePixelRatio||1,2)>1100&&innerWidth>820&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096;
 return Promise.all(['den'+(big?'-4k':''),'noc'+(big?'-4k':''),'tma','mapa','hlbka'].map(function(n){return img(CESTA+n+'.webp')})).then(function(I){I.forEach(function(im,i){tex(i,im,true)});ok=true;size();cv.classList.add('on')})}
function size(){W=innerWidth;H=cv.clientHeight||innerHeight;mob=W<820;var d=Math.min(devicePixelRatio||1,mob?2:1.6)*(typeof kv==='number'?kv:1);cv.width=Math.round(W*d);cv.height=Math.round(H*d);if(ok)gl.viewport(0,0,cv.width,cv.height)}
addEventListener('resize',size);
/* kamera */
function ext(){var V=W/H;return V>A?[1,A/V]:[V/A,1]}
function fit(c){var e=ext(),hx=e[0]/2/c[2]+.006,hy=e[1]/2/c[2]+.006;return [hx>=.5?.5:cl(c[0],hx,1-hx),hy>=.5?.5:cl(c[1],hy,1-hy),c[2]]}
function full(z,y){return fit([mob?.53:.5,y||.5,z])}
function ku(k,str,z){var e=ext(),b=B[k];if(mob){var q=z*(k===6||k===3?.56:.62),f=fit([b[0],.5,q]);return [f[0],b[1]+.17*e[1]/q,q]}return fit([b[0]-str*.19*e[0]/z,b[1]-.01,z])}
var KF;function klz(){KF=[[0,full(1.05,.52)],[.1,full(1.07,.5)],[.2,full(1.12,.5)],[.335,full(1.16,.52)],[.4,ku(5,1,2.5)],[.49,ku(5,1,2.66)],[.55,ku(6,1,2.35)],[.64,ku(6,1,2.5)],[.705,ku(3,-1,2.35)],[.79,ku(3,-1,2.5)],[.865,full(1.1,.5)],[1,full(1.05,.53)]]}
function kam(p){for(var i=1;i<KF.length;i++)if(p<=KF[i][0]){var a=KF[i-1],b=KF[i],t=sm(a[0],b[0],p),z=Math.exp(mx(Math.log(a[1][2]),Math.log(b[1][2]),t));return [mx(a[1][0],b[1][0],t),mx(a[1][1],b[1][1],t),z]}return KF[KF.length-1][1].slice()}
/* stav svetla */
var ROZ=[0,.112,.128,.104,.12,.108,.116],ZHAS=[0,.243,.222,.236,.228,.256,.249];
function stav(p){var n=sm(.12,.25,p)*(1-sm(.83,.9,p)),w=cl(Math.sin(Math.PI*cl((p-.085)/.17))*1.05)+cl(Math.sin(Math.PI*cl((p-.82)/.12)))*.8,wr=sm(.25,.335,p)*1.1*(1-sm(.85,.9,p)),L=[0];
 for(var k=1;k<7;k++)L[k]=sm(ROZ[k],ROZ[k]+.012,p)*(1-sm(ZHAS[k],ZHAS[k]+.01,p));
 L[5]=Math.max(L[5],sm(.375,.41,p)*(1-sm(.515,.545,p)));L[6]=Math.max(L[6],sm(.535,.565,p)*(1-sm(.665,.69,p)));L[3]=Math.max(L[3],sm(.69,.715,p)*(1-sm(.82,.85,p)));return {n:n,w:cl(w),wr:wr,L:L}}
/* prekrytie DOM */
var vrst=$$('[data-k]'),bud=$$('.bud'),hod=$('.hod b'),presk=$('.presk'),skus=$('.skus'),korz=$('.kor'),kl=$$('.kol a'),pan=$('.kar'),lg=$('.top .ax-logo'),txt=$('#aMsg'),KL=['den','vecer','noc','s5','s6','s3','rano'];
function minuty(p){for(var i=1;i<CAS.length;i++)if(p<=CAS[i][0]){var a=CAS[i-1],b=CAS[i];return mx(a[1],b[1],(p-a[0])/(b[0]-a[0]))}return CAS[CAS.length-1][1]}
var stare='';function dom(p,c,N){var r=pin.getBoundingClientRect(),vp=r.bottom>H*.45,akt='';
 vrst.forEach(function(e){var k=K[e.dataset.k],on=vp&&p>=k[0]-.001&&p<k[1]&&!S.vyb&&!S.sk;e.classList.toggle('on',on)});
 KL.forEach(function(k){if(p>=K[k][0]-.035)akt=k});
 if(akt!==stare){stare=akt;kl.forEach(function(a){a.setAttribute('aria-current',a.dataset.c===akt?'true':'false')})}
 var m=Math.round(minuty(p))%1440,t=Math.floor(m/60)+':'+('0'+m%60).slice(-2);if(hod.textContent!==t)hod.textContent=t;korz.style.setProperty('--p',p.toFixed(4));
 var e=ext(),ran=vp&&p>.885&&!S.vyb;bud.forEach(function(b){var k=+b.dataset.b,x=((B[k][0]-c[0])*c[2]/e[0]+.5)*W,y=((B[k][1]+(+b.dataset.y)-c[1])*c[2]/e[1]+.5)*H;b.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)';b.classList.toggle('on',ran&&x>10&&x<W-10)});
 korz.classList.toggle('on',vp);presk.classList.toggle('on',vp&&p<(mob?.4:.7)&&!S.sk&&!S.vyb);var tm=N>.5||S.dkt>.5,zak=r.bottom<H*.5&&kon.getBoundingClientRect().top>70;var pz=zak||!!S.vyb||(mob&&!!S.sk);body.classList.toggle('pas',pz);var tl=pz?S.dkt>.5:(r.bottom<H*.5?true:tm);body.classList.toggle('noc',tl);if(lg.classList.contains('ax-logo--dark')!==tl)lg.classList.toggle('ax-logo--dark',tl)}
/* papierové vrstvy sa pri posúvaní rozostupujú */
var vrs=$$('.vrs').map(function(v){return {v:v,g:$$('g',v),inv:v.classList.contains('inv')}});
function papier(){var kt=kon.getBoundingClientRect(),d=kon.firstElementChild;d.style.opacity=(1-sm(.12,.5,kt.top/H)).toFixed(3);body.classList.toggle('dno',kt.bottom<(mob?72:80)||(kt.top<0&&d.getBoundingClientRect().top<-20));vrs.forEach(function(o){var r=o.v.getBoundingClientRect();if(low||r.bottom<-80||r.top>H+80)return;var t=cl((H-r.top)/(H*.85));o.g.forEach(function(g,i){var y=o.inv?-(4-i)*26*t:(4-i)*30*(1-t);g.style.transform='translateY('+y.toFixed(1)+'px)'})})}
/* slabší počítač alebo telefón: radšej menej bodov ako trhanie */
var kv=1,sn=0,ss=0;function vykon(dt){if(pevna)return;sn++;ss+=dt;if(sn<45)return;var a=ss/sn;sn=ss=0;if(a>.026&&kv>.55){kv=Math.max(.5,kv*.8);size()}}
/* slučka */
var t0=performance.now(),pos=0,zn=null;
function tik(now){requestAnimationFrame(tik);if(document.hidden)return;var dt=Math.min(.05,(now-pos)/1000||.016);pos=now;
 var r=pin.getBoundingClientRect(),kr=kon.getBoundingClientRect(),vid=r.bottom>0||kr.top<H*1.4;S.pt=cl(-r.top/(r.height-H));var e=function(t){return low?1:1-Math.exp(-dt*t)};
 S.p+=(S.pt-S.p)*e(7);if(Math.abs(S.pt-S.p)>.25)S.p=S.pt;S.dk+=(S.dkt-S.dk)*e(4);S.cx+=(S.mx-S.cx)*e(3);S.cy+=(S.my-S.cy)*e(3);
 if(S.vyb&&(S.pt<.86||r.bottom<H*.9))vyber(0);S.vy+=((S.vyb?1:0)-S.vy)*e(3.2);
 if(S.cak&&Math.abs(S.pt-PSK)<.012&&Math.abs(S.p-PSK)<.04){S.cak=0;otvor()}if(S.sk&&(Math.abs(S.pt-PSK)>.06||r.bottom<H*.9))zavri();S.sv+=((S.sk?1:0)-S.sv)*e(3.4);
 var k=kr.top<H*1.4&&r.bottom<=0;S.kon=k?1:0;
 var s=stav(S.p),c=kam(S.p),hz=.24+.3*Math.max(s.n,S.dk);
 if(S.ost&&S.vy>.002){var z=ku(S.ost,1,2.3),q=S.vy*S.vy*(3-2*S.vy);c=[mx(c[0],z[0],q),mx(c[1],z[1],q),Math.exp(mx(Math.log(c[2]),Math.log(z[2]),q))];s.L[S.ost]=Math.max(s.L[S.ost],q)}
 if(S.sv>.002){var q2=S.sv*S.sv*(3-2*S.sv);if(!mob){var z2=ku(5,1.55,2.02);c=[mx(c[0],z2[0],q2),mx(c[1],z2[1],q2),Math.exp(mx(Math.log(c[2]),Math.log(z2[2]),q2))]}s.L[5]=mx(s.L[5],.06+.94*S.skl,q2)}
 if(S.hov&&!S.vyb)s.L[S.hov]=Math.max(s.L[S.hov],1);
 if(k){var v=txt?Math.max(0,txt.value.length-S.zakl):0,pr=sm(0,1,cl(1-kr.top/H));s={n:1,w:.35*(1-cl(v/36)),wr:cl((v-6)/30)*1.1,L:[0]};[0,4,2,3,1,6,5].forEach(function(b,i){if(i)s.L[b]=1-cl((v-i*6+5)/3)});c=full(mx(1.16,1.06,pr),.52)}
 for(var i=1;i<7;i++)S.L[i]+=(s.L[i]-S.L[i])*e(low?99:9);
 var n=Math.max(s.n,S.dk),wr=Math.max(s.wr,S.dk*1.1);S.zh+=((k?wr:0)-S.zh)*e(3);if(k)wr=S.zh;
 dom(S.p,c,n);papier();if(zn)zn.style.opacity=n.toFixed(3);if(!ok||!vid)return;vykon(dt);
 gl.uniform2f(U.uRes,cv.width,cv.height);gl.uniform3f(U.uCam,c[0],c[1],c[2]);var P=low?0:.017/c[2];gl.uniform2f(U.uPar,-S.cx*P*2+Math.sin(now/5200)*.0014*(low?0:1),-S.cy*P*1.4+(c[2]-1)*.0012);
 gl.uniform1f(U.uN,n);gl.uniform1f(U.uWm,s.w*(1-S.dk*.7));gl.uniform1f(U.uW,wr);gl.uniform1f(U.uT,low?0:(now-t0)/1000);gl.uniform1fv(U.uL,new Float32Array(S.L));gl.uniform1f(U.uHaze,hz);gl.uniform1f(U.uDim,1);gl.drawArrays(gl.TRIANGLES,0,3)}
/* drôty v porovnaní sa natiahnu, keď sú na očiach */
var por=$('.por');if('IntersectionObserver' in window)new IntersectionObserver(function(e,o){if(e[0].isIntersecting){por.classList.remove('cak');o.disconnect()}},{threshold:.35}).observe(por);else por.classList.remove('cak');
/* ovládanie */
addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;S.mx=e.clientX/innerWidth-.5;S.my=e.clientY/innerHeight-.5},{passive:true});
function na(p){var y=pin.offsetTop+p*(pin.offsetHeight-innerHeight);scrollTo({top:y,behavior:low?'instant':'smooth'})}
$$('[data-na]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();na(+a.dataset.na)})});
var PSK=.445,CIEL={kovovyroba:3,kancelaria:5,sklad:6,obchod:4,realitka:1,remeselnik:2};
function adresa(h){try{history.replaceState(null,'',h?'#'+h:location.pathname+location.search)}catch(e){}}
function otvor(){S.sk=1;meraj('skuska_email');skus.classList.add('on');skus.setAttribute('aria-hidden','false');$('.zav',skus).focus({preventScroll:true});dispatchEvent(new Event('skuska'))}
function zavri(){S.sk=0;skus.classList.remove('on');skus.setAttribute('aria-hidden','true')}
function skuska(){if(S.vyb)vyber(0);S.cak=1;if(Math.abs(S.pt-PSK)>.012)na(PSK);clearTimeout(S.tc);S.tc=setTimeout(function(){S.cak=0},6000)}
$$('[data-skus]').forEach(function(b){b.addEventListener('click',skuska)});$('.zav',skus).addEventListener('click',zavri);presk.addEventListener('click',function(){meraj('preskocit_pribeh')});addEventListener('keydown',function(e){if(e.key==='Escape'&&S.sk)zavri()});
/* priamy odkaz na budovu, napríklad #kovovyroba alebo ?pre=kovovyroba */
function kBudove(h){var k=CIEL[h];if(h==='skuska'){scrollTo({top:pin.offsetTop+PSK*(pin.offsetHeight-innerHeight),behavior:'instant'});S.p=S.pt=PSK;S.cak=1;return true}if(!k)return false;if(S.sk)zavri();if(S.vyb)vyber(0);scrollTo({top:pin.offsetTop+.935*(pin.offsetHeight-innerHeight),behavior:'instant'});S.p=S.pt=.935;setTimeout(function(){vyber(k)},low?50:850);return true}
function zAdresy(){var q=/[?&]pre=([a-z]+)/.exec(location.search);return kBudove(decodeURIComponent(location.hash.slice(1)))||(q&&kBudove(q[1]))}
addEventListener('hashchange',function(){kBudove(location.hash.slice(1))});
$$('a[href^="#"]').forEach(function(a){var h=a.getAttribute('href').slice(1);if(CIEL[h])a.addEventListener('click',function(e){e.preventDefault();kBudove(h)})});
function meraj(n,p){try{if(typeof window.gtag==='function')window.gtag('event',n,p||{})}catch(e){}}window.__meraj=meraj;
function vyber(k){if(k){S.ost=k;meraj('budova',{budova:Object.keys(CIEL).filter(function(h){return CIEL[h]===k})[0]})}if(k||S.vyb)adresa(k?Object.keys(CIEL).filter(function(h){return CIEL[h]===k})[0]:'');S.vyb=k;pan.classList.toggle('on',!!k);pan.setAttribute('aria-hidden',String(!k));if(k){$$('.kar article').forEach(function(a){a.hidden=+a.dataset.b!==k});$('.kar .zav').focus({preventScroll:true})}}
bud.concat($$('.zoz button')).forEach(function(b){var k=+b.dataset.b;b.addEventListener('click',function(){vyber(k)});b.addEventListener('pointerenter',function(){S.hov=k});b.addEventListener('pointerleave',function(){S.hov=0});b.addEventListener('focus',function(){S.hov=k});b.addEventListener('blur',function(){S.hov=0})});
$('.kar .zav').addEventListener('click',function(){vyber(0)});addEventListener('keydown',function(e){if(e.key==='Escape'&&S.vyb)vyber(0)});
/* svetlý / tmavý režim prepína theme.js v hlavičke; tmavý režim = noc v údolí */
function tema(){S.dkt=root.dataset.theme==='dark'?1:0}
new MutationObserver(tema).observe(root,{attributes:true,attributeFilter:['data-theme']});tema();S.dk=S.dkt;
if(txt){var st=$('.stavs');var upd=function(){var v=Math.max(0,txt.value.length-S.zakl);if(!txt.value)S.zakl=0;st.textContent=v<1?UV.pis:v<30?UV.zhas:UV.doma};txt.addEventListener('input',upd);upd()}
var fo=$('#askForm'),dal=$('.dalej');if(fo&&dal){body.classList.add('jsf');var dva=function(){if(fo.classList.contains('k2'))return;fo.classList.add('k2');txt.rows=2;meraj('formular_krok2');$('#aName').focus({preventScroll:!mob})};dal.addEventListener('click',dva);txt.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey&&!fo.classList.contains('k2')){e.preventDefault();dva()}})}
var bar=$('#mcta');if(bar&&'IntersectionObserver' in window){var vid1=false,vid2=false,up=function(){bar.classList.toggle('show',vid1&&!vid2)};new IntersectionObserver(function(e){vid1=!e[0].isIntersecting&&e[0].boundingClientRect.bottom<=0;up()}).observe(pin);new IntersectionObserver(function(e){vid2=e[0].isIntersecting||e[0].boundingClientRect.top<0;up()}).observe(kon)}
size();klz();addEventListener('resize',klz);
window.__udolie=S;
(gl?gls():Promise.reject()).catch(function(e){body.classList.add('bezgl');zn=new Image();zn.src=CESTA+'noc.webp';zn.alt='';zn.className='zalo';zn.style.opacity=0;$('.zalo').parentNode.after(zn);console.warn('WebGL',e)}).then(zAdresy);requestAnimationFrame(tik);
})();
