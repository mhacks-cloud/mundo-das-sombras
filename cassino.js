// OTO BETS - OS FALIDOS | cassino profissional
// Jogos: slot (jackpot progressivo), blackjack (dobrar, banca confere 21, 3:2), roleta (cor, par/ímpar,
// alto/baixo, dúzias, número), dado, cara/coroa, raspadinha, transferir.
// Extras: níveis VIP, cashback, limite diário de perda, extrato, ranking, sorteio seguro (crypto),
// reembolso automático do blackjack se o bot reiniciar no meio da partida.
import { randomInt } from 'node:crypto'
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { conta, salvar, numero, moedas } from './slot.js'
import { grupoPermitido } from './grupos.js'

// ---------------- configuração ----------------
const MIN = 1
const ESPERA_SEG = 3
const BJ_TEMPO_SEG = 90
const JACKPOT_BASE = 500
const JACKPOT_PARTE = 0.03 // 3% de cada aposta no slot alimenta o jackpot
const JACKPOT_MIN_APOSTA = 10
const VERDE_PAGA = 35 // verde (0) paga igual a um número (antes: 14)
const FUSO = 'America/Sao_Paulo'
const ARQ_DADOS = 'cassino_dados.json'
const USAR_GIF = true // manda a animação do slot (pasta otobets_gifs); se faltar, usa a animação em texto
const PASTA_GIF = fileURLToPath(new URL('./otobets_gifs/', import.meta.url))
const L = '━━━━━━━━━━━━━━━━━━'

// nível VIP: apostado total -> aposta máxima e cashback
const VIP = [
  { nome: 'Bronze', emoji: '🥉', de: 0, max: 1000, cash: 0.03 },
  { nome: 'Prata', emoji: '🥈', de: 2000, max: 2000, cash: 0.05 },
  { nome: 'Ouro', emoji: '🥇', de: 10000, max: 5000, cash: 0.07 },
  { nome: 'Platina', emoji: '💠', de: 50000, max: 10000, cash: 0.09 },
  { nome: 'Diamante', emoji: '💎', de: 200000, max: 25000, cash: 0.12 },
]
const CASHBACK_TETO = 5000
const CASHBACK_ESPERA = 24 * 3600 * 1000

const SIMBOLOS = [
  { emoji: '🍒', premio: 5 }, { emoji: '🍋', premio: 5 }, { emoji: '🍇', premio: 8 },
  { emoji: '🔔', premio: 10 }, { emoji: '💎', premio: 15 }, { emoji: '7️⃣', premio: 25 },
]
const VERMELHOS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36])
const NAIPES = ['♠️', '♥️', '♦️', '♣️']
const FACES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const COMANDOS = [
  '!cassino', '!slot', '!dado', '!cf', '!roleta', '!transferir', '!bj', '!pedir', '!parar', '!dobrar', '!raspa',
  '!jackpot', '!extrato', '!vipcassino', '!cashback', '!limitecassino', '!topcassino',
]

const ultimo = new Map()
const avisou = new Map()
const jogos = new Map()
let animar = true

// ---------------- utilidades ----------------
const sort = (n) => randomInt(0, n) // 0..n-1
const fmt = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
const hojeBRT = () => new Date().toLocaleDateString('sv-SE', { timeZone: FUSO })
const horaBRT = (t) => new Date(t).toLocaleTimeString('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' })
const barra = (a, b, n = 10) => { const c = Math.max(0, Math.min(n, Math.round((b > 0 ? a / b : 0) * n))); return '█'.repeat(c) + '░'.repeat(n - c) }

// dados globais do cassino (jackpot por grupo, histórico da roleta). Gravação atômica.
let dados = {}
try { dados = JSON.parse(readFileSync(ARQ_DADOS, 'utf8')) || {} } catch { dados = {} }
function salvarDados() {
  try { writeFileSync(ARQ_DADOS + '.tmp', JSON.stringify(dados)); renameSync(ARQ_DADOS + '.tmp', ARQ_DADOS) } catch (e) { console.log('[cassino] erro ao gravar:', e.message) }
}
const gd = (jid) => (dados[jid] ??= { jackpot: JACKPOT_BASE, roleta: [] })
const jackpot = (jid) => Math.max(JACKPOT_BASE, Number(gd(jid).jackpot) || 0)

