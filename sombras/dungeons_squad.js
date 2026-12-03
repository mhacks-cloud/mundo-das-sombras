// 8 dungeons exclusivas de SQUAD (ids s1 a s8)
const LINHA = '━━━━━━━━━━━━━━'

// Números de equilíbrio (palpites, ajuste à vontade). Um valor por dungeon, de s1 a s8.
const FATOR = [0.9, 1.2, 1.55, 1.95, 2.4, 2.9, 3.5, 4.2]
const NIVEIS = [20, 25, 30, 35, 40, 45, 50, 55]
const XP = [9000, 12000, 16000, 21000, 27000, 34000, 42000, 52000]
const OURO = [6500, 8500, 11000, 14000, 18000, 23000, 29000, 36000]

// Forma base de cada monstro: [vida, ataque, defesa, agilidade]
const FORMA = {
  fraca: [600, 90, 45, 18],
  media: [680, 100, 50, 22],
  forte: [780, 112, 58, 20],
  elite: [900, 125, 62, 24],
  chefe: [1700, 150, 75, 28],
}
const ORDEM = ['fraca', 'media', 'forte', 'elite']

function monstro(nome, emoji, forma, i) {
  const [hp, atk, def, agi] = FORMA[forma]
  const f = FATOR[i]
  return {
    nome,
    emoji,
    hp: Math.round(hp * f),
    atk: Math.round(atk * f),
    def: Math.round(def * f),
    agi: agi + i * 2,
  }
}

const TEMAS = [
  { nome: 'Pântano Peçonhento', emoji: '🐊',
    salas: [['Sapo Peçonhento', '🐸'], ['Bruxa do Brejo', '🧙'], ['Crocodilo Ancestral', '🐊'], ['Espectro do Lodo', '👻']],
    chefe: ['Hidra do Brejo', '🐉'] },
  { nome: 'Minas Esquecidas', emoji: '⛏️',
    salas: [['Goblin Minerador', '👺'], ['Golem de Carvão', '🪨'], ['Morcego de Cristal', '🦇'], ['Verme das Profundezas', '🐛']],
    chefe: ['Titã de Rubi', '💎'] },
  { nome: 'Vulcão Ardente', emoji: '🌋',
    salas: [['Salamandra de Magma', '🦎'], ['Imp das Cinzas', '👹'], ['Elemental de Fogo', '🔥'], ['Dragonete Rubro', '🐲']],
    chefe: ['Ignarax, o Dragão de Magma', '🐉'] },
  { nome: 'Catedral Profana', emoji: '⛪',
    salas: [['Cultista Sombrio', '🕯️'], ['Sino Fantasma', '🔔'], ['Inquisidor Maldito', '⚔️'], ['Anjo Corrompido', '😇']],
    chefe: ['Arcebispo Profano', '💀'] },
  { nome: 'Mar Sombrio', emoji: '🌊',
    salas: [['Sereia Amaldiçoada', '🧜'], ['Polvo Abissal', '🐙'], ['Caranguejo de Obsidiana', '🦀'], ['Tubarão Fantasma', '🦈']],
    chefe: ['Kraken Eterno', '🦑'] },
  { nome: 'Cidadela de Gelo', emoji: '❄️',
    salas: [['Lobo Glacial', '🐺'], ['Guerreiro Congelado', '🥶'], ['Bruxa do Inverno', '🧊'], ['Yeti Colossal', '🦍']],
    chefe: ['Rei do Inverno', '👑'] },
  { nome: 'Reino Celestial Caído', emoji: '☁️',
    salas: [['Sentinela Dourada', '🗿'], ['Valquíria Maldita', '🦅'], ['Arconte Sombrio', '👁️'], ['Serafim Corrompido', '✨']],
    chefe: ['Arcanjo Caído', '😈'] },
  { nome: 'Trono do Vazio', emoji: '🌌',
    salas: [['Devorador de Almas', '🕳️'], ['Avatar do Caos', '🌀'], ['Cavaleiro do Vazio', '🖤'], ['Ceifador Cósmico', '💀']],
    chefe: ['Imperador do Vazio', '🌑'] },
]

export const DUNGEONS_SQUAD = {}

TEMAS.forEach((t, i) => {
  const drops = [
    { item: 'pocao_vida', qtd: 5, chance: 1 },
    { item: 'pocao_mana', qtd: 3, chance: 0.8 },
  ]
  if (i >= 3) {
    drops.push({ item: 'pocao_vida_suprema', qtd: 2, chance: 0.6 })
    drops.push({ item: 'pocao_mana_suprema', qtd: 2, chance: 0.5 })
  }
  DUNGEONS_SQUAD['s' + (i + 1)] = {
    nome: t.nome,
    emoji: t.emoji,
    nivel: NIVEIS[i],
    salas: t.salas.map(([n, e], k) => monstro(n, e, ORDEM[k], i)),
    chefe: monstro(t.chefe[0], t.chefe[1], 'chefe', i),
    xp: XP[i],
    ouro: OURO[i],
    drops,
  }
})

export function listaDungeonsSquad(TODAS) {
  const linhas = Object.entries(TODAS).map(([n, d]) => {
    const soSquad = Object.hasOwn(DUNGEONS_SQUAD, n)
    return `${soSquad ? '🛡️' : '🏰'} *${n}* ${d.emoji} ${d.nome} (nv ${d.nivel}+)`
  })
  return (
    `🛡️ *DUNGEONS DE SQUAD*\n${LINHA}\n${linhas.join('\n')}\n${LINHA}\n` +
    '🛡️ = só squad | 🏰 = também existe solo\n' +
    'Entrar: *!dungeonsquad N*\nExemplo: *!dungeonsquad s1*\n' +
    'Só o líder inicia, com 4 no squad (1 tank, 1 healer, 2 dano).'
  )
}
