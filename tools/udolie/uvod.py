# -*- coding: utf-8 -*-
"""Zostaví úvodnú stránku (SK/EN/DE). Hlava, hlavička, pätička, otázky a údaje o firme sa berú z poslednej verzie
pred zmenou vzhľadu (commit 3a99c69), všetko ostatné je v texty.py.
Spustenie z koreňa repozitára:  python3 tools/udolie/uvod.py [verzia súborov]"""
import re,json,subprocess,random,sys,html as H
import pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from texty import T
from aplikuj import vrstvy
R=str(pathlib.Path(__file__).resolve().parents[2])+'/';V=sys.argv[1] if len(sys.argv)>1 else '20270102c'
star=lambda f:subprocess.run(['git','show','3a99c69:'+f],cwd=R,capture_output=True,text=True,check=True).stdout
e=lambda s:H.escape(s,quote=True)
LV=['var(--l%d)'%i for i in range(5)]
BUD=[(3,'-.11'),(5,'-.13'),(6,'-.1'),(4,'-.08'),(1,'-.07'),(2,'-.08')]
KOL=[('den',0,.03),('vecer',.15,.155),('noc',.285,.29),('s5',.44,.445),('s6',.595,.6),('s3',.745,.75),('rano',.93,.94)]
CIEL=['kovovyroba','kancelaria','sklad','obchod','realitka','remeselnik']
URL={'sk':{3:'/mfgi/',5:'/vyvoj-softveru/',6:'/automatizacie/',4:'/ai-chatboty/',1:'/reality/',2:'/weby/'},
'en':{3:'/en/mfgi/',5:'/en/software-development/',6:'/en/automation/',4:'/en/ai-chatbots/',1:'/en/ai-chatbots/',2:'/en/websites/'},
'de':{3:'/de/mfgi/',5:'/de/softwareentwicklung/',6:'/de/automatisierung/',4:'/de/ki-chatbots/',1:'/de/ki-chatbots/',2:'/de/webseiten/'}}
REF={'sk':'/ukazky-prace/','en':'/en/our-work/','de':'/de/arbeitsproben/'}
CASY={'s5':['21:52','',''],'s6':['22:40','',''],'s3':['1:05','','']}
def st(k,cls,t,tl):
    z=''.join('<li>%s%s</li>'%('<b>%s</b>'%c if c else '',x) for c,x in zip(CASY[k],t[2]))
    return '<section class="vr st %s" data-k="%s"><div><h2>%s</h2><p class="k">%s</p><ul class="zap">%s</ul>%s</div></section>\n'%(cls,k,t[0],t[1],z,tl)
