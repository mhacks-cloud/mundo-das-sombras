// DUNGEONS NOVAS (6, 7 e 8). Mude FORCA para deixar tudo mais facil ou mais dificil.
const FORCA = 0.8

const m = (nome, emoji, hp, atk, def, agi) => ({
  nome, emoji,
  hp: Math.round(hp * FORCA),
  atk: Math.round(atk * FORCA),
  def: Math.round(def * FORCA),
  agi
})

export const DUNGEONS_NOVAS = {
  6: {
    nome: 'Cidadela dos Condenados', emoji: '⛓️', nivel: 35,
    salas: [
      m('Carrasco Eterno', '⚰️', 1100, 150, 70, 22),
      m('Necromante Ancestral', '🧙', 1000, 170, 65, 28),
      m('Colosso de Ossos', '🦴', 1500, 160, 90, 14)
    ],
    chefe: m('Rei Lich Ancestral', '👑', 3500, 230, 100, 30),
    xp: 20000, ouro: 14000,
    drops: [
      { item: 'pocao_vida_suprema', qtd: 5, chance: 1 },
      { item: 'pocao_mana_suprema', qtd: 3, chance: 0.8 },
      { item: 'ovo_pet_raro', qtd: 1, chance: 0.2 },
      { item: 'ovo_pet_epico', qtd: 1, chance: 0.08 },
      { item: 'epico_foice_ceifa', qtd: 1, chance: 0.06 },
      { item: 'epico_martelo_titan', qtd: 1, chance: 0.06 },
      { item: 'epico_katana_noturna', qtd: 1, chance: 0.06 }
    ]
  },
  7: {
    nome: 'Coração do Vulcão Negro', emoji: '🌋', nivel: 45,
    salas: [
      m('Golem Magmático', '🌋', 1800, 200, 110, 16),
      m('Serpente de Cinzas', '🐍', 1500, 240, 95, 38),
      m('Titã Ardente', '🔥', 2300, 225, 125, 20)
    ],
    chefe: m('Behemoth Rubro', '🐲', 6000, 300, 150, 28),
    xp: 45000, ouro: 32000,
    drops: [
      { item: 'pocao_vida_suprema', qtd: 6, chance: 1 },
      { item: 'pocao_mana_suprema', qtd: 4, chance: 0.9 },
      { item: 'ovo_pet_epico', qtd: 1, chance: 0.15 },
      { item: 'epico_manto_arcano', qtd: 1, chance: 0.08 },
      { item: 'lendario_foice_ceifa', qtd: 1, chance: 0.03 },
      { item: 'lendario_martelo_titan', qtd: 1, chance: 0.03 },
      { item: 'lendario_katana_noturna', qtd: 1, chance: 0.03 }
    ]
  },
  8: {
    nome: 'Abismo do Esquecimento', emoji: '🕳️', nivel: 55,
    salas: [
      m('Guardião do Vazio', '🕳️', 2800, 270, 150, 28),
      m('Devorador de Mundos', '👁️', 2600, 310, 135, 34),
      m('Arconte Sem Rosto', '🎭', 3300, 290, 165, 26)
    ],
    chefe: m('Deus Esquecido', '☠️', 10000, 400, 200, 34),
    xp: 100000, ouro: 70000,
    drops: [
      { item: 'pocao_vida_suprema', qtd: 8, chance: 1 },
      { item: 'pocao_mana_suprema', qtd: 5, chance: 1 },
      { item: 'ovo_pet_epico', qtd: 1, chance: 0.3 },
      { item: 'lendario_cajado_arcano', qtd: 1, chance: 0.02 },
      { item: 'lendario_manto_arcano', qtd: 1, chance: 0.02 },
      { item: 'lendario_armadura_escamas', qtd: 1, chance: 0.02 },
      { item: 'lendario_placas_titan', qtd: 1, chance: 0.02 },
      { item: 'lendario_manto_sombras', qtd: 1, chance: 0.02 }
    ]
  }
}
