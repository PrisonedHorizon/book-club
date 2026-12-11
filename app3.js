function shelfList(uid,opts){const bs=S.shelves[uid]||[];const groups=[['reading','Reading'],['want','Want to read'],['read','Read']];
return groups.map(([k,l])=>{const list=bs.filter(b=>b.status===k).sort((x,y)=>(y.at||0)-(x.at||0));if(!list.length)return '';
return el('div',{class:'stack',style:'gap:8px'},el('h2',{text:l+' · '+list.length}),...list.map(b=>{const have=(S.shelves[me]||[]).some(x=>norm(x.title)===norm(b.title)&&norm(x.author)===norm(b.author));
return el('div',{class:'card'},el('div',{class:'res'},cover(b.title,'',44,64,9),el('div',{style:'flex:1;display:flex;flex-direction:column;gap:3px'},el('div',{style:'font-weight:600',text:b.title}),el('div',{class:'muted small',text:b.author||''}),b.rating?el('div',{style:'color:var(--clay);letter-spacing:2px',role:'img','aria-label':b.rating+' out of 5 stars',text:'★'.repeat(b.rating)+'☆'.repeat(5-b.rating)}):'',b.thought?el('div',{class:'small',text:'“'+b.thought+'”'}):'')),
el('div',{class:'row',style:'gap:6px'},have?el('span',{class:'chip',text:'On your shelves'}):el('button',{class:'ghost',style:'min-height:36px;font-size:13px;padding:0 10px',on:{click:()=>addToShelf(b,'want')}},'+ Want to read'),opts&&opts.share?shareBtn(b):''))}))})}

function shareBtn(b){return el('button',{class:'ghost',style:'min-height:36px;font-size:13px;padding:0 10px',on:{click:()=>{S.sharing={title:b.title,author:b.author||'',picked:{}};render()}}},'Share')}

function sharePanel(){const sh=S.sharing;if(!sh)return '';const note=el('textarea',{id:'sh-note',placeholder:'Why they’d like it (optional)'});
const picked=Object.keys(sh.picked).filter(k=>sh.picked[k]);
return el('div',{class:'card',style:'border:2px solid var(--plum)'},el('h2',{text:'Share “'+sh.title+'”'}),
!S.friends.length?el('p',{class:'muted',text:'Add friends in the Friends tab first.'}):el('div',{class:'row',style:'gap:6px'},...S.friends.map(f=>el('button',{class:sh.picked[f.id]?'':'ghost','aria-pressed':String(!!sh.picked[f.id]),style:'min-height:40px;font-size:14px',on:{click:()=>{sh.picked[f.id]=!sh.picked[f.id];render()}}},nm(f.id)))),
el('label',{for:'sh-note'},'Note',note),
el('div',{class:'row'},el('button',{disabled:!picked.length,on:{click:()=>{const n=(drafts['sh-note']||'').trim();clr('sh-note');const t=sh;S.sharing=null;save(async()=>{for(const to of picked)await db.doc('shares/'+rid()).set({from:me,to,title:t.title,author:t.author,note:n,at:Date.now()});S.toast='Shared with '+picked.map(nm).join(', ')})}}},'Send'),el('button',{class:'link',on:{click:()=>{S.sharing=null;render()}}},'Cancel')))}

function inboxCard(){const list=[...S.inbox].sort((a,b)=>b.at-a.at);if(!list.length)return '';
return el('div',{class:'card'},el('h2',{text:'Shared with you'}),...list.map(s=>el('div',{class:'res'},cover(s.title,'',40,58,8),el('div',{style:'flex:1;display:flex;flex-direction:column;gap:4px'},el('div',{style:'font-weight:600',text:s.title}),el('div',{class:'muted small',text:(s.author?s.author+' · ':'')+'from '+nm(s.from)}),s.note?el('div',{class:'small',text:'“'+s.note+'”'}):'',
el('div',{class:'row',style:'gap:6px'},el('button',{style:'min-height:36px;font-size:13px;padding:0 10px',on:{click:()=>save(async()=>{await addToShelf(s,'want');await db.doc('shares/'+s.id).delete()})}},'+ Want to read'),el('button',{class:'link',on:{click:()=>save(()=>db.doc('shares/'+s.id).delete())}},'Dismiss'))))))}

