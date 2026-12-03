import { conta, salvar, numero } from './slot.js'
import { grupoPermitido } from './grupos.js'

const MIN = 1
const MAX = 1000
const ESPERA_SEG = 3
const ultimo = new Map()
const jogos = new Map()
const VERMELHOS = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]
const CARTAS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K']
const COMANDOS = ['!cassino','!dado','!cf','!roleta','!transferir','!bj','!pedir','!parar','!raspa']

function puxar() { return CARTAS[Math.floor(Math.random() * 13)] }

function valorCarta(c) {
  if (c === 'A') return 11
  if (c === 'J' || c === 'Q' || c === 'K') return 10
  return parseInt(c)
}

function total(mao) {
  let t = 0, as = 0
  for (const c of mao) { t += valorCarta(c); if (c === 'A') as++ }
  while (t > 21 && as > 0) { t -= 10; as-- }
  return t
}

function lerAposta(txt, c) {
  const a = txt === 'tudo' ? Math.min(c.saldo, MAX) : parseInt(txt)
  if (!Number.isInteger(a) || a < MIN || a > MAX) return { erro: 'Aposta de ' + MIN + ' a ' + MAX + ' moedas.' }
  if (a > c.saldo) return { erro: 'Saldo insuficiente. Você tem *' + c.saldo + '* moedas.' }
  return { aposta: a }
}

