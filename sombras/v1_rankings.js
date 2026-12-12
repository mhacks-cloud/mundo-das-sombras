import { salvar } from './banco.js'
// MDS V1 - RANKINGS, PODER E PAINEL DO HERÓI
import {
  buscarJogador, todosJogadores, estado, semPersonagem, fmt, semAcento, LINHA, poder, atributosPoder,
  tempo, hoje, msAteMeiaNoite, barra,
} from './v1_util.js'
import { CLASSES, xpParaProximoNivel } from './config.js'
import { garantirContratos } from './v1_contratos.js'
import { renderJuros, capacidade } from './v1_banco.js'
import { buffAtivo } from './v1_alquimia.js'
import { sincronizarGloria } from './v1_gloria.js'
import { linhaMontaria } from './v2_montarias.js'

const MEDALHAS = ['🥇', '🥈', '🥉']
// leitura que não grava nada na ficha de quem nunca usou o V1
const VAZIO = estado({})
const E = (j) => (j.v1 ? estado(j) : VAZIO)
const historico = j => {
  const out = {...(j.bestiario || {})}
  for (const [n,r] of Object.entries(E(j).bestiario)) if (!out[n] || (out[n].kills || 0) < (r.kills || 0)) out[n] = r
  return out
}
const abates = j => Object.values(historico(j)).reduce((s,r)=>s+(Number(r?.kills)||0),0)
const especies = j => Object.keys(historico(j)).filter(n=>!/\[ELITE\]/i.test(n)).length

const CATEGORIAS = {
  nivel: {
    nome: 'Nível', emoji: '⭐', alias: ['level', 'lvl'],
    valor: (j) => (j.nivel || 1) * 1e9 + (j.xp || 0),
    texto: (j) => `Nível ${j.nivel} • ${fmt(j.xp)} XP`,
  },
  poder: {
    nome: 'Poder de combate', emoji: '💪', alias: ['forca', 'power'],
    valor: (j) => poder(j),
    texto: (j) => `${fmt(poder(j))} de poder`,
  },
  riqueza: {
    nome: 'Riqueza', emoji: '💰', alias: ['ouro', 'rico'],
    valor: (j) => (Number(j.ouro) || 0) + E(j).banco.saldo,
    texto: (j) => `${fmt((Number(j.ouro) || 0) + E(j).banco.saldo)} de ouro`,
  },
  gloria: {
    nome: 'Glória', emoji: '✨', alias: ['gl'],
    valor: (j) => E(j).gloria.total,
    texto: (j) => `${fmt(E(j).gloria.total)} de Glória`,
  },
  bestiario: {
    nome: 'Bestiário', emoji: '📖', alias: ['monstros', 'especies'],
    valor: (j) => especies(j) * 1e6 + abates(j),
    texto: (j) => `${especies(j)} espécies • ${fmt(abates(j))} abates`,
  },
  cacadas: {
    nome: 'Caçadas vencidas', emoji: '🏹', alias: ['cacador', 'vitorias'],
    valor: (j) => E(j).stats.vitorias,
    texto: (j) => `${fmt(E(j).stats.vitorias)} vitórias • ${fmt(E(j).stats.elites)} elites`,
  },
  torre: {
    nome: 'Torre', emoji: '🗼', alias: ['andar'],
    valor: (j) => j.torre?.andar || 0,
    texto: (j) => `andar ${fmt(j.torre?.andar || 0)}`,
  },
  pvp: {
    nome: 'Arena PvP', emoji: '🏟️', alias: ['arena', 'duelos'],
    valor: (j) => j.pvp?.vitorias || 0,
    texto: (j) => `${j.pvp?.vitorias || 0}V • ${j.pvp?.derrotas || 0}D`,
  },
}
const ORDEM = Object.keys(CATEGORIAS)

function achar(entrada) {
  const e = semAcento(entrada)
  if (/^\d{1,2}$/.test(e)) return ORDEM[Number(e) - 1] || null
  return ORDEM.find((k) => k === e || CATEGORIAS[k].alias.includes(e) || semAcento(CATEGORIAS[k].nome).startsWith(e)) || null
}

