export const NIVEL_MAX = 60
export const INV_MAX = 30
export const GANHO_OURO = 0.25
export const CRESCIMENTO = { hp: 15, atk: 3, def: 1 }

export function xpNec(n) { return Math.round(50 * n * Math.pow(n, 1.5)) }
export function custoCura(nivel) { return 10 + nivel * 2 }
export function valorVenda(it) { return Math.round(8 * it.tier * RARIDADES[it.rar].venda) }

export const CLASSES = {
  guerreiro: {
    emoji: '🛡️', hp: 120, atk: 12, def: 6, crit: 0.05, reducao: 0.15, penetra: 0,
    hab: { nome: 'Golpe Brutal', mult: 2.2, cd: 3 },
    desc: 'Tanque: muita vida e recebe 15% menos dano.',
  },
  mago: {
    emoji: '🔮', hp: 90, atk: 18, def: 3, crit: 0.05, reducao: 0, penetra: 0.3,
    hab: { nome: 'Bola de Fogo', mult: 2.8, cd: 4 },
    desc: 'Dano alto e ignora 30% da defesa inimiga.',
  },
  ladino: {
    emoji: '🗡️', hp: 100, atk: 14, def: 4, crit: 0.25, reducao: 0, penetra: 0,
    hab: { nome: 'Golpe Furtivo', mult: 2.0, cd: 3 },
    desc: '25% de chance de crítico (dano dobrado).',
  },
  arqueiro: {
    emoji: '🏹', hp: 95, atk: 15, def: 3, crit: 0.1, reducao: 0, penetra: 0, esquiva: 0.2,
    hab: { nome: 'Chuva de Flechas', mult: 2.3, cd: 3 },
    desc: '20% de chance de esquivar de cada ataque.',
  },
  curandeiro: {
    emoji: '💉', hp: 105, atk: 11, def: 5, crit: 0.05, reducao: 0, penetra: 0, regen: 0.03,
    hab: { nome: 'Luz Divina', mult: 1.8, cd: 3, cura: 0.12 },
    desc: 'Regenera vida a cada turno e cura ao usar a habilidade.',
  },
  apostador: {
    emoji: '🎰', hp: 100, atk: 13, def: 4, crit: 0.08, reducao: 0, penetra: 0,
    hab: { nome: 'Tigrinho', mult: 4, cd: 3, chance: 0.55, falha: 0.5 },
    desc: 'Habilidade na sorte: 55% de dar 4x de dano, senão quase nada.',
  },
  vampiro: {
    emoji: '🧛', hp: 100, atk: 14, def: 4, crit: 0.05, reducao: 0, penetra: 0, vampiro: 0.2,
    hab: { nome: 'Mordida Sombria', mult: 2, cd: 3 },
    desc: 'Recupera 20% do dano que causa em vida.',
  },
  cobrador: {
    emoji: '💼', hp: 110, atk: 12, def: 5, crit: 0.05, reducao: 0, penetra: 0, ouroBonus: 0.35,
    hab: { nome: 'Cobrança Judicial', mult: 2, cd: 3 },
    desc: 'Ganha 35% mais moedas dos monstros.',
  },
}

export const RARIDADES = [
  { nome: 'Comum', emoji: '⚪', mult: 1, peso: 600, venda: 1 },
  { nome: 'Incomum', emoji: '🟢', mult: 1.4, peso: 250, venda: 2 },
  { nome: 'Raro', emoji: '🔵', mult: 1.9, peso: 110, venda: 5 },
  { nome: 'Épico', emoji: '🟣', mult: 2.6, peso: 35, venda: 12 },
  { nome: 'Lendário', emoji: '🟠', mult: 3.6, peso: 5, venda: 30 },
]

export const SLOTS = ['arma', 'armadura', 'amuleto']

export const NOMES = {
  arma: ['Graveto afiado', 'Faca de pão', 'Espada de aço', 'Lâmina falida', 'Katana do azar', 'Excalibur do Tigrinho', 'Foice do Crash', 'Cetro do Rei Falido'],
  armadura: ['Camisa de time', 'Jaqueta de couro', 'Cota de malha', 'Armadura de lata', 'Couraça do crash', 'Manto do Jackpot', 'Veste do Abismo', 'Manto do Rei Falido'],
  amuleto: ['Pé de coelho', 'Moeda furada', 'Trevo de 4 folhas', 'Dado viciado', 'Ficha de ouro', 'Olho do Tigrinho', 'Relíquia do Crash', 'Coroa do Rei Falido'],
}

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

const FATORES = [0.85, 1, 1.15]

function zona(nome, emoji, nivelMin, tier, lista, chefe) {
  return {
    nome, emoji, nivelMin, tier,
    monstros: lista.map(([n, e], i) => monstro(nivelMin, n, e, FATORES[i])),
    chefe: monstro(nivelMin, chefe[0], chefe[1], 1.25),
  }
}

export const ZONAS = [
  zona('Beco do Pix', '🏚️', 1, 1, [['Rato gigante', '🐀'], ['Pombo mafioso', '🐦'], ['Tiozão do pix', '👴']], ['Rei dos Ratos', '🐁']),
  zona('Cassino Abandonado', '🎰', 4, 2, [['Crupiê zumbi', '🧟'], ['Segurança fantasma', '👻'], ['Caça-níquel possuído', '🤖']], ['Dono do Cassino', '🎩']),
  zona('Esgoto da Falência', '🐊', 8, 3, [['Jacaré de esgoto', '🐊'], ['Cobrador de dívidas', '💼'], ['Rato mutante', '☣️']], ['Hidra do Esgoto', '🐍']),
  zona('Delegacia Corrupta', '🚔', 13, 4, [['Policial corrupto', '👮'], ['Tropa de choque', '🛡️'], ['Delegado do bicho', '🕵️']], ['Chefe da Milícia', '🔫']),
  zona('Cofre do Banco', '🏦', 19, 5, [['Gerente do banco', '🧑‍💼'], ['Cofre vivo', '🔒'], ['Hacker do pix', '💻']], ['Dono do Banco', '💰']),
  zona('Covil do Tigrinho', '🐯', 26, 6, [['Gato da sorte', '🐱'], ['Tigrinho de ouro', '🐯'], ['Cambista sombrio', '🥷']], ['Tigrinho Supremo', '🐅']),
  zona('Abismo do Crash', '🕳️', 36, 7, [['Sombra do prejuízo', '🌑'], ['Anjo caído do crash', '😈'], ['Verme do abismo', '🪱']], ['Devorador de Saldos', '👹']),
  zona('Trono dos Falidos', '👑', 48, 8, [['Cavaleiro falido', '🤺'], ['Mago do jackpot', '🧙'], ['Dragão da falência', '🐉']], ['Rei dos Falidos', '👑']),
]
