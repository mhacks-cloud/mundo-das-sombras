import { conta, salvar, numero } from './slot.js'
import { grupoPermitido } from './grupos.js'

const MIN = 1
const MAX = 1000
const EXPIRA_SEG = 60
const OCIOSO_SEG = 120
const JOGOS = ['bj', 'dado', 'cf', 'roleta', 'slot', 'raspa']
const SIMB = ['🍒', '🍋', '🍇', '🔔', '💎', '7️⃣']
const CARTAS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K']
const VERMELHOS = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]
const RASPA = [0, 0, 0, 0, 0, 2, 2, 3, 5, 20]

const convites = new Map()
const partidas = new Map()

function rnd(n) { return Math.floor(Math.random() * n) }
function puxar() { return CARTAS[rnd(13)] }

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

function pontos(r) {
  const [a, b, c] = r
  if (a === b && b === c) return 100 + a
  if (a === b || a === c) return 50 + a
  if (b === c) return 50 + b
  return Math.max(a, b, c)
}

function resolver(jogo, A, B) {
  if (jogo === 'dado') {
    const x = 1 + rnd(6)
    const y = 1 + rnd(6)
    return { texto: '🎲 ' + A + ': ' + x + ' | ' + B + ': ' + y, venc: x > y ? 'a' : y > x ? 'b' : null }
  }
  if (jogo === 'cf') {
    const cara = Math.random() < 0.5
    return { texto: '🪙 Saiu *' + (cara ? 'cara' : 'coroa') + '*\n' + A + ' = cara | ' + B + ' = coroa', venc: cara ? 'a' : 'b' }
  }
  if (jogo === 'roleta') {
    const n = rnd(37)
    const cor = n === 0 ? 'verde' : VERMELHOS.includes(n) ? 'vermelho' : 'preto'
    return {
      texto: '🎡 Saiu ' + n + ' (' + cor + ')\n' + A + ' = vermelho | ' + B + ' = preto',
      venc: cor === 'vermelho' ? 'a' : cor === 'preto' ? 'b' : null
    }
  }
  if (jogo === 'slot') {
    const ra = [rnd(6), rnd(6), rnd(6)]
    const rb = [rnd(6), rnd(6), rnd(6)]
    const pa = pontos(ra)
    const pb = pontos(rb)
    return {
      texto: '🎰 ' + A + ': ' + ra.map((i) => SIMB[i]).join(' ') + '\n🎰 ' + B + ': ' + rb.map((i) => SIMB[i]).join(' '),
      venc: pa > pb ? 'a' : pb > pa ? 'b' : null
    }
  }
  const x = RASPA[rnd(RASPA.length)]
  const y = RASPA[rnd(RASPA.length)]
  const f = (v) => (v > 0 ? 'x' + v : '❌')
  return { texto: '🎟️ ' + A + ': ' + f(x) + ' | ' + B + ': ' + f(y), venc: x > y ? 'a' : y > x ? 'b' : null }
}

function liquidar(jid, A, B, aposta, venc) {
  const ca = conta(jid, A.chave, A.jid)
  const cb = conta(jid, B.chave, B.jid)
  if (venc === 'a') ca.saldo += aposta * 2
  else if (venc === 'b') cb.saldo += aposta * 2
  else { ca.saldo += aposta; cb.saldo += aposta }
  salvar()
}

function tirar(jid, pt) {
  clearTimeout(pt.timer)
  partidas.set(jid, (partidas.get(jid) || []).filter((x) => x !== pt))
}

function mostrar(pt) {
  const vez = pt[pt.vez]
  const outro = pt[pt.vez === 'a' ? 'b' : 'a']
  return '🃏 *DUELO DE BLACKJACK* (' + pt.aposta + ' cada)\n' +
    'Vez de @' + vez.chave + '\n' +
    'Suas cartas: ' + vez.mao.join(' ') + ' (' + total(vez.mao) + ')\n' +
    '@' + outro.chave + ': ' + outro.mao[0] + ' ?\n\n!pedir ou !parar'
}

function armar(sock, jid, pt) {
  clearTimeout(pt.timer)
  pt.timer = setTimeout(async () => {
    tirar(jid, pt)
    liquidar(jid, pt.a, pt.b, pt.aposta, null)
    try {
      await sock.sendMessage(jid, { text: '⌛ Duelo de blackjack cancelado por inatividade. Apostas devolvidas.' })
    } catch (e) { console.log(e) }
  }, OCIOSO_SEG * 1000)
}

