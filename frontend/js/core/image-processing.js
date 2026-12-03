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
