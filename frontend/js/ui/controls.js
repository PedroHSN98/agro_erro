/**
 * Camada de interação: lê o DOM, chama os serviços e atualiza a tela.
 * Concentra a orquestração do fluxo (detecção, cálculo, talhão, exportação).
 */
import { el } from './dom.js';
import { estado } from './estado.js';
import {
  canvas,
  ctx,
  createImageData,
  renderCanvas,
  desenharBase,
  desenharGabarito,
} from './canvas.js';
import { gerarImagemExemplo } from './imagem-exemplo.js';

import { detectarEmImagem } from '../services/detector.js';
import {
  getDimensoesCm,
  areaM2DeDimensoes,
  calcularAmostra,
  calcularTalhao,
} from '../services/calculations.js';
import { montarRotulo, baixarRotulo, montarRelatorioWhatsapp } from '../services/exporter.js';

import { findMarkers } from '../core/markers.js';
import { warpPerspective, getHomografia, inversa3x3, aplicarHomografia } from '../core/perspective.js';

import { CORES_MARCADOR, PARAMS } from '../config/deteccao.js';
import { getCultura } from '../config/culturas.js';
import { num, area, pct } from '../utils/format.js';

/** Modo "demarcar área" ativo e estado do arrasto. */
let demarcando = false;
let arrastando = false;
let origem = { x: 0, y: 0 };

/* ----------------------------- leitura de estado ----------------------------- */

function dimensoesAtuais() {
  return getDimensoesCm(el.gabaritoSelect.value, el.larguraInput.value, el.comprimentoInput.value);
}

function areaAtual() {
  return areaM2DeDimensoes(dimensoesAtuais());
}

/* ------------------------------- renderização -------------------------------- */

export function atualizarCalculos() {
  const areaM2 = areaAtual();
  el.areaBadge.textContent = `Área: ${area(areaM2)}`;

  const r = calcularAmostra({
    graos: parseInt(el.graosInput.value, 10) || 0,
    pms: parseFloat(el.pmsInput.value) || 0,
    prod: parseFloat(el.prodInput.value) || 1,
    areaM2,
  });
  el.resKgHa.textContent = num(r.kgHa);
  el.resSacas.textContent = num(r.sacas);
  el.resPerc.textContent = pct(r.perc);
}

function atualizarTalhao() {
  if (estado.amostrasTalhao.length === 0) {
    el.listaAmostras.textContent =
      'Nenhuma amostra adicionada ainda. Tire fotos de pontos diferentes e clique em "+ Somar ao Talhão".';
    el.resumoTalhaoBox.classList.add('hidden');
    return;
  }

  const t = calcularTalhao(estado.amostrasTalhao, parseFloat(el.prodInput.value) || 1500);

  el.listaAmostras.innerHTML = estado.amostrasTalhao
    .map(
      (a, i) =>
        `<span class="inline-block bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 mr-1.5 mb-1 text-slate-700 font-medium">Amostra ${
          i + 1
        }: ${a.graos} grãos (${a.area.toFixed(3)} m²)</span>`,
    )
    .join('');

  el.totAmostras.textContent = estado.amostrasTalhao.length;
  el.totArea.textContent = area(t.somaArea);
  el.totGraos.textContent = t.somaGraos;
  el.medKgHa.textContent = num(t.medKg);
  el.medSacas.textContent = num(t.medSc);
  el.medPerc.textContent = pct(t.medP);
  el.resumoTalhaoBox.classList.remove('hidden');
}

/* --------------------------------- imagem ------------------------------------ */

function carregarImagem(src) {
  const img = new Image();
  img.onload = () => {
    estado.imagemAtual = img;
    estado.pontos = [];
    el.graosInput.value = 0;
    renderCanvas();
    atualizarCalculos();
  };
  img.src = src;
}

/* -------------------------------- detecção ----------------------------------- */

