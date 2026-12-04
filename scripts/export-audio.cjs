const fs = require('node:fs');
const vm = require('node:vm');
const data = fs.readFileSync('data.js', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');
const context = { window: {}, document: {}, console };
vm.createContext(context);
const code = data + '\n' + app.slice(0, app.indexOf("$('openSettings').onclick")) + '\n' +
  String.raw`JSON.stringify([...new Map(families.flatMap(f => [rootSteps(f), ...f.words.map(w => wordSteps(f, w)), reviewSteps(f), [{chunks:[tr(f.thought)]}]]).flat().flatMap(s => speechChunks(s.chunks)).filter(c => c.lang === 'tr-TR' && /[\p{L}\p{N}]/u.test(c.text)).map(c => [audioKey(c), { key: audioKey(c), lang: c.lang, text: c.text.trim() }])).values()])`;
const entries = JSON.parse(vm.runInContext(code, context));
if (!entries.length || entries.some(e => e.lang !== 'tr-TR')) throw new Error('Audio manifest empty or missing language');
fs.writeFileSync(process.argv[2] || 'audio-input.json', JSON.stringify(entries));
console.log('Unique audio segments:', entries.length);
