// PDF text is evidence for manual review, never a substitute for fiscal XML groups.
import {analyzeDanfe,renderDanfeAnalysis} from './danfe-analysis.mjs';
export function pdfSuggestions(text) {
  const keys=[...new Set([...text.matchAll(/(?<!\d)(?:\d[ .\t\r\n]*){44}(?!\d)/g)].map(match=>match[0].replace(/\D/g,'')))].filter(key=>['55','65'].includes(key.slice(20,22)));
  const dateMatch=text.match(/(?:DATA\s+(?:DA\s+)?EMISS[ÃA]O|EMITID[AO]\s+EM)\s*[:\-]?\s*(\d{2})\/(\d{2})\/(\d{4})/i);
  const date=dateMatch?`${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`:'';
  const total=text.match(/(?:VALOR\s+TOTAL\s+DA\s+NOTA|TOTAL\s+DA\s+NOTA|VALOR\s+L[ÍI]QUIDO)\s*[:\-]?\s*(?:R\$\s*)?([\d.]+,\d{2})/i)?.[1]||'';
  return {key:keys.length===1?keys[0]:'',date:Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date?date:'',invoiceTotal:total.replaceAll('.','').replace(',','.'),model:keys.length===1?keys[0].slice(20,22):''};
}
export function sameSource(a,b) {
  if(a?.purpose==='future-sale-reference'||b?.purpose==='future-sale-reference')return false;
  return !!(a&&b&&((a.sha256&&a.sha256===b.sha256)||(a.note?.key&&a.note.key===b.note?.key)));
}
export function validateSourceSeller(source,company) {
  if(!source)return;
  const seller=source.purpose==='future-sale-reference'?source.scenario?.seller:source.note?.issuer;
  if(!seller)throw new Error('A referência não identifica a empresa do cenário. Reimporte o documento.');
  if((seller.id&&seller.id!==company.id)||seller.cnpj!==company.cnpj||seller.regime!==company.regime)throw new Error('A empresa ou o regime da operação mudou. Reimporte a referência para esta empresa ou desvincule o documento.');
}
export function pdfOperationDefaults(source) {
  const future=source.purpose==='future-sale-reference';
  return {date:future?source.scenario.date:source.note.date,model:future?source.scenario.model:source.note.model,items:future?source.scenario.items:source.note.items,future};
}
export function futureSalePending(draft,source) {
  if(source?.purpose!=='future-sale-reference')return [];
  const pending=[];
  if(!draft.date)pending.push('Informe a data prevista da venda.');
  if(!draft.uf||!/^\d{7}$/.test(draft.municipality||''))pending.push('Defina o destino do novo cliente; o destino da nota de referência não foi copiado.');
  draft.items.forEach((item,index)=>{
    const missing=[!/^\d+(\.\d{1,2})?$/.test(item.base)||Number(item.base)<=0?'base fiscal da nova venda':null,!(draft.nature==='bem'?/^\d{8}$/:/^\d{9}$/).test(item.code)?'NCM/NBS':null,draft.regime!=='simples'&&!/^\d{3}$/.test(item.cst)?'CST CBS/IBS':null,!/^\d{6}$/.test(item.classification)?'cClassTrib':null,draft.regime==='simples'&&!/^\d{2}$/.test(item.activity)?'atividade do Simples':null].filter(Boolean);
    if(missing.length)pending.push(`Item ${index+1}: preencher ${missing.join(', ')}.`);
  });
  const rates=draft.regime==='simples'?(draft.date?.startsWith('2026')?[]:[draft.rates.simpleCbs,draft.rates.simpleIbs]):draft.mode==='official'&&draft.date<'2027-01-01'?[]:[draft.rates.cbs,draft.rates.uf,draft.rates.mun];
  if(rates.some(value=>value==null||String(value).trim()===''))pending.push('Informe as alíquotas aplicáveis à data e ao regime da nova venda.');
  if(!Number.isFinite(+draft.payment)||+draft.payment<=0)pending.push('Informe o recebimento previsto; o total da nota de origem não foi copiado.');
  return pending;
}