function friendView(id){return el('div',{class:'stack'},el('button',{class:'link',style:'align-self:flex-start',on:{click:()=>{S.viewFriend=null;render();scrollTo(0,0)}}},'← Friends'),
el('div',{class:'row',style:'flex-wrap:nowrap'},avatar(id),el('div',{},el('h1',{text:nm(id)}),el('div',{class:'muted small',text:(S.shelves[id]||[]).length+' books on their shelves'}))),
sharePanel(),...((S.shelves[id]||[]).length?shelfList(id,{share:true}):[el('div',{class:'card empty',text:'Nothing on their shelves yet.'})]))}

function progBar(pct){const v=Math.max(0,Math.min(100,pct||0));return el('div',{class:'row',style:'flex-wrap:nowrap;gap:8px'},el('div',{class:'bar',style:'flex:1'},el('i',{style:`width:${v}%;background:var(--gold)`})),el('span',{class:'small',style:'white-space:nowrap;font-weight:600',text:v>=100?'Done':v+'%'}))}
function progSlider(b,onSet){const id='pg-'+b.id,v=b.progress||0;return el('label',{for:id},el('span',{class:'row between'},el('span',{text:'My progress'}),el('b',{style:'color:var(--plum)',text:v>=100?'Done':v+'%'})),el('input',{id,type:'range',min:'0',max:'100',step:'5',value:String(v),on:{input:e=>{e.target.previousSibling.lastChild.textContent=(+e.target.value>=100?'Done':e.target.value+'%')},change:e=>{delete drafts[id];onSet(+e.target.value)}}}))}
function setProgress(b,pct){const d={title:b.title,author:b.author||'',status:pct>=100?'read':'reading',at:Date.now(),rating:b.rating||0,thought:b.thought||'',progress:pct,lend:!!b.lend,format:b.format||''};if(pct>=100){S.toast='Finished! Rate it on your Read shelf.'}return save(()=>db.doc('people/'+me+'/books/'+b.id).set(d))}
function clubProgress(c){const book=c.book;if(!book||!book.title)return '';const key=norm(book.title);
const members=(S.members[c.id]||[]).filter(m=>m.status==='member');
const rows=members.map(m=>{const bk=(S.shelves[m.id]||[]).find(x=>norm(x.title)===key);return{id:m.id,bk,pct:bk?(bk.status==='read'?100:(bk.progress||0)):null}}).sort((a,b)=>(b.pct??-1)-(a.pct??-1));
const mine=(S.shelves[me]||[]).find(x=>norm(x.title)===key);
return el('div',{class:'card'},el('h2',{text:'Who’s where'}),el('p',{class:'muted small',style:'margin:0',text:'Everyone’s progress on '+book.title+'.'}),
mine?(mine.status==='read'?el('span',{class:'chip gold',text:'You’ve finished it'}):progSlider(mine,v=>setProgress(mine,v))):el('button',{class:'ghost',on:{click:()=>save(()=>db.doc('people/'+me+'/books/'+rid()).set({title:book.title,author:book.author||'',status:'reading',at:Date.now(),rating:0,thought:'',progress:0}))}},'I’ve started it'),
...rows.map(r=>el('div',{class:'row',style:'flex-wrap:nowrap'},avatar(r.id),el('div',{style:'flex:1;display:flex;flex-direction:column;gap:2px'},el('span',{class:'small',style:'font-weight:600',text:nm(r.id)}),r.pct==null?el('span',{class:'muted small',text:'Not started yet'}):progBar(r.pct)))))}


