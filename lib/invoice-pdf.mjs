import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdir,mkdtemp,writeFile,unlink,rmdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const execute=promisify(execFile);
export const MAX_PDF_BYTES=5*1024*1024;
export async function extractInvoicePdf(bytes) {
  if(!bytes.length||bytes.length>MAX_PDF_BYTES||bytes.subarray(0,5).toString('ascii')!=='%PDF-')throw Object.assign(new Error('Selecione um PDF válido de até 5 MB.'),{status:400});
  const base=fileURLToPath(new URL('../.local/invoice-tmp/',import.meta.url));
  await mkdir(base,{recursive:true});const folder=await mkdtemp(join(base,'pdf-')),file=join(folder,'nota.pdf');
  try {
    await writeFile(file,bytes,{flag:'wx'});
    const calibre='C:/Program Files/Calibre2/app/bin/pdftotext.exe';
    const executable=process.env.PDFTOTEXT_PATH||(existsSync(calibre)?calibre:'pdftotext');
    const {stdout}=await execute(executable,['-layout','-enc','UTF-8',file,'-'],{encoding:'utf8',timeout:15000,maxBuffer:2000000,windowsHide:true});
    if(stdout.length>300000||stdout.split('\f').length>31)throw Object.assign(new Error('PDF excede o limite de 30 páginas ou 300 mil caracteres. Separe as notas em arquivos individuais.'),{status:422});
    const text=stdout.trim();
    if(text.replace(/\s/g,'').length<30)throw Object.assign(new Error('PDF sem texto extraível. Pode ser uma digitalização: use OCR ou importe o XML original da nota.'),{status:422});
    return {text,extractor:'pdftotext-layout',requiresReview:true};
  } catch(error) {
    if(error.status)throw error;
    throw Object.assign(new Error(error.code==='ENOENT'?'Leitor de PDF indisponível. Instale Poppler ou configure PDFTOTEXT_PATH para o pdftotext.':'Não foi possível ler o PDF. Verifique se está íntegro, sem senha e dentro dos limites. PDFs digitalizados exigem OCR.'),{status:422});
  } finally {await unlink(file).catch(()=>{});await rmdir(folder).catch(()=>{});}
}
