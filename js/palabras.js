let f='todas',curWord=null,pr={wid:0,idx:0,hint:false,showAns:false,done:new Set(),val:'',ok:null,msg:''};
// Normaliza kana de ancho completo/medio y espacios, pero mantiene la diferencia entre hiragana y katakana.
const normJa=s=>String(s||'').normalize('NFKC').replace(/[\s\u3000]+/gu,'').trim();
const curPrItem=()=>{const it=wordItems(curWord);return{it,cur:it[pr.idx]||it[0]||{emoji:'',jp:'',romaji:'',meaning:''}}};
// Convierte la lectura con macrones a la secuencia que se teclea en Gboard
// con el teclado japonés QWERTY (romaji). Ej.: Māmā -> maamaa, Arigatō -> arigatou.
function romajiParaTeclado(reading){
  return String(reading||'').trim().normalize('NFC').replace(/[ĀāĪīŪūĒēŌō]/g,ch=>({Ā:'AA',ā:'aa',Ī:'II',ī:'ii',Ū:'UU',ū:'uu',Ē:'EE',ē:'ee',Ō:'OU',ō:'ou'}[ch]||ch)).toLowerCase();
}
function pracHintText(cur){
  const p=[];
  if(pr.hint&&cur.romaji)p.push('En Gboard (japonés QWERTY), escribe: '+romajiParaTeclado(cur.romaji));
  if(pr.showAns)p.push('Respuesta: '+cur.jp);
  return p.length?p.join(' · '):(pr.hint&&!cur.romaji?'Esta palabra no tiene lectura guardada; usa «Ver respuesta»':'Activa «Ver pista» para ver qué escribir en Gboard');
}
function pracHtml(){
  const{it,cur}=curPrItem(),allOk=it.length>1&&pr.done.size===it.length;
  return `<section class="box prac" id="prac"><h2>Practicar escritura</h2>
  ${it.length>1?`<div class="chips" id="pchips" role="group" aria-label="Elige palabra">${it.map((x,i)=>`<button type="button" data-pi="${i}" aria-pressed="${i===pr.idx}">${x.emoji?esc(x.emoji)+' ':''}${esc(x.meaning)}${pr.done.has(i)?' ✓':''}</button>`).join('')}</div>`:''}
  <div class="prac-q" id="pq"><p class="prac-mean">${cur.emoji?`<span>${esc(cur.emoji)}</span> `:''}<b>${esc(cur.meaning)}</b></p><p class="hint" id="phint">${esc(pracHintText(cur))}</p></div>
  <form id="pfrm" autocomplete="off"><label for="pinput">Escribe en japonés (con teclado japonés QWERTY)</label><div class="prac-in"><input id="pinput" type="text" lang="ja" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Escribe en romaji o selecciona el kana/kanji sugerido…" value="${esc(pr.val)}"><button type="submit" class="pri" id="pbtn">${pr.ok&&it.length>1?'Siguiente →':'Comprobar'}</button></div><p class="hint prac-explain">Escribe con letras latinas usando Gboard en japonés QWERTY y selecciona la conversión correcta. La app comprueba los caracteres japoneses finales; no reconoce trazos dibujados a mano.</p></form>
  <p id="pstatus" class="prac-st" role="status" data-ok="${pr.ok===null?'':pr.ok?'si':'no'}">${esc(allOk&&pr.ok?`¡Genial! Has escrito todas (${it.length}/${it.length}) ✓`:pr.msg)}</p>
  <div class="row prac-ctl"><button type="button" class="sec" data-say="${esc(cur.jp)}">🔊 Escuchar</button><button type="button" class="sec" data-phint aria-pressed="${pr.hint}">${pr.hint?'Ocultar pista':'Ver pista'}</button><button type="button" class="sec" data-pans aria-pressed="${pr.showAns}">${pr.showAns?'Ocultar respuesta':'Ver respuesta'}</button>${it.length>1?`<button type="button" class="sec" data-pnext>Siguiente →</button>`:`<button type="button" class="sec" data-pretry>Limpiar</button>`}</div></section>`}
function syncPracUI(){
  const{it,cur}=curPrItem(),allOk=it.length>1&&pr.done.size===it.length;
  const st=$('#pstatus'),btn=$('#pbtn'),hint=$('#phint'),ch=$('#pchips');
  if(st){st.dataset.ok=pr.ok===null?'':pr.ok?'si':'no';st.textContent=allOk&&pr.ok?`¡Genial! Has escrito todas (${it.length}/${it.length}) ✓`:pr.msg}
  if(btn)btn.textContent=pr.ok&&it.length>1?'Siguiente →':'Comprobar';
  if(hint)hint.textContent=pracHintText(cur);
  if(ch)ch.innerHTML=it.map((x,i)=>`<button type="button" data-pi="${i}" aria-pressed="${i===pr.idx}">${x.emoji?esc(x.emoji)+' ':''}${esc(x.meaning)}${pr.done.has(i)?' ✓':''}</button>`).join('');
  const bh=$('[data-phint]'),ba=$('[data-pans]');
  if(bh){bh.setAttribute('aria-pressed',pr.hint);bh.textContent=pr.hint?'Ocultar pista':'Ver pista'}
  if(ba){ba.setAttribute('aria-pressed',pr.showAns);ba.textContent=pr.showAns?'Ocultar respuesta':'Ver respuesta'}}
