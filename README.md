# Nexxera · Calculadora de tributos

Aplicação local em português para acompanhar as fontes da reforma tributária, cadastrar empresas, simular operações e conectar as calculadoras RTC da Receita Federal. Interface responsiva, sem dependências de produção ou etapa de build.

## Prioridade atual: regras e atualizações

### Revisão de CIDE e PIS/Cofins em 11/12/2026

O catálogo `2026-12-11.1` inclui quatro referências novas: CIDE-Digital como **proposta em tramitação**, CIDE-Combustíveis sobre gasolina e as prorrogações de redução de PIS/Cofins para gasolina e etanol hidratado até 31/12/2026. O painel permite filtrar por tributo e distingue propostas de normas publicadas. A revisão dos novos registros não altera as datas de conferência das referências anteriores.

Veja [fontes, condições e limites da implementação](docs/alteracoes-tributarias-2026-12-11.md). As inclusões são informativas: a RTC continua responsável pelos cálculos de CBS/IBS/IS, e CIDE/PIS/Cofins não são acrescentados aos totais ou ao split. O monitor acompanha as fontes novas sem converter tramitação legislativa em cobrança.

### Revisão da reforma em 30/11/2026

Veja o [relatório das alterações e da aplicação no projeto](docs/reforma-tributaria-2026-11-30.md), também disponível em **Reforma tributária** no app. O catálogo `2026-11-30.1` acrescenta referências da Resolução CGSN 196/2026 e da LC 227/2026. A calculadora exclui CBS/IBS de teste do Simples na demonstração de 2026, impede envio desse cenário ao fluxo RTC Simples e inclusão de IS antes de 02/02/2027, e redefine as referências regulares ao alterar a data. Para 2027–2028, sugere IBS 0,05% estadual e 0,05% municipal; a CBS exige preenchimento próprio. As alíquotas efetivas do Simples começam vazias e devem ser apuradas pelo contribuinte. Históricos anteriores permanecem legíveis.

Os avisos sobre recebíveis, contratos públicos e DEFIS não executam apuração mensal nem transmitem declarações. A pesquisa encontrou indisponibilidade do texto integral da Resolução 196 no DOU; suas tabelas não foram implementadas. O motor e o banco RTC conectados exigem validação própria.

A página inicial **Regras e atualizações** reúne o catálogo inicial de referências, a saúde dos coletores, versões disponíveis no GitHub, evidências e mudanças pendentes de análise. O objetivo seguinte é cruzar as regras aplicáveis com os dados Nexxera e conciliar o saldo devido com pagamentos comprovados.

- `config/sources.json`: fontes permitidas, tipo de conector e limites da cobertura.
- `config/rules.json`: referências documentadas, fontes, condições, parâmetros e períodos. **Todas são informativas (`executable: false`)**; o catálogo não decide o saldo a recolher nem substitui o motor RTC.
- `.local/monitor/`: estado persistente do monitor, snapshots identificados por SHA-256, histórico de alterações, catálogos e contextos dos cálculos. Esta pasta é ignorada pelo Git; faça backup dela para preservar a auditoria.

O conjunto inicial contém referências sobre CBS/IBS de 2026, dispensa condicionada ao cumprimento das obrigações acessórias, IBS e CBS em 2027–2028, Simples e split payment. É um recorte inicial, **não um levantamento exaustivo de todas as regras, exceções, atos ou notas técnicas**.

Em 24/11/2026, o catálogo foi atualizado para `2026-11-24.1` com a referência do **IS na MP 1.399/2026**: art. 14, II (split como modalidade de extinção), e art. 19 (produção de efeitos prevista a partir de 02/02/2027). A publicação, de 04/11/2026, é distinta do início dos efeitos. A publicação oficial do texto no Senado entrou no monitoramento; o Planalto foi mantido como referência adicional, pois sua coleta estava indisponível na inclusão. Essa página de publicação original não acompanha integralmente a tramitação ou perda de eficácia da MP. A referência exige acompanhamento da tramitação e da regulamentação; mantém `executable: false`. A projeção de pagamento permanece limitada a CBS + IBS até implementação e validação próprias para o IS.

