// MDS V2 - CONTEÚDO NOVO: monstros (nível 62 a 100), materiais, drops, equipamentos e selas.
// Este arquivo só tem DADOS e funções que recebem ITENS/TABELA por parâmetro
// (assim não cria import circular com batalha.js / dropes.js).

// ---------- reinos ----------
export const REINOS = [
  { id: 1, nome: 'Terras Cinzentas', emoji: '🌫️', de: 61, ate: 70, tier: 70,
    mats: [['cinza_ancestral', 'Cinza Ancestral', '🌫️'], ['osso_titanico', 'Osso Titânico', '🦴'], ['selo_cinzento', 'Selo Cinzento', '🪬']] },
  { id: 2, nome: 'Abismo Cristalino', emoji: '🔱', de: 71, ate: 80, tier: 80,
    mats: [['lasca_abissal', 'Lasca Abissal', '🔹'], ['cristal_profundo', 'Cristal Profundo', '💠'], ['perola_abissal', 'Pérola Abissal', '🫧']] },
  { id: 3, nome: 'Reino Caído', emoji: '⭐', de: 81, ate: 90, tier: 90,
    mats: [['pluma_celeste', 'Pluma Celeste', '🪶'], ['ferro_estelar', 'Ferro Estelar', '✴️'], ['coroa_serafica', 'Coroa Serafica', '👑']] },
  { id: 4, nome: 'Vazio Primordial', emoji: '🕳️', de: 91, ate: 100, tier: 100,
    mats: [['fragmento_vazio', 'Fragmento do Vazio', '🌑'], ['essencia_primordial', 'Essência Primordial', '🔮'], ['nucleo_vazio', 'Núcleo do Vazio', '⚫']] },
]

// ---------- monstros ----------
// [nome, emoji, papel]; o nível é 62, 64, ... 100. Cada 5º é chefe do reino.
const LISTA = [
  ['Sentinela de Cinzas', '🌫️', 'tank'], ['Wyvern Cinzenta', '🐲', 'dano'], ['Ogro das Cinzas', '👹', 'tank'],
  ['Espectro Calcinado', '👻', 'agil'], ['Rei das Cinzas', '👑', 'chefe'],
  ['Kraken de Cristal', '🦑', 'tank'], ['Sereia Abissal', '🧜', 'dano'], ['Golem Prismático', '💠', 'tank'],
  ['Leviatã Jovem', '🐋', 'dano'], ['Senhor do Abismo', '🔱', 'chefe'],
  ['Anjo Sombrio', '😈', 'dano'], ['Centurião Estelar', '⭐', 'tank'], ['Grifo Eclipsado', '🦅', 'agil'],
  ['Querubim Corrompido', '👼', 'dano'], ['Arcanjo da Ruína', '⚜️', 'chefe'],
  ['Devorador de Luz', '🌑', 'dano'], ['Horror Primordial', '🐙', 'tank'], ['Ceifador Dimensional', '⏳', 'agil'],
  ['Dragão do Vazio', '🐉', 'dano'], ['Entidade do Vazio', '🕳️', 'chefe'],
]
const PAPEL = {
  tank: { hp: 1.15, atk: 0.9, def: 1.15, agi: -2 },
  dano: { hp: 0.9, atk: 1.12, def: 0.85, agi: 2 },
  agil: { hp: 0.95, atk: 1.0, def: 0.9, agi: 8 },
  chefe: { hp: 1.3, atk: 1.15, def: 1.1, agi: 4, rec: 1.5 },
}

export const MONSTROS_V2 = LISTA.map(([nome, emoji, p], i) => {
  const n = 62 + i * 2
  const t = n - 60
  const r = PAPEL[p]
  const hp = 3250 * Math.pow(1.032, t)
  const atk = 216 + 4.2 * t
  return {
    nome, emoji, minNivel: n, chefeReino: p === 'chefe',
    hp: Math.round(hp * r.hp),
    atk: Math.round(atk * r.atk),
    def: Math.round(atk * 0.6 * r.def),
    agi: Math.round(18 + (n - 30) * 0.5 + r.agi),
    xp: Math.round((100 * Math.pow(n, 1.5) / 6.5) * (r.rec || 1)), // ~1/6,5 do XP de um nível
    ouro: Math.round((100 * Math.pow(n, 1.5) / 6.5) * 0.48 * (r.rec || 1)),
  }
})
export const reinoDe = (n) => REINOS.find((r) => n >= r.de && n <= r.ate)

