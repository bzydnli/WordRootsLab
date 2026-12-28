const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const sources=['data.js',...fs.readdirSync('.').filter(x=>x.startsWith('family-')&&x.endsWith('.js')),'translation.js','app.js'].map(x=>fs.readFileSync(x,'utf8')).join('\n');
class Mock {
 constructor(attrs={}){this.attrs=attrs;this.id=attrs.id;this.className=attrs.class||'';this.dataset={};this.style={};this.value='';this.textContent='';this.hidden=false;this.disabled=false;this._html='';this.classes=new Set(this.className.split(' '));this.classList={toggle:(c,on)=>on?this.classes.add(c):this.classes.delete(c),add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)};for(const [k,v] of Object.entries(attrs))if(k.startsWith('data-'))this.dataset[k.slice(5)]=v}
 set innerHTML(h){this._html=h;if(this.id==='app'||this.id==='privateTranslation'){if(this.id==='app')dynamic=[];else dynamic=dynamic.filter(x=>!['translateNotes','translationOutput'].includes(x.id));for(const m of h.matchAll(/<([a-z]+)\b([^>]*?)>/gi)){const a={};for(const x of m[2].matchAll(/([\w-]+)="([^"]*)"/g))a[x[1]]=x[2];if(a.id||a.class||a['data-word']||a['data-cue']){const e=new Mock(a);dynamic.push(e)}}}}
 get innerHTML(){return this._html}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(){}
 scrollIntoView(){}
 querySelector(){return null}
 insertAdjacentHTML(){}
}
let dynamic=[];const statics=['app','toast','navHome','navLibrary','openSettings','settings','trVoice','enVoice','rate','testTr','testEn','themeToggle','navConnections','translateSettings','translateEndpoint','translateAccess','translateTest','saveTranslation','testTranslation'].map(id=>new Mock({id}));
const stored=new Map();
const doc={documentElement:{dataset:{}},getElementById:id=>[...dynamic,...statics].find(e=>e.id===id)||null,querySelectorAll:s=>{if(s==='[data-word],[data-cue]')return dynamic.filter(e=>e.dataset.word||e.dataset.cue);if(s.startsWith('.'))return dynamic.filter(e=>e.classes.has(s.slice(1)));return []},querySelector:()=>null};
const ctx={document:doc,window:{scrollTo(){},addEventListener(){}},location:{hash:'#/root/spec-spect'},console,localStorage:{getItem:k=>stored.has(k)?stored.get(k):null,setItem:(k,v)=>stored.set(k,v)},setTimeout,clearTimeout,matchMedia:()=>({matches:true})};
vm.createContext(ctx);vm.runInContext(sources,ctx);
function route(id){ctx.location.hash='#/root/spec-spect'+(id?'/'+id:'');vm.runInContext('render()',ctx)}
function get(id){return doc.getElementById(id)}
function count(){return doc.querySelectorAll('.step').filter(x=>!x.hidden).length}
assert.equal(count(),1);assert.ok(get('app').innerHTML.includes('Kökün geçmişi'));
const data=vm.runInContext('families',ctx);assert.equal(data.length,5);let pages=0;
for(const f of data){
 ctx.location.hash='#/root/'+f.id;vm.runInContext('render()',ctx);assert.ok(get('app').innerHTML.includes(f.rootForms));assert.ok(get('app').innerHTML.includes('İngilizce metni göster'));
 for(const w of [...f.words,...f.extra]){
  ctx.location.hash='#/root/'+f.id+'/'+w.id;vm.runInContext('render()',ctx);assert.equal(count(),1);assert.equal(doc.querySelectorAll('.step').length,6);assert.ok(get('app').innerHTML.includes('İngilizce metni göster'));assert.equal(get('translateNotes'),null);
  for(let i=0;i<4;i++)get('next').onclick();assert.equal(get('step-4').hidden,false);get('notes').value='Kendi notum '+w.word;get('notes').oninput();assert.equal(get('mode'),null);assert.equal(count(),1);vm.runInContext('render()',ctx);assert.equal(get('notes').value,'Kendi notum '+w.word);assert.equal(get('step-4').hidden,false);pages++;
 }
 ctx.location.hash='#/root/'+f.id+'/review';vm.runInContext('render()',ctx);assert.equal(doc.querySelectorAll('.step').length,4);
 ctx.location.hash='#/root/'+f.id+'/explore';vm.runInContext('render()',ctx);assert.ok(get('app').innerHTML.includes('Aileyi keşfet'));assert.ok(get('app').innerHTML.includes(f.extra[0].word))
}
for(const hash of ['#/','#/library','#/connections']){ctx.location.hash=hash;vm.runInContext('render()',ctx);assert.ok(get('app').innerHTML.length>200)}
assert.equal(vm.runInContext("searchLibrary('INTROSPECTION').words[0].w.word",ctx),'Introspection');
assert.equal(vm.runInContext("searchLibrary('saygi').words.some(r=>r.w.word==='Respect')",ctx),true);
assert.equal(vm.runInContext("searchLibrary('postpone').words[0].w.word",ctx),'Postpone');
get('themeToggle').onclick();assert.equal(doc.documentElement.dataset.appearance,'dark');assert.equal(JSON.parse(stored.get('wordroots-v2:appearance')),'dark');get('themeToggle').onclick();assert.equal(doc.documentElement.dataset.appearance,'light');
route('perspective');assert.equal(get('translateNotes'),null);
ctx.location.hash='#/personal';vm.runInContext('render()',ctx);assert.ok(get('privateForm'));assert.ok(!get('testPrivate'));
vm.runInContext("applySession('https://sample.workers.dev/translate',{authenticated:true,token:'wr1.mock'},true)",ctx);
route('perspective');assert.ok(get('translateNotes'));assert.ok(get('translationOutput'));
assert.ok(stored.get('wordroots-v2:private-translation-v1').includes('wr1.mock'));
vm.runInContext('disconnectPrivate()',ctx);assert.equal(get('translateNotes'),null);assert.equal(JSON.parse(stored.get('wordroots-v2:private-translation-v1')),null);
console.log('PASS:',pages,'word routes, 5 roots/explore/review, chapter memory, saved notes, theme and search, connections.');

let tested=0;
for(const f of data)for(const w of f.words){
 ctx.location.hash='#/root/'+f.id+'/'+w.id;vm.runInContext('render()',ctx);
 const opts=doc.querySelectorAll('.pick');assert.equal(opts.length,2);
 for(const option of opts){option.onclick();assert.ok(get('why').innerHTML.includes('spoken'));assert.ok(!get('why').innerHTML.includes('___'))}
 tested++;
}
console.log('PASS:',tested,'context comparisons and both feedback paths');

let stories=0;
for(const f of data){
 const words=[...f.words,...f.extra];
 for(const w of words)for(const field of ['patterns','examples']){
 const vals=w[field].map(x=>x[0].toLowerCase().replace(/[.!?]+$/,''));
 assert.ok(new Set(vals).size>=6,w.id+' '+field);
 }
 assert.ok(f.readings.length>=5);
 assert.ok(f.readings.reduce((n,r)=>n+(r[1].match(/[.!?]/g)||[]).length,0)>=20);
 ctx.location.hash='#/root/'+f.id+'/review';vm.runInContext('render()',ctx);
 assert.equal(doc.querySelectorAll('.review-item').length,words.length);
 assert.equal(doc.querySelectorAll('.listen').length,f.readings.length);
 assert.ok(!get('app').innerHTML.includes('Tüm bağlantıları gör'));
 assert.ok(get('app').innerHTML.includes('<mark>'));
 vm.runInContext('jumpStep(2)',ctx);assert.equal(get('step-2').hidden,false);
 assert.ok(get('app').innerHTML.includes('Türkçesini göster'));
 for(const r of f.readings){assert.equal(r.length,3);assert.ok(r[2].length>50);stories++}
}
console.log('PASS:',stories,'bilingual readings, all summaries, minimum 6 patterns and 6 examples per word.');
