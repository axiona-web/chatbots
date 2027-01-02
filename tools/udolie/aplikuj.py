# -*- coding: utf-8 -*-
"""Nasadí vzhľad Údolie na podstránky (SK/EN/DE). Dá sa spustiť opakovane. Úvodnú stránku robí uvod.py."""
import re,math,pathlib,subprocess,sys
R=pathlib.Path(__file__).resolve().parents[2];V=sys.argv[1] if len(sys.argv)>1 else '20270102c'
def vrstvy(inv=False,W=1600,step=46,h=330,seed=0,n=5):
    """Ľahšia verzia papierových vrstiev: každá vrstva = výplň + jeden tieň."""
    out=[]
    def f(x,i):
        t=x/W;a=i*.32+seed
        return 44*math.sin(2*math.pi*(t*1.05+.12)+a*.55)+26*math.sin(2*math.pi*(t*2.3+.4)+a*1.1)+11*math.sin(2*math.pi*(t*4.7)+a*1.7)
    for i in range(n):
        y0=96+i*step;p=[(x,y0+f(x,i)*(1-.1*i)) for x in range(-40,W+41,40)]
        if inv: d='M-40 -20L'+' '.join('%d %d'%(x,round(h-y)) for x,y in p)+'L%d -20Z'%(W+40)
        else: d='M-40 %dL'%(h+20)+' '.join('%d %d'%(x,round(y)) for x,y in p)+'L%d %dZ'%(W+40,h+20)
        out.append('<path d="%s" fill="none" stroke="#060c18" stroke-opacity=".1" stroke-width="14"/><path d="%s" fill="var(--l%d)"/>'%(d,d,i))
    return '<svg class="vrs%s" viewBox="0 0 %d %d" preserveAspectRatio="none" aria-hidden="true">%s</svg>'%(' inv' if inv else '',W,h,''.join(out))
HORE,DOLE=vrstvy(),vrstvy(True,seed=2)
SC={'vyvoj-softveru':'kancelaria','software-development':'kancelaria','softwareentwicklung':'kancelaria','automatizacie':'sklad','automation':'sklad','automatisierung':'sklad',
'mfgi':'hala','ai-chatboty':'obchod','ai-chatbots':'obchod','ki-chatbots':'obchod','weby':'stodola','websites':'stodola','webseiten':'stodola','reality':'dom',
'data-reporty':'uzol','data-reporting':'uzol','daten-reporting':'uzol','audity':'dvojica','website-audit':'dvojica','ukazky-prace':'namestie','our-work':'namestie','arbeitsproben':'namestie','crm':'kancelaria'}
ZDROJ={'sk':'vyvoj-softveru/index.html','en':'en/software-development/index.html','de':'de/softwareentwicklung/index.html'}
def koniec(s,i):   # koniec prvku div, ktorý sa začína na i
    d=0
    for m in re.finditer(r'<div\b|</div>',s[i:]):
        d+=1 if m.group(0)!='</div>' else -1
        if d==0:return i+m.start()
    raise SystemExit('nepárový div')
