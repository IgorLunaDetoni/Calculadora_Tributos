import {validCnpj, STATES} from './domain.mjs';

export const MAX_XML_BYTES = 5 * 1024 * 1024;
const NS = 'http://www.portalfiscal.inf.br/nfe';
const children = (node, name) => [...(node?.children || [])].filter(el => el.localName === name && el.namespaceURI === NS);
function child(node, name) {
  const found = children(node, name);
  if (found.length > 1) throw new Error(`XML ambíguo: campo ${name} repetido.`);
  return found[0];
}
const at = (node, path) => path.split('/').reduce((el, name) => child(el, name), node);
const value = (node, path) => at(node, path)?.textContent.trim() || '';
function decimal(text, label) {
  if (text && (!/^\d{1,12}(\.\d{1,2})?$/.test(text) || !Number.isFinite(+text))) throw new Error(`Valor inválido no XML: ${label}.`);
  return text;
}

// DOMParser is native to the browser. No XML, entities or attachments are fetched.
export function parseNfeXml(xml, Parser = globalThis.DOMParser) {
  if (typeof xml !== 'string' || new TextEncoder().encode(xml).length > MAX_XML_BYTES) throw new Error('O XML deve ter até 5 MB.');
  if (/<!\s*(DOCTYPE|ENTITY)\b/i.test(xml)) throw new Error('XML com DTD ou entidades declaradas não é aceito.');
  const doc = new Parser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagNameNS('*', 'parsererror').length || !doc.documentElement) throw new Error('XML malformado. Selecione o arquivo original da nota.');
  return extractNfe(doc.documentElement);
}

export function extractNfe(root) {
  if (root.namespaceURI !== NS || !['NFe', 'nfeProc'].includes(root.localName)) throw new Error('Formato não suportado. Importe uma NF-e/NFC-e 4.00 (NFe ou nfeProc), uma por arquivo.');
  const nfe = root.localName === 'NFe' ? root : child(root, 'NFe');
  const info = child(nfe, 'infNFe');
  if (!info || info.getAttribute('versao') !== '4.00') throw new Error('Somente NF-e/NFC-e versão 4.00 é suportada.');
  const key = (info.getAttribute('Id') || '').replace(/^NFe/, '');
  if (!/^\d{44}$/.test(key)) throw new Error('Chave de acesso ausente ou inválida.');
  const model = value(info, 'ide/mod');
  if (!['55', '65'].includes(model)) throw new Error('Somente modelos 55 e 65 são suportados.');
  if (value(info, 'ide/tpNF') !== '1' || value(info, 'ide/finNFe') !== '1') throw new Error('Esta importação contempla somente notas de saída com finalidade normal.');
  const emittedAt = value(info, 'ide/dhEmi');
  const date = emittedAt.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}T/.test(emittedAt) || !Number.isFinite(Date.parse(emittedAt)) || new Date(`${date}T12:00:00Z`).toISOString().slice(0,10) !== date) throw new Error('Data de emissão inválida.');
  const issuer = {cnpj:value(info,'emit/CNPJ'), name:value(info,'emit/xNome'), trade:value(info,'emit/xFant'), crt:value(info,'emit/CRT'), uf:value(info,'emit/enderEmit/UF'), ibge:value(info,'emit/enderEmit/cMun'), city:value(info,'emit/enderEmit/xMun')};
  if (!validCnpj(issuer.cnpj) || !issuer.name || !['1','3'].includes(issuer.crt)) throw new Error('Emitente inválido ou CRT sem suporte (aceitos: 1 e 3).');
  issuer.regime = issuer.crt === '1' ? 'simples' : 'regular';
  if (!STATES.includes(issuer.uf) || !/^\d{7}$/.test(issuer.ibge)) throw new Error('Endereço do emitente inválido.');
  const protocol = root.localName === 'nfeProc' ? child(root, 'protNFe') : null;
  if (protocol && (value(protocol,'infProt/chNFe') !== key || !['100','150'].includes(value(protocol,'infProt/cStat')))) throw new Error('Protocolo incompatível ou sem status de autorização aceito.');
  const details = children(info, 'det');
  if (!details.length || details.length > 50) throw new Error('A nota deve conter de 1 a 50 itens. Nenhum item será descartado.');
  const numbers = new Set();
  const items = details.map(det => {
    const number = det.getAttribute('nItem');
    if (!/^\d+$/.test(number || '') || numbers.has(number)) throw new Error('Numeração de itens inválida ou duplicada.');
    numbers.add(number);
    const tax = at(det, 'imposto/IBSCBS');
    return {number, description:value(det,'prod/xProd'), productCode:value(det,'prod/cProd'), code:value(det,'prod/NCM'), quantity:value(det,'prod/qCom'), unit:value(det,'prod/uCom'), productValue:decimal(value(det,'prod/vProd'),'valor do produto'),
      base:decimal(value(tax,'gIBSCBS/vBC'),'base IBS/CBS'), cst:value(tax,'CST'), classification:value(tax,'cClassTrib'), activity:'', selective:false,
      hasIS:!!at(det,'imposto/IS'), declaredRates:{cbs:value(tax,'gIBSCBS/gCBS/pCBS'),uf:value(tax,'gIBSCBS/gIBSUF/pIBSUF'),mun:value(tax,'gIBSCBS/gIBSMun/pIBSMun')}, declaredAmounts:{cbs:value(tax,'gIBSCBS/gCBS/vCBS'),ibs:value(tax,'gIBSCBS/vIBS')}};
  });
  return {key, model, number:value(info,'ide/nNF'), series:value(info,'ide/serie'), date, emittedAt, environment:value(info,'ide/tpAmb'), issuer,
    recipient:{cnpj:value(info,'dest/CNPJ'), cpf:value(info,'dest/CPF'), name:value(info,'dest/xNome'), uf:value(info,'dest/enderDest/UF'), ibge:value(info,'dest/enderDest/cMun'), city:value(info,'dest/enderDest/xMun')},
    invoiceTotal:decimal(value(info,'total/ICMSTot/vNF'),'total da nota'), protocolStatus:protocol ? value(protocol,'infProt/cStat') : '', items};
}

export function importWarnings(note) {
  const warnings = ['A leitura não valida assinatura, schema XSD nem situação atual na SEFAZ. A data de emissão será sugerida como data do fato gerador; confirme. Alíquotas e recebimento devem ser informados.'];
  if (!note.protocolStatus) warnings.push('Arquivo sem protocolo de autorização.');
  if (note.environment !== '1') warnings.push('Documento de homologação ou ambiente não identificado.');
  if (!note.recipient.ibge || !STATES.includes(note.recipient.uf)) warnings.push('Destino ausente ou exterior: informe o destino da operação.');
  for (const item of note.items) {
    const missing = [!item.base && 'base IBS/CBS', !/^\d{8}$/.test(item.code) && 'NCM', !/^\d{3}$/.test(item.cst) && 'CST IBS/CBS', !/^\d{6}$/.test(item.classification) && 'cClassTrib', note.issuer.regime === 'simples' && 'atividade e alíquotas efetivas do Simples'].filter(Boolean);
    if (missing.length) warnings.push(`Item ${item.number}: conferir/preencher ${missing.join(', ')}.`);
    if (item.hasIS) warnings.push(`Item ${item.number}: há IS no XML. Configure-o manualmente; a base IBS/CBS não equivale automaticamente à base do IS.`);
  }
  return warnings;
}
