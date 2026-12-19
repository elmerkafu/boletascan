// Worker local, una imagen por turno. Solo usa el sistema de archivos en RAM de WASM.
let moduleOCR, api;
self.onmessage=async({data})=>{
  try{
    if(!api){
      moduleOCR=await TesseractCore({TesseractProgress(p){
        postMessage({progress:Math.min(100,Math.max(0,Math.round((p-30)/.7)))});
      }});
      moduleOCR.FS.writeFile('/spa.traineddata',data.lang);
      api=new moduleOCR.TessBaseAPI();
      if(api.Init('/', 'spa',1,null)===-1)throw Error('No se pudo abrir el modelo');
      api.SetVariable('user_defined_dpi','300');
    }
    api.SetVariable('tessedit_pageseg_mode',data.mode);
    moduleOCR.FS.writeFile('/input',new Uint8Array(data.png));
    if(api.SetImageFile(1,0)===1)throw Error('Imagen no reconocida');
    api.Recognize(null);
    const text=api.GetUTF8Text(),tsv=api.GetTSVText(),confidence=api.MeanTextConf();
    moduleOCR.FS.unlink('/input');
    postMessage({text,tsv,confidence});
  }catch(e){postMessage({error:String(e)})}
};
