const shift=(d,i)=>iso(new Date(+at(d)-i*864e5)),part=(l,dates)=>{if(!dates)return 1;const n=l.span>1?l.span:1;let k=0;for(let i=0;i<n;i++)if(dates.includes(shift(l.date,i)))k++;return k/n};
const LOGO='<img src="icon-192.png" alt="" width="28" height="28">ivelu<em>x</em>';
let side=db.mode==='business'?'b':'p';
const view=()=>db.mode==='both'?side:db.mode==='business'?'b':'p';
const sc=x=>x.scope||(x.batch||x.kind==='work'?'b':'p'),mine=x=>db.mode!=='both'||sc(x)===side;
const keep=()=>{save('tk2',db);draw()};
/* one calculation for both views; transfers are never income or spending */
sums=function(dates){const out={},at=c=>out[c]??={made:0,spent:0,lost:0,lent:0,back:0,free:0,move:0,n:0},has=d=>dates===null||dates.includes(d),v=view();
 db.money.filter(x=>has(x.date)).forEach(x=>{if(x.type==='move'){if(db.mode==='both'){at(x.cur).move+=x.to===v?x.amt:-x.amt;at(x.cur).n++}}else if(mine(x)){const t=at(x.cur);t.n++;t[x.type==='in'?'made':x.type==='free'?'free':'spent']+=x.amt}});
 if(db.mode!=='both'||v==='b'){
  db.batches.forEach(b=>{if(has(b.start)){at(b.cur).spent+=b.cost;at(b.cur).n++}b.log.forEach(l=>{const f=part(l,dates);if(f&&(l.sold||l.adj)&&!l.saleId){at(b.cur).made+=f*((l.sold||0)*b.price+(l.adj||0));at(b.cur).n++}})});
  // Linked V17 retail sales contribute only cash collected to the daily cash view.
  // Their full sale value is calculated separately by the business profit engine.
  (db.sales||[]).filter(s=>s.paid!==undefined&&has(s.date)&&sc(s)==='b').forEach(s=>{at(s.cur).made+=Number(s.paid)||0;at(s.cur).n++});
  // Agent top-ups are internal working-capital transfers. Only customer collections
  // affect cash-in; face value and commission are handled by the business engine.
  (db.agentEvents||[]).filter(e=>e.type==='sale'&&has(e.date)).forEach(e=>{at(e.cur).made+=Number(e.received)||0;at(e.cur).n++});
  // Include actual transport-worker receipts/costs and sale refunds, not their employer's
  // collections or paired float transfers.
  (db.v16AccountEvents||[]).filter(e=>has(e.date)&&['shift-earnings','shift-payment','shift-expense','retail-sale-refund'].includes(e.type)).forEach(e=>{const t=at(e.cur);t.n++;if(e.dir==='in')t.made+=Number(e.amount)||0;else t.spent+=Number(e.amount)||0});
 }
 db.debts.filter(d=>d.kind==='lent'&&has(d.date)&&mine(d)).forEach(d=>{at(d.cur).lent+=d.amt;at(d.cur).n++});
 db.pays.filter(p=>has(p.date)&&mine(p)).forEach(p=>{const t=at(p.cur);t.n++;t[p.kind==='lost'?'lost':p.dir==='out'?'spent':p.kind==='lent'?'back':'made']+=p.amt});
 for(const t of Object.values(out)){t.kept=r2(t.made-t.spent-t.lost);t.cash=r2(t.made+t.back-t.spent-t.lent+t.move)}return out};
