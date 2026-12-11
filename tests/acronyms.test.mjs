import test from 'node:test';
import assert from 'node:assert/strict';
import {glossary,acronymMatches,decorateAcronyms} from '../public/acronyms.mjs';

test('Glossary distinguishes fiscal classifications and matches complete acronyms only',()=>{
  assert.match(glossary.CST[0],/Código de Situação Tributária/);
  assert.match(glossary.CST[1],/CBS\/IBS ou IS/);
  assert.match(glossary.cClassTrib[1],/seis dígitos/);
  assert.match(glossary.NCM[1],/oito dígitos/);
  assert.match(glossary.NBS[1],/nove dígitos/);
  assert.deepEqual(acronymMatches('CST de CBS/IBS; CST do IS; CIDE-Digital; PIS/Cofins; cClassTrib').map(row=>row.term),['CST','CBS','IBS','CST','IS','CIDE-Digital','PIS','Cofins','cClassTrib']);
  assert.deepEqual(acronymMatches('PISCINA FISCAL NBSExtra my_CST RTC_REGULAR_URL'),[]);
  for(const term of Object.keys(glossary))assert.equal(acronymMatches(term)[0]?.term,term);
});

test('Text decoration preserves original text, creates accessible help and skips raw or interactive content',()=>{
  let replacements=[];
  const doc={
    createTreeWalker(root){let index=0;return {nextNode(){this.currentNode=root.nodes[index++];return !!this.currentNode;}};},
    createDocumentFragment(){return {children:[],append(...children){this.children.push(...children);}};},
    createTextNode(textContent){return {textContent};},
    createElement(){return {dataset:{},attributes:{},children:[],setAttribute(name,value){this.attributes[name]=value;},append(...children){this.children.push(...children);}};}
  };
  const node=(text,skip=false)=>({textContent:text,parentElement:{closest(){return skip?{}:null;}},replaceWith(fragment){replacements.push(fragment);}});
  const root={ownerDocument:doc,closest(){return null;},nodes:[node('CST de CBS/IBS'),node('{"CST":"000"}',true),node('API RTC',true),node('1.000,00')]};
  decorateAcronyms(root);assert.equal(replacements.length,1);
  const helpers=replacements[0].children.filter(child=>child.className==='acronym-help');
  assert.deepEqual(helpers.map(child=>child.dataset.acronym),['CST','CBS','IBS']);
  for(const helper of helpers) {
    assert.equal(helper.attributes.role,'button');assert.equal(helper.attributes.tabindex,'0');
    assert.match(helper.attributes['aria-label'],/Saiba o que significa/);
    assert.equal(helper.children[1].attributes['aria-hidden'],'true');
  }
  // Already decorated subtrees cannot acquire duplicate icons on another observer pass.
  replacements=[];decorateAcronyms({...root,closest(){return {};}});assert.equal(replacements.length,0);
});
