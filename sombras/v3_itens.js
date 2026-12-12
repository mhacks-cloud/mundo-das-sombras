// MDS ITENS - !itens (admin): catalogo completo no PV, buscar, se dar itens + itens novos no jogo
import { buscarJogador, salvar } from './banco.js'
import { ehAdmin } from './admin.js'
import { ITENS } from './loja.js'

const L = '━━━━━━━━━━━━━━━━'

// ---------- ITENS NOVOS (mexa so nos numeros) ----------
const NOVOS = {
  // consumiveis (vendidos na loja)
  elixir_vital:   { nome: 'Elixir Vital',    emoji: '🍷', tipo: 'consumivel', efeito: 'hp', valor: 1500, preco: 4000, nivel: 30 },
  elixir_arcano:  { nome: 'Elixir Arcano',   emoji: '🔮', tipo: 'consumivel', efeito: 'mp', valor: 1000, preco: 3500, nivel: 30 },
  tonico_heroi:   { nome: 'Tônico do Herói', emoji: '🏆', tipo: 'consumivel', efeito: 'hp', valor: 3000, preco: 9000, nivel: 40 },
  tonico_mistico: { nome: 'Tônico Místico',  emoji: '✨', tipo: 'consumivel', efeito: 'mp', valor: 2000, preco: 8000, nivel: 40 },
  // conjunto divino (exclusivo: so o admin entrega, nao aparece na loja)
  lamina_divina:    { nome: 'Lâmina Divina',      emoji: '🗡️', tipo: 'arma',     bonus: 500,  preco: 1000000, nivel: 1, exclusivo: true },
  couraca_divina:   { nome: 'Couraça Divina',     emoji: '🛡️', tipo: 'armadura', bonus: 400,  preco: 1000000, nivel: 1, exclusivo: true },
  elmo_divino:      { nome: 'Elmo Divino',        emoji: '👑', tipo: 'elmo',     bonus: 300,  preco: 1000000, nivel: 1, exclusivo: true },
  colar_divino:     { nome: 'Colar Divino',       emoji: '📿', tipo: 'colar',    bonus: 300,  preco: 1000000, nivel: 1, exclusivo: true },
  botas_divinas:    { nome: 'Botas Divinas',      emoji: '🥾', tipo: 'botas',    bonus: 3000, preco: 1000000, nivel: 1, exclusivo: true },
  anel_divino:      { nome: 'Anel Divino',        emoji: '💍', tipo: 'anel',     bonus: 150,  preco: 1000000, nivel: 1, exclusivo: true }
}
const chavesNovas = Object.keys(NOVOS)
for (const [k, v] of Object.entries(NOVOS)) if (!ITENS[k]) ITENS[k] = v

// ---------- categorias ----------
const ROT = { arma: 'Atq', armadura: 'Def', elmo: 'Def', colar: 'Atq', botas: 'Vida', anel: 'Agi' }
const CATS = {
  armas: ['⚔️ ARMAS', (i) => i.tipo === 'arma'],
  armaduras: ['🛡️ ARMADURAS', (i) => i.tipo === 'armadura'],
  elmos: ['🪖 ELMOS', (i) => i.tipo === 'elmo'],
  colares: ['📿 COLARES', (i) => i.tipo === 'colar'],
  botas: ['🥾 BOTAS', (i) => i.tipo === 'botas'],
  aneis: ['💍 ANÉIS', (i) => i.tipo === 'anel'],
  consumiveis: ['🧪 CONSUMÍVEIS', (i) => i.tipo === 'consumivel'],
  materiais: ['🪨 MATERIAIS', (i) => i.tipo === 'material'],
  especiais: ['🎫 ESPECIAIS', (i) => !ROT[i.tipo] && i.tipo !== 'consumivel' && i.tipo !== 'material']
}
const sa = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const EQUIP = (t) => !!ROT[t]

function linha([k, it]) {
  let s = `${it.emoji || '•'} ${it.nome} — *${k}*`
  const d = []
  if (ROT[it.tipo]) d.push(`+${it.bonus || 0} ${ROT[it.tipo]}`)
  else if (it.efeito) d.push(`${it.efeito === 'hp' ? '❤️' : '🔵'} +${it.valor}`)
  if (it.int) d.push(`+${it.int} INT`)
  if (it.nivel > 1) d.push(`nv ${it.nivel}`)
  if (it.classe) d.push(it.classe)
  if (it.exclusivo) d.push('exclusivo')
  return d.length ? s + '\n     ' + d.join(' • ') : s
}

function paginar(titulo, linhas, max = 3000) {
  const out = []; let atual = ''
  for (const l of linhas) {
    if ((atual + l).length > max) { out.push(atual); atual = '' }
    atual += l + '\n'
  }
  if (atual) out.push(atual)
  return out.map((t, i) => `${titulo}${out.length > 1 ? ` (${i + 1}/${out.length})` : ''}\n${L}\n${t.trim()}`)
}

async function enviar(id, textos) {
  const sock = globalThis.__berkasSock
  if (!sock) return null
  const jid = id + '@s.whatsapp.net'
  for (const t of textos) { await sock.sendMessage(jid, { text: t }); await new Promise((r) => setTimeout(r, 700)) }
  return textos.length
}

