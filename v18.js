/* V18: stock insights, supplier directory, savings groups, Excel export. */
(()=>{
const keep=()=>{save('tk2',db);draw()};
const ask=(q,d='')=>(prompt(q,d)||'').trim();
const card=(h,body)=>`<section class="v18-card"><h3>${h}</h3>${body}</section>`;
const row=(a,b,c='')=>`<div class="v18-row"><span><b>${a}</b><small>${b}</small></span><em>${c}</em></div>`;
const none=t=>`<p class="m">${t}</p>`;
const owing=()=>db.debts.filter(d=>d.dir==='out'&&left(d)>0);

views.Insights=()=>{
 const stock=db.batches.map(b=>{const sold=Math.max(0,b.qty-b.left-gone(b)),days=Math.max(1,diff(b.start,b.end||day())+1),pace=sold/days,profit=r2(taken(b)-b.cost/b.qty*sold);
  return row(esc(b.name),`${sold} of ${b.qty} sold (${Math.round(sold/b.qty*100||0)}%)`+(b.end?`, finished in ${days} days`:pace?`, about ${Math.ceil(b.left/pace)} ${Math.ceil(b.left/pace)===1?'day':'days'} of stock left`:', no sales yet'),'Profit on units sold '+money(b.cur,profit))}).join('');
 const bills=owing().filter(d=>d.kind==='supplier-expense').map(d=>row(esc(d.n),'Unpaid running cost',money(d.cur,left(d)))).join('');
 return card('Stock performance',stock||none('Add stock to see how fast it sells.'))+card('Costs you owe but have not paid',bills||none('No unpaid running costs.'))};

views.Suppliers=()=>card('Supplier directory',(db.suppliers.map(s=>{
  const owe={};owing().filter(d=>d.n.toLowerCase()===s.name.toLowerCase()).forEach(d=>owe[d.cur]=r2((owe[d.cur]||0)+left(d)));
  return row(esc(s.name),esc([s.phone,s.goods].filter(Boolean).join(', ')||'No contact details'),Object.entries(owe).map(([c,v])=>money(c,v)).join('<br>')||'Nothing owed')+btn('v18edit','Edit details',s.id,'v18-link')}).join('')||none('No suppliers yet.'))+btn('v18sup','Add supplier','','go'));
const details=s=>{s.phone=ask('Phone number',s.phone);s.goods=ask('What do they supply?',s.goods)};
acts.v18sup=()=>{const name=ask('Supplier name');if(!name)return;const s={id:uid(),name,created:day()};details(s);db.suppliers.push(s);keep()};
acts.v18edit=id=>{const s=db.suppliers.find(x=>x.id===id);details(s);keep()};

const groups=()=>db.mukando??=[];
views.Mukando=()=>groups().map(g=>{const who=g.members[g.round%g.members.length],paid=g.paid[g.round]??=[];
  return card(esc(g.name),`<p>Round ${g.round+1}: <b>${esc(who)}</b> receives. ${money(g.cur,paid.length*g.amt)} of ${money(g.cur,g.members.length*g.amt)} collected.</p>`+
  g.members.map((m,i)=>btn('v18pay',(paid.includes(i)?'✓ ':'')+esc(m),g.id+':'+i,paid.includes(i)?'v18-chip on':'v18-chip')).join('')+btn('v18next','Close round',g.id,'v18-link'))}).join('')+
 card('Savings groups',none('Track who has paid and whose turn it is. This records payments only; it does not move money.')+btn('v18new','Start a group','','go'));
acts.v18new=()=>{const name=ask('Group name'),members=name?ask('Member names in payout order, separated by commas').split(',').map(x=>x.trim()).filter(Boolean):[];
 if(members.length<2)return name&&alert('Add at least two members.');
 const amt=amount(ask('Contribution per member each round')),cur=ask('Currency: USD, ZiG or ZAR','USD');
 if(!(amt>0)||!CUR.includes(cur))return alert('Enter a positive amount and USD, ZiG or ZAR.');
 groups().push({id:uid(),name,members,amt,cur,round:0,paid:{}});keep()};
acts.v18pay=key=>{const[id,i]=key.split(':'),g=groups().find(x=>x.id===id),p=g.paid[g.round]??=[],at=p.indexOf(+i);at<0?p.push(+i):p.splice(at,1);keep()};
acts.v18next=id=>{const g=groups().find(x=>x.id===id),n=(g.paid[g.round]||[]).length;
 if(confirm(n<g.members.length?`${g.members.length-n} member(s) have not paid. Close anyway?`:'Close this round?')){g.round++;keep()}};

/* Minimal .xlsx writer: an uncompressed zip, no libraries, works offline. */
const crc=b=>{let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c>>>1^(0xEDB88320&-(c&1))}return~c>>>0};
const le=(n,v)=>Array.from({length:n},(_,i)=>v>>>8*i&255);
function zip(files){const enc=new TextEncoder,out=[],dir=[];let off=0,size=0;
 for(const[name,text]of files){const n=enc.encode(name),d=enc.encode(text),meta=[...le(2,20),...le(2,0x800),...le(2,0),...le(2,0),...le(2,33),...le(4,crc(d)),...le(4,d.length),...le(4,d.length),...le(2,n.length),...le(2,0)];
  const head=new Uint8Array([...le(4,0x04034b50),...meta]),cen=new Uint8Array([...le(4,0x02014b50),...le(2,20),...meta,...le(2,0),...le(2,0),...le(2,0),...le(4,0),...le(4,off)]);
  out.push(head,n,d);dir.push(cen,n);off+=head.length+n.length+d.length;size+=cen.length+n.length}
 const end=new Uint8Array([...le(4,0x06054b50),...le(4,0),...le(2,files.length),...le(2,files.length),...le(4,size),...le(4,off),...le(2,0)]);
 return new Blob([...out,...dir,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
const xml=v=>esc(String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,''));
const cell=v=>typeof v==='number'&&isFinite(v)?`<c><v>${v}</v></c>`:`<c t="inlineStr"><is><t>${xml(v)}</t></is></c>`;
window.iveluxXlsx=()=>{
 const sheets=[['Money','date type cur amt cat note scope'],['Payments','date dir kind cur amt'],['Debts','date dir kind n cur amt paid due note'],['Stock','start name cur qty left cost price supplier end'],['Suppliers','name phone goods']]
  .map(([name,cols])=>{const k=cols.split(' '),data=db[{Money:'money',Payments:'pays',Debts:'debts',Stock:'batches',Suppliers:'suppliers'}[name]]||[];return[name,[k,...data.map(r=>k.map(f=>r[f]))]]});
 const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',P='http://schemas.openxmlformats.org/package/2006/',T='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 const rel=(id,type,to)=>`<Relationship Id="rId${id}" Type="${R}/${type}" Target="${to}"/>`,rels=x=>`<Relationships xmlns="${P}relationships">${x}</Relationships>`;
 return zip([['[Content_Types].xml',`<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/s${i+1}.xml" ContentType="${T}worksheet+xml"/>`).join('')}</Types>`],
  ['_rels/.rels',rels(rel(1,'officeDocument','xl/workbook.xml'))],
  ['xl/workbook.xml',`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${sheets.map(([n],i)=>`<sheet name="${n}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
  ['xl/_rels/workbook.xml.rels',rels(sheets.map((_,i)=>rel(i+1,'worksheet',`worksheets/s${i+1}.xml`)).join(''))],
  ...sheets.map(([,rows],i)=>[`xl/worksheets/s${i+1}.xml`,`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map(r=>`<row>${r.map(cell).join('')}</row>`).join('')}</sheetData></worksheet>`])])};
acts.v18xlsx=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(iveluxXlsx());a.download=`ivelux-${day()}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};

const more=views.More;
views.More=()=>`<div class="v18-tiles">${[['Insights','Stock insights'],['Suppliers','Suppliers'],['Mukando','Savings groups']].map(([id,l])=>btn('go',l,id)).join('')}${btn('v18xlsx','Export to Excel')}</div>`+more();

/* Look: bright blue, white cards, navy balance panel. */
document.head.insertAdjacentHTML('beforeend',`<style>
:root{--navy:#0a63e6;--ink:#0b1c45;--bg:#f6f9ff;--tint:#e8f1ff;--line:#e3ecfa;--blue:#0a63e6;--head:#f6f9fff2}
.v16-card,.v17-card,.v18-card{background:var(--surf);border:1px solid var(--line);border-radius:16px;box-shadow:0 6px 20px #0a63e60f}
.v18-card{padding:16px;margin:0 0 12px}.v18-card h3{margin:0 0 8px}
.v18-row{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--line)}
.v18-row small{display:block;color:var(--mut)}.v18-row em{font-style:normal;font-weight:700;text-align:right}
.v18-tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}
.v18-tiles button,.v18-chip{border:1px solid var(--line);border-radius:12px;background:var(--surf);color:var(--blue);padding:14px 10px;font-weight:700}
.v18-chip{padding:8px 12px;margin:0 6px 6px 0}.v18-chip.on{background:var(--blue);color:#fff}
.v18-link{display:block;border:0;background:none;color:var(--blue);padding:8px 0}
html body{font-size:17px}body small{font-size:14px!important}body nav span{font-size:13px}.v16-eyebrow,[data-a=mode]{display:none!important}
button.go,.v18-card button.go{background:#0a63e6;color:#fff;border-radius:12px}
.v16-nav button.on{color:#0a63e6}#add{background:#0a63e6;color:#fff}
</style>`);
/* One readable light theme: the old night colours clashed with the new ones. */
document.documentElement.removeAttribute('data-d');document.documentElement.style.colorScheme='light';
draw();
})();
