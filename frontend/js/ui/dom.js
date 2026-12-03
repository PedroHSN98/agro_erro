/** Referências aos elementos do DOM, consultadas uma única vez. */
const $ = (id) => document.getElementById(id);

export const el = {
  // Parâmetros
  culturaSelect: $('culturaSelect'),
  gabaritoSelect: $('gabaritoSelect'),
  customDimBox: $('customDimBox'),
  larguraInput: $('larguraInput'),
  comprimentoInput: $('comprimentoInput'),
  pmsInput: $('pmsInput'),
  prodInput: $('prodInput'),
  areaBadge: $('areaBadge'),

  // Entrada de imagem
  fotoInput: $('fotoInput'),
  btnExemplo: $('btnExemplo'),
  canvas: $('fotoCanvas'),
  placeholderMsg: $('placeholderMsg'),

  // Controles de detecção
  modoFundoSelect: $('modoFundoSelect'),
  sensSlider: $('sensSlider'),
  sensValor: $('sensValor'),
  marcadoresCheck: $('marcadoresCheck'),
  corMarcadorBox: $('corMarcadorBox'),
  corMarcadorSelect: $('corMarcadorSelect'),
  marcadoresBadge: $('marcadoresBadge'),

  // Demarcar área (ROI manual)
  btnDemarcar: $('btnDemarcar'),
  btnLimparArea: $('btnLimparArea'),
  demarcarHint: $('demarcarHint'),

  // Ações
  btnDetectar: $('btnDetectar'),
  btnLimparPontos: $('btnLimparPontos'),
  btnExportar: $('btnExportar'),
  graosInput: $('graosInput'),

  // Resultado da amostra
  resKgHa: $('resKgHa'),
  resSacas: $('resSacas'),
  resPerc: $('resPerc'),

  // Talhão
  btnSomarTalhao: $('btnSomarTalhao'),
  btnZerarTalhao: $('btnZerarTalhao'),
  listaAmostras: $('listaAmostras'),
  resumoTalhaoBox: $('resumoTalhaoBox'),
  totAmostras: $('totAmostras'),
  totArea: $('totArea'),
  totGraos: $('totGraos'),
  medKgHa: $('medKgHa'),
  medSacas: $('medSacas'),
  medPerc: $('medPerc'),
  btnCopiarWhats: $('btnCopiarWhats'),
};
