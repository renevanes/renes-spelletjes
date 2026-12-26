"""Bouwt de vier cijferpuzzels: Sommen invullen (si), Getallen wegstrepen (gw), Wolkenkrabbers (wo) en Vakjes kleuren (vk) -> games/<id>.json.
   python3 games/cijfer/build.py            schrijf de pakketten
   python3 games/cijfer/build.py install    zet ze ook in index.html (of INDEX=kopie.html), nieuw of over de vorige versie heen
Alles is gedeeld: core.js (puzzels maken, oplossen, hints), levels.js, pics.js (plaatjes vk), kit.js (scherm), kit.css. Dat deel reist mee met vk,
dat als laatste wordt geplaatst: een later spel komt hoger in index.html te staan, dus het gedeelde deel is er eerst."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); GAMES = os.path.dirname(HERE); sys.path.insert(0, GAMES)
rd = lambda f: open(os.path.join(HERE, f), encoding='utf-8').read()

SFX = {  # zachte sinustonen en gefilterde ruis; f = grondtoon van het spel
  'Pick': "[() => { const d = buf(.16); tone(d, 0, %(f)s * 1.5, %(f)s * 1.42, .012, .025, .2, .003); return d; }, .05, .16, 2]",
  'Put': "[() => { const d = buf(.4); tone(d, 0, %(f)s / 2, %(f)s / 2.6, .03, .06, .42, .003, .3); bell(d, .015, %(f)s * 2, .1, .16); wash(d, 0, .08, 900, 450, .08, .004, .025, 1, 'lp'); return d; }, .08, .27, 3]",
  'Note': "[() => { const d = buf(.2); wash(d, 0, .1, 1600, 2200, .2, .012, .03, 1.6, 'bp'); tone(d, 0, %(f)s, %(f)s * .95, .01, .025, .1, .003); return d; }, .05, .17, 3]",
  'Line': "[() => { const d = buf(.9); [[0, 2], [.08, 2.5], [.16, 3]].forEach(([t, m]) => bell(d, t, %(f)s * m, .16, .32)); return d; }, .22, .27, 1]",
  'No': "[() => { const d = buf(.4); tone(d, 0, 294, 262, .05, .06, .32, .005, .25); tone(d, .1, 233, 208, .05, .07, .26, .005, .25); return d; }, .06, .22, 1]",
  'Hint': "[() => { const d = buf(1.1); [[0, 1.5], [.1, 2], [.2, 2.25]].forEach(([t, m]) => bell(d, t, %(f)s * m, .17, .4)); return d; }, .3, .25, 1]",
  'Win': "[() => { const d = buf(2.8); [1, 1.25, 1.5, 2, 2.5, 3].forEach((m, i) => bell(d, i * .1, %(f)s * m, .2, .75)); [.5, .75, 1].forEach(m => tone(d, .6, %(f)s * m, %(f)s * m, 0, 1, .09, .06, .3)); return d; }, .45, .42, 1]",
}
# rustige puzzelmuziek; elk spel heeft eigen akkoorden, tempo en instrument
def track(i, name, bpm, seed, key, ch, scale, lead, beat):
    lead = {'marimba': "a.marimba(a.at(n.b, n.s), n.m, .2, n.m % 2 ? .25 : -.25)", 'bell': "a.bell(a.at(n.b, n.s), n.m, .13, n.m % 2 ? .3 : -.3, 1.8, '" + i + "b')",
            'pluck': "a.pluck(a.at(n.b, n.s), n.m, a.st * 3, .16, n.m % 2 ? .25 : -.25)", 'rhodes': "a.rhodes(a.at(n.b, n.s), n.m, a.st * 4, .15, n.m % 2 ? .25 : -.25)"}[lead]
    beat = {'zacht': "a.shaker(a.at(b, 4), .07, .3); a.shaker(a.at(b, 12), .07, .3);", 'tik': "[4, 12].forEach(s => a.rim(a.at(b, s), .12)); for (let s = 2; s < 16; s += 4) a.shaker(a.at(b, s), .07, .3);",
            'stap': "a.kick(a.at(b), .22); a.kick(a.at(b, 8), .16); [4, 12].forEach(s => a.shaker(a.at(b, s), .1, .3));"}[beat]
    return f'''    // {name}: calm thinking music (original)
    {i}: {{ bpm: {bpm}, bars: 8, seed: {seed}, swing: .1, rev: 2.6, revAmt: .34, fn(a) {{
      const K = {key}, ch = {json.dumps(ch).replace('"', "'")};
      ch.forEach(([r, q], b) => {{
        const cm = a.chord(K + 12 + r, q, 62); a.bass(a.at(b), K - 12 + r, a.beat * 1.8, .4, 'sub'); a.bass(a.at(b, 10), K - 5 + r, a.beat, .26, 'sub'); if (b % 2 === 0) a.pad(a.at(b), cm, a.bar * 2, .3, {{ cut: 850, vol: .065, a: 1, r: 1.5 }});
        [0, 3, 6, 10].forEach((s, k) => a.rhodes(a.at(b, s), cm[(k + b) % cm.length], a.st * 3, .07, k % 2 ? .3 : -.3)); {beat}
      }});
      melody(a, {{ chords: ch, root: K + 12, scale: '{scale}', lo: 67, hi: 83, rhythm: 'sparse', rest: .26 }}).forEach(n => {lead});
    }} }},'''

ICON_TILE = lambda x, y, s, fill='#f8f9fd', r=20: f'<rect x="{x}" y="{y}" width="{s}" height="{s}" rx="{r}" fill="{fill}"/>'
NUM = lambda x, y, t, col, size=74, w=800: f'<text x="{x}" y="{y}" font-family="system-ui,Roboto,sans-serif" font-size="{size}" font-weight="{w}" text-anchor="middle" fill="{col}">{t}</text>'
def icon(i):
    if i == 'si':
        b = ''.join(ICON_TILE(64 + x * 98, 64 + y * 98, 88, '#cfe2ff' if (x, y) in ((0, 0), (1, 1)) else '#f8f9fd') for y in range(3) for x in range(3))
        b += NUM(108, 134, 4, '#1c2f57') + NUM(206, 134, 1, '#2f6fd0') + NUM(304, 134, 7, '#2f6fd0') + NUM(108, 232, 2, '#2f6fd0') + NUM(206, 232, 5, '#1c2f57') + NUM(108, 330, 6, '#2f6fd0') + NUM(206, 330, 8, '#2f6fd0')
        b += NUM(410, 132, 12, '#fff', 62) + NUM(410, 230, 10, '#fff', 62) + NUM(108, 432, 12, '#fff', 62) + NUM(206, 432, 14, '#fff', 62) + '<path d="M392 306h38M411 287v38M285 412h38M285 428h38" stroke="#a9cdfb" stroke-width="11" stroke-linecap="round"/>'
        return b
    if i == 'gw':
        cell = lambda x, y, n, off=0, ring=0: ICON_TILE(x, y, 118, '#ffffff' if not off else '#ffffff33', 26) + NUM(x + 59, y + 91, n, '#3a1c26' if not off else '#ffd9d2', 88) + (f'<path d="M{x + 20} {y + 98}L{x + 98} {y + 20}" stroke="#ffb9ad" stroke-width="13" stroke-linecap="round"/>' if off else '') + (f'<circle cx="{x + 59}" cy="{y + 59}" r="49" fill="none" stroke="#c94f5c" stroke-width="8"/>' if ring else '')
        return cell(66, 66, 5, 0, 1) + cell(196, 66, 3, 1) + cell(66, 196, 2, 1) + cell(196, 196, 7) + NUM(394, 152, 5, '#fff', 84) + NUM(394, 284, 7, '#fff', 84) + NUM(125, 420, 5, '#fff', 84) + NUM(255, 420, 7, '#fff', 84)
    if i == 'wo':
        t = lambda x, h, a, c: f'<path d="M{x} 412V{412 - h}q0-12 12-12h30V412z" fill="{a}"/><path d="M{x + 42} 412V{400 - h}h30q12 0 12 12V412z" fill="{c}"/>' + ''.join(f'<path d="M{x + 14} {y}h16M{x + 54} {y}h16" stroke="#ffe9a8" stroke-width="13"/>' for y in range(412 - h + 26, 396, 34))
        return '<circle cx="386" cy="118" r="44" fill="#f4f1ff"/><circle cx="368" cy="106" r="40" fill="#5d55a8"/><g filter="url(#sh)">' + t(74, 96, '#a49dee', '#8b83dc') + t(168, 196, '#c2bcff', '#a59eee') + t(262, 140, '#a49dee', '#8b83dc') + t(356, 230, '#c2bcff', '#a59eee') + '</g><path d="M44 414H468" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path d="M62 462q34-30 68 0-34 30-68 0z" fill="#fff"/><circle cx="96" cy="462" r="10" fill="#463f86"/><path d="M156 462h118M252 444l22 18-22 18" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>'
    heart = ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..']
    b = ''.join(ICON_TILE(150 + x * 62, 150 + y * 62, 57, '#ee6f7d' if heart[y][x] == 'X' else '#f6f8f1', 10) for y in range(5) for x in range(5))
    return b + ''.join(NUM(178 + x * 62, 126, n, '#fff', 50) for x, n in enumerate('24442')) + NUM(104, 196, '1 1', '#fff', 50) + ''.join(NUM(118, 196 + 62 * (y + 1), n, '#fff', 50) for y, n in enumerate('5531'))

GAMESET = {
 'si': dict(name='Sommen invullen', mod='SommenInvullen', emoji='➕', bg=['#6ea8f5', '#1f3f80'], bar='#2b5191', c=['#2f5a9f', '#152a50', '#e3eeff', '#c9ddfb', '#2a62bd'], accent='#b5d3ff', s1='#28497f', s2='#152a50',
   sub='Maak elke rij en kolom kloppend', hero='Vul cijfers in tot elke rij en kolom klopt', f=523.3, tr=('Rekenwonder', 'Zonder rekenmachine'),
   music=(88, 6101, 53, [[0, 'M7'], [9, 'm7'], [5, 'M7'], [7, '7'], [0, 'M7'], [4, 'm7'], [5, 'M7'], [7, '7']], 'major', 'marimba', 'tik')),
 'gw': dict(name='Getallen wegstrepen', mod='GetallenWegstrepen', emoji='✕', bg=['#f08a80', '#7a2a3e'], bar='#7c3644', c=['#8a3d4b', '#3b1b27', '#ffe9e4', '#ffd9d2', '#c2414f'], accent='#ffc4b9', s1='#6d303e', s2='#381a25',
   sub='Streep weg wat er te veel is', hero='Streep weg tot elke rij en kolom klopt', f=440, tr=('Opgeruimd', 'Zuivere rekening'),
   music=(94, 6202, 50, [[0, 'm7'], [5, 'm7'], [10, 'M'], [3, 'M7'], [8, 'M7'], [5, 'm7'], [7, 'm7'], [0, 'm7']], 'minor', 'pluck', 'stap')),
 'wo': dict(name='Wolkenkrabbers', mod='Wolkenkrabbers', emoji='🏙️', bg=['#8f86ea', '#2a2358'], bar='#463f86', c=['#514997', '#1f1b42', '#cbd6ff', '#d5d0ff', '#5a4fc0'], accent='#d3ccff', s1='#423b80', s2='#211d47',
   sub='Hoeveel torens zie je vanaf de rand?', hero='Zet de torens zo neer dat je er precies genoeg ziet', f=392, tr=('Eerste paal', 'Vrij uitzicht'),
   music=(80, 6303, 51, [[0, 'M7'], [2, 'm7'], [9, 'm7'], [5, 'M7'], [0, 'M7'], [7, 'm7'], [5, 'M7'], [5, 'M7']], 'major', 'rhodes', 'zacht')),
 'vk': dict(name='Vakjes kleuren', mod='VakjesKleuren', emoji='🎨', bg=['#8ccf7a', '#24583a'], bar='#356446', c=['#3b7048', '#182f20', '#dff0d3', '#dff0d3', '#2f7a43'], accent='#c4ecb2', s1='#315f3d', s2='#193122',
   sub='Kleur het verborgen plaatje', hero='Volg de cijfers en ontdek het plaatje', f=466.2, tr=('Eerste plaatje', 'Vaste hand'),
   music=(86, 6404, 55, [[0, 'M'], [5, 'M7'], [9, 'm7'], [7, '7'], [2, 'm7'], [5, 'M7'], [0, 'M'], [7, 's4']], 'major', 'bell', 'zacht')),
}
TOOLS = {'si': ('put', 'Cijfer', 'note', '✎ Potlood'), 'wo': ('put', 'Hoogte', 'note', '✎ Potlood'), 'gw': ('0', '✕ Wegstrepen', '1', '○ Houden'), 'vk': ('1', '■ Kleuren', '0', '✕ Kruisje')}
ADDED = '2026-12-26'

def package(i):
    g = GAMESET[i]; T = i.capitalize(); n = g['name']; m = g['mod']; rgb = ','.join(str(int(g['accent'][k:k + 2], 16)) for k in (1, 3, 5)); c = g['c']; a, b, d, e = TOOLS[i]
    js = f"/* ================ {n.upper()} (games/cijfer) ================ */\nconst {m} = CijferSpel('{i}', '{n}');\n$('#tile{T}').addEventListener('click', () => {m}.enter());\n"
    css = (f'/* ---------- {n} (games/cijfer) ---------- */\n#{i},.modal[id^="{i}"]{{--accent:{g["accent"]};--accent-rgb:{rgb};--c1:{c[0]};--c2:{c[1]};--c3:{c[2]};--c4:{c[3]};--c5:{c[4]}}}\n'
           f'.modal[id^="{i}"]{{--s1:{g["s1"]};--s2:{g["s2"]};--muted:color-mix(in srgb,{g["accent"]} 72%,#8a93a5)}}\n')
    if i == 'vk': js = rd('core.js') + rd('levels.js') + rd('pics.js') + rd('kit.js') + js; css = rd('kit.css') + css
    S = 'S.' + i; w = 'plaatjes' if i == 'vk' else 'puzzels'
    troph = [(g['emoji'], g['tr'][0], f'Los je eerste puzzel op in {n}', f'({S}.solved || 0) >= 1'), ('🧠', g['tr'][1], f'Los in {n} 10 puzzels op zonder hint', f'({S}.clean || 0) >= 10'),
             ('📅', 'Elke dag raak' if i != 'wo' else 'Dagelijkse bouw', f'Los 7 dagpuzzels op in {n}', f'({S}.dailyWon || 0) >= 7'), ('🏆', f'Meester van {n}', f'Los alle 60 {w} op in {n}', f'Object.keys({S}.done || {{}}).length >= 60')]
    return {
     'id': i, 'tile': T, 'mod': m, 'bar': g['bar'], 'statsKey': i + '.stats', 'music': i, 'css': css, 'js': js, 'track': track(i, n, *g['music']),
     'tileHtml': f'    <button class="tile" id="tile{T}">\n      <div class="art"><img class="tile-img" id="art{T}" alt=""></div>\n      <div>\n        <h2>{n}</h2>\n        <p>{g["sub"]}</p>\n      </div>\n      <span class="badge">Doorgaan</span>\n    </button>\n',
     'screenHtml': f'''<!-- ============ {n.upper()} ============ -->
<section id="{i}" class="screen cz">
  <div class="topbar">
    <button class="iconbtn" id="{i}Back" aria-label="Terug">‹</button>
    <div class="cz-head"><b id="{i}Title">{n}</b><small id="{i}Sub"></small></div>
    <span class="cz-pill" id="{i}Clock" aria-label="Tijd">0:00</span>
    <button class="iconbtn" id="{i}Hint" aria-label="Hint">💡</button>
    <button class="iconbtn" id="{i}Menu" aria-label="Menu">☰</button>
  </div>
  <div class="cz-main">
    <div class="cz-stage" id="{i}Stage"><div class="cz-box" id="{i}Box"></div></div>
    <div class="cz-side" id="{i}Side">
      <div class="cz-tools"><div class="cz-modes" role="group" aria-label="Wat een tik doet"><button data-m="{a}">{b}</button><button data-m="{d}">{e}</button></div><button class="cz-undo" id="{i}Undo" aria-label="Ongedaan maken">↶</button></div>
''' + (f'      <div class="cz-keys" id="{i}Keys"></div>\n' if i in ('si', 'wo') else '') + f'''    </div>
    <div class="cz-hint" id="{i}Hintbox" role="status"></div>
    <div class="cz-conf" id="{i}Conf"></div>
    <div class="cz-toast" id="{i}Toast" role="status"></div>
  </div>
</section>
''',
     'modalHtml': f'''<div class="modal czm" id="{i}StartModal">
  <div class="sheet">
    <div class="wz-hero"><img id="{i}HeroImg" alt=""><div><h3>{n}</h3><small>{g["hero"]}</small></div></div>
    <button id="{i}Cont" class="wz-cont" hidden></button>
    <div class="seg cz-lv" id="{i}Lv"></div>
    <div class="opt-label" id="{i}Lbl" style="margin-top:12px"></div>
    <div class="cz-levels" id="{i}Nos"></div>
    <button id="{i}Daily" class="wz-daily"></button>
    <button id="{i}Free" class="wz-daily"></button>
    <details class="wz-help"><summary>Hoe speel je?</summary><div class="cz-uitleg" data-cz="{i}" data-all="1"></div></details>
    <div id="{i}Opts"></div>
    <div class="stats" id="{i}Stats"></div>
    <div class="row sticky-actions"><button class="btn" id="{i}StartBack">Menu</button><button class="btn primary" id="{i}Go">Spelen ▶</button></div>
  </div>
</div>
<div class="modal center czm" id="{i}HelpModal">
  <div class="sheet">
    <h3>Zo werkt het</h3>
    <div class="cz-uitleg" data-cz="{i}"></div>
    <div class="row"><button class="btn primary" id="{i}HelpGo">Beginnen ▶</button></div>
  </div>
</div>
<div class="modal center czm" id="{i}PauseModal">
  <div class="sheet">
    <div class="pz-kop"><img data-gi="{i}" alt=""><div><h3>Pauze</h3><p id="{i}PInfo"></p></div></div>
    <div class="col">
      <button class="btn primary" id="{i}PResume">▶ Verder</button>
      <div class="row"><button class="btn" id="{i}PRestart">↻ Opnieuw</button><button class="btn" id="{i}PList">Puzzels</button><button class="btn" id="{i}PQuit">Stoppen</button></div>
      <details class="wz-help"><summary>Spelregels</summary><div class="cz-uitleg" data-cz="{i}" data-all="1"></div></details>
      <div id="{i}POpts"></div>
    </div>
  </div>
</div>
<div class="modal center czm" id="{i}EndModal">
  <div class="sheet">
    <div class="cz-pic" id="{i}EndPic" hidden></div>
    <h3 id="{i}EndTitle">Opgelost!</h3>
    <div class="cz-stars" id="{i}EndStars"></div>
    <p id="{i}EndText"></p>
    <div class="cz-endstats" id="{i}EndStats"></div>
    <div class="row"><button class="btn primary" id="{i}EndNext">Volgende ▶</button><button class="btn" id="{i}EndMenu">Puzzels</button></div>
  </div>
</div>
''',
     'gamesEntry': f"  {{ id: '{i}', label: '{n}', emoji: '{g['emoji']}', bg: {json.dumps(g['bg'])}, enter: () => {m}.enter(), tile: 'tile{T}', added: '{ADDED}' }},\n".replace('"', "'"),
     'statRow': f"['{i}', `${{{S}.solved || 0}} opgelost · ${{Object.keys({S}.done || {{}}).length}}/60 vaste {w} · ${{{S}.clean || 0}} zonder hint`]", 'wipe': [i + '.stats', i + '.save', i + '.settings'],
     'trophies': '\n'.join(f"    ['{i}{k + 1}', '{e}', '{t}', '{d}', S => {c}]," for k, (e, t, d, c) in enumerate(troph)),
     'sfx': {i + k: v.replace('%(f)s', str(g['f'])) for k, v in SFX.items()},
     'icon': f"{{ bg: {json.dumps(g['bg'])}, defs: '', body: '".replace('"', "'") + icon(i) + "' }",
    }

ORDER = ['gw', 'wo', 'si', 'vk']
if __name__ == '__main__':
    P = {i: package(i) for i in ORDER}; path = lambda i: os.path.join(GAMES, i + '.json')
    old = {i: json.load(open(path(i), encoding='utf-8')) for i in ORDER if os.path.exists(path(i))}
    if 'install' in sys.argv:
        import addgame, updategame
        there = 'id="tileVk"' in open(addgame.F, encoding='utf-8').read()
        for i in ORDER: updategame.update(old[i], P[i]) if there else addgame.add(P[i])
    for i in ORDER: json.dump(P[i], open(path(i), 'w', encoding='utf-8'), ensure_ascii=False); print(i, 'js', len(P[i]['js']) // 1024, 'KB')
