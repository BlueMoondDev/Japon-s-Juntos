// Supabase: autenticación y perfiles sincronizados entre dispositivos.
// Configura SUPABASE_URL y SUPABASE_ANON_KEY en este archivo.
const SUPABASE_URL='https://vkwgzodkkvfprwybysjd.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_aDJPCFihK1YGNK-1MGrRRg_HAlw-3vN';
const sbReady=()=>!!window.supabase&&SUPABASE_URL.startsWith('https://')&&!SUPABASE_URL.includes('TU-PROYECTO')&&!SUPABASE_ANON_KEY.includes('TU_CLAVE');
const sb=sbReady()?window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY):null;
let dbc=null;
const jget=k=>{try{return JSON.parse(localStorage[k]||'null')}catch{return null}},jset=(k,v)=>{localStorage[k]=JSON.stringify(v)};
function needSb(){if(!sb)throw new Error('Falta configurar Supabase: añade la URL del proyecto y la clave pública en js/store.js.');return sb}
const unb=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
function where(){if(typeof location!=='undefined'&&location.hostname.endsWith('.github.io')){const h=location.hostname,p=location.pathname.split('/')[1]||'';return{o:h.split('.')[0],r:p&&!p.includes('.')?p:h}}return null}
async function sf(p){dbc??={};if(p in dbc)return dbc[p];
  if(p==='data/words.json'&&where()){const w=where();try{const q=await fetch(`https://api.github.com/repos/${w.o}/${w.r}/contents/${p}?t=${Date.now()}`,{headers:{Accept:'application/vnd.github.raw+json'}});if(q.ok)return dbc[p]=await q.json();if(q.status===404)return dbc[p]=null}catch{}}
  const r=await fetch(`${p}?t=${Date.now()}`,{cache:'no-store'});
  if(r.status===404)return dbc[p]=null;if(!r.ok)throw new Error('No puedo leer '+p);return dbc[p]=await r.json()}