// ---------- shared helpers for the new features ----------
const MS_DAY=864e5;
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const parseDay=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1).getTime()};
const fmtDay=t=>new Date(t).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
function progOf(uid,c){c=c||club();if(!c||!c.book||!c.book.title)return 0;const bk=(S.shelves[uid]||[]).find(x=>norm(x.title)===norm(c.book.title));return bk?(bk.status==='read'?100:(bk.progress||0)):0}
function shield(item,c,render){const mine=progOf(me,c),pct=item.pct||0;
if(item.by===me||!pct||pct<=mine||S.revealed[item.id])return render();
return el('div',{class:'card',style:'background:var(--tint);box-shadow:none'},el('div',{class:'small',style:'font-weight:600',text:'Spoiler shield'}),el('div',{class:'muted small',text:nm(item.by)+' wrote this at '+pct+'%. You’re at '+mine+'%.'}),el('button',{class:'link',style:'align-self:flex-start;padding:0',on:{click:()=>{S.revealed[item.id]=true;render2()}}},'Show it anyway'))}
const render2=()=>render();
const extLinks=b=>{const q=encodeURIComponent((b.title||'')+' '+(b.author||''));return el('div',{class:'row',style:'gap:6px'},el('a',{class:'chip',href:'https://search.worldcat.org/search?q='+q,target:'_blank',rel:'noopener',style:'text-decoration:none;padding:8px 12px'},'Find at a library'),el('a',{class:'chip',href:'https://libro.fm/search?q='+q,target:'_blank',rel:'noopener',style:'text-decoration:none;padding:8px 12px'},'Audiobook'))};

// ---------- pace plan ----------
function pacePlan(c){const b=c.book;if(!b||!b.title)return '';const host=isHost(c);
let body;
if(b.due){const start=b.started||Date.now(),end=parseDay(b.due)+MS_DAY-1,now=Date.now();const total=Math.max(MS_DAY,end-start);
const target=Math.max(0,Math.min(100,Math.round(((now-start)/total)*100/5)*5)),mine=progOf(me,c);
const weeks=[];for(let t=start+7*MS_DAY;t<end-MS_DAY;t+=7*MS_DAY)weeks.push(t);weeks.push(end);
const steps=weeks.slice(0,8).map(t=>({t,pct:Math.min(100,Math.round(((t-start)/total)*100/5)*5)}));
const next=steps.find(s=>s.t>=now)||steps[steps.length-1];
const status=mine>=100?'You’ve finished. Nice work.':mine>=target?'You’re on track.':'A little behind: about '+(target-mine)+'% to catch up.';
body=el('div',{class:'stack',style:'gap:8px'},el('div',{style:'font-weight:600',text:'This week: reach '+next.pct+'% by '+fmtDay(next.t)}),el('div',{class:'small',text:status}),
el('div',{class:'row',style:'gap:6px'},...steps.map(s=>el('span',{class:s.t<now?'chip':'chip gold',text:fmtDay(s.t).replace(/^\w+, /,'')+' · '+s.pct+'%'}))),
el('div',{class:'muted small',text:'Finish by '+fmtDay(end)}))}
else body=el('p',{class:'muted small',style:'margin:0',text:host?'Set a finish date and the app splits the book into weekly goals.':'The host hasn’t set a finish date yet.'});
const card=el('div',{class:'card'},el('h2',{text:'Reading plan'}),body);
if(host){const d=el('input',{id:'pp-due',type:'date',min:todayStr(),value:b.due||''});card.append(el('details',{},el('summary',{class:'small',style:'cursor:pointer;font-weight:600;color:var(--plum)',text:b.due?'Change finish date':'Set finish date'}),el('div',{class:'stack',style:'margin-top:10px'},el('label',{for:'pp-due'},'Finish by',d),el('button',{on:{click:()=>{if(!d.value)return d.focus();clr('pp-due');save(()=>db.doc('clubs/'+c.id).update({book:{...b,due:d.value,started:b.started||Date.now()}}))}}},'Save plan'))))}
return card}

