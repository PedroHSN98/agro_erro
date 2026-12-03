/**
 * Exportação de dados: rótulos para treino de IA (Fase 2 do roadmap)
 * e relatório de texto para WhatsApp.
 */

/** Monta o objeto de rótulo (imagem + centróides + metadados). */
export function montarRotulo({ cultura, pms, modoFundo, dimensoesCm, areaM2, canvas, pontos }) {
  return {
    versao: 1,
    data: new Date().toISOString(),
    cultura,
    pms: pms || null,
    modoFundo,
    gabarito: dimensoesCm,
    areaM2,
    imagem: { largura: canvas.width, altura: canvas.height },
    graos: pontos.length,
    pontos: pontos.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })),
  };
}

/** Dispara o download da imagem anotada (PNG) e do rótulo (JSON). */
export function baixarRotulo(canvas, rotulo) {
  const stamp = Date.now();

  const linkImg = document.createElement('a');
  linkImg.href = canvas.toDataURL('image/png');
  linkImg.download = `agroperda_${stamp}.png`;
  linkImg.click();

  const blob = new Blob([JSON.stringify(rotulo, null, 2)], { type: 'application/json' });
  const linkJson = document.createElement('a');
  linkJson.href = URL.createObjectURL(blob);
  linkJson.download = `agroperda_${stamp}.json`;
  linkJson.click();
  setTimeout(() => URL.revokeObjectURL(linkJson.href), 1000);
}

/** Monta o texto do relatório para WhatsApp. */
export function montarRelatorioWhatsapp({ culturaNome, pms, prod, resumo }) {
  return (
    `🌱 *Relatório AgroPerda Visão*\n` +
    `• Cultura: ${culturaNome}\n` +
    `• PMS: ${pms} g | Produtividade: ${prod} kg/ha\n` +
    `• Amostras: ${resumo.amostras} (Área total: ${resumo.areaTotal})\n` +
    `• Total de grãos: ${resumo.totalGraos}\n` +
    `• *Perda média:* ${resumo.medKgHa} kg/ha (${resumo.medSacas} sc/ha)\n` +
    `• *Porcentagem de perda:* ${resumo.medPerc}`
  );
}
