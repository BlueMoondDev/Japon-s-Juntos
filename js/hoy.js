const rowHtml=(x={})=>`<div class="wedit"><input class="eem" value="${esc(x.emoji||'')}" placeholder="🌆" maxlength="8" aria-label="Emoji"><input class="ejp" lang="ja" value="${esc(x.jp||'')}" placeholder="こんにちは" required aria-label="Japonés o kanji"><input class="erom" value="${esc(x.romaji||'')}" placeholder="Kon'nichiwa" aria-label="Cómo se escribe con teclado normal"><input class="emean" value="${esc(x.meaning||'')}" placeholder="Buenas tardes" required aria-label="Traducción"><button type="button" class="sec wdel" aria-label="Quitar línea">✕</button></div>`;
function parseBlock(txt){
  let title='';const items=[];
  for(const l of String(txt||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean)){
    if(!l.includes('=')){if(!title&&!items.length)title=l;continue}
    const ps=l.split('=').map(s=>s.trim());let left=ps[0],emoji='';
    const m=left.match(/^(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)\s+(.+)$/u);
    if(m){emoji=m[1];left=m[2].trim()}
    const romaji=ps.length>=3?ps[1]:'',meaning=ps.length>=3?ps.slice(2).join(' = '):(ps[1]||'');
    if(left||meaning)items.push({emoji,jp:left,romaji,meaning})}
  return{title,items}}
start('hoy',async me=>{
  const{words}=await api('words'),L=new Set((await api('learned')).ids),w=words[0],t=me.role==='teacher',auto=(await api('autopub')).on;
  return `<h1>Palabras del día</h1><p class="hint">Aquí puedes aprender todas las palabras publicadas, incluidas las de días anteriores.</p>`+(words.length?words.map(x=>card(x,L,me.role==='teacher')).join(''):`<div class="box"><p>Todavía no hay ninguna palabra. ${t?'Añade la primera aquí abajo.':'Pronto aparecerá la primera.'}</p></div>`)+
  (t?`<details class="box" ${w?'':'open'}><summary>Añadir palabra del día</summary><form id="wf">
  <label>Título o día (opcional)<input name="title" placeholder="DIA 1: SALUDOS SEGÚN LA HORA"></label>
  <details class="wpaste"><summary>Pegar lista rápida (opcional)</summary><p class="hint">Pega un bloque con el formato: <code>🌆 こんにちは = Kon'nichiwa = Buenas tardes</code></p><textarea id="wpaste" placeholder="DIA 1: SALUDOS SEGÚN LA HORA&#10;🌆 こんにちは = Kon'nichiwa = Buenas tardes&#10;🌅 おはよう = Ohayō = Buenos dias"></textarea><button type="button" class="sec" data-parse>Rellenar desde texto</button></details>
  <div class="wedit-head"><span>Emoji</span><span>Japonés / Kanji</span><span>Teclado normal</span><span>Traducción</span><span></span></div>
  <div id="wrows">${rowHtml()}</div>
  <div class="row"><button type="button" class="sec" data-add>+ Añadir otra línea</button></div>
  <details><summary>Nota o ejemplo (opcional)</summary><label>Cómo se escribe / truco<textarea name="writing"></textarea></label><label>Frase de ejemplo<input name="example" lang="ja"></label></details>
  <label><input type="checkbox" name="forum" checked>Publicar también en el foro automáticamente</label>
  <button class="pri">Añadir palabra</button></form>
  <p class="hint">${auto?'La palabra se publica sola en la web.':'Las palabras se guardan en la base de datos de Supabase y estarán disponibles en todos tus dispositivos.'}</p>${auto?'':'<button class="sec" data-dl="words">Descargar words.json</button>'}</details>`:'');
},(v,redo)=>{
  v.addEventListener('click',async e=>{try{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.dl){await api('download','POST',{what:'words'});return}
    if(b.dataset.add!==undefined){$('#wrows').insertAdjacentHTML('beforeend',rowHtml());return}
    if(b.classList.contains('wdel')){const rs=[...v.querySelectorAll('#wrows .wedit')],row=b.closest('.wedit');if(rs.length>1)row.remove();else row.querySelectorAll('input').forEach(i=>i.value='');return}
    if(b.dataset.parse!==undefined){const p=parseBlock($('#wpaste')?.value);if(!p.items.length&&!p.title)return toast('Pega primero líneas con formato palabra = teclado = traducción');if(p.title)$('#wf [name=title]').value=p.title;if(p.items.length)$('#wrows').innerHTML=p.items.map(rowHtml).join('');toast('Lista cargada, revísala y pulsa Añadir palabra');return}
    await onCard(e,redo)}catch(er){toast(er.message)}});
  v.addEventListener('submit',async e=>{e.preventDefault();try{
    const f=e.target;if(f.matches('[data-word-edit-form]'))return await saveWordEdit(f,redo);
    const items=[...f.querySelectorAll('#wrows .wedit')].map(r=>({emoji:r.querySelector('.eem').value,jp:r.querySelector('.ejp').value,romaji:r.querySelector('.erom').value,meaning:r.querySelector('.emean').value}));
    const r=await api('words','POST',{title:f.title.value,items,writing:f.writing.value,example:f.example.value,forum:f.forum.checked});
    const fb=r.forum?' y añadida al foro':'';
    toast(`Palabra guardada en Supabase${fb}. Ya está disponible en los demás dispositivos.`);dbc=null;redo()}catch(er){toast(er.message)}});
});
