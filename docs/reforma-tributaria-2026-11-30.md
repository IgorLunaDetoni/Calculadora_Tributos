# Reforma tributária e alterações na calculadora Nexxera

Revisão em 30/11/2026. Escopo: reforma tributária brasileira do consumo, com foco em CBS, IBS, IS e Simples Nacional, compatível com as operações já atendidas pelo projeto.

O aplicativo recebeu correções de período e regime e novas referências. A apuração fiscal completa permanece no motor RTC e nos sistemas próprios de declaração. Esta revisão não representa homologação de todas as normas, tabelas, produtos ou regimes especiais.

## Alterações legais e efeitos

| Tema | Tratamento conferido | Efeito no aplicativo |
| --- | --- | --- |
| CBS e IBS em 2026 | Referências gerais: CBS 0,9%, IBS estadual 0,1%, com reduções e exceções. | Preenchimento de referências do cenário regular por data. |
| Simples em 2026 | As alíquotas de teste não se aplicam às operações dos optantes. | Demonstração exclui CBS/IBS de teste; envio ao fluxo RTC Simples é bloqueado nesse período. Zero nesse resumo não significa DAS zerado. |
| Recolhimento em 2026 | Dispensa depende do cumprimento das obrigações acessórias. | Orientação contextual; não presume dispensa nem transforma destaque em saldo a pagar. |
| Regularização de obrigações | LC 227 acrescentou prazo de 60 dias da intimação nas hipóteses dos §§ 3º e 4º do art. 348. | Referência informativa no catálogo. |
| IBS em 2027 e 2028 | Referências gerais: 0,05% estadual e 0,05% municipal. | Novos percentuais sugeridos nesses anos, sujeitos ao enquadramento. |
| CBS em 2027 e 2028 | Alíquota fixada com redução de 0,1 ponto percentual, ressalvados os tratamentos legais. | Campo sem valor presumido; informar a nominal aplicável ao cenário já ajustada. O app não subtrai novamente a redução. |

Fundamento: [LC 214 consolidada, arts. 343 a 348](https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.html) e [LC 227/2026](https://legis.senado.leg.br/norma/42042119/publicacao/42256084).

### Simples Nacional e Resolução CGSN 196

A orientação da Receita publicada em 24/11/2026 informa adaptações das tabelas e declarações para CBS/IBS, com efeitos relacionados a esses tributos a partir de 01/01/2027. Também trata do reconhecimento da receita pelo faturamento/documento fiscal e da identificação específica das receitas de contratos com órgãos públicos.

Para quem utilizou regime de caixa em 2026, valores de operações realizadas até 31/12/2026 ainda não recebidos entram na apuração de dezembro/2026. Seu recebimento posterior não gera nova tributação. A DEFIS do ano-calendário 2026 deve ser entregue até 31/03/2027 pelo PGDAS-D 2018.

Aplicação: avisos por regime e período, catálogo com obrigações e fontes e remoção das alíquotas efetivas fictícias previamente preenchidas. O usuário informa as efetivas apuradas. Fechamento de recebíveis, transmissão de declarações e cálculo do DAS exigem dados e sistemas que este formulário de operações não possui.

Fonte: [orientação oficial da RFB sobre a Resolução 196](https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/novembro/comite-gestor-do-simples-nacional-publica-novas-regras-para-o-simples-nacional-e-para-a-transicao-da-reforma-tributaria). O [texto integral no DOU](https://www.in.gov.br/web/dou/-/resolucao-cgsn-n-196-de-16-de-novembro-de-2026-745832719), vinculado pela Receita, retornou HTTP 502 nesta pesquisa. As novas tabelas não foram reproduzidas nem tratadas como validadas; o DOU foi incluído no monitor para acompanhamento.

### Imposto Seletivo e split payment

A MP 1.399, de 04/11/2026, estabelece alíquotas e normas para 2027, com fatores de conversão, ajustes e condições setoriais. O art. 14 prevê split como modalidade de extinção de débitos; o art. 19 prevê efeitos a partir de 02/02/2027. Publicação e produção de efeitos são datas distintas.

O formulário impede inclusão do IS antes dessa data. Depois dela, mantém apenas o cenário simplificado com alíquota ad valorem informada ou valor já apurado no Simples. Não deriva automaticamente taxas por NCM, TIPI ou anexos, nem contempla alíquotas específicas por unidade. A projeção de split continua limitada a CBS/IBS. A existência da previsão legal não confirma disponibilidade operacional. Conversão, alteração ou perda de eficácia da MP exigem nova avaliação antes do uso no período.

Fonte: [texto da MP 1.399 no Senado](https://legis.senado.leg.br/norma/44331919/publicacao/44333087). A regra de split já constava do catálogo anterior; nesta revisão foi acrescentado o controle de data no formulário.

### Transição operacional

A Receita comunicou atualização do PGDAS-D em novembro. O comunicado da Fazenda de 11/11, atualizado em 26/11, também apresenta iniciativas de conformidade e propostas relativas a crédito vinculado ao pagamento e split. Anúncios ou propostas não foram convertidos em fórmulas, vencimentos ou dispensas gerais.

Fontes: [atualização do PGDAS-D](https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/novembro/pgdas-d-e-atualizado-para-atender-a-reforma-tributaria-a-partir-de-novembro-de-2026) e [próximos passos anunciados pela Fazenda](https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/novembro/receita-federal-e-orgaos-parceiros-detalham-proximos-passos-da-reforma-tributaria).

## Implementação e rastreabilidade

- Catálogo atualizado para `2026-11-30.1`, com fontes RFB, DOU e LC 227. As referências continuam informativas (`executable: false`).
- Alterar a data redefine as referências regulares, evitando transportar percentuais de 2026 para 2027. A partir de 2029, todas as alíquotas regulares precisam ser informadas.
- Novos cálculos anteriores a 2026 são recusados. A validação de backups permanece separada da política de novos cálculos, preservando consulta ao histórico.
- Memórias novas incluem data da revisão e orientação correspondente ao período/regime, além do contexto RTC já existente. Históricos antigos não são recalculados.
- O relatório pode ser aberto pela página Reforma tributária do app.

## Cobertura e validação

As verificações automatizadas cobrem fronteiras de data, exclusão de CBS/IBS de teste no Simples, referências de 2027–2028, IS antes e depois de 02/02/2027, contratos RTC e entrega do relatório pelo servidor.

As instâncias Java e suas bases RTC não foram instaladas ou atualizadas por esta alteração. A integração deve ser validada com as versões efetivamente conectadas antes de uso operacional. Mantêm-se fora do formulário: Simples híbrido, MEI, apuração mensal, conciliação de recebíveis, créditos, regimes especiais, transmissão fiscal e recolhimento. Mudanças específicas dessas áreas exigem expansão própria e validação das respectivas normas.
