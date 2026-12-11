import {nbsEntries} from './nbs-data.mjs';

const normalize=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
export const formatNbs=code=>String(code).replace(/^(\d)(\d{4})(\d{2})(\d{2})$/,'$1.$2.$3.$4');
const byCode=new Map(nbsEntries.map(entry=>[entry.code,entry]));
export const nbsByCode=value=>byCode.get(String(value).replaceAll('.','').trim())||null;
const indexed=nbsEntries.map(entry=>({entry,search:normalize(`${entry.description} ${entry.code} ${formatNbs(entry.code)}`)}));
export function searchNbs(query,limit=40) {
  const tokens=normalize(query).split(/\s+/).filter(Boolean);
  return indexed.filter(row=>tokens.every(token=>row.search.includes(token))).slice(0,limit).map(row=>row.entry);
}
const label=entry=>`${formatNbs(entry.code)} — ${entry.description}`;

export function attachNbsPicker({searchInput,codeInput,options,help,container}) {
  let matches=[],active=-1;
  function close() {options.hidden=true;searchInput.setAttribute('aria-expanded','false');searchInput.removeAttribute('aria-activedescendant');active=-1;}
  function choose(entry) {
    codeInput.value=entry.code;searchInput.value=label(entry);
    help.textContent=`NBS ${formatNbs(entry.code)} selecionado.`;
    close();codeInput.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function suggest() {
    matches=searchNbs(searchInput.value);
    active=-1;
    const fragment=searchInput.ownerDocument.createDocumentFragment();
    for(const [index,entry] of matches.entries()) {
      const option=searchInput.ownerDocument.createElement('button');
      option.type='button';option.tabIndex=-1;option.id=`${options.id}-${index}`;
      option.setAttribute('role','option');option.setAttribute('aria-selected','false');option.textContent=label(entry);
      option.addEventListener('pointerdown',event=>event.preventDefault());
      option.addEventListener('click',()=>choose(entry));fragment.append(option);
    }
    options.replaceChildren(fragment);
    options.hidden=!matches.length;
    searchInput.setAttribute('aria-expanded',String(!!matches.length));searchInput.removeAttribute('aria-activedescendant');
  }
  function showCode() {
    const entry=nbsByCode(codeInput.value);
    searchInput.value=entry?label(entry):'';
    help.textContent=entry?`NBS ${formatNbs(entry.code)} selecionado.`:codeInput.value?'Código fora da lista local NBS 2.0. Confira a classificação.':'Busque por código ou descrição e selecione um serviço.';
    close();
  }
  searchInput.addEventListener('input',()=>{
    const entry=matches.find(entry=>label(entry)===searchInput.value)||nbsByCode(searchInput.value);
    codeInput.value=entry?.code||'';
    help.textContent=entry?`NBS ${formatNbs(entry.code)} selecionado.`:'Selecione um serviço da lista para preencher o código NBS.';
    if(entry)close();else {suggest();if(!matches.length)help.textContent='Nenhum serviço encontrado. Tente outro termo ou informe o código NBS diretamente.';}
  });
  searchInput.addEventListener('focus',suggest);
  searchInput.addEventListener('blur',close);
  searchInput.addEventListener('keydown',event=>{
    if(event.key==='Escape'){close();return;}
    if(event.key==='ArrowDown'||event.key==='ArrowUp') {
      event.preventDefault();if(options.hidden)suggest();if(!matches.length)return;
      active=(active+(event.key==='ArrowDown'?1:-1)+matches.length)%matches.length;
      [...options.children].forEach((option,index)=>option.setAttribute('aria-selected',String(index===active)));
      searchInput.setAttribute('aria-activedescendant',options.children[active].id);
      options.children[active].scrollIntoView?.({block:'nearest'});
    } else if(event.key==='Enter'&&!options.hidden&&matches.length) {event.preventDefault();choose(matches[active<0?0:active]);}
  });
  codeInput.addEventListener('input',()=>{if(!container.classList.contains('hidden'))showCode();});
  function setNature(nature) {
    const enabled=nature==='servico';
    container.classList.toggle('hidden',!enabled);
    searchInput.disabled=!enabled;
    if(enabled)showCode();else {searchInput.value='';help.textContent='';close();}
  }
  return {setNature};
}