### O que atualiza automaticamente

Ao iniciar o servidor, e a cada **4 horas** enquanto ele estiver ativo, o coletor:

1. Consulta o commit da branch `main` de cada projeto RTC e lê o changelog **nesse mesmo commit**. Versão do changelog não prova a existência de release implantável nem corresponde necessariamente à instância instalada.
2. Coleta as páginas oficiais configuradas, normaliza o conteúdo e compara texto e links com a última cópia válida. PDF textual exige Poppler (`pdftotext` no PATH ou `PDFTOTEXT_PATH`); no Windows, detecta também a instalação padrão do Calibre. A extração de texto não comprova fidelidade de tabelas ou layout; o original permanece disponível. Não há OCR.
3. Descobre páginas de atos vinculadas aos dois índices RFB/CGIBS e acompanha essas páginas em um nível, com limite de **50 documentos descobertos**. Quando o próprio link redireciona para PDF textual, arquiva o original e extrai seu texto. Não percorre anexos ou links em profundidade. Páginas descobertas também aparecem no painel.
4. Salva as evidências e registra alterações ou novos atos para análise. Erros, barreiras de acesso e conteúdo vazio preservam a última referência válida e aparecem como falha.

A primeira coleta de uma fonte configurada cria sua linha de base. Um ato descoberto gera um registro de análise inicial. A troca do normalizador pode produzir eventos de ajuste do coletor, identificados separadamente de mudanças de conteúdo. A data de detecção não é a publicação nem a produção de efeitos da norma. A consulta interativa **Sistema Normas da Receita** está identificada como manual: não há conector de pesquisa homologado para ela.

Também é possível disparar uma coleta sem manter a interface aberta:

```powershell
.\iniciar.cmd --sync
# Com Node instalado:
npm run sync:rules
```

O comando retorna código 2 quando alguma fonte automática falha. Ele pode ser chamado por um agendador da infraestrutura. **Nenhuma tarefa do Windows ou automação externa é criada pelo projeto.** Para coleta contínua com o aplicativo fechado, um serviço ou agendador deve executar esse comando.

| Variável | Padrão | Efeito |
| --- | --- | --- |
| `MONITOR_ENABLED` | `true` | `false` desativa somente o ciclo automático do servidor. |
| `MONITOR_INTERVAL_HOURS` | `4` | Intervalo mínimo de 1 hora. |
| `PDFTOTEXT_PATH` | Detecção local | Caminho do executável Poppler para PDFs textuais. |

### Detecção, interpretação e aplicação

A ingestão de conteúdo é automática. **Interpretar um ato e transformá-lo em fórmula executável ainda exige implementação e validação fiscal.** Marcar uma alteração como analisada registra responsável, data e encaminhamento; não publica regra, não homologa vigência e não atualiza o JAR/banco RTC.

Uma implantação posterior deve testar versões candidatas do motor e da base, confirmar a vigência, publicar uma versão aprovada e permitir rollback. Não há download e execução automática de código remoto nesta versão. Alterar `config/rules.json` atualiza a referência exibida, mas não modifica as fórmulas do motor oficial.

Cada cálculo encaminhado à RTC arquiva um contexto com a versão do catálogo, hashes das fontes observadas, pendências e a resposta de `/versao` da instância instalada, quando disponível. A identidade é consultada **antes** do cálculo; não se assume que seja atomicamente vinculada à execução. Os headers de versão/aviso retornados pelo cálculo são guardados em um recibo separado. A memória exportada contém esse contexto. O catálogo informativo não é apresentado como regra aplicada pelo motor.

O fluxo de evolução e os dados para a futura conciliação estão em [docs/evolucao-tributaria.md](docs/evolucao-tributaria.md).

## Executar

Requer **Node.js 22 ou superior**.

```powershell
npm start
```

