/* The text reader in ocr/ (Tesseract, English). It reads pictures on the device and loads only when it is first used.
   Shared by the inspection guide (VIN) and the repair calculator (condition reports). */
window.belyaOcr=(()=>{
let ocrP=null;const loadJs=u=>new Promise((y,n)=>{const s=document.createElement('script');s.src=u;s.onload=y;s.onerror=n;document.head.append(s)});
const ocr=()=>ocrP??=(async()=>{if(!self.Tesseract)await loadJs('ocr/tesseract.min.js');const at=new URL('ocr/',location.href).href;const w=await Tesseract.createWorker('eng',1,{workerPath:at+'worker.min.js',corePath:at+'tesseract-core-simd-lstm.wasm.js',langPath:at.replace(/\/$/,''),workerBlobURL:false});return w})().catch(e=>{ocrP=null;throw e});
return ocr})();
