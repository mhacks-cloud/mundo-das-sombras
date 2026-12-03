import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { NIVEL, xpParaProximoNivel } from './config.js'
import { ITENS } from './loja.js'
import './raridade.js'

const ADMINS = [(process.env.MDS_ADMIN_1 || 'NAO_CONFIGURADO')]
const L = '━━━━━━━━━━━━━━━━━━'
const TIPOS = ['ouro', 'xp', 'pontos', 'nivel', 'item']

const achar = (nome) => {
  const n = nome.trim().toLowerCase()
  return todosJogadores().find((x) => x.nome.toLowerCase() === n) || null
}

export function subirNiveis(j) {
  let s = 0
  while (j.xp >= xpParaProximoNivel(j.nivel)) {
    j.xp -= xpParaProximoNivel(j.nivel)
    j.nivel += 1
    j.pontos += NIVEL.pontosPorNivel
    j.hpMax += NIVEL.hpPorNivel
    j.mpMax += NIVEL.mpPorNivel
    s += 1
  }
  if (s > 0) { j.hp = j.hpMax; j.mp = j.mpMax }
  return s
}

const negado = () => '⛔ Só administradores podem usar isso.'
export const ehAdmin = (id) => ADMINS.includes(id)

export async function cmdMeuId({ id }) {
  return `🆔 Seu ID no bot: *${id}*\n${ehAdmin(id) ? '👑 Você é administrador.' : 'Você não é administrador.'}`
}

export async function cmdAdmin({ id }) {
  if (!ehAdmin(id)) return negado()
  return (
    `👑 *PAINEL ADMIN*\n${L}\n` +
    '• *!dar Nome ouro 500*\n• *!dar Nome xp 300*\n• *!dar Nome pontos 5*\n' +
    '• *!dar Nome nivel 3* (sobe 3 níveis)\n• *!dar Nome item id [qtd]*\n' +
    '  ex: *!dar Kael item pocao_vida 5*\n  ex: *!dar Kael item epico_espada_aco*\n' +
    '• *!curar Nome* - vida e mana cheias\n• *!resetcd Nome* - zera todos os tempos de espera\n' +
    `${L}\nO nome é o do personagem (veja em *!ranking*).`
  )
}

export async function cmdDar({ id, args }) {
  if (!ehAdmin(id)) return negado()
  const i = args.findIndex((a, k) => k > 0 && TIPOS.includes(a.toLowerCase()))
  if (i < 1) return 'Use: *!dar Nome ouro|xp|pontos|nivel|item valor*\nVeja *!admin*'
  const alvo = achar(args.slice(0, i).join(' '))
  if (!alvo) return '⚠️ Jogador não encontrado. Use o nome exato do personagem.'
  const tipo = args[i].toLowerCase()
  const resto = args.slice(i + 1)

  if (tipo === 'item') {
    const chave = (resto[0] || '').toLowerCase()
    if (!Object.hasOwn(ITENS, chave)) return '⚠️ Item não existe. Exemplos: pocao_vida, espada_ferro, epico_espada_aco'
    const it = ITENS[chave]
    const q = resto[1] === undefined ? 1 : /^\d{1,4}$/.test(resto[1]) ? Number(resto[1]) : 0
    if (q < 1) return '⚠️ Quantidade inválida.'
    alvo.inventario ??= {}
    alvo.inventario[chave] = (alvo.inventario[chave] || 0) + (it.tipo === 'consumivel' ? q : 1)
    await salvar()
    return `🎁 *${alvo.nome}* recebeu ${it.emoji} ${it.nome}${it.tipo === 'consumivel' ? ` x${q}` : ''}.`
  }

  if (!/^\d{1,9}$/.test(resto[0] || '')) return '⚠️ Valor inválido. Use um número.'
  const v = Number(resto[0])
  if (v < 1) return '⚠️ O valor precisa ser pelo menos 1.'

  if (tipo === 'ouro') alvo.ouro += v
  else if (tipo === 'pontos') alvo.pontos += v
  else if (tipo === 'xp') { alvo.xp += v; subirNiveis(alvo) }
  else if (tipo === 'nivel') {
    for (let k = 0; k < Math.min(v, 100); k++) {
      alvo.nivel += 1
      alvo.pontos += NIVEL.pontosPorNivel
      alvo.hpMax += NIVEL.hpPorNivel
      alvo.mpMax += NIVEL.mpPorNivel
    }
    alvo.hp = alvo.hpMax; alvo.mp = alvo.mpMax
  }
  await salvar()
  return `🎁 *${alvo.nome}* recebeu ${v} de ${tipo}.\n⭐ Nível ${alvo.nivel} | 💰 ${alvo.ouro} | 🎯 ${alvo.pontos} pontos`
}

export async function cmdCurar({ id, args }) {
  if (!ehAdmin(id)) return negado()
  const alvo = achar(args.join(' '))
  if (!alvo) return 'Use: *!curar NomeDoJogador*'
  alvo.hp = alvo.hpMax
  alvo.mp = alvo.mpMax
  await salvar()
  return `💖 *${alvo.nome}* está com vida e mana cheias.`
}

export async function cmdResetCd({ id, args }) {
  if (!ehAdmin(id)) return negado()
  const alvo = achar(args.join(' '))
  if (!alvo) return 'Use: *!resetcd NomeDoJogador*'
  for (const c of ['ultimoTreino', 'ultimaCaca', 'ultimaDungeon', 'ultimoDescanso', 'ultimaSkill', 'ultimoBoss', 'ultimoDuelo']) alvo[c] = 0
  if (alvo.torre) alvo.torre.ultimo = 0
  await salvar()
  return `⏱️ Tempos de espera de *${alvo.nome}* zerados.`
}
