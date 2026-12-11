const COVERS=['#E9A23B','#2F6B5E','#B4572E','#7A4B8C','#3E5C8A','#9A6A12','#C98B9A'];
const AV=['#B4572E','#2F6B5E','#7A4B8C','#3E5C8A','#9A6A12','#5A7A2E'];
const app=document.getElementById('app'),nav=document.getElementById('nav');
let db=null,user=null,me=null,names={},sample=null;
const S={rsvps:[],revealed:{},checkins:[],checkinCounts:{},history:[],sharesOut:[],loansIn:[],loansOut:[],quotes:[],aiPrompts:null,pform:null,mform:null,editing:false,shelfView:'',pinSel:null,inbox:[],sharing:null,viewFriend:null,toast:'',friends:[],spots:[],spotLikes:[],search:{},imp:'',tab:'club',talk:'prompts',shelf:'reading',profile:null,profileLoaded:false,clubs:[],clubsLoaded:false,members:{},clubId:null,picks:[],votes:[],prompts:[],answers:{},chat:[],shared:[],myNotes:[],shelves:{},creating:false,error:''};
try{S.clubId=localStorage.getItem('bc-club');S.tab=localStorage.getItem('bc-tab')||'club'}catch(e){}
const subs={},drafts={};
document.addEventListener('input',e=>{const t=e.target;if(t&&t.id&&t.type!=='file')drafts[t.id]=t.value});
const clr=(...ids)=>{for(const i of ids)delete drafts[i]};
function sub(key,q,fn){if(subs[key])return;subs[key]=q.onSnapshot(s=>{fn(s);render()},e=>{S.error='Could not load some data. Check your connection.';render()})}
function unsub(prefix){for(const k of Object.keys(subs))if(k.startsWith(prefix)){try{subs[k]()}catch(e){}delete subs[k]}}
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
const docs=s=>s.docs.map(d=>({id:d.id,...d.data()}));
const hash=t=>{let h=0;for(const c of String(t))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
const coverColor=t=>COVERS[hash(t)%COVERS.length];
const nm=id=>id===me?'You':(names[id]||'Someone');
const initials=id=>{const n=id===me?(names[id]||'You'):(names[id]||'?');return n.split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase()};
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function el(tag,attrs,...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs||{})){if(v==null||v===false)continue;if(k==='on')for(const[ev,f]of Object.entries(v))e.addEventListener(ev,f);else if(k==='style')e.style.cssText=v;else if(k==='text')e.textContent=v;else e.setAttribute(k,v===true?'':v)}for(const c of kids.flat())if(c!=null&&c!==false)e.append(c.nodeType?c:document.createTextNode(String(c)));return e}
async function loadNames(ids){const need=[...new Set(ids)].filter(i=>i&&!(i in names));if(!need.length||!user)return;try{const ps=await user.profiles(need);for(const i of need)names[i]=(ps&&ps[i]&&ps[i].name)||'';render()}catch(e){}}
async function save(fn){try{await fn()}catch(e){S.error='That didn’t save. Check your connection and try again.';render()}}
const club=()=>S.clubs.find(c=>c.id===S.clubId)||null;
const myStatus=c=>{const m=(S.members[c.id]||[]).find(x=>x.id===me);return m?m.status:null};
const isHost=c=>c&&c.hostId===me;
const coverCache=(()=>{try{return JSON.parse(localStorage.getItem('bc-covers')||'{}')||{}}catch(e){return{}}})(),coverQ=[];let coverBusy=0,coverRender=null;
function saveCovers(){try{localStorage.setItem('bc-covers',JSON.stringify(coverCache))}catch(e){}clearTimeout(coverRender);coverRender=setTimeout(render,250)}
function pumpCovers(){while(coverBusy<2&&coverQ.length){const[k,t,a]=coverQ.shift();coverBusy++;
fetch('https://openlibrary.org/search.json?title='+encodeURIComponent(t)+(a?'&author='+encodeURIComponent(a):'')+'&limit=1&fields=cover_i').then(r=>r.json()).then(j=>{const d=(j.docs||[])[0];coverCache[k]=d&&d.cover_i?'https://covers.openlibrary.org/b/id/'+d.cover_i+'-M.jpg':''}).catch(()=>{coverCache[k]=''}).finally(()=>{coverBusy--;saveCovers();pumpCovers()})}}
function coverUrl(t,a){const k=norm(t);if(!k)return'';if(k in coverCache)return coverCache[k];if(!coverQ.some(x=>x[0]===k)){coverQ.push([k,t,a||'']);pumpCovers()}return''}
function cover(title,author,w,h,fs){const u=coverUrl(title,author);return el('div',{class:'cover',style:`width:${w}px;height:${h}px;background:${coverColor(title)};font-size:${fs}px`},el('span',{text:title}),el('span',{style:'font-family:Inter;font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:.05em',text:author||''}),u?el('img',{src:u,alt:'',loading:'lazy',style:'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit',on:{error:e=>e.target.remove()}}):'')}
function avatar(id,i){return el('div',{class:'av',style:`background:${AV[hash(id)%AV.length]}`,title:nm(id),text:initials(id)})}

