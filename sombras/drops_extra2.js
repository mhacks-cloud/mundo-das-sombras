// EQUIPAMENTOS EXTRAS QUE DROPAM DOS MONSTROS
// Teste: DROP_TESTE=1 node index.js (chances x50)
const MULT = process.env.DROP_TESTE === '1' ? 50 : 1

// [chave, nome, emoji, tipo, bonus, nivel, preco de venda]
const ITENS_NOVOS = [
  ['capuz_lobo', 'Capuz do Lobo Sombrio', '🐺', 'elmo', 5, 3, 120],
  ['botas_aranha', 'Botas de Seda de Aranha', '🕷️', 'botas', 30, 3, 150],
  ['colar_zumbi', 'Colar de Osso Podre', '🦴', 'colar', 4, 4, 150],
  ['anel_orc', 'Anel de Presa de Orc', '🟤', 'anel', 3, 6, 350],
  ['elmo_minotauro', 'Elmo de Chifres', '🐂', 'elmo', 11, 9, 700],
  ['colar_bruxa', 'Colar da Bruxa do Pântano', '🧿', 'colar', 9, 9, 700],
  ['botas_ogro', 'Botas do Ogro', '🥾', 'botas', 90, 11, 900],
  ['anel_lich', 'Anel do Lich', '💀', 'anel', 9, 14, 1500]
]

// monstro -> [[item, chance de 0 a 1]]
const DROPS = {
  'Lobo das Trevas': [['capuz_lobo', 0.04]],
  'Aranha Venenosa': [['botas_aranha', 0.05]],
  'Zumbi Podre': [['colar_zumbi', 0.05]],
  'Orc Saqueador': [['anel_orc', 0.04]],
  'Minotauro Cego': [['elmo_minotauro', 0.03]],
  'Bruxa do Pântano': [['colar_bruxa', 0.03]],
  'Ogro Esmagador': [['botas_ogro', 0.03]],
  'Lich Menor': [['anel_lich', 0.025]]
}

export function registrarDrops2(ITENS, TABELA) {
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
