// PASSIVAS DE CLASSE
import { buscarJogador } from './banco.js'
import { ITENS } from './loja.js'
import { ultAtaque, ultDefesa } from './v3_classes.js'

const L = '——————————————'

export const PASSIVAS = {
  guerreiro: ['🛡️', 'Pele de Ferro', '+15% de Defesa. Com menos de 30% de vida, +20% de dano no !cacar.'],
  mago: ['🔮', 'Mente Arcana', '+20% de Ataque e as skills custam 20% menos de mana.'],
  assassino: ['🗡️', 'Golpe Letal', '25% de chance extra de crítico no !cacar (crítico +60% de dano).'],
  arqueiro: ['🏹', 'Olhar de Águia', '+20% de Agilidade e 15% de chance de esquivar no !cacar.'],
  paladino: ['⚜️', 'Aura Sagrada', '+15% de Defesa e cura 3% da vida máxima a cada rodada no !cacar.'],
  ceifador: ['💀', 'Colheita', 'Rouba 10% do dano como vida e executa o monstro que ficaria abaixo de 15% de vida (!cacar).'],
  gladiador: ['🏆', 'Sangue da Arena', '+10% de Ataque e de Defesa.'],
  estigio: ['😈', 'Véu Sombrio', '20% de chance de esquivar e -10% de dano recebido no !cacar.'],
  laminasgemeas: ['⚔️', 'Golpe Duplo', '25% de chance de atacar duas vezes (dano dobrado) no !cacar.'],
  sanguinario: ['🔪', 'Sede de Sangue', 'Quanto menos vida, mais dano (até +30%) e rouba 8% do dano como vida no !cacar.'],
  necromante: ['🦴', 'Alma Servil', 'Um esqueleto ataca a cada rodada com 25% do seu Ataque no !cacar.'],
  bardo: ['🎶', 'Melodia', 'Ganha +10% de Defesa e Agilidade em todos os combates, cura 3% da vida máxima a cada golpe no !cacar e, no squad, cura 25% mais.']
}

// Passivas de atributo: usada dentro do bonusSkill (vale em todos os combates)
export function aplicarPassivaAtributos(j, v) {
  try {
    const c = j && j.classe
    let atk = v.atk
    let def = v.def
    let agi = v.agi
    atk = ajustarPorArma(j, atk)
    def = ajustarPorArmadura(j, def)
    if (c === 'guerreiro') def *= 1.15
    else if (c === 'mago') atk *= 1.2
    else if (c === 'arqueiro') agi *= 1.2
    else if (c === 'paladino') def *= 1.15
    else if (c === 'gladiador') { atk *= 1.1; def *= 1.1 }
    else if (c === 'bardo') { def *= 1.1; agi *= 1.1 }
    return { atk: Math.round(atk), def: Math.round(def), agi: Math.round(agi) }
  } catch (e) {
    console.log('[passivas] erro atributos', e)
    return v
  }
}

// Passivas quando o JOGADOR ataca (usada no !cacar)
export function passivaAtaque(j, g, mon) {
  try {
    const c = j.classe
    const frac = j.hpMax > 0 ? Math.max(0, j.hp) / j.hpMax : 1
    const curar = (n) => { j.hp = Math.min(j.hpMax, j.hp + Math.max(1, Math.round(n))) }
    if (c === 'guerreiro' && frac < 0.3 && g.dano > 0) g.dano = Math.round(g.dano * 1.2)
    if (c === 'assassino' && g.dano > 0 && !g.critico && Math.random() < 0.25) {
      g.dano = Math.round(g.dano * 1.6)
      g.critico = true
    }
    if (c === 'laminasgemeas' && g.dano > 0 && Math.random() < 0.25) g.dano = g.dano * 2
    if (c === 'sanguinario' && g.dano > 0) {
      g.dano = Math.round(g.dano * (1 + 0.3 * (1 - frac)))
      curar(g.dano * 0.08)
    }
    if (c === 'ceifador' && g.dano > 0) {
      if (mon.hpMax && mon.hp > 0 && mon.hp - g.dano <= mon.hpMax * 0.15) g.dano = Math.max(g.dano, mon.hp)
      curar(g.dano * 0.1)
    }
    if (c === 'necromante') g.dano += Math.round((j.ataque || 0) * 0.25)
    if (c === 'paladino') curar(j.hpMax * 0.03)
    if (c === 'bardo' && g.dano > 0) curar(j.hpMax * 0.03)
    ultAtaque(j, g, mon)
  } catch (e) {
    console.log('[passivas] erro ataque', e)
  }
  return g
}

// Passivas quando o JOGADOR é atacado (usada no !cacar)
export function passivaDefesa(j, g) {
  try {
    const c = j.classe
    if (j.deus) g.dano = Math.floor((g.dano || 0) * 0.05) // MDS-DEUS
    if (c === 'arqueiro' && !g.esquivou && Math.random() < 0.15) { g.dano = 0; g.esquivou = true }
    if (c === 'estigio') {
      if (!g.esquivou && Math.random() < 0.2) { g.dano = 0; g.esquivou = true }
      else g.dano = Math.round(g.dano * 0.9)
    }
    ultDefesa(j, g)
  } catch (e) {
    console.log('[passivas] erro defesa', e)
  }
  return g
}

