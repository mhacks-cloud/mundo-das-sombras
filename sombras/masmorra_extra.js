// EXTRAS DA MASMORRA: modificadores, placar/títulos e fragmentos
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { ehAdmin } from './admin.js'

const RAIZ = fileURLToPath(new URL('../', import.meta.url))
const ARQ = path.join(RAIZ, 'dados', 'masmorra.json')
const L = '━━━━━━━━━━━━━━'
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// ===== MODIFICADORES (rec = multiplicador de recompensa) =====
const MODS = [
  { id: 'veneno', nome: 'Névoa Venenosa', emoji: '☠️', desc: 'cada sala vencida tira 6% da vida de todos', veneno: 0.06, rec: 1.25 },
  { id: 'furia', nome: 'Fúria Ancestral', emoji: '🔥', desc: 'monstros com +30% de ataque', atk: 1.3, rec: 1.25 },
  { id: 'couraca', nome: 'Couraça Maldita', emoji: '🛡️', desc: 'monstros com +30% de defesa e +15% de vida', def: 1.3, hp: 1.15, rec: 1.25 },
  { id: 'pressa', nome: 'Tempo Contado', emoji: '⏳', desc: 'cada luta dura no máximo 15 rodadas', maxRod: 15, rec: 1.3 },
  { id: 'tesouro', nome: 'Câmara do Tesouro', emoji: '💰', desc: 'recompensas +50%', rec: 1.5 },
  { id: 'gigantes', nome: 'Gigantes', emoji: '🗿', desc: 'monstros com +50% de vida', hp: 1.5, rec: 1.3 },
]

export function sortearMods(rankId) {
  const qtd = rankId === 'lendaria' || rankId === 'mitica' ? 2 : 1
  const emb = [...MODS].sort(() => Math.random() - 0.5)
  return emb.slice(0, qtd).map((m) => m.id)
}

export function efeitoMods(ids) {
  const e = { hp: 1, atk: 1, def: 1, rec: 1, veneno: 0, maxRod: 30 }
  for (const id of ids || []) {
    const m = MODS.find((x) => x.id === id)
    if (!m) continue
    e.hp *= m.hp || 1
    e.atk *= m.atk || 1
    e.def *= m.def || 1
    e.rec *= m.rec || 1
    e.veneno += m.veneno || 0
    if (m.maxRod) e.maxRod = Math.min(e.maxRod, m.maxRod)
  }
  return e
}

export function textoMods(m) {
  const linhas = ((m && m.mods) || [])
    .map((id) => MODS.find((x) => x.id === id))
    .filter(Boolean)
    .map((x) => x.emoji + ' *' + x.nome + '*: ' + x.desc)
  if (!linhas.length) return ''
  return '\n\n🎲 *Modificadores:*\n' + linhas.join('\n') + '\n(Mais difícil, mas paga mais.)'
}

// ===== PLACAR E TÍTULOS =====
const TITULOS = [
  [1, 'Explorador de Masmorras'],
  [5, 'Caçador de Masmorras'],
  [15, 'Conquistador'],
  [30, 'Senhor das Masmorras'],
  [60, 'Lenda das Masmorras'],
]

export function tituloDe(v) {
  let t = null
  for (const [n, nome] of TITULOS) if (v >= n) t = nome
  return t
}

// chamado quando um jogador conquista; devolve o título novo (ou null)
export function atualizarPlacar(d, f, rankId) {
  d.placar ??= {}
  const p = (d.placar[f.id] ??= { nome: f.nome, vitorias: 0, miticas: 0 })
  const antes = tituloDe(p.vitorias)
  p.nome = f.nome
  p.vitorias += 1
  if (rankId === 'mitica') p.miticas = (p.miticas || 0) + 1
  const depois = tituloDe(p.vitorias)
  return depois !== antes ? depois : null
}

function lerPlacar() {
  try {
    const l = JSON.parse(fs.readFileSync(ARQ, 'utf8'))
    return (l && l.placar) || {}
  } catch (e) {
    return {}
  }
}

