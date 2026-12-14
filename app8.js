// ---------- Dec 14: safety (filter, report, block, admin review), contact, account deletion, legal links ----------
const LEGAL={privacy:'privacy.html',terms:'terms.html'};
// 1) Word filter: slurs and hate terms can't be posted (list kept encoded so it isn't spelled out in the code)
const BAD=atob('bmlnZ2VyLG5pZ2dhLGZhZ2dvdCxmYWcsa2lrZSxzcGljLGNoaW5rLHdldGJhY2ssdHJhbm55LHJldGFyZCxjb29uLGdvb2ssZHlrZSxwZWRvLHBlZG9waGlsZSxraWxsIHlvdXJzZWxmLGt5cw==').split(',');
const BAD_RE=new RegExp('(^|[^a-z])('+BAD.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ /g,'\\s+')).join('|')+')(s|es|ed|ing)?(?![a-z])','i');
function looksBad(t){const s=String(t||'').toLowerCase().replace(/[0@]/g,'o').replace(/[1!|]/g,'i').replace(/3/g,'e').replace(/4/g,'a').replace(/5|\$/g,'s');return BAD_RE.test(s)}
function blockedErr(){const e=new Error('That has words the app doesn\u2019t allow (slurs or hate speech). Please reword it.');e.blocked=true;return e}
const TEXT_PATHS=/^(clubs\/[^/]+(\/(chat|prompts|notes|quotes|spots|picks)\/[^/]+(\/answers\/[^/]+)?)?|people\/[^/]+|data\/users\/[^/]+\/[^/]+|shares\/[^/]+)$/;
function checkData(path,d){if(!TEXT_PATHS.test(path)||!d)return;for(const k of['text','name','note','where','thought','title','area'])if(typeof d[k]==='string'&&looksBad(d[k]))throw blockedErr()}
(function patchDb(){if(!db){setTimeout(patchDb,200);return}if(db.__safe)return;const od=db.doc.bind(db);
db.doc=p=>{const d=od(p);const s0=d.set.bind(d),u0=d.update.bind(d);d.set=async x=>{checkData(p,x);return s0(x)};d.update=async x=>{checkData(p,x);return u0(x)};return d};db.__safe=true;
const sn=window.setMyName;window.setMyName=async n=>{if(looksBad(n))throw blockedErr();return sn(n)}})();
save=async function(fn){try{await fn()}catch(e){S.error=e&&e.blocked?e.message:'That didn\u2019t save. Check your connection and try again.';render()}};

// 2) Blocking: hide posts from people you've blocked
S.blocked=new Set();
(function watchBlocks(){if(!db||!me){setTimeout(watchBlocks,300);return}sub('myblocks',db.collection('data/blocks/'+me),s=>{S.blocked=new Set(s.docs.map(d=>d.id));loadNames([...S.blocked])})})();
const notBlocked=x=>!S.blocked.has(x.by||x.id);