export async function cmdPassiva({ id, args }) {
  const todas = String((args || [])[0] || '').toLowerCase() === 'todas'
  if (todas) {
    const linhas = Object.entries(PASSIVAS).map(([k, p]) => `${p[0]} *${p[1]}* (${k})\n   ${p[2]}`)
    return `✨ *PASSIVAS DAS CLASSES*\n${L}\n${linhas.join('\n\n')}`
  }
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  const p = PASSIVAS[j.classe]
  if (!p) return '⚠️ Sua classe não tem passiva cadastrada.'
  return `✨ *SUA PASSIVA*\n${L}\n${p[0]} *${p[1]}*\n${p[2]}\n${L}\nVeja todas com: *!passiva todas*`
}

// ===== INTELIGÊNCIA E TIPO DE ARMA =====
const RE_MAGICA = /cajado|varinha|cetro|bast[aã]o|grim[oó]rio/i

export function armaMagica(chave) {
  const it = ITENS[chave]
  if (!it) return false
  return it.magica === true || it.classe === 'mago' || it.classe === 'necromante' || RE_MAGICA.test(chave + ' ' + (it.nome || ''))
}

const ehMago = (j) => j.classe === 'mago' || j.classe === 'necromante'

// Ajusta o ataque pelo tipo de arma e pela INT
function intEquipada(j) {
  try {
    let s = 0
    for (const k of Object.values(j.equip || {})) {
      const it = ITENS[k]
      if (it && it.int) s += it.int
    }
    return s
  } catch (e) { return 0 }
}

function ajustarPorArma(j, atk) {
  try {
    const chave = j.equip && j.equip.arma
    const it = chave ? ITENS[chave] : null
    const b = it && it.tipo === 'arma' ? it.bonus || 0 : 0
    if (ehMago(j)) {
      atk += (j.inteligencia || 0) + intEquipada(j)
      if (b) atk += armaMagica(chave) ? Math.round(b * 0.25) : -Math.round(b * 0.6)
    } else if (b) {
      atk += Math.round(b * (fatorArma(j, chave) - 1))
    }
    return Math.max(1, atk)
  } catch (e) {
    console.log('[passivas] erro arma', e)
    return atk
  }
}


export function resumoNecromante(j) {
  const pessoal = Number(j.inteligencia || 0)
  const equipada = intEquipada(j)

  const a = aplicarPassivaAtributos(j, {
    atk: j.ataque,
    def: j.defesa,
    agi: j.agilidade
  })

  return [
    '🧠 INT distribuída: ' + pessoal,
    '💎 INT dos equipamentos: ' + equipada,
    '✨ INT total: ' + (pessoal + equipada),
    '🔮 Ataque efetivo: ' + a.atk,
    '🛡️ Defesa efetiva: ' + a.def,
    '(Sem bônus temporários de skill e pet)'
  ].join('\n')
}

export async function cmdInt({ id }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  if (!ehMago(j)) return '🧠 Só Mago e Necromante usam Inteligência. A sua classe usa Ataque e armas físicas.'
  const chave = j.equip && j.equip.arma
  const it = chave ? ITENS[chave] : null
  const arma = !it
    ? 'nenhuma'
    : armaMagica(chave)
      ? `${it.emoji || ''} ${it.nome} (mágica, +25% de bônus)`
      : `${it.emoji || ''} ${it.nome} (física, perde 60% do bônus)`
  return (
    `🧠 *INTELIGÊNCIA*\n${L}\n` +
    `Pontos extras de INT: *${j.inteligencia || 0}*\n` +
    `Arma: ${arma}\n${L}\n` +
    (j.classe === "necromante" ? resumoNecromante(j) + "\n" + L + "\n" : "") +
    `Gaste pontos com *!distribuir int 2*\n` +
    `Cajados e varinhas dão mais dano. Armas físicas valem pouco para a sua classe.`
  )
}

// ===== FAMÍLIAS DE ARMAS E ARMADURAS POR CLASSE =====
const _sem = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const ARMAS_CLASSE = {
  guerreiro: /espada|machado|lanca|martelo|maca/,
  gladiador: /espada|machado|lanca|martelo|maca|tridente/,
  paladino: /martelo|maca|espada|lanca/,
  assassino: /adaga|katana|lamina|punhal/,
  laminasgemeas: /adaga|katana|lamina|punhal/,
  arqueiro: /arco|besta|bumerangue/,
  ceifador: /foice|lamina|ceif/,
  sanguinario: /foice|adaga|lamina|carmesim/,
  estigio: /foice|cajado|cetro|lamina/,
  bardo: /lira|harpa|flauta|alaude|adaga|espada/
}

