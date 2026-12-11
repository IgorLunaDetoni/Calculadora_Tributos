// Short explanations for users; these do not select fiscal classifications.
export const glossary={
  CST:['Código de Situação Tributária','Identifica o tratamento tributário do item, como tributação integral, redução ou isenção. Neste formulário, use a tabela do tributo indicado: CBS/IBS ou IS. Não é o código NCM/NBS nem a alíquota.'],
  cClassTrib:['Código de Classificação Tributária','Detalha o enquadramento tributário do item em conjunto com o CST. O campo usa seis dígitos e deve corresponder ao tributo e à operação.'],
  cAtivSN:['Código de atividade do Simples Nacional','Identifica a atividade no contrato da calculadora do Simples. Neste formulário usa dois dígitos; não é o CNAE da empresa.'],
  CBS:['Contribuição Social sobre Bens e Serviços','Tributo federal sobre o consumo criado pela reforma tributária. O cálculo depende do período e do enquadramento da operação.'],
  IBS:['Imposto sobre Bens e Serviços','Tributo sobre o consumo de competência compartilhada entre estados, municípios e Distrito Federal.'],
  IS:['Imposto Seletivo','Tributo federal sobre bens e serviços definidos na legislação por seus efeitos prejudiciais à saúde ou ao meio ambiente. Não incide automaticamente sobre todos os itens.'],
  NCM:['Nomenclatura Comum do Mercosul','Código de oito dígitos que classifica mercadorias. Informe o código correspondente ao produto.'],
  NBS:['Nomenclatura Brasileira de Serviços, Intangíveis e Outras Operações que Produzam Variações no Patrimônio','Código de nove dígitos que classifica serviços e outras operações. Use a busca por código ou descrição para localizar uma opção.'],
  CNPJ:['Cadastro Nacional da Pessoa Jurídica','Identifica a pessoa jurídica no cadastro da Receita Federal. A validação local não consulta a situação cadastral da empresa.'],
  CNAE:['Classificação Nacional de Atividades Econômicas','Classifica as atividades econômicas da empresa. Não substitui a classificação de cada mercadoria ou serviço.'],
  UF:['Unidade da Federação','Estado ou Distrito Federal. Selecione a unidade correspondente ao endereço solicitado.'],
  IBGE:['Instituto Brasileiro de Geografia e Estatística','Mantém os códigos oficiais dos municípios. O código municipal usado aqui tem sete dígitos e é preenchido ao selecionar a cidade.'],
  RTC:['Reforma Tributária do Consumo','Neste aplicativo, também identifica as calculadoras da Receita Federal conectadas para calcular os tributos da reforma.'],
  API:['Interface de Programação de Aplicações','Conexão entre sistemas. O modo API envia a operação ao serviço de cálculo configurado no servidor local.'],
  'NF-e':['Nota Fiscal Eletrônica','Documento fiscal eletrônico de mercadorias; nesta aplicação, modelo 55.'],
  'NFC-e':['Nota Fiscal de Consumidor Eletrônica','Documento fiscal eletrônico de venda ao consumidor; nesta aplicação, modelo 65.'],
  'NFS-e':['Nota Fiscal de Serviço Eletrônica','Documento fiscal eletrônico de prestação de serviços. PDFs com texto podem ser conferidos manualmente neste aplicativo; XML de NFS-e exige um adaptador próprio.'],
  XML:['Extensible Markup Language','Formato estruturado do arquivo da nota fiscal. Importe o XML original, e não uma imagem ou representação impressa da nota.'],
  JSON:['JavaScript Object Notation','Formato de dados usado nos backups e na exportação da memória completa da operação.'],
  CRT:['Código de Regime Tributário','Identifica o regime do emitente no documento fiscal. Nesta aplicação, os fluxos atendem CRT 1 (Simples Nacional) e 3 (regime normal).'],
  DAS:['Documento de Arrecadação do Simples Nacional','Documento para pagamento dos tributos apurados no Simples. Esta calculadora por operação não apura nem emite o DAS.'],
  'PGDAS-D':['Programa Gerador do Documento de Arrecadação do Simples Nacional – Declaratório','Sistema usado para declarar receitas e apurar o Simples Nacional. Não é substituído por esta simulação de operação.'],
  DEFIS:['Declaração de Informações Socioeconômicas e Fiscais','Declaração anual de empresas do Simples Nacional. O aplicativo acompanha referências, mas não transmite a declaração.'],
  MEI:['Microempreendedor Individual','Enquadramento com regras próprias. Não é contemplado pelo fluxo do Simples desta calculadora.'],
  CIDE:['Contribuição de Intervenção no Domínio Econômico','Nome de contribuições com finalidades e incidências específicas. Combustíveis, remessas ao exterior e propostas digitais precisam ser analisados separadamente.'],
  'CIDE-Digital':['Contribuição de Intervenção no Domínio Econômico sobre serviços digitais','Nome usado pela proposta acompanhada no catálogo. Consulte seu status legislativo: registrar uma proposta não cria cobrança na calculadora.'],
  'CIDE-Combustíveis':['Contribuição de Intervenção no Domínio Econômico sobre combustíveis','Contribuição sobre operações específicas com combustíveis, com alíquotas e unidades próprias. Não é calculada pelo formulário CBS/IBS.'],
  PIS:['Programa de Integração Social','Sigla usada para identificar uma contribuição social federal. As referências do catálogo precisam ser conferidas conforme a operação e o período.'],
  Pasep:['Programa de Formação do Patrimônio do Servidor Público','Sigla que aparece em conjunto com PIS na legislação da contribuição.'],
  Cofins:['Contribuição para o Financiamento da Seguridade Social','Contribuição social federal. As referências sobre combustíveis não são aplicáveis automaticamente a toda operação.'],
  ICMS:['Imposto sobre Operações relativas à Circulação de Mercadorias e sobre Prestações de Serviços de Transporte Interestadual e Intermunicipal e de Comunicação','Imposto estadual. Sua base na nota não é convertida automaticamente em base de CBS/IBS.'],
  ISS:['Imposto sobre Serviços de Qualquer Natureza','Imposto municipal sobre serviços previstos em lei. Sua transição não é apurada por este formulário.'],
  IPI:['Imposto sobre Produtos Industrializados','Imposto federal relacionado a produtos industrializados.'],
  RFB:['Receita Federal do Brasil','Órgão federal de administração tributária e fonte das calculadoras e orientações acompanhadas.'],
  CGIBS:['Comitê Gestor do Imposto sobre Bens e Serviços','Entidade responsável pela administração integrada do IBS.'],
  CGSN:['Comitê Gestor do Simples Nacional','Órgão que regulamenta aspectos do Simples Nacional por meio de resoluções.'],
  DOU:['Diário Oficial da União','Veículo oficial de publicação de atos federais. A data de publicação pode ser diferente do início dos efeitos.'],
  LC:['Lei Complementar','Tipo de lei usado, entre outros temas, na regulamentação tributária. O número e o ano identificam o ato.'],
  MP:['Medida Provisória','Ato normativo com força de lei sujeito à apreciação do Congresso. Sua tramitação e produção de efeitos precisam ser acompanhadas.'],
  PSP:['Prestador de Serviços de Pagamento','Participante do processamento de pagamentos. A projeção de split deste aplicativo não executa retenção nem recolhimento.'],
  TIPI:['Tabela de Incidência do Imposto sobre Produtos Industrializados','Tabela de classificação e alíquotas relacionada ao IPI.'],
  SEFAZ:['Secretaria da Fazenda','Órgão fazendário estadual. A leitura do XML aqui não consulta a situação da nota na SEFAZ.'],
  PDF:['Portable Document Format','Formato de documento. Notas em PDF com texto podem ser lidas para conferência manual; os itens e campos fiscais precisam ser revisados. Digitalizações exigem OCR.'],
  'UTF-8':['Unicode Transformation Format de 8 bits','Codificação de texto exigida pelo importador de XML desta aplicação.'],
  HTTP:['Hypertext Transfer Protocol','Protocolo de comunicação. Um código HTTP informa o resultado técnico de uma requisição, não a validade fiscal do cálculo.'],
  'SHA-256':['Secure Hash Algorithm de 256 bits','Algoritmo que produz uma identificação do conteúdo de um arquivo para conferir sua integridade. Não substitui assinatura digital.'],
  XSD:['XML Schema Definition','Estrutura que descreve os campos e formatos aceitos em um documento XML.'],
  OCR:['Reconhecimento óptico de caracteres','Tecnologia para extrair texto de imagens. Não é executada pelo coletor atual.']
};
glossary.COFINS=glossary.Cofins;
glossary.PASEP=glossary.Pasep;
const escapeRegex=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const pattern=new RegExp(`(?<![\\p{L}\\p{N}_])(${Object.keys(glossary).sort((a,b)=>b.length-a.length).map(escapeRegex).join('|')})(?![\\p{L}\\p{N}_])`,'gu');
export function acronymMatches(text) {return [...String(text).matchAll(pattern)].map(match=>({term:match[0],index:match.index,title:glossary[match[0]][0],description:glossary[match[0]][1]}));}

