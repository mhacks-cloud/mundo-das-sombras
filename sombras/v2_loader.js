// MDS V2 - LIGAÇÃO DO CONTEÚDO NOVO (montarias, forja dos reinos, guia dos reinos)
// Chamado no fim do index.js:  instalarV2(COMANDOS)
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { cmdMontaria } from './v2_montarias.js'
import { REINOS, MONSTROS_V2, RECEITAS_V2, registrarItensV2 } from './v2_conteudo.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'
const fmt = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const nomeI = (k) => (ITENS[k] ? `${ITENS[k].emoji} ${ITENS[k].nome}` : k)
const ROT = { arma: 'ATQ', colar: 'ATQ', armadura: 'DEF', elmo: 'DEF', botas: 'Vida', anel: 'AGI' }

const visivel = (j, k) => !RECEITAS_V2[k].classe || RECEITAS_V2[k].classe === j.classe

async function cmdForjar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie com: *!criar SeuNome*'
  j.inventario ??= {}
  const a = String(args[0] || '').toLowerCase()
  if (!a) {
    return `🔥 *FORJA DOS REINOS*\n${LINHA}\n` +
      REINOS.map((r) => `${r.emoji} *${r.nome}* (monstros nv ${r.de}-${r.ate})\n   equipamentos: *!forjar ${r.tier}*`).join('\n') +
      `\n${LINHA}\nPara forjar: *!forjar chave_do_item*\nPeças de classe só aparecem para a sua classe.`
  }
  if (/^\d+$/.test(a)) {
    const tier = Number(a)
    const ks = Object.keys(RECEITAS_V2).filter((k) => RECEITAS_V2[k].tier === tier && visivel(j, k))
    if (!ks.length) return '⚠️ Tier inexistente. Use 70, 80, 90 ou 100.'
    return `🔥 *FORJA — TIER ${tier}*\n${LINHA}\n` + ks.map((k) => {
      const r = RECEITAS_V2[k]
      const mats = Object.entries(r.mats).map(([m, q]) => `${nomeI(m)} x${q} (${j.inventario[m] || 0})`).join(', ')
      return `${nomeI(k)} — +${ITENS[k].bonus} ${ROT[ITENS[k].tipo]}${ITENS[k].int ? ` | +${ITENS[k].int} INT` : ''} (nv ${ITENS[k].nivel})${r.classe ? ' ⭐classe' : ''}\n   🔑 ${k}\n   💰 ${fmt(r.ouro)} • ${mats}`
    }).join('\n\n')
  }
  const r = Object.hasOwn(RECEITAS_V2,a) ? RECEITAS_V2[a] : null
  if (!r || !visivel(j, a)) return '⚠️ Item inexistente (ou de outra classe). Veja *!forjar*.'
  const faltas = []
  for (const [m, q] of Object.entries(r.mats)) if ((j.inventario[m] || 0) < q) faltas.push(`${nomeI(m)}: ${j.inventario[m] || 0}/${q}`)
  if ((j.ouro || 0) < r.ouro) faltas.push(`💰 Ouro: ${fmt(j.ouro || 0)}/${fmt(r.ouro)}`)
  if (faltas.length) return `⚠️ *Faltam itens para forjar ${nomeI(a)}:*\n${LINHA}\n${faltas.join('\n')}`
  if ((j.inventario[a] || 0) > 0 || Object.values(j.equip || {}).includes(a)) return '⚠️ Você já tem essa peça.'
  for (const [m, q] of Object.entries(r.mats)) {
    j.inventario[m] -= q
    if (j.inventario[m] <= 0) delete j.inventario[m]
  }
  j.ouro -= r.ouro
  j.inventario[a] = 1
  await salvar()
  return `🔥 *FORJA CONCLUÍDA!*\n${LINHA}\n${nomeI(a)} (+${ITENS[a].bonus} ${ROT[ITENS[a].tipo]}${ITENS[a].int ? ` | +${ITENS[a].int} INT` : ''})\nEquipe com: *!equipar ${a}*`
}

async function cmdReinos({ id }) {
  const j = buscarJogador(id)
  const nv = j?.nivel || 1
  return `🗺️ *REINOS DO MDS*\n${LINHA}\n` + REINOS.map((r) => {
    const ms = MONSTROS_V2.filter((m) => m.minNivel >= r.de && m.minNivel <= r.ate)
    const chefe = ms.find((m) => m.chefeReino)
    return `${r.emoji} *${r.nome}* — nv ${r.de}-${r.ate} ${nv >= r.de ? '🔓' : '🔒'}\n   ` +
      ms.map((m) => `${m.emoji}${m.nome}`).join(', ') + `\n   👑 Chefe: ${chefe.emoji} ${chefe.nome}\n   🎁 ${r.mats.map((x) => x[2] + x[1]).join(', ')}`
  }).join('\n\n') + `\n${LINHA}\nOs monstros aparecem na *!cacar* conforme o seu nível. Monte equipamentos na *!forjar* e treine montarias em *!montaria*.`
}

const protegido = (nome, fn) => async (ctx) => {
  try { return await fn(ctx) } catch (e) { console.log(`[MDS V2] erro em ${nome}:`, e); return '⚠️ Algo deu errado nesse comando. Tente de novo.' }
}

export function instalarV2(COMANDOS) {
  registrarItensV2(ITENS) // idempotente; todos os equipamentos registrados
  const original = COMANDOS['!itensclasse']
  COMANDOS['!itensclasse'] = async ctx => {
    const j = buscarJogador(ctx.id)
    if (!j || j.classe !== 'necromante') return typeof original === 'function' ? original(ctx) : 'Use !comandos.'
    const eq = Object.values(j.equip || {})
    const lista = Object.entries(ITENS).filter(([,it]) => it.classe === 'necromante' && ['arma','armadura'].includes(it.tipo) && !it.raridade).sort((a,b)=>a[1].nivel-b[1].nivel)
    return '💀 *EQUIPAMENTOS DO NECROMANTE*\n' + LINHA + '\n' + lista.map(([k,it]) =>
      `${it.emoji || ''} *${it.nome}* (Nv ${it.nivel})${eq.includes(k) ? ' ✅' : (j.inventario?.[k] > 0 ? ' 📦' : '')}\n+${it.bonus} ${ROT[it.tipo]}${it.int ? ` | +${it.int} INT` : ''} • ${it.forja ? 'Forja: !forjar' : it.exclusivo ? 'Drop' : `Loja: ${it.preco} ouro`}\nID: ${k}`).join('\n\n') + '\n' + LINHA + '\nVeja *!afinidade* e *!int*.'
  }
  const NOVOS = {
    '!montaria': cmdMontaria, '!montarias': cmdMontaria, '!estabulo': cmdMontaria,
    '!forjar': cmdForjar, '!reinos': cmdReinos,
  }
  let ok = 0
  for (const [n, fn] of Object.entries(NOVOS)) {
    if (Object.hasOwn(COMANDOS, n)) { console.log(`[MDS V2] ${n} já existe; mantive o original.`); continue }
    COMANDOS[n] = protegido(n, fn); ok += 1
  }
  console.log(`[MDS V2] ✅ carregado (${ok} comandos, ${MONSTROS_V2.length} monstros)`)
}
