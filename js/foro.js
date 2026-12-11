start('foro',async me=>{
  const{posts}=await api('posts');
  return `<h1>Foro</h1><form id="pf"><label>Escribe un mensaje<textarea name="text" maxlength="500" required></textarea></label><button class="pri">Enviar</button></form>
  <p class="hint">Tus mensajes se guardan en este navegador. Para que tu pareja los vea (o deje de ver uno que has borrado), comparte tu archivo desde Perfil.</p>`+
  (posts.map(p=>`<div class="post">${av(p.author?.avatar)}<div style="flex:1;min-width:0"><b>${esc(p.author?.display||p.user)}</b> <span class="hint">${new Date(p.ts).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'})}</span><p>${esc(p.text)}</p><button class="sec" type="button" data-copy-message="${encodeURIComponent(p.text)}">Copiar mensaje completo</button></div>${p.user===me.user?`<button class="del" data-del="${esc(p.id)}" aria-label="Borrar mensaje">Borrar</button>`:''}</div>`).join('')||'<p>Aún no hay mensajes. Escribe el primero.</p>');
},(v,redo)=>{
  v.addEventListener('submit',async e=>{e.preventDefault();try{await api('posts','POST',Object.fromEntries(new FormData(e.target)));redo()}catch(er){toast(er.message)}});
  v.addEventListener('click',async e=>{const cp=e.target.closest('[data-copy-message]');if(cp){await copyText(decodeURIComponent(cp.dataset.copyMessage));return}const b=e.target.closest('[data-del]');if(!b||!confirm('¿Borrar este mensaje?'))return;try{await api('posts','DELETE',{id:b.dataset.del});toast('Mensaje borrado');redo()}catch(er){toast(er.message)}});
});