async function fechar(sock, jid, pt, msg) {
  tirar(jid, pt)
  const ta = total(pt.a.mao)
  const tb = total(pt.b.mao)
  let venc = null
  if (ta > 21 && tb > 21) venc = null
  else if (ta > 21) venc = 'b'
  else if (tb > 21) venc = 'a'
  else if (ta > tb) venc = 'a'
  else if (tb > ta) venc = 'b'
  liquidar(jid, pt.a, pt.b, pt.aposta, venc)
  const w = venc ? pt[venc] : null
  await sock.sendMessage(jid, {
    text: '🃏 *DUELO DE BLACKJACK*\n' +
      '@' + pt.a.chave + ': ' + pt.a.mao.join(' ') + ' (' + ta + ')\n' +
      '@' + pt.b.chave + ': ' + pt.b.mao.join(' ') + ' (' + tb + ')\n\n' +
      (w ? '🏆 @' + w.chave + ' leva *' + (pt.aposta * 2) + '* moedas!' : '🤝 Empate, apostas devolvidas.'),
    mentions: [pt.a.jid, pt.b.jid].filter(Boolean)
  }, { quoted: msg })
}

async function passar(sock, jid, pt, lado, msg) {
  pt[lado].parou = true
  if (lado === 'a') {
    pt.vez = 'b'
    if (total(pt.b.mao) === 21) return fechar(sock, jid, pt, msg)
    armar(sock, jid, pt)
    return sock.sendMessage(jid, { text: mostrar(pt), mentions: [pt.a.jid, pt.b.jid].filter(Boolean) }, { quoted: msg })
  }
  return fechar(sock, jid, pt, msg)
}

async function idsDe(sock, jid, alvoJid) {
  const num = numero(alvoJid)
  const ids = [num]
  try {
    const meta = await sock.groupMetadata(jid)
    const p = meta.participants.find((x) =>
      [x.id, x.lid, x.phoneNumber, x.jid].filter(Boolean).map(numero).includes(num))
    if (p) for (const v of [p.id, p.lid, p.phoneNumber, p.jid]) if (v) ids.push(numero(v))
  } catch (e) { console.log(e) }
  return [...new Set(ids)]
}

