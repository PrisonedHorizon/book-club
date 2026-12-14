// ---------- Dec 14 additions: "now reading" notice, host tools, vote deadline, phone alerts ----------
const _notifItems0=notifItems;
notifItems=function(){const out=_notifItems0(),cut=Date.now()-30*MS_DAY;
for(const k of S.clubs){if(myStatus(k)==='member'&&k.book&&k.book.title&&k.book.started&&k.book.started>cut)out.push({id:'bk'+k.id+k.book.started,at:k.book.started,text:k.name+' is now reading '+k.book.title,go:()=>openTo(k,'club'),icon:'book'})}
return out.sort((a,b)=>b.at-a.at).slice(0,60)};
// ---------- host tools: club settings + remove members ----------
const _vClub0=vClub;
vClub=function(){const out=_vClub0();const c=club();if(!c||myStatus(c)!=='member'||!isHost(c))return out;
const F=S.cform&&S.cform.id===c.id?S.cform:(S.cform={id:c.id,access:c.access||'area',radius:c.radius||5,join:c.join||'open',meet:c.meet||'person',tags:[...(c.tags||[])]});
const seg=(key,opts)=>el('div',{class:'seg',style:`grid-template-columns:repeat(${opts.length},minmax(0,1fr))`},...opts.map(([v,l])=>el('button',{'aria-pressed':String(F[key]===v),on:{click:()=>{F[key]=v;render()}}},l)));
const nameI=el('input',{id:'cs-name',value:c.name||''}),areaI=el('input',{id:'cs-area',value:c.area||''});
const mem=(S.members[c.id]||[]).filter(m=>m.status==='member'&&m.id!==me);
const rm=id=>{if(S.rmConfirm!==id){S.rmConfirm=id;render();return}S.rmConfirm=null;save(()=>db.doc('clubs/'+c.id+'/members/'+id).delete())};
out.append(el('details',{class:'card'},el('summary',{style:'cursor:pointer;font-weight:600;color:var(--plum)',text:'Club settings (host)'}),el('div',{class:'stack',style:'margin-top:10px'},
el('label',{for:'cs-name'},'Club name',nameI),el('label',{for:'cs-area'},'Home area',areaI),
el('span',{class:'kick',text:'Who can find and join it?'}),seg('access',[['area','Neighbours only'],['anyone','Open to anyone']]),F.access==='area'?rangeInput(F):'',
el('span',{class:'kick',text:'How do people get in?'}),seg('join',[['open','Join instantly'],['approve','Host approves']]),
el('span',{class:'kick',text:'How will you meet?'}),seg('meet',[['person','In person'],['online','Online only']]),
el('span',{class:'kick',text:'Vibe'}),tagPicker(F.tags,t=>{F.tags=F.tags.includes(t)?F.tags.filter(x=>x!==t):[...F.tags,t];render()},VIBES),
el('button',{on:{click:()=>{const n=document.getElementById('cs-name').value.trim(),a=document.getElementById('cs-area').value.trim();if(!n)return;clr('cs-name','cs-area');S.cform=null;save(async()=>{await db.doc('clubs/'+c.id).update({name:n,area:a||c.area,access:F.access,radius:F.radius,join:F.join,meet:F.meet,tags:F.tags});S.toast='Club settings saved'})}}},'Save settings'),
mem.length?el('span',{class:'kick',text:'Members'}):'',
...mem.map(m=>el('div',{class:'row between',style:'flex-wrap:nowrap'},el('div',{class:'row',style:'flex-wrap:nowrap'},avatar(m.id),el('span',{text:nm(m.id)})),el('button',{class:S.rmConfirm===m.id?'':'ghost',style:'min-height:38px;font-size:13px',on:{click:()=>rm(m.id)}},S.rmConfirm===m.id?'Tap again to remove':'Remove')))
)));return out};