const base=commit;commit=(fn,label)=>base(()=>{fn();const v=view();for(const k of ['money','debts','bills','pays'])db[k].forEach(x=>{if(!x.scope&&!old.has(x))x.scope=k==='pays'&&x.debt?sc(debt(x.debt)||x):v})},label);
let old=new WeakSet;const mark=()=>{old=new WeakSet;['money','debts','bills','pays'].forEach(k=>db[k].forEach(x=>old.add(x)))};
document.addEventListener('click',mark,true);document.addEventListener('submit',mark,true);
const rows=entries;entries=()=>{const all=db.money;db.money=all.filter(x=>x.type!=='move'&&mine(x));const h=rows();db.money=all;return h};
function brief(){const out=[],v=view(),add=(k,t)=>db.hidden[k+day()]||out.push([k,t]),days=(a,n)=>[...Array(n)].map((_,i)=>ago(a+i));
 const late=db.bills.filter(b=>b.saved<b.amt&&mine(b)).sort((a,b)=>a.due.localeCompare(b.due))[0];
 if(late&&diff(day(),late.due)<=7)add('bill',`${esc(late.name)} ${late.due<day()?'was due':'is due'} ${nice(late.due)}. You still need ${money(late.cur,late.amt-late.saved)}.`);
 const owe=open().filter(d=>d.dir==='in'&&mine(d));CUR.forEach(c=>{const l=owe.filter(d=>d.cur===c),n=new Set(l.map(d=>d.n.toLowerCase())).size;if(n)add('owe'+c,`You have ${money(c,l.reduce((s,d)=>s+left(d),0))} outstanding from ${n} ${n>1?'people':'person'}.`)});
 if(v==='b')active().forEach(b=>{const p=db.batches.filter(x=>x.end&&x.name.toLowerCase()===b.name.toLowerCase()).pop(),n=diff(b.start,day())+1,sold=b.qty-b.left-gone(b);if(p&&n>1&&sold/n>(p.qty-gone(p))/(diff(p.start,p.end)+1))add('fast'+b.id,`${esc(b.name)} is selling faster than your previous batch.`);else if(b.left<=b.qty*.2)add('low'+b.id,`${esc(b.name)} is low: ${b.left} left.`)});
 const first=[...db.money,...db.pays].map(x=>x.date).sort()[0];
 if(first&&diff(first,day())>=34){const now=sums(days(0,7)),before=sums(days(7,28));for(const c in now)if(before[c]?.spent&&now[c].spent>before[c].spent/4*1.2)add('spend'+c,`Spending this week (${money(c,now[c].spent)}) is above your recent weekly average (${money(c,before[c].spent/4)}).`)}
 return out.slice(0,3)}
verdict=function(){const all=list(sums(null)),t=list(sums([day()])),b=view()==='b',items=brief();
 const q=(a,id,l)=>btn(a,`${ic(a==='move'?'share':id==='made'?'in':id==='batch'?'bag':id==='in'?'people':'out')}<span>${l}</span>`,id);
 return `${db.mode==='both'?`<button class="pill" data-a="side">${b?'Business':'Personal'} mode ▾</button>`:''}
 <section class="sign"><p>${b?'Business cash':'Available balance'}</p>${all.length?all.map(([c,x])=>`<p class="num">${signed(c,x.cash)}</p>`).join(''):'<p class="num">USD 0.00</p>'}<p class="m">From what you have recorded. ${t.map(([c,x])=>`Today: in ${money(c,x.made)}, out ${money(c,x.spent)}.`).join(' ')}</p></section>
 <h2>${b?'Business brief':'Today’s brief'}</h2>${items.map(([k,x])=>`<div class="item brief"><p>${x}</p>${btn('dismiss','✕',k,'small')}</div>`).join('')||'<p class="m">Nothing needs attention from what is recorded. More entries give a fuller brief.</p>'}
 <h2>Quick actions</h2><div class="quick">${b?q('new','made','Add sale')+q('new','batch','Add purchase')+q('new','in','Add customer'):q('new','made','Add income')+q('new','out','Add expense')+q('new','bill','Add bill')}</div>${db.mode==='both'?`<p>${btn('move','Move money to '+(b?'personal':'business'))}</p>`:''}`};
