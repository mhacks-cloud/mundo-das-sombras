import { gravarJSON } from './gravar_seguro.js'
import { criarMedidor, fecharEstagio, relatorioFinal } from './relatorio_squad.js'
// MASMORRA MISTERIOSA: gerada sozinha, monstros escalam pelo nível de quem entra
// !masmorra | !masmorra entrar | !masmorraagora [rank] (admin)
// Teste: MASMORRA_TESTE=1 node index.js (sem espera entre tentativas)
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { buscarJogador, salvar } from './banco.js'
import { bonusSkill } from './skills.js'
import { passivaAtaque, passivaDefesa } from './passivas.js'
import { NIVEL, xpParaProximoNivel } from './config.js'
import { ITENS } from './loja.js'
import { multXp } from './xpbonus.js'
import { subirNiveis } from './dungeon.js'
import { squadDoJogador, papelDe } from './squad.js'
import { ehAdmin } from './admin.js'
import { sortearMods, efeitoMods, textoMods, fragPorRank, atualizarPlacar } from './masmorra_extra.js'

const RAIZ = fileURLToPath(new URL('../', import.meta.url))
const ARQ = path.join(RAIZ, 'dados', 'masmorra.json')
const LINHA = '━━━━━━━━━━━━━━'

// ===== NÚMEROS DE EQUILÍBRIO (palpites, ajuste à vontade) =====
const INTERVALO_MS = 6 * 60 * 60 * 1000 // nova masmorra a cada 6h
const DURACAO_MS = 3 * 60 * 60 * 1000 // fica aberta por 3h
const ESPERA_MS = 30 * 60 * 1000 // espera de cada jogador após tentar
const MAX_RODADAS = 30
const FORCA = 0.75 // 1 = normal | 0.7 = mais facil | 1.5 = mais dificil
const NIVEL_MAX = 900
const HP_L = 16 * FORCA // vida do monstro por nível
const ATK_L = 4.2 * FORCA // ataque por nível
const DEF_L = 2.6 * FORCA // defesa por nível
const AGI_L = 0.8 // agilidade por nível
const HP_MEMBRO = 0.5 // +50% de vida do monstro por membro extra do squad
const FATOR_SALA = [0.8, 1.0, 1.2, 1.4]
const CHEFE_F = 1.8 // chefe: força
const CHEFE_HP = 3.5 // chefe: vida extra
const CURA_PCT = 0.15
const REDUCAO_TANK = 0.7
const TESTE = process.env.MASMORRA_TESTE === '1'

// peso = chance de sair, mult = multiplica o nível de quem entra, rec = multiplica a recompensa
const RANKS = [
  { id: 'comum', nome: 'Comum', emoji: '⚪', peso: 55, mult: 1.0, rec: 1, itens: 1, supremas: 0 },
  { id: 'rara', nome: 'Rara', emoji: '🔵', peso: 28, mult: 1.6, rec: 1.8, itens: 2, supremas: 1 },
  { id: 'lendaria', nome: 'Lendária', emoji: '🟣', peso: 13, mult: 2.5, rec: 3, itens: 3, supremas: 2 },
  { id: 'mitica', nome: 'Mítica', emoji: '🔴', peso: 4, mult: 4.0, rec: 6, itens: 5, supremas: 4 },
]

const TIPOS_F = ['Masmorra', 'Cripta', 'Fortaleza', 'Catacumba', 'Torre']
const TIPOS_M = ['Abismo', 'Labirinto', 'Templo', 'Covil', 'Santuário', 'Reino']
const ADJ_F = ['Amaldiçoada', 'Esquecida', 'Profana', 'Sombria']
const ADJ_M = ['Amaldiçoado', 'Esquecido', 'Profano', 'Sombrio']
const TEMAS = [
  'do Sonho', 'da Névoa', 'dos Esquecidos', 'das Sombras', 'do Vazio', 'da Loucura',
  'do Rei Caído', 'da Lua Negra', 'do Dragão Antigo', 'dos Mil Gritos', 'do Crepúsculo',
  'da Ruína Eterna', 'do Fogo Eterno', 'do Gelo Sem Fim', 'do Pesadelo',
]
const MONS = [
  ['Guardião', '🗿'], ['Sentinela', '💀'], ['Espectro', '👻'], ['Devorador', '👹'],
  ['Carrasco', '🪓'], ['Vigia', '👁️'], ['Aberração', '🦑'], ['Cultista', '🕯️'],
  ['Predador', '🐺'], ['Golem', '🪨'],
]
const CHEFES = [['Rei', '👑'], ['Senhor', '😈'], ['Lorde', '🧛'], ['Imperador', '☠️'], ['Arconte', '🐉']]

