// ---------- Settings page (Dec 16): one place for profile, alerts, display, privacy, help and account ----------
const GEAR='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
const ALERT_DEF={chat:'all',prompts:true,club:true,requests:true,friends:true};
S.alertPrefs={...ALERT_DEF};S.myEmail='';
function openSettings(){S.tab='settings';S.editing=false;S.delAcct=null;S.contact=null;render();scrollTo(0,0)}
function watchAlertPrefs(){if(!me||subs['alertprefs'])return;subs['alertprefs']=db.doc('data/users/'+me+'/prefs/alerts').onSnapshot(s=>{S.alertPrefs={...ALERT_DEF,...(s.exists?s.data():{})};if(S.tab==='settings')render()},()=>{})}
function setAlertPref(k,v){S.alertPrefs={...S.alertPrefs,[k]:v};render();save(()=>db.doc('data/users/'+me+'/prefs/alerts').set({...S.alertPrefs,at:Date.now()}))}
async function loadEmail(){if(S.myEmail)return;try{const{data}=await window.sbClient.auth.getUser();S.myEmail=data?.user?.email||'';if(S.tab==='settings')render()}catch(e){}}

// theme: match phone / light / dark (stored with the other display prefs on this device)
const _applyPrefs9=applyPrefs;
applyPrefs=function(){_applyPrefs9();const t=loadPrefs().theme;if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme};
applyPrefs();
function displayCard(){const p=loadPrefs();const set=(k,v)=>{p[k]=v;try{localStorage.setItem('bc-display',JSON.stringify(p))}catch(e){}applyPrefs();render()};
const seg=(k,opts,cur)=>el('div',{class:'seg',style:`grid-template-columns:repeat(${opts.length},minmax(0,1fr))`},...opts.map(([v,l])=>el('button',{'aria-pressed':String((cur||opts[0][0])===v),on:{click:()=>set(k,v)}},l)));
return el('div',{class:'card'},el('h2',{text:'Display'}),
el('span',{class:'kick',text:'Colours (Auto matches your phone)'}),seg('theme',[['auto','Auto'],['light','Light'],['dark','Dark']],p.theme),
el('span',{class:'kick',text:'Text size'}),seg('size',[['normal','Standard'],['large','Large'],['largest','Largest']],p.size),
el('span',{class:'kick',text:'Font'}),seg('font',[['standard','Standard'],['easy','Easy-read']],p.font),
el('p',{class:'muted small',style:'margin:0',text:'Display settings only change this device.'}))}

function toggleRow(label,hint,on,flip){return el('div',{class:'row between',style:'flex-wrap:nowrap;gap:12px'},
el('div',{style:'display:flex;flex-direction:column'},el('span',{style:'font-weight:600',text:label}),hint?el('span',{class:'muted small',text:hint}):''),
el('button',{role:'switch','aria-checked':String(!!on),'aria-label':label,style:`flex:none;width:52px;min-height:32px;height:32px;padding:3px;border-radius:16px;background:${on?'var(--plum)':'var(--line)'};display:flex;justify-content:${on?'flex-end':'flex-start'}`,on:{click:flip}},
el('span',{style:'width:26px;height:26px;border-radius:13px;background:#fff;box-shadow:0 1px 3px #0003'})))}
function alertPrefsCard(){const P=S.alertPrefs;const st=S.push.state;
const card=alertsCard();
const kinds=el('div',{class:'stack',style:'gap:12px'},el('span',{class:'kick',text:'What to get alerts for'}),
el('div',{class:'stack',style:'gap:6px'},el('span',{style:'font-weight:600',text:'Club chat'}),el('span',{class:'muted small',style:'margin-top:-4px',text:'@mentions means only when someone tags you'}),
el('div',{class:'seg',style:'grid-template-columns:repeat(3,minmax(0,1fr))'},...[['all','All'],['mentions','@mentions'],['off','Off']].map(([v,l])=>el('button',{'aria-pressed':String(P.chat===v),on:{click:()=>setAlertPref('chat',v)}},l)))),
toggleRow('New prompts','When someone posts a discussion question',P.prompts,()=>setAlertPref('prompts',!P.prompts)),
toggleRow('Club news','Next book, vote closing time, meetups, and when you’re let in',P.club,()=>setAlertPref('club',!P.club)),
toggleRow('Join requests','For hosts: someone asks to join or joins',P.requests,()=>setAlertPref('requests',!P.requests)),
toggleRow('Friends and lending','Shared books and borrow requests',P.friends,()=>setAlertPref('friends',!P.friends)),
st==='on'?'':el('p',{class:'muted small',style:'margin:0',text:'These choices apply once phone alerts are on.'}));
card.append(kinds);return card}

