# Alterações tributárias pesquisadas em 11/12/2026

O catálogo `2026-12-11.1` acrescenta quatro referências de CIDE e PIS/Cofins. Os novos registros foram conferidos em fontes oficiais. As referências anteriores mantêm suas datas individuais de pesquisa; esta revisão não revalida integralmente o catálogo de 30/11.

| Tema | Situação conferida | Tratamento no projeto |
| --- | --- | --- |
| CIDE-Digital — PL 6.155/2026 | Aprovado com alterações pelo Senado em 10/12 e devolvido à Câmara. Proposta de alíquota de 5% para grandes plataformas digitais. | Registro como proposta, sem vigência confirmada e sem cobrança. Não significa tributação de toda empresa de tecnologia ou de pagamentos. |
| CIDE-Combustíveis — gasolina | Decreto 13.200/2026 prorroga a alíquota específica zero até 31/12/2026, no intervalo material iniciado em 10/10/2026. | Referência com início e fim de efeitos. Não substitui a base CBS/IBS por uma taxa percentual de CIDE. |
| PIS/Cofins — gasolina e suas correntes | Coeficiente de redução de um inteiro até 31/12/2026, exceto gasolina de aviação, para as alíquotas alcançadas pelo dispositivo. | Registro próprio, sem transformar coeficiente em alíquota de 1%. |
| PIS/Cofins — etanol hidratado combustível | Coeficiente de redução de um inteiro até 31/12/2026 para as alíquotas do art. 5º, § 4º, da Lei 9.718/1998. | Registro separado; não estende automaticamente o tratamento ao etanol anidro. |

## Fontes consultadas

- [Tramitação do PL 6.155/2026 na Câmara](https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?fichaAmigavel=nao&idProposicao=2662639) e [comunicado oficial de retorno à Câmara](https://www.camara.leg.br/noticias/1328496-projeto-do-ajuste-fiscal-que-taxa-big-techs-e-aumenta-tributo-de-bancos-volta-a-camara), de 10/12/2026. A proposta continua sujeita a nova apreciação e eventual sanção, publicação, anterioridade e regulamentação. Não há data de cobrança confirmada neste catálogo.
- [Decreto 13.200/2026, texto integral](https://planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/d13200.htm), arts. 1º, 2º, 4º e 5º, e [registro oficial da publicação no Senado](https://legis.senado.leg.br/norma/44602572). Assinado em 09/12, publicado e em vigor em 10/12/2026. O começo do intervalo material em 10/10 não é a data de publicação deste decreto; as reduções já tinham previsão em atos anteriores.
- [Lei 10.336/2001 consolidada](https://www2.camara.leg.br/legin/fed/lei/2001/lei-10336-19-dezembro-2001-428889-normaatualizada-pl.html), para incidência, contribuintes e natureza específica da CIDE-Combustíveis.

## Comportamento implementado

O painel permite filtrar os registros por tributo e regime, mostra as datas individuais de conferência e publicação e distingue propostas dos períodos de efeitos de normas publicadas. A API e a interface compartilham a classificação temporal. Uma proposta permanece identificada como tal mesmo quando o usuário escolhe uma data futura. A validação rejeita propostas com datas de vigência ou efeitos confirmados.

As quatro fontes foram incluídas no monitor automático. Uma mudança de tramitação gera evidência para análise, sem ativar cobrança. Falhas de coleta preservam a última cópia válida conforme o comportamento existente. O rótulo de coleta válida comprova obtenção de conteúdo, não homologação jurídica.

## Limites da aplicação

Estas inclusões são referências informativas (`executable: false`). A integração RTC existente recebe CBS, IBS e IS; não possui contrato de apuração de CIDE ou PIS/Cofins. Nenhum desses valores é acrescentado aos totais ou ao split payment. Para executar CIDE-Combustíveis será necessário coletar produto, quantidade/unidade, operação, sujeito passivo e tratamentos próprios. CIDE-Digital depende primeiro do texto legal final e dos critérios de incidência. A classificação nos dois regimes permite acompanhamento e não presume incidência universal ou mudança no DAS.

Fora do intervalo encerrado em 31/12/2026, a referência aparece como fora do período. Nenhuma taxa sucessora ou prorrogação é presumida. CIDE sobre remessas ao exterior é outra contribuição e não foi alterada por estas regras. A pesquisa cobre este recorte federal; não constitui levantamento de todas as mudanças estaduais, municipais ou de outros tributos.