Abra **http://127.0.0.1:3000**. Não é necessário executar `npm install`.

No Windows, também é possível iniciar pelo terminal (ou abrir `iniciar.cmd`):

```powershell
.\iniciar.cmd
```

O iniciador prefere uma instalação normal de Node. Se ela não existir, pode usar o runtime Node 22+ incluído no VS Code instalado, somente para desenvolvimento local, sem abrir o editor. Para testes, use `.\iniciar.cmd --test`. Para outra porta, configure a variável `PORT` antes de iniciar. Encerre com `Ctrl+C`.

```powershell
npm test
```

Para desenvolvimento com reinício do servidor: `npm run dev`.

## Funcionalidades

- Siglas nos textos e campos da interface têm um indicador **i** com significado e explicação curta. Passe o mouse, toque, clique ou navegue com Tab e Enter/Espaço; Escape fecha a ajuda. O recurso também acompanha itens novos, memórias e referências carregadas depois. Campos editáveis, seletores, links e conteúdo bruto de arquivos mantêm seu comportamento original.

- Para serviços, a busca **Buscar serviço NBS** sugere códigos e descrições oficiais da NBS 2.0 do MDIC. Digite parte do código ou palavras da descrição, com ou sem acentos, e selecione uma opção para preencher os nove dígitos no item. São 920 códigos completos armazenados localmente; a busca funciona sem internet e sem conexão à RTC. O campo NBS também aceita digitação direta. A seleção não preenche CST, cClassTrib ou alíquotas. Para atualizar os dados oficiais, execute `npm run sync:nbs` com acesso à internet.

- Cadastro, edição, seleção e exclusão de empresas, com validação de CNPJ numérico ou alfanumérico e prevenção de duplicatas.
- Município por nome, filtrado pela UF, com preenchimento automático do código IBGE na operação e no cadastro. A lista oficial fica no projeto e funciona sem consulta externa durante o preenchimento; nomes completos também são reconhecidos sem acento. Para atualizar a lista, execute `npm run sync:municipalities` (requer internet).
- Persistência de empresas e operações no `localStorage` do navegador, com backup JSON e importação que preserva registros existentes.
- Operações com múltiplos itens, data, destino, NCM/NBS, CST e cClassTrib.
- Formulário próprio para Simples Nacional (CRT 1), atividade e alíquotas efetivas.
- Demonstração linear explicitamente identificada, com arredondamento por item em centavos.
- Conexão às duas APIs RTC, consultas oficiais de classificação/atividade, conferência dos estados de cada item e exportação da entrada e resposta completas.
- Projeção do split payment sobre o total pago informado, segregando CBS + IBS e mantendo IS fora da segregação.
- Histórico pesquisável e memória de cálculo em JSON.

### Memória explicada da operação

A calculadora apresenta os parâmetros atuais, pendências e detalhamento por item abaixo do formulário. No histórico, **Ver memória** abre a mesma apresentação com os dados arquivados; o JSON completo permanece disponível em uma seção expansível e na exportação existente.

- Na demonstração, cada item registra a base utilizada, CBS, IBS estadual/municipal (ou IBS efetivo do Simples), IS, alíquotas e fórmulas com arredondamento por parcela em centavos. Os novos registros preservam esse detalhamento junto dos totais.
- No modo RTC, a memória associa os itens por `nObj` e apresenta os valores, alíquotas, reduções e explicações que a instância efetivamente retornou. Campos ausentes são identificados como indisponíveis; não são recalculados nem rateados a partir dos totais. Os formatos de referência são os [exemplos do regime regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular/blob/main/docs/exemplos.md) e o [modelo de saída do Simples](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional/blob/main/src/main/java/br/gov/serpro/rtc/api/simplesnacional/model/output/TributosSimplesDomain.java). Contratos sem correspondência mantêm o JSON completo para conferência.
- A conferência sinaliza campos incompletos, erros por item, divergência entre a soma dos itens e os totais, dados de XML e limitações de auditoria. Quando arquivados, catálogo informativo, identidade consultada do motor e pendências das fontes também são exibidos. A identidade consultada antes da requisição não é prova de vinculação atômica ao cálculo.
- Registros antigos sem valores por item continuam legíveis pelos parâmetros e totais originais, com aviso de detalhamento indisponível, sem reprocessamento pelas regras atuais.

