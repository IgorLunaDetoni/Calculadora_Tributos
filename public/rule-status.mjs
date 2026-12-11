// Publication, legislative progress and the period of effects are distinct.
export function ruleTemporalStatus(rule, date) {
  if (rule.legislativeStatus === 'proposal') return 'proposal';
  if (!rule.validFrom) return 'conditional';
  if (date && date < rule.validFrom) return 'future';
  if (date && rule.validTo && date > rule.validTo) return 'expired';
  return 'within-dates';
}

export function ruleStatusLabel(rule, date) {
  return {
    proposal: 'Proposta em tramitação · sem cobrança',
    conditional: 'Condição a confirmar',
    future: 'Período futuro',
    expired: 'Fora do período',
    'within-dates': 'Dentro do período · conferir condições'
  }[ruleTemporalStatus(rule, date)];
}
