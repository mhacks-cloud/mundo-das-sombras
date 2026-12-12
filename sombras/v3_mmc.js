// MDS MASMORRA CORROMPIDA - !mmc  (solo ou com squad)
// 5 salas de bichos corrompidos + o Imperador da Corrupcao. A vida NAO regenera entre as salas.
// v2: os monstros crescem junto com os STATUS REAIS de quem entra (ataque, defesa, vida), entao o top 1 tambem sofre.
// Tres dificuldades: normal, dificil (padrao) e pesadelo.
import { buscarJogador, salvar } from './banco.js'
import { bonusSkill } from './skills.js'
import { passivaAtaque, passivaDefesa } from './passivas.js'
import { ITENS } from './loja.js'
import { multXp } from './xpbonus.js'
import { xpParaProximoNivel } from './config.js'
import { subirNiveis } from './dungeon.js'
import { squadDoJogador, papelDe } from './squad.js'
import { chaveArmaCorr, chaveArmaduraCorr } from './v3_corrompidos.js'

// ===== AJUSTES (mexa so aqui) =====
const NIVEL_MIN = 100            // nivel pra entrar
const ESPERA_MS = 60 * 60 * 1000 // 1 hora entre entradas
const VIDA_MIN = 0.6             // precisa de 60% de vida pra entrar
const MAX_RODADAS = 40
const SQUAD_MIN = 2              // squad de 2 a 4 pessoas
const BONUS_SQUAD = 1.25         // +25% de recompensa em squad
const FORCA_SQUAD = 1.35 // extra de ataque dos monstros em squad
// dificuldades: forca = ataque dos monstros, vida = HP dos monstros, premio = multiplicador das recompensas
const DIFS = {
  normal:   { nome: 'Normal',   emoji: '🟢', forca: 1.5, vida: 1.0, premio: 1.0, drop: 1.0 },
  dificil:  { nome: 'Difícil',  emoji: '🟠', forca: 1.5, vida: 1.5, premio: 1.25, drop: 1.2 },
  pesadelo: { nome: 'Pesadelo', emoji: '🔴', forca: 1.9, vida: 2.0, premio: 1.7, drop: 1.6 },
}
const DIF_PADRAO = 'normal'
const RAIVA_APOS = 10    // a partir desta rodada o monstro fica mais forte a cada rodada (nao da pra enrolar)
const RAIVA_PASSO = 0.10
// dificuldade: quanto do "jogador padrao" do nivel cada sala exige (1.0 = jogador padrao morre no fim)
const SALAS = [
  { nome: 'Lobo Corrompido', emoji: '🐺', rodadas: 7, dano: 0.15 },
  { nome: 'Aranha Corrompida', emoji: '🕷️', rodadas: 8, dano: 0.17 },
  { nome: 'Golem Corrompido', emoji: '🗿', rodadas: 9, dano: 0.19 },
  { nome: 'Cavaleiro Corrompido', emoji: '⚔️', rodadas: 10, dano: 0.21 },
  { nome: 'Dragão Corrompido', emoji: '🐲', rodadas: 11, dano: 0.23 },
]
const CHEFE = { nome: 'Imperador da Corrupção', emoji: '👁️', rodadas: 14, dano: 0.34, chefe: true }

const L = '━━━━━━━━━━━━━━'
const fmt = (n) => Number(n || 0).toLocaleString('pt-BR')
const tempo = (ms) => { const t = Math.ceil(ms / 1000), m = Math.floor(t / 60); return m > 0 ? `${m}min ${t % 60}s` : `${t}s` }
const jaTem = (j, k) => (j.inventario[k] || 0) > 0 || Object.values(j.equip || {}).includes(k)

// o "jogador padrao" de um nivel (piso de referencia)
const padrao = (nv) => ({ atk: 6 * nv, def: 3.2 * nv, hp: 19 * nv, agi: nv })

