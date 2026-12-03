import { readFileSync, writeFileSync } from 'node:fs'
import { conta, salvar } from '../slot.js'
import { ZONAS, RARIDADES, INV_MAX, xpNec, valorVenda } from './dados.js'
import { darXp, gerarItem } from './motor.js'
import { marcar, listar } from './store.js'

const GRUPO_RPG = (process.env.MDS_GRUPO_2 || 'GRUPO_NAO_CONFIGURADO')
const ARQ = 'rpg_guilda.json'
const NOME = '🏰 Guilda dos Falidos'
const LIDER = 'Oto, o Bot Supremo 🤖👑'
const DURACAO_MS = 6 * 3600000
const PAUSA_MS = 3600000

const TIPOS = [
  { chave: 'abates', nome: 'Derrotar {n} monstros', por: 12, min: 30, intro: [
    'Os monstros esquisitos estão invadindo a cidade! Limpem a área.',
    'Recebi um relatório: tem bicho demais por aí. Resolvam isso.',
    'Meus sensores detectaram uma infestação. Hora de caçar!'] },
  { chave: 'masmorras', nome: 'Limpar {n} masmorras', por: 0.7, min: 3, intro: [
    'As masmorras estão cheias de tesouro e problemas. Entrem lá!',
    'Um chefe está dando trabalho nas profundezas. Mandem gente.',
    'A guilda precisa de heróis de verdade nas masmorras.'] },
  { chave: 'ouroTotal', nome: 'Juntar {n} moedas caçando', por: 150, min: 400, intro: [
    'O cofre da guilda está vazio. Juntem moedas!',
    'Preciso pagar o aluguel do servidor. Tragam ouro.',
    'Quem caça mais moedas ajuda a guilda a crescer.'] },
]

let g = { nivel: 1, concluidas: 0, falhas: 0, atual: null, proxima: 0 }
try { g = { ...g, ...JSON.parse(readFileSync(ARQ, 'utf8')) } } catch {}

function gravar() {
  try { writeFileSync(ARQ, JSON.stringify(g)) } catch (e) { console.log(e) }
}

function pick(l) { return l[Math.floor(Math.random() * l.length)] }
function mult() { return 1 + 0.1 * (g.nivel - 1) }

function barra(v, max, n = 12) {
  const p = Math.max(0, Math.min(n, Math.round((v / max) * n)))
  return '▰'.repeat(p) + '▱'.repeat(n - p)
}

function tempo(ms) {
  const min = Math.max(0, Math.ceil(ms / 60000))
  return min >= 60 ? Math.floor(min / 60) + 'h ' + (min % 60) + 'min' : min + ' min'
}

function contribs(m) {
  return listar(GRUPO_RPG)
    .map(({ chave, f }) => ({ chave, f, v: Math.max(0, (f.est[m.chave] || 0) - (m.base[chave] || 0)) }))
    .sort((a, b) => b.v - a.v)
}

function total(m) {
  return contribs(m).reduce((s, x) => s + x.v, 0)
}

function idsDe(lista) {
  return lista.map((x) => conta(GRUPO_RPG, x.chave).jid).filter(Boolean)
}

function guardar(f, cc, it) {
  const R = RARIDADES[it.rar]
  if (f.inv.length >= INV_MAX) {
    const v = valorVenda(it)
    cc.saldo += v
    return R.emoji + ' ' + it.nome + ' (' + R.nome + ') vendido por ' + v + ' (inventário cheio)'
  }
  f.inv.push(it)
  return R.emoji + ' ' + it.nome + ' (' + R.nome + ') no inventário'
}

async function enviar(sock, texto, mentions) {
  try { await sock.sendMessage(GRUPO_RPG, { text: texto, mentions: mentions || [] }) } catch (e) { console.log(e) }
}

async function iniciar(sock) {
  const lista = listar(GRUPO_RPG)
  if (!lista.length) { g.proxima = Date.now() + 600000; gravar(); return }
  const T = pick(TIPOS)
  const alvo = Math.max(T.min, Math.round(T.por * lista.length))
  const base = {}
  for (const { chave, f } of lista) base[chave] = f.est[T.chave] || 0
  const agora = Date.now()
  g.atual = { chave: T.chave, texto: T.nome.replace('{n}', alvo), alvo, base, inicio: agora, fim: agora + DURACAO_MS }
  gravar()
  await enviar(sock,
    NOME + '\n📢 *MISSÃO GLOBAL!*\n\n🗣️ ' + LIDER + ': "' + pick(T.intro) + '"\n\n' +
    '🎯 *' + g.atual.texto + '*\n⏳ Prazo: ' + tempo(DURACAO_MS) + '\n' +
    '🎁 Recompensa pra todo mundo que ajudar!\n\nVeja o progresso com !guilda')
}

