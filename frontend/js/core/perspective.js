/**
 * Geometria projetiva: ordenação de cantos, homografia e warp de perspectiva.
 * Funções puras (recebem um ImageData e um fabricador de ImageData).
 */

/** Ordena 4 pontos no sentido [superior-esq, superior-dir, inferior-dir, inferior-esq]. */
export function ordenarCantos(pts) {
  const porSoma = [...pts].sort((a, b) => a.x + a.y - (b.x + b.y));
  const tl = porSoma[0];
  const br = porSoma[3];
  const porDif = [...pts].sort((a, b) => a.x - a.y - (b.x - b.y));
  const bl = porDif[0];
  const tr = porDif[3];
  return [tl, tr, br, bl];
}

/** Eliminação de Gauss para um sistema linear NxN (A·x = B). */
export function resolverLinear(A, B) {
  const n = B.length;
  const M = A.map((row, i) => [...row, B[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    }
    [M[col], M[piv]] = [M[piv], M[col]];
    const d = M[col][col] || 1e-9;
    for (let c = col; c <= n; c++) M[col][c] /= d;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col];
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  return M.map((row) => row[n]);
}

/** Homografia 3x3 que mapeia o quadrilátero `src` para o retângulo wOut×hOut. */
export function getHomografia(src, wOut, hOut) {
  const dst = [
    [0, 0],
    [wOut, 0],
    [wOut, hOut],
    [0, hOut],
  ];
  const s = src.map((p) => [p.x, p.y]);
  const A = [];
  const B = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = s[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    B.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    B.push(v);
  }
  const h = resolverLinear(A, B);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

/** Inversa de uma matriz 3x3 (lista de 9 elementos, linha-maior). */
export function inversa3x3(m) {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const D = -(b * i - c * h);
  const E = a * i - c * g;
  const F = -(a * h - b * g);
  const G = b * f - c * e;
  const Hh = -(a * f - c * d);
  const I = a * e - b * d;
  const det = a * A + b * B + c * C || 1e-9;
  return [A / det, D / det, G / det, B / det, E / det, Hh / det, C / det, F / det, I / det];
}

/**
 * Retifica o quadrilátero `cantos` da imagem de origem num retângulo wOut×hOut.
 * Pixels fora da origem recebem alpha 0 (inválidos) para não serem contados.
 * @param {ImageData} srcImgData
 * @param {Function} createImageData (w,h) => ImageData
 */
export function warpPerspective(srcImgData, cantos, wOut, hOut, createImageData) {
  const H = getHomografia(cantos, wOut, hOut);
  const Hi = inversa3x3(H);
  const out = createImageData(wOut, hOut);
  const sd = srcImgData.data;
  const sw = srcImgData.width;
  const sh = srcImgData.height;
  for (let y = 0; y < hOut; y++) {
    for (let x = 0; x < wOut; x++) {
      const denom = Hi[6] * x + Hi[7] * y + Hi[8];
      const sx = (Hi[0] * x + Hi[1] * y + Hi[2]) / denom;
      const sy = (Hi[3] * x + Hi[4] * y + Hi[5]) / denom;
      const ix = sx | 0;
      const iy = sy | 0;
      const o = (y * wOut + x) * 4;
      if (ix < 0 || iy < 0 || ix >= sw || iy >= sh) {
        out.data[o + 3] = 0; // fora do papel -> inválido
        continue;
      }
      const si = (iy * sw + ix) * 4;
      out.data[o] = sd[si];
      out.data[o + 1] = sd[si + 1];
      out.data[o + 2] = sd[si + 2];
      out.data[o + 3] = 255;
    }
  }
  return out;
}

/** Aplica uma homografia (3x3) a um ponto {x,y}. */
export function aplicarHomografia(Hmat, p) {
  const denom = Hmat[6] * p.x + Hmat[7] * p.y + Hmat[8];
  return {
    x: (Hmat[0] * p.x + Hmat[1] * p.y + Hmat[2]) / denom,
    y: (Hmat[3] * p.x + Hmat[4] * p.y + Hmat[5]) / denom,
  };
}
