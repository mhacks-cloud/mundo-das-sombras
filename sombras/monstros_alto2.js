// 20 MONSTROS NOVOS (nível 31 a 59), preenchendo os buracos entre os monstros altos.
// Vida e ataque são interpolados dos monstros que já existem; xp e ouro seguem a curva deles.

// [minNivel, vida, ataque] dos monstros já existentes
const PONTOS = [
  [30, 850, 100], [33, 1000, 108], [36, 1150, 118], [39, 1300, 128], [42, 1500, 139], [45, 1700, 150],
  [48, 1950, 162], [51, 2200, 175], [54, 2500, 188], [57, 2850, 202], [60, 3250, 216],
]

function curva(n) {
  for (let i = 0; i < PONTOS.length - 1; i++) {
    const [n1, h1, a1] = PONTOS[i]
    const [n2, h2, a2] = PONTOS[i + 1]
    if (n >= n1 && n <= n2) {
      const t = (n - n1) / (n2 - n1)
      return { hp: h1 + (h2 - h1) * t, atk: a1 + (a2 - a1) * t }
    }
  }
  return { hp: 3250, atk: 216 }
}

// papel de cada monstro: muda um pouco os números (palpites, ajuste à vontade)
const PAPEL = {
  tank: { hp: 1.15, atk: 0.9, def: 1.15, agi: -2 },
  dano: { hp: 0.9, atk: 1.12, def: 0.85, agi: 2 },
  agil: { hp: 0.95, atk: 1.0, def: 0.9, agi: 8 },
}

const LISTA = [
  ['Troll das Cavernas', '👹', 31, 'tank'],
  ['Serpente Abissal', '🐍', 32, 'dano'],
  ['Bruxo Renegado', '🧙', 34, 'dano'],
  ['Centauro Corrompido', '🐎', 35, 'agil'],
  ['Gigante de Pedra', '🗿', 37, 'tank'],
  ['Fênix Sombria', '🔥', 38, 'dano'],
  ['Sentinela de Ferro', '🤖', 40, 'tank'],
  ['Quimera Alada', '🦅', 41, 'agil'],
  ['Mantícora Real', '🦁', 43, 'dano'],
  ['Ogro Berserker', '🪓', 44, 'tank'],
  ['Carrasco Fantasma', '👻', 46, 'dano'],
  ['Polvo Gigante', '🐙', 47, 'tank'],
  ['Escorpião Colossal', '🦂', 49, 'agil'],
  ['Feiticeiro Profano', '🔮', 50, 'dano'],
  ['Dragão de Gelo Ancião', '❄️', 52, 'dano'],
  ['Golem de Lava', '🌋', 53, 'tank'],
  ['Lorde Vampiro', '🧛', 55, 'dano'],
  ['Behemoth Selvagem', '🦏', 56, 'tank'],
  ['Dracolich Faminto', '🐲', 58, 'dano'],
  ['Serafim Caído', '😈', 59, 'dano'],
]

export const MONSTROS_ALTO2 = LISTA.map(([nome, emoji, n, p]) => {
  const c = curva(n)
  const r = PAPEL[p]
  return {
    nome,
    emoji,
    minNivel: n,
    hp: Math.round(c.hp * r.hp),
    atk: Math.round(c.atk * r.atk),
    def: Math.round(c.atk * 0.6 * r.def),
    agi: Math.round(18 + (n - 30) * 0.5 + r.agi),
    xp: Math.round(1600 * Math.pow(1.07, n - 36)),
    ouro: Math.round(780 * Math.pow(1.07, n - 36)),
  }
})

// materiais de forja que já existem no jogo (só solta o que existir no ITENS)
const MAT = {
  baixo: ['cristal_sombrio', 'essencia_espectral', 'fragmento_obsidiana', 'chama_infernal'],
  medio: ['gema_rubi', 'gema_safira', 'runa_torre', 'chifre_demonio', 'selo_demoniaco', 'nucleo_golem'],
  alto: ['estrela_caida', 'diamante_negro', 'coracao_titan', 'coroa_quebrada'],
}

export function registrarMonstrosAlto2(TABELA, ITENS) {
  MONSTROS_ALTO2.forEach((mon, i) => {
    TABELA[mon.nome] ??= []
    const add = (item, qtd, chance) => {
      if (!ITENS[item]) return
      if (!TABELA[mon.nome].some((d) => d[0] === item)) TABELA[mon.nome].push([item, qtd, chance])
    }
    add('pocao_vida_suprema', 1, 0.2)
    add('pocao_mana_suprema', 1, 0.15)
    const n = mon.minNivel
    const lista = n >= 52 ? [...MAT.alto, ...MAT.medio.slice(0, 2)] : n >= 42 ? MAT.medio : [...MAT.baixo, ...MAT.medio.slice(0, 2)]
    const ch = n >= 52 ? 0.06 : 0.1
    add(lista[i % lista.length], 1, ch)
    add(lista[(i + 2) % lista.length], 1, ch)
  })
}
