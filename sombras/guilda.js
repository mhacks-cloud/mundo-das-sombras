// MUNDO DAS SOMBRAS - GUILDAS (cargos, recado, tesouro que não some, info completa)
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { NOME_JOGO, CLASSES, NIVEL, xpParaProximoNivel } from './config.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'
const FUSO = 'America/Sao_Paulo'
const GUILDA = { custo: 500, nivelMin: 3, maxMembros: 10, nomeMin: 3, nomeMax: 16, nivelMax: 10, maxOficiais: 2, recadoMax: 120 }

// estado extra por guilda: ouro de quem já saiu (legado) e recado
const ARQ = path.join(path.dirname(fileURLToPath(import.meta.url)), 'estado_guildas.json')
let E = {}
try { E = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch {}
const gravarE = () => { try { fs.writeFileSync(ARQ + '.tmp', JSON.stringify(E)); fs.renameSync(ARQ + '.tmp', ARQ) } catch {} }
const est = (chave) => (E[chave] ??= { legado: 0, recado: '' })

const dia = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: FUSO })
const chaveDe = (nome) => nome.trim().toLowerCase()
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const peso = (x) => (x.guilda.cargo === 'lider' ? 2 : x.guilda.cargo === 'oficial' ? 1 : 0)
const ICONE = { lider: '👑', oficial: '⚔️', membro: '•' }

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