const excluded='script,style,svg,textarea,input,select,option,button,a,pre,code,[contenteditable],.acronym-help,[data-acronym-skip],.nbs-options';
export function decorateAcronyms(root) {
  const doc=root.ownerDocument;
  if(!doc||root.closest?.(excluded))return;
  const walker=doc.createTreeWalker(root,4);const nodes=[];
  while(walker.nextNode())if(!walker.currentNode.parentElement.closest(excluded))nodes.push(walker.currentNode);
  for(const node of nodes) {
    const matches=acronymMatches(node.textContent);if(!matches.length)continue;
    const fragment=doc.createDocumentFragment();let offset=0;
    for(const match of matches) {
      fragment.append(doc.createTextNode(node.textContent.slice(offset,match.index)));
      const trigger=doc.createElement('span');trigger.className='acronym-help';trigger.dataset.acronym=match.term;
      trigger.setAttribute('role','button');trigger.setAttribute('tabindex','0');trigger.setAttribute('aria-label',`Saiba o que significa ${match.term}`);trigger.setAttribute('aria-expanded','false');
      trigger.append(doc.createTextNode(match.term));
      const icon=doc.createElement('span');icon.className='acronym-info';icon.textContent='i';icon.setAttribute('aria-hidden','true');trigger.append(icon);
      fragment.append(trigger);offset=match.index+match.term.length;
    }
    fragment.append(doc.createTextNode(node.textContent.slice(offset)));node.replaceWith(fragment);
  }
}

