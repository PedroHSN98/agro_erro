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
  /**
   * Filtro de forma — descarta traços/caules finos mesmo na diagonal: razão
   * máx. entre os dois eixos principais do blob (ver `elongacao()` em
   * blob-detection.js). Calibrado com fotos reais: um grão isolado fica até
   * ~1,65, um par de grãos encostados chega a ~3,5 (ainda é grão — não
   * descarta); um caule fino já passa de 7.
   */
  elongacaoMax: 5,
  /** Resolução do recorte retificado: px por maior lado físico do gabarito. */
  resolucaoRecorte: 600,
  /**
   * Modo "solo/palhada": faixa de matiz (0-360°) aceita como grão.
   * Calibrado com fotos reais (feijão-mungo verde): o grão fica entre 42°
   * e 60° (verde-amarelado). Mato/broto (folha "de verdade", clorofila
   * pura) fica em 65°-71° — mais puro/mais verde que o grão — por isso o
   * limite superior aqui fica abaixo disso, com uma margem de segurança.
   * Separar por matiz, e não por brilho, é o que funciona no solo: terra e
   * sombra variam de brilho tanto quanto o próprio grão, mas raramente têm
   * essa matiz.
   */
  matizMinGrao: 40,
  matizMaxGrao: 63,
  /**
   * Modo "solo": saturação mínima (0-1) — descarta solo/sombra desbotados
   * (cinza) e manchas de solo meio opacas que caem na faixa de matiz do grão
   * só de raspão. Calibrado com fotos reais: o grão verde fica em 0,45-0,96;
   * falsos positivos de solo ficam abaixo de 0,35.
   */
  saturacaoMinGrao: 0.38,
};