function subirNiveis(j) {
  let subiu = 0
  while (j.nivel < (globalThis.__NIVEL_MAX ?? 200) && j.xp >= xpParaProximoNivel(j.nivel)) {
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

const membrosDe = (chave) => todosJogadores().filter((x) => x.guilda && chaveDe(x.guilda.nome) === chave)
const tesouro = (chave, membros) => membros.reduce((s, x) => s + (x.guilda.doado || 0), 0) + (E[chave]?.legado || 0)
const nivelGuilda = (total) => Math.min(GUILDA.nivelMax, 1 + Math.floor(Math.sqrt(total / 200)))
const totalParaNivel = (n) => (n - 1) * (n - 1) * 200
const barra = (p) => { const c = Math.round(Math.max(0, Math.min(1, p)) * 10); return '▰'.repeat(c) + '▱'.repeat(10 - c) }

// acha um membro da guilda por nome (sem acento, parcial se for único)
function achaMembro(chave, texto) {
  const alvo = norm(texto)
  if (!alvo) return null
  const m = membrosDe(chave)
  const exato = m.filter((x) => norm(x.nome) === alvo)
  if (exato.length === 1) return exato[0]
  const parc = m.filter((x) => norm(x.nome).startsWith(alvo) || norm(x.nome).includes(alvo))
  return parc.length === 1 ? parc[0] : null
}

// quem sai/é expulso deixa o ouro doado no tesouro
function deixarGuilda(j) {
  const chave = chaveDe(j.guilda.nome)
  est(chave).legado += j.guilda.doado || 0
  delete j.guilda
}

function ajuda() {
  return (
    `🏯 *GUILDAS - ${NOME_JOGO}*\n${LINHA}\n` +
    `• *!guilda criar Nome* - ${GUILDA.custo} ouro (nível ${GUILDA.nivelMin}+)\n` +
    '• *!guilda entrar Nome*\n• *!guilda info*\n• *!guilda doar N*\n• *!guilda bonus* - bônus diário\n' +
    '• *!guilda top* - maiores doadores\n• *!guilda sair*\n' +
    `${LINHA}\n*Liderança*\n` +
    '• *!guilda promover Nome* - vira oficial (líder)\n• *!guilda rebaixar Nome* (líder)\n' +
    '• *!guilda lider Nome* - passa a liderança\n• *!guilda recado texto* - aviso (líder/oficial)\n' +
    '• *!guilda expulsar Nome* - (líder/oficial)\n' +
    `${LINHA}\n• *!guildas* - ranking\nLimite de ${GUILDA.maxMembros} membros, ${GUILDA.maxOficiais} oficiais.`
  )
}

async function criar(j, args) {
  if (j.guilda) return `⚠️ Você já está na guilda *${j.guilda.nome}*. Saia primeiro com *!guilda sair*.`
  const nome = args.join(' ').replace(/\s+/g, ' ').trim()
  if (!nome) return 'Use: *!guilda criar NomeDaGuilda*'
  if (nome.length < GUILDA.nomeMin || nome.length > GUILDA.nomeMax) return `⚠️ O nome da guilda precisa ter de ${GUILDA.nomeMin} a ${GUILDA.nomeMax} letras.`
  if (!/^[\p{L}\p{N}_ ]+$/u.test(nome)) return '⚠️ Use só letras, números, espaço ou _ no nome.'
  if (membrosDe(chaveDe(nome)).length > 0) return `⚠️ Já existe uma guilda chamada *${nome}*.`
  if (j.nivel < GUILDA.nivelMin) return `⚠️ Você precisa do nível *${GUILDA.nivelMin}* para criar uma guilda.`
  if (j.ouro < GUILDA.custo) return `⚠️ Criar uma guilda custa *${GUILDA.custo}* ouro. Você tem *${fmt(j.ouro)}*.`
  j.ouro -= GUILDA.custo
  delete E[chaveDe(nome)] // nome novo começa zerado
  j.guilda = { nome, cargo: 'lider', entrou: Date.now(), doado: 0, bonusDia: '' }
  await salvar(); gravarE()
  return `🏯 *GUILDA CRIADA!*\n${LINHA}\n🛡️ *${nome}*\n👑 Líder: ${j.nome}\n💰 -${GUILDA.custo} ouro\n${LINHA}\nChame os amigos: *!guilda entrar ${nome}*`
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
  const rec = E[chaveDe(oficial)]?.recado
  return `🏯 Você entrou na guilda *${oficial}*!${rec ? `\n📢 ${rec}` : ''}\nVeja os detalhes com *!guilda info*`
}

async function info(j) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.\nCrie uma com *!guilda criar Nome* ou entre com *!guilda entrar Nome*'
  const chave = chaveDe(j.guilda.nome)
  const membros = membrosDe(chave)
  const total = tesouro(chave, membros)
  const nv = nivelGuilda(total)
  let prog
  if (nv >= GUILDA.nivelMax) prog = `${barra(1)} nível máximo`
  else {
    const a = totalParaNivel(nv), b = totalParaNivel(nv + 1)
    prog = `${barra((total - a) / (b - a))} ${Math.floor(((total - a) / (b - a)) * 100)}% · faltam ${fmt(b - total)} p/ nv ${nv + 1}`
  }
  const ord = [...membros].sort((a, b) => peso(b) - peso(a) || b.nivel - a.nivel)
  const lista = ord.map((x) => `${ICONE[x.guilda.cargo] || '•'} ${x.nome} ${CLASSES[x.classe]?.emoji || ''} Nv ${x.nivel}`).join('\n')
  const top = [...membros].filter((x) => (x.guilda.doado || 0) > 0).sort((a, b) => b.guilda.doado - a.guilda.doado).slice(0, 3)
  const med = ['🥇', '🥈', '🥉']
  const rec = E[chave]?.recado
  return (
    `🏯 *GUILDA ${j.guilda.nome.toUpperCase()}*\n${LINHA}\n` +
    `⭐ Nível *${nv}*\n${prog}\n💰 Tesouro: *${fmt(total)}* · 👥 ${membros.length}/${GUILDA.maxMembros}\n` +
    (rec ? `📢 _${rec}_\n` : '') +
    `${LINHA}\n${lista}\n${LINHA}\n` +
    (top.length ? `🏆 *Top doadores*\n${top.map((x, i) => `${med[i]} ${x.nome} — ${fmt(x.guilda.doado)}`).join('\n')}\n${LINHA}\n` : '') +
    `🎁 Bônus diário: ${30 * nv} ouro + ${10 * nv} XP (*!guilda bonus*)\nSeu cargo: ${ICONE[j.guilda.cargo]} ${j.guilda.cargo}`
  )
}

async function topDoadores(j) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  const chave = chaveDe(j.guilda.nome)
  const m = membrosDe(chave).sort((a, b) => (b.guilda.doado || 0) - (a.guilda.doado || 0))
  const med = ['🥇', '🥈', '🥉']
  const l = E[chave]?.legado || 0
  return `🏆 *DOADORES - ${j.guilda.nome}*\n${LINHA}\n${m.map((x, i) => `${med[i] || `${i + 1}º`} ${x.nome} — ${fmt(x.guilda.doado || 0)}`).join('\n')}` +
    (l ? `\n${LINHA}\n🕊️ De ex-membros: ${fmt(l)}` : '')
}

