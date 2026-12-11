// PDF text is evidence for manual review, never a substitute for fiscal XML groups.
export function pdfSuggestions(text) {
  const keys=[...new Set([...text.matchAll(/(?<!\d)(?:\d[ .\t\r\n]*){44}(?!\d)/g)].map(match=>match[0].replace(/\D/g,'')))].filter(key=>['55','65'].includes(key.slice(20,22)));
  const dateMatch=text.match(/(?:DATA\s+(?:DA\s+)?EMISS[ÃA]O|EMITID[AO]\s+EM)\s*[:\-]?\s*(\d{2})\/(\d{2})\/(\d{4})/i);
  const date=dateMatch?`${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`:'';
  const total=text.match(/(?:VALOR\s+TOTAL\s+DA\s+NOTA|TOTAL\s+DA\s+NOTA|VALOR\s+L[ÍI]QUIDO)\s*[:\-]?\s*(?:R\$\s*)?([\d.]+,\d{2})/i)?.[1]||'';
  return {key:keys.length===1?keys[0]:'',date:Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date?date:'',invoiceTotal:total.replaceAll('.','').replace(',','.'),model:keys.length===1?keys[0].slice(20,22):''};
}
export function sameSource(a,b) {
  return !!(a&&b&&((a.sha256&&a.sha256===b.sha256)||(a.note?.key&&a.note.key===b.note?.key)));
}

export function attachPdfImporter({getCompany,isDuplicate,onApply}) {
  const $=id=>document.getElementById(id);let pending=null;
  const dialog=$('pdf-dialog');
  function addRow() {
    if($('pdf-items').children.length>=50)return;
    const row=document.createElement('div');row.className='item-card pdf-item';
    row.innerHTML='<label>Descrição do item<input data-field="description" maxlength="200" placeholder="Confira o item no texto extraído"></label><div class="field-grid"><label>NCM ou NBS<input data-field="code" maxlength="9" inputmode="numeric" placeholder="Pode completar na operação"></label><label>Base IBS/CBS já apurada (R$)<input data-field="base" type="number" step="0.01" min="0.01" placeholder="Não usar o total da nota automaticamente"></label></div><div class="field-grid"><label>CST de CBS/IBS<input data-field="cst" maxlength="3" inputmode="numeric"></label><label>cClassTrib<input data-field="classification" maxlength="6" inputmode="numeric"></label></div><button type="button" class="text-button pdf-remove">Remover item</button>';
    row.querySelector('button').addEventListener('click',()=>{if($('pdf-items').children.length>1)row.remove();});
    $('pdf-items').append(row);
  }
  $('pdf-add-item').addEventListener('click',addRow);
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
      if(key&&(!/^\d{44}$/.test(key)||!['55','65'].includes(model)||key.slice(20,22)!==model))throw new Error('Confira a chave de 44 dígitos e o modelo. Para NFS-e, deixe este campo vazio.');
      const date=$('pdf-date').value;
      if(!date||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw new Error('Confira a data do fato gerador.');
      const items=[...$('pdf-items').children].map((row,index)=>{
        const value=field=>row.querySelector(`[data-field="${field}"]`).value.trim();
        return {number:String(index+1),description:value('description'),code:value('code'),base:value('base'),cst:value('cst'),classification:value('classification'),activity:'',hasIS:false,quantity:'',unit:'',productValue:''};
      });
      const source={...pending,format:'pdf',reviewedAt:new Date().toISOString(),suggestedInvoiceTotal:pending.suggestions.invoiceTotal,note:{key,model,date,number:$('pdf-number').value.trim(),series:'',emittedAt:date,issuer:{...company},recipient:{},invoiceTotal:'',items}};
      delete source.companyId;delete source.suggestions;
      if(isDuplicate(source))throw new Error('Este PDF ou a chave informada já existe no histórico.');
      onApply(source);dialog.close();
    } catch(error){$('pdf-error').textContent=error.message;}
  });
  return {async read(file,bytes,sha256,isCurrent) {
    const response=await fetch('/api/invoices/pdf',{method:'POST',headers:{'Content-Type':'application/pdf'},body:bytes,signal:AbortSignal.timeout(25000)});
    const result=await response.json();if(!response.ok)throw new Error(result.error||'Falha na leitura do PDF.');
    if(!isCurrent())return;
    const suggestions=pdfSuggestions(result.text),company=getCompany();
    pending={fileName:file.name,sha256,importedAt:new Date().toISOString(),extractor:result.extractor,companyId:company.id,suggestions};
    $('pdf-form').reset();$('pdf-file').textContent=file.name;$('pdf-company').textContent=`${company.name} · CNPJ ${company.cnpj}`;
    $('pdf-text').textContent=result.text;$('pdf-key').value=suggestions.key;$('pdf-date').value=suggestions.date;$('pdf-model').value=suggestions.model;
    $('pdf-error').textContent='';$('pdf-items').replaceChildren();addRow();dialog.showModal();
  }};
}
