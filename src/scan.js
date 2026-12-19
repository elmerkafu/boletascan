// Los modelos, el motor WASM y los dos workers salen del propio HTML.
const $=id=>document.getElementById(id);
function bytes(id){
  const data=$(id).textContent;
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(data);
  const s=atob(data),a=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
  return a;
}
function scriptURL(...ids){
  return URL.createObjectURL(new Blob(ids.flatMap(id=>[fflate.gunzipSync(bytes(id)),'\n;\n']),{type:'text/javascript'}));
}
let engine,ocrURL,pdfEngine,progress;
async function recognize(canvas,mode='6'){
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  const png=await blob.arrayBuffer();
  let lang;
  if(!engine){
    ocrURL??=scriptURL('core','worker');
    lang=fflate.gunzipSync(bytes('spanish'));
    engine=new Worker(ocrURL);
  }
  return new Promise((resolve,reject)=>{
    const fail=err=>{clearTimeout(timer);release();reject(err)};
    const timer=setTimeout(()=>fail(Error('Tiempo excedido')),90000);
    engine.onerror=fail;
    engine.onmessage=({data})=>{
      if(data.error)return fail(Error(data.error));
      if('progress' in data)return progress?.('Leyendo texto · '+data.progress+' %');
      clearTimeout(timer);resolve(data);
    };
    engine.postMessage({png,lang,mode},[png]);
  });
}
function canvasOf(w,h){
  const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);
  const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='white';g.fillRect(0,0,c.width,c.height);return c;
}
async function fromFile(blob){
  const img=await createImageBitmap(blob);
  const k=Math.min(1,4500/Math.max(img.width,img.height),Math.sqrt(6500000/(img.width*img.height)));
  const c=canvasOf(img.width*k,img.height*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();return c;
}
function asBlob(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('imagen')),'image/jpeg',.9))}
async function openPDF(file){
  if(!pdfEngine){
    const lib=await import(scriptURL('pdfmain'));
    lib.GlobalWorkerOptions.workerSrc=scriptURL('pdfworker');
    pdfEngine=lib;
  }
  const load=pdfEngine.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useWasm:false,useSystemFonts:true,useWorkerFetch:false,maxImageSize:35000000});
  try{return await load.promise}catch(e){await load.destroy();throw e}
}
async function pdfPage(doc,n){
  const page=await doc.getPage(n),base=page.getViewport({scale:1});
  const scale=Math.min(3.5,1550/base.width,3000/base.height);
  const viewport=page.getViewport({scale}),c=canvasOf(viewport.width,viewport.height);
  await page.render({canvasContext:c.getContext('2d'),viewport}).promise;
  const items=(await page.getTextContent()).items;
  const lines=[];
  for(let it of items){
    if(!it.str?.trim())continue;
    const y=it.transform[5],x=it.transform[4];
    let line=lines.find(l=>Math.abs(l.y-y)<Math.max(1.5,Math.abs(it.height)*.35));
    if(!line){line={y,words:[]};lines.push(line)}
    line.words.push({x,s:it.str.trim()});
  }
  const text=lines.sort((a,b)=>b.y-a.y).map(l=>l.words.sort((a,b)=>a.x-b.x).map(w=>w.s).join(' ')).join('\n');
  page.cleanup();return {canvas:c,text};
}
function readCode(c){
  const k=Math.min(1,1500/Math.max(c.width,c.height)),s=canvasOf(c.width*k,c.height*k),g=s.getContext('2d');
  g.drawImage(c,0,0,s.width,s.height);
  function region(ctx,x,y,w,h){
    try{return readQR(jsQR(ctx.getImageData(x,y,w,h).data,w,h,{inversionAttempts:'dontInvert'})?.data)}catch{return null}
  }
  let qr=region(g,0,0,s.width,s.height);
  if(!qr&&k<.88){
    const h=Math.floor(c.height*.48);
    qr=region(c.getContext('2d'),0,c.height-h,c.width,h);
  }
  return qr;
}
async function scan(canvas,digital='',retry=false){
  const image=await asBlob(canvas);
  progress?.('Buscando código QR');
  const qr=readCode(canvas),choices=[];
  function candidate(raw,source,confidence){
    const r={...parseReceipt(raw,qr),raw,source,confidence};
    choices.push(r);return r;
  }
  let error='';
  const pdf=digital.trim()?candidate(digital,'PDF',null):null;
  if(!pdf||!pdf.items.length||audit(pdf).balance!==0||retry){
    const factor=Math.min(canvas.width<480?3:canvas.width<900?2:1,Math.max(1,Math.floor(Math.min(4500/canvas.height,Math.sqrt(5700000/(canvas.width*canvas.height))))));
    const base=factor>1?enlarge(canvas,factor):canvas;
    for(let pass of (retry?[3,1,2]:[1,3])){
      progress?.(choices.length?'Comprobando el detalle con otra lectura…':'Preparando imagen…');
      const copy=canvasOf(base.width,base.height);
      copy.getContext('2d').drawImage(base,0,0);
      try{
        processImage(copy,pass);
        const result=await recognize(copy,pass===2?'11':'6');
        candidate(result.text,'OCR',result.confidence);
        const positioned=aligned(result.tsv);
        if(positioned.trim()!==result.text.trim())candidate(positioned,'OCR',result.confidence);
        const best=chooseRead(choices),a=audit(best);
        if(!retry&&best.items.length&&a.balance===0&&!a.mismatch&&best.items.every(p=>!productIssue(p)||p.flag==='Unidad supuesta'))break;
        if(!retry&&!best.items.length&&best.total!=null&&result.confidence>=87&&best.number&&best.date)break;
      }catch{
        if(!choices.length)error='No se pudo leer la imagen. Puedes completar el detalle manualmente.';
        break;
      }finally{copy.width=0}
    }
    if(base!==canvas)base.width=0;
  }
  if(!choices.length)candidate('','Imagen',null);
  const best=chooseRead(choices);
  if(qr)best.source='QR + '+best.source;
  canvas.width=0;
  return {...best,image,error,reviewed:false,qr};
}
