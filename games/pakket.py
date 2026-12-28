#!/usr/bin/env python3
"""Spellen bouwen, in de app zetten en controleren.

    python3 games/pakket.py check [id ...]     kloppen de bronnen, games/<id>.json en index.html met elkaar? (ook in de Checks op GitHub)
    python3 games/pakket.py install <id ...>   bouw het spel en zet het in index.html: nieuw, of over de vorige versie heen

De bron van een spel is games/<id>build.py met games/<id>src/ (en games/arcade/, games/cijfer/ voor de spellen die samen één bouwer hebben).
Een bouwer schrijft zijn pakket naar build/pakketten/<id>.json. games/<id>.json is het pakket zoals het nu in index.html staat; dat wordt
alleen door `install` geschreven, want daaraan herkent de volgende `install` welke stukken vervangen moeten worden.
Wijzig je een spel rechtstreeks in index.html, dan faalt `check`: zet de wijziging ook in de bron. Met INDEX=kopie.html werk je op een kopie
(games/<id>.json blijft dan zoals het is).
"""
import glob, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

GAMES = os.path.dirname(os.path.abspath(__file__))
UIT = os.path.join(GAMES, '..', 'build', 'pakketten')
SAMEN = {'arcade/build.py': ['sw', 'bk', 'pn'], 'cijfer/build.py': ['gw', 'wo', 'si', 'vk']}   # in de volgorde van toevoegen
VAST = {'id', 'tile', 'mod', 'bar', 'statsKey', 'music', 'wipe'}   # kenmerken die bij een update nooit veranderen


def schrijf(g):
    """Voor de bouwers: bewaar het gebouwde pakket."""
    os.makedirs(UIT, exist_ok=True)
    with open(os.path.join(UIT, g['id'] + '.json'), 'w', encoding='utf-8') as f:
        json.dump(g, f, ensure_ascii=False)
    print(g['id'], 'gebouwd, js', len(g['js']) // 1024, 'KB')


def geinstalleerd(i):
    """Het pakket zoals het in index.html staat, of None voor een nieuw spel."""
    p = os.path.join(GAMES, i + '.json')
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else None


def bouwers():
    los = {os.path.basename(p)[:2]: os.path.basename(p) for p in glob.glob(os.path.join(GAMES, '??build.py'))}
    return {**los, **{i: b for b, ids in SAMEN.items() for i in ids}}


def bouw(ids):
    alle = bouwers()
    onbekend = [i for i in ids if i not in alle]
    if onbekend:
        sys.exit('geen bouwer voor: ' + ' '.join(onbekend) + ' (spellen zonder bouwer staan alleen in index.html)')

    def draai(b):
        r = subprocess.run([sys.executable, os.path.join(GAMES, b)], capture_output=True, text=True)
        return b, r.returncode, r.stdout + r.stderr
    with ThreadPoolExecutor(os.cpu_count()) as pool:
        for b, code, uit in pool.map(draai, sorted({alle[i] for i in ids})):
            if code:
                sys.exit(f'{b} mislukt:\n{uit}')
    return {i: json.load(open(os.path.join(UIT, i + '.json'), encoding='utf-8')) for i in ids}


def werk_bij(s, old, new):
    """Vervang in de tekst s elk veranderd stuk van het oude pakket; elk stuk moet er precies één keer in staan."""
    def rep(a, b, wat):
        nonlocal s
        if a == b:
            return
        n = s.count(a)
        if n != 1:
            sys.exit(f"{new['id']}: {wat} staat {n}x in index.html (verwacht: 1x): {a[:80]!r}")
        s = s.replace(a, b)

    for k in sorted(set(old) | set(new)):
        if k in VAST:
            if old.get(k) != new.get(k):
                sys.exit(f"{new['id']}: het kenmerk {k} is veranderd; dat kan niet met een update")
        elif k == 'sfx':
            for naam in old[k].keys() - new[k].keys():
                rep('    %s: %s,\n' % (naam, old[k][naam]), '', 'geluid ' + naam)
            for naam, code in new[k].items():
                if naam in old[k]:
                    rep('    %s: %s,\n' % (naam, old[k][naam]), '    %s: %s,\n' % (naam, code), 'geluid ' + naam)
                else:
                    rep('    // airhockey\n', '    %s: %s,\n    // airhockey\n' % (naam, code), 'nieuw geluid ' + naam)
        elif k not in old or k not in new:
            sys.exit(f"{new['id']}: het stuk {k} is nieuw of weg; pas index.html en games/{new['id']}.json hiervoor met de hand aan")
        else:
            rep(old[k], new[k], k)
    return s


def install(ids):
    import addgame
    for i, g in bouw(ids).items():
        old = geinstalleerd(i)
        if old is None:
            addgame.add(g)
        else:
            with open(addgame.F, encoding='utf-8') as f:
                s = f.read()
            nieuw = werk_bij(s, old, g)
            if nieuw != s:
                with open(addgame.F, 'w', encoding='utf-8') as f:
                    f.write(nieuw)
            print(i, 'bijgewerkt' if nieuw != s else 'was al gelijk')
        if 'INDEX' not in os.environ:
            with open(os.path.join(GAMES, i + '.json'), 'w', encoding='utf-8') as f:
                json.dump(g, f, ensure_ascii=False)


def check(ids):
    import addgame
    with open(addgame.F, encoding='utf-8') as f:
        s = f.read()
    fout = []
    for i, g in bouw(ids or sorted(bouwers())).items():
        old = geinstalleerd(i) or {}
        anders = [k for k in sorted(set(g) | set(old)) if g.get(k) != old.get(k)]
        if anders:
            fout.append(f'{i}: de bron wijkt af van games/{i}.json ({", ".join(anders)}); draai: python3 games/pakket.py install {i}')
        stukken = [(k, v) for k, v in old.items() if k not in VAST and k != 'sfx'] + [('geluid ' + n, '    %s: %s,\n' % (n, c)) for n, c in old.get('sfx', {}).items()]
        fout += [f'{i}: {k} staat {s.count(v)}x in index.html (verwacht: 1x); is het spel daar rechtstreeks gewijzigd? Zet dat in de bron'
                 for k, v in stukken if s.count(v) != 1]
    print('\n'.join(fout) or 'Alle spelbronnen zijn gelijk aan index.html')
    return 1 if fout else 0


if __name__ == '__main__':
    opdracht, ids = (sys.argv[1] if len(sys.argv) > 1 else ''), sys.argv[2:]
    if opdracht == 'check':
        sys.exit(check(ids))
    elif opdracht == 'install' and ids:
        install(ids)
    else:
        sys.exit(__doc__)