// 3) Reporting
S.reporting=null;
function reportBtn(item){return el('button',{class:'link',style:'font-size:12px;min-height:28px;padding:0;align-self:flex-start;color:var(--soft);font-weight:500',on:{click:()=>{S.reporting=item;render();scrollTo(0,0)}}},'Report')}
function reportSheet(){const r=S.reporting;if(!r)return '';const F=r.f||(r.f={reason:'',block:false});
const reasons=['Harassment or bullying','Hate or slurs','Sexual content','Spam','Something else'];
return el('div',{class:'card',style:'border:2px solid var(--clay)'},el('h2',{text:'Report this post'}),
el('div',{class:'small',style:'padding:8px 10px;background:var(--tint);border-radius:10px',text:'\u201c'+String(r.text||'').slice(0,200)+'\u201d \u2014 '+nm(r.user)}),
el('span',{class:'kick',text:'What\u2019s wrong with it?'}),el('div',{class:'row',style:'gap:6px'},...reasons.map(x=>el('button',{class:F.reason===x?'':'ghost','aria-pressed':String(F.reason===x),style:'min-height:38px;font-size:13px',on:{click:()=>{F.reason=x;render()}}},x))),
r.user&&r.user!==me?el('label',{style:'flex-direction:row;align-items:center;gap:8px;font-weight:500;color:var(--ink)'},el('input',{type:'checkbox',style:'width:22px;height:22px',checked:F.block||null,on:{change:e=>{F.block=e.target.checked}}}),'Also block '+nm(r.user)+' (you won\u2019t see their posts)'):'',
el('p',{class:'muted small',style:'margin:0',text:'Reports go to the app admin, who reviews them within 24 hours and removes anything that breaks the rules.'}),
el('div',{class:'row'},el('button',{disabled:!F.reason,on:{click:()=>{const rr=S.reporting;S.reporting=null;save(async()=>{await db.doc('reports/'+rid()).set({by:me,user:rr.user||'',path:rr.path||'',text:String(rr.text||'').slice(0,500),reason:F.reason,club:S.clubId||'',at:Date.now()});if(F.block&&rr.user)await db.doc('data/blocks/'+me+'/'+rr.user).set({at:Date.now()});S.toast=F.block?'Reported and blocked. Thanks.':'Reported. Thanks for letting us know.'})}}},'Send report'),el('button',{class:'link',on:{click:()=>{S.reporting=null;render()}}},'Cancel')))}
const _vTalk2=vTalk;
vTalk=function(){const c=club();const keep={chat:S.chat,answers:S.answers,shared:S.shared,quotes:S.quotes};
if(S.blocked.size){S.chat=S.chat.filter(notBlocked);S.shared=S.shared.filter(notBlocked);S.quotes=S.quotes.filter(notBlocked);const a={};for(const k in S.answers)a[k]=(S.answers[k]||[]).filter(notBlocked);S.answers=a}
let out;try{out=_vTalk2();if(c&&myStatus(c)==='member'){const p='clubs/'+c.id;const body=out.children[2];
if(S.talk==='chat'&&body){const kids=[...body.children];S.chat.forEach((m,i)=>{const n=kids[i];if(!n||m.by===me)return;n.append(reportBtn({path:p+'/chat/'+m.id,user:m.by,text:m.text}))})}
else if(S.talk==='prompts'){for(const ta of out.querySelectorAll('textarea[id^="an-"]')){const qid=ta.id.slice(3),card=ta.closest('.card');if(!card)continue;const others=(S.answers[qid]||[]).filter(x=>x.id!==me);const nodes=others.map((x,i)=>card.children[1+i]);others.forEach((x,i)=>{if(nodes[i])nodes[i].after(reportBtn({path:p+'/prompts/'+qid+'/answers/'+x.id,user:x.id,text:x.text}))})}}
else if(S.talk==='notes'){const h=[...out.querySelectorAll('h2')].find(x=>x.textContent==='Shared by the club');if(h){let n=h.nextElementSibling;for(const x of S.shared.filter(s=>s.by!==me)){if(!n)break;const nx=n.nextElementSibling;(n.classList.contains('card')?n:n).append(reportBtn({path:p+'/notes/'+x.id,user:x.by,text:x.text}));n=nx}}}
else if(S.talk==='quotes'&&body){const kids=[...body.children];S.quotes.forEach((q,i)=>{const n=kids[1+i];if(!n||q.by===me)return;n.append(reportBtn({path:p+'/quotes/'+q.id,user:q.by,text:q.text}))})}}}
finally{Object.assign(S,keep)}
if(S.reporting){const h=out.firstElementChild;h?h.after(reportSheet()):out.prepend(reportSheet())}return out};