// referencia = o MAIOR entre o padrao do nivel e a media REAL da equipe (status ja com skills/equipamento)
export const ALFA = { v: 0.3 } // quanto do poder REAL entra na conta (0 = so nivel, 1 = tudo). Aumente pra ficar mais dificil.
function referencia(equipe, nivel) {
  const n = equipe.length, p = padrao(nivel)
  const med = (f) => equipe.reduce((a, m) => a + f(m), 0) / n
  const mix = (base, real) => base + Math.max(0, real - base) * ALFA.v
  return { atk: mix(p.atk, med((m) => m.eu.atk)), def: mix(p.def, med((m) => m.eu.def)), hp: mix(p.hp, med((m) => m.j.hpMax)), agi: mix(p.agi, med((m) => m.eu.agi)) }
}

function montarMonstro(s, ref, n, dif) {
  const grupo = n === 1 ? 1 : n * 0.85               // vida cresce com o tamanho do grupo
  const hp = Math.round(ref.atk * s.rodadas * 0.9 * grupo * dif.vida * (s.chefe ? 1.25 : 1))
  const golpes = n === 1 ? 1 : 2                      // em grupo bate 2 vezes por rodada
  const porRodada = (ref.hp * s.dano) / s.rodadas     // vida que o jogador perde por rodada
  const atk = Math.round((porRodada / golpes * (n === 1 ? 1 : 1.1) + ref.def * 0.65) * dif.forca * (n > 1 ? FORCA_SQUAD : 1))
  return { nome: s.nome, emoji: s.emoji, chefe: !!s.chefe, hp, hpMax: hp, atk, def: Math.round(ref.atk * 0.25), agi: Math.round(ref.agi), golpes, fase3: false }
}

function golpe(a, d) {
  const esq = Math.min(0.4, Math.max(0.03, 0.05 + (d.agi - a.agi) * 0.02))
  if (Math.random() < esq) return 0
  let x = Math.max(1, Math.round(a.atk - d.def * 0.5))
  x = Math.max(1, Math.round(x * (0.85 + Math.random() * 0.3)))
  if (Math.random() < 0.1) x *= 2
  return x
}
const ataqueDe = (m, mon) => passivaAtaque(m.j, { dano: golpe(m.eu, mon), esquivou: false, critico: false }, mon).dano
const defesaDe = (m, mon) => passivaDefesa(m.j, { dano: golpe(mon, m.eu), esquivou: false, critico: false }).dano
const sortear = (lista) => {
  const pesos = lista.map((m) => (m.papel === 'tank' ? 3 : 1))
  let x = Math.random() * pesos.reduce((a, b) => a + b, 0)
  for (let i = 0; i < lista.length; i++) { x -= pesos[i]; if (x < 0) return lista[i] }
  return lista[lista.length - 1]
}

