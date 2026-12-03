// MUNDO DAS SOMBRAS - GUILDAS
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { NOME_JOGO, CLASSES, NIVEL, xpParaProximoNivel } from './config.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'
const FUSO = 'America/Sao_Paulo'
const GUILDA = { custo: 500, nivelMin: 3, maxMembros: 10, nomeMin: 3, nomeMax: 16, nivelMax: 10 }

const dia = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: FUSO })
const chaveDe = (nome) => nome.trim().toLowerCase()

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

function subirNiveis(j) {
  let subiu = 0
  while (j.xp >= xpParaProximoNivel(j.nivel)) {
    j.xp -= xpParaProximoNivel(j.nivel)
    j.nivel += 1
    j.pontos += NIVEL.pontosPorNivel
    j.hpMax += NIVEL.hpPorNivel
    j.mpMax += NIVEL.mpPorNivel
    subiu += 1
  }
  if (subiu > 0) { j.hp = j.hpMax; j.mp = j.mpMax }
  return subiu
}

function membrosDe(chave) {
  return todosJogadores().filter((x) => x.guilda && chaveDe(x.guilda.nome) === chave)
}

function tesouro(membros) {
  return membros.reduce((s, x) => s + (x.guilda.doado || 0), 0)
}

function nivelGuilda(total) {
  return Math.min(GUILDA.nivelMax, 1 + Math.floor(Math.sqrt(total / 200)))
}

function totalParaNivel(n) {
  return (n - 1) * (n - 1) * 200
}

function ajuda() {
  return (
    `🏯 *GUILDAS - ${NOME_JOGO}*\n${LINHA}\n` +
    `• *!guilda criar Nome* - custa ${GUILDA.custo} ouro (nível ${GUILDA.nivelMin}+)\n` +
    '• *!guilda entrar Nome* - entrar numa guilda\n' +
    '• *!guilda info* - ver sua guilda\n' +
    '• *!guilda doar N* - doar ouro ao tesouro\n' +
    '• *!guilda bonus* - bônus diário da guilda\n' +
    '• *!guilda sair* - sair da guilda\n' +
    '• *!guilda expulsar Nome* - (líder)\n' +
    '• *!guildas* - ranking das guildas\n' +
    `${LINHA}\nLimite de ${GUILDA.maxMembros} membros por guilda.`
  )
}

async function criar(j, args) {
  if (j.guilda) return `⚠️ Você já está na guilda *${j.guilda.nome}*. Saia primeiro com *!guilda sair*.`
  const nome = args.join(' ').replace(/\s+/g, ' ').trim()
  if (!nome) return 'Use: *!guilda criar NomeDaGuilda*'
  if (nome.length < GUILDA.nomeMin || nome.length > GUILDA.nomeMax) {
    return `⚠️ O nome da guilda precisa ter de ${GUILDA.nomeMin} a ${GUILDA.nomeMax} letras.`
  }
  if (!/^[\p{L}\p{N}_ ]+$/u.test(nome)) return '⚠️ Use só letras, números, espaço ou _ no nome.'
  if (membrosDe(chaveDe(nome)).length > 0) return `⚠️ Já existe uma guilda chamada *${nome}*.`
  if (j.nivel < GUILDA.nivelMin) return `⚠️ Você precisa do nível *${GUILDA.nivelMin}* para criar uma guilda.`
  if (j.ouro < GUILDA.custo) return `⚠️ Criar uma guilda custa *${GUILDA.custo}* ouro. Você tem *${j.ouro}*.`
  j.ouro -= GUILDA.custo
  j.guilda = { nome, cargo: 'lider', entrou: Date.now(), doado: 0, bonusDia: '' }
  await salvar()
  return (
    `🏯 *GUILDA CRIADA!*\n${LINHA}\n` +
    `🛡️ *${nome}*\n👑 Líder: ${j.nome}\n💰 -${GUILDA.custo} ouro\n${LINHA}\n` +
    `Chame os amigos: *!guilda entrar ${nome}*`
  )
}

async function entrar(j, args) {
  if (j.guilda) return `⚠️ Você já está na guilda *${j.guilda.nome}*.`
  const nome = args.join(' ').trim()
  if (!nome) return 'Use: *!guilda entrar NomeDaGuilda*\nVeja as guildas em *!guildas*'
  const membros = membrosDe(chaveDe(nome))
  if (membros.length === 0) return '⚠️ Guilda não encontrada. Veja a lista em *!guildas*'
  if (membros.length >= GUILDA.maxMembros) return '⚠️ Essa guilda está cheia.'
  const oficial = membros[0].guilda.nome
  j.guilda = { nome: oficial, cargo: 'membro', entrou: Date.now(), doado: 0, bonusDia: '' }
  await salvar()
  return `🏯 Você entrou na guilda *${oficial}*!\nVeja os detalhes com *!guilda info*`
}

async function info(j) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.\nCrie uma com *!guilda criar Nome* ou entre com *!guilda entrar Nome*'
  const membros = membrosDe(chaveDe(j.guilda.nome))
  const total = tesouro(membros)
  const nv = nivelGuilda(total)
  const prox = nv >= GUILDA.nivelMax ? 'nível máximo' : `faltam ${totalParaNivel(nv + 1) - total} ouro para o nível ${nv + 1}`
  const ordenados = [...membros].sort((a, b) => (b.guilda.cargo === 'lider') - (a.guilda.cargo === 'lider') || b.nivel - a.nivel)
  const lista = ordenados
    .map((x) => `${x.guilda.cargo === 'lider' ? '👑' : '•'} ${x.nome} ${CLASSES[x.classe].emoji} Nv ${x.nivel} (💰 ${x.guilda.doado || 0})`)
    .join('\n')
  return (
    `🏯 *GUILDA ${j.guilda.nome.toUpperCase()}*\n${LINHA}\n` +
    `⭐ Nível da guilda: *${nv}* (${prox})\n💰 Tesouro: *${total}*\n` +
    `👥 Membros: ${membros.length}/${GUILDA.maxMembros}\n${LINHA}\n${lista}\n${LINHA}\n` +
    `🎁 Bônus diário: ${30 * nv} ouro + ${10 * nv} XP (*!guilda bonus*)`
  )
}

