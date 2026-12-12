import { gravarJSON } from './gravar_seguro.js'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO, NIVEL, xpParaProximoNivel } from './config.js'
import { ITENS } from './loja.js'

const L = '——————————————'
const MIN = 60000
const HORA = 3600000
const FUSO = 'America/Sao_Paulo'
const ARQ = fileURLToPath(new URL('./estado_mundo.json', import.meta.url))
const rnd = (a, b) => Math.floor(a + Math.random() * (b - a + 1))
const dia = () => new Date().toLocaleDateString('sv-SE', { timeZone: FUSO })
const tempo = (ms) => {
  const m = Math.max(1, Math.ceil(ms / MIN))
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}min` : `${m}min`
}
const semPersonagem = `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`

Object.assign(ITENS, {
  minerio_ferro:    { nome: 'Minério de Ferro',    emoji: '⛓️', tipo: 'material', preco: 30,  nivel: 1 },
  minerio_prata:    { nome: 'Minério de Prata',    emoji: '🥈', tipo: 'material', preco: 90,  nivel: 1 },
  ouro_bruto:       { nome: 'Ouro Bruto',          emoji: '🥇', tipo: 'material', preco: 250, nivel: 1 },
  cristal_bruto:    { nome: 'Cristal Bruto',       emoji: '🔹', tipo: 'material', preco: 500, nivel: 1 },
  peixe_comum:      { nome: 'Peixe',               emoji: '🐟', tipo: 'material', preco: 25,  nivel: 1 },
  peixe_dourado:    { nome: 'Peixe Dourado',       emoji: '🐠', tipo: 'material', preco: 150, nivel: 1 },
  perola_negra:     { nome: 'Pérola Negra',        emoji: '🦪', tipo: 'material', preco: 700, nivel: 1 },
  bota_velha:       { nome: 'Bota Velha',          emoji: '👢', tipo: 'material', preco: 6,   nivel: 1 },
  erva_medicinal:   { nome: 'Erva Medicinal',      emoji: '🌱', tipo: 'material', preco: 35,  nivel: 1 },
  cogumelo_sombrio: { nome: 'Cogumelo Sombrio',    emoji: '🍄', tipo: 'material', preco: 90,  nivel: 1 },
  flor_lunar:       { nome: 'Flor Lunar',          emoji: '🌸', tipo: 'material', preco: 180, nivel: 1 },
  raiz_ancestral:   { nome: 'Raiz Ancestral',      emoji: '🪵', tipo: 'material', preco: 400, nivel: 1 },
  fragmento_lua:    { nome: 'Fragmento da Lua Rubra', emoji: '🌕', tipo: 'material', preco: 600, nivel: 1 },
})

let E = { evento: null, proxEvento: 0, procurado: null, proxProcurado: 0 }
try { E = { ...E, ...JSON.parse(fs.readFileSync(ARQ, 'utf8')) } } catch {}
if (!E.proxEvento) E.proxEvento = Date.now() + 10 * MIN
if (!E.proxProcurado) E.proxProcurado = Date.now() + 20 * MIN
const gravar = () => { try { gravarJSON(ARQ, E) } catch {} }

function subir(j) {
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

function darItem(j, k, q = 1) {
  if (!ITENS[k]) return ''
  j.inventario ??= {}
  j.inventario[k] = (j.inventario[k] || 0) + q
  return `${ITENS[k].emoji} ${ITENS[k].nome}${q > 1 ? ` x${q}` : ''}`
}

// ===== EVENTOS GLOBAIS E PROCURADO =====
const EVENTOS = [
  { chave: 'lua', nome: 'Lua de Sangue', emoji: '🌕', dur: 60 * MIN, desc: 'XP e ouro das caçadas em DOBRO, e chance de Fragmento da Lua Rubra!' },
  { chave: 'estrelas', nome: 'Chuva de Estrelas', emoji: '🌠', dur: 30 * MIN, desc: 'Cada vitória na caçada tem chance de derrubar uma Estrela Caída!' },
  { chave: 'ouro', nome: 'Febre do Ouro', emoji: '💰', dur: 45 * MIN, desc: 'O ouro das caçadas vale TRIPLO!' },
]
const ALVOS = [
  ['Lobo das Trevas', '🐺'], ['Espectro', '👻'], ['Golem de Obsidiana', '🗿'], ['Demônio Menor', '👹'],
  ['Goblin Ladrão', '👺'], ['Aranha Venenosa', '🕷️'], ['Zumbi Podre', '🧟'], ['Orc Saqueador', '🐗'],
  ['Minotauro Cego', '🐂'], ['Bruxa do Pântano', '🧙'],
]

export function verificarMundo() {
  const t = Date.now()
  const msgs = []
  if (E.evento && t >= E.evento.fim) {
    msgs.push(`${E.evento.emoji} *${E.evento.nome}* terminou.`)
    E.evento = null
  }
  if (!E.evento && t >= E.proxEvento) {
    const e = EVENTOS[rnd(0, EVENTOS.length - 1)]
    E.evento = { chave: e.chave, nome: e.nome, emoji: e.emoji, fim: t + e.dur }
    E.proxEvento = E.evento.fim + rnd(3 * HORA, 6 * HORA)
    msgs.push(`${e.emoji} *${e.nome.toUpperCase()}!*\n${L}\n${e.desc}\n⏳ Dura ${Math.round(e.dur / MIN)} min. Corre pra *!cacar*!`)
  }
  if (E.procurado && t >= E.procurado.fim) {
    msgs.push(`🎯 O procurado *${E.procurado.nome}* escapou... ninguém o derrotou a tempo.`)
    E.procurado = null
  }
  if (!E.procurado && t >= E.proxProcurado) {
    const [nome, emoji] = ALVOS[rnd(0, ALVOS.length - 1)]
    const recompensa = rnd(800, 2000)
    E.procurado = { nome, emoji, recompensa, fim: t + 2 * HORA }
    E.proxProcurado = E.procurado.fim + rnd(2 * HORA, 5 * HORA)
    msgs.push(`🎯 *PROCURADO!*\n${L}\n${emoji} *${nome}*\n💰 Recompensa: ${recompensa} ouro + 🟦 Gema Safira\n⏳ 2 horas. Quem derrotar primeiro na *!cacar* leva tudo!`)
  }
  if (msgs.length) gravar()
  return msgs
}

// ===== MISSÕES DIÁRIAS =====
function missoes(j) {
  const hoje = dia()
  if (!j.missoes || j.missoes.dia !== hoje) j.missoes = { dia: hoje, prog: { kills: 0, trab: 0, ouro: 0 }, ok: [] }
  return j.missoes
}
const metasDe = (j) => [
  { k: 'kills', nome: '⚔️ Vença caçadas', meta: 8 },
  { k: 'trab', nome: '⛏️ Faça trabalhos (!minerar, !pescar, !colher)', meta: 5 },
  { k: 'ouro', nome: '💰 Ganhe ouro caçando', meta: 400 + (j.nivel || 1) * 30 },
]

export async function cmdMissoes({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem
  const m = missoes(j)
  const metas = metasDe(j)
  if ((args[0] || '').toLowerCase() === 'coletar') {
    const novas = metas.filter((x) => m.prog[x.k] >= x.meta && !m.ok.includes(x.k))
    if (!novas.length) return '⚠️ Nenhuma missão pronta pra coletar agora. Veja o progresso em *!desafios*'
    let xp = 0
    let ouro = 0
    for (const x of novas) { xp += 100 + j.nivel * 10; ouro += 150 + j.nivel * 15; m.ok.push(x.k) }
    j.xp += xp
    j.ouro = (j.ouro || 0) + ouro
    let extra = ''
    if (m.ok.length === metas.length) {
      const a = darItem(j, 'gema_safira', 1)
      const b = Math.random() < 0.3 ? darItem(j, 'diamante_negro', 1) : ''
      extra = `\n🎁 *Bônus por completar todas:* ${[a, b].filter(Boolean).join(', ')}`
    }
    const s = subir(j)
    await salvar()
    return `✅ *MISSÕES COLETADAS!*\n${L}\n✨ +${xp} XP | 💰 +${ouro} ouro${extra}${s ? `\n🌟 LEVEL UP! Nível ${j.nivel}` : ''}`
  }
  const linhas = metas.map((x) => {
    const p = Math.min(m.prog[x.k], x.meta)
    const st = m.ok.includes(x.k) ? '🏁 coletada' : p >= x.meta ? '✅ pronta!' : '🔸 em andamento'
    return `${x.nome}\n   ${p}/${x.meta} ${st}`
  }).join('\n\n')
  await salvar()
  return `📜 *DESAFIOS DO DIA*\n${L}\n${linhas}\n${L}\nPronta? Use *!desafios coletar*\nRenovam à meia-noite (Brasília).`
}

// ===== TRABALHOS =====
// loot: [item, qtd mínima, qtd máxima, chance]
const TRABALHOS = {
  minerar: {
    emoji: '⛏️', nome: 'MINERAÇÃO', cd: 8 * MIN, risco: 0.08, riscoMsg: '💥 Desabamento na mina!',
    loot: [['minerio_ferro', 2, 5, 1], ['minerio_prata', 1, 3, 0.45], ['ouro_bruto', 1, 2, 0.18], ['cristal_bruto', 1, 1, 0.05], ['gema_rubi', 1, 1, 0.03]],
  },
  pescar: {
    emoji: '🎣', nome: 'PESCARIA', cd: 6 * MIN, risco: 0.05, riscoMsg: '🌊 Uma onda te derrubou na água!',
    loot: [['peixe_comum', 2, 4, 1], ['peixe_dourado', 1, 2, 0.3], ['perola_negra', 1, 1, 0.05], ['bota_velha', 1, 1, 0.15], ['gema_safira', 1, 1, 0.02]],
  },
  colher: {
    emoji: '🌿', nome: 'COLHEITA', cd: 8 * MIN, risco: 0.06, riscoMsg: '🐍 Uma cobra te mordeu no mato!',
    loot: [['erva_medicinal', 2, 5, 1], ['cogumelo_sombrio', 1, 3, 0.4], ['flor_lunar', 1, 2, 0.15], ['raiz_ancestral', 1, 1, 0.05]],
  },
}

async function trabalhar(tipo, id) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem
  const t = TRABALHOS[tipo]
  j.trab ??= {}
  const _fn = Math.min(5, (j.ferramentas || {})[tipo] || 0)
  const _cd = Math.round(t.cd * (1 - 0.1 * _fn))
  const falta = (j.trab[tipo] || 0) + _cd - Date.now()
  if (falta > 0) return `⏳ ${t.emoji} Espere *${tempo(falta)}* pra fazer isso de novo.`
  if ((j.hp || 0) <= 0) return '🩸 Você está sem vida! Use *!descansar*.'
  j.trab[tipo] = Date.now()
  const mult = 1 + Math.floor((j.nivel || 1) / 10)
  const ganhos = []
  for (const [k, a, b, ch] of t.loot) {
    if (Math.random() < Math.min(1, ch * (1 + 0.1 * _fn))) { const g = darItem(j, k, Math.max(1, Math.round(rnd(a, b) * mult * (1 + 0.2 * _fn)))); if (g) ganhos.push(g) }
  }
  const ouro = rnd(5, 15) + (j.nivel || 1) * 2
  const xp = 10 + (j.nivel || 1) * 2
  j.ouro = (j.ouro || 0) + ouro
  j.xp += xp
  let aviso = ''
  if (Math.random() < t.risco * (1 - 0.15 * _fn)) {
    const perda = Math.max(1, Math.floor(j.hpMax * 0.1))
    j.hp = Math.max(1, j.hp - perda)
    aviso = `\n${t.riscoMsg} Você perdeu ${perda} de vida (${j.hp}/${j.hpMax})`
  }
  missoes(j).prog.trab += 1
  const s = subir(j)
  await salvar()
  return `${t.emoji} *${t.nome}*\n${L}\n🎁 ${ganhos.join(', ')}\n💰 +${ouro} ouro | ✨ +${xp} XP${aviso}${s ? `\n🌟 LEVEL UP! Nível ${j.nivel}` : ''}\n${L}\n⏳ Próxima em ${Math.round(_cd / MIN)} min`
}

export const cmdMinerar = async ({ id }) => trabalhar('minerar', id)
export const cmdPescar = async ({ id }) => trabalhar('pescar', id)
export const cmdColher = async ({ id }) => trabalhar('colher', id)

export async function cmdMundo({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem
  const pre = verificarMundo().join('\n\n')
  const t = Date.now()
  const ev = E.evento ? `${E.evento.emoji} *${E.evento.nome}* ativo! Faltam ${tempo(E.evento.fim - t)}` : '🌑 Nenhum evento ativo agora.'
  const pr = E.procurado
    ? `🎯 *Procurado:* ${E.procurado.emoji} ${E.procurado.nome}\n   💰 ${E.procurado.recompensa} ouro + 🟦 Gema Safira\n   ⏳ ${tempo(E.procurado.fim - t)}`
    : '🎯 Nenhum procurado agora.'
  return `${pre ? pre + '\n\n' : ''}🌍 *MUNDO DAS SOMBRAS*\n${L}\n${ev}\n\n${pr}`
}

// chamada pela caçada a cada vitória (batalha.js)
export function vitoriaHook(j, mon) {
  try {
    let txt = ''
    const m = missoes(j)
    m.prog.kills += 1
    m.prog.ouro += mon.ouro || 0
    const t = Date.now()
    const ev = E.evento && t < E.evento.fim ? E.evento : null
    let xpB = 0
    let ouroB = 0
    if (ev && ev.chave === 'lua') {
      xpB = mon.xp || 0
      ouroB = mon.ouro || 0
      if (Math.random() < 0.12) { const g = darItem(j, 'fragmento_lua', 1); if (g) txt += `🎁 *Lua de Sangue:* ${g}\n` }
    }
    if (ev && ev.chave === 'ouro') ouroB = (mon.ouro || 0) * 2
    if (ev && ev.chave === 'estrelas' && Math.random() < 0.04) {
      const g = darItem(j, 'estrela_caida', 1)
      if (g) txt += `🌠 *CHUVA DE ESTRELAS!* Caiu ${g}!\n`
    }
    if (ev && (xpB || ouroB)) txt += `${ev.emoji} *${ev.nome}:* +${xpB} XP | 💰 +${ouroB} ouro\n`
    if (E.procurado && t < E.procurado.fim && mon.nome === E.procurado.nome) {
      ouroB += E.procurado.recompensa
      const g = darItem(j, 'gema_safira', 1)
      txt += `🎯 *PROCURADO CAPTURADO!* +${E.procurado.recompensa} ouro${g ? ` + ${g}` : ''}\n`
      E.procurado = null
      gravar()
    }
    j.xp += xpB
    j.ouro = (j.ouro || 0) + ouroB
    if (subir(j) > 0) txt += `🌟 *LEVEL UP!* Nível ${j.nivel}\n`
    return txt
  } catch {
    return ''
  }
}