// 4) Admin review (only the app admin sees this)
S.isAdmin=false;S.reports=[];
(function checkAdmin(){if(!me||!window.sbClient){setTimeout(checkAdmin,400);return}window.sbClient.rpc('is_admin').then(({data})=>{if(data===true){S.isAdmin=true;sub('reports',db.collection('reports'),s=>{S.reports=docs(s).sort((a,b)=>b.at-a.at);loadNames(S.reports.flatMap(r=>[r.by,r.user]).filter(Boolean))});render()}})})();
function adminCard(){if(!S.isAdmin)return '';const list=S.reports;
const act=(r,remove)=>save(async()=>{if(remove&&r.path){const{error}=await window.sbClient.rpc('admin_remove_doc',{p:r.path});if(error&&!/only club posts/.test(error.message))throw error}await db.doc('reports/'+r.id).delete();S.toast=remove?'Post removed':'Report dismissed'});
return el('div',{class:'card',style:list.length?'border:2px solid var(--clay)':''},el('div',{class:'row between'},el('h2',{text:'Reports to review'}),el('span',{class:'chip'+(list.length?' gold':''),text:String(list.length)})),
!list.length?el('p',{class:'muted small',style:'margin:0',text:'Nothing to review. Only you (the app admin) see this.'}):'',
...list.map(r=>el('div',{class:'stack',style:'gap:6px;border-top:1px solid var(--line);padding-top:10px'},el('div',{class:'small',style:'font-weight:600',text:(r.reason||'Report')+' \u00b7 '+ago(r.at)}),
el('div',{class:'small',text:(r.reason==='Contact'?'Message from ':'Reported by ')+nm(r.by)+(r.user?' \u00b7 about '+nm(r.user):'')}),
r.text?el('div',{class:'small',style:'padding:8px 10px;background:var(--tint);border-radius:10px',text:r.text}):'',
el('div',{class:'row'},r.path?el('button',{style:'min-height:38px;font-size:13px',on:{click:()=>act(r,true)}},'Remove post'):'',el('button',{class:'ghost',style:'min-height:38px;font-size:13px',on:{click:()=>act(r,false)}},r.path?'Dismiss':'Done')))))}
const _vNotifs1=vNotifs;
vNotifs=function(){const out=_vNotifs1();if(S.isAdmin){const h=out.firstElementChild;h?h.after(adminCard()):out.prepend(adminCard())}return out};
const _goTo0=goTo;
goTo=function(go){if(go==='reports'){openNotifs();return}_goTo0(go)};
const _unread0=unreadCount;
unreadCount=function(){return _unread0()+(S.isAdmin?S.reports.length:0)};

