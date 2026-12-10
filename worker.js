// Cloudflare Worker: autentica con las credenciales de data/users.json y escribe
// únicamente data/users/<usuario>.json en el repositorio configurado.
const cors = origin => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Vary': 'Origin'
});
const json = (data, status, origin) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) }
});
const bytesToBase64 = bytes => { let binary=''; for(let i=0;i<bytes.length;i+=0x8000) binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000)); return btoa(binary); };
const b64url = bytes => bytesToBase64(new Uint8Array(bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const fromB64url = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
async function sign(value, secret) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), {name:'HMAC',hash:'SHA-256'}, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value)));
}
async function makeToken(user, env) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({sub:user, exp:Date.now()+30*86400000})));
  return payload+'.'+await sign(payload, env.SESSION_SECRET);
}
async function verifyToken(request, env) {
  const raw = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i,'');
  const [payload, signature] = raw.split('.');
  if (!payload || !signature || signature !== await sign(payload, env.SESSION_SECRET)) return null;
  try { const data=JSON.parse(new TextDecoder().decode(fromB64url(payload))); return data.exp>Date.now()?data.sub:null; } catch { return null; }
}
async function github(path, env, options={}) {
  const url=`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/${path}`;
  return fetch(url+(options.ref?'?ref='+encodeURIComponent(options.ref):''), { ...options, headers: {
    'Accept':'application/vnd.github+json', 'Authorization':'Bearer '+env.GITHUB_TOKEN,
    'X-GitHub-Api-Version':'2022-11-28', 'User-Agent':'japones-juntos-worker', ...(options.headers||{})
  }});
}
async function loadUsers(env) {
  const r=await github('data/users.json',env,{ref:env.GITHUB_BRANCH});
  if(!r.ok) throw new Error('No se pudo leer data/users.json en GitHub');
  const item=await r.json();
  const bytes=Uint8Array.from(atob(item.content.replace(/\n/g,'')),c=>c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)).users||[];
}
async function verifyPassword(password, entry) {
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const salt=Uint8Array.from(atob(entry.salt),c=>c.charCodeAt(0));
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:200000,hash:'SHA-256'},key,256);
  const hash=[...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,'0')).join('');
  return hash===entry.hash;
}
async function saveProfile(user, profile, env) {
  const path=`data/users/${user}.json`;
  let existing={}, sha;
  const get=await github(path,env,{ref:env.GITHUB_BRANCH});
  if(get.ok){const item=await get.json();sha=item.sha;const bytes=Uint8Array.from(atob(item.content.replace(/\n/g,'')),c=>c.charCodeAt(0));existing=JSON.parse(new TextDecoder().decode(bytes));}
  else if(get.status!==404) throw new Error('GitHub no permitió leer el perfil');
  const file={...existing,user,display:profile.display,bio:profile.bio,avatar:profile.avatar,banner:profile.banner};
  const content=bytesToBase64(new TextEncoder().encode(JSON.stringify(file,null,1))); 
  const put=await github(path,env,{method:'PUT',body:JSON.stringify({message:`Actualiza perfil de ${user}`,content,sha,branch:env.GITHUB_BRANCH})});
  if(!put.ok){const detail=await put.json().catch(()=>({}));throw new Error(detail.message||'GitHub no pudo publicar el archivo');}
  return file;
}
export default {
  async fetch(request, env) {
    const origin=request.headers.get('Origin')||'';
    if(origin!==env.ALLOWED_ORIGIN) return new Response('Origen no permitido',{status:403});
    if(request.method==='OPTIONS') return new Response(null,{status:204,headers:cors(origin)});
    if(request.method!=='POST') return json({error:'Método no permitido'},405,origin);
    if(!env.GITHUB_TOKEN||!env.GITHUB_OWNER||!env.GITHUB_REPO||!env.GITHUB_BRANCH||!env.SESSION_SECRET) return json({error:'Falta configurar los secretos del Worker'},500,origin);
    const url=new URL(request.url);
    let body;try{body=await request.json()}catch{return json({error:'JSON no válido'},400,origin)}
    try {
      if(url.pathname==='/login') {
        const user=String(body.user||'').trim().toLowerCase();
        if(!/^[a-z0-9_-]{1,32}$/.test(user)) return json({error:'Usuario no válido'},400,origin);
        const entry=(await loadUsers(env)).find(x=>x.name===user);
        if(!entry||!await verifyPassword(String(body.pass||''),entry)) return json({error:'Usuario o contraseña incorrectos'},401,origin);
        return json({token:await makeToken(user,env)},200,origin);
      }
      if(url.pathname==='/profile') {
        const user=await verifyToken(request,env);
        if(!user) return json({error:'Sesión caducada. Vuelve a iniciar sesión.'},401,origin);
        const p=body.profile||{};
        const profile={display:String(p.display||user).trim().slice(0,40)||user,bio:String(p.bio||'').slice(0,300),avatar:String(p.avatar||''),banner:String(p.banner||'')};
        if(profile.avatar.length+profile.banner.length>650000) return json({error:'Las imágenes ocupan demasiado para un archivo de GitHub. Reduce el tamaño de la foto o del banner.'},413,origin);
        const file=await saveProfile(user,profile,env);
        return json({ok:true,file},200,origin);
      }
      return json({error:'Ruta no encontrada'},404,origin);
    } catch(e) { return json({error:e.message||'Error interno'},500,origin); }
  }
};
