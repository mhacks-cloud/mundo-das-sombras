// MDS CORROMPIDOS - bichos corrompidos na !cacar, nivel maximo 200 e materiais pra aprimorar equipamento ate +30
// Ajuste so os numeros daqui de cima.
import { ITENS } from './loja.js'
import { todosJogadores, salvar } from './banco.js'
import { xpParaProximoNivel } from './config.js'

// ===== AJUSTES =====
export const NIVEL_MAX = 200
globalThis.__NIVEL_MAX = NIVEL_MAX
const NIVEL_MIN = 100      // a partir daqui os corrompidos podem aparecer na !cacar
const CHANCE = 0.30        // chance de a cacada virar um corrompido (30%)
const VIDA = 6, VIDA_POR_TIER = 0.5          // vida = ataque do jogador x (6 + tier x 0.5)
const DANO = 0.14, DANO_POR_TIER = 0.012    // dano por golpe = % da vida maxima do jogador
const XP_PCT = 0.04                          // xp = 4% de um nivel (x bonus do tier)

// [nome, emoji, nivel minimo]
const TIPOS = [
  ['Lobo Corrompido', '🐺', 100], ['Aranha Corrompida', '🕷️', 108], ['Golem Corrompido', '🗿', 116],
  ['Serpente Corrompida', '🐍', 124], ['Cavaleiro Corrompido', '⚔️', 132], ['Grifo Corrompido', '🦅', 140],
  ['Ogro Corrompido', '🧌', 148], ['Bruxa Corrompida', '🧙', 156], ['Dragão Corrompido', '🐲', 164],
  ['Hidra Corrompida', '🐉', 172], ['Titã Corrompido', '👹', 180], ['Arauto da Corrupção', '👁️', 190],
]

// materiais novos (entram no jogo sozinhos)
ITENS.essencia_corrompida ??= { nome: 'Essência Corrompida', emoji: '☣️', tipo: 'material', preco: 800, nivel: 1 }
ITENS.nucleo_corrompido ??= { nome: 'Núcleo Corrompido', emoji: '🟣', tipo: 'material', preco: 6000, nivel: 1 }


// ===== EQUIPAMENTO CORROMPIDO: uma arma e uma armadura por classe + 4 pecas pra todas =====
// ajuste aqui os numeros (o melhor equipamento de classe que ja existia e 500 de arma, fator 1.7)
const ARMA_BONUS = 900, ARMADURA_BONUS = 720, FATOR = 1.9, NIVEL_EQUIP = 100
const CHANCE_ARMA = 0.03, CHANCE_ARMADURA = 0.03, CHANCE_GERAL = 0.02
const INT_POR_BONUS = 0.65 // mago e necromante: INT da arma = bonus x isto (a armadura leva 60% disso)
const CLASSES = {
  guerreiro: ['Guerreiro', '⚔️', '🛡️', 'Espada da Ruína Corrompida', 'Couraça da Ruína Corrompida'],
  mago: ['Mago', '🔮', '🧙', 'Cajado do Vazio Corrompido', 'Manto do Vazio Corrompido'],
  assassino: ['Assassino', '🗡️', '🥷', 'Adaga da Peste Corrompida', 'Traje da Peste Corrompida'],
  arqueiro: ['Arqueiro', '🏹', '🦺', 'Arco da Praga Corrompido', 'Colete da Praga Corrompida'],
  paladino: ['Paladino', '🔨', '🛡️', 'Martelo da Luz Corrompida', 'Armadura da Luz Corrompida'],
  ceifador: ['Ceifador', '🪓', '🧥', 'Foice da Última Colheita Corrompida', 'Manto da Última Colheita Corrompida'],
  gladiador: ['Gladiador', '🔱', '🛡️', 'Tridente do Coliseu Corrompido', 'Armadura do Coliseu Corrompido'],
  estigio: ['Estígio', '🌑', '🧥', 'Lâmina do Abismo Corrompida', 'Manto do Abismo Corrompido'],
  laminasgemeas: ['Lâminas Gêmeas', '⚔️', '🥋', 'Katanas Gêmeas Corrompidas', 'Traje Gêmeo Corrompido'],
  sanguinario: ['Sanguinário', '🩸', '🧛', 'Lâmina da Sede Corrompida', 'Couraça da Sede Corrompida'],
  necromante: ['Necromante', '🦴', '💀', 'Varinha do Lich Corrompida', 'Manto do Lich Corrompido'],
  bardo: ['Bardo', '🎻', '🎭', 'Lira da Dissonância Corrompida', 'Traje da Dissonância Corrompido'],
}
const GERAIS = {
  corr_elmo: { nome: 'Elmo Corrompido', emoji: '🪖', tipo: 'elmo', bonus: 300 },
  corr_colar: { nome: 'Colar Corrompido', emoji: '📿', tipo: 'colar', bonus: 230 },
  corr_botas: { nome: 'Botas Corrompidas', emoji: '🥾', tipo: 'botas', bonus: 2600 },
  corr_anel: { nome: 'Anel Corrompido', emoji: '💍', tipo: 'anel', bonus: 110 },
}
export const chaveArmaCorr = (c) => 'corr_arma_' + c
export const chaveArmaduraCorr = (c) => 'corr_armadura_' + c
for (const [c, [nome, ea, ed, na, nd]] of Object.entries(CLASSES)) {
  const magico = c === 'mago' || c === 'necromante'
  ITENS[chaveArmaCorr(c)] ??= { nome: na, emoji: ea, tipo: 'arma', bonus: ARMA_BONUS, preco: 0, nivel: NIVEL_EQUIP, exclusivo: true, corrompido: true, classe: c, classeNome: nome, fatorClasse: FATOR, ...(magico ? { magica: true, int: Math.round(ARMA_BONUS * INT_POR_BONUS) } : {}) }
  ITENS[chaveArmaduraCorr(c)] ??= { nome: nd, emoji: ed, tipo: 'armadura', bonus: ARMADURA_BONUS, preco: 0, nivel: NIVEL_EQUIP, exclusivo: true, corrompido: true, classe: c, classeNome: nome, fatorClasse: FATOR, ...(magico ? { int: Math.round(ARMADURA_BONUS * INT_POR_BONUS * 0.6) } : {}) }
}
for (const [k, v] of Object.entries(GERAIS)) ITENS[k] ??= { ...v, preco: 0, nivel: NIVEL_EQUIP, exclusivo: true, corrompido: true }

