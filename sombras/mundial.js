import { readFile, writeFile, rename, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, todosJogadores, salvar, carregar } from './banco.js'
import { NOME_JOGO, NIVEL, xpParaProximoNivel } from './config.js'
import { ITENS } from './loja.js'
import { bonusSkill } from './skills.js'
import { ehAdmin } from './admin.js'

const L = '━━━━━━━━━━━━━━━━━━'
const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'dados')
const arquivo = join(pasta, 'mundial.json')
const ESPERA = 2 * 60 * 1000

const BOSSES = [
  { nome: 'Titã Primordial', emoji: '🌋', hp: 20000, atk: 80, def: 25 },
  { nome: 'Leviatã Abissal', emoji: '🌊', hp: 24000, atk: 90, def: 28 },
  { nome: 'Fênix Negra', emoji: '🦅', hp: 28000, atk: 100, def: 30 },
]

const PREMIOS = [
  { ouro: 1000, xp: 600, pontos: 5, itens: { pocao_vida: 5, pocao_mana: 3 }, equip: 'espada_aco' },
  { ouro: 600, xp: 400, pontos: 3, itens: { pocao_vida: 3, pocao_mana: 2 }, equip: 'cota_malha' },
  { ouro: 400, xp: 250, pontos: 2, itens: { pocao_vida: 2, pocao_mana: 1 }, equip: null },
]
const PARTICIPACAO = { ouro: 100, xp: 100, itens: { pocao_vida: 1 } }
const BONUS_VITORIA = { ouro: 150, xp: 150 }

let estado = null
let fila = Promise.resolve()

async function ler() {
  if (estado) return
  try { estado = JSON.parse(await readFile(arquivo, 'utf8')) }
  catch { estado = { atual: null, ultimo: null } }
}

function gravar() {
  fila = fila.then(async () => {
    await mkdir(pasta, { recursive: true })
    const tmp = arquivo + '.tmp'
    await writeFile(tmp, JSON.stringify(estado, null, 2), 'utf8')
    await rename(tmp, arquivo)
  }).catch((e) => console.log('[sombras] erro mundial:', e.message))
  return fila
}

const barra = (a, m, t = 10) => {
  const c = Math.max(0, Math.min(t, Math.round((a / m) * t)))
  return '█'.repeat(c) + '░'.repeat(t - c)
}

function tempo(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  if (h > 0) return `${h}h ${m}min`
  return m > 0 ? `${m}min ${t % 60}s` : `${t}s`
}

function subirNiveis(j) {
  let s = 0
  while (j.nivel < (globalThis.__NIVEL_MAX ?? 200) && j.xp >= xpParaProximoNivel(j.nivel)) {
    j.xp -= xpParaProximoNivel(j.nivel)
    j.nivel += 1
    j.pontos += NIVEL.pontosPorNivel
    j.hpMax += NIVEL.hpPorNivel
    j.mpMax += NIVEL.mpPorNivel
    s += 1
  }
  if (s > 0) { j.hp = j.hpMax; j.mp = j.mpMax }
  return s
}

function darItem(p, chave, qtd) {
  const it = ITENS[chave]
  if (!it) return null
  p.inventario ??= {}
  p.equip ??= { arma: null, armadura: null }
  if (it.tipo !== 'consumivel') {
    if ((p.inventario[chave] || 0) > 0 || Object.values(p.equip).includes(chave)) return null
    p.inventario[chave] = 1
    return `${it.emoji} ${it.nome}`
  }
  p.inventario[chave] = (p.inventario[chave] || 0) + qtd
  return `${it.emoji} ${it.nome} x${qtd}`
}

function rankingDe(b) {
  return Object.entries(b.pontos).filter(([p]) => !globalThis.__ehOculto?.(p)).sort((x, y) => y[1] - x[1])
}

function textoRanking(b, max = 10) {
  const r = rankingDe(b).slice(0, max)
  if (!r.length) return '_Ninguém atacou ainda._'
  const med = ['🥇', '🥈', '🥉']
  return r.map(([pid, pts], i) => {
    const p = buscarJogador(pid)
    return `${med[i] || `*${i + 1}º*`} ${p ? p.nome : '?'} - 🏅 ${pts} pts (${b.ataques[pid] || 0} ataques)`
  }).join('\n')
}