const dl=(n,o)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o,null,1)],{type:'application/json'}));a.download=n;a.click()};
const shrink=(f,w)=>new Promise(r=>{if(!f||!f.size)return r();const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>{URL.revokeObjectURL(u);const k=Math.min(1,w/i.width,w/i.height),c=document.createElement('canvas'),x=c.getContext('2d');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',.7))};i.onerror=()=>{URL.revokeObjectURL(u);r()};i.src=u});
const cur=()=>localStorage.sess||null,users=async()=>(await sf('data/users.json'))?.users||[];
const emailFor=u=>`${String(u||'').trim().toLowerCase()}@japones-juntos.app`;
async function profileRow(username){const {data,error}=await needSb().from('profiles').select('id,username,role,display,bio,avatar,banner,preferences,background_image').eq('username',username).maybeSingle();if(error)throw new Error('No se pudo cargar el perfil: '+error.message);return data}
async function view(u){const row=await profileRow(u),us=await users(),local=(u===cur()?jget('prof_'+u):jget('seen_'+u))||{},p={...(row||{}),...local};
  if(u===cur()&&row){
    if(row.preferences&&Object.keys(row.preferences).length)localStorage['tema_'+u]=JSON.stringify(row.preferences);
    else if(jget('tema_'+u))syncAppearance();
    if(row.background_image)localStorage['fondo_img_'+u]=row.background_image;
    else if(localStorage['fondo_img_'+u])syncAppearance();
  }
  return{id:row?.id||null,user:u,display:p.display||u,bio:p.bio||'',avatar:p.avatar||'',banner:p.banner||'',role:p.role||us.find(x=>x.name===u)?.role||'student'}}
async function syncAppearance(){
  if(!sb||!cur())return;
  try{const {data:{user}}=await sb.auth.getUser();if(!user)return;
    const preferences=jget('tema_'+cur())||{},background_image=localStorage['fondo_img_'+cur()]||'';
    const {error}=await sb.from('profiles').update({preferences,background_image,updated_at:new Date().toISOString()}).eq('id',user.id);
    if(error)console.warn('No se pudo sincronizar la apariencia:',error.message);
  }catch(e){console.warn('No se pudo sincronizar la apariencia:',e)}
}
const mergeBy=(...ls)=>[...new Map(ls.flat().map(x=>[x.id,x])).values()];
const wordItems=w=>Array.isArray(w?.items)&&w.items.length?w.items:[{emoji:w?.emoji||'',jp:w?.jp||'',romaji:[w?.reading,w?.romaji].filter(Boolean).join(' · '),meaning:w?.meaning||''}];
const formatWordPost=w=>{const ls=wordItems(w).map(x=>`${x.emoji?x.emoji+' ':''}${x.jp}${x.romaji?' = '+x.romaji:''}${x.meaning?' = '+x.meaning:''}`);return (w.title?w.title+'\n\n':'')+ls.join('\n')+(w.writing?'\n\n📝 '+w.writing:'')+(w.example?'\n💬 '+w.example:'')};
function fromDbWord(row){return {...row,by:row.by_username||row.by||''}}
async function migrateLegacyWords(client){
  const {data:{user},error:userError}=await client.auth.getUser();
  if(userError||!user)return;
  const {data:profile,error:profileError}=await client.from('profiles').select('role,preferences').eq('id',user.id).maybeSingle();
  if(profileError)throw new Error('No se pudo comprobar el permiso para migrar palabras: '+profileError.message);
  if(!['teacher','master'].includes(profile?.role))return;
  const prefs=profile.preferences&&typeof profile.preferences==='object'?profile.preferences:{};
  const localWords=jget('words_local')||[];
  // El JSON histórico se importa una sola vez para todo el proyecto. El indicador
  // queda en el perfil docente, por lo que borrar una publicación no la resucita
  // al entrar desde otro navegador.
  const legacyStatic=prefs.jj_legacy_words_migrated?[]:((await sf('data/words.json'))||[]);
  const legacy=mergeBy(localWords,legacyStatic);
  if(legacy.length){
    const {data:existing,error:readError}=await client.from('words').select('id');
    if(readError)throw new Error('No se pudieron consultar las palabras guardadas: '+readError.message);
    const ids=new Set((existing||[]).map(x=>Number(x.id)));
    const payload=legacy.filter(w=>!ids.has(Number(w.id))).map(w=>({
      id:Number(w.id),day:w.day||new Date().toLocaleDateString('sv'),ts:w.ts||new Date().toISOString(),
      by_username:w.by||'arrow8b',title:w.title||'',items:wordItems(w),jp:w.jp||wordItems(w)[0]?.jp||'',
      romaji:w.romaji||wordItems(w)[0]?.romaji||'',meaning:w.meaning||wordItems(w)[0]?.meaning||'',
      writing:w.writing||'',example:w.example||'',forum:w.forum!==false
    })).filter(w=>Number.isFinite(w.id)&&w.id>0);
    if(payload.length){const {error}=await client.from('words').insert(payload);if(error)throw new Error('No se pudieron migrar las palabras antiguas: '+error.message)}
  }
  if(!prefs.jj_legacy_words_migrated){
    const {error}=await client.from('profiles').update({preferences:{...prefs,jj_legacy_words_migrated:true}}).eq('id',user.id);
    if(error)throw new Error('No se pudo completar la migración inicial de palabras: '+error.message);
  }
  if(localWords.length)localStorage.removeItem('words_local');
}
async function allWords(){
  const client=needSb();
  await migrateLegacyWords(client);
  const {data,error}=await client.from('words').select('*').order('id',{ascending:false});
  if(error)throw new Error('No se pudieron cargar las palabras de Supabase: '+error.message);
  // Supabase es la fuente única: así una publicación eliminada no reaparece
  // desde words.json ni desde una copia local antigua. La migración anterior
  // importa esos datos una sola vez cuando inicia sesión la cuenta docente.
  return (data||[]).map(fromDbWord).sort((a,b)=>Number(b.id)-Number(a.id));
}
async function allPosts(){const us=await users(),st=[],del=new Set([...(jget('posts_del')||[]),...(jget('del_imp')||[])]);
  for(const x of us){const f=(await sf(`data/users/${x.name}.json`))||{};st.push(...(f.posts||[]));for(const i of f.deleted||[])if(String(i).startsWith(x.name+'-'))del.add(i)}
  const tUser=us.find(x=>x.role==='teacher')?.name||us[0]?.name||'',wp=[];
  if(tUser)for(const w of await allWords()){if(w.forum===false)continue;const au=w.by||tUser;wp.push({id:`${au}-w${w.id}`,user:au,ts:w.ts||(w.day?w.day+'T12:00:00.000Z':'1970-01-01T00:00:00.000Z'),text:formatWordPost(w)})}
  return mergeBy(st,jget('posts_imp')||[],jget('posts_local')||[],wp).filter(x=>!del.has(x.id)).sort((a,b)=>b.ts<a.ts?-1:1)}
async function api(r,m='GET',b={}){
  const client=needSb();
  if(r==='me'){
    const {data:{session},error}=await client.auth.getSession();if(error)throw error;
    if(!session){delete localStorage.sess;return{me:null}}
    const u=session.user.user_metadata?.username||session.user.email?.split('@')[0];if(!u){await client.auth.signOut();delete localStorage.sess;return{me:null}}
    localStorage.sess=u;return{me:await view(u)}
  }
  if(r==='login'){
    const u=String(b.user||'').trim().toLowerCase();if(!/^[a-z0-9_]{3,20}$/.test(u))throw new Error('Usuario no válido');
    const {error}=await client.auth.signInWithPassword({email:emailFor(u),password:String(b.pass||'')});
    if(error)throw new Error('Usuario o contraseña incorrectos. Si es la primera vez, crea la cuenta con el botón correspondiente.');
    localStorage.sess=u;dbc=null;return{me:await view(u)}
  }
  if(r==='register'){
    const u=String(b.user||'').trim().toLowerCase(),pass=String(b.pass||'');if(!/^[a-z0-9_]{3,20}$/.test(u))throw new Error('El usuario debe tener entre 3 y 20 letras minúsculas, números o _.');if(pass.length<8)throw new Error('La contraseña debe tener al menos 8 caracteres.');
    if(!(await users()).some(x=>x.name===u))throw new Error('Ese usuario no está autorizado en data/users.json.');
    const {data,error}=await client.auth.signUp({email:emailFor(u),password:pass,options:{data:{username:u}}});
    if(error)throw new Error(error.message.includes('already registered')?'Esa cuenta ya existe. Inicia sesión.':error.message);
    if(!data.session)throw new Error('Supabase ha creado la cuenta, pero falta confirmar el correo. En Supabase, desactiva la confirmación de email y vuelve a crear la cuenta.');
    localStorage.sess=u;dbc=null;return{me:await view(u)}
  }
  if(r==='logout'){await client.auth.signOut();delete localStorage.sess;dbc=null;return{}}
  const u=cur();if(!u)throw new Error('Inicia sesión');const mine=await view(u);
  if(r==='profile'){
    const p={display:String(b.display||u).trim().slice(0,40)||u,bio:String(b.bio||'').slice(0,300),avatar:b.avatar||mine.avatar,banner:b.banner||mine.banner};
    if(p.avatar.length+p.banner.length>900000)throw new Error('Las imágenes ocupan demasiado. Prueba con fotos más pequeñas.');
    const {data:{user},error:userError}=await client.auth.getUser();if(userError||!user)throw new Error('Tu sesión ha caducado. Vuelve a entrar.');
    const {error}=await client.from('profiles').update({display:p.display,bio:p.bio,avatar:p.avatar,banner:p.banner,updated_at:new Date().toISOString()}).eq('id',user.id);
    if(error)throw new Error('No se pudo guardar el perfil: '+error.message);localStorage.removeItem('prof_'+u);dbc=null;return{me:await view(u)}
  }
  if(r==='forums'&&m==='GET'){const {data,error}=await client.from('forums').select('id,title,description,created_by,created_by_username,created_at').order('created_at',{ascending:false});if(error)throw new Error('No se pudieron cargar los foros: '+error.message);return{forums:data||[]}}
  if(r==='forums'&&m==='POST'){const title=String(b.title||'').trim().slice(0,90),description=String(b.description||'').trim().slice(0,500);if(!title)throw new Error('Pon un nombre al foro');const {data:{user}}=await client.auth.getUser();const {error}=await client.from('forums').insert({title,description,created_by:user.id,created_by_username:u});if(error)throw new Error('No se pudo crear el foro: '+error.message);return{created:true}}
  if(r==='forums'&&m==='DELETE'){const {error}=await client.from('forums').delete().eq('id',String(b.id||''));if(error)throw new Error('No se pudo eliminar el foro: '+error.message);return{deleted:true}}
  if(r==='forum_posts'&&m==='GET'){const {data,error}=await client.from('forum_posts').select('id,forum_id,author_id,author_username,content,image_url,created_at').eq('forum_id',b.forum_id).order('created_at',{ascending:true});if(error)throw new Error('No se pudieron cargar los mensajes: '+error.message);return{posts:data||[]}}
  if(r==='forum_posts'&&m==='POST'){const content=String(b.content||'').trim().slice(0,2000);if(!content&&!b.image)throw new Error('Escribe un mensaje o adjunta una imagen');const {data:{user}}=await client.auth.getUser();let image_url='';if(b.image){if(!(b.image instanceof File)||!b.image.type.startsWith('image/'))throw new Error('Adjunta un archivo de imagen válido');if(b.image.size>5*1024*1024)throw new Error('La imagen no puede superar los 5 MB');const ext=(b.image.name.split('.').pop()||'jpg').replace(/[^a-z0-9]/gi,'').toLowerCase()||'jpg',path=`forum/${user.id}/${crypto.randomUUID()}.${ext}`;const {error:upErr}=await client.storage.from('jj-media').upload(path,b.image,{contentType:b.image.type});if(upErr)throw new Error('No se pudo subir la imagen: '+upErr.message);image_url=client.storage.from('jj-media').getPublicUrl(path).data.publicUrl;}const {error}=await client.from('forum_posts').insert({forum_id:b.forum_id,author_id:user.id,author_username:u,content,image_url});if(error)throw new Error('No se pudo publicar: '+error.message);return{created:true}}
  if(r==='stories'&&m==='GET'){const {data,error}=await client.from('stories').select('id,title,description,content,cover_url,created_at,created_by_username').order('created_at',{ascending:false});if(error)throw new Error('No se pudieron cargar los cuentos: '+error.message);return{stories:data||[]}}
  if(r==='stories'&&m==='POST'){if(mine.role!=='master')throw new Error('Solo master puede publicar cuentos');const title=String(b.title||'').trim().slice(0,140),description=String(b.description||'').trim().slice(0,500),content=String(b.content||'').trim();if(!title||!content)throw new Error('El título y el cuento son obligatorios');let cover_url='';if(b.cover){if(!(b.cover instanceof File)||!b.cover.type.startsWith('image/')||b.cover.size>5*1024*1024)throw new Error('La portada debe ser una imagen de hasta 5 MB');const ext=(b.cover.name.split('.').pop()||'jpg').replace(/[^a-z0-9]/gi,'').toLowerCase()||'jpg',path=`stories/${crypto.randomUUID()}.${ext}`;const {error:upErr}=await client.storage.from('jj-media').upload(path,b.cover,{contentType:b.cover.type});if(upErr)throw new Error('No se pudo subir la portada: '+upErr.message);cover_url=client.storage.from('jj-media').getPublicUrl(path).data.publicUrl;}const {data:{user}}=await client.auth.getUser();const {error}=await client.from('stories').insert({title,description,content,cover_url,created_by:user.id,created_by_username:u});if(error)throw new Error('No se pudo guardar el cuento: '+error.message);return{created:true}}
  if(r==='stories'&&m==='DELETE'){if(mine.role!=='master')throw new Error('Solo master puede eliminar cuentos');const {error}=await client.from('stories').delete().eq('id',b.id);if(error)throw new Error('No se pudo eliminar el cuento: '+error.message);return{deleted:true}}
  if(r==='words'&&m==='GET'){return{words:await allWords()}}
  if(r==='words'&&m==='POST'){
    if(!['teacher','master'].includes(mine.role))throw new Error('No tienes permiso para publicar palabras');
    const cl=(s,n=300)=>String(s||'').trim().slice(0,n),raw=Array.isArray(b.items)&&b.items.length?b.items:[{emoji:b.emoji,jp:b.jp,romaji:[b.reading,b.romaji].map(x=>cl(x)).filter(Boolean).join(' · '),meaning:b.meaning}];
    const items=raw.map(x=>({emoji:cl(x.emoji,16),jp:cl(x.jp,200),romaji:cl(x.romaji,200),meaning:cl(x.meaning,200)})).filter(x=>x.jp||x.meaning);
    if(!items.length||items.some(x=>!x.jp||!x.meaning))throw new Error('Cada línea necesita al menos japonés y traducción');
    const id=Date.now(),entry={id,day:new Date().toLocaleDateString('sv'),ts:new Date().toISOString(),by:u,title:cl(b.title,150),items,jp:items[0].jp,romaji:items[0].romaji,meaning:items[0].meaning,writing:cl(b.writing,500),example:cl(b.example,300),forum:b.forum!==false};
    const {error}=await client.from('words').insert({id,day:entry.day,ts:entry.ts,by_username:u,title:entry.title,items:entry.items,jp:entry.jp,romaji:entry.romaji,meaning:entry.meaning,writing:entry.writing,example:entry.example,forum:entry.forum});
    if(error)throw new Error('No se pudo guardar la palabra en Supabase: '+error.message);
    dbc=null;return{published:true,forum:entry.forum}}
  if(r==='words'&&m==='PATCH'){
    if(!['teacher','master'].includes(mine.role))throw new Error('No tienes permiso para editar publicaciones');
    const id=Number(b.id);if(!Number.isFinite(id))throw new Error('Publicación no válida');
    const cl=(s,n=300)=>String(s||'').trim().slice(0,n);
    const raw=Array.isArray(b.items)?b.items:[];
    const items=raw.map(x=>({emoji:cl(x.emoji,16),jp:cl(x.jp,200),romaji:cl(x.romaji,200),meaning:cl(x.meaning,200)})).filter(x=>x.jp||x.meaning);
    if(!items.length||items.some(x=>!x.jp||!x.meaning))throw new Error('Cada línea necesita japonés y traducción');
    const {error}=await client.from('words').update({title:cl(b.title,150),items,jp:items[0].jp,romaji:items[0].romaji,meaning:items[0].meaning,writing:cl(b.writing,500),example:cl(b.example,300),forum:b.forum!==false}).eq('id',id);
    if(error)throw new Error('No se pudo editar la publicación: '+error.message);
    dbc=null;return{updated:true}}
  if(r==='words'&&m==='DELETE'){
    if(!['teacher','master'].includes(mine.role))throw new Error('No tienes permiso para eliminar publicaciones');
    const id=Number(b.id);if(!Number.isFinite(id))throw new Error('Publicación no válida');
    const {error}=await client.from('words').delete().eq('id',id);
    if(error)throw new Error('No se pudo eliminar la publicación: '+error.message);
    dbc=null;return{deleted:true}}
  if(r==='learned'){
    const {data:{user},error:userError}=await client.auth.getUser();if(userError||!user)throw new Error('Tu sesión ha caducado. Vuelve a entrar.');
    if(m==='GET'){
      const {data,error}=await client.from('learned_words').select('word_id').eq('user_id',user.id);if(error)throw new Error('No se pudo cargar tu progreso: '+error.message);
      const ids=(data||[]).map(x=>Number(x.word_id)),legacy=(jget('learned_'+u)||[]).map(Number).filter(Number.isFinite),missing=legacy.filter(id=>!ids.includes(id));
      if(missing.length){const {error:saveError}=await client.from('learned_words').insert(missing.map(word_id=>({user_id:user.id,word_id})));if(saveError)throw new Error('No se pudo migrar tu progreso anterior: '+saveError.message);localStorage.removeItem('learned_'+u);return{ids:[...new Set([...ids,...missing])]}}
      if(legacy.length)localStorage.removeItem('learned_'+u);
      return{ids}
    }
    const id=Number(b.id);if(!Number.isFinite(id))throw new Error('Palabra no válida');
    const q=b.on?await client.from('learned_words').upsert({user_id:user.id,word_id:id},{onConflict:'user_id,word_id'}):await client.from('learned_words').delete().eq('user_id',user.id).eq('word_id',id);
    if(q.error)throw new Error('No se pudo guardar tu progreso: '+q.error.message);return{}
  }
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
  if(r==='autopub')return{on:false};
  throw new Error('Acción desconocida')}
