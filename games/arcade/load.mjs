// Loads the DOM-free core of an arcade game in Node: const { Core } = load('pn')
import fs from 'node:fs';
export const load = (id, files = ['core.js'], names = ['Core']) => new Function(files.map(f => fs.readFileSync(new URL(`../${id}src/${f}`, import.meta.url), 'utf8')).join('\n') + `;return {${names.join(',')}}`)();
