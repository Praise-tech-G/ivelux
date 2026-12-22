/* masked entry for PINs and passwords */
function ask(label){return new Promise(y=>{const d=document.createElement('dialog');d.id='ask';d.innerHTML=`<form method="dialog"><label>${label}<input type="password" autocomplete="off"></label><button class="go" value="ok">OK</button><button value="no">Cancel</button></form>`;d.oncancel=e=>e.preventDefault();d.onclose=()=>{d.remove();y(d.returnValue==='ok'?d.querySelector('input').value:null)};document.body.append(d);d.showModal()})}
/* 17: backups carry a date and a checksum */
const digest=async s=>b64(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const pack=async()=>{const data=JSON.stringify(db);return JSON.stringify({app:'ivelux',made:day(),sum:await digest(data),data})};
const valid=d=>d&&['debts','products','sales'].every(k=>Array.isArray(d[k]))&&['money','bills','batches','pays'].every(k=>!d[k]||Array.isArray(d[k]))&&['money','debts','bills','pays'].every(k=>(d[k]||[]).every(x=>x&&Number.isFinite(x.amt)));
const open0=window.readBackup;window.readBackup=async text=>{let d=await open0(text);if(d.app==='ivelux'){if(await digest(d.data)!==d.sum)throw Error('damaged');d=JSON.parse(d.data)}if(!valid(d))throw Error('not a backup');return d};
acts.backup=async()=>{const name=`ivelux-backup-${day()}.txt`,file=new File([await pack()],name,{type:'text/plain'}),ok=t=>{save('backed',Date.now());draw();say(t,false)};
 if(!confirm('This copy is not encrypted. It holds names and numbers. Continue?'))return;
 if(navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file]});return ok('Backup shared.')}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();ok('Backup file saved.')};
/* separate personal and business lists */
const scoped=f=>()=>{const{debts,bills}=db;db.debts=debts.filter(mine);db.bills=bills.filter(mine);try{return f()}finally{db.debts=debts;db.bills=bills}};
for(const k of ['Today','People','Bills'])views[k]=scoped(views[k]);
/* design: greeting, three tiles, committed money, backup reminder */
const top0=verdict;verdict=()=>{const all=list(sums(null)),t=sums([day()]),c=load('cur','USD'),x=t[c]||{made:0,spent:0},cash=all.find(a=>a[0]===c)?.[1].cash||0,h=new Date().getHours();
 const held=r2(db.bills.filter(b=>b.cur===c&&mine(b)).reduce((s,b)=>s+b.saved,0)+(view()==='p'?(db.goals||[]).filter(g=>g.cur===c).reduce((s,g)=>s+g.saved,0):0)),at0=load('backed',0);
 return `<h2 class="hello">Good ${h<12?'morning':h<17?'afternoon':'evening'}!</h2><p class="m">${new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</p><div class="tiles">${[[signed(c,cash),'Cash'],[money(c,x.made),'In today'],[money(c,x.spent),'Out today']].map(([v,l])=>`<div><b>${v}</b>${l}</div>`).join('')}</div>`+top0()+(held?`<p class="m">Set aside: ${money(c,held)}. Free to use: ${signed(c,r2(cash-held))}.</p>`:'')+((db.money.length||db.batches.length)&&Date.now()-at0>6048e5?`<div class="note"><p>${at0?'Last backup '+nice(iso(new Date(at0))):'No backup yet'}.</p>${btn('backup','Back up now','','small')}</div>`:'')};
const me0=views.Me;views.Me=()=>{const t=load('backed',0);return me0()+`<p class="m">Last backup: ${t?nice(iso(new Date(t))):'never'}.</p>`};
acts.add=()=>show('What do you want to add?',`<div class="grid one">${[['new','made','in','Money in'],['new','out','out','Money out'],...(db.mode==='personal'?[]:[['sale','','bag','Sale'],['new','batch','bag','Stock']]),['new','in','people','Customer credit'],['new','out','user','I owe someone'],['new','bill','bill','Bill']].map(([a,id,i,l])=>btn(a,sq(i)+l,id)).join('')}</div>`);
const s=document.getElementById('splash');s?.remove();draw();unlock();