async function boot(){
const timer=0;
db=await claude.use('db');user=await claude.use('user');clearTimeout(timer);
if(!db||!user){app.replaceChildren(el('div',{class:'card'},el('h2',{text:'Sign in to use the book club'}),el('p',{class:'muted',text:'Refresh the page and sign in again.'})));return}
me=await user.id();loadNames([me]);
sub('profile',db.doc('people/'+me),s=>{S.profile=s.exists?s.data():null;S.profileLoaded=true});
sub('clubs',db.collection('clubs'),s=>{S.clubs=docs(s);S.clubsLoaded=true;for(const c of S.clubs){sub('mem:'+c.id,db.collection('clubs/'+c.id+'/members'),m=>{S.members[c.id]=docs(m);loadNames(S.members[c.id].map(x=>x.id))})}loadNames(S.clubs.map(c=>c.hostId))});
sub('mybooks',db.collection('people/'+me+'/books'),s=>{S.shelves[me]=docs(s)});
sub('mynotes',db.collection('data/users/'+me),s=>{S.myNotes=docs(s)});
sub('friends',db.collection('people/'+me+'/friends'),s=>{S.friends=docs(s);loadNames(S.friends.map(f=>f.id));for(const f of S.friends)sub('fshelf:'+f.id,db.collection('people/'+f.id+'/books'),b=>{S.shelves[f.id]=docs(b)})});
sub('mycheckins',db.collection('people/'+me+'/checkins'),s=>{S.checkins=docs(s);S.checkinCounts[me]=S.checkins.length});
sub('sharesout',db.collection('shares').where('from','==',me),s=>{S.sharesOut=docs(s).filter(x=>x.from===me)});
sub('loansin',db.collection('loans').where('owner','==',me),s=>{S.loansIn=docs(s).filter(x=>x.owner===me);loadNames(S.loansIn.map(x=>x.borrower))});
sub('loansout',db.collection('loans').where('borrower','==',me),s=>{S.loansOut=docs(s).filter(x=>x.borrower===me);loadNames(S.loansOut.map(x=>x.owner))});
applyPrefs();
sub('inbox',db.collection('shares').where('to','==',me),s=>{S.inbox=docs(s).filter(x=>x.to===me);loadNames(S.inbox.map(x=>x.from))});
nav.hidden=false;render()}

