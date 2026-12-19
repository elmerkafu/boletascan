// Libro OOXML. Todo texto de usuario se escribe como cadena, nunca como fórmula.
const xml=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function workbook(rows){
  const pkg={}, head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const put=(name,value)=>pkg[name]=fflate.strToU8(head+value);
  function relationships(items){return '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+items.map(([key,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+key+'" Target="'+path+'"/>').join('')+'</Relationships>'}
  put('_rels/.rels',relationships([['officeDocument','xl/workbook.xml']]));
  put('xl/_rels/workbook.xml.rels',relationships([['worksheet','worksheets/sheet1.xml'],['worksheet','worksheets/sheet2.xml'],['worksheet','worksheets/sheet3.xml'],['worksheet','worksheets/sheet4.xml'],['styles','styles.xml']]));
  put('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+['workbook','styles','worksheets/sheet1','worksheets/sheet2','worksheets/sheet3','worksheets/sheet4'].map((n,i)=>'<Override PartName="/xl/'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+['sheet.main','styles','worksheet','worksheet','worksheet','worksheet'][i]+'+xml"/>').join('')+'</Types>');
  put('xl/workbook.xml','<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Boletas" sheetId="1" r:id="rId1"/><sheet name="Detalle" sheetId="2" r:id="rId2"/><sheet name="Categorías" sheetId="3" r:id="rId3"/><sheet name="Comercios" sheetId="4" r:id="rId4"/></sheets><calcPr fullCalcOnLoad="1"/></workbook>');
  let styles=[[0,0,0],[1,2,0],[0,0,164],[0,0,4],[0,3,0],[0,3,164],[0,3,4]];
  put('xl/styles.xml','<styleSheet xmlns="'+ns+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><color rgb="FF193B32"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF007957"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFECF7F3"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">'+styles.map(([font,fill,num])=>'<xf fontId="'+font+'" fillId="'+fill+'" numFmtId="'+num+'" xfId="0" borderId="0" applyFill="1" applyFont="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>').join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
  function sheet(id,data,widths,filterEnd){
    const range='A1:'+String.fromCharCode(64+widths.length)+(filterEnd||data.length);
    const body=data.map((row,i)=>'<row r="'+(i+1)+'" ht="'+(i?22:29)+'" customHeight="1">'+row.map((x,j)=>{
      const ref=String.fromCharCode(65+j)+(i+1),dt=id<=2&&i&&j===1,amt=([[],[7,8,10,11,12,13],[10,11,12,13],[3,4,5],[3,4,5,6]][id]).includes(j);
      const style=!i?1:(i%2===0?3:0)+(dt?2:amt?3:0);
      const tag='<c r="'+ref+'" s="'+style+'"';
      if(x==null||x==='')return tag+'/>';
      if(dt&&iso(x))x=Date.parse(x+'T00:00:00Z')/86400000+25569;
      if(typeof x==='object')return tag+'><f>'+xml(x.formula)+'</f><v>'+x.value+'</v></c>';
      return typeof x==='number'?tag+'><v>'+x+'</v></c>':tag+' t="inlineStr"><is><t xml:space="preserve">'+xml(x)+'</t></is></c>';
    }).join('')+'</row>').join('');
    put('xl/worksheets/sheet'+id+'.xml','<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+body+'</sheetData><autoFilter ref="'+range+'"/></worksheet>');
  }
  const bills=[['ID lote','Fecha','N.º de boleta','Comercio','RUC','Tipo de comercio','Moneda','IGV','Total boleta','Líneas','Bruto','Descuentos','Neto detalle','Diferencia','Control del detalle','Estado','Nota','Archivo de origen']];
  const detail=[['ID lote','Fecha','N.º de boleta','Comercio','Línea','Producto','Categoría','Moneda','Cantidad','Unidad','P. unitario','Bruto','Descuento','Neto','Observación']];
  const products=[],fx=(formula,value)=>({formula,value});
  const amount=(a,key)=>a.reduce((sum,p)=>sum+cents(p[key]),0)/100;
  const count=rows.reduce((sum,r)=>sum+(r.items?.length||0),0)+1;
  rows.forEach((r,i)=>{
    const id='B'+String(i+1).padStart(4,'0'),a=audit(r),row=i+2;
    const common=[id,r.date,r.number,r.shop];
    for(const [idx,p] of (r.items||[]).entries()){
      const line=detail.length+1;
      products.push({...p,currency:r.currency,net:net(p)});
      detail.push([...common,idx+1,p.name,p.category,r.currency,p.qty,p.unit,p.price,p.gross,p.discount,
        p.gross==null?null:fx('ROUND(L'+line+'-M'+line+',2)',net(p)),productIssue(p)]);
    }
    const size=r.items?.length||0;
    const sumFor=(col,val)=>size?fx('SUMIF(Detalle!$A$2:$A$'+count+',A'+row+',Detalle!$'+col+'$2:$'+col+'$'+count+')',val):null;
    const notes=[r.note,r.taxCheck&&!r.reviewed?'Verificar IGV':'',!r.date?'Sin fecha':'',!r.number?'Sin número':''].filter(Boolean).join(' · ');
    bills.push([...common,r.ruc,r.category,r.currency,r.tax,r.total,size,sumFor('L',a.gross),sumFor('M',a.discount),sumFor('N',a.detail),
      r.total==null?null:fx('ROUND(I'+row+'-M'+row+',2)',a.balance),a.state,r.status,notes,r.file]);
  });
  sheet(1,bills,[13,16,23,34,18,24,13,14,18,12,15,18,17,17,24,19,36,36]);
  sheet(2,detail,[13,16,23,32,10,42,25,13,14,12,16,15,16,16,36]);
  const byCategory=[['Categoría de producto','Moneda','Líneas','Bruto','Descuentos','Neto']],
    byShop=[['Comercio','Moneda','Boletas','Total boletas','Descuentos','Neto detalle','Diferencia']];
  const cc=[...new Set(rows.map(r=>r.currency))].sort();
  const col=(sheet,col,last)=>sheet+'!$'+col+'$2:$'+col+'$'+Math.max(2,last);
  function group(product,ccy,name,all=false){
    const dest=product?byCategory:byShop,src=product?products:rows,key=product?'category':'shop',n=dest.length+1;
    const data=src.filter(r=>r.currency===ccy&&(all||String(r[key]).toLowerCase()===String(name).toLowerCase()));
    const ref=c=>col(product?'Detalle':'Boletas',c,src.length+1);
    const criteria=ref(product?'H':'G')+',B'+n+(all?'':','+ref(product?'G':'D')+','+
      (name?'SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(A'+n+',"~","~~"),"*","~*"),"?","~?")':'""'));
    const sum=(c,v)=>fx('SUMIFS('+ref(c)+','+criteria+')',v);
    const vals=product?[sum('L',amount(data,'gross')),sum('M',amount(data,'discount')),sum('N',amount(data,'net'))]:
      [sum('I',amount(data,'total')),sum('L',amount(data.map(audit),'discount')),sum('M',amount(data.map(audit),'detail')),sum('N',amount(data.map(audit),'balance'))];
    dest.push([all?'TOTAL':name||'Sin comercio',ccy,fx('COUNTIFS('+criteria+')',data.length),...vals]);
  }
  for(const c of cc){
    for(const name of [...new Set(products.filter(r=>r.currency===c).map(r=>r.category))].sort())group(true,c,name);
    for(const name of [...new Map(rows.filter(r=>r.currency===c).map(r=>[r.shop.toLowerCase(),r.shop])).values()].sort())group(false,c,name);
  }
  const lastC=byCategory.length,lastS=byShop.length;
  byCategory.push([]);byShop.push([]);
  for(const c of cc){group(true,c,'',true);group(false,c,'',true)}
  sheet(3,byCategory,[32,16,13,18,18,18],lastC);
  sheet(4,byShop,[40,15,14,19,19,19,19],lastS);
  return fflate.zipSync(pkg);
}
