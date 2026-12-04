'use strict';
// Public visitors never get translation controls. A verified, revocable device session is required.
const DEVICE_KEY='private-translation-v1';
let translationSession=null,privateRevision=0,practiceContext=null;
function normalizeEndpoint(endpoint){
 let u;try{u=new URL(endpoint.trim())}catch{throw new Error('Geçerli Cloudflare Worker adresini gir.')}
 if(u.protocol!=='https:'||!u.hostname.endsWith('.workers.dev')||u.username||u.password||u.port||u.search||u.hash||!['/','/translate'].includes(u.pathname))throw new Error('Worker adresi https://…workers.dev biçiminde olmalı.');
 u.pathname='/translate';return u.href
}
function savedDevice(){const v=get(DEVICE_KEY,null);return v&&typeof v.endpoint==='string'&&typeof v.token==='string'?v:null}
function writeDevice(v){put(DEVICE_KEY,v)}
async function privateRequest(endpoint,credential,payload){
 const response=await fetch(normalizeEndpoint(endpoint),{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+credential},body:JSON.stringify(payload),signal:AbortSignal.timeout(25000),credentials:'omit',redirect:'error'});
 let result;try{result=await response.json()}catch{throw new Error('Sunucu geçerli bir yanıt göndermedi.')}
 if(!response.ok){const e=new Error(result.error||'Bağlantı kurulamadı.');e.status=response.status;throw e}
 return result;
}
function applySession(endpoint,result,remember){
 if(result.authenticated!==true||typeof result.token!=='string'||!result.token.startsWith('wr1.'))throw new Error('Kişisel oturum doğrulanamadı.');
 translationSession={endpoint,token:result.token,remember};if(remember)writeDevice({endpoint,token:result.token});else writeDevice(null);
 refreshPrivateControls();
}
function disconnectPrivate(){privateRevision++;translationSession=null;writeDevice(null);refreshPrivateControls()}
async function restorePrivate(){
 const old=savedDevice();if(!old)return;
 const revision=++privateRevision;
 try{const result=await privateRequest(old.endpoint,old.token,{action:'verify'});if(revision!==privateRevision)return;applySession(old.endpoint,result,true);if(location.hash==='#/personal')renderPersonal()}
 catch(e){if(revision!==privateRevision)return;if(e.status===401||e.status===403)writeDevice(null);if(location.hash==='#/personal'&&$('privateStatus')){$('privateStatus').textContent='Kayıtlı oturum doğrulanamadı. Erişim kodunla yeniden bağlanabilirsin.'}}
}
async function requestTranslation(text,word,session=translationSession){
 if(!session)throw new Error('Kişisel oturum açık değil.');
 if(!text.trim())throw new Error('Önce bir cümle yaz.');
 if(text.length>2500)throw new Error('Metin en fazla 2500 karakter olabilir.');
 try{
  const result=await privateRequest(session.endpoint,session.token,{action:'translate',text,word:word||''});
  if(typeof result.translation!=='string'||!result.translation.trim()||typeof result.alternative!=='string'||typeof result.explanation!=='string')throw new Error('Çeviri yanıtı eksik.');
  return result
 }catch(e){if(e.status===401&&translationSession===session){disconnectPrivate();toast('Kişisel oturumun sona erdi. Yeniden bağlan.')}throw e}
}
function renderPersonal(){
 practiceContext=null;
 const isConnected=!!translationSession,old=savedDevice();
 $('app').innerHTML='<section class="wrap personal-page"><div class="personal-card"><span class="label">KİŞİSEL ALAN</span><h1>WordRoots Lab · Kişisel çeviri</h1><p>'+ (isConnected?'Bu cihaz için özel çeviri bağlantın doğrulandı.':'Bu özellik herkese açık kelime kütüphanesinden bağımsızdır. Kişisel erişim kodunla bu cihazda etkinleştirebilirsin.')+'</p>'+ (isConnected?'<div class="private-state">✓ Bağlantı doğrulandı'+(translationSession.remember?' · Bu cihaz hatırlanıyor':' · Bu oturum boyunca')+'</div><div class="note-actions"><button class="primary" id="testPrivate">Örnek çeviriyi dene</button><button class="outline" id="disconnectPrivate">Bu cihazdan çıkış yap</button></div>':'<form id="privateForm"><label class="setting-label" for="privateEndpoint">Cloudflare Worker adresi</label><input type="url" id="privateEndpoint" placeholder="https://…workers.dev" required autocomplete="url"><label class="setting-label" for="privateCode">Kişisel erişim kodu</label><input type="password" id="privateCode" placeholder="Worker için belirlediğin kod" required autocomplete="current-password"><label class="private-remember"><input type="checkbox" id="rememberPrivate" checked> Bu kişisel cihazı hatırla</label><p class="micro">Google API anahtarını buraya yazma. Bu cihazda sadece sunucunun verdiği özel oturum anahtarı saklanır; ortak bilgisayarda hatırlamayı kapat.</p><button class="primary" type="submit" id="connectPrivate">Bağlantıyı doğrula</button></form>')+'<p id="privateStatus" role="status" aria-live="polite"></p><div id="privateTestOutput"></div><a class="outline" href="#/library">Kütüphaneye dön</a></div></section>';
 if(isConnected){
  $('disconnectPrivate').onclick=()=>{disconnectPrivate();renderPersonal()};
  $('testPrivate').onclick=async()=>{const button=$('testPrivate'),out=$('privateTestOutput');button.disabled=true;$('privateStatus').textContent='Örnek çeviri gönderiliyor…';try{const r=await requestTranslation('Yaşadığım deneyimler bakış açımı değiştirdi.','Perspective');if(location.hash==='#/personal'){out.innerHTML=translationHTML(r);$('privateStatus').textContent='Gemini çevirisi başarılı.';bindAudio()}}catch(e){if(location.hash==='#/personal')$('privateStatus').textContent=e.message}finally{button.disabled=false}};
 }else{
  $('privateEndpoint').value=old?.endpoint||'';
  $('privateForm').onsubmit=async e=>{e.preventDefault();const b=$('connectPrivate'),status=$('privateStatus');b.disabled=true;status.textContent='Bağlantı doğrulanıyor…';const revision=++privateRevision;
   try{const endpoint=normalizeEndpoint($('privateEndpoint').value),code=$('privateCode').value.trim(),remember=$('rememberPrivate').checked;
    if(code.length<24)throw new Error('Worker için en az 24 karakterlik rastgele bir erişim kodu belirle.');
    const r=await privateRequest(endpoint,code,{action:'connect'});if(revision!==privateRevision)return;
    $('privateCode')&&($('privateCode').value='');applySession(endpoint,r,remember);if(location.hash==='#/personal')renderPersonal();toast('Kişisel çeviri etkinleştirildi.');
   }catch(err){status.textContent=err.message}finally{b.disabled=false}
  };
 }
}
function translationHTML(r){return '<div class="english-heading"><span>GEMINI · DOĞAL İNGİLİZCE</span></div><div class="translation-answer"><p lang="en"><strong>'+esc(r.translation)+'</strong></p>'+soundButton(r.translation,'Çeviriyi dinle')+'</div><h3>Alternatif ifade</h3><div class="translation-answer"><p lang="en">'+esc(r.alternative)+'</p>'+soundButton(r.alternative,'Alternatif ifadeyi dinle')+'</div><h3>Kullanım açıklaması</h3><p>'+esc(r.explanation)+'</p>'}
function refreshPrivateControls(){
 const slot=$('privateTranslation');if(!slot)return;
 if(!translationSession||!practiceContext){slot.innerHTML='';return}
 const {word,here}=practiceContext;
 slot.innerHTML='<div class="private-note-actions"><button class="primary" id="translateNotes">İngilizceye çevir</button><a class="outline" href="#/personal">Kişisel bağlantım</a><span class="micro">🔒 Kişisel çeviri</span></div><div id="translationOutput" class="translation-output" aria-live="polite"></div>';
 const b=$('translateNotes'),out=$('translationOutput');
 b.onclick=async()=>{const text=$('notes').value.trim();if(!text){out.textContent='Önce Türkçe bir cümle yaz.';return}b.disabled=true;out.textContent='Gemini çeviriyor…';try{const r=await requestTranslation(text,word);if(location.hash!==here||!translationSession)return;out.innerHTML=translationHTML(r);bindAudio()}catch(e){if(location.hash===here)out.textContent=e.message}finally{b.disabled=false}};
}
function setupTranslation(f,w,here){practiceContext={word:w?.word||'',here};refreshPrivateControls()}
function initTranslation(){restorePrivate()}
