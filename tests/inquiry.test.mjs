import test from 'node:test';import assert from 'node:assert/strict';import handler from '../api/inquiry.js';
const valid={firstName:'Test',surname:'Customer',phone:'09123456789',preferredModel:'Brenda',inquiryType:'Site viewing',consent:true};
const call=(data=valid,origin='https://lanello.example')=>handler.fetch(new Request('https://lanello.example/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify(data)}));
test('validates and forwards only server-side secret; handles success and failures',async()=>{
 const original=globalThis.fetch;const savedUrl=process.env.APPS_SCRIPT_URL;const savedSecret=process.env.INQUIRY_SECRET;
 try{
 delete process.env.APPS_SCRIPT_URL;delete process.env.INQUIRY_SECRET;assert.equal((await call()).status,503);
 process.env.APPS_SCRIPT_URL='https://script.google.com/macros/s/mock123/exec';process.env.INQUIRY_SECRET='mock-secret';
 let count=0;globalThis.fetch=async(url,opts)=>{count++;assert.equal(url,process.env.APPS_SCRIPT_URL);const x=JSON.parse(opts.body);assert.equal(x.secret,'mock-secret');assert.equal(x.data.consent,true);assert.equal(x.data.email,'');assert.equal(x.data.inquiryType,'Site viewing');assert.equal(opts.redirect,'follow');return Response.json({ok:true});};
 assert.equal((await call({...valid,consent:false})).status,400);assert.equal((await call({...valid,website:'spam'})).status,400);assert.equal((await call(valid,'https://other.example')).status,403);assert.equal(count,0);
 let r=await call();assert.equal(r.status,200);assert.equal((await r.json()).ok,true);assert.equal(count,1);
 globalThis.fetch=async()=>Response.json({ok:false});assert.equal((await call()).status,502);
 globalThis.fetch=async()=>new Response('<html>login</html>');assert.equal((await call()).status,502);
 globalThis.fetch=async()=>{throw new Error('timeout')};assert.equal((await call()).status,502);
 }finally{globalThis.fetch=original;if(savedUrl===undefined)delete process.env.APPS_SCRIPT_URL;else process.env.APPS_SCRIPT_URL=savedUrl;if(savedSecret===undefined)delete process.env.INQUIRY_SECRET;else process.env.INQUIRY_SECRET=savedSecret;}
});
