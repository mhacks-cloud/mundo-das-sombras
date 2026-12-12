// MDS TRANSFERIR - passa o poder de um equipamento pra outro (ex: sua adaga topo -> a arma exclusiva que voce gosta).
// !transferir                         lista seus equipamentos e as transferencias que ja fez
// !transferir <origem> <destino>      mostra o que vai acontecer     (... confirmar  = faz)
// OBS: o aprimoramento (+N do !aprimorar) fica no ESPACO da arma/armadura, entao ele ja acompanha qualquer item que voce equipar.
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'

// ===== AJUSTES =====
const EFICIENCIA = 0.85     // quanto do poder da peca de origem passa (0.85 = 85%)
const CUSTO_POR_PONTO = 80  // ouro por ponto de bonus transferido
const LIMITE = 3            // o bonus extra do destino nao passa de (bonus do destino x LIMITE)

const L = '━━━━━━━━━━━━━━'
const fmt = (n) => Number(n || 0).toLocaleString('pt-BR')
const norm = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const CAMPO = { arma: 'ataque', armadura: 'defesa', elmo: 'defesa', colar: 'ataque', botas: 'hpMax', anel: 'agilidade' }
const nomeIt = (k) => (ITENS[k] ? `${ITENS[k].emoji} ${ITENS[k].nome}` : k)
const heranca = (j) => (j.heranca ??= {})
const valorDe = (j, k) => (ITENS[k]?.bonus || 0) + (heranca(j)[k] || 0)

// reconcilia o bonus extra com o que esta equipado agora (roda depois de qualquer comando)
export function reconciliar(j) {
  if (!j || (!j.heranca && !j.herancaAp)) return
  j.herancaAp ??= {}
  let mudou = false
  for (const slot of Object.keys(CAMPO)) {
    const k = j.equip?.[slot], quer = (k && j.heranca?.[k]) || 0, tem = j.herancaAp[slot] || 0
    if (quer === tem) continue
    j[CAMPO[slot]] = (j[CAMPO[slot]] || 0) + (quer - tem)
    if (CAMPO[slot] === 'hpMax') j.hp = Math.min(j.hp || 0, j.hpMax)
    if (quer) j.herancaAp[slot] = quer; else delete j.herancaAp[slot]
    mudou = true
  }
  return mudou
}

