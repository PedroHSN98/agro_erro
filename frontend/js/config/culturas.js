/**
 * Catálogo de culturas suportadas.
 * Cada cultura tem seu PMS (peso de mil sementes, em gramas) e a
 * produtividade esperada (kg/ha) usada como base para o % de perda.
 *
 * Para adicionar uma cultura nova, basta incluir um objeto aqui — o
 * <select> de culturas e os valores padrão de PMS/produtividade são
 * gerados automaticamente a partir desta lista (ver main.js).
 */
export const CULTURAS = [
  { id: 'mungo_verde', nome: 'Feijão-mungo Verde', pms: 50, produtividade: 1500 },
  { id: 'mungo_preto', nome: 'Feijão-mungo Preto', pms: 45, produtividade: 1500 },
  { id: 'gergelim', nome: 'Gergelim', pms: 3.2, produtividade: 900 },
];

/** Busca uma cultura pelo id. */
export function getCultura(id) {
  return CULTURAS.find((c) => c.id === id) || CULTURAS[0];
}