def uprav(p):
    f=R/p;s=o=f.read_text(encoding='utf-8');meno=p.split('/')[-2] if '/' in p else ''
    s=re.sub(r'(<link rel="stylesheet" href="/hlavicka\.css\?v=\w+">\n?)(?:<link rel="stylesheet" href="/udolie\.css\?v=\w+">\n?)?',lambda m:m.group(1)+'<link rel="stylesheet" href="/udolie.css?v=%s">\n'%V,s)
    s=s.replace('/fonts/onest-latin','/fonts/geologica-latin').replace('/theme.js?v=2','/theme.js?v=3').replace('content="#F5F7F8"','content="#EEF0EC"')
    s=re.sub(r'<svg class="vrs.*?</svg>','',s,flags=re.S)
    s=re.sub(r'(<h1[^>]*>)(.*?)(</h1>)',lambda m:m.group(1)+re.sub(r'(?<! )<br>',' <br>',m.group(2))+m.group(3),s,flags=re.S)
    s=s.replace('© 2026 Axiona','© 2027 Axiona')
    if meno in SC and '<footer' in s:      # rovnaká pätička všade (z /vyvoj-softveru/ v danom jazyku)
        L='en' if p.startswith('en/') else 'de' if p.startswith('de/') else 'sk'
        ft=re.search(r'<footer>.*?</footer>',(R/ZDROJ[L]).read_text(encoding='utf-8'),re.S).group(0);ft=re.sub(r'<svg class="vrs.*?</svg>','',ft,flags=re.S).replace('© 2026 Axiona','© 2027 Axiona')
        s=re.sub(r'<footer[^>]*>.*?</footer>',lambda _:ft,s,count=1,flags=re.S)
    if meno in SC:
        u='uv uv-'+SC[meno]
        m=re.search(r'<div class="hero-card[^"]*"',s)
        if m:
            c=re.sub(r' uv uv-\w+','',m.group(0))[:-1]+' '+u+'"';s=s[:m.start()]+c+s[m.end():];e=koniec(s,m.start());s=s[:e].rstrip()+HORE+s[e:]
        else:
            m=re.search(r'<section class="hero[^>]*>',s);assert m,p
            c=re.sub(r' uv uv-\w+','',re.sub(r' style="[^"]*"','',m.group(0)));c=re.sub(r'class="([^"]*)"',lambda q:'class="%s %s"'%(q.group(1),u),c)
            s=s[:m.start()]+c+s[m.end():];e=s.index('</section>',m.start());s=s[:e].rstrip()+HORE+'\n'+s[e:]
        s=re.sub(r'<link rel="preload" as="image"[^>]*>\n','',s)
        s=s.replace('<link rel="stylesheet" ',''.join('<link rel="preload" as="image" href="/img/udolie/%s-den%s.webp" media="(%s-width:%dpx)" fetchpriority="high">\n'%(SC[meno],a,b,c) for a,b,c in(('-m','max',720),('','min',721)))+'<link rel="stylesheet" ',1)
        b=re.search(r'<body[^>]*>',s).group(0)
        if ' sc' not in b and '"sc' not in b: s=s.replace(b,'<body class="sc">' if 'class=' not in b else b.replace('class="','class="sc '),1)
        s=s.replace('<a class="logo ax-logo" ','<a class="logo ax-logo ax-logo--dark" ',1)
    s,n=re.subn(r'<footer>',lambda _:'<footer>'+DOLE,s,count=1)
    if s!=o:f.write_text(s,encoding='utf-8')
    return n
def obaly():
    f=R/'obaly-check/index.html';s=f.read_text(encoding='utf-8')
    if '/* ÚDOLIE */' in s:s=re.sub(r'/\* ÚDOLIE \*/.*?(?=</style>)','',s,flags=re.S);s=re.sub(r'<svg class="vrs.*?</svg>','',s,flags=re.S)
    else:
        i,j=s.index('<style>'),s.index('</style>');c=s[i:j]
        for a,b in (('"Onest"','"Geologica"'),('onest-latin','geologica-latin'),('písmo Onest','písmo Geologica'),
          ('--bg:#F5F7F8; --card:#FFFFFF; --soft:#EAEFF2; --ink:#12232F; --muted:#51626E; --line:#DCE3E8;','--bg:#EEF0EC; --card:#FBFAF6; --soft:#E2E6E1; --ink:#14223A; --muted:#465570; --line:#CDD3CF;'),
          ('--gold:#84590C; --amber:#F2B544; --amber-soft:#F8E7C0; --amber-ink:#4A3506;','--gold:#7D5520; --amber:#E2B56C; --amber-soft:#F3E4C5; --amber-ink:#4A3208;'),('--btn:#12232F; --btn-ink:#FFFFFF;','--btn:#E2B56C; --btn-ink:#1B1405;'),
          ('--bg:#0B141A; --card:#131F28; --soft:#192833; --ink:#EAEFF2; --muted:#A3B3BE; --line:#26363F;','--bg:#0D1626; --card:#15213A; --soft:#1B2A47; --ink:#EAF0F8; --muted:#A9B7CA; --line:#2A3C5D;'),
          ('--gold:#E5B55A; --amber:#F2B544; --amber-soft:#3B2F14; --amber-ink:#F6DFA6;','--gold:#E2B56C; --amber:#E2B56C; --amber-soft:#3A2F1B; --amber-ink:#F6DEB0;'),('--btn:#F2B544; --btn-ink:#22190A;','--btn:#E2B56C; --btn-ink:#1B1405;')):
            assert a in c,a; c=c.replace(a,b)
        c=re.sub(r'border-radius:(?:999|24|20|18|17|12)px','border-radius:3px',c);c=re.sub(r'font-weight:750','font-weight:400',c);c=re.sub(r'font-weight:(?:700|650|600|550)','font-weight:500',c);c=c.replace('font:400 17px','font:300 17px')
        s=s[:i]+c+s[j:];s=s.replace('content="#F5F7F8"','content="#EEF0EC"').replace('/theme.js?v=2','/theme.js?v=3')
        s=s.replace('<a class="logo ax-logo" ','<a class="logo ax-logo ax-logo--dark" ',1)
    s=s.replace('</style>',OB+'</style>',1)
    k=s.index('</section>',s.index('<section class="hero">'));s=s[:k].rstrip()+HORE+'\n'+s[k:]
    f.write_text(s,encoding='utf-8')
