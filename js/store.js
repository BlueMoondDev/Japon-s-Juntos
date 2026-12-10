// Los datos compartidos siguen en archivos JSON de GitHub. Cloudflare Worker actúa únicamente como puente seguro de escritura.
let dbc=null;const IT=200000,TK='tok_pub',PROFILE_API='https://CONFIGURA-TU-WORKER.workers.dev';
const profileApiReady=()=>!PROFILE_API.includes('CONFIGURA-TU-WORKER');
async function profileRequest(path,body,token){if(!profileApiReady())throw new Error('Falta configurar la URL del Cloudflare Worker en js/store.js');
  const r=await fetch(PROFILE_API+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
  let j={};try{j=await r.json()}catch{}if(!r.ok)throw new Error(j.error||'No se pudo guardar en GitHub (HTTP '+r.status+')');return j}
function where(){if(typeof location!=='undefined'&&location.hostname.endsWith('.github.io')){const h=location.hostname,p=location.pathname.split('/')[1]||'';return{o:h.split('.')[0],r:p&&!p.includes('.')?p:h}}return null}
const autoOn=()=>!!(localStorage[TK]&&where());
// Publicación automática (opcional): el token se guarda solo en el navegador de quien enseña, nunca en el repositorio
async function publishWords(){const w=where(),t=localStorage[TK];if(!w||!t)return false;
  const url=`https://api.github.com/repos/${w.o}/${w.r}/contents/data/words.json`,H={Authorization:'Bearer '+t,Accept:'application/vnd.github+json'},g=await fetch(url+'?t='+Date.now(),{headers:H});
  let sha,cur=[];if(g.ok){const j=await g.json();sha=j.sha;cur=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\n/g,'')),c=>c.charCodeAt(0))))}
  else if(g.status!==404)throw new Error(g.status===401?'El token no es válido o ha caducado':'GitHub responde '+g.status);
  const all=mergeBy(jget('words_local')||[],cur).sort((a,b)=>a.id-b.id);let b='';for(const c of new TextEncoder().encode(JSON.stringify(all,null,1)))b+=String.fromCharCode(c);
  const p=await fetch(url,{method:'PUT',headers:H,body:JSON.stringify({message:'Añade palabra del día',content:btoa(b),sha})});
  if(!p.ok)throw new Error(p.status===401?'El token no es válido o ha caducado':p.status===403||p.status===404?'El token no tiene permiso de escritura en este repositorio':'GitHub responde '+p.status);
  localStorage.removeItem('words_local');dbc=null;return true}
const unb=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const jget=k=>{try{return JSON.parse(localStorage[k]||'null')}catch{return null}},jset=(k,v)=>{localStorage[k]=JSON.stringify(v)};
async function ph(pass,salt){const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveBits']);
  return [...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:unb(salt),iterations:IT,hash:'SHA-256'},m,256))].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function sf(p){dbc??={};if(p in dbc)return dbc[p];
  if(p==='data/words.json'&&where()){const w=where();try{const q=await fetch(`https://api.github.com/repos/${w.o}/${w.r}/contents/${p}?t=${Date.now()}`,{headers:{Accept:'application/vnd.github.raw+json'}});if(q.ok)return dbc[p]=await q.json();if(q.status===404)return dbc[p]=null}catch{}}
  const r=await fetch(`${p}?t=${Date.now()}`,{cache:'no-store'});
  if(r.status===404)return dbc[p]=null;if(!r.ok)throw new Error('No puedo leer '+p);return dbc[p]=await r.json()}
