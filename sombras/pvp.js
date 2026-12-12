// MUNDO DAS SOMBRAS - PVP (DUELOS E ARENA) - DUELO 2.0
// Comandos: !duelar Nome [aposta] | !aceitar | !recusar (ou cancelar o seu desafio) | !arena [eu]
// Novidades: atributos completos (arma, armadura, pet, buff), passivas de classe no PvP, críticos/esquivas/golpes duplos,
// destaques da luta, nocaute ou decisão, rating (Elo) com ligas, apostas de ouro, sequência de vitórias e proteção anti-farm.
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { NOME_JOGO, CLASSES, NIVEL, xpParaProximoNivel } from './config.js'
import { bonusSkill } from './skills.js'
import { multXp } from './xpbonus.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'

// ===== AJUSTES (mexa só aqui) =====
const DUELO = { pendenciaMs: 5 * 60 * 1000, esperaMs: 10 * 60 * 1000, maxRodadas: 30 }
const APOSTA = { min: 10, max: 5000, taxa: 0.1 } // taxa: % da aposta que some do jogo
const LIMITE_PAR_DIA = 3 // duelos valendo prêmio por dupla por dia (os extras são amistosos)
const RATING = { inicial: 1000, k: 32, ganhoMin: 5 }
const LIGAS = [
  [1700, '👑', 'Mestre'],
  [1500, '💎', 'Diamante'],
  [1300, '💠', 'Platina'],
  [1100, '🥇', 'Ouro'],
  [900, '🥈', 'Prata'],
  [0, '🥉', 'Bronze'],
]

const desafios = new Map() // idAlvo -> { de, expira, aposta }
const saindo = new Map() // idDesafiante -> idAlvo
const pares = new Map() // "idA|idB" -> { dia, n }

// ===== UTILITÁRIOS =====
function tempo(ms) {
  const t = Math.ceil(ms / 1000)
  const m = Math.floor(t / 60)
  return m > 0 ? `${m}min ${t % 60}s` : `${t}s`
}

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

const emoji = (j) => (CLASSES[j.classe] ? CLASSES[j.classe].emoji : '👤')
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const barra = (pct, t = 10) => '█'.repeat(Math.round((pct / 100) * t)) + '░'.repeat(t - Math.round((pct / 100) * t))
const hojeBR = () => Math.floor((Date.now() - 3 * 3600 * 1000) / 86400000)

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

// acha por nome exato (sem acento/maiúscula) ou por início do nome, se só houver um
function achar(nome) {
  const alvo = norm(nome)
  if (!alvo) return null
  const todos = todosJogadores()
  const exato = todos.find((x) => norm(x.nome) === alvo)
  if (exato) return exato
  if (alvo.length < 2) return null
  const parc = todos.filter((x) => norm(x.nome).startsWith(alvo))
  if (parc.length === 1) return parc[0]
  if (parc.length > 1) return { ambiguo: parc.slice(0, 5).map((x) => x.nome) }
  return null
}

// ===== RATING E LIGAS =====
function estimarRating(j) {
  const v = (j.pvp && j.pvp.vitorias) || 0
  const d = (j.pvp && j.pvp.derrotas) || 0
  return Math.max(800, Math.min(1400, RATING.inicial + (v - d) * 15))
}
const ratingDe = (j) => (j.pvp && typeof j.pvp.rating === 'number' ? j.pvp.rating : estimarRating(j))
const ligaDe = (r) => LIGAS.find(([min]) => r >= min)
const tagLiga = (r) => { const l = ligaDe(r); return `${l[1]} ${l[2]} (${r})` }

function stats(j) {
  j.pvp ??= { vitorias: 0, derrotas: 0 }
  const s = j.pvp
  s.vitorias ||= 0
  s.derrotas ||= 0
  s.empates ||= 0
  s.seq ||= 0
  s.melhorSeq ||= 0
  if (typeof s.rating !== 'number') s.rating = estimarRating(j)
  return s
}

