/**
 * Estado compartilhado da aplicação (mutável, de módulo único).
 * Mantido simples de propósito — o app roda inteiro no cliente.
 */
export const estado = {
  /** Imagem carregada no canvas (HTMLImageElement) ou null. */
  imagemAtual: null,
  /** Pontos marcados {x,y} em coordenadas do canvas. */
  pontos: [],
  /** Amostras acumuladas do talhão: {area, graos, pms, prod}. */
  amostrasTalhao: [],
  /** Área demarcada manualmente (ROI) em coords do canvas: {x,y,w,h} ou null. */
  roi: null,
};
