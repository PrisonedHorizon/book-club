// ---------- Supabase backend in place of Claude's db + user ----------
(function(){
const SB_URL='https://ekmwkrulfczfgeemhvbw.supabase.co',SB_KEY='sb_publishable_roUxPwWvb-XuOPKVIHbgow_g9NW182L';
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
window.sbClient=sb;
let uid=null;const listeners=new Set();
const parentOf=p=>p.slice(0,p.lastIndexOf('/')),idOf=p=>p.slice(p.lastIndexOf('/')+1);
function notify(path){const par=parentOf(path);for(const l of listeners)if(l.path===path||l.path===par)l.refresh()}
function listen(path,kind,filters,fn,err){let alive=true,timer=null,running=false,again=false;
const run=async()=>{if(running){again=true;return}running=true;
try{if(kind==='doc'){const{data,error}=await sb.from('docs').select('data').eq('path',path).maybeSingle();if(error)throw error;if(alive)fn({id:idOf(path),exists:!!data,data:()=>data?data.data:undefined})}
else{let q=sb.from('docs').select('id,data').eq('parent',path);for(const[f,v]of filters)q=q.eq('data->>'+f,String(v));const{data,error}=await q.limit(5000);if(error)throw error;if(alive)fn({docs:(data||[]).map(r=>({id:r.id,data:()=>r.data}))})}}
catch(e){if(alive&&err)err(e)}running=false;if(again){again=false;run()}};
const l={path,refresh:()=>{clearTimeout(timer);timer=setTimeout(run,50)}};listeners.add(l);run();
return()=>{alive=false;listeners.delete(l)}}
function doc(path){return{id:idOf(path),
async set(data){const{error}=await sb.from('docs').upsert({path,parent:parentOf(path),id:idOf(path),data:JSON.parse(JSON.stringify(data)),updated_at:new Date().toISOString()});if(error)throw error;notify(path)},
async update(patch){const{data:row,error}=await sb.from('docs').select('data').eq('path',path).maybeSingle();if(error)throw error;if(!row)throw new Error('not-found');return this.set({...row.data,...patch})},
async delete(){const{error}=await sb.from('docs').delete().eq('path',path);if(error)throw error;notify(path)},
onSnapshot(fn,err){return listen(path,'doc',null,fn,err)}}}
function collection(path,filters){filters=filters||[];return{
where(f,op,v){return collection(path,[...filters,[f,v]])},doc:id=>doc(path+'/'+id),
onSnapshot(fn,err){return listen(path,'col',filters,fn,err)}}}
const db={doc,collection};
const user={id:async()=>uid,
profiles:async ids=>{const{data}=await sb.from('profiles').select('id,name').in('id',ids);const o={};for(const r of data||[])o[r.id]={name:r.name};return o},
search:async q=>{const{data}=await sb.from('profiles').select('id,name').ilike('name','%'+q.replace(/[%_]/g,'')+'%').limit(10);return data||[]}};
function startRealtime(){sb.channel('docs-all').on('postgres_changes',{event:'*',schema:'public',table:'docs'},p=>{const path=(p.new&&p.new.path)||(p.old&&p.old.path);if(path)notify(path)}).subscribe();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)for(const l of listeners)l.refresh()})}

