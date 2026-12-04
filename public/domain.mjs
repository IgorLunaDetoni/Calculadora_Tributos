// This module adapts official contracts. It is not an implementation of tax law.
export const STATES = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
export const UF_CODES = {AC:'12',AL:'27',AP:'16',AM:'13',BA:'29',CE:'23',DF:'53',ES:'32',GO:'52',MA:'21',MT:'51',MS:'50',MG:'31',PA:'15',PB:'25',PR:'41',PE:'26',PI:'22',RJ:'33',RN:'24',RS:'43',RO:'11',RR:'14',SC:'42',SP:'35',SE:'28',TO:'17'};
export const round = value => Math.round((value + Number.EPSILON) * 100) / 100;
export const formatMoney = value => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value);
export const cleanCnpj = value => String(value).toUpperCase().replace(/[.\/\-\s]/g,'');
export function validCnpj(value) {
  const raw = cleanCnpj(value);
  if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(raw) || /^(\d)\1{13}$/.test(raw)) return false;
  const digit = part => {
    let weight = part.length - 7;
    const sum = [...part].reduce((total,char) => { const n = total + (char.charCodeAt(0)-48)*weight; weight = weight === 2 ? 9 : weight-1; return n; },0);
    return sum % 11 < 2 ? '0' : String(11 - sum % 11);
  };
  return raw[12] === digit(raw.slice(0,12)) && raw[13] === digit(raw.slice(0,13));
}
export function formatCnpj(value) {
  return cleanCnpj(value).replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5');
}
function decimalUnits(value, places) {
  const s = String(value);
  if (!new RegExp(`^\\d+(?:\\.\\d{1,${places}})?$`).test(s)) throw new Error('Valor decimal inválido.');
  const [whole, fraction = ''] = s.split('.');
  return BigInt(whole)*10n**BigInt(places)+BigInt(fraction.padEnd(places,'0'));
}
export function percentAmount(base, rate) {
  const cents = decimalUnits(base,2), percentage = decimalUnits(rate,4);
  return Number((cents*percentage+500000n)/1000000n)/100;
}
export function validateDraft(draft) {
  if (!draft.description.trim()) throw new Error('Descreva a operação.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date) || !Number.isFinite(Date.parse(draft.date)) || new Date(draft.date).toISOString().slice(0,10)!==draft.date) throw new Error('Informe uma data válida.');
  if (!STATES.includes(draft.uf) || !/^\d{7}$/.test(draft.municipality) || !draft.municipality.startsWith(UF_CODES[draft.uf])) throw new Error('Selecione um município válido para a UF de destino.');
  if (!draft.items.length) throw new Error('Adicione ao menos um item.');
  for (const item of draft.items) {
    if (!/^\d+(\.\d{1,2})?$/.test(String(item.base)) || +item.base <= 0 || +item.base > 999999999999) throw new Error('Informe uma base positiva, com até duas casas decimais.');
    const pattern = draft.nature === 'bem' ? /^\d{8}$/ : /^\d{9}$/;
    if (!pattern.test(item.code)) throw new Error(draft.nature === 'bem' ? 'O NCM deve ter 8 dígitos.' : 'O NBS deve ter 9 dígitos.');
    if ((draft.regime!=='simples'&&!/^\d{3}$/.test(item.cst)) || !/^\d{6}$/.test(item.classification)) throw new Error('Informe CST com 3 dígitos e cClassTrib com 6 dígitos.');
    if (draft.regime === 'simples' && !/^\d{2}$/.test(item.activity)) throw new Error('A atividade do Simples deve ter 2 dígitos.');
    if (item.selective) {
      if(draft.regime==='simples') {
        if(!/^\d+(\.\d{1,2})?$/.test(String(item.isValue)) || +item.isValue>999999999999) throw new Error('Informe o valor já apurado do IS com até duas casas decimais.');
      } else {
        if(!/^\d{3}$/.test(item.isCst) || !/^\d{6}$/.test(item.isClass)) throw new Error('Revise CST e classificação do Imposto Seletivo.');
        if(!/^\d+(\.\d{1,4})?$/.test(String(item.isRate)) || +item.isRate>100) throw new Error('Informe uma alíquota do IS entre 0 e 100.');
      }
    }
  }
  if (draft.items.length>50 || draft.items.reduce((sum,item)=>sum+Number(item.base),0)>999999999999) throw new Error('A operação deve ter até 50 itens e base total de até R$ 999.999.999.999,00.');
  const activeRates=draft.regime==='simples'?(draft.mode==='demo'&&draft.date.slice(0,4)==='2026'?[]:[draft.rates.simpleCbs,draft.rates.simpleIbs]):draft.mode==='official'&&+draft.date.slice(0,4)<2027?[]:[draft.rates.cbs,draft.rates.uf,draft.rates.mun];
  for (const rate of activeRates) {
    if (!Number.isFinite(+rate) || +rate < 0 || +rate > 100 || !/^\d+(\.\d{1,4})?$/.test(String(rate))) throw new Error('As alíquotas devem estar entre 0 e 100, com até quatro casas decimais.');
  }
  if (!Number.isFinite(+draft.payment) || +draft.payment <= 0 || +draft.payment > 999999999999) throw new Error('Informe o total pago pelo cliente.');
  if (draft.regime === 'simples' && draft.document === 'nfse' && draft.mode === 'official') throw new Error('O formulário do Simples suporta NF-e e NFC-e. Verifique a disponibilidade de outros documentos na sua versão RTC.');
}
export function demonstration(draft) {
  validateCalculation(draft);
  const simple = draft.regime === 'simples';
  const simple2026 = simple && draft.date.slice(0,4) === '2026';
  let cbs = 0, ibs = 0, is = 0, base = 0;
  const itemDetails = [];
  for (const item of draft.items) {
    const selective = item.selective ? (simple ? +item.isValue : percentAmount(item.base,item.isRate)) : 0;
    const taxBase = round(+item.base + (!simple ? selective : 0));
    base = round(base + +item.base);
    const cbsRate = simple2026 ? '0' : simple ? draft.rates.simpleCbs : draft.rates.cbs;
    const itemCbs = percentAmount(taxBase,cbsRate);
    const ibsUf = simple ? null : percentAmount(taxBase,draft.rates.uf);
    const ibsMun = simple ? null : percentAmount(taxBase,draft.rates.mun);
    const itemIbs = simple2026 ? 0 : simple ? percentAmount(taxBase,draft.rates.simpleIbs) : round(ibsUf+ibsMun);
    itemDetails.push({number:itemDetails.length+1,base:taxBase,cbs:itemCbs,ibs:itemIbs,is:selective,ibsUf,ibsMun,cbsRate,ibsRate:simple?(simple2026?'0':draft.rates.simpleIbs):null,ufRate:simple?null:draft.rates.uf,munRate:simple?null:draft.rates.mun});
    cbs = round(cbs + itemCbs);
    ibs = round(ibs + itemIbs);
    is = round(is + selective);
  }
  return {cbs,ibs,is,base,itemDetails,total:round(cbs+ibs+is),source:'demo',simulated:true,warning:simple2026?'Em 2026, as alíquotas de teste de CBS/IBS não se aplicam ao Simples (art. 348, III, c). Zero neste resumo não significa DAS zerado.':'Estimativa linear ilustrativa. Não aplica reduções, créditos, diferimentos ou outras regras fiscais.'};
}
// Calculation policy is separate from draft validation so old backups remain readable.
export function validateCalculation(draft) {
  validateDraft(draft);
  if (draft.date < '2026-01-01') throw new Error('Esta calculadora contempla fatos geradores a partir de 2026.');
  if (draft.date < '2027-02-02' && draft.items.some(item=>item.selective)) throw new Error('O formulário de IS considera os efeitos previstos na MP 1.399/2026 a partir de 02/02/2027. Confirme a legislação do período.');
  if (draft.regime === 'simples' && draft.mode === 'official' && draft.date < '2027-01-01') throw new Error('As alíquotas de teste de CBS/IBS não se aplicam ao Simples em 2026. Use a demonstração para visualizar essa exclusão; apure o DAS no PGDAS-D.');
}
export function transitionRates(date) {
  if (date >= '2026-01-01' && date <= '2026-12-31') return {cbs:'0.9',uf:'0.1',mun:'0'};
  if (date >= '2027-01-01' && date <= '2028-12-31') return {cbs:'',uf:'0.05',mun:'0.05'};
  return {cbs:'',uf:'',mun:''};
}
export function reformGuidance(date, regime) {
  if (date < '2026-01-01') return 'O formulário contempla operações a partir de 2026.';
  if (regime === 'simples') return date < '2027-01-01'
    ? 'Simples em 2026: CBS/IBS de teste não se aplicam. Regime de caixa: concilie os valores a receber em 31/12 para a apuração de dezembro. DEFIS 2026: prazo em 31/03/2027.'
    : 'Simples a partir de 2027: informe alíquotas efetivas apuradas. Identifique receitas de órgãos públicos nas declarações. O formulário não contempla Simples híbrido nem calcula DAS. Recebíveis já incluídos em dezembro/2026 não devem ser tributados novamente.';
  if (date < '2027-01-01') return '2026: referência geral CBS 0,9% e IBS estadual 0,1%, sujeita a reduções e exceções. Dispensa de recolhimento depende das obrigações acessórias; destaque não é saldo a pagar.';
  if (date < '2029-01-01') return '2027–2028: referência geral IBS estadual 0,05% e municipal 0,05%. Informe a CBS nominal aplicável ao cenário, já considerando o ajuste de 0,1 ponto percentual quando cabível. Não há alíquota universal presumida neste app.';
  return 'A partir de 2029: informe as alíquotas aplicáveis ao período e ao destino. A transição de ICMS/ISS não é calculada por este formulário.';
}
export function buildPayload(draft, id) {
  validateCalculation(draft);
  if (draft.regime === 'simples') return {
    id, versao:'2.0.0', data:draft.date, tpDoc:draft.document, CRT:'1',
    itens:draft.items.map((item,i)=>({numero:i+1,cAtivSN:item.activity,cClassTrib:item.classification,
      [draft.nature==='bem'?'ncm':'nbs']:item.code,baseCalculo:Number(item.base).toFixed(2),
      valorImpostoSeletivo:item.selective?Number(item.isValue).toFixed(2):'0.00',pIBSSN:String(draft.rates.simpleIbs),pCBSSN:String(draft.rates.simpleCbs)}))
  };
  const year = +draft.date.slice(0,4);
  return {id,versao:'1.0.0',dhFatoGerador:`${draft.date}T12:00:00-03:00`,municipio:+draft.municipality,uf:draft.uf,
    itens:draft.items.map((item,i)=>{
      const result = {numero:i+1,[draft.nature==='bem'?'ncm':'nbs']:item.code,cst:item.cst,cClassTrib:item.classification,baseCalculo:+item.base,quantidade:1,unidade:'UN'};
      if (year >= 2027) result.aliquotasNominais = {cbs:+draft.rates.cbs,ibsEstadual:+draft.rates.uf,ibsMunicipal:+draft.rates.mun};
      if(item.selective) {
        if(year < 2027) throw new Error('A entrada simplificada de IS está disponível a partir de 2027.');
        delete result.baseCalculo;
        result.impostoSeletivo = {cst:item.isCst,cClassTrib:item.isClass,baseCalculo:+item.base,quantidade:1,unidade:'UN',impostoInformado:percentAmount(item.base,item.isRate)};
        result.aliquotasNominais.impostoSeletivo = {adValorem:+item.isRate};
      }
      return result;
    })};
}
export function normalizeOfficial(body, regime, inputBase, expectedItems) {
  if (!body || !Array.isArray(body.objetos) || !body.objetos.length || (expectedItems && body.objetos.length !== expectedItems)) throw new Error('A API retornou um contrato inesperado ou itens incompletos. Consulte a memória recebida.');
  const failures = body.objetos.filter(item => !['CALCULADO','CALCULO_SIMULADO'].includes(item.estadoItem));
  if (failures.length) throw new Error(failures.map(item => `Item ${item.nObj}: ${item.estadoItem}. ${(item.erros||[]).map(e=>e.detail||e.title||e.code).join(' ')}`).join('\n'));
  const total = regime === 'simples' ? body.total : body.total?.tribCalc;
  if (!total) throw new Error('A API não retornou os totais esperados.');
  const values = regime === 'simples' ? [total.vCBSSNtot,total.vIBSSNtot,total.totalIs??0] : [total.IBSCBSTot?.gCBS?.vCBS,total.IBSCBSTot?.gIBS?.vIBS,total.ISTot?.vIS??0];
  if (values.some(value=>value==null || !/^\d+(\.\d+)?$/.test(String(value)) || !Number.isFinite(+value))) throw new Error('Totais ausentes ou inválidos na resposta RTC. Nenhum resultado foi salvo.');
  const [cbs,ibs,is] = values.map(value=>round(+value));
  const simulated = body.objetos.some(item=>item.estadoItem==='CALCULO_SIMULADO');
  return {cbs,ibs,is,base:inputBase,total:round(cbs+ibs+is),source:'rtc',simulated,warning:simulated?'A instância RTC identificou este cálculo como simulado. Consulte a memória e as alíquotas informadas.':'Resultado da instância RTC conectada. Confira a vigência da base e a memória de cálculo.'};
}
export function splitProjection(result, payment, enabled = true) {
  const segregated = enabled ? round(result.cbs + result.ibs) : 0;
  if (segregated > +payment) throw new Error('O total pago é menor que CBS + IBS. Revise os valores para projetar o split payment.');
  return {payment:+payment,segregated,net:round(+payment-segregated),enabled,projectionOnly:true};
}
