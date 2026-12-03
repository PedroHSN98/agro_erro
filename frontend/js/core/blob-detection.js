/**
 * Detecção de regiões (blobs) em imagens binárias e conversão em pontos.
 * Funções puras (sem DOM).
 */

/**
 * Rotulagem de componentes conexos por flood fill (BFS, vizinhança 4).
 * @returns {Array<{area,cx,cy,minX,maxX,minY,maxY}>}
 */
export function connectedComponents(bin, w, h) {
  const visitado = new Uint8Array(w * h);
  const blobs = [];
  const fila = new Int32Array(w * h);

  for (let start = 0; start < bin.length; start++) {
    if (!bin[start] || visitado[start]) continue;
    let head = 0;
    let tail = 0;
    fila[tail++] = start;
    visitado[start] = 1;
    let area = 0;
    let sumX = 0;
    let sumY = 0;
    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;

    while (head < tail) {
      const i = fila[head++];
      const x = i % w;
      const y = (i / w) | 0;
      area++;
      sumX += x;
      sumY += y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      const viz = [i - 1, i + 1, i - w, i + w];
      for (const j of viz) {
        if (j < 0 || j >= bin.length || visitado[j] || !bin[j]) continue;
        // não atravessa a borda horizontal da imagem
        if ((j === i - 1 && x === 0) || (j === i + 1 && x === w - 1)) continue;
        visitado[j] = 1;
        fila[tail++] = j;
      }
    }
    blobs.push({ area, cx: sumX / area, cy: sumY / area, minX, maxX, minY, maxY });
  }
  return blobs;
}

/**
 * Converte blobs em pontos (centróides), separando grãos encostados.
 * Estima a área mediana de um grão isolado; blobs muito maiores são
 * divididos em N pontos distribuídos ao longo do eixo maior.
 */
export function centroidesDeBlobs(blobs, fatorSeparacao) {
  if (blobs.length === 0) return [];
  const areas = blobs.map((b) => b.area).sort((a, b) => a - b);
  const mediana = areas[Math.floor(areas.length / 2)];

  const pontos = [];
  blobs.forEach((b) => {
    const n = Math.max(1, Math.round(b.area / (mediana * fatorSeparacao)));
    if (n <= 1) {
      pontos.push({ x: b.cx, y: b.cy });
      return;
    }
    const horizontal = b.maxX - b.minX >= b.maxY - b.minY;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      pontos.push({
        x: horizontal ? b.minX + t * (b.maxX - b.minX) : b.cx,
        y: horizontal ? b.cy : b.minY + t * (b.maxY - b.minY),
      });
    }
  });
  return pontos;
}
