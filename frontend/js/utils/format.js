/** Utilitários de formatação numérica no padrão pt-BR. */

/** Número com N casas decimais e vírgula decimal. */
export function num(valor, casas = 2) {
  return (Number(valor) || 0).toFixed(casas).replace('.', ',');
}

/** Área em m² com 3 casas. */
export function area(valor) {
  return `${num(valor, 3)} m²`;
}

/** Percentual com 2 casas. */
export function pct(valor) {
  return `${num(valor, 2)}%`;
}