// ---------- meetups: RSVP, check-in, icebreakers, read-alongs ----------
function meetupCard(c,host){const m=c.meetup,p='clubs/'+c.id;
const kindChip=m&&m.type==='readalong'?'Read-along':'Book talk';
const rs=S.rsvps.filter(r=>m&&r.mid===m.id),my=rs.find(r=>r.id===me)||{};
const going=rs.filter(r=>r.status==='going');
const card=el('div',{class:'card'},el('div',{class:'row between'},el('h2',{text:'Next meetup'}),m&&m.id?el('span',{class:'chip gold',text:kindChip}):''));
if(m&&m.id){card.append(el('div',{},el('div',{style:'font-weight:600',text:m.when||'Time to be decided'}),el('div',{class:'muted',text:m.place||'Place to be decided'})),
m.type==='readalong'?el('p',{class:'muted small',style:'margin:0',text:'A quiet read together. No need to have finished anything: bring your book and say hi.'}):'',
el('div',{class:'seg',style:'grid-template-columns:repeat(3,minmax(0,1fr))'},...[['going','Going'],['maybe','Maybe'],['no','Can’t']].map(([k,l])=>el('button',{'aria-pressed':String(my.status===k),on:{click:()=>save(()=>db.doc(p+'/rsvps/'+me).set({mid:m.id,status:k,checkedIn:!!(my.mid===m.id&&my.checkedIn)}))}},l+' · '+rs.filter(r=>r.status===k).length))),
going.length?el('div',{class:'stack',style:'gap:6px'},...going.map(r=>el('div',{class:'row',style:'flex-wrap:nowrap'},avatar(r.id),el('span',{style:'font-weight:600',text:nm(r.id)}),r.id!==me&&firstTimer(r.id)?el('span',{class:'chip gold',text:'First meetup, say hi'}):'',r.checkedIn?el('span',{class:'chip',text:'Here'}):''))):'',
my.status==='going'&&!my.checkedIn?el('button',{class:'ghost',on:{click:()=>checkIn(c,m)}},'I’m here: check in'):'',
m.icebreaker?el('div',{class:'card',style:'background:var(--goldsoft);box-shadow:none'},el('span',{class:'small',style:'font-weight:600;color:var(--clay)',text:'Icebreaker'}),el('span',{text:m.icebreaker})):'',
el('p',{class:'muted small',style:'margin:0',text:'Meet in public places. Going for the first time? Tell a friend where you’ll be.'}))}
else card.append(el('p',{class:'muted',text:host?'Plan a book talk or a quiet read-along at a public spot.':'The host hasn’t planned one yet.'}));
if(host){const F=S.mform||(S.mform={type:m&&m.type||'talk'});const w=el('input',{id:'mu-when',placeholder:'Thu, Dec 17, 7 pm',value:m&&m.when||''}),pl=el('input',{id:'mu-place',placeholder:'A café, library or pub',value:m&&m.place||''});
card.append(el('details',{},el('summary',{class:'small',style:'cursor:pointer;font-weight:600;color:var(--plum)',text:m&&m.id?'Plan a new meetup':'Plan a meetup'}),el('div',{class:'stack',style:'margin-top:10px'},
el('div',{class:'seg',style:'grid-template-columns:repeat(2,minmax(0,1fr))'},...[['talk','Book talk'],['readalong','Read-along']].map(([k,l])=>el('button',{'aria-pressed':String(F.type===k),on:{click:()=>{F.type=k;render()}}},l))),
el('label',{for:'mu-when'},'When',w),el('label',{for:'mu-place'},'Where (a public place)',pl),
el('button',{on:{click:()=>{const id=rid();clr('mu-when','mu-place');S.mform=null;save(()=>db.doc('clubs/'+c.id).update({meetup:{id,type:F.type,when:w.value.trim(),place:pl.value.trim(),kind:'',icebreaker:''}}))}}},'Save meetup'))));
if(m&&m.id)card.append(el('button',{class:'ghost',on:{click:e=>icebreaker(c,e.currentTarget)}},m.icebreaker?'New icebreaker':'Suggest an icebreaker'))}
return card}
const firstTimer=uid=>S.checkinCounts[uid]===0;
async function checkIn(c,m){const p='clubs/'+c.id;await save(async()=>{await db.doc(p+'/rsvps/'+me).set({mid:m.id,status:'going',checkedIn:true});await db.doc('people/'+me+'/checkins/'+c.id+'_'+m.id).set({club:c.id,type:m.type||'talk',kind:m.kind||'',at:Date.now()})})}
const ICE=['What made you say yes to this book, or this club?','Where do you usually read, and what does that spot look like?','Which character would you most like to have coffee with so far?','What’s one line or moment that stuck with you so far?','Paper, e-reader or audiobook, and why?','What book have you recommended the most in your life?','What was the last book you couldn’t put down?','If this book were a meal, what would it be?','Which setting in the book would you want to visit?','Who in your life would like this book?','What book did you love as a kid?','What’s on your want-to-read pile right now?'];
async function icebreaker(c,btn){const cur=c.meetup&&c.meetup.icebreaker;const pool=ICE.filter(q=>q!==cur);const q=pool[Math.floor(Math.random()*pool.length)];await save(()=>db.doc('clubs/'+c.id).update({meetup:{...c.meetup,icebreaker:q}}));render()}