// ===== ANTI-FARM: limite de duelos valendo prêmio por dupla/dia =====
const chavePar = (a, b) => [String(a), String(b)].sort().join('|')
function usosPar(a, b) {
  const p = pares.get(chavePar(a, b))
  return p && p.dia === hojeBR() ? p.n : 0
}
function contaPar(a, b) {
  const k = chavePar(a, b)
  pares.set(k, { dia: hojeBR(), n: usosPar(a, b) + 1 })
}

// ===== MOTOR DE COMBATE =====
function lutador(j) {
  const eu = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
  return {
    nome: j.nome, classe: j.classe, hp: j.hpMax, hpMax: j.hpMax,
    atk: eu.atk, def: eu.def, agi: eu.agi,
    stat: { dano: 0, crits: 0, esq: 0, cura: 0, duplos: 0, maior: 0 },
  }
}

function curar(f, n) {
  const real = Math.min(f.hpMax - f.hp, Math.max(1, Math.round(n)))
  if (real > 0) { f.hp += real; f.stat.cura += real }
}

// passivas de classe adaptadas ao PvP (valores menores que na caça para não desequilibrar)
function agir(a, d, r, ev) {
  if (a.classe === 'paladino') curar(a, a.hpMax * 0.018)

  let esq = Math.min(0.4, Math.max(0.03, 0.05 + (d.agi - a.agi) * 0.02))
  if (d.classe === 'arqueiro') esq += 0.08
  if (d.classe === 'estigio') esq += 0.05
  if (Math.random() < esq) { d.stat.esq += 1; return }

  // mago: 12% de chance de o feitiço atravessar metade da defesa
  const fura = a.classe === 'mago' && Math.random() < 0.12
  let dano = Math.max(1, Math.round(a.atk - d.def * (fura ? 0.25 : 0.5)))
  dano = Math.max(1, Math.round(dano * (0.85 + Math.random() * 0.3)))
  const fracA = Math.max(0, a.hp) / a.hpMax
  if (a.classe === 'guerreiro' && fracA < 0.3) dano = Math.round(dano * 1.15)
  if (a.classe === 'sanguinario') dano = Math.round(dano * (1 + 0.15 * (1 - fracA)))
  if (d.classe === 'estigio') dano = Math.max(1, Math.round(dano * 0.95))
  if (d.classe === 'guerreiro') dano = Math.max(1, Math.round(dano * 0.95))

  const crit = Math.random() < 0.1 + (a.classe === 'assassino' ? 0.12 : 0)
  if (crit) dano *= 2
  const duplo = a.classe === 'laminasgemeas' && Math.random() < 0.2
  if (duplo) dano = Math.round(dano * 1.7)
  dano = Math.min(dano, d.hp)

  d.hp -= dano
  a.stat.dano += dano
  a.stat.maior = Math.max(a.stat.maior, dano)
  if (crit) { a.stat.crits += 1; ev.push({ r, peso: dano, txt: `🎯 R${r}: *${a.nome}* acertou um CRÍTICO de ${dano}!` }) }
  if (duplo) { a.stat.duplos += 1; ev.push({ r, peso: dano * 0.9, txt: `⚡ R${r}: *Golpe duplo* de ${a.nome} (${dano})!` }) }

  if (a.classe === 'ceifador') curar(a, dano * 0.08)
  if (a.classe === 'sanguinario') curar(a, dano * 0.04)
  if (a.classe === 'bardo') curar(a, a.hpMax * 0.03)

  if (a.classe === 'necromante' && d.hp > 0) {
    const es = Math.min(d.hp, Math.max(1, Math.round(a.atk * 0.4 - d.def * 0.15)))
    d.hp -= es
    a.stat.dano += es
  }
  if (d.hp <= 0) ev.push({ r, peso: 1e6, txt: `💥 R${r}: *${a.nome}* desferiu o golpe final (${dano})!` })
}

function simular(fa, fb) {
  const ev = []
  let rodadas = 0
  while (rodadas < DUELO.maxRodadas && fa.hp > 0 && fb.hp > 0) {
    rodadas += 1
    const ordem = fa.agi >= fb.agi ? [[fa, fb], [fb, fa]] : [[fb, fa], [fa, fb]]
    for (const [at, df] of ordem) {
      if (fa.hp <= 0 || fb.hp <= 0) break
      agir(at, df, rodadas, ev)
    }
  }
  return { rodadas, ev, ko: fa.hp <= 0 || fb.hp <= 0 }
}