function openClub(id){if(S.clubId!==id){unsub('c:');S.answers={};S.rsvps=[];S.history=[];S.quotes=[];S.aiPrompts=null;S.picks=[];S.votes=[];S.prompts=[];S.chat=[];S.shared=[]}S.clubId=id;try{localStorage.setItem('bc-club',id)}catch(e){}}
function clubSubs(c){if(!c||myStatus(c)!=='member')return;const p='clubs/'+c.id;
sub('c:picks',db.collection(p+'/picks'),s=>{S.picks=docs(s)});
sub('c:votes',db.collection(p+'/votes'),s=>{S.votes=docs(s)});
sub('c:prompts',db.collection(p+'/prompts'),s=>{S.prompts=docs(s).sort((a,b)=>b.at-a.at);for(const q of S.prompts)sub('c:ans:'+q.id,db.collection(p+'/prompts/'+q.id+'/answers'),a=>{S.answers[q.id]=docs(a);loadNames(S.answers[q.id].map(x=>x.id))})});
sub('c:rsvps',db.collection(p+'/rsvps'),s=>{S.rsvps=docs(s)});
sub('c:history',db.collection(p+'/history'),s=>{S.history=docs(s).sort((a,b)=>(a.closedAt||0)-(b.closedAt||0))});
sub('c:quotes',db.collection(p+'/quotes'),s=>{S.quotes=docs(s).sort((a,b)=>b.at-a.at);loadNames(S.quotes.map(x=>x.by))});
sub('c:spots',db.collection(p+'/spots'),s=>{S.spots=docs(s);loadNames(S.spots.map(x=>x.by))});
sub('c:spotlikes',db.collection(p+'/spotlikes'),s=>{S.spotLikes=docs(s)});
sub('c:chat',db.collection(p+'/chat'),s=>{S.chat=docs(s).sort((a,b)=>a.at-b.at).slice(-80);loadNames(S.chat.map(m=>m.by))});
sub('c:notes',db.collection(p+'/notes'),s=>{S.shared=docs(s).sort((a,b)=>b.at-a.at);loadNames(S.shared.map(n=>n.by))});
for(const m of(S.members[c.id]||[]))if(m.status==='member'&&m.id!==me)sub('c:ck:'+m.id,db.collection('people/'+m.id+'/checkins'),s=>{S.checkinCounts[m.id]=s.docs.length});
for(const m of(S.members[c.id]||[]))if(m.status==='member'&&m.id!==me)sub('c:shelf:'+m.id,db.collection('people/'+m.id+'/books'),s=>{S.shelves[m.id]=docs(s)})}

function render(){
const openD=new Set([...app.querySelectorAll('details[open]>summary')].map(x=>x.textContent));
const f=document.activeElement,fid=f&&f.id,fval=f&&'value'in f?f.value:null,sel=f&&f.selectionStart;
for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-current',b.dataset.tab===S.tab?'page':'false');
let view;
if(!S.profileLoaded)view=el('p',{class:'muted',text:'Loading…'});
else if(!S.profile||S.editing)view=onboard();
else{const c=club();if(c)clubSubs(c);view=({friends:vFriends,club:vClub,find:vFind,talk:vTalk,vote:vVote,shelves:vShelves}[S.tab]||vClub)()}
app.replaceChildren(S.error?el('p',{class:'chip gold',role:'alert',text:S.error}):'',S.toast?el('p',{class:'chip gold',role:'status',text:S.toast}):'',view,S.profile&&!S.editing?unlockOverlay():'');if(S.toast){const t=S.toast;setTimeout(()=>{if(S.toast===t){S.toast='';render()}},3000)}
for(const n of app.querySelectorAll('input[id],textarea[id]'))if(n.id in drafts)n.value=drafts[n.id];
for(const d of app.querySelectorAll('details'))if(d.firstChild&&openD.has(d.firstChild.textContent))d.open=true;
if(fid){const n=document.getElementById(fid);if(n){if(fval!=null&&'value'in n)n.value=fval;n.focus();try{if(sel!=null)n.setSelectionRange(sel,sel)}catch(e){}}}}
nav.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.tab=b.dataset.tab;S.creating=false;try{localStorage.setItem('bc-tab',S.tab)}catch(e){}render();scrollTo(0,0)});

function needClub(msg){return el('div',{class:'stack'},el('h1',{text:msg}),el('p',{class:'muted',text:'Join a club near you, or start one with friends.'}),el('button',{on:{click:()=>{S.tab='find';render()}}},'Find a club'))}

