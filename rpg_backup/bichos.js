import { ZONAS, xpNec, GANHO_OURO } from './dados.js'

function monstro(L, nome, emoji, f) {
  const atkJ = 14 + (L - 1) * 3
  const hpJ = 105 + (L - 1) * 15
  const defJ = 4.5 + (L - 1)
  const xp = Math.max(5, Math.round((xpNec(L) / 15) * f))
  return {
    nome, emoji,
    hp: Math.round(atkJ * 7 * f),
    atk: Math.round((defJ / 2 + hpJ / 11) * f),
    def: Math.round(defJ * 0.9 * f),
    xp,
    ouro: Math.max(3, Math.round(xp * GANHO_OURO)),
  }
}

const ESQUISITOS = [
  [['Sacola plástica sentiente', '🛍️'], ['Pizza com olhos', '🍕'], ['Poste que sussurra dívidas', '📡']],
  [['Dado de 7 lados', '🎲'], ['Ficha que rola sozinha', '🪙'], ['Carta curinga carnívora', '🃏']],
  [['Privada dimensional', '🚽'], ['Bolha de gosma falante', '🫧'], ['Barata de terno', '🪳']],
  [['Algema viva', '⛓️'], ['Boletim de ocorrência assombrado', '📄'], ['Viatura sem motorista', '🚓']],
  [['Fila infinita', '🧍'], ['Cartão de crédito mordedor', '💳'], ['Cofrinho de porco demoníaco', '🐷']],
  [['Gato sem rosto', '😼'], ['Notificação de aposta', '📲'], ['Tigrinho de três cabeças', '🐯']],
  [['Olho que pisca seu saldo', '👁️'], ['Gráfico caindo', '📉'], ['Eco da sua última aposta', '🔊']],
  [['Trono mastigador', '🪑'], ['Espelho do seu ex-saldo', '🪞'], ['Fantasma do FGTS', '👻']],
]
const FATORES = [0.9, 1.05, 1.2]

ESQUISITOS.forEach((lista, i) => {
  const z = ZONAS[i]
  if (!z) return
  lista.forEach(([n, e], j) => z.monstros.push(monstro(z.nivelMin, n, e, FATORES[j])))
})