let notificar = null
export function setNotificador(fn) {
  notificar = fn
}

function tempo(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(t / 3600)
  const min = Math.floor((t % 3600) / 60)
  if (h > 0) return `${h}h ${min}min`
  return min > 0 ? `${min}min ${t % 60}s` : `${t}s`
}

const sorteia = (l) => l[Math.floor(Math.random() * l.length)]
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const fmt = (n) => String(n).replace('.', ',')

function ler() {
  let d = { atual: null, proximaEm: 0 }
  try {
    const l = JSON.parse(fs.readFileSync(ARQ, 'utf8'))
    if (l && typeof l === 'object') d = { ...d, ...l }
  } catch (e) {}
  return d
}

function gravar(d) {
  fs.mkdirSync(path.dirname(ARQ), { recursive: true })
  gravarJSON(ARQ, d, 2)
}

const rankPorId = (id) => RANKS.find((r) => r.id === id) || RANKS[0]

function sortearRank() {
  let x = Math.random() * RANKS.reduce((a, r) => a + r.peso, 0)
  for (const r of RANKS) {
    x -= r.peso
    if (x < 0) return r
  }
  return RANKS[0]
}

function gerarMasmorra(rankForcado) {
  const fem = Math.random() < 0.5
  const tema = sorteia(TEMAS)
  let nome = `${sorteia(fem ? TIPOS_F : TIPOS_M)} ${tema}`
  if (Math.random() < 0.3) nome += ' ' + sorteia(fem ? ADJ_F : ADJ_M)
  const agora = Date.now()
  return {
    nome,
    tema,
    ...(() => { const rk = rankForcado || sortearRank(); return { rank: rk.id, mods: sortearMods(rk.id) } })(),
    abertaEm: agora,
    expira: agora + DURACAO_MS,
  }
}

function textoAnuncio(m) {
  const r = rankPorId(m.rank)
  return (
    `🌀 *MASMORRA ENCONTRADA!*\n${LINHA}\n` +
    `🏚️ *${m.nome}*\n` +
    `${r.emoji} Perigo: *${r.nome}* (monstros de nível ~${fmt(r.mult)}x o SEU nível)\n` +
    `⏳ Fica aberta por ${tempo(DURACAO_MS)}\n${LINHA}\n` +
    `Entre com *!masmorra entrar* (sozinho ou com o squad).\n` +
    `Quem conquistar primeiro leva tudo e ela desaparece!` + textoMods(m)
  )
}

function textoStatus(m) {
  const r = rankPorId(m.rank)
  return (
    `🌀 *${m.nome}*\n${LINHA}\n` +
    `${r.emoji} Perigo: *${r.nome}* (monstros ~${fmt(r.mult)}x o seu nível)\n` +
    `⏳ Some em ${tempo(m.expira - Date.now())}\n${LINHA}\n` +
    `Entre com *!masmorra entrar* (sozinho ou com o squad).` + textoMods(m)
  )
}

// cuida de expirar e de criar uma nova; devolve os avisos gerados
function atualizar() {
  const d = ler()
  const eventos = []
  const agora = Date.now()
  if (d.atual && agora >= d.atual.expira) {
    eventos.push(`🌫️ A *${d.atual.nome}* ficou instável e desapareceu sem ninguém conquistá-la...`)
    d.atual = null
  }
  if (!d.atual && agora >= d.proximaEm) {
    d.atual = gerarMasmorra()
    d.proximaEm = agora + INTERVALO_MS
    eventos.push(textoAnuncio(d.atual))
  }
  if (eventos.length) gravar(d)
  return { d, eventos }
}

export function iniciarMasmorra(enviar) {
  notificar = enviar
  setInterval(async () => {
    try {
      const { eventos } = atualizar()
      for (const t of eventos) await notificar(t)
    } catch (e) {
      console.log('[masmorra] erro', e.message)
    }
  }, 60 * 1000)
}

async function avisar(texto) {
  if (!notificar) return false
  try {
    await notificar(texto)
    return true
  } catch (e) {
    return false
  }
}