export async function cmdRankings({ id, args }) {
  const eu = buscarJogador(id)
  if (!args.length) {
    return (
      `🏆 *SALÃO DA FAMA*\n${LINHA}\n` +
      ORDEM.map((k, i) => `*${i + 1}.* ${CATEGORIAS[k].emoji} ${CATEGORIAS[k].nome}`).join('\n') +
      `\n${LINHA}\nUse: *!rankings N* ou *!rankings poder*`
    )
  }
  const k = achar(args.join(' '))
  if (!k) return '⚠️ Ranking não encontrado. Use *!rankings* para ver a lista.'
  const c = CATEGORIAS[k]
  const lista = todosJogadores()
    .filter((j) => !j.banido)
    .map((j) => ({ j, v: c.valor(j) }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v)
  if (!lista.length) return `${c.emoji} *${c.nome.toUpperCase()}*\n${LINHA}\nNinguém no ranking ainda. Seja o primeiro!`
  const linhas = lista.slice(0, 10).map((x, i) => {
    const cl = CLASSES[x.j.classe]
    return `${MEDALHAS[i] || `*${i + 1}º*`} ${x.j.nome} ${cl ? cl.emoji : ''}\n     ${c.texto(x.j)}`
  })
  let minha = ''
  if (eu) {
    const pos = lista.findIndex((x) => x.j.id === eu.id)
    if (pos >= 10) minha = `\n${LINHA}\n📍 Você: *${pos + 1}º* • ${c.texto(eu)}`
    else if (pos === -1) minha = `\n${LINHA}\n📍 Você ainda não pontuou nesta categoria.`
  }
  return `${c.emoji} *RANKING — ${c.nome.toUpperCase()}*\n${LINHA}\n${linhas.join('\n')}${minha}`
}

export async function cmdPoder({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const todos = todosJogadores().filter((x) => !x.banido).sort((a, b) => poder(b) - poder(a))
  const pos = todos.findIndex((x) => x.id === j.id) + 1
  const a = atributosPoder(j)
  return (
    `💪 *PODER DE COMBATE*\n${LINHA}\n` +
    `👤 ${j.nome} • ⭐ Nível ${j.nivel}\n` +
    `🔥 Poder: *${fmt(poder(j))}*\n` +
    `🏆 Posição: *${pos}º* de ${todos.length}\n${LINHA}\n` +
    `⚔️ Ataque efetivo ${fmt(a.atk)}\n🛡️ Defesa efetiva ${fmt(a.def)}\n` +
    `❤️ Vida ${fmt(j.hpMax)}\n💨 Agilidade ${fmt(a.agi)}\n` +
    `🔵 Mana ${fmt(j.mpMax)}\nFC segue a fórmula do servidor, incluindo raridade; INT e afinidade do Necromante. Sem pet ou buff temporário.`
  )
}

const pronto = (ultimo, intervalo) => {
  const f = (Number(ultimo) || 0) + intervalo - Date.now()
  return f > 0 ? `⏳ ${tempo(f)}` : '✅ pronto'
}

export async function cmdPainel({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const e = estado(j)
  renderJuros(j)
  sincronizarGloria(j)
  const c = garantirContratos(j)
  await salvar()
  const cl = CLASSES[j.classe]
  const need = xpParaProximoNivel(j.nivel)
  const feitos = c.lista.filter((x) => x.prog >= x.meta).length
  const coletaveis = c.lista.filter((x) => x.prog >= x.meta && !x.coletado).length
  const daily = j.daily?.ultimo === hoje() ? '✅ coletado' : '🎁 disponível!'
  const buffs = []
  if (buffAtivo(j, 'sabio')) buffs.push(`📘 ${tempo(buffAtivo(j, 'sabio'))}`)
  if (buffAtivo(j, 'fortuna')) buffs.push(`🍀 ${tempo(buffAtivo(j, 'fortuna'))}`)
  return (
    `🧭 *PAINEL DO HERÓI*\n${LINHA}\n` +
    `👤 *${j.nome}* ${cl ? `${cl.emoji} ${cl.nome}` : ''}\n` +
    `⭐ Nível ${j.nivel} • [${barra(j.xp, need, 8)}] ${Math.floor((j.xp / need) * 100)}%\n` +
    `❤️ ${fmt(j.hp)}/${fmt(j.hpMax)} • 🔵 ${fmt(j.mp)}/${fmt(j.mpMax)}\n` +
    `💪 Poder ${fmt(poder(j))} • 🎯 Pontos livres: ${j.pontos || 0}\n${LINHA}\n` +
    `💰 Ouro: ${fmt(j.ouro)} • 🏦 Banco: ${fmt(e.banco.saldo)}/${fmt(capacidade(j))}\n` +
    `💠 Glória: ${fmt(e.gloria.pontos)}${e.gloria.pontos > 0 ? ' (gaste em *!gloria*)' : ''}\n${LINHA}\n` +
    `🏹 Caçar: ${pronto(j.ultimaCaca, 120000)}\n` +
    `🏋️ Treinar: ${pronto(j.ultimoTreino, 30 * 60000)}\n` +
    `🏕️ Descansar: ${pronto(j.ultimoDescanso, 10 * 60000)}\n` +
    `🗼 Torre: ${pronto(j.torre?.ultimo, 3 * 60000)}\n` +
    `🌀 Dungeon: ${pronto(j.ultimaDungeon, 3600000)}\n` +
    `🎁 Daily: ${daily}\n${LINHA}\n` +
    `📜 Contratos: ${feitos}/${c.lista.length}${coletaveis ? ` • 🎁 ${coletaveis} para coletar!` : ''} • 🔥 ${c.streak}d\n` +
    `⏳ Novos em ${tempo(msAteMeiaNoite())}\n` +
    (buffs.length ? `✨ Buffs ativos: ${buffs.join(' ')}\n` : '') +
    `📖 Bestiário: ${especies(j)} espécies` +
    (linhaMontaria(j) ? `\n🐎 Montaria: ${linhaMontaria(j)}` : '')
  )
}