async function finalizar(sock, ok) {
  const m = g.atual
  const lista = contribs(m).filter((x) => x.v > 0)
  const mu = mult()
  let t = NOME + '\n' + (ok ? '🏆 *MISSÃO CUMPRIDA!*' : '⌛ *MISSÃO FALHOU...*') + '\n🎯 ' + m.texto + '\n\n'
  t += ok
    ? '🗣️ ' + LIDER + ': "Vocês são os melhores falidos que eu já vi."\n\n'
    : '🗣️ ' + LIDER + ': "Faltou pouco. Vou dar só uma gorjeta pra quem ajudou."\n\n'
  lista.forEach((x, i) => {
    const cc = conta(GRUPO_RPG, x.chave)
    const ouro = Math.round((60 + x.f.nivel * 6) * mu * (ok ? 1 : 0.25))
    cc.saldo += ouro
    let linha = (i + 1) + '. @' + x.chave + ' · ' + x.v + ' contribuição · +' + ouro + ' moedas'
    if (ok) {
      const xp = Math.round(xpNec(x.f.nivel) * 0.12 * mu)
      darXp(x.f, xp)
      linha += ' · +' + xp + ' XP'
      if (i === 0 || Math.random() < 0.4) {
        const it = gerarItem(ZONAS[x.f.zona].tier, Math.random, i === 0 ? 4 : 1.5)
        linha += '\n   🎁 ' + guardar(x.f, cc, it)
      }
    }
    t += linha + '\n'
  })
  if (!lista.length) t += 'Ninguém ajudou. Que vergonha. 😔\n'
  if (ok) {
    g.concluidas++
    const novo = 1 + Math.floor(g.concluidas / 3)
    if (novo > g.nivel) { g.nivel = novo; t += '\n🆙 *A GUILDA SUBIU PRO NÍVEL ' + novo + '!* Recompensas +' + (novo - 1) * 10 + '%'}
  } else {
    g.falhas++
  }
  const mentions = idsDe(lista)
  g.atual = null
  g.proxima = Date.now() + PAUSA_MS
  gravar()
  salvar()
  marcar()
  await enviar(sock, t, mentions)
}

let rodando = false
export function registrarGuilda(sock) {
  setInterval(async () => {
    if (rodando) return
    rodando = true
    try {
      const agora = Date.now()
      if (g.atual) {
        if (total(g.atual) >= g.atual.alvo) await finalizar(sock, true)
        else if (agora > g.atual.fim) await finalizar(sock, false)
      } else if (agora >= g.proxima) {
        await iniciar(sock)
      }
    } catch (e) { console.log('Erro na guilda:', e) }
    rodando = false
  }, 30000)
}

function guilda(ctx) {
  const membros = listar(GRUPO_RPG).length
  let t = NOME + '\n👑 Líder: ' + LIDER + '\n' +
    '⭐ Nível ' + g.nivel + ' · bônus +' + (g.nivel - 1) * 10 + '%\n' +
    '👥 Membros: ' + membros + '\n✅ Missões cumpridas: ' + g.concluidas + ' · ❌ Falhas: ' + g.falhas + '\n' +
    '━━━━━━━━━━━━━━━━━━\n'
  const m = g.atual
  if (!m) {
    t += g.proxima > Date.now()
      ? '😴 Sem missão agora. A próxima chega em *' + tempo(g.proxima - Date.now()) + '*.'
      : '📭 A próxima missão já vai ser lançada.'
    return t
  }
  const tot = Math.min(m.alvo, total(m))
  const top = contribs(m).filter((x) => x.v > 0).slice(0, 5)
  ctx.ids = idsDe(top)
  t += '📢 *MISSÃO ATUAL*\n🎯 ' + m.texto + '\n' + barra(tot, m.alvo) + ' ' + tot + '/' + m.alvo +
    '\n⏳ Acaba em ' + tempo(m.fim - Date.now())
  if (top.length) t += '\n\n🏅 *Quem mais ajudou*\n' + top.map((x, i) => (i + 1) + '. @' + x.chave + ' · ' + x.v).join('\n')
  return t
}

export const guildaCmds = {
  '!guilda': { fn: guilda },
}