// ---------- sign in ----------
let ready;const readyP=new Promise(r=>ready=r);
window.claude={use:async n=>{await readyP;if(n==='db')return db;if(n==='user')return user;throw new Error('unavailable')}};
window.setMyName=async n=>{const{error}=await sb.from('profiles').upsert({id:uid,name:n});if(error)throw error};
window.signOut=async()=>{await sb.auth.signOut();location.reload()};
function h(tag,attrs,...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs||{}))if(k==='on')for(const[ev,f]of Object.entries(v))e.addEventListener(ev,f);else if(v!=null&&v!==false)e.setAttribute(k,v===true?'':v);for(const c of kids.flat())if(c!=null&&c!=='')e.append(c.nodeType?c:document.createTextNode(String(c)));return e}
function authView(mode,msg){const app=document.getElementById('app');
const name=h('input',{id:'au-name',autocomplete:'name',placeholder:'First and last name'}),email=h('input',{id:'au-email',type:'email',autocomplete:'email',inputmode:'email',placeholder:'you@example.com'}),pw=h('input',{id:'au-pw',type:'password',autocomplete:mode==='up'?'new-password':'current-password',placeholder:mode==='up'?'At least 8 characters':''});
const note=h('p',{class:'small',role:'status',style:'margin:0;color:var(--rust,#B4572E)'},msg||'');
const btn=h('button',{},mode==='up'?'Create my account':mode==='reset'?'Email me a reset link':mode==='newpw'?'Save new password':'Sign in');
const go=async()=>{note.textContent='';btn.disabled=true;try{
if(mode==='up'){const n=name.value.trim();if(!n)throw new Error('Add your name so your club knows who you are.');if(pw.value.length<8)throw new Error('Use at least 8 characters for your password.');
const{data,error}=await sb.auth.signUp({email:email.value.trim(),password:pw.value,options:{data:{name:n}}});if(error)throw error;
if(!data.session){authView('in','Account made. Check your email to confirm it, then sign in.');return}await sb.from('profiles').upsert({id:data.session.user.id,name:n})}
else if(mode==='in'){const{error}=await sb.auth.signInWithPassword({email:email.value.trim(),password:pw.value});if(error)throw new Error(/invalid/i.test(error.message)?'That email and password don’t match.':error.message)}
else if(mode==='reset'){const{error}=await sb.auth.resetPasswordForEmail(email.value.trim(),{redirectTo:location.origin+location.pathname});if(error)throw error;note.textContent='If that email has an account, a reset link is on its way.';btn.disabled=false;return}
else if(mode==='newpw'){if(pw.value.length<8)throw new Error('Use at least 8 characters.');const{error}=await sb.auth.updateUser({password:pw.value});if(error)throw error;location.hash='';location.reload()}
}catch(e){note.textContent=e.message||'Something went wrong. Try again.';btn.disabled=false}};
btn.addEventListener('click',go);for(const i of[email,pw])i.addEventListener('keydown',e=>{if(e.key==='Enter')go()});
const link=(t,m)=>h('button',{class:'link',on:{click:()=>authView(m)}},t);
app.replaceChildren(h('div',{class:'stack'},
h('div',{class:'stack',style:'gap:6px;padding-top:12px'},h('span',{class:'kick'},'Book Club'),h('h1',{},mode==='up'?'Join the book club':mode==='reset'?'Reset your password':mode==='newpw'?'Choose a new password':'Welcome back'),
h('p',{class:'muted',style:'margin:0'},mode==='up'?'Make a free account to find local clubs, vote on books and keep your shelves.':mode==='reset'?'Enter your email and we’ll send a link to choose a new password.':mode==='newpw'?'':'Sign in to get back to your club.')),
h('div',{class:'card'},mode==='up'?h('label',{for:'au-name'},'Your name',name):'',mode!=='newpw'?h('label',{for:'au-email'},'Email',email):'',mode!=='reset'?h('label',{for:'au-pw'},mode==='newpw'?'New password':'Password',pw):'',btn,note),
h('div',{class:'row',style:'justify-content:center;gap:16px'},mode==='up'?link('I already have an account','in'):link('New here? Make an account','up'),mode==='in'?link('Forgot password','reset'):mode!=='up'?link('Back to sign in','in'):'')));
(mode==='up'?name:mode==='newpw'?pw:email).focus()}
async function start(){
sb.auth.onAuthStateChange((ev,session)=>{if(ev==='PASSWORD_RECOVERY'){authView('newpw');return}
if(session&&!uid){uid=session.user.id;setTimeout(()=>{startRealtime();
sb.from('profiles').select('name').eq('id',uid).maybeSingle().then(({data})=>{const n=(session.user.user_metadata||{}).name;if(!data&&n)return sb.from('profiles').upsert({id:uid,name:n})}).finally(()=>ready())},0)}});
const{data}=await sb.auth.getSession();if(!data.session&&!/type=recovery/.test(location.hash))authView(/[?&]join/.test(location.search)?'up':'in')}
start();
})();
