import test from 'node:test';
import assert from 'node:assert/strict';
import {demonstration} from '../public/domain.mjs';
import {calculationMemory,renderCalculationMemory} from '../public/calculation-memory.mjs';

const draft=(overrides={})=>({description:'Teste',date:'2027-03-10',nature:'bem',uf:'SP',municipality:'3550308',municipalityName:'São Paulo',document:'55',regime:'regular',mode:'demo',payment:'2000',split:false,rates:{cbs:'8.8',uf:'0.05',mun:'0.05',simpleCbs:'2.75',simpleIbs:'1.25'},items:[{base:'100.50',code:'84713012',cst:'000',classification:'000001',activity:'01',selective:false,isRate:'10',isValue:'5',isCst:'000',isClass:'000001'}],...overrides});
test('Demo item memory uses actual cent rounding and reconciles with operation totals',()=>{
  const d=draft();d.items=[d.items[0],{...d.items[0],base:'1.00',selective:true}];d.rates={...d.rates,cbs:'1',uf:'0.5',mun:'0.5'};
  const result=demonstration(d),entry={draft:d,result};
  for(const key of ['cbs','ibs','is'])assert.equal(result[key],Math.round(result.itemDetails.reduce((sum,item)=>sum+Math.round(item[key]*100),0))/100);
  assert.equal(result.itemDetails[0].cbs,1.01);assert.equal(result.itemDetails[1].base,1.1);
  const html=renderCalculationMemory(entry);assert.match(html,/arredondada em centavos por item/);assert.match(html,/Base IBS\/CBS/);
  assert.ok(!calculationMemory(entry).pending.some(text=>text.includes('difere')));
});
test('Simples 2026 memory ignores dormant rates and preserves IS repass',()=>{
  const d=draft({regime:'simples',date:'2026-12-04'});d.rates.simpleCbs='';d.rates.simpleIbs='';
  const entry={draft:d,result:demonstration(d)},detail=calculationMemory(entry).items[0].details;
  assert.equal(detail.cbsRate,'0');assert.equal(detail.ibsRate,'0');assert.equal(detail.ibs,0);
  assert.match(renderCalculationMemory(entry),/não representa DAS zerado/);
  d.date='2027-03-10';d.items[0].selective=true;d.rates.simpleCbs='2.75';d.rates.simpleIbs='1.25';
  const result=demonstration(d);assert.equal(result.itemDetails[0].base,100.5);assert.equal(result.itemDetails[0].is,5);
});
const regularOutput=(number=1)=>({nObj:number,estadoItem:'CALCULADO',tribCalc:{IBSCBS:{memoriaCalculo:'Redução aplicada pela RTC.',gIBSCBS:{vBC:'1200.00',vIBS:'0.48',gCBS:{pCBS:'8.8',gRed:{pAliqEfet:'3.52'},vCBS:'42.24'},gIBSUF:{pIBSUF:'0.05',vIBSUF:'0.24'},gIBSMun:{pIBSMun:'0.05',vIBSMun:'0.24'}}}}});
test('RTC memory matches item numbers, preserves reduced returned values and never recalculates',()=>{
  const d=draft({mode:'official'});d.items=[d.items[0],{...d.items[0]}];
  const first=regularOutput(1),second=regularOutput(2);second.tribCalc.IBSCBS.gIBSCBS.gCBS.vCBS='3.00';
  const entry={draft:d,result:{source:'rtc',cbs:45.24,ibs:0.96,is:0},response:{objetos:[second,first]}};
  const memory=calculationMemory(entry);
  assert.equal(memory.items[0].details.cbs,42.24);assert.equal(memory.items[1].details.cbs,3);
  assert.equal(memory.items[0].details.effectiveCbs,'3.52');
  assert.equal(memory.items[0].details.is,null);assert.equal(memory.items[0].details.isNotRequested,true);
  assert.ok(!memory.pending.some(text=>text.includes('difere')));
  const html=renderCalculationMemory(entry);assert.match(html,/Redução aplicada pela RTC/);assert.match(html,/alíquota após redução/);assert.ok(!html.includes('CBS ='));
});
test('RTC missing, duplicate or failed item responses never receive guessed amounts',()=>{
  for(const outputs of [[{estadoItem:'CALCULADO'}],[regularOutput(1),regularOutput(1)],[{nObj:1,estadoItem:'NAO_IMPLEMENTADO',erros:[{code:'E1',detail:'Sem suporte'}]}]]) {
    const entry={draft:draft({mode:'official'}),result:{source:'rtc',cbs:90,ibs:10,is:0},response:{objetos:outputs}};
    assert.equal(calculationMemory(entry).items[0].details,null);assert.ok(calculationMemory(entry).items[0].issues.length);
  }
  const partial=regularOutput();delete partial.tribCalc.IBSCBS.gIBSCBS.gCBS.vCBS;
  const memory=calculationMemory({draft:draft({mode:'official'}),result:{source:'rtc',cbs:90,ibs:10,is:0},response:{objetos:[partial]}});
  assert.equal(memory.items[0].details.cbs,null);assert.ok(memory.items[0].issues.some(text=>text.includes('não representam zero')));
});
test('RTC Simples values and structured narrative are read directly, including zero',()=>{
  const entry={draft:draft({mode:'official',regime:'simples'}),result:{source:'rtc',cbs:0,ibs:2,is:5},response:{objetos:[{nObj:1,estadoItem:'CALCULADO',tribCalc:{vBC:'100',vCBSSN:'0.00',vIBSSN:'2.00',pCBSSN:'0',pIBSSN:'2',IS:{valor:'5'},memoriaCalculo:{cbs:'CBS zerada no retorno'}}}]}};
  const detail=calculationMemory(entry).items[0].details;
  assert.equal(detail.cbs,0);assert.equal(detail.is,5);assert.match(renderCalculationMemory(entry),/CBS zerada no retorno/);
});
test('Historical records without detail stay readable without applying current demo formulas',()=>{
  const entry={draft:draft(),result:{source:'demo',cbs:90,ibs:10,is:0}};
  assert.equal(calculationMemory(entry).items[0].details,null);
  assert.match(renderCalculationMemory(entry),/totais da operação foram preservados/);
});
test('Incomplete imported items expose pending fields, original identity and escape external text',()=>{
  const d=draft();d.items[0]={...d.items[0],base:'',code:'',cst:'',classification:'',sourceItem:'8',selective:true,isRate:''};
  const entry={draft:d,result:null,sourceDocument:{note:{key:'123',items:[{number:'8',description:'<img src=x onerror=alert(1)>',quantity:'2',unit:'UN',productValue:'200'}]}}};
  const memory=calculationMemory(entry);assert.ok(memory.items[0].issues.length>=5);
  const html=renderCalculationMemory(entry);assert.match(html,/Item no XML original/);assert.match(html,/&lt;img/);assert.ok(!html.includes('<img'));
});
test('Audit pending changes, absent identity and item-total differences remain visible',()=>{
  const entry={draft:draft({mode:'official'}),result:{source:'rtc',cbs:100,ibs:0.48,is:0},response:{objetos:[regularOutput()]},provenance:{rulebookVersion:'test',pendingChanges:['a','b'],sourceFingerprints:{a:{status:'error'}}}};
  const pending=calculationMemory(entry).pending.join(' ');assert.match(pending,/2 alteração/);assert.match(pending,/Identidade do motor/);assert.match(pending,/fonte/);assert.match(pending,/soma por item de CBS difere/);
  entry.provenance.engineVersion={reportedBeforeRequest:{versao:'1.2.3',base:'2027'}};
  assert.match(renderCalculationMemory(entry),/1.2.3/);
});
test('Malformed RTC error bodies remain readable and preserve the failure reason',()=>{
  const entry={draft:draft({mode:'official'}),result:null,error:'Contrato de resposta inválido',response:{objetos:{unexpected:true}}};
  assert.match(renderCalculationMemory(entry),/Contrato de resposta inválido/);
  assert.match(renderCalculationMemory(entry),/sem correspondência única/);
});