async function finalizar(motivo) {
  const b = estado.atual
  if (!b) return null
  const rank = rankingDe(b)
  const venceu = b.hp <= 0
  const linhas = []
  rank.forEach(([pid, pts], i) => {
    const p = buscarJogador(pid)
    if (!p) return
    const premio = PREMIOS[i]
    let ouro = PARTICIPACAO.ouro
    let xp = PARTICIPACAO.xp
    const itens = []
    const base = darItem(p, 'pocao_vida', PARTICIPACAO.itens.pocao_vida)
    if (base && !premio) itens.push(base)
    if (premio) {
      ouro = premio.ouro
      xp = premio.xp
      p.pontos += premio.pontos
      for (const [k, q] of Object.entries(premio.itens)) {
        const t = darItem(p, k, q)
        if (t) itens.push(t)
      }
      if (premio.equip) {
        const t = darItem(p, premio.equip, 1)
        if (t) itens.push(t)
      }
    }
    if (venceu) { ouro += BONUS_VITORIA.ouro; xp += BONUS_VITORIA.xp }
    p.ouro += ouro
    p.xp += xp
    const s = subirNiveis(p)
    const medalha = ['🥇', '🥈', '🥉'][i] || '🎖️'
    if (i < 3) {
      linhas.push(`${medalha} *${p.nome}* (${pts} pts)\n   💰 ${ouro} | ✨ ${xp} XP | 🎯 +${premio.pontos} pontos\n   🎁 ${itens.join(', ') || '—'}${s > 0 ? `\n   🌟 Nível ${p.nivel}` : ''}`)
    }
  })
  const resto = Math.max(0, rank.length - 3)
  const texto =
    `🏁 *CHEFE MUNDIAL ENCERRADO!*\n${L}\n${b.emoji} ${b.nome}\n` +
    (venceu ? '💀 *O chefe foi DERROTADO por todos!* (+bônus para todos)\n' : `⏰ ${motivo}. Ele sobreviveu com ❤️ ${b.hp}/${b.hpMax}.\n`) +
    `${L}\n🏆 *PODIUM*\n${linhas.join('\n\n') || '_Ninguém participou._'}\n` +
    (resto > 0 ? `\n🎖️ Mais ${resto} participante(s) ganharam o prêmio de participação.\n` : '') +
    `${L}\nParabéns a todos!`
  estado.ultimo = { nome: b.nome, emoji: b.emoji, venceu, top: rank.slice(0, 3).map(([pid, pts]) => ({ id: pid, pts })) }
  estado.atual = null
  await salvar()
  await gravar()
  return texto
}

// usado pelo timer do anuncios.js: encerra sozinho quando o tempo acaba
export async function checarMundial(enviar) {
  await carregar()
  await ler()
  const b = estado.atual
  if (b && (b.hp <= 0 || b.expira <= Date.now())) {
    const t = await finalizar('O tempo acabou')
    if (t && enviar) await enviar(t)
  }
}

