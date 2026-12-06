import { gravarJSON } from './gravar_seguro.js'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { buscarJogador, todosJogadores, salvar } from './banco.js'

const ARQ = fileURLToPath(new URL('./estado_social.json', import.meta.url))
let S = { pedidos: {}, convites: {}, grupos: [] }
try { S = { ...S, ...JSON.parse(fs.readFileSync(ARQ, 'utf8')) } } catch {}
const gravar = () => { try { gravarJSON(ARQ, S) } catch {} }
const L = '---------------'
const VALID = 5 * 60000
const MAXG = 4
const CUSTO = 1000
const SEM = '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'

const nomeDe = (id) => (buscarJogador(id) || {}).nome || id
const achar = (nome) => {
  const n = (nome || '').trim().toLowerCase()
  if (!n) return null
  return todosJogadores().find((x) => x.nome.toLowerCase() === n) || null
}
const grupoDe = (id) => S.grupos.find((g) => g.membros.includes(id)) || null

// multiplicador de XP por grupo/casal (usar na batalha)
export function bonusSocial(id) {
  const g = grupoDe(id)
  if (!g) return 1
  let m = 1 + 0.05 * (g.membros.length - 1)
  const j = buscarJogador(id)
  if (j && j.conjuge && g.membros.includes(j.conjuge)) m += 0.10
  return m
}

// ===== CASAMENTO =====
export async function cmdCasar(ctx) {
  const j = buscarJogador(ctx.id)
  if (!j) return SEM
  if (j.conjuge) return `💍 Você já é casado(a) com *${nomeDe(j.conjuge)}*.`
  const alvo = achar((ctx.args || []).join(' '))
  if (!alvo) return '⚠️ Use: *!casar NomeExato*'
  if (alvo.id === ctx.id) return '⚠️ Você não pode casar com você mesmo kkk'
  if (alvo.conjuge) return `💔 *${alvo.nome}* já é casado(a).`
  if ((j.ouro || 0) < CUSTO) return `⚠️ O casamento custa *${CUSTO}* ouro. Você tem *${j.ouro || 0}*.`
  S.pedidos[alvo.id] = { de: ctx.id, ate: Date.now() + VALID }
  gravar()
  return `💍 *PEDIDO DE CASAMENTO*\n${L}\n*${j.nome}* pediu *${alvo.nome}* em casamento!\n\n*${alvo.nome}*, responda:\n*!aceitarcasamento* ou *!recusarcasamento*\n(vale por 5 min)`
}

export async function cmdAceitarCasamento(ctx) {
  const j = buscarJogador(ctx.id)
  if (!j) return SEM
  const p = S.pedidos[ctx.id]
  if (!p || p.ate < Date.now()) { delete S.pedidos[ctx.id]; gravar(); return '⚠️ Você não tem pedido de casamento.' }
  const a = buscarJogador(p.de)
  delete S.pedidos[ctx.id]
  if (!a) { gravar(); return '⚠️ Quem te pediu não existe mais.' }
  if (j.conjuge || a.conjuge) { gravar(); return '⚠️ Um de vocês já está casado.' }
  if ((a.ouro || 0) < CUSTO) { gravar(); return `⚠️ *${a.nome}* não tem mais ouro pro casamento.` }
  a.ouro -= CUSTO
  j.conjuge = a.id; a.conjuge = j.id
  j.casadoEm = a.casadoEm = Date.now()
  await salvar(); gravar()
  return `💒 *CASAMENTO!*\n${L}\n*${a.nome}* 💍 *${j.nome}*\nFelicidades ao casal! Jogando juntos em grupo vocês ganham bônus de XP.`
}

export async function cmdRecusarCasamento(ctx) {
  if (!S.pedidos[ctx.id]) return '⚠️ Você não tem pedido de casamento.'
  delete S.pedidos[ctx.id]; gravar()
  return '💔 Pedido recusado.'
}

export async function cmdDivorciar(ctx) {
  const j = buscarJogador(ctx.id)
  if (!j) return SEM
  if (!j.conjuge) return '⚠️ Você não é casado(a).'
  const o = buscarJogador(j.conjuge)
  const nome = nomeDe(j.conjuge)
  if (o) { delete o.conjuge; delete o.casadoEm }
  delete j.conjuge; delete j.casadoEm
  await salvar()
  return `💔 Você se divorciou de *${nome}*.`
}