function vClub(){const c=club();if(!c||myStatus(c)!=='member')return needClub(c&&myStatus(c)==='pending'?'Waiting for the host to let you in':'No club yet');
const mem=(S.members[c.id]||[]);const members=mem.filter(m=>m.status==='member'),pending=mem.filter(m=>m.status==='pending');
const host=isHost(c),book=c.book;
const out=el('div',{class:'stack'},
el('div',{class:'row between'},el('div',{},el('div',{class:'kick',text:c.area}),el('h1',{text:c.name})),host?el('span',{class:'chip gold',text:'You host'}):''),
book&&book.title?el('div',{class:'hero'},cover(book.title,book.author,96,144,16),el('div',{class:'stack',style:'gap:6px'},el('span',{class:'kick',style:'color:var(--gold)',text:'Reading now'}),el('h2',{text:book.title}),el('span',{class:'small',text:(book.author||'')+(book.format?' · '+book.format:'')}),extLinks(book))):
el('div',{class:'card'},el('h2',{text:'No book picked yet'}),el('p',{class:'muted',text:'Add picks and vote in the Vote tab.'}),el('button',{class:'ghost',on:{click:()=>{S.tab='vote';render()}}},'Go to the vote')),
clubProgress(c),pacePlan(c),meetupCard(c,host),spotsCard(c,host),lendingShelf(c),wrapped(c));
if(host&&pending.length)out.append(el('div',{class:'card'},el('h2',{text:'Waiting to join'}),...pending.map(m=>el('div',{class:'row between'},el('div',{class:'row'},avatar(m.id),el('span',{text:nm(m.id)})),el('div',{class:'row'},el('button',{class:'ghost',on:{click:()=>save(()=>db.doc('clubs/'+c.id+'/members/'+m.id).delete())}},'Decline'),el('button',{on:{click:()=>save(()=>db.doc('clubs/'+c.id+'/members/'+m.id).set({status:'member',at:Date.now()}))}},'Let in'))))));
out.append(el('div',{class:'stack'},el('div',{class:'row between'},el('h2',{text:'Members'}),el('span',{class:'muted',text:members.length+(members.length===1?' reader':' readers')})),
...members.map(m=>{const r=(S.shelves[m.id]||[]).find(b=>b.status==='reading');return el('div',{class:'row'},avatar(m.id),el('div',{},el('div',{style:'font-weight:600',text:nm(m.id)+(m.id===c.hostId?' · host':'')}),r?el('div',{class:'stack',style:'gap:3px'},el('span',{class:'muted small',text:'Reading '+r.title}),progBar(r.progress)):el('div',{class:'muted small',text:'Nothing on the go'})))})),
el('div',{class:'row'},el('button',{class:'link',on:{click:()=>{if(confirmLeave(c))save(()=>db.doc('clubs/'+c.id+'/members/'+me).delete())}}},'Leave this club')));
return out}
function confirmLeave(c){return !isHost(c)||(S.members[c.id]||[]).length<=1}

function vFind(){if(S.creating)return vCreate();
const area=norm(S.profile.area);
const vis=S.clubs.filter(c=>c.access==='anyone'||norm(c.area).split(' ').some(w=>w.length>3&&area.includes(w))||myStatus(c));
vis.sort((a,b)=>(myStatus(b)?1:0)-(myStatus(a)?1:0)||matchScore(b)-matchScore(a)||((S.members[b.id]||[]).length-(S.members[a.id]||[]).length));
return el('div',{class:'stack'},
el('div',{class:'row between'},el('div',{},el('div',{class:'kick',text:'Near '+S.profile.area}),el('h1',{text:'Find a club'})),el('button',{on:{click:()=>{S.creating=true;render()}}},'Start a club')),
el('button',{class:'link',style:'align-self:flex-start',on:{click:()=>{S.editing=true;render()}}},'Edit my profile and display'),
S.clubsLoaded&&!vis.length?el('div',{class:'card empty'},el('h2',{text:'No clubs near you yet'}),el('p',{text:'Be the first. Start one and invite friends and neighbours.'})):'',
...vis.map(c=>{const st=myStatus(c),n=(S.members[c.id]||[]).filter(m=>m.status==='member').length;
const btn=st==='member'?el('button',{class:'ghost',on:{click:()=>{openClub(c.id);S.tab='club';render()}}},'Open'):st==='pending'?el('button',{class:'ghost',disabled:true},'Requested'):el('button',{on:{click:()=>save(async()=>{await db.doc('clubs/'+c.id+'/members/'+me).set({status:c.join==='approve'?'pending':'member',at:Date.now()});openClub(c.id)})}},c.join==='approve'?'Ask to join':'Join');
return el('div',{class:'card'},el('div',{class:'row between',style:'flex-wrap:nowrap;align-items:flex-start'},el('div',{},el('h2',{text:c.name}),el('div',{class:'muted small',text:c.area+' · '+n+(n===1?' member':' members')})),btn),
c.book&&c.book.title?el('div',{class:'small',text:'Now reading: '+c.book.title}):'',
el('div',{class:'row',style:'gap:6px'},el('span',{class:c.meet==='person'?'chip gold':'chip',text:c.meet==='person'?'Meets in person':'Online only'}),el('span',{class:'chip',text:c.access==='anyone'?'Open to anyone':'Neighbours within '+c.radius+' km'}),el('span',{class:'chip',text:c.join==='approve'?'Host approves':'Join instantly'}),...(c.tags||[]).slice(0,4).map(t=>el('span',{class:'chip',text:t})),!myStatus(c)&&matchScore(c)>=2?el('span',{class:'chip gold',text:'Good match for you'}):''))}))}

