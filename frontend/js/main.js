/**
 * Ponto de entrada da aplicação (carregado como <script type="module">).
 * Monta o catálogo de culturas, liga a UI e registra o service worker.
 */
import { CULTURAS, getCultura } from './config/culturas.js';
import { el } from './ui/dom.js';
import { initControls } from './ui/controls.js';

/** Popula o <select> de culturas a partir do catálogo e aplica os padrões. */
function popularCulturas() {
  el.culturaSelect.innerHTML = CULTURAS.map(
    (c) => `<option value="${c.id}">${c.nome}</option>`,
  ).join('');
  const c = getCultura(el.culturaSelect.value);
  el.pmsInput.value = c.pms;
  el.prodInput.value = c.produtividade;
}

popularCulturas();
initControls();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
