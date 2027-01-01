#!/usr/bin/env python3
"""Maakt van tekeningen.py het lettertype 'Games Iconen' en de svg-pictogrammen, en zet ze in index.html.

    pip install fonttools brotli skia-pathops
    python3 tools/iconen/maak.py          (na een wijziging in tekeningen.py)

Het lettertype staat vooraan in font-family. Daardoor krijgt elk emoji of teken dat hier getekend is overal onze eigen tekening,
ook in tekst op een canvas. Een nieuw teken: voeg het toe aan TEKENS. Wat niet getekend is, komt uit het lettertype van de telefoon.
"""
import base64, html, io, json, math, os, re, sys
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
import pathops
from tekeningen import NAMEN, TEKENS, VLAGGEN, SMAL, BALK

HIER = os.path.dirname(os.path.abspath(__file__))
INDEX = os.environ.get('INDEX') or os.path.join(HIER, '../../app/src/main/assets/index.html')
ZACHT, VLAK, ROND = .4, .45, .7   # dekking van z en t, afronding van dichte paden
n = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')

def vorm(s):
    """'o x y r', 'e x y rx ry', 'r x y b h straal' of een svg-pad -> (svg-pad, is eigen vorm)"""
    d = s.split()
    if d[0] in 'oe' and len(d[0]) == 1:
        x, y, a = map(float, d[1:4]); b = float(d[4]) if d[0] == 'e' else a
        return f'M{n(x - a)} {n(y)}a{n(a)} {n(b)} 0 1 1 {n(2 * a)} 0a{n(a)} {n(b)} 0 1 1 {n(-2 * a)} 0z', True
    if d[0] == 'r':
        x, y, w, h, r = map(float, d[1:6]); r = min(r, w / 2, h / 2)
        if not r: return f'M{n(x)} {n(y)}h{n(w)}v{n(h)}h{n(-w)}z', True
        c = lambda a, b: f'a{n(r)} {n(r)} 0 0 1 {n(a)} {n(b)}'
        return f'M{n(x + r)} {n(y)}h{n(w - 2 * r)}{c(r, r)}v{n(h - 2 * r)}{c(-r, r)}h{n(2 * r - w)}{c(-r, -r)}v{n(2 * r - h)}{c(r, -r)}z', True
    return s, False

