const rows=[],form=$('form'),fields=form.elements,edit=$('edit');
for(let c of Object.keys(categories))fields.category.add(new Option(c,c));
initEditor();
let busy=false,current=null,previewURL='',dirty=false,stream;
const fmt=(n,c)=>n===null?'—':(c==='PEN'?'S/ ':'US$ ')+n.toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
function notify(msg=''){$('status').hidden=!msg;$('status').textContent=msg}
function complete(r){return !!(r.shop.trim()&&r.date&&r.total!==null)}
function render(){
  const n=rows.length,keys=rows.map(duplicateKey),sums={},freq=new Map();
  for(const k of keys)freq.set(k,(freq.get(k)||0)+1);
  $('count').textContent=n;
  $('empty').hidden=!!n;$('summary').hidden=$('clear').hidden=!n;
  $('excel').disabled=!n||busy;
  for(let id of ['upload','photo','manual','clear','demo'])$(id).disabled=busy;
  $('rows').replaceChildren();
  for(let [i,r] of rows.entries()){
    const key=keys[i],dup=key&&freq.get(key)>1;
    const check=audit(r);
    r.status=dup?'Duplicada':check.state!=='Cuadra'?check.state:!complete(r)?'Incompleta':r.reviewed?'Revisada':ambiguous(r)?'Ver serie':'Por revisar';
    const el=document.createElement('button');el.className='grid row';el.disabled=busy;
    el.innerHTML='<span class="name">'+xml(r.shop||'Sin comercio')+'<small>'+xml(r.file)+'</small></span>'+
    '<span class="date">'+(r.date?r.date.split('-').reverse().join('/'):'Sin fecha')+'</span><span class="number">'+xml(r.number||'—')+'</span><span class="cat">'+r.items.length+(r.items.length===1?" línea":" líneas")+'</span><span class="amount">'+fmt(r.total,r.currency)+'</span>'+
    '<span class="tag '+(dup||!complete(r)||check.balance!==0?'bad':r.status==='Revisada'?'ok':'')+'">'+r.status+'</span><i>'+icon('arrow')+'</i>';
    el.onclick=()=>openRow(r);$('rows').append(el);
    if(r.total!==null)sums[r.currency]=(sums[r.currency]||0)+Math.round(r.total*100);
  }
  const pending=rows.filter(r=>r.status!=='Revisada').length;
  $('stats').textContent=(pending?pending+' por revisar':'Todo revisado')+(rows.some(r=>r.status==='Duplicada')?' · Incluye posibles duplicados':'');
  $('sum').textContent='Total del lote  '+(Object.entries(sums).map(([c,v])=>fmt(v/100,c)).join('  ·  ')||'—');
}
function ask(title,msg,ok){
  $('question').textContent=title;$('message').textContent=msg;$('yes').textContent=ok;
  const dialog=$('confirm');dialog.returnValue='';
  return new Promise(resolve=>{
    dialog.onclose=()=>resolve(dialog.returnValue==='ok');
    $('cancel').onclick=()=>dialog.close();$('yes').onclick=()=>dialog.close('ok');dialog.showModal();
  })
}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('help').onclick=()=>$('info').showModal();
function preview(blob){
  URL.revokeObjectURL(previewURL);previewURL='';
  $('paper').classList.remove('big');$('zoom').innerHTML=icon('zoom')+'Ampliar';
  $('preview').hidden=$('imageTools').hidden=!blob;$('noimage').hidden=!!blob;
  if(blob){previewURL=URL.createObjectURL(blob);$('preview').src=previewURL}
  else $('preview').removeAttribute('src');
}
function fill(r){
  for(let k of ['shop','number','date','ruc','category','currency','tax','total','note'])fields[k].value=r[k]??'';
  for(let k of ['total','tax'])if(r[k]!=null)fields[k].value=r[k].toFixed(2);
  $('rawbox').hidden=!r.raw;$('raw').textContent=r.raw||'';$('rawbox').open=false;
  $('origin').textContent=r.file+(r.source?' · '+r.source:'');
  $('warning').textContent=r.error||(r.status==='Duplicada'?'Hay otra fila con el mismo emisor y número. Verifica si corresponde eliminar una.':'');
  if(ambiguous(r))$('warning').textContent+=' Compara la serie con la imagen. El lector puede confundir la O con el 0 o la I con el 1.';
  const notes=[];
  if(!r.date)notes.push('Fecha sin leer');
  if(!r.number)notes.push('Número sin leer');
  if(!r.shop)notes.push('Comercio sin leer');
  if(r.total==null)notes.push('Falta total');
  if(r.taxCheck)notes.push('Verifica el IGV');
  if(notes.length)$('warning').textContent+=' '+notes.join(' · ')+'. Revisa Datos de la boleta.';
  if(r.confidence!=null)$('origin').textContent+=' · Confianza OCR '+r.confidence+' %';
  initDetail(r);preview(r.image);
}
function openRow(r){
  if(busy)return;
  current={...r,original:r};$('remove').hidden=!rows.includes(r);
  fill(current);edit.showModal();edit.scrollTop=0;
}
edit.onclose=()=>{current=null;draft=[];$('itemList').replaceChildren();$('parseStatus').textContent='';preview(null);form.reset();$('warning').textContent='';$('raw').textContent='';$('origin').textContent=''};
$('zoom').onclick=()=>{$('zoom').innerHTML=icon('zoom')+($('paper').classList.toggle('big')?'Ajustar':'Ampliar')};
$('rotate').onclick=async()=>{
  const r=current,b=await createImageBitmap(r.image),c=canvasOf(b.height,b.width),g=c.getContext('2d');
  g.translate(c.width,0);g.rotate(Math.PI/2);g.drawImage(b,0,0);b.close();r.image=await asBlob(c);
  if(current===r)preview(r.image);
};
$('retry').onclick=async()=>{
  if(!await ask('¿Volver a leer la imagen?','Se volverán a leer los datos y productos. Se reemplazarán las correcciones del formulario. Se conservará tu nota.','Releer'))return;
  const r=current;busy=true;render();form.inert=true;edit.oncancel=e=>e.preventDefault();
  progress=msg=>$('warning').textContent=msg;
  try{
    progress('Procesando imagen…');
    const fresh=await scan(await fromFile(r.image),'',true);
    if(fresh.error&&!fresh.raw){$('warning').textContent=fresh.error;return}
    Object.assign(r,fresh,{note:fields.note.value});fill(r);
  }catch{$('warning').textContent='No se pudo repetir la lectura.'}
  finally{progress=null;form.inert=false;edit.oncancel=null;busy=false;render();release()}
};
form.onsubmit=e=>{
  e.preventDefault();const data=Object.fromEntries(new FormData(form));
  data.shop=data.shop.trim();data.number=data.number.trim().toUpperCase();data.total=money(data.total);data.tax=data.tax.trim()?money(data.tax):null;
  if(!validProducts())return;
  if(!data.shop&&!data.number&&data.total==null&&!draft.length){switchPanel(false);$('warning').textContent='Ingresa el comercio, número, total o al menos un producto.';return;}
  if((fields.total.value.trim()&&data.total===null)||(fields.tax.value.trim()&&data.tax===null)||(data.total!=null&&data.tax>data.total)){
    switchPanel(false);
    $('warning').textContent='Verifica los importes. Usa como máximo dos decimales. El IGV no puede superar al total.';return;
  }
  const {original,...copy}=current;
  Object.assign(original,copy,data,{items:draft.map(p=>({...p})),printedDiscount:money($('printed').value),reviewed:true,error:''});
  if(!rows.includes(original))rows.push(original);
  edit.close();dirty=true;notify();render();
};
$('remove').onclick=async()=>{
  if(!await ask('¿Eliminar esta boleta?','Se quitará del lote. El documento original se conservará.','Eliminar'))return;
  rows.splice(rows.indexOf(current.original),1);edit.close();dirty=!!rows.length;notify();render();
};
$('clear').onclick=async()=>{
  if(await ask('¿Vaciar el lote?','Se eliminarán todas las filas de esta pestaña, incluidas tus correcciones.','Vaciar lote')){
    rows.length=0;dirty=false;notify();render();release();
  }
};
$('manual').onclick=()=>openRow({...parseReceipt(''),file:'Registro manual'});
function release(){if(engine){engine.terminate();engine=null}}
async function addFiles(list,demo=false){
  if(busy||!list.length)return;
  if(!demo&&rows.some(r=>r.demo)){
    if(!await ask('¿Quitar los ejemplos?','Se retirarán las filas de demostración para que no se mezclen con tus compras.','Quitar y continuar'))return;
    for(let i=rows.length-1;i>=0;i--)if(rows[i].demo)rows.splice(i,1);
  }
  busy=true;render();const errors=[];
  try{
    for(let [i,file] of list.entries()){
      let doc,n=1;
      const label='Archivo '+(i+1)+' de '+list.length;
      notify(label+' · Abriendo…');
      try{
        const isPDF=/\.pdf$/i.test(file.name)||file.type==='application/pdf';
        if(isPDF){doc=await openPDF(file);n=doc.numPages}
        else if(!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)&&!/\.(jpe?g|png|webp)$/i.test(file.name))throw Error();
        for(let page=1;page<=n;page++){
          const name=file.name+(doc?' · pág. '+page:'');
          progress=msg=>notify(label+(doc?' · Página '+page+' de '+n:'')+' · '+msg);
          progress('Preparando boleta…');
          try{
            const {canvas,text}=doc?await pdfPage(doc,page):{canvas:await fromFile(file),text:''};
            const r=await scan(canvas,text);
            rows.push({...r,file:name,demo});dirty=true;
            if(r.error)errors.push(name+' (revisar manualmente)');
            render();
          }catch{errors.push(name+' (no se agregó)')}
        }
      }catch{errors.push(file.name+' (no se agregó)')}
      finally{if(doc)await doc.destroy().catch(()=>{})}
    }
  }finally{
    release();progress=null;busy=false;render();
    notify(errors.length?'Archivos con problemas. '+errors.join(' · ')+'. Prueba con una foto JPG o un PDF sin contraseña.':demo?'Lote de ejemplo con datos ficticios. Abre cada fila para comparar la lectura con la imagen.':'');
  }
}
$('upload').onclick=()=>$('files').click();
for(let input of [$('snap'),$('files')])input.onchange=()=>{const list=[...input.files];input.value='';addFiles(list)};
$('photo').onclick=async()=>{
  if(/android|iphone|ipad|mobile/i.test(navigator.userAgent))return $('snap').click();
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
    $('video').srcObject=stream;$('camera').showModal();
  }catch{notify('No se pudo abrir la cámara. Revisa los permisos o elige una foto desde tus archivos.')}
};
$('camera').onclose=()=>{stream?.getTracks().forEach(t=>t.stop());$('video').srcObject=null;stream=null};
$('capture').onclick=async()=>{
  const v=$('video');if(!v.videoWidth)return;
  const c=canvasOf(v.videoWidth,v.videoHeight);c.getContext('2d').drawImage(v,0,0);$('camera').close();
  await addFiles([new File([await asBlob(c)],'Foto-'+Date.now()+'.jpg',{type:'image/jpeg'})]);
};
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>{
  e.preventDefault();$('drop').classList.remove('over');
  if(!document.querySelector('dialog[open]')&&!busy)addFiles([...e.dataTransfer.files]);
});
$('drop').ondragenter=()=>$('drop').classList.add('over');
$('drop').ondragleave=e=>{if(!$('drop').contains(e.relatedTarget))$('drop').classList.remove('over')};
window.addEventListener('pagehide',()=>{
  release();stream?.getTracks().forEach(t=>t.stop());
  rows.length=0;dirty=false;preview(null);current=null;
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  notify();render();
});
window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
$('demo').onclick=async()=>{
  const data=[
    ['MERCADO LAS FLORES','B001-000111','12/12/2026','42.50','6.48',['2 LECHE ENTERA     5.00  10.00','1 DETERGENTE     20.00  20.00','1 ARROZ EXTRA    15.00  15.00','DESCUENTO                2.50-']],
    ['CAFE MIRADOR','B002-000112','15/12/2026','18.90','2.88',['2 CAFE NEGRO      4.50   9.00','1 PAN CON POLLO   9.90   9.90']]
  ];
  const list=await Promise.all(data.map(async([shop,no,date,total,tax,products],i)=>{
    const c=canvasOf(1000,1120),g=c.getContext('2d');g.fillStyle='#172624';g.textAlign='left';
    [shop,'RUC: 2000000000'+i,'BOLETA ELECTRONICA',no,'Fecha: '+date,'CANT PRODUCTO    PRECIO IMPORTE',...products,'IGV           S/ '+tax,'TOTAL S/ '+total,'EJEMPLO SIN VALOR'].forEach((s,j)=>{
      g.font=(j===0||s.startsWith('TOTAL')?'bold ':'')+'42px monospace';g.fillText(s,65,85+76*j);
    });
    return new File([await asBlob(c)],'Ejemplo-'+(i+1)+'.jpg',{type:'image/jpeg'});
  }));
  await addFiles(list,true);
};
$('excel').onclick=async()=>{
  const pending=rows.filter(r=>r.status!=='Revisada').length;
  const dups=rows.filter(r=>r.status==='Duplicada').length,missing=rows.filter(r=>r.total===null).length;
  const problems=rows.filter(r=>audit(r).state!=='Cuadra').length;
  if((pending||rows.some(r=>r.demo))&&!await ask('¿Descargar el lote?',[
    rows.some(r=>r.demo)?'El lote contiene ejemplos ficticios.':'',
    pending?'Boletas por revisar: '+pending+'.':'',problems?'Comprueba el detalle de '+problems+' boleta(s). Las categorías solo suman líneas identificadas.':'',dups?'Posibles duplicados: '+dups+'. Se contarán en el total.':'',
    missing?'Importes sin leer: '+missing+'. Quedarán en blanco.':'','Se incluirán todas las filas visibles.'
  ].join(' '),'Descargar'))return;
  try{
    const file=new Blob([workbook(rows)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const a=document.createElement('a');a.href=URL.createObjectURL(file);
    a.download='Boletas_'+new Date().toLocaleDateString('sv-SE',{timeZone:'America/Lima'})+'.xlsx';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);dirty=false;
  }catch{notify('No se pudo generar el Excel. Conserva la pestaña abierta y vuelve a intentarlo.')}
};
render();