// estado extra de cada conta (fica dentro da própria conta em moedas.json)
function cs(c) {
  const e = (c.cs && typeof c.cs === 'object') ? c.cs : (c.cs = {})
  e.jogadas ??= 0; e.apostado ??= 0; e.ganho ??= 0; e.maior = Number(e.maior) || 0; e.jackpots ??= 0
  e.hist ??= []; e.dia ??= { d: '', net: 0 }; e.limite ??= 0
  e.base ??= { a: 0, g: 0 }; e.cashT ??= 0
  return e
}
const nivelDe = (apostado) => { let n = VIP[0]; for (const v of VIP) if (apostado >= v.de) n = v; return n }
const proximo = (apostado) => VIP.find((v) => v.de > apostado)

// estorna blackjack que ficou aberto se o bot reiniciou
for (const grupo of Object.values(moedas)) {
  if (!grupo || typeof grupo !== 'object') continue
  for (const c of Object.values(grupo)) {
    if (c && c.cs && c.cs.bjPend > 0) { c.saldo += c.cs.bjPend; c.cs.bjPend = 0 }
  }
}
try { salvar() } catch {}

// ---------------- apostas ----------------
function numeroApostado(txt, c) {
  const t = String(txt ?? '').toLowerCase().trim()
  const max = nivelDe(cs(c).apostado).max
  if (['tudo', 'all', 'allin'].includes(t)) return c.saldo >= MIN ? Math.min(c.saldo, max) : null
  if (t === 'metade') return c.saldo >= 2 ? Math.min(Math.floor(c.saldo / 2), max) : null
  const m = /^(\d+(?:[.,]\d+)?)(k|mil)?$/.exec(t.replace(/\.(?=\d{3}(\D|$))/g, ''))
  if (!m) return null
  const v = Math.floor(Number(m[1].replace(',', '.')) * (m[2] ? 1000 : 1))
  return Number.isSafeInteger(v) && v > 0 ? v : null
}
function lerAposta(txt, c) {
  const e = cs(c); const max = nivelDe(e.apostado).max
  const a = numeroApostado(txt, c)
  if (!a) return { erro: `⚠️ Informe a aposta (${MIN} a ${fmt(max)}). Ex: *50*, *1k*, *metade* ou *tudo*` }
  if (a < MIN || a > max) return { erro: `⚠️ Aposta de ${MIN} a ${fmt(max)} moedas${max < 25000 ? ' (suba de nível VIP para apostar mais: !vipcassino)' : ''}.` }
  if (a > c.saldo) return { erro: `⚠️ Saldo insuficiente. Você tem *${fmt(c.saldo)}* moedas.` }
  const e2 = cs(c); if (e2.dia.d !== hojeBRT()) e2.dia = { d: hojeBRT(), net: 0 }
  if (e2.limite > 0 && e2.dia.net <= -e2.limite) {
    return { erro: `🛑 Você atingiu seu limite diário de perda (${fmt(e2.limite)}). Volte amanhã ou mude com *!limitecassino*.` }
  }
  return { aposta: a }
}

// registra o resultado de uma jogada (já com saldo ajustado). Retorna aviso de nível, se subiu.
function contabilizar(c, jogo, aposta, retorno) {
  const e = cs(c); const antes = nivelDe(e.apostado)
  e.jogadas += 1; e.apostado += aposta; e.ganho += retorno
  if (retorno - aposta > e.maior) e.maior = retorno - aposta
  if (e.dia.d !== hojeBRT()) e.dia = { d: hojeBRT(), net: 0 }
  e.dia.net += retorno - aposta
  e.hist.push({ t: Date.now(), j: jogo, a: aposta, r: retorno })
  if (e.hist.length > 15) e.hist.shift()
  const depois = nivelDe(e.apostado)
  return depois.nome !== antes.nome ? `\n🎖️ *Subiu para VIP ${depois.emoji} ${depois.nome}!* Aposta máx ${fmt(depois.max)} • cashback ${Math.round(depois.cash * 100)}%` : ''
}
const rodape = (c) => `\n${L}\n💰 Saldo: *${fmt(c.saldo)}*`
const lucroTxt = (aposta, retorno) => {
  const l = retorno - aposta
  return l > 0 ? `🎉 *GANHOU ${fmt(l)}!*` : l === 0 ? '🤝 *EMPATE* — aposta devolvida' : `😕 *Perdeu ${fmt(-l)}*`
}

