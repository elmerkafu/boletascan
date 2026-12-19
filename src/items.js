// Cada posición conserva su propia categoría, incluso cuando se repite el artículo.
const productRules=[
 ['Mascotas',/mascota|perr[oa]|gat[oa]s?\b|croqueta|canbo|ricocan|ricocat|whiskas|dog chow|cat chow|pedigree|mimaskot|arena sanit|purina|veterin/],
 ['Bolsas y empaques',/\bbols(?:a|as)?\b|icbper|empaque|envase descart/],
 ['Hogar y textiles',/manta|frazad|edred[oó]n|saban[ao]|toalla de bano|almohad|colcha|cortina|utensilio|vasos?\b|sarten|olla\b|tapete|colchon|repostero|taper/],
 ['Limpieza',/deterg|lavavaj|lavaplat|limpia|lejia|suaviz|desinfec|escoba|esponja|lavandina|trapead|sapolio|ariel|lavander|clorox|papel toalla|ayudin/],
 ['Cuidado personal',/shamp|champu|jabon|pasta dental|dentif|cepillo|afeit|desodor|acondicion|higien|panal|toalla[s]? hum|protector solar|colgate|toallas? feminin/],
 ['Salud',/medic|ibuprofen|paracetam|amoxic|farmac|tableta|capsula|vitamina|alcohol gel|jarabe|consulta med/],
 ['Frutas y verduras',/palta|platan|manzan[ao]|uva\b|tomate|cebolla|pepino|papas?\b|limon|lechuga|mandarina|naranja|fresa|mango|zanahoria|brocoli|verdura|fruta|espinaca|camote|papaya|choclo|arandano|apio/],
 ['Comidas preparadas',/pan con|sandwich|pollo a la brasa|arroz con pollo|sopa de|hamburguesa/],
 ['Carnes y pescados',/pollo|pescado|atun|bonito|salmon|carne|res\b|cerdo|pavo|jamon|hot dog|salchicha|bistec|pechuga|chorizo|filete|chuleta/],
 ['Lácteos y huevos',/leche|yog[hu]|yogurt|queso|mantequilla|huevo|lacteo|gloria evap|evap\.? ent/],
 ['Bebidas',/\bagua\b|gaseos|inka kola|coca[ -]?cola|pepsi|kola|jugo|cerveza|vino\b|bebida|sprite|frugos|refresco|chicha|cafe\b|infusion/],
 ['Panadería y dulces',/\bpan\b|panet|panad|torta|galleta|chocolate|bizco|croissant|empanada|helado|snack|chifle|caramelo|sandwich/],
 ['Abarrotes',/arroz|azucar|aceite|fideo|avena|cereal|kinua|quinua|lenteja|frejol|frijol|menestra|harina|salsa|mayonesa|conserva|spaghetti|macarron|vinagre|sazon|^sal\b|pasta\b/],
 ['Comidas preparadas',/menu|combo|hamburg|pizza|ensalada|chaufa|ceviche|lomo saltado|porcion/],
 ['Ropa y calzado',/polo\b|pantalon|zapato|zapatilla|casaca|blusa|camisa|medias\b|calzado|vestido/],
 ['Tecnología',/cable usb|audifono|teclado|mouse|cargador|memoria usb|laptop|celular/],
 ['Educación',/cuaderno|lapiz|libro\b|lapicero|matricula|pension escolar/],
 ['Transporte',/taxi|gasolina|gasohol|diesel|pasaje|peaje|movilidad|estacionam/],
 ['Servicios',/envio|delivery|servicio|propina|recargo|flete/],
 ['Descuentos',/descuento global|cupon|bonificacion/]
];
const itemCategories=[...new Set([...productRules.map(([c])=>c),...Object.keys(categories)])];
function classify(name,shopCategory){
  const t=clean(name).replace(/0(?=[a-z])|(?<=[a-z])0/g,'o');
  return productRules.find(([,re])=>re.test(t))?.[0]||(['Transporte','Salud','Mascotas','Servicios','Alimentación','Ropa','Educación','Entretenimiento'].includes(shopCategory)?shopCategory:'Otros');
}
const cents=x=>Math.round((Number(x)||0)*100);
const net=p=>p.gross==null?null:(cents(p.gross)-cents(p.discount))/100;
function productIssue(p){
  if(!p.name||p.gross==null)return 'Falta producto o importe';
  if(p.discount>p.gross&&p.gross!==0)return 'Descuento mayor al importe';
  if(p.qty!=null&&p.price!=null&&Math.abs(cents(p.qty*p.price)-cents(p.gross))>1)return 'Revisar cantidad × precio';
  return p.flag||'';
}
function audit(r){
  const a=r.items||[],gross=a.reduce((s,p)=>s+cents(p.gross),0),disc=a.reduce((s,p)=>s+cents(p.discount),0);
  const balance=r.total==null?null:(cents(r.total)-gross+disc)/100;
  const issue=a.some(p=>!!productIssue(p));
  const mismatch=r.printedDiscount!=null&&disc!==cents(r.printedDiscount);
  return {gross:gross/100,discount:disc/100,detail:(gross-disc)/100,balance,issue,mismatch,
    state:!a.length?'Sin detalle':balance==null?'Falta total':balance!==0?'Diferencia':mismatch?'Ver descuentos':issue?'Ver productos':'Cuadra'};
}
function num(s){
  if(s==null||s==='')return null;
  let n=String(s).replace(',','.');
  return /^(?:\d{1,7}(?:\.\d{1,4})?|\.\d{1,4})$/.test(n)?+n:null;
}
function decimalTokens(line){
  return [...line.matchAll(/(?<![\d.,])(?:\d{1,3}(?:[.,]\d{3})+[.,]\d{2}|\d*[.,]\d{1,4})(?![\d.,])/g)].map(m=>({at:m.index,end:m.index+m[0].length,v:num(m[0])??money(m[0]),raw:m[0]})).filter(m=>m.v!=null);
}
function cleanLine(s){
  return s.replace(/^[|!·:—\s]+|[|!·\s]+$/g,'').replace(/[–−]/g,'-').replace(/[×✕]/g,'X')
    .replace(/\b(?:S\s*\/\.?|US\$)|\$/gi,' ').replace(/(\d)[:;](\d\d)(?!\d)/g,'$1.$2')
    .replace(/(\d)[,.]\s+(?=\d{2}(?:\s|-|$))/g,'$1.')
    .replace(/[\dOoIl]{0,7}[,.][\dOoIl]{2}(?![a-záéíóú])/gi,m=>/\d/.test(m)?m.replace(/[oO]/g,'0').replace(/[Il]/g,'1'):m)
    .replace(/\s+/g,' ').trim();
}
function normalizedName(s){
  return s.replace(/^[\s:.,|*!#-]+|[\s:.,|*!#-]+$/g,'').replace(/\s{2,}/g,' ').trim();
}
function extractItems(text,shopCategory){
  const lines=text.split(/\r?\n/).map(cleanLine).filter(Boolean);
  const items=[];let pending=null,lead=null,printedDiscount=null,closed=false,started=false;
  const header=/\b(?:cant(?:idad)?|descrip\w*|detalle|articulo|producto|preci[oa]|p\.?\s*unit|codigo|cod\.)\b.*\b(?:importe|p\.?\s*u|precio|total|descrip\w*|cant\w*|valor|producto|articulo)\b/;
  const skip=/\b(?:boleta|factura|cajero|cajera|vendedor|comprobante|cliente|emision|fecha|dni|ruc|puc|serie|senor|direccion|documento|pedido|hora|telefono|caja|caj\.|turno|terminal|sucursal|atendido|local|moneda|electronica|direccion|razon social|autorizacion|gracias|consumidor final|tipo de pago|vence|vencimiento)\b|^av\.?\s|^jr\.?\s|^calle|^www|^https?|^correo|^e-?mail|^lima\b|^operador|^tel\b|^representacion|^\w{4}[- ]\d{4,}$|^\d{1,2}\/\d{1,2}\/|^n[°º]/;
  const footer=/^(?:sub\s*tot[a4]l|t[o0]t[a4][li1]|importe\s+(?:t[o0]|a pagar)|monto\s+(?:total|a pagar)|a pagar|valor (?:de )?venta|i\.?\s*g\.?\s*v|igv|isc\b|op\.?\s*(?:grav|exon|inaf)|ope?racion|gratuita|inafecta|exonerada|gravada|impuesto|efectivo|redondeo|vuelto|cambio\b|tarj|visa\b|mastercard|yape\b|plin\b|pago\b|forma de pago|son\b|ahorro|descuento total|totalizado|importe$|base imponible|[\d.,]+ un[i1l]d)/;
  function push(entry,qty,unit,price,gross,flag=''){
    const name=normalizedName(entry.name);
    if(!/[a-záéíóúñ]{2}/i.test(name))return;
    items.push({code:entry.code||'',name,qty,unit:unit||'',price,gross,discount:0,category:classify(name,shopCategory),flag});
    started=true;pending=null;lead=null;
  }
  const quantity=/^(\d{1,4}(?:[.,]\d{1,4})?)(?:\s*(UND(?:S)?|UNID(?:AD)?|UN|NIU|PZA|KG[S]?|KGM|GR|G|LT|L|U|M|CJ|PAQ)(?=\s|$))?\s+(?:[Xx@*]\s+)?(?=[A-Za-zÁÉÍÓÚÑ])/i;
  for(let i=0;i<lines.length;i++){
    let line=lines[i], t=clean(line);
    if(header.test(t)&&!/\d[.,]\d\d/.test(line)){started=true;pending=null;continue}
    if(/^(?:total\s+(?:de\s+)?(?:desc|dcto|dsct)|descuento total)/.test(t)){
      printedDiscount=decimalTokens(line).at(-1)?.v??null;closed=true;continue;
    }
    if(footer.test(t)){if(started||items.length)closed=true;pending=null;continue}
    if(closed)continue;
    if(skip.test(t)||/^\w{4}-\d{1,10}$/i.test(line)||iso(t)||/^[-=_.~ ]+$/.test(t)){pending=null;continue}
    // Los supermercados suelen imprimir cada promoción después del artículo.
    if(/scuen[t1i]o|scu[e3]n[t1i][o0]|scuent|dcto\b|dscto|descto|descuent|bonificaci|^promocion\b|^cupon\b/i.test(t.replace(/\s+/g,''))||/[\d.,]\d\d\s*-$/.test(line)||/-\s*\d+[,.]\d{2}$/.test(line)&&!/\d\s*[xX]/.test(line)){
      const val=decimalTokens(line.replace(/(\d)\/(\d{2})-?$/,'$1.$2')).at(-1)?.v??num(line.match(/(?:^|[^\d])(\d{1,3}) (\d{2})-?$/)?.slice(1).join('.'));
      const last=items.at(-1);
      if(last&&!/global|cupon/.test(t)){
        if(val==null){last.unknown=true;last.flag='Verificar descuento'}
        else last.discount=(cents(last.discount)+cents(val))/100;
      }else if(val!=null){
        push({name:'Descuento global'},null,'',null,0);items.at(-1).discount=val;
      }
      pending=null;continue;
    }
    let code='';
    const sku=line.match(/^(?:[|!]\s*)?(?:\d\s+)?(\d{6,14}(?:\s\d{4})?)[.,:]?\s*(?=[a-záéíóúñ]|\s+\d)/i);
    if(sku){code=sku[1].replace(/\s/g,'');line=line.slice(sku[0].length).trim();started=true;pending=null}
    if(/^\d{6,14}$/.test(line)){lead={code:line};continue}
    if(!code&&lead?.code)code=lead.code;
    const tokens=decimalTokens(line);
    if(pending)line=line.replace(/^(\d+)\s*[xX]\s*[-](\d\d)\s+/, '$1 X 0.$2 ');
    const mul=line.match(/^[.\s|$]*(\d{1,4}(?:[.,]\d{1,4})?)\s*(kg|und|un|u|lt|g|gr)?\s*(?:[xX][xXkK]?|[yY][xX]?|@|\*|%)\s*-?\s*(\d*[.,]\d{1,4})/i);
    if(mul){
      const qty=num(mul[1]),price=num(mul[3]),unit=mul[2]?.toUpperCase()||'';
      const tail=line.slice(mul[0].length).trim(),last=decimalTokens(tail).at(-1);
      const desc=normalizedName(last?tail.slice(0,last.at):tail);
      const entry=pending||(/[a-záéíóúñ]{3}/i.test(desc)?{code,name:desc}:null);
      if(entry){
        const calc=cents(qty*price)/100;
        const bad=!last||/[a-z]\d*[.,]\d/i.test(tail)&&!desc.match(/[a-z]{3}/i);
        push(entry,qty,unit,price,bad?calc:last.v,bad?'Importe calculado':'');
      }else lead={code,qty,price,unit};
      continue;
    }
    // Una línea numérica puede completar la descripción de la anterior.
    if(pending&&tokens.length&&/^[\d\s.,xX@*|%-]+$/.test(line)){
      const last=tokens.at(-1),head=line.slice(0,last.at).trim();
      const pair=head.match(/^(\d{1,3})\s*(?:x\s*|\s+)(\d{1,2})$/i);
      if(pair&&(+pair[1])*(+pair[2])===cents(last.v)){
        push(pending,+pair[1],pending.unit,+pair[2]/100,last.v,'Decimal de precio reconstruido');continue;
      }
      const prices=tokens.slice(0,-1),price=prices.length?prices.at(-1).v:null;
      let qty=num((price==null?head:line.slice(0,prices.at(-1).at)).trim())??pending.qty??null;
      let flag='';
      if(price>0&&(!qty||Math.abs(cents(qty*price)-cents(last.v))>1)){
        const ratio=last.v/price;
        if(ratio>0&&Number.isInteger(Math.round(ratio*1000)/1000)){qty=Math.round(ratio);flag='Cantidad calculada'}
      }
      push(pending,qty,pending.unit,price,last.v,flag);continue;
    }
    let qty=lead?.qty??null,unit=lead?.unit||'',price=lead?.price??null;
    const q=line.match(quantity);
    if(q&&(!code||q[2]||tokens.length>=2)&&!/^\d{2,}\s*(ML|GR|KG|LT|G)\b/i.test(line)){
      qty=num(q[1]);unit=(q[2]||'').toUpperCase();line=line.slice(q[0].length).trim();
    }
    const amounts=decimalTokens(line),last=amounts.at(-1);
    if(!last||!/^[-\s*#a-z]{0,3}$/i.test(line.slice(last.end))){
      if((started||code||lead||/^\d+\s+[Xx]/.test(lines[i+1]||''))&&/[a-záéíóúñ]{3}/i.test(line)&&!skip.test(clean(line))){
        if(lead?.price!=null&&lead?.qty!=null)push({name:line,code},qty,unit,price,cents(qty*price)/100,'Importe calculado');
        else pending={name:line,code,qty,unit};
      }
      continue;
    }
    let before=line.slice(0,last.at).trim(),prev=amounts.at(-2);
    if(prev&&/^\s*$/.test(line.slice(prev.end,last.at))){
      price=prev.v;before=line.slice(0,prev.at).trim();
      const trailing=before.match(/\s+(\d{1,4}(?:[.,]\d{1,4})?)\s*(kg|un|und|lt|gr|u)?\s*[xX@*]?$/i);
      if(trailing&&!qty){qty=num(trailing[1]);unit=(trailing[2]||'').toUpperCase();before=before.slice(0,trailing.index)}
    }
    const trailing=before.match(/\s+(\d{1,3}(?:[.,]\d{1,4})?)\s*(kg|un|und|lt|gr|u)?\s*[xX@*]$/i);
    if(trailing&&!qty){qty=num(trailing[1]);unit=trailing[2]||'';before=before.slice(0,trailing.index)}
    if(!/[a-záéíóúñ]{2}/i.test(before))continue;
    if(!started&&!code&&qty==null&&price==null&&(!/\d[.,]\d/.test(line)||line.length>85))continue;
    let flag='';
    if(price!=null&&price>0&&qty==null&&Number.isInteger(cents(last.v)/cents(price))){qty=cents(last.v)/cents(price);flag='Cantidad calculada'}
    if(qty===1&&price==null)price=last.v;
    if(code&&qty==null&&price==null){qty=1;price=last.v;flag='Unidad supuesta'}
    push({name:before,code},qty,unit,price,last.v,flag);
  }
  const missing=items.filter(p=>p.unknown);
  if(missing.length===1&&printedDiscount!=null){
    const gap=cents(printedDiscount)-items.reduce((s,p)=>s+cents(p.discount),0);
    if(gap>0&&gap<=cents(missing[0].gross)){missing[0].discount+=gap/100;missing[0].flag='Descuento por diferencia'}
  }
  for(const p of items){
    if(!p.qty||p.price==null||p.gross==null||Math.abs(cents(p.qty*p.price)-cents(p.gross))<=1)continue;
    const derived=cents(p.gross/p.qty)/100;
    if(cents(derived*p.qty)===cents(p.gross)&&items.some(o=>o!==p&&clean(o.name)===clean(p.name)&&o.price===derived)){
      p.price=derived;p.flag='Precio calculado';
    }
  }
  return {items,printedDiscount};
}

// Solo se cambia un importe dudoso si existe una segunda evidencia independiente.
function reconcileAmounts(r){
  const a=audit(r);
  if(!r.items.length||a.balance==null||a.balance===0||a.mismatch)return;
  const eligible=r.items.filter(p=>p.qty>0&&p.price>0&&p.gross!=null&&
    cents(p.qty*p.price)-cents(p.gross)===cents(a.balance)&&
    r.items.some(o=>o!==p&&clean(o.name)===clean(p.name)&&o.price===p.price&&o.qty>0&&cents(o.gross)===cents(o.qty*o.price)));
  if(eligible.length===1){
    const p=eligible[0];
    p.flag='Bruto calculado. Lectura inicial '+p.gross.toFixed(2);
    p.gross=cents(p.qty*p.price)/100;
  }
}