// ---------- host prompt writer ----------
const PROMPTS=['What were your first impressions of the main character, and have they changed?','Which moment so far surprised you the most?','Is there a character you don’t trust yet? Why?','What line or passage would you read out loud to the group?','How does the setting shape the story so far?','What do you think the title means, based on what you’ve read?','Which character feels most like someone you know?','What question would you ask the author right now?','Is anything in the story reminding you of your own life?','What do you hope happens next, and what do you think will happen?','How would you describe the writing style to a friend?','Which relationship in the book is the most interesting to you?','Has anything made you laugh, or made you uncomfortable?','If you could change one decision a character made, which would it be?','What theme keeps coming up for you as you read?','Would this book work as a movie or show? Who would you cast?'];
async function writePrompts(c){const used=new Set(S.prompts.map(p=>p.text));const pool=PROMPTS.filter(p=>!used.has(p)).sort(()=>Math.random()-.5);S.aiPrompts={list:pool.slice(0,5),pct:null};render()}

// ---------- vibe tags + matching ----------
const VIBES=['Newcomers welcome','Slow readers','Fast readers','Parents','Sober-friendly','Night owls','Weekend mornings','Sci-fi & fantasy','Mystery & thriller','Literary','Romance','Non-fiction','Classics','Audiobook friendly'];
const GENRES=['Sci-fi & fantasy','Mystery & thriller','Literary','Romance','Non-fiction','Classics'];
function matchScore(c){const pr=S.profile||{};let s=0;const tags=c.tags||[];for(const g of pr.genres||[])if(tags.includes(g))s++;
if(pr.pace==='slow'&&tags.includes('Slow readers'))s++;if(pr.pace==='fast'&&tags.includes('Fast readers'))s++;
if(pr.style&&pr.style!=='either'&&((pr.style==='person')===(c.meet==='person')))s++;if(pr.style==='either')s+=0.5;return s}
function tagPicker(sel,onToggle,list){return el('div',{class:'row',style:'gap:6px'},...list.map(t=>el('button',{class:sel.includes(t)?'':'ghost','aria-pressed':String(sel.includes(t)),style:'min-height:38px;font-size:13px;padding:0 12px',on:{click:()=>onToggle(t)}},t)))}