function rolarEquipCorrompido(j, ganhos) {
  const c = j.classe
  const livre = (k) => ITENS[k] && !((j.inventario[k] || 0) > 0 || Object.values(j.equip || {}).includes(k))
  const tenta = (k, chance) => {
    if (!livre(k) || Math.random() >= chance) return
    j.inventario[k] = 1
    ganhos.push(`${ITENS[k].emoji} *${ITENS[k].nome}* (+${ITENS[k].bonus})`)
  }
  if (CLASSES[c]) { tenta(chaveArmaCorr(c), CHANCE_ARMA); tenta(chaveArmaduraCorr(c), CHANCE_ARMADURA) }
  for (const k of Object.keys(GERAIS)) tenta(k, CHANCE_GERAL)
}

export function sortearCorrompido(nivel, j, eu) {
  if (!j || nivel < NIVEL_MIN || Math.random() >= CHANCE) return null
  const aptos = TIPOS.filter((t) => t[2] <= nivel)
  if (!aptos.length) return null
  // os mais fortes que o seu nivel alcanca saem com mais frequencia
  const pool = aptos.slice(-4)
  let s = Math.random() * ((pool.length * (pool.length + 1)) / 2), t = pool[pool.length - 1]
  for (let i = 0; i < pool.length; i++) { s -= i + 1; if (s < 0) { t = pool[i]; break } }
  const k = TIPOS.indexOf(t) + 1
  const hp = Math.round((eu.atk || 20) * (VIDA + k * VIDA_POR_TIER) + nivel * 40)
  const ref = Math.min(nivel, NIVEL_MAX - 1)
  return {
    nome: t[0] + ' [CORROMPIDO]', emoji: t[1], elite: true, corrompido: true, tier: k,
    hp, hpMax: hp,
    atk: Math.round((j.hpMax || 100) * (DANO + k * DANO_POR_TIER) + (eu.def || 0) * 0.35),
    def: Math.round((eu.atk || 20) * (0.4 + k * 0.02)),
    agi: Math.round((eu.agi || 10) * 1.15),
    xp: Math.round(xpParaProximoNivel(ref) * XP_PCT * (1 + k * 0.1)),
    ouro: Math.round(2500 + nivel * 80 * (1 + k * 0.1)),
    minNivel: nivel,
  }
}

export function dropCorrompido(j, mon) {
  if (!mon || !mon.corrompido) return ''
  j.inventario ??= {}
  const k = mon.tier || 1, ganhos = []
  const dar = (item, qtd, chance) => {
    if (!ITENS[item] || Math.random() >= chance) return
    j.inventario[item] = (j.inventario[item] || 0) + qtd
    ganhos.push(`${ITENS[item].emoji} ${ITENS[item].nome}${qtd > 1 ? ` x${qtd}` : ''}`)
  }
  dar('essencia_corrompida', 1 + (Math.random() < 0.35 ? 1 : 0) + (k >= 8 && Math.random() < 0.3 ? 1 : 0), 0.75)
  dar('nucleo_corrompido', 1, 0.05 + k * 0.004)
  dar('diamante_negro', 1, 0.12)
  dar('estrela_caida', 1, 0.02)
  dar('pocao_vida_suprema', 1, 0.25)
  dar('pocao_mana_suprema', 1, 0.2)
  const raros = []
  try { rolarEquipCorrompido(j, raros) } catch (e) { console.log('[corrompidos] erro equip', e.message) }
  return (ganhos.length ? `☣️ *Drop corrompido:* ${ganhos.join(', ')}\n` : '') + (raros.length ? `🌟 *EQUIPAMENTO CORROMPIDO!* ${raros.join(', ')}\n` : '')
}

// nivel 200 e o teto: quem chegou la nao acumula mais XP (a barra fica zerada)
function tick() {
  try {
    let mudou = false
    for (const j of todosJogadores()) if (j && !j.deus && j.nivel >= NIVEL_MAX && j.xp > 0) { j.xp = 0; mudou = true }
    if (mudou) Promise.resolve(salvar()).catch(() => {})
  } catch {}
}
if (!globalThis.__corrompidosTick) {
  globalThis.__corrompidosTick = true
  setTimeout(() => { const t = setInterval(tick, 5000); t.unref?.() }, 15000).unref?.()
}
