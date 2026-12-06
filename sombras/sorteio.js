import { gravarJSON } from './gravar_seguro.js'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { buscarJogador, salvar } from './banco.js'
import { ehAdmin, subirNiveis } from './admin.js'
import { ITENS } from './loja.js'

const ARQ = fileURLToPath(new URL('./estado_sorteio.json', import.meta.url))
let S = { ativo: false }
try { S = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch {}
const gravar = () => { try { gravarJSON(ARQ, S) } catch {} }
const L = '---------------'
const DIA = 86400000
const dur = (t) => { const m = /^(\d+)(d|h|m)?$/i.exec(String(t || '')); if (!m) return 0; const u = (m[2] || 'm').toLowerCase(); return parseInt(m[1]) * (u === 'd' ? 86400000 : u === 'h' ? 3600000 : 60000) }
const tempo = (ms) => {
  const m = Math.max(1, Math.ceil(ms / 60000))
  return m >= 1440 ? `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h` : m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}min` : `${m}min`
}

export const ehVip = (j) => (j.vipAte || 0) > Date.now()

const descPremio = (p) => {
  if (p.tipo === 'ouro') return `💰 ${p.valor} de ouro`
  if (p.tipo === 'xp') return `✨ ${p.valor} de XP`
  if (p.tipo === 'pontos') return `🎯 ${p.valor} pontos`
  if (p.tipo === 'vip') return `👑 ${p.valor} dia(s) de VIP`
  const it = ITENS[p.chave]
  return `${it ? it.emoji + ' ' + it.nome : p.chave} x${p.valor}`
}

function darPremio(j, p) {
  if (p.tipo === 'ouro') j.ouro = (j.ouro || 0) + p.valor
  else if (p.tipo === 'pontos') j.pontos = (j.pontos || 0) + p.valor
  else if (p.tipo === 'xp') { j.xp = (j.xp || 0) + p.valor; subirNiveis(j) }
  else if (p.tipo === 'vip') j.vipAte = Math.max(Date.now(), j.vipAte || 0) + p.valor * DIA
  else if (p.tipo === 'item') {
    j.inventario ??= {}
    const it = ITENS[p.chave]
    j.inventario[p.chave] = (j.inventario[p.chave] || 0) + (it && it.tipo === 'consumivel' ? p.valor : 1)
  }
}

async function sortear() {
  const lista = S.participantes || []
  S.ativo = false
  if (!lista.length) { gravar(); return '🎁 *SORTEIO ENCERRADO*\nNinguém participou.' }
  const id = lista[Math.floor(Math.random() * lista.length)]
  const j = buscarJogador(id)
  if (j) { darPremio(j, S.premio); await salvar() }
  gravar()
  return `🎁 *SORTEIO ENCERRADO!*\n🏷️ *${S.nome || 'Sorteio'}*\n${L}\n🏆 Vencedor: *${j ? j.nome : id}*\n🎀 Prêmio: ${descPremio(S.premio)}\n👥 Participantes: ${lista.length}`
}

export async function checarSorteio() {
  if (S.ativo && Date.now() >= S.fim) return await sortear()
  return null
}

const USO = '⚠️ Use:\n*!sorteio criar ouro 5000 30*\n*!sorteio criar xp 2000 30*\n*!sorteio criar pontos 5 30*\n*!sorteio criar item id_do_item 1 30*\n*!sorteio criar vip 7 30*\n(o último número é o tempo em minutos)'

export async function cmdSorteio(ctx) {
  const fim = await checarSorteio()
  if (fim) return fim
  const args = ctx.args || []
  const sub = (args[0] || '').toLowerCase()

  if (sub === 'criar') {
    if (!ehAdmin(ctx.id)) return '⛔ Só administradores podem criar sorteio.'
    let tipo = (args[1] || '').toLowerCase()
    let premio, ini
    if (/^\d+$/.test(tipo)) { // formato antigo: !sorteio criar 5000 30
      premio = { tipo: 'ouro', valor: parseInt(args[1]) }; ini = 2
    } else if (tipo === 'item') {
      const chave = (args[2] || '').toLowerCase()
      if (!Object.hasOwn(ITENS, chave)) return '⚠️ Item não existe. Use o id, ex: epico_espada_aco'
      const q = parseInt(args[3]) || 0
      premio = { tipo: 'item', chave, valor: q }; ini = 4
    } else if (['ouro', 'xp', 'pontos', 'vip'].includes(tipo)) {
      premio = { tipo, valor: parseInt(args[2]) || 0 }; ini = 3
    } else return USO
    const ms = dur(args[ini]); const nome = args.slice(ini + 1).join(' ') || 'Sorteio'
    if (!premio.valor || premio.valor < 1 || !ms) return USO
    S = { ativo: true, nome, premio, fim: Date.now() + ms, participantes: [] }
    gravar()
    return `🎁 *SORTEIO ABERTO!*\n🏷️ *${nome}*\n${L}\n🎀 Prêmio: ${descPremio(premio)}\n⏳ Termina em ${tempo(ms)}\n\nPra entrar: *!participar*`
  }
  if (sub === 'sortear') {
    if (!ehAdmin(ctx.id)) return '⛔ Só administradores.'
    if (!S.ativo) return '⚠️ Não tem sorteio ativo.'
    return await sortear()
  }
  if (sub === 'cancelar') {
    if (!ehAdmin(ctx.id)) return '⛔ Só administradores.'
    S.ativo = false; gravar()
    return '🚫 Sorteio cancelado.'
  }
  if (!S.ativo) return '🎁 Nenhum sorteio ativo agora.'
  return `🎁 *SORTEIO ATIVO*\n🏷️ *${S.nome || 'Sorteio'}*\n${L}\n🎀 Prêmio: ${descPremio(S.premio)}\n⏳ Faltam ${tempo(S.fim - Date.now())}\n👥 Participantes: ${S.participantes.length}\n\nPra entrar: *!participar*`
}

export async function cmdParticipar(ctx) {
  const fim = await checarSorteio()
  if (fim) return fim
  if (!S.ativo) return '🎁 Nenhum sorteio ativo agora.'
  if (!buscarJogador(ctx.id)) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  if (S.participantes.includes(ctx.id)) return '✅ Você já está participando!'
  S.participantes.push(ctx.id); gravar()
  return `🎟️ Você entrou no sorteio! (${S.participantes.length} participantes)`
}

export async function cmdVip(ctx) {
  const j = buscarJogador(ctx.id)
  if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  if (!ehVip(j)) return '👑 Você não é VIP no momento.\nFique de olho nos sorteios!'
  const falta = j.vipAte - Date.now()
  const dias = Math.floor(falta / DIA)
  const horas = Math.floor((falta % DIA) / 3600000)
  return `👑 *VIP ATIVO*\n${L}\n⏳ Faltam ${dias}d ${horas}h`
}

export async function verificarSorteio() {
  const r = await checarSorteio()
  return r ? [r] : []
}
