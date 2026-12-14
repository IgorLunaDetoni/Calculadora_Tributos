import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {createApp} from '../server.mjs';
import {extractInvoicePdf,MAX_PDF_BYTES} from '../lib/invoice-pdf.mjs';
import {pdfSuggestions,sameSource,attachPdfImporter,pdfOperationDefaults,validateSourceSeller,futureSalePending} from '../public/pdf-import.mjs';
import {calculationMemory} from '../public/calculation-memory.mjs';
import {analyzeDanfe,renderDanfeAnalysis} from '../public/danfe-analysis.mjs';
import {demonstration} from '../public/domain.mjs';

test('DANFE analysis checks ICMS by item without turning documentary taxes into payment retentions',()=>{
  const text=`DANFE
CÁLCULO DO IMPOSTO
BC ICMS   VALOR ICMS   BC ICMS SUBSTITUIÇÃO   VALOR ICMS SUBS   VALOR IMP. IMPORTAÇÃO   VALOR TOTAL DOS PRODUTOS
188,33       22,60         0,00                  0,00               0,00                   179,98
VALOR FRETE    VALOR SEGURO    VALOR DESCONTO    OUTRAS DESPESAS ACESSÓRIAS VALOR IPI    VALOR TOTAL DA NOTA
8,35              0,00           0,00                0,00                   0,00               188,33
TRANSPORTADOR
DADOS DO PRODUTO / SERVIÇO
1  PRODUTO A  84716053 700 6108 UN 1,0000 79,99 79,99 83,70 10,04 0,00 12,00 0,00
2  PRODUTO B  84716053 700 6108 UN 1,0000 99,99 99,99 104,63 12,56 0,00 12,00 0,00
DADOS ADICIONAIS`;
  const analysis=analyzeDanfe(text);
  assert.equal(analysis.totals.invoiceTotal,'188.33');assert.equal(analysis.totals.icms,'22.60');assert.equal(analysis.totals.ipi,'0.00');
  assert.equal(analysis.items.length,2);assert.equal(analysis.items[0].calculatedIcms,10.04);assert.equal(analysis.items[1].calculatedIcms,12.56);
  assert.equal(analysis.sumIcms,22.60);assert.deepEqual(analysis.issues,[]);
  assert.equal(analysis.items[0].icmsCst,'700');assert.equal(analysis.items[0].cst,undefined);assert.equal(analysis.items[0].base,undefined);
  assert.equal(analysis.retentionStatus,'undetermined');assert.equal(analysis.cbsIbsStatus,'not-extracted');
  assert.match(renderDanfeAnalysis(analysis),/Retenção no pagamento: não determinada/);
  const changed=analyzeDanfe(text.replace('10,04','11,04'));assert.ok(changed.issues.length>0);
  const incomplete=analyzeDanfe(text.replace(/^2  PRODUTO B.*$/m,''));assert.ok(incomplete.issues.length>0);
  assert.equal(analyzeDanfe('Outro tipo de nota'),null);
  assert.match(renderDanfeAnalysis(null),/não significa ausência/);
  const noTotals=analyzeDanfe('DANFE\nCÁLCULO DO IMPOSTO\nDADOS ADICIONAIS');assert.equal(noTotals.totals.icms,undefined);
});

test('Applying PDF items renumbers and reads only operation cards while review cards remain open',async()=>{
  const source=await readFile(new URL('../public/app.js',import.meta.url),'utf8');
  // Exercise the production functions with the review dialog still populated,
  // exactly as it is while the PDF confirmation calls addItem/syncCompany.
  const functions=source.slice(source.indexOf('function renumberItems()'),source.indexOf('function syncMode()'));
  const makeCard=base=>{
    const fields={'.item-title':{textContent:''},'.remove-item':{disabled:false}};
    for(const name of ['base','code','cst','class','activity','is-cst','is-class','is-rate','is-value'])fields[`.item-${name}`]={value:name==='base'?base:'0'};
    fields['.item-selective']={checked:false};
    return {dataset:{},querySelector:selector=>fields[selector]||null,fields};
  };
  const operations=[makeCard('100'),makeCard('200')];
  const reviewCard={querySelector:()=>null};
  const inputs=new Proxy({}, {get:()=>({value:'',checked:false})});
  const context={
    $:selector=>inputs[selector],
    $$:selector=>selector==='#items > .item-card'?operations:selector==='.item-card'?[...operations,reviewCard]:[],
    company:()=>({regime:'regular'})
  };
  runInNewContext(functions,context);
  context.renumberItems();
  assert.equal(operations[0].fields['.item-title'].textContent,'Item 01');
  assert.equal(operations[1].fields['.item-title'].textContent,'Item 02');
  assert.equal(operations[0].fields['.remove-item'].disabled,false);
  const draft=context.draft();assert.equal(draft.items.length,2);assert.equal(draft.items[1].base,'200');
  operations.pop();context.renumberItems();assert.equal(operations[0].fields['.remove-item'].disabled,true);
});

