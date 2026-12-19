// El borrador del detalle no cambia el lote hasta que se pulsa Guardar.
let draft=[];
function switchPanel(detail){
  $('general').hidden=detail;$('products').hidden=!detail;
  $('showItems').setAttribute('aria-pressed',String(detail));
  $('showGeneral').setAttribute('aria-pressed',String(!detail));
}
function initDetail(r){
  draft=(r.items||[]).map(p=>({...p}));
  $('textEditor').value=r.raw||'';$('fixText').open=false;
  $('printed').value=r.printedDiscount?.toFixed(2)??'';
  drawProducts();switchPanel(true);
}
function lineControl(index){
  const p=draft[index],el=$('itemList').children[index];
  const problem=productIssue(p);
  el.querySelector('output').textContent='Neto '+fmt(net(p),fields.currency.value);
  el.querySelector('.itemFlag').textContent=problem;
  el.querySelector('.verify').hidden=!p.flag;
}
function reconcile(){
  const r={items:draft,total:money(fields.total.value),printedDiscount:money($('printed').value)},a=audit(r);
  const format=x=>fmt(x,fields.currency.value);
  $('showItems').textContent='Productos ('+draft.length+')';
  $('totals').textContent='Bruto '+format(a.gross)+'  ·  Descuento '+format(a.discount)+'  ·  Neto '+format(a.detail);
  $('diff').textContent=(a.balance==null?'Falta el total de la boleta':a.balance===0&&draft.length?'El detalle coincide con el total':'Diferencia '+format(a.balance))+(a.mismatch?' · Revisa los descuentos':'');
  $('diff').className=a.balance===0&&draft.length&&!a.mismatch?'match':'review';
  $('emptyProducts').hidden=!!draft.length;
  [...$('itemList').children].forEach((_,i)=>lineControl(i));
}
function drawProducts(){
  const list=$('itemList');list.replaceChildren();
  for(const [index,p] of draft.entries()){
    const el=document.createElement('div');el.className='product';
    const input=(k,title,value,mode='decimal')=>'<label class="f-'+k+'">'+title+'<input aria-label="'+title+' '+(index+1)+'" data-field="'+k+'" inputmode="'+mode+'" maxlength="'+(k==='name'?160:15)+'" value="'+xml(value??'')+'"></label>';
    el.innerHTML='<div class="itemHead"><b>Línea '+(index+1)+'</b><output></output><button class="square" type="button" aria-label="Quitar línea '+(index+1)+'">'+icon('trash')+'</button></div>'+
      '<div class="lineFields">'+input('name','Producto',p.name,'text')+'<label class="f-category">Categoría<select aria-label="Categoría '+(index+1)+'" data-field="category"></select></label>'+
      input('qty','Cantidad',p.qty)+input('unit','Unidad',p.unit,'text')+input('price','P. unitario',p.price)+input('gross','Bruto',p.gross?.toFixed(2))+input('discount','Descuento',p.discount?.toFixed(2))+'</div>'+
      '<div class="checkLine"><span class="itemFlag"></span><button type="button" class="plain verify">Confirmar dato</button></div>';
    const select=el.querySelector('select');
    for(const c of itemCategories)select.add(new Option(c,c,false,p.category===c));
    el.querySelector('.square').onclick=()=>{draft.splice(index,1);drawProducts()};
    el.querySelector('.verify').onclick=()=>{p.flag='';p.unknown=false;reconcile()};
    el.oninput=e=>{
      const input=e.target,k=input.dataset.field;
      if(!k)return;
      const raw=input.value.trim();
      if(['name','category','unit'].includes(k))p[k]=raw;
      else{
        p[k]=k==='gross'||k==='discount'?money(raw):num(raw);
        if(k==='discount'&&!raw)p[k]=0;
        input.setCustomValidity(raw&&p[k]==null?'Usa solo números con punto o coma decimal.':'');
      }
      if(k==='category')p.manualCategory=true;
      if(k==='name'&&!p.manualCategory){p.category=classify(raw,fields.category.value);select.value=p.category}
      if(['price','qty'].includes(k)&&p.price!=null&&p.qty>0){
        p.gross=cents(p.price*p.qty)/100;
        const field=el.querySelector('[data-field=gross]');field.value=p.gross.toFixed(2);field.setCustomValidity('');
        p.flag='Importe calculado';
      }
      if(k==='gross'||k==='discount'){p.flag='';p.unknown=false}
      reconcile();
    };
    list.append(el);
  }
  reconcile();
}
function initEditor(){
  $('showGeneral').onclick=()=>switchPanel(false);
  $('showItems').onclick=()=>switchPanel(true);
  $('addLine').onclick=()=>{
    draft.push({name:'',qty:1,unit:'',price:null,gross:null,discount:0,category:'Otros'});
    drawProducts();$('itemList').lastElementChild.querySelector('input').focus();
  };
  $('reparse').onclick=async()=>{
    const raw=$('textEditor').value;
    const next=extractItems(raw,fields.category.value);
    if(!next.items.length){$('parseStatus').textContent='No se detectaron productos. Escribe una línea por producto, por ejemplo, 2 LECHE 4.50 9.00.';return}
    if(draft.length&&!await ask('¿Actualizar los productos?','Se encontraron '+next.items.length+' líneas. Se reemplazará el detalle que estás editando.','Actualizar'))return;
    current.raw=raw;$('raw').textContent=raw;draft=next.items;
    $('printed').value=next.printedDiscount?.toFixed(2)??'';
    $('fixText').open=false;$('parseStatus').textContent='';drawProducts();
  };
  fields.total.oninput=fields.currency.onchange=$('printed').oninput=reconcile;
  form.addEventListener('invalid',e=>switchPanel($('products').contains(e.target)),true);
}
function validProducts(){
  const printed=$('printed').value.trim();
  if(printed&&money(printed)==null){switchPanel(true);$('printed').focus();$('warning').textContent='Verifica el total de descuentos.';return false}
  const idx=draft.findIndex(p=>!p.name||p.gross==null||p.qty===0||(p.gross!==0&&p.discount>p.gross));
  if(idx<0)return true;
  switchPanel(true);$('warning').textContent='Revisa la línea '+(idx+1)+'. Completa el producto y el bruto, o quita la línea.';
  $('itemList').children[idx].scrollIntoView({block:'center'});return false;
}
