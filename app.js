const $=s=>document.querySelector(s),app=$('#app');
const load=(k,d)=>{if(k==='tk2'&&STORE)return STORE;try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{if(k==='tk2'&&IDB){const c=JSON.parse(JSON.stringify(v));queue=queue.then(()=>write(c)).catch(()=>alert('Could not save on this phone.'));return true}try{localStorage.setItem(k,JSON.stringify(v));return true}catch{alert('Could not save on this phone.');return false}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const day=()=>{const d=new Date;return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const CUR=['USD','ZiG','ZAR'],money=(c,v)=>c+' '+(+v||0).toFixed(2),r2=v=>Math.round(v*100)/100;
let db=load('tk2',null);
if(!db){db={debts:load('ious',[]).map(o=>{const[c,a]=String(o.a).split(' ');return{id:uid(),dir:'in',n:o.n,p:o.p,cur:c,amt:+a,paid:0,due:o.d,note:''}}),products:[],sales:[]}}
const fix=()=>{db.bills=db.bills||[];db.spare=db.spare||{};db.hidden=db.hidden||{};db.wins=db.wins||[];db.done=db.done||[];db.money=db.money||[];db.pays=db.pays||[];db.closed=db.closed||{};
 if(!db.batches)db.batches=(db.products||[]).map(p=>({id:p.id,name:p.name,cur:p.cur,qty:p.qty,cost:p.total+p.extra,price:p.price,start:day(),left:Math.max(0,p.qty-p.sold),log:[],end:p.sold>=p.qty?day():''}))};
fix();db.spare=db.spare||{};
function phone(v){let n=String(v).replace(/\D/g,'');if(n.startsWith('00'))n=n.slice(2);if(n[0]==='0')n='263'+n.slice(1);return /^(263|27)\d{9}$/.test(n)?n:null}
const wa=(t,p='')=>window.open('https://wa.me/'+p+'?text='+encodeURIComponent(t),'_blank');
const left=d=>r2(d.amt-d.paid);

const open=()=>db.debts.filter(d=>left(d)>0).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
const at=d=>new Date(d+'T12:00'),diff=(a,b)=>Math.round((at(b)-at(a))/864e5);
const active=()=>db.batches.filter(b=>!b.end);
const gone=b=>b.log.reduce((s,l)=>s+(l.gone||0),0);
const taken=b=>b.total??r2(b.price*(b.qty-b.left-gone(b))+(b.adj||0));
function history(){const n={};db.batches.forEach(b=>n[b.cur]=(n[b.cur]||0)+b.log.length);db.money.forEach(x=>n[x.cur]=(n[x.cur]||0)+1);const c=CUR.slice().sort((a,b)=>(n[b]||0)-(n[a]||0))[0],m={},skip={};
 db.batches.filter(b=>b.cur===c).forEach(b=>b.log.forEach(l=>{if(l.off||l.span!==1)skip[l.date]=1;else m[l.date]=(m[l.date]||0)+l.sold*b.price+(l.adj||0)}));
 db.money.forEach(x=>{if(x.type==='in'&&x.cur===c)m[x.date]=(m[x.date]||0)+x.amt});
 return Object.keys(m).filter(d=>!skip[d]).sort().map(d=>({d,v:m[d]}))}
const avg=a=>a.reduce((s,x)=>s+x.v,0)/a.length;
function warnings(){const h=history();if(h.length<20||diff(h[0].d,day())<42)return [];
 const out=[],all=avg(h),mid=h.map(x=>x.v).sort((a,b)=>a-b)[h.length>>1],now=at(day());
 for(let i=1;i<=3;i++){const w=new Date(+now+i*864e5).getDay(),last=h.filter(x=>at(x.d).getDay()===w).slice(-6),slow=last.filter(x=>x.v<mid*.75).length,name=at(day());name.setDate(name.getDate()+i);
  if(last.length>=4&&slow/last.length>=.75){const n=name.toLocaleDateString('en-GB',{weekday:'long'});out.push(['w'+w,`${n}s are usually slower for you. ${slow} of your last ${last.length} were slow.`])}}
 const soon=new Date(+now+7*864e5),third=d=>Math.min(2,Math.floor((d.getDate()-1)/10)),t=third(soon),months={};
 h.forEach(x=>(months[x.d.slice(0,7)]??=[]).push(x));
 const seen=Object.values(months).map(a=>[a.filter(x=>third(at(x.d))===t),a]).filter(x=>x[0].length>=4),slow=seen.filter(([p,a])=>avg(p)<avg(a)*.75).length;
 if(t!==third(now)&&seen.length>=3&&slow/seen.length>=.75)out.push(['t'+t,`The ${['start','middle','end'][t]} of the month is usually slower for you: ${slow} of ${seen.length} months.`]);
 const nx=new Date(now.getFullYear(),now.getMonth()+1,1,12),key=(nx.getFullYear()-1)+'-'+String(nx.getMonth()+1).padStart(2,'0'),ly=months[key];
 if((nx-now)/864e5<=14&&ly&&ly.length>=8&&avg(ly)<all*.75)out.push(['y'+key,`${nx.toLocaleDateString('en-GB',{month:'long'})} was slow for you last year.`]);
 return out.filter(x=>!db.hidden[x[0]])}
function finish(b){b.end=day();const n=diff(b.start,b.end)+1,profit=taken(b)-b.cost,prev=db.batches.filter(x=>x!==b&&x.end&&x.name.toLowerCase()===b.name.toLowerCase()).pop(),q=prev?diff(prev.start,prev.end)+1-n:0,d=v=>v+(v===1?' day':' days');
 db.msg=profit<0?`${b.name} is finished, but the price did not cover what you paid. Short by ${money(b.cur,-profit)}.`:!prev?`${b.name}: all gone in ${d(n)}. Well done!`:q>0?`${b.name} sold out in ${d(n)}, ${d(q)} quicker than last time. Nice work!`:`${b.name} batch finished. That’s ${money(b.cur,profit)} profit.`}
const daysTo=d=>Math.round((Date.parse(d)-Date.parse(day()))/864e5)+1;
const nice=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long'});
const cheer=text=>{db.done.push({date:day(),text});db.msg=text+' Well done.'};


/* ---------- screens ---------- */
const PATH={home:'<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',people:'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',bill:'<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6"/>',bag:'<path d="M5 9h14l1.2 11a1 1 0 0 1-1 1H4.8a1 1 0 0 1-1-1zM8.5 9V7a3.5 3.5 0 0 1 7 0v2"/>',
in:'<path d="M12 3v14M6 11l6 6 6-6M5 21h14"/>',out:'<path d="M12 17V3M6 9l6-6 6 6M5 21h14"/>',wa:'<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l1.9-5.5A8.4 8.4 0 1 1 21 11.5z"/>',
share:'<path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',restore:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',chart:'<path d="M3 3v18h18M7 14l4-4 4 3 6-8"/>',dots:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${PATH[n]}</svg>`,sq=(n,s='')=>`<span class="sq ${s}">${ic(n)}</span>`;
document.querySelectorAll('[data-i]').forEach(e=>e.outerHTML=ic(e.dataset.i));
const gap=load('seen',null)?diff(load('seen'),day()):0;save('seen',day());
let tab='Today',undo=null,editId=null,draft={};
const sheet=$('#sheet'),toast=$('#toast');
const btn=(a,l,id='',cls='')=>`<button type="button" class="${cls}" data-a="${a}" data-id="${esc(id)}">${l}</button>`;
const bill=id=>db.bills.find(x=>x.id===id),debt=id=>db.debts.find(x=>x.id===id),batch=id=>db.batches.find(x=>x.id===id);
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const amount=v=>r2(+String(v).replace(',','.'));

function say(text,canUndo=true){toast.hidden=false;toast.firstElementChild.textContent=text;toast.children[1].hidden=!canUndo||!undo}
function commit(fn,label='Saved'){const old=JSON.stringify(db),was=db.msg;fn();const ok=save('tk2',db);if(ok)undo=old;else db=JSON.parse(old);draw();if(ok)say(db.msg&&db.msg!==was&&tab!=='Today'&&tab!=='Stock'?db.msg:label)}

/* What to put aside today, one entry per currency */
function plan(c){const all=db.bills.filter(b=>b.cur===c&&b.saved<b.amt);if(!all.length)return null;
 const late=all.filter(b=>b.due<day()),l=all.filter(b=>b.due>=day()),spare=db.spare[c];
 let cum=0,rate=0,short=null;for(const b of l){cum+=b.amt-b.saved;const n=daysTo(b.due);rate=Math.max(rate,cum/n);if(spare&&!short&&spare*n<cum-.005)short={b,gap:cum-spare*n}}
 const b=l[0],step=b?Math.min(Math.ceil((spare?Math.min(rate,spare):rate)*100-1e-6)/100,r2(b.amt-b.saved)):0;
 return {c,b,step,short,late:late[0]}}
const sign=p=>{const{c,b,step,short,late}=p;return `<section class="sign">${!b?'':b.last===day()?`<p class="num">Done ✓</p><p>You put money aside for ${esc(b.name)}.</p>${btn('aside','Add more',b.id,'plain')}`
 :`<p>Put aside today for ${esc(b.name)}</p><p class="num">${money(c,step)}</p><p class="m">${money(c,b.saved)} of ${money(c,b.amt)}, due ${nice(b.due)}</p>${btn('quick',`I put aside ${money(c,step)}`,b.id)}${btn('aside','Different amount',b.id,'plain')}`}
 ${short?`<p class="m">This may not reach the full ${esc(short.b.name)} by ${nice(short.b.due)}. About ${money(c,short.gap)} short. You could ask about paying in parts.</p>`:''}
 ${late?`<p><b>${esc(late.name)} was due on ${nice(late.due)}.</b> Ask about paying in parts, then set a new date.</p>${btn('change','Set a new date',late.id,'plain')}`:''}</section>`};

function debtRow(d){const late=d.due&&d.due<day();
 return `<div class="item"><div class="head2">${sq(d.dir==='in'?'in':'out',d.dir==='in'?'':'s')}<div><b>${esc(d.n)}</b><p class="m ${late?'late':''}">${d.dir==='in'?'Owes you':'You owe'}${d.note?', '+esc(d.note):''}${d.due?(late?'. Overdue since ':'. Due ')+nice(d.due):''}${d.asked?'. Asked '+nice(d.asked):''}</p></div><span>${money(d.cur,left(d))}</span></div>
 <div class="acts">${d.dir==='in'?btn('nudge','Remind',d.id):''}${btn('part','Part paid',d.id)}${btn('full','Paid in full',d.id,'go')}</div></div>`}
function billRow(b){const late=b.due<day();
 return `<div class="item"><div class="head2">${sq('bill')}<div><b>${esc(b.name)}</b><p class="m ${late?'late':''}">${late?'Was due':'Due'} ${nice(b.due)}${b.every==='month'?', monthly':''}. ${money(b.cur,b.saved)} put aside.</p></div><span>${money(b.cur,b.amt)}</span></div>
 <div class="meter"><i style="width:${Math.min(100,b.saved/b.amt*100)||0}%"></i></div>
 <div class="acts">${btn('aside','Add money',b.id)}${btn('paid','Paid',b.id,'go')}${btn('billmore','⋯',b.id,'more')}</div></div>`}

function countForm(list){return `<form data-f="count" novalidate>${list.map((b,i)=>`<div class="item count"><div><b>${esc(b.name)}</b><p class="m">${b.left} left at last count</p></div>
 <input name="l_${esc(b.id)}" aria-label="${esc(b.name)} left now" inputmode="numeric" enterkeyhint="${i<list.length-1?'next':'done'}" placeholder="left?" value="${esc(draft['l_'+b.id])}">
 <div class="acts chips"><button type="button" data-fill="l_${esc(b.id)}" data-v="${b.left}">Sold none</button><button type="button" data-fill="l_${esc(b.id)}" data-v="0">Sold out</button></div>
 <details ${draft['g_'+b.id]?'open':''}><summary>Some spoiled or given away?</summary><input name="g_${esc(b.id)}" aria-label="Spoiled or given away" inputmode="numeric" placeholder="How many" value="${esc(draft['g_'+b.id])}"></details></div>`).join('')}
 <p class="err" role="alert"></p><button class="go">Save count</button></form>${btn('off','I didn’t sell today','','small')}`}

const soldToday=c=>db.batches.filter(b=>b.cur===c).map(b=>({b,l:b.log.find(l=>l.date===day()&&l.sold>0&&!l.s)})).filter(x=>x.l);
const takings=()=>['USD','ZiG','ZAR'].map(c=>{const r=soldToday(c);if(!r.length)return '';const v=r2(r.reduce((s,{b,l})=>s+l.sold*b.price+(l.adj||0),0)),fixed=r.some(x=>x.l.adj!==undefined);
 return `<div class="note"><p>${fixed?'Money from today’s sales':'You should have about'}</p><p class="total">${money(c,v)}</p><p class="m">${r.map(x=>esc(x.b.name)+': '+x.l.sold+' sold').join(', ')}. ${fixed?'':'If that’s right, you’re done.'}</p>${btn('got','It was different',c,'small')}</div>`}).join('');
function restock(){const on=new Set(active().map(b=>b.name.toLowerCase())),seen={};db.batches.forEach(b=>seen[b.name.toLowerCase()]=b);
 return Object.values(seen).filter(b=>b.end&&!on.has(b.name.toLowerCase())&&diff(b.end,day())<=3).map(b=>`<div class="note"><p><b>${esc(b.name)} sold out.</b></p><p class="m">Last time: ${b.qty} for ${money(b.cur,b.cost)}, sold in ${diff(b.start,b.end)+1} days.</p>${btn('again','Buy again',b.id,'small')}</div>`).join('')}
const ago=n=>{const d=new Date;d.setDate(d.getDate()-n);return iso(d)};
/* One place for every sum. Lent money is not lost, and a discount is not money that left your pocket. */
function sums(dates){const out={},at=c=>out[c]??={made:0,spent:0,lost:0,lent:0,back:0,free:0,n:0},has=d=>dates.includes(d);
 db.money.filter(x=>has(x.date)).forEach(x=>{const t=at(x.cur);t.n++;t[x.type==='in'?'made':x.type==='free'?'free':'spent']+=x.amt});
 db.batches.forEach(b=>{if(has(b.start)){at(b.cur).spent+=b.cost;at(b.cur).n++}b.log.filter(l=>has(l.date)&&l.sold&&!l.saleId).forEach(l=>{at(b.cur).made+=l.sold*b.price+(l.adj||0);at(b.cur).n++})});
 // New linked sales separate the full sale value from money actually collected. Keep the
 // daily cash summary cash-based; the business engine recognises the full sale as revenue.
 (db.sales||[]).filter(s=>s.status!=='reversed'&&s.paid!==undefined&&has(s.date)).forEach(s=>{at(s.cur).made+=Number(s.paid)||0;at(s.cur).n++});
 // Agent collections and transport-worker receipts are cash movements, not necessarily
 // the same as gross sales/earnings. Float transfers are deliberately excluded.
 (db.agentEvents||[]).filter(e=>e.type==='sale'&&has(e.date)).forEach(e=>{at(e.cur).made+=Number(e.received)||0;at(e.cur).n++});
 (db.v16AccountEvents||[]).filter(e=>has(e.date)&&['shift-earnings','shift-payment','shift-expense','retail-sale-refund'].includes(e.type)).forEach(e=>{const t=at(e.cur);t.n++;if(e.dir==='in')t.made+=Number(e.amount)||0;else t.spent+=Number(e.amount)||0});
 db.debts.filter(d=>d.kind==='lent'&&has(d.date)).forEach(d=>{at(d.cur).lent+=d.amt;at(d.cur).n++});
 db.pays.filter(p=>has(p.date)).forEach(p=>{const t=at(p.cur);t.n++;t[p.kind==='lost'?'lost':p.dir==='out'?'spent':p.kind==='lent'?'back':'made']+=p.amt});
 for(const t of Object.values(out)){t.kept=r2(t.made-t.spent-t.lost);t.cash=r2(t.made+t.back-t.spent-t.lent)}
 return out}
const list=o=>['USD','ZiG','ZAR'].filter(c=>o[c]).map(c=>[c,o[c]]);
const owedNow=()=>['USD','ZiG','ZAR'].map(c=>[c,r2(open().filter(d=>d.dir==='in'&&d.cur===c).reduce((a,d)=>a+left(d),0))]).filter(x=>x[1]).map(x=>money(...x)).join(', ');
const signed=(c,v)=>(v<0?'−':'')+money(c,Math.abs(v));
function verdict(){const t=list(sums([day()])),w=list(sums([0,1,2,3,4,5,6].map(ago))),owed=owedNow();
 return `<section class="sign"><p>You kept today</p>${t.length?t.map(([c,x])=>`<p class="num">${signed(c,x.kept)}</p><p class="m">In ${money(c,x.made)}, out ${money(c,r2(x.spent+x.lost))}. Cash in pocket ${x.cash<0?'down':'up'} ${money(c,Math.abs(x.cash))}.${x.lent?` Lent ${money(c,r2(x.lent))}, coming back.`:''}${x.free?` Gave away ${money(c,r2(x.free))}.`:''}</p>`).join(''):'<p class="num">Nothing yet</p>'}
 ${owed?`<p class="m">Still owed to you: <b>${owed}</b></p>`:''}
 <div class="acts">${btn('new','+ Money in','made')}${btn('new','− Money out','out')}</div></section>
 ${w.length?`<p class="m">Last 7 days you kept ${w.map(([c,x])=>'<b>'+signed(c,x.kept)+'</b>').join(', ')}</p>`:''}`}
function entries(){const t=db.money.filter(x=>x.date===day());return t.length?'<h2>Logged today</h2>'+t.map(x=>`<div class="item top"><span>${{in:'In',out:'Spent',free:'Free or discount'}[x.type]}${x.note?': '+esc(x.note):''}</span><span>${money(x.cur,x.amt)}</span>${btn('delm','Delete',x.id,'small')}</div>`).join(''):''}
/* close the day, and pick up yesterday if it was left open */
function closeCards(){let h='';const card=(date,title)=>{const t=list(sums([date]));if(!t.length||db.closed[date])return '';
  return `<div class="note"><p><b>${title}</b></p><p class="m">${t.reduce((a,[,x])=>a+x.n,0)} logged. Kept ${t.map(([c,x])=>signed(c,x.kept)).join(', ')}. Anything missing?</p><div class="acts">${btn('closeday','That’s all',date,'go')}${btn('missing','Add what’s missing',date)}</div></div>`};
 h+=card(ago(1),'Yesterday isn’t closed');if(new Date().getHours()>=16)h+=card(day(),'Close today');return h}
function hanging(){if(gap<3)return '';const b=db.bills.filter(b=>b.saved<b.amt).sort((a,c)=>a.due.localeCompare(c.due))[0],owed=owedNow();
 const last=[...db.money.map(x=>x.date),...db.pays.map(x=>x.date),...db.batches.flatMap(x=>x.log.map(l=>l.date))].filter(d=>d<day()).sort().pop();
 if(!b&&!owed&&!last)return '';
 return `<div class="note"><p><b>Welcome back</b></p>${owed?`<p>Owed to you: ${owed}</p>`:''}${b?`<p>Next bill: ${esc(b.name)}, ${money(b.cur,r2(b.amt-b.saved))} to go, ${b.due<day()?'was due':'due'} ${nice(b.due)}</p>`:''}${last?`<p class="m">On ${nice(last)} you kept ${list(sums([last])).map(([c,x])=>signed(c,x.kept)).join(', ')}.</p>`:''}</div>`}
function cashForm(kind,date){const isIn=kind==='made',type=isIn?'in':'out',names=unique(db.debts.filter(d=>d.dir==='in').map(d=>d.n)).map(x=>[x,x]);
 show((isIn?'Money in':'Money out')+(date?', '+nice(date):''),form('cash',date||'',field('amt','Amount','','decimal')+curSeg()+`<label>Date<input type="date" name="date" value="${esc(date||day())}"></label>`+field('rate','Currency units per US$1 (USD = 1)',load('cur','USD')==='USD'?1:(db.rate?.[load('cur','USD')]||db.exchangeRates?.[load('cur','USD')]||''),'decimal')
 +(isIn?'<input type="hidden" name="type" value="in">':`<div class="chips" aria-label="What happened">${[['out','Spent'],['lent','Lent money'],['free','Free or discount'],['unpaid','Not paid yet']].map(([v,t],i)=>`<label><input type="radio" name="type" value="${v}" ${i?'':'checked'}>${t}</label>`).join('')}</div>
 <div id="who" hidden>${field('who','Who?')}${chips('who',names)}</div>`)
 +(isIn?'':catSelect())+field('note','What for? (optional)')+chips('note',unique(db.money.filter(x=>x.type===type&&x.note).map(x=>x.note)).map(x=>[x,x])),'Save'),'[name=amt]')}
/* the phone's own calendar rings every day; a web page cannot do that by itself */
function remindForm(){show('Remind me every day',`<p class="m">This adds a daily reminder to your calendar. Tap Save there to finish.</p><div class="grid">${[17,19,20,21].map(h=>btn('cal',`${h-12}:00 pm`,h)).join('')}</div>`)}
const warnCards=()=>{const b=db.bills.filter(b=>b.saved<b.amt&&b.due>=day()&&diff(day(),b.due)<=30).sort((a,c)=>a.due.localeCompare(c.due))[0];
 return warnings().map(([k,t])=>`<div class="note"><p>${t}</p><p class="m">${b?`${esc(b.name)} is due on ${nice(b.due)}, so putting aside a little extra now would help. `:''}Keep a little back if you can.</p>${btn('wrong','That’s wrong',k,'small')}</div>`).join('')};
const msgCard=()=>db.msg?`<div class="note"><p>${esc(db.msg)}</p>${btn('ok','OK','','small')}</div>`:'';
const views={
Today(){const plans=['USD','ZiG','ZAR'].map(plan).filter(Boolean),o=open().filter(d=>d.due&&d.due<=day()),soon=db.bills.filter(b=>diff(day(),b.due)<=3),
 toCount=active().filter(b=>!b.log.some(l=>l.date===day())),old=(db.debts.length||db.batches.length||db.bills.length||db.money.length)&&Date.now()-load('backed',0)>6048e5;
 return verdict()+msgCard()+closeCards()+hanging()+takings()+restock()+(plans.map(sign).join('')||(db.bills.length?'':`<section class="sign"><p><b>Add a bill to see what to put aside each day.</b></p>${btn('new','Add a bill','bill')}</section>`))
 +entries()
 +(soon.length?'<h2>Bills to pay</h2>'+soon.map(billRow).join(''):'')
 +(toCount.length?'<h2>Count what’s left</h2>'+countForm(toCount):'')
 +(o.length?'<h2>Money due</h2>'+o.map(debtRow).join(''):'')
 +(old?`<h2>Keep your records safe</h2>${btn('backup','Back up now')}`:'')+warnCards()},
People(){const list=d=>open().filter(x=>x.dir===d),sum=l=>['USD','ZiG','ZAR'].map(c=>[c,r2(l.filter(x=>x.cur===c).reduce((s,x)=>s+left(x),0))]).filter(x=>x[1]).map(x=>money(...x)).join(', ');
 const part=(d,title,none,add)=>{const l=list(d);return `<h2>${title}${l.length?': '+sum(l):''}</h2>${l.map(debtRow).join('')||`<p class="m">${none}</p>`}<p>${btn('new',add,d)}</p>`};
 return part('in','Owed to you','Nobody owes you.','Someone owes me')+part('out','You owe','You owe nobody.','I owe someone')},
Bills(){const spare=Object.entries(db.spare).filter(x=>x[1]).map(([c,v])=>money(c,v)).join(', ');
 return (db.bills.map(billRow).join('')||'<p class="m">Add rent, school fees or a loan. The one at the top gets money first.</p>')+`<p>${btn('new','Add a bill','bill','go')}</p><h2>What you can spare</h2><p class="m">${spare?spare+' on a usual day.':'Tell the app what is left on a usual day, after food and transport, so it can warn you early.'}</p>${btn('spare',spare?'Change':'Set it now')}`},
Stock(){const a=active(),done=db.batches.filter(b=>b.end).reverse().slice(0,10);
 return msgCard()+takings()+(a.length?a.map(b=>{const sold=b.qty-b.left-gone(b),days=diff(b.start,day())+1,back=taken(b)>=b.cost;return `<p class="m"><b>${esc(b.name)}</b>: ${b.left} of ${b.qty} left. Taken ${money(b.cur,taken(b))}. ${back?'Your money is back.':money(b.cur,b.cost-taken(b))+' to get your money back.'}${sold&&b.log.length?` About ${(sold/days).toFixed(1)} a day.`:''} ${btn('stockmore','⋯ More',b.id,'small')}</p>`}).join('')+'<h2>How many are left?</h2>'+countForm(a):'<p class="m">Only for things you buy and sell by number.</p>')
 +`<p>${btn('new','Goods to sell','batch','go')}</p>`+(done.length?'<h2>Finished</h2>':'')+done.map(b=>`<div class="item"><div class="top"><b>${esc(b.name)}</b><span>${money(b.cur,taken(b)-b.cost)} profit</span></div><p class="m">Finished ${nice(b.end)} after ${diff(b.start,b.end)+1} days. Took ${money(b.cur,taken(b))}.</p><div class="acts">${btn('total','Fix money taken',b.id)}${btn('again','Buy again',b.id,'go')}</div></div>`).join('')},
Me(){return `<div class="grid">${btn('msg',sq('wa')+'WhatsApp a number')}${btn('backup',sq('share','s')+'Send a backup')}<label class="file">${sq('restore')}Restore backup<input type="file" id="file" accept=".json,.txt"></label>${btn('mode',sq('moon','s')+'Day or night')}${btn('remindme',sq('bill')+'Daily reminder')}</div>
 <h2>Your records</h2><p class="m">Records stay on this phone. Keep the backup file somewhere else, for example by sending it to yourself. It holds names and numbers, so share it with nobody else.</p>
 <h2>Feeling weighed down?</h2><p class="m">Money worries are heavy. The <a href="https://friendshipbenchzimbabwe.org/" target="_blank" rel="noopener">Friendship Bench</a> in Zimbabwe offers people someone to talk to.</p>`}};

function draw(){$('#title').textContent=tab==='Stock'?'Goods':tab;$('#app').innerHTML=views[tab]();document.querySelectorAll('nav [data-a=go]').forEach(b=>b.classList.toggle('on',b.dataset.id===tab));const stockNav=document.querySelector('nav [data-id=Stock]');if(stockNav)stockNav.hidden=!db.batches.length&&tab!=='Stock'}

/* ---------- bottom sheet ---------- */
function show(title,body,focus){sheet.innerHTML=`<div class="head"><h2>${title}</h2><button type="button" class="x" data-a="close" aria-label="Close">${ic('x')}</button></div>${body}`;if(!sheet.open)sheet.showModal();const el=focus&&sheet.querySelector(focus);if(el){el.focus();el.select?.()}}
const form=(kind,id,fields,label)=>`<form data-f="${kind}" data-id="${esc(id||'')}" novalidate>${fields}<p class="err" role="alert"></p><button class="go">${label}</button></form>`;
const field=(name,label,v='',mode='text',extra='')=>`<label class="${name==='amt'?'big':''}">${label}<input name="${name}" value="${esc(v)}" inputmode="${mode}" maxlength="60" autocomplete="off" enterkeyhint="next" ${extra}></label>`;
const curSeg=v=>`<div class="chips" role="radiogroup" aria-label="Currency">${['USD','ZiG','ZAR'].map(c=>`<label><input type="radio" name="cur" value="${c}" ${c===(v||load('cur','USD'))?'checked':''}>${c}</label>`).join('')}</div>`;
const chips=(name,list,on)=>list.length?`<div class="chips">${list.map(([label,v])=>`<button type="button" class="${v===on?'on':''}" data-fill="${name}" data-v="${esc(v)}">${esc(label)}</button>`).join('')}</div>`:'';
const unique=a=>[...new Set(a.slice().reverse())].slice(0,5);
function dates(kind,value){const n=new Date,plus=d=>iso(new Date(+n+d*864e5)),end=iso(new Date(n.getFullYear(),n.getMonth()+1,0,12)),first=iso(new Date(n.getFullYear(),n.getMonth()+1,1,12));
 const list=kind==='bill'?[['In a week',plus(7)],['Month end',end],['1st next month',first]]:[['No date',''],['Tomorrow',plus(1)],['In a week',plus(7)],['Month end',end]];
 return `<p class="m">${kind==='bill'?'Due':'Pay by'}</p>${chips('due',list,value)}<label>Or pick a date<input type="date" name="due" value="${esc(value)}"></label>`}

function billForm(id){const e=bill(id)||{};show(id?'Edit bill':'New bill',form('bill',id,field('amt','Amount',e.amt,'decimal')+curSeg(e.cur)+field('name','What is it for?',e.name)+chips('name',['Rent','School fees','Loan','Electricity'].map(x=>[x,x]),e.name)+dates('bill',e.due||'')+`<label class="check"><input type="checkbox" name="month" ${e.every==='month'?'checked':''}>Every month</label>`,'Save bill'),id?null:'[name=amt]')}
function debtForm(dir){show(dir==='in'?'Someone owes me':'I owe someone',form('debt',dir,field('amt','Amount','','decimal')+curSeg()+(dir==='in'?`<div class="chips">${[['work','For work or goods'],['lent','Money I lent']].map(([v,t],i)=>`<label><input type="radio" name="kind" value="${v}" ${i?'':'checked'}>${t}</label>`).join('')}</div>`:`<div class="chips">${[['supplier-stock','Supplier · stock purchase'],['supplier-expense','Supplier · operating cost'],['loan','Loan repayment']].map(([v,t],i)=>`<label><input type="radio" name="kind" value="${v}" ${i===0?'checked':''}>${t}</label>`).join('')}</div><p class="m">Choose stock purchase when the goods are already recorded in Goods. Choose operating cost for services or supplies that are not inventory.</p>`)+field('n','Name')+chips('n',unique(db.debts.filter(d=>d.dir===dir).map(d=>d.n)).map(x=>[x,x]))+`<label>Date recorded<input type="date" name="date" value="${esc(day())}"></label>`+field('rate','Currency units per US$1 (USD = 1)',load('cur','USD')==='USD'?1:(db.rate?.[load('cur','USD')]||db.exchangeRates?.[load('cur','USD')]||''),'decimal')+dates('debt','')+`<details><summary>Add a number or what it was for</summary>${field('p','Their number','','tel')}${field('note','What for','','text')}</details>`,'Save'),'[name=amt]')}
function batchForm(id){const e=batch(id)||{},past=unique(db.batches.map(b=>b.name));
 show('Goods to sell',form('batch','',field('name','What are you selling?',e.name)+(e.id?'':chips('name',past.map(x=>[x,x])))+field('qty','How many?',e.qty,'numeric')+field('cost','Total cost, with transport',e.cost,'decimal')+field('price','Selling price for one',e.price,'decimal')+curSeg(e.cur)+field('rate','Currency units per US$1 (USD = 1)',(e.cur||load('cur','USD'))==='USD'?1:(db.rate?.[e.cur||load('cur','USD')]||''),'decimal')+field('supplier','Supplier (optional)',e.supplier)+chips('supplier',unique(db.batches.map(b=>b.supplier).filter(Boolean)).map(x=>[x,x]))+(e.id?`<p class="m">Filled from last time: ${e.qty} units for ${money(e.cur,e.cost)}. Change anything that is different now.</p>`:''),'Save'),e.id?null:'[name=name]')}
function moneyForm(kind,id,title,cur,preset,chipList){show(title,form(kind,id,field('amt',`Amount (${cur})`,preset,'decimal')+chips('amt',chipList),'Save'),'[name=amt]')}
function gotForm(c){const others=['USD','ZiG','ZAR'].filter(x=>x!==c),rate=db.rate||{};
 show('What did you get?',form('got',c,field('amt',`${c} in your hand`,'','decimal')
 +`<details><summary>Some came in ${others.join(' or ')}</summary>${others.map(o=>field('x_'+o,o+' in your hand','','decimal')).join('')}${['ZiG','ZAR'].map(o=>field('r_'+o,`Today’s rate: ${o} for 1 USD`,rate[o]||'','decimal')).join('')}</details>`
 +`<details><summary>Someone took on credit</summary>${field('who','Their name')}${chips('who',unique(db.debts.filter(d=>d.dir==='in').map(d=>d.n)).map(x=>[x,x]))}${field('credit',`How much they owe (${c})`,'','decimal')}</details>`,'Save'),'[name=amt]')}
function saveGot(c,f,fail,done){const num=v=>v?amount(v):0,rate={...db.rate};let cash=num(f.amt);const credit=num(f.credit),who=(f.who||'').trim();
 for(const o of ['ZiG','ZAR']){const v=num(f['r_'+o]);if(v>0)rate[o]=v}
 for(const o of ['USD','ZiG','ZAR']){if(o===c)continue;const v=num(f['x_'+o]);if(!v)continue;const per=x=>x==='USD'?1:rate[x];if(!(v>0))return fail('Check the '+o+' amount.','x_'+o);if(!per(o)||!per(c))return fail('Type today’s rate.','r_'+(per(o)?c:o));cash+=v/per(o)*per(c)}
 if(!(cash>=0&&credit>=0))return fail('Check the amounts.','amt');
 if(f.amt===''&&!cash&&!credit)return fail('Type what you got. 0 is fine.','amt');
 if(credit&&!who)return fail('Who took on credit?','who');
 const rows=soldToday(c),list=rows.reduce((s,{b,l})=>s+l.sold*b.price,0);let rest=r2(cash);
 done(()=>{db.rate=rate;rows.forEach(({b,l},i)=>{const full=l.sold*b.price,share=i===rows.length-1?rest:r2(cash*full/list);rest=r2(rest-share);const adj=r2(share-full);b.adj=r2((b.adj||0)+adj-(l.adj||0));l.adj=adj;if(b.end===day())finish(b);else if(taken(b)<b.cost&&db.msg?.startsWith(b.name+': you’ve got'))delete db.msg});
  if(credit){const before=db.debts.filter(d=>d.n.toLowerCase()===who.toLowerCase()&&d.p).pop();db.debts.push({id:uid(),dir:'in',n:who,p:before?.p||'',cur:c,amt:credit,paid:0,date:day(),due:'',note:rows.map(x=>x.b.name).join(', '),batch:rows[0].b.id})}},credit?`Saved. ${who} owes you ${money(c,credit)}`:'Takings saved')}
function newThing(k){k==='made'||k==='out'?cashForm(k):k==='bill'?billForm():k==='batch'?batchForm():debtForm(k)}
function putAside(id,n){const b=bill(id);commit(()=>{const before=b.saved;b.saved=r2(b.saved+n);b.last=day();if(before<b.amt/2&&b.saved>=b.amt/2)cheer(`You got halfway to ${b.name}.`)},`${money(b.cur,n)} put aside for ${b.name}`)}
function payDebt(id,n){const d=debt(id);commit(()=>{d.paid=r2(d.paid+n);db.pays.push({id:uid(),date:day(),cur:d.cur,amt:n,dir:d.dir,kind:d.kind||'work',debt:d.id,unitsPerUSD:d.cur==='USD'?1:(d.unitsPerUSD||db.rate?.[d.cur]||db.exchangeRates?.[d.cur]||null)});const b=d.batch&&batch(d.batch);if(b)b.adj=r2((b.adj||0)+n);if(left(d)<=0)cheer(d.dir==='in'?`You collected ${money(d.cur,d.amt)} from ${d.n}.`:`You finished paying ${d.n} ${money(d.cur,d.amt)}.`)},`${money(d.cur,n)} recorded for ${d.n}`)}

/* ---------- actions ---------- */
const acts={
 closeday(d){commit(()=>db.closed[d]=1,'Day closed')},
 missing(d){cashForm('out',d===day()?'':d)},
 remindme:remindForm,
 cal(h){sheet.close();const url=location.href.split(/[?#]/)[0],t=`${day().replace(/-/g,'')}T${h}`,text='Pocket Toolkit: close your day';
  if(/iphone|ipad|ipod/i.test(navigator.userAgent)){const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Pocket Toolkit//EN','BEGIN:VEVENT','UID:close-day@pocket-toolkit',`DTSTAMP:${t}0000`,`DTSTART:${t}0000`,`DTEND:${t}1500`,'RRULE:FREQ=DAILY',`SUMMARY:${text}`,`URL:${url}`,'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY',`DESCRIPTION:${text}`,'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='close-your-day.ics';a.click()}
  else window.open('https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text,details:url,dates:`${t}0000/${t}1500`,recur:'RRULE:FREQ=DAILY'}),'_blank')},
 delm(id){commit(()=>db.money=db.money.filter(x=>x.id!==id),'Deleted')},
 go(t){tab=t;draw();scrollTo(0,0)},
 add(){show('What are you adding?',`<div class="grid">${btn('new',sq('in')+'Money in','made')}${btn('new',sq('out','s')+'Money out','out')}${btn('new',sq('people')+'Someone owes me','in')}${btn('new',sq('user','s')+'I owe someone','out')}${btn('new',sq('bill')+'A bill','bill')}${btn('new',sq('bag','s')+'Goods to sell','batch')}</div>`)},
 new:newThing,close(){sheet.close()},hide(){toast.hidden=true},
 undo(){if(!undo)return;db=JSON.parse(undo);undo=null;save('tk2',db);draw();say('Undone',false)},
 quick(id){const p=plan(bill(id).cur);if(p?.b?.id===id)putAside(id,p.step)},
 aside(id){const b=bill(id),rest=r2(Math.max(0,b.amt-b.saved)),p=plan(b.cur);moneyForm('aside',id,'Put aside for '+esc(b.name),b.cur,'',[...(p?.b?.id===id?[[money(b.cur,p.step),String(p.step)]]:[]),...(rest?[['All that’s left: '+money(b.cur,rest),String(rest)]]:[])])},
 paid(id){const b=bill(id);commit(()=>{db.pays.push({id:uid(),date:day(),cur:b.cur,amt:b.amt,dir:'out',kind:'bill'});cheer(`You paid ${b.name}, ${money(b.cur,b.amt)}.`);if(b.every!=='month'){db.bills=db.bills.filter(x=>x!==b);return}const[y,m]=b.due.split('-').map(Number),dd=b.dom||+b.due.slice(8),last=new Date(Date.UTC(y,m+1,0)).getUTCDate();b.dom=dd;b.due=new Date(Date.UTC(y,m,Math.min(dd,last))).toISOString().slice(0,10);b.saved=0;delete b.last})},
 billmore(id){const i=db.bills.findIndex(x=>x.id===id);show(esc(db.bills[i].name),`<div class="grid">${btn('change','Edit',id)}${i?btn('up','Move up',id):''}${btn('drop','Delete',id)}</div>`)},
 change(id){billForm(id)},
 up(id){sheet.close();commit(()=>{const i=db.bills.findIndex(x=>x.id===id);db.bills.splice(i-1,0,...db.bills.splice(i,1))},'Moved up')},
 drop(id){sheet.close();commit(()=>db.bills=db.bills.filter(x=>x.id!==id),'Bill deleted')},
 spare(){show('What can you spare?',form('spare','',`<p class="m">On a usual day, after food and transport.</p>`+field('amt','Amount a day','','decimal')+curSeg(),'Save'),'[name=amt]')},
 full(id){payDebt(id,left(debt(id)))},
 part(id){const d=debt(id);moneyForm('part',id,esc(d.n),d.cur,'',[['Half: '+money(d.cur,left(d)/2),String(r2(left(d)/2))]]);sheet.insertAdjacentHTML('beforeend',`<p>${(d.dir==='in'?btn('writeoff','They won’t pay: write it off',id)+' ':'')+btn('deldebt','Entered by mistake: delete',id)}</p>`)},
 writeoff(id){sheet.close();const d=debt(id),n=left(d);commit(()=>{if(d.kind==='lent')db.pays.push({id:uid(),date:day(),cur:d.cur,amt:n,dir:'in',kind:'lost'});d.real=d.paid;d.offDate=day();d.paid=d.amt;d.off=true},`${money(d.cur,n)} written off`)},
 deldebt(id){sheet.close();commit(()=>{const d=debt(id),b=d.batch&&batch(d.batch);if(b)b.adj=r2((b.adj||0)+left(d));db.debts=db.debts.filter(x=>x!==d);db.pays=db.pays.filter(p=>p.debt!==id)},'Record deleted')},
 nudge(id){const d=debt(id);wa(`Hi ${d.n}, just a reminder about the ${money(d.cur,left(d))}${d.note?' for '+d.note:''}. When can you pay? Thank you.`,d.p);commit(()=>d.asked=day(),'Reminder ready in WhatsApp')},
 off(){commit(()=>active().forEach(b=>{if(!b.log.some(l=>l.date===day()))b.log.push({date:day(),sold:0,off:true,span:1})}),'Marked: nothing sold today')},
 delb(id){sheet.close();commit(()=>db.batches=db.batches.filter(x=>x.id!==id),'Deleted')},
 again(id){batchForm(id)},
 stockmore(id){show(esc(batch(id).name),`<p class="m">Deleting removes these goods and its counts.</p>${btn('delb','Delete these goods',id)}`)},
 got(c){gotForm(c)},
 total(id){const b=batch(id);moneyForm('total',id,'Money really taken',b.cur,r2(taken(b)),[])},
 wrong(k){commit(()=>db.hidden[k]=day(),'Warning hidden')},
 ok(){delete db.msg;save('tk2',db);draw()},

 msg(){show('WhatsApp without saving',form('msg','',field('p','Number','','tel')+field('t','Message (optional)'),'Open WhatsApp'),'[name=p]')},

 mode(){const d=!document.documentElement.hasAttribute('data-d');theme(d);save('dark',d)},

 async backup(){const name='toolkit-backup-'+day()+'.txt',file=new File([JSON.stringify(db)],name,{type:'text/plain'}),done=t=>{save('backed',Date.now());draw();say(t,false)};
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return done('Backup shared.')}catch(e){if(e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();done('Backup file saved. Send it to yourself.')}};

document.addEventListener('click',e=>{if(e.target===sheet)return sheet.close();
 const f=e.target.closest('[data-fill]');if(f){const input=f.closest('form').elements[f.dataset.fill];input.value=f.dataset.v;draft[input.name]=input.value;
  f.parentElement.querySelectorAll('[data-fill]').forEach(x=>x.classList.toggle('on',x===f));
  /* picking a past item fills in last time's numbers */
  if(input.form.dataset.f==='batch'&&input.name==='name'){const b=db.batches.filter(x=>x.name===f.dataset.v).pop();if(b){for(const k of ['qty','cost','price'])input.form.elements[k].value=b[k];input.form.elements.cur.value=b.cur}}
  return}
 const b=e.target.closest('[data-a]');if(b)acts[b.dataset.a](b.dataset.id)});

document.addEventListener('submit',e=>{if(e.target.method==='dialog')return;e.preventDefault();const el=e.target;if(el.dataset.v16||el.dataset.g)return;const f=Object.fromEntries(new FormData(el)),k=el.dataset.f,id=el.dataset.id;
 const fail=(t,name)=>{el.querySelector('.err').textContent=t;const x=el.elements[name];if(x){x.closest('details')?.setAttribute('open','');x.focus()}};
 const done=(fn,label,go)=>{sheet.close();if(go)tab=go;commit(fn,label)};
 if(f.cur)save('cur',f.cur);
 if(k==='count'){const rows=[];for(const b of active()){const v=(f['l_'+b.id]??'').trim();if(v==='')continue;const n=+v,g=+f['g_'+b.id]||0;if(!Number.isInteger(n)||!Number.isInteger(g)||n<0||g<0||n+g>b.left)return fail('Check the numbers for '+b.name+'. There were '+b.left+'.','l_'+b.id);rows.push([b,n,g])}
  if(!rows.length)return fail('Type how many are left.');
  rows.forEach(([b])=>{delete draft['l_'+b.id];delete draft['g_'+b.id]});
  commit(()=>rows.forEach(([b,n,g])=>{const sold=b.left-n-g,was=taken(b)>=b.cost;let l=b.log.find(x=>x.date===day()&&!x.s);
   if(l){l.sold+=sold;l.gone=(l.gone||0)+g;if(sold)l.off=false}else{const p=b.log.filter(x=>!x.s).pop();b.log.push({date:day(),sold,gone:g,span:p?diff(p.date,day()):diff(b.start,day())+1})}
   b.left=n;if(!n)finish(b);else if(!was&&taken(b)>=b.cost)db.msg=`${b.name}: you’ve got your money back. What you sell now is profit.`}),'Count saved');return}
 const p=f.p?phone(f.p):'';if((f.p||k==='msg')&&!p)return fail('Check the number.','p');
 if(k==='msg'){sheet.close();return wa(f.t,p)}
 if(k==='batch'){const q=Math.floor(amount(f.qty)),cost=amount(f.cost),price=amount(f.price);
  if(!f.name.trim())return fail('Type what you are selling.','name');if(!(q>0))return fail('How many did you buy?','qty');if(!(cost>=0)||f.cost==='')return fail('Type the total cost.','cost');if(!(price>0))return fail('Type the selling price.','price');const rate=f.cur==='USD'?1:(amount(f.rate)||db.rate?.[f.cur]||db.exchangeRates?.[f.cur]||null);if(f.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this stock purchase.','rate');
  return done(()=>db.batches.push({id:uid(),name:f.name.trim(),cur:f.cur,qty:q,cost,price,supplier:(f.supplier||'').trim(),start:day(),left:q,log:[],end:'',unitsPerUSD:rate}),'Goods added','Stock')}
 if(k==='got')return saveGot(id,f,fail,done);
 const n=amount(f.amt);
 if(k==='cash'){const t=f.type,date=f.date||id||day(),who=(f.who||'').trim(),note=(f.note||'').trim(),rate=f.cur==='USD'?1:(amount(f.rate)||db.rate?.[f.cur]||db.exchangeRates?.[f.cur]||null);if(!(n>0))return fail('Enter an amount above 0.','amt');
  if(f.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this transaction.','rate');
  if((t==='lent'||t==='unpaid')&&!who)return fail('Who is it?','who');
  return done(()=>{delete db.closed[date];if(t==='lent'||t==='unpaid'){const p=db.debts.filter(d=>d.n.toLowerCase()===who.toLowerCase()&&d.p).pop();db.debts.push({id:uid(),dir:'in',kind:t==='lent'?'lent':'work',date,n:who,p:p?.p||'',cur:f.cur,amt:n,paid:0,due:'',note,unitsPerUSD:rate})}
   else db.money.push({id:uid(),date,type:t,cur:f.cur,amt:n,note,cat:f.cat,unitsPerUSD:rate});if(f.cur!=='USD')db.rate={...(db.rate||{}),[f.cur]:rate}},`${money(f.cur,n)} saved`)}
 if(k==='spare'){if(!(n>=0)||f.amt==='')return fail('Type an amount.','amt');return done(()=>db.spare[f.cur]=n,'Saved')}
 if(k==='total'){if(!(n>=0)||f.amt==='')return fail('Type an amount.','amt');return done(()=>batch(id).total=n,'Money taken updated')}
 if(!(n>0))return fail('Enter an amount above 0.','amt');
 if(k==='aside'){sheet.close();return putAside(id,n)}
 if(k==='part'){if(n>left(debt(id)))return fail('Enter an amount up to '+left(debt(id))+'.','amt');sheet.close();return payDebt(id,n)}
 if(k==='bill'){if(!f.name.trim())return fail('What is the bill for?','name');if(!f.due)return fail('Choose when it is due.','due');
  const old=bill(id),item={id:id||uid(),name:f.name.trim(),amt:n,cur:f.cur,due:f.due,every:f.month?'month':'once',saved:old&&old.cur===f.cur?old.saved:0,unitsPerUSD:f.cur==='USD'?1:(db.rate?.[f.cur]||db.exchangeRates?.[f.cur]||null)};
  if(old){if(old.last)item.last=old.last;if(old.dom&&old.due===f.due)item.dom=old.dom}
  return done(()=>{const i=db.bills.findIndex(x=>x.id===item.id);i<0?db.bills.push(item):db.bills[i]=item},'Bill saved',id?tab:'Bills')}
 if(k==='debt'){if(!f.n.trim())return fail('Type their name.','n');const rate=f.cur==='USD'?1:(amount(f.rate)||db.rate?.[f.cur]||db.exchangeRates?.[f.cur]||null);if(f.cur!=='USD'&&!(rate>0))return fail('Enter the exchange rate used for this balance.','rate');
  const before=db.debts.filter(d=>d.n.toLowerCase()===f.n.trim().toLowerCase()&&d.p).pop();
  return done(()=>{db.debts.push({id:uid(),dir:id,kind:f.kind||(id==='out'?'supplier-expense':'work'),date:f.date||day(),n:f.n.trim(),p:p||before?.p||'',cur:f.cur,amt:n,paid:0,due:f.due,note:f.note.trim(),unitsPerUSD:rate});if(f.cur!=='USD')db.rate={...(db.rate||{}),[f.cur]:rate}},'Saved','People')}
});

/* Enter moves to the next box instead of saving half a form */
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.target.enterKeyHint!=='next')return;
 const all=[...e.target.form.querySelectorAll('input:not([type=radio]):not([type=checkbox]):not([type=date])')].filter(x=>!x.closest('details:not([open])')),next=all[all.indexOf(e.target)+1];
 if(next&&!next.value){e.preventDefault();next.focus()}});
document.addEventListener('input',e=>{const x=e.target;if(/^[lg]_/.test(x.name))draft[x.name]=x.value;
 if(x.name==='type'&&sheet.querySelector('#who'))sheet.querySelector('#who').hidden=!['lent','unpaid'].includes(x.value);
 if(x.name==='due')x.form.querySelectorAll('[data-fill=due]').forEach(b=>b.classList.toggle('on',b.dataset.v===x.value))});
document.addEventListener('change',async e=>{if(e.target.name==='cur'&&e.target.form&&['cash','debt','batch'].includes(e.target.form.dataset.f)){const rate=e.target.form.elements.rate;if(rate)rate.value=e.target.value==='USD'?'1':(db.rate?.[e.target.value]||db.exchangeRates?.[e.target.value]||'')}if(e.target.id!=='file')return;
 try{const d=await readBackup(await e.target.files[0].text());if(![d.debts,d.products,d.sales].every(Array.isArray))throw 0;if(confirm(`Replace the records on this phone with this backup? It holds ${(d.money||[]).length+d.debts.length+(d.bills||[]).length+(d.batches||[]).length} records.`))commit(()=>{db=d;fix();['money','debts','bills','pays'].forEach(k=>db[k].forEach(x=>old.add(x)))},'Backup restored')}catch{say('Could not open that backup. Check the file and password.',false)}});
/* a new day must show a new amount */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!sheet.open)draw()});
const theme=d=>document.documentElement.toggleAttribute('data-d',d);
theme(load('dark',matchMedia('(prefers-color-scheme: dark)').matches));
draw();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
