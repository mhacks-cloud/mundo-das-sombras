// MDS V1 - ALQUIMIA E ELIXIRES
// Transforma materiais comuns (que costumam sobrar) em elixires úteis.
// Os elixires ficam guardados na ficha (j.v1.elixires), sem mexer na mochila.
import {
  buscarJogador, salvar, estado, semPersonagem, fmt, semAcento, LINHA, tempo,
  existeItem, nomeItem, faltas, pagar, custoTexto, inteiro,
} from './v1_util.js'

const MAX_ESTOQUE = 20
const MAX_BUFF_MS = 3 * 3600 * 1000 // um buff nunca passa de 3h acumuladas

export const ELIXIRES = {
  cacador: {
    nome: 'Elixir do Caçador', emoji: '🏹',
    desc: 'Zera a espera da caçada e cura 30% da vida',
    ouro: 400, mats: { erva_medicinal: 3, osso_antigo: 2 },
  },
  renascer: {
    nome: 'Elixir do Renascer', emoji: '💖',
    desc: 'Vida e mana 100% e zera a espera do descanso',
    ouro: 500, mats: { erva_medicinal: 3, flor_lunar: 2 },
  },
  sabio: {
    nome: 'Elixir do Sábio', emoji: '📘', buff: 'sabio', pct: 0.25, duracaoMs: 60 * 60 * 1000,
    desc: '+25% de XP nas caçadas por 1h',
    ouro: 800, mats: { flor_lunar: 4, gema_safira: 1 },
  },
  fortuna: {
    nome: 'Elixir da Fortuna', emoji: '🍀', buff: 'fortuna', pct: 0.3, duracaoMs: 60 * 60 * 1000,
    desc: '+30% de ouro nas caçadas por 1h',
    ouro: 800, mats: { gema_rubi: 2, cristal_bruto: 1 },
  },
}
const ORDEM = Object.keys(ELIXIRES)

// receitas com ingrediente que não existe nesta instalação ficam de fora
const disponivel = (k) => Object.keys(ELIXIRES[k].mats).every(existeItem)

// desconto de maestria: 5% a cada 10 elixires feitos, até 30%
const desconto = (j) => Math.min(30, Math.floor(estado(j).alquimia.feitos / 10) * 5)
const custoOuro = (j, k) => Math.round(ELIXIRES[k].ouro * (1 - desconto(j) / 100))

export function buffAtivo(j, nome) {
  const ate = Number(estado(j).buffs[nome]) || 0
  return ate > Date.now() ? ate - Date.now() : 0
}
export const bonusBuffXp = (j) => (buffAtivo(j, 'sabio') ? ELIXIRES.sabio.pct : 0)
export const bonusBuffOuro = (j) => (buffAtivo(j, 'fortuna') ? ELIXIRES.fortuna.pct : 0)

function achar(entrada) {
  const e = semAcento(entrada || '')
  const lista = ORDEM.filter(disponivel)
  if (/^\d{1,2}$/.test(e)) return lista[Number(e) - 1] || null
  return lista.find((k) => k === e || semAcento(ELIXIRES[k].nome).includes(e)) || null
}

