/**
 * Operações de processamento de imagem de baixo nível.
 * Funções puras (sem DOM) — fáceis de testar isoladamente.
 */

/** Luminância perceptual (0-255) a partir de RGB. */
export function lum(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/** Converte os bytes RGBA de um ImageData em um mapa de luminância (Uint8). */
export function toGrayscale(data, w, h) {
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    gray[p] = lum(data[i], data[i + 1], data[i + 2]);
  }
  return gray;
}

/**
 * Limiar de Otsu: encontra o valor que melhor separa dois grupos de
 * intensidade (grão x fundo) maximizando a variância entre classes.
 */
export function otsuThreshold(gray) {
  const hist = new Array(256).fill(0);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  const total = gray.length;
  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * hist[t];
  let sumB = 0;
  let wB = 0;
  let maxVar = 0;
  let threshold = 127;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > maxVar) {
      maxVar = between;
      threshold = t;
    }
  }
  return threshold;
}

/**
 * Estima a luminância do fundo claro (folha) como o tom mais frequente
 * na metade clara do histograma. Usado para limitar o limiar e não
 * confundir texto/sombra impressos (cinza) com grãos (quase pretos).
 */
export function estimarFundoClaro(gray) {
  const hist = new Array(256).fill(0);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  let bg = 200;
  let mx = 0;
  for (let t = 128; t < 256; t++) {
    if (hist[t] > mx) {
      mx = hist[t];
      bg = t;
    }
  }
  return bg;
}

/** Matiz (0-360°) e saturação (0-1) HSV de um pixel RGB. */
function hueSat(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const diff = max - min;
  if (diff === 0 || max === 0) return { hue: 0, sat: 0 };
  let hue;
  if (max === r) hue = 60 * (((g - b) / diff) % 6);
  else if (max === g) hue = 60 * ((b - r) / diff + 2);
  else hue = 60 * ((r - g) / diff + 4);
  if (hue < 0) hue += 360;
  return { hue, sat: diff / max };
}

/**
 * Mapa "é cor de grão?" (0 ou saturação×255) para o modo solo/palhada.
 * Separar por LUMINÂNCIA ou por excesso de verde (brilho/verdor absolutos)
 * falha: torrões e sombras da terra variam tanto quanto o próprio grão, e
 * chegam a "parecer" meio esverdeados o bastante para colar tudo num blobão.
 * O MATIZ, porém, é estável: solo (marrom/avermelhado) fica bem longe do
 * matiz verde-amarelado do grão, mesmo com brilho ou leve verdor parecidos —
 * e exigir saturação mínima descarta pixels desbotados (cinza/sombra), cujo
 * matiz é ruído. Pixels fora da faixa viram 0 (não-grão).
 */
export function indiceCorGrao(data, w, h, params) {
  const { matizMinGrao, matizMaxGrao, saturacaoMinGrao } = params;
  const idx = new Uint8ClampedArray(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const { hue, sat } = hueSat(data[i], data[i + 1], data[i + 2]);
    if (sat < saturacaoMinGrao) continue;
    if (hue < matizMinGrao || hue > matizMaxGrao) continue;
    idx[p] = Math.round(sat * 255);
  }
  return idx;
}

/**
 * Binariza o mapa de luminância. foreground (1) = grão.
 * invert=true quando os grãos são CLAROS sobre fundo escuro (solo).
 */
export function binarize(gray, w, h, thr, invert) {
  const bin = new Uint8Array(w * h);
  for (let i = 0; i < gray.length; i++) {
    // <=/>= (e não </>) para incluir pixels exatamente no limiar — importante
    // quando o grão tem cor quase chapada (ex.: imagem de exemplo).
    const isFg = invert ? gray[i] >= thr : gray[i] <= thr;
    bin[i] = isFg ? 1 : 0;
  }
  return bin;
}

/**
 * Abertura morfológica (erosão seguida de dilatação) com kernel em cruz 3x3.
 * Remove ruído, fiapos e conexões finas entre grãos.
 */
export function abertura(bin, w, h) {
  const ero = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (bin[i] && bin[i - 1] && bin[i + 1] && bin[i - w] && bin[i + w]) ero[i] = 1;
    }
  }
  const dil = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (ero[i] || ero[i - 1] || ero[i + 1] || ero[i - w] || ero[i + w]) dil[i] = 1;
    }
  }
  return dil;
}