// ===== COMANDOS =====
export async function cmdDuelar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  if (!args || args.length === 0) {
    return (
      `⚔️ *DUELO*\n${LINHA}\n` +
      `*!duelar Nome* - desafio normal\n` +
      `*!duelar Nome 200* - com aposta de 200 ouro (${APOSTA.min} a ${APOSTA.max})\n` +
      `${LINHA}\nValem rating, XP e ouro. Veja a classificação em *!arena*.`
    )
  }

  // aposta: último argumento numérico (se o resto for um jogador válido)
  let aposta = 0
  const ult = args[args.length - 1]
  let alvo = args.length > 1 && /^\d+$/.test(ult) ? achar(args.slice(0, -1).join(' ')) : null
  if (alvo && !alvo.ambiguo) aposta = parseInt(ult, 10)
  else alvo = achar(args.join(' '))

  if (!alvo) return '⚠️ Jogador não encontrado. Digite o nome do personagem (veja em *!ranking*).'
  if (alvo.ambiguo) return `⚠️ Vários jogadores combinam: ${alvo.ambiguo.map((n) => '*' + n + '*').join(', ')}.\nDigite o nome completo.`
  if (alvo.id === id) return '⚠️ Você não pode duelar contra si mesmo.'

  if (aposta && (aposta < APOSTA.min || aposta > APOSTA.max)) return `⚠️ A aposta deve ser entre *${APOSTA.min}* e *${APOSTA.max}* ouro.`
  if (aposta && (j.ouro || 0) < aposta) return `💰 Você não tem ouro suficiente para apostar *${aposta}* (você tem ${j.ouro || 0}).`
  if (aposta && (alvo.ouro || 0) < aposta) return `💰 *${alvo.nome}* não tem ouro suficiente para essa aposta.`

  const agora = Date.now()
  const faltaEu = (j.ultimoDuelo || 0) + DUELO.esperaMs - agora
  if (faltaEu > 0) return `⏳ Você precisa descansar *${tempo(faltaEu)}* antes de outro duelo.`
  const faltaAlvo = (alvo.ultimoDuelo || 0) + DUELO.esperaMs - agora
  if (faltaAlvo > 0) return `⏳ *${alvo.nome}* ainda está descansando (*${tempo(faltaAlvo)}*).`

  // um desafio por vez (anti-spam)
  const jaSaindo = saindo.get(id)
  if (jaSaindo && jaSaindo !== alvo.id) {
    const d0 = desafios.get(jaSaindo)
    if (d0 && d0.de === id && d0.expira > agora) {
      const o = buscarJogador(jaSaindo)
      return `⚠️ Você já desafiou *${o ? o.nome : 'alguém'}*. Aguarde a resposta (ou use *!recusar* para cancelar).`
    }
  }
  const pend = desafios.get(alvo.id)
  if (pend && pend.expira > agora && pend.de !== id) return `⚠️ *${alvo.nome}* já tem um desafio pendente. Tente de novo em instantes.`

  const jaUsados = usosPar(id, alvo.id)
  const amistoso = jaUsados >= LIMITE_PAR_DIA
  if (amistoso && aposta) return `⚠️ Vocês já duelaram ${jaUsados}x hoje valendo prêmio. Duelos extras são amistosos e não aceitam aposta.`

  desafios.set(alvo.id, { de: id, expira: agora + DUELO.pendenciaMs, aposta })
  saindo.set(id, alvo.id)

  const premio = aposta
    ? `💰 Aposta: *${aposta} ouro* cada (o vencedor leva ${aposta - Math.round(aposta * APOSTA.taxa)} após a taxa de ${Math.round(APOSTA.taxa * 100)}%)`
    : amistoso
      ? `🤝 Duelo *amistoso* (limite diário da dupla atingido): sem rating, XP nem ouro.`
      : `🏆 Vale rating, XP e ouro.`
  return (
    `⚔️ *DESAFIO LANÇADO!*\n${LINHA}\n` +
    `${emoji(j)} *${j.nome}* • Nv ${j.nivel} • ${tagLiga(ratingDe(j))}\n` +
    `           🆚\n` +
    `${emoji(alvo)} *${alvo.nome}* • Nv ${alvo.nivel} • ${tagLiga(ratingDe(alvo))}\n${LINHA}\n` +
    `${premio}\n${LINHA}\n` +
    `*${alvo.nome}*, responda com *!aceitar* ou *!recusar*\n⏳ O desafio expira em 5 minutos.`
  )
}

