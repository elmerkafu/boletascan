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
      clearTimeout(timer);resolve(data.text);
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
  const k=Math.min(2,Math.max(1,1350/img.width),3000/Math.max(img.width,img.height),Math.sqrt(5200000/(img.width*img.height)));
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
  const qr=readCode(canvas);
  let raw=digital,data=parseReceipt(raw,qr),source='PDF',error='';
  if(retry||!data.shop||!data.date||data.total===null||digital.length<35){
    progress?.('Preparando lector en español');
    const copy=canvasOf(canvas.width,canvas.height),ctx=copy.getContext('2d');
    ctx.filter=retry?'grayscale(1) contrast(155%)':'grayscale(1) contrast(112%)';
    ctx.drawImage(canvas,0,0);
    try{
      const ocr=await recognize(copy,retry?'11':'6');
      const other=parseReceipt(ocr,qr);
      if(digital){
        for(let key of ['date','shop','number','ruc','total','tax'])if(data[key]===''||data[key]===null)data[key]=other[key];
        data.category=guess(data.shop);raw+='\n\n'+ocr;source='PDF + OCR';
      }else{raw=ocr;data=other;source='OCR'}
    }catch{
      error='No se pudo leer el texto. Completa los datos manualmente.';
      source=digital?'PDF':'Imagen';
    }
    copy.width=0;
  }
  if(qr)source='QR + '+source;
  canvas.width=0;
  return {...data,image,source,raw,error,reviewed:false};
}