// ---------------- cartas ----------------
const puxar = () => ({ f: FACES[sort(13)], n: NAIPES[sort(4)] })
const vc = (x) => (x.f === 'A' ? 11 : ['J', 'Q', 'K'].includes(x.f) ? 10 : parseInt(x.f))
function total(mao) {
  let t = 0, as = 0
  for (const x of mao) { t += vc(x); if (x.f === 'A') as++ }
  while (t > 21 && as > 0) { t -= 10; as-- }
  return { t, soft: as > 0 }
}
const mostrar = (mao) => mao.map((x) => x.f + x.n).join('  ')
const ehBJ = (mao) => mao.length === 2 && total(mao).t === 21

function textoBJ(g, esconder = true, extra = '') {
  const tp = total(g.player)
  const banca = esconder ? `${g.dealer[0].f}${g.dealer[0].n}  🂠` : `${mostrar(g.dealer)}  → *${total(g.dealer).t}*`
  return `🃏 *BLACKJACK*  •  aposta *${fmt(g.aposta)}*\n${L}\nVocê: ${mostrar(g.player)}  → *${tp.t}*${tp.soft ? ' (soft)' : ''}\nBanca: ${banca}${extra}`
}

function liquidarBJ(g, motivo) {
  // motivo: 'parar' | 'estouro' | 'timeout'
  const c = g.c
  jogos.delete(g.chave); clearTimeout(g.timer)
  cs(c).bjPend = 0
  const tp = total(g.player).t
  let retorno = 0, nota = ''
  if (tp > 21) { nota = '\n💥 *Estourou!*' }
  else {
    while (total(g.dealer).t < 17) g.dealer.push(puxar())
    const td = total(g.dealer).t
    if (td > 21 || tp > td) retorno = g.aposta * 2
    else if (tp === td) retorno = g.aposta
    if (td > 21) nota = '\n💥 *A banca estourou!*'
  }
  c.saldo += retorno
  const up = contabilizar(c, 'blackjack', g.aposta, retorno)
  salvar()
  const pre = motivo === 'timeout' ? `\n⏰ _Tempo esgotado: parei por você._` : ''
  return textoBJ(g, false, nota + pre) + `\n${L}\n${lucroTxt(g.aposta, retorno)}${up}\n💰 Saldo: *${fmt(c.saldo)}*`
}

