#!/usr/bin/env python3
"""Apply the brand-neutral dashboard hub (option I) to index.html."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
TARGET = Path(__file__).resolve().parents[1] / 'app/src/main/assets/index.html'
html = TARGET.read_text()
lib = ROOT / 'tools/lib'


def once(old, new, label):
    global html
    n = html.count(old)
    assert n == 1, f'{label}: expected 1, got {n} for {old[:80]!r}'
    html = html.replace(old, new, 1)


def inject_marked(name, content, html_comment=False):
    global html
    if html_comment:
        start, end = f'<!-- {name}_BEGIN -->', f'<!-- {name}_END -->'
    else:
        start, end = f'/* {name}_BEGIN */', f'/* {name}_END */'
    block = f'{start}\n{content.rstrip()}\n{end}\n'
    if start in html:
        html = re.sub(re.escape(start) + r'.*?' + re.escape(end) + r'\n?', lambda _: block, html, count=1, flags=re.S)
    else:
        raise SystemExit(f'missing markers for {name}')


# 1) Extend APP_SUPPORT_CSS with dashboard styles (keep existing enhancements.css content, append)
css_start = html.index('/* APP_SUPPORT_CSS_BEGIN */')
css_end = html.index('/* APP_SUPPORT_CSS_END */')
existing_css = html[css_start + len('/* APP_SUPPORT_CSS_BEGIN */'):css_end]
dash_css = (lib / 'dashboard.css').read_text()
if 'Option-I style hub' not in existing_css:
    new_css = existing_css.rstrip() + '\n\n' + dash_css + '\n'
    html = html[:css_start] + '/* APP_SUPPORT_CSS_BEGIN */' + new_css + '/* APP_SUPPORT_CSS_END */' + html[css_end + len('/* APP_SUPPORT_CSS_END */'):]

# 2) Extend APP_SUPPORT_JS with glyphs + dashboard (after persistence/enhancements)
js_start = html.index('/* APP_SUPPORT_JS_BEGIN */')
js_end = html.index('/* APP_SUPPORT_JS_END */')
existing_js = html[js_start + len('/* APP_SUPPORT_JS_BEGIN */'):js_end]
glyphs = (lib / 'glyphs.js').read_text()
dash_js = (lib / 'dashboard.js').read_text()
if 'window.ReneGlyphs' not in existing_js:
    new_js = existing_js.rstrip() + '\n\n' + glyphs + '\n\n' + dash_js + '\n'
    html = html[:js_start] + '/* APP_SUPPORT_JS_BEGIN */' + new_js + '/* APP_SUPPORT_JS_END */' + html[js_end + len('/* APP_SUPPORT_JS_END */'):]

# 3) Menu top buttons: empty; dashboard paints glyphs
once(
    '<button id="themeBtn" class="iconbtn" aria-label="Thema: stijl en licht of donker">🎨</button><button id="muteBtn" class="iconbtn" aria-label="Geluid: muziek en geluidseffecten">🔊</button><button id="setBtn" class="iconbtn" aria-label="Instellingen">⚙&#xFE0E;</button>',
    '<button id="themeBtn" class="iconbtn glyph-btn" aria-label="Thema: stijl en licht of donker"></button><button id="muteBtn" class="iconbtn glyph-btn" aria-label="Geluid: muziek en geluidseffecten"></button><button id="setBtn" class="iconbtn glyph-btn" aria-label="Instellingen"></button>',
    'menu-top glyphs',
)

# 4) Menu links without emoji
once(
    '<div class="menu-links"><button id="statBtn">📊 Statistieken</button><button id="trophyBtn">🏆 Trofeeën</button><button id="scBtn">📌 Snelkoppelingen</button><button id="fbBtn">💬 Feedback</button></div>',
    '<div class="menu-links"><button id="statBtn" class="glyph-btn">Statistieken</button><button id="trophyBtn" class="glyph-btn">Trofeeën</button><button id="scBtn" class="glyph-btn">Snelkoppelingen</button><button id="fbBtn" class="glyph-btn">Feedback</button></div>',
    'menu-links',
)

# 5) Theme / favorites modal titles
once('<h3>🎨 Thema</h3>', '<h3>Thema</h3>', 'theme modal')
once('<h3 id="favoritesTitle">⭐ Kies je favorieten</h3>', '<h3 id="favoritesTitle">Kies je favorieten</h3>', 'favorites title')
once('<h3>💬 Feedback geven</h3>', '<h3>Feedback geven</h3>', 'feedback title')

# 6) Discovery headings/tabs without emoji (embedded createDiscovery)
once(
    '<div class="hm-tabs" role="tablist" aria-label="Snel naar een spel"><button role="tab" data-tab="recent">🕘 Recent</button><button role="tab" data-tab="fav">⭐ Favorieten</button><button role="tab" data-tab="daily">📅 Vandaag</button></div>',
    '<div class="hm-tabs" role="tablist" aria-label="Snel naar een spel"><button role="tab" data-tab="recent">Recent</button><button role="tab" data-tab="fav">Favorieten</button><button role="tab" data-tab="daily">Vandaag</button></div>',
    'hm-tabs',
)
once('<h2 id="recentHeading">🕘 Laatst gespeeld</h2>', '<h2 id="recentHeading">Laatst gespeeld</h2>', 'recent heading')
once('<h2 id="favoritesHeading">⭐ Favorieten</h2>', '<h2 id="favoritesHeading">Favorieten</h2>', 'fav heading')
once('<h2 id="dailyHeading">📅 Vandaag</h2>', '<h2 id="dailyHeading">Vandaag</h2>', 'daily heading')
once(
    '<div class="game-search"><span aria-hidden="true">⌕</span>',
    '<div class="game-search"><span aria-hidden="true" class="glyph-slot"></span>',
    'search mark',
)

# 7) applyLook mute button -> glyphs via dashboard
once(
    "$('#muteBtn').textContent = appCfg.mute || (appCfg.music === 'uit' && appCfg.sfxVol === 'uit') ? '🔇' : appCfg.music === 'uit' ? '🔔' : appCfg.sfxVol === 'uit' ? '🎵' : '🔊';",
    "if (window.ReneDashboard) ReneDashboard.paintChrome(appCfg); else $('#muteBtn').textContent = appCfg.mute ? 'uit' : 'aan';",
    'applyLook mute',
)

# 8) applyMenu continue play glyph + hero refresh
once(
    "if (g) { cb.hidden = false; cb.innerHTML = `<img src=\"${gameIcon(g)}\" alt=\"\"><span><small>Verder waar je was</small><b>${g.label}</b></span><i>▶</i>`; cb.dataset.game = g.id; } else cb.hidden = true;",
    "if (g) { cb.hidden = false; cb.innerHTML = `<img src=\"${gameIcon(g)}\" alt=\"\"><span><small>Verder waar je was</small><b>${g.label}</b></span><i></i>`; cb.dataset.game = g.id; if (window.ReneGlyphs) cb.querySelector('i').innerHTML = ReneGlyphs.icon('play'); } else cb.hidden = true; if (window.ReneDashboard) ReneDashboard.markHero($('#menu'));",
    'continue + hero',
)

# 9) Navigation labels without emoji
once(
    "for (const b of [...starts, ...HOME.map(id => document.getElementById(id))]) if (b) { b.textContent = '🏠 Hoofdscherm'; b.setAttribute('aria-label', 'Naar het hoofdscherm'); }\n"
    "    for (const id of GMENU) { const b = document.getElementById(id); if (b) { b.textContent = '☰ Spelmenu'; b.setAttribute('aria-label', 'Terug naar het menu van dit spel'); } }",
    "for (const b of [...starts, ...HOME.map(id => document.getElementById(id))]) if (b) { b.classList.add('nav-home'); b.textContent = 'Hoofdscherm'; b.setAttribute('aria-label', 'Naar het hoofdscherm'); }\n"
    "    for (const id of GMENU) { const b = document.getElementById(id); if (b) { b.classList.add('nav-gmenu'); b.textContent = 'Spelmenu'; b.setAttribute('aria-label', 'Terug naar het menu van dit spel'); } }\n"
    "    if (window.ReneDashboard) ReneDashboard.relabelNav();",
    'nav labels',
)

# 10) Settings page icons -> short text / no emoji
once(
    "const SET_PAGES = [\n"
    "    ['geluid', '🔊', 'Geluid en trillen'], ['weergave', '🎨', 'Weergave'], ['hoofd', '🏠', 'Hoofdscherm'], ['spellen', '🎮', 'Spellen in het menu'],\n"
    "    ['gezin', '👨‍👩‍👧', 'Gezin en spelers'], ['updates', '⬇️', 'Updates en back-up'], ['wissen', '🗑️', 'Voortgang wissen'], ['over', 'ℹ️', 'Over en feedback']];",
    "const SET_PAGES = [\n"
    "    ['geluid', '♪', 'Geluid en trillen'], ['weergave', '◐', 'Weergave'], ['hoofd', '⌂', 'Hoofdscherm'], ['spellen', '▦', 'Spellen in het menu'],\n"
    "    ['gezin', '◉', 'Gezin en spelers'], ['updates', '⇩', 'Updates en back-up'], ['wissen', '×', 'Voortgang wissen'], ['over', 'i', 'Over en feedback']];",
    'set pages',
)

# 11) HOME_PARTS copy without emoji references
once(
    "['fav', 'Favorieten', 'Tabblad met de spellen die je met ⭐ of 📌 vastzet']",
    "['fav', 'Favorieten', 'Tabblad met de spellen die je vastzet']",
    'home fav hint',
)
once(
    "['theme', 'Themaknop', 'Knop 🎨 bovenaan om snel stijl en licht, donker of nacht te kiezen']",
    "['theme', 'Themaknop', 'Knop bovenaan om snel stijl en licht, donker of nacht te kiezen']",
    'home theme hint',
)

# 12) Wire dashboard refresh after shell init
once(
    "    discovery = ReneEnhancements.createDiscovery({games: GAMES, config: appCfg, storage: store, icon: gameIcon, open: window.openGame, modal: openModal, saveConfig: saveApp, refreshMenu: applyMenu, homeOn: k => window.__homeOn ? window.__homeOn(k) : true});\n"
    "    ReneEnhancements.initAccessibility(GAMES);",
    "    discovery = ReneEnhancements.createDiscovery({games: GAMES, config: appCfg, storage: store, icon: gameIcon, open: window.openGame, modal: openModal, saveConfig: saveApp, refreshMenu: applyMenu, homeOn: k => window.__homeOn ? window.__homeOn(k) : true});\n"
    "    ReneEnhancements.initAccessibility(GAMES);\n"
    "    if (window.ReneDashboard) ReneDashboard.refresh(appCfg);",
    'dashboard init',
)

# 13) Compact layout still works: dash-ready overrides compact tile look; force cover tiles always when dash-ready
# Also update pinned CSS content already handled in dashboard.css

# 14) Night theme select label without moon emoji
once(
    "[['auto', 'Automatisch'], ['licht', 'Licht'], ['donker', 'Donker'], ['nacht', '🌙 Nacht']]",
    "[['auto', 'Automatisch'], ['licht', 'Licht'], ['donker', 'Donker'], ['nacht', 'Nacht']]",
    'night label',
)

TARGET.write_text(html)
print('Patched dashboard UI into', TARGET.relative_to(ROOT))
