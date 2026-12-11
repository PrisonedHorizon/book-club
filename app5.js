// ---------- notifications: bell, activity list, chat @mentions ----------
S.seenAt=null;S.notifPrev=0;
const BELL='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
const N_ICON={people:'people',key:'key',chat:'chat',quill:'quill',book:'book',gift:'gift',glasses:'glasses',cal:'cal'};
function openTo(c,tab){openClub(c.id);S.tab=tab}
function firstName(id){return((names[id]||'').trim().split(/\s+/)[0]||'')}
function mentionRe(){const f=firstName(me);if(!f)return null;return new RegExp('@'+f.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![a-z])','i')}
function notifItems(){const out=[],cut=Date.now()-30*MS_DAY;
const add=(id,at,text,go,icon)=>{if(at&&at>cut)out.push({id,at,text,go,icon})};
for(const c of S.clubs){if(myStatus(c)!=='member')continue;const mem=S.members[c.id]||[];
for(const m of mem){if(m.id===me)continue;
if(m.status==='pending'&&isHost(c))add('jr'+c.id+m.id,m.at,nm(m.id)+' asked to join '+c.name,()=>openTo(c,'club'),'people');
else if(m.status==='member')add('jn'+c.id+m.id,m.at,nm(m.id)+' joined '+c.name,()=>openTo(c,'club'),'people')}
const mine=mem.find(m=>m.id===me);if(c.join==='approve'&&!isHost(c)&&mine)add('in'+c.id,mine.at,'You’re in! '+nm(c.hostId)+' let you into '+c.name,()=>openTo(c,'club'),'key')}
const c=club();
if(c&&myStatus(c)==='member'){const re=mentionRe();
if(re)for(const m of S.chat)if(m.by!==me&&re.test(m.text||''))add('mn'+m.id,m.at,nm(m.by)+' mentioned you in '+c.name+': “'+String(m.text).slice(0,90)+'”',()=>{openTo(c,'talk');S.talk='chat'},'chat');
for(const p of S.prompts)if(p.by!==me)add('pr'+p.id,p.at,'New prompt in '+c.name+': '+String(p.text).slice(0,90),()=>{openTo(c,'talk');S.talk='prompts'},'quill')}
for(const f of S.friends)for(const b of S.shelves[f.id]||[]){const verb={reading:'started',read:'finished',want:'wants to read'}[b.status];
if(verb)add('fb'+f.id+b.id+b.status,b.at,nm(f.id)+' '+verb+' '+b.title+(b.status==='read'&&b.rating?' ('+'★'.repeat(b.rating)+')':''),()=>{S.tab='friends';S.viewFriend=f.id},'book')}
for(const s of S.inbox)add('sh'+s.id,s.at,nm(s.from)+' shared '+s.title+' with you',()=>{S.tab='friends';S.viewFriend=null},'gift');
for(const l of S.loansIn)if(l.status==='asked')add('la'+l.id,l.at,nm(l.borrower)+' would like to borrow '+l.title,()=>{S.tab='shelves';S.shelfView=''},'glasses');
return out.sort((a,b)=>b.at-a.at).slice(0,60)}
function unreadCount(){if(S.seenAt==null)return 0;return notifItems().filter(n=>n.at>S.seenAt).length}
function ago(t){const s=Math.max(0,(Date.now()-t)/1000);if(s<60)return'just now';if(s<3600)return Math.floor(s/60)+' min ago';if(s<86400)return Math.floor(s/3600)+' h ago';const d=Math.floor(s/86400);return d===1?'yesterday':d+' days ago'}
function watchSeen(){if(!db||!me||subs.notifseen)return;sub('notifseen',db.doc('people/'+me+'/meta/notif'),s=>{const d=s.exists?s.data():null;if(d&&d.seenAt){S.seenAt=d.seenAt}else{S.seenAt=Date.now();db.doc('people/'+me+'/meta/notif').set({seenAt:S.seenAt}).catch(()=>{})}})}
function openNotifs(){S.notifPrev=S.seenAt||0;S.tab='notifs';const now=Date.now();S.seenAt=now;save(()=>db.doc('people/'+me+'/meta/notif').set({seenAt:now}));render();scrollTo(0,0)}
function vNotifs(){const list=notifItems();
return el('div',{class:'stack'},el('div',{class:'row between'},el('h1',{text:'Notifications'}),el('button',{class:'link',on:{click:()=>{S.tab=localStorage.getItem('bc-tab')||'club';render()}}},'Done')),
!list.length?el('div',{class:'card empty'},el('h2',{text:'All quiet'}),el('p',{text:'Mentions, new members, friends’ books and borrow requests will show up here.'})):'',
...list.map(n=>{const fresh=n.at>S.notifPrev;return el('button',{class:'pick',style:`min-height:64px;${fresh?'background:var(--goldsoft)':''}`,on:{click:()=>{n.go();render();scrollTo(0,0)}}},
pinEl('n'+n.id,N_ICON[n.icon]||'book',true,fresh?PIN_C.clay:PIN_C.plum,36),
el('div',{style:'flex:1;display:flex;flex-direction:column;gap:2px'},el('span',{style:'font-weight:'+(fresh?'600':'500'),text:n.text}),el('span',{class:'muted small',text:ago(n.at)})),
fresh?el('span',{'aria-label':'New',style:'width:10px;height:10px;border-radius:5px;background:var(--clay);flex:none'}):'')}),
el('p',{class:'muted small',style:'margin:0',text:'Tip: type @ and a first name in club chat to mention someone.'}))}
function bellRow(){const n=unreadCount();
const b=el('button',{class:'ghost','aria-label':n?n+' new notifications':'Notifications',style:'position:relative;width:44px;padding:0;border-radius:22px;display:grid;place-items:center',on:{click:openNotifs}});b.innerHTML=BELL;
if(n)b.append(el('span',{style:'position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--clay);color:#fff;font-size:12px;font-weight:700;display:grid;place-items:center;line-height:1',text:n>9?'9+':String(n)}));
return el('div',{class:'row',style:'justify-content:flex-end;margin:-8px 0 -6px'},b)}
function updateBadges(){const n=unreadCount();document.title=(n?'('+n+') ':'')+'Book Club';try{if(navigator.setAppBadge){n?navigator.setAppBadge(n).catch(()=>{}):navigator.clearAppBadge().catch(()=>{})}}catch(e){}}
const _render0=render;
render=function(){watchSeen();
if(S.tab==='notifs'&&S.profile&&!S.editing){for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-current','false');app.replaceChildren(vNotifs());updateBadges();return}
_render0();if(S.profile&&!S.editing&&S.profileLoaded&&!app.querySelector('[role=dialog]'))app.prepend(bellRow());updateBadges()};
const _vTalk0=vTalk;
vTalk=function(){const out=_vTalk0();const c=club();if(S.talk!=='chat'||!c)return out;const box=out.querySelector('#ch-text');if(!box)return out;
const others=(S.members[c.id]||[]).filter(m=>m.status==='member'&&m.id!==me&&firstName(m.id));
if(others.length)box.parentNode.after(el('div',{class:'row',style:'gap:6px'},el('span',{class:'muted small',text:'Mention:'}),...others.map(m=>el('button',{class:'ghost',style:'min-height:34px;font-size:13px;padding:0 10px',on:{click:()=>{const t=document.getElementById('ch-text');const v=(t.value&&!/\s$/.test(t.value)?t.value+' ':t.value)+'@'+firstName(m.id)+' ';t.value=v;drafts['ch-text']=v;t.focus()}}},'@'+firstName(m.id)))));
return out};
// ---------- Goodreads import help (phone-friendly) ----------
const GR_URL='https://www.goodreads.com/review/import';
const _vShelves0=vShelves;
vShelves=function(){const out=_vShelves0();const h=[...out.querySelectorAll('h2')].find(x=>x.textContent==='Import from Goodreads');if(!h)return out;const card=h.parentNode,p=h.nextSibling;
const step=(n,t)=>el('div',{class:'row',style:'flex-wrap:nowrap;align-items:flex-start;gap:10px'},el('span',{style:'flex:none;width:24px;height:24px;border-radius:12px;background:var(--goldsoft);color:var(--clay);font-weight:700;font-size:13px;display:grid;place-items:center',text:String(n)}),el('span',{class:'small',text:t}));
const copy=el('button',{class:'link',style:'align-self:flex-start;padding:0;min-height:32px;font-size:13px',on:{click:async e=>{try{await navigator.clipboard.writeText(GR_URL);e.currentTarget.textContent='Link copied. Paste it into Safari.'}catch(err){e.currentTarget.textContent=GR_URL}}}},'Goodreads app opened instead? Copy the link');
const help=el('div',{class:'stack',style:'gap:10px'},
el('p',{class:'muted small',style:'margin:0',text:'The Goodreads app can’t export, but their website can, even on your phone. Takes about 2 minutes.'}),
el('a',{class:'btn',href:GR_URL,target:'_blank',rel:'noopener',style:'display:flex;align-items:center;justify-content:center;text-decoration:none;background:var(--tint);color:var(--plum)'},'1. Open the Goodreads export page'),copy,
step(2,'Sign in if it asks, then tap Export Library near the top.'),
step(3,'Wait a minute. When a link that says “Your export from” and today’s date appears, tap it and choose Download. (No link yet? Refresh the page.)'),
step(4,'Come back here, tap Choose Goodreads file, then Browse → Downloads → goodreads_library_export.csv.'));
if(p&&p.tagName==='P')p.replaceWith(help);else h.after(help);return out};
// ---------- sturdier prompt answers: read the box at tap time, show progress and real errors ----------
const _vTalk1=vTalk;
vTalk=function(){const out=_vTalk1();const c=club();if(S.talk!=='prompts'||!c)return out;
for(const ta of out.querySelectorAll('textarea[id^="an-"]')){const qid=ta.id.slice(3),card=ta.closest('.card');if(!card)continue;
const btn=[...card.querySelectorAll('button')].find(b=>b.textContent==='Share answer'||b.textContent==='Update');if(!btn)continue;
const nb=btn.cloneNode(true);btn.replaceWith(nb);
nb.addEventListener('click',async()=>{const t=document.getElementById(ta.id);const v=String((t&&t.value)||drafts[ta.id]||'').trim();if(!v){if(t)t.focus();return}
nb.disabled=true;nb.textContent='Saving…';
try{await db.doc('clubs/'+c.id+'/prompts/'+qid+'/answers/'+me).set({text:v,at:Date.now(),pct:progOf(me,c)});clr(ta.id);S.error='';S.toast='Answer shared'}
catch(e){S.error='That answer didn’t save ('+((e&&e.message)||'unknown error')+'). Try again.'}render()})}
return out};
// ---------- Vote: browse your Want to read shelf and suggest in one tap ----------
const _vVote0=vVote;
vVote=function(){const out=_vVote0();const c=club();if(!c||myStatus(c)!=='member')return out;
const h=[...out.querySelectorAll('h2')].find(x=>x.textContent==='Find a book to suggest');if(!h)return out;
const want=(S.shelves[me]||[]).filter(b=>b.status==='want').sort((a,b)=>(b.at||0)-(a.at||0));
const picked=new Set(S.picks.map(p=>norm(p.title)));
const card=el('div',{class:'card'},el('div',{class:'row between'},el('h2',{text:'From your Want to read'}),el('span',{class:'muted small',text:want.length+(want.length===1?' book':' books')})));
if(!want.length)card.append(el('p',{class:'muted small',style:'margin:0',text:'Books on your Want to read shelf show up here, ready to suggest. Add some on the Shelves tab or import from Goodreads.'}),el('button',{class:'ghost',on:{click:()=>{S.tab='shelves';S.shelf='want';S.shelfView='';render();scrollTo(0,0)}}},'Go to my shelves'));
else card.append(el('p',{class:'muted small',style:'margin:0',text:'Swipe to browse, then tap Suggest.'}),el('div',{style:'display:flex;gap:12px;overflow-x:auto;padding-bottom:6px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch'},...want.map(b=>{const isIn=picked.has(norm(b.title));
return el('div',{style:'flex:none;width:96px;display:flex;flex-direction:column;gap:6px;scroll-snap-align:start'},cover(b.title,b.author||'',96,144,13),
el('span',{class:'small',style:'font-weight:600;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden',text:b.title}),
isIn?el('span',{class:'chip',style:'align-self:flex-start',text:'In the vote'}):el('button',{class:'ghost',style:'min-height:34px;font-size:13px;padding:0 8px',on:{click:e=>{e.currentTarget.disabled=true;e.currentTarget.textContent='Adding…';save(()=>db.doc('clubs/'+c.id+'/picks/'+rid()).set({title:b.title,author:b.author||'',by:me,at:Date.now()}))}}},'+ Suggest'))})));
h.parentNode.before(card);return out};
// ---------- update check: tell people when a new version is out ----------
S.updateReady=false;
async function checkUpdate(){try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});const j=await r.json();if(window.BC_VERSION&&j.v&&j.v!==window.BC_VERSION&&!S.updateReady){S.updateReady=true;render()}}catch(e){}}
setInterval(checkUpdate,3*60*1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});
const _render1=render;
render=function(){_render1();if(S.updateReady)app.prepend(el('div',{class:'card',role:'status',style:'background:var(--plum);color:var(--onplum);flex-direction:row;align-items:center;justify-content:space-between;gap:12px'},el('span',{style:'font-weight:600',text:'A new version of Book Club is ready.'}),el('button',{style:'background:var(--gold);color:#2A1729;flex:none',on:{click:()=>location.reload()}},'Update now')))};