def pad(d, lijn=0, rond=0):
    p = pathops.Path(); parse_path(d, p.getPen(glyphSet=None))
    if lijn: p.stroke(lijn, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    elif rond:
        q = pathops.Path(p); q.stroke(rond, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
        q.convertConicsToQuads(.02); p.convertConicsToQuads(.02); p = pathops.op(p, q, pathops.PathOp.UNION)
    p.convertConicsToQuads(.02); p.simplify(fix_winding=True); return p

def lagen(tekening):
    """-> [(pathops.Path, kleur of None, dekking)]"""
    uit = []
    for laag in tekening.split('|'):
        m = re.match(r'(kl|[stlzk])([\d.]*)(#[0-9a-f]{6})?(?:\*([\d.]+))? ?(.*)$', laag.strip(), re.S)
        if not m: raise SystemExit(f'Onleesbare laag: {laag!r}')
        soort, dik, kleur, schaal, rest = m.groups()
        p = pathops.Path()
        for s in rest.split(';'):
            d, eigen = vorm(s.strip())
            q = pad(d, lijn=float(dik or (1.7 if soort != 'kl' else 2))) if soort in ('l', 'z', 'kl') else pad(d, rond=0 if eigen or soort == 'k' else ROND)
            p = pathops.op(p, q, pathops.PathOp.UNION)
        if schaal:
            f = float(schaal); q = pathops.Path(); p.draw(TransformPen(q.getPen(glyphSet=None), (f, 0, 0, f, 12 - 12 * f, 12 - 12 * f))); p = q
        if soort[0] == 'k':
            v, k, a = uit[-1]; uit[-1] = (pathops.op(v, p, pathops.PathOp.DIFFERENCE), k, a)
        else: uit.append((p, kleur, {'z': ZACHT, 't': VLAK}.get(soort, 1)))
    return uit

def svgpad(p):
    pen = SVGPathPen(None, ntos=n); p.draw(pen); return pen.getCommands()

def svg(tekening):
    d = ''.join(f'<path d="{svgpad(p)}" fill="{k or "currentColor"}"' + (f' opacity="{a}"' if a < 1 else '') + '/>' for p, k, a in lagen(tekening))
    return d

def lettertype():
    glyfs, breed, kaart, kleur, palet = {}, {}, {}, {}, []
    leeg = lambda: TTGlyphPen(None).glyph()
    glyfs['.notdef'], breed['.notdef'] = leeg(), 1000
    al, samen = {}, []
    letters = sorted({c for v in VLAGGEN for c in v})
    for c in letters: glyfs[f'v{ord(c):X}'], breed[f'v{ord(c):X}'], kaart[ord(c)] = leeg(), 600, f'v{ord(c):X}'
    for teken, tek in [*TEKENS.items(), *VLAGGEN.items()]:
        smal, balk = teken in SMAL, teken == BALK
        soort = (tek, smal, balk)
        naam = al.get(soort) or f'i{len(al)}'
        if len(teken) == 1: kaart[ord(teken)] = naam
        else: samen.append((teken, naam))
        if soort in al: continue
        al[soort] = naam
        w = 460 if balk else 940 if smal else 1180
        s = (860 if smal else 1060) / 24
        midden = 350
        verf = []
        for i, (p, k, a) in enumerate(lagen(tek)):
            g = f'{naam}_{i}'; pen = TTGlyphPen(None)
            p.draw(TransformPen(Cu2QuPen(pen, 1.2, reverse_direction=False), (s, 0, 0, -s, w / 2 - 12 * s, midden + 12 * s)))
            glyfs[g] = pen.glyph(); breed[g] = w
            # Alle vormen hebben een effen kleur. COLR v0 bewaart alle lagen ook op iOS
            # zonder COLR v1. De dekking hoort bij de paletkleur, 0xFFFF volgt de tekstkleur.
            if k and (k, a) not in palet: palet.append((k, a))
            verf.append((g, palet.index((k, a)) if k else 0xFFFF))
        glyfs[naam] = glyfs[f'{naam}_0']; breed[naam] = w
        kleur[naam] = verf
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(list(glyfs)); fb.setupCharacterMap(kaart); fb.setupGlyf(glyfs)
    fb.setupHorizontalMetrics({g: (breed[g], getattr(glyfs[g], 'xMin', 0) or 0) for g in glyfs})
    fb.setupHorizontalHeader(ascent=930, descent=-240)
    fb.setupNameTable({'familyName': 'Games Iconen', 'styleName': 'Regular'})
    fb.setupOS2(sTypoAscender=930, sTypoDescender=-240, sTypoLineGap=0, usWinAscent=930, usWinDescent=240); fb.setupPost(keepGlyphNames=False)
    addOpenTypeFeaturesFromString(fb.font, 'feature ccmp {' + ''.join(f"sub {' '.join(f'v{ord(c):X}' for c in t)} by {g};" for t, g in samen) + '} ccmp;')
    fb.setupCOLR(kleur, version=0)
    fb.setupCPAL([[tuple(int(k[i:i + 2], 16) / 255 for i in (1, 3, 5)) + (a,) for k, a in palet]])
    fb.font['head'].created = fb.font['head'].modified = 3900000000; fb.font.recalcTimestamp = False
    b = io.BytesIO(); fb.font.flavor = 'woff2'; fb.save(b)
    return b.getvalue(), len(al)

def vervang(s, van, tot, nieuw):
    if s.count(van) != 1 or s.count(tot) != 1: raise SystemExit(f'Merkteken niet (of vaker) gevonden: {van}')
    a = s.index(van) + len(van); return s[:a] + nieuw + s[s.index(tot):]

if __name__ == '__main__':
    font, aantal = lettertype()
    bereik = ','.join(f'U+{ord(c):X}' for c in sorted({*TEKENS, *''.join(VLAGGEN)}))
    css = f'''\n@font-face{{font-family:"Games Iconen";src:url(data:font/woff2;base64,{base64.b64encode(font).decode()}) format("woff2");font-weight:100 900;font-display:block;unicode-range:{bereik}}}\n'''
    js = '\n' + ''.join(f'    {k}: {json.dumps(svg(v))},\n' for k, v in NAMEN.items()) + '    '
    with open(INDEX, encoding='utf8') as f: s = f.read()
    s = vervang(s, '/*ICONEN: tools/iconen/maak.py*/', '/*/ICONEN*/', css)
    s = vervang(s, '/*GLYPHS: tools/iconen/maak.py*/', '/*/GLYPHS*/', js)
    with open(INDEX, 'w', encoding='utf8') as f: f.write(s)
    print(f'{aantal} tekeningen voor {len(TEKENS)} tekens, lettertype {len(font) / 1024:.1f} kB, svg {len(js) / 1024:.1f} kB')