// uma sala: devolve { ok, rodadas }
function lutar(equipe, mon, solo) {
  let r = 0, furia = false
  const ini = new Map(equipe.map((m) => [m, m.j.hp]))
  while (r < MAX_RODADAS && mon.hp > 0 && equipe.some((m) => m.j.hp > 0)) {
    r++
    if (mon.chefe && !furia && mon.hp < mon.hpMax * 0.5) { furia = true; mon.atk = Math.round(mon.atk * 1.3) }
    if (mon.chefe && !mon.fase3 && mon.hp < mon.hpMax * 0.25) { mon.fase3 = true; mon.atk = Math.round(mon.atk * 1.25) }
    if (r > RAIVA_APOS) mon.atk = Math.round(mon.atk * (1 + RAIVA_PASSO))
    const vivos = equipe.filter((m) => m.j.hp > 0).sort((a, b) => b.eu.agi - a.eu.agi)
    for (const m of vivos) {
      if (mon.hp <= 0) break
      if (m.papel === 'healer') {
        const alvo = equipe.filter((x) => x.j.hp > 0 && x.j.hp < x.j.hpMax * 0.7).sort((a, b) => a.j.hp / a.j.hpMax - b.j.hp / b.j.hpMax)[0]
        if (alvo) { alvo.j.hp = Math.min(alvo.j.hpMax, alvo.j.hp + Math.round(alvo.j.hpMax * 0.10 * (m.j.classe === 'bardo' ? 1.25 : 1))); continue }
      }
      mon.hp -= ataqueDe(m, mon)
    }
    if (mon.hp <= 0) break
    for (let h = 0; h < mon.golpes; h++) {
      const alvos = equipe.filter((m) => m.j.hp > 0)
      if (!alvos.length) break
      const a = sortear(alvos)
      let d = defesaDe(a, mon)
      if (a.papel === 'tank') d = Math.round(d * 0.7)
      a.j.hp = Math.max(0, a.j.hp - d)
    }
    // chefe: a cada 4 rodadas solta o Golpe da Corrupcao (golpe pesado em alguem)
    if (mon.chefe && r % 4 === 0) {
      const alvos = equipe.filter((m) => m.j.hp > 0)
      if (alvos.length) {
        const a = sortear(alvos)
        let d = defesaDe(a, { ...mon, atk: Math.round(mon.atk * 2.2) })
        if (a.papel === 'tank') d = Math.round(d * 0.7)
        a.j.hp = Math.max(0, a.j.hp - d)
      }
    }
    // sozinho: roubo de vida/regen so repoe o que a sala tirou, nunca da vida de graca
    if (solo) for (const m of equipe) if (m.j.hp > ini.get(m)) m.j.hp = ini.get(m)
  }
  return { ok: mon.hp <= 0 && equipe.some((m) => m.j.hp > 0), rodadas: r }
}

// recompensas
function recompensa(j, venceu, andares, n, nivelRef, dif) {
  j.inventario ??= {}
  const ganhos = []
  const dar = (k, q, chance = 1) => {
    if (!ITENS[k] || Math.random() >= chance) return
    j.inventario[k] = (j.inventario[k] || 0) + q
    ganhos.push(`${ITENS[k].emoji} ${ITENS[k].nome}${q > 1 ? ` x${q}` : ''}`)
  }
  const bonus = (n > 1 ? BONUS_SQUAD : 1) * dif.premio
  let ouro = 0, xp = 0
  if (venceu) {
    ouro = Math.round((20000 + nivelRef * 250) * bonus)
    xp = Math.round(xpParaProximoNivel(Math.min(nivelRef, 199)) * 0.06 * multXp(j) * bonus)
    dar('essencia_corrompida', Math.round((5 + Math.floor(Math.random() * 3)) * bonus))
    dar('nucleo_corrompido', 1, Math.min(0.9, (n > 1 ? 0.45 : 0.35) * dif.drop))
    dar('diamante_negro', 2, 0.6)
    dar('estrela_caida', 1, Math.min(0.5, 0.15 * dif.drop))
    dar('pocao_vida_suprema', 2, 0.5)
    // equipamento corrompido: chance bem maior que na !cacar
    const c = j.classe
    const tenta = (k, ch) => { if (ITENS[k] && !jaTem(j, k) && Math.random() < ch) { j.inventario[k] = 1; ganhos.push(`🌟 *${ITENS[k].nome}* (+${ITENS[k].bonus})`) } }
    tenta(chaveArmaCorr(c), 0.10 * dif.drop); tenta(chaveArmaduraCorr(c), 0.10 * dif.drop)
    for (const k of ['corr_elmo', 'corr_colar', 'corr_botas', 'corr_anel']) tenta(k, 0.06 * dif.drop)
  } else if (andares > 0) {
    dar('essencia_corrompida', andares)   // consolo: 1 essencia por sala vencida
  }
  j.ouro = (j.ouro || 0) + ouro
  j.xp = (j.xp || 0) + xp
  const antes = j.nivel
  const subiu = xp ? subirNiveis(j) : 0
  return { ouro, xp, ganhos, subiu, antes }
}