// ===== combate =====
function golpe(atq, def) {
  const esquiva = Math.min(0.4, Math.max(0.03, 0.05 + (def.agi - atq.agi) * 0.02))
  if (Math.random() < esquiva) return 0
  let dano = Math.max(1, Math.round(atq.atk - def.def * 0.5))
  dano = Math.max(1, Math.round(dano * (0.85 + Math.random() * 0.3)))
  if (Math.random() < 0.1) dano *= 2
  return dano
}

function golpeAtaqueJ(j, atq, mon) {
  const dano = golpe(atq, mon)
  const g = passivaAtaque(j, { dano, esquivou: dano === 0, critico: false }, mon)
  return g.dano
}

function golpeDefesaJ(j, mon, eu) {
  const dano = golpe(mon, eu)
  const g = passivaDefesa(j, { dano, esquivou: dano === 0, critico: false })
  return g.dano
}

function alvoSorteado(vivos, sozinho) {
  if (sozinho) return vivos[0]
  const pesos = vivos.map((m) => (m.papel === 'tank' ? 3 : 1))
  let x = Math.random() * pesos.reduce((a, b) => a + b, 0)
  for (let i = 0; i < vivos.length; i++) {
    x -= pesos[i]
    if (x < 0) return vivos[i]
  }
  return vivos[vivos.length - 1]
}

function lutarEquipe(equipe, mon, maxRod = MAX_RODADAS) {
  mon.hpMax = mon.hp
  const golpes = equipe.length >= 3 ? 2 : 1
  const medidor = criarMedidor(equipe)
  let rodadas = 0
  while (rodadas < maxRod && mon.hp > 0 && equipe.some((m) => m.j.hp > 0)) {
    rodadas++
    const vivos = equipe.filter((m) => m.j.hp > 0).sort((a, b) => b.eu.agi - a.eu.agi)
    for (const m of vivos) {
      if (mon.hp <= 0) break
      if (m.j.hp <= 0) continue
      if (m.papel === 'healer' && equipe.length > 1) {
        const alvo = equipe
          .filter((x) => x.j.hp > 0 && x.j.hp < x.j.hpMax * 0.85)
          .sort((a, b) => a.j.hp / a.j.hpMax - b.j.hp / b.j.hpMax)[0]
        if (alvo) {
          const hpAntesCura = alvo.j.hp
          const bonus = m.j.classe === 'bardo' ? 1.25 : 1
          alvo.j.hp = Math.min(alvo.j.hpMax, alvo.j.hp + Math.round(alvo.j.hpMax * CURA_PCT * bonus))
          medidor.somar(m, 'cura',
            alvo.j.hp - hpAntesCura)
          continue
        }
      }
      const hpAntesAtaque = mon.hp
      const hpAntesPassiva = m.j.hp
      mon.hp -= golpeAtaqueJ(m.j, m.eu, mon)
      medidor.somar(m, 'dano',
        hpAntesAtaque - Math.max(0,mon.hp))
      medidor.somar(m, 'cura',
        m.j.hp - hpAntesPassiva)
    }
    if (mon.hp <= 0) break
    for (let h = 0; h < golpes; h++) {
      const vivos2 = equipe.filter((m) => m.j.hp > 0)
      if (!vivos2.length) break
      const alvo = alvoSorteado(vivos2, equipe.length === 1)
      const hpAntesDefesa = alvo.j.hp
      let dano = golpeDefesaJ(alvo.j, mon, alvo.eu)
      if (alvo.papel === 'tank' && equipe.length > 1) dano = Math.round(dano * REDUCAO_TANK)
      alvo.j.hp = Math.max(0, alvo.j.hp - dano)
      medidor.somar(alvo, 'recebido',
        hpAntesDefesa - alvo.j.hp)
    }
  }
  return {
    ok: mon.hp <= 0 && equipe.some((m) => m.j.hp > 0),
    rodadas, medidor,
    hpMonstro:Math.max(0,mon.hp),
    hpMaxMonstro:mon.hpMax
  }
}

function criarMonstro(nome, emoji, L, f, hpf, n, k) {
  return {
    nome,
    emoji,
    hp: Math.max(1, Math.round(HP_L * L * f * hpf * (1 + HP_MEMBRO * (n - 1)))),
    atk: Math.max(1, Math.round(ATK_L * L * f)),
    def: Math.max(0, Math.round(DEF_L * L * f)),
    agi: Math.max(1, Math.round(AGI_L * L + 6 * k)),
  }
}

