/* ivelux V17 completion layer: transaction history, recoverable screen lock,
 * supplier settlement accounting, recurring expenses, report/profile screens,
 * bills/stock tabs, export, document metadata and safe additive collections. */
(()=>{
 'use strict';
 const q=s=>document.querySelector(s), safe=s=>esc(s??''), today=()=>day();
 const f=(n,l,v='',type='text',extra='')=>`<label class="v17-field">${safe(l)}<input name="${safe(n)}" type="${type==='decimal'?'number':type==='date'?'date':type==='file'?'file':type==='search'?'search':'text'}" ${type==='decimal'?'inputmode="decimal" step="0.01"':''} value="${type==='file'?'':safe(v)}" ${extra}></label>`;
 const sel=(n,l,opts,value='')=>`<label class="v17-field">${safe(l)}<select name="${safe(n)}">${opts.map(([v,t])=>`<option value="${safe(v)}" ${String(v)===String(value)?'selected':''}>${safe(t)}</option>`).join('')}</select></label>`;
 const vf=(kind,body,label='Save',ref='')=>`<form data-v17="${safe(kind)}" data-ref="${safe(ref)}" novalidate>${body}<p class="err" role="alert"></p><button class="go v17-submit">${safe(label)}</button></form>`;
 const cur=(c)=>c||'USD', rnd=n=>Math.round((Number(n)||0)*100)/100, amt=n=>rnd(Number(String(n??'').replace(',','.'))||0);
 const account=id=>db.v16Accounts.find(a=>a.id===id), bal=a=>{let n=amt(a.opening);db.money.filter(m=>m.v16&&m.accountId===a.id).forEach(m=>n+=m.type==='in'?amt(m.amt):-amt(m.amt));db.v16AccountEvents.filter(e=>e.accountId===a.id).forEach(e=>n+=e.dir==='in'?amt(e.amount):-amt(e.amount));return rnd(n)};
 const balAt=(a,cutoff)=>{let n=amt(a.opening);db.money.filter(m=>m.v16&&m.accountId===a.id&&(m.date||'')<=cutoff).forEach(m=>n+=m.type==='in'?amt(m.amt):-amt(m.amt));db.v16AccountEvents.filter(e=>e.accountId===a.id&&(e.date||'')<=cutoff).forEach(e=>n+=e.dir==='in'?amt(e.amount):-amt(e.amount));return rnd(n)};
 function balanceChanges(){const d=new Date();d.setDate(d.getDate()-7);const cutoff=d.toISOString().slice(0,10);return CUR.map(c=>{const current=rnd(db.v16Accounts.filter(a=>a.cur===c).reduce((s,a)=>s+bal(a),0)),previous=rnd(db.v16Accounts.filter(a=>a.cur===c).reduce((s,a)=>s+balAt(a,cutoff),0));return {cur:c,current,previous,pct:previous>0?Math.round((current-previous)/previous*100):null}}).filter(x=>db.v16Accounts.some(a=>a.cur===x.cur))}
 const accOpts=(currency='')=>db.v16Accounts.filter(a=>(!currency||a.cur===currency)&&a.kind!=='float').map(a=>[a.id,`${a.name} · ${a.cur}`]);
 const fmt=d=>d?new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
 const daysBetween=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/86400000);
 const norm=s=>String(s||'').trim().toLowerCase();
 const currentView=()=>typeof view==='function'?view():(db.mode==='business'?'b':'p');
 const debtScope=d=>d?.scope||(d?.batch||d?.saleId||d?.kind==='work'||String(d?.kind||'').startsWith('supplier-')?'b':'p');
 const moneyScope=m=>m?.scope||(m?.hustleId||m?.jobId?'b':'p');
 const billScope=b=>b?.scope||(b?.hustleId?'b':'p');
 const payScope=p=>{const d=p?.debt&&(db.debts||[]).find(x=>x.id===p.debt);if(d)return debtScope(d);if(String(p?.kind||'').startsWith('supplier-'))return 'b';const b=p?.billId&&(db.bills||[]).find(x=>x.id===p.billId);return b?billScope(b):(p?.scope||'p')};
 const debtInCurrentView=d=>debtScope(d)===currentView();
 const rowVisible=r=>{
  if(['sale','legacy-sale','agent','stock','job','shift'].includes(r.source))return currentView()==='b';
  if(r.source==='money')return moneyScope(r.raw)===currentView();
  if(r.source==='debt')return debtInCurrentView(r.raw);
  if(r.source==='pay')return payScope(r.raw)===currentView();
  if(r.source==='event'){
   const type=r.raw?.type||'';
   if(type==='transfer')return true;
   if(['retail-sale','retail-sale-refund','float-transfer','float-sale','agent-sale','supplier-payment','shift-expense','shift-payment','shift-earnings'].includes(type))return currentView()==='b';
   return currentView()==='p';
  }
  return true;
 };
 db.products=Array.isArray(db.products)?db.products:[];
 db.suppliers=Array.isArray(db.suppliers)?db.suppliers:[];
 db.sales=Array.isArray(db.sales)?db.sales:[];
 db.stockMovements=Array.isArray(db.stockMovements)?db.stockMovements:[];
 db.recurringExpenses=Array.isArray(db.recurringExpenses)?db.recurringExpenses:[];
 db.exchangeRates=db.exchangeRates&&typeof db.exchangeRates==='object'?db.exchangeRates:{};
 db.profile=db.profile&&typeof db.profile==='object'?db.profile:{};
 db.v17Version=17;
 // Non-destructive catalogue migration: preserve every batch and create one catalogue row per distinct product name.
 db.batches.forEach(b=>{
  if(!db.products.some(p=>norm(p.name)===norm(b.name)))db.products.push({id:uid(),name:b.name,cur:b.cur,category:'General',photo:'',created:b.start||day()});
  if(b.supplier&&!db.suppliers.some(s=>norm(s.name)===norm(b.supplier)))db.suppliers.push({id:uid(),name:b.supplier,created:b.start||day()});
  if(!db.stockMovements.some(m=>m.type==='opening-purchase'&&m.batchId===b.id))db.stockMovements.push({id:uid(),batchId:b.id,productName:b.name,type:'opening-purchase',date:b.start||day(),quantity:amt(b.qty),amount:amt(b.cost),cur:b.cur,note:'Migrated from existing stock batch'});
 });
 db.sales.forEach(s=>{
  if(!s.id)s.id=uid();
  const b=db.batches.find(x=>x.id===s.batch);
  if(s.paid!==undefined&&b&&!b.log.some(l=>l.saleId===s.id)){
   const l=b.log.find(x=>x.s&&x.date===s.date&&Number(x.sold)===Number(s.n)&&!x.saleId);
   if(l)l.saleId=s.id;
  }
  if(!s.status)s.status='complete';
  if(!db.stockMovements.some(m=>m.saleId===s.id))db.stockMovements.push({id:uid(),saleId:s.id,batchId:s.batch,productName:s.name,type:'sale',date:s.date||day(),quantity:-amt(s.n),amount:rnd(amt(s.n)*amt(s.price)),cur:s.cur,note:'Migrated from existing sale history'});
 });
 db.debts.filter(d=>d.dir==='out').forEach(d=>{if(d.n&&!db.suppliers.some(s=>norm(s.name)===norm(d.n)))db.suppliers.push({id:uid(),name:d.n,created:d.date||day()})});
 if(!db.v17Migrated){db.v17Migrated=true;save('tk2',db)}


 function recordedSales(fromDate='',toDate='',currency=''){
  if(currentView()!=='b')return [];
  const rows=[];
  (db.batches||[]).forEach(b=>(b.log||[]).forEach(l=>{
   const date=l.date||b.start||day(),quantity=amt(l.sold);if(!(quantity>0)||l.reversed)return;
   if(fromDate&&date<fromDate||toDate&&date>toDate||currency&&b.cur!==currency)return;
   const linked=l.saleId&&db.sales.find(s=>s.id===l.saleId);if(linked?.status==='reversed')return;
   rows.push({date,cur:b.cur,amount:rnd(quantity*amt(b.price)+amt(l.adj)),batchId:b.id,productName:b.name,saleId:l.saleId||'',estimated:!l.saleId&&amt(l.span)>1,source:'retail'});
  }));
  (db.agentEvents||[]).filter(e=>e.type==='sale').forEach(e=>{if(fromDate&&e.date<fromDate||toDate&&e.date>toDate||currency&&e.cur!==currency)return;rows.push({date:e.date||day(),cur:e.cur,amount:amt(e.received),source:'agent',face:amt(e.face),commission:rnd(amt(e.received)-amt(e.costConsumed))})});
  return rows;
 }
 function allRows(){
  const rows=[];
  (db.money||[]).forEach(m=>rows.push({id:m.id,source:'money',date:m.date||day(),cur:m.cur,amount:amt(m.amt),dir:m.type==='in'?'in':m.type==='out'?'out':'other',kind:m.type==='in'?'Money in':m.type==='out'?'Money out':m.type==='move'?'Transfer':'Adjustment',title:m.note||m.cat||'Money record',sub:m.cat|| (m.v16?'Hustle or personal':'Legacy record'),editable:m.type==='in'||m.type==='out',rate:m.unitsPerUSD??null,raw:m}));
  (db.pays||[]).forEach(p=>{const d=p.debt&&db.debts.find(x=>x.id===p.debt);rows.push({id:p.id,source:'pay',date:p.date||day(),cur:p.cur,amount:amt(p.amt),dir:p.dir==='out'?'out':'in',kind:p.kind==='bill'?'Bill payment':p.kind==='supplier-expense'?'Supplier expense payment':p.kind==='supplier-stock'?'Supplier stock payment':p.kind==='lost'?'Debt written off':'Debt payment',title:p.billName||d?.n||p.note||'Payment',sub:p.kind==='bill'?'Bill':d?.note||p.kind||'Payment',rate:p.unitsPerUSD??null,editable:false,raw:p});});
  (db.debts||[]).forEach(d=>{const remaining=Math.max(0,amt(d.amt)-amt(d.paid));rows.push({id:d.id,source:'debt',date:d.date||day(),cur:d.cur,amount:remaining,dir:'other',kind:d.voided?'Voided balance':d.dir==='out'?'Supplier / amount you owe':'Customer / amount owed to you',title:d.n||'Unnamed contact',sub:`${d.note||d.kind||'Balance'} · ${money(d.cur,amt(d.paid))} paid of ${money(d.cur,d.amt)}${d.due?' · Due '+d.due:''}`,rate:d.unitsPerUSD??null,editable:!d.voided&&!d.saleId,raw:d});});
  (db.sales||[]).forEach(s=>rows.push({id:s.id,source:'sale',date:s.date||day(),cur:s.cur,amount:amt(s.total??s.n*s.price),dir:'other',kind:s.status==='reversed'?'Sale reversed':'Goods sale',title:s.name||'Sale',sub:`${s.n} unit(s) · ${s.who||'Walk-in'} · Received ${money(s.cur,amt(s.paid))}${s.owed?` · ${money(s.cur,s.owed)} outstanding`:''}`,rate:s.unitsPerUSD??null,editable:false,raw:s}));
  (db.jobs||[]).forEach(j=>rows.push({id:j.id,source:'job',date:j.date||j.created||day(),cur:j.cur||'USD',amount:amt(j.agreed),dir:'other',kind:j.completed?'Completed piece job':'Piece job',title:j.title||'Piece job',sub:`${j.client||'No client'} · Received ${money(j.cur,amt(j.paid))} · Outstanding ${money(j.cur,Math.max(0,amt(j.agreed)-amt(j.paid)))}`,editable:false,raw:j}));
  (db.shifts||[]).forEach(x=>rows.push({id:x.id,source:'shift',date:x.date||day(),cur:x.cur||'USD',amount:amt(x.earned),dir:'other',kind:'Transport shift',title:x.vehicle||'Transport work shift',sub:`Collections ${money(x.cur,x.collections)} · Handed over ${money(x.cur,x.handed)} · Personal earnings ${money(x.cur,x.earned)} · Received ${money(x.cur,x.received)} · Costs ${money(x.cur,x.costs)}`,editable:false,raw:x}));
  (db.batches||[]).forEach(b=>(b.log||[]).forEach((l,i)=>{if(!l.sold||l.saleId||l.reversed)return;rows.push({id:`${b.id}:${i}`,source:'legacy-sale',date:l.date||b.start||day(),cur:b.cur,amount:rnd(amt(l.sold)*amt(b.price)+amt(l.adj)),dir:'in',kind:amt(l.span)>1?'Estimated sales from stock count':'Legacy goods sale',title:b.name||'Goods sale',sub:`${l.sold} units · older stock history; no separate payment/account record`,editable:false,raw:l})}));
  (db.agentEvents||[]).forEach(e=>{const b=db.agentBooks.find(x=>x.id===e.bookId);rows.push({id:e.id,source:'agent',date:e.date||day(),cur:e.cur,amount:e.type==='sale'?amt(e.received):amt(e.paid),dir:e.type==='sale'?'in':'out',kind:e.type==='sale'?'Agent sale':'Float top-up',title:b?.provider||'Agent float',sub:e.type==='sale'?`${money(e.cur,e.face)} float sold · ${money(e.cur,rnd(amt(e.received)-amt(e.costConsumed)))} estimated commission`:`${money(e.cur,e.face)} float added`,rate:e.unitsPerUSD??null,editable:false,raw:e})});
  (db.v16AccountEvents||[]).forEach(e=>{if(['retail-sale','float-transfer','float-sale','agent-sale'].includes(e.type)||e.paymentId&&(db.pays||[]).some(p=>p.id===e.paymentId))return;rows.push({id:e.id,source:'event',date:e.date||day(),cur:e.cur,amount:amt(e.amount),dir:e.dir||'other',kind:e.type==='transfer'?'Account transfer':e.type==='supplier-payment'?'Supplier payment':e.type==='retail-sale-refund'?'Sale refund':e.type==='shift-expense'?'Work expense':e.type==='shift-payment'?'Shift payment':e.type==='shift-earnings'?'Shift earnings':'Account movement',title:e.note||'Account movement',sub:account(e.accountId)?.name||'Account',rate:e.unitsPerUSD??null,editable:false,raw:e})});
  (db.stockMovements||[]).forEach(m=>{if(m.type==='sale')return;rows.push({id:m.id,source:'stock',date:m.date||day(),cur:m.cur,amount:amt(m.amount),dir:m.type==='purchase'||m.type==='opening-purchase'?'out':'other',kind:m.type==='purchase'||m.type==='opening-purchase'?'Stock purchase':'Stock movement',title:m.productName||'Goods',sub:`${m.quantity||0} units${m.note?' · '+m.note:''}`,rate:m.unitsPerUSD??null,editable:false,raw:m})});
  (db.recurringExpenses||[]).filter(x=>!x.active).forEach(x=>{});
  return rows.filter(rowVisible).sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.id).localeCompare(String(a.id)));
 }
 let histFilter='all',histQuery='';
 function historyMarkup(){
  let rows=allRows();
  if(histFilter==='in')rows=rows.filter(x=>x.dir==='in');
  if(histFilter==='out')rows=rows.filter(x=>x.dir==='out');
  if(histFilter==='sales')rows=rows.filter(x=>['sale','agent'].includes(x.source)&&x.kind.toLowerCase().includes('sale'));
  if(histQuery){const term=norm(histQuery);rows=rows.filter(x=>norm([x.title,x.sub,x.kind,x.cur,x.date].join(' ')).includes(term))}
  if(!rows.length)return `<div class="v16-empty"><h3>No matching activity</h3><p>Try another search or filter.</p></div>`;
  return rows.map(r=>`<article class="v17-tx-row"><div class="v17-tx-ico ${r.dir==='in'?'in':r.dir==='out'?'out':'other'}">${r.dir==='in'?'↙':r.dir==='out'?'↗':'↔'}</div><div class="v17-tx-main"><b>${safe(r.title)}</b><small>${safe(r.kind)} · ${fmt(r.date)} · ${safe(r.sub)}</small>${r.rate?`<small>Saved rate: ${safe(r.cur)} ${safe(r.rate)} per US$1</small>`:''}</div><div class="v17-tx-end"><strong>${money(r.cur,r.amount)}</strong>${r.editable?`<button data-a="v17EditTx" data-id="${safe(r.source+'|'+r.id)}">Edit</button>`:''}${r.source==='sale'&&r.raw.status!=='reversed'?`<button data-a="v17ReverseSale" data-id="${safe(r.id)}">Reverse</button>`:''}${r.source==='pay'?`<button data-a="v17EditPay" data-id="${safe(r.id)}">Edit</button>`:''}${r.source==='debt'&&r.editable?`<button data-a="v17EditDebt" data-id="${safe(r.id)}">Edit</button>`:''}</div></article>`).join('');
 }
 function historyView(){return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">YOUR RECORDS</p><h2>Transaction history</h2><p>Browse and correct recorded activity.</p></div></div><input id="v17-history-search" type="search" placeholder="Search transactions, people or notes" value="${safe(histQuery)}"><div class="v17-tabs">${[['all','All'],['in','Money in'],['out','Money out'],['sales','Sales']].map(([v,l])=>`<button class="${histFilter===v?'on':''}" data-a="v17HistFilter" data-id="${v}">${l}</button>`).join('')}</div><div id="v17-history-results">${historyMarkup()}</div><div class="v17-card"><b>Export your records</b><p>Download a CSV file that opens in Excel and other spreadsheet applications.</p><button class="go" data-a="v17ExportCSV">Export CSV</button><button data-a="v17ExportJSON">Export JSON backup</button></div></div>`}

 function editMoneyForm(id){const m=db.money.find(x=>x.id===id);if(!m)return;const options=accOpts(m.cur);const isV16=!!m.v16;
  const body=f('date','Transaction date',m.date||day(),'date')+f('amt','Amount',m.amt,'decimal')+(isV16?`<input type="hidden" name="cur" value="${safe(m.cur||'USD')}"><p class="v17-note">Currency: <b>${safe(m.cur||'USD')}</b></p>`:sel('cur','Currency',CUR.map(c=>[c,c]),m.cur||'USD'))+f('rate','Units of this currency per US$1',m.unitsPerUSD??(m.cur==='USD'?1:db.rate?.[m.cur]||db.exchangeRates?.[m.cur]||''),'decimal')+f('note','Description',m.note||'')+f('cat','Category',m.cat||'Other')+(isV16?sel('accountId','Money account',options,m.accountId):'<p class="v17-note">This is an older transaction. It is not linked to a specific account because V15 did not store that information. Editing it will not assign it to an account balance.</p>');
  show('Edit transaction',vf('moneyedit',body,'Save changes',id)+`<button class="v17-danger" data-a="v17DeleteTx" data-id="${safe(id)}">Delete transaction</button>`);
 }
 function editPayForm(id){const p=db.pays.find(x=>x.id===id);if(!p)return;const d=p.debt&&db.debts.find(x=>x.id===p.debt),bill=p.billId&&db.bills.find(x=>x.id===p.billId),ev=db.v16AccountEvents.find(x=>x.paymentId===p.id),acctId=p.accountId||ev?.accountId||'',options=accOpts(p.cur);if(p.kind==='bill'&&bill?.every==='month'){show('Recurring bill payment',`<p>This payment belongs to a monthly bill whose due period has already advanced. Its historic payment is kept read-only to protect the next billing period.</p>`);return;}const accountField=options.length?sel('accountId','Paid from',options,acctId||options[0]?.[0]):'<p class="v17-note">No account is linked to this historical payment.</p>';show('Edit payment',vf('payedit',f('date','Payment date',p.date||day(),'date')+f('amt','Amount',p.amt,'decimal')+f('rate','Currency units per US$1',p.unitsPerUSD??(p.cur==='USD'?1:db.rate?.[p.cur]||db.exchangeRates?.[p.cur]||''),'decimal')+(ev?accountField:'')+`<p class="v17-note">${safe(d?.n||p.billName||'Payment')} · ${safe(p.kind||'Payment')} · Currency ${safe(p.cur)}. The original currency cannot be changed here.</p>`,'Save changes',id));}
 function editDebtForm(id){const d=db.debts.find(x=>x.id===id);if(!d||d.voided||d.saleId){show('This balance is read-only','<p>This record is linked to a reversed or completed goods sale, or has been voided. Use the sale or a separate correction entry to protect the linked history.</p>');return;}const body=f('name','Person or supplier',d.n||'')+f('date','Date recorded',d.date||day(),'date')+f('amount','Original amount',d.amt,'decimal')+f('due','Due date',d.due||'','date')+f('note','What this is for',d.note||'')+f('rate','Currency units per US$1',d.unitsPerUSD??(d.cur==='USD'?1:db.rate?.[d.cur]||''),'decimal')+`<p class="v17-note">Currency ${safe(d.cur)} and balance type are fixed because repayments already use them. The revised original amount cannot be lower than payments already recorded (${money(d.cur,d.paid)} paid).</p>`;show('Edit balance',vf('debtedit',body,'Save changes',id));}
 function reverseSaleForm(id){const s=db.sales.find(x=>x.id===id);if(!s||s.status==='reversed')return;const batch=db.batches.find(x=>x.id===s.batch),log=batch?.log.find(x=>x.saleId===s.id);if(!batch||!log){show('Sale cannot be reversed automatically','<p>This older sale is not linked to a restorable stock record. It has been kept unchanged. Check the original stock records and use a manual correction.</p>');return;}const debt=s.debtId&&db.debts.find(d=>d.id===s.debtId)||db.debts.find(d=>d.saleId===s.id);
  if(debt&&amt(debt.paid)>0){show('Sale cannot be reversed yet',`<p>This sale already has a customer repayment recorded. To protect the debt and cash history, this one cannot be automatically reversed. Record a return/refund separately and correct the customer balance.</p>`);return}
  const acct=s.accountId||db.v16AccountEvents.find(e=>e.saleId===s.id&&e.type==='retail-sale')?.accountId;if(amt(s.paid)>0&&!accOpts(s.cur).length){show('Refund account needed',`<p>No ${safe(s.cur)} account is available for the cash refund. Add an account in that currency, then try again.</p>`);return;}
  show('Reverse sale',vf('reversesale',`<p>This will restore ${safe(s.n)} unit(s) to stock, cancel unpaid credit and reverse the sale value.</p>${amt(s.paid)>0?`<p class="v17-note">Cash collected at sale: <b>${money(s.cur,s.paid)}</b>. This amount will be refunded to the original account.</p>${sel('accountId','Refund from',accOpts(s.cur),acct||'')}`:`<p class="v17-note">No cash refund is recorded because no amount was collected for this sale.</p>`}`,'Reverse sale',id));
 }
 function reverseSale(id,fdata){const s=db.sales.find(x=>x.id===id);if(!s||s.status==='reversed')throw Error('Sale not found or already reversed.');const b=db.batches.find(x=>x.id===s.batch);if(!b)throw Error('The original stock batch could not be found.');
  const l=b.log.find(x=>x.saleId===s.id);if(!l)throw Error('This older sale is not linked to a restorable stock movement. It has been kept unchanged; use a manual stock adjustment after checking the original records.');
  const d=s.debtId&&db.debts.find(x=>x.id===s.debtId)||db.debts.find(x=>x.saleId===s.id);if(d&&amt(d.paid)>0)throw Error('This sale has repayments. Reverse it manually after reconciling the customer balance.');
  if(amt(s.paid)>0){const a=account(fdata.accountId);if(!a||a.cur!==s.cur)throw Error('Choose the original currency account for the cash refund.');db.v16AccountEvents.push({id:uid(),date:day(),dir:'out',amount:amt(s.paid),cur:s.cur,accountId:a.id,note:'Refund for reversed sale: '+s.name,type:'retail-sale-refund',saleId:s.id,unitsPerUSD:s.unitsPerUSD??(s.cur==='USD'?1:db.rate?.[s.cur]||null)});}
  if(d){d.voided=true;d.paid=d.amt;d.voidDate=day();}
  b.left=amt(b.left)+amt(l.sold);b.adj=rnd(amt(b.adj)-amt(l.adj));l.reversed=true;l.sold=0;l.adj=0;
  if(b.end&&b.left>0)b.end='';s.status='reversed';s.reversedDate=day();
  db.stockMovements.push({id:uid(),saleId:s.id,batchId:b.id,productName:b.name,type:'sale-return',date:day(),quantity:amt(s.n),amount:amt(s.total),cur:s.cur,note:'Reversed sale'});
 }
 function v17SaleForm(){const batches=db.batches.filter(b=>!b.end&&b.left>0);if(!batches.length){show('Record sale','<p>Add stock before recording a sale.</p>'+btn('v17NewProduct','Add goods'));return}
  const batch=batches[0],accounts=accOpts(batch.cur);show('Record a sale',vf('sale',sel('batchId','Product',batches.map(b=>[b.id,`${b.name} · ${b.left} left · ${money(b.cur,b.price)} each`]),batch.id)+f('date','Sale date',day(),'date')+f('quantity','Quantity','1','decimal')+f('price','Selling price per unit',batch.price,'decimal')+f('collected','Money received now','','decimal')+f('customer','Customer name (required if not fully paid)')+sel('accountId','Received into',accounts,accounts[0]?.[0])+f('rate','Currency units per US$1',batch.cur==='USD'?1:(db.rate?.[batch.cur]||''),'decimal')+`<p class="v17-note">Leave “Money received now” blank to record the full sale as received. Any unpaid amount becomes customer credit. Sales and cash received are kept separate.</p>`,'Save sale'));
 }
 function v17RestockForm(id='') {const batch=db.batches.find(b=>b.id===id),products=db.products.map(p=>[p.name,p.name]);show('Restock goods',vf('restock',sel('productName','Product',products,batch?.name||products[0]?.[0])+f('quantity','Quantity purchased','','decimal')+f('cost','Total purchase cost','','decimal')+f('price','Selling price per unit',batch?.price||'','decimal')+sel('cur','Currency',CUR.map(c=>[c,c]),batch?.cur||'USD')+f('rate','Currency units per US$1',batch?.unitsPerUSD??(batch?.cur==='USD'?1:db.rate?.[batch?.cur]||''),'decimal')+f('supplier','Supplier',batch?.supplier||'')+f('date','Purchase date',day(),'date'),'Save restock',id));}
 function v17ProductForm(){show('Add goods',vf('product',f('name','Product name')+f('category','Category','General')+f('photo','Product photo (optional)','','file','accept="image/*"')+f('quantity','Opening quantity','','decimal')+f('cost','Total cost including transport','','decimal')+f('price','Selling price per unit','','decimal')+sel('cur','Currency',CUR.map(c=>[c,c]),'USD')+f('rate','Currency units per US$1','1','decimal')+f('supplier','Supplier (optional)')+f('date','Purchase date',day(),'date'),'Add product'));}
 function imageData(file){return new Promise((resolve,reject)=>{if(!file)return resolve('');if(file.size>700000)return reject(Error('Choose an image under 700 KB.'));const r=new FileReader;r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Could not read this image.'));r.readAsDataURL(file)});}
 function goodsView(){if(typeof view==='function'&&view()==='p')return `<div class="v16-page"><div class="v16-empty"><h3>Goods are for Business / Hustle mode</h3><p>Stock, purchases and sales stay in your business records. Switch modes to manage them.</p><button data-a="${db.mode==='both'?'side':'setmode'}" data-id="business">Switch to Business / Hustle</button></div></div>`;const mode=db.v17GoodsTab||'stock';const tabs=[['stock','Stock'],['sales','Sales'],['restock','Restock']];let body='';
  if(mode==='stock'){
   const active=db.batches.filter(b=>!b.end&&b.left>0);
   body=active.length?active.map(b=>{const p=db.products.find(x=>norm(x.name)===norm(b.name)),sold=amt(b.qty)-amt(b.left),value=rnd(amt(b.left)*amt(b.cost)/Math.max(1,amt(b.qty)));return `<article class="v17-product"><div class="v17-product-image">${p?.photo?`<img src="${p.photo}" alt="${safe(p.name)}">`:'<span>▦</span>'}</div><div class="v17-product-info"><b>${safe(b.name)}</b><small>${b.left} of ${b.qty} left · ${money(b.cur,b.price)} each</small><small>Sold ${sold} · Stock at cost ${money(b.cur,value)}</small><div class="v17-inline-actions"><button data-a="v17Restock" data-id="${safe(b.id)}">Restock</button><button data-a="restock" data-id="${safe(b.id)}">Insights</button></div></div></article>`}).join(''):'<div class="v16-empty"><h3>No stock yet</h3><p>Add the goods you buy and sell. Stock quantities stay separate from your personal items.</p><button data-a="v17NewProduct">Add goods</button></div>';
   body+=`<div class="v17-card"><b>Stock count</b><p>Update quantities to help keep stock records accurate.</p>${countForm(active)}</div><button class="go" data-a="v17NewProduct">＋ Add goods</button>`;
  }else if(mode==='sales'){
   const sales=db.sales.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
   body=`<button class="go" data-a="v17Sale">＋ Record a sale</button>`+(sales.length?sales.map(s=>`<article class="v17-list-row"><div><b>${safe(s.name)}</b><small>${fmt(s.date)} · ${s.n} units · ${safe(s.who||'Walk-in')} · ${s.status==='reversed'?'Reversed':s.owed?money(s.cur,s.owed)+' owed':'Paid'}</small></div><strong>${money(s.cur,s.total??s.n*s.price)}</strong>${s.status!=='reversed'?`<button data-a="v17ReverseSale" data-id="${safe(s.id)}">Reverse</button>`:''}</article>`).join(''):'<p class="v16-muted">No sales recorded yet.</p>');
  }else{
   const completed=db.batches.filter(b=>b.end),low=db.batches.filter(b=>!b.end&&b.qty>0&&b.left<=Math.max(2,b.qty*.2));
   body=`<button class="go" data-a="v17Restock">＋ Record stock purchase</button><h3>Low stock</h3>${low.map(b=>`<div class="v17-list-row"><span><b>${safe(b.name)}</b><small>${b.left} left</small></span><button data-a="v17Restock" data-id="${safe(b.id)}">Restock</button></div>`).join('')||'<p class="v16-muted">No low-stock warnings.</p>'}<h3>Finished batches</h3>${completed.map(b=>`<div class="v17-list-row"><span><b>${safe(b.name)}</b><small>Finished ${fmt(b.end)} · ${b.qty-b.left} sold</small></span><strong>${money(b.cur,amt(b.total??(b.qty-b.left)*b.price)-b.cost)}</strong><button data-a="v17Restock" data-id="${safe(b.id)}">Buy again</button></div>`).join('')||'<p class="v16-muted">No finished batches yet.</p>'}`;
  }
  return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">BUSINESS ONLY</p><h2>Goods</h2><p>Products, sales and stock movements.</p></div><button class="v16-round-add" data-a="v17NewProduct">＋</button></div><div class="v17-tabs">${tabs.map(([v,l])=>`<button class="${mode===v?'on':''}" data-a="v17GoodsTab" data-id="${v}">${l}</button>`).join('')}</div>${body}</div>`;
 }

 function billPaid(b){return Math.min(amt(b.amt),Math.max(0,amt(b.paid)))}
 function billsView(){
  const active=db.bills.filter(b=>billScope(b)===currentView()&&billPaid(b)<amt(b.amt)).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
  const done=(db.pays||[]).filter(p=>p.kind==='bill'&&payScope(p)===currentView()).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const mode=db.v17BillTab||'upcoming';
  const iconFor=n=>/rent|house/i.test(n)?'⌂':/school|fee/i.test(n)?'▤':/electric|zesa|power/i.test(n)?'ϟ':/loan|debt/i.test(n)?'↗':/water/i.test(n)?'◌':/data|airtime/i.test(n)?'◉':'□';
  const ring=b=>{const remaining=Math.max(0,amt(b.amt)-billPaid(b)),held=Math.min(remaining,Math.max(0,amt(b.saved))),pct=remaining?Math.min(100,held/remaining*100):100;return `<span class="v17-ring" style="--pct:${pct}%"><b>${Math.round(pct)}%</b></span>`};
  let body='';
  if(mode==='upcoming'){
   body=active.map(b=>{
    const remaining=rnd(Math.max(0,amt(b.amt)-billPaid(b))),held=Math.min(remaining,amt(b.saved)),toSave=Math.max(0,remaining-held),days=Math.max(1,daysBetween(day(),b.due||day())+1),daily=rnd(toSave/days);
    return `<article class="v17-bill-card"><span class="v17-bill-icon">${iconFor(b.name)}</span><div class="v17-bill-copy"><b>${safe(b.name)}</b><small>${b.due&&b.due<day()?'Overdue':`Due ${fmt(b.due)}`} · ${b.every==='month'?'Recurring monthly':'One-time'}</small><div class="v17-bill-progress"><i style="width:${Math.min(100,remaining?held/remaining*100:100)}%"></i></div><small>${money(b.cur,held)} set aside · ${money(b.cur,remaining)} still due · Aim for ${money(b.cur,daily)}/day</small></div>${ring(b)}<div class="v17-inline-actions">${btn('aside','Add money',b.id)}${btn('v17BillPaid','Record payment',b.id)}</div></article>`
   }).join('')||'<p class="v16-muted">No upcoming bills. Add a bill when you need to plan for a future payment.</p>';
   const currencies=[...new Set(active.map(b=>b.cur))];
   const tips=currencies.map(c=>{const list=active.filter(b=>b.cur===c),need=rnd(list.reduce((s,b)=>s+Math.max(0,amt(b.amt)-billPaid(b)-Math.min(Math.max(0,amt(b.amt)-billPaid(b)),amt(b.saved))),0));return `${money(c,need)} remains to set aside across ${list.length} unpaid commitment${list.length===1?'':'s'}. Put aside a little on stronger earning days without using your protected working float.`}).join(' ');
   body=`<button class="go" data-a="new" data-id="bill">＋ Add a bill</button>${body}<div class="v17-card"><b>Daily saving tip</b><p>${safe(tips||'Start by adding a bill and choosing a realistic date. ivelux will estimate a daily amount to set aside.')}</p></div>`;
  }else{
   body=done.map(p=>`<article class="v17-list-row"><span><b>${safe(p.billName||'Bill payment')}</b><small>Paid ${fmt(p.date)} · ${safe(p.accountName||'Account payment')}</small></span><strong>${money(p.cur,p.amt)}</strong></article>`).join('')||'<p class="v16-muted">No completed bill payments yet.</p>';
  }
  const recurring=db.recurringExpenses.filter(x=>x.active!==false&&(x.scope||(x.hustleId?'b':'p'))===currentView());
  const recurringHtml=`<div class="v17-section-head"><h3>Recurring expenses</h3><button data-a="v17RecurringNew">＋ Add</button></div>${recurring.map(r=>`<div class="v17-list-row"><span><b>${safe(r.name)}</b><small>${safe(r.frequency)} · Next ${fmt(r.nextDate)} · ${safe(r.hustleName||'Personal')}</small></span><strong>${money(r.cur,r.amount)}</strong><button data-a="v17RecordRecurring" data-id="${safe(r.id)}">Record payment</button></div>`).join('')||'<p class="v16-muted">Add regular transport, data, rent, stock or other costs. ivelux will remind you; it will never mark them paid automatically.</p>'}`;
  return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">PLAN AHEAD</p><h2>Bills & commitments</h2><p>Prepare without forgetting the money you need for work.</p></div><button class="v16-round-add" data-a="new" data-id="bill">＋</button></div><div class="v17-tabs"><button class="${mode==='upcoming'?'on':''}" data-a="v17BillTab" data-id="upcoming">Upcoming</button><button class="${mode==='completed'?'on':''}" data-a="v17BillTab" data-id="completed">Completed</button></div>${body}<div class="v17-card">${recurringHtml}</div></div>`;
 }
 function billPaymentForm(id){
  const b=db.bills.find(x=>x.id===id);if(!b)return;
  const due=Math.max(0,amt(b.amt)-billPaid(b)),options=accOpts(b.cur);
  show('Record bill payment',vf('billpay',f('date','Payment date',day(),'date')+f('amount','Amount paid',due,'decimal')+sel('accountId','Paid from',options,options[0]?.[0]||'')+f('rate','Currency units per US$1',b.cur==='USD'?1:(db.rate?.[b.cur]||''),'decimal')+`<p class="v17-note">${safe(b.name)} · ${money(b.cur,due)} remains. Payment reduces the account balance and the amount still due. Money set aside is only a plan until you record an actual payment.</p>`,'Record payment',id));
 }
 let addType='in';
 function addView(){
  const tabs=[['in','Income'],['out','Expense'],['sale','Sale'],['stock','Stock']];
  let body='';
  if(addType==='in'||addType==='out'){
   const options=accOpts(),defaultAccount=options[0]?.[0]||'',hustles=[['','Personal / shared'],...db.hustles.map(h=>[h.id,h.name])];
   body=options.length?vf('transaction',`<input type="hidden" name="txType" value="${addType}">`+f('date','Transaction date',day(),'date')+f('amount','Amount','','decimal')+sel('accountId',addType==='in'?'Received into':'Paid from',options,defaultAccount)+sel('hustleId','Link to activity',hustles,'')+f('note','Description','','text')+sel('category','Category',(addType==='in'?['Work','Sales','Commission','Job payment','Other income']:['Materials','Transport','Food','Fees','Operating cost','Other']).map(x=>[x,x]),addType==='in'?'Work':'Other')+f('rate','Currency units per US$1 (optional)',db.rate?.[account(defaultAccount)?.cur]||'','decimal')+`<p class="v17-note">The selected account determines the currency. The exchange rate is saved with this transaction and will not change when you update the rate later.</p>`,'Save transaction'):`<div class="v16-empty"><h3>No money account yet</h3><p>Add an account and opening balance before recording money.</p><button data-a="v16AddAccount">Add money account</button></div>`;
  }else if(addType==='sale')body=`<div class="v17-card"><b>Record a sale</b><p>Record product sales, money received and any customer credit separately.</p><button class="go" data-a="v17Sale">Open sales form</button></div>`;
  else body=`<div class="v17-card"><b>Manage goods and stock</b><p>Add a product with opening stock or record a new stock purchase.</p><button class="go" data-a="v17NewProduct">Add goods</button><button data-a="v17Restock">Record restock</button></div>`;
  return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">QUICK RECORD</p><h2>Add transaction</h2><p>Choose what happened and save it with the right date and account.</p></div></div><div class="v17-tabs">${tabs.map(([v,l])=>`<button class="${addType===v?'on':''}" data-a="v17AddType" data-id="${v}">${l}</button>`).join('')}</div>${body}<p class="v17-note">You can browse or correct saved entries in <button class="v17-text-button" data-a="go" data-id="History">Transaction history</button>.</p></div>`;
 }
 function profileView(){const p=db.profile||{};return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">YOUR DETAILS</p><h2>Profile</h2><p>These details can appear on your own exports and documents.</p></div></div><div class="v17-profile-card"><span class="v17-avatar">${safe((p.name||'i').trim().slice(0,1).toUpperCase())}</span><div><b>${safe(p.name||'Your name')}</b><small>${safe(p.phone||'No phone added')} · ${safe(p.location||'Location not set')}</small></div></div>${vf('profile',f('name','Your name',p.name||'')+f('phone','Phone number',p.phone||'')+f('location','Town or area',p.location||'')+f('work','Main work or activity',p.work||''),'Save profile')}<p class="v17-note">Your profile stays on this device. It is not sent to ivelux servers.</p></div>`;}
 function settingsView(){return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">PREFERENCES</p><h2>Settings & privacy</h2><p>Control your records and how ivelux works.</p></div></div><div class="v17-settings-list"><button data-a="v17Profile">♙<span><b>Profile</b><small>Name and personal details</small></span>›</button><button data-a="v17Rates">¤<span><b>Exchange rates</b><small>Set rates used on future transactions</small></span>›</button><button data-a="plus">◇<span><b>ivelux Plus & activation</b><small>Feature access, lifetime definition and payment status</small></span>›</button><button data-a="lock">▣<span><b>App lock</b><small>Screen lock; not encryption</small></span>›</button><button data-a="secure">♧<span><b>Encrypted backup</b><small>Protect an export with a password</small></span>›</button><button data-a="backup">⇧<span><b>Export backup</b><small>Save a copy of your records</small></span>›</button><button data-a="privacy">◈<span><b>Privacy information</b><small>Where your data is stored</small></span>›</button><button data-a="mode">◐<span><b>Appearance</b><small>Switch light or dark mode</small></span>›</button></div><p class="v17-note">Forgotten PIN recovery removes only the screen lock. It does not delete records. App lock is not a replacement for device security or encrypted backups.</p></div>`;}
 function reportsView(){
  const chosen=CUR.includes(db.v17ReportCurrency)?db.v17ReportCurrency:'USD';
  const from=new Date();from.setDate(from.getDate()-29);const start=from.toISOString().slice(0,10);
  const sales=recordedSales(start,'',chosen),income=db.money.filter(m=>m.type==='in'&&m.cur===chosen&&m.date>=start&&moneyScope(m)===currentView()),expenses=db.money.filter(m=>m.type==='out'&&m.cur===chosen&&m.date>=start&&moneyScope(m)===currentView());
  const categories={};expenses.forEach(x=>categories[x.cat||'Other']=(categories[x.cat||'Other']||0)+amt(x.amt));
  db.pays.filter(p=>p.cur===chosen&&p.date>=start&&(p.kind==='bill'||p.kind==='supplier-expense')&&payScope(p)===currentView()).forEach(p=>categories[p.kind==='bill'?'Bills':'Supplier operating costs']=(categories[p.kind==='bill'?'Bills':'Supplier operating costs']||0)+amt(p.amt));
  db.v16AccountEvents.filter(e=>e.cur===chosen&&e.date>=start&&e.dir==='out'&&['shift-expense','retail-sale-refund'].includes(e.type)&&currentView()==='b').forEach(e=>{const label=e.type==='shift-expense'?'Work / shift costs':'Sale refunds';categories[label]=(categories[label]||0)+amt(e.amount)});
  const top=Object.entries(categories).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const byDay=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const key=d.toISOString().slice(0,10);const v=rnd(sales.filter(x=>x.date===key).reduce((sum,x)=>sum+amt(x.amount),0)+income.filter(x=>x.date===key).reduce((sum,x)=>sum+amt(x.amt),0));return {key,v}});
  const maxV=Math.max(1,...byDay.map(x=>x.v));const points=byDay.map((x,i)=>`${16+i*48},${92-(x.v/maxV*72)}`).join(' ');
  const totalSpend=top.reduce((sum,x)=>sum+x[1],0);
  const donut=top.length?`<div class="v17-donut" style="background:conic-gradient(${top.map((x,i)=>{const a=i===0?0:top.slice(0,i).reduce((s,y)=>s+y[1],0)/totalSpend*100;const b=top.slice(0,i+1).reduce((s,y)=>s+y[1],0)/totalSpend*100;return `${['#1f5dbb','#22a06b','#e0a13a','#a17bd7','#d95d56'][i]} ${a}% ${b}%`}).join(',')})"></div>`:'<div class="v17-donut-empty">No spending<br>records</div>';
  const visiblePays=db.pays.filter(p=>p.cur===chosen&&p.date>=start&&payScope(p)===currentView()),visibleEvents=db.v16AccountEvents.filter(e=>e.cur===chosen&&e.date>=start&&currentView()==='b');
  const salesTotal=rnd(sales.reduce((a,s)=>a+amt(s.amount),0)),incomeTotal=rnd(income.reduce((a,x)=>a+amt(x.amt),0)+visibleEvents.filter(e=>e.dir==='in'&&['shift-earnings','shift-payment'].includes(e.type)).reduce((a,e)=>a+amt(e.amount),0)),expenseTotal=rnd(expenses.reduce((a,x)=>a+amt(x.amt),0)+visiblePays.filter(p=>p.kind==='bill'||p.kind==='supplier-expense').reduce((a,p)=>a+amt(p.amt),0)+visibleEvents.filter(e=>e.dir==='out'&&['shift-expense','retail-sale-refund'].includes(e.type)).reduce((a,e)=>a+amt(e.amount),0));
  const reportDates=[...Array(30)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return d.toISOString().slice(0,10)}),businessFigures=currentView()==='b'&&typeof calc==='function'?calc(reportDates)[chosen]:null;
  const advanced=`${currentView()==='b'?`<div class="v17-card"><b>Advanced stock analytics</b>${stockAnalytics(chosen)}</div>`:''}${PLUS?`<div class="v17-card"><b>Six-month comparison · Plus</b>${Array.from({length:6},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);const key=d.toISOString().slice(0,7);const ins=db.money.filter(m=>m.cur===chosen&&m.type==='in'&&String(m.date).startsWith(key)&&moneyScope(m)===currentView()).reduce((a,m)=>a+amt(m.amt),0);const outs=db.money.filter(m=>m.cur===chosen&&m.type==='out'&&String(m.date).startsWith(key)&&moneyScope(m)===currentView()).reduce((a,m)=>a+amt(m.amt),0);return `<p>${key}: received ${money(chosen,ins)} · spent ${money(chosen,outs)}</p>`}).join('')}</div>`:`<div class="v17-card"><b>Six-month comparison · Plus</b><p>Compare income and spending across six months with ivelux Plus.</p><button data-a="plus">Explore ivelux Plus</button></div>`}`;
  return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">YOUR NUMBERS</p><h2>Reports</h2><p>Last 30 days · records in ${chosen}. Currencies are shown separately.</p></div></div><div class="v17-tabs">${CUR.map(c=>`<button class="${chosen===c?'on':''}" data-a="v17ReportCurrency" data-id="${c}">${c}</button>`).join('')}</div><div class="v17-summary-grid"><div><small>Sales recorded</small><b>${money(chosen,salesTotal)}</b></div><div><small>Other income</small><b>${money(chosen,incomeTotal)}</b></div><div><small>Recorded expenses</small><b>${money(chosen,expenseTotal)}</b></div>${businessFigures?`<div><small>Gross profit estimate</small><b>${money(chosen,businessFigures.gross)}</b></div><div><small>Net business estimate</small><b>${money(chosen,businessFigures.net)}</b></div>`:''}</div><div class="v17-card"><b>Recorded sales and income · 7 days</b><svg class="v17-line-chart" viewBox="0 0 352 110" role="img" aria-label="Line chart of recorded income and sales in ${chosen}"><path d="M16 92H336" stroke="var(--line)" fill="none"/><polyline points="${points}" fill="none" stroke="#1f5dbb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${byDay.map((x,i)=>`<circle cx="${16+i*48}" cy="${92-x.v/maxV*72}" r="3.5" fill="#1f5dbb"/>`).join('')}</svg><div class="v17-chart-labels">${byDay.map(x=>`<small>${new Date(x.key+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short'})}</small>`).join('')}</div><p>${chosen} recorded sales and income: <b>${money(chosen,rnd(salesTotal+incomeTotal))}</b></p></div><div class="v17-card"><b>Spending by category</b><div class="v17-donut-wrap">${donut}<div>${top.map((x,i)=>`<p><i class="v17-legend" style="background:${['#1f5dbb','#22a06b','#e0a13a','#a17bd7','#d95d56'][i]}"></i>${safe(x[0])} · ${money(chosen,x[1])}</p>`).join('')}</div></div>${!top.length?'<p class="v16-muted">No recorded expenses in this period.</p>':''}</div>${advanced}<button class="go" data-a="v17ExportCSV">Export report as CSV</button></div>`;
 }
 function stockAnalytics(currency='USD'){
  const active=db.batches.filter(b=>!b.end&&b.cur===currency),all=db.batches.filter(b=>b.cur===currency);
  const stockValue=active.reduce((s,b)=>s+amt(b.left)*amt(b.cost)/Math.max(1,amt(b.qty)),0);
  const sold=all.reduce((s,b)=>s+b.log.filter(l=>!l.reversed).reduce((n,l)=>n+amt(l.sold),0),0);
  const low=active.filter(b=>b.qty>0&&b.left<=Math.max(2,b.qty*.2));
  const batchesByProduct={};all.forEach(b=>(batchesByProduct[norm(b.name)]??=[]).push(b));
  const products=Object.entries(batchesByProduct).map(([name,list])=>{const quantity=list.reduce((n,b)=>n+b.log.filter(l=>!l.reversed).reduce((a,l)=>a+amt(l.sold),0),0);const revenue=list.reduce((n,b)=>n+b.log.filter(l=>!l.reversed).reduce((a,l)=>a+amt(l.sold)*amt(b.price)+amt(l.adj),0),0);const cogs=list.reduce((n,b)=>n+b.log.filter(l=>!l.reversed).reduce((a,l)=>a+amt(l.sold)*amt(b.cost)/Math.max(1,amt(b.qty)),0),0);const complete=list.filter(b=>b.end);const days=complete.length?rnd(complete.reduce((n,b)=>n+Math.max(1,daysBetween(b.start,b.end)+1),0)/complete.length):null;return {name:list[0].name,quantity,revenue,cogs,margin:rnd(revenue-cogs),days}}).sort((a,b)=>b.revenue-a.revenue).slice(0,5);
  return `<div class="v17-analytics"><p>${active.length} active stock batch(es) · ${sold} units sold · ${low.length} low-stock batch(es).</p><p>Estimated stock at cost: <b>${money(currency,stockValue)}</b></p><h4>Top recorded products</h4>${products.map(x=>`<div class="v17-list-row"><span><b>${safe(x.name)}</b><small>${x.quantity} units sold · ${x.days?`average batch duration ${x.days} days`:'not enough completed batches'}</small></span><strong>${money(currency,x.margin)} estimated gross margin</strong></div>`).join('')||'<p>No product sales recorded in this currency yet.</p>'}<h4>Reorder attention</h4>${low.map(b=>`<p>${safe(b.name)}: ${b.left} of ${b.qty} units remain.</p>`).join('')||'<p>No low-stock batches at the current warning threshold.</p>'}<p class="v17-note">These figures use recorded batch costs and sales. They are estimates; verify stock counts, returns and damaged goods before making purchasing decisions.</p></div>`;
 }
 function moreView(){return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">YOUR ivelux</p><h2>More</h2><p>Manage records, people and settings.</p></div></div><div class="v17-settings-list"><button data-a="go" data-id="Add">＋<span><b>Add transaction</b><small>Record income, expenses, sales or stock</small></span>›</button><button data-a="go" data-id="History">▤<span><b>Transaction history</b><small>Browse, edit and export activity</small></span>›</button><button data-a="go" data-id="Reports">▥<span><b>Reports</b><small>Income, spending and business performance</small></span>›</button><button data-a="go" data-id="People">♙<span><b>People</b><small>Customers and suppliers</small></span>›</button><button data-a="go" data-id="Stock">▦<span><b>Goods & stock</b><small>Products, sales and restocking</small></span>›</button><button data-a="go" data-id="Profile">●<span><b>Profile</b><small>Your details</small></span>›</button><button data-a="go" data-id="Settings">⚙<span><b>Settings & privacy</b><small>Security, currency and backups</small></span>›</button><button data-a="v17Templates">▧<span><b>Hustle templates</b><small>Set up common work activities</small></span>›</button><button data-a="v16Accounts">¤<span><b>Money accounts</b><small>Cash, mobile money and float</small></span>›</button></div><div class="v17-card">${views.Me()}</div><p class="v17-note">Your records stay on this device unless you choose to export or share them.</p></div>`;}
 function peopleView(){
  const role=db.v17PeopleTab||'c',search=norm(db.v17PeopleSearch||'');
  const uniq=list=>{const m=new Map();list.filter(Boolean).forEach(n=>{const k=norm(n);if(k&&!m.has(k))m.set(k,String(n).trim())});return [...m.values()].sort((a,b)=>a.localeCompare(b))};
  const customerNames=uniq([...(typeof names==='function'?names('c'):[]),...(db.people||[]).filter(x=>x.role==='c').map(x=>x.n),...db.sales.map(x=>x.who),...db.debts.filter(x=>x.dir==='in').map(x=>x.n)]);
  const supplierNames=uniq([...(typeof names==='function'?names('s'):[]),...db.suppliers.map(x=>x.name),...db.batches.map(x=>x.supplier),...db.debts.filter(x=>x.dir==='out').map(x=>x.n)]);
  const list=role==='s'?supplierNames:customerNames,filtered=list.filter(n=>!search||norm(n).includes(search));
  const outstanding=n=>{const d=db.debts.filter(x=>!x.voided&&debtInCurrentView(x)&&norm(x.n)===norm(n)&&x.dir===(role==='s'?'out':'in'));return CUR.map(c=>[c,rnd(d.filter(x=>x.cur===c).reduce((s,x)=>s+left(x),0))]).filter(x=>x[1]>0)};
  const totals=CUR.map(c=>[c,rnd(list.reduce((s,n)=>s+db.debts.filter(d=>!d.voided&&debtInCurrentView(d)&&norm(d.n)===norm(n)&&d.dir===(role==='s'?'out':'in')&&d.cur===c).reduce((v,d)=>v+left(d),0),0))]).filter(x=>x[1]);
  return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">YOUR CONTACTS</p><h2>People</h2><p>Customers and suppliers are shared between Personal and Business modes.</p></div><button class="v16-round-add" data-a="newperson" data-id="${role}">＋</button></div><div class="v17-tabs"><button class="${role==='c'?'on':''}" data-a="v17PeopleTab" data-id="c">Customers</button><button class="${role==='s'?'on':''}" data-a="v17PeopleTab" data-id="s">Suppliers</button></div><div class="v17-total-strip">${totals.map(x=>`<span><small>${role==='s'?'You owe':'Owed to you'} · ${x[0]}</small><b>${money(x[0],x[1])}</b></span>`).join('')||`<span><small>${role==='s'?'Supplier balances':'Customer balances'}</small><b>${money('USD',0)}</b></span>`}</div><input id="v17-people-search" type="search" placeholder="Search people" value="${safe(db.v17PeopleSearch||'')}"><div class="v17-people-list">${filtered.map(n=>{const due=outstanding(n),initials=n.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();return `<button data-a="person" data-id="${role}:${safe(n)}"><span class="v17-initials">${safe(initials)}</span><span><b>${safe(n)}</b><small>${role==='s'?'Supplier':'Customer'}${due.length?' · '+due.map(x=>money(...x)).join(' · '):' · No outstanding balance'}</small></span>›</button>`}).join('')||'<p class="v16-muted">No matching people yet.</p>'}</div></div>`;
 }
 function fullPersonHistory(key){
  const [role,...rest]=String(key||'c:').split(':'),name=rest.join(':');
  const ds=db.debts.filter(d=>debtInCurrentView(d)&&norm(d.n)===norm(name)&&d.dir===(role==='s'?'out':'in'));
  const ids=new Set(ds.map(d=>d.id));
  const historyRows=[
   ...ds.map(d=>({date:d.date||'',label:d.voided?'Voided balance':role==='s'?'Supplier balance':'Customer credit',amount:d.amt,cur:d.cur,detail:d.note||''})),
   ...db.pays.filter(p=>ids.has(p.debt)&&payScope(p)===currentView()).map(p=>({date:p.date||'',label:'Payment recorded',amount:p.amt,cur:p.cur,detail:p.kind||''}))
  ];
  if(role==='s'&&currentView()==='b') historyRows.push(...db.stockMovements.filter(m=>norm(m.supplier)===norm(name)).map(m=>({date:m.date||'',label:'Stock movement',amount:m.amount,cur:m.cur,detail:`${m.quantity||0} units · ${m.productName||''}`})));
  if(role!=='s'&&currentView()==='b') historyRows.push(...db.sales.filter(s=>norm(s.who)===norm(name)).map(s=>({date:s.date||'',label:s.status==='reversed'?'Sale reversed':'Goods purchased',amount:s.total??s.n*s.price,cur:s.cur,detail:`${s.n} units · ${s.name}`})));
  const rows=historyRows.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  show('Full history · '+safe(name),`<p class="v17-note">Full recorded history for this contact. This is based only on records entered on this device.</p>${rows.map(r=>`<div class="v17-list-row"><span><b>${safe(r.label)}</b><small>${fmt(r.date)} · ${safe(r.detail)}</small></span><strong>${money(r.cur,r.amount)}</strong></div>`).join('')||'<p>No recorded history yet.</p>'}`);
 }
 function recurringForm(){const options=db.hustles.map(h=>[h.id,h.name]);show('Add recurring expense',vf('recurring',f('name','What is the expense?','','text','e.g. Transport or data')+f('amount','Amount','','decimal')+sel('cur','Currency',CUR.map(c=>[c,c]),'USD')+sel('frequency','Repeat', [['weekly','Weekly'],['fortnightly','Every two weeks'],['monthly','Monthly'],['yearly','Yearly']],'weekly')+f('nextDate','Next expected date',day(),'date')+sel('accountId','Pay from',accOpts(),accOpts()[0]?.[0]||'')+sel('scope','Financial mode',[['p','Personal'],['b','Business']],currentView())+sel('hustleId','Link to hustle',[['','No specific hustle'],...options],'')+f('category','Category','Operating cost'),'Save reminder'));}
 function nextRecurring(d,frequency){const x=new Date(d+'T12:00:00');if(frequency==='weekly')x.setDate(x.getDate()+7);else if(frequency==='fortnightly')x.setDate(x.getDate()+14);else if(frequency==='yearly')x.setFullYear(x.getFullYear()+1);else x.setMonth(x.getMonth()+1);return x.toISOString().slice(0,10);}
 function recurringPay(id){const r=db.recurringExpenses.find(x=>x.id===id);if(!r)return;const a=account(r.accountId);show('Record recurring expense',vf('recurringpay',f('date','Date paid',day(),'date')+f('amount','Amount paid',r.amount,'decimal')+f('rate','Currency units per US$1',r.cur==='USD'?1:(db.rate?.[r.cur]||''),'decimal')+`<p class="v17-note">${safe(r.name)} · ${money(r.cur,r.amount)} expected</p>`,'Record payment',id));}
 function rateForm(){show('Exchange rates',vf('rates',f('ZiG','ZiG per US$1',db.rate?.ZiG||db.exchangeRates?.ZiG||'','decimal')+f('ZAR','ZAR per US$1',db.rate?.ZAR||db.exchangeRates?.ZAR||'','decimal')+`<p class="v17-note">Rates are only used as a reference when a transaction is entered. Each new transaction stores the rate entered or available at that time. Updating a rate does not rewrite earlier transactions. For USD, the rate is always 1.</p>`,'Save rates'));}
 function templateView(){const templates=[
  {name:'Piece-job worker',type:'piece',cats:['Materials','Transport','Tools','Client meals']},
  {name:'Airtime / digital agent',type:'airtime',cats:['Float top-up','Data','Commission','Service fees']},
  {name:'Musika trader',type:'market',cats:['Stock transport','Stall fee','Packaging','Spoilage']},
  {name:'Transport worker',type:'transport',cats:['Shift costs','Transport','Meals','Uniform']},
  {name:'Small retailer',type:'retail',cats:['Stock','Rent','Electricity','Packaging']},
  {name:'Food vendor',type:'market',cats:['Ingredients','Gas','Stall fee','Transport','Spoilage']},
  {name:'Multi-product shop',type:'retail',cats:['Purchases','Staff','Rent','Utilities','Delivery','Returns']}
 ];
  show('Hustle templates',`<p class="v17-note">Templates add a named hustle and useful categories. They do not create transactions, balances or fictitious stock.</p>${templates.map((t,i)=>`<div class="v17-list-row"><span><b>${safe(t.name)}</b><small>${safe(t.cats.join(' · '))}</small></span><button data-a="v17ApplyTemplate" data-id="${i}">Use template</button></div>`).join('')}`);
 }
 function applyTemplate(i){const templates=[
  {name:'Piece-job worker',type:'piece',cats:['Materials','Transport','Tools','Client meals']},
  {name:'Airtime / digital agent',type:'airtime',cats:['Float top-up','Data','Commission','Service fees']},
  {name:'Musika trader',type:'market',cats:['Stock transport','Stall fee','Packaging','Spoilage']},
  {name:'Transport worker',type:'transport',cats:['Shift costs','Transport','Meals','Uniform']},
  {name:'Small retailer',type:'retail',cats:['Stock','Rent','Electricity','Packaging']},
  {name:'Food vendor',type:'market',cats:['Ingredients','Gas','Stall fee','Transport','Spoilage']},
  {name:'Multi-product shop',type:'retail',cats:['Purchases','Staff','Rent','Utilities','Delivery','Returns']}
 ];const t=templates[i];if(!t)return;
  const existing=db.hustles.find(h=>h.type===t.type&&norm(h.name)===norm(t.name));commit(()=>{db.cats=[...new Set([...(db.cats||[]),...t.cats])].slice(0,80);if(!existing)db.hustles.push({id:uid(),name:t.name,type:t.type,description:'Created from ivelux hustle template',created:day()});},existing?'Template categories updated':'Hustle template added');
 }
 function docMetaForm(no){const d=(db.docs||[]).find(x=>String(x.no)===String(no));if(!d)return;show('Edit document details',vf('docmeta',f('number','Document number',d.no)+f('date','Document date',d.date||day(),'date')+`<p class="v17-note">Changing these details updates the saved document; it does not alter underlying transactions.</p>`,'Save changes',String(no)));}
 function exportCSV(){const rows=allRows();const qv=v=>'"'+String(v??'').replace(/^(?=[=+@\t\r]|-(?!\d))/,"'").replace(/"/g,'""')+'"';const lines=[['Date','Type','Description','Details','Currency','Amount','Direction','Rate units per US$1'],...rows.map(r=>[r.date,r.kind,r.title,r.sub,r.cur,r.amount,r.dir,r.raw?.unitsPerUSD??r.raw?.rateAtTime??''])];const csv='\ufeff'+lines.map(row=>row.map(qv).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`ivelux-transactions-${day()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('CSV export created. You can open it in Excel.',false);}
 function exportJSON(){const url=URL.createObjectURL(new Blob([JSON.stringify({app:'ivelux-export',created:day(),data:db},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`ivelux-data-${day()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('JSON export created.',false);}
 function dailyBrief(){const items=[];const todayDate=day();const salesRows=recordedSales(),salesNow=salesRows.filter(s=>daysBetween(s.date||todayDate,todayDate)>=0&&daysBetween(s.date||todayDate,todayDate)<7),salesBefore=salesRows.filter(s=>daysBetween(s.date||todayDate,todayDate)>=7&&daysBetween(s.date||todayDate,todayDate)<14);
  const currencies=[...new Set([...salesNow,...salesBefore].map(s=>s.cur))];for(const c of currencies){const a=salesNow.filter(s=>s.cur===c).reduce((n,s)=>n+amt(s.amount),0),b=salesBefore.filter(s=>s.cur===c).reduce((n,s)=>n+amt(s.amount),0);if(b>0){const pct=Math.round((a-b)/b*100);items.push(`Your recorded ${c} sales are ${pct>=0?'up':'down'} ${Math.abs(pct)}% compared with the previous 7 days.`)}else if(a>0)items.push(`You recorded ${money(c,a)} in sales in the last 7 days. There is not enough earlier data for a comparison.`)}
  const bills=db.bills.filter(b=>billScope(b)===currentView()&&b.amt>b.saved);if(bills.length){const b=bills.sort((x,y)=>String(x.due).localeCompare(String(y.due)))[0];items.push(`${safe(b.name)}: ${money(b.cur,b.saved)} set aside of ${money(b.cur,b.amt)}. ${money(b.cur,Math.max(0,b.amt-b.saved))} remains.`)}
  const debt=db.debts.filter(d=>d.dir==='in'&&!d.voided&&debtInCurrentView(d)&&left(d)>0);if(debt.length){const total=CUR.map(c=>[c,rnd(debt.filter(d=>d.cur===c).reduce((s,d)=>s+left(d),0))]).filter(x=>x[1]);if(total.length)items.push(`People still owe you ${total.map(x=>money(...x)).join(' · ')}. Consider following up on older balances.`)}
  const goal=(db.goals||[]).filter(g=>amt(g.amt)>0).sort((a,b)=>(amt(b.saved)/amt(b.amt))-(amt(a.saved)/amt(a.amt)))[0];if(goal)items.push(`Savings progress: ${safe(goal.name)} is ${Math.round(Math.min(100,amt(goal.saved)/amt(goal.amt)*100))}% complete.`);
  if(currentView()==='b'&&typeof calc==='function'){
   const last7=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return d.toISOString().slice(0,10)}),previous7=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-7-i);return d.toISOString().slice(0,10)}),p=calc(last7),qv=calc(previous7);
   for(const c of Object.keys(p)){const x=p[c],old=qv[c];if(old&&old.net!==undefined&&x.net!==undefined){items.push(`Recorded ${c} net business result for the last 7 days: ${money(c,x.net)}${old.net!==0?` (previous 7 days: ${money(c,old.net)})`:''}.`);break}}
  }
  return items.slice(0,4);
 }
 function currentPeopleNames(){return typeof names==='function'?names('c'):[];}
 // Screen routing.
 views.Add=addView;views.History=historyView;views.Reports=reportsView;views.Profile=profileView;views.Settings=settingsView;views.People=peopleView;views.Stock=goodsView;views.Bills=billsView;views.More=moreView;
 // Plan calls views.Bills dynamically, so the new two-tab view appears inside Plan as well.
 const originalPlan=views.Plan;views.Plan=function(){return originalPlan()+`<div class="v17-plan-tools"><button data-a="go" data-id="Bills">Open bills & commitments</button><button data-a="v17RecurringNew">＋ Recurring expense</button></div>`};
 const originalToday=views.Today;views.Today=function(){let html=originalToday();const changes=balanceChanges();const changeText=changes.map(x=>x.pct===null?`${x.cur}: building a 7-day baseline`:`${x.cur}: ${x.pct>=0?'+':''}${x.pct}% over 7 days`).join(' · ');html=html.replace(/<div class="v16-hero-foot">([\s\S]*?)<\/div>/,`<div class="v16-hero-foot"><span>${changeText||'Balance changes appear as you build transaction history.'}</span><button data-a="v16Accounts">Manage accounts ${typeof svg==='function'?svg('arrow'):''}</button></div>`);const messages=dailyBrief();const block=`<section class="v17-card v17-brief"><div class="v17-section-head"><h3>Daily brief</h3><span>Based on your records</span></div>${messages.length?messages.map(x=>`<p>• ${x}</p>`).join(''):'<p>As you record more work, sales and spending, ivelux will highlight useful trends and savings progress here.</p>'}</section>`;const i=html.lastIndexOf('</div>');return i>=0?html.slice(0,i)+block+html.slice(i):html+block;};

 Object.assign(acts,{
  add(){tab='Add';draw();scrollTo(0,0)},
  v17AddType(v){if(['in','out','sale','stock'].includes(v)){addType=v;draw()}},
  v17HistFilter(v){histFilter=v;draw()},
  v17ReportCurrency(v){if(CUR.includes(v)){db.v17ReportCurrency=v;draw();}},
  v17EditTx(key){const [source,id]=String(key).split('|');if(source==='money')editMoneyForm(id);},
  v17DeleteTx(id){const m=db.money.find(x=>x.id===id);if(!m)return;if(!confirm('Delete this transaction? Its linked account balance will be recalculated.'))return;commit(()=>db.money=db.money.filter(x=>x.id!==id),'Transaction deleted');},
  v17EditPay:editPayForm,
  v17EditDebt:editDebtForm,
  v17ReverseSale:reverseSaleForm,
  v17GoodsTab(v){db.v17GoodsTab=v;draw()},
  v17BillTab(v){db.v17BillTab=v;draw()},
  v17PeopleTab(v){db.v17PeopleTab=v;draw()},
  v17NewProduct:v17ProductForm,
  v17Sale:v17SaleForm,
  v17Restock:v17RestockForm,
  v17BillPaid:billPaymentForm,
  v17RecurringNew:recurringForm,
  v17RecordRecurring:recurringPay,
  v17Profile(){tab='Profile';draw()},
  v17Rates:rateForm,
  v17Templates:templateView,
  v17ApplyTemplate:applyTemplate,
  v17ExportCSV:exportCSV,
  v17ExportJSON:exportJSON,
  v17DocMeta:docMetaForm,
  v17SupplierPay(id){const d=db.debts.find(x=>x.id===id);if(!d)return;const list=accOpts(d.cur);show('Record supplier payment',vf('supplierpay',f('date','Payment date',day(),'date')+f('amt','Amount paid','','decimal')+sel('accountId','Paid from',list,list[0]?.[0])+f('rate','Currency units per US$1',d.cur==='USD'?1:(db.rate?.[d.cur]||''),'decimal')+`<p class="v17-note">${safe(d.n)} · Outstanding ${money(d.cur,left(d))}. Stock-purchase repayments reduce cash and the supplier balance; operating-cost repayments also affect profit.</p>`,'Save payment',id));},
  v17StockAnalytics(){show('Advanced stock analytics',stockAnalytics());},
  v17PeopleSearch(){db.v17PeopleSearch=q('#v17-people-search')?.value||'';const app=q('#app');if(app)app.innerHTML=peopleView();},
  v17OpenHistory(){tab='History';draw()},
  v17FullPersonHistory:fullPersonHistory,
  newperson(role){show(role==='s'?'Add supplier':'Add customer',vf('personnew',f('name','Name')+f('phone','Phone (optional)')+f('note','Notes (optional)'),'Save contact',role));},
 });
 // Contact names remain shared, while financial balances and histories are scoped to the selected mode.
 acts.person=function(id){
  const role=String(id||'c:')[0],name=String(id||'').slice(2),person=(db.people||[]).find(x=>x.role===role&&norm(x.n)===norm(name))||{},ds=db.debts.filter(d=>debtInCurrentView(d)&&norm(d.n)===norm(name)&&d.dir===(role==='s'?'out':'in'));
  const ids=new Set(ds.map(d=>d.id)),due=CUR.map(c=>[c,rnd(ds.filter(d=>d.cur===c&&!d.voided).reduce((a,d)=>a+left(d),0))]).filter(x=>x[1]>0);
  const rows=[...ds.map(d=>({date:d.date,label:d.voided?'Voided balance':role==='s'?'Supplier balance':'Customer credit',detail:d.note||d.kind||'',amount:d.amt,cur:d.cur})),...db.pays.filter(p=>ids.has(p.debt)&&payScope(p)===currentView()).map(p=>({date:p.date,label:'Payment',detail:p.kind||'',amount:p.amt,cur:p.cur}))];
  if(currentView()==='b'&&role==='s')rows.push(...db.stockMovements.filter(m=>norm(m.supplier)===norm(name)).map(m=>({date:m.date,label:'Stock movement',detail:`${m.quantity||0} units · ${m.productName||''}`,amount:m.amount,cur:m.cur})));
  if(currentView()==='b'&&role==='c')rows.push(...db.sales.filter(x=>norm(x.who)===norm(name)).map(x=>({date:x.date,label:x.status==='reversed'?'Sale reversed':'Goods sale',detail:`${x.n} units · ${x.name}`,amount:x.total??x.n*x.price,cur:x.cur})));
  rows.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  const phone=person.p||ds.find(x=>x.p)?.p||'',history=rows.map(r=>`<div class="v17-list-row"><span><b>${safe(r.label)}</b><small>${fmt(r.date)} · ${safe(r.detail)}</small></span><strong>${money(r.cur,r.amount)}</strong></div>`).join('')||'<p>No history in this mode yet.</p>';
  const total=due.map(x=>money(...x)).join(' · ')||'None';
  const reminder=role==='c'&&due.length?`<a class="file" target="_blank" rel="noopener" href="https://wa.me/${encodeURIComponent(phone)}?text=${encodeURIComponent(`Hi ${name}, a reminder that ${total} is outstanding. Thank you.`)}">WhatsApp payment reminder</a>`:'';
  show(safe(name),`<p><b>${role==='s'?'You owe':'Owed to you'}: ${total}</b></p>${reminder}${vf('personedit',f('phone','Phone',phone)+f('note','Notes',person.note||''),'Save contact',role+':'+name)}<h3>Financial history · ${currentView()==='b'?'Business / Hustle':'Personal'}</h3>${history}<button data-a="v17FullPersonHistory" data-id="${safe(role+':'+name)}">Open full history</button>`);
 };
 // Route old supplier payment actions into an account-linked form.
 const oldPart=acts.part,oldFull=acts.full;
 acts.part=function(id){const d=db.debts.find(x=>x.id===id);if(d?.dir==='out')return acts.v17SupplierPay(id);return oldPart(id)};
 acts.full=function(id){const d=db.debts.find(x=>x.id===id);if(d?.dir==='out')return acts.v17SupplierPay(id);return oldFull(id)};

 // Existing transaction search fields update only their result section, not the entire page.
 document.addEventListener('change',e=>{
  const form=e.target?.form;if(!form)return;
  if(form.dataset.v17==='transaction'&&e.target.name==='accountId'){const a=account(e.target.value),rate=form.elements.rate;if(rate)rate.value=a?.cur==='USD'?'1':(db.rate?.[a?.cur]||db.exchangeRates?.[a?.cur]||'');}
  if(['sale','product','restock','supplierpay','billpay','recurring'].includes(form.dataset.v17)&&e.target.name==='cur'){const rate=form.elements.rate;if(rate)rate.value=e.target.value==='USD'?'1':(db.rate?.[e.target.value]||db.exchangeRates?.[e.target.value]||'');}
  if(form.dataset.v17==='sale'&&e.target.name==='batchId'){const b=db.batches.find(x=>x.id===e.target.value),rate=form.elements.rate;if(rate)rate.value=b?.cur==='USD'?'1':(db.rate?.[b?.cur]||db.exchangeRates?.[b?.cur]||'');}
 });
 document.addEventListener('input',e=>{
  if(e.target?.id==='v17-history-search'){histQuery=e.target.value;const box=q('#v17-history-results');if(box)box.innerHTML=historyMarkup();}
  if(e.target?.id==='v17-people-search'){db.v17PeopleSearch=e.target.value;const box=q('.v17-people-list');if(box){const app=q('#app');const y=window.scrollY;app.innerHTML=peopleView();window.scrollTo(0,y);const input=q('#v17-people-search');input?.focus();input?.setSelectionRange((db.v17PeopleSearch||'').length,(db.v17PeopleSearch||'').length);}}
 });

 // Forms.
 document.addEventListener('submit',async e=>{
  const el=e.target;if(!el?.dataset?.v17)return;e.preventDefault();const data=Object.fromEntries(new FormData(el));const kind=el.dataset.v17,ref=el.dataset.ref;
  const fail=(message,name)=>{const box=el.querySelector('.err');if(box)box.textContent=message;if(name)el.elements[name]?.focus()};
  const done=(fn,msg)=>{sheet.close();commit(fn,msg)};
  try{
   if(kind==='transaction'){
    const value=amt(data.amount),a=account(data.accountId),type=data.txType==='out'?'out':'in',h=data.hustleId&&db.hustles.find(x=>x.id===data.hustleId);if(!(value>0))return fail('Enter an amount above zero.','amount');if(!a||a.kind==='float')return fail('Choose a cash, mobile-money or bank account.','accountId');const rate=a.cur==='USD'?1:(amt(data.rate)>0?amt(data.rate):db.rate?.[a.cur]||db.exchangeRates?.[a.cur]||null);if(a.cur!=='USD'&&!rate)return fail('Enter or set the exchange rate for '+a.cur+'.','rate');
    return done(()=>{db.money.push({id:uid(),date:data.date||day(),type,cur:a.cur,amt:value,note:(data.note||'').trim(),cat:data.category||'Other',scope:(h||currentView()==='b')?'b':'p',hustleId:h?.id,accountId:a.id,v16:true,unitsPerUSD:rate,at:(data.date||day())+'T12:00:00'});if(a.cur!=='USD')db.exchangeRates={...(db.exchangeRates||{}),[a.cur]:rate};},type==='in'?'Money received recorded':'Expense recorded');
   }
   if(kind==='personnew'){
    const name=(data.name||'').trim(),role=ref==='s'?'s':'c';if(!name)return fail('Enter a name.','name');
    return done(()=>{db.people=Array.isArray(db.people)?db.people:[];const existing=db.people.find(x=>x.role===role&&norm(x.n)===norm(name));if(existing){existing.p=(data.phone||'').trim();existing.note=(data.note||'').trim()}else db.people.push({n:name,role,p:(data.phone||'').trim(),note:(data.note||'').trim()});if(role==='s'&&!db.suppliers.some(x=>norm(x.name)===norm(name)))db.suppliers.push({id:uid(),name,created:day()});},'Contact saved');
   }
   if(kind==='personedit'){
    const role=String(ref||'c:')[0],name=String(ref||'').slice(2);if(!name)return fail('Contact not found.');
    return done(()=>{db.people=Array.isArray(db.people)?db.people:[];const existing=db.people.find(x=>x.role===role&&norm(x.n)===norm(name));if(existing){existing.p=(data.phone||'').trim();existing.note=(data.note||'').trim()}else db.people.push({n:name,role,p:(data.phone||'').trim(),note:(data.note||'').trim()});},'Contact details updated');
   }
   if(kind==='moneyedit'){
    const m=db.money.find(x=>x.id===ref),value=amt(data.amt);if(!m)return fail('Transaction not found.');if(!(value>0))return fail('Enter an amount above zero.','amt');
    if(m.v16){const a=account(data.accountId);if(!a||a.cur!==data.cur)return fail('Choose an account with the same currency.','accountId');}
    const rate=data.cur==='USD'?1:(amt(data.rate)>0?amt(data.rate):db.rate?.[data.cur]||db.exchangeRates?.[data.cur]||null);if(data.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this transaction.','rate');
    return done(()=>{m.date=data.date||m.date;m.amt=value;m.cur=data.cur;m.note=(data.note||'').trim();m.cat=(data.cat||'Other').trim();if(m.v16)m.accountId=data.accountId;m.unitsPerUSD=rate;if(data.cur!=='USD'){db.rate={...(db.rate||{}),[data.cur]:rate};db.exchangeRates={...(db.exchangeRates||{}),[data.cur]:rate};}},'Transaction updated');
   }
   if(kind==='debtedit'){
    const d=db.debts.find(x=>x.id===ref),value=amt(data.amount);if(!d||d.voided||d.saleId)return fail('This balance cannot be edited.');if(!data.name.trim())return fail('Enter a person or supplier name.','name');if(!(value>=amt(d.paid)))return fail('Original amount cannot be less than the payments already recorded.','amount');const rate=d.cur==='USD'?1:(amt(data.rate)||d.unitsPerUSD||db.rate?.[d.cur]||db.exchangeRates?.[d.cur]||null);if(d.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this balance.','rate');
    return done(()=>{d.n=data.name.trim();d.date=data.date||d.date;d.amt=value;d.due=data.due||'';d.note=(data.note||'').trim();d.unitsPerUSD=rate;if(d.cur!=='USD')db.rate={...(db.rate||{}),[d.cur]:rate};},'Balance updated');
   }
   if(kind==='payedit'){
    const p=db.pays.find(x=>x.id===ref),value=amt(data.amt);if(!p)return fail('Payment not found.');if(!(value>0))return fail('Enter an amount above zero.','amt');const d=p.debt&&db.debts.find(x=>x.id===p.debt),bill=p.billId&&db.bills.find(x=>x.id===p.billId),ev=db.v16AccountEvents.find(x=>x.paymentId===p.id);if(p.kind==='bill'&&bill?.every==='month')return fail('Historic monthly bill payments are read-only after the billing period advances.');if(d&&amt(d.paid)-amt(p.amt)+value>d.amt)return fail('This edit would make the customer or supplier balance negative.');if(bill){const revised=amt(bill.paid)-amt(p.amt)+value;if(revised<0||revised>amt(bill.amt))return fail('This edit would exceed the bill balance.');}const rate=p.cur==='USD'?1:(amt(data.rate)||p.unitsPerUSD||db.rate?.[p.cur]||db.exchangeRates?.[p.cur]||null);if(p.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this payment.','rate');const a=ev&&account(data.accountId||ev.accountId);if(ev&&(!a||a.cur!==p.cur))return fail('Choose an account in '+p.cur+'.','accountId');
    return done(()=>{if(d)d.paid=rnd(amt(d.paid)-amt(p.amt)+value);if(bill){bill.paid=rnd(amt(bill.paid)-amt(p.amt)+value);bill.saved=Math.min(Math.max(0,amt(bill.amt)-bill.paid),Math.max(0,rnd(amt(bill.saved)+amt(p.amt)-value)));}p.amt=value;p.date=data.date||p.date;p.unitsPerUSD=rate;if(ev){ev.amount=value;ev.date=p.date;ev.unitsPerUSD=rate;ev.accountId=a.id;p.accountId=a.id;}if(p.cur!=='USD')db.rate={...(db.rate||{}),[p.cur]:rate};},'Payment updated');
   }
   if(kind==='reversesale'){
    const s=db.sales.find(x=>x.id===ref),b=s&&db.batches.find(x=>x.id===s.batch),log=b?.log.find(x=>x.saleId===s.id),d=s&&(s.debtId&&db.debts.find(x=>x.id===s.debtId)||db.debts.find(x=>x.saleId===s.id));if(!s||s.status==='reversed')return fail('Sale not found or already reversed.');if(!b||!log)return fail('The original stock movement is not linked. This sale was kept unchanged.');if(d&&amt(d.paid)>0)return fail('This sale has repayments. Reconcile the customer balance before reversing it.');if(amt(s.paid)>0){const a=account(data.accountId);if(!a||a.cur!==s.cur)return fail('Choose a refund account in '+s.cur+'.','accountId');}
    return done(()=>reverseSale(ref,data),'Sale reversed. Stock and account records were updated.');
   }
   if(kind==='sale'){
    const b=db.batches.find(x=>x.id===data.batchId),quantity=amt(data.quantity),price=amt(data.price),total=rnd(quantity*price),collected=data.collected===''?total:amt(data.collected),owing=rnd(total-collected),a=account(data.accountId);
    if(!b||!(quantity>0)||!Number.isInteger(quantity)||quantity>b.left)return fail('Enter a whole quantity up to '+(b?.left||0)+'.','quantity');if(!(price>0)||collected<0||collected>total)return fail('Check the price and amount received.');if(owing>0&&!data.customer.trim())return fail('Enter the customer name for the unpaid amount.','customer');if(collected>0&&(!a||a.cur!==b.cur))return fail('Choose an account in '+b.cur+'.','accountId');
    const id=uid(),adjustment=rnd((price-b.price)*quantity),date=data.date||day(),rate=b.cur==='USD'?1:(amt(data.rate)||db.rate?.[b.cur]||db.exchangeRates?.[b.cur]||null);if(b.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this sale.','rate');
    return done(()=>{b.log.push({date,sold:quantity,span:1,s:1,adj:adjustment,saleId:id});b.left-=quantity;b.adj=rnd((b.adj||0)+adjustment);const sale={id,date,batch:b.id,name:b.name,n:quantity,price,who:(data.customer||'').trim(),cur:b.cur,total,paid:collected,owed,accountId:a?.id||'',unitsPerUSD:rate,status:'complete'};db.sales.push(sale);if(collected>0)db.v16AccountEvents.push({id:uid(),date,dir:'in',amount:collected,cur:b.cur,accountId:a.id,note:'Retail sale: '+b.name,type:'retail-sale',saleId:id,unitsPerUSD:rate});if(owing>0){const d={id:uid(),dir:'in',kind:'work',date,n:sale.who,p:'',cur:b.cur,amt:owing,paid:0,due:'',note:b.name,batch:b.id,saleId:id,scope:'b'};db.debts.push(d);sale.debtId=d.id;}db.stockMovements.push({id:uid(),saleId:id,batchId:b.id,productName:b.name,type:'sale',date,quantity:-quantity,amount:total,cur:b.cur});if(!b.left)b.end=date;},'Sale recorded');
   }
   if(kind==='product'){
    const name=data.name.trim(),quantity=amt(data.quantity),cost=amt(data.cost),price=amt(data.price),rate=data.cur==='USD'?1:(amt(data.rate)||db.rate?.[data.cur]||db.exchangeRates?.[data.cur]||null);if(!name)return fail('Enter a product name.','name');if(!(quantity>0)||!Number.isInteger(quantity))return fail('Enter a whole opening quantity.','quantity');if(cost<0||!(price>0))return fail('Check the product cost and selling price.');if(data.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this purchase.','rate');const photo=await imageData(el.elements.photo.files[0]);
    return done(()=>{let p=db.products.find(x=>norm(x.name)===norm(name));if(!p){p={id:uid(),name,category:(data.category||'General').trim(),photo,cur:data.cur,created:data.date||day()};db.products.push(p);}else{p.category=(data.category||p.category||'General').trim();if(photo)p.photo=photo;}const batch={id:uid(),name,cur:data.cur,qty:quantity,cost,price,supplier:(data.supplier||'').trim(),start:data.date||day(),left:quantity,log:[],end:'',unitsPerUSD:rate};db.batches.push(batch);if(data.supplier&&!db.suppliers.some(s=>norm(s.name)===norm(data.supplier)))db.suppliers.push({id:uid(),name:data.supplier.trim(),created:day()});db.stockMovements.push({id:uid(),batchId:batch.id,productName:name,type:'purchase',date:batch.start,quantity,amount:cost,cur:data.cur,supplier:data.supplier||'',unitsPerUSD:rate});if(data.cur!=='USD')db.rate={...(db.rate||{}),[data.cur]:rate};},'Product and opening stock added');
   }
   if(kind==='restock'){
    const quantity=amt(data.quantity),cost=amt(data.cost),price=amt(data.price),rate=data.cur==='USD'?1:(amt(data.rate)||db.rate?.[data.cur]||db.exchangeRates?.[data.cur]||null);if(!data.productName)return fail('Choose a product.','productName');if(!(quantity>0)||!Number.isInteger(quantity)||cost<0||!(price>0))return fail('Check the quantity, cost and price.');if(data.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this stock purchase.','rate');
    return done(()=>{const b={id:uid(),name:data.productName,cur:data.cur,qty:quantity,cost,price,supplier:(data.supplier||'').trim(),start:data.date||day(),left:quantity,log:[],end:'',unitsPerUSD:rate};db.batches.push(b);if(data.supplier&&!db.suppliers.some(s=>norm(s.name)===norm(data.supplier)))db.suppliers.push({id:uid(),name:data.supplier.trim(),created:day()});db.stockMovements.push({id:uid(),batchId:b.id,productName:b.name,type:'purchase',date:b.start,quantity,amount:cost,cur:b.cur,supplier:b.supplier,unitsPerUSD:rate});if(data.cur!=='USD')db.rate={...(db.rate||{}),[data.cur]:rate};},'Stock purchase recorded');
   }
   if(kind==='supplierpay'){
    const d=db.debts.find(x=>x.id===ref),value=amt(data.amt),a=account(data.accountId);if(!d||d.dir!=='out')return fail('Supplier balance not found.');if(!(value>0)||value>left(d))return fail('Enter an amount up to '+money(d.cur,left(d))+'.','amt');if(!a||a.cur!==d.cur)return fail('Choose an account in '+d.cur+'.','accountId');const rate=d.cur==='USD'?1:(amt(data.rate)||db.rate?.[d.cur]||db.exchangeRates?.[d.cur]||null);if(d.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this payment.','rate');
    return done(()=>{d.paid=rnd(d.paid+value);const p={id:uid(),date:data.date||day(),cur:d.cur,amt:value,dir:'out',kind:d.kind||(d.batch||d.stockPurchase?'supplier-stock':'supplier-expense'),debt:d.id,unitsPerUSD:rate};db.pays.push(p);db.v16AccountEvents.push({id:uid(),date:p.date,dir:'out',amount:value,cur:d.cur,accountId:a.id,note:'Payment to '+d.n,type:'supplier-payment',paymentId:p.id,unitsPerUSD:p.unitsPerUSD});if(d.cur!=='USD')db.rate={...(db.rate||{}),[d.cur]:rate};},'Supplier payment recorded');
   }
   if(kind==='billpay'){
    const b=db.bills.find(x=>x.id===ref),value=amt(data.amount),a=account(data.accountId);if(!b)return fail('Bill not found.');const remaining=Math.max(0,amt(b.amt)-billPaid(b));if(!(value>0)||value>remaining)return fail('Enter a payment up to '+money(b.cur,remaining)+'.','amount');if(!a||a.cur!==b.cur)return fail('Choose an account in '+b.cur+'.','accountId');const rate=b.cur==='USD'?1:(amt(data.rate)||db.rate?.[b.cur]||db.exchangeRates?.[b.cur]||null);if(b.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this payment.','rate');
    return done(()=>{const date=data.date||day(),p={id:uid(),date,cur:b.cur,amt:value,dir:'out',kind:'bill',billId:b.id,billName:b.name,accountId:a.id,accountName:a.name,unitsPerUSD:rate};db.pays.push(p);db.v16AccountEvents.push({id:uid(),date,dir:'out',amount:value,cur:b.cur,accountId:a.id,note:'Bill payment: '+b.name,type:'bill-payment',paymentId:p.id,unitsPerUSD:p.unitsPerUSD});b.paid=rnd(billPaid(b)+value);b.saved=Math.max(0,rnd(amt(b.saved)-value));if(b.paid>=amt(b.amt)-0.005&&b.every==='month'){const[y,m]=String(b.due||date).split('-').map(Number),dd=b.dom||Number(String(b.due||date).slice(8,10))||1,last=new Date(Date.UTC(y,m+1,0)).getUTCDate();b.dom=dd;b.due=new Date(Date.UTC(y,m,Math.min(dd,last))).toISOString().slice(0,10);b.paid=0;b.saved=0;delete b.last;}if(b.cur!=='USD')db.rate={...(db.rate||{}),[b.cur]:rate};},'Bill payment recorded and account balance updated');
   }
   if(kind==='recurring'){
    const value=amt(data.amount),a=account(data.accountId);if(!data.name.trim()||!(value>0))return fail('Enter an expense name and amount.','name');if(!a||a.cur!==data.cur)return fail('Choose a payment account in '+data.cur+'.','accountId');
    return done(()=>db.recurringExpenses.push({id:uid(),name:data.name.trim(),amount:value,cur:data.cur,frequency:data.frequency,nextDate:data.nextDate||day(),accountId:a.id,hustleId:data.hustleId||'',hustleName:db.hustles.find(h=>h.id===data.hustleId)?.name||(data.scope==='b'?'Business':'Personal'),scope:data.hustleId?'b':(data.scope||currentView()),category:data.category||'Operating cost',active:true,created:day()}),'Recurring expense reminder added');
   }
   if(kind==='recurringpay'){
    const r=db.recurringExpenses.find(x=>x.id===ref),value=amt(data.amount),a=r&&account(r.accountId),rate=r?.cur==='USD'?1:(amt(data.rate)||db.rate?.[r?.cur]||db.exchangeRates?.[r?.cur]||null);if(!r||!(value>0)||!a)return fail('Check the recurring expense and amount.');if(r.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this payment.','rate');
    return done(()=>{const date=data.date||day();db.money.push({id:uid(),date,type:'out',cur:r.cur,amt:value,note:r.name,cat:r.category||'Operating cost',scope:r.scope||(r.hustleId?'b':'p'),hustleId:r.hustleId||undefined,accountId:a.id,v16:true,recurringId:r.id,unitsPerUSD:rate});if(r.cur!=='USD')db.rate={...(db.rate||{}),[r.cur]:rate};r.nextDate=nextRecurring(r.nextDate||date,r.frequency);},'Expense payment recorded and next date updated');
   }
   if(kind==='profile')return done(()=>db.profile={name:(data.name||'').trim(),phone:(data.phone||'').trim(),location:(data.location||'').trim(),work:(data.work||'').trim()},'Profile saved');
   if(kind==='rates'){
    const zi=amt(data.ZiG),za=amt(data.ZAR);if(zi<=0||za<=0)return fail('Enter positive exchange rates for ZiG and ZAR.');return done(()=>{db.rate={...(db.rate||{}),ZiG:zi,ZAR:za};db.exchangeRates={...(db.exchangeRates||{}),ZiG:zi,ZAR:za,USD:1};},'Exchange rates saved for future transactions');
   }
   if(kind==='docmeta'){
    const d=(db.docs||[]).find(x=>String(x.no)===String(ref));if(!d)return fail('Document not found.');if(!String(data.number).trim())return fail('Enter a document number.','number');if((db.docs||[]).some(x=>x!==d&&String(x.no)===String(data.number).trim()))return fail('That document number is already used.','number');return done(()=>{d.no=String(data.number).trim();d.date=data.date||d.date;},'Document details updated');
   }
  }catch(err){fail(err?.message||'Could not save this record.');}
 });

 // Add document metadata editing to the existing document preview.
 const oldReopen=acts.reopen;acts.reopen=function(no){if(oldReopen)oldReopen(no);const d=(db.docs||[]).find(x=>String(x.no)===String(no));if(d&&sheet.open&&!sheet.innerHTML.includes('v17DocMeta'))sheet.insertAdjacentHTML('beforeend',`<button data-a="v17DocMeta" data-id="${safe(no)}">Edit document number or date</button>`)};
 const oldDocs=acts.docs; // documents module action is left intact; add a dedicated link through More.

 // Recurring reminders should be actionable but never posted automatically.
 // Make transaction history and reports available from the primary More page.
 const oldGo=acts.go;acts.go=function(t){if(t==='Add'||t==='History'||t==='Reports'||t==='Profile'||t==='Settings'){tab=t;draw();scrollTo(0,0);return;}oldGo(t)};

 // Add exchange-rate details and supplier/legacy transaction notices to settings.
 // Update the settings list title and document pricing terms without pretending payments are connected.
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-a="v17ExportCSV"]')||e.target.closest('[data-a="v17ExportJSON"]'))return;
  const action=e.target.closest('[data-a]');if(!action)return;
  if(action.dataset.a==='v17PeopleTab'||action.dataset.a==='v17BillTab'||action.dataset.a==='v17GoodsTab')return;
  if(action.dataset.a==='v17ApplyTemplate')return;
 });

 // Safe PIN recovery is added inside V15's unlock loop; the current UI explains the exact limitation.
 // Settings remain clear that the PIN is a screen lock, not data encryption.
 if(typeof views.Settings==='function'){
  const oldSettings=views.Settings;views.Settings=()=>oldSettings().replace('Screen lock; not encryption','Recoverable screen lock; not encryption');
 }
 // New app collections are visible in the package's records store and are saved with the usual full-object backup.
 save('tk2',db);draw();
})();