export async function cmdAlquimia({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const e = estado(j)
  const sub = semAcento(args[0] || '')

  if (['criar', 'fazer', 'preparar', 'craftar'].includes(sub)) {
    const k = achar(args[1])
    if (!k) return '⚠️ Receita não encontrada. Veja a lista com *!alquimia*'
    const q = args[2] === undefined ? 1 : inteiro(args[2], 1, MAX_ESTOQUE)
    if (!q) return `⚠️ Quantidade inválida (1 a ${MAX_ESTOQUE}).`
    const el = ELIXIRES[k]
    const tem = e.elixires[k] || 0
    if (tem + q > MAX_ESTOQUE) return `⚠️ Você pode guardar no máximo ${MAX_ESTOQUE} de cada elixir (tem ${tem}).`
    const ouro = custoOuro(j, k) * q
    const mats = Object.fromEntries(Object.entries(el.mats).map(([m, n]) => [m, n * q]))
    const falta = faltas(j, ouro, mats)
    if (falta.length) return `⚠️ Faltam ingredientes para ${q}x ${el.nome}:\n• ${falta.join('\n• ')}`
    pagar(j, ouro, mats)
    e.elixires[k] = tem + q
    e.alquimia.feitos += q
    await salvar()
    return (
      `⚗️ *ELIXIR PREPARADO!*\n${LINHA}\n` +
      `${el.emoji} ${q}x *${el.nome}*\n` +
      `📦 Estoque: ${e.elixires[k]}\n` +
      `🧪 Maestria: ${e.alquimia.feitos} preparados (desconto ${desconto(j)}%)\n` +
      `Use com: *!elixir usar ${ORDEM.filter(disponivel).indexOf(k) + 1}*`
    )
  }

  const linhas = ORDEM.filter(disponivel).map((k, i) => {
    const el = ELIXIRES[k]
    const mats = Object.fromEntries(Object.entries(el.mats))
    return (
      `*${i + 1}.* ${el.emoji} *${el.nome}*\n` +
      `     ${el.desc}\n` +
      `     🧾 ${custoTexto(custoOuro(j, k), mats)}`
    )
  })
  return (
    `⚗️ *ALQUIMIA*\n${LINHA}\n${linhas.join('\n\n')}\n${LINHA}\n` +
    `🧪 Maestria: ${e.alquimia.feitos} preparados • desconto ${desconto(j)}%\n` +
    '(5% a cada 10 elixires, até 30%)\n' +
    'Preparar: *!alquimia criar N [qtd]*\nUsar: *!elixir usar N*  •  Ver estoque: *!elixir*'
  )
}

export async function cmdElixir({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const e = estado(j)
  const sub = semAcento(args[0] || '')

  if (['usar', 'beber', 'tomar'].includes(sub)) {
    const k = achar(args[1])
    if (!k) return '⚠️ Elixir não encontrado. Veja o seu estoque com *!elixir*'
    const el = ELIXIRES[k]
    if (!(e.elixires[k] > 0)) return `⚠️ Você não tem *${el.nome}*. Prepare com *!alquimia criar*`
    let efeito = ''
    if (k === 'cacador') {
      if (!((j.ultimaCaca || 0) + 120000 > Date.now())) return '⚠️ Você já pode caçar agora, guarde o elixir!'
      j.ultimaCaca = 0
      const cura = Math.ceil((j.hpMax || 0) * 0.3)
      j.hp = Math.min(j.hpMax, (j.hp || 0) + cura)
      efeito = `⏱️ Espera da caçada zerada!\n❤️ +${fmt(cura)} de vida (${fmt(j.hp)}/${fmt(j.hpMax)})`
    } else if (k === 'renascer') {
      if (j.hp >= j.hpMax && j.mp >= j.mpMax && !((j.ultimoDescanso || 0) + 600000 > Date.now())) {
        return '⚠️ Você já está com vida e mana cheias, guarde o elixir!'
      }
      j.hp = j.hpMax
      j.mp = j.mpMax
      j.ultimoDescanso = 0
      efeito = `💖 Vida e mana totalmente recuperadas!\n❤️ ${fmt(j.hp)}/${fmt(j.hpMax)} | 🔵 ${fmt(j.mp)}/${fmt(j.mpMax)}`
    } else {
      const restante = buffAtivo(j, el.buff)
      const novo = Math.min(MAX_BUFF_MS, restante + el.duracaoMs)
      e.buffs[el.buff] = Date.now() + novo
      efeito = `✨ ${el.desc}\n⏳ Tempo ativo: ${tempo(novo)}`
    }
    e.elixires[k] -= 1
    if (e.elixires[k] <= 0) delete e.elixires[k]
    await salvar()
    return `${el.emoji} *${el.nome.toUpperCase()}*\n${LINHA}\n${efeito}\n📦 Restam: ${e.elixires[k] || 0}`
  }

  const lista = ORDEM.filter(disponivel).map((k, i) => `*${i + 1}.* ${ELIXIRES[k].emoji} ${ELIXIRES[k].nome}: *${e.elixires[k] || 0}*`)
  const buffs = []
  if (buffAtivo(j, 'sabio')) buffs.push(`📘 Sábio (+25% XP): ${tempo(buffAtivo(j, 'sabio'))}`)
  if (buffAtivo(j, 'fortuna')) buffs.push(`🍀 Fortuna (+30% ouro): ${tempo(buffAtivo(j, 'fortuna'))}`)
  return (
    `🧴 *SEUS ELIXIRES*\n${LINHA}\n${lista.join('\n')}\n${LINHA}\n` +
    (buffs.length ? `*Ativos agora:*\n${buffs.join('\n')}\n${LINHA}\n` : '') +
    'Usar: *!elixir usar N*\nPreparar mais: *!alquimia*'
  )
}
