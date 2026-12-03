import { writeFileSync, readFileSync } from 'node:fs'
import { conta, numero } from './slot.js'
import { grupoPermitido } from './grupos.js'

const ARQUIVO = 'perfil.json'
const JOGOS = ['!slot', '!dado', '!cf', '!roleta', '!raspa', '!bj']
const XP_JOGADA = 5
const XP_VITORIA = 3
const BASE = 400

let dados = {}
try { dados = JSON.parse(readFileSync(ARQUIVO, 'utf8')) } catch { dados = {} }

function salvarPerfil() {
  try { writeFileSync(ARQUIVO, JSON.stringify(dados)) } catch (e) { console.log(e) }
}

function ficha(jid, chave) {
  const k = jid + ':' + chave
  const padrao = { xp: 0, jogadas: 0, vitorias: 0, derrotas: 0, maiorGanho: 0, maiorPerda: 0, ganhoTotal: 0, perdaTotal: 0 }
  dados[k] = { ...padrao, ...(dados[k] || {}) }
  return dados[k]
}

function nivelDe(xp) { return Math.min(999, Math.floor(Math.sqrt(xp / BASE)) + 1) }
function xpInicio(n) { return BASE * (n - 1) * (n - 1) }
function xpFim(n) { return BASE * n * n }

function titulo(n) {
  if (n >= 999) return 'Deus da Falência ⚡'
  if (n >= 750) return 'Divindade do Azar 🌌'
  if (n >= 500) return 'Entidade Suprema 🔮'
  if (n >= 350) return 'Imortal ♾️'
  if (n >= 250) return 'Titã das Apostas 🗿'
  if (n >= 150) return 'Lorde do Cassino 🏰'
  if (n >= 100) return 'Mestre da Banca 🎩'
  if (n >= 60) return 'Dono da Casa 🏦'
  if (n >= 40) return 'Barão dos Falidos 💜'
  if (n >= 25) return 'Lenda dos Falidos 🐉'
  if (n >= 18) return 'Rei dos Falidos 👑'
  if (n >= 12) return 'Magnata 💎'
  if (n >= 8) return 'Viciado 🎰'
  if (n >= 5) return 'Apostador 🎲'
  if (n >= 3) return 'Iniciante 🪙'
  return 'Pobre 🥲'
}

function barra(xp) {
  const n = nivelDe(xp)
  const ini = xpInicio(n)
  const fim = xpFim(n)
  const p = Math.min(12, Math.floor(((xp - ini) / (fim - ini)) * 12))
  return '▰'.repeat(p) + '▱'.repeat(12 - p)
}

function conquistas(f, n) {
  const l = []
  if (f.jogadas >= 50) l.push('🎮 Frequentador')
  if (f.jogadas >= 500) l.push('🎰 Viciado')
  if (f.vitorias >= 50) l.push('✅ Vencedor')
  if (f.maiorGanho >= 500) l.push('🍀 Sortudo')
  if (f.maiorGanho >= 2000) l.push('🤑 Jackpot')
  if (f.maiorPerda >= 500) l.push('💀 Falido')
  if (f.maiorPerda >= 2000) l.push('☠️ Perdeu a casa')
  if (n >= 10) l.push('💎 Veterano')
  return l.length ? l.join('\n') : '_nenhuma ainda, joga mais!_'
}

export async function comXp(fn, sock, msg, m, texto, jid) {
  const cmd = texto.split(/\s+/)[0]
  if (!JOGOS.includes(cmd) || !jid.endsWith('@g.us') || !grupoPermitido(jid)) {
    return fn(sock, msg, m, texto, jid)
  }
  const quemJid = msg.key.participant || null
  const chave = numero(quemJid || sock.user?.id || 'dono')
  const c = conta(jid, chave, quemJid)
  const antes = c.saldo
  const r = await fn(sock, msg, m, texto, jid)
  const delta = c.saldo - antes
  if (!r || delta === 0) return r

  const f = ficha(jid, chave)
  const nivelAntes = nivelDe(f.xp)
  f.jogadas++
  f.xp += XP_JOGADA
  if (cmd !== '!bj') {
    if (delta > 0) {
      f.vitorias++
      f.xp += XP_VITORIA
      f.ganhoTotal += delta
      f.maiorGanho = Math.max(f.maiorGanho, delta)
    } else {
      f.derrotas++
      f.perdaTotal += -delta
      f.maiorPerda = Math.max(f.maiorPerda, -delta)
    }
  }
  salvarPerfil()

  const nivelDepois = nivelDe(f.xp)
  if (nivelDepois > nivelAntes) {
    try {
      await sock.sendMessage(jid, {
        text: '🆙 *LEVEL UP!*\n@' + chave + ' chegou no *nível ' + nivelDepois + '*\n' + titulo(nivelDepois),
        mentions: quemJid ? [quemJid] : [],
      })
    } catch (e) { console.log(e) }
  }
  return r
}