### Importar nota fiscal em PDF

Para DANFEs com quadro de impostos e tabela no layout reconhecido, a conferência também mostra os totais documentais de ICMS, ICMS-ST e IPI e verifica ICMS por item (base × alíquota, arredondado por item). Divergências entre itens e totais são sinalizadas. Essa análise acompanha a memória e o histórico após aplicar os dados. O reconhecimento é limitado ao layout textual, não valida a nota e não extrai automaticamente a base CBS/IBS. CST de ICMS não é transferido para CST de CBS/IBS. Valores destacados não são convertidos em retenção ou desconto do pagamento: a retenção continua com status não determinado até análise própria da operação e das partes.

Em **Preencher com nota fiscal**, selecione **Arquivo XML ou PDF**. Para PDF usado em simulação, selecione antes a sua empresa vendedora; ela não precisa ser a emitente da nota de referência. São aceitos arquivos de até 5 MB, 30 páginas e 300 mil caracteres extraídos. O servidor local extrai texto com `pdftotext`, pelo mesmo caminho configurável `PDFTOTEXT_PATH` do coletor. Também detecta o executável do Calibre no caminho padrão do Windows. Sem esses leitores, instale Poppler e configure `PDFTOTEXT_PATH` para o executável `pdftotext`.

A conferência mostra o texto extraído, sugere chave NF-e/NFC-e e data quando reconhecidas e permite escolher NF-e, NFC-e ou NFS-e. A finalidade padrão é simular uma venda futura: escolha a data prevista e confirme a empresa vendedora. A emissão da nota de origem é arquivada separadamente. Nos layouts DANFE reconhecidos, descrição e NCM são sugeridos por item; revise-os e complete os itens não reconhecidos. Bases, NCM/NBS, CST e cClassTrib podem ficar pendentes para completar na operação. Bases e enquadramento CBS/IBS não são inferidos do quadro ICMS; em outros layouts os itens continuam exigindo preenchimento manual. Total documental, valores de produtos e ICMS não viram base CBS/IBS; alíquotas e recebimento ficam vazios e split desativado. Havendo IS, configure-o manualmente na operação. Para NFS-e no Simples, permanece a limitação do contrato RTC descrita abaixo.

Cancelar a conferência preserva a operação atual. Ao aplicar, os campos conferidos substituem os itens da operação. Na simulação futura, o destino é esvaziado para preenchimento do novo cliente. A memória lista destino, bases, classificação, alíquotas e recebimento que estiverem pendentes. Nome do arquivo, SHA-256, momento da leitura e da conferência, empresa selecionada e itens informados acompanham a operação, seu histórico e backup. Em importação histórica, a duplicidade considera o hash ou uma chave compartilhada com XML; PDFs distintos sem chave não podem ser identificados como a mesma nota automaticamente.

O processamento ocorre no servidor local, sem serviço externo de extração. O arquivo temporário é removido após a leitura; PDF original e texto integral não ficam no histórico. Preserve o original separadamente. PDFs com senha, inválidos ou sem texto extraível geram erro e não substituem o formulário. **OCR não foi implementado**: PDFs digitalizados precisam passar por OCR ou ser substituídos pelo XML original. A leitura não valida autorização fiscal, assinatura ou pagamento.

### Importar XML de NF-e/NFC-e

Na **Calculadora de tributos**, use **Preencher com nota fiscal** para selecionar um XML UTF-8 de NF-e (55) ou NFC-e (65), versão 4.00, com raiz `NFe` ou `nfeProc`. Nesta etapa são aceitas notas de saída com finalidade normal, CRT 1 ou 3, um arquivo por vez, até 5 MB e 50 itens. NFS-e, lotes, eventos, entradas e devoluções exigem adaptadores próprios.

