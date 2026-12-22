// Startbewaking: de vraag die MainActivity.pageLoaded aan een gedownloade interface stelt, moet 'ok' geven. Anders keurt de
// telefoon elke nieuwe versie na twee keer starten af en valt terug op de versie uit de APK (zo bleef 1.109 terugkomen).
import { readFileSync } from 'node:fs';
import { appBrowser, appPage } from './browser-util.mjs';
const java = readFileSync(new URL('../app/src/main/java/nl/rene/spelletjes/MainActivity.java', import.meta.url), 'utf8');
const vraag = java.match(/if \(code > 0\) web\.evaluateJavascript\("((?:[^"\\]|\\.)*)"/);
if (!vraag) throw new Error('startbewaking: de vraag in MainActivity.pageLoaded is niet gevonden');
const js = JSON.parse('"' + vraag[1] + '"');
const b = await appBrowser();
try {
  const { page, errors } = await appPage(b);
  const antwoord = await page.evaluate(js);
  if (antwoord !== 'ok' || errors.length) throw new Error(`startbewaking: antwoord '${antwoord}' op ${js}, fouten: ${errors.join(' | ') || 'geen'}`);
  console.log('startbewaking: ok');
} finally { await b.close(); }
