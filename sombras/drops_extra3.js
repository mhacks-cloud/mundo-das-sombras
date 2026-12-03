// ARMAS E ESCUDOS QUE DROPAM DOS MONSTROS
// Teste: DROP_TESTE=1 node index.js (chances x50)
const MULT = process.env.DROP_TESTE === '1' ? 50 : 1

// [chave, nome, emoji, tipo, bonus, nivel, preco de venda]
const ITENS_NOVOS = [
  ['lanca_ferrugem', 'Lança Enferrujada', '🔱', 'arma', 8, 3, 250],
  ['escudo_osso', 'Escudo de Ossos', '🛡️', 'armadura', 6, 4, 300],
  ['machado_minotauro', 'Machado do Minotauro', '🪓', 'arma', 20, 9, 900],
  ['escudo_golem', 'Escudo de Obsidiana Maciça', '🛡️', 'armadura', 18, 12, 1400],
  ['cajado_lich', 'Cajado do Lich', '🪄', 'arma', 33, 15, 2500],
  ['lanca_quimera', 'Lança da Quimera', '🔱', 'arma', 44, 20, 5000],
  ['escudo_gelo', 'Escudo do Titã de Gelo', '🛡️', 'armadura', 33, 22, 5000],
  ['escudo_rei_demonio', 'Escudo do Rei Demônio', '😈', 'armadura', 38, 25, 8000],
  ['lanca_castiel', 'Lança de Castiel', '✨', 'arma', 58, 28, 10000],
  ['presa_verme', 'Presa do Verme Colossal', '⚔️', 'arma', 62, 30, 12000]
]

// monstro -> [[item, chance de 0 a 1]]
const DROPS = {
  'Orc Saqueador': [['lanca_ferrugem', 0.04]],
  'Esqueleto Guerreiro': [['escudo_osso', 0.04]],
  'Minotauro Cego': [['machado_minotauro', 0.03]],
  'Golem de Obsidiana': [['escudo_golem', 0.02]],
  'Lich Menor': [['cajado_lich', 0.02]],
  'Quimera': [['lanca_quimera', 0.015]],
  'Titã de Gelo': [['escudo_gelo', 0.015]],
  '__chefe_torre': [['escudo_rei_demonio', 0.03], ['lanca_castiel', 0.02]],
  'Sombra Faminta [ELITE]': [['escudo_rei_demonio', 0.03]],
  'Cavaleiro da Morte [ELITE]': [['lanca_castiel', 0.03]],
  'Verme Colossal [ELITE]': [['presa_verme', 0.04]]
}

export function registrarDrops3(ITENS, TABELA) {
  for (const [k, nome, emoji, tipo, bonus, nivel, preco] of ITENS_NOVOS) {
    if (!ITENS[k]) ITENS[k] = { nome, emoji, tipo, bonus, preco, nivel, exclusivo: true }
  }
  for (const [mon, lista] of Object.entries(DROPS)) {
    TABELA[mon] ??= []
    for (const [item, chance] of lista) {
      if (!TABELA[mon].some((d) => d[0] === item)) TABELA[mon].push([item, 1, Math.min(1, chance * MULT)])
    }
  }
}
