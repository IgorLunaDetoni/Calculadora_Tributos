import {renderDanfeAnalysis} from './danfe-analysis.mjs';
import {futureSalePending} from './pdf-import.mjs';
import {formatMoney,validateCalculation} from './domain.mjs';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const numeric = value => value !== null && value !== undefined && /^(\d+)(\.\d+)?$/.test(String(value)) && Number.isFinite(+value) ? +value : null;
const money = value => numeric(value) === null ? 'Não disponível' : formatMoney(+value);
const percent = value => numeric(value) === null ? 'Não informada' : `${new Intl.NumberFormat('pt-BR',{maximumFractionDigits:6}).format(+value)}%`;
const pair = (label,value) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`;
const array = value => Array.isArray(value) ? value : [];
function texts(value, path='') {
  if(['string','number','boolean'].includes(typeof value))return String(value).trim() ? [`${path ? `${path}: ` : ''}${value}`] : [];
  if(!value || typeof value !== 'object')return [];
  return Object.entries(value).flatMap(([key,child])=>texts(child,path ? `${path} / ${key}` : key));
}
function officialDetail(output, item, simple) {
  const tax=output?.tribCalc;
  const group=simple ? tax : tax?.IBSCBS?.gIBSCBS;
  const is=tax?.IS;
  return {
    base:numeric(group?.vBC),
    cbs:numeric(simple ? group?.vCBSSN : group?.gCBS?.vCBS),
    ibs:numeric(simple ? group?.vIBSSN : group?.vIBS),
    is:is ? numeric(simple ? is.valor : is.vIS) : null,
    isNotRequested:!is && !item.selective,
    ibsUf:numeric(group?.gIBSUF?.vIBSUF),ibsMun:numeric(group?.gIBSMun?.vIBSMun),
    cbsRate:simple ? group?.pCBSSN : group?.gCBS?.pCBS,
    ibsRate:simple ? group?.pIBSSN : null,
    ufRate:group?.gIBSUF?.pIBSUF,munRate:group?.gIBSMun?.pIBSMun,
    effectiveCbs:group?.gCBS?.gRed?.pAliqEfet,effectiveUf:group?.gIBSUF?.gRed?.pAliqEfet,effectiveMun:group?.gIBSMun?.gRed?.pAliqEfet,
    narrative:[...texts(tax?.IBSCBS?.memoriaCalculo),...texts(tax?.memoriaCalculo),...texts(is?.memoriaCalculo),...texts(group?.gCBS?.memoriaCalculo),...texts(group?.gIBSUF?.memoriaCalculo),...texts(group?.gIBSMun?.memoriaCalculo)]
  };
}

// Read saved evidence only: RTC item amounts are never inferred from input rates
// or allocated from operation totals. Old records remain readable without reruns.
export function calculationMemory(entry) {
  const d=entry.draft, result=entry.result, simple=d.regime==='simples';
  const official=result?.source==='rtc' || (!result && d.mode==='official');
  const pending=[];
  pending.push(...futureSalePending(d,entry.sourceDocument));
  if(entry.error)pending.push(entry.error);
  if(!result) {
    try {validateCalculation(d);} catch(error){pending.push(error.message);}
    pending.push('Operação ainda sem resultado concluído.');
  }
  if(result?.warning)pending.push(result.warning);
  if(entry.provenance?.pendingChanges?.length)pending.push(`${entry.provenance.pendingChanges.length} alteração(ões) de fontes aguardavam análise no momento do cálculo.`);
  if(official && result && (!entry.provenance || entry.provenance.detailsUnavailable))pending.push('Contexto de auditoria indisponível nesta memória.');
  if(official && result && !entry.provenance?.engineVersion?.reportedBeforeRequest)pending.push('Identidade do motor não confirmada antes do cálculo.');
  const failedSources=Object.values(entry.provenance?.sourceFingerprints || {}).filter(source=>source.status!=='ok');
  if(failedSources.length)pending.push(`${failedSources.length} fonte(s) com estado diferente de OK no contexto arquivado. Confira as evidências.`);
  if(entry.sourceDocument)pending.push(entry.sourceDocument.format==='pdf'?'Dados conferidos manualmente a partir de PDF. Texto extraído não valida campos fiscais, itens, autorização ou pagamento. Confira emitente, destino, bases e eventual IS.':'Dados originados de XML: confira enquadramento, base, data do fato gerador e destino. A importação não comprova autorização atual nem pagamento.');
  const items=d.items.map((item,index)=>{
    const number=index+1, issues=[];
    if(numeric(item.base)===null || +item.base<=0)issues.push('Informe uma base positiva.');
    if(!(d.nature==='bem'?/^\d{8}$/:/^\d{9}$/).test(item.code || ''))issues.push(`Confira ${d.nature==='bem'?'NCM':'NBS'}.`);
    if(!simple && !/^\d{3}$/.test(item.cst || ''))issues.push('Preencha o CST IBS/CBS.');
    if(!/^\d{6}$/.test(item.classification || ''))issues.push('Preencha o cClassTrib.');
    if(simple && !/^\d{2}$/.test(item.activity || ''))issues.push('Preencha a atividade do Simples.');
    if(item.selective) {
      if(simple && numeric(item.isValue)===null)issues.push('Informe o IS já apurado.');
      if(!simple && (!/^\d{3}$/.test(item.isCst || '') || !/^\d{6}$/.test(item.isClass || '') || numeric(item.isRate)===null))issues.push('Complete CST, cClassTrib e alíquota do IS.');
    }
    const original=array(entry.sourceDocument?.scenario?.items||entry.sourceDocument?.note?.items).find(original=>String(original.number)===String(item.sourceItem));
    const matches=array(entry.response?.objetos).filter(output=>String(output?.nObj)===String(number));
    const output=matches.length===1 ? matches[0] : null;
    const accepted=['CALCULADO','CALCULO_SIMULADO'].includes(output?.estadoItem);
    let details=null;
    if(official) {
      if(output && accepted)details=officialDetail(output,item,simple);
      if(entry.response && !output)issues.push('Resposta sem correspondência única para este item. Consulte o JSON completo.');
      if(output && !accepted)issues.push(`RTC: ${output.estadoItem || 'estado não informado'}.`);
      for(const error of array(output?.erros))if(error)issues.push([error.code,error.detail || error.title].filter(Boolean).join(' · '));
    } else if(result)details=array(result.itemDetails).find(detail=>detail?.number===number) || null;
    if(result && !details)issues.push('Detalhamento por item não disponível neste registro. Os totais da operação foram preservados.');
    if(details && ['base','cbs','ibs',...(details.isNotRequested?[]:['is'])].some(key=>numeric(details[key])===null))issues.push('A resposta não informa todos os valores por item; campos ausentes não representam zero.');
    if(item.selective)issues.push(simple?'IS informado como valor já apurado; confira a origem desse valor.':'A base informada é a base do IS. Confira a base IBS/CBS derivada e o suporte ao cenário.');
    return {number,item,description:original?.description || '',original,details,issues,status:official ? output?.estadoItem || 'Aguardando detalhe RTC' : result ? 'Demonstração linear' : 'Aguardando cálculo'};
  });
  if(result)for(const key of ['cbs','ibs','is']) {
    if(items.length && items.every(item=>numeric(item.details?.[key])!==null)) {
      const cents=items.reduce((sum,item)=>sum+Math.round(+item.details[key]*100),0);
      if(cents!==Math.round(result[key]*100))pending.push(`A soma por item de ${key.toUpperCase()} difere do total registrado. Confira a resposta completa; nenhum valor foi ajustado.`);
    }
  }
  return {items,pending,official,simple};
}

export function renderCalculationMemory(entry) {
  const d=entry.draft, {items,pending,official,simple}=calculationMemory(entry);
  const automatic=official && !simple && d.date<'2027-01-01';
  const rates=d.rates || {};
  const parameterRows=[['Data do fato gerador',d.date || 'Não informada'],['Regime',simple?'Simples Nacional':'Regular'],['Documento',({'55':'NF-e · 55','65':'NFC-e · 65',nfse:'NFS-e'})[d.document] || d.document],['Destino',`${d.municipalityName || d.municipality || 'Não informado'} / ${d.uf || 'UF não informada'}`],['Origem dos valores',official?'Resposta da instância RTC':'Demonstração linear ilustrativa']];
  if(automatic)parameterRows.push(['Alíquotas de entrada','Consultadas pelo motor; campos manuais não enviados']);
  else if(simple && d.date.startsWith('2026') && !official)parameterRows.push(['CBS/IBS na demonstração','Excluídos neste cenário de 2026; não representa DAS zerado']);
  else if(simple)parameterRows.push(['CBS efetiva informada',percent(rates.simpleCbs)],['IBS efetivo informado',percent(rates.simpleIbs)]);
  else parameterRows.push(['CBS informada',percent(rates.cbs)],['IBS estadual informado',percent(rates.uf)],['IBS municipal informado',percent(rates.mun)]);
  if(entry.request?.dhFatoGerador)parameterRows.push(['Data e hora enviadas à RTC',entry.request.dhFatoGerador]);
  if(entry.provenance?.rulebookVersion)parameterRows.push(['Catálogo informativo',entry.provenance.rulebookVersion]);
  if(entry.provenance?.id)parameterRows.push(['Contexto de auditoria',entry.provenance.id]);
  const identity=texts(entry.provenance?.engineVersion?.reportedBeforeRequest);
  if(identity.length)parameterRows.push(['Identidade consultada antes do cálculo',identity.join('; ')]);
  const receipt=texts(entry.provenance?.receipt?.versionHeaders);
  if(receipt.length)parameterRows.push(['Versões e avisos devolvidos no cálculo',receipt.join('; ')]);
  if(entry.sourceDocument?.note?.key)parameterRows.push(['Chave da nota de origem',entry.sourceDocument.note.key]);
  if(entry.sourceDocument?.format==='pdf')parameterRows.push(['Documento de origem','PDF · '+entry.sourceDocument.fileName],['SHA-256 do PDF',entry.sourceDocument.sha256],['Conferência manual',entry.sourceDocument.reviewedAt]);
  if(entry.sourceDocument?.purpose==='future-sale-reference')parameterRows.push(['Finalidade','Simulação de venda futura; PDF usado como referência'],['Emissão da nota de referência',entry.sourceDocument.note.date||'Não identificada'],['Vendedor do cenário',entry.company?.name||entry.sourceDocument.scenario.seller.name],['Data prevista do cenário atual',d.date||'Pendente']);
  const list=values=>`<ul>${values.map(value=>`<li>${escape(value)}</li>`).join('')}</ul>`;
  const itemHtml=items.map(({number,item,description,original,details,issues,status})=>{
    const rows=[['Base informada',money(item.base)],[d.nature==='bem'?'NCM':'NBS',item.code || 'Não informado'],['cClassTrib',item.classification || 'Não informado']];
    if(!simple)rows.push(['CST IBS/CBS',item.cst || 'Não informado']);
    else rows.push(['Atividade do Simples',item.activity || 'Não informada']);
    if(item.sourceItem)rows.push([entry.sourceDocument?.format==='pdf'?'Item conferido do PDF':'Item no XML original',item.sourceItem]);
    if(original&&entry.sourceDocument?.format!=='pdf')rows.push(['Quantidade no XML',`${original.quantity} ${original.unit}`],['Valor do produto no XML',money(original.productValue)]);
    if(item.selective)rows.push([simple?'IS informado':'Alíquota IS informada',simple?money(item.isValue):percent(item.isRate)],['CST / cClassTrib IS',simple?'IS repassado sem recálculo':`${item.isCst || 'Ausente'} / ${item.isClass || 'Ausente'}`]);
    if(details) {
      rows.push(['Base IBS/CBS utilizada',money(details.base)],['CBS',money(details.cbs)],['IBS',money(details.ibs)],['IS',details.isNotRequested?'Não solicitado; grupo ausente no retorno':money(details.is)],['CBS · alíquota '+(official?'retornada':'utilizada'),percent(details.cbsRate)]);
      if(['cbs','ibs','is'].every(key=>numeric(details[key])!==null))rows.push(['Soma dos tributos do item',money((Math.round(+details.cbs*100)+Math.round(+details.ibs*100)+Math.round(+details.is*100))/100)]);
      if(simple)rows.push(['IBS · alíquota '+(official?'retornada':'utilizada'),percent(details.ibsRate)]);
      else rows.push(['IBS estadual',money(details.ibsUf)],['IBS municipal',money(details.ibsMun)],['Alíquota IBS estadual',percent(details.ufRate)],['Alíquota IBS municipal',percent(details.munRate)]);
      for(const [key,label] of [['effectiveCbs','CBS'],['effectiveUf','IBS estadual'],['effectiveMun','IBS municipal']])if(numeric(details[key])!==null)rows.push([`${label} · alíquota após redução`,percent(details[key])]);
    }
    const formulas=[];
    if(details && !official) {
      if(item.selective)formulas.push(simple?`IS = ${money(item.isValue)}, informado sem recálculo.`:`IS = ${money(item.base)} × ${percent(item.isRate)} = ${money(details.is)}. Base IBS/CBS = ${money(item.base)} + ${money(details.is)} = ${money(details.base)}.`);
      formulas.push(`CBS = ${money(details.base)} × ${percent(details.cbsRate)} = ${money(details.cbs)}.`);
      if(simple)formulas.push(`IBS = ${money(details.base)} × ${percent(details.ibsRate)} = ${money(details.ibs)}.`);
      else formulas.push(`IBS estadual = ${money(details.base)} × ${percent(details.ufRate)} = ${money(details.ibsUf)}. IBS municipal = ${money(details.base)} × ${percent(details.munRate)} = ${money(details.ibsMun)}. IBS total = ${money(details.ibs)}.`);
      formulas.push('Cada parcela é arredondada em centavos por item antes da soma da operação.');
    }
    return `<details class="memory-item"${items.length===1?' open':''}><summary>Item ${number}${description?` · ${escape(description)}`:''}<span>${escape(status)}${issues.length?` · ${issues.length} ponto(s) de conferência`:''}</span></summary><dl class="memory-grid">${rows.map(([label,value])=>pair(label,value)).join('')}</dl>${formulas.length?`<div class="memory-formulas">${formulas.map(text=>`<p>${escape(text)}</p>`).join('')}</div>`:''}${details?.narrative?.length?`<h4>Explicação retornada pela RTC</h4>${list(details.narrative)}`:''}${issues.length?`<div class="memory-pending"><h4>Conferir neste item</h4>${list(issues)}</div>`:''}</details>`;
  }).join('');
  const split=entry.split;
  const payment=split?`<dl class="memory-grid">${pair('Total pago informado',money(split.payment))}${pair('CBS + IBS projetados para segregação',money(split.segregated))}${pair('Valor projetado para a empresa',money(split.net))}</dl><p>${split.enabled?'Projeção de split ativada':'Split desativado'}. Não comprova retenção, recolhimento ou quitação; IS fora da segregação.</p>`:'<p>Recebimento e split ainda sem resultado concluído.</p>';
  return `<div class="calculation-memory"><h2>Memória explicada da operação</h2><p>${entry.result?'Valores do cálculo registrado.':'Parâmetros atuais e campos que precisam de atenção.'} ${official?'Os valores por item vêm da resposta RTC.':'A demonstração usa percentuais ilustrativos e não apura o imposto devido.'}</p>${entry.sourceDocument?.documentAnalysis?renderDanfeAnalysis(entry.sourceDocument.documentAnalysis):''}<h3>Parâmetros utilizados</h3><dl class="memory-grid">${parameterRows.map(([label,value])=>pair(label,value)).join('')}</dl><section class="memory-pending"><h3>Pendências e pontos de conferência</h3>${pending.length?list(pending):'<p>Nenhuma pendência adicional identificada nesta memória. Confira os itens e o enquadramento fiscal.</p>'}</section><h3>Detalhamento por item</h3>${itemHtml}<h3>Recebimento e split payment</h3>${payment}</div>`;
}
