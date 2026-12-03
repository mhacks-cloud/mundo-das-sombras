// ITENS DE LOJA PARA NÍVEL ALTO (caros). Mexa só nos números.
import { ITENS } from './loja.js'

const NOVOS = {
  // ARMAS
  lamina_crepusculo: { nome: 'Lâmina do Crepúsculo', emoji: '🌆', tipo: 'arma', bonus: 55, preco: 30000, nivel: 25 },
  machado_carrasco: { nome: 'Machado do Carrasco', emoji: '🪓', tipo: 'arma', bonus: 65, preco: 45000, nivel: 28 },
  cajado_vazio: { nome: 'Cajado do Vazio', emoji: '🔮', tipo: 'arma', bonus: 75, preco: 65000, nivel: 32 },
  arco_espectral: { nome: 'Arco Espectral', emoji: '🏹', tipo: 'arma', bonus: 90, preco: 100000, nivel: 36 },
  espada_draconica: { nome: 'Espada Dracônica', emoji: '🐉', tipo: 'arma', bonus: 100, preco: 150000, nivel: 40 },
  // ARMADURAS
  armadura_crepusculo: { nome: 'Armadura do Crepúsculo', emoji: '🌇', tipo: 'armadura', bonus: 45, preco: 30000, nivel: 25 },
  armadura_carrasco: { nome: 'Couraça do Carrasco', emoji: '⚫', tipo: 'armadura', bonus: 58, preco: 50000, nivel: 29 },
  manto_vazio: { nome: 'Manto do Vazio', emoji: '🌌', tipo: 'armadura', bonus: 72, preco: 80000, nivel: 33 },
  armadura_espectral: { nome: 'Armadura Espectral', emoji: '👻', tipo: 'armadura', bonus: 88, preco: 120000, nivel: 37 },
  armadura_draconica: { nome: 'Armadura Dracônica', emoji: '🐲', tipo: 'armadura', bonus: 100, preco: 160000, nivel: 40 },
}
for (const [k, v] of Object.entries(NOVOS)) {
  if (!ITENS[k]) ITENS[k] = v
}

// itens de topo que já existiam ficam mais caros (só sobe, nunca desce)
const PRECOS_MIN = {
  foice_ceifa: 25000, manto_sombras: 20000, martelo_titan: 15000,
  placas_titan: 12000, katana_noturna: 8000, armadura_obsidiana: 5000,
}
for (const [k, p] of Object.entries(PRECOS_MIN)) {
  if (ITENS[k] && (ITENS[k].preco || 0) < p) ITENS[k].preco = p
}
