// MONSTROS DE NÍVEL ALTO (33 a 60) para o !cacar
// m(nome, emoji, nivel minimo, hp, atk, def, agi, xp, ouro)
const m = (nome, emoji, minNivel, hp, atk, def, agi, xp, ouro) => ({
  nome, emoji, minNivel, hp, atk, def, agi, xp, ouro
})

export const MONSTROS_ALTO = [
  m('Gárgula Ancestral', '🗿', 33, 1000, 108, 60, 20, 1300, 560),
  m('Lobisomem Alfa', '🐺', 36, 1150, 118, 66, 30, 1600, 700),
  m('Golem de Cristal', '💎', 39, 1300, 128, 73, 14, 2000, 880),
  m('Naga Rainha', '🐍', 42, 1500, 139, 80, 28, 2500, 1100),
  m('Cavaleiro do Abismo', '🌑', 45, 1700, 150, 88, 26, 3100, 1400),
  m('Dragão Jovem de Fogo', '🐲', 48, 1950, 162, 96, 30, 3800, 1750),
  m('Lich Ancião', '💀', 51, 2200, 175, 104, 28, 4600, 2200),
  m('Hidra Rubra', '🐉', 54, 2500, 188, 112, 30, 5600, 2700),
  m('Titã Corrompido', '👹', 57, 2850, 202, 121, 24, 6800, 3300),
  m('Arauto do Caos', '👁️', 60, 3250, 216, 130, 34, 8200, 4000)
]

// [item, chance de 0 a 1] que todo monstro desta lista pode soltar
const DROPS = [
  ['pocao_vida_suprema', 0.25],
  ['pocao_mana_suprema', 0.2]
]

export function registrarMonstrosAlto(TABELA) {
  for (const mon of MONSTROS_ALTO) {
    TABELA[mon.nome] ??= []
    for (const [item, chance] of DROPS) {
      if (!TABELA[mon.nome].some((d) => d[0] === item)) TABELA[mon.nome].push([item, 1, chance])
    }
  }
}
