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
  for(let i=0;i<5;i++)get('next').onclick();assert.equal(get('step-5').hidden,false);get('notes').value='Kendi notum '+w.word;get('notes').oninput();assert.equal(get('mode'),null);assert.equal(count(),1);vm.runInContext('render()',ctx);assert.equal(get('notes').value,'Kendi notum '+w.word);assert.equal(get('step-5').hidden,false);pages++;
 }
 ctx.location.hash='#/root/'+f.id+'/review';vm.runInContext('render()',ctx);assert.equal(doc.querySelectorAll('.step').length,1);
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
console.log('PASS:',pages,'word routes, 5 roots/explore/readings, chapter memory, saved notes, theme and search, connections.');

let tested=0;
for(const f of data)for(const w of [...f.words,...f.extra]){
 ctx.location.hash='#/root/'+f.id+'/'+w.id;vm.runInContext('render()',ctx);
 const opts=doc.querySelectorAll('.pick');assert.equal(opts.length,2);
 for(const option of opts){option.onclick();assert.ok(get('why').innerHTML.includes('spoken'));assert.ok(!get('why').innerHTML.includes('___'))}
 tested++;
}
console.log('PASS:',tested,'context comparisons and both feedback paths');

ctx.window.history={replaceState(a,b,s){ctx.location.hash=s}};
for(const f of data){
 const path='#/root/'+f.id;
 assert(f.readings.length>=6);
 for(const r of f.readings){assert.equal(r.length,3);assert.ok(r[2].length>50);assert.ok(r[1].match(/[.!?]/g).length>=5)}
 for(const end of ['/life','/review','/review/life']){
  ctx.location.hash=path+end;vm.runInContext('render()',ctx);
  assert.equal(ctx.location.hash,path+'/life');assert.equal(doc.querySelectorAll('.listen').length,6);
  assert(!get('app').innerHTML.includes('Aile özeti'));
  assert(get('app').innerHTML.includes('Türkçesini göster'));
 }
 for(const w of [...f.words,...f.extra]){
  ctx.location.hash=path+'/'+w.id;
  vm.runInContext('render();jumpStep(4)',ctx);
  assert(!get('step-4').hidden);
  for(const [field,min] of [['patterns',6],['examples',8]]){
   assert(new Set(w[field].map(x=>x[0].toLowerCase().replace(/[.!?]+$/,''))).size>=min,w.id+' '+field);
  }
  assert.equal(doc.querySelectorAll('.example-card').length,w.examples.length);
  const html=get('app').innerHTML;
  assert(!/Bağlantılı kelimeler|Aile özeti|>Özet<|Kökler arası bağlantılar/.test(html));
  assert.equal(doc.querySelectorAll('.listen').length,6);
  const first=vm.runInContext('lessonSteps[4].html',ctx).split('</article>')[0];
  assert(first.toLowerCase().includes('<mark>'+w.id),w.id);
  get('next').onclick();assert(!get('step-5').hidden);assert.equal(get('notes').value,'Kendi notum '+w.word)
 }
 assert.equal(get('nextStory'),null);
}
console.log('PASS 91 readings in context, 5 final words, old links, notes');
ctx.location.hash='#/';
vm.runInContext('render()',ctx);
assert(get('app').innerHTML.includes('id="half"'));
assert(!get('app').innerHTML.split('class="wrap collection"')[0].includes('SPECT'));
let links=0;
for(const f of data){
 ctx.location.hash='#/root/'+f.id;vm.runInContext('render()',ctx);
 const count=vm.runInContext('treeGroups(activePage.f).length',ctx);
 const first=get('branches').innerHTML,words=[...f.words,...f.extra],seen=new Set();
 for(let i=0;i<count;i++){
  const svg=get('branches').innerHTML;
  const labels=Array.from(svg.matchAll(/data-word="([^"]+)"/g),x=>x[1]);
  assert(labels.length>0&&labels.length<=5);
  for(const id of labels){
   assert(svg.includes('href="#/root/'+f.id+'/'+id+'"'));
   assert(!seen.has(id));seen.add(id);links++
  }
  if(count>1)get('treeNext').onclick();
 }
 assert.equal(first,get('branches').innerHTML);
 assert(words.every(w=>seen.has(w.id)));
 if(count>1){get('treePrev').onclick();assert.notEqual(first,get('branches').innerHTML)}
}
console.log('PASS: permanent atlas, all family tree links and paging',links);