async function doar(j, args) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  if (!/^\d{1,9}$/.test(args[0] || '')) return 'Use: *!guilda doar quantidade*\nExemplo: *!guilda doar 100*'
  const qtd = Number(args[0])
  if (qtd < 1) return '⚠️ A quantidade precisa ser pelo menos 1.'
  if (qtd > j.ouro) return `⚠️ Você só tem *${fmt(j.ouro)}* ouro.`
  const chave = chaveDe(j.guilda.nome)
  const antes = nivelGuilda(tesouro(chave, membrosDe(chave)))
  j.ouro -= qtd
  j.guilda.doado = (j.guilda.doado || 0) + qtd
  const total = tesouro(chave, membrosDe(chave))
  const depois = nivelGuilda(total)
  await salvar()
  return `💰 *DOAÇÃO REALIZADA!*\n${LINHA}\nVocê doou *${fmt(qtd)}* ouro para *${j.guilda.nome}*.\n🏦 Tesouro: *${fmt(total)}*` +
    (depois > antes ? `\n\n🎉 *A GUILDA SUBIU PARA O NÍVEL ${depois}!*` : '')
}

async function bonus(j) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  const hoje = dia(Date.now())
  if (j.guilda.bonusDia === hoje) return '✅ Você já coletou o bônus da guilda hoje. Volte amanhã!'
  const chave = chaveDe(j.guilda.nome)
  const nv = nivelGuilda(tesouro(chave, membrosDe(chave)))
  const ouro = 30 * nv, xp = 10 * nv
  j.ouro += ouro
  j.xp += xp
  j.guilda.bonusDia = hoje
  const antes = j.nivel
  const subiu = subirNiveis(j)
  await salvar()
  return `🎁 *BÔNUS DA GUILDA!*\n${LINHA}\n🏯 ${j.guilda.nome} (nível ${nv})\n💰 +${ouro} ouro | ✨ +${xp} XP` +
    (subiu > 0 ? `\n\n🌟 *LEVEL UP!* Nível ${antes} ➜ *${j.nivel}*\n🎯 +${subiu * NIVEL.pontosPorNivel} pontos (use *!distribuir*)` : '')
}

async function sair(j) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  const nome = j.guilda.nome
  const chave = chaveDe(nome)
  const outros = membrosDe(chave).filter((x) => x.id !== j.id)
  let extra = ''
  if (j.guilda.cargo === 'lider' && outros.length > 0) {
    const novo = outros.sort((a, b) => peso(b) - peso(a) || (a.guilda.entrou || 0) - (b.guilda.entrou || 0))[0]
    novo.guilda.cargo = 'lider'
    extra = `\n👑 *${novo.nome}* agora é o líder.`
  }
  if (outros.length === 0) {
    delete E[chave]
    delete j.guilda
    extra = '\n🗑️ A guilda foi desfeita (não restou ninguém).'
  } else deixarGuilda(j)
  await salvar(); gravarE()
  return `🚪 Você saiu da guilda *${nome}*.${extra}`
}

async function expulsar(j, args) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  if (j.guilda.cargo === 'membro') return '⚠️ Só o líder e os oficiais podem expulsar.'
  if (!args.length) return 'Use: *!guilda expulsar NomeDoJogador*'
  const alvo = achaMembro(chaveDe(j.guilda.nome), args.join(' '))
  if (!alvo) return '⚠️ Não achei esse jogador na sua guilda (ou o nome bate com mais de um).'
  if (alvo.id === j.id) return '⚠️ Você não pode expulsar a si mesmo. Use *!guilda sair*.'
  if (peso(alvo) >= peso(j)) return '⚠️ Você só pode expulsar quem tem cargo menor que o seu.'
  deixarGuilda(alvo)
  await salvar(); gravarE()
  return `🚪 *${alvo.nome}* foi expulso da guilda.`
}

