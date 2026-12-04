import test from 'node:test';
import assert from 'node:assert/strict';
import {extractNfe,parseNfeXml,importWarnings,MAX_XML_BYTES} from '../public/nfe-import.mjs';

// A DOM-shaped fixture keeps the extraction tests runnable in Node without
// replacing the browser's XML parser with a different production dependency.
const NS='http://www.portalfiscal.inf.br/nfe';
function el(name, content=[], attrs={}) {
  return {localName:name,namespaceURI:NS,children:Array.isArray(content)?content:[],textContent:Array.isArray(content)?content.map(n=>n.textContent).join(''):content,getAttribute:name=>attrs[name]??null};
}
const key='35261211222333000181550010000000011000000010';
function fixture({model='55',crt='3',tax=true,is=false,count=1,protocol=false,status='100'}={}) {
  const info=el('infNFe',[
    el('ide',[el('mod',model),el('nNF','1'),el('serie','1'),el('dhEmi','2026-12-04T08:30:00-03:00'),el('tpNF','1'),el('finNFe','1'),el('tpAmb','2')]),
    el('emit',[el('CNPJ','11222333000181'),el('xNome','Emitente de teste'),el('CRT',crt),el('enderEmit',[el('UF','SP'),el('cMun','3550308'),el('xMun','São Paulo')])]),
    el('dest',[el('xNome','Destinatário'),el('enderDest',[el('UF','RJ'),el('cMun','3304557'),el('xMun','Rio de Janeiro')])]),
    ...Array.from({length:count},(_,i)=>el('det',[
      el('prod',[el('cProd','P1'),el('xProd','Produto de teste'),el('NCM','84713012'),el('qCom','2.0000'),el('uCom','UN'),el('vProd','200.00')]),
      el('imposto',[
        el('ICMS',[el('ICMS00',[el('CST','00'),el('vBC','190.00')])]),
        ...(tax?[el('IBSCBS',[el('CST','000'),el('cClassTrib','000001'),el('gIBSCBS',[el('vBC','180.00'),el('gCBS',[el('pCBS','0.9000'),el('vCBS','1.62')])])])]:[]),
        ...(is?[el('IS',[el('vIS','2.00')])]:[])
      ])
    ],{nItem:String(i+1)})),
    el('total',[el('ICMSTot',[el('vNF','210.00')])])
  ],{Id:`NFe${key}`,versao:'4.00'});
  const nfe=el('NFe',[info]);
  const root=protocol?el('nfeProc',[nfe,el('protNFe',[el('infProt',[el('chNFe',key),el('cStat',status)])])]):nfe;
  return {root,info};
}

test('Extracts models 55/65, issuer, recipient, emission and per-item IBS/CBS fields',()=>{
  for(const model of ['55','65']) {
    const note=extractNfe(fixture({model}).root);
    assert.equal(note.model,model);assert.equal(note.key,key);assert.equal(note.date,'2026-12-04');
    assert.equal(note.issuer.regime,'regular');assert.equal(note.recipient.ibge,'3304557');
    assert.equal(note.items[0].base,'180.00');assert.equal(note.items[0].productValue,'200.00');
    assert.equal(note.items[0].quantity,'2.0000');assert.equal(note.items[0].declaredRates.cbs,'0.9000');
    assert.equal(note.items[0].cst,'000');assert.equal(note.items[0].classification,'000001');
    assert.equal(note.invoiceTotal,'210.00');
  }
});
test('Legacy taxes and product value never fill missing IBS/CBS fields',()=>{
  const note=extractNfe(fixture({tax:false}).root);
  assert.equal(note.items[0].base,'');assert.equal(note.items[0].cst,'');assert.equal(note.items[0].classification,'');
  assert.ok(importWarnings(note).some(w=>w.includes('base IBS/CBS')));
});
test('Simples, IS, missing protocol and test environment remain explicit pending checks',()=>{
  const note=extractNfe(fixture({crt:'1',is:true}).root);
  assert.equal(note.issuer.regime,'simples');assert.equal(note.items[0].hasIS,true);
  const warnings=importWarnings(note).join(' ');
  for(const text of ['atividade','há IS','sem protocolo','homologação'])assert.ok(warnings.includes(text));
});
test('Processed note requires matching key and accepted authorization status',()=>{
  assert.equal(extractNfe(fixture({protocol:true}).root).protocolStatus,'100');
  assert.throws(()=>extractNfe(fixture({protocol:true,status:'101'}).root),/Protocolo/);
  const {root}=fixture({protocol:true});root.children[1].children[0].children[0].textContent='0'.repeat(44);
  assert.throws(()=>extractNfe(root),/Protocolo/);
});
test('Rejects incompatible roots, versions, CRT and entry/return documents',()=>{
  for(const [field,text] of [['mod','57'],['tpNF','0'],['finNFe','4'],['dhEmi','2026-02-30T08:00:00-03:00']]) {
    const {root,info}=fixture();info.children[0].children.find(n=>n.localName===field).textContent=text;
    assert.throws(()=>extractNfe(root));
  }
  assert.throws(()=>extractNfe(fixture({crt:'4'}).root),/CRT/);
  const {root,info}=fixture();info.getAttribute=name=>name==='versao'?'3.10':`NFe${key}`;
  assert.throws(()=>extractNfe(root),/4.00/);
  assert.throws(()=>extractNfe(el('evento')),/Formato/);
  const foreign=fixture().root;foreign.namespaceURI='https://example.invalid';assert.throws(()=>extractNfe(foreign),/Formato/);
});
test('Rejects duplicated fields, items, invalid money and oversized item sets atomically',()=>{
  const duplicate=fixture();duplicate.info.children.push(duplicate.info.children[0]);assert.throws(()=>extractNfe(duplicate.root),/repetido/);
  const items=fixture();items.info.children.push(items.info.children.find(n=>n.localName==='det'));assert.throws(()=>extractNfe(items.root),/duplicada/);
  const invalid=fixture();invalid.info.children.find(n=>n.localName==='det').children[0].children.find(n=>n.localName==='vProd').textContent='NaN';assert.throws(()=>extractNfe(invalid.root),/Valor inválido/);
  assert.throws(()=>extractNfe(fixture({count:51}).root),/50 itens/);
  assert.throws(()=>extractNfe(fixture({count:0}).root),/50 itens/);
});
test('XML entry rejects DTD/entities and size before invoking DOMParser',()=>{
  class NeverParse {constructor(){throw new Error('Parser must not be constructed');}}
  for(const xml of ['<!DOCTYPE NFe SYSTEM "file:///test">','<!ENTITY x "text">'])assert.throws(()=>parseNfeXml(xml,NeverParse),/DTD/);
  assert.throws(()=>parseNfeXml('x'.repeat(MAX_XML_BYTES+1),NeverParse),/5 MB/);
  class BrokenParser {parseFromString(){return {getElementsByTagNameNS:()=>[{}]};}}
  assert.throws(()=>parseNfeXml('<NFe>',BrokenParser),/malformado/);
});
