/**
 * Cálculos agronômicos de perda. Funções puras (sem DOM).
 *
 * Fórmula base de perda por amostra:
 *   kg/ha = (grãos × PMS) / (área_m² × 100)
 * Equivalente a: massa_dos_grãos (kg) escalada de m² para hectare.
 */

/** Dimensões do gabarito (cm) a partir do valor do <select> + inputs custom. */
export function getDimensoesCm(gabarito, larguraCm, comprimentoCm) {
  switch (gabarito) {
    case '15x10':
      return { largCm: 15, compCm: 10 };
    case '20x20':
      return { largCm: 20, compCm: 20 };
    case '50x50':
      return { largCm: 50, compCm: 50 };
    default:
      return {
        largCm: Number(larguraCm) || 15,
        compCm: Number(comprimentoCm) || 10,
      };
  }
}

/** Área em m² a partir das dimensões em cm. */
export function areaM2DeDimensoes({ largCm, compCm }) {
  return (largCm / 100) * (compCm / 100);
}

/** Resultado de uma amostra individual. */
export function calcularAmostra({ graos, pms, prod, areaM2 }) {
  const kgHa = areaM2 > 0 ? (graos * pms) / (areaM2 * 100) : 0;
  const sacas = kgHa / 60;
  const perc = prod > 0 ? (kgHa / prod) * 100 : 0;
  return { kgHa, sacas, perc };
}

/** Agrega várias amostras num resultado médio por hectare. */
export function calcularTalhao(amostras, prodAtual) {
  let somaArea = 0;
  let somaGraos = 0;
  let somaMassaG = 0;
  amostras.forEach((a) => {
    somaArea += a.area;
    somaGraos += a.graos;
    somaMassaG += (a.graos * a.pms) / 1000;
  });
  const medKg = somaArea > 0 ? (somaMassaG * (10000 / somaArea)) / 1000 : 0;
  const medSc = medKg / 60;
  const prod = Number(prodAtual) || 1500;
  const medP = (medKg / prod) * 100;
  return { somaArea, somaGraos, somaMassaG, medKg, medSc, medP };
}
