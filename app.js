'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=(k,fallback)=>{try{const v=localStorage.getItem('wordroots-v2:'+k);return v===null?fallback:JSON.parse(v)}catch{return fallback}};
const put=(k,v)=>{try{localStorage.setItem('wordroots-v2:'+k,JSON.stringify(v))}catch{}};
const en=text=>({text,lang:'en-US'});
const route=(f,w)=>'#/root/'+f.id+(w?'/'+w.id:'');
const speaker='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const synth=window.speechSynthesis;
let voices=[],prefs=get('voices',{en:'',rate:.95}),completed=get('completed',{}),last=get('last',null),activePage=null,lessonSteps=[],active=0,shown=0,playing=false,serial=0,currentCue=null,subIndex=-1,toastTimer;
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2200)}
function nice(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function done(f,w){return !!completed[route(f,w)]}
const allWords=f=>[...f.words,...(f.extra||[])];
function doneCount(f){return allWords(f).filter(w=>done(f,w)).length}
// A common illustrated plate for the atlas and every root family.
function woodland(art,label,interactive=false){
 const sparks=[[56,101,7],[126,48,4],[534,71,9],[494,39,4],[557,244,6],[86,297,6],[34,228,4],[475,326,5],[170,91,5],[405,86,4]];
 return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="woodland" viewBox="0 0 600 430" role="${interactive?'group':'img'}" aria-label="${esc(label)}">
 <defs>
 <radialGradient id="canopy" cy=".4" r=".73"><stop stop-color="#507966"/><stop offset=".7" stop-color="#31584b"/><stop offset="1" stop-color="#214438"/></radialGradient>
 <linearGradient id="paper"><stop stop-color="#fcf2ca"/><stop offset=".72" stop-color="#fffbe9"/><stop offset="1" stop-color="#ceb987"/></linearGradient>
 <linearGradient id="bark"><stop stop-color="#c0965b"/><stop offset=".52" stop-color="#f3d89a"/><stop offset="1" stop-color="#d0ad70"/></linearGradient>
 <g id="leaflet"><path d="M0 0Q-22-17 0-42Q21-14 0 0"/><path d="M0 0Q-3-14 0-36M-1-10L6-19M-1-16L-7-24" stroke="#214c40" opacity=".68" stroke-width="1.1" fill="none"/></g>
 <g id="twig"><path d="M0 0Q7-22 0-53" fill="none" stroke="#e4d7a1" stroke-width="2"/>
 <use xlink:href="#leaflet" transform="translate(2 -10) rotate(-58) scale(.94)" fill="#a6cba1"/>
 <use xlink:href="#leaflet" transform="translate(3 -24) rotate(52) scale(.85)" fill="#d3df9e"/>
 <use xlink:href="#leaflet" transform="translate(3 -34) rotate(-42) scale(.7)" fill="#73b197"/>
 <use xlink:href="#leaflet" transform="translate(1 -49) rotate(8) scale(.83)" fill="#ebdfa5"/></g>
 <g id="star"><path fill="#f9df9b" d="M0-10Q1-1 7 0Q1 1 0 10Q-1 1-7 0Q-1-1 0-10"/></g>
 </defs>
 <rect width="600" height="430" fill="url(#canopy)"/>
 <g fill="none" stroke="#dfe7bf" stroke-width=".9" opacity=".33"><circle cx="300" cy="217" r="188"/><circle cx="300" cy="217" r="197" stroke-dasharray="1 6"/><ellipse cx="300" cy="217" rx="266" ry="127" transform="rotate(-13 300 217)" stroke-dasharray="2 5"/></g>
 ${Array.from({length:86},(_,i)=>`<circle cx="${(i*197)%570+15}" cy="${(i*i*23+11*i)%396+17}" r="${i%3===0?1.45:.85}" fill="#f7e8b4" opacity=".48"/>`).join('')}
 ${sparks.map(([x,y,r])=>`<use xlink:href="#star" transform="translate(${x} ${y}) scale(${r/7})"/>`).join('')}
 ${art}</svg>`
}
function sprigs(points){
 return points.map(([x,y,angle,size])=>`<use xlink:href="#twig" transform="translate(${x} ${y}) rotate(${angle}) scale(${size})"/>`).join('')
}
function branches(paths){
 return paths.map(([width,d])=>`<path d="${d}" stroke="#e8d096" stroke-width="${width}" stroke-linecap="round" fill="none"/>`).join('')
}
function atlasTree(){
 const side=`
 <path d="M306 299C275 250 308 220 258 199Q219 184 216 147C229 188 259 175 288 206Q278 169 291 147C283 204 316 235 306 299" fill="url(#bark)"/>
 ${branches([[6,'M296 254C275 214 202 276 156 192'],[4,'M242 235Q215 224 204 197'],[3,'M193 230Q169 235 135 222'],[4,'M268 199Q201 212 164 159'],[3,'M216 181Q193 154 210 126'],[3,'M288 173Q239 165 247 110'],[2,'M274 164Q263 116 288 99']])}
 ${sprigs([[145,225,-78,.77],[164,205,-59,1],[160,203,-13,.65],[182,227,-112,.65],[201,194,-51,.76],[203,193,4,.7],[217,165,-44,.95],[209,141,-6,.83],[235,185,2,.61],[249,138,-34,.91],[249,115,1,.77],[266,157,6,.68],[281,109,-9,.65],[211,233,-12,.59],[237,238,-119,.8],[262,234,-48,.68],[134,214,-33,.6]])}
 <g fill="#f4ce7b"><circle cx="176" cy="132" r="5"/><circle cx="115" cy="182" r="4"/><circle cx="240" cy="90" r="4"/><circle cx="203" cy="251" r="4"/></g>
 <path d="M301 325Q278 363 219 360T99 385M272 347Q258 378 204 396M247 360Q206 371 177 389M180 365Q147 357 116 369M298 341Q291 385 260 403M285 373L257 381M235 379L225 399M148 369Q136 377 134 391M219 360Q211 350 196 352M234 385Q218 382 208 389M266 354Q249 352 243 345" stroke="#dfbd7c" fill="none" stroke-width="2.4" stroke-linecap="round"/>
 <path d="M300 336C246 291 171 337 81 298L101 279Q205 304 300 318Z" fill="#183931" stroke="#dfbc7e" stroke-width="4"/>
 <path d="M300 330C240 280 187 332 92 293L113 269L300 311Z" fill="#e5c992"/>
 <path d="M300 324C241 276 183 323 103 287L140 258Q204 282 300 305Z" fill="#fff5d4" stroke="#b59e69"/>
 <path d="M300 319C235 270 198 314 118 279L156 244C201 273 252 241 300 296Z" fill="url(#paper)"/>
 ${[0,1,2,3].map(i=>`<path d="M${150-i*5} ${255+i*6}C195 ${275+i*6} 236 ${257+i*6} 274 ${284+i*6}" fill="none" stroke="#ad986a" opacity=".52"/>`).join('')}`;
 return woodland(`<g id="half">${side}</g><use xlink:href="#half" transform="translate(600 0) scale(-1 1)"/>
 <path fill="url(#bark)" d="M273 295C315 251 274 216 303 158C299 217 335 241 319 282L333 294L300 316Z"/>
 ${branches([[4,'M303 210Q327 160 301 101'],[2,'M302 317Q291 356 303 391L300 413M303 388L318 402']])}
 ${sprigs([[302,141,0,1.03],[303,167,-37,.65],[315,163,28,.78],[305,212,15,.74]])}
 <use xlink:href="#star" transform="translate(300 36) scale(1.4)"/>`,'Açık bir kitabın sayfalarından yükselen, altından kökleri uzanan bir ağaç')
}
function treeGroups(f){
 const list=allWords(f),groups=[];
 for(const word of list){
  const kind=word.kind||'main',last=groups.at(-1);
  if(!last||last.kind!==kind)groups.push({kind,words:[]});
  groups.at(-1).words.push(word)
 }
 return groups.flatMap(({kind,words})=>{
  const pages=[];
  for(let i=0;i<words.length;){
   const left=words.length-i,n=Math.ceil(left/Math.ceil(left/5));
   pages.push({kind,words:words.slice(i,i+n)});i+=n
  }
  return pages
 })
}
function familyTree(f,group){
 const {words,kind}=group;
 const slots=[[0],[1,2],[0,1,2],[1,2,3,4],[0,1,2,3,4]][words.length-1];
 const nodes=words.map((w,i)=>{
  const [x,y]=[[300,55],[127,129],[473,129],[127,238],[473,238]][slots[i]];
  const size=Math.min(28,Math.floor(330/w.word.length));
  return `<a href="${route(f,w)}" data-word="${esc(w.id)}" aria-label="${esc(w.word)} kelimesine git" transform="translate(${x} ${y})"><rect x="-110" y="-32" width="220" height="64" rx="32" fill="#fffbed"/><text y="9" fill="#213f34" font-family="Georgia,serif" font-size="${size}" text-anchor="middle">${esc(w.word)}</text></a>`
 }).join('');
 const side=`
 ${words.length<4?branches([[3,'M202 240Q149 231 107 247M164 239Q165 244 178 250M219 241L200 257']])+sprigs([[150,239,-69,.67],[197,240,-65,.68]]):''}
 ${branches([[6,'M300 255Q286 218 220 182L153 137'],[5,'M302 289Q280 248 194 240'],[3,'M283 222Q247 155 240 112'],[3,'M254 202Q209 204 162 190'],[3,'M280 251Q255 202 213 214'],[3,'M300 160Q282 137 250 121'],[3,'M300 357Q288 388 226 381T113 407'],[2,'M248 381Q205 394 197 414M291 370Q263 392 263 416M176 389Q164 387 143 381M201 382Q176 398 168 413']])}
 ${sprigs([[162,190,-84,.83],[242,131,-22,.87],[228,198,-34,.65],[278,232,-5,.7],[284,263,-39,.56],[178,250,-132,.88],[107,247,-146,.96],[200,257,-149,.69],[291,162,-19,.62]])}`;
 const art=`<g id="bough">${side}</g><use xlink:href="#bough" transform="translate(600 0) scale(-1 1)"/>
 <path fill="url(#bark)" d="M275 323Q309 258 296 208Q287 148 300 62Q304 170 311 197Q304 271 326 323Z"/>
 ${branches([[3,'M300 364Q307 390 294 417']])}
 ${slots.includes(0)?'':sprigs([[299,103,0,.98]])}
 <rect x="144" y="314" width="312" height="60" rx="30" fill="#f4e1ac"/>
 <text x="300" y="352" fill="#234538" font-family="Georgia,serif" font-size="24" font-weight="bold" text-anchor="middle">${esc(f.name)}</text>
 ${nodes}`;
 return woodland(art,f.name+' kelime ağacı',true)
}
function treePanel(f){
 const groups=treeGroups(f);
 return '<div class="tree-panel"><div id="branches">'+familyTree(f,groups[0])+'</div>'+(groups.length>1?'<div class="tree-pager"><button type="button" id="treePrev" aria-label="Önceki dallar">←</button><span id="treeCount" aria-live="polite"></span><button type="button" id="treeNext" aria-label="Sonraki dallar">→</button></div>':'')+'</div>'
}
function wireTree(f){
 const groups=treeGroups(f);
 if(groups.length<2||!$('treeNext'))return;
 let index=0;
 const labels={main:'İlk kelimeler',related:'Kök ailesi',distant:'Uzak akrabalar',convergent:'Anlam yakınlığı'};
 function show(i){
  index=(i+groups.length)%groups.length;
  const group=groups[index];
  $('branches').innerHTML=familyTree(f,group);
  $('treeCount').textContent=(labels[group.kind]||'Kelimeler')+' · '+(index+1)+' / '+groups.length;
 }
 $('treePrev').onclick=()=>show(index-1);
 $('treeNext').onclick=()=>show(index+1);
 show(0)
}
const contexts={
 "perspective": [
  "Başkasının bakış açısını anlamak için hangi kelimeyi seçersin?",
  "Try to see it from her ___.",
  "perspective",
  "aspect",
  "Perspective, duruma kimin gözünden baktığını anlatır. Aspect ise konunun bir yönüdür. The financial aspect dediğinde konunun mali yönünden söz edersin."
 ],
 "respect": [
  "Kararına katılmasam da ona saygı duyuyorum.",
  "I ___ your decision, even though I disagree.",
  "respect",
  "approve of",
  "Respect burada karşındakinin karar verme hakkını kabul etmektir. Approve of ise kararı doğru bulduğunu söyler. Türkçedeki “saygı duyuyorum” her zaman onay içermez."
 ],
 "expect": [
  "Yarın bir cevap geleceğini düşünüyorum.",
  "I ___ a reply tomorrow.",
  "expect",
  "wait for",
  "Expect bir öngörü bildirir. I’m waiting for a reply dediğinde ise şu anda cevap bekleme sürecinde olduğunu anlatırsın."
 ],
 "suspect": [
  "Henüz kanıtım yok ama sorunun kabloda olduğunu sanıyorum.",
  "I ___ the cable is faulty.",
  "suspect",
  "doubt",
  "Suspect, arızanın kabloda olabileceğini düşündüğünü anlatır. I doubt the cable is faulty dersen bu ihtimali düşük bulmuş olursun."
 ],
 "prospect": [
  "Yurt dışında çalışma ihtimali beni heyecanlandırıyor.",
  "I’m excited about the ___ of working abroad.",
  "prospect",
  "perspective",
  "Prospect gelecekte gerçekleşebilecek bir durumu anlatır. My perspective on working abroad ise bu konudaki bakış açımdır."
 ],
 "tendency": [
  "Fazla düşünmeye eğilimim var.",
  "I have a ___ to overthink things.",
  "tendency",
  "decision",
  "Tendency tekrar eden bir davranış eğilimini anlatır. Bilinçli bir karar için I made a decision to… kullanılır."
 ],
 "intend": [
  "Bugün işi bitirmeye niyetliyim.",
  "I ___ to finish the work today.",
  "intend",
  "pretend",
  "Intend to bir niyet bildirir. Pretend to ise bir şeyi yapıyormuş gibi davranmaktır. I pretended to be busy, “Meşgulmüş gibi yaptım” demektir."
 ],
 "pretend": [
  "Cevabı biliyormuş gibi yaptı.",
  "She ___ to know the answer.",
  "pretended",
  "intended",
  "Pretended to know, gerçekte bilmediği hâlde biliyormuş gibi davrandığını anlatır. Intended to do something, yapmayı planladığı bir eylemi bildirir."
 ],
 "extend": [
  "Teslim süresini iki gün uzatabilir miyiz?",
  "Could we ___ the deadline by two days?",
  "extend",
  "expand",
  "Extend, zaman sınırını ileri taşır. Expand the scope dediğinde ise sürenin değil, işin kapsamının genişlediğini anlatırsın."
 ],
 "attend": [
  "Toplantıya katılabilecek misin?",
  "Can you ___ the meeting?",
  "attend",
  "attend to",
  "Attend the meeting toplantıda bulunmaktır. Attend to a request ise bir taleple ilgilenmektir. Küçük bir to, fiilin işlevini değiştirir."
 ],
 "attract": [
  "Yeni tasarım müşterilerin ilgisini çekti.",
  "The new design ___ customers’ attention.",
  "attracted",
  "distracted",
  "Attract attention dikkati bir şeye çeker. Distract someone from something ise kişinin dikkatini yaptığı işten uzaklaştırır."
 ],
 "distract": [
  "Bildirimler beni işimden alıkoyuyor.",
  "Notifications ___ me from my work.",
  "distract",
  "attract",
  "Distract me from work odağımın işten uzaklaştığını anlatır. Attract me to something ise bir şeyi bana çekici kılar."
 ],
 "extract": [
  "Raporlardan tarihleri ayıklamamız gerekiyor.",
  "We need to ___ the dates from the reports.",
  "extract",
  "subtract",
  "Extract, bir bütünün içinden aranan veriyi seçip almaktır. Subtract bir sayıdan başka bir sayıyı çıkarmaktır."
 ],
 "abstract": [
  "Somut bir örnek olmadan bu fikir fazla soyut kalıyor.",
  "Without a concrete example, the idea feels too ___.",
  "abstract",
  "specific",
  "Abstract, kavram düzeyinde kalmayı anlatır. Specific belirli ve ayrıntılı demektir. Bir makalenin başında isim olarak gördüğün abstract ise özettir."
 ],
 "contract": [
  "Metal soğudukça büzüldü.",
  "The metal ___ as it cooled.",
  "contracted",
  "expanded",
  "Contract burada hacmin küçülmesini anlatan bir fiil. Expand ters yöndeki değişimdir. Sign a contract kalıbında ise contract, sözleşme anlamında isimdir."
 ],
 "convert": [
  "Dosyayı PDF biçimine dönüştür.",
  "___ the file to PDF.",
  "Convert",
  "Reverse",
  "Convert bir biçimden başka bir biçime geçiştir. Reverse the order ise sıralamayı tersine çevirmektir."
 ],
 "reverse": [
  "Listenin sırasını tersine çevir.",
  "___ the order of the list.",
  "Reverse",
  "Revert",
  "Reverse sıralamanın yönünü değiştirir. Revert to the previous version önceki sürüme geri dönmeyi anlatır."
 ],
 "diverse": [
  "Ekipte birbirinden farklı geçmişlere sahip insanlar var.",
  "The team includes people from ___ backgrounds.",
  "diverse",
  "versatile",
  "Diverse bir grup içindeki çeşitliliği vurgular. Versatile ise bir kişinin ya da aracın farklı işleri yapabilmesini anlatır."
 ],
 "versatile": [
  "Tek bir aleti birçok farklı işte kullanabiliyorum.",
  "This is a very ___ tool.",
  "versatile",
  "diverse",
  "Bir aracın çok işe yaraması versatile ile anlatılır. A diverse set of tools ise birbirinden farklı araçlardan oluşan bir takımdır."
 ],
 "introvert": [
  "İçe dönüğüm ama utangaç değilim.",
  "I’m an ___, but I’m not shy.",
  "introvert",
  "extrovert",
  "Introvert içe dönük bir kişiyi anlatır. Shy sosyal ortamlarda çekingen hissetmekle ilgilidir. Bu iki özellik birbirinden bağımsız olabilir."
 ],
 "position": [
  "Bu konudaki tutumun nedir?",
  "What’s your ___ on this issue?",
  "position",
  "location",
  "Position fiziksel bir konumu da düşünsel bir duruşu da anlatabilir. Location bir şeyin bulunduğu yeri belirtir."
 ],
 "postpone": [
  "Görüşmeyi iptal etmedik, cuma gününe erteledik.",
  "We ___ the interview until Friday.",
  "postponed",
  "cancelled",
  "Postpone olayın daha sonra gerçekleşeceğini belirtir. Cancelled ise planın iptal edildiğini söyler. Yeni tarih vermek zorunda değilsin."
 ],
 "component": [
  "Sensör, sistemin temel bir parçasıdır.",
  "The sensor is a key ___ of the system.",
  "component",
  "composition",
  "Component bütünü oluşturan tek bir parçadır. Composition ise bütünün hangi parçalardan oluştuğunu anlatır."
 ],
 "opposition": [
  "Öneri ciddi bir karşı çıkışla karşılaştı.",
  "The proposal faced strong ___.",
  "opposition",
  "contrast",
  "Opposition bir fikre ya da karara karşı çıkmayı anlatır. Contrast ise iki şeyin arasındaki belirgin farktır."
 ],
 "disposition": [
  "Sakin bir mizacı var.",
  "She has a calm ___.",
  "disposition",
  "position",
  "Disposition burada bir kişinin genel huyunu anlatır. A calm mood geçici bir ruh hâli olabilir. Position ise konum, görev veya tutum anlamına gelir."
 ]
};
function usage(w){
 const item=(w.context||contexts[w.id]);
 if(!item)return '';
 const [tr,s,a,b,note]=item;
 const opts=[a,b];if(w.id.charCodeAt(1)%2)opts.reverse();
 return '<aside class="usage"><small>BAĞLAMDA DENE</small><p>'+esc(tr)+'</p><strong lang="en">'+esc(s)+'</strong><div>'+opts.map(t=>'<button type="button" class="pick" data-answer="'+esc(t)+'">'+esc(t)+'</button>').join('')+'</div><div id="why" role="status"></div></aside>'
}
function wireUsage(w){
 if(!(w.context||contexts[w.id]))return;
 const [,s,a,,note]=(w.context||contexts[w.id]);
 document.querySelectorAll('.pick').forEach(btn=>btn.onclick=()=>{
 const ok=btn.dataset.answer===a,full=s.replace('___',a);
 document.querySelectorAll('.pick').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 $('why').innerHTML='<b>'+(ok?'Doğru seçim.':'Bu anlam için “'+esc(a)+'” daha uygun.')+'</b><p>'+esc(note)+'</p><div class="spoken">'+esc(full)+soundButton(full)+'</div>';bindAudio()
 })
}
const motifs=[
 '<path d="M5 32Q32 0 59 32Q32 64 5 32Z"/><circle cx="32" cy="32" r="11"/><circle cx="32" cy="32" r="4" fill="currentColor"/>',
 '<path d="M8 12V52M56 12V52M8 32Q16 6 24 32T40 32T56 32M13 12H51M18 7L13 12L18 17M46 7L51 12L46 17"/>',
 '<path d="M8 20H27L21 14M27 20L21 26M56 44H37L43 38M37 44L43 50"/><circle cx="32" cy="32" r="23"/><circle cx="32" cy="32" r="4"/>',
 '<path d="M10 31A22 22 0 0 1 51 21L51 10M51 21H40M54 33A22 22 0 0 1 13 43V54M13 43H24"/><path d="M24 32L32 24L40 32L32 40Z"/>',
 '<path d="M6 22L32 8L58 22L32 36ZM6 32L32 46L58 32M6 42L32 56L58 42"/>'
];
function familyTile(f,i){
 const n=doneCount(f);
 return '<div class="family-entry"><a class="tile" href="'+route(f)+'"><div class="tile-top"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+motifs[i%5]+'</svg><span>0'+(i+1)+' / '+allWords(f).length+' kelime</span><b>↗</b></div><h3>'+esc(f.name)+'</h3><p>'+esc(f.meaning)+'</p><div class="samples">'+f.words.slice(0,3).map(w=>esc(w.word)).join(' · ')+'</div><div class="meter">'+allWords(f).map(w=>'<i class="'+(done(f,w)?'read':'')+'"></i>').join('')+'</div><small>'+n+' / '+allWords(f).length+' kelime tamamlandı</small></a>'+familyExplore(f)+'</div>'
}
function renderHome(){
 const f=families[0],resume=last&&last.startsWith('#/root/');
 $('app').innerHTML='<section class="wrap opening"><div class="intro"><span class="folio">İNGİLİZCE KELİME ATLASI</span><h1>Kelimelerin<br><em>köklerine in.</em></h1><p>Bir kök seç. Aynı kökten gelen İngilizce kelimelerin zamanla nasıl farklı anlamlar kazandığını keşfet. Sonra onları günlük konuşmalarda dinle.</p><div class="start"><a href="'+esc(resume?last:route(f))+'">'+(resume?'Kaldığın yerden devam et':'Keşfe başla')+' <span>→</span></a><a href="#/library">Kütüphaneyi aç</a></div></div><div class="plate">'+atlasTree()+'</div></section><section class="wrap collection"><div><h2>Kelime aileleri</h2><span>'+families.length+' kök ailesi · '+families.reduce((n,r)=>n+allWords(r).length,0)+' kelime</span></div><div class="tiles">'+families.map(familyTile).join('')+'</div></section>'
}
const searchNormalize=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/ı/g,'i').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const searchMatches=(tokens,values)=>{const haystack=searchNormalize(values.flat(Infinity).filter(v=>v!=null).join(' '));return tokens.every(t=>haystack.includes(t))};
function searchLibrary(query){
 const q=searchNormalize(query),tokens=q.split(/\s+/).filter(Boolean);
 if(!tokens.length)return {roots:families,words:[]};
 const roots=families.filter(f=>searchMatches(tokens,[f.name,f.id,f.latin,f.meaning]));
 const words=families.flatMap(f=>allWords(f).filter(w=>searchMatches(tokens,[w.word,w.id,w.direction,w.historical,w.insight,w.meaning,w.latinForms,w.patterns,w.examples,w.relatedText])).map(w=>({f,w})));
 const score=w=>{const title=searchNormalize(w.word);return title===q?0:title.startsWith(q)?1:title.includes(q)?2:3};
 words.sort((a,b)=>score(a.w)-score(b.w));
 return {roots,words};
}
function wordResult(f,w){return '<a class="word-result" data-theme="'+esc(w.id)+'" data-family="'+esc(f.id)+'" href="'+route(f,w)+'"><div class="result-symbol" aria-hidden="true">'+esc(w.word.charAt(0))+'</div><div><span class="result-family">'+esc(f.name)+'</span><h3>'+esc(w.word)+'</h3><p>'+esc(w.direction)+'</p></div><span class="result-arrow" aria-hidden="true">↗</span></a>'}
function renderLibrary(){
 const total=families.reduce((n,f)=>n+allWords(f).length,0);
 $('app').innerHTML='<section class="wrap library-head"><span class="label">KÖK KÜTÜPHANESİ</span><h1>Kökler ve kelimeler</h1><p>İngilizce bir kelime, Türkçe bir anlam veya Latince bir kök ara.</p><div class="search-wrap"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5" stroke-linecap="round"/></svg><input type="search" id="search" class="search" placeholder="Kök, kelime veya anlam ara..." aria-label="Kök veya kelime ara" autocomplete="off" spellcheck="false"><button class="search-clear" id="clearSearch" aria-label="Aramayı temizle" hidden>×</button></div><div class="search-status" id="searchStatus" role="status" aria-live="polite"></div></section><section class="wrap section library-results"><div id="rootGrid" class="search-results"></div></section>';
 const input=$('search'),clear=$('clearSearch');
 const update=()=>{const query=input.value.trim(),result=searchLibrary(query);clear.hidden=!query;
 if(!query){$('searchStatus').textContent=families.length+' kök ailesi · '+total+' kelime';$('rootGrid').innerHTML='<div class="tiles">'+result.roots.map(familyTile).join('')+'</div>';return}
 const count=result.roots.length+result.words.length;
 $('searchStatus').textContent=count?count+' sonuç bulundu':'Sonuç bulunamadı';
 $('rootGrid').innerHTML=count?(result.words.length?'<h2 class="result-heading">Kelimeler <span>'+result.words.length+'</span></h2><div class="word-results">'+result.words.map(({f,w})=>wordResult(f,w)).join('')+'</div>':'')+(result.roots.length?'<h2 class="result-heading">Kök aileleri <span>'+result.roots.length+'</span></h2><div class="tiles">'+result.roots.map(familyTile).join('')+'</div>':''):'<div class="empty search-empty"><b>Bu aramayla eşleşen bir kelime bulunamadı.</b><p>Farklı bir kelime, kök veya Türkçe anlam dene.</p></div>';
 };
 input.oninput=update;input.onsearch=update;clear.onclick=()=>{input.value='';update();input.focus()};update()
}
const paragraph=t=>'<p>'+esc(t)+'</p>';
const section=(title,html,chunks,extra={})=>({title,html,chunks,...extra});
const paragraphs=ps=>ps.map((t,i)=>'<p'+(i===ps.length-1&&t.startsWith('Temel düşünce')?' class="root-thought"':'')+'>'+esc(t)+'</p>').join('');
const sourceLink=url=>'<p class="source-note"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Etimoloji kaynağı ↗</a></p>';
function englishReveal(text,listen=true){if(!text)return '';return '<details class="story-english"><summary><span class="open-label">İngilizce metni göster</span><span class="close-label">İngilizce metni gizle</span></summary><div class="english-body"><div class="english-heading"><span>ENGLISH VERSION</span>'+(listen?soundButton(text,'İngilizce anlatımı dinle'):'')+'</div><p lang="en">'+esc(text)+'</p></div></details>'}
function rich(raw){if(!raw)return '';const out=[];const inline=t=>esc(t).replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>');let table=[];const flush=()=>{if(table.length){out.push('<div class="rich-table">'+table.map(row=>'<div class="rich-row">'+row.map(t=>'<span>'+inline(t)+'</span>').join('')+'</div>').join('')+'</div>');table=[]}};for(const l of raw.split('\n')){const v=l.trim();if(!v)continue;if(v.startsWith('|')){const cells=v.slice(1,-1).split('|').map(x=>x.trim());if(!cells.every(c=>/^[-: ]+$/.test(c)))table.push(cells);continue}flush();if(v.startsWith('#'))out.push('<h3>'+inline(v.replace(/^#+\s*/,''))+'</h3>');else out.push('<p>'+inline(v.replace(/^- /,'• '))+'</p>')}flush();return out.join('')}
function familyExplore(f){return '<a class="outline explore-link" href="'+lifeRoute(f)+'">Yaşamın İçinden · '+f.readings.length+' metin</a>'}
function rootSteps(f){
 return [section('Kökün geçmişi','<div class="latin-inline"><b>'+esc(f.rootForms)+'</b></div>'+paragraphs(f.story)+englishReveal(f.storyEn,false)+sourceLink(f.source)+familyExplore(f),[],{art:treePanel(f),caption:'İncelemek istediğin kelimeye dokun.'})]
}
function flowArt(w){
 const nodes={
 respect:[['Dönüp bakmak'],['Dikkate almak'],['Saygı duymak','Gözetmek','İlgili olmak']],
 expect:[['Bakmak, gözlemek'],['Gerçekleşmesini beklemek'],['Öngörmek','Beklenti taşımak']],
 suspect:[['Gizlice, kuşkuyla bakmak'],['Güvenilirliğini sorgulamak'],['Şüphelenmek','Tahmin etmek','Şüpheli kişi']],
 prospect:[['İleriye ve uzağa bakmak'],['Geleceği değerlendirmek'],['Olasılık','Olanak','Potansiyel aday']]
 };
 if(w.id==='perspective'){
 return '<svg class="scene-art meaning-art" viewBox="0 0 520 320" role="img" aria-label="Doğrusal perspektif: uzaklaşan paralel çizgiler kaçış noktasında birleşir."><rect width="520" height="320" rx="16" fill="#e8f1e7"/><path d="M25 125H495" stroke="#92ad9c" stroke-dasharray="5 7" opacity=".45"/><path d="M20 294 260 125 500 294M84 294 260 125 436 294M156 294 260 125 364 294" stroke="#769d85" stroke-width="1.5" fill="none"/><path d="M95 241H425M154 200H366M202 167H318M234 144H286" stroke="#769d85" opacity=".5"/><path d="M34 75H120V263H34ZM145 94H198V206H145ZM216 111H244V164H216Z" fill="#b4cdb8" stroke="#50775f" stroke-width="1.5"/><path d="M120 75 260 125M120 263 260 125M198 94 260 125M198 206 260 125" fill="none" stroke="#50775f" stroke-dasharray="4 6" opacity=".5"/><circle cx="260" cy="125" r="5" fill="#f08a48"/><path d="M263 122 300 82" stroke="#bd5e21"/><text x="307" y="77" fill="#a34e1d" font-size="15">Kaçış noktası</text><text x="29" y="307" font-size="12" fill="#385847">Yakın</text><text x="268" y="151" font-size="12" fill="#385847">Uzak</text></svg>';
 }
 const levels=nodes[w.id]||[[w.historical],[w.direction]];return '<div class="meaning-flow" role="img" aria-label="'+esc(levels.flat().join(' → '))+'">'+levels.map((level,i)=>'<div class="meaning-level level-'+i+'">'+level.map(t=>'<div class="meaning-node">'+esc(t)+'</div>').join('')+'</div>'+(i<levels.length-1?'<div class="meaning-connector" aria-hidden="true">↓</div>':'')).join('')+'</div>';
}
function prefixCard(w){const parts=w.originParts||[[w.prefix,w.prefixMeaning],[w.base,w.baseMeaning]];return (parts.length?'<div class="prefix-parts">'+parts.map((p,i)=>(i?'<span class="prefix-plus">+</span>':'')+'<div><b>'+esc(p[0])+'</b><span>'+esc(p[1])+'</span></div>').join('')+'</div>':'')+'<div class="latin-inline">Köken biçimi: <b>'+esc(w.latinForms)+'</b></div>'}
function soundButton(text,label='İngilizce telaffuzu dinle'){return '<button class="icon-btn english-audio" data-en="'+esc(text)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+speaker+'</button>'}
function bilingualList(items){return '<div class="phrase-list patterns">'+items.map(p=>'<div class="phrase"><div><strong lang="en">'+esc(p[0])+'</strong><span>'+esc(p[1])+'</span></div>'+soundButton(p[0])+'</div>').join('')+'</div>'}
function exampleList(items){return '<div class="example-list">'+items.map((p,i)=>'<article class="example-card"><div class="example-number">'+String(i+1).padStart(2,'0')+'</div><div class="example-copy"><p>'+esc(p[1])+'</p><details class="example-reveal"><summary><span class="open-label">İngilizcesini gör</span><span class="close-label">İngilizceyi gizle</span></summary><div class="example-en"><strong lang="en">'+esc(p[0])+'</strong>'+soundButton(p[0],'İngilizce cümleyi dinle')+'</div></details></div></article>').join('')+'</div>'}
function compareList(w){return w.compare?'<div class="compare-list">'+w.compare.map(p=>'<div class="compare-item"><div><b lang="en">'+esc(p[0])+'</b>'+soundButton(p[0])+'</div><p>'+esc(p[1])+'</p></div>').join('')+'</div>':''}
function formList(w){return w.forms?'<div class="compare-list">'+w.forms.map(p=>'<div class="compare-item"><div><b>'+esc(p[0])+' · '+esc(p[1])+'</b>'+soundButton(p[3])+'</div><p>'+esc(p[2])+'</p></div>').join('')+'</div>':''}
function practiceArea(prompt){return paragraph(prompt)+'<textarea class="notes" id="notes" aria-label="Kendi Türkçe cümlelerin" placeholder="Kendi Türkçe cümlelerini buraya yaz…"></textarea><div class="note-actions"><button class="outline" id="copyNotes">Cümleleri kopyala</button><span class="micro">Notların bu cihazda saklanır.</span></div><div id="privateTranslation"></div>'}
function savedFamilyNotes(f){
 const text=get('note:'+route(f)+'/review','');
 return text?'<details class="story-english"><summary>Önceki aile notlarım</summary><div class="english-body">'+esc(text).replaceAll('\n','<br>')+'</div></details>':''
}
function meaningNotes(w){
 const contrast=contexts[w.id];
 const compare=(!w.compare&&!w.comparison&&contrast)?compareList({compare:[[contrast[2]+' or '+contrast[3],contrast[4]]]}):compareList(w);
 const thoughts=w.examples.filter((_,i)=>i%2===0).slice(0,4).map(([,tr])=>'<li>'+esc(tr)+'</li>').join('');
 return compare+'<details class="story-english"><summary>Türkçede nasıl söylerim?</summary><div class="english-body"><ul>'+thoughts+'</ul></div></details>'
}
function wordSteps(f,w){
 return [
 section('Kelimenin gelişimi',prefixCard(w)+paragraphs(w.origin)+englishReveal(w.originEn,false)+sourceLink(w.source),[],{art:flowArt(w),caption:w.id==='perspective'?'Doğrusal perspektif: nesnelerin görünümü uzaklığa ve bakış noktasına göre değişir.':'Tarihsel anlamdan günümüz anlamlarına'}),
 section('Anlam ve bağlam',paragraphs(w.near?w.mind.slice(0,-1):w.mind)+(w.near?'<p><strong lang="en">'+esc(w.near)+'</strong> · '+esc(w.mind.at(-1))+'</p>':'')+englishReveal(w.mindEn)+meaningNotes(w)+formList(w)+rich(w.comparison)+(w.contrast?'<div class="contrast-example">'+paragraph(w.contrast[1])+'<div class="example-en"><strong lang="en">'+esc(w.contrast[0])+'</strong>'+soundButton(w.contrast[0])+'</div></div>':'')+(w.detail?'<div class="detail-block">'+rich(w.detail)+'</div>':''),[]),
 section('Kullanım kalıpları',bilingualList(w.patterns),[]),
 section('Cümle içinde kullanım',usage(w)+exampleList(w.examples)+rich(w.exampleNotes),[],{caption:'Önce Türkçe cümleyi oku, İngilizcesini düşün ve ardından karşılığını aç.'}),
 section('Yaşamın İçinden',readings(f,w),[],{life:true}),
 section('Kendi cümlelerim',practiceArea(w.prompt)+savedFamilyNotes(f),[],{practice:true})
 ];
}
const lifeRoute=f=>route(f)+'/life';
function readings(f,w){
 const forms=id=>[id,id+'s',id+'ed',id+'ing',...(id.endsWith('e')?[id+'d',id.slice(0,-1)+'ing']:[]),...(id.endsWith('y')?[id.slice(0,-1)+'ies',id.slice(0,-1)+'ied']:[]),...({expect:['expectations'],tendency:['tend']}[id]||[])];
 const terms=allWords(f).flatMap(x=>forms(x.id));
 const rx=new RegExp('\\b('+terms.join('|')+')\\b','gi');
 const stories=[...f.readings];
 if(w){
  const target=new RegExp('\\b('+forms(w.id).join('|')+')\\b','i');
  stories.sort((a,b)=>Number(target.test(b[1]))-Number(target.test(a[1])))
 }
 return stories.map(([title,enText,tr])=>{
 const spoken=enText.split('~').map(x=>x.replace(/^[AB]: /,'')).join(' ');
 const lines=(text,highlight)=>text.split('~').map(line=>'<p>'+(highlight?esc(line).replace(rx,'<mark>$&</mark>'):esc(line))+'</p>').join('');
 return '<article class="reading"><h3>'+esc(title)+'</h3><div lang="en">'+lines(enText,true)+'</div><button class="outline listen" data-en="'+esc(spoken)+'">▶ Dinle</button><details><summary><span class="open-label">Türkçesini göster</span><span class="close-label">Türkçesini gizle</span></summary>'+lines(tr,false)+'</details></article>'
 }).join('')
}
function familyBar(f,w,lifeOnly){
 const words=allWords(f),home=route(f),back=words.find(x=>x.id===get('return:'+f.id,''))||words[0];
 return '<nav class="family-bar" aria-label="Aile içinde gezin"><a href="'+home+'">'+esc(f.name)+'</a><details id="wordMenu"><summary>Tüm kelimeler ('+words.length+')</summary><div class="word-drawer">'+words.map(x=>'<a href="'+route(f,x)+'" '+(x===w?'aria-current="page"':'')+'><b>'+esc(x.word)+'</b><span>'+esc(x.direction)+'</span>'+(done(f,x)?' ✓':'')+'</a>').join('')+'</div></details>'+(lifeOnly?'<a href="'+route(f,back)+'">← '+esc(back.word)+'</a>':'')+'</nav>'
}
function renderExplore(f){
 const group=(name,ws)=>ws.length?'<h2 class="result-heading">'+name+' <span>'+ws.length+'</span></h2><div class="word-results">'+ws.map(w=>wordResult(f,w)).join('')+'</div>':'';
 $('app').innerHTML='<section class="wrap library-head" data-family="'+esc(f.id)+'"><a class="crumb" href="'+route(f)+'">‹ '+esc(f.name)+'</a><h1>Aileyi keşfet</h1><p>'+esc(f.meaning)+' Ana kelimeleri tamamlamak zorunda kalmadan diğer kelimeleri keşfedebilirsin.</p></section><section class="wrap section" data-family="'+esc(f.id)+'">'+group('Temel kelimeler',f.words)+group('Aynı kökten',f.extra.filter(w=>w.kind==='related'))+group('Uzak köken akrabaları',f.extra.filter(w=>w.kind==='distant'))+group('Tarihsel anlam yakınlaşmaları',f.extra.filter(w=>w.kind==='convergent'))+'</section>'
}
function renderConnections(){ $('app').innerHTML='<section class="wrap library-head"><span class="label">KELİME ATLASI</span><h1>Kökler arası bağlantılar</h1><p>Birden fazla kökten gelen kelimeleri aynı cümlelerde kullan.</p></section><section class="wrap connections-list">'+families.map(f=>'<article class="connection-card" data-family="'+esc(f.id)+'"><h2>'+esc(f.name)+'</h2>'+(f.connections.length?exampleList(f.connections):'')+'</article>').join('')+'</section>';bindAudio()}
function bindAudio(){document.querySelectorAll('.english-audio').forEach(b=>b.onclick=()=>preview([en(b.dataset.en)]))}
function renderLesson(f,w,lifeOnly=false){
 activePage={f,w,lifeOnly};lessonSteps=lifeOnly?[section('Yaşamın İçinden',readings(f),[],{life:true})]:w?wordSteps(f,w):rootSteps(f);active=0;shown=0;
 const here=lifeOnly?lifeRoute(f):route(f,w);last=here;put('last',here);
 if(w)put('return:'+f.id,w.id);
 const old=get('chapter:'+here,0);
 const remembered=w?get('wordChapter:'+here,old===4?5:old===5?4:old):0;
 active=Number.isInteger(remembered)&&remembered>=0&&remembered<lessonSteps.length?remembered:0;
 const order=[{name:'Kök',href:route(f)},...allWords(f).map(x=>({name:x.word,href:route(f,x),theme:x.id,done:done(f,x)}))];
 const index=lifeOnly?-1:order.findIndex(x=>x.href===here),next=lifeOnly?null:order[index+1],prev=lifeOnly?order[0]:order[index-1];
 const stepLabels=w?['Köken','Anlam','Kalıplar','Örnekler','Yaşamın İçinden','Kendi cümlelerim']:['Kökün geçmişi'];
 $('app').innerHTML='<div class="story-shell wrap'+(lifeOnly?' life-page':'')+'" data-theme="'+esc(w?w.id:'root')+'" data-family="'+esc(f.id)+'"><div class="story-top"><a class="crumb" href="#/library">‹ Kök kütüphanesi</a><span class="story-kicker">'+(w?index+' / '+allWords(f).length+' kelime':esc(f.name))+'</span></div>'+familyBar(f,w,lifeOnly)+'<header class="story-head"><div><span class="label">'+(lifeOnly?'KELİME AİLESİ':w?esc(w.direction):'LATİNCE KÖK')+'</span><h1>'+esc(w?w.word:f.name)+'</h1>'+(w?'<p class="word-meta">'+esc(w.meta)+'</p>':'')+'</div>'+(w?'<button class="outline" id="pronounce">'+speaker+' Telaffuz</button>':'')+'</header><div class="story-controls" aria-label="İçerik görünümü"><button class="outline" id="stopAudio" hidden>■ Sesi durdur</button><span class="voice-status" id="voiceStatus" role="status"></span><div class="player-progress"><div class="track"><div id="playFill" class="fill"></div></div><span id="playCount"></span></div></div>'+(lessonSteps.length>1?'<nav class="chapter-nav" aria-label="Kelime bölümleri">'+stepLabels.map((label,i)=>'<button class="chapter-tab" data-i="'+i+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(label)+'</button>').join('')+'</nav>':'')+'<div class="story-scenes" id="steps">'+lessonSteps.map((s,i)=>'<section class="step story-step '+(s.art?'illustrated':'letter')+'" id="step-'+i+'" data-step="'+i+'">'+(s.art?'<figure class="scene-figure">'+s.art+'<figcaption>'+esc(s.caption||'')+'</figcaption></figure>':'')+'<div class="scene-copy"><div class="scene-index"><span>BÖLÜM '+String(i+1).padStart(2,'0')+'</span></div><h2>'+esc(s.title)+'</h2>'+(!s.art&&s.caption?'<p class="scene-caption">'+esc(s.caption)+'</p>':'')+s.html+'</div></section>').join('')+'</div><div class="scene-nav"><button class="outline" id="prev">‹ Önceki bölüm</button><div class="scene-dots">'+lessonSteps.map((s,i)=>'<button class="scene-dot" data-i="'+i+'" aria-label="Bölüm '+(i+1)+'"></button>').join('')+'</div><button class="primary" id="next">Sonraki bölüm ›</button></div><div class="lesson-end">'+(prev?'<a class="outline" href="'+prev.href+'">‹ '+esc(prev.name)+'</a>':'<a class="outline" href="#/library">Kütüphaneye dön</a>')+(w?'<button class="outline" id="markDone">'+(done(f,w)?'✓ Tamamlandı':'✓ Kelimeyi tamamladım')+'</button>':'')+(next?'<a class="primary" id="nextStory" href="'+next.href+'">'+esc(next.name)+' →</a>':'<a class="primary" href="#/library">Kütüphaneye dön →</a>')+'</div></div>';
 $('stopAudio').onclick=()=>{stop();setStatus('')};
 $('prev').onclick=()=>jumpStep(Math.max(0,active-1));
 $('next').onclick=()=>{if(active===lessonSteps.length-1){if(next){if(w)markDone(f,w);location.hash=next.href}else location.hash='#/library';return}jumpStep(active+1)};
 if(!w&&!lifeOnly)wireTree(f);
 const menu=$('wordMenu');
 const bar=document.querySelector('.family-bar');
 if(bar && w)bar.parentElement.style.setProperty('--bar-h',bar.offsetHeight+'px');
 menu.onclick=e=>{if(e.target.closest('a'))menu.open=false};
 document.querySelectorAll('.listen').forEach(b=>b.onclick=()=>{
 if(playing&&b.dataset.on==='yes'){stop();setStatus('');return}
 preview([en(b.dataset.en)]);
 if(playing){b.dataset.on='yes';b.textContent='■ Durdur'}
 });
 document.querySelectorAll('.scene-dot').forEach(b=>b.onclick=()=>jumpStep(+b.dataset.i));
 document.querySelectorAll('.chapter-tab').forEach(b=>b.onclick=()=>jumpStep(+b.dataset.i));
 bindAudio();
 if(w){wireUsage(w);$('pronounce').onclick=()=>preview([en(w.id==='suspect'?'I suspect it.':w.word)]);$('markDone').onclick=()=>markDone(f,w)}
 if($('notes')){setupTranslation(f,w,here);$('notes').value=get('note:'+here,'');$('notes').oninput=()=>put('note:'+here,$('notes').value);$('copyNotes').onclick=async()=>{try{await navigator.clipboard.writeText($('notes').value);toast('Cümlelerin kopyalandı.')}catch{$('notes').select();toast('Metin seçildi; kopyalayabilirsin.')}}}
 updateUI();
}
function markDone(f,w){completed[route(f,w)]=true;put('completed',completed);const b=$('markDone');if(b)b.textContent='✓ Tamamlandı';const nav=document.querySelector('.word-drawer a[aria-current]');if(nav&&!nav.querySelector('.check'))nav.insertAdjacentHTML('beforeend','<span class="check"> ✓</span>')}
function updateUI(){if(!playing)document.querySelectorAll('.listen').forEach(b=>{b.dataset.on='';b.textContent='▶ Dinle'});if(!activePage||!$('playFill'))return;document.querySelectorAll('.step').forEach((el,i)=>{el.hidden=i!==active;el.classList.toggle('active',i===active)});document.querySelectorAll('.scene-dot').forEach((el,i)=>{el.classList.toggle('active',i===active);el.setAttribute('aria-current',i===active?'step':'false')});document.querySelectorAll('.chapter-tab').forEach((el,i)=>{el.classList.toggle('active',i===active);el.setAttribute('aria-current',i===active?'step':'false')});$('stopAudio').hidden=!playing||!!lessonSteps[active]?.life;$('prev').disabled=active===0;const lastScene=active===lessonSteps.length-1;const nextStory=$('nextStory');$('next').textContent=lastScene?(nextStory?nextStory.textContent:'Kütüphaneye dön →'):'Sonraki bölüm ›';$('playFill').style.width=((active+1)/lessonSteps.length*100)+'%';$('playCount').textContent=(active+1)+' / '+lessonSteps.length;document.querySelectorAll('[data-word],[data-cue]').forEach(el=>el.classList.toggle('active',currentCue!==null&&(el.dataset.word===currentCue||el.dataset.cue===currentCue)))}
function setStatus(t){if($('voiceStatus'))$('voiceStatus').textContent=t}
function stop(){serial++;if(synth)synth.cancel();playing=false;updateUI()}
function showSection(i,scroll=true){if(activePage.w)put('wordChapter:'+last,i);active=i;shown=Math.max(shown,i);updateUI();if(scroll)$('steps')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}
function jumpStep(i){stop();setStatus('');showSection(i)}
function voiceList(){voices=synth?synth.getVoices():[];const enEl=$('enVoice'),ls=voices.filter(v=>v.lang.toLowerCase().startsWith('en'));enEl.innerHTML='<option value="">Varsayılan İngilizce ses</option>'+ls.map(v=>'<option value="'+esc(v.voiceURI)+'">'+esc(v.name)+' · '+esc(v.lang)+'</option>').join('');enEl.value=ls.some(v=>v.voiceURI===prefs.en)?prefs.en:'';$('rate').value=String(prefs.rate)}
function chooseVoice(){return voices.find(v=>v.voiceURI===prefs.en&&v.lang.toLowerCase().startsWith('en'))||voices.find(v=>v.lang.toLowerCase()==='en-us')||voices.find(v=>v.lang.toLowerCase().startsWith('en'))}
function preview(chunks){stop();const token=serial;const text=chunks.filter(c=>c.lang==='en-US').map(c=>c.text).join(' ');if(!text)return;if(!synth||!window.SpeechSynthesisUtterance){toast('Tarayıcı İngilizce telaffuzu desteklemiyor.');return}const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=Number(prefs.rate)||.95;const voice=chooseVoice();if(voice)u.voice=voice;playing=true;updateUI();setStatus('İngilizce telaffuz…');u.onend=()=>{if(token!==serial)return;playing=false;updateUI();setStatus('')};u.onerror=e=>{if(token!==serial)return;playing=false;updateUI();setStatus('');if(e.error!=='canceled'&&e.error!=='interrupted')toast('İngilizce telaffuz oynatılamadı. Ses ayarlarını kontrol et.')};synth.speak(u)}
document.addEventListener?.('click',e=>{const m=$('wordMenu');if(m?.open&&!m.contains(e.target))m.open=false});
document.addEventListener?.('keydown',e=>{if(e.key==='Escape'&&$('wordMenu'))$('wordMenu').open=false});
function render(){stop();activePage=null;practiceContext=null;let p=location.hash.replace(/^#\/?/,'').split('/');$('navHome').classList.toggle('active',!p[0]);$('navLibrary').classList.toggle('active',!!p[0]&&p[0]!=='connections');$('navConnections').classList.toggle('active',p[0]==='connections');if(p[0]==='personal'){renderPersonal();window.scrollTo(0,0);return}if(p[0]==='connections'){renderConnections();window.scrollTo(0,0);return}if(p[0]==='root'){let f=families.find(x=>x.id===p[1]);if(f){if(p[2]==='explore'){renderExplore(f);window.scrollTo(0,0);return}const w=p[2]?allWords(f).find(x=>x.id===p[2]):null;
 const life=p[2]==='life'||p[2]==='review';
 if(!p[2]||w||life){
 if(p[2]==='review')window.history?.replaceState(null,'',lifeRoute(f));
 renderLesson(f,w,life);
 window.scrollTo(0,0);return}}}if(p[0]==='library')renderLibrary();else renderHome();window.scrollTo(0,0)}
function applyTheme(theme){document.documentElement.dataset.appearance=theme;put('appearance',theme);$('themeToggle').textContent=theme==='dark'?'☀ Açık':'☾ Koyu';$('themeToggle').setAttribute('aria-pressed',String(theme==='dark'));$('themeToggle').setAttribute('aria-label',theme==='dark'?'Açık temaya geç':'Koyu temaya geç')}
$('themeToggle').onclick=()=>applyTheme(document.documentElement.dataset.appearance==='dark'?'light':'dark');applyTheme(get('appearance','light')==='dark'?'dark':'light');
$('openSettings').onclick=()=>{stop();voiceList();$('settings').showModal()};
$('enVoice').onchange=e=>{prefs.en=e.target.value;put('voices',prefs)};$('rate').onchange=e=>{prefs.rate=+e.target.value;put('voices',prefs)};
$('testEn').onclick=()=>preview([en('Perspective. From my perspective.')]);
$('settings').addEventListener('close',()=>stop());initTranslation();voiceList();if(synth){synth.addEventListener?.('voiceschanged',voiceList)}window.addEventListener('hashchange',render);window.addEventListener('pagehide',stop);render();