export async function cmdMundial({ id, args }) {
  await ler()
  const sub = (args[0] || '').toLowerCase()

  if (sub === 'iniciar') {
    if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
    if (estado.atual && estado.atual.hp > 0 && estado.atual.expira > Date.now()) return '⚠️ Já existe um chefe mundial ativo. Use *!mundial parar* para encerrar.'
    const min = Math.min(720, Math.max(10, Number(args[1]) || 60))
    const n = Math.max(1, todosJogadores().length)
    const base = BOSSES[Math.floor(Math.random() * BOSSES.length)]
    const hp = Math.round(base.hp * (1 + 0.2 * Math.min(n - 1, 10)))
    estado.atual = { ...base, hp, hpMax: hp, expira: Date.now() + min * 60000, pontos: {}, ataques: {} }
    await gravar()
    return (
      `🚨🚨 *CHEFE MUNDIAL APARECEU!* 🚨🚨\n${L}\n${base.emoji} *${base.nome.toUpperCase()}*\n` +
      `❤️ ${hp} de vida\n⏳ Tempo: *${min} minutos*\n${L}\n` +
      `Cada ataque dá *pontos = dano causado*.\n` +
      `🏆 Top 3 ganham ouro, XP, pontos de atributo e itens!\n` +
      `Atacar: *!am* (a cada 2 min)\nPlacar: *!mundial*`
    )
  }

  if (sub === 'parar') {
    if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
    if (!estado.atual) return '⚠️ Não há chefe mundial ativo.'
    return await finalizar('Encerrado por um administrador')
  }

  const b = estado.atual
  if (b && (b.hp <= 0 || b.expira <= Date.now())) {
    return await finalizar(b.hp <= 0 ? 'Derrotado' : 'O tempo acabou')
  }
  if (!b) return `🌍 *CHEFE MUNDIAL*\n${L}\nNenhum chefe ativo agora.\nAguarde um administrador invocar um com *!mundial iniciar*.`

  const j = buscarJogador(id)
  const falta = j ? (j.ultimoMundial || 0) + ESPERA - Date.now() : 0
  return (
    `🚨 *CHEFE MUNDIAL: ${b.nome.toUpperCase()}* ${b.emoji}\n${L}\n` +
    `❤️ ${b.hp}/${b.hpMax}\n[${barra(b.hp, b.hpMax)}]\n` +
    `⏳ Termina em *${tempo(b.expira - Date.now())}*\n${L}\n` +
    `🏅 *PLACAR*\n${textoRanking(b)}\n${L}\n` +
    (j ? `📍 Seus pontos: *${b.pontos[id] || 0}*\n` : '') +
    (falta > 0 ? `⏳ Seu próximo ataque em ${tempo(falta)}` : 'Atacar: *!am*') +
    `\n🎁 Top 3: ouro, XP, pontos e itens`
  )
}

export async function cmdAtaqueMundial({ id }) {
  const j = buscarJogador(id)
  if (!j) return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
  await ler()
  const b = estado.atual
  if (!b) return '🌍 Não há chefe mundial ativo agora.'
  if (b.hp <= 0 || b.expira <= Date.now()) return await finalizar(b.hp <= 0 ? 'Derrotado' : 'O tempo acabou')
  const falta = (j.ultimoMundial || 0) + ESPERA - Date.now()
  if (falta > 0) return `⏳ Espere *${tempo(falta)}* para atacar de novo.`
  if (j.hp < j.hpMax * 0.2) return `🩸 Vida muito baixa (${j.hp}/${j.hpMax}). Use *!descansar* ou *!usar pocao_vida*.`

  const eu = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
  let dano = Math.max(5, Math.round((eu.atk * 5 + j.nivel * 2 - b.def * 0.5) * (0.85 + Math.random() * 0.3)))
  const crit = Math.random() < 0.1
  if (crit) dano *= 2
  dano = Math.min(dano, b.hp)
  b.hp -= dano
  b.pontos[id] = (b.pontos[id] || 0) + dano
  b.ataques[id] = (b.ataques[id] || 0) + 1
  const rec = Math.max(3, Math.round((b.atk - eu.def * 0.5) * (0.85 + Math.random() * 0.3)))
  j.hp = Math.max(1, j.hp - rec)
  j.ultimoMundial = Date.now()

  let r =
    `${b.emoji} *ATAQUE AO ${b.nome.toUpperCase()}!*\n${L}\n` +
    `💥 Dano: *${dano}*${crit ? ' 🎯 CRÍTICO!' : ''} (+${dano} pontos)\n` +
    `🩸 O chefe te acertou: -${rec} vida (${j.hp}/${j.hpMax})\n` +
    `🏅 Seus pontos: *${b.pontos[id]}*\n` +
    `❤️ Chefe: ${b.hp}/${b.hpMax}\n[${barra(b.hp, b.hpMax)}]\n⏳ Termina em ${tempo(b.expira - Date.now())}`
  await salvar()
  await gravar()
  if (b.hp <= 0) r += '\n\n' + (await finalizar('Derrotado'))
  return r
}