export async function cmdMasmorraRank({ id }) {
  const pl = lerPlacar()
  const lista = Object.entries(pl)
    .map(([pid, p]) => ({ pid, ...p }))
    .sort((a, b) => b.vitorias - a.vitorias || (b.miticas || 0) - (a.miticas || 0))
  if (!lista.length) return '🏆 Ninguém conquistou uma masmorra ainda. Seja o primeiro!'
  const medalhas = ['🥇', '🥈', '🥉']
  const linhas = lista.slice(0, 10).map((p, i) => {
    const pos = medalhas[i] || (i + 1) + '.'
    const mit = p.miticas ? ' | 💀 ' + p.miticas + ' míticas' : ''
    return pos + ' *' + p.nome + '* | ' + p.vitorias + ' vitórias' + mit + '\n   🏅 ' + tituloDe(p.vitorias)
  })
  const idx = lista.findIndex((p) => String(p.pid) === String(id))
  let eu = ''
  if (idx > 9) eu = '\nSua posição: ' + (idx + 1) + 'º (' + lista[idx].vitorias + ' vitórias)'
  else if (idx === -1) eu = '\nVocê ainda não conquistou nenhuma masmorra.'
  return '🏆 *CONQUISTADORES DE MASMORRAS*\n' + L + '\n' + linhas.join('\n') + '\n' + L + eu
}

// ===== FRAGMENTOS E LOJA =====
// [chave, nome, emoji, tipo, bonus, nivel, custo em fragmentos]  (números são palpites)
const LOJA = [
  ['frag_elmo', 'Elmo do Explorador', '🪖', 'elmo', 55, 30, 25],
  ['frag_colar', 'Colar das Mil Masmorras', '📿', 'colar', 55, 30, 25],
  ['frag_botas', 'Botas do Andarilho do Vazio', '🥾', 'botas', 500, 30, 25],
  ['frag_anel', 'Anel do Caçador de Relíquias', '💍', 'anel', 30, 30, 25],
  ['frag_arma', 'Relíquia da Masmorra Eterna', '🔱', 'arma', 110, 40, 60],
  ['frag_armadura', 'Veste do Conquistador', '🛡️', 'armadura', 80, 40, 60],
]
const ROTULO = { arma: 'ATQ', armadura: 'DEF', elmo: 'DEF', colar: 'ATQ', botas: 'HP', anel: 'AGI' }

for (const [k, nome, emoji, tipo, bonus, nivel, custo] of LOJA) {
  if (!ITENS[k]) ITENS[k] = { nome, emoji, tipo, bonus, preco: custo * 300, nivel, exclusivo: true }
}

export function fragPorRank(rankId, rec) {
  const base = { comum: 2, rara: 4, lendaria: 8, mitica: 15 }[rankId] || 2
  return Math.max(1, Math.round(base * rec))
}

export async function cmdFragmentos({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  j.inventario ??= {}
  j.equip ??= {}
  j.fragMasmorra ??= 0
  const a = args || []
  const acao = semAcento(a[0])

  if (acao === 'dar') {
    if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
    const q = Number(a[1])
    if (!Number.isInteger(q) || q < 1 || q > 100000) return 'Use: *!fragmentos dar 100*'
    j.fragMasmorra += q
    await salvar()
    return '✅ +' + q + ' fragmentos. Total: ' + j.fragMasmorra + ' 🧩'
  }

  const tem = (k) => (j.inventario[k] || 0) > 0 || Object.values(j.equip).includes(k)

  if (acao === 'comprar') {
    const n = Number(a[1])
    if (!Number.isInteger(n) || n < 1 || n > LOJA.length) return 'Use: *!fragmentos comprar N* (N é o número da lista em *!fragmentos*).'
    const [k, nome, , , , nivel, custo] = LOJA[n - 1]
    if (tem(k)) return '⚠️ Você já tem *' + nome + '*.'
    if (j.fragMasmorra < custo) return '⚠️ Faltam fragmentos: custa ' + custo + ' e você tem ' + j.fragMasmorra + ' 🧩'
    j.fragMasmorra -= custo
    j.inventario[k] = (j.inventario[k] || 0) + 1
    await salvar()
    return '✅ Comprou *' + nome + '* (Nv ' + nivel + ') por ' + custo + ' fragmentos.\nRestam ' + j.fragMasmorra + ' 🧩\nEquipe com *!equipar* (veja o nome em *!inventario*).'
  }

  const linhas = LOJA.map(([k, nome, emoji, tipo, bonus, nivel, custo], i) => {
    return (i + 1) + '. ' + emoji + ' *' + nome + '* (Nv ' + nivel + ') +' + bonus + ' ' + ROTULO[tipo] + ' | 🧩 ' + custo + (tem(k) ? ' ✅ já tem' : '')
  })
  return (
    '🧩 *FRAGMENTOS DE MASMORRA*\n' + L + '\n' +
    'Você tem: *' + j.fragMasmorra + '* 🧩\n' + L + '\n' +
    linhas.join('\n') + '\n' + L + '\n' +
    'Comprar: *!fragmentos comprar N*\nOs fragmentos caem ao conquistar masmorras (rank maior, mais fragmentos).'
  )
}
