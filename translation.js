'use strict';
// Only a user-configured HTTPS worker is called. The Gemini API key remains server-side.
let translationSession={endpoint:'',access:''};
function translationConfig(){let endpoint=$('translateEndpoint').value.trim();const access=$('translateAccess').value.trim();let u;try{u=new URL(endpoint)}catch{throw new Error('Geçerli bir HTTPS çeviri adresi gir.')}if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw new Error('Adres HTTPS olmalı ve gizli bilgi içermemeli.');if(!access)throw new Error('Kişisel erişim kodunu gir.');return {endpoint:u.href,access}}
async function requestTranslation(text,word,config=translationSession){
 if(!config.endpoint||!config.access)throw new Error('Önce Gemini ayarlarından kişisel çeviri sunucusuna bağlan.');
 if(!text.trim())throw new Error('Önce bir cümle yaz.');
 if(text.length>2500)throw new Error('Metin en fazla 2500 karakter olabilir.');
 const response=await fetch(config.endpoint,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+config.access},body:JSON.stringify({text,word:word||''}),signal:AbortSignal.timeout(25000),credentials:'omit',redirect:'error'});
 let result;try{result=await response.json()}catch{throw new Error('Sunucu geçerli bir çeviri yanıtı göndermedi.')}
 if(!response.ok)throw new Error(result.error||'Çeviri yapılamadı.');
 if(typeof result.translation!=='string'||!result.translation.trim()||typeof result.alternative!=='string'||typeof result.explanation!=='string')throw new Error('Çeviri yanıtı eksik.');
 return result;
}
function openTranslation(){ $('translateEndpoint').value=translationSession.endpoint||get('translateEndpoint','');$('translateAccess').value=translationSession.access;$('translateTest').textContent='';$('translateSettings').showModal()}
function initTranslation(){
 $('saveTranslation').onclick=()=>{try{translationSession=translationConfig();put('translateEndpoint',translationSession.endpoint);$('translateAccess').value='';$('translateSettings').close();toast('Çeviri ayarları oturum için kaydedildi.')}catch(e){$('translateTest').textContent=e.message}};
 $('testTranslation').onclick=async()=>{const b=$('testTranslation'),out=$('translateTest');b.disabled=true;out.textContent='Gemini yanıtı bekleniyor…';try{const r=await requestTranslation('Yaşadığım deneyimler bakış açımı değiştirdi.','Perspective',translationConfig());out.textContent='Gemini yanıtı: '+r.translation}catch(e){out.textContent=e.message}finally{b.disabled=false}};
}
function setupTranslation(f,w,here){
 $('openTranslateSettings').onclick=openTranslation;
 const b=$('translateNotes'),out=$('translationOutput');
 b.onclick=async()=>{const text=$('notes').value.trim();if(!text){out.textContent='Önce Türkçe bir cümle yaz.';return}if(!translationSession.access){openTranslation();return}b.disabled=true;out.textContent='Gemini çeviriyor…';try{const r=await requestTranslation(text,w?.word);if(location.hash!==here)return;out.innerHTML='<div class="english-heading"><span>GEMINI · DOĞAL İNGİLİZCE</span></div><div class="translation-answer"><p lang="en"><strong>'+esc(r.translation)+'</strong></p>'+soundButton(r.translation,'Çeviriyi dinle')+'</div><h3>Alternatif ifade</h3><div class="translation-answer"><p lang="en">'+esc(r.alternative)+'</p>'+soundButton(r.alternative,'Alternatif ifadeyi dinle')+'</div><h3>Kullanım açıklaması</h3><p>'+esc(r.explanation)+'</p>';bindAudio()}catch(e){if(location.hash===here)out.textContent=e.message}finally{b.disabled=false}};
}
