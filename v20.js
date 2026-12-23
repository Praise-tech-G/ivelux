/* V20: three-tap sale, daily priorities, user types, record checks, backup reminder, draft languages. */
(()=>{
const S=db.v20??={type:'',lang:'en'};
/* DRAFT translations: not yet checked by native speakers. [isiNdebele, chiShona] */
const W={'Quick sale':['Thengisa masinyane','Tengesa nekukurumidza'],'Who owes you':['Abakukweledayo','Vane chikwereti chako'],'Restock soon':['Okumele kuthengwe futhi','Zvekutenga zvakare'],'Next bill':['Ibhili elilandelayo','Bhiri rinotevera'],'Nothing right now':['Akulalutho khathesi','Hapana parizvino'],'Cash':['Imali','Mari'],'On credit':['Ngesikwelede','Chikwereti'],'Back up your records':['Londoloza amarekhodi akho','Chengetedza marekodhi ako'],'Back up now':['Londoloza khathesi','Chengetedza izvozvi'],'What best describes you?':['Yikuphi okukuchaza kuhle?','Chii chinonyatsokutsanangura?'],
Today:['Lamuhla','Nhasi'],Hustles:['Imisebenzi','Mabasa'],Plan:['Icebo','Hurongwa'],More:['Okunye','Zvimwe']};
const t=s=>S.lang==='en'?s:W[s]?.[S.lang==='nd'?0:1]??s;
const keep=()=>{save('tk2',db);draw()};
const TYPES={vendor:'Market vendor or shop',service:'Piece jobs or services',agent:'Airtime or mobile money agent',home:'Household budget',all:'A mix of these'};
const card=(h,b)=>`<section class="v18-card"><h3>${h}</h3>${b}</section>`;
const sells=()=>['vendor','all',''].includes(S.type);
let pick=null,qty=0;

const quick=()=>{const items=active().filter(b=>b.left>0);if(!items.length)return'';
 const b=items.find(x=>x.id===pick);
 return card(t('Quick sale'),items.map(x=>btn('v20item',`${esc(x.name)}<br><small>${money(x.cur,x.price)}, ${x.left} left</small>`,x.id,x.id===pick?'v18-chip on':'v18-chip')).join('')+
 (b?'<p>'+[1,2,3,5,10].filter(n=>n<=b.left).map(n=>btn('v20qty',n,n,n===qty?'v18-chip on':'v18-chip')).join('')+'</p>':'')+
 (b&&qty?`<p><b>${money(b.cur,b.price*qty)}</b></p>`+btn('v20sell',t('Cash'),'cash','v18-chip on')+btn('v20sell',t('On credit'),'credit','v18-chip'):''))};
acts.v20item=id=>{pick=id;qty=0;draw()};acts.v20qty=n=>{qty=+n;draw()};
acts.v20sell=how=>{const b=batch(pick),n=qty;if(!b||!n||n>b.left)return;
 let who='';if(how==='credit'){who=(prompt('Customer name')||'').trim();if(!who)return}
 let a=db.v16Accounts.find(x=>x.cur===b.cur);
 if(how==='cash'&&!a)db.v16Accounts.push(a={id:uid(),name:'Cash',kind:'cash',cur:b.cur,opening:0,created:day()});
 const id=uid(),date=day(),total=r2(n*b.price),paid=how==='cash'?total:0,owed=r2(total-paid),rate=b.cur==='USD'?1:(db.rate?.[b.cur]||null);
 b.log.push({date,sold:n,span:1,s:1,adj:0,saleId:id});b.left-=n;
 const sale={id,date,batch:b.id,name:b.name,n,price:b.price,who,cur:b.cur,total,paid,owed,accountId:paid?a.id:'',unitsPerUSD:rate,status:'complete'};(db.sales??=[]).push(sale);
 if(paid)(db.v16AccountEvents??=[]).push({id:uid(),date,dir:'in',amount:paid,cur:b.cur,accountId:a.id,note:'Retail sale: '+b.name,type:'retail-sale',saleId:id,unitsPerUSD:rate});
 if(owed){const d={id:uid(),dir:'in',kind:'work',date,n:who,p:'',cur:b.cur,amt:owed,paid:0,due:'',note:b.name,batch:b.id,saleId:id,scope:'b',unitsPerUSD:rate};db.debts.push(d);sale.debtId=d.id}
 (db.stockMovements??=[]).push({id:uid(),saleId:id,batchId:b.id,productName:b.name,type:'sale',date,quantity:-n,amount:total,cur:b.cur});
 if(!b.left)b.end=date;pick=null;qty=0;keep();say(`Sold ${n} ${b.name}`,false)};

const daily=()=>{const show=(h,a)=>a.length?card(t(h),a.join('<br>')):'';
 const owe=db.debts.filter(d=>d.dir==='in'&&left(d)>0).slice(0,3).map(d=>`${esc(d.n)}: <b>${money(d.cur,left(d))}</b>`);
 const low=db.batches.filter(b=>b.left<=Math.max(2,b.qty*.2)&&!db.batches.some(x=>x!==b&&x.name===b.name&&x.left>b.left)).slice(-3).map(b=>`${esc(b.name)}: ${b.left} left`);
 const next=db.bills.filter(b=>b.due&&!b.completed).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,1).map(b=>`${esc(b.name)}: <b>${money(b.cur,b.amt)}</b>, ${nice(b.due)}`);
 return card(t('Who owes you'),owe.length?owe.join('<br>'):t('Nothing right now'))+(sells()?show('Restock soon',low):'')+show('Next bill',next)};

const reminder=()=>{const has=db.money.length||db.debts.length||db.batches.length;
 return has&&Date.now()-load('backed',0)>7*864e5?card(t('Back up your records'),'<p>A lost phone loses anything not backed up.</p>'+btn('backup',t('Back up now'),'','v18-chip on')):''};
const chooser=()=>card(t('What best describes you?'),Object.entries(TYPES).map(([k,v])=>btn('v20type',v,k,k===S.type?'v18-chip on':'v18-chip')).join(''));
acts.v20type=k=>{const set=S.type||!db.mode;S.type=k;set?acts.setmode(k==='home'?'personal':k==='all'?'both':'business'):keep()};acts.v20lang=l=>{S.lang=l;keep()};

const today=views.Today;views.Today=()=>S.type?today():chooser();
const more=views.More;views.More=()=>chooser()+card('Language','<p><small>Ndebele and Shona are drafts covering only some words.</small></p>'+[['en','English'],['nd','isiNdebele (draft)'],['sn','chiShona (draft)']].map(([k,v])=>btn('v20lang',v,k,k===S.lang?'v18-chip on':'v18-chip')).join(''))+more();

const checks=()=>{const bad=[];
 (db.sales||[]).forEach(s=>{if(s.status==='complete'&&s.total!=null&&r2(s.paid+s.owed-s.total))bad.push(`Sale of ${s.name}: paid plus owed does not equal the total`)});
 db.debts.forEach(d=>{if(left(d)<0)bad.push(`${d.n}: paid more than was owed`)});
 db.batches.forEach(b=>{if(b.left<0)bad.push(`${b.name}: stock is below zero`)});
 return card('Record checks',bad.length?bad.map(esc).join('<br>'):'These three checks found no problems: sale totals, overpaid debts and negative stock.')};
const ledger=views.Ledger;views.Ledger=()=>checks()+ledger();

const base=draw;draw=function(){base();document.body.dataset.type=S.type;
 if(tab==='Today'&&S.type){const at=$('#app .v16-hero')||$('#app .v16-account-setup'),h=(sells()?quick():'')+daily()+reminder();at?at.insertAdjacentHTML('afterend',h):$('#app').insertAdjacentHTML('beforeend',h)}
 document.querySelectorAll('nav [data-a=go] span').forEach(e=>{e.dataset.en??=e.textContent;e.textContent=t(e.dataset.en)})};
const hide={vendor:['job','sale'],service:['sale'],agent:['job'],home:['job','sale']};
document.head.insertAdjacentHTML('beforeend','<style>'+Object.entries(hide).flatMap(([k,a])=>a.map(i=>`body[data-type=${k}] [data-a=v16Quick][data-id=${i}]`)).join(',')+',body[data-type=service] [data-id=Insights],body[data-type=home] :is([data-id=Insights],[data-id=Suppliers],[data-id=Stock]),body[data-type=agent] [data-id=Insights]{display:none!important}</style>');
if(!S.type)sheet.close();draw();
})();
