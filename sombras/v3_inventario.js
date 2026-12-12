// MDS - INVENTÁRIO PROFISSIONAL (!inventario)
// Só LEITURA: não altera o jogador nem a economia. Se algo der erro, cai no inventário antigo.
//   !inventario            resumo + equipado + mochila (página 1)
//   !inventario 2          próxima página
//   !inventario equip | consumiveis | materiais | especiais
//   !inventario nome       busca por nome ou id
import { buscarJogador } from './banco.js'
import { ITENS } from './loja.js'
import { raridadeDe, calcularPoder } from './poder.js'

const L = '━━━━━━━━━━━━━━━━━━'
const POR_PAGINA = 28
const fmt = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const sa = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

const RAR = {
  null: { ic: '⚪', ord: 0, nome: '' }, raro: { ic: '🔵', ord: 1, nome: 'Raro' }, epico: { ic: '🟣', ord: 2, nome: 'Épico' },
  lendario: { ic: '🟡', ord: 3, nome: 'Lendário' }, mitico: { ic: '🔴', ord: 4, nome: 'Mítico' }, divino: { ic: '🌟', ord: 5, nome: 'Divino' },
}
const STAT = { arma: 'Atq', colar: 'Atq', armadura: 'Def', elmo: 'Def', botas: 'Vida', anel: 'Agi' }
const SLOTS = [['arma', '⚔️', 'Arma'], ['armadura', '🛡️', 'Armadura'], ['elmo', '🪖', 'Elmo'], ['colar', '📿', 'Colar'], ['anel', '💍', 'Anel'], ['botas', '🥾', 'Botas']]
const ehEquip = (it) => it && STAT[it.tipo]
const rar = (it) => RAR[raridadeDe(it) ?? 'null'] || RAR.null
const limpaNome = (n) => String(n || '').replace(/\s*\[(raro|épico|epico|lendário|lendario|mítico|mitico|divino)\]\s*/gi, ' ').trim()

function bloqueio(j, it) {
  if (it.classe && j.classe !== it.classe && !(j.classe === 'necromante' && it.classe === 'mago')) return `⛔ ${it.classeNome || it.classe}`
  if ((it.nivel || 0) > (j.nivel || 1)) return `🔒 nv ${it.nivel}`
  return ''
}

function linhaEquipado(j, [slot, emoji, nome]) {
  const k = j.equip?.[slot]
  const it = k && ITENS[k]
  if (!it) return `${emoji} ${nome}: _vazio_`
  const r = rar(it)
  return `${emoji} ${nome}: ${r.ic} *${limpaNome(it.nome)}*${r.nome ? ` [${r.nome}]` : ''} — +${fmt(it.bonus)} ${STAT[slot]}${it.int ? ` +${it.int} INT` : ''}`
}

function linhaEquip(j, k, q) {
  const it = ITENS[k]
  const r = rar(it)
  const atual = j.equip?.[it.tipo] && ITENS[j.equip[it.tipo]]
  const melhor = atual ? (it.bonus || 0) > (atual.bonus || 0) : true
  const bl = bloqueio(j, it)
  const tags = [`+${fmt(it.bonus)} ${STAT[it.tipo]}${it.int ? ` +${it.int} INT` : ''}`, bl || (melhor ? '⬆️ melhor que o equipado' : '')].filter(Boolean).join(' • ')
  return `${r.ic} ${it.emoji} *${limpaNome(it.nome)}*${q > 1 ? ` x${q}` : ''}${r.nome ? ` [${r.nome}]` : ''}\n    ${tags}\n    ➜ !equipar ${k}`
}

function linhaConsumivel(k, q) {
  const it = ITENS[k]
  const ef = it.efeito === 'hp' ? `cura ${fmt(it.valor)} de vida` : (it.efeito === 'mp' || it.efeito === 'mana') ? `+${fmt(it.valor)} de mana` : 'uso especial'
  return `${it.emoji} *${it.nome}* x${fmt(q)} — ${ef}\n    ➜ !usar ${k}`
}

function montar(j, filtro) {
  const itens = Object.entries(j.inventario || {}).filter(([, q]) => typeof q === 'number' && q > 0)
  const grupos = { equip: [], cons: [], mat: [], esp: [] }
  for (const [k, q] of itens) {
    const it = ITENS[k]
    if (!it) grupos.esp.push([k, q])
    else if (it.tipo === 'consumivel') grupos.cons.push([k, q])
    else if (ehEquip(it)) grupos.equip.push([k, q])
    else if (it.tipo === 'material') grupos.mat.push([k, q])
    else grupos.esp.push([k, q])
  }
  grupos.equip.sort((a, b) => rar(ITENS[b[0]]).ord - rar(ITENS[a[0]]).ord || (ITENS[b[0]].bonus || 0) - (ITENS[a[0]].bonus || 0))
  grupos.cons.sort((a, b) => (ITENS[a[0]].nome).localeCompare(ITENS[b[0]].nome, 'pt-BR'))
  grupos.mat.sort((a, b) => (ITENS[a[0]].nome).localeCompare(ITENS[b[0]].nome, 'pt-BR'))
  return { itens, ...grupos }
}

