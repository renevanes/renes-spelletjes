"""Bouwt Plaats Delict (pd): games/pdsrc/ -> games/pd.js en games/pd.json.
   python3 games/pdbuild.py            schrijf het pakket
   python3 games/pdbuild.py install    zet het ook in index.html (of INDEX=kopie.html), nieuw of over de vorige versie heen
   data.js  locaties, zaken, voorwerpen, personages   } draaien ook in Node (pdsrc/load.mjs, games/pdcore.test.mjs)
   core.js  puzzels maken, oplossen en uitleggen      }
   cases.json  zaden van de 80 vaste zaken (node games/pdgen.mjs; opnieuw draaien als data.js of core.js andere puzzels geeft)
   art.js  tekeningen · ui.js  scherm · screen.html, modals.html, style.css"""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE)
src = lambda f: open('pdsrc/' + f, encoding='utf-8').read()
js = ('''/* ================ PLAATS DELICT (games/pdsrc, gebouwd door games/pdbuild.py) ================
   Moordmysteries op een plattegrond: één persoon per rij en kolom, aanwijzingen over ruimtes en voorwerpen, en de dader is wie
   alleen met het slachtoffer was. 80 vaste zaken, een zaak van de dag en losse zaken; alles is zonder gokken op te lossen. */
const PlaatsDelict = (() => {
  const CASES = ''' + src('cases.json').strip() + ';\n' + src('data.js') + src('core.js') + src('art.js') + src('ui.js') + '''})();
$('#tilePd').addEventListener('click', () => PlaatsDelict.enter());
''')
open('pd.js', 'w', encoding='utf-8').write(js)

# ---------- pictogram (512x512): een plattegrond met drie ruimtes, een krijtomtrek en een vergrootglas ----------
icon_body = (
    '<ellipse cx="256" cy="462" rx="190" ry="22" fill="#000" opacity=".22"/><g transform="rotate(-5 256 256)"><g filter="url(#sh)"><rect x="70" y="70" width="372" height="372" rx="34" fill="#2b2536"/></g>'
    '<path d="M100 84h150v172H84V100a16 16 0 0 1 16-16z" fill="url(#pdA)"/><path d="M262 84h150a16 16 0 0 1 16 16v156H262z" fill="url(#pdB)"/><path d="M84 268h344v144a16 16 0 0 1-16 16H100a16 16 0 0 1-16-16z" fill="url(#pdC)"/>'
    '<path d="M167 84v172M84 170h166M345 84v172M262 170h166M170 268v160M256 268v160M342 268v160M84 348h344" stroke="#2b2536" stroke-opacity=".22" stroke-width="5"/>'
    '<g stroke="#2b2536" stroke-width="7" stroke-linejoin="round"><path d="M300 160V112M374 160V112" stroke="#6d4322" stroke-width="9"/><rect x="282" y="104" width="112" height="34" rx="9" fill="#e3ae78"/>'
    '<path d="M108 236c-6-44 10-58 24-58s30 14 24 58z" fill="#6fb35c"/><path d="M112 226h40l-6 26h-28z" fill="#e58a55"/></g>'
    '<g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="20 13"><circle cx="146" cy="318" r="23"/><path d="M168 338l40-14 34-26M176 350l56 0 40 46M182 330l66 18 62-22M160 344l24 26-16 42"/></g></g>'
    '<g transform="translate(352 330) rotate(-40)" filter="url(#sh2)"><rect x="-18" y="84" width="36" height="112" rx="16" fill="url(#pdD)"/><circle r="92" fill="#fff" fill-opacity=".3"/>'
    '<circle cy="2" r="60" fill="#fbd9c0"/><g transform="rotate(40)"><path d="M-46 -16C-42 -74 42 -74 46 -16z" fill="#5a3a6e"/><rect x="-66" y="-24" width="132" height="17" rx="8" fill="#43284f"/><path d="M-43 -30h86" stroke="#e6b8d8" stroke-width="9"/><circle cx="-19" cy="12" r="7" fill="#2b2536"/><circle cx="19" cy="12" r="7" fill="#2b2536"/><path d="M0 32c-9-9-26-3-29 7 11 4 23 3 29-3 6 6 18 7 29 3-3-10-20-16-29-7z" fill="#43284f"/></g>'
    '<circle r="92" fill="none" stroke="url(#pdE)" stroke-width="22"/><path d="M-58 -34A68 68 0 0 1 -12 -66" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".85"/></g>')