function detectarGraos() {
  if (!estado.imagemAtual) {
    alert('Envie uma foto ou clique em "Foto de Exemplo" primeiro.');
    return;
  }
  desenharBase(); // imagem limpa, sem overlays, para ler os pixels
  const w = canvas.width;
  const h = canvas.height;
  const invert = el.modoFundoSelect.value === 'escuro';
  const sliderVal = el.sensSlider.value;

  let resultado;
  let cantos = null;

  if (estado.roi) {
    // Conta apenas dentro da área demarcada manualmente
    const r = estado.roi;
    const x = Math.max(0, Math.round(r.x));
    const y = Math.max(0, Math.round(r.y));
    const rw = Math.min(w - x, Math.round(r.w));
    const rh = Math.min(h - y, Math.round(r.h));
    const sub = ctx.getImageData(x, y, rw, rh);
    resultado = detectarEmImagem(sub, { invert, sliderVal });
    resultado.pontos = resultado.pontos.map((p) => ({ x: p.x + x, y: p.y + y }));
  } else if (el.marcadoresCheck.checked) {
    const srcData = ctx.getImageData(0, 0, w, h);
    const alvo = CORES_MARCADOR[el.corMarcadorSelect.value];
    cantos = findMarkers(srcData.data, w, h, alvo);
    if (!cantos) {
      el.marcadoresBadge.textContent = '0/4';
      el.marcadoresBadge.className =
        'text-xs font-semibold bg-red-100 text-red-700 px-2 py-1 rounded-lg';
      alert('Não encontrei os 4 marcadores. Verifique a cor selecionada ou desligue a opção de marcadores.');
      return;
    }
    el.marcadoresBadge.textContent = '4/4';
    el.marcadoresBadge.className =
      'text-xs font-semibold bg-green-100 text-green-700 px-2 py-1 rounded-lg';

    // Retifica o interior do gabarito na proporção física dele
    const dims = dimensoesAtuais();
    const escala = PARAMS.resolucaoRecorte / Math.max(dims.largCm, dims.compCm);
    const wOut = Math.round(dims.largCm * escala);
    const hOut = Math.round(dims.compCm * escala);
    const recorte = warpPerspective(srcData, cantos, wOut, hOut, createImageData);
    resultado = detectarEmImagem(recorte, { invert, sliderVal, corExcluir: alvo, recorte: true });

    // Converte os pontos do recorte de volta para as coordenadas do canvas
    const Hi = inversa3x3(getHomografia(cantos, wOut, hOut));
    resultado.pontos = resultado.pontos.map((p) => aplicarHomografia(Hi, p));
  } else {
    const srcData = ctx.getImageData(0, 0, w, h);
    resultado = detectarEmImagem(srcData, { invert, sliderVal });
  }

  estado.pontos = resultado.pontos;
  el.graosInput.value = resultado.pontos.length;
  renderCanvas();
  if (cantos) desenharGabarito(cantos);
  atualizarCalculos();
}

/* --------------------------------- eventos ----------------------------------- */

function wireParametros() {
  el.culturaSelect.addEventListener('change', () => {
    const c = getCultura(el.culturaSelect.value);
    el.pmsInput.value = c.pms;
    el.prodInput.value = c.produtividade;
    atualizarCalculos();
  });

  el.gabaritoSelect.addEventListener('change', () => {
    const custom = el.gabaritoSelect.value === 'custom';
    el.customDimBox.classList.toggle('hidden', !custom);
    el.customDimBox.classList.toggle('grid', custom);
    atualizarCalculos();
  });

  [el.larguraInput, el.comprimentoInput, el.pmsInput, el.prodInput, el.graosInput].forEach((input) =>
    input.addEventListener('input', atualizarCalculos),
  );

  el.marcadoresCheck.addEventListener('change', () => {
    const on = el.marcadoresCheck.checked;
    el.corMarcadorBox.classList.toggle('hidden', !on);
    el.corMarcadorBox.classList.toggle('flex', on);
  });

  el.sensSlider.addEventListener('input', () => {
    const s = parseInt(el.sensSlider.value, 10);
    el.sensValor.textContent = s < 34 ? 'grãos pequenos' : s < 67 ? 'médio' : 'só grãos grandes';
  });
}

function wireImagem() {
  el.fotoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => carregarImagem(ev.target.result);
    reader.readAsDataURL(file);
  });

  el.btnExemplo.addEventListener('click', () => {
    carregarImagem(
      gerarImagemExemplo({
        cultura: el.culturaSelect.value,
        modoFundo: el.modoFundoSelect.value,
        comMarcadores: el.marcadoresCheck.checked,
        corMarcador: el.corMarcadorSelect.value,
      }),
    );
  });
}

/** Converte coordenadas de um evento de ponteiro para coords do canvas. */
function posCanvas(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top) * (canvas.height / rect.height),
  };
}