function resumo() {
  const todos = Object.entries(ITENS)
  const l = Object.entries(CATS).map(([c, [t, f]]) => `${t}: *${todos.filter(([, i]) => f(i)).length}* → *!itens ${c}*`)
  return `📦 *CATÁLOGO DE ITENS* (${todos.length} no jogo)\n${L}\n${l.join('\n')}\n${L}\n` +
    `🆕 *!itens novos* — itens adicionados por este pacote (${chavesNovas.length})\n` +
    '📜 *!itens todos* — lista tudo (muitas mensagens)\n' +
    '🔎 *!itens buscar texto*\n' +
    '🎁 *!itens dar id [qtd]* — dá o item pra você\n' +
    '👥 Para outro jogador: *!dar Nome item id*'
}

export async function cmdItens({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const a = (args || []).map(String)
  const sub = sa(a[0] || '')
  const resp = async (textos, ack) => {
    const n = await enviar(id, textos)
    if (n === null) return textos.slice(0, 1).join('') + '\n\n⚠️ Não consegui abrir o PV agora; mostrei só a 1ª parte.'
    return `📩 Mandei ${n} mensagem(ns) no seu PV.${ack ? ' ' + ack : ''}`
  }
  if (!sub) return resp([resumo()])

  if (sub === 'dar') {
    const chave = sa(a[1] || '')
    if (!chave) return 'Use: *!itens dar id [qtd]*\nEx: !itens dar lamina_divina'
    if (!Object.hasOwn(ITENS, chave)) return '⚠️ Item não existe. Procure com *!itens buscar texto*.'
    const j = buscarJogador(id)
    if (!j) return '⚠️ Você precisa de personagem para receber itens.'
    const it = ITENS[chave]
    const q = a[2] === undefined ? 1 : /^\d{1,5}$/.test(a[2]) ? Number(a[2]) : 0
    if (q < 1) return '⚠️ Quantidade inválida.'
    const n = EQUIP(it.tipo) ? 1 : q
    j.inventario ??= {}
    j.inventario[chave] = (j.inventario[chave] || 0) + n
    await salvar()
    return `🎁 Você recebeu ${it.emoji || ''} ${it.nome}${n > 1 ? ' x' + n : ''}.${EQUIP(it.tipo) ? '\nEquipe com: *!equipar ' + chave + '*' : ''}`
  }

  if (sub === 'buscar' || sub === 'busca') {
    const q = sa(a.slice(1).join(' ')).trim()
    if (q.length < 2) return 'Use: *!itens buscar texto*'
    const r = Object.entries(ITENS).filter(([k, i]) => sa(k + ' ' + i.nome).includes(q))
    if (!r.length) return `🔎 Nada encontrado para "${q}".`
    return resp(paginar(`🔎 *"${q}"* — ${r.length} item(ns)`, r.map(linha)))
  }

  if (sub === 'novos' || sub === 'novo') {
    return resp(paginar('🆕 *ITENS NOVOS*', chavesNovas.map((k) => linha([k, ITENS[k]]))))
  }

  if (sub === 'todos' || sub === 'tudo') {
    const textos = [resumo()]
    for (const [c, [t, f]] of Object.entries(CATS)) {
      const r = Object.entries(ITENS).filter(([, i]) => f(i)).sort((x, y) => (x[1].nivel || 0) - (y[1].nivel || 0) || (x[1].bonus || 0) - (y[1].bonus || 0))
      if (r.length) textos.push(...paginar(`${t} (${r.length})`, r.map(linha)))
    }
    return resp(textos)
  }

  const cat = Object.keys(CATS).find((c) => sa(c).startsWith(sub) && sub.length >= 3)
  if (!cat) return '⚠️ Categoria não encontrada.\n\n' + resumo()
  const [t, f] = CATS[cat]
  const r = Object.entries(ITENS).filter(([, i]) => f(i)).sort((x, y) => (x[1].nivel || 0) - (y[1].nivel || 0) || (x[1].bonus || 0) - (y[1].bonus || 0))
  return resp(paginar(`${t} (${r.length})`, r.map(linha)))
}

// !dar Nome id [qtd]  (atalho: sem escrever a palavra "item"; funciona no PV)
const TIPOS = ['ouro', 'xp', 'pontos', 'nivel', 'item']
function reescreverDar(args) {
  const a = (args || []).map(String)
  if (a.length < 2 || a.some((x, i) => i > 0 && TIPOS.includes(sa(x)))) return a
  for (let i = 1; i < a.length; i++) {
    let resto = a.slice(i), qtd = []
    if (resto.length > 1 && /^\d{1,4}$/.test(resto[resto.length - 1])) qtd = [resto.pop()]
    const direto = sa(resto[0])
    const chave = resto.length === 1 && Object.hasOwn(ITENS, direto) ? direto
      : Object.hasOwn(ITENS, sa(resto.join('_'))) ? sa(resto.join('_')) : null
    if (chave) return [...a.slice(0, i), 'item', chave, ...qtd]
  }
  return a
}

export function instalarItens(COMANDOS) {
  COMANDOS['!itens'] = cmdItens
  const dar = COMANDOS['!dar']
  if (dar && !dar.__itens) {
    const novo = async (ctx) => dar({ ...ctx, args: ehAdmin(ctx.id) ? reescreverDar(ctx.args) : ctx.args })
    novo.__itens = true
    COMANDOS['!dar'] = novo
  }
}