// ---------- selas de montaria ----------
export const SELAS = [
  ['sela_grifo', 'Sela de Grifo', '🦅'], ['sela_pantera', 'Sela de Pantera Sombria', '🐆'],
  ['sela_wyvern', 'Sela de Wyvern', '🐲'], ['sela_dragao', 'Sela de Dragão Ancestral', '🐉'],
  ['sela_fenix', 'Sela de Fênix do Vazio', '🔥'],
]

// ---------- equipamentos genéricos por tier ----------
const SLOTS = ['arma', 'armadura', 'elmo', 'botas', 'colar', 'anel']
const NOMES = {
  70: { arma: ['Lâmina Cinzenta', '🗡️'], armadura: ['Armadura de Cinzas', '🛡️'], elmo: ['Elmo do Rei Cinzento', '⛑️'], botas: ['Botas de Cinzas', '🥾'], colar: ['Colar de Ossos Titânicos', '📿'], anel: ['Anel do Selo Cinzento', '💍'] },
  80: { arma: ['Tridente Abissal', '🔱'], armadura: ['Couraça de Cristal Profundo', '🛡️'], elmo: ['Elmo Prismático', '⛑️'], botas: ['Botas das Marés', '🥾'], colar: ['Colar de Pérolas Abissais', '📿'], anel: ['Anel do Leviatã', '💍'] },
  90: { arma: ['Espada Serafica', '⚔️'], armadura: ['Armadura Estelar', '🛡️'], elmo: ['Auréola Caída', '👼'], botas: ['Botas de Plumas Celestes', '🥾'], colar: ['Colar do Arcanjo', '📿'], anel: ['Anel da Coroa Serafica', '💍'] },
  100: { arma: ['Lâmina do Vazio', '🌌'], armadura: ['Armadura Primordial', '🛡️'], elmo: ['Elmo do Vazio', '⛑️'], botas: ['Botas Dimensionais', '🥾'], colar: ['Colar da Entidade', '📿'], anel: ['Anel do Núcleo Negro', '💍'] },
}
const BONUS = {
  70: { arma: 190, armadura: 160, elmo: 60, botas: 520, colar: 40, anel: 18 },
  80: { arma: 250, armadura: 210, elmo: 80, botas: 720, colar: 58, anel: 27 },
  90: { arma: 320, armadura: 270, elmo: 105, botas: 950, colar: 80, anel: 38 },
  100: { arma: 400, armadura: 340, elmo: 135, botas: 1250, colar: 105, anel: 52 },
}
const OURO_TIER = { 70: 150000, 80: 300000, 90: 550000, 100: 900000 }
// quantidades de [comum, médio, raro] por peça
const QTD = { arma: [20, 8, 2], armadura: [20, 8, 2], elmo: [10, 4, 1], botas: [10, 4, 1], colar: [8, 6, 1], anel: [0, 5, 1] }
const MULT_OURO = { arma: 1, armadura: 1, elmo: 0.5, botas: 0.5, colar: 0.6, anel: 0.6 }
const SUFIXO_CLASSE = { 80: 'Ascendido', 90: 'Primordial', 100: 'do Vazio' }
const BONUS_CLASSE = { 80: { arma: 330, armadura: 270 }, 90: { arma: 410, armadura: 330 }, 100: { arma: 500, armadura: 400 } }
const PROGRESSAO_CLASSE = { 80: 1.10, 90: 1.25, 100: 1.40 }

export const chaveGen = (slot, tier) => `${slot}_v2_${tier}`
export const chaveClasse = (classe, slot, tier) => `${slot}_${classe}_v2_${tier}`

// RECEITAS: chave -> { ouro, mats, tier }
export const RECEITAS_V2 = {}

function reinoDoTier(tier) { return REINOS.find((r) => r.tier === tier) }

