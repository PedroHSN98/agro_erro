/**
 * Detecção dos marcadores coloridos colados nos cantos do gabarito.
 */
import { connectedComponents } from './blob-detection.js';
import { ordenarCantos } from './perspective.js';
import { PARAMS } from '../config/deteccao.js';

/**
 * Procura os 4 marcadores da cor-alvo e devolve seus centros ordenados
 * [TL, TR, BR, BL]. Retorna null se não encontrar os 4.
 * @param {Uint8ClampedArray} data  bytes RGBA
 * @param {{r,g,b}} alvo             cor do marcador
 */
export function findMarkers(data, w, h, alvo, tolerancia = PARAMS.toleranciaMarcadorRGB) {
  const bin = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const d = Math.hypot(data[i] - alvo.r, data[i + 1] - alvo.g, data[i + 2] - alvo.b);
    if (d < tolerancia) bin[p] = 1;
  }

  // descarta ruído minúsculo de cor
  const areaMin = (w * h) / 40000;
  let blobs = connectedComponents(bin, w, h).filter((b) => b.area > areaMin);
  blobs.sort((a, b) => b.area - a.area);
  if (blobs.length < 4) return null;

  const cantos = blobs.slice(0, 4).map((b) => ({ x: b.cx, y: b.cy }));
  return ordenarCantos(cantos);
}
