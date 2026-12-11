import test from 'node:test';
import assert from 'node:assert/strict';
import {nbsEntries,metadata} from '../public/nbs-data.mjs';
import {searchNbs,nbsByCode,formatNbs,attachNbsPicker} from '../public/nbs.mjs';
import {parseNbsCsv} from '../scripts/update-nbs.mjs';

test('Official local NBS list contains only complete, unique nine-digit classifications',()=>{
  assert.equal(metadata.version,'2.0');assert.equal(metadata.count,nbsEntries.length);
  assert.ok(nbsEntries.length>=800);
  assert.equal(new Set(nbsEntries.map(row=>row.code)).size,nbsEntries.length);
  for(const row of nbsEntries) {
    assert.match(row.code,/^1\d{8}$/);assert.ok(row.description);
    assert.doesNotMatch(row.description,/\uFFFD/);
    assert.equal(nbsByCode(formatNbs(row.code)),row);
  }
  assert.equal(nbsByCode('1.01'),null);
  assert.equal(nbsByCode('999999999'),null);
});
test('Search matches descriptions without accents, multiple terms and formatted or raw code',()=>{
  const result=searchNbs('construcao residenciais');
  assert.ok(result.length>0);
  assert.ok(result.every(row=>/construção.*residenciais/i.test(row.description)));
  const first=result[0];
  assert.equal(searchNbs(first.code)[0].code,first.code);
  assert.equal(searchNbs(formatNbs(first.code))[0].code,first.code);
  assert.equal(searchNbs('zzzz inexistente').length,0);
  assert.equal(searchNbs('').length,40);
});
test('Picker fills the code on selection, clears stale choices on edits and scopes changes to services',()=>{
  const element=()=>({value:'',handlers:{},attributes:{},addEventListener(name,fn){this.handlers[name]=fn;},setAttribute(name,value){this.attributes[name]=value;},removeAttribute(name){delete this.attributes[name];},dispatchEvent(event){this.handlers[event.type]?.(event);}});
  const searchInput=element(),codeInput=element(),help={};
  const container={classList:{hidden:true,toggle(name,value){this.hidden=value;},contains(){return this.hidden;}}};
  searchInput.ownerDocument={createDocumentFragment:()=>({children:[],append(option){this.children.push(option);}}),createElement:element};
  const options={children:[],replaceChildren(fragment){this.children=fragment.children;}};
  const picker=attachNbsPicker({searchInput,codeInput,options,help,container});
  picker.setNature('servico');assert.equal(searchInput.disabled,false);
  searchInput.value='construcao residenciais';searchInput.handlers.input();
  assert.equal(codeInput.value,'');assert.ok(options.children.length);
  searchInput.value=options.children[0].textContent;searchInput.handlers.input();
  const selected=codeInput.value;assert.match(selected,/^\d{9}$/);
  searchInput.value='nova busca';searchInput.handlers.input();assert.equal(codeInput.value,'');
  searchInput.value=formatNbs(selected);searchInput.handlers.input();assert.equal(codeInput.value,selected);
  codeInput.value='999999999';codeInput.handlers.input();assert.equal(searchInput.value,'');assert.match(help.textContent,/fora da lista/);
  picker.setNature('bem');assert.equal(searchInput.disabled,true);assert.equal(container.classList.hidden,true);
  codeInput.value=selected;picker.setNature('servico');assert.ok(searchInput.value.includes(formatNbs(selected)));
  // A second item has its own options and code; selecting it cannot alter the first.
  const secondCode=element(),secondSearch=element();secondSearch.ownerDocument=searchInput.ownerDocument;
  const second=attachNbsPicker({searchInput:secondSearch,codeInput:secondCode,options:{replaceChildren(){}},help:{},container});
  second.setNature('servico');secondSearch.value=selected;secondSearch.handlers.input();
  assert.equal(secondCode.value,selected);assert.equal(codeInput.value,selected);
  searchInput.value='construcao residenciais';searchInput.handlers.input();
  searchInput.handlers.keydown({key:'ArrowDown',preventDefault(){}});
  assert.equal(options.children[0].attributes['aria-selected'],'true');
  searchInput.handlers.keydown({key:'Enter',preventDefault(){}});
  assert.equal(codeInput.value,selected);assert.equal(options.hidden,true);
  searchInput.handlers.focus();assert.equal(options.hidden,true); // Full selected label is not a new search query.
  searchInput.value='construcao';searchInput.handlers.input();
  options.children[0].handlers.click();assert.ok(nbsByCode(codeInput.value));
  searchInput.value='construcao';searchInput.handlers.input();searchInput.handlers.keydown({key:'Escape'});
  assert.equal(options.hidden,true);assert.equal(searchInput.attributes['aria-expanded'],'false');
});
test('CSV importer preserves accents and quoted separators and excludes category headings',()=>{
  const csv='NBS 2.0;DESCRIÇÃO\r\n1.01;Categoria\r\n'+nbsEntries.map((row,i)=>`${formatNbs(row.code)};"${i===0?'Construção; descrição ""especial""':`Descrição ${i}`}"`).join('\r\n');
  const parsed=parseNbsCsv(Buffer.from(csv,'latin1'));
  assert.equal(parsed.length,nbsEntries.length);
  assert.equal(parsed[0].description,'Construção; descrição "especial"');
  assert.throws(()=>parseNbsCsv(Buffer.from('NBS 2.0;Descrição\n1.01;Grupo','latin1')),/inesperada/);
  assert.throws(()=>parseNbsCsv(Buffer.from('"incompleto','latin1')),/incompleto/);
});