// ===== loot =====
function temItem(j, chave) {
  return (j.inventario[chave] || 0) > 0 || Object.values(j.equip || {}).includes(chave)
}

function sortearLoot(j, r) {
  const ganhos = []
  const base = j.nivel
  const alcance = base + 8 * RANKS.indexOf(r)
  const todos = Object.entries(ITENS).filter(
    ([k, it]) => it && it.tipo !== 'consumivel' && !it.classe && !temItem(j, k)
  )
  let pool = todos.filter(([, it]) => (it.nivel || 0) <= alcance && (it.nivel || 0) >= Math.floor(base * 0.6))
  if (!pool.length) pool = todos.sort((a, b) => (b[1].nivel || 0) - (a[1].nivel || 0)).slice(0, 10)
  for (let i = 0; i < r.itens && pool.length; i++) {
    const idx = Math.floor(Math.random() * pool.length)
    const [k, it] = pool.splice(idx, 1)[0]
    j.inventario[k] = (j.inventario[k] || 0) + 1
    ganhos.push(`${it.emoji} ${it.nome}`)
  }
  if (r.supremas > 0) {
    for (const k of ['pocao_vida_suprema', 'pocao_mana_suprema']) {
      if (!ITENS[k]) continue
      j.inventario[k] = (j.inventario[k] || 0) + r.supremas
      ganhos.push(`${ITENS[k].emoji} ${ITENS[k].nome} x${r.supremas}`)
    }
  }
  return ganhos
}