// ===== GRUPO (duo/squad) =====
export async function cmdGrupo(ctx) {
  const j = buscarJogador(ctx.id)
  if (!j) return SEM
  const args = ctx.args || []
  const sub = (args[0] || '').toLowerCase()
  const resto = args.slice(1).join(' ')
  const g = grupoDe(ctx.id)

  if (sub === 'criar') {
    if (g) return '⚠️ Você já está em um grupo. Saia com *!grupo sair*'
    S.grupos.push({ lider: ctx.id, membros: [ctx.id] }); gravar()
    return `👥 *GRUPO CRIADO!*\n${L}\nConvide com *!grupo convidar Nome* (máx. ${MAXG})`
  }
  if (sub === 'convidar') {
    if (!g || g.lider !== ctx.id) return '⚠️ Só o líder pode convidar. Crie com *!grupo criar*'
    if (g.membros.length >= MAXG) return '⚠️ Grupo cheio.'
    const a = achar(resto)
    if (!a) return '⚠️ Use: *!grupo convidar NomeExato*'
    if (grupoDe(a.id)) return `⚠️ *${a.nome}* já está em um grupo.`
    S.convites[a.id] = { lider: ctx.id, ate: Date.now() + VALID }; gravar()
    return `📨 *${a.nome}*, você foi convidado(a) pro grupo de *${j.nome}*!\nEntre com *!grupo entrar* (vale 5 min)`
  }
  if (sub === 'entrar') {
    const c = S.convites[ctx.id]
    if (!c || c.ate < Date.now()) return '⚠️ Você não tem convite de grupo.'
    delete S.convites[ctx.id]
    if (g) { gravar(); return '⚠️ Você já está em um grupo.' }
    const alvo = S.grupos.find((x) => x.lider === c.lider)
    if (!alvo) { gravar(); return '⚠️ Esse grupo não existe mais.' }
    if (alvo.membros.length >= MAXG) { gravar(); return '⚠️ Grupo cheio.' }
    alvo.membros.push(ctx.id); gravar()
    return `✅ *${j.nome}* entrou no grupo de *${nomeDe(alvo.lider)}*! (${alvo.membros.length}/${MAXG})`
  }
  if (sub === 'sair') {
    if (!g) return '⚠️ Você não está em grupo.'
    g.membros = g.membros.filter((m) => m !== ctx.id)
    if (g.membros.length < 2) S.grupos = S.grupos.filter((x) => x !== g)
    else if (g.lider === ctx.id) g.lider = g.membros[0]
    gravar()
    return '🚪 Você saiu do grupo.'
  }
  if (sub === 'expulsar') {
    if (!g || g.lider !== ctx.id) return '⚠️ Só o líder pode expulsar.'
    const a = achar(resto)
    if (!a || a.id === ctx.id || !g.membros.includes(a.id)) return '⚠️ Esse jogador não está no seu grupo.'
    g.membros = g.membros.filter((m) => m !== a.id)
    if (g.membros.length < 2) S.grupos = S.grupos.filter((x) => x !== g)
    gravar()
    return `🥾 *${a.nome}* foi expulso(a) do grupo.`
  }
  if (!g) return `👥 Você não está em grupo.\n*!grupo criar* pra montar um duo/squad (até ${MAXG}).`
  const tipo = g.membros.length === 2 ? 'DUO' : 'SQUAD'
  const linhas = g.membros.map((m) => `${m === g.lider ? '👑' : '•'} ${nomeDe(m)}${j.conjuge === m ? ' 💍' : ''}`)
  const pct = Math.round((bonusSocial(ctx.id) - 1) * 100)
  return `👥 *${tipo}* (${g.membros.length}/${MAXG})\n${L}\n${linhas.join('\n')}\n${L}\n✨ Bônus de XP: +${pct}%`
}

export function membrosSeLider(id) {
  const g = grupoDe(id)
  return g && g.lider === id && g.membros.length >= 2 ? [...g.membros] : null
}
