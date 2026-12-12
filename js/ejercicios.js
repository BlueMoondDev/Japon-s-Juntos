// Generador de fichas de traducción a partir de expresiones completas guardadas en Supabase.
// No crea vocabulario: solo utiliza equivalencias ya publicadas en los días seleccionados.
const dayKey=w=>{
  const title=String(w.title||'');
  const m=title.match(/\bD[IÍ]A\s*0*(\d+)\b/i);
  return m?`Día ${Number(m[1])}`:(w.day?`Fecha ${w.day}`:'Sin fecha');
};
const cleanText=s=>String(s||'').trim().replace(/\s+/g,' ');
const COMPLETE_EXPRESSIONS=new Set([
  'hola','buenos días','buenas tardes','buenas noches','adiós','hasta luego','hasta mañana',
  'gracias','muchas gracias','de nada','por favor','perdón','lo siento','encantado','encantada',
  '¿cómo estás?','¿cómo está?','¿qué tal?','¿cómo te llamas?','me llamo','mucho gusto'
]);
function isCompleteExpression(item){
  const es=cleanText(item.meaning),jp=cleanText(item.jp);
  if(!es||!jp)return false;
  const normalized=es.toLocaleLowerCase('es');
  // Una expresión se admite si ya está formulada como oración/pregunta en la base,
  // o si es una fórmula conversacional completa y conocida (sin añadir palabras).
  const hasSentencePunctuation=/[.!?。！？…]$/.test(es);
  const hasMultipleWords=es.split(/\s+/).filter(Boolean).length>=2;
  return (hasSentencePunctuation&&hasMultipleWords)||COMPLETE_EXPRESSIONS.has(normalized);
}
const PRONOUNS={
  'yo':{es:'Yo',verb:'soy',jp:'は'},
  'tú':{es:'Tú',verb:'eres',jp:'は'},
  'tu':{es:'Tú',verb:'eres',jp:'は'},
  'él':{es:'Él',verb:'es',jp:'は'},
  'el':{es:'Él',verb:'es',jp:'は'},
  'ella':{es:'Ella',verb:'es',jp:'は'},
  'usted':{es:'Usted',verb:'es',jp:'は'}
};
// Lista conservadora: solo se usan como predicado sustantivos cuyo significado
// está identificado de forma inequívoca. Lo demás no se fuerza a una categoría.
const NOUN_MEANINGS=new Set([
  'estudiante','profesor','profesora','maestro','maestra','doctor','doctora','médico','médica',
  'amigo','amiga','persona','niño','niña','hombre','mujer','gato','perro','libro','agua','comida',
  'café','té','casa','escuela','universidad','país','familia','madre','padre','hermano','hermana',
  'japonés','japonesa','español','española','empleado','empleada','ingeniero','ingeniera',
  'estudiante de japonés','estudiante de español'
]);
function vocabItem(it){return {es:cleanText(it.meaning),jp:cleanText(it.jp)};}
function collectExercises(words,selectedKeys){
  const pool=[],lexicon=[];
  for(const w of words){
    if(!selectedKeys.has(dayKey(w)))continue;
    for(const it of wordItems(w)){
      const item=vocabItem(it);
      if(!item.es||!item.jp)continue;
      lexicon.push(item);
      if(isCompleteExpression({meaning:item.es,jp:item.jp}))pool.push(item);
    }
  }
  const norm=s=>cleanText(s).toLocaleLowerCase('es').replace(/[¿?¡!.,。！？…]/g,'');
  const findMeaning=meaning=>lexicon.find(x=>norm(x.es)===meaning);
  const nouns=lexicon.filter(x=>NOUN_MEANINGS.has(norm(x.es)));
  // Oraciones de identificación: las palabras de contenido (pronombre y sustantivo)
  // deben existir en el vocabulario elegido. Solo se añaden cópulas/partículas gramaticales.
  for(const p of lexicon){
    const pron=PRONOUNS[norm(p.es)];
    if(!pron)continue;
    for(const n of nouns){
      if(n===p)continue;
      pool.push({es:`${pron.es} ${pron.verb} ${n.es}.`,jp:`${p.jp}${pron.jp}${n.jp}です。`});
    }
  }
  // Pregunta demostrativa: requiere que tanto «esto» como «qué» estén seleccionados.
  const esto=findMeaning('esto')||findMeaning('este'),que=findMeaning('qué')||findMeaning('que');
  if(esto&&que)pool.push({es:'¿Qué es esto?',jp:`${esto.jp}は${que.jp}ですか。`});
  const seen=new Set();
  return pool.filter(x=>{const k=norm(x.es)+'|'+x.jp;if(seen.has(k))return false;seen.add(k);return true;});
}
function exercisePaper(items,withAnswers,selectedLabels){
  const date=new Intl.DateTimeFormat('es-ES',{dateStyle:'long'}).format(new Date());
  const safe=s=>esc(s);
  const left=items.map((x,i)=>`<li><span class="exercise-number">${i+1}.</span><span class="exercise-prompt">${safe(x.es)}</span><i aria-hidden="true"></i></li>`).join('');
  const right=items.map((x,i)=>`<li><span class="exercise-number">${i+1}.</span><span class="exercise-prompt" lang="ja">${safe(x.jp)}</span><i aria-hidden="true"></i></li>`).join('');
  const answers=withAnswers?`<section class="exercise-solutions"><h2>Solucionario</h2><h3>Español → japonés</h3><ol>${items.map(x=>`<li>${safe(x.es)} → <span lang="ja">${safe(x.jp)}</span></li>`).join('')}</ol><h3>Japonés → español</h3><ol>${items.map(x=>`<li><span lang="ja">${safe(x.jp)}</span> → ${safe(x.es)}</li>`).join('')}</ol></section>`:'';
  return `<article class="exercise-paper"><header class="exercise-paper-head"><h1>日本語 juntos</h1><p>Ficha de traducción · ${safe(selectedLabels.join(', '))}</p><p>Nombre: ____________________________________　Fecha: ______________</p></header><h2>Traduce estas oraciones:</h2><section class="exercise-direction"><h3>1. Español → japonés</h3><ol class="exercise-questions">${left}</ol></section><section class="exercise-direction"><h3>2. Japonés → español</h3><ol class="exercise-questions">${right}</ol></section><p class="exercise-date">Generado el ${safe(date)}</p>${answers}</article>`;
}
function printExerciseDocument(){
  const paper=document.querySelector('#exercise-result .exercise-paper');
  if(!paper){toast('Primero genera una ficha.');return;}
  const printWindow=window.open('','_blank');
  if(!printWindow){toast('El navegador ha bloqueado la ventana de impresión. Permite las ventanas emergentes para esta página.');return;}
  const printCss=`
    @page{size:A4 portrait;margin:14mm 15mm}
    *{box-sizing:border-box}
    html,body{margin:0;padding:0;background:#fff!important;color:#171717!important;font-family:Arial,"Yu Gothic","Hiragino Kaku Gothic ProN","Noto Sans CJK JP",sans-serif;font-size:11pt;line-height:1.45;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    body{width:100%}
    .exercise-paper{width:100%;max-width:none;margin:0;padding:0;border:0;border-radius:0;background:#fff;color:#171717;box-shadow:none}
    .exercise-paper-head{position:static;display:block;margin:0 0 9mm;padding:0 0 4mm;border:0;border-bottom:1.5pt solid #222;background:#fff;color:#171717;break-inside:avoid;page-break-inside:avoid}
    .exercise-paper-head h1{margin:0 0 2mm;font-size:19pt;line-height:1.25;color:#171717}
    .exercise-paper-head p{margin:1.5mm 0;font-size:9.5pt;color:#333}
    .exercise-paper>h2{margin:0 0 5mm;font-size:16pt;line-height:1.3;color:#171717}
    .exercise-direction{margin:0 0 7mm;break-inside:auto}
    .exercise-direction h3,.exercise-solutions h3{margin:0 0 2mm;padding:0 0 1.5mm;border-bottom:.5pt solid #aaa;font-size:12pt;color:#171717;break-after:avoid;page-break-after:avoid}
    .exercise-questions{margin:0;padding:0;list-style:none;counter-reset:none}
    .exercise-questions li{display:grid;grid-template-columns:8mm minmax(0,1fr);column-gap:2mm;align-items:start;min-height:25mm;margin:0;padding:3mm 0 1mm;border-bottom:.35pt solid #ddd;break-inside:avoid;page-break-inside:avoid}
    .exercise-number{font-weight:700}
    .exercise-prompt{overflow-wrap:anywhere;word-break:normal;font-size:11.5pt}
    .exercise-questions li i{grid-column:2;display:block;height:11mm;margin-top:1mm;border-bottom:.5pt solid #888}
    [lang="ja"]{font-family:"Yu Gothic","Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Meiryo",sans-serif}
    .exercise-date{margin:7mm 0 0;text-align:right;font-size:8.5pt;color:#666}
    .exercise-solutions{margin:0;padding:0;border:0;break-before:page;page-break-before:always}
    .exercise-solutions h2{margin:0 0 5mm;font-size:17pt;color:#171717}
    .exercise-solutions ol{padding-left:7mm;margin:0 0 6mm}
    .exercise-solutions li{margin:0 0 2.5mm;padding:0 0 1.5mm;border-bottom:.3pt solid #ddd;break-inside:avoid;page-break-inside:avoid}
    @media screen{body{max-width:210mm;margin:12mm auto;padding:12mm;box-shadow:0 1mm 8mm #0002}.exercise-paper{min-height:260mm}}
  `;
  printWindow.document.open();
  printWindow.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ficha de traducción · Japonés Juntos</title><style>${printCss}</style></head><body>${paper.outerHTML}</body></html>`);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(()=>{try{printWindow.print();}catch(e){toast('No se pudo abrir el diálogo de impresión.');}},300);
}

start('ejercicios',async me=>{
  if(me.role!=='teacher')return `<h1>Ejercicios</h1><div class="box"><p>La generación de fichas está disponible únicamente para la cuenta docente.</p></div>`;
  const {words}=await api('words');
  const groups=new Map();
  for(const w of words){const k=dayKey(w);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(w);}
  const keys=[...groups.keys()].sort((a,b)=>{
    const na=Number(a.match(/\d+/)?.[0]),nb=Number(b.match(/\d+/)?.[0]);
    if(Number.isFinite(na)&&Number.isFinite(nb)&&na!==nb)return na-nb;
    return a.localeCompare(b,'es');
  });
  if(!keys.length)return `<h1>Generador de ejercicios</h1><div class="box"><p>Todavía no hay publicaciones de vocabulario en Supabase.</p></div>`;
  return `<h1>Generador de ejercicios</h1><p class="hint">Selecciona los días que quieres incluir en la ficha. Las palabras de contenido salen exclusivamente de Supabase; solo se añaden partículas y estructuras gramaticales básicas.</p><section class="box exercise-builder"><h2>Días de vocabulario</h2><div class="row"><button type="button" class="sec" data-select-all>Seleccionar todos</button><button type="button" class="sec" data-select-none>Deseleccionar todos</button></div><div class="exercise-days">${keys.map((k,i)=>`<label class="exercise-day"><input type="checkbox" name="exercise-day" value="${esc(k)}" checked><span><b>${esc(k)}</b><small>${groups.get(k).length} publicación(es)</small></span></label>`).join('')}</div><label class="exercise-option"><input type="checkbox" id="exercise-solutions"> Incluir solucionario al final</label><div class="row"><button type="button" class="pri" data-generate>Generar documento</button></div><p class="hint">Se usan expresiones completas ya guardadas y plantillas gramaticales conservadoras cuando están presentes sus palabras clave (pronombres y sustantivos reconocidos). Si el vocabulario no permite formar oraciones, se generarán menos; nunca se rellenará con palabras inventadas.</p></section><section id="exercise-result" aria-live="polite"></section>`;
},(v,redo,me)=>{
  v.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-select-all')){v.querySelectorAll('[name="exercise-day"]').forEach(x=>x.checked=true);return;}
    if(b.hasAttribute('data-select-none')){v.querySelectorAll('[name="exercise-day"]').forEach(x=>x.checked=false);return;}
    if(b.hasAttribute('data-generate')){
      try{
        const selected=[...v.querySelectorAll('[name="exercise-day"]:checked')].map(x=>x.value);
        if(!selected.length)return toast('Selecciona al menos un día.');
        const {words}=await api('words');
        const chosen=new Set(selected),items=collectExercises(words,chosen);
        const result=$('#exercise-result');
        if(!items.length){result.innerHTML='<div class="box"><p>No se han podido formar oraciones con el vocabulario de los días seleccionados.</p><p class="hint">No se han encontrado expresiones completas ni combinaciones compatibles con las plantillas disponibles. Puedes añadir oraciones completas como entradas de vocabulario, o seleccionar más días.</p></div>';return;}
        const withAnswers=$('#exercise-solutions').checked;
        result.innerHTML=exercisePaper(items,withAnswers,selected)+`<div class="row exercise-print-actions"><button type="button" class="pri" data-print>Imprimir / Guardar PDF</button><span class="hint">${items.length} expresión(es) disponibles en cada sentido.</span></div>`;
        result.scrollIntoView({behavior:'smooth',block:'start'});
      }catch(err){toast(err.message);}
    }
    if(b.hasAttribute('data-print'))printExerciseDocument();
  });
});
