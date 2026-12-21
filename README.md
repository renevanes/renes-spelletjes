# Games

Android-app met spelletjes. Installeer de nieuwste APK uit de release
[App (APK)](https://github.com/renevanes/renes-spelletjes/releases/tag/app) — daarna werkt de app zichzelf bij vanuit
deze repository (`update/update.json`).

Of speel meteen in de browser: **[renevanes.github.io/renes-spelletjes](https://renevanes.github.io/renes-spelletjes/)**
(na elke release vanzelf bijgewerkt door GitHub Actions → *Webversie*; je voortgang blijft in die browser).

## Meedoen
Iedereen mag bijdragen — mensen én AI-agents (Codex, Claude Code, …). Lees **[CONTRIBUTING.md](CONTRIBUTING.md)** en
de werkafspraken in **[AGENTS.md](AGENTS.md)**. De broncode staat in `app/` (de hele web-app is
`app/src/main/assets/index.html`), spelbronnen in `games/`, tests in `tests/`.

Elke wijziging op `main` wordt automatisch getest, gebouwd, ondertekend en gepubliceerd (GitHub Actions → *Release*).
`update/` en `changelog.json` zijn de gepubliceerde versie: niet met de hand wijzigen.