/* stock counting belongs to the business side only */
const today=views.Today;views.Today=()=>{const all=db.batches;if(db.mode==='personal'||db.mode==='both'&&side==='p'){const v=verdict()+msgCard()+db.bills.filter(x=>mine(x)&&diff(day(),x.due)<=3).map(billRow).join('')+entries();return v}db.batches=all;return today()};
/* privacy, lock, encrypted backup */
const enc=new TextEncoder,b64=u=>{let s='';for(const c of new Uint8Array(u))s+=String.fromCharCode(c);return btoa(s)},un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const km=p=>crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveKey','deriveBits']),kd=salt=>({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'});
const key=async(p,s)=>crypto.subtle.deriveKey(kd(s),await km(p),{name:'AES-GCM',length:256},false,['encrypt','decrypt']),pinHash=async(p,s)=>b64(await crypto.subtle.deriveBits(kd(s),await km(p),256));
window.readBackup=async text=>{const f=JSON.parse(text);if(f.app!=='ivelux-enc')return f;const p=await ask('Backup password');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(f.iv)},await key(p,un(f.salt)),un(f.data))))};
let locking=false;async function unlock(){
 const l=load('lock',null);if(!l||locking||!window.ask&&typeof ask!=='function')return;
 locking=true;document.body.classList.add('locked');let attempts=0,p;
 while(true){
  p=await ask('Enter your PIN');
  if(p!==null&&await pinHash(p,un(l.s))===l.h)break;
  attempts++;
  if(attempts>=3&&confirm('Forgot your PIN? You can remove the screen lock without deleting your financial records. The PIN is only a screen lock, not encryption, so anyone with access to this device can use this recovery option. Reset the lock?')){
   localStorage.removeItem('lock');
   break;
  }
 }
 document.body.classList.remove('locked');document.body.style.visibility='';locking=false;
 if(!load('lock',null))say('Screen lock reset. Your financial records were kept on this device.',false);
}
Object.assign(acts,{
 side(){side=side==='p'?'b':'p';draw()},dismiss(k){db.hidden[k+day()]=1;keep()},
 setmode(m){db.mode=m;side=m==='business'?'b':'p';sheet.close();keep()},
 move(){const n=amount(prompt('Amount to move')||'');if(n>0)commit(()=>db.money.push({id:uid(),date:day(),type:'move',to:side==='p'?'b':'p',cur:load('cur','USD'),amt:n,note:'Transfer'}),'Money moved')},
 async lock(){if(load('lock',null)){await unlock();localStorage.removeItem('lock');return say('App lock off',false)}const p=await ask('New PIN, at least 4 digits');if(!/^\d{4,}$/.test(p||''))return;if(await ask('Type it again')!==p)return say('PINs did not match',false);const s=crypto.getRandomValues(new Uint8Array(16));save('lock',{s:b64(s),h:await pinHash(p,s)});say('App lock on. It locks the screen; it does not encrypt.',false)},
 async secure(){const p=await ask('Backup password, 8 or more characters. If you lose it, the backup cannot be opened.');if(!p||p.length<8)return say('Password too short. No backup made.',false);if(await ask('Type it again')!==p)return say('Passwords did not match',false);
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(p,salt),enc.encode(JSON.stringify(db)));
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'ivelux-enc',salt:b64(salt),iv:b64(iv),data:b64(data)})]));a.download=`ivelux-encrypted-${day()}.txt`;a.click();save('backed',Date.now());say('Encrypted backup saved',false)},
 async wipe(){if(prompt('This deletes all records on this phone. Type DELETE')!=='DELETE')return;['tk2','ious','products','lock','backed'].forEach(k=>localStorage.removeItem(k));if(IDB){IDB.close();await res(indexedDB.deleteDatabase('ivelux'))}location.reload()},
 privacy(){show('Your privacy','<p>Records are stored in this browser on this phone. There is no account, server database or tracking. The website only delivers the app files.</p><p>Data leaves only when you share a backup or open WhatsApp or a calendar. Records on the phone and ordinary backups are not encrypted.</p><p>Clearing browser data deletes your records, so keep a backup.</p>')}});
const modes=()=>`<div class="grid one">${[['personal','Personal','Income, expenses, bills and savings'],['business','Business / Hustle','Stock, sales, customers and credit'],['both','Both','Personal and business kept separate']].map(([v,t,d])=>btn('setmode',`<span><b>${t}</b><br><small>${d}</small></span>`,v,db.mode===v?'on':'')).join('')}</div>`;
const me=views.Me;views.Me=()=>`<h2>How you use ivelux</h2>${modes()}<h2>Privacy and safety</h2><div class="grid">${btn('privacy','Your privacy')}${btn('lock',load('lock',null)?'Turn app lock off':'Turn app lock on')}${btn('secure','Encrypted backup')}${btn('wipe','Delete all records')}</div>`+me();
const d0=draw;draw=()=>{d0();if(tab==='Today')$('#title').innerHTML=LOGO};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&load('lock',null))document.body.style.visibility='hidden';else if(!document.hidden)unlock()});
draw();if(load('lock',null)){unlock().then(()=>{if(!db.mode)show('How will you use ivelux?',modes())}).catch(()=>say('Could not open the screen lock. Your records remain saved.',false))}else if(!db.mode)show('How will you use ivelux?',modes());
