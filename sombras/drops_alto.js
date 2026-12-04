// EQUIPAMENTOS DOS 10 MONSTROS ALTOS (nível 33 a 60). Neutros e muito raros.
// Teste: DROP_TESTE=1 node index.js  (chances x50)
const MULT = process.env.DROP_TESTE === '1' ? 50 : 1

// [monstro, nível, chance de cada item, [chave, nome, emoji] da arma, [chave, nome, emoji] da armadura]
export const DROPS_ALTO = [
  { monstro: 'Gárgula Ancestral', nivel: 33, chance: 0.015,
    arma: ['garra_gargula', 'Garra da Gárgula Ancestral', '🪨'], arm: ['carapaca_gargula', 'Carapaça de Pedra Antiga', '🗿'] },
  { monstro: 'Lobisomem Alfa', nivel: 36, chance: 0.014,
    arma: ['presa_lobisomem', 'Presa do Lobisomem Alfa', '🐺'], arm: ['pele_lobisomem', 'Pele do Lobisomem Alfa', '🐾'] },
  { monstro: 'Golem de Cristal', nivel: 39, chance: 0.013,
    arma: ['estilhaco_cristal', 'Estilhaço de Cristal Vivo', '💎'], arm: ['casca_cristal', 'Casca de Cristal Vivo', '🔷'] },
  { monstro: 'Naga Rainha', nivel: 42, chance: 0.012,
    arma: ['aguilhao_naga', 'Aguilhão da Naga Rainha', '🐍'], arm: ['pele_serpente', 'Pele de Serpente Real', '🐲'] },
  { monstro: 'Cavaleiro do Abismo', nivel: 45, chance: 0.010,
    arma: ['gladio_abismo', 'Gládio do Abismo', '⚔️'], arm: ['armadura_abismo', 'Armadura do Cavaleiro do Abismo', '🛡️'] },
  { monstro: 'Dragão Jovem de Fogo', nivel: 48, chance: 0.009,
    arma: ['presa_ignea', 'Presa Ígnea do Dragão Jovem', '🔥'], arm: ['armadura_brasa', 'Armadura de Brasa Viva', '🌋'] },
  { monstro: 'Lich Ancião', nivel: 51, chance: 0.008,
    arma: ['filacterio_lich', 'Filactério do Lich Ancião', '💀'], arm: ['vestes_lich', 'Vestes Necrofágicas', '☠️'] },
  { monstro: 'Hidra Rubra', nivel: 54, chance: 0.006,
    arma: ['dente_hidra', 'Dente da Hidra Rubra', '🐉'], arm: ['carapaca_hidra', 'Carapaça da Hidra Rubra', '🩸'] },
  { monstro: 'Titã Corrompido', nivel: 57, chance: 0.005,
    arma: ['punho_tita', 'Punho do Titã Corrompido', '👹'], arm: ['armadura_tita', 'Armadura do Titã Corrompido', '🛡️'] },
  { monstro: 'Arauto do Caos', nivel: 60, chance: 0.004,
    arma: ['reliquia_arauto', 'Relíquia do Arauto do Caos', '🌀'], arm: ['armadura_arauto', 'Armadura do Arauto do Caos', '⚫'] },
]

export function registrarDropsAlto(ITENS, TABELA) {
  for (const d of DROPS_ALTO) {
    const bArma = Math.round(2.4 * d.nivel)
    const bArm = Math.round(1.75 * d.nivel)
    const defs = [
      [d.arma, 'arma', bArma],
      [d.arm, 'armadura', bArm],
    ]
    for (const [[k, nome, emoji], tipo, bonus] of defs) {
      if (!ITENS[k]) ITENS[k] = { nome, emoji, tipo, bonus, preco: bonus * 250, nivel: d.nivel, exclusivo: true }
      TABELA[d.monstro] ??= []
      if (!TABELA[d.monstro].some((x) => x[0] === k)) {
        TABELA[d.monstro].push([k, 1, Math.min(1, d.chance * MULT)])
      }
    }
  }
}
