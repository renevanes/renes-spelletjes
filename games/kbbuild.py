#!/usr/bin/env python3
"""Builds the package of De Drie Kabouters (kb) from kbsrc/. Install with: python3 games/pakket.py install kb

  core.js  art.js  draw.js  ui.js                   module body (inside the IIFE)
  levels.py                                         level maps + legend (validated here)
  style.css  screen.html  modals.html  sfx.js  icon.js
"""
import json, os, re, importlib.util
import pakket
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kbsrc')
rd = lambda f: open(os.path.join(HERE, f), encoding='utf-8').read()

def load_levels():
    spec = importlib.util.spec_from_file_location('kblevels', os.path.join(HERE, 'levels.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m.LEVELS

BASE = set('.#X=H%&^~I<>$EMO123C*')
def validate(levels):
    for i, L in enumerate(levels):
        m, o = L['m'], L.get('o', {})
        w = len(m[0])
        for r, row in enumerate(m):
            assert len(row) == w, f'level {i + 1} row {r}: width {len(row)} != {w}'
            for c, ch in enumerate(row):
                assert ch in BASE or ch in o, f'level {i + 1} ({L["n"]}): unknown char {ch!r} at {c},{r}'
        s = ''.join(m)
        for ch in '123': assert s.count(ch) == 1, f'level {i + 1}: start {ch} x{s.count(ch)}'
        assert 'E' in s, f'level {i + 1}: no exit'
        for k in o:
            assert k not in BASE, f'level {i + 1}: legend char {k!r} clashes with a tile'
            assert k in s, f'level {i + 1}: legend char {k!r} unused'
        assert 0 <= L['w'] <= 4 and L.get('par', 0) > 0 and L.get('h'), f'level {i + 1}: meta'
    return levels

def build():
    levels = validate(load_levels())
    js_levels = json.dumps([{k: L[k] for k in ('n', 'w', 'h', 'par', 'm', 'o', 'bd') if k in L} for L in levels], ensure_ascii=False, separators=(',', ':'))
    body = rd('core.js').replace('/*LEVELS*/', js_levels, 1) + rd('art.js') + rd('draw.js') + rd('ui.js')
    js = ('/* ================================================================\n'
          '   DE DRIE KABOUTERS – original co-op puzzle platformer: switch between\n'
          '   Snel (jumps, head-butts), Sterk (hammer, slingshot, pushes crates) and\n'
          '   Schild (mushroom shield: blocks, glides, rides the wind, is a step),\n'
          '   share items and bring all three to the exit. 20 levels in 5 worlds.\n'
          '   ================================================================ */\n'
          'const Gnomes = (() => {\n' + body + '})();\n'
          "$('#tileKb').addEventListener('click', () => Gnomes.enter());\n")
    n = len(levels)
    # sfx.js: one sound per line, "    name: code,"
    sfx = dict(re.findall(r'^    (kb\w+): (.*),$', rd('sfx.js'), re.M))
    assert len(sfx) == len(rd('sfx.js').strip().split('\n')), 'sfx.js: a line is not a sound'
    return {
        'id': 'kb', 'tile': 'Kb', 'mod': 'Gnomes', 'bar': '#1d3324', 'statsKey': 'kb.progress', 'music': 'kb', 'wipe': ['kb.progress'],
        'tileHtml': '''    <button class="tile" id="tileKb">
      <div class="art"><img class="tile-img" id="artKb" alt=""></div>
      <div>
        <h2>De Drie Kabouters</h2>
        <p>Puzzel samen met Snel, Sterk en Schild</p>
      </div>
    </button>
''',
        'screenHtml': rd('screen.html'), 'modalHtml': rd('modals.html'), 'css': rd('style.css').strip() + '\n', 'js': js,
        'gamesEntry': "  { id: 'kb', label: 'De Drie Kabouters', emoji: '🍄', bg: ['#3fae4a', '#1d5a2a'], enter: () => Gnomes.enter(), tile: 'tileKb' },\n",
        'trophies': (
            f"    ['kb1', '🍄', 'Samen sterk', 'Haal het eerste level van De Drie Kabouters', S => Object.keys(S.kb.best || {{}}).length >= 1 || (S.kb.legacy || 0) >= 1],\n"
            f"    ['kb8', '🏔️', 'De grote tocht', 'Haal alle {n} levels van De Drie Kabouters', S => Object.keys(S.kb.best || {{}}).length >= {n} || (S.kb.legacy || 0) >= 8],\n"
            f"    ['kb9', '💎', 'Schatzoeker', 'Verdien 30 sterren in De Drie Kabouters', S => Object.values(S.kb.stars || {{}}).reduce((a, b) => a + b, 0) >= 30],\n"
            f"    ['kb10', '🗿', 'Reuzenklus', 'Versla de Steenreus in De Drie Kabouters', S => (S.kb.best || {{}})[{n - 1}] != null],"),
        'statRow': f"['kb', `${{Object.keys(S.kb.best || {{}}).length}}/{n} levels · ${{Object.values(S.kb.stars || {{}}).reduce((a, b) => a + b, 0)}} ★`]",
        'track': '''    // De Drie Kabouters: playful forest folk
    kb: { bpm: 126, bars: 8, seed: 171, swing: .25, fn(a) {
      const K = 62, ch = [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [0, 'M'], [5, 'M'], [2, 'm7'], [7, '7']];
      ch.forEach(([r, q], b) => {
        const cm = a.chord(K + r, q, 62), bm = K - 24 + r;
        a.kick(a.at(b), .55); a.kick(a.at(b, 8), .4); a.rim(a.at(b, 4), .45); a.rim(a.at(b, 12), .45);
        for (let s = 0; s < 16; s += 2) a.shaker(a.at(b, s), s % 4 ? .55 : .3);
        [[0, 0], [6, 7], [8, 12], [12, 7]].forEach(([s, iv]) => a.bass(a.at(b, s), bm + iv, a.st * 2.5, .8, 'upright'));
        [0, 3, 6, 8, 11, 14].forEach((s, i) => a.pluck(a.at(b, s), cm[i % cm.length] + 12, a.st * 2, .35, .3));
        a.marimba(a.at(b, 4), cm[1] + 12, .35, -.35); a.marimba(a.at(b, 12), cm[2 % cm.length] + 12, .35, -.35);
      });
      melody(a, { chords: ch, root: K, scale: 'major', lo: 72, hi: 88, rhythm: 'even', rest: .1 }).forEach(n => a.lead(a.at(n.b, n.s), n.m, n.len * a.st, .7, { wave: 'triangle', cut: 4200, vol: .26, vib: 14, breath: .2 }));
    } },''',
        'sfx': sfx, 'icon': rd('icon.js').strip(),
    }

if __name__ == '__main__':
    pakket.schrijf(build())