export async function perfil(sock, msg, m, texto, jid) {
  if (!jid.endsWith('@g.us')) return false
  const cmd = texto.split(/\s+/)[0]
  if (cmd !== '!perfil' && cmd !== '!rankxp') return false
  if (!grupoPermitido(jid)) return false

  const lista = Object.entries(dados)
    .filter(([k]) => k.startsWith(jid + ':'))
    .map(([k, v]) => ({ chave: k.slice(jid.length + 1), xp: v.xp || 0 }))
    .sort((a, b) => b.xp - a.xp)

  if (cmd === '!rankxp') {
    if (lista.length === 0) {
      await sock.sendMessage(jid, { text: 'Ninguém tem XP ainda. Bora jogar!' }, { quoted: msg })
      return true
    }
    const top = lista.slice(0, 10)
    const medalha = ['🥇', '🥈', '🥉']
    const ids = top.map((x) => conta(jid, x.chave).jid || x.chave + '@s.whatsapp.net')
    await sock.sendMessage(jid, {
      text:
        '╔══════════════════╗\n' +
        '  🏆 *RANK DE XP*\n' +
        '╚══════════════════╝\n\n' +
        top.map((x, i) =>
          (medalha[i] || (i + 1) + '.') + ' @' + x.chave + ' · nv ' + nivelDe(x.xp) + ' · ' + x.xp + ' XP'
        ).join('\n'),
      mentions: ids,
    }, { quoted: msg })
    return true
  }

  const ctx = m.extendedTextMessage?.contextInfo
  const alvoJid = ctx?.mentionedJid?.[0] || ctx?.participant || msg.key.participant || null
  const chave = numero(alvoJid || sock.user?.id || 'dono')
  const c = conta(jid, chave, alvoJid)
  const f = ficha(jid, chave)
  const n = nivelDe(f.xp)
  const total = f.vitorias + f.derrotas
  const taxa = total > 0 ? Math.round((f.vitorias / total) * 100) : 0
  const pos = lista.findIndex((x) => x.chave === chave)
  const rank = pos >= 0 ? '#' + (pos + 1) + ' de ' + lista.length : 'sem ranking'
  const falta = Math.max(0, xpFim(n) - f.xp)

  await sock.sendMessage(jid, {
    text:
      '╔══════════════════╗\n' +
      '  👑 *OTOBETS · PERFIL*\n' +
      '╚══════════════════╝\n\n' +
      '👤 @' + chave + '\n' +
      '🏷️ ' + titulo(n) + '\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      '⭐ *NÍVEL ' + n + '*\n' +
      barra(f.xp) + '\n' +
      f.xp + ' XP' + (n >= 999 ? ' · *NÍVEL MÁXIMO*' : ' · faltam *' + falta + '* pro nível ' + (n + 1)) + '\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      '💰 Saldo: *' + c.saldo + '*\n' +
      '🏅 Ranking de XP: *' + rank + '*\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      '🎮 Jogadas: ' + f.jogadas + '\n' +
      '✅ Vitórias: ' + f.vitorias + '   ❌ Derrotas: ' + f.derrotas + '\n' +
      '📊 Aproveitamento: ' + taxa + '%\n' +
      '🏆 Maior ganho: ' + f.maiorGanho + '\n' +
      '💀 Maior perda: ' + f.maiorPerda + '\n' +
      '📈 Total ganho: ' + f.ganhoTotal + '\n' +
      '📉 Total perdido: ' + f.perdaTotal + '\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      '🎖️ *CONQUISTAS*\n' + conquistas(f, n),
    mentions: alvoJid ? [alvoJid] : [],
  }, { quoted: msg })
  return true
}
