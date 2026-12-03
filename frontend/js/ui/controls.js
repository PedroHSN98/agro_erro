/**
 * Camada de interação: lê o DOM, chama os serviços e atualiza a tela.
 * Concentra a orquestração do fluxo (detecção, cálculo, talhão, exportação).
 */
import { el } from './dom.js';
import { estado } from './estado.js';
import { canvas, ctx, createImageData, renderCanvas, desenharGabarito } from './canvas.js';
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
  renderCanvas();
  const srcData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const w = canvas.width;
  const h = canvas.height;
  const invert = el.modoFundoSelect.value === 'escuro';
  const sliderVal = el.sensSlider.value;

  let resultado;
  let cantos = null;

  if (el.marcadoresCheck.checked) {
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

function wireDeteccao() {
  el.btnDetectar.addEventListener('click', detectarGraos);

  el.canvas.addEventListener('click', (e) => {
    if (!estado.imagemAtual) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    const idxRemover = estado.pontos.findIndex((p) => Math.hypot(p.x - x, p.y - y) <= 15);
    if (idxRemover !== -1) estado.pontos.splice(idxRemover, 1);
    else estado.pontos.push({ x, y });

    el.graosInput.value = estado.pontos.length;
    renderCanvas();
    atualizarCalculos();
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
