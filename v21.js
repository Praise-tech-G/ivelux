/* V21 hardening: neutralise markup in stored or restored records before they are drawn. */
(()=>{
const scrub=(o,k)=>{
 if(typeof o==='string'){if(k==='photo')return /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]*$/i.test(o)?o:'';return o.replace(/</g,'‹').replace(/>/g,'›').replace(/"/g,'”')}
 if(o&&typeof o==='object')for(const n of Object.keys(o))o[n]=scrub(o[n],n);
 return o};
const base=draw;draw=function(){scrub(db);base()};
draw();save('tk2',db);
})();