// 5) Profile: legal links, contact, blocked people, delete account
S.delAcct=null;S.contact=null;
const _onboard0=onboard;
onboard=function(){const out=_onboard0();if(!S.profile)return out;
const blocked=[...S.blocked];
const acct=el('div',{class:'card'},el('h2',{text:'Account and safety'}),
el('div',{class:'row',style:'gap:14px'},el('a',{href:LEGAL.privacy,target:'_blank',rel:'noopener',style:'color:var(--plum);font-weight:600'},'Privacy policy'),el('a',{href:LEGAL.terms,target:'_blank',rel:'noopener',style:'color:var(--plum);font-weight:600'},'Terms of use'),el('button',{class:'link',style:'padding:0',on:{click:()=>{S.contact={text:''};render()}}},'Contact us')),
S.contact?el('div',{class:'stack',style:'gap:8px'},el('label',{for:'ct-text'},'Your message',el('textarea',{id:'ct-text',placeholder:'Questions, problems, ideas\u2026'})),el('div',{class:'row'},el('button',{on:{click:()=>{const v=(document.getElementById('ct-text').value||'').trim();if(!v)return;clr('ct-text');S.contact=null;save(async()=>{await db.doc('reports/'+rid()).set({by:me,user:'',path:'',text:v.slice(0,1000),reason:'Contact',club:'',at:Date.now()});S.toast='Message sent. Thanks!'})}}},'Send'),el('button',{class:'link',on:{click:()=>{S.contact=null;render()}}},'Cancel'))):'',
el('span',{class:'kick',text:'Blocked people'}),
blocked.length?el('div',{class:'stack',style:'gap:6px'},...blocked.map(id=>el('div',{class:'row between',style:'flex-wrap:nowrap'},el('span',{text:nm(id)}),el('button',{class:'ghost',style:'min-height:36px;font-size:13px',on:{click:()=>save(()=>db.doc('data/blocks/'+me+'/'+id).delete())}},'Unblock')))):el('p',{class:'muted small',style:'margin:0',text:'No one. You can block someone when you report one of their posts.'}),
el('span',{class:'kick',text:'Delete account'}),
!S.delAcct?el('button',{class:'ghost',style:'align-self:flex-start;color:var(--clay)',on:{click:()=>{S.delAcct={};render()}}},'Delete my account'):
el('div',{class:'stack',style:'gap:8px;padding:10px;border:2px solid var(--clay);border-radius:14px'},el('p',{class:'small',style:'margin:0',text:'This permanently deletes your account, shelves, notes, votes and posts. Clubs you host pass to the longest-standing member. This can\u2019t be undone.'}),
el('label',{for:'del-confirm'},'Type DELETE to confirm',el('input',{id:'del-confirm',autocomplete:'off',autocapitalize:'characters'})),
el('div',{class:'row'},el('button',{style:'background:var(--clay)',on:{click:async e=>{const v=(document.getElementById('del-confirm').value||'').trim();if(v!=='DELETE'){document.getElementById('del-confirm').focus();return}e.currentTarget.disabled=true;e.currentTarget.textContent='Deleting\u2026';
try{try{const reg=await navigator.serviceWorker?.getRegistration?.();const sub=await reg?.pushManager?.getSubscription?.();if(sub)await sub.unsubscribe()}catch(x){}
const{error}=await window.sbClient.rpc('delete_my_account');if(error)throw error;try{localStorage.clear()}catch(x){}await window.sbClient.auth.signOut();location.replace(location.pathname+'?deleted=1')}
catch(err){S.delAcct=null;S.error='Couldn\u2019t delete the account ('+(err.message||'error')+'). Try again.';render()}}}},'Delete forever'),el('button',{class:'link',on:{click:()=>{S.delAcct=null;render()}}},'Cancel'))));
out.append(acct);return out};

// 6) Sign-up notice with terms and privacy links
function addLegalNotice(){const n=document.getElementById('au-name');if(!n||document.getElementById('au-legal'))return;const card=n.closest('.card');if(!card)return;
const p=document.createElement('p');p.id='au-legal';p.className='muted small';p.style.margin='0';
p.append('By creating an account you agree to the ');const a1=document.createElement('a');a1.href=LEGAL.terms;a1.target='_blank';a1.textContent='Terms of use';a1.style.color='var(--plum)';
const a2=document.createElement('a');a2.href=LEGAL.privacy;a2.target='_blank';a2.textContent='Privacy policy';a2.style.color='var(--plum)';
p.append(a1,' and ',a2,'. No hate, harassment or sexual content \u2014 posts that break the rules are removed and accounts can be banned.');card.append(p)}
function addDeletedNotice(){if(!/[?&]deleted=1/.test(location.search))return;const e=document.getElementById('au-email');if(!e||document.getElementById('au-deleted'))return;const card=e.closest('.card');if(!card)return;
const d=document.createElement('div');d.id='au-deleted';d.className='card';d.style.cssText='background:var(--goldsoft);box-shadow:none';d.innerHTML='<strong>Your account has been deleted.</strong><span class="muted small">Thanks for reading with us.</span>';card.before(d)}
function legalAll(){addLegalNotice();addDeletedNotice()}
legalAll();new MutationObserver(legalAll).observe(document.getElementById('app'),{childList:true,subtree:true});