function ajuda(j, st) {
  const falta = (j.ultimaMmc || 0) + ESPERA_MS - Date.now()
  const sq = squadDoJogador(j.id)
  return `☠️ *MASMORRA CORROMPIDA*\n${L}\n` +
    `🚪 5 salas + 👁️ *${CHEFE.nome}* (o chefe enfurece com 50% de vida)\n` +
    `🩸 A vida NÃO regenera entre as salas. Leve vida cheia!\n` +
    `⭐ Nível ${NIVEL_MIN}+ · ⏳ 1 entrada por hora\n` +
    `💀 Os monstros crescem com o *seu poder real*. Dificuldades: 🟢 normal (padrão) · 🟠 difícil · 🔴 pesadelo (mais prêmio)\n${L}\n` +
    `🎁 Essência e Núcleo Corrompido, Diamante Negro, poções supremas, ouro e *chance alta de equipamento corrompido da sua classe*\n` +
    `👥 Em squad: +25% de tudo, healer cura, tank aguenta\n${L}\n` +
    `🧍 Sozinho: *!mmc solo* (ou *!mmc solo dificil* / *!mmc solo pesadelo*)\n👥 Squad (${SQUAD_MIN} a 4, só o líder inicia): *!mmc squad*  — ${sq ? `seu squad: ${sq.s.membros.length} pessoa(s)` : 'crie com *!squad criar*'}\n${L}\n` +
    `📜 Você: ${st.vitorias || 0} vitória(s) (${st.pesadelo || 0} em pesadelo) · melhor: ${st.melhor || 0}/6 salas\n` +
    (falta > 0 ? `⏳ Você poderá entrar em *${tempo(falta)}*` : '✅ Você já pode entrar!')
}

async function entrar(fichas, dif) {
  const n = fichas.length
  const nivelRef = Math.min(200, Math.round(fichas.reduce((a, f) => a + f.nivel, 0) / n))
  const equipe = fichas.map((f) => ({ j: f, papel: n > 1 ? papelDe(f.classe) : 'dano', eu: bonusSkill(f, { atk: f.ataque, def: f.defesa, agi: f.agilidade }) }))
  const ref = referencia(equipe, nivelRef)
  for (const f of fichas) f.ultimaMmc = Date.now()
  let rel = `☠️ *MASMORRA CORROMPIDA${n > 1 ? ' (SQUAD)' : ''}*\n${dif.emoji} Dificuldade: *${dif.nome}*\n${L}\n`
  let andares = 0, venceu = true
  for (const s of [...SALAS, CHEFE]) {
    const mon = montarMonstro(s, ref, n, dif)
    const antes = equipe.map((m) => m.j.hp)
    const r = lutar(equipe, mon, n === 1)
    const dv = n === 1 ? antes[0] - equipe[0].j.hp : 0
    const perdeu = n === 1 ? (dv >= 0 ? ` (-${fmt(dv)} vida)` : ` (+${fmt(-dv)} vida)`) : ''
    rel += `${s.chefe ? '\n👑 *CHEFE:*' : `🚪 Sala ${andares + 1}:`} ${mon.emoji} ${mon.nome} ${r.ok ? '✅' : '❌'} (${r.rodadas} rodadas)${perdeu}\n`
    if (!r.ok) { venceu = false; break }
    andares++
  }
  rel += `${L}\n`
  rel += venceu ? `🏆 *MASMORRA CONCLUÍDA!*\n` : `💀 *${n > 1 ? 'O SQUAD CAIU' : 'VOCÊ CAIU'}* na ${andares + 1 > 5 ? 'sala do chefe' : 'sala ' + (andares + 1)}!\n`
  for (const m of equipe) {
    const f = m.j
    if (f.hp <= 0) f.hp = Math.max(1, Math.floor(f.hpMax * 0.3))
    const st = (f.mmc ??= { vitorias: 0, melhor: 0 })
    st.melhor = Math.max(st.melhor, andares)
    if (venceu) { st.vitorias++; if (dif === DIFS.pesadelo) st.pesadelo = (st.pesadelo || 0) + 1 }
    let perda = 0
    if (!venceu) { perda = Math.min(Math.floor((f.ouro || 0) * 0.08), (f.nivel || 1) * 250); f.ouro -= perda }
    const g = recompensa(f, venceu, andares, n, nivelRef, dif)
    rel += `\n👤 *${f.nome}*${n > 1 ? ` (${m.papel})` : ''}\n`
    if (venceu) rel += `✨ +${fmt(g.xp)} XP | 💰 +${fmt(g.ouro)} ouro\n`
    else rel += `💰 -${fmt(perda)} ouro\n`
    rel += g.ganhos.length ? `🎁 ${g.ganhos.join(', ')}\n` : '🎁 Nenhum drop\n'
    if (g.subiu > 0) rel += `🌟 LEVEL UP! Nível ${g.antes} ➜ ${f.nivel}\n`
    rel += `❤️ Vida: ${fmt(f.hp)}/${fmt(f.hpMax)}\n`
  }
  rel += `${L}\n⏳ Próxima entrada em ${tempo(ESPERA_MS)}`
  await salvar()
  return rel
}