function goPracItem(idx){
  pr.idx=idx;pr.val='';pr.ok=null;pr.msg='';pr.showAns=false;
  const{cur}=curPrItem(),pq=$('#pq'),inp=$('#pinput'),sayB=$('#prac [data-say]');
  if(pq)pq.innerHTML=`<p class="prac-mean">${cur.emoji?`<span>${esc(cur.emoji)}</span> `:''}<b>${esc(cur.meaning)}</b></p><p class="hint" id="phint">${esc(pracHintText(cur))}</p>`;
  if(sayB)sayB.dataset.say=cur.jp;
  if(inp){inp.value='';inp.focus()}
  syncPracUI()}
function checkPrac(submit){
  const{cur}=curPrItem(),val=pr.val;
  if(!val.trim()){pr.ok=submit?false:null;pr.msg=submit?'Escribe la palabra en japonés con tu teclado.':'';return syncPracUI()}
  if(normJa(val)===normJa(cur.jp)){pr.ok=true;pr.msg='¡Correcto! ✓';pr.done.add(pr.idx);return syncPracUI()}
  if(submit){pr.ok=false;pr.msg='Todavía no coincide. Revisa la pista o inténtalo de nuevo.';return syncPracUI()}
  if(pr.ok!==null){pr.ok=null;pr.msg='';syncPracUI()}}
function initPrac(){
  const inp=$('#pinput');if(!inp||inp.dataset.ok)return;inp.dataset.ok='1';let comp=false;
  inp.addEventListener('compositionstart',()=>{comp=true});
  inp.addEventListener('compositionend',()=>{comp=false;pr.val=inp.value;checkPrac(false)});
  inp.addEventListener('input',e=>{pr.val=inp.value;if(!comp&&!e.isComposing)checkPrac(false)})}
start('palabras',async me=>{
  const{words}=await api('words'),L=new Set((await api('learned')).ids),id=+location.hash.slice(1);
  if(id){const w=words.find(x=>x.id===id);curWord=w||null;if(w&&pr.wid!==w.id)pr={wid:w.id,idx:0,hint:false,showAns:false,done:new Set(),val:'',ok:null,msg:''};
    return `<a class="btn" href="#">← Volver a la lista</a>`+(w?card(w,L,me.role==='teacher')+pracHtml():'')}
  curWord=null;const A=words.filter(w=>f==='todas'||(f==='aprendidas')===L.has(w.id));
  return `<h1>Palabras</h1><p class="hint">Has aprendido ${L.size} de ${words.length}.</p><div class="chips">${[['todas','Todas'],['aprendidas','Aprendidas'],['pendientes','Por aprender']].map(([k,n])=>`<button data-f="${k}" aria-pressed="${k===f}">${n}</button>`).join('')}</div>
  <div class="list">${A.map(w=>{const it=wordItems(w),lbl=w.title?`<b>${esc(w.title)}</b> <span class="hint">(${it.map(x=>esc(x.jp)).join(', ')})</span>`:`<b lang="ja">${esc(it[0]?.jp||'')}</b> · ${esc(it[0]?.meaning||'')}`;return `<a class="item" href="#${w.id}"><span>${lbl}</span><span>${L.has(w.id)?'✓':''}</span></a>`}).join('')||'<p>No hay palabras en este grupo.</p>'}</div>`;
},(v,redo)=>{
  initPrac();v.addEventListener('rendered',initPrac);
  addEventListener('hashchange',async()=>{await redo();anim(v)});
  v.addEventListener('submit',async e=>{if(e.target.matches('[data-word-edit-form]')){e.preventDefault();try{await saveWordEdit(e.target,redo)}catch(er){toast(er.message)}return}if(e.target.id!=='pfrm')return;e.preventDefault();const{it}=curPrItem();
    if(pr.ok&&it.length>1)return goPracItem((pr.idx+1)%it.length);
    pr.val=$('#pinput')?.value||'';checkPrac(true)});
  v.addEventListener('click',async e=>{
    const b=e.target.closest('button');
    if(b){
      if(b.dataset.f){f=b.dataset.f;return redo()}
      if(b.dataset.pi!==undefined)return goPracItem(+b.dataset.pi);
      if(b.dataset.phint!==undefined){pr.hint=!pr.hint;return syncPracUI()}
      if(b.dataset.pans!==undefined){pr.showAns=!pr.showAns;return syncPracUI()}
      if(b.dataset.pnext!==undefined){const{it}=curPrItem();return goPracItem((pr.idx+1)%it.length)}
      if(b.dataset.pretry!==undefined)return goPracItem(pr.idx)}
    try{await onCard(e,redo)}catch(er){toast(er.message)}})});