function vCreate(){const F=S.form||(S.form={access:'area',radius:5,join:'open',meet:'person',tags:['Newcomers welcome']});
const segBtns=(key,opts)=>el('div',{class:'seg',style:`grid-template-columns:repeat(${opts.length},minmax(0,1fr))`},...opts.map(([v,l])=>el('button',{'aria-pressed':String(F[key]===v),on:{click:()=>{F[key]=v;render()}}},l)));
const name=el('input',{id:'cr-name',placeholder:'e.g. Bridgeland Book Swap'}),area=el('input',{id:'cr-area',value:S.profile.area});
return el('div',{class:'stack'},el('button',{class:'link',style:'align-self:flex-start',on:{click:()=>{S.creating=false;render()}}},'← Back'),el('h1',{text:'Start a club'}),
el('label',{for:'cr-name'},'Club name',name),el('label',{for:'cr-area'},'Home area',area),
el('div',{class:'stack',style:'gap:8px'},el('span',{class:'kick',text:'Who can find and join it?'}),segBtns('access',[['area','Neighbours only'],['anyone','Open to anyone']]),F.access==='area'?rangeInput(F):''),
el('div',{class:'stack',style:'gap:8px'},el('span',{class:'kick',text:'How do people get in?'}),segBtns('join',[['open','Join instantly'],['approve','Host approves']])),
el('div',{class:'stack',style:'gap:8px'},el('span',{class:'kick',text:'How will you meet?'}),segBtns('meet',[['person','In person (recommended)'],['online','Online only']]),el('p',{class:'muted small',style:'margin:0',text:F.meet==='person'?'Talking about the book over coffee is the best way to make reading friends.':'You can switch to in-person meetups any time.'})),
el('div',{class:'stack',style:'gap:8px'},el('span',{class:'kick',text:'What’s the vibe? Pick a few'}),tagPicker(F.tags,t=>{F.tags=F.tags.includes(t)?F.tags.filter(x=>x!==t):[...F.tags,t];render()},VIBES)),
el('p',{class:'muted small',style:'margin:0',text:'Hosting is free while the app is in testing.'}),
el('button',{on:{click:()=>{const n=name.value.trim(),a=area.value.trim();if(!n)return name.focus();const id=rid();save(async()=>{await db.doc('clubs/'+id).set({name:n,area:a||S.profile.area,access:F.access,radius:F.radius,join:F.join,meet:F.meet,tags:F.tags,hostId:me,at:Date.now(),book:null,meetup:null});await db.doc('clubs/'+id+'/members/'+me).set({status:'member',at:Date.now()});clr('cr-name','cr-area');S.form=null;S.creating=false;openClub(id);S.tab='club'})}}},'Create club'))}