function checar(f) {
  f.inventario ??= {}
  f.equip ??= {}
  if ((f.nivel || 1) < NIVEL_MIN) return `*${f.nome}*: precisa do nível ${NIVEL_MIN}`
  const falta = (f.ultimaMmc || 0) + ESPERA_MS - Date.now()
  if (falta > 0) return `*${f.nome}*: exausto (${tempo(falta)})`
  if (f.hp < f.hpMax * VIDA_MIN) return `*${f.nome}*: vida abaixo de ${VIDA_MIN * 100}% (${fmt(f.hp)}/${fmt(f.hpMax)})`
  return null
}

export async function cmdMmc({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  const a = String((args || [])[0] || '').toLowerCase()
  const dk = String((args || [])[1] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const dif = DIFS[dk === 'facil' ? 'normal' : dk === 'hard' ? 'dificil' : dk] || (dk ? null : DIFS[DIF_PADRAO])
  if ((a === 'solo' || a === 'squad' || a === 'grupo' || a === 'time') && !dif) return '⚠️ Dificuldade inválida. Use: *normal*, *dificil* ou *pesadelo*. Ex: *!mmc solo pesadelo*'
  if (a === 'solo') {
    const p = checar(j)
    if (p) return `⚠️ Você ainda não pode entrar:\n${p}`
    return entrar([j], dif)
  }
  if (a === 'squad' || a === 'grupo' || a === 'time') {
    const sq = squadDoJogador(id)
    if (!sq) return '⚠️ Você não está em um squad. Crie com *!squad criar* e chame os amigos.'
    if (sq.s.lider !== id) return '⚠️ Só o líder do squad pode iniciar a masmorra.'
    const fichas = sq.s.membros.map((m) => buscarJogador(m)).filter(Boolean)
    if (fichas.length < SQUAD_MIN) return `⚠️ O squad precisa de pelo menos ${SQUAD_MIN} pessoas. Pra ir sozinho use *!mmc solo*.`
    const probs = fichas.map(checar).filter(Boolean)
    if (probs.length) return `⚠️ O squad ainda não pode entrar:\n${probs.join('\n')}`
    return entrar(fichas, dif)
  }
  return ajuda(j, j.mmc || {})
}

export function instalarMmc(COMANDOS) {
  COMANDOS['!mmc'] = cmdMmc
}

export const _t = { montarMonstro, lutar, referencia, DIFS, SALAS, CHEFE }