// ---------- vote deadline ----------
function fmtWhen(t){return new Date(t).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}
function untilText(t){const ms=t-Date.now();if(ms<=0)return'closing now';const h=ms/36e5;if(h<1)return'in '+Math.max(1,Math.round(ms/6e4))+' min';if(h<24)return'in '+Math.round(h)+' h';const d=Math.floor(h/24);return'in '+d+(d===1?' day':' days')}
function at8pm(daysAhead){const d=new Date();d.setDate(d.getDate()+daysAhead);d.setHours(20,0,0,0);return d.getTime()}
const _vVote1=vVote;
vVote=function(){const out=_vVote1();const c=club();if(!c||myStatus(c)!=='member')return out;const ends=c.voteEnds?+c.voteEnds:0;
const box=el('div',{class:'card',style:ends?'background:var(--goldsoft);box-shadow:none':''});
if(ends)box.append(el('div',{style:'font-weight:600',text:Date.now()<ends?'Voting closes '+fmtWhen(ends)+' ('+untilText(ends)+')':'Voting has closed. Picking the winner…'}),el('div',{class:'muted small',text:'The book with the most votes becomes the club’s next read automatically.'}));
else box.append(el('div',{style:'font-weight:600',text:'No closing time yet'}),el('div',{class:'muted small',text:isHost(c)?'Set one and the top book is picked automatically.':'The host can set when voting closes.'}));
if(isHost(c)){const pad=n=>String(n).padStart(2,'0');const dv=ends?(()=>{const d=new Date(ends);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())})():'';
const inp=el('input',{id:'vd-when',type:'datetime-local',value:dv});const set=t=>{clr('vd-when');save(async()=>{await db.doc('clubs/'+c.id).update({voteEnds:t});S.toast='Voting closes '+fmtWhen(t)})};
box.append(el('details',{},el('summary',{class:'small',style:'cursor:pointer;font-weight:600;color:var(--plum)',text:ends?'Change closing time':'Set closing time'}),el('div',{class:'stack',style:'margin-top:10px;gap:8px'},
el('div',{class:'row',style:'gap:6px'},...[['Tomorrow 8 pm',1],['In 3 days',3],['In a week',7]].map(([l,d])=>el('button',{class:'ghost',style:'min-height:38px;font-size:13px',on:{click:()=>set(at8pm(d))}},l))),
el('label',{for:'vd-when'},'Or pick a time',inp),el('div',{class:'row'},el('button',{on:{click:()=>{const v=document.getElementById('vd-when').value;if(!v)return;const t=new Date(v).getTime();if(!(t>Date.now()))return;set(t)}}},'Save'),ends?el('button',{class:'link',on:{click:()=>save(async()=>{const d={...c};delete d.id;delete d.voteEnds;await db.doc('clubs/'+c.id).set(d)})}},'Remove closing time'):''))))}
const head=out.firstElementChild;if(head)head.after(box);else out.prepend(box);return out};
setInterval(()=>{if(S.tab==='vote'&&!document.hidden&&!document.activeElement?.matches?.('input,textarea'))render()},60000);