function candidatos(j) {
  const tem = {}
  for (const [k, q] of Object.entries(j.inventario || {})) if (q > 0 && CAMPO[ITENS[k]?.tipo]) tem[k] = { k, q, equipado: false }
  for (const k of Object.values(j.equip || {})) if (k && CAMPO[ITENS[k]?.tipo]) tem[k] = { ...(tem[k] || { k, q: 0 }), equipado: true }
  return Object.values(tem)
}
function achar(j, txt, tipoExigido) {
  const n = norm(txt); if (!n) return null
  let lista = candidatos(j)
  if (tipoExigido) lista = lista.filter((x) => ITENS[x.k].tipo === tipoExigido)
  const exato = lista.find((x) => x.k === txt || norm(x.k) === n || norm(ITENS[x.k].nome) === n)
  if (exato) return exato
  const parc = lista.filter((x) => norm(ITENS[x.k].nome).includes(n) || norm(x.k).includes(n))
  if (parc.length === 1) return parc[0]
  if (parc.length > 1) return { amb: parc }
  return null
}
function lista(j) {
  const c = candidatos(j).sort((a, b) => valorDe(j, b.k) - valorDe(j, a.k))
  const lin = c.slice(0, 30).map((x) => `${nomeIt(x.k)} — *${fmt(valorDe(j, x.k))}*${heranca(j)[x.k] ? ` (inclui +${fmt(heranca(j)[x.k])} transferido)` : ''}${x.equipado ? ' ✅ equipado' : x.q > 1 ? ` x${x.q}` : ''}`)
  return `🔁 *TRANSFERIR PODER*\n${L}\nPassa *${Math.round(EFICIENCIA * 100)}%* do poder de uma peça para outra do *mesmo tipo* (arma → arma, elmo → elmo...). A peça de origem some. Custa ${CUSTO_POR_PONTO} ouro por ponto.\n${L}\n${lin.join('\n') || '_Você não tem equipamentos._'}\n${L}\nUso: *!transferir adaga katana* (mostra) e depois *!transferir adaga katana confirmar*\n💡 O +N do aprimoramento já acompanha qualquer arma que você equipar.`
}
async function transferir(j, aTxt, bTxt, confirmar) {
  const o = achar(j, aTxt), d0 = achar(j, bTxt, o && !o.amb ? ITENS[o.k].tipo : undefined)
  const amb = (x) => `⚠️ Mais de um item combina com isso, seja mais específico:\n${x.amb.slice(0, 8).map((y) => nomeIt(y.k)).join('\n')}`
  if (!o) return `⚠️ Não achei "${aTxt}" nos seus equipamentos. Veja a lista com *!transferir*.`
  if (o.amb) return amb(o)
  if (!d0) return `⚠️ Não achei "${bTxt}" (do mesmo tipo de "${ITENS[o.k].nome}") nos seus equipamentos.`
  if (d0.amb) return amb(d0)
  const tipo = ITENS[o.k].tipo
  if (ITENS[d0.k].tipo !== tipo) return '⚠️ Só dá para transferir entre peças do mesmo tipo.'
  if (o.k === d0.k) return '⚠️ A origem e o destino são o mesmo item.'
  if (o.q < 1) return `⚠️ *${ITENS[o.k].nome}* está equipada. Use *!desequipar ${tipo}* e tente de novo (a peça de origem precisa estar na mochila).`
  if (ITENS[o.k].classe && ITENS[d0.k].classe && ITENS[o.k].classe !== ITENS[d0.k].classe) { /* permitido: o bonus e so numero */ }
  const valor = valorDe(j, o.k), passa = Math.floor(valor * EFICIENCIA), custo = passa * CUSTO_POR_PONTO
  const atual = heranca(j)[d0.k] || 0, teto = Math.round((ITENS[d0.k].bonus || 0) * LIMITE)
  const novo = Math.min(teto, atual + passa), ganho = novo - atual
  if (ganho <= 0) return `⚠️ *${ITENS[d0.k].nome}* já está no limite de poder transferido (+${fmt(teto)}).`
  const custoReal = ganho * CUSTO_POR_PONTO
  const resumo = `${nomeIt(o.k)} (${fmt(valor)})\n        ⬇️\n${nomeIt(d0.k)} (${fmt(ITENS[d0.k].bonus)} → *${fmt(ITENS[d0.k].bonus + novo)}*)\n📈 +${fmt(ganho)} de bônus${novo < atual + passa ? ' _(limite atingido)_' : ''} · 💰 ${fmt(custoReal)} ouro`
  if (!confirmar) return `🔁 *TRANSFERÊNCIA*\n${L}\n${resumo}\n${L}\n⚠️ *${ITENS[o.k].nome}* será consumida.\nPara fazer: *!transferir ${aTxt} ${bTxt} confirmar*`
  if ((j.ouro || 0) < custoReal) return `⚠️ Custa *${fmt(custoReal)}* de ouro e você tem *${fmt(j.ouro || 0)}*.`
  j.ouro -= custoReal
  j.inventario[o.k] -= 1; if (j.inventario[o.k] <= 0) delete j.inventario[o.k]
  if (!(j.inventario[o.k] > 0) && !Object.values(j.equip || {}).includes(o.k)) delete heranca(j)[o.k]
  heranca(j)[d0.k] = novo
  reconciliar(j)
  await salvar()
  return `🔁✨ *PODER TRANSFERIDO!*\n${L}\n${resumo}\n${L}\n${d0.equipado ? '✅ Já está valendo (a peça está equipada).' : `Equipe com *!equipar ${ITENS[d0.k].nome}* e o bônus entra junto.`}`
}

export async function cmdTransferir({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  j.inventario ??= {}; j.equip ??= {}
  let a = (args || []).map(String)
  const confirmar = a.length && norm(a[a.length - 1]) === 'confirmar'
  if (confirmar) a = a.slice(0, -1)
  if (a.length < 2) return lista(j)
  // aceita "origem destino" (cada um uma palavra) ou "origem > destino" / "origem para destino"
  const txt = a.join(' ')
  const sep = txt.split(/\s*(?:>|->|para|pra)\s*/i)
  if (sep.length === 2 && sep[0] && sep[1]) return transferir(j, sep[0], sep[1], confirmar)
  return transferir(j, a[0], a.slice(1).join(' '), confirmar)
}

export function instalarTransferir(COMANDOS) {
  COMANDOS['!transferir'] = cmdTransferir
  // depois de QUALQUER comando, o bonus transferido acompanha o que esta equipado (equipar, desequipar, equipar tudo, etc.)
  for (const k of Object.keys(COMANDOS)) {
    const f = COMANDOS[k]
    if (typeof f !== 'function' || f.__transf) continue
    const w = async (ctx, ...r) => {
      const res = await f(ctx, ...r)
      try { const j = ctx && ctx.id ? buscarJogador(ctx.id) : null; if (j && reconciliar(j)) await salvar() } catch {}
      return res
    }
    w.__transf = true
    COMANDOS[k] = w
  }
}
export const _t = { reconciliar }
