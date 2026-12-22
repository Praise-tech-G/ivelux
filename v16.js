/*
 * ivelux V16 — daily-hustler experience.
 * Additive module: preserves V15 records and reuses its local-first store.
 * All new collections live in the existing IndexedDB meta record; no destructive DB upgrade.
 */
(()=>{
  'use strict';

  const V16_TYPES=[
    ['piece','Piece jobs','hammer'],
    ['airtime','Airtime & digital services','smartphone'],
    ['market','Musika & market trading','basket'],
    ['transport','Transport work','bus'],
    ['retail','Retail shop','store'],
    ['freelance','Freelance services','briefcase'],
    ['other','Other hustle','wallet']
  ];
  const $v=s=>document.querySelector(s);
  const text=(s)=>esc(s??'');
  const curOptions=(selected='USD')=>CUR.map(c=>`<option value="${c}" ${c===selected?'selected':''}>${c}</option>`).join('');
  const accountKinds=[['cash','Cash'],['mobile','Mobile money'],['bank','Bank account'],['float','Agent float'],['other','Other']];
  const ensure=()=>{
    db.hustles=Array.isArray(db.hustles)?db.hustles:[];
    db.v16Accounts=Array.isArray(db.v16Accounts)?db.v16Accounts:[];
    db.v16AccountEvents=Array.isArray(db.v16AccountEvents)?db.v16AccountEvents:[];
    db.jobs=Array.isArray(db.jobs)?db.jobs:[];
    db.agentBooks=Array.isArray(db.agentBooks)?db.agentBooks:[];
    db.agentEvents=Array.isArray(db.agentEvents)?db.agentEvents:[];
    db.shifts=Array.isArray(db.shifts)?db.shifts:[];
    db.workingReserves=Array.isArray(db.workingReserves)?db.workingReserves:[];
    db.products=Array.isArray(db.products)?db.products:[];
    db.suppliers=Array.isArray(db.suppliers)?db.suppliers:[];
    db.sales=Array.isArray(db.sales)?db.sales:[];
    db.stockMovements=Array.isArray(db.stockMovements)?db.stockMovements:[];
    db.recurringExpenses=Array.isArray(db.recurringExpenses)?db.recurringExpenses:[];
    db.exchangeRates=db.exchangeRates&&typeof db.exchangeRates==='object'?db.exchangeRates:{};
    db.money=Array.isArray(db.money)?db.money:[];
  };
  ensure();

  const svg=(name)=>{
    const p={
      wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18M16 15h2"/>',
      arrowin:'<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>',
      arrowout:'<path d="M12 21V9m-5 5 5-5 5 5M4 4h16"/>',
      plus:'<path d="M12 5v14M5 12h14"/>',
      briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/>',
      hammer:'<path d="m14 6 4 4M3 21l9-9M5 7l5-5 7 7-5 5zM15 13l6 6"/>',
      smartphone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
      basket:'<path d="m3 10 2 10h14l2-10zM8 10l4-7 4 7M8 14v3m4-3v3m4-3v3"/>',
      bus:'<path d="M5 17h14l1-3V6a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v8l1 3zM4 10h16M7 17v3m10-3v3M7 14h.01M17 14h.01"/>',
      store:'<path d="M3 10h18l-1-6H4zM5 10v10h14V10M9 20v-6h6v6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>',
      chart:'<path d="M4 19V5m0 14h17M8 15l3-4 3 2 5-7"/>',
      calendar:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 9h18"/>',
      people:'<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M17 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 3 5"/>',
      coin:'<circle cx="12" cy="12" r="9"/><path d="M15 8.5c-.7-.8-1.7-1.2-3-1.2-1.6 0-2.7.8-2.7 2s1 1.8 2.8 2.2c1.8.4 2.9 1 2.9 2.4s-1.2 2.4-3 2.4c-1.3 0-2.4-.5-3.2-1.4M12 5.5v13"/>',
      arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
      close:'<path d="m18 6-12 12M6 6l12 12"/>',
      box:'<path d="m12 3 9 5-9 5-9-5zM3 8v9l9 5 9-5V8M12 13v9"/>',
      shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zM9 12l2 2 4-4"/>',
      spark:'<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l1 2.5 2.5 1-2.5 1L19 23l-1-2.5-2.5-1 2.5-1z"/>',
      dots:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
      home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
      target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
      back:'<path d="m15 18-6-6 6-6"/>',
      receipt:'<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6M9 16h3"/>'
    };
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${p[name]||p.wallet}</svg>`;
  };
  const pill=(label,cls='')=>`<span class="v16-pill ${cls}">${label}</span>`;
  const title=(name,sub='')=>`<div class="v16-section-title"><div><h2>${name}</h2>${sub?`<p>${sub}</p>`:''}</div></div>`;
  const form=(kind,body,button='Save')=>`<form data-v16="${kind}" novalidate>${body}<p class="err" role="alert"></p><button class="go v16-submit">${button}</button></form>`;
  const input=(name,label,value='',type='text',hint='')=>`<label class="v16-field">${label}<input name="${name}" type="${type==='date'?'date':'text'}" value="${text(value)}" inputmode="${type==='decimal'?'decimal':type==='numeric'?'numeric':'text'}" ${hint?`placeholder="${text(hint)}"`:''}></label>`;
  const select=(name,label,options,selected='')=>`<label class="v16-field">${label}<select name="${name}">${options.map(([v,l])=>`<option value="${text(v)}" ${String(v)===String(selected)?'selected':''}>${text(l)}</option>`).join('')}</select></label>`;
  const currencySelect=(selected='USD')=>select('cur','Currency',CUR.map(c=>[c,c]),selected);
  const accountOptions=(cur=null,excludeFloat=false)=>db.v16Accounts.filter(a=>(!cur||a.cur===cur)&&(!excludeFloat||a.kind!=='float')).map(a=>[a.id,`${a.name} · ${a.cur}`]);
  const accountsForForm=(includeFloat=false)=>{
    if(!db.v16Accounts.length){db.v16Accounts.push({id:uid(),name:'Cash',kind:'cash',cur:'USD',opening:0,created:day()});save('tk2',db)}
    return accountOptions(null,!includeFloat);
  };
  const hustleOptions=(includePersonal=true)=>[
    ...(includePersonal?[['personal','Personal money']]:[]),
    ...db.hustles.map(h=>[h.id,h.name+' · '+(V16_TYPES.find(x=>x[0]===h.type)?.[1]||'Hustle')])
  ];
  const hustle=id=>db.hustles.find(h=>h.id===id);
  const account=id=>db.v16Accounts.find(a=>a.id===id);
  const num=x=>Number.isFinite(+x)?r2(+x):0;
  const fmtDate=d=>d?new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
  const todayMoney=(type)=>db.money.filter(m=>m.date===day()&&m.type===type);
  const sum=(arr,fn=x=>x.amt)=>r2(arr.reduce((s,x)=>s+(+fn(x)||0),0));
  const moneyByCur=(arr,fn=x=>x.amt)=>CUR.map(c=>[c,sum(arr.filter(x=>x.cur===c),fn)]).filter(x=>x[1]!==0);
  const balance=a=>{
    let n=num(a.opening);
    db.money.filter(m=>m.v16&&m.accountId===a.id).forEach(m=>n+=m.type==='in'?num(m.amt):-num(m.amt));
    db.v16AccountEvents.filter(e=>e.accountId===a.id).forEach(e=>n+=e.dir==='in'?num(e.amount):-num(e.amount));
    return r2(n);
  };
  const balances=()=>CUR.map(c=>[c,r2(db.v16Accounts.filter(a=>a.cur===c).reduce((s,a)=>s+balance(a),0))]).filter(x=>x[1]!==0||db.v16Accounts.some(a=>a.cur===x[0]));
  const recordMoney=(type,amount,cur,accountId,note,scope='p',hustleId='',extra={})=>{
    const a=account(accountId),date=extra.date||day();
    const unitsPerUSD=extra.unitsPerUSD??(cur==='USD'?1:(db.rate?.[cur]||db.exchangeRates?.[cur]||null));
    db.money.push({id:uid(),date,at:extra.at||date+'T12:00:00',type,cur,amt:r2(amount),note:String(note||'').trim(),cat:extra.cat||'Other',scope,hustleId:hustleId||undefined,accountId,v16:true,unitsPerUSD,...extra});
  };
  const accountEvent=(dir,amount,cur,accountId,note,extra={})=>{const date=extra.date||day(),unitsPerUSD=extra.unitsPerUSD??(cur==='USD'?1:(db.rate?.[cur]||db.exchangeRates?.[cur]||null));db.v16AccountEvents.push({id:uid(),date,dir,amount:r2(amount),cur,accountId,note,unitsPerUSD,...extra})};
  const transactionScope=hustleId=>hustleId?'b':'p';
  const reserveScope=r=>r.scope||(r.hustleId?'b':'p');
  const reserveTotal=cur=>sum(db.workingReserves.filter(x=>x.cur===cur&&reserveScope(x)===view()),x=>x.amount);
  const floatStats=book=>{
    let face=num(book.openingFace),cost=num(book.openingCost),sales=0,collections=0,commission=0;
    const events=db.agentEvents.filter(e=>e.bookId===book.id).slice().sort((a,b)=>(a.at||a.date||'').localeCompare(b.at||b.date||''));
    for(const e of events){
      if(e.type==='topup'){face+=num(e.face);cost+=num(e.paid)}
      if(e.type==='sale'){const consumed=num(e.costConsumed);face-=num(e.face);cost-=consumed;sales+=num(e.face);collections+=num(e.received);commission+=num(e.received)-consumed}
    }
    return {face:r2(face),cost:r2(cost),sales:r2(sales),collections:r2(collections),commission:r2(commission)};
  };
  const jobCosts=jobId=>sum(db.money.filter(m=>m.v16&&m.jobId===jobId&&m.type==='out'));
  const jobOutstanding=j=>r2(Math.max(0,num(j.agreed)-num(j.paid)));
  const hustleTotals=h=>{
    const m=db.money.filter(x=>x.v16&&x.hustleId===h.id);
    const incomeRows=m.filter(x=>x.type==='in').map(x=>({cur:x.cur,amt:x.amt}));
    const spentRows=m.filter(x=>x.type==='out').map(x=>({cur:x.cur,amt:x.amt}));
    const jobs=db.jobs.filter(j=>j.hustleId===h.id),shifts=db.shifts.filter(s=>s.hustleId===h.id),books=db.agentBooks.filter(b=>b.hustleId===h.id);
    // Shift receipts/costs are account events, not ordinary money records. Include them in
    // the hustle's cash summary without treating operator collections as worker earnings.
    if(h.type==='transport')shifts.forEach(s=>{if(num(s.received))incomeRows.push({cur:s.cur,amt:s.received});if(num(s.costs))spentRows.push({cur:s.cur,amt:s.costs})});
    const incomeByCur=moneyByCur(incomeRows),spentByCur=moneyByCur(spentRows);
    const income=incomeByCur.map(([c,v])=>money(c,v)).join(' · '),spent=spentByCur.map(([c,v])=>money(c,v)).join(' · ');
    const commission=sum(books.flatMap(b=>db.agentEvents.filter(e=>e.bookId===b.id&&e.type==='sale').map(e=>({amt:num(e.received)-num(e.costConsumed)}))));
    return {income,spent,net:incomeByCur.map(([c,v])=>money(c,r2(v-(spentByCur.find(x=>x[0]===c)?.[1]||0)))).join(' · '),jobs,shifts,commission,incomeByCur,spentByCur};
  };
  const metric=(label,value,iconName,sub='')=>`<div class="v16-metric"><span class="v16-icon">${svg(iconName)}</span><div><span>${label}</span><b>${value}</b>${sub?`<small>${sub}</small>`:''}</div></div>`;
  const empty=(heading,description,action,actionLabel)=>`<div class="v16-empty"><span class="v16-empty-icon">${svg('spark')}</span><h3>${heading}</h3><p>${description}</p>${action?btn(action,actionLabel||'Get started'):''}</div>`;

  function accountCards(){
    if(!db.v16Accounts.length)return `<div class="v16-card v16-account-setup"><div><b>Set up your money accounts</b><p>Add cash, EcoCash or bank balances so ivelux can show what you actually have available.</p></div>${btn('v16Accounts','Set up accounts','','primary')}</div>`;
    return `<div class="v16-account-grid">${db.v16Accounts.map(a=>`<button class="v16-account" data-a="v16AccountDetail" data-id="${text(a.id)}"><span class="v16-account-icon">${svg(a.kind==='bank'?'wallet':a.kind==='mobile'?'smartphone':a.kind==='float'?'box':'coin')}</span><span><small>${text(a.name)}</small><b>${money(a.cur,balance(a))}</b></span><i>${svg('arrow')}</i></button>`).join('')}</div>`;
  }
  function recentRows(){
    const rows=[];
    db.money.filter(m=>m.v16).forEach(m=>rows.push({date:m.date,at:m.at||m.date+'T12:00:00',label:m.note|| (m.type==='in'?'Money received':'Money spent'),sub:hustle(m.hustleId)?.name||m.cat||'Personal',amount:m.amt,cur:m.cur,dir:m.type==='in'?'in':'out'}));
    db.agentEvents.forEach(e=>{const b=db.agentBooks.find(x=>x.id===e.bookId),h=hustle(b?.hustleId);if(e.type==='sale')rows.push({date:e.date,at:e.at,label:'Airtime sale',sub:h?.name||'Agent sales',amount:e.received,cur:e.cur,dir:'in',meta:`${money(e.cur,e.face)} float sold`});if(e.type==='topup')rows.push({date:e.date,at:e.at,label:'Float topped up',sub:h?.name||'Agent float',amount:e.paid,cur:e.cur,dir:'out',meta:`${money(e.cur,e.face)} float added`})});
    db.v16AccountEvents.filter(e=>['shift-earnings','shift-payment','shift-expense','retail-sale','retail-sale-refund','supplier-payment','bill-payment'].includes(e.type)).forEach(e=>{
      const s=db.shifts.find(x=>x.id===e.shiftId),sub=hustle(s?.hustleId)?.name||s?.vehicle||'Business activity';
      const labels={'shift-expense':'Transport work expense','shift-payment':'Shift payment received','shift-earnings':'Shift earnings received','retail-sale':'Retail sale payment','retail-sale-refund':'Retail sale refund','supplier-payment':'Supplier payment','bill-payment':'Bill payment'};
      rows.push({date:e.date,at:e.date+'T12:00:00',label:labels[e.type]||'Account movement',sub:e.note||sub,amount:e.amount,cur:e.cur,dir:e.dir});
    });
    return rows.sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,6);
  }
  function todayView(){
    const h=new Date().getHours(),greeting=h<12?'Good morning':h<17?'Good afternoon':'Good evening';
    const all=balances();
    const receivedRows=moneyByCurCombined();
    const spentRows=[...todayMoney('out').map(m=>({cur:m.cur,amt:m.amt})),...db.v16AccountEvents.filter(e=>e.date===day()&&e.dir==='out'&&['shift-expense','supplier-payment','bill-payment','retail-sale-refund'].includes(e.type)).map(e=>({cur:e.cur,amt:e.amount}))];
    const jobsOpen=db.jobs.filter(j=>jobOutstanding(j)>0);
    const shiftOwing=db.shifts.filter(s=>s.earned>s.received).map(s=>({cur:s.cur,amount:r2(s.earned-s.received)}));
    const outstandingByCur=moneyByCur([...jobsOpen.map(j=>({cur:j.cur,amount:jobOutstanding(j)})),...shiftOwing],x=>x.amount);
    const due=db.bills.filter(b=>b.saved<b.amt&&b.due&&diff(day(),b.due)<=7&&diff(day(),b.due)>=-30).slice(0,2);
    const myh=db.hustles.slice(0,3);
    const primary=all.length?all.map(([c,v])=>`<span>${money(c,v)}</span>`).join(''):'<b>Set up your first balance</b>';
    return `<div class="v16-page">
      <div class="v16-greeting"><div><p class="v16-eyebrow">YOUR MONEY, YOUR WORK</p><h2>${greeting}</h2><p>${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</p></div><button class="v16-avatar" data-a="go" data-id="More">${svg('people')}</button></div>
      <section class="v16-hero"><div class="v16-hero-top"><span>Money across your accounts</span>${pill('LOCAL & PRIVATE','v16-soft-pill')}</div><div class="v16-hero-amount">${primary}</div><div class="v16-hero-foot"><span>${db.v16Accounts.length} account${db.v16Accounts.length===1?'':'s'} tracked</span><button data-a="v16Accounts">Manage accounts ${svg('arrow')}</button></div></section>
      ${db.money.some(m=>!m.v16&&m.type!=='move')?`<p class="v16-help">Some older records were saved before account tracking. They remain in your history but are not assigned to these new account balances.</p>`:''}
      <div class="v16-metrics">${metric('Money received today',moneyByCur(receivedRows,x=>x.amt).map(([c,v])=>money(c,v)).join(' · ')||'—','arrowin','Includes agent customer collections')}${metric('Money spent today',moneyByCur(spentRows,x=>x.amt).map(([c,v])=>money(c,v)).join(' · ')||'—','arrowout','Recorded work and daily costs')}</div>
      <div class="v16-section-title"><div><h2>Quick actions</h2><p>Keep your records up to date</p></div></div>
      <div class="v16-quick-grid">
        <button data-a="v16Quick" data-id="income"><span class="v16-quick-icon green">${svg('arrowin')}</span><b>Money in</b><small>Record earnings</small></button>
        <button data-a="v16Quick" data-id="expense"><span class="v16-quick-icon coral">${svg('arrowout')}</span><b>Money out</b><small>Record spending</small></button>
        <button data-a="v16Quick" data-id="job"><span class="v16-quick-icon blue">${svg('briefcase')}</span><b>Piece job</b><small>Track work & pay</small></button>
        <button data-a="v16Quick" data-id="sale"><span class="v16-quick-icon purple">${svg('receipt')}</span><b>Agent sale</b><small>Track float & margin</small></button>
      </div>
      <div class="v16-section-title"><div><h2>My hustles</h2><p>Your different ways of earning</p></div><button data-a="go" data-id="Hustles">See all ${svg('arrow')}</button></div>
      ${myh.length?`<div class="v16-hustle-list">${myh.map(h=>hustleCard(h)).join('')}</div>`:empty('Add your first hustle','Set up piece jobs, airtime, market trading, transport work or another way you earn.','v16AddHustle','Add a hustle')}
      <div class="v16-section-title"><div><h2>Needs your attention</h2><p>Things worth following up</p></div></div>
      <div class="v16-attention">${outstandingByCur.length?`<button data-a="go" data-id="Hustles"><span class="v16-attention-icon amber">${svg('briefcase')}</span><span><b>${outstandingByCur.map(([c,v])=>money(c,v)).join(' · ')} still owed from work</b><small>${jobsOpen.length} unpaid job${jobsOpen.length===1?'':'s'}${shiftOwing.length?' · '+shiftOwing.length+' unpaid shift'+(shiftOwing.length===1?'':'s'):''}</small></span>${svg('arrow')}</button>`:''}${due.map(b=>`<button data-a="go" data-id="Plan"><span class="v16-attention-icon coral">${svg('calendar')}</span><span><b>${text(b.name)} · ${money(b.cur,b.amt-b.saved)}</b><small>${b.due<day()?'Overdue':'Due'} ${fmtDate(b.due)}</small></span>${svg('arrow')}</button>`).join('')}${!outstandingByCur.length&&!due.length?`<p class="v16-muted v16-padded">Nothing urgent is recorded. Keep adding your daily activity to make this more useful.</p>`:''}</div>
      <div class="v16-section-title"><div><h2>Recent activity</h2><p>Your latest recorded movements</p></div></div>
      ${activityMarkup(recentRows())}
    </div>`;
  }
  function moneyByCurCombined(){
    const base=todayMoney('in').filter(m=>m.source!=='agent_collection');
    const rows=[...base.map(m=>({cur:m.cur,amt:m.amt})),...db.agentEvents.filter(e=>e.date===day()&&e.type==='sale').map(e=>({cur:e.cur,amt:e.received})),...db.v16AccountEvents.filter(e=>e.date===day()&&['shift-earnings','shift-payment','retail-sale'].includes(e.type)&&e.dir==='in').map(e=>({cur:e.cur,amt:e.amount}))];
    return rows;
  }
  function activityMarkup(rows){
    if(!rows.length)return `<div class="v16-card v16-muted v16-padded">No activity yet. Record your first income, expense or job.</div>`;
    return `<div class="v16-activity">${rows.map(r=>`<div class="v16-activity-row"><span class="v16-activity-icon ${r.dir==='in'?'green':'coral'}">${svg(r.dir==='in'?'arrowin':'arrowout')}</span><span class="v16-activity-label"><b>${text(r.label)}</b><small>${text(r.sub)} · ${fmtDate(r.date)}${r.meta?' · '+text(r.meta):''}</small></span><strong class="${r.dir==='in'?'positive':'negative'}">${r.dir==='in'?'+':'−'}${money(r.cur,r.amount)}</strong></div>`).join('')}</div>`;
  }
  function hustleCard(h){
    const t=hustleTotals(h),type=V16_TYPES.find(x=>x[0]===h.type),icon=type?.[2]||'wallet';
    let detail='';
    if(h.type==='airtime'){
      const b=db.agentBooks.find(x=>x.hustleId===h.id),s=b?floatStats(b):null;
      detail=s?`Float remaining ${money(b.cur,s.face)} · Commission ${money(b.cur,s.commission)}`:'Set up your starting float';
    }else if(h.type==='piece') detail=`${t.jobs.length} job${t.jobs.length===1?'':'s'} · ${t.jobs.filter(j=>!j.completed).length} active`;
    else if(h.type==='transport')detail=`${t.shifts.length} shift${t.shifts.length===1?'':'s'} recorded`;
    else detail=`${t.incomeByCur.length} income currency${t.incomeByCur.length===1?'':'ies'} · ${t.jobs.length+t.shifts.length} work record${t.jobs.length+t.shifts.length===1?'':'s'}`; 
    return `<button class="v16-hustle-card" data-a="v16HustleDetail" data-id="${text(h.id)}"><span class="v16-hustle-icon">${svg(icon)}</span><span class="v16-hustle-copy"><b>${text(h.name)}</b><small>${text(detail)}</small></span><span class="v16-chevron">${svg('arrow')}</span></button>`;
  }
  function hustlesView(){
    return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">YOUR INCOME ACTIVITIES</p><h2>My hustles</h2><p>Keep each activity organised. See how they add up.</p></div><button class="v16-round-add" data-a="v16AddHustle">${svg('plus')}</button></div>
      ${db.hustles.length?`<div class="v16-hustle-list">${db.hustles.map(h=>hustleCard(h)).join('')}</div>`:empty('Your hustles start here','Add one or more ways you earn. You can manage all of them from this page.','v16AddHustle','Add your first hustle')}
      <div class="v16-section-title"><div><h2>Useful shortcuts</h2><p>Choose the workflow that fits your day</p></div></div>
      <div class="v16-shortcut-list">${[['v16Quick','job','Add a piece job','briefcase'],['v16Quick','shift','Record a transport shift','bus'],['v16Quick','topup','Top up agent float','box'],['go','Stock','Open goods & stock','basket']].map(([a,id,label,ico])=>`<button data-a="${a}" data-id="${id}"><span>${svg(ico)}</span>${label}${svg('arrow')}</button>`).join('')}</div>
    </div>`;
  }
  function planView(){
    const byCur=CUR.map(c=>({cur:c,bal:db.v16Accounts.filter(a=>a.cur===c).reduce((s,a)=>s+balance(a),0),held:reserveTotal(c)})).filter(x=>db.v16Accounts.some(a=>a.cur===x.cur)||x.held);
    return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">PLAN AHEAD</p><h2>Plan</h2><p>Protect what you need and prepare for what's coming.</p></div></div>
      <section class="v16-card v16-working-card"><div class="v16-section-title"><div><h2>My working money</h2><p>Money to keep your hustle moving</p></div><span class="v16-icon">${svg('shield')}</span></div>
      ${byCur.length?byCur.map(x=>`<div class="v16-working-row"><span><b>${money(x.cur,x.bal)}</b><small>${x.cur} across tracked accounts</small></span><span><b>${money(x.cur,x.held)}</b><small>Reserved</small></span><strong>${money(x.cur,r2(x.bal-x.held))}<small>Unreserved</small></strong></div>`).join(''):'<p class="v16-muted">Add accounts to calculate available money and working reserves.</p>'}
      <p class="v16-help">Reservations are reminders against money you already have. They do not create extra money or move funds automatically.</p>
      <button class="v16-outline-button" data-a="v16AddReserve">${svg('plus')} Set aside working money</button></section>
      <div class="v16-section-title"><div><h2>Your reserves</h2><p>Stock, float, transport and upcoming costs</p></div></div>
      ${db.workingReserves.filter(r=>reserveScope(r)===view()).length?`<div class="v16-reserve-list">${db.workingReserves.filter(r=>reserveScope(r)===view()).map(r=>`<div class="v16-reserve"><span class="v16-reserve-dot"></span><span><b>${text(r.name)}</b><small>${text(hustle(r.hustleId)?.name||'Personal plan')}</small></span><strong>${money(r.cur,r.amount)}</strong><button data-a="v16DeleteReserve" data-id="${text(r.id)}" aria-label="Remove reserve">${svg('close')}</button></div>`).join('')}</div>`:empty('No reserves yet','Set aside a target for tomorrow’s stock, float, transport or another important cost.','v16AddReserve','Create a reserve')}
      <div class="v16-section-title"><div><h2>Bills and savings</h2><p>Existing ivelux planning tools</p></div></div>
      ${views.Bills()}
      <div class="v16-plan-links"><button data-a="goals">${svg('target')} Savings goals</button><button data-a="month">${svg('chart')} Monthly overview</button></div>
    </div>`;
  }
  function moreView(){
    return `<div class="v16-page"><div class="v16-page-heading"><div><p class="v16-eyebrow">YOUR ivelux</p><h2>More</h2><p>Accounts, reports, people and settings.</p></div></div>
      <div class="v16-menu-grid"><button data-a="v16Accounts">${svg('wallet')}<span><b>Money accounts</b><small>Balances and opening amounts</small></span>${svg('arrow')}</button><button data-a="go" data-id="People">${svg('people')}<span><b>People</b><small>Customers and people who owe you</small></span>${svg('arrow')}</button><button data-a="go" data-id="Stock">${svg('basket')}<span><b>Goods & stock</b><small>Purchases, sales and stock counts</small></span>${svg('arrow')}</button><button data-a="weekly">${svg('chart')}<span><b>Weekly reports</b><small>Review your recorded activity</small></span>${svg('arrow')}</button><button data-a="docs">${svg('receipt')}<span><b>Documents</b><small>Receipts, invoices and summaries</small></span>${svg('arrow')}</button><button data-a="backup">${svg('shield')}<span><b>Back up your records</b><small>Keep a safe copy of this phone's data</small></span>${svg('arrow')}</button></div>
      <div class="v16-card v16-settings-card">${views.Me()}</div>
      <p class="v16-footnote">Your records stay on this device unless you choose to share a backup or open an external service.</p>
    </div>`;
  }
  function hustleForm(defaultType='piece'){
    const typeOptions=V16_TYPES.map(x=>[x[0],x[1]]);
    show('Add a hustle',form('hustle',input('name','What do you call this hustle?','','text','e.g. Weekend painting jobs')+select('type','Type of hustle',typeOptions,defaultType)+input('description','Anything to remember?','','text','Optional note')+`<p class="v16-form-note">You can add multiple hustles and change their details later.</p>`,'Add hustle'));
  }
  function incomeExpenseForm(type){
    const opts=accountsForForm();
    const isIn=type==='income';
    show(isIn?'Record money in':'Record money out',form('entry',
      input('date','Date',day(),'date')+input('amt','Amount','','decimal','0.00')+
      select('accountId',isIn?'Received into':'Paid from',opts,opts[0]?.[0])+
      select('activity','Link to',hustleOptions(), 'personal')+
      input('note',isIn?'What did you earn from?':'What was it spent on?','','text',isIn?'e.g. Cleaning job':'e.g. Transport to work')+
      input('exchangeRate','Currency units per US$1',db.rate?.[db.v16Accounts.find(a=>a.id===opts[0]?.[0])?.cur]||'','decimal','Optional; e.g. ZiG or ZAR per US$1')+
      select('cat','Category',(isIn?['Work','Sales','Commission','Other income']:['Materials','Transport','Food','Stock','Fees','Other']).map(x=>[x,x]),isIn?'Work':'Other')+
      `<p class="v16-form-note">The account you select determines the currency. The exchange rate is saved on this transaction and will not change when you update today's rate later.</p>`,isIn?'Save income':'Save expense'));
    $v('#sheet form')?.setAttribute('data-entry-type',type);
  }
  function jobForm(hustleId=''){
    const pieces=db.hustles.filter(x=>x.type==='piece');
    if(!pieces.length){hustleForm('piece');return}
    const h=pieces.find(x=>x.id===hustleId)||pieces[0];
    const opts=accountsForForm();
    show('Add a piece job',form('job',
      input('title','What is the job?','','text','e.g. Paint a two-room house')+
      input('jobDate','Job date',day(),'date')+input('client','Customer name','','text','Optional')+
      input('agreed','Agreed payment','','decimal','0.00')+
      select('activity','Track under',pieces.map(x=>[x.id,x.name]),h.id)+
      select('accountId','Deposit paid into',opts,opts[0]?.[0])+
      input('deposit','Deposit already received','0','decimal','0.00')+input('depositDate','Deposit received date',day(),'date')+
      input('due','Expected payment date','','date')+
      input('note','Job notes','','text','Optional')+
      `<p class="v16-form-note">Record only money actually received as a deposit. The unpaid balance will remain visible separately.</p>`, 'Create job'));
  }
  function jobDetail(id){
    const j=db.jobs.find(x=>x.id===id);if(!j)return;
    const costs=jobCosts(j.id),out=jobOutstanding(j),profit=r2(j.agreed-costs);
    const payments=db.money.filter(m=>m.v16&&m.jobId===j.id&&m.type==='in').sort((a,b)=>b.date.localeCompare(a.date));
    show(text(j.title),`<div class="v16-detail-summary"><div><small>Agreed payment</small><b>${money(j.cur,j.agreed)}</b></div><div><small>Received</small><b class="positive">${money(j.cur,j.paid)}</b></div><div><small>Still owed</small><b>${money(j.cur,out)}</b></div><div><small>Estimated job profit</small><b>${money(j.cur,profit)}</b></div></div>
      <p class="v16-muted">${j.client?'Customer: '+text(j.client)+' · ':''}${j.due?'Expected payment: '+fmtDate(j.due)+' · ':''}${j.completed?'Completed':'In progress'}</p>
      <div class="v16-sheet-actions">${out>0?btn('v16PayJob','Record payment',j.id,'go'):''}${btn('v16JobCost','Add job cost',j.id)}${!j.completed?btn('v16CompleteJob','Mark completed',j.id):''}</div>
      <h2 class="v16-sheet-subhead">Payments received</h2>${payments.length?payments.map(p=>`<p class="v16-history-line"><span>${fmtDate(p.date)} · ${text(p.note||'Payment')}</span><b>${money(p.cur,p.amt)}</b></p>`).join(''):'<p class="v16-muted">No payments recorded yet.</p>'}
      <h2 class="v16-sheet-subhead">Job costs</h2>${db.money.filter(m=>m.v16&&m.jobId===j.id&&m.type==='out').map(p=>`<p class="v16-history-line"><span>${fmtDate(p.date)} · ${text(p.note)}</span><b>−${money(p.cur,p.amt)}</b></p>`).join('')||'<p class="v16-muted">No job costs recorded yet.</p>'}`);
  }
  function payJobForm(id){
    const j=db.jobs.find(x=>x.id===id);if(!j)return;const opts=accountOptions(j.cur,true);if(!opts.length)return;
    show('Record job payment',form('jobpayment',`<p class="v16-form-note">Still owed: <b>${money(j.cur,jobOutstanding(j))}</b></p>`+input('date','Payment date',day(),'date')+input('amt','Amount received','','decimal','0.00')+select('accountId','Received into',opts,opts[0]?.[0])+input('note','Payment note','','text','Deposit or final payment'),'Save payment'));
    $v('#sheet form')?.setAttribute('data-ref',id);
  }
  function jobCostForm(id){
    const j=db.jobs.find(x=>x.id===id);if(!j)return;const opts=accountOptions(j.cur,true);if(!opts.length)return;
    show('Add a job cost',form('jobcost',input('date','Date paid',day(),'date')+input('amt','Amount paid','','decimal','0.00')+select('accountId','Paid from',opts,opts[0]?.[0])+input('note','What did you pay for?','','text','e.g. Materials or transport'),'Save cost'));
    $v('#sheet form')?.setAttribute('data-ref',id);
  }
  function ensureFloatAccount(book){
    let a=account(book.floatAccountId);
    if(!a){
      const current=floatStats(book);
      a={id:uid(),name:(book.provider||'Agent')+' Float',kind:'float',cur:book.cur,opening:current.cost,created:day()};
      db.v16Accounts.push(a);book.floatAccountId=a.id;
    }
    return a;
  }
  function agentBookForm(h){
    const b=db.agentBooks.find(x=>x.hustleId===h.id),hasEvents=!!(b&&db.agentEvents.some(e=>e.bookId===b.id));
    const provider=b?.provider||'',cur=b?.cur||'USD',face=b?.openingFace||0,cost=b?.openingCost||0;
    const fields=input('provider','Provider or supplier',provider,'text','e.g. Airtime provider')+
      (hasEvents?`<p class="v16-form-note">Your opening float has already been used in recorded transactions, so its starting value and currency are locked to protect your history.</p>`:currencySelect(cur)+input('openingFace','Starting float value',String(face||''),'decimal','0.00')+input('openingCost','What you paid for that float',String(cost||''),'decimal','0.00')+`<p class="v16-form-note">ivelux tracks your float as working capital at cost value, separately from the cash or mobile-money account you use for customer payments.</p>`);
    show(b?'Edit agent float':'Set up agent float',form('agentbook',fields,'Save float setup'));
    $v('#sheet form')?.setAttribute('data-ref',h.id);
  }
  function agentTopupForm(bookId){
    const b=db.agentBooks.find(x=>x.id===bookId);if(!b)return;const opts=accountOptions(b.cur,true);if(!opts.length)return;
    show('Top up agent float',form('agenttopup',input('date','Top-up date',day(),'date')+input('face','Float value added','','decimal','0.00')+input('paid','Amount you paid','','decimal','0.00')+select('accountId','Paid from',opts,opts[0]?.[0])+`<p class="v16-form-note">Float top-ups are working capital, not an ordinary expense.</p>`,'Record top-up'));
    $v('#sheet form')?.setAttribute('data-ref',bookId);
  }
  function agentSaleForm(bookId){
    const b=db.agentBooks.find(x=>x.id===bookId);if(!b)return;const opts=accountOptions(b.cur,true);if(!opts.length)return;
    const s=floatStats(b);
    show('Record agent sale',form('agentsale',`<p class="v16-form-note">Available float: <b>${money(b.cur,s.face)}</b></p>`+input('date','Sale date',day(),'date')+input('face','Float value sold','','decimal','0.00')+input('received','Money received from customer','','decimal','0.00')+select('accountId','Customer paid into',opts,opts[0]?.[0])+`<p class="v16-form-note">ivelux estimates your commission from the cost of the float consumed. Check the result against your provider's commission statement.</p>`,'Save sale'));
    $v('#sheet form')?.setAttribute('data-ref',bookId);
  }
  function shiftForm(hustleId=''){
    const transportHustles=db.hustles.filter(x=>x.type==='transport');
    if(!transportHustles.length){hustleForm('transport');return}
    const h=transportHustles.find(x=>x.id===hustleId)||transportHustles[0],opts=accountsForForm();
    show('Record a transport shift',form('shift',input('date','Shift date',day(),'date')+select('activity','Hustle',transportHustles.map(x=>[x.id,x.name]),h.id)+input('vehicle','Vehicle or employer','','text','Optional')+input('collections','Collections handled','','decimal','0.00')+input('handed','Amount handed over','','decimal','0.00')+input('earned','Your agreed earnings','','decimal','0.00')+input('received','Earnings received now','0','decimal','0.00')+select('accountId','Received into',opts,opts[0]?.[0])+input('costs','Your shift expenses','0','decimal','0.00')+input('note','Notes','','text','Optional')+`<p class="v16-form-note">Collections handled for an operator are not treated as your personal income. Only your own earnings are recorded as income.</p>`,'Save shift'));
  }
  function shiftDetail(id){
    const s=db.shifts.find(x=>x.id===id);if(!s)return;
    const due=r2(Math.max(0,num(s.earned)-num(s.received)));
    show('Transport shift',`<div class="v16-detail-summary"><div><small>Collections handled</small><b>${money(s.cur,s.collections)}</b></div><div><small>Handed over</small><b>${money(s.cur,s.handed)}</b></div><div><small>Collections less handover</small><b>${money(s.cur,r2(s.collections-s.handed))}</b></div><div><small>Personal earnings</small><b>${money(s.cur,s.earned)}</b></div><div><small>Received so far</small><b>${money(s.cur,s.received)}</b></div><div><small>Still owed</small><b>${money(s.cur,due)}</b></div><div><small>Work expenses</small><b>${money(s.cur,s.costs)}</b></div></div><p class="v16-muted">${fmtDate(s.date)} · ${text(s.vehicle||'Transport work')}${s.note?' · '+text(s.note):''}</p><div class="v16-sheet-actions">${due>0?btn('v16PayShift','Record payment',s.id,'go'):''}</div><p class="v16-form-note">Collections handled and money handed over are recorded for reconciliation. They are not counted as your personal income.</p>`);
  }
  function shiftPaymentForm(id){
    const s=db.shifts.find(x=>x.id===id);if(!s)return;const due=r2(Math.max(0,num(s.earned)-num(s.received))),opts=accountOptions(s.cur,true);if(!due||!opts.length)return;
    show('Record shift payment',form('shiftpayment',`<p class="v16-form-note">Still owed: <b>${money(s.cur,due)}</b></p>`+input('date','Payment date',day(),'date')+input('amt','Amount received','','decimal','0.00')+select('accountId','Received into',opts,opts[0]?.[0]),'Save payment'));
    $v('#sheet form')?.setAttribute('data-ref',id);
  }
  function reserveForm(){
    const opts=hustleOptions();
    show('Set aside working money',form('reserve',input('name','What is this money for?','','text','e.g. Tomorrow’s stock')+input('amount','Amount to protect','','decimal','0.00')+currencySelect()+select('hustleId','Related to',opts,'personal')+`<p class="v16-form-note">This is a planning label. It does not move money or create a separate balance.</p>`,'Create reserve'));
  }
  function accountForm(){
    show('Add a money account',form('account',input('name','Account name','','text','e.g. EcoCash USD')+select('kind','Account type',accountKinds,'cash')+currencySelect()+input('opening','Starting balance','','decimal','0.00')+`<p class="v16-form-note">Enter the money already in this account. It will be treated as an opening balance, not new income.</p>`,'Add account'));
  }
  function transferForm(){
    const opts=accountsForForm(true);
    if(opts.length<2){show('Move money',`<p>Add at least two accounts before recording a transfer.</p>${btn('v16AddAccount','Add another account','','go')}`);return}
    show('Move money between accounts',form('transfer',select('from','From account',opts,opts[0][0])+select('to','To account',opts,opts[1][0])+input('amount','Amount','','decimal','0.00')+`<p class="v16-form-note">Transfers change account balances but are not income or spending.</p>`,'Move money'));
  }
  function accountDetail(id){
    const a=account(id);if(!a)return;
    const events=[...db.money.filter(m=>m.v16&&m.accountId===id).map(m=>({date:m.date,dir:m.type,amount:m.amt,cur:m.cur,note:m.note})),...db.v16AccountEvents.filter(e=>e.accountId===id).map(e=>({date:e.date,dir:e.dir,amount:e.amount,cur:e.cur,note:e.note}))].sort((x,y)=>y.date.localeCompare(x.date)).slice(0,12);
    show(text(a.name),`<div class="v16-account-detail-balance"><small>Current recorded balance</small><b>${money(a.cur,balance(a))}</b><small>Opening balance: ${money(a.cur,a.opening)}</small></div><div class="v16-sheet-actions">${btn('v16Transfer','Transfer money')}${btn('v16EditAccount','Edit account',a.id)}</div><h2 class="v16-sheet-subhead">Recent account activity</h2>${events.map(e=>`<p class="v16-history-line"><span>${fmtDate(e.date)} · ${text(e.note||'Account activity')}</span><b class="${e.dir==='in'?'positive':'negative'}">${e.dir==='in'?'+':'−'}${money(e.cur,e.amount)}</b></p>`).join('')||'<p class="v16-muted">No transactions linked to this account yet.</p>'}`);
  }
  function accountEditForm(id){
    const a=account(id);if(!a)return;const linkedFloat=db.agentBooks.some(b=>b.floatAccountId===a.id);
    const fields=input('name','Account name',a.name)+select('kind','Account type',linkedFloat?[['float','Agent float (linked)']]:accountKinds,a.kind)+
      (linkedFloat?`<p class="v16-form-note">This balance is calculated from your airtime float setup and sales. Change its starting value from the agent-float setup before recording transactions.</p>`:input('opening','Opening balance',String(a.opening||0),'decimal')+`<p class="v16-form-note">Opening balance is the amount you had when you started tracking this account. Changing it changes the starting point, not your transaction history.</p>`);
    show('Edit account',form('accountedit',fields,'Save changes'));
    $v('#sheet form')?.setAttribute('data-ref',id);
  }
  function accountsView(){
    return `<div class="v16-page"><button class="v16-back-link" data-a="go" data-id="More">${svg('back')} Back</button><div class="v16-page-heading"><div><p class="v16-eyebrow">YOUR MONEY</p><h2>Accounts</h2><p>Track cash, mobile money, bank balances and other funds separately.</p></div><button class="v16-round-add" data-a="v16AddAccount">${svg('plus')}</button></div>${db.v16Accounts.length?`<div class="v16-account-grid">${db.v16Accounts.map(a=>`<button class="v16-account" data-a="v16AccountDetail" data-id="${text(a.id)}"><span class="v16-account-icon">${svg(a.kind==='mobile'?'smartphone':a.kind==='bank'?'wallet':'coin')}</span><span><small>${text(a.name)} · ${a.cur}</small><b>${money(a.cur,balance(a))}</b></span><i>${svg('arrow')}</i></button>`).join('')}</div>`:'<p class="v16-muted">No accounts set up.</p>'}<div class="v16-button-stack">${btn('v16AddAccount',svg('plus')+' Add account','','primary')}${btn('v16Transfer',svg('arrow')+' Move money')}</div></div>`;
  }
  function hustleDetail(id){
    const h=hustle(id);if(!h)return;const type=V16_TYPES.find(x=>x[0]===h.type),t=hustleTotals(h);
    let body=`<p class="v16-muted">${text(type?.[1]||'Hustle')}${h.description?' · '+text(h.description):''}</p>`;
    if(!['airtime','transport'].includes(h.type))body+=`<div class="v16-detail-summary"><div><small>Money in received</small><b>${t.income||'—'}</b></div><div><small>Money out</small><b>${t.spent||'—'}</b></div><div><small>Net cash recorded</small><b>${t.net||'—'}</b></div></div>`;
    if(h.type==='piece'){
      const jobs=db.jobs.filter(j=>j.hustleId===h.id);
      body+=`<div class="v16-sheet-actions">${btn('v16NewJob','Add job',h.id,'go')}</div><h2 class="v16-sheet-subhead">Jobs</h2>${jobs.length?jobs.slice().reverse().map(j=>`<button class="v16-job-row" data-a="v16JobDetail" data-id="${text(j.id)}"><span><b>${text(j.title)}</b><small>${text(j.client||'No customer')} · ${j.completed?'Completed':'In progress'}</small></span><strong>${money(j.cur,jobOutstanding(j))}<small>still owed</small></strong></button>`).join(''):'<p class="v16-muted">No jobs recorded yet.</p>'}`;
    }else if(h.type==='airtime'){
      const b=db.agentBooks.find(x=>x.hustleId===h.id);
      if(!b)body+=`<p>Set your provider and starting float so ivelux can track the value of float sold and the commission you make.</p>${btn('v16AgentSetup','Set up agent float',h.id,'go')}`;
      else{const s=floatStats(b);const collected=sum(db.agentEvents.filter(e=>e.bookId===b.id&&e.type==='sale'),e=>e.received);body+=`<div class="v16-detail-summary"><div><small>Float remaining (face value)</small><b>${money(b.cur,s.face)}</b></div><div><small>Float carrying value</small><b>${money(b.cur,s.cost)}</b></div><div><small>Customer payments collected</small><b>${money(b.cur,collected)}</b></div><div><small>Estimated commission</small><b>${money(b.cur,s.commission)}</b></div><div><small>Services sold</small><b>${money(b.cur,s.sales)}</b></div></div><div class="v16-sheet-actions">${btn('v16AgentTopup','Top up float',b.id)}${btn('v16AgentSale','Record sale',b.id,'go')}${btn('v16AgentSetup','Edit setup',h.id)}</div><p class="v16-form-note">Provider: ${text(b.provider||'Not set')}. Float appears in your accounts at its recorded cost value. Commission is estimated from weighted-average float cost and should be checked against the provider statement.</p>`}
    }else if(h.type==='transport'){
      const shifts=db.shifts.filter(s=>s.hustleId===h.id).slice().reverse();
      const shiftByCur=CUR.map(c=>({cur:c,earned:sum(shifts.filter(s=>s.cur===c),s=>s.earned),received:sum(shifts.filter(s=>s.cur===c),s=>s.received),handed:sum(shifts.filter(s=>s.cur===c),s=>s.handed),collections:sum(shifts.filter(s=>s.cur===c),s=>s.collections),costs:sum(shifts.filter(s=>s.cur===c),s=>s.costs)})).filter(x=>x.earned||x.received||x.collections||x.handed||x.costs);
      body+=`${shiftByCur.length?`<div class="v16-detail-summary">${shiftByCur.map(x=>`<div><small>${x.cur} · Personal earnings</small><b>${money(x.cur,x.earned)}</b></div><div><small>${x.cur} · Received</small><b>${money(x.cur,x.received)}</b></div><div><small>${x.cur} · Collections handled</small><b>${money(x.cur,x.collections)}</b></div><div><small>${x.cur} · Handed over</small><b>${money(x.cur,x.handed)}</b></div><div><small>${x.cur} · Work costs</small><b>${money(x.cur,x.costs)}</b></div><div><small>${x.cur} · Still owed</small><b>${money(x.cur,r2(x.earned-x.received))}</b></div>`).join('')}</div>`:''}${btn('v16NewShift','Record shift',h.id,'go')}<h2 class="v16-sheet-subhead">Recent shifts</h2>${shifts.map(s=>`<button class="v16-job-row" data-a="v16ShiftDetail" data-id="${text(s.id)}"><span><b>${fmtDate(s.date)} · ${text(s.vehicle||'Shift')}</b><small>${money(s.cur,s.collections)} handled · ${money(s.cur,s.handed)} handed over${s.earned>s.received?' · '+money(s.cur,s.earned-s.received)+' unpaid':''}</small></span><strong>${money(s.cur,s.earned)}<small>personal earnings</small></strong></button>`).join('')||'<p class="v16-muted">No shifts recorded yet.</p>'}`;
    }else if(h.type==='market'||h.type==='retail'){
      body+=`<p>Use Goods & Stock for quantities, sales, stock counts and customer credit. To keep your tracked money accounts current, also record actual cash/mobile-money received with Money in and payments made with Money out, linked to this hustle. Do not record credit as cash until it is collected.</p>${btn('go','Open goods & stock','Stock','go')}`;
    }
    body+=`<div class="v16-sheet-actions">${btn('v16Quick','Record income','income')}${btn('v16Quick','Record expense','expense')}${btn('v16EditHustle','Edit hustle',h.id)}</div>`;
    show(text(h.name),body);
  }

  Object.assign(acts,{
    v16AddHustle:hustleForm,
    v16AddAccount:accountForm,
    v16Accounts:()=>{sheet.close();tab='Accounts';draw();scrollTo(0,0)},
    v16AccountDetail:accountDetail,
    v16EditAccount:accountEditForm,
    v16Transfer:transferForm,
    v16Quick(kind){if(kind==='income')return incomeExpenseForm('income');if(kind==='expense')return incomeExpenseForm('expense');if(kind==='job')return jobForm();if(kind==='sale'){const h=db.hustles.find(x=>x.type==='airtime');if(!h)return hustleForm('airtime');const b=db.agentBooks.find(x=>x.hustleId===h.id);return b?agentSaleForm(b.id):agentBookForm(h)}if(kind==='topup'){const h=db.hustles.find(x=>x.type==='airtime');if(!h)return hustleForm('airtime');const b=db.agentBooks.find(x=>x.hustleId===h.id);return b?agentTopupForm(b.id):agentBookForm(h)}if(kind==='shift')return shiftForm()},
    v16HustleDetail:hustleDetail,
    v16NewJob:jobForm,
    v16JobDetail:jobDetail,
    v16PayJob:payJobForm,
    v16JobCost:jobCostForm,
    v16CompleteJob(id){const j=db.jobs.find(x=>x.id===id);if(!j)return;commit(()=>j.completed=true,'Job marked completed');jobDetail(id)},
    v16AgentSetup(id){const h=hustle(id);if(h)agentBookForm(h)},
    v16AgentTopup:agentTopupForm,
    v16AgentSale:agentSaleForm,
    v16NewShift:shiftForm,
    v16ShiftDetail:shiftDetail,
    v16PayShift:shiftPaymentForm,
    v16AddReserve:reserveForm,
    v16DeleteReserve(id){commit(()=>db.workingReserves=db.workingReserves.filter(x=>x.id!==id),'Reserve removed')
    },
    v16EditHustle(id){const h=hustle(id);if(!h)return;show('Edit hustle',form('hustleedit',input('name','Hustle name',h.name)+input('description','Description',h.description||'') ,'Save changes'));$v('#sheet form')?.setAttribute('data-ref',id)},
    v16Add(){show('What would you like to record?',`<div class="v16-add-list">${[['v16Quick','income','Money in','arrowin'],['v16Quick','expense','Money out','arrowout'],['v16Quick','job','Piece job','briefcase'],['v16Quick','sale','Airtime sale','smartphone'],['v16Quick','topup','Float top-up','box'],['v16Quick','shift','Transport shift','bus'],['v16AddHustle','','Add a hustle','plus'],['v16AddAccount','','Add money account','wallet']].map(([a,id,l,ico])=>`<button data-a="${a}" data-id="${id}"><span>${svg(ico)}</span>${l}${svg('arrow')}</button>`).join('')}</div>`)},
    v16HustleCreate(id){hustleForm()},
    v16Reserve(){reserveForm()}
  });

  // Keep V15 submission logic away from V16 forms. The small guard in app.js is intentional.
  document.addEventListener('submit',e=>{
    const el=e.target;if(!el?.dataset?.v16)return;
    e.preventDefault();const f=Object.fromEntries(new FormData(el)),kind=el.dataset.v16,ref=el.dataset.ref;
    const fail=(msg,name)=>{const box=el.querySelector('.err');if(box)box.textContent=msg;const x=name&&el.elements[name];if(x)x.focus()};
    const done=(fn,msg)=>{sheet.close();commit(fn,msg)};
    const n=amount=>r2(Number(String(amount??'').replace(',','.'))||0);
    const acc=account(f.accountId);
    if(kind==='hustle'){
      if(!f.name?.trim())return fail('Give this hustle a name.','name');
      return done(()=>db.hustles.push({id:uid(),name:f.name.trim(),type:f.type||'other',description:(f.description||'').trim(),created:day()}),'Hustle added');
    }
    if(kind==='hustleedit'){
      const h=hustle(ref);if(!h||!f.name?.trim())return fail('Enter a hustle name.','name');
      return done(()=>{h.name=f.name.trim();h.description=(f.description||'').trim()},'Hustle updated');
    }
    if(kind==='account'){
      const opening=n(f.opening);if(!f.name?.trim())return fail('Enter an account name.','name');if(opening<0)return fail('Opening balance cannot be negative.','opening');
      return done(()=>db.v16Accounts.push({id:uid(),name:f.name.trim(),kind:f.kind||'cash',cur:f.cur||'USD',opening,created:day()}),'Account added');
    }
    if(kind==='accountedit'){
      const a=account(ref),opening=n(f.opening),linkedFloat=db.agentBooks.some(b=>b.floatAccountId===ref);if(!a||!f.name?.trim())return fail('Enter an account name.','name');if(!linkedFloat&&opening<0)return fail('Opening balance cannot be negative.','opening');
      return done(()=>{a.name=f.name.trim();if(!linkedFloat){a.kind=f.kind||a.kind;a.opening=opening}},'Account updated');
    }
    if(kind==='entry'){
      const amountValue=n(f.amt),a=acc,h=hustle(f.activity),isIn=el.dataset.entryType==='income';
      if(!(amountValue>0))return fail('Enter an amount above zero.','amt');if(!a)return fail('Choose a money account.','accountId');
      const unitsPerUSD=a.cur==='USD'?1:(n(f.exchangeRate)||db.rate?.[a.cur]||db.exchangeRates?.[a.cur]||null);
      if(a.cur!=='USD'&&n(f.exchangeRate)>0)db.rate={...(db.rate||{}),[a.cur]:n(f.exchangeRate)};
      return done(()=>recordMoney(isIn?'in':'out',amountValue,a.cur,a.id,f.note,isIn?(h?'b':'p'):(h?'b':'p'),h?.id||'',{cat:f.cat||'Other',date:f.date||day(),unitsPerUSD}),isIn?'Income recorded':'Expense recorded');
    }
    if(kind==='job'){
      const agreed=n(f.agreed),deposit=n(f.deposit),a=account(f.accountId),h=hustle(f.activity);
      if(!f.title?.trim())return fail('Describe the job.','title');if(!(agreed>0))return fail('Enter the agreed payment.','agreed');if(deposit<0||deposit>agreed)return fail('The deposit must be between zero and the agreed payment.','deposit');if(!h)return fail('Choose the hustle for this job.','activity');if(!a)return fail('Choose where the deposit was received.','accountId');
      return done(()=>{const jobDate=f.jobDate||day(),j={id:uid(),hustleId:h.id,title:f.title.trim(),client:(f.client||'').trim(),agreed,paid:deposit,cur:a.cur,date:jobDate,due:f.due||'',note:(f.note||'').trim(),created:day(),completed:false};db.jobs.push(j);if(deposit)recordMoney('in',deposit,a.cur,a.id,'Deposit: '+j.title,'b',h.id,{jobId:j.id,cat:'Job payment',date:f.depositDate||day()})},'Job added');
    }
    if(kind==='jobpayment'){
      const j=db.jobs.find(x=>x.id===ref),amountValue=n(f.amt),a=account(f.accountId);if(!j)return fail('This job could not be found.');if(!(amountValue>0)||amountValue>jobOutstanding(j))return fail('Enter an amount up to '+money(j.cur,jobOutstanding(j))+'.','amt');if(!a||a.cur!==j.cur||a.kind==='float')return fail('Choose a cash, mobile-money or bank account in '+j.cur+'.','accountId');
      return done(()=>{j.paid=r2(j.paid+amountValue);recordMoney('in',amountValue,j.cur,a.id,f.note||'Payment for '+j.title,'b',j.hustleId,{jobId:j.id,cat:'Job payment',date:f.date||day()})},'Job payment recorded');
    }
    if(kind==='jobcost'){
      const j=db.jobs.find(x=>x.id===ref),amountValue=n(f.amt),a=account(f.accountId);if(!j||!(amountValue>0))return fail('Enter a job cost above zero.','amt');if(!a||a.cur!==j.cur||a.kind==='float')return fail('Choose a cash, mobile-money or bank account in '+j.cur+'.','accountId');
      return done(()=>{recordMoney('out',amountValue,j.cur,a.id,f.note||'Cost for '+j.title,'b',j.hustleId,{jobId:j.id,cat:'Direct job cost',date:f.date||day()})},'Job cost recorded');
    }
    if(kind==='agentbook'){
      const h=hustle(ref),face=n(f.openingFace),cost=n(f.openingCost);if(!h)return fail('Hustle not found.');
      const existing=db.agentBooks.find(x=>x.hustleId===h.id),hasEvents=!!(existing&&db.agentEvents.some(e=>e.bookId===existing.id));
      if(!hasEvents&&(face<0||cost<0))return fail('Starting amounts cannot be negative.');
      return done(()=>{
        if(existing){
          existing.provider=(f.provider||'').trim();
          if(!hasEvents){existing.cur=f.cur||existing.cur;existing.openingFace=face;existing.openingCost=cost;const fa=ensureFloatAccount(existing);fa.cur=existing.cur;fa.opening=cost;fa.name=(existing.provider||'Agent')+' Float'}
          else {const fa=ensureFloatAccount(existing);fa.name=(existing.provider||'Agent')+' Float'}
        }else{
          const b={id:uid(),hustleId:h.id,provider:(f.provider||'').trim(),cur:f.cur||'USD',unitsPerUSD:(f.cur||'USD')==='USD'?1:(db.rate?.[f.cur]||null),openingFace:face,openingCost:cost};
          const fa={id:uid(),name:(b.provider||'Agent')+' Float',kind:'float',cur:b.cur,opening:cost,created:day()};b.floatAccountId=fa.id;db.v16Accounts.push(fa);db.agentBooks.push(b);
        }
      },'Agent float saved');
    }
    if(kind==='agenttopup'){
      const b=db.agentBooks.find(x=>x.id===ref),face=n(f.face),paid=n(f.paid),a=account(f.accountId);if(!b||!(face>0)||paid<0)return fail('Check the float value and amount paid.','face');if(!a||a.cur!==b.cur||a.kind==='float')return fail('Choose a cash, mobile-money or bank account in '+b.cur+'.','accountId');
      return done(()=>{const fa=ensureFloatAccount(b);const date=f.date||day();db.agentEvents.push({id:uid(),bookId:b.id,type:'topup',date,at:date+'T12:00:00',cur:b.cur,unitsPerUSD:b.cur==='USD'?1:(db.rate?.[b.cur]||null),face,paid});if(paid){accountEvent('out',paid,b.cur,a.id,'Agent float top-up',{type:'float-transfer',date});accountEvent('in',paid,b.cur,fa.id,'Float received',{type:'float-transfer',date})}},'Float top-up recorded');
    }
    if(kind==='agentsale'){
      const b=db.agentBooks.find(x=>x.id===ref),face=n(f.face),received=n(f.received),a=account(f.accountId);if(!b||!(face>0)||!(received>0))return fail('Enter the float value sold and the money actually collected. Unpaid agent sales are not yet supported in this workflow.','face');if(!a||a.cur!==b.cur||a.kind==='float')return fail('Choose a cash, mobile-money or bank account in '+b.cur+'.','accountId');const stats=floatStats(b);if(face>stats.face+0.0001)return fail('Only '+money(b.cur,stats.face)+' float is available.','face');const costConsumed=stats.face>0?r2(face*stats.cost/stats.face):face;
      return done(()=>{const fa=ensureFloatAccount(b);const date=f.date||day();db.agentEvents.push({id:uid(),bookId:b.id,type:'sale',date,at:date+'T12:00:00',cur:b.cur,unitsPerUSD:b.cur==='USD'?1:(db.rate?.[b.cur]||null),face,received,costConsumed,accountId:a.id});accountEvent('out',costConsumed,b.cur,fa.id,'Agent float sold',{type:'float-sale',date});accountEvent('in',received,b.cur,a.id,'Customer payment for agent sale',{type:'agent-sale',date})},'Agent sale recorded');
    }
    if(kind==='shift'){
      const h=hustle(f.activity),collections=n(f.collections),handed=n(f.handed),earned=n(f.earned),received=n(f.received),costs=n(f.costs),a=account(f.accountId);
      if(!h)return fail('Choose a hustle.','activity');if(collections<0||handed<0||earned<0||received<0||costs<0||received>earned)return fail('Check the shift amounts.');if((received||costs)&&(!a||a.kind==='float'))return fail('Choose a cash, mobile-money or bank account for the shift money.','accountId');
      return done(()=>{const date=f.date||day(),s={id:uid(),hustleId:h.id,date,at:date+'T12:00:00',vehicle:(f.vehicle||'').trim(),collections,handed,earned,received,costs,cur:a?.cur||'USD',note:(f.note||'').trim(),accountId:a?.id||''};db.shifts.push(s);if(received)accountEvent('in',received,s.cur,a.id,'Shift earnings',{date,type:'shift-earnings',shiftId:s.id});if(costs)accountEvent('out',costs,s.cur,a?.id||'','Shift expenses',{date,type:'shift-expense',shiftId:s.id})},'Shift recorded');
    }
    if(kind==='shiftpayment'){
      const s=db.shifts.find(x=>x.id===ref),amountValue=n(f.amt),a=account(f.accountId),due=s?r2(Math.max(0,num(s.earned)-num(s.received))):0;
      if(!s)return fail('This shift could not be found.');if(!(amountValue>0)||amountValue>due)return fail('Enter an amount up to '+money(s.cur,due)+'.','amt');if(!a||a.cur!==s.cur||a.kind==='float')return fail('Choose a cash, mobile-money or bank account in '+s.cur+'.','accountId');
      return done(()=>{s.received=r2(s.received+amountValue);accountEvent('in',amountValue,s.cur,a.id,'Shift payment',{date:f.date||day(),type:'shift-payment',shiftId:s.id})},'Shift payment recorded');
    }
    if(kind==='reserve'){
      const amountValue=n(f.amount);if(!f.name?.trim()||!(amountValue>0))return fail('Enter a name and an amount.','name');
      return done(()=>db.workingReserves.push({id:uid(),name:f.name.trim(),amount:amountValue,cur:f.cur||'USD',hustleId:f.hustleId==='personal'?'':f.hustleId,scope:f.hustleId==='personal'?'p':(f.hustleId?'b':view()),created:day()}),'Working money reserved');
    }
    if(kind==='transfer'){
      const amountValue=n(f.amount),from=account(f.from),to=account(f.to);if(!(amountValue>0))return fail('Enter an amount above zero.','amount');if(!from||!to||from.id===to.id)return fail('Choose two different accounts.');if(from.cur!==to.cur)return fail('Transfers between currencies need an explicit exchange record.');if(balance(from)<amountValue)return fail('The recorded balance is not enough for this transfer.');
      return done(()=>{const pair=uid();accountEvent('out',amountValue,from.cur,from.id,'Transfer to '+to.name,{pair,type:'transfer'});accountEvent('in',amountValue,to.cur,to.id,'Transfer from '+from.name,{pair,type:'transfer'})},'Money moved');
    }
  });

  // Route the new experience through the existing view and action system.
  views.Today=todayView;
  views.Hustles=hustlesView;
  views.Plan=planView;
  views.More=moreView;
  views.Accounts=accountsView;
  const oldGo=acts.go;
  acts.go=function(t){if(t==='Me')t='More';oldGo(t)};
  acts.add=acts.v16Add;

  const oldDraw=draw;
  draw=function(){
    if(!views[tab])tab='Today';
    oldDraw();
    const heading=$v('#title');if(heading&&tab==='Today')heading.innerHTML='<img src="icon-192.png" alt="" width="30" height="30"><img src="wordmark.png" alt="ivelux" height="22" style="margin-left:8px;vertical-align:middle;border-radius:0">';
    const nav=$v('nav');if(nav){nav.querySelectorAll('[data-a="go"]').forEach(b=>b.classList.toggle('on',b.dataset.id===tab));}
  };

  // Route non-primary legacy screens through More, without removing them.
  const originalMore=views.More;
  views.More=()=>originalMore()+`<div class="v16-legacy-links"><button data-a="go" data-id="People">${svg('people')} Customers & suppliers</button><button data-a="go" data-id="Stock">${svg('basket')} Legacy stock tools</button></div>`;

  // Give the initial screen a safe default account. Existing V15 records are not rewritten.
  if(!db.v16Accounts.length){db.v16Accounts.push({id:uid(),name:'Cash',kind:'cash',cur:'USD',opening:0,created:day()});save('tk2',db)}
  if(!db.v16Version){db.v16Version=16;save('tk2',db)}
  draw();
})();
