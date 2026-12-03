/** Renderização do canvas: imagem, marcadores de grão e contorno do gabarito. */
import { el } from './dom.js';
import { estado } from './estado.js';
import { PARAMS } from '../config/deteccao.js';

export const canvas = el.canvas;
export const ctx = canvas.getContext('2d');

/** Fabricador de ImageData usado pelo warp de perspectiva. */
export const createImageData = (w, h) => ctx.createImageData(w, h);

/** Desenha a imagem atual e os pontos (grãos) marcados. */
export function renderCanvas() {
  const img = estado.imagemAtual;
  if (!img) return;
  el.placeholderMsg.classList.add('hidden');

  const maxW = PARAMS.maxLarguraTrabalho;
  const scale = img.width > maxW ? maxW / img.width : 1;
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  estado.pontos.forEach((p, idx) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.85)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(idx + 1, p.x, p.y);
  });
}

/** Desenha o contorno amarelo do gabarito detectado. */
export function desenharGabarito(cantos) {
  ctx.beginPath();
  ctx.moveTo(cantos[0].x, cantos[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(cantos[i].x, cantos[i].y);
  ctx.closePath();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(234, 179, 8, 0.9)';
  ctx.stroke();
}