A conferência apresenta emitente, destinatário, chave, emissão e itens antes de substituir o formulário. Ao confirmar, a ferramenta seleciona o emitente pelo CNPJ ou o cadastra com os dados do XML. Divergência entre o regime cadastrado e o CRT bloqueia a aplicação. Cancelar a conferência preserva o formulário.

- Importa NCM, CST e cClassTrib **do grupo IBS/CBS**, quando presentes. A base vem somente de `det/imposto/IBSCBS/gIBSCBS/vBC`. Valor do produto e bases de ICMS, PIS ou Cofins não são convertidos em base IBS/CBS. Referência estrutural: [árvore XSD da NF-e disponibilizada pela SEF/MG](https://portalsped.fazenda.mg.gov.br/spedmg/nfe/download/EstruturaNFe.html).
- Campos fiscais ausentes ficam vazios. Alíquotas, atividade do Simples e recebimento precisam ser informados. O total documental é exibido para conferência; não comprova pagamento. O split começa desativado após a importação.
- A emissão é sugerida como data do fato gerador. Confira a data e o destino, especialmente em operações sem endereço do destinatário. Quantidade, unidade e valores originais ficam disponíveis na conferência e na memória; o contrato de cálculo continua com as limitações descritas abaixo.
- Havendo IS no XML, sua inclusão é marcada, os campos próprios ficam pendentes e a base do formulário é esvaziada: a base IBS/CBS não substitui automaticamente a base do IS. Confirme o suporte do cenário antes de calcular.
- A chave, o hash SHA-256 do arquivo, o nome do arquivo, os dados extraídos e a correspondência entre itens acompanham a operação salva, o backup e a memória exportada. **O XML original não é armazenado**; preserve-o separadamente. Desvincular a nota mantém os valores do formulário e remove sua associação documental.
- Chaves já presentes no histórico não podem ser importadas ou salvas novamente. Nesta etapa há uma operação salva por chave; o versionamento de cenários da mesma nota permanece uma evolução futura.

A leitura ocorre no navegador. Não valida assinatura digital, schema XSD nem situação atual da nota na SEFAZ. Um protocolo presente precisa corresponder à chave e informar status 100 ou 150; sua ausência é avisada, e documentos de homologação são identificados. DTD, entidades declaradas, XML malformado e estruturas incompatíveis são rejeitados. No modo API, os campos da operação continuam sendo enviados à RTC configurada para calcular.

## Conectar os motores oficiais

Os repositórios são implementações das APIs, não endereços públicos de cálculo. Instale e execute os serviços conforme os READMEs oficiais:

- [Regime regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular)
- [Simples Nacional](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional)

Os READMEs consultados em 23/11/2026 indicam Java 25 e geração prévia do banco via Flyway. O projeto do Simples utiliza os scripts de banco do regime regular. Consulte os requisitos da versão efetivamente instalada.

O servidor deste projeto usa estes padrões:

| Variável | Padrão |
| --- | --- |
| `PORT` | `3000` |
| `RTC_REGULAR_URL` | `http://127.0.0.1:8080/api` |
| `RTC_SIMPLES_URL` | `http://127.0.0.1:8082/api` |

Para alterar, configure antes de iniciar:

```powershell
$env:RTC_REGULAR_URL = 'http://127.0.0.1:8080/api'
$env:RTC_SIMPLES_URL = 'http://127.0.0.1:8082/api'
npm start
```

Na interface, abra **Integrações**, verifique a conexão e selecione **API RTC** na calculadora. A verificação consulta `/versao`; ela não garante que toda operação seja suportada. Não há fallback para demonstração quando a API falha. As rotas de proxy são limitadas e os endereços são configurados no servidor.

### Contratos usados

- Regular: `POST /api/calculadora/observabilidade/regime-geral`.
- Simples: `POST /api/calculadora/observabilidade/simples-nacional` (contrato clássico por item, versão 2.0.0; mantido no upstream, mas marcado como obsoleto em favor do fluxo não assistido).
- Consulta regular: classificação tributária por código e data.
- Consulta Simples: atividades por classificação, documento e data.

No regular, a entrada omite `aliquotasNominais` antes de 2027. A partir de 2027, envia as alíquotas preenchidas e identifica o cálculo como simulado quando a RTC assim o retorna. As taxas ilustrativas do modo demonstração não são usadas como referência legal.

O formulário recebe **bases já apuradas**. Não deriva a base fiscal a partir de preço bruto, frete, tributos legados ou descontos. No regular com IS, contempla o caso simplificado ad valorem, por item, com base de IS informada; o motor deriva CBS/IBS. No Simples, o valor de IS é informado já calculado. Casos específicos, alíquotas específicas por unidade, compras governamentais, créditos, diferimentos, suspensões e outros enquadramentos exigem expansão do formulário.

O horário de fato gerador do contrato regular usa 12h no deslocamento UTC−03 para a data escolhida. A interface coleta a data, não o horário exato de emissão. Se a operação exigir horário e fuso específicos, amplie esse campo antes do uso operacional.

## Limites desta versão

- Os dados ficam **somente no navegador**, sem autenticação, sincronização entre dispositivos ou banco de empresas no servidor. A limpeza dos dados do navegador apaga os cadastros; exporte backups.
- Não há consulta cadastral automática do CNPJ; a validação é sintática e dos dígitos verificadores.
- A demonstração não executa legislação nem apura DAS. O escopo do formulário Simples é CRT 1, com NF-e/NFC-e no fluxo oficial; MEI, excesso de sublimite e regimes híbridos não são contemplados.
- O split é uma **projeção**, sem integração com PSP ou com a Plataforma Pública do Split Payment. Não considera créditos, compensações ou débitos já extintos, não retém valores e não recolhe tributos. Aplicabilidade no Simples depende do enquadramento.
- O monitor detecta alterações nas fontes cobertas, mas não converte texto normativo em fórmulas nem atualiza automaticamente o código/banco RTC. As consultas de cálculo usam a versão da instância conectada. É necessário manter e validar as versões do motor e da base fiscal.
- O servidor escuta apenas em `127.0.0.1`. Uma implantação multiusuário requer autenticação, banco persistente, segregação por empresa e HTTPS.
- Fontes Google são opcionais: sem internet a interface utiliza fontes do sistema.

## Estrutura

```text
public/index.html    Interface
public/styles.css    Estilos responsivos
public/app.js        Cadastros, operações, histórico e integração
public/domain.mjs    Adaptação dos contratos e aritmética demonstrativa
public/nfe-import.mjs Leitura e conferência de NF-e/NFC-e em XML
public/calculation-memory.mjs Memória legível, valores por item e pendências
public/monitor.js    Painel de fontes, referências, evidências e análise
lib/governance.mjs   Coleta, descoberta de atos, histórico e rastreabilidade
config/             Fontes e catálogo inicial de referências
scripts/            Coleta independente para agendadores da infraestrutura
server.mjs           Servidor HTTP e proxy RTC com rotas limitadas
tests/               Verificações de cálculos, contratos e proxy
```

## Fontes

Consultadas em 23/11/2026:

- [Documentação e exemplos do regime regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular/blob/main/docs/exemplos.md).
- [Contrato de entrada Simples](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional/blob/main/src/main/java/br/gov/serpro/rtc/api/simplesnacional/model/input/OperacaoSimplesInput.java).
- [Contrato dos itens Simples](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional/blob/main/src/main/java/br/gov/serpro/rtc/api/simplesnacional/model/input/ItemSimplesInput.java).
- [Documentação da Plataforma Pública do Split Payment](https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/junho/receita-federal-e-comite-gestor-do-ibs-publicam-documentacao-tecnica-da-plataforma-publica-do-split-payment).
- [LC 214/2025 atualizada](https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.html).
