// Utilidades comunes: tema, cabecera, tarjeta de palabra y arranque de cada página.
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.append(t)}t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,5000)};
const say=t=>{try{const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';speechSynthesis.cancel();speechSynthesis.speak(u)}catch{toast('Tu navegador no puede leer en voz alta')}};
const av=(u,c='av')=>u?`<img class="${c}" src="${u}" alt="">`:`<div class="${c} ph"></div>`;
const FONDOS=[['olas','Olas'],['shoji','Shoji'],['puntos','Puntos'],['bambu','Bambú'],['liso','Liso']];
const anim=v=>{document.documentElement.style.setProperty('--dx',0);v.classList.remove('entra');void v.offsetWidth;v.classList.add('entra')};
const TEMAS=[['indigo','Índigo','#2C5A87'],['sakura','Sakura','#B03A62'],['matcha','Matcha','#4A7530'],['yoru','Noche','#7FB2E8'],['sumi','Tinta (contraste alto)','#000000']];
function getTema(){const u=cur();if(!u)return{};if(!localStorage['tema_'+u]&&localStorage.tema){localStorage['tema_'+u]=localStorage.tema;delete localStorage.tema}return jget('tema_'+u)||{}}
function setTema(t){const u=cur();if(u){jset('tema_'+u,t);if(typeof syncAppearance==='function')syncAppearance()}}
function getFondoImg(){const u=cur();if(!u)return'';if(!localStorage['fondo_img_'+u]&&localStorage.fondo_img){localStorage['fondo_img_'+u]=localStorage.fondo_img;delete localStorage.fondo_img}return localStorage['fondo_img_'+u]||''}
function setFondoImg(d){const u=cur();if(!u)return;if(d)localStorage['fondo_img_'+u]=d;else delete localStorage['fondo_img_'+u];if(typeof syncAppearance==='function')syncAppearance()}
function aplicarTema(){const t=getTema(),h=document.documentElement,d=h.dataset,s=h.style;
  d.tema=t.paleta||'indigo';d.fuente=t.fuente||'sans';d.tam=t.tam||'m';d.cuad=t.cuad===false?'no':'si';const fd=t.fondo||(t.ola===false?'liso':'olas'),img=getFondoImg();d.fondo=fd==='imagen'&&!img?'olas':fd;s.setProperty('--fo',t.fo??1);if(img)s.setProperty('--img',`url("${img}")`);else s.removeProperty('--img');if(d.fondo!=='liso'&&d.fondo!=='imagen')s.setProperty('--patron',`var(--p-${d.fondo})`);else s.removeProperty('--patron');d.mov=t.mov?'no':'si';
  if(t.acc){const n=parseInt(t.acc.slice(1),16),l=((n>>16)*.299+(n>>8&255)*.587+(n&255)*.114)/255;s.setProperty('--acc',t.acc);s.setProperty('--on-acc',l>.6?'#111':'#fff');s.setProperty('--acc2','color-mix(in srgb,'+t.acc+' 18%,var(--card))');s.setProperty('--wave','color-mix(in srgb,'+t.acc+' 16%,transparent)')}
  else['--acc','--on-acc','--acc2','--wave'].forEach(k=>s.removeProperty(k))}
const NAV=[['hoy','Hoy'],['palabras','Palabras'],['foro','Foro'],['perfil','Perfil'],['ajustes','Ajustes']];
async function start(page,render,bind){
  aplicarTema();if(!localStorage.sess)return location.replace('index.html');
  let dx=0;try{dx=+sessionStorage.dir||0;sessionStorage.removeItem('dir')}catch{}document.documentElement.style.setProperty('--dx',dx);
  // La cabecera se dibuja al instante (con el nombre guardado) para que no parpadee al cambiar de página
  document.body.dataset.page=page;
  document.body.innerHTML=`<header><div class="brand"><span class="hanko">日</span><b>日本語 juntos</b><span class="who">${esc(localStorage['nombre_'+localStorage.sess]||localStorage.sess||'')}</span></div><nav aria-label="Secciones">${NAV.map(([k,n])=>`<a href="${k}.html" ${k===page?'aria-current="page"':''}>${n}</a>`).join('')}</nav></header><main id="v"></main>`;
  const v=$('#v');let me;
  try{me=(await api('me')).me}catch(e){v.innerHTML=`<div class="box"><p>${esc(e.message)}</p></div>`;v.className='entra';return}
  if(!me)return location.replace('index.html');
  aplicarTema();
  localStorage['nombre_'+me.user]=me.display;$('.who').textContent=me.display;
  const redo=async()=>{try{v.innerHTML=await render(me);v.dispatchEvent(new Event('rendered'))}catch(e){v.innerHTML=`<div class="box"><p>${esc(e.message)}</p></div>`}};
  await redo();v.className='entra';bind&&bind(v,redo,me)}
// Al cambiar de página: el contenido sale deslizándose suavemente y la página nueva entra desde el mismo lado
document.addEventListener('click',e=>{const a=e.target.closest('a[href$=".html"]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.button||a.target==='_blank')return;
  const v=$('#v'),ks=NAV.map(x=>x[0]),to=ks.indexOf(a.getAttribute('href').replace('.html','')),from=ks.indexOf(document.body.dataset.page||'');
  if(!v||to<0||to===from||document.documentElement.dataset.mov==='no'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  e.preventDefault();const dir=to>from?1:-1;try{sessionStorage.dir=dir}catch{}document.documentElement.style.setProperty('--dx',dir);
  v.classList.remove('entra');v.classList.add('saliendo');setTimeout(()=>{location.href=a.href},170)});
addEventListener('pageshow',e=>{const v=$('#v');if(v&&e.persisted){document.documentElement.style.setProperty('--dx',0);v.classList.remove('saliendo');v.classList.add('entra')}});
const card=(w,L)=>{const it=wordItems(w),allSay=it.map(x=>x.jp).filter(Boolean).join('、');
  const body=it.length===1
    ?`<div class="grid" lang="ja">${it[0].emoji?`<span class="wem-lg">${esc(it[0].emoji)}</span> `:''}${esc(it[0].jp)}</div>
      <p class="read">${it[0].romaji?`<span>${esc(it[0].romaji)}</span> <span class="wsep">=</span> `:''}<b>${esc(it[0].meaning)}</b></p>`
    :`<div class="wlist">${it.map(x=>`<div class="wrow">${x.emoji?`<span class="wem">${esc(x.emoji)}</span>`:''}<span class="wtxt"><b class="wjp" lang="ja">${esc(x.jp)}</b>${x.romaji?` <span class="wsep">=</span> <span class="wrom">${esc(x.romaji)}</span>`:''}${x.meaning?` <span class="wsep">=</span> <span class="wmean">${esc(x.meaning)}</span>`:''}</span><button class="sec say1" data-say="${esc(x.jp)}" aria-label="Escuchar ${esc(x.jp)}">🔊</button></div>`).join('')}</div>`;
  return `<article class="word">${w.title?`<h2 class="wtitle">${esc(w.title)}</h2>`:''}${body}
<div class="row"><button class="sec" data-say="${esc(allSay)}">${it.length>1?'Escuchar todo':'Escuchar'}</button><button class="${L.has(w.id)?'ok':'pri'}" data-learn="${w.id}">${L.has(w.id)?'Aprendida ✓':'Marcar como aprendida'}</button></div>
${w.writing?`<section><h3>Cómo se escribe</h3><p>${esc(w.writing)}</p></section>`:''}${w.example?`<section><h3>Ejemplo</h3><p lang="ja">${esc(w.example)}</p></section>`:''}<p class="hint">${esc(w.day)}</p></article>`};
async function onCard(e,redo){const b=e.target.closest('button');if(!b)return;
  if(b.dataset.say!==undefined)return say(b.dataset.say);
  if(b.dataset.learn){const id=+b.dataset.learn,on=!(await api('learned')).ids.includes(id);await api('learned','POST',{id,on});redo()}}