// ---------------- principal ----------------
export async function cassino(sock, msg, m, texto, jid) {
  if (!jid.endsWith('@g.us')) return false
  const partes = texto.split(/\s+/)
  const cmd = partes[0].toLowerCase()
  if (!COMANDOS.includes(cmd)) return false
  if (!grupoPermitido(jid)) return false

  const quemJid = msg.key.participant || null
  const chave = numero(quemJid || sock.user?.id || 'dono')
  const c = conta(jid, chave, quemJid)
  const e = cs(c)
  const responder = (t, extra) => sock.sendMessage(jid, { text: t, ...extra }, { quoted: msg })
  const chaveJogo = jid + ':' + chave
  const nv = nivelDe(e.apostado)

  // ---- painel ----
  if (cmd === '!cassino') {
    await responder(
      '👑 *O T O B E T S* 👑\n🎲 *OS FALIDOS* 🎲\n_Onde a sorte é pouca e a coragem é muita._\n' +
      `${L}\n💰 Saldo: *${fmt(c.saldo)}*   ${nv.emoji} VIP ${nv.nome}\n💎 Jackpot: *${fmt(jackpot(jid))}*\n${L}\n` +
      '🎰 *!slot* [aposta]  _(777 leva o jackpot)_\n' +
      '🃏 *!bj* [aposta]  → !pedir • !parar • !dobrar\n' +
      '🎡 *!roleta* vermelho|preto|par|impar|alto|baixo|d1|d2|d3|0-36 [aposta]\n' +
      '🎲 *!dado* [aposta]  _(você x bot)_\n' +
      '🪙 *!cf* cara|coroa [aposta]\n' +
      '🎟️ *!raspa* [aposta]\n' +
      `${L}\n` +
      '📒 *!extrato*  🏆 *!topcassino*  💎 *!jackpot*\n' +
      '🎖️ *!vipcassino*  💸 *!cashback*  🛑 *!limitecassino*\n' +
      '💰 *!saldo*  🎁 *!diario*  🏅 *!ricos*  🥷 *!roubar*  📤 *!transferir*\n' +
      `${L}\nSua aposta máxima: *${fmt(nv.max)}*. Dá pra usar *tudo*, *metade* e *1k*.\n🍀 Jogue com responsabilidade.`
    )
    return true
  }

  if (cmd === '!jackpot') {
    await responder(`💎 *JACKPOT PROGRESSIVO*\n${L}\nAcumulado: *${fmt(jackpot(jid))}* moedas\nCada !slot alimenta o prêmio com ${Math.round(JACKPOT_PARTE * 100)}%.\nTrio de 7️⃣ (aposta de ${JACKPOT_MIN_APOSTA}+) leva tudo!`)
    return true
  }

  if (cmd === '!extrato') {
    const net = e.ganho - e.apostado
    const linhas = e.hist.slice(-10).reverse().map((h) => {
      const l = h.r - h.a
      return `${l > 0 ? '🟢' : l === 0 ? '⚪' : '🔴'} ${horaBRT(h.t)} ${h.j} ${l >= 0 ? '+' : ''}${fmt(l)}`
    })
    await responder(
      `📒 *EXTRATO*\n${L}\nJogadas: *${fmt(e.jogadas)}* • apostado *${fmt(e.apostado)}*\n` +
      `${net >= 0 ? '📈 Lucro total: +' : '📉 Prejuízo total: '}*${fmt(net)}*\n🏅 Maior prêmio: *${fmt(e.maior)}* • 💎 Jackpots: *${e.jackpots}*\n` +
      (e.limite ? `🛑 Limite diário: ${fmt(e.limite)} (hoje ${fmt(Math.min(0, e.dia.d === hojeBRT() ? e.dia.net : 0))})\n` : '') +
      `${L}\n` + (linhas.length ? linhas.join('\n') : '_Nenhuma jogada ainda._')
    )
    return true
  }

  if (cmd === '!vipcassino') {
    const prox = proximo(e.apostado)
    const tabela = VIP.map((v) => `${v.emoji} ${v.nome}: ${fmt(v.de)}+ → aposta até ${fmt(v.max)} • cashback ${Math.round(v.cash * 100)}%`).join('\n')
    await responder(
      `🎖️ *VIP DO CASSINO*\n${L}\nSeu nível: ${nv.emoji} *${nv.nome}*\nApostado: *${fmt(e.apostado)}*\n` +
      (prox ? `${barra(e.apostado - nv.de, prox.de - nv.de)}\nFaltam *${fmt(prox.de - e.apostado)}* para ${prox.emoji} ${prox.nome}\n` : '👑 Nível máximo!\n') +
      `${L}\n${tabela}`
    )
    return true
  }

  if (cmd === '!cashback') {
    const agora = Date.now()
    if (agora - e.cashT < CASHBACK_ESPERA) {
      const f = CASHBACK_ESPERA - (agora - e.cashT)
      await responder(`⏳ Você já resgatou. Volte em ${Math.floor(f / 3600000)}h${Math.floor((f % 3600000) / 60000)}min.`)
      return true
    }
    const perda = (e.apostado - e.base.a) - (e.ganho - e.base.g)
    if (perda <= 0) { await responder(`💸 Sem perdas desde o último resgate. Seu cashback é de *${Math.round(nv.cash * 100)}%* sobre o que você perde (nível ${nv.nome}).`); return true }
    const valor = Math.min(CASHBACK_TETO, Math.floor(perda * nv.cash))
    if (valor < 1) { await responder('💸 Perda ainda muito pequena para gerar cashback.'); return true }
    c.saldo += valor; e.cashT = agora; e.base = { a: e.apostado, g: e.ganho }
    salvar()
    await responder(`💸 *CASHBACK ${nv.emoji}*\n${L}\nPerdas: ${fmt(perda)} × ${Math.round(nv.cash * 100)}%\n✅ Você recebeu *${fmt(valor)}* moedas.\n💰 Saldo: *${fmt(c.saldo)}*`)
    return true
  }

  if (cmd === '!limitecassino') {
    const a = String(partes[1] ?? '').toLowerCase()
    if (!a) { await responder(`🛑 *LIMITE DIÁRIO DE PERDA*\nAtual: ${e.limite ? '*' + fmt(e.limite) + '*' : '*desligado*'}\nUse: *!limitecassino 500* ou *!limitecassino off*\n_Ao perder esse valor no dia, o cassino fecha pra você até amanhã._`); return true }
    if (['off', 'desligar', '0'].includes(a)) { e.limite = 0; salvar(); await responder('🛑 Limite diário desligado.'); return true }
    const v = numeroApostado(a, { saldo: 0, cs: e })
    if (!v || v < 10) { await responder('Use: *!limitecassino 500* (mínimo 10) ou *!limitecassino off*'); return true }
    e.limite = v; salvar(); await responder(`🛑 Limite diário de perda: *${fmt(v)}* moedas.`)
    return true
  }

  if (cmd === '!topcassino') {
    const lista = Object.values(moedas[jid] || {}).filter((x) => x && x.jid && x.cs && x.cs.jogadas > 0)
    const top = [...lista].sort((a, b) => (b.cs.ganho - b.cs.apostado) - (a.cs.ganho - a.cs.apostado)).slice(0, 5)
    if (!top.length) { await responder('Ninguém jogou ainda. Use *!slot* ou *!bj*.'); return true }
    const med = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣']
    await responder(
      `🏆 *TOP LUCRO DO CASSINO*\n${L}\n` + top.map((x, i) => { const l = x.cs.ganho - x.cs.apostado; return `${med[i]} @${numero(x.jid)} — ${l >= 0 ? '+' : ''}${fmt(l)} (${fmt(x.cs.jogadas)} jogadas)` }).join('\n'),
      { mentions: top.map((x) => x.jid) }
    )
    return true
  }

  // ---- blackjack: ações da mão (sem espera) ----
  if (cmd === '!pedir' || cmd === '!parar' || cmd === '!dobrar') {
    const g = jogos.get(chaveJogo)
    if (!g) { await responder('Você não tem blackjack em andamento. Use *!bj 50*'); return true }
    if (cmd === '!dobrar') {
      if (g.player.length !== 2) { await responder('⚠️ Só dá pra dobrar na primeira jogada (com 2 cartas).'); return true }
      if (c.saldo < g.aposta) { await responder(`⚠️ Saldo insuficiente para dobrar (precisa de ${fmt(g.aposta)}).`); return true }
      c.saldo -= g.aposta; g.aposta *= 2; cs(c).bjPend = g.aposta
      g.player.push(puxar())
      await responder(liquidarBJ(g, 'parar'))
      return true
    }
    if (cmd === '!pedir') {
      g.player.push(puxar())
      const t = total(g.player).t
      if (t > 21 || t === 21) { await responder(liquidarBJ(g, t > 21 ? 'estouro' : 'parar')); return true }
      await responder(textoBJ(g) + `\n${L}\n*!pedir*  •  *!parar*`)
      return true
    }
    await responder(liquidarBJ(g, 'parar'))
    return true
  }

  // ---- espera entre apostas ----
  const agora = Date.now()
  if (agora - (ultimo.get(chave) || 0) < ESPERA_SEG * 1000) {
    if (agora - (avisou.get(chave) || 0) > 6000) { avisou.set(chave, agora); await responder(`⏳ Calma, aguarde ${ESPERA_SEG}s entre apostas.`) }
    return true
  }

  // ---- transferir (sem limite de espera de jogo, mas com validação) ----
  if (cmd === '!transferir') {
    const ctx = m.extendedTextMessage?.contextInfo
    const alvoJid = ctx?.mentionedJid?.[0] || ctx?.participant
    const valor = numeroApostado(partes[partes.length - 1], { saldo: c.saldo, cs: e })
    if (!alvoJid || !valor || valor < 1) { await responder('Use: *!transferir @fulano 50*'); return true }
    ultimo.set(chave, agora)
    const chaveAlvo = numero(alvoJid)
    if (chaveAlvo === chave) { await responder('Você não pode transferir pra você mesmo.'); return true }
    if (valor > c.saldo) { await responder(`⚠️ Saldo insuficiente. Você tem *${fmt(c.saldo)}* moedas.`); return true }
    const alvo = conta(jid, chaveAlvo, alvoJid)
    c.saldo -= valor; alvo.saldo += valor
    salvar()
    await responder(`💸 *TRANSFERÊNCIA*\n${L}\nEnviado *${fmt(valor)}* moedas pra @${chaveAlvo}\n💰 Seu saldo: *${fmt(c.saldo)}*`, { mentions: [alvoJid] })
    return true
  }

  // ---- jogos que cobram aposta ----
  if (cmd === '!bj') {
    if (jogos.has(chaveJogo)) { await responder('Você já tem um jogo aberto. Use *!pedir*, *!parar* ou *!dobrar*'); return true }
    const r = lerAposta(partes[1], c)
    if (r.erro) { await responder(r.erro); return true }
    ultimo.set(chave, agora)
    const aposta = r.aposta
    c.saldo -= aposta
    const player = [puxar(), puxar()], dealer = [puxar(), puxar()]
    const g = { chave: chaveJogo, c, aposta, player, dealer }
    // banca confere 21 quando mostra Ás ou carta de valor 10
    const dBJ = ehBJ(dealer), pBJ = ehBJ(player)
    if (dBJ || pBJ) {
      let retorno = 0, nota = ''
      if (pBJ && dBJ) { retorno = aposta; nota = '\n🤝 *Os dois têm Blackjack!*' }
      else if (pBJ) { retorno = Math.floor(aposta * 2.5); nota = '\n🔥 *BLACKJACK!* Paga 3:2' }
      else { nota = '\n😬 *A banca tem Blackjack.*' }
      c.saldo += retorno
      const up = contabilizar(c, 'blackjack', aposta, retorno); salvar()
      await responder(textoBJ(g, false, nota) + `\n${L}\n${lucroTxt(aposta, retorno)}${up}\n💰 Saldo: *${fmt(c.saldo)}*`)
      return true
    }
    cs(c).bjPend = aposta; salvar()
    g.timer = setTimeout(async () => {
      if (!jogos.has(chaveJogo)) return
      const t = liquidarBJ(g, 'timeout')
      try { await sock.sendMessage(jid, { text: t, mentions: quemJid ? [quemJid] : [] }) } catch {}
    }, BJ_TEMPO_SEG * 1000)
    if (g.timer.unref) g.timer.unref()
    jogos.set(chaveJogo, g)
    await responder(textoBJ(g) + `\n${L}\n*!pedir*  •  *!parar*  •  *!dobrar*  _(${BJ_TEMPO_SEG}s)_`)
    return true
  }

  if (cmd === '!dado') {
    const r = lerAposta(partes[1], c)
    if (r.erro) { await responder(r.erro); return true }
    ultimo.set(chave, agora)
    const a = r.aposta, eu = 1 + sort(6), bot = 1 + sort(6)
    const ret = eu > bot ? a * 2 : eu === bot ? a : 0
    c.saldo += ret - a
    const up = contabilizar(c, 'dado', a, ret); salvar()
    const f = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅']
    await responder(`🎲 *DADO*  •  aposta *${fmt(a)}*\n${L}\nVocê: ${f[eu]} *${eu}*   |   Bot: ${f[bot]} *${bot}*\n${lucroTxt(a, ret)}${up}${rodape(c)}`)
    return true
  }

  if (cmd === '!cf') {
    const lado = String(partes[1] ?? '').toLowerCase()
    if (lado !== 'cara' && lado !== 'coroa') { await responder('Use: *!cf cara 50* ou *!cf coroa 50*'); return true }
    const r = lerAposta(partes[2], c)
    if (r.erro) { await responder(r.erro); return true }
    ultimo.set(chave, agora)
    const a = r.aposta, saiu = sort(2) === 0 ? 'cara' : 'coroa'
    const ret = saiu === lado ? a * 2 : 0
    c.saldo += ret - a
    const up = contabilizar(c, 'cara/coroa', a, ret); salvar()
    await responder(`🪙 *CARA OU COROA*  •  aposta *${fmt(a)}*\n${L}\nVocê: *${lado}*  →  Saiu: *${saiu}*\n${lucroTxt(a, ret)}${up}${rodape(c)}`)
    return true
  }

  if (cmd === '!roleta') {
    // aceita "!roleta vermelho 50" e "!roleta 50 vermelho"
    let esc = String(partes[1] ?? '').toLowerCase(), ap = partes[2]
    const ehEscolha = (s) => /^(vermelho|preto|verde|par|impar|ímpar|alto|baixo|d[123]|[0-9]|[12][0-9]|3[0-6])$/.test(s)
    if (!ehEscolha(esc) && ehEscolha(String(partes[2] ?? '').toLowerCase())) { esc = String(partes[2]).toLowerCase(); ap = partes[1] }
    if (!ehEscolha(esc)) { await responder('🎡 Use: *!roleta vermelho 50*\nOpções: vermelho, preto, par, impar, alto (19-36), baixo (1-18), d1 d2 d3 (dúzias), verde ou um número 0-36'); return true }
    const r = lerAposta(ap, c)
    if (r.erro) { await responder(r.erro); return true }
    ultimo.set(chave, agora)
    const a = r.aposta, n = sort(37)
    const cor = n === 0 ? 'verde' : VERMELHOS.has(n) ? 'vermelho' : 'preto'
    const bol = { verde: '🟢', vermelho: '🔴', preto: '⚫' }[cor]
    let paga = 0 // lucro por moeda apostada
    if (/^\d+$/.test(esc)) { if (Number(esc) === n) paga = 35 }
    else if (esc === 'verde') { if (n === 0) paga = VERDE_PAGA }
    else if (esc === 'vermelho' || esc === 'preto') { if (cor === esc) paga = 1 }
    else if (esc === 'par') { if (n && n % 2 === 0) paga = 1 }
    else if (esc === 'impar' || esc === 'ímpar') { if (n % 2 === 1) paga = 1 }
    else if (esc === 'alto') { if (n >= 19) paga = 1 }
    else if (esc === 'baixo') { if (n >= 1 && n <= 18) paga = 1 }
    else if (/^d[123]$/.test(esc)) { const d = Number(esc[1]); if (n && Math.ceil(n / 12) === d) paga = 2 }
    const ret = paga > 0 ? a * (paga + 1) : 0
    c.saldo += ret - a
    const up = contabilizar(c, 'roleta', a, ret)
    const gdv = gd(jid); gdv.roleta.push(`${bol}${n}`); if (gdv.roleta.length > 8) gdv.roleta.shift(); salvarDados(); salvar()
    await responder(`🎡 *ROLETA*  •  aposta *${fmt(a)}* em *${esc.toUpperCase()}*\n${L}\nA bola parou em ${bol} *${n}* (${cor})\n${lucroTxt(a, ret)}${up}\n_Últimos:_ ${gdv.roleta.slice().reverse().join('  ')}${rodape(c)}`)
    return true
  }

  if (cmd === '!raspa') {
    const r = lerAposta(partes[1] || '10', c)
    if (r.erro) { await responder(r.erro); return true }
    ultimo.set(chave, agora)
    const a = r.aposta, s = randomInt(0, 1_000_000) / 1_000_000
    let mult = 0
    if (s >= 0.65) mult = 2
    if (s >= 0.87) mult = 3
    if (s >= 0.96) mult = 5
    if (s >= 0.995) mult = 20
    const ret = mult * a
    c.saldo += ret - a
    const up = contabilizar(c, 'raspadinha', a, ret); salvar()
    const ic = { 2: '🥉', 3: '🥈', 5: '🥇', 20: '💎' }
    let cel
    if (mult) cel = [ic[mult], ic[mult], ic[mult]]
    else { const pool = ['🥉', '🥈', '🥇', '💎', '🍀']; do { cel = [pool[sort(5)], pool[sort(5)], pool[sort(5)]] } while (cel[0] === cel[1] && cel[1] === cel[2]) }
    await responder(`🎟️ *RASPADINHA*  •  aposta *${fmt(a)}*\n${L}\n[ ${cel.join(' | ')} ]\n${mult ? `🎉 *Três iguais! x${mult}*\n` : ''}${lucroTxt(a, ret)}${up}${rodape(c)}`)
    return true
  }

  if (cmd === '!slot') {
    if (String(partes[1] ?? '').toLowerCase() === 'tabela') {
      await responder(`🎰 *TABELA DO SLOT*\n${L}\n` + SIMBOLOS.map((s) => `${s.emoji}${s.emoji}${s.emoji} → ${s.premio}x${s.emoji === '7️⃣' ? ' + 💎 JACKPOT' : ''}`).join('\n') + `\n✨ Dois iguais → 1,5x\n${L}\n💎 Jackpot atual: *${fmt(jackpot(jid))}*`)
      return true
    }
    if (c.saldo < MIN) { await responder('💸 Você está sem moedas! Use *!diario* pra pegar mais.'); return true }
    const r = lerAposta(partes[1] || '10', c)
    if (r.erro) { await responder(r.erro); return true }
    ultimo.set(chave, agora)
    const a = r.aposta
    const idx = [sort(6), sort(6), sort(6)]
    const rolos = idx.map((i) => SIMBOLOS[i])
    const [x, y, z] = rolos.map((s) => s.emoji)
    let ret = 0, titulo = '', jp = 0
    if (x === y && y === z) {
      ret = a * rolos[0].premio; titulo = `🎉 *TRÊS IGUAIS!* ${rolos[0].premio}x`
      if (x === '7️⃣') {
        titulo = '💥 *777 — JACKPOT!!!* 💥'
        if (a >= JACKPOT_MIN_APOSTA) { jp = jackpot(jid); ret += jp; gd(jid).jackpot = JACKPOT_BASE; cs(c).jackpots += 1 }
      }
    } else if (x === y || y === z || x === z) { ret = Math.floor(a * 1.5); titulo = '✨ *Dois iguais!* 1,5x' }
    gd(jid).jackpot = jackpot(jid) + Math.floor(a * JACKPOT_PARTE)
    c.saldo += ret - a
    const up = contabilizar(c, 'slot', a, ret); salvar(); salvarDados()
    const detalhe = `${lucroTxt(a, ret)}${jp ? `\n💎 Você levou o jackpot: *${fmt(jp)}*!` : ''}${up}`
    const final = `🎰 *CAÇA-NÍQUEL*  •  aposta *${fmt(a)}*\n${L}\n      [ ${x} | ${y} | ${z} ]\n${L}\n${titulo ? titulo + '\n' : ''}${detalhe}\n💎 Jackpot: ${fmt(jackpot(jid))}${rodape(c)}`
    try {
      const arqGif = PASTA_GIF + `slot_${idx.join('')}.mp4`
      if (USAR_GIF && existsSync(arqGif)) {
        try {
          await sock.sendMessage(jid, { video: readFileSync(arqGif), gifPlayback: true, caption: final, mimetype: 'video/mp4' }, { quoted: msg })
          return true
        } catch (erro) { console.log('[cassino] gif falhou, usando texto:', erro?.message || erro) }
      }
      if (animar) {
        let envio = null
        try {
          envio = await sock.sendMessage(jid, { text: '🎰 *CAÇA-NÍQUEL*\n[ 🎰 | 🎰 | 🎰 ]\nGirando...' }, { quoted: msg })
          await dormir(800)
          await sock.sendMessage(jid, { text: `🎰 *CAÇA-NÍQUEL*\n[ ${x} | 🎰 | 🎰 ]\nGirando...`, edit: envio.key })
          await dormir(800)
          await sock.sendMessage(jid, { text: `🎰 *CAÇA-NÍQUEL*\n[ ${x} | ${y} | 🎰 ]\nGirando...`, edit: envio.key })
          await dormir(800)
          await sock.sendMessage(jid, { text: final, edit: envio.key })
        } catch (erro) {
          console.log('[cassino] animação falhou:', erro?.message || erro)
          animar = false
          if (envio) { try { await sock.sendMessage(jid, { delete: envio.key }) } catch {} }
          await responder(final)
        }
      } else await responder(final)
    } catch (erro) { console.log(erro) }
    return true
  }

  return false
}