function wireDeteccao() {
  el.btnDetectar.addEventListener('click', detectarGraos);

  // Toque/clique: no modo demarcar não adiciona ponto (o arrasto desenha a área)
  el.canvas.addEventListener('click', (e) => {
    if (!estado.imagemAtual || demarcando) return;
    const { x, y } = posCanvas(e);

    const idxRemover = estado.pontos.findIndex((p) => Math.hypot(p.x - x, p.y - y) <= 15);
    if (idxRemover !== -1) estado.pontos.splice(idxRemover, 1);
    else estado.pontos.push({ x, y });

    el.graosInput.value = estado.pontos.length;
    renderCanvas();
    atualizarCalculos();
  });

  // Arrasto para desenhar a área demarcada (ROI)
  el.canvas.addEventListener('pointerdown', (e) => {
    if (!demarcando || !estado.imagemAtual) return;
    e.preventDefault();
    origem = posCanvas(e);
    arrastando = true;
    estado.roi = { x: origem.x, y: origem.y, w: 0, h: 0 };
  });

  el.canvas.addEventListener('pointermove', (e) => {
    if (!demarcando || !arrastando) return;
    e.preventDefault();
    const p = posCanvas(e);
    estado.roi = {
      x: Math.min(origem.x, p.x),
      y: Math.min(origem.y, p.y),
      w: Math.abs(p.x - origem.x),
      h: Math.abs(p.y - origem.y),
    };
    renderCanvas();
  });

  const fimArrasto = () => {
    if (!arrastando) return;
    arrastando = false;
    // descarta retângulos minúsculos (toque acidental)
    if (estado.roi && (estado.roi.w < 10 || estado.roi.h < 10)) estado.roi = null;
    el.btnLimparArea.classList.toggle('hidden', !estado.roi);
    renderCanvas();
  };
  el.canvas.addEventListener('pointerup', fimArrasto);
  el.canvas.addEventListener('pointercancel', fimArrasto);

  // Liga/desliga o modo demarcar
  el.btnDemarcar.addEventListener('click', () => {
    demarcando = !demarcando;
    el.btnDemarcar.textContent = demarcando ? '✏️ Demarcando… (arraste)' : '✏️ Demarcar área';
    el.btnDemarcar.classList.toggle('bg-green-600', demarcando);
    el.btnDemarcar.classList.toggle('text-white', demarcando);
    el.btnDemarcar.classList.toggle('bg-slate-200', !demarcando);
    el.btnDemarcar.classList.toggle('text-slate-700', !demarcando);
    el.demarcarHint.classList.toggle('hidden', !demarcando);
    el.btnLimparArea.classList.toggle('hidden', !estado.roi && !demarcando);
    // evita rolagem da página durante o arrasto no celular
    canvas.style.touchAction = demarcando ? 'none' : 'manipulation';
  });

  el.btnLimparArea.addEventListener('click', () => {
    estado.roi = null;
    el.btnLimparArea.classList.add('hidden');
    renderCanvas();
  });

  el.btnLimparPontos.addEventListener('click', () => {
    estado.pontos = [];
    el.graosInput.value = 0;
    renderCanvas();
    atualizarCalculos();
  });

  el.btnExportar.addEventListener('click', () => {
    if (!estado.imagemAtual || estado.pontos.length === 0) {
      alert('Detecte ou marque os grãos antes de exportar.');
      return;
    }
    const rotulo = montarRotulo({
      cultura: el.culturaSelect.value,
      pms: parseFloat(el.pmsInput.value) || null,
      modoFundo: el.modoFundoSelect.value,
      dimensoesCm: dimensoesAtuais(),
      areaM2: areaAtual(),
      canvas,
      pontos: estado.pontos,
    });
    baixarRotulo(canvas, rotulo);
  });
}

function wireTalhao() {
  el.btnSomarTalhao.addEventListener('click', () => {
    estado.amostrasTalhao.push({
      area: areaAtual(),
      graos: parseInt(el.graosInput.value, 10) || 0,
      pms: parseFloat(el.pmsInput.value) || 0,
      prod: parseFloat(el.prodInput.value) || 1,
    });
    atualizarTalhao();
  });

  el.btnZerarTalhao.addEventListener('click', () => {
    estado.amostrasTalhao = [];
    atualizarTalhao();
  });

  el.btnCopiarWhats.addEventListener('click', () => {
    const texto = montarRelatorioWhatsapp({
      culturaNome: el.culturaSelect.options[el.culturaSelect.selectedIndex].text,
      pms: el.pmsInput.value,
      prod: el.prodInput.value,
      resumo: {
        amostras: el.totAmostras.textContent,
        areaTotal: el.totArea.textContent,
        totalGraos: el.totGraos.textContent,
        medKgHa: el.medKgHa.textContent,
        medSacas: el.medSacas.textContent,
        medPerc: el.medPerc.textContent,
      },
    });
    navigator.clipboard.writeText(texto).then(() => {
      const orig = el.btnCopiarWhats.textContent;
      el.btnCopiarWhats.textContent = '✅ Relatório copiado!';
      setTimeout(() => (el.btnCopiarWhats.textContent = orig), 2000);
    });
  });
}

/** Liga todos os eventos e faz o cálculo inicial. */
export function initControls() {
  wireParametros();
  wireImagem();
  wireDeteccao();
  wireTalhao();
  atualizarCalculos();
}
