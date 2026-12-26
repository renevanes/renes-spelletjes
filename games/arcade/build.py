"""Builds the arcade games Planetensmelt (pn), Bergkoerier (bk) and Spinnezwaai (sw): games/<id>src/ -> games/<id>.json.
   python3 games/arcade/build.py            write the packages
   python3 games/arcade/build.py install    also (re)install them into index.html (or INDEX=copy.html)
The shared part (kit.js, kit.css) travels with pn, which is installed last: a later game lands higher in index.html, so the kit is defined first."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); GAMES = os.path.dirname(HERE); sys.path.insert(0, GAMES)
rd = lambda p: open(os.path.join(GAMES, p), encoding='utf-8').read()

COMMON = {  # soft sine tones and filtered pink noise only
  'Tap': "[() => { const d = buf(.15); tone(d, 0, 1180, 1060, .03, .02, .14, .002); return d; }, .05, .18, 2]",
  'Win': "[() => { const d = buf(2.4); [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => bell(d, i * .1, f, .22, .7)); [261.6, 329.6, 392].forEach(f => tone(d, .5, f, f, 0, .9, .09, .06, .3)); return d; }, .42, .42, 1]",
  'Lose': "[() => { const d = buf(1.1); [[0, 440], [.16, 370], [.32, 311]].forEach(([t, f]) => tone(d, t, f, f * .97, .1, .16, .26, .008, .25)); return d; }, .25, .32, 1]",
}
S_WASH = "wash(d, 0, .7, 900, 450, .55, .01, .2, 1, 'bp'); wash(d, 0, .45, 3400, 2000, .14, .02, .1, .8, 'bp'); tone(d, 0, 460, 165, .08, .05, .3, .003, .2);"
GAMESET = {
 'pn': dict(
  name='Planetensmelt', added='2026-12-23', emoji='🪐', bg=['#6a4be0', '#120d33'], bar='#0d0b26', accent='#c3b1ff', s1='#30256b', s2='#17113c', sub='Schiet gelijke planeten tegen elkaar',
  note='Alles valt naar het midden. Draai met je vinger om de ring en laat los om een planeet te schieten. Raken twee gelijke planeten elkaar, dan smelten ze samen tot een grotere. Blijf binnen de stippelring! Met het zwarte gat haal je een planeet weg, de golf schudt alles door elkaar.',
  stage='<div class="ark-hud"><span class="ark-chip" id="pnScore"></span><span class="ark-chip" id="pnGoal" hidden></span><span class="ark-chip" id="pnShots" hidden></span></div><div id="pnTools"><button id="pnHole" aria-label="Zwart gat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="3.6" fill="currentColor"/><path d="M4 13.5C4.6 7 11 4 16 6.4M20 10.5C19.4 17 13 20 8 17.6"/></svg><small>Zwart gat</small><i></i></button><button id="pnWave" aria-label="Golf"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="1.9" fill="currentColor"/><path d="M8.3 8.3a5.2 5.2 0 0 0 0 7.4M15.7 8.3a5.2 5.2 0 0 1 0 7.4M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4"/></svg><small>Golf</small><i></i></button></div>',
  css='''#pnTools{position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);display:none;gap:10px}
#pn.play #pnTools{display:flex}
#pnTools button{position:relative;width:78px;height:62px;border-radius:18px;background:rgba(12,16,34,.6);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
#pnTools button:active{transform:scale(.95)}#pnTools svg{width:28px;height:28px}#pnTools small{font-size:12px;font-weight:600}
#pnTools i{position:absolute;right:-4px;top:-6px;min-width:22px;height:22px;border-radius:11px;background:var(--accent);color:var(--on-accent);font:800 13px/22px system-ui,sans-serif;text-align:center}
#pnTools .out{opacity:.5}#pnTools .on{background:var(--accent);color:var(--on-accent)}
#pnGoal img{width:26px;height:26px}#pn .ark-tip{bottom:calc(122px + env(safe-area-inset-bottom))}
@media (orientation:landscape){#pnTools{left:auto;right:12px;transform:none;flex-direction:column}#pn .ark-tip{bottom:112px;left:12px;transform:translateY(16px);max-width:28%}#pn .ark-tip.show{transform:none}#pn .ark-hud{flex-direction:column;align-items:flex-start;right:auto}}
html.big-text #pnTools small{font-size:14px}html.big-text #pnTools button{width:92px;height:70px}''',
  sfx={
   'Drop': "[() => { const d = buf(.4); tone(d, 0, 620, 260, .12, .08, .2, .004, .2); wash(d, 0, .25, 1600, 500, .12, .02, .07, 1.4, 'bp'); return d; }, .12, .24, 2]",
   'Hit': "[() => { const d = buf(.3); tone(d, 0, 165, 92, .04, .05, .5, .003, .3); wash(d, 0, .1, 800, 350, .12, .003, .025, .8, 'lp'); return d; }, .06, .24, 3]",
   'Combo': "[() => { const d = buf(.9); [1318.5, 1760, 2217].forEach((f, i) => bell(d, i * .05, f, .11, .35)); return d; }, .32, .24, 1]",
   'Gift': "[() => { const d = buf(1.1); [988, 1319, 1661, 1976].forEach((f, i) => bell(d, .1 + i * .07, f, .15, .4)); return d; }, .35, .26, 1]",
   'Hole': "[() => { const d = buf(1.1); tone(d, 0, 520, 70, .5, .25, .4, .03, .3); wash(d, 0, .8, 1800, 250, .3, .15, .2, 1.6, 'bp'); return d; }, .3, .36, 1]",
   'Wave': "[() => { const d = buf(1.3); [0, .16, .32].forEach((t, i) => { tone(d, t, 130 + i * 40, 60 + i * 15, .15, .16, .45 - i * .1, .01, .3); wash(d, t, .4, 500, 1700, .2, .06, .12, 1.3, 'bp'); }); return d; }, .3, .38, 1]",
   'Rock': "[() => { const d = buf(.7); wash(d, 0, .5, 1200, 300, .4, .004, .13, .8, 'lp'); tone(d, 0, 190, 80, .08, .09, .4, .003, .3); return d; }, .12, .3, 2]",
   'Nova': "[() => { const d = buf(3.4); tone(d, 0, 120, 38, .6, .7, .6, .02, .3); wash(d, 0, 2.6, 2600, 260, .5, .06, .9, .9, 'lp'); [523.3, 784, 1046.5, 1568, 2093].forEach((f, i) => bell(d, .2 + i * .11, f, .18, 1.2)); return d; }, .5, .48, 1]",
   **{'Melt%d' % (i + 1): "[() => { const d = buf(1.1), f = %.1f; tone(d, 0, f * .5, f, .09, .12, .28, .006, .25); bell(d, .03, f * 2, .18, .35); bell(d, .08, f * 3, .08, .3); wash(d, 0, .3, 900, 2200, .1, .03, .08, 1.4, 'bp'); return d; }, .26, .34, 2]" % f for i, f in enumerate([523.3, 440, 392, 329.6, 261.6, 196])}},
  music='''    // Planetensmelt: floating and slow, like looking at the stars (wide pads, deep sub, bell sparkles, soft rhodes; original)
    pn: { bpm: 84, bars: 8, seed: 4021, swing: .04, rev: 3.6, revAmt: .46, fn(a) {
      const K = 57, ch = [[0, 'm7'], [5, 'm7'], [8, 'M7'], [3, 'M7'], [0, 'm7'], [10, 'M'], [8, 'M7'], [7, 'm7']];
      ch.forEach(([r, q], b) => {
        const cm = a.chord(K + r, q, 62); a.pad(a.at(b), cm, a.bar, .42, { cut: 950, vol: .09, a: 1.1, r: 1.7 }); a.bass(a.at(b), K - 24 + r, a.bar * .9, .42, 'sub');
        [0, 3, 6, 10, 12].forEach((s, k) => a.rhodes(a.at(b, s), cm[(k * 2 + b) % cm.length] + 12, a.st * 4, .1, k % 2 ? .3 : -.3)); if (b % 2) a.kick(a.at(b), .2); a.shaker(a.at(b, 8), .07, .3);
      });
      melody(a, { chords: ch, root: K, scale: 'minor', lo: 72, hi: 88, rhythm: 'slow', rest: .2 }).forEach(n => a.bell(a.at(n.b, n.s), n.m, .15, n.m % 2 ? .35 : -.35, 2.4, 'pnb'));
    } },''',
  icon=("defs: '<radialGradient id=\"pnA\" cx=\".35\" cy=\".3\" r=\".8\"><stop offset=\"0\" stop-color=\"#d8f6ff\"/><stop offset=\".5\" stop-color=\"#3aa6f0\"/><stop offset=\"1\" stop-color=\"#153c94\"/></radialGradient><radialGradient id=\"pnB\" cx=\".35\" cy=\".3\" r=\".8\"><stop offset=\"0\" stop-color=\"#fff0b8\"/><stop offset=\".5\" stop-color=\"#ff9d4a\"/><stop offset=\"1\" stop-color=\"#a8302c\"/></radialGradient>', ",
   '<circle cx="256" cy="262" r="214" fill="none" stroke="#cbbcff" stroke-width="7" stroke-dasharray="4 26" stroke-linecap="round" opacity=".75"/><g filter="url(#sh)"><path d="M150 296C70 330 34 366 52 388 80 420 262 372 360 312" fill="none" stroke="#ffe0a8" stroke-width="20" stroke-linecap="round"/><circle cx="214" cy="286" r="118" fill="url(#pnB)"/><path d="M104 244C160 268 270 262 326 238M98 300C170 330 270 322 331 296" stroke="#fff" stroke-opacity=".3" stroke-width="13" fill="none"/><path d="M52 388C80 420 262 372 360 312 420 274 424 246 394 236" fill="none" stroke="#ffe0a8" stroke-width="20" stroke-linecap="round"/><ellipse cx="178" cy="276" rx="17" ry="21" fill="#fff"/><ellipse cx="250" cy="276" rx="17" ry="21" fill="#fff"/><circle cx="184" cy="270" r="10" fill="#1b1636"/><circle cx="256" cy="270" r="10" fill="#1b1636"/><path d="M192 316Q214 340 236 316Z" fill="#5a1530"/></g><g filter="url(#sh)"><circle cx="378" cy="150" r="64" fill="url(#pnA)"/><path d="M340 132Q366 116 388 134T432 128M328 170Q360 158 380 176T436 170" stroke="#8ff0b0" stroke-width="13" stroke-linecap="round" fill="none"/><ellipse cx="358" cy="150" rx="10" ry="12" fill="#fff"/><ellipse cx="394" cy="150" rx="10" ry="12" fill="#fff"/><circle cx="355" cy="154" r="6" fill="#1b1636"/><circle cx="391" cy="154" r="6" fill="#1b1636"/></g>\' + spark(98, 130, 1.3, \'#fff\') + spark(440, 392, 1, \'#ffe9a8\') + spark(246, 92, .8, \'#fff\') + \''),
  stat="`${Object.keys(S.pn.stars || {}).length}/24 levels · ${Object.values(S.pn.stars || {}).reduce((a, b) => a + b, 0)} ★${S.pn.best ? ' · record ' + Number(S.pn.best).toLocaleString('nl-NL') : ''}`",
  troph=[('🪐', 'Eerste smelt', 'Haal het eerste level van Planetensmelt', "Object.keys(S.pn.stars || {}).length >= 1"), ('☀️', 'Zonnemaker', 'Maak een zon in Planetensmelt', "(S.pn.top || 0) >= 10"), ('💥', 'Supernova', 'Smelt twee zonnen samen in Planetensmelt', "(S.pn.nova || 0) >= 1"), ('🎯', 'Kettingreactie', 'Smelt in Planetensmelt 6 keer op rij', "(S.pn.combo || 0) >= 6"), ('🏆', 'Meester van de ruimte', 'Haal alle 24 levels van Planetensmelt', "Object.keys(S.pn.stars || {}).length >= 24")]),
 'bk': dict(
  name='Bergkoerier', added='2026-12-23', emoji='📦', bg=['#62d3c4', '#2a5f9e'], bar='#24506e', accent='#9fe3d4', s1='#1d5560', s2='#0f3039', sub='Breng de pakjes heel over de heuvels',
  note='Bezorg de pakjes aan de andere kant van de heuvels. Rechts op het scherm is gas, links is remmen. In de lucht kantel je de bus met dezelfde knoppen. Rijd je te wild, dan stuiteren de pakjes uit de laadbak. Alle vijf heel over is drie sterren.',
  stage='<div class="ark-hud"><span class="ark-chip" id="bkN"></span><span class="ark-chip" id="bkC"></span><span class="ark-chip" id="bkD"></span></div>',
  css='''.bk-bar{display:block;width:64px;height:9px;border-radius:9px;background:rgba(255,255,255,.25);overflow:hidden}
.bk-bar i{display:block;height:100%;border-radius:9px;background:var(--accent)}
#bk .ark-tip{bottom:calc(128px + env(safe-area-inset-bottom))}@media (orientation:landscape){#bk .ark-tip{bottom:18px;max-width:52%}}''',
  sfx={
   'Coin': "[() => { const d = buf(.7); bell(d, 0, 1318.5, .17, .25); bell(d, .06, 1975.5, .13, .35); return d; }, .2, .26, 1]",
   'Land': "[() => { const d = buf(.35); tone(d, 0, 125, 72, .05, .06, .5, .004, .3); wash(d, 0, .16, 800, 300, .2, .005, .04, .8, 'lp'); return d; }, .05, .3, 3]",
   'Bonk': "[() => { const d = buf(.6); tone(d, 0, 112, 50, .08, .12, .8, .004, .4); wash(d, 0, .35, 900, 220, .35, .005, .09, .8, 'lp'); return d; }, .1, .4, 2]",
   'Flip': "[() => { const d = buf(1.1); [784, 1046.5, 1318.5, 1568].forEach((f, i) => bell(d, i * .06, f, .17, .4)); wash(d, 0, .3, 600, 2400, .2, .06, .08, 1.5, 'bp'); return d; }, .3, .34, 1]",
   'Lost': "[() => { const d = buf(.6); tone(d, 0, 590, 300, .14, .1, .26, .005, .25); tone(d, .14, 420, 210, .14, .1, .2, .005, .25); return d; }, .15, .3, 2]",
   'Splash': "[() => { const d = buf(1); " + S_WASH + " return d; }, .25, .42, 1]",
   'Pop': "[() => { const d = buf(1); tone(d, 0, 190, 70, .06, .08, .35, .004, .3); wash(d, .02, .7, 2600, 900, .22, .01, .2, .9, 'bp'); return d; }, .35, .24, 3]"},
  music='''    // Bergkoerier: cheerful road tune (plucked guitar pattern, walking bass, light kit, marimba melody; original)
    bk: { bpm: 112, bars: 8, seed: 7707, swing: .12, rev: 1.9, revAmt: .24, fn(a) {
      const K = 55, ch = [[0, 'M'], [0, 'M'], [5, 'M'], [0, 'M'], [9, 'm'], [5, 'M'], [2, 'm7'], [7, '7']];
      ch.forEach(([r, q], b) => {
        const cm = a.chord(K + r, q, 62), bm = K - 24 + r; [0, 8].forEach(s => a.kick(a.at(b, s), .42)); [4, 12].forEach(s => a.rim(a.at(b, s), .3)); for (let s = 2; s < 16; s += 4) a.shaker(a.at(b, s), .14, .3);
        [[0, 0], [6, 7], [8, 12], [12, 7], [14, 9]].forEach(([s, iv]) => a.bass(a.at(b, s), bm + iv, a.st * 2, .42, 'synth')); [0, 2, 3, 6, 8, 10, 11, 14].forEach((s, k) => a.pluck(a.at(b, s), cm[k % cm.length] + 12, a.st * 2, .1, k % 2 ? .3 : -.2));
      });
      melody(a, { chords: ch, root: K + 12, scale: 'major', lo: 70, hi: 86, rhythm: 'even', rest: .16 }).forEach(n => a.marimba(a.at(n.b, n.s), n.m, .34, n.m % 2 ? .2 : -.2));
    } },''',
  icon=("defs: lg('bkB', '#46dccb', '#148891') + lg('bkH', '#9be36a', '#3f9142'), ",
   '<circle cx="396" cy="112" r="50" fill="#fff3bf"/><circle cx="396" cy="112" r="78" fill="#fff3bf" opacity=".25"/><path d="M0 330L110 190 190 280 300 160 420 300 512 220V512H0Z" fill="#fff" opacity=".28"/><path d="M0 440C120 440 210 420 300 380S450 330 512 334V512H0Z" fill="url(#bkH)"/><path d="M0 440C120 440 210 420 300 380S450 330 512 334" fill="none" stroke="#d4ff9a" stroke-width="10"/><g transform="translate(250 318) rotate(-15)" filter="url(#sh)"><g stroke-width="5"><rect x="-150" y="-108" width="62" height="62" rx="7" fill="#ff8f6b" stroke="#c9502f"/><path d="M-119-108V-46" stroke="#fff1d0" stroke-width="10"/><rect x="-84" y="-106" width="60" height="60" rx="7" fill="#ffd45e" stroke="#d6952a"/><path d="M-54-106V-46" stroke="#e2553d" stroke-width="10"/><rect x="-124" y="-172" width="60" height="60" rx="7" fill="#b69cff" stroke="#6d4fd0" transform="rotate(-9 -94 -142)"/><path d="M-94-172V-112" stroke="#ffe48a" stroke-width="10" transform="rotate(-9 -94 -142)"/></g><path d="M-170-78H-154V-40H4V-126Q4-138 16-138H92Q102-138 108-129L142-66Q164-62 164-40V-6Q164 6 152 6H-158Q-170 6-170-6Z" fill="url(#bkB)"/><path d="M26-118H86L112-66H26Z" fill="#d8f4ff"/><circle cx="60" cy="-84" r="22" fill="#9a6a45"/><path d="M38-88A22 22 0 0 1 82-88Z" fill="#e2553d"/><circle cx="68" cy="-80" r="4" fill="#2b1c18"/><rect x="42" y="-48" width="54" height="36" rx="5" fill="#fff"/><path d="M44-46L69-28 94-46" fill="none" stroke="#e2553d" stroke-width="5"/><circle cx="156" cy="-36" r="9" fill="#ffef9e"/><g fill="#23283a"><circle cx="-104" cy="18" r="38"/><circle cx="104" cy="18" r="38"/></g><g fill="#e8edf8"><circle cx="-104" cy="18" r="19"/><circle cx="104" cy="18" r="19"/></g><g fill="#ffb347"><circle cx="-104" cy="18" r="7"/><circle cx="104" cy="18" r="7"/></g></g>'),
  stat="`${Object.keys(S.bk.stars || {}).length}/24 levels · ${Object.values(S.bk.stars || {}).reduce((a, b) => a + b, 0)} ★ · ${S.bk.parcels || 0} pakjes bezorgd${S.bk.best ? ' · record ' + S.bk.best + ' m' : ''}`",
  troph=[('📦', 'Eerste bezorging', 'Haal het eerste level van Bergkoerier', "Object.keys(S.bk.stars || {}).length >= 1"), ('⭐', 'Heel overgekomen', 'Breng in Bergkoerier 10 keer alle pakjes heel over', "(S.bk.full || 0) >= 10"), ('🤸', 'Vliegende bus', 'Maak een salto met de bus in Bergkoerier', "(S.bk.flips || 0) >= 1"), ('🏔️', 'Lange rit', 'Rijd 1000 meter in de eindeloze rit van Bergkoerier', "(S.bk.best || 0) >= 1000"), ('🏆', 'Koerier van het jaar', 'Haal alle 24 levels van Bergkoerier', "Object.keys(S.bk.stars || {}).length >= 24")]),
 'sw': dict(
  name='Spinnezwaai', added='2026-12-23', emoji='🏮', bg=['#ff9a7a', '#33205f'], bar='#251d4b', accent='#ffbfa6', s1='#4a2c63', s2='#241539', sub='Slinger van lantaarn naar lantaarn',
  note='Houd je vinger op het scherm: de spin schiet een draad naar de lantaarn met de ring en slingert. Laat los om te vliegen, het liefst als je omhoog gaat. Vang de dauwdruppels, ontwijk de stekels en blijf boven het water. Op een paddenstoel stuiter je hoog.',
  stage='<div class="ark-hud"><span class="ark-chip" id="swDew"></span><span class="ark-chip" id="swDist"></span></div>', css='',
  sfx={
   'Grab': "[() => { const d = buf(.5); wash(d, 0, .2, 900, 2600, .2, .02, .05, 1.8, 'bp'); tone(d, .03, 392, 523, .05, .09, .22, .004, .2); return d; }, .16, .26, 3]",
   'Free': "[() => { const d = buf(.45); tone(d, 0, 440, 700, .09, .07, .16, .005, .15); wash(d, 0, .3, 700, 1900, .18, .05, .08, 1.3, 'bp'); return d; }, .12, .22, 3]",
   'Miss': "[() => { const d = buf(.25); tone(d, 0, 260, 210, .05, .04, .16, .005, .2); return d; }, .05, .18, 1]",
   'Dew': "[() => { const d = buf(.6); tone(d, 0, 900, 1500, .05, .05, .16, .003); bell(d, .03, 1760, .12, .25); return d; }, .25, .24, 3]",
   'Boing': "[() => { const d = buf(.6); tone(d, 0, 180, 520, .16, .14, .4, .005, .15); tone(d, .06, 360, 700, .18, .1, .12, .005); return d; }, .12, .34, 2]",
   'Ouch': "[() => { const d = buf(.8); tone(d, 0, 620, 240, .2, .14, .3, .004, .3); tone(d, 0, 140, 70, .06, .09, .5, .004, .4); return d; }, .18, .36, 1]",
   'Splash': "[() => { const d = buf(1); " + S_WASH + " return d; }, .3, .4, 1]"},
  music='''    // Spinnezwaai: a gentle evening waltz feel in four (harp-like plucks, warm pad, bell tune, brushed shaker; original)
    sw: { bpm: 96, bars: 8, seed: 3313, swing: .1, rev: 2.9, revAmt: .38, fn(a) {
      const K = 58, ch = [[0, 'M7'], [9, 'm7'], [2, 'm7'], [7, '7'], [4, 'm7'], [9, 'm7'], [5, 'M7'], [7, 's4']];
      ch.forEach(([r, q], b) => {
        const cm = a.chord(K + r, q, 60); a.pad(a.at(b), cm, a.bar, .34, { cut: 1000, vol: .07, a: .7, r: 1.2 }); a.bass(a.at(b), K - 24 + r, a.beat * 1.7, .44, 'sub'); a.bass(a.at(b, 10), K - 17 + r, a.beat, .3, 'sub');
        for (let s = 0; s < 16; s += 2) a.pluck(a.at(b, s), cm[[0, 1, 2, 3, 2, 1, 3, 2][s / 2] % cm.length] + (s % 8 === 6 ? 24 : 12), a.st * 3, .09, s % 4 ? .3 : -.3); [4, 12].forEach(s => a.shaker(a.at(b, s), .13, .2)); a.kick(a.at(b), .26);
      });
      melody(a, { chords: ch, root: K + 12, scale: 'major', lo: 70, hi: 86, rhythm: 'sparse', rest: .16 }).forEach(n => a.bell(a.at(n.b, n.s), n.m, .15, n.m % 2 ? .3 : -.3, 1.6, 'swb'));
    } },''',
  icon=("defs: '<radialGradient id=\"swL\"><stop offset=\"0\" stop-color=\"#fffbe6\"/><stop offset=\".5\" stop-color=\"#ffd06b\"/><stop offset=\"1\" stop-color=\"#ff9a3c\"/></radialGradient><radialGradient id=\"swS\" cx=\".35\" cy=\".3\" r=\".8\"><stop offset=\"0\" stop-color=\"#cdbbff\"/><stop offset=\"1\" stop-color=\"#5a3cc0\"/></radialGradient>', ",
   '<circle cx="400" cy="120" r="150" fill="#ffd98a" opacity=".22"/><path d="M0 0H512V34C420 66 320 26 220 48S70 60 0 40Z" fill="#241a48"/><g fill="#5fae7a"><ellipse cx="60" cy="58" rx="34" ry="13" transform="rotate(50 60 58)"/><ellipse cx="190" cy="66" rx="32" ry="12" transform="rotate(75 190 66)"/><ellipse cx="300" cy="50" rx="30" ry="12" transform="rotate(110 300 50)"/></g><path d="M0 452Q64 436 128 452T256 452 384 452 512 452V512H0Z" fill="#7a4d96"/><path d="M400 40V84" stroke="#5fae7a" stroke-width="8"/><g filter="url(#sh)"><rect x="378" y="78" width="44" height="16" rx="5" fill="#3b2b4e"/><ellipse cx="400" cy="138" rx="50" ry="48" fill="url(#swL)"/><path d="M400 90V186M378 95Q362 138 378 181M422 95Q438 138 422 181" stroke="#7a4a50" stroke-opacity=".45" stroke-width="5" fill="none"/><rect x="378" y="180" width="44" height="14" rx="5" fill="#3b2b4e"/></g><path d="M388 192L246 266" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M36 214Q70 372 176 350" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 24" opacity=".8"/><g transform="translate(206 316) rotate(32)" filter="url(#sh)"><g fill="none" stroke="#2a1c48" stroke-width="13" stroke-linecap="round"><path d="M-24-16Q-40-60-8-92M24-16Q42-62 6-80M-30 6Q-84-26-98 26M30 6Q84-26 98 26M-28 26Q-76 20-76 72M28 26Q76 20 76 72M-20 42Q-50 60-38 100M20 42Q50 60 38 100"/></g><ellipse cy="40" rx="58" ry="52" fill="url(#swS)"/><g fill="#ffd45e"><circle cx="-22" cy="58" r="9"/><circle cx="6" cy="70" r="11"/><circle cx="30" cy="54" r="8"/></g><circle cy="-14" r="48" fill="url(#swS)"/><path d="M-47 0Q0 30 47 0L43 20Q0 46-43 20Z" fill="#ff7f5c"/><circle cx="-19" cy="-24" r="19" fill="#fff"/><circle cx="19" cy="-24" r="19" fill="#fff"/><circle cx="-14" cy="-26" r="11" fill="#1d1236"/><circle cx="24" cy="-26" r="11" fill="#1d1236"/><circle cx="-18" cy="-31" r="4" fill="#fff"/><circle cx="20" cy="-31" r="4" fill="#fff"/></g>\' + spark(96, 140, 1, \'#ffe9a8\') + spark(300, 130, .8, \'#fff\') + spark(440, 330, 1.1, \'#bff2ff\') + \''),
  stat="`${Object.keys(S.sw.stars || {}).length}/24 levels · ${Object.values(S.sw.stars || {}).reduce((a, b) => a + b, 0)} ★ · ${S.sw.dew || 0} druppels${S.sw.best ? ' · record ' + S.sw.best + ' m' : ''}`",
  troph=[('🏮', 'Eerste zwaai', 'Haal het eerste level van Spinnezwaai', "Object.keys(S.sw.stars || {}).length >= 1"), ('💧', 'Dauwvanger', 'Vang 500 dauwdruppels in Spinnezwaai', "(S.sw.dew || 0) >= 500"), ('✨', 'Lichtjesketting', 'Pak 25 lantaarns achter elkaar in Spinnezwaai', "(S.sw.chain || 0) >= 25"), ('🌙', 'Nachtvlucht', 'Kom 300 meter ver in Eindeloos van Spinnezwaai', "(S.sw.best || 0) >= 300"), ('🏆', 'Koning van het web', 'Haal alle 24 levels van Spinnezwaai', "Object.keys(S.sw.stars || {}).length >= 24")]),
}

def package(i):
    g = GAMESET[i]; T = i.capitalize(); n = g['name']; rgb = ','.join(str(int(g['accent'][k:k + 2], 16)) for k in (1, 3, 5))
    levels = json.dumps(json.loads(rd(f'{i}src/levels.json')), separators=(',', ':'))
    js = f"/* ================ {n.upper()} (games/{i}src, built by games/arcade/build.py) ================ */\nconst {n} = (() => {{\n  const LEVELS = {levels};\n" + rd(f'{i}src/core.js') + rd(f'{i}src/ui.js') + "})();\n" + f"$('#tile{T}').addEventListener('click', () => {n}.enter());\n"
    css = f'/* ---------- {n} ---------- */\n#{i}{{background:{g["bar"]}}}\n#{i},.modal[id^="{i}"]{{--accent:{g["accent"]};--accent-rgb:{rgb}}}\n.modal[id^="{i}"]{{--s1:{g["s1"]};--s2:{g["s2"]}}}\n.modal[id^="{i}"] .sheet{{background:linear-gradient(var(--s1),var(--s2))}}\n' + g['css']
    if i == 'pn': js = rd('arcade/kit.js') + js; css = rd('arcade/kit.css') + css + '\n/* ---------- einde arcade ---------- */'
    return {
     'id': i, 'tile': T, 'mod': n, 'bar': g['bar'], 'statsKey': i + '.stats', 'music': i, 'css': css, 'js': js, 'track': g['music'],
     'tileHtml': f'    <button class="tile" id="tile{T}">\n      <div class="art"><img class="tile-img" id="art{T}" alt=""></div>\n      <div>\n        <h2>{n}</h2>\n        <p>{g["sub"]}</p>\n      </div>\n      <span class="badge">Doorgaan</span>\n    </button>\n',
     'screenHtml': f'<!-- ============ {n.upper()} ============ -->\n<section id="{i}" class="screen ark">\n  <div class="ark-stage" id="{i}Stage"><canvas id="{i}Cv"></canvas>{g["stage"]}<div class="ark-tip" id="{i}Tip"></div><button class="ark-pause" id="{i}Pause" aria-label="Pauze">❚❚</button></div>\n</section>\n',
     'modalHtml': f'''<div class="modal" id="{i}StartModal">
  <div class="sheet">
    <h3>{g['emoji']} {n}</h3>
    <p class="note" style="color:var(--muted);margin-top:0">{g['note']}</p>
    <button class="ark-go main" id="{i}Resume" hidden></button>
    <button class="ark-go" id="{i}Endless"></button>
    <div class="opt-label">Levels</div>
    <div class="ark-levels" id="{i}Levels"></div>
    <div id="{i}Opts"></div>
    <div class="stats" id="{i}Stats"></div>
    <div class="row sticky-actions"><button class="btn" id="{i}StartBack">Menu</button></div>
  </div>
</div>
<div class="modal center" id="{i}PauseModal">
  <div class="sheet">
    <div class="pz-kop"><img data-gi="{i}" alt=""><div><h3>Pauze</h3><p id="{i}PInfo"></p></div></div>
    <div class="col">
      <button class="btn primary" id="{i}PResume">▶ Verder</button>
      <div class="row"><button class="btn" id="{i}PRestart">↻ Opnieuw</button><button class="btn" id="{i}PMenu">Levels</button><button class="btn" id="{i}PQuit">Stoppen</button></div>
      <div id="{i}POpts"></div>
    </div>
  </div>
</div>
<div class="modal center" id="{i}EndModal">
  <div class="sheet">
    <div class="ark-stars" id="{i}EndStars"></div>
    <h3 id="{i}EndTitle"></h3>
    <div id="{i}EndText"></div>
    <div class="row" id="{i}EndBtns"></div>
  </div>
</div>
''',
     'gamesEntry': f"  {{ id: '{i}', label: '{n}', emoji: '{g['emoji']}', bg: {json.dumps(g['bg'])}, enter: () => {n}.enter(), tile: 'tile{T}', added: '{g['added']}' }},\n".replace('"', "'"),
     'statRow': f"['{i}', {g['stat']}]", 'wipe': [i + '.stats', i + '.save', i + '.settings'],
     'trophies': '\n'.join(f"    ['{i}{k + 1}', '{e}', '{t}', '{d}', S => {c}]," for k, (e, t, d, c) in enumerate(g['troph'])),
     'sfx': {i + k: v for k, v in {**COMMON, **g['sfx']}.items()},
     'icon': f"{{ bg: {json.dumps(g['bg'])}, ".replace('"', "'") + g['icon'][0] + "body: '" + g['icon'][1] + "' }",
    }

ORDER = ['sw', 'bk', 'pn']
if __name__ == '__main__':
    P = {i: package(i) for i in ORDER}
    for i in ORDER: json.dump(P[i], open(os.path.join(GAMES, i + '.json'), 'w', encoding='utf-8'), ensure_ascii=False); print(i, 'js', len(P[i]['js']) // 1024, 'KB')
    if 'install' in sys.argv:
        import addgame
        s = open(addgame.F, encoding='utf-8').read()
        if 'id="tilePn"' not in s:
            for i in ORDER: addgame.add(P[i])
        else:                                                         # already installed: only replace the code and the style
            for i in ORDER:
                n = GAMESET[i]['name']; a = s.index('/* ================================================================\n   ARCADEKIT' if i == 'pn' else f'/* ================ {n.upper()} ('); end = f"$('#tile{i.capitalize()}').addEventListener('click', () => {n}.enter());\n"; b = s.index(end, a) + len(end); s = s[:a] + P[i]['js'] + s[b:]
                first = '/* ---------- ArcadeKit (' if i == 'pn' else f'/* ---------- {n} ---------- */'; a = s.index(first); nxt = {'sw': f"/* ---------- {GAMESET['bk']['name']} ---------- */", 'bk': '/* ---------- ArcadeKit (', 'pn': '/* ---------- einde arcade ---------- */'}[i]; b = s.index(nxt, a); s = s[:a] + P[i]['css'].replace('\n/* ---------- einde arcade ---------- */', '') + '\n' + s[b:]
            open(addgame.F, 'w', encoding='utf-8').write(s); print('updated')