async function doar(j, args) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  if (!/^\d{1,9}$/.test(args[0] || '')) return 'Use: *!guilda doar quantidade*\nExemplo: *!guilda doar 100*'
  const qtd = Number(args[0])
  if (qtd < 1) return '⚠️ A quantidade precisa ser pelo menos 1.'
  if (qtd > j.ouro) return `⚠️ Você só tem *${j.ouro}* ouro.`
  const antes = nivelGuilda(tesouro(membrosDe(chaveDe(j.guilda.nome))))
  j.ouro -= qtd
  j.guilda.doado = (j.guilda.doado || 0) + qtd
  const total = tesouro(membrosDe(chaveDe(j.guilda.nome)))
  const depois = nivelGuilda(total)
  await salvar()
  return (
    `💰 *DOAÇÃO REALIZADA!*\n${LINHA}\n` +
    `Você doou *${qtd}* ouro para *${j.guilda.nome}*.\n🏦 Tesouro: *${total}*` +
    (depois > antes ? `\n\n🎉 *A GUILDA SUBIU PARA O NÍVEL ${depois}!*` : '')
  )
}

async function bonus(j) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  const hoje = dia(Date.now())
  if (j.guilda.bonusDia === hoje) return '✅ Você já coletou o bônus da guilda hoje. Volte amanhã!'
  const nv = nivelGuilda(tesouro(membrosDe(chaveDe(j.guilda.nome))))
  const ouro = 30 * nv
  const xp = 10 * nv
  j.ouro += ouro
  j.xp += xp
  j.guilda.bonusDia = hoje
  const antes = j.nivel
  const subiu = subirNiveis(j)
  await salvar()
  return (
    `🎁 *BÔNUS DA GUILDA!*\n${LINHA}\n🏯 ${j.guilda.nome} (nível ${nv})\n💰 +${ouro} ouro | ✨ +${xp} XP` +
    (subiu > 0 ? `\n\n🌟 *LEVEL UP!* Nível ${antes} ➜ *${j.nivel}*\n🎯 +${subiu * NIVEL.pontosPorNivel} pontos (use *!distribuir*)` : '')
  )
}

async function sair(j) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  const nome = j.guilda.nome
  const chave = chaveDe(nome)
  const outros = membrosDe(chave).filter((x) => x.id !== j.id)
  let extra = ''
  if (j.guilda.cargo === 'lider' && outros.length > 0) {
    const novo = outros.sort((a, b) => (a.guilda.entrou || 0) - (b.guilda.entrou || 0))[0]
    novo.guilda.cargo = 'lider'
    extra = `\n👑 *${novo.nome}* agora é o líder.`
  } else if (outros.length === 0) {
    extra = '\n🗑️ A guilda foi desfeita (não restou ninguém).'
  }
  delete j.guilda
  await salvar()
  return `🚪 Você saiu da guilda *${nome}*.${extra}`
}

async function expulsar(j, args) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  if (j.guilda.cargo !== 'lider') return '⚠️ Só o líder pode expulsar membros.'
  const alvoNome = args.join(' ').trim().toLowerCase()
  if (!alvoNome) return 'Use: *!guilda expulsar NomeDoJogador*'
  const alvo = membrosDe(chaveDe(j.guilda.nome)).find((x) => x.nome.toLowerCase() === alvoNome)
  if (!alvo) return '⚠️ Esse jogador não está na sua guilda.'
  if (alvo.id === j.id) return '⚠️ Você não pode expulsar a si mesmo. Use *!guilda sair*.'
  delete alvo.guilda
  await salvar()
  return `🚪 *${alvo.nome}* foi expulso da guilda.`
}

export async function cmdGuilda({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const sub = (args[0] || '').toLowerCase()
  const resto = args.slice(1)
  switch (sub) {
    case 'criar': return criar(j, resto)
    case 'entrar': return entrar(j, resto)
    case 'info': return info(j)
    case 'doar': return doar(j, resto)
    case 'bonus': return bonus(j)
    case 'sair': return sair(j)
    case 'expulsar': return expulsar(j, resto)
    case '': return j.guilda ? info(j) : ajuda()
    default: return ajuda()
  }
}

export async function cmdGuildas() {
  const mapa = new Map()
  for (const x of todosJogadores()) {
    if (!x.guilda) continue
    const k = chaveDe(x.guilda.nome)
    if (!mapa.has(k)) mapa.set(k, { nome: x.guilda.nome, membros: [] })
    mapa.get(k).membros.push(x)
  }
  const lista = [...mapa.values()]
    .map((g) => ({ nome: g.nome, qtd: g.membros.length, total: tesouro(g.membros) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10)
  if (lista.length === 0) return '🏯 Ainda não existem guildas. Crie a primeira: *!guilda criar Nome*'
  const med = ['🥇', '🥈', '🥉']
  const linhas = lista.map((g, i) =>
    `${med[i] || `*${i + 1}º*`} *${g.nome}*\n     ⭐ Nível ${nivelGuilda(g.total)} | 👥 ${g.qtd}/${GUILDA.maxMembros} | 💰 ${g.total}`)
  return `🏯 *RANKING DE GUILDAS*\n${LINHA}\n\n${linhas.join('\n')}\n\n${LINHA}`
}