def stranka(l):
    t=T[l];f={'sk':'index.html','en':'en/index.html','de':'de/index.html'}[l];o=star(f)
    hlava=o[:o.index('<body>')]
    hlava=hlava.replace('/fonts/onest-latin','/fonts/geologica-latin').replace('#F5F7F8','#EEF0EC').replace('/theme.js?v=2','/theme.js?v=3')
    hlava=re.sub(r'<link rel="stylesheet" href="/firma\.css[^>]*>\n','',hlava)
    hlava=hlava.replace('<link rel="stylesheet" href="/hlavicka.css?v=1">','<link rel="stylesheet" href="/hlavicka.css?v=1">\n<link rel="stylesheet" href="/uvod.css?v=%s">\n<link rel="stylesheet" href="/udolie.css?v=%s">'%(V,V))
    hlav=re.search(r'<header class="top">.*?</header>',o,re.S).group(0)
    pat=re.search(r'<footer>.*?</footer>',o,re.S).group(0).replace('© 2026','© 2027')
    cook=re.search(r'<div id="cookie-banner".*?\n</div>\n',o,re.S).group(0)
    mcta=re.search(r'<div class="mcta".*?</div>',o,re.S).group(0)
    faq=re.search(r'<section class="sec" id="caste-otazky">(.*?)</section>',o,re.S).group(1)
    faqh=re.search(r'<h2>.*?</h2>\s*<p>.*?</p>',faq,re.S).group(0);det=re.findall(r'<details>.*?</details>',faq,re.S)
    of=re.search(r'<section class="sec" id="o-firme">(.*?)</section>',o,re.S).group(1)
    ofh=re.search(r'<h2>.*?</h2>',of).group(0);ofp=re.search(r'<p>(.*?)</p>',of,re.S).group(1);exp=re.search(r'<ol class="exp">(.*?)</ol>',of,re.S).group(1);dl=re.search(r'<dl[^>]*>(.*?)</dl>',of,re.S).group(1)
    random.seed(4);okna=random.sample(range(60),60)
    tel=t['tel'];s=t['sk'];v=t['vys'];k=t['kon'];h=t['hdn'];w=t['wf'];rf=t['ref'];po=t['po']
    TL='<a href="tel:+421902087495">%s</a>'%tel;ML='<a href="mailto:office@axiona-group.sk">office@axiona-group.sk</a>'
    sv=lambda x:' hreflang="sk"' if l!='sk' and x.startswith('/obaly') else ''
    b='''<body class="uvod">
<a class="skip" href="#vysledok">'''+{'sk':'Preskočiť na obsah','en':'Skip to content','de':'Zum Inhalt springen'}[l]+'''</a>
<picture><source media="(max-width:600px)" srcset="/img/udolie/scena-den-m.webp"><img class="zalo" src="/img/udolie/scena-den.webp" width="2560" height="1440" alt="" fetchpriority="high"></picture><canvas id="scena" role="img" aria-label="'''+e(t['scena'])+'''"></canvas>

'''+hlav+'''

<main id="obsah">
<!-- PRÍBEH: od dňa do rána -->
<div class="pribeh"><div class="ok">
<section class="vr na v-den on" data-k="den"><h1 class="nt"><span>'''+t['h1'][0]+'''</span> <span>'''+t['h1'][1]+'''</span></h1><div class="sp"><div><a class="dk" href="#vysledok">'''+t['dk']+'''</a><p>'''+t['lead']+'''</p></div><a class="tl" href="#kontakt" data-cta="uvod-rozbor">'''+t['rozbor']+'''</a></div></section>
<section class="vr na v-vecer" data-k="vecer"><h2 class="nt">'''+t['vecer'][0]+'''</h2><p>'''+t['vecer'][1]+'''</p></section>
<section class="vr na v-noc" data-k="noc"><h2 class="nt"><span>'''+t['noc'][0]+'''</span> <span>'''+t['noc'][1]+'''</span></h2></section>
'''
    c=lambda x:'<p class="c">%s</p>'%x
    b+=st('s5','',t['s5'],c(t['s5'][3])+'<button class="tl" type="button" data-skus>%s</button><a href="#kontakt" data-cta="pribeh-softver">%s</a>'%(t['s5'][4],t['s5'][5]))
    b+=st('s6','',t['s6'],c(t['s6'][3])+'<a href="#kontakt" data-cta="pribeh-automatizacie">%s</a>'%t['s6'][4])
    b+=st('s3','pr',t['s3'],'<p class="pil">%s</p>'%t['s3'][5]+c(t['s3'][3])+'<a href="%s#ukazka" data-cta="pribeh-kovovyroby">%s</a>'%(URL[l][3],t['s3'][4]))
    b+='<section class="vr na v-rano" data-k="rano"><h2 class="nt">%s</h2><p>%s</p><div class="zoz">'%t['rano']+''.join('<button type="button" data-b="%d">%s</button>'%(n,t['bud'][n]) for n,y in BUD)+'</div></section>\n'
    b+=''.join('<button class="bud" type="button" data-b="%d" data-y="%s"><span>%s</span></button>'%(n,y,t['bud'][n]) for n,y in BUD)
    b+='\n<div class="kar" role="dialog" aria-label="%s" aria-hidden="true"><button class="zav" type="button" aria-label="%s">×</button>'%(t['karl'],t['zavri'])+''.join('<article data-b="%d" hidden><h3>%s</h3><p>%s</p><p class="c">%s</p><a class="tl" href="#kontakt" data-cta="budova">%s</a><a href="%s">%s</a></article>'%(n,*t['kar'][n],t['napis'],URL[l][n],t['podr']) for n,y in BUD)+'</div>\n'
    b+='<div class="skus" role="dialog" aria-label="%s" aria-hidden="true"><button class="zav" type="button" aria-label="%s">×</button><header><h3>%s</h3><div class="vz"><button type="button" data-v="x">%s</button><button type="button" data-v="0" aria-pressed="true">%s</button><button type="button" data-v="1">%s</button><button type="button" data-v="2">%s</button></div></header><div class="dva"><div class="list"><pre></pre><textarea hidden aria-label="%s" placeholder="%s"></textarea><button class="upr" type="button">%s</button></div><div class="vyc"><table><tbody></tbody></table><button class="kop" type="button">%s</button></div><div class="od"><h4>%s</h4><p class="odp"></p></div></div><footer>%s</footer></div>\n'.replace('<footer>','<p class="pozn2">').replace('</footer>','</p>')%(s['l'],t['zavri'],s['h'],*s['v'],s['ta'],e(s['ph']),s['u'],s['k'],s['o'],s['p'])
    b+='<a class="presk" href="#vysledok">%s</a><div class="kor on"><nav class="kol" aria-label="%s">'%(t['preskoc'],t['casti'])+''.join('<a href="#" data-c="%s" data-na="%s" style="--x:%s%%">%s</a>'%(a,n,round(x*100,2),q) for (a,x,n),q in zip(KOL,t['kol']))+'</nav><p class="hod" aria-hidden="true"><b>16:40</b></p></div>\n</div></div>\n'
    b+='<div class="dole"><div class="hore">'+vrstvy()+'</div><div class="telo">\n'
    b+='<section class="vys" id="vysledok"><div class="obal"><h2>%s</h2><div class="por cak"><div><i></i><b>%s</b></div><div class="k"><i></i><b>%s</b></div></div><div class="pz"><p>%s</p><p>%s</p></div><button class="tl" type="button" data-skus>%s</button></div></section>\n'%v
    b+='<!-- RIEŠENIA -->\n<section class="rie" id="riesenia"><div class="obal"><h2>%s</h2><ul class="hl3">\n'%t['rie'][0]+''.join('<li><a href="%s"><b>%s</b><span>%s</span><em>%s</em></a></li>\n'%(u,n,d,p) for n,u,d,p in t['rie'][1])+'</ul><ul class="hl5">\n'+''.join('<li><a href="%s"><b>%s</b><em>%s</em></a></li>\n'%(u,n,p) for n,u,p in t['rie'][2])+'</ul></div></section>\n'
    EU=(lambda n:'€'+n) if l=='en' else (lambda n:n+' €')
    b+='<!-- KOĽKO HODÍN -->\n<section class="hdn" id="hodiny"><div class="obal"><h2>%s</h2><div class="ov"><label><b><output id="oh">12</output></b>%s<input id="ih" type="range" min="1" max="60" value="12"></label><label><b><output id="oc">%s</output></b>%s<input id="ic" type="range" min="8" max="60" value="15"></label><p class="vysl"><b id="ov">%s</b><span id="or">%s</span></p><p class="poz">%s</p><a class="tl" href="#kontakt" id="oz" data-cta="hodiny">%s</a></div><div class="dm" aria-hidden="true"><div class="str"></div><div class="ste">'%(h[0],h[1],EU('15'),h[2],EU('780'),t['js']['rok'].replace('{x}',EU({'sk':'9 360','en':'9,360','de':'9.360'}[l])),h[3],h[4])+''.join('<i data-o="%d"></i>'%x for x in okna)+'<div class="pri"></div></div><div class="zem"></div></div></div></section>\n'
    fig=''
    for i,n,d,alt,u in rf[1]:
        im='<span class="ram"><img src="/img/%s.webp" width="1200" height="760" alt="%s" loading="lazy"></span>'%(i,e(alt))
        if u: im='<a href="%s" target="_blank" rel="noopener" hreflang="sk" tabindex="-1" aria-hidden="true">%s</a>'%(u,im)
        fig+='<figure class="bb">%s<div class="nh"></div><figcaption><h3>%s</h3><p>%s</p>%s</figcaption></figure>'%(im,n,d,'<p><a href="%s" target="_blank" rel="noopener" hreflang="sk">%s</a></p>'%(u,rf[2]) if u else '')
    b+='<!-- REFERENCIE -->\n<section class="ref" id="referencie"><span id="praca"></span><div class="obal"><h2>%s</h2><div class="tab">%s</div>\n'%(rf[0],fig)
    b+='<div class="wfl"><h3 class="v">%s</h3><p>%s</p><ul>\n'%(w[0],w[1])+''.join('<li><b>%s</b><ol>%s</ol></li>\n'%(n,''.join('<li>%s</li>'%x for x in q)) for n,q in w[2])+'</ul><a class="tl" href="%s">%s</a></div></div></section>\n'%(REF[l],w[3])
    b+='<!-- VYSKÚŠAJTE -->\n<section class="skc" id="vyskusajte"><div class="obal"><h2>%s</h2><p>%s</p><ul>\n'%t['skc'][:2]+''.join('<li><a class="sk" href="%s"%s><span class="rm"><img src="/img/%s.webp" width="%d" height="%d" loading="lazy" alt="%s"></span><b>%s</b><span class="t">%s</span></a></li>\n'%(u,sv(u),i,a,q,e(alt),n,d) for u,i,a,q,n,d,alt in t['skc'][2])+'</ul></div></section>\n'
    b+='<!-- AKO PRACUJEME -->\n<section class="po" id="ako-pracujeme"><div class="obal"><h2>%s</h2><ol>'%po[0]+''.join('<li><h3>%s</h3><p>%s</p></li>'%x for x in po[1])+'</ol><p class="pozn">%s</p><ul class="zr">'%po[2]+''.join('<li><b>%s</b><span>%s</span></li>'%x for x in t['sl'])+'</ul></div></section>\n'
    b+='<!-- O FIRME -->\n<section class="ofi" id="o-firme"><div class="obal"><div class="dv"><div>%s<p class="uv1">%s</p><ol>%s</ol></div><dl>%s</dl></div></div></section>\n'%(ofh,ofp,exp,dl)
    b+='<!-- OTÁZKY -->\n<section class="ota" id="caste-otazky"><div class="obal dv"><div>%s</div><div>%s</div></div></section>\n'%(faqh,'\n'.join(det))
    b+='</div>'+vrstvy(True,seed=2)+'</div>\n'
    P=k[5]
    b+='''<!-- KONTAKT -->
<section class="kon" id="kontakt"><div><h2>%s</h2>
<form class="form1" id="askForm" data-zdroj="%s" data-pred="%s" novalidate>
<div class="v1"><label for="aMsg">%s</label><div class="bx"><textarea id="aMsg" rows="1" placeholder="%s"></textarea><button class="dalej" type="button">%s</button></div></div>
<div class="v2"><h3>%s</h3>
<label>%s<input id="aName" type="text" autocomplete="name" required></label>
<label>%s<input id="aFirm" type="text" autocomplete="organization" required></label>
<label>%s<input id="aMail" type="email" autocomplete="email" required></label>
<label>%s<input id="aTel" type="tel" autocomplete="tel" required></label>
<label class="hp" aria-hidden="true">Web firmy<input id="aHp" type="text" name="company_website" tabindex="-1" autocomplete="off"></label>
<p class="err" id="aErr" role="alert" hidden></p>
<p class="no ods"><button type="submit">%s</button><span>%s</span></p></div>
</form>
<div class="hot" id="askSent" hidden tabindex="-1"><h3>%s</h3><p>%s</p></div>
<p class="stavs" aria-live="polite"></p>
<p class="pri2">%s %s %s</p></div></section>
</main>
'''%(k[0],t['zdroj'],t['pred'],k[1],e(k[2]),k[3],k[4],*P,k[6],k[7],k[8],k[9],k[10],TL,ML)
    b=b.replace('<label class="hp" aria-hidden="true">Web firmy',{'sk':'<label class="hp" aria-hidden="true">Web firmy','en':'<label class="hp" aria-hidden="true">Company website','de':'<label class="hp" aria-hidden="true">Firmenwebsite'}[l])
    b+='<div class="ost"><div class="obal"><p>%s</p>'%t['pre'][0]+''.join('<a href="#%s">%s</a>'%x for x in zip(CIEL,t['pre'][1]))+'</div></div>\n'+pat+'\n\n'+mcta+'\n\n'+cook+'\n<script>window.UV='+json.dumps(t['js'],ensure_ascii=False,separators=(',',':'))+'</script>\n'
    b+=''.join('<script src="/%s?v=%s" defer></script>\n'%(x,V) for x in('site.js','mf.js','citaj.js','uvod.js','skuska.js'))+'</body>\n</html>\n'
    out=hlava+b
    open(R+f,'w',encoding='utf-8').write(out);print(f,len(out))
for l in ('sk','en','de'):stranka(l)
