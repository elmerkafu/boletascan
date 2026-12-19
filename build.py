"""Genera el HTML autocontenido. Ejecutar tras npm ci --ignore-scripts."""
from pathlib import Path
from base64 import b64encode
from html import escape
import gzip,os,re
os.chdir(Path(__file__).resolve().parent)
modules=Path("node_modules")
if not modules.is_dir():modules=Path("../node_modules")
def b64(data):return b64encode(data).decode()
def get(p):return (modules/p).read_bytes()
def code(p):return Path('src',p).read_text()
def script(s):return '<script>'+re.sub(r'</script',r'<\\/script',s,flags=re.I)+'</script>'
def compile_page():
    html=code('page.html')
    licenses=[]
    for path in ['tesseract.js-core/LICENSE','pdfjs-dist/LICENSE','jsqr/LICENSE','fflate/LICENSE','@fontsource-variable/manrope/LICENSE']:
        licenses.append(path+'\n'+get(path).decode())
    licenses.append('Tesseract Spanish traineddata, tessdata_fast (Apache 2.0), empaquetado con @tesseract.js-data/spa 1.0.0 (MIT, Balearica).')
    vendor=''
    for path in ['fflate/umd/index.js','jsqr/dist/jsQR.js']:
        vendor+=script(get(path).decode())+'\n'
    for key,path in dict(core='tesseract.js-core/tesseract-core-simd-lstm.wasm.js',worker='ocr.js',spanish='@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz',pdfmain='pdfjs-dist/build/pdf.min.mjs',pdfworker='pdfjs-dist/build/pdf.worker.min.mjs').items():
        data=code(path).encode() if key=='worker' else get(path)
        if key!='spanish':data=gzip.compress(data,mtime=0)
        vendor+='<script type="application/octet-stream" id="'+key+'">'+b64(data)+'</script>\n'
    for k,v in dict(style=code('style.css'),font=b64(get('@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2')),art=code('art.svg'),licenses=escape('\n\n'.join(licenses)),vendor=vendor,code='\n'.join(code(p+'.js') for p in ['icons','read','items','excel','photo','scan','editor','app'])).items():
        html=html.replace('@@'+k+'@@',v)
    return html
if __name__=='__main__':
    Path('dist').mkdir(exist_ok=True)
    Path('dist/index.html').write_text(compile_page())