icon = ("{ bg: ['#b98ad0', '#372a5c'], defs: lg('pdA', '#c4e39a', '#94c26e') + lg('pdB', '#f0d3a6', '#d8a877') + lg('pdC', '#9db4e0', '#7189c4') + lg('pdD', '#8a5a30', '#4a2c16', 1, 0) + lg('pdE', '#f6d9ec', '#a86fa0', 1, 1),\n"
        "      body: '" + icon_body + "' }")

# ---------- geluid: zachte sinustonen en gefilterde ruis ----------
sfx = {
  'pdPick': "[() => { const d = buf(.2); tone(d, 0, 700, 660, .012, .03, .26, .003); return d; }, .08, .18, 2]",
  'pdPut': "[() => { const d = buf(.4); tone(d, 0, 230, 150, .03, .06, .5, .003, .3); bell(d, .02, 880, .09, .16); wash(d, 0, .1, 900, 450, .1, .004, .03, 1, 'lp'); return d; }, .08, .28, 2]",
  'pdNote': "[() => { const d = buf(.2); wash(d, 0, .1, 1700, 2300, .22, .012, .03, 1.6, 'bp'); tone(d, 0, 520, 500, .01, .025, .1, .003); return d; }, .05, .18, 3]",
  'pdNo': "[() => { const d = buf(.4); tone(d, 0, 294, 262, .05, .06, .34, .005, .25); tone(d, .1, 233, 208, .05, .07, .28, .005, .25); return d; }, .06, .22, 1]",
  'pdHint': "[() => { const d = buf(1.1); [[0, 784], [.1, 932.3], [.2, 1174.7]].forEach(([t, f]) => bell(d, t, f, .17, .4)); return d; }, .3, .26, 1]",
  'pdFull': "[() => { const d = buf(1.8); [[0, 293.7], [.18, 349.2], [.36, 440], [.54, 554.4]].forEach(([t, f]) => { bell(d, t, f * 2, .15, .5); tone(d, t, f, f, .05, .22, .16, .01, .3); }); return d; }, .35, .32, 1]",
  'pdWin': "[() => { const d = buf(3); tone(d, 0, 98, 73, .1, .3, .5, .006, .4); [587.3, 740, 880, 1174.7, 1480].forEach((f, i) => bell(d, .22 + i * .11, f, .21, .8)); [293.7, 370, 440].forEach(f => tone(d, .75, f, f, 0, 1, .09, .06, .3)); return d; }, .45, .42, 1]",
}
track = '''    // Plaats Delict: a sneaking tune at night (walking bass, brushed shaker, off-beat rhodes, a curious marimba line; original)
    pd: { bpm: 92, bars: 8, seed: 1887, swing: .18, rev: 2.3, revAmt: .3, fn(a) {
      const K = 50, ch = [[0, 'm7'], [0, 'm7'], [5, 'm7'], [0, 'm7'], [8, 'M7'], [5, 'm7'], [7, '7'], [0, 'm7']];
      ch.forEach(([r, q], b) => {
        const cm = a.chord(K + 12 + r, q, 62), nx = ch[(b + 1) % 8][0], rt = K - 12 + r;
        [rt, rt + 3 + (q === 'M7' || q === '7' ? 1 : 0), rt + 7, K - 12 + nx + (nx >= r ? -1 : 1)].forEach((m, k) => a.bass(a.at(b, k * 4), m, a.beat * .85, k ? .34 : .42, 'synth'));
        [6, 14].forEach((s, k) => cm.forEach(m => a.rhodes(a.at(b, s), m, a.st * 2, .055, k ? .2 : -.2)));
        [4, 12].forEach(s => a.rim(a.at(b, s), .14)); for (let s = 0; s < 16; s += 4) { a.shaker(a.at(b, s), .1, .3); a.shaker(a.at(b, s + 2), .05, .3); }
        if (b % 2 === 0) a.pad(a.at(b), cm, a.bar * 2, .26, { cut: 800, vol: .06, a: 1, r: 1.4 });
      });
      melody(a, { chords: ch, root: K + 12, scale: 'harm', lo: 65, hi: 81, rhythm: 'sparse', rest: .24 }).forEach(n => a.marimba(a.at(n.b, n.s), n.m, .2, n.m % 2 ? .25 : -.25));
    } },'''
