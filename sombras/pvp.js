// MUNDO DAS SOMBRAS - PVP (DUELOS E ARENA)
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { NOME_JOGO, CLASSES, NIVEL, xpParaProximoNivel } from './config.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'
const DUELO = { pendenciaMs: 5 * 60 * 1000, esperaMs: 10 * 60 * 1000, maxRodadas: 30 }
const desafios = new Map() // idAlvo -> { de, expira }

function tempo(ms) {
  const t = Math.ceil(ms / 1000)
  const m = Math.floor(t / 60)
  return m > 0 ? `${m}min ${t % 60}s` : `${t}s`
}

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

function golpe(a, d) {
  const esquiva = Math.min(0.4, Math.max(0.03, 0.05 + (d.agi - a.agi) * 0.02))
  if (Math.random() < esquiva) return 0
  let dano = Math.max(1, Math.round(a.atk - d.def * 0.5))
  dano = Math.max(1, Math.round(dano * (0.85 + Math.random() * 0.3)))
  if (Math.random() < 0.1) dano *= 2
  return dano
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

function lutador(j) {
  return { hp: j.hpMax, hpMax: j.hpMax, atk: j.ataque, def: j.defesa, agi: j.agilidade }
}

function achar(nome) {
  const alvo = nome.trim().toLowerCase()
  return todosJogadores().find((x) => x.nome.toLowerCase() === alvo) || null
}

function stats(j) {
  j.pvp ??= { vitorias: 0, derrotas: 0 }
  return j.pvp
}

export async function cmdDuelar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  if (args.length === 0) return 'Use: *!duelar NomeDoJogador*\nExemplo: *!duelar Kael*'
  const alvo = achar(args.join(' '))
  if (!alvo) return '⚠️ Jogador não encontrado. Digite o nome exato do personagem (veja em *!ranking*).'
  if (alvo.id === id) return '⚠️ Você não pode duelar contra si mesmo.'
  const falta = (j.ultimoDuelo || 0) + DUELO.esperaMs - Date.now()
  if (falta > 0) return `⏳ Você precisa descansar *${tempo(falta)}* antes de outro duelo.`
  desafios.set(alvo.id, { de: id, expira: Date.now() + DUELO.pendenciaMs })
  return (
    `⚔️ *DESAFIO LANÇADO!*\n${LINHA}\n` +
    `${CLASSES[j.classe].emoji} *${j.nome}* (Nv ${j.nivel}) desafiou ` +
    `${CLASSES[alvo.classe].emoji} *${alvo.nome}* (Nv ${alvo.nivel})!\n${LINHA}\n` +
    `${alvo.nome}, responda com *!aceitar* ou *!recusar*\n⏳ O desafio expira em 5 minutos.`
  )
}

export async function cmdRecusar({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const d = desafios.get(id)
  if (!d || d.expira < Date.now()) { desafios.delete(id); return '⚠️ Você não tem desafios pendentes.' }
  desafios.delete(id)
  const de = buscarJogador(d.de)
  return `🏳️ *${j.nome}* recusou o duelo${de ? ` de *${de.nome}*` : ''}.`
}

export async function cmdAceitar({ id }) {
  const b = buscarJogador(id)
  if (!b) return semPersonagem()
  const d = desafios.get(id)
  if (!d || d.expira < Date.now()) { desafios.delete(id); return '⚠️ Você não tem desafios pendentes.' }
  const a = buscarJogador(d.de)
  if (!a) { desafios.delete(id); return '⚠️ O desafiante não existe mais.' }
  const falta = (b.ultimoDuelo || 0) + DUELO.esperaMs - Date.now()
  if (falta > 0) return `⏳ Você precisa descansar *${tempo(falta)}* antes de outro duelo.`
  desafios.delete(id)

  const fa = lutador(a), fb = lutador(b)
  let rodadas = 0, danoA = 0, danoB = 0
  while (rodadas < DUELO.maxRodadas && fa.hp > 0 && fb.hp > 0) {
    rodadas += 1
    const ordem = fa.agi >= fb.agi ? ['a', 'b'] : ['b', 'a']
    for (const q of ordem) {
      if (fa.hp <= 0 || fb.hp <= 0) break
      if (q === 'a') { const x = golpe(fa, fb); fb.hp -= x; danoA += x }
      else { const x = golpe(fb, fa); fa.hp -= x; danoB += x }
    }
  }
  const pa = Math.max(0, fa.hp) / fa.hpMax
  const pb = Math.max(0, fb.hp) / fb.hpMax
  const empate = pa === pb
  const venceu = pa > pb ? a : b
  const perdeu = venceu === a ? b : a

  const agora = Date.now()
  a.ultimoDuelo = agora
  b.ultimoDuelo = agora
  let r =
    `⚔️ *DUELO NA ARENA!*\n${LINHA}\n` +
    `${CLASSES[a.classe].emoji} *${a.nome}* (Nv ${a.nivel})  🆚  ${CLASSES[b.classe].emoji} *${b.nome}* (Nv ${b.nivel})\n` +
    `🔁 ${rodadas} rodada(s)\n💥 ${a.nome}: ${danoA} de dano | ${b.nome}: ${danoB} de dano\n${LINHA}\n`

  if (empate) {
    r += '🤝 *EMPATE!* Ninguém ganha nem perde nada.'
  } else {
    const xpV = 30 + perdeu.nivel * 5
    const ouroV = 40 + perdeu.nivel * 10
    const antesV = venceu.nivel
    venceu.xp += xpV
    venceu.ouro += ouroV
    perdeu.xp += 10
    stats(venceu).vitorias += 1
    stats(perdeu).derrotas += 1
    const subiuV = subirNiveis(venceu)
    const subiuP = subirNiveis(perdeu)
    r += `🏆 *VENCEDOR: ${venceu.nome}!*\n✨ +${xpV} XP | 💰 +${ouroV} ouro\n🎖️ ${perdeu.nome} ganhou +10 XP de consolação.\n`
    if (subiuV > 0) r += `\n🌟 ${venceu.nome} subiu para o nível *${venceu.nivel}*! (antes ${antesV})`
    if (subiuP > 0) r += `\n🌟 ${perdeu.nome} subiu para o nível *${perdeu.nivel}*!`
  }
  r += `\n${LINHA}\nVeja o ranking com *!arena*`
  await salvar()
  return r
}

export async function cmdArena() {
  const lista = todosJogadores()
    .filter((j) => j.pvp && (j.pvp.vitorias || j.pvp.derrotas))
    .sort((x, y) => y.pvp.vitorias - x.pvp.vitorias || x.pvp.derrotas - y.pvp.derrotas)
    .slice(0, 10)
  if (lista.length === 0) return `🏟️ A arena está vazia. Desafie alguém com *!duelar Nome*`
  const med = ['🥇', '🥈', '🥉']
  const linhas = lista.map((j, i) =>
    `${med[i] || `*${i + 1}º*`} ${j.nome} ${CLASSES[j.classe].emoji}\n     🏆 ${j.pvp.vitorias}V | 💀 ${j.pvp.derrotas}D`)
  return `🏟️ *ARENA - ${NOME_JOGO}*\n${LINHA}\n\n${linhas.join('\n')}\n\n${LINHA}`
}
