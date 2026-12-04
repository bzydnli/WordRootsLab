import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import worker from './worker.mjs';
globalThis.crypto ??= webcrypto;
const env={GEMINI_API_KEY:'mock-key',WORDROOTS_ACCESS_TOKEN:'test-only-long-random-access-code'};
let calls=0;
globalThis.fetch=async(url,opts)=>{
 calls++;assert.match(url,/gemini-3.1-flash-lite/);assert.equal(opts.headers['x-goog-api-key'],'mock-key');
 return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({translation:'My perspective changed.',alternative:'I now see things differently.',explanation:'Bakış açısını ifade eder.'})}]}}]});
};
function req(action,credential='',origin='https://bzydnli.github.io',e=env){
 return worker.fetch(new Request('https://test.workers.dev/translate',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+credential,'Content-Type':'application/json'},body:JSON.stringify({action,text:'Bakış açım değişti.',word:'Perspective'})}),e);
}
assert.equal((await req('translate')).status,401);
assert.equal((await req('translate',env.WORDROOTS_ACCESS_TOKEN)).status,401);
assert.equal((await req('connect','bad')).status,401);
assert.equal((await req('connect',env.WORDROOTS_ACCESS_TOKEN,'https://invalid.example')).status,403);
const conn=await req('connect',env.WORDROOTS_ACCESS_TOKEN);assert.equal(conn.status,200);
const {token,authenticated}=await conn.json();assert.equal(authenticated,true);assert.match(token,/^wr1\./);
assert.equal((await req('verify',token)).status,200);
assert.equal((await req('verify',token.slice(0,-1)+(token.endsWith('a')?'b':'a'))).status,401);
assert.equal((await req('verify',token,'https://bzydnli.github.io',{...env,WORDROOTS_ACCESS_TOKEN:'new-long-secret-for-test-revocation'})).status,401);
assert.equal(calls,0);
assert.equal((await (await req('translate',token)).json()).translation,'My perspective changed.');
assert.equal(calls,1);
console.log('PASS: private session authentication, tamper/revocation, unauthorized origins, protected translation.');
