/**
 * Serviço de detecção de grãos: orquestra o pipeline de visão
 * computacional sobre um ImageData. Puro (sem DOM).
 */
import {
  toGrayscale,
  otsuThreshold,
  binarize,
  abertura,
  estimarFundoClaro,
  indiceCorGrao,
} from '../core/image-processing.js';
import { connectedComponents, centroidesDeBlobs, elongacao } from '../core/blob-detection.js';
import { PARAMS } from '../config/deteccao.js';

/**
 * Converte o valor do slider (1-100) em limites de área aceitáveis para um grão.
 * Slider baixo = aceita grãos menores (mais sensível); alto = só grãos maiores.
 */
export function fatoresSensibilidade(w, h, sliderVal) {
  const s = Number(sliderVal) || 40;
  const totalPx = w * h;
  const minFrac = 0.00003 + (s / 100) * 0.0004;
  return {
    areaMin: Math.max(6, totalPx * minFrac),
    areaMax: totalPx * PARAMS.areaMaxFrac,
  };
}

/**
 * Detecta grãos num ImageData.
 * @param {ImageData} imgData
 * @param {Object} opts
 * @param {boolean} opts.invert      grãos claros sobre fundo escuro
 * @param {number}  opts.sliderVal   sensibilidade (1-100)
 * @param {{r,g,b}} [opts.corExcluir] cor a remover (marcadores)
 * @param {boolean} [opts.recorte]   imagem é o interior do gabarito (ignora borda/sombra)
 * @returns {{pontos: Array<{x,y}>, w: number, h: number}}
 */
export function detectarEmImagem(imgData, opts = {}) {
  const { invert = false, sliderVal = 40, corExcluir = null, recorte = false } = opts;
  const w = imgData.width;
  const h = imgData.height;
  const data = imgData.data;

  // Em fundo escuro (solo/palhada), separar por LUMINÂNCIA ou por "verdor"
  // absoluto (brilho/verde isolados) falha: torrões e sombras da terra
  // variam tanto quanto o próprio grão, e chegam a parecer esverdeados o
  // bastante pra colar tudo. Usamos o MATIZ (cor pura, sem brilho) com um
  // mínimo de saturação como mapa de "escuridão" ali — bem mais estável.
  let bin;
  if (invert) {
    // indiceCorGrao já zera tudo que não é "cor de grão" (matiz/saturação
    // fora da faixa) — qualquer pixel não-zero que sobrou já é candidato.
    // Não usar Otsu aqui: a massa de fundo é quase toda zero, um caso
    // degenerado em que o Otsu escolhe limiar 0 e vira "tudo é grão".
    const idx = indiceCorGrao(data, w, h, PARAMS);
    bin = binarize(idx, w, h, 1, true);
  } else {
    const gray = toGrayscale(data, w, h);
    const otsu = otsuThreshold(gray);
    // Em fundo claro, limita o limiar a (fundo × fator) para pegar só o que é
    // bem escuro (semente) e ignorar texto/sombra impressos que vazam no papel.
    const bg = estimarFundoClaro(gray);
    const thr = Math.min(otsu, Math.round(bg * PARAMS.fatorEscuridao));
    bin = binarize(gray, w, h, thr, false);
  }

  // Remove pixels da cor dos marcadores para não contá-los como grãos
  if (corExcluir) {
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const d = Math.hypot(
        data[i] - corExcluir.r,
        data[i + 1] - corExcluir.g,
        data[i + 2] - corExcluir.b,
      );
      if (d < PARAMS.toleranciaExcluirCorRGB) bin[p] = 0;
    }
  }

  // No recorte do gabarito: descarta pixels inválidos (fora do papel) e uma
  // faixa de borda, para a sombra/contorno do papel não virar "grão".
  let margem = 0;
  if (recorte) {
    margem = Math.max(3, Math.round(Math.min(w, h) * PARAMS.margemRecorteFrac));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        const invalido = data[p * 4 + 3] < 128;
        const naBorda = x < margem || x >= w - margem || y < margem || y >= h - margem;
        if (invalido || naBorda) bin[p] = 0;
      }
    }
  }

  bin = abertura(bin, w, h);

  let blobs = connectedComponents(bin, w, h);
  const { areaMin, areaMax } = fatoresSensibilidade(w, h, sliderVal);
  blobs = blobs.filter((b) => b.area >= areaMin && b.area <= areaMax);

  // Filtro de forma: grão é compacto e arredondado. Descarta linhas/traços
  // (razão de aspecto alta) e contornos vazados (baixo preenchimento) — ex.:
  // vinco do papel, borda, retângulo desenhado a caneta. `elongacao` cobre o
  // caso que a razão de aspecto da caixa não pega: um caule/graveto torto na
  // DIAGONAL cabe numa caixa quase quadrada mesmo sendo um traço bem fino.
  blobs = blobs.filter((b) => {
    const bw = b.maxX - b.minX + 1;
    const bh = b.maxY - b.minY + 1;
    const aspecto = Math.max(bw, bh) / Math.min(bw, bh);
    const extent = b.area / (bw * bh);
    return (
      aspecto <= PARAMS.aspectoMax &&
      extent >= PARAMS.extentMin &&
      elongacao(b) <= PARAMS.elongacaoMax
    );
  });

  // Descarta blobs que encostam na faixa útil (contorno/sombra residual do papel)
  if (recorte) {
    blobs = blobs.filter(
      (b) =>
        b.minX > margem &&
        b.minY > margem &&
        b.maxX < w - 1 - margem &&
        b.maxY < h - 1 - margem,
    );
  }

  const pontos = centroidesDeBlobs(blobs, PARAMS.fatorSeparacaoGrao);
  return { pontos, w, h };
}
