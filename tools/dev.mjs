import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import handler from '../api/inquiry.js';
const root=resolve(import.meta.dirname,'..');
const port=3000; const host='127.0.0.1';
const types={'.html':'text/html; charset=utf-8','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
createServer(async(req,res)=>{
 try {
  const url=new URL(req.url,`http://${host}:${port}`);
  if(url.pathname==='/api/inquiry'){
   let chunks=[],size=0;
   for await(const chunk of req){size+=chunk.length;if(size>8192){res.writeHead(413,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:false,message:'Request too large.'}));return;}chunks.push(chunk);}
   const headers=new Headers();for(const [key,value] of Object.entries(req.headers)){if(value!=null)headers.set(key,Array.isArray(value)?value.join(', '):value);}
   const response=await handler.fetch(new Request(url,{method:req.method,headers,body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks)}));
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  const path=url.pathname==='/'?'/index.html':url.pathname;
  if(!['GET','HEAD'].includes(req.method)||!(path==='/index.html'||/^\/assets\/images\/[a-zA-Z0-9_.-]+$/.test(path))){res.writeHead(404);res.end('Not found');return;}
  const data=await readFile(resolve(root,'.'+path));res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:data);
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,host,()=>console.log(`Lanello Heights: http://${host}:${port}`));
