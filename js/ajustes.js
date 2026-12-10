const OPT=(v,a)=>a.map(([k,n])=>`<option value="${k}" ${k===v?'selected':''}>${n}</option>`).join('');
start('ajustes',async me=>{
  const t=getTema(),auto=(await api('autopub')).on,img=!!getFondoImg(),fd=t.fondo==='imagen'&&!img?'olas':(t.fondo||(t.ola===false?'liso':'olas')),LF=[...FONDOS,...(img?[['imagen','Mi imagen']]:[])];
  return `<h1>Ajustes</h1><div class="box"><h2>Apariencia</h2><p class="hint">Se guarda solo para tu usuario en este dispositivo.</p>
  <h3>Colores</h3><div class="swatches">${TEMAS.map(([k,n,c])=>`<button class="sw" data-p="${k}" aria-pressed="${(t.paleta||'indigo')===k}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>
  <label>Color de acento propio (opcional)<input type="color" id="acc" value="${t.acc||'#2c5a87'}"></label><button class="sec" data-noacc>Quitar color propio</button>
  <label>Letra<select id="fuente">${OPT(t.fuente||'sans',[['sans','Redondeada y clara'],['mincho','Clásica (mincho)'],['legible','Muy legible']])}</select></label>
  <label>Tamaño del texto<select id="tam">${OPT(t.tam||'m',[['s','Pequeño'],['m','Normal'],['l','Grande'],['xl','Muy grande']])}</select></label>
  <label><input type="checkbox" id="cuad" ${t.cuad===false?'':'checked'}>Cuadrícula de escritura en la palabra</label>
  <h3>Fondo</h3><div class="swatches">${LF.map(([k,n])=>`<button class="sw" data-fondo="${k}" aria-pressed="${fd===k}"><span class="fp" data-f="${k}" ${k!=='liso'&&k!=='imagen'?`style="background:var(--p-${k}) var(--bg)"`:''}></span>${n}</button>`).join('')}</div>
  <label>Importar mi propia imagen de fondo<input type="file" id="bgimg" accept="image/*"></label>${img?'<button class="sec" data-nobg>Quitar mi imagen</button>':''}
  <label>Intensidad del fondo<input type="range" id="fo" min="10" max="100" value="${Math.round((t.fo??1)*100)}"></label>
  <label><input type="checkbox" id="mov" ${t.mov?'checked':''}>Sin animaciones (más calma)</label></div>`+
  (me.role==='teacher'?`<div class="box"><h2>Publicación automática de palabras</h2><p>${auto?'<b>Activada en este dispositivo.</b> Las palabras que añadas se publican solas.':'Desactivada. Si la activas, las palabras se publican solas, sin subir archivos.'}</p>
  ${auto?'<button class="sec" data-quitar>Desactivar</button>':`<details><summary>Cómo activarla (una vez)</summary><ol><li>En GitHub: tu foto → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.</li><li>Repositorio: solo este. Permiso: <b>Contents → Read and write</b>. Caducidad: la más larga.</li><li>Pega el token aquí. Se guarda solo en este navegador, no en el repositorio.</li></ol>
  <form id="tk"><label>Token<input name="t" type="password" autocomplete="off" required></label><button class="pri">Activar</button></form></details>`}</div>`:'')+
  `<div class="box"><button class="sec" data-out>Cerrar sesión</button></div>`;
},(v,redo)=>{
  const set=(k,x)=>{const t=getTema();if(x===undefined)delete t[k];else t[k]=x;setTema(t);aplicarTema()};
  v.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.p){set('paleta',d.p);set('acc');return redo()}
    if(d.fondo){set('fondo',d.fondo);return redo()}
    if(d.nobg!==undefined){setFondoImg();if(getTema().fondo==='imagen')set('fondo','olas');else aplicarTema();return redo()}
    if(d.noacc!==undefined){set('acc');return redo()}
    if(d.out!==undefined){await api('logout','POST');return location.replace('index.html')}
    if(d.quitar!==undefined){await api('token','POST',{clear:1});toast('Publicación automática desactivada');redo()}});
  v.addEventListener('input',e=>{const i=e.target;if(i.id==='acc')set('acc',i.value);else if(i.id==='fo')set('fo',i.value/100)});
  v.addEventListener('change',e=>{const i=e.target;if(i.id==='fuente'||i.id==='tam')set(i.id,i.value);else if(['cuad'].includes(i.id))set(i.id,i.checked);else if(i.id==='mov')set('mov',i.checked)});
  v.addEventListener('change',async e=>{if(e.target.id!=='bgimg'||!e.target.files[0])return;try{const d=await shrink(e.target.files[0],1600);if(!d)throw new Error('No pude leer esa imagen');
    try{setFondoImg(d)}catch{throw new Error('La imagen es demasiado grande para guardarla. Prueba con otra más pequeña')}
    set('fondo','imagen');if(getTema().fo===undefined)set('fo',.5);redo();toast('Fondo cambiado')}catch(er){toast(er.message)}finally{e.target.value=''}});
  v.addEventListener('submit',async e=>{e.preventDefault();try{await api('token','POST',{t:new FormData(e.target).get('t')});toast('Publicación automática activada');redo()}catch(er){toast(er.message)}});
});