function fatorArma(j, chave) {
  const it = ITENS[chave]
  if (!it) return 1
  if (it.classe && typeof it.classe === 'string') return it.classe === j.classe ? (it.fatorClasse || 1.2) : 0.5
  const t = _sem(chave + ' ' + (it.nome || ''))
  const re = ARMAS_CLASSE[j.classe]
  if (re && re.test(t)) return 1.2
  const conhecida = armaMagica(chave) || Object.values(ARMAS_CLASSE).some((r) => r.test(t))
  if (!conhecida) return 1
  return armaMagica(chave) ? 0.4 : 0.5
}

const PREF_ARMADURA = {
  guerreiro: 3, paladino: 3, gladiador: 3,
  arqueiro: 2, assassino: 2, laminasgemeas: 2, sanguinario: 2, ceifador: 2,
  mago: 1, necromante: 1, estigio: 1, bardo: 1
}

function tierArmadura(chave) {
  const it = ITENS[chave]
  if (!it) return 0
  if (it.peso === 3 && /^armadura_v2_/.test(chave)) return 3
  const t = _sem(chave + ' ' + (it.nome || ''))
  if (/manto|tunica|espectral|vazio/.test(t)) return 1
  if (/peitoral|placas|obsidiana|dracon|egide|couraca|escudo|titan/.test(t)) return 3
  if (/couro|escamas|gibao|cota|malha|crepusculo|reforcado/.test(t)) return 2
  return 0
}

function fatorArmadura(j, chave) {
  const it = ITENS[chave]
  if (!it) return 1
  if (it.classe && typeof it.classe === 'string') return it.classe === j.classe ? (it.fatorClasse || 1.2) : 0.5
  const t = tierArmadura(chave)
  const pref = PREF_ARMADURA[j.classe]
  if (!t || !pref) return 1
  const d = Math.abs(t - pref)
  return d === 0 ? 1.2 : d === 1 ? 0.75 : 0.5
}

function ajustarPorArmadura(j, def) {
  try {
    const chave = j.equip && j.equip.armadura
    const it = chave ? ITENS[chave] : null
    const b = it && it.tipo === 'armadura' ? it.bonus || 0 : 0
    if (!b) return def
    return Math.max(1, def + Math.round(b * (fatorArmadura(j, chave) - 1)))
  } catch (e) {
    console.log('[passivas] erro armadura', e)
    return def
  }
}

const FAVORITOS = {
  guerreiro: ['espada, machado, lança, martelo, maça', 'pesada'],
  gladiador: ['espada, machado, lança, tridente', 'pesada'],
  paladino: ['martelo, maça, espada, lança', 'pesada'],
  assassino: ['adaga, katana, lâmina', 'média'],
  laminasgemeas: ['adaga, katana, lâmina', 'média'],
  arqueiro: ['arco, besta, bumerangue', 'média'],
  ceifador: ['foice, lâmina', 'média'],
  sanguinario: ['foice, adaga, lâmina', 'média'],
  estigio: ['foice, cajado, cetro, lâmina', 'leve (manto)'],
  mago: ['cajado, varinha, cetro', 'leve (manto)'],
  necromante: ['cajado, varinha, cetro, grimório, bastão', 'leve (manto)'],
  bardo: ['lira, harpa, flauta, adaga, espada', 'leve (manto)']
}

const _rotulo = (f) =>
  f >= 1.2 ? '🟢 ideal' : f >= 0.9 ? '⚪ neutro' : f >= 0.7 ? '🟡 serve' : '🔴 fraco'

export async function cmdAfinidade({ id }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  const fav = FAVORITOS[j.classe]
  if (!fav) return '⚠️ Sua classe não tem afinidades cadastradas.'
  const eq = j.equip || {}
  const linha = (slot, fator) => {
    const k = eq[slot]
    const it = k ? ITENS[k] : null
    if (!it) return 'nenhuma'
    return `${it.emoji || ''} ${it.nome} → ${_rotulo(fator)} (${Math.round(fator * 100)}% do bônus)`
  }
  const fArma = eq.arma ? (ehMago(j) ? (armaMagica(eq.arma) ? 1.25 : 0.4) : fatorArma(j, eq.arma)) : 1
  const fArm = eq.armadura ? fatorArmadura(j, eq.armadura) : 1
  return (
    `🧭 *AFINIDADE DE EQUIPAMENTO*\n${L}\n` +
    `Armas ideais: ${fav[0]}\n` +
    `Armadura ideal: ${fav[1]}\n${L}\n` +
    `🗡️ Arma: ${linha('arma', fArma)}\n` +
    `🦺 Armadura: ${linha('armadura', fArm)}\n${L}\n` +
    (j.classe === 'necromante'
      ? resumoNecromante(j) + '\n' + L + '\n' +
        '🔮 Armas mágicas: 125% do bônus.\n' +
        '⚔️ Armas físicas: 40% do bônus.\n' +
        '🧥 Armaduras leves: 120%.\n' +
        '🦺 Armaduras médias: 75%.\n' +
        '🛡️ Armaduras pesadas: 50%.\n' +
        'Equipamentos exclusivos de outras classes são bloqueados.'
      : 'Item fora da sua classe rende menos, mas não é bloqueado.')
  )
}
