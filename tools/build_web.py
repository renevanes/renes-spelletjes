#!/usr/bin/env python3
"""Build the web bundle of the app: app/src/main/assets/index.html -> build/web/index.html.

Needs no Android tools, so every agent can build and test locally:
    python3 tools/build_web.py                  # version from the manifest, minified when the minifier is installed
    python3 tools/build_web.py --no-minify      # readable output for debugging
The release pipeline (tools/release.py) calls this with the new version and the updated version history.
"""
import argparse, base64, datetime, importlib.util, json, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'index.html')
MANIFEST = os.path.join(ROOT, 'app', 'src', 'main', 'AndroidManifest.xml')


def manifest_version():
    m = re.search(r'android:versionName="([^"]+)"', open(MANIFEST, encoding='utf-8').read())
    return m.group(1) if m else '0.0'


KERN_PLEK = '<!--KERN: de vensters en scripts van de kern (tools/build_web.py)-->'
LIB_PLEK = '/*LIB: tools/lib/persistence.js (door tools/build_web.py)*/'
CONTRACT = os.path.join(ROOT, 'app', 'src', 'main', 'web', 'kern-app.js')

FAVICON_PLEK = '<!--FAVICON: app/src/main/web/favicon.* (door tools/build_web.py)-->'


def favicon():
    """The browser-tab icon of the web version, inline because the Content-Security-Policy only allows data: images.
    The PNG is for browsers without SVG icons; the iOS icon (a separate file) is added by .github/workflows/pages.yml, only on the website."""
    data = lambda f: base64.b64encode(open(os.path.join(ROOT, 'app', 'src', 'main', 'web', f), 'rb').read()).decode()
    return (f'<link rel="icon" type="image/png" sizes="32x32" href="data:image/png;base64,{data("favicon.png")}">\n'
            f'<link rel="icon" type="image/svg+xml" sizes="any" href="data:image/svg+xml;base64,{data("favicon.svg")}">')


def kern_blok():
    """The kern interface for Spelletjes (kern/hulp/web.py): the fixed windows (#modal, #sheet, #undo, #toast, #vg,
    #lockscr) and the kern scripts in kern/web/volgorde.txt with our contract script. Without the kern's own styling
    (rollen.css, iconen.css, werking.css) and without vooraf.html (light/dark is Spelletjes' own, html.light): Spelletjes keeps its own look (Rene, 20-12-2026); index.html styles the kern windows."""
    spec = importlib.util.spec_from_file_location('kernweb', os.path.join(ROOT, 'kern', 'hulp', 'web.py'))
    web = importlib.util.module_from_spec(spec); spec.loader.exec_module(web)
    versie = open(os.path.join(ROOT, 'kern', 'VERSION'), encoding='utf-8').read().strip()
    js = []
    for p in web.volgorde():
        if p.endswith('.css') or p.endswith('.html'):
            continue  # the kern's look (rollen/iconen/werking.css) and theme-before-paint (vooraf.html): Spelletjes has its own
        f = CONTRACT if p == 'contract' else os.path.join(ROOT, 'kern', 'web', p)
        t = open(f, encoding='utf-8').read().replace('__KERN_VERSIE__', versie)
        if '</script' in t.lower():
            sys.exit(f'build_web: </script in {p}')
        js.append(t)
    # one <script> per file: an error in one file does not stop the others (as kern/hulp/web.py does)
    return web.vensters('Spelletjes') + ''.join('<script>\n' + t + '\n</script>\n' for t in js)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--version', help='version name shown in the app (default: from the manifest)')
    ap.add_argument('--changelog', default=os.path.join(ROOT, 'changelog.json'), help='version history (oldest first)')
    ap.add_argument('--out', default=os.path.join(ROOT, 'build', 'web', 'index.html'))
    ap.add_argument('--no-minify', action='store_true')
    a = ap.parse_args()

    version = a.version or manifest_version()
    html = open(SRC, encoding='utf-8').read()
    if '__VERSION__' not in html or '/*CL*/[]/*CL*/' not in html:
        sys.exit('build_web: placeholders __VERSION__ or /*CL*/[]/*CL*/ missing in index.html')
    cl = json.load(open(a.changelog, encoding='utf-8')) if os.path.exists(a.changelog) else []
    html = (html.replace('__VERSION__', version)
                .replace('/*CL*/[]/*CL*/', json.dumps(cl[::-1], ensure_ascii=False))
                .replace('__BUILD_DATE__', datetime.datetime.now().strftime('%d-%m-%Y %H:%M')))
    if html.count(KERN_PLEK) != 1:
        sys.exit('build_web: de plek voor de kern (' + KERN_PLEK + ') moet precies één keer in index.html staan')
    html = html.replace(KERN_PLEK, kern_blok())
    if html.count(FAVICON_PLEK) != 1:
        sys.exit('build_web: de plek voor het favicon (' + FAVICON_PLEK + ') moet precies één keer in index.html staan')
    html = html.replace(FAVICON_PLEK, favicon())
    if html.count(LIB_PLEK) != 1:
        sys.exit('build_web: de plek voor persistence.js (' + LIB_PLEK + ') moet precies één keer in index.html staan')
    html = html.replace(LIB_PLEK, open(os.path.join(ROOT, 'tools', 'lib', 'persistence.js'), encoding='utf-8').read().rstrip('\n'))
    # Feedback belongs to the shell. Load it after the game registry and before accessibility collects the dialogs.
    web_dir = os.path.join(ROOT, 'app', 'src', 'main', 'web')
    for filename, marker in [('feedback.css', '/* APP_SUPPORT_CSS_END */'), ('feedback.js', 'Shell.init();')]:
        if html.count(marker) != 1:
            sys.exit(f'build_web: verwacht één invoegpunt voor {filename}: {marker}')
        with open(os.path.join(web_dir, filename), encoding='utf-8') as src:
            html = html.replace(marker, src.read() + '\n' + marker)
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    tmp = a.out + '.tmp.html'
    open(tmp, 'w', encoding='utf-8').write(html)

    mini = os.path.join(ROOT, 'node_modules', '.bin', 'html-minifier-terser')
    if not a.no_minify and os.path.exists(mini):
        subprocess.run([mini, '--collapse-whitespace', '--conservative-collapse', '--remove-comments', '--minify-css', 'true',
                        '--minify-js', '{"compress":{"passes":2},"mangle":true,"format":{"comments":false}}',
                        '-o', a.out, tmp], check=True)
        os.remove(tmp)
    else:
        if not a.no_minify:
            print('build_web: html-minifier-terser not installed (run `npm ci`), writing unminified output', file=sys.stderr)
        shutil.move(tmp, a.out)

    # sanity: the last <script> must be valid JavaScript
    out = open(a.out, encoding='utf-8').read()
    if 'RENES-SPELLETJES-UI' not in out:  # the kern Updater only accepts a downloaded interface with this mark
        sys.exit('build_web: merkteken RENES-SPELLETJES-UI ontbreekt')
    scripts = re.findall(r'<script>(.*?)</script>', out, re.S)
    if scripts and shutil.which('node'):
        chk = os.path.join(os.path.dirname(a.out), 'check.js')
        open(chk, 'w', encoding='utf-8').write(scripts[-1])
        r = subprocess.run(['node', '--check', chk], capture_output=True, text=True)
        os.remove(chk)
        if r.returncode:
            sys.exit('build_web: JavaScript syntax error\n' + r.stderr[-2000:])
    print(f'build_web: {os.path.relpath(a.out, ROOT)} v{version} ({len(out):,} bytes)')


if __name__ == '__main__':
    main()
