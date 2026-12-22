/* V19: double-entry ledger derived from records (read-only), accrual profit, statements, lessons. */
(()=>{
const INCOME=['Sales','Other income'],COST=['Cost of goods sold','Running costs','Bills','Bad debts'];
window.iveluxLedger=()=>{
 const L=[],skip={n:0},add=(date,cur,dr,cr,v,memo)=>{v=r2(+v||0);if(v>0)L.push({date:date||day(),cur,dr,cr,amt:v,memo:memo||''})};
 const sales=db.sales||[],ok=new Set;
 sales.forEach(s=>{if(s.status!=='complete'){if(!s.status)skip.n++;return}
  const b=batch(s.batch);add(s.date,s.cur,'Cash','Sales',s.paid,s.name);add(s.date,s.cur,'Receivables','Sales',s.owed,s.name);
  if(b&&b.qty)add(s.date,s.cur,'Cost of goods sold','Stock',b.cost/b.qty*s.n,s.name)});
 db.debts.forEach(d=>{const stock=d.dir==='out'&&(d.batch||d.stockPurchase||d.kind==='supplier-stock');
  if(d.dir==='in'&&d.saleId){if(!sales.some(s=>s.id===d.saleId&&s.status==='complete'))return}
  else if(d.dir==='in'){if(d.batch){skip.n++;return}add(d.date,d.cur,'Receivables',d.kind==='lent'?'Cash':'Other income',d.amt,d.n)}
  else add(d.date,d.cur,stock?'Stock':'Running costs','Payables',d.amt,d.n);
  ok.add(d.id);if(d.off)add(d.offDate,d.cur,'Bad debts','Receivables',d.amt-(d.real||0),d.n)});
 db.pays.forEach(p=>{if(p.kind==='lost')return;
  if(p.debt){if(ok.has(p.debt))p.dir==='in'?add(p.date,p.cur,'Cash','Receivables',p.amt,'Payment received'):add(p.date,p.cur,'Payables','Cash',p.amt,'Payment made')}
  else if(p.kind==='bill')add(p.date,p.cur,'Bills','Cash',p.amt,p.billName)});
 db.money.forEach(x=>x.type==='in'?add(x.date,x.cur,'Cash','Other income',x.amt,x.note||x.cat):x.type==='out'&&add(x.date,x.cur,'Running costs','Cash',x.amt,x.note||x.cat));
 db.batches.forEach(b=>{const credit=db.debts.filter(d=>d.dir==='out'&&d.batch===b.id).reduce((s,d)=>s+d.amt,0);add(b.start,b.cur,'Stock','Cash',b.cost-credit,b.name)});
 L.sort((a,b)=>a.date.localeCompare(b.date));L.skipped=skip.n;return L};

const totals=L=>{const t={};L.forEach(e=>{const c=t[e.cur]??={};c[e.dr]=r2((c[e.dr]||0)+e.amt);c[e.cr]=r2((c[e.cr]||0)-e.amt)});return t};
const sum=(c,keys,sign)=>r2(keys.reduce((s,k)=>s+sign*(c[k]||0),0));
let month=day().slice(0,7);
const report=()=>{
 const all=iveluxLedger(),period=totals(all.filter(e=>e.date.startsWith(month))),to=totals(all.filter(e=>e.date.slice(0,7)<=month));
 const line=(a,v,c)=>`<tr><td>${a}</td><td style="text-align:right;white-space:nowrap">${money(c,v)}</td></tr>`;
 const html=Object.keys(to).map(c=>{const p=period[c]||{},inc=sum(p,INCOME,-1),cost=sum(p,COST,1);
  return `<h4>${c} profit and loss</h4><table width="100%">${INCOME.map(k=>line(k,-(p[k]||0),c)).join('')}${COST.map(k=>line(k,p[k]||0,c)).join('')}${line('<b>Profit</b>',r2(inc-cost),c)}</table>
  <h4>${c} position at month end</h4><table width="100%">${line('Cash movement since records began',to[c].Cash||0,c)}${line('Customers owe you',to[c].Receivables||0,c)}${line('Stock at cost',to[c].Stock||0,c)}${line('You owe suppliers',-(to[c].Payables||0),c)}</table>`}).join('');
 return{all,html:(html||'<p>No records yet.</p>')+(all.skipped?`<p><small>${all.skipped} older record(s) lack the detail needed and are left out.</small></p>`:'')}};
const file=(name,type,text)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};

views.Ledger=()=>{const r=report();return `<section class="v18-card"><h3>Profit and position, ${month}</h3>${btn('v19prev','Earlier month','','v18-chip')}${btn('v19next','Later month','','v18-chip')}${r.html}<p><small>Personal and business records are combined. Unpaid costs count when recorded.</small></p>${btn('v19statement','Download statement','','v18-link')}${btn('v19csv','Download ledger (CSV)','','v18-link')}</section>`};
const shift=n=>{const d=new Date(month+'-15T12:00');d.setMonth(d.getMonth()+n);month=d.toISOString().slice(0,7);draw()};
acts.v19prev=()=>shift(-1);acts.v19next=()=>shift(1);
acts.v19statement=()=>file(`ivelux-statement-${month}.html`,'text/html',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Statement ${month}</title><body style="font-family:sans-serif;max-width:600px;margin:auto;padding:16px"><h2>ivelux statement, ${month}</h2><p>Prepared from records entered by the user. Not audited or certified.</p>${report().html}`);
acts.v19csv=()=>{const q=v=>{let s=String(v);if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
 file(`ivelux-ledger-${day()}.csv`,'text/csv',[['Date','Currency','Debit','Credit','Amount','Memo'],...iveluxLedger().map(e=>[e.date,e.cur,e.dr,e.cr,e.amt,e.memo])].map(r=>r.map(q).join(',')).join('\r\n'))};

views.Learn=()=>[['Price from your full cost','Add stock, transport and packaging, then divide by the units you can sell. Price above that figure.'],['Cash is not profit','Money from selling stock includes what you paid for it. Set that part aside to restock.'],['Give credit carefully','Agree an amount and a date before handing over goods, and record it at once.'],['Keep money apart','Pay yourself a set amount from the business instead of taking cash as you need it.']].map(([h,t])=>`<section class="v18-card"><h3>${h}</h3><p>${t}</p></section>`).join('');

const more=views.More;
views.More=()=>`<div class="v18-tiles">${btn('go','Profit and ledger','Ledger')}${btn('go','Business lessons','Learn')}</div>`+more();
draw();
})();