export function installAcronymHelp(doc=document) {
  const panel=doc.createElement('div');panel.id='acronym-explanation';panel.className='acronym-explanation';panel.setAttribute('role','tooltip');panel.setAttribute('data-acronym-skip','');panel.hidden=true;
  const heading=doc.createElement('strong'),description=doc.createElement('p');panel.append(heading,description);doc.body.append(panel);
  let active=null,hideTimer;
  function close() {clearTimeout(hideTimer);if(active){active.setAttribute('aria-expanded','false');active.removeAttribute('aria-describedby');}active=null;panel.hidden=true;}
  function position() {
    if(!active?.isConnected){close();return;}
    const rect=active.getBoundingClientRect(),view=doc.defaultView,gap=8;
    panel.style.left=`${Math.max(gap,Math.min(rect.left,view.innerWidth-panel.offsetWidth-gap))}px`;
    const below=rect.bottom+gap;
    panel.style.top=`${Math.max(gap,below+panel.offsetHeight<view.innerHeight?below:rect.top-panel.offsetHeight-gap)}px`;
  }
  function show(trigger) {
    close();const entry=glossary[trigger.dataset.acronym];if(!entry)return;
    active=trigger;heading.textContent=`${trigger.dataset.acronym} — ${entry[0]}`;description.textContent=entry[1];
    (trigger.closest('dialog')||doc.body).append(panel);panel.hidden=false;
    trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-describedby',panel.id);position();
  }
  const triggerFor=event=>event.target.closest?.('.acronym-help');
  doc.addEventListener('pointerover',event=>{const trigger=triggerFor(event);if(trigger||panel.contains(event.target))clearTimeout(hideTimer);if(trigger&&trigger!==active)show(trigger);});
  doc.addEventListener('pointerout',event=>{if(active&&!active.contains(event.relatedTarget)&&!panel.contains(event.relatedTarget)&&doc.activeElement!==active){clearTimeout(hideTimer);hideTimer=setTimeout(close,180);}});
  doc.addEventListener('focusin',event=>{const trigger=triggerFor(event);if(trigger)show(trigger);});
  doc.addEventListener('focusout',event=>{if(triggerFor(event))close();});
  doc.addEventListener('click',event=>{const trigger=triggerFor(event);if(trigger){event.preventDefault();event.stopPropagation();trigger.focus({preventScroll:true});show(trigger);}else if(!panel.contains(event.target))close();},true);
  doc.addEventListener('keydown',event=>{if(event.key==='Escape'){if(active){event.preventDefault();event.stopPropagation();close();}}else if(['Enter',' '].includes(event.key)&&triggerFor(event)){event.preventDefault();event.stopPropagation();show(triggerFor(event));}},true);
  doc.addEventListener('scroll',close,true);doc.defaultView.addEventListener('resize',close);
  const observer=new MutationObserver(records=>{
    observer.disconnect();
    const roots=new Set();
    for(const record of records)for(const node of record.type==='characterData'?[record.target]:record.addedNodes)roots.add(node.nodeType===3?node.parentElement:node);
    for(const root of roots)if(root?.isConnected)decorateAcronyms(root);
    if(active&&!active.isConnected)close();
    observer.observe(doc.body,{childList:true,subtree:true,characterData:true});
  });
  decorateAcronyms(doc.body);observer.observe(doc.body,{childList:true,subtree:true,characterData:true});
}
