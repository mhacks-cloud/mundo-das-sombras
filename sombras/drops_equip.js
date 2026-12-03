// EQUIPAMENTOS QUE DROPAM DOS MONSTROS (mexa só nos números)
// Teste: DROP_TESTE=1 node index.js  (chances x50)
const MULT = process.env.DROP_TESTE === '1' ? 50 : 1

// [chave, nome, emoji, tipo, bonus, nivel, preço de venda]
const ITENS_NOVOS = [
  ['capuz_couro', 'Capuz de Couro', '🧢', 'elmo', 3, 1, 40],
  ['botas_couro', 'Botas de Couro', '👢', 'botas', 20, 1, 40],
  ['colar_dente', 'Colar de Dentes', '🦷', 'colar', 3, 3, 80],
  ['anel_osso', 'Anel de Osso', '💍', 'anel', 2, 3, 80],
  ['elmo_ferro', 'Elmo de Ferro', '⛑️', 'elmo', 8, 6, 250],
  ['botas_harpia', 'Botas de Harpia', '🪶', 'botas', 60, 7, 300],
  ['amuleto_espectro', 'Amuleto do Espectro', '🔮', 'colar', 8, 8, 400],
  ['anel_pantano', 'Anel do Pântano', '🌿', 'anel', 4, 8, 400],
  ['elmo_obsidiana', 'Elmo de Obsidiana', '⬛', 'elmo', 14, 11, 900],
  ['botas_demonio', 'Botas Demoníacas', '😈', 'botas', 110, 12, 1000],
  ['colar_lich', 'Colar do Lich', '☠️', 'colar', 14, 13, 1200],
  ['anel_golem', 'Anel de Golem', '🔶', 'anel', 6, 13, 1200],
  ['elmo_quimera', 'Elmo da Quimera', '🦁', 'elmo', 22, 18, 3000],
  ['botas_gelo', 'Botas de Gelo Eterno', '🧊', 'botas', 200, 20, 4000],
  ['colar_gelo', 'Colar de Gelo Eterno', '❄️', 'colar', 22, 20, 4000],
  ['anel_sombra', 'Anel das Sombras', '🌑', 'anel', 11, 22, 5000],
  ['elmo_cav_morte', 'Elmo do Cavaleiro da Morte', '🏇', 'elmo', 32, 25, 8000],
  ['botas_besta', 'Botas da Besta das Cinzas', '🔥', 'botas', 280, 25, 8000],
  ['colar_ceifeiro', 'Colar do Ceifeiro Errante', '⚰️', 'colar', 32, 25, 8000],
  ['anel_faminta', 'Anel da Sombra Faminta', '👁️', 'anel', 15, 25, 8000],
  ['elmo_verme', 'Elmo do Verme Colossal', '🪱', 'elmo', 34, 28, 10000],
  ['colar_ogro', 'Colar do Ogro Sanguinário', '🩸', 'colar', 30, 25, 8000],
]

// monstro -> [[item, chance de 0 a 1]]
const DROPS = {
  'Slime Sombrio': [['botas_couro', 0.03]],
  'Lobo das Trevas': [['capuz_couro', 0.05]],
  'Goblin Ladrão': [['capuz_couro', 0.06], ['colar_dente', 0.04]],
  'Aranha Venenosa': [['botas_couro', 0.06]],
  'Zumbi Podre': [['anel_osso', 0.05]],
  'Esqueleto Guerreiro': [['anel_osso', 0.05], ['elmo_ferro', 0.03]],
  'Orc Saqueador': [['elmo_ferro', 0.04], ['colar_dente', 0.05]],
  'Harpia das Ruínas': [['botas_harpia', 0.05]],
  'Minotauro Cego': [['elmo_ferro', 0.04]],
  'Espectro': [['amuleto_espectro', 0.04]],
  'Bruxa do Pântano': [['amuleto_espectro', 0.03], ['anel_pantano', 0.04]],
  'Cavaleiro Sem Cabeça': [['anel_pantano', 0.03], ['elmo_obsidiana', 0.02]],
  'Golem de Obsidiana': [['elmo_obsidiana', 0.03], ['anel_golem', 0.025]],
  'Ogro Esmagador': [['elmo_obsidiana', 0.03]],
  'Demônio Menor': [['botas_demonio', 0.03]],
  'Lich Menor': [['colar_lich', 0.03]],
  'Quimera': [['elmo_quimera', 0.02]],
  'Titã de Gelo': [['botas_gelo', 0.02], ['colar_gelo', 0.015]],
  '__chefe_torre': [['elmo_quimera', 0.05], ['anel_sombra', 0.04]],
  'Cavaleiro da Morte [ELITE]': [['elmo_cav_morte', 0.06]],
  'Besta das Cinzas [ELITE]': [['botas_besta', 0.06]],
  'Ceifeiro Errante [ELITE]': [['colar_ceifeiro', 0.06]],
  'Sombra Faminta [ELITE]': [['anel_faminta', 0.06], ['anel_sombra', 0.05]],
  'Verme Colossal [ELITE]': [['elmo_verme', 0.05]],
  'Ogro Sanguinário [ELITE]': [['colar_ogro', 0.06]],
}

export function registrarDropsEquip(ITENS, TABELA) {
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