function samplePdf(text='NOTA FISCAL - DATA DA EMISSAO: 11/12/2026 - VALOR TOTAL DA NOTA: 1.234,56') {
  const content=`BT /F1 10 Tf 40 700 Td (${text.replace(/[()\\]/g,'\\$&')}) Tj ET`;
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 900 800] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`];
  let pdf='%PDF-1.4\n';const offsets=[0];
  objects.forEach((object,index)=>{offsets.push(Buffer.byteLength(pdf));pdf+=`${index+1} 0 obj\n${object}\nendobj\n`;});
  const start=Buffer.byteLength(pdf);
  pdf+=`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(offset=>String(offset).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return Buffer.from(pdf);
}
test('PDF suggestions never infer fiscal bases, items, emitters or tax classifications',()=>{
  const key='35261211222333000181550010000000011000000010';
  const text=`CHAVE DE ACESSO: ${key.match(/.{4}/g).join(' ')}\nDATA DA EMISSÃO: 11/12/2026\nVALOR TOTAL DA NOTA: R$ 1.234,56\nNCM 84713012 CST 00 BASE ICMS 1234,56`;
  const result=pdfSuggestions(text);
  assert.equal(result.key,key);assert.equal(result.model,'55');assert.equal(result.date,'2026-12-11');assert.equal(result.invoiceTotal,'1234.56');
  assert.equal(result.items,undefined);assert.equal(result.base,undefined);assert.equal(result.issuer,undefined);
  assert.equal(pdfSuggestions('DATA DA EMISSÃO: 31/02/2026').date,'');
  assert.equal(pdfSuggestions(text+'\n35261211222333000181650010000000011000000010').key,'');
});
test('Duplicate matching supports PDFs without keys and detects shared keys with XML',()=>{
  assert.equal(sameSource({sha256:'abc',note:{key:''}},{sha256:'abc',note:{key:''}}),true);
  assert.equal(sameSource({sha256:'abc',note:{key:''}},{sha256:'xyz',note:{key:''}}),false);
  assert.equal(sameSource({note:{key:'key'}},{note:{key:'key'}}),true);
  assert.equal(sameSource(undefined,{sha256:'abc'}),false);
  assert.equal(sameSource({purpose:'future-sale-reference',sha256:'abc',note:{key:'key'}},{sha256:'abc',note:{key:'key'}}),false);
});
test('PDF review changes the operation only on explicit confirmation and leaves missing fiscal fields empty',async()=>{
  const previousDocument=globalThis.document,previousFetch=globalThis.fetch;
  const element=()=>({value:'',checked:false,children:[],handlers:{},fields:{},addEventListener(type,fn){this.handlers[type]=fn;},append(child){this.children.push(child);},replaceChildren(){this.children=[];},querySelector(selector){const name=selector.match(/data-field="([^"]+)"/)?.[1]||selector;return this.fields[name]??=element();},showModal(){this.open=true;},close(){this.open=false;this.handlers.close?.();},reset(){for(const el of Object.values(elements)){el.value='';el.checked=false;}}});
  const elements={};globalThis.document={getElementById(id){return elements[id]??=element();},createElement:element};
  globalThis.fetch=async()=>new Response(JSON.stringify({text:'NOTA FISCAL\nDATA DA EMISSÃO: 11/12/2026\nVALOR TOTAL DA NOTA: 1.234,56',extractor:'fixture'}),{headers:{'Content-Type':'application/json'}});
  let applied=null;const company={id:'emitente',cnpj:'11222333000181',regime:'regular',name:'Empresa selecionada'};
  try {
    let duplicate=true;
    const importer=attachPdfImporter({getCompany:()=>company,isDuplicate:()=>duplicate,onApply:source=>{applied=source;}});
    await importer.read({name:'nota.pdf'},samplePdf(),'hash',()=>true);
    assert.equal(applied,null);assert.equal(elements['pdf-dialog'].open,true);
    assert.equal(elements['pdf-purpose'].value,'future');
    elements['pdf-date'].value='2027-03-01';
    elements['pdf-form'].handlers.submit({preventDefault(){}});assert.equal(applied,null);assert.match(elements['pdf-error'].textContent,/Confirme/);
    elements['pdf-model'].value='nfse';elements['pdf-confirm'].checked=true;
    elements['pdf-form'].handlers.submit({preventDefault(){}});
    assert.equal(applied.format,'pdf');assert.equal(applied.sha256,'hash');assert.equal(applied.note.issuer.cnpj,undefined);
    assert.equal(applied.scenario.seller.cnpj,company.cnpj);assert.equal(applied.purpose,'future-sale-reference');
    assert.equal(applied.note.date,'2026-12-11');assert.equal(applied.scenario.date,'2027-03-01');
    assert.equal(pdfOperationDefaults(applied).date,'2027-03-01');
    validateSourceSeller(applied,company);
    assert.throws(()=>validateSourceSeller(applied,{...company,id:'other'}),/mudou/);
    assert.equal(applied.note.invoiceTotal,'');assert.equal(applied.suggestedInvoiceTotal,'1234.56');
    assert.equal(applied.scenario.items[0].base,'');assert.equal(applied.scenario.items[0].classification,'');assert.equal(applied.scenario.items[0].code,'');
    assert.deepEqual(applied.note.items,[]);
    assert.ok(applied.reviewedAt);assert.equal(elements['pdf-dialog'].open,false);
    const original=applied;await importer.read({name:'outra.pdf'},samplePdf(),'other',()=>true);
    elements['pdf-cancel'].handlers.click();assert.equal(applied,original);
    globalThis.fetch=async()=>new Response(JSON.stringify({text:'DANFE\nCÁLCULO DO IMPOSTO\nDADOS DO PRODUTO / SERVIÇO\n1  PRODUTO A  84716053 700 6108 UN 1,0000 79,99 79,99 83,70 10,04 0,00 12,00 0,00\nDADOS ADICIONAIS',extractor:'fixture'}));
    await importer.read({name:'produto.pdf'},samplePdf(),'product',()=>true);
    const row=elements['pdf-items'].children[0];
    assert.equal(row.querySelector('[data-field="code"]').value,'84716053');
    assert.equal(row.querySelector('[data-field="base"]').value,'');
    assert.equal(row.querySelector('[data-field="cst"]').value,'');
    elements['pdf-purpose'].value='document';elements['pdf-date'].value='2026-12-11';elements['pdf-model'].value='55';elements['pdf-confirm'].checked=true;
    elements['pdf-form'].handlers.submit({preventDefault(){}});assert.equal(applied,original);assert.match(elements['pdf-error'].textContent,/histórico/);
    duplicate=false;elements['pdf-form'].handlers.submit({preventDefault(){}});
    assert.equal(applied.purpose,'document-import');assert.equal(applied.note.issuer.cnpj,company.cnpj);
  }finally{globalThis.document=previousDocument;globalThis.fetch=previousFetch;}
});
test('Future PDF reference reports all key missing scenario inputs without copying original tax amounts',()=>{
  const source={purpose:'future-sale-reference'};
  const draft={date:'2027-03-01',regime:'regular',mode:'demo',nature:'bem',uf:'',municipality:'',payment:'',rates:{},items:[{code:'84716053',base:'',cst:'',classification:''}]};
  const pending=futureSalePending(draft,source);
  assert.ok(pending.some(text=>text.includes('destino')));assert.ok(pending.some(text=>text.includes('base fiscal da nova venda')));
  assert.ok(pending.some(text=>text.includes('CST CBS/IBS')));assert.ok(pending.some(text=>text.includes('alíquotas')));assert.ok(pending.some(text=>text.includes('recebimento previsto')));
  const complete={...draft,uf:'SP',municipality:'3550308',payment:'200',rates:{cbs:'1',uf:'0.05',mun:'0.05'},items:[{code:'84716053',base:'200',cst:'000',classification:'000001'}]};
  assert.deepEqual(futureSalePending(complete,source),[]);
  assert.deepEqual(futureSalePending(draft,{format:'pdf'}),[]);
});
test('Future calculation uses new bases and date, independent of the taxes on the reference invoice',()=>{
  const source={purpose:'future-sale-reference',note:{date:'2026-11-28',items:[]},documentAnalysis:{totals:{icms:'22.60'}},scenario:{date:'2027-03-01',model:'55',items:[{code:'84716053',base:'500',cst:'000',classification:'000001'}]}};
  const scenario=pdfOperationDefaults(source);
  const result=demonstration({description:'Venda prevista',date:scenario.date,document:scenario.model,nature:'bem',regime:'regular',mode:'demo',uf:'SP',municipality:'3550308',payment:'500',rates:{cbs:'1',uf:'0.05',mun:'0.05'},items:scenario.items});
  assert.equal(result.cbs,5);assert.equal(result.ibs,0.5);assert.equal(result.total,5.5);
  assert.equal(source.note.date,'2026-11-28');assert.equal(source.documentAnalysis.totals.icms,'22.60');
});
test('Real PDF text extraction reads a text PDF and rejects image-only/empty content', {skip:!existsSync('C:/Program Files/Calibre2/app/bin/pdftotext.exe')&&!process.env.PDFTOTEXT_PATH}, async()=>{
  const result=await extractInvoicePdf(samplePdf());
  assert.match(result.text,/NOTA FISCAL/);assert.equal(result.requiresReview,true);
  assert.equal(pdfSuggestions(result.text).date,'2026-12-11');
  await assert.rejects(()=>extractInvoicePdf(samplePdf('')),/OCR/);
  await assert.rejects(()=>extractInvoicePdf(Buffer.from('not pdf')),/válido/);
});
test('PDF endpoint enforces size, signature, content type, same origin and reports extraction failures',async()=>{
  let captured;
  const app=createApp(undefined,{invoicePdfExtractor:async bytes=>{captured=bytes;if(bytes.includes(Buffer.from('broken')))throw new Error('PDF com senha ou inválido.');return {text:'Texto fiscal de teste para conferência manual.',extractor:'fixture',requiresReview:true};}});
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));const base=`http://127.0.0.1:${app.address().port}`;
  const post=(body,type='application/pdf',origin)=>fetch(base+'/api/invoices/pdf',{method:'POST',headers:{'Content-Type':type,...(origin?{Origin:origin}:{})},body});
  try {
    const pdf=samplePdf();let response=await post(pdf);assert.equal(response.status,200);assert.deepEqual(captured,pdf);assert.equal((await response.json()).requiresReview,true);
    assert.equal((await post(pdf,'text/plain')).status,415);
    assert.equal((await post('pretend PDF')).status,400);
    assert.equal((await post(pdf,'application/pdf','https://external.test')).status,403);
    assert.equal((await post(Buffer.alloc(MAX_PDF_BYTES+1))).status,413);
    response=await post('%PDF-broken');assert.equal(response.status,422);assert.match((await response.json()).error,/senha/);
    assert.equal((await fetch(base+'/pdf-import.mjs')).status,200);
    assert.equal((await fetch(base+'/danfe-analysis.mjs')).status,200);
    assert.equal((await fetch(base+'/.local/invoice-tmp/nota.pdf')).status,404);
  }finally{app.closeAllConnections();await new Promise(resolve=>app.close(resolve));}
});
test('PDF provenance remains explicit in calculation memory rather than claiming XML validation',()=>{
  const draft={date:'2026-12-11',regime:'regular',mode:'demo',nature:'bem',rates:{},items:[],payment:'1',uf:'SP',municipality:'3550308'};
  const memory=calculationMemory({draft,sourceDocument:{format:'pdf',fileName:'nota.pdf',sha256:'abc',reviewedAt:'2026-12-11T12:00:00Z',note:{items:[]}}});
  assert.ok(memory.pending.some(text=>text.includes('manualmente a partir de PDF')));
  assert.ok(!memory.pending.some(text=>text.includes('originados de XML')));
});
