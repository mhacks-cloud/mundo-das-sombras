const m = (nome, emoji, hp, atk, def, agi) => ({ nome, emoji, hp, atk, def, agi })

// monstros comuns do !cacar (nivel alto)
export const MONSTROS_EXTRA = [
  { nome: 'Cavaleiro Amaldiçoado', emoji: '🏇', minNivel: 15, hp: 300, atk: 50, def: 30, agi: 14, xp: 300,  ouro: 130 },
  { nome: 'Basilisco',             emoji: '🐍', minNivel: 18, hp: 380, atk: 58, def: 32, agi: 16, xp: 400,  ouro: 170 },
  { nome: 'Elemental de Magma',    emoji: '🌋', minNivel: 21, hp: 480, atk: 68, def: 38, agi: 12, xp: 520,  ouro: 220 },
  { nome: 'Vampiro Ancestral',     emoji: '🧛', minNivel: 24, hp: 560, atk: 78, def: 40, agi: 22, xp: 680,  ouro: 290 },
  { nome: 'Hidra Menor',           emoji: '🐉', minNivel: 27, hp: 700, atk: 88, def: 48, agi: 16, xp: 850,  ouro: 370 },
  { nome: 'Arcanjo Caído',         emoji: '😈', minNivel: 30, hp: 850, atk: 100, def: 55, agi: 24, xp: 1100, ouro: 480 },
]

// lendarios: 4% de chance de aparecer no lugar do monstro normal
export const LENDARIOS = [
  { nome: 'Fenrir, o Devorador [LENDÁRIO]', emoji: '🐺', minNivel: 8,  hp: 450,  atk: 40,  def: 22, agi: 18, xp: 600,  ouro: 300 },
  { nome: 'Ignis, Fênix Ancestral [LENDÁRIO]', emoji: '🔥', minNivel: 12, hp: 700,  atk: 58,  def: 30, agi: 22, xp: 1000, ouro: 500 },
  { nome: 'Nyx, Rainha das Sombras [LENDÁRIO]', emoji: '🌑', minNivel: 18, hp: 1100, atk: 80,  def: 42, agi: 28, xp: 1800, ouro: 900 },
  { nome: 'Bahamut, Dragão Primordial [LENDÁRIO]', emoji: '🐲', minNivel: 25, hp: 1800, atk: 110, def: 60, agi: 24, xp: 3000, ouro: 1600 },
  { nome: 'Ceifador Supremo [LENDÁRIO]', emoji: '💀', minNivel: 30, hp: 2600, atk: 140, def: 75, agi: 30, xp: 5000, ouro: 2500 },
]

export function sortearLendario(nivel) {
  if (Math.random() >= 0.04) return null
  const lista = LENDARIOS.filter((x) => x.minNivel <= nivel)
  if (!lista.length) return null
  const b = lista[Math.floor(Math.random() * lista.length)]
  const f = 1 + Math.max(0, nivel - b.minNivel) * 0.05
  const hp = Math.round(b.hp * f * 0.5)
  return {
    nome: b.nome, emoji: b.emoji, lendario: true,
    hp, hpMax: hp,
    atk: Math.round(b.atk * f * 0.7), def: Math.round(b.def * f * 0.8), agi: Math.round(b.agi * f),
    xp: Math.round(b.xp * f), ouro: Math.round(b.ouro * f),
  }
}

