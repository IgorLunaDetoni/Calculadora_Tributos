import {percentAmount,round,formatMoney} from './domain.mjs';
const money=value=>/^\d{1,3}(?:\.\d{3})*,\d{2}$|^\d+,\d{2}$/.test(value||'')?value.replaceAll('.','').replace(',','.'):null;
const clean=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
const fields={
  'BC ICMS':'icmsBase','VALOR ICMS':'icms','BC ICMS SUBSTITUICAO':'stBase','VALOR ICMS SUBS':'st',
  'VALOR IMP. IMPORTACAO':'importTax','VALOR TOTAL DOS PRODUTOS':'products','VALOR FRETE':'freight',
  'VALOR SEGURO':'insurance','VALOR DESCONTO':'discount','OUTRAS DESPESAS ACESSORIAS':'expenses','VALOR IPI':'ipi','VALOR TOTAL DA NOTA':'invoiceTotal'
};
const names=Object.keys(fields).sort((a,b)=>b.length-a.length);
export function analyzeDanfe(text) {
  if(!/\bDANFE\b/.test(text)||!/C[ÁA]LCULO DO IMPOSTO/.test(text))return null;
  const totals={},issues=[],items=[];
  const section=text.split(/C[ÁA]LCULO DO IMPOSTO/)[1]?.split(/TRANSPORTADOR|DADOS DO PRODUTO/)[0]||'';
  const lines=section.split(/\r?\n/);
  const pattern=new RegExp(names.map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
  for(let i=0;i<lines.length-1;i++) {
    const headers=[...clean(lines[i]).matchAll(pattern)];if(headers.length<2)continue;
    const amounts=lines[i+1].trim().split(/\s+/);
    if(amounts.length!==headers.length||amounts.some(value=>money(value)===null))continue;
    // Long labels may overflow their printed cells. Match the complete row by column order.
    for(let n=0;n<headers.length;n++) {
      const header=headers[n];
      const value=money(amounts[n]);
      if(value!==null) {
        const key=fields[header[0]];
        if(totals[key]!=null&&totals[key]!==value){issues.push(`Campo ${header[0]} divergente ou repetido: conferir no original.`);delete totals[key];}
        else totals[key]=value;
      }
    }
  }
  const products=text.split(/DADOS DO PRODUTO\s*\/\s*SERVI[ÇC]O/)[1]?.split(/DADOS ADICIONAIS/)[0]||'';
  const row=/^\s*(\d+)\s+(.+?)\s+(\d{8})\s+(\d{3})\s+(\d{4})\s+(\S+)\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)\s*$/;
  for(const line of products.split(/\r?\n/)) {
    const match=line.match(row);if(!match)continue;
    const values=match.slice(8).map(money);if(values.some(value=>value===null)){issues.push('Linha de produto com valores não reconhecidos. Confira todos os itens.');continue;}
    const [unitValue,productValue,icmsBase,icms,ipi,icmsRate,ipiRate]=values;
    const calculatedIcms=percentAmount(icmsBase,icmsRate);
    items.push({number:String(items.length+1),productCode:match[1],description:match[2].trim(),code:match[3],icmsCst:match[4],cfop:match[5],unit:match[6],quantity:match[7],unitValue,productValue,icmsBase,icms,ipi,icmsRate,ipiRate,calculatedIcms,icmsMatches:calculatedIcms===+icms});
  }
  const sum=field=>round(items.reduce((value,item)=>value+Number(item[field]),0));
  if(!items.length)issues.push('Tabela de itens não reconhecida neste layout. Confira os valores no documento.');
  if(items.length>50)issues.push('Mais de 50 itens reconhecidos. Não é possível aplicar todos neste formulário.');
  for(const [field,total] of [['icms','icms'],['productValue','products'],['icmsBase','icmsBase']])if(items.length&&totals[total]!=null&&sum(field)!==+totals[total])issues.push(`Soma de ${total} dos itens difere do total documental. A leitura pode estar incompleta.`);
  if(items.some(item=>!item.icmsMatches))issues.push('Há divergência entre base × alíquota e ICMS destacado por item.');
  return {kind:'danfe-layout',totals,items,issues,retentionStatus:'undetermined',cbsIbsStatus:'not-extracted',sumIcms:items.length?sum('icms'):null};
}
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function renderDanfeAnalysis(analysis) {
  if(!analysis)return '<p>Quadro de impostos não reconhecido neste layout. Isso não significa ausência de tributação ou de retenções.</p>';
  const labels={invoiceTotal:'Total da nota',products:'Produtos',freight:'Frete',icmsBase:'Base ICMS',icms:'ICMS destacado',st:'ICMS-ST destacado',ipi:'IPI destacado'};
  return `<h3>Impostos destacados no documento</h3><dl class="memory-grid">${Object.entries(labels).filter(([key])=>analysis.totals[key]!=null).map(([key,label])=>`<div><dt>${label}</dt><dd>${formatMoney(+analysis.totals[key])}</dd></div>`).join('')}</dl>${analysis.items.map(item=>`<p>Item ${esc(item.number)} · NCM ${esc(item.code)} · ICMS: ${formatMoney(+item.icmsBase)} × ${esc(item.icmsRate.replace('.',','))}% = <strong>${formatMoney(item.calculatedIcms)}</strong> · ${item.icmsMatches?'confere com o destaque':'divergente do destaque'}. CST ${esc(item.icmsCst)} é do ICMS, não de CBS/IBS.</p>`).join('')}<p><strong>Retenção no pagamento: não determinada.</strong> Valores destacados não devem ser descontados automaticamente do pagamento. A análise de retenção exige conhecer a operação, as partes e o enquadramento legal. Este quadro não apura IR, CSLL, PIS/Cofins ou ISS retidos.</p><p><strong>CBS/IBS na nota de origem: dados não extraídos.</strong> A leitura deste layout não extrai base, CST ou cClassTrib de CBS/IBS. A base ICMS e o total da nota não são convertidos em base CBS/IBS. Em 2026, a dispensa de recolhimento depende das obrigações aplicáveis; não há retenção real executada pelo aplicativo.</p>${analysis.issues.length?`<ul>${analysis.issues.map(issue=>`<li>${esc(issue)}</li>`).join('')}</ul>`:''}`;
}