function vVote(){const c=club();if(!c||myStatus(c)!=='member')return needClub('Join a club to vote');
const myVote=S.votes.find(v=>v.id===me)||{};
const count=id=>S.votes.filter(v=>v.pick===id).length,max=Math.max(1,...S.picks.map(p=>count(p.id)));
const fmt=k=>S.votes.filter(v=>v.format===k).length;
const vote=patch=>save(()=>db.doc('clubs/'+c.id+'/votes/'+me).set({pick:myVote.pick||null,format:myVote.format||null,...patch}));
const t=el('input',{id:'pk-title',placeholder:'Book title'}),a=el('input',{id:'pk-author',placeholder:'Author'});
const sorted=[...S.picks].sort((x,y)=>count(y.id)-count(x.id));
const out=el('div',{class:'stack'},el('div',{},el('div',{class:'kick',text:c.name}),el('h1',{text:'Pick the next book'})),
!S.picks.length?el('div',{class:'card empty',text:'No picks yet. Suggest the first book below.'}):'',
...sorted.map(p=>{const n=count(p.id);return el('button',{class:'pick','aria-pressed':String(myVote.pick===p.id),on:{click:()=>vote({pick:myVote.pick===p.id?null:p.id})}},cover(p.title,'',44,64,9),
el('div',{style:'flex:1;display:flex;flex-direction:column;gap:5px'},el('div',{class:'row between',style:'flex-wrap:nowrap'},el('span',{style:'font-weight:600',text:p.title}),el('span',{style:'font-weight:700;color:var(--plum)',text:String(n)})),el('span',{class:'muted small',text:(p.author||'')+' · suggested by '+nm(p.by)}),el('div',{class:'bar'},el('i',{style:`width:${Math.round(100*n/max)}%`}))))}),
el('div',{class:'card'},el('h2',{text:'Read or listen?'}),el('p',{class:'muted small',style:'margin:0',text:'So the club knows whether to find the audiobook too'}),
el('div',{class:'seg',style:'grid-template-columns:repeat(3,minmax(0,1fr))'},...[['Read','read'],['Listen','listen'],['Either','either']].map(([l,k])=>el('button',{'aria-pressed':String(myVote.format===k),on:{click:()=>vote({format:myVote.format===k?null:k})}},l+' · '+fmt(k))))),
searchBox('vote','Find a book to suggest',b=>[el('button',{class:'ghost',style:'min-height:36px;font-size:13px;padding:0 10px',on:{click:()=>save(()=>db.doc('clubs/'+c.id+'/picks/'+rid()).set({title:b.title,author:b.author,by:me,at:Date.now()}))}},'+ Suggest for the vote')]),
el('details',{class:'card'},el('summary',{style:'cursor:pointer;font-weight:600;color:var(--plum)',text:'Add a book by hand'}),el('label',{for:'pk-title'},'Title',t),el('label',{for:'pk-author'},'Author',a),el('button',{class:'ghost',on:{click:()=>{const tt=t.value.trim();if(!tt)return t.focus();const id=rid();(clr('pk-title','pk-author'),save(()=>db.doc('clubs/'+c.id+'/picks/'+id).set({title:tt,author:a.value.trim(),by:me,at:Date.now()})))}}},'Add to the vote')));
if(isHost(c)&&sorted.length){const top=sorted[0],f=['read','listen','either'].sort((x,y)=>fmt(y)-fmt(x))[0];
out.append(el('div',{class:'card'},el('h2',{text:'Host: close the vote'}),el('p',{class:'muted small',style:'margin:0',text:`Makes “${top.title}” the club’s book and clears the picks for next time.`}),
el('button',{on:{click:()=>save(async()=>{if(c.book&&c.book.title)await db.doc('clubs/'+c.id+'/history/'+rid()).set({title:c.book.title,author:c.book.author||'',by:c.book.by||'',host:c.hostId,started:c.book.started||0,closedAt:Date.now()});await db.doc('clubs/'+c.id).update({book:{title:top.title,author:top.author||'',by:top.by||'',started:Date.now(),due:'',format:{read:'Reading it',listen:'Listening',either:'Read or listen'}[f]}});for(const p of S.picks)await db.doc('clubs/'+c.id+'/picks/'+p.id).delete();for(const v of S.votes)await db.doc('clubs/'+c.id+'/votes/'+v.id).delete()})}},'Close vote and start reading')))}
return out}