async function mudarCargo(j, args, novo) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  if (j.guilda.cargo !== 'lider') return '⚠️ Só o líder pode mudar cargos.'
  const chave = chaveDe(j.guilda.nome)
  const alvo = achaMembro(chave, args.join(' '))
  if (!alvo) return `Use: *!guilda ${novo === 'oficial' ? 'promover' : 'rebaixar'} NomeDoJogador*`
  if (alvo.id === j.id) return '⚠️ Você já é o líder.'
  if (alvo.guilda.cargo === novo) return `⚠️ *${alvo.nome}* já é ${novo}.`
  if (novo === 'oficial' && membrosDe(chave).filter((x) => x.guilda.cargo === 'oficial').length >= GUILDA.maxOficiais) return `⚠️ O limite é ${GUILDA.maxOficiais} oficiais.`
  alvo.guilda.cargo = novo
  await salvar()
  return novo === 'oficial' ? `⚔️ *${alvo.nome}* agora é *oficial* da guilda!` : `⬇️ *${alvo.nome}* voltou a ser membro.`
}

async function passarLider(j, args) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  if (j.guilda.cargo !== 'lider') return '⚠️ Só o líder pode passar a liderança.'
  const alvo = achaMembro(chaveDe(j.guilda.nome), args.join(' '))
  if (!alvo || alvo.id === j.id) return 'Use: *!guilda lider NomeDoJogador* (outro membro da guilda)'
  alvo.guilda.cargo = 'lider'
  j.guilda.cargo = 'oficial'
  await salvar()
  return `👑 *${alvo.nome}* é o novo líder de *${j.guilda.nome}*. Você agora é oficial.`
}

async function recado(j, args) {
  if (!j.guilda) return '⚠️ Você não está em nenhuma guilda.'
  if (j.guilda.cargo === 'membro') return '⚠️ Só o líder e os oficiais definem o recado.'
  const txt = args.join(' ').replace(/\s+/g, ' ').trim()
  const chave = chaveDe(j.guilda.nome)
  if (['limpar', 'apagar', 'remover'].includes(norm(txt))) { est(chave).recado = ''; gravarE(); return '🧹 Recado removido.' }
  if (!txt) return 'Use: *!guilda recado seu aviso aqui* (ou *!guilda recado limpar*)'
  if (txt.length > GUILDA.recadoMax) return `⚠️ O recado pode ter até ${GUILDA.recadoMax} letras (o seu tem ${txt.length}).`
  est(chave).recado = txt
  gravarE()
  return `📢 Recado da guilda atualizado:\n_${txt}_`
}

export async function cmdGuilda({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const sub = norm(args[0])
  const resto = args.slice(1)
  switch (sub) {
    case 'criar': return criar(j, resto)
    case 'entrar': return entrar(j, resto)
    case 'info': case 'membros': return info(j)
    case 'doar': return doar(j, resto)
    case 'bonus': return bonus(j)
    case 'top': case 'doadores': return topDoadores(j)
    case 'sair': return sair(j)
    case 'expulsar': return expulsar(j, resto)
    case 'promover': return mudarCargo(j, resto, 'oficial')
    case 'rebaixar': return mudarCargo(j, resto, 'membro')
    case 'lider': return passarLider(j, resto)
    case 'recado': case 'aviso': return recado(j, resto)
    case '': return j.guilda ? info(j) : ajuda()
    default: return ajuda()
  }
}

export async function cmdGuildas() {
  const mapa = new Map()
  for (const x of todosJogadores()) {
    if (!x.guilda) continue
    const k = chaveDe(x.guilda.nome)
    if (!mapa.has(k)) mapa.set(k, { chave: k, nome: x.guilda.nome, membros: [] })
    mapa.get(k).membros.push(x)
  }
  const lista = [...mapa.values()]
    .map((g) => ({ nome: g.nome, qtd: g.membros.length, total: tesouro(g.chave, g.membros), lider: g.membros.find((m) => m.guilda.cargo === 'lider')?.nome }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10)
  if (lista.length === 0) return '🏯 Ainda não existem guildas. Crie a primeira: *!guilda criar Nome*'
  const med = ['🥇', '🥈', '🥉']
  const linhas = lista.map((g, i) =>
    `${med[i] || `*${i + 1}º*`} *${g.nome}*${g.lider ? ` · 👑 ${g.lider}` : ''}\n     ⭐ Nível ${nivelGuilda(g.total)} | 👥 ${g.qtd}/${GUILDA.maxMembros} | 💰 ${fmt(g.total)}`)
  return `🏯 *RANKING DE GUILDAS*\n${LINHA}\n\n${linhas.join('\n\n')}\n\n${LINHA}`
}
