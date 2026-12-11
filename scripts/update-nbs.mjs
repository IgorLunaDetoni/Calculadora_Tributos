import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

export const source='https://www.gov.br/mdic/pt-br/assuntos/sdic/comercio-e-servicos/nbs-nomenclatura-brasileira-de-servicos/arquivos/nbs2-0.csv/@@download/file';
export function parseNbsCsv(bytes) {
  // The MDIC download uses Windows-1252, including accented descriptions.
  const text=new TextDecoder('windows-1252').decode(bytes);
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++) {
    const char=text[i];
    if(char==='"') {
      if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;
    } else if(!quoted&&(char===';'||char==='\n')) {
      row.push(cell.trim());cell='';
      if(char==='\n'){rows.push(row);row=[];}
    } else cell+=char;
  }
  if(quoted)throw new Error('CSV NBS incompleto. A lista anterior foi preservada.');
  if(cell||row.length){row.push(cell.trim());rows.push(row);}
  const entries=rows.filter(row=>/^1\.\d{4}\.\d{2}\.\d{2}$/.test(row[0])).map(([code,description])=>({code:code.replaceAll('.',''),description}));
  if(entries.length<800||new Set(entries.map(row=>row.code)).size!==entries.length||entries.some(row=>!row.description||row.description.includes('\uFFFD')))throw new Error('Lista NBS inesperada. A lista anterior foi preservada.');
  return entries.sort((a,b)=>a.code.localeCompare(b.code));
}
async function main() {
  let bytes;
  if(process.argv[2])bytes=await readFile(process.argv[2]);
  else {
    const response=await fetch(source,{signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw new Error(`MDIC retornou HTTP ${response.status}. A lista anterior foi preservada.`);
    bytes=new Uint8Array(await response.arrayBuffer());
  }
  const entries=parseNbsCsv(bytes);
  const metadata={version:'2.0',source,retrievedAt:new Date().toISOString(),sha256:createHash('sha256').update(bytes).digest('hex'),count:entries.length};
  await writeFile(new URL('../public/nbs-data.mjs',import.meta.url),`// Fonte pública oficial: MDIC. Atualize com npm run sync:nbs.\nexport const metadata=${JSON.stringify(metadata)};\nexport const nbsEntries=${JSON.stringify(entries)};\n`,'utf8');
  console.log(`${entries.length} códigos NBS salvos para consulta local.`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