// ---------- phone alerts (Web Push) ----------
const VAPID_PUBLIC='BKP62UP9c4Ba7ui_gFKAd57OJT4Cou1uF8uoejCTyCB1xjTaMq-3Syq8r_dpQrjulFneGAdLSUt69kOg8CRcgH8';
const isIOS=/iPhone|iPad|iPod/.test(navigator.userAgent),isStandalone=!!(navigator.standalone||matchMedia('(display-mode: standalone)').matches);
const pushSupported='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
S.push={state:'checking'};
function b64u(s){const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))}
let swReg=null;
async function pushInit(){if(!pushSupported){S.push={state:isIOS&&!isStandalone?'needs-home':'unsupported'};return}
try{swReg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;const sub=await swReg.pushManager.getSubscription();
S.push={state:Notification.permission==='denied'?'blocked':sub?'on':'off'};if(sub&&me)savePushSub(sub).catch(()=>{})}catch(e){S.push={state:'unsupported'}}render()}
async function savePushSub(sub){const j=sub.toJSON();const{error}=await window.sbClient.from('push_subs').upsert({endpoint:j.endpoint,user_id:me,sub:j,updated_at:new Date().toISOString()});if(error)throw error}
async function pushOn(){try{S.push={state:'working'};render();const perm=await Notification.requestPermission();if(perm!=='granted'){S.push={state:perm==='denied'?'blocked':'off'};render();return}
const reg=swReg||await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID_PUBLIC)});
await savePushSub(sub);S.push={state:'on'};S.toast='Phone alerts are on'}catch(e){S.push={state:'off',err:(e&&e.message)||'Something went wrong'}}render()}
async function pushOff(){try{const reg=swReg||await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();if(sub){await window.sbClient.from('push_subs').delete().eq('endpoint',sub.endpoint);await sub.unsubscribe()}S.push={state:'off'};S.toast='Phone alerts are off'}catch(e){}render()}
function alertsCard(compact){const st=S.push.state;const card=el('div',{class:'card'},el('h2',{text:'Phone alerts'}));
const note=t=>el('p',{class:'muted small',style:'margin:0',text:t});
if(st==='on')card.append(note('On for this phone. You’ll get an alert for chat, mentions, new prompts, the next book, meetups, join requests, shared books and borrow requests.'),el('button',{class:'link',style:'align-self:flex-start;padding:0',on:{click:pushOff}},'Turn off on this phone'));
else if(st==='needs-home')card.append(note('On iPhone, alerts only work when Book Club is on your home screen:'),
el('div',{class:'small',text:'1. In Safari, tap the Share button (square with an arrow).'}),el('div',{class:'small',text:'2. Tap “Add to Home Screen”, then Add.'}),el('div',{class:'small',text:'3. Open Book Club from your home screen and turn alerts on here.'}),
note('Opened this from a text? Tap the compass or “Open in Safari” first.'));
else if(st==='blocked')card.append(note('Alerts are blocked for this app. On iPhone: Settings → Notifications → Book Club → Allow Notifications. Then come back here.'));
else if(st==='unsupported')card.append(note('This browser can’t show phone alerts. On iPhone, add Book Club to your home screen from Safari and open it from there.'));
else if(st==='checking'||st==='working')card.append(note('Checking…'));
else card.append(note('Get a buzz when someone mentions you, the club picks a book, or a meetup is planned.'),el('button',{on:{click:pushOn}},'Turn on phone alerts'),S.push.err?note('That didn’t work: '+S.push.err):'');
return card}
const _vNotifs0=vNotifs;
vNotifs=function(){const out=_vNotifs0();const head=out.firstElementChild;if(head)head.after(alertsCard());return out};
const _vClub1=vClub;
vClub=function(){const out=_vClub1();const st=S.push.state;let dismissed=false;try{dismissed=localStorage.getItem('bc-alerts-nudge')==='1'}catch(e){}
if(!dismissed&&(st==='off'||st==='needs-home')&&out.firstElementChild&&club()&&myStatus(club())==='member'){const c=alertsCard();c.append(el('button',{class:'link',style:'align-self:flex-start;padding:0',on:{click:()=>{try{localStorage.setItem('bc-alerts-nudge','1')}catch(e){}render()}}},'Not now'));out.firstElementChild.after(c)}return out};
// open the right screen from an alert
function goTo(go){if(!go)return;const c=club()||S.clubs.find(x=>myStatus(x)==='member');if(c&&!S.clubId)openClub(c.id);
if(go==='chat'){S.tab='talk';S.talk='chat'}else if(go==='prompts'){S.tab='talk';S.talk='prompts'}else if(['club','vote','friends','shelves','find'].includes(go)){S.tab=go;if(go==='shelves')S.shelfView=''}render();scrollTo(0,0)}
const goParam=new URLSearchParams(location.search).get('go');
if(goParam){const t=setInterval(()=>{if(S.profileLoaded&&S.clubsLoaded){clearInterval(t);goTo(goParam);try{history.replaceState(null,'',location.pathname)}catch(e){}}},200);setTimeout(()=>clearInterval(t),15000)}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='go'){try{goTo(new URL(e.data.url).searchParams.get('go'))}catch(x){}}});
(function waitMe(){if(me){pushInit();return}setTimeout(waitMe,300)})();