function settingsProfileCard(){const pr=S.profile||{};const bits=[pr.area,(pr.genres||[]).slice(0,3).join(', ')].filter(Boolean);
return el('div',{class:'card'},el('h2',{text:'Profile'}),
el('div',{class:'row',style:'flex-wrap:nowrap;gap:12px'},el('div',{class:'av',style:'background:var(--plum);color:var(--onplum)',text:(names[me]||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase()}),
el('div',{style:'display:flex;flex-direction:column'},el('span',{style:'font-weight:600',text:names[me]||'Your name'}),el('span',{class:'muted small',text:bits.join(' · ')||'Add your neighbourhood and what you like to read'}))),
el('button',{class:'ghost',style:'align-self:flex-start',on:{click:()=>{S.editing=true;render();scrollTo(0,0)}}},'Edit profile'))}

function privacyCard(){const blocked=[...S.blocked];
return el('div',{class:'card'},el('h2',{text:'Privacy and safety'}),
el('p',{class:'muted small',style:'margin:0',text:'Other members see your name, your neighbourhood (never an address), your shelves and what you post in clubs you share. Private notes stay private.'}),
el('span',{class:'kick',text:'Blocked people'}),
blocked.length?el('div',{class:'stack',style:'gap:6px'},...blocked.map(id=>el('div',{class:'row between',style:'flex-wrap:nowrap'},el('span',{text:nm(id)}),el('button',{class:'ghost',style:'min-height:36px;font-size:13px',on:{click:()=>save(()=>db.doc('data/blocks/'+me+'/'+id).delete())}},'Unblock')))):
el('p',{class:'muted small',style:'margin:0',text:'No one. You can block someone when you report one of their posts.'}))}

function helpCard(){return el('div',{class:'card'},el('h2',{text:'Help'}),
S.contact?el('div',{class:'stack',style:'gap:8px'},el('label',{for:'ct-text'},'Your message',el('textarea',{id:'ct-text',placeholder:'Questions, problems, ideas…'})),
el('div',{class:'row'},el('button',{on:{click:()=>{const v=(document.getElementById('ct-text').value||'').trim();if(!v)return;clr('ct-text');S.contact=null;save(async()=>{await db.doc('reports/'+rid()).set({by:me,user:'',path:'',text:v.slice(0,1000),reason:'Contact',club:'',at:Date.now()});S.toast='Message sent. Thanks!'})}}},'Send'),el('button',{class:'link',on:{click:()=>{S.contact=null;render()}}},'Cancel'))):
el('button',{class:'ghost',style:'align-self:flex-start',on:{click:()=>{S.contact={text:''};render()}}},'Contact us'),
el('p',{class:'muted small',style:'margin:0'},'Or email ',el('a',{href:'mailto:hello.bookmeet@gmail.com',style:'color:var(--plum);font-weight:600'},'hello.bookmeet@gmail.com')),
el('div',{class:'row',style:'gap:14px'},el('a',{href:LEGAL.privacy,target:'_blank',rel:'noopener',style:'color:var(--plum);font-weight:600'},'Privacy policy'),el('a',{href:LEGAL.terms,target:'_blank',rel:'noopener',style:'color:var(--plum);font-weight:600'},'Terms of use')))}

function accountCard(){loadEmail();
return el('div',{class:'card'},el('h2',{text:'Account'}),
S.myEmail?el('p',{class:'muted small',style:'margin:0',text:'Signed in as '+S.myEmail}):'',
el('button',{class:'ghost',style:'align-self:flex-start',on:{click:()=>signOut()}},'Sign out'),
!S.delAcct?el('button',{class:'link',style:'align-self:flex-start;padding:0;color:var(--clay)',on:{click:()=>{S.delAcct={};render()}}},'Delete my account'):
el('div',{class:'stack',style:'gap:8px;padding:10px;border:2px solid var(--clay);border-radius:14px'},el('p',{class:'small',style:'margin:0',text:'This permanently deletes your account, shelves, notes, votes and posts. Clubs you host pass to the longest-standing member. This can’t be undone.'}),
el('label',{for:'del-confirm'},'Type DELETE to confirm',el('input',{id:'del-confirm',autocomplete:'off',autocapitalize:'characters'})),
el('div',{class:'row'},el('button',{style:'background:var(--clay)',on:{click:async e=>{const v=(document.getElementById('del-confirm').value||'').trim();if(v!=='DELETE'){document.getElementById('del-confirm').focus();return}e.currentTarget.disabled=true;e.currentTarget.textContent='Deleting…';
try{try{const reg=await navigator.serviceWorker?.getRegistration?.();const sub=await reg?.pushManager?.getSubscription?.();if(sub)await sub.unsubscribe()}catch(x){}
const{error}=await window.sbClient.rpc('delete_my_account');if(error)throw error;try{localStorage.clear()}catch(x){}await window.sbClient.auth.signOut();location.replace(location.pathname+'?deleted=1')}
catch(err){S.delAcct=null;S.error='Couldn’t delete the account ('+(err.message||'error')+'). Try again.';render()}}}},'Delete forever'),el('button',{class:'link',on:{click:()=>{S.delAcct=null;render()}}},'Cancel'))))}

function vSettings(){watchAlertPrefs();
return el('div',{class:'stack'},
el('div',{class:'row between',style:'flex-wrap:nowrap'},el('h1',{text:'Settings'}),el('button',{class:'ghost',on:{click:()=>{S.tab=S.prevTab||'club';render();scrollTo(0,0)}}},'Done')),
settingsProfileCard(),alertPrefsCard(),displayCard(),privacyCard(),helpCard(),accountCard(),
el('p',{class:'muted small',style:'margin:0;text-align:center',text:'Bookmeet · version '+(window.BC_VERSION||'')}))}

// profile editor: keep it to the profile only (Save/Cancel land back on Settings because the tab stays 'settings')
const _onboard9=onboard;
onboard=function(){const out=_onboard9();if(!S.profile)return out;
for(const c of [...out.querySelectorAll(':scope>.card')]){const h=c.querySelector('h2');if(h&&(h.textContent==='Display'||h.textContent==='Account and safety'))c.remove()}
for(const b of out.querySelectorAll(':scope>button.link'))if(b.textContent==='Sign out')b.remove();
return out};

// gear next to the bell, on every tab
const _bellRow9=bellRow;
bellRow=function(){const row=_bellRow9();const g=el('button',{class:'ghost','aria-label':'Settings',style:'width:44px;padding:0;border-radius:22px;display:grid;place-items:center',on:{click:()=>{if(S.tab!=='settings')S.prevTab=S.tab==='notifs'?'club':S.tab;openSettings()}}});g.innerHTML=GEAR;row.style.gap='8px';row.prepend(g);return row};

// routing
const _render9=render;
render=function(){
if(S.tab==='settings'&&S.profile&&!S.editing){watchSeen();for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-current','false');
const openD=new Set([...app.querySelectorAll('details[open]>summary')].map(x=>x.textContent));
const f=document.activeElement,fid=f&&f.id,fval=f&&'value'in f?f.value:null;
app.replaceChildren(S.error?el('p',{class:'chip gold',role:'alert',text:S.error}):'',S.toast?el('p',{class:'chip gold',role:'status',text:S.toast}):'',vSettings());
if(S.toast){const t=S.toast;setTimeout(()=>{if(S.toast===t){S.toast='';render()}},3000)}
for(const n of app.querySelectorAll('input[id],textarea[id]'))if(n.id in drafts)n.value=drafts[n.id];
for(const d of app.querySelectorAll('details'))if(d.firstChild&&openD.has(d.firstChild.textContent))d.open=true;
if(fid){const n=document.getElementById(fid);if(n){if(fval!=null&&'value'in n)n.value=fval;n.focus()}}
updateBadges();return}
_render9()};

// the old "Edit my profile and display" link on Find now opens Settings
const _vFind9=vFind;
vFind=function(){const out=_vFind9();for(const b of out.querySelectorAll('button.link'))if(b.textContent==='Edit my profile and display'){const n=el('button',{class:'link',style:b.style.cssText,on:{click:()=>{S.prevTab='find';openSettings()}}},'Settings and profile');b.replaceWith(n)}return out};