export function registrarItensV2(ITENS) {
  // materiais
  for (const r of REINOS) {
    for (const [k, nome, emoji] of r.mats) {
      if (!ITENS[k]) ITENS[k] = { nome, emoji, tipo: 'material', preco: 800 * r.id, nivel: 1, exclusivo: true }
    }
  }
  for (const [k, nome, emoji] of SELAS) {
    if (!ITENS[k]) ITENS[k] = { nome, emoji, tipo: 'material', preco: 0, nivel: 1, exclusivo: true }
  }
  // equipamentos genéricos
  for (const tier of [70, 80, 90, 100]) {
    const reino = reinoDoTier(tier)
    const [c, m, rr] = reino.mats.map((x) => x[0])
    for (const slot of SLOTS) {
      const k = chaveGen(slot, tier)
      const [nome, emoji] = NOMES[tier][slot]
      const bonus = BONUS[tier][slot]
      const nivel = tier - 5
      if (!ITENS[k]) ITENS[k] = { nome, emoji, tipo: slot, bonus, preco: 0, nivel, forja: true, ...(slot === 'armadura' ? { peso: 3 } : {}) }
      const [qc, qm, qr] = QTD[slot]
      const mats = {}
      if (qc) mats[c] = qc
      mats[m] = qm
      mats[rr] = qr
      RECEITAS_V2[k] = { ouro: Math.round(OURO_TIER[tier] * MULT_OURO[slot]), mats, tier }
    }
  }
  // equipamentos de classe (copiados do último nível 70 de cada classe, com nome novo)
  const classes = new Set(Object.values(ITENS).filter((x) => x.classe && typeof x.classe === 'string').map((x) => x.classe))
  for (const classe of classes) {
    for (const slot of ['arma', 'armadura']) {
      const base = Object.values(ITENS)
        .filter((x) => x.classe === classe && x.tipo === slot && x.nivel <= 70 && x.exclusivo)
        .sort((a, b) => b.nivel - a.nivel || (b.bonus + (b.int || 0)) - (a.bonus + (a.int || 0)))[0]
      if (!base) continue
      for (const tier of [80, 90, 100]) {
        const k = chaveClasse(classe, slot, tier)
        if (!ITENS[k]) {
          const magico = classe === 'mago' || classe === 'necromante'
          const total = Math.max(BONUS_CLASSE[tier][slot], Math.round((base.bonus + (slot === 'arma' ? (base.int || 0) : 0)) * PROGRESSAO_CLASSE[tier]))
          const bonus = magico && slot === 'arma' ? Math.round(total * 0.6) : total
          const int = magico ? (slot === 'arma' ? total - bonus : Math.round(total * 0.2)) : 0
          ITENS[k] = {
            nome: `${base.nome.replace(/\s*\[[^\]]+\]/g, '')} ${SUFIXO_CLASSE[tier]}`, emoji: base.emoji, tipo: slot,
            bonus, ...(int ? { int } : {}), ...(magico && slot === 'arma' ? { magica: true } : {}),
            preco: 0, nivel: tier - 5, forja: true, exclusivo: true,
            classe, classeNome: base.classeNome || classe,
          }
        }
        const reino = reinoDoTier(tier)
        const [c, m, rr] = reino.mats.map((x) => x[0])
        RECEITAS_V2[k] = {
          ouro: Math.round(OURO_TIER[tier] * 1.3),
          mats: { [c]: 25, [m]: 10, [rr]: 3 }, tier, classe,
        }
      }
    }
  }
}

// ---------- drops ----------
export function registrarDropsV2(ITENS, TABELA) {
  registrarItensV2(ITENS)
  const add = (mon, item, qtd, chance) => {
    if (!ITENS[item]) return
    TABELA[mon] ??= []
    if (!TABELA[mon].some((d) => d[0] === item)) TABELA[mon].push([item, qtd, chance])
  }
  for (const m of MONSTROS_V2) {
    const reino = reinoDe(m.minNivel)
    const [c, md, rr] = reino.mats.map((x) => x[0])
    const chefe = m.chefeReino
    add(m.nome, 'pocao_vida_suprema', 2, 0.3)
    add(m.nome, 'pocao_mana_suprema', 2, 0.2)
    add(m.nome, c, chefe ? 3 : 1, chefe ? 0.8 : 0.4)
    add(m.nome, md, chefe ? 2 : 1, chefe ? 0.6 : 0.16)
    add(m.nome, rr, 1, chefe ? 0.2 : 0.035)
    add(m.nome, 'estrela_caida', 1, chefe ? 0.03 : 0.006)
    add(m.nome, 'diamante_negro', 1, chefe ? 0.1 : 0.02)
    // selas: só nos reinos altos
    if (reino.id === 1) add(m.nome, 'sela_wyvern', 1, chefe ? 0.05 : 0.012)
    if (reino.id === 2 || reino.id === 3) add(m.nome, 'sela_dragao', 1, chefe ? 0.04 : 0.008)
    if (reino.id === 4) add(m.nome, 'sela_fenix', 1, chefe ? 0.04 : 0.007)
  }
  // selas de montarias intermediárias nos monstros que já existem
  for (const n of ['Quimera Alada', 'Mantícora Real']) add(n, 'sela_grifo', 1, 0.02)
  for (const n of ['Lorde Vampiro', 'Carrasco Fantasma']) add(n, 'sela_pantera', 1, 0.015)
}
