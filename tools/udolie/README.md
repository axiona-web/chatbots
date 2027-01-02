# Vzhľad „Údolie“ (od 2. 1. 2027)

| Čo | Kde sa mení | Ako sa zostaví |
|---|---|---|
| Texty úvodnej stránky SK / EN / DE | `tools/udolie/texty.py` | `python3 tools/udolie/uvod.py` |
| Spoločný vzhľad (farby, písmo, hlavička, úvod, karty, pätička) | `tools/udolie/udolie.src.css` | `python3 tools/udolie/mkcss.py` → `/udolie.css` |
| Scéna, hlavička, budova a papierové vrstvy na podstránkach | `tools/udolie/aplikuj.py` | `python3 tools/udolie/aplikuj.py` (dá sa spustiť opakovane) |
| Štýl a správanie úvodnej stránky | `/uvod.css`, `/uvod.js` | priamo |
| Skúška na e-maile a prepočet hodín | `/citaj.js` (pravidlá SK, EN, DE), `/skuska.js` | priamo |

- Hlava, hlavička, pätička, časté otázky a údaje o firme na úvodnej stránke sa berú z commitu `3a99c69`.
- Po zmene textov: `python3 tools/i18n_check.py` a agent `prekladovy-korektor`.
- Po zmene CSS alebo JS zvýšiť verziu: `uvod.py 2027…` a `aplikuj.py 2027…` (parameter je nová verzia súborov).
- `?q=1` v adrese úvodnej stránky vypne prispôsobenie výkonu (pre testy). Bez grafickej karty sa namiesto scény ukážu dva obrázky.
- Návrat k pôvodnému vzhľadu: commit `3a99c69`.
- Logo je len v `/logo.css` a nemení sa.