export async function cmdRecusar({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const d = desafios.get(id)
  if (d && d.expira > Date.now()) {
    desafios.delete(id)
    if (saindo.get(d.de) === id) saindo.delete(d.de)
    const de = buscarJogador(d.de)
    return `🏳️ *${j.nome}* recusou o duelo${de ? ` de *${de.nome}*` : ''}.`
  }
  desafios.delete(id)
  // quem desafiou pode cancelar o próprio desafio
  const alvoId = saindo.get(id)
  const meu = alvoId && desafios.get(alvoId)
  if (meu && meu.de === id && meu.expira > Date.now()) {
    desafios.delete(alvoId)
    saindo.delete(id)
    const alvo = buscarJogador(alvoId)
    return `🚫 Você cancelou o desafio${alvo ? ` contra *${alvo.nome}*` : ''}.`
  }
  saindo.delete(id)
  return '⚠️ Você não tem desafios pendentes.'
}

export async function cmdAceitar({ id }) {
  const b = buscarJogador(id)
  if (!b) return semPersonagem()
  const d = desafios.get(id)
  if (!d || d.expira < Date.now()) {
    desafios.delete(id)
    return '⚠️ Você não tem desafios pendentes.'
  }
  const a = buscarJogador(d.de)
  if (!a) { desafios.delete(id); return '⚠️ O desafiante não existe mais.' }

  const agora = Date.now()
  const faltaB = (b.ultimoDuelo || 0) + DUELO.esperaMs - agora
  if (faltaB > 0) return `⏳ Você precisa descansar *${tempo(faltaB)}* antes de outro duelo.`
  const faltaA = (a.ultimoDuelo || 0) + DUELO.esperaMs - agora
  if (faltaA > 0) {
    desafios.delete(id); saindo.delete(a.id)
    return `⏳ *${a.nome}* já lutou em outro duelo e está descansando. Desafio cancelado.`
  }
  const aposta = d.aposta || 0
  if (aposta && ((a.ouro || 0) < aposta || (b.ouro || 0) < aposta)) {
    desafios.delete(id); saindo.delete(a.id)
    return `💰 Um dos dois não tem mais ouro para a aposta de *${aposta}*. Desafio cancelado.`
  }
  desafios.delete(id)
  saindo.delete(a.id)

  const amistoso = !aposta && usosPar(a.id, b.id) >= LIMITE_PAR_DIA
  const ra0 = ratingDe(a), rb0 = ratingDe(b)

  const fa = lutador(a), fb = lutador(b)
  const sim = simular(fa, fb)
  const pa = Math.max(0, fa.hp) / fa.hpMax
  const pb = Math.max(0, fb.hp) / fb.hpMax
  const empate = !sim.ko && Math.abs(pa - pb) < 1e-9
  const venceu = pa > pb ? a : b
  const perdeu = venceu === a ? b : a
  const fv = venceu === a ? fa : fb
  const fp = venceu === a ? fb : fa

  a.ultimoDuelo = agora
  b.ultimoDuelo = agora

  const resumo = (f, j) => {
    const pct = Math.round((Math.max(0, f.hp) / f.hpMax) * 100)
    return (
      `${emoji(j)} *${f.nome}*: ❤️ [${barra(pct)}] ${pct}%\n` +
      `     💥 ${f.stat.dano} • 🎯 ${f.stat.crits} crít • 🌀 ${f.stat.esq} esq` +
      (f.stat.cura ? ` • 💚 ${f.stat.cura}` : '')
    )
  }
  const destaques = sim.ev.sort((x, y) => y.peso - x.peso).slice(0, 3).sort((x, y) => x.r - y.r).map((e) => e.txt)

  let r =
    `⚔️ *DUELO NA ARENA!*\n${LINHA}\n` +
    `${emoji(a)} *${a.nome}* • Nv ${a.nivel} • ${tagLiga(ra0)}\n` +
    `           🆚\n` +
    `${emoji(b)} *${b.nome}* • Nv ${b.nivel} • ${tagLiga(rb0)}\n` +
    (aposta ? `💰 Aposta: ${aposta} ouro cada\n` : '') +
    `${LINHA}\n`
  if (destaques.length) r += `🎬 *DESTAQUES*\n${destaques.join('\n')}\n${LINHA}\n`
  r += `${resumo(fa, a)}\n${resumo(fb, b)}\n`
  r += `🔁 ${sim.rodadas} rodada(s) • ${sim.ko ? '☠️ NOCAUTE' : '📊 Decisão por vida restante'}\n${LINHA}\n`

  if (empate) {
    stats(a).empates += 1
    stats(b).empates += 1
    if (!amistoso) contaPar(a.id, b.id)
    r += '🤝 *EMPATE!* Ninguém ganha nem perde nada.'
  } else if (amistoso) {
    r += `🏆 *VENCEDOR: ${venceu.nome}!*\n🤝 Duelo amistoso: sem rating, XP nem ouro (limite diário da dupla).`
  } else {
    contaPar(a.id, b.id)
    // recompensa escala com a diferença de nível (vencer alguém mais forte vale mais)
    const fator = Math.max(0.5, Math.min(1.5, 1 + (perdeu.nivel - venceu.nivel) * 0.05))
    const xpV = Math.round((30 + perdeu.nivel * 5) * fator)
    const ouroV = Math.round((40 + perdeu.nivel * 10) * fator)
    const antesV = venceu.nivel
    venceu.xp += Math.round(xpV * multXp(venceu))
    venceu.ouro += ouroV
    perdeu.xp += 10

    // rating (Elo)
    const sv = stats(venceu), sp = stats(perdeu)
    const rv = ratingDe(venceu), rp = ratingDe(perdeu)
    const esperado = 1 / (1 + Math.pow(10, (rp - rv) / 400))
    const ganho = Math.max(RATING.ganhoMin, Math.round(RATING.k * (1 - esperado)))
    const ligaAntesV = ligaDe(rv)[2], ligaAntesP = ligaDe(rp)[2]
    sv.rating = rv + ganho
    sp.rating = Math.max(0, rp - ganho)
    sv.vitorias += 1
    sp.derrotas += 1
    sv.seq += 1
    sv.melhorSeq = Math.max(sv.melhorSeq, sv.seq)
    sp.seq = 0

    let apostaTxt = ''
    if (aposta) {
      const taxa = Math.round(aposta * APOSTA.taxa)
      perdeu.ouro = Math.max(0, (perdeu.ouro || 0) - aposta)
      venceu.ouro += aposta - taxa
      apostaTxt = `\n💰 Aposta: ${venceu.nome} leva *${aposta - taxa}* ouro de ${perdeu.nome} (taxa ${taxa})`
    }
    const subiuV = subirNiveis(venceu)
    const subiuP = subirNiveis(perdeu)

    r +=
      `🏆 *VENCEDOR: ${venceu.nome}!*\n` +
      `✨ +${xpV} XP | 💰 +${ouroV} ouro${apostaTxt}\n` +
      `🎖️ ${perdeu.nome} ganhou +10 XP de consolação.\n${LINHA}\n` +
      `📈 *RATING*\n` +
      `${venceu.nome}: ${rv} ➜ *${sv.rating}* (+${ganho})\n` +
      `${perdeu.nome}: ${rp} ➜ *${sp.rating}* (-${rp - sp.rating})\n`
    if (sv.seq >= 2) r += `🔥 ${venceu.nome} está em sequência de *${sv.seq} vitórias*!\n`
    const ligaV = ligaDe(sv.rating), ligaP = ligaDe(sp.rating)
    if (ligaV[2] !== ligaAntesV) r += `🆙 ${venceu.nome} subiu para ${ligaV[1]} *${ligaV[2]}*!\n`
    if (ligaP[2] !== ligaAntesP) r += `⬇️ ${perdeu.nome} caiu para ${ligaP[1]} *${ligaP[2]}*.\n`
    if (subiuV > 0) r += `🌟 ${venceu.nome} subiu para o nível *${venceu.nivel}*! (antes ${antesV})\n`
    if (subiuP > 0) r += `🌟 ${perdeu.nome} subiu para o nível *${perdeu.nivel}*!\n`
    r = r.trimEnd()
  }
  r += `\n${LINHA}\nClassificação: *!arena* • Seu perfil: *!arena eu*`
  await salvar()
  return r
}

export async function cmdArena({ id, args } = {}) {
  const todos = todosJogadores()
    .filter((j) => j.pvp && (j.pvp.vitorias || j.pvp.derrotas || j.pvp.empates || typeof j.pvp.rating === 'number'))
    .sort((x, y) =>
      ratingDe(y) - ratingDe(x) ||
      (y.pvp.vitorias || 0) - (x.pvp.vitorias || 0) ||
      (x.pvp.derrotas || 0) - (y.pvp.derrotas || 0) ||
      String(x.nome).localeCompare(String(y.nome)))
  if (todos.length === 0) return `🏟️ A arena está vazia. Desafie alguém com *!duelar Nome*`

  const taxa = (j) => {
    const v = j.pvp.vitorias || 0, d = j.pvp.derrotas || 0
    return v + d > 0 ? Math.round((v / (v + d)) * 100) : 0
  }

  // perfil pessoal
  if (args && args.length && ['eu', 'perfil', 'meu'].includes(norm(args[0]))) {
    const j = buscarJogador(id)
    if (!j) return semPersonagem()
    const pos = todos.findIndex((x) => x.id === id)
    if (pos < 0) return `🏟️ Você ainda não duelou. Desafie alguém com *!duelar Nome*`
    const s = stats(j)
    return (
      `🏟️ *PERFIL DA ARENA*\n${LINHA}\n` +
      `${emoji(j)} *${j.nome}* • Nv ${j.nivel}\n` +
      `${tagLiga(ratingDe(j))}\n` +
      `📍 Posição: *${pos + 1}º* de ${todos.length}\n${LINHA}\n` +
      `🏆 ${s.vitorias} vitórias • 💀 ${s.derrotas} derrotas • 🤝 ${s.empates} empates\n` +
      `📊 Aproveitamento: ${taxa(j)}%\n` +
      `🔥 Sequência: ${s.seq} (melhor: ${s.melhorSeq})`
    )
  }

  const med = ['🥇', '🥈', '🥉']
  const linhas = todos.slice(0, 10).map((j, i) => {
    const marca = j.id === id ? ' ◀ você' : ''
    const s = j.pvp
    const seq = s.seq >= 2 ? ` • 🔥 ${s.seq}` : ''
    return (
      `${med[i] || `*${i + 1}º*`} *${j.nome}*${marca} ${emoji(j)}\n` +
      `     ${tagLiga(ratingDe(j))}\n` +
      `     🏆 ${s.vitorias || 0}V • 💀 ${s.derrotas || 0}D • ${taxa(j)}%${seq}`
    )
  })
  const pos = todos.findIndex((x) => x.id === id)
  let rodape = `👥 ${todos.length} duelista${todos.length === 1 ? '' : 's'} na arena`
  if (pos >= 0) rodape = `📍 Sua posição: *${pos + 1}º* de ${todos.length} • ${ratingDe(todos[pos])} pts`
  return (
    `🏟️ *ARENA - ${NOME_JOGO}*\n${LINHA}\n\n${linhas.join('\n\n')}\n\n${LINHA}\n${rodape}\n${LINHA}\n` +
    `*!duelar Nome [aposta]* • *!arena eu*`
  )
}

// MDS torneio: simula um duelo 1x1 e devolve 'a' ou 'b'
export function simularDuelo(ja, jb) {
  const fa = lutador(ja), fb = lutador(jb); simular(fa, fb)
  const pa = Math.max(0, fa.hp) / fa.hpMax, pb = Math.max(0, fb.hp) / fb.hpMax
  if (Math.abs(pa - pb) < 1e-9) return Math.random() < 0.5 ? 'a' : 'b'
  return pa > pb ? 'a' : 'b'
}