export function attachPdfImporter({getCompany,isDuplicate,onApply}) {
  const $=id=>document.getElementById(id);let pending=null;
  const dialog=$('pdf-dialog');
  function addRow(reference={}) {
    if($('pdf-items').children.length>=50)return;
    const row=document.createElement('div');row.className='item-card pdf-item';
    row.innerHTML='<label>Descrição do item<input data-field="description" maxlength="200" placeholder="Confira o item no texto extraído"></label><div class="field-grid"><label>NCM ou NBS<input data-field="code" maxlength="9" inputmode="numeric" placeholder="Pode completar na operação"></label><label>Base IBS/CBS já apurada (R$)<input data-field="base" type="number" step="0.01" min="0.01" placeholder="Não usar o total da nota automaticamente"></label></div><div class="field-grid"><label>CST de CBS/IBS<input data-field="cst" maxlength="3" inputmode="numeric"></label><label>cClassTrib<input data-field="classification" maxlength="6" inputmode="numeric"></label></div><button type="button" class="text-button pdf-remove">Remover item</button>';
    row.querySelector('[data-field="description"]').value=reference.description||'';
    row.querySelector('[data-field="code"]').value=reference.code||'';
    row.querySelector('button').addEventListener('click',()=>{if($('pdf-items').children.length>1)row.remove();});
    $('pdf-items').append(row);
  }
  $('pdf-add-item').addEventListener('click',()=>addRow());
  function purposeChanged() {
    const future=$('pdf-purpose').value==='future';
    $('pdf-date-label').textContent=future?'Data prevista da nova venda':'Data do fato gerador da nota';
    $('pdf-date').value=future?new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()):pending?.suggestions.date||'';
    $('pdf-use-help').textContent=future?'A empresa selecionada será a vendedora da nova operação. O PDF é uma referência de produtos/serviços, não uma venda desta empresa. Informe nova data, destino, bases e alíquotas.':'Confira se a empresa selecionada é a emitente da nota. Caso contrário, cancele e selecione a emitente.';
  }
  $('pdf-purpose').addEventListener('change',purposeChanged);
  $('pdf-cancel').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{pending=null;$('pdf-text').textContent='';});
  $('pdf-form').addEventListener('submit',event=>{
    event.preventDefault();$('pdf-error').textContent='';
    try {
      if(!pending||!$('pdf-confirm').checked)throw new Error('Confirme a conferência dos dados.');
      const company=getCompany();
      if(company.id!==pending.companyId)throw new Error('A empresa selecionada mudou. Reimporte o PDF para conferir o emitente.');
      const key=$('pdf-key').value.trim();
      const model=$('pdf-model').value;
      const future=$('pdf-purpose').value==='future';
      if(!['55','65','nfse'].includes(model))throw new Error('Selecione o tipo de documento da operação.');
      if(key&&(!/^\d{44}$/.test(key)||!['55','65'].includes(key.slice(20,22))||(!future&&key.slice(20,22)!==model)))throw new Error('Confira a chave de origem e o modelo da nota.');
      const date=$('pdf-date').value;
      if(!date||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw new Error('Confira a data do fato gerador.');
      const items=[...$('pdf-items').children].map((row,index)=>{
        const value=field=>row.querySelector(`[data-field="${field}"]`).value.trim();
        return {number:String(index+1),description:value('description'),code:value('code'),base:value('base'),cst:value('cst'),classification:value('classification'),activity:'',hasIS:false,quantity:'',unit:'',productValue:''};
      });
      const originalDate=pending.suggestions.date;
      const source={...pending,format:'pdf',purpose:future?'future-sale-reference':'document-import',...(future?{scenario:{date,model,seller:{...company},items}}:{}),reviewedAt:new Date().toISOString(),suggestedInvoiceTotal:pending.suggestions.invoiceTotal,note:{key,model:future?(key?key.slice(20,22):pending.suggestions.model):model,date:future?originalDate:date,number:$('pdf-number').value.trim(),series:'',emittedAt:future?originalDate:date,issuer:future?{}:{...company},recipient:{},invoiceTotal:'',items:future?(pending.documentAnalysis?.items||[]):items}};
      delete source.companyId;delete source.suggestions;
      if(!future&&isDuplicate(source))throw new Error('Este PDF ou a chave informada já existe no histórico.');
      onApply(source);dialog.close();
    } catch(error){$('pdf-error').textContent=error.message;}
  });
  return {async read(file,bytes,sha256,isCurrent) {
    const response=await fetch('/api/invoices/pdf',{method:'POST',headers:{'Content-Type':'application/pdf'},body:bytes,signal:AbortSignal.timeout(25000)});
    const result=await response.json();if(!response.ok)throw new Error(result.error||'Falha na leitura do PDF.');
    if(!isCurrent())return;
    const suggestions=pdfSuggestions(result.text),company=getCompany();
    const documentAnalysis=analyzeDanfe(result.text);
    pending={fileName:file.name,sha256,importedAt:new Date().toISOString(),extractor:result.extractor,companyId:company.id,suggestions,...(documentAnalysis?{documentAnalysis}:{})};
    $('pdf-form').reset();$('pdf-purpose').value='future';$('pdf-file').textContent=file.name;$('pdf-company').textContent=`${company.name} · CNPJ ${company.cnpj||'não informado'}`;
    $('pdf-text').textContent=result.text;$('pdf-key').value=suggestions.key;$('pdf-date').value=suggestions.date;$('pdf-model').value=suggestions.model;
    $('pdf-tax-analysis').innerHTML=renderDanfeAnalysis(documentAnalysis);
    purposeChanged();
    $('pdf-reference-date').textContent=`Emissão reconhecida na origem: ${suggestions.date||'não identificada'}. Chave e número abaixo pertencem ao documento de referência.`;
    $('pdf-error').textContent='';$('pdf-items').replaceChildren();
    if(documentAnalysis?.items.length&&documentAnalysis.items.length<=50)documentAnalysis.items.forEach(addRow);else addRow();
    dialog.showModal();
  }};
}
