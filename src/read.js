// Extracción de datos de comprobantes peruanos. No se consulta a SUNAT.
const categories = {
  'Alimentación':/restaur|polleria|cafeter|panader|chifa|pizza|ceviche|burger|cafe\b|comida|pasteler|pizzeria/,
  'Supermercado':/plaza vea|plazavea|wong|metro\b|supermerc|tottus|minimarket|vivanda|mercado|mass\b|makro|tambo|oxxo|bodega/,
  'Transporte':/taxi|uber|cabify|viaje|transporte|peaje|gasol|grifo|repsol|primax|petroperu/,
  'Salud':/botica|farmacia|inkafarma|mifarma|clinica|hospital|salud|medic/,
  'Mascotas':/veterin|petshop|pet shop|mascota/,
  'Hogar':/sodimac|promart|maestro|ferreteria|mueble/,
  'Ropa':/zapater|textil|moda|calzado|ropa\b/,
  'Servicios':/telefonica|movistar|claro\b|entel|enel|sedapal|luz del sur/,
  'Educación':/colegio|instituto|universidad|libreria/,
  'Entretenimiento':/cine|teatro|juegos/,
  'Otros':/$^/
};
function clean(s){return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}
function guess(shop){return Object.keys(categories).find(c=>categories[c].test(clean(shop)))||'Otros'}
function iso(s){
  let p=String(s).match(/\b(\d{4}|\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4}|\d{2})\b/);
  if(!p)return '';
  let [y,m,d]=p[1].length===4?[+p[1],+p[2],+p[3]]:[+p[3],+p[2],+p[1]];
  if(y<100)y+=2000;
  const dt=new Date(Date.UTC(y,m-1,d));
  return y>=1900&&y<2200&&dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?dt.toISOString().slice(0,10):'';
}
function money(s){
  let a=String(s??'').trim().replace(/\s/g,'');
  if(!/^(?:\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)$/.test(a))return null;
  a=a.replace(/[.,](?=\d{3}(?:[.,]|$))/g,'').replace(',','.');
  return +a<=999999999.99?Math.round(+a*100)/100:null;
}
function readQR(s){
  let p=(s||'').trim().split('|').map(x=>x.trim());
  if(p.length<7||!/^\d{11}$/.test(p[0])||!/^(01|03)$/.test(p[1])||!/^[a-z\d]{1,4}$/i.test(p[2])||!/^\d{1,10}$/.test(p[3]))return null;
  if(!iso(p[6])||money(p[5])===null)return null;
  return {ruc:p[0],number:p[2]+'-'+p[3],date:iso(p[6]),total:money(p[5]),tax:money(p[4])};
}
function getAmounts(line){
  return [...line.replace(/s\s*\/\.?/ig,' ').matchAll(/(?:^|[^\d.,-])(\d{1,3}(?:[.,]\d{3})+[.,]\d{2}|\d+[.,]\d{1,2}|\d{1,9})(?![\d.,%])/g)].map(m=>money(m[1])).filter(v=>v!==null)
}
function parseReceipt(text,qr=null){
  const lines=text.split(/\r?\n/).map(s=>s.trim().replace(/\s+/g,' ')).filter(Boolean);
  const t=clean(lines.join('\n')), ar=t.split('\n');
  let shop=lines.slice(0,9).find(s=>s.length>=3&&/[a-záéíóúñ]{3}/i.test(s)&&
    !/^(?:av\.?|jr\.?|calle|local|dir\.?|direccion|tienda n|urb\.?|mz\.?|sucursal|telefono|tel\.?|cajero|señor|senor|cliente|dni|www|https?|cantidad|pago|item|vendedor|descripcion|caja|efectivo|tarjeta|serie|copia|vuelto)\b|boleta|factura|r\.?\s*u\.?\s*c\b|fecha|nota de|electronica|total|igv|comprobante|ticket|autorizado|consumidor final|emision|\d{6}|representacion impresa|^s\s*\/|^son:|^hora\b/i.test(clean(s)))||'';
  shop=shop.replace(/^[^a-záéíóúñ0-9]+/i,'').replace(/\s+[-|]\s*$/,'').trim();
  if(/^plaza\s*[vy]ea\b/.test(clean(shop)))shop='Plaza Vea';
  if(/^[\d\s|.,]+$/.test(shop)||/\d[.,]\d\d$/.test(shop)||/^\d{5,}/.test(shop))shop='';
  let ruc=(t.match(/\br\.?\s*u\.?\s*c\.?[\s:#-]*(\d(?:[ \t]?\d){10})\b/)?.[1]||t.match(/\b(?:20|10|15|17)\d{9}\b/)?.[0]||'').replace(/\s/g,'');
  const serial=t.match(/\b([bf][a-z0-9]{3}|\d{3,4}(?=[ \t]*[-–—]\d{4,}))[ \t]*(?:-|–|—|n[º°o.]*)[ \t]*(\d{1,10})\b/i)||t.match(/\b([bf][a-z0-9]{3})[ \t]+(\d{3,10})\b/i);
  let date=iso(ar.find(l=>/emision|fecha/.test(l)&&iso(l))||'')||iso(t);
  let total=null,tax=null,taxCheck=false;
  const totals=[];
  let sub=null;
  const normalized=ar.map(l=>l.replace(/t[o0][trf][a4][1li]/g,'total').replace(/i\.?\s*g\.?\s*v\.?/g,'igv').replace(/(\d)[;:](\d{2})\b/g,'$1.$2'));
  const values=normalized.map(l=>decimalTokens(cleanLine(l)).at(-1)?.v??null);
  ar.forEach((l,i)=>{
    const a=normalized[i];
    if(/sub\s*total/.test(a))sub=values[i];
    if(/\bigv\b/.test(a)&&!/inclu|gravada|exonerada/.test(a)){
      const ig=getAmounts(a.replace(/18(?:[.,]00)?\s*%/,'')).at(-1);
      if(ig!=null)tax=ig;
    }
    if(/sub\s*total|op\.?\s*grav|total (?:de )?(?:unid|bolsas|art|item|producto|desc|ahorro|impuesto|igv|operac|grav|inafec|exon|venta grav|cantidad)|vuelto|redondeo/.test(a))return;
    let score=/total a pagar|importe total|monto total|total venta|total pagado/.test(a)?4:/\btotal\b/.test(a)?3:/\ba pagar\b|^importe\b/.test(a)?2:0;
    if(!score)return;
    let v=getAmounts(a).at(-1);
    if(v==null&&/^(?:s\s*\/\.?|us\$|\$)?\s*[\d,.]+$/i.test(ar[i+1]||''))v=getAmounts(ar[i+1]).at(-1);
    if(v!=null&&!(a.includes('importe')&&/descrip|cantidad|precio|codigo/.test(a))){
      const quality=score+(values[i]!=null?5:0);
      totals.push({value:v,quality});
    }
  });
  if(totals.length){
    for(let candidate of totals)candidate.quality+=Math.min(3,values.filter(v=>v===candidate.value).length);
    total=totals.sort((a,b)=>b.quality-a.quality)[0].value;
  }
  if(total==null&&sub!=null&&values.filter(v=>v===sub).length>=2)total=sub;
  if(!qr&&total!=null&&tax==null){
    for(let i=0;i<ar.length-1;i++){
      if(/gravada|cravada|gr[áa]vada/.test(ar[i])&&values[i]!=null&&values[i+1]!=null&&
       cents(values[i])+cents(values[i+1])===cents(total)&&cents(values[i]*.18)===cents(values[i+1])){
        tax=values[i+1];taxCheck=true;
      }
    }
  }
  const currency=/\busd\b|us\s*\$|dolares|^\s*total\s*:?\s*\$/m.test(t)?'USD':'PEN';
  const data={shop,ruc,number:serial?serial[1].toUpperCase()+'-'+serial[2]:'',date,total,tax,category:guess(shop),currency,note:''};
  if(qr){
    const printed=data.number;
    Object.assign(data,qr.tax===null?{...qr,tax}:qr);
    if(printed.replace(/-0+/,'-')===qr.number.toUpperCase().replace(/-0+/,'-'))data.number=printed;
  }
  if(data.total!==null&&data.tax>data.total)data.tax=null;
  Object.assign(data,extractItems(text,data.category),{taxCheck});
  reconcileAmounts(data);
  return data;
}
function ambiguous(r){
  return !r.reviewed&&/^[BF][0-9OIL]{3}-/i.test(r.number)&&/[OIL]/i.test(r.number.slice(1,4))&&!r.source?.includes('QR');
}
function duplicateKey(r){
  if(!r.number||(!r.ruc&&!r.shop))return '';
  return (r.ruc||clean(r.shop))+'|'+r.number.toUpperCase().replace(/\s/g,'').replace(/-0+/,'-');
}
