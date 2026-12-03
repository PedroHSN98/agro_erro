/** Renderização do canvas: imagem, marcadores de grão e contorno do gabarito. */
import { el } from './dom.js';
import { estado } from './estado.js';
import { PARAMS } from '../config/deteccao.js';

export const canvas = el.canvas;
export const ctx = canvas.getContext('2d');

/** Fabricador de ImageData usado pelo warp de perspectiva. */
export const createImageData = (w, h) => ctx.createImageData(w, h);

/**
 * Desenha SOMENTE a imagem (sem marcadores/ROI). Usado antes de ler os
 * pixels para detecção, para não capturar os desenhos de overlay.
 */
export function desenharBase() {
  const img = estado.imagemAtual;
  if (!img) return;
  el.placeholderMsg.classList.add('hidden');

  const maxW = PARAMS.maxLarguraTrabalho;
  const scale = img.width > maxW ? maxW / img.width : 1;
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
}

/** Escurece tudo fora da área demarcada e desenha sua borda. */
function desenharRoi() {
  const r = estado.roi;
  if (!r) return;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.fillRect(0, 0, canvas.width, r.y);
  ctx.fillRect(0, r.y + r.h, canvas.width, canvas.height - (r.y + r.h));
  ctx.fillRect(0, r.y, r.x, r.h);
  ctx.fillRect(r.x + r.w, r.y, canvas.width - (r.x + r.w), r.h);
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.restore();
}

/** Desenha a imagem, a área demarcada e os pontos (grãos) marcados. */
export function renderCanvas() {
  if (!estado.imagemAtual) return;
  desenharBase();
  desenharRoi();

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
