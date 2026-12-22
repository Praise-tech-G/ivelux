/* IndexedDB layer. Version 2 promotes product, supplier, sales and stock-movement
 * collections to their own stores. Existing V1 meta collections are copied during
 * the version-change transaction; no user records are cleared or rewritten. */
const C=['debts','bills','batches','money','pays','products','suppliers','sales','stockMovements'];
const NEW=['products','suppliers','sales','stockMovements'];
let IDB=null,STORE=null,queue=Promise.resolve();
const done=t=>new Promise((y,n)=>{t.oncomplete=y;t.onabort=t.onerror=()=>n(t.error)});
const res=r=>new Promise((y,n)=>{r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
function write(d){
 const t=IDB.transaction([...C,'meta'],'readwrite'),rest={...d};
 for(const c of C){
  const s=t.objectStore(c);s.clear();(Array.isArray(d[c])?d[c]:[]).forEach(r=>s.put(r));delete rest[c];
 }
 t.objectStore('meta').put(rest,'rest');return done(t);
}
async function read(){
 const t=IDB.transaction([...C,'meta']);
 const all=await Promise.all([res(t.objectStore('meta').get('rest')),...C.map(c=>res(t.objectStore(c).getAll()))]);
 if(!all[0])return null;
 const d={...all[0]};C.forEach((c,i)=>d[c]=all[i+1]);return d;
}
(async()=>{
 try{
  const o=indexedDB.open('ivelux',2);
  o.onupgradeneeded=e=>{
   const dbx=o.result,tx=o.transaction;
   if(!dbx.objectStoreNames.contains('meta'))dbx.createObjectStore('meta');
   for(const c of C)if(!dbx.objectStoreNames.contains(c))dbx.createObjectStore(c,{autoIncrement:true});
   // On an upgrade from V1, the four new arrays used to live inside meta.rest.
   if(e.oldVersion<2&&dbx.objectStoreNames.contains('meta')){
    const meta=tx.objectStore('meta'),req=meta.get('rest');
    req.onsuccess=()=>{
     // A brand-new database has no meta.rest yet. Leave it absent so the loader can
     // still import a legacy localStorage tk2 snapshot on first launch.
     if(!req.result||typeof req.result!=='object')return;
     const rest=req.result;
     for(const c of NEW){if(Array.isArray(rest[c])){const s=tx.objectStore(c);rest[c].forEach(row=>s.put(row));delete rest[c];}}
     meta.put(rest,'rest');
    };
   }
  };
  IDB=await res(o);STORE=await read();
  if(!STORE){
   const old=JSON.parse(localStorage.getItem('tk2'));
   if(old){const seed={...old};for(const c of C)seed[c]=Array.isArray(old[c])?old[c]:[];await write(seed);STORE=await read();
    if(C.some(c=>(seed[c]||[]).length!==(STORE[c]||[]).length))throw Error('Initial data migration check failed');
   }
  }
 }catch(e){console.error('ivelux local database could not be upgraded safely',e);IDB=null;STORE=null;}
 for(const src of ['app.js','v15.js','engine.js','features.js','final.js','v16.js','v17.js','v18.js','v19.js','v20.js','v21.js']){
  const s=document.createElement('script');s.src=src;s.async=false;document.body.append(s);
 }
})();
