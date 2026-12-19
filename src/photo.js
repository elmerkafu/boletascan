// El promedio local separa las letras del papel con iluminación desigual.
function processImage(c,mode=1){
  const w=c.width,h=c.height,g=c.getContext('2d'),pixels=g.getImageData(0,0,w,h),p=pixels.data;
  const gray=new Uint8Array(w*h),integral=new Uint32Array((w+1)*(h+1)),stride=w+1;
  for(let y=0;y<h;y++){
    let sum=0;
    for(let x=0;x<w;x++){
      let i=y*w+x,j=i*4,k=y*stride+x+1;
      gray[i]=(p[j]*77+p[j+1]*150+p[j+2]*29)>>8;
      sum+=gray[i];integral[k+stride]=integral[k]+sum;
    }
  }
  function mean(x,y,r){
    const l=Math.max(x-r,0),t=Math.max(y-r,0),right=Math.min(w,x+r+1),b=Math.min(h,y+r+1);
    return (integral[b*stride+right]+integral[t*stride+l]-integral[b*stride+l]-integral[t*stride+right])/((right-l)*(b-t));
  }
  const r=Math.max(11,Math.round(w/44)),small=Math.max(1,Math.round(w/460));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=i*4,base=mean(x,y,r),v=gray[i],detail=mean(x,y,small)-v;
    const shade=(base-v)*(210/Math.max(base,85));
    let out=mode===1?254-3.4*shade-2.2*detail:mode===2?275-5.8*shade-2*detail:mode===3?255-2.4*shade-4*detail:shade+detail>17?0:255;
    p[k]=p[k+1]=p[k+2]=out;
  }
  g.putImageData(pixels,0,0);
  return c;
}
// Ampliación bicúbica de fotos pequeñas antes del reconocimiento.
function enlarge(source,factor){
  const w=source.width,h=source.height,out=canvasOf(w*factor,h*factor);
  const src=source.getContext('2d').getImageData(0,0,w,h).data,g=out.getContext('2d');
  const im=g.createImageData(out.width,out.height);
  function axis(n){
    return Array.from({length:n*factor},(_,i)=>{
      const f=(i+.5)/factor-.5,left=Math.floor(f),t=f-left,u=t*t,v=u*t;
      const idx=[-1,0,1,2].map(k=>Math.max(0,Math.min(n-1,left+k)));
      return {idx,weights:[-.5*t+u-.5*v,1-2.5*u+1.5*v,.5*t+2*u-1.5*v,-.5*u+.5*v]};
    });
  }
  const ax=axis(w),ay=axis(h),tmp=new Float32Array(out.width*h);
  for(let y=0;y<h;y++)for(let x=0;x<out.width;x++){
    const {idx,weights}=ax[x];let v=0;
    for(let k=0;k<4;k++){let pos=4*(y*w+idx[k]);v+=weights[k]*(src[pos]*.3+src[pos+1]*.59+src[pos+2]*.11)}
    tmp[y*out.width+x]=v;
  }
  for(let y=0;y<out.height;y++){
    const {idx,weights}=ay[y];
    for(let x=0;x<out.width;x++){
      let v=0;
      for(let k=0;k<4;k++)v+=weights[k]*tmp[idx[k]*out.width+x];
      let j=4*(y*out.width+x);im.data[j]=im.data[j+1]=im.data[j+2]=v;im.data[j+3]=255;
    }
  }
  g.putImageData(im,0,0);return out;
}
// Tesseract a veces devuelve por separado las columnas de descripción y precio.
function aligned(tsv){
  const groups=[];
  let words=tsv.trim().split('\n').map(line=>line.split('\t')).filter(p=>p[0]==='5'&&p[11])
    .map(p=>({x:+p[6],y:+p[7]+p[9]*.55,h:+p[9],s:p[11]})).sort((a,b)=>a.y-b.y);
  for(const w of words){
    let g=groups.at(-1);
    if(!g||Math.abs(g.y-w.y)>Math.max(3,Math.min(g.h,w.h)*.62)){
      groups.push({y:w.y,h:w.h,words:[w]});continue;
    }
    g.y=(g.y*g.words.length+w.y)/(g.words.length+1);g.words.push(w);
  }
  return groups.map(g=>g.words.sort((a,b)=>a.x-b.x).map(w=>w.s).join(' ')).join('\n');
}
function rankRead(r){
  const a=audit(r);
  let v=(r.shop?3:0)+(r.ruc?3:0)+(r.date?5:0)+(r.number?5:0)+(r.total!=null?10:0)+(r.tax!=null?2:0);
  if(r.items.length){
    v+=Math.min(20,r.items.length*2)+(a.balance===0?70:0)+(a.mismatch?-12:0);
    for(let p of r.items){
      if(p.qty&&p.price!=null)v+=Math.abs(cents(p.qty*p.price)-cents(p.gross))<=1?2:-9;
      if(p.flag)v-=1;
      if(!p.qty)v-=1;
    }
  }
  return v;
}
function chooseRead(choices){
  // Elegir una versión completa del detalle evita duplicar artículos al combinar lecturas.
  const all=[...choices].sort((a,b)=>rankRead(b)-rankRead(a));
  let best={...all[0]};
  const pdf=choices.find(r=>r.source==='PDF');
  for(const key of ['shop','ruc','number','date','total','tax','printedDiscount']){
    const src=pdf?.[key]!=null&&pdf[key]!==''?pdf:all.find(r=>r[key]!=null&&r[key]!=='');
    if(src){best[key]=src[key];if(key==='tax')best.taxCheck=src.taxCheck}
  }
  best.items=best.items.map(p=>({...p}));
  reconcileAmounts(best);
  best.category=guess(best.shop);
  if(pdf)best.currency=pdf.currency;
  if(pdf&&best.source!=='PDF')best.source='PDF + OCR';
  if(!best.date)best.date='';
  return best;
}