// ---------- onboarding / profile + display settings ----------
function onboard(){const pr=S.profile||{};const F=S.pform||(S.pform={genres:[...(pr.genres||[])],pace:pr.pace||'steady',style:pr.style||'person'});
const a=el('input',{id:'ob-area',placeholder:'e.g. Bridgeland, Calgary',value:pr.area||''}),nmIn=el('input',{id:'ob-name',autocomplete:'name',value:names[me]||''});
const seg=(key,opts)=>el('div',{class:'seg',style:`grid-template-columns:repeat(${opts.length},minmax(0,1fr))`},...opts.map(([v,l])=>el('button',{'aria-pressed':String(F[key]===v),on:{click:()=>{F[key]=v;render()}}},l)));
return el('div',{class:'stack'},el('h1',{text:S.profile?'Your profile':'Welcome to the book club'}),el('p',{class:'muted',text:'Three quick questions so we can suggest clubs that fit you. Only your neighbourhood is ever shown, never your address.'}),
el('label',{for:'ob-name'},'Your name',nmIn),el('label',{for:'ob-area'},'Your neighbourhood and city',a),
el('div',{class:'stack',style:'gap:8px'},el('span',{class:'kick',text:'What do you like to read?'}),tagPicker(F.genres,t=>{F.genres=F.genres.includes(t)?F.genres.filter(x=>x!==t):[...F.genres,t];render()},GENRES)),
el('div',{class:'stack',style:'gap:8px'},el('span',{class:'kick',text:'Your reading pace'}),seg('pace',[['slow','Slow and steady'],['steady','Middle'],['fast','Fast']])),
el('div',{class:'stack',style:'gap:8px'},el('span',{class:'kick',text:'How do you want to meet?'}),seg('style',[['person','In person'],['online','Online'],['either','Either']])),
S.profile?displaySettings():'',
el('button',{on:{click:()=>{const v=a.value.trim();if(!v)return a.focus();clr('ob-area');const n2=nmIn.value.trim();if(n2&&n2!==names[me]){names[me]=n2;setMyName(n2).catch(()=>{})}clr('ob-name');const d={area:v,genres:F.genres,pace:F.pace,style:F.style,at:Date.now()};S.pform=null;S.editing=false;save(()=>db.doc('people/'+me).set(d))}}},S.profile?'Save':'Continue'),
S.profile?el('button',{class:'link',on:{click:()=>{S.pform=null;S.editing=false;render()}}},'Cancel'):'',S.profile?el('button',{class:'link',on:{click:()=>signOut()}},'Sign out'):'')}
function loadPrefs(){try{return JSON.parse(localStorage.getItem('bc-display')||'{}')||{}}catch(e){return{}}}
function applyPrefs(){const p=loadPrefs();app.style.zoom=({large:'1.15',largest:'1.3'})[p.size]||'';document.documentElement.classList.toggle('easy',p.font==='easy')}
function displaySettings(){const p=loadPrefs();const set=(k,v)=>{p[k]=v;try{localStorage.setItem('bc-display',JSON.stringify(p))}catch(e){}applyPrefs();render()};
const seg=(k,opts,cur)=>el('div',{class:'seg',style:`grid-template-columns:repeat(${opts.length},minmax(0,1fr))`},...opts.map(([v,l])=>el('button',{'aria-pressed':String((cur||opts[0][0])===v),on:{click:()=>set(k,v)}},l)));
return el('div',{class:'card'},el('h2',{text:'Display'}),el('span',{class:'kick',text:'Text size'}),seg('size',[['normal','Standard'],['large','Large'],['largest','Largest']],p.size),el('span',{class:'kick',text:'Font'}),seg('font',[['standard','Standard'],['easy','Easy-read']],p.font),el('p',{class:'muted small',style:'margin:0',text:'These settings only change this device.'}))}

// ---------- lending ----------
function loanAction(l,status,extra){return save(()=>db.doc('loans/'+l.id).set({...strip(l),status,...(extra||{})}))}
const strip=o=>{const x={...o};delete x.id;return x};
function lendingShelf(c){const ms=(S.members[c.id]||[]).filter(m=>m.status==='member'&&m.id!==me);
const items=ms.flatMap(m=>(S.shelves[m.id]||[]).filter(b=>b.lend).map(b=>({...b,owner:m.id})));
const out=el('div',{class:'card'},el('h2',{text:'Lending shelf'}),el('p',{class:'muted small',style:'margin:0',text:'Paper books club members are happy to lend. Mark yours on your shelves.'}));
if(!items.length)out.append(el('p',{class:'muted',text:'Nothing to borrow yet.'}));
for(const b of items){const asked=S.loansOut.find(l=>l.owner===b.owner&&norm(l.title)===norm(b.title)&&(l.status==='asked'||l.status==='lent'));
out.append(el('div',{class:'row between',style:'flex-wrap:nowrap'},el('div',{},el('div',{style:'font-weight:600',text:b.title}),el('div',{class:'muted small',text:'from '+nm(b.owner)})),
asked?el('span',{class:'chip',text:asked.status==='lent'?'Borrowed':'Asked'}):el('button',{class:'ghost',style:'min-height:38px;font-size:13px',on:{click:()=>save(()=>db.doc('loans/'+rid()).set({owner:b.owner,borrower:me,title:b.title,author:b.author||'',status:'asked',at:Date.now(),due:''}))}},'Ask to borrow')))}
return out}