// ===== explorar =====
async function explorar(j, d, m) {
  j.inventario ??= {}
  j.equip ??= { arma: null, armadura: null }
  const meu = squadDoJogador(j.id)
  let fichas = [j]
  if (meu && meu.s.membros.length > 1) {
    if (meu.s.lider !== j.id) {
      return '⚠️ Você está em um squad. Só o líder inicia a masmorra (ou saia do squad com *!squad sair* para ir sozinho).'
    }
    fichas = meu.s.membros.map((x) => buscarJogador(x)).filter(Boolean)
  }

  const problemas = []
  for (const f of fichas) {
    f.inventario ??= {}
    f.equip ??= { arma: null, armadura: null }
    const falta = (f.ultimaMasmorra || 0) + ESPERA_MS - Date.now()
    if (!TESTE && falta > 0) problemas.push(`*${f.nome}*: exausto (${tempo(falta)})`)
    if (f.hp < f.hpMax * 0.5) problemas.push(`*${f.nome}*: vida abaixo de 50% (use *!descansar*)`)
  }
  if (problemas.length) return `⚠️ Ainda não dá para entrar:\n${problemas.join('\n')}`

  const r = rankPorId(m.rank)
  const n = fichas.length
  const nivelRef = Math.round(fichas.reduce((a, f) => a + f.nivel, 0) / n)
  const L = Math.min(NIVEL_MAX, Math.max(1, Math.round(nivelRef * r.mult)))

  const equipe = fichas.map((f) => ({
    j: f,
    papel: papelDe(f.classe),
    eu: bonusSkill(f, { atk: f.ataque, def: f.defesa, agi: f.agilidade }),
  }))
  for (const f of fichas) f.ultimaMasmorra = Date.now()

  const nomes = [...MONS].sort(() => Math.random() - 0.5).slice(0, 4)
  const alvos = nomes.map(([nm, em], k) => criarMonstro(`${nm} ${m.tema}`, em, L, FATOR_SALA[k], 1, n, k))
  const [cn, ce] = sorteia(CHEFES)
  const chefe = criarMonstro(`${cn} ${m.tema}`, ce, L, CHEFE_F, CHEFE_HP, n, 5)
  chefe.chefe = true
  alvos.push(chefe)
  const ef = efeitoMods(m.mods)
  for (const a of alvos) { a.hp = Math.round(a.hp * ef.hp); a.atk = Math.round(a.atk * ef.atk); a.def = Math.round(a.def * ef.def) }

  let rel = `🌀 *${m.nome.toUpperCase()}*\n${r.emoji} ${r.nome} | monstros nível ~${L}\n${LINHA}\n`
  const etapasRelatorio = []
  let venceu = true
  for (let i = 0; i < alvos.length; i++) {
    const mon = alvos[i]
    const res = lutarEquipe(equipe, mon, ef.maxRod)
    const titulo = mon.chefe ? '👑 *CHEFE:*' : `🚪 Sala ${i + 1}:`
    const hpAntesVeneno = equipe.map(e=>e.j.hp)
    if (ef.veneno > 0 && res.ok) { for (const e of equipe) { if (e.j.hp > 0) e.j.hp = Math.max(1, e.j.hp - Math.round(e.j.hpMax * ef.veneno)) } }
    equipe.forEach((e,k)=>{
      res.medidor.somar(e,'recebido',
        hpAntesVeneno[k]-e.j.hp)
    })
    rel += `${titulo} ${mon.emoji} ${mon.nome} ${res.ok ? '✅' : '❌'} (${res.rodadas} rodadas)\n`
    etapasRelatorio.push(fecharEstagio(res,mon.nome,mon.chefe))
    if (!res.ok) {
      venceu = false
      break
    }
  }
  rel += `${LINHA}\n`

  if (venceu) {
    rel += `🏆 *MASMORRA CONQUISTADA!*\n`
    for (const e of equipe) {
      const f = e.j
      if (f.hp <= 0) f.hp = Math.max(1, Math.floor(f.hpMax * 0.3))
      const xp = Math.round(0.6 * xpParaProximoNivel(f.nivel) * r.rec * ef.rec * multXp(f))
      const ouro = Math.round(18 * Math.pow(f.nivel, 1.8) * r.rec * ef.rec)
      f.xp += xp
      f.ouro += ouro
      const antes = f.nivel
      const subiu = subirNiveis(f)
      const ganhos = sortearLoot(f, r)
      const frag = fragPorRank(r.id, ef.rec)
      f.fragMasmorra = (f.fragMasmorra || 0) + frag
      ganhos.push(`🧩 Fragmentos x${frag}`)
      const tt = atualizarPlacar(d, f, r.id)
      if (tt) ganhos.push(`🏅 Novo título: ${tt}`)
      rel += `\n👤 *${f.nome}*\n✨ +${xp} XP | 💰 +${ouro} ouro\n`
      rel += ganhos.length ? `🎁 ${ganhos.join(', ')}\n` : '🎁 Sem itens novos\n'
      if (subiu > 0) {
        rel += `🌟 LEVEL UP! Nível ${antes} ➜ ${f.nivel} (+${subiu * NIVEL.pontosPorNivel} pontos)\n`
      }
      rel += `❤️ Vida: ${f.hp}/${f.hpMax}\n`
    }
    d.atual = null
    gravar(d)
    await avisar(`🏆 A *${m.nome}* foi conquistada por *${j.nome}*${n > 1 ? ` e seu squad` : ''} e desapareceu!`)
  } else {
    rel += `💀 *A MASMORRA VENCEU!*\n`
    for (const e of equipe) {
      const f = e.j
      const perda = Math.floor(f.ouro * 0.1)
      f.ouro -= perda
      f.hp = Math.max(1, Math.floor(f.hpMax * 0.3))
      rel += `👤 *${f.nome}*: perdeu ${perda} ouro | ❤️ ${f.hp}/${f.hpMax}\n`
    }
    rel += `\nA masmorra continua aberta para outros (${tempo(m.expira - Date.now())}).`
  }
  rel += `\n${LINHA}\n⏳ Nova tentativa em ${tempo(ESPERA_MS)}`
  await salvar()
  if (equipe.length > 1) {
    try {
      rel += "\n" + relatorioFinal(etapasRelatorio)
    } catch(e) {
      console.log('[relatorio] erro:',e.message)
    }
  }
  return rel
}

export async function cmdMasmorra({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  const { d, eventos } = atualizar()
  let extra = ''
  for (const t of eventos) {
    const mandou = await avisar(t)
    if (!mandou) extra += t + '\n\n'
  }
  const m = d.atual
  if (!m) {
    return `${extra}🌀 Nenhuma masmorra aberta agora.\n⏳ A próxima aparece em ${tempo(d.proximaEm - Date.now())}.`
  }
  const acao = semAcento((args || [])[0])
  if (acao !== 'entrar') return extra + textoStatus(m)
  return await explorar(j, d, m)
}

export async function cmdMasmorraAgora({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const alvo = semAcento((args || [])[0])
  const rank = RANKS.find((r) => r.id === alvo) || null
  const d = ler()
  d.atual = gerarMasmorra(rank)
  d.proximaEm = Date.now() + INTERVALO_MS
  gravar(d)
  const texto = textoAnuncio(d.atual)
  if (await avisar(texto)) return '✅ Masmorra criada e anunciada nos grupos.'
  return texto
}
