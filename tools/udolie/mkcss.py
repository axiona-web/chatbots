# Zostaví /udolie.css (spoločný vzhľad všetkých stránok) z udolie.src.css, písma a zoznamu scén
import pathlib
LAT='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
EXT='U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
ff=''.join('@font-face{font-family:"%s";font-style:normal;font-weight:100 900;font-display:swap;src:url(/fonts/geologica-%s.woff2) format("woff2");unicode-range:%s}\n'%(n,p,r) for n in ('Geologica','Onest','DM Sans','Playfair Display') for p,r in (('latin-ext',EXT),('latin',LAT)))
SC=['kancelaria','sklad','hala','obchod','dom','stodola','uzol','udolie','dvojica','namestie']
sc=''.join('.uv-%s{--d:url(/img/udolie/%s-den.webp);--n:url(/img/udolie/%s-noc.webp);--dm:url(/img/udolie/%s-den-m.webp);--nm:url(/img/udolie/%s-noc-m.webp)}\n'%((s,)*5) for s in SC)
css=open(pathlib.Path(__file__).parent/'udolie.src.css',encoding='utf-8').read().replace('/*PISMA*/',ff).replace('/*SCENY*/',sc)
open(pathlib.Path(__file__).resolve().parents[2]/'udolie.css','w',encoding='utf-8').write(css);print(len(css))