export async function pvp(sock, msg, m, texto, jid) {
  if (!jid.endsWith('@g.us')) return false
  const p = texto.split(/\s+/)
  const cmd = p[0]
  if (!['!duelar', '!aceitar', '!recusar', '!pedir', '!parar'].includes(cmd)) return false
  if (!grupoPermitido(jid)) return false

  const quemJid = msg.key.participant || null
  const chave = numero(quemJid || sock.user?.id || 'dono')
  const responder = (t, ids) =>
    sock.sendMessage(jid, { text: t, mentions: (ids || []).filter(Boolean) }, { quoted: msg })

  if (cmd === '!pedir' || cmd === '!parar') {
    const pt = (partidas.get(jid) || []).find((x) => x.a.chave === chave || x.b.chave === chave)
    if (!pt) return false
    const lado = pt.a.chave === chave ? 'a' : 'b'
    if (pt.vez !== lado) {
      await responder('Calma, não é a sua vez. Vez de @' + pt[pt.vez].chave, [pt[pt.vez].jid])
      return true
    }
    if (cmd === '!pedir') {
      pt[lado].mao.push(puxar())
      const t = total(pt[lado].mao)
      if (t > 21) { await fechar(sock, jid, pt, msg); return true }
      if (t === 21) { await passar(sock, jid, pt, lado, msg); return true }
      armar(sock, jid, pt)
      await responder(mostrar(pt), [pt.a.jid, pt.b.jid])
      return true
    }
    await passar(sock, jid, pt, lado, msg)
    return true
  }

  if (cmd === '!recusar') {
    const antes = (convites.get(jid) || []).length
    convites.set(jid, (convites.get(jid) || []).filter((c) => c.de !== chave && !(c.alvoIds && c.alvoIds.includes(chave))))
    const depois = convites.get(jid).length
    await responder(antes !== depois ? '❌ Desafio cancelado.' : 'Não tem desafio pra cancelar.')
    return true
  }

  if (cmd === '!duelar') {
    const jogo = (p[1] || '').toLowerCase()
    if (!JOGOS.includes(jogo)) {
      await responder('⚔️ Use: !duelar bj 50 (ou !duelar bj 50 @fulano)\nJogos: ' + JOGOS.join(', '))
      return true
    }
    const c = conta(jid, chave, quemJid)
    const tok = p.slice(2).find((x) => /^\d+$/.test(x) || x === 'tudo')
    const aposta = tok === 'tudo' ? Math.min(c.saldo, MAX) : tok ? parseInt(tok) : 10
    if (!Number.isInteger(aposta) || aposta < MIN || aposta > MAX) {
      await responder('Aposta de ' + MIN + ' a ' + MAX + ' moedas.')
      return true
    }
    if (aposta > c.saldo) {
      await responder('Saldo insuficiente. Você tem *' + c.saldo + '* moedas.')
      return true
    }
    const ctx = m.extendedTextMessage?.contextInfo
    const alvoJid = ctx?.mentionedJid?.[0] || ctx?.participant || null
    let alvoIds = null
    if (alvoJid) {
      alvoIds = await idsDe(sock, jid, alvoJid)
      if (alvoIds.includes(chave)) { await responder('Você não pode duelar contra você mesmo 😅'); return true }
      const eu = [sock.user?.id, sock.user?.lid].filter(Boolean).map(numero)
      if (alvoIds.some((n) => eu.includes(n))) { await responder('O bot não duela, ele só cobra imposto 😎'); return true }
    }
    if ((partidas.get(jid) || []).some((x) => x.a.chave === chave || x.b.chave === chave)) {
      await responder('Você já está num duelo de blackjack. Termine ele primeiro.')
      return true
    }
    const cv = { de: chave, deJid: quemJid, alvoIds, alvoJid, jogo, aposta, criado: Date.now() }
    convites.set(jid, (convites.get(jid) || []).filter((x) => x.de !== chave).concat(cv))
    setTimeout(async () => {
      const lista = convites.get(jid) || []
      if (!lista.includes(cv)) return
      convites.set(jid, lista.filter((x) => x !== cv))
      try { await sock.sendMessage(jid, { text: '⌛ O desafio de @' + chave + ' expirou ninguém aceitou.', mentions: quemJid ? [quemJid] : [] }) } catch (e) { console.log(e) }
    }, EXPIRA_SEG * 1000)
    await responder(
      '⚔️ *DUELO!*\n@' + chave + ' desafiou ' + (alvoJid ? '@' + numero(alvoJid) : 'quem quiser') +
      ' no *' + jogo + '* valendo *' + aposta + '* moedas cada.\n\n' +
      (alvoJid ? '@' + numero(alvoJid) : 'Quem topar') + ', digite *!aceitar* em ' + EXPIRA_SEG + 's!',
      [quemJid, alvoJid]
    )
    return true
  }

  if (cmd === '!aceitar') {
    const lista = (convites.get(jid) || []).filter((x) => Date.now() - x.criado < EXPIRA_SEG * 1000)
    const cv = [...lista].reverse().find((x) => x.de !== chave && (!x.alvoIds || x.alvoIds.includes(chave)))
    if (!cv) { await responder('Não tem nenhum desafio pra você agora.'); return true }
    if ((partidas.get(jid) || []).some((x) => x.a.chave === chave || x.b.chave === chave)) {
      await responder('Você já está num duelo de blackjack. Termine ele primeiro.')
      return true
    }
    convites.set(jid, (convites.get(jid) || []).filter((x) => x !== cv))
    const ca = conta(jid, cv.de, cv.deJid)
    const cb = conta(jid, chave, quemJid)
    if (ca.saldo < cv.aposta) { await responder('@' + cv.de + ' não tem mais saldo pra esse duelo. Cancelado.', [cv.deJid]); return true }
    if (cb.saldo < cv.aposta) { await responder('Você não tem saldo pra isso. Você tem *' + cb.saldo + '* moedas.'); return true }
    ca.saldo -= cv.aposta
    cb.saldo -= cv.aposta
    salvar()
    const A = { chave: cv.de, jid: cv.deJid }
    const B = { chave, jid: quemJid }
    const ids = [cv.deJid, quemJid]

    if (cv.jogo === 'bj') {
      const pt = {
        aposta: cv.aposta,
        vez: 'a',
        a: { ...A, mao: [puxar(), puxar()], parou: false },
        b: { ...B, mao: [puxar(), puxar()], parou: false }
      }
      partidas.set(jid, (partidas.get(jid) || []).concat(pt))
      await responder('⚔️ Duelo aceito! Cartas na mesa...', ids)
      if (total(pt.a.mao) === 21) { await passar(sock, jid, pt, 'a', msg); return true }
      armar(sock, jid, pt)
      await sock.sendMessage(jid, { text: mostrar(pt), mentions: ids.filter(Boolean) })
      return true
    }

    const r = resolver(cv.jogo, '@' + A.chave, '@' + B.chave)
    liquidar(jid, A, B, cv.aposta, r.venc)
    const w = r.venc === 'a' ? A : r.venc === 'b' ? B : null
    await responder(
      '⚔️ *DUELO DE ' + cv.jogo.toUpperCase() + '* (' + cv.aposta + ' cada)\n' + r.texto + '\n\n' +
      (w ? '🏆 @' + w.chave + ' leva *' + (cv.aposta * 2) + '* moedas!' : '🤝 Empate, apostas devolvidas.'),
      ids
    )
    return true
  }

  return false
}