const dl=(n,o)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o,null,1)],{type:'application/json'}));a.download=n;a.click()};
const shrink=(f,w)=>new Promise(r=>{if(!f||!f.size)return r();const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>{URL.revokeObjectURL(u);const k=Math.min(1,w/i.width,w/i.height),c=document.createElement('canvas'),x=c.getContext('2d');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',.7))};i.onerror=()=>{URL.revokeObjectURL(u);r()};i.src=u});
const cur=()=>localStorage.sess||null,users=async()=>(await sf('data/users.json'))?.users||[];
async function view(u){const us=await users(),st=(await sf(`data/users/${u}.json`))||{},lo=(u===cur()?jget('prof_'+u):jget('seen_'+u))||{},p=u===cur()?{...lo,...st}:{...st,...lo};
  return{user:u,display:p.display||u,bio:p.bio||'',avatar:p.avatar||'',banner:p.banner||'',role:us.find(x=>x.name===u)?.role==='teacher'?'teacher':'student'}}
const mergeBy=(...ls)=>[...new Map(ls.flat().map(x=>[x.id,x])).values()];
const wordItems=w=>Array.isArray(w?.items)&&w.items.length?w.items:[{emoji:w?.emoji||'',jp:w?.jp||'',romaji:[w?.reading,w?.romaji].filter(Boolean).join(' · '),meaning:w?.meaning||''}];
const formatWordPost=w=>{const ls=wordItems(w).map(x=>`${x.emoji?x.emoji+' ':''}${x.jp}${x.romaji?' = '+x.romaji:''}${x.meaning?' = '+x.meaning:''}`);return (w.title?w.title+'\n\n':'')+ls.join('\n')+(w.writing?'\n\n📝 '+w.writing:'')+(w.example?'\n💬 '+w.example:'')};
async function allWords(){return mergeBy(jget('words_local')||[],(await sf('data/words.json'))||[]).sort((a,b)=>b.id-a.id)}
async function allPosts(){const us=await users(),st=[],del=new Set([...(jget('posts_del')||[]),...(jget('del_imp')||[])]);
  for(const x of us){const f=(await sf(`data/users/${x.name}.json`))||{};st.push(...(f.posts||[]));for(const i of f.deleted||[])if(String(i).startsWith(x.name+'-'))del.add(i)}
  const tUser=us.find(x=>x.role==='teacher')?.name||us[0]?.name||'',wp=[];
  if(tUser)for(const w of await allWords()){if(w.forum===false)continue;const au=w.by||tUser;wp.push({id:`${au}-w${w.id}`,user:au,ts:w.ts||(w.day?w.day+'T12:00:00.000Z':'1970-01-01T00:00:00.000Z'),text:formatWordPost(w)})}
  return mergeBy(st,jget('posts_imp')||[],jget('posts_local')||[],wp).filter(x=>!del.has(x.id)).sort((a,b)=>b.ts<a.ts?-1:1)}
async function api(r,m='GET',b={}){
  if(r==='me'){const u=cur();if(!u)return{me:null};if(!(await users()).some(x=>x.name===u)){delete localStorage.sess;return{me:null}}return{me:await view(u)}}
  if(r==='login'){const u=String(b.user||'').trim().toLowerCase();const result=await profileRequest('/login',{user:u,pass:String(b.pass||'')});
    localStorage.sess=u;localStorage.profile_session=result.token;dbc=null;return{me:await view(u)}}
  if(r==='logout'){delete localStorage.sess;delete localStorage.profile_session;dbc=null;return{}}
  const u=cur();if(!u)throw new Error('Inicia sesión');const mine=await view(u);
  if(r==='profile'){const p={display:String(b.display||u).trim().slice(0,40)||u,bio:String(b.bio||'').slice(0,300),avatar:b.avatar||mine.avatar,banner:b.banner||mine.banner};
    const result=await profileRequest('/profile',{profile:p},localStorage.profile_session);localStorage.removeItem('prof_'+u);dbc=null;dbc??={};dbc[`data/users/${u}.json`]=result.file;return{me:await view(u)}}
  if(r==='words'){const all=await allWords();if(m==='GET')return{words:all};
    if(mine.role!=='teacher')throw new Error('Solo quien enseña puede añadir la palabra del día');
    const cl=(s,n=300)=>String(s||'').trim().slice(0,n),raw=Array.isArray(b.items)&&b.items.length?b.items:[{emoji:b.emoji,jp:b.jp,romaji:[b.reading,b.romaji].map(x=>cl(x)).filter(Boolean).join(' · '),meaning:b.meaning}];
    const items=raw.map(x=>({emoji:cl(x.emoji,16),jp:cl(x.jp,200),romaji:cl(x.romaji,200),meaning:cl(x.meaning,200)})).filter(x=>x.jp||x.meaning);
    if(!items.length||items.some(x=>!x.jp||!x.meaning))throw new Error('Cada línea necesita al menos japonés y traducción');
    const id=Math.max(0,...all.map(x=>x.id))+1,entry={id,day:new Date().toLocaleDateString('sv'),ts:new Date().toISOString(),by:u,title:cl(b.title,150),items,jp:items[0].jp,romaji:items[0].romaji,meaning:items[0].meaning,writing:cl(b.writing,500),example:cl(b.example,300),forum:b.forum!==false};
    jset('words_local',[...(jget('words_local')||[]),entry]);if(!autoOn())return{published:false,forum:entry.forum};try{await publishWords();return{published:true,forum:entry.forum}}catch(e){return{published:false,error:e.message,forum:entry.forum}}}
  if(r==='learned'){const k='learned_'+u;let a=jget(k)||[];if(m==='GET')return{ids:a};a=b.on?[...new Set([...a,Number(b.id)])]:a.filter(x=>x!==Number(b.id));jset(k,a);return{}}
  if(r==='posts'){
    if(m==='DELETE'){const id=String(b.id||'');if(!id.startsWith(u+'-'))throw new Error('Solo puedes borrar tus propios mensajes');
      jset('posts_del',[...new Set([...(jget('posts_del')||[]),id])].slice(-500));jset('posts_local',(jget('posts_local')||[]).filter(x=>x.id!==id));return{}}
    if(m==='POST'){const t=String(b.text||'').trim().slice(0,500);if(!t)throw new Error('Escribe algo primero');const ts=new Date().toISOString();
      jset('posts_local',[...(jget('posts_local')||[]),{id:u+'-'+Date.now(),user:u,ts,text:t}].slice(-200));return{}}
    const a=(await allPosts()).slice(0,100),au={};for(const x of a)au[x.user]??=await view(x.user);return{posts:a.map(x=>({...x,author:au[x.user]}))}}
  if(r==='download'){
    if(b.what==='words'){if(mine.role!=='teacher')throw new Error('Solo quien enseña publica palabras');dl('words.json',(await allWords()).reverse());return{}}
    const f0=(await sf(`data/users/${u}.json`))||{},dels=[...new Set([...(f0.deleted||[]),...(jget('posts_del')||[])])].filter(i=>String(i).startsWith(u+'-')),own=mergeBy(f0.posts||[],jget('posts_local')||[]).filter(x=>x.user===u&&!dels.includes(x.id)).sort((a,b)=>a.ts<b.ts?-1:1);
    dl(u+'.json',{user:u,display:mine.display,bio:mine.bio,avatar:mine.avatar,banner:mine.banner,posts:own,deleted:dels});return{}}
  if(r==='import'){let o;try{o=JSON.parse(b.json)}catch{throw new Error('Ese archivo no es válido')}
    if(!(await users()).some(x=>x.name===o.user)||o.user===u)throw new Error('Ese archivo no es de tu pareja');
    jset('seen_'+o.user,{display:o.display,bio:o.bio,avatar:o.avatar,banner:o.banner});
    jset('posts_imp',mergeBy(jget('posts_imp')||[],(o.posts||[]).filter(x=>x.user===o.user&&x.text)).slice(-300));jset('del_imp',[...new Set([...(jget('del_imp')||[]),...(o.deleted||[]).filter(i=>String(i).startsWith(o.user+'-'))])].slice(-500));return{}}
  if(r==='autopub')return{on:autoOn()};
  if(r==='token'){if(mine.role!=='teacher')throw new Error('Solo quien enseña puede activar esto');if(b.clear){localStorage.removeItem(TK);return{}}
    const w=where();if(!w)throw new Error('Solo funciona desde la web publicada en GitHub Pages');const t=String(b.t||'').trim();if(!t)throw new Error('Pega el token');
    const x=await fetch(`https://api.github.com/repos/${w.o}/${w.r}`,{headers:{Authorization:'Bearer '+t}});if(!x.ok)throw new Error('El token no sirve para este repositorio');
    const j=await x.json();if(j.permissions&&!j.permissions.push)throw new Error('El token no tiene permiso de escritura (Contents: Read and write)');localStorage[TK]=t;return{}}
  throw new Error('Acción desconocida')}
