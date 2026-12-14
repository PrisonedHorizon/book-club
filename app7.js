// ---------- meetup spots in the middle (uses neighbourhoods only, never addresses) ----------
S.mid={};S.areas={};
const GEO=(()=>{try{return JSON.parse(localStorage.getItem('bc-geo')||'{}')||{}}catch(e){return{}}})();
const saveGeo=()=>{try{localStorage.setItem('bc-geo',JSON.stringify(GEO))}catch(e){}};
function watchAreas(c){for(const m of(S.members[c.id]||[]))if(m.status==='member'&&m.id!==me)sub('c:area:'+m.id,db.doc('people/'+m.id),s=>{S.areas[m.id]=s.exists?(s.data().area||''):''})}
async function geocode(q,bias){const k=norm(q)+(bias?'@'+bias.map(x=>x.toFixed(2)).join(','):'');if(k in GEO)return GEO[k];
let u='https://photon.komoot.io/api/?limit=1&q='+encodeURIComponent(q);if(bias)u+='&lat='+bias[0]+'&lon='+bias[1]+'&zoom=10&location_bias_scale=0.5';
try{const r=await fetch(u);if(!r.ok)return null;const j=await r.json();const f=(j.features||[])[0];GEO[k]=f?[f.geometry.coordinates[1],f.geometry.coordinates[0]]:null}catch(e){return null}saveGeo();return GEO[k]}
function km(a,b){const R=6371,r=x=>x*Math.PI/180,dLa=r(b[0]-a[0]),dLo=r(b[1]-a[1]);const h=Math.sin(dLa/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
const cityOf=s=>{const p=String(s||'').split(',');return p.length>1?p.slice(1).join(',').trim():''};
async function findMiddle(c){S.mid[c.id]={state:'loading'};render();
try{const base=await geocode(c.area);const city=cityOf(c.area)||cityOf(S.profile&&S.profile.area);
const ms=(S.members[c.id]||[]).filter(m=>m.status==='member');const pts=[];
for(const m of ms){const a=m.id===me?(S.profile&&S.profile.area):S.areas[m.id];if(!a)continue;const q=a.includes(',')||!city?a:a+', '+city;const g=await geocode(q,base);if(g&&(!base||km(g,base)<80))pts.push({id:m.id,g})}
if(!pts.length&&base)pts.push({id:null,g:base});
if(!pts.length)throw new Error('Couldn’t find the club’s neighbourhoods on the map. Check the area in each profile.');
const mid=[pts.reduce((s,p)=>s+p.g[0],0)/pts.length,pts.reduce((s,p)=>s+p.g[1],0)/pts.length];
let els=[];for(const R of[1500,3000,6000]){const q='[out:json][timeout:20];(nwr["amenity"~"^(cafe|library|pub|bar)$"]["name"](around:'+R+','+mid[0]+','+mid[1]+');nwr["shop"="books"]["name"](around:'+R+','+mid[0]+','+mid[1]+'););out center 80;';
const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:'data='+encodeURIComponent(q)});if(!r.ok)throw new Error('The map service is busy. Try again in a minute.');els=(await r.json()).elements||[];if(els.length>=6)break}
const kindOf=t=>t.shop==='books'?'Bookstore':t.amenity==='library'?'Library':t.amenity==='cafe'?'Café':'Pub or bar';
const spots=els.map(e=>{const t=e.tags||{},la=e.lat!=null?e.lat:e.center&&e.center.lat,lo=e.lon!=null?e.lon:e.center&&e.center.lon;if(la==null||!t.name)return null;const p=[la,lo];
return{name:t.name,kind:kindOf(t),where:[t['addr:housenumber'],t['addr:street']].filter(Boolean).join(' ')||t['addr:suburb']||'',p,far:Math.max(...pts.map(x=>km(x.g,p)))}}).filter(Boolean);
const quota={'Café':3,'Library':2,'Bookstore':2,'Pub or bar':2},seen=new Set(),list=[];
for(const s of spots.sort((a,b)=>a.far-b.far)){const k=norm(s.name);if(seen.has(k)||!(quota[s.kind]>0))continue;seen.add(k);quota[s.kind]--;list.push(s)}
S.mid[c.id]={state:'done',list,n:pts.filter(p=>p.id).length,total:ms.length}}
catch(e){S.mid[c.id]={state:'error',err:(e&&e.message)||'Something went wrong. Try again.'}}render()}
const _vClub2=vClub;
vClub=function(){const out=_vClub2();const c=club();if(!c||myStatus(c)!=='member')return out;watchAreas(c);
const h=[...out.querySelectorAll('h2')].find(x=>x.textContent==='Meetup spots');if(!h)return out;const card=h.closest('.card');const st=S.mid[c.id];
const box=el('div',{class:'stack',style:'gap:10px;border-top:1px solid var(--line);padding-top:12px'});
if(!st||st.state==='error')box.append(el('div',{style:'font-weight:600',text:'Spots in the middle'}),el('p',{class:'muted small',style:'margin:0',text:'Finds cafés, libraries, bookstores and pubs that are fair for everyone, based on each member’s neighbourhood (never their address).'}),el('button',{class:'ghost',on:{click:()=>findMiddle(c)}},'Suggest spots in the middle'),st?el('p',{class:'small',style:'margin:0;color:var(--clay)',text:st.err}):'');
else if(st.state==='loading')box.append(el('p',{class:'muted',style:'margin:0',text:'Finding the middle of the club…'}));
else{box.append(el('div',{class:'row between'},el('div',{style:'font-weight:600',text:'Spots in the middle'}),el('button',{class:'link',on:{click:()=>findMiddle(c)}},'Refresh')),el('p',{class:'muted small',style:'margin:0',text:'Based on '+st.n+' of '+st.total+' members’ neighbourhoods, so distances are rough.'}));
if(!st.list.length)box.append(el('p',{class:'muted',style:'margin:0',text:'Nothing found near the middle. Suggest a spot by hand instead.'}));
const have=new Set(S.spots.map(s=>norm(s.name)));
for(const s of st.list)box.append(el('div',{class:'row between',style:'flex-wrap:nowrap;align-items:flex-start'},
el('div',{style:'flex:1;display:flex;flex-direction:column;gap:2px'},el('span',{style:'font-weight:600',text:s.name}),el('span',{class:'muted small',text:[s.kind,s.where].filter(Boolean).join(' · ')}),el('span',{class:'small',text:'Everyone within about '+Math.max(1,Math.round(s.far))+' km'}),
el('a',{class:'small',href:'https://maps.apple.com/?q='+encodeURIComponent(s.name)+'&ll='+s.p[0].toFixed(5)+','+s.p[1].toFixed(5),target:'_blank',rel:'noopener',style:'color:var(--plum);font-weight:600'},'Open in Maps')),
have.has(norm(s.name))?el('span',{class:'chip',text:'Added'}):el('button',{class:'ghost',style:'min-height:38px;font-size:13px;flex:none',on:{click:e=>{e.currentTarget.disabled=true;save(()=>db.doc('clubs/'+c.id+'/spots/'+rid()).set({name:s.name,kind:s.kind,where:s.where,by:me,at:Date.now()}))}}},'+ Add')));
box.append(el('p',{class:'muted small',style:'margin:0;font-size:11px',text:'Place data © OpenStreetMap contributors'}))}
card.append(box);return out};