g = {
 'id': 'pd', 'tile': 'Pd', 'mod': 'PlaatsDelict', 'bar': '#4a3b69', 'statsKey': 'pd.stats', 'music': 'pd',
 'tileHtml': '''    <button class="tile" id="tilePd">
      <div class="art"><img class="tile-img" id="artPd" alt=""></div>
      <div>
        <h2>Plaats Delict</h2>
        <p>Zet iedereen op zijn plek en ontmasker de dader</p>
      </div>
      <span class="badge">Doorgaan</span>
    </button>
''',
 'screenHtml': src('screen.html'), 'modalHtml': src('modals.html'), 'css': src('style.css'), 'js': js,
 'gamesEntry': "  { id: 'pd', label: 'Plaats Delict', emoji: '🕵️', bg: ['#b98ad0', '#372a5c'], enter: () => PlaatsDelict.enter(), tile: 'tilePd', added: '2026-12-26' },\n",
 'statRow': "['pd', `${S.pd.solved || 0} zaken opgelost · ${Object.keys(S.pd.cases || {}).length}/80 vaste zaken · ${S.pd.clean || 0} zonder hulp`]",
 'wipe': ['pd.stats', 'pd.save', 'pd.settings'],
 'trophies': ("    ['pd1', '🕵️', 'Speurneus', 'Los je eerste zaak op in Plaats Delict', S => (S.pd.solved || 0) >= 1],\n"
              "    ['pd2', '🔍', 'Scherpe blik', 'Los in Plaats Delict 10 zaken op zonder hulp', S => (S.pd.clean || 0) >= 10],\n"
              "    ['pd3', '🌍', 'Overal geweest', 'Los in Plaats Delict op elke locatie een zaak op', S => new Set(Object.keys(S.pd.cases || {}).map(k => k.split('-')[0])).size >= 8],\n"
              "    ['pd4', '🧠', 'Meesterbrein', 'Los een Expert-zaak op in Plaats Delict', S => (S.pd.expert || 0) >= 1],\n"
              "    ['pd5', '📅', 'Vaste dienst', 'Los 7 dagzaken op in Plaats Delict', S => (S.pd.dailyWon || 0) >= 7],\n"
              "    ['pd6', '🏆', 'Hoofdinspecteur', 'Los alle 80 vaste zaken op in Plaats Delict', S => Object.keys(S.pd.cases || {}).length >= 80],"),
 'track': track, 'sfx': sfx, 'icon': icon,
}
old = json.load(open('pd.json', encoding='utf-8')) if os.path.exists('pd.json') else None
json.dump(g, open('pd.json', 'w', encoding='utf-8'), ensure_ascii=False)
print('js', len(js) // 1024, 'KB')
if 'install' in sys.argv:
    import addgame, updategame
    if 'id="tilePd"' in open(addgame.F, encoding='utf-8').read(): updategame.update(old, g)
    else: addgame.add(g)
