'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=(k,fallback)=>{try{const v=localStorage.getItem('wordroots-v2:'+k);return v===null?fallback:JSON.parse(v)}catch{return fallback}};
const put=(k,v)=>{try{localStorage.setItem('wordroots-v2:'+k,JSON.stringify(v))}catch{}};
const en=text=>({text,lang:'en-US'});
const route=(f,w)=>'#/root/'+f.id+(w?'/'+w.id:'');
const speaker='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const synth=window.speechSynthesis;
let voices=[],prefs=get('voices',{en:'',rate:.95}),completed=get('completed',{}),last=get('last',null),activePage=null,lessonSteps=[],active=0,shown=0,progressive=false,playing=false,serial=0,currentCue=null,subIndex=-1,toastTimer;
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2200)}
function nice(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function done(f,w){return !!completed[route(f,w)]}
function doneCount(f){return f.words.filter(w=>done(f,w)).length}
function map(f,links=false){
 const n=f.words.length,W=620,H=390,cx=310,cy=195,rx=224,ry=138;
 const ps=f.words.map((w,i)=>{let a=-Math.PI/2+2*Math.PI*i/n;return {w,x:cx+rx*Math.cos(a),y:cy+ry*Math.sin(a)}});
 return '<svg class="root-map" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(f.name+' kelime ailesi')+'"><ellipse class="orbit" cx="310" cy="195" rx="224" ry="138"/><ellipse class="orbit" cx="310" cy="195" rx="154" ry="100"/>'+ps.map(p=>'<line class="map-line" x1="310" y1="195" x2="'+p.x+'" y2="'+p.y+'"/>').join('')+'<circle class="center" cx="310" cy="195" r="77"/><text class="center-title" x="310" y="190" text-anchor="middle">'+esc(f.name)+'</text><text class="center-meaning" x="310" y="214" text-anchor="middle">'+esc(f.meaning.split(',')[0])+'</text>'+ps.map(p=>{const core='<rect x="'+(p.x-88)+'" y="'+(p.y-29)+'" width="176" height="58" rx="14"/><text x="'+p.x+'" y="'+(p.y-3)+'" text-anchor="middle">'+esc(p.w.word)+'</text><text class="direction" x="'+p.x+'" y="'+(p.y+15)+'" text-anchor="middle">'+esc(p.w.id==='respect'?'Saygı, dikkate alma':p.w.id==='suspect'?'Şüphe, tahmin':p.w.id==='prospect'?'Gelecek olanakları':p.w.direction)+'</text>';return links?'<a class="node" data-word="'+esc(p.w.id)+'" href="'+route(f,p.w)+'" aria-label="'+esc(p.w.word)+' kelimesine git">'+core+'</a>':'<g class="node" data-word="'+esc(p.w.id)+'">'+core+'</g>'}).join('')+'</svg>';
}
function card(f){let count=doneCount(f);return '<a class="root-card" href="'+route(f)+'"><span class="label">LATİNCE · KELİME AİLESİ</span><h3>'+esc(f.name)+'</h3><p>'+esc(f.meaning)+'</p><div class="chips">'+f.words.map(w=>'<span class="chip" data-theme="'+esc(w.id)+'">'+esc(w.word)+'</span>').join('')+'</div><div class="track"><div class="fill" style="width:'+(100*count/f.words.length)+'%"></div></div><div class="bottom"><span>'+f.words.length+' kelime · '+count+' öğrenildi</span><span>Keşfet ↗</span></div></a>'}
function renderHome(){const f=families[0],count=families.reduce((a,b)=>a+b.words.length,0);$('app').innerHTML='<section class="hero wrap"><div><span class="label">ETİMOLOJİ · KELİME KÖKLERİ</span><h1>Kelimeleri<br>ezberleme.<br><em>Köklerini keşfet.</em></h1><p>Kelimelerin kökenlerini, tarihsel anlam gelişimlerini ve günümüz İngilizcesindeki kullanımlarını keşfet.</p><div class="hero-actions"><a class="primary" href="#/library">Kökleri keşfet</a>'+(last&&last.startsWith('#/root/')?'<a class="outline" href="'+esc(last)+'">Kaldığın yerden devam et</a>':'<a class="outline" href="'+route(f)+'">Kökü keşfet</a>')+'<span class="micro">'+families.length+' kök ailesi · '+count+' ana kelime</span></div></div><div class="hero-map">'+map(f,true)+'<div class="map-caption">Bir kök. Birbirine bağlı kelimeler. Farklı düşünceler.</div></div></section><section class="section wrap"><div class="section-head"><div><span class="label">KÖK KÜTÜPHANESİ</span><h2>Kelime ailelerini keşfet</h2><p>Ortak kökleri ve farklı anlamları birlikte keşfet.</p></div><a class="outline" href="#/library">Tüm kökler</a></div><div class="root-grid">'+families.map(card).join('')+'</div></section>'}
const searchNormalize=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/ı/g,'i').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const searchMatches=(tokens,values)=>{const haystack=searchNormalize(values.flat(Infinity).filter(v=>v!=null).join(' '));return tokens.every(t=>haystack.includes(t))};
function searchLibrary(query){
 const q=searchNormalize(query),tokens=q.split(/\s+/).filter(Boolean);
 if(!tokens.length)return {roots:families,words:[]};
 const roots=families.filter(f=>searchMatches(tokens,[f.name,f.id,f.latin,f.meaning]));
 const words=families.flatMap(f=>f.words.filter(w=>searchMatches(tokens,[w.word,w.id,w.direction,w.historical,w.insight,w.meaning,w.latinForms,w.patterns,w.examples])).map(w=>({f,w})));
 const score=w=>{const title=searchNormalize(w.word);return title===q?0:title.startsWith(q)?1:title.includes(q)?2:3};
 words.sort((a,b)=>score(a.w)-score(b.w));
 return {roots,words};
}
function wordResult(f,w){return '<a class="word-result" data-theme="'+esc(w.id)+'" href="'+route(f,w)+'"><div class="result-symbol" aria-hidden="true">'+esc(w.word.charAt(0))+'</div><div><span class="result-family">'+esc(f.name)+'</span><h3>'+esc(w.word)+'</h3><p>'+esc(w.direction)+'</p></div><span class="result-arrow" aria-hidden="true">↗</span></a>'}
function renderLibrary(){
 const total=families.reduce((n,f)=>n+f.words.length,0);
 $('app').innerHTML='<section class="wrap library-head"><span class="label">KÖK KÜTÜPHANESİ</span><h1>Bir kökten yüzlerce bağlantıya.</h1><p>Öğrenmek istediğin bir kök veya kelimeyi seç.</p><div class="search-wrap"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5" stroke-linecap="round"/></svg><input type="search" id="search" class="search" placeholder="Kök, kelime veya anlam ara..." aria-label="Kök veya kelime ara" autocomplete="off" spellcheck="false"><button class="search-clear" id="clearSearch" aria-label="Aramayı temizle" hidden>×</button></div><div class="search-status" id="searchStatus" role="status" aria-live="polite"></div></section><section class="wrap section library-results"><div id="rootGrid" class="search-results"></div></section>';
 const input=$('search'),clear=$('clearSearch');
 const update=()=>{const query=input.value.trim(),result=searchLibrary(query);clear.hidden=!query;
 if(!query){$('searchStatus').textContent=families.length+' kök ailesi · '+total+' kelime';$('rootGrid').innerHTML='<div class="root-grid">'+result.roots.map(card).join('')+'</div>';return}
 const count=result.roots.length+result.words.length;
 $('searchStatus').textContent=count?count+' sonuç bulundu':'Sonuç bulunamadı';
 $('rootGrid').innerHTML=count?(result.words.length?'<h2 class="result-heading">Kelimeler <span>'+result.words.length+'</span></h2><div class="word-results">'+result.words.map(({f,w})=>wordResult(f,w)).join('')+'</div>':'')+(result.roots.length?'<h2 class="result-heading">Kök aileleri <span>'+result.roots.length+'</span></h2><div class="root-grid">'+result.roots.map(card).join('')+'</div>':''):'<div class="empty search-empty"><b>Bu aramayla eşleşen bir kelime bulunamadı.</b><p>Farklı bir kelime, kök veya Türkçe anlam dene.</p></div>';
 };
 input.oninput=update;input.onsearch=update;clear.onclick=()=>{input.value='';update();input.focus()};update()
}
const paragraph=t=>'<p>'+esc(t)+'</p>';
const section=(title,html,chunks,extra={})=>({title,html,chunks,...extra});
const paragraphs=ps=>ps.map((t,i)=>'<p'+(i===ps.length-1&&t.startsWith('Temel düşünce')?' class="root-thought"':'')+'>'+esc(t)+'</p>').join('');
const sourceLink=url=>'<p class="source-note"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Etimoloji kaynağı ↗</a></p>';
function rootSteps(f){
 return [section('Kökün geçmişi','<div class="latin-inline">Latince <b>specere</b> (spekere) · <b>spectare</b> (spektare) · Hint-Avrupa <b>*spek-</b> (spek)</div>'+paragraphs(f.story)+sourceLink(f.source),[],{art:map(f,true),caption:'SPEC / SPECT kelime ailesi'})]
}
function flowArt(w){
 const nodes={
 respect:[['Dönüp bakmak'],['Dikkate almak'],['Saygı duymak','Gözetmek','İlgili olmak']],
 expect:[['Bakmak, gözlemek'],['Gerçekleşmesini beklemek'],['Öngörmek','Beklenti taşımak']],
 suspect:[['Gizlice, kuşkuyla bakmak'],['Güvenilirliğini sorgulamak'],['Şüphelenmek','Tahmin etmek','Şüpheli kişi']],
 prospect:[['İleriye ve uzağa bakmak'],['Geleceği değerlendirmek'],['Olasılık','Olanak','Potansiyel aday']]
 };
 if(w.id==='perspective'){
 return '<svg class="scene-art meaning-art" viewBox="0 0 520 320" role="img" aria-label="Doğrusal perspektif: uzaklaşan paralel çizgiler kaçış noktasında birleşir."><rect width="520" height="320" rx="16" fill="#f0ecff"/><path d="M25 125H495" stroke="#a597d5" stroke-dasharray="5 7" opacity=".45"/><path d="M20 294 260 125 500 294M84 294 260 125 436 294M156 294 260 125 364 294" stroke="#9275dc" stroke-width="1.5" fill="none"/><path d="M95 241H425M154 200H366M202 167H318M234 144H286" stroke="#9275dc" opacity=".5"/><path d="M34 75H120V263H34ZM145 94H198V206H145ZM216 111H244V164H216Z" fill="#c0b0f5" stroke="#7150d2" stroke-width="1.5"/><path d="M120 75 260 125M120 263 260 125M198 94 260 125M198 206 260 125" fill="none" stroke="#7150d2" stroke-dasharray="4 6" opacity=".5"/><circle cx="260" cy="125" r="5" fill="#f08a48"/><path d="M263 122 300 82" stroke="#bd5e21"/><text x="307" y="77" fill="#a34e1d" font-size="15">Kaçış noktası</text><text x="29" y="307" font-size="12" fill="#574879">Yakın</text><text x="268" y="151" font-size="12" fill="#574879">Uzak</text></svg>';
 }
 const levels=nodes[w.id];return '<div class="meaning-flow" role="img" aria-label="'+esc(levels.flat().join(' → '))+'">'+levels.map((level,i)=>'<div class="meaning-level level-'+i+'">'+level.map(t=>'<div class="meaning-node">'+esc(t)+'</div>').join('')+'</div>'+(i<levels.length-1?'<div class="meaning-connector" aria-hidden="true">↓</div>':'')).join('')+'</div>';
}
function prefixCard(w){return '<div class="prefix-parts"><div><b>'+esc(w.prefix)+'</b><span>'+esc(w.prefixMeaning)+'</span></div><span class="prefix-plus">+</span><div><b>'+esc(w.base)+'</b><span>'+esc(w.baseMeaning)+'</span></div></div><div class="latin-inline">Latince: <b>'+esc(w.latinForms)+'</b></div>'}
function soundButton(text,label='İngilizce telaffuzu dinle'){return '<button class="icon-btn english-audio" data-en="'+esc(text)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+speaker+'</button>'}
function bilingualList(items){return '<div class="phrase-list patterns">'+items.map(p=>'<div class="phrase"><div><strong lang="en">'+esc(p[0])+'</strong><span>'+esc(p[1])+'</span></div>'+soundButton(p[0])+'</div>').join('')+'</div>'}
function exampleList(items){return '<div class="example-list">'+items.map((p,i)=>'<article class="example-card"><div class="example-number">'+String(i+1).padStart(2,'0')+'</div><div class="example-copy"><p>'+esc(p[1])+'</p><details class="example-reveal"><summary><span class="open-label">İngilizcesini gör</span><span class="close-label">İngilizceyi gizle</span></summary><div class="example-en"><strong lang="en">'+esc(p[0])+'</strong>'+soundButton(p[0],'İngilizce cümleyi dinle')+'</div></details></div></article>').join('')+'</div>'}
function compareList(w){return w.compare?'<div class="compare-list">'+w.compare.map(p=>'<div class="compare-item"><div><b lang="en">'+esc(p[0])+'</b>'+soundButton(p[0])+'</div><p>'+esc(p[1])+'</p></div>').join('')+'</div>':''}
function formList(w){return w.forms?'<div class="compare-list">'+w.forms.map(p=>'<div class="compare-item"><div><b>'+esc(p[0])+' · '+esc(p[1])+'</b>'+soundButton(p[3])+'</div><p>'+esc(p[2])+'</p></div>').join('')+'</div>':''}
function wordSteps(f,w){
 return [
 section('Kelimenin gelişimi',prefixCard(w)+paragraphs(w.origin)+sourceLink(w.source),[],{art:flowArt(w),caption:w.id==='perspective'?'Doğrusal perspektif: nesnelerin görünümü uzaklığa ve bakış noktasına göre değişir.':'Tarihsel anlamdan günümüz anlamlarına'}),
 section('Zihninde oluşturman gereken anlam',paragraphs(w.mind)+compareList(w)+formList(w)+(w.contrast?'<div class="contrast-example">'+paragraph(w.contrast[1])+'<div class="example-en"><strong lang="en">'+esc(w.contrast[0])+'</strong>'+soundButton(w.contrast[0])+'</div></div>':''),[]),
 section('Kullanım kalıpları',bilingualList(w.patterns),[]),
 section('Türkçede hangi düşüncelerimizi ifade eder?',exampleList(w.examples),[],{caption:'Önce Türkçe cümleyi oku, İngilizcesini düşün ve ardından karşılığını aç.'}),
 section('Kendi cümlelerini kur',paragraph(w.prompt)+'<textarea class="notes" id="notes" aria-label="Kendi Türkçe cümlelerin" placeholder="Kendi Türkçe cümlelerini buraya yaz…"></textarea><div class="note-actions"><button class="outline" id="copyNotes">Cümleleri kopyala</button><span class="micro">Notların bu cihazda saklanır.</span></div>',[],{practice:true})
 ];
}
const reviewRoute=f=>route(f)+'/review';
function reviewSteps(f){return [
 section('Kelime ailesini birlikte değerlendirme',paragraph(f.reviewStory)+'<div class="review-list">'+f.words.map(w=>'<div class="review-item"><div><a href="'+route(f,w)+'"><b lang="en">'+esc(w.word)+'</b></a>'+soundButton(w.word)+'</div><p><span>Tarihsel anlam</span>'+esc(w.historical)+'</p><p><span>Günümüz İngilizcesi</span>'+esc(w.insight)+'</p></div>').join('')+'</div>',[],{art:map(f,true),caption:'SPEC / SPECT kelime ailesi'}),
 section('Kendi cümlelerin',paragraph(f.practice)+paragraph(f.review)+'<textarea class="notes" id="notes" aria-label="Serbest düşünceler" placeholder="Beş kelimeyle kendi cümlelerini yaz…"></textarea><div class="note-actions"><button class="outline" id="copyNotes">Cümleleri kopyala</button><span class="micro">Notların bu cihazda saklanır.</span></div>',[],{practice:true})
]}
function renderLesson(f,w,review=false){
 activePage={f,w,review};lessonSteps=review?reviewSteps(f):w?wordSteps(f,w):rootSteps(f);active=0;shown=0;progressive=true;
 const here=review?reviewRoute(f):route(f,w);last=here;put('last',here);
 const order=[{name:'Kök',href:route(f)},...f.words.map(x=>({name:x.word,href:route(f,x),theme:x.id,done:done(f,x)})),{name:'Özet',href:reviewRoute(f)}];
 const index=order.findIndex(x=>x.href===here),next=order[index+1],prev=order[index-1];
 const stepLabels=w?['Köken','Anlam','Kalıplar','Örnekler','Kendi cümlelerim']:review?['Özet','Kendi cümlelerim']:['Kökün geçmişi'];
 $('app').innerHTML='<div class="story-shell wrap" data-theme="'+esc(w?w.id:'root')+'"><div class="story-top"><a class="crumb" href="#/library">‹ Kök kütüphanesi</a><span class="story-kicker">'+esc(f.name)+' · '+(index+1)+' / '+order.length+'</span></div><nav class="journey-nav" aria-label="Kelime ailesi">'+order.map(x=>'<a href="'+x.href+'" data-theme="'+esc(x.theme||'root')+'" class="'+(x.href===here?'active':'')+'" '+(x.href===here?'aria-current="page"':'')+'>'+esc(x.name)+(x.done?' <span class="check">✓</span>':'')+'</a>').join('')+'</nav><header class="story-head"><div><span class="label">'+(review?'KELİME AİLESİ':w?esc(w.direction):'LATİNCE KÖK')+'</span><h1>'+esc(review?'Özet':w?w.word:f.name)+'</h1>'+(w?'<p class="word-meta">'+esc(w.meta)+'</p>':'')+'</div>'+(w?'<button class="outline" id="pronounce">'+speaker+' Telaffuz</button>':'')+'</header><div class="story-controls" aria-label="İçerik görünümü"><button class="outline mode" id="mode">Tüm metin</button><button class="outline" id="stopAudio" hidden>■ Sesi durdur</button><span class="voice-status" id="voiceStatus" role="status"></span><div class="player-progress"><div class="track"><div id="playFill" class="fill"></div></div><span id="playCount"></span></div></div>'+(lessonSteps.length>1?'<nav class="chapter-nav" aria-label="Kelime bölümleri">'+stepLabels.map((label,i)=>'<button class="chapter-tab" data-i="'+i+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(label)+'</button>').join('')+'</nav>':'')+'<div class="story-scenes" id="steps">'+lessonSteps.map((s,i)=>'<section class="step story-step '+(s.art?'illustrated':'letter')+'" id="step-'+i+'" data-step="'+i+'">'+(s.art?'<figure class="scene-figure">'+s.art+'<figcaption>'+esc(s.caption||'')+'</figcaption></figure>':'')+'<div class="scene-copy"><div class="scene-index"><span>BÖLÜM '+String(i+1).padStart(2,'0')+'</span></div><h2>'+esc(s.title)+'</h2>'+(!s.art&&s.caption?'<p class="scene-caption">'+esc(s.caption)+'</p>':'')+s.html+'</div></section>').join('')+'</div><div class="scene-nav"><button class="outline" id="prev">‹ Önceki bölüm</button><div class="scene-dots">'+lessonSteps.map((s,i)=>'<button class="scene-dot" data-i="'+i+'" aria-label="Bölüm '+(i+1)+'"></button>').join('')+'</div><button class="primary" id="next">Sonraki bölüm ›</button></div><div class="lesson-end">'+(prev?'<a class="outline" href="'+prev.href+'">‹ '+esc(prev.name)+'</a>':'<a class="outline" href="#/library">Kütüphaneye dön</a>')+(w?'<button class="outline" id="markDone">'+(done(f,w)?'✓ Tamamlandı':'✓ Kelimeyi tamamladım')+'</button>':'')+(next?'<a class="primary" id="nextStory" href="'+next.href+'">'+esc(next.name)+' →</a>':'<a class="primary" href="#/library">Kütüphaneye dön →</a>')+'</div></div>';
 $('stopAudio').onclick=()=>{stop();setStatus('')};
 $('prev').onclick=()=>jumpStep(Math.max(0,active-1));
 $('next').onclick=()=>{if(active===lessonSteps.length-1){if(next){if(w)markDone(f,w);location.hash=next.href}else location.hash='#/library';return}jumpStep(active+1)};
 $('mode').onclick=()=>{progressive=!progressive;updateUI()};
 document.querySelectorAll('.scene-dot').forEach(b=>b.onclick=()=>jumpStep(+b.dataset.i));
 document.querySelectorAll('.chapter-tab').forEach(b=>b.onclick=()=>jumpStep(+b.dataset.i));
 document.querySelectorAll('.english-audio').forEach(b=>b.onclick=()=>preview([en(b.dataset.en)]));
 if(w){$('pronounce').onclick=()=>preview([en(w.id==='suspect'?'I suspect it.':w.word)]);$('markDone').onclick=()=>markDone(f,w)}
 if($('notes')){$('notes').value=get('note:'+here,'');$('notes').oninput=()=>put('note:'+here,$('notes').value);$('copyNotes').onclick=async()=>{try{await navigator.clipboard.writeText($('notes').value);toast('Cümlelerin kopyalandı.')}catch{$('notes').select();toast('Metin seçildi; kopyalayabilirsin.')}}}
 updateUI();
}
function markDone(f,w){completed[route(f,w)]=true;put('completed',completed);const b=$('markDone');if(b)b.textContent='✓ Tamamlandı';const nav=document.querySelector('.journey-nav a.active');if(nav&&!nav.querySelector('.check'))nav.insertAdjacentHTML('beforeend','<span class="check"> ✓</span>')}
function updateUI(){if(!activePage||!$('mode'))return;document.querySelectorAll('.step').forEach((el,i)=>{el.hidden=progressive&&i!==active;el.classList.toggle('active',i===active)});document.querySelectorAll('.scene-dot').forEach((el,i)=>{el.classList.toggle('active',i===active);el.setAttribute('aria-current',i===active?'step':'false')});document.querySelectorAll('.chapter-tab').forEach((el,i)=>{el.classList.toggle('active',i===active);el.setAttribute('aria-current',i===active?'step':'false')});$('stopAudio').hidden=!playing;$('mode').textContent=progressive?'Tüm metin':'Bölüm bölüm';$('prev').disabled=active===0;const lastScene=active===lessonSteps.length-1;const nextStory=$('nextStory');$('next').textContent=lastScene?(nextStory?nextStory.textContent:'Kütüphaneye dön →'):'Sonraki bölüm ›';$('playFill').style.width=((active+1)/lessonSteps.length*100)+'%';$('playCount').textContent=(active+1)+' / '+lessonSteps.length;document.querySelectorAll('[data-word],[data-cue]').forEach(el=>el.classList.toggle('active',currentCue!==null&&(el.dataset.word===currentCue||el.dataset.cue===currentCue)))}
function setStatus(t){if($('voiceStatus'))$('voiceStatus').textContent=t}
function stop(){serial++;if(synth)synth.cancel();playing=false;updateUI()}
function showSection(i,scroll=true){active=i;shown=Math.max(shown,i);updateUI();if(scroll)$('step-'+i)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}
function jumpStep(i){stop();setStatus('');showSection(i)}
function voiceList(){voices=synth?synth.getVoices():[];const enEl=$('enVoice'),ls=voices.filter(v=>v.lang.toLowerCase().startsWith('en'));enEl.innerHTML='<option value="">Varsayılan İngilizce ses</option>'+ls.map(v=>'<option value="'+esc(v.voiceURI)+'">'+esc(v.name)+' · '+esc(v.lang)+'</option>').join('');enEl.value=ls.some(v=>v.voiceURI===prefs.en)?prefs.en:'';$('rate').value=String(prefs.rate)}
function chooseVoice(){return voices.find(v=>v.voiceURI===prefs.en&&v.lang.toLowerCase().startsWith('en'))||voices.find(v=>v.lang.toLowerCase()==='en-us')||voices.find(v=>v.lang.toLowerCase().startsWith('en'))}
function preview(chunks){stop();const token=serial;const text=chunks.filter(c=>c.lang==='en-US').map(c=>c.text).join(' ');if(!text)return;if(!synth||!window.SpeechSynthesisUtterance){toast('Tarayıcı İngilizce telaffuzu desteklemiyor.');return}const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=Number(prefs.rate)||.95;const voice=chooseVoice();if(voice)u.voice=voice;playing=true;updateUI();setStatus('İngilizce telaffuz…');u.onend=()=>{if(token!==serial)return;playing=false;updateUI();setStatus('')};u.onerror=e=>{if(token!==serial)return;playing=false;updateUI();setStatus('');if(e.error!=='canceled'&&e.error!=='interrupted')toast('İngilizce telaffuz oynatılamadı. Ses ayarlarını kontrol et.')};synth.speak(u)}
function render(){stop();activePage=null;let p=location.hash.replace(/^#\/?/,'').split('/');$('navHome').classList.toggle('active',!p[0]);$('navLibrary').classList.toggle('active',!!p[0]);if(p[0]==='root'){let f=families.find(x=>x.id===p[1]);if(f){const w=p[2]?f.words.find(x=>x.id===p[2]):null;if(!p[2]||w||p[2]==='review'){renderLesson(f,w,p[2]==='review');window.scrollTo(0,0);return}}}if(p[0]==='library')renderLibrary();else renderHome();window.scrollTo(0,0)}
$('openSettings').onclick=()=>{stop();voiceList();$('settings').showModal()};
$('enVoice').onchange=e=>{prefs.en=e.target.value;put('voices',prefs)};$('rate').onchange=e=>{prefs.rate=+e.target.value;put('voices',prefs)};
$('testEn').onclick=()=>preview([en('Perspective. From my perspective.')]);
$('settings').addEventListener('close',()=>stop());voiceList();if(synth){synth.addEventListener?.('voiceschanged',voiceList)}window.addEventListener('hashchange',render);window.addEventListener('pagehide',stop);render();
