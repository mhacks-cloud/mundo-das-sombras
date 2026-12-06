import { gravarJSON } from './gravar_seguro.js'
// !squad criar | entrar Nome | sair | ver
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { buscarJogador, todosJogadores } from './banco.js'

const RAIZ = fileURLToPath(new URL('../', import.meta.url))
const ARQ = path.join(RAIZ, 'dados', 'squads.json')
export const MAX_SQUAD = 4
const LINHA = '━━━━━━━━━━━━━━'

const PAPEIS = { paladino: 'tank', gladiador: 'tank', bardo: 'healer', estigio: 'healer' }
const ROTULO = { tank: '🛡️ Tank', healer: '💚 Healer', dano: '⚔️ Dano' }

export function papelDe(classe) {
  return PAPEIS[classe] || 'dano'
}

function ler() {
  let d = { proximo: 1, squads: {} }
  try {
    const lido = JSON.parse(fs.readFileSync(ARQ, 'utf8'))
    if (lido && lido.squads) d = lido
  } catch (e) {}
  for (const [n, s] of Object.entries(d.squads)) {
    s.membros = s.membros.filter((m) => buscarJogador(m))
    if (s.membros.length === 0) delete d.squads[n]
    else if (!s.membros.includes(s.lider)) s.lider = s.membros[0]
  }
  return d
}

function gravar(d) {
  fs.mkdirSync(path.dirname(ARQ), { recursive: true })
  gravarJSON(ARQ, d, 2)
}

function achar(d, id) {
  for (const [n, s] of Object.entries(d.squads)) {
    if (s.membros.includes(id)) return { n, s }
  }
  return null
}

export function squadDoJogador(id) {
  return achar(ler(), id)
}

export function composicaoSquad(s) {
  const c = { tank: 0, healer: 0, dano: 0 }
  for (const m of s.membros) {
    const j = buscarJogador(m)
    if (j) c[papelDe(j.classe)]++
  }
  return c
}

function textoVer(s) {
  const c = composicaoSquad(s)
  const linhas = s.membros.map((m) => {
    const j = buscarJogador(m)
    const coroa = m === s.lider ? '👑 ' : ''
    return `${coroa}*${j.nome}* | Nv ${j.nivel} | ${j.classe || 'sem classe'} | ${ROTULO[papelDe(j.classe)]}`
  })
  const falta = []
  if (c.tank < 1) falta.push('1 tank (paladino ou gladiador)')
  if (c.healer < 1) falta.push('1 healer (bardo ou estigio)')
  if (c.dano < 2) falta.push(`${2 - c.dano} de dano`)
  let situacao
  if (falta.length === 0 && s.membros.length === MAX_SQUAD) {
    situacao = '✅ Composição completa! Pronto para a raid.'
  } else if (s.membros.length === MAX_SQUAD) {
    situacao = `⚠️ Squad cheio, mas faltam: ${falta.join(', ')}.\nAlguém precisa sair ou trocar de classe.`
  } else {
    situacao = `⏳ Faltam: ${falta.join(', ')}.`
  }
  return (
    `🛡️ *SQUAD* (${s.membros.length}/${MAX_SQUAD})\n${LINHA}\n` +
    linhas.join('\n') +
    `\n${LINHA}\n${situacao}`
  )
}

const AJUDA =
  '🛡️ *SQUAD*\n' +
  'Use:\n' +
  '*!squad criar*: cria seu squad\n' +
  '*!squad entrar Nome*: entra no squad de um jogador (nome exato do personagem)\n' +
  '*!squad sair*: sai do squad\n' +
  '*!squad ver*: mostra seu squad'

export async function cmdSquad({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  const a = args || []
  const acao = String(a[0] || '').toLowerCase()
  const d = ler()
  const meu = achar(d, id)

  if (acao === 'criar') {
    if (meu) return '⚠️ Você já está em um squad. Use *!squad sair* antes.'
    const n = String(d.proximo)
    d.proximo += 1
    d.squads[n] = { lider: id, membros: [id] }
    gravar(d)
    return `✅ Squad criado! Chame os amigos:\n*!squad entrar ${j.nome}*`
  }

  if (acao === 'entrar') {
    if (meu) return '⚠️ Você já está em um squad. Use *!squad sair* antes.'
    const nome = a.slice(1).join(' ').trim().toLowerCase()
    if (!nome) return 'Use: *!squad entrar Nome*\nO nome é o de quem já está no squad.'
    const alvo = todosJogadores().find((x) => x.nome.toLowerCase() === nome)
    if (!alvo) return '⚠️ Jogador não encontrado. Use o nome exato do personagem.'
    const dele = achar(d, alvo.id)
    if (!dele) return `⚠️ *${alvo.nome}* não está em nenhum squad.`
    if (dele.s.membros.length >= MAX_SQUAD) return '⚠️ Esse squad já está cheio (4/4).'
    dele.s.membros.push(id)
    gravar(d)
    return `✅ Você entrou no squad de *${alvo.nome}*!\n\n` + textoVer(dele.s)
  }

  if (acao === 'sair') {
    if (!meu) return '⚠️ Você não está em nenhum squad.'
    meu.s.membros = meu.s.membros.filter((m) => m !== id)
    if (meu.s.membros.length === 0) {
      delete d.squads[meu.n]
    } else if (meu.s.lider === id) {
      meu.s.lider = meu.s.membros[0]
    }
    gravar(d)
    return '✅ Você saiu do squad.'
  }

  if (acao === 'ver') {
    if (!meu) return '⚠️ Você não está em nenhum squad. Use *!squad criar*.'
    return textoVer(meu.s)
  }

  return AJUDA
}