// dungeons novas (somam as 1, 2 e 3 que ja existem)
export const DUNGEONS_EXTRA = {
  4: {
    nome: 'Fortaleza Amaldiçoada', emoji: '🏰', nivel: 15,
    salas: [m('Cavaleiro Espectral', '🏇', 380, 55, 30, 14), m('Bruxa das Cinzas', '🧙', 450, 62, 34, 18), m('Gárgula Rúnica', '🗿', 520, 70, 38, 12)],
    chefe: m('Senhor da Fortaleza', '👑', 900, 95, 50, 18),
    xp: 3000, ouro: 2200,
    drops: [{ item: 'pocao_vida_suprema', qtd: 3, chance: 1 }, { item: 'pocao_mana_suprema', qtd: 2, chance: 0.6 }, { item: 'martelo_titan', qtd: 1, chance: 0.2 }, { item: 'placas_titan', qtd: 1, chance: 0.2 }, { item: 'katana_noturna', qtd: 1, chance: 0.2 }],
  },
  5: {
    nome: 'Trono do Abismo', emoji: '🌌', nivel: 25,
    salas: [m('Guardião Carmesim', '🛡️', 700, 95, 50, 20), m('Arquimago Corrompido', '🧙', 650, 105, 45, 26), m('Algoz Eterno', '🪓', 800, 115, 60, 18)],
    chefe: m('Imperador das Sombras', '👁️', 1600, 150, 75, 28),
    xp: 8000, ouro: 6000,
    drops: [{ item: 'pocao_vida_suprema', qtd: 5, chance: 1 }, { item: 'pocao_mana_suprema', qtd: 3, chance: 0.8 }, { item: 'foice_ceifa', qtd: 1, chance: 0.18 }, { item: 'manto_sombras', qtd: 1, chance: 0.18 }],
  },
}

// tabela de drops dos monstros novos: [item, quantidade, chance 0 a 1]
export const DROPS_EXTRA = {
  'Cavaleiro Amaldiçoado': [['pocao_vida_grande', 2, 0.25], ['pocao_vida_suprema', 1, 0.06], ['katana_noturna', 1, 0.05], ['placas_titan', 1, 0.03]],
  'Basilisco': [['pocao_vida_suprema', 1, 0.08], ['pocao_mana_grande', 2, 0.20], ['armadura_escamas', 1, 0.05], ['arco_sombrio', 1, 0.04]],
  'Elemental de Magma': [['pocao_vida_suprema', 1, 0.10], ['martelo_titan', 1, 0.05], ['placas_titan', 1, 0.04], ['epico_machado_guerra', 1, 0.006]],
  'Vampiro Ancestral': [['pocao_vida_suprema', 1, 0.12], ['pocao_mana_suprema', 1, 0.10], ['manto_arcano', 1, 0.05], ['foice_ceifa', 1, 0.03], ['epico_katana_noturna', 1, 0.008]],
  'Hidra Menor': [['pocao_vida_suprema', 2, 0.15], ['martelo_titan', 1, 0.06], ['manto_sombras', 1, 0.03], ['epico_armadura_escamas', 1, 0.008], ['lendario_katana_noturna', 1, 0.002]],
  'Arcanjo Caído': [['pocao_vida_suprema', 2, 0.20], ['pocao_mana_suprema', 2, 0.15], ['foice_ceifa', 1, 0.05], ['manto_sombras', 1, 0.05], ['epico_foice_ceifa', 1, 0.01], ['lendario_manto_sombras', 1, 0.003]],

  'Fenrir, o Devorador [LENDÁRIO]': [['pocao_vida_grande', 2, 0.6], ['raro_machado_guerra', 1, 0.25], ['epico_machado_guerra', 1, 0.10], ['lendario_machado_guerra', 1, 0.03]],
  'Ignis, Fênix Ancestral [LENDÁRIO]': [['pocao_vida_suprema', 1, 0.4], ['pocao_mana_suprema', 1, 0.3], ['epico_katana_noturna', 1, 0.10], ['lendario_katana_noturna', 1, 0.03], ['lendario_armadura_escamas', 1, 0.03]],
  'Nyx, Rainha das Sombras [LENDÁRIO]': [['pocao_vida_suprema', 2, 0.5], ['epico_manto_arcano', 1, 0.12], ['lendario_cajado_arcano', 1, 0.04], ['lendario_manto_arcano', 1, 0.04]],
  'Bahamut, Dragão Primordial [LENDÁRIO]': [['pocao_vida_suprema', 3, 0.6], ['epico_martelo_titan', 1, 0.12], ['lendario_martelo_titan', 1, 0.05], ['lendario_placas_titan', 1, 0.05]],
  'Ceifador Supremo [LENDÁRIO]': [['pocao_vida_suprema', 3, 0.7], ['epico_foice_ceifa', 1, 0.12], ['lendario_foice_ceifa', 1, 0.06], ['lendario_manto_sombras', 1, 0.06]],
}
