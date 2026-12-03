import { ITENS } from './loja.js'

const NOVOS = {
  adaga_osso:         { nome: 'Adaga de Osso',        emoji: '🔪', tipo: 'arma',     bonus: 8,  preco: 200,  nivel: 3 },
  machado_guerra:     { nome: 'Machado de Guerra',    emoji: '🪓', tipo: 'arma',     bonus: 16, preco: 600,  nivel: 7 },
  cajado_arcano:      { nome: 'Cajado Arcano',        emoji: '🪄', tipo: 'arma',     bonus: 18, preco: 750,  nivel: 8 },
  arco_sombrio:       { nome: 'Arco Sombrio',         emoji: '🏹', tipo: 'arma',     bonus: 20, preco: 900,  nivel: 9 },
  katana_noturna:     { nome: 'Katana Noturna',       emoji: '🌙', tipo: 'arma',     bonus: 28, preco: 1800, nivel: 12 },
  martelo_titan:      { nome: 'Martelo do Titã',      emoji: '🔨', tipo: 'arma',     bonus: 35, preco: 2800, nivel: 15 },
  foice_ceifa:        { nome: 'Foice da Ceifa',       emoji: '⚰️', tipo: 'arma',     bonus: 45, preco: 5000, nivel: 20 },
  gibao_reforcado:    { nome: 'Gibão Reforçado',      emoji: '🥋', tipo: 'armadura', bonus: 5,  preco: 200,  nivel: 3 },
  peitoral_ferro:     { nome: 'Peitoral de Ferro',    emoji: '🪖', tipo: 'armadura', bonus: 11, preco: 500,  nivel: 7 },
  manto_arcano:       { nome: 'Manto Arcano',         emoji: '🧥', tipo: 'armadura', bonus: 12, preco: 600,  nivel: 8 },
  armadura_escamas:   { nome: 'Armadura de Escamas',  emoji: '🐉', tipo: 'armadura', bonus: 19, preco: 1400, nivel: 11 },
  placas_titan:       { nome: 'Placas do Titã',       emoji: '🏰', tipo: 'armadura', bonus: 25, preco: 2400, nivel: 15 },
  manto_sombras:      { nome: 'Manto das Sombras',    emoji: '🌌', tipo: 'armadura', bonus: 32, preco: 4500, nivel: 20 },
  pocao_vida_grande:  { nome: 'Poção de Vida Grande', emoji: '🍷', tipo: 'consumivel', efeito: 'hp', valor: 150, preco: 150, nivel: 5 },
  pocao_vida_suprema: { nome: 'Poção de Vida Suprema', emoji: '🍶', tipo: 'consumivel', efeito: 'hp', valor: 400, preco: 400, nivel: 12 },
  pocao_mana_grande:  { nome: 'Poção de Mana Grande', emoji: '🔷', tipo: 'consumivel', efeito: 'mp', valor: 100, preco: 130, nivel: 5 },
  pocao_mana_suprema: { nome: 'Poção de Mana Suprema', emoji: '💠', tipo: 'consumivel', efeito: 'mp', valor: 250, preco: 350, nivel: 12 },
}

for (const [k, v] of Object.entries(NOVOS)) {
  if (!ITENS[k]) ITENS[k] = v
}
