/**
 * Parâmetros de configuração do pipeline de visão computacional.
 * Centralizados aqui para facilitar a calibração sem caçar números
 * mágicos espalhados pelo código.
 */

/** Cores-alvo (RGB) dos marcadores que podem ser colados nos cantos do gabarito. */
export const CORES_MARCADOR = {
  magenta: { r: 220, g: 30, b: 150 },
  ciano: { r: 40, g: 190, b: 220 },
  laranja: { r: 240, g: 130, b: 20 },
};

export const PARAMS = {
  /** Largura máxima da imagem de trabalho (px). Imagens maiores são reduzidas. */
  maxLarguraTrabalho: 720,
  /** Distância RGB máxima para um pixel ser considerado "do marcador". */
  toleranciaMarcadorRGB: 70,
  /** Distância RGB para remover a cor do marcador da contagem de grãos. */
  toleranciaExcluirCorRGB: 90,
  /** Faixa de borda (fração da menor dimensão) ignorada no recorte do gabarito. */
  margemRecorteFrac: 0.04,
  /** Fator que separa grãos encostados: n = round(area / (mediana * fator)). */
  fatorSeparacaoGrao: 1.35,
  /** Área máxima de um blob como fração do total de pixels (descarta manchas grandes). */
  areaMaxFrac: 0.08,
  /**
   * Em fundo claro, o limiar não passa de (fundo × fator). Mantém só o que é
   * bem escuro (semente) e ignora texto/tabela/sombra impressos (cinza), que
   * de outro modo "colam" tudo num blob só. Menor = mais exigente (mais escuro).
   */
  fatorEscuridao: 0.5,
  /** Filtro de forma — descarta linhas/traços: razão máx. do bounding box. */
  aspectoMax: 3.2,
  /** Filtro de forma — descarta contornos vazados: preenchimento mín. (área/bbox). */
  extentMin: 0.4,
  /** Resolução do recorte retificado: px por maior lado físico do gabarito. */
  resolucaoRecorte: 600,
};