export async function cassino(sock, msg, m, texto, jid) {
  if (!jid.endsWith('@g.us')) return false
  const partes = texto.split(/\s+/)
  const cmd = partes[0]
  if (!COMANDOS.includes(cmd)) return false
  if (!grupoPermitido(jid)) return false

  const quemJid = msg.key.participant || null
  const chave = numero(quemJid || sock.user?.id || 'dono')
  const c = conta(jid, chave, quemJid)
  const responder = (t, extra) =>
    sock.sendMessage(jid, { text: t, ...extra }, { quoted: msg })

  if (cmd === '!cassino') {
    await responder(
      '👑 *O T O B E T S* 👑\n' +
      '🎲 *OS FALIDOS* 🎲\n' +
      '_Onde a sorte é pouca e a coragem é muita._\n' +
      '💜💜💜💜💜💜💜💜💜💜\n\n' +
      '!slot [aposta]\n' +
      '!dado [aposta] (você x bot)\n' +
      '!cf cara|coroa [aposta]\n' +
      '!roleta vermelho|preto|verde|0-36 [aposta]\n' +
      '!bj [aposta] (depois !pedir ou !parar)\n' +
      '!raspa [aposta]\n' +
      '!transferir @fulano [valor]\n\n' +
      '!saldo  !diario  !ricos  !roubar @fulano\n\n' +
      'Aposta de ' + MIN + ' a ' + MAX + '. Dá pra usar "tudo".'
    )
    return true
  }

  const chaveJogo = jid + ':' + chave

  if (cmd === '!pedir' || cmd === '!parar') {
    const j = jogos.get(chaveJogo)
    if (!j) { await responder('Você não tem blackjack em andamento. Use !bj 50'); return true }

    if (cmd === '!pedir') {
      j.player.push(puxar())
      const t = total(j.player)
      if (t > 21) {
        jogos.delete(chaveJogo)
        await responder('🃏 *BLACKJACK*\nSuas cartas: ' + j.player.join(' ') + ' (' + t + ')\n💥 Estourou! Você perdeu *' + j.aposta + '* moedas.\n💰 Saldo: *' + c.saldo + '*')
        return true
      }
      if (t < 21) {
        await responder('🃏 *BLACKJACK*\nSuas cartas: ' + j.player.join(' ') + ' (' + t + ')\nBanca: ' + j.dealer[0] + ' ?\n\n!pedir ou !parar')
        return true
      }
    }

    while (total(j.dealer) < 17) j.dealer.push(puxar())
    const tp = total(j.player)
    const td = total(j.dealer)
    let res
    if (td > 21 || tp > td) { c.saldo += j.aposta * 2; res = '🎉 Você ganhou *' + j.aposta + '* moedas!' }
    else if (tp === td) { c.saldo += j.aposta; res = '🤝 Empate, aposta devolvida.' }
    else { res = '😕 Você perdeu *' + j.aposta + '* moedas.' }
    jogos.delete(chaveJogo)
    salvar()
    await responder('🃏 *BLACKJACK*\nVocê: ' + j.player.join(' ') + ' (' + tp + ')\nBanca: ' + j.dealer.join(' ') + ' (' + td + ')\n' + res + '\n💰 Saldo: *' + c.saldo + '*')
    return true
  }

  const agora = Date.now()
  if (agora - (ultimo.get(chave) || 0) < ESPERA_SEG * 1000) return true
  ultimo.set(chave, agora)

  if (cmd === '!bj') {
    if (jogos.has(chaveJogo)) { await responder('Você já tem um jogo aberto. Use !pedir ou !parar'); return true }
    const r = lerAposta(partes[1], c)
    if (r.erro) { await responder(r.erro); return true }
    const aposta = r.aposta
    c.saldo -= aposta
    const player = [puxar(), puxar()]
    const dealer = [puxar(), puxar()]
    if (total(player) === 21) {
      const ganho = Math.floor(aposta * 2.5)
      c.saldo += ganho
      salvar()
      await responder('🃏 *BLACKJACK*\nSuas cartas: ' + player.join(' ') + ' (21)\n🔥 BLACKJACK! Você ganhou *' + (ganho - aposta) + '* moedas!\n💰 Saldo: *' + c.saldo + '*')
      return true
    }
    jogos.set(chaveJogo, { aposta, player, dealer })
    salvar()
    await responder('🃏 *BLACKJACK*\nSuas cartas: ' + player.join(' ') + ' (' + total(player) + ')\nBanca: ' + dealer[0] + ' ?\n\n!pedir ou !parar')
    return true
  }

  if (cmd === '!dado') {
    const r = lerAposta(partes[1], c)
    if (r.erro) { await responder(r.erro); return true }
    const aposta = r.aposta
    const eu = 1 + Math.floor(Math.random() * 6)
    const bot = 1 + Math.floor(Math.random() * 6)
    let res = '🤝 Empate, ninguém perde.'
    if (eu > bot) { c.saldo += aposta; res = '🎉 Você ganhou *' + aposta + '* moedas!' }
    if (eu < bot) { c.saldo -= aposta; res = '😕 Você perdeu *' + aposta + '* moedas.' }
    salvar()
    await responder('🎲 *DADO*\nVocê: ' + eu + ' | Bot: ' + bot + '\n' + res + '\n💰 Saldo: *' + c.saldo + '*')
    return true
  }

  if (cmd === '!cf') {
    const lado = partes[1]
    if (lado !== 'cara' && lado !== 'coroa') { await responder('Use: !cf cara 50 ou !cf coroa 50'); return true }
    const r = lerAposta(partes[2], c)
    if (r.erro) { await responder(r.erro); return true }
    const aposta = r.aposta
    const saiu = Math.random() < 0.5 ? 'cara' : 'coroa'
    let res
    if (saiu === lado) { c.saldo += aposta; res = '🎉 Você ganhou *' + aposta + '* moedas!' }
    else { c.saldo -= aposta; res = '😕 Você perdeu *' + aposta + '* moedas.' }
    salvar()
    await responder('🪙 *CARA OU COROA*\nSaiu: ' + saiu + '\n' + res + '\n💰 Saldo: *' + c.saldo + '*')
    return true
  }

  if (cmd === '!roleta') {
    const escolha = partes[1]
    const num = parseInt(escolha)
    const valida = ['vermelho', 'preto', 'verde'].includes(escolha) || (Number.isInteger(num) && num >= 0 && num <= 36)
    if (!valida) { await responder('Use: !roleta vermelho 50, !roleta preto 50, !roleta verde 50 ou !roleta 17 50'); return true }
    const r = lerAposta(partes[2], c)
    if (r.erro) { await responder(r.erro); return true }
    const aposta = r.aposta
    const n = Math.floor(Math.random() * 37)
    const cor = n === 0 ? 'verde' : VERMELHOS.includes(n) ? 'vermelho' : 'preto'
    let mult = 0
    if (escolha === cor) mult = cor === 'verde' ? 14 : 1
    if (escolha === String(n)) mult = 35
    let res
    if (mult > 0) { c.saldo += aposta * mult; res = '🎉 Você ganhou *' + (aposta * mult) + '* moedas!' }
    else { c.saldo -= aposta; res = '😕 Você perdeu *' + aposta + '* moedas.' }
    salvar()
    await responder('🎡 *ROLETA*\nSaiu: ' + n + ' (' + cor + ')\n' + res + '\n💰 Saldo: *' + c.saldo + '*')
    return true
  }

  if (cmd === '!raspa') {
    const r = lerAposta(partes[1] || '10', c)
    if (r.erro) { await responder(r.erro); return true }
    const aposta = r.aposta
    const sorte = Math.random()
    let mult = 0
    if (sorte >= 0.65) mult = 2
    if (sorte >= 0.87) mult = 3
    if (sorte >= 0.96) mult = 5
    if (sorte >= 0.995) mult = 20
    const premio = mult * aposta
    c.saldo = c.saldo - aposta + premio
    salvar()
    const caixas = mult > 0 ? '🎟️ 💰 💰 💰' : '🎟️ ❌ ❌ ✅'
    const res = mult > 0 ? '🎉 Prêmio de *' + premio + '* moedas (x' + mult + ')!' : '😕 Não foi dessa vez. Perdeu *' + aposta + '*.'
    await responder('🎟️ *RASPADINHA*\n' + caixas + '\n' + res + '\n💰 Saldo: *' + c.saldo + '*')
    return true
  }

  if (cmd === '!transferir') {
    const ctx = m.extendedTextMessage?.contextInfo
    const alvoJid = ctx?.mentionedJid?.[0] || ctx?.participant
    const valor = parseInt(partes[partes.length - 1])
    if (!alvoJid || !Number.isInteger(valor) || valor < 1) { await responder('Use: !transferir @fulano 50'); return true }
    const chaveAlvo = numero(alvoJid)
    if (chaveAlvo === chave) { await responder('Você não pode transferir pra você mesmo.'); return true }
    if (valor > c.saldo) { await responder('Saldo insuficiente. Você tem *' + c.saldo + '* moedas.'); return true }
    const alvo = conta(jid, chaveAlvo, alvoJid)
    c.saldo -= valor
    alvo.saldo += valor
    salvar()
    await responder('💸 Transferido *' + valor + '* moedas pra @' + chaveAlvo + '\n💰 Seu saldo: *' + c.saldo + '*', { mentions: [alvoJid] })
    return true
  }

  return false
}
