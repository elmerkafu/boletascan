// Libro OOXML. Todo texto de usuario se escribe como cadena, nunca como fórmula.
const xml=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function workbook(rows){
  const pkg={}, head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const put=(name,value)=>pkg[name]=fflate.strToU8(head+value);
  function relationships(items){return '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+items.map(([key,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+key+'" Target="'+path+'"/>').join('')+'</Relationships>'}
  put('_rels/.rels',relationships([['officeDocument','xl/workbook.xml']]));
  put('xl/_rels/workbook.xml.rels',relationships([['worksheet','worksheets/sheet1.xml'],['worksheet','worksheets/sheet2.xml'],['styles','styles.xml']]));
  put('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+['workbook','styles','worksheets/sheet1','worksheets/sheet2'].map((n,i)=>'<Override PartName="/xl/'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+['sheet.main','styles','worksheet','worksheet'][i]+'+xml"/>').join('')+'</Types>');
  put('xl/workbook.xml','<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Boletas" sheetId="1" r:id="rId1"/><sheet name="Resumen" sheetId="2" r:id="rId2"/></sheets><calcPr fullCalcOnLoad="1"/></workbook>');
  let styles=[[0,0,0],[1,2,0],[0,0,164],[0,0,4],[0,3,0],[0,3,164],[0,3,4]];
  put('xl/styles.xml','<styleSheet xmlns="'+ns+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><color rgb="FF193B32"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF007957"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFECF7F3"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">'+styles.map(([font,fill,num])=>'<xf fontId="'+font+'" fillId="'+fill+'" numFmtId="'+num+'" xfId="0" borderId="0" applyFill="1" applyFont="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>').join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
  function sheet(id,data,widths,filterEnd){
    const range='A1:'+String.fromCharCode(64+widths.length)+(filterEnd||data.length);
    const body=data.map((row,i)=>'<row r="'+(i+1)+'" ht="'+(i?22:29)+'" customHeight="1">'+row.map((x,j)=>{
      const ref=String.fromCharCode(65+j)+(i+1),dt=id===1&&i&&j===0,amt=id===1?[6,7].includes(j):j===3;
      const style=!i?1:(i%2===0?3:0)+(dt?2:amt?3:0);
      const tag='<c r="'+ref+'" s="'+style+'"';
      if(x===null||x==='')return tag+'/>';
      if(dt)x=Date.parse(x+'T00:00:00Z')/86400000+25569;
      if(typeof x==='object')return tag+'><f>'+xml(x.formula)+'</f><v>'+x.value+'</v></c>';
      return typeof x==='number'?tag+'><v>'+x+'</v></c>':tag+' t="inlineStr"><is><t xml:space="preserve">'+xml(x)+'</t></is></c>';
    }).join('')+'</row>').join('');
    put('xl/worksheets/sheet'+id+'.xml','<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+body+'</sheetData><autoFilter ref="'+range+'"/></worksheet>');
  }
  sheet(1,[['Fecha','Comercio','RUC','N.º de boleta','Categoría','Moneda','IGV','Total','Estado','Nota','Archivo de origen'],...rows.map(r=>[r.date,r.shop,r.ruc,r.number,r.category,r.currency,r.tax,r.total,r.status,r.note,r.file])],[16,37,18,23,24,13,16,18,23,36,38]);
  const sums=[['Categoría','Moneda','Boletas','Total']],last=rows.length+1;
  const col=c=>'Boletas!$'+c+'$2:$'+c+'$'+last;
  function add(label,currency,list,all){
    const n=sums.length+1;
    const where=col('F')+',B'+n+(all?'':','+col('E')+',A'+n);
    sums.push([label,currency,{formula:'COUNTIFS('+where+')',value:list.length},{formula:'SUMIFS('+col('H')+','+where+')',value:list.reduce((s,r)=>s+Math.round(r.total*100),0)/100}]);
  }
  const currencies=[...new Set(rows.map(r=>r.currency))].sort();
  for(let c of currencies){
    const group=rows.filter(r=>r.currency===c);
    for(let k of [...new Set(group.map(r=>r.category))].sort())add(k,c,group.filter(r=>r.category===k),false);
  }
  const end=sums.length;sums.push([]);
  for(let c of currencies)add('TOTAL',c,rows.filter(r=>r.currency===c),true);
  sheet(2,sums,[29,16,14,22],end);
  return fflate.zipSync(pkg);
}
