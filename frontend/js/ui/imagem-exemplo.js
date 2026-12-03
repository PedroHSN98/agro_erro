/**
 * Gera uma imagem de exemplo para testar o pipeline sem uma foto real.
 *
 * No modo "folha branca" inclui, além das sementes, alguns DISTRATORES
 * (terra/torrões, palha/gravetos e pedras) para avaliar o que o detector
 * ignora ou não:
 *   - palha (traço fino)  -> deve ser rejeitada pelo FILTRO DE FORMA
 *   - terra clara         -> deve ser rejeitada pelo TETO DE ESCURIDÃO
 *   - pedra escura compacta -> é parecida com semente e pode ser contada
 *     (limitação do método clássico — é o caso que motiva treinar uma IA).
 */
import { CORES_MARCADOR } from '../config/deteccao.js';

/** Pequena variação pseudo-aleatória determinística (para reprodutibilidade). */
function criarRng(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

function corGraoDe(cultura, escuro) {
  if (escuro) return [253, 230, 138];
  if (cultura === 'mungo_verde') return [63, 98, 18];
  if (cultura === 'mungo_preto') return [28, 25, 23];
  return [96, 74, 14]; // gergelim escuro (detectável no teste)
}

function jitterCor([r, g, b], rng, amp = 14) {
  const d = () => Math.round((rng() - 0.5) * amp);
  return `rgb(${r + d()},${g + d()},${b + d()})`;
}

/** Desenha um torrão de terra (vários círculos sobrepostos, irregular). */
function desenhaTorrao(g, cx, cy, cor, rng) {
  g.fillStyle = cor;
  for (let k = 0; k < 6; k++) {
    const ox = (rng() - 0.5) * 22;
    const oy = (rng() - 0.5) * 16;
    const r = 7 + rng() * 7;
    g.beginPath();
    g.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
    g.fill();
  }
}

/** Desenha uma palha/graveto (traço fino e comprido, rotacionado). */
function desenhaPalha(g, cx, cy, ang, comp, cor) {
  g.save();
  g.translate(cx, cy);
  g.rotate(ang);
  g.fillStyle = cor;
  g.fillRect(-comp / 2, -2, comp, 4);
  g.restore();
}

export function gerarImagemExemplo({ cultura, modoFundo, comMarcadores, corMarcador }) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 440;
  const g = c.getContext('2d');
  const escuro = modoFundo === 'escuro';
  const rng = criarRng(20260101);

  // Fundo
  if (escuro) {
    g.fillStyle = '#6b4f3a';
    g.fillRect(0, 0, 640, 440);
    for (let i = 0; i < 120; i++) {
      g.strokeStyle = i % 2 === 0 ? '#c2a370' : '#a68451';
      g.lineWidth = 2 + (i % 3);
      const x = (i * 73) % 640;
      const y = (i * 41) % 440;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 35, y + ((i % 5) - 2) * 8);
      g.stroke();
    }
  } else {
    g.fillStyle = '#f5f5f2';
    g.fillRect(0, 0, 640, 440);
    g.fillStyle = 'rgba(0,0,0,0.03)';
    g.fillRect(0, 300, 640, 140);
    // textura leve (ruído claro) para a imagem não ter cor chapada
    for (let i = 0; i < 900; i++) {
      const x = rng() * 640;
      const y = rng() * 440;
      g.fillStyle = `rgba(0,0,0,${0.02 + rng() * 0.03})`;
      g.fillRect(x, y, 1, 1);
    }

    // --- DISTRATORES (só no modo folha branca) ---
    // Palha / gravetos escuros e finos -> devem ser rejeitados pela FORMA
    desenhaPalha(g, 150, 360, -0.5, 70, '#5b4a2a');
    desenhaPalha(g, 470, 110, 0.7, 60, '#4e3f22');
    desenhaPalha(g, 300, 400, 0.2, 80, '#6b5636');
    // Terra clara -> deve ser rejeitada pelo TETO DE ESCURIDÃO
    desenhaTorrao(g, 100, 120, 'rgba(176,150,110,0.95)', rng);
    desenhaTorrao(g, 540, 330, 'rgba(168,142,104,0.95)', rng);
    // Pedra escura e compacta -> parecida com semente (pode ser contada)
    g.fillStyle = '#44464b';
    g.beginPath();
    g.ellipse(430, 300, 9, 8, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Sementes (cor com leve variação por grão)
  const base = corGraoDe(cultura, escuro);
  const raio = cultura === 'gergelim' ? 5 : 7;
  for (let i = 0; i < 22; i++) {
    const gx = 90 + ((i * 97) % 460);
    const gy = 70 + ((i * 67) % 300);
    g.beginPath();
    g.ellipse(gx, gy, raio + (rng() - 0.5), raio * 0.78, i % 3, 0, Math.PI * 2);
    g.fillStyle = jitterCor(base, rng);
    g.fill();
    g.strokeStyle = '#00000040';
    g.lineWidth = 1;
    g.stroke();
  }

  // Marcadores nos cantos
  if (comMarcadores) {
    const alvo = CORES_MARCADOR[corMarcador] || CORES_MARCADOR.magenta;
    g.fillStyle = `rgb(${alvo.r},${alvo.g},${alvo.b})`;
    [
      [30, 30],
      [610, 30],
      [610, 410],
      [30, 410],
    ].forEach(([cx, cy]) => {
      g.beginPath();
      g.arc(cx, cy, 13, 0, Math.PI * 2);
      g.fill();
    });
  }

  return c.toDataURL();
}
