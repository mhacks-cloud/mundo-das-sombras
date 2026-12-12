// MDS EQUIPAR TUDO - "!equipar tudo" coloca em cada slot o melhor item que voce tem na mochila
import { buscarJogador } from './banco.js'
import { ITENS } from './loja.js'
import { armaMagica } from './passivas.js'
import { calcularPoder, fmt } from './poder.js'

const SLOTS = [['arma', '⚔️', 'Arma'], ['armadura', '🛡️', 'Armadura'], ['elmo', '🪖', 'Elmo'], ['colar', '📿', 'Colar'], ['botas', '🥾', 'Botas'], ['anel', '💍', 'Anel']]
const TUDO = new Set(['tudo', 'todos', 'todas', 'melhor', 'melhores', 'auto'])
const L = '━━━━━━━━━━━━━━━━'
const sem = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const mago = (j) => j.classe === 'mago' || j.classe === 'necromante'

const classeOk = (j, it) => !it.classe || it.classe === j.classe || (j.classe === 'necromante' && it.classe === 'mago')

// quanto o item realmente vale em combate pra ESSE jogador (mesmas regras do combate: fator de classe, INT do mago)
function valor(j, k) {
  const it = ITENS[k]
  if (!it) return 0
  const b = it.bonus || 0
  let f = 1
  if (it.tipo === 'arma') f = mago(j) ? (armaMagica(k) ? 1.25 : 0.4) : it.classe ? (it.fatorClasse || 1.2) : 1
  else if (it.tipo === 'armadura') f = it.classe ? (it.fatorClasse || 1.2) : 1
  return b * f + (mago(j) ? it.int || 0 : 0)
}

export async function equiparTudo(ctx, equiparUm) {
  const j = buscarJogador(ctx.id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  j.inventario ??= {}
  j.equip ??= {}
  const poderAntes = calcularPoder(j)
  const feitos = [], bloqueados = []
  for (const [slot, emoji, nome] of SLOTS) {
    const atual = j.equip[slot]
    const vAtual = atual ? valor(j, atual) : -1
    let melhor = null, vMelhor = vAtual
    for (const [k, q] of Object.entries(j.inventario)) {
      const it = ITENS[k]
      if (!(q > 0) || !it || it.tipo !== slot) continue
      const v = valor(j, k)
      if (v <= vMelhor) continue
      if (!classeOk(j, it) || (it.nivel || 0) > (j.nivel || 1)) { bloqueados.push(`${it.emoji || emoji} ${it.nome} (${!classeOk(j, it) ? 'classe ' + (it.classeNome || it.classe) : 'nível ' + it.nivel})`); continue }
      melhor = k; vMelhor = v
    }
    if (!melhor) continue
    const r = await equiparUm({ ...ctx, args: [melhor] })
    if (typeof r === 'string' && r.startsWith('✅ *EQUIPADO!*')) feitos.push(`${emoji} *${nome}:* ${atual ? ITENS[atual].nome + ' ➜ ' : ''}*${ITENS[melhor].nome}* (+${ITENS[melhor].bonus}${ITENS[melhor].int ? ' +' + ITENS[melhor].int + ' INT' : ''})`)
  }
  const j2 = buscarJogador(ctx.id) || j
  const poderDepois = calcularPoder(j2)
  let t = `🎽 *EQUIPAR TUDO*\n${L}\n`
  t += feitos.length ? feitos.join('\n') : '✅ Você já está com o melhor equipamento que tem na mochila.'
  if (feitos.length) t += `\n${L}\n💥 Poder: ${fmt(poderAntes)} ➜ *${fmt(poderDepois)}*`
  if (bloqueados.length) t += `\n${L}\n🔒 Melhores que ainda não dá pra usar:\n` + [...new Set(bloqueados)].slice(0, 4).join('\n')
  return t
}

export function instalarEquiparTudo(COMANDOS) {
  const orig = COMANDOS['!equipar']
  if (typeof orig !== 'function') return console.log('[equiptudo] aviso: !equipar não encontrado')
  const novo = async (ctx) => {
    const a0 = sem((ctx.args || [])[0])
    if (TUDO.has(a0)) return equiparTudo(ctx, orig)
    return orig(ctx)
  }
  COMANDOS['!equipar'] = novo
  COMANDOS['!eauipar'] = novo // erro de digitação comum
  COMANDOS['!equipartudo'] = (ctx) => equiparTudo(ctx, orig)
}