export async function cmdInventarioPro({ id, args = [] }) {
  const j = buscarJogador(id)
  if (!j) return `⚠️ Você ainda não tem personagem. Crie com: *!criar SeuNome*`
  j.inventario ??= {}
  j.equip ??= {}
  const g = montar(j)
  const arg = sa(args.join(' '))
  const totalQtd = g.itens.reduce((s, [, q]) => s + q, 0)

  // cabeçalho
  const mont = j.v2?.mont?.ativa ? j.v2.mont : null
  const cab =
    `🎒 *INVENTÁRIO • ${String(j.nome).toUpperCase()}*\n${L}\n` +
    `💰 *${fmt(j.ouro)}* ouro   💥 FC *${fmt(calcularPoder(j))}*\n` +
    `📦 ${fmt(totalQtd)} itens • ${g.itens.length} tipos\n${L}\n`
  const equipado = `🛡️ *EQUIPADO*\n${SLOTS.map((s) => linhaEquipado(j, s)).join('\n')}\n` +
    (mont ? `🐎 Montaria: *${mont.ativa}* nv ${mont.lista?.[mont.ativa]?.nivel ?? 1}\n` : '') + `${L}\n`

  // filtros
  let secoes = []
  const sec = (titulo, arr, fn) => arr.length ? [`${titulo} (${arr.length})`, ...arr.map(([k, q]) => fn(k, q))] : []
  const matLinhas = () => {
    if (!g.mat.length) return []
    const ouroMat = g.mat.reduce((s, [k, q]) => s + (ITENS[k].exclusivo ? 0 : Math.floor((ITENS[k].preco || 0) * 0.5) * q), 0)
    const linhas = []
    for (let i = 0; i < g.mat.length; i += 2) {
      linhas.push(g.mat.slice(i, i + 2).map(([k, q]) => `${ITENS[k].emoji} ${ITENS[k].nome} x${fmt(q)}${ITENS[k].exclusivo ? '⭐' : ''}`).join('  •  '))
    }
    return [`💎 *MATERIAIS* (${g.mat.length})  ~${fmt(ouroMat)} ouro vendável` + (g.mat.some(([k]) => ITENS[k].exclusivo) ? '  (⭐ = raro, não é vendido junto)' : ''), ...linhas]
  }
  const espLinhas = () => g.esp.length
    ? [`🎫 *ESPECIAIS E COMPONENTES* (${g.esp.length})`, ...g.esp.map(([k, q]) => {
      const it = ITENS[k]; return it ? `${it.emoji} ${it.nome} x${fmt(q)}  (${k})` : `❓ ${k} x${fmt(q)}`
    })] : []
  const consLinhas = () => sec('🧪 *CONSUMÍVEIS*', g.cons, linhaConsumivel)
  const equipLinhas = () => sec('⚔️ *EQUIPAMENTOS NA MOCHILA*', g.equip, (k, q) => linhaEquip(j, k, q))

  let titulo = ''
  let pagina = 1
  if (!arg || /^\d+$/.test(arg)) {
    pagina = Math.max(1, Number(arg) || 1)
    secoes = [...consLinhas(), '', ...equipLinhas(), '', ...matLinhas(), '', ...espLinhas()]
  } else if (/^(equip|equipamento|equipamentos|armas|armaduras)$/.test(arg)) { titulo = 'Equipamentos'; secoes = equipLinhas() }
  else if (/^(cons|consumivel|consumiveis|pocoes|pocao)$/.test(arg)) { titulo = 'Consumíveis'; secoes = consLinhas() }
  else if (/^(mat|material|materiais)$/.test(arg)) { titulo = 'Materiais'; secoes = matLinhas() }
  else if (/^(esp|especiais|especial)$/.test(arg)) { titulo = 'Especiais'; secoes = espLinhas() }
  else {
    const achados = g.itens.filter(([k]) => sa(k).includes(arg.replace(/\s+/g, '_')) || sa(ITENS[k]?.nome).includes(arg))
    titulo = `Busca: ${arg}`
    if (!achados.length) return `${cab}🔎 Nada encontrado para *${arg}* na sua mochila.\n${L}\nTente *!inventario equip*, *consumiveis* ou *materiais*.`
    secoes = achados.map(([k, q]) => {
      const it = ITENS[k]
      if (!it) return `❓ ${k} x${q}`
      if (it.tipo === 'consumivel') return linhaConsumivel(k, q)
      if (ehEquip(it)) return linhaEquip(j, k, q)
      return `${it.emoji} ${it.nome} x${fmt(q)}  (${k})`
    })
  }

  const linhas = secoes.filter((x, i, a) => !(x === '' && (i === 0 || a[i - 1] === '' || i === a.length - 1)))
  if (!g.itens.length && !titulo) linhas.push('_Sua mochila está vazia. Use *!cacar* para encontrar itens!_')
  const paginas = Math.max(1, Math.ceil(linhas.length / POR_PAGINA))
  pagina = Math.min(pagina, paginas)
  const corte = linhas.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA)
  const rodape = `${L}\n` +
    (paginas > 1 ? `📄 Página ${pagina}/${paginas}${pagina < paginas ? ` — *!inventario ${pagina + 1}*` : ''}\n` : '') +
    `🔎 *!inventario equip* • *consumiveis* • *materiais* • *nome do item*\n` +
    `💱 *!equipar id* • *!usar id* • *!vender nome qtd* • *!vender materiais*\n🖼️ Versão em imagem: *!inv*`
  return `${cab}${pagina === 1 && !titulo ? equipado : titulo ? `📂 *${titulo}*\n${L}\n` : ''}${corte.join('\n')}\n${rodape}`
}

export function instalarInventarioPro(COMANDOS) {
  const original = COMANDOS['!inventario']
  COMANDOS['!inventario'] = async (ctx) => {
    try { return await cmdInventarioPro(ctx) } catch (e) {
      console.log('[MDS inventário] erro, usando o antigo:', e?.message)
      return original ? original(ctx) : '⚠️ Não consegui abrir o inventário.'
    }
  }
  console.log('[MDS] ✅ inventário profissional ligado')
}