OB='''/* ÚDOLIE */
:root{--l0:#26395a;--l1:#4c6383;--l2:#8ba1b6;--l3:#c3ced6;--l4:#eef0ec}:root[data-theme="dark"]{--l0:#22355a;--l1:#1c2c4b;--l2:#17243e;--l3:#121d33;--l4:#0d1626}
body{overflow-x:clip}.wrap{width:min(100% - 80px,1320px)}@media(max-width:760px){.wrap{width:calc(100% - 40px)}}
.top{position:relative;z-index:2;color:#f6eddd}.top .ax-logo{--logo-bg:#111b2f}.top .theme-toggle{background:rgba(246,237,221,.16);color:#f6eddd}.top-link{font-weight:400;font-size:16px}
.hero{position:relative;isolation:isolate;margin:-76px calc(50% - 50vw) 0;padding:130px max(40px,calc((100vw - 1320px)/2)) clamp(150px,18vw,280px)!important;background:#14203a;color:#f6eddd}
.hero::before{content:"";position:absolute;inset:0 0 auto;height:min(980px,100%);z-index:-2;background:linear-gradient(transparent 50%,#14203a 96%),linear-gradient(180deg,rgba(10,17,31,.72),transparent 22%),linear-gradient(90deg,rgba(10,17,31,.94),rgba(10,17,31,.84) 40%,rgba(10,17,31,var(--kraj,.35))),url(/img/udolie/sklad-den.webp) 50% 40%/cover no-repeat}
:root[data-theme="dark"] .hero::before{background-image:linear-gradient(transparent 50%,#14203a 96%),linear-gradient(180deg,rgba(10,17,31,.72),transparent 22%),linear-gradient(90deg,rgba(10,17,31,.94),rgba(10,17,31,.84) 40%,rgba(10,17,31,var(--kraj,.35))),url(/img/udolie/sklad-noc.webp)}
.vrs{position:absolute;left:0;right:0;bottom:-1px;width:100%;height:clamp(110px,14.5vw,236px);z-index:-1;display:block}
h1{font-size:clamp(34px,4.1vw,64px);letter-spacing:-.05em;line-height:1.02;max-width:18ch}h2,h3{letter-spacing:-.03em!important}
.eyebrow{background:none;color:#e2b56c;padding:0;font-size:18px;font-weight:400}.lede{color:#dfe7f1}.sub,.fact dd{color:#b4c1d3}.fact{border-top-color:rgba(226,181,108,.35)}
.decl{color:var(--ink);border:0}.decl h2{font-size:28px}.why{border:0}.why h2{font-size:clamp(33px,4.3vw,64px);letter-spacing:-.04em!important;line-height:1.04;margin-bottom:58px}
.why-grid{gap:0}.why-grid>*{position:relative;border-top:2px solid #a5783a;padding:28px 36px 0 0}.why-grid>*::before{content:"";position:absolute;left:0;top:-10px;width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff0cf,#e2b56c 48%,#a5783a)}.why-grid h3{font-size:21px}
.btn:hover{background:#f6cf8f;transform:none;box-shadow:none}.btn{box-shadow:none}.more{border:0}.more a{background:var(--btn);color:var(--btn-ink)}
@media(max-width:959px){.hero{padding-top:110px!important}}@media(max-width:760px){.hero{padding-inline:20px!important;--kraj:.8}.why-grid{gap:34px}}
'''
if __name__=='__main__':
    obaly()
    fs=[x for x in subprocess.run(['git','ls-files','*.html'],cwd=R,capture_output=True,text=True).stdout.split() if x not in('index.html','en/index.html','de/index.html','obaly-check/index.html') and not x.startswith('demo-')]
    for p in fs:print(p,uprav(p))
    print(len(HORE),len(DOLE))
